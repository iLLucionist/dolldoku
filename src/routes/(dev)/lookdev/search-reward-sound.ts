/**
 * SPIKE-006 (throwaway): the reward's sounds, synthesized with Web Audio (no files). Four voices, one
 * per theme family: a music box with a wax-seal press (the manor), an aether relay with a glassy FM
 * chime (the station), a dot-matrix printer with a square-wave beep and a card punch (the mainframe
 * office), sleigh bells with a celesta (the lodge). Each find plays a motif note that climbs with the
 * progress (the dopamine ladder); a suspect's last clue adds a cadence, the case's last clue the
 * whole ladder and a chord. A moment plays through its own gain, so a skip can fade it.
 */
import { lcg, type Tier, type VoiceKind } from './search-reward.ts';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noise: AudioBuffer | null = null;
const KEY = 'lookdev.rewardMuted';
let muted = typeof localStorage !== 'undefined' && localStorage.getItem(KEY) === '1';

/** The context, a master gain and a second of noise, made on first use (after a user gesture). */
const setup = (): { a: AudioContext; m: GainNode; n: AudioBuffer } | null => {
	try {
		ctx ??= new AudioContext();
		if (ctx.state === 'suspended') void ctx.resume();
		if (!master) {
			master = ctx.createGain();
			master.gain.value = muted ? 0 : 0.55;
			// a gentle limiter, so stacked notes never clip
			const comp = ctx.createDynamicsCompressor();
			comp.threshold.value = -14;
			comp.ratio.value = 6;
			master.connect(comp).connect(ctx.destination);
		}
		if (!noise) {
			noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
			const d = noise.getChannelData(0);
			const r = lcg(7);
			for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1;
		}
		return { a: ctx, m: master, n: noise };
	} catch {
		return null;
	}
};

/** Whether the reward sounds are muted (remembered). */
export const isMuted = (): boolean => muted;
/** Mutes or unmutes the reward sounds. */
export const setMuted = (on: boolean): void => {
	muted = on;
	localStorage.setItem(KEY, on ? '1' : '0');
	if (master && ctx) master.gain.setTargetAtTime(on ? 0 : 0.55, ctx.currentTime, 0.03);
};

type Out = { a: AudioContext; out: AudioNode; n: AudioBuffer; t0: number };

/** A note's frequency, `semi` semitones above `root`. */
const hz = (root: number, semi: number): number => root * Math.pow(2, semi / 12);

/** The motif's ladder (major pentatonic), so any step sounds right after any other. */
const LADDER = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];

/** An oscillator with an exponential decay: `partials` are [ratio, gain, decay-time scale]. */
const tone = (
	o: Out,
	at: number,
	freq: number,
	dur: number,
	gain: number,
	type: OscillatorType = 'sine',
	partials: [number, number, number][] = [[1, 1, 1]],
	attack = 0.004
): void => {
	const t = o.t0 + at;
	for (const [ratio, pg, dk] of partials) {
		const osc = o.a.createOscillator();
		osc.type = type;
		osc.frequency.value = freq * ratio;
		const g = o.a.createGain();
		g.gain.setValueAtTime(0, t);
		g.gain.linearRampToValueAtTime(gain * pg, t + attack);
		g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(attack + 0.01, dur * dk));
		osc.connect(g).connect(o.out);
		osc.start(t);
		osc.stop(t + dur * dk + 0.05);
	}
};

/** A filtered noise burst. */
const hiss = (
	o: Out,
	at: number,
	len: number,
	freq: number,
	gain: number,
	q = 1,
	type: BiquadFilterType = 'bandpass'
): void => {
	const t = o.t0 + at;
	const src = o.a.createBufferSource();
	src.buffer = o.n;
	const f = o.a.createBiquadFilter();
	f.type = type;
	f.frequency.value = freq;
	f.Q.value = q;
	const g = o.a.createGain();
	g.gain.setValueAtTime(0, t);
	g.gain.linearRampToValueAtTime(gain, t + Math.min(0.004, len / 4));
	g.gain.exponentialRampToValueAtTime(0.0001, t + len);
	src.connect(f).connect(g).connect(o.out);
	src.start(t, (at * 0.37) % 0.8, len + 0.05);
};

