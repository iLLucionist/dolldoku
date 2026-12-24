/**
 * SPIKE-004 (throwaway): the searchable things in the Victorian manor, built in the spike's procedural
 * style: paper props that obviously carry writing (letter and envelope, calling card, diary, cabinet
 * photograph, linen list, evening paper, telegram; a magazine and a recipe card as flavour), the desk's
 * centre drawer that slides open, the morning letter on the table in a shaft of morning light,
 * and the owner's journal on the table beside the house. Each interactive thing says what it is, where
 * its top is (for the hover cue and the snapshot) and how it is held up in the inspect view.
 */
import {
	AdditiveBlending,
	BoxGeometry,
	CanvasTexture,
	CircleGeometry,
	Group,
	type Material,
	Mesh,
	MeshBasicMaterial,
	MeshStandardMaterial,
	type Object3D,
	Raycaster,
	SRGBColorSpace,
	type Texture,
	Vector3
} from 'three';
import { knob } from './furniture.ts';
import { F } from './house.ts';
import { block, fabric, group, leather, wood } from './kit.ts';
import {
	cardFaces,
	diaryCover,
	diaryPage,
	envelopeFaces,
	type Faces,
	letterFaces,
	linenFaces,
	paperFaces,
	photoFaces,
	telegramFaces
} from './search-paper.ts';
import { WOOD } from './victorian.ts';
import type { InspectSpec } from './search-inspect.ts';

/**
 * What clicking a thing does: inspect a clue or flavour prop, open the drawer, read the journal;
 * SPIKE-012: or lift a cover (a cushion, a bell jar, a lantern's cap) off what it hides.
 */
export type Kind = 'clue' | 'flavour' | 'drawer' | 'journal' | 'cover';

/** An interactive thing in the house. */
export type Thing = {
	id: string;
	kind: Kind;
	name: string;
	/** A line about it, for the inspect card. */
	line: string;
	/** What the ray tests and the hover cue outlines. */
	object: Object3D;
	/** Its top, in world space (glint and snapshot aim here). */
	anchor: Vector3;
	/** A model to hold up in the inspect view (a clone of `object` if not given); SPIKE-012: or a spec with an interaction. */
	inspect?: () => Object3D | InspectSpec;
	/** Only pickable while this holds (things inside the drawer). */
	when?: () => boolean;
	/** SPIKE-012: the hover label's verb (else one by kind), and the cover hiding it, if any. */
	verb?: string;
	cover?: string;
};

/** Paper's edge colour, a material per face: BoxGeometry's order is +x, -x, +y, -y, +z, -z. */
const sheetMats = (f: Faces, edge: string): Material[] => {
	const e = new MeshStandardMaterial({ color: edge, roughness: 0.9 });
	// the back is turned upside down, so it reads upright when the sheet is turned over sideways
	f.back.center.set(0.5, 0.5);
	f.back.rotation = Math.PI;
	return [
		e,
		e,
		new MeshStandardMaterial({ map: f.front, roughness: 0.85 }),
		new MeshStandardMaterial({ map: f.back, roughness: 0.85 }),
		e,
		e
	];
};

/** A sheet lying flat, its front up: `w` across, `d` deep, `t` thick. */
const sheet = (w: number, d: number, t: number, f: Faces, edge = '#e8dcc0'): Mesh => {
	const m = new Mesh(new BoxGeometry(w, t, d), sheetMats(f, edge));
	m.position.y = t / 2;
	// (round 2: no shadow: a sheet a few millimetres thick on a surface leaves the shadow map a pale,
	// offset ghost of itself; a paper lying flat casts no visible shadow anyway)
	m.castShadow = false;
	m.receiveShadow = true;
	return m;
};

/** A sheet with its faces, standing in a group whose origin is its bottom centre. */
const flat = (w: number, d: number, t: number, f: Faces, edge?: string): Group =>
	group([sheet(w, d, t, f, edge)]);

/** Lady Wren's diary, shut: leather covers, gilt title, page edges. */
const diaryShut = (): Group => {
	const cover = new MeshStandardMaterial({ map: diaryCover(), roughness: 0.6 });
	const back = leather('#4a1c22');
	const pages = new MeshStandardMaterial({ color: '#efe3c4', roughness: 0.9 });
	const m = new Mesh(new BoxGeometry(0.12, 0.03, 0.16), [pages, back, cover, back, pages, pages]);
	m.position.y = 0.015;
	m.castShadow = m.receiveShadow = true;
	return group([m]);
};

