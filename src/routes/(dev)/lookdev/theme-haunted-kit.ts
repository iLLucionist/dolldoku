/**
 * SPIKE-008 (throwaway): the haunted house's furniture and fittings, built from the toy kit (`kit.ts`)
 * and some Victorian pieces (`victorian.ts`) gone to ruin. Each builder returns a group whose origin
 * is the floor point under the piece's centre, front toward +z (wall pieces: back on z = 0).
 * - Light: dripping candles and candlesticks, a tarnished candelabra. Their flames are `gutter`
 *   anchors: the haunted hook (`theme-haunted-ambient.ts`) lights them and makes them gutter.
 * - Séance room: the séance table (velvet cloth, spirit board, planchette, crystal ball, three
 *   candles), gothic high-backed chairs.
 * - Nursery: the rocking chair (a `hide` stand-in; the hook rocks a copy of it), a cot with a doll in
 *   it, a dapple-grey rocking horse, porcelain dolls, alphabet blocks, a jack-in-the-box.
 * - Dining hall: the banquet table laid for a wedding breakfast long gone grey (a collapsed cake under
 *   a cloche, plates, goblets, a candelabra strung with cobwebs), a sideboard with a tureen.
 * - Bedchamber: furniture under dust sheets, a cracked cheval mirror its sheet slid off.
 * - Fittings: lancet windows onto a moonlit night (with a `lightning` anchor on the glass), tattered
 *   drapes, corner cobwebs, a pale portrait.
 */
import {
	DoubleSide,
	type Group,
	type Material,
	type Mesh,
	MeshPhysicalMaterial,
	MeshStandardMaterial,
	type Object3D,
	PlaneGeometry,
	type Texture
} from 'three';
import { anchor, tagged } from './ambient.ts';
import { legs } from './furniture.ts';
import {
	arch,
	ball,
	block,
	brass,
	ceramic,
	curtain,
	disc,
	fabric,
	glass,
	glow,
	group,
	iron,
	lathe,
	mesh,
	painted,
	plate,
	puffy,
	rbox,
	rod,
	slab,
	turnedLeg,
	wood
} from './kit.ts';
import { lay, spill } from './story.ts';
import { paint } from './textures.ts';
import { cobweb, dustSheet, HAUNT, moonWindow, palePortrait } from './theme-haunted-tex.ts';
import { bar, clothTable, giltFrame } from './victorian.ts';

export type V3 = [number, number, number];
const PI = Math.PI;

/** Memoized materials and textures this theme makes itself (the kit's own are memoized there). */
const made = new Map<string, Material | Texture>();
const memo = <T extends Material | Texture>(key: string, make: () => T): T =>
	(made.get(key) as T) ?? (made.set(key, make()).get(key) as T);

/** Forgets the theme's own materials and textures (the house rebuilds them; the tree disposes them). */
export const resetHaunted = (): void => made.clear();

/** Places a piece at a point (x, y, z) with a y rotation. */
export const at3 = (o: Object3D, p: V3, rotY = 0): Object3D => {
	o.position.set(...p);
	o.rotation.y = rotY;
	return o;
};

// ---------------------------------------------------------------------------------------------
// Materials
// ---------------------------------------------------------------------------------------------

/** Ebonised wood, dull with dust. */
export const ebony = (): Material => wood('#1c1512', undefined, 0.35);
/** Grey, sun-bleached old oak. */
export const greyOak = (): Material => wood('#5e544a', undefined, 0.2);
/** Tarnished silver: dark, a little metallic. */
export const tarnish = (): Material =>
	memo(
		'tarnish',
		() => new MeshPhysicalMaterial({ color: '#8a8a7e', metalness: 0.8, roughness: 0.5 })
	);
/** Candle wax, bone-white and waxy. */
export const wax = (): Material => ceramic('#ece2c8');
/** A dust sheet, two-sided linen. */
export const sheetM = (): Material => fabric('#ffffff', memo('sheet-tex', dustSheet), true);
/** Old velvet in plum. */
export const velvet = (c = '#3a1a2e'): Material => fabric(c);
/** Cobweb: a cut-out of the web texture, two-sided (opaque cut-out keeps the house cache simple). */
export const webM = (): Material =>
	memo(
		'web',
		() =>
			new MeshStandardMaterial({
				map: memo('web-tex', cobweb),
				alphaTest: 0.35,
				side: DoubleSide,
				roughness: 0.9,
				color: '#e8e8e0'
			})
	);
/** Porcelain, faintly blue-white. */
export const porcelain = (): Material => ceramic('#eeebe4');

// ---------------------------------------------------------------------------------------------
// Light: candles
// ---------------------------------------------------------------------------------------------

/**
 * A dripping candle `h` tall on its own: a waxy column with drip bulges, a wick and a `gutter`
 * anchor at the tip, where the haunted hook lights a flame that now and then gutters.
 */
