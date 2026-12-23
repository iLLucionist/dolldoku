/**
 * SPIKE-011 (throwaway): the Victorian museum's Egyptian room. The hero is an open coffin on a
 * bier with its mummy lying in it, the painted lid propped upright against the wall behind (gold
 * face, striped headdress, a broad collar and winged goddess, columns of glyphs). Round it: a
 * recumbent black jackal on a gilt shrine (after Tutankhamun's Anubis), the four canopic jars on a
 * stand, a granite obelisk, painted stelae on the walls, a table case of scarabs and amulets.
 * Story: one canopic jar smashed on the floor, its lid rolled away. The mummy's loose end of linen
 * hangs over the coffin's edge: a `hide` stand-in the ambient layer replaces with a stirring copy
 * (`wrap` anchor).
 */
import {
	type BufferGeometry,
	ExtrudeGeometry,
	type Material,
	Mesh,
	MeshPhysicalMaterial,
	type Object3D,
	Shape,
	ShapeGeometry,
	Vector2
} from 'three';
import { anchor, tagged } from './ambient.ts';
import { limb, type V3 } from './dolls.ts';
import {
	ball,
	block,
	ceramic,
	fabric,
	gilt,
	group,
	lathe,
	mesh,
	painted,
	rbox,
	rod,
	slab
} from './kit.ts';
import { paint, rng } from './textures.ts';
import { caseGlass, MUSE } from './theme-museum-kit.ts';
import { glyphPanel } from './theme-museum-tex.ts';

const TAU = Math.PI * 2;
type V2 = [number, number];

/** The coffin's outline seen from the front (x across, y along its length, head at +y), unit length. */
const COFFIN: V2[] = [
	[0, 1],
	[0.11, 0.985],
	[0.17, 0.93],
	[0.19, 0.84],
	[0.16, 0.76],
	[0.2, 0.7],
	[0.21, 0.6],
	[0.18, 0.4],
	[0.14, 0.18],
	[0.13, 0.06],
	[0.15, 0],
	[-0.15, 0],
	[-0.13, 0.06],
	[-0.14, 0.18],
	[-0.18, 0.4],
	[-0.21, 0.6],
	[-0.2, 0.7],
	[-0.16, 0.76],
	[-0.19, 0.84],
	[-0.17, 0.93],
	[-0.11, 0.985]
];

/** The coffin outline scaled to length `l`. */
const outline = (l: number): Vector2[] => COFFIN.map(([x, y]) => new Vector2(x * l, y * l));

/** A flat face in the coffin's outline with UVs spanning its bounds (for the painted lid). */
const coffinFace = (l: number): BufferGeometry => {
	const g = new ShapeGeometry(new Shape(outline(l)), 4);
	const uv = g.attributes.uv;
	const p = g.attributes.position;
	for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / (0.42 * l) + 0.5, p.getY(i) / l);
	return g;
};

/** The coffin outline extruded `t` deep (lid or trough), centred on z. */
const coffinSolid = (l: number, t: number): BufferGeometry => {
	const g = new ExtrudeGeometry(new Shape(outline(l)), {
		depth: t,
		bevelEnabled: true,
		bevelSize: 0.008,
		bevelThickness: 0.008,
		bevelSegments: 1,
		curveSegments: 4
	});
	g.translate(0, 0, -t / 2);
	return g;
};