/** A pitch drop (a thump): a sine sliding from `f0` to `f1`. */
const thump = (o: Out, at: number, f0: number, f1: number, len: number, gain: number): void => {
	const t = o.t0 + at;
	const osc = o.a.createOscillator();
	osc.frequency.setValueAtTime(f0, t);
	osc.frequency.exponentialRampToValueAtTime(f1, t + len);
	const g = o.a.createGain();
	g.gain.setValueAtTime(gain, t);
	g.gain.exponentialRampToValueAtTime(0.0001, t + len);
	osc.connect(g).connect(o.out);
	osc.start(t);
	osc.stop(t + len + 0.02);
};

/** A glassy FM bell: a sine carrier, modulated at `ratio`, its brightness dying away. */
const fmBell = (o: Out, at: number, freq: number, dur: number, gain: number, ratio = 3.5): void => {
	const t = o.t0 + at;
	const car = o.a.createOscillator();
	car.frequency.value = freq;
	const mod = o.a.createOscillator();
	mod.frequency.value = freq * ratio;
	const depth = o.a.createGain();
	depth.gain.setValueAtTime(freq * 2.2, t);
	depth.gain.exponentialRampToValueAtTime(freq * 0.05, t + dur * 0.6);
	mod.connect(depth).connect(car.frequency);
	const g = o.a.createGain();
	g.gain.setValueAtTime(0, t);
	g.gain.linearRampToValueAtTime(gain, t + 0.006);
	g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
	car.connect(g).connect(o.out);
	car.start(t);
	mod.start(t);
	car.stop(t + dur + 0.05);
	mod.stop(t + dur + 0.05);
};

/** A music-box tine: a pure tone, an octave and a metallic partial that die fast, a tiny pluck. */
const tine = (o: Out, at: number, freq: number, gain: number, dur = 1.4): void => {
	tone(o, at, freq, dur, gain, 'sine', [
		[1, 1, 1],
		[2, 0.28, 0.45],
		[5.43, 0.1, 0.12]
	]);
	hiss(o, at, 0.012, freq * 3, gain * 0.25, 4);
};

/** A square-wave beep through a soft low-pass (a terminal's speaker). */
const beep = (o: Out, at: number, freq: number, len: number, gain: number): void => {
	const t = o.t0 + at;
	const osc = o.a.createOscillator();
	osc.type = 'square';
	osc.frequency.value = freq;
	const f = o.a.createBiquadFilter();
	f.type = 'lowpass';
	f.frequency.value = 3200;
	const g = o.a.createGain();
	g.gain.setValueAtTime(0, t);
	g.gain.linearRampToValueAtTime(gain, t + 0.004);
	g.gain.setValueAtTime(gain, t + len - 0.015);
	g.gain.linearRampToValueAtTime(0, t + len);
	osc.connect(f).connect(g).connect(o.out);
	osc.start(t);
	osc.stop(t + len + 0.02);
};

/** A dot-matrix print head chattering across a line for `len` seconds. */
const chatter = (o: Out, at: number, len: number, gain: number, seed: number): void => {
	const r = lcg(seed);
	for (let t = 0; t < len; t += 0.018 + r() * 0.01) {
		if (r() < 0.18) continue; // a space
		hiss(o, at + t, 0.012, 2000 + r() * 900, gain * (0.6 + r() * 0.4), 3);
	}
	// the carriage's return
	hiss(o, at + len + 0.02, 0.09, 600, gain * 0.7, 1.5);
};

/** Sleigh bells shaken once: a cluster of tiny metallic tinkles. */
const jingle = (o: Out, at: number, len: number, gain: number, seed: number): void => {
	const r = lcg(seed);
	const n = Math.round(len * 34);
	for (let i = 0; i < n; i++) {
		const t = at + (i / n) * len + r() * 0.02;
		const f = 2600 + r() * 3600;
		tone(o, t, f, 0.09 + r() * 0.07, gain * (0.4 + r() * 0.6), 'sine', [
			[1, 1, 1],
			[1.51, 0.6, 0.7],
			[2.77, 0.3, 0.4]
		]);
	}
	hiss(o, at, len, 7000, gain * 0.5, 0.8, 'highpass');
};

/** SPIKE-010: the in scale (miyako-bushi), for the koto's ladder. */
const IN_SCALE = [0, 1, 5, 7, 8, 12, 13, 17, 19, 20];

