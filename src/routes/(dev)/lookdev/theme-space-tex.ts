/**
 * SPIKE-002 round 4 (throwaway): canvas textures for the aether-station theme (Victorian
 * retro-futurism): riveted iron and brass hull plates, mahogany panelling with brass inlay, a
 * stencilled cabin paper with gilt pinstripes, buttoned leather and louvred iron dados, a chequered
 * tread-plate deck, enamel pressure-gauge faces (one cracked), a parchment star chart, engraved
 * brass plaques, the starfield with its ringed planet behind the portholes, and the table: midnight
 * velvet embroidered with stars under an engraved brass star map. All seeded (`rng`), never
 * `Math.random`.
 */
import type { Texture } from 'three';
import { paint, rng } from './textures.ts';

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

/** A hex colour lightened (k > 0) or darkened (k < 0) by mixing with white or black. */
export const shade = (hex: string, k: number): string => {
	const n = parseInt(hex.slice(1), 16);
	const mix = (c: number): number => Math.round(k > 0 ? c + (255 - c) * k : c * (1 + k));
	const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(mix);
	return `rgb(${r},${g},${b})`;
};

/** Soft tarnish blotches: a well-kept ship, lightly worn. */
const tarnish = (g: Ctx, w: number, h: number, r: () => number, amount = 1): void => {
	for (let i = 0; i < 8 * amount; i++) {
		const x = r() * w;
		const y = r() * h;
		const rad = 12 + r() * 36;
		const grad = g.createRadialGradient(x, y, 0, x, y, rad);
		grad.addColorStop(0, `rgba(30,20,10,${0.04 + r() * 0.06})`);
		grad.addColorStop(1, 'rgba(30,20,10,0)');
		g.fillStyle = grad;
		g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
	}
};

/** A domed rivet head with a highlight. */
const rivet = (g: Ctx, x: number, y: number, base: string, rad = 2.6): void => {
	g.fillStyle = shade(base, -0.5);
	g.beginPath();
	g.arc(x + 0.8, y + 0.9, rad, 0, TAU);
	g.fill();
	g.fillStyle = shade(base, 0.2);
	g.beginPath();
	g.arc(x, y, rad * 0.9, 0, TAU);
	g.fill();
	g.fillStyle = 'rgba(255,255,255,0.6)';
	g.beginPath();
	g.arc(x - rad * 0.3, y - rad * 0.3, rad * 0.35, 0, TAU);
	g.fill();
};

/** A row of rivets from (x0, y0) to (x1, y1), `n` of them. */
const rivets = (
	g: Ctx,
	x0: number,
	y0: number,
	x1: number,
	y1: number,
	n: number,
	base: string,
	rad?: number
): void => {
	for (let i = 0; i < n; i++) {
		const t = (i + 0.5) / n;
		rivet(g, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, base, rad);
	}
};

/**
 * Riveted hull plates (one repeat = 0.5 world): two courses of plates with staggered butt joints,
 * each plate catching the light a little differently, rivet rows along every seam, light tarnish.
 * `band` paints a polished brass rubbing strip across the middle (continues round the room).
 */
