/**
 * gen — the level generator: layout, furnish, solution, clues, grade; generate(seed).
 * Public API: none yet (generate(seed, options) arrives in P4).
 * Depends on: case, themes, shared. Used by: worker.
 * Invariants: pure and deterministic from the seed, one rng fork per subsystem (ADR 0003); no Math.random, Date.now, Three.js, Svelte or DOM.
 */
export {};
