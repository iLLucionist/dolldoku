/**
 * SPIKE-006 (throwaway): the clue-found reward. A theme declares a `RewardSpec` through its
 * `effects.reward` (as it declares ambient effects): how the burst looks, which progress indicator it
 * shows, and which synthesized voice plays. This module holds the spec type, the escalation tiers, and
 * the painter of the hero moment's visuals: a full-screen 2D canvas over everything (the inspect view
 * included) with a bloom on the paper, a themed burst, and the polaroid flying into the indicator.
 * It never touches WebGL, so the cached house is never redrawn for it.
 */

/** The progress indicator a theme shows: wax seals, console lamps, a punch card, baubles. */
export type IndicatorKind =
	| 'seals'
	| 'lamps'
	| 'punchcard'
	| 'baubles'
	// SPIKE-008: black candles lighting on a mantel strip (the haunted house)
	| 'candles'
	// SPIKE-010: red hanko seals on washi (the ryokan)
	| 'hanko'
	// SPIKE-009: evidence tags on a string (the courthouse)
	| 'tags'
	// SPIKE-011: catalogue tags on a mahogany rail (the museum)
	| 'catalogue';
/** The burst's look: gilt sparkles, scan rings and sparks, phosphor pixels, snowflakes. */
export type BurstKind =
	| 'sparkle'
	| 'rings'
	| 'pixels'
	| 'snow'
	// SPIKE-008: pale wisps curling upward (the haunted house)
	| 'wisps'
	// SPIKE-010: maple leaves thrown out, fluttering down (the ryokan)
	| 'leaves'
	// SPIKE-011: a lens star and settling gilt dust (the museum)
	| 'glint';
/** The synthesized voice: a music box, an aether relay and chime, a mainframe printer, sleigh bells. */
export type VoiceKind =
	| 'musicbox'
	| 'aether'
	| 'mainframe'
	| 'sleigh'
	// SPIKE-008: a glass harp (the haunted house)
	| 'glassharp'
	// SPIKE-010: a koto (the ryokan)
	| 'koto'
	// SPIKE-009: a gavel and a bell (the courthouse)
	| 'gavel'
	// SPIKE-011: a brass hand-bell and an accession stamp (the museum)
	| 'museum';

/** What a theme declares for its reward. */
export type RewardSpec = {
	indicator: IndicatorKind;
	burst: BurstKind;
	voice: VoiceKind;
	/** The burst's colours, brightest first. */
	colors: string[];
	/** The bloom behind the paper (an rgb triple, 0-255). */
	glow: [number, number, number];
	/** The line shown when a suspect's clues are all found, and when the case's are. */
	words: { suspect: (name: string) => string; all: string };
};

/** How big the moment is: a clue, a suspect's last clue, the case's last clue. */
export type Tier = 1 | 2 | 3;

/** The tier of the find that brought `found` (ids, in order) to its length. */
export const tierOf = (
	found: string[],
	suspectOf: (id: string) => string,
	cluesOfSuspect: (s: string) => string[],
	total: number
): Tier => {
	if (found.length >= total) return 3;
	const s = suspectOf(found[found.length - 1]);
	return cluesOfSuspect(s).every((c) => found.includes(c)) ? 2 : 1;
};

/** A tiny seeded generator, so a moment looks the same each time (and no Math.random in the repo's style). */
export const lcg = (seed: number): (() => number) => {
	let s = seed >>> 0 || 1;
	return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
};

type Shape = 'star' | 'dot' | 'square' | 'ring' | 'streak' | 'flake' | 'glyph' | 'leaf'; // SPIKE-010: leaf
type Particle = {
	x: number;
	y: number;
	vx: number;
	vy: number;
	/** Seconds to wait, seconds alive, seconds lived. */
	delay: number;
	life: number;
	age: number;
	size: number;
	grow: number;
	rot: number;
	vr: number;
	color: string;
	shape: Shape;
	glyph?: string;
	/** Downward pull, px/s². */
	gravity: number;
	drag: number;
	twinkle: number;
};
type Bloom = {
	x: number;
	y: number;
	r: number;
	rgb: [number, number, number];
	age: number;
	life: number;
	peak: number;
};
type Flight = {
	img: CanvasImageSource;
	from: DOMRect;
	to: () => DOMRect | null;
	age: number;
	dur: number;
	delay: number;
	spin: number;
	done: () => void;
};

