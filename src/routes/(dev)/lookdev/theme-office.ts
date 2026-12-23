/**
 * SPIKE-002 round 5 (throwaway): the office theme, "Victorian steampunk infused with modern tech"
 * (owner): Gearwright & Co., analytical consultants since 1887, a Victorian engine works turned
 * office where people work on today's machines. Same house, same figure prototype, same
 * photographed-miniature light; only the dressing changes. The model stands on a director's
 * partners' desk (theme-office-sp-bench.ts). Four rooms, neighbours apart in hue and value even from
 * straight above (the light rooms, open plan and meeting room, sit diagonally):
 * - OPEN PLAN, the engine hall (light, warm): cream glazed brick over a bottle-green tiled dado,
 *   honey oak boards, cast-iron pilasters with brass capitals, iron-framed factory windows under
 *   brick arches; an island of walnut pedestal desks with green leather tops and flat LCDs on
 *   brass arms, a green-baize screen down the middle, captain's chairs; the printer-copier on a
 *   walnut cabinet, a pneumatic-tube station, a gear clock, the firm's sign, a penny-farthing on
 *   the wall, a brass ceiling fan on a bracket off a column, the corgi asleep in a wicker basket.
 * - CORNER OFFICE, the director's study (dark, cool): petrol flock damask over walnut panelling
 *   with brass trim, walnut herringbone, a Persian rug; a partners' desk with a wide LCD and a
 *   laptop, a glazed bookcase, a globe bar, an oxblood club chair, a big factory window on the city.
 * - BREAK ROOM, the mess (mid, warm): a mustard cog damask over oxblood tiles, an encaustic floor; a
 *   walnut kitchenette with a marble top and a copper espresso machine, a steel fridge, an oxblood
 *   automat, walnut foosball, a marquee COFFEE sign, bunting, a marble bistro table with the cake.
 * - MEETING ROOM, the board room (light, cool-pink): iron-framed etched glazing, a dusty-rose
 *   carpet; a mahogany board table with laptops and a conference phone under a brass arc lamp, the
 *   crashing revenue chart on a brass easel, a glass board of the evening.
 * Story props (two a room): a captain's chair knocked over and a keyboard yanked off a desk; a
 * jammed shredder and the award knocked off its plinth; a smashed mug and a slice of cake dropped
 * face down; a glass spilt by an open laptop and papers dropped on the floor.
 * Ambient animations, each its own switch: Printer, Corgi, Pneumatic post, Ceiling fan (hooks in
 * theme-office-ambient.ts and theme-office-life.ts), Espresso steam, Marquee, Candles, Edison bulbs,
 * Screens, Automat, Shredder (anchors and tags placed by the props).
 */
import { Box3, type Mesh, type Object3D, Vector3 } from 'three';
import {
	at,
	boxFloor,
	F,
	type HouseDressing,
	type Lamp,
	parquet,
	plankFloor,
	rugAt
} from './house.ts';
import { brass, fabric, painted, wood } from './kit.ts';
import { droppedPapers, jitter, lay } from './story.ts';
import { bricks, damask, diaper, encaustic, metro, persian, tiled } from './textures.ts';
import type { LookTheme } from './themes.ts';
import { glazedBookcase, chesterfield } from './victorian.ts';
import { bench, benchTop } from './theme-office-sp-bench.ts';
import { printing } from './theme-office-ambient.ts';
import { officeLife } from './theme-office-life.ts';
import { officeCast } from './theme-office-cast.ts';
import {
	brokenAward,
	captainChair,
	bentwood,
	fernPot,
	jammedShredder,
	laptop,
	mug,
	OFFICE,
	papers,
	smashedMug,
	spiltGlass
} from './theme-office-sp-kit.ts';
import {
	arcLamp,
	automat,
	baizeScreen,
	birthdayCake,
	bistroTable,
	blueprintBoard,
	boardTable,
	bunting,
	ceilingFan,
	conferencePhone,
	directorDesk,
	dogInBed,
	droppedCake,
	edisonSconce,
	factoryWindow,
	firmPlaque,
	foosball,
	framedBlueprint,
	framedScreen,
	fridge,
	gearClock,
	glassBoard,
	globeBar,
	ironPilaster,
	kitchenette,
	marqueeSign,
	partnersDesk,
	pennyFarthing,
	pneumaticTubes,
	printerStation,
	screenEasel,
	sideboard,
	takeaway,
	yankedKeyboard
} from './theme-office-sp-props.ts';
import { cogDamask, glazedBrick, ironGlazing, matte, resetOffice } from './theme-office-sp-tex.ts';