export const candle = (h: number, r = 0.012): Group =>
	group([
		mesh(
			lathe(`hcandle${h},${r}`, [
				[0, 0],
				[r * 1.25, 0],
				[r * 1.1, h * 0.12],
				[r * 1.3, h * 0.18],
				[r, h * 0.3],
				[r * 1.15, h * 0.62],
				[r, h * 0.7],
				[r * 0.95, h],
				[r * 0.4, h + 0.004],
				[0, h]
			]),
			wax()
		),
		mesh(rod(0.0015, 0.012, 4), iron(), [0, h, 0], 0, false),
		anchor('gutter', { label: 'Candles' }, [0, h + 0.008, 0])
	]);

/** An iron candlestick with a drip tray and a candle. */
export const candlestick = (h = 0.12, ch = 0.06): Group =>
	group([
		mesh(
			lathe(`hstick${h}`, [
				[0, 0],
				[0.03, 0],
				[0.03, 0.008],
				[0.01, 0.02],
				[0.008, h - 0.01],
				[0.022, h - 0.004],
				[0.022, h],
				[0, h]
			]),
			iron()
		),
		at3(candle(ch, 0.009), [0, h, 0])
	]);

/** A tarnished silver candelabra: a turned stem and `arms` arms (3 or 5) each with a candle. */
export const candelabra = (arms = 3, h = 0.2): Group => {
	const m = tarnish();
	const reach = arms === 5 ? 0.08 : 0.06;
	const tips: V3[] =
		arms === 5
			? [
					[0, h + 0.03, 0],
					[-reach, h, 0],
					[reach, h, 0],
					[-reach * 1.8, h - 0.02, 0],
					[reach * 1.8, h - 0.02, 0]
				]
			: [
					[0, h + 0.03, 0],
					[-reach, h, 0],
					[reach, h, 0]
				];
	return group([
		mesh(
			lathe(`hcandb${h}`, [
				[0, 0],
				[0.045, 0],
				[0.04, 0.012],
				[0.014, 0.03],
				[0.01, h * 0.6],
				[0.018, h * 0.65],
				[0.008, h * 0.75],
				[0, h * 0.75]
			]),
			m
		),
		...tips.flatMap(([x, y, z]) => [
			bar(0.004, Math.abs(x) + 0.001, m, [x / 2, h * 0.72, z], 'x', 5),
			mesh(rod(0.004, y - h * 0.72, 5), m, [x, h * 0.72, z]),
			mesh(
				lathe('hcup', [
					[0, 0],
					[0.012, 0.004],
					[0.016, 0.012],
					[0, 0.01]
				]),
				m,
				[x, y - 0.01, z]
			),
			at3(candle(0.05, 0.008), [x, y, z])
		])
	]);
};

/** A soft warm pool under a cluster of candles (fake moving light, switched with the candles). */
export const candleGlow = (radius: number, at: V3 = [0, 0.002, 0]): Object3D =>
	anchor(
		'glow',
		{ label: 'Candles', radius, color: '#ffb060', strength: 0.16, mode: 'flicker', speed: 0.9 },
		at
	);

// ---------------------------------------------------------------------------------------------
// The séance room
// ---------------------------------------------------------------------------------------------

/** A brass claw stand holding a crystal ball that glows a faint, sickly green from within. */
export const crystalBall = (): Group =>
	group([
		mesh(
			lathe('hballstand', [
				[0, 0],
				[0.035, 0],
				[0.03, 0.01],
				[0.015, 0.025],
				[0.028, 0.04],
				[0, 0.04]
			]),
			brass()
		),
		mesh(ball(0.045, 20), glow('#cfeee0', '#59d98e', 0.3), [0, 0.08, 0])
	]);

/** The planchette: a heart-shaped pointer lying flat, with a round glass eye. */
export const planchette = (): Group => {
	const body = mesh(
		plate(
			'hplanch',
			[
				[0, 0.05],
				[0.03, 0.03],
				[0.034, 0.0],
				[0.02, -0.025],
				[0, -0.04],
				[-0.02, -0.025],
				[-0.034, 0.0],
				[-0.03, 0.03]
			],
			0.008
		),
		wood('#8a5a32'),
		[0, 0.004, 0]
	);
	body.rotation.x = -PI / 2;
	const eye = mesh(disc(12), glass('#cfd8d0'), [0, 0.0085, -0.012], 0, false);
	eye.rotation.x = -PI / 2;
	eye.scale.setScalar(0.011);
	return group([body, eye]);
};

/** A spirit board lying on a table: a thin slab with the board's face on top. */
export const spiritBoardOn = (map: Texture): Mesh =>
	mesh(slab(0.26, 0.18, 0.008, 0.01, 0.002), painted('#a89878', map, 0.6), [0, 0, 0], 0, false);

/**
 * The séance table: a round table under a long plum velvet cloth with a fringe, the spirit board
 * (its map passed in), the planchette left on it, a crystal ball and three dripping candles, and a
 * warm pool of candlelight on the cloth (anchors).
 */
