/**
 * SPIKE-002 round 4 (throwaway): the snow theme, a Christmas lodge, the launch showpiece. Same
 * house, board, figure prototype and photographed-miniature light as the Victorian manor; only the
 * dressing changes. It is built to read as Christmas in one glance from the high main view: the
 * back and left walls (the two that stand in the main view) carry a lit fir swag with red bows
 * along the top and a wreath in every window, and the two hero pieces stand against them.
 * Rooms alternate dark and light on the diagonal, each in its own hue, so neighbours differ in hue
 * and value from straight above too:
 * - GREAT HALL (dark, green): holly-green damask with gold, dark oak boards, a green tartan rug; a
 *   big tiered tree with chunky baubles, fairy lights, a gold star and presents on a red skirt; a
 *   roaring fieldstone hearth with a lit swag, candles, a wreath and red-and-white knitted
 *   stockings; a polar-bear rug, oxblood club chairs, a stump table with cocoa and mince pies.
 * - NURSERY (light, blue): powder-blue folk paper with red hearts and white snowflakes, white
 *   boards, pale birch, a braided rug; log bunks and a cot under patchwork, a white rocking horse,
 *   a tall nutcracker, a lantern on a crate.
 * - KITCHEN (light, cream and red): cream folk paper over a falu-red dado, pale flagstones, a black
 *   cookstove, a painted dresser, a pine table with a gingerbread house, candy canes and mince pies.
 * - DINING ROOM (dark, crimson): crimson damask, walnut parquet, a crimson Persian carpet; the table
 *   laid for Christmas dinner (roast goose, pudding with holly, crackers, a candelabra), a sideboard
 *   with nutcrackers, poinsettias.
 * Outside: a falu-red lodge with white trim under snow: snow on every wall top and window sill,
 * icicles under the eaves, snow on the base and deep drifts against it, a snowy table with lit firs
 * behind the house, a snowman, a lamp post, a sled of presents and footprints to the house.
 * Story props (two per room, after the Nutshell Studies): a stocking pulled down with its sweets
 * spilt (one hook bare) and a present torn open; a nutcracker broken among walnut shells and a
 * pillow burst; the gingerbread house caved in and a plate of biscuits dropped; a glass of wine
 * knocked over on the cloth and a chair knocked down.
 * Six point lights: the hearth, the tree, the nursery lantern, the stove, the candelabra, the lamp post.
 * Ambient animations (round 5, `ambient.ts`, anchors in the pieces): the tree's fairy lights breathe out
 * of step and its star twinkles, the lit firs outside breathe too; the hearth burns with live tongues,
 * sparks up the flue and firelight flickering on the hearthstone and rug (the baked flames step aside);
 * glühwein steams on the cookstove, the kettle puffs now and then, the firebox flickers; every candle
 * and lantern flame wavers. Round 2 (`theme-snow-ambient.ts`): the nursery rocking horse rocks now and
 * then and the stockings over the fire sway, as top-layer copies while the baked ones step aside.
 */
import { type Material, MeshStandardMaterial } from 'three';
import {
	at,
	boxFloor,
	F,
	type Hang,
	type HouseDressing,
	type Lamp,
	parquet,
	plankFloor,
	type RoomDef,
	rugAt
} from './house.ts';
import { fabric, painted, wood } from './kit.ts';
import { jitter, lay } from './story.ts';
import { braided, damask, gingham, persian, ragRunner, tiled } from './textures.ts';
import type { LookTheme } from './themes.ts';
import { swingers } from './theme-snow-ambient.ts';
import { SNOW_REWARD } from './theme-snow-reward.ts';
import { snowCast } from './theme-snow-cast.ts';
import {
	bearRug,
	bunkBed,
	burstPillow,
	cookstove,
	cot,
	crate,
	droppedCookies,
	drySink,
	gingerbreadHouse,
	harvestTable,
	lantern,
	lodgeWindow,
	logBasket,
	mug,
	patchwork,
	snowMat,
	snowyFir,
	stumpTable,
	tornPresent
} from './theme-snow-kit.ts';
import {
	bank,
	footprints,
	giftSled,
	icicles,
	lampPost,
	litFir,
	snowman,
	snowRim
} from './theme-snow-out.ts';
import { boards, fieldstone, flagstone, folkPaper, snowField, tartan } from './theme-snow-tex.ts';
import {
	bigWreath,
	brokenNutcracker,
	caneJar,
	christmasTable,
	fallenStocking,
	grandHearth,
	grandTree,
	mincePies,
	nutcracker,
	poinsettia,
	rockingHorse,
	sideboard,
	spiltWine,
	swag
} from './theme-snow-xmas.ts';
import { chesterfield, dresser, kitchenChair } from './victorian.ts';

