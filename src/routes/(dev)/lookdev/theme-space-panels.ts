/**
 * SPIKE-002 round 5 (throwaway): canvas textures for the reworked aether station (a Wolfenstein
 * II-style retro-futurist station, built with Victorian craft): riveted deck plates, enamelled hull
 * panels with a brass rubbing strip, hazard stripes, the engraved enamel faces of consoles and
 * mainframes, the indicator-lamp palette, tape-reel faces, a green phosphor scope, the deep-space
 * vista behind the viewports with a separate planet, and the starfield the station floats in.
 * All seeded (`rng`), never `Math.random`.
 */
import { NearestFilter, type Texture } from 'three';
import { paint, rng } from './textures.ts';
import { type Floor, shade } from './theme-space-tex.ts';

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

/** A domed rivet head with a highlight (`bump` draws it as a height bump instead). */
const rivet = (g: Ctx, x: number, y: number, base: string, rad: number, bump = false): void => {
	if (bump) {
		g.fillStyle = '#e8e8e8';
		g.beginPath();
		g.arc(x, y, rad, 0, TAU);
		g.fill();
		return;
	}
	g.fillStyle = shade(base, -0.55);
	g.beginPath();
	g.arc(x + 0.8, y + 0.9, rad, 0, TAU);
	g.fill();
	g.fillStyle = shade(base, 0.15);
	g.beginPath();
	g.arc(x, y, rad * 0.9, 0, TAU);
	g.fill();
	g.fillStyle = 'rgba(255,255,255,0.55)';
	g.beginPath();
	g.arc(x - rad * 0.3, y - rad * 0.3, rad * 0.35, 0, TAU);
	g.fill();
};

/** Soft grime and wear blotches. */
const grime = (g: Ctx, w: number, h: number, r: () => number, n: number, a = 0.08): void => {
	for (let i = 0; i < n; i++) {
		const x = r() * w;
		const y = r() * h;
		const rad = 10 + r() * 40;
		const grad = g.createRadialGradient(x, y, 0, x, y, rad);
		grad.addColorStop(0, `rgba(20,14,8,${a * (0.4 + r() * 0.6)})`);
		grad.addColorStop(1, 'rgba(20,14,8,0)');
		g.fillStyle = grad;
		g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
	}
};

/** Draws a floor twice: in colour, then as a height map (`bump` true) for the bump. */
const floor = (size: number, draw: (g: Ctx, w: number, bump: boolean) => void): Floor => ({
	map: paint(size, size, (g, w) => draw(g, w, false)),
	bump: paint(size, size, (g, w) => draw(g, w, true), false)
});

/**
 * Riveted deck plates (one repeat = 2 × 2 plates): each plate a slightly different steel, deep
 * seams, a rivet row round every edge, a round inspection hatch with a lifting ring on one, and
 * a scuffed walkway sheen. `inlay` lays a brass strip along the seams (the control deck).
 */
