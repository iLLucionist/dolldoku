/**
 * SPIKE-002 round 5 (throwaway): the 1980s mainframe office's wall fittings, story props and the
 * desk the model stands on.
 * - Wall pieces (back on z = 0, front toward +z, origin at the bottom centre unless noted):
 *   fluorescent strip lights, a wall clock, a cork notice board, a framed org chart, a status board,
 *   a motivational poster with an invented slogan, venetian blinds onto a painted mural.
 * - Story props, after the _Nutshell Studies_: a tape unspooled across the floor from a dropped
 *   reel, coffee spilt over punched cards, a shredder jammed on a print-out, a lifted floor tile
 *   over the cable void, files dropped from a drawer.
 * - The desk under the model: a dark walnut-laminate top with a giant green desk blotter, and,
 *   behind the back edges, a giant punched card and a paper clip.
 */
import { type Group, type Material, type Object3D, TorusGeometry } from 'three';
import { anchor } from './ambient.ts';
import { at } from './house.ts';
import { block, disc, group, leather, mesh, painted, plate, rbox, rod } from './kit.ts';
import { lay, spill } from './story.ts';
import { rng, tiled } from './textures.ts';
import {
	at3,
	dark,
	mug,
	paperM,
	putty,
	ribbon,
	shredder,
	small,
	type V3
} from './theme-retro-kit.ts';
import {
	chrome,
	corkArt,
	flat,
	fluoro,
	greenBar,
	laminateGrain,
	mapped,
	mimicArt,
	muralArt,
	orgChartArt,
	posterArt,
	punchCard,
	raisedFloor,
	reelArt,
	RETRO
} from './theme-retro-tex.ts';

const PI = Math.PI;
const TAU = Math.PI * 2;

// ---------------------------------------------------------------------------------------------
// Wall pieces
// ---------------------------------------------------------------------------------------------

/**
 * A wall-mounted fluorescent strip light `len` long: a putty housing with a prismatic diffuser
 * (lit by day, off at night unless `allNight`). `flicker` adds a flickering `glow` on the wall below.
 */
export const stripLight = (len: number, name: string, allNight = false, flicker = false): Group =>
	group([
		block([len, 0.035, 0.05], putty(), [0, 0, 0.025], 0.008),
		small(rbox(len - 0.03, 0.012, 0.04, 0.004), fluoro(name, allNight), [0, -0.004, 0.028]),
		...(flicker
			? [
					anchor(
						'glow',
						{
							label: 'Strip light',
							radius: [len * 0.6, 0.25],
							color: '#e8f8e8',
							strength: 0.3,
							mode: 'flicker',
							speed: 1.4,
							wall: true
						},
						[0, -0.2, 0.01]
					)
				]
			: [])
	]);

/** A wall clock (origin at its centre): a putty rim, a cream dial, hour ticks and two black hands. */
export const wallClock = (): Group => {
	const ink = painted('#1a1a1a', undefined, 0.4);
	const face = mesh(disc(24), painted('#f4efe0', undefined, 0.6), [0, 0, 0.031], 0, false);
	face.scale.setScalar(0.082);
	const hand = (l: number, w: number, a: number, z: number): Object3D => {
		const h = group([small(rbox(w, l, 0.003, 0.001), ink, [0, l / 2 - 0.008, 0])], [0, 0, z]);
		h.rotation.z = a;
		return h;
	};
	return group([
		small(rod(0.09, 0.03, 24), putty()).rotateX(PI / 2),
		face,
		hand(0.05, 0.008, -2.2, 0.034),
		hand(0.07, 0.005, 0.6, 0.036),
		anchor('clockhand', { label: 'Wall clocks' }, [0, 0, 0.037]),
		...Array.from({ length: 12 }, (_, i) => {
			const a = (i / 12) * TAU;
			const t = small(rbox(0.004, 0.012, 0.002, 0.001), ink, [
				Math.sin(a) * 0.07,
				Math.cos(a) * 0.07,
				0.033
			]);
			t.rotation.z = -a;
			return t;
		})
	]);
};

/** A picture `w` × `h` in a thin frame of `frame` (origin at the bottom centre). */
const framed = (w: number, h: number, art: Material, frame: Material): Group =>
	group([
		block([w + 0.03, h + 0.03, 0.015], frame, [0, -0.015, 0], 0.004),
		small(rbox(w, h, 0.004, 0.001), art, [0, h / 2, 0.009])
	]);

/** The cork notice board in an aluminium frame. */
export const corkBoard = (w: number, h: number): Group =>
	framed(w, h, mapped(corkArt(), 0.9), chrome());

/** The org chart under glass in a black frame, one box crossed out. */
export const orgChart = (w: number, h: number): Group =>
	framed(w, h, mapped(orgChartArt(), 0.4), dark());

