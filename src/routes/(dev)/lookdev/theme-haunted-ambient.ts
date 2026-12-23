/**
 * SPIKE-008 (throwaway): the haunted house's five animations (see `ambient.ts` for the rules: top
 * layer, hidden behind the house by its depth, deterministic, a few transforms a frame). Each has its
 * own switch in the ✦ Ambient menu:
 * - **Candles** (`gutter` anchors on every candle): a candle flame that now and then (seeded, every
 *   6–18 s per candle) gutters: it shrinks, quickens and nearly goes out, then steadies.
 * - **The ghost**: every 18–40 s a little sheet ghost drifts through the house along one of three
 *   routes, bobbing, its hem rippling, faintly visible through the walls it passes through
 *   (`occludeByHouse` with x-ray), fading in and out.
 * - **Rocking chair** (`rocker` anchor): the nursery's empty chair starts to rock by itself now and
 *   then, slows and stops. The chair in the house is a `hide` stand-in, so the copy takes its place.
 * - **Lightning** (`lightning` anchors on the lancet windows): one storm for the house: every 9–24 s
 *   a strike flickers two or three times; each window's glass flashes blue-white and throws its
 *   pointed shape across the floor. Brighter at night.
 * - **Bats** (`bats` anchors over the dead trees): three bats each flit in wobbly loops round the
 *   crown, wings beating.
 */
import {
	Color,
	DoubleSide,
	Group,
	LatheGeometry,
	Mesh,
	MeshStandardMaterial,
	type Object3D,
	type ShaderMaterial,
	Shape,
	ShapeGeometry,
	SphereGeometry,
	Vector2,
	Vector3
} from 'three';
import {
	AMBIENT,
	type AmbientEffect,
	type AmbientHook,
	type AnchorInfo,
	effectMaterial,
	param,
	PRIMITIVES,
	schedule,
	srgb
} from './ambient.ts';
import { rng } from './textures.ts';
import { rockingChairParts } from './theme-haunted-kit.ts';
import { occludeByHouse } from './toplayer.ts';

type V3 = [number, number, number];
const TAU = Math.PI * 2;

/** Smoothstep of 0..1, clamped. */
const ease = (x: number): number => {
	const t = Math.min(1, Math.max(0, x));
	return t * t * (3 - 2 * t);
};

/** A top-layer standard material hidden behind the house (`xray`: how much shows through walls). */
const occluded = (
	o: ConstructorParameters<typeof MeshStandardMaterial>[0],
	xray = 0
): MeshStandardMaterial => {
	const m = new MeshStandardMaterial(o);
	occludeByHouse(m, xray);
	return m;
};

// ---------------------------------------------------------------------------------------------
// Candles that gutter
// ---------------------------------------------------------------------------------------------

/** One candle: the flame primitive, its opacity and speed dipped during a seeded gutter. */
const gutter = (a: AnchorInfo): AmbientEffect | null => {
	const e = PRIMITIVES.flame({
		...a,
		kind: 'flame',
		params: {
			width: 0.011,
			height: 0.032,
			nudge: 0.01,
			speed: 0.85,
			colors: ['#fff6d0', '#ffb44a', '#ff6a1a'],
			...a.params
		}
	});
	if (!e) return null;
	const m = (e.object as Mesh).material as ShaderMaterial;
	const when = schedule(a.seed, 6, 18, 2 + (a.seed % 7));
	const LEN = 1.6;
	return {
		...e,
		kind: 'gutter',
		label: 'Candles',
		update: (t, running) => {
			e.update?.(t, running);
			if (!running) return;
			const { age } = when(t.time);
			// a dip that nearly puts it out, with a stutter, then it steadies
			// (before the first gutter `age` is Infinity: no dip, and no NaN from its sine)
			const k = age < LEN ? Math.sin((age / LEN) * Math.PI) : 0;
			const stutter = k > 0 ? 0.5 + 0.5 * Math.sin(age * 37) : 0;
			m.uniforms.uOpacity.value = 1 - k * (0.55 + 0.3 * stutter);
			m.uniforms.uSpeed.value = 0.85 + k * 2.2;
		}
	};
};

// ---------------------------------------------------------------------------------------------
// The ghost
// ---------------------------------------------------------------------------------------------

/** Floor height (house.ts `F`). */
const F = 0.04;
/** Three routes through the house (world x, z), each crossing at least one wall. */
const ROUTES: [number, number][][] = [
	// séance room → through the partition → the nursery, out through the back wall
	[
		[-1.9, -0.4],
		[-0.9, -1.2],
		[0.2, -1.5],
		[1.3, -1.7],
		[2.0, -2.2],
		[2.4, -2.9]
	],
	// bedchamber → the dining hall → out through the right wall
	[
		[-2.9, 1.8],
		[-2.0, 1.4],
		[-1.0, 1.4],
		[0.2, 1.1],
		[1.3, 0.9],
		[2.2, 1.5],
		[3.0, 1.7]
	],
	// up from the dining hall through the séance room and out through the left wall
	[
		[1.6, 2.2],
		[1.0, 1.0],
		[0.0, 0.0],
		[-1.0, -0.8],
		[-2.0, -1.5],
		[-2.9, -1.8]
	]
];

