<!-- @component SPIKE-003 (throwaway): the walk mode's HTML layer: a centre crosshair, a popover naming what it points at, a help line, and the inspect view (its own canvas, the piece's name, a line about it and its visible state). -->
<script lang="ts">
	import { vibe } from './vibe.svelte.ts';
	import { openInspect } from './walk-inspect.ts';
	import { inspected, walk, walkActions } from './walk-state.svelte.ts';

	let canvas = $state<HTMLCanvasElement>();

	$effect(() => {
		const shown = walk.inspecting;
		const source = inspected.current;
		if (!shown || !canvas || !source) return;
		const view = openInspect(canvas, source.object, {
			glow: shown.glow,
			steam: !!shown.steam,
			night: vibe.mood === 'gaslight'
		});
		// the locked mouse turns it (Walk forwards the movement)
		walkActions.inspectTurn = view.turn;
		walkActions.inspectZoom = view.zoom;
		return () => {
			view.dispose();
			delete walkActions.inspectTurn;
			delete walkActions.inspectZoom;
		};
	});
</script>

{#if walk.on}
	<div class="walk" aria-live="polite">
		{#if !walk.inspecting}
			<div class={['cross', { on: !!walk.pointed || !!walk.aim?.ok }]}></div>
			{#if walk.holding}
				<!-- SPIKE-005: holding a doll: where it would go -->
				<div class={['pop', { off: !walk.aim?.ok }]}>
					{#if walk.aim}
						<b>{walk.aim.text}</b>
					{:else}
						<span>Point at the floor to put {walk.holding.name} down</span>
					{/if}
					<small>{walk.aim?.ok ? 'click or E · ' : ''}Q: back to the shelf</small>
				</div>
			{:else if walk.pointed}
				<div class="pop">
					<b>{walk.pointed.name}</b>
					<span>{walk.pointed.kind}</span>
					<small>{walk.pointed.doll ? 'E or click: pick up' : 'E or click: inspect'}</small>
				</div>
			{/if}
			{#if !walk.locked && walk.lookHint}
				<div class="prompt">Move the mouse to look <small>(click: keep it)</small></div>
			{/if}
			<div class="help">
				WASD walk · Shift sprint · E inspect · F or Esc: back · G collision: {walk.collide} · T blur:
				{walk.blur} · U above: {walk.sky} · [ ] eye
				{walk.eye.toFixed(2)} · Y doll eye {walk.dollEye} · O ambient occlusion: {walk.ao} · X hold:
				{walk.holdScale}
				{#if walk.bench}<br />{walk.bench}{/if}
			</div>
		{:else}
			<div class="inspect">
				<canvas bind:this={canvas}></canvas>
				<div class="card">
					<b>{walk.inspecting.name}</b>
					<span class="kind">{walk.inspecting.kind}</span>
					<p>{walk.inspecting.line}</p>
					{#if walk.inspecting.state}
						<p class="state">{walk.inspecting.state}</p>
					{/if}
					<small>
						{walk.locked
							? 'move the mouse to turn · wheel to look closer · click, E or Esc: back'
							: 'drag to turn · wheel to look closer · E or Esc: back'}
					</small>
					<button type="button" onclick={() => walkActions.closeInspect?.()}>Back</button>
				</div>
			</div>
		{/if}
	</div>
{/if}

<style>
	.walk {
		position: fixed;
		inset: 0;
		pointer-events: none;
		font-family: Georgia, 'Times New Roman', serif;
		color: #f4e8d4;
		z-index: 5;
	}
	.cross {
		position: absolute;
		left: 50%;
		top: 50%;
		width: 6px;
		height: 6px;
		margin: -3px 0 0 -3px;
		border-radius: 50%;
		background: rgba(255, 244, 224, 0.75);
		box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.5);
		transition: transform 0.12s;
	}
	.cross.on {
		transform: scale(1.8);
		background: #ffd27a;
	}
	.pop {
		position: absolute;
		left: 50%;
		top: calc(50% + 22px);
		transform: translateX(-50%);
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 2px;
		padding: 6px 12px 7px;
		border-radius: 6px;
		background: rgba(20, 12, 8, 0.72);
		border: 1px solid rgba(255, 220, 160, 0.25);
		white-space: nowrap;
	}
	.pop b {
		font-size: 15px;
	}
	.pop.off b {
		opacity: 0.6;
		font-weight: normal;
	}
	.pop span {
		font-size: 12px;
		font-style: italic;
		opacity: 0.8;
	}
	.pop small {
		font:
			10px system-ui,
			sans-serif;
		opacity: 0.55;
	}
	.prompt {
		position: absolute;
		left: 50%;
		top: calc(50% - 64px);
		transform: translateX(-50%);
		padding: 8px 18px;
		border-radius: 6px;
		background: rgba(20, 12, 8, 0.72);
		border: 1px solid rgba(255, 220, 160, 0.3);
		font-size: 18px;
	}
	.prompt small {
		font-size: 12px;
		opacity: 0.6;
	}
	.help {
		position: absolute;
		left: 50%;
		bottom: 14px;
		transform: translateX(-50%);
		font:
			12px system-ui,
			sans-serif;
		text-align: center;
		padding: 5px 10px;
		border-radius: 5px;
		background: rgba(0, 0, 0, 0.45);
		opacity: 0.85;
	}
	.inspect {
		position: absolute;
		inset: 0;
		display: grid;
		grid-template-columns: 1fr minmax(260px, 30%);
		align-items: center;
		background: radial-gradient(ellipse at 40% 50%, rgba(40, 30, 24, 0.82), rgba(6, 4, 3, 0.94));
		pointer-events: auto;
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
		letter-spacing: 0.02em;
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
	.card .state {
		color: #ffd27a;
	}
	.card small {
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
</style>
