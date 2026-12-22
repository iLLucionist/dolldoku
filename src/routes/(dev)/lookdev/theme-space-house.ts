/**
 * SPIKE-002 round 5 (throwaway): the dollhouse dressed as an aether station in orbit, a
 * Wolfenstein II-style retro-futurist station built with Victorian craft: riveted enamel hull
 * panels, bulkhead ribs and cable trays, riveted deck plates, airlock frames with hazard sills and
 * round hatches with a wheel, brass, walnut and ivory enamel, gauges with needles, toggle banks
 * and rows of indicator lamps, and viewports onto deep space. The module stands on a riveted
 * docking platform with beacons, floating in a black starfield (the table).
 * Four rooms, dark ones diagonally opposite light ones, each its own hue (also from straight above):
 * - CONTROL DECK (dark oxblood enamel, brass dado, gunmetal deck with brass seams): a great round
 *   viewport with radial brass mullions onto deep space and a ringed planet; a curved bank of five
 *   sloped console desks facing it; the captain's chair on a brass pedestal over a compass-rose
 *   plate; three tape-reel mainframes on the left wall beside a porthole; a chart table and a
 *   periscope. Story: the star chart torn in two, a pocket watch dropped by the chair.
 * - QUARTERS (light celadon enamel, buttoned leather dado, pale deck plates): two berths in a
 *   riveted niche, a porthole, a locker bank, the brass-helmeted pressure suit, a sea chest, a
 *   washstand. Story: tea frozen mid-air leaving its cup, a bundle of letters dropped.
 * - GALLEY (light primrose enamel, a tiled dado, a chequered floor): the range under its copper
 *   boiler, pneumatic food tubes, the mess table, a porthole. Story: a burst steam pipe with soot on
 *   the wall, a copper pan dropped in a spill of flour.
 * - REACTOR ROOM (dark teal enamel, louvred dado, tread-plate deck): the aether core glowing in
 *   its brass cage on a hazard ring, two mainframes and a console, a Tesla coil, the boiler, the
 *   valve rack. Story: the boiler's gauge cracked in the red, a valve smashed on the deck.
 * Lights: five shadowless point lights with a tight reach (over the console bank, the reading lamp,
 * the firebox, the core, the valve rack); every other glow is emissive.
 *
 * Ambient animations (`ambient.ts`; `effects.ambient` in theme-space.ts), placed by the props:
 * - point anchors: `lamps` over every bank of indicator lamps (consoles: chaser, random, counter or
 *   breathe; mainframes: random; the chair's arm: status) and the platform beacons (slow status
 *   blink, red to port, green to starboard), with the same spots and colours as the static lenses;
 *   `glow` pulsing round the reactor core and flickering before the galley firebox; `flame` in the
 *   firebox; `steam` from the galley kettle and in bursts from the reactor boiler's relief valve;
 *   `arc` from the Tesla coil's toroid to its discharge ball now and then.
 * - surface tags (`space:<name>`): `stars` on the starfield behind the great viewport
 *   (`deck-viewport`, with shooting stars) and each porthole (`deck-porthole`, `quarters-porthole`,
 *   `galley-porthole`); `screen` (mode scope) on the console scopes (`deck-console-N-scope`); `spin`
 *   on each mainframe's reels (`…-reels`, stepping); `hide` on the static lamp lenses
 *   (`lamp-glass`) and the static gauge needles (`needle`), which the running effects replace.
 * - round 2: `needle` anchors on every live gauge (consoles, mainframes, the reactor, the boiler and
 *   the range), turned by one hook; a `capsule` anchor on the pneumatic post along the left wall; a
 *   `mover` (the brass automaton, `space-automaton`) circling the reactor core; and a hook for the
 *   airships and comets passing the great viewport (theme-space-fx.ts).
 * Every effect has a `label` for the per-theme switches: Console lamps, Beacons, Viewport stars,
 * Scopes, Tape reels, Aether core, Galley stove, Steam valve, Tesla coil, Gauge needles, Pneumatic
 * post, Automaton, Passing ships.
 */
