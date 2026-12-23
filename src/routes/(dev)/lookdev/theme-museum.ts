/**
 * SPIKE-011 (throwaway): the Victorian museum theme (`?theme=museum`): a murder among the exhibits
 * after closing time, in a museum of natural history and antiquities. Same house, board, figure
 * prototype and photographed-miniature light as the manor; the dressing changes. Rooms alternate
 * warm and cool, light and dark, so neighbours read apart from straight above:
 * - FOSSIL HALL (light, buff): Waterhouse terracotta with a slate-blue relief band of ammonites and
 *   ferns, grey marble slabs with slate keys; the hero is a mounted theropod skeleton on a slate
 *   plinth behind brass stanchions and crimson ropes; a Foucault pendulum on a brass tripod, a tall
 *   mineral case, table cases of ammonites and skulls, the enquiries desk with the watchman's
 *   bull's-eye lantern, gas standards, a plesiosaur slab on the wall.
 * - EGYPTIAN ROOM (warm, ochre): glyph-frieze paper over a lapis dado, sandstone flags; an open coffin
 *   on a bier with its mummy, the painted lid propped upright behind, Anubis on his gilt shrine,
 *   the canopic jars, a granite obelisk, a sphinx, painted stelae, a case of scarabs, palms in jars.
 * - ARCHIVE (cool, green-grey): distempered green, scrubbed boards; tall racks of boxes and spirit
 *   jars, a rolling ladder, stencilled packing crates, an unpacked colossal head, a dodo under glass.
 * - CURATOR'S OFFICE (dark, oxblood): oxblood damask, oak parquet, a Persian carpet; a partners'
 *   desk with a microscope and a green-shaded lamp, a cabinet of curiosities with an owl on top, a
 *   chesterfield, a globe, a butterfly case.
 * Outside: Portland stone ashlar on a granite plinth; the house stands as an exhibit on an ebonised
 * plinth in the museum's marble hall, roped off with crimson velvet, the plan of the galleries on an
 * easel. Story props: a stanchion knocked down, a rib fallen from the skeleton, a canopic jar smashed,
 * a crate jemmied open with the crowbar left on the floor.
 * Six point lights: two gas standards in the hall, a display light over the coffin, the archive's
 * gas standard, the study lamp, and one outside by the easel.
 * Ambient (`theme-museum-ambient.ts`): the watchman's lantern beam sweeping, the Foucault pendulum,
 * dust in the skylight shafts, a moth round the study lamp, the mummy's loose wrapping stirring.
 */
import { MeshStandardMaterial } from 'three';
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
import { gilt, painted, wood } from './kit.ts';
import { jitter } from './story.ts';
import { damask, persian, portrait, tiled } from './textures.ts';
import type { LookTheme, Vibe } from './themes.ts';
import type { Mood } from './vibe.svelte.ts';
import { chesterfield, globe, kitchenChair, pedestalDesk } from './victorian.ts';
import { museumAmbient } from './theme-museum-ambient.ts';
import { museumCast } from './theme-museum-cast.ts';
import {
	anubis,
	canopicStand,
	coffinLid,
	lowRail,
	obelisk,
	openCoffin,
	potPalm,
	scarabCase,
	smashedJar,
	sphinx,
	stela
} from './theme-museum-egypt.ts';
import {
	archWindow,
	bullseye,
	butterflyCase,
	crate,
	crowbar,
	deskLamp,
	dodo,
	fallenRib,
	fossilSlab,
	foucault,
	framed,
	gasStandard,
	ladder,
	microscope,
	MUSE,
	owl,
	partnersDesk,
	planEasel,
	rack,
	ropeLine,
	shaft,
	skeleton,
	stoneHead,
	tableCase,
	tallCase
} from './theme-museum-kit.ts';
import { MUSEUM_REWARD } from './theme-museum-reward.ts';
import {
	ashlar,
	distemper,
	egyptPaper,
	floorPlan,
	hallFloor,
	sandstone,
	terracotta
} from './theme-museum-tex.ts';

const pi = Math.PI;
/** The marble hall floor round the house (the base stands on it). */
const TABLE = -0.3;
/** Where the desk tops are (pedestal and partners' desks). */
const DESK = F + 0.394;

/** A stone floor `w` × `d` from a texture, one repeat per world unit. */
const stoneFloor = (map: import('three').Texture, edge: string, w: number, d: number) =>
	boxFloor(painted('#ffffff', tiled(map, w, d), 0.35), painted(edge, undefined, 0.6));

