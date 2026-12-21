<!-- @component Lookdev. SPIKE-002 (throwaway): a tilt-shift dollhouse vibe check with a Tweakpane panel for the look knobs. -->
<script lang="ts">
	import { Canvas } from '@threlte/core';
	import '@fontsource/fredoka/600.css';
	import { onMount } from 'svelte';
	import { NoToneMapping, PCFShadowMap } from 'three';
	import { Pane } from 'tweakpane';
	import { cursor } from './cursor.ts';
	import { frame } from './frame.ts';
	import HandCursor from './HandCursor.svelte';
	import Scene from './Scene.svelte';
	import { SUSPECTS } from './dolls.ts';
	import { applyMood, cameraActions, cast, view, vibe, type CameraAction } from './vibe.svelte.ts';

	const byId = new Map(SUSPECTS.map((s) => [s.id, s]));
	const hovered = $derived(cast.hover ? byId.get(cast.hover.id) : undefined);
	/** The shelf: three planks of two suspects each, like a bookcase. */
	const shelves = [0, 2, 4].map((i) => SUSPECTS.slice(i, i + 2));
	const where = (id: string): string => {
		const at = cast.placed[id];
		return at ? `on ${'ABCDE'[at[0]]}${at[1] + 1}` : '';
	};
	/** Picks a suspect off the shelf (click again to put it back). */
	const pick = (id: string): void => {
		cast.carrying = cast.carrying === id ? null : id;
		cast.placed[id] = null;
	};

	const buttons: [CameraAction, string, string][] = [
		['top', 'Top', '1'],
		['iso', 'Iso', '2'],
		['side', 'Side', '3'],
		['left', '⟲', 'Q'],
		['right', '⟳', 'E'],
		['zoomIn', '+', '+'],
		['zoomOut', '−', '−'],
		['reset', 'Reset', 'R'],
		['bench', 'Benchmark', 'B']
	];

	let panel: HTMLDivElement;

	// Frames per second over the last second; rendering is on demand, so a still view shows "idle".
	let now = $state(performance.now());
	$effect(() => {
		const id = setInterval(() => (now = performance.now()), 250);
		return () => clearInterval(id);
	});
	// (frame.frames is a plain array written every frame; reading it on the 250 ms tick keeps Svelte quiet)
	const fps = $derived.by(() => {
		const count = (list: number[]): number => list.filter((t) => now - t < 1000).length;
		const lastFrame = frame.frames.at(-1) ?? 0;
		return now - lastFrame > 600
			? 'idle (renders on demand)'
			: `${count(frame.frames)} fps · house ${count(frame.fulls)}/s`;
	});

	// Build the panel once: inside an $effect it would track every knob it reads and rebuild on each change.
	onMount(() => {
		Object.assign(window, { __vibe: vibe, __cast: cast }); // dev: lets the console and benchmarks change knobs
		const pane = new Pane({ container: panel, title: 'Vibe (SPIKE-002)' });
		const mood = pane.addFolder({ title: 'Mood' });
		mood
			.addBinding(vibe, 'mood', {
				options: { 'cozy (warm day)': 'cozy', 'gaslight (Victorian evening)': 'gaslight' }
			})
			.on('change', (ev) => {
				applyMood(ev.value);
				pane.refresh();
			});
		mood.addBinding(vibe.focus, 'intensity', {
			label: 'room focus light',
			min: 0,
			max: 8,
			step: 0.1
		});
		mood.addBinding(vibe.focus, 'color', { label: 'focus color' });
		mood.addBinding(vibe, 'background');
		const tilt = pane.addFolder({ title: 'Tilt-shift', expanded: false });
		tilt.addBinding(vibe.tilt, 'offset', { min: -0.5, max: 0.5, step: 0.01 });
		tilt.addBinding(vibe.tilt, 'rotation', { min: -0.5, max: 0.5, step: 0.01 });
		tilt.addBinding(vibe.tilt, 'focusArea', { min: 0, max: 1, step: 0.01 });
		tilt.addBinding(vibe.tilt, 'feather', { min: 0, max: 1, step: 0.01 });
		tilt.addBinding(vibe.tilt, 'kernel', {
			options: { small: 1, medium: 2, large: 3, 'very large': 4, huge: 5 }
		});
		const key = pane.addFolder({ title: 'Key light' });
		key.addBinding(vibe.key, 'intensity', { min: 0, max: 8, step: 0.1 });
		key.addBinding(vibe.key, 'azimuth', { min: -180, max: 180, step: 1 });
		key.addBinding(vibe.key, 'elevation', { min: 10, max: 85, step: 1 });
		key.addBinding(vibe.key, 'color');
		key.addBinding(vibe.key, 'softness', { min: 0, max: 10, step: 0.5 });
		const fill = pane.addFolder({ title: 'Fill and lamps' });
		fill.addBinding(vibe.fill, 'intensity', { min: 0, max: 3, step: 0.05 });
		fill.addBinding(vibe.fill, 'sky');
		fill.addBinding(vibe.fill, 'ground');
		fill.addBinding(vibe.env, 'intensity', { label: 'environment', min: 0, max: 2, step: 0.05 });
		fill.addBinding(vibe.lamp, 'intensity', { label: 'lamps', min: 0, max: 10, step: 0.1 });
		fill.addBinding(vibe.lamp, 'color', { label: 'lamp color' });
		const board = pane.addFolder({ title: 'Board' });
		board.addBinding(vibe.board, 'cutaway', {
			options: { 'x-ray': 'xray', fold: 'fold', lower: 'lower', fade: 'fade', off: 'off' }
		});
		board.addBinding(vibe.board, 'xrayAngle', { label: 'x-ray angle°', min: 0, max: 90, step: 1 });
		board.addBinding(vibe.board, 'xrayMin', { label: 'x-ray min', min: 0, max: 1, step: 0.01 });
		board.addBinding(vibe.board, 'xrayRadius', {
			label: 'x-ray hole',
			min: 0,
			max: 0.4,
			step: 0.01
		});
		board.addBinding(vibe.board, 'fold', { label: 'fold angle', min: 0.3, max: 1.57, step: 0.01 });
		board.addBinding(vibe.board, 'grid', { label: 'grid (faint)', min: 0, max: 1, step: 0.01 });
		board.addBinding(vibe.board, 'gridFocus', {
			label: 'grid at cursor',
			min: 0,
			max: 1,
			step: 0.01
		});
		board.addBinding(vibe.board, 'gridRadius', {
			label: 'cursor radius',
			min: 0.5,
			max: 4,
			step: 0.05
		});
		board.addBinding(vibe.board, 'labelStyle', {
			label: 'label style',
			options: {
				'world (painted, brass)': 'world',
				'screen (HTML)': 'screen',
				'badges (round 2)': 'badges'
			}
		});
		board.addBinding(vibe.board, 'labels');
		board.addBinding(vibe.board, 'tags', { label: 'room tags' });
		board.addBinding(vibe.board, 'tagHeight', {
			label: 'tag height',
			min: 0.05,
			max: 1.6,
			step: 0.01
		});
		const ao = pane.addFolder({ title: 'Ambient occlusion and bloom', expanded: false });
		ao.addBinding(vibe.ao, 'mode', { options: { N8AO: 'n8ao', SSAO: 'ssao', off: 'off' } });
		ao.addBinding(vibe.ao, 'intensity', { min: 0, max: 8, step: 0.1 });
		ao.addBinding(vibe.ao, 'radius', { min: 0.02, max: 1.5, step: 0.01 });
		ao.addBinding(vibe.ao, 'halfRes', { label: 'AO half res' });
		ao.addBinding(vibe.ao, 'still', { label: 'AO only when still' });
		ao.addBinding(vibe.ao, 'quality', {
			label: 'AO quality',
			options: {
				Performance: 'Performance',
				Low: 'Low',
				Medium: 'Medium',
				High: 'High',
				Ultra: 'Ultra'
			}
		});
		ao.addBinding(vibe, 'msaa', { label: 'MSAA', options: { off: 0, '2×': 2, '4×': 4 } });
		ao.addBinding(vibe, 'smaa', { label: 'SMAA' });
		ao.addBinding(vibe.bloom, 'intensity', { label: 'bloom', min: 0, max: 3, step: 0.05 });
		ao.addBinding(vibe.bloom, 'threshold', {
			label: 'bloom threshold',
			min: 0,
			max: 1.5,
			step: 0.01
		});
		const grade = pane.addFolder({ title: 'Grade', expanded: false });
		grade.addBinding(vibe.grade, 'saturation', { min: -1, max: 1, step: 0.01 });
		grade.addBinding(vibe.grade, 'contrast', { min: -0.5, max: 0.5, step: 0.01 });
		grade.addBinding(vibe.grade, 'brightness', { min: -0.5, max: 0.5, step: 0.01 });
		grade.addBinding(vibe.grade, 'vignette', { min: 0, max: 1, step: 0.01 });
		grade.addBinding(vibe.grade, 'grain', { min: 0, max: 0.3, step: 0.005 });
		pane.addButton({ title: 'Copy settings as JSON' }).on('click', () => {
			void navigator.clipboard.writeText(JSON.stringify(vibe, null, 2));
		});
		return () => pane.dispose();
	});
