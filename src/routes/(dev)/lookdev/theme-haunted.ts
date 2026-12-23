/**
 * SPIKE-008 (throwaway): the haunted Victorian house (`?theme=haunted`): cosy-creepy, spooky, never
 * gory. The same dollhouse, figure prototype and photographed-miniature light, dressed as a house
 * long shut up, on an overgrown graveyard. Four rooms, the dark ones diagonal (séance room, dining
 * hall), the pale ones between (nursery, bedchamber), so they read apart from Top even in grey:
 * - SÉANCE ROOM (dark plum): a peeling plum damask over ebonised panelling, warped dark boards, a
 *   threadbare carpet; the séance table under a long velvet cloth with the spirit board, the
 *   planchette, a crystal ball and guttering candles, four gothic chairs (one knocked over), a
 *   writing desk, a glazed bookcase hung with cobwebs, the longcase clock stopped. A lancet window
 *   onto the moon.
 * - NURSERY (pale, dusty pink): a stained pink-and-dove stripe, bleached boards; the empty rocking
 *   chair that rocks by itself, a cot with a porcelain doll in it, a dapple-grey rocking horse,
 *   porcelain dolls on the toy chest, a jack-in-the-box sprung, alphabet blocks spelling HUSH.
 * - BEDCHAMBER (pale linen): a faded trellis paper hanging in strips; everything under dust sheets:
 *   the four-poster with its canopy in tatters, a wingback, a wardrobe; a cracked cheval mirror whose
 *   sheet has slid off; a candle left on the floor. A lancet window.
 * - DINING HALL (dark bottle green): a mildewed flock above dark panelling, a cracked black-and-bone
 *   tiled floor; the banquet table laid for a wedding breakfast long gone grey (the collapsed cake
 *   under a cloche, candelabra strung with cobwebs, one goblet knocked over), high gothic chairs, a
 *   sideboard with a tureen.
 * Outside: a graveyard board on a dark scratched oak table (`theme-haunted-out.ts`). The cast:
 * `theme-haunted-cast.ts`; the five animations: `theme-haunted-ambient.ts`; the ornaments, shelf and
 * reward: `theme-haunted-ui.ts`, `theme-haunted-reward.ts`.
 */
import type { Material, Object3D, Texture } from 'three';
import { at, boxFloor, F, type HouseDressing, type Lamp, rugAt } from './house.ts';
import { painted, wood } from './kit.ts';
import { lay, stoppedClock } from './story.ts';
import { bricks, persian, planks, tiled } from './textures.ts';
import type { LookTheme, RoomTitle } from './themes.ts';
import { hauntedAmbient } from './theme-haunted-ambient.ts';
import { hauntedCast } from './theme-haunted-cast.ts';
import {
	banquetTable,
	blocks,
	candle,
	candleGlow,
	candlestick,
	chevalMirror,
	cornerWeb,
	cot,
	drapeM,
	ebony,
	gothicChair,
	jackInTheBox,
	lancetWindow,
	porcelainDoll,
	portrait,
	resetHaunted,
	rockingChair,
	rockingHorse,
	seanceTable,
	sheeted,
	sheetedBed,
	sheetedChair,
	sideboard,
	toyChest
} from './theme-haunted-kit.ts';
import { graveyard, hauntedBase, hauntedTable } from './theme-haunted-out.ts';
import { HAUNTED_REWARD } from './theme-haunted-reward.ts';
import {
	chamberTrellis,
	crackedChecker,
	diningFlock,
	nurseryStripe,
	seanceDamask,
	spiritBoard
} from './theme-haunted-tex.ts';
import { glazedBookcase, pedestalDesk } from './victorian.ts';

const PI = Math.PI;

/**
 * Old boards greyed with age: the manor's plank floor (`planks`) under a cool grey tint, so the
 * wood loses its warm orange; `count` boards per repeat.
 */
const greyBoards = (
	seed: number,
	hue: number,
	light: number,
	w: number,
	d: number,
	count: number,
	tint: string
): Material[] => {
	const { map, bump } = planks(seed, hue, light, count);
	const top = wood(tint, tiled(map, w / 2.64, d / 2.5), 0.25) as Material & {
		bumpMap: Texture;
		bumpScale: number;
	};
	top.bumpMap = tiled(bump, w / 2.64, d / 2.5);
	top.bumpScale = 1.4;
	return boxFloor(top, wood('#2a2420'));
};

