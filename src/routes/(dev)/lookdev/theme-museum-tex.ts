/**
 * SPIKE-011 (throwaway): the Victorian museum's canvas textures, all seeded (`rng`, never
 * `Math.random`): the fossil hall's buff-and-slate terracotta walls (after Waterhouse's Natural
 * History Museum), the Egyptian room's ochre paper with a frieze of glyphs and a lotus border, the
 * archive's distempered green, the curator's study damask; floors of grey marble slabs, sandstone
 * flags, scrubbed boards and oak parquet; Portland stone ashlar for the outside, the museum's polished
 * marble hall for the table, painted hieroglyph panels, a night-blue tomb ceiling with gold stars, a
 * glazed skylight, the museum's floor plan, and small exhibit cards.
 */
import type { Texture } from 'three';
import { paint, rng } from './textures.ts';

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

/** Fills the tile and sprinkles a faint seeded mottle over it (stone, plaster, card). */
const mottle = (g: Ctx, w: number, h: number, base: string, seed: number, n = 500, a = 0.05) => {
	const r = rng(seed);
	g.fillStyle = base;
	g.fillRect(0, 0, w, h);
	for (let i = 0; i < n; i++) {
		g.fillStyle = r() < 0.5 ? `rgba(0,0,0,${r() * a})` : `rgba(255,255,255,${r() * a})`;
		g.fillRect(r() * w, r() * h, 2 + r() * 8, 2 + r() * 8);
	}
};

/** A few wandering veins across a tile (marble). */
const veins = (g: Ctx, w: number, h: number, color: string, seed: number, n = 5): void => {
	const r = rng(seed);
	g.strokeStyle = color;
	for (let v = 0; v < n; v++) {
		let x = r() * w;
		let y = 0;
		g.globalAlpha = 0.2 + r() * 0.35;
		g.lineWidth = 0.5 + r() * 1.4;
		g.beginPath();
		g.moveTo(x, y);
		while (y < h) {
			x += (r() - 0.45) * 16;
			y += 6 + r() * 10;
			g.lineTo(x, y);
		}
		g.stroke();
	}
	g.globalAlpha = 1;
};

/**
 * The fossil hall's walls: buff terracotta blocks in courses, every third course a slate-blue band
 * with a moulded relief of ammonites and ferns (the Natural History Museum's terracotta).
 */
export const terracotta = (buff: string, band: string, relief: string): Texture =>
	paint(256, 256, (g, w, h) => {
		mottle(g, w, h, buff, 11, 400, 0.05);
		const course = h / 4;
		for (let i = 0; i < 4; i++) {
			const y = i * course;
			if (i === 1) {
				g.fillStyle = band;
				g.fillRect(0, y, w, course);
				g.strokeStyle = relief;
				g.fillStyle = relief;
				g.lineWidth = 2;
				// ammonites alternating with fern fronds
				for (let k = 0; k < 4; k++) {
					const cx = (k + 0.5) * (w / 4);
					const cy = y + course / 2;
					if (k % 2 === 0) {
						g.beginPath();
						for (let a = 0; a < TAU * 3; a += 0.2) {
							const rr = 3 + a * 2.6;
							g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
						}
						g.stroke();
					} else {
						g.beginPath();
						g.moveTo(cx, cy + 22);
						g.lineTo(cx, cy - 24);
						g.stroke();
						for (let j = 0; j < 6; j++) {
							const yy = cy + 18 - j * 7;
							for (const s of [-1, 1]) {
								g.beginPath();
								g.ellipse(cx + s * 7, yy - 2, 7 - j * 0.6, 2.2, s * -0.5, 0, TAU);
								g.fill();
							}
						}
					}
				}
			}
			// mortar lines and the joints between blocks (staggered course to course)
			g.fillStyle = 'rgba(90,60,40,0.35)';
			g.fillRect(0, y, w, 2);
			if (i !== 1) {
				const off = i % 2 ? w / 4 : 0;
				for (let x = off; x < w + 1; x += w / 2) g.fillRect(x % w, y, 2, course);
			}
		}
	});

