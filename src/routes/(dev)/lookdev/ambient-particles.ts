/**
 * SPIKE-002 round 5 (throwaway): particles for the ambient layer.
 * - **steam / smoke / embers:** a stream of soft sprites curling up from an anchor. Each particle's
 *   path is a pure function of its seed and the time (on the GPU, like the snowfall), so a stream
 *   costs one uniform a frame. `burst` turns the stream into occasional seeded puffs (a valve hissing).
 * - **The burst pool:** one-off puffs anywhere (a doll's frosty breath, a kicked-up cloud), a small
 *   CPU-moved pool that only costs while something is in the air.
 */
import { BufferAttribute, BufferGeometry, Points, Vector3 } from 'three';
import { rng } from './dolls.ts';
import {
	AMBIENT,
	type AmbientEffect,
	type AnchorInfo,
	type BurstOptions,
	effectMaterial,
	GLSL_NUDGE,
	GLSL_POINT_PX,
	param,
	schedule,
	srgb,
	type V3
} from './ambient-core.ts';

const streamVertex = /* glsl */ `
attribute vec4 seed;
uniform float uTime;
uniform float uLife;
uniform float uRise;
uniform float uSpread;
uniform float uDrift;
uniform float uSize0;
uniform float uSize1;
uniform float uBurst;
uniform float uBurstStart;
uniform float uSpark;
uniform vec3 uWind;
varying float vA;
${GLSL_POINT_PX}
${GLSL_NUDGE}
void main() {
	float life = uLife * (0.75 + 0.5 * seed.w);
	float age = uBurst > 0.5
		? (uTime - uBurstStart - seed.x * uLife * 0.3) / life
		: fract(uTime / life + seed.x);
	float k = clamp(age, 0.0, 1.0);
	float ang = seed.y * 6.2832;
	float rad = sqrt(seed.z) * uSpread;
	vec3 p = vec3(cos(ang) * rad, 0.0, sin(ang) * rad);
	// steam slows as it rises; sparks keep going
	p.y = uRise * mix(k * (1.7 - 0.7 * k), k, uSpark);
	p.x += sin(k * 5.0 + seed.w * 20.0 + uTime * 0.8) * uDrift * k;
	p.z += cos(k * 4.3 + seed.y * 17.0 + uTime * 0.6) * uDrift * k;
	p += uWind * k * k;
	vec4 mv = modelViewMatrix * vec4(p, 1.0);
	gl_Position = projectionMatrix * vec4(nudge(mv.xyz), 1.0);
	gl_PointSize = pointPx(mix(uSize0, uSize1, k) * (0.7 + 0.6 * seed.w), mv);
	vA = (age < 0.0 || age > 1.0) ? 0.0 : smoothstep(0.0, 0.12, k) * (1.0 - smoothstep(0.5, 1.0, k));
	vA *= mix(1.0, 0.55 + 0.45 * sin(uTime * 23.0 + seed.w * 60.0), uSpark);
}`;

