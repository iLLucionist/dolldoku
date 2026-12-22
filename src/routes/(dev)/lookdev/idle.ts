/**
 * SPIKE-002 round 5 (throwaway): doll idles. Now and then (a seeded timetable) one doll on the board
 * comes alive for a second or two, like a wooden toy: it looks round, rocks on its base, hops a step
 * aside and back, bows, waves a free hand or scratches its nose. Never two at once, never the doll
 * under the hand, never while a doll is carried.
 *
 * Cheap: the doll is lifted out of the cached house picture for its idle (one house redraw out, one
 * back) and drawn alone in the top layer, lit by the house's own lights (`IDLE_LAYER`), tone mapped
 * like the post chain and hidden behind walls and furniture by the house's depth. It keeps its shadow
 * on the floor (the shadow map isn't redrawn for so small a move).
 *
 * The switch is the ambient layer's: one effect labelled 'Dolls' (per theme, in the ✦ menu).
 */
import {
	AgXToneMapping,
	type Camera,
	type Group,
	type Light,
	type Material,
	type Mesh,
	type Object3D,
	Quaternion,
	type Scene,
	Vector3,
	type WebGLRenderer
} from 'three';
import { rng } from './dolls.ts';
import { buildMatcher, GRADE, gradeMaterial, screenRect } from './idle-match.ts';
import { occludeByHouse } from './toplayer.ts';

/** The layer an idling doll and every light are on: the top layer draws it with the house's lights. */
export const IDLE_LAYER = 4;

/** A pose on top of the doll's place: offset in its own frame (x right, z toward the viewer), lift, turns, arm swings. */
export type Pose = {
	side: number;
	fwd: number;
	lift: number;
	yaw: number;
	/** Tip forward (+) or back (-), radians, about the front edge of the base. */
	pitch: number;
	/** Rock left (+) or right (-), radians. */
	roll: number;
	/** 0..1: how far each free arm is at its gesture's goal. */
	armL: number;
	armR: number;
	/** The arm gesture's goal: up and out (a wave) or the hand to the face (a scratch). */
	gesture: 'wave' | 'scratch';
	/** A small wiggle about the goal (radians), for waving and scratching. */
	wiggle: number;
};

const REST: Pose = {
	side: 0,
	fwd: 0,
	lift: 0,
	yaw: 0,
	pitch: 0,
	roll: 0,
	armL: 0,
	armR: 0,
	gesture: 'wave',
	wiggle: 0
};

/** Ease in and out (smoothstep). */
const ease = (t: number): number => {
	const x = Math.min(1, Math.max(0, t));
	return x * x * (3 - 2 * x);
};
/** Up, hold, down over 0..1: rises over `a`, holds until `1 - a`, falls. */
const plateau = (t: number, a = 0.25): number => ease(t / a) * ease((1 - t) / a);
/** A hop's height over 0..1 (a parabola). */
const hopAt = (t: number): number => (t > 0 && t < 1 ? 4 * t * (1 - t) : 0);

/** An idle motion: its length in seconds, whether it needs a free arm, and its pose at 0..1. */
export type Motion = {
	name: string;
	seconds: number;
	arm?: 'any';
	pose: (t: number, side: 1 | -1) => Pose;
};

