/**
 * SPIKE-002 round 4 (throwaway): the doll shelf's case per theme. `shelf.ts` lays out the rows,
 * dolls, plates and hit areas; a `CaseStyle` builds the static case around them (into `k.frame`,
 * which is baked into one mesh per material afterwards), says what the shelf boards and front lips
 * are made of, adds per-row and per-place details, and sets the case's light.
 * - victorian: a French-polished mahogany bookcase, broken pediment, turned finials, bun feet.
 * - lodge: a painted Advent cabinet: red lacquer, a snowy gable with a gold star, a starry green
 *   inside, a garland with fairy lights and baubles over the cornice, fairy lights under each shelf.
 * - garden: a potting-shed rack: sage-painted weathered posts and slats, shiplap back, a snowy pent
 *   roof with icicles, two lit lanterns on iron brackets, standing on bricks.
 * - ship: a mahogany-and-brass specimen cabinet: riveted brass edges, a porthole onto the stars
 *   behind every doll, a pressure gauge on the crown and two glowing valve tubes.
 * - office: an oak-and-steel bookcase: black steel ladder frames, oak shelves, a warm white back, a
 *   potted plant and a stack of books on top.
 */
import {
	type BufferGeometry,
	CircleGeometry,
	ExtrudeGeometry,
	Group,
	type Material,
	Mesh,
	MeshPhysicalMaterial,
	type Object3D,
	Shape,
	SphereGeometry,
	type Texture,
	TorusGeometry,
	Vector2,
	type Vector3Tuple
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ball, ceramic, glow, iron, lathe, leaf, leafMat, painted, puffy } from './kit.ts';
import { dial, rng } from './textures.ts';
import { snowMat } from './ui-plates.ts';
import { boards, mahogany, starfield, starPoints, starry } from './ui-shelf-tex.ts';

/** What a case style builds with: the static frame, ownership, a rounded box maker, and the case's measures. */
export type CaseKit = {
	frame: Group;
	own: <T extends { dispose: () => void }>(x: T) => T;
	/** Geometry used only until the frame is baked. */
	temp: <G extends BufferGeometry>(g: G) => G;
	/** A rounded box (w × h × d, corner r) in the frame at `at`, casting shadows. */
	box: (w: number, h: number, d: number, r: number, m: Material, at: Vector3Tuple) => Mesh;
	/** A mesh of any geometry in the frame (or in `parent`) at `at`. */
	part: (g: BufferGeometry, m: Material, at: Vector3Tuple, parent?: Object3D) => Mesh;
	W: number;
	D: number;
	ROW: number;
	bodyTop: number;
	bodyBottom: number;
};

/** What the rows are made of, and optional details per row (`y` = shelf top) and per doll place. */
export type CaseParts = {
	board: Material;
	lip: Material;
	row?: (y: number) => void;
	place?: (x: number, y: number) => void;
};

/** One theme's case: its builder, the crest plate's scale and drop below the case top, and its light. */
export type CaseStyle = {
	build: (k: CaseKit) => CaseParts;
	crest: { scale: number; drop: number };
	light: {
		key: [string, number];
		hemi: [string, string, number];
		lamp: [string, number];
		env: number;
	};
};

/** A texture copy tiled `rx` × `ry`, owned by the shelf. */
const tile = (k: CaseKit, t: Texture, rx: number, ry: number): Texture => {
	const c = k.own(t.clone());
	c.repeat.set(rx, ry);
	c.needsUpdate = true;
	return c;
};

/** French-polished figured mahogany (shared texture set, tiled per part). */
const polisher = (k: CaseKit) => {
	const wood = mahogany(1847);
	k.own(wood.map);
	k.own(wood.bump);
	k.own(wood.rough);
	return (tint: string, repeat: [number, number]): MeshPhysicalMaterial =>
		k.own(
			new MeshPhysicalMaterial({
				color: tint,
				map: tile(k, wood.map, ...repeat),
				bumpMap: tile(k, wood.bump, ...repeat),
				bumpScale: 0.6,
				roughnessMap: tile(k, wood.rough, ...repeat),
				roughness: 0.55,
				clearcoat: 1,
				clearcoatRoughness: 0.14
			})
		);
};

