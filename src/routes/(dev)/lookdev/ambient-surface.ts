/**
 * SPIKE-002 round 5 (throwaway): surface effects for the ambient layer. Each draws a top-layer copy
 * of a tagged house mesh (same geometry, its live world matrix) with its own material:
 * - **stars:** deep space behind viewport glass: three layers of stars on planes behind the glass, so
 *   they shift with parallax as the camera orbits; they drift, twinkle, and now and then a shooting
 *   star crosses.
 * - **screen:** procedural content over the mesh's UVs: an oscilloscope trace sweeping, terminal text
 *   with a blinking cursor, a CRT flicker with rolling scanlines over the screen's own picture, or a
 *   slowly changing bar chart.
 * - **spin:** the mesh's picture turning (a tape reel), smoothly or in steps.
 */
import { type Material, Mesh, type MeshStandardMaterial, Vector3 } from 'three';
import {
	AMBIENT,
	type AmbientEffect,
	type AnchorInfo,
	effectMaterial,
	GLSL_NOISE,
	occludeLoose,
	param,
	schedule,
	srgb
} from './ambient-core.ts';

const surfaceVertex = /* glsl */ `
varying vec2 vUv;
varying vec3 vWorld;
varying vec3 vNormal;
void main() {
	vUv = uv;
	vec4 w = modelMatrix * vec4(position, 1.0);
	vWorld = w.xyz;
	vNormal = normalize(mat3(modelMatrix) * normal);
	// drawn on the house's surface: 2 mm toward the camera beats that surface, nothing in front of it
	vec4 mv = viewMatrix * w;
	mv.xyz += (projectionMatrix[2][3] == -1.0 ? normalize(-mv.xyz) : vec3(0.0, 0.0, 1.0)) * 0.002;
	gl_Position = projectionMatrix * mv;
}`;

const starFragment = /* glsl */ `
uniform float uTime;
uniform float uDensity;
uniform float uOpacity;
uniform vec2 uDrift;
uniform vec3 uBg;
uniform vec3 uCenter;
uniform float uRadius;
uniform float uShootAge;
uniform vec4 uShoot;
varying vec3 vWorld;
varying vec3 vNormal;
${GLSL_NOISE}
// the world point behind the glass at depth D, in the plane's 2D coordinates
vec2 behind(vec3 p, vec3 fwd, vec3 out_, vec3 t1, vec3 t2, float D) {
	float s = D / max(dot(fwd, out_), 0.2);
	vec3 q = p + fwd * s;
	return vec2(dot(q, t1), dot(q, t2));
}
float layer(vec2 c, float cell, float r, float seed) {
	vec2 g = c / cell;
	vec2 id = floor(g);
	vec2 f = fract(g);
	float h = h2(id + seed);
	if (h > uDensity) return 0.0;
	vec2 at = vec2(h2(id + seed + 3.1), h2(id + seed + 7.7)) * 0.8 + 0.1;
	float d = length(f - at) * cell;
	float tw = 0.65 + 0.35 * sin(uTime * (1.5 + h * 4.0) + h * 60.0);
	return exp(-(d * d) / (r * r)) * tw * (0.5 + h / uDensity * 0.8);
}
void main() {
	vec3 fwd = -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
	vec3 n = normalize(vNormal);
	vec3 out_ = dot(n, fwd) > 0.0 ? n : -n;
	vec3 t1 = normalize(abs(out_.y) > 0.9 ? cross(out_, vec3(1.0, 0.0, 0.0)) : cross(out_, vec3(0.0, 1.0, 0.0)));
	vec3 t2 = cross(out_, t1);
	vec2 drift = uDrift * uTime;
	vec3 col = uBg;
	vec2 c0 = behind(vWorld, fwd, out_, t1, t2, 0.6) + drift * 0.4;
	// a faint nebula
	col += vec3(0.10, 0.05, 0.16) * smoothstep(0.2, 1.0, n1(c0.x * 4.0 + n1(c0.y * 3.0) * 2.0)) * 0.6;
	// radii big enough to cover a pixel or two at the board's zoom
	float s = layer(c0, 0.06, 0.009, 1.0)
		+ layer(behind(vWorld, fwd, out_, t1, t2, 2.0) + drift * 0.7, 0.045, 0.007, 17.0) * 0.8
		+ layer(behind(vWorld, fwd, out_, t1, t2, 5.0) + drift, 0.035, 0.0055, 41.0) * 0.6;
	col += vec3(0.95, 0.97, 1.0) * s;
	// the occasional shooting star, across the nearest layer
	if (uShootAge < 0.9) {
		vec2 cc = behind(uCenter, fwd, out_, t1, t2, 0.6) + drift * 0.4;
		vec2 a = cc + uShoot.xy * uRadius;
		vec2 dir = normalize(uShoot.zw);
		vec2 head = a + dir * uShootAge * uRadius * 1.6;
		vec2 tail = head - dir * uRadius * 0.35;
		vec2 pa = c0 - tail;
		vec2 ba = head - tail;
		float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
		float d = length(pa - ba * h);
		float fade = smoothstep(0.9, 0.5, uShootAge) * smoothstep(0.0, 0.08, uShootAge);
		col += vec3(1.0, 0.95, 0.85) * exp(-(d * d) / (0.005 * 0.005)) * h * fade;
	}
	gl_FragColor = vec4(col, uOpacity);
}`;

