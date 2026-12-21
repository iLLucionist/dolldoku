/**
 * SPIKE-002 (throwaway): the detective's wrist dressing for the procedural hand: a starched white
 * French cuff and the edge of a dark tweed coat sleeve (one mesh, one material, a canvas atlas:
 * cotton on the left half, herringbone tweed on the right) and a gold cufflink. Units are mm in the
 * hand's frame (wrist toward +y, palm toward +z).
 */
import {
	BufferGeometry,
	CanvasTexture,
	CylinderGeometry,
	Float32BufferAttribute,
	Mesh,
	MeshPhysicalMaterial,
	MeshStandardMaterial,
	RepeatWrapping,
	SRGBColorSpace,
	SphereGeometry,
	type Texture
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** A small seeded PRNG (mulberry32) for the cloth texture's flecks. */
const prng = (seed: number): (() => number) => {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
};

/** Draws the cloth atlas: fine cotton weave with a stitch line (left), herringbone tweed (right). */
const clothTexture = (): Texture => {
	const W = 512,
		H = 256;
	const canvas = document.createElement('canvas');
	canvas.width = W;
	canvas.height = H;
	const g = canvas.getContext('2d')!;
	const rnd = prng(1887);
	// cotton: warm white with a fine twill
	g.fillStyle = '#f3efe6';
	g.fillRect(0, 0, W / 2, H);
	for (let y = 0; y < H; y += 2) {
		g.fillStyle = `rgba(150,140,120,${0.05 + rnd() * 0.04})`;
		g.fillRect(0, y, W / 2, 1);
	}
	for (let x = 0; x < W / 2; x += 3) {
		g.fillStyle = `rgba(255,255,255,${0.1 + rnd() * 0.1})`;
		g.fillRect(x, 0, 1, H);
	}
	// stitch lines near the cuff's lower edge (v = 0 is the lip) and the top
	g.fillStyle = 'rgba(120,110,95,0.45)';
	for (let x = 0; x < W / 2; x += 6) {
		g.fillRect(x, H - 28, 4, 2);
		g.fillRect(x, 26, 4, 2);
	}
	// tweed: charcoal-brown herringbone with coloured flecks
	g.fillStyle = '#2c2621';
	g.fillRect(W / 2, 0, W / 2, H);
	const band = 8;
	for (let x = W / 2; x < W; x += 2)
		for (let y = 0; y < H; y += 2) {
			const col = Math.floor((x - W / 2) / band);
			const diag = (y + (col % 2 ? x : -x)) & 7;
			const v = diag < 4 ? 58 + rnd() * 14 : 34 + rnd() * 10;
			g.fillStyle = `rgb(${v + 6},${v},${v - 6})`;
			g.fillRect(x, y, 2, 2);
		}
	for (let i = 0; i < 260; i++) {
		const hue = ['#7a5a3a', '#5b6b4a', '#8a3d2c', '#a08a60'][Math.floor(rnd() * 4)];
		g.fillStyle = hue;
		g.globalAlpha = 0.5;
		g.fillRect(W / 2 + rnd() * (W / 2), rnd() * H, 2 + rnd() * 3, 1);
	}
	g.globalAlpha = 1;
	const tex = new CanvasTexture(canvas);
	tex.colorSpace = SRGBColorSpace;
	tex.anisotropy = 4;
	tex.wrapT = RepeatWrapping;
	return tex;
};

/**
 * A closed tube around the wrist with an elliptical section: walks a (scale, y) profile (outer wall
 * down, a rounded lip, inner wall back up) around the ellipse, mapping u to [u0, u1] of the atlas.
 */
const ellipticTube = (
	rx: number,
	rz: number,
	profile: readonly (readonly [number, number])[],
	u0: number,
	u1: number,
	segs: number
): BufferGeometry => {
	const pos: number[] = [];
	const uv: number[] = [];
	const idx: number[] = [];
	const ys = profile.map((p) => p[1]);
	const yMin = Math.min(...ys),
		yMax = Math.max(...ys);
	for (let i = 0; i <= segs; i++) {
		const a = (i / segs) * Math.PI * 2;
		for (const [s, y] of profile) {
			pos.push(Math.cos(a) * rx * s, y, Math.sin(a) * rz * s);
			// v repeats every 60 mm, so the long sleeve tiles its tweed instead of stretching it
			uv.push(u0 + (u1 - u0) * (i / segs), (y - yMin) / Math.min(yMax - yMin, 60));
		}
	}
	const n = profile.length;
	for (let i = 0; i < segs; i++)
		for (let j = 0; j < n - 1; j++) {
			const a = i * n + j,
				b = (i + 1) * n + j;
			idx.push(a, a + 1, b, b, a + 1, b + 1);
		}
	const geo = new BufferGeometry();
	geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
	geo.setAttribute('uv', new Float32BufferAttribute(uv, 2));
	geo.setIndex(idx);
	geo.computeVertexNormals();
	return geo;
};

/** The cuff, sleeve and cufflink: two meshes (cloth, gold) and their disposer. */
export const buildCloth = (): { cloth: Mesh; link: Mesh; dispose: () => void } => {
	// cuff: starched, slightly flared lip at y = 12, up into the sleeve
	const cuff = ellipticTube(
		33,
		25,
		[
			[0.93, 62],
			[1.0, 52],
			[1.02, 30],
			[1.03, 15],
			[1.0, 11.5],
			[0.95, 10.5],
			[0.91, 12],
			[0.9, 20],
			[0.9, 52]
		],
		0,
		0.5,
		40
	);
	// sleeve: a heavier, looser tube with a turned, padded edge
	const sleeve = ellipticTube(
		43,
		35,
		[
			[0.0, 116], // closed end: seen from behind, an open tube showed its white lining
			[0.6, 114],
			[0.92, 105],
			[1.0, 92],
			[1.02, 66],
			[1.02, 52],
			[0.98, 47],
			[0.91, 46],
			[0.86, 49],
			[0.85, 70]
		],
		0.5,
		1,
		40
	);
	const clothGeo = mergeGeometries([cuff, sleeve]);
	cuff.dispose();
	sleeve.dispose();
	const tex = clothTexture();
	const clothMat = new MeshPhysicalMaterial({
		map: tex,
		bumpMap: tex,
		bumpScale: 0.6,
		roughness: 0.85,
		sheen: 0.12, // low: at grazing angles (the long sleeve) strong sheen turns the tweed pale grey
		sheenRoughness: 0.7,
		sheenColor: '#6d665c'
	});
	const cloth = new Mesh(clothGeo, clothMat);

	// cufflink: an oval gold face with a domed garnet, on the thumb side, a little toward the palm
	const face = new CylinderGeometry(6, 6, 2, 20).rotateX(Math.PI / 2).scale(1, 0.8, 1);
	const stone = new SphereGeometry(3.4, 14, 8).scale(1, 0.8, 0.5).translate(0, 0, 1.2);
	const linkGeo = mergeGeometries([face, stone]);
	face.dispose();
	stone.dispose();
	const goldMat = new MeshStandardMaterial({ color: '#d4a548', metalness: 0.55, roughness: 0.35 });
	const link = new Mesh(linkGeo, goldMat);
	const a = Math.PI * 0.82; // around the cuff: thumb side (-x), slightly palmar (+z)
	link.position.set(Math.cos(a) * 34.5, 33, Math.sin(a) * 26.5);
	link.lookAt(Math.cos(a) * 80, 33, Math.sin(a) * 60);

	const dispose = (): void => {
		clothGeo.dispose();
		linkGeo.dispose();
		clothMat.dispose();
		goldMat.dispose();
		tex.dispose();
	};
	return { cloth, link, dispose };
};
