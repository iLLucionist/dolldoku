/**
 * SPIKE-002 round 4 (throwaway): the Christmas garden's canvas textures and its few own materials,
 * all seeded (`rng`, never `Math.random`): clipped yew and holly hedges (the holly behind black iron
 * railings), white palings, the fir grove's needle litter with patches of snow, snow-dusted quarry
 * tiles, the pond's black ice with skate scratches inside a snowy bank, the lawn's snow with snow
 * angels, sled runs and old footprints, and cotton-wool snow felt for the table.
 *
 * Floor textures that are not tiled map like the top view: canvas x runs along +x, canvas y along +z.
 */
import { DoubleSide, type Material, MeshPhysicalMaterial, type Texture } from 'three';
import { fabric, painted } from './kit.ts';
import { paint, rng } from './textures.ts';

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

const textures = new Map<string, Texture>();
const materials = new Map<string, Material>();

/** Memoizes a texture for one build of the house. */
const once = (key: string, make: () => Texture): Texture =>
	textures.get(key) ?? textures.set(key, make()).get(key)!;

/** Memoizes a material for one build of the house. */
const mat = (key: string, make: () => Material): Material =>
	materials.get(key) ?? materials.set(key, make()).get(key)!;

/** Forgets the garden's shared textures and materials (call at the start of each house build). */
export const resetGarden = (): void => {
	textures.clear();
	materials.clear();
};

/** Draws at (x, y) and again across the tile's edges, so marks near an edge tile seamlessly. */
const wrapped = (
	w: number,
	h: number,
	x: number,
	y: number,
	draw: (x: number, y: number) => void
) => {
	for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) draw(x + dx, y + dy);
};

/** A soft round blot (radial gradient) of `color` (an "r,g,b" triple) at alpha `a`. */
const blot = (g: Ctx, x: number, y: number, rad: number, color: string, a: number): void => {
	const s = g.createRadialGradient(x, y, 0, x, y, rad);
	s.addColorStop(0, `rgba(${color},${a})`);
	s.addColorStop(1, `rgba(${color},0)`);
	g.fillStyle = s;
	g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
};

/** A footprint pair (left, right) at (x, y) heading at angle `a`: two small blue-grey ovals. */
const print = (g: Ctx, x: number, y: number, a: number, side: number, s = 1): void => {
	const ox = Math.cos(a + Math.PI / 2) * 5 * side * s;
	const oy = Math.sin(a + Math.PI / 2) * 5 * side * s;
	g.fillStyle = 'rgba(120,140,170,0.45)';
	g.beginPath();
	g.ellipse(x + ox, y + oy, 6 * s, 3 * s, a, 0, TAU);
	g.fill();
};

// ---------------------------------------------------------------------------------------------
// Boundaries (wall "paper"): vertically even, since the low walls show only part of a repeat
// ---------------------------------------------------------------------------------------------

/** Clipped hedge leaves: dense small leaves in three shades, optional berries, a dusting of snow. */
const drawHedge = (
	g: Ctx,
	w: number,
	h: number,
	shades: [string, string, string],
	seed: number,
	berries?: string
): void => {
	const r = rng(seed);
	g.fillStyle = shades[0];
	g.fillRect(0, 0, w, h);
	for (let i = 0; i < 1600; i++) {
		const [x, y] = [r() * w, r() * h];
		const c = shades[r() < 0.55 ? 1 : 2];
		const a = r() * TAU;
		const len = 3 + r() * 4;
		wrapped(w, h, x, y, (px, py) => {
			g.fillStyle = c;
			g.beginPath();
			g.ellipse(px, py, len, len * 0.45, a, 0, TAU);
			g.fill();
		});
	}
	// dark pockets between the clipped shoots
	for (let i = 0; i < 70; i++)
		wrapped(w, h, r() * w, r() * h, (x, y) => blot(g, x, y, 6 + r() * 10, '0,10,4', 0.35));
	if (berries)
		for (let i = 0; i < 60; i++)
			wrapped(w, h, r() * w, r() * h, (x, y) => {
				g.fillStyle = berries;
				for (const [dx, dy] of [
					[0, 0],
					[3, 1],
					[1, 3]
				]) {
					g.beginPath();
					g.arc(x + dx, y + dy, 1.8, 0, TAU);
					g.fill();
				}
			});
	// a dusting of snow caught in the leaves
	g.fillStyle = 'rgba(240,246,255,0.7)';
	for (let i = 0; i < 180; i++) g.fillRect(r() * w, r() * h, 1.5 + r() * 2, 1 + r());
};

/** A clipped yew hedge: near-black green, the fir grove's boundary. */
export const yewHedge = (): Texture =>
	once('yew', () =>
		paint(256, 256, (g, w, h) => drawHedge(g, w, h, ['#142a1c', '#1f3d29', '#2c5236'], 11))
	);

