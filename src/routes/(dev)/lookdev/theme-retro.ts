/**
 * SPIKE-002 round 5 (throwaway): the 1980s mainframe office theme (`?theme=retro`), the owner's
 * second office: a tidy, windowless, slightly unsettling early-80s corporate floor. An original
 * design: every name, slogan and screen is invented; no real company, brand or series. Same house,
 * same figure prototype, same photographed-miniature light; only the dressing changes. Four rooms,
 * the light ones diagonal (data entry and the manager's office), the darker ones between:
 * - DATA ENTRY (light, warm oatmeal): hessian walls, oatmeal carpet tiles flecked teal and rust; a
 *   pod of four cubicles behind teal and rust fabric partitions, each with a beige terminal (green
 *   or amber), a desk phone with a coiled cord, trays and a rolodex; filing cabinets, a copier, a
 *   rubber plant, an org chart, a cork board and the clock.
 * - COMPUTER ROOM (dark, cold blue): slate enamel walls, a raised floor of grey tiles; a row of
 *   tape drives and lamp cabinets, disk units, the operator's console, a line printer feeding
 *   green-bar paper, a status board; its strip lights never go off.
 * - BREAK ROOM (mid, warm): a supergraphic stripe over veneer panelling, a mustard-and-brown vinyl
 *   check; a vending machine, a counter with a percolator, a fridge, a café table with moulded
 *   chairs; one strip light flickers.
 * - MANAGER (light, cool sage): walnut-veneer panelling and a sage carpet; a walnut desk with a
 *   banker's lamp and an amber terminal, an oxblood executive chair, visitor chairs, a credenza
 *   under the motivational poster, venetian blinds onto a painted mural (there are no windows).
 * Story props (two or three a room): a typist chair toppled and a partition knocked askew, one
 * terminal left on a single message; a tape unspooled across the floor and a floor tile lifted;
 * coffee spilt over punched cards and a moulded chair knocked over; the shredder jammed on a
 * print-out and files dropped by the cabinet.
 * The cast: theme-retro-cast.ts; ornaments: theme-retro-ui.ts; the desk under the model: theme-retro-props.ts.
 */
import type { Object3D } from 'three';
import { boxFloor, F, type HouseDressing, type Lamp } from './house.ts';
import { fabric, painted } from './kit.ts';
import { jitter, lay } from './story.ts';
import { checker, tiled } from './textures.ts';
import type { LookTheme } from './themes.ts';
import { retroAmbient } from './theme-retro-ambient.ts';
import { RETRO_REWARD } from './theme-retro-reward.ts';
import { retroCast } from './theme-retro-cast.ts';
import {
	at3,
	cafeTable,
	copier,
	counter,
	credenza,
	deskPhone,
	desk,
	deskFan,
	sized,
	diskUnit,
	executiveChair,
	filingCabinet,
	fridge,
	lampCabinet,
	linePrinter,
	managerDesk,
	mouldedChair,
	mug,
	operatorConsole,
	partition,
	percolator,
	rolodex,
	rubberPlant,
	sheets,
	swivelChair,
	tapeDrive,
	terminal,
	trays,
	vendingMachine,
	visitorChair
} from './theme-retro-kit.ts';
import {
	bench,
	coffeeOverCards,
	corkBoard,
	deskTop,
	droppedFiles,
	jammedShredder,
	liftedTile,
	muralBlinds,
	orgChart,
	poster,
	statusBoard,
	stripLight,
	unspooledTape,
	wallClock
} from './theme-retro-props.ts';
import {
	carpet,
	hessian,
	mapped,
	panelsFor,
	precast,
	raisedFloor,
	resetRetro,
	RETRO,
	supergraphic,
	veneer
} from './theme-retro-tex.ts';

const PI = Math.PI;
/** Desk top height in the cubicles. */
const TOP = F + 0.34;