/** The Egyptian room's paper: warm ochre with a frieze of glyphs between lotus-and-bud borders. */
export const egyptPaper = (ground: string, ink: string, accent: string): Texture =>
	paint(256, 256, (g, w, h) => {
		mottle(g, w, h, ground, 21, 350, 0.05);
		g.fillStyle = accent;
		// lotus and bud border along the top and a plain band below
		for (const y0 of [0, 186]) {
			g.fillRect(0, y0 + 26, w, 4);
			for (let k = 0; k < 8; k++) {
				const x = k * 32 + 16;
				g.beginPath();
				if (k % 2) g.ellipse(x, y0 + 16, 4, 9, 0, 0, TAU);
				else {
					g.moveTo(x, y0 + 26);
					g.lineTo(x - 10, y0 + 6);
					g.lineTo(x, y0 + 14);
					g.lineTo(x + 10, y0 + 6);
					g.closePath();
				}
				g.fill();
			}
		}
		// glyph columns between the borders
		g.fillStyle = ink;
		g.strokeStyle = ink;
		g.lineWidth = 3;
		const glyph = (x: number, y: number, k: number): void => {
			switch (k % 6) {
				case 0: // an eye
					g.beginPath();
					g.ellipse(x, y, 10, 5, 0, 0, TAU);
					g.stroke();
					g.beginPath();
					g.arc(x, y, 3, 0, TAU);
					g.fill();
					break;
				case 1: // a bird
					g.beginPath();
					g.ellipse(x, y, 9, 6, -0.3, 0, TAU);
					g.fill();
					g.fillRect(x + 4, y - 12, 4, 8);
					g.fillRect(x - 6, y + 4, 2, 9);
					break;
				case 2: // water
					g.beginPath();
					for (let i = 0; i <= 6; i++) g.lineTo(x - 12 + i * 4, y + (i % 2 ? -3 : 3));
					g.stroke();
					break;
				case 3: // an ankh
					g.beginPath();
					g.ellipse(x, y - 7, 4, 6, 0, 0, TAU);
					g.stroke();
					g.fillRect(x - 8, y - 1, 16, 3);
					g.fillRect(x - 1.5, y - 1, 3, 14);
					break;
				case 4: // a reed
					g.fillRect(x - 1.5, y - 10, 3, 20);
					g.beginPath();
					g.ellipse(x + 4, y - 8, 4, 2, 0.6, 0, TAU);
					g.fill();
					break;
				default: // a snake
					g.beginPath();
					for (let i = 0; i <= 8; i++) g.lineTo(x - 12 + i * 3, y + Math.sin(i * 1.4) * 4);
					g.stroke();
			}
		};
		let k = 0;
		for (let col = 0; col < 4; col++)
			for (let row = 0; row < 4; row++) glyph(col * 64 + 32, 58 + row * 34, k++ * 5 + col);
	});

/** Distempered plaster in one colour, with a faint seeded cloud (the archive). */
export const distemper = (color: string, seed: number): Texture =>
	paint(256, 256, (g, w, h) => {
		mottle(g, w, h, color, seed, 700, 0.045);
	});

/** Big sandstone flags in staggered courses (the Egyptian room). */
export const sandstone = (base: string, seed: number): Texture =>
	paint(256, 256, (g, w, h) => {
		const r = rng(seed);
		mottle(g, w, h, base, seed, 600, 0.06);
		const rows = 3;
		const rh = h / rows;
		g.fillStyle = 'rgba(90,60,30,0.35)';
		for (let i = 0; i < rows; i++) {
			g.fillRect(0, i * rh, w, 2);
			const off = r() * w;
			for (let k = 0; k < 2; k++) g.fillRect((off + (k * w) / 2) % w, i * rh, 2, rh);
		}
		// a few sandy strata
		g.strokeStyle = 'rgba(160,110,60,0.18)';
		for (let i = 0; i < 18; i++) {
			const y = r() * h;
			g.lineWidth = 1 + r() * 2;
			g.beginPath();
			g.moveTo(0, y);
			g.bezierCurveTo(w * 0.3, y + 6, w * 0.6, y - 6, w, y);
			g.stroke();
		}
	});

/** Portland stone ashlar: pale blocks with deep joints and a rusticated look (the outside). */
export const ashlar = (base: string, seed: number): Texture =>
	paint(256, 256, (g, w, h) => {
		const r = rng(seed);
		mottle(g, w, h, base, seed, 600, 0.05);
		const rows = 4;
		const rh = h / rows;
		for (let i = 0; i < rows; i++) {
			const y = i * rh;
			const off = i % 2 ? w / 4 : 0;
			g.fillStyle = 'rgba(70,64,56,0.5)';
			g.fillRect(0, y, w, 3);
			for (let x = off; x < w + 1; x += w / 2) g.fillRect(x % w, y, 3, rh);
			// a light upper edge to each block (rustication)
			g.fillStyle = 'rgba(255,255,250,0.25)';
			g.fillRect(0, y + 3, w, 2);
			// streaks of weathering
			for (let k = 0; k < 3; k++) {
				g.fillStyle = `rgba(60,56,50,${0.04 + r() * 0.05})`;
				g.fillRect(r() * w, y + 4, 2 + r() * 4, rh - 6);
			}
		}
	});

/**
 * Large polished marble slabs with a veined face, joints and a dark slate key at every crossing:
 * the museum's great hall round the house (the table) and the fossil hall's floor.
 */
