/**
 * SPIKE-012 (throwaway): the painted surfaces of the clue carriers (canvas textures): engraving on a
 * watch lid, gilt stamping on leather, embroidery and cross-stitch, chalk on slate, a scratched glass
 * plate, an epitaph, brush writing, a red seal. Each is drawn once per call, with a fixed seed. The
 * "wipeable" layers (dust, steam, moss) are canvases the carrier erases as you wipe.
 */
import type { Texture } from 'three';
import {
	canvas,
	type Ctx,
	HAND,
	ink,
	paper,
	rand,
	SERIF,
	tex,
	TYPE,
	wrap
} from './search-paper.ts';

/** A brush hand for the ryokan (a local Mincho if there is one, else a serif). */
const BRUSH = "'Yu Mincho', 'MS Mincho', 'Hiragino Mincho ProN', serif";
const PI_ = Math.PI;

/** Centred lines from y, `lead` apart. */
const lines = (g: Ctx, ls: string[], x: number, y: number, lead: number): void => {
	g.textAlign = 'center';
	ls.forEach((l, i) => g.fillText(l, x, y + i * lead));
	g.textAlign = 'left';
};

/** Speckle: `n` tiny dots of `color` at alpha `a`, seeded. */
const speckle = (
	g: Ctx,
	w: number,
	h: number,
	n: number,
	color: string,
	a: number,
	seed: number
) => {
	const r = rand(seed);
	g.fillStyle = color;
	g.globalAlpha = a;
	for (let i = 0; i < n; i++) g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
	g.globalAlpha = 1;
};

/** Engraved text: a dark cut with a bright lower lip, as on polished metal. */
const engrave = (g: Ctx, draw: () => void, dark: string, lip: string): void => {
	g.save();
	g.fillStyle = lip;
	g.translate(0, 1.5);
	draw();
	g.restore();
	g.fillStyle = dark;
	draw();
};

// ── the manor ─────────────────────────────────────────────────────────────────────────────────

/** The pocket watch's dial: enamel, Roman numerals, hands stopped at ten past ten. */
export const watchDial = (): Texture => {
	const [c, g] = canvas(256, 256);
	g.fillStyle = '#f4ecd8';
	g.fillRect(0, 0, 256, 256);
	g.strokeStyle = '#1a1410';
	g.lineWidth = 2;
	g.beginPath();
	g.arc(128, 128, 112, 0, Math.PI * 2);
	g.stroke();
	g.font = `600 22px ${SERIF}`;
	g.fillStyle = '#1a1410';
	g.textAlign = 'center';
	g.textBaseline = 'middle';
	'XII I II III IIII V VI VII VIII IX X XI'.split(' ').forEach((n, i) => {
		const a = (i / 12) * Math.PI * 2;
		g.fillText(n, 128 + Math.sin(a) * 92, 128 - Math.cos(a) * 92);
	});
	const hand = (a: number, l: number, w: number) => {
		g.lineWidth = w;
		g.beginPath();
		g.moveTo(128, 128);
		g.lineTo(128 + Math.sin(a) * l, 128 - Math.cos(a) * l);
		g.stroke();
	};
	hand(((10 + 10 / 60) / 12) * Math.PI * 2, 52, 5);
	hand((10 / 60) * Math.PI * 2, 78, 3);
	return tex(c);
};

/** The inside of the watch's lid: an engraved presentation inscription. */
export const watchLid = (): Texture => {
	const [c, g] = canvas(256, 256);
	const grad = g.createRadialGradient(100, 90, 10, 128, 128, 140);
	grad.addColorStop(0, '#f6dc96');
	grad.addColorStop(1, '#a87a30');
	g.fillStyle = grad;
	g.fillRect(0, 0, 256, 256);
	engrave(
		g,
		() => {
			g.font = ink(30);
			lines(g, ['Col. A. Ashby', '12th Lancers'], 128, 92, 34);
			g.font = ink(22);
			lines(g, ['wound nightly', 'by the top shelf'], 128, 172, 26);
		},
		'#4a2c0a',
		'rgba(255,240,200,0.8)'
	);
	return tex(c);
};