/** The motivational poster in a slim black frame: a sunset peak, an invented word and slogan. */
export const poster = (w: number, h: number): Group =>
	framed(w, h, mapped(posterArt('PERSEVERANCE', 'Every record counts.'), 0.4), dark());

/** The computer room's status board: a mimic diagram on enamel with a `lamps` anchor blinking over its drives. */
export const statusBoard = (w: number, h: number): Group =>
	group([
		framed(w, h, mapped(mimicArt(), 0.5), painted(RETRO.slate, undefined, 0.5)),
		anchor(
			'lamps',
			{
				label: 'Lamp panels',
				points: [-0.31, -0.155, 0, 0.155, 0.31].flatMap((x) =>
					[0.78, 0.22].map((v): V3 => [x * w, v * h, 0.014])
				),
				colors: ['#6aff7a', '#ffb02a', '#6aff7a', '#ff4a2a'],
				pattern: 'status',
				rate: 1,
				size: 0.016
			},
			[0, 0, 0]
		)
	]);

/** Venetian blinds, half tilted, over a painted lakeside mural instead of a window (no window in this building). */
export const muralBlinds = (w: number, h: number): Group => {
	const slat = painted('#e8dfc8', undefined, 0.4);
	const n = Math.round(h / 0.024);
	return group([
		small(rbox(w, h, 0.004, 0.001), mapped(muralArt(), 0.8), [0, h / 2, 0.004]),
		block([w + 0.04, 0.02, 0.05], putty(), [0, -0.02, 0.02], 0.004),
		block([w + 0.04, 0.02, 0.03], putty(), [0, h, 0.015], 0.004),
		...[-1, 1].map((s) => block([0.02, h, 0.03], putty(), [(s * (w + 0.02)) / 2, 0, 0.015], 0.004)),
		block([w, 0.025, 0.035], slat, [0, h - 0.025, 0.035], 0.004),
		...Array.from({ length: n }, (_, i) =>
			small(rbox(w - 0.01, 0.003, 0.026, 0.001), slat, [0, h - 0.04 - i * 0.024, 0.04]).rotateX(0.6)
		),
		small(rod(0.0015, h * 0.6), slat, [w * 0.4, h * 0.35, 0.055])
	]);
};

// ---------------------------------------------------------------------------------------------
// Story props
// ---------------------------------------------------------------------------------------------

/** A tape reel dropped on the floor, its tape unspooled in loose loops across the raised floor toward +x. */
export const unspooledTape = (seed: number): Group => {
	const r = rng(seed);
	const pts: V3[] = [];
	let [x, z, a] = [0.06, 0, 0.2];
	for (let i = 0; i < 70; i++) {
		a += (r() - 0.45) * 0.6 + Math.sin(i * 0.35) * 0.25;
		x += Math.cos(a) * 0.022;
		z += Math.sin(a) * 0.022;
		pts.push([x, 0.004 + (i % 7) * 0.0003, z]);
	}
	const tape = painted('#4a2c18', undefined, 0.2);
	const reel = mesh(disc(24), mapped(reelArt(), 0.4), [0, 0.011, 0], 0, false);
	reel.rotation.x = -PI / 2;
	reel.scale.setScalar(0.075);
	return group([
		small(rod(0.077, 0.01, 24), painted('#8a9098', undefined, 0.3)),
		reel,
		small(ribbon(`tape${seed}`, pts, 0.02), tape)
	]);
};

/** A mug knocked over, coffee run across a spill of punched cards. */
export const coffeeOverCards = (seed: number): Group => {
	const r = rng(seed);
	return group([
		...Array.from({ length: 7 }, (_, i) =>
			small(
				rbox(0.09, 0.002, 0.04, 0.001),
				mapped(punchCard(seed + (i % 3)), 0.7),
				[(r() - 0.5) * 0.22, 0.001 + i * 0.0006, (r() - 0.5) * 0.16],
				r() * PI
			)
		),
		spill(0.07, seed, painted('#3a1e0c', undefined, 0.05), [0.04, 0.006, 0.01]),
		at3(lay(mug(RETRO.mustard), 0, PI / 2 - 0.1), [0.1, 0, -0.02], 0.8)
	]);
};

/** The shredder jammed on a green-bar print-out: the sheet half fed, crumpled up out of the slot, strips on the floor. */
export const jammedShredder = (seed: number): Group => {
	const r = rng(seed);
	const sheet = mapped(greenBar(), 0.85, '#ffffff', true);
	return group([
		shredder(),
		small(
			ribbon(
				`jam${seed}`,
				[
					[0, 0.25, 0],
					[0.005, 0.3, 0],
					[-0.01, 0.34, 0.01],
					[0.01, 0.37, 0.03],
					[0.02, 0.36, 0.08]
				],
				0.1
			),
			sheet
		),
		...Array.from({ length: 6 }, () =>
			small(
				rbox(0.005, 0.001, 0.07, 0.0005),
				paperM(),
				[0.1 + r() * 0.1, 0.001, (r() - 0.5) * 0.15],
				r() * PI
			)
		)
	]);
};

