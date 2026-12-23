/**
 * SPIKE-006 (throwaway): the Christmas lodge's clue-found reward: sleigh bells, snowflakes and gold
 * stars from the paper, a celesta note climbing with the progress, and a bauble hung on the garland.
 */
import type { RewardSpec } from './search-reward.ts';

export const SNOW_REWARD: RewardSpec = {
	indicator: 'baubles',
	burst: 'snow',
	voice: 'sleigh',
	colors: ['#ffffff', '#dff2ff', '#ffd76a', '#ff8a7a'],
	glow: [255, 236, 200],
	words: { suspect: (n) => `${n}: all wrapped up`, all: 'Every clue is under the tree' }
};
