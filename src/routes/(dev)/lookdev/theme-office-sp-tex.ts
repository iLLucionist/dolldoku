/**
 * SPIKE-002 round 5 (throwaway): the office theme's canvas textures and its own materials, for
 * "Victorian steampunk infused with modern tech" (Gearwright & Co., analytical consultants, est.
 * 1887): cream glazed brick, a cog damask, iron-framed etched glazing, a tooled-leather desk pad, a
 * Victorian city at dusk with glass towers and an airship, blueprints, sepia photographs, the firm's
 * enamel sign, a marquee sign, an automat window; and the modern screens: desk LCDs (a spreadsheet,
 * code, mail, a dashboard), the crashing revenue chart, a printer's status panel, a half-erased
 * whiteboard. Plus the theme's own materials and the ambient-animation anchor. All seeded.
 */
import {
	DoubleSide,
	MeshPhysicalMaterial,
	MeshStandardMaterial,
	type Material,
	type Texture
} from 'three';
import { type AmbientParams, tagged } from './ambient.ts';
import { globeMap, paint, rng } from './textures.ts';

const TAU = Math.PI * 2;

const textures = new Map<string, Texture>();
const materials = new Map<string, Material>();

/** Memoizes a texture for one build of the house. */
const once = (key: string, make: () => Texture): Texture =>
	textures.get(key) ?? textures.set(key, make()).get(key)!;

/** Memoizes a material for one build of the house. */
const mat = (key: string, make: () => Material): Material =>
	materials.get(key) ?? materials.set(key, make()).get(key)!;

/** Forgets this theme's shared textures and materials (call at the start of each house build). */
export const resetOffice = (): void => {
	textures.clear();
	materials.clear();
};

/** A seeded light or dark wash, alpha up to `a`. */
const wash = (r: () => number, a: number): string =>
	r() < 0.5 ? `rgba(255,255,255,${(r() * a).toFixed(3)})` : `rgba(0,0,0,${(r() * a).toFixed(3)})`;

// ---------------------------------------------------------------------------------------------
// Ambient anchors
// ---------------------------------------------------------------------------------------------

/**
 * A surface anchor for the ambient layer (ambient-core's `tagged`): a clone of `m` named
 * `office:<name>`, tagged `kind` ('screen', 'hide', ...) with `params`. Point effects (steam, glows,
 * status lamps) use ambient-core's `anchor` empties instead.
 */
export const tag = (
	m: Material,
	kind: string,
	name: string,
	params: AmbientParams = {}
): Material => tagged(m, `office:${name}`, kind, params);

// ---------------------------------------------------------------------------------------------
// Walls and floors
// ---------------------------------------------------------------------------------------------

/** Cream glazed brick (the engine hall's walls): a running bond, each face a shade off, a glaze highlight. */
export const glazedBrick = (): Texture =>
	once('glazedbrick', () =>
		paint(256, 256, (g, w, h) => {
			const r = rng(612);
			g.fillStyle = '#a89c86';
			g.fillRect(0, 0, w, h);
			const rows = 12;
			const cols = 4;
			const bh = h / rows;
			const bw = w / cols;
			for (let j = 0; j < rows; j++)
				for (let i = -1; i < cols; i++) {
					const x = i * bw + (j % 2 ? bw / 2 : 0);
					const v = 226 + Math.floor(r() * 18);
					g.fillStyle = `rgb(${v},${v - 8},${v - 26})`;
					g.fillRect(x + 1.5, j * bh + 1.5, bw - 3, bh - 3);
					// the glaze: a bright top edge and a darker pooled bottom edge
					g.fillStyle = 'rgba(255,255,255,0.35)';
					g.fillRect(x + 3, j * bh + 2.5, bw - 8, 1.5);
					g.fillStyle = 'rgba(80,50,10,0.1)';
					g.fillRect(x + 1.5, j * bh + bh - 4, bw - 3, 2.5);
					for (let k = 0; k < 4; k++) {
						g.fillStyle = wash(r, 0.08);
						g.fillRect(x + r() * bw, j * bh + r() * bh, 2 + r() * 5, 1.5);
					}
				}
		})
	);