/** A holly hedge with red berries behind black iron railings: the frozen pond's boundary. */
export const hollyRailings = (): Texture =>
	once('holly', () =>
		paint(256, 256, (g, w, h) => {
			drawHedge(g, w, h, ['#173322', '#24503a', '#3a6e4a'], 12, '#c41e24');
			// eight bars a repeat, each with a lit edge
			const n = 8;
			for (let i = 0; i < n; i++) {
				const x = (i + 0.5) * (w / n);
				g.fillStyle = '#121214';
				g.fillRect(x - 3, 0, 6, h);
				g.fillStyle = 'rgba(200,210,230,0.35)';
				g.fillRect(x - 2, 0, 1.2, h);
			}
		})
	);

/** White palings over a dark green gap, a little weathered: the snowman lawn's boundary. */
export const palings = (): Texture =>
	once('palings', () =>
		paint(256, 256, (g, w, h) => {
			const r = rng(13);
			g.fillStyle = '#1c3324';
			g.fillRect(0, 0, w, h);
			const n = 6;
			const bw = w / n;
			for (let i = 0; i < n; i++) {
				const x = i * bw + 5;
				const t = r();
				g.fillStyle = `hsl(${40 + t * 10},${14 + t * 8}%,${86 + t * 6}%)`;
				g.fillRect(x, 0, bw - 10, h);
				// rounded edges and a little grain
				const s = g.createLinearGradient(x, 0, x + bw - 10, 0);
				s.addColorStop(0, 'rgba(60,70,90,0.25)');
				s.addColorStop(0.25, 'rgba(0,0,0,0)');
				s.addColorStop(0.8, 'rgba(0,0,0,0)');
				s.addColorStop(1, 'rgba(60,70,90,0.35)');
				g.fillStyle = s;
				g.fillRect(x, 0, bw - 10, h);
				g.strokeStyle = 'rgba(120,110,90,0.18)';
				for (let k = 0; k < 4; k++) {
					const gx = x + 4 + r() * (bw - 18);
					g.beginPath();
					g.moveTo(gx, 0);
					g.lineTo(gx + (r() - 0.5) * 3, h);
					g.stroke();
				}
			}
			// two rails behind the boards' gaps
			g.fillStyle = 'rgba(0,0,0,0.25)';
			for (const y of [h * 0.25, h * 0.75]) g.fillRect(0, y - 4, w, 8);
		})
	);

// ---------------------------------------------------------------------------------------------
// Ground
// ---------------------------------------------------------------------------------------------

/** The fir grove: dark earth under needle litter, cones, and thin patches of snow between the trees. */
export const needleLitter = (): Texture =>
	once('needles', () =>
		paint(512, 512, (g, w, h) => {
			const r = rng(21);
			g.fillStyle = '#2e2a1f';
			g.fillRect(0, 0, w, h);
			for (let i = 0; i < 60; i++)
				wrapped(w, h, r() * w, r() * h, (x, y) =>
					blot(g, x, y, 20 + r() * 50, r() < 0.5 ? '20,30,18' : '70,52,30', 0.35)
				);
			// needles: short strokes in rust, olive and dark green
			for (let i = 0; i < 2600; i++) {
				const [x, y] = [r() * w, r() * h];
				const a = r() * TAU;
				const l = 4 + r() * 6;
				g.strokeStyle = ['#6a4a26', '#4a4a26', '#24402a', '#7a5a30'][Math.floor(r() * 4)];
				g.lineWidth = 1;
				g.beginPath();
				g.moveTo(x, y);
				g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
				g.stroke();
			}
			// cones
			for (let i = 0; i < 18; i++) {
				const [x, y] = [r() * w, r() * h];
				g.fillStyle = '#5a3a1e';
				g.beginPath();
				g.ellipse(x, y, 6, 3.5, r() * TAU, 0, TAU);
				g.fill();
			}
			// thin snow in patches, never a full cover: the grove stays the dark area
			for (let i = 0; i < 26; i++)
				wrapped(w, h, r() * w, r() * h, (x, y) =>
					blot(g, x, y, 18 + r() * 34, '226,234,244', 0.45 + r() * 0.2)
				);
			g.fillStyle = 'rgba(235,242,250,0.6)';
			for (let i = 0; i < 500; i++) g.fillRect(r() * w, r() * h, 1.5, 1.5);
		})
	);

