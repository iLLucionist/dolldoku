/** SPIKE-002 (throwaway): startup timing. `step` measures a block; the console gets a table once the first frame is drawn. */
const marks: [string, number][] = [];

/** Runs `fn`, records how long it took under `name`, returns its result. */
export const step = <T>(name: string, fn: () => T): T => {
	const t0 = performance.now();
	const out = fn();
	marks.push([name, performance.now() - t0]);
	return out;
};

/** Records a duration measured elsewhere. */
export const record = (name: string, ms: number): void => {
	marks.push([name, ms]);
};

/** Prints the startup breakdown (once), with time since navigation start. */
export const report = (label: string): void => {
	marks.push([label, performance.now()]);
	console.table(Object.fromEntries(marks.map(([n, ms]) => [n, Math.round(ms)])));
	(window as unknown as { __startup: [string, number][] }).__startup = marks;
};
