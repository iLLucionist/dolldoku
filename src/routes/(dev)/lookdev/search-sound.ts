/**
 * SPIKE-004 (throwaway): sound stubs, synthesized (no files): a pencil scratching for the journal's
 * write-on, a camera shutter for the polaroid, a page turning. Filtered noise bursts through Web Audio.
 */
let ctx: AudioContext | null = null;
let noise: AudioBuffer | null = null;

/** The audio context and a second of white noise, made on first use (after a user gesture). */
const setup = (): { a: AudioContext; n: AudioBuffer } | null => {
	try {
		ctx ??= new AudioContext();
		if (!noise) {
			noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
			const d = noise.getChannelData(0);
			for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; // sound only: not generation
		}
		return { a: ctx, n: noise };
	} catch {
		return null;
	}
};

/** One filtered noise burst: `at` seconds from now, `len` long, band-passed at `freq`. */
const burst = (at: number, len: number, freq: number, gain: number, q = 1.2): void => {
	const s = setup();
	if (!s) return;
	const src = s.a.createBufferSource();
	src.buffer = s.n;
	const f = s.a.createBiquadFilter();
	f.type = 'bandpass';
	f.frequency.value = freq;
	f.Q.value = q;
	const g = s.a.createGain();
	const t = s.a.currentTime + at;
	g.gain.setValueAtTime(0, t);
	g.gain.linearRampToValueAtTime(gain, t + Math.min(0.02, len / 3));
	g.gain.exponentialRampToValueAtTime(0.0001, t + len);
	src.connect(f).connect(g).connect(s.a.destination);
	src.start(t, Math.random() * 0.5, len + 0.05);
};

/** A pencil writing for `seconds`: short strokes of scratchy noise. */
export const pencilSound = (seconds: number): void => {
	for (let t = 0; t < seconds; t += 0.09 + ((t * 7) % 0.05))
		burst(t, 0.07, 3800 + ((t * 1300) % 900), 0.05, 2.5);
};

/** A camera shutter: a click and a short whirr. */
export const shutterSound = (): void => {
	burst(0, 0.03, 2500, 0.25, 1);
	burst(0.06, 0.04, 1800, 0.18, 1);
};

/** A page turning: a soft swish. */
export const pageSound = (): void => burst(0, 0.35, 1200, 0.12, 0.6);
