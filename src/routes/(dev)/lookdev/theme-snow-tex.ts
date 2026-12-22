/**
 * SPIKE-002 round 4 (throwaway): the snow theme's canvas textures, all seeded (`rng`, never
 * `Math.random`): round logs with chinking, painted tongue-and-groove boards, tartan, flagstones,
 * fieldstone, a folk-art wallpaper with hearts and snowflakes, cotton-wool snow felt for the table,
 * a striped wool blanket, end grain, a little snowy landscape for the walls, a glittering snow
 * field for the table and the knit of the Christmas stockings.
 */
import type { Texture } from 'three';
import { paint, rng } from './textures.ts';

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

/** Draws at (x, y) and again across the tile's edges, so blobs near an edge tile seamlessly. */
const wrapped = (
	w: number,
	h: number,
	draw: (x: number, y: number) => void,
	x: number,
	y: number
) => {
	for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) draw(x + dx, y + dy);
};

/** A rounded rectangle path. */
const roundRect = (g: Ctx, x: number, y: number, w: number, h: number, r: number): void => {
	g.beginPath();
	g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
};

/** Horizontal round logs with pale chinking between them (a log-cabin wall); `n` logs per tile. */
export const logs = (base: string, chink: string, seed: number, n = 4): Texture =>
	paint(256, 256, (g, w, h) => {
		const r = rng(seed);
		g.fillStyle = chink;
		g.fillRect(0, 0, w, h);
		const lh = h / n;
		for (let i = 0; i < n; i++) {
			const y = i * lh + 3;
			const hh = lh - 6;
			g.fillStyle = base;
			roundRect(g, -4, y, w + 8, hh, hh / 2);
			g.fill();
			// round shading: dark under, a soft highlight a third of the way down
			const s = g.createLinearGradient(0, y, 0, y + hh);
			s.addColorStop(0, 'rgba(0,0,0,0.35)');
			s.addColorStop(0.3, 'rgba(255,235,200,0.16)');
			s.addColorStop(0.55, 'rgba(0,0,0,0)');
			s.addColorStop(1, 'rgba(0,0,0,0.5)');
			g.fillStyle = s;
			g.fill();
			// grain: long wavy lines across the full tile width, so it repeats seamlessly
			g.strokeStyle = 'rgba(50,25,8,0.22)';
			for (let k = 0; k < 7; k++) {
				const gy = y + 4 + r() * (hh - 8);
				const ph = r() * TAU;
				g.lineWidth = 0.6 + r();
				g.beginPath();
				for (let x = 0; x <= w; x += 8) g.lineTo(x, gy + Math.sin((x / w) * TAU * 2 + ph) * 1.5);
				g.stroke();
			}
			// a knot or two
			for (let k = 0; k < 2; k++) {
				if (r() < 0.4) continue;
				const kx = 20 + r() * (w - 40);
				const ky = y + hh * (0.3 + r() * 0.4);
				g.fillStyle = 'rgba(40,18,6,0.45)';
				g.beginPath();
				g.ellipse(kx, ky, 5, 3, 0, 0, TAU);
				g.fill();
			}
		}
	});