/** The four rooms: the manor's footprints, gone to ruin. */
const hauntedRooms = (): HouseDressing['rooms'] => [
	{
		name: 'SÉANCE ROOM',
		x: [-2.5, 0.5],
		z: [-2.5, 0.5],
		paper: seanceDamask(),
		floor: () => greyBoards(5, 20, 22, 3, 3, 9, '#9a9aa4'),
		style: {
			dado: 0.46,
			wains: ebony(),
			panel: painted('#2a1e1c', undefined, 0.8),
			trim: painted('#140e0c', undefined, 0.7),
			pediment: true
		}
	},
	{
		name: 'NURSERY',
		x: [0.5, 2.5],
		z: [-2.5, 0.5],
		paper: nurseryStripe(),
		floor: () => greyBoards(7, 34, 60, 2, 3, 12, '#b4bac4'),
		style: {
			dado: 0.3,
			wains: painted('#8e8a92', undefined, 0.8),
			trim: painted('#d6cfc4', undefined, 0.7),
			pediment: false
		}
	},
	{
		name: 'BEDCHAMBER',
		x: [-2.5, -0.5],
		z: [0.5, 2.5],
		paper: chamberTrellis(),
		floor: () => greyBoards(9, 34, 50, 2, 2, 10, '#9ea8b6'),
		style: {
			dado: 0.24,
			wains: painted('#6e665c', undefined, 0.8),
			trim: painted('#cfc6b0', undefined, 0.7),
			pediment: false
		}
	},
	{
		name: 'DINING HALL',
		x: [-0.5, 2.5],
		z: [0.5, 2.5],
		paper: diningFlock(),
		floor: () =>
			boxFloor(painted('#ffffff', tiled(crackedChecker(), 3, 2), 0.55), painted('#1a1410')),
		style: {
			dado: 0.42,
			wains: ebony(),
			panel: painted('#24201c', undefined, 0.8),
			trim: painted('#141210', undefined, 0.7),
			pediment: true
		}
	}
];

/** A chair round the séance table at angle `a` (0 = +z), facing the table. */
const roundChair = (cx: number, cz: number, a: number): Object3D => {
	const x = cx + Math.sin(a) * 0.5;
	const z = cz + Math.cos(a) * 0.5;
	return at(gothicChair(ebony(), '#4a1a3a'), x, z, a + PI);
};

/** The séance room: the table, its chairs (one knocked over), the desk, the bookcase, the stopped clock. */
const seanceRoom = (): Object3D[] => {
	const [cx, cz] = [-1.25, -0.85];
	return [
		rugAt(
			1.6,
			1.4,
			persian('#3a2230', '#2a1a22', '#8a7a5a', '#5a4a3a', '#120a0e', 21),
			cx,
			cz,
			0.08
		),
		at(seanceTable(spiritBoard()), cx, cz, 0.3),
		roundChair(cx, cz, 0),
		roundChair(cx, cz, PI),
		roundChair(cx, cz, -PI / 2),
		// story: the chair on the window side knocked over backwards, away from the table
		at(lay(gothicChair(ebony(), '#4a1a3a'), PI / 2 - 0.05, 0), -0.55, -0.72, PI / 2 + 0.25),
		// the writing desk (its drawer is the search's), a chair pushed back, a candlestick on top
		at(pedestalDesk(), 0.22, -0.95, -PI / 2),
		at(gothicChair(ebony(), '#4a1a3a'), -0.2, -1.1, PI / 2 + 0.3),
		at(candlestick(0.1, 0.06), 0.3, -1.28, 0, F + 0.39),
		at(glazedBookcase(1.2, 1.25, 0.32, 7), -1.6, -2.33),
		// a web strung across the bookcase's top corner
		at(cornerWeb(0.4), -2.2, -2.17, 0, F + 1.25),
		at(stoppedClock(), -0.3, -2.39),
		at(candlestick(0.14, 0.08), -2.3, 0.3),
		candleGlowAt(-2.3, 0.3, 0.3)
	];
};

/** A floor glow under a lone candle (switched with the candles). */
const candleGlowAt = (x: number, z: number, r: number): Object3D => at(candleGlow(r), x, z);