/** The diary held open at the last entry (the inspect view's model). */
const diaryOpen = (): Group => {
	const back = leather('#4a1c22');
	const edge = new MeshStandardMaterial({ color: '#efe3c4', roughness: 0.9 });
	const blank = new MeshStandardMaterial({ color: '#f1e6cc', roughness: 0.9 });
	const page = new MeshStandardMaterial({ map: diaryPage(), roughness: 0.9 });
	const left = new Mesh(new BoxGeometry(0.12, 0.012, 0.16), [edge, edge, blank, back, edge, edge]);
	const right = new Mesh(new BoxGeometry(0.12, 0.012, 0.16), [edge, edge, page, back, edge, edge]);
	left.position.set(-0.061, 0.006, 0);
	left.rotation.z = -0.08;
	right.position.set(0.061, 0.006, 0);
	right.rotation.z = 0.08;
	return group([left, right]);
};

/**
 * A pool of morning light under the morning letter: a soft additive disc, part of the cached house (it never
 * moves, so it costs nothing after the first frame).
 */
export const sunbeam = (tint: [number, number, number] = [255, 200, 130]): Group => {
	// a warm pool of light on the floor (round 4: no shaft: it read as a glass cone in first person)
	const p = document.createElement('canvas');
	p.width = p.height = 128;
	const h = p.getContext('2d')!;
	const pool = h.createRadialGradient(64, 64, 0, 64, 64, 64);
	// (SPIKE-012: tinted per theme: sun, moon, lantern)
	const [r, g, b] = tint;
	pool.addColorStop(0, `rgba(${r},${g + 14},${b + 20},0.4)`);
	pool.addColorStop(0.6, `rgba(${r},${g},${b},0.22)`);
	pool.addColorStop(1, `rgba(${r},${g - 10},${b - 10},0)`);
	h.fillStyle = pool;
	h.fillRect(0, 0, 128, 128);
	const spot = new Mesh(
		new CircleGeometry(0.5, 32),
		new MeshBasicMaterial({
			map: new CanvasTexture(p),
			transparent: true,
			blending: AdditiveBlending,
			depthWrite: false
		})
	);
	spot.rotation.x = -Math.PI / 2;
	spot.scale.set(1.25, 0.9, 1);
	spot.position.y = 0.012;
	return group([spot]);
};

/** The owner's journal: an open notebook, its two pages showing the live journal spread. */
export const journalBook = (spread: Texture): { book: Group; maps: Texture[] } => {
	const coverM = leather('#3a2418');
	const pagesM = new MeshStandardMaterial({ color: '#efe6d0', roughness: 0.9 });
	const left = new MeshStandardMaterial({ map: spread, roughness: 0.92 });
	const right = new MeshStandardMaterial({ map: spread.clone(), roughness: 0.92 });
	// each page shows its half of the spread
	left.map!.repeat.set(0.5, 1);
	right.map!.repeat.set(0.5, 1);
	right.map!.offset.set(0.5, 0);
	right.map!.needsUpdate = true;
	const W = 0.62;
	const D = 0.86;
	const cover = block([W * 2 + 0.06, 0.02, D + 0.06], coverM, [0, 0, 0], 0.01);
	const pageL = new Mesh(new BoxGeometry(W, 0.05, D), [
		pagesM,
		pagesM,
		left,
		pagesM,
		pagesM,
		pagesM
	]);
	const pageR = new Mesh(new BoxGeometry(W, 0.05, D), [
		pagesM,
		pagesM,
		right,
		pagesM,
		pagesM,
		pagesM
	]);
	pageL.position.set(-W / 2 - 0.004, 0.045, 0);
	pageL.rotation.z = -0.03;
	pageR.position.set(W / 2 + 0.004, 0.045, 0);
	pageR.rotation.z = 0.03;
	for (const m of [pageL, pageR]) m.castShadow = m.receiveShadow = true;
	// a pencil lying across it
	const pencil = block([0.012, 0.012, 0.42], fabric('#2e5a3a'), [0.75, 0.02, 0.1], 0.004, 0.3);
	return { book: group([cover, pageL, pageR, pencil]), maps: [left.map!, right.map!] };
};

