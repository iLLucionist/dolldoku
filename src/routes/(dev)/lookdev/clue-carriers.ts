/**
 * SPIKE-012 (throwaway): the clue carriers. Seven per theme (the manor, the haunted house, the
 * ryokan), no two alike: a sealed letter, a pocket watch, a cigar case, a glove, a dusty hand mirror,
 * a pipe, a torn photograph; spirit slates, a planchette, boot prints, a music box, a sampler, a
 * glass negative, a headstone; a knotted letter, an ema, a fan, a hairpin, a steamed mirror, a poem
 * slip on a wind chime, a seal. Each builds a model for the house (origin at its bottom centre) and a
 * fresh one for the inspect view, held with its readable face up (+y), with its interaction
 * (`Act`): open, untie, join, hold to the light, wipe. Placement is the caller's (`clue-variety.ts`).
 */
import {
	type BufferGeometry,
	CircleGeometry,
	Color,
	DoubleSide,
	Group,
	Mesh,
	MeshStandardMaterial,
	type Object3D,
	PlaneGeometry,
	PointLight,
	RingGeometry,
	Shape,
	ShapeGeometry,
	type Texture,
	TorusGeometry
} from 'three';
import {
	ball,
	block,
	brass,
	ceramic,
	fabric,
	gilt,
	glass,
	group,
	lathe,
	leather,
	mesh,
	painted,
	plate,
	puffy,
	rod
} from './kit.ts';
import type { ClueSide } from './search-case.ts';
import type { Act, InspectSpec } from './search-inspect.ts';
import { envelopeFaces, letterFaces, tex } from './search-paper.ts';
import * as F from './clue-faces.ts';

/** What a carrier builds: the house's model, a fresh inspect model, and how the house shows it done. */
export type Built = {
	world: Group;
	inspect: () => InspectSpec;
	/** After the clue is found: show the world model in its done state (opened, wiped…). */
	settle?: () => void;
};

/** A clue carrier: what it is, what you do with it, and how it is built. */
export type Carrier = {
	key: string;
	name: string;
	/** The inspect card's line. */
	line: string;
	/** The gallery's tag: the interaction, the look, the placement. */
	how: string;
	/** Where it is read: its face, its back, or once the interaction is done. */
	side: ClueSide;
	build: () => Built;
};

const PI = Math.PI;

/**
 * Wood for the carriers: satin, not the kit's lacquer. (The lacquer's clearcoat mirrors the inspect
 * view's bright room on a face turned to the viewer, and the wood reads grey.)
 */
const woodM = (color: string) => painted(color, undefined, 0.6);

// ── helpers ───────────────────────────────────────────────────────────────────────────────────

/** A textured flat decal lying face up at height `y` (u along +x, v along −z: upright in inspect). */
const decal = (
	w: number,
	d: number,
	map: Texture,
	y: number,
	opts: { transparent?: boolean; rough?: number; down?: boolean } = {}
): Mesh => {
	const m = new Mesh(
		new PlaneGeometry(w, d),
		new MeshStandardMaterial({
			map,
			roughness: opts.rough ?? 0.85,
			transparent: !!opts.transparent,
			depthWrite: !opts.transparent,
			polygonOffset: true,
			polygonOffsetFactor: -2
		})
	);
	m.rotation.x = opts.down ? PI / 2 : -PI / 2;
	m.position.y = y;
	// a face-down decal reads upright once the thing is turned over sideways
	if (opts.down) {
		map.center.set(0.5, 0.5);
		map.rotation = PI;
	}
	m.receiveShadow = true;
	return m;
};

/** An upright decal facing +z (or −z with `back`), centre at (0, y, z). */
const sign = (w: number, h: number, map: Texture, y: number, z: number, back = false): Mesh => {
	const m = new Mesh(
		new PlaneGeometry(w, h),
		new MeshStandardMaterial({ map, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2 })
	);
	m.position.set(0, y, z);
	if (back) m.rotation.y = PI;
	m.receiveShadow = true;
	return m;
};

/** A flat shape (outline in xz, as [x, z]) with 0–1 uvs over its bounds, lying face up at y. */
const shapeDecal = (pts: [number, number][], map: Texture, y: number, down = false): Mesh => {
	const s = new Shape();
	pts.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z)));
	const g: BufferGeometry = new ShapeGeometry(s, 8);
	g.computeBoundingBox();
	const b = g.boundingBox!;
	const uv = g.attributes.uv;
	const p = g.attributes.position;
	for (let i = 0; i < uv.count; i++)
		uv.setXY(
			i,
			(p.getX(i) - b.min.x) / (b.max.x - b.min.x),
			(p.getY(i) - b.min.y) / (b.max.y - b.min.y)
		);
	const m = new Mesh(
		g,
		new MeshStandardMaterial({ map, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 })
	);
	m.rotation.x = down ? PI / 2 : -PI / 2;
	m.position.y = y;
	if (down) {
		map.center.set(0.5, 0.5);
		map.rotation = PI;
	}
	return m;
};

/** Turns an upright model (its face toward +z) to lie face up, for the inspect view. */
const faceUp = (o: Object3D): Group => {
	const g = new Group();
	o.rotation.x = -PI / 2;
	g.add(o);
	return g;
};

/** A heart-ish outline (the planchette), its point toward −z (away, as it moves). */
const heart = (w: number, d: number): [number, number][] =>
	Array.from({ length: 28 }, (_, i) => {
		const t = (i / 28) * PI * 2;
		const x = Math.sin(t) ** 3;
		const z = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16;
		return [x * w * 0.5, z * d * 0.5] as [number, number];
	});

/**
 * A wipeable film over a face: a canvas texture whose pixels a wipe rubs away. `wipe(u, v)` clears
 * a soft spot and returns how much of the film is gone (0–1, within the ellipse if `round`).
 */
