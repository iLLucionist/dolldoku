/**
 * SPIKE-002 animations round 2 (throwaway): the Victorian manor's own ambient hooks (see `ambient.ts`).
 * The props place the anchors (`victorian.ts`); these hooks build what moves:
 * - **Cat** (`cat` anchor by the parlour fire): a lacquered ginger tabby loafing on the hearth rug. It
 *   breathes, its tail tip twitches and now and then flicks; every 20–60 s (seeded) it lifts its head
 *   and looks round, or gets up, stretches, turns a little and lies down again. It is the only copy
 *   of the cat (like the canary), so it stays, still, with the layer or its switch off.
 * - **Moth** (`moth` anchor at the library's standard lamp): a pale moth fluttering a wobbly orbit
 *   round the shade, darting at it now and then. Night only.
 * - **Curtains** (`draught` anchors on a window's drapes): the drapes below the tie-backs billow and
 *   swing a little in a seeded gust now and then. The copy redraws the house's own pixels displaced
 *   (it samples the cached house picture at the drape's rest position), so it keeps the house's
 *   light, grade and blur exactly; where its rest point is hidden (a sofa in front) it draws nothing.
 */
import {
	DoubleSide,
	Group,
	Mesh,
	MeshStandardMaterial,
	type BufferGeometry,
	ConeGeometry,
	CylinderGeometry,
	Object3D,
	PlaneGeometry,
	SphereGeometry,
	Color
} from 'three';
import {
	AMBIENT,
	type AmbientEffect,
	type AmbientHook,
	type AnchorInfo,
	effectMaterial,
	param,
	registerModel,
	schedule
} from './ambient.ts';
import { curtain } from './kit.ts';
import { rng } from './textures.ts';
import { occludeByHouse, sceneColor, sceneDepth } from './toplayer.ts';

type V3 = [number, number, number];
const TAU = Math.PI * 2;

/** Smoothstep easing of 0..1. */
const ease = (x: number): number => {
	const t = Math.min(1, Math.max(0, x));
	return t * t * (3 - 2 * t);
};

/** A value eased between keyframes [[time, value], …] (sorted by time), held outside them. */
const keys = (t: number, k: [number, number][]): number => {
	if (t <= k[0][0]) return k[0][1];
	for (let i = 1; i < k.length; i++)
		if (t < k[i][0]) {
			const [t0, v0] = k[i - 1];
			const [t1, v1] = k[i];
			return v0 + (v1 - v0) * ease((t - t0) / (t1 - t0));
		}
	return k[k.length - 1][1];
};

/** A lacquered toy material of the top layer (its own, never a cached house material), hidden behind the house. */
const lacquer = (color: string, rough = 0.4, emissive = '#000000'): MeshStandardMaterial => {
	const m = new MeshStandardMaterial({ color, roughness: rough, emissive });
	occludeByHouse(m);
	return m;
};

/** A unit sphere scaled to radii `r` at `at`. */
const blob = (geo: BufferGeometry, r: V3, m: MeshStandardMaterial, at: V3): Mesh => {
	const o = new Mesh(geo, m);
	o.scale.set(...r);
	o.position.set(...at);
	return o;
};

/** A named pivot group at `at` holding `children`. */
const pivot = (name: string, at: V3, children: Object3D[]): Group => {
	const g = new Group();
	g.name = name;
	g.position.set(...at);
	g.add(...children);
	return g;
};

/** Disposes every geometry and material under `o` once. */
const disposeAll = (o: Object3D): void => {
	const seen = new Set<{ dispose: () => void }>();
	o.traverse((c) => {
		const m = c as Mesh;
		if (!m.isMesh) return;
		seen.add(m.geometry);
		seen.add(m.material as MeshStandardMaterial);
	});
	for (const x of seen) x.dispose();
};

