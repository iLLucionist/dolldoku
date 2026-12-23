/**
 * SPIKE-003 (throwaway): names, kinds, a line of text and visible states for the furniture of two
 * themes (Victorian manor, Christmas lodge). The pieces carry no names once built, so they are
 * found by where they stand: (x, z) and the height they stand at, as written in the theme's list.
 * Everything else gets a name from its size. The real game would carry this on the asset.
 */
import type { Box3 } from 'three';
import { RYOKAN_NAMES } from './theme-ryokan-names.ts'; // SPIKE-010
import { HAUNTED } from './theme-haunted-names.ts'; // SPIKE-008
import { COURT_NAMES } from './theme-courthouse-names.ts'; // SPIKE-009
import { MUSEUM_NAMES } from './theme-museum-names.ts'; // SPIKE-011

/** What a piece is. `state` gets the time of day and whether its animation runs. */
export type ItemInfo = {
	name: string;
	kind: string;
	line: string;
	/** Matches flat pieces only (a rug under a table stands at the same point). */
	flat?: boolean;
	state?: (night: boolean, animated: boolean) => string;
	/** Inspect view: a warm light inside it at this fraction of its height. */
	glow?: number;
	/** Inspect view: steam (from the piece's steam anchor, or at this point in its own frame). */
	steam?: boolean;
};

type Entry = [x: number, z: number, y: number | null, info: ItemInfo];

const F = 0.04;
const lamp =
	(what: string): ItemInfo['state'] =>
	(night) =>
		night
			? `Lit: ${what} the only warm light in the room.`
			: `Lit, in broad daylight. Who left it on?`;

