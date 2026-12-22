/**
 * SPIKE-002 round 5 (throwaway): movers for the ambient layer: a small model lifted out of the house
 * into the top layer, moving on a seeded timetable.
 * - **perch:** hops between points with pauses, looking about while it waits (a canary in a cage).
 * - **loop:** paddles a closed, smoothed path through the points at an easy pace, bobbing, now and
 *   then dipping its head, leaving ripple rings at the anchor's height (a duck on a pond).
 * Points are in the anchor's local space. A mover stays visible (still) with the ambient layer off:
 * it is the only copy of its model.
 * Models (`registerModel(name, build)` in `ambient.ts`; the canary is built in) face +z, stand on
 * their origin (a swimmer's origin is its waterline) and may have a child named 'head' whose origin
 * is the neck pivot (it turns to look about, and dips forward: rotation.x).
 */
import {
	CatmullRomCurve3,
	type Color,
	ConeGeometry,
	Group,
	InstancedBufferAttribute,
	InstancedBufferGeometry,
	type BufferAttribute,
	Mesh,
	MeshStandardMaterial,
	type Object3D,
	PlaneGeometry,
	SphereGeometry,
	Vector3
} from 'three';
import { rng } from './dolls.ts';
import { occludeByHouse } from './toplayer.ts';
import {
	AMBIENT,
	type AmbientEffect,
	type AnchorInfo,
	effectMaterial,
	MODELS,
	param,
	schedule,
	srgb,
	type V3
} from './ambient-core.ts';

/** The canary from the Victorian birdcage: a yellow ball of a bird facing +z, feet at the origin. */
const canary = (): Object3D => {
	const yellow = new MeshStandardMaterial({ color: '#f2cf3a', roughness: 0.6 });
	const wing = new MeshStandardMaterial({ color: '#c9a21e', roughness: 0.6 });
	const beak = new MeshStandardMaterial({ color: '#e08a2a', roughness: 0.5 });
	const eye = new MeshStandardMaterial({ color: '#1a1410', roughness: 0.3 });
	const ball = (r: number, m: MeshStandardMaterial, at: V3, s: V3 = [1, 1, 1]): Mesh => {
		const o = new Mesh(new SphereGeometry(r, 12, 8), m);
		o.position.set(...at);
		o.scale.set(...s);
		return o;
	};
	const g = new Group();
	const head = new Group();
	head.name = 'head';
	head.position.set(0, 0.046, 0.016);
	const b = new Mesh(new ConeGeometry(0.005, 0.012, 6), beak);
	b.rotation.x = Math.PI / 2;
	b.position.set(0, -0.002, 0.018);
	head.add(
		ball(0.0145, yellow, [0, 0, 0]),
		b,
		ball(0.0026, eye, [0.0105, 0.004, 0.009]),
		ball(0.0026, eye, [-0.0105, 0.004, 0.009])
	);
	const tail = new Mesh(new ConeGeometry(0.009, 0.03, 6), wing);
	tail.rotation.x = -Math.PI / 2 - 0.5;
	tail.position.set(0, 0.018, -0.03);
	g.add(
		ball(0.022, yellow, [0, 0.026, 0], [0.95, 1, 1.15]),
		ball(0.016, wing, [0.012, 0.028, -0.006], [0.5, 0.7, 1.2]),
		ball(0.016, wing, [-0.012, 0.028, -0.006], [0.5, 0.7, 1.2]),
		tail,
		head
	);
	return g;
};
MODELS.set('canary', canary);

const ringVertex = /* glsl */ `
attribute vec3 iRing;
uniform float uTime;
uniform float uGrow;
uniform float uLife;
varying vec2 vUv;
varying float vA;
void main() {
	float age = uTime - iRing.z;
	vA = (age < 0.0 || age > uLife) ? 0.0 : 1.0 - age / uLife;
	float r = 0.012 + age * uGrow;
	vUv = position.xy * 2.0;
	vec3 p = vec3(iRing.x + position.x * 2.0 * r, 0.002, iRing.y - position.y * 2.0 * r);
	vec4 mv = modelViewMatrix * vec4(p, 1.0);
	// lies on a surface: 4 mm toward the camera wins the depth test against it
	gl_Position = projectionMatrix * vec4(mv.xyz + (projectionMatrix[2][3] == -1.0 ? normalize(-mv.xyz) : vec3(0.0, 0.0, 1.0)) * 0.004, 1.0);
}`;