/** Every material under a model with its day colour, and a function to tint them for the mood. */
const moodTint = (o: Object3D, night: string) => {
	const mats = new Set<MeshStandardMaterial>();
	o.traverse((c) => {
		const m = (c as Mesh).material as MeshStandardMaterial | undefined;
		if (m?.color) mats.add(m);
	});
	const day = [...mats].map((m) => ({ m, c: m.color.clone() }));
	const k = new Color(night);
	let was: boolean | null = null;
	return (isNight: boolean): void => {
		if (isNight === was) return;
		was = isNight;
		for (const { m, c } of day) m.color.copy(c).multiply(isNight ? k : new Color('#ffffff'));
	};
};

/* ---------- the cat ---------- */

const TAIL_SEGS = 7;
const TAIL_LEN = 0.021;
const HIP_Y = 0.024;
const LIFT = 0.05;
const LEGS: V3[] = [
	[0.026, HIP_Y, 0.048],
	[-0.026, HIP_Y, 0.048],
	[0.03, HIP_Y, -0.048],
	[-0.03, HIP_Y, -0.048]
];

/**
 * A toy ginger cat about 0.25 long with its tail, lacquered like the dolls (big head, big ears, a
 * cream bib, muzzle and front paws, a ringed tail), loafing: faces +z, the floor at the origin. Named
 * pivots: `body` (lifts and pitches), `torso` (breathes), `head` (at the neck), `tail` with
 * `tail1`…`tail6` (a chain along −z), `leg0`…`leg3` (unit length, scaled in y to reach the floor).
 */
export const cat = (): Object3D => {
	const ball = new SphereGeometry(1, 14, 10);
	const ginger = lacquer('#cc7633', 0.42);
	const dark = lacquer('#9a4a1a', 0.42);
	const cream = lacquer('#f5e2c2', 0.42);
	const pink = lacquer('#e08f8f', 0.4);
	const eye = lacquer('#1d1810', 0.2);
	const torso = pivot(
		'torso',
		[0, 0.043, 0],
		[blob(ball, [0.052, 0.043, 0.08], ginger, [0, 0, 0])]
	);
	const ear = new ConeGeometry(0.019, 0.042, 4);
	const head = pivot(
		'head',
		[0, 0.058, 0.066],
		[
			blob(ball, [0.045, 0.038, 0.038], ginger, [0, 0.02, 0.02]),
			blob(ball, [0.022, 0.015, 0.013], cream, [0, 0.007, 0.05]),
			blob(ball, [0.0045, 0.0038, 0.003], pink, [0, 0.016, 0.062]),
			...[-1, 1].flatMap((s) => {
				const e = new Mesh(ear, ginger);
				e.position.set(s * 0.025, 0.06, 0.01);
				e.rotation.set(0, Math.PI / 4, -s * 0.26, 'ZXY');
				return [e, blob(ball, [0.0062, 0.0068, 0.004], eye, [s * 0.017, 0.027, 0.052])];
			})
		]
	);
	// the tail: a chain of segments, ringed ginger and dark, each hanging from the last
	const seg = (i: number): Group => {
		const r = 0.0125 - i * 0.0006;
		const g = pivot(i ? `tail${i}` : 'tail', i ? [0, 0, -TAIL_LEN] : [0, 0.013, -0.072], [
			blob(ball, [r, r, 0.013], i % 2 ? dark : ginger, [0, 0, -TAIL_LEN / 2])
		]);
		if (i < TAIL_SEGS - 1) g.add(seg(i + 1));
		return g;
	};
	const leg = new CylinderGeometry(0.011, 0.01, 1, 8).translate(0, -0.5, 0);
	const body = pivot(
		'body',
		[0, 0, 0],
		[
			torso,
			blob(ball, [0.038, 0.032, 0.036], cream, [0, 0.034, 0.05]),
			pivot(
				'paws',
				[0, 0, 0],
				[-1, 1].map((s) => blob(ball, [0.012, 0.009, 0.018], cream, [s * 0.02, 0.008, 0.085]))
			),
			...[-1, 1].map((s) => blob(ball, [0.026, 0.03, 0.04], ginger, [s * 0.031, 0.032, -0.042])),
			head,
			seg(0),
			...LEGS.map((at, i) => {
				const l = pivot(`leg${i}`, at, [new Mesh(leg, i < 2 ? cream : ginger)]);
				l.scale.y = HIP_Y;
				return l;
			})
		]
	);
	return pivot('cat', [0, 0, 0], [body]);
};

