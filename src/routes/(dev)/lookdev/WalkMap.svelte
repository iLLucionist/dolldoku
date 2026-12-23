<!-- @component SPIKE-007 (throwaway): the first-person minimap. While a doll is held (or always, with M) a small top view of the 5 × 5 board sits at the upper right, north up: the rooms with their names, the furniture footprints, the dolls already standing (in their colours, with an initial), you as an arrow with your view cone, and the cell the crosshair aims at, with its column letter and row number lit on the rim. It answers "which cell am I putting this on?" without leaving the eye view. -->
<script lang="ts">
	import { fade } from 'svelte/transition';
	import { COLS, N } from './board.ts';
	import { houseShape } from './house.ts';
	import { search } from './search-state.svelte.ts';
	import { ROSTER } from './themes.ts';
	import { cast } from './vibe.svelte.ts';
	import { walk, walkMap } from './walk-state.svelte.ts';

	const H = N / 2;
	/** Quiet tints that tell the rooms apart (by order), on the dark map. */
	const TINTS = ['#6d5a3e', '#4f5f6e', '#5d6b4a', '#6e4a4a', '#5a4e6e', '#4a6b66'];

	const shown = $derived(
		walk.on && !walk.inspecting && !search.inspecting && (!!walk.holding || walk.map)
	);
	const holder = $derived(walk.holding ? ROSTER.find((s) => s.id === walk.holding!.id) : null);
	const standing = $derived(
		ROSTER.flatMap((s) => {
			const at = cast.placed[s.id];
			return at ? [{ s, at, initial: s.name.split(' ').slice(-1)[0][0] }] : [];
		})
	);
	const angle = $derived((Math.atan2(walk.me.dx, -walk.me.dz) * 180) / Math.PI);
	const aim = $derived(walk.holding ? walk.aimCell : null);
	const ok = $derived(!!walk.aim?.ok);
</script>

