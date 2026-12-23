/**
 * SPIKE-011 (throwaway): what the first-person crosshair calls the museum's pieces (`walk-names.ts`
 * looks them up by where they stand: x, z and the height they stand at, as placed in
 * `theme-museum.ts`).
 */
import type { ItemInfo } from './walk-names.ts';

const F = 0.04;
const DESK = F + 0.394;

/** A lamp's state line: lit at night, turned low by day. */
const gas =
	(what: string): ItemInfo['state'] =>
	(night) =>
		night ? `Lit: ${what} the only warm light here.` : 'Turned low; the skylight does the work.';

/** The museum's pieces by where they stand. */
export const MUSEUM_NAMES: [number, number, number | null, ItemInfo][] = [
	[
		-1.3,
		-1.95,
		null,
		{
			name: 'Theropod skeleton',
			kind: 'exhibit · blocking',
			line: 'Mounted on iron, jaws open. One rib is missing from the cage.'
		}
	],
	[
		-1.55,
		-1.25,
		null,
		{
			name: 'A fallen rib',
			kind: 'bone',
			line: 'Pulled from the skeleton, or knocked from it.',
			flat: true
		}
	],
	[
		-1.15,
		-1.45,
		null,
		{
			name: 'Fallen stanchion',
			kind: 'brass post',
			line: 'Knocked over; its velvet rope on the floor.'
		}
	],
	[
		-1.75,
		-0.55,
		null,
		{
			name: 'Foucault pendulum',
			kind: 'instrument · blocking',
			line: 'Two of the skittles round the rose are down.',
			state: (_night, animated) =>
				animated
					? 'Swinging, its plane turning with the earth.'
					: 'The bob hangs still. Someone stopped it.'
		}
	],
	[
		-2.3,
		-0.95,
		null,
		{
			name: 'Mineral case',
			kind: 'glass case · blocking',
			line: 'Amethyst, quartz, malachite, labelled in copperplate.'
		}
	],
	[
		-0.6,
		-0.2,
		null,
		{
			name: 'Ammonite case',
			kind: 'table case',
			line: 'Six ammonites on green baize, under glass.'
		}
	],
	[
		-1.05,
		-0.1,
		null,
		{
			name: 'Skull case',
			kind: 'table case',
			line: 'Four small skulls, one turned to face the wall.'
		}
	],
	[
		0.22,
		-0.95,
		null,
		{
			name: 'Enquiries desk',
			kind: 'desk · blocking',
			line: 'The visitors\u2019 book lies open; the last entry is smudged.'
		}
	],
	[
		0.14,
		-1.28,
		DESK,
		{
			name: "Watchman's lantern",
			kind: 'bull\u2019s-eye lantern',
			line: 'Left on the desk, its shutter open.',
			state: (night, animated) =>
				animated
					? night
						? 'Its beam sweeps the hall.'
						: 'A pale beam in the daylight.'
					: 'Shuttered.',
			glow: 0.4
		}
	],
	[
		0.28,
		-2.28,
		null,
		{
			name: 'Gas standard',
			kind: 'lamp · blocking',
			line: 'Three milk-glass globes on an iron column.',
			state: gas('it is')
		}
	],
	[
		-2.3,
		0.28,
		null,
		{
			name: 'Gas standard',
			kind: 'lamp · blocking',
			line: 'Three milk-glass globes on an iron column.',
			state: gas('it is')
		}
	],
	[
		1.95,
		-2.36,
		null,
		{
			name: 'Coffin lid',
			kind: 'exhibit · blocking',
			line: 'Gold face, lapis stripes; propped against the wall.'
		}
	],
	[
		1.55,
		-1.75,
		null,
		{
			name: 'Open coffin',
			kind: 'exhibit · blocking',
			line: 'The mummy lies in it. A loose end of linen hangs over the edge.',
			state: (_night, animated) =>
				animated ? 'The loose end stirs. There is no draught.' : 'Quite still.'
		}
	],
	[
		2.25,
		-1.2,
		null,
		{
			name: 'Anubis shrine',
			kind: 'exhibit · blocking',
			line: 'The black jackal keeps watch on his gilt chest.'
		}
	],
	[
		0.88,
		-2.32,
		null,
		{
			name: 'Canopic jars',
			kind: 'exhibit',
			line: 'Three of the four. The jackal\u2019s jar is gone.'
		}
	],
	[
		0.88,
		-1.9,
		null,
		{
			name: 'Smashed canopic jar',
			kind: 'shards',
			line: 'Alabaster on the flags; the jackal\u2019s head rolled away.',
			flat: true
		}
	],
	[
		0.75,
		-1.3,
		null,
		{ name: 'Obelisk', kind: 'exhibit · blocking', line: 'Red granite, a gilt cap.' }
	],
	[
		2.18,
		-0.28,
		null,
		{ name: 'Scarab case', kind: 'table case', line: 'Scarabs and amulets in faience blue.' }
	],
	[
		-2.38,
		1.0,
		null,
		{
			name: 'Archive rack',
			kind: 'shelving · blocking',
			line: 'Boxes of field notes, a shelf of spirit jars.'
		}
	],
	[
		-2.38,
		1.95,
		null,
		{
			name: 'Archive rack',
			kind: 'shelving · blocking',
			line: 'Accession boxes, numbered and dusty.'
		}
	],
	[-2.22, 1.48, null, { name: 'Library ladder', kind: 'ladder', line: 'Leaning on the racks.' }],
	[
		-1.3,
		1.62,
		null,
		{
			name: 'Packing crate',
			kind: 'crate · blocking',
			line: 'ALEXANDRIA. Jemmied open; straw everywhere.'
		}
	],
	[
		-1.05,
		1.28,
		null,
		{ name: 'Crowbar', kind: 'tool', line: 'Left where it was dropped.', flat: true }
	],
	[
		-1.7,
		2.25,
		F + 0.275,
		{ name: 'Dodo under glass', kind: 'specimen', line: 'Extinct, and looking it.' }
	],
	[
		1.75,
		1.75,
		null,
		{
			name: "Partners' desk",
			kind: 'desk · blocking',
			line: 'Green leather, spirit jars, a skull for a paperweight.'
		}
	],
	[
		2.0,
		1.62,
		DESK,
		{
			name: 'Green-shaded lamp',
			kind: 'lamp',
			line: 'A moth keeps it company.',
			state: gas('it is'),
			glow: 0.5
		}
	],
	[
		1.9,
		0.67,
		null,
		{
			name: 'Cabinet of curiosities',
			kind: 'glass case · blocking',
			line: 'Spirit jars, three shelves of them.'
		}
	],
	[
		0.5,
		1.2,
		null,
		{
			name: 'Chesterfield',
			kind: 'sofa · standable',
			line: 'Oxblood leather, cracked at the arms.'
		}
	],
	[-0.22, 2.2, null, { name: 'Globe', kind: 'globe', line: 'The Nile picked out in red ink.' }]
];
