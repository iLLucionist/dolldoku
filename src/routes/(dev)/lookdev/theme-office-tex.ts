/**
 * SPIKE-002 round 4 (throwaway): the office theme's canvas textures and its few own materials.
 * Real-material miniature finishes: carpet tiles with nap laid quarter-turned, roller-painted walls,
 * a timber slat band, terrazzo, a self-healing cutting mat under the model, a mid-century rug, a
 * half-erased whiteboard, a cork board, a screen UI and abstract prints. All seeded (no `Math.random`).
 */
import { MeshPhysicalMaterial, type Material, type Texture } from 'three';
import { paint, rng } from './textures.ts';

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

/**
 * Carpet tiles: `n` × `n` squares laid quarter-turned (the nap runs across on one, along on the
 * next), each a shade off its neighbour, a share of them in an accent colour, with fine seams.
 */
export const carpetTiles = (
	base: string,
	accent: string,
	n: number,
	seed: number,
	share = 0.14
): Texture =>
	paint(512, 512, (g, w) => {
		const s = w / n;
		const r = rng(seed);
		for (let i = 0; i < n; i++)
			for (let j = 0; j < n; j++) {
				const [x, y] = [i * s, j * s];
				g.fillStyle = r() < share ? accent : base;
				g.fillRect(x, y, s, s);
				g.fillStyle = wash(r, 0.08);
				g.fillRect(x, y, s, s);
				const across = (i + j) % 2 === 0;
				for (let k = 0; k < s; k += 2) {
					g.fillStyle = wash(r, 0.14);
					if (across) g.fillRect(x, y + k, s, 1);
					else g.fillRect(x + k, y, 1, s);
				}
				for (let k = 0; k < 50; k++) {
					g.fillStyle = wash(r, 0.25);
					g.fillRect(x + r() * s, y + r() * s, 1.5, 1.5);
				}
			}
		g.fillStyle = 'rgba(0,0,0,0.22)';
		for (let i = 0; i <= n; i++) {
			g.fillRect(i * s - 0.5, 0, 1, w);
			g.fillRect(0, i * s - 0.5, w, 1);
		}
	});

/** Roller-painted plaster: a flat colour with faint, soft mottling. */
export const paintTex = (color: string, seed: number): Texture =>
	once(`paint${color}${seed}`, () =>
		paint(256, 256, (g, w, h) => {
			const r = rng(seed);
			g.fillStyle = color;
			g.fillRect(0, 0, w, h);
			for (let i = 0; i < 60; i++) {
				const [x, y, rad] = [r() * w, r() * h, 10 + r() * 40];
				const grad = g.createRadialGradient(x, y, 0, x, y, rad);
				const c = r() < 0.5 ? '255,255,255' : '0,0,0';
				grad.addColorStop(0, `rgba(${c},0.035)`);
				grad.addColorStop(1, `rgba(${c},0)`);
				g.fillStyle = grad;
				g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
			}
		})
	);

/** Vertical timber slats (`n` per repeat) over a dark gap, each slat a shade off with fine grain. */
export const slats = (slat: string, gap: string, n: number, seed: number): Texture =>
	once(`slats${slat}${gap}${n}${seed}`, () =>
		paint(256, 256, (g, w, h) => {
			const r = rng(seed);
			const s = w / n;
			g.fillStyle = gap;
			g.fillRect(0, 0, w, h);
			for (let i = 0; i < n; i++) {
				const x = i * s + 2;
				g.fillStyle = slat;
				g.fillRect(x, 0, s - 4, h);
				g.fillStyle = wash(r, 0.12);
				g.fillRect(x, 0, s - 4, h);
				for (let k = 0; k < 5; k++) {
					g.fillStyle = 'rgba(60,30,10,0.12)';
					g.fillRect(x + r() * (s - 5), 0, 0.8, h);
				}
				g.fillStyle = 'rgba(255,255,255,0.18)';
				g.fillRect(x, 0, 1.2, h);
			}
		})
	);

/** Terrazzo: a coloured ground scattered with seeded chips of marble in a few colours. */
export const terrazzo = (ground: string, chips: string[], seed: number): Texture =>
	paint(512, 512, (g, w, h) => {
		const r = rng(seed);
		g.fillStyle = ground;
		g.fillRect(0, 0, w, h);
		for (let i = 0; i < 1400; i++) {
			const [x, y, s] = [r() * w, r() * h, 1.5 + r() * r() * 9];
			g.fillStyle = chips[Math.floor(r() * chips.length)];
			g.beginPath();
			const k = 3 + Math.floor(r() * 3);
			for (let j = 0; j < k; j++) {
				const a = (j / k) * TAU + r() * 0.8;
				const d = s * (0.6 + r() * 0.5);
				g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
			}
			g.fill();
		}
	});

