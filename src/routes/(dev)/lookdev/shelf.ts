/**
 * SPIKE-002 (throwaway): the suspects' bookcase. A Victorian mahogany case (figured, French-polished
 * wood, a carved cornice with a broken pediment and turned finials, a plinth on bun feet, engraved
 * brass nameplates with screws) with the real dolls on its shelves. It has its own scene and
 * perspective camera, drawn in the top layer at the top right of the screen, so you look into it:
 * its inside wall, plank tops and depth show. A doll on the board leaves its place empty.
 */
import {
	Box3,
	CanvasTexture,
	CylinderGeometry,
	DirectionalLight,
	ExtrudeGeometry,
	Group,
	HemisphereLight,
	LatheGeometry,
	type Material,
	Mesh,
	MeshBasicMaterial,
	MeshPhysicalMaterial,
	PerspectiveCamera,
	PlaneGeometry,
	PointLight,
	Raycaster,
	RepeatWrapping,
	Scene,
	Shape,
	SphereGeometry,
	SRGBColorSpace,
	type Texture,
	Vector2,
	Vector3
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Suspect } from './dolls.ts';
import { nameplate } from './labels.ts';
import { rng } from './textures.ts';

/** Shelf size in shelf units, and its width and margin on screen in CSS pixels. */
const W = 2.5;
const D = 0.66;
const ROW = 1.62;
const ROWS = 3;
const TOP = 0.5; // cornice and crest above the first shelf
const H = TOP + ROWS * ROW + 0.32; // plus the plinth
const SCREEN_W = 225;
const MARGIN = 40;
/** Doll height on the shelf, in shelf units. */
const DOLL_H = 1.2;

export type Shelf = {
	scene: Scene;
	camera: PerspectiveCamera;
	slots: { id: string; doll: Group; hit: Mesh; top: Vector3; feet: Vector3; shade: Mesh }[];
	/** Fits the case into the top-right corner of a w × h (CSS px) canvas. */
	place: (w: number, h: number) => void;
	/** The suspect whose place is under the pointer (ndc), or null. */
	under: (ndc: Vector2) => string | null;
	/** True when the pointer (ndc) is over the case. */
	over: (ndc: Vector2) => boolean;
	/** The case's left edge on screen, in CSS px. */
	left: () => number;
	/** Where a suspect's head top and feet are on screen (ndc). */
	headNdc: (id: string) => Vector2;
	feetNdc: (id: string) => Vector2;
	/** Shows or hides a suspect's doll (hidden while it stands on the board or is carried). */
	setAway: (id: string, away: boolean) => void;
	/** Something cast a new shadow inside the case: redraw its shadow map once. */
	shadows: boolean;
	dispose: () => void;
};

/**
 * Figured mahogany: long wavy grain lines, darker latewood, a cross-figure that catches the light,
 * fine pores and slow colour drift. Returns colour, bump and roughness maps.
 */