const VICTORIAN: Entry[] = [
	[
		-1.1,
		-1.0,
		null,
		{
			name: 'Turkey-red carpet',
			kind: 'rug',
			line: 'A Persian carpet, one corner kicked up.',
			flat: true
		}
	],
	[
		-1.35,
		-2.33,
		null,
		{
			name: 'Glazed bookcase',
			kind: 'bookcase · blocking',
			line: 'Three shelves of calf-bound books behind glass.'
		}
	],
	[
		0.02,
		-2.39,
		null,
		{
			name: 'Longcase clock',
			kind: 'clock · blocking',
			line: 'The trunk door hangs open; the pendulum hangs still.',
			state: () => 'Stopped. The hands stand at ten past ten.'
		}
	],
	[
		-2.21,
		-1.15,
		null,
		{ name: 'Chesterfield', kind: 'sofa · standable', line: 'Oxblood leather, buttoned deep.' }
	],
	[
		-2.22,
		-0.42,
		null,
		{
			name: 'Standard lamp',
			kind: 'lamp · blocking',
			line: 'A tall brass lamp with a fringed velvet shade.',
			state: lamp('it is'),
			glow: 0.85
		}
	],
	[
		-2.12,
		0.15,
		null,
		{
			name: 'Library globe',
			kind: 'globe · blocking',
			line: 'The world on a walnut stand, turned to India.'
		}
	],
	[
		0.22,
		-0.95,
		null,
		{
			name: 'Pedestal desk',
			kind: 'desk · blocking',
			line: 'Leather-topped. One drawer pulled half out.'
		}
	],
	[
		-0.42,
		-0.95,
		null,
		{
			name: 'Desk chair, knocked over',
			kind: 'chair · story prop',
			line: 'It went over backwards, hard.'
		}
	],
	[
		-0.55,
		-0.3,
		null,
		{ name: 'Scattered papers', kind: 'papers · object', line: 'Letters, dropped in a hurry.' }
	],
	[
		-0.25,
		-0.35,
		F + 0.012,
		{ name: 'Dropped book', kind: 'book · object', line: 'Face down, a page dog-eared.' }
	],
	[
		-1.45,
		-0.3,
		null,
		{
			name: 'Club chair',
			kind: 'armchair · standable',
			line: 'A small Chesterfield, pulled toward the fire.'
		}
	],
	[
		1.05,
		-1.7,
		null,
		{
			name: 'Four-poster bed',
			kind: 'bed · standable',
			line: 'Chintz hangings, a quilted counterpane.'
		}
	],
	[
		1.65,
		-2.3,
		null,
		{ name: 'Nightstand', kind: 'cabinet · blocking', line: 'Satinwood, one drawer.' }
	],
	[
		1.65,
		-2.3,
		F + 0.36,
		{
			name: 'Bedside lamp',
			kind: 'lamp · object',
			line: 'A fringed shade in peacock teal.',
			state: lamp('it is'),
			glow: 0.7
		}
	],
	[
		2.12,
		-2.33,
		null,
		{ name: 'Washstand', kind: 'washstand · blocking', line: 'Rose marble top, a jug and basin.' }
	],
	[
		2.33,
		-1.2,
		null,
		{
			name: 'Dressing table',
			kind: 'table · blocking',
			line: 'A swing mirror over little drawers.'
		}
	],
	[
		2.0,
		-1.2,
		null,
		{ name: 'Stool', kind: 'stool · standable', line: 'Coral velvet, pushed back askew.' }
	],
	[
		1.75,
		-0.75,
		null,
		{
			name: 'Broken pearls',
			kind: 'pearls · object',
			line: 'A string snapped; pearls rolled under the bed.'
		}
	],
	[
		2.33,
		-0.3,
		null,
		{
			name: 'Chest of drawers',
			kind: 'cabinet · blocking',
			line: 'With an oil lamp and a lace runner on top.'
		}
	],
	[
		-1.95,
		2.0,
		null,
		{ name: 'Rag runner', kind: 'rug', line: 'Braided from old shirts.', flat: true }
	],
	[
		-1.9,
		0.7,
		null,
		{
			name: 'Kitchen dresser',
			kind: 'dresser · blocking',
			line: 'Blue-and-white plates on the rack.'
		}
	],
	[
		-2.27,
		1.2,
		null,
		{
			name: 'Kitchen range',
			kind: 'stove · blocking',
			line: 'Black-leaded iron, a copper kettle on the hob.',
			state: (_n, animated) =>
				animated
					? 'The kettle is steaming: someone put it on not long ago.'
					: 'The kettle is cold.',
			steam: true
		}
	],
	[
		-2.33,
		2.08,
		null,
		{ name: 'Sink', kind: 'sink · blocking', line: 'A stone sink under the window.' }
	],
	[
		-1.25,
		1.72,
		null,
		{ name: 'Scrubbed pine table', kind: 'table · blocking', line: 'Floury at one end.' }
	],
	[
		-1.25,
		1.36,
		null,
		{ name: 'Kitchen chair', kind: 'chair · standable', line: 'A plain spindle-back chair.' }
	],
	[
		-1.6,
		1.15,
		null,
		{
			name: 'Dented copper pan',
			kind: 'pan · object',
			line: 'Dropped in a spill of flour. Dented on one side.'
		}
	],
	[
		-1.25,
		2.1,
		null,
		{ name: 'Kitchen chair', kind: 'chair · standable', line: 'A plain spindle-back chair.' }
	],
	[
		1.3,
		1.55,
		null,
		{ name: 'Sapphire carpet', kind: 'rug', line: 'A Persian carpet in blue and red.', flat: true }
	],
	[
		1.9,
		0.65,
		null,
		{
			name: 'Marble fireplace',
			kind: 'fireplace · blocking',
			line: "The late master's portrait hangs crooked over the mantel.",
			state: (night, animated) =>
				animated
					? night
						? 'A fire burns low in the grate.'
						: 'The fire is burning.'
					: 'The grate is dark.',
			glow: 0.2
		}
	],
	[
		0.58,
		1.25,
		null,
		{ name: 'Settee', kind: 'sofa · standable', line: 'Gold velvet on rosewood.' }
	],
	[
		2.1,
		1.35,
		null,
		{ name: 'Wingback chair', kind: 'armchair · standable', line: 'Turned toward the fire.' }
	],
	[
		1.62,
		1.12,
		F + 0.012,
		{
			name: 'Spilt tea',
			kind: 'stain · object',
			line: 'A cup went over here. The tea is still wet.'
		}
	],
	[
		1.58,
		2.15,
		null,
		{ name: 'Side table', kind: 'table · blocking', line: 'Green baize with a gold fringe.' }
	],
	[
		1.58,
		2.15,
		F + 0.406,
		{
			name: 'Oil lamp',
			kind: 'lamp · object',
			line: 'A brass oil lamp.',
			state: lamp('it is'),
			glow: 0.75
		}
	],
	[
		-0.32,
		1.95,
		null,
		{ name: 'Upright piano', kind: 'piano · blocking', line: 'The lid is up. Music on the stand.' }
	],
	[
		2.25,
		2.25,
		null,
		{
			name: 'Aspidistra',
			kind: 'plant · blocking',
			line: 'The cast-iron plant: it survives anything.'
		}
	],
	[
		0.25,
		2.28,
		null,
		{
			name: 'Birdcage',
			kind: 'cage · object',
			line: 'A brass cage on a stand.',
			state: (_n, animated) =>
				animated ? 'The canary hops from perch to perch.' : 'The canary sits very still.'
		}
	]
];

