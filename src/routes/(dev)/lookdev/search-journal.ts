/**
 * SPIKE-004 (throwaway): the owner's journal, painted on canvases. Four pages: the case and a tally
 * per suspect; Colonel Ashby and Miss Hartley; Mrs Bramble and Mr Pell; a notes grid of the board.
 * Each found clue is a pencil line in the owner's hand (Caveat, OFL) beside a taped polaroid of where
 * it was found; each missing one an empty dashed frame. An entry can be painted part-way written
 * (`progress` 0–1), for the write-on animation. The same painter draws the big reading view and the
 * small texture on the journal lying beside the house.
 */
import { CLUES, cluesOf, SUSPECTS, type Clue } from './search-case.ts';
import { HAND, wrap } from './search-paper.ts';

/** A page's size in logical pixels (the painter scales it). */
export const PAGE = { w: 600, h: 840 };
export const PAGES = 4;

/** What the pages show: which clues are found, their photos, and how far each is written (0–1). */
export type JournalModel = {
	found: string[];
	photos: Map<string, HTMLCanvasElement>;
	progress: Map<string, number>;
};

const GRAPHITE = 'rgba(52,52,60,0.9)';
const FAINT = 'rgba(80,80,90,0.45)';
type Ctx = CanvasRenderingContext2D;

/** Ruled cream paper with a red margin; `left` pages put the margin and the shadow on the other side. */
const paperBg = (g: Ctx, left: boolean): void => {
	const { w, h } = PAGE;
	g.fillStyle = '#f2ead6';
	g.fillRect(0, 0, w, h);
	g.strokeStyle = 'rgba(90,130,180,0.22)';
	g.lineWidth = 1;
	for (let y = 120; y < h - 30; y += 36) {
		g.beginPath();
		g.moveTo(24, y);
		g.lineTo(w - 24, y);
		g.stroke();
	}
	g.strokeStyle = 'rgba(200,80,80,0.35)';
	g.beginPath();
	const mx = left ? w - 60 : 60;
	g.moveTo(mx, 0);
	g.lineTo(mx, h);
	g.stroke();
	// the gutter's shadow
	const grad = left ? g.createLinearGradient(w, 0, w - 70, 0) : g.createLinearGradient(0, 0, 70, 0);
	grad.addColorStop(0, 'rgba(70,45,20,0.28)');
	grad.addColorStop(1, 'rgba(70,45,20,0)');
	g.fillStyle = grad;
	g.fillRect(0, 0, w, h);
};

/** Pencil text: two passes, the second slightly offset and fainter, for a grainy graphite stroke. */
const pencil = (g: Ctx, draw: () => void): void => {
	g.fillStyle = GRAPHITE;
	draw();
	g.save();
	g.globalAlpha = 0.22;
	g.translate(0.7, 0.5);
	draw();
	g.restore();
};

/** Splits `text` into lines no wider than `width`. */
const lines = (g: Ctx, text: string, width: number): string[] => {
	const out: string[] = [];
	let line = '';
	for (const word of text.split(' ')) {
		const next = line ? `${line} ${word}` : word;
		if (g.measureText(next).width > width && line) {
			out.push(line);
			line = word;
		} else line = next;
	}
	out.push(line);
	return out;
};

/** Writes `text` in pencil, revealed left to right up to `p` (0–1), with the pencil's tip at the edge. */
const writeOn = (
	g: Ctx,
	text: string,
	x: number,
	y: number,
	width: number,
	lead: number,
	p: number
): number => {
	const ls = lines(g, text, width);
	const total = ls.reduce((s, l) => s + g.measureText(l).width, 0);
	let left = p * total;
	ls.forEach((l, i) => {
		const lw = g.measureText(l).width;
		const show = Math.max(0, Math.min(lw, left));
		left -= lw;
		if (show <= 0) return;
		const ly = y + i * lead;
		g.save();
		g.beginPath();
		g.rect(x - 4, ly - lead, show + 4, lead * 1.4);
		g.clip();
		pencil(g, () => g.fillText(l, x, ly));
		g.restore();
		if (show < lw && p < 1) {
			// the pencil's tip
			g.fillStyle = 'rgba(40,40,45,0.8)';
			g.beginPath();
			g.arc(x + show, ly - 6, 3, 0, Math.PI * 2);
			g.fill();
		}
	});
	return y + ls.length * lead;
};

