/**
 * SPIKE-009 (throwaway): the courthouse's clue-found reward: the gavel strikes (a wooden knock and
 * its ring in a high room, the note climbing with the progress), gilt and red-wax sparkles off the
 * paper, and the clue's evidence tag on its string fills and takes a red EXHIBIT stamp.
 */
import type { RewardSpec } from './search-reward.ts';

export const COURT_REWARD: RewardSpec = {
	indicator: 'tags',
	burst: 'sparkle',
	voice: 'gavel',
	colors: ['#fff1c4', '#e8c260', '#c81e24', '#ffffff'],
	glow: [255, 220, 160],
	words: {
		suspect: (n) => `Evidence entered against ${n}`,
		all: 'The case for the Crown is complete'
	}
};
