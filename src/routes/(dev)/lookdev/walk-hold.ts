/**
 * SPIKE-005 (throwaway): a doll held in first person. Picked up, a copy of the board doll is drawn
 * in the top layer's hand scene (walls never cut it) at the lower right of the view, following the
 * walk camera with a gentle bob while walking and a lagging sway when turning. Two ways to get it
 * there (the A/B question): `shrink` flies it from its cell to the hand while it shrinks to hand
 * size (and back, growing, onto the target cell), `none` makes it appear in the hand at once. While
 * held, a pulsing marker on the floor shows the cell the crosshair aims at.
 *
 * Round 2: the orbit view's hand (hand.ts) holds it, pinching the head. It slides in from the lower
 * right as the doll is picked up, closes as the doll arrives, opens to let go and slides away again.
 */
import {
	AgXToneMapping,
	Box3,
	CylinderGeometry,
	type MeshPhysicalMaterial,
	type SkinnedMesh,
	type Camera,
	NoToneMapping,
	type ToneMapping,
	Euler,
	Mesh,
	MeshBasicMaterial,
	type Object3D,
	PlaneGeometry,
	Quaternion,
	type Scene,
	Vector3
} from 'three';
import { aimHand } from './cursor.ts';
import { buildHand } from './hand.ts';
import { F } from './house.ts';
import { cellMarker } from './textures.ts';
import { occludeByHouse } from './toplayer.ts';
import { WALLS } from './walk-collide.ts';

/** The held pose, in the walk camera's space, and the timings. */
export const HOLD = {
	/** Where the doll's feet are, in camera space (right, up, back). */
	at: new Vector3(0.36, -0.42, -0.85),
	/** Its turn in the hand: three-quarters toward the middle of the view, leaning back a little. */
	turn: new Euler(0.18, -0.7, 0.08),
	/** Hand size: a fraction of the doll's board size. */
	scale: 0.25,
	/** The flight between the cell and the hand (shrink mode). */
	ms: 320,
	/** How far away a cell can be aimed at. */
	reach: 3,
	/** Where the doll is let go above its cell (it falls and bounces from there). */
	dropHeight: 0.24
};

/** Round 2: the hand that holds it, in camera space (tuned by eye). */
export const GRIP = {
	/** The orbit view's hand-to-doll ratio (hand 2.6 against dolls at board size), times HOLD.scale. */
	scale: 2.6,
	/**
	 * Where the fingers point: forward, a little left and up, so the wrist and arm run back toward
	 * you and out at the lower right of the view (fingers down put the arm above the doll: someone
	 * else's hand reaching in).
	 */
	finger: new Vector3(-0.3, 0.4, -1),
	/** Which way the palm faces: down onto the head, a little toward the middle. */
	palm: new Vector3(-0.3, -1, 0.3),
	/** Where it slides in from (and out to), relative to where it holds. */
	away: new Vector3(0.35, -0.4, 0.1),
	/** The pinch sits this far up the doll (of its height): just under the top of the head. */
	head: 0.94
};

/** Distance from a floor point to the nearest wall segment. */
export const wallDistance = (x: number, z: number): number =>
	Math.min(
		...WALLS.map(({ a, b }) => {
			const dx = b[0] - a[0];
			const dz = b[1] - a[1];
			const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
			return Math.hypot(x - (a[0] + dx * t), z - (a[1] + dz * t));
		})
	);

/**
 * The coat sleeve carried on up the forearm: hand.ts ends it in a closed cap at the wrist, which
 * in first person shows as a stump. A long, slightly widening tube in the sleeve's own tweed runs
 * from inside the sleeve back past the edge of the view. Millimetres, in the hand's body frame.
 */
const addForearm = (root: Object3D): Mesh => {
	let cloth: Mesh | undefined;
	root.traverse((o) => {
		const m = o as Mesh;
		if (!cloth && m.isMesh && !(m as SkinnedMesh).isSkinnedMesh)
			if ((m.material as MeshPhysicalMaterial).isMeshPhysicalMaterial) cloth = m;
	});
	const L = 520;
	const geo = new CylinderGeometry(50, 42.5, L, 40, 1, true);
	geo.translate(0, 95 + L / 2, 0);
	geo.scale(1, 1, 35 / 43);
	// the tweed half of the cloth atlas, tiled every 60 mm like the sleeve
	const uv = geo.getAttribute('uv');
	for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + 0.5 * uv.getX(i), (uv.getY(i) * L) / 60);
	const mesh = new Mesh(geo, cloth!.material);
	mesh.frustumCulled = false;
	cloth!.parent!.add(mesh);
	return mesh;
};

