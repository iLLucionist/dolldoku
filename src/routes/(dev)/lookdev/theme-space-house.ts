/**
 * SPIKE-002 round 4 (throwaway): the dollhouse dressed as a toy-maker's space station: a hand-made
 * model kit, not sleek CG. Painted metal panels with rivets and grime; rubber, carpet, grating;
 * chunky enamel consoles with glowing CRT screens, caged bulkhead lamps, portholes onto a starfield,
 * and the house standing on a cutting mat on a dark workbench. Four rooms, each its own hue and
 * value (dark command deck and hydroponics diagonally opposite the light quarters and galley):
 * - COMMAND DECK: navy panels with an amber stripe, hazard kick plates, slate coin-rubber deck;
 *   consoles, a red captain's chair, a star chart. Story: a spilt coffee bulb, a dropped cracked tablet.
 * - QUARTERS: butter-yellow panels with a rust stripe, caramel quilted vinyl, orange carpet tiles;
 *   stacked bunk pods, lockers (one ajar). Story: a cracked helmet, a dropped logbook and printouts.
 * - GALLEY: white panels with a tomato stripe, white tiles, a red-and-cream checker floor; a food
 *   dispenser, a counter with a hot plate, a round table with meal trays. Story: scattered ration
 *   packs, a tray dropped upside down in a spill of green paste.
 * - HYDROPONICS: bottle-green panels, vent grilles, a bar grating deck; plant racks under
 *   magenta grow lights, a water tank. Story: an open wall panel sparking, a dropped wrench and bolts.
 * Same kit and conventions as `victorian.ts`: origin at the floor point under a piece, front +z.
 */
import {
	CylinderGeometry,
	SphereGeometry,
	ExtrudeGeometry,
	type Material,
	MeshPhysicalMaterial,
	type Object3D,
	Path,
	Shape,
	type Texture
} from 'three';
import {
	at,
	boxFloor,
	F,
	type Hang,
	type HouseDressing,
	type Lamp,
	type RoomDef
} from './house.ts';
import {
	arch,
	ball,
	block,
	ceramic,
	disc,
	fabric,
	glow,
	group,
	lathe,
	leaf,
	leafMat,
	leather,
	mesh,
	painted,
	puffy,
	rbox,
	rod,
	curtain
} from './kit.ts';
import { droppedPapers, jitter, lay, spill } from './story.ts';
import { checker, dial, metro, planks, rng, tiled } from './textures.ts';
import {
	carpetTiles,
	coinRubber,
	cuttingMat,
	type Floor,
	grating,
	hullPanels,
	kickPlate,
	screen,
	type Screen,
	sign,
	starChart,
	starfield
} from './theme-space-tex.ts';
import { limb } from './dolls.ts';
import { bar, ring } from './victorian.ts';

type V3 = [number, number, number];
const TAU = Math.PI * 2;
const pi = Math.PI;

// ---------------------------------------------------------------------------------------------
// Materials
// ---------------------------------------------------------------------------------------------

const own = new Map<string, Material>();
/** Memoizes one of this theme's own materials (the kit has no emissive-map or metal-paint maker). */
const memo = (key: string, make: () => Material): Material =>
	own.get(key) ?? own.set(key, make()).get(key)!;

/** Bare or brushed metal: struts, rails, bolts, trims. */
const steel = (color = '#9aa3ad', rough = 0.38): Material =>
	memo(
		`steel${color}${rough}`,
		() => new MeshPhysicalMaterial({ color, metalness: 0.75, roughness: rough })
	);

/** Glossy enamel paint, the model kit's main finish. */
const enamel = (color: string): Material => painted(color, undefined, 0.34);

/** Matte rubber or vinyl. */
const rubber = (color: string): Material => painted(color, undefined, 0.9);

/** A lit screen: the texture glows through glossy glass. */
const lit = (tex: Texture, k = 1.3): Material =>
	memo(
		`lit${tex.uuid}${k}`,
		() =>
			new MeshPhysicalMaterial({
				color: '#101010',
				emissive: '#ffffff',
				emissiveMap: tex,
				emissiveIntensity: k,
				roughness: 0.2,
				clearcoat: 1,
				clearcoatRoughness: 0.05
			})
	);

/** A screen material by kind, colour and seed. */
const crt = (kind: Screen, color: string, seed: number, k = 1.3): Material =>
	lit(screen(kind, color, seed), k);

/** A deck floor: map and bump on the top, a plain edge; `metal` for the grating. */
const deck = (
	f: Floor,
	edge: string,
	w: number,
	d: number,
	tile: number,
	metal = false
): Material[] => {
	const [map, bump] = [tiled(f.map, w / tile, d / tile), tiled(f.bump, w / tile, d / tile)];
	const top = new MeshPhysicalMaterial({
		map,
		bumpMap: bump,
		bumpScale: 1.4,
		metalness: metal ? 0.55 : 0,
		roughness: metal ? 0.5 : 0.78,
		clearcoat: metal ? 0 : 0.1
	});
	return boxFloor(top, painted(edge));
};

// ---------------------------------------------------------------------------------------------
// Rooms
// ---------------------------------------------------------------------------------------------

