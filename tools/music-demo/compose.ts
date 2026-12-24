/**
 * compose.ts — seeded generative composer for the background-music demo (throwaway spike), version 3.
 *
 * Generative ambient in the manner of Eno's "Music for Airports": a handful of short, soft piano
 * phrases, each repeating on its own period (17 to 41 s, none dividing another), so they drift against
 * each other and the combinations keep changing. Under them a slow string pad moves through four chords
 * (one a minute), a low piano note marks each chord, and a music box adds a rare high note.
 * All melodic notes come from D minor pentatonic (D F G A C), which is consonant over every chord,
 * so any overlap sounds intended.
 *
 * Time is in seconds (tempo 60, so one beat = one second); the loop is 240 s. A 16-bar (64 s) pre-roll
 * copies the loop's end before it, so the mixer can cut a loop whose start already holds its own tails.
 *
 * Usage: node compose.ts --seed 7 --out .cache/out/midi
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const PPQ = 480;
const BPM = 60;
const LOOP_BARS = 60; // 60 bars of 4 s = 240 s
const PREROLL_BARS = 16; // 64 s: covers the last pad chord (starts 60 s before the end), so its tail is in bar 1
const LOOP = LOOP_BARS * 4;

type Note = { t: number; len: number; pitch: number; vel: number; jit?: number };
type Part = { name: string; channel: number; program: number; jitter: number; notes: Note[] };

// ---------- seeded RNG (mulberry32 + FNV-1a forks, ADR 0003 style) ----------

type Rng = {
	next: () => number;
	range: (a: number, b: number) => number;
	int: (a: number, b: number) => number;
	pick: <T>(xs: readonly T[]) => T;
	chance: (p: number) => boolean;
	fork: (label: string) => Rng;
};

const fnv1a = (s: string): number => {
	let h = 2166136261;
	for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
	return h >>> 0;
};

const mulberry32 = (seed: number) => {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) | 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
};

/** A deterministic RNG; `fork(label)` gives each subsystem its own independent stream. */
const rngFrom = (seed: number): Rng => {
	const next = mulberry32(seed);
	return {
		next,
		range: (a, b) => a + next() * (b - a),
		int: (a, b) => a + Math.floor(next() * (b - a + 1)),
		pick: (xs) => xs[Math.floor(next() * xs.length)],
		chance: (p) => next() < p,
		fork: (label) => rngFrom(fnv1a(`${seed}:${label}`))
	};
};

// ---------- material ----------

/** D minor pentatonic across the piano's sweet middle: D4 F4 G4 A4 C5 D5 F5 G5 A5 C6. */
const PENTA = [62, 65, 67, 69, 72, 74, 77, 79, 81, 84];

/** Four chords, one a minute: pad voicing (MIDI notes) and the low piano root. */
const CHORDS: { at: number; pad: number[]; low: number }[] = [
	{ at: 0, pad: [50, 57, 62, 64, 69], low: 38 }, // Dm(add9)
	{ at: 60, pad: [46, 53, 57, 62, 69], low: 34 }, // Bbmaj7
	{ at: 120, pad: [41, 53, 57, 60, 67], low: 41 }, // F(add9)
	{ at: 180, pad: [48, 55, 60, 62, 67], low: 36 } // C(add9), leading back to Dm
];

/** A phrase: a few notes (pentatonic index, onset within the phrase in s) repeating every `period` s. */
type Loop = { notes: [number, number][]; period: number; offset: number; vel: number };

/** Builds a short phrase of 2 to 4 notes that moves by small steps, spread over a few seconds. */
const phrase = (rng: Rng, lo: number, hi: number): [number, number][] => {
	const n = rng.int(2, 4);
	let idx = rng.int(lo, hi);
	let t = 0;
	return Array.from({ length: n }, (_, i) => {
		if (i > 0) {
			const step = rng.pick([-2, -1, 1, 1, 2]);
			// bounce off the range edges rather than repeat a note
			idx = idx + step >= lo && idx + step <= hi ? idx + step : idx - step;
			t += rng.pick([0.75, 1, 1.5, 2]);
		}
		return [idx, t];
	});
};

