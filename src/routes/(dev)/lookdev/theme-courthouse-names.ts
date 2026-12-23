/**
 * SPIKE-009 (throwaway): the courthouse's furniture as one list: what each piece is, where it
 * stands, and what the first-person crosshair calls it. The theme places the pieces from this list
 * and `walk-names.ts` reads its names from it (`COURT_NAMES`), so the two never drift apart.
 */
import type { Object3D } from 'three';
import { F } from './house.ts';
import { chesterfield, glazedBookcase, oilLamp, pedestalDesk } from './victorian.ts';
import type { ItemInfo } from './walk-names.ts';
import {
	clerksTable,
	counselTable,
	decanterTable,
	deskChair,
	dock,
	hatStand,
	judgesBench,
	juryChair,
	juryTable,
	kneeholeDesk,
	pew,
	punkah,
	strongbox,
	wigStand,
	witnessBox
} from './theme-courthouse-kit.ts';
import { bars, bucket, cot, gaolersTable } from './theme-courthouse-out.ts';

const pi = Math.PI;
/** The desk top round the house (the world's pieces stand on it; matches the theme's TABLE). */
const DESK = -0.3;

/** A piece placed at (x, z), turned `r`, standing at `y` (default the floor). */
export type Placed = { o: Object3D; x: number; z: number; r?: number; y?: number };
/** A piece of the list: how to build it, where it stands and what it is. */
export type Place = Omit<Placed, 'o'> & { build: () => Object3D; info: ItemInfo };

const lit =
	(what: string): ItemInfo['state'] =>
	(night) =>
		night ? `Lit: ${what}` : 'Unlit by day; the windows are enough.';

const juror: ItemInfo = {
	name: "Juror's chair",
	kind: 'chair · standable',
	line: 'Oak, a straight back, a cracked leather seat.'
};
const cellBars: ItemInfo = {
	name: 'Cell bars',
	kind: 'bars · blocking',
	line: 'Iron bars, painted black over the rust.'
};

