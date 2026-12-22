/**
 * SPIKE-002 round 4 (throwaway): the snow theme, a Christmas ski lodge. Same house, same board,
 * same figure prototype and the same photographed-miniature light as the Victorian manor; only the
 * dressing changes. The four rooms alternate dark and light on the diagonal, and each has its own
 * hue, so neighbours differ in hue and value even from straight above:
 * - GREAT HALL (dark, warm): honey log walls over a fieldstone dado, wide dark pine boards, a red
 *   tartan rug, a fieldstone hearth with a fire, stockings and antlers, a decorated tree, leather
 *   club chairs, a polar-bear rug.
 * - BUNKROOM (light, cool): powder-blue boards over a natural pine dado, pale birch boards, a blue
 *   braided rug, a log bunk bed and a cot under patchwork quilts, a steamer trunk, wool blankets.
 * - KITCHEN (light, warm): cream folk paper with red hearts and snowflakes over a falu-red board
 *   dado, pale flagstones, a black cookstove, a painted dresser, a pine table with a gingerbread house.
 * - SKI ROOM (dark, cool): bottle-green tartan over dark stained boards, slate flagstones, skis and
 *   poles on the wall, parkas on pegs, boots under a bench, a toboggan, a woodpile.
 * The house stands on a table under cotton-wool snow felt with snowy firs around it.
 * Story props (two per room, after the Nutshell Studies): spilt cocoa by a club chair and a smashed
 * bauble with a present torn open under the tree; a burst pillow and an overturned milking stool;
 * the gingerbread house caved in and a dropped plate of biscuits; a snapped ski pole and meltwater
 * with wet boot prints leading to the kitchen.
 */
import type { Material } from 'three';
import {
	at,
	boxFloor,
	F,
	type Hang,
	type HouseDressing,
	type Lamp,
	plankFloor,
	type RoomDef,
	rugAt
} from './house.ts';
import { fabric, painted, wood } from './kit.ts';
import { jitter, lay } from './story.ts';
import { braided, gingham, ragRunner, tiled } from './textures.ts';
import type { LookTheme } from './themes.ts';
import { snowCast } from './theme-snow-cast.ts';
import {
	bearRug,
	bench,
	boots,
	bunkBed,
	burstPillow,
	christmasTree,
	coatPegs,
	cookstove,
	cot,
	crate,
	drift,
	droppedCookies,
	drySink,
	garland,
	gingerbreadHouse,
	harvestTable,
	lantern,
	logBasket,
	lodgeWindow,
	meltwater,
	milkStool,
	mug,
	patchwork,
	present,
	rusticFrame,
	skiPair,
	skiPole,
	sled,
	smashedBauble,
	snappedPole,
	snowshoes,
	snowyFir,
	spiltCocoa,
	stoneHearth,
	stumpTable,
	tornPresent,
	trunk,
	woodpile,
	wreath
} from './theme-snow-kit.ts';
import {
	boards,
	fieldstone,
	flagstone,
	folkPaper,
	logs,
	snowFelt,
	tartan,
	winterScene
} from './theme-snow-tex.ts';
import { chesterfield, dresser, kitchenChair, oilLamp } from './victorian.ts';

const pi = Math.PI;

/** A flagstone floor `w` × `d` in one stone colour, one texture repeat per world unit. */
const stoneFloor = (base: string, grout: string, seed: number, w: number, d: number): Material[] =>
	boxFloor(
		painted('#ffffff', tiled(flagstone(base, grout, seed), w, d), 0.7),
		painted(grout, undefined, 0.8)
	);

/** The lodge's four rooms (index order and footprints fixed by `HouseDressing`). */
const lodgeRooms = (): RoomDef[] => [
	{
		name: 'GREAT HALL',
		x: [-2.5, 0.5],
		z: [-2.5, 0.5],
		paper: logs('#9a6232', '#d8c8a8', 11),
		floor: () => plankFloor(5, 24, 26, 3, 3, 6),
		style: {
			dado: 0.3,
			wains: painted('#ffffff', fieldstone(3), 0.85),
			trim: wood('#3a2414', undefined, 0.6),
			pediment: false
		}
	},
	{
		name: 'BUNKROOM',
		x: [0.5, 2.5],
		z: [-2.5, 0.5],
		paper: boards('#b6cde0', 21, 5),
		floor: () => plankFloor(17, 38, 68, 2, 3, 9),
		style: {
			dado: 0.36,
			wains: wood('#ffffff', boards('#d8b884', 22, 5), 0.5),
			trim: painted('#f3efe6', undefined, 0.45),
			pediment: false
		}
	},
	{
		name: 'KITCHEN',
		x: [-2.5, -0.5],
		z: [0.5, 2.5],
		paper: folkPaper('#f3e6c4', '#b8322a', '#5a8a6a'),
		floor: () => stoneFloor('#d6cdb8', '#9c9282', 31, 2, 2),
		style: {
			dado: 0.4,
			wains: painted('#ffffff', boards('#a8342a', 33, 5), 0.5),
			trim: painted('#efe4c8', undefined, 0.45),
			pediment: false
		}
	},
	{
		name: 'SKI ROOM',
		x: [-0.5, 2.5],
		z: [0.5, 2.5],
		paper: tartan('#1f3d2c', '#13261c', '#2a3a6a', '#c4201c'),
		floor: () => stoneFloor('#4a5058', '#24272c', 41, 3, 2),
		style: {
			dado: 0.45,
			wains: wood('#ffffff', boards('#5a3a24', 43, 4), 0.6),
			trim: wood('#24160c', undefined, 0.6),
			pediment: false
		}
	}
];