const PI = Math.PI;
/** Top of the board table. */
const TABLE = F + 0.368;
/** The open-plan desks: width, depth, the three columns and the two rows (sitters toward +z, then -z). */
const DW = 0.54;
const DD = 0.42;
const COLS = [-1.8, -1.24, -0.68];
const ROW_A = -0.99;
const ROW_B = -1.45;

/** The four rooms: same footprints as the Victorian house, steampunk-office finishes. */
const officeRooms = (): HouseDressing['rooms'] => [
	{
		name: 'OPEN PLAN',
		x: [-2.5, 0.5],
		z: [-2.5, 0.5],
		paper: glazedBrick(),
		floor: () => plankFloor(5, 32, 58, 3, 3, 10),
		style: {
			dado: 0.34,
			wains: painted('#ffffff', metro('#2f5a3e', '#16241a'), 0.2),
			trim: painted(OFFICE.iron, undefined, 0.45),
			pediment: false
		}
	},
	{
		name: 'CORNER OFFICE',
		x: [0.5, 2.5],
		z: [-2.5, 0.5],
		paper: damask('#163840', '#1f4a52', '#b08a3a'),
		floor: () => parquet(12, 22, 26, 2, 3, 0.6),
		style: {
			dado: 0.5,
			wains: wood(OFFICE.walnut, undefined, 0.8),
			panel: wood(OFFICE.walnut2, undefined, 1.2),
			trim: brass(),
			pediment: true
		}
	},
	{
		name: 'BREAK ROOM',
		x: [-2.5, -0.5],
		z: [0.5, 2.5],
		paper: cogDamask('#b8842e', '#a2701e', '#e8c26a'),
		floor: () =>
			boxFloor(
				painted(
					'#ffffff',
					tiled(encaustic(8, '#e9dcc0', '#8a3a22', '#1e1a18', '#c9a04a'), 2, 2),
					0.5
				),
				painted(OFFICE.walnut)
			),
		style: {
			dado: 0.42,
			wains: painted('#ffffff', metro('#7a2418', '#3a120c'), 0.2),
			trim: wood(OFFICE.walnut),
			pediment: false
		}
	},
	{
		name: 'MEETING ROOM',
		x: [-0.5, 2.5],
		z: [0.5, 2.5],
		paper: ironGlazing(),
		floor: () =>
			boxFloor(
				fabric('#ffffff', tiled(diaper('#c98a86', '#b07470', '#f1d6c0'), 3, 2)),
				painted('#6a3a36')
			),
		style: {
			dado: 0.1,
			wains: painted(OFFICE.iron, undefined, 0.45),
			trim: painted(OFFICE.iron, undefined, 0.45),
			pediment: false
		}
	}
];

/** The engine hall: the desk island, its chairs, the printer, the dog, a club chair; the chair and keyboard story. */
const openPlan = (): Object3D[] => [
	...COLS.flatMap((x, i) => [
		at(partnersDesk(DW, DD, 31 + i, `desk-a${i}`, { keyboard: i !== 2, lamp: i === 1 }), x, ROW_A),
		at(partnersDesk(DW, DD, 41 + i, `desk-b${i}`, { lamp: i === 0 }), x, ROW_B, PI)
	]),
	at(baizeScreen(COLS.length * (DW + 0.02), 3), COLS[1], (ROW_A + ROW_B) / 2),
	at(captainChair(OFFICE.green), COLS[0], -0.62, PI + jitter(COLS[0], -0.6, 0.25)),
	at(captainChair(OFFICE.oxblood), COLS[0], -1.84, jitter(COLS[0], -1.85, 0.25)),
	at(captainChair(OFFICE.green), COLS[1], -1.86, jitter(COLS[1], -1.86, 0.25)),
	at(captainChair(OFFICE.oxblood), COLS[2], -1.84, jitter(COLS[2], -1.84, 0.25)),
	// the third chair shoved back from its desk
	at(captainChair(OFFICE.green), -0.22, -0.56, PI + 0.7),
	at(printerStation(), 0.28, -1.55, -PI / 2),
	at(fernPot(7, 1.1), 0.26, -2.27),
	at(dogInBed(), -2.18, 0.14, 0.5),
	at(chesterfield(0.62, OFFICE.oxblood), -2.12, -0.5, PI / 2),
	at(fernPot(9, 0.85), -1.62, 0.25),
	// story: the middle chair knocked over backwards; the keyboard yanked off the end desk, cable and all
	at(lay(captainChair(OFFICE.oxblood), -PI / 2 + 0.1, 0.12), -1.12, -0.36, 0.6),
	at(yankedKeyboard(51, [-0.02, 0.375, -0.36]), -0.62, -0.44, 0)
];

