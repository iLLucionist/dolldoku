/**
 * SPIKE-002 round 4 (throwaway): the office theme's canvas textures and its few own materials.
 * Real-material miniature finishes: carpet tiles with nap laid quarter-turned, roller-painted walls,
 * a timber slat band, terrazzo, a self-healing cutting mat under the model, a mid-century rug, a
 * half-erased whiteboard, a cork board, a screen UI and abstract prints; and for the more varied
 * office: white brick, Panton orbs, grasscloth, glazing, a dusk skyline, the crashing revenue chart,
 * a vending window, a mood board, desk photos, moss, the studio logo and a scale rule. All seeded
 * (no `Math.random`).
 */
import { DoubleSide, MeshPhysicalMaterial, type Material, type Texture } from 'three';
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
 * The meeting-room whiteboard after a heated session, edge to edge: an org chart in blue marker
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
			// org chart, top left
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
			// the floor plan of the house: four rooms, an X, a dotted route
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
			// a timeline of the evening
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
			// a sketched chart going down, and the question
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

// ---------------------------------------------------------------------------------------------
// Round 4b: the more varied office (wall finishes, screens, signs, the model-maker's bench)
// ---------------------------------------------------------------------------------------------

/** Painted white brick (the open plan's converted-warehouse walls): a running bond over grey mortar. */
export const whiteBrick = (): Texture =>
	once('whitebrick', () =>
		paint(256, 256, (g, w, h) => {
			const r = rng(612);
			g.fillStyle = '#bdb6aa';
			g.fillRect(0, 0, w, h);
			const rows = 12;
			const cols = 4;
			const bh = h / rows;
			const bw = w / cols;
			for (let j = 0; j < rows; j++)
				for (let i = -1; i < cols; i++) {
					const x = i * bw + (j % 2 ? bw / 2 : 0);
					const v = 232 + Math.floor(r() * 18);
					g.fillStyle = `rgb(${v},${v - 4},${v - 11})`;
					g.fillRect(x + 1.5, j * bh + 1.5, bw - 3, bh - 3);
					for (let k = 0; k < 6; k++) {
						g.fillStyle = wash(r, 0.1);
						g.fillRect(x + r() * bw, j * bh + r() * bh, 2 + r() * 6, 1.5);
					}
					// paint pooled in the bottom edge of each brick
					g.fillStyle = 'rgba(0,0,0,0.06)';
					g.fillRect(x + 1.5, j * bh + bh - 4, bw - 3, 2.5);
				}
		})
	);

/** Seventies orbs after Verner Panton: concentric circles in a 2 × 2 repeat, colours swapped per orb. */
export const orbs = (ground: string, rings: string[]): Texture =>
	once(`orbs${ground}${rings.join()}`, () =>
		paint(256, 256, (g, w) => {
			g.fillStyle = ground;
			g.fillRect(0, 0, w, w);
			const s = w / 2;
			for (let i = 0; i < 2; i++)
				for (let j = 0; j < 2; j++) {
					const [cx, cy] = [(i + 0.5) * s, (j + 0.5) * s];
					const turn = (i + j) % 2;
					for (let k = 0; k < 4; k++) {
						g.fillStyle = rings[(k + turn * 2) % rings.length];
						g.beginPath();
						g.arc(cx, cy, s * (0.46 - k * 0.11), 0, TAU);
						g.fill();
					}
				}
			const r = rng(70);
			for (let i = 0; i < 900; i++) {
				g.fillStyle = wash(r, 0.08);
				g.fillRect(r() * w, r() * w, 2, 2);
			}
		})
	);

