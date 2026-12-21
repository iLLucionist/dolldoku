/** Checks src/lib against docs/architecture.md: one folder per system, each with a docstring-only seam. */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as assets from '#lib/assets/index.ts';
import * as caseSeam from '#lib/case/index.ts';
import * as gen from '#lib/gen/index.ts';
import * as hud from '#lib/hud/index.ts';
import * as scene from '#lib/scene/index.ts';
import * as shared from '#lib/shared/index.ts';
import * as state from '#lib/state/index.ts';
import * as themes from '#lib/themes/index.ts';
import * as worker from '#lib/worker/index.ts';

const root = join(import.meta.dirname, '..');
const lib = join(root, 'src', 'lib');

/** System names from the first column of the Systems table in architecture.md, in table order. */
const documentedSystems = (): string[] => {
	const md = readFileSync(join(root, 'docs', 'architecture.md'), 'utf8');
	const table = md.split('## Systems')[1].split(/\n\n/)[1];
	return [...table.matchAll(/^\| `([a-z]+)` \|/gm)].map((m) => m[1]);
};

const seams: Record<string, object> = {
	shared,
	case: caseSeam,
	themes,
	gen,
	worker,
	assets,
	state,
	scene,
	hud
};

describe('system folders', () => {
	const systems = documentedSystems();

	it('match the Systems table in architecture.md', () => {
		const folders = readdirSync(lib, { withFileTypes: true })
			.filter((d) => d.isDirectory())
			.map((d) => d.name);
		expect(systems).toHaveLength(9);
		expect(folders.sort()).toEqual([...systems].sort());
	});

	it.each(documentedSystems())('%s/index.ts has a system docstring', (system) => {
		const src = readFileSync(join(lib, system, 'index.ts'), 'utf8');
		expect(src.startsWith(`/**\n * ${system} — `)).toBe(true);
		for (const part of ['Public API:', 'Depends on:', 'Used by:', 'Invariants:'])
			expect(src).toContain(part);
	});

	it.each(documentedSystems())('#lib/%s/index.ts resolves and exports nothing yet', (system) => {
		expect(Object.keys(seams[system] ?? { missing: true })).toEqual([]);
	});
});