import {
	type Material,
	MeshBasicMaterial,
	MeshPhysicalMaterial,
	MeshStandardMaterial,
	type Object3D,
	type Texture
} from 'three';
import {
	at,
	boxFloor,
	F,
	type Hang,
	type HouseDressing,
	type Lamp,
	type RoomDef,
	rugAt
} from './house.ts';
import { anchor as point } from './ambient.ts';
import { brass, ceramic, copper, iron, leather, painted } from './kit.ts';
import { droppedPapers, fallenPan, jitter, spill } from './story.ts';
import { checker, marble, metro, persian, tiled } from './textures.ts';
import {
	captainChair,
	consoleBank,
	consoleDesk,
	deckRose,
	mainframe,
	periscope,
	viewport
} from './theme-space-deck.ts';
import {
	airlock,
	coaming,
	bunks,
	cableTray,
	gunmetal,
	hatch,
	lockers,
	platform,
	pneumaticLine,
	reactor,
	rib
} from './theme-space-hull.ts';
import {
	boiler,
	boilerStove,
	burstPipe,
	chartTable,
	divingSuit,
	floatingTea,
	foodTubes,
	longTable,
	metalMap,
	once,
	panRail,
	pipeRun,
	pocketWatch,
	porthole,
	resetSpaceKit,
	seaChest,
	smashedTube,
	teslaCoil,
	tornChart,
	tubeRack
} from './theme-space-kit.ts';
import { patrol } from './theme-space-fx.ts';
import { deckPlates, deepSpace, hullPanels, vista } from './theme-space-panels.ts';
import { buttoned, type Floor, louvred, plating, treadPlate } from './theme-space-tex.ts';
import { washstand } from './victorian.ts';

const pi = Math.PI;

/** A metal deck: the plate map and bump on top (one repeat spans `tile` world units), a plain iron edge. */
const metalDeck = (f: Floor, w: number, d: number, tile: number, metalness = 0.6): Material[] => {
	const [map, bump] = [tiled(f.map, w / tile, d / tile), tiled(f.bump, w / tile, d / tile)];
	const top = new MeshPhysicalMaterial({
		map,
		bumpMap: bump,
		bumpScale: 1.4,
		metalness,
		roughness: 0.5
	});
	return boxFloor(top, iron());
};

/** The four rooms: names for the tags, hull panels, dados, trims and decks. */
const stationRooms = (): RoomDef[] => [
	{
		name: 'CONTROL DECK',
		x: [-2.5, 0.5],
		z: [-2.5, 0.5],
		paper: hullPanels('#6e2016', '#2a1410', 101),
		floor: () => metalDeck(deckPlates('#4c545a', 102, '#c8a050'), 3, 3, 1),
		style: {
			dado: 0.42,
			wains: metalMap(plating('#b8903e', '#5a4020', '#e8c878', 12), 0.75, 0.4),
			trim: brass(),
			pediment: false
		}
	},
	{
		name: 'QUARTERS',
		x: [0.5, 2.5],
		z: [-2.5, 0.5],
		paper: hullPanels('#b8d0b8', '#56685a', 111),
		floor: () => metalDeck(deckPlates('#b4bcae', 112), 2, 3, 1, 0.3),
		style: {
			dado: 0.3,
			wains: leather('#ffffff', buttoned('#2c5a42')),
			trim: brass(),
			pediment: false
		}
	},
	{
		name: 'GALLEY',
		x: [-2.5, -0.5],
		z: [0.5, 2.5],
		paper: hullPanels('#ecdc9e', '#8a7448', 121),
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
		name: 'REACTOR',
		x: [-0.5, 2.5],
		z: [0.5, 2.5],
		paper: hullPanels('#2c4a52', '#10181c', 131),
		floor: () => metalDeck(treadPlate('#55626a', 42), 3, 2, 0.5),
		style: {
			dado: 0.36,
			wains: painted('#ffffff', louvred('#26383e', '#c8a050', 43), 0.45),
			trim: iron(),
			pediment: false
		}
	}
];

/** The interior walls' half thickness: airlock frames hang at the wall's centre. */
const MID = -0.04;