/** Painted or natural boards as a material: `gloss` sets the clearcoat. */
const boarded = (
	k: CaseKit,
	t: { map: Texture; bump: Texture },
	repeat: [number, number],
	rough: number,
	gloss: number
): MeshPhysicalMaterial => {
	k.own(t.map);
	k.own(t.bump);
	return k.own(
		new MeshPhysicalMaterial({
			map: tile(k, t.map, ...repeat),
			bumpMap: tile(k, t.bump, ...repeat),
			bumpScale: 0.4,
			roughness: rough,
			clearcoat: gloss,
			clearcoatRoughness: 0.2
		})
	);
};

const phys = (k: CaseKit, o: ConstructorParameters<typeof MeshPhysicalMaterial>[0]) =>
	k.own(new MeshPhysicalMaterial(o));

/** An extruded outline in the xy plane, `t` deep, centered on z. */
const extrude = (
	k: CaseKit,
	pts: [number, number][],
	t: number,
	bevel = 0.012
): ExtrudeGeometry => {
	const g = new ExtrudeGeometry(new Shape(pts.map(([x, y]) => new Vector2(x, y))), {
		depth: t,
		bevelEnabled: true,
		bevelSize: bevel,
		bevelThickness: bevel,
		bevelSegments: 2
	});
	g.translate(0, 0, -t / 2);
	return k.temp(g);
};

/* ---------- Victorian ---------- */

const victorian: CaseStyle = {
	crest: { scale: 1.5, drop: 0.18 },
	light: {
		key: ['#ffd9a8', 2.6],
		hemi: ['#fff0dc', '#3a2216', 0.7],
		lamp: ['#ffcf8a', 3.5],
		env: 0.22
	},
	build: (k) => {
		const { W, D, bodyTop, bodyBottom } = k;
		const polish = polisher(k);
		const carcass = polish('#ffffff', [0.5, 1.2]);
		const inside = polish('#c79a86', [1.4, 1]);
		const trim = polish('#b88a70', [0.3, 0.3]);
		const brass = phys(k, { color: '#d9a94e', metalness: 1, roughness: 0.3, clearcoat: 0.4 });
		const bodyH = bodyTop - bodyBottom;
		const bodyY = (bodyTop + bodyBottom) / 2;
		// carcass: back boards, sides with a moulded front edge
		for (let i = 0; i < 5; i++)
			k.box(W / 5 - 0.01, bodyH, 0.05, 0.01, inside, [-W / 2 + (i + 0.5) * (W / 5), bodyY, -D / 2]);
		for (const s of [-1, 1]) {
			k.box(0.12, bodyH + 0.08, D, 0.02, carcass, [s * (W / 2 + 0.03), bodyY, 0]);
			k.box(0.07, bodyH + 0.08, 0.07, 0.03, trim, [s * (W / 2 + 0.03), bodyY, D / 2 + 0.01]);
		}
		// cornice: a stepped moulding, a frieze, and a broken pediment with a turned finial each side
		const corniceY = bodyTop + 0.05;
		k.box(W + 0.24, 0.1, D + 0.1, 0.03, carcass, [0, corniceY, 0.02]);
		k.box(W + 0.34, 0.06, D + 0.18, 0.025, trim, [0, corniceY + 0.08, 0.04]);
		k.box(W + 0.42, 0.05, D + 0.24, 0.02, carcass, [0, corniceY + 0.135, 0.05]);
		const arch = new Shape();
		arch.absarc(0, 0, 0.55, 0.18, Math.PI - 0.18, false);
		arch.absarc(0, 0, 0.42, Math.PI - 0.2, 0.2, true);
		const pediment = k.temp(
			new ExtrudeGeometry(arch, {
				depth: 0.12,
				bevelEnabled: true,
				bevelSize: 0.015,
				bevelThickness: 0.015,
				bevelSegments: 2,
				curveSegments: 24
			})
		);
		k.part(pediment, carcass, [0, corniceY + 0.06, D / 2 - 0.1]);
		const turned = lathe(
			'ui-finial',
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
			],
			24
		);
		for (const s of [-1, 1])
			k.part(turned, trim, [s * (W / 2 + 0.06), corniceY + 0.16, D / 2 - 0.02]);
		// plinth on four bun feet
		k.box(W + 0.3, 0.14, D + 0.14, 0.03, carcass, [0, bodyBottom - 0.07, 0.02]);
		k.box(W + 0.2, 0.05, D + 0.08, 0.02, trim, [0, bodyBottom - 0.165, 0.02]);
		const bun = k.temp(new SphereGeometry(0.08, 20, 12));
		for (const sx of [-1, 1])
			for (const sz of [-1, 1]) {
				const f = k.part(bun, carcass, [
					sx * (W / 2 + 0.02),
					bodyBottom - 0.24,
					sz * (D / 2 - 0.04)
				]);
				f.scale.y = 0.75;
				f.castShadow = false;
			}
		// two brass screws hold each nameplate
		const screw = lathe(
			'ui-screw',
			[
				[0, 0],
				[0.018, 0],
				[0.018, 0.01],
				[0, 0.01]
			],
			12
		);
		return {
			board: carcass,
			lip: trim,
			place: (x, y) => {
				for (const sx of [-1, 1]) {
					const sc = k.part(screw, brass, [x + sx * 0.5, y - 0.045, D / 2 + 0.015]);
					sc.rotation.x = Math.PI / 2;
				}
			}
		};
	}
};