{#if shown}
	<div class="map" transition:fade={{ duration: 180 }} aria-label="Map of the board">
		<svg viewBox="-3 -3 5.75 5.75" role="img">
			<!-- the rooms -->
			{#each houseShape.rooms as r, i (i)}
				<rect
					x={Math.max(-H, r.x[0])}
					y={Math.max(-H, r.z[0])}
					width={Math.min(H, r.x[1]) - Math.max(-H, r.x[0])}
					height={Math.min(H, r.z[1]) - Math.max(-H, r.z[0])}
					fill={TINTS[i % TINTS.length]}
					class="room"
				/>
			{/each}
			<!-- furniture footprints -->
			{#each walkMap.rects as f, i (i)}
				<rect x={f.x0} y={f.z0} width={f.x1 - f.x0} height={f.z1 - f.z0} class="furn" />
			{/each}
			<!-- the grid -->
			{#each Array.from({ length: N + 1 }, (_, k) => k) as i (i)}
				<line x1={-H + i} y1={-H} x2={-H + i} y2={H} class="grid" />
				<line x1={-H} y1={-H + i} x2={H} y2={-H + i} class="grid" />
			{/each}
			{#each houseShape.rooms as r, i (i)}
				<text
					x={(Math.max(-H, r.x[0]) + Math.min(H, r.x[1])) / 2}
					y={Math.min(H, r.z[1]) - 0.12}
					class="roomname"
				>
					{r.name.toLowerCase()}
				</text>
			{/each}
			<!-- the aimed cell, its row and column -->
			{#if aim}
				<rect
					x={aim[0] - H}
					y={-H}
					width="1"
					height={N}
					class="lane"
					style="fill: {ok ? holder?.color : '#8a8078'}"
				/>
				<rect
					x={-H}
					y={aim[1] - H}
					width={N}
					height="1"
					class="lane"
					style="fill: {ok ? holder?.color : '#8a8078'}"
				/>
				<rect
					x={aim[0] - H + 0.06}
					y={aim[1] - H + 0.06}
					width="0.88"
					height="0.88"
					rx="0.08"
					class={['aim', { ok }]}
					style="stroke: {ok ? holder?.color : '#a8a098'}"
				/>
			{/if}
			<!-- the rim letters -->
			{#each COLS.split('') as c, i (c)}
				<text x={-H + i + 0.5} y={-H - 0.16} class={['rim', { lit: aim?.[0] === i }]}>{c}</text>
			{/each}
			{#each Array.from({ length: N }, (_, k) => k) as i (i)}
				<text x={-H - 0.22} y={-H + i + 0.66} class={['rim', { lit: aim?.[1] === i }]}>
					{i + 1}
				</text>
			{/each}
			<!-- the dolls standing on the board -->
			{#each standing as { s, at, initial } (s.id)}
				<circle cx={at[0] - H + 0.5} cy={at[1] - H + 0.5} r="0.3" fill={s.color} class="doll" />
				<text x={at[0] - H + 0.5} y={at[1] - H + 0.61} class="initial">{initial}</text>
			{/each}
			<!-- you -->
			<g transform="translate({walk.me.x} {walk.me.z}) rotate({angle})">
				<path d="M0 0 L-0.75 -1.25 A1.45 1.45 0 0 1 0.75 -1.25 Z" class="cone" />
				<path d="M0 -0.3 L0.2 0.18 L0 0.08 L-0.2 0.18 Z" class="me" />
			</g>
		</svg>
		{#if walk.holding}
			<p>
				{#if walk.aimCell}
					{walk.holding.name} → <b>{COLS[walk.aimCell[0]]}{walk.aimCell[1] + 1}</b>
				{:else}
					{walk.holding.name}: aim at the floor
				{/if}
			</p>
		{/if}
		<small>M: {walk.map ? 'hide the map' : 'keep the map'}</small>
	</div>
{/if}

<style>
	.map {
		position: fixed;
		top: 64px;
		right: 14px;
		z-index: 6;
		width: clamp(170px, 17vw, 230px);
		padding: 8px 8px 6px;
		border-radius: 8px;
		background: rgba(18, 12, 8, 0.66);
		border: 1px solid rgba(255, 220, 160, 0.22);
		box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
		color: #f4e8d4;
		font-family: Georgia, 'Times New Roman', serif;
		pointer-events: none;
	}
	svg {
		display: block;
		width: 100%;
	}
	.room {
		opacity: 0.55;
	}
	.furn {
		fill: rgba(0, 0, 0, 0.32);
	}
	.grid {
		stroke: rgba(255, 240, 220, 0.18);
		stroke-width: 0.025;
	}
	.roomname {
		font-size: 0.26px;
		text-anchor: middle;
		fill: rgba(255, 240, 220, 0.55);
		letter-spacing: 0.02px;
	}
	.lane {
		opacity: 0.14;
	}
	.aim {
		fill: none;
		stroke-width: 0.08;
		stroke-dasharray: 0.16 0.1;
	}
	.aim.ok {
		stroke-dasharray: none;
		stroke-width: 0.1;
	}
	.rim {
		font-size: 0.36px;
		text-anchor: middle;
		fill: rgba(255, 240, 220, 0.5);
	}
	.rim.lit {
		fill: #ffd27a;
		font-weight: bold;
		font-size: 0.44px;
	}
	.doll {
		stroke: rgba(0, 0, 0, 0.55);
		stroke-width: 0.05;
	}
	.initial {
		font:
			bold 0.3px system-ui,
			sans-serif;
		text-anchor: middle;
		fill: #fff;
	}
	.cone {
		fill: rgba(255, 230, 170, 0.16);
	}
	.me {
		fill: #ffe7b0;
		stroke: rgba(0, 0, 0, 0.6);
		stroke-width: 0.04;
	}
	p {
		margin: 4px 0 0;
		font-size: 13px;
		text-align: center;
	}
	p b {
		color: #ffd27a;
		font-size: 15px;
	}
	small {
		display: block;
		text-align: center;
		font:
			10px system-ui,
			sans-serif;
		opacity: 0.5;
	}
</style>