/** The four rooms: names for the tags, panel "papers", kick-plate dados, trims and decks. */
const spaceRooms = (): RoomDef[] => [
	{
		name: 'COMMAND DECK',
		x: [-2.5, 0.5],
		z: [-2.5, 0.5],
		paper: hullPanels('#263553', '#121a2c', '#e09a2c', 11),
		floor: () => deck(coinRubber('#353d4c', 12), '#1c2028', 3, 3, 0.5),
		style: {
			dado: 0.3,
			wains: painted('#ffffff', kickPlate('hazard', '#2c3038', 13), 0.5),
			trim: steel('#8c949e'),
			pediment: false
		}
	},
	{
		name: 'QUARTERS',
		x: [0.5, 2.5],
		z: [-2.5, 0.5],
		paper: hullPanels('#ecd9a4', '#b49a64', '#c4582a', 21),
		floor: () => deck(carpetTiles('#c8743a', '#b8642e', 22), '#5a3018', 2, 3, 0.6),
		style: {
			dado: 0.3,
			wains: painted('#ffffff', kickPlate('quilt', '#b0743c', 23), 0.6),
			trim: enamel('#6a3e1e'),
			pediment: false
		}
	},
	{
		name: 'GALLEY',
		x: [-2.5, -0.5],
		z: [0.5, 2.5],
		paper: hullPanels('#efebe2', '#b8b2a6', '#d2402e', 31),
		floor: () =>
			boxFloor(
				painted('#ffffff', tiled(checker(8, '#c8402e', '#ece4d4'), 2, 2), 0.45),
				painted('#7a2418')
			),
		style: {
			dado: 0.3,
			wains: painted('#ffffff', metro('#f6f3ec', '#c4bcae'), 0.2),
			trim: enamel('#c8382a'),
			pediment: false
		}
	},
	{
		name: 'HYDROPONICS',
		x: [-0.5, 2.5],
		z: [0.5, 2.5],
		paper: hullPanels('#24452f', '#10261a', '#d8c43a', 41),
		floor: () => deck(grating('#5a6e60', 42), '#1a2a20', 3, 2, 0.5, true),
		style: {
			dado: 0.3,
			wains: painted('#ffffff', kickPlate('grille', '#2e4a36', 43), 0.55),
			trim: steel('#7e8a82'),
			pediment: false
		}
	}
];

// ---------------------------------------------------------------------------------------------
// Fittings: portholes, bulkhead lamps, pipes, signs
// ---------------------------------------------------------------------------------------------

const shapes = new Map<string, ExtrudeGeometry>();
/** A square bezel with a round hole (side `s`, hole radius `r`), `t` thick, centred on z = 0. */
const bezel = (s: number, r: number, t: number): ExtrudeGeometry => {
	const key = `${s},${r},${t}`;
	const hit = shapes.get(key);
	if (hit) return hit;
	const h = s / 2;
	const c = 0.04;
	const sh = new Shape();
	sh.moveTo(-h + c, -h);
	sh.lineTo(h - c, -h);
	sh.quadraticCurveTo(h, -h, h, -h + c);
	sh.lineTo(h, h - c);
	sh.quadraticCurveTo(h, h, h - c, h);
	sh.lineTo(-h + c, h);
	sh.quadraticCurveTo(-h, h, -h, h - c);
	sh.lineTo(-h, -h + c);
	sh.quadraticCurveTo(-h, -h, -h + c, -h);
	sh.holes.push(new Path().absarc(0, 0, r, 0, TAU, true));
	const g = new ExtrudeGeometry(sh, {
		depth: t,
		bevelEnabled: true,
		bevelThickness: 0.004,
		bevelSize: 0.004,
		bevelSegments: 1,
		curveSegments: 20
	});
	g.translate(0, 0, -t / 2);
	shapes.set(key, g);
	return g;
};

/**
 * A porthole filling a wall hole `s` square (hang it with `out: -0.05`, `y` at the sill): a
 * starfield set back in the wall, a lined round tube, bolted bezels inside and out.
 */
const porthole = (s: number, frame: Material): Object3D => {
	const r = s * 0.4;
	const tube = new CylinderGeometry(r, r, 0.1, 20, 1, true);
	tube.rotateX(pi / 2);
	return group(
		[
			block([s, s, 0.004], lit(starfield(7), 1.6), [0, 0, -0.045], 0.001),
			mesh(tube, steel('#5a626c', 0.5), [0, s / 2, 0], 0, false),
			mesh(bezel(s + 0.05, r, 0.02), frame, [0, s / 2, 0.06]),
			mesh(bezel(s + 0.05, r, 0.02), steel('#8a929c'), [0, s / 2, -0.06]),
			...Array.from({ length: 8 }, (_, i) => {
				const a = (i / 8) * TAU + pi / 8;
				return mesh(ball(0.009, 6), steel('#c0c6cc', 0.3), [
					Math.cos(a) * (r + 0.03),
					s / 2 + Math.sin(a) * (r + 0.03),
					0.072
				]);
			})
		],
		[0, 0, 0]
	);
};

/** A caged bulkhead lamp on a wall: a glowing glass dome behind three wire guards. */
const bulkheadLamp = (): Object3D => {
	const g = glow('#fff4dc', '#ffd59a', 2.4);
	const dome = mesh(ball(0.055, 12), g, [0, 0, 0.02]);
	dome.scale.set(1, 1, 0.7);
	const ringM = mesh(
		lathe(
			'spbulkring',
			Array.from({ length: 7 }, (_, i): [number, number] => [
				0.062 + Math.cos((i / 6) * TAU) * 0.008,
				Math.sin((i / 6) * TAU) * 0.008
			]),
			16
		),
		enamel('#2c2f36'),
		[0, 0, 0.012]
	);
	ringM.rotation.x = pi / 2;
	return group([
		dome,
		ringM,
		bar(0.004, 0.13, steel(), [0, 0, 0.066], 'y', 5),
		bar(0.004, 0.13, steel(), [0, 0, 0.066], 'x', 5),
		bar(0.004, 0.1, steel(), [0, 0, 0.068], 'z', 5)
	]);
};

