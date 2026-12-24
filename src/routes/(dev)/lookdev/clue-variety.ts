/**
 * SPIKE-012 (throwaway): the varied clues in the house (`?clues=variety`). Each theme's seven carriers
 * (`clue-carriers.ts`) are placed explicitly, one placement per clue: on the floor, on a table, up on
 * a bookcase, on a wall, inside a drawer, under a cushion or a bell jar, inside a stone lantern, out
 * on the world table. A placement either names its spot and lets a ray find the surface beneath
 * (from a set height, so a ray never lands on the wrong piece), or gives the height outright (a wall,
 * a drawer). Hidden ones sit under a cover the player lifts first, in the house (`Cover`). The opener
 * lies in a pool of light tinted for the theme (sun, moon, lantern).
 */
import { CanvasTexture, Group, type Object3D, SRGBColorSpace } from 'three';
import { CARRIERS, type Carrier } from './clue-carriers.ts';
import type { VarietyTheme } from './clue-case.ts';
import { CLUES } from './search-case.ts';
import { F } from './house.ts';
import { block, fabric, glass, group, lathe, mesh, painted, puffy, rod } from './kit.ts';
import {
	type Cover,
	deskDrawer,
	journalBook,
	place,
	type SearchHouse,
	sunbeam,
	type Thing,
	topOf
} from './search-props.ts';

/** The clue slots, in `CARRIERS` order. */
const SLOTS = ['letter', 'card', 'diary', 'photo', 'linen', 'paper', 'telegram'] as const;

/**
 * Where one carrier goes: a spot (x, z) and turn, the surface found by a ray from `from` (default
 * just above the floor), or `y` given outright; `cover` names the cover it hides under.
 */
type Spot = {
	x: number;
	z: number;
	rot: number;
	from?: number;
	y?: number;
	cover?: string;
	scale?: number;
};

/** A cover: its model at a spot, its pose for k (0 shut, 1 open), the verb on its hover label. */
type CoverSpec = {
	id: string;
	name: string;
	verb: string;
	at: Spot;
	build: () => { object: Group; apply: (k: number) => void; inside?: Object3D };
};

/** A theme's layout: a spot per slot, its covers, and the opener's light. */
type Layout = { spots: Spot[]; covers: CoverSpec[]; light: [number, number, number] };

/** A cushion that lifts and slides back off what it hides. */
const cushion = (w: number, d: number, color: string) => () => {
	const c = mesh(puffy(w, 0.05, d, 0.02, 0.4), fabric(color), [0, 0.025, 0]);
	const object = group([c]);
	return {
		object,
		apply: (k: number) => {
			c.position.set(k * w * 0.55, 0.025 + Math.sin(k * Math.PI) * 0.08 + k * 0.02, 0);
			c.rotation.z = -k * 0.5;
		}
	};
};

/** A glass bell jar on a turned wooden base; it lifts straight up. */
const bellJar = () => {
	const base = mesh(rod(0.12, 0.015, 24), painted('#2a1c14', undefined, 0.4));
	const dome = mesh(
		lathe(
			'bell-jar',
			[
				[0, 0.24],
				[0.03, 0.235],
				[0.08, 0.2],
				[0.105, 0.13],
				[0.11, 0.015],
				[0.105, 0.015],
				[0.1, 0.13],
				[0.075, 0.195],
				[0, 0.228]
			],
			24
		),
		glass('#c8dcd8'),
		[0, 0.015, 0]
	);
	const knob = mesh(rod(0.012, 0.02, 10), glass('#c8dcd8'), [0, 0.255, 0]);
	const lid = group([dome, knob]);
	return {
		object: group([base, lid]),
		apply: (k: number) => {
			lid.position.set(k * 0.06, k * 0.28, 0);
			lid.rotation.z = -k * 0.35;
		},
		inside: base
	};
};

/** A small stone lantern; its cap lifts off its firebox. */
const stoneLantern = () => {
	const stone = painted('#8a8478', undefined, 0.95);
	const dark = painted('#2a2620', undefined, 0.9);
	const cap = group([
		mesh(
			lathe(
				'lantern-cap',
				[
					[0, 0.09],
					[0.03, 0.08],
					[0.15, 0.02],
					[0.15, 0],
					[0, 0]
				],
				6
			),
			stone
		),
		mesh(rod(0.02, 0.04, 8), stone, [0, 0.09, 0])
	]);
	cap.position.y = 0.36;
	const object = group([
		block([0.2, 0.05, 0.2], stone, [0, 0, 0], 0.01),
		mesh(rod(0.035, 0.16, 8), stone, [0, 0.05, 0]),
		block([0.18, 0.03, 0.18], stone, [0, 0.21, 0], 0.008),
		// the firebox: four corner posts round a dark hollow, so what is inside shows when the cap is off
		block([0.12, 0.004, 0.12], dark, [0, 0.24, 0], 0.001),
		...(
			[
				[-1, -1],
				[1, -1],
				[-1, 1],
				[1, 1]
			] as [number, number][]
		).map(([sx, sz]) => block([0.03, 0.12, 0.03], stone, [sx * 0.065, 0.24, sz * 0.065], 0.006)),
		cap
	]);
	return {
		object,
		apply: (k: number) => {
			cap.position.set(k * 0.12, 0.36 + Math.sin(k * Math.PI) * 0.1 + k * 0.02, 0);
			cap.rotation.z = -k * 0.9;
		}
	};
};

