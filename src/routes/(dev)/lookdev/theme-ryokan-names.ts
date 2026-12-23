/**
 * SPIKE-010 (throwaway): where the ryokan's pieces stand (`AT`, shared by the theme's furniture list
 * and the walk mode's names, so the two never drift apart), what the crosshair calls each piece
 * in first person (`RYOKAN_NAMES`, for `walk-names.ts`), and the board ceilings over the rooms
 * (`ryokanCeiling`, for `walk-ceiling.ts`): sao-buchi ceilings of pale boards on thin battens, a
 * paper globe lamp over the guest and dining rooms.
 */
import type { Texture } from 'three';
import { paint, rng } from './textures.ts';
import type { ItemInfo } from './walk-names.ts';

const F = 0.04;

/** Floor points (x, z) of the named pieces, and the heights of pieces standing on others. */
export const AT = {
	tokonoma: [-1.55, -2.33],
	chigaidana: [-0.55, -2.38],
	zataku: [-1.5, -1.05],
	futon: [-1.85, -0.05],
	andon: [-2.3, -1.95],
	bundai: [0.12, -0.75],
	teacup: [-1.12, -0.72],
	vase: [-1.0, -1.95],
	bath: [1.55, -1.85],
	kakehi: [1.95, -2.45],
	bench: [0.66, -1.0],
	bathLamp: [0.72, -2.3],
	bucket: [1.4, -0.3],
	towel: [2.25, -1.2],
	mosen: [-1.5, 1.65],
	tableW: [-1.85, 1.65],
	tableE: [-1.15, 1.65],
	hibachi: [-2.2, 0.85],
	bonbori: [-0.75, 2.25],
	sake: [-0.85, 2.15],
	bowl: [-2.2, 2.2],
	chairA: [1.6, 2.05],
	chairB: [2.1, 1.55],
	nook: [2.12, 2.12],
	furin: [2.3, 0.68],
	bonsai: [-0.28, 2.28],
	tray: [0.3, 2.05],
	geta: [0.05, 0.85],
	goban: [-0.05, 1.5]
} satisfies Record<string, [number, number]>;

type Entry = [x: number, z: number, y: number | null, info: ItemInfo];

/** A piece standing at `AT[k]` on the floor. */
const on = (k: keyof typeof AT, info: ItemInfo, y: number | null = null): Entry => [
	AT[k][0],
	AT[k][1],
	y,
	info
];

const lamp: ItemInfo['state'] = (night) =>
	night
		? 'Lit: paper glowing warm, the only light in the room.'
		: 'Unlit by day; the paper is faintly scorched at the top.';