/** A cog damask (the mess room's paper): rows of interlocking cogs and rosettes, tone on tone, a fleck of brass. */
export const cogDamask = (ground: string, motif: string, fleck: string): Texture =>
	once(`cog${ground}${motif}`, () =>
		paint(256, 256, (g, w) => {
			g.fillStyle = ground;
			g.fillRect(0, 0, w, w);
			const cog = (cx: number, cy: number, R: number, teeth: number, a0: number): void => {
				g.beginPath();
				for (let i = 0; i < teeth * 2; i++) {
					const a = a0 + (i / (teeth * 2)) * TAU;
					const rr = i % 2 ? R : R * 0.82;
					const da = TAU / (teeth * 4.6);
					g.lineTo(cx + Math.cos(a - da) * rr, cy + Math.sin(a - da) * rr);
					g.lineTo(cx + Math.cos(a + da) * rr, cy + Math.sin(a + da) * rr);
				}
				g.closePath();
				g.moveTo(cx + R * 0.38, cy);
				g.arc(cx, cy, R * 0.38, 0, TAU, true);
				g.fill('evenodd');
			};
			for (const [cx, cy, R, n] of [
				[64, 64, 46, 12],
				[192, 192, 46, 12],
				[192, 64, 24, 8],
				[64, 192, 24, 8],
				[0, 128, 18, 7],
				[256, 128, 18, 7],
				[128, 0, 18, 7],
				[128, 256, 18, 7]
			]) {
				g.fillStyle = motif;
				cog(cx, cy, R, n, 0.1);
				g.fillStyle = fleck;
				g.beginPath();
				g.arc(cx, cy, R * 0.12, 0, TAU);
				g.fill();
			}
			const r = rng(71);
			for (let i = 0; i < 900; i++) {
				g.fillStyle = wash(r, 0.07);
				g.fillRect(r() * w, r() * w, 2, 2);
			}
		})
	);

/**
 * Iron-framed glazed partitions (the board room): pale glass with soft reflections, an etched
 * frieze band of scrolls at eye height, a brass transom rail and black iron mullions.
 */
export const ironGlazing = (): Texture =>
	once('ironglazing', () =>
		paint(256, 256, (g, w, h) => {
			const grad = g.createLinearGradient(0, 0, w, h);
			grad.addColorStop(0, '#c6d3d2');
			grad.addColorStop(0.5, '#dce6e2');
			grad.addColorStop(1, '#b9c8c6');
			g.fillStyle = grad;
			g.fillRect(0, 0, w, h);
			g.fillStyle = 'rgba(255,255,255,0.3)';
			for (const [x, wd] of [
				[40, 26],
				[90, 8],
				[170, 34],
				[220, 10]
			]) {
				g.beginPath();
				g.moveTo(x, 0);
				g.lineTo(x + wd, 0);
				g.lineTo(x + wd - 120, h);
				g.lineTo(x - 120, h);
				g.fill();
			}
			// the etched frieze: frosted band with clear scrolls
			g.fillStyle = 'rgba(250,252,250,0.7)';
			g.fillRect(0, h * 0.5, w, h * 0.16);
			g.strokeStyle = 'rgba(170,190,188,0.9)';
			g.lineWidth = 2;
			for (let x = 0; x < w; x += 32) {
				g.beginPath();
				g.arc(x + 16, h * 0.58, 9, Math.PI * 0.2, Math.PI * 1.8);
				g.stroke();
			}
			// iron mullions and a brass transom
			g.fillStyle = '#1c2320';
			g.fillRect(0, 0, 7, h);
			g.fillRect(w / 2 - 2, 0, 4, h);
			g.fillRect(w - 3, 0, 3, h);
			g.fillStyle = '#b8893a';
			g.fillRect(0, h * 0.22, w, 5);
			g.fillStyle = 'rgba(255,240,200,0.6)';
			g.fillRect(0, h * 0.22, w, 1.5);
		})
	);

/**
 * A tooled-leather desk pad, edge to edge (one piece, not tiled): bottle-green hide with a fine
 * grain, a double gilt fillet round the border and a Greek-key roll inside it, corner fleurons.
 */
export const deskPad = (): Texture =>
	once('deskpad', () =>
		paint(512, 512, (g, w, h) => {
			const r = rng(4417);
			g.fillStyle = '#1f3a2a';
			g.fillRect(0, 0, w, h);
			for (let i = 0; i < 5000; i++) {
				g.fillStyle = wash(r, 0.12);
				g.fillRect(r() * w, r() * h, 1 + r() * 2, 1);
			}
			// a darker worn patch where the house stands, lighter rubbing near the edges
			const v = g.createRadialGradient(w / 2, h / 2, w * 0.1, w / 2, h / 2, w * 0.7);
			v.addColorStop(0, 'rgba(0,0,0,0.12)');
			v.addColorStop(1, 'rgba(255,255,255,0.05)');
			g.fillStyle = v;
			g.fillRect(0, 0, w, h);
			const gold = '#c9a04a';
			g.strokeStyle = gold;
			g.lineWidth = 2;
			g.strokeRect(10, 10, w - 20, h - 20);
			g.lineWidth = 1;
			g.strokeRect(15, 15, w - 30, h - 30);
			// Greek key roll
			g.lineWidth = 1.2;
			const key = (x0: number, y0: number, x1: number, y1: number): void => {
				const len = Math.hypot(x1 - x0, y1 - y0);
				const [ux, uy] = [(x1 - x0) / len, (y1 - y0) / len];
				const [nx, ny] = [-uy, ux];
				g.beginPath();
				for (let t = 0; t < len - 8; t += 8) {
					const p = (a: number, b: number): void =>
						g.lineTo(x0 + ux * (t + a) + nx * b, y0 + uy * (t + a) + ny * b);
					p(0, 0);
					p(0, 5);
					p(5, 5);
					p(5, 2);
					p(3, 2);
					p(3, 0);
					p(8, 0);
				}
				g.stroke();
			};
			key(24, 22, w - 24, 22);
			key(w - 22, 24, w - 22, h - 24);
			key(w - 24, h - 22, 24, h - 22);
			key(22, h - 24, 22, 24);
			g.lineWidth = 1;
			g.strokeRect(30, 30, w - 60, h - 60);
			g.fillStyle = gold;
			for (const [x, y] of [
				[30, 30],
				[w - 30, 30],
				[30, h - 30],
				[w - 30, h - 30]
			]) {
				for (let k = 0; k < 4; k++) {
					g.beginPath();
					g.ellipse(
						x + Math.cos((k * TAU) / 4) * 5,
						y + Math.sin((k * TAU) / 4) * 5,
						4,
						2,
						(k * TAU) / 4,
						0,
						TAU
					);
					g.fill();
				}
			}
		})
	);