registerModel('cat', cat);

/** The soft contact shadow under a creature: a flat disc in the anchor's floor plane. */
const contactShadow = (opacity: number) => {
	const geo = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
	const m = effectMaterial({
		uniforms: { uOpacity: { value: opacity } },
		vertexShader: /* glsl */ `
varying vec2 vUv;
void main() {
	vUv = uv;
	vec4 mv = modelViewMatrix * vec4(position, 1.0);
	// lies on the floor: 4 mm toward the camera wins the depth test against it
	gl_Position = projectionMatrix * vec4(mv.xyz + (projectionMatrix[2][3] == -1.0 ? normalize(-mv.xyz) : vec3(0.0, 0.0, 1.0)) * 0.004, 1.0);
}`,
		fragmentShader: /* glsl */ `
uniform float uOpacity;
varying vec2 vUv;
void main() {
	float d = length(vUv - 0.5) * 2.0;
	float a = smoothstep(1.0, 0.15, d) * uOpacity;
	if (a < 0.004) discard;
	gl_FragColor = vec4(0.06, 0.03, 0.02, a);
}`
	});
	const mesh = new Mesh(geo, m);
	mesh.renderOrder = 1;
	return { mesh, material: m, dispose: () => (geo.dispose(), m.dispose()) };
};

type CatEvent = { look: boolean; turn: number; dir: number };

/**
 * One cat at a `cat` anchor. Params: `gap` ([20, 60] s between events), `gaze` (0.35 rad: the
 * head's resting turn, e.g. toward the camera), `scale` (1), `night`
 * (colour factor at night, '#a88a74': the top layer has its own light).
 */