/** Every piece standing in the courthouse, by room. */
export const COURT_PLACES: Place[] = [
	// COURTROOM
	{
		build: judgesBench,
		x: -1.0,
		z: -2.2,
		info: {
			name: "The judge's bench",
			kind: 'bench · blocking',
			line: 'Raised above the court. The gavel lies on its block.',
			state: (_, animated) => (animated ? 'The gavel comes down now and then: order.' : 'Silent.')
		}
	},
	{
		build: () => punkah(1.2, 0.95, 1.4),
		x: -1.0,
		z: -2.5,
		info: {
			name: 'Punkah',
			kind: 'fan · hanging',
			line: 'A fringed cloth fan, pulled on a cord to stir the air over the judge.'
		}
	},
	{
		build: clerksTable,
		x: -1.0,
		z: -1.64,
		info: {
			name: "Clerk's table",
			kind: 'table · blocking',
			line: 'Green baize, the court ledger open, a quill in the well.'
		}
	},
	{
		build: witnessBox,
		x: -2.1,
		z: -1.7,
		r: pi / 2,
		info: {
			name: 'Witness box',
			kind: 'box · standable',
			line: 'A Bible on the ledge, its spine worn.'
		}
	},
	{
		build: counselTable,
		x: -1.45,
		z: -0.92,
		r: pi,
		info: {
			name: "Counsel's table",
			kind: 'table · blocking',
			line: 'Briefs in pink tape, law reports, a red wig bag.'
		}
	},
	{
		build: () => pew(0.82, 0.2),
		x: -1.45,
		z: -0.6,
		r: pi,
		info: {
			name: "Counsel's bench",
			kind: 'bench · standable',
			line: 'Polished by a century of gowns.'
		}
	},
	{
		build: () => dock(0.62, 0.44),
		x: -1.95,
		z: 0.14,
		r: pi,
		info: {
			name: 'The dock',
			kind: 'enclosure · standable',
			line: 'Iron spikes along the rail. Lady Wren stood here yesterday.'
		}
	},
	{
		build: () => pew(0.62, 0.3),
		x: -0.05,
		z: -0.15,
		r: pi,
		info: {
			name: 'Public bench',
			kind: 'bench · standable',
			line: 'For the press and the curious.'
		}
	},
	{
		build: pedestalDesk,
		x: 0.22,
		z: -0.95,
		r: -pi / 2,
		info: {
			name: "Usher's desk",
			kind: 'desk · blocking',
			line: 'The usher keeps the lists here, and a lamp for late sittings.',
			state: lit('a green glow on the lists.')
		}
	},
	// JUDGE'S CHAMBERS
	{
		build: kneeholeDesk,
		x: 1.55,
		z: -2.0,
		info: {
			name: "The judge's desk",
			kind: 'desk · blocking',
			line: 'Mahogany, a green leather top, his banker’s lamp.',
			state: lit('the banker’s lamp glows green.')
		}
	},
	{
		build: deskChair,
		x: 1.55,
		z: -2.36,
		info: {
			name: 'Desk chair',
			kind: 'chair · standable',
			line: 'Green leather, buttoned, on a swivel.'
		}
	},
	{
		build: () => glazedBookcase(0.8, 1.05, 0.28, 5),
		x: 0.66,
		z: -1.55,
		r: pi / 2,
		info: {
			name: 'Law books',
			kind: 'bookcase · blocking',
			line: 'Calf-bound law reports behind glass, one volume missing.'
		}
	},
	{
		build: wigStand,
		x: 2.28,
		z: -2.28,
		info: {
			name: 'Wig stand',
			kind: 'stand · blocking',
			line: 'His full-bottomed wig, and the scarlet robe on its hook.'
		}
	},
	{
		build: () => chesterfield(0.8, '#1f4a30', 0.44),
		x: 2.22,
		z: -0.85,
		r: -pi / 2,
		info: {
			name: 'Chesterfield',
			kind: 'sofa · standable',
			line: 'Bottle-green leather, buttoned deep.'
		}
	},
	{
		build: decanterTable,
		x: 1.9,
		z: -0.2,
		info: {
			name: 'Decanter table',
			kind: 'table · blocking',
			line: 'Port on a silver tray. One glass knocked over, a stain on the carpet.'
		}
	},
	{
		build: strongbox,
		x: 2.3,
		z: -1.65,
		r: -pi / 2,
		info: {
			name: 'Strongbox',
			kind: 'safe · blocking',
			line: 'Where the exhibits are locked away.'
		}
	},
	// HOLDING CELLS
	{
		build: () => bars(1.0, 0.9, 0.05, 0.24, 0),
		x: -2.0,
		z: 1.45,
		info: cellBars
	},
	{
		build: () => bars(1.0, 0.9, 0.05, 0.24, 1.15),
		x: -1.0,
		z: 1.45,
		info: {
			name: 'Cell door, open',
			kind: 'bars · story prop',
			line: 'The cell door stands open. Nobody signed it out.'
		}
	},
	{ build: () => bars(1.05, 0.9, 0, 0, 0), x: -1.5, z: 1.975, r: pi / 2, info: cellBars },
	{
		build: cot,
		x: -2.05,
		z: 2.3,
		info: { name: 'Iron cot', kind: 'bed · standable', line: 'A straw tick and a grey blanket.' }
	},
	{
		build: cot,
		x: -0.95,
		z: 2.3,
		info: { name: 'Iron cot', kind: 'bed · standable', line: 'The blanket folded. Slept in?' }
	},
	{
		build: bucket,
		x: -2.35,
		z: 1.68,
		info: { name: 'Bucket', kind: 'bucket · object', line: 'Best not.' }
	},
	{
		build: bucket,
		x: -0.66,
		z: 1.66,
		info: { name: 'Bucket', kind: 'bucket · object', line: 'Empty.' }
	},
	{
		build: gaolersTable,
		x: -1.6,
		z: 0.85,
		info: {
			name: "Gaoler's table",
			kind: 'table · blocking',
			line: 'His lantern, the cells register, a tin mug gone cold.',
			state: lit('the lantern is the only light down here.')
		}
	},
	// JURY ROOM
	{
		build: () => juryTable(2.0, 0.56),
		x: 1.0,
		z: 1.5,
		info: {
			name: 'Jury table',
			kind: 'table · blocking',
			line: 'Twelve places, eleven pencils, a carafe of water.'
		}
	},
	{
		build: () => oilLamp('#c8a040'),
		x: 0.42,
		z: 1.5,
		y: F + 0.33,
		info: {
			name: 'Oil lamp',
			kind: 'lamp · object',
			line: 'For deliberations that run late.',
			state: lit('the jury argues on.')
		}
	},
	{
		build: () => oilLamp('#c8a040'),
		x: 1.6,
		z: 1.5,
		y: F + 0.33,
		info: {
			name: 'Oil lamp',
			kind: 'lamp · object',
			line: 'For deliberations that run late.',
			state: lit('the jury argues on.')
		}
	},
	...[0.24, 0.62, 1.0, 1.38, 1.76].map((x): Place => ({
		build: juryChair,
		x,
		z: 1.06,
		info: juror
	})),
	...[0.24, 0.62, 1.38, 1.76].map((x): Place => ({
		build: juryChair,
		x,
		z: 1.94,
		r: pi,
		info: juror
	})),
	{ build: juryChair, x: -0.18, z: 1.5, r: pi / 2, info: juror },
	{ build: juryChair, x: 2.18, z: 1.5, r: -pi / 2, info: juror },
	{
		build: hatStand,
		x: 2.28,
		z: 0.74,
		info: {
			name: 'Hat stand',
			kind: 'stand · blocking',
			line: 'A top hat, a bowler, a black umbrella.'
		}
	}
];