/** The desk's centre drawer, in the desk's own frame: a tray, a front with a brass knob. */
export const deskDrawer = (): { group: Group; tray: Group; hit: Mesh } => {
	const m = wood(WOOD.oak, undefined, 0.8);
	const m2 = wood(WOOD.oak2, undefined, 1.3);
	// lined with pale marbled paper, so an open drawer reads against the dark floor
	const inside = new MeshStandardMaterial({ color: '#e2d3ae', roughness: 0.85 });
	const tray = group([
		block([0.32, 0.05, 0.012], m2, [0, 0, 0], 0.004),
		knob([0, 0.025, 0.008]),
		block([0.29, 0.006, 0.34], inside, [0, 0.004, -0.17], 0.002),
		block([0.008, 0.04, 0.34], m, [-0.142, 0.004, -0.17], 0.002),
		block([0.008, 0.04, 0.34], m, [0.142, 0.004, -0.17], 0.002),
		block([0.29, 0.04, 0.008], m, [0, 0.004, -0.336], 0.002)
	]);
	// where the merged desk's drawer front was: 0.3 up, at the desk's front (local z = d / 2 - 0.01)
	tray.position.set(0, 0.3, 0.22);
	// what the pointer hovers: the whole desk (the drawer front faces away from the default view);
	// drawn into nothing, but the ray and the outline see it
	const hit = block(
		[0.9, 0.42, 0.5],
		new MeshBasicMaterial({ colorWrite: false, depthWrite: false })
	);
	hit.castShadow = hit.receiveShadow = false;
	return { group: group([tray, hit]), tray, hit };
};

/** Finds the surface height under (x, z) among the furniture, looking down from `from`. */
const surface = (items: Object3D[], x: number, z: number, from: number): number => {
	const ray = new Raycaster(new Vector3(x, from, z), new Vector3(0, -1, 0));
	const hit = ray.intersectObjects(items, true)[0];
	return hit ? hit.point.y : F;
};

/** Puts `o` at (x, z) on whatever is beneath, turned `rotY`. */
export const place = (
	o: Object3D,
	items: Object3D[],
	x: number,
	z: number,
	rotY: number,
	from = 2
): Object3D => {
	o.position.set(x, surface(items, x, z, from) + 0.001, z);
	o.rotation.y = rotY;
	return o;
};

/** The top of an object's bounds, in world space. */
export const topOf = (o: Object3D): Vector3 => {
	o.updateMatrixWorld(true);
	const p = new Vector3();
	let y = -Infinity;
	o.traverse((c) => {
		const m = c as Mesh;
		if (!m.isMesh) return;
		m.geometry.computeBoundingBox();
		const b = m.geometry.boundingBox!.clone().applyMatrix4(m.matrixWorld);
		y = Math.max(y, b.max.y);
	});
	o.getWorldPosition(p);
	p.y = y;
	return p;
};

/** SPIKE-012: a cover in the house (a cushion, a drawer, a bell jar): `apply(k)` poses it, 0 shut, 1 open. */
export type Cover = {
	id: string;
	open: number;
	goal: number;
	start: number;
	apply: (k: number) => void;
};

/** Everything the search adds to the house. */
export type SearchHouse = {
	root: Group;
	things: Thing[];
	/** SPIKE-012: covers that lift off hidden clues, and how each carrier shows itself done. */
	covers?: Cover[];
	settle?: Map<string, () => void>;
	drawer: { tray: Group; open: number };
	/** The journal's page textures (flag them for upload after the spread is painted again). */
	journalMaps: Texture[];
	/** The morning light over the letter (hidden once the letter is read). */
	beam: Object3D;
};

/**
 * Builds the search props, placed on the furniture (`items`: the house's unmerged pieces, for
 * finding surfaces), and the journal showing `spread` (a canvas the journal module paints).
 */
