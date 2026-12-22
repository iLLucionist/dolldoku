/**
 * SPIKE-002 round 4b (throwaway): the modern office theme, a creative agency ("Fika & Co.") built
 * as an architect's model on a cutting mat on a maple desk. Same house, same figure prototype, same
 * photographed-miniature light; only the dressing changes. Four rooms, each with its own identity
 * and neighbours apart in hue and value even from straight above (the light rooms, open plan and
 * meeting room, sit diagonally, as in the Victorian house):
 * - OPEN PLAN (light, warm; converted warehouse): painted white brick with black skirting, honey oak
 *   boards; an island of six desks, each with a life (photos, a duck, a robot, headphones, toy
 *   bricks, sticky notes on monitors) round a coral felt divider; a living plant wall with the
 *   studio's logo, a city window, a bike on the wall, a mood board, a corgi asleep in its bed.
 * - CORNER OFFICE (dark, cool; the boss): petrol grasscloth over walnut slats, walnut herringbone,
 *   a mid-century rug; a panoramic window onto the city at dusk, a walnut executive desk, an open
 *   bookshelf with the award, a globe bar standing open, a cognac lounge chair.
 * - BREAK ROOM (mid, warm; 1970s): avocado wallpaper with Panton orbs over burnt-orange metro
 *   tiles, a caramel-and-cream chequered floor; a foosball table, a red vending machine, a neon
 *   coffee sign, bunting, a mint kitchenette, a cream fridge, and a birthday cake with a slice gone.
 * - MEETING ROOM (light, cool-pink; glass-walled): glazed partitions, dusty-rose carpet tiles; a
 *   long oak table strewn with laptops, cups and a conference phone, the quarter's crashing revenue
 *   chart on a screen trolley, a whiteboard on castors full of drawings, an arc lamp.
 * Story props (two a room, seeded): a task chair knocked over and a keyboard yanked off a desk; a
 * jammed shredder and the award knocked off its plinth; a smashed mug and a slice of birthday cake
 * dropped face down; a glass spilt by an open laptop and papers dropped on the floor.
 * The cast: theme-office-cast.ts; the desk round the model: theme-office-bench.ts.
 */
import type { Object3D } from 'three';
import { plant } from './furniture.ts';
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
import { fabric, painted, wood } from './kit.ts';
import { droppedPapers, jitter, lay } from './story.ts';
import { checker, metro, tiled } from './textures.ts';
import type { LookTheme } from './themes.ts';
import { bench, benchTop } from './theme-office-bench.ts';
import { officeCast } from './theme-office-cast.ts';
import {
	arcLamp,
	bossDesk,
	brokenAward,
	corkBoard,
	credenza,
	feltHexes,
	fiddleLeaf,
	fridge,
	jammedShredder,
	kitchenette,
	laptop,
	loungeChair,
	meetingTable,
	mug,
	OFFICE,
	openShelf,
	ottoman,
	papers,
	printFrame,
	shellChair,
	smashedMug,
	spiltGlass,
	taskChair,
	tulipTable
} from './theme-office-kit.ts';
import {
	beanBag,
	birthdayCake,
	bunting,
	cityWindow,
	conferencePhone,
	divider,
	dogInBed,
	droppedCake,
	foosball,
	globeBar,
	lifeDesk,
	mobileWhiteboard,
	moodBoard,
	neonSign,
	plantWall,
	screenTrolley,
	takeaway,
	vendingMachine,
	wallBike,
	yankedKeyboard
} from './theme-office-props.ts';
import {
	carpetTiles,
	glazing,
	grasscloth,
	midRug,
	orbs,
	resetOffice,
	slats,
	whiteBrick
} from './theme-office-tex.ts';

const PI = Math.PI;
const PRINTS = [OFFICE.coral, OFFICE.teal, OFFICE.mustard, OFFICE.navy];
/** Top of the meeting table. */
const TABLE = F + 0.368;
/** The open-plan desks: width, depth, the three columns and the two rows (sitters toward +z, then -z). */
const DW = 0.54;
const DD = 0.42;
const COLS = [-1.8, -1.24, -0.68];
const ROW_A = -0.99;
const ROW_B = -1.45;

