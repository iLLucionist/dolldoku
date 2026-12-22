/**
 * SPIKE-002 round 4 (throwaway): a film grade for the "photographed miniature" look, as one
 * postprocessing effect after tone mapping. Lifts the blacks toward a tinted floor (film never
 * crushes to pure black), and split-tones: shadows lean one way (cool, for moonlight and depth),
 * highlights the other (warm, for lamplight), without changing luminance.
 */
import { Effect } from 'postprocessing';
import { Color, Uniform, Vector3 } from 'three';

const fragment = /* glsl */ `
uniform float lift;
uniform vec3 floorTint;
uniform vec3 shadowTint;
uniform vec3 highlightTint;
uniform float split;

const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
	vec3 c = inputColor.rgb;
	float l = dot(c, LUMA);
	// hue-only shifts: a tint minus its own luminance
	vec3 sh = shadowTint - dot(shadowTint, LUMA);
	vec3 hi = highlightTint - dot(highlightTint, LUMA);
	c += sh * split * (1.0 - smoothstep(0.0, 0.5, l));
	c += hi * split * smoothstep(0.45, 1.0, l);
	// lifted, tinted blacks
	c = c * (1.0 - lift) + floorTint * lift;
	outputColor = vec4(max(c, 0.0), inputColor.a);
}
`;

/** Lift and split-tone grade; set its fields from the knobs. */
export class FilmGrade extends Effect {
	constructor() {
		super('FilmGrade', fragment, {
			uniforms: new Map<string, Uniform>([
				['lift', new Uniform(0.03)],
				['floorTint', new Uniform(new Vector3(0.1, 0.08, 0.12))],
				['shadowTint', new Uniform(new Vector3(0.3, 0.45, 0.6))],
				['highlightTint', new Uniform(new Vector3(0.65, 0.5, 0.3))],
				['split', new Uniform(0.15)]
			])
		});
	}

	/** Copies a knob set into the uniforms. */
	set(k: {
		lift: number;
		floor: string;
		shadows: string;
		highlights: string;
		split: number;
	}): void {
		const u = this.uniforms;
		const v = (hex: string): Vector3 => {
			const c = new Color(hex); // three converts sRGB hex to linear itself
			return new Vector3(c.r, c.g, c.b);
		};
		u.get('lift')!.value = k.lift;
		u.get('floorTint')!.value = v(k.floor);
		u.get('shadowTint')!.value = v(k.shadows);
		u.get('highlightTint')!.value = v(k.highlights);
		u.get('split')!.value = k.split;
	}
}
