/**
 * SPIKE-002 round 5 (throwaway): the 1980s mainframe office's canvas textures and its own
 * materials: low-pile carpet tiles, a hessian wall covering, fabric partition panels, a raised
 * computer-room floor, wood-grain laminate and veneer panelling, fan-fold green-bar paper, punched
 * cards, CRT screens in green and amber, an indicator-lamp field, tape-drive faces, a motivational
 * poster with an invented slogan, a painted lakeside mural, a cork notice board, a vending window
 * and a precast concrete facade. All seeded (no `Math.random`); every name and slogan is invented.
 *
 * Ambient: a surface the ambient layer animates (a CRT page, a tape reel) is a tagged copy of its
 * own (`tag`), named `retro:<what>`; fluorescent panels dim at night through `panelsFor`. The
 * merges keep it apart and copy the tag onto the mesh that draws it.
 */
import {
	DoubleSide,
	FrontSide,
	type Material,
	MeshPhysicalMaterial,
	MeshStandardMaterial,
	type Texture
} from 'three';
import { type AmbientParams, tagged } from './ambient.ts';
import { paint, rng } from './textures.ts';

const TAU = Math.PI * 2;

const textures = new Map<string, Texture>();
const materials = new Map<string, Material>();

/** Memoizes a texture for one build of the house. */
export const once = (key: string, make: () => Texture): Texture =>
	textures.get(key) ?? textures.set(key, make()).get(key)!;

/** Memoizes a material for one build of the house. */
export const memo = (key: string, make: () => Material): Material =>
	materials.get(key) ?? materials.set(key, make()).get(key)!;

/** Forgets this theme's shared textures and materials (call at the start of each house build). */
export const resetRetro = (): void => {
	textures.clear();
	materials.clear();
	panels.clear();
};

/** The palette: beige plastic, oatmeal, teal, rust, mustard, wood-grain browns, CRT green and amber. */
export const RETRO = {
	beige: '#d9cdb0',
	putty: '#c8bc9e',
	oatmeal: '#cbbd9a',
	teal: '#2f6f6c',
	tealLight: '#5f9a92',
	rust: '#a24a2a',
	mustard: '#c99a32',
	brown: '#4a3424',
	walnut: '#6a4428',
	chrome: '#c9ccd0',
	charcoal: '#2b2a29',
	cream: '#efe6cf',
	green: '#58ff7a',
	amber: '#ffae3a',
	blue: '#9cc4ff',
	slate: '#4c5e68'
};

/** A seeded light or dark wash, alpha up to `a`. */
const wash = (r: () => number, a: number): string =>
	r() < 0.5 ? `rgba(255,255,255,${(r() * a).toFixed(3)})` : `rgba(0,0,0,${(r() * a).toFixed(3)})`;

// ---------------------------------------------------------------------------------------------
// Floors and walls
// ---------------------------------------------------------------------------------------------

/** Low-pile carpet tiles: `n` × `n` squares a shade apart, flecked in two accent colours, fine seams. */
export const carpet = (base: string, flecks: string[], n: number, seed: number): Texture =>
	once(`carpet${base}${flecks.join()}${n}${seed}`, () =>
		paint(512, 512, (g, w) => {
			const s = w / n;
			const r = rng(seed);
			for (let i = 0; i < n; i++)
				for (let j = 0; j < n; j++) {
					g.fillStyle = base;
					g.fillRect(i * s, j * s, s, s);
					g.fillStyle = wash(r, 0.07);
					g.fillRect(i * s, j * s, s, s);
				}
			// the loop pile: dense specks, a few in the accent colours
			for (let k = 0; k < 9000; k++) {
				g.fillStyle = r() < 0.08 ? flecks[Math.floor(r() * flecks.length)] : wash(r, 0.22);
				g.fillRect(r() * w, r() * w, 1.6, 1.6);
			}
			g.fillStyle = 'rgba(0,0,0,0.2)';
			for (let i = 0; i <= n; i++) {
				g.fillRect(i * s - 0.5, 0, 1, w);
				g.fillRect(0, i * s - 0.5, w, 1);
			}
		})
	);