const catAt = (a: AnchorInfo): AmbientEffect => {
	const model = cat();
	model.scale.setScalar(param(a.params, 'scale', 1));
	const get = (n: string): Object3D => model.getObjectByName(n)!;
	const body = get('body');
	const torso = get('torso');
	const head = get('head');
	const tail = Array.from({ length: TAIL_SEGS }, (_, i) => get(i ? `tail${i}` : 'tail'));
	const legs = LEGS.map((_, i) => get(`leg${i}`));
	const shadow = contactShadow(0.4);
	const root = new Group();
	root.add(shadow.mesh, model);
	const tint = moodTint(model, param(a.params, 'night', '#a88a74'));
	// the head's resting turn (toward the camera, say) and the front paws that tuck away standing
	const gz = param(a.params, 'gaze', 0.35);
	const paws = get('paws');

	const [g0, g1] = param<[number, number]>(a.params, 'gap', [20, 60]);
	const events = schedule(a.seed, g0, g1, 12);
	const flicks = schedule(a.seed ^ 0x51f1, 3, 9, 2);
	// one seeded draw per event, in order (never dependent on frame timing); turns keep it on the rug
	const r = rng(a.seed ^ 0xca7);
	const evs: CatEvent[] = [];
	const yawAfter: number[] = [];
	const event = (i: number): CatEvent => {
		while (evs.length <= i) {
			const look = r() < 0.6;
			const before = yawAfter[evs.length - 1] ?? 0;
			let turn = (r() - 0.5) * 1.4;
			if (Math.abs(before + turn) > 0.8) turn = -turn;
			evs.push({ look, turn: look ? 0 : turn, dir: r() < 0.5 ? 1 : -1 });
			yawAfter.push(before + (look ? 0 : turn));
		}
		return evs[i];
	};

	/** Poses the cat at time `t` (seconds of ambient time); `rest`: lying, the latest turn kept. */
	const pose = (t: number, rest = false): void => {
		const ev = events(t);
		const e = ev.index >= 0 ? event(ev.index) : null;
		const age = ev.age;
		let lift = 0;
		let pitch = 0;
		let hx = 0.3; // dozing: chin down
		let hy = gz;
		let yaw = ev.index > 0 ? yawAfter[ev.index - 1] : 0;
		if (rest) yaw = e ? yawAfter[ev.index] : 0;
		else if (e?.look && age < 5.6) {
			hx = keys(age, [
				[0, 0.3],
				[0.6, -0.12],
				[4.4, -0.12],
				[5.6, 0.3]
			]);
			hy = keys(age, [
				[0, gz],
				[0.9, gz + 0.55 * e.dir],
				[2.2, gz + 0.55 * e.dir],
				[3.1, gz - 0.6 * e.dir],
				[4.1, gz - 0.6 * e.dir],
				[5.0, gz]
			]);
		} else if (e && !e.look && age < 7.2) {
			lift = keys(age, [
				[0, 0],
				[0.9, 1],
				[5.8, 1],
				[7.0, 0]
			]);
			pitch = keys(age, [
				[1.0, 0],
				[2.0, 0.3],
				[3.3, 0.3],
				[4.1, 0]
			]);
			hx = keys(age, [
				[0, 0.3],
				[0.9, -0.05],
				[2.0, -0.4],
				[3.3, -0.4],
				[4.1, 0],
				[6.0, 0],
				[7.0, 0.3]
			]);
			hy = keys(age, [
				[0, gz],
				[0.9, 0],
				[6.0, 0],
				[7.0, gz]
			]);
			yaw += keys(age, [
				[4.2, 0],
				[5.6, e.turn]
			]);
		} else if (e) yaw += e.turn;
		model.rotation.y = yaw;
		body.position.y = lift * LIFT;
		paws.visible = lift < 0.25;
		body.rotation.x = pitch;
		head.rotation.set(hx, hy, 0, 'YXZ');
		// breathing: slow, a little deeper while lying
		torso.scale.set(1, 1 + Math.sin(t * 1.6) * 0.03 * (1 - lift * 0.5), 1);
		// legs reach the floor wherever the body's hips are (they tip with the body a little)
		const c = Math.cos(pitch);
		const s = Math.sin(pitch);
		for (const [i, l] of legs.entries()) {
			const [, y, z] = LEGS[i];
			l.scale.y = Math.max(0.004, (body.position.y + y * c - z * s) / c);
		}
		// the tail: curled round the side lying, raised in a hook standing; the tip twitches and flicks
		const fl = flicks(t);
		const flick = fl.age < 0.9 ? Math.sin((fl.age / 0.9) * TAU) * (1 - fl.age / 0.9) * 0.9 : 0;
		tail[0].rotation.x = lift * 0.95;
		for (const [i, seg] of tail.entries()) {
			const tip = i / (TAIL_SEGS - 1);
			const curl = 0.4 * (1 - lift) + 0.08 * lift;
			seg.rotation.y =
				(i ? curl : 0.85 * (1 - lift)) + tip * tip * (Math.sin(t * 1.3 + i * 0.6) * 0.16 + flick);
			if (i) seg.rotation.x = lift * (i < 3 ? -0.15 : 0.25);
		}
		shadow.mesh.scale.set(0.15 * (1 - lift * 0.1), 1, 0.25 * (1 - lift * 0.1));
		shadow.mesh.rotation.y = yaw;
		shadow.material.uniforms.uOpacity.value = 0.42 - lift * 0.14;
	};
	pose(0);
	let rested = false;
	return {
		object: root,
		kind: 'mover',
		label: param(a.params, 'label', 'Cat'),
		follow: a.object,
		keep: true,
		update: (t, running) => {
			tint(t.night);
			// switched off: it settles down (lying, still) instead of freezing mid-stretch
			if (running || !rested) pose(t.time, !running);
			rested = !running;
		},
		dispose: () => {
			shadow.dispose();
			disposeAll(model);
		}
	};
};