/** The nursery: the rocking chair, the cot, the horse, the toy chest with dolls, the blocks, the jack-in-the-box. */
const nursery = (): Object3D[] => [
	rugAt(
		1.0,
		0.7,
		persian('#9a8a8e', '#7a6a72', '#d8c8b8', '#b8a8a0', '#4a3a40', 23),
		1.5,
		-1.0,
		0.1
	),
	at(cot(), 1.15, -2.17),
	at(rockingHorse(), 2.15, -1.6, -PI / 2 + 0.3),
	at(rockingChair(), 1.6, -0.42, PI - 0.55),
	// the toy chest against the partition, three porcelain dolls sitting on it
	at(toyChest(), 0.68, -1.3, PI / 2),
	at(porcelainDoll('#e8d8e0'), 0.66, -1.42, PI / 2, F + 0.2),
	at(porcelainDoll('#c8d8e8', '#d8b060'), 0.67, -1.28, PI / 2 + 0.2, F + 0.2),
	at(porcelainDoll('#e8e0c8', '#5a3a22'), 0.66, -1.14, PI / 2 - 0.3, F + 0.2),
	at(candlestick(0.08, 0.05), 0.7, -1.62, 0, F + 0.2),
	// story: the alphabet blocks on the floor, spelling a warning; the jack-in-the-box sprung
	at(blocks('HUSH'), 1.3, -1.25, 0.25),
	at(jackInTheBox(), 2.2, -0.75, -0.6)
];

/** The bedchamber under dust sheets: the bed, a chair, a wardrobe, the cracked mirror, a candle. */
const bedchamber = (): Object3D[] => [
	at(sheetedBed(0.8, 1.2), -1.6, 1.88, PI),
	at(sheetedChair(), -2.15, 1.05, PI / 2 + 0.3),
	at(sheeted(0.42, 0.78, 0.26), -0.66, 2.2, -PI / 2),
	at(sheeted(0.3, 0.36, 0.3), -0.72, 1.6, -PI / 2 + 0.2),
	// story: the mirror's sheet slid off; the glass cracked
	at(chevalMirror(), -0.85, 0.85, -PI / 2 - 0.6),
	at(candlestick(0.1, 0.07), -1.05, 1.32),
	candleGlowAt(-1.05, 1.32, 0.35)
];

/** The dining hall: the banquet table, its high chairs, the sideboard. */
const diningHall = (): Object3D[] => {
	const chair = (x: number, z: number, r: number): Object3D =>
		at(gothicChair(ebony(), '#3a1622', 1.3), x, z, r);
	return [
		at(banquetTable(1.5, 0.5), 1.05, 1.45),
		chair(0.55, 1.07, 0),
		chair(1.05, 1.07, 0.08),
		chair(1.55, 1.07, -0.05),
		chair(0.5, 1.86, PI),
		chair(0.88, 1.86, PI + 0.06),
		chair(1.55, 1.86, PI),
		chair(2.05, 1.45, -PI / 2),
		at(sideboard(0.8), -0.36, 1.9, PI / 2),
		at(candle(0.06), 2.3, 2.3),
		candleGlowAt(2.3, 2.3, 0.25)
	];
};

/** Point lights (five, shadowless): the séance candles, the moon in the nursery window, the bedchamber candle, the banquet candelabra, the moon in the séance window. */
const LAMPS: Lamp[] = [
	{ at: [-1.55, F + 0.75, -0.55], scale: 0.42, color: '#ffa850', distance: 2.1 },
	{ at: [1.85, F + 0.8, -2.05], scale: 0.45, color: '#9ab4ff', distance: 2.0 },
	{ at: [-1.05, F + 0.35, 1.32], scale: 0.4, color: '#ffa850', distance: 1.5 },
	{ at: [1.05, F + 0.95, 1.45], scale: 0.55, color: '#ffa850', distance: 2.2 },
	{ at: [-2.05, F + 0.8, -1.25], scale: 0.4, color: '#8fb0ff', distance: 1.7 }
];

