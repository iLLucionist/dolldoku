/**
 * SPIKE-002 (throwaway), round 5: per-pixel light culling for three's lit materials. three shades
 * every light on every pixel, even where the result is exactly zero. This patches the light loop:
 * - a point light out of range (its `distance` cut-off makes it exactly zero) skips the BRDF;
 * - on standard/physical materials without normal or bump maps, a point or directional light
 *   behind the surface skips it too (diffuse, specular, clearcoat and sheen all scale with N·L).
 * The picture is identical; the GPU takes the branch for whole tiles at once (lamps light whole
 * rooms, walls face away from the key light), so lamps only cost where they reach.
 * Call `cullLights()` once, before the first shader compiles.
 */
import { ShaderChunk } from 'three';

const CALL = 'RE_Direct( directLight,';
const MARK = '// round 5: light culling';
/** N·L > 0, where the shading normal is the geometric one (no normal, bump or clearcoat normal map). */
const FACES = `${MARK}
#if defined( STANDARD ) && !defined( USE_NORMALMAP ) && !defined( USE_BUMPMAP ) && !defined( USE_CLEARCOAT_NORMALMAP ) && !defined( USE_ANISOTROPY )
	#define LIGHT_FACES( l ) ( dot( geometryNormal, l.direction ) > 0.0 )
#else
	#define LIGHT_FACES( l ) true
#endif
`;

/** Wraps the first RE_Direct call in the loop that starts with `head` in a condition. */
const guard = (src: string, head: string, cond: string): string | null => {
	const from = src.indexOf(head);
	const to = src.indexOf('#pragma unroll_loop_end', from);
	if (from < 0 || to < 0 || !src.slice(from, to).includes(CALL)) return null;
	const loop = src.slice(from, to).replace(CALL, `if ( ${cond} ) ${CALL}`);
	return src.slice(0, from) + loop + src.slice(to);
};

/** Patches `lights_fragment_begin`; returns false if three's chunk changed shape (then nothing changes). */
export const cullLights = (): boolean => {
	const src = ShaderChunk.lights_fragment_begin;
	if (src.includes(MARK)) return true;
	// (getPointLightInfo sets visible = false where the distance attenuation is exactly zero)
	const points = guard(
		src,
		'#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )',
		'directLight.visible && LIGHT_FACES( directLight )'
	);
	const dirs =
		points &&
		guard(
			points,
			'#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )',
			'LIGHT_FACES( directLight )'
		);
	if (!dirs) return false;
	ShaderChunk.lights_fragment_begin = FACES + dirs;
	return true;
};