/** A run of two pipes along a wall (`len` long, centred), clamped with brackets, a valve wheel. */
const pipes = (len: number, paintC: string): Object3D => {
	const wheel = mesh(
		lathe(
			'spvalve',
			Array.from({ length: 7 }, (_, i): [number, number] => [
				0.04 + Math.cos((i / 6) * TAU) * 0.006,
				Math.sin((i / 6) * TAU) * 0.006
			]),
			14
		),
		enamel('#d23a2a'),
		[len * 0.3, 0.02, 0.09]
	);
	wheel.rotation.x = pi / 2;
	const n = Math.max(2, Math.round(len / 0.45));
	return group([
		bar(0.018, len, enamel(paintC), [0, 0.02, 0.03], 'x', 10),
		bar(0.011, len, steel('#a8afb6'), [0, -0.03, 0.022], 'x', 8),
		...Array.from({ length: n }, (_, i) =>
			block(
				[0.03, 0.09, 0.05],
				steel('#5a6068'),
				[-len / 2 + ((i + 0.5) * len) / n, -0.05, 0.025],
				0.006
			)
		),
		bar(0.01, 0.06, steel(), [len * 0.3, 0.02, 0.06], 'z', 6),
		wheel
	]);
};

/** A flat enamel sign standing proud of a wall. */
const wallSign = (text: string, bg: string, w = 0.3): Object3D =>
	block([w, w / 4, 0.008], enamel('#ffffff'), [0, 0, 0.004], 0.003).add(
		mesh(
			rbox(w - 0.004, w / 4 - 0.004, 0.002, 0.001),
			painted('#ffffff', sign(text, bg), 0.4),
			[0, 0, 0.0045]
		)
	);

/** A red fire extinguisher on a wall bracket. */
const extinguisher = (): Object3D =>
	group([
		mesh(
			lathe(
				'spext',
				[
					[0, 0],
					[0.04, 0],
					[0.042, 0.02],
					[0.042, 0.19],
					[0.03, 0.22],
					[0.012, 0.23],
					[0, 0.23]
				],
				14
			),
			enamel('#c8261c'),
			[0, 0, 0.05]
		),
		block([0.06, 0.03, 0.02], steel(), [0, 0.23, 0.05], 0.004),
		bar(0.006, 0.12, rubber('#1a1a1a'), [0.03, 0.17, 0.09], 'y', 6),
		block([0.06, 0.02, 0.05], steel('#5a6068'), [0, 0.08, 0.025], 0.004)
	]);

/** A framed glowing panel on a wall (`w` × `h`): the star chart, a menu board. */
const wallScreen = (w: number, h: number, m: Material, frame: Material): Object3D =>
	group([
		block([w + 0.05, h + 0.05, 0.025], frame, [0, 0, 0.0125], 0.008),
		block([w, h, 0.006], m, [0, 0.025, 0.026], 0.002),
		...[-1, 1].map((s) =>
			mesh(ball(0.007, 6), steel('#c0c6cc'), [s * (w / 2 + 0.012), h + 0.035, 0.027])
		)
	]);

// ---------------------------------------------------------------------------------------------
// Command deck
// ---------------------------------------------------------------------------------------------

/** A row of coloured buttons and toggles on a panel top (local y = 0). */
const buttons = (w: number, z: number, seed: number): Object3D[] => {
	const r = rng(seed);
	const cols = ['#e0402e', '#f0c030', '#40b060', '#f4efe2'];
	return Array.from({ length: Math.round(w / 0.05) }, (_, i) =>
		r() < 0.65
			? mesh(ball(0.009, 6), ceramic(cols[Math.floor(r() * 4)]), [
					-w / 2 + 0.03 + i * 0.05,
					0.004,
					z
				])
			: block([0.012, 0.022, 0.012], steel('#d0d4d8'), [-w / 2 + 0.03 + i * 0.05, 0, z], 0.003)
	);
};

/**
 * A command console `w` wide: an enamel cabinet, a sloping desk with screens and buttons, an
 * upright with a big screen. `kinds` pick what the screens show.
 */
const consoleDesk = (w: number, body: string, kinds: Screen[], seed: number): Object3D => {
	const d = 0.34;
	const sw = (w - 0.08) / kinds.length;
	const slope = group([
		block([w, 0.03, 0.2], enamel(body), [0, 0, 0], 0.012),
		...kinds.map((k, i) =>
			block(
				[sw - 0.03, 0.006, 0.1],
				crt(k, i % 2 ? '#7af0a0' : '#6ad8ff', seed + i),
				[-w / 2 + 0.04 + (i + 0.5) * sw, 0.03, -0.02],
				0.002
			)
		),
		group(buttons(w - 0.08, 0.06, seed), [0, 0.03, 0])
	]);
	slope.position.set(0, 0.34, 0.04);
	slope.rotation.x = 0.42;
	return group([
		block([w, 0.34, d * 0.75], enamel(body), [0, 0, -d * 0.12], 0.02),
		block([w - 0.04, 0.05, 0.02], rubber('#1a1c22'), [0, 0, 0.13], 0.004),
		slope,
		block([w, 0.3, 0.07], enamel(body), [0, 0.34, -d / 2 + 0.04], 0.015),
		block(
			[w * 0.5, 0.18, 0.006],
			crt('radar', '#7af0a0', seed + 9, 1.5),
			[0, 0.42, -d / 2 + 0.077],
			0.002
		),
		block([w + 0.02, 0.025, 0.1], steel('#8c949e'), [0, 0.64, -d / 2 + 0.05], 0.008)
	]);
};

/** The captain's swivel chair: a steel pedestal, a red padded seat and tall back, control arms. */
const captainChair = (color: string): Object3D =>
	group([
		mesh(
			lathe(
				'spcapbase',
				[
					[0, 0],
					[0.15, 0],
					[0.14, 0.022],
					[0.035, 0.035],
					[0, 0.035]
				],
				16
			),
			steel('#7a828c')
		),
		mesh(rod(0.028, 0.22, 10), steel(), [0, 0.03, 0]),
		mesh(puffy(0.36, 0.07, 0.34, 0.03, 0.3), leather(color), [0, 0.27, 0.01]),
		mesh(arch(0.36, 0.52, 0.07), leather(color), [0, 0.26, -0.16]),
		mesh(arch(0.26, 0.4, 0.03), leather('#2a1416'), [0, 0.32, -0.12]),
		...[-1, 1].flatMap((s) => [
			block([0.065, 0.045, 0.3], enamel('#2a2e36'), [s * 0.215, 0.33, 0.01], 0.015),
			block([0.02, 0.07, 0.02], steel(), [s * 0.215, 0.26, 0.0], 0.005),
			block(
				[0.045, 0.006, 0.1],
				crt(s > 0 ? 'bars' : 'text', '#ffb040', 60 + s),
				[s * 0.215, 0.375, 0.07],
				0.002
			)
		])
	]);