/** The lid's painted front: gold face, striped headdress, broad collar, a winged goddess, glyph columns. */
const lidPaint = () =>
	paint(128, 320, (g, w, h) => {
		const y = (t: number): number => h * (1 - t);
		g.fillStyle = '#1e2f5a';
		g.fillRect(0, 0, w, h);
		// headdress stripes, gold on lapis
		for (let i = 0; i < 12; i++) {
			g.fillStyle = i % 2 ? '#d8a838' : '#1e2f5a';
			g.fillRect(0, y(1) + i * 7, w, 7);
		}
		// the gold face
		g.fillStyle = '#e8b848';
		g.beginPath();
		g.ellipse(w / 2, y(0.88), 22, 28, 0, 0, TAU);
		g.fill();
		g.fillStyle = '#141010';
		for (const s of [-1, 1]) {
			g.beginPath();
			g.ellipse(w / 2 + s * 9, y(0.9), 5, 2.5, 0, 0, TAU);
			g.fill();
			g.fillRect(w / 2 + s * 9 - (s < 0 ? 8 : -2), y(0.9) - 1, 6, 2);
		}
		g.fillRect(w / 2 - 6, y(0.85), 12, 2);
		g.fillStyle = '#1e2f5a';
		g.fillRect(w / 2 - 3, y(0.82), 6, 14);
		// broad collar: rings of red, gold, turquoise
		for (const [r, c] of [
			[54, '#d8a838'],
			[46, '#b83a2a'],
			[38, '#2f9a8a'],
			[30, '#d8a838']
		] as [number, string][]) {
			g.fillStyle = c;
			g.beginPath();
			g.ellipse(w / 2, y(0.76), r, r * 0.5, 0, 0, Math.PI);
			g.fill();
		}
		// a winged goddess across the body
		g.fillStyle = '#b83a2a';
		g.beginPath();
		g.ellipse(w / 2, y(0.58), 7, 10, 0, 0, TAU);
		g.fill();
		for (const s of [-1, 1])
			for (let i = 0; i < 5; i++) {
				g.fillStyle = ['#2f9a8a', '#d8a838', '#b83a2a', '#2f9a8a', '#d8a838'][i];
				g.fillRect(s < 0 ? w / 2 - 60 : w / 2 + 6, y(0.6) + i * 5, 54, 4);
			}
		// glyph columns down the legs
		g.fillStyle = '#e8d8a8';
		g.fillRect(w / 2 - 9, y(0.48), 18, h * 0.44);
		g.fillStyle = '#141010';
		const r = rng(5);
		for (let i = 0; i < 12; i++) {
			const yy = y(0.47) + i * 11;
			if (r() < 0.5) g.fillRect(w / 2 - 5, yy, 10, 6);
			else {
				g.beginPath();
				g.ellipse(w / 2, yy + 3, 5, 3, 0, 0, TAU);
				g.fill();
			}
		}
		for (const s of [-1, 1])
			for (let i = 0; i < 6; i++) {
				g.fillStyle = i % 2 ? '#d8a838' : '#2f9a8a';
				g.fillRect(w / 2 + s * 26 - 10, y(0.45) + i * 20, 20, 12);
			}
	});

/** The coffin lid standing upright (its back to the wall), feet on a low step; front toward +z. */
export const coffinLid = (l = 0.82): Object3D => {
	const wood = painted('#1e2f5a', undefined, 0.5);
	const front = painted('#ffffff', lidPaint(), 0.45);
	const solid = new Mesh(coffinSolid(l, 0.06), wood);
	solid.castShadow = true;
	solid.receiveShadow = true;
	const face = new Mesh(coffinFace(l), front);
	face.position.z = 0.039;
	const lid = group([solid, face], [0, 0.04, 0]);
	lid.rotation.x = -0.06;
	return group([block([0.4, 0.04, 0.16], MUSE.stone(), [0, 0, 0.02], 0.01), lid]);
};

/** The mummy's linen: pale, banded. */
const linen = (): Material => fabric('#c2ae88');
let loose: Material | undefined;

/**
 * The open coffin trough on a bier, the mummy lying in it, head toward +x; a loose end of linen
 * hangs over the near (+z) edge at the hands: a `hide` stand-in plus the `wrap` anchor where it hangs.
 */