export const buildSearch = (items: Object3D[], spread: HTMLCanvasElement): SearchHouse => {
	for (const i of items) i.parent?.updateMatrixWorld(true);
	const root = new Group();
	root.name = 'search';
	const things: Thing[] = [];
	const add = (t: Omit<Thing, 'anchor'>): void => {
		root.add(t.object);
		things.push({ ...t, anchor: topOf(t.object) });
	};

	// the morning letter. Round 4 rule: every clue lies inside the house, on the board (the walk mode
	// can reach it). On the library floor, where the dropped papers used to be, near the house's
	// middle (the tilt-shift's sharp band), the letter slipping out from under its envelope, in a pool of
	// morning light
	const beam = sunbeam();
	const letter = flat(0.24, 0.31, 0.003, letterFaces());
	letter.position.set(0.05, 0.001, -0.02);
	letter.rotation.y = 0.5;
	const envelope = flat(0.27, 0.18, 0.008, envelopeFaces(), '#e6d8bc');
	envelope.position.set(-0.04, 0.006, 0.04);
	envelope.rotation.y = -0.15;
	const morning = place(group([letter, envelope]), items, -0.55, -0.15, 0.4);
	beam.position.copy(morning.position);
	beam.scale.setScalar(0.7);
	root.add(beam);
	add({
		id: 'letter',
		kind: 'clue',
		name: 'A letter, left for you',
		line: 'On the library floor this morning, in the middle of the house. Addressed to you.',
		object: morning,
		inspect: () => flat(0.24, 0.31, 0.003, letterFaces())
	});

	// the calling card, dropped on the floor in front of the clock
	add({
		id: 'card',
		kind: 'clue',
		name: 'A calling card',
		line: 'Dropped on the library carpet. Engraved, good card.',
		object: place(flat(0.13, 0.08, 0.003, cardFaces(), '#f4eee0'), items, -0.95, -1.25, 0.5)
	});

	// the desk's centre drawer stays shut and isn't searchable (round 2: every clue lies in plain view);
	// it is still built here because its front was left out of the merged house
	const desk = deskDrawer();
	desk.group.position.set(0.22, F, -0.95);
	desk.group.rotation.y = -Math.PI / 2;
	desk.hit.visible = false;
	root.add(desk.group);
	const drawer = { tray: desk.tray, open: 0 };
	// the diary, left on top of the desk, in front of its lamp
	add({
		id: 'diary',
		kind: 'clue',
		name: "Lady Wren's diary",
		line: 'Left on the pedestal desk. The last entry is two days before Christmas.',
		object: place(diaryShut(), items, 0.08, -0.74, 0.25, 1.2),
		inspect: diaryOpen
	});

	// the photograph, on the dressing table
	add({
		id: 'photo',
		kind: 'clue',
		name: 'A cabinet photograph',
		line: 'Face up on the bedroom floor. The bedroom, some Christmas ago.',
		object: place(flat(0.12, 0.155, 0.006, photoFaces(), '#d8c8a8'), items, 1.75, -1.05, -1.4, 1.2)
	});

	// the linen list, on the foot of the bed
	add({
		id: 'linen',
		kind: 'clue',
		name: 'A linen list',
		line: 'Dropped at the foot of the bed.',
		object: place(flat(0.13, 0.17, 0.002, linenFaces()), items, 1.15, -0.7, 0.3, 0.75)
	});

	// the evening paper, on the settee
	add({
		id: 'paper',
		kind: 'clue',
		name: 'The evening paper',
		line: 'Folded open on the settee, a pencil note in the margin.',
		object: place(flat(0.27, 0.2, 0.008, paperFaces(), '#ddd4bc'), items, 0.62, 1.2, 1.4, 1.2)
	});

	// the telegram, on the side table under the oil lamp
	add({
		id: 'telegram',
		kind: 'clue',
		name: 'A telegram',
		line: 'Blown off the side table onto the carpet.',
		// (on the cloth table's top, where the oil lamp stands: its lathed top isn't hit from above)
		object: place(flat(0.17, 0.12, 0.002, telegramFaces(), '#e4d2a0'), items, 1.12, 1.88, 0.7, 0.3)
	});

	// (round 2: no flavour papers. Paper means clue; a paper you cannot pick up only confuses)

	// the journal, open on the table beside the house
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
	return { root, things, drawer, journalMaps: maps, beam };
};
