<!-- @component SPIKE-004 round 2 (throwaway): the docked journal page, the working view while you place dolls. One journal page pinned to the left edge (a bottom sheet on a narrow window): the case, a tally per suspect, each found clue in pencil with a small polaroid, each missing one as "still to find". Folds to a ribbon tab. Clicking a suspect opens the full book at their page. The newest entry writes itself on; a hunch appears when the player is stuck. SPIKE-007: `peek` shows it read-only for a moment in first person (after a find, or pinned with J). -->
<script lang="ts">
	import { CLUES, cluesOf, JOURNAL, SUSPECTS } from './search-case.ts';
	import { photos, search } from './search-state.svelte.ts';
	import { walk } from './walk-state.svelte.ts';

	/** SPIKE-007: first person: the page peeks in at the left for a moment, read-only (no buttons). */
	let { peek = false }: { peek?: boolean } = $props();

	// polaroid thumbnails, made once per clue (the canvases aren't reactive; `found` is)
	const urls = new Map<string, string>(); // eslint-disable-line svelte/prefer-svelte-reactivity -- a cache
	const thumb = (id: string): string => {
		if (!urls.has(id)) {
			const c = photos.get(id);
			if (!c) return '';
			urls.set(id, c.toDataURL('image/jpeg', 0.8));
		}
		return urls.get(id)!;
	};
	const count = $derived(search.found.length);
	/** Per suspect: their clues and how many are found. */
	const rows = $derived(
		SUSPECTS.map((s) => {
			const all = cluesOf(s.id);
			return { s, all, got: all.filter((c) => search.found.includes(c.id)).length };
		})
	);
	/** Opens the full book at a suspect's page. */
	const openAt = (id: string): void => {
		search.page = ['ashby', 'hartley'].includes(id) ? 1 : 2;
		search.journal = true;
	};
	// the book folding shut after the first find leaves the docked page open: where clues live now
	let wasOpen = false;
	$effect(() => {
		const open = search.journal;
		if (wasOpen && !open && search.found.length) search.dock = true;
		wasOpen = open;
	});
	// a reset forgets the thumbnails
	$effect(() => {
		if (!search.found.length) urls.clear();
	});
</script>