export const plating = (
	base: string,
	seam: string,
	rivetC: string,
	seed: number,
	band?: string
): Texture =>
	paint(256, 256, (g, w, h) => {
		const r = rng(seed);
		g.fillStyle = seam;
		g.fillRect(0, 0, w, h);
		for (let row = 0; row < 2; row++) {
			const y = row * 128;
			const off = row ? 64 : 0;
			for (let c = -1; c < 2; c++) {
				const x = c * 128 + off;
				const grad = g.createLinearGradient(x, y, x + 128, y + 128);
				const v = (r() - 0.5) * 0.14;
				grad.addColorStop(0, shade(base, 0.08 + v));
				grad.addColorStop(1, shade(base, -0.1 + v));
				g.fillStyle = grad;
				g.fillRect(x + 2, y + 2, 124, 124);
				g.fillStyle = 'rgba(255,255,255,0.14)';
				g.fillRect(x + 2, y + 2, 124, 1.5);
				g.fillStyle = 'rgba(0,0,0,0.2)';
				g.fillRect(x + 2, y + 124, 124, 2);
				rivets(g, x + 2, y + 9, x + 126, y + 9, 8, rivetC);
				rivets(g, x + 9, y + 18, x + 9, y + 118, 6, rivetC);
			}
		}
		if (band) {
			const grad = g.createLinearGradient(0, 104, 0, 124);
			grad.addColorStop(0, shade(band, 0.35));
			grad.addColorStop(0.5, band);
			grad.addColorStop(1, shade(band, -0.4));
			g.fillStyle = grad;
			g.fillRect(0, 106, w, 16);
			for (let x = 8; x < w; x += 32) rivet(g, x, 114, band, 2.2);
		}
		tarnish(g, w, h, r, 1);
	});

/** Wood grain streaks over a rectangle. */
const grain = (
	g: Ctx,
	x: number,
	y: number,
	w: number,
	h: number,
	dark: string,
	r: () => number
): void => {
	g.save();
	g.beginPath();
	g.rect(x, y, w, h);
	g.clip();
	g.strokeStyle = dark;
	for (let i = 0; i < w / 4; i++) {
		const gx = x + r() * w;
		g.globalAlpha = 0.08 + r() * 0.16;
		g.lineWidth = 0.6 + r() * 1.4;
		g.beginPath();
		for (let yy = y; yy <= y + h; yy += 8) g.lineTo(gx + Math.sin(yy * 0.03 + i) * 2.5, yy);
		g.stroke();
	}
	g.restore();
	g.globalAlpha = 1;
};

/**
 * Mahogany panelling (one repeat = 0.5 world): two raised panels side by side in a stile-and-rail
 * frame, each panel ringed by a fine brass inlay line with a brass compass star at its centre.
 */
export const panelling = (woodC: string, inlay: string, seed: number): Texture =>
	paint(256, 256, (g, w, h) => {
		const r = rng(seed);
		g.fillStyle = shade(woodC, -0.15);
		g.fillRect(0, 0, w, h);
		grain(g, 0, 0, w, h, shade(woodC, -0.6), r);
		for (let i = 0; i < 2; i++) {
			const x = i * 128 + 16;
			const y = 16;
			const pw = 96;
			const ph = h - 32;
			// the raised field: lit on its top-left bevel, shadowed bottom-right
			g.fillStyle = 'rgba(0,0,0,0.35)';
			g.fillRect(x + 2, y + 2, pw, ph);
			g.fillStyle = woodC;
			g.fillRect(x, y, pw, ph);
			grain(g, x, y, pw, ph, shade(woodC, -0.55), r);
			g.fillStyle = 'rgba(255,230,200,0.12)';
			g.fillRect(x, y, pw, 3);
			g.fillRect(x, y, 3, ph);
			// the inlay line and its corner squares
			g.strokeStyle = inlay;
			g.lineWidth = 2;
			g.strokeRect(x + 10, y + 10, pw - 20, ph - 20);
			g.fillStyle = inlay;
			for (const [cx, cy] of [
				[x + 10, y + 10],
				[x + pw - 10, y + 10],
				[x + 10, y + ph - 10],
				[x + pw - 10, y + ph - 10]
			])
				g.fillRect(cx - 3, cy - 3, 6, 6);
			// an eight-point compass star
			const [sx, sy] = [x + pw / 2, y + ph / 2];
			g.beginPath();
			for (let k = 0; k < 16; k++) {
				const a = (k / 16) * TAU - Math.PI / 2;
				const rad = k % 2 ? 4 : k % 4 ? 9 : 15;
				g.lineTo(sx + Math.cos(a) * rad, sy + Math.sin(a) * rad);
			}
			g.closePath();
			g.fill();
		}
		tarnish(g, w, h, r, 0.5);
	});