export const seanceTable = (board: Texture): Group => {
	const top = 0.32;
	const boardMesh = spiritBoardOn(board);
	boardMesh.position.set(0.02, top + 0.007, 0.06);
	boardMesh.rotation.y = 0.15;
	const p = planchette();
	p.position.set(0.05, top + 0.016, 0.08);
	p.rotation.y = 0.9;
	return group([
		// (painted, not fabric: velvet's white sheen turned the cloth pale under the lamp above it)
		clothTable(0.32, top, painted('#2e1226', undefined, 0.92), painted('#8a6a32', undefined, 0.6)),
		boardMesh,
		p,
		at3(crystalBall(), [-0.13, top + 0.006, -0.12]),
		at3(candle(0.07), [0.17, top + 0.006, -0.1]),
		at3(candle(0.055), [0.2, top + 0.006, -0.04]),
		at3(candle(0.09, 0.013), [-0.2, top + 0.006, 0.1]),
		candleGlow(0.45, [0, top + 0.01, 0])
	]);
};

/** A gothic chair: a tall pointed-arch back, a plum cushion, turned legs; `back` scales the back's height. */
export const gothicChair = (m: Material, cushion: string, back = 1): Group =>
	group([
		legs(0.11, 0.1, 0.2, 0.014, m),
		mesh(slab(0.27, 0.25, 0.03, 0.02), m, [0, 0.2, 0]),
		mesh(puffy(0.23, 0.03, 0.21, 0.02, 0.5), fabric(cushion), [0, 0.24, 0.005]),
		mesh(arch(0.25, 0.42 * back, 0.03), m, [0, 0.21, -0.11]),
		mesh(arch(0.17, 0.3 * back, 0.012), fabric(cushion), [0, 0.25, -0.093]),
		...[-1, 1].map((s) => mesh(ball(0.016, 8), m, [s * 0.12, 0.21 + 0.42 * back * 0.72, -0.11]))
	]);

// ---------------------------------------------------------------------------------------------
// The nursery
// ---------------------------------------------------------------------------------------------

/** The rocking chair's parts, in two materials (frame and cushion), origin on the floor between the runners. */
export const rockingChairParts = (frame: Material, cushion: Material): Object3D[] => {
	const runner = (s: number): Mesh => {
		// a curved runner: a thin arc plate seen side on
		const pts: [number, number][] = [];
		for (let i = 0; i <= 10; i++) {
			const t = -1 + (i / 10) * 2;
			pts.push([t * 0.22, 0.045 * t * t]);
		}
		for (let i = 10; i >= 0; i--) {
			const t = -1 + (i / 10) * 2;
			pts.push([t * 0.22, 0.045 * t * t + 0.018]);
		}
		const o = mesh(plate('hrunner', pts, 0.016), frame, [s * 0.11, 0.0, 0]);
		o.rotation.y = PI / 2;
		return o;
	};
	return [
		runner(-1),
		runner(1),
		...[-1, 1].flatMap((sx) =>
			[-1, 1].map((sz) => mesh(turnedLeg(0.2, 0.014, 8), frame, [sx * 0.11, 0.015, sz * 0.09]))
		),
		mesh(slab(0.26, 0.24, 0.025, 0.02), frame, [0, 0.21, 0]),
		mesh(puffy(0.22, 0.03, 0.2, 0.02, 0.5), cushion, [0, 0.245, 0.01]),
		// spindle back
		...[-1, 1].map((s) => mesh(rod(0.012, 0.46, 8), frame, [s * 0.115, 0.21, -0.1])),
		...[-0.06, -0.02, 0.02, 0.06].map((x) => mesh(rod(0.006, 0.34, 6), frame, [x, 0.23, -0.1])),
		block([0.27, 0.05, 0.03], frame, [0, 0.62, -0.1], 0.015),
		block([0.25, 0.025, 0.02], frame, [0, 0.24, -0.1], 0.008),
		// arm rests
		...[-1, 1].map((s) => block([0.025, 0.02, 0.22], frame, [s * 0.125, 0.36, -0.0], 0.008)),
		...[-1, 1].map((s) => mesh(rod(0.008, 0.14, 6), frame, [s * 0.125, 0.22, 0.09]))
	];
};

/**
 * The nursery's rocking chair: its parts are a `hide` stand-in (label 'Rocking chair'): while that
 * animation runs, a rocking copy at the `rocker` anchor takes its place.
 */
export const rockingChair = (): Group => {
	const frame = tagged(greyOak(), 'haunted:rocker-frame', 'hide', { label: 'Rocking chair' });
	const cushion = tagged(fabric('#8a6a78'), 'haunted:rocker-cushion', 'hide', {
		label: 'Rocking chair'
	});
	return group([
		...rockingChairParts(frame, cushion),
		anchor('rocker', { label: 'Rocking chair' })
	]);
};