/** The four rooms: same footprints as the Victorian house, 1980s corporate finishes. */
const retroRooms = (): HouseDressing['rooms'] => [
	{
		name: 'DATA ENTRY',
		x: [-2.5, 0.5],
		z: [-2.5, 0.5],
		paper: hessian('#d6c8a4', 11),
		floor: () =>
			boxFloor(
				fabric('#ffffff', tiled(carpet('#ad9a72', [RETRO.teal, RETRO.rust], 6, 21), 3, 3)),
				painted(RETRO.brown)
			),
		style: {
			dado: 0.06,
			wains: painted(RETRO.brown, undefined, 0.5),
			trim: painted(RETRO.brown, undefined, 0.5),
			pediment: false
		}
	},
	{
		name: 'COMPUTER ROOM',
		x: [0.5, 2.5],
		z: [-2.5, 0.5],
		paper: hessian('#7f949c', 12),
		floor: () => boxFloor(mapped(tiled(raisedFloor(), 2, 3), 0.45), painted('#2a3034')),
		style: {
			dado: 0.5,
			wains: painted(RETRO.slate, undefined, 0.4),
			trim: painted('#2a3034', undefined, 0.4),
			pediment: false
		}
	},
	{
		name: 'BREAK ROOM',
		x: [-2.5, -0.5],
		z: [0.5, 2.5],
		paper: supergraphic(),
		floor: () =>
			boxFloor(
				painted('#ffffff', tiled(checker(8, '#b8862e', '#5a3a22'), 2, 2), 0.3),
				painted(RETRO.brown)
			),
		style: {
			dado: 0.36,
			wains: painted('#ffffff', veneer('#8a5a34', '#3a2210', 6, 31), 0.45),
			trim: painted(RETRO.brown, undefined, 0.45),
			pediment: false
		}
	},
	{
		name: 'MANAGER',
		x: [-0.5, 2.5],
		z: [0.5, 2.5],
		paper: veneer('#a87850', '#4a2a14', 5, 41),
		floor: () =>
			boxFloor(
				fabric('#ffffff', tiled(carpet('#8fb3a6', ['#4f7a6e', RETRO.cream], 4, 23), 3, 2)),
				painted('#33504a')
			),
		style: {
			dado: 0.06,
			wains: painted(RETRO.walnut, undefined, 0.4),
			trim: painted(RETRO.walnut, undefined, 0.4),
			pediment: false
		}
	}
];

/**
 * One cubicle's desk at (x, z), screen toward +z, its sitter's chair in front: a terminal, a phone,
 * trays or a rolodex and a mug. `chair` false leaves the chair out (it's somewhere else).
 */
const cubicle = (
	x: number,
	z: number,
	ink: string,
	seed: number,
	chair: string | false,
	message?: string[]
): Object3D[] => [
	at3(desk(0.6, 0.32), [x, F, z]),
	at3(terminal(ink, `crt-${seed}`, seed, message), [x - 0.1, TOP, z - 0.03], jitter(x, z, 0.12)),
	at3(deskPhone(seed % 2 ? RETRO.beige : RETRO.rust), [x + 0.2, TOP, z - 0.06], -0.3),
	at3(seed % 2 ? trays() : rolodex(), [x + 0.21, TOP, z + 0.07], 0.1),
	at3(mug(seed % 3 ? RETRO.mustard : RETRO.teal), [x + 0.1, TOP, z + 0.1]),
	at3(sheets(seed, 3), [x - 0.22, TOP, z + 0.09], 0.2),
	...(chair ? [at3(swivelChair(chair), [x, F, z + 0.36], PI + jitter(x, z + 0.36, 0.3))] : [])
];