const wipeable = (
	c: HTMLCanvasElement,
	round: boolean
): { texture: Texture; wipe: (u: number, v: number) => number } => {
	const texture = tex(c);
	const g = c.getContext('2d', { willReadFrequently: true })!;
	const { width: W, height: H } = c;
	const R = Math.min(W, H) * 0.15;
	let n = 0;
	let clear = 0;
	const measure = (): number => {
		const px = g.getImageData(0, 0, W, H).data;
		let all = 0;
		let gone = 0;
		for (let y = 4; y < H; y += 8)
			for (let x = 4; x < W; x += 8) {
				if (round && ((x / W - 0.5) ** 2 + (y / H - 0.5) ** 2) * 4 > 0.85) continue;
				all++;
				if (px[(y * W + x) * 4 + 3] < 60) gone++;
			}
		return all ? gone / all : 1;
	};
	const wipe = (u: number, v: number): number => {
		const x = u * W;
		const y = (1 - v) * H;
		g.globalCompositeOperation = 'destination-out';
		const grad = g.createRadialGradient(x, y, 0, x, y, R);
		grad.addColorStop(0, 'rgba(0,0,0,1)');
		grad.addColorStop(0.6, 'rgba(0,0,0,0.8)');
		grad.addColorStop(1, 'rgba(0,0,0,0)');
		g.fillStyle = grad;
		g.fillRect(x - R, y - R, R * 2, R * 2);
		g.globalCompositeOperation = 'source-over';
		texture.needsUpdate = true;
		if (++n % 3 === 0) clear = measure();
		return clear;
	};
	return { texture, wipe };
};

/** The film's mesh: a transparent plane (or disc) over the face, shared by the house and inspect. */
const filmMesh = (
	geo: BufferGeometry,
	map: Texture,
	at: [number, number, number],
	upright: boolean
): Mesh => {
	const m = new Mesh(
		geo,
		new MeshStandardMaterial({
			map,
			transparent: true,
			depthWrite: false,
			roughness: 0.95,
			polygonOffset: true,
			polygonOffsetFactor: -4
		})
	);
	m.position.set(...at);
	if (!upright) m.rotation.x = -PI / 2;
	return m;
};

/** A simple animated act. */
const anim = (verb: string, apply: (k: number) => void, ms = 800): Act => ({
	kind: 'anim',
	verb,
	apply,
	ms
});

/** A smooth 0–1 ramp of k between a and b. */
const ramp = (k: number, a: number, b: number): number =>
	Math.min(1, Math.max(0, (k - a) / (b - a)));

// ── the manor ─────────────────────────────────────────────────────────────────────────────────

/** The sealed letter: the envelope seal-side up; break the seal, the letter slides out. */
const sealedLetter: Carrier = {
	key: 'sealed-letter',
	name: 'A sealed letter',
	line: 'On the library floor this morning, in a pool of sunlight. Sealed in red wax, addressed to you.',
	how: 'open: break the seal · paper and red wax · on the floor, in a sunbeam',
	side: 'act',
	build: () => {
		const make = () => {
			const ef = envelopeFaces();
			const paperM = new MeshStandardMaterial({ color: '#ece0c6', roughness: 0.9 });
			const body = mesh(
				// the address side down: the back, with its flap, is what you see
				new PlaneGeometry(0.27, 0.18).rotateX(-PI / 2).translate(0, 0.004, 0),
				paperM,
				[0, 0, 0],
				0,
				false
			);
			const front = decal(0.27, 0.18, ef.front, 0.0005, { down: true });
			// the flap: a triangle hinged on the far edge, the wax seal at its point
			const flap = new Group();
			flap.position.set(0, 0.006, -0.09);
			const fs = new Shape();
			fs.moveTo(-0.135, 0);
			fs.lineTo(0.135, 0);
			fs.lineTo(0, 0.11);
			fs.closePath();
			const flapMesh = new Mesh(
				new ShapeGeometry(fs),
				new MeshStandardMaterial({ color: '#e6d8bc', roughness: 0.9, side: DoubleSide })
			);
			flapMesh.rotation.x = PI / 2;
			const seal = mesh(rod(0.022, 0.006, 14), ceramic('#9a1a1a'), [0, 0.001, 0.085]);
			flap.add(flapMesh, group([seal]));
			// the letter inside, folded in three until it comes out
			const lf = letterFaces();
			const letter = new Group();
			const sheet = new Mesh(
				new PlaneGeometry(0.24, 0.31),
				new MeshStandardMaterial({ map: lf.front, roughness: 0.85 })
			);
			sheet.rotation.x = -PI / 2;
			letter.add(sheet);
			letter.position.set(0, 0.002, 0);
			letter.scale.set(0.95, 1, 0.5);
			const env = group([body, front, flap]);
			const root = group([env, letter]);
			// the flap lifts, the letter slides out, then the envelope drops away and the letter opens
			const apply = (k: number): void => {
				const a = ramp(k, 0, 0.35);
				const b = ramp(k, 0.3, 0.65);
				const c = ramp(k, 0.6, 1);
				flap.rotation.x = -a * PI * 0.92;
				seal.scale.setScalar(1 - a * 0.3);
				env.position.z = c * 0.26;
				letter.position.set(0, 0.008 + b * 0.012 + c * 0.02, -b * 0.16 + c * 0.16);
				letter.scale.set(0.95, 1, 0.5 + c * 0.5);
			};
			return { root, apply };
		};
		const w = make();
		return {
			world: w.root,
			inspect: () => {
				const i = make();
				return { object: i.root, act: anim('Break the seal', i.apply, 1100) };
			},
			settle: () => w.apply(1)
		};
	}
};