/** A point along a polyline (t 0..1), Catmull-Rom smoothed. */
const along = (pts: [number, number][], t: number): [number, number] => {
	const n = pts.length - 1;
	const f = Math.min(n - 1e-6, Math.max(0, t * n));
	const i = Math.floor(f);
	const u = f - i;
	const p = (k: number): [number, number] => pts[Math.min(n, Math.max(0, k))];
	const [p0, p1, p2, p3] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
	const cr = (a: number, b: number, c: number, d: number): number =>
		0.5 *
		(2 * b +
			(-a + c) * u +
			(2 * a - 5 * b + 4 * c - d) * u * u +
			(-a + 3 * b - 3 * c + d) * u * u * u);
	return [cr(p0[0], p1[0], p2[0], p3[0]), cr(p0[1], p1[1], p2[1], p3[1])];
};

/** The sheet ghost: a rounded hood flaring to a wavy hem, two dark eyes; faces +z, about 0.3 tall. */
const ghostModel = (body: MeshStandardMaterial, eyes: MeshStandardMaterial): Group => {
	// the hood: a quarter circle from the crown down to its widest point, then the drape flaring out
	const hood = Array.from({ length: 9 }, (_, i) => {
		const a = (i / 8) * (Math.PI / 2);
		return new Vector2(Math.sin(a) * 0.075, 0.225 + Math.cos(a) * 0.075);
	});
	const drape = [new Vector2(0.09, 0.15), new Vector2(0.11, 0.06), new Vector2(0.115, 0.0)];
	const g = new LatheGeometry([...hood, ...drape].reverse(), 20);
	// a wavy hem: push the lowest ring up and down round the edge
	const pos = g.attributes.position;
	for (let i = 0; i < pos.count; i++) {
		const y = pos.getY(i);
		if (y < 0.07) {
			const a = Math.atan2(pos.getZ(i), pos.getX(i));
			pos.setY(i, y + 0.025 * Math.sin(a * 6) * (1 - y / 0.07));
		}
	}
	g.computeVertexNormals();
	const root = new Group();
	const sheet = new Mesh(g, body);
	sheet.name = 'sheet';
	root.add(sheet);
	for (const s of [-1, 1]) {
		const e = new Mesh(new SphereGeometry(0.012, 8, 6), eyes);
		e.position.set(s * 0.027, 0.235, 0.064);
		e.scale.set(0.9, 1.3, 0.4);
		root.add(e);
	}
	return root;
};

/** The ghost's drift: a seeded timetable of passes, each along one route, fading in and out. */
const ghost = (seed: number): AmbientEffect => {
	const body = occluded(
		{
			color: '#e8fff4',
			emissive: new Color('#7fffc4'),
			emissiveIntensity: 0.55,
			roughness: 0.8,
			transparent: true,
			opacity: 0.6,
			depthWrite: false,
			side: DoubleSide
		},
		0.28
	);
	const eyes = occluded(
		{ color: '#10141a', roughness: 0.5, transparent: true, opacity: 0.9 },
		0.28
	);
	const model = ghostModel(body, eyes);
	// doll-sized (the dolls stand about 0.6 tall on the board)
	model.scale.setScalar(2.2);
	const sheet = model.getObjectByName('sheet')!;
	const root = new Group();
	root.add(model);
	root.visible = false;
	const when = schedule(seed, 18, 40, 6);
	const PASS = 11;
	const r = rng(seed);
	const order = Array.from({ length: 64 }, () => Math.floor(r() * ROUTES.length));
	return {
		object: root,
		kind: 'ghost',
		label: 'Ghost',
		update: (t, running) => {
			if (!running) return;
			const { index, age } = when(t.time);
			const on = index >= 0 && age < PASS;
			model.visible = on;
			if (!on) return;
			const route = ROUTES[order[index % order.length]];
			const u = age / PASS;
			const [x, z] = along(route, u);
			const [nx, nz] = along(route, Math.min(1, u + 0.01));
			model.position.set(x, F + 0.3 + Math.sin(age * 2.1) * 0.05, z);
			model.rotation.y = Math.atan2(nx - x, nz - z);
			// it leans into its drift and its hem sways
			model.rotation.x = 0.12;
			sheet.rotation.z = Math.sin(age * 3.3) * 0.06;
			const fade = ease(age / 1.2) * (1 - ease((age - PASS + 1.5) / 1.5));
			body.opacity = 0.62 * fade;
			eyes.opacity = 0.9 * fade;
		},
		dispose: () => {
			model.traverse((o) => (o as Mesh).geometry?.dispose());
			body.dispose();
			eyes.dispose();
		}
	};
};