export const deckPlates = (base: string, seed: number, inlay?: string): Floor =>
	floor(256, (g, w, bump) => {
		const r = rng(seed);
		const n = 128;
		g.fillStyle = bump ? '#202020' : shade(base, -0.6);
		g.fillRect(0, 0, w, w);
		for (let i = 0; i < 2; i++)
			for (let j = 0; j < 2; j++) {
				const [x, y] = [i * n, j * n];
				const v = (r() - 0.5) * 0.16;
				if (bump) g.fillStyle = '#909090';
				else {
					const grad = g.createLinearGradient(x, y, x + n, y + n);
					grad.addColorStop(0, shade(base, 0.1 + v));
					grad.addColorStop(1, shade(base, -0.08 + v));
					g.fillStyle = grad;
				}
				g.fillRect(x + 3, y + 3, n - 6, n - 6);
				if (!bump) {
					g.fillStyle = 'rgba(255,255,255,0.1)';
					g.fillRect(x + 3, y + 3, n - 6, 1.5);
				}
				for (let k = 0; k < 7; k++) {
					const t = 10 + k * ((n - 20) / 6);
					rivet(g, x + t, y + 9, base, 2.3, bump);
					rivet(g, x + t, y + n - 9, base, 2.3, bump);
					if (k > 0 && k < 6) {
						rivet(g, x + 9, y + t, base, 2.3, bump);
						rivet(g, x + n - 9, y + t, base, 2.3, bump);
					}
				}
				if (i === 1 && j === 0) {
					// an inspection hatch: a recessed ring and a lifting ring
					const [cx, cy] = [x + n / 2, y + n / 2];
					g.strokeStyle = bump ? '#303030' : shade(base, -0.5);
					g.lineWidth = 3;
					g.beginPath();
					g.arc(cx, cy, 30, 0, TAU);
					g.stroke();
					for (let k = 0; k < 8; k++) {
						const a = (k / 8) * TAU;
						rivet(g, cx + Math.cos(a) * 24, cy + Math.sin(a) * 24, base, 2, bump);
					}
					g.strokeStyle = bump ? '#d0d0d0' : shade(base, 0.25);
					g.lineWidth = 2;
					g.beginPath();
					g.arc(cx, cy, 8, 0, TAU);
					g.stroke();
				}
			}
		if (inlay && !bump) {
			g.fillStyle = inlay;
			for (const t of [0, n]) {
				g.fillRect(0, t - 1.5, w, 3);
				g.fillRect(t - 1.5, 0, 3, w);
			}
		}
		if (!bump) grime(g, w, w, r, 10, 0.12);
	});

/**
 * Open steel grating over a dark well (the reactor ring): a grid of bars, the under-floor glow
 * showing through faintly in `glowC`.
 */
export const grating = (bar: string, glowC: string, seed: number): Floor =>
	floor(128, (g, w, bump) => {
		const r = rng(seed);
		if (bump) g.fillStyle = '#101010';
		else {
			const grad = g.createRadialGradient(w / 2, w / 2, 4, w / 2, w / 2, w * 0.7);
			grad.addColorStop(0, shade(glowC, -0.55));
			grad.addColorStop(1, shade(glowC, -0.85));
			g.fillStyle = grad;
		}
		g.fillRect(0, 0, w, w);
		g.fillStyle = bump ? '#c0c0c0' : bar;
		for (let k = 0; k < w; k += 8) {
			g.fillRect(k, 0, 2.5, w);
			g.fillRect(0, k, w, 2.5);
		}
		if (!bump) {
			g.fillStyle = 'rgba(255,255,255,0.12)';
			for (let k = 0; k < w; k += 8) g.fillRect(k, 0, 0.8, w);
			grime(g, w, w, r, 4, 0.15);
		}
	});

/**
 * Enamelled hull panels (one repeat = 0.5 world): tall panels between flat iron straps, rivets
 * down every strap, a stencilled panel number now and then, and `band` (optional) a polished
 * brass rubbing strip across the middle that continues round the room.
 */
export const hullPanels = (enamel: string, strap: string, seed: number, band?: string): Texture =>
	paint(256, 256, (g, w, h) => {
		const r = rng(seed);
		g.fillStyle = strap;
		g.fillRect(0, 0, w, h);
		for (let c = 0; c < 2; c++) {
			const x = c * 128;
			const v = (r() - 0.5) * 0.08;
			const grad = g.createLinearGradient(x, 0, x + 128, h);
			grad.addColorStop(0, shade(enamel, 0.08 + v));
			grad.addColorStop(1, shade(enamel, -0.08 + v));
			g.fillStyle = grad;
			g.fillRect(x + 8, 4, 112, h - 8);
			// a raised panel edge: light top-left, dark bottom-right
			g.fillStyle = 'rgba(255,255,255,0.16)';
			g.fillRect(x + 8, 4, 112, 1.5);
			g.fillRect(x + 8, 4, 1.5, h - 8);
			g.fillStyle = 'rgba(0,0,0,0.22)';
			g.fillRect(x + 8, h - 6, 112, 2);
			g.fillRect(x + 118, 4, 2, h - 8);
			for (let k = 0; k < 9; k++) rivet(g, x + 4, 12 + k * 29, strap, 2.4);
			if (r() < 0.6) {
				g.fillStyle = shade(enamel, -0.35);
				g.font = 'bold 13px monospace';
				g.fillText(
					`${String.fromCharCode(65 + Math.floor(r() * 6))}-${10 + Math.floor(r() * 89)}`,
					x + 22,
					38
				);
			}
		}
		if (band) {
			const grad = g.createLinearGradient(0, 112, 0, 132);
			grad.addColorStop(0, shade(band, 0.4));
			grad.addColorStop(0.5, band);
			grad.addColorStop(1, shade(band, -0.45));
			g.fillStyle = grad;
			g.fillRect(0, 114, w, 14);
			for (let x = 8; x < w; x += 32) rivet(g, x, 121, band, 2);
		}
		grime(g, w, h, r, 6, 0.08);
	});