/** The cigar case: oxblood leather, gilt crest on the front; gilt stamping on the back. */
export const cigarFaces = (): { front: Texture; back: Texture } => {
	const leatherBg = (g: Ctx, seed: number): void => {
		g.fillStyle = '#5a1a16';
		g.fillRect(0, 0, 200, 320);
		speckle(g, 200, 320, 900, '#2a0806', 0.35, seed);
		g.strokeStyle = '#c9a04a';
		g.lineWidth = 2;
		g.strokeRect(12, 12, 176, 296);
	};
	const [f, gf] = canvas(200, 320);
	leatherBg(gf, 11);
	gf.fillStyle = '#e0b85a';
	gf.font = `700 64px ${SERIF}`;
	lines(gf, ['A A'], 100, 180, 0);
	gf.font = `20px ${SERIF}`;
	lines(gf, ['✠'], 100, 110, 0);
	const [b, gb] = canvas(200, 320);
	leatherBg(gb, 12);
	gb.fillStyle = '#e0b85a';
	gb.font = `600 17px ${SERIF}`;
	lines(gb, ['THE PROPERTY OF', 'COL. ASHBY', '—', 'KEPT IN THE', 'LIBRARY DESK'], 100, 110, 34);
	return { front: tex(f), back: tex(b) };
};

/** A lady's kid glove, dove grey, with E H chain-stitched in rose on the cuff. */
export const gloveFace = (): Texture => {
	// the cuff only (the glove's own fabric shows round it): transparent but for the stitching
	const [c, g] = canvas(256, 128);
	// the monogram, in chain stitch: the letters filled, then a dashed thread over them
	g.font = `italic 700 76px ${SERIF}`;
	g.fillStyle = '#b8405e';
	g.textAlign = 'center';
	g.fillText('E H', 128, 92);
	g.setLineDash([4, 3]);
	g.strokeStyle = '#ffd0dc';
	g.lineWidth = 1.5;
	g.strokeText('E H', 128, 92);
	g.setLineDash([]);
	// a scalloped edge stitched along the cuff
	g.strokeStyle = '#b8405e';
	g.lineWidth = 3;
	g.beginPath();
	for (let x = 8; x < 256; x += 16) g.arc(x + 8, 118, 8, Math.PI, 0);
	g.stroke();
	return tex(c);
};

/** The hand mirror's glass: silvered, a name scratched in with a diamond. */
export const mirrorScratch = (): Texture => {
	const [c, g] = canvas(256, 320);
	const grad = g.createLinearGradient(0, 0, 256, 320);
	grad.addColorStop(0, '#5a666a');
	grad.addColorStop(0.5, '#8a9698');
	grad.addColorStop(1, '#4a5458');
	g.fillStyle = grad;
	g.fillRect(0, 0, 256, 320);
	g.strokeStyle = '#ffffff';
	g.lineWidth = 2.5;
	g.font = `italic 600 44px 'Cormorant Garamond', Georgia, serif`;
	g.textAlign = 'center';
	g.strokeText('Emily Hartley', 128, 140);
	g.font = `italic 600 30px 'Cormorant Garamond', Georgia, serif`;
	g.strokeText('her room, her mirror', 128, 196);
	g.strokeStyle = 'rgba(40,50,56,0.6)';
	g.lineWidth = 1;
	g.strokeText('her room, her mirror', 129, 197);
	return tex(c);
};

/** A wipeable layer: dust, steam or moss on a `w` × `h` canvas (the carrier rubs it away). */
export const film = (
	w: number,
	h: number,
	kind: 'dust' | 'steam' | 'moss',
	seed: number
): HTMLCanvasElement => {
	const [c, g] = canvas(w, h);
	const r = rand(seed);
	if (kind === 'dust') {
		g.fillStyle = 'rgba(176,164,140,0.94)';
		g.fillRect(0, 0, w, h);
		speckle(g, w, h, 1400, '#7a6a50', 0.5, seed);
	} else if (kind === 'steam') {
		g.fillStyle = 'rgba(236,240,240,0.9)';
		g.fillRect(0, 0, w, h);
		for (let i = 0; i < 160; i++) {
			g.fillStyle = `rgba(255,255,255,${0.15 + r() * 0.2})`;
			g.beginPath();
			g.arc(r() * w, r() * h, 2 + r() * 6, 0, Math.PI * 2);
			g.fill();
		}
	} else {
		g.fillStyle = '#4a6a2a';
		g.fillRect(0, 0, w, h);
		for (let i = 0; i < 700; i++) {
			g.fillStyle = r() < 0.5 ? '#6a8a3a' : r() < 0.5 ? '#2e4a1c' : '#9aa25a';
			g.beginPath();
			g.arc(r() * w, r() * h, 3 + r() * 9, 0, Math.PI * 2);
			g.fill();
		}
	}
	return c;
};

