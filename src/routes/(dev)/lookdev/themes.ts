/**
 * SPIKE-002 round 4 (throwaway): the theme test. Does one global look (turned lacquered figures,
 * photographed-miniature light, tilt-shift) hold across very different themes? `?theme=` picks one:
 * victorian (default), snow (a Christmas lodge), garden (a Christmas garden), space (a steampunk
 * space station), office (a modern office), retro (a 1980s mainframe office).
 * A theme dresses the same house (`HouseDressing`: rooms, walls, furniture, lamps), dresses the same
 * six suspects on the same figure prototype (`figures.ts` kit), and nudges the two moods.
 */
import type { Group } from 'three';
import { SUSPECTS, type Suspect } from './dolls.ts';
import { bisque, FIGURES, ROSTER_SCALE } from './figures.ts';
import type { HouseDressing } from './house.ts';
import { office } from './theme-office.ts';
import { retro } from './theme-retro.ts';
import { VICTORIAN_HOOKS } from './victorian-ambient.ts';
import type { RewardSpec } from './search-reward.ts';
import { VICTORIAN_REWARD } from './victorian-reward.ts';
import type { AmbientSpec } from './ambient-core.ts';
import { garden } from './theme-garden.ts';
import { snow } from './theme-snow.ts';
import { space } from './theme-space.ts';
import { ryokan } from './theme-ryokan.ts'; // SPIKE-010
import { haunted } from './theme-haunted.ts'; // SPIKE-008
import { courthouse } from './theme-courthouse.ts'; // SPIKE-009
import { museum } from './theme-museum.ts'; // SPIKE-011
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
	/**
	 * Theme-only effects. Round 4 (Christmas): snow falling over the board, a puff of snow where a doll
	 * lands. Round 5: `ambient`, the theme's small ambient animations (`ambient.ts` has the guide).
	 */
	/**
	 * SPIKE-006: `reward`, the clue-found reward (`search-reward.ts`); a theme with one also gets the
	 * SPIKE-004 search (its papers placed where they lie in the manor).
	 */
	effects?: { snowfall?: boolean; dropPuff?: boolean; ambient?: AmbientSpec; reward?: RewardSpec };
	/**
	 * SPIKE-007: the room you stand in, named in first person: a title card when you step into a new
	 * room, then a quiet label in a corner. Without one it uses the page skin's font and accent.
	 */
	roomTitle?: RoomTitle;
};

/** SPIKE-007: how a theme letters the first-person room title, and how the title enters. */
export type RoomTitle = {
	/** A CSS font-family (load the face with `@fontsource/…` in the theme's own file). */
	font: string;
	/** Ink, and an optional CSS text-shadow (a glow, an engraved edge). */
	color: string;
	shadow?: string;
	/** Letter spacing in em, and capitals or as written. */
	spacing?: number;
	upper?: boolean;
	/**
	 * How the card enters: `fade` (a slow fade), `rise` (fades up from below), `stamp` (drops in
	 * and lands with a small bounce), `unfurl` (opens out from the middle, like a scroll), `flicker`
	 * (stutters on, like a failing lamp).
	 */
	entrance?: 'fade' | 'rise' | 'stamp' | 'unfurl' | 'flicker';
	/** A line under the name, e.g. a rule or a flourish character ('❦', '—'). */
	ornament?: string;
};

/** The Victorian manor: its props place their own anchors (fire, candles, kettle, canary). */
const VICTORIAN: LookTheme = {
	id: 'victorian',
	name: 'Victorian manor',
	effects: { ambient: { hooks: VICTORIAN_HOOKS }, reward: VICTORIAN_REWARD },
	// SPIKE-007: the first-person room title
	roomTitle: {
		font: "'Cinzel', Georgia, serif",
		color: '#f3dfae',
		shadow: '0 1px 0 rgba(60, 35, 10, 0.9), 0 3px 12px rgba(0, 0, 0, 0.75)',
		spacing: 0.16,
		upper: true,
		entrance: 'unfurl',
		ornament: '❦'
	}
};
/** The themes in the switcher's order. */
export const ALL: LookTheme[] = [
	VICTORIAN,
	snow,
	garden,
	space,
	office,
	retro,
	haunted, // SPIKE-008
	ryokan, // SPIKE-010
	courthouse, // SPIKE-009
	museum // SPIKE-011
];

const asked =
	typeof location !== 'undefined' ? new URLSearchParams(location.search).get('theme') : null;

/** The theme in use. */
export const THEME: LookTheme = ALL.find((t) => t.id === asked) ?? VICTORIAN;

/** The cast in use (round 3's bisque dolls with `?bisque`), and the scale it stands at. */
export const ROSTER: Suspect[] = bisque
	? SUSPECTS
	: FIGURES.map((s) => ({ ...s, ...THEME.people?.[s.id], build: THEME.cast?.[s.id] ?? s.build }));
export { ROSTER_SCALE };