// ---------------------------------------------------------------------------------------------
// The rocking chair
// ---------------------------------------------------------------------------------------------

/** The chair rocking on its own: a seeded timetable of rocks, each starting gently, swinging and dying away. */
const rocker = (a: AnchorInfo): AmbientEffect => {
	const frame = occluded({ color: '#5e544a', roughness: 0.6 });
	const cushion = occluded({ color: '#8a6a78', roughness: 0.9 });
	const chair = new Group();
	chair.add(...rockingChairParts(frame, cushion));
	const root = new Group();
	root.add(chair);
	const when = schedule(a.seed, 12, 26, 3);
	const LEN = 11;
	return {
		object: root,
		kind: 'rocker',
		label: 'Rocking chair',
		follow: a.object,
		update: (t, running) => {
			if (!running) return;
			const { index, age } = when(t.time);
			const k = index >= 0 && age < LEN ? ease(age / 1.5) * Math.exp(-age / 4) : 0;
			chair.rotation.x = 0.16 * k * Math.sin((age / 1.7) * TAU);
		},
		// (the chair's geometry is the kit's, memoized and shared with the house)
		dispose: () => {
			frame.dispose();
			cushion.dispose();
		}
	};
};

// ---------------------------------------------------------------------------------------------
// Lightning
// ---------------------------------------------------------------------------------------------

/** One storm: the flash's brightness (0..1) at time t: two or three quick flickers per strike. */
const storm = (seed: number): ((t: number) => number) => {
	const when = schedule(seed, 9, 24, 4);
	const r = rng(seed ^ 0x51ab);
	const shapes = Array.from({ length: 64 }, () => (r() < 0.5 ? 2 : 3));
	return (t) => {
		const { index, age } = when(t);
		if (index < 0 || age > 1.2) return 0;
		const n = shapes[index % shapes.length];
		let f = 0;
		for (let i = 0; i < n; i++) {
			const at = i * 0.16 + (i === 2 ? 0.2 : 0);
			if (age >= at) f = Math.max(f, (i === 0 ? 1 : 0.7) * Math.exp(-(age - at) * 11));
		}
		return f;
	};
};

const flashVertex = /* glsl */ `
varying vec2 vUv;
void main() {
	vUv = uv;
	vec4 mv = modelViewMatrix * vec4(position, 1.0);
	gl_Position = projectionMatrix * vec4(mv.xyz + (projectionMatrix[2][3] == -1.0 ? normalize(-mv.xyz) : vec3(0.0, 0.0, 1.0)) * 0.004, 1.0);
}`;
const flashFragment = /* glsl */ `
uniform float uFlash;
uniform float uNight;
uniform float uFade;
uniform vec3 uColor;
varying vec2 vUv;
void main() {
	float a = uFlash * mix(0.45, 1.0, uNight) * mix(1.0, smoothstep(1.0, 0.2, vUv.y), uFade);
	gl_FragColor = vec4(uColor * a, a);
}`;

/** A window's flash: the glass lighting up and its shape thrown across the floor in front. */
const lightning = (a: AnchorInfo, flash: (t: number) => number): AmbientEffect => {
	const outline = param<[number, number][]>(a.params, 'outline', [
		[-0.2, 0],
		[0.2, 0],
		[0.2, 0.6],
		[-0.2, 0.6]
	]);
	const sill = param(a.params, 'sill', 0.5);
	const shape = new Shape(outline.map(([x, y]) => new Vector2(x, y)));
	const geo = new ShapeGeometry(shape, 4);
	// UVs: v from the bottom (0) to the top (1), so the floor patch can fade away from the wall
	const top = Math.max(...outline.map(([, y]) => y));
	const uv = geo.attributes.uv;
	const p = geo.attributes.position;
	for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i), p.getY(i) / top);
	const mat = (fade: number): ShaderMaterial =>
		effectMaterial({
			add: true,
			uniforms: {
				uFlash: { value: 0 },
				uNight: AMBIENT.uNight,
				uFade: { value: fade },
				uColor: { value: srgb('#cfe0ff') }
			},
			vertexShader: flashVertex,
			fragmentShader: flashFragment,
			side: DoubleSide
		});
	const glassM = mat(0);
	const floorM = mat(1);
	const pane = new Mesh(geo, glassM);
	pane.position.z = 0.03;
	// the floor patch: the window's shape laid on the floor, reaching into the room, a little skewed
	const patch = new Mesh(geo, floorM);
	patch.rotation.x = Math.PI / 2;
	// (the window hangs from the base's top; the floor is F above it)
	patch.position.set(0.06, -sill + F + 0.004, 0.12);
	patch.scale.set(1.05, 1.3, 1);
	const root = new Group();
	root.add(pane, patch);
	for (const m of [pane, patch]) m.frustumCulled = false;
	return {
		object: root,
		kind: 'lightning',
		label: 'Lightning',
		follow: a.object,
		update: (t, running) => {
			if (!running) return;
			const f = flash(t.time);
			glassM.uniforms.uFlash.value = f * 1.4;
			floorM.uniforms.uFlash.value = f * 0.5;
			root.visible = f > 0.002;
		},
		dispose: () => {
			geo.dispose();
			glassM.dispose();
			floorM.dispose();
		}
	};
};

