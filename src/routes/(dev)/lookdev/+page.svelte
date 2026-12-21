<!-- @component Lookdev. SPIKE-002 (throwaway): a tilt-shift dollhouse vibe check with a Tweakpane panel for the look knobs. -->
<script lang="ts">
	import { Canvas } from '@threlte/core';
	import '@fontsource/fredoka/600.css';
	import { onMount } from 'svelte';
	import { NoToneMapping, PCFShadowMap } from 'three';
	import { Pane } from 'tweakpane';
	import Scene from './Scene.svelte';
	import { cameraActions, view, vibe, type CameraAction } from './vibe.svelte.ts';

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
	const fps = $derived.by(() => {
		const recent = view.frames.filter((t) => now - t < 1000);
		const lastFrame = view.frames.at(-1) ?? 0;
		return now - lastFrame > 600 ? 'idle (renders on demand)' : `${recent.length} fps`;
	});

	// Build the panel once: inside an $effect it would track every knob it reads and rebuild on each change.
	onMount(() => {
		Object.assign(window, { __vibe: vibe }); // dev: lets the console and benchmarks change knobs
		const pane = new Pane({ container: panel, title: 'Vibe (SPIKE-002)' });
		const tilt = pane.addFolder({ title: 'Tilt-shift' });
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
			options: { fold: 'fold', lower: 'lower', fade: 'fade', off: 'off' }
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

<svelte:head><title>Lookdev · Dollhouse Doku</title></svelte:head>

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
	.panel {
		position: fixed;
		top: 8px;
		right: 8px;
		width: 280px;
	}
</style>
