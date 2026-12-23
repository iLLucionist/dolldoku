/**
 * SPIKE-008 (throwaway): the haunted house's canvas textures, all seeded (`rng`), all tiling where
 * they repeat: peeling and stained wallpapers (a séance-room damask, a nursery stripe, a mildewed
 * dining-hall flock, a faded bedchamber trellis), cracked checker tiles, a dust sheet, a cobweb, a
 * spirit board, a pale portrait with dark eyes, a moonlit window with dead branches, lichened stone,
 * bark, the overgrown ground the house stands on, the dark scratched table, a tufted coffin silk, and
 * the walk mode's cracked, cobwebbed ceilings. Every colour is a cosy-creepy one: soot, bone, moss,
 * old plum, moonlight blue and a sickly green accent; nothing gory.
 */
import type { Texture } from 'three';
import { paint, rng } from './textures.ts';

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

/** The palette every haunted surface draws from. */
export const HAUNT = {
	soot: '#15110f',
	ink: '#211a22',
	plum: '#3a2234',
	oxblood: '#4a1a1e',
	bone: '#e6dcc4',
	ash: '#9a9488',
	moss: '#4a5a3a',
	mould: '#5f6e4a',
	moon: '#b9cbe6',
	ghost: '#bfffe0',
	candle: '#ffb860',
	rust: '#7a4a2a',
	iron: '#2a2a2c'
};

/** Draws `f` at (x, y) and at its copies one tile over, so a shape crossing an edge still tiles. */
const wrap = (
	w: number,
	h: number,
	x: number,
	y: number,
	f: (x: number, y: number) => void
): void => {
	for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) f(x + dx, y + dy);
};

/** An irregular blob path round (x, y), radius `r`, seeded by `r()`. */
const blobPath = (g: Ctx, x: number, y: number, r: number, rand: () => number, n = 14): void => {
	const k = [rand(), rand(), rand()];
	g.beginPath();
	for (let i = 0; i <= n; i++) {
		const a = (i / n) * TAU;
		const w = 1 + 0.3 * Math.sin(a * 2 + k[0] * 6) + 0.2 * Math.sin(a * 3 + k[1] * 6);
		g.lineTo(x + Math.cos(a) * r * w, y + Math.sin(a) * r * w * (0.8 + k[2] * 0.5));
	}
	g.closePath();
};

/**
 * Age over a painted paper: water stains (brown tide marks), grime streaks running down, and
 * patches where the paper has peeled off to the plaster, with a curled, darker edge.
 */
const age = (g: Ctx, w: number, h: number, seed: number, plaster: string, peel = 3): void => {
	const r = rng(seed);
	// streaks running down from the top
	for (let i = 0; i < 14; i++) {
		const x = r() * w;
		const len = h * (0.2 + r() * 0.6);
		const grad = g.createLinearGradient(0, 0, 0, len);
		grad.addColorStop(0, `rgba(40,30,20,${0.08 + r() * 0.12})`);
		grad.addColorStop(1, 'rgba(40,30,20,0)');
		g.fillStyle = grad;
		wrap(w, h, x, 0, (xx) => g.fillRect(xx, 0, 2 + r() * 5, len));
	}
	// tide-mark stains
	for (let i = 0; i < 4; i++) {
		const x = r() * w;
		const y = r() * h;
		const rad = w * (0.08 + r() * 0.12);
		wrap(w, h, x, y, (xx, yy) => {
			const grad = g.createRadialGradient(xx, yy, rad * 0.2, xx, yy, rad);
			grad.addColorStop(0, 'rgba(90,70,40,0.08)');
			grad.addColorStop(0.85, 'rgba(90,70,40,0.18)');
			grad.addColorStop(1, 'rgba(90,70,40,0)');
			g.fillStyle = grad;
			g.fillRect(xx - rad, yy - rad, rad * 2, rad * 2);
		});
	}
	// peeled patches: plaster showing, a dark shadow under the curled edge
	for (let i = 0; i < peel; i++) {
		const x = r() * w;
		const y = r() * h;
		const rad = w * (0.04 + r() * 0.05);
		const s = r() * 1000;
		wrap(w, h, x, y, (xx, yy) => {
			const pr = rng(s);
			g.fillStyle = 'rgba(20,14,10,0.25)';
			blobPath(g, xx + 2, yy + 3, rad * 1.08, pr);
			g.fill();
			const pr2 = rng(s);
			g.fillStyle = plaster;
			blobPath(g, xx, yy, rad, pr2);
			g.fill();
			// a few cracks in the plaster
			g.strokeStyle = 'rgba(60,50,40,0.5)';
			g.lineWidth = 1;
			g.beginPath();
			g.moveTo(xx - rad * 0.5, yy);
			g.lineTo(xx, yy + rad * 0.2);
			g.lineTo(xx + rad * 0.4, yy - rad * 0.3);
			g.stroke();
		});
	}
};