/** Every onset of a looping phrase inside [0, LOOP), with the odd repeat left out so it never ticks like a clock. */
const unroll = (loop: Loop, rng: Rng, len: number): Note[] => {
	const notes: Note[] = [];
	for (let start = loop.offset; start < LOOP; start += loop.period) {
		if (rng.chance(0.15)) continue;
		const lift = rng.range(-6, 6);
		for (const [idx, dt] of loop.notes) {
			const t = start + dt;
			if (t < LOOP) notes.push({ t, len, pitch: PENTA[idx], vel: Math.round(loop.vel + lift + rng.range(-4, 4)) });
		}
	}
	return notes;
};

/** The piano: five drifting phrases plus a low root at each chord change (and halfway through it). */
const pianoPart = (rng: Rng): Note[] => {
	const periods = [17.3, 23.9, 29.1, 31.7, 41.3];
	const loops: Loop[] = periods.map((period, i) => ({
		notes: phrase(rng, i < 2 ? 2 : 0, i < 2 ? 9 : 6),
		period,
		offset: rng.range(0, period),
		vel: rng.int(34, 46)
	}));
	const lows = CHORDS.flatMap((c) => [
		{ t: c.at + 0.2, len: 10, pitch: c.low, vel: 40 },
		{ t: c.at + 30.2, len: 10, pitch: c.low + 12, vel: 32 }
	]);
	return [...loops.flatMap((l) => unroll(l, rng, 6)), ...lows];
};

/** Slow strings holding each chord for its minute, overlapping slightly into the next. */
const padPart = (): Note[] =>
	CHORDS.flatMap((c) => c.pad.map((pitch, i) => ({ t: c.at, len: 61.5, pitch, vel: i === 0 ? 46 : 38 })));

/** Music box: a rare high note or two, an octave above the piano, on its own slow cycle. */
const musicboxPart = (rng: Rng): Note[] =>
	unroll({ notes: phrase(rng, 5, 9), period: 37.7, offset: rng.range(5, 20), vel: 40 }, rng, 3).map((n) => ({
		...n,
		pitch: n.pitch + 12
	}));

// ---------- humanising, pre-roll, MIDI ----------

/** Nudges timing (ticks) and velocity a little, deterministically. */
const humanise = (notes: Note[], rng: Rng, jitter: number): Note[] =>
	notes.map((n) => ({
		...n,
		jit: jitter ? rng.int(-jitter, jitter) : 0,
		vel: Math.max(1, Math.min(127, n.vel + rng.int(-2, 2)))
	}));

/** Prepends the loop's last PREROLL_BARS bars (and anything still ringing into them), then the loop. */
const withPreroll = (notes: Note[]): Note[] => {
	const pre = LOOP - PREROLL_BARS * 4;
	return [
		...notes.filter((n) => n.t + n.len > pre).map((n) => ({ ...n, t: n.t - pre })).filter((n) => n.t >= 0),
		...notes.map((n) => ({ ...n, t: n.t + PREROLL_BARS * 4 }))
	];
};

const vlq = (n: number): number[] => {
	const out = [n & 0x7f];
	for (let v = n >> 7; v > 0; v >>= 7) out.unshift((v & 0x7f) | 0x80);
	return out;
};

