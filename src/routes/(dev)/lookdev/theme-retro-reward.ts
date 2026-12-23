/**
 * SPIKE-006 (throwaway): the 1980s mainframe office's clue-found reward: the line printer chatters,
 * green phosphor cells and characters scatter, a terminal beep climbs with the progress, and the
 * clue's hole is punched in the case's punch card.
 */
import type { RewardSpec } from './search-reward.ts';

export const RETRO_REWARD: RewardSpec = {
	indicator: 'punchcard',
	burst: 'pixels',
	voice: 'mainframe',
	colors: ['#9dff9a', '#3cf06a', '#d8ffcf', '#ffb648'],
	glow: [90, 255, 130],
	words: { suspect: (n) => `${n.toUpperCase()} .. OK`, all: 'JOB COMPLETE .. ALL CLUES ON FILE' }
};