/** An ogee damask motif (a pointed oval with a fleur inside) at (x, y), size `s`. */
const ogee = (g: Ctx, x: number, y: number, s: number): void => {
	g.beginPath();
	g.moveTo(x, y - s);
	g.bezierCurveTo(x + s * 0.7, y - s * 0.4, x + s * 0.7, y + s * 0.4, x, y + s);
	g.bezierCurveTo(x - s * 0.7, y + s * 0.4, x - s * 0.7, y - s * 0.4, x, y - s);
	g.fill();
};

/** The séance room: a faded plum damask on soot, stained and peeling to grey plaster. */
export const seanceDamask = (): Texture =>
	paint(256, 256, (g, w, h) => {
		g.fillStyle = '#2a1826';
		g.fillRect(0, 0, w, h);
		g.fillStyle = '#4a2a40';
		for (const [x, y] of [
			[0, 0],
			[w, 0],
			[0, h],
			[w, h],
			[w / 2, h / 2]
		]) {
			ogee(g, x, y, 54);
			g.fillStyle = '#2a1826';
			ogee(g, x, y, 36);
			g.fillStyle = '#6a4258';
			ogee(g, x, y, 14);
			g.fillStyle = '#4a2a40';
		}
		g.fillStyle = 'rgba(160,140,90,0.35)';
		for (const [x, y] of [
			[w / 2, 0],
			[0, h / 2],
			[w, h / 2],
			[w / 2, h]
		]) {
			g.beginPath();
			g.arc(x, y, 5, 0, TAU);
			g.fill();
		}
		age(g, w, h, 801, '#5e5850', 1);
	});

/** The nursery: dusty pink and dove-grey stripes with little faded stars, water-stained. */
export const nurseryStripe = (): Texture =>
	paint(256, 256, (g, w, h) => {
		g.fillStyle = '#c9b4b0';
		g.fillRect(0, 0, w, h);
		g.fillStyle = '#a9a2a6';
		for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 26, h);
		g.fillStyle = 'rgba(240,230,210,0.5)';
		for (let x = 45; x < w; x += 64)
			for (let y = 16; y < h; y += 64) {
				g.beginPath();
				for (let i = 0; i < 10; i++) {
					const a = (i / 10) * TAU - Math.PI / 2;
					const rr = i % 2 ? 3 : 7;
					g.lineTo(x + Math.cos(a) * rr, y + 32 * ((x / 64) % 2) + Math.sin(a) * rr);
				}
				g.fill();
			}
		age(g, w, h, 802, '#d8d0c4', 1);
	});

/** The dining hall: a bottle-green flock gone grey with mildew blooms. */
export const diningFlock = (): Texture =>
	paint(256, 256, (g, w, h) => {
		g.fillStyle = '#1f2a22';
		g.fillRect(0, 0, w, h);
		g.fillStyle = '#2f4032';
		for (const [x, y] of [
			[w / 4, h / 4],
			[(3 * w) / 4, (3 * h) / 4]
		]) {
			for (let i = 0; i < 6; i++) {
				const a = (i / 6) * TAU;
				g.beginPath();
				g.ellipse(x + Math.cos(a) * 18, y + Math.sin(a) * 18, 14, 6, a, 0, TAU);
				g.fill();
			}
			g.beginPath();
			g.arc(x, y, 8, 0, TAU);
			g.fill();
		}
		// mildew: pale grey-green blooms
		const r = rng(803);
		for (let i = 0; i < 40; i++) {
			const x = r() * w;
			const y = r() * h;
			const rad = 3 + r() * 14;
			wrap(w, h, x, y, (xx, yy) => {
				const grad = g.createRadialGradient(xx, yy, 0, xx, yy, rad);
				grad.addColorStop(0, 'rgba(150,170,130,0.35)');
				grad.addColorStop(1, 'rgba(150,170,130,0)');
				g.fillStyle = grad;
				g.fillRect(xx - rad, yy - rad, rad * 2, rad * 2);
			});
		}
		age(g, w, h, 804, '#5a5a50', 1);
	});