/** Data entry: the cubicle pod, cabinets, the copier, plants; the toppled chair, the askew partition, the message. */
const dataEntry = (): Object3D[] => {
	const tilted = partition(0.9, 0.4, RETRO.rust, 5);
	tilted.rotation.x = 0.32;
	return [
		at3(partition(1.9, 0.4, RETRO.teal, 3), [-1.5, F, -1.5], PI / 2),
		at3(partition(0.92, 0.4, RETRO.rust, 4), [-1.99, F, -1.5]),
		at3(partition(0.92, 0.4, RETRO.rust, 4), [-1.01, F, -1.5]),
		...cubicle(-2.0, -2.3, RETRO.green, 11, RETRO.teal),
		...cubicle(-1.0, -2.3, RETRO.amber, 12, RETRO.rust),
		...cubicle(-2.0, -1.31, RETRO.green, 13, RETRO.mustard),
		...cubicle(-1.0, -1.31, RETRO.green, 14, false, ['RUN 1147 HALTED', 'OPERATOR ABSENT', '>']),
		at3(filingCabinet(), [-0.22, F, -2.34]),
		at3(filingCabinet('#8f9a8a'), [0.04, F, -2.34]),
		at3(rubberPlant(5), [0.3, F, -2.27]),
		at3(copier(), [0.27, F, -1.05], -PI / 2),
		at3(rubberPlant(9, 0.75), [-2.25, F, 0.25]),
		// story: the chair of the cubicle with the message, toppled into the aisle; a partition knocked askew
		at3(lay(swivelChair(RETRO.teal), -PI / 2 + 0.1, 0.15), [-0.72, F, -0.72], 0.9),
		at3(tilted, [-2.0, F, -0.48], jitter(-2.0, -0.48, 0.1))
	];
};

/** The computer room: tape drives and lamp cabinets, disk units, the console, the printer; the tape and the lifted tile. */
const computerRoom = (): Object3D[] => [
	...[0.8, 1.12, 1.44].map((x, i) => at3(tapeDrive(`tape-${i}`, i), [x, F, -2.37])),
	at3(lampCabinet(1, 0.34, RETRO.rust), [1.8, F, -2.36]),
	at3(lampCabinet(2, 0.34, RETRO.slate), [2.18, F, -2.36]),
	...[-1.7, -1.35, -1.0].map((z, i) => at3(diskUnit(i), [2.34, F, z], -PI / 2)),
	at3(operatorConsole(3), [1.3, F, -1.5]),
	at3(swivelChair(RETRO.slate), [1.3, F, -1.06], PI + jitter(1.3, -1.06, 0.3)),
	// against the partition wall, between cells, so a doll on (1, 0) doesn't stand in it
	at3(linePrinter(), [0.66, F, -0.72], PI / 2),
	// story: a reel dropped, its tape unspooled across the floor; a floor tile lifted over the void
	at3(unspooledTape(17), [1.55, F, -0.85], 0.4),
	at3(liftedTile(), [2.125, F + 0.001, 0.125])
];

/** The break room: counter, percolator, fridge, vending machine, café table; the coffee and the knocked chair. */
const breakRoom = (): Object3D[] => [
	at3(counter(1.1, 0.25), [-2.36, F, 1.25], PI / 2),
	at3(percolator(), [-2.36, F + 0.345, 1.58], PI / 2),
	at3(mug('#f0e6d0'), [-2.4, F + 0.345, 1.42]),
	at3(fridge(), [-2.34, F, 2.2], PI / 2),
	at3(vendingMachine(), [-1.62, F, 0.68], jitter(-1.62, 0.68, 0.03)),
	at3(cafeTable(0.5, 0.4), [-1.15, F, 1.72]),
	at3(mouldedChair(RETRO.mustard), [-1.15, F, 1.36], jitter(-1.15, 1.36, 0.2)),
	at3(mouldedChair(RETRO.rust), [-0.8, F, 1.76], -PI / 2 + jitter(-0.8, 1.76, 0.2)),
	at3(mug(RETRO.teal), [-1.08, F + 0.324, 1.68]),
	// story: coffee spilt over punched cards by the counter; a chair knocked over
	at3(coffeeOverCards(23), [-1.85, F, 1.2]),
	at3(lay(mouldedChair(RETRO.teal), -PI / 2 + 0.15, 0.1), [-1.3, F, 2.2], 2.4)
];

