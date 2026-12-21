<!-- @component Lookdev. SPIKE-002 (throwaway): a tilt-shift dollhouse vibe check with a Tweakpane panel for the look knobs. -->
<script lang="ts">
	import { Canvas } from '@threlte/core';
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
		['reset', 'Reset', 'R']
	];

	let panel: HTMLDivElement;

	// Build the panel once: inside an $effect it would track every knob it reads and rebuild on each change.
	onMount(() => {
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
		board.addBinding(vibe.board, 'grid', { min: 0, max: 1, step: 0.01 });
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
<div class="panel" bind:this={panel}></div>
<div class="toolbar">
	{#each buttons as [action, label, key] (action)}
		<button type="button" title="{label} ({key})" onclick={() => cameraActions[action]?.()}>
			{label} <kbd>{key}</kbd>
		</button>
	{/each}
	<span class="hint">drag: orbit · right-drag: pan · wheel: zoom</span>
	<span class="cell">{view.hover}</span>
	<span class="hint">{view.ms ? `${view.ms.toFixed(1)} ms/frame (CPU submit)` : ''}</span>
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
	.cell {
		color: #fff2c8;
		font-weight: 600;
		margin-left: 10px;
		text-transform: uppercase;
	}
	.panel {
		position: fixed;
		top: 8px;
		right: 8px;
		width: 280px;
	}
</style>