export const openCoffin = (l = 0.8): Object3D => {
	const lin = linen();
	const bier = MUSE.ebony();
	const trough = new Mesh(coffinSolid(l, 0.12), painted('#2c3c70', undefined, 0.5));
	trough.rotation.set(-Math.PI / 2, 0, -Math.PI / 2);
	trough.position.set(-l / 2, 0.36, 0);
	trough.castShadow = true;
	trough.receiveShadow = true;
	const rim = new Mesh(coffinSolid(l * 1.01, 0.012), gilt());
	rim.rotation.copy(trough.rotation);
	rim.position.set(-l / 2 - 0.004, 0.424, 0);
	// the mummy: banded linen, a head, crossed arms
	const body: Object3D[] = [];
	for (let i = 0; i < 9; i++) {
		const t = i / 8;
		const x = -l / 2 + 0.08 + t * (l - 0.2);
		const r = 0.05 + Math.sin(Math.min(1, t * 1.3) * Math.PI * 0.55) * 0.035;
		const b = mesh(ball(r, 10), lin, [x, 0.41 + r * 0.3, 0]);
		b.scale.set(1.3, 0.75, 1);
		body.push(b);
	}
	body.push(mesh(ball(0.055, 12), lin, [l / 2 - 0.08, 0.45, 0]));
	for (let i = 0; i < 10; i++)
		body.push(
			block(
				[0.01, 0.008, 0.15],
				painted('#9a8862', undefined, 0.9),
				[-l / 2 + 0.1 + i * 0.065, 0.462 + Math.sin(i) * 0.004, 0],
				0.001,
				i % 2 ? 0.3 : -0.3
			)
		);
	loose ??= tagged(lin, 'museum:wrap', 'hide', { label: 'Loose wrapping' });
	const hangAt: V3 = [0.05, 0.425, 0.175];
	return group([
		...[-1, 1].flatMap((sx) =>
			[-1, 1].map((sz) =>
				block([0.04, 0.3, 0.04], bier, [sx * (l / 2 - 0.06), 0, sz * 0.13], 0.006)
			)
		),
		block([l + 0.04, 0.03, 0.32], bier, [0, 0.27, 0], 0.008),
		trough,
		rim,
		...body,
		// the loose end, hanging still over the edge
		block([0.025, 0.11, 0.004], loose, [hangAt[0], hangAt[1] - 0.11, hangAt[2]], 0.001),
		anchor('wrap', { label: 'Loose wrapping' }, hangAt)
	]);
};

/** A canopic jar with an animal-head lid: `head` 0 human, 1 baboon, 2 jackal, 3 falcon. */
const canopic = (head: number, at: V3): Object3D => {
	const alabaster = ceramic('#e8dcc4');
	const lid = painted(['#d8a838', '#7a6a58', '#1a1614', '#4a5a7a'][head], undefined, 0.45);
	const parts: Object3D[] = [
		mesh(
			lathe(
				'm-canopic',
				[
					[0, 0],
					[0.03, 0],
					[0.042, 0.04],
					[0.04, 0.08],
					[0.03, 0.1],
					[0, 0.1]
				],
				14
			),
			alabaster
		),
		mesh(ball(0.03, 10), lid, [0, 0.12, 0])
	];
	if (head === 2)
		parts.push(
			...[-1, 1].map((s) => block([0.008, 0.03, 0.006], lid, [s * 0.014, 0.135, 0], 0.002))
		);
	if (head === 3 || head === 2)
		parts.push(block([0.016, 0.014, 0.03], lid, [0, 0.11, 0.025], 0.004));
	if (head === 1) parts.push(mesh(ball(0.02, 8), lid, [0, 0.11, 0.022]));
	return group(parts, at);
};

/** The four canopic jars on a gilt-edged stand (the jackal's place is empty: it lies smashed on the floor). */
export const canopicStand = (): Object3D =>
	group([
		block([0.36, 0.22, 0.14], painted('#3a2a1a', undefined, 0.6), [0, 0, 0], 0.01),
		block([0.38, 0.015, 0.16], gilt(), [0, 0.22, 0], 0.004),
		...[0, 1, 3].map((h, i) => canopic(h, [-0.12 + [0, 1, 3][i] * 0.08, 0.235, 0]))
	]);

/** The smashed canopic jar: shards and its jackal lid rolled away (story). */
export const smashedJar = (seed: number): Object3D => {
	const r = rng(seed);
	const alabaster = ceramic('#e8dcc4');
	return group([
		...Array.from({ length: 9 }, () => {
			const s = 0.012 + r() * 0.02;
			return block(
				[s, 0.004, s * 0.7],
				alabaster,
				[(r() - 0.5) * 0.18, 0, (r() - 0.5) * 0.14],
				0.002,
				r() * TAU
			);
		}),
		group(
			[canopic(2, [0, 0, 0])].map((j) => group([j.children[1], ...j.children.slice(2)])),
			[0.12, -0.09, 0.05]
		)
	]);
};