/** The pipe's silver band, unrolled flat: J · P engraved and blackened. */
export const pipeBand = (): Texture => {
	const [c, g] = canvas(256, 128);
	const grad = g.createLinearGradient(0, 0, 0, 128);
	grad.addColorStop(0, '#f2f2ea');
	grad.addColorStop(0.5, '#b8b8b0');
	grad.addColorStop(1, '#e0e0d8');
	g.fillStyle = grad;
	g.fillRect(0, 0, 256, 128);
	engrave(
		g,
		() => {
			g.font = `italic 700 78px ${SERIF}`;
			lines(g, ['J · P'], 128, 92, 0);
		},
		'#1a1a18',
		'rgba(255,255,255,0.9)'
	);
	return tex(c);
};

/** The torn cabinet photograph: two halves, each a canvas with a ragged, scorched tear. */
export const tornPhoto = (): { left: Texture; right: Texture } => {
	const W = 320;
	const H = 400;
	const [full, g] = canvas(W, H);
	// the card mount and a sepia print: the main stair, a lady above, a man two treads below
	g.fillStyle = '#e4d4b0';
	g.fillRect(0, 0, W, H);
	const sep = g.createLinearGradient(0, 30, 0, 330);
	sep.addColorStop(0, '#c9a878');
	sep.addColorStop(1, '#7a5a38');
	g.fillStyle = sep;
	g.fillRect(24, 26, W - 48, 300);
	g.fillStyle = '#4a321c';
	for (let i = 0; i < 9; i++) g.fillRect(24 + i * 20, 300 - i * 30, W - 48 - i * 20, 6);
	const figure = (x: number, y: number, s: number, skirt: boolean) => {
		g.fillStyle = '#2a1a0e';
		g.beginPath();
		g.arc(x, y - 52 * s, 9 * s, 0, Math.PI * 2);
		g.fill();
		g.beginPath();
		if (skirt) {
			g.moveTo(x - 6 * s, y - 42 * s);
			g.lineTo(x + 6 * s, y - 42 * s);
			g.lineTo(x + 20 * s, y);
			g.lineTo(x - 20 * s, y);
		} else {
			g.rect(x - 8 * s, y - 42 * s, 16 * s, 42 * s);
		}
		g.fill();
	};
	figure(220, 96, 1, true);
	figure(110, 250, 1.1, false);
	g.fillStyle = '#3a2614';
	g.font = ink(20);
	lines(g, ['Miss H., and Mr P. below her, on the stair'], W / 2, 360, 0);
	g.font = `12px ${TYPE}`;
	lines(g, ['Ashdown & Sons, Photographers'], W / 2, 384, 0);
	// the tear: a ragged line down the middle; each half keeps its side, the edge scorched
	const r = rand(41);
	const tear: [number, number][] = [];
	for (let y = 0; y <= H; y += 16) tear.push([W / 2 + (r() - 0.5) * 34, y]);
	const half = (left: boolean): Texture => {
		const [c, h] = canvas(W, H);
		h.save();
		h.beginPath();
		h.moveTo(left ? 0 : W, 0);
		for (const [x, y] of tear) h.lineTo(x, y);
		h.lineTo(left ? 0 : W, H);
		h.closePath();
		h.clip();
		h.drawImage(full, 0, 0);
		// scorch along the tear and on one corner
		h.strokeStyle = 'rgba(30,14,4,0.85)';
		h.lineWidth = 10;
		h.beginPath();
		for (const [x, y] of tear) h.lineTo(x, y);
		h.stroke();
		h.strokeStyle = 'rgba(120,60,20,0.5)';
		h.lineWidth = 22;
		h.stroke();
		h.restore();
		const t = tex(c);
		return t;
	};
	return { left: half(true), right: half(false) };
};