/** The bedchamber: a faded ivory trellis with dead roses, the paper hanging in strips. */
export const chamberTrellis = (): Texture =>
	paint(256, 256, (g, w, h) => {
		g.fillStyle = '#cfc6b0';
		g.fillRect(0, 0, w, h);
		g.strokeStyle = 'rgba(110,120,96,0.55)';
		g.lineWidth = 3;
		for (let i = -2; i < 6; i++) {
			g.beginPath();
			g.moveTo(i * 64, 0);
			g.lineTo(i * 64 + h, h);
			g.moveTo(i * 64 + h, 0);
			g.lineTo(i * 64, h);
			g.stroke();
		}
		g.fillStyle = 'rgba(122,58,66,0.55)';
		for (let x = 0; x <= w; x += 64)
			for (let y = 0; y <= h; y += 64) {
				g.beginPath();
				g.arc(x + 32, y + 32, 7, 0, TAU);
				g.fill();
			}
		age(g, w, h, 805, '#e2dccc', 2);
	});

/** Cracked black-and-bone checker tiles (the dining hall floor), dirty grout. */
export const crackedChecker = (): Texture =>
	paint(256, 256, (g, w, h) => {
		const n = 8;
		const s = w / n;
		for (let i = 0; i < n; i++)
			for (let j = 0; j < n; j++) {
				g.fillStyle = (i + j) % 2 ? '#1c1a1a' : '#a69e8c';
				g.fillRect(i * s, j * s, s, s);
			}
		g.strokeStyle = 'rgba(30,24,18,0.8)';
		g.lineWidth = 1.5;
		for (let i = 0; i <= n; i++) {
			g.beginPath();
			g.moveTo(i * s, 0);
			g.lineTo(i * s, h);
			g.moveTo(0, i * s);
			g.lineTo(w, i * s);
			g.stroke();
		}
		const r = rng(806);
		g.strokeStyle = 'rgba(10,8,6,0.7)';
		for (let k = 0; k < 9; k++) {
			let x = r() * w;
			let y = r() * h;
			g.beginPath();
			g.moveTo(x, y);
			for (let q = 0; q < 5; q++) {
				x += (r() - 0.5) * 30;
				y += (r() - 0.5) * 30;
				g.lineTo(x, y);
			}
			g.stroke();
		}
		age(g, w, h, 807, '#4a4238', 0);
	});

/** A dust sheet: off-white linen, grey in the folds, a few stains. */
export const dustSheet = (): Texture =>
	paint(128, 128, (g, w, h) => {
		g.fillStyle = '#e4dccb';
		g.fillRect(0, 0, w, h);
		const r = rng(808);
		for (let i = 0; i < 10; i++) {
			g.fillStyle = `rgba(120,110,95,${0.05 + r() * 0.08})`;
			wrap(w, h, r() * w, 0, (x) => g.fillRect(x, 0, 3 + r() * 8, h));
		}
		for (let i = 0; i < 3; i++) {
			g.fillStyle = 'rgba(140,120,80,0.15)';
			const x = r() * w;
			const y = r() * h;
			wrap(w, h, x, y, (xx, yy) => {
				g.beginPath();
				g.ellipse(xx, yy, 10, 7, 0, 0, TAU);
				g.fill();
			});
		}
	});