/** Anubis: a black jackal lying on a gilt shrine box with carrying poles; head toward +z. */
export const anubis = (): Object3D => {
	const black = painted('#141214', undefined, 0.25);
	const gold = gilt();
	const jackal = (parts: Object3D[]): Object3D => {
		const g = group(parts);
		g.scale.setScalar(1.35);
		g.position.y = -0.075;
		return g;
	};
	return group([
		block([0.22, 0.2, 0.34], gold, [0, 0, 0], 0.01),
		block([0.24, 0.02, 0.36], painted('#1e2f5a', undefined, 0.5), [0, 0.2, 0], 0.005),
		...[-1, 1].map((s) => {
			const pole = new Mesh(
				limb([s * 0.08, 0.06, -0.26], [s * 0.08, 0.06, 0.26], 0.01, 0.01, 6),
				gilt()
			);
			pole.castShadow = true;
			return pole;
		}),
		// the jackal, couchant, ears up
		jackal([
			mesh(rbox(0.1, 0.07, 0.22, 0.03), black, [0, 0.255, -0.02]),
			...[-1, 1].map((s) => block([0.025, 0.02, 0.1], black, [s * 0.035, 0.22, 0.12], 0.008)),
			mesh(rbox(0.06, 0.1, 0.06, 0.02), black, [0, 0.31, 0.09]),
			mesh(rbox(0.05, 0.05, 0.08, 0.02), black, [0, 0.36, 0.12]),
			block([0.025, 0.02, 0.06], black, [0, 0.335, 0.17], 0.008),
			...[-1, 1].map((s) => block([0.016, 0.06, 0.012], black, [s * 0.02, 0.38, 0.1], 0.004)),
			...[-1, 1].map((s) => mesh(ball(0.006, 6), gold, [s * 0.018, 0.37, 0.155])),
			block([0.012, 0.018, 0.12], black, [0, 0.23, -0.14], 0.004)
		])
	]);
};

/** A granite obelisk on a plinth, `h` tall, with a gilt pyramidion. */
export const obelisk = (h = 1.0): Object3D => {
	const granite = painted('#6a5a58', undefined, 0.45);
	const shaft = lathe(
		'm-obelisk',
		[
			[0, 0],
			[0.07, 0],
			[0.05, h - 0.08],
			[0, h - 0.08]
		],
		4
	);
	const s = mesh(shaft, granite, [0, 0.08, 0], Math.PI / 4);
	const top = mesh(
		lathe(
			'm-pyramid',
			[
				[0, 0],
				[0.05, 0],
				[0, 0.07],
				[0, 0.07]
			],
			4
		),
		gilt(),
		[0, h, 0],
		Math.PI / 4
	);
	return group([
		block([0.2, 0.08, 0.2], painted('#8a7a6a', undefined, 0.6), [0, 0, 0], 0.01),
		s,
		top
	]);
};

/** A painted stela in a dark frame, hung on a wall (front toward +z). */
export const stela = (w: number, h: number, seed: number): Object3D =>
	group([
		mesh(rbox(w + 0.04, h + 0.04, 0.03, 0.008), painted('#3a2a1a', undefined, 0.6), [0, h / 2, 0]),
		mesh(
			rbox(w, h, 0.004, 0.002),
			painted('#ffffff', glyphPanel(seed), 0.8),
			[0, h / 2, 0.016],
			0,
			false
		)
	]);