/** A hessian or vinyl grasscloth wall covering: fine horizontal slubs over vertical warp. */
export const hessian = (color: string, seed: number): Texture =>
	once(`hessian${color}${seed}`, () =>
		paint(256, 256, (g, w, h) => {
			const r = rng(seed);
			g.fillStyle = color;
			g.fillRect(0, 0, w, h);
			for (let y = 0; y < h; y += 2) {
				g.fillStyle = wash(r, 0.1);
				g.fillRect(0, y, w, 1 + r() * 1.5);
			}
			for (let x = 0; x < w; x += 3) {
				g.fillStyle = wash(r, 0.05);
				g.fillRect(x, 0, 1, h);
			}
			// a faint seam between the widths
			g.fillStyle = 'rgba(0,0,0,0.12)';
			g.fillRect(0, 0, 1, h);
		})
	);

/** Partition fabric: a nubbly woven panel in one colour, a darker welt round its edge. */
export const weave = (color: string, seed: number): Texture =>
	once(`weave${color}${seed}`, () =>
		paint(128, 128, (g, w, h) => {
			const r = rng(seed);
			g.fillStyle = color;
			g.fillRect(0, 0, w, h);
			for (let y = 0; y < h; y += 2)
				for (let x = 0; x < w; x += 2) {
					g.fillStyle = (x + y) % 4 ? wash(r, 0.12) : wash(r, 0.2);
					g.fillRect(x, y, 2, 2);
				}
		})
	);

/** The computer room's raised floor: square grey-blue tiles, every third one perforated, dark gaps. */
export const raisedFloor = (): Texture =>
	once('raised', () =>
		paint(512, 512, (g, w) => {
			const n = 4;
			const s = w / n;
			const r = rng(808);
			g.fillStyle = '#3a4248';
			g.fillRect(0, 0, w, w);
			for (let i = 0; i < n; i++)
				for (let j = 0; j < n; j++) {
					const [x, y] = [i * s + 3, j * s + 3];
					g.fillStyle = '#93a0a8';
					g.fillRect(x, y, s - 6, s - 6);
					g.fillStyle = wash(r, 0.08);
					g.fillRect(x, y, s - 6, s - 6);
					// the speckled vinyl top
					for (let k = 0; k < 160; k++) {
						g.fillStyle = wash(r, 0.2);
						g.fillRect(x + r() * (s - 6), y + r() * (s - 6), 1.5, 1.5);
					}
					if ((i + 2 * j) % 3 === 0) {
						g.fillStyle = 'rgba(30,36,40,0.55)';
						for (let a = 0; a < 9; a++)
							for (let b = 0; b < 9; b++) {
								g.beginPath();
								g.arc(x + 14 + a * ((s - 34) / 8), y + 14 + b * ((s - 34) / 8), 2.2, 0, TAU);
								g.fill();
							}
					}
					// the lifter's two dimples
					g.fillStyle = 'rgba(0,0,0,0.3)';
					g.fillRect(x + s / 2 - 12, y + 4, 8, 3);
					g.fillRect(x + s / 2 + 4, y + 4, 8, 3);
				}
		})
	);

/** Wood-grain veneer panelling: vertical boards with V-grooves, long wavy grain. */
export const veneer = (color: string, dark: string, n: number, seed: number): Texture =>
	once(`veneer${color}${dark}${n}${seed}`, () =>
		paint(256, 256, (g, w, h) => {
			const r = rng(seed);
			const s = w / n;
			for (let i = 0; i < n; i++) {
				const x = i * s;
				g.fillStyle = color;
				g.fillRect(x, 0, s, h);
				g.fillStyle = wash(r, 0.12);
				g.fillRect(x, 0, s, h);
				g.strokeStyle = dark;
				for (let k = 0; k < 9; k++) {
					g.globalAlpha = 0.12 + r() * 0.18;
					g.lineWidth = 0.6 + r() * 1.4;
					const x0 = x + r() * s;
					const amp = 1 + r() * 4;
					const f = 0.01 + r() * 0.03;
					g.beginPath();
					for (let y = 0; y <= h; y += 8) g.lineTo(x0 + Math.sin(y * f + k) * amp, y);
					g.stroke();
				}
				g.globalAlpha = 1;
				g.fillStyle = 'rgba(20,10,4,0.55)';
				g.fillRect(x, 0, 1.5, h);
				g.fillStyle = 'rgba(255,240,220,0.12)';
				g.fillRect(x + 1.5, 0, 1, h);
			}
		})
	);