// ---------------------------------------------------------------------------------------------
// Bats
// ---------------------------------------------------------------------------------------------

/** A little bat: a dark body with ears and two wings (each a pivot `wingL` / `wingR` at the shoulder); faces +z. */
const batModel = (m: MeshStandardMaterial): Group => {
	const root = new Group();
	const body = new Mesh(new SphereGeometry(0.012, 8, 6), m);
	body.scale.set(0.8, 0.8, 1.5);
	root.add(body);
	for (const s of [-1, 1]) {
		const ear = new Mesh(new SphereGeometry(0.004, 4, 3), m);
		ear.position.set(s * 0.005, 0.01, 0.012);
		ear.scale.set(1, 2, 1);
		root.add(ear);
		// the wing: a scalloped membrane spread along ±x
		const sh = new Shape();
		sh.moveTo(0, 0.008);
		sh.lineTo(0.05, 0.01);
		sh.quadraticCurveTo(0.042, -0.002, 0.034, -0.008);
		sh.quadraticCurveTo(0.024, -0.002, 0.016, -0.01);
		sh.quadraticCurveTo(0.008, -0.004, 0, -0.012);
		const wg = new ShapeGeometry(sh, 3);
		wg.rotateX(-Math.PI / 2);
		const wing = new Mesh(wg, m);
		wing.scale.x = s;
		const pivot = new Group();
		pivot.name = s > 0 ? 'wingL' : 'wingR';
		pivot.add(wing);
		root.add(pivot);
	}
	return root;
};

/** Three bats flitting round a dead tree's crown on seeded, wobbly loops. */
const bats = (a: AnchorInfo): AmbientEffect => {
	const m = occluded({ color: '#141016', roughness: 0.7, side: DoubleSide });
	const R = param(a.params, 'radius', 0.8);
	const r = rng(a.seed);
	const flock = Array.from({ length: 3 }, () => ({
		model: batModel(m),
		rad: R * (0.5 + r() * 0.6),
		speed: (0.7 + r() * 0.6) * (r() < 0.5 ? 1 : -1),
		phase: r() * TAU,
		bob: 0.05 + r() * 0.08,
		lift: (r() - 0.3) * 0.25,
		flap: 14 + r() * 6
	}));
	const root = new Group();
	for (const b of flock) root.add(b.model);
	const ahead = new Vector3();
	return {
		object: root,
		kind: 'bats',
		label: 'Bats',
		follow: a.object,
		update: (t, running) => {
			if (!running) return;
			for (const b of flock) {
				const pos = (time: number): V3 => {
					const ang = b.phase + time * b.speed;
					// a wobbly loop: the radius breathes, the height bobs
					const rr = b.rad * (1 + 0.25 * Math.sin(ang * 2.3 + b.phase));
					return [
						Math.cos(ang) * rr,
						b.lift + Math.sin(ang * 3.1) * b.bob,
						Math.sin(ang) * rr * 0.8
					];
				};
				const [x, y, z] = pos(t.time);
				ahead.set(...pos(t.time + 0.05));
				b.model.position.set(x, y, z);
				b.model.lookAt(ahead.x, ahead.y, ahead.z);
				const w = Math.sin(t.time * b.flap) * 0.9;
				(b.model.getObjectByName('wingL') as Object3D).rotation.z = w;
				(b.model.getObjectByName('wingR') as Object3D).rotation.z = -w;
			}
		},
		dispose: () => {
			root.traverse((o) => (o as Mesh).geometry?.dispose());
			m.dispose();
		}
	};
};

/** The haunted house's hook: candles, the ghost, the rocking chair, the storm, the bats. */
export const hauntedAmbient: AmbientHook = (ctx) => {
	const flash = storm(ctx.seed);
	return [
		...ctx
			.anchors('gutter')
			.map(gutter)
			.filter((e): e is AmbientEffect => !!e),
		ghost(ctx.seed ^ 0x6057),
		...ctx.anchors('rocker').map(rocker),
		...ctx.anchors('lightning').map((a) => lightning(a, flash)),
		...ctx.anchors('bats').map(bats)
	];
};