/* ---------- Christmas lodge ---------- */

/** Points along a hanging swag from (x0, y) to (x1, y) that sags `sag` in the middle. */
const swag = (x0: number, x1: number, y: number, sag: number, n: number): [number, number][] =>
	Array.from({ length: n + 1 }, (_, i) => {
		const t = i / n;
		return [x0 + (x1 - x0) * t, y - sag * 4 * t * (1 - t)];
	});

const lodge: CaseStyle = {
	crest: { scale: 1.35, drop: 0.2 },
	light: {
		key: ['#ffd8a8', 2.4],
		hemi: ['#fff0dc', '#3a1a14', 0.7],
		lamp: ['#ffc27a', 3.8],
		env: 0.2
	},
	build: (k) => {
		const { W, D, bodyTop, bodyBottom } = k;
		const r = rng(1224);
		const red = boarded(k, boards(11, '#a3271f', '#5e100c', 5), [0.5, 1], 0.5, 1);
		const green = phys(k, {
			color: '#2a4a35',
			roughness: 0.5,
			clearcoat: 0.6,
			clearcoatRoughness: 0.2
		});
		const back = phys(k, { map: k.own(starry(7, '#24402f', '#e2b553')), roughness: 0.7 });
		(back.map as Texture).repeat.set(2, 3.5);
		const pine = boarded(k, boards(12, '#dcbd8c', '#9a7448', 3), [1, 0.4], 0.55, 0.5);
		const gold = phys(k, { color: '#d9a94a', metalness: 1, roughness: 0.3 });
		const fir = phys(k, { color: '#1f4a2a', roughness: 0.65, sheen: 1, sheenColor: '#4f8a55' });
		const fairy = glow('#fff1c8', '#ffb84a', 3);
		const bauble = ceramic('#c4161c');
		const bodyH = bodyTop - bodyBottom;
		const bodyY = (bodyTop + bodyBottom) / 2;
		// carcass: starry green back, red sides with a green front edge and a gold line
		k.box(W, bodyH, 0.05, 0.01, back, [0, bodyY, -D / 2]);
		for (const s of [-1, 1]) {
			k.box(0.12, bodyH + 0.08, D, 0.02, red, [s * (W / 2 + 0.03), bodyY, 0]);
			k.box(0.08, bodyH + 0.08, 0.07, 0.03, green, [s * (W / 2 + 0.03), bodyY, D / 2 + 0.01]);
			k.box(0.014, bodyH - 0.1, 0.01, 0.004, gold, [s * (W / 2 + 0.03), bodyY, D / 2 + 0.05]);
		}
		// cornice and a snowy gable roof with a gold star
		const corniceY = bodyTop + 0.05;
		k.box(W + 0.24, 0.1, D + 0.1, 0.03, green, [0, corniceY, 0.02]);
		k.box(W + 0.34, 0.05, D + 0.16, 0.02, red, [0, corniceY + 0.075, 0.03]);
		const pitch = 0.3;
		const half = W / 2 + 0.24;
		const rise = half * Math.tan(pitch);
		const eaves = corniceY + 0.1;
		const gable = extrude(
			k,
			[
				[-half + 0.12, 0],
				[half - 0.12, 0],
				[0, rise - 0.05]
			],
			0.06,
			0.01
		);
		k.part(gable, green, [0, eaves, D / 2 - 0.02]);
		const len = half / Math.cos(pitch) + 0.04;
		for (const s of [-1, 1]) {
			const roof = new Group();
			roof.position.set((s * half) / 2, eaves + rise / 2 + 0.03, 0.02);
			roof.rotation.z = -s * pitch;
			k.frame.add(roof);
			k.part(k.temp(new RoundedBoxGeometry(len, 0.06, D + 0.26, 2, 0.02)), red, [0, 0, 0], roof);
			k.part(puffy(len - 0.04, 0.05, D + 0.24, 0.02, 0.9), snowMat(), [0, 0.05, 0], roof);
		}
		k.part(extrude(k, starPoints(0, 0, 0.13, 0.055), 0.03, 0.008), gold, [
			0,
			eaves + rise + 0.16,
			D / 2
		]);
		// two garland swags under the cornice with fairy lights and baubles
		const gy = corniceY - 0.03;
		const gz = D / 2 + 0.1;
		const needles = ball(0.05, 8);
		const light = ball(0.022, 8);
		for (const [x0, x1] of [
			[-W / 2 - 0.08, 0],
			[0, W / 2 + 0.08]
		]) {
			const pts = swag(x0, x1, gy, 0.17, 20);
			pts.forEach(([x, y], i) => {
				k.part(needles, fir, [
					x + (r() - 0.5) * 0.03,
					y + (r() - 0.5) * 0.03,
					gz + (r() - 0.5) * 0.03
				]);
				if (i % 3 === 1) k.part(light, fairy, [x, y - 0.03, gz + 0.045]);
			});
			const [mx, my] = pts[10];
			k.part(ball(0.045, 12), bauble, [mx, my - 0.1, gz + 0.02]);
		}
		for (const s of [-1, 1]) k.part(ball(0.05, 12), bauble, [s * (W / 2 + 0.06), gy - 0.1, gz]);
		// plinth on four block feet
		k.box(W + 0.3, 0.14, D + 0.14, 0.03, red, [0, bodyBottom - 0.07, 0.02]);
		k.box(W + 0.2, 0.05, D + 0.08, 0.02, green, [0, bodyBottom - 0.165, 0.02]);
		for (const sx of [-1, 1])
			for (const sz of [-1, 1])
				k.box(0.14, 0.1, 0.14, 0.02, green, [
					sx * (W / 2 + 0.02),
					bodyBottom - 0.24,
					sz * (D / 2 - 0.04)
				]);
		return {
			board: pine,
			lip: green,
			// a string of fairy lights under every shelf's front edge
			row: (y) => {
				for (let i = 0; i < 9; i++) {
					const x = -W / 2 + 0.14 + (i * (W - 0.28)) / 8;
					k.part(light, fairy, [x, y - 0.1 - Math.sin((i / 8) * Math.PI) * 0.03, D / 2 + 0.02]);
				}
			}
		};
	}
};