/** SPIKE-010: a koto pluck: a bright attack with a quick, then a long, decay, and the nail's click. */
const koto = (o: Out, at: number, freq: number, gain: number): void => {
	tone(
		o,
		at,
		freq,
		1.6,
		gain,
		'triangle',
		[
			[1, 1, 1],
			[2, 0.5, 0.4],
			[3, 0.25, 0.2],
			[5, 0.12, 0.1]
		],
		0.002
	);
	hiss(o, at, 0.015, 3200, gain * 0.6, 2);
};
// SPIKE-008: the glass harp (the haunted house)
/** A minor pentatonic ladder, for an eerier climb. */
const MINOR = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22];

/** A glass-harp note: a wet finger on a rim: a slow swell, a slight wavering vibrato, a long fade. */
const harp = (o: Out, at: number, freq: number, dur: number, gain: number): void => {
	const t = o.t0 + at;
	const osc = o.a.createOscillator();
	osc.frequency.value = freq;
	const lfo = o.a.createOscillator();
	lfo.frequency.value = 5.2;
	const wobble = o.a.createGain();
	wobble.gain.value = freq * 0.006;
	lfo.connect(wobble).connect(osc.frequency);
	const g = o.a.createGain();
	g.gain.setValueAtTime(0.0001, t);
	g.gain.exponentialRampToValueAtTime(gain, t + 0.18);
	g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
	osc.connect(g).connect(o.out);
	// a faint ring an octave and a twelfth up
	tone(o, at + 0.05, freq * 2, dur * 0.6, gain * 0.18, 'sine', [[1, 1, 1]], 0.12);
	tone(o, at + 0.08, freq * 3, dur * 0.4, gain * 0.06, 'sine', [[1, 1, 1]], 0.12);
	osc.start(t);
	lfo.start(t);
	osc.stop(t + dur + 0.05);
	lfo.stop(t + dur + 0.05);
};

/** A voice: the hit (the moment of finding), the landing in the indicator, the escalation's flourish. */
type Voice = {
	hit: (o: Out, step: number, tier: Tier) => void;
	land: (o: Out, at: number, tier: Tier) => void;
	flourish: (o: Out, at: number, step: number, tier: Tier) => void;
};

// SPIKE-011: the museum's voice: the curator's brass hand-bell and a rubber accession stamp
/** A small brass hand-bell: inharmonic partials, the hum below ringing longest. */
const handbell = (o: Out, at: number, freq: number, gain: number, dur = 1.6): void =>
	tone(o, at, freq, dur, gain, 'sine', [
		[1, 1, 1],
		[2.76, 0.45, 0.55],
		[5.4, 0.2, 0.3],
		[0.5, 0.25, 1.3]
	]);
const museumVoice: Voice = {
	hit: (o, step) => {
		hiss(o, 0, 0.03, 5200, 0.05, 2); // the glass catches the light: a faint shimmer
		handbell(o, 0.02, hz(698, LADDER[step]), 0.16);
	},
	land: (o, at) => {
		// the accession stamp: a rubbery thump, the inked pad's tack
		thump(o, at, 140, 60, 0.11, 0.38);
		hiss(o, at + 0.01, 0.06, 1400, 0.12, 1.5, 'lowpass');
	},
	flourish: (o, at, step, tier) => {
		if (tier === 2) {
			handbell(o, at, hz(698, LADDER[step] + 4), 0.12);
			handbell(o, at + 0.16, hz(698, LADDER[step] + 7), 0.13, 2);
			return;
		}
		LADDER.slice(0, 8).forEach((s, i) => handbell(o, at + i * 0.09, hz(698, s), 0.1, 1.2));
		for (const s of [0, 4, 7]) handbell(o, at + 0.8, hz(349, s), 0.09, 3);
	}
};

