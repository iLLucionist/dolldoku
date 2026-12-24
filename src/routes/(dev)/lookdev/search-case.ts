/**
 * SPIKE-004 (throwaway): a small fake case for the search vibe check, in the Victorian manor. Five
 * people on the 5 × 5 board: Lady Wren is the victim, four suspects. Seven clues in the wording of
 * docs/rules.md, each hidden where it belongs (the clue about the clock is at the clock). Plausible,
 * not checked for a unique solution: the lookdev furniture isn't laid out on cells.
 *
 * Intended solution: Colonel Ashby A1 (library), Lady Wren C2 (library, by the desk: the victim),
 * Miss Hartley D3 (bedroom, beside the bed), Mrs Bramble B4 (kitchen), Mr Pell E5 (parlour). The
 * murderer is the only suspect in the victim's room: Colonel Ashby.
 *
 * SPIKE-012: with `?clues=variety` in the manor, haunted house or ryokan, the same seven slots take
 * that theme's people, rooms and clue texts (`clue-case.ts`); the journal reads them from here.
 */
import { VARIETY } from './clue-case.ts';

/** A suspect in this case (ids match the lookdev roster). */
export type CaseSuspect = { id: string; name: string };

/**
 * Where a clue is read: on the prop's face, on its back (turn it over), or (SPIKE-012) once its
 * interaction is done (opened, wiped, held to the light, put together).
 */
export type ClueSide = 'front' | 'back' | 'act';

/** One clue: what the prop says in the world, and what the owner writes in the journal. */
export type Clue = {
	id: string;
	suspect: string;
	/** The clue in the rules' wording, as the owner pencils it into the journal. */
	text: string;
	/** Where it was found, in the journal's margin. */
	where: string;
	/** Which prop carries it. */
	prop: string;
	side: ClueSide;
};

export const VICTIM = { id: 'wren', name: VARIETY?.victim ?? 'Lady Wren' };

export const SUSPECTS: CaseSuspect[] = [
	{ id: 'ashby', name: 'Colonel Ashby' },
	{ id: 'hartley', name: 'Miss Hartley' },
	{ id: 'bramble', name: 'Mrs Bramble' },
	{ id: 'pell', name: 'Mr Pell' }
].map((s) => ({ ...s, name: VARIETY?.people[s.id as keyof typeof VARIETY.people] ?? s.name }));

/** SPIKE-012: the journal's title, opening note and room names (the manor's, or the varied case's). */
export const JOURNAL = {
	title: VARIETY?.title ?? 'The Wren affair',
	intro:
		VARIETY?.intro ??
		'Woke to find the dolls moved in the night again. Lady Wren has been murdered, somewhere in the house. Four were up: the Colonel, Hartley, Mrs Bramble and Pell. Whatever they left behind is still in the house.',
	rooms: VARIETY?.rooms ?? ['library', 'bedroom', 'kitchen', 'parlour']
};

const PAPERS: Clue[] = [
	{
		id: 'letter',
		suspect: 'bramble',
		text: 'Mrs Bramble was in the kitchen.',
		where: 'the morning letter, on the library floor',
		prop: 'letter',
		side: 'front'
	},
	{
		id: 'card',
		suspect: 'ashby',
		text: 'Colonel Ashby stood at the very top, in row 1.',
		where: 'a calling card on the library carpet (on the back)',
		prop: 'card',
		side: 'back'
	},
	{
		id: 'diary',
		suspect: 'ashby',
		text: 'Colonel Ashby was in the library.',
		where: "Lady Wren's diary, on the desk",
		prop: 'diary',
		side: 'front'
	},
	{
		id: 'photo',
		suspect: 'hartley',
		text: 'Miss Hartley stood beside a bed.',
		where: 'a photograph on the bedroom floor (on the back)',
		prop: 'photo',
		side: 'back'
	},
	{
		id: 'linen',
		suspect: 'hartley',
		text: 'Miss Hartley was in the bedroom.',
		where: 'the linen list, at the foot of the bed',
		prop: 'linen',
		side: 'front'
	},
	{
		id: 'paper',
		suspect: 'pell',
		text: 'Mr Pell was the only one in the parlour.',
		where: 'the evening paper, on the settee',
		prop: 'paper',
		side: 'front'
	},
	{
		id: 'telegram',
		suspect: 'pell',
		text: 'Mr Pell stood somewhere below Miss Hartley.',
		where: 'a telegram, by the parlour side table',
		prop: 'telegram',
		side: 'front'
	}
];

/**
 * The case's clues: the papers, or (SPIKE-012) the same slots in the varied case's words, each read
 * once its carrier's interaction is done (the carrier says which: `act`, or its face).
 */
const varied = VARIETY;
export const CLUES: Clue[] = varied
	? PAPERS.map((c) => ({ ...c, ...varied.clues[c.id as keyof typeof varied.clues] }))
	: PAPERS;

/** How many clues each suspect has in total. */
export const cluesOf = (suspect: string): Clue[] => CLUES.filter((c) => c.suspect === suspect);
