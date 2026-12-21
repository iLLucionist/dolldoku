/**
 * worker — the back-end: runs gen off the main thread (protocol.ts, worker.ts, client.ts).
 * Public API: none yet (generateCase(seed): Promise<CaseDef> arrives in P4).
 * Depends on: gen, case (types), shared. Used by: state.
 * Invariants: messages are typed and serializable; the worker holds no game state.
 */
export {};
