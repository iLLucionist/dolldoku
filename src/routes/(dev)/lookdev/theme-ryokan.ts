/**
 * SPIKE-010 (throwaway): the ryokan theme, a traditional Japanese inn in autumn. Same house, board,
 * figure prototype and photographed-miniature light as the Victorian manor; only the dressing
 * changes. Shoji and fusuma for walls, tatami for floors, dark timber, paper lamps, red maples.
 * Rooms alternate in value on the diagonal so neighbours differ from straight above too:
 * - GUEST ROOM (light, straw green): tatami, celadon karakami fusuma printed with waves in mica, a
 *   dark-timber kick rail; the tokonoma with its scroll and maple arrangement, staggered shelves,
 *   a black lacquer table with tea for four, zabuton, a futon laid out, an andon, a writing desk.
 * - ONSEN (dark, slate): river stones set in mortar, hinoki boards on the walls; a rock-lined bath
 *   of steaming hot water, a bamboo spout, a cedar bench with towels, stools and buckets.
 * - DINING ROOM (dark, ochre and red): aged tatami under a red mōsen runner, clay plaster walls;
 *   two low tables laid with lacquer trays, a hibachi with an iron kettle, a bonbori lamp.
 * - ENGAWA (light, honey): polished boards along the veranda, shoji walls, sliding glass doors open
 *   onto the garden, a pair of rattan chairs in the window nook, a fūrin on a bamboo stand.
 * Outside: charred-cedar walls on a stone plinth under a tiled eave, a moss garden on the table
 * strewn with fallen maple leaves: red maples behind the house, stone lanterns, a koi pond and a
 * shishi-odoshi in front, stepping stones, raked gravel, a low bamboo fence.
 * Story props (two a room): a teacup knocked over, the maple vase fallen out of the tokonoma; a
 * bucket overturned, a towel dropped; sake spilt, a bowl broken; a tea tray upset, a geta kicked.
 * Ambient (`theme-ryokan-ambient.ts`): falling maple leaves, onsen steam, koi, the shishi-odoshi,
 * the wind chime; also the kettle, incense and lamplight.
 */
import { type Material, MeshStandardMaterial, type Object3D, type Texture } from 'three';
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
import { block, group, painted, wood } from './kit.ts';
import { tiled } from './textures.ts';
import type { LookTheme } from './themes.ts';
import { RYOKAN_HOOKS } from './theme-ryokan-ambient.ts';
import { ryokanCast } from './theme-ryokan-cast.ts';
import {
	andon,
	bathStool,
	bonbori,
	brokenBowl,
	bundai,
	chigaidana,
	darkWood,
	eave,
	fallenVase,
	furinStand,
	futon,
	gaku,
	glassDoors,
	goban,
	hangingVase,
	hibachi,
	kakehi,
	kickedGeta,
	kyusu,
	mapleSprig,
	mosenMap,
	nookTable,
	noren,
	oke,
	rattanChair,
	rockBath,
	scroll,
	shojiWindow,
	spiltSake,
	spiltTeacup,
	tippedBucket,
	tokonoma,
	towelBench,
	droppedTowel,
	upsetTray,
	yunomi,
	zabuton,
	zataku,
	zenTray
} from './theme-ryokan-kit.ts';
import { AT } from './theme-ryokan-names.ts';
import {
	bambooFence,
	gravelBed,
	koiPond,
	mapleTree,
	mossMound,
	shishiOdoshi,
	steppingStones,
	stoneLantern
} from './theme-ryokan-out.ts';
import { RYOKAN_REWARD } from './theme-ryokan-reward.ts';
import {
	clay,
	fusuma,
	hinoki,
	mossLeaves,
	riverStone,
	shoji,
	tatami,
	yakisugi
} from './theme-ryokan-tex.ts';

const pi = Math.PI;
/** The tabletop around the house (the base stands on it). */
const TABLE = -0.3;