const pi = Math.PI;
/** The tabletop around the house (the base stands on it). */
const TABLE = -0.3;
/** Height of the swags under the cornice of the outer walls. */
const SWAG_Y = 1.4;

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
		paper: damask('#1b4a30', '#24603e', '#d4a74e'),
		floor: () => plankFloor(5, 24, 26, 3, 3, 6),
		style: {
			dado: 0.34,
			wains: wood('#ffffff', boards('#4a2a16', 3, 4), 0.7),
			trim: wood('#3a2010', undefined, 0.8),
			pediment: false
		}
	},
	{
		name: 'NURSERY',
		x: [0.5, 2.5],
		z: [-2.5, 0.5],
		paper: folkPaper('#bcd4ec', '#d0352c', '#ffffff'),
		floor: () => plankFloor(17, 38, 68, 2, 3, 9),
		style: {
			dado: 0.36,
			wains: painted('#ffffff', boards('#f3efe6', 22, 5), 0.5),
			trim: painted('#f6f2ea', undefined, 0.45),
			pediment: false
		}
	},
	{
		name: 'KITCHEN',
		x: [-2.5, -0.5],
		z: [0.5, 2.5],
		paper: folkPaper('#f5e8c6', '#c42a22', '#3a7a4a'),
		floor: () => stoneFloor('#ddd3be', '#a09684', 31, 2, 2),
		style: {
			dado: 0.4,
			wains: painted('#ffffff', boards('#b02a22', 33, 5), 0.5),
			trim: painted('#f2e8cc', undefined, 0.45),
			pediment: false
		}
	},
	{
		name: 'DINING ROOM',
		x: [-0.5, 2.5],
		z: [0.5, 2.5],
		paper: damask('#7a1218', '#901a20', '#d4a74e'),
		floor: () => parquet(43, 20, 30, 3, 2, 1.2),
		style: {
			dado: 0.38,
			wains: wood('#ffffff', boards('#3e1a0e', 43, 4), 0.8),
			trim: wood('#2a120a', undefined, 0.8),
			pediment: false
		}
	}
];

/** Interior wall hangings: a wreath over every door, lit swags; walls 4..11 (see `HouseDressing`). */
const interiorHang = (): Partial<Record<number, Hang[]>> => ({
	4: [
		{ o: swag(1.9, 3, 0.06, 41), along: -1.4, y: 0.9, side: -1 },
		{ o: bigWreath(0.08, 42), along: 0, y: 0.71, side: -1 }
	],
	6: [
		{ o: bigWreath(0.08, 43), along: -1.0, y: 0.71, side: -1 },
		{ o: bigWreath(0.08, 44), along: -1.0, y: 0.71 }
	],
	7: [{ o: bigWreath(0.08, 45), along: 0, y: 0.71, side: -1 }],
	9: [
		{ o: bigWreath(0.08, 46), along: 1.0, y: 0.71, side: -1 },
		{ o: swag(1.1, 2, 0.05, 47), along: 1.9, y: 0.9, side: -1 }
	],
	11: [{ o: bigWreath(0.08, 48), along: 1.0, y: 0.71 }]
});

