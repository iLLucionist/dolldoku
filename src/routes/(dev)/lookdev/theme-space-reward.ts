/**
 * SPIKE-006 (throwaway): the Aether station's clue-found reward: a relay closes, scan rings and blue
 * sparks run out from the paper, an FM chime climbs with the progress, and a lamp lights on the
 * station console's brass lamp row.
 */
import type { RewardSpec } from './search-reward.ts';

export const SPACE_REWARD: RewardSpec = {
	indicator: 'lamps',
	burst: 'rings',
	voice: 'aether',
	colors: ['#bff4ff', '#6fd8ff', '#ffc46b', '#ffffff'],
	glow: [120, 210, 255],
	words: { suspect: (n) => `${n} · file complete`, all: 'All circuits closed · case file complete' }
};