/** A floor of a texture `w` × `d` at one repeat per world unit (tatami, stones). */
const texFloor = (
	map: () => Texture,
	w: number,
	d: number,
	side: string,
	rough = 0.85
): Material[] =>
	boxFloor(painted('#ffffff', tiled(map(), w, d), rough), painted(side, undefined, 0.8));

/** The inn's four rooms (index order and footprints fixed by `HouseDressing`). */
const innRooms = (): RoomDef[] => [
	{
		name: 'GUEST ROOM',
		x: [-2.5, 0.5],
		z: [-2.5, 0.5],
		paper: fusuma('#aebd9a', '#e4e2c8', '#2a1c12', 'wave', 11),
		floor: () => texFloor(() => tatami('#c9c48a', '#2a2a20', 13), 4.5, 4.5, '#5a4a30', 0.9),
		style: {
			dado: 0.08,
			wains: wood('#3a2618', undefined, 0.6),
			trim: wood('#3a2618', undefined, 0.7),
			pediment: false
		}
	},
	{
		name: 'ONSEN',
		x: [0.5, 2.5],
		z: [-2.5, 0.5],
		paper: hinoki('#cfae7c', 17, 6),
		floor: () => texFloor(() => riverStone('#6a6a66', '#3a3a38', 19), 4, 6, '#3a3a38', 0.55),
		style: {
			dado: 0.16,
			wains: painted('#ffffff', riverStone('#5e5e5a', '#34342f', 21), 0.7),
			trim: wood('#5a3a22', undefined, 0.6),
			pediment: false
		}
	},
	{
		name: 'DINING ROOM',
		x: [-2.5, -0.5],
		z: [0.5, 2.5],
		paper: clay('#b98d52', 23),
		floor: () => texFloor(() => tatami('#b0a46a', '#4a1a14', 29), 3, 3, '#4a3a24', 0.9),
		style: {
			dado: 0.1,
			wains: wood('#2c1c12', undefined, 0.6),
			trim: wood('#2c1c12', undefined, 0.7),
			pediment: false
		}
	},
	{
		name: 'ENGAWA',
		x: [-0.5, 2.5],
		z: [0.5, 2.5],
		paper: shoji('#f4efe2', '#8a6440', 31),
		floor: () => plankFloor(37, 32, 52, 3, 2, 6),
		style: {
			dado: 0.08,
			wains: wood('#6a4a2c', undefined, 0.6),
			trim: wood('#6a4a2c', undefined, 0.7),
			pediment: false
		}
	}
];

