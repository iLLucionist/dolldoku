/**
 * SPIKE-010 (throwaway): the ryokan's canvas textures, all seeded (`rng`, never `Math.random`):
 * tatami in a basket-weave of mats with cloth borders, shoji lattice over washi, karakami fusuma
 * paper with a mica print, hinoki boards, clay plaster, river-stone and slate floors, the red mōsen
 * runner, moss with fallen leaves for the table, raked gravel, charred cedar for the outside, and a
 * hanging scroll's ink landscape.
 */
import type { Texture } from 'three';
import { paint, rng } from './textures.ts';

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

/** A hex colour shifted lighter (+) or darker (−) by `k` (−1..1), as an rgb() string. */
const shade = (hex: string, k: number): string => {
	const n = parseInt(hex.slice(1), 16);
	const f = (c: number): number => Math.round(k >= 0 ? c + (255 - c) * k : c * (1 + k));
	return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
};

/** One tatami mat in the rectangle: woven rush along its length, cloth borders on the long sides. */
const mat = (
	g: Ctx,
	x: number,
	y: number,
	w: number,
	h: number,
	base: string,
	heri: string,
	r: () => number
): void => {
	const along = w > h; // the rush runs along the mat's long side
	g.fillStyle = shade(base, (r() - 0.5) * 0.08);
	g.fillRect(x, y, w, h);
	// the weave: fine lines across the mat's width, every few pixels
	g.strokeStyle = 'rgba(70,60,20,0.18)';
	g.lineWidth = 1;
	const step = 3;
	if (along)
		for (let yy = y + 1; yy < y + h; yy += step) {
			g.beginPath();
			g.moveTo(x, yy);
			g.lineTo(x + w, yy);
			g.stroke();
		}
	else
		for (let xx = x + 1; xx < x + w; xx += step) {
			g.beginPath();
			g.moveTo(xx, y);
			g.lineTo(xx, y + h);
			g.stroke();
		}
	// a faint sheen band
	const s = along ? g.createLinearGradient(x, y, x, y + h) : g.createLinearGradient(x, y, x + w, y);
	s.addColorStop(0, 'rgba(255,250,210,0)');
	s.addColorStop(0.5, 'rgba(255,250,210,0.12)');
	s.addColorStop(1, 'rgba(255,250,210,0)');
	g.fillStyle = s;
	g.fillRect(x, y, w, h);
	// the heri: dark cloth borders along the long sides
	const b = Math.min(w, h) * 0.07;
	g.fillStyle = heri;
	if (along) {
		g.fillRect(x, y, w, b);
		g.fillRect(x, y + h - b, w, b);
	} else {
		g.fillRect(x, y, b, h);
		g.fillRect(x + w - b, y, b, h);
	}
	// the short ends: a hairline
	g.strokeStyle = 'rgba(40,30,10,0.55)';
	g.lineWidth = 1.5;
	g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
};

/**
 * Tatami: one tile is a 1 × 1 world square of four 0.5 squares, each two mats laid in a basket
 * weave (two across, two along), so it tiles seamlessly at one repeat per world unit.
 */
export const tatami = (base: string, heri: string, seed: number): Texture =>
	paint(512, 512, (g, w) => {
		const r = rng(seed);
		const q = w / 2;
		for (const [cx, cy, across] of [
			[0, 0, true],
			[q, 0, false],
			[0, q, false],
			[q, q, true]
		] as [number, number, boolean][])
			for (const k of [0, 1])
				if (across) mat(g, cx, cy + (k * q) / 2, q, q / 2, base, heri, r);
				else mat(g, cx + (k * q) / 2, cy, q / 2, q, base, heri, r);
	});

/**
 * Shoji over washi: a 0.5 world tile of white paper behind a kumiko lattice (thin bars, a stile
 * down each side), with a faint fibre in the paper.
 */
export const shoji = (paper: string, wood: string, seed: number): Texture =>
	paint(256, 256, (g, w, h) => {
		const r = rng(seed);
		g.fillStyle = paper;
		g.fillRect(0, 0, w, h);
		g.strokeStyle = 'rgba(160,140,100,0.08)';
		for (let i = 0; i < 90; i++) {
			const x = r() * w;
			const y = r() * h;
			g.lineWidth = 0.5 + r();
			g.beginPath();
			g.moveTo(x, y);
			g.quadraticCurveTo(x + r() * 10, y + r() * 6, x + 6 + r() * 14, y + (r() - 0.5) * 8);
			g.stroke();
		}
		g.fillStyle = wood;
		// kumiko: three columns and four rows of panes per tile
		for (let i = 0; i <= 3; i++) g.fillRect((i * w) / 3 - 2, 0, 4, h);
		for (let j = 0; j <= 4; j++) g.fillRect(0, (j * h) / 4 - 2, w, 4);
		// the stiles where two panels meet
		g.fillRect(0, 0, 7, h);
		g.fillRect(w - 7, 0, 7, h);
		g.fillStyle = 'rgba(0,0,0,0.12)';
		for (let i = 0; i <= 3; i++) g.fillRect((i * w) / 3 + 2, 0, 1.5, h);
	});