/** The pocket watch: a gold hunter, stopped; open the lid to read the inscription. */
const pocketWatch: Carrier = {
	key: 'pocket-watch',
	name: 'A gold pocket watch',
	line: 'Up on top of the bookcase, against the back wall. A hunter, stopped at ten past ten.',
	how: 'open the lid · engraved gold · up high, on the bookcase top',
	side: 'act',
	build: () => {
		const make = () => {
			const R = 0.05;
			const caseM = gilt();
			const body = mesh(rod(R, 0.014, 24), caseM);
			const dial = new Mesh(
				new CircleGeometry(R * 0.9, 32).rotateX(-PI / 2),
				new MeshStandardMaterial({ map: F.watchDial(), roughness: 0.4 })
			);
			dial.position.y = 0.0145;
			const bow = new Mesh(new TorusGeometry(0.012, 0.0025, 6, 16), caseM);
			bow.position.set(0, 0.007, -R - 0.01);
			bow.rotation.x = PI / 2;
			const crown = mesh(rod(0.006, 0.01, 8), caseM, [0, 0.007, -R]);
			crown.rotation.x = PI / 2;
			// the lid, hinged at the left; its inside engraved
			const lid = new Group();
			lid.position.set(-R, 0.016, 0);
			const shell = mesh(rod(R, 0.004, 24), caseM, [R, 0, 0]);
			const insideTex = F.watchLid();
			insideTex.center.set(0.5, 0.5);
			insideTex.rotation = PI;
			const inside = new Mesh(
				new CircleGeometry(R * 0.92, 32).rotateX(PI / 2),
				new MeshStandardMaterial({ map: insideTex, metalness: 0.6, roughness: 0.35 })
			);
			inside.position.set(R, -0.0005, 0);
			lid.add(shell, inside);
			// a short chain trailing off the bow
			const chain = group(
				Array.from({ length: 7 }, (_, i) => {
					const l = new Mesh(new TorusGeometry(0.004, 0.0012, 4, 8), caseM);
					l.position.set(Math.sin(i * 0.5) * 0.02, 0.003, -R - 0.024 - i * 0.008);
					l.rotation.set(PI / 2, i % 2 ? PI / 2 : 0, 0);
					return l;
				})
			);
			const root = group([body, dial, bow, crown, lid, chain]);
			const apply = (k: number): void => void (lid.rotation.z = k * PI * 0.92);
			return { root, apply };
		};
		const w = make();
		return {
			world: w.root,
			inspect: () => {
				const i = make();
				return { object: i.root, act: anim('Open the lid', i.apply, 700) };
			},
			settle: () => w.apply(1)
		};
	}
};

/** The cigar case: oxblood leather with a gilt monogram; the back is stamped with its owner. */
const cigarCase: Carrier = {
	key: 'cigar-case',
	name: 'A leather cigar case',
	line: 'Shut away in the desk drawer. Oxblood morocco, a gilt monogram, A A.',
	how: 'turn it over · gilt-stamped leather · inside a drawer',
	side: 'back',
	build: () => {
		const make = () => {
			const f = F.cigarFaces();
			const body = block([0.085, 0.02, 0.135], leather('#5a1a16'), [0, 0, 0], 0.008);
			return group([
				body,
				decal(0.08, 0.13, f.front, 0.0205),
				decal(0.08, 0.13, f.back, -0.0005, { down: true })
			]);
		};
		return { world: make(), inspect: () => ({ object: make() }) };
	}
};

/** A lady's kid glove, dropped: the monogram is chain-stitched on the cuff. */
const kidGlove: Carrier = {
	key: 'glove',
	name: "A lady's glove",
	line: 'Dropped on the floor beside the bed. Dove-grey kid, monogrammed in rose silk.',
	how: 'look closer · embroidered kid · on the floor, beside a bed',
	side: 'front',
	build: () => {
		const make = () => {
			const kid = fabric('#c8c0c4');
			const palm = mesh(puffy(0.07, 0.016, 0.075, 0.012, 0.3), kid, [0, 0.008, 0]);
			// the fingers splay a little, the way a dropped glove lies
			const fingers = [-0.026, -0.009, 0.009, 0.026].map((x, i) =>
				block(
					[0.015, 0.012, 0.055 + (i === 1 || i === 2 ? 0.01 : 0)],
					kid,
					[x * 1.1, 0.002, -0.065],
					0.006,
					-x * 4
				)
			);
			const thumb = block([0.016, 0.012, 0.045], kid, [0.045, 0.002, -0.01], 0.006, -0.7);
			const cuff = mesh(puffy(0.078, 0.012, 0.045, 0.006, 0.2), kid, [0, 0.008, 0.058]);
			const stitch = decal(0.07, 0.035, F.gloveFace(), 0.0155, { transparent: true });
			stitch.position.z = 0.058;
			return group([palm, ...fingers, thumb, cuff, stitch]);
		};
		return { world: make(), inspect: () => ({ object: make() }) };
	}
};

/** The hand mirror: silver-backed, its glass grey with dust; wipe it to read what is scratched in. */
const dustyMirror: Carrier = {
	key: 'hand-mirror',
	name: 'A hand mirror',
	line: 'Face up on the dressing table, under a skin of dust. Something is scratched in the glass.',
	how: 'wipe the dust · scratched glass · on a dressing table',
	side: 'act',
	build: () => {
		const dust = wipeable(F.film(256, 320, 'dust', 7), true);
		const make = () => {
			const frame = mesh(plate('mirror-oval', ellipseXY(0.06, 0.075), 0.012), brass());
			frame.rotation.x = -PI / 2;
			frame.position.y = 0.006;
			const handle = mesh(rod(0.007, 0.09, 8), brass(), [0, 0.006, 0.075]);
			handle.rotation.x = PI / 2;
			const glassFace = new Mesh(
				new CircleGeometry(1, 32).scale(0.053, 0.067, 1).rotateX(-PI / 2),
				new MeshStandardMaterial({ map: F.mirrorScratch(), metalness: 0.5, roughness: 0.15 })
			);
			glassFace.position.y = 0.0125;
			const film = filmMesh(
				new CircleGeometry(1, 32).scale(0.053, 0.067, 1),
				dust.texture,
				[0, 0.0135, 0],
				false
			);
			return { root: group([frame, handle, glassFace, film]), film };
		};
		const w = make();
		return {
			world: w.root,
			inspect: () => {
				const i = make();
				return {
					object: i.root,
					act: { kind: 'wipe', verb: 'Wipe the dust off', target: i.film, wipe: dust.wipe }
				};
			}
		};
	}
};