</script>

<svelte:head>
	<title>Lookdev · Dollhouse Doku</title>
	<!-- dark from the first paint, so no white flash while the scene loads -->
	<style>
		html,
		body {
			background: #0b0705;
		}
	</style>
</svelte:head>

<div class="stage">
	<Canvas shadows={PCFShadowMap} toneMapping={NoToneMapping}>
		<Scene />
	</Canvas>
</div>
<div class="hud" aria-hidden="true">
	{#each view.screen as l (l.key)}
		<span
			class={l.room ? 'tag' : 'coord'}
			style="transform: translate({l.x}px, {l.y}px) translate(-50%, -50%); opacity: {l.opacity}"
		>
			{l.text}
		</span>
	{/each}
</div>
<div class="panel" bind:this={panel}></div>
<HandCursor />
{#if !view.ready}
	<div class="loading"><span>Opening the dollhouse…</span></div>
{/if}

<aside class="shelf" aria-label="Suspects">
	<div class="crest">Suspects</div>
	{#each shelves as row, r (r)}
		<div class="plank">
			{#each row as s (s.id)}
				<button
					type="button"
					class={['slot', { away: !!cast.placed[s.id], carrying: cast.carrying === s.id }]}
					style="--tint: {s.color}"
					title={cast.placed[s.id]
						? `${s.name} is ${where(s.id)}: click to take back`
						: `Pick up ${s.name}`}
					onclick={() => pick(s.id)}
					onpointerenter={() => {
						cursor.ready = true;
						cursor.dirty = true;
					}}
					onpointerleave={() => {
						cursor.ready = false;
						cursor.dirty = true;
					}}
				>
					{#if cast.thumbs[s.id]}<img src={cast.thumbs[s.id]} alt={s.name} />{/if}
					<span class="brass">
						<b>{s.name}</b><i>{cast.placed[s.id] ? where(s.id) : s.role}</i>
					</span>
				</button>
			{/each}
		</div>
	{/each}
	<p class="help">
		Click a suspect, then a tile. Click a doll on the board to pick it up; right-click or Esc puts
		it back.
	</p>
</aside>

{#if cast.hover && hovered}
	<div
		class="tooltip"
		style="left: {cast.hover.x}px; top: {cast.hover.y}px; --tint: {hovered.color}"
	>
		<b>{hovered.name}</b>
		<i>{hovered.role}</i>
		<small>{where(hovered.id)} · click to pick up</small>
	</div>
{/if}
<div class="toolbar">
	{#each buttons as [action, label, key] (action)}
		<button type="button" title="{label} ({key})" onclick={() => cameraActions[action]?.()}>
			{label} <kbd>{key}</kbd>
		</button>
	{/each}
	<span class="hint">drag: orbit · right-drag: pan · wheel: zoom</span>
	<span class="cell">{view.hover}</span>
	<span class="fps">{view.bench?.running ? 'benchmarking…' : fps}</span>
	{#if view.bench && !view.bench.running}
		<span class="bench" title={`${view.bench.gpu}\n${view.bench.settings}`}>
			bench: {view.bench.avg} fps avg · {view.bench.low1} fps worst 1% · {view.bench.size}
		</span>
	{/if}
</div>

<style>
	.stage {
		position: fixed;
		inset: 0;
	}
	/* the hand cursor replaces the mouse pointer over the board and the shelf */
	.stage :global(canvas),
	.shelf,
	.shelf :global(*) {
		cursor: none !important;
	}
	.toolbar {
		position: fixed;
		left: 8px;
		bottom: 8px;
		display: flex;
		gap: 4px;
		align-items: center;
		font:
			12px system-ui,
			sans-serif;
	}
	.toolbar button {
		background: #2b2f36;
		color: #e6e6e6;
		border: 1px solid #444a55;
		border-radius: 4px;
		padding: 4px 8px;
		cursor: pointer;
	}
	.toolbar button:hover {
		background: #3a404a;
	}
	.toolbar kbd {
		opacity: 0.55;
		font-size: 10px;
	}
	.hint {
		color: #cdb9a0;
		opacity: 0.7;
		margin-left: 6px;
	}
	.fps {
		color: #cdb9a0;
		margin-left: 10px;
		font-variant-numeric: tabular-nums;
	}
	.bench {
		color: #fff2c8;
		margin-left: 10px;
	}
	.cell {
		color: #fff2c8;
		font-weight: 600;
		margin-left: 10px;
		text-transform: uppercase;
	}
	.hud {
		position: fixed;
		inset: 0;
		pointer-events: none;
		font-family: 'Fredoka', system-ui, sans-serif;
		font-weight: 600;
	}
	.hud span {
		position: absolute;
		left: 0;
		top: 0;
		white-space: nowrap;
		color: #3a2418;
		background: linear-gradient(#fffaf0, #f3e4c8);
		box-shadow:
			0 1px 0 #fff inset,
			0 2px 6px rgba(30, 15, 5, 0.35);
		border: 1.5px solid rgba(90, 54, 32, 0.55);
	}
	.coord {
		width: 26px;
		height: 26px;
		line-height: 25px;
		text-align: center;
		border-radius: 50%;
		font-size: 15px;
	}
	.tag {
		padding: 2px 10px 3px;
		border-radius: 999px;
		font-size: 12px;
		letter-spacing: 0.12em;
	}
	.loading {
		position: fixed;
		inset: 0;
		z-index: 40;
		display: grid;
		place-items: center;
		background: radial-gradient(#2a1a10, #0b0705);
		color: #e8d3a8;
		font:
			600 18px 'Fredoka',
			system-ui,
			sans-serif;
		letter-spacing: 0.12em;
	}
	.loading span {
		animation: breathe 1.4s ease-in-out infinite alternate;
	}
	@keyframes breathe {
		from {
			opacity: 0.4;
		}
		to {
			opacity: 1;
		}
	}
	.panel {
		opacity: 0.35;
		transition: opacity 0.2s;
		position: fixed;
		top: 8px;
		left: 8px;
		width: 280px;
		max-height: calc(100vh - 56px);
		overflow-y: auto;
	}
	.panel:hover,
	.panel:focus-within {
		opacity: 1;
	}
	.shelf {
		position: fixed;
		top: 8px;
		right: 8px;
		width: 252px;
		padding: 10px 10px 8px;
		border-radius: 10px;
		background:
			repeating-linear-gradient(90deg, rgba(0, 0, 0, 0.05) 0 3px, transparent 3px 11px),
			linear-gradient(#4a2a18, #2e1a0f);
		box-shadow:
			0 10px 30px rgba(0, 0, 0, 0.45),
			inset 0 0 0 3px #5e3a22,
			inset 0 0 0 5px #24140b;
		font-family: 'Fredoka', system-ui, sans-serif;
	}
	.crest {
		margin: 0 auto 6px;
		width: 60%;
		text-align: center;
		color: #3a2412;
		font-weight: 600;
		letter-spacing: 0.18em;
		text-transform: uppercase;
		font-size: 12px;
		padding: 3px 0;
		border-radius: 4px;
		background: linear-gradient(#f6dc9c, #c9973f 55%, #e8c374);
		box-shadow: 0 1px 2px rgba(0, 0, 0, 0.6);
	}
	.plank {
		display: flex;
		justify-content: space-around;
		align-items: flex-end;
		height: 168px;
		margin-bottom: 8px;
		border-bottom: 12px solid #7a4a2a;
		box-shadow:
			0 6px 0 #4a2a16,
			0 12px 14px rgba(0, 0, 0, 0.45),
			inset 0 -30px 40px rgba(0, 0, 0, 0.35);
		background: linear-gradient(#24140b, #3a2213);
		border-radius: 4px 4px 0 0;
	}
	.slot {
		position: relative;
		width: 112px;
		height: 168px;
		padding: 0;
		border: 0;
		background: none;
		cursor: grab;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: flex-end;
	}
	.slot img {
		width: 112px;
		height: 146px;
		object-fit: contain;
		margin-bottom: -10px;
		filter: drop-shadow(0 4px 3px rgba(0, 0, 0, 0.5));
		transition: transform 0.15s;
	}
	.slot:hover img {
		transform: translateY(-6px) scale(1.04);
	}
	.slot.away img {
		opacity: 0.18;
		filter: grayscale(1) brightness(0.6);
	}
	.slot.carrying img {
		transform: translateY(-14px) scale(1.08);
		filter: drop-shadow(0 0 8px var(--tint));
	}
	.brass {
		position: relative;
		top: 18px;
		display: flex;
		flex-direction: column;
		width: 104px;
		padding: 2px 4px 3px;
		border-radius: 3px;
		background: linear-gradient(#f7e0a6, #c89a44 55%, #ecc87e);
		box-shadow:
			0 1px 2px rgba(0, 0, 0, 0.7),
			inset 0 0 0 1px rgba(90, 60, 20, 0.6),
			inset 3px 0 0 var(--tint);
		color: #3a2412;
		line-height: 1.1;
	}
	.brass b {
		font-size: 11px;
		font-weight: 600;
	}
	.brass i {
		font-size: 9.5px;
		font-style: normal;
		opacity: 0.75;
	}
	.help {
		margin: 20px 2px 0;
		color: #cdb9a0;
		font-size: 11px;
		line-height: 1.35;
	}
	.tooltip {
		position: fixed;
		transform: translate(-50%, calc(-100% - 10px));
		pointer-events: none;
		display: flex;
		flex-direction: column;
		padding: 6px 12px 7px;
		border-radius: 10px;
		background: linear-gradient(#fffaf0, #f3e4c8);
		border: 2px solid var(--tint);
		box-shadow: 0 6px 16px rgba(30, 15, 5, 0.4);
		font-family: 'Fredoka', system-ui, sans-serif;
		color: #3a2418;
		white-space: nowrap;
		text-align: center;
	}
	.tooltip::after {
		content: '';
		position: absolute;
		left: 50%;
		bottom: -8px;
		margin-left: -7px;
		border: 7px solid transparent;
		border-top-color: var(--tint);
		border-bottom: 0;
	}
	.tooltip b {
		font-size: 15px;
		font-weight: 600;
	}
	.tooltip i {
		font-size: 12px;
		opacity: 0.8;
	}
	.tooltip small {
		font-size: 10px;
		opacity: 0.6;
		margin-top: 2px;
	}
</style>
