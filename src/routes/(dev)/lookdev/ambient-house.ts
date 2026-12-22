/**
 * SPIKE-002 round 5, animations round 2 (throwaway): ambient effects every theme gets from the house
 * itself rather than from its props.
 * - **Mouse:** now and then (seeded, every 30–90 s) a little grey toy mouse scurries along the foot of
 *   a wall the camera can see, from under one piece of furniture (or a wall's end) to under another,
 *   stopping once to sniff. Its run is found by probing the floor along the wall.
 * - **Dust motes:** a few specks drifting slowly in the light under each lamp, catching the light
 *   near it; subtle by day, more visible at night.
 * A theme opts out with `effects.ambient.core: { mouse: false, dust: false }`.
 */
import {
	BufferAttribute,
	BufferGeometry,
	CapsuleGeometry,
	Group,
	Mesh,
	MeshStandardMaterial,
	type Object3D,
	type PointLight,
	Points,
	Raycaster,
	SphereGeometry,
	TubeGeometry,
	CatmullRomCurve3,
	Vector3
} from 'three';
import { rng } from './dolls.ts';
import { solids } from './cursor.ts';
import { occludeByHouse } from './toplayer.ts';
import {
	AMBIENT,
	type AmbientEffect,
	effectMaterial,
	GLSL_NOISE,
	GLSL_POINT_PX,
	schedule,
	srgb,
	type V3
} from './ambient-core.ts';

/** The floor's top (house.ts `F`; not imported: house → victorian → ambient would be a cycle). */
const F = 0.04;

/** A toy mouse: grey felt body, round ears, pink nose and a long pink tail; faces +z, ~0.08 long. */
const mouseModel = (): Group => {
	const grey = new MeshStandardMaterial({ color: '#8e8a86', roughness: 0.85 });
	const pink = new MeshStandardMaterial({ color: '#e7a3a8', roughness: 0.6 });
	const black = new MeshStandardMaterial({ color: '#141010', roughness: 0.3 });
	const at = (m: Mesh, p: V3, s: V3 = [1, 1, 1]): Mesh => {
		m.position.set(...p);
		m.scale.set(...s);
		return m;
	};
	const body = at(new Mesh(new CapsuleGeometry(0.014, 0.03, 4, 10), grey), [0, 0.015, 0]);
	body.rotation.x = Math.PI / 2;
	const head = new Group();
	head.name = 'head';
	head.position.set(0, 0.016, 0.026);
	head.add(
		at(new Mesh(new SphereGeometry(0.012, 10, 8), grey), [0, 0, 0.006], [0.9, 0.85, 1.25]),
		at(new Mesh(new SphereGeometry(0.0028, 6, 4), pink), [0, -0.001, 0.021]),
		at(new Mesh(new SphereGeometry(0.0018, 6, 4), black), [0.006, 0.004, 0.013]),
		at(new Mesh(new SphereGeometry(0.0018, 6, 4), black), [-0.006, 0.004, 0.013]),
		...[-1, 1].map((s) =>
			at(new Mesh(new SphereGeometry(0.0065, 8, 6), pink), [s * 0.008, 0.01, 0.001], [1, 1, 0.35])
		)
	);
	const tail = new Mesh(
		new TubeGeometry(
			new CatmullRomCurve3([
				new Vector3(0, 0.012, -0.028),
				new Vector3(0.006, 0.006, -0.045),
				new Vector3(-0.004, 0.003, -0.062),
				new Vector3(0.004, 0.002, -0.08)
			]),
			10,
			0.0014,
			4
		),
		pink
	);
	tail.name = 'tail';
	const g = new Group();
	g.add(body, head, tail);
	g.traverse((o) => {
		const m = (o as Mesh).material as MeshStandardMaterial | undefined;
		if (m && !m.customProgramCacheKey().includes('occlude')) occludeByHouse(m);
	});
	return g;
};

/** The house's outer walls by the inside of their foot: a line, and the inward normal. */
const WALLS: { a: V3; b: V3; n: V3 }[] = [
	{ a: [-2.4, 0, -2.43], b: [2.4, 0, -2.43], n: [0, 0, 1] },
	{ a: [-2.43, 0, -2.4], b: [-2.43, 0, 2.4], n: [1, 0, 0] },
	{ a: [-2.4, 0, 2.43], b: [2.4, 0, 2.43], n: [0, 0, -1] },
	{ a: [2.43, 0, -2.4], b: [2.43, 0, 2.4], n: [-1, 0, 0] }
];