/**
 * A stencilled cabin paper (one repeat = 0.5 world): pale enamel with paired gilt pinstripes and a
 * powdering of small stencilled stars and crescent moons between them.
 */
export const stencilled = (base: string, stripe: string, motif: string, seed: number): Texture =>
	paint(256, 256, (g, w, h) => {
		const r = rng(seed);
		g.fillStyle = base;
		g.fillRect(0, 0, w, h);
		g.fillStyle = stripe;
		for (const x of [0, 128]) {
			g.fillRect(x + 4, 0, 2, h);
			g.fillRect(x + 10, 0, 1, h);
		}
		g.fillStyle = motif;
		for (let row = 0; row < 4; row++)
			for (let c = 0; c < 2; c++) {
				const x = c * 128 + 66;
				const y = row * 64 + 32;
				if ((row + c) % 2) {
					g.beginPath();
					g.arc(x, y, 9, 0, TAU);
					g.fill();
					g.fillStyle = base;
					g.beginPath();
					g.arc(x + 4, y - 3, 8, 0, TAU);
					g.fill();
					g.fillStyle = motif;
				} else {
					g.beginPath();
					for (let k = 0; k < 10; k++) {
						const a = (k / 10) * TAU - Math.PI / 2;
						const rad = k % 2 ? 4 : 10;
						g.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
					}
					g.fill();
				}
			}
		// a few tiny dots of stars
		for (let i = 0; i < 24; i++) {
			g.globalAlpha = 0.6;
			g.beginPath();
			g.arc(r() * w, r() * h, 1.2, 0, TAU);
			g.fill();
		}
		g.globalAlpha = 1;
	});

/** Deep-buttoned leather for a padded dado (one repeat square, the dado's height). */
export const buttoned = (base: string): Texture =>
	paint(256, 256, (g, w, h) => {
		g.fillStyle = base;
		g.fillRect(0, 0, w, h);
		const s = 64;
		for (let i = -1; i <= w / s; i++)
			for (let j = -1; j <= (h / s) * 2; j++) {
				const cx = i * s + (j % 2 ? s / 2 : 0);
				const cy = j * s * 0.5 + s / 2;
				const grad = g.createRadialGradient(cx, cy - 6, 4, cx, cy, s * 0.6);
				grad.addColorStop(0, shade(base, 0.25));
				grad.addColorStop(1, shade(base, -0.3));
				g.fillStyle = grad;
				g.beginPath();
				g.moveTo(cx, cy - s / 2);
				g.lineTo(cx + s / 2, cy);
				g.lineTo(cx, cy + s / 2);
				g.lineTo(cx - s / 2, cy);
				g.fill();
				g.fillStyle = shade(base, -0.55);
				g.beginPath();
				g.arc(cx, cy + s / 2, 3.2, 0, TAU);
				g.fill();
			}
	});

/** A riveted iron dado (one repeat square, the dado's height): a plate with louvred vents. */
export const louvred = (base: string, rivetC: string, seed: number): Texture =>
	paint(256, 256, (g, w, h) => {
		const r = rng(seed);
		g.fillStyle = shade(base, -0.4);
		g.fillRect(0, 0, w, h);
		g.fillStyle = base;
		g.fillRect(3, 3, w - 6, h - 6);
		for (let k = 0; k < 8; k++) {
			g.fillStyle = shade(base, -0.65);
			g.fillRect(40, 54 + k * 20, w - 80, 9);
			g.fillStyle = 'rgba(255,240,210,0.22)';
			g.fillRect(40, 63 + k * 20, w - 80, 1.5);
		}
		rivets(g, 0, 18, w, 18, 8, rivetC, 3);
		rivets(g, 0, h - 14, w, h - 14, 8, rivetC, 3);
		tarnish(g, w, h, r, 0.8);
	});

/** A floor's colour map and greyscale bump map. */
export type Floor = { map: Texture; bump: Texture };

