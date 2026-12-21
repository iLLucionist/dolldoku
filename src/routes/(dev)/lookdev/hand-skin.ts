/**
 * SPIKE-002 (throwaway): the hand's skin and nail materials. Skin is a MeshPhysicalMaterial with
 * per-vertex colour (pinker palm, tips and knuckles), a warm sheen for a subsurface feel and a
 * procedural bump patched into the shader: palmar finger creases, knuckle wrinkles and palm lines,
 * drawn from rest-pose coordinates (`aRest`, mm) and per-finger joint distances (`aCrease`), faded
 * out when a millimetre gets smaller than a pixel so they never shimmer.
 */
import { DoubleSide, MeshPhysicalMaterial } from 'three';

const DECLS = /* glsl */ `
varying vec3 vRest;
varying vec4 vCrease;
float hGauss(float x, float w) { return exp(-(x * x) / (w * w)); }
float hSeg(vec2 p, vec2 a, vec2 b) {
	vec2 pa = p - a, ba = b - a;
	float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
	return length(pa - ba * h);
}
// height in mm (negative in creases): x = distance to the PIP (thumb IP), y = DIP, z = base crease,
// w = side (+1 palmar, -1 dorsal)
float creaseHeight() {
	float palmar = smoothstep(0.15, 0.6, vCrease.w);
	float dorsal = smoothstep(0.1, 0.55, -vCrease.w);
	float tp = vCrease.x, td = vCrease.y, tb = vCrease.z;
	float aa = 0.55 * clamp(1.8 - fwidth(vRest.y) * 1.6, 0.0, 1.0);
	float h = 0.0;
	h -= palmar * (0.5 * (hGauss(tp - 1.4, 0.8) + hGauss(tp + 1.4, 0.8)) + 0.45 * hGauss(td, 0.8) + 0.55 * hGauss(tb, 0.9));
	h -= dorsal * (0.22 * (hGauss(tp - 3.2, 1.0) + hGauss(tp, 1.0) + hGauss(tp + 3.2, 1.0)) + 0.16 * (hGauss(td - 1.6, 0.8) + hGauss(td + 1.6, 0.8)));
	// palm lines and wrist creases (palm vertices only carry tb = -99)
	float inPalm = palmar * step(tb, -90.0);
	vec2 q = vRest.xy;
	float life = abs(length(q - vec2(-44.0, -26.0)) - 37.0) + 40.0 * (1.0 - smoothstep(-66.0, -58.0, q.y) * (1.0 - smoothstep(-12.0, -2.0, q.y)));
	float head = hSeg(q, vec2(-31.0, -60.0), vec2(-4.0, -57.0));
	head = min(head, hSeg(q, vec2(-4.0, -57.0), vec2(22.0, -50.0)));
	float heart = hSeg(q, vec2(37.0, -69.0), vec2(10.0, -73.0));
	heart = min(heart, hSeg(q, vec2(10.0, -73.0), vec2(-13.0, -84.0)));
	float wrist = min(abs(q.y - 3.0), abs(q.y - 9.0)) + 30.0 * step(26.0, abs(q.x));
	h -= inPalm * (0.6 * hGauss(life, 0.8) + 0.5 * hGauss(head, 0.75) + 0.5 * hGauss(heart, 0.75) + 0.15 * hGauss(wrist, 0.9));
	return h * aa;
}
vec3 handBump(vec3 surfPos, vec3 surfNorm, vec2 dHdxy, float faceDir) {
	vec3 sx = dFdx(surfPos), sy = dFdy(surfPos);
	vec3 r1 = cross(sy, surfNorm), r2 = cross(surfNorm, sx);
	float det = dot(sx, r1) * faceDir;
	vec3 grad = sign(det) * (dHdxy.x * r1 + dHdxy.y * r2);
	return normalize(abs(det) * surfNorm - grad);
}
`;

/** The skin: warm, soft and slightly velvety, with the crease bump patched in. */
export const skinMaterial = (): MeshPhysicalMaterial => {
	const mat = new MeshPhysicalMaterial({
		vertexColors: true,
		roughness: 0.55,
		specularIntensity: 0.45,
		sheen: 0.45,
		sheenRoughness: 0.5,
		sheenColor: '#ff9070',
		clearcoat: 0.06,
		clearcoatRoughness: 0.45,
		side: DoubleSide // folds (the thumb web) show skin, not a hole
	});
	mat.onBeforeCompile = (shader) => {
		shader.vertexShader = shader.vertexShader
			.replace(
				'#include <common>',
				'#include <common>\nattribute vec3 aRest;\nattribute vec4 aCrease;\nvarying vec3 vRest;\nvarying vec4 vCrease;'
			)
			.replace(
				'#include <begin_vertex>',
				'#include <begin_vertex>\nvRest = aRest;\nvCrease = aCrease;'
			);
		shader.fragmentShader = shader.fragmentShader
			.replace('#include <common>', `#include <common>\n${DECLS}`)
			.replace(
				'#include <color_fragment>',
				'#include <color_fragment>\nfloat hCrease = creaseHeight();\ndiffuseColor.rgb *= mix(vec3(1.0), vec3(0.86, 0.74, 0.72), clamp(-hCrease * 1.6, 0.0, 1.0));'
			)
			.replace(
				'#include <normal_fragment_maps>',
				`#include <normal_fragment_maps>
				{
					float mmToView = length(dFdx(vViewPosition)) / max(length(dFdx(vRest)), 1e-5);
					vec2 dH = vec2(dFdx(hCrease), dFdy(hCrease)) * mmToView;
					normal = handBump(-vViewPosition, normal, dH, faceDirection);
				}`
			);
	};
	mat.customProgramCacheKey = () => 'dolldoku-hand-skin';
	return mat;
};

/** The nails: pinker and glossier than the skin, coloured per vertex (lunula, free edge). */
export const nailMaterial = (): MeshPhysicalMaterial =>
	new MeshPhysicalMaterial({
		vertexColors: true,
		roughness: 0.3,
		clearcoat: 0.6,
		clearcoatRoughness: 0.25,
		sheen: 0.2,
		sheenColor: '#ffb0a0'
	});
