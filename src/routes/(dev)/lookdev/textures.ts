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

/** Draws into a fresh canvas and wraps it as a repeating sRGB texture. */
export const paint = (
	w: number,
	h: number,
	draw: (g: Ctx, w: number, h: number) => void,
	srgb = true
): CanvasTexture => {
	const c = document.createElement('canvas');
	c.width = w;
	c.height = h;
	draw(c.getContext('2d')!, w, h);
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

/** Wooden planks along y with staggered butt joints; `hue`/`light` set the species. Returns color and bump maps. */
export const planks = (
	seed: number,
	hue: number,
	light: number,
	count = 12
): { map: Texture; bump: Texture } => {
	const W = 512;
	const H = 1024;
	const pw = W / count;
	const layout: [number, number, number, number, number][] = [];
	const r = rng(seed);
	for (let i = 0; i < count; i++) {
		let y = -r() * H * 0.6;
		while (y < H) {
			const len = H * (0.35 + r() * 0.45);
			layout.push([i * pw, y, pw, len, r()]);
			y += len;
		}
	}
	const map = paint(W, H, (g) => {
		const rr = rng(seed + 1);
		for (const [x, y, w, h, t] of layout) {
			g.fillStyle = hsl(hue + (t - 0.5) * 6, 42 + t * 10, light + (t - 0.5) * 10);
			g.fillRect(x, y, w, h);
			grain(g, x, y, w, h, rr, hsl(hue - 6, 50, light - 22));
			g.globalAlpha = 1;
		}
		g.fillStyle = hsl(hue - 8, 40, light - 30, 0.8);
		for (const [x, y, , h] of layout) {
			g.fillRect(x, y, 1.5, h);
			g.fillRect(x, y, pw, 1.5);
		}
	});
	const bump = paint(
		W,
		H,
		(g) => {
			g.fillStyle = '#fff';
			g.fillRect(0, 0, W, H);
			g.fillStyle = '#000';
			for (const [x, y, , h] of layout) {
				g.fillRect(x, y, 2, h);
				g.fillRect(x, y, pw, 2);
			}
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
