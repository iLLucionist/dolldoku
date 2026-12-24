/**
 * SPIKE-004 (throwaway): the text surfaces of the clue props, painted on canvases: a letter, a calling
 * card, a diary page, a photograph, a linen list, an evening paper, a telegram, and two flavour props
 * (a magazine, a recipe card). Each face is its own texture, sized for reading in the inspect view.
 */
import { CanvasTexture, SRGBColorSpace, type Texture } from 'three';

/** Fonts the faces use (Caveat is OFL, self-hosted through @fontsource; the rest are local or bundled). */
export const HAND = "'Caveat', 'Segoe Print', cursive";
/** A period ink hand (Cormorant Garamond italic, bundled) at `px` pixels. */
export const ink = (px: number): string =>
	`italic 600 ${px}px 'Cormorant Garamond', Georgia, serif`;
export const SERIF = "Georgia, 'Times New Roman', serif";
export const TYPE = "'Courier New', Courier, monospace";

/** Loads the fonts the canvases use (a canvas never waits for a web font by itself). */
export const loadFonts = (): Promise<unknown> =>
	Promise.all([
		document.fonts.load(`32px 'Caveat'`),
		document.fonts.load(`700 32px 'Caveat'`),
		document.fonts.load(`italic 600 32px 'Cormorant Garamond'`)
	]).catch(() => undefined);

export type Ctx = CanvasRenderingContext2D;

/** A canvas of `w` × `h` px with its 2D context. */
export const canvas = (w: number, h: number): [HTMLCanvasElement, Ctx] => {
	const c = document.createElement('canvas');
	c.width = w;
	c.height = h;
	return [c, c.getContext('2d')!];
};

/** A seeded random number generator (mulberry32), so the paper grain is the same every time. */
export const rand = (seed: number): (() => number) => {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
};

/** Paper: a base colour, a soft darker edge and a few fibres. */
export const paper = (g: Ctx, w: number, h: number, color: string, seed = 1, edge = 0.12): void => {
	g.fillStyle = color;
	g.fillRect(0, 0, w, h);
	const r = rand(seed);
	g.globalAlpha = 0.05;
	for (let i = 0; i < 90; i++) {
		g.strokeStyle = r() < 0.5 ? '#6a5030' : '#ffffff';
		g.lineWidth = 1;
		const x = r() * w;
		const y = r() * h;
		g.beginPath();
		g.moveTo(x, y);
		g.lineTo(x + (r() - 0.5) * 30, y + (r() - 0.5) * 10);
		g.stroke();
	}
	g.globalAlpha = 1;
	const grad = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, w * 0.75);
	grad.addColorStop(0, 'rgba(0,0,0,0)');
	grad.addColorStop(1, `rgba(90,60,20,${edge})`);
	g.fillStyle = grad;
	g.fillRect(0, 0, w, h);
};

/** Writes `text` wrapped to `width`, from (x, y), `lead` px per line; returns the y after it. */
export const wrap = (
	g: Ctx,
	text: string,
	x: number,
	y: number,
	width: number,
	lead: number
): number => {
	for (const para of text.split('\n')) {
		let line = '';
		for (const word of para.split(' ')) {
			const next = line ? `${line} ${word}` : word;
			if (g.measureText(next).width > width && line) {
				g.fillText(line, x, y);
				y += lead;
				line = word;
			} else line = next;
		}
		g.fillText(line, x, y);
		y += lead;
	}
	return y;
};

/** A canvas as a texture, in sRGB, sharp at grazing angles. */
export const tex = (c: HTMLCanvasElement): Texture => {
	const t = new CanvasTexture(c);
	t.colorSpace = SRGBColorSpace;
	t.anisotropy = 8;
	return t;
};

/** A face pair: what's on the front and on the back. */
export type Faces = { front: Texture; back: Texture };

