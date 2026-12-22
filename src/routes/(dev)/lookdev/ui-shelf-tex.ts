/**
 * SPIKE-002 round 4 (throwaway): canvas textures for the themed doll shelves: figured mahogany
 * (Victorian case, ether-ship cabinet), painted or weathered boards (Advent cabinet, potting-shed
 * rack, oak bookcase), a green ground with painted gold stars, and a starfield for portholes. All
 * seeded, so every run draws the same pixels.
 */
import { CanvasTexture, RepeatWrapping, SRGBColorSpace, type Texture } from 'three';
import { rng } from './textures.ts';

type Ctx = CanvasRenderingContext2D;

/** Wraps a canvas as a repeating texture (sRGB for colour maps). */
const tex = (c: HTMLCanvasElement, srgb: boolean): Texture => {
	const t = new CanvasTexture(c);
	if (srgb) t.colorSpace = SRGBColorSpace;
	t.wrapS = t.wrapT = RepeatWrapping;
	t.anisotropy = 8;
	return t;
};

/** A fresh canvas and its context. */
const canvas = (w: number, h: number): [HTMLCanvasElement, Ctx] => {
	const c = document.createElement('canvas');
	c.width = w;
	c.height = h;
	return [c, c.getContext('2d')!];
};

/**
 * Figured mahogany: long wavy grain lines, darker latewood, a cross-figure that catches the light,
 * fine pores and slow colour drift. Returns colour, bump and roughness maps.
 */
export const mahogany = (seed: number): { map: Texture; bump: Texture; rough: Texture } => {
	const w = 512;
	const h = 1024;
	const r = rng(seed);
	const [cm, g] = canvas(w, h);
	const [cb, b] = canvas(w, h);
	const [cr, q] = canvas(w, h);
	// base: deep red-brown with slow light and dark drifts
	g.fillStyle = '#62281a';
	g.fillRect(0, 0, w, h);
	b.fillStyle = '#808080';
	b.fillRect(0, 0, w, h);
	q.fillStyle = '#6a6a6a';
	q.fillRect(0, 0, w, h);
	for (let i = 0; i < 26; i++) {
		const x = r() * w;
		const y = r() * h;
		const rad = 80 + r() * 220;
		const grad = g.createRadialGradient(x, y, 0, x, y, rad);
		const tone = r() < 0.5 ? 'rgba(120,48,22,0.22)' : 'rgba(30,8,4,0.25)';
		grad.addColorStop(0, tone);
		grad.addColorStop(1, 'rgba(0,0,0,0)');
		g.fillStyle = grad;
		g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
	}
	// grain lines along y: each wanders with two sine terms and a shared slow sweep
	const sweepA = 10 + r() * 14;
	const sweepF = 0.002 + r() * 0.003;
	for (let i = 0; i < 230; i++) {
		const x0 = (i / 230) * w + (r() - 0.5) * 6;
		const a1 = 1 + r() * 3;
		const f1 = 0.01 + r() * 0.02;
		const p1 = r() * 6.28;
		const dark = r();
		const lw = 0.5 + dark * 1.8;
		g.strokeStyle = `rgba(${18 + dark * 12},${4 + dark * 4},2,${0.18 + dark * 0.35})`;
		b.strokeStyle = `rgba(40,40,40,${0.25 + dark * 0.3})`;
		g.lineWidth = b.lineWidth = lw;
		for (const ctx of [g, b]) {
			ctx.beginPath();
			for (let y = -4; y <= h + 4; y += 6) {
				const x = x0 + sweepA * Math.sin(y * sweepF * 6.28) + a1 * Math.sin(y * f1 + p1);
				if (y < 0) ctx.moveTo(x, y);
				else ctx.lineTo(x, y);
			}
			ctx.stroke();
		}
	}
	// cross figure ("flame"): soft light bands across the grain that shimmer under the polish
	for (let y = 0; y < h; y += 3) {
		const v = Math.sin(y * 0.045 + Math.sin(y * 0.011) * 2.2);
		if (v <= 0.55) continue;
		g.fillStyle = `rgba(214,118,62,${(v - 0.55) * 0.34})`;
		g.fillRect(0, y, w, 3);
		q.fillStyle = `rgba(40,40,40,${(v - 0.55) * 0.5})`;
		q.fillRect(0, y, w, 3);
	}
	// pores: tiny dark dashes along the grain
	for (let i = 0; i < 2600; i++) {
		const x = r() * w;
		const y = r() * h;
		const l = 2 + r() * 6;
		g.fillStyle = 'rgba(14,3,1,0.45)';
		g.fillRect(x, y, 0.8, l);
		b.fillStyle = 'rgba(0,0,0,0.5)';
		b.fillRect(x, y, 1, l);
	}
	return { map: tex(cm, true), bump: tex(cb, false), rough: tex(cr, false) };
};

/**
 * Boards side by side along y (`n` across), each a little lighter or darker, with wavy grain lines
 * and dark joints; `wear` scuffs pale patches through the paint (weathered wood). Returns colour and
 * bump maps; `across` lays the boards horizontally (shiplap).
 */