/** Each theme's layout. Coordinates are the house's (rooms fixed by `HouseDressing`). */
const LAYOUTS: Record<VarietyTheme, Layout> = {
	victorian: {
		light: [255, 200, 130],
		spots: [
			{ x: -0.55, z: -0.15, rot: 0.4, from: 0.3 },
			{ x: -0.95, z: -2.32, rot: 0.3, from: 2 },
			{ x: 0.02, z: -0.17, rot: 0.3, y: 0.01, cover: 'drawer' },
			{ x: 1.6, z: -1.35, rot: 0.8, from: 0.3, scale: 1.4 },
			{ x: 2.3, z: -1.0, rot: -1.2, from: 1.2 },
			{ x: 0.62, z: 1.0, rot: 0.2, from: 1.0, cover: 'cushion', scale: 1.5 },
			{ x: 1.9, z: 0.9, rot: 0.1, from: 0.3 }
		],
		covers: [
			{
				id: 'cushion',
				name: 'A settee cushion',
				verb: 'click to lift it',
				at: { x: 0.62, z: 1.0, rot: 0.05, from: 1.0 },
				build: cushion(0.3, 0.28, '#1f4a36')
			}
		]
	},
	haunted: {
		light: [150, 180, 255],
		spots: [
			{ x: -0.5, z: 0.0, rot: 0.3, from: 0.3 },
			{ x: -1.36, z: -0.98, rot: 2.9, y: F + 0.333 },
			{ x: -0.62, z: -1.62, rot: 0.6, from: 0.3 },
			{ x: 1.62, z: -1.92, rot: -0.5, from: 0.3 },
			{ x: 1.0, z: -2.44, rot: 0, y: F + 0.52 },
			{ x: 1.68, z: 1.45, rot: 0.2, from: 1.2, cover: 'jar' },
			{ x: 3.15, z: 1.2, rot: -0.5, from: 0.6 }
		],
		covers: [
			{
				id: 'jar',
				name: 'A bell jar',
				verb: 'click to lift it',
				at: { x: 1.68, z: 1.45, rot: 0.2, from: 1.2 },
				build: bellJar
			}
		]
	},
	ryokan: {
		light: [255, 176, 96],
		spots: [
			{ x: -0.55, z: -0.15, rot: 0.3, from: 0.3 },
			{ x: -0.92, z: -2.44, rot: 0, y: F + 0.5 },
			{ x: -0.7, z: -0.4, rot: 0.6, from: 0.3, cover: 'zabuton' },
			{ x: 1.38, z: -1.62, rot: 0.4, from: 0.6 },
			{ x: 0.66, z: -1.1, rot: 0.3, from: 0.6 },
			{ x: 0.95, z: 0.85, rot: 0.4, from: 0.3 },
			{ x: 3.5, z: 2.05, rot: 0.3, y: 0, cover: 'lantern', scale: 0.8 }
		],
		covers: [
			{
				id: 'zabuton',
				name: 'A zabuton',
				verb: 'click to lift it',
				at: { x: -0.7, z: -0.4, rot: 0.15, from: 0.3 },
				build: cushion(0.24, 0.26, '#7a2a2a')
			},
			{
				id: 'lantern',
				name: 'A stone lantern',
				verb: 'click to lift its cap',
				at: { x: 3.5, z: 2.05, rot: 0.3, y: -0.3, scale: 1.5 },
				build: stoneLantern
			}
		]
	}
};

/**
 * Builds the varied clues for `theme`, placed on the furniture (`items`), and the journal showing
 * `spread`; returns the search's house (things, covers, how each carrier settles once found).
 */