/** Grasscloth: a colour woven with fine horizontal slubs, darker and lighter. */
export const grasscloth = (color: string, seed: number): Texture =>
	once(`grass${color}${seed}`, () =>
		paint(256, 256, (g, w, h) => {
			const r = rng(seed);
			g.fillStyle = color;
			g.fillRect(0, 0, w, h);
			for (let y = 0; y < h; y += 1.5) {
				g.fillStyle = wash(r, 0.16);
				g.fillRect(0, y, w, 1);
			}
			for (let i = 0; i < 160; i++) {
				g.fillStyle = wash(r, 0.25);
				g.fillRect(r() * w, r() * h, 10 + r() * 50, 1.2);
			}
			g.fillStyle = 'rgba(0,0,0,0.12)';
			for (let x = 0; x < w; x += w / 2) g.fillRect(x, 0, 1, h);
		})
	);

/** Glazed partitions: pale glass with soft diagonal reflections, black mullions and a dotted band. */
export const glazing = (): Texture =>
	once('glazing', () =>
		paint(256, 256, (g, w, h) => {
			const grad = g.createLinearGradient(0, 0, w, h);
			grad.addColorStop(0, '#c9d8de');
			grad.addColorStop(0.5, '#dfe9ec');
			grad.addColorStop(1, '#bccdd4');
			g.fillStyle = grad;
			g.fillRect(0, 0, w, h);
			g.fillStyle = 'rgba(255,255,255,0.35)';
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
			g.fillStyle = 'rgba(255,255,255,0.75)';
			for (let x = 6; x < w; x += 10) {
				g.beginPath();
				g.arc(x, h * 0.55, 2.5, 0, TAU);
				g.fill();
			}
			g.fillStyle = '#26282b';
			g.fillRect(0, 0, 6, h);
			g.fillRect(w - 3, 0, 3, h);
		})
	);

/** A city at dusk through a picture window: a peach-to-ink sky, towers in two layers, lit windows. */
export const skyline = (): Texture =>
	once('skyline', () =>
		paint(512, 256, (g, w, h) => {
			const r = rng(1999);
			const sky = g.createLinearGradient(0, 0, 0, h);
			sky.addColorStop(0, '#34497a');
			sky.addColorStop(0.55, '#c98a86');
			sky.addColorStop(0.85, '#f4c48e');
			sky.addColorStop(1, '#f8dcae');
			g.fillStyle = sky;
			g.fillRect(0, 0, w, h);
			const towers = (n: number, color: string, hMin: number, hMax: number, lit: number): void => {
				let x = -10;
				for (let i = 0; i < n && x < w; i++) {
					const bw = 18 + r() * 40;
					const bh = hMin + r() * (hMax - hMin);
					g.fillStyle = color;
					g.fillRect(x, h - bh, bw, bh);
					if (r() < 0.25) g.fillRect(x + bw * 0.45, h - bh - 18, 2, 18);
					for (let yy = h - bh + 6; yy < h - 4; yy += 7)
						for (let xx = x + 3; xx < x + bw - 4; xx += 6)
							if (r() < lit) {
								g.fillStyle = r() < 0.8 ? '#ffd58a' : '#bfe0ff';
								g.fillRect(xx, yy, 3, 3);
							}
					x += bw + r() * 6;
				}
			};
			towers(30, '#7a7fa4', 60, 170, 0.1);
			towers(30, '#2b3150', 30, 120, 0.32);
		})
	);

/**
 * The meeting-room screen: the quarterly revenue chart, a line climbing for three quarters and then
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

/** A lit vending-machine window: five shelves of snacks and cans on coils, price tags under them. */
export const vendingArt = (): Texture =>
	once('vending', () =>
		paint(192, 320, (g, w, h) => {
			const r = rng(404);
			g.fillStyle = '#202630';
			g.fillRect(0, 0, w, h);
			const colors = ['#e0674a', '#f2c14e', '#3fc1b0', '#d94a8a', '#4a7ad9', '#f6efe0', '#8ac44a'];
			for (let row = 0; row < 5; row++) {
				const y = 14 + row * 60;
				for (let i = 0; i < 4; i++) {
					const c = colors[Math.floor(r() * colors.length)];
					const x = 10 + i * 45;
					g.fillStyle = c;
					if (row < 2) g.fillRect(x + 6, y + 8, 22, 38);
					else {
						g.beginPath();
						g.roundRect(x + 2, y + 18, 34, 28, 5);
						g.fill();
					}
					g.fillStyle = 'rgba(255,255,255,0.35)';
					g.fillRect(x + 8, y + 12, 3, 28);
				}
				g.fillStyle = '#9aa4b0';
				g.fillRect(4, y + 48, w - 8, 3);
				g.fillStyle = '#f4f1e8';
				for (let i = 0; i < 4; i++) g.fillRect(14 + i * 45, y + 52, 14, 4);
			}
			const glare = g.createLinearGradient(0, 0, w, 0);
			glare.addColorStop(0, 'rgba(255,255,255,0.16)');
			glare.addColorStop(0.3, 'rgba(255,255,255,0)');
			g.fillStyle = glare;
			g.fillRect(0, 0, w, h);
		})
	);