/** A drink bulb (a squeeze ball with a straw) on its side, coffee run out across the deck. */
const coffeeBulb = (seed: number): Object3D =>
	group([
		lay(
			group([
				mesh(ball(0.035, 12), ceramic('#f2efe8'), [0, 0.035, 0]),
				mesh(rod(0.0045, 0.06, 6), enamel('#e0402e'), [0, 0.065, 0]),
				mesh(
					lathe('spbulbband', [
						[0.036, 0.03],
						[0.0365, 0.04]
					]),
					enamel('#d2402e'),
					[0, 0, 0]
				)
			]),
			0,
			pi / 2 - 0.2,
			0.7
		),
		spill(0.08, seed, painted('#3a1e10', undefined, 0.05), [-0.09, 0.001, 0.02])
	]);

/** A tablet dropped face up, its screen cracked and showing an error. */
const crackedTablet = (): Object3D =>
	group([
		block([0.16, 0.012, 0.11], enamel('#2c2f36'), [0, 0, 0], 0.006),
		block([0.14, 0.003, 0.09], crt('error', '#ff4a3a', 71, 1.1), [0, 0.012, 0], 0.001)
	]);

// ---------------------------------------------------------------------------------------------
// Quarters
// ---------------------------------------------------------------------------------------------

/** Two stacked bunk pods `len` long: frame, mattresses, blankets, pillows, reading lights, a curtain, a ladder. */
const bunkPods = (len: number): Object3D => {
	const frame = enamel('#e6dcc4');
	const d = 0.5;
	const level = (y: number, blanket: string): Object3D[] => [
		mesh(puffy(len - 0.08, 0.07, d - 0.08, 0.03, 0.25), fabric('#f2ede2'), [0, y + 0.035, 0]),
		mesh(puffy(len * 0.62, 0.04, d - 0.06, 0.02, 0.3), fabric(blanket), [
			len * 0.17,
			y + 0.075,
			0.01
		]),
		mesh(puffy(0.22, 0.06, 0.3, 0.025, 0.5), fabric('#ffffff'), [-len / 2 + 0.17, y + 0.09, -0.04]),
		block(
			[0.14, 0.018, 0.03],
			glow('#fff0d0', '#ffc47a', 2.2),
			[-len / 2 + 0.2, y + 0.4, -d / 2 + 0.05],
			0.006
		)
	];
	return group([
		...[-1, 1].map((s) => block([0.04, 1.05, d], frame, [s * (len / 2 - 0.02), 0, 0], 0.015)),
		block([len, 1.05, 0.03], enamel('#cfc2a4'), [0, 0, -d / 2 + 0.015], 0.01),
		block([len, 0.12, d], frame, [0, 0, 0], 0.015),
		...[-1, 1].map((s) =>
			block([len * 0.4, 0.07, 0.01], enamel('#b8642e'), [s * len * 0.22, 0.025, d / 2], 0.006)
		),
		block([len, 0.04, d], frame, [0, 0.5, 0], 0.012),
		block([len + 0.02, 0.05, d + 0.02], frame, [0, 1.0, 0], 0.015),
		...level(0.12, '#3a6aa8'),
		...level(0.54, '#c8602e'),
		mesh(curtain(0.5, 0.42, 4, 0.35, 0.25), fabric('#c8602e', undefined, true), [
			len / 2 - 0.3,
			0.56,
			d / 2 - 0.01
		]),
		bar(0.006, len, steel(), [0, 0.99, d / 2 - 0.01], 'x', 6),
		// the ladder at the foot end
		...[-1, 1].map((s) =>
			bar(0.008, 0.9, steel(), [-len / 2 + 0.12 + s * 0.06, 0.55, d / 2 + 0.03], 'y', 6)
		),
		...[0.25, 0.42, 0.6, 0.78].map((y) =>
			bar(0.006, 0.12, steel(), [-len / 2 + 0.12, y, d / 2 + 0.03], 'x', 6)
		)
	]);
};

/** A row of `n` lockers; the one at `ajar` stands open with an orange suit hanging inside. */
const lockers = (n: number, colour: string, ajar: number): Object3D => {
	const w = 0.22;
	return group(
		Array.from({ length: n }, (_, i) => {
			const x = (i - (n - 1) / 2) * (w + 0.01);
			const door = group([
				block([w - 0.01, 0.94, 0.012], enamel(colour), [w / 2, 0, 0], 0.004),
				...[0, 1, 2, 3].map((k) =>
					block([0.12, 0.008, 0.004], rubber('#1a1a1a'), [w / 2, 0.78 + k * 0.025, 0.007], 0.002)
				),
				block([0.012, 0.06, 0.012], steel(), [w - 0.04, 0.45, 0.01], 0.003),
				block([0.08, 0.025, 0.003], painted('#f4efe2'), [w / 2, 0.66, 0.007], 0.001)
			]);
			door.position.set(x - w / 2 + 0.005, 0.03, 0.13);
			if (i === ajar) door.rotation.y = -1.2;
			return group([
				block([w, 1.0, 0.25], enamel(colour), [x, 0, 0], 0.01),
				...(i === ajar
					? [
							block([w - 0.03, 0.92, 0.01], rubber('#22201c'), [x, 0.04, 0.12], 0.002),
							mesh(puffy(0.14, 0.5, 0.08, 0.03, 0.2), fabric('#e0641e'), [x, 0.35, 0.06]),
							mesh(ball(0.05, 8), enamel('#f2efe8'), [x, 0.68, 0.06])
						]
					: []),
				door
			]);
		})
	);
};