/** The inn: rooms, windows, wall dressing, furniture, story props, the garden, and six lamps. */
const house = (): HouseDressing => {
	const rs = innRooms();
	const frame = darkWood();
	const outEave = (len: number): Hang => ({ o: eave(len), along: 0, y: 1.47, side: -1, out: 0.0 });
	const hang: Partial<Record<number, Hang[]>> = {
		// back wall: the scroll in the tokonoma, the onsen's shoji window over the bath
		0: [
			{ o: scroll(0.24, 0.5), along: AT.tokonoma[0] - 0.08, y: 0.8, out: 0.002 },
			{ o: shojiWindow(0.7, 0.62, frame), along: 1.55, y: 0.52, out: -0.05 },
			outEave(5.2)
		],
		// left wall: the guest room's and the dining room's shoji windows
		1: [
			{ o: shojiWindow(0.6, 0.6, frame), along: -1.15, y: 0.55, out: -0.05 },
			{ o: shojiWindow(0.5, 0.53, frame), along: 2.0, y: 0.62, out: -0.05 },
			outEave(5.2)
		],
		// front and right: the engawa's glass doors, slid open onto the garden
		2: [{ o: glassDoors(2.7, 1.1, frame), along: 1.0, y: 0.08, out: -0.05 }, outEave(5.2)],
		3: [{ o: glassDoors(1.7, 1.1, frame), along: 1.5, y: 0.08, out: -0.05 }, outEave(5.2)],
		// the noren in the onsen's doorway (guest side), a calligraphy board, a hanging vase
		4: [{ o: noren(0.56, 0.22), along: 0, y: 0.69 }],
		6: [{ o: gaku(0.34, 0.14), along: -1.9, y: 0.86 }],
		11: [{ o: hangingVase(), along: 1.9, y: 0.82 }]
	};

	const on = (k: keyof typeof AT, o: Object3D, rotY = 0, y = F) =>
		at(o, AT[k][0], AT[k][1], rotY, y);
	const tableTop = F + 0.132;

	const furniture = [
		// GUEST ROOM: tatami, celadon fusuma, the tokonoma, tea for four, a futon laid out
		on('tokonoma', tokonoma(0.95)),
		on('chigaidana', chigaidana()),
		on('zataku', zataku(0.55, 0.38)),
		at(kyusu(), AT.zataku[0], AT.zataku[1], 0.4, tableTop),
		...(
			[
				[-0.12, -0.1],
				[0.14, -0.08],
				[0.1, 0.1]
			] as [number, number][]
		).map(([dx, dz]) => at(yunomi(), AT.zataku[0] + dx, AT.zataku[1] + dz, 0, tableTop)),
		...(
			[
				[0, -0.36],
				[0, 0.36],
				[-0.45, 0],
				[0.45, 0]
			] as [number, number][]
		).map(([dx, dz]) => at(zabuton('#7a2a2a'), AT.zataku[0] + dx, AT.zataku[1] + dz, 0.05 * dx)),
		on('futon', futon('#3a5a7a'), pi / 2),
		on('andon', andon(0.3)),
		on('bundai', bundai(), -pi / 2),
		at(zabuton('#7a2a2a'), AT.bundai[0] - 0.2, AT.bundai[1], 0),
		// story: a teacup knocked over; the maple vase fallen out of the tokonoma
		on('teacup', spiltTeacup(5)),
		on('vase', fallenVase(7)),

		// ONSEN: river stones, hinoki, the rock bath steaming
		on('bath', rockBath(0.7, 0.42, 3)),
		on('kakehi', kakehi(0.24, 0.32)),
		on('bench', towelBench()),
		on('bathLamp', andon(0.26)),
		at(bathStool(), 2.2, -0.45, 0.3),
		at(bathStool(), 2.2, -0.8, -0.2),
		at(oke(), 2.35, -0.62, 0),
		// story: a bucket overturned, its water across the stones; a towel dropped
		on('bucket', tippedBucket(9)),
		on('towel', droppedTowel(), 0.7),

		// DINING ROOM: aged tatami, a red mōsen, low tables laid for dinner, a hibachi
		rugAt(1.45, 0.56, mosenMap(), AT.mosen[0], AT.mosen[1]),
		...(['tableW', 'tableE'] as const).flatMap((k) => [
			on(k, zataku(0.5, 0.34)),
			at(zenTray(), AT[k][0] - 0.12, AT[k][1] + 0.05, 0, tableTop),
			at(zenTray(), AT[k][0] + 0.12, AT[k][1] - 0.05, pi, tableTop),
			at(zabuton('#2a3a5a'), AT[k][0], AT[k][1] - 0.34, 0),
			at(zabuton('#2a3a5a'), AT[k][0], AT[k][1] + 0.36, 0)
		]),
		on('hibachi', hibachi()),
		on('bonbori', bonbori(0.34)),
		// story: the sake flask knocked over; a bowl broken
		on('sake', spiltSake(11)),
		on('bowl', brokenBowl(13)),

		// ENGAWA: polished boards, the window nook, the wind chime
		on('chairA', rattanChair(), pi / 2),
		on('chairB', rattanChair(), 0.15),
		on('nook', nookTable()),
		on('furin', furinStand()),
		on(
			'bonsai',
			group([
				block([0.22, 0.04, 0.14], darkWood(), [0, 0, 0], 0.01),
				block([0.18, 0.03, 0.1], painted('#3a5a6a', undefined, 0.3), [0, 0.04, 0], 0.01),
				group([mapleSprig(0.14, 21)], [0, 0.07, 0])
			])
		),
		// story: a tea tray upset; a geta kicked over
		on('tray', upsetTray(15)),
		on('geta', kickedGeta(), 0.4),
		on('goban', goban(17)),
		at(zabuton('#5a3a6a'), AT.goban[0], AT.goban[1] - 0.24, 0),
		at(zabuton('#5a3a6a'), AT.goban[0], AT.goban[1] + 0.26, 0),

		// the garden: maples behind the house, the pond and the shishi-odoshi in front, lanterns
		...(
			[
				[-3.95, -2.3, 1.3],
				[-2.3, -4.0, 1.15],
				[0.6, -4.05, 1.35],
				[2.8, -3.85, 1.0],
				[-3.95, 0.4, 0.95],
				[-4.15, -4.1, 1.1],
				[4.2, -2.2, 0.85],
				[-2.1, 4.15, 0.8]
			] as [number, number, number][]
		).map(([x, z, h], i) => at(mapleTree(h, 70 + i), x, z, i * 1.3, TABLE)),
		at(koiPond(0.75, 1.0, 3, 41), 4.4, 1.3, 0, TABLE),
		at(shishiOdoshi(), 3.75, 2.75, -pi / 4, TABLE),
		at(stoneLantern(0.55), 3.6, -0.45, 0.3, TABLE),
		at(stoneLantern(0.5), -0.9, 3.75, 0.2, TABLE),
		at(stoneLantern(0.6, false), -3.75, -3.35, 0.5, TABLE),
		at(
			steppingStones(
				[
					[3.35, 3.3],
					[3.0, 3.65],
					[2.6, 3.9],
					[2.15, 4.05],
					[3.75, 3.4]
				],
				51
			),
			0,
			0,
			0,
			TABLE
		),
		at(gravelBed(1.1, 2.2, 53), -4.35, -1.05, 0, TABLE),
		at(mossMound(0.35, 55), 3.8, -1.3, 0, TABLE),
		at(mossMound(0.28, 56), -3.65, 2.85, 0, TABLE),
		at(mossMound(0.3, 57), 1.6, 3.75, 0, TABLE),
		at(bambooFence(8.6), 0, -4.7, 0, TABLE),
		at(bambooFence(8.6), -4.75, 0, pi / 2, TABLE)
	];

	// six point lights: two andon, the bonbori, the hibachi, two stone lanterns
	const lamps: Lamp[] = [
		{ at: [AT.andon[0], F + 0.18, AT.andon[1]], scale: 0.75, color: '#ffbe72', distance: 2.4 },
		{ at: [AT.bathLamp[0], F + 0.16, AT.bathLamp[1]], scale: 0.6, color: '#ffbe72', distance: 2.0 },
		{ at: [AT.bonbori[0], F + 0.3, AT.bonbori[1]], scale: 0.65, color: '#ffc27a', distance: 2.2 },
		{ at: [AT.hibachi[0], F + 0.2, AT.hibachi[1]], scale: 0.4, color: '#ff7a2a', distance: 1.2 },
		{ at: [3.6, TABLE + 0.42, -0.45], scale: 0.6, color: '#ffb35a', distance: 2.2 },
		{ at: [-0.9, TABLE + 0.38, 3.75], scale: 0.6, color: '#ffb35a', distance: 2.2 }
	];

	return {
		rooms: rs,
		hang,
		holes: {
			0: [[1.2, 1.9, 0.52, 1.14]],
			1: [
				[-1.45, -0.85, 0.55, 1.15],
				[1.75, 2.25, 0.62, 1.15]
			],
			2: [[-0.35, 2.35, 0.08, 1.18]],
			3: [[0.65, 2.35, 0.08, 1.18]]
		},
		exterior: {
			brick: painted('#ffffff', yakisugi(61), 0.75),
			plinth: painted('#ffffff', riverStone('#7a766c', '#4a4842', 63), 0.9),
			shell: wood('#3a2618', undefined, 0.5),
			inner: wood('#c9a878', undefined, 0.4),
			cap: wood('#2a1a10', undefined, 0.6)
		},
		// the table fills most of the screen: a plain standard material, the moss and leaves in the map
		table: new MeshStandardMaterial({ map: tiled(mossLeaves(71), 60, 60), roughness: 0.95 }),
		base: painted('#3a3530', undefined, 0.8),
		baseTrim: wood('#2a1a10', undefined, 0.6),
		furniture,
		lamps
	};
};