export const buildVariety = (
	theme: VarietyTheme,
	items: Object3D[],
	spread: HTMLCanvasElement
): SearchHouse => {
	for (const i of items) i.parent?.updateMatrixWorld(true);
	const layout = LAYOUTS[theme];
	const carriers = CARRIERS[theme];
	const root = new Group();
	root.name = 'search';
	const things: Thing[] = [];
	const covers: Cover[] = [];
	const settle = new Map<string, () => void>();
	/** Where each cover's hidden things go: a group that moves with it, or its spot. */
	const inside = new Map<string, Object3D>();

	// the manor's desk drawer is a cover: its tray slides out (SPIKE-004's drawer, now searchable)
	if (theme === 'victorian') {
		const desk = deskDrawer();
		desk.group.position.set(0.22, F, -0.95);
		desk.group.rotation.y = -Math.PI / 2;
		root.add(desk.group);
		const c: Cover = {
			id: 'drawer',
			open: 0,
			goal: 0,
			start: 0,
			apply: (k) => void (desk.tray.position.z = 0.22 + k * 0.3)
		};
		covers.push(c);
		inside.set('drawer', desk.tray);
		things.push({
			id: 'cover:drawer',
			kind: 'cover',
			name: 'The desk',
			line: '',
			verb: 'click to open the drawer',
			object: desk.group,
			anchor: topOf(desk.group)
		});
	}
	for (const spec of layout.covers) {
		const b = spec.build();
		const o =
			spec.at.y === undefined
				? place(b.object, items, spec.at.x, spec.at.z, spec.at.rot, spec.at.from ?? 2)
				: b.object;
		if (spec.at.y !== undefined) {
			o.position.set(spec.at.x, spec.at.y, spec.at.z);
			o.rotation.y = spec.at.rot;
		}
		if (spec.at.scale) o.scale.setScalar(spec.at.scale);
		root.add(o);
		const c: Cover = { id: spec.id, open: 0, goal: 0, start: 0, apply: b.apply };
		covers.push(c);
		things.push({
			id: `cover:${spec.id}`,
			kind: 'cover',
			name: spec.name,
			line: '',
			verb: spec.verb,
			object: o,
			anchor: topOf(o)
		});
		if (b.inside) inside.set(spec.id, b.inside);
	}

	carriers.forEach((carrier: Carrier, i) => {
		const slot = SLOTS[i];
		const spot = layout.spots[i];
		const built = carrier.build();
		// the clue is read where its carrier says (its face, its back, or once the interaction is done)
		const clue = CLUES.find((c) => c.prop === slot);
		if (clue) clue.side = carrier.side;
		const o = built.world;
		if (spot.scale) o.scale.setScalar(spot.scale);
		const host = spot.cover ? inside.get(spot.cover) : undefined;
		if (host && spot.cover === 'drawer') {
			// inside the drawer: in the tray's own frame
			o.position.set(spot.x, spot.y ?? 0, spot.z);
			o.rotation.y = spot.rot;
			host.add(o);
		} else if (spot.y !== undefined) {
			o.position.set(spot.x, spot.y, spot.z);
			o.rotation.y = spot.rot;
			// in a lantern: on its firebox floor
			if (spot.cover === 'lantern') {
				const lantern = things.find((t) => t.id === 'cover:lantern')!.object;
				o.position.y = lantern.position.y + 0.245 * lantern.scale.y;
			}
			root.add(o);
		} else {
			place(o, items, spot.x, spot.z, spot.rot, spot.from ?? 2);
			// under a cushion or a jar: the cover sits on top of it, so it is lifted to stand on the jar's base
			if (spot.cover === 'jar') o.position.y += 0.016;
			root.add(o);
		}
		if (built.settle) settle.set(slot, built.settle);
		const cover = spot.cover ? covers.find((c) => c.id === spot.cover) : undefined;
		things.push({
			id: slot,
			kind: 'clue',
			name: carrier.name,
			line: carrier.line,
			object: o,
			anchor: topOf(o),
			inspect: built.inspect,
			verb: carrier.side === 'act' ? 'click to pick it up' : undefined,
			...(cover ? { when: () => cover.open > 0.9, cover: `cover:${cover.id}` } : {})
		});
	});

	// the cushion and jar sit on what they hide: raise them by its height
	for (const spec of layout.covers) {
		const hidden = layout.spots.findIndex((s) => s.cover === spec.id && s.y === undefined);
		if (hidden < 0) continue;
		const t = things.find((x) => x.id === SLOTS[hidden])!;
		const c = things.find((x) => x.id === `cover:${spec.id}`)!;
		if (spec.id !== 'jar') c.object.position.y = t.anchor.y - 0.004;
		c.anchor = topOf(c.object);
	}

	// the opener's pool of light (sun, moon or lantern), under the first clue
	const beam = sunbeam(layout.light);
	beam.position.copy(things.find((t) => t.id === 'letter')!.object.position);
	beam.scale.setScalar(0.7);
	root.add(beam);

	// the journal, open on the table beside the house (as SPIKE-004's)
	const journalTexture = new CanvasTexture(spread);
	journalTexture.colorSpace = SRGBColorSpace;
	journalTexture.anisotropy = 8;
	const { book, maps } = journalBook(journalTexture);
	book.position.set(-3.75, -0.3, 1.6);
	book.rotation.y = 0.55;
	root.add(book);
	things.push({
		id: 'journal',
		kind: 'journal',
		name: 'Your journal',
		line: 'Where you write down what you find.',
		object: book,
		anchor: topOf(book)
	});
	// (the letter is the first thing: the beacon and the idle nudge look for it there)
	things.sort((a, b) => (a.id === 'letter' ? -1 : b.id === 'letter' ? 1 : 0));
	return {
		root,
		things,
		covers,
		settle,
		drawer: { tray: new Group(), open: 0 },
		journalMaps: maps,
		beam
	};
};