// ---------------------------------------------------------------------------------------------
// Pictures and signs
// ---------------------------------------------------------------------------------------------

/**
 * The city at dusk through the iron windows: a peach-to-ink sky, a brass airship, a Victorian
 * skyline (chimneys, a clock tower, a dome) in front of lit glass towers: the old city, wired.
 */
export const skyline = (): Texture =>
	once('skyline', () =>
		paint(512, 256, (g, w, h) => {
			const r = rng(1999);
			const sky = g.createLinearGradient(0, 0, 0, h);
			sky.addColorStop(0, '#2e3a66');
			sky.addColorStop(0.55, '#b98078');
			sky.addColorStop(0.85, '#f0b87e');
			sky.addColorStop(1, '#f6d6a6');
			g.fillStyle = sky;
			g.fillRect(0, 0, w, h);
			// the airship
			g.fillStyle = '#6a5a4a';
			g.beginPath();
			g.ellipse(360, 48, 44, 13, -0.04, 0, TAU);
			g.fill();
			g.fillStyle = 'rgba(255,220,160,0.5)';
			g.fillRect(330, 40, 56, 2);
			g.fillStyle = '#3a2e26';
			g.fillRect(350, 62, 18, 6);
			g.fillStyle = '#ffd58a';
			g.fillRect(353, 64, 2, 2);
			g.fillRect(358, 64, 2, 2);
			// the glass towers behind, lit
			let x = -10;
			while (x < w) {
				const bw = 22 + r() * 36;
				const bh = 110 + r() * 90;
				g.fillStyle = '#4a5272';
				g.fillRect(x, h - bh, bw, bh);
				for (let yy = h - bh + 5; yy < h - 4; yy += 6)
					for (let xx = x + 3; xx < x + bw - 3; xx += 5)
						if (r() < 0.22) {
							g.fillStyle = r() < 0.7 ? '#bfe0ff' : '#ffd58a';
							g.fillRect(xx, yy, 3, 3);
						}
				x += bw + 4 + r() * 20;
			}
			// the old city in front: terraces, chimneys, a dome and a clock tower
			g.fillStyle = '#26233a';
			x = 0;
			while (x < w) {
				const bw = 30 + r() * 40;
				const bh = 40 + r() * 34;
				g.fillRect(x, h - bh, bw, bh);
				g.beginPath();
				g.moveTo(x, h - bh);
				g.lineTo(x + bw / 2, h - bh - 14);
				g.lineTo(x + bw, h - bh);
				g.fill();
				for (let k = 0; k < 2; k++) g.fillRect(x + 6 + k * (bw - 16), h - bh - 22, 5, 12);
				for (let yy = h - bh + 8; yy < h - 6; yy += 10)
					for (let xx = x + 4; xx < x + bw - 6; xx += 9)
						if (r() < 0.3) {
							g.fillStyle = '#ffc870';
							g.fillRect(xx, yy, 3, 5);
							g.fillStyle = '#26233a';
						}
				x += bw;
			}
			g.fillRect(120, h - 150, 22, 150);
			g.beginPath();
			g.moveTo(116, h - 150);
			g.lineTo(131, h - 186);
			g.lineTo(146, h - 150);
			g.fill();
			g.fillStyle = '#ffe6b0';
			g.beginPath();
			g.arc(131, h - 135, 7, 0, TAU);
			g.fill();
			g.fillStyle = '#26233a';
			g.beginPath();
			g.arc(300, h - 66, 30, Math.PI, TAU);
			g.fill();
			g.fillRect(297, h - 104, 6, 12);
		})
	);