/** Laminate wood grain (desk tops, the table under the house): fine straight grain, no boards. */
export const laminateGrain = (color: string, dark: string, seed: number): Texture =>
	once(`lamgrain${color}${seed}`, () =>
		paint(256, 256, (g, w, h) => {
			const r = rng(seed);
			g.fillStyle = color;
			g.fillRect(0, 0, w, h);
			g.strokeStyle = dark;
			for (let k = 0; k < 70; k++) {
				g.globalAlpha = 0.06 + r() * 0.14;
				g.lineWidth = 0.5 + r() * 1.5;
				const y0 = r() * h;
				const f = 0.01 + r() * 0.02;
				const amp = r() * 3;
				g.beginPath();
				for (let x = 0; x <= w; x += 8) g.lineTo(x, y0 + Math.sin(x * f + k) * amp);
				g.stroke();
			}
			g.globalAlpha = 1;
		})
	);

/** Break-room wallpaper: a cream ground with a brown-orange-mustard supergraphic stripe band and pinstripes. */
export const supergraphic = (): Texture =>
	once('supergraphic', () =>
		paint(256, 256, (g, w, h) => {
			g.fillStyle = '#e6d6b2';
			g.fillRect(0, 0, w, h);
			const bands: [string, number][] = [
				[RETRO.brown, 0.38],
				[RETRO.rust, 0.48],
				['#d07a2e', 0.58],
				[RETRO.mustard, 0.68]
			];
			for (const [c, y] of bands) {
				g.fillStyle = c;
				g.fillRect(0, y * h, w, h * 0.075);
			}
			g.fillStyle = 'rgba(90,60,30,0.18)';
			for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 1, h * 0.36);
			const r = rng(55);
			for (let k = 0; k < 900; k++) {
				g.fillStyle = wash(r, 0.06);
				g.fillRect(r() * w, r() * h, 2, 2);
			}
		})
	);

/** Precast concrete facade panels: a beige aggregate with vertical ribs and dark joints. */
export const precast = (): Texture =>
	once('precast', () =>
		paint(256, 256, (g, w, h) => {
			const r = rng(919);
			g.fillStyle = '#b8ac92';
			g.fillRect(0, 0, w, h);
			for (let k = 0; k < 3000; k++) {
				g.fillStyle = wash(r, 0.18);
				g.fillRect(r() * w, r() * h, 1.5, 1.5);
			}
			for (let x = 0; x < w; x += 16) {
				g.fillStyle = 'rgba(0,0,0,0.16)';
				g.fillRect(x, 0, 4, h);
				g.fillStyle = 'rgba(255,255,255,0.1)';
				g.fillRect(x + 4, 0, 2, h);
			}
			g.fillStyle = 'rgba(30,24,18,0.55)';
			g.fillRect(0, h - 3, w, 3);
			g.fillRect(0, 0, 2, h);
		})
	);

// ---------------------------------------------------------------------------------------------
// Paper
// ---------------------------------------------------------------------------------------------

/** Fan-fold green-bar paper: pale green bands every other line pair, sprocket holes down both edges, faint print. */
export const greenBar = (): Texture =>
	once('greenbar', () =>
		paint(256, 256, (g, w, h) => {
			const r = rng(1984);
			g.fillStyle = '#f3f1e6';
			g.fillRect(0, 0, w, h);
			g.fillStyle = '#cfe6c6';
			for (let y = 0; y < h; y += 32) g.fillRect(18, y, w - 36, 16);
			g.fillStyle = 'rgba(40,40,40,0.5)';
			for (let y = 3; y < h; y += 8)
				for (let x = 26; x < w - 30; x += 6) if (r() < 0.55) g.fillRect(x, y, 4, 3);
			g.fillStyle = '#9a988c';
			for (let y = 6; y < h; y += 13)
				for (const x of [8, w - 8]) {
					g.beginPath();
					g.arc(x, y, 3, 0, TAU);
					g.fill();
				}
			g.fillStyle = 'rgba(0,0,0,0.15)';
			g.fillRect(16, 0, 1, h);
			g.fillRect(w - 17, 0, 1, h);
		})
	);