/** An ellipse outline in the xy plane, for `plate`. */
const ellipseXY = (rx: number, ry: number): [number, number][] =>
	Array.from({ length: 28 }, (_, i) => [
		Math.cos((i / 28) * PI * 2) * rx,
		Math.sin((i / 28) * PI * 2) * ry
	]);

/** A briar pipe, the initials cut into a silver band on the stem. */
const briarPipe: Carrier = {
	key: 'pipe',
	name: 'A briar pipe',
	line: 'Tucked under the settee cushion, the bowl still warm. One pipe, one smoker: J·P on the band.',
	how: 'look closer · carved briar, silver band · under a cushion',
	side: 'front',
	build: () => {
		const make = () => {
			const briar = woodM('#6a3a1c');
			const bowl = mesh(
				lathe('pipe-bowl', [
					[0, 0],
					[0.016, 0.002],
					[0.022, 0.02],
					[0.021, 0.045],
					[0.016, 0.045],
					[0.014, 0.008],
					[0, 0.008]
				]),
				briar,
				[0.05, 0, 0]
			);
			const stem = block([0.1, 0.014, 0.016], briar, [-0.01, 0.002, 0], 0.006);
			const bit = block(
				[0.04, 0.008, 0.014],
				painted('#141210', undefined, 0.3),
				[-0.075, 0.004, 0],
				0.004
			);
			const band = block(
				[0.04, 0.018, 0.02],
				painted('#d8d8d0', undefined, 0.25),
				[0.005, 0, 0],
				0.002
			);
			const label = decal(0.038, 0.019, F.pipeBand(), 0.0185);
			label.position.x = 0.005;
			const g = group([bowl, stem, bit, band, label]);
			return g;
		};
		return { world: make(), inspect: () => ({ object: make() }) };
	}
};

/** The torn photograph in the hearth's ashes: two scorched halves; put them together. */
const tornPhoto: Carrier = {
	key: 'torn-photo',
	name: 'A torn photograph',
	line: 'Thrown on the parlour fire, but the fire was out. Two scorched halves in the ashes.',
	how: 'put the halves together · scorched sepia print · in a fireplace’s ashes',
	side: 'act',
	build: () => {
		const halves = F.tornPhoto();
		const make = (ash: boolean) => {
			const half = (map: Texture): Mesh => {
				const m = new Mesh(
					new PlaneGeometry(0.16, 0.2).rotateX(-PI / 2),
					new MeshStandardMaterial({
						map,
						transparent: true,
						alphaTest: 0.5,
						roughness: 0.8,
						side: DoubleSide
					})
				);
				m.position.y = 0.003;
				return m;
			};
			const L = half(halves.left);
			const R = half(halves.right);
			const parts: Object3D[] = [L, R];
			if (ash) {
				const a = new Mesh(
					new CircleGeometry(0.17, 20).rotateX(-PI / 2),
					new MeshStandardMaterial({ color: '#3a3634', roughness: 1 })
				);
				a.scale.set(1, 1, 0.7);
				a.position.y = 0.001;
				parts.unshift(a);
			}
			const apply = (k: number): void => {
				L.position.set(-0.05 * (1 - k), 0.003, 0.02 * (1 - k));
				L.rotation.y = 0.35 * (1 - k);
				R.position.set(0.06 * (1 - k), 0.0035, -0.015 * (1 - k));
				R.rotation.y = -0.4 * (1 - k);
			};
			apply(0);
			return { root: group(parts), apply };
		};
		const w = make(true);
		return {
			world: w.root,
			inspect: () => {
				const i = make(false);
				return { object: i.root, act: anim('Put the halves together', i.apply, 900) };
			},
			settle: () => w.apply(1)
		};
	}
};

// ── the haunted house ─────────────────────────────────────────────────────────────────────────

/** Two school slates tied face to face, the medium's trick: untie them, the spirits have written. */
const spiritSlates: Carrier = {
	key: 'spirit-slates',
	name: 'Two slates, tied together',
	line: 'Left on the séance room floor in the moonlight, bound face to face with string.',
	how: 'untie and open · chalk on slate · on the floor, in a moonbeam',
	side: 'act',
	build: () => {
		const make = () => {
			const frameM = woodM('#6a4a2c');
			const slate = (text: string[] | null, seed: number): Group => {
				const W = 0.2;
				const D = 0.15;
				return group([
					block([W, 0.01, D], frameM, [0, 0, 0], 0.003),
					decal(W - 0.024, D - 0.024, F.slateFace(text, seed), 0.0105, { rough: 0.95 })
				]);
			};
			const bottom = slate(['Madame B.', 'in the bedchamber', '— so say the spirits'], 3);
			const top = new Group();
			top.position.set(-0.1, 0.011, 0);
			const t = slate(null, 4);
			t.position.x = 0.1;
			t.rotation.z = PI;
			t.position.y = 0.01;
			top.add(t);
			const string = group([
				block([0.004, 0.026, 0.16], fabric('#d8c8a0'), [0.04, -0.002, 0], 0.001),
				block([0.21, 0.026, 0.004], fabric('#d8c8a0'), [0, -0.002, 0.02], 0.001)
			]);
			const inner = group([bottom, top, string]);
			const root = group([inner]);
			const apply = (k: number): void => {
				string.scale.setScalar(Math.max(0.001, 1 - ramp(k, 0, 0.25)));
				top.rotation.z = ramp(k, 0.2, 1) * PI * 0.97;
				// (slide over so the pair stays centred once open)
				inner.position.x = ramp(k, 0.2, 1) * 0.1;
			};
			return { root, apply };
		};
		const w = make();
		return {
			world: w.root,
			inspect: () => {
				const i = make();
				return { object: i.root, act: anim('Untie them and open', i.apply, 1100) };
			},
			settle: () => w.apply(1)
		};
	}
};