/** Draws a floor twice: in colour, then as a height map (`bump` true) for the bump. */
const floor = (draw: (g: Ctx, w: number, bump: boolean) => void): Floor => ({
	map: paint(256, 256, (g, w) => draw(g, w, false)),
	bump: paint(256, 256, (g, w) => draw(g, w, true), false)
});

/** Chequer tread plate (raised lozenges in a herringbone), 2 × 2 plates a repeat with riveted seams. */
export const treadPlate = (base: string, seed: number): Floor =>
	floor((g, w, bump) => {
		const r = rng(seed);
		g.fillStyle = bump ? '#808080' : base;
		g.fillRect(0, 0, w, w);
		for (let i = 0; i < 2; i++)
			for (let j = 0; j < 2; j++) {
				const v = (r() - 0.5) * 0.1;
				if (!bump) {
					g.fillStyle = shade(base, v);
					g.fillRect(i * 128 + 2, j * 128 + 2, 124, 124);
				}
				for (let a = 0; a < 8; a++)
					for (let b = 0; b < 8; b++) {
						const x = i * 128 + 8 + a * 16;
						const y = j * 128 + 8 + b * 16;
						const ang = (a + b) % 2 ? 0.8 : -0.8;
						g.save();
						g.translate(x, y);
						g.rotate(ang);
						g.fillStyle = bump ? '#e0e0e0' : shade(base, 0.22 + v);
						g.beginPath();
						g.ellipse(0, 0, 6, 1.6, 0, 0, TAU);
						g.fill();
						g.restore();
					}
				g.fillStyle = bump ? '#303030' : shade(base, -0.55);
				g.fillRect(i * 128, j * 128, 128, 2);
				g.fillRect(i * 128, j * 128, 2, 128);
				if (!bump) {
					rivets(g, i * 128 + 2, j * 128 + 6, i * 128 + 126, j * 128 + 6, 6, '#b08a4a', 2);
				}
			}
		if (!bump) tarnish(g, w, w, r, 1.2);
	});

/** Deep space for the portholes: nebula haze, a few hundred stars, a ringed planet. */
export const starfield = (seed: number): Texture =>
	paint(256, 256, (g, w, h) => {
		const r = rng(seed);
		g.fillStyle = '#04050f';
		g.fillRect(0, 0, w, h);
		for (const c of ['70,60,160', '40,100,150', '160,90,60']) {
			const x = r() * w;
			const y = r() * h;
			const rad = 60 + r() * 80;
			const grad = g.createRadialGradient(x, y, 0, x, y, rad);
			grad.addColorStop(0, `rgba(${c},0.3)`);
			grad.addColorStop(1, `rgba(${c},0)`);
			g.fillStyle = grad;
			g.fillRect(0, 0, w, h);
		}
		for (let i = 0; i < 260; i++) {
			const t = r();
			g.fillStyle = t < 0.2 ? '#ffd9a0' : t < 0.35 ? '#a8c8ff' : '#ffffff';
			g.globalAlpha = 0.35 + r() * 0.65;
			g.beginPath();
			g.arc(r() * w, r() * h, 0.4 + r() * r() * 1.6, 0, TAU);
			g.fill();
		}
		g.globalAlpha = 1;
		// the ringed planet, banded like Saturn, its ring passing in front
		const [px, py] = [w * 0.6, h * 0.58];
		const ringPath = (front: boolean): void => {
			g.strokeStyle = 'rgba(240,215,170,0.85)';
			g.lineWidth = 5;
			g.beginPath();
			g.ellipse(px, py, 78, 17, -0.3, front ? 0 : Math.PI, front ? Math.PI : TAU);
			g.stroke();
			g.strokeStyle = 'rgba(180,140,100,0.6)';
			g.lineWidth = 2;
			g.beginPath();
			g.ellipse(px, py, 88, 20, -0.3, front ? 0 : Math.PI, front ? Math.PI : TAU);
			g.stroke();
		};
		ringPath(false);
		g.save();
		g.beginPath();
		g.arc(px, py, 44, 0, TAU);
		g.clip();
		const grad = g.createRadialGradient(px - 18, py - 18, 4, px, py, 48);
		grad.addColorStop(0, '#f6d29a');
		grad.addColorStop(0.65, '#b0703a');
		grad.addColorStop(1, '#1a0c08');
		g.fillStyle = grad;
		g.fillRect(px - 50, py - 50, 100, 100);
		g.globalAlpha = 0.25;
		g.fillStyle = '#5a2a14';
		for (const dy of [-18, -6, 10, 22]) g.fillRect(px - 50, py + dy, 100, 4);
		g.restore();
		g.globalAlpha = 1;
		ringPath(true);
	});

