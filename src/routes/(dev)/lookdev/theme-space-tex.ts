/**
 * SPIKE-002 round 4 (throwaway): canvas textures for the space-station theme, painted like a
 * model kit's decals and weathering: riveted wall panels with grime streaks, kick plates with
 * hazard stripes, quilted vinyl and vent grilles, deck floors (coin rubber, grating, carpet
 * tiles), glowing screens, a star chart and the starfield behind the portholes. All seeded
 * (`rng`), never `Math.random`.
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

/** Soft grime blotches and a few light scuffs: the model-maker's weathering wash. */
const weather = (g: Ctx, w: number, h: number, r: () => number, amount = 1): void => {
	for (let i = 0; i < 10 * amount; i++) {
		const x = r() * w;
		const y = r() * h;
		const rad = 10 + r() * 40;
		const grad = g.createRadialGradient(x, y, 0, x, y, rad);
		grad.addColorStop(0, `rgba(20,16,12,${0.05 + r() * 0.07})`);
		grad.addColorStop(1, 'rgba(20,16,12,0)');
		g.fillStyle = grad;
		g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
	}
	g.lineWidth = 0.8;
	for (let i = 0; i < 6 * amount; i++) {
		const x = r() * w;
		const y = r() * h;
		g.strokeStyle = `rgba(255,255,255,${0.08 + r() * 0.1})`;
		g.beginPath();
		g.moveTo(x, y);
		g.lineTo(x + 6 + r() * 16, y + (r() - 0.5) * 5);
		g.stroke();
	}
};

/** A raised rivet with a highlight and a short grime streak running down from it. */
const rivet = (g: Ctx, x: number, y: number, base: string, streak = true): void => {
	if (streak) {
		const grad = g.createLinearGradient(x, y, x, y + 18);
		grad.addColorStop(0, 'rgba(60,40,24,0.22)');
		grad.addColorStop(1, 'rgba(60,40,24,0)');
		g.fillStyle = grad;
		g.fillRect(x - 1.5, y, 3, 18);
	}
	g.fillStyle = shade(base, -0.45);
	g.beginPath();
	g.arc(x + 0.8, y + 0.8, 2.6, 0, TAU);
	g.fill();
	g.fillStyle = shade(base, 0.25);
	g.beginPath();
	g.arc(x, y, 2.3, 0, TAU);
	g.fill();
	g.fillStyle = 'rgba(255,255,255,0.55)';
	g.beginPath();
	g.arc(x - 0.7, y - 0.7, 0.9, 0, TAU);
	g.fill();
};

/** Diagonal hazard stripes in a rectangle. */
const hazard = (
	g: Ctx,
	x: number,
	y: number,
	w: number,
	h: number,
	a = '#e8b020',
	b = '#1c1a18'
): void => {
	g.save();
	g.beginPath();
	g.rect(x, y, w, h);
	g.clip();
	g.fillStyle = a;
	g.fillRect(x, y, w, h);
	g.fillStyle = b;
	const s = h * 0.9;
	for (let k = -h; k < w + h; k += s * 2) {
		g.beginPath();
		g.moveTo(x + k, y + h);
		g.lineTo(x + k + s, y + h);
		g.lineTo(x + k + s + h, y);
		g.lineTo(x + k + h, y);
		g.fill();
	}
	g.restore();
};

/** A bevelled seam round a panel: light on the top-left edge, dark on the bottom-right. */
const bevel = (g: Ctx, x: number, y: number, w: number, h: number, seam: string): void => {
	g.fillStyle = seam;
	g.fillRect(x, y, w, 3);
	g.fillRect(x, y, 3, h);
	g.fillStyle = 'rgba(255,255,255,0.16)';
	g.fillRect(x + 3, y + 3, w - 3, 1.5);
	g.fillRect(x + 3, y + 3, 1.5, h - 3);
	g.fillStyle = 'rgba(0,0,0,0.18)';
	g.fillRect(x + 3, y + h - 2, w - 3, 2);
	g.fillRect(x + w - 2, y + 3, 2, h - 3);
};

/**
 * Painted wall panels (one repeat = 0.5 world): a 2 × 2 grid of riveted plates, an accent stripe
 * running right across (so it continues round the room), a vent on one plate, grime and scuffs.
 */