/**
 * Karakami fusuma paper: a soft ground with a woodblock print of `motif` in mica (it catches the
 * light), and the lacquered edge of a panel every tile.
 */
export const fusuma = (
	ground: string,
	print: string,
	frame: string,
	motif: 'wave' | 'cloud',
	seed: number
): Texture =>
	paint(256, 256, (g, w, h) => {
		const r = rng(seed);
		g.fillStyle = ground;
		g.fillRect(0, 0, w, h);
		g.strokeStyle = print;
		g.fillStyle = print;
		if (motif === 'wave') {
			// seigaiha: overlapping fans of concentric arcs
			const R = 32;
			for (let row = -1; row <= h / (R / 2) + 1; row++)
				for (let col = -1; col <= w / R + 1; col++) {
					const cx = col * R + (row % 2 ? R / 2 : 0);
					const cy = row * (R / 2);
					for (let k = 4; k >= 1; k--) {
						g.beginPath();
						g.arc(cx, cy, (R / 2) * (k / 4) * 0.98, Math.PI, TAU);
						g.fillStyle = k % 2 ? ground : print;
						g.globalAlpha = 0.55;
						g.fill();
					}
				}
			g.globalAlpha = 1;
		} else {
			// clouds of mica: rounded puffs scattered, seeded
			g.globalAlpha = 0.5;
			for (let i = 0; i < 9; i++) {
				const x = r() * w;
				const y = r() * h;
				for (const dx of [-w, 0, w])
					for (let k = 0; k < 4; k++) {
						g.beginPath();
						g.ellipse(x + dx + k * 9 - 14, y + (k % 2) * 5, 11, 7, 0, 0, TAU);
						g.fill();
					}
			}
			g.globalAlpha = 1;
		}
		// the panel's lacquered edge and its little recessed pull
		g.fillStyle = frame;
		g.fillRect(0, 0, 6, h);
		g.fillRect(w - 6, 0, 6, h);
		g.globalAlpha = 0.9;
		g.beginPath();
		g.ellipse(w - 24, h * 0.55, 6, 9, 0, 0, TAU);
		g.fill();
		g.globalAlpha = 1;
	});

/** Pale hinoki boards, vertical (walls) or along (floors), `n` boards per tile, a soft grain. */
export const hinoki = (color: string, seed: number, n = 6, vertical = true): Texture =>
	paint(256, 256, (g, w, h) => {
		const r = rng(seed);
		g.fillStyle = color;
		g.fillRect(0, 0, w, h);
		const bw = (vertical ? w : h) / n;
		for (let i = 0; i < n; i++) {
			g.fillStyle = shade(color, (r() - 0.5) * 0.14);
			if (vertical) g.fillRect(i * bw, 0, bw, h);
			else g.fillRect(0, i * bw, w, bw);
			g.strokeStyle = 'rgba(90,55,20,0.16)';
			for (let k = 0; k < 6; k++) {
				const o = i * bw + 3 + r() * (bw - 6);
				const ph = r() * TAU;
				g.lineWidth = 0.6 + r() * 0.8;
				g.beginPath();
				for (let t = 0; t <= (vertical ? h : w); t += 8) {
					const d = Math.sin((t / (vertical ? h : w)) * TAU * 2 + ph) * 1.6;
					if (vertical) g.lineTo(o + d, t);
					else g.lineTo(t, o + d);
				}
				g.stroke();
			}
			g.fillStyle = 'rgba(60,35,10,0.4)';
			if (vertical) g.fillRect(i * bw, 0, 1.5, h);
			else g.fillRect(0, i * bw, w, 1.5);
		}
	});