/**
 * The top of a doll's head at scale 1: the highest point within 0.1 of its axis, so a prop held up
 * at the side (Miss Hartley's duster) isn't taken for the head. The whole box if nothing is there.
 */
const headTop = (doll: Object3D): number => {
	doll.updateMatrixWorld(true);
	const inv = doll.matrixWorld.clone().invert();
	const v = new Vector3();
	let top = -Infinity;
	doll.traverse((o) => {
		const m = o as Mesh;
		if (!m.isMesh || !m.visible) return;
		const p = m.geometry.getAttribute('position');
		const toDoll = inv.clone().multiply(m.matrixWorld);
		for (let i = 0; i < p.count; i++) {
			v.fromBufferAttribute(p, i).applyMatrix4(toDoll);
			if (Math.hypot(v.x, v.z) < 0.1) top = Math.max(top, v.y);
		}
	});
	return Number.isFinite(top) ? top : new Box3().setFromObject(doll).max.y;
};

/** Ease in and out (cubic). */
const inOut = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
/** Ease out (cubic): a quick snatch that settles. */
const out = (t: number): number => 1 - Math.pow(1 - t, 3);

type Pose = { pos: Vector3; quat: Quaternion; scale: number };
type Flight = {
	t0: number;
	ms: number;
	from: Pose;
	/** Where it flies: the hand (follows the camera), or a fixed world pose. */
	to: 'hand' | Pose;
	ease: (t: number) => number;
	arc: number;
	done?: () => void;
};

