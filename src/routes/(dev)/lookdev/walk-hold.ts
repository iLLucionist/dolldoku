/**
 * SPIKE-005 (throwaway): a doll held in first person. Picked up, a copy of the board doll is drawn
 * in the top layer's hand scene (walls never cut it) at the lower right of the view, following the
 * walk camera with a gentle bob while walking and a lagging sway when turning. Two ways to get it
 * there (the A/B question): `shrink` flies it from its cell to the hand while it shrinks to hand
 * size (and back, growing, onto the target cell), `none` makes it appear in the hand at once. While
 * held, a pulsing marker on the floor shows the cell the crosshair aims at.
 */
import {
	AgXToneMapping,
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
		 * to the hand (`shrink`), or appears there (`none`).
		 */
		take: (source: Object3D, mode: 'shrink' | 'none', cam: Camera): void => {
			remove();
			source.updateMatrixWorld(true);
			const from = poseOf(source);
			base = from.scale;
			doll = source.clone(true);
			doll.visible = true;
			doll.userData = {};
			hand.add(doll);
			if (mode === 'shrink')
				flight = {
					t0: performance.now(),
					ms: HOLD.ms,
					from,
					to: 'hand',
					ease: out,
					arc: 0.18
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
		},
		/** The camera turned by (dx, dy) mouse pixels: the doll lags behind. */
		nudge: (dx: number, dy: number): void => {
			sway.vx += dx * 0.0016;
			sway.vy += dy * 0.0016;
		},
		/** Per frame: bob (`moving`: walking now), sway, flights. Returns true while something moves. */
		update: (cam: Camera, dt: number, moving: boolean): boolean => {
			if (!doll) return false;
			walking += ((moving ? 1 : 0) - walking) * (1 - Math.exp(-dt * 8));
			phase += dt * 9 * walking;
			// a damped spring pulls the sway back
			sway.vx += (-60 * sway.x - 11 * sway.vx) * dt;
			sway.vy += (-60 * sway.y - 11 * sway.vy) * dt;
			sway.x = Math.max(-0.6, Math.min(0.6, sway.x + sway.vx * dt));
			sway.y = Math.max(-0.6, Math.min(0.6, sway.y + sway.vy * dt));
			const f = flight;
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
			hand.onBeforeRender = () => {};
			hand.onAfterRender = () => {};
			overlay.remove(marker);
			markerMat.map?.dispose();
			markerMat.dispose();
			marker.geometry.dispose();
		}
	};
};