const VOICES: Record<VoiceKind, Voice> = {
	// SPIKE-010: the ryokan: a koto string plucked up the in scale, a hanko pressed, a temple bell
	koto: {
		hit: (o, step) => {
			const f = hz(392, IN_SCALE[step]);
			koto(o, 0, f, 0.16);
			koto(o, 0.09, hz(f, 7), 0.07);
		},
		land: (o, at) => {
			// the hanko pressed into the paper: a soft, dry thump
			thump(o, at, 140, 60, 0.1, 0.32);
			hiss(o, at, 0.04, 1400, 0.08, 1.4);
		},
		flourish: (o, at, step, tier) => {
			if (tier === 2) {
				koto(o, at, hz(392, IN_SCALE[step] + 5), 0.13);
				koto(o, at + 0.14, hz(392, IN_SCALE[step] + 12), 0.14);
				return;
			}
			IN_SCALE.slice(0, 8).forEach((s, i) => koto(o, at + i * 0.09, hz(392, s), 0.11));
			// the temple bell (rin): a long, slow-beating ring
			fmBell(o, at + 0.8, 196, 4, 0.12, 2.76);
			fmBell(o, at + 0.8, 197.5, 4, 0.06, 2.76);
		}
	},
	musicbox: {
		hit: (o, step) => {
			const f = hz(784, LADDER[step]); // from G5 up
			tine(o, 0, f, 0.22);
			tine(o, 0.11, hz(f, 12), 0.08, 0.9); // its octave, a breath later: a sparkle
		},
		land: (o, at) => {
			// the wax seal pressed: a soft thump and a short squeak of wax
			thump(o, at, 170, 70, 0.14, 0.35);
			hiss(o, at, 0.05, 900, 0.12, 1.2);
			// a pencil tick beside it
			hiss(o, at + 0.12, 0.05, 4200, 0.06, 3);
			hiss(o, at + 0.18, 0.07, 3600, 0.05, 3);
		},
		flourish: (o, at, step, tier) => {
			if (tier === 2) {
				tine(o, at, hz(784, LADDER[step] + 4), 0.14);
				tine(o, at + 0.12, hz(784, LADDER[step] + 7), 0.16);
				tine(o, at + 0.24, hz(784, LADDER[step] + 12), 0.18, 1.8);
				return;
			}
			LADDER.slice(0, 8).forEach((s, i) => tine(o, at + i * 0.075, hz(784, s), 0.14, 1.1));
			for (const s of [0, 4, 7, 12]) tine(o, at + 0.7, hz(392, s), 0.12, 2.6);
		}
	},
	aether: {
		hit: (o, step) => {
			// the relay closes (two clicks), the lamp's chime rings, a little power-up whine
			hiss(o, 0, 0.012, 3600, 0.3, 4);
			hiss(o, 0.028, 0.01, 2800, 0.22, 4);
			const f = hz(660, LADDER[step]);
			fmBell(o, 0.03, f, 1.3, 0.16);
			fmBell(o, 0.14, f * 1.5, 0.9, 0.06, 2);
			const t = o.t0;
			const w = o.a.createOscillator();
			w.type = 'triangle';
			w.frequency.setValueAtTime(f / 4, t);
			w.frequency.exponentialRampToValueAtTime(f / 2, t + 0.3);
			const g = o.a.createGain();
			g.gain.setValueAtTime(0.0001, t);
			g.gain.exponentialRampToValueAtTime(0.04, t + 0.1);
			g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
			w.connect(g).connect(o.out);
			w.start(t);
			w.stop(t + 0.45);
		},
		land: (o, at) => {
			// the console lamp's relay: a heavier clack and a short filament buzz
			hiss(o, at, 0.018, 1900, 0.32, 3);
			hiss(o, at + 0.02, 0.03, 1100, 0.15, 2);
			tone(o, at + 0.01, 110, 0.09, 0.05, 'sawtooth', [[1, 1, 1]]);
		},
		flourish: (o, at, step, tier) => {
			if (tier === 2) {
				// telegraph dits, then the chime a fifth up
				for (const d of [0, 0.09, 0.18])
					tone(o, at + d, 1250, 0.05, 0.07, 'sine', [[1, 1, 1]], 0.002);
				fmBell(o, at + 0.3, hz(660, LADDER[step] + 7), 1.6, 0.14);
				return;
			}
			LADDER.slice(0, 8).forEach((s, i) => fmBell(o, at + i * 0.08, hz(660, s), 1.1, 0.1));
			for (const s of [0, 7, 12, 16]) fmBell(o, at + 0.75, hz(330, s), 3, 0.08, 1.5);
		}
	},
	mainframe: {
		hit: (o, step) => {
			chatter(o, 0, 0.32, 0.14, 11 + step);
			beep(o, 0.38, hz(880, LADDER[step]), 0.11, 0.05);
		},
		land: (o, at) => {
			// the card punch: a solenoid's chunk
			thump(o, at, 130, 55, 0.09, 0.4);
			hiss(o, at, 0.035, 700, 0.25, 1.4, 'lowpass');
		},
		flourish: (o, at, step, tier) => {
			if (tier === 2) {
				beep(o, at, hz(880, LADDER[step] + 5), 0.09, 0.05);
				beep(o, at + 0.12, hz(880, LADDER[step] + 12), 0.16, 0.05);
				return;
			}
			chatter(o, at, 0.6, 0.12, 99);
			// "job complete"
			[0, 4, 7, 12].forEach((s, i) =>
				beep(o, at + 0.75 + i * 0.12, hz(660, s), i === 3 ? 0.4 : 0.1, 0.05)
			);
		}
	},
	sleigh: {
		hit: (o, step) => {
			jingle(o, 0, 0.35, 0.05, 3 + step);
			const f = hz(1046, LADDER[step]);
			tone(o, 0.05, f, 1.2, 0.14, 'sine', [
				[1, 1, 1],
				[4, 0.15, 0.25]
			]);
		},
		land: (o, at) => {
			// a glass bauble's clink
			tone(o, at, 2640, 0.25, 0.06, 'sine', [
				[1, 1, 1],
				[1.48, 0.6, 0.6]
			]);
		},
		flourish: (o, at, step, tier) => {
			if (tier === 2) {
				jingle(o, at, 0.25, 0.04, 40);
				tone(o, at + 0.15, hz(1046, LADDER[step] + 7), 1.5, 0.12);
				return;
			}
			jingle(o, at, 1, 0.05, 41);
			LADDER.slice(0, 8).forEach((s, i) => tone(o, at + i * 0.08, hz(1046, s), 1, 0.1));
			for (const s of [0, 4, 7]) tone(o, at + 0.75, hz(523, s), 2.6, 0.08, 'triangle');
		}
	},
	// SPIKE-008: the haunted house's glass harp
	glassharp: {
		hit: (o, step) => {
			harp(o, 0, hz(523, MINOR[step]), 1.8, 0.2);
			// a breath of air across the glass
			hiss(o, 0, 0.5, 2400, 0.025, 0.7);
		},
		land: (o, at) => {
			// the candle catching: a soft whoomp and a crackle of wick
			thump(o, at, 220, 90, 0.12, 0.12);
			hiss(o, at + 0.02, 0.12, 1600, 0.06, 1.5);
		},
		flourish: (o, at, step, tier) => {
			if (tier === 2) {
				harp(o, at, hz(523, MINOR[step] + 7), 2.2, 0.14);
				harp(o, at + 0.2, hz(523, MINOR[step] + 12), 2.4, 0.12);
				return;
			}
			MINOR.slice(0, 6).forEach((s, i) => harp(o, at + i * 0.14, hz(523, s), 1.6, 0.1));
			for (const s of [0, 3, 7]) harp(o, at + 0.9, hz(262, s), 3.2, 0.09);
		}
	},
	// SPIKE-009: the courthouse: a gavel's knock on its block (a hollow wooden thud and a sharp crack),
	// ringing in a high room; a low bell note climbing with the progress
	gavel: {
		hit: (o, step) => {
			for (const d of [0, 0.32]) {
				thump(o, d, 240, 90, 0.12, 0.42);
				hiss(o, d, 0.03, 1800, 0.28, 2.5);
			}
			tone(o, 0.36, hz(392, LADDER[step]), 1.4, 0.1, 'sine', [
				[1, 1, 1],
				[2.76, 0.18, 0.3]
			]);
		},
		land: (o, at) => {
			// the EXHIBIT stamp: a rubber thud and a paper slap
			thump(o, at, 150, 60, 0.1, 0.32);
			hiss(o, at, 0.05, 1100, 0.14, 1.2);
		},
		flourish: (o, at, step, tier) => {
			if (tier === 2) {
				thump(o, at, 220, 80, 0.12, 0.4);
				tone(o, at + 0.12, hz(392, LADDER[step] + 7), 1.6, 0.1);
				return;
			}
			for (const d of [0, 0.3, 0.6]) {
				thump(o, at + d, 240, 90, 0.12, 0.42);
				hiss(o, at + d, 0.03, 1800, 0.26, 2.5);
			}
			for (const s of [0, 4, 7, 12]) tone(o, at + 0.9, hz(196, s), 2.6, 0.07, 'triangle');
		}
	},
	museum: museumVoice // SPIKE-011
};