/** Wall hangs: viewports and portholes, ribs, cable trays, pipes, airlocks and hatches, lockers, the galley fittings, the burst pipe, the valve rack. */
const hangs = (): Partial<Record<number, Hang[]>> => {
	const sky = once('vista', () => vista(61));
	const hullPlate = gunmetal();
	return {
		// back wall: the great viewport, the quarters' porthole, ribs, a cable tray along the top
		0: [
			{ o: viewport(1.1, hullPlate, 'deck-viewport', 61), along: -1.0, y: 0.2, out: -0.05 },
			{
				o: porthole(0.5, hullPlate, 'quarters-porthole', tiled(sky, 0.5, 0.5)),
				along: 2.0,
				y: 0.6,
				out: -0.05
			},
			{ o: rib(1.42), along: -2.15, y: 0 },
			{ o: rib(1.42), along: 0.1, y: 0 },
			{ o: rib(1.42), along: 1.62, y: 0 },
			{ o: cableTray(4.8), along: 0, y: 1.36 }
		],
		// left wall: the deck porthole, the galley porthole, ribs, a pipe run
		1: [
			{
				o: porthole(0.6, hullPlate, 'deck-porthole', tiled(sky, 0.6, 0.6)),
				along: -0.45,
				y: 0.45,
				out: -0.05
			},
			{
				o: porthole(0.42, hullPlate, 'galley-porthole', tiled(sky, 0.4, 0.4)),
				along: 2.0,
				y: 0.66,
				out: -0.05
			},
			{ o: rib(1.42), along: -1.0, y: 0 },
			{ o: rib(1.42), along: 1.55, y: 0 },
			{ o: pipeRun(4.6, 82), along: 0, y: 1.3 },
			{ o: pneumaticLine(4.1), along: 0.1, y: 1.1 }
		],
		// front and right walls (lowered in the main view): ribs and a cable tray for the other views
		2: [
			{ o: rib(1.42), along: -1.5, y: 0 },
			{ o: rib(1.42), along: 1.0, y: 0 },
			{ o: cableTray(4.8), along: 0, y: 1.36 }
		],
		3: [
			{ o: rib(1.42), along: -1.5, y: 0 },
			{ o: rib(1.42), along: 1.5, y: 0 }
		],
		// deck | quarters: the airlock, its hatch swung open on the deck side, lockers in the quarters
		4: [
			{ o: airlock(), along: 0, y: 0, out: MID },
			{ o: hatch(), along: -0.72, y: 0 },
			{ o: lockers(3), along: -1.55, y: 0, side: -1 }
		],
		// deck | galley: the airlock; food tubes and the pan rail face the galley
		6: [
			{ o: airlock(), along: -1.0, y: 0, out: MID },
			{ o: foodTubes(), along: -2.2, y: 0.3, side: -1 },
			{ o: panRail(0.55), along: -1.68, y: 0.86, side: -1 }
		],
		// deck | reactor
		7: [{ o: airlock(), along: 0, y: 0, out: MID }],
		// quarters | reactor: the airlock, a hatch open on the quarters side
		9: [
			{ o: airlock(), along: 1.0, y: 0, out: MID },
			{ o: hatch(), along: 1.95, y: 0 }
		],
		// galley | reactor: the airlock, the burst pipe in the galley, the valve rack in the reactor room
		11: [
			{ o: airlock(), along: 1.0, y: 0, out: MID },
			{ o: burstPipe(0.9, 85), along: 1.9, y: 0.55 },
			{ o: tubeRack(4, 83), along: 1.95, y: 0.3, side: -1 }
		]
	};
};

/**
 * The black starfield the station floats in, unlit (`MeshBasicMaterial`): daylight can't grey it,
 * and it is the cheapest surface there is, which matters for the plane that fills most of the screen.
 */
const space = (): Material => new MeshBasicMaterial({ map: tiled(deepSpace(97), 36, 36) });

/** A plain metal surface with a map (standard, no clearcoat): for the big platform and base slabs. */
const plainMetal = (map: Texture, metalness = 0.7, roughness = 0.45): Material =>
	new MeshStandardMaterial({ map, metalness, roughness });