/** A space helmet on its side, its visor cracked across. */
const crackedHelmet = (): Object3D => {
	// the visor: a patch of the dome facing +z, its map a cracked dark glass
	const visor = new SphereGeometry(0.104, 14, 8, pi / 2 - 0.95, 1.9, 0.75, 1.25);
	return lay(
		group([
			mesh(ball(0.1, 14), enamel('#f0ede6'), [0, 0.1, 0]),
			mesh(visor, ceramic('#ffffff', screen('error', '#3a5a7a', 99)), [0, 0.1, 0]),
			ring(0.075, 0.014, steel('#9aa3ad'), [0, 0.012, 0], 16),
			ring(0.101, 0.008, enamel('#e0641e'), [0, 0.13, 0], 18)
		]),
		0.35,
		pi / 2 - 0.25,
		0.5
	);
};

// ---------------------------------------------------------------------------------------------
// Galley
// ---------------------------------------------------------------------------------------------

/** The food dispenser: a white cabinet with a red header sign, a menu screen, a lit nozzle bay, big buttons. */
const foodDispenser = (): Object3D =>
	group([
		block([0.62, 0.92, 0.3], enamel('#ebe6dc'), [0, 0, 0], 0.025),
		block([0.62, 0.14, 0.32], enamel('#c8382a'), [0, 0.92, 0], 0.025),
		mesh(
			rbox(0.5, 0.09, 0.004, 0.002),
			painted('#ffffff', sign('NUTRI-MAT', '#c8382a'), 0.4),
			[0, 0.99, 0.162]
		),
		block([0.24, 0.16, 0.006], crt('menu', '#7af0a0', 81), [-0.14, 0.62, 0.15], 0.003),
		// the nozzle bay: a dark recess lit from above, a cup waiting under the nozzle
		block([0.22, 0.26, 0.02], rubber('#1e1c1a'), [0.13, 0.3, 0.145], 0.004),
		block([0.18, 0.012, 0.02], glow('#fff6e0', '#ffe0a0', 2.4), [0.13, 0.54, 0.155], 0.004),
		mesh(rod(0.012, 0.06, 8), steel(), [0.13, 0.47, 0.17]),
		mesh(
			lathe('spcup', [
				[0, 0],
				[0.025, 0],
				[0.03, 0.06],
				[0.027, 0.06],
				[0.022, 0.004],
				[0, 0.004]
			]),
			ceramic('#f0a030'),
			[0.13, 0.31, 0.17]
		),
		block([0.22, 0.014, 0.08], steel('#5a6068'), [0.13, 0.3, 0.17], 0.003),
		...['#e0402e', '#f0c030', '#40b060'].map((c, i) =>
			mesh(ball(0.022, 10), ceramic(c), [-0.2 + i * 0.065, 0.45, 0.16])
		),
		block([0.58, 0.06, 0.02], rubber('#1a1c22'), [0, 0, 0.15], 0.004)
	]);

/** A cooking ring glowing on a counter top at (x, y). */
const hotPlate = (x: number, y: number): Object3D => {
	const p = mesh(disc(18), glow('#3a0a04', '#ff4a1a', 1.6), [x, y, 0], 0, false);
	p.rotation.x = -pi / 2;
	p.scale.set(0.06, 0.06, 1);
	return p;
};

/** A steel counter with a glowing hot plate and a kettle. */
const counter = (w: number): Object3D =>
	group([
		block([w, 0.44, 0.32], enamel('#ebe6dc'), [0, 0, 0], 0.02),
		...[-1, 1].map((s) =>
			block([w / 2 - 0.03, 0.34, 0.008], enamel('#d8d0c2'), [s * (w / 4), 0.05, 0.16], 0.004)
		),
		block([w + 0.02, 0.025, 0.34], steel('#b8bec4', 0.3), [0, 0.44, 0], 0.006),
		hotPlate(-w / 4, 0.467),
		mesh(
			lathe('spkettle', [
				[0, 0],
				[0.05, 0],
				[0.055, 0.04],
				[0.045, 0.09],
				[0.015, 0.1],
				[0.02, 0.115],
				[0, 0.115]
			]),
			enamel('#3a6aa8'),
			[w / 4, 0.466, 0]
		)
	]);

/** A round pedestal table with two meal trays of coloured paste. */
const mealTable = (): Object3D => {
	const tray = (x: number, z: number, rot: number): Object3D =>
		group(
			[
				block([0.2, 0.014, 0.14], steel('#c0c6cc', 0.3), [0, 0, 0], 0.004),
				...(
					[
						['#8ab83a', -0.05, -0.02],
						['#e0802a', 0.04, -0.03],
						['#7a4a2a', 0.0, 0.04]
					] as [string, number, number][]
				).map(([c, px, pz]) => {
					const b = mesh(ball(0.03, 8), ceramic(c), [px, 0.014, pz]);
					b.scale.set(1, 0.35, 0.8);
					return b;
				})
			],
			[x, 0.45, z],
			rot
		);
	return group([
		mesh(
			lathe('spmtbase', [
				[0, 0],
				[0.16, 0],
				[0.15, 0.02],
				[0, 0.02]
			]),
			steel('#7a828c')
		),
		mesh(rod(0.035, 0.42, 10), steel(), [0, 0.02, 0]),
		mesh(
			lathe(
				'spmttop',
				[
					[0, 0.42],
					[0.32, 0.42],
					[0.33, 0.43],
					[0.32, 0.45],
					[0, 0.45]
				],
				28
			),
			enamel('#f2efe8')
		),
		mesh(
			lathe(
				'spmtedge',
				[
					[0.322, 0.418],
					[0.334, 0.43],
					[0.322, 0.452]
				],
				28
			),
			enamel('#c8382a')
		),
		tray(-0.1, 0.04, 0.3),
		tray(0.12, -0.08, -0.5)
	]);
};