/** A table case of scarabs and amulets: a glass-topped box on a gilt-edged dark stand. */
export const scarabCase = (w: number, d: number, seed: number): Object3D => {
	const r = rng(seed);
	const stand = painted('#2a2014', undefined, 0.6);
	const bed = fabric('#e8dcc0');
	const hues = ['#2f9a8a', '#3a5aa8', '#d8a838', '#b83a2a'];
	const items = Array.from({ length: 10 }, (_, i) => {
		const m = mesh(ball(0.014, 8), ceramic(hues[Math.floor(r() * hues.length)]), [
			(-0.5 + ((i % 5) + 0.5) / 5) * (w - 0.08),
			0.36,
			(i < 5 ? -1 : 1) * d * 0.2
		]);
		m.scale.set(0.8, 0.45, 1.1);
		return m;
	});
	return group([
		block([w - 0.06, 0.3, d - 0.06], stand, [0, 0, 0], 0.01),
		block([w, 0.04, d], gilt(), [0, 0.3, 0], 0.006),
		block([w - 0.03, 0.004, d - 0.03], bed, [0, 0.34, 0], 0.001),
		...items,
		block([w, 0.08, d], caseGlass(), [0, 0.34, 0], 0.004)
	]);
};

/** A palm in a tall Egyptian-style jar (the room's greenery). */
export const potPalm = (seed: number): Object3D => {
	const r = rng(seed);
	const leafM = new MeshPhysicalMaterial({ color: '#3a6a3a', roughness: 0.5, side: 2 });
	return group([
		mesh(
			lathe(
				'm-palmjar',
				[
					[0, 0],
					[0.06, 0],
					[0.09, 0.12],
					[0.07, 0.22],
					[0.08, 0.24],
					[0, 0.24]
				],
				14
			),
			ceramic('#b8643a')
		),
		...Array.from({ length: 7 }, (_, i) => {
			const a = (i / 7) * TAU + r() * 0.4;
			const tip: V3 = [Math.cos(a) * 0.22, 0.42 + r() * 0.1, Math.sin(a) * 0.22];
			const frond = new Mesh(limb([0, 0.24, 0], tip, 0.004, 0.03, 4), leafM);
			frond.scale.set(1, 1, 0.25);
			return frond;
		})
	]);
};

/** A low granite step the cases stand on (a dais), `w` × `d`. */
export const dais = (w: number, d: number): Object3D =>
	mesh(slab(w, d, 0.03, 0.02), painted('#8a7a6a', undefined, 0.5));

/** A rod-and-ball guard rail for the coffin (keeps visitors back): rod posts and a brass rail. */
export const lowRail = (len: number): Object3D =>
	group([
		...[-1, 0, 1].map((k) => mesh(rod(0.006, 0.16, 6), MUSE.nickel(), [(k * len) / 2, 0, 0])),
		new Mesh(limb([-len / 2, 0.16, 0], [len / 2, 0.16, 0], 0.006, 0.006, 6), MUSE.nickel()),
		...[-1, 1].map((k) => mesh(ball(0.01, 6), MUSE.nickel(), [(k * len) / 2, 0.17, 0]))
	]);

/** A small limestone sphinx couchant on a granite plinth, head toward +x (a cast for the gallery). */
export const sphinx = (): Object3D => {
	const lime = painted('#d8c49a', undefined, 0.75);
	const stripe = painted('#3a4a7a', undefined, 0.6);
	return group([
		block([0.46, 0.12, 0.22], painted('#6a5a58', undefined, 0.45), [0, 0, 0], 0.01),
		mesh(rbox(0.3, 0.1, 0.14, 0.04), lime, [-0.03, 0.17, 0]),
		mesh(rbox(0.1, 0.06, 0.14, 0.02), lime, [-0.16, 0.15, 0]),
		...[-1, 1].map((s) => block([0.14, 0.03, 0.035], lime, [0.15, 0.12, s * 0.045], 0.01)),
		block([0.08, 0.13, 0.1], lime, [0.13, 0.15, 0], 0.02),
		mesh(ball(0.035, 10), lime, [0.15, 0.31, 0]),
		block([0.07, 0.08, 0.12], stripe, [0.13, 0.25, 0], 0.015),
		block([0.02, 0.02, 0.02], lime, [0.19, 0.3, 0], 0.005),
		block([0.1, 0.012, 0.012], lime, [-0.22, 0.13, 0.03], 0.004)
	]);
};
