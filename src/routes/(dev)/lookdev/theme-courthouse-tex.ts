/**
 * SPIKE-009 (throwaway): the Victorian courthouse's canvas textures, all seeded (no Math.random):
 * oak wainscot panels, the courtroom's bottle-green paper with gilt portcullises, the chambers' buff
 * stripe, the jury room's claret damask (the shared `damask`), limewashed cell brick, worn stone flags,
 * the green leather blotter the house stands on (gilt-tooled border), the royal arms over the bench,
 * a brief's handwriting and a newspaper column.
 */
import type { Texture } from 'three';
import { paint, rng } from './textures.ts';

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

/** Fine grain strokes over a rectangle (oak figure), seeded. */
const grain = (g: Ctx, x: number, y: number, w: number, h: number, r: () => number): void => {
	g.save();
	g.beginPath();
	g.rect(x, y, w, h);
	g.clip();
	for (let i = 0; i < w / 4; i++) {
		const gx = x + r() * w;
		const ph = r() * TAU;
		g.strokeStyle = `rgba(30,15,5,${0.08 + r() * 0.14})`;
		g.lineWidth = 0.5 + r();
		g.beginPath();
		for (let yy = y; yy <= y + h; yy += 6) g.lineTo(gx + Math.sin(yy / 18 + ph) * 1.6, yy);
		g.stroke();
	}
	g.restore();
};

/**
 * Oak wainscot: one raised-and-fielded panel per repeat (stiles, rails, a bevelled field with a lit
 * top edge and a shadowed bottom), dark fumed oak. Tiled every 0.3 world units on the dado.
 */
export const oakPanels = (base: string, seed: number): Texture =>
	paint(128, 256, (g, w, h) => {
		const r = rng(seed);
		g.fillStyle = base;
		g.fillRect(0, 0, w, h);
		grain(g, 0, 0, w, h, r);
		const m = 16;
		// the field, a shade lighter, with its bevel
		g.fillStyle = 'rgba(255,230,190,0.08)';
		g.fillRect(m, m, w - 2 * m, h - 2 * m);
		g.strokeStyle = 'rgba(0,0,0,0.5)';
		g.lineWidth = 3;
		g.strokeRect(m, m, w - 2 * m, h - 2 * m);
		g.strokeStyle = 'rgba(255,225,170,0.22)';
		g.lineWidth = 2;
		g.beginPath();
		g.moveTo(m + 2, h - m - 2);
		g.lineTo(m + 2, m + 2);
		g.lineTo(w - m - 2, m + 2);
		g.stroke();
		g.strokeStyle = 'rgba(0,0,0,0.25)';
		g.strokeRect(m + 8, m + 8, w - 2 * m - 16, h - 2 * m - 16);
		// stile joints
		g.fillStyle = 'rgba(0,0,0,0.45)';
		g.fillRect(0, 0, 2, h);
	});

/** The courtroom's paper: bottle green with a gilt portcullis on a lozenge trellis (Palace of Westminster). */
export const portcullisPaper = (ground: string, line: string, gold: string): Texture =>
	paint(128, 128, (g, w, h) => {
		g.fillStyle = ground;
		g.fillRect(0, 0, w, h);
		g.strokeStyle = line;
		g.lineWidth = 2;
		for (const [x0, y0, x1, y1] of [
			[0, h / 2, w / 2, 0],
			[w / 2, 0, w, h / 2],
			[w, h / 2, w / 2, h],
			[w / 2, h, 0, h / 2]
		]) {
			g.beginPath();
			g.moveTo(x0, y0);
			g.lineTo(x1, y1);
			g.stroke();
		}
		// the portcullis: a grille with chains, at the centre and the corners
		for (const [cx, cy] of [
			[w / 2, h / 2],
			[0, 0],
			[w, 0],
			[0, h],
			[w, h]
		]) {
			g.strokeStyle = gold;
			g.lineWidth = 2;
			for (let k = -2; k <= 2; k++) {
				g.beginPath();
				g.moveTo(cx + k * 5, cy - 12);
				g.lineTo(cx + k * 5, cy + 12);
				g.stroke();
			}
			for (const dy of [-6, 2, 9]) {
				g.beginPath();
				g.moveTo(cx - 12, cy + dy);
				g.lineTo(cx + 12, cy + dy);
				g.stroke();
			}
			g.fillStyle = gold;
			g.fillRect(cx - 13, cy - 15, 26, 3);
			g.lineWidth = 1;
			for (const s of [-1, 1]) {
				g.beginPath();
				g.moveTo(cx + s * 12, cy - 14);
				g.quadraticCurveTo(cx + s * 20, cy - 4, cx + s * 15, cy + 12);
				g.stroke();
			}
		}
	});