export const hullPanels = (base: string, seam: string, accent: string, seed: number): Texture =>
	paint(256, 256, (g, w, h) => {
		const r = rng(seed);
		g.fillStyle = base;
		g.fillRect(0, 0, w, h);
		const vent = Math.floor(r() * 4);
		for (let i = 0; i < 2; i++)
			for (let j = 0; j < 2; j++) {
				const x = i * 128;
				const y = j * 128;
				g.fillStyle = shade(base, (r() - 0.5) * 0.12);
				g.fillRect(x + 3, y + 3, 125, 125);
				bevel(g, x, y, 128, 128, seam);
				if (i * 2 + j === vent) {
					// a louvred vent
					for (let k = 0; k < 5; k++) {
						g.fillStyle = shade(base, -0.55);
						g.fillRect(x + 34, y + 70 + k * 9, 60, 4);
						g.fillStyle = 'rgba(255,255,255,0.18)';
						g.fillRect(x + 34, y + 74 + k * 9, 60, 1.2);
					}
				}
				for (const [rx, ry] of [
					[10, 10],
					[118, 10],
					[10, 118],
					[118, 118],
					[64, 10],
					[64, 118]
				])
					rivet(g, x + rx, y + ry, base, ry < 64);
			}
		// the accent stripe with a thin pinline
		g.fillStyle = accent;
		g.fillRect(0, 100, w, 14);
		g.fillStyle = shade(accent, -0.35);
		g.fillRect(0, 117, w, 2.5);
		weather(g, w, h, r, 1);
	});

/** Kick-plate kinds for the dado band (one repeat = 0.3 world, the dado height). */
export type Kick = 'hazard' | 'quilt' | 'grille';

/**
 * The lower wall band, one repeat square and exactly the dado's height: a dark plate with a
 * hazard stripe above the skirting, padded quilted vinyl with buttons, or a ventilation grille.
 */
export const kickPlate = (kind: Kick, base: string, seed: number): Texture =>
	paint(256, 256, (g, w, h) => {
		const r = rng(seed);
		g.fillStyle = base;
		g.fillRect(0, 0, w, h);
		if (kind === 'hazard') {
			bevel(g, 0, 0, w, 128, shade(base, -0.5));
			bevel(g, 0, 128, w, 128, shade(base, -0.5));
			hazard(g, 0, 132, w, 44);
			for (const x of [16, 128, 240]) rivet(g, x, 16, base);
		} else if (kind === 'quilt') {
			// tufted vinyl: diamonds shaded toward their button
			const s = 64;
			for (let i = -1; i <= w / s; i++)
				for (let j = -1; j <= h / s; j++) {
					const cx = i * s + (j % 2 ? s / 2 : 0);
					const cy = j * s * 0.5 + s / 2;
					const grad = g.createRadialGradient(cx, cy - 8, 4, cx, cy, s * 0.6);
					grad.addColorStop(0, shade(base, 0.22));
					grad.addColorStop(1, shade(base, -0.25));
					g.fillStyle = grad;
					g.beginPath();
					g.moveTo(cx, cy - s / 2);
					g.lineTo(cx + s / 2, cy);
					g.lineTo(cx, cy + s / 2);
					g.lineTo(cx - s / 2, cy);
					g.fill();
					g.fillStyle = shade(base, -0.5);
					g.beginPath();
					g.arc(cx, cy + s / 2, 3, 0, TAU);
					g.fill();
				}
		} else {
			bevel(g, 0, 0, w, h, shade(base, -0.5));
			for (let k = 0; k < 11; k++) {
				g.fillStyle = shade(base, -0.6);
				g.fillRect(24, 20 + k * 20, w - 48, 9);
				g.fillStyle = 'rgba(255,255,255,0.2)';
				g.fillRect(24, 29 + k * 20, w - 48, 1.5);
			}
			for (const [x, y] of [
				[12, 12],
				[244, 12],
				[12, 244],
				[244, 244]
			])
				rivet(g, x, y, base, false);
		}
		weather(g, w, h, r, 0.6);
	});

/** A floor's colour map and greyscale bump map. */
export type Floor = { map: Texture; bump: Texture };

/** Draws a floor twice: in colour, then as a height map (`bump` true) for the bump. */
const floor = (draw: (g: Ctx, w: number, bump: boolean) => void): Floor => ({
	map: paint(256, 256, (g, w) => draw(g, w, false)),
	bump: paint(256, 256, (g, w) => draw(g, w, true), false)
});

