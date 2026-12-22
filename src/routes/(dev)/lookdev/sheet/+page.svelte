<!-- @component Lookdev contact sheet. SPIKE-002 round 4 (throwaway): the six suspects side by side, at one scale, from the front, three-quarter, the main high-iso view and straight above, plus black silhouettes from the front and from above. The test it serves: can you name each suspect by outline alone? `?bisque` shows round 3's dolls. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import {
		ACESFilmicToneMapping,
		Box3,
		Color,
		DirectionalLight,
		Group,
		type Material,
		Mesh,
		MeshBasicMaterial,
		OrthographicCamera,
		PCFShadowMap,
		PMREMGenerator,
		Scene,
		SRGBColorSpace,
		Vector3,
		WebGLRenderer
	} from 'three';
	import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
	import { ROSTER as ALL } from '../figures.ts';

	/** Rows: label, camera azimuth and elevation (degrees), silhouette or lit. */
	const ALL_ROWS: [string, number, number, boolean][] = [
		['front', 0, 8, false],
		['three-quarter', 35, 25, false],
		['main view (iso 55°)', 45, 55, false],
		['top', 45, 89.9, false],
		['silhouette, front', 0, 8, true],
		['silhouette, top', 45, 89.9, true]
	];
	const params = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null;
	/** `?cell=380` for a closer look, `?rows=0,1` to pick rows. */
	const CELL = Number(params?.get('cell') ?? 190);
	const PICK = params?.get('rows')?.split(',').map(Number);
	const ROWS = PICK ? ALL_ROWS.filter((_, i) => PICK.includes(i)) : ALL_ROWS;
	/** `?ids=ashby,wren` to show only some suspects. */
	const IDS = params?.get('ids')?.split(',');
	const ROSTER = IDS ? ALL.filter((s) => IDS.includes(s.id)) : ALL;
	let canvas: HTMLCanvasElement;

	onMount(() => {
		const W = CELL * ROSTER.length;
		const H = CELL * ROWS.length;
		const r = new WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
		r.setPixelRatio(1);
		r.setSize(W, H, false);
		r.outputColorSpace = SRGBColorSpace;
		r.toneMapping = ACESFilmicToneMapping;
		r.shadowMap.enabled = true;
		r.shadowMap.type = PCFShadowMap;
		r.setScissorTest(true);

		const scene = new Scene();
		const pmrem = new PMREMGenerator(r);
		scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
		scene.environmentIntensity = 0.6;
		const key = new DirectionalLight('#ffe2c0', 2.2);
		key.position.set(-1.5, 3, 2.5);
		scene.add(key);

		const dolls = ROSTER.map((s) => s.build());
		const holder = new Group();
		scene.add(holder);
		const black = new MeshBasicMaterial({ color: '#000000' });
		// one scale for every doll: the tallest fits a cell
		const size = Math.max(
			...dolls.map((d) => new Box3().setFromObject(d).getSize(new Vector3()).y)
		);
		const half = size * 0.62;
		const cam = new OrthographicCamera(-half, half, half, -half, 0.01, 50);

		for (const [row, [, az, el, silhouette]] of ROWS.entries()) {
			const a = (az * Math.PI) / 180;
			const e = (el * Math.PI) / 180;
			for (const [col, doll] of dolls.entries()) {
				holder.clear();
				holder.add(doll);
				const saved = new Map<Mesh, Material | Material[]>();
				if (silhouette)
					doll.traverse((o) => {
						const m = o as Mesh;
						if (!m.isMesh) return;
						saved.set(m, m.material);
						m.material = black;
					});
				const mid = new Vector3(0, size * (el > 80 ? 0 : 0.45), 0);
				cam.position.set(
					mid.x + Math.sin(a) * Math.cos(e) * 10,
					mid.y + Math.sin(e) * 10,
					mid.z + Math.cos(a) * Math.cos(e) * 10
				);
				cam.lookAt(mid);
				const x = col * CELL;
				const y = H - (row + 1) * CELL;
				r.setViewport(x, y, CELL, CELL);
				r.setScissor(x, y, CELL, CELL);
				r.setClearColor(
					new Color(silhouette ? '#f4efe6' : (row + col) % 2 ? '#2a2018' : '#30251c')
				);
				r.clear();
				r.render(scene, cam);
				for (const [m, mat] of saved) m.material = mat;
			}
		}
		return () => r.dispose();
	});
</script>

<div class="sheet">
	<div class="names">
		{#each ROSTER as s (s.id)}<span style:width="{CELL}px">{s.name}</span>{/each}
	</div>
	<div class="body">
		<div class="rows">
			{#each ROWS as [label] (label)}<span style:height="{CELL}px">{label}</span>{/each}
		</div>
		<canvas bind:this={canvas} style:width="{CELL * ROSTER.length}px"></canvas>
	</div>
</div>

<style>
	.sheet {
		background: #120d0a;
		color: #e9dcc4;
		font:
			13px system-ui,
			sans-serif;
		padding: 12px;
		min-height: 100vh;
	}
	.names {
		display: flex;
		margin-left: 120px;
	}
	.names span {
		text-align: center;
	}
	.body {
		display: flex;
	}
	.rows {
		display: flex;
		flex-direction: column;
		width: 120px;
	}
	.rows span {
		display: flex;
		align-items: center;
	}
</style>