/** Vertical tongue-and-groove boards painted or stained `color`, with grooves, grain and knots; `n` boards per tile. */
export const boards = (color: string, seed: number, n = 5): Texture =>
	paint(256, 256, (g, w, h) => {
		const r = rng(seed);
		g.fillStyle = color;
		g.fillRect(0, 0, w, h);
		const bw = w / n;
		for (let i = 0; i < n; i++) {
			const x = i * bw;
			const t = r();
			g.fillStyle = t < 0.5 ? `rgba(0,0,0,${t * 0.12})` : `rgba(255,250,235,${(t - 0.5) * 0.14})`;
			g.fillRect(x, 0, bw, h);
			g.strokeStyle = 'rgba(60,35,15,0.16)';
			for (let k = 0; k < 5; k++) {
				const gx = x + 4 + r() * (bw - 8);
				const ph = r() * TAU;
				g.lineWidth = 0.5 + r() * 0.8;
				g.beginPath();
				for (let y = 0; y <= h; y += 8) g.lineTo(gx + Math.sin((y / h) * TAU + ph) * 1.2, y);
				g.stroke();
			}
			if (r() < 0.6) {
				g.fillStyle = 'rgba(70,35,12,0.4)';
				g.beginPath();
				g.ellipse(x + bw * (0.3 + r() * 0.4), 20 + r() * (h - 40), 3, 5, 0, 0, TAU);
				g.fill();
			}
			// the groove, with a lit edge beside it
			g.fillStyle = 'rgba(20,10,4,0.55)';
			g.fillRect(x, 0, 2, h);
			g.fillStyle = 'rgba(255,255,255,0.18)';
			g.fillRect(x + 2, 0, 1.5, h);
		}
	});

/** A tartan: two broad bands of `a`, two narrow of `b` and a fine `line` over the ground, both ways. */
export const tartan = (ground: string, a: string, b: string, line: string): Texture =>
	paint(256, 256, (g, w) => {
		g.fillStyle = ground;
		g.fillRect(0, 0, w, w);
		const stripes: [string, number, number, number][] = [
			[a, 0, 44, 0.55],
			[a, 128, 44, 0.55],
			[b, 70, 16, 0.6],
			[b, 198, 16, 0.6],
			[line, 100, 3, 0.85],
			[line, 228, 3, 0.85]
		];
		for (const [c, at, sw, alpha] of stripes) {
			g.globalAlpha = alpha;
			g.fillStyle = c;
			g.fillRect(at, 0, sw, w);
			g.fillRect(0, at, w, sw);
		}
		// twill: fine diagonal weave
		g.globalAlpha = 0.08;
		g.strokeStyle = '#000';
		for (let k = -w; k < w; k += 4) {
			g.beginPath();
			g.moveTo(k, 0);
			g.lineTo(k + w, w);
			g.stroke();
		}
		g.globalAlpha = 1;
	});

/** Irregular flagstones in courses with grout lines; tones drift around `base` (seeded). */
export const flagstone = (base: string, grout: string, seed: number): Texture =>
	paint(512, 512, (g, w, h) => {
		const r = rng(seed);
		g.fillStyle = grout;
		g.fillRect(0, 0, w, h);
		// course heights that sum to the tile, stone widths that sum to the tile per course
		const rows: number[] = [];
		while (rows.reduce((s, v) => s + v, 0) < h * 0.9) rows.push(80 + r() * 70);
		const sum = rows.reduce((s, v) => s + v, 0);
		let y = 0;
		for (const rh0 of rows) {
			const rh = (rh0 * h) / sum;
			const ws: number[] = [];
			while (ws.reduce((s, v) => s + v, 0) < w * 0.85) ws.push(90 + r() * 110);
			const wsum = ws.reduce((s, v) => s + v, 0);
			let x = r() * w;
			for (const sw0 of ws) {
				const sw = (sw0 * w) / wsum;
				const t = r();
				const tone =
					t < 0.5 ? `rgba(0,0,0,${0.04 + t * 0.2})` : `rgba(255,248,235,${(t - 0.5) * 0.22})`;
				for (const dx of [0, -w]) {
					g.fillStyle = base;
					roundRect(g, x + dx + 3, y + 3, sw - 6, rh - 6, 10);
					g.fill();
					g.fillStyle = tone;
					g.fill();
				}
				x += sw;
				if (x > w) x -= w;
			}
			y += rh;
		}
		// pitting and specks
		for (let i = 0; i < 1400; i++) {
			g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.1)';
			g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
		}
	});

