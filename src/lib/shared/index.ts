/**
 * shared — domain-free helpers: the seeded RNG and functional helpers (pipe, compose…).
 * Nothing here mentions a case, room or clue.
 * Public API: none yet (rngFromSeed, Rng and fp helpers arrive with PBI-016).
 * Depends on: nothing. Used by: every system.
 * Invariants: pure and deterministic; no Three.js, Svelte or DOM; the only place Math.random may appear is rng.ts (ADR 0003).
 */
export {};