/** The back of a sheet: the same paper, with the writing faintly showing through, mirrored. */
const showThrough = (front: HTMLCanvasElement, color: string, seed: number): HTMLCanvasElement => {
	const [c, g] = canvas(front.width, front.height);
	paper(g, c.width, c.height, color, seed);
	g.globalAlpha = 0.08;
	g.translate(c.width, 0);
	g.scale(-1, 1);
	g.drawImage(front, 0, 0);
	return c;
};

/** The morning letter: a folded sheet in a confident ink hand, addressed to you. */
export const letterFaces = (): Faces => {
	const [c, g] = canvas(560, 720);
	paper(g, 560, 720, '#f3ead6', 3);
	g.fillStyle = 'rgba(120,90,50,0.18)';
	g.fillRect(0, 238, 560, 2); // fold lines
	g.fillRect(0, 478, 560, 2);
	g.fillStyle = '#1d2240';
	g.font = ink(30);
	g.fillText('To the Owner of the House —', 40, 70);
	g.font = ink(34);
	const y = wrap(
		g,
		'Lady Wren will not wake this morning.\nFour of your dolls were up in the night.\nMrs Bramble never left her kitchen.\nThe rest you must find for yourself; it is all in the house.',
		40,
		130,
		480,
		44
	);
	g.font = ink(30);
	g.fillText('— A Well-Wisher', 260, y + 40);
	return { front: tex(c), back: tex(showThrough(c, '#efe4cc', 4)) };
};

/** The envelope the letter came in: your address on the front, a red wax seal on the back. */
export const envelopeFaces = (): Faces => {
	const [c, g] = canvas(600, 400);
	paper(g, 600, 400, '#ece0c6', 5);
	g.fillStyle = '#1d2240';
	g.font = ink(40);
	g.fillText('The Owner,', 200, 190);
	g.fillText('The Dollhouse', 230, 240);
	g.font = ink(26);
	g.fillText('By hand. Urgent.', 60, 80);
	const [b, h] = canvas(600, 400);
	paper(h, 600, 400, '#e6d8bc', 6);
	h.strokeStyle = 'rgba(110,80,40,0.35)';
	h.lineWidth = 2;
	h.beginPath();
	h.moveTo(0, 0);
	h.lineTo(300, 230);
	h.lineTo(600, 0);
	h.stroke();
	h.fillStyle = '#9a1d1d';
	h.beginPath();
	h.arc(300, 225, 46, 0, Math.PI * 2);
	h.fill();
	h.fillStyle = '#c23a30';
	h.beginPath();
	h.arc(296, 220, 32, 0, Math.PI * 2);
	h.fill();
	h.fillStyle = '#7a1212';
	h.font = `bold 34px ${SERIF}`;
	h.textAlign = 'center';
	h.fillText('W', 297, 232);
	return { front: tex(c), back: tex(b) };
};

/** The Colonel's calling card: engraved on the front, a hurried note on the back. */
export const cardFaces = (): Faces => {
	const [c, g] = canvas(640, 380);
	paper(g, 640, 380, '#f7f2e6', 7, 0.06);
	g.fillStyle = '#20201f';
	g.textAlign = 'center';
	g.font = `italic 46px ${SERIF}`;
	g.fillText('Colonel H. Ashby, D.S.O.', 320, 175);
	g.font = `22px ${SERIF}`;
	g.fillText('THE GRANGE · BATH', 320, 235);
	g.font = `18px ${SERIF}`;
	g.textAlign = 'left';
	g.fillText('Late 17th Lancers', 28, 350);
	const [b, h] = canvas(640, 380);
	paper(h, 640, 380, '#f4eee0', 8, 0.06);
	h.fillStyle = '#26324a';
	h.font = ink(38);
	wrap(
		h,
		'W. — the clock, at ten.\nTop of the house; nobody\nhears us up there.   — A.',
		40,
		90,
		560,
		56
	);
	return { front: tex(c), back: tex(b) };
};