/** The director's study: the partners' desk, bookcase, globe bar, club chair; the shredder and award story. */
const cornerOffice = (): Object3D[] => [
	rugAt(1.3, 1.0, persian('#1f3a4a', '#6a1a1a', '#c9a04a', '#e9dcc0', '#0e1820', 23), 1.55, -1.0),
	at(directorDesk(), 1.5, -1.7),
	at(captainChair(OFFICE.oxblood, OFFICE.walnut), 1.5, -2.13, jitter(1.5, -2.13, 0.15)),
	// its big boards cast; books, bars and mouldings do not
	...trimCasters([at(glazedBookcase(0.9, 0.9, 0.3, 21), 0.68, -1.3, PI / 2)], 0.5),
	at(globeBar(), 2.2, -1.2, -0.5),
	at(chesterfield(0.62, OFFICE.oxblood), 2.12, -0.3, Math.atan2(1.5 - 2.12, -1.0 + 0.3)),
	at(fernPot(17), 2.28, -2.28),
	// story: the shredder jammed on a half-fed letter; the award knocked off its plinth onto the rug
	at(jammedShredder(61), 0.86, -2.25, 0.3),
	at(brokenAward(71), 1.1, -0.72, 0, F + 0.012)
];

/** The mess: kitchenette, fridge, automat, foosball, the birthday table; the mug and cake story. */
const breakRoom = (): Object3D[] => [
	at(fridge(), -2.28, 0.68),
	// along the left wall; local x runs toward -z: sink under the sign, espresso under the cupboard
	at(kitchenette(1.5, -0.25, 0.45, 0.5, -0.6), -2.33, 1.65, PI / 2),
	at(automat(), -1.6, 0.71, jitter(-1.6, 0.71, 0.04)),
	at(foosball(), -1.52, 1.38, jitter(-1.52, 1.38, 0.08)),
	at(bistroTable(0.24, 0.36), -1.05, 2.06),
	at(birthdayCake(3), -1.05, 2.06, 0.3, F + 0.36),
	at(bentwood(), -1.42, 2.14, Math.atan2(0.37, -0.08)),
	at(bentwood(), -0.72, 1.8, Math.atan2(-0.33, 0.26)),
	at(bentwood(), -0.86, 2.38, Math.atan2(-0.19, -0.32)),
	// story: a mug smashed in front of the espresso machine; a slice of the cake dropped face down
	at(smashedMug(81), -2.02, 1.1),
	at(droppedCake(31), -0.72, 2.28)
];

/** The board room: the strewn table, chairs, the chart on its easel, the glass board; the glass and papers story. */
const meetingRoom = (): Object3D[] => [
	at(boardTable(1.4, 0.56), 1.05, 1.62),
	...[0.6, 1.05, 1.5].flatMap((x, i) => [
		at(
			captainChair(i % 2 ? OFFICE.oxblood : OFFICE.green, OFFICE.mahogany),
			x,
			1.18,
			jitter(x, 1.18, 0.25)
		),
		at(
			captainChair(i % 2 ? OFFICE.green : OFFICE.oxblood, OFFICE.mahogany),
			x,
			2.06,
			PI + jitter(x, 2.06, 0.25)
		)
	]),
	at(laptop(0.3, 0, 501, 'board-laptop-1'), 0.62, 1.47, PI + 0.15, TABLE),
	at(laptop(0.25, 1, 502, 'board-laptop-2'), 1.48, 1.79, -0.12, TABLE),
	at(conferencePhone(), 1.12, 1.6, 0.3, TABLE),
	at(takeaway(OFFICE.oxblood), 1.28, 1.44, 0, TABLE),
	at(takeaway(OFFICE.green), 0.42, 1.76, 0, TABLE),
	at(mug(OFFICE.cream), 1.68, 1.5, 0.4, TABLE),
	at(mug(OFFICE.green), 0.78, 1.82, 2.2, TABLE),
	at(papers(77, 4), 1.24, 1.84, 0.3, TABLE),
	at(screenEasel(0.76, 0.42), 1.9, 0.76, jitter(1.9, 0.76, 0.06)),
	at(glassBoard(0.72, 0.42), 2.28, 1.56, -PI / 2 + 0.3),
	at(arcLamp(1.0, 0.8), 2.3, 2.3, Math.atan2(1.05 - 2.3, 1.62 - 2.3)),
	at(sideboard(0.7, 27), -0.3, 1.85, PI / 2),
	at(fernPot(29), -0.28, 2.32),
	// story: a glass knocked over by an open laptop on the table; papers dropped on the floor
	at(spiltGlass(101), 0.92, 1.78, 0.15, TABLE),
	at(droppedPapers(7, OFFICE.claret), 0.3, 2.25)
];

