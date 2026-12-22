/**
 * SPIKE-002 round 4 (throwaway): the theme test. Does one global look (turned lacquered figures,
 * photographed-miniature light, tilt-shift) hold across very different themes? `?theme=` picks one:
 * victorian (default), snow (a Christmas lodge), garden (a Christmas garden), space (a steampunk
 * space station), office (a modern office).
 * A theme dresses the same house (`HouseDressing`: rooms, walls, furniture, lamps), dresses the same
 * six suspects on the same figure prototype (`figures.ts` kit), and nudges the two moods.
 */
import type { Group } from 'three';
import { SUSPECTS, type Suspect } from './dolls.ts';
import { bisque, FIGURES, ROSTER_SCALE } from './figures.ts';
import type { HouseDressing } from './house.ts';
import { office } from './theme-office.ts';
import { garden } from './theme-garden.ts';
import { snow } from './theme-snow.ts';
import { space } from './theme-space.ts';
import type { Mood, vibe } from './vibe.svelte.ts';

export type Vibe = typeof vibe;

export type LookTheme = {
	id: string;
	name: string;
	/** The house's dressing; none means the Victorian house. */
	house?: () => HouseDressing;
	/** Per suspect id: a figure on the same prototype, dressed for the theme (falls back to the Victorian figure). */
	cast?: Partial<Record<string, () => Group>>;
	/** Per suspect id: the name and role shown on the shelf plate and tooltip in this theme. */
	people?: Partial<Record<string, { name: string; role: string }>>;
	/** Called after a mood's knobs are set: adjust lights, grade and background for the theme. */
	mood?: (m: Mood, v: Vibe) => void;
	/** Theme-only effects (round 4, Christmas): snow falling over the board, a puff of snow where a doll lands. */
	effects?: { snowfall?: boolean; dropPuff?: boolean };
};

const VICTORIAN: LookTheme = { id: 'victorian', name: 'Victorian manor' };
/** The themes in the switcher's order. */
export const ALL: LookTheme[] = [VICTORIAN, snow, garden, space, office];

const asked =
	typeof location !== 'undefined' ? new URLSearchParams(location.search).get('theme') : null;

/** The theme in use. */
export const THEME: LookTheme = ALL.find((t) => t.id === asked) ?? VICTORIAN;

/** The cast in use (round 3's bisque dolls with `?bisque`), and the scale it stands at. */
export const ROSTER: Suspect[] = bisque
	? SUSPECTS
	: FIGURES.map((s) => ({ ...s, ...THEME.people?.[s.id], build: THEME.cast?.[s.id] ?? s.build }));
export { ROSTER_SCALE };
