/** Checks that the (dev) route group loads in dev mode and returns 404 in any other build. */
import { isHttpError } from '@sveltejs/kit';
import { afterEach, describe, expect, it, vi } from 'vitest';

const env = vi.hoisted(() => ({ dev: true }));
vi.mock('$app/env', () => env);

/** Runs the (dev) layout's load with `dev` set as given and returns what it threw, if anything. */
const runLoad = async (dev: boolean): Promise<unknown> => {
	env.dev = dev;
	const { load } = await import('./+layout.ts');
	try {
		load();
		return undefined;
	} catch (e) {
		return e;
	}
};

describe('(dev) layout guard', () => {
	afterEach(() => vi.resetModules());

	it('lets dev routes load in dev mode', async () => {
		expect(await runLoad(true)).toBeUndefined();
	});

	it('returns 404 outside dev mode', async () => {
		const thrown = await runLoad(false);
		expect(isHttpError(thrown, 404)).toBe(true);
	});
});