/** The planchette on the spirit board: turn it over; someone scratched letters underneath. */
const planchette: Carrier = {
	key: 'planchette',
	name: 'The planchette',
	line: 'On the spirit board, pushed to the top edge as if it had run there by itself.',
	how: 'turn it over · scratched wood · on a table, on the spirit board',
	side: 'back',
	build: () => {
		const make = () => {
			const outline = heart(0.13, 0.15);
			const f = F.planchetteFaces();
			const body = mesh(
				plate(
					'planchette',
					outline.map(([x, z]) => [x, -z]),
					0.01
				),
				painted('#2a1c1a', undefined, 0.8)
			);
			body.rotation.x = -PI / 2;
			body.position.y = 0.013;
			const legs = (
				[
					[0, -0.05],
					[-0.045, 0.04],
					[0.045, 0.04]
				] as [number, number][]
			).map(([x, z]) => mesh(ball(0.006, 8), brass(), [x, 0.006, z]));
			const lens = new Mesh(
				new CircleGeometry(0.018, 20).rotateX(-PI / 2),
				new MeshStandardMaterial({
					color: '#cfe4e8',
					metalness: 0.2,
					roughness: 0.05,
					transparent: true,
					opacity: 0.6
				})
			);
			lens.position.set(0, 0.0195, -0.01);
			return group([
				body,
				...legs,
				shapeDecal(outline, f.front, 0.0185),
				shapeDecal(outline, f.back, 0.0075, true),
				lens
			]);
		};
		return { world: make(), inspect: () => ({ object: make() }) };
	}
};

/** Muddy hobnail boot prints across the boards: the gravedigger's, from the churchyard clay. */
const bootPrints: Carrier = {
	key: 'boot-prints',
	name: 'Muddy boot prints',
	line: 'Three prints in graveyard clay, hobnailed, crossing the séance room boards toward the table.',
	how: 'look closer · physical evidence, no writing · on the floor',
	side: 'front',
	build: () => {
		const prints = F.bootPrints();
		const make = (boards: boolean) => {
			const parts: Object3D[] = [decal(0.2, 0.4, prints, 0.002, { transparent: true, rough: 0.6 })];
			if (boards)
				parts.unshift(
					...[-0.075, 0, 0.075].map((x, i) =>
						block(
							[0.072, 0.012, 0.44],
							painted(i % 2 ? '#3a2a1e' : '#30221a', undefined, 0.9),
							[x, -0.012, 0],
							0.003
						)
					)
				);
			return group(parts);
		};
		return { world: make(false), inspect: () => ({ object: make(true) }) };
	}
};

/** The music box beside the cot: open it, the dancer turns; the lid is engraved. */
const musicBox: Carrier = {
	key: 'music-box',
	name: 'A music box',
	line: 'On the floor beside the cot, where someone sat to wind it. Rosewood, a little brass key.',
	how: 'open the lid · engraved plate, a dancer · on the floor, beside a bed',
	side: 'act',
	build: () => {
		const make = () => {
			const W = 0.12;
			const D = 0.085;
			const H = 0.05;
			const boxM = leather('#4a1c22');
			const box = group([
				block([W, H, D], boxM, [0, 0, 0], 0.004),
				block([W - 0.012, 0.003, D - 0.012], fabric('#7a2a3a'), [0, H - 0.004, 0], 0.001)
			]);
			const key = group(
				[
					mesh(rod(0.003, 0.02, 6), brass(), [0, 0, 0]),
					block([0.02, 0.012, 0.003], brass(), [0, 0.018, 0], 0.002)
				],
				[W / 2 + 0.002, 0.025, 0]
			);
			key.rotation.z = -PI / 2;
			const dancer = group(
				[
					mesh(rod(0.012, 0.003, 14), brass(), [0, 0, 0]),
					mesh(
						lathe('dancer', [
							[0, 0],
							[0.012, 0.003],
							[0.004, 0.014],
							[0.003, 0.02],
							[0.004, 0.026],
							[0, 0.03]
						]),
						ceramic('#f2e8ee'),
						[0, 0.003, 0]
					)
				],
				[0, H - 0.03, 0]
			);
			const lid = new Group();
			lid.position.set(0, H, -D / 2);
			const lidTex = F.musicLid();
			lid.add(
				block([W, 0.012, D], boxM, [0, 0, D / 2], 0.004),
				decal(W - 0.016, D - 0.016, lidTex, -0.0005, { down: true })
			);
			lid.children[1].position.z = D / 2;
			// (the lid opens over its hinge, so its inside reads upright without the turn-over flip)
			lidTex.rotation = 0;
			const inner = group([box, key, dancer, lid]);
			const root = group([inner]);
			const apply = (k: number): void => {
				inner.position.z = k * 0.045;
				lid.rotation.x = -k * PI * 0.9;
				dancer.position.y = H - 0.03 + k * 0.032;
				dancer.rotation.y = k * PI * 3;
			};
			return { root, apply };
		};
		const w = make();
		return {
			world: w.root,
			inspect: () => {
				const i = make();
				return { object: i.root, act: anim('Open the lid', i.apply, 1000) };
			},
			settle: () => w.apply(1)
		};
	}
};