const SNOW: Entry[] = [
	[
		-1.3,
		-0.95,
		null,
		{ name: 'Tartan rug', kind: 'rug', line: 'Green and red, worn by the hearth.', flat: true }
	],
	[
		-1.55,
		-2.37,
		null,
		{
			name: 'Fieldstone hearth',
			kind: 'fireplace · blocking',
			line: 'Stockings along the mantel; one is missing.',
			state: (night, animated) =>
				animated
					? night
						? 'A big fire roars in the hearth.'
						: 'The fire crackles.'
					: 'The hearth is cold.',
			glow: 0.2
		}
	],
	[
		-1.55,
		-1.4,
		F + 0.014,
		{ name: 'Bear rug', kind: 'rug', line: 'Glass eyes, staring up.', flat: true }
	],
	[
		-2.32,
		-1.65,
		null,
		{ name: 'Log basket', kind: 'basket · blocking', line: 'Split birch, nearly empty.' }
	],
	[
		-2.12,
		-1.1,
		null,
		{ name: 'Leather armchair', kind: 'armchair · standable', line: 'Oxblood, angled to the fire.' }
	],
	[
		-1.0,
		-0.3,
		null,
		{ name: 'Leather armchair', kind: 'armchair · standable', line: 'Oxblood, angled to the fire.' }
	],
	[
		-1.75,
		-0.45,
		null,
		{ name: 'Stump table', kind: 'table · blocking', line: 'A sawn birch stump.' }
	],
	[-1.8, -0.4, F + 0.28, { name: 'Red mug', kind: 'mug · object', line: 'Cocoa, gone cold.' }],
	[
		-1.7,
		-0.5,
		F + 0.28,
		{ name: 'Mince pies', kind: 'plate · object', line: 'One bite out of one of them.' }
	],
	[
		-0.15,
		-1.88,
		null,
		{
			name: 'Christmas tree',
			kind: 'tree · blocking',
			line: 'Candles, glass baubles, a star.',
			state: (n, a) =>
				a ? 'Its candles are lit.' : n ? 'Dark against the window.' : 'Its candles are out.'
		}
	],
	[
		-2.25,
		0.22,
		null,
		{ name: 'Poinsettia', kind: 'plant · blocking', line: 'Red bracts in a brass pot.' }
	],
	[
		-1.05,
		-1.62,
		F + 0.012,
		{
			name: 'Fallen stocking',
			kind: 'stocking · object',
			line: 'Pulled off the mantel; sweets spilt.'
		}
	],
	[
		-0.75,
		-1.0,
		null,
		{ name: 'Torn present', kind: 'present · object', line: 'Ripped open. The box is empty.' }
	],
	[
		1.55,
		-0.95,
		null,
		{ name: 'Braided rug', kind: 'rug', line: 'Blue, white and red.', flat: true }
	],
	[1.05, -2.2, null, { name: 'Bunk bed', kind: 'bed · standable', line: 'Two patchwork quilts.' }],
	[
		1.8,
		-2.28,
		null,
		{ name: 'Crate', kind: 'crate · blocking', line: 'Stencilled: FRAGILE · THIS WAY UP.' }
	],
	[
		1.8,
		-2.28,
		F + 0.28,
		{
			name: 'Lantern',
			kind: 'lamp · object',
			line: 'A tin lantern on the crate.',
			state: lamp('it is'),
			glow: 0.5
		}
	],
	[
		2.3,
		-1.7,
		null,
		{ name: 'Nutcracker', kind: 'figure · blocking', line: 'Tall as a doll, in a red coat.' }
	],
	[
		1.2,
		-1.35,
		null,
		{ name: 'Rocking horse', kind: 'toy · blocking', line: 'Dapple grey, a real horsehair tail.' }
	],
	[
		2.2,
		-0.62,
		null,
		{ name: 'Cot', kind: 'bed · standable', line: 'Small, with a quilt folded at the foot.' }
	],
	[
		1.62,
		-0.85,
		F + 0.012,
		{
			name: 'Broken nutcracker',
			kind: 'toy · object',
			line: 'Snapped at the jaw, among walnut shells.'
		}
	],
	[
		0.95,
		-0.55,
		null,
		{ name: 'Burst pillow', kind: 'pillow · object', line: 'Feathers everywhere.' }
	],
	[
		-1.85,
		1.2,
		null,
		{ name: 'Rag runner', kind: 'rug', line: 'In front of the stove.', flat: true }
	],
	[
		-2.29,
		1.2,
		null,
		{
			name: 'Cookstove',
			kind: 'stove · blocking',
			line: 'Black iron and nickel; a copper kettle and a pot of glühwein.',
			state: (_n, animated) =>
				animated
					? 'The glühwein is steaming; the kettle puffs now and then.'
					: 'The pots are cold.',
			steam: true
		}
	],
	[
		-1.95,
		0.7,
		null,
		{ name: 'Painted dresser', kind: 'dresser · blocking', line: 'Falu red, plates on the rack.' }
	],
	[
		-2.35,
		2.0,
		null,
		{ name: 'Dry sink', kind: 'sink · blocking', line: 'A tin basin in a pine cabinet.' }
	],
	[
		-1.3,
		1.68,
		null,
		{ name: 'Harvest table', kind: 'table · blocking', line: 'A red check cloth.' }
	],
	[-1.52, 1.58, F + 0.385, { name: 'Candy cane jar', kind: 'jar · object', line: 'Half full.' }],
	[-1.48, 1.8, F + 0.385, { name: 'Mince pies', kind: 'plate · object', line: 'Still warm.' }],
	[
		-1.3,
		1.32,
		null,
		{ name: 'Kitchen chair', kind: 'chair · standable', line: 'A plain spindle-back chair.' }
	],
	[
		-1.3,
		2.06,
		null,
		{ name: 'Kitchen chair', kind: 'chair · standable', line: 'A plain spindle-back chair.' }
	],
	[
		-1.12,
		1.7,
		F + 0.385,
		{
			name: 'Gingerbread house',
			kind: 'cake · object',
			line: 'Caved in, as if something heavy landed on it.'
		}
	],
	[
		-0.85,
		2.18,
		null,
		{ name: 'Dropped biscuits', kind: 'plate · object', line: 'The plate broke in two.' }
	],
	[
		1.05,
		1.55,
		null,
		{ name: 'Crimson carpet', kind: 'rug', line: 'Under the Christmas table.', flat: true }
	],
	[
		1.05,
		1.55,
		null,
		{
			name: 'Christmas table',
			kind: 'table · blocking',
			line: 'Laid for five. One place untouched.'
		}
	],
	[
		1.95,
		0.7,
		null,
		{ name: 'Sideboard', kind: 'cabinet · blocking', line: 'Walnut, with the good silver.' }
	],
	[
		2.28,
		2.28,
		null,
		{ name: 'Poinsettia', kind: 'plant · blocking', line: 'Red bracts in a brass pot.' }
	],
	[
		-0.28,
		2.28,
		null,
		{ name: 'Poinsettia', kind: 'plant · blocking', line: 'Red bracts in a brass pot.' }
	],
	[
		1.3,
		1.66,
		F + 0.386,
		{
			name: 'Spilt wine',
			kind: 'stain · object',
			line: 'A glass knocked over on the white damask.'
		}
	],
	[
		1.42,
		2.2,
		null,
		{
			name: 'Chair, knocked down',
			kind: 'chair · story prop',
			line: 'On its side, pushed back from the table.'
		}
	]
];

