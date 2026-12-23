/**
 * SPIKE-011 (throwaway): the Victorian museum's own ambient animations (see `ambient.ts` for the
 * rules: top layer, hidden behind the house by its depth, deterministic, under 1 ms a frame). Five,
 * each with its own switch in the ✦ Ambient menu:
 * - **Watchman's lantern:** a bull's-eye beam sweeps the floor. It comes from Old Hartley's raised
 *   lantern when he stands on the board, else from the lantern left on the enquiries desk; a warm
 *   pool slides over the floor and a faint cone joins it to the lantern. Strong at night, a ghost
 *   of itself by day. CPU: one transform a frame.
 * - **Foucault pendulum:** the bob swings on its wire from the tripod, its plane slowly turning
 *   (the earth's turn, hurried along); the still bob steps aside while it runs.
 * - **Skylight dust:** slanting shafts of skylight with dust drifting down through them, warm white
 *   by day, thin moonlight by night. GPU only.
 * - **Moth:** a moth flutters round the study's green-shaded lamp on a wandering loop, wings beating,
 *   now and then bumping the shade.
 * - **Loose wrapping:** a loose end of the mummy's linen stirs over the coffin's edge, a draught that
 *   comes and goes, and now and then lifts it as if something breathed.
 */
import {
	BufferAttribute,
	BufferGeometry,
	CircleGeometry,
	Color,
	ConeGeometry,
	DoubleSide,
	Group,
	type Material,
	Mesh,
	MeshBasicMaterial,
	MeshStandardMaterial,
	Points,
	Quaternion,
	SphereGeometry,
	Vector3
} from 'three';
import { rng } from './dolls.ts';
import {
	AMBIENT,
	type AmbientEffect,
	type AmbientHook,
	type AmbientSpec,
	type AnchorInfo,
	effectMaterial,
	GLSL_NOISE,
	GLSL_POINT_PX,
	param,
	schedule,
	srgb
} from './ambient-core.ts';
import { occludeByHouse } from './toplayer.ts';

const TAU = Math.PI * 2;

/** Smoothstep easing between 0 and 1. */
const ease = (x: number): number => {
	const t = Math.min(1, Math.max(0, x));
	return t * t * (3 - 2 * t);
};

/** A standard material for a top-layer copy, hidden behind the house by its depth. */
const solid = (color: string, o: Partial<{ metal: number; rough: number }> = {}): Material => {
	const m = new MeshStandardMaterial({ color, metalness: o.metal ?? 0, roughness: o.rough ?? 0.6 });
	occludeByHouse(m);
	return m;
};

// ---------------------------------------------------------------------------------------------
// The watchman's lantern
// ---------------------------------------------------------------------------------------------

const poolFragment = /* glsl */ `
uniform float uNight;
uniform vec3 uColor;
uniform float uDay;
varying vec2 vUv;
void main() {
	float r = length(vUv - 0.5) * 2.0;
	// a bull's-eye pool: a bright core, a soft rim, a faint dark ring at its edge
	float a = smoothstep(1.0, 0.55, r) * 0.75 + smoothstep(0.5, 0.0, r) * 0.6;
	a *= mix(uDay, 1.0, uNight);
	if (a < 0.003) discard;
	gl_FragColor = vec4(uColor, a);
}`;

const beamFragment = /* glsl */ `
uniform float uNight;
uniform float uTime;
uniform vec3 uColor;
uniform float uDay;
varying vec2 vUv;
${GLSL_NOISE}
void main() {
	// brighter toward the lantern (v = 1), soft at the cone's silhouette
	float a = pow(vUv.y, 1.6) * 0.22 * (0.9 + 0.1 * n1(uTime * 2.0 + vUv.y * 5.0));
	a *= mix(uDay, 1.0, uNight);
	if (a < 0.002) discard;
	gl_FragColor = vec4(uColor, a);
}`;