/**
 * Free floor along a wall: samples every 5 cm from above and returns the stretches where the first
 * thing hit is the floor (not furniture), as [from, to] fractions of the wall.
 */
const freeRuns = (wall: (typeof WALLS)[number], ray: Raycaster): [number, number][] => {
	const N = 96;
	const a = new Vector3(...wall.a);
	const b = new Vector3(...wall.b);
	const p = new Vector3();
	const down = new Vector3(0, -1, 0);
	const free: boolean[] = [];
	for (let i = 0; i <= N; i++) {
		p.lerpVectors(a, b, i / N).setY(3);
		ray.set(p, down);
		const hit = ray.intersectObjects(solids, false)[0];
		free.push(!hit || hit.point.y < F + 0.02);
	}
	const runs: [number, number][] = [];
	let start = -1;
	for (let i = 0; i <= N; i++) {
		if (free[i] && start < 0) start = i;
		if ((!free[i] || i === N) && start >= 0) {
			const end = free[i] ? i : i - 1;
			if (end - start >= 8) runs.push([Math.max(0, start - 2) / N, Math.min(N, end + 2) / N]);
			start = -1;
		}
	}
	return runs;
};

/**
 * The mouse: every 30–90 s (seeded) it runs along the foot of a wall the camera faces, between two
 * pieces of furniture, pausing once to sniff. Label 'Mouse'.
 */
export const mouse = (seed: number): AmbientEffect => {
	const model = mouseModel();
	const head = model.getObjectByName('head')!;
	const tail = model.getObjectByName('tail')!;
	const root = new Group();
	root.add(model);
	model.visible = false;
	// `?mouse` in the URL: a run every few seconds, for checking it
	const often = typeof location !== 'undefined' && location.search.includes('mouse');
	const next = often ? schedule(seed, 4, 6, 2) : schedule(seed, 30, 90, 12);
	const r = rng(seed);
	const ray = new Raycaster();
	const runs = new Map<number, [number, number][]>();
	const fwd = new Vector3();
	const from = new Vector3();
	const to = new Vector3();
	let current = -1;
	let length = 0;
	let dur = 0;
	let stopAt = 0.5;
	let skip = false;
	const SPEED = 0.9;
	const STOP = 0.9;
	return {
		object: root,
		kind: 'mouse',
		label: 'Mouse',
		update: (t) => {
			const ev = next(t.time);
			if (ev.index !== current) {
				// a new run: a wall facing the camera, a free stretch along it, a direction
				current = ev.index;
				skip = true;
				if (ev.index < 0 || !solids.length) return;
				t.cam.getWorldDirection(fwd);
				const seen = WALLS.map((w, i) => [i, -(w.n[0] * fwd.x + w.n[2] * fwd.z)] as const)
					.filter(([, d]) => d > 0.25)
					.map(([i]) => i);
				if (!seen.length) return;
				const wi = seen[Math.floor(r() * seen.length)];
				if (!runs.has(wi)) runs.set(wi, freeRuns(WALLS[wi], ray));
				const options = runs.get(wi)!;
				if (!options.length) return;
				const [u0, u1] = options[Math.floor(r() * options.length)];
				const w = WALLS[wi];
				const a = new Vector3(...w.a);
				const b = new Vector3(...w.b);
				from.lerpVectors(a, b, u0).setY(F);
				to.lerpVectors(a, b, u1).setY(F);
				if (r() < 0.5) [from.x, from.z, to.x, to.z] = [to.x, to.z, from.x, from.z];
				length = from.distanceTo(to);
				stopAt = 0.3 + r() * 0.4;
				dur = length / SPEED + STOP;
				skip = false;
			}
			const age = ev.age;
			model.visible = !skip && age < dur;
			if (!model.visible) return;
			// run, stop to sniff, run on
			const runT = length / SPEED;
			const tStop = runT * stopAt;
			const moving = age < tStop || age > tStop + STOP;
			const s =
				age < tStop ? age * SPEED : age < tStop + STOP ? tStop * SPEED : (age - STOP) * SPEED;
			const f = Math.min(1, s / length);
			model.position.lerpVectors(from, to, f);
			model.position.y += moving ? Math.abs(Math.sin(age * 38)) * 0.004 : 0;
			model.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
			head.rotation.y = moving ? 0 : Math.sin(age * 9) * 0.35;
			head.rotation.x = moving ? 0 : -0.15 + Math.sin(age * 23) * 0.06;
			tail.rotation.y = Math.sin(age * (moving ? 30 : 6)) * (moving ? 0.25 : 0.1);
		},
		dispose: () =>
			model.traverse((o) => {
				const m = o as Mesh;
				if (!m.isMesh) return;
				m.geometry.dispose();
				(m.material as MeshStandardMaterial).dispose();
			})
	};
};

