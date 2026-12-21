/**
 * SPIKE-002 (throwaway): procedural canvas textures (wood floors, wallpaper, rugs, quilt, tiles,
 * book spines, paintings, labels). Seeded with mulberry32, so every run draws the same pixels.
 */
import { CanvasTexture, RepeatWrapping, SRGBColorSpace, type Texture } from 'three';

type Ctx = CanvasRenderingContext2D;

/** A small seeded PRNG (mulberry32); returns a 0..1 generator. */
export const rng = (seed: number): (() => number) => {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
};

/** Startup profiling: time spent per texture painter (count, ms, pixels). */
export const paintStats: Record<string, { n: number; ms: number; px: number }> = {};
(globalThis as unknown as { __paint: typeof paintStats }).__paint = paintStats;

/** Resolution factor for textures larger than 512 texels (0.5 = half size). */
export const textureScale = 0.5;

/** Draws into a fresh canvas and wraps it as a repeating sRGB texture. */
export const paint = (
	w: number,
	h: number,
	draw: (g: Ctx, w: number, h: number) => void,
	srgb = true
): CanvasTexture => {
	// startup profiling: which texture painter costs what (caller name from the stack)
	const who = /at (\w+)/.exec(new Error().stack?.split('\n')[2] ?? '')?.[1] ?? '?';
	// Big textures are painted at reduced resolution (same drawing code, scaled context): at board
	// zoom a 512 texel texture is plenty, and it's 4× fewer pixels to upload and mipmap.
	// Labels, the grid and the hover marker keep full resolution for crisp lines and text.
	const crisp = ['label', 'gridLines', 'cellMarker'].includes(who);
	const k = !crisp && Math.max(w, h) > 512 ? textureScale : 1;
	const c = document.createElement('canvas');
	c.width = Math.max(1, Math.round(w * k));
	c.height = Math.max(1, Math.round(h * k));
	const t0 = performance.now();
	const g = c.getContext('2d')!;
	g.scale(k, k);
	draw(g, w, h);
	const entry = (paintStats[who] ??= { n: 0, ms: 0, px: 0 });
	entry.n++;
	entry.ms += performance.now() - t0;
	entry.px += c.width * c.height;
	const t = new CanvasTexture(c);
	if (srgb) t.colorSpace = SRGBColorSpace;
	t.wrapS = t.wrapT = RepeatWrapping;
	t.anisotropy = 8;
	return t;
};

/** Returns a copy sharing the image, tiled `rx` × `ry` times. */
export const tiled = (t: Texture, rx: number, ry: number): Texture => {
	const c = t.clone();
	c.repeat.set(rx, ry);
	c.needsUpdate = true;
	return c;
};

const hsl = (h: number, s: number, l: number, a = 1): string => `hsla(${h},${s}%,${l}%,${a})`;

/** Wood grain lines along y, drawn over the current fill. */
const grain = (
	g: Ctx,
	x: number,
	y: number,
	w: number,
	h: number,
	r: () => number,
	dark: string
): void => {
	g.save();
	g.beginPath();
	g.rect(x, y, w, h);
	g.clip();
	for (let i = 0; i < w / 3; i++) {
		const gx = x + r() * w;
		const amp = 1 + r() * 3;
		const freq = 0.01 + r() * 0.03;
		g.strokeStyle = dark;
		g.globalAlpha = 0.08 + r() * 0.18;
		g.lineWidth = 0.5 + r() * 1.5;
		g.beginPath();
		for (let yy = y; yy <= y + h; yy += 6) g.lineTo(gx + Math.sin(yy * freq + i) * amp, yy);
		g.stroke();
	}
	if (r() < 0.5) {
		// a knot
		const kx = x + w * (0.3 + r() * 0.4);
		const ky = y + r() * h;
		for (let k = 4; k > 0; k--) {
			g.globalAlpha = 0.12;
			g.beginPath();
			g.ellipse(kx, ky, k * 1.6, k * 5, 0, 0, Math.PI * 2);
			g.stroke();
		}
	}
	g.restore();
};

/** Wooden planks along y with staggered butt joints; `hue`/`light` set the species. Tiles seamlessly both ways. Returns color and bump maps. */
export const planks = (
	seed: number,
	hue: number,
	light: number,
	count = 12
): { map: Texture; bump: Texture } => {
	const W = 512;
	const H = 1024;
	const pw = W / count;
	// [x, y, w, h, tone, grain seed]; each column's lengths sum to exactly H from a random start
	const layout: [number, number, number, number, number, number][] = [];
	const r = rng(seed);
	for (let i = 0; i < count; i++) {
		const lens: number[] = [];
		let sum = 0;
		while (sum < H * 0.85) {
			const len = H * (0.35 + r() * 0.45);
			lens.push(len);
			sum += len;
		}
		let y = r() * H;
		for (const len of lens) {
			const l = (len * H) / sum;
			layout.push([i * pw, y % H, pw, l, r(), Math.floor(r() * 1e9)]);
			y += l;
		}
	}
	/** Draws a plank at its place and, if it runs past the bottom, again one tile up. */
	const twice = (y: number, h: number, draw: (yy: number) => void): void => {
		draw(y);
		if (y + h > H) draw(y - H);
	};
	const map = paint(W, H, (g) => {
		for (const [x, y, w, h, t, gs] of layout)
			twice(y, h, (yy) => {
				g.fillStyle = hsl(hue + (t - 0.5) * 6, 42 + t * 10, light + (t - 0.5) * 10);
				g.fillRect(x, yy, w, h);
				grain(g, x, yy, w, h, rng(gs), hsl(hue - 6, 50, light - 22));
				g.globalAlpha = 1;
			});
		g.fillStyle = hsl(hue - 8, 40, light - 30, 0.8);
		for (const [x, y, , h] of layout)
			twice(y, h, (yy) => {
				g.fillRect(x, yy, 1.5, h);
				g.fillRect(x, yy, pw, 1.5);
			});
	});
	const bump = paint(
		W,
		H,
		(g) => {
			g.fillStyle = '#fff';
			g.fillRect(0, 0, W, H);
			g.fillStyle = '#000';
			for (const [x, y, , h] of layout)
				twice(y, h, (yy) => {
					g.fillRect(x, yy, 2, h);
					g.fillRect(x, yy, pw, 2);
				});
		},
		false
	);
	return { map, bump };
};

