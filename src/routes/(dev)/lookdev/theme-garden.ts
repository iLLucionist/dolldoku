/**
 * SPIKE-002 round 4 (throwaway): the Christmas garden theme (`?theme=garden`). The same board and
 * the same four footprints, now garden areas open to the sky: the walls drop to low boundaries
 * (outer 0.42, inner 0.3) under a cap of snow, and every door gap becomes an open gateway between
 * brick gateposts. Each area dresses its side of the boundary its own way, and neighbours differ in
 * hue and value even from straight above (dark and light on the diagonal, as in the house):
 * - FIR GROVE (dark, green-brown): needle litter with thin snow inside a clipped yew hedge; the big
 *   decorated tree with warm lights and a star, snowy firs, holly, a bird table with a robin, a
 *   wheelbarrow of presents, strings of lights along the hedge.
 * - GLASSHOUSE (mid, warm orange): snow-dusted terracotta quarry tiles inside an old brick wall; a
 *   lit lean-to glasshouse full of poinsettias, a potting bench, pots, a watering can.
 * - FROZEN POND (mid-dark, blue): black-teal ice with skate scratches inside a snowy bank, holly
 *   behind iron railings; a bench with a pair of skates, frozen bulrushes, a lantern on a pole.
 * - SNOWMAN LAWN (light, white): deep snow with snow angels and a sled run inside white palings; a
 *   snowman, a sled, the carol singers' lantern, holly, drifts.
 * Story props (two per area, seeded): a smashed bauble under the tree and a lantern dropped in spilt
 * oil by the gate; a smashed pot with its poinsettia and a brick in a scatter of glass before the
 * glasshouse; a hole broken in the ice with a lost red glove and one skate left on the ice; a
 * snowman knocked over, its head rolled away, and a trail of footprints from the glasshouse gate
 * that stops dead at a dropped scarf.
 * Ambient (round 5, `ambient.ts`): the tree's and the hedge strings' lights breathe and its star
 * twinkles, a mallard paddles round a patch of open water in the pond (`theme-garden-ambient.ts`),
 * lantern flames waver, and the dolls' breath puffs white in the cold now and then. Round 5b
 * (`theme-garden-life.ts`): a robin hops along the left hedge and railings and down to the snow,
 * and a fox visits now and then at night, leaving paw prints that fade.
 * Beyond: snow felt on the table, snowy firs and the lit corner of the house behind the back edges.
 * Pieces in `theme-garden-kit.ts`, textures in `theme-garden-tex.ts`, the cast in `theme-garden-cast.ts`.
 */
import { MeshStandardMaterial, type Object3D, type Texture } from 'three';
import {
	at,
	boxFloor,
	F,
	type Hang,
	type HouseDressing,
	type Lamp,
	type RoomDef,
	type RoomStyle
} from './house.ts';
import { ceramic, group, painted } from './kit.ts';
import { jitter } from './story.ts';
import { bricks, tiled } from './textures.ts';
import type { LookTheme } from './themes.ts';
import { duckPond, frostyBreath } from './theme-garden-ambient.ts';
import { foxLife, robinLife, robinWall, wildlifeOrigin } from './theme-garden-life.ts';
import { gardenCast } from './theme-garden-cast.ts';
import {
	beheadedSnowman,
	birdTable,
	brickAndGlass,
	brokenBauble,
	christmasTree,
	drift,
	droppedLantern,
	footTrail,
	GARDEN,
	gardenBench,
	gatepost,
	glasshouse,
	hollyBush,
	houseCorner,
	iceHole,
	lanternPole,
	lostSkate,
	poinsettia,
	potStack,
	pottingBench,
	reeds,
	skatePair,
	smashedPot,
	sled,
	snowman,
	snowyFir,
	stringLights,
	wateringCan,
	wheelbarrow,
	wreath
} from './theme-garden-kit.ts';
import {
	hollyRailings,
	needleLitter,
	palings,
	pondIce,
	quarryTiles,
	resetGarden,
	snowFelt,
	snowLawn,
	snowMat,
	yewHedge
} from './theme-garden-tex.ts';

const PI = Math.PI;
/** Boundary heights: low enough to see over, lower than a door, so every door gap is an open gateway. */
const OUTER = 0.42;
const INNER = 0.3;

/**
 * A boundary face: no dado or panels; the skirting and the cornice (the house's trim) become snow
 * banked at the foot of the boundary and snow overhanging its top.
 */
