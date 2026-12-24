<!-- @component Lookdev. SPIKE-002 (throwaway): a tilt-shift dollhouse vibe check with a Tweakpane panel for the look knobs. -->
<script lang="ts">
	import { Canvas } from '@threlte/core';
	import '@fontsource/cinzel/600.css';
	import '@fontsource/cinzel/700.css';
	import '@fontsource/cormorant-garamond/600.css';
	import { onMount } from 'svelte';
	import { NoToneMapping, PCFShadowMap } from 'three';
	import { Pane } from 'tweakpane';
	import { frame } from './frame.ts';
	import Scene from './Scene.svelte';
	import WalkHud from './WalkHud.svelte';
	import SearchHud from './SearchHud.svelte';
	import SearchReward from './SearchReward.svelte';
	import ClueGallery from './ClueGallery.svelte';
	import { CLUE_MODE } from './clue-case.ts';
	import { walk, walkActions } from './walk-state.svelte.ts';
	import { ALL as THEMES, ROSTER as SUSPECTS, THEME } from './themes.ts';
	import {
		applyMood,
		cameraActions,
		cast,
		view,
		vibe,
		type CameraAction,
		type Mood
	} from './vibe.svelte.ts';
	import { ambientUi, loadSwitches, saveSwitches } from './ambient-ui.svelte.ts';

	/**
	 * Round 4: the page chrome (theme bar, panel, toolbar, tooltip) dressed per theme: background,
	 * ink, accent and type. The 3D ornaments (plates, rim, shelf) are themed in the scene itself.
	 */
	type Skin = { bg: string; bg2: string; ink: string; dim: string; accent: string; font: string };
	const SERIF = "'Cinzel', Georgia, serif";
	const SKINS: Record<string, Skin> = {
		victorian: {
			bg: '#1b120b',
			bg2: '#2a1b10',
			ink: '#eadbbd',
			dim: '#b39a74',
			accent: '#d4a64a',
			font: SERIF
		},
		snow: {
			bg: '#16261e',
			bg2: '#23382c',
			ink: '#f4ede0',
			dim: '#b9c9bc',
			accent: '#e0464e',
			font: SERIF
		},
		garden: {
			bg: '#14202c',
			bg2: '#1f3142',
			ink: '#eef4fa',
			dim: '#a9bfd2',
			accent: '#9fd0f0',
			font: SERIF
		},
		space: {
			bg: '#16120c',
			bg2: '#2a2116',
			ink: '#f0e2c0',
			dim: '#b8a07a',
			accent: '#f0a830',
			font: SERIF
		},
		office: {
			bg: '#1f2326',
			bg2: '#2c3236',
			ink: '#f2f0ec',
			dim: '#aab2b6',
			accent: '#3cc4ad',
			font: 'system-ui, sans-serif'
		},
		retro: {
			bg: '#1d201c',
			bg2: '#2b2f29',
			ink: '#e8e0c8',
			dim: '#a39c86',
			accent: '#58e07a',
			font: 'ui-monospace, "Courier New", monospace'
		},
		// SPIKE-008: the haunted house: soot and bone, a sickly green accent, Cormorant
		haunted: {
			bg: '#141012',
			bg2: '#221a1e',
			ink: '#e8dfca',
			dim: '#a3998a',
			accent: '#8fe8b8',
			font: SERIF
		},
		// SPIKE-009: the courthouse: fumed oak and green leather, gilt accent, the legal serif
		courthouse: {
			bg: '#1a140e',
			bg2: '#1f3a2a',
			ink: '#f0e4c8',
			dim: '#b8a47e',
			accent: '#e0b850',
			font: SERIF
		},
		// SPIKE-011: the Victorian museum: ebony and ivory card, brass
		museum: {
			bg: '#171311',
			bg2: '#262019',
			ink: '#f2ead6',
			dim: '#b8ab92',
			accent: '#c9a04a',
			font: SERIF
		}
	};
	// SPIKE-010: the ryokan: black lacquer, washi ink, a vermilion accent
	SKINS.ryokan = {
		bg: '#17100d',
		bg2: '#2a1c14',
		ink: '#f2e8d6',
		dim: '#b8a48a',
		accent: '#d0412a',
		font: SERIF
	};
	const skin = SKINS[THEME.id] ?? SKINS.victorian;
	const skinVars = `--bg:${skin.bg};--bg2:${skin.bg2};--ink:${skin.ink};--dim:${skin.dim};--accent:${skin.accent};--font:${skin.font}`;

	/** The page's query with some parameters changed (null removes one; flags like `clean` stay bare). */
	const query = (patch: Record<string, string | null>): string =>
		Object.entries({ ...Object.fromEntries(new URLSearchParams(location.search)), ...patch })
			.filter((e): e is [string, string] => e[1] !== null)
			.map(([k, v]) => (v === '' ? k : `${k}=${encodeURIComponent(v)}`))
			.join('&');
	/** Reloads the page with some URL parameters changed (a theme switch rebuilds the whole scene). */
	const go = (patch: Record<string, string | null>): void => {
		location.search = query(patch);
	};
	/** Switches day or night live, and remembers it in the URL for the next reload. */
	const setMood = (m: Mood): void => {
		applyMood(m);
		history.replaceState(null, '', `?${query({ mood: m === 'cozy' ? 'cozy' : null })}`);
	};

	// Round 2: the ✦ Ambient menu. The owner's choice (layer on or off, labels off) is kept per theme.
	{
		const saved = loadSwitches(THEME.id);
		if (saved.on !== undefined) vibe.fx.ambient = saved.on;
		for (const l of saved.off) vibe.fx.kinds[l] = false;
	}
	$effect(() => {
		const off = Object.keys(vibe.fx.kinds).filter((l) => vibe.fx.kinds[l] === false);
		saveSwitches(THEME.id, vibe.fx.ambient, off);
	});
	let menuOpen = $state(false);
	let moreEl = $state<HTMLElement>();
	/** Switches every animation of this theme on (and the layer) or off. */
	const allAmbient = (on: boolean): void => {
		for (const l of ambientUi.labels) vibe.fx.kinds[l] = on;
		if (on) vibe.fx.ambient = true;
	};
	/** A click outside the menu closes it. */
	/**
	 * Round 5 follow-up: hide the dev UI (knob panel, theme bar, toolbar) to judge the game's own
	 * screen. H or the corner button toggles it; `?play` starts hidden; the choice is remembered.
	 */
	let devHidden = $state(false);
	const setDevHidden = (on: boolean): void => {
		devHidden = on;
		localStorage.setItem('lookdev.devHidden', on ? '1' : '0');
	};
	onMount(() => {
		devHidden =
			location.search.includes('play') || localStorage.getItem('lookdev.devHidden') === '1';
	});
	const onDevKey = (ev: KeyboardEvent): void => {
		const t = ev.target as HTMLElement | null;
		if (t?.closest('input, textarea, select, [contenteditable]')) return;
		if (ev.key === 'h' || ev.key === 'H') setDevHidden(!devHidden);
	};

	const closeMenu = (ev: PointerEvent): void => {
		if (menuOpen && moreEl && !moreEl.contains(ev.target as Node)) menuOpen = false;
	};

	const byId = new Map(SUSPECTS.map((s) => [s.id, s]));
	const hovered = $derived(cast.hover ? byId.get(cast.hover.id) : undefined);
	const where = (id: string): string => {
		const at = cast.placed[id];
		return at ? `on ${'ABCDE'[at[0]]}${at[1] + 1}` : 'on the shelf';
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
		// `?clean` starts with the panel folded away (for screenshots)
		const pane = new Pane({
			container: panel,
			title: 'Vibe (SPIKE-002)',
			expanded: !location.search.includes('clean')
		});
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
		fill.addBinding(vibe.lamp, 'reach', { label: 'lamp reach', min: 0.5, max: 2.5, step: 0.05 });
		fill.addBinding(vibe.rim, 'intensity', { label: 'rim', min: 0, max: 3, step: 0.05 });
		fill.addBinding(vibe.rim, 'color', { label: 'rim color' });
		fill.addBinding(vibe.rim, 'azimuth', { label: 'rim azimuth', min: -180, max: 180, step: 1 });
		fill.addBinding(vibe.rim, 'elevation', { label: 'rim elevation', min: 0, max: 90, step: 1 });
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
		board.addBinding(vibe.board, 'cameos', { label: 'cameos (round 3)' });
		board.addBinding(vibe.board, 'tags', { label: 'room tags' });
		board.addBinding(vibe.board, 'tagHeight', {
			label: 'tag height',
			min: 0.05,
			max: 1.6,
			step: 0.01
		});
		const ao = pane.addFolder({ title: 'Ambient occlusion and bloom', expanded: false });
		ao.addBinding(vibe.res, 'budget', { label: 'house Mpx', min: 0.5, max: 8, step: 0.1 });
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
		grade.addBinding(vibe.film, 'lift', { label: 'film lift', min: 0, max: 0.2, step: 0.005 });
		grade.addBinding(vibe.film, 'floor', { label: 'black tint' });
		grade.addBinding(vibe.film, 'split', { label: 'split tone', min: 0, max: 0.6, step: 0.01 });
		grade.addBinding(vibe.film, 'shadows', { label: 'shadow tint' });
		grade.addBinding(vibe.film, 'highlights', { label: 'highlight tint' });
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
<WalkHud />
<SearchHud />
<SearchReward />
{#if CLUE_MODE === 'gallery'}<ClueGallery />{/if}
<svelte:window onpointerdown={closeMenu} onkeydown={onDevKey} />
<div class={['ui', { 'dev-hidden': devHidden }]} style={skinVars}>
	<button
		type="button"
		class="devtoggle"
		title="Hide or show the dev UI (H)"
		onclick={() => setDevHidden(!devHidden)}
	>
		{devHidden ? 'Show dev UI' : 'Hide dev UI'} <kbd>H</kbd>
	</button>
	<nav class="themes" aria-label="Theme">
		{#each THEMES as t (t.id)}
			<button
				type="button"
				class={{ on: t.id === THEME.id }}
				onclick={() => go({ theme: t.id === 'victorian' ? null : t.id })}
			>
				{t.name}
			</button>
		{/each}
		<span class="sep"></span>
		<button type="button" class={{ on: vibe.mood === 'cozy' }} onclick={() => setMood('cozy')}>
			Day
		</button>
		<button
			type="button"
			class={{ on: vibe.mood === 'gaslight' }}
			onclick={() => setMood('gaslight')}
		>
			Night
		</button>
		{#if THEME.effects?.snowfall}
			<span class="sep"></span>
			<button
				type="button"
				class={{ on: vibe.fx.snow }}
				onclick={() => (vibe.fx.snow = !vibe.fx.snow)}
			>
				❄ Snow
			</button>
		{/if}
		{#if THEME.effects?.ambient}
			{#if !THEME.effects?.snowfall}<span class="sep"></span>{/if}
			<button
				type="button"
				class={{ on: vibe.fx.ambient }}
				title="Small animations: fire, steam, lamps, creatures"
				onclick={() => (vibe.fx.ambient = !vibe.fx.ambient)}
			>
				✦ Ambient
			</button>
			<span class="more" bind:this={moreEl}>
				<button
					type="button"
					class={{ on: menuOpen }}
					aria-haspopup="true"
					aria-expanded={menuOpen}
					title="Choose this theme's animations"
					onclick={() => (menuOpen = !menuOpen)}
				>
					▾
				</button>
				{#if menuOpen}
					<div class="menu">
						{#each ambientUi.labels as l (l)}
							<label>
								<input
									type="checkbox"
									checked={vibe.fx.kinds[l] !== false}
									onchange={(e) => (vibe.fx.kinds[l] = e.currentTarget.checked)}
								/>
								{l}
							</label>
						{:else}
							<small>Animations appear once the house is built.</small>
						{/each}
						<div class="row">
							<button type="button" onclick={() => allAmbient(true)}>All on</button>
							<button type="button" onclick={() => allAmbient(false)}>All off</button>
						</div>
					</div>
				{/if}
			</span>
		{/if}
	</nav>
	<div class="panel" bind:this={panel}></div>
	{#if !view.ready}
		<div class="loading"><span>Opening the dollhouse…</span></div>
	{/if}

	{#if cast.hover && hovered}
		<div
			class="tooltip"
			style="left: {cast.hover.x}px; top: {cast.hover.y}px; --tint: {hovered.color}"
		>
			<b>{hovered.name}</b>
			<span class="role">{hovered.role}</span>
			<span class="rule"></span>
			<small>{where(hovered.id)} · click to pick up</small>
		</div>
	{/if}
	<div class="toolbar">
		{#each buttons as [action, label, key] (action)}
			<button type="button" title="{label} ({key})" onclick={() => cameraActions[action]?.()}>
				{label} <kbd>{key}</kbd>
			</button>
		{/each}
		<button
			type="button"
			class={{ on: walk.on }}
			title="First-person walk (F)"
			onclick={() => walkActions.toggle?.()}
		>
			Walk <kbd>F</kbd>
		</button>
		<span class="hint">
			drag: orbit · right-drag: pan · wheel: zoom · click a doll, then a tile · right-click or Esc:
			back to the shelf
		</span>
		<span class="cell">{view.hover}</span>
		<span class="fps">{view.bench?.running ? 'benchmarking…' : fps}</span>
		{#if view.bench && !view.bench.running}
			<span class="bench" title={`${view.bench.gpu}\n${view.bench.settings}`}>
				bench: {view.bench.avg} fps avg · {view.bench.low1} fps worst 1% · {view.bench.size}
			</span>
		{/if}
	</div>
</div>

<style>
	.stage {
		position: fixed;
		inset: 0;
	}
	/* the hand cursor replaces the mouse pointer over the board and the bookcase */
	.stage :global(canvas) {
		cursor: none !important;
	}
	/* Round 4: the page chrome takes the theme's skin (--bg, --bg2, --ink, --dim, --accent, --font) */
	.toolbar,
	.themes {
		position: fixed;
		display: flex;
		gap: 4px;
		align-items: center;
		padding: 5px 6px;
		background: color-mix(in srgb, var(--bg) 88%, transparent);
		border: 1px solid color-mix(in srgb, var(--accent) 45%, transparent);
		border-radius: 6px;
		box-shadow: 0 6px 20px rgba(0, 0, 0, 0.45);
		backdrop-filter: blur(6px);
		font:
			13px system-ui,
			sans-serif;
		color: var(--ink);
	}
	.toolbar {
		left: 10px;
		bottom: 10px;
		max-width: calc(100vw - 20px);
		flex-wrap: wrap;
	}
	.themes {
		top: 10px;
		left: 50%;
		transform: translateX(-50%);
		z-index: 30;
	}
	.toolbar button,
	.themes button {
		background: linear-gradient(var(--bg2), var(--bg));
		color: var(--ink);
		border: 1px solid color-mix(in srgb, var(--accent) 35%, transparent);
		border-radius: 4px;
		padding: 5px 10px;
		cursor: pointer;
		font: 600 12.5px var(--font);
		letter-spacing: 0.04em;
	}
	.toolbar button:hover,
	.themes button:hover {
		border-color: var(--accent);
	}
	.themes button.on {
		background: var(--accent);
		color: var(--bg);
		border-color: var(--accent);
	}
	/* round 2: the ✦ Ambient menu, one switch per animation of this theme */
	.themes .more {
		position: relative;
		display: inline-flex;
		margin-left: -3px;
	}
	.themes .more > button {
		padding: 5px 6px;
	}
	.themes .menu {
		position: absolute;
		top: calc(100% + 8px);
		right: 0;
		min-width: 190px;
		display: flex;
		flex-direction: column;
		gap: 2px;
		padding: 8px 10px;
		background: color-mix(in srgb, var(--bg) 94%, transparent);
		border: 1px solid color-mix(in srgb, var(--accent) 45%, transparent);
		border-radius: 6px;
		box-shadow: 0 6px 20px rgba(0, 0, 0, 0.45);
		font: 600 12.5px var(--font);
		color: var(--ink);
		white-space: nowrap;
	}
	.themes .menu label {
		display: flex;
		gap: 8px;
		align-items: center;
		padding: 3px 2px;
		cursor: pointer;
	}
	.themes .menu input {
		accent-color: var(--accent);
	}
	.themes .menu small {
		color: var(--dim);
	}
	.themes .menu .row {
		display: flex;
		gap: 6px;
		margin-top: 6px;
		padding-top: 6px;
		border-top: 1px solid color-mix(in srgb, var(--accent) 30%, transparent);
	}
	.themes .menu .row button {
		flex: 1;
		padding: 3px 6px;
	}
	.themes .sep {
		width: 1px;
		height: 20px;
		margin: 0 4px;
		background: color-mix(in srgb, var(--accent) 40%, transparent);
	}
	.toolbar kbd {
		opacity: 0.55;
		font-size: 10px;
		font-family: system-ui, sans-serif;
	}
	.hint {
		color: var(--dim);
		margin-left: 6px;
	}
	.fps {
		color: var(--dim);
		margin-left: 10px;
		font-variant-numeric: tabular-nums;
	}
	.bench {
		color: var(--accent);
		margin-left: 10px;
	}
	.cell {
		color: var(--accent);
		font-weight: 700;
		margin-left: 10px;
		text-transform: uppercase;
	}
	.hud {
		position: fixed;
		inset: 0;
		pointer-events: none;
		font-family: 'Cinzel', Georgia, serif;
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
			600 18px 'Cinzel',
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
	/* the knob panel: fully opaque, wider, larger type, in the theme's colours (Tweakpane CSS variables) */
	/* Round 5 follow-up: the dev UI hidden, so the game's own screen can be judged */
	.ui.dev-hidden .panel,
	.ui.dev-hidden .themes,
	.ui.dev-hidden .toolbar {
		display: none;
	}
	.devtoggle {
		position: fixed;
		right: 10px;
		bottom: 10px;
		z-index: 30;
		padding: 4px 8px;
		border: 1px solid color-mix(in srgb, var(--accent) 50%, transparent);
		border-radius: 4px;
		background: color-mix(in srgb, var(--bg) 80%, transparent);
		color: var(--dim);
		font: 12px var(--font);
		cursor: pointer;
		opacity: 0.6;
	}
	.devtoggle:hover {
		opacity: 1;
		color: var(--ink);
	}
	.ui:not(.dev-hidden) .devtoggle {
		bottom: 62px;
	}
	.panel {
		position: fixed;
		top: 10px;
		left: 10px;
		width: 330px;
		max-height: calc(100vh - 80px);
		overflow-y: auto;
		border-radius: 6px;
		box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5);
		scrollbar-width: thin;
		scrollbar-color: var(--accent) transparent;
	}
	.panel :global(.tp-dfwv) {
		width: 100% !important;
	}
	.panel :global(.tp-rotv) {
		--tp-base-background-color: var(--bg);
		--tp-base-shadow-color: rgba(0, 0, 0, 0.4);
		--tp-base-font-family: system-ui, sans-serif;
		--tp-blade-value-width: 175px;
		--tp-container-unit-size: 24px;
		--tp-container-background-color: color-mix(in srgb, var(--accent) 14%, transparent);
		--tp-container-background-color-hover: color-mix(in srgb, var(--accent) 22%, transparent);
		--tp-container-background-color-focus: color-mix(in srgb, var(--accent) 26%, transparent);
		--tp-container-background-color-active: color-mix(in srgb, var(--accent) 30%, transparent);
		--tp-container-foreground-color: var(--ink);
		--tp-button-background-color: var(--accent);
		--tp-button-foreground-color: var(--bg);
		--tp-groove-foreground-color: color-mix(in srgb, var(--accent) 30%, transparent);
		--tp-input-background-color: var(--bg2);
		--tp-input-background-color-hover: color-mix(in srgb, var(--bg2) 80%, var(--accent));
		--tp-input-background-color-focus: color-mix(in srgb, var(--bg2) 70%, var(--accent));
		--tp-input-background-color-active: color-mix(in srgb, var(--bg2) 60%, var(--accent));
		--tp-input-foreground-color: var(--ink);
		--tp-label-foreground-color: var(--dim);
		--tp-monitor-background-color: var(--bg2);
		--tp-monitor-foreground-color: var(--ink);
		font-size: 12.5px;
		border: 1px solid color-mix(in srgb, var(--accent) 45%, transparent);
		border-radius: 6px;
	}
	/* the panel's title bar and folder headings in the theme's type */
	.panel :global(.tp-rotv_b),
	.panel :global(.tp-fldv_b) {
		font-family: var(--font);
		font-weight: 600;
		letter-spacing: 0.05em;
	}
	.panel :global(.tp-rotv_b) {
		color: var(--accent);
		height: 30px;
	}
	/* in-game tooltip: a dark lacquered card with a gold hairline frame, engraved capitals and an
	   italic serif (strategy-game style, not a speech bubble) */
	.tooltip {
		position: fixed;
		transform: translate(-50%, 14px);
		pointer-events: none;
		display: flex;
		flex-direction: column;
		align-items: center;
		min-width: 150px;
		padding: 9px 18px 8px;
		background:
			radial-gradient(120% 90% at 50% 0%, rgba(92, 52, 24, 0.55), transparent 70%),
			linear-gradient(var(--bg2), var(--bg));
		border: 1px solid var(--accent);
		outline: 1px solid rgba(184, 137, 63, 0.35);
		outline-offset: 3px;
		box-shadow:
			inset 0 0 0 1px rgba(0, 0, 0, 0.6),
			inset 0 1px 0 rgba(255, 220, 160, 0.12),
			0 10px 28px rgba(0, 0, 0, 0.55);
		color: var(--ink);
		white-space: nowrap;
		text-align: center;
	}
	.tooltip b {
		font:
			700 15px 'Cinzel',
			Georgia,
			serif;
		letter-spacing: 0.08em;
		color: var(--accent);
		text-shadow: 0 1px 0 #000;
	}
	.tooltip .role {
		/* upright, not italic: easier to read at this size */
		font:
			600 17px/1.25 'Cormorant Garamond',
			Georgia,
			serif;
		letter-spacing: 0.02em;
		color: var(--ink);
		margin-top: 2px;
	}
	.tooltip .rule {
		width: 70%;
		height: 1px;
		margin: 5px 0 4px;
		background: linear-gradient(90deg, transparent, var(--tint), transparent);
	}
	.tooltip small {
		font:
			600 10.5px/1.4 'Cinzel',
			Georgia,
			serif;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--dim);
	}
</style>