{#if search.dock || peek}
	<aside class={['dock', { peek }]} aria-label="Journal">
		<header>
			<b>{JOURNAL.title}</b>
			<span>{count} of {CLUES.length} clues</span>
			{#if !peek}
				<button
					type="button"
					class="fold"
					title="Fold the page away"
					onclick={() => (search.dock = false)}
				>
					‹
				</button>
			{/if}
		</header>
		{#each rows as { s, all, got } (s.id)}
			<section>
				<div class="who">
					<button type="button" onclick={() => openAt(s.id)} title="Open the book at this page">
						{s.name}
					</button>
					<span class="tally">
						{#each all as c, i (c.id)}<i class={{ on: i < got }}></i>{/each}
						{got} of {all.length}
					</span>
				</div>
				{#each all as c (c.id)}
					{#if search.found.includes(c.id)}
						<div class={['entry', { fresh: c.id === search.justFoundLast }]}>
							<img src={thumb(c.id)} alt="" />
							<p>{c.text}</p>
						</div>
					{:else}
						<div class="missing">still to find…</div>
					{/if}
				{/each}
			</section>
		{/each}
		{#if search.nudge?.stage === 2}
			<p class="hunch">A hunch: have another look in {search.nudge.room}.</p>
		{/if}
		{#if peek}
			<footer class="keys">J: {walk.peekPinned ? 'fold it away' : 'keep this page open'}</footer>
		{:else}
			<footer>
				<button type="button" onclick={() => (search.journal = true)}>
					Open the book <kbd>J</kbd>
				</button>
			</footer>
		{/if}
	</aside>
{:else}
	<button
		type="button"
		class={['ribbon', { hunch: search.nudge?.stage === 2 }]}
		onclick={() => (search.dock = true)}
	>
		Journal <small>{count} of {CLUES.length}</small>
	</button>
{/if}

<style>
	.dock {
		position: fixed;
		left: 12px;
		top: 64px;
		z-index: 4;
		width: clamp(260px, 21vw, 340px);
		max-height: calc(100vh - 150px);
		overflow: auto;
		padding: 12px 16px 10px 30px;
		border-radius: 4px 8px 8px 4px;
		background:
			linear-gradient(90deg, transparent 22px, rgba(200, 80, 80, 0.35) 22px, transparent 23px),
			repeating-linear-gradient(transparent 0 25px, rgba(90, 130, 180, 0.2) 25px 26px), #f2ead6;
		box-shadow:
			0 10px 30px rgba(0, 0, 0, 0.45),
			inset 6px 0 12px rgba(70, 45, 20, 0.18);
		color: rgba(52, 52, 60, 0.92);
		font:
			20px/1.15 'Caveat',
			cursive;
		animation: slide 0.35s ease-out;
	}
	@keyframes slide {
		from {
			transform: translateX(-30px);
			opacity: 0;
		}
	}
	header {
		display: flex;
		align-items: baseline;
		gap: 8px;
		border-bottom: 1.5px solid rgba(52, 52, 60, 0.6);
		padding-bottom: 4px;
		margin-bottom: 6px;
	}
	header b {
		font-size: 25px;
	}
	header span {
		flex: 1;
		text-align: right;
		opacity: 0.75;
	}
	button {
		font: inherit;
		color: inherit;
		background: none;
		border: 0;
		padding: 0;
		cursor: pointer;
	}
	/* SPIKE-007: first person: read-only, a little see-through, no shadow-heavy sheet over the view */
	.dock.peek {
		pointer-events: none;
		opacity: 0.94;
		max-height: calc(100vh - 210px);
	}
	.dock.peek .who button {
		pointer-events: none;
	}
	.keys {
		font:
			11px system-ui,
			sans-serif;
		opacity: 0.55;
		text-align: center;
	}
	.fold {
		font-size: 24px;
		opacity: 0.6;
		padding: 0 4px;
	}
	section {
		margin: 6px 0 8px;
	}
	.who {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
	}
	.who button {
		font-weight: 700;
		font-size: 23px;
		text-decoration: underline wavy rgba(52, 52, 60, 0.45) 1px;
		text-underline-offset: 4px;
	}
	.tally {
		font-size: 18px;
		white-space: nowrap;
	}
	.tally i {
		display: inline-block;
		width: 9px;
		height: 9px;
		margin-right: 3px;
		border: 1.5px solid currentColor;
		border-radius: 50%;
	}
	.tally i.on {
		background: currentColor;
	}
	.entry {
		display: flex;
		gap: 8px;
		align-items: center;
		margin: 4px 0;
	}
	.entry img {
		width: 40px;
		height: 40px;
		flex: none;
		border: 3px solid #fbf8f0;
		border-bottom-width: 8px;
		box-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
		transform: rotate(-3deg);
	}
	.entry p {
		margin: 0;
	}
	.entry.fresh p {
		animation: write 1.6s steps(40) both;
	}
	.entry.fresh img {
		animation: drop 0.5s ease-out both;
	}
	@keyframes write {
		from {
			clip-path: inset(0 100% 0 0);
		}
		to {
			clip-path: inset(0 0 0 0);
		}
	}
	@keyframes drop {
		from {
			opacity: 0;
			transform: translateY(-10px) rotate(6deg);
		}
	}
	.missing {
		margin: 4px 0 4px 48px;
		opacity: 0.45;
		font-size: 18px;
	}
	.hunch {
		margin: 8px 0 4px;
		font-size: 21px;
		color: #8a3a2a;
		animation: write 1.6s steps(40) both;
	}
	footer {
		margin-top: 6px;
		text-align: right;
		font-size: 18px;
		opacity: 0.75;
	}
	kbd {
		font:
			10px system-ui,
			sans-serif;
		border: 1px solid currentColor;
		border-radius: 3px;
		padding: 0 3px;
	}
	.ribbon {
		position: fixed;
		left: 0;
		top: 90px;
		z-index: 4;
		padding: 10px 14px 10px 12px;
		border-radius: 0 8px 8px 0;
		background: #7a2a22;
		color: #f4e8d4;
		font:
			24px 'Caveat',
			cursive;
		box-shadow: 0 4px 14px rgba(0, 0, 0, 0.4);
	}
	.ribbon small {
		font-size: 18px;
		opacity: 0.8;
		margin-left: 4px;
	}
	.ribbon.hunch {
		animation: tug 1.4s ease-in-out infinite;
	}
	@keyframes tug {
		50% {
			transform: translateX(6px);
		}
	}
	/* a narrow window: a sheet along the bottom */
	@media (max-width: 900px) {
		.dock {
			left: 0;
			right: 0;
			top: auto;
			bottom: 0;
			width: auto;
			max-height: 42vh;
			border-radius: 10px 10px 0 0;
		}
		.ribbon {
			top: auto;
			bottom: 0;
			left: 50%;
			transform: translateX(-50%);
			border-radius: 8px 8px 0 0;
		}
	}
</style>