/** Serialises one part to a format-0 Standard MIDI File. */
const toSmf = (part: Part, endBeat: number): Uint8Array => {
	const ch = part.channel;
	const tick = (b: number) => Math.round(b * PPQ);
	const timed = part.notes
		.map((n) => ({ on: Math.max(0, tick(n.t) + (n.jit ?? 0)), off: tick(n.t + n.len) + (n.jit ?? 0), pitch: n.pitch, vel: n.vel }))
		.sort((a, b) => a.on - b.on || a.pitch - b.pitch);
	// a note re-struck while still sounding would be cut by the earlier note-off: end the earlier one first
	const clipped = timed.map((n, i) => {
		const nextSame = timed.slice(i + 1).find((m) => m.pitch === n.pitch);
		return nextSame && nextSame.on < n.off ? { ...n, off: Math.max(n.on + 1, nextSame.on - 1) } : n;
	});
	const tempo = Math.round(60_000_000 / BPM);
	const events: { tick: number; order: number; bytes: number[] }[] = [
		{ tick: 0, order: 0, bytes: [0xff, 0x51, 0x03, (tempo >> 16) & 0xff, (tempo >> 8) & 0xff, tempo & 0xff] },
		{ tick: 0, order: 0, bytes: [0xff, 0x58, 0x04, 4, 2, 24, 8] },
		{ tick: 0, order: 0, bytes: [0xc0 | ch, part.program] },
		{ tick: 0, order: 0, bytes: [0xb0 | ch, 7, 100] },
		{ tick: 0, order: 0, bytes: [0xb0 | ch, 10, 64] },
		{ tick: 0, order: 0, bytes: [0xb0 | ch, 91, 0] },
		{ tick: 0, order: 0, bytes: [0xb0 | ch, 93, 0] },
		...clipped.flatMap((n) => [
			{ tick: n.on, order: 2, bytes: [0x90 | ch, n.pitch, n.vel] },
			{ tick: n.off, order: 1, bytes: [0x80 | ch, n.pitch, 0] }
		])
	].sort((a, b) => a.tick - b.tick || a.order - b.order);
	const end = Math.max(Math.round(endBeat * PPQ), events[events.length - 1].tick);
	const bytes: number[] = [];
	let last = 0;
	for (const e of events) {
		bytes.push(...vlq(e.tick - last), ...e.bytes);
		last = e.tick;
	}
	const track = [...bytes, ...vlq(end - last), 0xff, 0x2f, 0x00];
	const u32 = (n: number) => [(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff];
	return Uint8Array.from([
		...[0x4d, 0x54, 0x68, 0x64], ...u32(6), 0, 0, 0, 1, (PPQ >> 8) & 0xff, PPQ & 0xff,
		...[0x4d, 0x54, 0x72, 0x6b], ...u32(track.length), ...track
	]);
};

// ---------- composition ----------

/** Composes every part for a seed; pure, returns parts with loop-relative notes (seconds). */
export const compose = (seed: number): Part[] => {
	const rng = rngFrom(seed);
	return [
		{ name: 'piano', channel: 0, program: 0, jitter: 6, notes: pianoPart(rng.fork('piano')) },
		{ name: 'pad', channel: 1, program: 49, jitter: 0, notes: padPart() },
		{ name: 'musicbox', channel: 2, program: 10, jitter: 4, notes: musicboxPart(rng.fork('musicbox')) }
	]
		.map((p) => ({ ...p, notes: humanise(p.notes, rng.fork(`human:${p.name}`), p.jitter) }))
		.map((p) => (p.name === 'piano' ? { ...p, notes: p.notes.map((n) => ({ ...n, vel: Math.min(n.vel, PIANO_MAX_VEL) })) } : p));
};

/** Only the softest 8 of Salamander's 16 velocity layers are downloaded (they cover velocity 1 to 64). */
const PIANO_MAX_VEL = 60;

const arg = (name: string, fallback: string): string => {
	const i = process.argv.indexOf(`--${name}`);
	return i > 0 ? process.argv[i + 1] : fallback;
};

const seed = Number(arg('seed', '7'));
const out = arg('out', '.cache/out/midi');
mkdirSync(out, { recursive: true });
const endBeat = (PREROLL_BARS + LOOP_BARS) * 4 + 12;
for (const part of compose(seed)) {
	writeFileSync(join(out, `${part.name}.mid`), toSmf({ ...part, notes: withPreroll(part.notes) }, endBeat));
}
writeFileSync(
	join(out, 'meta.json'),
	JSON.stringify({ seed, bpm: BPM, loopBars: LOOP_BARS, prerollBars: PREROLL_BARS, beatsPerBar: 4 }, null, 2)
);
console.log(`composed seed ${seed} -> ${out}`);