/** The lodge: rooms, windows, wall dressing, furniture, story props, the snowy outside, and six lamps. */
const house = (): HouseDressing => {
	const rs = lodgeRooms();
	const [hall, nursery, kitchen] = rs;
	const plaid = fabric('#ffffff', tartan('#9a1c1c', '#5a0e10', '#1f3d2c', '#e0c060'), true);
	const blueCheck = fabric('#ffffff', gingham('#2a4a8a'), true);
	const redCheck = fabric('#ffffff', gingham('#b8322a'), true);
	const quilts = {
		a: patchwork(['#c81c1c', '#f6f2ea', '#2a4a8a', '#e0b030', '#1f5a34']),
		b: patchwork(['#2a4a8a', '#bcd4ec', '#f6f2ea', '#c81c1c']),
		c: patchwork(['#1f5a34', '#f6f2ea', '#c81c1c', '#e0b030'])
	};
	/** Icicles under the eaves on the outside of an outer wall. */
	const eaves = (seed: number): Hang => ({
		o: icicles(5.15, seed),
		along: 0,
		y: 1.47,
		side: -1,
		out: 0.02
	});

	const hang: Partial<Record<number, Hang[]>> = {
		// back wall: swags either side of the chimney breast, the nursery window with a wreath in it
		0: [
			{ o: swag(0.36, 1, 0.05, 1), along: -2.28, y: SWAG_Y },
			{ o: swag(3.44, 5, 0.08, 2), along: 0.72, y: SWAG_Y },
			{
				o: lodgeWindow(0.5, 0.6, {
					frame: painted('#2a4a6a', undefined, 0.4),
					trim: nursery.style.trim,
					curtain: blueCheck,
					sill: 0.55
				}),
				along: 2.05,
				y: 0.55,
				out: -0.05
			},
			{ o: bigWreath(0.1, 3), along: 2.05, y: 0.66, out: 0.03 },
			eaves(4)
		],
		// left wall: one long swag, the hall and kitchen windows with wreaths in them
		1: [
			{ o: swag(4.9, 7, 0.08, 5), along: 0, y: SWAG_Y },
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
			{ o: bigWreath(0.12, 6), along: -1.15, y: 0.64, out: 0.03 },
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
			},
			{ o: bigWreath(0.08, 7), along: 2.0, y: 0.86, out: 0.03 },
			eaves(8)
		],
		2: [eaves(9)],
		3: [eaves(10)],
		...interiorHang()
	};

	const furniture = [
		// GREAT HALL: holly-green damask, dark oak, a green tartan rug, oxblood leather, gold and fir
		rugAt(1.7, 1.25, tartan('#1f4a32', '#12301f', '#9a1c1c', '#e0c060'), -1.3, -0.95),
		at(grandHearth(painted('#ffffff', fieldstone(5), 0.85), 11, 3), -1.55, -2.37),
		at(bearRug(7), -1.55, -1.4, 0, F + 0.014),
		at(logBasket(3), -2.32, -1.65),
		at(chesterfield(0.62, '#6a1a12', 0.52), -2.12, -1.1, 2.2 + jitter(-2.12, -1.1)),
		at(chesterfield(0.62, '#5a1610', 0.52), -1.0, -0.3, pi - 0.25 + jitter(-1.0, -0.3)),
		at(stumpTable(), -1.75, -0.45),
		at(mug('#c81c1c'), -1.8, -0.4, 0.4, F + 0.28),
		at(mincePies(), -1.7, -0.5, 0, F + 0.28),
		at(grandTree(1.42, 0.52, 19), -0.15, -1.88),
		at(poinsettia(1), -2.25, 0.22),
		// story: a stocking pulled off the mantel, its sweets spilt; a present torn open, empty
		at(fallenStocking(9), -1.05, -1.62, 0, F + 0.012),
		at(tornPresent(6), -0.75, -1.0, -0.4),

		// NURSERY: powder blue, white boards, birch, patchwork, a white rocking horse
		rugAt(0.9, 0.9, braided(['#2a4a8a', '#f6f2ea', '#bcd4ec', '#c81c1c', '#2a4a8a']), 1.55, -0.95),
		at(bunkBed(0.95, [quilts.a, quilts.b]), 1.05, -2.2),
		at(crate(), 1.8, -2.28),
		at(lantern(), 1.8, -2.28, 0, F + 0.28),
		at(nutcracker(0.55), 2.3, -1.7, -pi / 2),
		at(rockingHorse(), 1.2, -1.35, pi - 0.3),
		at(cot(0.9, quilts.c), 2.2, -0.62),
		// story: the nutcracker broken among walnut shells; a pillow burst, feathers everywhere
		at(brokenNutcracker(12), 1.62, -0.85, 0.3, F + 0.012),
		at(burstPillow(12), 0.95, -0.55),

		// KITCHEN: cream and falu red, pale flagstones, black iron, copper, a painted dresser
		rugAt(
			0.62,
			0.36,
			ragRunner(['#c81c1c', '#f6f2ea', '#1f5a34', '#8a1c1c', '#e9ddc0']),
			-1.85,
			1.2,
			pi / 2
		),
		at(cookstove(), -2.29, 1.2, pi / 2),
		at(dresser(0.7), -1.95, 0.7),
		at(drySink(), -2.35, 2.0, pi / 2),
		at(harvestTable(0.66, 0.42, redCheck), -1.3, 1.68),
		at(caneJar(), -1.52, 1.58, 0, F + 0.385),
		at(mincePies(), -1.48, 1.8, 0, F + 0.385),
		at(kitchenChair(), -1.3, 1.32, jitter(-1.3, 1.32, 0.1)),
		at(kitchenChair(), -1.3, 2.06, pi + jitter(-1.3, 2.06, 0.1)),
		// story: the gingerbread house caved in on the table; a plate of biscuits dropped
		at(gingerbreadHouse(8), -1.12, 1.7, 0.3, F + 0.385),
		at(droppedCookies(14), -0.85, 2.18),

		// DINING ROOM: crimson damask, walnut, a crimson carpet, white damask, gold, holly
		rugAt(2.2, 1.3, persian('#8a1420', '#1f4a32', '#e0c060', '#e8d6b0', '#2a0808', 19), 1.05, 1.55),
		at(christmasTable(1.3, 0.62, 23), 1.05, 1.55),
		...(
			[
				[0.72, 1.13, 0],
				[1.38, 1.13, 0],
				[0.72, 1.97, pi],
				[0.18, 1.55, pi / 2],
				[1.92, 1.55, -pi / 2]
			] as [number, number, number][]
		).map(([x, z, r]) => at(kitchenChair(), x, z, r + jitter(x, z, 0.08))),
		at(sideboard(0.7), 1.95, 0.7),
		at(poinsettia(2), 2.28, 2.28),
		at(poinsettia(3), -0.28, 2.28),
		// story: a glass of wine knocked over on the cloth; a chair knocked down
		at(spiltWine(15), 1.3, 1.66, 0.4, F + 0.386),
		at(lay(kitchenChair(), -pi / 2 + 0.12, 0.08), 1.42, 2.2, pi + 0.2),

		// outside: snow on the base, drifts against the walls (clear of the lettered rim) and the base
		at(snowRim(), 0, 0, 0, 0),
		at(bank(5.2, 0.24, 21, 0.12), 0, -2.59, 0, 0.02),
		at(bank(5.2, 0.24, 22, 0.12), -2.59, 0, pi / 2, 0.02),
		at(bank(4.8, 0.08, 23, 0.1), 0, 2.59, 0, 0.02),
		at(bank(4.8, 0.08, 24, 0.1), 2.59, 0, pi / 2, 0.02),
		at(bank(6.6, 0.3, 25, 0.5), 0, -3.3, 0, TABLE),
		at(bank(6.6, 0.3, 26, 0.5), -3.3, 0, pi / 2, TABLE),
		at(bank(6.6, 0.2, 27, 0.4), 0, 3.28, 0, TABLE),
		at(bank(6.6, 0.2, 28, 0.4), 3.28, 0, pi / 2, TABLE),
		// tall firs only behind the house (x or z below -3.2), three strung with lights
		...(
			[
				[-3.95, -2.4, 1.15, true],
				[-2.2, -3.95, 0.95, false],
				[-3.85, 0.8, 0.8, false],
				[0.9, -3.9, 1.05, true],
				[2.9, -3.95, 0.75, false],
				[-3.75, 3.1, 0.6, false],
				[-4.0, -4.0, 0.9, true]
			] as [number, number, number, boolean][]
		).map(([x, z, h, lit], i) =>
			at(lit ? litFir(h, 50 + i) : snowyFir(h), x, z, jitter(x, z, 3), TABLE)
		),
		at(snowman(), 3.85, -0.6, pi / 4, TABLE),
		at(lampPost(1.0), 3.75, -2.35, 0, TABLE),
		at(giftSled(), 3.9, 0.95, 0.3, TABLE),
		at(
			footprints(
				[
					[5.4, 2.8],
					[4.5, 1.8],
					[3.5, 1.25]
				],
				61
			),
			0,
			0,
			0,
			TABLE
		),
		at(
			footprints(
				[
					[2.2, 5.4],
					[1.5, 4.3],
					[1.0, 3.55]
				],
				62
			),
			0,
			0,
			0,
			TABLE
		)
	];

	// six point lights: hearth, tree, nursery lantern, stove, candelabra, lamp post
	const lamps: Lamp[] = [
		{ at: [-1.55, F + 0.28, -1.95], scale: 1.4, color: '#ff8a3a', distance: 3.2 },
		{ at: [-0.15, F + 0.75, -1.6], scale: 0.85, color: '#ffbe6a', distance: 2.3 },
		{ at: [1.8, F + 0.42, -2.28], scale: 0.6, distance: 2.0 },
		{ at: [-2.0, F + 0.2, 1.07], scale: 0.6, color: '#ff7a2a', distance: 1.8 },
		{ at: [1.05, F + 0.72, 1.55], scale: 0.8, color: '#ffc070', distance: 2.4 },
		{ at: [3.75, TABLE + 0.8, -2.35], scale: 0.8, color: '#ffc878', distance: 2.4 }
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
			brick: painted('#ffffff', boards('#9a2420', 51, 5), 0.8),
			plinth: painted('#ffffff', fieldstone(9, '#6a655c'), 0.85),
			shell: painted('#f2ede2', undefined, 0.5),
			inner: wood('#b08a5c', undefined, 0.4),
			cap: painted('#f2ede2', undefined, 0.5),
			snowCap: snowMat()
		},
		// the table fills most of the screen: a plain standard material (no sheen), the glitter is in the map
		table: new MeshStandardMaterial({ map: tiled(snowField(71), 50, 50), roughness: 0.9 }),
		base: painted('#1f3a2a', undefined, 0.5),
		baseTrim: painted('#8a1c18', undefined, 0.4),
		furniture,
		lamps
	};
};