/** The governess's sampler, framed on the nursery wall: cross-stitch, signed and dated. */
const samplerFrame: Carrier = {
	key: 'sampler',
	name: 'A sampler',
	line: 'Framed on the nursery wall, above the cot. Cross-stitch on linen, the alphabet and a name.',
	how: 'look closer · cross-stitch embroidery · on a wall',
	side: 'front',
	build: () => {
		const make = () => {
			const W = 0.2;
			const H = 0.25;
			const fm = woodM('#2a1c14');
			return group([
				block([W + 0.03, 0.016, 0.012], fm, [0, 0, 0], 0.003),
				block([W + 0.03, 0.016, 0.012], fm, [0, H + 0.014, 0], 0.003),
				block([0.016, H + 0.03, 0.012], fm, [-(W + 0.014) / 2, 0, 0], 0.003),
				block([0.016, H + 0.03, 0.012], fm, [(W + 0.014) / 2, 0, 0], 0.003),
				sign(W, H, F.sampler(), H / 2 + 0.015, 0.002)
			]);
		};
		return { world: make(), inspect: () => ({ object: faceUp(make()) }) };
	}
};

/** The spirit photograph: a glass negative, dark until you hold it to the light. */
const glassNegative: Carrier = {
	key: 'glass-negative',
	name: 'A glass plate negative',
	line: "Under the bell jar at the banquet table's end: the ghost hunter's plate, from his camera.",
	how: 'hold it to the light · a glass negative · under a bell jar',
	side: 'act',
	build: () => {
		const make = () => {
			const neg = F.glassNegative();
			const m = new MeshStandardMaterial({
				color: '#2a2c2a',
				map: neg,
				emissiveMap: neg,
				emissive: new Color('#000000'),
				roughness: 0.1,
				metalness: 0.2
			});
			const plateM = new Mesh(new PlaneGeometry(0.16, 0.128).rotateX(-PI / 2), m);
			plateM.position.y = 0.004;
			const edge = block([0.166, 0.004, 0.134], glass('#6a7a74'), [0, 0, 0], 0.001);
			const light = new PointLight('#fff2d8', 0, 0.6);
			light.position.set(0, -0.08, 0);
			const root = group([edge, plateM, light]);
			const apply = (k: number): void => {
				m.emissive.setRGB(k, k * 0.96, k * 0.88);
				m.color.set('#2a2c2a').lerp(new Color('#c8ccc0'), k * 0.5);
				light.intensity = k * 0.4;
			};
			return { root, apply };
		};
		const w = make();
		return {
			world: w.root,
			inspect: () => {
				const i = make();
				return { object: i.root, act: anim('Hold it up to the light', i.apply, 900) };
			}
		};
	}
};

/** A small headstone out in the graveyard, its epitaph grown over with moss: wipe it clean. */
const mossyHeadstone: Carrier = {
	key: 'headstone',
	name: 'A mossy headstone',
	line: 'Out in the graveyard, a new stone already gone green. The moss hides what is cut in it.',
	how: 'wipe the moss · carved stone · outside, on the world table',
	side: 'act',
	build: () => {
		const moss = wipeable(F.film(256, 384, 'moss', 9), false);
		const make = () => {
			const W = 0.2;
			const H = 0.3;
			const stone = painted('#8a8a84', undefined, 0.9);
			const body = block([W, H - W / 2, 0.05], stone, [0, 0, 0], 0.01);
			const top = mesh(rod(W / 2, 0.05, 16), stone, [0, H - W / 2, -0.025]);
			// the round top: a disc whose axis runs front to back, behind the face's plane
			top.rotation.x = PI / 2;
			const face = sign(W - 0.03, 0.22, F.epitaph(), 0.125, 0.0255);
			const film = filmMesh(
				new PlaneGeometry(W - 0.03, 0.22),
				moss.texture,
				[0, 0.125, 0.027],
				true
			);
			return { root: group([body, top, face, film]), film };
		};
		const w = make();
		return {
			world: w.root,
			inspect: () => {
				const i = make();
				return {
					object: faceUp(i.root),
					act: {
						kind: 'wipe',
						verb: 'Wipe the moss away',
						target: i.film,
						wipe: moss.wipe,
						enough: 0.5
					}
				};
			}
		};
	}
};

// ── the ryokan ────────────────────────────────────────────────────────────────────────────────

/** A knotted letter (musubi-bumi): a strip of washi folded and tied; untie it, it opens out. */
const knottedLetter: Carrier = {
	key: 'knotted-letter',
	name: 'A knotted letter',
	line: 'On the guest-room tatami in the lantern light: a letter folded long and tied in a knot, as letters were.',
	how: 'untie and unfold · brush on washi · on the floor, in lantern light',
	side: 'act',
	build: () => {
		const make = () => {
			const washiM = new MeshStandardMaterial({ color: '#f4eedc', roughness: 0.9 });
			const strip = group([
				block([0.04, 0.012, 0.2], washiM, [0, 0, 0], 0.004),
				block([0.06, 0.02, 0.035], washiM, [0, 0.002, -0.02], 0.008, 0.6)
			]);
			// the sheet, in three panels; the outer two folded over the middle until it opens
			const t = F.knottedLetter();
			const panel = (i: number): Mesh => {
				const map = t.clone();
				map.repeat.set(1 / 3, 1);
				map.offset.set(i / 3, 0);
				map.needsUpdate = true;
				const m = new Mesh(
					new PlaneGeometry(0.1, 0.22).rotateX(-PI / 2),
					new MeshStandardMaterial({ map, roughness: 0.9, side: DoubleSide })
				);
				return m;
			};
			const mid = panel(1);
			const left = new Group();
			left.position.x = -0.05;
			const lp = panel(0);
			lp.position.x = -0.05;
			left.add(lp);
			const right = new Group();
			right.position.x = 0.05;
			const rp = panel(2);
			rp.position.x = 0.05;
			right.add(rp);
			const sheet = group([mid, left, right]);
			sheet.position.y = 0.003;
			const root = group([strip, sheet]);
			const apply = (k: number): void => {
				const a = ramp(k, 0, 0.35);
				strip.scale.set(1 - a * 0.9, 1, 1 - a * 0.6);
				strip.visible = a < 1;
				sheet.visible = a > 0.6;
				const b = ramp(k, 0.35, 1);
				left.rotation.z = -(1 - b) * PI * 0.98;
				right.rotation.z = (1 - b) * PI * 0.98;
				left.position.y = right.position.y = 0.001;
			};
			apply(0);
			return { root, apply };
		};
		const w = make();
		return {
			world: w.root,
			inspect: () => {
				const i = make();
				return { object: i.root, act: anim('Untie the knot', i.apply, 1200) };
			},
			settle: () => w.apply(1)
		};
	}
};