/** The chambers' paper: a pale buff ground with a wide self stripe and a fine claret line. */
export const buffStripe = (ground: string, stripe: string, pin: string): Texture =>
	paint(128, 128, (g, w, h) => {
		g.fillStyle = ground;
		g.fillRect(0, 0, w, h);
		g.fillStyle = stripe;
		g.fillRect(0, 0, w * 0.4, h);
		g.fillStyle = pin;
		g.fillRect(w * 0.55, 0, 2, h);
		g.fillRect(w * 0.62, 0, 1, h);
		// small sprigs on the plain stripe
		g.fillStyle = pin;
		for (const y of [h * 0.25, h * 0.75]) {
			g.beginPath();
			g.arc(w * 0.8, y, 3, 0, TAU);
			g.fill();
			g.fillRect(w * 0.8 - 0.5, y, 1, 8);
		}
	});

/** Limewashed brick for the cells: pale cream over the courses, grimy toward the floor. */
export const limewash = (seed: number): Texture =>
	paint(256, 256, (g, w, h) => {
		const r = rng(seed);
		g.fillStyle = '#e8e2d2';
		g.fillRect(0, 0, w, h);
		const bh = 16;
		for (let row = 0; row < h / bh; row++)
			for (let x = row % 2 ? -21 : 0; x < w; x += 42) {
				const t = r();
				g.fillStyle = `rgba(${200 + t * 30},${195 + t * 25},${178 + t * 20},1)`;
				g.fillRect(x + 1.5, row * bh + 1.5, 39, bh - 3);
			}
		// streaks and flaking
		for (let i = 0; i < 40; i++) {
			g.fillStyle = `rgba(120,110,90,${0.04 + r() * 0.08})`;
			g.fillRect(r() * w, r() * h, 2 + r() * 6, 10 + r() * 40);
		}
	});

/** Worn stone flags in courses, each stone its own grey, joints dark. */
export const stoneFlags = (base: [number, number, number], seed: number): Texture =>
	paint(256, 256, (g, w, h) => {
		const r = rng(seed);
		g.fillStyle = '#4a4640';
		g.fillRect(0, 0, w, h);
		const rows = 4;
		const rh = h / rows;
		for (let row = 0; row < rows; row++) {
			let x = row % 2 ? -40 : 0;
			while (x < w) {
				const sw = 60 + r() * 50;
				const t = 0.85 + r() * 0.25;
				g.fillStyle = `rgb(${base[0] * t},${base[1] * t},${base[2] * t})`;
				g.fillRect(x + 2, row * rh + 2, sw - 4, rh - 4);
				for (let k = 0; k < 10; k++) {
					g.fillStyle = `rgba(0,0,0,${0.03 + r() * 0.05})`;
					g.beginPath();
					g.arc(x + r() * sw, row * rh + r() * rh, 2 + r() * 8, 0, TAU);
					g.fill();
				}
				x += sw;
			}
		}
	});

/**
 * The green leather blotter under the house: one texture for the whole slab (not tiled): a fine
 * grain, a double gilt fillet tooled round the edge with a Greek-key run between, and dark corners.
 */
export const blotter = (seed: number): Texture =>
	paint(1024, 1024, (g, w, h) => {
		const r = rng(seed);
		g.fillStyle = '#1f4a34';
		g.fillRect(0, 0, w, h);
		for (let i = 0; i < 2400; i++) {
			g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.08)' : 'rgba(160,220,180,0.05)';
			g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 2);
		}
		// a soft darker rim, as leather wears
		const v = g.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, w * 0.72);
		v.addColorStop(0, 'rgba(0,0,0,0)');
		v.addColorStop(1, 'rgba(0,0,0,0.35)');
		g.fillStyle = v;
		g.fillRect(0, 0, w, h);
		g.strokeStyle = '#d6b25a';
		for (const [m, lw] of [
			[26, 3],
			[36, 1.5],
			[70, 1.5],
			[78, 3]
		]) {
			g.lineWidth = lw;
			g.strokeRect(m, m, w - 2 * m, h - 2 * m);
		}
		// a Greek key between the fillets
		g.lineWidth = 2;
		const key = (x: number, y: number, horizontal: boolean): void => {
			const p: [number, number][] = [
				[0, 0],
				[0, 22],
				[18, 22],
				[18, 6],
				[8, 6],
				[8, 14]
			];
			g.beginPath();
			for (const [a, b] of p) g.lineTo(horizontal ? x + a : x + b, horizontal ? y + b : y + a);
			g.stroke();
		};
		for (let x = 90; x < w - 110; x += 26) {
			key(x, 42, true);
			key(x, h - 64, true);
		}
		for (let y = 90; y < h - 110; y += 26) {
			key(42, y, false);
			key(w - 64, y, false);
		}
	});