const boundary = (): RoomStyle => ({
	dado: 0,
	wains: snowMat(),
	trim: snowMat(),
	pediment: false
});

/** A plain standard ground material over a map (big ground planes: no sheen or clearcoat to shade). */
const ground = (map: Texture, roughness: number): MeshStandardMaterial =>
	new MeshStandardMaterial({ map, roughness });

/** The four garden areas, on the house's footprints. */
const areas = (brick: RoomDef['paper']): RoomDef[] => [
	{
		name: 'FIR GROVE',
		x: [-2.5, 0.5],
		z: [-2.5, 0.5],
		paper: yewHedge(),
		floor: () => boxFloor(ground(tiled(needleLitter(), 1.5, 1.5), 0.92), painted('#2a2418')),
		style: boundary()
	},
	{
		name: 'GLASSHOUSE',
		x: [0.5, 2.5],
		z: [-2.5, 0.5],
		paper: brick,
		// six tiles a repeat, a quarter unit each
		floor: () =>
			boxFloor(ground(tiled(quarryTiles(6), 2 / 1.5, 3 / 1.5), 0.75), painted('#7a3a22')),
		style: boundary()
	},
	{
		name: 'FROZEN POND',
		x: [-2.5, -0.5],
		z: [0.5, 2.5],
		paper: hollyRailings(),
		floor: () => boxFloor(ceramic('#ffffff', pondIce()), painted('#2a4050')),
		style: boundary()
	},
	{
		name: 'SNOWMAN LAWN',
		x: [-0.5, 2.5],
		z: [0.5, 2.5],
		paper: palings(),
		floor: () => boxFloor(ground(snowLawn(), 0.92), painted('#c8d2de')),
		style: boundary()
	}
];

/**
 * Hung on the boundaries (by wall index, see `HouseDressing`): strings of warm lights along the
 * grove's hedges and the pond's railings, and a wreath on the grove's back hedge. Only the back and
 * left outer walls (0, 1): the others lower to stubs in the main view and would squash them.
 */
const hangs = (): Partial<Record<number, Hang[]>> => ({
	0: [
		{ o: stringLights(2.4, 4, 0.05, 1), along: -1.0, y: OUTER - 0.02 },
		{ o: wreath(0.07, 6), along: -0.3, y: 0.2, out: 0.02 }
	],
	1: [
		{ o: stringLights(1.6, 3, 0.05, 2), along: -0.6, y: OUTER - 0.02 },
		{ o: stringLights(1.6, 3, 0.05, 3), along: 1.5, y: OUTER - 0.02 },
		{ o: wreath(0.07, 7), along: 1.0, y: 0.2, out: 0.02 },
		// the robin hides with this wall (ambient layer)
		{ o: robinWall(), along: 0, y: 0 }
	]
});

/** Gateposts at both sides of every gateway [x, z, turned]; the two into the lawn carry wreaths. */
const GATES: [number, number, boolean][] = [
	[0.5, -0.3, true],
	[0.5, 0.3, true],
	[-1.3, 0.5, false],
	[-0.7, 0.5, false],
	[-0.3, 0.5, false],
	[0.3, 0.5, false],
	[0.7, 0.5, false],
	[1.3, 0.5, false],
	[-0.5, 0.7, true],
	[-0.5, 1.3, true]
];

/** Snowy firs on the table behind the back edges [x, z, height], out of the main view. */
const FIRS: [number, number, number][] = [
	[-3.7, -1.6, 1.0],
	[-3.6, 0.7, 0.8],
	[-3.8, 2.4, 0.6],
	[-1.2, -3.7, 1.1],
	[0.9, -3.6, 0.9],
	[2.7, -3.7, 0.75]
];

