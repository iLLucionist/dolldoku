/**
 * SPIKE-006 (throwaway): the Victorian manor's clue-found reward: gilt sparkles and a warm bloom on the
 * paper, a music-box note climbing with the progress, the polaroid pressed into the journal's margin
 * under a red wax seal.
 */
import type { RewardSpec } from './search-reward.ts';

export const VICTORIAN_REWARD: RewardSpec = {
	indicator: 'seals',
	burst: 'sparkle',
	voice: 'musicbox',
	colors: ['#fff1c4', '#f3c766', '#e2a54a', '#ffffff'],
	glow: [255, 214, 140],
	words: { suspect: (n) => `${n}: every clue found`, all: 'Every clue is in your journal' }
};