/** The manager's office: desk, chairs, credenza, cabinet, plant; the jammed shredder and dropped files. */
const managerOffice = (): Object3D[] => [
	at3(managerDesk(), [1.5, F, 1.15]),
	at3(executiveChair(), [1.5, F, 0.78], jitter(1.5, 0.78, 0.2)),
	at3(visitorChair('#7a5a3a'), [1.22, F, 1.62], PI + jitter(1.22, 1.62, 0.2)),
	at3(visitorChair('#7a5a3a'), [1.8, F, 1.64], PI + 0.25),
	at3(credenza(0.9), [-0.38, F, 1.9], PI / 2),
	at3(sized(deskFan(), 1.5), [-0.38, F + 0.29, 2.15], PI / 2 + 0.3),
	at3(filingCabinet('#8a8478'), [2.33, F, 1.85], -PI / 2),
	at3(rubberPlant(13), [2.28, F, 2.3]),
	at3(rubberPlant(15, 0.7), [-0.3, F, 2.32]),
	// story: the shredder jammed on a print-out; files dropped by the cabinet
	at3(jammedShredder(29), [2.25, F, 1.2], -0.4),
	at3(droppedFiles(31), [1.95, F, 2.1])
];

/**
 * Point lights (five, shadowless, tight): the cubicles' green CRT glow, the computer room's cold
 * blue, the vending machine, the manager's banker's lamp, an amber terminal at the back.
 */
const LAMPS: Lamp[] = [
	{ at: [-1.5, F + 0.6, -1.1], scale: 0.45, color: '#8affb0', distance: 2.2 },
	{ at: [1.5, F + 0.9, -1.3], scale: 0.7, color: '#8fb4ff', distance: 2.6 },
	{ at: [-1.62, F + 0.55, 0.95], scale: 0.4, color: '#fff0d0', distance: 1.8 },
	{ at: [1.76, F + 0.48, 1.1], scale: 0.55, color: '#ffc070', distance: 2.2 },
	{ at: [-1.0, F + 0.5, -1.95], scale: 0.3, color: '#ffb050', distance: 1.4 }
];

/** The retro office's dressing of the house. */
const house = (): HouseDressing => {
	resetRetro();
	return {
		rooms: retroRooms(),
		hang: {
			0: [
				{ o: stripLight(0.7, 'fluoro-de-a'), along: -1.9, y: 1.32 },
				{ o: stripLight(0.7, 'fluoro-de-b'), along: -0.8, y: 1.32 },
				{ o: orgChart(0.36, 0.24), along: -1.0, y: 0.7 },
				{ o: stripLight(0.9, 'fluoro-cr-a', true), along: 1.5, y: 1.32 },
				{ o: statusBoard(0.8, 0.34), along: 1.5, y: 0.92 }
			],
			1: [
				{ o: stripLight(0.7, 'fluoro-de-c'), along: -1.5, y: 1.32 },
				{ o: wallClock(), along: -0.55, y: 1.0 },
				{ o: stripLight(0.8, 'fluoro-br', false, true), along: 1.5, y: 1.32 }
			],
			4: [
				{ o: corkBoard(0.4, 0.26), along: -1.6, y: 0.42 },
				{ o: stripLight(0.6, 'fluoro-cr-b', true), along: -1.5, y: 0.8, side: -1 }
			],
			6: [{ o: wallClock(), along: -2.12, y: 0.62, side: -1 }],
			9: [{ o: muralBlinds(0.8, 0.46), along: 1.9, y: 0.3, side: -1 }],
			11: [
				{ o: corkBoard(0.36, 0.24), along: 1.9, y: 0.4 },
				{ o: poster(0.26, 0.34), along: 1.9, y: 0.42, side: -1 }
			]
		},
		exterior: {
			brick: painted('#ffffff', precast(), 0.85),
			plinth: painted('#6a645a', undefined, 0.9),
			shell: painted('#d8ceb6', undefined, 0.8),
			inner: painted('#e2d8c0', undefined, 0.8),
			cap: painted('#3a3430', undefined, 0.6)
		},
		table: deskTop(),
		base: painted('#3a2a1e', undefined, 0.5),
		baseTrim: painted('#241810', undefined, 0.5),
		furniture: [...dataEntry(), ...computerRoom(), ...breakRoom(), ...managerOffice(), ...bench()],
		lamps: LAMPS
	};
};