/** The open plan's mood board: pinned photos, colour swatches, a sketch and a yarn line between pins. */
export const moodArt = (): Texture =>
	once('mood', () =>
		paint(320, 200, (g, w, h) => {
			const r = rng(515);
			g.fillStyle = '#efe9dc';
			g.fillRect(0, 0, w, h);
			const swatch = ['#e0674a', '#2f8a86', '#d9a23a', '#2c3e66', '#d98f86', '#6f7a2e'];
			for (const [i, c] of swatch.entries()) {
				g.fillStyle = c;
				g.fillRect(16 + i * 22, 14, 18, 52);
			}
			const photo = (x: number, y: number, pw: number, ph: number, a: string, b: string): void => {
				g.save();
				g.translate(x, y);
				g.rotate((r() - 0.5) * 0.2);
				g.fillStyle = 'rgba(0,0,0,0.18)';
				g.fillRect(-pw / 2 + 3, -ph / 2 + 3, pw, ph);
				g.fillStyle = '#ffffff';
				g.fillRect(-pw / 2, -ph / 2, pw, ph);
				g.fillStyle = a;
				g.fillRect(-pw / 2 + 4, -ph / 2 + 4, pw - 8, ph * 0.5);
				g.fillStyle = b;
				g.fillRect(-pw / 2 + 4, -ph / 2 + 4 + ph * 0.5, pw - 8, ph * 0.5 - 12);
				g.restore();
			};
			photo(190, 50, 70, 56, '#9fc4e0', '#c49a5a');
			photo(270, 70, 56, 70, '#f2c9a0', '#3f6e5a');
			photo(70, 130, 80, 60, '#d9e4ea', '#6a8a9a');
			photo(250, 150, 66, 52, '#f4d27a', '#e0674a');
			g.strokeStyle = '#2a2c30';
			g.lineWidth = 1.5;
			g.strokeRect(130, 100, 70, 70);
			g.beginPath();
			g.moveTo(130, 140);
			g.lineTo(170, 140);
			g.lineTo(170, 170);
			g.moveTo(150, 100);
			g.lineTo(150, 125);
			g.stroke();
			g.strokeStyle = '#d03a2a';
			g.lineWidth = 1.2;
			g.beginPath();
			g.moveTo(190, 30);
			g.lineTo(150, 110);
			g.lineTo(250, 130);
			g.stroke();
			for (const [x, y] of [
				[190, 30],
				[150, 110],
				[250, 130],
				[70, 104],
				[270, 40]
			]) {
				g.fillStyle = '#d03a2a';
				g.beginPath();
				g.arc(x, y, 3.5, 0, TAU);
				g.fill();
			}
		})
	);