/** A porcelain doll sitting with its legs out: a lace dress, a pale head with dark ringlets, a bow. */
export const porcelainDoll = (dress: string, hair = '#2a1a14'): Group =>
	group([
		mesh(
			lathe('hdolldress', [
				[0, 0],
				[0.035, 0],
				[0.03, 0.02],
				[0.018, 0.05],
				[0, 0.055]
			]),
			fabric(dress)
		),
		...[-1, 1].map((s) => block([0.012, 0.012, 0.04], porcelain(), [s * 0.012, 0, 0.035], 0.005)),
		mesh(ball(0.02, 12), porcelain(), [0, 0.072, 0]),
		mesh(ball(0.021, 10), fabric(hair), [0, 0.078, -0.005]),
		...[-1, 1].map((s) => mesh(ball(0.008, 6), fabric(hair), [s * 0.018, 0.062, -0.004])),
		mesh(ball(0.008, 6), fabric('#8a2a3a'), [0.014, 0.092, 0])
	]);

/** A child's cot: iron-grey spindles, a moth-eaten blanket, a porcelain doll lying inside. */
export const cot = (): Group => {
	const m = painted('#b8b0a4', undefined, 0.7);
	const w = 0.5;
	const d = 0.3;
	return group([
		...[-1, 1].flatMap((sx) =>
			[-1, 1].map((sz) => mesh(rod(0.012, 0.42, 8), m, [sx * (w / 2), 0, sz * (d / 2)]))
		),
		...[-1, 1].flatMap((sz) => [
			block([w, 0.018, 0.018], m, [0, 0.4, sz * (d / 2)], 0.006),
			block([w, 0.018, 0.018], m, [0, 0.14, sz * (d / 2)], 0.006),
			...Array.from({ length: 9 }, (_, i) =>
				mesh(rod(0.004, 0.26, 4), m, [-w / 2 + ((i + 1) * w) / 10, 0.14, sz * (d / 2)])
			)
		]),
		...[-1, 1].map((sx) => block([0.018, 0.3, d], m, [sx * (w / 2), 0.12, 0], 0.006)),
		mesh(puffy(w - 0.02, 0.04, d - 0.02, 0.02, 0.4), fabric('#d8ccc0'), [0, 0.16, 0]),
		mesh(puffy(w * 0.6, 0.02, d - 0.04, 0.01, 0.6), fabric('#9a8a9a'), [0.08, 0.19, 0]),
		at3(lay(porcelainDoll('#e8d8d0', '#a8742a'), -PI / 2, 0), [-0.12, 0.185, 0], PI / 2)
	]);
};

/** A dapple-grey rocking horse on bow rockers, its paint flaking, a red saddle, a horsehair mane. */
export const rockingHorse = (): Group => {
	const grey = painted('#c9c4bc', undefined, 0.5);
	const red = painted('#7a2a24', undefined, 0.5);
	const dark = painted('#2a2420', undefined, 0.7);
	const pts: [number, number][] = [];
	for (let i = 0; i <= 10; i++) {
		const t = -1 + (i / 10) * 2;
		pts.push([t * 0.24, 0.04 * t * t]);
	}
	for (let i = 10; i >= 0; i--) {
		const t = -1 + (i / 10) * 2;
		pts.push([t * 0.24, 0.04 * t * t + 0.02]);
	}
	return group([
		...[-1, 1].map((s) => {
			const o = mesh(plate('hhorserock', pts, 0.016), red, [s * 0.06, 0, 0]);
			o.rotation.y = PI / 2;
			return o;
		}),
		...[-1, 1].flatMap((sx) =>
			[-1, 1].map((sz) => {
				const l = mesh(rod(0.012, 0.16, 6), grey, [sx * 0.04, 0.02, sz * 0.1]);
				l.rotation.x = sz * 0.15;
				l.rotation.z = -sx * 0.25;
				return l;
			})
		),
		mesh(puffy(0.1, 0.09, 0.26, 0.04, 0.3), grey, [0, 0.21, 0]),
		block([0.1, 0.02, 0.09], red, [0, 0.255, -0.01], 0.008),
		// neck and head
		block([0.06, 0.14, 0.06], grey, [0, 0.24, 0.12], 0.025),
		block([0.055, 0.06, 0.12], grey, [0, 0.36, 0.17], 0.025),
		block([0.02, 0.12, 0.05], dark, [0, 0.27, 0.095], 0.008),
		mesh(ball(0.009, 6), dark, [0.028, 0.39, 0.19]),
		mesh(ball(0.009, 6), dark, [-0.028, 0.39, 0.19])
	]);
};