/** Clay plaster (tsuchikabe): a sandy ground with straw flecks and a mottle. */
export const clay = (base: string, seed: number): Texture =>
	paint(256, 256, (g, w, h) => {
		const r = rng(seed);
		g.fillStyle = base;
		g.fillRect(0, 0, w, h);
		for (let i = 0; i < 40; i++) {
			const x = r() * w;
			const y = r() * h;
			const rad = 10 + r() * 30;
			const grad = g.createRadialGradient(x, y, 0, x, y, rad);
			const c = r() < 0.5 ? '255,240,210' : '90,60,30';
			grad.addColorStop(0, `rgba(${c},0.08)`);
			grad.addColorStop(1, `rgba(${c},0)`);
			g.fillStyle = grad;
			g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
		}
		for (let i = 0; i < 160; i++) {
			const x = r() * w;
			const y = r() * h;
			const a = r() * TAU;
			const l = 2 + r() * 6;
			g.strokeStyle = r() < 0.6 ? 'rgba(220,180,90,0.5)' : 'rgba(70,45,20,0.35)';
			g.lineWidth = 0.7;
			g.beginPath();
			g.moveTo(x, y);
			g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
			g.stroke();
		}
	});

/** Irregular stones set in mortar (the onsen floor), seeded; one tile per world unit. */
export const riverStone = (base: string, grout: string, seed: number): Texture =>
	paint(512, 512, (g, w, h) => {
		const r = rng(seed);
		g.fillStyle = grout;
		g.fillRect(0, 0, w, h);
		const n = 7;
		const cell = w / n;
		for (let i = 0; i < n; i++)
			for (let j = 0; j < n; j++) {
				const cx = (i + 0.5 + (r() - 0.5) * 0.3) * cell;
				const cy = (j + 0.5 + (r() - 0.5) * 0.3) * cell;
				const rx = cell * (0.4 + r() * 0.08);
				const ry = cell * (0.38 + r() * 0.08);
				const rot = r() * TAU;
				const tone = shade(base, (r() - 0.5) * 0.3);
				for (const dx of [-w, 0, w])
					for (const dy of [-h, 0, h]) {
						g.fillStyle = tone;
						g.beginPath();
						g.ellipse(cx + dx, cy + dy, rx, ry, rot, 0, TAU);
						g.fill();
						g.fillStyle = 'rgba(255,255,255,0.07)';
						g.beginPath();
						g.ellipse(cx + dx - rx * 0.2, cy + dy - ry * 0.25, rx * 0.5, ry * 0.4, rot, 0, TAU);
						g.fill();
					}
			}
	});

/** The mōsen: red felt with a soft nap. */
export const felt = (color: string, seed: number): Texture =>
	paint(128, 128, (g, w, h) => {
		const r = rng(seed);
		g.fillStyle = color;
		g.fillRect(0, 0, w, h);
		for (let i = 0; i < 500; i++) {
			g.fillStyle = r() < 0.5 ? 'rgba(255,200,180,0.06)' : 'rgba(40,0,0,0.08)';
			g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
		}
	});

/**
 * Moss for the table: deep greens in soft cushions, a scatter of fallen maple leaves (red, orange,
 * ochre) and a few pine needles. One tile spans about a world unit.
 */
export const mossLeaves = (seed: number): Texture =>
	paint(512, 512, (g, w, h) => {
		const r = rng(seed);
		g.fillStyle = '#3e5a2a';
		g.fillRect(0, 0, w, h);
		for (let i = 0; i < 260; i++) {
			const x = r() * w;
			const y = r() * h;
			const rad = 6 + r() * 22;
			g.fillStyle = shade(['#4f6e30', '#36521f', '#5d7a36', '#2e4619'][Math.floor(r() * 4)], 0);
			g.globalAlpha = 0.5;
			for (const dx of [-w, 0, w])
				for (const dy of [-h, 0, h]) {
					g.beginPath();
					g.arc(x + dx, y + dy, rad, 0, TAU);
					g.fill();
				}
		}
		g.globalAlpha = 1;
		for (let i = 0; i < 1800; i++) {
			g.fillStyle = r() < 0.5 ? 'rgba(150,190,80,0.35)' : 'rgba(20,35,10,0.35)';
			g.fillRect(r() * w, r() * h, 1.5, 1.5);
		}
		for (let i = 0; i < 46; i++) {
			const x = r() * w;
			const y = r() * h;
			const s = 6 + r() * 5;
			const c = ['#c0301e', '#d8541e', '#e08a2a', '#a8241a', '#c9a032'][Math.floor(r() * 5)];
			const a = r() * TAU;
			for (const dx of [-w, 0, w])
				for (const dy of [-h, 0, h]) mapleLeaf(g, x + dx, y + dy, s, a, c);
		}
	});