/** A taped polaroid of `photo` at (x, y), turned `rot`; `p` < 1 drops it in. Empty frame when no photo. */
const polaroid = (
	g: Ctx,
	photo: HTMLCanvasElement | undefined,
	x: number,
	y: number,
	rot: number,
	p = 1
): void => {
	const W = 118;
	const H = 138;
	g.save();
	const e = 1 - (1 - p) ** 3;
	g.translate(x + W / 2, y + H / 2 - (1 - e) * 30);
	g.rotate(rot + (1 - e) * 0.25);
	g.globalAlpha = e;
	if (!photo) {
		g.setLineDash([6, 6]);
		g.strokeStyle = FAINT;
		g.lineWidth = 2;
		g.strokeRect(-W / 2, -H / 2, W, H);
		g.setLineDash([]);
		g.fillStyle = FAINT;
		g.font = `54px ${HAND}`;
		g.textAlign = 'center';
		g.fillText('?', 0, 8);
		g.restore();
		return;
	}
	g.shadowColor = 'rgba(40,25,10,0.35)';
	g.shadowBlur = 10;
	g.shadowOffsetY = 4;
	g.fillStyle = '#fbf8f0';
	g.fillRect(-W / 2, -H / 2, W, H);
	g.shadowColor = 'transparent';
	g.drawImage(photo, -W / 2 + 9, -H / 2 + 9, W - 18, W - 18);
	// tape across the top
	g.fillStyle = 'rgba(232,220,180,0.75)';
	g.rotate(-0.12);
	g.fillRect(-30, -H / 2 - 8, 60, 20);
	g.restore();
};

/** "1 of 2", circled, and filled or empty dots. */
const tally = (g: Ctx, found: number, total: number, x: number, y: number): void => {
	g.font = `30px ${HAND}`;
	g.textAlign = 'right';
	pencil(g, () => g.fillText(`${found} of ${total}`, x, y));
	g.textAlign = 'left';
	for (let i = 0; i < total; i++) {
		g.beginPath();
		g.arc(x - 92 - (total - 1 - i) * 18, y - 9, 6, 0, Math.PI * 2);
		g.strokeStyle = GRAPHITE;
		g.lineWidth = 1.6;
		g.stroke();
		if (i < found) {
			g.fillStyle = GRAPHITE;
			g.fill();
		}
	}
};

/** A wavy pencil underline. */
const underline = (g: Ctx, x: number, y: number, w: number): void => {
	g.strokeStyle = GRAPHITE;
	g.lineWidth = 1.6;
	g.beginPath();
	for (let i = 0; i <= w; i += 6) g.lineTo(x + i, y + Math.sin(i * 0.15) * 1.6);
	g.stroke();
};

/** The case page: the morning's note, the rules in brief, a tally per suspect. */
const casePage = (g: Ctx, m: JournalModel): void => {
	g.font = `28px ${HAND}`;
	g.textAlign = 'right';
	pencil(g, () => g.fillText('24th December', PAGE.w - 80, 60));
	g.textAlign = 'left';
	g.font = `bold 50px ${HAND}`;
	pencil(g, () => g.fillText('The Wren affair', 50, 112));
	underline(g, 50, 122, 300);
	g.font = `29px ${HAND}`;
	const y = (() => {
		let yy = 0;
		pencil(
			g,
			() =>
				(yy = wrap(
					g,
					'Woke to find the dolls moved in the night again. Lady Wren has been murdered, somewhere in the house. Four were up: the Colonel, Hartley, Mrs Bramble and Pell. Whatever they left behind is still in the house.',
					50,
					172,
					500,
					36
				))
		);
		return yy;
	})();
	// the rules, boxed
	g.strokeStyle = FAINT;
	g.lineWidth = 1.4;
	g.strokeRect(46, y + 4, 508, 112);
	g.font = `25px ${HAND}`;
	pencil(g, () =>
		wrap(
			g,
			'One of us in every row and every column. Nobody on furniture you can\u2019t stand on. The murderer is the only one in her room.',
			60,
			y + 38,
			480,
			30
		)
	);
	let yy = y + 172;
	g.font = `bold 32px ${HAND}`;
	const n = m.found.length;
	pencil(g, () => g.fillText(`Clues: ${n} found, ${CLUES.length - n} still to find`, 50, yy));
	underline(g, 50, yy + 8, 380);
	yy += 58;
	for (const s of SUSPECTS) {
		const all = cluesOf(s.id);
		const f = all.filter((c) => m.found.includes(c.id)).length;
		g.font = `31px ${HAND}`;
		pencil(g, () => g.fillText(s.name, 64, yy));
		tally(g, f, all.length, PAGE.w - 80, yy);
		yy += 50;
	}
};