/** A diary page: Lady Wren's last entry. */
export const diaryPage = (): Texture => {
	const [c, g] = canvas(520, 700);
	paper(g, 520, 700, '#f1e6cc', 11);
	g.strokeStyle = 'rgba(80,110,160,0.25)';
	for (let y = 120; y < 680; y += 44) {
		g.beginPath();
		g.moveTo(30, y + 8);
		g.lineTo(500, y + 8);
		g.stroke();
	}
	g.fillStyle = '#3a2a50';
	g.font = ink(30);
	g.fillText('23rd December', 40, 80);
	g.font = ink(31);
	wrap(
		g,
		'The Colonel insists upon the library again tonight. He will want his letters back, and I shall not give them. Pell says he will sit up in the parlour. I wish he would not.',
		40,
		124,
		450,
		44
	);
	return tex(c);
};

/** The diary's leather cover, with a gilt year. */
export const diaryCover = (): Texture => {
	const [c, g] = canvas(256, 340);
	g.fillStyle = '#4a1c22';
	g.fillRect(0, 0, 256, 340);
	g.strokeStyle = '#c9a04a';
	g.lineWidth = 3;
	g.strokeRect(18, 18, 220, 304);
	g.fillStyle = '#d8b25a';
	g.font = `italic 40px ${SERIF}`;
	g.textAlign = 'center';
	g.fillText('Diary', 128, 150);
	g.font = `26px ${SERIF}`;
	g.fillText('1888', 128, 200);
	return tex(c);
};

/** A cabinet photograph: a sepia print of the four-poster on a card mount, pencil on the back. */
export const photoFaces = (): Faces => {
	const [c, g] = canvas(480, 620);
	g.fillStyle = '#e9dcc0';
	g.fillRect(0, 0, 480, 620);
	g.fillStyle = '#6b4a2a';
	g.font = `16px ${SERIF}`;
	g.textAlign = 'center';
	g.fillText('H. HOLLOWAY · PHOTOGRAPHER · BATH', 240, 590);
	// the print
	const x = 40;
	const y = 40;
	const w = 400;
	const h = 500;
	const grad = g.createLinearGradient(0, y, 0, y + h);
	grad.addColorStop(0, '#b89a72');
	grad.addColorStop(1, '#7a5a3a');
	g.fillStyle = grad;
	g.fillRect(x, y, w, h);
	// the four-poster: posts, canopy, the bed
	g.fillStyle = '#4a3018';
	g.fillRect(x + 60, y + 90, 14, 330);
	g.fillRect(x + 300, y + 90, 14, 330);
	g.fillRect(x + 50, y + 80, 275, 26);
	g.fillStyle = '#d8c4a0';
	g.fillRect(x + 70, y + 290, 240, 90);
	g.fillStyle = '#c4ac84';
	g.fillRect(x + 70, y + 270, 70, 30);
	// a maid beside it: a dark dress, a white apron and cap
	g.fillStyle = '#2e2014';
	g.beginPath();
	g.moveTo(x + 330, y + 220);
	g.lineTo(x + 370, y + 220);
	g.lineTo(x + 385, y + 430);
	g.lineTo(x + 318, y + 430);
	g.fill();
	g.fillStyle = '#efe2c8';
	g.fillRect(x + 336, y + 260, 28, 120);
	g.beginPath();
	g.arc(x + 350, y + 200, 20, 0, Math.PI * 2);
	g.fillStyle = '#c8a888';
	g.fill();
	g.fillStyle = '#f4ead6';
	g.fillRect(x + 332, y + 178, 36, 10);
	// age: a vignette and spots
	const v = g.createRadialGradient(x + w / 2, y + h / 2, 120, x + w / 2, y + h / 2, 330);
	v.addColorStop(0, 'rgba(0,0,0,0)');
	v.addColorStop(1, 'rgba(40,20,5,0.5)');
	g.fillStyle = v;
	g.fillRect(x, y, w, h);
	const [b, hb] = canvas(480, 620);
	paper(hb, 480, 620, '#e4d6b8', 12);
	hb.fillStyle = 'rgba(110,80,50,0.5)';
	hb.font = `18px ${SERIF}`;
	hb.textAlign = 'center';
	hb.fillText('H. HOLLOWAY', 240, 520);
	hb.fillText('Artistic Photographer', 240, 545);
	hb.fillStyle = '#5a5a5a';
	hb.font = `44px ${HAND}`;
	hb.textAlign = 'left';
	wrap(hb, 'Hartley, turning down\nthe beds as always.\nChristmas \u201988', 44, 120, 400, 58);
	return { front: tex(c), back: tex(b) };
};

