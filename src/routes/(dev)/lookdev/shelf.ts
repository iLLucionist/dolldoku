/**
 * SPIKE-002 (throwaway): the suspects' shelf. A case in the theme's style (`ui-shelf.ts`: the
 * Victorian mahogany bookcase, a painted Advent cabinet, a potting-shed rack, a specimen cabinet,
 * an oak-and-steel bookcase) with the real dolls on its shelves and the theme's name plates on the
 * shelves' lips. It has its own scene and perspective camera, drawn in the top layer at the top
 * right of the screen, so you look into it: its inside wall, plank tops and depth show. The static
 * case is baked into one mesh per material, so it costs a few draw calls per frame. A doll on the
 * board leaves its place empty.
 */
import {
	Box3,
	type BufferGeometry,
	CanvasTexture,
	DirectionalLight,
	Group,
	HemisphereLight,
	type Material,
	Mesh,
	MeshBasicMaterial,
	PerspectiveCamera,
	PlaneGeometry,
	PointLight,
	Raycaster,
	Scene,
	type Texture,
	Vector2,
	Vector3,
	type Vector3Tuple
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { acceleratedRaycast, MeshBVH } from 'three-mesh-bvh';
import type { Suspect } from './dolls.ts';
import { merge } from './kit.ts';
import { nameplate } from './labels.ts';
import type { CaseKit } from './ui-shelf.ts';
import { UI } from './ui-themes.ts';

/** Shelf size in shelf units, and its width and margin on screen in CSS pixels. */
const W = 2.5;
const D = 0.66;
const ROW = 1.62;
const ROWS = 3;
const TOP = 0.5; // cornice and crest above the first shelf
const H = TOP + ROWS * ROW + 0.32; // plus the plinth
const SCREEN_W = 225;
const MARGIN = 40;
/** Doll height on the shelf, in shelf units, and how far a hovered one lifts off its shelf. */
const DOLL_H = 1.2;
const HOVER_LIFT = 0.06;

/** A rectangle on screen in CSS px over the canvas, y down. */
export type ScreenRect = { left: number; top: number; right: number; bottom: number };

export type Shelf = {
	scene: Scene;
	camera: PerspectiveCamera;
	/** Each suspect's place: its doll (resting at height `rest`), hit plane, head top, feet and contact shade. */
	slots: {
		id: string;
		doll: Group;
		hit: Mesh;
		top: Vector3;
		feet: Vector3;
		shade: Mesh;
		rest: number;
	}[];
	/** Fits the case into the top-right corner of a w × h (CSS px) canvas. */
	place: (w: number, h: number) => void;
	/** The suspect whose doll stands under the pointer (ndc), or null (an empty place is no doll). */
	under: (ndc: Vector2) => string | null;
	/** True when the pointer (ndc) is over the case. */
	over: (ndc: Vector2) => boolean;
	/** The case's bounding rectangle on screen (all zero before the first `place`). */
	rect: () => ScreenRect;
	/** Where a suspect's head top and feet are on screen (ndc). */
	headNdc: (id: string) => Vector2;
	feetNdc: (id: string) => Vector2;
	/** Shows or hides a suspect's doll (hidden while it stands on the board or is carried). */
	setAway: (id: string, away: boolean) => void;
	/** Lifts the hovered suspect's doll a little off its shelf (null: none). */
	hover: (id: string | null) => void;
	/** Something cast a new shadow inside the case: redraw its shadow map once. */
	shadows: boolean;
	/** The case's picture changed (size, a doll away or back, hover, a plate's text): draw it again. */
	redraw: boolean;
	dispose: () => void;
};

/** A soft dark ellipse: the contact shadow under a doll and the shading in the case's corners. */
const softShade = (): Texture => {
	const c = document.createElement('canvas');
	c.width = c.height = 128;
	const g = c.getContext('2d')!;
	const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
	grad.addColorStop(0, 'rgba(0,0,0,0.75)');
	grad.addColorStop(0.5, 'rgba(0,0,0,0.35)');
	grad.addColorStop(1, 'rgba(0,0,0,0)');
	g.fillStyle = grad;
	g.fillRect(0, 0, 128, 128);
	return new CanvasTexture(c);
};

/** Builds the theme's case with one doll per suspect (two per shelf) and their name plates. */
export const buildShelf = (suspects: Suspect[], onTextSync: () => void): Shelf => {
	// a plate's text is ready: the case's picture changed (it may come before the case is built)
	let built: Shelf | null = null;
	const onSync = (): void => {
		if (built) built.redraw = true;
		onTextSync();
	};
	const scene = new Scene();
	const camera = new PerspectiveCamera(30, 1, 0.1, 100);
	const root = new Group();
	scene.add(root);
	const disposables: { dispose: () => void }[] = [];
	const own = <T extends { dispose: () => void }>(x: T): T => {
		disposables.push(x);
		return x;
	};
	const temps: BufferGeometry[] = [];
	const frame = new Group();
	const part = (
		g: BufferGeometry,
		m: Material,
		[x, y, z]: Vector3Tuple,
		parent: { add: (o: Mesh) => unknown } = frame
	): Mesh => {
		const mesh = new Mesh(g, m);
		mesh.position.set(x, y, z);
		mesh.castShadow = mesh.receiveShadow = true;
		parent.add(mesh);
		return mesh;
	};
	const bodyTop = -TOP;
	const bodyBottom = -(TOP + ROWS * ROW);
	const k: CaseKit = {
		frame,
		own,
		temp: (g) => {
			temps.push(g);
			return g;
		},
		box: (w, h, d, r, m, at) => part(k.temp(new RoundedBoxGeometry(w, h, d, 3, r)), m, at),
		part,
		W,
		D,
		ROW,
		bodyTop,
		bodyBottom
	};
	const style = UI.shelf;
	const parts = style.build(k);
	const crestPlate = nameplate('Suspects', onSync);
	crestPlate.scale.setScalar(style.crest.scale);
	crestPlate.position.set(0, bodyTop - style.crest.drop, D / 2 + 0.03);
	root.add(crestPlate);

	// shading in the case's inner corners (a cheap stand-in for occlusion)
	const shadeMap = own(softShade());
	const shadeMat = own(
		new MeshBasicMaterial({ map: shadeMap, transparent: true, depthWrite: false, opacity: 0.85 })
	);
	const plane = own(new PlaneGeometry(1, 1));
	const hitMat = own(new MeshBasicMaterial({ visible: false }));
	const slots: Shelf['slots'] = [];
	for (let row = 0; row < ROWS; row++) {
		const y = bodyTop - (row + 1) * ROW; // shelf top
		// the shelf board with a rounded front lip
		k.box(W, 0.07, D - 0.04, 0.02, parts.board, [0, y - 0.035, -0.01]);
		k.box(W, 0.06, 0.05, 0.025, parts.lip, [0, y - 0.04, D / 2 - 0.02]);
		parts.row?.(y);
		// darker under the shelf above, along the back
		const back = new Mesh(plane, shadeMat);
		back.scale.set(W * 1.4, 0.7, 1);
		back.position.set(0, y + ROW - 0.12, -D / 2 + 0.03);
		root.add(back);
		suspects.slice(row * 2, row * 2 + 2).forEach((s, i) => {
			const x = (i - 0.5) * (W / 2);
			const doll = s.build();
			const size = new Box3().setFromObject(doll).getSize(new Vector3());
			doll.scale.setScalar(DOLL_H / size.y);
			doll.position.set(x, y, -0.04);
			doll.traverse((o) => {
				const m = o as Mesh;
				if (m.isMesh) m.castShadow = true;
			});
			const shade = new Mesh(plane, shadeMat);
			shade.rotation.x = -Math.PI / 2;
			shade.scale.set(0.5, 0.34, 1);
			shade.position.set(x, y + 0.002, -0.04);
			// the theme's name plate on the shelf's lip, and its fixings
			const plate = nameplate(s.name, onSync);
			plate.scale.setScalar(0.78);
			plate.position.set(x, y - 0.045, D / 2 + 0.02);
			parts.place?.(x, y);
			const hit = new Mesh(plane, hitMat);
			hit.scale.set(W / 2 - 0.06, ROW - 0.06, 1);
			hit.position.set(x, y + ROW / 2, D / 2);
			hit.userData.id = s.id;
			root.add(doll, shade, plate, hit);
			slots.push({
				id: s.id,
				doll,
				hit,
				shade,
				rest: y,
				top: new Vector3(x, y + DOLL_H + 0.08, 0),
				feet: new Vector3(x, y - 0.2, D / 2)
			});
		});
	}
	// bake the static case into one mesh per material
	const baked = merge(frame);
	for (const g of temps) g.dispose();
	baked.traverse((o) => {
		const m = o as Mesh;
		if (m.isMesh) own(m.geometry);
	});
	root.add(baked);
	// the case itself is the pointer's target (a BVH per baked mesh: tested on every mouse move)
	const solid: Mesh[] = [];
	baked.traverse((o) => {
		const m = o as Mesh;
		if (!m.isMesh) return;
		m.geometry.boundsTree = new MeshBVH(m.geometry);
		m.raycast = acceleratedRaycast;
		solid.push(m);
	});
	// the whole case (crest, roof, lanterns and feet included): the pointer's target and its rectangle
	// on screen, which the hand approaches
	root.updateMatrixWorld(true);
	const bounds = new Box3().setFromObject(baked).union(new Box3().setFromObject(crestPlate));
	const backHit = new Mesh(plane, hitMat);
	backHit.scale.set(bounds.max.x - bounds.min.x + 0.1, bounds.max.y - bounds.min.y + 0.1, 1);
	backHit.position.set(
		(bounds.min.x + bounds.max.x) / 2,
		(bounds.min.y + bounds.max.y) / 2,
		bounds.max.z
	);
	root.add(backHit);

	// light: a lamp up and to the left, a soft fill, the house's environment for reflections
	const L = style.light;
	const key = new DirectionalLight(...L.key);
	key.position.set(-3, 4, 5);
	key.castShadow = true;
	key.shadow.mapSize.set(1024, 1024);
	Object.assign(key.shadow.camera, {
		left: -2,
		right: 2,
		top: 3.5,
		bottom: -3.5,
		near: 0.5,
		far: 20
	});
	key.shadow.radius = 4;
	key.shadow.bias = -0.0005;
	key.shadow.normalBias = 0.01;
	root.add(key, key.target);
	key.target.position.set(0, -H / 2, 0);
	scene.add(new HemisphereLight(...L.hemi));
	// a small cabinet lamp behind the cornice lights the shelves from the front-top
	const lamp = new PointLight(L.lamp[0], L.lamp[1], 7, 1.5);
	lamp.position.set(0, -TOP - 0.75, D * 1.3);
	root.add(lamp);
	scene.environmentIntensity = L.env; // (more turns the polish into a grey sky reflection)

	const ray = new Raycaster();
	const tmp = new Vector3();
	const corner = new Vector3();
	const box: ScreenRect = { left: 0, top: 0, right: 0, bottom: 0 };
	let hovered: string | null = null;
	let canvasW = 0;
	let canvasH = 0;
	const toNdc = (p: Vector3): Vector2 => {
		tmp.copy(p);
		root.localToWorld(tmp).project(camera);
		return new Vector2(tmp.x, tmp.y);
	};

	const shelf: Shelf = {
		scene,
		camera,
		slots,
		shadows: true,
		redraw: true,
		place: (w, h) => {
			if (w === canvasW && h === canvasH) return;
			canvasW = w;
			canvasH = h;
			shelf.shadows = true;
			shelf.redraw = true;
			camera.aspect = w / h;
			camera.updateProjectionMatrix();
			const d = 12;
			const perPx = (2 * d * Math.tan((camera.fov * Math.PI) / 360)) / h;
			// fit the width, and the height on short screens
			const px = Math.min(SCREEN_W, ((h - 2 * MARGIN - 70) * W) / H);
			const s = (px * perPx) / W;
			const cx = w - MARGIN - px / 2 - 20;
			const cy = MARGIN + (H * s) / perPx / 2 + 30;
			root.scale.setScalar(s);
			root.position.set((cx - w / 2) * perPx, (h / 2 - cy) * perPx + (H / 2) * s, -d);
			// turned toward the screen's centre and tipped back a little, so you see into it
			root.rotation.set(0.16, -0.38, 0);
			root.updateMatrixWorld(true);
			// its rectangle on screen: the bounds' eight corners, projected
			const [x0, y0, x1, y1] = [0, 1, 2, 3, 4, 5, 6, 7].reduce(
				([a, b, c, e], i) => {
					corner.set(
						i & 1 ? bounds.max.x : bounds.min.x,
						i & 2 ? bounds.max.y : bounds.min.y,
						i & 4 ? bounds.max.z : bounds.min.z
					);
					const p = toNdc(corner);
					return [Math.min(a, p.x), Math.min(b, p.y), Math.max(c, p.x), Math.max(e, p.y)];
				},
				[1, 1, -1, -1]
			);
			box.left = ((x0 + 1) / 2) * w;
			box.right = ((x1 + 1) / 2) * w;
			box.top = ((1 - y1) / 2) * h;
			box.bottom = ((1 - y0) / 2) * h;
		},
		under: (ndc) => {
			ray.setFromCamera(ndc, camera);
			// only places whose doll is on the shelf: an empty place must not pick a doll off the board
			const hits = ray.intersectObjects(
				slots.filter((s) => s.doll.visible).map((s) => s.hit),
				false
			);
			return (hits[0]?.object.userData.id as string | undefined) ?? null;
		},
		over: (ndc) => {
			ray.setFromCamera(ndc, camera);
			// inside its outline (a cheap plane), then on the case or a doll place itself: where the
			// board shows past the case's edge, the board gets the pointer
			if (!ray.intersectObject(backHit, false).length) return false;
			return (
				ray.intersectObjects(solid, false).length > 0 ||
				ray.intersectObjects([crestPlate, ...slots.map((t) => t.hit)], true).length > 0
			);
		},
		rect: () => box,
		headNdc: (id) => toNdc(slots.find((s) => s.id === id)!.top),
		feetNdc: (id) => toNdc(slots.find((s) => s.id === id)!.feet),
		setAway: (id, away) => {
			const s = slots.find((t) => t.id === id);
			if (!s || s.doll.visible === !away) return;
			s.doll.visible = !away;
			s.shade.visible = !away;
			shelf.shadows = true;
			shelf.redraw = true;
		},
		hover: (id) => {
			if (id === hovered) return;
			for (const s of slots)
				if (s.id === id || s.id === hovered)
					s.doll.position.y = s.rest + (s.id === id ? HOVER_LIFT : 0);
			hovered = id;
			shelf.shadows = true;
			shelf.redraw = true;
		},
		dispose: () => {
			for (const d of disposables) d.dispose();
		}
	};
	built = shelf;
	return shelf;
};