const uvVertex = /* glsl */ `
varying vec2 vUv;
void main() {
	vUv = uv;
	gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

/** The beam for one lantern anchor: a floor pool and a cone, swept round the lantern or the watchman. */
const lantern =
	(dolls: () => { id: string; at: Vector3; height: number }[]) =>
	(a: AnchorInfo): AmbientEffect[] => {
		const color = srgb('#ffc874');
		const uniforms = {
			uNight: AMBIENT.uNight,
			uTime: AMBIENT.uTime,
			uColor: { value: color },
			uDay: { value: 0.18 }
		};
		const poolMat = effectMaterial({
			add: true,
			vertexShader: uvVertex,
			fragmentShader: poolFragment,
			uniforms
		});
		const poolGeo = new CircleGeometry(0.5, 28);
		// UVs 0..1 across the disc
		const uv = poolGeo.attributes.uv as BufferAttribute;
		const p = poolGeo.attributes.position as BufferAttribute;
		for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) + 0.5, p.getY(i) + 0.5);
		poolGeo.rotateX(-Math.PI / 2);
		const pool = new Mesh(poolGeo, poolMat);
		pool.scale.set(0.42, 1, 0.3);
		const beamMat = effectMaterial({
			add: true,
			side: DoubleSide,
			vertexShader: uvVertex,
			fragmentShader: beamFragment,
			uniforms
		});
		// a unit cone, its tip (v = 1) at the origin, opening down -y to radius 1 at length 1
		const beamGeo = new ConeGeometry(1, 1, 20, 1, true);
		beamGeo.translate(0, -0.5, 0);
		const beam = new Mesh(beamGeo, beamMat);
		const object = new Group();
		object.add(pool, beam);
		const r = rng(a.seed);
		const phase = r() * TAU;
		const home = new Vector3();
		const from = new Vector3();
		const to = new Vector3();
		const down = new Vector3(0, -1, 0);
		const q = new Quaternion();
		const fwd = new Vector3();
		return [
			{
				object,
				kind: 'custom',
				label: "Watchman's lantern",
				update: (t) => {
					// the watchman's raised lantern when he is on the board, else the one on the desk
					const w = dolls().find((d) => d.id === 'hartley');
					a.object.updateWorldMatrix(true, false);
					home.setFromMatrixPosition(a.object.matrixWorld);
					let base: number;
					if (w) {
						from.set(w.at.x + 0.08, w.at.y + w.height * 1.12, w.at.z + 0.04);
						base = t.time * 0.11 + phase;
					} else {
						from.copy(home);
						fwd.set(0, 0, 1).transformDirection(a.object.matrixWorld);
						base = Math.atan2(fwd.x, fwd.z);
					}
					// the sweep: a slow arc to and fro, reaching out and back a little
					const ang = base + 0.75 * Math.sin(t.time * 0.42 + phase);
					const reach = (w ? 0.55 : 0.75) + 0.12 * Math.sin(t.time * 0.27 + phase * 2);
					const floorY = w ? w.at.y : home.y - 0.43;
					to.set(from.x + Math.sin(ang) * reach, floorY + 0.004, from.z + Math.cos(ang) * reach);
					pool.position.copy(to);
					pool.rotation.y = ang;
					// the cone: from the lantern to the pool, opening to the pool's size
					const dir = to.clone().sub(from);
					const len = dir.length();
					beam.position.copy(from);
					q.setFromUnitVectors(down, dir.normalize());
					beam.quaternion.copy(q);
					beam.scale.set(0.12, len, 0.09);
				},
				dispose: () => {
					poolGeo.dispose();
					beamGeo.dispose();
					poolMat.dispose();
					beamMat.dispose();
				}
			}
		];
	};

// ---------------------------------------------------------------------------------------------
// The Foucault pendulum
// ---------------------------------------------------------------------------------------------

/** One pendulum: a wire and a brass bob hung from the anchor (the pivot), swinging in a turning plane. */
const pendulum = (a: AnchorInfo): AmbientEffect => {
	const L = param(a.params, 'length', 1.15);
	const brassM = solid('#d4a74e', { metal: 1, rough: 0.3 });
	const ironM = solid('#2c2a2a', { metal: 0.6, rough: 0.45 });
	const wire = new Mesh(new BufferGeometry(), ironM);
	{
		const g = new ConeGeometry(0.0025, L, 4, 1, true);
		g.translate(0, -L / 2, 0);
		wire.geometry = g;
	}
	const bob = new Mesh(new SphereGeometry(0.04, 16, 10), brassM);
	bob.scale.set(1, 1.25, 1);
	bob.position.y = -L - 0.005;
	const tip = new Mesh(new ConeGeometry(0.012, 0.04, 8), brassM);
	tip.rotation.x = Math.PI;
	tip.position.y = -L - 0.06;
	const swing = new Group();
	swing.add(wire, bob, tip);
	const yaw = new Group();
	yaw.add(swing);
	const object = new Group();
	object.add(yaw);
	const r = rng(a.seed);
	const plane0 = r() * TAU;
	// a real 1.2 m pendulum swings in about 2.2 s; the plane turns a full circle in about 3 minutes here
	const period = 2.25;
	const amp = 0.2;
	return {
		object,
		kind: 'custom',
		label: 'Foucault pendulum',
		follow: a.object,
		update: (t) => {
			yaw.rotation.y = plane0 + t.time * (TAU / 180);
			swing.rotation.z = amp * Math.sin((t.time / period) * TAU);
		},
		dispose: () => {
			wire.geometry.dispose();
			bob.geometry.dispose();
			tip.geometry.dispose();
			brassM.dispose();
			ironM.dispose();
		}
	};
};

// ---------------------------------------------------------------------------------------------
// Skylight shafts with dust
// ---------------------------------------------------------------------------------------------

/** The slant of the skylight's beams: the top of a shaft lies this far off its pool, and this high. */
const SLANT = new Vector3(-0.55, 1.9, -0.35);

const shaftFragment = /* glsl */ `
uniform float uNight;
uniform float uTime;
varying vec2 vUv;
${GLSL_NOISE}
void main() {
	// faint where it meets the floor and where it leaves the top of the picture, soft at its sides
	float a = smoothstep(0.0, 0.12, vUv.y) * (1.0 - smoothstep(0.55, 1.0, vUv.y));
	a *= sin(vUv.x * 3.14159);
	a *= 0.85 + 0.15 * n1(uTime * 0.35 + vUv.x * 4.0);
	vec3 day = vec3(1.0, 0.95, 0.82);
	vec3 moon = vec3(0.55, 0.68, 1.0);
	a *= mix(0.3, 0.14, uNight);
	if (a < 0.002) discard;
	gl_FragColor = vec4(mix(day, moon, uNight), a);
}`;

const moteVertex = /* glsl */ `
attribute vec3 aSeed;
uniform float uTime;
uniform vec3 uSlant;
uniform vec2 uSize;
varying float vA;
${GLSL_POINT_PX}
${GLSL_NOISE}
void main() {
	// drifting slowly down the shaft, wandering a little; each mote passes through in about a minute
	float v = fract(aSeed.z - uTime * (0.012 + aSeed.x * 0.01));
	vec3 p = vec3((aSeed.x - 0.5) * uSize.x, 0.0, (aSeed.y - 0.5) * uSize.y) + uSlant * v;
	p.x += n1(uTime * 0.4 + aSeed.z * 20.0) * 0.03;
	p.z += n1(uTime * 0.33 + aSeed.x * 17.0) * 0.03;
	vec4 mv = modelViewMatrix * vec4(p, 1.0);
	gl_Position = projectionMatrix * mv;
	gl_PointSize = max(1.0, pointPx(0.004 + aSeed.y * 0.003, mv));
	vA = smoothstep(0.02, 0.15, v) * (1.0 - smoothstep(0.5, 0.75, v)) * (0.5 + 0.5 * sin(uTime * (1.0 + aSeed.x * 2.0) + aSeed.y * 30.0));
}`;

const moteFragment = /* glsl */ `
uniform float uNight;
varying float vA;
void main() {
	float r = length(gl_PointCoord - 0.5) * 2.0;
	float a = smoothstep(1.0, 0.2, r) * vA * mix(0.95, 0.55, uNight);
	if (a < 0.003) discard;
	gl_FragColor = vec4(mix(vec3(1.0, 0.95, 0.8), vec3(0.7, 0.8, 1.0), uNight), a);
}`;

/** One skylight shaft: a slanted prism of light from the floor rectangle up toward the skylight, and its dust. */
const shaftFx = (a: AnchorInfo): AmbientEffect => {
	const w = param(a.params, 'w', 0.45);
	const d = param(a.params, 'd', 0.4);
	// four side faces of the prism, u across each face, v from the floor (0) to the top (1)
	const c: [number, number][] = [
		[-w / 2, -d / 2],
		[w / 2, -d / 2],
		[w / 2, d / 2],
		[-w / 2, d / 2]
	];
	const pos: number[] = [];
	const uvs: number[] = [];
	for (let i = 0; i < 4; i++) {
		const [x0, z0] = c[i];
		const [x1, z1] = c[(i + 1) % 4];
		const quad = [
			[x0, 0, z0, 0, 0],
			[x1, 0, z1, 1, 0],
			[x1 + SLANT.x, SLANT.y, z1 + SLANT.z, 1, 1],
			[x0, 0, z0, 0, 0],
			[x1 + SLANT.x, SLANT.y, z1 + SLANT.z, 1, 1],
			[x0 + SLANT.x, SLANT.y, z0 + SLANT.z, 0, 1]
		];
		for (const [x, y, z, u, v] of quad) {
			pos.push(x, y, z);
			uvs.push(u, v);
		}
	}
	const geo = new BufferGeometry();
	geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
	geo.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2));
	const mat = effectMaterial({
		add: true,
		side: DoubleSide,
		vertexShader: uvVertex,
		fragmentShader: shaftFragment,
		uniforms: { uNight: AMBIENT.uNight, uTime: AMBIENT.uTime }
	});
	const beam = new Mesh(geo, mat);
	const n = 36;
	const r = rng(a.seed ^ 0x51ab);
	const seeds = new Float32Array(n * 3).map(() => r());
	const pg = new BufferGeometry();
	pg.setAttribute('position', new BufferAttribute(new Float32Array(n * 3), 3));
	pg.setAttribute('aSeed', new BufferAttribute(seeds, 3));
	const pm = effectMaterial({
		add: true,
		vertexShader: moteVertex,
		fragmentShader: moteFragment,
		uniforms: {
			uTime: AMBIENT.uTime,
			uNight: AMBIENT.uNight,
			uPx: AMBIENT.uPx,
			uSlant: { value: SLANT },
			uSize: { value: [w * 0.8, d * 0.8] }
		}
	});
	const motes = new Points(pg, pm);
	motes.frustumCulled = false;
	const object = new Group();
	object.add(beam, motes);
	return {
		object,
		kind: 'custom',
		label: 'Skylight dust',
		follow: a.object,
		dispose: () => {
			geo.dispose();
			mat.dispose();
			pg.dispose();
			pm.dispose();
		}
	};
};

// ---------------------------------------------------------------------------------------------
// The moth
// ---------------------------------------------------------------------------------------------

/** One moth round a lamp anchor: a wandering loop, beating wings, a bump against the shade now and then. */
const moth = (a: AnchorInfo): AmbientEffect => {
	const R = param(a.params, 'radius', 0.07);
	const wingM = new MeshBasicMaterial({
		color: '#cdbb94',
		side: DoubleSide,
		transparent: true,
		opacity: 0.95
	});
	const bodyM = new MeshBasicMaterial({ color: '#6a5034' });
	occludeByHouse(wingM);
	occludeByHouse(bodyM);
	const wingGeo = new BufferGeometry();
	// one forewing and hindwing as two triangles from the body, spanning +x
	wingGeo.setAttribute(
		'position',
		new BufferAttribute(
			new Float32Array([
				0, 0, 0.004, 0.022, 0, 0.006, 0.016, 0, -0.008, 0, 0, -0.002, 0.014, 0, -0.01, 0.006, 0,
				-0.016
			]),
			3
		)
	);
	const body = new Mesh(new SphereGeometry(0.004, 6, 4), bodyM);
	body.scale.set(0.8, 0.8, 2.4);
	const wings = [-1, 1].map((s) => {
		const hinge = new Group();
		const m = new Mesh(wingGeo, wingM);
		m.scale.x = s;
		hinge.add(m);
		return hinge;
	});
	const fly = new Group();
	fly.add(body, ...wings);
	fly.scale.setScalar(1.4);
	const object = new Group();
	object.add(fly);
	const r = rng(a.seed);
	const [p1, p2, p3] = [r() * TAU, r() * TAU, r() * TAU];
	const bump = schedule(a.seed ^ 0x77, 4, 9, 2);
	const prev = new Vector3();
	const night = new Color('#e8d8b0');
	const day = new Color('#a89a7a');
	let wasNight: boolean | null = null;
	const at = (time: number, out: Vector3): Vector3 => {
		const k = time * 1.7;
		const rr = R * (0.8 + 0.35 * Math.sin(k * 0.73 + p1));
		out.set(
			Math.cos(k + p2) * rr + Math.sin(k * 2.9 + p3) * R * 0.25,
			0.02 * Math.sin(k * 1.9 + p1) + 0.012 * Math.sin(k * 5.3),
			Math.sin(k * 1.13 + p2) * rr * 0.85 + Math.cos(k * 3.7 + p1) * R * 0.2
		);
		// now and then it darts in and bumps the shade
		const e = bump(time);
		if (e.age < 0.6) out.multiplyScalar(1 - 0.75 * Math.sin((e.age / 0.6) * Math.PI));
		return out;
	};
	const here = new Vector3();
	return {
		object,
		kind: 'custom',
		label: 'Moth',
		follow: a.object,
		update: (t) => {
			if (t.night !== wasNight) {
				wasNight = t.night;
				wingM.color.copy(t.night ? night : day);
			}
			at(t.time, here);
			at(t.time - 0.05, prev);
			fly.position.copy(here);
			fly.rotation.y = Math.atan2(here.x - prev.x, here.z - prev.z);
			const flap = 0.9 * Math.sin(t.time * 42) + 0.2;
			wings[0].rotation.z = flap;
			wings[1].rotation.z = -flap;
		},
		dispose: () => {
			wingGeo.dispose();
			body.geometry.dispose();
			wingM.dispose();
			bodyM.dispose();
		}
	};
};

// ---------------------------------------------------------------------------------------------
// The mummy's loose wrapping
// ---------------------------------------------------------------------------------------------

/** The loose end: a chain of linen segments hanging from the anchor, stirring in a draught. */
const wrapping = (a: AnchorInfo): AmbientEffect => {
	const m = solid('#c2ae88', { rough: 0.95 });
	const n = 5;
	const seg = 0.026;
	const geo = new BufferGeometry();
	// one flat segment, hanging down from its top edge
	geo.setAttribute(
		'position',
		new BufferAttribute(
			new Float32Array([
				-0.0125,
				0,
				0,
				0.0125,
				0,
				0,
				0.0125,
				-seg,
				0,
				-0.0125,
				0,
				0,
				0.0125,
				-seg,
				0,
				-0.0105,
				-seg,
				0
			]),
			3
		)
	);
	geo.computeVertexNormals();
	(m as MeshStandardMaterial).side = DoubleSide;
	const joints: Group[] = [];
	let parent = new Group();
	const object = new Group();
	object.add(parent);
	for (let i = 0; i < n; i++) {
		const j = new Group();
		j.position.y = i === 0 ? 0 : -seg;
		j.add(new Mesh(geo, m));
		parent.add(j);
		joints.push(j);
		parent = j;
	}
	const r = rng(a.seed);
	const ph = r() * TAU;
	const gust = schedule(a.seed ^ 0x3a, 9, 20, 5);
	return {
		object,
		kind: 'custom',
		label: 'Loose wrapping',
		follow: a.object,
		update: (t) => {
			const e = gust(t.time);
			// a gust: the end lifts out over the floor and falls back, slowly
			const g = e.age < 4 ? Math.sin((e.age / 4) * Math.PI) * ease(e.age / 0.8) : 0;
			joints.forEach((j, i) => {
				const k = (i + 1) / n;
				j.rotation.x = (0.06 + 0.22 * g) * k + 0.05 * Math.sin(t.time * 1.3 + ph + i * 0.7) * k;
				j.rotation.z = 0.05 * Math.sin(t.time * 0.9 + ph * 2 + i * 0.5) * k;
			});
		},
		dispose: () => {
			geo.dispose();
			m.dispose();
		}
	};
};

/** The museum's ambient spec: hooks for the five effects; the props place their anchors. */
export const museumAmbient: AmbientSpec = {
	defaults: { glow: { day: 0.25 } },
	hooks: [
		(ctx) => ctx.anchors('lantern').flatMap(lantern(ctx.dolls)),
		(ctx) => ctx.anchors('pendulum').map(pendulum),
		(ctx) => ctx.anchors('shaft').map(shaftFx),
		(ctx) => ctx.anchors('moth').map(moth),
		(ctx) => ctx.anchors('wrap').map(wrapping)
	] satisfies AmbientHook[]
};