/** The maid's linen list, on squared paper. */
export const linenFaces = (): Faces => {
	const [c, g] = canvas(440, 600);
	paper(g, 440, 600, '#f6f2e4', 13);
	g.strokeStyle = 'rgba(80,120,170,0.18)';
	for (let i = 0; i < 600; i += 24) {
		g.beginPath();
		g.moveTo(0, i);
		g.lineTo(440, i);
		g.moveTo(i, 0);
		g.lineTo(i, 600);
		g.stroke();
	}
	g.fillStyle = '#2a2a3a';
	g.font = ink(40);
	g.fillText('Linen — Bedroom', 30, 64);
	g.font = ink(32);
	wrap(
		g,
		'Sheets ......... 2\nPillow slips ... 4\nCounterpane aired\nBed curtains drawn\n\nDone, 10 o\u2019clock.   H.',
		36,
		130,
		380,
		50
	);
	return { front: tex(c), back: tex(showThrough(c, '#f2eedf', 14)) };
};

/** The evening paper, folded to the front page, with a pencil note in the margin. */
export const paperFaces = (): Faces => {
	const [c, g] = canvas(720, 520);
	paper(g, 720, 520, '#e8e0cc', 15, 0.18);
	g.fillStyle = '#1a1a1a';
	g.textAlign = 'center';
	g.font = `bold 54px ${SERIF}`;
	g.fillText('The Evening Standard', 360, 66);
	g.fillRect(30, 82, 660, 3);
	g.font = `15px ${SERIF}`;
	g.fillText('LONDON, MONDAY, DECEMBER 23, 1888.   ONE PENNY.', 360, 104);
	g.fillRect(30, 112, 660, 1);
	g.font = `bold 28px ${SERIF}`;
	g.fillText('FOG OVER THE CITY: TRAINS DELAYED', 360, 150);
	g.textAlign = 'left';
	g.font = `13px ${SERIF}`;
	const filler =
		'The fog which settled upon the metropolis on Saturday evening continued throughout yesterday, and at noon the gas was lit in every office in the City. Traffic upon the river was entirely suspended. ';
	for (let col = 0; col < 3; col++) {
		g.save();
		g.beginPath();
		g.rect(30 + col * 165, 170, 150, 320);
		g.clip();
		wrap(g, filler.repeat(4), 30 + col * 165, 186, 150, 16);
		g.restore();
	}
	// the margin note, in pencil
	g.save();
	g.translate(545, 190);
	g.rotate(-0.06);
	g.fillStyle = 'rgba(70,70,75,0.9)';
	g.font = `30px ${HAND}`;
	wrap(g, 'Pell read this by the parlour fire all evening. Alone, he says.', 0, 20, 150, 34);
	g.restore();
	const [b, h] = canvas(720, 520);
	paper(h, 720, 520, '#e4dcc6', 16, 0.18);
	h.fillStyle = '#2a2a2a';
	h.font = `bold 30px ${SERIF}`;
	h.textAlign = 'center';
	h.fillText("PEARS' SOAP", 200, 120);
	h.fillText('BEECHAM\u2019S PILLS', 520, 300);
	h.font = `14px ${SERIF}`;
	h.textAlign = 'left';
	for (let col = 0; col < 3; col++) {
		h.save();
		h.beginPath();
		h.rect(30 + col * 230, 150, 210, 340);
		h.clip();
		wrap(h, filler.repeat(4), 30 + col * 230, 170, 210, 17);
		h.restore();
	}
	return { front: tex(c), back: tex(b) };
};

