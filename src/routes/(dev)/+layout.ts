/**
 * Dev-only route group (/lookdev, /lab). A route group alone doesn't keep pages out of the build,
 * so this layout returns 404 outside dev mode (ADR 0005).
 */
import { dev } from '$app/env';
import { error } from '@sveltejs/kit';

/** Lets dev routes load in `yarn dev`; throws a 404 in any other build. */
export const load = (): void => {
	if (!dev) error(404, 'Not found');
};
