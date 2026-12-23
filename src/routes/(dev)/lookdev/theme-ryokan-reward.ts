/**
 * SPIKE-010 (throwaway): the ryokan's clue-found reward: a koto string is plucked (the note climbs
 * the in scale with the progress) and a temple bell answers the case's last clue; red maple leaves
 * scatter from the paper and drift down; the clue is stamped into a strip of washi with a red hanko
 * seal.
 */
import type { RewardSpec } from './search-reward.ts';

export const RYOKAN_REWARD: RewardSpec = {
	indicator: 'hanko',
	burst: 'leaves',
	voice: 'koto',
	colors: ['#d8401c', '#b3241a', '#e8862a', '#f2c04a'],
	glow: [255, 214, 170],
	words: { suspect: (n) => `${n} · sealed`, all: 'Every clue bears the seal' }
};