/** The lodge: rooms, windows, wall dressing, furniture and story props, and six lamps. */
const house = (): HouseDressing => {
	const rs = lodgeRooms();
	const [hall, bunk, kitchen] = rs;
	const plaid = fabric('#ffffff', tartan('#9a1c1c', '#5a0e10', '#1f3d2c', '#e0c060'), true);
	const blueCheck = fabric('#ffffff', gingham('#2a4a8a'), true);
	const redCheck = fabric('#ffffff', gingham('#b8322a'), true);
	const picture = (seed: number): Material => painted('#ffffff', winterScene(seed), 0.5);
	const quilts = {
		a: patchwork(['#b8322a', '#efe6d2', '#2a4a8a', '#e0b030', '#2f6a3a']),
		b: patchwork(['#2a4a8a', '#b6cde0', '#efe6d2', '#b8322a']),
		c: patchwork(['#2f6a3a', '#efe6d2', '#b8322a', '#9a6232'])
	};

	const hang: Partial<Record<number, Hang[]>> = {
		// back wall: the bunkroom window
		0: [
			{
				o: lodgeWindow(0.5, 0.6, {
					frame: painted('#2a4a6a', undefined, 0.4),
					trim: bunk.style.trim,
					curtain: blueCheck,
					sill: 0.55
				}),
				along: 2.05,
				y: 0.55,
				out: -0.05
			}
		],
		// left wall: the hall window, snowshoes, the kitchen window over the dry sink
		1: [
			{
				o: lodgeWindow(0.6, 0.6, {
					frame: painted('#5a1a14', undefined, 0.4),
					trim: hall.style.trim,
					curtain: plaid,
					sill: 0.55
				}),
				along: -1.15,
				y: 0.55,
				out: -0.05
			},
			{ o: snowshoes(), along: 0.0, y: 0.42 },
			{
				o: lodgeWindow(0.5, 0.53, {
					frame: painted('#2f6a3a', undefined, 0.4),
					trim: kitchen.style.trim,
					curtain: redCheck,
					cafe: true,
					sill: 0.62
				}),
				along: 2.0,
				y: 0.62,
				out: -0.05
			}
		],
		// interior: a winter view in the hall, a picture by the bunks, a wreath in the kitchen,
		// parkas on pegs in the ski room, a rail for the ski tips
		4: [
			{ o: rusticFrame(0.32, 0.24, picture(61)), along: -1.2, y: 0.5 },
			{ o: rusticFrame(0.26, 0.2, picture(62)), along: -1.2, y: 0.5, side: -1 }
		],
		6: [{ o: rusticFrame(0.36, 0.26, picture(63)), along: -1.9, y: 0.46 }],
		9: [{ o: garland(1.1, 0.05, 13), along: 1.9, y: 0.88, side: -1 }],
		11: [
			{ o: wreath(17), along: 1.95, y: 0.42 },
			{
				o: coatPegs(0.96, [
					['#b8322a', '#efe6d2'],
					['#4a6a3a', '#3a2418'],
					['#1d2440', '#e0b030']
				]),
				along: 1.9,
				y: 0.7,
				side: -1
			}
		]
	};

	const furniture = [
		// GREAT HALL: honey logs, fieldstone, dark pine, red tartan, oxblood leather, fir and gold
		rugAt(1.5, 1.1, tartan('#8a1c1c', '#4a0c0e', '#1f3d2c', '#e0c060'), -1.0, -1.15),
		at(stoneHearth(painted('#ffffff', fieldstone(5), 0.85)), -1.0, -2.37),
		at(bearRug(7), -1.0, -1.5, 0, F + 0.012),
		at(logBasket(3), -1.82, -2.2),
		at(chesterfield(0.62, '#6a2e16', 0.52), -1.85, -1.2, 2.35 + jitter(-1.85, -1.2)),
		at(chesterfield(0.62, '#5a2412', 0.52), -0.2, -1.05, -2.25 + jitter(-0.2, -1.05)),
		at(stumpTable(), -1.0, -0.75),
		at(mug('#b8322a'), -1.05, -0.74, 0.4, F + 0.28),
		at(christmasTree(1.05, 19), 0.12, -2.1),
		at(present(0.14, 0.1, 0.12, '#b8322a', '#e0c060'), -0.12, -1.82, 0.3),
		at(present(0.1, 0.14, 0.1, '#2a4a8a', '#f2ede2'), 0.32, -1.78, -0.2),
		at(present(0.18, 0.07, 0.14, '#e0c060', '#b8322a'), 0.1, -1.72, 0.1),
		// story: cocoa spilt by the club chair; a bauble smashed and a present torn open under the tree
		at(spiltCocoa(9), -0.55, -0.55, 0, F + 0.012),
		at(smashedBauble(4), 0.0, -1.56),
		at(tornPresent(6), 0.3, -1.4, -0.4),

		// BUNKROOM: powder blue, birch, patchwork, a red-and-cream point blanket
		rugAt(
			0.85,
			0.85,
			braided(['#2a4a8a', '#efe6d2', '#b6cde0', '#b8322a', '#2a4a8a']),
			1.45,
			-1.05
		),
		at(bunkBed(0.95, [quilts.a, quilts.b]), 1.05, -2.2),
		at(trunk(), 1.05, -1.72, jitter(1.05, -1.72)),
		at(crate(), 2.32, -1.92),
		at(lantern(), 2.32, -1.92, 0, F + 0.28),
		at(cot(0.9, quilts.c), 2.2, -0.95),
		// story: an overturned milking stool; a pillow burst, feathers everywhere
		at(lay(milkStool(), pi / 2 - 0.15, 0.2), 0.9, -0.62, 0.6),
		at(burstPillow(12), 1.5, -0.55),

		// KITCHEN: cream, falu red, pale flagstones, black iron, copper, a painted dresser
		rugAt(
			0.62,
			0.36,
			ragRunner(['#b8322a', '#efe6d2', '#2f6a3a', '#8a1c1c', '#e9ddc0']),
			-1.85,
			1.2,
			pi / 2
		),
		at(cookstove(), -2.29, 1.2, pi / 2),
		at(dresser(0.7), -1.95, 0.7),
		at(drySink(), -2.35, 2.0, pi / 2),
		at(harvestTable(0.66, 0.42, redCheck), -1.3, 1.68),
		at(oilLamp('#b8322a'), -1.5, 1.62, 0, F + 0.385),
		at(kitchenChair(), -1.3, 1.32, jitter(-1.3, 1.32, 0.1)),
		at(kitchenChair(), -1.3, 2.06, pi + jitter(-1.3, 2.06, 0.1)),
		// story: the gingerbread house caved in on the table; a plate of biscuits dropped
		at(gingerbreadHouse(8), -1.15, 1.7, 0.3, F + 0.385),
		at(droppedCookies(14), -0.85, 2.18),

		// SKI ROOM: bottle-green tartan, dark boards, slate, red and blue skis, a toboggan
		...[
			['#b8322a', 1.5],
			['#c9a46a', 1.82],
			['#2a4a8a', 2.14]
		].map(([c, x]) => at(skiPair(c as string), x as number, 0.72, jitter(x as number, 0.72, 0.04))),
		...[1.36, 1.4, 2.32, 2.37].map((x, i) =>
			at(skiPole(0.78 - (i % 2) * 0.03), x, 0.66 + (i % 2) * 0.02)
		),
		at(bench(0.86), -0.32, 1.9, pi / 2),
		at(boots('#5a3420'), -0.12, 1.62, pi / 2 + jitter(-0.12, 1.62, 0.2)),
		at(boots('#2a2a30'), -0.3, 2.0, pi / 2 + jitter(-0.3, 2.0, 0.2)),
		at(lantern(), -0.32, 2.25, 0, F + 0.255),
		at(sled(), 1.25, 2.12, pi / 2 + 0.15),
		at(woodpile(23), 2.2, 2.2, pi / 2),
		// story: a ski pole snapped in two; meltwater with wet boot prints going to the kitchen door
		at(snappedPole(), 0.55, 1.3, 0.3),
		at(meltwater(5, 6), 0.55, 1.95, -0.6),

		// outside: snowy firs on the table, drifts along the walls
		...(
			[
				[-3.7, -2.3, 1.1],
				[-2.1, -3.7, 0.9],
				[-3.6, 0.9, 0.75],
				[1.1, -3.7, 0.95],
				[3.7, -3.0, 0.7],
				[3.8, 3.4, 0.5],
				[-3.4, 3.8, 0.55]
			] as [number, number, number][]
		).map(([x, z, h]) => at(snowyFir(h), x, z, jitter(x, z, 3), -0.3)),
		at(drift(4.6, 3), 0, -2.82, 0, 0),
		at(drift(4.6, 4), -2.82, 0, pi / 2, 0),
		at(drift(1.2, 5), 2.82, -1.6, pi / 2, 0),
		at(drift(1.4, 6), 1.2, 2.82, 0, 0)
	];

	// at most six point lights: the hearth, the tree, a lantern per dark corner, the stove, the table lamp
	const lamps: Lamp[] = [
		{ at: [-1.0, F + 0.22, -2.0], scale: 1.15, color: '#ff8a3a', distance: 2.8 },
		{ at: [0.12, F + 0.62, -1.9], scale: 0.45, color: '#ffc878', distance: 1.5 },
		{ at: [2.32, F + 0.42, -1.92], scale: 0.6, distance: 2.1 },
		{ at: [-2.0, F + 0.2, 1.07], scale: 0.6, color: '#ff7a2a', distance: 1.7 },
		{ at: [-1.5, F + 0.6, 1.62], scale: 0.6, distance: 2.0 },
		{ at: [-0.32, F + 0.37, 2.25], scale: 0.6, distance: 2.1 }
	];

	return {
		rooms: rs,
		hang,
		holes: {
			0: [[1.8, 2.3, 0.55, 1.15]],
			1: [
				[-1.45, -0.85, 0.55, 1.15],
				[1.75, 2.25, 0.62, 1.15]
			]
		},
		exterior: {
			brick: painted('#ffffff', logs('#7a4a26', '#cfc2a8', 51, 5), 0.85),
			plinth: painted('#ffffff', fieldstone(9, '#6a655c'), 0.85),
			shell: wood('#6a4426', undefined, 0.4),
			inner: wood('#b08a5c', undefined, 0.4),
			cap: wood('#3a2414', undefined, 0.6)
		},
		table: fabric('#ffffff', tiled(snowFelt(71), 60, 60)),
		base: painted('#2f4234', undefined, 0.6),
		baseTrim: painted('#7a1c18', undefined, 0.45),
		furniture,
		lamps
	};
};