/* ---------- Christmas garden ---------- */

const garden: CaseStyle = {
	crest: { scale: 1.3, drop: 0.2 },
	light: {
		key: ['#dfe6ff', 2.1],
		hemi: ['#e4ecf7', '#2a2a30', 0.75],
		lamp: ['#ffb45a', 4.2],
		env: 0.2
	},
	build: (k) => {
		const { W, D, bodyTop, bodyBottom } = k;
		const r = rng(2512);
		const sage = boarded(k, boards(21, '#8a9e87', '#56685a', 2, 0.8), [0.3, 1], 0.85, 0);
		const shiplap = boarded(k, boards(22, '#c8bf9f', '#8f845f', 6, 0.4, true), [1, 1], 0.85, 0);
		const pine = boarded(k, boards(23, '#cdb68c', '#8f7450', 3, 0.3), [1, 0.4], 0.8, 0.1);
		const brick = painted('#a85a3a', undefined, 0.9);
		const lamp = glow('#ffe2a0', '#ffae3c', 2.6);
		const ice = phys(k, { color: '#dcefff', roughness: 0.08, clearcoat: 1 });
		const bodyH = bodyTop - bodyBottom;
		const bodyY = (bodyTop + bodyBottom) / 2;
		// shiplap back, four posts, three slats down each open side
		k.box(W, bodyH, 0.05, 0.01, shiplap, [0, bodyY, -D / 2]);
		for (const sx of [-1, 1]) {
			for (const sz of [-1, 1])
				k.box(0.1, bodyH + 0.12, 0.1, 0.015, sage, [
					sx * (W / 2 + 0.03),
					bodyY + 0.02,
					sz * (D / 2 - 0.03)
				]);
			for (let i = 0; i < 3; i++)
				k.box(0.04, 0.12, D - 0.1, 0.01, sage, [sx * (W / 2 + 0.03), bodyTop - 0.4 - i * 1.6, 0]);
		}
		// a header beam and a snowy pent roof sloping to the front, icicles along its edge
		k.box(W + 0.3, 0.12, 0.1, 0.015, sage, [0, bodyTop + 0.02, D / 2 - 0.03]);
		k.box(W + 0.3, 0.4, 0.1, 0.015, sage, [0, bodyTop + 0.16, -D / 2 + 0.03]);
		const tilt = 0.32;
		const roof = new Group();
		roof.position.set(0, bodyTop + 0.22, 0.02);
		roof.rotation.x = tilt;
		k.frame.add(roof);
		const depth = D + 0.4;
		k.part(k.temp(new RoundedBoxGeometry(W + 0.5, 0.06, depth, 2, 0.02)), sage, [0, 0, 0], roof);
		k.part(puffy(W + 0.46, 0.08, depth - 0.04, 0.03, 0.9), snowMat(), [0, 0.06, 0], roof);
		for (let x = -W / 2 - 0.15; x <= W / 2 + 0.15; x += 0.1 + r() * 0.05) {
			const l = 0.05 + r() * 0.12;
			const cone = lathe(
				`ui-icicle${l.toFixed(3)}`,
				[
					[0, -l],
					[0.016, -0.01],
					[0.02, 0],
					[0, 0]
				],
				6
			);
			const ic = k.part(cone, ice, [x, -0.02, depth / 2 - 0.02], roof);
			ic.rotation.x = -tilt;
			ic.castShadow = false;
		}
		// two lanterns on iron brackets at the front corners
		for (const s of [-1, 1]) {
			const x = s * (W / 2 + 0.03);
			const z = D / 2 + 0.2;
			k.box(0.03, 0.03, 0.26, 0.008, iron(), [x, bodyTop - 0.05, D / 2 + 0.08]);
			k.box(0.014, 0.1, 0.014, 0.004, iron(), [x, bodyTop - 0.1, z]);
			const y = bodyTop - 0.32;
			k.part(
				lathe(
					'ui-lantern-cap',
					[
						[0, 0],
						[0.11, 0],
						[0.02, 0.09],
						[0, 0.1]
					],
					4
				),
				iron(),
				[x, y + 0.11, z]
			).rotation.y = Math.PI / 4;
			k.box(0.13, 0.17, 0.13, 0.01, lamp, [x, y, z]);
			for (const cx of [-1, 1])
				for (const cz of [-1, 1])
					k.box(0.02, 0.2, 0.02, 0.004, iron(), [x + cx * 0.07, y, z + cz * 0.07]);
			k.box(0.17, 0.03, 0.17, 0.008, iron(), [x, y - 0.1, z]);
		}
		// a plank base on bricks, with snow along its front
		k.box(W + 0.3, 0.12, D + 0.14, 0.02, sage, [0, bodyBottom - 0.06, 0.02]);
		k.part(puffy(W + 0.1, 0.03, 0.08, 0.012, 0.9), snowMat(), [0, bodyBottom - 0.0, D / 2 + 0.05]);
		for (const sx of [-1, 1])
			for (const sz of [-1, 1])
				k.box(0.22, 0.13, 0.12, 0.01, brick, [
					sx * (W / 2 - 0.05),
					bodyBottom - 0.185,
					sz * (D / 2 - 0.08)
				]);
		const nail = ball(0.014, 8);
		return {
			board: pine,
			lip: sage,
			place: (x, y) => {
				for (const sx of [-1, 1]) k.part(nail, iron(), [x + sx * 0.5, y - 0.045, D / 2 + 0.02]);
			}
		};
	}
};