/** Day: flat overhead fluorescent light, a little green, cold. Night: most panels off; the CRTs, the computer room and desk lamps carry the rooms. */
const mood: LookTheme['mood'] = (m, v) => {
	panelsFor(m === 'cozy');
	if (m === 'cozy') {
		Object.assign(v.key, {
			intensity: 2.2,
			azimuth: 70,
			elevation: 58,
			color: '#f2fbec',
			softness: 6
		});
		Object.assign(v.fill, { intensity: 0.42, sky: '#e2f0e4', ground: '#6e6a58' });
		v.env.intensity = 0.55;
		Object.assign(v.rim, { intensity: 0.35, color: '#e8fff0' });
		Object.assign(v.lamp, { intensity: 1.1, color: '#ffe2b0' });
		Object.assign(v.bloom, { intensity: 0.4, threshold: 0.9 });
		Object.assign(v.grade, { saturation: 0.02, contrast: 0.08, vignette: 0.35 });
		Object.assign(v.film, {
			floor: '#1a1e1a',
			shadows: '#4f7a70',
			highlights: '#f2f6dc',
			split: 0.12
		});
		v.background = '#121410';
		return;
	}
	Object.assign(v.key, { intensity: 0.45, azimuth: -60, elevation: 34, color: '#6a86c0' });
	Object.assign(v.fill, { intensity: 0.13, sky: '#2a3a5a', ground: '#141410' });
	v.env.intensity = 0.18;
	Object.assign(v.rim, { intensity: 0.6, color: '#8fb0ff' });
	Object.assign(v.lamp, { intensity: 4.0, color: '#ffc080' });
	Object.assign(v.bloom, { intensity: 0.9, threshold: 0.72 });
	Object.assign(v.grade, { saturation: 0.0, contrast: 0.12, vignette: 0.58 });
	Object.assign(v.film, {
		floor: '#0e1412',
		shadows: '#2f5a62',
		highlights: '#d8ffc0',
		split: 0.22
	});
	v.background = '#050806';
};

/** The 1980s mainframe office theme. */
export const retro: LookTheme = {
	id: 'retro',
	// SPIKE-007: the first-person room title
	roomTitle: {
		font: 'ui-monospace, "Courier New", monospace',
		color: '#58e07a',
		shadow: '0 0 10px rgba(88, 224, 122, 0.75)',
		spacing: 0.08,
		upper: true,
		entrance: 'flicker',
		ornament: '▮'
	},
	name: 'Mainframe office',
	house,
	cast: retroCast,
	people: {
		ashby: { name: 'Mr Ashby', role: 'systems operator' },
		wren: { name: 'Ms Wren', role: 'the division head' },
		pell: { name: 'Mr Pell', role: 'the auditor' },
		hartley: { name: 'Miss Hartley', role: 'data entry clerk' },
		finch: { name: 'Mr Finch', role: 'the tape librarian' },
		bramble: { name: 'Mrs Bramble', role: 'the supervisor' }
	},
	mood,
	// ambient: terminals, tape drives, lamp panels, strip light, percolator (props); printer, fan, clocks (hook)
	effects: { ambient: { hooks: [retroAmbient] }, reward: RETRO_REWARD }
};
