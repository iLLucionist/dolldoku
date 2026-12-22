/**
 * SPIKE-002 round 4 (throwaway): the ornaments per theme, as one coherent set chosen by `THEME.id`:
 * the room plates, the board's rim (its band and the A–E / 1–5 lettering), the hovered tile's
 * highlight (rim letters and cell marker), and the doll shelf's case.
 * - victorian: brass plaques, cream letters on the wood rim, amber highlight, the mahogany bookcase.
 * - snow (lodge): painted signs with snow and holly, a red-lacquer rim with gold lines and drifts,
 *   gold candle-glow highlight, a painted Advent cabinet with garland and fairy lights.
 * - garden: snowy arrow signposts, a stone kerb with frosted letters, icy blue highlight, a
 *   potting-shed rack with lanterns.
 * - space (ether-ship): riveted brass plates, a gunmetal dial band in brass bezels with faintly
 *   glowing amber numerals, white-hot amber highlight, a brass-and-mahogany specimen cabinet.
 * - office: aluminium door signs, a white model base with printed charcoal letters, coral
 *   highlight, an oak-and-steel bookcase.
 */
import type { Group } from 'three';
import { THEME } from './themes.ts';
import {
	brassPlate,
	doorSign,
	paintedSign,
	type PlateBuilder,
	riveted,
	signpost
} from './ui-plates.ts';
import { gardenRim, lodgeRim, officeRim, shipRim } from './ui-rim.ts';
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
	victorian: {
		rim: {
			letters: { font: FONTS.cinzel700, spacing: 0.04, em: 0.85 },
			ink: '#f6ead0',
			lit: '#ffb040',
			glow: ['#ff9a2a', 2.2],
			stripes: '#f3e6c8',
			top: 0
		},
		plate: brassPlate,
		marker: '#fff2c8',
		shelf: CASES.victorian
	},
	snow: {
		rim: {
			letters: { font: FONTS.cinzel900, spacing: 0.04, em: 0.9 },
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
				font: FONTS.cinzel700,
				spacing: 0.04,
				em: 0.85,
				outline: { width: '6%', color: '#2b3238' }
			},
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
		rim: {
			letters: { font: FONTS.cinzel500, spacing: 0.06, em: 0.85 },
			ink: '#2a2d31',
			lit: '#ff5a28',
			glow: ['#ff4a14', 0.9],
			band: officeRim,
			top: 0.008
		},
		plate: doorSign,
		marker: '#ffc4b0',
		shelf: CASES.office
	}
};

/** The ornaments in use (the Victorian set for an unknown theme). */
export const UI: UiTheme = THEMES[THEME.id] ?? THEMES.victorian;