// ── the haunted house ─────────────────────────────────────────────────────────────────────────

/** A school slate: dark grey stone, rubbed chalk haze; `text` in shaky chalk if given. */
export const slateFace = (text: string[] | null, seed: number): Texture => {
	const [c, g] = canvas(320, 240);
	g.fillStyle = '#2e3236';
	g.fillRect(0, 0, 320, 240);
	speckle(g, 320, 240, 600, '#5a6066', 0.4, seed);
	g.globalAlpha = 0.08;
	g.fillStyle = '#ffffff';
	g.beginPath();
	g.ellipse(160, 120, 130, 70, 0.2, 0, Math.PI * 2);
	g.fill();
	g.globalAlpha = 1;
	if (text) {
		g.fillStyle = '#eceae0';
		g.font = `700 34px ${HAND}`;
		const r = rand(seed + 5);
		text.forEach((l, i) => {
			g.save();
			g.translate(160, 62 + i * 46);
			g.rotate((r() - 0.5) * 0.12);
			g.textAlign = 'center';
			g.fillText(l, 0, 0);
			g.restore();
		});
	}
	return tex(c);
};

/** The planchette's top (a sun and moon in gilt on black) and its underside (scratched letters). */
export const planchetteFaces = (): { front: Texture; back: Texture } => {
	const [f, gf] = canvas(256, 256);
	gf.fillStyle = '#1e1416';
	gf.fillRect(0, 0, 256, 256);
	gf.fillStyle = '#c9a04a';
	gf.beginPath();
	gf.arc(90, 150, 26, 0, Math.PI * 2);
	gf.fill();
	gf.fillStyle = '#1e1416';
	gf.beginPath();
	gf.arc(170, 150, 22, 0, Math.PI * 2);
	gf.fill();
	gf.strokeStyle = '#c9a04a';
	gf.lineWidth = 3;
	gf.beginPath();
	gf.arc(170, 150, 22, 0, Math.PI * 2);
	gf.stroke();
	gf.font = `18px ${SERIF}`;
	gf.fillStyle = '#c9a04a';
	lines(gf, ['✦  ✧  ✦'], 128, 210, 0);
	const [b, gb] = canvas(256, 256);
	gb.fillStyle = '#6a5040';
	gb.fillRect(0, 0, 256, 256);
	speckle(gb, 256, 256, 300, '#3a2418', 0.4, 51);
	gb.strokeStyle = '#efe0c8';
	gb.lineWidth = 2;
	gb.font = `700 30px ${TYPE}`;
	gb.textAlign = 'center';
	gb.strokeText('ASHBY', 128, 110);
	gb.strokeText('TOP ROW', 128, 150);
	gb.font = `20px ${TYPE}`;
	gb.strokeText('— it moved —', 128, 186);
	return { front: tex(f), back: tex(b) };
};

/** Muddy hobnail boot prints, three steps, on a transparent canvas (a floor decal). */
export const bootPrints = (): Texture => {
	const [c, g] = canvas(256, 512);
	const print = (x: number, y: number, a: number) => {
		g.save();
		g.translate(x, y);
		g.rotate(a);
		g.fillStyle = 'rgba(176,158,120,0.9)';
		g.beginPath();
		g.ellipse(0, -26, 22, 36, 0, 0, Math.PI * 2);
		g.fill();
		g.beginPath();
		g.ellipse(0, 42, 17, 20, 0, 0, Math.PI * 2);
		g.fill();
		// the hobnails, lighter pocks in the mud
		g.fillStyle = 'rgba(70,58,40,0.9)';
		for (let i = 0; i < 14; i++) {
			const t = (i / 14) * Math.PI * 2;
			g.beginPath();
			g.arc(Math.cos(t) * 16, -26 + Math.sin(t) * 28, 2.2, 0, Math.PI * 2);
			g.fill();
		}
		g.restore();
	};
	print(90, 420, -0.1);
	print(170, 260, 0.08);
	print(96, 100, -0.05);
	return tex(c);
};