const ringFragment = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
varying vec2 vUv;
varying float vA;
void main() {
	float d = length(vUv);
	float ring = smoothstep(0.12, 0.0, abs(d - 0.85));
	float a = ring * vA * vA * uOpacity;
	if (a < 0.004) discard;
	gl_FragColor = vec4(uColor, a);
}`;

/** Ripple rings on the anchor's floor plane (y 0): `emit(x, z, time)` starts one. */
const wakeRings = (n: number, color: string) => {
	const base = new PlaneGeometry(1, 1);
	const g = new InstancedBufferGeometry();
	g.index = base.index;
	g.setAttribute('position', base.attributes.position as BufferAttribute);
	const rings = new Float32Array(n * 3).fill(-1e6);
	const attr = new InstancedBufferAttribute(rings, 3);
	g.setAttribute('iRing', attr);
	g.instanceCount = n;
	const m = effectMaterial({
		uniforms: {
			uTime: AMBIENT.uTime,
			uGrow: { value: 0.05 },
			uLife: { value: 2.4 },
			uColor: { value: srgb(color) },
			uOpacity: { value: 0.55 }
		},
		vertexShader: ringVertex,
		fragmentShader: ringFragment
	});
	const mesh = new Mesh(g, m);
	mesh.frustumCulled = false;
	mesh.renderOrder = 3;
	let next = 0;
	return {
		mesh,
		emit: (x: number, z: number, time: number): void => {
			rings.set([x, z, time], next * 3);
			next = (next + 1) % n;
			attr.needsUpdate = true;
		},
		dispose: () => {
			g.dispose();
			base.dispose();
			m.dispose();
		}
	};
};

/** Every mesh material under a model, with its own colour (for dimming it at night). */
const materialsOf = (o: Object3D): { m: MeshStandardMaterial; day: Color }[] => {
	const out: { m: MeshStandardMaterial; day: Color }[] = [];
	o.traverse((c) => {
		const m = (c as Mesh).material as MeshStandardMaterial | undefined;
		if (m?.color && !out.some((e) => e.m === m)) out.push({ m, day: m.color.clone() });
	});
	return out;
};

/** A deterministic 0..1 hash of a number. */
const hash = (x: number): number => {
	const s = Math.sin(x * 12.9898) * 43758.5453;
	return s - Math.floor(s);
};

/**
 * A small model moving on a seeded timetable. Params: model ('canary'), mode ('perch' | 'loop'),
 * points ([[x, y, z], …], the anchor's local space), pause ([1.5, 4] s between hops), hop (0.03, hop
 * height), hopTime (0.28 s), speed (0.05 units/s, loop), dip ([6, 14] s between head dips, loop; null =
 * none), wake (false; loop: ripple rings at the anchor's y), wakeColor ('#dfefff'), scale (1), night
 * (0.55: colour factor at night, since the top layer has its own light).
 */
export const mover = (a: AnchorInfo): AmbientEffect | null => {
	const p = a.params;
	const build = MODELS.get(param(p, 'model', 'canary'));
	const pts = param<V3[]>(p, 'points', [[0, 0, 0]]).map((v) => new Vector3(...v));
	if (!build || !pts.length) return null;
	const model = build();
	model.scale.setScalar(param(p, 'scale', 1));
	const head = model.getObjectByName('head');
	const root = new Group();
	root.add(model);
	const mats = materialsOf(model);
	// hidden behind walls and furniture like every effect (unless the model's author already did it)
	for (const { m } of mats) if (!m.customProgramCacheKey().includes('occlude')) occludeByHouse(m);
	const nightK = param(p, 'night', 0.55);
	let wasNight: boolean | null = null;
	const r = rng(a.seed);
	const mode = param<string>(p, 'mode', 'perch');
	const wake =
		mode === 'loop' && param(p, 'wake', false)
			? wakeRings(8, param(p, 'wakeColor', '#dfefff'))
			: null;
	if (wake) root.add(wake.mesh);
	let yaw = 0;
	const at = new Vector3();
	const dir = new Vector3();

	// perch: a seeded sequence of perches (never the same twice running), one hop per scheduled event
	const [p0, p1] = param<[number, number]>(p, 'pause', [1.5, 4]);
	const hops = schedule(a.seed, p0, p1, 1);
	const seq = [0];
	const perch = (k: number): Vector3 => {
		while (seq.length <= k) {
			const last = seq[seq.length - 1];
			const n = pts.length > 1 ? (last + 1 + Math.floor(r() * (pts.length - 1))) % pts.length : 0;
			seq.push(n);
		}
		return pts[seq[k]];
	};
	const hopH = param(p, 'hop', 0.03);
	const hopT = param(p, 'hopTime', 0.28);

	// loop: a closed curve through the points, travelled at an easy pace; it slows while dipping
	const curve = pts.length > 2 ? new CatmullRomCurve3(pts, true, 'centripetal') : null;
	const len = curve?.getLength() ?? 1;
	const speed = param(p, 'speed', 0.05);
	const dipGap = param<[number, number] | null>(p, 'dip', [6, 14]);
	const dips = dipGap ? schedule(a.seed ^ 0x9e3779b9, dipGap[0], dipGap[1], 3) : null;
	const DIP = 1.2;
	let travelled = 0;
	let lastTime = 0;
	let lastRing = -1;

	const place = (time: number): void => {
		if (mode === 'loop' && curve) {
			const dip = dips ? dips(time).age : Infinity;
			const dipK = dip < DIP ? Math.sin((dip / DIP) * Math.PI) : 0;
			travelled += Math.max(0, time - lastTime) * speed * (1 - 0.7 * dipK);
			lastTime = time;
			const u = (travelled / len) % 1;
			curve.getPointAt(u, at);
			curve.getTangentAt(u, dir);
			at.y += Math.sin(time * 2.3) * 0.0025;
			yaw = Math.atan2(dir.x, dir.z);
			model.rotation.z = Math.sin(time * 1.7) * 0.04;
			if (head) head.rotation.x = dipK * 1.6;
			if (wake && Math.floor(time / 0.8) !== lastRing) {
				lastRing = Math.floor(time / 0.8);
				wake.emit(at.x, at.z, time);
			}
		} else {
			const ev = hops(time);
			const from = perch(Math.max(0, ev.index));
			const to = perch(ev.index + 1);
			if (ev.index < 0) at.copy(perch(0));
			else if (ev.age < hopT) {
				const f = ev.age / hopT;
				at.lerpVectors(from, to, f).y += Math.sin(f * Math.PI) * hopH;
				dir.subVectors(to, from);
				if (dir.x * dir.x + dir.z * dir.z > 1e-8) yaw = Math.atan2(dir.x, dir.z);
			} else at.copy(to);
			// while perched the head turns to look about, a new glance every second or so
			if (head) {
				const k = Math.floor((ev.age < Infinity ? ev.age : time) / 1.1);
				head.rotation.y = (hash(k + ev.index * 31 + (a.seed % 1000)) - 0.5) * 1.6;
				head.rotation.x = ev.age < hopT ? -0.2 : 0;
			}
		}
		model.position.copy(at);
		model.rotation.y = yaw;
	};
	place(0);
	return {
		object: root,
		kind: 'mover',
		follow: a.object,
		keep: true,
		update: (t, running) => {
			if (t.night !== wasNight) {
				wasNight = t.night;
				for (const { m, day } of mats) m.color.copy(day).multiplyScalar(t.night ? nightK : 1);
			}
			if (running) place(t.time);
			else lastTime = t.time;
			if (wake) wake.mesh.visible = running;
		},
		dispose: () => {
			wake?.dispose();
			model.traverse((c) => {
				const m = c as Mesh;
				if (!m.isMesh) return;
				m.geometry.dispose();
				(m.material as MeshStandardMaterial).dispose();
			});
		}
	};
};