/** The held doll, its flights and the floor marker. `hand` draws it, `overlay` holds the marker. */
export const buildHold = (hand: Scene, overlay: Scene) => {
	const markerMat = new MeshBasicMaterial({
		map: cellMarker(),
		transparent: true,
		depthWrite: false,
		polygonOffset: true,
		polygonOffsetFactor: -4
	});
	occludeByHouse(markerMat, 0.5); // seen through the sofa that covers it, fainter
	const marker = new Mesh(new PlaneGeometry(1, 1), markerMat);
	marker.rotation.x = -Math.PI / 2;
	marker.visible = false;
	overlay.add(marker);

	let doll: Object3D | null = null;
	let base = 1; // the doll's board scale
	// tone mapped as the post chain does the house (AgX), so the held doll and the board doll match
	let keepTone: ToneMapping = NoToneMapping;
	hand.onBeforeRender = (r) => {
		keepTone = r.toneMapping;
		if (doll) r.toneMapping = AgXToneMapping;
	};
	hand.onAfterRender = (r) => {
		r.toneMapping = keepTone;
	};
	let flight: Flight | null = null;
	// bob and sway state
	let phase = 0;
	let walking = 0;
	const sway = { x: 0, y: 0, vx: 0, vy: 0 };
	const handPose: Pose = { pos: new Vector3(), quat: new Quaternion(), scale: 1 };
	const local = new Vector3();
	const qLocal = new Quaternion();
	const qSway = new Quaternion();
	const eSway = new Euler();

	// Round 2: the hand. Not tone mapped (the renderer has none, so it looks like the orbit view's
	// hand while onBeforeRender switches to AgX for the doll).
	const grip = buildHand();
	grip.root.visible = false;
	grip.root.traverse((o) => {
		const m = (o as Mesh).material;
		if (m) for (const x of [m].flat()) x.toneMapped = false;
	});
	hand.add(grip.root);
	const forearm = addForearm(grip.root);
	/** 0 out of view, 1 in place; 0 open, 1 pinching. Each eases toward its goal. */
	const g = { reach: 0, closed: 0, wantReach: 0, wantClosed: 0, letGo: false };
	/** The doll's height to its head top at scale 1 (measured on take). */
	let headH = 1;
	const head = new Vector3();
	const pinchAt = new Vector3();
	const qHand = new Quaternion();
	const slide = new Vector3();

	/** Puts the hand's pinch on the held pose's head, slid out by `1 - reach`. */
	const placeHand = (cam: Camera, pose: Pose): void => {
		grip.setPose(g.closed, 0, 1 - g.closed);
		grip.root.quaternion
			.copy(cam.quaternion)
			.multiply(qSway)
			.multiply(aimHand(GRIP.finger, GRIP.palm, qHand));
		grip.root.scale.setScalar(GRIP.scale * HOLD.scale);
		grip.root.position.set(0, 0, 0);
		grip.root.updateMatrixWorld(true);
		grip.pinch.getWorldPosition(pinchAt);
		head
			.set(0, headH * GRIP.head * pose.scale, 0)
			.applyQuaternion(pose.quat)
			.add(pose.pos);
		slide
			.copy(GRIP.away)
			.multiplyScalar(1 - g.reach)
			.applyQuaternion(cam.quaternion);
		grip.root.position.copy(head).sub(pinchAt).add(slide);
		grip.root.visible = g.reach > 0.002;
	};

	/** The hand's world pose this frame, from the camera, bob and sway. */
	const handAt = (cam: Camera): Pose => {
		const bob = walking * 0.012;
		local
			.copy(HOLD.at)
			.add(
				new Vector3(
					Math.cos(phase) * bob - sway.x * 0.05,
					Math.abs(Math.sin(phase)) * bob * 1.2 + sway.y * 0.04,
					0
				)
			);
		handPose.pos.copy(local).applyMatrix4(cam.matrixWorld);
		qLocal.setFromEuler(HOLD.turn);
		qSway.setFromEuler(eSway.set(sway.y * 0.25, sway.x * 0.5, -sway.x * 0.35));
		handPose.quat.copy(cam.quaternion).multiply(qSway).multiply(qLocal);
		handPose.scale = base * HOLD.scale;
		return handPose;
	};

	const poseOf = (o: Object3D): Pose => ({
		pos: o.getWorldPosition(new Vector3()),
		quat: o.getWorldQuaternion(new Quaternion()),
		scale: o.getWorldScale(new Vector3()).x
	});

	const apply = (p: Pose): void => {
		if (!doll) return;
		doll.position.copy(p.pos);
		doll.quaternion.copy(p.quat);
		doll.scale.setScalar(p.scale);
	};

	const remove = (): void => {
		if (doll) hand.remove(doll);
		doll = null;
		flight = null;
	};

	return {
		marker,
		/** Something is held or still flying. */
		busy: (): boolean => !!doll,
		/**
		 * Takes a copy of the board doll `source` (already lifted off the board): it flies and shrinks
		 * to the hand (`shrink`), or appears there (`none`); `shelf` (SPIKE-007) rises from below.
		 */
		take: (source: Object3D, mode: 'shrink' | 'none' | 'shelf', cam: Camera): void => {
			remove();
			source.updateMatrixWorld(true);
			const from = poseOf(source);
			base = from.scale;
			if (mode === 'shelf') {
				// SPIKE-007, the quick picker: from the shelf (out of view) it rises up into the hand, growing
				// from nothing, as Q's stow in reverse
				const to = handAt(cam);
				from.pos.copy(to.pos).addScaledVector(new Vector3(0, -1, 0), 0.25);
				from.quat.copy(to.quat);
				from.scale = 0.001;
			}
			doll = source.clone(true);
			doll.visible = true;
			doll.userData = {};
			// its head height at scale 1 (where the hand pinches it)
			doll.position.set(0, 0, 0);
			doll.quaternion.identity();
			doll.scale.setScalar(1);
			headH = headTop(doll);
			apply(from);
			hand.add(doll);
			// the hand comes to meet it; in `none` mode it is there at once, pinching
			g.letGo = false;
			g.wantReach = 1;
			g.wantClosed = mode === 'none' ? 1 : 0;
			if (mode === 'none') g.reach = g.closed = 1;
			if (mode !== 'none')
				flight = {
					t0: performance.now(),
					ms: mode === 'shelf' ? 260 : HOLD.ms,
					from,
					to: 'hand',
					ease: out,
					arc: mode === 'shelf' ? 0 : 0.18
				};
			else apply(handAt(cam));
		},
		/**
		 * Puts the held doll on `cell` (whose centre is at `centre`, facing `face`): it flies there and
		 * grows (`shrink`), or vanishes from the hand; then `land` lets the board doll fall from above.
		 */
		put: (
			centre: Vector3,
			face: Quaternion,
			mode: 'shrink' | 'none',
			land: (from: Vector3) => void
		): void => {
			if (!doll) return;
			const above = centre.clone().setY(F + HOLD.dropHeight);
			// the hand opens, then slides away
			g.letGo = true;
			g.wantClosed = 0;
			if (mode === 'none') {
				remove();
				land(above);
				return;
			}
			flight = {
				t0: performance.now(),
				ms: HOLD.ms,
				from: poseOf(doll),
				to: { pos: above, quat: face.clone(), scale: base },
				ease: inOut,
				arc: 0.12,
				done: () => {
					remove();
					land(above);
				}
			};
		},
		/** Back to the shelf: it drops out of the hand, shrinking away (`shrink`), or vanishes. */
		stow: (mode: 'shrink' | 'none', cam: Camera): void => {
			if (!doll) return;
			g.letGo = true;
			g.wantClosed = 0;
			if (mode === 'none') return remove();
			const from = poseOf(doll);
			const to = handAt(cam);
			flight = {
				t0: performance.now(),
				ms: 220,
				from,
				to: {
					pos: to.pos.clone().addScaledVector(new Vector3(0, -1, 0), 0.25),
					quat: to.quat.clone(),
					scale: 0.001
				},
				ease: inOut,
				arc: 0,
				done: remove
			};
		},
		/** Gone at once (leaving the walk); a doll on its way down lands at once. */
		clear: (): void => {
			const done = flight?.done;
			flight = null;
			done?.();
			remove();
			g.reach = g.closed = g.wantReach = g.wantClosed = 0;
			grip.root.visible = false;
		},
		/** The camera turned by (dx, dy) mouse pixels: the doll lags behind. */
		nudge: (dx: number, dy: number): void => {
			sway.vx += dx * 0.0016;
			sway.vy += dy * 0.0016;
		},
		/** Per frame: bob (`moving`: walking now), sway, flights. Returns true while something moves. */
		update: (cam: Camera, dt: number, moving: boolean): boolean => {
			// (the hand keeps moving after the doll is gone, until it has slid out)
			if (!doll && g.reach < 0.002 && !grip.root.visible) return false;
			walking += ((moving ? 1 : 0) - walking) * (1 - Math.exp(-dt * 8));
			phase += dt * 9 * walking;
			// a damped spring pulls the sway back
			sway.vx += (-60 * sway.x - 11 * sway.vx) * dt;
			sway.vy += (-60 * sway.y - 11 * sway.vy) * dt;
			sway.x = Math.max(-0.6, Math.min(0.6, sway.x + sway.vx * dt));
			sway.y = Math.max(-0.6, Math.min(0.6, sway.y + sway.vy * dt));
			// the hand: in while it holds, out once it has let go and opened
			if (g.letGo && g.closed < 0.35) g.wantReach = 0;
			const f = flight;
			// the pinch closes as the doll arrives at the end of its flight to the hand
			if (!g.letGo) {
				const arrive = f?.to === 'hand' ? (performance.now() - f.t0) / f.ms : 1;
				g.wantClosed = arrive > 0.7 ? 1 : 0;
			}
			const rate = (r: number): number => 1 - Math.exp(-dt * r);
			g.reach += (g.wantReach - g.reach) * rate(g.wantReach > g.reach ? 10 : 7);
			g.closed += (g.wantClosed - g.closed) * rate(16);
			if (Math.abs(g.wantReach - g.reach) < 0.002) g.reach = g.wantReach;
			placeHand(cam, handAt(cam));
			if (!doll) return true;
			if (!f) {
				apply(handAt(cam));
				return true;
			}
			const t = Math.min(1, (performance.now() - f.t0) / f.ms);
			const k = f.ease(t);
			const to = f.to === 'hand' ? handAt(cam) : f.to;
			// the size changes near the cell: it shrinks early on the way up and grows late on the way
			// down (a board-size doll close to the eye would tower over the view)
			const ks = to.scale < f.from.scale ? 1 - (1 - k) * (1 - k) : k * k * k;
			const p: Pose = {
				pos: f.from.pos.clone().lerp(to.pos, k),
				quat: f.from.quat.clone().slerp(to.quat, k),
				// scale in log space: shrinking reads as steady, not sudden at the end
				scale: Math.exp(Math.log(f.from.scale) + (Math.log(to.scale) - Math.log(f.from.scale)) * ks)
			};
			p.pos.y += Math.sin(Math.PI * k) * f.arc;
			apply(p);
			if (t >= 1) {
				flight = null;
				f.done?.();
			}
			return true;
		},
		/** Shows the marker on a cell (or hides it): the doll's colour when it can go there, grey if not. */
		mark: (cell: [number, number] | null, color: string, ok: boolean, time: number): void => {
			marker.visible = !!cell;
			if (!cell) return;
			marker.position.set(cell[0] - 2, F + 0.035, cell[1] - 2);
			markerMat.color.set(ok ? color : '#8a8078');
			// a slow pulse: it invites the click
			const pulse = 0.5 + 0.5 * Math.sin(time * 4.2);
			markerMat.opacity = ok ? 0.65 + 0.35 * pulse : 0.45;
			marker.scale.setScalar(ok ? 0.94 + 0.04 * pulse : 0.94);
		},
		dispose: (): void => {
			remove();
			hand.remove(grip.root);
			forearm.geometry.dispose();
			grip.dispose();
			hand.onBeforeRender = () => {};
			hand.onAfterRender = () => {};
			overlay.remove(marker);
			markerMat.map?.dispose();
			markerMat.dispose();
			marker.geometry.dispose();
		}
	};
};