/** Checkerboard kitchen tiles with grout; `n` tiles per side. */
export const checker = (n: number, a: string, b: string): Texture =>
	paint(512, 512, (g, w) => {
		const s = w / n;
		const r = rng(7);
		g.fillStyle = '#d9cfc0';
		g.fillRect(0, 0, w, w);
		for (let i = 0; i < n; i++)
			for (let j = 0; j < n; j++) {
				g.fillStyle = (i + j) % 2 ? a : b;
				g.globalAlpha = 0.9 + r() * 0.1;
				g.beginPath();
				g.roundRect(i * s + 2, j * s + 2, s - 4, s - 4, 4);
				g.fill();
			}
	});

/** Wallpaper tile: soft stripes and a small flower sprig repeated in a half-drop. */
export const wallpaper = (base: string, stripe: string, flower: string, leaf: string): Texture =>
	paint(256, 256, (g, w, h) => {
		g.fillStyle = base;
		g.fillRect(0, 0, w, h);
		g.fillStyle = stripe;
		g.globalAlpha = 0.35;
		for (let x = 0; x < w; x += 64) {
			g.fillRect(x + 4, 0, 6, h);
			g.fillRect(x + 14, 0, 2, h);
		}
		g.globalAlpha = 1;
		const sprig = (cx: number, cy: number): void => {
			g.fillStyle = leaf;
			for (const s of [-1, 1]) {
				g.beginPath();
				g.ellipse(cx + s * 7, cy + 6, 6, 2.6, s * 0.6, 0, Math.PI * 2);
				g.fill();
			}
			g.fillStyle = flower;
			for (let k = 0; k < 5; k++) {
				const a = (k / 5) * Math.PI * 2;
				g.beginPath();
				g.arc(cx + Math.cos(a) * 4, cy + Math.sin(a) * 4, 3.4, 0, Math.PI * 2);
				g.fill();
			}
			g.fillStyle = '#f6e7b0';
			g.beginPath();
			g.arc(cx, cy, 2.2, 0, Math.PI * 2);
			g.fill();
		};
		for (const [x, y] of [
			[40, 40],
			[104, 104],
			[168, 40],
			[232, 104],
			[40, 168],
			[104, 232],
			[168, 168],
			[232, 232]
		])
			sprig(x, y);
	});

/** An oriental rug: border bands, a field and a central medallion, with fringe at both ends. */
export const rug = (field: string, border: string, accent: string, light: string): Texture =>
	paint(512, 512, (g, w, h) => {
		const r = rng(11);
		g.fillStyle = light;
		g.fillRect(0, 0, w, h);
		g.fillStyle = border;
		g.fillRect(14, 14, w - 28, h - 28);
		g.fillStyle = light;
		g.fillRect(40, 40, w - 80, h - 80);
		g.fillStyle = field;
		g.fillRect(50, 50, w - 100, h - 100);
		// border motifs
		g.fillStyle = accent;
		for (let t = 30; t < w - 20; t += 22)
			for (const [x, y] of [
				[t, 27],
				[t, h - 27],
				[27, t],
				[w - 27, t]
			]) {
				g.beginPath();
				g.arc(x, y, 5, 0, Math.PI * 2);
				g.fill();
			}
		// medallion
		g.save();
		g.translate(w / 2, h / 2);
		for (const [s, c] of [
			[130, border],
			[100, light],
			[80, accent],
			[48, border],
			[22, light]
		] as const) {
			g.fillStyle = c;
			g.beginPath();
			g.moveTo(0, -s);
			g.lineTo(s * 0.8, 0);
			g.lineTo(0, s);
			g.lineTo(-s * 0.8, 0);
			g.closePath();
			g.fill();
		}
		g.restore();
		// scattered small flowers in the field
		g.fillStyle = light;
		g.globalAlpha = 0.6;
		for (let i = 0; i < 60; i++) {
			const x = 60 + r() * (w - 120);
			const y = 60 + r() * (h - 120);
			if (Math.abs(x - w / 2) * 0.8 + Math.abs(y - h / 2) < 150) continue;
			g.beginPath();
			g.arc(x, y, 3, 0, Math.PI * 2);
			g.fill();
		}
		g.globalAlpha = 1;
		// fringe
		g.strokeStyle = light;
		g.lineWidth = 2;
		for (let x = 16; x < w - 14; x += 5) {
			g.beginPath();
			g.moveTo(x, 0);
			g.lineTo(x + 1, 14);
			g.moveTo(x, h);
			g.lineTo(x + 1, h - 14);
			g.stroke();
		}
	});

/** A braided round rug: concentric rings in alternating colors with a twisted texture. */
export const braided = (colors: string[]): Texture =>
	paint(512, 512, (g, w) => {
		const c = w / 2;
		const r = rng(5);
		for (let ring = 0; ring < 16; ring++) {
			const rad = c - ring * 15;
			g.strokeStyle = colors[ring % colors.length];
			g.lineWidth = 15;
			g.beginPath();
			g.arc(c, c, rad - 7, 0, Math.PI * 2);
			g.stroke();
			g.strokeStyle = 'rgba(0,0,0,0.12)';
			g.lineWidth = 1.5;
			for (let a = 0; a < Math.PI * 2; a += 0.08 + r() * 0.01) {
				g.beginPath();
				g.moveTo(c + Math.cos(a) * (rad - 13), c + Math.sin(a) * (rad - 13));
				g.lineTo(c + Math.cos(a + 0.05) * (rad - 2), c + Math.sin(a + 0.05) * (rad - 2));
				g.stroke();
			}
		}
	});