/** Per-voice trims, so the four voices sound about equally loud (measured with measureReward). */
const TRIM: Record<VoiceKind, number> = {
	musicbox: 1,
	aether: 1.45,
	mainframe: 1.4,
	sleigh: 1.45,
	koto: 1.3, // SPIKE-010
	glassharp: 1.3, // SPIKE-008
	gavel: 1.3, // SPIKE-009
	museum: 1.2 // SPIKE-011
};

/** The moment's timing: when the polaroid lands and when the flourish plays (seconds from the hit). */
export const LAND_AT = 0.95;
export const FLOURISH_AT = 1.15;

/**
 * Plays a find's sounds in `voice`: the hit now, the landing at LAND_AT, a flourish at FLOURISH_AT
 * from tier 2. `step` is the find's place in the case (0 = first). Returns a skip that fades the
 * rest out.
 */
export const playReward = (
	voice: VoiceKind,
	step: number,
	tier: Tier
): { skip: () => void; land: () => void } => {
	const s = setup();
	if (!s) return { skip: () => {}, land: () => {} };
	const bus = s.a.createGain();
	bus.gain.value = TRIM[voice];
	bus.connect(s.m);
	const o: Out = { a: s.a, out: bus, n: s.n, t0: s.a.currentTime + 0.01 };
	const v = VOICES[voice];
	v.hit(o, Math.min(step, LADDER.length - 1), tier);
	if (tier > 1) v.flourish(o, FLOURISH_AT, Math.min(step, LADDER.length - 1), tier);
	let landed = false;
	return {
		// the landing plays when the polaroid lands (a skip lands it early)
		land: () => {
			if (landed) return;
			landed = true;
			// (straight to the master: a skip fades the rest, not the landing it brings forward)
			const lb = s.a.createGain();
			lb.gain.value = TRIM[voice];
			lb.connect(s.m);
			v.land({ ...o, out: lb, t0: s.a.currentTime + 0.005 }, 0, tier);
		},
		skip: () => bus.gain.setTargetAtTime(0, s.a.currentTime, 0.05)
	};
};

