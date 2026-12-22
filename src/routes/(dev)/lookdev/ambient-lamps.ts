/**
 * SPIKE-002 round 5 (throwaway): lights for the ambient layer.
 * - **lamps:** indicator dots and bulbs as glowing point sprites, in a grid on a panel or at given
 *   points (a tree's bulbs). A pattern runs them on the GPU: a binary counter, a chaser, random-ish
 *   blinking, slow out-of-step breathing, twinkling, or a status blink.
 * - **arc:** an occasional Tesla arc between two points: a jagged ribbon re-struck a few times during
 *   a short seeded event, CPU-built only while it shows.
 */
import { BufferAttribute, BufferGeometry, Matrix4, Mesh, Points, Vector3 } from 'three';
import { rng } from './dolls.ts';
import {
	AMBIENT,
	type AmbientEffect,
	type AnchorInfo,
	effectMaterial,
	GLSL_NOISE,
	GLSL_NUDGE,
	GLSL_POINT_PX,
	param,
	schedule,
	srgb,
	type V3
} from './ambient-core.ts';

const lampVertex = /* glsl */ `
attribute vec3 tint;
attribute vec2 slot;
uniform float uTime;
uniform float uRate;
uniform float uPattern;
uniform float uCount;
uniform float uOff;
uniform float uDuty;
uniform float uSize;
varying vec3 vTint;
varying float vB;
${GLSL_NOISE}
${GLSL_POINT_PX}
${GLSL_NUDGE}
void main() {
	float i = slot.x;
	float ph = slot.y;
	float t = uTime * uRate;
	float b;
	if (uPattern < 0.5) b = mod(floor(floor(t) / pow(2.0, i)), 2.0); // binary counter
	else if (uPattern < 1.5) { // chaser with a short tail
		float d = mod(floor(mod(t, uCount)) - i + uCount, uCount);
		b = d < 0.5 ? 1.0 : (d < 3.5 ? pow(0.35, d) : 0.0);
	} else if (uPattern < 2.5) // random-ish: each lamp keeps its own pace
		b = step(0.5, h2(vec2(i, floor(t * (0.5 + h1(i + 3.0)) + h1(i) * 9.0))));
	else if (uPattern < 3.5) // slow breath, out of step
		b = 0.5 + 0.5 * sin(t * 6.2832 * (0.75 + 0.5 * h1(i + 1.0)) + ph * 6.2832);
	else if (uPattern < 4.5) // twinkle
		b = clamp(0.72 + 0.28 * n1(t * 3.0 + ph * 40.0) + 0.2 * n1(t * 11.0 + ph * 9.0), 0.0, 1.0);
	else b = step(fract(t + ph), uDuty); // status blink
	vB = mix(uOff, 1.0, b);
	vTint = tint;
	vec4 mv = modelViewMatrix * vec4(position, 1.0);
	gl_Position = projectionMatrix * vec4(nudge(mv.xyz), 1.0);
	gl_PointSize = pointPx(uSize, mv) * (0.75 + 0.25 * vB);
}`;

const lampFragment = /* glsl */ `
uniform float uOpacity;
uniform float uNight;
uniform float uDay;
varying vec3 vTint;
varying float vB;
void main() {
	float d = length(gl_PointCoord - 0.5) * 2.0;
	if (d > 1.0 || vB <= 0.0) discard;
	float core = smoothstep(0.42, 0.2, d);
	float halo = pow(1.0 - d, 2.2) * 0.65;
	vec3 col = mix(vTint, vec3(1.0, 0.98, 0.92), core * 0.55 * vB);
	float a = (core + halo) * vB * uOpacity * mix(uDay, 1.0, uNight);
	gl_FragColor = vec4(col, a);
}`;

const PATTERNS: Record<string, number> = {
	counter: 0,
	chaser: 1,
	random: 2,
	breathe: 3,
	twinkle: 4,
	status: 5
};

/**
 * Indicator dots or bulbs. Params: points ([[x, y, z], …]) or grid ([cols, rows, dx, dy], in the
 * anchor's XY plane facing +z, centred), colors (['#ffb040'], cycled), pattern ('random'), rate
 * (steps/s, 2), size (0.012), off (brightness when off, 0.12), duty (0.5, status), opacity (1),
 * day (0.8: strength by day), nudge (0.004).
 */
export const lamps = (a: AnchorInfo): AmbientEffect => {
	const p = a.params;
	const grid = param<[number, number, number, number] | null>(p, 'grid', null);
	let points = param<V3[]>(p, 'points', []);
	if (grid) {
		const [c, rows, dx, dy] = grid;
		points = [];
		for (let y = 0; y < rows; y++)
			for (let x = 0; x < c; x++)
				points.push([(x - (c - 1) / 2) * dx, ((rows - 1) / 2 - y) * dy, 0]);
	}
	if (!points.length) points = [[0, 0, 0]];
	const colors = param(p, 'colors', ['#ffb040']).map(srgb);
	const n = points.length;
	const r = rng(a.seed);
	const pos = new Float32Array(n * 3);
	const tint = new Float32Array(n * 3);
	const slot = new Float32Array(n * 2);
	for (let i = 0; i < n; i++) {
		pos.set(points[i], i * 3);
		const c = colors[i % colors.length];
		tint.set([c.x, c.y, c.z], i * 3);
		slot.set([i, r()], i * 2);
	}
	const g = new BufferGeometry();
	g.setAttribute('position', new BufferAttribute(pos, 3));
	g.setAttribute('tint', new BufferAttribute(tint, 3));
	g.setAttribute('slot', new BufferAttribute(slot, 2));
	const m = effectMaterial({
		add: true,
		uniforms: {
			uTime: AMBIENT.uTime,
			uPx: AMBIENT.uPx,
			uNight: AMBIENT.uNight,
			uRate: { value: param(p, 'rate', 2) },
			uPattern: { value: PATTERNS[param(p, 'pattern', 'random')] ?? 2 },
			uCount: { value: n },
			uOff: { value: param(p, 'off', 0.12) },
			uDuty: { value: param(p, 'duty', 0.5) },
			uSize: { value: param(p, 'size', 0.012) },
			uOpacity: { value: param(p, 'opacity', 1) },
			uDay: { value: param(p, 'day', 0.8) },
			uNudge: { value: param(p, 'nudge', 0.004) }
		},
		vertexShader: lampVertex,
		fragmentShader: lampFragment
	});
	const pts = new Points(g, m);
	pts.frustumCulled = false;
	pts.renderOrder = 4;
	return {
		object: pts,
		kind: 'lamps',
		follow: a.object,
		dispose: () => {
			g.dispose();
			m.dispose();
		}
	};
};