/**
 * Snow light. Day: a low, cold, bright winter sun and a blue-white sky through the windows, light
 * bounced up off the snow, a warm interior from fires and lanterns. Night: deep blue moonlight,
 * the hearth and lanterns as the main light, a cool ink floor to the blacks.
 */
const mood: LookTheme['mood'] = (m, v) => {
	if (m === 'cozy') {
		Object.assign(v.key, { intensity: 3.0, elevation: 30, color: '#eef3ff', softness: 4 });
		Object.assign(v.fill, { intensity: 0.32, sky: '#d6e4f7', ground: '#9aa3b2' });
		v.env.intensity = 0.48;
		Object.assign(v.rim, { intensity: 0.7, color: '#e2edff' });
		Object.assign(v.lamp, { intensity: 1.9, color: '#ffb060' });
		Object.assign(v.bloom, { intensity: 0.5, threshold: 0.88 });
		Object.assign(v.grade, { saturation: 0.06, contrast: 0.1, vignette: 0.38 });
		Object.assign(v.film, {
			floor: '#1e2430',
			shadows: '#6a8ac0',
			highlights: '#ffd8a8',
			split: 0.15
		});
		v.background = '#243042';
	} else {
		Object.assign(v.key, { intensity: 0.7, azimuth: -60, elevation: 40, color: '#8fb0ff' });
		Object.assign(v.fill, { intensity: 0.16, sky: '#34467a', ground: '#1a1c28' });
		v.env.intensity = 0.18;
		Object.assign(v.rim, { intensity: 0.75, color: '#9fbaff' });
		Object.assign(v.lamp, { intensity: 4.4, color: '#ff9440' });
		Object.assign(v.bloom, { intensity: 0.85, threshold: 0.76 });
		Object.assign(v.grade, { saturation: 0, contrast: 0.12, vignette: 0.6 });
		Object.assign(v.film, {
			floor: '#121a2c',
			shadows: '#3a5aa8',
			highlights: '#ffae66',
			split: 0.26
		});
		v.background = '#060a14';
	}
};

/** The Christmas lodge theme. */
export const snow: LookTheme = {
	id: 'snow',
	name: 'Christmas lodge',
	house,
	cast: snowCast,
	people: {
		ashby: { name: 'Colonel Ashby', role: 'the retired guide' },
		wren: { name: 'Lady Wren', role: 'the lodge owner' },
		pell: { name: 'Mr Pell', role: 'the butler' },
		hartley: { name: 'Miss Hartley', role: 'the chalet maid' },
		finch: { name: 'Dr Finch', role: 'the ski doctor' },
		bramble: { name: 'Mrs Bramble', role: 'the cook' }
	},
	mood
};
