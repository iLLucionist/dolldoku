<!-- @component SPIKE-006 (throwaway): the clue-found reward and the progress indicator, in the theme's own dress (`THEME.effects.reward`). On a NEW find: the paper glows and a themed burst runs out of it, the theme's voice plays a note that climbs with the progress, the polaroid flies into the indicator and its slot fills; a suspect's last clue and the case's last clue get a bigger version. About 1.2 s, never blocking: a click anywhere skips to the end. The indicator sits quietly at the top: wax seals, console lamps, a punch card or baubles, grouped per suspect. A 2D canvas over the page: never a house redraw. `?reward=off` turns it off (the SPIKE-004 baseline), `?motion=reduce` acts as prefers-reduced-motion. SPIKE-007: in first person the indicator stays in view, see-through, and lights up for a find. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { VARIETY } from './clue-case.ts';
	import { CLUES, cluesOf, SUSPECTS } from './search-case.ts';
	import {
		buildRewardFx,
		tierOf,
		type BurstKind,
		type Tier,
		type VoiceKind
	} from './search-reward.ts';
	import {
		FLOURISH_AT,
		isMuted,
		LAND_AT,
		measureReward,
		playReward,
		setMuted
	} from './search-reward-sound.ts';
	import { photos, search } from './search-state.svelte.ts';
	import { frame } from './frame.ts';
	import { ROSTER, THEME } from './themes.ts';
	import { walk } from './walk-state.svelte.ts';

	const params = new URLSearchParams(location.search);
	const spec = params.get('reward') === 'off' ? undefined : THEME.effects?.reward;
	const kind = spec?.indicator;

	let canvas = $state<HTMLCanvasElement>();
	let fx: ReturnType<typeof buildRewardFx> | null = null;
	let reduced = $state(params.get('motion') === 'reduce');
	/** Dev: `?slow=4` plays the moment four times slower (frame strips; the sound isn't slowed). */
	const slow = Math.max(1, Number(params.get('slow') ?? 1));
	/**
	 * Dev: `?manual` drives the moment by hand: nothing moves until `__reward.advance(seconds)`, for
	 * frame strips that don't depend on a visible, unthrottled page.
	 */
	const manual = params.has('manual');
	let clockT = 0;
	let queue: { at: number; f: () => void; m: object }[] = [];
	let muted = $state(isMuted());

	/** The clues showing as found in the indicator (they land after the polaroid's flight). */
	let shown = $state<string[]>([]);
	/** The slot that just filled, the suspect whose group just completed, the case complete. */
	let fresh = $state<string | null>(null);
	let flourish = $state<string | null>(null);
	let all = $state(false);
	let banner = $state<null | { text: string; tier: Tier; at: number }>(null);
	/** A moment is running (the indicator shows even in walk mode, a click skips it). */
	let playing = $state(false);

	const suspectOf = (id: string): string => CLUES.find((c) => c.id === id)!.suspect;
	const idsOf = (s: string): string[] => cluesOf(s).map((c) => c.id);
	/** The suspect's full name: the varied case's own people first (SPIKE-012), else the theme's cast. */
	const fullName = (id: string): string =>
		(VARIETY ? SUSPECTS.find((s) => s.id === id)?.name : undefined) ??
		ROSTER.find((r) => r.id === id)?.name ??
		SUSPECTS.find((s) => s.id === id)!.name;
	/** The suspect's name in this theme, short (a surname). */
	const label = (id: string): string => fullName(id).split(' ').slice(-1)[0];
	const groups = SUSPECTS.map((s) => ({ id: s.id, clues: cluesOf(s.id), short: label(s.id) }));
	const doneOf = (id: string): boolean => idsOf(id).every((c) => shown.includes(c));

	const slotRect = (id: string): DOMRect | null =>
		document.querySelector(`[data-slot="${id}"]`)?.getBoundingClientRect() ?? null;

	/** Where the find happened on the screen: the paper in the inspect view, else the prop in the house. */
	const source = (id: string): { x: number; y: number; r: number } => {
		const c = document.querySelector('.inspect canvas');
		if (search.inspecting && c) {
			const b = c.getBoundingClientRect();
			return {
				x: b.x + b.width * 0.5,
				y: b.y + b.height * 0.5,
				r: Math.min(b.width, b.height) * 0.62
			};
		}
		const prop = CLUES.find((x) => x.id === id)!.prop;
		const p = (
			window as unknown as {
				__search?: { screen: (id: string) => { x: number; y: number } | null };
			}
		).__search?.screen(prop);
		return p ? { ...p, r: 70 } : { x: innerWidth / 2, y: innerHeight / 2, r: 120 };
	};

	/** For the findings: the last moment's cost. */
	const perf: { last: Record<string, unknown> | null } = { last: null };

	// the running moment's handles, for a skip
	let moment: null | { skip: () => void; timers: number[] } = null;

	/** Lands a clue in the indicator: its slot fills, then the flourish from tier 2. */
	const landed = (id: string, tier: Tier, sound: { land: () => void }): void => {
		if (shown.includes(id)) return;
		shown = [...shown, id];
		fresh = id;
		sound.land();
		const r = slotRect(id);
		if (r && fx && !reduced && spec)
			fx.glow(spec.glow, r.x + r.width / 2, r.y + r.height / 2, 34 + tier * 10, 0.6, 0.5);
	};

	/** The escalation: the suspect's group flourishes, a line in the theme's words; the case: everything. */
	const crown = (id: string, tier: Tier): void => {
		if (!spec || tier < 2) return;
		const s = suspectOf(id);
		flourish = s;
		if (tier === 3) all = true;
		banner = {
			text: tier === 3 ? spec.words.all : spec.words.suspect(fullName(s)),
			tier,
			at: performance.now()
		};
		const r = slotRect(id);
		if (tier === 3 && fx && !reduced) {
			// a second, bigger burst from the indicator itself
			const box = document.querySelector('.reward')?.getBoundingClientRect();
			if (box)
				fx.burst(
					spec,
					box.x + box.width / 2,
					box.y + box.height / 2,
					box.width * 0.6,
					3,
					77,
					0.9,
					box.width * 0.35
				);
		} else if (r && fx && !reduced)
			fx.burst(spec, r.x + r.width / 2, r.y + r.height / 2, 50, 1, 5, 0.45);
	};

	/** The hero moment for a new find. */
	const play = (id: string, found: string[]): void => {
		if (!spec) return;
		moment?.skip();
		banner = null;
		const step = found.length - 1;
		const tier = tierOf(found, suspectOf, idsOf, CLUES.length);
		const sound = playReward(spec.voice, step, tier);
		const fulls = frame.fulls.length;
		fx?.resetPerf();
		playing = true;
		const timers: number[] = [];
		const token = {};
		const later = (s: number, f: () => void): void => {
			if (manual) queue.push({ at: clockT + s, f, m: token });
			else timers.push(window.setTimeout(f, s * 1000 * slow));
		};
		const end = (): void => {
			playing = false;
			moment = null;
			perf.last = {
				id,
				tier,
				houseRedraws: frame.fulls.length - fulls,
				...(fx
					? {
							frames: fx.perf.frames,
							avgPaintMs: +(fx.perf.paintMs / Math.max(1, fx.perf.frames)).toFixed(2),
							maxPaintMs: +fx.perf.maxPaintMs.toFixed(2),
							maxGapMs: +fx.perf.maxGapMs.toFixed(1)
						}
					: {})
			};
		};
		let flew = false;
		const land = (): void => landed(id, tier, sound);
		if (reduced || !fx) {
			// reduced motion: no burst, no flight; the slot fills (a fade) and the sound plays
			later(0.35, land);
			later(0.6, () => crown(id, tier));
			later(tier > 1 ? 2.2 : 1.2, end);
		} else {
			const src = source(id);
			fx.burst(spec, src.x, src.y, src.r, tier, 13 + step * 31, tier === 3 ? 1.3 : 1, src.r * 0.45);
			const photo = photos.get(id);
			// the polaroid leaves from the inspect card's "noted" photo (it shows a moment after the find)
			later(0.3, () => {
				const from =
					document.querySelector('.noted img')?.getBoundingClientRect() ??
					new DOMRect(src.x - 40, src.y - 40, 80, 80);
				if (photo)
					fx!.fly(
						photo,
						from,
						() => slotRect(id),
						0,
						LAND_AT - 0.3,
						() => {
							flew = true;
							land();
						}
					);
				else later(LAND_AT - 0.3, land);
			});
			later(FLOURISH_AT, () => crown(id, tier));
			later(tier === 3 ? 2.6 : tier === 2 ? 1.8 : 1.3, end);
		}
		moment = {
			timers,
			skip: () => {
				for (const t of timers) clearTimeout(t);
				queue = queue.filter((q) => q.m !== token);
				fx?.skip();
				if (!flew) land();
				sound.skip();
				crown(id, tier);
				end();
			}
		};
	};

	/** The world beat: after the inspect view closes on a fresh find, the prop glows where it lies. */
	let pendingProp: string | null = null;
	$effect(() => {
		const open = !!search.inspecting;
		if (open || !pendingProp || !spec || reduced) return;
		const prop = pendingProp;
		pendingProp = null;
		const t = setTimeout(() => {
			const p = (
				window as unknown as {
					__search?: { screen: (id: string) => { x: number; y: number } | null };
				}
			).__search?.screen(prop);
			// (not when the book opened itself: the prop lies under it)
			if (p && fx && !search.journal && !search.inspecting) {
				fx.glow(spec.glow, p.x, p.y, 60, 0.9, 0.45);
				fx.burst(spec, p.x, p.y, 40, 1, 3, 0.35, 14);
			}
		}, 220);
		return () => clearTimeout(t);
	});

	// new finds start a moment (only new ones: re-reading a clue doesn't add to `found`); a reset clears
	let seen = 0;
	$effect(() => {
		const n = search.found.length;
		if (n < seen || n === 0) {
			moment?.skip();
			shown = [];
			fresh = flourish = null;
			all = false;
			banner = null;
		} else if (n > seen) {
			const found = [...search.found];
			// (several at once, from a dev call: the earlier ones just land)
			for (const id of found.slice(seen, n - 1)) if (!shown.includes(id)) shown = [...shown, id];
			const id = found[n - 1];
			play(id, found);
			if (search.inspecting) pendingProp = CLUES.find((c) => c.id === id)!.prop;
		}
		seen = n;
	});

	// the banner fades by itself
	$effect(() => {
		const b = banner;
		if (!b) return;
		const t = setTimeout(() => banner === b && (banner = null), b.tier === 3 ? 3600 : 2200);
		return () => clearTimeout(t);
	});

	const onskip = (): void => {
		if (playing) moment?.skip();
	};
	const toggleMute = (): void => {
		muted = !muted;
		setMuted(muted);
	};

	onMount(() => {
		if (!spec || !canvas) return;
		fx = buildRewardFx(canvas);
		fx.clock.scale = 1 / slow;
		fx.clock.manual = manual;
		const mq = matchMedia('(prefers-reduced-motion: reduce)');
		if (mq.matches) reduced = true;
		addEventListener('pointerdown', onskip, true);
		Object.assign(window, {
			__reward: {
				perf,
				fx: fx.perf,
				/** Replays a moment for clue `id` as if it were the `step`-th find (dev; the indicator is untouched after). */
				demo: (id: string, n = search.found.length) => {
					const found = [
						...CLUES.slice(0, n - 1)
							.map((c) => c.id)
							.filter((c) => c !== id),
						id
					];
					shown = shown.filter((s) => s !== id);
					play(id, found);
				},
				/** Manual clock: moves the moment on by `seconds`, in 60 fps steps. */
				advance: (seconds: number) => {
					for (let t = 0; t < seconds - 1e-6; t += 1 / 60) {
						clockT += 1 / 60;
						const due = queue.filter((q) => q.at <= clockT);
						queue = queue.filter((q) => q.at > clockT);
						for (const q of due) q.f();
						fx?.step(1 / 60);
					}
					return clockT;
				},
				/**
				 * The paint cost: a tier-`tier` burst and a flight at the screen centre, `n` frames painted
				 * back to back at 60 fps steps; ms per frame (CPU side of the 2D canvas).
				 */
				bench: (tier: Tier = 3, n = 90, burst?: BurstKind) => {
					if (!fx || !spec) return null;
					const was = fx.clock.manual;
					fx.clock.manual = true;
					const x = innerWidth / 2;
					const y = innerHeight / 2;
					fx.burst(
						burst ? { ...spec, burst } : spec,
						x,
						y,
						300,
						tier,
						1,
						tier === 3 ? 1.3 : 1,
						140
					);
					const img = document.createElement('canvas');
					img.width = img.height = 320;
					fx.fly(
						img,
						new DOMRect(x, y, 80, 80),
						() => new DOMRect(x, 20, 20, 20),
						0,
						0.65,
						() => {}
					);
					const ms: number[] = [];
					for (let i = 0; i < n; i++) ms.push(fx.step(1 / 60));
					fx.skip();
					fx.step(0);
					fx.clock.manual = was;
					const sorted = [...ms].sort((a, b) => a - b);
					return {
						size: `${canvas!.width}x${canvas!.height}`,
						avgMs: +(ms.reduce((a, b) => a + b, 0) / n).toFixed(3),
						p95Ms: +sorted[Math.floor(n * 0.95)].toFixed(3),
						maxMs: +sorted[n - 1].toFixed(3)
					};
				},
				/** Every voice, first and last step, each tier: peak and RMS in dBFS, seconds ringing. */
				levels: async () => {
					const out: Record<string, unknown> = {};
					for (const v of ['musicbox', 'aether', 'mainframe', 'sleigh'] as VoiceKind[])
						for (const [step, tier] of [
							[0, 1],
							[6, 1],
							[3, 2],
							[6, 3]
						] as [number, Tier][])
							out[`${v} step${step} t${tier}`] = await measureReward(v, step, tier);
					return out;
				}
			}
		});
		return () => {
			removeEventListener('pointerdown', onskip, true);
			fx?.dispose();
		};
	});

	// SPIKE-007: in first person the indicator stays in view, see-through; a find lights it up fully
	// for the moment and a little after, then it fades back
	let lit = $state(false);
	$effect(() => {
		if (playing) {
			lit = true;
			return;
		}
		const t = setTimeout(() => (lit = false), 2600);
		return () => clearTimeout(t);
	});
	const visible = $derived(!!spec && !search.journal);
	const dim = $derived(walk.on && !playing && !lit);
	const digits = '0123456789';