/** A blueprint: Prussian-blue sheet, white lines: a cog train, an airship section or a printer, with a title block (seeded). */
export const blueprint = (seed: number): Texture =>
	once(`blueprint${seed}`, () =>
		paint(128, 160, (g, w, h) => {
			const r = rng(seed);
			g.fillStyle = '#1e4a8a';
			g.fillRect(0, 0, w, h);
			g.strokeStyle = 'rgba(230,240,255,0.18)';
			g.lineWidth = 0.6;
			for (let i = 0; i < w; i += 8) {
				g.beginPath();
				g.moveTo(i, 0);
				g.lineTo(i, h);
				g.stroke();
			}
			for (let i = 0; i < h; i += 8) {
				g.beginPath();
				g.moveTo(0, i);
				g.lineTo(w, i);
				g.stroke();
			}
			g.strokeStyle = '#eef4ff';
			g.lineWidth = 1.4;
			const kind = seed % 3;
			if (kind === 0)
				for (let i = 0; i < 3; i++) {
					const [cx, cy, R] = [30 + i * 34, 50 + (i % 2) * 26, 16 + r() * 10];
					g.beginPath();
					g.arc(cx, cy, R, 0, TAU);
					g.stroke();
					g.beginPath();
					g.arc(cx, cy, R * 0.3, 0, TAU);
					g.stroke();
					for (let k = 0; k < 10; k++) {
						const a = (k / 10) * TAU;
						g.beginPath();
						g.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
						g.lineTo(cx + Math.cos(a) * (R + 4), cy + Math.sin(a) * (R + 4));
						g.stroke();
					}
				}
			else if (kind === 1) {
				g.beginPath();
				g.ellipse(64, 50, 50, 18, 0, 0, TAU);
				g.stroke();
				for (let k = -3; k <= 3; k++) {
					g.beginPath();
					g.moveTo(64 + k * 13, 34);
					g.lineTo(64 + k * 13, 66);
					g.stroke();
				}
				g.strokeRect(52, 72, 24, 10);
			} else {
				g.strokeRect(20, 30, 88, 50);
				g.strokeRect(28, 22, 72, 8);
				g.strokeRect(30, 80, 68, 10);
				g.beginPath();
				g.moveTo(24, 50);
				g.lineTo(104, 50);
				g.stroke();
			}
			g.lineWidth = 1;
			g.strokeRect(6, 6, w - 12, h - 12);
			g.strokeRect(w - 62, h - 34, 56, 28);
			g.fillStyle = '#eef4ff';
			for (let k = 0; k < 3; k++) g.fillRect(w - 58, h - 30 + k * 8, 30 + r() * 18, 2);
			for (let k = 0; k < 5; k++) g.fillRect(12, 104 + k * 9, 20 + r() * 40, 2);
		})
	);

/** A sepia photograph in an oval vignette: two or three sitters before a painted backdrop (seeded). */
export const sepia = (seed: number): Texture =>
	once(`sepia${seed}`, () =>
		paint(64, 80, (g, w, h) => {
			const r = rng(seed);
			g.fillStyle = '#2a1c10';
			g.fillRect(0, 0, w, h);
			const bg = g.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w * 0.6);
			bg.addColorStop(0, '#d8bf94');
			bg.addColorStop(1, '#6a5034');
			g.fillStyle = bg;
			g.beginPath();
			g.ellipse(w / 2, h / 2, w * 0.44, h * 0.44, 0, 0, TAU);
			g.fill();
			const n = 2 + Math.floor(r() * 2);
			for (let i = 0; i < n; i++) {
				const x = w * (0.3 + (i / Math.max(1, n - 1)) * 0.4);
				g.fillStyle = '#3a2814';
				g.fillRect(x - 6, h * 0.44, 12, 30);
				g.fillStyle = '#c8a878';
				g.beginPath();
				g.arc(x, h * 0.37, 5.5, 0, TAU);
				g.fill();
			}
		})
	);

/** The firm's enamel sign: GEARWRIGHT & Co. in gilt on oxblood, a rule, "Analytical Consultants · Est. 1887". */
export const firmSign = (): Texture =>
	once('firmsign', () =>
		paint(512, 128, (g, w, h) => {
			g.fillStyle = '#4a1414';
			g.fillRect(0, 0, w, h);
			g.strokeStyle = '#d9b25a';
			g.lineWidth = 4;
			g.strokeRect(8, 8, w - 16, h - 16);
			g.lineWidth = 1.5;
			g.strokeRect(16, 16, w - 32, h - 32);
			g.fillStyle = '#f0cf7a';
			g.textAlign = 'center';
			g.textBaseline = 'middle';
			g.font = 'bold 50px Georgia, serif';
			g.fillText('GEARWRIGHT & Co.', w / 2, h * 0.42);
			g.font = 'italic 20px Georgia, serif';
			g.fillText('Analytical Consultants  ·  Est. 1887', w / 2, h * 0.76);
		})
	);