/** A cobweb on transparent ground: radial threads and a sagging spiral, in a quarter (a corner web). */
export const cobweb = (): Texture =>
	paint(256, 256, (g, w, h) => {
		g.clearRect(0, 0, w, h);
		g.strokeStyle = 'rgba(235,235,230,0.8)';
		g.lineWidth = 1.2;
		const spokes = 9;
		const R = w * 0.98;
		for (let i = 0; i <= spokes; i++) {
			const a = (i / spokes) * (Math.PI / 2);
			g.beginPath();
			g.moveTo(0, 0);
			g.lineTo(Math.cos(a) * R, Math.sin(a) * R);
			g.stroke();
		}
		g.lineWidth = 0.9;
		for (let rr = 18; rr < R; rr += 16 + rr * 0.08) {
			g.beginPath();
			for (let i = 0; i <= spokes; i++) {
				const a = (i / spokes) * (Math.PI / 2);
				const sag = i > 0 ? 0.93 : 1;
				const am = ((i - 0.5) / spokes) * (Math.PI / 2);
				if (i === 0) g.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
				else
					g.quadraticCurveTo(
						Math.cos(am) * rr * sag,
						Math.sin(am) * rr * sag,
						Math.cos(a) * rr,
						Math.sin(a) * rr
					);
			}
			g.stroke();
		}
	});

/** The séance table's spirit board: an invented talking board (letters in two arcs, numbers, YES, NO, FAREWELL, a sun and a moon). */
export const spiritBoard = (): Texture =>
	paint(256, 180, (g, w, h) => {
		g.fillStyle = '#c8a46a';
		g.fillRect(0, 0, w, h);
		g.strokeStyle = '#3a2410';
		g.lineWidth = 3;
		g.strokeRect(6, 6, w - 12, h - 12);
		g.fillStyle = '#2a1808';
		g.textAlign = 'center';
		g.textBaseline = 'middle';
		g.font = 'bold 15px serif';
		const arc = (letters: string, rad: number, cy: number): void =>
			[...letters].forEach((c, i) => {
				const a = Math.PI + 0.35 + (i / (letters.length - 1)) * (Math.PI - 0.7);
				g.save();
				g.translate(w / 2 + Math.cos(a) * rad, cy + Math.sin(a) * rad * 0.6);
				g.rotate(a + Math.PI / 2);
				g.fillText(c, 0, 0);
				g.restore();
			});
		arc('ABCDEFGHIJKLM', 100, 112);
		arc('NOPQRSTUVWXYZ', 74, 128);
		g.font = 'bold 13px serif';
		g.fillText('1 2 3 4 5 6 7 8 9 0', w / 2, 140);
		g.font = 'bold 16px serif';
		g.fillText('YES', 34, 26);
		g.fillText('NO', w - 30, 26);
		g.fillText('FAREWELL', w / 2, 162);
		// a sun and a crescent moon
		g.beginPath();
		g.arc(66, 28, 8, 0, TAU);
		g.fill();
		g.beginPath();
		g.arc(w - 66, 28, 9, 0, TAU);
		g.fill();
		g.fillStyle = '#c8a46a';
		g.beginPath();
		g.arc(w - 62, 25, 8, 0, TAU);
		g.fill();
	});