/**
 * Christmas light. Day: a low, cold, bright winter sun, blue-white skylight, light bounced up off the
 * snow, saturated reds and greens, warm fire and candles inside. Night: deep blue moonlight, the
 * hearth, tree, candles and lamp post as the main light, a strong bloom so the fairy lights sparkle,
 * a cool ink floor to the blacks.
 */
const mood: LookTheme['mood'] = (m, v) => {
	if (m === 'cozy') {
		Object.assign(v.key, { intensity: 3.0, elevation: 32, color: '#f2f6ff', softness: 4 });
		Object.assign(v.fill, { intensity: 0.36, sky: '#dbe7f8', ground: '#b8c2d4' });
		v.env.intensity = 0.5;
		Object.assign(v.rim, { intensity: 0.8, color: '#e2edff' });
		Object.assign(v.lamp, { intensity: 2.4, color: '#ffb060' });
		Object.assign(v.bloom, { intensity: 0.5, threshold: 0.94 }); // only real highlights bloom, not the snow field
		Object.assign(v.grade, { saturation: 0.16, contrast: 0.1, vignette: 0.36 });
		Object.assign(v.film, {
			floor: '#1e2430',
			shadows: '#6a8ac0',
			highlights: '#ffd8a8',
			split: 0.16
		});
		v.background = '#2a3a52';
	} else {
		Object.assign(v.key, { intensity: 0.75, azimuth: -60, elevation: 40, color: '#8fb0ff' });
		Object.assign(v.fill, { intensity: 0.18, sky: '#34467a', ground: '#1a1c28' });
		v.env.intensity = 0.2;
		Object.assign(v.rim, { intensity: 0.85, color: '#9fbaff' });
		Object.assign(v.lamp, { intensity: 5.2, color: '#ff9440' });
		Object.assign(v.bloom, { intensity: 1.0, threshold: 0.7 });
		Object.assign(v.grade, { saturation: 0.08, contrast: 0.12, vignette: 0.55 });
		Object.assign(v.film, {
			floor: '#121a2c',
			shadows: '#3a5aa8',
			highlights: '#ffae66',
			split: 0.26
		});
		v.background = '#070c1a';
	}
};