/** The ryokan's pieces by where they stand. */
export const RYOKAN_NAMES: Entry[] = [
	on('tokonoma', {
		name: 'Tokonoma',
		kind: 'alcove · blocking',
		line: 'The alcove: a scroll of misty mountains, an empty space where the maple stood.'
	}),
	on('chigaidana', {
		name: 'Staggered shelves',
		kind: 'shelves · blocking',
		line: 'Chigaidana. A lacquer box on the upper shelf, its lid set aside.'
	}),
	on('zataku', {
		name: 'Lacquer table',
		kind: 'table · standable',
		line: 'Black urushi with a vermilion edge. Tea for four, poured for three.'
	}),
	on('futon', {
		name: 'Futon',
		kind: 'bedding · standable',
		line: 'Laid out for the night. The quilt turned back, the pillow not slept on.'
	}),
	on('andon', {
		name: 'Andon',
		kind: 'lamp · blocking',
		line: 'A paper floor lantern on a dark stand.',
		state: lamp,
		glow: 0.5
	}),
	on('bundai', {
		name: 'Writing desk',
		kind: 'desk · standable',
		line: 'An inkstone, still wet. A brush laid down mid-stroke.'
	}),
	on('teacup', {
		name: 'Teacup, knocked over',
		kind: 'cup · story prop',
		line: 'Green tea soaking into the tatami. Still faintly warm.'
	}),
	on('vase', {
		name: 'The maple vase, fallen',
		kind: 'vase · story prop',
		line: 'Out of the tokonoma, on its side; red leaves across the mats.'
	}),
	on('bath', {
		name: 'Rock bath',
		kind: 'onsen · blocking',
		line: 'Hot spring water, faintly sulphurous, clouded with steam.',
		steam: true
	}),
	on('kakehi', {
		name: 'Bamboo spout',
		kind: 'spout · blocking',
		line: 'The spring runs in through the wall, day and night.'
	}),
	on('bench', {
		name: 'Towel bench',
		kind: 'bench · standable',
		line: 'Cedar, with folded towels. One indigo towel is missing.'
	}),
	on('bathLamp', {
		name: 'Andon',
		kind: 'lamp · blocking',
		line: 'A paper lantern by the bath.',
		state: lamp,
		glow: 0.5
	}),
	on('bucket', {
		name: 'Bucket, overturned',
		kind: 'bucket · story prop',
		line: 'Its water across the stones, running toward the drain.'
	}),
	on('towel', {
		name: 'Dropped towel',
		kind: 'towel · story prop',
		line: 'The indigo tenugui from the bench, wrung and dropped.'
	}),
	on('mosen', {
		name: 'Red mōsen',
		kind: 'runner',
		line: 'A red felt runner under the dinner tables.',
		flat: true
	}),
	on('tableW', {
		name: 'Dinner table',
		kind: 'table · standable',
		line: 'Two trays laid: rice, miso, a little grilled fish.'
	}),
	on('tableE', {
		name: 'Dinner table',
		kind: 'table · standable',
		line: 'Two trays laid. One meal untouched.'
	}),
	on('hibachi', {
		name: 'Hibachi',
		kind: 'brazier · blocking',
		line: 'Charcoal glowing under an iron kettle.',
		steam: true,
		state: (night, on) =>
			on
				? 'The kettle is simmering.'
				: night
					? 'The coals glow red in the dark.'
					: 'The coals are banked.'
	}),
	on('bonbori', {
		name: 'Bonbori',
		kind: 'lamp · blocking',
		line: 'A silk-shaded lamp on a vermilion stand.',
		state: lamp,
		glow: 0.8
	}),
	on('sake', {
		name: 'Sake, spilt',
		kind: 'flask · story prop',
		line: 'The flask on its side, a cup rolled away. Warm sake, by the smell.'
	}),
	on('bowl', {
		name: 'Broken bowl',
		kind: 'bowl · story prop',
		line: 'A vermilion soup bowl in three pieces.'
	}),
	on('chairA', {
		name: 'Rattan chair',
		kind: 'chair · standable',
		line: 'The window nook: a chair turned to the garden.'
	}),
	on('chairB', {
		name: 'Rattan chair',
		kind: 'chair · standable',
		line: 'Pushed back, as if someone stood up in a hurry.'
	}),
	on('nook', {
		name: 'Nook table',
		kind: 'table · blocking',
		line: 'A teapot and two cups. One cup has a lipstick mark.'
	}),
	on('furin', {
		name: 'Fūrin',
		kind: 'wind chime · blocking',
		line: 'A glass wind chime with a red paper strip.',
		state: (_n, on) => (on ? 'Chiming softly in the draught from the garden.' : 'Still.')
	}),
	on('bonsai', {
		name: 'Maple bonsai',
		kind: 'plant · blocking',
		line: 'A dwarf maple in a glazed tray, every leaf red.'
	}),
	on('tray', {
		name: 'Tea tray, upset',
		kind: 'tray · story prop',
		line: 'On its edge, a cup rolled to the boards, tea in the grain.'
	}),
	on('goban', {
		name: 'Go board',
		kind: 'game · standable',
		line: 'A game left half played. White was winning.'
	}),
	on('geta', {
		name: 'A geta, kicked over',
		kind: 'sandal · story prop',
		line: 'One wooden sandal on its back. Where is the other?'
	}),
	on(
		'zataku',
		{ name: 'Teapot', kind: 'teapot · object', line: 'Kyūsu, side-handled, half full.' },
		F + 0.132
	)
];

/** Pale ceiling boards on thin dark battens (sao-buchi), `n` boards a tile. */
const saobuchi = (board: string, batten: string, seed: number): Texture =>
	paint(256, 256, (g, w, h) => {
		const r = rng(seed);
		const n = 5;
		for (let i = 0; i < n; i++) {
			const l = 0.92 + r() * 0.16;
			g.fillStyle = board;
			g.globalAlpha = 1;
			g.fillRect(0, (i * h) / n, w, h / n);
			g.fillStyle = l > 1 ? 'rgba(255,240,210,0.12)' : 'rgba(60,30,10,0.1)';
			g.fillRect(0, (i * h) / n, w, h / n);
			g.fillStyle = 'rgba(60,30,10,0.35)';
			g.fillRect(0, (i * h) / n, w, 1.5);
		}
		g.fillStyle = batten;
		for (const x of [0, w / 2]) g.fillRect(x, 0, 7, h);
	});

/** A ryokan ceiling for room `i` (the shape `walk-ceiling.ts` takes). */
export const ryokanCeiling = (
	i: number
): {
	map: Texture;
	tile: number;
	cornice: string;
	pendant?: { metal: string; shade: 'globe' | 'cone'; glass: string };
} => {
	const globe = { metal: '#2e2016', shade: 'globe' as const, glass: '#fff1d6' };
	return [
		{ map: saobuchi('#d9bf92', '#3a2618', 3), tile: 0.6, cornice: '#3a2618', pendant: globe },
		{ map: saobuchi('#b88a58', '#4a3020', 5), tile: 0.5, cornice: '#4a3020' },
		{ map: saobuchi('#a87a4c', '#2a1a10', 7), tile: 0.6, cornice: '#2a1a10', pendant: globe },
		{ map: saobuchi('#dcc59a', '#4a3020', 9), tile: 0.7, cornice: '#4a3020' }
	][i];
};