/** Diagonal hazard stripes, `n` pairs across the texture width. */
export const hazard = (a = '#e8b020', b = '#1a1612', n = 4): Texture =>
	paint(128, 32, (g, w, h) => {
		g.fillStyle = a;
		g.fillRect(0, 0, w, h);
		g.fillStyle = b;
		const p = w / n;
		for (let k = -1; k <= n; k++) {
			g.beginPath();
			g.moveTo(k * p, h);
			g.lineTo(k * p + p / 2, h);
			g.lineTo(k * p + p / 2 + h, 0);
			g.lineTo(k * p + h, 0);
			g.fill();
		}
		g.fillStyle = 'rgba(0,0,0,0.12)';
		g.fillRect(0, 0, w, 2);
		g.fillRect(0, h - 2, w, 2);
	});

/**
 * An engraved enamel instrument face (consoles, mainframes): engraved label strips, scales and
 * screw heads in dark lines on `base`, with brass-filled engraving; the real dials, switches and
 * lamps are geometry laid over it.
 */
export const panelFace = (base: string, line: string, seed: number): Texture =>
	paint(256, 128, (g, w, h) => {
		const r = rng(seed);
		const grad = g.createLinearGradient(0, 0, 0, h);
		grad.addColorStop(0, shade(base, 0.1));
		grad.addColorStop(1, shade(base, -0.1));
		g.fillStyle = grad;
		g.fillRect(0, 0, w, h);
		g.strokeStyle = line;
		g.fillStyle = line;
		g.lineWidth = 1.2;
		g.strokeRect(4, 4, w - 8, h - 8);
		g.strokeRect(7, 7, w - 14, h - 14);
		// label strips with engraved "lettering" (dashes)
		for (let i = 0; i < 6; i++) {
			const x = 14 + r() * (w - 70);
			const y = 14 + r() * (h - 28);
			g.globalAlpha = 0.7;
			for (let k = 0; k < 4 + r() * 5; k++) g.fillRect(x + k * 6, y, 4, 1.6);
		}
		g.globalAlpha = 1;
		// a few printed scales
		for (let i = 0; i < 3; i++) {
			const x = 20 + r() * (w - 80);
			const y = 30 + r() * (h - 50);
			g.beginPath();
			g.moveTo(x, y);
			g.lineTo(x + 50, y);
			g.stroke();
			for (let k = 0; k <= 10; k++) g.fillRect(x + k * 5, y - (k % 5 ? 3 : 6), 1, k % 5 ? 3 : 6);
		}
		for (const [x, y] of [
			[10, 10],
			[w - 10, 10],
			[10, h - 10],
			[w - 10, h - 10]
		]) {
			g.fillStyle = shade(base, -0.4);
			g.beginPath();
			g.arc(x, y, 3, 0, TAU);
			g.fill();
			g.strokeStyle = shade(base, 0.4);
			g.beginPath();
			g.moveTo(x - 2, y);
			g.lineTo(x + 2, y);
			g.stroke();
		}
	});

/** The indicator-lamp colours, left to right: red, amber, green, cyan, white (sample at u = (i + 0.5) / 5). */
export const LAMP_COLORS = ['#ff3a24', '#ffa21a', '#4aff6a', '#4ae8ff', '#fff2d8'] as const;

/** A 5 × 1 palette of lamp colours for one shared emissive lamp material (UV picks the colour). */
export const lampPalette = (): Texture => {
	const t = paint(5, 1, (g) => {
		LAMP_COLORS.forEach((c, i) => {
			g.fillStyle = c;
			g.fillRect(i, 0, 1, 1);
		});
	});
	t.magFilter = NearestFilter;
	t.minFilter = NearestFilter;
	t.generateMipmaps = false;
	t.anisotropy = 1;
	return t;
};