/** The pentagon outline of an ema, in xy, bottom at y = 0. */
const EMA: [number, number][] = [
	[-0.075, 0],
	[0.075, 0],
	[0.075, 0.075],
	[0, 0.11],
	[-0.075, 0.075]
];

/** An ema, a votive plaque: a horse painted on the front, a wish brushed on the back. */
const emaPlaque: Carrier = {
	key: 'ema',
	name: 'An ema plaque',
	line: 'Hung on a nail by the tokonoma, at the top of the room. A horse and maples on the front.',
	how: 'turn it over · brush on painted wood · hung on a wall',
	side: 'back',
	build: () => {
		const make = () => {
			const f = F.emaFaces();
			const board = mesh(plate('ema', EMA, 0.01), woodM('#c8a878'));
			const face = (map: Texture, back: boolean): Mesh => {
				const sh = new Shape();
				EMA.forEach(([x, y], i) =>
					i ? sh.lineTo(x * 0.92, y * 0.92 + 0.004) : sh.moveTo(x * 0.92, y * 0.92 + 0.004)
				);
				const g = new ShapeGeometry(sh);
				const uv = g.attributes.uv;
				const p = g.attributes.position;
				for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 0.15 + 0.5, p.getY(i) / 0.11);
				const m = new Mesh(
					g,
					new MeshStandardMaterial({
						map,
						roughness: 0.8,
						polygonOffset: true,
						polygonOffsetFactor: -2
					})
				);
				m.position.z = back ? -0.0055 : 0.0055;
				if (back) {
					m.rotation.y = PI;
					m.position.x = 0;
				}
				return m;
			};
			const cord = new Mesh(new TorusGeometry(0.022, 0.0018, 5, 16, PI), fabric('#b8241e'));
			cord.position.set(0, 0.1, 0);
			return group([board, face(f.front, false), face(f.back, true), cord]);
		};
		return { world: make(), inspect: () => ({ object: faceUp(make()) }) };
	}
};

/** A folding fan (sensu): closed it is a stick; open it, maple leaves and a poem, signed. */
const foldingFan: Carrier = {
	key: 'fan',
	name: 'A folding fan',
	line: 'Hidden under a zabuton in the guest room. Bamboo ribs, a gold leaf, shut tight.',
	how: 'open the fan · painted and brushed gold paper · under a cushion',
	side: 'act',
	build: () => {
		const leafTex = F.fanLeaf();
		const make = () => {
			const SPREAD = PI * 0.8;
			const ribs = Array.from({ length: 11 }, () => {
				const r = new Group();
				r.add(block([0.008, 0.004, 0.17], woodM('#c8a060'), [0, 0, -0.085], 0.002));
				return r;
			});
			const leafM = new MeshStandardMaterial({ map: leafTex, roughness: 0.6, side: DoubleSide });
			const leaf = new Mesh(new RingGeometry(0.06, 0.16, 24, 1, 0, 0.01), leafM);
			leaf.rotation.x = -PI / 2;
			leaf.position.y = 0.005;
			const rivet = mesh(rod(0.006, 0.012, 10), brass(), [0, -0.002, 0]);
			const root = group([...ribs, leaf, rivet]);
			root.position.z = 0.06;
			const apply = (k: number): void => {
				const s = SPREAD * k;
				ribs.forEach((r, i) => (r.rotation.y = -s / 2 + (s * i) / (ribs.length - 1)));
				leaf.geometry.dispose();
				leaf.geometry = new RingGeometry(0.06, 0.16, 24, 1, PI / 2 - s / 2, Math.max(0.01, s));
				leaf.visible = k > 0.05;
			};
			apply(0);
			return { root: group([root]), apply };
		};
		const w = make();
		return {
			world: w.root,
			inspect: () => {
				const i = make();
				return { object: i.root, act: anim('Open the fan', i.apply, 900) };
			},
			settle: () => w.apply(1)
		};
	}
};

/** A lacquered hairpin with a red camellia: hana, the flower, her name. */
const hairpin: Carrier = {
	key: 'kanzashi',
	name: 'A camellia hairpin',
	line: 'On a rock at the rim of the bath, where someone sat with her feet in the water. Hana: flower.',
	how: 'look closer · lacquer and silk flower, no writing · on the rim of a bath',
	side: 'front',
	build: () => {
		const make = () => {
			const stick = mesh(
				rod(0.0035, 0.16, 8),
				painted('#141012', undefined, 0.5),
				[0, 0.004, 0.06]
			);
			stick.rotation.x = -PI / 2;
			const petal = painted('#9a0c1c', undefined, 0.5);
			const petals = Array.from({ length: 5 }, (_, i) => {
				const a = (i / 5) * PI * 2;
				const p = mesh(ball(0.016, 10), petal, [
					Math.cos(a) * 0.014,
					0.01,
					-0.1 + Math.sin(a) * 0.014
				]);
				p.scale.set(1, 0.45, 1);
				return p;
			});
			const heartM = mesh(ball(0.008, 8), painted('#e8c040', undefined, 0.5), [0, 0.016, -0.1]);
			const dangles = [0.01, -0.01].map((x) => mesh(ball(0.004, 6), gilt(), [x, 0.004, -0.13]));
			return group([stick, ...petals, heartM, ...dangles]);
		};
		return { world: make(), inspect: () => ({ object: make() }) };
	}
};