/** A telegram: a buff form with the message on pasted paper strips. */
export const telegramFaces = (): Faces => {
	const [c, g] = canvas(640, 460);
	paper(g, 640, 460, '#e9d7a6', 17, 0.1);
	g.fillStyle = '#7a2a1a';
	g.textAlign = 'center';
	g.font = `bold 30px ${SERIF}`;
	g.fillText('POST OFFICE TELEGRAPHS', 320, 54);
	g.font = `14px ${SERIF}`;
	g.fillText('Handed in at BATH at 9.52 p.m.        Received here at 10.14 p.m.', 320, 84);
	g.strokeStyle = '#7a2a1a';
	g.strokeRect(20, 100, 600, 330);
	g.textAlign = 'left';
	g.font = `bold 24px ${TYPE}`;
	const strips = [
		'TO PELL  THE DOLLHOUSE',
		'NEVER WENT UPSTAIRS STOP',
		'MAID ABOVE HIM ALL',
		'EVENING STOP  ASK HER STOP'
	];
	strips.forEach((s, i) => {
		const y = 140 + i * 66;
		g.fillStyle = '#f8f2e0';
		g.fillRect(40, y - 30, g.measureText(s).width + 30, 42);
		g.fillStyle = '#1a1a1a';
		g.fillText(s, 55, y);
	});
	return { front: tex(c), back: tex(showThrough(c, '#e4d2a0', 18)) };
};

/** Flavour: the Strand Magazine, nothing in it but stories. */
export const magazineFaces = (): Faces => {
	const [c, g] = canvas(460, 620);
	g.fillStyle = '#7fa6b8';
	g.fillRect(0, 0, 460, 620);
	g.fillStyle = '#f2ead4';
	g.fillRect(30, 30, 400, 560);
	g.fillStyle = '#2a4a6a';
	g.textAlign = 'center';
	g.font = `italic 34px ${SERIF}`;
	g.fillText('THE', 230, 100);
	g.font = `bold 60px ${SERIF}`;
	g.fillText('STRAND', 230, 170);
	g.font = `italic 34px ${SERIF}`;
	g.fillText('MAGAZINE', 230, 215);
	g.fillStyle = '#9ab4c4';
	g.fillRect(90, 260, 280, 220);
	g.fillStyle = '#2a4a6a';
	g.font = `18px ${SERIF}`;
	g.fillText('AN ILLUSTRATED MONTHLY', 230, 530);
	g.fillText('Price Sixpence', 230, 560);
	const [b, h] = canvas(460, 620);
	paper(h, 460, 620, '#ece4d0', 19);
	h.fillStyle = '#2a2a2a';
	h.font = `bold 34px ${SERIF}`;
	h.textAlign = 'center';
	h.fillText('BOVRIL', 230, 200);
	h.font = `18px ${SERIF}`;
	h.fillText('For the invalid and the robust alike.', 230, 240);
	return { front: tex(c), back: tex(b) };
};

/** Flavour: Mrs Bramble's recipe card for seed cake. */
export const recipeFaces = (): Faces => {
	const [c, g] = canvas(560, 380);
	paper(g, 560, 380, '#f3e9d0', 21, 0.14);
	g.fillStyle = '#4a2a18';
	g.font = ink(36);
	g.fillText('Seed Cake', 30, 60);
	g.font = ink(26);
	wrap(
		g,
		'1 lb flour, \u00bd lb butter, \u00bd lb sugar, 4 eggs, 1 oz caraway seeds. Beat the butter to a cream; a moderate oven, two hours.',
		30,
		110,
		500,
		36
	);
	return { front: tex(c), back: tex(showThrough(c, '#efe4cc', 22)) };
};
