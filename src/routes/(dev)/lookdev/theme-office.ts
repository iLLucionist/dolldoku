/**
 * SPIKE-002 round 4 (throwaway): the modern office theme, as a hand-made architect's model of a
 * mid-century/Scandinavian office on a green cutting mat. Same house, same figure prototype, same
 * photographed-miniature light; only the dressing changes. Four rooms, neighbours apart in hue and
 * value even from straight above (light and dark sit diagonally, as in the Victorian house):
 * - OPEN PLAN (light, warm): pale oak laminate, warm white walls over an oak slat band, a cluster
 *   of four white desks with monitors, coral, teal and mustard task chairs, felt panels, plants.
 * - CORNER OFFICE (dark, cool): walnut herringbone, deep petrol walls, walnut slats, a petrol
 *   mid-century rug, a walnut executive desk, a cognac lounge chair, an open bookshelf.
 * - BREAK ROOM (mid, warm): terracotta terrazzo, mustard walls over a white metro-tile dado, a mint
 *   kitchenette, a cream fridge, a marble tulip table with shell chairs, a water cooler.
 * - MEETING ROOM (light, green): sage carpet tiles, putty walls on a navy skirting, a long oak
 *   table, a whiteboard, a wall screen, an arc lamp.
 * Story props (two a room, seeded): coffee over documents and a toppled task chair; a jammed
 * shredder and the award knocked off its plinth; a smashed mug and a knocked-over plant; a spilt
 * glass by an open laptop and papers dropped on the floor.
 */
import type { Object3D } from 'three';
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
import { metro, tiled } from './textures.ts';
import type { LookTheme } from './themes.ts';
import { officeCast } from './theme-office-cast.ts';
import {
	arcLamp,
	bossDesk,
	brokenAward,
	coffeeOverDocuments,
	corkBoard,
	credenza,
	desk,
	feltHexes,
	fiddleLeaf,
	fridge,
	jammedShredder,
	kitchenette,
	knockedPlant,
	loungeChair,
	meetingTable,
	modernWindow,
	mug,
	OFFICE,
	openShelf,
	ottoman,
	printFrame,
	shellChair,
	smashedMug,
	spiltGlass,
	taskChair,
	tulipTable,
	waterCooler,
	whiteboard,
	wallScreen
} from './theme-office-kit.ts';
import {
	carpetTiles,
	cuttingMat,
	midRug,
	paintTex,
	resetOffice,
	slats,
	terrazzo
} from './theme-office-tex.ts';
import { plant } from './furniture.ts';

const PI = Math.PI;
const PRINTS = [OFFICE.coral, OFFICE.teal, OFFICE.mustard, OFFICE.navy];
/** Top of the meeting table. */
const TABLE = F + 0.368;

/** The four rooms: same footprints as the Victorian house, office finishes. */
const officeRooms = (): HouseDressing['rooms'] => [
	{
		name: 'OPEN PLAN',
		x: [-2.5, 0.5],
		z: [-2.5, 0.5],
		paper: paintTex('#ebe3d3', 1),
		floor: () => plankFloor(5, 34, 70, 3, 3, 10),
		style: {
			dado: 0.3,
			wains: painted('#ffffff', slats(OFFICE.oak, '#3a2a1c', 6, 3), 0.6),
			trim: wood(OFFICE.oak, undefined, 0.5),
			pediment: false
		}
	},
	{
		name: 'CORNER OFFICE',
		x: [0.5, 2.5],
		z: [-2.5, 0.5],
		paper: paintTex('#24495a', 2),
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
		paper: paintTex('#ddb04a', 3),
		floor: () =>
			boxFloor(
				painted(
					'#ffffff',
					tiled(
						terrazzo('#b7694a', ['#f1e4cc', '#e9c9a0', '#5a2a1a', '#d98a5a', '#2f4a3a'], 21),
						2,
						2
					),
					0.3
				),
				painted('#7a3a22')
			),
		style: {
			dado: 0.42,
			wains: painted('#ffffff', metro('#f6f3ec', '#cfc8ba'), 0.2),
			trim: painted(OFFICE.mint, undefined, 0.35),
			pediment: false
		}
	},
	{
		name: 'MEETING ROOM',
		x: [-0.5, 2.5],
		z: [0.5, 2.5],
		paper: paintTex('#e3dccd', 4),
		floor: () =>
			boxFloor(
				fabric('#ffffff', tiled(carpetTiles('#9fb08a', '#6f8a62', 8, 17), 3, 2)),
				painted('#4a5a40')
			),
		style: {
			dado: 0.1,
			wains: painted(OFFICE.navy, undefined, 0.5),
			trim: painted(OFFICE.navy, undefined, 0.4),
			pediment: false
		}
	}
];

/** A piece in a room, turned to face a floor point (front +z toward it). */
const facing = (o: Object3D, x: number, z: number, tx: number, tz: number): Object3D =>
	at(o, x, z, Math.atan2(tx - x, tz - z) + jitter(x, z));