/** The four rooms: same footprints as the Victorian house, office finishes. */
const officeRooms = (): HouseDressing['rooms'] => [
	{
		name: 'OPEN PLAN',
		x: [-2.5, 0.5],
		z: [-2.5, 0.5],
		paper: whiteBrick(),
		floor: () => plankFloor(5, 34, 70, 3, 3, 10),
		style: {
			dado: 0,
			wains: painted(OFFICE.black, undefined, 0.35),
			trim: painted(OFFICE.black, undefined, 0.35),
			pediment: false
		}
	},
	{
		name: 'CORNER OFFICE',
		x: [0.5, 2.5],
		z: [-2.5, 0.5],
		paper: grasscloth('#24495a', 2),
		floor: () => parquet(12, 22, 26, 2, 3, 0.6),
		style: {
			dado: 0.36,
			wains: painted('#ffffff', slats(OFFICE.walnut, '#1e120a', 5, 4), 0.5),
			trim: wood(OFFICE.walnut),
			pediment: false
		}
	},
	{
		name: 'BREAK ROOM',
		x: [-2.5, -0.5],
		z: [0.5, 2.5],
		paper: orbs(OFFICE.avocado, [OFFICE.burnt, '#e9b04a', OFFICE.brown, '#f1e4cc']),
		floor: () =>
			boxFloor(
				painted('#ffffff', tiled(checker(8, '#ecdcbc', '#9a5a2e'), 2, 2), 0.3),
				painted(OFFICE.brown)
			),
		style: {
			dado: 0.4,
			wains: painted('#ffffff', metro('#d9783a', '#7a3a1a'), 0.2),
			trim: painted(OFFICE.brown, undefined, 0.35),
			pediment: false
		}
	},
	{
		name: 'MEETING ROOM',
		x: [-0.5, 2.5],
		z: [0.5, 2.5],
		paper: glazing(),
		floor: () =>
			boxFloor(
				fabric('#ffffff', tiled(carpetTiles('#cf9a90', OFFICE.navy, 8, 17, 0.12), 3, 2)),
				painted('#6a3a36')
			),
		style: {
			dado: 0.1,
			wains: painted(OFFICE.navy, undefined, 0.5),
			trim: painted(OFFICE.black, undefined, 0.35),
			pediment: false
		}
	}
];

/** The open plan: the desk island, its chairs, the dog, a bean bag, the credenza; the chair and keyboard story. */
const openPlan = (): Object3D[] => [
	...COLS.flatMap((x, i) => [
		at(lifeDesk(DW, DD, 31 + i, i !== 2), x, ROW_A),
		at(lifeDesk(DW, DD, 41 + i), x, ROW_B, PI)
	]),
	at(divider(COLS.length * (DW + 0.02), OFFICE.coral, 3), COLS[1], (ROW_A + ROW_B) / 2),
	at(taskChair(OFFICE.coral), COLS[0], -0.6, PI + jitter(COLS[0], -0.6, 0.25)),
	at(taskChair(OFFICE.teal), COLS[0], -1.85, jitter(COLS[0], -1.85, 0.25)),
	at(taskChair(OFFICE.navy), COLS[1], -1.86, jitter(COLS[1], -1.86, 0.25)),
	at(taskChair(OFFICE.rose), COLS[2], -1.84, jitter(COLS[2], -1.84, 0.25)),
	// the third chair shoved back from its desk
	at(taskChair(OFFICE.mustard), -0.22, -0.56, PI + 0.7),
	at(credenza(1.0, 13), 0.33, -1.5, -PI / 2),
	at(fiddleLeaf(7), 0.26, -2.27),
	at(dogInBed(), -2.18, 0.14, 0.5),
	at(beanBag(OFFICE.coral), -2.12, -0.46, 0.4),
	at(plant(9, 0.9, '#e9e3d6'), -1.62, 0.25),
	// story: the middle chair knocked over backwards; the keyboard yanked off the end desk, cable and all
	at(lay(taskChair(OFFICE.teal), -PI / 2 + 0.1, 0.12), -1.12, -0.36, 0.6),
	at(yankedKeyboard(51, [-0.02, 0.375, -0.36]), -0.62, -0.44, 0)
];

/** The corner office: window desk, shelf, globe bar, lounge corner; the shredder and award story. */
const cornerOffice = (): Object3D[] => [
	rugAt(1.3, 1.0, midRug('#1f4652', OFFICE.mustard, '#c4552f', '#efe4cc'), 1.55, -1.0),
	at(bossDesk(OFFICE.mustard), 1.5, -1.7),
	at(taskChair('#3a2a22'), 1.5, -2.13, jitter(1.5, -2.13, 0.15)),
	at(openShelf(0.9, 0.86, 21), 0.66, -1.3, PI / 2),
	at(globeBar(), 2.2, -1.2, -0.5),
	at(loungeChair(OFFICE.cognac), 2.12, -0.3, Math.atan2(1.5 - 2.12, -1.0 + 0.3)),
	at(ottoman(OFFICE.cognac), 1.86, -0.62, 0.3),
	at(fiddleLeaf(17), 2.28, -2.28),
	// story: the shredder jammed on a half-fed letter; the award knocked off its plinth onto the rug
	at(jammedShredder(61), 0.86, -2.25, 0.3),
	at(brokenAward(71), 1.1, -0.72, 0, F + 0.012)
];

