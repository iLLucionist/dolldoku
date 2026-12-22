/**
 * SPIKE-002 round 4 (throwaway): the dollhouse dressed as a Victorian aether-ship in orbit, a
 * retro-future imagined in 1890: mahogany and brass, riveted iron and copper, oxblood leather,
 * green glass lamps, amber valves, portholes onto a starfield with a ringed planet. The model
 * stands on a walnut instrument tray inlaid with an engraved brass star map, on midnight velvet.
 * Four rooms, dark ones diagonally opposite light ones, each its own hue (also from straight above):
 * - BRIDGE (dark, red-brown): mahogany panelling with brass inlay over a riveted brass dado, teak
 *   deck and a Turkey carpet; the great ship's wheel on its binnacle, an orrery, the captain's
 *   leather wingback, a chart table, a speaking tube. Story: the star chart torn in two (half on
 *   the table, half on the floor), a pocket watch dropped, its lid sprung open.
 * - CABINS (light, celadon): a stencilled paper of gilt pinstripes and stars over bottle-green
 *   buttoned leather, a cream floral carpet; a brass bedstead with an oxblood quilt, a sea chest,
 *   a washstand, a pressure suit with a round brass diving helmet. Story: tea frozen mid-air as
 *   it left its tumbling cup, a bundle of letters dropped.
 * - GALLEY (light, primrose): primrose enamelled plates with a copper rubbing strip over
 *   copper-sprigged tiles, a cream-and-oxblood chequered floor; a cast-iron range under a copper
 *   boiler, pneumatic food tubes, a refectory table. Story: a burst steam pipe with its plume
 *   frozen and soot on the wall, a copper pan dropped in a spill of flour.
 * - ENGINE ROOM (dark, gunmetal teal): riveted iron plates with a brass band over louvred iron,
 *   chequer tread-plate deck; the aether engine glowing in its brass cage, a Tesla coil arcing, an
 *   upright copper boiler, a workbench, a telescope, a rack of amber valves. Story: the boiler's
 *   gauge cracked with its needle in the red, a valve smashed on the deck below the rack.
 * Lights: six point lights (bridge lamp, the orrery's sun, the cabin sconce, the firebox, the
 * aether engine, the valve rack); every other glow is emissive.
 */
import { type Material, MeshPhysicalMaterial, type Object3D } from 'three';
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
import { block, brass, ceramic, copper, fabric, iron, leather, painted, wood } from './kit.ts';
import { droppedPapers, fallenPan, jitter, spill } from './story.ts';
import { checker, marble, metro, morris, persian, portrait, tiled } from './textures.ts';
import {
	aetherEngine,
	boiler,
	boilerStove,
	brassBed,
	burstPipe,
	chartTable,
	deskThings,
	divingSuit,
	floatingTea,
	foodTubes,
	longTable,
	metalMap,
	nameplate,
	once,
	orrery,
	panRail,
	pipeRun,
	pocketWatch,
	porthole,
	resetSpaceKit,
	sconce,
	seaChest,
	shipsWheel,
	smashedTube,
	speakingTube,
	teslaCoil,
	telescope,
	TIMBER,
	tornChart,
	tubeRack,
	workbench
} from './theme-space-kit.ts';
import {
	buttoned,
	engravedMap,
	type Floor,
	louvred,
	panelling,
	plating,
	stencilled,
	treadPlate,
	velvetStars
} from './theme-space-tex.ts';
import { giltFrame, washstand, wingback } from './victorian.ts';

const pi = Math.PI;

/** A metal deck: tread-plate map and bump on top, a plain iron edge. */
const metalDeck = (f: Floor, w: number, d: number, tile: number): Material[] => {
	const [map, bump] = [tiled(f.map, w / tile, d / tile), tiled(f.bump, w / tile, d / tile)];
	const top = new MeshPhysicalMaterial({
		map,
		bumpMap: bump,
		bumpScale: 1.4,
		metalness: 0.6,
		roughness: 0.48
	});
	return boxFloor(top, iron());
};