/** A pedestal stool with a red puffy seat. */
const stool = (): Object3D =>
	group([
		mesh(rod(0.02, 0.26, 8), steel(), [0, 0, 0]),
		mesh(
			lathe('spstoolfoot', [
				[0, 0],
				[0.1, 0],
				[0.09, 0.015],
				[0, 0.015]
			]),
			steel('#7a828c')
		),
		mesh(puffy(0.2, 0.06, 0.2, 0.05, 0.4), leather('#c8382a'), [0, 0.28, 0])
	]);

/** Ration packs scattered across the floor (seeded): foil and printed pillow packs. */
const rationPacks = (seed: number): Object3D => {
	const r = rng(seed);
	const cols = ['#c8ccd2', '#e0641e', '#3a6aa8', '#c8ccd2', '#f0c030', '#c8ccd2'];
	return group(
		cols.map((c, i) => {
			const a = r() * TAU;
			const d = 0.05 + r() * 0.2;
			const m = c === '#c8ccd2' ? steel(c, 0.25) : enamel(c);
			return mesh(
				puffy(0.07, 0.014, 0.1, 0.012, 0.6),
				m,
				[Math.cos(a) * d, 0.01 + i * 0.002, Math.sin(a) * d],
				r() * TAU
			);
		})
	);
};

/** A meal tray dropped upside down in a spill of green paste. */
const droppedTray = (seed: number): Object3D =>
	group([
		spill(0.1, seed, ceramic('#7ab03a'), [0.02, 0.001, 0.01]),
		lay(block([0.2, 0.014, 0.14], steel('#c0c6cc', 0.3), [0, 0, 0], 0.004), pi - 0.12, 0.05, 0.6)
	]);

// ---------------------------------------------------------------------------------------------
// Hydroponics
// ---------------------------------------------------------------------------------------------

/** A leafy plant: a rosette of leaves (seeded), with a few tomatoes on some. */
const plant = (seed: number): Object3D[] => {
	const r = rng(seed);
	const greens = ['#4a9a3a', '#5ab04a', '#3a8a40', '#6ac050'];
	const leaves = Array.from({ length: 5 }, (_, i) => {
		const l = mesh(
			leaf(0.07 + r() * 0.03, 0.03, 0.3),
			leafMat(greens[Math.floor(r() * 4)]),
			[0, 0.01 + r() * 0.02, 0],
			(i / 5) * TAU + r() * 0.5,
			false
		);
		l.rotation.z = 0.5 + r() * 0.3;
		return l;
	});
	const fruit =
		r() < 0.4
			? [0, 1].map((k) =>
					mesh(ball(0.014, 8), ceramic('#e0402e'), [0.03 - k * 0.05, 0.04, 0.02 * k])
				)
			: [];
	return [...leaves, ...fruit];
};

/** A plant rack `len` long: steel posts, two troughs of plants, a magenta grow-light bar over each. */
const plantRack = (len: number, seed: number): Object3D => {
	const post = steel('#8a948c');
	const grow = glow('#ffd0f4', '#ff4ad0', 3);
	const shelf = (y: number, k: number): Object3D[] => {
		const n = Math.round(len / 0.15);
		return [
			block([len, 0.08, 0.2], enamel('#ebe6dc'), [0, y, 0], 0.012),
			block([len - 0.03, 0.006, 0.17], rubber('#3a2618'), [0, y + 0.078, 0], 0.002),
			...Array.from({ length: n }, (_, i) =>
				group(plant(seed * 31 + k * 7 + i), [-len / 2 + (i + 0.5) * (len / n), y + 0.08, 0])
			),
			block([len - 0.06, 0.016, 0.04], grow, [0, y + 0.3, -0.02], 0.006),
			block([len - 0.04, 0.012, 0.06], steel('#5a6068'), [0, y + 0.316, -0.02], 0.004)
		];
	};
	return group([
		...[-1, 1].flatMap((sx) =>
			[-1, 1].map((sz) =>
				block([0.025, 0.96, 0.025], post, [sx * (len / 2 - 0.012), 0, sz * 0.1], 0.006)
			)
		),
		...shelf(0.12, 0),
		...shelf(0.5, 1),
		block([len, 0.03, 0.22], post, [0, 0.93, 0], 0.008)
	]);
};

/** A water tank: a white enamel drum with a green band, a lit sight glass, a gauge, pipes into the wall. */
const waterTank = (): Object3D => {
	const gauge = mesh(disc(16), painted('#ffffff', dial(), 0.3), [0, 0.5, 0.152]);
	gauge.scale.set(0.04, 0.04, 1);
	return group([
		mesh(
			lathe(
				'sptank',
				[
					[0, 0],
					[0.14, 0],
					[0.15, 0.03],
					[0.15, 0.62],
					[0.12, 0.68],
					[0.04, 0.7],
					[0, 0.7]
				],
				18
			),
			enamel('#e8e4da')
		),
		mesh(
			lathe(
				'sptankband',
				[
					[0.152, 0.16],
					[0.154, 0.24]
				],
				18
			),
			enamel('#2e6a40')
		),
		block([0.04, 0.32, 0.012], glow('#6ad8c0', '#2ab8a0', 0.9), [0, 0.26, 0.148], 0.006),
		gauge,
		bar(0.02, 0.3, steel('#8a948c'), [0, 0.6, -0.2], 'z', 8),
		bar(0.016, 0.25, enamel('#2e6a40'), [0.1, 0.1, -0.12], 'z', 8)
	]);
};

