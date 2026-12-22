/**
 * SPIKE-002 round 4 (throwaway): the aether-station theme (`?theme=space`): a Victorian ether-ship
 * in orbit, the future as 1890 imagined it (Verne, Wells): mahogany, brass, copper and riveted
 * iron, green glass lamps, amber valves, a glowing aether engine, portholes onto a starfield with
 * a ringed planet. The same dollhouse on a brass-and-walnut instrument tray on midnight velvet,
 * the same photographed-miniature light, the same lacquered turned figures, dressed as the crew.
 * House: `theme-space-house.ts` (pieces in `theme-space-kit.ts`, textures in `theme-space-tex.ts`);
 * crew: `theme-space-crew.ts`.
 *
 * Moods: cozy is the day watch (warm brass lamplight, cool starlight from the porthole walls, a
 * deep-space blue behind); gaslight is the night watch (dim blue starlight, the lamps turned down
 * to amber, the valves, the aether engine and the green shades carrying the rooms, strong bloom).
 */
import { crew } from './theme-space-crew.ts';
import { spaceHouse } from './theme-space-house.ts';
import type { LookTheme, Vibe } from './themes.ts';
import type { Mood } from './vibe.svelte.ts';

/** Nudges a mood's knobs for the aether-ship: brass lamplight and starlight by day, amber and aether glow by night. */
const mood = (m: Mood, v: Vibe): void => {
	if (m === 'cozy') {
		Object.assign(v.key, { intensity: 2.5, elevation: 44, color: '#ffe0b8', softness: 4 });
		Object.assign(v.fill, { intensity: 0.3, sky: '#c8d4f2', ground: '#5a3a22' });
		v.env.intensity = 0.5;
		// starlight through the portholes on the -x, -z walls
		Object.assign(v.rim, { intensity: 0.8, color: '#a8c0ff' });
		Object.assign(v.lamp, { intensity: 1.8, color: '#ffc070' });
		v.focus.intensity = 0;
		Object.assign(v.bloom, { intensity: 0.55, threshold: 0.85 });
		Object.assign(v.grade, { saturation: 0.12, contrast: 0.1, vignette: 0.42 });
		Object.assign(v.film, {
			floor: '#1a1422',
			shadows: '#4a5a9a',
			highlights: '#ffd09a',
			split: 0.14
		});
		v.background = '#0a0c1c';
		return;
	}
	Object.assign(v.key, { intensity: 0.45, azimuth: -60, elevation: 32, color: '#7a90ff' });
	Object.assign(v.fill, { intensity: 0.12, sky: '#283060', ground: '#1a1008' });
	v.env.intensity = 0.14;
	Object.assign(v.rim, { intensity: 0.8, color: '#7a98ff' });
	// uncoloured lamps (the bridge sconce) take this: lamps turned down to amber
	Object.assign(v.lamp, { intensity: 4.2, color: '#ffa040' });
	Object.assign(v.focus, { intensity: 2.2, color: '#ffb070' });
	Object.assign(v.bloom, { intensity: 0.95, threshold: 0.72 });
	Object.assign(v.grade, { saturation: 0.04, contrast: 0.12, vignette: 0.6 });
	Object.assign(v.film, {
		floor: '#0c0a18',
		shadows: '#2a3a8a',
		highlights: '#ffa860',
		split: 0.24
	});
	v.background = '#04050e';
};

/** The aether-station theme. */
export const space: LookTheme = {
	id: 'space',
	name: 'Aether station',
	house: spaceHouse,
	cast: crew,
	people: {
		ashby: { name: 'Commodore Ashby', role: 'the commodore' },
		wren: { name: 'Lady Wren', role: 'the astronomer' },
		pell: { name: 'Mr Pell', role: 'the steward' },
		hartley: { name: 'Miss Hartley', role: "engineer's mate" },
		finch: { name: 'Dr Finch', role: "ship's surgeon" },
		bramble: { name: 'Mrs Bramble', role: 'the galley cook' }
	},
	mood
};