/** A punched card: cream stock with printed digit rows and seeded rectangular holes, the corner cut. */
export const punchCard = (seed: number): Texture =>
	once(`card${seed}`, () =>
		paint(256, 112, (g, w, h) => {
			const r = rng(seed);
			g.fillStyle = '#efe4c2';
			g.fillRect(0, 0, w, h);
			g.fillStyle = 'rgba(120,80,40,0.45)';
			g.font = '6px monospace';
			for (let row = 0; row < 10; row++)
				for (let c = 0; c < 40; c++) g.fillText(String(row), 8 + c * 6, 16 + row * 9.4);
			g.fillStyle = '#2a2420';
			for (let c = 0; c < 40; c++)
				for (let row = 0; row < 12; row++) if (r() < 0.09) g.fillRect(7 + c * 6, 4 + row * 9, 3, 6);
			g.fillStyle = '#1a1612';
			g.beginPath();
			g.moveTo(0, 0);
			g.lineTo(14, 0);
			g.lineTo(0, 14);
			g.fill();
		})
	);

// ---------------------------------------------------------------------------------------------
// Screens, lamps, tape
// ---------------------------------------------------------------------------------------------

/** A CRT page: dark glass, phosphor text lines in `ink`, a block cursor, scanlines and a soft vignette. */
export const crtArt = (ink: string, seed: number, message?: string[]): Texture =>
	once(`crt${ink}${seed}${message?.join('|') ?? ''}`, () =>
		paint(128, 96, (g, w, h) => {
			const r = rng(seed);
			g.fillStyle = '#060a06';
			g.fillRect(0, 0, w, h);
			g.fillStyle = ink;
			if (message) {
				g.font = 'bold 11px monospace';
				message.forEach((line, i) => g.fillText(line, 8, 22 + i * 14));
				g.fillRect(8 + message.at(-1)!.length * 6.6, 12 + (message.length - 1) * 14, 6, 11);
			} else {
				for (let y = 8; y < h - 10; y += 7) {
					let x = 6;
					while (x < w - 14 && r() < 0.92) {
						const word = 3 + r() * 16;
						g.globalAlpha = 0.65 + r() * 0.35;
						g.fillRect(x, y, word, 4);
						x += word + 4;
					}
				}
				g.globalAlpha = 1;
				g.fillRect(8, h - 12, 5, 6);
			}
			g.fillStyle = 'rgba(0,0,0,0.35)';
			for (let y = 0; y < h; y += 2) g.fillRect(0, y, w, 1);
			const v = g.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, w * 0.7);
			v.addColorStop(0, 'rgba(0,0,0,0)');
			v.addColorStop(1, 'rgba(0,0,0,0.6)');
			g.fillStyle = v;
			g.fillRect(0, 0, w, h);
		})
	);

/** An indicator-lamp field: rows of small round lamps in red, amber, green and white, about a third lit. */
export const lampField = (cols: number, rows: number, seed: number): Texture =>
	once(`lamps${cols}${rows}${seed}`, () =>
		paint(cols * 16, rows * 16, (g, w, h) => {
			const r = rng(seed);
			g.fillStyle = '#0c0d0e';
			g.fillRect(0, 0, w, h);
			const hues = ['#ff3a2a', '#ffb02a', '#5aff6a', '#f4f0e0'];
			for (let i = 0; i < cols; i++)
				for (let j = 0; j < rows; j++) {
					const on = r() < 0.3;
					const c = hues[(j + (r() < 0.2 ? 1 : 0)) % hues.length];
					g.fillStyle = c;
					g.globalAlpha = on ? 1 : 0.22;
					g.beginPath();
					g.arc(i * 16 + 8, j * 16 + 8, 4.5, 0, TAU);
					g.fill();
				}
		})
	);

/** A tape reel's face: a translucent smoky flange over a dark-brown tape pack, three spokes. */
export const reelArt = (): Texture =>
	once('reel', () =>
		paint(128, 128, (g, w) => {
			const c = w / 2;
			g.fillStyle = '#8a9098';
			g.fillRect(0, 0, w, w);
			g.fillStyle = '#3a2618';
			g.beginPath();
			g.arc(c, c, 52, 0, TAU);
			g.fill();
			g.strokeStyle = 'rgba(255,255,255,0.12)';
			for (let k = 20; k < 52; k += 3) {
				g.beginPath();
				g.arc(c, c, k, 0, TAU);
				g.stroke();
			}
			g.fillStyle = '#d0d4d8';
			g.beginPath();
			g.arc(c, c, 18, 0, TAU);
			g.fill();
			g.fillStyle = '#3a3e44';
			for (let k = 0; k < 3; k++) {
				const a = (k / 3) * TAU;
				g.beginPath();
				g.arc(c + Math.cos(a) * 10, c + Math.sin(a) * 10, 4, 0, TAU);
				g.fill();
			}
		})
	);