const softFragment = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
uniform float uSpark;
varying float vA;
void main() {
	float d = length(gl_PointCoord - 0.5) * 2.0;
	if (d > 1.0 || vA <= 0.0) discard;
	float a = mix(pow(1.0 - d, 1.6), smoothstep(1.0, 0.2, d), uSpark) * vA * uOpacity;
	gl_FragColor = vec4(uColor, a);
}`;

/** Each kind's look before params. */
const PRESETS: Record<string, Record<string, unknown>> = {
	steam: {
		count: 26,
		life: 2.4,
		rise: 0.22,
		spread: 0.008,
		drift: 0.03,
		size: [0.02, 0.07],
		color: '#f4f1ea',
		opacity: 0.32
	},
	smoke: {
		count: 30,
		life: 4,
		rise: 0.35,
		spread: 0.015,
		drift: 0.05,
		size: [0.03, 0.12],
		color: '#8a847c',
		opacity: 0.22
	},
	embers: {
		count: 18,
		life: 1.6,
		rise: 0.3,
		spread: 0.06,
		drift: 0.025,
		size: [0.009, 0.004],
		color: '#ffa040',
		opacity: 1
	}
};

/**
 * A particle stream at the anchor (`steam`, `smoke` or `embers`). Params: count, life (s), rise,
 * spread, drift, size [start, end], color, opacity, wind [x, y, z], burst [minGap, maxGap]
 * (occasional puffs instead of a stream), nudge (0: world units toward the camera before the depth test).
 */
export const particles = (a: AnchorInfo): AmbientEffect => {
	const p = { ...PRESETS[a.kind], ...a.params };
	const spark = a.kind === 'embers';
	const n = param(p, 'count', 24);
	const r = rng(a.seed);
	const seeds = new Float32Array(n * 4);
	for (let i = 0; i < n; i++) seeds.set([i / n + (r() * 0.5) / n, r(), r(), r()], i * 4);
	const g = new BufferGeometry();
	g.setAttribute('position', new BufferAttribute(new Float32Array(n * 3), 3));
	g.setAttribute('seed', new BufferAttribute(seeds, 4));
	const [s0, s1] = param<[number, number]>(p, 'size', [0.02, 0.06]);
	const burst = param<[number, number] | null>(p, 'burst', null);
	const wind = param<V3>(p, 'wind', [0, 0, 0]);
	const u = {
		uTime: AMBIENT.uTime,
		uPx: AMBIENT.uPx,
		uLife: { value: param(p, 'life', 2) },
		uRise: { value: param(p, 'rise', 0.2) },
		uSpread: { value: param(p, 'spread', 0.01) },
		uDrift: { value: param(p, 'drift', 0.03) },
		uSize0: { value: s0 },
		uSize1: { value: s1 },
		uBurst: { value: burst ? 1 : 0 },
		uBurstStart: { value: -1e6 },
		uSpark: { value: spark ? 1 : 0 },
		uWind: { value: new Vector3(...wind) },
		uNudge: { value: param(p, 'nudge', 0) },
		uColor: { value: srgb(param(p, 'color', '#ffffff')) },
		uOpacity: { value: param(p, 'opacity', 0.3) }
	};
	const m = effectMaterial({
		add: spark,
		uniforms: u,
		vertexShader: streamVertex,
		fragmentShader: softFragment
	});
	const points = new Points(g, m);
	points.frustumCulled = false;
	points.renderOrder = spark ? 5 : 6;
	const next = burst ? schedule(a.seed, burst[0], burst[1]) : null;
	return {
		object: points,
		kind: a.kind,
		follow: a.object,
		update: next
			? (t) => {
					u.uBurstStart.value = next(t.time).start;
				}
			: undefined,
		dispose: () => {
			g.dispose();
			m.dispose();
		}
	};
};

const burstVertex = /* glsl */ `
attribute float alpha;
attribute float size;
attribute vec3 tint;
varying float vA;
varying vec3 vTint;
${GLSL_POINT_PX}
void main() {
	vA = alpha;
	vTint = tint;
	vec4 mv = modelViewMatrix * vec4(position, 1.0);
	gl_Position = projectionMatrix * mv;
	gl_PointSize = pointPx(size, mv);
}`;

const burstFragment = /* glsl */ `
varying float vA;
varying vec3 vTint;
void main() {
	float d = length(gl_PointCoord - 0.5) * 2.0;
	if (d > 1.0 || vA <= 0.0) discard;
	gl_FragColor = vec4(vTint, pow(1.0 - d, 1.6) * vA);
}`;

/**
 * The one-off puff pool: `burst(at, opts)` throws a little cloud (breath, steam, dust) that drifts,
 * grows and fades. CPU-moved, so it only costs while a puff is in the air.
 */
export const buildBurstPool = (N = 240) => {
	const pos = new Float32Array(N * 3);
	const vel = new Float32Array(N * 3);
	const life = new Float32Array(N);
	const span = new Float32Array(N);
	const alpha = new Float32Array(N);
	const peak = new Float32Array(N);
	const size = new Float32Array(N);
	const grow = new Float32Array(N * 2);
	const tint = new Float32Array(N * 3);
	const g = new BufferGeometry();
	g.setAttribute('position', new BufferAttribute(pos, 3));
	g.setAttribute('alpha', new BufferAttribute(alpha, 1));
	g.setAttribute('size', new BufferAttribute(size, 1));
	g.setAttribute('tint', new BufferAttribute(tint, 3));
	const m = effectMaterial({
		uniforms: { uPx: AMBIENT.uPx },
		vertexShader: burstVertex,
		fragmentShader: burstFragment
	});
	const points = new Points(g, m);
	points.frustumCulled = false;
	points.renderOrder = 7;
	const r = rng(4242);
	let next = 0;
	let live = 0;
	const effect: AmbientEffect = {
		object: points,
		kind: 'custom',
		label: '',
		update: (t) => {
			if (live <= 0) return;
			live = 0;
			for (let i = 0; i < N; i++) {
				if (life[i] <= 0) continue;
				life[i] -= t.dt;
				const k = i * 3;
				for (const ax of [0, 1, 2]) {
					vel[k + ax] *= 1 - 1.8 * t.dt; // air drag
					pos[k + ax] += vel[k + ax] * t.dt;
				}
				const f = 1 - Math.max(0, life[i]) / span[i];
				size[i] = grow[i * 2] + (grow[i * 2 + 1] - grow[i * 2]) * f;
				alpha[i] = life[i] > 0 ? peak[i] * Math.min(1, f * 8) * (1 - f) : 0;
				if (life[i] > 0) live++;
			}
			for (const name of ['position', 'alpha', 'size']) g.attributes[name].needsUpdate = true;
		},
		dispose: () => {
			g.dispose();
			m.dispose();
		}
	};
	/** Throws a puff at a world point. */
	const burst = (at: Vector3, o: BurstOptions = {}): void => {
		const count = o.count ?? 10;
		const c = srgb(o.color ?? '#f4f6fa');
		const [v0, v1, v2] = o.velocity ?? [0, 0.08, 0];
		const spread = o.spread ?? 0.04;
		const [g0, g1] = o.size ?? [0.02, 0.07];
		for (let j = 0; j < count; j++) {
			const i = next;
			next = (next + 1) % N;
			const k = i * 3;
			pos.set([at.x + (r() - 0.5) * 0.01, at.y + (r() - 0.5) * 0.01, at.z + (r() - 0.5) * 0.01], k);
			vel.set(
				[v0 + (r() - 0.5) * spread * 2, v1 + (r() - 0.5) * spread, v2 + (r() - 0.5) * spread * 2],
				k
			);
			span[i] = life[i] = (o.life ?? 1.4) * (0.7 + r() * 0.6);
			peak[i] = (o.opacity ?? 0.35) * (0.7 + r() * 0.3);
			grow.set([g0 * (0.7 + r() * 0.6), g1 * (0.7 + r() * 0.6)], i * 2);
			tint.set([c.x, c.y, c.z], k);
			alpha[i] = 0;
		}
		g.attributes.tint.needsUpdate = true;
		live = Math.max(live, 1);
	};
	return { effect, burst };
};