/** The manor's cats (one by the parlour fire). */
export const cats: AmbientHook = (ctx) => ctx.anchors('cat').map(catAt);

/* ---------- the moth ---------- */

/** A pale toy moth about 0.05 across: faces +z, child pivots `wingL` and `wingR` (flap: rotation.z). */
export const moth = (): Object3D => {
	const ball = new SphereGeometry(1, 10, 6);
	const fur = lacquer('#b9a684', 0.7);
	const wing = lacquer('#d8ccb0', 0.8, '#241a0c');
	wing.side = DoubleSide;
	const wings = [-1, 1].map((s) =>
		pivot(
			s > 0 ? 'wingL' : 'wingR',
			[s * 0.002, 0.001, 0.001],
			[blob(ball, [0.013, 0.0009, 0.0085], wing, [s * 0.012, 0, -0.002])]
		)
	);
	return pivot('moth', [0, 0, 0], [blob(ball, [0.003, 0.003, 0.009], fur, [0, 0, 0]), ...wings]);
};

registerModel('moth', moth);

/**
 * A moth orbiting a lamp's shade at a `moth` anchor (its origin at the shade's middle). Params:
 * `radius` (0.21), `scale` (1.6). Night only.
 */
const mothAt = (a: AnchorInfo): AmbientEffect => {
	const model = moth();
	const k = param(a.params, 'scale', 1.6);
	model.scale.setScalar(k);
	const wl = model.getObjectByName('wingL')!;
	const wr = model.getObjectByName('wingR')!;
	const root = new Group();
	root.add(model);
	const R = param(a.params, 'radius', 0.21);
	const darts = schedule(a.seed, 2.5, 7, 1.5);
	const ph = (a.seed % 997) / 97;
	const tint = moodTint(model, '#f2dcc0');
	return {
		object: root,
		kind: 'mover',
		label: param(a.params, 'label', 'Moth'),
		follow: a.object,
		update: (t, running) => {
			tint(t.night);
			model.visible = t.night;
			if (!running || !t.night) return;
			const s = t.time + ph;
			// a wavering orbit: speed, radius and height wander; now and then it darts at the shade
			const ang = 1.7 * s - (0.6 / 0.37) * Math.cos(0.37 * s);
			const d = darts(t.time);
			const dart = d.age < 0.55 ? Math.sin((d.age / 0.55) * Math.PI) * 0.065 : 0;
			const r = R + 0.035 * Math.sin(s * 0.83) + 0.014 * Math.sin(s * 2.9) - dart;
			model.position.set(
				r * Math.cos(ang),
				0.022 * Math.sin(s * 1.13) + 0.012 * Math.sin(s * 3.7) + 0.006 * Math.sin(s * 8.3),
				r * Math.sin(ang)
			);
			model.rotation.set(0.15 * Math.sin(s * 4.1), -ang + 0.35 * Math.sin(s * 5.3), -0.35, 'YXZ');
			const flap = 0.25 + 0.95 * Math.abs(Math.sin(s * 19));
			wl.rotation.z = flap;
			wr.rotation.z = -flap;
		},
		dispose: () => disposeAll(model)
	};
};

/** The manor's moths (one round the library's standard lamp). */
export const moths: AmbientHook = (ctx) => ctx.anchors('moth').map(mothAt);

/* ---------- curtains in a draught ---------- */