/** The mesh drawn by a surface anchor (a tagged house mesh). */
const meshOf = (a: AnchorInfo): Mesh | null =>
	(a.object as Mesh).isMesh ? (a.object as Mesh) : null;

/**
 * Deep space behind viewport glass. Params: bg ('#05060f'), density (0.35: share of cells with a
 * star), drift ([0.004, 0.001] units/s), shoot ([8, 20] s between shooting stars; null = none),
 * opacity (1).
 */
export const stars = (a: AnchorInfo): AmbientEffect | null => {
	const src = meshOf(a);
	if (!src) return null;
	const p = a.params;
	const drift = param<[number, number]>(p, 'drift', [0.004, 0.001]);
	const shoot = param<[number, number] | null>(p, 'shoot', [8, 20]);
	src.geometry.computeBoundingSphere();
	const sphere = src.geometry.boundingSphere!;
	const u = {
		uTime: AMBIENT.uTime,
		uDensity: { value: param(p, 'density', 0.35) },
		uOpacity: { value: param(p, 'opacity', 1) },
		uDrift: { value: { x: drift[0], y: drift[1] } },
		uBg: { value: srgb(param(p, 'bg', '#05060f')) },
		uCenter: { value: new Vector3() },
		uRadius: { value: Math.max(0.05, Math.min(sphere.radius, 0.5)) },
		uShootAge: { value: 10 },
		uShoot: { value: [0, 0, 1, 0] as number[] }
	};
	const m = effectMaterial({
		transparent: param(p, 'opacity', 1) < 1,
		occlude: false,
		uniforms: u,
		vertexShader: surfaceVertex,
		fragmentShader: starFragment
	});
	occludeLoose(m);
	const mesh = new Mesh(src.geometry, m);
	mesh.frustumCulled = false;
	mesh.renderOrder = 2;
	const next = shoot ? schedule(a.seed, shoot[0], shoot[1], 3) : null;
	let last = -1;
	return {
		object: mesh,
		kind: 'stars',
		follow: src,
		update: (t) => {
			u.uCenter.value.copy(sphere.center).applyMatrix4(src.matrixWorld);
			if (!next) return;
			const ev = next(t.time);
			u.uShootAge.value = ev.age;
			if (ev.index !== last && ev.index >= 0) {
				last = ev.index;
				// a seeded start and direction per shooting star
				const h = (k: number) => {
					const x = Math.sin((ev.index + 1) * 12.9898 + k * 78.233 + a.seed * 1e-6) * 43758.5453;
					return x - Math.floor(x);
				};
				const ang = h(1) * Math.PI * 2;
				u.uShoot.value = [h(2) - 0.5, h(3) - 0.5, Math.cos(ang), Math.sin(ang)];
			}
		},
		dispose: () => m.dispose()
	};
};

const screenFragment = /* glsl */ `
uniform float uTime;
uniform float uRate;
uniform float uMode;
uniform float uOpacity;
uniform vec3 uInk;
uniform vec3 uBg;
uniform float uSeed;
uniform sampler2D uMap;
uniform float uHasMap;
varying vec2 vUv;
${GLSL_NOISE}
void main() {
	vec2 uv = vUv;
	float t = uTime * uRate;
	vec3 col = uBg;
	float scan = 0.9 + 0.1 * sin(uv.y * 240.0);
	if (uMode < 0.5) {
		// oscilloscope: a graticule, a beam sweeping left to right leaving a fading trace
		vec2 g = abs(fract(uv * vec2(8.0, 6.0)) - 0.5);
		col += uInk * 0.12 * step(0.46, max(g.x, g.y));
		float beam = fract(t * 0.5);
		float behindB = fract(beam - uv.x);
		float y = 0.5 + 0.28 * sin(uv.x * 18.0 + floor(t * 0.5) * 1.7) * (0.6 + 0.4 * sin(uv.x * 5.0 + uSeed));
		float d = abs(uv.y - y);
		float trace = smoothstep(0.025, 0.0, d) * exp(-behindB * 3.0);
		col += uInk * trace * 1.4 + vec3(0.8) * trace * smoothstep(0.02, 0.0, behindB);
	} else if (uMode < 1.5) {
		// terminal: lines of text that scroll up every so often, a blinking cursor at the end
		float rows = 9.0;
		float scroll = floor(t * 0.7);
		float row = floor((1.0 - uv.y) * rows);
		float line = row + scroll;
		float len = 0.25 + 0.65 * h1(line + uSeed);
		float lastRow = rows - 1.0;
		if (row == lastRow) len = fract(t * 0.7) * (0.3 + 0.5 * h1(scroll + 1.0 + uSeed));
		float x = (uv.x - 0.08) / 0.84;
		float inRow = fract((1.0 - uv.y) * rows);
		float glyph = step(0.25, inRow) * step(inRow, 0.75);
		float cellX = floor(x * 32.0);
		float on = step(0.0, x) * step(x, len) * step(0.25, h2(vec2(cellX, line + uSeed))) * step(fract(x * 32.0), 0.75);
		col += uInk * on * glyph * 0.9;
		float cursor = step(abs(x - len - 0.02), 0.015) * glyph * step(row, lastRow) * step(lastRow, row) * step(0.5, fract(uTime * 1.6));
		col += uInk * cursor;
	} else if (uMode < 2.5) {
		// CRT: the screen's own picture with a flicker and a rolling bright band
		if (uHasMap > 0.5) col = texture2D(uMap, uv).rgb;
		float roll = smoothstep(0.1, 0.0, abs(fract(uv.y - uTime * 0.12) - 0.5) - 0.4);
		col *= (0.92 + 0.08 * n1(uTime * 30.0)) * (1.0 + roll * 0.15);
	} else {
		// chart: bars that ease to new heights now and then
		float bars = 7.0;
		float i = floor(uv.x * bars);
		float k = floor(t * 0.25);
		float f = smoothstep(0.0, 1.0, fract(t * 0.25));
		float h = mix(h1(i + k * 13.0 + uSeed), h1(i + (k + 1.0) * 13.0 + uSeed), f) * 0.7 + 0.1;
		float inBar = step(0.15, fract(uv.x * bars)) * step(fract(uv.x * bars), 0.85);
		col += uInk * inBar * step(uv.y, h) * 0.8;
	}
	gl_FragColor = vec4(col * scan, uOpacity);
}`;