/** A portrait of a pale lady with dark, hollow eyes on a sooty ground (the eyes are what you notice). */
export const palePortrait = (seed = 11): Texture =>
	paint(128, 160, (g, w, h) => {
		const r = rng(seed);
		const grad = g.createRadialGradient(w / 2, h * 0.4, 10, w / 2, h * 0.5, h * 0.7);
		grad.addColorStop(0, '#3a3438');
		grad.addColorStop(1, '#0e0c0e');
		g.fillStyle = grad;
		g.fillRect(0, 0, w, h);
		// shoulders in black, a high collar
		g.fillStyle = '#121014';
		g.beginPath();
		g.ellipse(w / 2, h * 0.98, w * 0.42, h * 0.3, 0, 0, TAU);
		g.fill();
		g.fillStyle = '#d8d2c8';
		g.fillRect(w / 2 - 9, h * 0.62, 18, 10);
		// hair and face
		g.fillStyle = '#1a1414';
		g.beginPath();
		g.ellipse(w / 2, h * 0.38, 30, 38, 0, 0, TAU);
		g.fill();
		g.fillStyle = '#d9d4cc';
		g.beginPath();
		g.ellipse(w / 2, h * 0.42, 20, 27, 0, 0, TAU);
		g.fill();
		// the eyes: dark hollows with a faint green glint
		for (const s of [-1, 1]) {
			g.fillStyle = '#1a1416';
			g.beginPath();
			g.ellipse(w / 2 + s * 8, h * 0.39, 5, 4, 0, 0, TAU);
			g.fill();
			g.fillStyle = 'rgba(160,255,200,0.8)';
			g.fillRect(w / 2 + s * 8 - 1, h * 0.39 - 1, 2, 2);
		}
		g.strokeStyle = '#6a3a3a';
		g.lineWidth = 1.5;
		g.beginPath();
		g.moveTo(w / 2 - 5, h * 0.5);
		g.lineTo(w / 2 + 5, h * 0.5);
		g.stroke();
		// craquelure
		g.strokeStyle = 'rgba(0,0,0,0.25)';
		g.lineWidth = 0.6;
		for (let i = 0; i < 30; i++) {
			const x = r() * w;
			const y = r() * h;
			g.beginPath();
			g.moveTo(x, y);
			g.lineTo(x + (r() - 0.5) * 20, y + (r() - 0.5) * 20);
			g.stroke();
		}
	});

/** A night sky through a window: deep blue, a full moon, a dead branch across it (emissive map). */
export const moonWindow = (seed = 21): Texture =>
	paint(128, 160, (g, w, h) => {
		const grad = g.createLinearGradient(0, 0, 0, h);
		grad.addColorStop(0, '#1a2a4a');
		grad.addColorStop(1, '#3a5070');
		g.fillStyle = grad;
		g.fillRect(0, 0, w, h);
		const r = rng(seed);
		const mx = w * (0.3 + r() * 0.4);
		const my = h * 0.28;
		const halo = g.createRadialGradient(mx, my, 6, mx, my, 50);
		halo.addColorStop(0, 'rgba(220,230,255,0.6)');
		halo.addColorStop(1, 'rgba(220,230,255,0)');
		g.fillStyle = halo;
		g.fillRect(0, 0, w, h);
		g.fillStyle = '#eef2ff';
		g.beginPath();
		g.arc(mx, my, 13, 0, TAU);
		g.fill();
		// a dead branch from one side
		g.strokeStyle = '#0a0c12';
		const branch = (x: number, y: number, a: number, len: number, lw: number, d: number): void => {
			const x2 = x + Math.cos(a) * len;
			const y2 = y + Math.sin(a) * len;
			g.lineWidth = lw;
			g.beginPath();
			g.moveTo(x, y);
			g.lineTo(x2, y2);
			g.stroke();
			if (d > 0) {
				branch(x2, y2, a - 0.5 + r() * 0.3, len * 0.7, lw * 0.65, d - 1);
				branch(x2, y2, a + 0.4 + r() * 0.3, len * 0.6, lw * 0.6, d - 1);
			}
		};
		branch(r() < 0.5 ? 0 : w, h * 0.55, r() < 0.5 ? -0.4 : Math.PI + 0.4, 40, 6, 4);
		// a band of fog low down
		const fog = g.createLinearGradient(0, h * 0.7, 0, h);
		fog.addColorStop(0, 'rgba(160,180,200,0)');
		fog.addColorStop(1, 'rgba(160,180,200,0.5)');
		g.fillStyle = fog;
		g.fillRect(0, 0, w, h);
	});