/** The museum's four rooms (index order and footprints fixed by `HouseDressing`). */
const museumRooms = (): RoomDef[] => [
	{
		name: 'FOSSIL HALL',
		x: [-2.5, 0.5],
		z: [-2.5, 0.5],
		paper: terracotta('#dcbf90', '#5c6c7c', '#e9dcc0'),
		floor: () => stoneFloor(hallFloor(3, '#bcb6a8', '#77716a', '#2e3440'), '#3a3a3e', 1.2, 1.2),
		style: {
			dado: 0.3,
			wains: painted('#a0603c', undefined, 0.7),
			trim: painted('#4e5c6a', undefined, 0.5),
			pediment: true
		}
	},
	{
		name: 'EGYPTIAN ROOM',
		x: [0.5, 2.5],
		z: [-2.5, 0.5],
		paper: egyptPaper('#d9ae6a', '#24315e', '#a8321e'),
		floor: () => stoneFloor(sandstone('#d29a58', 7), '#8a6a44', 2, 3),
		style: {
			dado: 0.34,
			wains: painted('#22305c', undefined, 0.5),
			trim: gilt(),
			pediment: false
		}
	},
	{
		name: 'ARCHIVE',
		x: [-2.5, -0.5],
		z: [0.5, 2.5],
		paper: distemper('#8fa08e', 61),
		floor: () => plankFloor(23, 34, 56, 2, 2, 8),
		style: {
			dado: 0.42,
			wains: painted('#33463a', undefined, 0.6),
			trim: painted('#23302a', undefined, 0.6),
			pediment: false
		}
	},
	{
		name: "CURATOR'S OFFICE",
		x: [-0.5, 2.5],
		z: [0.5, 2.5],
		paper: damask('#5a1a1e', '#6c2228', '#c9a04a'),
		floor: () => parquet(47, 24, 34, 3, 2, 1.2),
		style: {
			dado: 0.36,
			wains: wood('#3a1a10', undefined, 0.9),
			panel: wood('#4a2416', undefined, 0.9),
			trim: wood('#2a120a', undefined, 0.8),
			pediment: true
		}
	}
];

/** A lithograph for the hall's wall (the kit's painted portrait stands in). */
const lithograph = () => portrait();