/** A tiny photograph for a desk frame: a sky, a horizon and two or three people (seeded). */
export const photoArt = (seed: number): Texture =>
	once(`photo${seed}`, () =>
		paint(64, 80, (g, w, h) => {
			const r = rng(seed);
			const skies = ['#9fc4e0', '#f2c9a0', '#cfe0d0', '#e0b0a8'];
			const grounds = ['#c49a5a', '#3f6e5a', '#6a8a9a', '#e9d6a0'];
			g.fillStyle = skies[Math.floor(r() * 4)];
			g.fillRect(0, 0, w, h);
			g.fillStyle = grounds[Math.floor(r() * 4)];
			g.fillRect(0, h * 0.6, w, h * 0.4);
			const n = 2 + Math.floor(r() * 2);
			for (let i = 0; i < n; i++) {
				const x = w * (0.25 + (i / n) * 0.55);
				g.fillStyle = ['#e0674a', '#2c3e66', '#d9a23a', '#2f8a86'][Math.floor(r() * 4)];
				g.fillRect(x - 6, h * 0.42, 12, 26);
				g.fillStyle = '#f1c7a5';
				g.beginPath();
				g.arc(x, h * 0.36, 6, 0, TAU);
				g.fill();
			}
		})
	);

/** Moss for the plant wall's backing: a deep green with lighter tufts. */
export const mossArt = (): Texture =>
	once('moss', () =>
		paint(128, 128, (g, w) => {
			const r = rng(88);
			g.fillStyle = '#3a5a2a';
			g.fillRect(0, 0, w, w);
			for (let i = 0; i < 700; i++) {
				g.fillStyle = ['#4f7a34', '#2e4a22', '#6a8f3a', '#3f6a2c'][Math.floor(r() * 4)];
				g.beginPath();
				g.arc(r() * w, r() * w, 1 + r() * 3, 0, TAU);
				g.fill();
			}
		})
	);

/** The studio's logo on a cream roundel: FIKA & CO in a dark green serif, a rule above and below. */
export const logoArt = (): Texture =>
	once('logo', () =>
		paint(256, 256, (g, w) => {
			g.fillStyle = '#f1e8d6';
			g.fillRect(0, 0, w, w);
			g.fillStyle = '#1f3a2e';
			g.textAlign = 'center';
			g.textBaseline = 'middle';
			g.font = 'bold 54px Georgia, serif';
			g.fillText('FIKA', w / 2, w / 2 - 22);
			g.font = 'italic 34px Georgia, serif';
			g.fillText('& co.', w / 2, w / 2 + 28);
			g.fillRect(w * 0.3, w * 0.25, w * 0.4, 3);
			g.fillRect(w * 0.3, w * 0.75, w * 0.4, 3);
		})
	);

/** A triangular architect's scale rule face: pale aluminium, black ticks and numbers every ten. */
export const rulerArt = (): Texture =>
	once('ruler', () =>
		paint(512, 48, (g, w, h) => {
			g.fillStyle = '#e4e6e3';
			g.fillRect(0, 0, w, h);
			g.fillStyle = '#1e1f22';
			g.font = '10px sans-serif';
			for (let i = 0; i * 5 < w; i++) {
				const x = 6 + i * 5;
				const long = i % 10 === 0;
				g.fillRect(x, 0, 1, long ? 18 : i % 5 === 0 ? 12 : 7);
				if (long) g.fillText(String(i / 10), x + 2, 30);
			}
			g.fillStyle = '#c4352a';
			g.fillText('1:50', w - 40, 42);
		})
	);

/** A paint-chip fan's colours, one chip per entry. */
export const CHIPS = ['#e0674a', '#d98f86', '#d9a23a', '#6f7a2e', '#2f8a86', '#2c3e66', '#5b3520'];

/** A lit display: near-black glass with `art` as its emissive picture (screens, the vending window). */
export const lit = (key: string, art: () => Texture, intensity = 1.15): Material =>
	mat(
		`lit${key}`,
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

/** Brushed steel (legs, sinks, laptops, the coffee machine). */
export const steel = (): Material =>
	mat('steel', () => new MeshPhysicalMaterial({ color: '#b9bec3', metalness: 1, roughness: 0.36 }));

/** A lit screen: near-black glass with the UI as an emissive map (it feeds the bloom at night). */
export const screen = (): Material => lit('screen', screenArt);