/** Terracotta quarry tiles, `n` a side, warm and uneven, with snow dusted into the joints and corners. */
export const quarryTiles = (n = 6): Texture =>
	once(`quarry${n}`, () =>
		paint(512, 512, (g, w, h) => {
			const r = rng(31);
			g.fillStyle = '#d9d2c6';
			g.fillRect(0, 0, w, h);
			const s = w / n;
			for (let i = 0; i < n; i++)
				for (let j = 0; j < n; j++) {
					const t = r();
					g.fillStyle = `hsl(${12 + t * 10},${48 + t * 14}%,${36 + t * 12}%)`;
					g.fillRect(i * s + 3, j * s + 3, s - 6, s - 6);
					for (let k = 0; k < 6; k++)
						blot(g, i * s + r() * s, j * s + r() * s, 8 + r() * 16, '60,20,8', 0.12);
				}
			// snow blown into drifts across the tiles
			for (let i = 0; i < 22; i++)
				wrapped(w, h, r() * w, r() * h, (x, y) =>
					blot(g, x, y, 14 + r() * 30, '238,243,250', 0.55)
				);
			g.fillStyle = 'rgba(240,245,252,0.7)';
			for (let i = 0; i < 400; i++) g.fillRect(r() * w, r() * h, 1.5, 1.5);
		})
	);

/**
 * The frozen pond for the whole 2 × 2 area: a snowy bank with an irregular shore, black-teal ice
 * with trapped bubbles, white skate scratches in loops and figure-eights, and a few hairline cracks.
 */
export const pondIce = (): Texture =>
	once('pond', () =>
		paint(512, 512, (g, w, h) => {
			const r = rng(41);
			// the bank
			g.fillStyle = '#e8eef5';
			g.fillRect(0, 0, w, h);
			for (let i = 0; i < 40; i++) blot(g, r() * w, r() * h, 20 + r() * 40, '150,170,200', 0.18);
			// the ice: an irregular rounded shore
			const k = [r(), r(), r()];
			const shore = (a: number): number =>
				0.41 + 0.035 * Math.sin(a * 3 + k[0] * 6) + 0.025 * Math.sin(a * 5 + k[1] * 6);
			g.beginPath();
			for (let i = 0; i <= 60; i++) {
				const a = (i / 60) * TAU;
				const rr = shore(a) * w;
				g.lineTo(w / 2 + Math.cos(a) * rr, h / 2 + Math.sin(a) * rr);
			}
			g.closePath();
			const ice = g.createRadialGradient(w * 0.45, h * 0.45, 10, w / 2, h / 2, w * 0.45);
			ice.addColorStop(0, '#2a5568');
			ice.addColorStop(0.7, '#36667c');
			ice.addColorStop(1, '#8fb4c8');
			g.fillStyle = ice;
			g.fill();
			g.save();
			g.clip();
			// bubbles and frost flowers in the ice
			for (let i = 0; i < 120; i++) {
				g.fillStyle = `rgba(220,240,255,${(0.15 + r() * 0.3).toFixed(2)})`;
				g.beginPath();
				g.arc(r() * w, r() * h, 0.8 + r() * 2.2, 0, TAU);
				g.fill();
			}
			// skate scratches: loops and figure-eights
			g.lineCap = 'round';
			for (let i = 0; i < 26; i++) {
				const [cx, cy] = [w * (0.25 + r() * 0.5), h * (0.25 + r() * 0.5)];
				const [rx, ry] = [30 + r() * 80, 18 + r() * 50];
				const rot = r() * TAU;
				const a0 = r() * TAU;
				g.strokeStyle = `rgba(235,245,255,${(0.25 + r() * 0.35).toFixed(2)})`;
				g.lineWidth = 0.8 + r() * 1.2;
				g.beginPath();
				g.ellipse(cx, cy, rx, ry, rot, a0, a0 + 2 + r() * 4);
				g.stroke();
			}
			// hairline cracks
			g.strokeStyle = 'rgba(230,240,255,0.55)';
			g.lineWidth = 0.8;
			for (let i = 0; i < 7; i++) {
				let [x, y] = [w * (0.2 + r() * 0.6), h * (0.2 + r() * 0.6)];
				g.beginPath();
				g.moveTo(x, y);
				for (let s = 0; s < 6; s++) {
					x += (r() - 0.5) * 40;
					y += (r() - 0.5) * 40;
					g.lineTo(x, y);
				}
				g.stroke();
			}
			g.restore();
			// a soft white rim where the snow meets the ice
			g.strokeStyle = 'rgba(245,250,255,0.8)';
			g.lineWidth = 6;
			g.beginPath();
			for (let i = 0; i <= 60; i++) {
				const a = (i / 60) * TAU;
				const rr = shore(a) * w;
				g.lineTo(w / 2 + Math.cos(a) * rr, h / 2 + Math.sin(a) * rr);
			}
			g.stroke();
		})
	);

/**
 * The snowman lawn for the whole 3 × 2 area: deep white snow with soft blue hollows, two snow
 * angels, the twin grooves of a sled run, and a few old trails of footprints crossing it.
 */