/**
 * Autumn light. Day: a low, warm, golden afternoon sun, a pale sky, light bounced warm off the
 * maples, soft contrast. Night: deep indigo moonlight, the paper lamps and stone lanterns as the
 * main light, the shoji glowing, a gentle bloom.
 */
const mood: LookTheme['mood'] = (m, v) => {
	if (m === 'cozy') {
		Object.assign(v.key, {
			intensity: 2.8,
			elevation: 26,
			azimuth: -35,
			color: '#ffe2b8',
			softness: 4
		});
		Object.assign(v.fill, { intensity: 0.42, sky: '#f0e2c8', ground: '#7a5a3a' });
		v.env.intensity = 0.45;
		Object.assign(v.rim, { intensity: 0.7, color: '#ffd8a8' });
		Object.assign(v.lamp, { intensity: 1.8, color: '#ffb868' });
		Object.assign(v.bloom, { intensity: 0.45, threshold: 0.92 });
		Object.assign(v.grade, { saturation: 0.12, contrast: 0.08, vignette: 0.38 });
		Object.assign(v.film, {
			floor: '#1e1812',
			shadows: '#5a6a7a',
			highlights: '#ffd49a',
			split: 0.18
		});
		v.background = '#3a2a1e';
	} else {
		Object.assign(v.key, { intensity: 0.7, azimuth: -60, elevation: 42, color: '#9aaee8' });
		Object.assign(v.fill, { intensity: 0.17, sky: '#2e3a6a', ground: '#1c1812' });
		v.env.intensity = 0.18;
		Object.assign(v.rim, { intensity: 0.8, color: '#a8b8ff' });
		Object.assign(v.lamp, { intensity: 4.8, color: '#ffa850' });
		Object.assign(v.bloom, { intensity: 0.9, threshold: 0.72 });
		Object.assign(v.grade, { saturation: 0.06, contrast: 0.12, vignette: 0.55 });
		Object.assign(v.film, {
			floor: '#0e1020',
			shadows: '#34407a',
			highlights: '#ffb070',
			split: 0.26
		});
		v.background = '#0a0b16';
	}
};

/** The ryokan theme. */
export const ryokan: LookTheme = {
	id: 'ryokan',
	name: 'Autumn ryokan',
	house,
	cast: ryokanCast,
	people: {
		ashby: { name: 'Mr Ashida', role: 'the gardener' },
		wren: { name: 'Madam Wakana', role: 'the okami, who keeps the inn' },
		pell: { name: 'Mr Seki', role: 'the head clerk' },
		hartley: { name: 'Miss Hana', role: 'a guest in a yukata' },
		finch: { name: 'Master Fujita', role: 'a travelling poet' },
		bramble: { name: 'Mrs Mori', role: 'the cook' }
	},
	mood,
	effects: {
		dropPuff: false,
		ambient: { defaults: { glow: { day: 0.25 } }, hooks: RYOKAN_HOOKS },
		reward: RYOKAN_REWARD
	},
	roomTitle: {
		font: "'Cormorant Garamond', serif",
		color: '#f6ecd8',
		shadow: '0 2px 12px rgba(10,6,4,0.75), 0 0 2px rgba(10,6,4,0.9)',
		spacing: 0.22,
		upper: true,
		entrance: 'unfurl',
		ornament: '—'
	}
};