// ---------------------------------------------------------------------------------------------
// Pictures and boards
// ---------------------------------------------------------------------------------------------

/** A motivational poster: a black mat, a sunset over a lone peak, and an invented word and slogan under it. */
export const posterArt = (word: string, line: string): Texture =>
	once(`poster${word}`, () =>
		paint(192, 256, (g, w, h) => {
			g.fillStyle = '#0a0a0c';
			g.fillRect(0, 0, w, h);
			const sky = g.createLinearGradient(0, 20, 0, 170);
			sky.addColorStop(0, '#2a2a6a');
			sky.addColorStop(0.55, '#d0603a');
			sky.addColorStop(1, '#f4c070');
			g.fillStyle = sky;
			g.fillRect(16, 16, w - 32, 154);
			g.fillStyle = '#1a1420';
			g.beginPath();
			g.moveTo(16, 170);
			g.lineTo(70, 92);
			g.lineTo(96, 118);
			g.lineTo(122, 70);
			g.lineTo(w - 16, 150);
			g.lineTo(w - 16, 170);
			g.fill();
			g.fillStyle = '#f4ece0';
			g.textAlign = 'center';
			g.font = '600 20px serif';
			g.fillText(word, w / 2, 202);
			g.font = 'italic 10px serif';
			g.fillText(line, w / 2, 224);
			g.strokeStyle = '#f4ece0';
			g.lineWidth = 1;
			g.strokeRect(16, 16, w - 32, 154);
		})
	);

/** A painted mural seen through blinds: a calm lake under pale hills and a pastel sky, a few pines. */
export const muralArt = (): Texture =>
	once('mural', () =>
		paint(256, 160, (g, w, h) => {
			const sky = g.createLinearGradient(0, 0, 0, h * 0.6);
			sky.addColorStop(0, '#8fc0d8');
			sky.addColorStop(1, '#f0dcc0');
			g.fillStyle = sky;
			g.fillRect(0, 0, w, h);
			g.fillStyle = '#9aa8b8';
			g.beginPath();
			g.moveTo(0, h * 0.55);
			for (let x = 0; x <= w; x += 16) g.lineTo(x, h * 0.42 + Math.sin(x * 0.03) * 14);
			g.lineTo(w, h * 0.6);
			g.lineTo(0, h * 0.6);
			g.fill();
			g.fillStyle = '#6a9a8a';
			g.fillRect(0, h * 0.58, w, h * 0.42);
			g.fillStyle = 'rgba(255,255,255,0.25)';
			for (let y = h * 0.62; y < h; y += 7) g.fillRect(20 + (y % 30), y, 60, 1);
			g.fillStyle = '#2f4a3a';
			for (const x of [20, 34, 210, 228, 240]) {
				g.beginPath();
				g.moveTo(x, h * 0.68);
				g.lineTo(x + 8, h * 0.4);
				g.lineTo(x + 16, h * 0.68);
				g.fill();
			}
		})
	);

/** A cork notice board: cork with pinned memos, a rota grid and a lost-and-found card; invented text only. */
export const corkArt = (): Texture =>
	once('cork', () =>
		paint(256, 160, (g, w, h) => {
			const r = rng(331);
			g.fillStyle = '#b48650';
			g.fillRect(0, 0, w, h);
			for (let k = 0; k < 2500; k++) {
				g.fillStyle = wash(r, 0.25);
				g.fillRect(r() * w, r() * h, 2, 2);
			}
			const notes: [number, number, number, number, string][] = [
				[14, 12, 70, 56, '#f4f0e0'],
				[96, 8, 64, 80, '#fff6a8'],
				[172, 18, 70, 50, '#f4f0e0'],
				[30, 82, 58, 64, '#ffd0c8'],
				[110, 96, 90, 54, '#e8f0ff'],
				[208, 80, 40, 60, '#f4f0e0']
			];
			for (const [x, y, nw, nh, c] of notes) {
				g.save();
				g.translate(x + nw / 2, y + nh / 2);
				g.rotate((r() - 0.5) * 0.12);
				g.fillStyle = 'rgba(0,0,0,0.25)';
				g.fillRect(-nw / 2 + 2, -nh / 2 + 3, nw, nh);
				g.fillStyle = c;
				g.fillRect(-nw / 2, -nh / 2, nw, nh);
				g.fillStyle = 'rgba(40,40,60,0.6)';
				for (let y2 = -nh / 2 + 10; y2 < nh / 2 - 4; y2 += 6)
					g.fillRect(-nw / 2 + 5, y2, (nw - 10) * (0.5 + r() * 0.5), 2);
				g.fillStyle = ['#d02a2a', '#2a5ad0', '#e0b020'][Math.floor(r() * 3)];
				g.beginPath();
				g.arc(0, -nh / 2 + 4, 3, 0, TAU);
				g.fill();
				g.restore();
			}
		})
	);