/** An alphabet block: a little cube with a letter on each face (a seeded tint). */
const letterTex = (ch: string, bg: string): Texture =>
	memo(`hblock-${ch}${bg}`, () =>
		paint(64, 64, (g, w, h) => {
			g.fillStyle = bg;
			g.fillRect(0, 0, w, h);
			g.strokeStyle = '#3a2a1a';
			g.lineWidth = 4;
			g.strokeRect(3, 3, w - 6, h - 6);
			g.fillStyle = '#2a1a10';
			g.font = 'bold 44px serif';
			g.textAlign = 'center';
			g.textBaseline = 'middle';
			g.fillText(ch, w / 2, h / 2 + 2);
		})
	);

/** Alphabet blocks spelling `word` along x, a little askew (story: the nursery's message). */
export const blocks = (word: string): Group =>
	group(
		[...word].map((ch, i) =>
			block(
				[0.045, 0.045, 0.045],
				painted('#ffffff', letterTex(ch, ['#d8c48a', '#a8c0c8', '#d8a8a0'][i % 3]), 0.6),
				[i * 0.055 - ((word.length - 1) * 0.055) / 2, 0, (i % 2) * 0.012],
				0.004,
				(i % 3) * 0.12 - 0.1
			)
		)
	);

/** A low toy chest painted grey-blue, a lid and iron hinges (the nursery's dolls sit on it). */
export const toyChest = (): Group =>
	group([
		block([0.6, 0.18, 0.26], painted('#6a7a88', undefined, 0.7), [0, 0, 0], 0.01),
		block([0.62, 0.025, 0.28], painted('#56646f', undefined, 0.7), [0, 0.175, 0], 0.008),
		...[-1, 1].map((s) => block([0.04, 0.03, 0.01], iron(), [s * 0.18, 0.15, -0.135], 0.003))
	]);

/** A jack-in-the-box sprung open: a painted box, a spring and a pale clown head in a ruff. */
export const jackInTheBox = (): Group =>
	group([
		block([0.07, 0.07, 0.07], painted('#3a5a7a', undefined, 0.5), [0, 0, 0], 0.006),
		block([0.07, 0.006, 0.07], painted('#7a2a24', undefined, 0.5), [0, 0.07, -0.04], 0.003).rotateX(
			-1.2
		),
		mesh(rod(0.01, 0.07, 6), iron(), [0, 0.07, 0]),
		mesh(
			lathe('hruff', [
				[0, 0],
				[0.03, 0.006],
				[0.032, 0.012],
				[0, 0.014]
			]),
			fabric('#e8e0d0'),
			[0, 0.135, 0]
		),
		mesh(ball(0.024, 12), porcelain(), [0, 0.165, 0]),
		mesh(
			lathe('hjhat', [
				[0, 0],
				[0.018, 0],
				[0, 0.05]
			]),
			painted('#7a2a24'),
			[0, 0.182, 0]
		)
	]);

// ---------------------------------------------------------------------------------------------
// The dining hall
// ---------------------------------------------------------------------------------------------

/** A tiered wedding cake gone grey and collapsed on one side, under a glass cloche. */
export const ruinedCake = (): Group => {
	const cake = ceramic('#bdb8a4');
	const t1 = mesh(rod(0.06, 0.05, 16), cake, [0, 0.012, 0]);
	const t2 = mesh(rod(0.045, 0.04, 14), cake, [0.008, 0.062, 0]);
	t2.rotation.z = 0.18;
	const t3 = mesh(rod(0.03, 0.035, 12), cake, [0.024, 0.1, 0.004]);
	t3.rotation.z = 0.35;
	return group([
		mesh(
			lathe('hcakestand', [
				[0, 0],
				[0.03, 0],
				[0.012, 0.008],
				[0.07, 0.012],
				[0, 0.013]
			]),
			tarnish()
		),
		t1,
		t2,
		t3,
		mesh(
			lathe('hcloche', [
				[0.09, 0],
				[0.088, 0.1],
				[0.06, 0.17],
				[0.012, 0.19],
				[0, 0.19]
			]),
			memo(
				'hclocheglass',
				() =>
					new MeshPhysicalMaterial({
						color: '#c8d8d0',
						roughness: 0.15,
						transparent: true,
						opacity: 0.28,
						side: DoubleSide,
						depthWrite: false
					})
			)
		)
	]);
};

/** A goblet of tarnished silver (upright, or knocked over with `fallen`). */
const goblet = (): Group =>
	group([
		mesh(
			lathe('hgoblet', [
				[0, 0],
				[0.018, 0],
				[0.004, 0.006],
				[0.004, 0.03],
				[0.016, 0.038],
				[0.018, 0.06],
				[0, 0.04]
			]),
			tarnish()
		)
	]);

/** A dinner plate with a grey, unrecognisable morsel (seeded size). */
const place = (k: number): Group =>
	group([
		mesh(
			lathe('hplate', [
				[0, 0],
				[0.045, 0.002],
				[0.05, 0.008],
				[0, 0.004]
			]),
			porcelain()
		),
		mesh(puffy(0.03 + (k % 3) * 0.006, 0.012, 0.022, 0.008, 0.6), ceramic('#6a6a58'), [0, 0.006, 0])
	]);