/** A tape reel seen face on: aluminium flange, three windows onto a brown tape pack, a hub. */
export const reelFace = (seed: number): Texture =>
	paint(128, 128, (g, w) => {
		const r = rng(seed);
		const c = w / 2;
		g.fillStyle = '#000000';
		g.fillRect(0, 0, w, w);
		g.fillStyle = '#c8ccd0';
		g.beginPath();
		g.arc(c, c, c - 1, 0, TAU);
		g.fill();
		// the tape pack showing through three windows
		const pack = 30 + r() * 26;
		for (let k = 0; k < 3; k++) {
			const a = (k / 3) * TAU;
			g.fillStyle = '#3a2416';
			g.beginPath();
			g.moveTo(c, c);
			g.arc(c, c, c - 8, a + 0.25, a + TAU / 3 - 0.25);
			g.closePath();
			g.fill();
			g.fillStyle = '#6a4428';
			g.beginPath();
			g.moveTo(c, c);
			g.arc(c, c, pack, a + 0.25, a + TAU / 3 - 0.25);
			g.closePath();
			g.fill();
		}
		g.fillStyle = '#8a8e94';
		g.beginPath();
		g.arc(c, c, 18, 0, TAU);
		g.fill();
		g.fillStyle = '#1a1a1a';
		g.beginPath();
		g.arc(c, c, 6, 0, TAU);
		g.fill();
		g.strokeStyle = 'rgba(255,255,255,0.5)';
		g.lineWidth = 1.5;
		g.beginPath();
		g.arc(c, c, c - 3, -2.4, -0.8);
		g.stroke();
	});

/** A green phosphor scope: graticule rings and cross, a sweep line fading behind, a few blips (glows). */
export const scope = (seed: number): Texture =>
	paint(128, 128, (g, w) => {
		const r = rng(seed);
		const c = w / 2;
		g.fillStyle = '#031208';
		g.fillRect(0, 0, w, w);
		const grad = g.createRadialGradient(c, c, 4, c, c, c);
		grad.addColorStop(0, 'rgba(60,200,110,0.35)');
		grad.addColorStop(1, 'rgba(10,60,30,0.1)');
		g.fillStyle = grad;
		g.fillRect(0, 0, w, w);
		g.strokeStyle = 'rgba(120,255,160,0.45)';
		g.lineWidth = 1;
		for (const k of [0.3, 0.6, 0.9]) {
			g.beginPath();
			g.arc(c, c, c * k, 0, TAU);
			g.stroke();
		}
		g.beginPath();
		g.moveTo(c, 4);
		g.lineTo(c, w - 4);
		g.moveTo(4, c);
		g.lineTo(w - 4, c);
		g.stroke();
		const a0 = r() * TAU;
		for (let k = 0; k < 24; k++) {
			g.strokeStyle = `rgba(140,255,170,${0.9 - k * 0.035})`;
			g.lineWidth = 2;
			g.beginPath();
			g.moveTo(c, c);
			const a = a0 - k * 0.04;
			g.lineTo(c + Math.cos(a) * c * 0.92, c + Math.sin(a) * c * 0.92);
			g.stroke();
		}
		g.fillStyle = '#d8ffe0';
		for (let k = 0; k < 4; k++) {
			const a = r() * TAU;
			const d = (0.2 + r() * 0.65) * c;
			g.beginPath();
			g.arc(c + Math.cos(a) * d, c + Math.sin(a) * d, 2.2, 0, TAU);
			g.fill();
		}
	});