const TAU = Math.PI * 2;
const ease = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** The emitters: particles for a burst of `kind` at (x, y), scaled by the tier. */
const emit = (
	kind: BurstKind,
	x: number,
	y: number,
	tier: Tier,
	colors: string[],
	r: () => number,
	scale: number,
	/** Particles start anywhere within this radius (px) of (x, y): the whole paper twinkles. */
	spread = 0
): Particle[] => {
	const out: Particle[] = [];
	const n = [0, 34, 52, 80][tier];
	const pick = (): string => colors[Math.floor(r() * colors.length)];
	const base = (o: Partial<Particle>): Particle => {
		const ra = r() * TAU;
		const rr = Math.sqrt(r()) * spread;
		return {
			x: x + Math.cos(ra) * rr,
			y: y + Math.sin(ra) * rr * 1.2,
			vx: 0,
			vy: 0,
			delay: 0,
			life: 0.9,
			age: 0,
			size: 6,
			grow: 0,
			rot: r() * TAU,
			vr: 0,
			color: pick(),
			shape: 'dot',
			gravity: 0,
			drag: 2.5,
			twinkle: 0,
			...o
		};
	};
	const wave = (count: number, delay: number, speed: number): void => {
		for (let i = 0; i < count; i++) {
			const a = r() * TAU;
			const v = speed * (0.35 + r() * 0.75) * scale;
			const d = delay + r() * 0.12;
			if (kind === 'sparkle')
				out.push(
					base({
						vx: Math.cos(a) * v,
						vy: Math.sin(a) * v - 40 * scale,
						delay: d,
						life: 0.7 + r() * 0.6,
						size: (3 + r() * 6) * scale,
						shape: r() < 0.55 ? 'star' : 'dot',
						gravity: -30 * scale,
						vr: (r() - 0.5) * 6,
						twinkle: 10 + r() * 14
					})
				);
			// SPIKE-010: maple leaves, thrown out then fluttering down, turning as they fall
			else if (kind === 'leaves')
				out.push(
					base({
						vx: Math.cos(a) * v * 0.7,
						vy: Math.sin(a) * v * 0.7 - 60 * scale,
						delay: d,
						life: 1.1 + r() * 0.8,
						size: (6 + r() * 6) * scale,
						shape: 'leaf',
						gravity: 90 * scale,
						drag: 3.6,
						vr: (r() - 0.5) * 7
					})
				);
			// SPIKE-011: the museum's glint: fine gilt dust drifting out slowly and settling in the light
			else if (kind === 'glint')
				out.push(
					base({
						vx: Math.cos(a) * v * 0.45,
						vy: Math.sin(a) * v * 0.45,
						delay: d,
						life: 1.0 + r() * 0.8,
						size: (1.5 + r() * 2.5) * scale,
						shape: r() < 0.2 ? 'star' : 'dot',
						gravity: 26 * scale,
						drag: 3.6,
						twinkle: 8 + r() * 10
					})
				);
			else if (kind === 'snow')
				out.push(
					base({
						vx: Math.cos(a) * v * 0.8,
						vy: Math.sin(a) * v * 0.8,
						delay: d,
						life: 0.9 + r() * 0.7,
						size: (4 + r() * 6) * scale,
						shape: r() < 0.65 ? 'flake' : 'star',
						gravity: 70 * scale,
						drag: 3.2,
						vr: (r() - 0.5) * 3,
						twinkle: r() < 0.3 ? 12 : 0
					})
				);
			// SPIKE-008: wisps: soft pale blobs that drift up and swell, slow and floaty
			else if (kind === 'wisps')
				out.push(
					base({
						vx: Math.cos(a) * v * 0.45,
						vy: Math.sin(a) * v * 0.3 - 60 * scale,
						delay: d,
						life: 1.0 + r() * 0.8,
						size: (3 + r() * 5) * scale,
						grow: (6 + r() * 10) * scale,
						shape: 'dot',
						gravity: -90 * scale,
						drag: 2.2,
						twinkle: r() < 0.4 ? 6 : 0
					})
				);
			else if (kind === 'pixels') {
				// chunky phosphor cells on a grid, some of them characters
				const g = 9 * scale;
				const p = base({
					// moving only along the grid's axes and diagonals, like cursor blocks
					vx: Math.round(Math.cos(a) * 1.4) * v * 0.7,
					vy: Math.round(Math.sin(a) * 1.4) * v * 0.7,
					delay: d,
					life: 0.5 + r() * 0.7,
					size: g * (r() < 0.25 ? 2 : 1),
					shape: r() < 0.35 ? 'glyph' : 'square',
					glyph: '01*#+>$%'[Math.floor(r() * 8)],
					drag: 4,
					rot: 0,
					twinkle: 18
				});
				// snapped to the phosphor grid
				p.x = Math.round(p.x / g) * g;
				p.y = Math.round(p.y / g) * g;
				out.push(p);
			} else {
				// the aether: sparks along radial streaks
				out.push(
					base({
						vx: Math.cos(a) * v * 1.6,
						vy: Math.sin(a) * v * 1.6,
						delay: d,
						life: 0.35 + r() * 0.4,
						size: (2 + r() * 2) * scale,
						shape: 'streak',
						drag: 3.5,
						rot: a
					})
				);
			}
		}
	};
	wave(n, 0, 380);
	if (tier === 3) wave(n, 0.45, 520);
	// SPIKE-011: the magnifying glass's glint: one big slow-turning lens star at the heart of the find
	if (kind === 'glint')
		for (let i = 0; i < tier; i++)
			out.push(
				base({
					x,
					y,
					delay: i * 0.18,
					life: 0.9,
					size: (26 + i * 10) * scale,
					grow: 30 * scale,
					shape: 'star',
					color: colors[0],
					vr: 1.4,
					drag: 0
				})
			);
	// rings: the aether's scan rings, a soft halo for the others
	// (the others: one soft halo, and only for the case's last clue; a ring on the paper looked like a target)
	const rings = kind === 'rings' ? 2 + tier : tier === 3 ? 2 : 0;
	for (let i = 0; i < rings; i++)
		out.push(
			base({
				shape: 'ring',
				x,
				y,
				delay: i * (kind === 'rings' ? 0.12 : 0.22),
				life: 0.75,
				size: 16 * scale,
				grow: (kind === 'rings' ? 260 : 170) * scale * (tier === 3 ? 1.5 : 1),
				color: colors[i % colors.length],
				drag: 0
			})
		);
	return out;
};