const TABLES: Record<string, Entry[]> = {
	victorian: VICTORIAN,
	snow: SNOW,
	haunted: HAUNTED, // SPIKE-008
	ryokan: RYOKAN_NAMES, // SPIKE-010
	courthouse: COURT_NAMES, // SPIKE-009
	museum: MUSEUM_NAMES // SPIKE-011
};

/** The info for a piece standing at `pos` with bounds `box` in a theme, or a name from its size. */
export const itemInfo = (
	theme: string,
	pos: { x: number; y: number; z: number },
	box: Box3
): ItemInfo => {
	const flat = box.max.y - box.min.y < 0.03;
	const here = (TABLES[theme] ?? []).filter(
		([x, z, y]) =>
			Math.abs(pos.x - x) < 0.015 &&
			Math.abs(pos.z - z) < 0.015 &&
			Math.abs(pos.y - (y ?? F)) < 0.02
	);
	// two at one point (a rug under a table): the flat one is the rug
	const hit = here.length > 1 ? here.find(([, , , i]) => !!i.flat === flat) : here[0];
	if (hit) return hit[3];
	// the table's chairs, built in a loop: any chair-sized piece nobody named
	const h = box.max.y - F;
	return {
		name: flat
			? 'Something on the floor'
			: h > 0.6
				? 'A large piece'
				: h > 0.25
					? 'A piece of furniture'
					: 'A small thing',
		kind: 'unnamed (no name on the asset)',
		line: 'This piece has no name yet: the theme only places it.'
	};
};