/** The break room: kitchenette, fridge, vending machine, foosball, the birthday table; the mug and cake story. */
const breakRoom = (): Object3D[] => [
	at(fridge(), -2.28, 0.68),
	// along the left wall; local x runs toward -z: sink under the neon, coffee under the cupboard
	at(kitchenette(1.5, -0.25, 0.45, 0.5, -0.6), -2.33, 1.65, PI / 2),
	at(vendingMachine(), -1.6, 0.71, jitter(-1.6, 0.71, 0.04)),
	at(foosball(), -1.52, 1.38, jitter(-1.52, 1.38, 0.08)),
	at(tulipTable(0.24, 0.36), -1.05, 2.06),
	at(birthdayCake(3), -1.05, 2.06, 0.3, F + 0.36),
	at(shellChair(OFFICE.coral), -1.42, 2.14, Math.atan2(0.37, -0.08)),
	at(shellChair(OFFICE.teal), -0.72, 1.8, Math.atan2(-0.33, 0.26)),
	at(shellChair(OFFICE.mustard), -0.86, 2.38, Math.atan2(-0.19, -0.32)),
	// story: a mug smashed in front of the coffee machine; a slice of the cake dropped face down
	at(smashedMug(81), -2.02, 1.1),
	at(droppedCake(31), -0.72, 2.28)
];

/** The meeting room: the strewn table, chairs, the chart on its trolley, the whiteboard; the glass and papers story. */
const meetingRoom = (): Object3D[] => [
	at(meetingTable(1.4, 0.56), 1.05, 1.62),
	...[0.6, 1.05, 1.5].flatMap((x, i) => [
		at(taskChair(i % 2 ? OFFICE.rose : OFFICE.navy), x, 1.18, jitter(x, 1.18, 0.25)),
		at(taskChair(i % 2 ? OFFICE.navy : OFFICE.rose), x, 2.06, PI + jitter(x, 2.06, 0.25))
	]),
	at(laptop(0.3), 0.62, 1.47, PI + 0.15, TABLE),
	at(laptop(0.25), 1.48, 1.79, -0.12, TABLE),
	at(conferencePhone(), 1.12, 1.6, 0.3, TABLE),
	at(takeaway(OFFICE.burnt), 1.28, 1.44, 0, TABLE),
	at(takeaway(OFFICE.teal), 0.42, 1.76, 0, TABLE),
	at(mug(OFFICE.coral), 1.68, 1.5, 0.4, TABLE),
	at(mug('#f3efe6'), 0.78, 1.82, 2.2, TABLE),
	at(papers(77, 4), 1.24, 1.84, 0.3, TABLE),
	at(screenTrolley(0.76, 0.42), 1.9, 0.76, jitter(1.9, 0.76, 0.06)),
	at(mobileWhiteboard(0.72, 0.42), 2.28, 1.56, -PI / 2 + 0.3),
	at(arcLamp(1.0, 0.8), 2.3, 2.3, Math.atan2(1.05 - 2.3, 1.62 - 2.3)),
	at(credenza(0.7, 27), -0.3, 1.85, PI / 2),
	at(fiddleLeaf(29), -0.28, 2.32),
	// story: a glass knocked over by an open laptop on the table; papers dropped on the floor
	at(spiltGlass(101), 0.92, 1.78, 0.15, TABLE),
	at(droppedPapers(7, OFFICE.mustard), 0.3, 2.25)
];

/**
 * Point lights (six): the open-plan monitors, the executive's desk lamp, the neon, the birthday
 * candles, the arc lamp over the meeting table, the chart screen.
 */