export const hallFloor = (
	seed: number,
	base = '#e6dfd2',
	vein = '#a69c8e',
	key = '#27272a'
): Texture =>
	paint(512, 512, (g, w, h) => {
		g.fillStyle = base;
		g.fillRect(0, 0, w, h);
		veins(g, w, h, vein, seed, 10);
		const s = w / 2;
		g.strokeStyle = 'rgba(90,82,72,0.55)';
		g.lineWidth = 3;
		for (let i = 0; i <= 2; i++) {
			g.beginPath();
			g.moveTo(i * s, 0);
			g.lineTo(i * s, h);
			g.moveTo(0, i * s);
			g.lineTo(w, i * s);
			g.stroke();
		}
		g.fillStyle = key;
		for (let i = 0; i <= 2; i++)
			for (let j = 0; j <= 2; j++) {
				g.save();
				g.translate(i * s, j * s);
				g.rotate(Math.PI / 4);
				g.fillRect(-18, -18, 36, 36);
				g.restore();
			}
	});

/** A painted hieroglyph panel: registers of figures and glyphs in red, blue and black on limestone. */
export const glyphPanel = (seed: number): Texture =>
	paint(256, 320, (g, w, h) => {
		const r = rng(seed);
		mottle(g, w, h, '#e4d3a8', seed, 400, 0.06);
		const colors = ['#2a3a6a', '#a8321e', '#1c1a18', '#2f7a6a'];
		g.strokeStyle = '#7a5a30';
		g.lineWidth = 3;
		g.strokeRect(8, 8, w - 16, h - 16);
		const regs = 4;
		const rh = (h - 24) / regs;
		for (let i = 0; i < regs; i++) {
			const y = 12 + i * rh;
			g.fillStyle = '#7a5a30';
			g.fillRect(12, y + rh - 3, w - 24, 2);
			if (i === 0) {
				// a striding figure with a staff, then a column of glyphs
				g.fillStyle = colors[1];
				g.beginPath();
				g.ellipse(50, y + 16, 7, 8, 0, 0, TAU);
				g.fill();
				g.fillRect(43, y + 24, 14, 26);
				g.fillStyle = '#f2ead0';
				g.fillRect(44, y + 38, 12, 12);
				g.fillStyle = colors[2];
				g.fillRect(45, y + 50, 3, rh - 56);
				g.fillRect(53, y + 50, 3, rh - 56);
				g.fillRect(66, y + 6, 2, rh - 12);
			}
			for (let k = 0; k < 9; k++) {
				const x = (i === 0 ? 90 : 24) + k * 22;
				if (x > w - 24) break;
				g.fillStyle = colors[Math.floor(r() * colors.length)];
				const kind = Math.floor(r() * 4);
				const cy = y + rh / 2;
				if (kind === 0) {
					g.beginPath();
					g.ellipse(x, cy, 6, 9, 0, 0, TAU);
					g.fill();
				} else if (kind === 1) g.fillRect(x - 6, cy - 10, 12, 20);
				else if (kind === 2) {
					g.beginPath();
					g.moveTo(x - 7, cy + 10);
					g.lineTo(x, cy - 10);
					g.lineTo(x + 7, cy + 10);
					g.fill();
				} else {
					g.beginPath();
					g.arc(x, cy, 7, 0, TAU);
					g.fill();
					g.fillStyle = '#e4d3a8';
					g.beginPath();
					g.arc(x, cy, 3, 0, TAU);
					g.fill();
				}
			}
		}
	});

/** A night-blue tomb ceiling powdered with yellow five-pointed stars (walk-mode ceiling). */
export const tombStars = (): Texture =>
	paint(256, 256, (g, w, h) => {
		const r = rng(77);
		mottle(g, w, h, '#1b2a5a', 77, 300, 0.06);
		g.fillStyle = '#e8c04a';
		for (let i = 0; i < 4; i++)
			for (let j = 0; j < 4; j++) {
				const cx = i * 64 + 32 + (j % 2) * 16;
				const cy = j * 64 + 32;
				g.save();
				g.translate(cx, cy);
				g.rotate(r() * 0.3);
				g.beginPath();
				for (let k = 0; k < 10; k++) {
					const a = -Math.PI / 2 + (k / 10) * TAU;
					const rr = k % 2 ? 3.5 : 9;
					g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
				}
				g.fill();
				g.restore();
			}
	});

/**
 * A glazed skylight seen from below: iron glazing bars over a pale sky (day) or the night (stars),
 * with its glow map (the panes) for the walk-mode ceiling.
 */