/**
 * Point lights (six, shadowless, tight): the desk island's banker's lamps, the director's banker's
 * lamp, the marquee sign, the birthday candles, the arc lamp over the board table, the chart screen.
 */
const LAMPS: Lamp[] = [
	{ at: [-1.24, F + 0.62, -1.22], scale: 0.55, color: '#ffd9a0', distance: 2.0 },
	{ at: [1.12, F + 0.55, -1.56], scale: 0.5, color: '#ffd890', distance: 1.8 },
	{ at: [-2.2, F + 0.95, 2.0], scale: 0.45, color: '#ffc070', distance: 1.5 },
	{ at: [-1.05, F + 0.5, 2.06], scale: 0.3, color: '#ffc070', distance: 1.0 },
	{ at: [1.42, F + 0.58, 1.82], scale: 0.75, color: '#ffcf90', distance: 2.0 },
	{ at: [1.9, F + 0.68, 1.0], scale: 0.4, color: '#8fbfff', distance: 1.4 }
];

/**
 * Perf trim: only parts at least `min` across (in the world) cast shadows; small parts' shadows
 * cost shadow-pass triangles every time a wall folds and hardly show. Returns the pieces.
 */
const trimCasters = (pieces: Object3D[], min = 0.16): Object3D[] => {
	const box = new Box3();
	const size = new Vector3();
	for (const o of pieces) {
		o.updateMatrixWorld(true);
		o.traverse((c) => {
			const m = c as Mesh;
			if (!m.isMesh || !m.castShadow) return;
			box.setFromObject(m).getSize(size);
			if (Math.max(size.x, size.y, size.z) < min) m.castShadow = false;
		});
	}
	return pieces;
};

/** The same trim for wall pieces, which only need their big parts (pilasters, frames) to cast. */
const trimHang = (hang: NonNullable<HouseDressing['hang']>): NonNullable<HouseDressing['hang']> => {
	for (const hs of Object.values(hang))
		trimCasters(
			(hs ?? []).map((h) => h.o),
			0.3
		);
	return hang;
};

/** The office's dressing of the house. */
const house = (): HouseDressing => {
	resetOffice();
	return {
		rooms: officeRooms(),
		holes: {
			0: [
				[-2.35, -1.55, 0.42, 1.28],
				[0.72, 2.32, 0.2, 1.3]
			]
		},
		hang: trimHang({
			0: [
				{ o: factoryWindow(0.8, 0.86), along: -1.95, y: 0.42, out: -0.05 },
				{ o: ironPilaster(1.5), along: -1.42, y: 0 },
				// a brass ceiling fan on an iron bracket off the column, over the desks
				{ o: ceilingFan(), along: -1.42, y: 0 },
				{ o: firmPlaque(0.6), along: -0.75, y: 1.12 },
				{ o: gearClock(0.15), along: -0.75, y: 0.62 },
				{ o: ironPilaster(1.5), along: -0.08, y: 0 },
				{ o: edisonSconce(), along: 0.22, y: 0.9 },
				{ o: factoryWindow(1.6, 1.1), along: 1.52, y: 0.2, out: -0.05 }
			],
			1: [
				{ o: pennyFarthing(), along: -1.85, y: 0.45 },
				{ o: pneumaticTubes(1.1), along: -0.85, y: 0 },
				{ o: edisonSconce(), along: 0.0, y: 0.9 },
				{ o: marqueeSign(), along: 1.95, y: 0.8 },
				{
					o: bunting(
						1.9,
						[OFFICE.oxblood, OFFICE.mustard, OFFICE.green, '#f1e4cc', OFFICE.navy],
						4
					),
					along: 1.5,
					y: 1.36
				}
			],
			3: [{ o: framedBlueprint(0.36, 0.46, 15), along: -1.0, y: 0.5 }],
			4: [
				{ o: blueprintBoard(0.6, 0.34, 5), along: -1.55, y: 0.66 },
				{ o: framedBlueprint(0.3, 0.38, 13), along: -2.1, y: 0.42, side: -1 }
			],
			6: [{ o: framedBlueprint(0.24, 0.3, 12), along: -1.9, y: 0.46 }],
			9: [{ o: framedBlueprint(0.26, 0.32, 16), along: 1.9, y: 0.45 }],
			11: [
				{ o: framedScreen(0.3, 0.18, 3, 5, 'mess-screen'), along: 1.9, y: 0.5 },
				{ o: framedBlueprint(0.3, 0.38, 14), along: 1.85, y: 0.42, side: -1 }
			]
		}),
		exterior: {
			brick: matte('#ffffff', bricks(), 0.85),
			plinth: matte('#3a3a3c', undefined, 0.9),
			shell: matte('#e2d6bc'),
			inner: matte('#efe6d4'),
			cap: matte('#2a3530', undefined, 0.6)
		},
		table: benchTop(),
		base: wood('#3a1e10'),
		baseTrim: brass(),
		furniture: trimCasters([
			...openPlan(),
			...cornerOffice(),
			...breakRoom(),
			...meetingRoom(),
			...bench()
		]),
		lamps: LAMPS
	};
};