/** The four rooms: names for the tags, wall papers, dados, trims and decks. */
const aetherRooms = (): RoomDef[] => [
	{
		name: 'BRIDGE',
		x: [-2.5, 0.5],
		z: [-2.5, 0.5],
		paper: panelling('#6a2616', '#d8b060', 11),
		// dark teak deck planks: darker than the engine room's steel, warmer than everything
		floor: () => plankFloor(3, 20, 24, 3, 3, 10),
		style: {
			dado: 0.42,
			wains: metalMap(plating('#b8903e', '#5a4020', '#e8c878', 12), 0.75, 0.4),
			trim: brass(),
			pediment: true
		}
	},
	{
		name: 'CABINS',
		x: [0.5, 2.5],
		z: [-2.5, 0.5],
		paper: stencilled('#d2e2cc', '#b8923e', '#7e9e86', 21),
		floor: () =>
			boxFloor(
				fabric(
					'#ffffff',
					tiled(
						morris(
							'#ece0c6',
							'#8a9a6a',
							['#7a9a72', '#8aae84', '#5e8a68'],
							['#c4505a', '#e08a7a', '#f4dcc0'],
							35
						),
						4,
						6
					)
				),
				wood(TIMBER.walnut)
			),
		style: {
			dado: 0.3,
			wains: leather('#ffffff', buttoned('#2c5a42')),
			trim: wood(TIMBER.walnut),
			pediment: false
		}
	},
	{
		name: 'GALLEY',
		x: [-2.5, -0.5],
		z: [0.5, 2.5],
		paper: plating('#ead9a0', '#9a8458', '#c89a50', 31, '#c8784a'),
		floor: () =>
			boxFloor(
				painted('#ffffff', tiled(checker(8, '#eee4ca', '#7a2a1c'), 2, 2), 0.45),
				painted('#5a2014')
			),
		style: {
			dado: 0.4,
			wains: painted('#ffffff', metro('#f6f0e2', '#bcb29a', '#b0602a'), 0.2),
			trim: copper(),
			pediment: false
		}
	},
	{
		name: 'ENGINE ROOM',
		x: [-0.5, 2.5],
		z: [0.5, 2.5],
		paper: plating('#2e4a52', '#10181c', '#c8a050', 41, '#b8903e'),
		floor: () => metalDeck(treadPlate('#55626a', 42), 3, 2, 0.5),
		style: {
			dado: 0.36,
			wains: painted('#ffffff', louvred('#26383e', '#c8a050', 43), 0.45),
			trim: iron(),
			pediment: false
		}
	}
];

/** Wall hangs: portholes, sconces, pipes, the speaking tube, food tubes, the burst pipe, the valve rack, nameplates. */
const hangs = (rs: RoomDef[]): Partial<Record<number, Hang[]>> => {
	const mahogany = wood(TIMBER.mahogany, undefined, 1.2);
	const ironPlate = iron();
	const [, cabins] = rs;
	return {
		// back wall: the bridge's great porthole and speaking tube, the cabin porthole
		0: [
			{ o: porthole(0.56, mahogany), along: -1.35, y: 0.66, out: -0.05 },
			{ o: speakingTube(), along: -0.45, y: 0.5 },
			{ o: nameplate('BRIDGE'), along: 0.05, y: 1.08 },
			{ o: porthole(0.44, cabins.style.trim), along: 1.4, y: 0.7, out: -0.05 },
			{ o: pipeRun(4.6, 81), along: 0, y: 1.33 }
		],
		// left wall: the bridge porthole and lamp, the galley porthole
		1: [
			{ o: porthole(0.5, mahogany), along: -1.35, y: 0.66, out: -0.05 },
			{ o: sconce(), along: -0.4, y: 0.8 },
			{ o: porthole(0.42, ironPlate), along: 2.0, y: 0.66, out: -0.05 },
			{ o: pipeRun(4.6, 82), along: 0, y: 1.33 }
		],
		// right wall (inside): a portrait over the bunk
		3: [{ o: giltFrame(0.26, 0.32, portrait()), along: -0.55, y: 0.72 }],
		// bridge | cabins: the cabin sconce and nameplate face the cabins
		4: [
			{ o: sconce(), along: -0.95, y: 0.62, side: -1 },
			{ o: nameplate('CABINS', 0.26), along: -1.65, y: 0.72, side: -1 }
		],
		// bridge | galley: food tubes and the pan rail face the galley
		6: [
			{ o: foodTubes(), along: -2.2, y: 0.3, side: -1 },
			{ o: panRail(0.55), along: -1.62, y: 0.86, side: -1 }
		],
		// cabins | engine room: the valve rack and a pipe run face the engine room
		9: [
			{ o: tubeRack(4, 83), along: 1.75, y: 0.3, side: -1 },
			{ o: pipeRun(1.1, 84), along: 1.9, y: 0.84, side: -1 }
		],
		// galley | engine room: the burst pipe faces the galley, a nameplate the engine room
		11: [
			{ o: burstPipe(0.9, 85), along: 1.9, y: 0.55 },
			{ o: nameplate('ENGINE ROOM', 0.32), along: 1.55, y: 0.78, side: -1 }
		]
	};
};

/** What stands round the house: a walnut instrument tray inlaid with an engraved brass star map, a spyglass and dividers. */
const tray = (): Object3D[] => [
	block([8.4, 0.02, 8.0], wood(TIMBER.walnut, undefined, 1.3), [0, -0.3, 0], 0.01),
	block(
		[7.9, 0.004, 7.5],
		metalMap(
			tiled(
				once('engraved', () => engravedMap(91)),
				1,
				1
			),
			0.8,
			0.42
		),
		[0, -0.28, 0],
		0.001
	),
	...[-1, 1].flatMap((s) => [
		block([8.42, 0.03, 0.04], brass(), [0, -0.3, s * 4.0], 0.006),
		block([0.04, 0.03, 8.02], brass(), [s * 4.2, -0.3, 0], 0.006)
	]),
	...deskThings().map((o) => o.translateY(0.024))
];