/**
 * The banquet table, `len` long: dark oak under a long tattered cloth, a wedding breakfast left to
 * rot: places with plates and goblets down each side, the collapsed cake in the middle, a
 * candelabra at each end strung to the cake with cobwebs; one goblet knocked over in a plum spill.
 */
export const banquetTable = (len: number, d: number): Group => {
	const top = 0.33;
	const oak = ebony();
	const cloth = fabric('#a89e8a', undefined, true);
	const n = Math.max(2, Math.round(len / 0.36));
	const xs = Array.from({ length: n }, (_, i) => -len / 2 + ((i + 0.5) * len) / n);
	const web = (x0: number, x1: number): Mesh => {
		const o = mesh(new PlaneGeometry(Math.abs(x1 - x0), 0.12), webM(), [
			(x0 + x1) / 2,
			top + 0.15,
			0
		]);
		o.castShadow = false;
		return o;
	};
	return group([
		legs(len / 2 - 0.05, d / 2 - 0.05, top - 0.02, 0.022, oak),
		block([len, 0.03, d], oak, [0, top - 0.03, 0], 0.008),
		mesh(slab(len + 0.06, d + 0.06, 0.006, 0.01, 0.002), cloth, [0, top, 0]),
		// the cloth hangs ragged over the long sides
		...[-1, 1].map((s) =>
			mesh(curtain(len + 0.04, 0.16, Math.round(len * 8), 0, 0), cloth, [
				0,
				top - 0.16,
				s * (d / 2 + 0.03)
			])
		),
		...xs.flatMap((x, i) =>
			[-1, 1].flatMap((s) => [
				at3(place(i * 2 + s), [x, top + 0.006, s * (d / 2 - 0.08)]),
				...(i === 1 && s > 0 ? [] : [at3(goblet(), [x + 0.07, top + 0.006, s * (d / 2 - 0.14)])])
			])
		),
		at3(ruinedCake(), [0, top + 0.006, 0]),
		at3(candelabra(5, 0.22), [-len / 2 + 0.16, top + 0.006, 0]),
		at3(candelabra(3, 0.2), [len / 2 - 0.16, top + 0.006, 0]),
		web(-len / 2 + 0.2, -0.08),
		web(0.08, len / 2 - 0.2),
		// story: a goblet knocked over in a plum spill
		at3(lay(goblet(), PI / 2, 0, 0.8), [xs[1] + 0.07, top + 0.007, d / 2 - 0.14]),
		at3(spill(0.07, 51, ceramic('#3a1428')), [xs[1] + 0.11, top + 0.0075, d / 2 - 0.12]),
		candleGlow(0.6, [0, top + 0.01, 0])
	]);
};

/** A sideboard: ebonised, carved doors, a tureen and a three-branch candelabra on top. */
export const sideboard = (w: number): Group => {
	const m = ebony();
	const h = 0.34;
	return group([
		block([w, h, 0.22], m, [0, 0.03, 0], 0.01),
		block([w + 0.04, 0.025, 0.25], m, [0, h + 0.03, 0.005], 0.008),
		...[-1, 1].map((s) =>
			block([w / 2 - 0.04, h - 0.08, 0.012], greyOak(), [s * (w / 4), 0.07, 0.11], 0.004)
		),
		...[-1, 1].map((s) => mesh(ball(0.008, 6), brass(), [s * 0.03, 0.2, 0.12])),
		mesh(
			lathe('htureen', [
				[0, 0],
				[0.03, 0],
				[0.06, 0.04],
				[0.055, 0.07],
				[0.02, 0.09],
				[0, 0.095]
			]),
			tarnish(),
			[-w / 4, h + 0.055, 0]
		),
		at3(candelabra(3, 0.18), [w / 4, h + 0.055, 0]),
		candleGlow(0.35, [w / 4, h + 0.06, 0.1])
	]);
};

// ---------------------------------------------------------------------------------------------
// The bedchamber: dust sheets
// ---------------------------------------------------------------------------------------------

/** Anything under a dust sheet: a soft lump `w` × `h` × `d` with the sheet falling to the floor in folds. */
export const sheeted = (w: number, h: number, d: number): Group => {
	const s = sheetM();
	return group([
		mesh(puffy(w, 0.06, d, 0.04, 0.6), s, [0, h - 0.03, 0]),
		...[-1, 1].flatMap((k) => [
			mesh(
				curtain(w + 0.02, h, Math.max(2, Math.round(w * 9))),
				s,
				[0, 0, k * (d / 2)],
				k > 0 ? 0 : PI
			),
			mesh(
				curtain(d + 0.02, h, Math.max(2, Math.round(d * 9))),
				s,
				[k * (w / 2), 0, 0],
				k * (PI / 2)
			)
		])
	]);
};