/**
 * The royal arms over the judge's bench: a quartered shield (lions, the harp) under a crown, a lion
 * and a unicorn either side, the motto on a ribbon below. Painted flat on carved-wood colours.
 */
export const royalArms = (): Texture =>
	paint(256, 200, (g, w) => {
		g.clearRect(0, 0, w, 200);
		const gold = '#e0b450';
		const cx = w / 2;
		// supporters: two rearing beasts in silhouette
		for (const s of [-1, 1]) {
			g.fillStyle = s < 0 ? gold : '#f2ead8';
			g.beginPath();
			g.ellipse(cx + s * 78, 110, 22, 46, s * -0.3, 0, TAU);
			g.fill();
			g.beginPath();
			g.arc(cx + s * 70, 62, 14, 0, TAU);
			g.fill();
			if (s > 0) {
				g.strokeStyle = gold;
				g.lineWidth = 3;
				g.beginPath();
				g.moveTo(cx + 66, 50);
				g.lineTo(cx + 54, 28);
				g.stroke();
			}
		}
		// the shield, quartered
		g.save();
		g.beginPath();
		g.moveTo(cx - 44, 50);
		g.lineTo(cx + 44, 50);
		g.lineTo(cx + 44, 110);
		g.quadraticCurveTo(cx + 40, 150, cx, 168);
		g.quadraticCurveTo(cx - 40, 150, cx - 44, 110);
		g.closePath();
		g.clip();
		g.fillStyle = '#b8282a';
		g.fillRect(cx - 44, 50, 88, 120);
		g.fillStyle = '#e8c250';
		g.fillRect(cx, 50, 44, 58);
		g.fillStyle = '#2a4a9a';
		g.fillRect(cx - 44, 108, 44, 62);
		g.fillStyle = gold;
		for (const [x, y] of [
			[cx - 22, 70],
			[cx - 22, 86],
			[cx + 22, 132]
		]) {
			g.beginPath();
			g.ellipse(x, y, 12, 5, 0, 0, TAU);
			g.fill();
		}
		g.fillStyle = '#b8282a';
		g.beginPath();
		g.ellipse(cx + 22, 80, 10, 12, 0, 0, TAU);
		g.fill();
		g.restore();
		g.strokeStyle = gold;
		g.lineWidth = 4;
		g.beginPath();
		g.moveTo(cx - 44, 50);
		g.lineTo(cx + 44, 50);
		g.lineTo(cx + 44, 110);
		g.quadraticCurveTo(cx + 40, 150, cx, 168);
		g.quadraticCurveTo(cx - 40, 150, cx - 44, 110);
		g.closePath();
		g.stroke();
		// the crown
		g.fillStyle = gold;
		g.fillRect(cx - 22, 34, 44, 10);
		for (const k of [-2, -1, 0, 1, 2]) {
			g.beginPath();
			g.arc(cx + k * 10, 30, 4, 0, TAU);
			g.fill();
		}
		g.fillStyle = '#b8282a';
		g.fillRect(cx - 18, 36, 36, 4);
		// the motto
		g.fillStyle = '#f2ead8';
		g.fillRect(cx - 70, 172, 140, 18);
		g.fillStyle = '#3a2010';
		g.font = 'bold 12px Georgia, serif';
		g.textAlign = 'center';
		g.fillText('DIEU ET MON DROIT', cx, 186);
	});

/** A page of a brief: copperplate lines in iron-gall ink on cream laid paper, a docket fold. */
export const briefPage = (seed: number): Texture =>
	paint(128, 160, (g, w, h) => {
		const r = rng(seed);
		g.fillStyle = '#efe6cc';
		g.fillRect(0, 0, w, h);
		g.strokeStyle = 'rgba(40,30,20,0.75)';
		g.lineWidth = 1.2;
		for (let y = 20; y < h - 14; y += 9) {
			let x = 12 + (y === 20 ? 20 : 0);
			g.beginPath();
			g.moveTo(x, y);
			while (x < w - 14 - r() * 18) {
				x += 2 + r() * 3;
				g.lineTo(x, y - r() * 3);
			}
			g.stroke();
		}
		g.fillStyle = 'rgba(140,30,30,0.85)';
		g.fillRect(8, 6, 50, 3);
	});