/** A raised-floor tile lifted out and leant aside, the dark void and its cables showing. */
export const liftedTile = (): Group => {
	const tileM = mapped(tiled(raisedFloor(), 0.25, 0.25), 0.45);
	const tile = small(rbox(0.25, 0.018, 0.25, 0.003), tileM, [0, 0, 0]);
	tile.rotation.set(0, 0, 1.2);
	tile.position.set(0.24, 0.12, 0);
	return group([
		small(rbox(0.25, 0.002, 0.25, 0.001), painted('#0c0e10', undefined, 0.95), [0, 0.001, 0]),
		...['#2a4ea0', '#c43a2a', '#e8e2cc'].map((c, i) =>
			small(
				ribbon(
					`cable${i}`,
					[
						[-0.12, 0.003, -0.06 + i * 0.05],
						[-0.02, 0.003, -0.04 + i * 0.05],
						[0.11, 0.003, -0.07 + i * 0.06]
					],
					0.012
				),
				painted(c, undefined, 0.5)
			)
		),
		tile,
		small(rbox(0.05, 0.03, 0.03, 0.006), chrome(), [0.2, 0.015, 0.16])
	]);
};

/** Manila files dropped from an open drawer, papers fanned out of them. */
export const droppedFiles = (seed: number): Group => {
	const r = rng(seed);
	const manila = painted('#d9b878', undefined, 0.8);
	return group([
		...Array.from({ length: 4 }, (_, i) =>
			small(
				rbox(0.1, 0.004, 0.13, 0.002),
				manila,
				[(r() - 0.5) * 0.2, 0.002 + i * 0.004, (r() - 0.5) * 0.16],
				r() * PI
			)
		),
		...Array.from({ length: 6 }, (_, i) =>
			small(
				rbox(0.075, 0.002, 0.1, 0.001),
				paperM(),
				[(r() - 0.5) * 0.36, 0.0012 + i * 0.0004, (r() - 0.5) * 0.3],
				r() * PI
			)
		)
	]);
};

// ---------------------------------------------------------------------------------------------
// The desk under the model
// ---------------------------------------------------------------------------------------------

/** The desk top: a dark walnut laminate, satin, its grain running long. */
export const deskTop = (): Material =>
	flat('#ffffff', tiled(laminateGrain('#4a3020', '#1e120a', 91), 40, 40), 0.55);

/** The desk top's surface height. */
const Y = -0.3;

/**
 * A giant green leather desk blotter under the house, tan leather corners; behind the back edges,
 * a giant punched card and a paper clip at real scale.
 */
export const bench = (): Object3D[] => {
	const corner = leather('#8a5a32');
	const W = 8.4;
	const D = 7.2;
	// a leather corner: a triangle with legs along -x and -z from the blotter's (+x, +z) corner, turned to each corner
	const tri = (sx: number, sz: number): Object3D => {
		const m = mesh(
			plate(
				'rtcorner',
				[
					[0, 0],
					[-0.9, 0],
					[0, 0.9]
				],
				0.03
			),
			corner,
			[0, 0, 0],
			0,
			false
		);
		m.rotation.x = -PI / 2;
		const turn = sx > 0 ? (sz > 0 ? 0 : PI / 2) : sz > 0 ? -PI / 2 : PI;
		return group([m], [(sx * W) / 2, Y + 0.035, (sz * D) / 2], turn);
	};
	const card = small(
		rbox(4.4, 0.01, 2.0, 0.05),
		mapped(punchCard(4471), 0.7),
		[-2.6, Y + 0.005, -5.0],
		0.18
	);
	const clip = small(
		new TorusGeometry(0.5, 0.05, 6, 24, PI * 1.4),
		painted('#c9ccd0', undefined, 0.2),
		[4.6, Y + 0.05, -3.9]
	);
	clip.rotation.set(-PI / 2, 0, 0.7);
	return [
		mesh(rbox(W, 0.03, D, 0.01), flat('#1f3a2c', undefined, 0.6), [0, Y + 0.015, 0], 0, false),
		...[-1, 1].flatMap((sx) => [-1, 1].map((sz) => tri(sx, sz))),
		card,
		clip,
		// a giant cream mug of coffee off the back-left corner
		at(
			group([
				small(rod(0.3, 0.6, 24), painted('#e8dfc8', undefined, 0.3)),
				small(rod(0.27, 0.02, 24), painted('#2a1408', undefined, 0.1), [0, 0.57, 0])
			]),
			-4.8,
			-3.6,
			0,
			Y
		)
	];
};