const SCREEN_MODES: Record<string, number> = { scope: 0, terminal: 1, flicker: 2, chart: 3 };

/**
 * Procedural content over a screen's UVs (0..1). Params: mode ('scope' | 'terminal' | 'flicker' |
 * 'chart'), ink ('#5dff8a'), bg ('#06140c'), rate (1), opacity (1).
 */
export const screen = (a: AnchorInfo): AmbientEffect | null => {
	const src = meshOf(a);
	if (!src) return null;
	const p = a.params;
	// a lit screen carries its picture in the emissive map (unifyMaterials gives map-less ones a white map)
	const sm = src.material as MeshStandardMaterial;
	const map = sm.emissiveMap ?? sm.map;
	const m = effectMaterial({
		transparent: param(p, 'opacity', 1) < 1,
		occlude: false,
		uniforms: {
			uTime: AMBIENT.uTime,
			uRate: { value: param(p, 'rate', 1) },
			uMode: { value: SCREEN_MODES[param(p, 'mode', 'scope')] ?? 0 },
			uOpacity: { value: param(p, 'opacity', 1) },
			uInk: { value: srgb(param(p, 'ink', '#5dff8a')) },
			uBg: { value: srgb(param(p, 'bg', '#06140c')) },
			uSeed: { value: (a.seed % 997) / 7 },
			uMap: { value: map },
			uHasMap: { value: map ? 1 : 0 }
		},
		vertexShader: surfaceVertex,
		fragmentShader: screenFragment
	});
	occludeLoose(m);
	const mesh = new Mesh(src.geometry, m);
	mesh.frustumCulled = false;
	mesh.renderOrder = 2;
	return { object: mesh, kind: 'screen', follow: src, dispose: () => m.dispose() };
};

/**
 * The mesh's picture turning, as a top-layer copy (a tape reel). Params: rate (rad/s, 2), step (rad
 * per step; 0 = smooth), center ([0.5, 0.5] in UV), brightness (1: the copy's colour factor, since
 * it is lit by the top layer's own lights).
 */
export const spin = (a: AnchorInfo): AmbientEffect | null => {
	const src = meshOf(a);
	const srcMat = src?.material as (MeshStandardMaterial & Material) | undefined;
	if (!src || !srcMat?.map) return null;
	const p = a.params;
	const mat = srcMat.clone();
	mat.onBeforeCompile = () => {};
	const map = srcMat.map.clone();
	const [cu, cv] = param<[number, number]>(p, 'center', [0.5, 0.5]);
	map.center.set(cu, cv);
	map.matrixAutoUpdate = true;
	mat.map = map;
	mat.color.multiplyScalar(param(p, 'brightness', 1));
	// the copy lies exactly on the reel, and a drive's smoked glass sits 1-2 cm in front of it (in depth,
	// depending on the view): a fixed slack just under that cut the reels in half as the camera moved
	occludeLoose(mat, 0.00006);
	const mesh = new Mesh(src.geometry, mat);
	mesh.frustumCulled = false;
	mesh.renderOrder = 2;
	const rate = param(p, 'rate', 2);
	const step = param(p, 'step', 0);
	return {
		object: mesh,
		kind: 'spin',
		follow: src,
		update: (t) => {
			const ang = t.time * rate;
			map.rotation = step > 0 ? Math.floor(ang / step) * step : ang;
		},
		dispose: () => {
			map.dispose();
			mat.dispose();
		}
	};
};
