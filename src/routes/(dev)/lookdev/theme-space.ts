/**
 * SPIKE-002 round 4 (throwaway): the space-station theme (`?theme=space`). A toy-maker's model kit
 * of a station, not sleek CG: the same dollhouse on a table (now a cutting mat on a dark workbench),
 * the same photographed-miniature light and the same lacquered turned figures, dressed as crew.
 * House: `theme-space-house.ts` (textures in `theme-space-tex.ts`); crew: `theme-space-crew.ts`.
 *
 * Moods: cozy is the day shift (clean, cool-white panel light, a soft warm practical glow);
 * gaslight is the night shift (dim cold starlight from the portholes, the bulkhead lamps turned
 * down to a red-amber night cycle, screens and grow lights carrying the room, stronger bloom).
 */
import { crew } from './theme-space-crew.ts';
import { spaceHouse } from './theme-space-house.ts';
import type { LookTheme, Vibe } from './themes.ts';
import type { Mood } from './vibe.svelte.ts';

/** Nudges a mood's knobs for the station: cool panel light by day, a red night cycle by night. */
const mood = (m: Mood, v: Vibe): void => {
	if (m === 'cozy') {
		Object.assign(v.key, { intensity: 2.6, elevation: 46, color: '#eef2ff', softness: 4 });
		Object.assign(v.fill, { intensity: 0.32, sky: '#d4e2ff', ground: '#3a4048' });
		v.env.intensity = 0.45;
		Object.assign(v.rim, { intensity: 0.55, color: '#c4dcff' });
		Object.assign(v.lamp, { intensity: 1.5, color: '#ffe6c4' });
		Object.assign(v.bloom, { intensity: 0.5, threshold: 0.86 });
		Object.assign(v.grade, { saturation: 0.08, contrast: 0.1, vignette: 0.4 });
		Object.assign(v.film, {
			floor: '#181c24',
			shadows: '#4a6a9a',
			highlights: '#ffe8cc',
			split: 0.1
		});
		v.background = '#0c0f15';
		return;
	}
	Object.assign(v.key, { intensity: 0.5, azimuth: -60, elevation: 30, color: '#8aa4ff' });
	Object.assign(v.fill, { intensity: 0.13, sky: '#2c2c4c', ground: '#1a0e0e' });
	v.env.intensity = 0.15;
	Object.assign(v.rim, { intensity: 0.65, color: '#8098ff' });
	// uncoloured lamps (the bulkheads) take this: the night cycle's red-amber
	Object.assign(v.lamp, { intensity: 4.2, color: '#ff6a40' });
	Object.assign(v.focus, { intensity: 2.4, color: '#ffa070' });
	Object.assign(v.bloom, { intensity: 0.9, threshold: 0.72 });
	Object.assign(v.grade, { saturation: 0.0, contrast: 0.12, vignette: 0.6 });
	Object.assign(v.film, {
		floor: '#120c16',
		shadows: '#34508f',
		highlights: '#ff9a70',
		split: 0.22
	});
	v.background = '#05060c';
};

export const space: LookTheme = {
	id: 'space',
	name: 'Space station',
	house: spaceHouse,
	cast: crew,
	people: {
		ashby: { name: 'Commander Ashby', role: 'station commander' },
		wren: { name: 'Envoy Wren', role: 'the envoy' },
		pell: { name: 'Mr Pell', role: 'the steward' },
		hartley: { name: 'Cadet Hartley', role: 'engineer cadet' },
		finch: { name: 'Dr Finch', role: 'station medic' },
		bramble: { name: 'Mrs Bramble', role: 'the galley cook' }
	},
	mood
};