/** The aether-station dressing of the house. */
export const spaceHouse = (): HouseDressing => {
	resetSpaceKit();
	const rs = aetherRooms();
	const furniture: Object3D[] = [
		...tray(),
		// bridge: the wheel facing the great porthole, the orrery, the captain's chair, the chart table
		rugAt(
			1.7,
			1.25,
			persian('#6a1418', '#1d2a4a', '#d8b060', '#b08a4a', '#1a0808', 13),
			-1.3,
			-1.45
		),
		at(shipsWheel(), -1.35, -1.75, pi),
		at(orrery(5), 0.15, -2.12),
		at(
			wingback(leather('#6a1a14'), wood(TIMBER.mahogany)),
			-2.12,
			-0.55,
			pi / 2 + 0.2 + jitter(-2.12, -0.55)
		),
		at(chartTable(7), -0.25, -0.75, -0.1),
		// story: the chart's other half on the floor, a pocket watch dropped by the wheel
		at(tornChart(0.36, 0.2, 8), -0.7, -0.25, 2.6),
		at(pocketWatch(9), -1.85, -1.15, jitter(-1.85, -1.15, 1)),
		// cabins: the brass bed against the right wall, the sea chest at its foot, washstand, the suit
		at(brassBed(1.3, 0.62), 2.1, -1.8),
		at(seaChest(), 2.1, -0.82, -pi / 2 + jitter(2.1, -0.82, 0.1)),
		at(washstand(ceramic('#ffffff', marble('#ece4d8', '#8a7a68', 7))), 0.95, -2.33),
		at(divingSuit(), 0.8, -1.35, pi / 2 + 0.3),
		// story: tea frozen mid-air leaving its cup, a bundle of letters dropped
		at(floatingTea(23), 1.35, -0.95, -0.4),
		at(droppedPapers(27, '#2a3a5a'), 1.5, -0.3),
		// galley: the range against the left wall, the refectory table
		at(boilerStove(51), -2.27, 1.0, pi / 2),
		at(longTable(0.9), -1.45, 1.95),
		// story: soot below the burst pipe, a copper pan dropped in a spill of flour
		at(spill(0.14, 55, painted('#1a120c', undefined, 0.95)), -0.68, 1.9, 0, F + 0.001),
		at(fallenPan(57), -1.55, 1.15),
		// engine room: the aether engine, the Tesla coil, the boiler, the workbench, the telescope
		at(aetherEngine(), 1.05, 1.85),
		at(teslaCoil(61), 2.15, 2.15, -0.6),
		at(boiler(63, true), 2.2, 0.95, -pi / 2),
		at(workbench(0.8), -0.3, 1.95, pi / 2),
		at(telescope(), 0.25, 0.85, 2.4),
		// story: a valve smashed on the deck under the rack
		at(smashedTube(65), 1.55, 0.82)
	];
	const lamps: Lamp[] = [
		{ at: [-2.3, F + 0.85, -0.4], scale: 0.8, distance: 3.0 },
		{ at: [0.15, F + 0.68, -2.12], scale: 0.45, color: '#ffb050', distance: 1.6 },
		{ at: [0.72, F + 0.66, -0.95], scale: 0.55, color: '#ffd08a', distance: 2.1 },
		{ at: [-2.0, F + 0.22, 1.0], scale: 0.7, color: '#ff7a2a', distance: 1.8 },
		{ at: [1.05, F + 0.5, 1.85], scale: 1.0, color: '#5ae6ff', distance: 2.4 },
		{ at: [1.75, F + 0.6, 0.72], scale: 0.45, color: '#ffa040', distance: 1.4 }
	];
	const hull = metalMap(plating('#b07a46', '#4a2c16', '#e0b878', 92, '#d8b060'), 0.65, 0.42);
	return {
		rooms: rs,
		hang: hangs(rs),
		holes: {
			0: [
				[-1.63, -1.07, 0.66, 1.22],
				[1.18, 1.62, 0.7, 1.14]
			],
			1: [
				[-1.6, -1.1, 0.66, 1.16],
				[1.79, 2.21, 0.66, 1.08]
			]
		},
		exterior: {
			brick: hull,
			plinth: iron(),
			shell: wood(TIMBER.mahogany, undefined, 1.2),
			inner: wood(TIMBER.mahogany, undefined, 1.2),
			cap: brass()
		},
		table: fabric('#ffffff', tiled(velvetStars(93), 100, 100)),
		base: wood(TIMBER.walnut, undefined, 1.3),
		baseTrim: brass(),
		furniture,
		lamps
	};
};