/** The music box's lid inside: a small mirror and an engraved plate. */
export const musicLid = (): Texture => {
	const [c, g] = canvas(256, 192);
	g.fillStyle = '#5a2030';
	g.fillRect(0, 0, 256, 192);
	speckle(g, 256, 192, 500, '#3a0e1a', 0.5, 61);
	g.fillStyle = '#b8c4c8';
	g.fillRect(70, 18, 116, 80);
	g.fillStyle = '#d4a74e';
	g.fillRect(48, 116, 160, 60);
	engrave(
		g,
		() => {
			g.font = ink(22);
			lines(g, ['To Miss E. Hartley', 'from the nursery, by the cot'], 128, 140, 24);
		},
		'#4a2c0a',
		'rgba(255,240,200,0.7)'
	);
	return tex(c);
};

/** A cross-stitch sampler: each letter a grid of little crosses on linen. */
export const sampler = (): Texture => {
	const W = 96;
	const H = 120;
	const [, s] = canvas(W, H);
	s.fillStyle = '#000';
	s.font = `8px ${TYPE}`;
	s.textAlign = 'center';
	s.fillStyle = '#7a1a2a';
	s.fillText('ABCDEFGHIJKLM', W / 2, 12);
	s.fillText('NOPQRSTUVWXYZ', W / 2, 22);
	s.fillStyle = '#2a4a6a';
	s.font = `bold 9px ${TYPE}`;
	s.fillText('E. HARTLEY', W / 2, 46);
	s.font = `8px ${TYPE}`;
	s.fillText('GOVERNESS', W / 2, 58);
	s.fillStyle = '#3a6a3a';
	s.fillText('IN THIS NURSERY', W / 2, 74);
	s.fillText('1889', W / 2, 86);
	// a little house motif and a border of hearts
	s.fillStyle = '#7a1a2a';
	s.fillRect(36, 98, 24, 14);
	s.beginPath();
	s.moveTo(32, 98);
	s.lineTo(48, 90);
	s.lineTo(64, 98);
	s.fill();
	const px = s.getImageData(0, 0, W, H).data;
	const K = 6;
	const [c, g] = canvas(W * K, H * K);
	g.fillStyle = '#e8dcc0';
	g.fillRect(0, 0, W * K, H * K);
	// the weave
	g.strokeStyle = 'rgba(120,100,70,0.18)';
	for (let i = 0; i < W * K; i += 3) {
		g.beginPath();
		g.moveTo(i, 0);
		g.lineTo(i, H * K);
		g.stroke();
	}
	g.lineWidth = 3.4;
	for (let y = 0; y < H; y++)
		for (let x = 0; x < W; x++) {
			const i = (y * W + x) * 4;
			if (px[i + 3] < 110) continue;
			g.strokeStyle = `rgb(${px[i]},${px[i + 1]},${px[i + 2]})`;
			g.beginPath();
			g.moveTo(x * K + 1, y * K + 1);
			g.lineTo(x * K + K - 1, y * K + K - 1);
			g.moveTo(x * K + K - 1, y * K + 1);
			g.lineTo(x * K + 1, y * K + K - 1);
			g.stroke();
		}
	return tex(c);
};

/** The spirit photograph's glass negative: the dining hall in reverse, one pale figure, a scratch. */
export const glassNegative = (): Texture => {
	const [c, g] = canvas(320, 256);
	// a negative: the dark hall prints light, the lit candles print dark
	g.fillStyle = '#c8ccc0';
	g.fillRect(0, 0, 320, 256);
	g.fillStyle = '#e8ece0';
	g.fillRect(30, 150, 260, 30); // the long table
	g.fillStyle = '#3a3a34';
	for (const x of [70, 160, 250]) {
		g.beginPath();
		g.arc(x, 120, 8, 0, Math.PI * 2);
		g.fill();
	}
	// one figure, alone, at the table's end
	g.fillStyle = '#20241e';
	g.beginPath();
	g.arc(272, 96, 13, 0, Math.PI * 2);
	g.fill();
	g.fillRect(260, 110, 24, 60);
	g.strokeStyle = '#101410';
	g.lineWidth = 1.5;
	g.font = `20px ${HAND}`;
	g.strokeText('Prof. Pell, alone at table', 22, 224);
	g.strokeText('12.10 a.m.', 22, 246);
	return tex(c);
};