/** Fieldstone laid in mortar: rounded stones in greys and ochres with a lit top edge (hearths, plinths). */
export const fieldstone = (seed: number, mortar = '#8c857a'): Texture =>
	paint(256, 256, (g, w, h) => {
		const r = rng(seed);
		g.fillStyle = mortar;
		g.fillRect(0, 0, w, h);
		const n = 5;
		const c = w / n;
		for (let i = 0; i < n; i++)
			for (let j = 0; j < n; j++) {
				const cx = (i + 0.5 + (j % 2) * 0.5) * c + (r() - 0.5) * 8;
				const cy = (j + 0.5) * c + (r() - 0.5) * 8;
				const rx = c * (0.42 + r() * 0.1);
				const ry = c * (0.36 + r() * 0.08);
				const l = 38 + r() * 26;
				const hue = 28 + r() * 20;
				const sat = 6 + r() * 14;
				wrapped(
					w,
					h,
					(x, y) => {
						g.fillStyle = `hsl(${hue},${sat}%,${l}%)`;
						g.beginPath();
						g.ellipse(x, y, rx, ry, r() * 0.4, 0, TAU);
						g.fill();
						const s = g.createLinearGradient(0, y - ry, 0, y + ry);
						s.addColorStop(0, 'rgba(255,255,255,0.22)');
						s.addColorStop(0.5, 'rgba(0,0,0,0)');
						s.addColorStop(1, 'rgba(0,0,0,0.3)');
						g.fillStyle = s;
						g.fill();
					},
					cx,
					cy
				);
			}
	});

/** A Scandinavian folk wallpaper: small hearts in a half-drop grid with six-armed snowflakes between. */
export const folkPaper = (ground: string, heart: string, flake: string): Texture =>
	paint(256, 256, (g, w) => {
		g.fillStyle = ground;
		g.fillRect(0, 0, w, w);
		const s = w / 4;
		for (let i = 0; i < 4; i++)
			for (let j = 0; j < 4; j++) {
				const x = (i + 0.5) * s;
				const y = (j + 0.5) * s + (i % 2 ? s / 2 : 0);
				const yy = y > w ? y - w : y;
				// a heart
				g.fillStyle = heart;
				g.beginPath();
				g.moveTo(x, yy + 9);
				g.bezierCurveTo(x - 14, yy - 2, x - 7, yy - 12, x, yy - 4);
				g.bezierCurveTo(x + 7, yy - 12, x + 14, yy - 2, x, yy + 9);
				g.fill();
				// a snowflake half a cell across
				const fx = x + s / 2 > w ? x - s / 2 : x + s / 2;
				const fy = yy + s / 2 > w ? yy - s / 2 : yy + s / 2;
				g.strokeStyle = flake;
				g.lineWidth = 1.6;
				for (let k = 0; k < 6; k++) {
					const a = (k / 6) * TAU;
					g.beginPath();
					g.moveTo(fx, fy);
					g.lineTo(fx + Math.cos(a) * 8, fy + Math.sin(a) * 8);
					g.stroke();
				}
			}
	});

/** Cotton-wool snow felt for the table: soft lumps, loose fibres and a little glitter. */
export const snowFelt = (seed: number): Texture =>
	paint(512, 512, (g, w, h) => {
		const r = rng(seed);
		g.fillStyle = '#e7ecf1';
		g.fillRect(0, 0, w, h);
		for (let i = 0; i < 140; i++) {
			const rad = 10 + r() * 28;
			const shade = r() < 0.55 ? '255,255,255' : '170,184,204';
			const a = 0.18 + r() * 0.2;
			wrapped(
				w,
				h,
				(x, y) => {
					const s = g.createRadialGradient(x, y, 0, x, y, rad);
					s.addColorStop(0, `rgba(${shade},${a})`);
					s.addColorStop(1, `rgba(${shade},0)`);
					g.fillStyle = s;
					g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
				},
				r() * w,
				r() * h
			);
		}
		g.strokeStyle = 'rgba(255,255,255,0.5)';
		g.lineWidth = 0.7;
		for (let i = 0; i < 500; i++) {
			const x = r() * w;
			const y = r() * h;
			const a = r() * TAU;
			g.beginPath();
			g.moveTo(x, y);
			g.lineTo(x + Math.cos(a) * 6, y + Math.sin(a) * 6);
			g.stroke();
		}
		for (let i = 0; i < 260; i++) {
			g.fillStyle = r() < 0.8 ? '#ffffff' : '#cfe0ff';
			g.fillRect(r() * w, r() * h, 1.5, 1.5);
		}
	});