/** The furniture, props and story props of all four rooms. */
const furniture = (): Object3D[] => [
	// open plan: a cluster of four desks, back to back, monitors in the middle
	at(desk(0.64, 0.42, 1), -1.58, -1.05),
	at(desk(0.64, 0.42, 2), -0.92, -1.05),
	at(desk(0.64, 0.42, 3), -1.58, -1.47, PI),
	at(desk(0.64, 0.42, 4), -0.92, -1.47, PI),
	at(taskChair(OFFICE.coral), -1.58, -0.66, PI + jitter(-1.58, -0.66, 0.2)),
	at(taskChair(OFFICE.mustard), -1.58, -1.88, jitter(-1.58, -1.88, 0.2)),
	at(taskChair(OFFICE.teal), -0.92, -1.86, jitter(-0.92, -1.86, 0.2)),
	at(fiddleLeaf(7), -2.22, -2.22),
	at(plant(9, 0.9, '#e9e3d6'), -2.25, 0.22),
	at(credenza(1.0, 13), 0.33, -1.5, -PI / 2),
	// story: the fourth chair knocked over backwards, coffee spilt over a spread of documents
	at(lay(taskChair(OFFICE.teal), -PI / 2 + 0.1, 0.12), -0.72, -0.36, 0.6),
	at(coffeeOverDocuments(41), -2.0, -0.25),

	// corner office: walnut, petrol, cognac leather, brass
	rugAt(1.3, 1.0, midRug('#1f4652', OFFICE.mustard, '#c4552f', '#efe4cc'), 1.55, -1.0),
	at(bossDesk(OFFICE.mustard), 1.55, -1.75),
	at(taskChair('#3a2a22'), 1.55, -2.18, jitter(1.55, -2.18, 0.15)),
	facing(loungeChair(OFFICE.cognac), 2.12, -0.3, 1.5, -1.0),
	facing(ottoman(OFFICE.cognac), 1.86, -0.6, 2.12, -0.3),
	at(openShelf(0.9, 0.86, 21), 0.66, -1.3, PI / 2),
	at(fiddleLeaf(17), 2.28, -2.28),
	// story: the shredder jammed on a half-fed letter; the award knocked off its plinth onto the rug
	at(jammedShredder(61), 0.86, -2.25, 0.3),
	at(brokenAward(71), 1.1, -0.72, 0, F + 0.012),

	// break room: mint, cream, mustard, terracotta
	at(fridge(), -2.28, 0.68),
	// along the left wall; local x runs toward -z: sink under the window, coffee under the cupboard
	at(kitchenette(1.5, -0.25, 0.45, 0.5, -0.6), -2.33, 1.65, PI / 2),
	at(tulipTable(0.24, 0.36), -1.25, 1.75),
	facing(shellChair(OFFICE.coral), -1.25, 1.36, -1.25, 1.75),
	facing(shellChair(OFFICE.teal), -0.9, 2.06, -1.25, 1.75),
	facing(shellChair(OFFICE.mustard), -1.62, 2.1, -1.25, 1.75),
	at(mug(OFFICE.paper), -1.2, 1.7, 0.4, F + 0.36),
	at(waterCooler(), -0.66, 2.3, -PI / 2),
	// story: a mug smashed in front of the coffee machine; a plant knocked over by the doors
	at(smashedMug(81), -1.95, 1.15),
	at(knockedPlant(91), -0.95, 1.0),

	// meeting room: sage, navy, oak, an arc lamp over the table
	at(meetingTable(1.3, 0.55), 1.1, 1.6),
	...[0.65, 1.1, 1.55].flatMap((x, i) => [
		at(taskChair(i % 2 ? OFFICE.mustard : OFFICE.navy), x, 1.17, jitter(x, 1.17, 0.18)),
		at(taskChair(i % 2 ? OFFICE.navy : OFFICE.mustard), x, 2.03, PI + jitter(x, 2.03, 0.18))
	]),
	at(arcLamp(0.95, 0.78), 2.3, 2.3, Math.atan2(-0.72, -0.62)),
	at(fiddleLeaf(29), 2.32, 0.72),
	at(mug(OFFICE.coral), 1.45, 1.5, 0, TABLE),
	// story: a glass knocked over by an open laptop on the table; papers dropped on the floor
	at(spiltGlass(101), 0.8, 1.6, 0.15, TABLE),
	at(droppedPapers(7, OFFICE.mustard), 0.3, 2.2)
];

