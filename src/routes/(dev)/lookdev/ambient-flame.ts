/**
 * SPIKE-002 round 5 (throwaway): fire for the ambient layer.
 * - **flame:** tongues of fire licking up: instanced quads that stand along world up (foreshortened
 *   honestly, so from straight above a flame is a short blob), shaped and swayed by noise in the
 *   shader. Additive, so the cached house's baked glow shows through.
 * - **glow:** a fake moving light: an additive soft decal (an ellipse on the floor, or on a wall) whose
 *   strength flickers like firelight, breathes or pulses. Real lamps never change (that would redraw
 *   the house), so this is how light seems to move.
 * Both animate on the GPU from the shared time uniform.
 */
import {
	type BufferAttribute,
	InstancedBufferAttribute,
	InstancedBufferGeometry,
	Mesh,
	PlaneGeometry
} from 'three';
import { rng } from './dolls.ts';
import {
	AMBIENT,
	type AmbientEffect,
	type AnchorInfo,
	effectMaterial,
	GLSL_NOISE,
	GLSL_NUDGE,
	param,
	srgb
} from './ambient-core.ts';

const flameVertex = /* glsl */ `
attribute vec3 iOffset;
attribute vec3 iSize;
varying vec2 vUv;
varying float vSeed;
${GLSL_NUDGE}
void main() {
	vUv = position.xy;
	vSeed = iSize.z;
	vec4 c = modelViewMatrix * vec4(iOffset, 1.0);
	// world up in view space: the flame stands along it; from above it shortens, but never to nothing
	vec3 up = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
	float L = length(up.xy);
	vec2 u = L > 1e-3 ? up.xy / L : vec2(0.0, 1.0);
	vec3 right = vec3(u.y, -u.x, 0.0);
	vec3 p = c.xyz + right * position.x * iSize.x + up * position.y * iSize.y;
	p.xy += u * position.y * iSize.y * max(0.0, 0.8 - L); // a miniature flame still reads tall from above
	gl_Position = projectionMatrix * vec4(nudge(p), 1.0);
}`;

const flameFragment = /* glsl */ `
uniform float uTime;
uniform float uSpeed;
uniform float uOpacity;
uniform vec3 uCore;
uniform vec3 uMid;
uniform vec3 uTip;
varying vec2 vUv;
varying float vSeed;
${GLSL_NOISE}
void main() {
	float t = uTime * uSpeed * (0.85 + vSeed * 0.4) + vSeed * 37.0;
	float y = vUv.y;
	// the tip flickers up and down, the body sways more toward the top
	float hgt = 0.78 + 0.22 * n1(t * 6.3);
	float yy = y / hgt;
	float sway = (n1(t * 3.1 + y * 3.5) * 0.16 + n1(t * 7.7 + y * 9.0) * 0.05) * yy * yy;
	float x = vUv.x - sway;
	float w = 0.62 * sqrt(max(0.0, yy)) * pow(max(0.0, 1.0 - yy), 0.75) + 0.001;
	float d = abs(x) / w;
	float body = smoothstep(1.0, 0.45, d) * step(yy, 1.0);
	float halo = exp(-d * 1.6) * smoothstep(1.25, 0.15, yy) * 0.35;
	vec3 col = mix(uCore, uMid, smoothstep(0.08, 0.45, yy));
	col = mix(col, uTip, smoothstep(0.45, 1.0, yy));
	float core = smoothstep(0.7, 0.0, d) * smoothstep(0.55, 0.0, yy);
	col = mix(col, vec3(1.0, 0.96, 0.82), core * 0.35);
	float a = clamp(max(body, halo), 0.0, 1.0) * uOpacity;
	if (a < 0.003) discard;
	gl_FragColor = vec4(col, a);
}`;

/** One unit quad: x −0.5..0.5, y 0..1 (the flame's base at y 0). */
const flameQuad = (): InstancedBufferGeometry => {
	const base = new PlaneGeometry(1, 1);
	base.translate(0, 0.5, 0);
	const g = new InstancedBufferGeometry();
	g.index = base.index;
	g.setAttribute('position', base.attributes.position as BufferAttribute);
	return g;
};

/**
 * Tongues of fire at the anchor. Params: tongues (1), width (0.02), height (0.05), spread (0, the
 * x extent of the tongues' bases), depth (0), colors ([core, mid, tip]), opacity (1), speed (1),
 * nudge (0: world units toward the camera before the depth test, for a flame inside a glass).
 */