/** Raised-coin rubber tiles, 2 × 2 per repeat, with worn seams. */
export const coinRubber = (base: string, seed: number): Floor =>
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
				for (let a = 0; a < 4; a++)
					for (let b = 0; b < 4; b++) {
						const x = i * 128 + 16 + a * 32;
						const y = j * 128 + 16 + b * 32;
						if (bump) {
							g.fillStyle = '#d0d0d0';
							g.beginPath();
							g.arc(x, y, 8, 0, TAU);
							g.fill();
							continue;
						}
						g.fillStyle = shade(base, -0.35);
						g.beginPath();
						g.arc(x + 1, y + 1.5, 8, 0, TAU);
						g.fill();
						g.fillStyle = shade(base, 0.12 + v);
						g.beginPath();
						g.arc(x, y, 7.5, 0, TAU);
						g.fill();
					}
				g.fillStyle = bump ? '#303030' : shade(base, -0.55);
				g.fillRect(i * 128, j * 128, 128, 2);
				g.fillRect(i * 128, j * 128, 2, 128);
			}
		if (!bump) weather(g, w, w, r, 0.8);
	});

/** A bar grating over a dark sump, with a drain spot. */
export const grating = (base: string, seed: number): Floor =>
	floor((g, w, bump) => {
		const r = rng(seed);
		g.fillStyle = bump ? '#202020' : '#0f1410';
		g.fillRect(0, 0, w, w);
		for (let k = 0; k < w; k += 16) {
			g.fillStyle = bump ? '#e0e0e0' : base;
			g.fillRect(k, 0, 5, w);
			if (!bump) {
				g.fillStyle = shade(base, 0.25);
				g.fillRect(k, 0, 1.5, w);
			}
		}
		for (let k = 0; k < w; k += 64) {
			g.fillStyle = bump ? '#f0f0f0' : shade(base, -0.15);
			g.fillRect(0, k, w, 6);
		}
		if (!bump) weather(g, w, w, r, 1);
	});

/** Carpet tiles, 4 × 4 per repeat, the pile turned a quarter on every other tile. */
export const carpetTiles = (a: string, b: string, seed: number): Floor =>
	floor((g, w, bump) => {
		const r = rng(seed);
		const s = w / 4;
		for (let i = 0; i < 4; i++)
			for (let j = 0; j < 4; j++) {
				const turn = (i + j) % 2;
				g.fillStyle = bump ? '#808080' : turn ? a : b;
				g.fillRect(i * s, j * s, s, s);
				for (let k = 0; k < s; k += 4) {
					g.fillStyle = bump ? `rgba(255,255,255,0.25)` : 'rgba(0,0,0,0.08)';
					if (turn) g.fillRect(i * s + k, j * s, 1.5, s);
					else g.fillRect(i * s, j * s + k, s, 1.5);
				}
				g.fillStyle = bump ? '#404040' : 'rgba(0,0,0,0.25)';
				g.fillRect(i * s, j * s, s, 1);
				g.fillRect(i * s, j * s, 1, s);
			}
		if (!bump) weather(g, w, w, r, 0.7);
	});

/** Deep space for the portholes: nebula haze, a few hundred stars, a ringed planet's crescent. */
export const starfield = (seed: number): Texture =>
	paint(256, 256, (g, w, h) => {
		const r = rng(seed);
		g.fillStyle = '#03040b';
		g.fillRect(0, 0, w, h);
		for (const c of ['90,60,160', '40,120,150', '150,50,110']) {
			const x = r() * w;
			const y = r() * h;
			const rad = 60 + r() * 80;
			const grad = g.createRadialGradient(x, y, 0, x, y, rad);
			grad.addColorStop(0, `rgba(${c},0.32)`);
			grad.addColorStop(1, `rgba(${c},0)`);
			g.fillStyle = grad;
			g.fillRect(0, 0, w, h);
		}
		for (let i = 0; i < 260; i++) {
			const t = r();
			g.fillStyle = t < 0.15 ? '#ffd9a0' : t < 0.35 ? '#a8c8ff' : '#ffffff';
			g.globalAlpha = 0.35 + r() * 0.65;
			g.beginPath();
			g.arc(r() * w, r() * h, 0.4 + r() * r() * 1.6, 0, TAU);
			g.fill();
		}
		g.globalAlpha = 1;
		g.strokeStyle = 'rgba(255,255,255,0.7)';
		g.lineWidth = 1;
		for (let i = 0; i < 5; i++) {
			const x = r() * w;
			const y = r() * h;
			g.beginPath();
			g.moveTo(x - 5, y);
			g.lineTo(x + 5, y);
			g.moveTo(x, y - 5);
			g.lineTo(x, y + 5);
			g.stroke();
		}
		// a ringed planet low in one corner
		const px = w * 0.78;
		const py = h * 0.8;
		const grad = g.createRadialGradient(px - 14, py - 14, 4, px, py, 40);
		grad.addColorStop(0, '#f0b070');
		grad.addColorStop(0.7, '#a0502a');
		grad.addColorStop(1, '#1a0c08');
		g.fillStyle = grad;
		g.beginPath();
		g.arc(px, py, 34, 0, TAU);
		g.fill();
		g.strokeStyle = 'rgba(240,210,160,0.7)';
		g.lineWidth = 3;
		g.beginPath();
		g.ellipse(px, py, 60, 12, -0.35, 0, TAU);
		g.stroke();
	});