const mahogany = (seed: number): { map: Texture; bump: Texture; rough: Texture } => {
	const w = 512;
	const h = 1024;
	const r = rng(seed);
	const canvas = (): [HTMLCanvasElement, CanvasRenderingContext2D] => {
		const c = document.createElement('canvas');
		c.width = w;
		c.height = h;
		return [c, c.getContext('2d')!];
	};
	const [cm, g] = canvas();
	const [cb, b] = canvas();
	const [cr, q] = canvas();
	// base: deep red-brown with slow light and dark drifts
	g.fillStyle = '#62281a';
	g.fillRect(0, 0, w, h);
	b.fillStyle = '#808080';
	b.fillRect(0, 0, w, h);
	q.fillStyle = '#6a6a6a';
	q.fillRect(0, 0, w, h);
	for (let i = 0; i < 26; i++) {
		const x = r() * w;
		const y = r() * h;
		const rad = 80 + r() * 220;
		const grad = g.createRadialGradient(x, y, 0, x, y, rad);
		const tone = r() < 0.5 ? 'rgba(120,48,22,0.22)' : 'rgba(30,8,4,0.25)';
		grad.addColorStop(0, tone);
		grad.addColorStop(1, 'rgba(0,0,0,0)');
		g.fillStyle = grad;
		g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
	}
	// grain lines along y: each wanders with two sine terms and a shared slow sweep
	const sweepA = 10 + r() * 14;
	const sweepF = 0.002 + r() * 0.003;
	for (let i = 0; i < 230; i++) {
		const x0 = (i / 230) * w + (r() - 0.5) * 6;
		const a1 = 1 + r() * 3;
		const f1 = 0.01 + r() * 0.02;
		const p1 = r() * 6.28;
		const dark = r();
		const lw = 0.5 + dark * 1.8;
		g.strokeStyle = `rgba(${18 + dark * 12},${4 + dark * 4},2,${0.18 + dark * 0.35})`;
		b.strokeStyle = `rgba(40,40,40,${0.25 + dark * 0.3})`;
		g.lineWidth = b.lineWidth = lw;
		for (const ctx of [g, b]) {
			ctx.beginPath();
			for (let y = -4; y <= h + 4; y += 6) {
				const x = x0 + sweepA * Math.sin(y * sweepF * 6.28) + a1 * Math.sin(y * f1 + p1);
				if (y < 0) ctx.moveTo(x, y);
				else ctx.lineTo(x, y);
			}
			ctx.stroke();
		}
	}
	// cross figure ("flame"): soft light bands across the grain that shimmer under the polish
	for (let y = 0; y < h; y += 3) {
		const v = Math.sin(y * 0.045 + Math.sin(y * 0.011) * 2.2);
		if (v <= 0.55) continue;
		g.fillStyle = `rgba(214,118,62,${(v - 0.55) * 0.34})`;
		g.fillRect(0, y, w, 3);
		q.fillStyle = `rgba(40,40,40,${(v - 0.55) * 0.5})`;
		q.fillRect(0, y, w, 3);
	}
	// pores: tiny dark dashes along the grain
	for (let i = 0; i < 2600; i++) {
		const x = r() * w;
		const y = r() * h;
		const l = 2 + r() * 6;
		g.fillStyle = 'rgba(14,3,1,0.45)';
		g.fillRect(x, y, 0.8, l);
		b.fillStyle = 'rgba(0,0,0,0.5)';
		b.fillRect(x, y, 1, l);
	}
	const tex = (c: HTMLCanvasElement, srgb: boolean): Texture => {
		const t = new CanvasTexture(c);
		if (srgb) t.colorSpace = SRGBColorSpace;
		t.wrapS = t.wrapT = RepeatWrapping;
		t.anisotropy = 8;
		return t;
	};
	return { map: tex(cm, true), bump: tex(cb, false), rough: tex(cr, false) };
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

/** Builds the bookcase with one doll per suspect (two per shelf) and their nameplates. */
export const buildShelf = (suspects: Suspect[], onSync: () => void): Shelf => {
	const scene = new Scene();
	const camera = new PerspectiveCamera(30, 1, 0.1, 100);
	const root = new Group();
	scene.add(root);
	const disposables: { dispose: () => void }[] = [];
	const own = <T extends { dispose: () => void }>(x: T): T => {
		disposables.push(x);
		return x;
	};

	// French-polished mahogany (one texture set, tiled differently per part), the inside darker
	const wood = mahogany(1847);
	const polish = (tint: string, repeat: [number, number]): MeshPhysicalMaterial => {
		const tile = (t: Texture): Texture => {
			const c = t.clone();
			c.repeat.set(...repeat);
			c.needsUpdate = true;
			return own(c);
		};
		return own(
			new MeshPhysicalMaterial({
				color: tint,
				map: tile(wood.map),
				bumpMap: tile(wood.bump),
				bumpScale: 0.6,
				roughnessMap: tile(wood.rough),
				roughness: 0.55,
				clearcoat: 1,
				clearcoatRoughness: 0.14
			})
		);
	};
	const carcass = polish('#ffffff', [0.5, 1.2]);
	const inside = polish('#c79a86', [1.4, 1]);
	const trim = polish('#b88a70', [0.3, 0.3]);
	const brass = own(
		new MeshPhysicalMaterial({ color: '#d9a94e', metalness: 1, roughness: 0.3, clearcoat: 0.4 })
	);
	const box = (w: number, h: number, d: number, r: number, m: Material, at: Vector3): Mesh => {
		const mesh = new Mesh(own(new RoundedBoxGeometry(w, h, d, 3, r)), m);
		mesh.position.copy(at);
		mesh.castShadow = mesh.receiveShadow = true;
		root.add(mesh);
		return mesh;
	};
	const v = (x: number, y: number, z: number): Vector3 => new Vector3(x, y, z);
	const bodyTop = -TOP;
	const bodyBottom = -(TOP + ROWS * ROW);
	const bodyH = bodyTop - bodyBottom;
	const bodyY = (bodyTop + bodyBottom) / 2;

	// carcass: back boards, sides with a moulded front edge
	for (let i = 0; i < 5; i++)
		box(W / 5 - 0.01, bodyH, 0.05, 0.01, inside, v(-W / 2 + (i + 0.5) * (W / 5), bodyY, -D / 2));
	for (const s of [-1, 1]) {
		box(0.12, bodyH + 0.08, D, 0.02, carcass, v(s * (W / 2 + 0.03), bodyY, 0));
		box(0.07, bodyH + 0.08, 0.07, 0.03, trim, v(s * (W / 2 + 0.03), bodyY, D / 2 + 0.01));
	}
	// cornice: a stepped moulding, a frieze, and a broken pediment with a turned finial each side
	const corniceY = bodyTop + 0.05;
	box(W + 0.24, 0.1, D + 0.1, 0.03, carcass, v(0, corniceY, 0.02));
	box(W + 0.34, 0.06, D + 0.18, 0.025, trim, v(0, corniceY + 0.08, 0.04));
	box(W + 0.42, 0.05, D + 0.24, 0.02, carcass, v(0, corniceY + 0.135, 0.05));
	const arch = new Shape();
	const R1 = 0.55;
	const R2 = 0.42;
	arch.absarc(0, 0, R1, 0.18, Math.PI - 0.18, false);
	arch.absarc(0, 0, R2, Math.PI - 0.2, 0.2, true);
	const pediment = new Mesh(
		own(
			new ExtrudeGeometry(arch, {
				depth: 0.12,
				bevelEnabled: true,
				bevelSize: 0.015,
				bevelThickness: 0.015,
				bevelSegments: 2,
				curveSegments: 24
			})
		),
		carcass
	);
	pediment.position.set(0, corniceY + 0.06, D / 2 - 0.1);
	pediment.castShadow = true;
	root.add(pediment);
	const turned = own(
		new LatheGeometry(
			[
				[0.0, 0],
				[0.07, 0],
				[0.07, 0.03],
				[0.04, 0.05],
				[0.055, 0.1],
				[0.035, 0.15],
				[0.03, 0.18],
				[0.045, 0.21],
				[0.0, 0.29]
			].map(([x, y]) => new Vector2(x, y)),
			24
		)
	);
	for (const s of [-1, 1]) {
		const f = new Mesh(turned, trim);
		f.position.set(s * (W / 2 + 0.06), corniceY + 0.16, D / 2 - 0.02);
		f.castShadow = true;
		root.add(f);
	}
	const crestPlate = nameplate('Suspects', onSync);
	crestPlate.scale.setScalar(1.5);
	crestPlate.position.set(0, bodyTop - 0.18, D / 2 + 0.03);
	root.add(crestPlate);
	// plinth on four bun feet
	box(W + 0.3, 0.14, D + 0.14, 0.03, carcass, v(0, bodyBottom - 0.07, 0.02));
	box(W + 0.2, 0.05, D + 0.08, 0.02, trim, v(0, bodyBottom - 0.165, 0.02));
	const bun = own(new SphereGeometry(0.08, 20, 12));
	for (const sx of [-1, 1])
		for (const sz of [-1, 1]) {
			const f = new Mesh(bun, carcass);
			f.scale.y = 0.75;
			f.position.set(sx * (W / 2 + 0.02), bodyBottom - 0.24, sz * (D / 2 - 0.04));
			root.add(f);
		}

	// shading in the case's inner corners (a cheap stand-in for occlusion)
	const shadeMap = own(softShade());
	const shadeMat = own(
		new MeshBasicMaterial({ map: shadeMap, transparent: true, depthWrite: false, opacity: 0.85 })
	);
	const plane = own(new PlaneGeometry(1, 1));
	const screw = own(new CylinderGeometry(0.018, 0.018, 0.01, 12));
	const hitMat = own(new MeshBasicMaterial({ visible: false }));
	const slots: Shelf['slots'] = [];
	for (let row = 0; row < ROWS; row++) {
		const y = bodyTop - (row + 1) * ROW; // shelf top
		// the shelf board with a rounded front lip
		box(W, 0.07, D - 0.04, 0.02, carcass, v(0, y - 0.035, -0.01));
		box(W, 0.06, 0.05, 0.025, trim, v(0, y - 0.04, D / 2 - 0.02));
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
			// engraved brass plate on the shelf's lip, held by two screws
			const plate = nameplate(s.name, onSync);
			plate.scale.setScalar(0.78);
			plate.position.set(x, y - 0.045, D / 2 + 0.02);
			for (const sx of [-1, 1]) {
				const sc = new Mesh(screw, brass);
				sc.rotation.x = Math.PI / 2;
				sc.position.set(x + sx * 0.5, y - 0.045, D / 2 + 0.02);
				root.add(sc);
			}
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
				top: new Vector3(x, y + DOLL_H + 0.08, 0),
				feet: new Vector3(x, y - 0.2, D / 2)
			});
		});
	}
	const backHit = new Mesh(plane, hitMat);
	backHit.scale.set(W + 0.5, H + 0.4, 1);
	backHit.position.set(0, -H / 2 + 0.1, D / 2);
	root.add(backHit);

	// light: a warm lamp up and to the left, a soft fill, the house's environment for reflections
	const key = new DirectionalLight('#ffd9a8', 2.6);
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
	scene.add(new HemisphereLight('#fff0dc', '#3a2216', 0.7));
	// a small warm cabinet lamp behind the cornice lights the shelves from the front-top
	const lamp = new PointLight('#ffcf8a', 3.5, 7, 1.5);
	lamp.position.set(0, -TOP - 0.75, D * 1.3);
	root.add(lamp);
	scene.environmentIntensity = 0.22; // (more turns the polish into a grey sky reflection)

	const ray = new Raycaster();
	const tmp = new Vector3();
	const corner = new Vector3();
	let leftPx = 0;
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
		place: (w, h) => {
			if (w === canvasW && h === canvasH) return;
			canvasW = w;
			canvasH = h;
			shelf.shadows = true;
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
			// its left edge on screen: the leftmost projected corner
			let minX = 1;
			for (const [x, y, z] of [
				[-W / 2 - 0.25, 0.4, D],
				[-W / 2 - 0.25, -H, D],
				[-W / 2 - 0.25, 0.4, -D / 2],
				[-W / 2 - 0.25, -H, -D / 2]
			]) {
				corner.set(x, y, z);
				minX = Math.min(minX, toNdc(corner).x);
			}
			leftPx = ((minX + 1) / 2) * w;
		},
		under: (ndc) => {
			ray.setFromCamera(ndc, camera);
			const hits = ray.intersectObjects(
				slots.map((s) => s.hit),
				false
			);
			return (hits[0]?.object.userData.id as string | undefined) ?? null;
		},
		over: (ndc) => {
			ray.setFromCamera(ndc, camera);
			return ray.intersectObject(backHit, false).length > 0;
		},
		left: () => (canvasW ? leftPx : 0),
		headNdc: (id) => toNdc(slots.find((s) => s.id === id)!.top),
		feetNdc: (id) => toNdc(slots.find((s) => s.id === id)!.feet),
		setAway: (id, away) => {
			const s = slots.find((t) => t.id === id);
			if (!s || s.doll.visible === !away) return;
			s.doll.visible = !away;
			s.shade.visible = !away;
			shelf.shadows = true;
		},
		dispose: () => {
			for (const d of disposables) d.dispose();
		}
	};
	return shelf;
};