/** A marquee sign's face: COFFEE in black serif capitals on cream enamel, a brass-lined border. */
export const marqueeFace = (): Texture =>
	once('marquee', () =>
		paint(256, 96, (g, w, h) => {
			g.fillStyle = '#f2e6c8';
			g.fillRect(0, 0, w, h);
			g.strokeStyle = '#8a2a1e';
			g.lineWidth = 3;
			g.strokeRect(6, 6, w - 12, h - 12);
			g.fillStyle = '#2a1410';
			g.textAlign = 'center';
			g.textBaseline = 'middle';
			g.font = 'bold 52px Georgia, serif';
			g.fillText('COFFEE', w / 2, h / 2 + 3);
		})
	);

/** A pressure gauge or clock dial: cream face, black ticks, a red sector and a needle (seeded angle). */
export const gaugeDial = (seed: number, red = true): Texture =>
	once(`gauge${seed}${red}`, () =>
		paint(64, 64, (g, w) => {
			const c = w / 2;
			g.fillStyle = '#f3ead2';
			g.fillRect(0, 0, w, w);
			if (red) {
				g.strokeStyle = '#c4352a';
				g.lineWidth = 5;
				g.beginPath();
				g.arc(c, c, 22, -0.3, 0.6);
				g.stroke();
			}
			g.strokeStyle = '#1a1410';
			g.lineWidth = 1.2;
			for (let i = 0; i <= 12; i++) {
				const a = Math.PI * 0.75 + (i / 12) * Math.PI * 1.5;
				g.beginPath();
				g.moveTo(c + Math.cos(a) * 22, c + Math.sin(a) * 22);
				g.lineTo(c + Math.cos(a) * (i % 3 ? 26 : 28), c + Math.sin(a) * (i % 3 ? 26 : 28));
				g.stroke();
			}
			const a = Math.PI * 0.75 + rng(seed)() * Math.PI * 1.5;
			g.lineWidth = 2;
			g.beginPath();
			g.moveTo(c, c);
			g.lineTo(c + Math.cos(a) * 20, c + Math.sin(a) * 20);
			g.stroke();
			g.fillStyle = '#1a1410';
			g.beginPath();
			g.arc(c, c, 3, 0, TAU);
			g.fill();
		})
	);

/** A station clock face: ivory enamel, Roman hours, a minute track, black spade hands at ten past ten. */
export const clockFace = (): Texture =>
	once('clockface', () =>
		paint(128, 128, (g, w) => {
			const c = w / 2;
			g.fillStyle = '#f4ecd6';
			g.fillRect(0, 0, w, w);
			g.strokeStyle = '#1a1410';
			for (let i = 0; i < 60; i++) {
				const a = (i / 60) * TAU;
				g.lineWidth = i % 5 ? 0.8 : 2;
				g.beginPath();
				g.moveTo(c + Math.cos(a) * 56, c + Math.sin(a) * 56);
				g.lineTo(c + Math.cos(a) * (i % 5 ? 52 : 49), c + Math.sin(a) * (i % 5 ? 52 : 49));
				g.stroke();
			}
			g.fillStyle = '#1a1410';
			g.font = 'bold 12px Georgia, serif';
			g.textAlign = 'center';
			g.textBaseline = 'middle';
			const ROMAN = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
			for (const [i, n] of ROMAN.entries()) {
				const a = (i / 12) * TAU - Math.PI / 2;
				g.fillText(n, c + Math.cos(a) * 40, c + Math.sin(a) * 40);
			}
			const hand = (a: number, l: number, wd: number): void => {
				g.lineWidth = wd;
				g.beginPath();
				g.moveTo(c, c);
				g.lineTo(c + Math.cos(a) * l, c + Math.sin(a) * l);
				g.stroke();
			};
			hand(-Math.PI / 2 + (10.17 / 12) * TAU, 28, 3.5);
			hand(-Math.PI / 2 + (10 / 60) * TAU, 44, 2);
		})
	);

