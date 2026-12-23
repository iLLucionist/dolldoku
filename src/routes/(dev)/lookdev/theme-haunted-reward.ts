/**
 * SPIKE-008 (throwaway): the haunted house's clue-found reward: pale green wisps curl up out of the
 * paper like ectoplasm, a glass-harp note (a wet finger on a wine glass) climbs with the progress, and
 * a black candle on the mantel strip lights for the clue; the spirits speak of a suspect's last clue.
 */
import type { RewardSpec } from './search-reward.ts';

export const HAUNTED_REWARD: RewardSpec = {
	indicator: 'candles',
	burst: 'wisps',
	voice: 'glassharp',
	colors: ['#e6fff2', '#9fffd0', '#5fe0a8', '#c8b8ff'],
	glow: [150, 255, 200],
	words: {
		suspect: (n) => `The spirits speak of ${n}`,
		all: 'The spirits have told you everything'
	}
};