/** A striped wool point blanket: cream with bands of green, red, yellow and indigo at each end. */
export const pointBlanket = (): Texture =>
	paint(128, 256, (g, w, h) => {
		g.fillStyle = '#efe6d2';
		g.fillRect(0, 0, w, h);
		const bands = ['#2f6a3a', '#b8322a', '#e0b030', '#2a3a6a'];
		for (const [i, c] of bands.entries()) {
			g.fillStyle = c;
			g.fillRect(0, 20 + i * 18, w, 12);
			g.fillRect(0, h - 32 - i * 18, w, 12);
		}
		const r = rng(77);
		g.fillStyle = 'rgba(0,0,0,0.06)';
		for (let i = 0; i < 500; i++) g.fillRect(r() * w, r() * h, 2, 1);
	});

/** End grain of a sawn log: rings around a pith, a dark bark rim. */
export const endGrain = (): Texture =>
	paint(128, 128, (g, w) => {
		const c = w / 2;
		g.fillStyle = '#d9b07a';
		g.fillRect(0, 0, w, w);
		g.strokeStyle = 'rgba(120,70,30,0.45)';
		for (let k = 4; k < c - 6; k += 5) {
			g.lineWidth = 1 + (k % 3) * 0.4;
			g.beginPath();
			g.arc(c, c, k, 0, TAU);
			g.stroke();
		}
		g.strokeStyle = '#4a2e18';
		g.lineWidth = 8;
		g.beginPath();
		g.arc(c, c, c - 4, 0, TAU);
		g.stroke();
	});

/** A small oil painting of a winter valley: pink dusk sky, white peaks, dark pines, a lit cabin. */
export const winterScene = (seed: number): Texture =>
	paint(256, 192, (g, w, h) => {
		const r = rng(seed);
		const sky = g.createLinearGradient(0, 0, 0, h * 0.6);
		sky.addColorStop(0, '#5a7ab0');
		sky.addColorStop(1, '#f0c8c0');
		g.fillStyle = sky;
		g.fillRect(0, 0, w, h);
		for (const [x0, peak, col] of [
			[-20, 0.22, '#e8eef6'],
			[90, 0.3, '#dfe7f2'],
			[170, 0.18, '#f2f5fa']
		] as [number, number, string][]) {
			g.fillStyle = col;
			g.beginPath();
			g.moveTo(x0, h * 0.62);
			g.lineTo(x0 + 70, h * peak);
			g.lineTo(x0 + 150, h * 0.62);
			g.fill();
			g.fillStyle = 'rgba(80,100,140,0.35)';
			g.beginPath();
			g.moveTo(x0 + 70, h * peak);
			g.lineTo(x0 + 150, h * 0.62);
			g.lineTo(x0 + 85, h * 0.62);
			g.fill();
		}
		g.fillStyle = '#f4f6fa';
		g.fillRect(0, h * 0.6, w, h * 0.4);
		for (let i = 0; i < 14; i++) {
			const x = r() * w;
			const y = h * (0.62 + r() * 0.3);
			const s = 8 + r() * 12;
			g.fillStyle = '#1e3a2a';
			g.beginPath();
			g.moveTo(x, y - s * 2.2);
			g.lineTo(x + s * 0.7, y);
			g.lineTo(x - s * 0.7, y);
			g.fill();
		}
		g.fillStyle = '#5a3420';
		g.fillRect(w * 0.56, h * 0.7, 30, 18);
		g.fillStyle = '#7a2a22';
		g.beginPath();
		g.moveTo(w * 0.56 - 4, h * 0.7);
		g.lineTo(w * 0.56 + 15, h * 0.62);
		g.lineTo(w * 0.56 + 34, h * 0.7);
		g.fill();
		g.fillStyle = '#ffd070';
		g.fillRect(w * 0.56 + 10, h * 0.7 + 6, 7, 6);
	});