/** A lit automat window: four rows of glazed brass compartments, each with a can, a bottle or a snack. */
export const automatArt = (): Texture =>
	once('automat', () =>
		paint(192, 256, (g, w, h) => {
			const r = rng(404);
			g.fillStyle = '#2a1a10';
			g.fillRect(0, 0, w, h);
			const colors = ['#e0674a', '#f2c14e', '#3fc1b0', '#d94a8a', '#4a7ad9', '#f6efe0', '#8ac44a'];
			const cw = w / 3;
			const ch = h / 4;
			for (let row = 0; row < 4; row++)
				for (let i = 0; i < 3; i++) {
					const [x, y] = [i * cw, row * ch];
					g.fillStyle = '#fff0cc';
					g.fillRect(x + 6, y + 6, cw - 12, ch - 12);
					const c = colors[Math.floor(r() * colors.length)];
					g.fillStyle = c;
					if (row < 2) g.fillRect(x + cw / 2 - 10, y + 16, 20, ch - 26);
					else {
						g.beginPath();
						g.roundRect(x + 12, y + ch / 2 - 6, cw - 24, ch / 2 - 6, 4);
						g.fill();
					}
					g.fillStyle = 'rgba(255,255,255,0.4)';
					g.fillRect(x + cw / 2 - 7, y + 18, 3, ch - 32);
					g.strokeStyle = '#b8893a';
					g.lineWidth = 4;
					g.strokeRect(x + 4, y + 4, cw - 8, ch - 8);
					g.fillStyle = '#d9b25a';
					g.beginPath();
					g.arc(x + cw - 12, y + ch / 2, 3, 0, TAU);
					g.fill();
				}
		})
	);

/**
 * The board-room whiteboard after a heated session, edge to edge: an org chart in blue marker
 * with one box circled in red, a floor plan of the house with an X and a dotted route, a timeline
 * of the evening with times, a sketched line chart going down, and grey half-erased smears.
 */
export const whiteboardArt = (): Texture =>
	once('whiteboard', () =>
		paint(400, 220, (g, w, h) => {
			g.fillStyle = '#f6f6f2';
			g.fillRect(0, 0, w, h);
			const r = rng(2024);
			g.lineCap = 'round';
			for (let i = 0; i < 8; i++) {
				g.strokeStyle = `rgba(120,130,140,${0.08 + r() * 0.1})`;
				g.lineWidth = 12 + r() * 14;
				g.beginPath();
				const [x, y] = [r() * w, r() * h];
				g.moveTo(x, y);
				g.quadraticCurveTo(x + 30, y - 20 + r() * 40, x + 60 + r() * 60, y + r() * 20);
				g.stroke();
			}
			g.strokeStyle = '#2a4ea0';
			g.lineWidth = 2.5;
			const box = (x: number, y: number): void => g.strokeRect(x - 16, y - 9, 32, 18);
			box(90, 26);
			for (const x of [36, 90, 144]) {
				box(x, 80);
				g.beginPath();
				g.moveTo(90, 35);
				g.lineTo(x, 71);
				g.stroke();
			}
			g.strokeStyle = '#d03a2a';
			g.lineWidth = 3;
			g.beginPath();
			g.ellipse(144, 80, 28, 18, -0.1, 0, TAU);
			g.stroke();
			g.strokeStyle = '#26282b';
			g.lineWidth = 2.5;
			g.strokeRect(220, 16, 120, 110);
			g.beginPath();
			g.moveTo(292, 16);
			g.lineTo(292, 70);
			g.moveTo(220, 70);
			g.lineTo(340, 70);
			g.moveTo(256, 70);
			g.lineTo(256, 126);
			g.stroke();
			g.strokeStyle = '#d03a2a';
			g.lineWidth = 3.5;
			g.beginPath();
			g.moveTo(306, 30);
			g.lineTo(324, 50);
			g.moveTo(324, 30);
			g.lineTo(306, 50);
			g.stroke();
			g.setLineDash([4, 5]);
			g.lineWidth = 2;
			g.beginPath();
			g.moveTo(236, 112);
			g.quadraticCurveTo(270, 90, 314, 42);
			g.stroke();
			g.setLineDash([]);
			g.strokeStyle = '#2a4ea0';
			g.lineWidth = 2.5;
			g.beginPath();
			g.moveTo(20, 160);
			g.lineTo(200, 160);
			g.stroke();
			g.fillStyle = '#2a4ea0';
			g.font = 'bold 13px sans-serif';
			for (const [i, t] of ['18:00', '19:30', '21:15'].entries()) {
				const x = 34 + i * 74;
				g.fillRect(x - 1, 152, 3, 16);
				g.fillText(t, x - 16, 186);
			}
			g.strokeStyle = '#2f8a3a';
			g.lineWidth = 3;
			g.beginPath();
			g.moveTo(240, 150);
			g.lineTo(270, 160);
			g.lineTo(296, 154);
			g.lineTo(330, 200);
			g.stroke();
			g.fillStyle = '#d03a2a';
			g.font = 'bold 40px sans-serif';
			g.fillText('?', 360, 200);
			g.font = 'bold 16px sans-serif';
			g.fillText('WHO?', 352, 120);
		})
	);

// ---------------------------------------------------------------------------------------------
// Screens
// ---------------------------------------------------------------------------------------------

