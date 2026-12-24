/**
 * SPIKE-012 (throwaway): the clue-variety cases. `?clues=variety` swaps the manor's seven papers for
 * seven different clue carriers, in the manor, the haunted house and the ryokan; `?clues=gallery`
 * lays every carrier out on a table. Each theme keeps SPIKE-004's case (the same suspect ids, the
 * same seven clue slots and the same intended solution) but in its own people and rooms, so the
 * journal, the toasts and the reward read in the theme's names.
 *
 * Intended solution in every theme (rooms by position): suspect `ashby` A1 (the back-left room),
 * the victim C2 (same room), `hartley` D3 (back-right room, beside its bed or bath), `bramble` B4
 * (front-left room), `pell` E5 (front-right room).
 */

/** Which clue look is on: SPIKE-004's papers, the varied carriers, or the gallery of carriers. */
export type ClueMode = 'paper' | 'variety' | 'gallery';

const params = typeof location === 'undefined' ? null : new URLSearchParams(location.search);
const askedMode = params?.get('clues');
const askedTheme = params?.get('theme') ?? 'victorian';

/** The themes with a varied case (the others keep the papers). */
export const VARIETY_THEMES = ['victorian', 'haunted', 'ryokan'] as const;
export type VarietyTheme = (typeof VARIETY_THEMES)[number];

/** The varied case's theme, or null when this theme has none (or the mode is off). */
export const varietyTheme: VarietyTheme | null =
	askedMode === 'variety' && (VARIETY_THEMES as readonly string[]).includes(askedTheme)
		? (askedTheme as VarietyTheme)
		: null;

/** The mode in use. */
export const CLUE_MODE: ClueMode =
	askedMode === 'gallery' ? 'gallery' : varietyTheme ? 'variety' : 'paper';

/** One slot's text in a theme: the pencil line (rules wording) and where it was found. */
export type SlotText = { text: string; where: string };

/** A theme's case: its people, rooms, the journal's title and opening note, and the seven clues. */
export type VarietyCase = {
	victim: string;
	people: Record<'ashby' | 'hartley' | 'bramble' | 'pell', string>;
	/** Room names on the notes page, in `HouseDressing` order (back-left, back-right, front-left, front-right). */
	rooms: [string, string, string, string];
	title: string;
	intro: string;
	clues: Record<'letter' | 'card' | 'diary' | 'photo' | 'linen' | 'paper' | 'telegram', SlotText>;
};

/** The three varied cases. */
export const CASES: Record<VarietyTheme, VarietyCase> = {
	victorian: {
		victim: 'Lady Wren',
		people: {
			ashby: 'Colonel Ashby',
			hartley: 'Miss Hartley',
			bramble: 'Mrs Bramble',
			pell: 'Mr Pell'
		},
		rooms: ['library', 'bedroom', 'kitchen', 'parlour'],
		title: 'The Wren affair',
		intro:
			'Woke to find the dolls moved in the night again. Lady Wren has been murdered, somewhere in the house. Four were up: the Colonel, Hartley, Mrs Bramble and Pell. Whatever they left behind is still in the house.',
		clues: {
			letter: {
				text: 'Mrs Bramble was in the kitchen.',
				where: 'a sealed letter, on the library floor'
			},
			card: {
				text: 'Colonel Ashby stood at the very top, in row 1.',
				where: 'his pocket watch, on top of the bookcase'
			},
			diary: {
				text: 'Colonel Ashby was in the library.',
				where: 'his cigar case, in the desk drawer'
			},
			photo: {
				text: 'Miss Hartley stood beside a bed.',
				where: 'her glove, dropped by the bed'
			},
			linen: {
				text: 'Miss Hartley was in the bedroom.',
				where: 'the hand mirror, on the dressing table'
			},
			paper: {
				text: 'Mr Pell was the only one in the parlour.',
				where: 'his pipe, under the settee cushion'
			},
			telegram: {
				text: 'Mr Pell stood somewhere below Miss Hartley.',
				where: 'a torn photograph, in the parlour hearth'
			}
		}
	},
	haunted: {
		victim: 'Mrs Wren',
		people: {
			ashby: 'Mr Ashby',
			hartley: 'Miss Hartley',
			bramble: 'Madame Bramble',
			pell: 'Professor Pell'
		},
		rooms: ['séance room', 'nursery', 'bedchamber', 'dining hall'],
		title: 'The Widow Wren',
		intro:
			'The house was quiet until midnight. Mrs Wren, the widow, did not see the morning. Four were in the house with her: the gravedigger, the governess, the medium and the ghost hunter. The spirits, it seems, left word.',
		clues: {
			letter: {
				text: 'Madame Bramble was in the bedchamber.',
				where: 'two spirit slates, on the séance room floor'
			},
			card: {
				text: 'Mr Ashby stood at the very top, in row 1.',
				where: 'the planchette, on the spirit board'
			},
			diary: {
				text: 'Mr Ashby was in the séance room.',
				where: 'muddy hobnail prints, on the séance room boards'
			},
			photo: {
				text: 'Miss Hartley stood beside a bed.',
				where: 'a music box, on the floor beside the cot'
			},
			linen: {
				text: 'Miss Hartley was in the nursery.',
				where: 'the sampler, on the nursery wall'
			},
			paper: {
				text: 'Professor Pell was the only one in the dining hall.',
				where: 'a glass plate, under the bell jar'
			},
			telegram: {
				text: 'Professor Pell stood somewhere below Miss Hartley.',
				where: 'a mossy headstone, out in the graveyard'
			}
		}
	},
	ryokan: {
		victim: 'Madam Wakana',
		people: {
			ashby: 'Mr Ashida',
			hartley: 'Miss Hana',
			bramble: 'Mrs Mori',
			pell: 'Mr Seki'
		},
		rooms: ['guest room', 'onsen', 'dining room', 'engawa'],
		title: 'The okami of the inn',
		intro:
			'The maples dropped their leaves all night. Madam Wakana, who keeps the inn, was found at dawn. Four were awake: the gardener, a guest, the cook and the clerk. The inn keeps its own records, if you look.',
		clues: {
			letter: {
				text: 'Mrs Mori was in the dining room.',
				where: 'a knotted letter, on the guest-room tatami'
			},
			card: {
				text: 'Mr Ashida stood at the very top, in row 1.',
				where: 'an ema plaque, hung by the tokonoma'
			},
			diary: {
				text: 'Mr Ashida was in the guest room.',
				where: 'a folding fan, under a zabuton'
			},
			photo: {
				text: 'Miss Hana stood beside a bath.',
				where: 'her hairpin, on the rim of the bath'
			},
			linen: {
				text: 'Miss Hana was in the onsen.',
				where: 'a steamed-up mirror, on the towel bench'
			},
			paper: {
				text: 'Mr Seki was the only one on the engawa.',
				where: 'the poem slip on the wind chime'
			},
			telegram: {
				text: 'Mr Seki stood somewhere below Miss Hana.',
				where: 'his seal, inside a stone lantern in the garden'
			}
		}
	}
};

/** The varied case in use, or null. */
export const VARIETY: VarietyCase | null = varietyTheme ? CASES[varietyTheme] : null;