/** The Christmas lodge theme. */
export const snow: LookTheme = {
	id: 'snow',
	// SPIKE-007: the first-person room title
	roomTitle: {
		font: "'Cormorant Garamond', Georgia, serif",
		color: '#fff3e2',
		shadow: '0 0 16px rgba(255, 170, 90, 0.55), 0 2px 6px rgba(60, 0, 0, 0.8)',
		spacing: 0.04,
		entrance: 'rise',
		ornament: '✻'
	},
	name: 'Christmas lodge',
	house,
	cast: snowCast,
	people: {
		ashby: { name: 'Colonel Ashby', role: 'the old soldier who carves the goose' },
		wren: { name: 'Lady Wren', role: 'the hostess' },
		pell: { name: 'Mr Pell', role: 'the butler' },
		hartley: { name: 'Miss Hartley', role: 'the maid who leads the carols' },
		finch: { name: 'Dr Finch', role: 'the family doctor' },
		bramble: { name: 'Mrs Bramble', role: 'the cook' }
	},
	mood,
	// ambient: the anchors in the pieces do it all (tree lights, hearth, stove, candles, lanterns)
	effects: {
		snowfall: true,
		dropPuff: true,
		ambient: { defaults: { glow: { day: 0.3 } }, hooks: [swingers] },
		reward: SNOW_REWARD
	}
};