/** The repertoire. `side` is ±1, chosen per idle from the seed (which way to look, step, or which arm). */
export const MOTIONS: Motion[] = [
	{
		name: 'look round',
		seconds: 2.2,
		pose: (t, s) => {
			// a glance one way, a pause, a glance the other way, back
			const a = ease(t / 0.2) * (1 - ease((t - 0.35) / 0.15));
			const b = ease((t - 0.45) / 0.15) * (1 - ease((t - 0.8) / 0.2));
			return { ...REST, yaw: s * 0.6 * a - s * 0.5 * b };
		}
	},
	{
		name: 'rock',
		seconds: 1.6,
		pose: (t, s) => ({ ...REST, roll: s * 0.14 * Math.sin(t * Math.PI * 4) * (1 - t) })
	},
	{
		name: 'step aside',
		seconds: 1.5,
		pose: (t, s) => {
			// two little hops: out a step, then back
			const out = t < 0.5 ? ease(t / 0.45) : 1 - ease((t - 0.5) / 0.45);
			const h = t < 0.5 ? hopAt(t / 0.45) : hopAt((t - 0.5) / 0.45);
			return { ...REST, side: s * 0.16 * out, lift: 0.05 * h, roll: -s * 0.12 * h };
		}
	},
	{
		name: 'hop',
		seconds: 1.0,
		pose: (t) => {
			const h = t < 0.5 ? hopAt(t / 0.5) : 0.3 * hopAt((t - 0.5) / 0.35);
			return { ...REST, lift: 0.08 * h, pitch: -0.08 * h };
		}
	},
	{
		name: 'bow',
		seconds: 1.6,
		pose: (t) => ({ ...REST, pitch: 0.32 * plateau(t, 0.3) })
	},
	{
		name: 'wave',
		seconds: 2.0,
		arm: 'any',
		pose: (t, s) => {
			const up = plateau(t, 0.22);
			const w = 0.3 * Math.sin(t * Math.PI * 8) * up;
			return {
				...REST,
				gesture: 'wave',
				armL: s > 0 ? up : 0,
				armR: s < 0 ? up : 0,
				wiggle: w,
				roll: -s * 0.04 * up
			};
		}
	},
	{
		name: 'scratch nose',
		seconds: 2.0,
		arm: 'any',
		pose: (t, s) => {
			const up = plateau(t, 0.25);
			const w =
				0.12 * Math.sin(t * Math.PI * 14) * ease((t - 0.25) / 0.1) * (1 - ease((t - 0.7) / 0.1));
			return {
				...REST,
				gesture: 'scratch',
				armL: s > 0 ? up : 0,
				armR: s < 0 ? up : 0,
				wiggle: w,
				pitch: 0.05 * up
			};
		}
	}
];

const UPV = new Vector3(0, 1, 0);
const tmpQ = new Quaternion();
const tmpV = new Vector3();
const restDir = new Vector3();
const goalDir = new Vector3();
const axis = new Vector3();
const tmpQ2 = new Quaternion();
const tip = new Quaternion();
/** The turned base's radius in figure units (figures.ts), the edge a doll rocks on. */
const BASE_R = 0.095;

/**
 * Turns a free arm (a pivot at the shoulder, `userData.wrist` its hand) toward its gesture's goal
 * by `k` (0..1): up and out to wave, forward and in to the face to scratch; `wiggle` rocks it there.
 */
const swingArm = (pivot: Object3D, k: number, p: Pose, top: number): void => {
	pivot.quaternion.identity();
	if (k <= 0) return;
	const [wx, wy, wz] = pivot.userData.wrist as [number, number, number];
	restDir.set(wx, wy, wz).normalize();
	const out = Math.sign(pivot.position.x) || 1; // +1 the doll's left arm, -1 its right
	if (p.gesture === 'wave') goalDir.set(out * 1.1, 0.8, 0.3).normalize();
	else {
		// toward the nose: the front of the head, a little below its top
		goalDir.set(-pivot.position.x, top * 0.8 - pivot.position.y, 0.11 - pivot.position.z);
		goalDir.normalize();
	}
	tmpQ.setFromUnitVectors(restDir, goalDir);
	pivot.quaternion.slerp(tmpQ, k);
	if (p.wiggle) {
		axis.crossVectors(goalDir, UPV);
		if (axis.lengthSq() < 1e-6) axis.set(1, 0, 0);
		pivot.quaternion.premultiply(tmpQ.setFromAxisAngle(axis.normalize(), p.wiggle * k));
	}
};

/** One doll as the idle system sees it: the board's doll, its pivots and its height (figure units). */
type Puppet = { id: string; doll: Group; arms: Object3D[]; top: number };

/** What the board tells the idle system each frame. */
export type IdleFrame = {
	/** Seconds, on the clock of `performance.now()`. */
	time: number;
	/** The idles' switch (the ambient layer and its 'Dolls' label). */
	on: boolean;
	/** Dolls that may idle now (on the board, still, not hovered); empty while one is carried. */
	eligible: string[];
};