const arcVertex = /* glsl */ `
attribute float across;
varying float vAcross;
${GLSL_NUDGE}
void main() {
	vAcross = across;
	vec4 mv = modelViewMatrix * vec4(position, 1.0);
	gl_Position = projectionMatrix * vec4(nudge(mv.xyz), 1.0);
}`;

const arcFragment = /* glsl */ `
uniform vec3 uColor;
uniform float uFade;
varying float vAcross;
void main() {
	float d = abs(vAcross);
	float core = smoothstep(0.28, 0.0, d);
	float halo = pow(1.0 - d, 2.0) * 0.6;
	gl_FragColor = vec4(mix(uColor, vec3(1.0), core * 0.8), (core + halo) * uFade);
}`;

/**
 * An occasional Tesla arc from the anchor to `to` (local). Params: to ([0, 0.2, 0]), color
 * ('#9fd8ff'), gap ([6, 14] s between arcs), length (0.35 s), width (0.012), jag (0.03), nudge (0.01).
 */
export const arc = (a: AnchorInfo): AmbientEffect => {
	const p = a.params;
	const SEG = 14;
	const to = new Vector3(...param<V3>(p, 'to', [0, 0.2, 0]));
	const width = param(p, 'width', 0.012);
	const jag = param(p, 'jag', 0.03);
	const length = param(p, 'length', 0.35);
	const [g0, g1] = param<[number, number]>(p, 'gap', [6, 14]);
	const next = schedule(a.seed, g0, g1, 2);
	const r = rng(a.seed ^ 0x5bd1e995);
	const pos = new Float32Array((SEG + 1) * 2 * 3);
	const across = new Float32Array((SEG + 1) * 2);
	for (let i = 0; i <= SEG; i++) across.set([-1, 1], i * 2);
	const index: number[] = [];
	for (let i = 0; i < SEG; i++) {
		const k = i * 2;
		index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
	}
	const g = new BufferGeometry();
	g.setAttribute('position', new BufferAttribute(pos, 3));
	g.setAttribute('across', new BufferAttribute(across, 1));
	g.setIndex(index);
	const u = {
		uColor: { value: srgb(param(p, 'color', '#9fd8ff')) },
		uFade: { value: 0 },
		uNudge: { value: param(p, 'nudge', 0.01) }
	};
	const m = effectMaterial({
		add: true,
		uniforms: u,
		vertexShader: arcVertex,
		fragmentShader: arcFragment
	});
	const mesh = new Mesh(g, m);
	mesh.frustumCulled = false;
	mesh.renderOrder = 5;
	const line: Vector3[] = Array.from({ length: SEG + 1 }, () => new Vector3());
	const view = new Vector3();
	const side = new Vector3();
	const seg = new Vector3();
	const inv = new Matrix4();
	let struck = -1;
	return {
		object: mesh,
		kind: 'arc',
		follow: a.object,
		update: (t) => {
			const ev = next(t.time);
			const on = ev.age < length;
			mesh.visible = on;
			if (!on) return;
			u.uFade.value = 1 - (ev.age / length) ** 2;
			// re-strike the bolt every 60 ms
			const strike = Math.floor(ev.age / 0.06) + ev.index * 100;
			if (strike === struck) return;
			struck = strike;
			for (let i = 0; i <= SEG; i++) {
				const f = i / SEG;
				const amp = Math.sin(f * Math.PI) * jag;
				line[i]
					.copy(to)
					.multiplyScalar(f)
					.add(view.set((r() - 0.5) * 2 * amp, (r() - 0.5) * 2 * amp, (r() - 0.5) * 2 * amp));
			}
			// a ribbon facing the camera (its direction brought into the anchor's space)
			inv.copy(a.object.matrixWorld).invert();
			t.cam.getWorldDirection(view).transformDirection(inv);
			for (let i = 0; i <= SEG; i++) {
				seg.subVectors(line[Math.min(SEG, i + 1)], line[Math.max(0, i - 1)]);
				side.crossVectors(seg, view).normalize().multiplyScalar(width);
				pos.set([line[i].x - side.x, line[i].y - side.y, line[i].z - side.z], i * 6);
				pos.set([line[i].x + side.x, line[i].y + side.y, line[i].z + side.z], i * 6 + 3);
			}
			g.attributes.position.needsUpdate = true;
		},
		dispose: () => {
			g.dispose();
			m.dispose();
		}
	};
};