/** A wingback's shape under a dust sheet: seat and tall back as lumps, the sheet to the floor. */
export const sheetedChair = (): Group => {
	const s = sheetM();
	return group([
		...sheeted(0.32, 0.22, 0.3).children,
		mesh(puffy(0.32, 0.32, 0.1, 0.05, 0.4), s, [0, 0.36, -0.12]),
		...[-1, 1].map((k) => mesh(puffy(0.06, 0.12, 0.26, 0.03, 0.4), s, [k * 0.15, 0.27, 0]))
	]);
};

/** A four-poster bed under dust sheets, the canopy's curtains hanging in grey tatters. */
export const sheetedBed = (w: number, l: number): Group => {
	const m = ebony();
	const s = sheetM();
	const ph = 1.05;
	const rag = fabric('#6a6470', undefined, true);
	return group([
		...[-1, 1].flatMap((sx) =>
			[-1, 1].map((sz) =>
				mesh(turnedLeg(ph, 0.028, 10), m, [sx * (w / 2 - 0.03), 0, sz * (l / 2 - 0.03)])
			)
		),
		// the canopy's rails (no roof: from above you see the sheeted bed)
		...[-1, 1].flatMap((s) => [
			block([w, 0.035, 0.03], m, [0, ph - 0.02, s * (l / 2 - 0.03)], 0.008),
			block([0.03, 0.035, l], m, [s * (w / 2 - 0.03), ph - 0.02, 0], 0.008)
		]),
		...sheeted(w - 0.06, 0.3, l - 0.06).children,
		// a bolster under the sheet at the head
		mesh(puffy(w - 0.12, 0.08, 0.14, 0.04, 0.6), s, [0, 0.3, -l / 2 + 0.14]),
		block([w - 0.04, 0.34, 0.04], m, [0, 0.2, -l / 2 + 0.02], 0.01),
		// tatters hanging from the canopy rails, longer and shorter
		...[0, 1, 2].map((i) =>
			mesh(
				curtain(0.16, 0.3 + (i % 2) * 0.2, 2),
				rag,
				[-w / 2 + 0.03, ph - 0.32 - (i % 2) * 0.2, -l / 2 + 0.15 + i * 0.4],
				PI / 2
			)
		),
		...[0, 1].map((i) =>
			mesh(
				curtain(0.2, 0.45 - i * 0.15, 2),
				rag,
				[w / 2 - 0.03, ph - 0.47 + i * 0.15, -l / 2 + 0.25 + i * 0.6],
				-PI / 2
			)
		)
	]);
};

/** Dark mirror glass with a starburst crack. */
const crackedGlass = (): Texture =>
	memo('hcrackglass', () =>
		paint(64, 128, (g, w, h) => {
			const grad = g.createLinearGradient(0, 0, w, h);
			grad.addColorStop(0, '#4a5258');
			grad.addColorStop(1, '#1a1e22');
			g.fillStyle = grad;
			g.fillRect(0, 0, w, h);
			g.strokeStyle = 'rgba(230,240,245,0.75)';
			g.lineWidth = 1;
			const [cx, cy] = [w * 0.6, h * 0.35];
			for (let i = 0; i < 9; i++) {
				const a = (i / 9) * Math.PI * 2 + 0.3;
				g.beginPath();
				g.moveTo(cx, cy);
				g.lineTo(cx + Math.cos(a) * 30 + ((i * 7) % 5), cy + Math.sin(a) * 50);
				g.stroke();
			}
			for (const rr of [6, 14]) {
				g.beginPath();
				g.arc(cx, cy, rr, 0, Math.PI * 2);
				g.stroke();
			}
		})
	);

/** A cheval mirror on its stand, cracked; its dust sheet has slid off into a heap at the foot (story). */
export const chevalMirror = (): Group => {
	const m = ebony();
	return group([
		...[-1, 1].flatMap((s) => [
			mesh(rod(0.014, 0.62, 8), m, [s * 0.15, 0, 0]),
			block([0.03, 0.02, 0.2], m, [s * 0.15, 0, 0], 0.008)
		]),
		block([0.24, 0.46, 0.02], m, [0, 0.12, 0], 0.01),
		mesh(
			rbox(0.2, 0.42, 0.006, 0.002),
			painted('#ffffff', crackedGlass(), 0.1),
			[0, 0.35, 0.012],
			0,
			false
		),
		mesh(puffy(0.3, 0.05, 0.2, 0.04, 0.8), sheetM(), [0.02, 0.0, 0.16])
	]);
};

// ---------------------------------------------------------------------------------------------
// Fittings: windows, drapes, cobwebs, a portrait
// ---------------------------------------------------------------------------------------------

/** Moonlit glass: the night outside as an emissive map, so it glows faintly blue by day and night. */
const moonGlass = (seed: number): Material =>
	memo(
		`hmoonglass${seed}`,
		() =>
			new MeshPhysicalMaterial({
				color: '#1a2230',
				emissive: '#ffffff',
				emissiveMap: moonWindow(seed),
				emissiveIntensity: 1.1,
				roughness: 0.15,
				side: DoubleSide
			})
	);