/** One suspect's section: the name and tally, then each clue (written or an empty frame). */
const section = (g: Ctx, id: string, top: number, m: JournalModel): void => {
	const s = SUSPECTS.find((x) => x.id === id)!;
	const all = cluesOf(id);
	const found = all.filter((c) => m.found.includes(c.id));
	g.font = `bold 42px ${HAND}`;
	pencil(g, () => g.fillText(s.name, 70, top + 40));
	underline(g, 70, top + 50, g.measureText(s.name).width);
	tally(g, found.length, all.length, PAGE.w - 50, top + 40);
	let y = top + 70;
	all.forEach((c: Clue, i) => {
		const done = m.found.includes(c.id);
		const p = done ? (m.progress.get(c.id) ?? 1) : 0;
		const rot = i % 2 ? 0.05 : -0.04;
		polaroid(g, done ? m.photos.get(c.id) : undefined, 66, y, rot, done ? Math.min(1, p / 0.3) : 1);
		if (done) {
			g.font = `31px ${HAND}`;
			const after = writeOn(g, c.text, 206, y + 40, 350, 34, Math.max(0, (p - 0.25) / 0.65));
			if (p >= 0.9) {
				g.font = `22px ${HAND}`;
				g.fillStyle = FAINT;
				g.globalAlpha = Math.min(1, (p - 0.9) / 0.1);
				wrap(g, `\u2014 ${c.where}`, 214, after + 4, 330, 24);
				g.globalAlpha = 1;
			}
		} else {
			g.font = `26px ${HAND}`;
			g.fillStyle = FAINT;
			g.fillText('still to find\u2026', 206, y + 72);
		}
		y += 148;
	});
};

/** The notes grid: the board in pencil, the rooms outlined and named. */
const notesPage = (g: Ctx): void => {
	g.font = `bold 40px ${HAND}`;
	pencil(g, () => g.fillText('The house, from above', 70, 80));
	underline(g, 70, 90, 330);
	const x0 = 110;
	const y0 = 170;
	const c = 80;
	g.strokeStyle = FAINT;
	g.lineWidth = 1;
	for (let i = 0; i <= 5; i++) {
		g.beginPath();
		g.moveTo(x0 + i * c, y0);
		g.lineTo(x0 + i * c, y0 + 5 * c);
		g.moveTo(x0, y0 + i * c);
		g.lineTo(x0 + 5 * c, y0 + i * c);
		g.stroke();
	}
	g.font = `26px ${HAND}`;
	g.textAlign = 'center';
	for (let i = 0; i < 5; i++) {
		pencil(g, () => g.fillText('ABCDE'[i], x0 + i * c + c / 2, y0 - 12));
		pencil(g, () => g.fillText(String(i + 1), x0 - 22, y0 + i * c + c / 2 + 8));
	}
	// rooms: library A1–C3, bedroom D1–E3, kitchen A4–B5, parlour C4–E5
	g.strokeStyle = GRAPHITE;
	g.lineWidth = 3;
	const room = (a: number, b: number, w: number, h: number, name: string): void => {
		g.strokeRect(x0 + a * c, y0 + b * c, w * c, h * c);
		g.font = `24px ${HAND}`;
		pencil(g, () => g.fillText(name, x0 + (a + w / 2) * c, y0 + (b + h / 2) * c + 8));
	};
	room(0, 0, 3, 3, 'library');
	room(3, 0, 2, 3, 'bedroom');
	room(0, 3, 2, 2, 'kitchen');
	room(2, 3, 3, 2, 'parlour');
	g.textAlign = 'left';
	g.font = `26px ${HAND}`;
	pencil(g, () =>
		wrap(
			g,
			'(put a cross where nobody can stand; the dolls go on the board downstairs)',
			70,
			y0 + 5 * c + 60,
			460,
			32
		)
	);
};

/** Paints page `n` at scale `s` into `g` (which must be PAGE × s in size). */
export const paintPage = (g: Ctx, n: number, s: number, m: JournalModel): void => {
	g.save();
	g.scale(s, s);
	g.textAlign = 'left';
	g.textBaseline = 'alphabetic';
	paperBg(g, n % 2 === 0);
	if (n === 0) casePage(g, m);
	else if (n === 1) {
		section(g, 'ashby', 40, m);
		section(g, 'hartley', 420, m);
	} else if (n === 2) {
		section(g, 'bramble', 40, m);
		section(g, 'pell', 420, m);
	} else notesPage(g);
	// the page number, bottom corner
	g.font = `22px ${HAND}`;
	g.fillStyle = FAINT;
	g.textAlign = n % 2 === 0 ? 'left' : 'right';
	g.fillText(String(n + 1), n % 2 === 0 ? 40 : PAGE.w - 40, PAGE.h - 24);
	g.restore();
};

/** The page a clue is written on. */
export const pageOf = (clue: string): number => {
	const c = CLUES.find((x) => x.id === clue);
	return c && ['ashby', 'hartley'].includes(c.suspect) ? 1 : 2;
};

/** Paints the spread holding page `n` (pages n − n % 2 and the next) into `canvas`, at scale `s`. */
export const paintSpread = (
	canvas: HTMLCanvasElement,
	n: number,
	s: number,
	m: JournalModel
): void => {
	const w = Math.round(PAGE.w * s);
	const h = Math.round(PAGE.h * s);
	if (canvas.width !== w * 2 || canvas.height !== h) {
		canvas.width = w * 2;
		canvas.height = h;
	}
	const g = canvas.getContext('2d')!;
	const first = n - (n % 2);
	paintPage(g, first, s, m);
	g.save();
	g.translate(w, 0);
	paintPage(g, first + 1, s, m);
	g.restore();
};