/** A green self-healing cutting mat: a fine grid, heavier lines every fourth, a few knife scores. */
export const cuttingMat = (): Texture =>
	paint(512, 512, (g, w) => {
		const r = rng(4417);
		g.fillStyle = '#2c5446';
		g.fillRect(0, 0, w, w);
		for (let i = 0; i < 16; i++) {
			const major = i % 4 === 0;
			g.fillStyle = major ? 'rgba(214,236,222,0.55)' : 'rgba(214,236,222,0.2)';
			const t = major ? 2 : 1;
			g.fillRect(i * 32, 0, t, w);
			g.fillRect(0, i * 32, w, t);
		}
		g.strokeStyle = 'rgba(190,220,205,0.14)';
		g.lineWidth = 0.8;
		for (let i = 0; i < 14; i++) {
			const [x, y, a, l] = [r() * w, r() * w, r() * TAU, 30 + r() * 120];
			g.beginPath();
			g.moveTo(x, y);
			g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
			g.stroke();
		}
	});

/** A mid-century wool rug: a field with a cream border and rows of arches and dots. */
export const midRug = (field: string, a: string, b: string, cream: string): Texture =>
	paint(512, 384, (g, w, h) => {
		g.fillStyle = cream;
		g.fillRect(0, 0, w, h);
		g.fillStyle = field;
		g.fillRect(22, 22, w - 44, h - 44);
		const cols = 6;
		const rows = 4;
		const cw = (w - 80) / cols;
		const ch = (h - 80) / rows;
		for (let i = 0; i < cols; i++)
			for (let j = 0; j < rows; j++) {
				const cx = 40 + (i + 0.5) * cw;
				const cy = 40 + (j + 0.5) * ch;
				g.fillStyle = (i + j) % 2 ? a : b;
				g.beginPath();
				g.arc(cx, cy + ch * 0.25, cw * 0.36, Math.PI, TAU);
				g.fill();
				g.fillStyle = cream;
				g.beginPath();
				g.arc(cx, cy + ch * 0.25, cw * 0.14, Math.PI, TAU);
				g.fill();
				g.beginPath();
				g.arc(cx, cy - ch * 0.3, 4, 0, TAU);
				g.fill();
			}
		const r = rng(77);
		for (let i = 0; i < 3000; i++) {
			g.fillStyle = wash(r, 0.12);
			g.fillRect(r() * w, r() * h, 1.5, 1.5);
		}
	});

/**
 * The meeting-room whiteboard after a heated session: an org chart of six boxes in blue marker,
 * one circled in red with a question mark, an arrow, and grey half-erased smears.
 */
export const whiteboardArt = (): Texture =>
	once('whiteboard', () =>
		paint(320, 200, (g, w, h) => {
			g.fillStyle = '#f6f6f2';
			g.fillRect(0, 0, w, h);
			const r = rng(2024);
			for (let i = 0; i < 7; i++) {
				g.strokeStyle = `rgba(120,130,140,${0.08 + r() * 0.1})`;
				g.lineWidth = 12 + r() * 14;
				g.lineCap = 'round';
				g.beginPath();
				const [x, y] = [r() * w, r() * h];
				g.moveTo(x, y);
				g.quadraticCurveTo(x + 30, y - 20 + r() * 40, x + 60 + r() * 60, y + r() * 20);
				g.stroke();
			}
			g.strokeStyle = '#2a4ea0';
			g.lineWidth = 2.5;
			const box = (x: number, y: number): void => g.strokeRect(x - 18, y - 10, 36, 20);
			box(160, 36);
			for (const x of [70, 160, 250]) {
				box(x, 100);
				g.beginPath();
				g.moveTo(160, 46);
				g.lineTo(x, 90);
				g.stroke();
			}
			box(110, 160);
			box(210, 160);
			g.strokeStyle = '#d03a2a';
			g.lineWidth = 3;
			g.beginPath();
			g.ellipse(250, 100, 32, 20, -0.1, 0, TAU);
			g.stroke();
			g.beginPath();
			g.moveTo(290, 160);
			g.quadraticCurveTo(300, 120, 272, 112);
			g.stroke();
			g.fillStyle = '#d03a2a';
			g.font = 'bold 34px sans-serif';
			g.fillText('?', 282, 190);
		})
	);