/** A desk LCD's picture, by `kind`: 0 a spreadsheet, 1 code, 2 a mail inbox, 3 a dashboard (seeded). */
export const deskScreen = (kind: number, seed: number): Texture =>
	once(`desk${kind}${seed}`, () =>
		paint(256, 160, (g, w, h) => {
			const r = rng(seed);
			if (kind === 1) {
				g.fillStyle = '#16181e';
				g.fillRect(0, 0, w, h);
				const cs = ['#c792ea', '#82aaff', '#c3e88d', '#f78c6c', '#89ddff', '#7f8aa0'];
				for (let i = 0; i < 14; i++) {
					let x = 14 + Math.floor(r() * 4) * 10;
					for (let k = 0; k < 2 + r() * 4; k++) {
						const lw = 10 + r() * 34;
						g.fillStyle = cs[Math.floor(r() * cs.length)];
						g.fillRect(x, 10 + i * 10.5, lw, 4);
						x += lw + 5;
					}
				}
				return;
			}
			g.fillStyle = kind === 2 ? '#f2f4f8' : kind === 3 ? '#0f1c2e' : '#fbfbf8';
			g.fillRect(0, 0, w, h);
			g.fillStyle = kind === 0 ? '#1f7a4a' : kind === 2 ? '#2a5ab0' : '#1f3a5a';
			g.fillRect(0, 0, w, 14);
			if (kind === 0) {
				g.strokeStyle = 'rgba(0,0,0,0.12)';
				g.lineWidth = 1;
				for (let y = 22; y < h; y += 9) {
					g.beginPath();
					g.moveTo(0, y);
					g.lineTo(w, y);
					g.stroke();
				}
				for (let x = 28; x < w; x += 38) {
					g.beginPath();
					g.moveTo(x, 14);
					g.lineTo(x, h);
					g.stroke();
				}
				g.fillStyle = 'rgba(30,40,50,0.55)';
				for (let y = 24; y < h - 4; y += 9)
					for (let x = 32; x < w; x += 38) if (r() < 0.7) g.fillRect(x, y, 10 + r() * 20, 4);
				g.fillStyle = 'rgba(40,160,90,0.25)';
				g.fillRect(66, 60, 38, 36);
			} else if (kind === 2) {
				g.fillStyle = '#dde3ee';
				g.fillRect(0, 14, 60, h);
				for (let i = 0; i < 10; i++) {
					g.fillStyle = i === 1 ? '#c9daf8' : '#f2f4f8';
					g.fillRect(64, 18 + i * 14, 80, 12);
					g.fillStyle = 'rgba(30,40,60,0.6)';
					g.fillRect(68, 21 + i * 14, 30 + r() * 30, 3);
					g.fillRect(68, 26 + i * 14, 50 + r() * 20, 2);
				}
				g.fillStyle = 'rgba(30,40,60,0.45)';
				for (let i = 0; i < 9; i++) g.fillRect(152, 22 + i * 12, 60 + r() * 36, 3);
			} else {
				const bars = ['#3fc1b0', '#f2c14e', '#f08a5d'];
				for (let i = 0; i < 4; i++) {
					g.fillStyle = 'rgba(255,255,255,0.08)';
					g.fillRect(8 + (i % 2) * 124, 20 + Math.floor(i / 2) * 70, 116, 62);
				}
				for (let i = 0; i < 8; i++) {
					const bh = 8 + r() * 40;
					g.fillStyle = bars[i % 3];
					g.fillRect(16 + i * 13, 76 - bh, 9, bh);
				}
				g.strokeStyle = '#7fe0ff';
				g.lineWidth = 2;
				g.beginPath();
				for (let i = 0; i < 10; i++) g.lineTo(140 + i * 11, 70 - r() * 40);
				g.stroke();
				g.fillStyle = '#3fc1b0';
				g.beginPath();
				g.arc(66, 122, 22, -Math.PI / 2, Math.PI * 0.9);
				g.lineTo(66, 122);
				g.fill();
			}
		})
	);

/**
 * The board-room screen: the quarterly revenue chart, a line climbing for three quarters and then
 * falling off a cliff, the drop circled in red: the motive, on the big screen.
 */
