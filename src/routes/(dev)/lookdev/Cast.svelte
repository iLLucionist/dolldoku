<!-- @component SPIKE-002 (throwaway): the suspects on the board. Renders their shelf thumbnails once, stands placed ones on their cells facing the camera, swaps the cursor for a gloved hand that carries a doll dangling like a pendulum, and lets go of it so it falls, bounces and rocks into place. Hover a doll for its tooltip; click to pick up, click a cell to drop; right-click or Escape returns it to the shelf. -->
<script lang="ts">
	import { T, useTask, useThrelte } from '@threlte/core';
	import { onDestroy } from 'svelte';
	import {
		Box3,
		type Material,
		type Mesh,
		type OrthographicCamera,
		DirectionalLight,
		Euler,
		Group,
		HemisphereLight,
		type Object3D,
		PerspectiveCamera,
		Plane,
		Quaternion,
		Raycaster,
		Scene,
		SRGBColorSpace,
		Vector2,
		Vector3,
		WebGLRenderTarget
	} from 'three';
	import { cellAt, overlay } from './board.ts';
	import { buildHand } from './hand.ts';
	import { aimHand, cursor, pointLean, solids, topLayer } from './cursor.ts';
	import { dirty } from './frame.ts';
	import { acceleratedRaycast, MeshBVH } from 'three-mesh-bvh';
	import { SHADOW_LAYER } from './toplayer.ts';
	import { unifyMaterials } from './merge.ts';
	import { step } from './timing.ts';
	import { disposeDoll, SUSPECTS } from './dolls.ts';
	import { F } from './house.ts';
	import { cast, view } from './vibe.svelte.ts';

	const { camera, invalidate, renderer, scene } = useThrelte();

	const root = new Group();
	const dolls = step(
		'build dolls',
		() =>
			new Map(
				SUSPECTS.map((s) => {
					const g = s.build();
					g.userData.id = s.id;
					g.visible = false;
					root.add(g);
					return [s.id, g] as const;
				})
			)
	);

	/** Renders each suspect once into a small transparent image for the shelf. */
	const renderThumbs = (): void => {
		const W = 200;
		const H = 260;
		const rt = new WebGLRenderTarget(W, H, { samples: 4 });
		rt.texture.colorSpace = SRGBColorSpace;
		const studio = new Scene();
		studio.environment = scene.environment;
		studio.environmentIntensity = 0.7;
		const key = new DirectionalLight('#fff1dc', 2.2);
		key.position.set(1.5, 3, 3);
		studio.add(new HemisphereLight('#fff6ea', '#5a3d2a', 1.1), key);
		const cam = new PerspectiveCamera(24, W / H, 0.1, 20);
		cam.position.set(0.35, 0.85, 2.3);
		cam.lookAt(0, 0.42, 0);
		const px = new Uint8Array(W * H * 4);
		const canvas = document.createElement('canvas');
		canvas.width = W;
		canvas.height = H;
		const ctx = canvas.getContext('2d')!;
		const before = renderer.getClearAlpha();
		renderer.setClearAlpha(0);
		for (const s of SUSPECTS) {
			const g = s.build();
			studio.add(g);
			renderer.setRenderTarget(rt);
			renderer.clear();
			renderer.render(studio, cam);
			renderer.readRenderTargetPixels(rt, 0, 0, W, H, px);
			const img = ctx.createImageData(W, H);
			for (let y = 0; y < H; y++)
				img.data.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
			ctx.clearRect(0, 0, W, H);
			ctx.putImageData(img, 0, 0);
			cast.thumbs[s.id] = canvas.toDataURL('image/png');
			studio.remove(g);
			disposeDoll(g);
		}
		renderer.setRenderTarget(null);
		renderer.setClearAlpha(before);
		rt.dispose();
	};
	// after the first frames, so the board shows up before the shelf pictures are made
	$effect(() => {
		if (!view.ready) return;
		const id = requestIdleCallback(
			() => step('shelf thumbnails (after first frame)', renderThumbs),
			{
				timeout: 1500
			}
		);
		return () => cancelIdleCallback(id);
	});

	// Pointer: hover a doll for its tooltip, carry one onto the hovered cell.
	const ray = new Raycaster();
	const floor = new Plane(new Vector3(0, 1, 0), -F);
	const hit = new Vector3();
	let over: [number, number] | null = null;
	let down: Vector2 | null = null;

	const ndcOf = (ev: PointerEvent): Vector2 => {
		const r = renderer.domElement.getBoundingClientRect();
		return new Vector2(
			((ev.clientX - r.left) / r.width) * 2 - 1,
			-((ev.clientY - r.top) / r.height) * 2 + 1
		);
	};
	/** The dolls standing on the board (not the carried one). */
	const visibleDolls = (): Group[] =>
		[...dolls].filter(([id, g]) => g.visible && id !== cast.carrying).map(([, g]) => g);
	const dollUnder = (ndc: Vector2): string | null => {
		ray.setFromCamera(ndc, camera.current);
		const hits = ray.intersectObjects(visibleDolls(), true);
		let o: Object3D | undefined = hits[0]?.object;
		while (o && !o.userData.id) o = o.parent ?? undefined;
		return (o?.userData.id as string | undefined) ?? null;
	};

	unifyMaterials(root);
	// a BVH per doll mesh: hovering tests dolls on every mouse move
	root.traverse((o) => {
		const m = o as Mesh;
		if (!m.isMesh) return;
		m.geometry.boundsTree = new MeshBVH(m.geometry);
		m.raycast = acceleratedRaycast;
	});

	/** Each doll's height to the top of its head (scaled), where the hand pinches it. */
	const SCALE = 1.3;
	const heights = new Map(
		[...dolls].map(([id, g]) => {
			g.scale.setScalar(SCALE);
			g.updateMatrixWorld(true);
			return [id, new Box3().setFromObject(g).max.y] as const;
		})
	);

	// The hand itself is drawn by HandCursor on its own layer; this tells it where and how.
	const pinchPx = new Vector3();
	let inside = false;

	// Black & White style: the hand lives in the world above the house. It's drawn in the top layer
	// (overlay scene, so walls never hide it and moving it doesn't redraw the house), and the top layer
	// casts its shadow onto the house below, which is what sells the height.
	const hand = buildHand();
	overlay.add(hand.root);
	/** Lets an object (and its children) cast the top layer's hand shadow. */
	const castsHandShadow = (o: Object3D, on: boolean): void =>
		o.traverse((c) => (on ? c.layers.enable(SHADOW_LAYER) : c.layers.disable(SHADOW_LAYER)));
	castsHandShadow(hand.root, true);
	topLayer.casters = [hand.root];
	const HAND_SCALE = 2.6; // compact, cursor-sized: about two-thirds of a cell from wrist to fingertip
	const HOVER = 0.07; // fingertip height above what's under the cursor
	hand.root.scale.setScalar(HAND_SCALE);
	const surface = new Vector3(); // what the finger hovers over: house, furniture or floor
	let lastNdc = new Vector2();
	let needCast = true;
	let tap = 0;
	let grip = 0;
	let ready = 0;
	const qPoint = new Quaternion();
	const qCarry = new Quaternion();
	const R = new Vector3();
	const U = new Vector3();
	const V = new Vector3();
	const anchor = new Vector3();
	const pointAt = new Vector3();

	/** The surface under the cursor: the nearest opaque mesh (walls are see-through, so skipped), else the floor plane. */
	const castSurface = (): void => {
		ray.setFromCamera(lastNdc, camera.current);
		// the house's solid meshes (BVH, fast) and the dolls standing on the board; until the BVH is
		// built (just after the first frame) the whole scene
		const targets = solids.length ? [...solids, ...visibleDolls()] : scene.children;
		const hits = ray.intersectObjects(targets, true);
		const solid = hits.find((h) => {
			const m = h.object as Mesh;
			if (!m.isMesh || !m.visible) return false;
			const mat = [m.material].flat()[0] as Material & {
				transparent: boolean;
				colorWrite: boolean;
			};
			return !mat.transparent && mat.colorWrite;
		});
		if (solid) surface.copy(solid.point);
		else if (floorHit) surface.copy(hit);
	};
	let floorHit = false;

	const onmove = (ev: PointerEvent): void => {
		if (!inside) onenter();
		const ndc = ndcOf(ev);
		lastNdc = ndc;
		needCast = true;
		ray.setFromCamera(ndc, camera.current);
		floorHit = !!ray.ray.intersectPlane(floor, hit);
		over = floorHit ? cellAt(hit.x, hit.z) : null;
		const id = cast.carrying ? null : dollUnder(ndc);
		cursor.ready = !!id;
		cursor.dirty = true;
		if (id) {
			const r = renderer.domElement.getBoundingClientRect();
			const top = dolls
				.get(id)!
				.position.clone()
				.setY(F + heights.get(id)! + 0.1)
				.project(camera.current);
			cast.hover = { id, x: ((top.x + 1) / 2) * r.width, y: ((1 - top.y) / 2) * r.height };
		} else if (cast.hover) cast.hover = null;
		invalidate();
	};
	const onenter = (): void => {
		inside = true;
	};
	const onleave = (): void => {
		inside = false;
		cast.hover = null;
		cursor.ready = false;
		cursor.carry = false;
		cursor.dirty = true;
		invalidate();
	};

	/** A doll falling onto its cell after being let go: position, velocity, tilt and tilt speed. */
	type Body = {
		pos: Vector3;
		vel: Vector3;
		tilt: Vector2;
		spin: Vector2;
		target: Vector3;
		landed: boolean;
	};
	const bodies: Partial<Record<string, Body>> = {}; // plain object: not reactive state

	// Carry state: the hand's smoothed position and velocity, how high it holds, and the swing.
	const handPos = new Vector3(0, 1, 0);
	const handVel = new Vector3();
	const handAcc = new Vector3();
	let lift = 0.35;
	const swing = new Vector2(); // pendulum angle (x, z), radians
	const swingVel = new Vector2();
	let lastCarrying: string | null = null;

	/** Lets go of the carried doll above a cell: it falls, bounces and rocks into place. */
	const drop = (cell: [number, number]): void => {
		const id = cast.carrying;
		if (!id) return;
		for (const [other, at] of Object.entries(cast.placed))
			if (at && at[0] === cell[0] && at[1] === cell[1]) cast.placed[other] = null;
		const g = dolls.get(id)!;
		bodies[id] = {
			pos: g.position.clone(),
			vel: new Vector3(handVel.x * 0.4, 0, handVel.z * 0.4),
			tilt: swing.clone(),
			spin: swingVel.clone(),
			target: new Vector3(cell[0] - 2, F, cell[1] - 2),
			landed: false
		};
		cast.placed[id] = cell;
		cast.carrying = null;
	};

	const ondown = (ev: PointerEvent): void => {
		down = new Vector2(ev.clientX, ev.clientY);
		invalidate();
	};
	const onup = (ev: PointerEvent): void => {
		invalidate();
		if (!down || down.distanceTo(new Vector2(ev.clientX, ev.clientY)) > 5) return; // that was an orbit drag
		down = null;
		if (ev.button === 2) {
			cast.carrying = null; // right-click: back to the shelf
		} else if (cast.carrying) {
			if (over) drop(over);
		} else {
			const id = dollUnder(ndcOf(ev));
			if (id) {
				delete bodies[id];
				cast.placed[id] = null;
				cast.carrying = id;
				cast.hover = null;
			}
		}
		invalidate();
	};
	const onkey = (ev: KeyboardEvent): void => {
		if (ev.key === 'Escape' && cast.carrying) {
			cast.carrying = null;
			invalidate();
		}
	};
	const el = renderer.domElement;
	el.addEventListener('pointermove', onmove);
	el.addEventListener('pointerdown', ondown);
	el.addEventListener('pointerenter', onenter);
	el.addEventListener('pointerleave', onleave);
	// the orbit controls capture the pointer on their own element, so the release only reaches the window
	window.addEventListener('pointerup', onup);
	window.addEventListener('keydown', onkey);

	const G = 9.8;
	const UP = new Vector3(0, 1, 0);
	const qFace = new Quaternion();
	const qTilt = new Quaternion();
	const eTilt = new Euler();
	const dir = new Vector3();
	const prevHand = new Vector3();
	const prevVel = new Vector3();
	const hang = new Vector3();

	/** Rotation for a tilt (x tips the top toward -x, z toward -z) on top of facing the camera. */
	const tilted = (t: Vector2, face: number): Quaternion =>
		qTilt.setFromEuler(eTilt.set(t.y, 0, -t.x)).multiply(qFace.setFromAxisAngle(UP, face));

	useTask(
		(delta) => {
			const dt = Math.min(delta, 1 / 30);
			dir.copy(camera.current.position).setY(0);
			const face = Math.atan2(dir.x, dir.z);
			const carrying = cast.carrying;
			let busy = false;

			// a doll just picked up (from the board or the shelf) starts at its own height
			if (carrying !== lastCarrying) {
				// the carried doll moves to the top layer (swinging it doesn't redraw the house) and back
				if (lastCarrying) {
					const g = dolls.get(lastCarrying)!;
					castsHandShadow(g, false);
					root.add(g);
				}
				if (carrying) {
					lift = heights.get(carrying)! + 0.05;
					swing.set(0, 0);
					swingVel.set(0, 0);
					const g = dolls.get(carrying)!;
					castsHandShadow(g, true);
					overlay.add(g);
				}
				topLayer.casters = carrying ? [hand.root, dolls.get(carrying)!] : [hand.root];
				lastCarrying = carrying;
				dirty(true);
			}

			// the hand floats above the hovered floor point: low when empty, high enough to carry a doll
			// (pointing: the fingertip just above the floor; carrying: high enough for the doll to dangle)
			const targetLift = carrying ? heights.get(carrying)! + 0.45 : 0.32;
			lift += (targetLift - lift) * (1 - Math.exp(-dt * 8));
			prevHand.copy(handPos);
			const goal = hit.clone().addScaledVector(UP, lift);
			handPos.lerp(goal, 1 - Math.exp(-dt * 30));
			prevVel.copy(handVel);
			handVel.copy(handPos).sub(prevHand).divideScalar(Math.max(dt, 1e-3));
			handAcc.copy(handVel).sub(prevVel).divideScalar(Math.max(dt, 1e-3)).clampLength(0, 60);
			const handShown = inside && floorHit;
			if (needCast && handShown) {
				castSurface();
				needCast = false;
			}
			// pose: point, tap on click, ready over a doll, pinch while carrying
			const ease = (v: number, to: number, k: number): number =>
				v + (to - v) * (1 - Math.exp(-dt * k));
			grip = ease(grip, carrying ? 1 : 0, 14);
			tap = ease(tap, cursor.pressed ? 1 : 0, 30);
			ready = ease(ready, cursor.ready && !carrying ? 1 : 0, 12);
			if (
				Math.abs(tap - (cursor.pressed ? 1 : 0)) > 0.01 ||
				Math.abs(grip - (carrying ? 1 : 0)) > 0.01
			)
				busy = true;
			// orientation from the camera: finger into the scene, leaning north-west (north-east toward the shelf)
			const e = camera.current.matrixWorld.elements;
			R.set(e[0], e[1], e[2]);
			U.set(e[4], e[5], e[6]);
			V.set(-e[8], -e[9], -e[10]);
			const [lx, ly] = pointLean(cursor.x, innerWidth);
			// mostly up-left on screen, only partly into depth, so you see the back of the hand, not into the cuff
			const finger = V.clone()
				.multiplyScalar(0.45)
				.addScaledVector(R, lx * 1.2)
				.addScaledVector(U, ly * 1.2);
			aimHand(finger, new Vector3(0, -1, 0).addScaledVector(R, -0.15 * Math.sign(lx)), qPoint);
			aimHand(
				V.clone()
					.multiplyScalar(0.35)
					.add(new Vector3(0, -1, 0)),
				V.clone().negate().addScaledVector(UP, 0.3),
				qCarry
			);
			hand.setPose(grip, tap, ready);
			hand.root.visible = handShown;
			topLayer.shadow = handShown ? 0.5 : 0;
			hand.root.quaternion.slerpQuaternions(qPoint, qCarry, grip);
			hand.root.position.set(0, 0, 0);
			hand.root.updateMatrixWorld(true);
			// place it: fingertip just above the surface (pointing), pinch at the carry point (carrying)
			pointAt.copy(surface).addScaledVector(UP, HOVER);
			anchor.lerpVectors(
				hand.tip.getWorldPosition(new Vector3()),
				hand.pinch.getWorldPosition(new Vector3()),
				grip
			);
			const at = pointAt.clone().lerp(handPos, grip).sub(anchor);
			hand.root.position.copy(at);
			// tell the hand layer where the pinch is on screen (the doll hangs from it) and the board scale
			const r = renderer.domElement.getBoundingClientRect();
			pinchPx.copy(handPos).project(camera.current);
			cursor.carry = false; // the board draws its own hand now
			cursor.carryX = r.left + ((pinchPx.x + 1) / 2) * r.width;
			cursor.carryY = r.top + ((1 - pinchPx.y) / 2) * r.height;
			cursor.pxPerUnit = (camera.current as OrthographicCamera).zoom;
			if (handShown && (goal.distanceTo(handPos) > 0.002 || Math.abs(targetLift - lift) > 0.002))
				busy = true;

			for (const [id, g] of dolls) {
				const at = cast.placed[id];
				const body = bodies[id];
				if (id === carrying) {
					// a pendulum hanging from the pinch: the hand's acceleration swings it, damping settles it
					const L = heights.get(id)! * 0.6;
					swingVel.x += (-(G / L) * swing.x - handAcc.x / L - 3 * swingVel.x) * dt;
					swingVel.y += (-(G / L) * swing.y - handAcc.z / L - 3 * swingVel.y) * dt;
					swing.addScaledVector(swingVel, dt).clampLength(0, 0.9);
					g.visible = handShown;
					g.quaternion.copy(tilted(swing, face));
					hang.set(0, -heights.get(id)!, 0).applyQuaternion(qTilt);
					g.position.copy(handPos).add(hang);
					if (swingVel.length() > 0.01 || swing.length() > 0.005) busy = true;
					continue;
				}
				g.visible = !!at;
				if (!at) continue;
				if (body) {
					// falling: gravity, a spring that steers it onto the cell centre, a bounce, then rocking on its base
					body.vel.y -= G * dt;
					const pull = body.target.clone().sub(body.pos).setY(0);
					body.vel.x += (pull.x * 70 - body.vel.x * 14) * dt;
					body.vel.z += (pull.z * 70 - body.vel.z * 14) * dt;
					body.pos.addScaledVector(body.vel, dt);
					if (body.pos.y <= F) {
						body.pos.y = F;
						if (body.vel.y < -0.7) {
							body.vel.y = -body.vel.y * 0.28;
							body.spin.x += body.vel.x * 2 + 1.2 * Math.sign(body.tilt.x || 1);
						} else {
							body.vel.y = 0;
							body.landed = true;
						}
					}
					const k = body.landed ? 160 : 25;
					body.spin.x += (-k * body.tilt.x - 9 * body.spin.x) * dt;
					body.spin.y += (-k * body.tilt.y - 9 * body.spin.y) * dt;
					body.tilt.addScaledVector(body.spin, dt);
					g.position.copy(body.pos);
					g.quaternion.copy(tilted(body.tilt, face));
					const still =
						body.landed &&
						body.tilt.length() < 0.002 &&
						body.spin.length() < 0.01 &&
						pull.length() < 0.002;
					if (still) delete bodies[id];
					else busy = true;
					dirty(true); // a falling doll is in the house: redraw it and its shadow
					continue;
				}
				const lifted = cast.hover?.id === id ? 0.04 : 0;
				g.position.set(at[0] - 2, F + lifted, at[1] - 2);
				g.quaternion.copy(tilted(new Vector2(), face));
			}
			if (busy) invalidate();
		},
		{ autoInvalidate: false }
	);
	$effect(() => {
		void JSON.stringify(cast.placed);
		void cast.carrying;
		dirty(true);
		invalidate();
	});
	// a hovered doll lifts a little: that's in the house
	const hoverId = $derived(cast.hover?.id); // changes only when another doll is hovered
	$effect(() => {
		void hoverId;
		dirty(true);
		invalidate();
	});

	onDestroy(() => {
		overlay.remove(hand.root);
		hand.dispose();
		el.removeEventListener('pointermove', onmove);
		el.removeEventListener('pointerdown', ondown);
		el.removeEventListener('pointerenter', onenter);
		el.removeEventListener('pointerleave', onleave);
		window.removeEventListener('pointerup', onup);
		window.removeEventListener('keydown', onkey);
		for (const g of dolls.values()) disposeDoll(g);
	});
</script>

<T is={root} />