const LAMPS: Lamp[] = [
	{ at: [-1.24, F + 0.65, -1.22], scale: 0.55, color: '#e6efff', distance: 2.4 },
	{ at: [1.25, F + 0.6, -1.76], scale: 0.5, distance: 2.2 },
	{ at: [-2.2, F + 0.95, 2.0], scale: 0.5, color: '#ff7ab8', distance: 1.8 },
	{ at: [-1.05, F + 0.5, 2.06], scale: 0.3, color: '#ffc070', distance: 1.2 },
	{ at: [1.42, F + 0.56, 1.82], scale: 0.8, distance: 2.4 },
	{ at: [1.9, F + 0.68, 1.0], scale: 0.45, color: '#8fbfff', distance: 1.6 }
];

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
		hang: {
			0: [
				{ o: cityWindow(0.8, 0.86), along: -1.95, y: 0.42, out: -0.05 },
				{ o: plantWall(1.6, 0.95, 5), along: -0.5, y: 0.12 },
				{ o: cityWindow(1.6, 1.1), along: 1.52, y: 0.2, out: -0.05 }
			],
			1: [
				{ o: wallBike(OFFICE.teal), along: -1.85, y: 0.45 },
				{ o: moodBoard(0.8, 0.5), along: -0.7, y: 0.6 },
				{ o: neonSign(), along: 1.95, y: 0.72 },
				{
					o: bunting(1.9, [OFFICE.coral, OFFICE.mustard, OFFICE.teal, '#f1e4cc', OFFICE.rose], 4),
					along: 1.5,
					y: 1.36
				}
			],
			3: [{ o: printFrame(0.36, 0.46, 15, PRINTS), along: -1.0, y: 0.5 }],
			4: [
				{
					o: feltHexes([OFFICE.coral, OFFICE.mustard, OFFICE.teal, '#e9e1d0'], 5),
					along: -1.5,
					y: 0.5
				},
				{ o: printFrame(0.3, 0.38, 13, PRINTS), along: -2.1, y: 0.42, side: -1 }
			],
			6: [{ o: printFrame(0.24, 0.3, 12, PRINTS), along: -1.9, y: 0.46 }],
			9: [{ o: printFrame(0.26, 0.32, 16, PRINTS), along: 1.9, y: 0.45 }],
			11: [
				{ o: corkBoard(0.36, 0.26), along: 1.9, y: 0.45 },
				{ o: printFrame(0.3, 0.38, 14, PRINTS), along: 1.85, y: 0.42, side: -1 }
			]
		},
		exterior: {
			brick: painted('#ffffff', slats('#3b3f42', '#22252a', 8, 9), 0.8),
			plinth: painted('#9a968e', undefined, 0.9),
			shell: painted('#eeebe4', undefined, 0.8),
			inner: painted('#f4f1ea', undefined, 0.8),
			cap: painted('#2a2c30', undefined, 0.6)
		},
		table: benchTop(),
		base: wood('#d9b98c', undefined, 0.3),
		baseTrim: wood('#c4a072', undefined, 0.3),
		furniture: [...openPlan(), ...cornerOffice(), ...breakRoom(), ...meetingRoom(), ...bench()],
		lamps: LAMPS
	};
};

/** Day: bright, neutral window daylight. Night: after hours, city blue through the windows, desk lamps, neon and screens. */
const mood: LookTheme['mood'] = (m, v) => {
	if (m === 'cozy') {
		Object.assign(v.key, { intensity: 3.0, elevation: 44, color: '#fff0dc', softness: 4 });
		Object.assign(v.fill, { intensity: 0.32, sky: '#d6e2f2', ground: '#7a6a58' });
		v.env.intensity = 0.5;
		Object.assign(v.rim, { intensity: 0.55, color: '#e6f0ff' });
		Object.assign(v.lamp, { intensity: 1.2, color: '#ffd6a0' });
		Object.assign(v.bloom, { intensity: 0.4, threshold: 0.92 });
		Object.assign(v.grade, { saturation: 0.16, contrast: 0.12, vignette: 0.35 });
		Object.assign(v.film, {
			floor: '#1e1e22',
			shadows: '#5a7aa8',
			highlights: '#ffe0b0',
			split: 0.1
		});
		v.background = '#16140f';
		return;
	}
	Object.assign(v.key, { intensity: 0.6, azimuth: -60, elevation: 30, color: '#6f8fd8' });
	Object.assign(v.fill, { intensity: 0.16, sky: '#2e3e6a', ground: '#15121a' });
	v.env.intensity = 0.2;
	Object.assign(v.rim, { intensity: 0.7, color: '#7fa8ff' });
	Object.assign(v.lamp, { intensity: 3.6, color: '#ffb870' });
	Object.assign(v.bloom, { intensity: 0.85, threshold: 0.75 });
	Object.assign(v.grade, { saturation: 0.04, contrast: 0.12, vignette: 0.55 });
	Object.assign(v.film, {
		floor: '#10141f',
		shadows: '#365aa8',
		highlights: '#ffb878',
		split: 0.24
	});
	v.background = '#05070d';
};

/** The modern office theme. */
export const office: LookTheme = {
	id: 'office',
	name: 'Modern office',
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
	mood
};