/** An access panel hanging open on a wall: a dark bay, spilling wires, a spark (glowing). */
const sparkingPanel = (): Object3D => {
	const door = group([
		block([0.28, 0.34, 0.012], enamel('#2e6a40'), [0.14, 0, 0], 0.004),
		block(
			[0.12, 0.03, 0.003],
			painted('#ffffff', sign('DANGER', '#d8a020', '#1a1a1a'), 0.4),
			[0.14, 0.24, 0.007],
			0.001
		)
	]);
	door.position.set(-0.15, 0, 0.04);
	door.rotation.y = -1.9;
	const spark = glow('#fff6d0', '#ffb040', 5);
	const wire = (c: string, a: V3, b: V3): Object3D => mesh(limb(a, b, 0.005, 0.005, 5), rubber(c));
	return group([
		block([0.32, 0.38, 0.04], steel('#5a6068'), [0, -0.02, 0.02], 0.006),
		block([0.27, 0.32, 0.01], rubber('#141414'), [0, 0.01, 0.041], 0.002),
		...[-0.07, 0, 0.07].map((x, i) =>
			block([0.05, 0.08, 0.03], enamel(['#3a6aa8', '#c8382a', '#e8e4da'][i]), [x, 0.2, 0.05], 0.004)
		),
		wire('#e0402e', [-0.05, 0.12, 0.06], [-0.02, -0.02, 0.14]),
		wire('#f0c030', [0.02, 0.12, 0.06], [0.06, 0.0, 0.16]),
		wire('#3a6aa8', [0.07, 0.15, 0.06], [0.1, 0.04, 0.12]),
		door,
		...[0, 1, 2].map((k) => {
			const s = block([0.06, 0.004, 0.004], spark, [0.0, 0.0, 0.0], 0.001);
			s.position.set(-0.02, 0.0, 0.15);
			s.rotation.z = (k / 3) * pi;
			return s;
		})
	]);
};

/** An open-ended wrench and a box-end, lying flat, with loose hex bolts and nuts around it (seeded). */
const droppedWrench = (seed: number): Object3D => {
	const r = rng(seed);
	const chrome = steel('#c8ced4', 0.25);
	return group([
		group(
			[
				block([0.2, 0.01, 0.022], chrome, [0, 0, 0], 0.004),
				ring(0.022, 0.007, chrome, [0.11, 0.007, 0], 14),
				...[-1, 1].map((s) =>
					block([0.035, 0.01, 0.012], chrome, [-0.115, 0, s * 0.017], 0.003, s * 0.3)
				)
			],
			[0, 0, 0],
			0.5
		),
		...Array.from({ length: 5 }, (_, i) => {
			const a = r() * TAU;
			const d = 0.1 + r() * 0.12;
			const bolt =
				i % 2
					? mesh(rod(0.01, 0.008, 6), chrome)
					: group([
							mesh(rod(0.011, 0.01, 6), chrome),
							mesh(rod(0.005, 0.045, 6), chrome, [0, 0.01, 0])
						]);
			const o = i % 2 ? group([bolt]) : lay(bolt, pi / 2, 0, r() * TAU);
			o.position.set(Math.cos(a) * d, 0.001, Math.sin(a) * d);
			return o;
		})
	]);
};

// ---------------------------------------------------------------------------------------------
// The table: a cutting mat on a dark workbench, a pot of paint and a hobby knife
// ---------------------------------------------------------------------------------------------

/** Glass for the paint pots on the bench. */
const jar = (): Material =>
	memo(
		'spjar',
		() =>
			new MeshPhysicalMaterial({
				color: '#e8eef0',
				roughness: 0.08,
				transmission: 0,
				transparent: true,
				opacity: 0.35,
				clearcoat: 1
			})
	);

/** What lies on the workbench round the house: a cutting mat, enamel paint pots, a hobby knife. */
const workbench = (): Object3D[] => {
	const Y = -0.3;
	const pot = (c: string, x: number, z: number): Object3D =>
		at(
			group([
				mesh(
					lathe(
						'sppot',
						[
							[0, 0],
							[0.11, 0],
							[0.11, 0.15],
							[0, 0.15]
						],
						16
					),
					jar()
				),
				mesh(
					lathe(
						'sppaint',
						[
							[0, 0.005],
							[0.104, 0.005],
							[0.104, 0.11],
							[0, 0.11]
						],
						16
					),
					enamel(c)
				),
				mesh(
					lathe(
						'sppotlid',
						[
							[0, 0.15],
							[0.116, 0.15],
							[0.116, 0.2],
							[0, 0.2]
						],
						16
					),
					rubber('#1a1a1a')
				)
			]),
			x,
			z,
			0,
			Y
		);
	return [
		at(
			group([
				mesh(
					rbox(8.6, 0.01, 7.4, 0.004),
					painted('#ffffff', tiled(cuttingMat(), 8.6 / 2, 7.4 / 2), 0.8),
					[0, 0.005, 0],
					0,
					false
				)
			]),
			0.3,
			0.2,
			0.02,
			Y
		),
		pot('#c8382a', 3.6, -2.4),
		pot('#2a5aa8', 3.85, -2.05),
		pot('#e8e0cc', 3.55, -1.75),
		at(
			group([
				mesh(rod(0.025, 0.7, 8), steel('#b8bec4', 0.3), [0, 0, 0]).rotateZ(pi / 2),
				block([0.06, 0.01, 0.03], steel('#e0e4e8', 0.15), [0.03, -0.02, 0], 0.002)
			]),
			3.9,
			0.9,
			0.6,
			Y + 0.03
		)
	];
};

// ---------------------------------------------------------------------------------------------
// The house
// ---------------------------------------------------------------------------------------------