/** The rugs, the knocked chair and the story spills (placed by the theme), named here too. */
const EXTRA: [number, number, number | null, ItemInfo][] = [
	[
		-0.6,
		-1.45,
		null,
		{
			name: 'Spilt ink',
			kind: 'stain · story prop',
			line: 'Ink across the boards. The clerk left in a hurry.',
			flat: true
		}
	],
	[
		1.82,
		-0.44,
		null,
		{
			name: 'Port stain',
			kind: 'stain · story prop',
			line: 'Port soaked into the carpet. Still wet.',
			flat: true
		}
	],
	// the judge's desk round the house (desk scale, standing on the desk top)
	[
		0,
		0,
		DESK,
		{
			name: 'Green leather blotter',
			kind: 'desk · world',
			line: 'The judge’s blotter, tooled in gilt.',
			flat: true
		}
	],
	[
		-4.05,
		-1.1,
		DESK,
		{
			name: 'The gavel',
			kind: 'desk · world',
			line: 'His Lordship’s gavel, bigger than the court.'
		}
	],
	[
		-4.7,
		-2.6,
		DESK,
		{ name: 'Sound block', kind: 'desk · world', line: 'Worn pale where the gavel lands.' }
	],
	[
		1.4,
		-4.35,
		DESK,
		{
			name: 'Inkwell and quill',
			kind: 'desk · world',
			line: 'Cut glass, a goose quill, the lid flipped open.'
		}
	],
	[
		-1.5,
		-4.75,
		DESK,
		{ name: 'Briefs', kind: 'desk · world', line: 'A stack of briefs in pink tape.' }
	],
	...(
		[
			[3.95, -2.05],
			[4.45, -1.45],
			[4.15, -3.05]
		] as [number, number][]
	).map(([x, z]): [number, number, number | null, ItemInfo] => [
		x,
		z,
		DESK,
		{ name: 'Wax seal', kind: 'desk · world', line: 'Red wax on a pink ribbon.' }
	]),
	[
		4.75,
		-2.55,
		DESK,
		{ name: 'Desk seal', kind: 'desk · world', line: 'Brass, an ebony handle; the court’s seal.' }
	],
	[
		-4.35,
		-4.35,
		DESK,
		{
			name: "Banker's lamp",
			kind: 'desk · world',
			line: 'Green glass. It lights the whole court at night.'
		}
	],
	[4.3, 1.4, DESK, { name: 'Pince-nez', kind: 'desk · world', line: 'His Lordship’s spare pair.' }],
	[
		1.55,
		-1.2,
		null,
		{ name: 'Turkey carpet', kind: 'rug', line: 'Port soaked into one corner.', flat: true }
	],
	[
		1.0,
		1.5,
		null,
		{ name: 'Claret carpet', kind: 'rug', line: 'Worn under the jurors’ feet.', flat: true }
	],
	[
		0.95,
		2.28,
		null,
		{
			name: "Juror's chair, knocked over",
			kind: 'chair · story prop',
			line: 'Pushed back so hard it went over. Somebody left in a hurry.'
		}
	]
];

/** The first-person names table for `walk-names.ts`: [x, z, y, info] per piece. */
export const COURT_NAMES: [number, number, number | null, ItemInfo][] = [
	...COURT_PLACES.map((p): [number, number, number | null, ItemInfo] => [
		p.x,
		p.z,
		p.y ?? null,
		p.info
	]),
	...EXTRA
];
