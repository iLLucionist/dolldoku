<!-- @component SPIKE-004 (throwaway): the search's HTML layer: the hover label, the inspect view for paper props (its own canvas; a clue found shows its pencil line and polaroid), the journal's reading view (a spread, or one page on a narrow window; entries write themselves on in pencil, pages turn), a toast when a clue is noted, and the journal button with the clue count. -->
<script lang="ts">
	import '@fontsource/caveat/400.css';
	import '@fontsource/caveat/700.css';
	import '@fontsource/cormorant-garamond/600-italic.css';
	import { onMount, tick } from 'svelte';
	import { fade } from 'svelte/transition';
	import { CLUES } from './search-case.ts';
	import { openPaperInspect } from './search-inspect.ts';
	import { PAGE, PAGES, pageOf, paintPage, type JournalModel } from './search-journal.ts';
	import { pageSound, pencilSound, shutterSound } from './search-sound.ts';
	import { nextCue, photos, search, searchActions } from './search-state.svelte.ts';
	import { THEME } from './themes.ts';
	import JournalDock from './JournalDock.svelte';
	import { walk } from './walk-state.svelte.ts';

	// SPIKE-006: every theme with a clue-found reward gets the search (its papers lie as in the manor)
	const on = !!THEME.effects?.reward;
	let canvas = $state<HTMLCanvasElement>();
	let turned = $state(false);
	let hintShown = $state(false);
	// SPIKE-012: the inspected carrier's interaction (its verb), whether it is done, and how to play it
	let actVerb = $state<string | null>(null);
	let actDone = $state(false);
	let playAct: (() => void) | null = null;

	// the inspect view: its own renderer while open; the front is "read" after a moment
	$effect(() => {
		const shown = search.inspecting;
		if (!shown || !canvas) return;
		const model = searchActions.inspected?.();
		if (!model) return;
		turned = false;
		hintShown = search.hint === 'always';
		actVerb = 'object' in model && 'act' in model ? (model.act?.verb ?? null) : null;
		actDone = false;
		const view = openPaperInspect(canvas, model, {
			side: (s) => {
				search.back = s === 'back';
				searchActions.read?.(s);
			},
			turned: () => (turned = true),
			done: () => {
				actDone = true;
				searchActions.read?.('act');
			}
		});
		playAct = view.act;
		// walk mode: the locked mouse turns it, the wheel brings it closer
		searchActions.inspectTurn = view.turn;
		searchActions.inspectZoom = view.zoom;
		const read = setTimeout(() => searchActions.read?.('front'), 900);
		const hint = search.hint === 'late' ? setTimeout(() => (hintShown = true), 8000) : 0;
		return () => {
			view.dispose();
			playAct = null;
			delete searchActions.inspectTurn;
			delete searchActions.inspectZoom;
			clearTimeout(read);
			clearTimeout(hint);
		};
	});

	const clueOf = (id: string | null) => CLUES.find((c) => c.id === id);
	const thumb = (id: string | null): string =>
		(id && photos.get(id)?.toDataURL('image/jpeg')) || '';
	// a found clue: the shutter, then the pencil
	$effect(() => {
		if (!search.justFound) return;
		shutterSound();
		const t = setTimeout(() => pencilSound(1.1), 250);
		return () => clearTimeout(t);
	});

	// The journal's reading view.
	let narrow = $state(false);
	onMount(() => {
		const mq = matchMedia('(max-width: 900px)');
		narrow = mq.matches;
		const set = (e: MediaQueryListEvent): void => void (narrow = e.matches);
		mq.addEventListener('change', set);
		return () => mq.removeEventListener('change', set);
	});
	let left = $state<HTMLCanvasElement>();
	let right = $state<HTMLCanvasElement>();
	// eslint-disable-next-line svelte/prefer-svelte-reactivity -- read only by the painter, never by markup
	const progress = new Map<string, number>();
	/** The pages on show: one on a narrow window, else the spread. */
	const shown = (): number[] =>
		narrow ? [search.page] : [search.page - (search.page % 2), search.page - (search.page % 2) + 1];
	const model = (): JournalModel => ({ found: search.found, photos, progress });

	/** Paints the visible page canvases at their on-screen size. */
	const paint = (): void => {
		const [a, b] = shown();
		for (const [c, n] of [
			[left, a],
			[right, b]
		] as const) {
			if (!c || n === undefined) continue;
			const dpr = Math.min(devicePixelRatio, 2);
			const w = Math.round(c.clientWidth * dpr);
			const h = Math.round((w * PAGE.h) / PAGE.w);
			if (c.width !== w || c.height !== h) {
				c.width = w;
				c.height = h;
			}
			paintPage(c.getContext('2d')!, n, w / PAGE.w, model());
		}
	};

	// write-on: the unwritten entries on the pages in view, one after another, then the next page's
	let writing = false;
	const writeOn = async (): Promise<void> => {
		if (writing) return;
		writing = true;
		await tick();
		for (const id of [...search.unwritten]) progress.set(id, 0);
		paint();
		await new Promise((r) => setTimeout(r, 350));
		while (search.journal && search.unwritten.length) {
			const id = search.unwritten[0];
			if (!shown().includes(pageOf(id))) {
				await flip(pageOf(id));
				await new Promise((r) => setTimeout(r, 450));
			}
			pencilSound(1.5);
			const t0 = performance.now();
			await new Promise<void>((done) => {
				const step = (now: number): void => {
					const p = Math.min(1, (now - t0) / 1900);
					progress.set(id, p);
					paint();
					if (p < 1 && search.journal) requestAnimationFrame(step);
					else done();
				};
				requestAnimationFrame(step);
			});
			progress.delete(id);
			if (!search.journal) break; // closed mid-line: it writes itself again next time
			search.unwritten.shift();
			// the case page's tally changes too
			paint();
		}
		for (const id of search.unwritten) progress.delete(id);
		writing = false;
		searchActions.journalChanged?.();
	};

	$effect(() => {
		if (!search.journal) return;
		void search.page;
		void search.found.length;
		void narrow;
		void tick().then(paint);
		if (search.unwritten.length) void writeOn();
		const onresize = (): void => paint();
		addEventListener('resize', onresize);
		return () => removeEventListener('resize', onresize);
	});

	// page turning: a leaf with the old page on its front and the new one on its back swings over
	let leaf = $state<null | { front: string; back: string; forward: boolean }>(null);
	const flip = async (to: number): Promise<void> => {
		const target = Math.max(0, Math.min(PAGES - 1, narrow ? to : to - (to % 2)));
		const from = narrow ? search.page : search.page - (search.page % 2);
		if (target === from || leaf) return;
		const forward = target > from;
		const old = narrow ? left : forward ? right : left;
		const front = old?.toDataURL('image/jpeg', 0.8) ?? '';
		search.page = target;
		await tick();
		paint();
		const landed = narrow ? null : forward ? left : right;
		leaf = { front, back: landed?.toDataURL('image/jpeg', 0.8) ?? '', forward };
		pageSound();
		await new Promise((r) => setTimeout(r, 620));
		leaf = null;
	};
	const turn = (d: number): void => void flip(search.page + d * (narrow ? 1 : 2));

	const onkey = (e: KeyboardEvent): void => {
		// SPIKE-012: Space plays the inspected carrier's interaction (walk mode keeps the mouse locked)
		if (search.inspecting && e.key === ' ' && playAct && !actDone) {
			e.preventDefault();
			playAct();
			return;
		}
		if (!search.journal) return;
		if (e.key === 'ArrowRight') turn(1);
		else if (e.key === 'ArrowLeft') turn(-1);
	};

	// the toast fades after a few seconds
	$effect(() => {
		const t = search.toast;
		if (!t) return;
		const id = setTimeout(() => {
			if (search.toast === t) search.toast = null;
		}, 3200);
		return () => clearTimeout(id);
	});

	const verb = (k: string): string =>
		k === 'drawer'
			? 'click to open or shut'
			: k === 'journal'
				? 'click to read'
				: 'click to look closer';
	const firstPage = $derived(narrow ? search.page : search.page - (search.page % 2));

	// SPIKE-007: first person: the journal page peeks in for a moment after a find (J pins it)
	let peeking = $state(false);
	$effect(() => {
		const left = walk.peekUntil - performance.now();
		if (left <= 0) return;
		peeking = true;
		const t = setTimeout(() => (peeking = false), left);
		return () => clearTimeout(t);
	});
	$effect(() => {
		if (!walk.on) {
			peeking = false;
			walk.peekPinned = false;
		}
	});
