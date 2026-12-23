<!-- @component SPIKE-002 (throwaway): the suspects, the bookcase and the hand. Dolls stand on their cells facing the camera; the bookcase hangs at the right of the view in the top layer, with the real dolls on it. One gloved hand, Black & White style, replaces the cursor: over the house it hovers just above whatever is under the cursor and casts a shadow; toward the bookcase it rises, grows and turns north-east. It opens into a "ready to pinch" pose (thumb side toward you) over a doll, carries one dangling like a pendulum and lets go so it falls, bounces and rocks into place. Click a doll (on the board or the shelf) to pick it up, a cell to drop it, the shelf (or right-click, or Escape) to put it back. -->
<script lang="ts">
	import { T, useTask, useThrelte } from '@threlte/core';
	import { onDestroy } from 'svelte';
	import {
		Box3,
		CanvasTexture,
		Mesh,
		MeshBasicMaterial,
		PlaneGeometry,
		type Material,
		type OrthographicCamera,
		Euler,
		Group,
		MathUtils,
		type Object3D,
		Plane,
		Quaternion,
		Raycaster,
		Vector2,
		Vector3
	} from 'three';
	import { acceleratedRaycast, MeshBVH } from 'three-mesh-bvh';
	import { cellAt, overlay } from './board.ts';
	import { buildCameos } from './cameo.ts';
	import { aimHand, cursor, solids, topLayer, towardCamera } from './cursor.ts';
	import { disposeDoll } from './dolls.ts';
	import { bisque, disposeFigure } from './figures.ts';
	import { ROSTER as SUSPECTS, ROSTER_SCALE } from './themes.ts';
	import { THEME } from './themes.ts';
	import { buildSnow } from './snowfx.ts';
	import { buildAmbient, type AmbientEffect } from './ambient.ts';
	import { hashString } from './ambient-core.ts';
	import { buildIdles, IDLE_LAYER } from './idle.ts';
	import { dirty } from './frame.ts';
	import { buildHand } from './hand.ts';
	import { F } from './house.ts';
	import { unifyMaterials } from './merge.ts';
	import { buildShelf, type ScreenRect } from './shelf.ts';
	import { step } from './timing.ts';
	import { cellMarker } from './textures.ts';
	import { handScene, occludeByHouse, SHADOW_LAYER } from './toplayer.ts';
	import { cast, castActions, vibe, view } from './vibe.svelte.ts';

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
	// The bookcase in the top layer, with its own copy of each doll.
	const shelf = step('build shelf', () => buildShelf(SUSPECTS, () => invalidate()));
	topLayer.shelf = shelf;
	shelf.scene.environment = scene.environment;
	handScene.environment = scene.environment;
	/** How far in front of the camera the hand works at the shelf (the house is about 17 away). */
	const SHELF_DEPTH = 7;
	unifyMaterials(root);
	// a BVH per doll mesh: hovering tests dolls on every mouse move
	root.traverse((o) => {
		const m = o as Mesh;
		if (!m.isMesh) return;
		m.geometry.boundsTree = new MeshBVH(m.geometry);
		m.raycast = acceleratedRaycast;
	});
	// dolls on the board or in the hand show as faded ghosts on the shelf
	$effect(() => {
		for (const s of SUSPECTS) shelf.setAway(s.id, !!cast.placed[s.id] || cast.carrying === s.id);
		invalidate();
	});

	// Pointer: hover a doll for its tooltip, carry one onto the hovered cell.
	const ray = new Raycaster();
	const floor = new Plane(new Vector3(0, 1, 0), -F);
	const hit = new Vector3();
	let over: [number, number] | null = null;
	let down: Vector2 | null = null;
	let shelfSlot: string | null = null;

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

	// Christmas-only snow (snowfx.ts): falling flakes round the house (everywhere in the garden), a puff where a doll lands
	// (`?snowfx` turns them on in any theme, for testing)
	const fx = {
		...(location.search.includes('snowfx') ? { snowfall: true, dropPuff: true } : {}),
		...THEME.effects
	};
	const snow = fx?.snowfall || fx?.dropPuff ? buildSnow(THEME.id !== 'garden') : null;
	if (snow) overlay.add(snow.fall, snow.puffs);
	Object.assign(window, { __snow: snow }); // dev: trigger a puff from the console
	// Round 5: the theme's ambient animations (ambient.ts), in the top layer next to the snow
	// Doll idles (idle.ts): one doll now and then looks round, hops, bows or waves; switched with the
	// ambient layer as 'Dolls'
	const idles = buildIdles(dolls, hashString(`idle:${THEME.id}`), () => {
		dirty(); // the doll leaves or rejoins the house picture (its shadow stays)
		invalidate();
	});
	const idleFx: AmbientEffect = {
		object: new Group(),
		kind: 'custom',
		label: 'Dolls',
		dispose: () => {}
	};
	idleFx.object.visible = false; // off until the ambient layer has built and switches it on
	topLayer.idle = (r, cam) => idles.draw(r, scene, cam);
	Object.assign(window, { __idles: idles }); // dev: __idles.play(id, 'wave') from the console
	ray.layers.enable(IDLE_LAYER); // an idling doll can still be hovered and picked
	const spec = THEME.effects?.ambient;
	const ambient = buildAmbient(
		spec && { ...spec, hooks: [...(spec.hooks ?? []), () => idleFx] },
		() =>
			[...dolls]
				.filter(([id, g]) => !!cast.placed[id] && id !== cast.carrying && g.visible)
				.map(([id, g]) => ({ id, at: g.position.clone(), height: heights.get(id) ?? 0.3 }))
	);
	overlay.add(ambient.group);
	const bufSize = new Vector2();
	// a switch flipped in the theme bar or the panel: draw a frame to show or hide the effects
	$effect(() => {
		void vibe.fx.ambient;
		void JSON.stringify(vibe.fx.kinds);
		invalidate();
	});
	const zoom0 = (camera.current as OrthographicCamera).zoom;

	/** Each doll's height to the top of its head (scaled), where the hand pinches it. */
	const SCALE = ROSTER_SCALE;
	const heights = new Map(
		[...dolls].map(([id, g]) => {
			g.scale.setScalar(SCALE);
			g.updateMatrixWorld(true);
			return [id, new Box3().setFromObject(g).max.y] as const;
		})
	);

	// Cameos for Top view (busts painted once, when idle after the first frame).
	const cameos = buildCameos(SUSPECTS);
	overlay.add(cameos.group);
	$effect(() => {
		if (!view.ready || !vibe.board.cameos) return; // painted only once cameos are switched on
		const id = requestIdleCallback(() => {
			step('cameo busts (after first frame)', () => cameos.paint(renderer, scene.environment));
			invalidate();
		});
		return () => cancelIdleCallback(id);
	});

	// While carrying: where the doll will land, the tile outlined in the suspect's colour. (Round 3's
	// ghost doll and dashed plumb line are gone in round 4: the outline and the hand's shadow do it.)
	const targetMat = new MeshBasicMaterial({
		map: cellMarker(),
		transparent: true,
		depthWrite: false,
		polygonOffset: true,
		polygonOffsetFactor: -4
	});
	// seen through what covers its cell (a sofa, a desk, a doll): fainter there, never gone
	occludeByHouse(targetMat, 0.5);
	const target = new Mesh(new PlaneGeometry(1, 1), targetMat);
	target.rotation.x = -Math.PI / 2;
	overlay.add(target);
	// The carried doll's contact shadow: a soft dark disc straight below it on whatever it hangs over
	// (floor, rug, table top), smaller and darker the lower it hangs: where it will land, at a glance.
	const blobTex = (() => {
		const cv = document.createElement('canvas');
		cv.width = cv.height = 128;
		const g = cv.getContext('2d')!;
		const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
		grad.addColorStop(0, 'rgba(0,0,0,1)');
		grad.addColorStop(0.45, 'rgba(0,0,0,0.8)');
		grad.addColorStop(1, 'rgba(0,0,0,0)');
		g.fillStyle = grad;
		g.fillRect(0, 0, 128, 128);
		return new CanvasTexture(cv);
	})();
	const blobMat = new MeshBasicMaterial({
		map: blobTex,
		color: '#0a0604',
		transparent: true,
		depthWrite: false,
		polygonOffset: true,
		polygonOffsetFactor: -2
	});
	occludeByHouse(blobMat); // hidden behind walls and furniture in front of it
	const blob = new Mesh(new PlaneGeometry(1, 1), blobMat);
	blob.rotation.x = -Math.PI / 2;
	blob.visible = false;
	overlay.add(blob);
	const downRay = new Raycaster();
	const DOWN = new Vector3(0, -1, 0);
	const blobFrom = new Vector3();
	/** The height of the first solid surface straight below a point (walls and glass skipped), else the floor. */
	const surfaceBelow = (x: number, y: number, z: number): number => {
		downRay.set(blobFrom.set(x, y, z), DOWN);
		const hits = downRay.intersectObjects(solids.length ? solids : [], true);
		const solid = hits.find((h) => {
			const m = h.object as Mesh;
			const mat = [m.material].flat()[0] as Material & {
				transparent: boolean;
				colorWrite: boolean;
			};
			return m.visible && !mat.transparent && mat.colorWrite && h.face && h.face.normal.y > -0.2;
		});
		return Math.max(F, solid?.point.y ?? F);
	};
	Object.assign(window, { __carry: { target, dolls } }); // dev: inspect the drop target from the console

	// The hand lives in the top layer (walls never hide it, moving it doesn't redraw the house); the
	// top layer casts its shadow onto the house below, which is what sells the height.
	const hand = buildHand();
	handScene.add(hand.root);
	/** Lets an object (and its children) cast the top layer's hand shadow. */
	const castsHandShadow = (o: Object3D, on: boolean): void =>
		o.traverse((c) => (on ? c.layers.enable(SHADOW_LAYER) : c.layers.disable(SHADOW_LAYER)));
	castsHandShadow(hand.root, true);
	topLayer.casters = [hand.root];
	const HAND_SCALE = 2.6; // over the house: about two-thirds of a cell from wrist to fingertip
	const SHELF_HAND = 0.9; // over the shelf: hand length in shelf units (90 px)
	const HOVER = 0.07; // fingertip height above what's under the cursor
	const surface = new Vector3(); // what the finger hovers over: house, furniture or floor
	let lastNdc = new Vector2();
	let needCast = true;
	let tap = 0;
	let grip = 0;
	let ready = 0;
	/** 0 over the house, 1 at the shelf: the hand rises, grows and turns north-east in between. */
	let nearShelf = 0;
	const qPoint = new Quaternion();
	const qReady = new Quaternion();
	const qCarry = new Quaternion();
	const R = new Vector3();
	const U = new Vector3();
	const V = new Vector3();
	const anchor = new Vector3();
	const pointAt = new Vector3();
	const shelfAt = new Vector3();
	/** Just above the hovered doll's head: where the open pinch waits in the ready pose. */
	const headAt = new Vector3();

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
	let inside = false;
	let overShelf = false;

	/** Where on screen (CSS px over the canvas) a point is, for the tooltip. */
	const toScreen = (p: Vector3): { x: number; y: number } => {
		const r = renderer.domElement.getBoundingClientRect();
		p.project(camera.current);
		return { x: ((p.x + 1) / 2) * r.width, y: ((1 - p.y) / 2) * r.height };
	};

	/**
	 * Reads what is under the pointer at this event: the bookcase and the doll on it, or the board's
	 * cell. Every press and release reads its own position (not the last move's), so a quick flick to
	 * the shelf and a click, or a release before the move arrives, still lands where the pointer is.
	 * All in CSS px over the canvas: independent of the drawing buffer and the house picture's size.
	 */
	const probe = (ev: PointerEvent): { ndc: Vector2; r: DOMRect } => {
		const r = renderer.domElement.getBoundingClientRect();
		cursor.x = ev.clientX - r.left;
		cursor.y = ev.clientY - r.top;
		cursor.width = r.width;
		const ndc = ndcOf(ev);
		lastNdc = ndc;
		needCast = true;
		shelf.place(r.width, r.height);
		overShelf = shelf.over(ndc);
		cursor.overShelf = overShelf;
		shelfSlot = overShelf ? shelf.under(ndc) : null;
		ray.setFromCamera(ndc, camera.current);
		floorHit = !overShelf && !!ray.ray.intersectPlane(floor, hit);
		over = floorHit ? cellAt(hit.x, hit.z) : null;
		return { ndc, r };
	};

	const onmove = (ev: PointerEvent): void => {
		inside = true;
		const { ndc, r } = probe(ev);
		const id = cast.carrying ? null : overShelf ? shelfSlot : dollUnder(ndc);
		cursor.ready = !!id;
		shelf.hover(id && shelfSlot ? id : null); // the doll under the hand lifts off its shelf
		if (id && shelfSlot) {
			const f = shelf.feetNdc(id);
			cast.hover = { id, x: ((f.x + 1) / 2) * r.width, y: ((1 - f.y) / 2) * r.height };
		} else if (id) {
			headAt.copy(dolls.get(id)!.position).setY(F + heights.get(id)! + 0.1);
			cast.hover = { id, ...toScreen(dolls.get(id)!.position.clone()) }; // under its feet (the hand waits above the head)
		} else if (cast.hover) cast.hover = null;
		invalidate();
	};
	const onleave = (): void => {
		inside = false;
		overShelf = false;
		cursor.overShelf = false;
		cast.hover = null;
		cursor.ready = false;
		shelf.hover(null);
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

	/** Picks a doll up (off the board or the shelf). */
	const pick = (id: string): void => {
		if (idles.current() === id) idles.stop();
		delete bodies[id];
		cast.placed[id] = null;
		cast.carrying = id;
		cast.hover = null;
		shelf.hover(null);
	};

	// SPIKE-005: the walk mode holds dolls without the hand: it lifts one off the board and lets it land
	castActions.lift = (id) => {
		if (idles.current() === id) idles.stop();
		delete bodies[id];
		cast.placed[id] = null;
	};
	castActions.land = (id, cell, from) => {
		for (const [other, at] of Object.entries(cast.placed))
			if (other !== id && at && at[0] === cell[0] && at[1] === cell[1]) cast.placed[other] = null;
		const g = dolls.get(id)!;
		g.position.set(from.x, from.y, from.z);
		bodies[id] = {
			pos: new Vector3(from.x, from.y, from.z),
			vel: new Vector3(),
			tilt: new Vector2(0.05, -0.04),
			spin: new Vector2(),
			target: new Vector3(cell[0] - 2, F, cell[1] - 2),
			landed: false
		};
		cast.placed[id] = cell;
		invalidate();
	};

	/** The doll was grabbed on this press (drag-and-drop): the release drops it. */
	let grabbed = false;
	const ondown = (ev: PointerEvent): void => {
		down = new Vector2(ev.clientX, ev.clientY);
		cursor.pressed = true;
		const { ndc } = probe(ev);
		// pressing on a doll (on the shelf or the board) grabs it at once, and the orbit controls
		// never see the press (this listener runs first: capture), so dragging carries it
		const id = ev.button === 0 && !cast.carrying ? (overShelf ? shelfSlot : dollUnder(ndc)) : null;
		if (id) {
			pick(id);
			grabbed = true;
		}
		// the bookcase isn't part of the board: a press on it never orbits the camera
		if (id || (overShelf && ev.button === 0)) {
			ev.stopImmediatePropagation();
			ev.preventDefault();
		}
		invalidate();
	};
	const onup = (ev: PointerEvent): void => {
		cursor.pressed = false;
		invalidate();
		const moved = !down || down.distanceTo(new Vector2(ev.clientX, ev.clientY)) > 5;
		down = null;
		// what's under the release: over the canvas read it now; over the page's chrome nothing is
		// (a doll let go there goes back to the shelf)
		// (not `ev.target`: the orbit controls capture the pointer on their wrapper, so a real mouse's
		// release always targets that wrapper, never the canvas; ask what lies under the point instead)
		const under = document.elementFromPoint(ev.clientX, ev.clientY);
		if (under && (under === renderer.domElement || under.contains(renderer.domElement))) probe(ev);
		else {
			over = null;
			overShelf = false;
		}
		if (grabbed) {
			grabbed = false;
			// dragged: let go over a tile (or back on the shelf); a plain click keeps carrying it
			if (moved && cast.carrying) {
				if (over && !overShelf) drop(over);
				else cast.carrying = null;
			}
			return;
		}
		if (moved) return; // that was an orbit drag
		if (ev.button === 2) {
			cast.carrying = null; // right-click: back to the shelf
		} else if (cast.carrying) {
			if (overShelf)
				cast.carrying = null; // put it back on the shelf
			else if (over) drop(over);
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
	// capture: runs before the board's own pointer handler, which reads cursor.overShelf
	el.addEventListener('pointermove', onmove, true);
	el.addEventListener('pointerdown', ondown, true);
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
	const goal = new Vector3();
	const tip = new Vector3();
	const pinch = new Vector3();

	/** How far the cursor has come toward the bookcase: 1 on it, 0 from 180 px to its left or 90 px above or below. */
	const approach = (b: ScreenRect): number => {
		const dx = Math.max(0, b.left - cursor.x);
		const dy = 2 * Math.max(0, cursor.y - b.bottom, b.top - cursor.y);
		return 1 - MathUtils.smoothstep(Math.hypot(dx, dy), 0, 180);
	};

	/** Rotation for a tilt (x tips the top toward -x, z toward -z) on top of facing the camera. */
	const tilted = (t: Vector2, face: number): Quaternion =>
		qTilt.setFromEuler(eTilt.set(t.y, 0, -t.x)).multiply(qFace.setFromAxisAngle(UP, face));

	useTask(
		(delta) => {
			const dt = Math.min(delta, 1 / 30);
			const cam = camera.current as OrthographicCamera;
			// dolls face the camera (from its axes: panning moves its position)
			const { phi } = towardCamera(cam, dir);
			const face = Math.atan2(dir.x, dir.z);
			const carrying = cast.carrying;
			let busy = false;
			const ease = (v: number, to: number, k: number): number =>
				v + (to - v) * (1 - Math.exp(-dt * k));
			const canvas = renderer.domElement;
			shelf.place(canvas.clientWidth, canvas.clientHeight);

			// a doll just picked up (from the board or the shelf) starts at its own height
			if (carrying !== lastCarrying) {
				// the carried doll moves to the top layer (swinging it doesn't redraw the house) and back
				if (lastCarrying) {
					const g = dolls.get(lastCarrying)!;
					castsHandShadow(g, false);
					g.scale.setScalar(SCALE);
					root.add(g);
				}
				if (carrying) {
					lift = heights.get(carrying)! + 0.05;
					swing.set(0, 0);
					swingVel.set(0, 0);
					const g = dolls.get(carrying)!;
					castsHandShadow(g, true);
					handScene.add(g);
				}
				topLayer.casters = carrying ? [hand.root, dolls.get(carrying)!] : [hand.root];
				lastCarrying = carrying;
				dirty(true);
			}

			// toward the shelf: from 180 px left of it (90 px above or below it), the hand rises, grows
			// and turns north-east; over any tile of the board it stays a board hand (with its shadow
			// and the drop outline), even right next to the case
			const toward = overShelf ? 1 : !inside ? nearShelf : over ? 0 : approach(shelf.rect());
			nearShelf = ease(nearShelf, toward, 14);
			const s = nearShelf;
			const k = 100 / cam.zoom; // world units per shelf unit (100 px)
			const handScale = MathUtils.lerp(HAND_SCALE, (SHELF_HAND * k) / 0.25, s);
			const grow = handScale / HAND_SCALE;
			// the point under the cursor just in front of the shelf, at the shelf's depth from the camera
			ray.setFromCamera(lastNdc, cam);
			ray.ray.at(SHELF_DEPTH - 0.7 * k - cam.near, shelfAt);

			// the hand floats above the hovered floor point: low when empty, high enough to carry a doll
			const targetLift = carrying ? heights.get(carrying)! + 0.45 : 0.32;
			lift = ease(lift, targetLift, 8);
			prevHand.copy(handPos);
			goal.copy(hit).addScaledVector(UP, lift).lerp(shelfAt, s);
			handPos.lerp(goal, 1 - Math.exp(-dt * 30));
			prevVel.copy(handVel);
			handVel.copy(handPos).sub(prevHand).divideScalar(Math.max(dt, 1e-3));
			handAcc.copy(handVel).sub(prevVel).divideScalar(Math.max(dt, 1e-3)).clampLength(0, 60);
			const handShown = inside && (floorHit || overShelf || s > 0.02);
			if (needCast && floorHit) {
				castSurface();
				needCast = false;
			}
			// pose: point, tap on click, ready over a doll, pinch while carrying
			grip = ease(grip, carrying ? 1 : 0, 14);
			tap = ease(tap, cursor.pressed ? 1 : 0, 30);
			ready = ease(ready, cursor.ready && !carrying ? 1 : 0, 12);
			if (
				Math.abs(tap - (cursor.pressed ? 1 : 0)) > 0.01 ||
				Math.abs(grip - (carrying ? 1 : 0)) > 0.01 ||
				Math.abs(ready - (cursor.ready && !carrying ? 1 : 0)) > 0.01 ||
				Math.abs(toward - s) > 0.002
			)
				busy = true;
			// orientation from the camera: the finger leans north-west over the house, north-east at the
			// shelf, mostly up the screen and only partly into depth, so you see the back of the hand
			const e = cam.matrixWorld.elements;
			R.set(e[0], e[1], e[2]);
			U.set(e[4], e[5], e[6]);
			V.set(-e[8], -e[9], -e[10]);
			const lean = -0.55 + 1.1 * s;
			aimHand(
				V.clone()
					.multiplyScalar(0.45)
					.addScaledVector(R, lean * 1.2)
					.addScaledVector(U, 0.6),
				new Vector3(0, -1, 0).addScaledVector(R, -0.15 * Math.sign(lean)),
				qPoint
			);
			// ready to pinch: fingers down and a little away, thumb side toward the camera, so the open
			// "C" between thumb and index reads (the thumb is on the hand's -x side)
			const fingerReady = V.clone()
				.multiplyScalar(0.55)
				.addScaledVector(U, -1)
				.addScaledVector(R, lean * 0.5);
			const yReady = fingerReady.clone().normalize().negate();
			aimHand(fingerReady, new Vector3().crossVectors(yReady, V), qReady);
			aimHand(
				V.clone()
					.multiplyScalar(0.35)
					.add(new Vector3(0, -1, 0)),
				V.clone().negate().addScaledVector(UP, 0.3),
				qCarry
			);
			hand.setPose(grip, tap, ready);
			hand.root.visible = handShown;
			// the hand's shadow (and the carried doll's, darker: it shows where the doll hangs over the floor)
			topLayer.shadow = handShown ? (carrying ? 0.8 : 0.5) * (1 - s) : 0;
			hand.root.quaternion.slerpQuaternions(qPoint, qReady, ready).slerp(qCarry, grip);
			hand.root.scale.setScalar(handScale);
			hand.root.position.set(0, 0, 0);
			hand.root.updateMatrixWorld(true);
			// place it: fingertip just above the surface (pointing), pinch at the carry point (carrying)
			pointAt.copy(surface).addScaledVector(UP, HOVER).lerp(shelfAt, s);
			// on the board the open pinch waits above the hovered doll's head; on the shelf the hand
			// follows the mouse freely (the pinch, not the fingertip, sits at the cursor)
			if (cast.hover && !shelfSlot) pointAt.lerp(headAt, ready);
			anchor.lerpVectors(
				hand.tip.getWorldPosition(tip),
				hand.pinch.getWorldPosition(pinch),
				Math.max(grip, ready)
			);
			hand.root.position.copy(pointAt).lerp(handPos, grip).sub(anchor);
			if (handShown && (goal.distanceTo(handPos) > 0.002 || Math.abs(targetLift - lift) > 0.002))
				busy = true;

			for (const [id, g] of dolls) {
				const at = cast.placed[id];
				const body = bodies[id];
				if (id === carrying) {
					// a pendulum hanging from the pinch: the hand's acceleration swings it, damping settles it
					const L = heights.get(id)! * 0.6 * grow;
					swingVel.x += (-(G / L) * swing.x - handAcc.x / L - 3 * swingVel.x) * dt;
					swingVel.y += (-(G / L) * swing.y - handAcc.z / L - 3 * swingVel.y) * dt;
					swing.addScaledVector(swingVel, dt).clampLength(0, 0.9);
					g.visible = handShown;
					g.scale.setScalar(SCALE * grow);
					g.quaternion.copy(tilted(swing, face));
					hang.set(0, -heights.get(id)! * grow, 0).applyQuaternion(qTilt);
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
							if (snow && fx?.dropPuff) snow.puff(body.pos, Math.min(1, -body.vel.y / 4));
							body.vel.y = -body.vel.y * 0.28;
							body.spin.x += body.vel.x * 2 + 1.2 * Math.sign(body.tilt.x || 1);
						} else {
							body.vel.y = 0;
							body.landed = true;
						}
					}
					const kk = body.landed ? 160 : 25;
					body.spin.x += (-kk * body.tilt.x - 9 * body.spin.x) * dt;
					body.spin.y += (-kk * body.tilt.y - 9 * body.spin.y) * dt;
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
				const lifted = cast.hover?.id === id && !shelfSlot ? 0.04 : 0;
				g.position.set(at[0] - 2, F + lifted, at[1] - 2);
				g.quaternion.copy(tilted(new Vector2(), face));
			}
			// doll idles: never while one is carried, never the hovered or a falling doll, one at a time
			const idling = idles.step({
				time: performance.now() / 1000,
				on: idleFx.object.visible,
				eligible: carrying
					? []
					: SUSPECTS.map((t) => t.id).filter(
							(id) => !!cast.placed[id] && !bodies[id] && cast.hover?.id !== id
						)
			});
			idles.apply();
			if (idling) busy = true;
			// Top view: cameos over the placed dolls (fading in as the camera tilts down), if switched on
			cameos.group.visible = vibe.board.cameos;
			cameos.update(cam, phi, (id) => {
				const g = dolls.get(id)!;
				return cast.placed[id] && id !== carrying ? [g.position, heights.get(id)!] : null;
			});
			// the carried doll's contact shadow, straight below its base
			const held = carrying ? dolls.get(carrying)! : null;
			blob.visible = !!held && handShown && s < 0.98;
			if (held && blob.visible) {
				const { x, y, z } = held.position;
				const ground = surfaceBelow(x, y + 0.05, z);
				const h = Math.max(0, y - ground); // how high the doll's base hangs
				const r = 0.42 * (1 + 0.6 * Math.min(h, 1.5)); // spreads as it rises
				blob.scale.set(r, r, 1);
				blob.position.set(x, ground + 0.012, z);
				blobMat.opacity = 0.85 * (1 - 0.45 * Math.min(h / 1.5, 1)) * (1 - s);
			}
			// the drop target while carrying over a tile
			const aiming = !!carrying && !!over && !overShelf && handShown;
			target.visible = aiming;
			if (aiming && carrying && over) {
				targetMat.color.set(SUSPECTS.find((t) => t.id === carrying)!.color);
				target.position.set(over[0] - 2, F + 0.035, over[1] - 2);
			}
			// Christmas snow: falling flakes keep the (cheap) top layer animating; puffs while they last
			if (snow) {
				const puffing = snow.update(performance.now() / 1000, dt, cam, zoom0);
				snow.fall.visible = !!fx?.snowfall && vibe.fx.snow;
				if (puffing || snow.fall.visible) busy = true;
			}
			// ambient animations: the top layer redraws every frame while they run (paused when hidden)
			const animating = ambient.update({
				time: performance.now() / 1000,
				dt,
				cam,
				pxH: renderer.getDrawingBufferSize(bufSize).y,
				scene,
				ready: view.ready,
				on: !!THEME.effects?.ambient && vibe.fx.ambient && !document.hidden,
				kinds: vibe.fx.kinds,
				night: vibe.mood === 'gaslight'
			});
			if (animating) busy = true;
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
	const hoverId = $derived(cast.hover?.id); // changes only when another doll is hovered
	// a hovered doll on the board lifts a little: that's in the house
	$effect(() => {
		void hoverId;
		dirty(true);
		invalidate();
	});

	onDestroy(() => {
		delete castActions.lift;
		delete castActions.land;
		handScene.remove(hand.root);
		topLayer.shelf = null;
		topLayer.idle = null;
		idles.dispose();
		hand.dispose();
		shelf.dispose();
		el.removeEventListener('pointermove', onmove, true);
		el.removeEventListener('pointerdown', ondown, true);
		el.removeEventListener('pointerleave', onleave);
		window.removeEventListener('pointerup', onup);
		window.removeEventListener('keydown', onkey);
		const disposeOne = bisque ? disposeDoll : disposeFigure;
		for (const g of dolls.values()) disposeOne(g);
		for (const s of shelf.slots) disposeOne(s.doll);
		overlay.remove(cameos.group, target, blob);
		blobTex.dispose();
		blobMat.dispose();
		blob.geometry.dispose();
		cameos.dispose();
		if (snow) {
			overlay.remove(snow.fall, snow.puffs);
			snow.dispose();
		}
		overlay.remove(ambient.group);
		ambient.dispose();
		targetMat.map?.dispose();
		targetMat.dispose();
	});
</script>

<T is={root} />