/** The furniture, props and story props of all four areas, the gateposts, and what lies beyond. */
const furniture = (brick: RoomDef['paper']): Object3D[] => [
	// fir grove: the big tree in the far corner, firs, holly, a bird table, presents
	at(christmasTree(1.45, 7), -1.85, -1.85),
	at(snowyFir(0.75), -2.15, -0.4, jitter(-2.15, -0.4, 3)),
	at(snowyFir(0.6), -0.35, -2.15, jitter(-0.35, -2.15, 3)),
	at(hollyBush(3), -2.2, 0.25),
	at(hollyBush(4, 0.8), 0.25, -2.25),
	at(birdTable(5), -0.15, -1.0, 0.5),
	at(wheelbarrow(6), -0.85, -1.05, -0.6),
	// story: a bauble smashed under the tree; a lantern dropped in spilt oil by the lawn gate
	at(brokenBauble(8), -1.15, -1.2),
	at(droppedLantern(9), -0.4, -0.25, 0.4),

	// glasshouse: the lean-to against the back wall, a potting bench, pots
	at(glasshouse(1.6, 0.62, 0.95, 0.55, 12), 1.5, -2.45),
	at(pottingBench(0.7, 14), 2.38, -0.9, -PI / 2),
	at(wateringCan(), 1.95, -0.25, 2.2),
	at(potStack(15), 0.75, -0.2),
	at(poinsettia(16, 1.3), 0.72, -1.55),
	at(drift(1.0, 17), 2.0, 0.35, 0),
	// story: a pot smashed on the tiles; a brick in a scatter of glass before the glasshouse
	at(smashedPot(18), 1.2, -1.05),
	at(brickAndGlass(19), 1.95, -1.55),

	// frozen pond: a bench with skates, frozen reeds, the pond lantern
	at(gardenBench(0.6), -2.32, 1.5, PI / 2),
	at(skatePair(), -2.3, 1.38, PI / 2, F + 0.2),
	at(reeds(21), -2.22, 2.22),
	at(reeds(22), -0.8, 0.78),
	at(lanternPole(0.62), -2.25, 0.75),
	at(hollyBush(23, 0.75), -0.8, 2.28),
	// story: a hole broken in the ice with a lost glove; a skate left on the ice
	at(iceHole(24), -1.35, 1.75),
	at(lostSkate(), -1.8, 1.15, 0.7),
	// a patch of open water kept free of ice, a mallard paddling round it (ambient layer)
	at(duckPond(0.19, 0.135, 25), -1.55, 1.3, 0.15),
	// the robin on the left hedge and the fox that visits at night (ambient layer, world units)
	at(wildlifeOrigin(), 0, 0, 0, 0),

	// snowman lawn: the snowman, a sled, the carol singers' lantern, holly, drifts
	at(snowman(), 1.95, 1.1, PI / 4),
	at(sled(), 1.25, 2.1, 1.2),
	at(lanternPole(0.62), -0.25, 2.3),
	at(hollyBush(35), 2.28, 2.28),
	at(drift(1.2, 36), 1.6, 2.38, 0),
	at(drift(0.9, 37), 2.38, 1.75, PI / 2),
	// story: a snowman knocked over, its head rolled off; footprints from the gate that stop at a scarf
	at(beheadedSnowman(31), 0.35, 1.35, 0.3),
	at(footTrail(10, 33), 0.98, 0.62),

	// gateposts at every gateway
	...GATES.map(([x, z, turned], i) =>
		at(gatepost(0.36, !turned && i >= 6), x, z, turned ? PI / 2 : 0)
	),

	// beyond the garden: snowy firs and the corner of the house, behind the back edges
	...FIRS.map(([x, z, h]) => at(snowyFir(h), x, z, jitter(x, z, 3), -0.3)),
	at(houseCorner(2.0, painted('#ffffff', tiled(brick, 4, 3), 0.85)), -3.9, -3.9, 0, -0.3),
	at(group([drift(1.6, 41)]), 3.6, 1.2, PI / 2, -0.3),
	at(group([drift(1.2, 42)]), -1.6, 3.6, 0, -0.3)
];

/** At most six point lights: the tree, the glasshouse, the pond and lawn lanterns, the grove's string lights. */
const LAMPS: Lamp[] = [
	{ at: [-1.85, F + 0.75, -1.85], scale: 0.9, color: '#ffb860', distance: 2.6 },
	{ at: [1.5, F + 0.45, -2.15], scale: 0.7, color: '#ffd6a0', distance: 2.0 },
	{ at: [-2.16, F + 0.48, 0.75], scale: 0.55, color: '#ffb050', distance: 1.9 },
	{ at: [-0.16, F + 0.48, 2.3], scale: 0.55, color: '#ffb050', distance: 2.0 },
	{ at: [-0.6, F + 0.35, -2.3], scale: 0.35, color: '#ffc070', distance: 1.6 }
];