</script>

<svelte:window onkeydown={onkey} />

{#if on && !walk.on}
	{#if search.hover && !search.inspecting && !search.journal}
		<div class="label" style="left: {search.hover.x}px; top: {search.hover.y}px">
			<b>{search.hover.name}</b>
			<small>{search.hover.verb ?? verb(search.hover.kind)}</small>
		</div>
	{/if}

	{#if !search.journal && !search.inspecting}<JournalDock />{/if}

	<div class="corner">
		<button type="button" class="cue" onclick={nextCue} title="Try another hover cue">
			hover cue: {search.cue} <kbd>K</kbd>
		</button>
	</div>

	{#if search.toast && !search.journal && !search.inspecting && !search.dock}
		{#key search.toast.at}
			<div class="toast">
				{#if search.toast.clue && photos.get(search.toast.clue)}
					<img src={thumb(search.toast.clue)} alt="" />
				{/if}
				<span>✎ Noted in your journal · {search.toast.text}</span>
			</div>
		{/key}
	{/if}
{/if}

{#if on && walk.on && (peeking || walk.peekPinned) && !search.inspecting && !search.journal}
	<div out:fade={{ duration: 450 }}><JournalDock peek /></div>
{/if}

{#if on}
	{#if search.inspecting}
		<div class="inspect">
			<canvas bind:this={canvas}></canvas>
			<div class="card">
				<b>{search.inspecting.name}</b>
				<span class="kind">{search.back ? 'the back' : 'the front'}</span>
				<p>{search.inspecting.line}</p>
				{#if search.justFound}
					<div class="noted">
						<img src={thumb(search.justFound)} alt="Where you found it" />
						<div>
							<small>✎ noted in your journal</small>
							<p class="pencil">{clueOf(search.justFound)?.text}</p>
						</div>
					</div>
				{:else if search.inspecting.kind === 'flavour' && search.looked.includes(search.inspecting.id)}
					<p class="dim">Nothing to do with the case, it seems.</p>
				{/if}
				{#if actVerb && !actDone}
					<button type="button" class="act" onclick={() => playAct?.()}>{actVerb}</button>
					<p class="hint">
						{actVerb.startsWith('Wipe') ? 'Drag over it to wipe, or' : 'Click it, or'} press Space.
					</p>
				{:else if hintShown && !turned && !actVerb}
					<p class="hint">Drag to turn it over.</p>
				{/if}
				<small class="keys">
					{walk.locked
						? 'move the mouse to turn it · wheel to look closer · click or E: put it back'
						: 'drag to turn · wheel to look closer · Esc: put it back'}
				</small>
				<button type="button" onclick={() => searchActions.closeInspect?.()}>Put it back</button>
			</div>
		</div>
	{/if}

	{#if search.journal}
		<div class={['journal', { narrow }]}>
			<button type="button" class="close" onclick={() => (search.journal = false)}>Close ✕</button>
			<button
				type="button"
				class="nav prev"
				disabled={firstPage === 0}
				aria-label="Previous page"
				onclick={() => turn(-1)}
			>
				‹
			</button>
			<div class="book">
				<canvas bind:this={left} class="page"></canvas>
				{#if !narrow}<canvas bind:this={right} class="page"></canvas>{/if}
				{#if leaf}
					<div class={['leaf', leaf.forward ? 'fwd' : 'back', { solo: narrow }]}>
						<img class="face" src={leaf.front} alt="" />
						{#if leaf.back}<img class="face rear" src={leaf.back} alt="" />{:else}<div
								class="face rear blank"
							></div>{/if}
					</div>
				{/if}
			</div>
			<button
				type="button"
				class="nav next"
				disabled={firstPage + (narrow ? 1 : 2) >= PAGES}
				aria-label="Next page"
				onclick={() => turn(1)}
			>
				›
			</button>
			<small class="pages">
				{narrow
					? `page ${search.page + 1} of ${PAGES}`
					: `pages ${firstPage + 1}–${firstPage + 2} of ${PAGES}`}
				· ← → to turn · J or Esc to close
			</small>
		</div>
	{/if}
{/if}

<style>
	.label {
		position: fixed;
		transform: translate(calc(-100% - 22px), -50%);
		pointer-events: none;
		z-index: 4;
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		padding: 5px 10px 6px;
		border-radius: 6px;
		background: rgba(24, 15, 9, 0.78);
		border: 1px solid rgba(255, 220, 160, 0.25);
		color: #f4e8d4;
		font-family: Georgia, serif;
		white-space: nowrap;
	}
	.label b {
		font-weight: normal;
		font-size: 15px;
	}
	.label small {
		font:
			11px system-ui,
			sans-serif;
		opacity: 0.6;
	}
	.corner {
		position: fixed;
		left: 14px;
		bottom: 56px;
		z-index: 4;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 6px;
	}
	.cue {
		font:
			11px system-ui,
			sans-serif;
		padding: 3px 8px;
		border-radius: 4px;
		border: 1px solid rgba(255, 220, 160, 0.2);
		background: rgba(0, 0, 0, 0.45);
		color: #e8dcc4;
		cursor: pointer;
	}
	kbd {
		font:
			10px system-ui,
			sans-serif;
		opacity: 0.6;
		border: 1px solid currentColor;
		border-radius: 3px;
		padding: 0 3px;
	}
	.toast {
		position: fixed;
		left: 50%;
		bottom: 70px;
		transform: translateX(-50%);
		z-index: 6;
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 8px 16px 8px 8px;
		border-radius: 8px;
		background: rgba(242, 234, 214, 0.96);
		color: #34343c;
		font:
			26px 'Caveat',
			cursive;
		box-shadow: 0 6px 24px rgba(0, 0, 0, 0.4);
		animation: toast 3.2s ease forwards;
	}
	.toast img {
		width: 52px;
		height: 52px;
		border: 4px solid #fbf8f0;
		box-shadow: 0 2px 6px rgba(0, 0, 0, 0.3);
		transform: rotate(-4deg);
	}
	@keyframes toast {
		0% {
			opacity: 0;
			transform: translate(-50%, 16px);
		}
		10%,
		85% {
			opacity: 1;
			transform: translate(-50%, 0);
		}
		100% {
			opacity: 0;
		}
	}
	.inspect {
		position: fixed;
		inset: 0;
		z-index: 6;
		display: grid;
		grid-template-columns: 1fr minmax(280px, 32%);
		align-items: center;
		background: radial-gradient(ellipse at 40% 50%, rgba(46, 34, 26, 0.88), rgba(6, 4, 3, 0.95));
		color: #f4e8d4;
		font-family: Georgia, serif;
	}
	.inspect canvas {
		width: 100%;
		height: 100%;
		cursor: grab;
		touch-action: none;
	}
	.card {
		margin-right: 6%;
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	.card b {
		font-size: 26px;
		font-weight: normal;
	}
	.card .kind {
		font-size: 13px;
		font-style: italic;
		opacity: 0.7;
		border-bottom: 1px solid rgba(255, 220, 160, 0.3);
		padding-bottom: 8px;
	}
	.card p {
		margin: 4px 0;
		font-size: 17px;
		line-height: 1.4;
	}
	.card .dim {
		opacity: 0.6;
		font-style: italic;
	}
	.card .hint {
		color: #ffd27a;
		animation: pulse 1.6s ease-in-out infinite;
	}
	@keyframes pulse {
		50% {
			opacity: 0.5;
		}
	}
	.noted {
		display: flex;
		gap: 12px;
		align-items: center;
		margin: 10px 0;
		padding: 10px;
		border-radius: 6px;
		background: #f2ead6;
		color: #34343c;
		animation: land 0.5s ease-out;
	}
	.noted img {
		width: 86px;
		height: 86px;
		border: 6px solid #fbf8f0;
		border-bottom-width: 16px;
		box-shadow: 0 3px 8px rgba(0, 0, 0, 0.35);
		transform: rotate(-4deg);
	}
	.noted small {
		font:
			12px system-ui,
			sans-serif;
		opacity: 0.6;
	}
	.noted .pencil {
		font:
			26px 'Caveat',
			cursive;
		line-height: 1.1;
		margin: 2px 0 0;
		color: rgba(52, 52, 60, 0.92);
		animation: write 1.2s steps(40) 0.25s both;
	}
	@keyframes write {
		from {
			clip-path: inset(0 100% 0 0);
		}
		to {
			clip-path: inset(0 0 0 0);
		}
	}
	@keyframes land {
		from {
			opacity: 0;
			transform: translateY(-12px) rotate(2deg);
		}
	}
	.card .keys {
		font:
			11px system-ui,
			sans-serif;
		opacity: 0.55;
	}
	.card button {
		align-self: flex-start;
		margin-top: 8px;
		font:
			13px system-ui,
			sans-serif;
		padding: 5px 14px;
		border-radius: 4px;
		border: 1px solid rgba(255, 220, 160, 0.4);
		background: rgba(255, 220, 160, 0.08);
		color: inherit;
		cursor: pointer;
	}
	/* SPIKE-012: the carrier's interaction, the card's first button */
	.card button.act {
		font-weight: 600;
		border-color: rgba(255, 220, 160, 0.8);
		background: rgba(255, 220, 160, 0.22);
	}
	.journal {
		--ph: min(86vh, calc(45vw * 1.4));
		position: fixed;
		inset: 0;
		z-index: 6;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 12px;
		background: rgba(12, 8, 5, 0.84);
	}
	.journal.narrow {
		--ph: min(82vh, calc(86vw * 1.4));
	}
	.book {
		position: relative;
		display: flex;
		padding: 10px;
		border-radius: 8px;
		background: #3a2418;
		box-shadow: 0 20px 60px rgba(0, 0, 0, 0.6);
		perspective: 2400px;
	}
	.page {
		display: block;
		height: var(--ph);
		width: calc(var(--ph) / 1.4);
	}
	.leaf {
		position: absolute;
		top: 10px;
		width: calc(var(--ph) / 1.4);
		height: var(--ph);
		transform-style: preserve-3d;
		pointer-events: none;
	}
	.leaf.fwd {
		left: calc(10px + var(--ph) / 1.4);
		transform-origin: left center;
		animation: fwd 0.6s ease-in-out forwards;
	}
	.leaf.back {
		left: 10px;
		transform-origin: right center;
		animation: bwd 0.6s ease-in-out forwards;
	}
	.leaf.solo {
		left: 10px;
		transform-origin: left center;
	}
	.leaf.solo.back {
		transform-origin: left center;
		animation: fwd 0.6s ease-in-out reverse forwards;
	}
	.face {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		backface-visibility: hidden;
	}
	.face.rear {
		transform: rotateY(180deg);
	}
	.face.blank {
		background: #ece3cc;
	}
	@keyframes fwd {
		from {
			transform: rotateY(0deg);
		}
		to {
			transform: rotateY(-180deg);
		}
	}
	@keyframes bwd {
		from {
			transform: rotateY(0deg);
		}
		to {
			transform: rotateY(180deg);
		}
	}
	.nav {
		font:
			40px Georgia,
			serif;
		width: 48px;
		height: 72px;
		border-radius: 8px;
		border: 1px solid rgba(255, 220, 160, 0.3);
		background: rgba(255, 220, 160, 0.06);
		color: #f4e8d4;
		cursor: pointer;
	}
	.nav:disabled {
		opacity: 0.2;
		cursor: default;
	}
	.close {
		position: absolute;
		top: 14px;
		right: 18px;
		font:
			14px system-ui,
			sans-serif;
		padding: 6px 12px;
		border-radius: 5px;
		border: 1px solid rgba(255, 220, 160, 0.35);
		background: rgba(0, 0, 0, 0.4);
		color: #f4e8d4;
		cursor: pointer;
	}
	.pages {
		position: absolute;
		bottom: 10px;
		left: 50%;
		transform: translateX(-50%);
		font:
			12px system-ui,
			sans-serif;
		color: #cdbb9a;
		opacity: 0.8;
	}
	.journal.narrow .nav {
		position: absolute;
		bottom: 34px;
		width: 44px;
		height: 44px;
		font-size: 30px;
	}
	.journal.narrow .prev {
		left: 16px;
	}
	.journal.narrow .next {
		right: 16px;
	}
</style>