/** Wall hangs: portholes, pipes, bulkhead lamps, the star chart, signs, the sparking panel. */
const hangs = (rs: RoomDef[]): Partial<Record<number, Hang[]>> => {
	const [command, , galley] = rs;
	return {
		0: [
			{ o: porthole(0.5, enamel('#2c3038')), along: -1.3, y: 0.72, out: -0.05 },
			{ o: porthole(0.44, enamel('#6a3e1e')), along: 1.8, y: 0.66, out: -0.05 },
			{ o: pipes(4.6, '#e09a2c'), along: 0, y: 1.32 },
			{ o: wallSign('DECK 01', '#1c2a44'), along: -0.3, y: 1.05 }
		],
		1: [
			{ o: porthole(0.5, enamel('#2c3038')), along: -1.35, y: 0.68, out: -0.05 },
			{ o: porthole(0.44, enamel('#c8382a')), along: 2.0, y: 0.66, out: -0.05 },
			{ o: bulkheadLamp(), along: -0.45, y: 1.05 },
			{ o: bulkheadLamp(), along: 1.25, y: 1.1 },
			{ o: pipes(4.6, '#d2402e'), along: 0, y: 1.34 }
		],
		// interior: the star chart faces the command deck; a menu board faces the galley
		4: [
			{
				o: wallScreen(0.7, 0.4, lit(starChart(5), 1.4), command.style.trim),
				along: -1.4,
				y: 0.34
			},
			{ o: wallSign('BUNKS', '#6a3e1e', 0.24), along: -0.75, y: 0.72, side: -1 }
		],
		6: [
			{ o: extinguisher(), along: -2.15, y: 0.3 },
			{ o: wallSign('GALLEY', '#c8382a', 0.26), along: -1.45, y: 0.78, side: -1 }
		],
		9: [
			{ o: sparkingPanel(), along: 1.95, y: 0.28, side: -1 },
			{ o: wallSign('HYDRO', '#2e6a40', 0.24), along: 1.6, y: 0.75, side: -1 }
		],
		11: [
			{
				o: wallScreen(0.36, 0.22, crt('menu', '#ffb040', 82, 1.2), galley.style.trim),
				along: 1.95,
				y: 0.45
			}
		],
		3: [{ o: wallSign('QUARTERS', '#6a3e1e', 0.34), along: -0.4, y: 1.1 }]
	};
};

/** The space station dressing of the house. */
export const spaceHouse = (): HouseDressing => {
	own.clear();
	const rs = spaceRooms();
	const furniture: Object3D[] = [
		...workbench(),
		// command deck: consoles under the porthole and along the left wall, the captain's chair, a radar table
		at(consoleDesk(1.2, '#3a4252', ['bars', 'text', 'wave'], 51), -1.3, -2.3),
		at(consoleDesk(0.8, '#3a4252', ['text', 'radar'], 55), -2.3, -0.55, pi / 2),
		at(captainChair('#b02a22'), -1.15, -1.25, pi + 0.25 + jitter(-1.15, -1.25, 0.12)),
		at(coffeeBulb(3), -0.6, -1.0),
		at(crackedTablet(), -1.7, -0.6, 0.5 + jitter(-1.7, -0.6, 0.3)),
		// quarters: bunk pods along the right wall, lockers on the back wall
		at(bunkPods(1.2), 2.24, -1.5, -pi / 2),
		at(lockers(3, '#b8642e', 2), 0.99, -2.36),
		at(crackedHelmet(), 1.3, -1.25, jitter(1.3, -1.25, 1)),
		at(droppedPapers(17, '#2a4a7a'), 1.55, -0.45),
		// galley: the dispenser against the command-deck wall, a counter under the porthole, the table
		at(foodDispenser(), -2.0, 0.7),
		at(counter(0.7), -2.33, 1.95, pi / 2),
		at(mealTable(), -1.35, 1.75),
		at(stool(), -1.35, 1.32, jitter(-1.35, 1.32, 0.3)),
		at(stool(), -0.92, 1.95, jitter(-0.92, 1.95, 0.3)),
		at(rationPacks(61), -1.0, 1.25),
		at(droppedTray(63), -1.75, 2.25),
		// hydroponics: plant racks along the front and right walls, the water tank in the corner
		at(plantRack(1.3, 71), 0.75, 2.36, pi),
		at(plantRack(1.1, 73), 2.36, 1.55, -pi / 2),
		at(waterTank(), -0.22, 2.2, pi),
		at(droppedWrench(75), 1.75, 0.92)
	];
	const lamps: Lamp[] = [
		{ at: [-1.3, F + 0.55, -2.0], scale: 0.6, color: '#6fdcff', distance: 2.0 },
		{ at: [-2.38, F + 1.05, -0.45], scale: 0.7, distance: 2.6 },
		{ at: [2.0, F + 0.85, -1.5], scale: 0.45, color: '#ffc88a', distance: 1.8 },
		{ at: [-2.38, F + 1.1, 1.25], scale: 0.75, distance: 2.4 },
		{ at: [1.6, F + 0.7, 1.9], scale: 0.85, color: '#ff6ad8', distance: 2.2 },
		{ at: [1.95, F + 0.42, 0.68], scale: 0.35, color: '#ff9a3a', distance: 1.2 }
	];
	const { map: bench } = planks(43, 24, 12, 10);
	return {
		rooms: rs,
		hang: hangs(rs),
		holes: {
			0: [
				[-1.55, -1.05, 0.72, 1.22],
				[1.58, 2.02, 0.66, 1.1]
			],
			1: [
				[-1.6, -1.1, 0.68, 1.18],
				[1.78, 2.22, 0.66, 1.1]
			]
		},
		exterior: {
			brick: painted('#ffffff', hullPanels('#c9ccd0', '#8a9096', '#d2402e', 91), 0.55),
			plinth: enamel('#2c3038'),
			shell: enamel('#aeb3b9'),
			inner: enamel('#c4c8cc'),
			cap: enamel('#3a3f48')
		},
		table: painted('#ffffff', tiled(bench, 36, 18), 0.85),
		base: enamel('#2c3038'),
		baseTrim: enamel('#1c2026'),
		furniture,
		lamps
	};
};
