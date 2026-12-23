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
	ConeGeometry,
	DoubleSide,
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
	magazineFaces,
	paperFaces,
	photoFaces,
	recipeFaces,
	telegramFaces
} from './search-paper.ts';
import { WOOD } from './victorian.ts';

/** What clicking a thing does: inspect a clue or flavour prop, open the drawer, read the journal. */
export type Kind = 'clue' | 'flavour' | 'drawer' | 'journal';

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
	/** A model to hold up in the inspect view (a clone of `object` if not given). */
	inspect?: () => Object3D;
	/** Only pickable while this holds (things inside the drawer). */
	when?: () => boolean;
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
	m.castShadow = true;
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
 * A shaft of morning light onto the morning letter: a soft additive cone, part of the cached house (it never
 * moves, so it costs nothing after the first frame).
 */
const sunbeam = (): Group => {
	const c = document.createElement('canvas');
	c.width = 4;
	c.height = 128;
	const g = c.getContext('2d')!;
	const grad = g.createLinearGradient(0, 0, 0, 128);
	grad.addColorStop(0, 'rgba(255,230,170,0)');
	grad.addColorStop(1, 'rgba(255,225,160,0.5)');
	g.fillStyle = grad;
	g.fillRect(0, 0, 4, 128);
	const shaft = new Mesh(
		new ConeGeometry(0.36, 1.6, 24, 1, true),
		new MeshBasicMaterial({
			map: new CanvasTexture(c),
			transparent: true,
			blending: AdditiveBlending,
			depthWrite: false,
			side: DoubleSide,
			opacity: 0.1
		})
	);
	shaft.rotation.z = 0.3; // slanting in from the upper left, as from a high window
	shaft.position.set(-0.24, 0.77, 0);
	// a warm pool of light on the table where it lands
	const p = document.createElement('canvas');
	p.width = p.height = 128;
	const h = p.getContext('2d')!;
	const pool = h.createRadialGradient(64, 64, 0, 64, 64, 64);
	pool.addColorStop(0, 'rgba(255,214,150,0.4)');
	pool.addColorStop(0.6, 'rgba(255,200,130,0.22)');
	pool.addColorStop(1, 'rgba(255,190,120,0)');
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
	return group([shaft, spot]);
};

/** The owner's journal: an open notebook, its two pages showing the live journal spread. */
const journalBook = (spread: Texture): { book: Group; maps: Texture[] } => {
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
const deskDrawer = (): { group: Group; tray: Group; hit: Mesh } => {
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
const place = (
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

/** Puts `o` at (x, y, z), turned `rotY`. */
const put = (o: Object3D, x: number, y: number, z: number, rotY: number): Object3D => {
	o.position.set(x, y, z);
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

/** Everything the search adds to the house. */
export type SearchHouse = {
	root: Group;
	things: Thing[];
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

	// the morning letter: on the table beside the journal (the dollhouse has no front door: its walls
	// lift off; and in front of the house the tilt-shift blurs it), the letter slipping out from under
	// its envelope, in a shaft of morning light
	const beam = sunbeam();
	const letter = flat(0.34, 0.44, 0.003, letterFaces());
	letter.position.set(0.08, 0.001, -0.03);
	letter.rotation.y = 0.5;
	const envelope = flat(0.38, 0.25, 0.008, envelopeFaces(), '#e6d8bc');
	envelope.position.set(-0.06, 0.006, 0.05);
	envelope.rotation.y = -0.15;
	const morning = group([letter, envelope], [-3.55, -0.3, 2.75], 0.4);
	beam.position.set(-3.55, -0.3, 2.75);
	root.add(beam);
	add({
		id: 'letter',
		kind: 'clue',
		name: 'A letter, left for you',
		line: 'On the table beside your journal this morning. Addressed to you.',
		object: morning,
		inspect: () => flat(0.34, 0.44, 0.003, letterFaces())
	});

	// the calling card, dropped on the floor in front of the clock
	add({
		id: 'card',
		kind: 'clue',
		name: 'A calling card',
		line: 'Dropped by the longcase clock. Engraved, good card.',
		object: place(flat(0.13, 0.08, 0.003, cardFaces(), '#f4eee0'), items, -0.26, -2.06, 0.5)
	});

	// the desk drawer, with the diary in it
	const desk = deskDrawer();
	desk.group.position.set(0.22, F, -0.95);
	desk.group.rotation.y = -Math.PI / 2;
	root.add(desk.group);
	const drawer = { tray: desk.tray, open: 0 };
	things.push({
		id: 'drawer',
		kind: 'drawer',
		name: 'The pedestal desk',
		line: 'Its centre drawer is shut.',
		object: desk.hit,
		anchor: topOf(desk.hit)
	});
	const diary = diaryShut();
	diary.position.set(0, 0.01, -0.14);
	diary.rotation.y = 0.12;
	desk.tray.add(diary);
	root.updateMatrixWorld(true);
	things.push({
		id: 'diary',
		kind: 'clue',
		name: "Lady Wren's diary",
		line: 'Kept in the desk drawer. The last entry is two days before Christmas.',
		object: diary,
		anchor: topOf(diary),
		inspect: diaryOpen,
		when: () => drawer.open > 0.8
	});

	// the photograph, on the dressing table
	add({
		id: 'photo',
		kind: 'clue',
		name: 'A cabinet photograph',
		line: 'Face up on the dressing table. The bedroom, some Christmas ago.',
		object: place(flat(0.12, 0.155, 0.006, photoFaces(), '#d8c8a8'), items, 2.25, -1.02, -1.4, 1.2)
	});

	// the linen list, on the foot of the bed
	add({
		id: 'linen',
		kind: 'clue',
		name: 'A linen list',
		line: 'Left on the counterpane.',
		object: place(flat(0.13, 0.17, 0.002, linenFaces()), items, 1.12, -1.15, 0.3, 0.75)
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
		line: 'Tucked half under the oil lamp.',
		// (on the cloth table's top, where the oil lamp stands: its lathed top isn't hit from above)
		object: put(flat(0.17, 0.12, 0.002, telegramFaces(), '#e4d2a0'), 1.66, F + 0.407, 2.26, 0.7)
	});

	// flavour: a magazine on the club chair, a recipe card on the kitchen table
	add({
		id: 'magazine',
		kind: 'flavour',
		name: 'The Strand Magazine',
		line: "This month's number. Stories, and a great many advertisements.",
		object: place(
			flat(0.13, 0.17, 0.006, magazineFaces(), '#f0e8d4'),
			items,
			-1.42,
			-0.27,
			0.9,
			1.2
		)
	});
	add({
		id: 'recipe',
		kind: 'flavour',
		name: 'A recipe card',
		line: "Mrs Bramble's seed cake. Floury thumbprints.",
		object: place(flat(0.15, 0.1, 0.003, recipeFaces()), items, -1.04, 1.82, 0.4, 1.2)
	});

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