</script>

{#if spec}
	<canvas bind:this={canvas} class="fx" aria-hidden="true"></canvas>
	<div class={['reward', kind, { all, reduced, dim, hidden: !visible }]} aria-label="Clues found">
		{#if kind === 'punchcard'}<span class="head">CASE 0417 · CLUES</span>{/if}
		{#each groups as g (g.id)}
			<div class={['group', { done: doneOf(g.id), flourish: flourish === g.id }]}>
				<div class="slots">
					{#each g.clues as c, i (c.id)}
						<i data-slot={c.id} class={{ on: shown.includes(c.id), fresh: fresh === c.id }}>
							{#if kind === 'seals' && shown.includes(c.id)}<b>{g.short[0]}</b>{/if}
							{#if kind === 'hanko' && shown.includes(c.id)}<b>
									{g.short[0]}
								</b>{/if}<!-- SPIKE-010 -->
							<!-- SPIKE-011: the museum's tags carry their catalogue number -->
							{#if kind === 'catalogue' && shown.includes(c.id)}<b>{i + 1}</b>{/if}
							{#if kind === 'punchcard' && !shown.includes(c.id)}{digits[
									(i * 3 + g.id.length) % 10
								]}{/if}
						</i>
					{/each}
					{#if kind === 'lamps'}<em class="pilot"></em>{/if}
				</div>
				<small>{kind === 'punchcard' ? g.short.toUpperCase() : g.short}</small>
				{#if kind === 'baubles' && doneOf(g.id)}<span class="bow"></span>{/if}
			</div>
		{/each}
		<span class="count">{shown.length}{kind === 'punchcard' ? '/' : ' of '}{CLUES.length}</span>
		<button
			type="button"
			class="mute"
			onclick={toggleMute}
			title={muted ? 'Sound off' : 'Sound on'}
		>
			<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
				<path d="M2 6h3l4-3v10L5 10H2z" fill="currentColor" />
				{#if muted}
					<path d="M11 5.5l4 5M15 5.5l-4 5" stroke="currentColor" stroke-width="1.4" />
				{:else}
					<path
						d="M11 5.5q1.6 2.5 0 5M13 4q3 4 0 8"
						stroke="currentColor"
						stroke-width="1.3"
						fill="none"
					/>
				{/if}
			</svg>
		</button>
	</div>
	{#if banner}
		{#key banner.at}
			<div class={['banner', kind, `t${banner.tier}`]}>{banner.text}</div>
		{/key}
	{/if}
{/if}

<style>
	.fx {
		position: fixed;
		inset: 0;
		width: 100vw;
		height: 100vh;
		z-index: 9;
		pointer-events: none;
	}
	.reward {
		position: fixed;
		top: 10px;
		left: 50%;
		transform: translateX(-50%);
		z-index: 7;
		display: flex;
		align-items: flex-end;
		gap: 14px;
		padding: 7px 12px 5px;
		transition: opacity 0.3s;
		user-select: none;
	}
	.reward.hidden {
		opacity: 0;
		pointer-events: none;
	}
	/* SPIKE-007: first person, at rest: see-through, it lights up on a find */
	.reward.dim {
		opacity: 0.38;
		transition: opacity 1.2s;
	}
	.group {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 2px;
	}
	.slots {
		display: flex;
		gap: 5px;
		align-items: center;
	}
	.slots i {
		position: relative;
		display: grid;
		place-items: center;
		font-style: normal;
	}
	.group small {
		font-size: 12px;
		line-height: 1;
		opacity: 0.75;
		white-space: nowrap;
	}
	.count {
		align-self: center;
		font-size: 15px;
		opacity: 0.8;
		white-space: nowrap;
	}
	.mute {
		align-self: center;
		font: 14px system-ui;
		background: none;
		border: 0;
		color: inherit;
		opacity: 0.55;
		cursor: pointer;
		padding: 0 2px;
	}
	.mute:hover {
		opacity: 1;
	}
	.banner {
		position: fixed;
		top: 66px;
		left: 50%;
		transform: translateX(-50%);
		z-index: 7;
		pointer-events: none;
		white-space: nowrap;
		animation: banner 2.2s ease forwards;
	}
	.banner.t3 {
		animation-duration: 3.6s;
		font-size: 1.35em;
	}
	@keyframes banner {
		0% {
			opacity: 0;
			transform: translate(-50%, -8px) scale(0.96);
		}
		12%,
		80% {
			opacity: 1;
			transform: translate(-50%, 0) scale(1);
		}
		100% {
			opacity: 0;
		}
	}
	.reduced .slots i,
	.reduced .group,
	.reduced * {
		animation-duration: 0.01s !important;
	}

	/* ── The manor: red wax seals pressed into a strip of journal paper ── */
	.seals {
		background: #f2ead6;
		border-radius: 3px;
		box-shadow:
			0 4px 14px rgba(0, 0, 0, 0.35),
			inset 0 0 10px rgba(120, 90, 40, 0.18);
		color: rgba(52, 52, 60, 0.9);
		font-family: 'Caveat', cursive;
		clip-path: polygon(
			0 4%,
			6% 0,
			14% 3%,
			24% 0,
			36% 4%,
			50% 1%,
			63% 4%,
			77% 0,
			88% 3%,
			100% 1%,
			99% 96%,
			90% 100%,
			78% 97%,
			64% 100%,
			50% 97%,
			38% 100%,
			24% 96%,
			12% 100%,
			0 97%
		);
	}
	.seals .group small {
		font-size: 16px;
	}
	.seals .count {
		font-size: 19px;
	}
	.seals .slots i {
		width: 22px;
		height: 22px;
		border-radius: 50%;
		border: 1.5px dashed rgba(52, 52, 60, 0.35);
	}
	.seals .slots i.on {
		border: 0;
		border-radius: 48% 52% 46% 54% / 55% 45% 55% 45%;
		background: radial-gradient(circle at 38% 34%, #d0463a, #9c1f1a 55%, #6e110f);
		box-shadow:
			0 1px 2px rgba(0, 0, 0, 0.4),
			inset 0 -2px 3px rgba(0, 0, 0, 0.35),
			inset 0 0 0 3px rgba(140, 26, 22, 0.9),
			inset 0 0 0 4px rgba(230, 110, 90, 0.35);
	}
	.seals .slots i b {
		font:
			700 14px 'Cormorant Garamond',
			Georgia,
			serif;
		font-style: italic;
		color: rgba(255, 190, 170, 0.55);
		text-shadow: 0 -1px 0 rgba(60, 0, 0, 0.6);
	}
	.seals .slots i.fresh {
		animation: press 0.5s cubic-bezier(0.3, 1.6, 0.5, 1) both;
	}
	@keyframes press {
		0% {
			transform: scale(1.9) rotate(-25deg);
			opacity: 0;
		}
		55% {
			transform: scale(0.85) rotate(4deg);
			opacity: 1;
		}
		100% {
			transform: scale(1) rotate(0);
		}
	}
	.seals .group::after {
		content: '';
		position: absolute;
		left: -3px;
		right: -3px;
		bottom: -2px;
		height: 2px;
		background: #9c1f1a;
		border-radius: 2px;
		transform: scaleX(0);
		transform-origin: left;
		transition: transform 0.5s ease-out;
	}
	.seals .group.done::after {
		transform: scaleX(1);
	}
	.seals.all {
		box-shadow:
			0 0 0 2px #e2b14a,
			0 0 24px rgba(255, 200, 100, 0.65),
			0 4px 14px rgba(0, 0, 0, 0.35);
		transition: box-shadow 0.6s;
	}
	.banner.seals {
		/* a slip of journal paper, the line in pencil */
		font:
			26px 'Caveat',
			cursive;
		color: rgba(52, 52, 60, 0.92);
		background: #f2ead6;
		padding: 0 14px 2px;
		border-radius: 2px;
		box-shadow: 0 4px 14px rgba(0, 0, 0, 0.45);
		rotate: -1.2deg;
	}
	.banner.seals.t3 {
		color: #7a2a22;
		box-shadow:
			0 0 0 2px #e2b14a,
			0 0 24px rgba(255, 200, 100, 0.6),
			0 4px 14px rgba(0, 0, 0, 0.45);
	}

	/* ── The aether station: a riveted brass console strip with a lamp per clue ── */
	.lamps {
		background:
			radial-gradient(circle at 7px 7px, #f2d38a 1.2px, transparent 2px) 0 0 / calc(100% - 14px)
				calc(100% - 14px) no-repeat,
			linear-gradient(180deg, #c9994a, #8a6224 55%, #6e4a18);
		border: 1px solid #3a2608;
		border-radius: 6px;
		box-shadow:
			0 4px 14px rgba(0, 0, 0, 0.5),
			inset 0 1px 0 rgba(255, 230, 170, 0.6),
			inset 0 -2px 4px rgba(0, 0, 0, 0.4);
		color: #2a1a06;
		font:
			600 11px 'Cormorant Garamond',
			Georgia,
			serif;
		letter-spacing: 0.1em;
		text-transform: uppercase;
	}
	.lamps .group small {
		/* an enamel name plate under each lamp group */
		font-size: 10px;
		opacity: 1;
		padding: 1px 4px 0;
		margin-top: 2px;
		background: #e9dcb4;
		border-radius: 2px;
		box-shadow:
			inset 0 1px 2px rgba(0, 0, 0, 0.35),
			0 1px 0 rgba(255, 230, 170, 0.4);
	}
	.lamps .count {
		font:
			600 13px 'Courier New',
			monospace;
		color: #2a1a06;
		background: #e6d8b0;
		padding: 1px 5px;
		border-radius: 2px;
		box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.5);
		opacity: 1;
	}
	.lamps .slots i {
		width: 15px;
		height: 15px;
		border-radius: 50%;
		background: radial-gradient(circle at 35% 30%, #5a6870, #1c2428 60%, #0c1012);
		box-shadow:
			0 0 0 2px #6e4a18,
			0 0 0 3px #e2bf74,
			inset 0 1px 2px rgba(255, 255, 255, 0.2);
	}
	.lamps .slots i.on {
		background: radial-gradient(circle at 40% 35%, #ffffff, #bff4ff 25%, #3fc0f0 65%, #1a6a90);
		box-shadow:
			0 0 0 2px #6e4a18,
			0 0 0 3px #e2bf74,
			0 0 10px 3px rgba(110, 215, 255, 0.75);
	}
	.lamps .slots i.fresh {
		animation: flicker 0.45s steps(1) both;
	}
	@keyframes flicker {
		0%,
		30% {
			filter: brightness(0.3);
		}
		15%,
		45% {
			filter: brightness(1.8);
		}
		60% {
			filter: brightness(0.7);
		}
		100% {
			filter: none;
		}
	}
	.lamps .pilot {
		width: 6px;
		height: 6px;
		margin-left: 2px;
		border-radius: 50%;
		background: #23301c;
		box-shadow: 0 0 0 1px #3a2608;
	}
	.lamps .done .pilot {
		background: #8dff6a;
		box-shadow:
			0 0 0 1px #3a2608,
			0 0 6px 2px rgba(140, 255, 100, 0.7);
	}
	.lamps.all .slots i.on {
		animation: chase 1.4s ease-in-out infinite;
	}
	.lamps.all .group:nth-of-type(2) .slots i.on {
		animation-delay: 0.15s;
	}
	.lamps.all .group:nth-of-type(3) .slots i.on {
		animation-delay: 0.3s;
	}
	.lamps.all .group:nth-of-type(4) .slots i.on {
		animation-delay: 0.45s;
	}
	@keyframes chase {
		50% {
			filter: brightness(1.6);
		}
	}
	.banner.lamps {
		font:
			600 15px 'Cormorant Garamond',
			Georgia,
			serif;
		letter-spacing: 0.18em;
		text-transform: uppercase;
		color: #bff4ff;
		padding: 4px 14px;
		background: rgba(4, 14, 22, 0.8);
		border: 1px solid #c9994a;
		border-radius: 3px;
		text-shadow: 0 0 8px rgba(110, 215, 255, 0.8);
	}

	/* ── The mainframe office: a punch card, a hole punched per clue ── */
	.punchcard {
		background: linear-gradient(180deg, #efe6c8, #e6dcb8);
		color: #6a5a3a;
		font:
			11px 'Courier New',
			monospace;
		border-radius: 2px;
		clip-path: polygon(14px 0, 100% 0, 100% 100%, 0 100%, 0 14px);
		box-shadow: 0 4px 14px rgba(0, 0, 0, 0.4);
		padding-top: 18px;
		gap: 12px;
	}
	.punchcard .head {
		position: absolute;
		top: 3px;
		left: 20px;
		font-size: 10px;
		letter-spacing: 0.08em;
		color: #8a3a2a;
	}
	.punchcard .slots {
		gap: 4px;
	}
	.punchcard .slots i {
		width: 11px;
		height: 20px;
		font-size: 10px;
		color: #8a7a5a;
	}
	.punchcard .slots i.on {
		background: #0d1410;
		border-radius: 1px;
		box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.6);
	}
	.punchcard .slots i.fresh {
		animation: punch 0.3s steps(2) both;
	}
	@keyframes punch {
		0% {
			transform: scale(1.5);
			background: #5a8a5a;
		}
	}
	/* the chad, falling out */
	.punchcard .slots i.fresh::after {
		content: '';
		position: absolute;
		inset: 0;
		background: #e8deba;
		animation: chad 0.6s ease-in forwards;
	}
	@keyframes chad {
		to {
			transform: translate(6px, 40px) rotate(70deg);
			opacity: 0;
		}
	}
	.punchcard .group small {
		font-size: 10px;
		letter-spacing: 0.05em;
	}
	/* a suspect's clues all on file: their name is rubber-stamped in red */
	.punchcard .group.done small {
		color: #b8281c;
		font-weight: bold;
		outline: 1.5px solid #b8281c;
		outline-offset: 1px;
		transform: rotate(-4deg);
		animation: stamp 0.3s ease-out both;
	}
	@keyframes stamp {
		from {
			transform: rotate(-12deg) scale(2.2);
			opacity: 0;
		}
	}
	.punchcard .count {
		font:
			bold 14px 'Courier New',
			monospace;
		color: #3a3020;
	}
	.punchcard.all {
		background: linear-gradient(180deg, #f4ecd0, #e6dcb8);
		box-shadow:
			0 0 0 2px #3cf06a,
			0 0 18px rgba(80, 255, 120, 0.5),
			0 4px 14px rgba(0, 0, 0, 0.4);
	}
	.banner.punchcard {
		font:
			bold 15px 'Courier New',
			monospace;
		color: #9dff9a;
		padding: 4px 12px;
		background: rgba(4, 16, 8, 0.88);
		border: 1px solid #2a6a34;
		text-shadow: 0 0 6px rgba(80, 255, 120, 0.8);
		letter-spacing: 0.06em;
	}

	/* ── The lodge: baubles hung on a garland ── */
	.baubles {
		color: #fdf3e0;
		font:
			16px 'Caveat',
			cursive;
		text-shadow: 0 1px 3px rgba(0, 0, 0, 0.8);
		padding-top: 12px;
		/* a soft dusk behind it, so it reads over a snowy daylight scene too */
		background: radial-gradient(
			ellipse at 50% 55%,
			rgba(16, 26, 18, 0.55),
			rgba(16, 26, 18, 0) 72%
		);
	}
	.baubles::before {
		/* the garland: a sagging swag of greenery */
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		top: 0;
		height: 16px;
		border-bottom: 6px solid #2c5a32;
		border-radius: 0 0 50% 50% / 0 0 100% 100%;
		filter: drop-shadow(0 2px 2px rgba(0, 0, 0, 0.5));
		background: none;
	}
	.baubles .slots {
		gap: 7px;
	}
	.baubles .slots i {
		width: 16px;
		height: 16px;
		margin-top: 6px;
		border-radius: 50%;
		border: 1.5px solid rgba(255, 255, 255, 0.4);
		transform-origin: 50% -10px;
	}
	.baubles .slots i::before {
		content: '';
		position: absolute;
		top: -8px;
		left: 50%;
		width: 1px;
		height: 7px;
		background: rgba(220, 190, 120, 0.8);
	}
	.baubles .slots i.on {
		border: 0;
		background: radial-gradient(circle at 35% 30%, #fff 0 8%, #ff9a8a 18%, #c01e28 60%, #6a0810);
		box-shadow: 0 0 8px rgba(255, 120, 100, 0.6);
	}
	.baubles .group:nth-of-type(2n) .slots i.on {
		background: radial-gradient(circle at 35% 30%, #fff 0 8%, #ffe08a 18%, #d49a1e 60%, #6a4808);
		box-shadow: 0 0 8px rgba(255, 210, 100, 0.6);
	}
	.baubles .slots i.fresh {
		animation: swing 1.1s ease-out both;
	}
	@keyframes swing {
		0% {
			transform: translateY(-14px) rotate(-30deg);
			opacity: 0;
		}
		30% {
			transform: rotate(18deg);
			opacity: 1;
		}
		55% {
			transform: rotate(-9deg);
		}
		80% {
			transform: rotate(4deg);
		}
	}
	.baubles .bow {
		position: absolute;
		top: -10px;
		width: 14px;
		height: 8px;
		background:
			radial-gradient(ellipse at 25% 50%, #d42a2a 45%, transparent 50%),
			radial-gradient(ellipse at 75% 50%, #d42a2a 45%, transparent 50%);
		animation: stamp 0.3s ease-out both;
	}
	.baubles.all .slots i.on {
		animation: twinkle 1.2s ease-in-out infinite alternate;
	}
	@keyframes twinkle {
		to {
			filter: brightness(1.5) drop-shadow(0 0 6px #ffe9a0);
		}
	}
	.banner.baubles {
		font:
			26px 'Caveat',
			cursive;
		/* a strip of green ribbon with a gold edge */
		color: #fffaf0;
		background: #2c5a32;
		padding: 0 16px 2px;
		border-radius: 3px;
		box-shadow:
			inset 0 0 0 1.5px #d4a64a,
			0 4px 14px rgba(0, 0, 0, 0.5);
	}

	/* ── SPIKE-010, the ryokan: red hanko seals stamped on a strip of washi ── */
	.hanko {
		background: linear-gradient(180deg, #f6f0e0, #ece2cc);
		border-top: 3px solid #2a1c12;
		border-bottom: 3px solid #2a1c12;
		box-shadow:
			0 4px 14px rgba(0, 0, 0, 0.4),
			inset 0 0 12px rgba(150, 120, 70, 0.18);
		color: #2a1c12;
		font-family: 'Cormorant Garamond', Georgia, serif;
		font-weight: 600;
	}
	.hanko .group small {
		font-size: 14px;
		letter-spacing: 0.04em;
	}
	.hanko .count {
		font-size: 17px;
	}
	.hanko .slots i {
		width: 18px;
		height: 18px;
		border-radius: 2px;
		border: 1px solid rgba(42, 28, 18, 0.25);
	}
	.hanko .slots i.on {
		border: 0;
		background: #b8281e;
		box-shadow:
			inset 0 0 0 2px #b8281e,
			inset 0 0 0 3px rgba(246, 240, 224, 0.75),
			0 0 0 1px rgba(120, 20, 14, 0.4);
		rotate: -4deg;
	}
	.hanko .group:nth-of-type(2n) .slots i.on {
		border-radius: 50%;
		rotate: 3deg;
	}
	.hanko .slots i b {
		font:
			700 12px 'Cormorant Garamond',
			Georgia,
			serif;
		color: #f6f0e0;
	}
	.hanko .slots i.fresh {
		animation: press 0.45s cubic-bezier(0.3, 1.6, 0.5, 1) both;
	}
	.hanko .group.done small {
		color: #b8281e;
	}
	.hanko.all {
		box-shadow:
			0 0 0 2px #c9973f,
			0 0 22px rgba(255, 190, 120, 0.55),
			0 4px 14px rgba(0, 0, 0, 0.4);
		transition: box-shadow 0.6s;
	}
	.banner.hanko {
		/* a tanzaku slip: vermilion ink on washi between black rules */
		font:
			600 24px 'Cormorant Garamond',
			Georgia,
			serif;
		letter-spacing: 0.06em;
		color: #9a1e16;
		background: #f6f0e0;
		padding: 2px 18px 4px;
		border-top: 2px solid #2a1c12;
		border-bottom: 2px solid #2a1c12;
		box-shadow: 0 4px 14px rgba(0, 0, 0, 0.45);
	}

	/* ── SPIKE-008, the haunted house: bone-white candles on a black mantel, lit one by one ── */
	.candles {
		color: #e6dcc4;
		font:
			600 13px 'Cormorant Garamond',
			serif;
		letter-spacing: 0.04em;
		background: linear-gradient(#1c1614, #0e0a0a);
		border-top: 2px solid #3a2e28;
		border-radius: 2px;
		box-shadow:
			0 4px 16px rgba(0, 0, 0, 0.6),
			inset 0 -6px 10px rgba(0, 0, 0, 0.6);
		padding-top: 16px;
	}
	.candles .slots {
		gap: 6px;
		align-items: flex-end;
	}
	.candles .slots i {
		width: 6px;
		height: 16px;
		border-radius: 2px 2px 1px 1px;
		background: linear-gradient(90deg, #b8ae98, #efe6d2 45%, #c8bea8);
		opacity: 0.55;
	}
	.candles .group:nth-of-type(3n) .slots i {
		height: 12px;
	}
	.candles .slots i::before {
		/* the wick */
		content: '';
		position: absolute;
		top: -3px;
		left: 2.5px;
		width: 1px;
		height: 3px;
		background: #2a2420;
	}
	.candles .slots i.on {
		opacity: 1;
	}
	.candles .slots i.on::after {
		/* the flame: a teardrop with a sickly green heart */
		content: '';
		position: absolute;
		top: -13px;
		left: -1px;
		width: 8px;
		height: 11px;
		border-radius: 50% 50% 50% 50% / 65% 65% 35% 35%;
		background: radial-gradient(
			ellipse at 50% 75%,
			#e8fff0 0 18%,
			#8fffc8 32%,
			#ffb860 62%,
			rgba(255, 140, 60, 0) 75%
		);
		filter: drop-shadow(0 0 4px rgba(140, 255, 200, 0.8));
		animation: gutter 1.6s ease-in-out infinite alternate;
	}
	.candles .slots i.fresh::after {
		animation:
			kindle 0.6s ease-out both,
			gutter 1.6s 0.6s ease-in-out infinite alternate;
	}
	@keyframes kindle {
		0% {
			transform: scale(0.1, 0.1);
			opacity: 0;
		}
		60% {
			transform: scale(1.3, 1.6);
			opacity: 1;
		}
	}
	@keyframes gutter {
		to {
			transform: scale(0.85, 1.12) skewX(-6deg);
		}
	}
	.candles .group.done small {
		color: #9fffd0;
		text-shadow: 0 0 6px rgba(120, 255, 180, 0.7);
	}
	.candles.all .slots i.on::after {
		filter: drop-shadow(0 0 7px rgba(140, 255, 200, 1));
	}
	.banner.candles {
		font:
			600 24px 'Cinzel',
			serif;
		letter-spacing: 0.08em;
		color: #e6fff2;
		text-shadow:
			0 0 12px rgba(120, 255, 180, 0.8),
			0 2px 4px #000;
		background: rgba(10, 8, 10, 0.7);
		padding: 2px 18px 4px;
		border-radius: 2px;
		box-shadow: inset 0 0 0 1px rgba(160, 255, 210, 0.35);
	}

	/* ── SPIKE-009, the courthouse: manila evidence tags on a string over an oak rail, a red EXHIBIT stamp ── */
	.tags {
		background: linear-gradient(180deg, #5a3a20, #3b2817 70%, #2a1a0e);
		border: 1px solid #1a0e06;
		border-radius: 3px;
		box-shadow:
			0 4px 14px rgba(0, 0, 0, 0.5),
			inset 0 1px 0 rgba(230, 190, 120, 0.35),
			inset 0 0 0 3px rgba(201, 160, 74, 0.35);
		color: #e8c770;
		font:
			600 11px 'Cinzel',
			Georgia,
			serif;
		letter-spacing: 0.08em;
	}
	.tags .slots {
		gap: 4px;
		padding-top: 4px;
		border-top: 1px solid rgba(232, 199, 112, 0.5);
	}
	.tags .slots i {
		width: 16px;
		height: 22px;
		/* an empty tag: a pale outline hanging from its string */
		border: 1px dashed rgba(232, 199, 112, 0.45);
		clip-path: polygon(25% 0, 75% 0, 100% 20%, 100% 100%, 0 100%, 0 20%);
		transform-origin: 50% 0;
	}
	.tags .slots i.on {
		border: 0;
		background:
			radial-gradient(circle at 50% 18%, #3b2817 1.6px, transparent 2.2px),
			linear-gradient(180deg, #ecd8a6, #d6b878);
		box-shadow: inset 0 -2px 2px rgba(90, 60, 20, 0.35);
	}
	.tags .slots i.on::after {
		/* the red EXHIBIT stamp across the tag */
		content: 'EX';
		position: absolute;
		top: 9px;
		left: -1px;
		right: -1px;
		font:
			700 7px 'Cinzel',
			Georgia,
			serif;
		letter-spacing: 0.05em;
		color: #b8141c;
		border-top: 1px solid #b8141c;
		border-bottom: 1px solid #b8141c;
		line-height: 8px;
		rotate: -14deg;
		opacity: 0.9;
	}
	.tags .slots i.fresh {
		animation: tagswing 0.9s cubic-bezier(0.3, 1.5, 0.5, 1) both;
	}
	@keyframes tagswing {
		0% {
			transform: rotate(-35deg) scale(1.6);
			opacity: 0;
		}
		40% {
			transform: rotate(18deg) scale(1);
			opacity: 1;
		}
		70% {
			transform: rotate(-8deg);
		}
		100% {
			transform: rotate(0);
		}
	}
	.tags .group small {
		font-size: 10px;
		opacity: 0.9;
	}
	.tags .group.done small {
		color: #ff8a80;
	}
	.tags .count {
		font-size: 13px;
	}
	.tags.all {
		box-shadow:
			0 0 0 2px #c9a04a,
			0 0 24px rgba(255, 200, 100, 0.55),
			0 4px 14px rgba(0, 0, 0, 0.5);
		transition: box-shadow 0.6s;
	}
	.banner.tags {
		/* a court docket slip, the line in engraved capitals, a red rule */
		font:
			700 20px 'Cinzel',
			Georgia,
			serif;
		letter-spacing: 0.06em;
		color: #2a1a0e;
		background: #efe3c4;
		padding: 2px 16px 3px;
		border-left: 4px solid #b8141c;
		border-radius: 2px;
		box-shadow: 0 4px 14px rgba(0, 0, 0, 0.5);
	}
	.banner.tags.t3 {
		color: #8a1014;
		box-shadow:
			0 0 0 2px #c9a04a,
			0 0 24px rgba(255, 200, 100, 0.55),
			0 4px 14px rgba(0, 0, 0, 0.5);
	}

	/* ── SPIKE-011, the museum: buff catalogue tags tied on along a mahogany rail ── */
	.catalogue {
		color: #f3e8cc;
		font:
			600 12px 'Cinzel',
			Georgia,
			serif;
		letter-spacing: 0.08em;
		padding-top: 14px;
		background: radial-gradient(
			ellipse at 50% 60%,
			rgba(20, 14, 10, 0.55),
			rgba(20, 14, 10, 0) 75%
		);
		text-shadow: 0 1px 2px rgba(0, 0, 0, 0.85);
	}
	.catalogue::before {
		/* the rail: polished mahogany with a brass edge */
		content: '';
		position: absolute;
		left: 4px;
		right: 4px;
		top: 4px;
		height: 6px;
		border-radius: 2px;
		background: linear-gradient(180deg, #7a3a20, #3a160c);
		box-shadow:
			0 1px 0 #c9a04a,
			0 2px 6px rgba(0, 0, 0, 0.5);
	}
	.catalogue .slots {
		gap: 6px;
	}
	.catalogue .slots i {
		width: 13px;
		height: 20px;
		margin-top: 5px;
		/* a manila tag with clipped top corners, hanging on its string */
		clip-path: polygon(25% 0, 75% 0, 100% 22%, 100% 100%, 0 100%, 0 22%);
		background: rgba(243, 232, 204, 0.16);
		outline: 1px dashed rgba(243, 232, 204, 0.35);
		outline-offset: -2px;
		transform-origin: 50% -6px;
		font:
			700 9px 'Cinzel',
			Georgia,
			serif;
		color: #3a2412;
		text-shadow: none;
	}
	.catalogue .slots i::before {
		/* the eyelet */
		content: '';
		position: absolute;
		top: 2px;
		left: 50%;
		width: 3px;
		height: 3px;
		margin-left: -1.5px;
		border-radius: 50%;
		background: #6a4a2a;
	}
	.catalogue .slots i.on {
		outline: 0;
		background: linear-gradient(180deg, #f2dca0, #d8b878);
		box-shadow: inset 0 -2px 0 rgba(120, 80, 30, 0.35);
	}
	.catalogue .slots i b {
		margin-top: 5px;
	}
	.catalogue .slots i.fresh {
		animation: tagswing 1s ease-out both;
	}
	@keyframes tagswing {
		0% {
			transform: translateY(-10px) rotate(-35deg);
			opacity: 0;
		}
		30% {
			transform: rotate(20deg);
			opacity: 1;
		}
		55% {
			transform: rotate(-10deg);
		}
		80% {
			transform: rotate(4deg);
		}
	}
	.catalogue .group.done small {
		color: #f2dca0;
	}
	.catalogue.all .slots i.on {
		animation: tagglint 1.6s ease-in-out infinite alternate;
	}
	@keyframes tagglint {
		to {
			filter: brightness(1.25) drop-shadow(0 0 4px rgba(255, 230, 170, 0.8));
		}
	}
	.banner.catalogue {
		font:
			600 17px 'Cinzel',
			Georgia,
			serif;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		color: #2a1a0e;
		padding: 5px 18px 4px;
		/* an exhibit card in a thin brass frame */
		background: #f2ead6;
		border-radius: 2px;
		box-shadow:
			inset 0 0 0 1px #2a2420,
			0 0 0 3px #c9a04a,
			0 4px 14px rgba(0, 0, 0, 0.5);
	}
</style>