/** The aether-station dressing of the house. */
export const spaceHouse = (): HouseDressing => {
	resetSpaceKit();
	const furniture: Object3D[] = [
		...platform(),
		// a riveted, hazard-striped coaming across every doorway (the airlock frames hide on lowered walls)
		at(coaming(), 0.5, 0, pi / 2),
		at(coaming(), -1.0, 0.5),
		at(coaming(), 0, 0.5),
		at(coaming(), 1.0, 0.5),
		at(coaming(), -0.5, 1.0, pi / 2),
		// control deck: the chair on its compass rose, the console bank round it facing the viewport
		at(deckRose(0.3), -1.0, -0.95),
		at(captainChair(), -1.0, -0.95, pi),
		at(consoleBank(5, 0.85, (pi * 5) / 6, 71, 'deck-console'), -1.0, -0.95),
		...[-2.12, -1.74, -1.36].map((z, i) =>
			at(mainframe(77 + i, `deck-mainframe-${i + 1}`), -2.39, z, pi / 2)
		),
		at(periscope(), 0.14, -2.14, -pi / 4),
		at(chartTable(7), -1.85, -0.15, 0.1),
		// story: the chart's other half on the floor, a pocket watch dropped by the chair
		at(tornChart(0.36, 0.2, 8), -1.25, 0.1, 2.6),
		at(pocketWatch(9), -0.45, -0.45, jitter(-0.45, -0.45, 1)),
		// quarters: the bunks against the back wall, a sea chest under the porthole, the suit, the washstand
		rugAt(0.8, 0.5, persian('#6a1418', '#1d2a4a', '#d8b060', '#b08a4a', '#1a0808', 13), 1.1, -1.75),
		at(bunks(0.9), 1.05, -2.5),
		at(seaChest(), 2.0, -2.3),
		at(divingSuit(), 2.2, -1.25, -pi / 2 + 0.5),
		at(washstand(ceramic('#ffffff', marble('#ece4d8', '#8a7a68', 7))), 2.33, -0.2, -pi / 2),
		// story: tea frozen mid-air leaving its cup, a bundle of letters dropped
		at(floatingTea(23), 1.35, -1.0, -0.4),
		at(droppedPapers(27, '#2a3a5a'), 1.6, -0.35),
		// galley: the range against the left wall, the mess table
		at(boilerStove(51), -2.27, 1.0, pi / 2),
		at(longTable(0.9), -1.45, 1.95),
		// story: soot below the burst pipe, a copper pan dropped in a spill of flour
		at(spill(0.14, 55, painted('#1a120c', undefined, 0.95)), -0.68, 1.9, 0, F + 0.001),
		at(fallenPan(57), -1.55, 1.15),
		// reactor room: the core, two mainframes and a console, the boiler, the Tesla coil
		at(reactor(81), 1.0, 1.55),
		// ambient: a small brass automaton circling the core on its rounds
		at(
			point('mover', {
				label: 'Automaton',
				model: 'space-automaton',
				mode: 'loop',
				points: patrol(0.74),
				scale: 2.6,
				speed: 0.09,
				dip: [7, 15],
				night: 0.6
			}),
			1.0,
			1.55
		),
		...[1.72, 2.1].map((x, i) => at(mainframe(87 + i, `reactor-mainframe-${i + 1}`), x, 0.65)),
		at(consoleDesk(0.4, 91, 'reactor-console', 2), 2.3, 1.55, -pi / 2),
		at(boiler(63, true), 2.2, 2.22, -pi / 2),
		at(teslaCoil(61), -0.18, 2.22, -0.6),
		// story: a valve smashed on the deck under the rack
		at(smashedTube(65), -0.25, 1.65)
	];
	const lamps: Lamp[] = [
		{ at: [-1.0, F + 1.05, -1.45], scale: 0.6, color: '#ffd8a8', distance: 2.4 },
		{ at: [0.75, F + 0.75, -2.15], scale: 0.5, color: '#ffd08a', distance: 1.8 },
		{ at: [-2.0, F + 0.22, 1.0], scale: 0.7, color: '#ff7a2a', distance: 1.8 },
		{ at: [1.0, F + 0.9, 1.55], scale: 0.8, color: '#5ae6ff', distance: 2.2 },
		{ at: [-0.3, F + 0.6, 1.95], scale: 0.4, color: '#ffa040', distance: 1.2 }
	];
	return {
		rooms: stationRooms(),
		hang: hangs(),
		holes: {
			0: [
				[-1.55, -0.45, 0.2, 1.3],
				[1.75, 2.25, 0.6, 1.1]
			],
			1: [
				[-0.75, -0.15, 0.45, 1.05],
				[1.79, 2.21, 0.66, 1.08]
			]
		},
		exterior: {
			brick: metalMap(plating('#4a5258', '#1c2024', '#a08050', 92), 0.7, 0.45),
			plinth: iron(),
			shell: gunmetal(),
			inner: gunmetal(),
			cap: brass()
		},
		table: space(),
		base: plainMetal(plating('#3a4248', '#15191c', '#a08050', 93)),
		baseTrim: brass(),
		furniture,
		lamps
	};
};