/** A cork notice board with pinned notes in a few colours, each with a pin. */
export const corkArt = (): Texture =>
	once('cork', () =>
		paint(256, 192, (g, w, h) => {
			const r = rng(808);
			g.fillStyle = '#b98a56';
			g.fillRect(0, 0, w, h);
			for (let i = 0; i < 2500; i++) {
				g.fillStyle = wash(r, 0.3);
				g.fillRect(r() * w, r() * h, 1.5, 1.5);
			}
			const notes = ['#f4e27a', '#f4a6b4', '#9fd0e8', '#f7f3ea', '#b8e0a0', '#f4e27a'];
			for (const [i, c] of notes.entries()) {
				const x = 20 + (i % 3) * 78 + r() * 14;
				const y = 18 + Math.floor(i / 3) * 86 + r() * 12;
				g.save();
				g.translate(x + 28, y + 30);
				g.rotate((r() - 0.5) * 0.3);
				g.fillStyle = 'rgba(0,0,0,0.2)';
				g.fillRect(-26, -26, 58, 60);
				g.fillStyle = c;
				g.fillRect(-28, -30, 56, 60);
				g.fillStyle = 'rgba(40,40,60,0.45)';
				for (let k = 0; k < 4; k++) g.fillRect(-20, -16 + k * 10, 30 + r() * 10, 2);
				g.fillStyle = ['#d03a2a', '#2a4ea0', '#2f8a3a'][i % 3];
				g.beginPath();
				g.arc(0, -24, 4, 0, TAU);
				g.fill();
				g.restore();
			}
		})
	);

/** A screen: a dark app with a header bar, spreadsheet rows and a small bar chart. */
export const screenArt = (): Texture =>
	once('screen', () =>
		paint(256, 160, (g, w, h) => {
			const r = rng(31337);
			g.fillStyle = '#122236';
			g.fillRect(0, 0, w, h);
			g.fillStyle = '#2b5f8f';
			g.fillRect(0, 0, w, 16);
			g.fillStyle = 'rgba(220,235,255,0.35)';
			for (let i = 0; i < 9; i++) {
				g.fillRect(10, 26 + i * 13, 60 + r() * 50, 4);
				g.fillRect(130, 26 + i * 13, 20 + r() * 20, 4);
			}
			const bars = ['#3fc1b0', '#f08a5d', '#f2c14e', '#3fc1b0', '#f08a5d'];
			for (const [i, c] of bars.entries()) {
				const bh = 20 + r() * 60;
				g.fillStyle = c;
				g.fillRect(176 + i * 14, h - 14 - bh, 10, bh);
			}
		})
	);

/** A mid-century abstract print: a cream sheet with a sun, a half-moon and a few bars. */
export const printArt = (seed: number, colors: string[]): Texture =>
	once(`print${seed}`, () =>
		paint(128, 160, (g, w, h) => {
			const r = rng(seed);
			const pick = (): string => colors[Math.floor(r() * colors.length)];
			g.fillStyle = '#f1e8d6';
			g.fillRect(0, 0, w, h);
			g.fillStyle = pick();
			g.beginPath();
			g.arc(w * (0.3 + r() * 0.4), h * (0.25 + r() * 0.2), 22 + r() * 14, 0, TAU);
			g.fill();
			g.fillStyle = pick();
			g.beginPath();
			g.arc(w * 0.5, h * 0.72, 40, Math.PI, TAU);
			g.fill();
			for (let i = 0; i < 3; i++) {
				g.fillStyle = pick();
				g.fillRect(14 + i * 34, h * 0.78, 22, 6 + r() * 20);
			}
		})
	);

/** Brushed steel (legs, sinks, laptops, the coffee machine). */
export const steel = (): Material =>
	mat('steel', () => new MeshPhysicalMaterial({ color: '#b9bec3', metalness: 1, roughness: 0.36 }));

/** A lit screen: near-black glass with the UI as an emissive map (it feeds the bloom at night). */
export const screen = (): Material =>
	mat(
		'screen',
		() =>
			new MeshPhysicalMaterial({
				color: '#05080c',
				emissive: '#ffffff',
				emissiveMap: screenArt(),
				emissiveIntensity: 1.15,
				roughness: 0.25,
				clearcoat: 1,
				clearcoatRoughness: 0.05
			})
	);