const draughtVertex = /* glsl */ `
uniform float uTime;
uniform float uGust;
uniform float uLen;
uniform float uW;
uniform float uAmp;
uniform float uPhase;
uniform float uSwing;
uniform float uTie;
varying vec4 vRest;
void main() {
	vRest = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
	float yN = position.y / uLen;
	// the drape hangs from the pelmet and swings from there, the hem most (furniture often hides the
	// skirt, so the part above the tie-back moves too, a little less: the tie-back holds it)
	float w = pow(1.0 - yN, 0.9) * (1.0 - uTie * exp(-(yN - 0.4) * (yN - 0.4) / 0.01));
	float u = position.x / uW;
	float billow = 0.6 + 0.4 * sin(uTime * 1.9 + u * 5.0 + uPhase);
	float swing = sin(uTime * 1.25 + uPhase * 1.7 + u * 1.5);
	vec3 p = position + vec3(uSwing * swing, 0.0, 0.7 * billow) * (uAmp * uGust * w);
	gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;

const draughtFragment = /* glsl */ `
uniform sampler2D uSceneColor;
uniform sampler2D uSceneDepth;
uniform vec2 uDepthRes;
varying vec4 vRest;
void main() {
	vec3 n = vRest.xyz / vRest.w;
	vec2 uv = n.xy * 0.5 + 0.5;
	// the drape's rest point is hidden in the house picture (a sofa in front): nothing to move
	if (n.z * 0.5 + 0.5 > texture2D(uSceneDepth, uv).r + 0.00006) discard;
	// and the moved drape is still hidden by whatever stands in front of it
	if (gl_FragCoord.z > texture2D(uSceneDepth, gl_FragCoord.xy / uDepthRes).r + 0.00006) discard;
	gl_FragColor = vec4(texture2D(uSceneColor, uv).rgb, 1.0);
	#include <colorspace_fragment>
}`;

/**
 * One drape at a `draught` anchor (at its foot, on the drape's own frame; params w, len, pinch,
 * toward, side from `sashWindow`), swaying with the window's shared `gust` (0..1).
 */
const drapeAt = (a: AnchorInfo, gust: (time: number) => number): AmbientEffect => {
	const p = a.params;
	const w = param(p, 'w', 0.26);
	const len = param(p, 'len', 1.3);
	// the kit's cached geometry: shared with the house's drape, so never disposed here
	const pinch = param(p, 'pinch', 0);
	const geo = curtain(w, len, param(p, 'folds', 3), pinch, param(p, 'toward', 0));
	const m = effectMaterial({
		occlude: false,
		transparent: false,
		side: DoubleSide,
		uniforms: {
			uTime: AMBIENT.uTime,
			uGust: { value: 0 },
			uLen: { value: len },
			uW: { value: w },
			uAmp: { value: param(p, 'amp', 0.08) },
			uSwing: { value: param(p, 'swing', 1) },
			uTie: { value: pinch > 0 ? 0.3 : 0 },
			uPhase: { value: param(p, 'side', 1) * 1.3 },
			...sceneColor,
			...sceneDepth
		},
		vertexShader: draughtVertex,
		fragmentShader: draughtFragment
	});
	const mesh = new Mesh(geo, m);
	mesh.frustumCulled = false;
	mesh.renderOrder = 1;
	return {
		object: mesh,
		kind: 'custom',
		label: param(p, 'label', 'Curtains'),
		follow: a.object,
		update: (t, running) => {
			m.uniforms.uGust.value = gust(t.time);
			mesh.visible = running && !!sceneColor.uSceneColor.value;
		},
		dispose: () => m.dispose()
	};
};

/**
 * The drapes in a draught: one seeded timetable of gusts (every 8–20 s, ~5 s each) shared by every
 * `draught` drape, so a window's pair moves together; a faint stir between gusts.
 */
export const draught: AmbientHook = (ctx) => {
	const gusts = schedule(ctx.seed, 8, 20, 4);
	const level = (time: number): number => {
		const g = gusts(time);
		const D = 5.5;
		const env = g.age < D ? Math.sin((g.age / D) * Math.PI) ** 2 : 0;
		return 0.1 + 0.9 * env;
	};
	return ctx.anchors('draught').map((a) => drapeAt(a, level));
};

/** The manor's hooks, for `effects.ambient.hooks` in `themes.ts`. */
export const VICTORIAN_HOOKS: AmbientHook[] = [cats, moths, draught];