/** Stars over a background: `n` points, mostly white, some warm, some blue, a few with a cross glint. */
const stars = (
	g: Ctx,
	w: number,
	h: number,
	r: () => number,
	n: number,
	big = 0.04,
	scale = 1
): void => {
	for (let i = 0; i < n; i++) {
		const t = r();
		const col = t < 0.18 ? '#ffd9a0' : t < 0.36 ? '#a8c8ff' : '#ffffff';
		const [x, y] = [r() * w, r() * h];
		const rad = (0.4 + r() * r() * 1.5) * scale;
		g.fillStyle = col;
		g.globalAlpha = 0.3 + r() * 0.7;
		g.beginPath();
		g.arc(x, y, rad, 0, TAU);
		g.fill();
		if (r() < big) {
			g.globalAlpha = 0.8;
			g.fillRect(x - 6, y - 0.5, 12, 1);
			g.fillRect(x - 0.5, y - 6, 1, 12);
			g.beginPath();
			g.arc(x, y, 2, 0, TAU);
			g.fill();
		}
	}
	g.globalAlpha = 1;
};

/** Deep space behind the viewports: a violet-and-teal nebula band and many stars (no planet; that is its own disc). */
export const vista = (seed: number): Texture =>
	paint(512, 512, (g, w, h) => {
		const r = rng(seed);
		g.fillStyle = '#060a1c';
		g.fillRect(0, 0, w, h);
		// a nebula band across the view
		for (let i = 0; i < 14; i++) {
			const t = i / 13;
			const x = t * w;
			const y = h * (0.75 - t * 0.5) + (r() - 0.5) * 60;
			const rad = 60 + r() * 90;
			const c = ['90,60,170', '40,120,160', '170,80,120'][i % 3];
			const grad = g.createRadialGradient(x, y, 0, x, y, rad);
			grad.addColorStop(0, `rgba(${c},0.45)`);
			grad.addColorStop(1, `rgba(${c},0)`);
			g.fillStyle = grad;
			g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
		}
		stars(g, w, h, r, 520, 0.05, 2.2);
	});

/**
 * A ringed planet on a transparent ground (its own disc in front of the vista, for depth): banded
 * like Saturn in cream and rust, lit from the upper left, its ring passing in front.
 */
export const planet = (seed: number): Texture =>
	paint(256, 256, (g, w, h) => {
		const r = rng(seed);
		g.clearRect(0, 0, w, h);
		const [px, py, pr] = [w / 2, h / 2, 70];
		const ringPath = (front: boolean): void => {
			for (const [rx, ry, lw, col] of [
				[118, 28, 9, 'rgba(240,215,170,0.85)'],
				[100, 24, 4, 'rgba(200,160,110,0.7)']
			] as const) {
				g.strokeStyle = col;
				g.lineWidth = lw;
				g.beginPath();
				g.ellipse(px, py, rx, ry, -0.32, front ? 0 : Math.PI, front ? Math.PI : TAU);
				g.stroke();
			}
		};
		ringPath(false);
		g.save();
		g.beginPath();
		g.arc(px, py, pr, 0, TAU);
		g.clip();
		const grad = g.createRadialGradient(px - 28, py - 28, 6, px, py, pr + 4);
		grad.addColorStop(0, '#fae0b0');
		grad.addColorStop(0.6, '#c07a40');
		grad.addColorStop(1, '#1a0c08');
		g.fillStyle = grad;
		g.fillRect(px - pr, py - pr, pr * 2, pr * 2);
		g.globalAlpha = 0.22;
		g.fillStyle = '#5a2a14';
		for (let k = 0; k < 7; k++)
			g.fillRect(px - pr, py - pr + 12 + k * 20 + r() * 6, pr * 2, 4 + r() * 5);
		g.restore();
		g.globalAlpha = 1;
		ringPath(true);
	});

/** The starfield the station floats in (the table): near-black, sparse stars, faint nebula wisps. */
export const deepSpace = (seed: number): Texture =>
	paint(512, 512, (g, w, h) => {
		const r = rng(seed);
		g.fillStyle = '#000000';
		g.fillRect(0, 0, w, h);
		for (let i = 0; i < 5; i++) {
			const [x, y] = [r() * w, r() * h];
			const rad = 80 + r() * 120;
			const c = ['70,50,150', '30,90,140', '120,50,100'][i % 3];
			const grad = g.createRadialGradient(x, y, 0, x, y, rad);
			grad.addColorStop(0, `rgba(${c},0.18)`);
			grad.addColorStop(1, `rgba(${c},0)`);
			g.fillStyle = grad;
			g.fillRect(0, 0, w, h);
		}
		stars(g, w, h, r, 420, 0.02);
	});