/**
 * Dev: renders a find's whole sound (hit, landing, flourish) offline and measures it: peak and RMS
 * (dBFS) and how long it rings. For checking that volumes stay gentle and nothing clips.
 */
export const measureReward = async (
	voice: VoiceKind,
	step: number,
	tier: Tier
): Promise<{ peakDb: number; rmsDb: number; seconds: number }> => {
	const rate = 44100;
	const a = new OfflineAudioContext(1, rate * 4, rate);
	const m = a.createGain();
	m.gain.value = 0.55;
	const comp = a.createDynamicsCompressor();
	comp.threshold.value = -14;
	comp.ratio.value = 6;
	m.connect(comp).connect(a.destination);
	const n = a.createBuffer(1, rate, rate);
	const d = n.getChannelData(0);
	const r = lcg(7);
	for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1;
	const trim = a.createGain();
	trim.gain.value = TRIM[voice];
	trim.connect(m);
	const o: Out = { a: a as unknown as AudioContext, out: trim, n, t0: 0.01 };
	const v = VOICES[voice];
	const s = Math.min(step, LADDER.length - 1);
	v.hit(o, s, tier);
	v.land(o, LAND_AT, tier);
	if (tier > 1) v.flourish(o, FLOURISH_AT, s, tier);
	const buf = await a.startRendering();
	const x = buf.getChannelData(0);
	let peak = 0;
	let sum = 0;
	let last = 0;
	for (let i = 0; i < x.length; i++) {
		const q = Math.abs(x[i]);
		peak = Math.max(peak, q);
		sum += q * q;
		if (q > 0.001) last = i;
	}
	const db = (v: number): number => +(20 * Math.log10(Math.max(v, 1e-9))).toFixed(1);
	// (RMS over the part that sounds)
	return {
		peakDb: db(peak),
		rmsDb: db(Math.sqrt(sum / Math.max(1, last))),
		seconds: +(last / rate).toFixed(2)
	};
};