/**
 * An enamel pressure-gauge face: ivory dial, black ticks and numerals, a red zone; `cracked`
 * puts the needle hard into the red and a starburst crack across the glass.
 */
export const gaugeFace = (seed: number, cracked = false, needle = true): Texture =>
	paint(128, 128, (g, w) => {
		const r = rng(seed);
		const c = w / 2;
		g.fillStyle = '#2a1a0c';
		g.fillRect(0, 0, w, w);
		g.fillStyle = '#f4ead2';
		g.beginPath();
		g.arc(c, c, 60, 0, TAU);
		g.fill();
		const a0 = Math.PI * 0.75;
		const span = Math.PI * 1.5;
		g.strokeStyle = '#c42a1a';
		g.lineWidth = 9;
		g.beginPath();
		g.arc(c, c, 46, a0 + span * 0.75, a0 + span);
		g.stroke();
		g.strokeStyle = '#1a1410';
		for (let k = 0; k <= 20; k++) {
			const a = a0 + (k / 20) * span;
			const long = k % 5 === 0;
			g.lineWidth = long ? 2.5 : 1.2;
			g.beginPath();
			g.moveTo(c + Math.cos(a) * (long ? 38 : 43), c + Math.sin(a) * (long ? 38 : 43));
			g.lineTo(c + Math.cos(a) * 52, c + Math.sin(a) * 52);
			g.stroke();
		}
		const v = cracked ? 0.97 : 0.3 + r() * 0.35;
		const na = a0 + v * span;
		g.strokeStyle = needle ? '#111' : 'rgba(0,0,0,0)';
		g.lineWidth = 3;
		g.beginPath();
		g.moveTo(c - Math.cos(na) * 8, c - Math.sin(na) * 8);
		g.lineTo(c + Math.cos(na) * 46, c + Math.sin(na) * 46);
		g.stroke();
		g.fillStyle = '#b08a3a';
		g.beginPath();
		g.arc(c, c, 5, 0, TAU);
		g.fill();
		if (cracked) {
			g.strokeStyle = 'rgba(255,255,255,0.9)';
			g.lineWidth = 1.3;
			const [sx, sy] = [c - 16, c - 20];
			for (let k = 0; k < 9; k++) {
				let [x, y] = [sx, sy];
				const a = (k / 9) * TAU + r() * 0.5;
				g.beginPath();
				g.moveTo(x, y);
				for (let s = 0; s < 5; s++) {
					x += Math.cos(a + (r() - 0.5) * 0.8) * 11;
					y += Math.sin(a + (r() - 0.5) * 0.8) * 11;
					g.lineTo(x, y);
				}
				g.stroke();
			}
		}
	});

