/**
 * SPIKE-008 (throwaway): what the walk mode's crosshair calls the haunted house's pieces, found by
 * where they stand (x, z and the height they stand at, as placed in `theme-haunted.ts`), for
 * `walk-names.ts`'s `TABLES`.
 */
import type { ItemInfo } from './walk-names.ts';

/** Lit by night, a puzzle by day: who keeps lighting the candles? */
const candles =
	(what: string): ItemInfo['state'] =>
	(night, animated) =>
		animated
			? night
				? `${what} gutter, though there is no draught.`
				: `${what} burn in broad daylight. Nobody lit them.`
			: `${what} have gone out.`;

/** The haunted house's pieces: [x, z, height or null for the floor, info]. */
export const HAUNTED: [number, number, number | null, ItemInfo][] = [
	[
		-1.25,
		-0.85,
		null,
		{
			name: 'Threadbare carpet',
			kind: 'rug',
			line: 'Worn through where the chairs stood.',
			flat: true
		}
	],
	[
		-1.25,
		-0.85,
		null,
		{
			name: 'Séance table',
			kind: 'table · blocking',
			line: 'A spirit board, a planchette, a crystal ball. The planchette points at NO.',
			state: candles('Its candles'),
			glow: 0.6
		}
	],
	[
		-0.55,
		-0.72,
		null,
		{ name: 'Knocked-over chair', kind: 'chair', line: 'Thrown back from the table in a hurry.' }
	],
	[
		0.22,
		-0.95,
		null,
		{ name: 'Writing desk', kind: 'desk · blocking', line: 'Dust on everything but the blotter.' }
	],
	[
		-1.6,
		-2.33,
		null,
		{
			name: 'Glazed bookcase',
			kind: 'bookcase · blocking',
			line: 'Books on the occult, and a cobweb.'
		}
	],
	[
		-0.3,
		-2.39,
		null,
		{ name: 'Longcase clock', kind: 'clock', line: 'Stopped at a quarter to midnight.' }
	],
	[
		1.15,
		-2.17,
		null,
		{ name: 'Cot', kind: 'cot · blocking', line: 'A porcelain doll tucked in. Its eyes are open.' }
	],
	[
		2.15,
		-1.6,
		null,
		{ name: 'Rocking horse', kind: 'toy', line: 'Dapple grey, the paint flaking off.' }
	],
	[
		1.6,
		-0.42,
		null,
		{
			name: 'Rocking chair',
			kind: 'chair',
			line: 'Nobody sits in it.',
			state: (night, animated) =>
				animated ? 'It rocks now and then, all by itself.' : 'Still. For now.'
		}
	],
	[
		0.68,
		-1.3,
		null,
		{ name: 'Toy chest', kind: 'chest', line: 'Three dolls sit on the lid, watching the door.' }
	],
	[1.3, -1.25, null, { name: 'Alphabet blocks', kind: 'toy', line: 'H U S H.', flat: false }],
	[2.2, -0.75, null, { name: 'Jack-in-the-box', kind: 'toy', line: 'Sprung. Nobody wound it.' }],
	[
		-1.6,
		1.88,
		null,
		{
			name: 'Four-poster under a sheet',
			kind: 'bed · blocking',
			line: 'The canopy hangs in tatters.'
		}
	],
	[
		-2.15,
		1.05,
		null,
		{
			name: 'Wingback under a sheet',
			kind: 'chair',
			line: 'The shape of someone sitting? No. Just the chair.'
		}
	],
	[
		-0.66,
		2.2,
		null,
		{
			name: 'Wardrobe under a sheet',
			kind: 'wardrobe · blocking',
			line: 'Something knocks inside, sometimes.'
		}
	],
	[
		-0.85,
		0.85,
		null,
		{
			name: 'Cheval mirror',
			kind: 'mirror',
			line: 'Its sheet has slid off. The glass is cracked from one point.'
		}
	],
	[
		1.05,
		1.45,
		null,
		{
			name: 'Banquet table',
			kind: 'table · blocking',
			line: 'A wedding breakfast left for years. The cake has caved in.',
			state: candles('The candelabra'),
			glow: 0.7
		}
	],
	[
		-0.36,
		1.9,
		null,
		{
			name: 'Sideboard',
			kind: 'sideboard · blocking',
			line: 'A tarnished tureen. Empty, thankfully.'
		}
	]
];