/**
 * A gothic lancet window for a `w` × `h` hole (glass at z = 0, room on +z): a pointed-arch frame,
 * leaded lights, moonlit glass, a deep sill, tattered drapes hanging from an iron pole, a cobweb in
 * one corner. A `lightning` anchor on the glass: the hook flashes the pane and throws its shape on
 * the floor when lightning strikes.
 */
export const lancetWindow = (
	w: number,
	h: number,
	sill: number,
	seed: number,
	drape: Material
): Group => {
	const frame = ebony();
	const lead = iron();
	const face = 0.05;
	// an equilateral pointed arch: two arcs of radius W from the springers at y0 meet at the apex h
	const W = w;
	const y0 = h - W * 0.866;
	/** The right arc's points from the springer (0°) to the apex (60°); the left is its mirror. */
	const arc = Array.from({ length: 7 }, (_, i): [number, number] => {
		const a = ((i / 6) * PI) / 3;
		return [-W / 2 + W * Math.cos(a), y0 + W * Math.sin(a)];
	});
	const outline: [number, number][] = [
		[-W / 2, 0],
		[W / 2, 0],
		...arc,
		...arc
			.slice(0, -1)
			.reverse()
			.map(([x, y]): [number, number] => [-x, y])
	];
	const glassMesh = mesh(
		plate(`hlancet${w},${h}`, outline, 0.006),
		moonGlass(seed),
		[0, 0, -0.02],
		0,
		false
	);
	/** A frame bar from p to q (in the window's plane). */
	const barTo = ([x, y]: [number, number], [nx, ny]: [number, number]): Object3D => {
		const b = block(
			[0.035, Math.hypot(nx - x, ny - y) + 0.012, 0.05],
			frame,
			[0, -0.006, 0],
			0.006
		);
		const o = group([b], [x, y, 0]);
		o.rotation.z = -Math.atan2(nx - x, ny - y);
		return o;
	};
	const left = arc.map(([x, y]): [number, number] => [-x, y]);
	const parts: Object3D[] = [
		glassMesh,
		// the frame: the jambs, then short bars along both arcs up to the apex
		block([0.035, y0, 0.05], frame, [-W / 2, 0, 0], 0.006),
		block([0.035, y0, 0.05], frame, [W / 2, 0, 0], 0.006),
		...arc.slice(0, -1).map((p, i) => barTo(p, arc[i + 1])),
		...left.slice(0, -1).map((p, i) => barTo(p, left[i + 1])),
		// leaded lights: a mullion and two transoms
		block([0.008, h - 0.02, 0.012], lead, [0, 0, 0.004], 0.002),
		block([w - 0.02, 0.008, 0.012], lead, [0, y0 * 0.5, 0.004], 0.002),
		block([w - 0.02, 0.008, 0.012], lead, [0, y0, 0.004], 0.002),
		// a deep sill
		block([w + 0.12, 0.03, 0.15], frame, [0, -0.03, 0.05], 0.008),
		// tattered drapes on an iron pole
		bar(0.007, w + 0.5, lead, [0, h + 0.06, face + 0.06], 'x'),
		...[-1, 1].flatMap((s) => [
			mesh(ball(0.016, 8), lead, [s * (w / 2 + 0.26), h + 0.06, face + 0.06]),
			mesh(
				curtain(0.24, sill + h + 0.04, 3, 0.25, (s * 0.24) / 2),
				drape,
				[s * (w / 2 + 0.11), -sill + 0.02, face + 0.06],
				0,
				false
			)
		]),
		// a cobweb in the top corner of the reveal
		mesh(new PlaneGeometry(0.16, 0.16), webM(), [w / 2 - 0.06, h * 0.7, face + 0.02], 0, false),
		anchor('lightning', { label: 'Lightning', outline, sill }, [0, 0, -0.012])
	];
	return group(parts);
};

/**
 * A corner cobweb `s` across: the web's hub (the texture's top-left) at the origin, the web hanging
 * down and out along +x. Stand it in a room's top corner turned 45° so it spans the corner.
 */
export const cornerWeb = (s: number, flip = false): Group => {
	const o = mesh(new PlaneGeometry(s, s), webM(), [flip ? -s / 2 : s / 2, -s / 2, 0.004], 0, false);
	// flipped: the web reaches along −x (the texture mirrored, so its hub stays in the corner)
	if (flip) o.scale.x = -1;
	return group([o]);
};

/** A pale portrait in a gilt frame (wall piece). */
export const portrait = (w: number, h: number, seed: number): Group =>
	giltFrame(w, h, palePortrait(seed));

/** A heavy tattered drape, two-sided. */
export const drapeM = (c = '#3a1630'): Material => fabric(c, undefined, true);

export { HAUNT };