/** A parchment star chart: foxed paper, a coordinate grid, constellations joined up, a compass rose. */
export const starChart = (seed: number): Texture =>
	paint(256, 192, (g, w, h) => {
		const r = rng(seed);
		g.fillStyle = '#e8d6aa';
		g.fillRect(0, 0, w, h);
		for (let i = 0; i < 14; i++) {
			const x = r() * w;
			const y = r() * h;
			const rad = 8 + r() * 30;
			const grad = g.createRadialGradient(x, y, 0, x, y, rad);
			grad.addColorStop(0, 'rgba(140,90,40,0.16)');
			grad.addColorStop(1, 'rgba(140,90,40,0)');
			g.fillStyle = grad;
			g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
		}
		g.strokeStyle = 'rgba(80,50,30,0.35)';
		g.lineWidth = 1;
		for (const rad of [30, 60, 90, 120]) {
			g.beginPath();
			g.arc(w * 0.45, h * 0.55, rad, 0, TAU);
			g.stroke();
		}
		for (let k = 0; k < 12; k++) {
			const a = (k / 12) * TAU;
			g.beginPath();
			g.moveTo(w * 0.45, h * 0.55);
			g.lineTo(w * 0.45 + Math.cos(a) * 140, h * 0.55 + Math.sin(a) * 140);
			g.stroke();
		}
		// constellations: stars joined by fine ink lines
		for (let c = 0; c < 5; c++) {
			const pts: [number, number][] = [];
			let [x, y] = [20 + r() * (w - 40), 20 + r() * (h - 40)];
			for (let s = 0; s < 4 + Math.floor(r() * 3); s++) {
				pts.push([x, y]);
				x += (r() - 0.5) * 50;
				y += (r() - 0.5) * 40;
			}
			g.strokeStyle = 'rgba(40,40,90,0.7)';
			g.beginPath();
			for (const p of pts) g.lineTo(...p);
			g.stroke();
			g.fillStyle = '#1e2a5a';
			for (const [px, py] of pts) {
				g.beginPath();
				g.arc(px, py, 1.8 + r() * 2, 0, TAU);
				g.fill();
			}
		}
		// a red plotted course and a little compass rose
		g.strokeStyle = '#a02a1a';
		g.setLineDash([4, 3]);
		g.lineWidth = 1.5;
		g.beginPath();
		g.moveTo(w * 0.1, h * 0.8);
		g.quadraticCurveTo(w * 0.5, h * 0.2, w * 0.9, h * 0.35);
		g.stroke();
		g.setLineDash([]);
		g.fillStyle = '#5a3a1a';
		const [cx, cy] = [w * 0.86, h * 0.8];
		g.beginPath();
		for (let k = 0; k < 16; k++) {
			const a = (k / 16) * TAU - Math.PI / 2;
			const rad = k % 2 ? 3 : k % 4 ? 8 : 16;
			g.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
		}
		g.fill();
	});

/** Midnight velvet embroidered with small gold stars and the odd constellation (the table). */
export const velvetStars = (seed: number): Texture =>
	paint(256, 256, (g, w, h) => {
		const r = rng(seed);
		g.fillStyle = '#141a3a';
		g.fillRect(0, 0, w, h);
		for (let i = 0; i < 1800; i++) {
			g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(120,130,200,0.06)';
			g.fillRect(r() * w, r() * h, 2, 2);
		}
		g.fillStyle = '#d8b25a';
		for (let i = 0; i < 9; i++) {
			const [x, y] = [r() * w, r() * h];
			const big = r() < 0.4;
			g.beginPath();
			for (let k = 0; k < 10; k++) {
				const a = (k / 10) * TAU - Math.PI / 2;
				const rad = k % 2 ? (big ? 2.5 : 1.5) : big ? 6 : 3.5;
				g.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
			}
			g.fill();
		}
		g.fillStyle = 'rgba(230,210,160,0.7)';
		for (let i = 0; i < 40; i++) {
			g.beginPath();
			g.arc(r() * w, r() * h, 0.8, 0, TAU);
			g.fill();
		}
	});

/**
 * An engraved brass star map (the instrument tray the house stands on): concentric declination
 * circles, hour lines, a zodiac band of ticks, constellations, all cut in dark lines on brass.
 */