export const snowLawn = (): Texture =>
	once('lawn', () =>
		paint(512, 342, (g, w, h) => {
			const r = rng(51);
			g.fillStyle = '#eef3f9';
			g.fillRect(0, 0, w, h);
			for (let i = 0; i < 50; i++)
				blot(g, r() * w, r() * h, 20 + r() * 50, r() < 0.6 ? '170,188,214' : '255,255,255', 0.22);
			// snow angels: a body, a head, and the fanned wing and leg sweeps
			for (const [x, y, a] of [
				[w * 0.3, h * 0.3, 0.2],
				[w * 0.55, h * 0.72, -0.4]
			]) {
				g.save();
				g.translate(x, y);
				g.rotate(a);
				g.fillStyle = 'rgba(150,170,200,0.35)';
				for (const s of [-1, 1]) {
					g.beginPath();
					g.ellipse(s * 16, -6, 24, 10, s * 0.6, 0, TAU);
					g.fill();
					g.beginPath();
					g.ellipse(s * 8, 22, 9, 18, s * -0.3, 0, TAU);
					g.fill();
				}
				g.fillStyle = 'rgba(130,150,185,0.45)';
				g.beginPath();
				g.ellipse(0, 4, 10, 18, 0, 0, TAU);
				g.fill();
				g.beginPath();
				g.arc(0, -20, 8, 0, TAU);
				g.fill();
				g.restore();
			}
			// a sled run: two parallel grooves sweeping down the lawn
			g.strokeStyle = 'rgba(120,140,175,0.5)';
			g.lineWidth = 2.5;
			for (const o of [-7, 7]) {
				g.beginPath();
				g.moveTo(w * 0.05, h * 0.15 + o);
				g.bezierCurveTo(w * 0.4, h * 0.05 + o, w * 0.6, h * 0.55 + o, w * 0.95, h * 0.85 + o);
				g.stroke();
			}
			// old footprint trails
			for (let t = 0; t < 3; t++) {
				let [x, y] = [r() * w, r() < 0.5 ? 0 : h];
				let a = y === 0 ? Math.PI / 2 + (r() - 0.5) : -Math.PI / 2 + (r() - 0.5);
				for (let s = 0; s < 22; s++) {
					print(g, x, y, a, s % 2 ? 1 : -1, 0.8);
					a += (r() - 0.5) * 0.3;
					x += Math.cos(a) * 14;
					y += Math.sin(a) * 14;
				}
			}
			g.fillStyle = 'rgba(255,255,255,0.8)';
			for (let i = 0; i < 300; i++) g.fillRect(r() * w, r() * h, 1.2, 1.2);
		})
	);

/** Cotton-wool snow felt for the table round the garden, with faint footprints. */
export const snowFelt = (): Texture =>
	once('felt', () =>
		paint(256, 256, (g, w, h) => {
			const r = rng(61);
			g.fillStyle = '#e9eef4';
			g.fillRect(0, 0, w, h);
			for (let i = 0; i < 70; i++)
				wrapped(w, h, r() * w, r() * h, (x, y) =>
					blot(g, x, y, 10 + r() * 26, r() < 0.55 ? '255,255,255' : '168,184,206', 0.2)
				);
			g.fillStyle = 'rgba(255,255,255,0.9)';
			for (let i = 0; i < 200; i++) g.fillRect(r() * w, r() * h, 1, 1);
		})
	);

// ---------------------------------------------------------------------------------------------
// Materials
// ---------------------------------------------------------------------------------------------

/** Cotton-wool snow: matte with a soft sheen, like the batting snow of a shop-window display. */
export const snowMat = (): Material => fabric('#f0f4fa');

/** Snow in shadowed hollows and footprints: a little bluer and darker. */
export const hollowMat = (): Material => fabric('#b9c8dc');

/** Clear glass panes: faintly tinted, mostly transparent (no transmission: cheap). */
export const paneMat = (): Material =>
	mat(
		'pane',
		() =>
			new MeshPhysicalMaterial({
				color: '#d8eef4',
				roughness: 0.05,
				transparent: true,
				opacity: 0.22,
				depthWrite: false,
				side: DoubleSide
			})
	);

/** Glossy black-teal ice (lumps, shards) and open water. */
export const iceMat = (): Material =>
	mat(
		'ice',
		() =>
			new MeshPhysicalMaterial({
				color: '#9fc4d8',
				roughness: 0.08,
				clearcoat: 1,
				clearcoatRoughness: 0.04,
				transparent: true,
				opacity: 0.75
			})
	);

/** Dark open water in a hole in the ice. */
export const waterMat = (): Material => painted('#0c1e2a', undefined, 0.04);