export const skylight = (night: boolean): { map: Texture; glow: Texture } => {
	const draw = (glow: boolean) => (g: Ctx, w: number, h: number) => {
		g.fillStyle = glow ? (night ? '#1c2a48' : '#e8f0f8') : night ? '#0c1428' : '#c8d8ea';
		g.fillRect(0, 0, w, h);
		if (night && !glow) {
			const r = rng(5);
			g.fillStyle = '#ffffff';
			for (let i = 0; i < 40; i++) g.fillRect(r() * w, r() * h, 1.5, 1.5);
		}
		g.fillStyle = glow ? '#000000' : '#2c2a2a';
		const n = 4;
		for (let i = 0; i <= n; i++) {
			g.fillRect((i * w) / n - 3, 0, 6, h);
			g.fillRect(0, (i * h) / n - 5, w, 10);
		}
		for (let i = 0; i < n; i++) g.fillRect((i + 0.5) * (w / n) - 1, 0, 2, h);
	};
	// the glow map is painted only when asked for (the walk ceiling takes the map alone)
	return {
		map: paint(256, 256, draw(false)),
		get glow() {
			return paint(256, 256, draw(true));
		}
	};
};

/** The museum's floor plan as a framed print: four rooms in colour, a key, a title. */
export const floorPlan = (): Texture =>
	paint(256, 192, (g, w, h) => {
		mottle(g, w, h, '#efe6cf', 9, 200, 0.04);
		g.strokeStyle = '#3a2e22';
		g.lineWidth = 2;
		g.strokeRect(6, 6, w - 12, h - 12);
		g.fillStyle = '#3a2e22';
		g.font = 'bold 15px Georgia, serif';
		g.textAlign = 'center';
		g.fillText('PLAN OF THE GALLERIES', w / 2, 28);
		const rooms: [number, number, number, number, string][] = [
			[30, 40, 96, 96, '#c9a27a'],
			[126, 40, 64, 96, '#d8b860'],
			[30, 136, 64, 40, '#9ab0a0'],
			[94, 136, 96, 40, '#a87a6a']
		];
		for (const [x, y, rw, rh, c] of rooms) {
			g.fillStyle = c;
			g.fillRect(x, y, rw, rh);
			g.strokeRect(x, y, rw, rh);
		}
		g.font = '10px Georgia, serif';
		g.fillStyle = '#3a2e22';
		['I', 'II', 'III', 'IV'].forEach((n, i) => {
			const [x, y, rw, rh] = rooms[i];
			g.fillText(n, x + rw / 2, y + rh / 2 + 4);
		});
		g.textAlign = 'left';
		['I  Fossils', 'II  Egypt', 'III  Archive', 'IV  Curator'].forEach((t, i) =>
			g.fillText(t, 200, 54 + i * 18)
		);
	});

/** A small exhibit card: cream, a black rule, a catalogue number and a line of tiny text. */
export const exhibitCard = (no: string): Texture =>
	paint(128, 80, (g, w, h) => {
		mottle(g, w, h, '#f2ead6', no.length * 7 + 3, 60, 0.03);
		g.strokeStyle = '#2a2420';
		g.lineWidth = 2;
		g.strokeRect(5, 5, w - 10, h - 10);
		g.fillStyle = '#2a2420';
		g.font = 'bold 18px Georgia, serif';
		g.textAlign = 'center';
		g.fillText(no, w / 2, 32);
		for (let i = 0; i < 3; i++) g.fillRect(20, 44 + i * 9, w - 40 - i * 14, 3);
	});

/** A pinned butterfly collection: rows of coloured wings on cream card (for a wall case). */
export const butterflies = (seed: number): Texture =>
	paint(256, 192, (g, w, h) => {
		const r = rng(seed);
		mottle(g, w, h, '#ece2c8', seed, 120, 0.03);
		const hues = ['#2a6ad0', '#e0802a', '#c8302a', '#f0c83a', '#3a9a6a', '#7a3a9a', '#1a1a1a'];
		for (let i = 0; i < 5; i++)
			for (let j = 0; j < 3; j++) {
				const x = 28 + i * 50;
				const y = 36 + j * 58;
				const c = hues[Math.floor(r() * hues.length)];
				const s = 0.8 + r() * 0.5;
				g.fillStyle = c;
				for (const sx of [-1, 1]) {
					g.beginPath();
					g.ellipse(x + sx * 9 * s, y - 5 * s, 9 * s, 7 * s, sx * 0.5, 0, TAU);
					g.fill();
					g.beginPath();
					g.ellipse(x + sx * 6 * s, y + 6 * s, 6 * s, 5 * s, -sx * 0.4, 0, TAU);
					g.fill();
				}
				g.fillStyle = '#1a1612';
				g.fillRect(x - 1.5, y - 9 * s, 3, 18 * s);
				g.fillRect(x - 8, y + 18, 16, 2);
			}
	});