export const engravedMap = (seed: number): Texture =>
	paint(512, 512, (g, w, h) => {
		const r = rng(seed);
		const grad = g.createRadialGradient(w * 0.4, h * 0.4, 20, w / 2, h / 2, w * 0.7);
		grad.addColorStop(0, '#e2bd6a');
		grad.addColorStop(1, '#9a7230');
		g.fillStyle = grad;
		g.fillRect(0, 0, w, h);
		const [cx, cy] = [w / 2, h / 2];
		g.strokeStyle = 'rgba(50,30,10,0.75)';
		g.lineWidth = 1.5;
		for (const rad of [60, 120, 180, 230, 244]) {
			g.beginPath();
			g.arc(cx, cy, rad, 0, TAU);
			g.stroke();
		}
		g.lineWidth = 1;
		for (let k = 0; k < 24; k++) {
			const a = (k / 24) * TAU;
			g.beginPath();
			g.moveTo(cx + Math.cos(a) * 60, cy + Math.sin(a) * 60);
			g.lineTo(cx + Math.cos(a) * 230, cy + Math.sin(a) * 230);
			g.stroke();
		}
		for (let k = 0; k < 120; k++) {
			const a = (k / 120) * TAU;
			const l = k % 10 ? 6 : 14;
			g.beginPath();
			g.moveTo(cx + Math.cos(a) * 230, cy + Math.sin(a) * 230);
			g.lineTo(cx + Math.cos(a) * (230 + l), cy + Math.sin(a) * (230 + l));
			g.stroke();
		}
		g.fillStyle = 'rgba(50,30,10,0.85)';
		for (let c = 0; c < 14; c++) {
			let [x, y] = [40 + r() * (w - 80), 40 + r() * (h - 80)];
			g.beginPath();
			for (let s = 0; s < 4; s++) {
				g.lineTo(x, y);
				g.fillRect(x - 2.5, y - 2.5, 5, 5);
				x += (r() - 0.5) * 70;
				y += (r() - 0.5) * 70;
			}
			g.stroke();
		}
		// the bright engraved edges catch the light
		g.strokeStyle = 'rgba(255,240,200,0.3)';
		g.beginPath();
		g.arc(cx + 1, cy + 1, 180, 0, TAU);
		g.stroke();
	});

/** An engraved brass nameplate: dark serif lettering on brass, a double border and four screws. */
export const plaque = (text: string): Texture =>
	paint(256, 64, (g, w, h) => {
		const grad = g.createLinearGradient(0, 0, 0, h);
		grad.addColorStop(0, '#f0d08a');
		grad.addColorStop(0.5, '#c9a04a');
		grad.addColorStop(1, '#8a6a2a');
		g.fillStyle = grad;
		g.fillRect(0, 0, w, h);
		g.strokeStyle = '#3a2410';
		g.lineWidth = 2;
		g.strokeRect(6, 6, w - 12, h - 12);
		g.lineWidth = 1;
		g.strokeRect(10, 10, w - 20, h - 20);
		g.fillStyle = '#2a1808';
		for (const [x, y] of [
			[16, 16],
			[w - 16, 16],
			[16, h - 16],
			[w - 16, h - 16]
		]) {
			g.beginPath();
			g.arc(x, y, 3, 0, TAU);
			g.fill();
		}
		g.font = 'bold 26px Georgia, serif';
		g.textAlign = 'center';
		g.textBaseline = 'middle';
		g.fillText(text, w / 2, h / 2 + 1);
	});

/** A soot scorch: black at the centre fading out (alpha), for a burst pipe's blast mark. */
export const scorch = (seed: number): Texture =>
	paint(128, 128, (g, w) => {
		const r = rng(seed);
		for (let i = 0; i < 7; i++) {
			const x = w / 2 + (r() - 0.5) * 30;
			const y = w / 2 + (r() - 0.5) * 30;
			const rad = 20 + r() * 40;
			const grad = g.createRadialGradient(x, y, 0, x, y, rad);
			grad.addColorStop(0, 'rgba(20,12,8,0.55)');
			grad.addColorStop(1, 'rgba(20,12,8,0)');
			g.fillStyle = grad;
			g.fillRect(0, 0, w, w);
		}
	});
