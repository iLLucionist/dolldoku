/**
 * SPIKE-002 round 4 (throwaway): the ornaments per theme, as one coherent set chosen by `THEME.id`:
 * the room plates, the board's rim (its band and the A–E / 1–5 lettering), the hovered tile's
 * highlight (rim letters and cell marker), and the doll shelf's case. Round 5: every rim keeps a clear
 * light-on-dark or dark-on-light value step (measured on the rendered pixels, Top and Iso, day and
 * night); the letters draw in the top layer (`labels.ts`).
 * - victorian: brass plaques, cream letters on an ebonised inlay between pinstripes, amber highlight, the mahogany bookcase.
 * - snow (lodge): painted signs with snow and holly, a satin oxblood rim with gold lines and drifts,
 *   cream letters edged dark, gold candle-glow highlight, a painted Advent cabinet with garland and
 *   fairy lights.
 * - garden: snowy arrow signposts, a dark slate kerb with frost-white letters, icy blue highlight, a
 *   potting-shed rack with lanterns.
 * - space (ether-ship): riveted brass plates, a gunmetal dial band in brass bezels with faintly
 *   glowing amber numerals, white-hot amber highlight, a brass-and-mahogany specimen cabinet.
 * - office (Victorian steampunk office, `theme-office-ui.ts`): oxblood enamel plates with gilt capitals,
 *   a walnut band with brass lines and ebony cartouches under cream letters, amber highlight, a walnut
 *   pigeonhole cabinet with a baize back.
 * - retro (1980s mainframe office, `theme-retro-ui.ts`): a putty band with black embossing-tape
 *   strips under white letters, CRT-green highlight, a grey steel storage cabinet.
 */
import type { Group } from 'three';
import { THEME } from './themes.ts';
import { brassPlate, paintedSign, type PlateBuilder, riveted, signpost } from './ui-plates.ts';
import { GEAR_RIM, gearCase, gearPlate, gearRim } from './theme-office-ui.ts';
import { RETRO_RIM, retroCase, retroPlate, retroRim } from './theme-retro-ui.ts';
import { RYOKAN_RIM, ryokanCase, ryokanPlate, ryokanRim } from './theme-ryokan-ui.ts'; // SPIKE-010
import { HAUNTED_UI } from './theme-haunted-ui.ts'; // SPIKE-008
import { COURT_RIM, courtPlate, courtRim, juryBox } from './theme-courthouse-ui.ts'; // SPIKE-009
import { MUSEUM_RIM, museumCase, museumPlate, museumRim } from './theme-museum-ui.ts'; // SPIKE-011
import { gardenRim, lodgeRim, manorRim, shipRim } from './ui-rim.ts';
import { CASES, type CaseStyle } from './ui-shelf.ts';
import { FONTS, type Lettering } from './ui-text.ts';

/** The rim: lettering, ink and lit colours, glows, Victorian pinstripes, and the band it lies on. */
export type RimStyle = {
	letters: Lettering;
	ink: string;
	/** The resting ink's own glow (glowing numerals), if any. */
	inkGlow?: [string, number];
	lit: string;
	glow: [string, number];
	/** Pinstripe colour either side of the letters (Victorian), if any. */
	stripes?: string;
	/** The band under the letters, and its top (the letters lie just above it). */
	band?: (onSync: () => void) => Group;
	top: number;
};

export type UiTheme = {
	rim: RimStyle;
	plate: PlateBuilder;
	/** Tint of the hovered cell's marker. */
	marker: string;
	shelf: CaseStyle;
};

const THEMES: Record<string, UiTheme> = {
	// SPIKE-010: the ryokan (`theme-ryokan-ui.ts`): kanban plates, a black lacquer rim with gold, a stepped chest
	ryokan: {
		rim: { ...RYOKAN_RIM, band: ryokanRim },
		plate: ryokanPlate,
		marker: '#ffd8a8',
		shelf: ryokanCase
	},
	victorian: {
		rim: {
			// cream gilt with a thin dark edge (the letters are drawn in the top layer, sharp and evenly lit)
			letters: {
				font: FONTS.cinzel800,
				spacing: 0.04,
				em: 0.88,
				outline: { width: '4%', color: '#1c0f08' }
			},
			ink: '#f6ead0',
			lit: '#ffb040',
			glow: ['#ff9a2a', 2.2],
			stripes: '#f3e6c8',
			band: manorRim,
			top: 0.004
		},
		plate: brassPlate,
		marker: '#fff2c8',
		shelf: CASES.victorian
	},
	snow: {
		rim: {
			// cream gilt with a dark lacquer edge, so it holds against the snow's bloom by day
			letters: {
				font: FONTS.cinzel900,
				spacing: 0.04,
				em: 0.9,
				outline: { width: '5%', color: '#240504' }
			},
			ink: '#fff3da',
			lit: '#ffd75e',
			glow: ['#ffb420', 2.4],
			band: lodgeRim,
			top: 0.012
		},
		plate: paintedSign,
		marker: '#ffe3a0',
		shelf: CASES.snow
	},
	garden: {
		rim: {
			letters: {
				font: FONTS.cinzel800,
				spacing: 0.04,
				em: 0.88,
				outline: { width: '6%', color: '#1e2328' }
			},
			// frost-white on the dark slate kerb
			ink: '#f2f7ff',
			lit: '#c4ecff',
			glow: ['#4fbfff', 2.2],
			band: gardenRim,
			top: 0.035
		},
		plate: signpost,
		marker: '#d6f0ff',
		shelf: CASES.garden
	},
	space: {
		rim: {
			letters: { font: FONTS.cinzel800, spacing: 0.06, em: 0.95 },
			ink: '#ffc874',
			inkGlow: ['#ff8a1a', 0.7],
			lit: '#fff4cf',
			glow: ['#ffb347', 3],
			band: shipRim,
			top: 0.012
		},
		plate: riveted,
		marker: '#ffd08a',
		shelf: CASES.space
	},
	office: {
		rim: { ...GEAR_RIM, band: gearRim },
		plate: gearPlate,
		marker: '#ffe0a0',
		shelf: gearCase
	},
	retro: {
		rim: { ...RETRO_RIM, band: retroRim },
		plate: retroPlate,
		marker: '#b8ffc8',
		shelf: retroCase
	},
	haunted: HAUNTED_UI, // SPIKE-008
	// SPIKE-009: the courthouse: oak plates with gilt on green leather, an oak rim, the jury box
	courthouse: {
		rim: { ...COURT_RIM, band: courtRim },
		plate: courtPlate,
		marker: '#ffe8b0',
		shelf: juryBox
	},
	// SPIKE-011: the Victorian museum (theme-museum-ui.ts)
	museum: {
		rim: { ...MUSEUM_RIM, band: museumRim },
		plate: museumPlate,
		marker: '#ffe8c0',
		shelf: museumCase
	}
};

/** The ornaments in use (the Victorian set for an unknown theme). */
export const UI: UiTheme = THEMES[THEME.id] ?? THEMES.victorian;
