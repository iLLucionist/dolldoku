<!-- @component SPIKE-007 (throwaway): the room you stand in, named in first person. Stepping into a new room (and staying a moment, so a doorway doesn't flicker it) shows its name as a title card high in the view, in the theme's own lettering (`THEME.roomTitle`), entering the theme's way (fade, rise, stamp, unfurl or flicker); after a couple of seconds the card goes and the name settles into a quiet label at the lower left. `?entrance=` tries another entrance. -->
<script lang="ts">
	import { fade } from 'svelte/transition';
	import { houseShape, roomAt } from './house.ts';
	import { search } from './search-state.svelte.ts';
	import { THEME, type RoomTitle } from './themes.ts';
	import { walk } from './walk-state.svelte.ts';

	/** Without a theme's own: engraved capitals in cream, rising into view. */
	const DEFAULT: RoomTitle = {
		font: "'Cinzel', Georgia, serif",
		color: '#f3e6c8',
		shadow: '0 2px 12px rgba(0, 0, 0, 0.75)',
		spacing: 0.14,
		upper: true,
		entrance: 'rise'
	};
	const ENTRANCES = ['fade', 'rise', 'stamp', 'unfurl', 'flicker'] as const;
	const asked = new URLSearchParams(location.search).get('entrance');
	const style: RoomTitle = {
		...DEFAULT,
		...THEME.roomTitle,
		...(ENTRANCES.includes(asked as (typeof ENTRANCES)[number])
			? { entrance: asked as RoomTitle['entrance'] }
			: {})
	};
	/** The card's time on screen (ms), and how long a new room must hold before it is named. */
	const HOLD = 2400;
	const SETTLE = 350;

	/** The room's name as the theme letters it: capitals, or each word capitalised. */
	const letter = (name: string): string =>
		style.upper
			? name.toUpperCase()
			: name.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase());

	let room = $state<string | null>(null);
	let card = $state<null | { name: string; at: number }>(null);
	let candidate: string | null = null;
	let settle = 0;

	// a new room is named once the walker has stayed in it a moment
	$effect(() => {
		if (!walk.on) {
			room = null;
			card = null;
			candidate = null;
			clearTimeout(settle);
			return;
		}
		const here = roomAt(houseShape.rooms, walk.me.x, walk.me.z)?.name ?? null;
		if (here === room) {
			candidate = null;
			clearTimeout(settle);
			return;
		}
		if (here === candidate) return;
		candidate = here;
		clearTimeout(settle);
		settle = window.setTimeout(() => {
			room = candidate;
			candidate = null;
			card = room ? { name: room, at: performance.now() } : null;
		}, SETTLE);
	});
	// the card goes after a while; the corner label stays
	$effect(() => {
		const c = card;
		if (!c) return;
		const t = setTimeout(() => card === c && (card = null), HOLD);
		return () => clearTimeout(t);
	});

	const shown = $derived(walk.on && !walk.inspecting && !search.inspecting && !search.journal);
	const vars = $derived(
		`--rt-font:${style.font};--rt-ink:${style.color};--rt-shadow:${style.shadow ?? 'none'};--rt-spacing:${style.spacing ?? 0.1}em`
	);
</script>

{#if shown}
	{#if card}
		{#key card.at}
			<div class={['card', style.entrance]} style={vars} out:fade={{ duration: 500 }}>
				<span class="name">{letter(card.name)}</span>
				{#if style.ornament}<span class="ornament">{style.ornament}</span>{/if}
			</div>
		{/key}
	{:else if room}
		<div class="corner" style={vars} in:fade={{ duration: 600, delay: 250 }}>
			{letter(room)}
		</div>
	{/if}
{/if}

<style>
	.card {
		position: fixed;
		left: 50%;
		top: 17vh;
		transform: translateX(-50%);
		z-index: 6;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 2px;
		pointer-events: none;
		font-family: var(--rt-font);
		color: var(--rt-ink);
		text-shadow: var(--rt-shadow);
		white-space: nowrap;
	}
	.name {
		font-size: clamp(30px, 4.4vw, 60px);
		letter-spacing: var(--rt-spacing);
		line-height: 1.05;
	}
	.ornament {
		font-size: clamp(16px, 1.8vw, 24px);
		opacity: 0.8;
	}
	.corner {
		position: fixed;
		left: 16px;
		bottom: 72px; /* above the help line */
		z-index: 5;
		pointer-events: none;
		font-family: var(--rt-font);
		color: var(--rt-ink);
		text-shadow: var(--rt-shadow);
		letter-spacing: var(--rt-spacing);
		font-size: 17px;
		opacity: 0.78;
	}

	/* the entrances */
	.fade {
		animation: rt-fade 0.9s ease-out both;
	}
	.rise {
		animation: rt-rise 0.75s cubic-bezier(0.2, 0.8, 0.2, 1) both;
	}
	.stamp {
		animation: rt-stamp 0.5s cubic-bezier(0.3, 1.4, 0.5, 1) both;
	}
	.unfurl {
		animation: rt-unfurl 1s cubic-bezier(0.3, 0.7, 0.2, 1) both;
	}
	.unfurl .name {
		animation: rt-spread 1.1s cubic-bezier(0.3, 0.7, 0.2, 1) both;
	}
	.flicker {
		animation: rt-flicker 1s linear both;
	}
	@keyframes rt-fade {
		from {
			opacity: 0;
		}
	}
	@keyframes rt-rise {
		from {
			opacity: 0;
			transform: translate(-50%, 22px);
		}
	}
	@keyframes rt-stamp {
		0% {
			opacity: 0;
			transform: translateX(-50%) scale(1.7) rotate(-4deg);
		}
		60% {
			opacity: 1;
			transform: translateX(-50%) scale(0.95) rotate(1deg);
		}
	}
	@keyframes rt-unfurl {
		from {
			clip-path: inset(0 50% 0 50%);
			opacity: 0.2;
		}
		to {
			clip-path: inset(0 -10% 0 -10%);
		}
	}
	@keyframes rt-spread {
		from {
			letter-spacing: 0.5em;
		}
	}
	@keyframes rt-flicker {
		0% {
			opacity: 0;
		}
		12% {
			opacity: 0.8;
		}
		18% {
			opacity: 0.1;
		}
		30% {
			opacity: 0.9;
		}
		36% {
			opacity: 0.25;
		}
		52% {
			opacity: 1;
		}
		58% {
			opacity: 0.6;
		}
		70%,
		100% {
			opacity: 1;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.card,
		.card .name {
			animation: rt-fade 0.4s ease-out both;
		}
	}
</style>