/** The haunted house's dressing of the house. */
const house = (): HouseDressing => {
	resetHaunted();
	const rs = hauntedRooms();
	const plum = drapeM('#3a1630');
	const grey = drapeM('#5a5660');
	return {
		rooms: rs,
		holes: {
			0: [[1.6, 2.1, 0.5, 1.28]],
			1: [
				[-1.5, -1.0, 0.5, 1.28],
				[0.8, 1.3, 0.5, 1.28]
			]
		},
		hang: {
			0: [
				{ o: lancetWindow(0.5, 0.78, 0.5, 21, grey), along: 1.85, y: 0.5, out: -0.05 },
				{ o: portrait(0.22, 0.3, 11), along: -0.7, y: 0.78 },
				{ o: cornerWeb(0.38), along: -2.5, y: 1.42 },
				{ o: cornerWeb(0.34, true), along: 2.5, y: 1.42 }
			],
			1: [
				{ o: lancetWindow(0.5, 0.78, 0.5, 22, plum), along: -1.25, y: 0.5, out: -0.05 },
				{ o: lancetWindow(0.5, 0.78, 0.5, 23, grey), along: 1.05, y: 0.5, out: -0.05 },
				{ o: cornerWeb(0.36, true), along: -2.5, y: 1.42 },
				{ o: cornerWeb(0.3), along: 2.5, y: 1.42 }
			],
			4: [{ o: portrait(0.24, 0.3, 13), along: -1.7, y: 0.5 }],
			6: [{ o: cornerWeb(0.28, true), along: -1.3, y: 0.9 }],
			9: [{ o: portrait(0.26, 0.32, 17), along: 1.9, y: 0.48, side: -1 }],
			11: [
				{ o: portrait(0.2, 0.26, 19), along: 1.8, y: 0.5 },
				{ o: cornerWeb(0.3), along: 2.5, y: 0.9, side: -1 }
			]
		},
		exterior: {
			brick: painted('#8a827a', bricks(), 0.92),
			plinth: painted('#3a3632', undefined, 0.9),
			shell: painted('#3a3430', undefined, 0.85),
			inner: painted('#4a4038', undefined, 0.85),
			cap: painted('#1c1816', undefined, 0.8)
		},
		table: hauntedTable(),
		base: hauntedBase(),
		baseTrim: painted('#1a1612', undefined, 0.8),
		furniture: [...seanceRoom(), ...nursery(), ...bedchamber(), ...diningHall(), ...graveyard()],
		lamps: LAMPS
	};
};

/**
 * Day: a cold overcast grey, soft high light, washed-out colour. Night: moonlight through the
 * windows, candles as the warm light, a sickly green in the shadows, deep vignette and bloom.
 */
const mood: LookTheme['mood'] = (m, v) => {
	if (m === 'cozy') {
		Object.assign(v.key, {
			intensity: 1.9,
			azimuth: 70,
			elevation: 62,
			color: '#d4dae4',
			softness: 8
		});
		Object.assign(v.fill, { intensity: 0.5, sky: '#aab6c6', ground: '#3a3a32' });
		v.env.intensity = 0.5;
		Object.assign(v.rim, { intensity: 0.35, color: '#c0d0e8' });
		Object.assign(v.lamp, { intensity: 1.2, color: '#ffb060' });
		Object.assign(v.bloom, { intensity: 0.35, threshold: 0.9 });
		Object.assign(v.grade, { saturation: -0.18, contrast: 0.12, vignette: 0.5 });
		Object.assign(v.film, {
			floor: '#1a1c20',
			shadows: '#4a5a66',
			highlights: '#e2e4da',
			split: 0.1
		});
		v.background = '#0f1113';
		return;
	}
	Object.assign(v.key, { intensity: 0.6, azimuth: -70, elevation: 36, color: '#7f9ad8' });
	Object.assign(v.fill, { intensity: 0.13, sky: '#2a3a5a', ground: '#10100c' });
	v.env.intensity = 0.16;
	Object.assign(v.rim, { intensity: 0.75, color: '#9ab8ff' });
	Object.assign(v.lamp, { intensity: 3.4, color: '#ffa850' });
	Object.assign(v.bloom, { intensity: 0.95, threshold: 0.7 });
	Object.assign(v.grade, { saturation: -0.06, contrast: 0.14, vignette: 0.62 });
	Object.assign(v.film, {
		floor: '#0b120e',
		shadows: '#2c5a48',
		highlights: '#ffd8a0',
		split: 0.26
	});
	v.background = '#05070a';
};

/** The first-person room title: bone-white Cinzel capitals with a sickly green glow, flickering on like a guttering candle. */
const ROOM_TITLE: RoomTitle = {
	font: "'Cinzel', serif",
	color: '#ece4d0',
	shadow: '0 0 14px rgba(120, 255, 180, 0.55), 0 2px 4px rgba(0, 0, 0, 0.9)',
	spacing: 0.14,
	upper: true,
	entrance: 'flicker',
	ornament: '— ☾ —'
};

/** The haunted Victorian house theme. */
export const haunted: LookTheme = {
	id: 'haunted',
	name: 'Haunted house',
	house,
	cast: hauntedCast,
	people: {
		ashby: { name: 'Mr Ashby', role: 'the gravedigger' },
		wren: { name: 'Mrs Wren', role: 'the widow' },
		pell: { name: 'Professor Pell', role: 'the ghost hunter' },
		hartley: { name: 'Miss Hartley', role: 'the governess' },
		finch: { name: 'Mr Finch', role: 'the undertaker' },
		bramble: { name: 'Madame Bramble', role: 'the medium' }
	},
	mood,
	effects: { ambient: { hooks: [hauntedAmbient] }, reward: HAUNTED_REWARD },
	roomTitle: ROOM_TITLE
};