/** A five-lobed maple leaf of size `s` at (x, y), turned `a`. */
export const mapleLeaf = (
	g: Ctx,
	x: number,
	y: number,
	s: number,
	a: number,
	color: string
): void => {
	g.save();
	g.translate(x, y);
	g.rotate(a);
	g.fillStyle = color;
	g.beginPath();
	for (let i = 0; i <= 10; i++) {
		const t = (i / 10) * TAU - Math.PI / 2;
		const lobe = i % 2 === 0 ? 1 : 0.42;
		// the two lowest lobes are shorter
		const k = i === 4 || i === 6 ? 0.7 : lobe;
		g.lineTo(Math.cos(t) * s * k, Math.sin(t) * s * k);
	}
	g.closePath();
	g.fill();
	g.strokeStyle = 'rgba(80,10,0,0.35)';
	g.lineWidth = 0.6;
	g.beginPath();
	g.moveTo(0, 0);
	g.lineTo(0, s * 0.9);
	g.stroke();
	g.restore();
};

/** Raked gravel: pale grit raked into parallel furrows along the tile. */
export const gravel = (seed: number): Texture =>
	paint(256, 256, (g, w, h) => {
		const r = rng(seed);
		g.fillStyle = '#d6d0c2';
		g.fillRect(0, 0, w, h);
		for (let i = 0; i < 2400; i++) {
			g.fillStyle = r() < 0.5 ? 'rgba(120,112,100,0.35)' : 'rgba(255,255,250,0.45)';
			g.fillRect(r() * w, r() * h, 1.5, 1.5);
		}
		const n = 10;
		for (let i = 0; i < n; i++) {
			const y = (i + 0.5) * (h / n);
			const s = g.createLinearGradient(0, y - h / n / 2, 0, y + h / n / 2);
			s.addColorStop(0, 'rgba(90,80,70,0.25)');
			s.addColorStop(0.45, 'rgba(255,255,255,0.15)');
			s.addColorStop(1, 'rgba(90,80,70,0.25)');
			g.fillStyle = s;
			g.fillRect(0, y - h / n / 2, w, h / n);
		}
	});

/** Charred cedar (yakisugi) boards: near-black, a crackled alligator sheen. */
export const yakisugi = (seed: number): Texture =>
	paint(256, 256, (g, w, h) => {
		const r = rng(seed);
		g.fillStyle = '#1c1916';
		g.fillRect(0, 0, w, h);
		const n = 6;
		for (let i = 0; i < n; i++) {
			const x = (i * w) / n;
			g.fillStyle = shade('#26211c', (r() - 0.5) * 0.3);
			g.fillRect(x, 0, w / n, h);
			for (let k = 0; k < 40; k++) {
				g.fillStyle = 'rgba(120,110,100,0.12)';
				g.fillRect(x + 2 + r() * (w / n - 8), r() * h, 3 + r() * 6, 1);
			}
			g.fillStyle = 'rgba(0,0,0,0.6)';
			g.fillRect(x, 0, 1.5, h);
		}
	});

/** The hanging scroll's picture: misty mountains and a pine in sumi ink on silk, a red seal. */
export const inkLandscape = (seed: number): Texture =>
	paint(128, 320, (g, w, h) => {
		const r = rng(seed);
		g.fillStyle = '#efe6d0';
		g.fillRect(0, 0, w, h);
		for (let k = 0; k < 3; k++) {
			const base = h * (0.45 + k * 0.16);
			g.fillStyle = `rgba(30,30,34,${0.18 + k * 0.18})`;
			g.beginPath();
			g.moveTo(0, base);
			for (let x = 0; x <= w; x += 8)
				g.lineTo(x, base - Math.abs(Math.sin(x * 0.05 + k * 2 + r())) * (30 + k * 10));
			g.lineTo(w, h);
			g.lineTo(0, h);
			g.fill();
		}
		g.fillStyle = 'rgba(239,230,208,0.7)';
		g.fillRect(0, h * 0.62, w, 10);
		g.strokeStyle = 'rgba(20,20,20,0.85)';
		g.lineWidth = 2;
		g.beginPath();
		g.moveTo(w * 0.7, h * 0.9);
		g.lineTo(w * 0.66, h * 0.55);
		g.stroke();
		g.fillStyle = 'rgba(20,30,20,0.8)';
		for (const [dx, dy] of [
			[-10, 0],
			[8, -12],
			[-4, -24]
		])
			g.fillRect(w * 0.66 + dx - 10, h * 0.55 + dy, 22, 5);
		// calligraphy down the side and a red seal
		g.fillStyle = 'rgba(20,20,20,0.8)';
		for (let i = 0; i < 6; i++) g.fillRect(12, 20 + i * 16, 6 + r() * 4, 9);
		g.fillStyle = '#b8281e';
		g.fillRect(11, 124, 11, 11);
	});
