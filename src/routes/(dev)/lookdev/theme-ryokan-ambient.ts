/**
 * SPIKE-010 (throwaway): the ryokan's own ambient animations (see `ambient.ts`), each under its
 * own label in the ✦ Ambient menu, all on by default:
 * - **Falling maple leaves:** from every maple's crown (`maple` anchors) red and amber leaves
 *   flutter down, spinning, drift a little on the breeze, lie on the moss and fade. One draw call a
 *   tree; the paths are pure functions of time on the GPU.
 * - **Koi:** the `koi` and `koi-white` models for the pond's `mover` anchors (kohaku and a pale one).
 * - **Shishi-odoshi:** the bamboo arm fills slowly, tips, pours into the basin with a splash, and
 *   swings back to knock on its stone, on a seeded beat (a lifted copy; the baked arm steps aside).
 * - **Wind chime:** the fūrin by the engawa's glass sways in the breeze, with a gust now and then.
 * - Onsen steam, the kettle, incense and the lamps use the shared kinds (anchors in the kit).
 * CPU work: a rotation per lifted piece a frame, a timetable check per tree.
 */
import {
	BufferAttribute,
	BufferGeometry,
	type Color,
	Group,
	type Material,
	type Mesh,
	type Object3D,
	Points,
	Vector3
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
import { GLSL_POINT_PX } from './ambient-core.ts';
import { ball, ceramic, group, mesh } from './kit.ts';
import { rng } from './textures.ts';
import { furinModel } from './theme-ryokan-kit.ts';
import { shishiArm } from './theme-ryokan-out.ts';

const TAU = Math.PI * 2;

// ---------------------------------------------------------------------------------------------
// Koi
// ---------------------------------------------------------------------------------------------

/** Gives a model its own copies of its materials (a mover dims its model at night in place). */
const ownCopies = <T extends Object3D>(g: T): T => {
	const copies = new Map<Material, Material>();
	g.traverse((o) => {
		const m = o as Mesh;
		if (!m.isMesh || Array.isArray(m.material)) return;
		const own = copies.get(m.material) ?? m.material.clone();
		copies.set(m.material, own);
		m.material = own;
	});
	return g;
};

/**
 * A lacquered koi about 0.08 long facing +z, its back just breaking the water (origin at the
 * waterline): a long body, a forked tail, two small fins, patches in `patch` on `body`.
 */
const koiModel = (body: string, patch: string) => (): Object3D => {
	const skin = ceramic(body);
	const red = ceramic(patch);
	const b = mesh(ball(0.016, 12), skin, [0, -0.004, 0]);
	b.scale.set(0.75, 0.42, 2.4);
	const p1 = mesh(ball(0.012, 10), red, [0, -0.0005, 0.012]);
	p1.scale.set(0.8, 0.4, 1.3);
	const p2 = mesh(ball(0.009, 10), red, [0.002, -0.0008, -0.016]);
	p2.scale.set(0.8, 0.4, 1.3);
	const tail = mesh(ball(0.012, 8), skin, [0, -0.003, -0.044]);
	tail.scale.set(1.3, 0.15, 0.8);
	const fins = [-1, 1].map((s) => {
		const f = mesh(ball(0.007, 6), skin, [s * 0.012, -0.004, 0.014]);
		f.scale.set(1.4, 0.15, 0.9);
		return f;
	});
	const head = new Group();
	head.position.z = 0.03;
	head.name = 'head';
	return ownCopies(group([b, p1, p2, tail, ...fins, head]));
};

registerModel('koi', koiModel('#f4efe6', '#d8401c'));
registerModel('koi-white', koiModel('#e8e4da', '#e8a030'));

// ---------------------------------------------------------------------------------------------
// Lifted pieces (shishi-odoshi, wind chime)
// ---------------------------------------------------------------------------------------------

/** A material with a colour. */
type Tinted = Material & { color: Color };

/** One lifted piece: a copy following the anchor, its pivot posed each frame; dimmed at night. */
const lifted = (
	a: AnchorInfo,
	label: string,
	model: Object3D,
	pose: (time: number, pivot: Object3D, dt: number) => void,
	night: number
): AmbientEffect => {
	const object = new Group();
	const pivot = new Group();
	pivot.add(model);
	object.add(pivot);
	const memo = new Map<Material, Tinted>();
	model.traverse((c) => {
		const m = c as Mesh;
		if (!m.isMesh) return;
		const mat = m.material as Material;
		if (!memo.has(mat)) memo.set(mat, mat.clone() as Tinted);
		m.material = memo.get(mat)!;
	});
	const mats = [...memo.values()].filter((m) => m.color).map((m) => ({ m, day: m.color.clone() }));
	let wasNight: boolean | null = null;
	return {
		object,
		kind: 'mover',
		label,
		follow: a.object,
		update: (t) => {
			if (t.night !== wasNight) {
				wasNight = t.night;
				for (const { m, day } of mats) m.color.copy(day).multiplyScalar(t.night ? night : 1);
			}
			pose(t.time, pivot, t.dt);
		},
		dispose: () => mats.forEach(({ m }) => m.dispose())
	};
};

/** Smoothstep 0..1. */
const ease = (x: number): number => {
	const k = Math.min(1, Math.max(0, x));
	return k * k * (3 - 2 * k);
};

/**
 * The shishi-odoshi's arm: tipped back at rest, it sinks slowly as the spout fills it, then (every
 * 7–10 s, seeded) tips mouth-down, pours, and swings back to knock on its stone, rocking twice.
 * The pour throws a little splash into the basin.
 */
export const shishi: AmbientHook = (ctx) =>
	ctx.anchors('shishi').map((a) => {
		const beat = schedule(a.seed, 7, 10, 3);
		const TIP = 0.95;
		let poured = -1;
		const mouth = new Vector3();
		return lifted(
			a,
			'Shishi-odoshi',
			shishiArm(),
			(time, pivot) => {
				const { index, age } = beat(time);
				let th: number;
				if (index < 0 || age > 1.6) th = 0.24 * ease(((index < 0 ? time : age - 1.6) - 0.2) / 5);
				else if (age < 0.35) th = 0.24 + (TIP - 0.24) * ease(age / 0.35);
				else if (age < 0.85) th = TIP;
				else {
					// swing back, knock the stone, rock twice and settle
					const k = age - 0.85;
					th =
						k < 0.18
							? TIP * (1 - ease(k / 0.18))
							: -0.06 * Math.exp(-(k - 0.18) * 7) * Math.cos((k - 0.18) * 28);
				}
				pivot.rotation.x = th;
				if (index >= 0 && age > 0.4 && age < 0.6 && poured !== index) {
					poured = index;
					mouth.set(0, -0.06, 0.2).applyMatrix4(a.object.matrixWorld);
					ctx.burst(mouth, {
						count: 8,
						color: '#d8eef0',
						opacity: 0.55,
						size: [0.012, 0.03],
						life: 0.7,
						velocity: [0, 0.1, 0.05],
						spread: 0.02
					});
				}
			},
			0.55
		);
	});

/** The fūrin: a gentle sway in the breeze, a gust every 4–9 s (seeded) that sets it swinging, then settles. */
export const windChime: AmbientHook = (ctx) =>
	ctx.anchors('furin').map((a) => {
		const r = rng(a.seed);
		const gust = schedule(a.seed, 4, 9, 2);
		const ph = r() * TAU;
		return lifted(
			a,
			'Wind chime',
			furinModel(),
			(time, pivot) => {
				const { index, age } = gust(time);
				const g = index < 0 ? 0 : 0.28 * Math.exp(-age / 1.3);
				const w = time * 2.4 + ph;
				pivot.rotation.z = (0.05 + g) * Math.sin(w) + 0.02 * Math.sin(w * 2.3 + ph);
				pivot.rotation.x = (0.04 + g * 0.6) * Math.sin(w * 0.8 + 1.3);
			},
			0.7
		);
	});

// ---------------------------------------------------------------------------------------------
// Falling maple leaves
// ---------------------------------------------------------------------------------------------

const leafVertex = /* glsl */ `
attribute vec4 seed;
uniform float uTime;
uniform float uLife;
uniform float uR;
uniform float uH;
uniform float uSize;
varying float vA;
varying float vRot;
varying float vHue;
${GLSL_POINT_PX}
void main() {
	float life = uLife * (0.8 + 0.4 * seed.w);
	float age = fract(uTime / life + seed.x);
	// falling for the first 80% of its life, then lying on the moss
	float fall = clamp(age / 0.8, 0.0, 1.0);
	float ang = seed.y * 6.2832;
	float rad = sqrt(seed.z) * uR;
	float t = fall * life * 0.8;
	vec3 p = vec3(cos(ang) * rad, uH * (0.7 + 0.3 * seed.w) * (1.0 - fall) + 0.006, sin(ang) * rad);
	// the flutter: a side-to-side swing as it falls, and the breeze carrying it a little
	p.x += sin(t * 2.2 + seed.w * 30.0) * 0.06 * fall + 0.18 * fall * seed.z;
	p.z += cos(t * 1.7 + seed.y * 20.0) * 0.05 * fall + 0.08 * fall;
	vec4 mv = modelViewMatrix * vec4(p, 1.0);
	gl_Position = projectionMatrix * mv;
	gl_PointSize = pointPx(uSize * (0.8 + 0.4 * seed.w), mv);
	vA = smoothstep(0.0, 0.04, age) * (1.0 - smoothstep(0.9, 1.0, age));
	vRot = min(age, 0.8) * life * (2.0 + 3.0 * seed.z) + seed.y * 6.2832;
	vHue = seed.w;
}`;

const leafFragment = /* glsl */ `
uniform float uNight;
varying float vA;
varying float vRot;
varying float vHue;
void main() {
	vec2 q = gl_PointCoord - 0.5;
	float c = cos(vRot), s = sin(vRot);
	q = vec2(c * q.x - s * q.y, s * q.x + c * q.y);
	float a = atan(q.x, -q.y);
	float d = length(q);
	// five pointed lobes, the two lowest shorter, a short stalk
	float lobes = 0.2 + 0.24 * pow(abs(cos(a * 2.5)), 3.0) * (1.0 - 0.35 * step(1.9, abs(a)));
	float stalk = step(abs(q.x), 0.03) * step(0.0, q.y) * step(q.y, 0.45);
	if ((d > lobes && stalk < 0.5) || vA <= 0.0) discard;
	vec3 red = vec3(0.72, 0.13, 0.08);
	vec3 orange = vec3(0.88, 0.38, 0.11);
	vec3 amber = vec3(0.9, 0.6, 0.16);
	vec3 col = vHue < 0.5 ? mix(red, orange, vHue * 2.0) : mix(orange, amber, vHue * 2.0 - 1.0);
	col *= 0.8 + 0.4 * (1.0 - d * 2.0);
	col *= mix(1.0, 0.32, uNight);
	gl_FragColor = vec4(col, vA);
}`;

/**
 * Leaves falling from one maple: `count` leaves (seeded) dropping from its crown (radius `r`,
 * height `h` above the anchor) over 6–9 s each, landing round its foot and fading.
 */
const leavesOf = (a: AnchorInfo): AmbientEffect => {
	const n = param(a.params, 'count', 16);
	const r = rng(a.seed);
	const seeds = new Float32Array(n * 4);
	for (let i = 0; i < n; i++) seeds.set([i / n + (r() * 0.5) / n, r(), r(), r()], i * 4);
	const g = new BufferGeometry();
	g.setAttribute('position', new BufferAttribute(new Float32Array(n * 3), 3));
	g.setAttribute('seed', new BufferAttribute(seeds, 4));
	const m = effectMaterial({
		uniforms: {
			uTime: AMBIENT.uTime,
			uPx: AMBIENT.uPx,
			uNight: AMBIENT.uNight,
			uLife: { value: param(a.params, 'life', 7.5) },
			uR: { value: param(a.params, 'r', 0.5) },
			uH: { value: param(a.params, 'h', 0.9) },
			uSize: { value: param(a.params, 'size', 0.05) }
		},
		vertexShader: leafVertex,
		fragmentShader: leafFragment
	});
	const points = new Points(g, m);
	points.frustumCulled = false;
	points.renderOrder = 6;
	return {
		object: points,
		kind: 'custom',
		label: 'Falling maple leaves',
		follow: a.object,
		dispose: () => {
			g.dispose();
			m.dispose();
		}
	};
};

/** Every maple drops its leaves. */
export const fallingLeaves: AmbientHook = (ctx) => ctx.anchors('maple').map(leavesOf);

/** The hooks this theme adds (the anchored kinds run on their own). */
export const RYOKAN_HOOKS: AmbientHook[] = [fallingLeaves, shishi, windChime];