const moteVertex = /* glsl */ `
attribute vec4 seed;
uniform float uTime;
uniform float uRadius;
uniform float uHeight;
uniform float uSize;
varying float vA;
${GLSL_NOISE}
${GLSL_POINT_PX}
void main() {
	// each mote wanders slowly round its own home in the cone of light under the lamp
	float t = uTime * (0.05 + seed.w * 0.05);
	float y = fract(seed.y - t * 0.15);
	float rad = uRadius * (0.25 + 0.75 * y) * sqrt(seed.x);
	float ang = seed.z * 6.2832 + t * 0.6;
	vec3 p = vec3(cos(ang) * rad + n1(t * 3.0 + seed.w * 40.0) * 0.03, -y * uHeight, sin(ang) * rad + n1(t * 2.6 + seed.z * 30.0) * 0.03);
	vec4 mv = modelViewMatrix * vec4(p, 1.0);
	gl_Position = projectionMatrix * mv;
	gl_PointSize = max(1.5, pointPx(uSize * (0.6 + seed.w * 0.8), mv));
	// brighter near the lamp, fading in and out at the ends of the drift, glinting as it turns
	float glint = 0.55 + 0.45 * sin(uTime * (1.0 + seed.w * 2.0) + seed.x * 50.0);
	vA = smoothstep(0.0, 0.1, y) * smoothstep(1.0, 0.8, y) * (1.0 - y * 0.6) * glint;
}`;

const moteFragment = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
uniform float uNight;
varying float vA;
void main() {
	float d = length(gl_PointCoord - 0.5) * 2.0;
	if (d > 1.0) discard;
	float a = pow(1.0 - d, 2.0) * vA * uOpacity * mix(0.35, 1.0, uNight);
	if (a < 0.003) discard;
	gl_FragColor = vec4(uColor, a);
}`;

/** The lamps of the house: point lights with a reach (Room's lamps, not the moving focus light). */
const lampsIn = (scene: Object3D): PointLight[] => {
	const out: PointLight[] = [];
	scene.traverse((o) => {
		const l = o as PointLight;
		if (l.isPointLight && l.distance > 0 && l.decay === 2) out.push(l);
	});
	return out;
};

/** Dust motes drifting in each lamp's light. Label 'Dust motes'. */
export const dust = (scene: Object3D, seed: number): AmbientEffect[] =>
	lampsIn(scene).map((lamp, i) => {
		const r = rng(seed + i * 977);
		const n = 36;
		const seeds = new Float32Array(n * 4);
		for (let k = 0; k < n; k++) seeds.set([r(), r(), r(), r()], k * 4);
		const g = new BufferGeometry();
		g.setAttribute('position', new BufferAttribute(new Float32Array(n * 3), 3));
		g.setAttribute('seed', new BufferAttribute(seeds, 4));
		const height = Math.max(0.15, lamp.position.y - F);
		const c = lamp.color;
		const m = effectMaterial({
			add: true,
			uniforms: {
				uTime: AMBIENT.uTime,
				uPx: AMBIENT.uPx,
				uNight: AMBIENT.uNight,
				uRadius: { value: Math.min(0.45, lamp.distance * 0.14) },
				uHeight: { value: height },
				uSize: { value: 0.007 },
				uColor: {
					value: srgb(`#${c.getHexString()}`).multiplyScalar(0.5).addScalar(0.5)
				},
				uOpacity: { value: 0.5 }
			},
			vertexShader: moteVertex,
			fragmentShader: moteFragment
		});
		const pts = new Points(g, m);
		pts.frustumCulled = false;
		pts.renderOrder = 6;
		lamp.getWorldPosition(pts.position);
		return {
			object: pts,
			kind: 'dust',
			label: 'Dust motes',
			dispose: () => {
				g.dispose();
				m.dispose();
			}
		};
	});