/** The garden's dressing of the house. */
const house = (): HouseDressing => {
	resetGarden();
	const brick = bricks();
	return {
		rooms: areas(brick),
		hang: hangs(),
		exterior: {
			// outside, the garden is hedged in; snow banked along the foot of the hedge
			brick: painted('#ffffff', yewHedge(), 0.9),
			plinth: snowMat(),
			shell: painted('#183020', undefined, 0.9),
			inner: painted('#183020', undefined, 0.9),
			cap: painted(GARDEN.stone, undefined, 0.85),
			heights: { outer: OUTER, inner: INNER },
			snowCap: snowMat(),
			snowCapInner: true
		},
		// the table fills most of the screen: a plain standard material (no sheen), the specks are in the map
		table: ground(tiled(snowFelt(), 120, 120), 0.9),
		base: painted('#1f3326', undefined, 0.6),
		baseTrim: painted('#6a1a16', undefined, 0.45),
		furniture: furniture(brick),
		lamps: LAMPS
	};
};

/**
 * Snow light. Day: a low, white winter sun, light bounced up off the snow, cold blue shadows, the
 * lanterns barely needed. Night: moonlight on the snow, a cool ink floor to the blacks, the tree,
 * the glasshouse and the lanterns as warm pools.
 */
const mood: LookTheme['mood'] = (m, v) => {
	if (m === 'cozy') {
		Object.assign(v.key, { intensity: 2.6, elevation: 34, color: '#f4f7ff', softness: 4 });
		Object.assign(v.fill, { intensity: 0.34, sky: '#cfe0f7', ground: '#b8c2d0' });
		v.env.intensity = 0.5;
		Object.assign(v.rim, { intensity: 0.65, color: '#e2edff' });
		Object.assign(v.lamp, { intensity: 1.4, color: '#ffb868' });
		Object.assign(v.bloom, { intensity: 0.4, threshold: 0.95 }); // only real highlights bloom, not the snow
		Object.assign(v.grade, { saturation: 0.1, contrast: 0.1, vignette: 0.36 });
		Object.assign(v.film, {
			floor: '#1e2838',
			shadows: '#5a7ec8',
			highlights: '#fff0dc',
			split: 0.18
		});
		v.background = '#2a3648';
		return;
	}
	Object.assign(v.key, { intensity: 0.75, azimuth: -60, elevation: 42, color: '#9ab8ff' });
	Object.assign(v.fill, { intensity: 0.18, sky: '#34467a', ground: '#2a3048' });
	v.env.intensity = 0.2;
	Object.assign(v.rim, { intensity: 0.8, color: '#a8c0ff' });
	Object.assign(v.lamp, { intensity: 4.2, color: '#ff9a40' });
	Object.assign(v.bloom, { intensity: 0.85, threshold: 0.74 });
	Object.assign(v.grade, { saturation: 0.02, contrast: 0.12, vignette: 0.55 });
	Object.assign(v.film, {
		floor: '#101a2e',
		shadows: '#3a5ab0',
		highlights: '#ffb070',
		split: 0.26
	});
	v.background = '#060a16';
};

/** The Christmas garden theme. */
export const garden: LookTheme = {
	id: 'garden',
	// SPIKE-007: the first-person room title
	roomTitle: {
		font: "'Cinzel', Georgia, serif",
		color: '#eef6ff',
		shadow: '0 0 14px rgba(140, 190, 255, 0.7), 0 2px 6px rgba(0, 0, 0, 0.7)',
		spacing: 0.14,
		upper: true,
		entrance: 'fade',
		ornament: '❄'
	},
	name: 'Christmas garden',
	house,
	cast: gardenCast,
	people: {
		ashby: { name: 'Old Ashby', role: 'the head gardener' },
		wren: { name: 'Lady Wren', role: 'mistress of the manor' },
		pell: { name: 'Mr Pell', role: 'the butler' },
		hartley: { name: 'Miss Hartley', role: 'the carol singer' },
		finch: { name: 'Dr Finch', role: 'the family doctor' },
		bramble: { name: 'Mrs Bramble', role: 'the housekeeper' }
	},
	mood,
	// ambient: anchors in the pieces (tree and string lights, lanterns, the duck) and the dolls' breath
	effects: {
		snowfall: true,
		dropPuff: true,
		ambient: {
			defaults: { glow: { day: 0.3 } },
			hooks: [frostyBreath, robinLife, foxLife],
			// outdoors: no dust motes in lamp light
			core: { dust: false }
		}
	}
};
