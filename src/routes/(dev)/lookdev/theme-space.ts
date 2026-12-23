/**
 * SPIKE-002 round 5 (throwaway): the aether-station theme (`?theme=space`): a station in orbit in
 * the retro-futurist manner of Wolfenstein II, built with Victorian craft: riveted enamel hull
 * panels and bulkhead ribs, brass, walnut and bottle-green enamel, consoles with gauges, toggle
 * banks and rows of indicator lamps, tape-reel mainframes, airlocks with round hatches, viewports
 * onto deep space and a ringed planet. The module stands on a docking platform in a black
 * starfield, lit like a photographed miniature; the crew are the same lacquered turned figures.
 * House: `theme-space-house.ts` (pieces in `theme-space-deck.ts`, `theme-space-hull.ts` and
 * `theme-space-kit.ts`, textures in `theme-space-panels.ts` and `theme-space-tex.ts`);
 * crew: `theme-space-crew.ts`.
 *
 * Moods: cozy is the day watch (a hard white sun from one side, as in orbit, cool starlight on the
 * rims, the lamps warm, space black behind); gaslight is the night watch (the sun gone, faint blue
 * starlight, the lamps turned down to amber, the consoles, mainframes and the aether core carrying
 * the rooms, strong bloom).
 */
import { crew } from './theme-space-crew.ts';
import { spaceAmbient } from './theme-space-fx.ts';
import { spaceHouse } from './theme-space-house.ts';
import { SPACE_REWARD } from './theme-space-reward.ts';
import type { LookTheme, Vibe } from './themes.ts';
import type { Mood } from './vibe.svelte.ts';

/** Nudges a mood's knobs for the station: a hard sun by day, amber lamps and console glow by night; space stays black. */
const mood = (m: Mood, v: Vibe): void => {
	if (m === 'cozy') {
		Object.assign(v.key, { intensity: 2.8, elevation: 40, color: '#fff2e0', softness: 2.5 });
		Object.assign(v.fill, { intensity: 0.28, sky: '#b8c8f0', ground: '#3a2a22' });
		v.env.intensity = 0.45;
		Object.assign(v.rim, { intensity: 0.9, color: '#a8c0ff' });
		Object.assign(v.lamp, { intensity: 1.6, color: '#ffc880' });
		v.focus.intensity = 0;
		Object.assign(v.bloom, { intensity: 0.6, threshold: 0.85 });
		Object.assign(v.grade, { saturation: 0.1, contrast: 0.12, vignette: 0.45 });
		Object.assign(v.film, {
			floor: '#0e0c16',
			shadows: '#3a4a8a',
			highlights: '#ffe0b0',
			split: 0.14
		});
		v.background = '#03040a';
		return;
	}
	Object.assign(v.key, { intensity: 0.4, azimuth: -60, elevation: 32, color: '#7a90ff' });
	Object.assign(v.fill, { intensity: 0.12, sky: '#283060', ground: '#1a1008' });
	v.env.intensity = 0.14;
	Object.assign(v.rim, { intensity: 0.85, color: '#7a98ff' });
	// uncoloured lamps take this: lamps turned down to amber
	Object.assign(v.lamp, { intensity: 4.0, color: '#ffa040' });
	Object.assign(v.focus, { intensity: 2.0, color: '#ffb070' });
	Object.assign(v.bloom, { intensity: 1.0, threshold: 0.7 });
	Object.assign(v.grade, { saturation: 0.06, contrast: 0.12, vignette: 0.6 });
	Object.assign(v.film, {
		floor: '#06060e',
		shadows: '#2a3a8a',
		highlights: '#ffa860',
		split: 0.24
	});
	v.background = '#010206';
};

/** The aether-station theme. */
export const space: LookTheme = {
	id: 'space',
	// SPIKE-007: the first-person room title
	roomTitle: {
		font: "'Cinzel', Georgia, serif",
		color: '#f6c76a',
		shadow: '0 0 18px rgba(255, 170, 60, 0.6), 0 2px 6px rgba(0, 0, 0, 0.8)',
		spacing: 0.16,
		upper: true,
		entrance: 'flicker',
		ornament: '✦'
	},
	name: 'Aether station',
	house: spaceHouse,
	cast: crew,
	people: {
		ashby: { name: 'Commodore Ashby', role: 'the commodore' },
		wren: { name: 'Lady Wren', role: 'the astronomer' },
		pell: { name: 'Mr Pell', role: 'the steward' },
		hartley: { name: 'Miss Hartley', role: "engineer's mate" },
		finch: { name: 'Dr Finch', role: 'station surgeon' },
		bramble: { name: 'Mrs Bramble', role: 'the galley cook' }
	},
	mood,
	// the props place their own anchors (theme-space-house.ts lists them); the hooks add passing
	// ships, the pneumatic post and the gauge needles (theme-space-fx.ts)
	effects: { ambient: spaceAmbient, reward: SPACE_REWARD }
};