export const boards = (
	seed: number,
	base: string,
	line: string,
	n = 4,
	wear = 0,
	across = false
): { map: Texture; bump: Texture } => {
	const w = 256;
	const h = 512;
	const r = rng(seed);
	const [cm, g] = canvas(w, h);
	const [cb, b] = canvas(w, h);
	if (across) {
		// draw on a rotated frame, so "along y" becomes along x
		for (const ctx of [g, b]) {
			ctx.translate(w, 0);
			ctx.rotate(Math.PI / 2);
		}
	}
	const W = across ? h : w;
	const H = across ? w : h;
	g.fillStyle = base;
	g.fillRect(0, 0, W, H);
	b.fillStyle = '#808080';
	b.fillRect(0, 0, W, H);
	const bw = W / n;
	for (let i = 0; i < n; i++) {
		const x0 = i * bw;
		g.fillStyle = r() < 0.5 ? `rgba(255,255,255,${r() * 0.08})` : `rgba(0,0,0,${r() * 0.1})`;
		g.fillRect(x0, 0, bw, H);
		for (let k = 0; k < bw / 3; k++) {
			const gx = x0 + r() * bw;
			const amp = 0.6 + r() * 2.2;
			const f = 0.01 + r() * 0.03;
			const p = r() * 6.28;
			const a = 0.06 + r() * 0.2;
			g.strokeStyle = line;
			g.globalAlpha = a;
			b.strokeStyle = 'rgba(40,40,40,0.5)';
			b.globalAlpha = a;
			g.lineWidth = b.lineWidth = 0.5 + r() * 1.3;
			for (const ctx of [g, b]) {
				ctx.beginPath();
				for (let y = 0; y <= H; y += 6) ctx.lineTo(gx + Math.sin(y * f + p) * amp, y);
				ctx.stroke();
			}
		}
		g.globalAlpha = b.globalAlpha = 1;
		// the joint
		g.fillStyle = 'rgba(0,0,0,0.45)';
		g.fillRect(x0, 0, 1.5, H);
		b.fillStyle = '#202020';
		b.fillRect(x0, 0, 2, H);
	}
	for (let i = 0; i < wear * 160; i++) {
		const x = r() * W;
		const y = r() * H;
		g.fillStyle = `rgba(235,228,210,${0.1 + r() * 0.25})`;
		g.beginPath();
		g.ellipse(x, y, 1 + r() * 4, 3 + r() * 16, 0, 0, Math.PI * 2);
		g.fill();
	}
	return { map: tex(cm, true), bump: tex(cb, false) };
};

/** Five-pointed star outline points around (cx, cy), outer radius `ro`, inner `ri`. */
export const starPoints = (cx: number, cy: number, ro: number, ri: number): [number, number][] =>
	Array.from({ length: 10 }, (_, i) => {
		const a = Math.PI / 2 + (i * Math.PI) / 5;
		const rr = i % 2 ? ri : ro;
		return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr];
	});

/** A painted ground scattered with small gold stars and dots (the Advent cabinet's inside). */
export const starry = (seed: number, ground: string, star: string): Texture => {
	const s = 256;
	const r = rng(seed);
	const [c, g] = canvas(s, s);
	g.fillStyle = ground;
	g.fillRect(0, 0, s, s);
	const dot = (x: number, y: number, k: number): void => {
		for (const dx of [-s, 0, s])
			for (const dy of [-s, 0, s]) {
				g.beginPath();
				const pts = starPoints(x + dx, y + dy, k, k * 0.42);
				g.moveTo(...pts[0]);
				for (const p of pts.slice(1)) g.lineTo(...p);
				g.fill();
			}
	};
	g.fillStyle = star;
	for (let i = 0; i < 14; i++) dot(r() * s, r() * s, 5 + r() * 6);
	for (let i = 0; i < 60; i++) {
		g.globalAlpha = 0.5 + r() * 0.5;
		g.fillRect(r() * s, r() * s, 1.5, 1.5);
	}
	return tex(c, true);
};

/** Deep space through a porthole: a navy-black field, faint nebula wisps and stars of a few sizes. */
export const starfield = (seed: number): Texture => {
	const s = 256;
	const r = rng(seed);
	const [c, g] = canvas(s, s);
	g.fillStyle = '#04060d';
	g.fillRect(0, 0, s, s);
	for (let i = 0; i < 6; i++) {
		const x = r() * s;
		const y = r() * s;
		const rad = 40 + r() * 70;
		const grd = g.createRadialGradient(x, y, 0, x, y, rad);
		grd.addColorStop(0, r() < 0.5 ? 'rgba(90,60,140,0.28)' : 'rgba(40,90,150,0.25)');
		grd.addColorStop(1, 'rgba(0,0,0,0)');
		g.fillStyle = grd;
		g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
	}
	for (let i = 0; i < 220; i++) {
		const k = r();
		g.fillStyle = k > 0.9 ? '#fff1d0' : k > 0.6 ? '#dfe8ff' : 'rgba(200,210,255,0.6)';
		const z = k > 0.95 ? 2.4 : k > 0.7 ? 1.4 : 0.9;
		g.beginPath();
		g.arc(r() * s, r() * s, z, 0, Math.PI * 2);
		g.fill();
	}
	return tex(c, true);
};