/* ---------- Ether-ship ---------- */

const ship: CaseStyle = {
	crest: { scale: 1.3, drop: 0.2 },
	light: {
		key: ['#ffd9a8', 2.4],
		hemi: ['#e8eeff', '#20140e', 0.6],
		lamp: ['#ffb35a', 3.6],
		env: 0.26
	},
	build: (k) => {
		const { W, D, ROW, bodyTop, bodyBottom } = k;
		const polish = polisher(k);
		const carcass = polish('#ffffff', [0.5, 1.2]);
		const inside = polish('#a8806e', [1.4, 1]);
		const brass = phys(k, { color: '#d7ab58', metalness: 1, roughness: 0.28, clearcoat: 0.3 });
		const rivet = phys(k, { color: '#b88a3e', metalness: 1, roughness: 0.25 });
		const valve = glow('#ffd08a', '#ff9a2a', 2.2);
		const stars = k.own(starfield(4044));
		const space = phys(k, {
			color: '#000000',
			emissive: '#ffffff',
			emissiveMap: stars,
			emissiveIntensity: 1,
			roughness: 0.12,
			clearcoat: 1,
			clearcoatRoughness: 0.05
		});
		const face = phys(k, { map: k.own(dial()), roughness: 0.4, clearcoat: 1 });
		const bodyH = bodyTop - bodyBottom;
		const bodyY = (bodyTop + bodyBottom) / 2;
		const stud = ball(0.016, 8);
		// carcass: mahogany, brass edge strips studded with rivets
		k.box(W, bodyH, 0.05, 0.01, inside, [0, bodyY, -D / 2]);
		for (const s of [-1, 1]) {
			k.box(0.12, bodyH + 0.08, D, 0.02, carcass, [s * (W / 2 + 0.03), bodyY, 0]);
			k.box(0.08, bodyH + 0.08, 0.05, 0.012, brass, [s * (W / 2 + 0.03), bodyY, D / 2 + 0.01]);
			for (let y = bodyBottom + 0.1; y < bodyTop; y += 0.24)
				k.part(stud, rivet, [s * (W / 2 + 0.03), y, D / 2 + 0.04]);
		}
		// cornice with a brass band; a pressure gauge on a pedestal, a valve tube at each end
		const corniceY = bodyTop + 0.05;
		k.box(W + 0.24, 0.1, D + 0.1, 0.03, carcass, [0, corniceY, 0.02]);
		k.box(W + 0.3, 0.035, D + 0.14, 0.012, brass, [0, corniceY + 0.068, 0.03]);
		k.box(W + 0.38, 0.05, D + 0.2, 0.02, carcass, [0, corniceY + 0.11, 0.04]);
		for (let x = -W / 2 - 0.1; x <= W / 2 + 0.1; x += 0.2)
			k.part(stud, rivet, [x, corniceY + 0.068, D / 2 + 0.1]);
		k.box(0.5, 0.2, 0.3, 0.03, carcass, [0, corniceY + 0.235, 0]);
		const gy = corniceY + 0.52;
		const gz = 0.02;
		const housing = k.part(
			lathe(
				'ui-gauge',
				[
					[0, 0],
					[0.23, 0],
					[0.24, 0.02],
					[0.24, 0.12],
					[0, 0.12]
				],
				28
			),
			brass,
			[0, gy, gz - 0.06]
		);
		housing.rotation.x = Math.PI / 2;
		const dialFace = k.part(k.temp(new CircleGeometry(0.2, 32)), face, [0, gy, gz + 0.065]);
		dialFace.castShadow = false;
		k.part(k.temp(new TorusGeometry(0.205, 0.03, 10, 32)), brass, [0, gy, gz + 0.07]);
		for (const s of [-1, 1]) {
			const x = s * (W / 2 + 0.06);
			const y = corniceY + 0.135;
			k.part(
				lathe(
					'ui-socket',
					[
						[0, 0],
						[0.085, 0],
						[0.085, 0.05],
						[0.06, 0.07],
						[0, 0.07]
					],
					16
				),
				brass,
				[x, y, D / 2 - 0.05]
			);
			k.part(
				lathe(
					'ui-tube',
					[
						[0, 0],
						[0.055, 0],
						[0.062, 0.08],
						[0.058, 0.2],
						[0.03, 0.26],
						[0.012, 0.29],
						[0, 0.29]
					],
					16
				),
				valve,
				[x, y + 0.07, D / 2 - 0.05]
			).castShadow = false;
		}
		// plinth with a brass band on four brass ball feet
		k.box(W + 0.3, 0.14, D + 0.14, 0.03, carcass, [0, bodyBottom - 0.07, 0.02]);
		k.box(W + 0.24, 0.04, D + 0.1, 0.015, brass, [0, bodyBottom - 0.16, 0.02]);
		for (const sx of [-1, 1])
			for (const sz of [-1, 1])
				k.part(ball(0.075, 16), brass, [
					sx * (W / 2 + 0.02),
					bodyBottom - 0.24,
					sz * (D / 2 - 0.04)
				]);
		const ring = k.temp(new TorusGeometry(0.5, 0.045, 10, 40));
		const glass = k.temp(new CircleGeometry(0.5, 40));
		const bolt = ball(0.018, 8);
		return {
			board: carcass,
			lip: brass,
			// a porthole onto the stars behind every doll, bolted in a brass ring
			place: (x, y) => {
				const cy = y + ROW * 0.5;
				const z = -D / 2 + 0.04;
				k.part(glass, space, [x, cy, z]).castShadow = false;
				k.part(ring, brass, [x, cy, z + 0.01]);
				for (let i = 0; i < 8; i++) {
					const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
					k.part(bolt, rivet, [x + Math.cos(a) * 0.5, cy + Math.sin(a) * 0.5, z + 0.05]);
				}
				for (const sx of [-1, 1]) k.part(stud, rivet, [x + sx * 0.5, y - 0.045, D / 2 + 0.02]);
			}
		};
	}
};