/** The museum: rooms, windows, wall dressing, furniture, story props, the hall outside, six lamps. */
const house = (): HouseDressing => {
	const rs = museumRooms();
	const stoneTrim = painted('#d8d0c0', undefined, 0.6);

	const hang: Partial<Record<number, Hang[]>> = {
		// back wall: the plesiosaur slab over the skeleton; stelae in the Egyptian room
		0: [
			{ o: fossilSlab(1.0, 0.34), along: -1.3, y: 1.0 },
			{ o: stela(0.26, 0.34, 3), along: 0.95, y: 0.62 }
		],
		// left wall: two tall arched windows (hall and archive)
		1: [
			{ o: archWindow(0.42, 0.8, stoneTrim), along: -1.55, y: 0.5, out: -0.05 },
			{ o: archWindow(0.42, 0.8, stoneTrim), along: 1.6, y: 0.5, out: -0.05 }
		],
		// hall | Egyptian room: a lithograph in the hall, a stela on the other side
		4: [
			{ o: framed(0.3, 0.22, lithograph()), along: -1.7, y: 0.5 },
			{ o: stela(0.24, 0.3, 5), along: -1.4, y: 0.42, side: -1 }
		],
		// Egyptian room | office: a stela over the scarabs, the butterflies on the office side
		9: [
			{ o: stela(0.3, 0.34, 7), along: 2.0, y: 0.44 },
			{ o: butterflyCase(0.4, 0.26, 13), along: 1.5, y: 0.5, side: -1 }
		],
		// archive | office: the founder's portrait in the office
		11: [{ o: framed(0.22, 0.28, portrait()), along: 1.9, y: 0.5, side: -1 }]
	};

	const crateOpen = crate(0.34, 0.26, 0.28, 'ALEXANDRIA', true);
	const furniture = [
		// FOSSIL HALL: the skeleton behind its ropes, the pendulum, the cases, the enquiries desk
		at(skeleton(3), -1.3, -1.95),
		...ropeLine(
			[
				[-2.25, -1.45],
				[-1.7, -1.45],
				[-1.15, -1.45],
				[-0.6, -1.45],
				[-0.1, -1.75],
				[-0.1, -2.3]
			],
			F,
			2
		),
		at(fallenRib(), -1.55, -1.25, 0.4),
		at(foucault(), -1.75, -0.55),
		at(tallCase(0.6, 0.3, 'minerals', 17), -2.3, -0.95, pi / 2),
		at(tableCase(0.5, 0.3, 'ammonites', 5), -0.6, -0.2, jitter(-0.6, -0.2, 0.05)),
		at(tableCase(0.46, 0.28, 'skulls', 9), -1.05, -0.1, 0.05),
		at(pedestalDesk(), 0.22, -0.95, -pi / 2),
		at(bullseye(), 0.14, -1.28, -pi / 2 - 0.4, DESK),
		at(gasStandard(1.0), 0.28, -2.28),
		at(gasStandard(1.0), -2.3, 0.28),
		at(shaft(0.5, 0.4, 1), -1.1, -0.95),
		at(shaft(0.4, 0.35, 2), -0.45, -2.0),

		// EGYPTIAN ROOM: the open coffin and its lid, Anubis, the jars, the obelisk, the scarabs
		at(coffinLid(0.82), 1.95, -2.36),
		at(openCoffin(0.8), 1.55, -1.75),
		at(lowRail(0.9), 1.55, -1.42),
		at(anubis(), 2.25, -1.2, -pi / 2),
		at(canopicStand(), 0.88, -2.32),
		at(smashedJar(4), 0.88, -1.9, 0.4),
		at(obelisk(1.0), 0.75, -1.3),
		at(scarabCase(0.46, 0.3, 11), 2.18, -0.28, pi / 2),
		at(sphinx(), 1.5, -0.22, pi),
		at(potPalm(3), 2.33, -2.33),
		at(potPalm(4), 2.33, 0.3),
		at(shaft(0.45, 0.4, 3), 1.45, -1.15),

		// ARCHIVE: racks, the ladder, crates, the colossal head, the dodo
		at(rack(0.85, 1.25, 31), -2.38, 1.0, pi / 2),
		at(rack(0.75, 1.25, 37), -2.38, 1.95, pi / 2),
		at(ladder(1.15), -2.22, 1.48, pi / 2),
		at(rack(0.66, 0.88, 43), -1.78, 0.63),
		at(crateOpen, -1.3, 1.62, 0.25),
		at(stoneHead(), -1.3, 1.62, 0.6, F + 0.23),
		at(crowbar(), -1.05, 1.28, 0.7),
		at(crate(0.36, 0.3, 0.3, 'FRAGILE'), -0.95, 2.2, -0.1),
		at(crate(0.26, 0.2, 0.26, 'THIS SIDE UP'), -0.92, 2.18, 0.2, F + 0.315),
		at(crate(0.3, 0.26, 0.3, 'No. 1681'), -1.7, 2.25, 0.05),
		at(dodo(), -1.7, 2.25, 0.4, F + 0.275),
		at(gasStandard(0.95), -0.72, 2.32),

		// CURATOR'S OFFICE: carpet, desk, cabinet, chesterfield, globe
		rugAt(1.7, 1.1, persian('#5a1418', '#1e2a4a', '#c9a04a', '#e8d6b0', '#200808', 29), 1.05, 1.55),
		at(partnersDesk(), 1.75, 1.75, pi),
		at(deskLamp(), 2.0, 1.62, pi, DESK),
		at(microscope(), 1.5, 1.66, pi + 0.3, DESK),
		at(kitchenChair(), 1.75, 2.18, pi + jitter(1.75, 2.18, 0.1)),
		at(tallCase(0.6, 0.28, 'jars', 51), 1.9, 0.67),
		at(owl(), 1.9, 0.67, 0.3, F + 1.095),
		at(chesterfield(0.7, '#3a1410', 0.44), 0.5, 1.2, pi / 2),
		at(globe(), -0.22, 2.2, jitter(-0.22, 2.2)),

		// outside: crimson ropes round the exhibit (not on the journal's side), the plan on its easel
		...ropeLine(
			[
				[-3.45, -3.45],
				[-1.15, -3.45],
				[1.15, -3.45],
				[3.45, -3.45],
				[3.45, -1.15],
				[3.45, 1.15],
				[3.45, 3.45],
				[1.15, 3.45],
				[-1.15, 3.45],
				[-3.45, 3.45]
			],
			TABLE
		),
		at(planEasel(floorPlan()), 3.85, -2.2, -pi / 2 + 0.5, TABLE),
		at(gasStandard(1.1), 3.95, -3.2, 0, TABLE)
	];

	// six point lights: two hall gas standards, the coffin's display light, the archive, the study lamp, outside
	const lamps: Lamp[] = [
		{ at: [0.28, F + 1.02, -2.28], scale: 0.75, color: '#ffd090', distance: 2.4 },
		{ at: [-2.3, F + 1.02, 0.28], scale: 0.75, color: '#ffd090', distance: 2.4 },
		{ at: [1.4, F + 1.15, -1.55], scale: 0.42, color: '#ffe2b0', distance: 1.7 },
		{ at: [-0.72, F + 0.97, 2.32], scale: 0.7, color: '#ffc878', distance: 2.2 },
		{ at: [2.0, DESK + 0.16, 1.6], scale: 0.55, color: '#ffe8b0', distance: 1.6 },
		{ at: [3.95, TABLE + 1.12, -3.2], scale: 0.8, color: '#ffd090', distance: 2.6 }
	];

	return {
		rooms: rs,
		hang,
		holes: {
			1: [
				[-1.76, -1.34, 0.5, 1.3],
				[1.39, 1.81, 0.5, 1.3]
			]
		},
		exterior: {
			brick: painted('#ffffff', ashlar('#ddd6c8', 41), 0.85),
			plinth: painted('#5a5650', undefined, 0.5),
			shell: painted('#d6cfc0', undefined, 0.6),
			inner: painted('#cfc6b4', undefined, 0.6),
			cap: painted('#c9c0ae', undefined, 0.55)
		},
		// a plain standard material: the hall floor fills most of the screen
		table: new MeshStandardMaterial({
			color: '#8e887e',
			map: tiled(hallFloor(83, '#d8d0c2', '#8a8274', '#2a2a2e'), 120, 120),
			roughness: 0.55
		}),
		base: MUSE.ebony(),
		baseTrim: gilt(),
		furniture,
		lamps
	};
};

