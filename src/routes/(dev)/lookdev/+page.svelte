<!-- @component Lookdev. SPIKE-002 (throwaway): a tilt-shift dollhouse vibe check with a Tweakpane panel for the look knobs. -->
<script lang="ts">
	import { Canvas } from '@threlte/core';
	import { NoToneMapping, PCFSoftShadowMap } from 'three';
	import { Pane } from 'tweakpane';
	import Scene from './Scene.svelte';
	import { vibe } from './vibe.svelte.ts';

	let panel: HTMLDivElement;

	$effect(() => {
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
		const fill = pane.addFolder({ title: 'Fill and lamps' });
		fill.addBinding(vibe.fill, 'intensity', { min: 0, max: 3, step: 0.05 });
		fill.addBinding(vibe.fill, 'sky');
		fill.addBinding(vibe.fill, 'ground');
		fill.addBinding(vibe.lamp, 'intensity', { label: 'lamps', min: 0, max: 10, step: 0.1 });
		const ao = pane.addFolder({ title: 'Ambient occlusion', expanded: false });
		ao.addBinding(vibe.ao, 'enabled');
		ao.addBinding(vibe.ao, 'intensity', { min: 0, max: 6, step: 0.1 });
		ao.addBinding(vibe.ao, 'radius', { min: 0.01, max: 0.3, step: 0.005 });
		const grade = pane.addFolder({ title: 'Grade', expanded: false });
		grade.addBinding(vibe.grade, 'saturation', { min: -1, max: 1, step: 0.01 });
		grade.addBinding(vibe.grade, 'contrast', { min: -0.5, max: 0.5, step: 0.01 });
		grade.addBinding(vibe.grade, 'brightness', { min: -0.5, max: 0.5, step: 0.01 });
		grade.addBinding(vibe.grade, 'vignette', { min: 0, max: 1, step: 0.01 });
		grade.addBinding(vibe.grade, 'grain', { min: 0, max: 0.3, step: 0.005 });
		pane.addBinding(vibe.view, 'zoom', { min: 0.5, max: 3, step: 0.05 });
		pane.addButton({ title: 'Copy settings as JSON' }).on('click', () => {
			void navigator.clipboard.writeText(JSON.stringify(vibe, null, 2));
		});
		return () => pane.dispose();
	});
</script>

<svelte:head><title>Lookdev · Dollhouse Doku</title></svelte:head>

<div class="stage">
	<Canvas shadows={PCFSoftShadowMap} toneMapping={NoToneMapping}>
		<Scene />
	</Canvas>
</div>
<div class="panel" bind:this={panel}></div>

<style>
	.stage {
		position: fixed;
		inset: 0;
	}
	.panel {
		position: fixed;
		top: 8px;
		right: 8px;
		width: 280px;
	}
</style>