/** A four-pointed star. */
const star = (g: CanvasRenderingContext2D, s: number): void => {
	g.beginPath();
	for (let i = 0; i < 8; i++) {
		const a = (i / 8) * TAU;
		const rr = i % 2 ? s * 0.28 : s;
		g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
	}
	g.closePath();
	g.fill();
};

/** SPIKE-010: a five-lobed maple leaf with a short stalk. */
const leafShape = (g: CanvasRenderingContext2D, s: number): void => {
	g.beginPath();
	for (let i = 0; i <= 10; i++) {
		const t = (i / 10) * TAU - Math.PI / 2;
		const k = i === 4 || i === 6 ? 0.7 : i % 2 === 0 ? 1 : 0.42;
		g.lineTo(Math.cos(t) * s * k, Math.sin(t) * s * k);
	}
	g.closePath();
	g.fill();
	g.lineWidth = Math.max(1, s * 0.12);
	g.beginPath();
	g.moveTo(0, 0);
	g.lineTo(0, s * 1.1);
	g.stroke();
};
/** A six-armed snowflake. */
const flake = (g: CanvasRenderingContext2D, s: number): void => {
	g.lineWidth = Math.max(1, s * 0.18);
	g.beginPath();
	for (let i = 0; i < 6; i++) {
		const a = (i / 6) * TAU;
		const cx = Math.cos(a);
		const sy = Math.sin(a);
		g.moveTo(0, 0);
		g.lineTo(cx * s, sy * s);
		// a little twig on each arm
		const bx = cx * s * 0.6;
		const by = sy * s * 0.6;
		g.moveTo(bx, by);
		g.lineTo(bx + Math.cos(a + 0.8) * s * 0.3, by + Math.sin(a + 0.8) * s * 0.3);
		g.moveTo(bx, by);
		g.lineTo(bx + Math.cos(a - 0.8) * s * 0.3, by + Math.sin(a - 0.8) * s * 0.3);
	}
	g.stroke();
};