/** What a screen shows. */
export type Screen = 'radar' | 'bars' | 'text' | 'wave' | 'menu' | 'error';

/** A small CRT screen (emissive): dark glass, phosphor content in `color`, scanlines. */
export const screen = (kind: Screen, color: string, seed: number): Texture =>
	paint(128, 96, (g, w, h) => {
		const r = rng(seed);
		g.fillStyle = kind === 'error' ? '#2a0606' : '#040a08';
		g.fillRect(0, 0, w, h);
		g.strokeStyle = color;
		g.fillStyle = color;
		g.lineWidth = 1.5;
		if (kind === 'radar') {
			for (const rad of [12, 24, 36, 46]) {
				g.globalAlpha = 0.6;
				g.beginPath();
				g.arc(w / 2, h / 2, rad, 0, TAU);
				g.stroke();
			}
			g.globalAlpha = 0.35;
			g.beginPath();
			g.moveTo(w / 2, h / 2);
			g.arc(w / 2, h / 2, 46, -0.9, -0.2);
			g.fill();
			g.globalAlpha = 1;
			for (let i = 0; i < 5; i++) {
				g.beginPath();
				g.arc(w / 2 + (r() - 0.5) * 80, h / 2 + (r() - 0.5) * 80, 2.2, 0, TAU);
				g.fill();
			}
		} else if (kind === 'bars') {
			for (let i = 0; i < 9; i++) {
				const bh = 10 + r() * 60;
				g.globalAlpha = 0.85;
				g.fillRect(10 + i * 12, h - 10 - bh, 8, bh);
			}
		} else if (kind === 'wave') {
			g.beginPath();
			for (let x = 0; x < w; x += 2)
				g.lineTo(x, h / 2 + Math.sin(x * 0.12 + seed) * 18 * Math.sin(x * 0.02));
			g.stroke();
			g.globalAlpha = 0.3;
			for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 1, h);
		} else if (kind === 'error') {
			g.fillStyle = '#ff4a3a';
			g.font = 'bold 20px monospace';
			g.fillText('!! ERR', 20, 40);
			g.fillRect(14, 54, 100, 6);
			// the crack: jagged white lines from a strike point
			g.strokeStyle = 'rgba(255,255,255,0.85)';
			g.lineWidth = 1.2;
			for (let k = 0; k < 7; k++) {
				let [x, y] = [84, 30];
				g.beginPath();
				g.moveTo(x, y);
				const a = (k / 7) * TAU + r();
				for (let s = 0; s < 4; s++) {
					x += Math.cos(a + (r() - 0.5)) * 14;
					y += Math.sin(a + (r() - 0.5)) * 14;
					g.lineTo(x, y);
				}
				g.stroke();
			}
		} else {
			// text or a menu: rows of glyph blocks
			const rows = kind === 'menu' ? 5 : 8;
			for (let row = 0; row < rows; row++) {
				let x = 8;
				const y = 10 + row * ((h - 16) / rows);
				g.globalAlpha = row === 1 && kind === 'menu' ? 1 : 0.75;
				while (x < w - 12) {
					const lw = 4 + r() * 18;
					g.fillRect(x, y, lw, kind === 'menu' ? 7 : 4);
					x += lw + 4;
				}
				if (kind === 'menu') {
					g.fillStyle = '#ffd060';
					g.fillRect(w - 26, y, 18, 7);
					g.fillStyle = color;
				}
			}
		}
		g.globalAlpha = 1;
		// scanlines and a curved-glass sheen
		g.fillStyle = 'rgba(0,0,0,0.3)';
		for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1);
		const grad = g.createLinearGradient(0, 0, w, h);
		grad.addColorStop(0, 'rgba(255,255,255,0.1)');
		grad.addColorStop(0.4, 'rgba(255,255,255,0)');
		g.fillStyle = grad;
		g.fillRect(0, 0, w, h);
	});