export const flame = (a: AnchorInfo): AmbientEffect => {
	const p = a.params;
	const n = param(p, 'tongues', 1);
	const w = param(p, 'width', 0.02);
	const h = param(p, 'height', 0.05);
	const spread = param(p, 'spread', 0);
	const depth = param(p, 'depth', 0);
	const [core, mid, tip] = param(p, 'colors', ['#fff3c0', '#ffb040', '#ff5a10']);
	const r = rng(a.seed);
	const offsets = new Float32Array(n * 3);
	const sizes = new Float32Array(n * 3);
	for (let i = 0; i < n; i++) {
		// the middle tongues stand tallest
		const u = n === 1 ? 0 : i / (n - 1) - 0.5;
		const tall = (1 - Math.abs(u) * 0.7) * (0.65 + r() * 0.5);
		offsets.set([u * spread + (r() - 0.5) * spread * 0.15, 0, (r() - 0.5) * depth], i * 3);
		sizes.set([w * (0.8 + r() * 0.5), h * tall, r()], i * 3);
	}
	const g = flameQuad();
	g.setAttribute('iOffset', new InstancedBufferAttribute(offsets, 3));
	g.setAttribute('iSize', new InstancedBufferAttribute(sizes, 3));
	g.instanceCount = n;
	const m = effectMaterial({
		add: true,
		uniforms: {
			uTime: AMBIENT.uTime,
			uSpeed: { value: param(p, 'speed', 1) },
			uOpacity: { value: param(p, 'opacity', 1) },
			uNudge: { value: param(p, 'nudge', 0) },
			uCore: { value: srgb(core) },
			uMid: { value: srgb(mid) },
			uTip: { value: srgb(tip) }
		},
		vertexShader: flameVertex,
		fragmentShader: flameFragment
	});
	const mesh = new Mesh(g, m);
	mesh.frustumCulled = false;
	mesh.renderOrder = 4;
	return {
		object: mesh,
		kind: 'flame',
		follow: a.object,
		dispose: () => {
			g.dispose();
			m.dispose();
		}
	};
};

const glowVertex = /* glsl */ `
varying vec2 vUv;
void main() {
	vUv = uv * 2.0 - 1.0;
	vec4 mv = modelViewMatrix * vec4(position, 1.0);
	// lies on a surface: 4 mm toward the camera wins the depth test against it
	gl_Position = projectionMatrix * vec4(mv.xyz + (projectionMatrix[2][3] == -1.0 ? normalize(-mv.xyz) : vec3(0.0, 0.0, 1.0)) * 0.004, 1.0);
}`;

const glowFragment = /* glsl */ `
uniform float uTime;
uniform float uNight;
uniform float uSpeed;
uniform float uStrength;
uniform float uDay;
uniform float uMode;
uniform float uSeed;
uniform vec3 uColor;
varying vec2 vUv;
${GLSL_NOISE}
void main() {
	float r = length(vUv);
	if (r > 1.0) discard;
	float t = uTime * uSpeed + uSeed * 50.0;
	float k;
	if (uMode < 0.5) k = 0.75 + 0.17 * n1(t * 7.0) + 0.08 * n1(t * 19.0); // firelight
	else if (uMode < 1.5) k = 0.6 + 0.4 * sin(t * 1.3); // slow breath
	else k = pow(0.5 + 0.5 * sin(t * 3.1), 3.0); // pulse
	float fall = pow(1.0 - r, 1.8);
	float a = fall * k * uStrength * mix(uDay, 1.0, uNight);
	gl_FragColor = vec4(uColor, a);
}`;

const MODES: Record<string, number> = { flicker: 0, breathe: 1, pulse: 2 };

/**
 * A fake moving light: an additive soft ellipse on the floor (the anchor's XZ plane) or a wall
 * (`wall`: its XY plane, facing +z). Params: radius (0.3, or [rx, rz]), color ('#ff9a40'), strength
 * (0.35), mode ('flicker' | 'breathe' | 'pulse'), speed (1), day (0.5: strength factor by day),
 * lift (0.004: off the surface).
 */
export const glow = (a: AnchorInfo): AmbientEffect => {
	const p = a.params;
	const rad = param<number | [number, number]>(p, 'radius', 0.3);
	const [rx, rz] = typeof rad === 'number' ? [rad, rad] : rad;
	const wall = param(p, 'wall', false);
	const lift = param(p, 'lift', 0.004);
	const g = new PlaneGeometry(rx * 2, rz * 2);
	if (!wall) g.rotateX(-Math.PI / 2);
	g.translate(0, wall ? 0 : lift, wall ? lift : 0);
	const m = effectMaterial({
		add: true,
		uniforms: {
			uTime: AMBIENT.uTime,
			uNight: AMBIENT.uNight,
			uSpeed: { value: param(p, 'speed', 1) },
			uStrength: { value: param(p, 'strength', 0.35) },
			uDay: { value: param(p, 'day', 0.5) },
			uMode: { value: MODES[param(p, 'mode', 'flicker')] ?? 0 },
			uSeed: { value: (a.seed % 1000) / 1000 },
			uColor: { value: srgb(param(p, 'color', '#ff9a40')) }
		},
		vertexShader: glowVertex,
		fragmentShader: glowFragment
	});
	const mesh = new Mesh(g, m);
	mesh.frustumCulled = false;
	mesh.renderOrder = 3;
	return {
		object: mesh,
		kind: 'glow',
		follow: a.object,
		dispose: () => {
			g.dispose();
			m.dispose();
		}
	};
};