/** The hero moment's painter: one canvas, a loop that runs only while something is moving. */
export const buildRewardFx = (canvas: HTMLCanvasElement) => {
	const g = canvas.getContext('2d')!;
	let parts: Particle[] = [];
	let blooms: Bloom[] = [];
	let flights: Flight[] = [];
	let raf = 0;
	let last = 0;
	let dpr = 1;
	/** Dev: slow motion for frame strips (0.25 = four times slower). */
	const clock = { scale: 1, manual: false };
	/** Per-frame paint cost (ms) and frame gaps (ms) while a moment runs, for the findings. */
	const perf = { frames: 0, paintMs: 0, maxPaintMs: 0, maxGapMs: 0, gaps: [] as number[] };

	const size = (): void => {
		dpr = Math.min(devicePixelRatio, 2);
		const w = Math.round(innerWidth * dpr);
		const h = Math.round(innerHeight * dpr);
		if (canvas.width !== w || canvas.height !== h) {
			canvas.width = w;
			canvas.height = h;
		}
	};

	const paint = (dt: number): void => {
		g.setTransform(1, 0, 0, 1, 0, 0);
		g.clearRect(0, 0, canvas.width, canvas.height);
		g.setTransform(dpr, 0, 0, dpr, 0, 0);
		// blooms: light added over the paper (it seems to glow from within)
		g.globalCompositeOperation = 'lighter';
		for (const b of blooms) {
			b.age += dt;
			const k = b.age / b.life;
			const a = (k < 0.15 ? k / 0.15 : Math.max(0, 1 - (k - 0.15) / 0.85)) * b.peak;
			const grad = g.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r * (0.8 + k * 0.4));
			const [cr, cg, cb] = b.rgb;
			grad.addColorStop(0, `rgba(${cr},${cg},${cb},${a})`);
			grad.addColorStop(0.45, `rgba(${cr},${cg},${cb},${a * 0.45})`);
			grad.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
			g.fillStyle = grad;
			g.fillRect(b.x - b.r * 1.3, b.y - b.r * 1.3, b.r * 2.6, b.r * 2.6);
		}
		blooms = blooms.filter((b) => b.age < b.life);
		// particles
		for (const p of parts) {
			if (p.delay > 0) {
				p.delay -= dt;
				continue;
			}
			p.age += dt;
			const f = Math.exp(-p.drag * dt);
			p.vx *= f;
			p.vy = p.vy * f + p.gravity * dt;
			p.x += p.vx * dt;
			p.y += p.vy * dt;
			p.rot += p.vr * dt;
			p.size += p.grow * dt;
			const k = p.age / p.life;
			let a = k < 0.1 ? k / 0.1 : 1 - (k - 0.1) / 0.9;
			if (p.twinkle) a *= 0.55 + 0.45 * Math.sin(p.age * p.twinkle + p.rot * 3);
			if (a <= 0) continue;
			g.globalAlpha = Math.min(1, a);
			g.fillStyle = g.strokeStyle = p.color;
			g.save();
			g.translate(p.x, p.y);
			g.rotate(p.rot);
			if (p.shape === 'star') star(g, p.size);
			else if (p.shape === 'flake') flake(g, p.size);
			else if (p.shape === 'leaf')
				leafShape(g, p.size); // SPIKE-010
			else if (p.shape === 'square')
				g.fillRect(-p.size / 2, -p.size / 2, p.size * 0.86, p.size * 0.86);
			else if (p.shape === 'glyph') {
				g.font = `bold ${p.size * 1.6}px "Courier New", monospace`;
				g.textAlign = 'center';
				g.textBaseline = 'middle';
				g.fillText(p.glyph ?? '*', 0, 0);
			} else if (p.shape === 'streak') {
				const len = Math.hypot(p.vx, p.vy) * 0.05 + p.size;
				g.lineWidth = p.size * 0.6;
				g.lineCap = 'round';
				g.beginPath();
				g.moveTo(0, 0);
				g.lineTo(-len, 0);
				g.stroke();
			} else if (p.shape === 'ring') {
				g.lineWidth = 2.2 * (1 - k) + 0.5;
				g.beginPath();
				g.arc(0, 0, p.size, 0, TAU);
				g.stroke();
			} else {
				g.beginPath();
				g.arc(0, 0, p.size * 0.5, 0, TAU);
				g.fill();
			}
			g.restore();
		}
		parts = parts.filter((p) => p.delay > 0 || p.age < p.life);
		g.globalAlpha = 1;
		g.globalCompositeOperation = 'source-over';
		// the polaroid flying into the indicator: an arc, shrinking, a little spin
		for (const fl of flights) {
			if (fl.delay > 0) {
				fl.delay -= dt;
				continue;
			}
			fl.age += dt;
			const to = fl.to();
			const k = Math.min(1, fl.age / fl.dur);
			const e = ease(k);
			const a = fl.from;
			const b = to ?? a;
			const ax = a.x + a.width / 2;
			const ay = a.y + a.height / 2;
			const bx = b.x + b.width / 2;
			const by = b.y + b.height / 2;
			// a lift on the way (a thrown card, not a slide)
			const lift = Math.sin(e * Math.PI) * Math.min(160, Math.hypot(bx - ax, by - ay) * 0.35);
			const x = ax + (bx - ax) * e;
			const y = ay + (by - ay) * e - lift;
			const s = a.width + (Math.max(14, b.width) - a.width) * e;
			g.save();
			g.translate(x, y);
			g.rotate(fl.spin * Math.sin(e * Math.PI) - 0.06);
			g.globalAlpha = k > 0.85 ? 1 - (k - 0.85) / 0.15 : 1;
			g.shadowColor = 'rgba(0,0,0,0.4)';
			g.shadowBlur = 10;
			g.shadowOffsetY = 4;
			// a white polaroid border, thicker at the bottom
			const border = s * 0.08;
			g.fillStyle = '#fbf8f0';
			g.fillRect(-s / 2 - border, -s / 2 - border, s + border * 2, s + border * 3.2);
			g.shadowColor = 'transparent';
			g.drawImage(fl.img, -s / 2, -s / 2, s, s);
			g.restore();
			if (k >= 1) fl.done();
		}
		flights = flights.filter((f) => f.age < f.dur);
	};

	const loop = (now: number): void => {
		const gap = last ? now - last : 16;
		const dt = Math.min(0.05, gap / 1000) * clock.scale;
		last = now;
		const s = performance.now();
		paint(dt);
		const ms = performance.now() - s;
		perf.frames++;
		perf.paintMs += ms;
		perf.maxPaintMs = Math.max(perf.maxPaintMs, ms);
		if (perf.frames > 1) {
			perf.maxGapMs = Math.max(perf.maxGapMs, gap);
			perf.gaps.push(+gap.toFixed(1));
		}
		if (parts.length || blooms.length || flights.length) raf = requestAnimationFrame(loop);
		else {
			raf = 0;
			last = 0;
			g.setTransform(1, 0, 0, 1, 0, 0);
			g.clearRect(0, 0, canvas.width, canvas.height);
		}
	};
	const run = (): void => {
		if (!raf && !clock.manual) {
			size();
			raf = requestAnimationFrame(loop);
		}
	};

	return {
		perf,
		clock,
		/** Resets the perf counters (at the start of a moment). */
		resetPerf: (): void => {
			Object.assign(perf, { frames: 0, paintMs: 0, maxPaintMs: 0, maxGapMs: 0, gaps: [] });
		},
		/** A burst of `kind` at (x, y) CSS px, with a bloom of radius `r` behind it. */
		burst: (
			spec: RewardSpec,
			x: number,
			y: number,
			r: number,
			tier: Tier,
			seed: number,
			scale = 1,
			spread = 0
		): void => {
			parts.push(...emit(spec.burst, x, y, tier, spec.colors, lcg(seed), scale, spread));
			blooms.push({
				x,
				y,
				r,
				rgb: spec.glow,
				age: 0,
				life: 0.8 + tier * 0.15,
				peak: 0.5 + tier * 0.12
			});
			run();
		},
		/** A soft glow alone (the prop settling in the house, a slot lighting). */
		glow: (
			rgb: [number, number, number],
			x: number,
			y: number,
			r: number,
			life = 0.7,
			peak = 0.4
		): void => {
			blooms.push({ x, y, r, rgb, age: 0, life, peak });
			run();
		},
		/** The polaroid flies from `from` to wherever `to` is now; `done` when it lands. */
		fly: (
			img: CanvasImageSource,
			from: DOMRect,
			to: () => DOMRect | null,
			delay: number,
			dur: number,
			done: () => void
		): void => {
			flights.push({ img, from, to, age: 0, dur, delay, spin: 0.5, done });
			run();
		},
		/** Skips to the end: lands every flight now, clears the rest. */
		skip: (): void => {
			for (const f of flights) f.done();
			flights = [];
			parts = [];
			blooms = [];
		},
		/** Dev (manual clock): paints one frame `dt` seconds on; returns its paint time in ms. */
		step: (dt: number): number => {
			size();
			const s = performance.now();
			paint(dt);
			return performance.now() - s;
		},
		/** Something is still moving. */
		live: (): boolean => !!(parts.length || blooms.length || flights.length),
		busy: (): boolean => !!raf,
		dispose: (): void => cancelAnimationFrame(raf)
	};
};