/** Day: warm daylight through the iron windows. Night: after hours, moonlit blue windows, banker's lamps, Edison bulbs and screens. */
const mood: LookTheme['mood'] = (m, v) => {
	if (m === 'cozy') {
		Object.assign(v.key, { intensity: 3.0, elevation: 44, color: '#fff0dc', softness: 4 });
		Object.assign(v.fill, { intensity: 0.32, sky: '#dce2e8', ground: '#7a5a40' });
		v.env.intensity = 0.5;
		Object.assign(v.rim, { intensity: 0.5, color: '#fff0dc' });
		Object.assign(v.lamp, { intensity: 1.2, color: '#ffd6a0' });
		Object.assign(v.bloom, { intensity: 0.4, threshold: 0.92 });
		Object.assign(v.grade, { saturation: 0.14, contrast: 0.12, vignette: 0.35 });
		Object.assign(v.film, {
			floor: '#1e1a16',
			shadows: '#4a6a7a',
			highlights: '#ffe0b0',
			split: 0.12
		});
		v.background = '#16120c';
		return;
	}
	Object.assign(v.key, { intensity: 0.6, azimuth: -60, elevation: 30, color: '#7f8fc8' });
	Object.assign(v.fill, { intensity: 0.16, sky: '#2e3a5a', ground: '#1a1410' });
	v.env.intensity = 0.2;
	Object.assign(v.rim, { intensity: 0.7, color: '#8fa8e0' });
	Object.assign(v.lamp, { intensity: 3.6, color: '#ffb870' });
	Object.assign(v.bloom, { intensity: 0.85, threshold: 0.75 });
	Object.assign(v.grade, { saturation: 0.06, contrast: 0.12, vignette: 0.55 });
	Object.assign(v.film, {
		floor: '#12100e',
		shadows: '#36508a',
		highlights: '#ffb878',
		split: 0.24
	});
	v.background = '#07060a';
};

/** The steampunk office theme. */
export const office: LookTheme = {
	id: 'office',
	// SPIKE-007: the first-person room title
	roomTitle: {
		font: "'Cinzel', Georgia, serif",
		color: '#f2e3c2',
		shadow: '0 2px 0 rgba(90, 20, 20, 0.9), 0 3px 10px rgba(0, 0, 0, 0.7)',
		spacing: 0.12,
		upper: true,
		entrance: 'stamp',
		ornament: '⚙'
	},
	name: 'Steampunk office',
	house,
	cast: officeCast,
	people: {
		ashby: { name: 'Sam Ashby', role: 'head of IT' },
		wren: { name: 'Ms Wren', role: 'the CEO' },
		pell: { name: 'Mr Pell', role: 'the CFO' },
		hartley: { name: 'Jo Hartley', role: 'the intern' },
		finch: { name: 'Mr Finch', role: 'facilities manager' },
		bramble: { name: 'Mrs Bramble', role: 'office manager' }
	},
	mood,
	effects: { ambient: { hooks: [printing, officeLife] } }
};