export const graphArt = (): Texture =>
	once('graph', () =>
		paint(320, 180, (g, w, h) => {
			g.fillStyle = '#0f1c2e';
			g.fillRect(0, 0, w, h);
			g.fillStyle = '#1f3a5a';
			g.fillRect(0, 0, w, 22);
			g.fillStyle = '#e8f0ff';
			g.font = 'bold 14px sans-serif';
			g.fillText('Q3 REVENUE', 12, 16);
			g.strokeStyle = 'rgba(200,220,255,0.18)';
			g.lineWidth = 1;
			for (let i = 0; i < 5; i++) {
				g.beginPath();
				g.moveTo(30, 40 + i * 26);
				g.lineTo(w - 14, 40 + i * 26);
				g.stroke();
			}
			const bars = ['#3fc1b0', '#f2c14e', '#3fc1b0', '#f2c14e', '#3fc1b0', '#f08a5d'];
			for (const [i, c] of bars.entries()) {
				const bh = [30, 44, 52, 66, 78, 16][i];
				g.fillStyle = c;
				g.globalAlpha = 0.55;
				g.fillRect(40 + i * 44, h - 26 - bh, 22, bh);
			}
			g.globalAlpha = 1;
			const pts: [number, number][] = [
				[40, 140],
				[84, 120],
				[128, 108],
				[172, 84],
				[216, 62],
				[250, 50],
				[270, 150]
			];
			g.strokeStyle = '#7fe0ff';
			g.lineWidth = 4;
			g.lineJoin = 'round';
			g.beginPath();
			for (const [x, y] of pts) g.lineTo(x, y);
			g.stroke();
			g.strokeStyle = '#ff4a3a';
			g.lineWidth = 3;
			g.beginPath();
			g.ellipse(266, 132, 26, 30, 0, 0, TAU);
			g.stroke();
			g.fillStyle = '#ff4a3a';
			g.font = 'bold 22px sans-serif';
			g.fillText('-62%', 222, 176);
		})
	);

/** A printer's touch panel: a dark glass strip with READY, a page count and two soft keys. */
export const printerPanel = (): Texture =>
	once('printerpanel', () =>
		paint(128, 48, (g, w, h) => {
			g.fillStyle = '#0d1a26';
			g.fillRect(0, 0, w, h);
			g.fillStyle = '#5ad0ff';
			g.font = 'bold 14px sans-serif';
			g.fillText('READY', 8, 20);
			g.font = '10px sans-serif';
			g.fillStyle = '#a8c8e0';
			g.fillText('Tray 1 · A4 · 482', 8, 38);
			g.fillStyle = '#2a6a9a';
			g.fillRect(w - 34, 8, 26, 14);
			g.fillRect(w - 34, 26, 26, 14);
		})
	);

// ---------------------------------------------------------------------------------------------
// Materials
// ---------------------------------------------------------------------------------------------

/** A lit display: near-black glass with `art` as its emissive picture (screens, the automat window). */
export const lit = (key: string, art: () => Texture, intensity = 1.15): Material =>
	mat(
		`lit${key}${intensity}`,
		() =>
			new MeshPhysicalMaterial({
				color: '#05080c',
				emissive: '#ffffff',
				emissiveMap: art(),
				emissiveIntensity: intensity,
				roughness: 0.25,
				clearcoat: 1,
				clearcoatRoughness: 0.05
			})
	);

/** The globe bar's antique map, two-sided so the open lid and bowl show their insides. */
export const globeSkin = (): Material =>
	mat(
		'globe',
		() =>
			new MeshPhysicalMaterial({
				map: globeMap(),
				side: DoubleSide,
				roughness: 0.45,
				clearcoat: 0.8,
				clearcoatRoughness: 0.2
			})
	);

/** Brushed aluminium (laptops, the printer's trim, the fridge). */
export const steel = (): Material =>
	mat('steel', () => new MeshPhysicalMaterial({ color: '#b9bec3', metalness: 1, roughness: 0.36 }));

/** Satin black plastic and glass (monitor bezels, phones, keyboards): the modern tech. */
export const tech = (): Material =>
	mat(
		'tech',
		() =>
			new MeshPhysicalMaterial({
				color: '#17181b',
				roughness: 0.38,
				clearcoat: 0.6,
				clearcoatRoughness: 0.2
			})
	);

/** Pale office-machine plastic (the printer's body). */
export const plastic = (color = '#d9dad6'): Material =>
	mat(
		`plastic${color}`,
		() =>
			new MeshPhysicalMaterial({ color, roughness: 0.5, clearcoat: 0.2, clearcoatRoughness: 0.5 })
	);

/** Aged brass, darker and rougher than the kit's (pipes, columns' capitals, gears). */
export const oldBrass = (): Material =>
	mat(
		'oldbrass',
		() => new MeshPhysicalMaterial({ color: '#a8803e', metalness: 1, roughness: 0.48 })
	);

/** Clear glass for bulbs and domes: thin, glossy, a little see-through. */
export const clearGlass = (): Material =>
	mat(
		'clearglass',
		() => new MeshPhysicalMaterial({ color: '#dfe6e4', metalness: 0.6, roughness: 0.05 })
	);

/** A screen: an LCD's lit picture (`kind`, `seed` as in `deskScreen`). */
export const screenOf = (kind: number, seed: number, k = 1.1): Material =>
	lit(`desk${kind}${seed}`, () => deskScreen(kind, seed), k);

/** A plain MeshStandard finish for big surfaces (exterior walls, plinth): no clearcoat, no sheen. */
export const matte = (color: string, map?: Texture, rough = 0.8): Material =>
	mat(
		`matte${color}${map?.uuid}${rough}`,
		() => new MeshStandardMaterial({ color, map: map ?? null, roughness: rough })
	);