/** A glowing star chart: a grid, orbit rings round a sun, planets, a plotted course. */
export const starChart = (seed: number): Texture =>
	paint(256, 160, (g, w, h) => {
		const r = rng(seed);
		g.fillStyle = '#06122a';
		g.fillRect(0, 0, w, h);
		g.strokeStyle = 'rgba(90,160,255,0.25)';
		g.lineWidth = 1;
		for (let x = 0; x < w; x += 16) g.strokeRect(x, 0, 0.5, h);
		for (let y = 0; y < h; y += 16) g.strokeRect(0, y, w, 0.5);
		const [cx, cy] = [w * 0.38, h * 0.55];
		g.strokeStyle = 'rgba(140,210,255,0.7)';
		for (const rad of [22, 40, 58, 80, 104]) {
			g.beginPath();
			g.ellipse(cx, cy, rad, rad * 0.55, -0.2, 0, TAU);
			g.stroke();
		}
		g.fillStyle = '#ffd070';
		g.beginPath();
		g.arc(cx, cy, 6, 0, TAU);
		g.fill();
		const planets: [number, number][] = [];
		for (const rad of [22, 40, 58, 80, 104]) {
			const a = r() * TAU;
			const p: [number, number] = [
				cx + Math.cos(a) * rad * Math.cos(-0.2) - Math.sin(a) * rad * 0.55 * Math.sin(-0.2),
				cy + Math.cos(a) * rad * Math.sin(-0.2) + Math.sin(a) * rad * 0.55 * Math.cos(-0.2)
			];
			planets.push(p);
			g.fillStyle = ['#7ad0ff', '#ff9a6a', '#9aff9a', '#e0a0ff', '#ffe08a'][planets.length - 1];
			g.beginPath();
			g.arc(p[0], p[1], 2.5 + r() * 2.5, 0, TAU);
			g.fill();
		}
		// the course: a dashed line between two planets and out to a far marker
		g.strokeStyle = '#ff6a4a';
		g.setLineDash([5, 4]);
		g.lineWidth = 1.6;
		g.beginPath();
		g.moveTo(...planets[1]);
		g.lineTo(...planets[3]);
		g.lineTo(w * 0.9, h * 0.2);
		g.stroke();
		g.setLineDash([]);
		g.strokeRect(w * 0.9 - 5, h * 0.2 - 5, 10, 10);
		g.fillStyle = 'rgba(140,210,255,0.8)';
		for (let i = 0; i < 6; i++) g.fillRect(w * 0.72, h * 0.62 + i * 8, 24 + r() * 30, 3);
	});

/** A cutting mat: the green self-healing kind with a fine grid, every fifth line heavier. */
export const cuttingMat = (): Texture =>
	paint(256, 256, (g, w) => {
		g.fillStyle = '#2f5a48';
		g.fillRect(0, 0, w, w);
		for (let i = 0; i <= 20; i++) {
			const x = (i / 20) * w;
			g.fillStyle = i % 5 ? 'rgba(220,240,230,0.28)' : 'rgba(240,250,240,0.6)';
			const lw = i % 5 ? 0.8 : 1.6;
			g.fillRect(x, 0, lw, w);
			g.fillRect(0, x, w, lw);
		}
		// a few healed knife scores
		const r = rng(808);
		g.strokeStyle = 'rgba(255,255,255,0.12)';
		for (let i = 0; i < 8; i++) {
			const x = r() * w;
			const y = r() * w;
			g.beginPath();
			g.moveTo(x, y);
			g.lineTo(x + (r() - 0.5) * 120, y + (r() - 0.5) * 120);
			g.stroke();
		}
	});

/** A small enamel sign: white lettering on a coloured plate with a border. */
export const sign = (text: string, bg: string, fg = '#f4efe2'): Texture =>
	paint(256, 64, (g, w, h) => {
		g.fillStyle = bg;
		g.fillRect(0, 0, w, h);
		g.strokeStyle = fg;
		g.lineWidth = 3;
		g.strokeRect(5, 5, w - 10, h - 10);
		g.fillStyle = fg;
		g.font = 'bold 30px sans-serif';
		g.textAlign = 'center';
		g.textBaseline = 'middle';
		g.fillText(text, w / 2, h / 2 + 1);
	});