/** A vending machine's window: five shelves of snack packets in seeded colours behind glass, coil spirals. */
export const vendingArt = (): Texture =>
	once('vending', () =>
		paint(128, 192, (g, w, h) => {
			const r = rng(707);
			g.fillStyle = '#1a1c20';
			g.fillRect(0, 0, w, h);
			const packs = ['#d02a2a', '#e0b020', '#2a6ad0', '#3aa04a', '#e06a1a', '#f4f0e0', '#8a2a8a'];
			for (let row = 0; row < 5; row++) {
				const y = 10 + row * 36;
				for (let c = 0; c < 4; c++) {
					g.fillStyle = packs[Math.floor(r() * packs.length)];
					g.fillRect(8 + c * 30, y, 24, 26);
					g.fillStyle = 'rgba(255,255,255,0.35)';
					g.fillRect(10 + c * 30, y + 4, 20, 5);
				}
				g.fillStyle = '#8a8e94';
				g.fillRect(4, y + 28, w - 8, 3);
			}
			const sheen = g.createLinearGradient(0, 0, w, h);
			sheen.addColorStop(0, 'rgba(255,255,255,0.18)');
			sheen.addColorStop(0.4, 'rgba(255,255,255,0)');
			g.fillStyle = sheen;
			g.fillRect(0, 0, w, h);
		})
	);

/** An org chart in a frame: boxes joined by lines, one box crossed out in red pen. */
export const orgChartArt = (): Texture =>
	once('orgchart', () =>
		paint(256, 160, (g, w, h) => {
			g.fillStyle = '#f4f0e2';
			g.fillRect(0, 0, w, h);
			g.strokeStyle = '#2a2a30';
			g.lineWidth = 2;
			const box = (x: number, y: number): void => {
				g.fillStyle = '#e2dcc8';
				g.fillRect(x - 22, y - 10, 44, 20);
				g.strokeRect(x - 22, y - 10, 44, 20);
				g.fillStyle = '#2a2a30';
				g.fillRect(x - 14, y - 2, 28, 3);
			};
			const kids = [40, 100, 160, 220];
			g.beginPath();
			g.moveTo(w / 2, 34);
			g.lineTo(w / 2, 60);
			g.moveTo(40, 60);
			g.lineTo(220, 60);
			for (const x of kids) {
				g.moveTo(x, 60);
				g.lineTo(x, 80);
			}
			g.moveTo(100, 90);
			g.lineTo(100, 120);
			g.stroke();
			box(w / 2, 24);
			for (const x of kids) box(x, 90);
			box(100, 130);
			g.strokeStyle = '#d02020';
			g.lineWidth = 3;
			g.beginPath();
			g.moveTo(140, 78);
			g.lineTo(180, 102);
			g.moveTo(180, 78);
			g.lineTo(140, 102);
			g.stroke();
		})
	);

/** A status board: a mimic diagram of drives and lines on dark enamel, lamp spots for the blink field. */
export const mimicArt = (): Texture =>
	once('mimic', () =>
		paint(256, 128, (g, w, h) => {
			g.fillStyle = '#1e2a30';
			g.fillRect(0, 0, w, h);
			g.strokeStyle = '#d8d0b8';
			g.lineWidth = 2;
			g.strokeRect(6, 6, w - 12, h - 12);
			g.beginPath();
			g.moveTo(30, 64);
			g.lineTo(226, 64);
			for (const x of [50, 90, 130, 170, 210]) {
				g.moveTo(x, 64);
				g.lineTo(x, 34);
				g.moveTo(x, 64);
				g.lineTo(x, 94);
			}
			g.stroke();
			g.fillStyle = '#d8d0b8';
			for (const x of [50, 90, 130, 170, 210])
				for (const y of [28, 100]) g.fillRect(x - 8, y - 6, 16, 12);
		})
	);