/** A headstone's face: lichened grey stone and a deep-cut epitaph. */
export const epitaph = (): Texture => {
	const [c, g] = canvas(256, 384);
	g.fillStyle = '#8a8a84';
	g.fillRect(0, 0, 256, 384);
	speckle(g, 256, 384, 1200, '#5a5a54', 0.5, 71);
	speckle(g, 256, 384, 300, '#c8c890', 0.35, 72);
	engrave(
		g,
		() => {
			g.font = `700 24px ${SERIF}`;
			lines(g, ['HERE STOOD', 'THE PROFESSOR'], 128, 120, 30);
			g.font = `italic 20px ${SERIF}`;
			lines(g, ['below the governess,', 'as the dead lie', 'below the living'], 128, 210, 28);
		},
		'#2a2a26',
		'rgba(220,220,210,0.6)'
	);
	return tex(c);
};

// ── the ryokan ────────────────────────────────────────────────────────────────────────────────

/** Washi, the inn's paper: warm white with long fibres. */
const washi = (g: Ctx, w: number, h: number, seed: number): void => {
	paper(g, w, h, '#f4eedc', seed, 0.06);
	const r = rand(seed + 1);
	g.strokeStyle = 'rgba(160,140,100,0.18)';
	for (let i = 0; i < 60; i++) {
		g.lineWidth = 0.6;
		g.beginPath();
		const x = r() * w;
		const y = r() * h;
		g.moveTo(x, y);
		g.quadraticCurveTo(x + (r() - 0.5) * 60, y + (r() - 0.5) * 60, x + (r() - 0.5) * 90, y + 40);
		g.stroke();
	}
};

/** The knotted letter, opened out: brush writing on washi, a maple leaf pressed in the corner. */
export const knottedLetter = (): Texture => {
	const [c, g] = canvas(480, 360);
	washi(g, 480, 360, 81);
	g.fillStyle = '#1a1410';
	g.font = `600 30px ${BRUSH}`;
	wrap(
		g,
		'To whoever keeps this house now — Mrs Mori never left the dining room. The kettle sang till dawn. The rest the inn will tell you.',
		34,
		64,
		412,
		44
	);
	g.fillStyle = '#b8321e';
	g.font = `700 40px ${BRUSH}`;
	g.fillText('紅葉', 380, 330);
	return tex(c);
};

/** The ema: a painted horse and maples on the front; a wish in brush on the back. */
export const emaFaces = (): { front: Texture; back: Texture } => {
	const wood = (g: Ctx, seed: number): void => {
		g.fillStyle = '#d8b88a';
		g.fillRect(0, 0, 256, 220);
		const r = rand(seed);
		g.strokeStyle = 'rgba(120,80,40,0.25)';
		for (let i = 0; i < 26; i++) {
			g.beginPath();
			const x = r() * 256;
			g.moveTo(x, 0);
			g.bezierCurveTo(x + 10, 80, x - 10, 150, x + 4, 220);
			g.stroke();
		}
	};
	const [f, gf] = canvas(256, 220);
	wood(gf, 91);
	gf.fillStyle = '#f2ece0';
	gf.beginPath();
	gf.ellipse(128, 140, 52, 30, 0, 0, Math.PI * 2);
	gf.fill(); // the horse's body
	gf.fillRect(160, 92, 16, 50);
	gf.beginPath();
	gf.ellipse(176, 88, 22, 12, -0.4, 0, Math.PI * 2);
	gf.fill();
	gf.fillStyle = '#b8321e';
	for (const [x, y] of [
		[50, 80],
		[210, 70],
		[70, 190]
	]) {
		gf.beginPath();
		gf.arc(x, y, 12, 0, Math.PI * 2);
		gf.fill();
	}
	const [b, gb] = canvas(256, 220);
	wood(gb, 92);
	gb.fillStyle = '#1a1410';
	gb.font = `600 22px ${BRUSH}`;
	lines(
		gb,
		['May the maples', 'stand till spring.', 'I tended them from', 'the very top row.', '— Ashida'],
		128,
		92,
		26
	);
	return { front: tex(f), back: tex(b) };
};