/** A patchwork quilt: squares in a small palette, some with dots or gingham, dashed stitching. */
export const quilt = (colors: string[], n = 8): Texture =>
	paint(512, 512, (g, w) => {
		const s = w / n;
		const r = rng(23);
		for (let i = 0; i < n; i++)
			for (let j = 0; j < n; j++) {
				const x = i * s;
				const y = j * s;
				g.fillStyle = colors[Math.floor(r() * colors.length)];
				g.fillRect(x, y, s, s);
				const kind = r();
				g.fillStyle = 'rgba(255,255,255,0.45)';
				if (kind < 0.33)
					for (let a = 6; a < s; a += 12)
						for (let b = 6; b < s; b += 12) {
							g.beginPath();
							g.arc(x + a, y + b, 2.2, 0, Math.PI * 2);
							g.fill();
						}
				else if (kind < 0.6)
					for (let a = 0; a < s; a += 16) {
						g.fillRect(x + a, y, 8, s);
						g.fillRect(x, y + a, s, 8);
					}
			}
		g.strokeStyle = 'rgba(255,248,230,0.9)';
		g.setLineDash([5, 4]);
		g.lineWidth = 1.5;
		for (let i = 0; i <= n; i++) {
			g.beginPath();
			g.moveTo(i * s + 3, 0);
			g.lineTo(i * s + 3, w);
			g.moveTo(0, i * s + 3);
			g.lineTo(w, i * s + 3);
			g.stroke();
		}
	});

/** A gingham tablecloth. */
export const gingham = (color: string): Texture =>
	paint(256, 256, (g, w) => {
		g.fillStyle = '#fbf6ec';
		g.fillRect(0, 0, w, w);
		g.fillStyle = color;
		g.globalAlpha = 0.5;
		for (let a = 0; a < w; a += 32) {
			g.fillRect(a, 0, 16, w);
			g.fillRect(0, a, w, 16);
		}
	});

/** Light book-spine overlay (multiplied by the book color): two gilt bands and a label. */
export const spine = (): Texture =>
	paint(64, 256, (g, w, h) => {
		g.fillStyle = '#c8c8c8';
		g.fillRect(0, 0, w, h);
		g.fillStyle = '#ffffff';
		for (const y of [22, 34, h - 40, h - 28]) g.fillRect(0, y, w, 5);
		g.fillStyle = '#f2f2f2';
		g.fillRect(14, 70, w - 28, 50);
	});

/** A tiny landscape painting: sky, hills, a sun. */
export const landscape = (): Texture =>
	paint(256, 192, (g, w, h) => {
		const sky = g.createLinearGradient(0, 0, 0, h);
		sky.addColorStop(0, '#f6c98a');
		sky.addColorStop(1, '#f7e7c6');
		g.fillStyle = sky;
		g.fillRect(0, 0, w, h);
		g.fillStyle = '#f39a5b';
		g.beginPath();
		g.arc(w * 0.7, h * 0.42, 22, 0, Math.PI * 2);
		g.fill();
		for (const [y, c] of [
			[0.55, '#8fae7a'],
			[0.68, '#6d9463'],
			[0.82, '#4f7752']
		] as const) {
			g.fillStyle = c;
			g.beginPath();
			g.moveTo(0, h);
			for (let x = 0; x <= w; x += 8) g.lineTo(x, h * y + Math.sin(x * 0.03 + y * 9) * 12);
			g.lineTo(w, h);
			g.fill();
		}
	});

/** A tiny portrait: dark ground, a shouldered silhouette with a pale face. */
export const portrait = (): Texture =>
	paint(192, 256, (g, w, h) => {
		const bg = g.createRadialGradient(w / 2, h * 0.4, 10, w / 2, h / 2, h * 0.7);
		bg.addColorStop(0, '#5b6e5a');
		bg.addColorStop(1, '#22302a');
		g.fillStyle = bg;
		g.fillRect(0, 0, w, h);
		g.fillStyle = '#3b2a3a';
		g.beginPath();
		g.ellipse(w / 2, h * 0.98, w * 0.42, h * 0.32, 0, 0, Math.PI * 2);
		g.fill();
		g.fillStyle = '#eccfb0';
		g.beginPath();
		g.ellipse(w / 2, h * 0.45, 30, 38, 0, 0, Math.PI * 2);
		g.fill();
		g.fillStyle = '#4a2c1d';
		g.beginPath();
		g.ellipse(w / 2, h * 0.36, 34, 24, 0, Math.PI, Math.PI * 2);
		g.fill();
	});