// ---------------------------------------------------------------------------------------------
// Materials
// ---------------------------------------------------------------------------------------------

/** Glossy painted plastic or enamel (terminals, cabinets, chairs). */
export const plastic = (color: string, rough = 0.4): Material =>
	memo(
		`plastic${color}${rough}`,
		() =>
			new MeshPhysicalMaterial({
				color,
				roughness: rough,
				clearcoat: 0.3,
				clearcoatRoughness: 0.4
			})
	);

/** Polished chrome (tube legs, trim). */
export const chrome = (): Material =>
	memo(
		'chrome',
		() => new MeshPhysicalMaterial({ color: RETRO.chrome, metalness: 1, roughness: 0.18 })
	);

/** Textured matte material with a map (`tint` multiplies it). */
export const mapped = (tex: Texture, rough = 0.7, tint = '#ffffff', twoSided = false): Material =>
	memo(
		`mapped${tex.uuid}${rough}${tint}${twoSided}`,
		() =>
			new MeshPhysicalMaterial({
				color: tint,
				map: tex,
				roughness: rough,
				side: twoSided ? DoubleSide : FrontSide
			})
	);

/** A lit picture (CRT page, lamp field, vending window): near-black glass, the texture as its glow. */
export const lit = (tex: Texture, k = 1.2): Material =>
	memo(
		`lit${tex.uuid}${k}`,
		() =>
			new MeshPhysicalMaterial({
				color: '#050605',
				emissive: '#ffffff',
				emissiveMap: tex,
				// the picture as the map too, so a screen effect that reads the map (CRT flicker) shows it
				map: tex,
				emissiveIntensity: k,
				roughness: 0.22,
				clearcoat: 1,
				clearcoatRoughness: 0.05
			})
	);

/**
 * A surface the ambient layer animates (`ambient-core.ts` `tagged`): a copy of `m` of its own,
 * named `retro:<name>`, tagged with an ambient `kind` ('screen', 'spin', ...) and its params.
 * Memoized by name: one material per piece that animates on its own.
 */
export const tag = (
	m: Material,
	name: string,
	kind: string,
	params: AmbientParams = {}
): Material => memo(`tag${name}`, () => tagged(m, `retro:${name}`, kind, params));

// ---------------------------------------------------------------------------------------------
// Fluorescent panels: lit by day, mostly off at night
// ---------------------------------------------------------------------------------------------

/** Every fluorescent panel material made this build, including the copies the walls take of them. */
const panels = new Set<MeshPhysicalMaterial>();
/** The panels' current glow (set by the mood). */
const glowNow = { day: true };

/** The panels' emissive strength for the mood: a flat cold tube light by day, a faint residual glow at night. */
const strength = (allNight: boolean): number => (glowNow.day ? 1.5 : allNight ? 1.1 : 0.04);

/**
 * A fluorescent panel's diffuser: emissive cold white. `allNight` panels (the computer room never
 * sleeps) stay lit in the night mood; the others go almost dark. Copies made by the wall merges
 * register themselves, so the mood reaches every one.
 */
export const fluoro = (name: string, allNight = false): Material =>
	memo(`fluoro${name}`, () => {
		const m = new MeshPhysicalMaterial({
			color: '#e8f2ea',
			emissive: allNight ? '#d8e8ff' : '#eef8e8',
			emissiveIntensity: strength(allNight),
			roughness: 0.6
		});
		m.name = `retro:${name}`;
		m.userData.allNight = allNight;
		const track = (x: MeshPhysicalMaterial): MeshPhysicalMaterial => {
			panels.add(x);
			const clone = x.clone.bind(x);
			(x as { clone: () => MeshPhysicalMaterial }).clone = () => track(clone());
			return x;
		};
		return track(m);
	});

/** Sets the panels for day or night (the mood calls this; the house picture redraws on a mood change). */
export const panelsFor = (day: boolean): void => {
	glowNow.day = day;
	for (const m of panels) m.emissiveIntensity = strength(m.userData.allNight === true);
};

/** A cheap matte standard material (no clearcoat or sheen) for big screen-filling surfaces: the desk under the model, the blotter. */
export const flat = (color: string, map?: Texture, rough = 0.7): Material =>
	memo(
		`flat${color}${map?.uuid}${rough}`,
		() => new MeshStandardMaterial({ color, map: map ?? null, roughness: rough })
	);