/** The idle system Cast drives: `step` each frame, `apply` after the dolls are placed. */
export type Idles = {
	/** Advances the timetable; true while a doll idles (keep drawing frames). */
	step: (f: IdleFrame) => boolean;
	/** The idling doll, if any. */
	current: () => string | null;
	/** Applies the idle pose to the idling doll (call after its rest position and facing are set). */
	apply: () => void;
	/** Ends any idle at once (the doll goes back into the house picture). */
	stop: () => void;
	/** dev: the last colour match (pixels used, matrix, offset). */
	fitted: () => { pixels: number; m: number[]; b: number[] };
	/** dev: plays a motion (by name) on a doll at the next frame it may idle. */
	play: (id: string, motion?: string, side?: 1 | -1) => void;
	/** Draws the idling doll over the cached house picture (the top layer calls it after the house). */
	draw: (r: WebGLRenderer, scene: Scene, cam: Camera) => void;
	dispose: () => void;
};

/**
 * Builds the idles for the board's dolls. `changed` is called when a doll leaves or rejoins the
 * house picture (redraw the house once, not its shadows).
 */
export const buildIdles = (dolls: Map<string, Group>, seed: number, changed: () => void): Idles => {
	const r = rng(seed);
	const puppets = new Map<string, Puppet>(
		[...dolls].map(([id, doll]) => {
			const arms: Object3D[] = [];
			doll.traverse((o) => {
				if (o.name === 'armL' || o.name === 'armR') arms.push(o);
			});
			// the doll's height in its own units (its scale is set by Cast)
			let top = 0;
			doll.traverse((o) => {
				const m = o as Mesh;
				if (!m.isMesh) return;
				m.geometry.computeBoundingBox();
				top = Math.max(
					top,
					m.geometry.boundingBox!.max.y + (o.parent === doll ? 0 : o.parent!.position.y)
				);
			});
			return [id, { id, doll, arms, top }];
		})
	);
	/** Occluded, colour-matched copies of the dolls' materials, made once (programs are cached by key). */
	const copies = new Map<Material, Material>();
	const copyOf = (m: Material): Material => {
		let c = copies.get(m);
		if (!c) {
			c = m.clone();
			occludeByHouse(c);
			gradeMaterial(c);
			copies.set(m, c);
		}
		return c;
	};
	const swapped = new Map<Mesh, Material>();
	const lights: Light[] = [];
	const matcher = buildMatcher();
	let next = 4 + r() * 6;
	/** The idle playing: its doll, motion and side, when it started and how far it is (0..1). */
	let run: {
		p: Puppet;
		motion: Motion;
		side: 1 | -1;
		start: number;
		t: number;
		/** Out of the house picture yet (its first frame matches colours while it's still in it). */
		lifted: boolean;
	} | null = null;
	let forced: { id: string; motion?: string; side?: 1 | -1 } | null = null;
	/** dev: how many pixels the last colour match used (0: none, identity) */
	let fitted = 0;

	/** Moves a doll onto the idle layer with its occluded, colour-matched materials (or back). */
	const layer = (p: Puppet, out: boolean): void => {
		p.doll.traverse((o) => {
			const m = o as Mesh;
			if (!m.isMesh) return;
			if (out) {
				m.layers.set(IDLE_LAYER);
				swapped.set(m, m.material as Material);
				m.material = copyOf(m.material as Material);
			} else {
				m.layers.set(0);
				const orig = swapped.get(m);
				if (orig) m.material = orig;
				swapped.delete(m);
			}
		});
	};
	const end = (): void => {
		if (!run) return;
		for (const a of run.p.arms) a.quaternion.identity();
		if (run.lifted) {
			layer(run.p, false);
			changed();
		}
		run = null;
	};
	/** Draws the idle layer (the idling doll, lit by every light of the house) into the current target. */
	const render = (renderer: WebGLRenderer, scene: Scene, cam: Camera): void => {
		// every light on the idle layer too (once; a theme switch rebuilds everything)
		if (!lights.length)
			scene.traverse((o) => {
				if ((o as Light).isLight) {
					o.layers.enable(IDLE_LAYER);
					lights.push(o as Light);
				}
			});
		const mask = cam.layers.mask;
		const bg = scene.background;
		const tm = renderer.toneMapping;
		const autoShadow = renderer.shadowMap.autoUpdate;
		const needShadow = renderer.shadowMap.needsUpdate;
		cam.layers.set(IDLE_LAYER);
		scene.background = null;
		renderer.toneMapping = AgXToneMapping; // as the post chain's tone mapping
		renderer.shadowMap.autoUpdate = false;
		renderer.shadowMap.needsUpdate = false;
		renderer.render(scene, cam);
		renderer.shadowMap.autoUpdate = autoShadow;
		renderer.shadowMap.needsUpdate = needShadow;
		renderer.toneMapping = tm;
		scene.background = bg;
		cam.layers.mask = mask;
	};

	return {
		step: (f) => {
			if (run) {
				run.t = run.lifted ? (f.time - run.start) / run.motion.seconds : 0;
				if (!f.on || run.t >= 1 || !f.eligible.includes(run.p.id)) end();
				return !!run;
			}
			const force = forced && f.eligible.includes(forced.id) ? forced : null;
			if (!force && (!f.on || f.time < next || !f.eligible.length)) return false;
			forced = null;
			// the next one: a seeded doll, motion and side; an arm gesture only for a doll with a free arm
			const p = puppets.get(force?.id ?? f.eligible[Math.floor(r() * f.eligible.length)])!;
			const pool = MOTIONS.filter((m) => !m.arm || p.arms.length > 0);
			const motion =
				pool.find((m) => m.name === force?.motion) ?? pool[Math.floor(r() * pool.length)];
			let side: 1 | -1 = force?.side ?? (r() < 0.5 ? 1 : -1);
			if (motion.arm && !p.arms.some((a) => Math.sign(a.position.x) === side))
				side = -side as 1 | -1;
			next = f.time + motion.seconds + 5 + r() * 9;
			run = { p, motion, side, start: f.time, t: 0, lifted: false };
			return true;
		},
		current: () => run?.p.id ?? null,
		apply: () => {
			if (!run?.lifted) return;
			const { p, motion, side } = run;
			const pose = motion.pose(Math.min(1, Math.max(0, run.t)), side);
			const d = p.doll;
			// the doll's frame (it already faces the camera): x to its left, z toward the viewer
			const facing = tmpQ2.copy(d.quaternion).multiply(tmpQ.setFromAxisAngle(UPV, pose.yaw));
			d.position.add(tmpV.set(pose.side, 0, pose.fwd).applyQuaternion(d.quaternion));
			d.position.y += pose.lift;
			// tip about the edge of the base it rocks onto (pitch forward +, roll to its left +)
			tip.setFromAxisAngle(axis.set(1, 0, 0), pose.pitch);
			tip.multiply(tmpQ.setFromAxisAngle(axis.set(0, 0, 1), -pose.roll));
			const edge = tmpV.set(BASE_R * Math.sign(pose.roll), 0, BASE_R * Math.sign(pose.pitch));
			const shift = edge.clone().sub(edge.applyQuaternion(tip)).multiply(d.scale);
			d.position.add(shift.applyQuaternion(facing));
			d.quaternion.copy(facing).multiply(tip);
			for (const a of p.arms)
				swingArm(a, Math.sign(a.position.x) > 0 ? pose.armL : pose.armR, pose, p.top);
		},
		stop: end,
		fitted: () => ({
			pixels: fitted,
			m: [...GRADE.uIdleM.value.elements],
			b: GRADE.uIdleB.value.toArray()
		}),
		play: (id, motion, side) => {
			forced = { id, motion, side };
		},
		draw: (renderer, scene, cam) => {
			if (!run) return;
			if (run.lifted) {
				render(renderer, scene, cam);
				renderer.clearDepth(); // the overlay (plates, letters, grid) stays over it, as over the house
				return;
			}
			// first frame: the doll is still in the house picture on screen; match its colours to it,
			// then take it out of the house (redrawn next frame) and start the motion
			layer(run.p, true);
			const rect = screenRect(run.p.doll, cam, renderer);
			fitted = rect ? matcher.fit(renderer, () => render(renderer, scene, cam), rect) : 0;
			run.lifted = true;
			run.start = performance.now() / 1000;
			changed();
		},
		dispose: () => {
			end();
			for (const m of copies.values()) m.dispose();
			matcher.dispose();
			for (const l of lights) l.layers.disable(IDLE_LAYER);
		}
	};
};