/**
 * Museum light. Day: bright, even skylight from high overhead, cool-neutral, soft shadows, the gas
 * turned low. Night: blue moonlight through the skylights, the gas standards and display lights warm
 * pools in the dark, a strong bloom on the globes.
 */
const mood = (m: Mood, v: Vibe): void => {
	if (m === 'cozy') {
		Object.assign(v.key, { intensity: 2.7, elevation: 64, color: '#fff6ea', softness: 5 });
		Object.assign(v.fill, { intensity: 0.42, sky: '#e2eaf2', ground: '#b4a48a' });
		v.env.intensity = 0.55;
		Object.assign(v.rim, { intensity: 0.6, color: '#e2ebff' });
		Object.assign(v.lamp, { intensity: 1.5, color: '#ffd090' });
		Object.assign(v.bloom, { intensity: 0.5, threshold: 0.9 });
		Object.assign(v.grade, { saturation: 0.08, contrast: 0.1, vignette: 0.42 });
		Object.assign(v.film, {
			floor: '#221c18',
			shadows: '#5a6a8a',
			highlights: '#fff0d8',
			split: 0.1
		});
		v.background = '#2a2622';
		return;
	}
	Object.assign(v.key, { intensity: 0.45, azimuth: -50, elevation: 58, color: '#86a2ff' });
	Object.assign(v.fill, { intensity: 0.1, sky: '#2a3460', ground: '#1a1410' });
	v.env.intensity = 0.16;
	Object.assign(v.rim, { intensity: 0.8, color: '#8aa4ff' });
	Object.assign(v.lamp, { intensity: 4.4, color: '#ffa850' });
	Object.assign(v.bloom, { intensity: 0.95, threshold: 0.72 });
	Object.assign(v.grade, { saturation: 0.06, contrast: 0.14, vignette: 0.6 });
	Object.assign(v.film, {
		floor: '#0a0a12',
		shadows: '#2a3a7a',
		highlights: '#ffa860',
		split: 0.24
	});
	v.background = '#06070c';
};

/** The Victorian museum theme. */
export const museum: LookTheme = {
	id: 'museum',
	name: 'Victorian museum',
	house,
	cast: museumCast,
	people: {
		ashby: { name: 'Major Ashby', role: 'the explorer, back from the Nile' },
		wren: { name: 'Lady Wren', role: "the museum's patron" },
		pell: { name: 'Mr Pell', role: 'the curator' },
		hartley: { name: 'Old Hartley', role: 'the night watchman' },
		finch: { name: 'Dr Finch', role: 'the Egyptologist' },
		bramble: { name: 'Mrs Bramble', role: 'the archaeologist' }
	},
	mood,
	effects: { ambient: museumAmbient, reward: MUSEUM_REWARD },
	roomTitle: {
		font: "'Cinzel', 'Cormorant Garamond', Georgia, serif",
		color: '#f3e8cc',
		shadow: '0 1px 0 #2a2016, 0 2px 6px rgba(0,0,0,0.75), 0 0 18px rgba(201,160,74,0.35)',
		spacing: 0.22,
		upper: true,
		entrance: 'rise',
		ornament: '— ❦ —'
	}
};