/** Point lights: monitors, the executive's desk lamp, the kitchenette, the arc lamp, the wall screen (five). */
const LAMPS: Lamp[] = [
	{ at: [-1.25, F + 0.62, -1.26], scale: 0.55, color: '#cfe2ff', distance: 2.4 },
	{ at: [1.3, F + 0.8, -1.8], scale: 0.5, distance: 2.4 },
	{ at: [-2.05, F + 0.6, 1.4], scale: 0.55, color: '#ffd8a8', distance: 1.9 },
	{ at: [1.58, F + 0.48, 1.68], scale: 0.8, distance: 2.4 },
	{ at: [-0.3, F + 0.5, 1.9], scale: 0.4, color: '#8fbfff', distance: 1.6 }
];

/** The office's dressing of the house. */
const house = (): HouseDressing => {
	resetOffice();
	return {
		rooms: officeRooms(),
		holes: {
			0: [
				[-1.95, -0.55, 0.42, 1.28],
				[1.0, 2.2, 0.42, 1.28]
			],
			1: [
				[-1.75, -0.65, 0.42, 1.28],
				[1.55, 2.25, 0.55, 1.2]
			]
		},
		hang: {
			0: [
				{ o: modernWindow(1.4, 0.86), along: -1.25, y: 0.42, out: -0.05 },
				{ o: modernWindow(1.2, 0.86), along: 1.6, y: 0.42, out: -0.05 },
				{ o: printFrame(0.26, 0.34, 11, PRINTS), along: 0.0, y: 0.6 }
			],
			1: [
				{ o: modernWindow(1.1, 0.86), along: -1.2, y: 0.42, out: -0.05 },
				{ o: modernWindow(0.7, 0.65, 0.3), along: 1.9, y: 0.55, out: -0.05 },
				{
					o: feltHexes([OFFICE.coral, OFFICE.mustard, OFFICE.teal, '#e9e1d0'], 5),
					along: -0.05,
					y: 0.5
				}
			],
			4: [{ o: feltHexes([OFFICE.teal, OFFICE.navy, OFFICE.mustard], 6), along: -1.5, y: 0.52 }],
			6: [
				{ o: printFrame(0.24, 0.3, 12, PRINTS), along: -1.9, y: 0.46 },
				{ o: corkBoard(0.36, 0.26), along: -1.65, y: 0.45, side: -1 }
			],
			9: [
				{ o: printFrame(0.3, 0.38, 13, PRINTS), along: 1.9, y: 0.38 },
				{ o: whiteboard(0.8, 0.46), along: 1.8, y: 0.34, side: -1 }
			],
			11: [
				{ o: printFrame(0.22, 0.28, 14, PRINTS), along: 1.8, y: 0.5 },
				{ o: wallScreen(0.62, 0.36), along: 1.9, y: 0.3, side: -1 }
			]
		},
		exterior: {
			brick: painted('#ffffff', slats('#3b3f42', '#22252a', 8, 9), 0.8),
			plinth: painted('#9a968e', undefined, 0.9),
			shell: painted('#eeebe4', undefined, 0.8),
			inner: painted('#f4f1ea', undefined, 0.8),
			cap: painted('#2a2c30', undefined, 0.6)
		},
		table: painted('#ffffff', tiled(cuttingMat(), 100, 100), 0.85),
		base: wood('#d9b98c', undefined, 0.3),
		baseTrim: wood('#c4a072', undefined, 0.3),
		furniture: furniture(),
		lamps: LAMPS
	};
};

/** Day: bright, neutral window daylight. Night: after hours, city blue through the windows, desk lamps and monitor glow. */
const mood: LookTheme['mood'] = (m, v) => {
	if (m === 'cozy') {
		Object.assign(v.key, { intensity: 3.0, elevation: 44, color: '#fff0dc', softness: 4 });
		Object.assign(v.fill, { intensity: 0.32, sky: '#d6e2f2', ground: '#7a6a58' });
		v.env.intensity = 0.5;
		Object.assign(v.rim, { intensity: 0.55, color: '#e6f0ff' });
		Object.assign(v.lamp, { intensity: 1.2, color: '#ffd6a0' });
		Object.assign(v.bloom, { intensity: 0.4, threshold: 0.92 });
		Object.assign(v.grade, { saturation: 0.12, contrast: 0.1, vignette: 0.35 });
		Object.assign(v.film, {
			floor: '#1e1e22',
			shadows: '#5a7aa8',
			highlights: '#ffe0b0',
			split: 0.1
		});
		v.background = '#121416';
		return;
	}
	Object.assign(v.key, { intensity: 0.6, azimuth: -60, elevation: 30, color: '#6f8fd8' });
	Object.assign(v.fill, { intensity: 0.16, sky: '#2e3e6a', ground: '#15121a' });
	v.env.intensity = 0.2;
	Object.assign(v.rim, { intensity: 0.7, color: '#7fa8ff' });
	Object.assign(v.lamp, { intensity: 3.6, color: '#ffb870' });
	Object.assign(v.bloom, { intensity: 0.85, threshold: 0.75 });
	Object.assign(v.grade, { saturation: 0.0, contrast: 0.12, vignette: 0.55 });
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