/** A round bronze mirror (wakyō), fogged by the bath's steam: wipe it, rouge writing appears. */
const steamMirror: Carrier = {
	key: 'steam-mirror',
	name: 'A bronze mirror',
	line: 'Left face up on the towel bench, misted over by the onsen steam.',
	how: 'wipe the steam · rouge on bronze · on a bench',
	side: 'act',
	build: () => {
		const steam = wipeable(F.film(256, 256, 'steam', 11), true);
		const make = () => {
			const R = 0.07;
			const back = mesh(rod(R, 0.01, 28), painted('#6a5030', undefined, 0.35));
			const face = new Mesh(
				new CircleGeometry(R * 0.92, 32).rotateX(-PI / 2),
				new MeshStandardMaterial({ map: F.rougeMirror(), metalness: 0.6, roughness: 0.25 })
			);
			face.position.y = 0.0105;
			const handle = block([0.02, 0.014, 0.08], fabric('#3a2a1a'), [0, 0, R + 0.035], 0.005);
			const film = filmMesh(new CircleGeometry(R * 0.92, 32), steam.texture, [0, 0.0115, 0], false);
			return { root: group([back, face, handle, film]), film };
		};
		const w = make();
		return {
			world: w.root,
			inspect: () => {
				const i = make();
				return {
					object: i.root,
					act: { kind: 'wipe', verb: 'Wipe the steam off', target: i.film, wipe: steam.wipe }
				};
			}
		};
	}
};

/** A wind chime on a bamboo stand; its poem slip (tanzaku) turns in the breeze. */
const windChime: Carrier = {
	key: 'tanzaku',
	name: 'A wind chime and its poem slip',
	line: 'Hung high on a bamboo stand by the glass doors. A poem on the slip, signed.',
	how: 'look closer · brush on washi · hanging up high',
	side: 'front',
	build: () => {
		const slip = F.tanzaku();
		const chime = (): Group => {
			const bell = mesh(
				lathe('furin-bell', [
					[0, 0.06],
					[0.012, 0.058],
					[0.026, 0.036],
					[0.03, 0.01],
					[0.031, 0],
					[0.026, 0.004],
					[0, 0.05]
				]),
				new MeshStandardMaterial({
					color: '#cfe8ec',
					transparent: true,
					opacity: 0.55,
					roughness: 0.05
				})
			);
			const dots = [0, 1, 2, 3].map((i) =>
				mesh(ball(0.005, 6), painted('#2a4a9a', undefined, 0.3), [
					Math.cos(i * 1.6) * 0.026,
					0.02,
					Math.sin(i * 1.6) * 0.026
				])
			);
			const string = mesh(rod(0.0008, 0.05, 4), fabric('#e8e0d0'), [0, -0.05, 0]);
			const strip = sign(0.045, 0.17, slip, -0.14, 0);
			(strip.material as MeshStandardMaterial).side = DoubleSide;
			return group([bell, ...dots, string, strip], [0, 0, 0]);
		};
		const make = (): Group => {
			const bamboo = painted('#a8a058', undefined, 0.5);
			const post = mesh(rod(0.009, 0.72, 8), bamboo, [0, 0, 0]);
			const arm = mesh(rod(0.007, 0.16, 8), bamboo, [0, 0.7, 0]);
			arm.rotation.x = PI / 2;
			const foot = block([0.14, 0.02, 0.14], woodM('#3a2618'), [0, 0, 0], 0.004);
			const c = chime();
			c.position.set(0, 0.64, 0.14);
			return group([foot, post, arm, c]);
		};
		return {
			world: make(),
			inspect: () => {
				const c = chime();
				c.position.y = 0.1;
				return { object: faceUp(c) };
			}
		};
	}
};

/** A clerk's seal (hanko) on its paper: the carved face, red with ink, and a name slip. */
const hankoSeal: Carrier = {
	key: 'hanko',
	name: "A clerk's seal",
	line: 'Hidden inside a stone lantern in the garden, wrapped in a slip of paper. Red ink still on the face.',
	how: 'look closer · a red seal, a stamp not a hand · outside, inside a lantern',
	side: 'front',
	build: () => {
		const make = (): Group => {
			const body = mesh(rod(0.016, 0.07, 16), ceramic('#efe6d0'), [0.03, 0, 0]);
			const face = new Mesh(
				new CircleGeometry(0.0155, 24).rotateX(-PI / 2),
				new MeshStandardMaterial({ map: F.sealFace(), roughness: 0.6 })
			);
			face.position.set(0.03, 0.0705, 0);
			const slip = decal(0.11, 0.04, F.sealLabel(), 0.0035);
			slip.position.set(-0.03, 0.0035, 0.05);
			slip.rotation.z = 0;
			const imprint = new Mesh(
				new CircleGeometry(0.02, 24).rotateX(-PI / 2),
				new MeshStandardMaterial({ map: F.sealFace(), roughness: 0.9 })
			);
			imprint.position.set(-0.05, 0.0035, -0.02);
			imprint.scale.x = -1;
			const paperM = block([0.14, 0.002, 0.13], fabric('#efe8d4'), [-0.03, 0, 0.01], 0.001);
			return group([paperM, slip, imprint, body, face]);
		};
		return { world: make(), inspect: () => ({ object: make() }) };
	}
};

/** Every carrier, by theme, in clue-slot order (letter, card, diary, photo, linen, paper, telegram). */
export const CARRIERS: Record<'victorian' | 'haunted' | 'ryokan', Carrier[]> = {
	victorian: [sealedLetter, pocketWatch, cigarCase, kidGlove, dustyMirror, briarPipe, tornPhoto],
	haunted: [
		spiritSlates,
		planchette,
		bootPrints,
		musicBox,
		samplerFrame,
		glassNegative,
		mossyHeadstone
	],
	ryokan: [knottedLetter, emaPlaque, foldingFan, hairpin, steamMirror, windChime, hankoSeal]
};