/** The fan's leaf: gold washi with maple leaves and a short poem, signed. */
export const fanLeaf = (): Texture => {
	// a square: the fan's ring takes its uvs from the disc around the rivet (the leaf is the top half)
	const [c, g] = canvas(512, 512);
	const grad = g.createRadialGradient(256, 256, 60, 256, 256, 256);
	grad.addColorStop(0, '#d8b060');
	grad.addColorStop(1, '#f0d890');
	g.fillStyle = grad;
	g.fillRect(0, 0, 512, 512);
	const r = rand(101);
	for (let i = 0; i < 14; i++) {
		g.fillStyle = r() < 0.5 ? '#b8321e' : '#d86a2a';
		g.save();
		const a = PI_ * (0.15 + r() * 0.7);
		const d = 110 + r() * 130;
		g.translate(256 - Math.cos(a) * d, 256 - Math.sin(a) * d);
		g.rotate(r() * 6);
		g.beginPath();
		for (let k = 0; k < 5; k++) {
			const a = (k / 5) * Math.PI * 2;
			g.lineTo(Math.cos(a) * 14, Math.sin(a) * 14);
			g.lineTo(Math.cos(a + 0.6) * 5, Math.sin(a + 0.6) * 5);
		}
		g.fill();
		g.restore();
	}
	g.fillStyle = '#1a1410';
	g.font = `600 24px ${BRUSH}`;
	lines(g, ['in the guest room', 'I sweep the leaves —', 'Ashida'], 256, 62, 30);
	return tex(c);
};

/** The bronze mirror's polished face: rouge writing under the steam. */
export const rougeMirror = (): Texture => {
	const [c, g] = canvas(256, 256);
	const grad = g.createRadialGradient(110, 100, 10, 128, 128, 150);
	grad.addColorStop(0, '#f0e0b8');
	grad.addColorStop(1, '#a08050');
	g.fillStyle = grad;
	g.fillRect(0, 0, 256, 256);
	g.fillStyle = '#c0283a';
	g.font = `700 92px ${BRUSH}`;
	lines(g, ['花'], 128, 130, 0);
	g.font = `700 28px ${HAND}`;
	lines(g, ['Hana, in the bath'], 128, 196, 0);
	return tex(c);
};

/** The wind chime's poem slip (tanzaku): a long strip of indigo-flecked washi, brush poem. */
export const tanzaku = (): Texture => {
	const [c, g] = canvas(128, 512);
	washi(g, 128, 512, 111);
	g.fillStyle = 'rgba(40,60,120,0.35)';
	g.fillRect(0, 0, 128, 40);
	g.fillStyle = '#1a1410';
	g.font = `700 27px ${BRUSH}`;
	lines(
		g,
		['alone', 'on the', 'engawa —', '', 'only the', 'chime', 'and I', '', '— Seki'],
		64,
		84,
		44
	);
	return tex(c);
};

/** The seal's carved face (red-inked, mirrored) and the paper it was pressed on. */
export const sealFace = (): Texture => {
	const [c, g] = canvas(256, 256);
	g.fillStyle = '#e8dcc0';
	g.fillRect(0, 0, 256, 256);
	g.fillStyle = '#b8241e';
	g.beginPath();
	g.arc(128, 128, 110, 0, Math.PI * 2);
	g.fill();
	g.fillStyle = '#e8dcc0';
	g.beginPath();
	g.arc(128, 128, 98, 0, Math.PI * 2);
	g.fill();
	g.fillStyle = '#b8241e';
	g.save();
	g.translate(128, 128);
	g.scale(-1, 1);
	g.font = `700 120px ${BRUSH}`;
	g.textAlign = 'center';
	g.textBaseline = 'middle';
	g.fillText('関', 0, 6);
	g.restore();
	return tex(c);
};

/** The seal's side: a paper label with the owner's name, as a clerk's seal would carry. */
export const sealLabel = (): Texture => {
	const [c, g] = canvas(256, 96);
	washi(g, 256, 96, 121);
	g.fillStyle = '#1a1410';
	g.font = `600 24px ${BRUSH}`;
	lines(g, ['Seki · head clerk', 'pressed under Hana'], 128, 40, 30);
	return tex(c);
};
