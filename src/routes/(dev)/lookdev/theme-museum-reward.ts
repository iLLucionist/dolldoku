/**
 * SPIKE-011 (throwaway): the Victorian museum's clue-found reward: a magnifying-glass glint (one big
 * lens star and fine dust settling in the light), the curator's brass hand-bell and a rubber
 * accession stamp, and the clue's buff catalogue tag tied on in the case's row of tags.
 */
import type { RewardSpec } from './search-reward.ts';

export const MUSEUM_REWARD: RewardSpec = {
	indicator: 'catalogue',
	burst: 'glint',
	voice: 'museum',
	colors: ['#fffaf0', '#f2dca0', '#d8b060', '#c9a04a'],
	glow: [255, 236, 190],
	words: {
		suspect: (n) => `${n}: catalogued`,
		all: 'Every exhibit is catalogued'
	}
};