/** Grey stone with lichen spots and a little moss at the foot (headstones, plinths). */
export const lichenStone = (base = '#8a8a84'): Texture =>
	paint(128, 128, (g, w, h) => {
		g.fillStyle = base;
		g.fillRect(0, 0, w, h);
		const r = rng(809);
		for (let i = 0; i < 300; i++) {
			const v = r() < 0.5 ? 0 : 255;
			g.fillStyle = `rgba(${v},${v},${v},${0.03 + r() * 0.05})`;
			g.fillRect(r() * w, r() * h, 2 + r() * 4, 2 + r() * 4);
		}
		for (let i = 0; i < 18; i++) {
			g.fillStyle = r() < 0.5 ? 'rgba(170,170,110,0.45)' : 'rgba(90,110,70,0.5)';
			const x = r() * w;
			const y = r() * h;
			wrap(w, h, x, y, (xx, yy) => {
				g.beginPath();
				g.arc(xx, yy, 2 + r() * 5, 0, TAU);
				g.fill();
			});
		}
	});

/** Dark furrowed bark for the dead trees. */
export const deadBark = (): Texture =>
	paint(64, 128, (g, w, h) => {
		g.fillStyle = '#2a2420';
		g.fillRect(0, 0, w, h);
		const r = rng(810);
		for (let i = 0; i < 26; i++) {
			g.fillStyle = r() < 0.5 ? 'rgba(10,8,6,0.6)' : 'rgba(90,80,70,0.3)';
			g.fillRect(r() * w, 0, 1 + r() * 3, h);
		}
	});

/** The ground the house stands on: dark soil, patches of moss and grass, dead leaves (the base slab). */
export const graveGround = (): Texture =>
	paint(512, 512, (g, w, h) => {
		g.fillStyle = '#2c2a22';
		g.fillRect(0, 0, w, h);
		const r = rng(811);
		for (let i = 0; i < 60; i++) {
			const x = r() * w;
			const y = r() * h;
			const rad = 14 + r() * 50;
			wrap(w, h, x, y, (xx, yy) => {
				const grad = g.createRadialGradient(xx, yy, 0, xx, yy, rad);
				grad.addColorStop(0, r() < 0.5 ? 'rgba(70,86,52,0.7)' : 'rgba(50,62,40,0.6)');
				grad.addColorStop(1, 'rgba(50,62,40,0)');
				g.fillStyle = grad;
				g.fillRect(xx - rad, yy - rad, rad * 2, rad * 2);
			});
		}
		for (let i = 0; i < 900; i++) {
			g.strokeStyle = `rgba(${90 + r() * 40},${110 + r() * 40},${60 + r() * 20},0.5)`;
			g.lineWidth = 1;
			const x = r() * w;
			const y = r() * h;
			g.beginPath();
			g.moveTo(x, y);
			g.lineTo(x + (r() - 0.5) * 3, y - 3 - r() * 4);
			g.stroke();
		}
		const leaf = ['#7a4a22', '#9a6a2a', '#5a3018', '#8a5a2a'];
		for (let i = 0; i < 160; i++) {
			g.fillStyle = leaf[Math.floor(r() * leaf.length)];
			const x = r() * w;
			const y = r() * h;
			const a = r() * TAU;
			g.beginPath();
			g.ellipse(x, y, 4 + r() * 3, 2 + r() * 1.5, a, 0, TAU);
			g.fill();
		}
	});

/** The table under the model: dark old oak, deep scratches, a few candle-wax drips. */
export const scratchedOak = (): Texture =>
	paint(512, 512, (g, w, h) => {
		g.fillStyle = '#241811';
		g.fillRect(0, 0, w, h);
		const r = rng(812);
		for (let i = 0; i < 160; i++) {
			g.fillStyle = `rgba(${r() < 0.5 ? '10,6,4' : '70,48,30'},${0.15 + r() * 0.2})`;
			g.fillRect(0, r() * h, w, 1 + r() * 3);
		}
		g.strokeStyle = 'rgba(150,120,90,0.25)';
		for (let i = 0; i < 40; i++) {
			const x = r() * w;
			const y = r() * h;
			const a = r() * TAU;
			const len = 10 + r() * 60;
			g.lineWidth = 0.6 + r();
			g.beginPath();
			g.moveTo(x, y);
			g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
			g.stroke();
		}
		for (let i = 0; i < 8; i++) {
			g.fillStyle = 'rgba(230,220,190,0.55)';
			g.beginPath();
			g.arc(r() * w, r() * h, 2 + r() * 4, 0, TAU);
			g.fill();
		}
	});