/**
 * Fresh snow for the table: a bright blue-white field with soft drifts (blue in the hollows, white
 * on the crests), wind ripples and a scatter of glitter specks that catch the light.
 */
export const snowField = (seed: number): Texture =>
	paint(512, 512, (g, w, h) => {
		const r = rng(seed);
		g.fillStyle = '#eef3f9';
		g.fillRect(0, 0, w, h);
		// drifts: big soft blue hollows, then white crests over them
		for (const [n, shade, a0, a1] of [
			[40, '150,174,214', 0.16, 0.2],
			[90, '255,255,255', 0.25, 0.3]
		] as [number, string, number, number][])
			for (let i = 0; i < n; i++) {
				const rad = 24 + r() * 60;
				const a = a0 + r() * a1;
				wrapped(
					w,
					h,
					(x, y) => {
						const s = g.createRadialGradient(x, y, 0, x, y, rad);
						s.addColorStop(0, `rgba(${shade},${a})`);
						s.addColorStop(1, `rgba(${shade},0)`);
						g.fillStyle = s;
						g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
					},
					r() * w,
					r() * h
				);
			}
		// wind ripples: faint long blue arcs
		g.strokeStyle = 'rgba(140,165,210,0.14)';
		g.lineWidth = 1.2;
		for (let i = 0; i < 30; i++) {
			const y0 = r() * h;
			const ph = r() * TAU;
			g.beginPath();
			for (let x = 0; x <= w; x += 8) g.lineTo(x, y0 + Math.sin((x / w) * TAU * 2 + ph) * 6);
			g.stroke();
		}
		// glitter: white and pale gold specks, a few with a soft halo
		for (let i = 0; i < 700; i++) {
			const x = r() * w;
			const y = r() * h;
			const t = r();
			g.fillStyle = t < 0.75 ? '#ffffff' : t < 0.9 ? '#dbe8ff' : '#fff2c4';
			g.fillRect(x, y, 1.4, 1.4);
			if (t > 0.97) {
				g.fillStyle = 'rgba(255,255,255,0.35)';
				g.fillRect(x - 2, y + 0.2, 5.4, 1);
				g.fillRect(x + 0.2, y - 2, 1, 5.4);
			}
		}
	});

/** A knitted stocking's fabric: a stocking-stitch V pattern in `ground` with bands of `stripe`. */
export const knit = (ground: string, stripe: string): Texture =>
	paint(64, 128, (g, w, h) => {
		g.fillStyle = ground;
		g.fillRect(0, 0, w, h);
		for (const y of [18, 30, 92, 104]) {
			g.fillStyle = stripe;
			g.fillRect(0, y, w, 8);
		}
		// a row of little diamonds between the stripes
		g.fillStyle = stripe;
		for (let x = 4; x < w; x += 12) {
			g.beginPath();
			g.moveTo(x + 4, 56);
			g.lineTo(x + 8, 64);
			g.lineTo(x + 4, 72);
			g.lineTo(x, 64);
			g.fill();
		}
		// the stitches: rows of small Vs
		g.strokeStyle = 'rgba(0,0,0,0.12)';
		g.lineWidth = 1;
		for (let y = 2; y < h; y += 4)
			for (let x = 0; x < w; x += 4) {
				g.beginPath();
				g.moveTo(x, y);
				g.lineTo(x + 2, y + 3);
				g.lineTo(x + 4, y);
				g.stroke();
			}
	});