/** A pill-shaped label (room name tag or board coordinate), dark outline on cream. */
export const label = (text: string, round = false): { map: Texture; aspect: number } => {
	const h = 96;
	const font = `600 ${round ? 58 : 50}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
	const probe = document.createElement('canvas').getContext('2d')!;
	probe.font = font;
	const tw = probe.measureText(text).width;
	const w = round ? h : Math.ceil(tw + 70);
	const map = paint(w, h, (g) => {
		g.fillStyle = 'rgba(251,246,234,0.96)';
		g.strokeStyle = '#2a1f19';
		g.lineWidth = 6;
		g.beginPath();
		g.roundRect(4, 4, w - 8, h - 8, (h - 8) / 2);
		g.fill();
		g.stroke();
		g.fillStyle = '#2a1f19';
		g.font = font;
		g.textAlign = 'center';
		g.textBaseline = 'middle';
		g.fillText(text, w / 2, h / 2 + 3);
	});
	map.wrapS = map.wrapT = 1001; // ClampToEdgeWrapping
	return { map, aspect: w / h };
};

/** The 5×5 cell grid as a transparent overlay: soft lines and small corner crosses. */
export const gridLines = (n: number): Texture =>
	paint(1024, 1024, (g, w) => {
		const s = w / n;
		g.clearRect(0, 0, w, w);
		// light lines (they read on dark wood and on tiles), with a soft dark halo for light floors
		for (const [style, width] of [
			['rgba(40,25,15,0.35)', 9],
			['rgba(255,246,225,0.95)', 4.5]
		] as const) {
			g.strokeStyle = style;
			g.lineWidth = width;
			g.setLineDash([22, 14]);
			for (let i = 1; i < n; i++) {
				g.beginPath();
				g.moveTo(i * s, 0);
				g.lineTo(i * s, w);
				g.moveTo(0, i * s);
				g.lineTo(w, i * s);
				g.stroke();
			}
			g.setLineDash([]);
			g.lineWidth = width * 1.6;
			for (let i = 1; i < n; i++)
				for (let j = 1; j < n; j++) {
					g.beginPath();
					g.moveTo(i * s - 18, j * s);
					g.lineTo(i * s + 18, j * s);
					g.moveTo(i * s, j * s - 18);
					g.lineTo(i * s, j * s + 18);
					g.stroke();
				}
		}
	});

/** The hovered-cell marker: a rounded glowing frame with a faint fill. */
export const cellMarker = (): Texture =>
	paint(256, 256, (g, w) => {
		g.fillStyle = 'rgba(255,236,180,0.22)';
		g.strokeStyle = 'rgba(255,240,200,1)';
		g.lineWidth = 14;
		g.beginPath();
		g.roundRect(12, 12, w - 24, w - 24, 34);
		g.fill();
		g.stroke();
	});

/* ---------- Victorian surfaces ---------- */

/** Calls `draw` at the 9 wrap offsets so motifs crossing an edge tile seamlessly. */
const wrap = (w: number, h: number, draw: (dx: number, dy: number) => void): void => {
	for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) draw(dx, dy);
};

/** A mirrored damask motif (a lobed ogee medallion with a fleur at its heart) centered at (cx, cy). */
const damaskMotif = (g: Ctx, cx: number, cy: number, s: number): void => {
	for (const sx of [-1, 1]) {
		g.beginPath();
		g.moveTo(cx, cy - s);
		g.bezierCurveTo(
			cx + sx * s * 0.55,
			cy - s * 0.75,
			cx + sx * s * 0.2,
			cy - s * 0.35,
			cx + sx * s * 0.6,
			cy - s * 0.15
		);
		g.bezierCurveTo(
			cx + sx * s * 0.95,
			cy,
			cx + sx * s * 0.45,
			cy + s * 0.45,
			cx + sx * s * 0.35,
			cy + s * 0.55
		);
		g.bezierCurveTo(cx + sx * s * 0.25, cy + s * 0.75, cx + sx * s * 0.1, cy + s * 0.8, cx, cy + s);
		g.lineTo(cx, cy - s);
		g.fill();
	}
};

/** Damask wallpaper: tone-on-tone ogee medallions in a half-drop, with small sprigs between. */
export const damask = (base: string, motif: string, fleck: string): Texture =>
	paint(256, 256, (g, w, h) => {
		g.fillStyle = base;
		g.fillRect(0, 0, w, h);
		wrap(w, h, (dx, dy) => {
			g.fillStyle = motif;
			damaskMotif(g, 64 + dx, 64 + dy, 58);
			damaskMotif(g, 192 + dx, 192 + dy, 58);
			// the medallion's heart: a base-colored lozenge with a fleck fleur
			for (const [cx, cy] of [
				[64, 64],
				[192, 192]
			]) {
				g.fillStyle = base;
				g.beginPath();
				g.ellipse(cx + dx, cy + dy, 14, 24, 0, 0, Math.PI * 2);
				g.fill();
				g.fillStyle = fleck;
				for (const a of [-0.6, 0, 0.6]) {
					g.beginPath();
					g.ellipse(cx + dx + Math.sin(a) * 6, cy + dy - 4, 3, 10, a, 0, Math.PI * 2);
					g.fill();
				}
			}
			g.fillStyle = fleck;
			for (const [cx, cy] of [
				[192, 64],
				[64, 192]
			])
				for (let k = 0; k < 4; k++) {
					const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
					g.beginPath();
					g.ellipse(
						cx + dx + Math.cos(a) * 7,
						cy + dy + Math.sin(a) * 7,
						3.5,
						7,
						a + Math.PI / 2,
						0,
						Math.PI * 2
					);
					g.fill();
				}
		});
	});

/** William-Morris-like floral: seeded trailing stems with leaves and open flowers on a deep ground. */
export const morris = (
	ground: string,
	stem: string,
	leaves: string[],
	blooms: string[],
	seed: number
): Texture =>
	paint(256, 256, (g, w, h) => {
		const r = rng(seed);
		g.fillStyle = ground;
		g.fillRect(0, 0, w, h);
		const vines = Array.from({ length: 3 }, (_, i) => ({
			x: (i + 0.3 + r() * 0.4) * (w / 3),
			ph: r() * 6
		}));
		const leafAt: [number, number, number, string][] = [];
		const bloomAt: [number, number, string, number][] = [];
		for (const v of vines)
			for (let y = 0; y < h; y += 22) {
				const x = v.x + Math.sin((y / h) * Math.PI * 2 + v.ph) * 26;
				const side = (y / 22) % 2 ? 1 : -1;
				leafAt.push([x, y, side * (0.6 + r() * 0.5), leaves[Math.floor(r() * leaves.length)]]);
				if (r() < 0.28)
					bloomAt.push([
						x + side * 18,
						y + 6,
						blooms[Math.floor(r() * blooms.length)],
						7 + r() * 5
					]);
			}
		wrap(w, h, (dx, dy) => {
			g.strokeStyle = stem;
			g.lineWidth = 3;
			for (const v of vines) {
				g.beginPath();
				for (let y = -4; y <= h + 4; y += 4)
					g.lineTo(v.x + Math.sin((y / h) * Math.PI * 2 + v.ph) * 26 + dx, y + dy);
				g.stroke();
			}
			for (const [x, y, a, c] of leafAt) {
				g.fillStyle = c;
				g.save();
				g.translate(x + dx, y + dy);
				g.rotate(a);
				g.beginPath();
				g.moveTo(0, 0);
				g.quadraticCurveTo(10, -7, 22, 0);
				g.quadraticCurveTo(10, 7, 0, 0);
				g.fill();
				g.strokeStyle = stem;
				g.lineWidth = 0.8;
				g.beginPath();
				g.moveTo(2, 0);
				g.lineTo(19, 0);
				g.stroke();
				g.restore();
			}
			for (const [x, y, c, s] of bloomAt) {
				g.fillStyle = c;
				for (let k = 0; k < 6; k++) {
					const a = (k / 6) * Math.PI * 2;
					g.beginPath();
					g.ellipse(
						x + dx + Math.cos(a) * s * 0.6,
						y + dy + Math.sin(a) * s * 0.6,
						s * 0.55,
						s * 0.35,
						a,
						0,
						Math.PI * 2
					);
					g.fill();
				}
				g.fillStyle = 'rgba(255,240,200,0.85)';
				g.beginPath();
				g.arc(x + dx, y + dy, s * 0.3, 0, Math.PI * 2);
				g.fill();
			}
		});
	});

/** A striped floral paper: wide ground stripes, a thin ribbon, and rosebuds trailing down every other stripe. */
export const floralStripe = (
	ground: string,
	stripe: string,
	rose: string,
	leafC: string
): Texture =>
	paint(256, 256, (g, w, h) => {
		g.fillStyle = ground;
		g.fillRect(0, 0, w, h);
		g.fillStyle = stripe;
		for (let x = 0; x < w; x += 64) {
			g.fillRect(x, 0, 24, h);
			g.fillRect(x + 30, 0, 3, h);
		}
		for (let y = 16; y < h; y += 64)
			for (const x of [12, 76, 140, 204]) {
				const yy = y + (x % 128 === 12 ? 0 : 32);
				g.fillStyle = leafC;
				for (const s of [-1, 1]) {
					g.beginPath();
					g.ellipse(x + s * 6, yy + 8, 6, 2.5, s * 0.7, 0, Math.PI * 2);
					g.fill();
				}
				g.fillStyle = rose;
				g.beginPath();
				g.arc(x, yy, 6, 0, Math.PI * 2);
				g.fill();
				g.strokeStyle = 'rgba(255,255,255,0.5)';
				g.lineWidth = 1.2;
				g.beginPath();
				g.arc(x, yy, 3, 0.4, 4.5);
				g.stroke();
			}
	});

/** Herringbone parquet: 4:1 blocks in a staircase pattern (period 8 blocks-widths), with grain and dark joints. */
export const herringbone = (
	hue: number,
	light: number,
	seed: number
): { map: Texture; bump: Texture } => {
	const u = 64;
	const S = 8 * u;
	const r = rng(seed);
	const blocks: [number, number, number, number, number][] = [];
	for (let k = -3; k <= 3; k++)
		for (let n = -12; n <= 12; n++) {
			blocks.push([(n + 4 * k) * u, (n - 4 * k) * u, 4 * u, u, r()]);
			blocks.push([(n + 4 * k) * u, (n - 4 * k + 1) * u, u, 4 * u, r()]);
		}
	const inside = ([x, y, w, h]: [number, number, number, number, number]): boolean =>
		x < S && y < S && x + w > 0 && y + h > 0;
	const vis = blocks.filter(inside);
	const map = paint(S, S, (g) => {
		const rr = rng(seed + 1);
		for (const [x, y, w, h, t] of vis) {
			g.fillStyle = hsl(hue + (t - 0.5) * 8, 45 + t * 10, light + (t - 0.5) * 12);
			g.fillRect(x, y, w, h);
			g.save();
			if (w > h) {
				// grain runs along the block: rotate so grain() draws along its length
				g.translate(x, y + h);
				g.rotate(-Math.PI / 2);
				grain(g, 0, 0, h, w, rr, hsl(hue - 6, 50, light - 20));
			} else grain(g, x, y, w, h, rr, hsl(hue - 6, 50, light - 20));
			g.restore();
			g.globalAlpha = 1;
		}
		g.strokeStyle = hsl(hue - 8, 40, light - 30, 0.9);
		g.lineWidth = 2;
		for (const [x, y, w, h] of vis) g.strokeRect(x, y, w, h);
	});
	const bump = paint(
		S,
		S,
		(g) => {
			g.fillStyle = '#fff';
			g.fillRect(0, 0, S, S);
			g.strokeStyle = '#000';
			g.lineWidth = 3;
			for (const [x, y, w, h] of vis) g.strokeRect(x, y, w, h);
		},
		false
	);
	return { map, bump };
};

/** Encaustic (Minton-style) floor tiles: octagons with a star and a center lozenge, small square insets; `n` tiles per side. */
export const encaustic = (
	n: number,
	ground: string,
	octagon: string,
	star: string,
	inset: string
): Texture =>
	paint(512, 512, (g, w) => {
		const s = w / n;
		g.fillStyle = '#cdbfa8';
		g.fillRect(0, 0, w, w);
		for (let i = 0; i < n; i++)
			for (let j = 0; j < n; j++) {
				const x = i * s;
				const y = j * s;
				const c = s / 2;
				g.fillStyle = ground;
				g.fillRect(x + 1.5, y + 1.5, s - 3, s - 3);
				// octagon
				const k = s * 0.29;
				g.fillStyle = octagon;
				g.beginPath();
				g.moveTo(x + k, y + 3);
				g.lineTo(x + s - k, y + 3);
				g.lineTo(x + s - 3, y + k);
				g.lineTo(x + s - 3, y + s - k);
				g.lineTo(x + s - k, y + s - 3);
				g.lineTo(x + k, y + s - 3);
				g.lineTo(x + 3, y + s - k);
				g.lineTo(x + 3, y + k);
				g.closePath();
				g.fill();
				// eight-point star
				g.fillStyle = star;
				g.beginPath();
				for (let p = 0; p < 16; p++) {
					const a = (p / 16) * Math.PI * 2;
					const rad = p % 2 ? s * 0.16 : s * 0.36;
					g.lineTo(x + c + Math.cos(a) * rad, y + c + Math.sin(a) * rad);
				}
				g.closePath();
				g.fill();
				g.fillStyle = inset;
				g.beginPath();
				g.moveTo(x + c, y + c - s * 0.11);
				g.lineTo(x + c + s * 0.11, y + c);
				g.lineTo(x + c, y + c + s * 0.11);
				g.lineTo(x + c - s * 0.11, y + c);
				g.closePath();
				g.fill();
				// corner quarter-squares, which form small diamonds where four tiles meet
				for (const [cx, cy] of [
					[x, y],
					[x + s, y],
					[x, y + s],
					[x + s, y + s]
				]) {
					g.beginPath();
					g.moveTo(cx, cy - k * 0.7);
					g.lineTo(cx + k * 0.7, cy);
					g.lineTo(cx, cy + k * 0.7);
					g.lineTo(cx - k * 0.7, cy);
					g.closePath();
					g.fill();
				}
			}
	});

/** A Pugin-style Gothic diaper paper: a gilt lozenge trellis with a fleur-de-lis in every lozenge and a quatrefoil at each crossing. */
export const diaper = (base: string, line: string, fleur: string): Texture =>
	paint(256, 256, (g, w, h) => {
		g.fillStyle = base;
		g.fillRect(0, 0, w, h);
		const fleurDeLis = (cx: number, cy: number, s: number): void => {
			g.beginPath();
			// center petal, two curled side petals, a band and a short foot
			g.moveTo(cx, cy - s);
			g.quadraticCurveTo(cx + s * 0.35, cy - s * 0.4, cx + s * 0.12, cy);
			g.lineTo(cx - s * 0.12, cy);
			g.quadraticCurveTo(cx - s * 0.35, cy - s * 0.4, cx, cy - s);
			for (const sx of [-1, 1]) {
				g.moveTo(cx + sx * s * 0.1, cy - s * 0.05);
				g.quadraticCurveTo(cx + sx * s * 0.9, cy - s * 0.75, cx + sx * s * 0.7, cy - s * 0.15);
				g.quadraticCurveTo(cx + sx * s * 0.55, cy + s * 0.05, cx + sx * s * 0.1, cy + s * 0.12);
			}
			g.rect(cx - s * 0.4, cy + s * 0.08, s * 0.8, s * 0.14);
			g.moveTo(cx - s * 0.12, cy + s * 0.22);
			g.lineTo(cx + s * 0.12, cy + s * 0.22);
			g.lineTo(cx, cy + s * 0.6);
			g.closePath();
			g.fill();
		};
		// the trellis: diagonals every 64 texels both ways (they already span the whole tile)
		g.strokeStyle = line;
		g.lineWidth = 2.5;
		for (let k = -w; k <= w; k += 64) {
			g.beginPath();
			g.moveTo(k, 0);
			g.lineTo(k + w, h);
			g.moveTo(k, h);
			g.lineTo(k + w, 0);
			g.stroke();
		}
		g.fillStyle = fleur;
		// per 64-texel cell the trellis crosses at (0, 0) and (32, 32); lozenges center on (0, 32) and (32, 0)
		wrap(w, h, (dx, dy) => {
			for (let y = 0; y < h; y += 64)
				for (let x = 0; x < w; x += 64) {
					fleurDeLis(x + dx, y + dy + 34, 14);
					fleurDeLis(x + dx + 32, y + dy + 2, 14);
					for (const [cx, cy] of [
						[x, y],
						[x + 32, y + 32]
					])
						for (let k = 0; k < 4; k++) {
							const a = (k / 4) * Math.PI * 2;
							g.beginPath();
							g.arc(cx + dx + Math.cos(a) * 4, cy + dy + Math.sin(a) * 4, 3.4, 0, Math.PI * 2);
							g.fill();
						}
				}
		});
	});

/** Glazed metro tiles in a running bond, for a kitchen dado; `motif` paints a small Delft-style flower on every tile. */
export const metro = (tile: string, grout: string, motif?: string): Texture =>
	paint(256, 256, (g, w, h) => {
		g.fillStyle = grout;
		g.fillRect(0, 0, w, h);
		const tw = 64;
		const th = 32;
		const r = rng(31);
		for (let row = 0; row < h / th; row++)
			for (let c = -1; c < w / tw + 1; c++) {
				const x = c * tw + (row % 2 ? tw / 2 : 0);
				g.fillStyle = tile;
				g.globalAlpha = 0.9 + r() * 0.1;
				g.beginPath();
				g.roundRect(x + 2, row * th + 2, tw - 4, th - 4, 5);
				g.fill();
				if (motif) {
					// a four-petal flower with corner sprigs, hand-painted blue on white
					const cx = x + tw / 2;
					const cy = row * th + th / 2;
					g.globalAlpha = 0.9;
					g.fillStyle = motif;
					for (let k = 0; k < 4; k++) {
						const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
						g.beginPath();
						g.ellipse(cx + Math.cos(a) * 5, cy + Math.sin(a) * 5, 5, 3, a, 0, Math.PI * 2);
						g.fill();
					}
					for (const sx of [-1, 1]) g.fillRect(cx + sx * 20 - 3, cy - 1.5, 6, 3);
					g.strokeStyle = motif;
					g.lineWidth = 1.5;
					g.strokeRect(x + 5, row * th + 5, tw - 10, th - 10);
				}
				g.globalAlpha = 0.35;
				g.fillStyle = '#ffffff';
				g.fillRect(x + 6, row * th + 5, tw - 20, 3);
			}
		g.globalAlpha = 1;
	});

/** A Persian rug: guard stripes, a border of rosettes and vines, corner spandrels, a lobed medallion on a trellised field, fringe at both ends. */
export const persian = (
	field: string,
	border: string,
	accent: string,
	light: string,
	dark: string,
	seed: number
): Texture =>
	paint(512, 512, (g, w, h) => {
		const r = rng(seed);
		g.fillStyle = light;
		g.fillRect(0, 0, w, h);
		// fringe
		g.strokeStyle = light;
		g.fillStyle = '#efe5cf';
		g.fillRect(0, 0, w, 16);
		g.fillRect(0, h - 16, w, 16);
		g.strokeStyle = 'rgba(120,100,70,0.5)';
		g.lineWidth = 1.5;
		for (let x = 2; x < w; x += 5) {
			g.beginPath();
			g.moveTo(x, 0);
			g.lineTo(x + 1, 16);
			g.moveTo(x, h);
			g.lineTo(x + 1, h - 16);
			g.stroke();
		}
		const band = (inset: number, color: string): void => {
			g.fillStyle = color;
			g.fillRect(inset, inset + 14, w - 2 * inset, h - 2 * inset - 28);
		};
		band(4, dark);
		band(10, accent);
		band(14, border);
		// border rosettes and a running vine
		g.strokeStyle = accent;
		g.lineWidth = 2;
		const bw = 34;
		for (let t = 40; t < w - 30; t += 30)
			for (const [x, y] of [
				[t, 28 + bw / 2],
				[t, h - 28 - bw / 2],
				[14 + bw / 2, t + 8],
				[w - 14 - bw / 2, t + 8]
			]) {
				g.fillStyle = (t / 30) % 2 < 1 ? light : accent;
				for (let k = 0; k < 6; k++) {
					const a = (k / 6) * Math.PI * 2;
					g.beginPath();
					g.arc(x + Math.cos(a) * 5, y + Math.sin(a) * 5, 3.5, 0, Math.PI * 2);
					g.fill();
				}
				g.fillStyle = dark;
				g.beginPath();
				g.arc(x, y, 2.5, 0, Math.PI * 2);
				g.fill();
			}
		band(52, dark);
		band(56, light);
		band(60, field);
		// field trellis of small flowers
		const fx0 = 60;
		const fy0 = 74;
		const fw = w - 120;
		const fh = h - 148;
		for (let y = fy0 + 14; y < fy0 + fh; y += 26)
			for (let x = fx0 + 14 + ((y / 26) % 2) * 13; x < fx0 + fw; x += 26) {
				g.fillStyle = r() < 0.5 ? accent : light;
				g.globalAlpha = 0.75;
				g.beginPath();
				g.moveTo(x, y - 5);
				g.lineTo(x + 4, y);
				g.lineTo(x, y + 5);
				g.lineTo(x - 4, y);
				g.closePath();
				g.fill();
			}
		g.globalAlpha = 1;
		// corner spandrels
		for (const [cx, cy, sx, sy] of [
			[fx0, fy0, 1, 1],
			[fx0 + fw, fy0, -1, 1],
			[fx0, fy0 + fh, 1, -1],
			[fx0 + fw, fy0 + fh, -1, -1]
		]) {
			g.fillStyle = border;
			g.beginPath();
			g.moveTo(cx, cy);
			g.lineTo(cx + sx * 90, cy);
			g.quadraticCurveTo(cx + sx * 40, cy + sy * 40, cx, cy + sy * 90);
			g.closePath();
			g.fill();
			g.fillStyle = accent;
			g.beginPath();
			g.arc(cx + sx * 22, cy + sy * 22, 9, 0, Math.PI * 2);
			g.fill();
		}
		// lobed medallion with pendants
		g.save();
		g.translate(w / 2, h / 2);
		const lobed = (rad: number, color: string): void => {
			g.fillStyle = color;
			g.beginPath();
			for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.05) {
				const rr = rad * (1 + 0.12 * Math.cos(a * 8)) * (1 + 0.25 * Math.abs(Math.sin(a)));
				g.lineTo(Math.cos(a) * rr * 0.8, Math.sin(a) * rr);
			}
			g.closePath();
			g.fill();
		};
		for (const s of [-1, 1]) {
			g.fillStyle = border;
			g.beginPath();
			g.moveTo(-16, s * 100);
			g.lineTo(0, s * 150);
			g.lineTo(16, s * 100);
			g.closePath();
			g.fill();
		}
		lobed(96, border);
		lobed(82, light);
		lobed(74, accent);
		lobed(52, dark);
		lobed(34, light);
		lobed(18, field);
		g.restore();
	});

/** A striped rag runner (kitchen): bands of seeded colors with a woven fleck. */
export const ragRunner = (colors: string[]): Texture =>
	paint(256, 512, (g, w, h) => {
		const r = rng(17);
		let y = 0;
		while (y < h) {
			const bh = 10 + r() * 26;
			g.fillStyle = colors[Math.floor(r() * colors.length)];
			g.fillRect(0, y, w, bh);
			y += bh;
		}
		g.fillStyle = 'rgba(255,255,255,0.18)';
		for (let i = 0; i < 900; i++) g.fillRect(r() * w, r() * h, 4, 1.5);
		g.fillStyle = 'rgba(0,0,0,0.12)';
		for (let i = 0; i < 600; i++) g.fillRect(r() * w, r() * h, 3, 1.5);
	});

/** Veined marble: a soft cloudy ground with a few branching dark veins. */
export const marble = (base: string, vein: string, seed: number): Texture =>
	paint(256, 256, (g, w, h) => {
		const r = rng(seed);
		g.fillStyle = base;
		g.fillRect(0, 0, w, h);
		for (let i = 0; i < 40; i++) {
			g.fillStyle = `rgba(255,255,255,${0.04 + r() * 0.06})`;
			g.beginPath();
			g.arc(r() * w, r() * h, 10 + r() * 40, 0, Math.PI * 2);
			g.fill();
		}
		g.strokeStyle = vein;
		for (let v = 0; v < 7; v++) {
			let x = r() * w;
			let y = 0;
			g.globalAlpha = 0.25 + r() * 0.4;
			g.lineWidth = 0.6 + r() * 1.6;
			g.beginPath();
			g.moveTo(x, y);
			while (y < h) {
				x += (r() - 0.45) * 18;
				y += 6 + r() * 10;
				g.lineTo(x, y);
			}
			g.stroke();
		}
		g.globalAlpha = 1;
	});

/** A quilted coverlet: a diamond stitch lattice on a ground with small embroidered rosebuds. */
export const quilted = (ground: string, stitch: string, bud: string): Texture =>
	paint(256, 256, (g, w, h) => {
		g.fillStyle = ground;
		g.fillRect(0, 0, w, h);
		g.strokeStyle = stitch;
		g.lineWidth = 2;
		g.setLineDash([4, 3]);
		for (let k = -h; k < w + h; k += 32) {
			g.beginPath();
			g.moveTo(k, 0);
			g.lineTo(k + h, h);
			g.moveTo(k, h);
			g.lineTo(k + h, 0);
			g.stroke();
		}
		g.setLineDash([]);
		g.fillStyle = bud;
		for (let y = 0; y < h; y += 32)
			for (let x = 16; x < w; x += 32) {
				g.beginPath();
				g.arc(x, y + 16, 3.2, 0, Math.PI * 2);
				g.fill();
			}
	});

/** A blue-and-white plate glaze for lathe plates (v runs center → rim → center): a willow-blue border and a center motif. */
export const willow = (): Texture =>
	paint(64, 256, (g, w, h) => {
		g.fillStyle = '#f7f4ee';
		g.fillRect(0, 0, w, h);
		g.fillStyle = '#2f4f8c';
		g.fillRect(0, 0, w, h * 0.1);
		g.fillRect(0, h * 0.22, w, h * 0.18);
		g.fillStyle = '#f7f4ee';
		for (let x = 4; x < w; x += 12) g.fillRect(x, h * 0.29, 5, 5);
		g.fillStyle = 'rgba(47,79,140,0.55)';
		for (let x = 2; x < w; x += 10) g.fillRect(x, h * 0.13, 4, 6);
	});

/** A parchment globe: sepia oceans with seeded continent blobs and a few meridian lines. */
export const globeMap = (): Texture =>
	paint(256, 128, (g, w, h) => {
		const r = rng(77);
		g.fillStyle = '#c9b58a';
		g.fillRect(0, 0, w, h);
		g.fillStyle = '#7d8f5a';
		for (let c = 0; c < 6; c++) {
			const cx = r() * w;
			const cy = h * (0.25 + r() * 0.5);
			for (let k = 0; k < 9; k++) {
				g.beginPath();
				g.ellipse(
					cx + (r() - 0.5) * 40,
					cy + (r() - 0.5) * 30,
					6 + r() * 14,
					4 + r() * 10,
					r() * 3,
					0,
					Math.PI * 2
				);
				g.fill();
			}
		}
		g.strokeStyle = 'rgba(80,50,30,0.35)';
		g.lineWidth = 1;
		for (let x = 0; x < w; x += 32) {
			g.beginPath();
			g.moveTo(x, 0);
			g.lineTo(x, h);
			g.stroke();
		}
		for (let y = 16; y < h; y += 32) {
			g.beginPath();
			g.moveTo(0, y);
			g.lineTo(w, y);
			g.stroke();
		}
	});

/** A mirror's soft diagonal sheen (cheaper and steadier than a real reflection). */
export const glint = (): Texture =>
	paint(128, 128, (g, w, h) => {
		const grd = g.createLinearGradient(0, 0, w, h);
		grd.addColorStop(0, '#5c6f78');
		grd.addColorStop(0.45, '#c9d6da');
		grd.addColorStop(0.55, '#7d9098');
		grd.addColorStop(1, '#3e4e56');
		g.fillStyle = grd;
		g.fillRect(0, 0, w, h);
	});

/** A clock dial: ivory face, twelve ticks, two hands. */
export const dial = (): Texture =>
	paint(128, 128, (g, w) => {
		const c = w / 2;
		g.fillStyle = '#f6efdc';
		g.fillRect(0, 0, w, w);
		g.strokeStyle = '#2a1f19';
		g.lineWidth = 4;
		for (let k = 0; k < 12; k++) {
			const a = (k / 12) * Math.PI * 2;
			g.beginPath();
			g.moveTo(c + Math.cos(a) * 44, c + Math.sin(a) * 44);
			g.lineTo(c + Math.cos(a) * 56, c + Math.sin(a) * 56);
			g.stroke();
		}
		g.lineWidth = 5;
		g.beginPath();
		g.moveTo(c, c);
		g.lineTo(c + 22, c - 16);
		g.moveTo(c, c);
		g.lineTo(c - 4, c - 40);
		g.stroke();
	});

/** Victorian red brick in Flemish bond with pale lime mortar and a few burnt headers. */
export const bricks = (): Texture =>
	paint(256, 256, (g, w, h) => {
		const r = rng(43);
		g.fillStyle = '#d8ccb4';
		g.fillRect(0, 0, w, h);
		const bh = 16;
		for (let row = 0; row < h / bh; row++)
			for (let x = row % 2 ? -24 : 0; x < w;) {
				const header = (x / 8) % 3 === 0;
				const bw = header ? 22 : 42;
				const t = r();
				g.fillStyle =
					header && t < 0.5 ? hsl(12, 30, 26 + t * 8) : hsl(8 + t * 8, 45 + t * 10, 36 + t * 10);
				g.fillRect(x + 1.5, row * bh + 1.5, bw - 3, bh - 3);
				x += bw;
			}
	});