/** Tufted purple coffin silk with button dimples (the shelf's lining). */
export const coffinSilk = (): Texture =>
	paint(128, 128, (g, w, h) => {
		g.fillStyle = '#4a2a4e';
		g.fillRect(0, 0, w, h);
		for (let i = 0; i < 2; i++)
			for (let j = 0; j < 2; j++) {
				const x = (i + 0.5) * (w / 2) + (j % 2 ? w / 4 : 0);
				const y = (j + 0.5) * (h / 2);
				wrap(w, h, x, y, (xx, yy) => {
					const grad = g.createRadialGradient(xx, yy, 1, xx, yy, 30);
					grad.addColorStop(0, 'rgba(10,0,14,0.7)');
					grad.addColorStop(0.3, 'rgba(120,80,130,0.25)');
					grad.addColorStop(1, 'rgba(120,80,130,0)');
					g.fillStyle = grad;
					g.fillRect(xx - 30, yy - 30, 60, 60);
				});
			}
	});

/** A cracked, water-stained plaster ceiling with a cobweb in two corners (walk mode). */
export const crackedCeiling = (
	base: string,
	stain: string,
	aspect: number,
	seed: number
): Texture =>
	paint(256, Math.round(256 * aspect), (g, w, h) => {
		g.fillStyle = base;
		g.fillRect(0, 0, w, h);
		const r = rng(seed);
		for (let i = 0; i < 3; i++) {
			const x = r() * w;
			const y = r() * h;
			const rad = 30 + r() * 50;
			const grad = g.createRadialGradient(x, y, rad * 0.3, x, y, rad);
			grad.addColorStop(0, `${stain}22`);
			grad.addColorStop(0.85, `${stain}66`);
			grad.addColorStop(1, `${stain}00`);
			g.fillStyle = grad;
			g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
		}
		g.strokeStyle = 'rgba(20,16,12,0.55)';
		for (let k = 0; k < 6; k++) {
			let x = r() * w;
			let y = r() * h;
			g.lineWidth = 0.8 + r();
			g.beginPath();
			g.moveTo(x, y);
			for (let q = 0; q < 7; q++) {
				x += (r() - 0.5) * 40;
				y += (r() - 0.5) * 40;
				g.lineTo(x, y);
			}
			g.stroke();
		}
		g.strokeStyle = 'rgba(230,230,225,0.45)';
		g.lineWidth = 0.8;
		for (const [cx, cy, a0] of [
			[0, 0, 0],
			[w, h, Math.PI]
		]) {
			for (let i = 0; i <= 6; i++) {
				const a = a0 + (i / 6) * (Math.PI / 2);
				g.beginPath();
				g.moveTo(cx, cy);
				g.lineTo(cx + Math.cos(a) * 60, cy + Math.sin(a) * 60);
				g.stroke();
			}
			for (let rr = 12; rr < 60; rr += 12) {
				g.beginPath();
				g.arc(cx, cy, rr, a0, a0 + Math.PI / 2);
				g.stroke();
			}
		}
	});

/**
 * The walk mode's ceiling for room `i` (séance room, nursery, bedchamber, dining hall): cracked,
 * stained plaster with cobwebs, a sooty cornice, a tarnished pendant in the two dark rooms. Shaped
 * like `walk-ceiling.ts`'s `Look`.
 */
export const hauntedCeiling = (i: number, aspect: number) => {
	const pendant = { metal: '#6a6458', shade: 'globe' as const, glass: '#ffd8a0' };
	return [
		{
			map: crackedCeiling('#4a3e3c', '#1a1210', aspect, 901),
			tile: 0,
			cornice: '#1a1210',
			pendant
		},
		{ map: crackedCeiling('#cfc6bc', '#7a6a50', aspect, 902), tile: 0, cornice: '#d6cfc4' },
		{ map: crackedCeiling('#c8c0b0', '#7a6a50', aspect, 903), tile: 0, cornice: '#cfc6b0' },
		{ map: crackedCeiling('#3a3a32', '#141410', aspect, 904), tile: 0, cornice: '#141210', pendant }
	][i];
};