/* ---------- Office ---------- */

const office: CaseStyle = {
	crest: { scale: 1.3, drop: 0.2 },
	light: {
		key: ['#fff4e6', 2.4],
		hemi: ['#f4f6ff', '#4a4036', 0.8],
		lamp: ['#fff0d8', 2.6],
		env: 0.3
	},
	build: (k) => {
		const { W, D, ROW, bodyTop, bodyBottom } = k;
		const oak = boarded(k, boards(31, '#d8bb8f', '#a98258', 3), [1, 0.4], 0.5, 0.3);
		const steel = phys(k, { color: '#1d1e21', metalness: 0.6, roughness: 0.45 });
		const back = painted('#ebe7de', undefined, 0.8);
		const bodyH = bodyTop - bodyBottom;
		const bodyY = (bodyTop + bodyBottom) / 2;
		// warm white back panel, an oak top, two black steel ladder frames standing on short legs
		k.box(W, bodyH, 0.04, 0.008, back, [0, bodyY, -D / 2]);
		k.box(W + 0.16, 0.06, D + 0.02, 0.012, oak, [0, bodyTop + 0.03, 0]);
		const legs = 0.22;
		for (const sx of [-1, 1]) {
			const x = sx * (W / 2 + 0.04);
			for (const sz of [-1, 1])
				k.box(0.04, bodyH + legs + 0.06, 0.04, 0.008, steel, [
					x,
					bodyY - legs / 2 + 0.03,
					sz * (D / 2 - 0.02)
				]);
			for (let i = 0; i <= 3; i++)
				k.box(0.03, 0.03, D - 0.04, 0.006, steel, [x, bodyTop - i * ROW - 0.035, 0]);
		}
		// on top: a potted plant and a stack of books
		const potX = W / 2 - 0.4;
		const topY = bodyTop + 0.06;
		k.part(
			lathe(
				'ui-pot',
				[
					[0, 0],
					[0.11, 0],
					[0.14, 0.2],
					[0.13, 0.21],
					[0, 0.21]
				],
				20
			),
			ceramic('#f1efe9'),
			[potX, topY, -0.02]
		);
		const r = rng(3131);
		for (let i = 0; i < 9; i++) {
			const turn = new Group();
			turn.position.set(potX, topY + 0.2, -0.02);
			turn.rotation.set(0, (i / 9) * Math.PI * 2 + r() * 0.3, 0.5 + r() * 0.6);
			k.frame.add(turn);
			k.part(leaf(0.28 + r() * 0.1, 0.09, 0.35), leafMat('#3f7a44'), [0, 0, 0], turn);
		}
		let stack = topY;
		for (const [c, h, w] of [
			['#c7553b', 0.07, 0.5],
			['#2f4f6f', 0.06, 0.46],
			['#d9c9a3', 0.08, 0.42]
		] as [string, number, number][]) {
			k.box(w, h, 0.36, 0.01, painted(c, undefined, 0.6), [-W / 2 + 0.5, stack + h / 2, -0.02]);
			stack += h;
		}
		return { board: oak, lip: steel };
	}
};

/** The cases by theme id. */
export const CASES: Record<string, CaseStyle> = {
	victorian,
	snow: lodge,
	garden,
	space: ship,
	office
};
