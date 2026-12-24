<!-- @component SPIKE-012 (throwaway): the clue-carrier gallery (`?clues=gallery`). Every carrier of the three varied themes laid out on one table, a row per theme, with its name and what you do with it, so their looks compare at a glance. Its own renderer, over the page. Drag turns the table, the wheel zooms; click a carrier to hold it up in the inspect view and try its interaction (open, wipe, turn, hold to the light, put together). -->
<script lang="ts">
	import '@fontsource/caveat/400.css';
	import '@fontsource/caveat/700.css';
	import '@fontsource/cormorant-garamond/600-italic.css';
	import { onMount } from 'svelte';
	import {
		AgXToneMapping,
		Box3,
		DirectionalLight,
		Group,
		HemisphereLight,
		MathUtils,
		Mesh,
		MeshStandardMaterial,
		type Object3D,
		PCFShadowMap,
		PerspectiveCamera,
		PlaneGeometry,
		PMREMGenerator,
		Raycaster,
		Scene,
		Vector2,
		Vector3,
		WebGLRenderer
	} from 'three';
	import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
	import { CARRIERS, type Carrier } from './clue-carriers.ts';
	import { openPaperInspect } from './search-inspect.ts';
	import { loadFonts } from './search-paper.ts';

	/** The rows: a theme's carriers, its name, and the clue texts' theme. */
	const ROWS = [
		{ id: 'victorian', name: 'Victorian manor' },
		{ id: 'haunted', name: 'Haunted house' },
		{ id: 'ryokan', name: 'Autumn ryokan' }
	] as const;
	/** Tall carriers are shown smaller, so the rows stay level. */
	const SCALE: Record<string, number> = { tanzaku: 0.45, headstone: 0.7 };

	let canvas = $state<HTMLCanvasElement>();
	let inspectCanvas = $state<HTMLCanvasElement>();
	/** The labels, in CSS px, updated when the camera moves. */
	let labels = $state<
		{ key: string; x: number; y: number; name: string; how: string; row: number }[]
	>([]);
	let rowLabels = $state<{ x: number; y: number; name: string }[]>([]);
	let hover = $state<string | null>(null);
	let open = $state<null | { carrier: Carrier; verb: string | null; done: boolean; back: boolean }>(
		null
	);
	let playAct: (() => void) | null = null;

	onMount(() => {
		if (!canvas) return;
		const c = canvas;
		const r = new WebGLRenderer({ canvas: c, antialias: true });
		r.setPixelRatio(Math.min(devicePixelRatio, 2));
		r.toneMapping = AgXToneMapping;
		r.toneMappingExposure = 1.05;
		r.shadowMap.enabled = true;
		r.shadowMap.type = PCFShadowMap;
		const scene = new Scene();
		const pmrem = new PMREMGenerator(r);
		const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
		scene.environment = env;
		scene.environmentIntensity = 0.35;
		const key = new DirectionalLight('#ffe8c8', 2.2);
		key.position.set(-1.5, 3, 1.5);
		key.castShadow = true;
		key.shadow.mapSize.set(2048, 2048);
		key.shadow.bias = -0.0004;
		Object.assign(key.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 0.5, far: 8 });
		scene.add(key, new HemisphereLight('#fff4e0', '#2a1a10', 0.8));
		// the table: dark felt, as under the dollhouse
		const table = new Mesh(
			new PlaneGeometry(8, 6).rotateX(-Math.PI / 2),
			new MeshStandardMaterial({ color: '#2e2219', roughness: 0.95 })
		);
		table.receiveShadow = true;
		scene.add(table);

		// the carriers, a row per theme, seven across
		const items: { key: string; object: Object3D; carrier: Carrier; row: number }[] = [];
		const STEP = 0.42;
		const rowZ = [-0.62, 0, 0.62];
		let built = false;
		const build = (): void => {
			ROWS.forEach((row, ri) => {
				CARRIERS[row.id].forEach((carrier, ci) => {
					const o = carrier.build().world;
					o.scale.multiplyScalar(SCALE[carrier.key] ?? 1);
					const g = new Group();
					g.add(o);
					g.position.set((ci - 3) * STEP, 0, rowZ[ri]);
					g.rotation.y = ci % 2 ? 0.25 : -0.2;
					g.traverse((m) => {
						if ((m as Mesh).isMesh) m.castShadow = m.receiveShadow = true;
					});
					scene.add(g);
					items.push({ key: `${row.id}:${carrier.key}`, object: g, carrier, row: ri });
				});
			});
			built = true;
		};
		void loadFonts().then(build);

		// the camera: orbit by drag, zoom by wheel
		const cam = new PerspectiveCamera(32, 1, 0.05, 30);
		const target = new Vector3(0, 0.05, 0);
		let theta = 0;
		let phi = 0.72;
		let dist = 3.75;
		let moved = true;
		const place = (): void => {
			cam.position.set(
				target.x + dist * Math.sin(phi) * Math.sin(theta),
				target.y + dist * Math.cos(phi),
				target.z + dist * Math.sin(phi) * Math.cos(theta)
			);
			cam.lookAt(target);
			moved = true;
		};
		place();

		const ray = new Raycaster();
		const ndc = new Vector2();
		/** The carrier under client point (x, y), if any. */
		const pick = (x: number, y: number): (typeof items)[number] | null => {
			const b = c.getBoundingClientRect();
			ndc.set(((x - b.left) / b.width) * 2 - 1, -((y - b.top) / b.height) * 2 + 1);
			ray.setFromCamera(ndc, cam);
			let best: { i: (typeof items)[number]; d: number } | null = null;
			for (const i of items) {
				const h = ray.intersectObject(i.object, true)[0];
				if (h && (!best || h.distance < best.d)) best = { i, d: h.distance };
			}
			return best?.i ?? null;
		};

		let drag: { x: number; y: number; moved: boolean } | null = null;
		const ondown = (e: PointerEvent): void => {
			drag = { x: e.clientX, y: e.clientY, moved: false };
			c.setPointerCapture(e.pointerId);
		};
		const onmove = (e: PointerEvent): void => {
			if (drag) {
				const dx = e.clientX - drag.x;
				const dy = e.clientY - drag.y;
				if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
				drag.x = e.clientX;
				drag.y = e.clientY;
				theta -= dx * 0.006;
				phi = MathUtils.clamp(phi - dy * 0.004, 0.15, 1.35);
				place();
				return;
			}
			hover = pick(e.clientX, e.clientY)?.key ?? null;
		};
		const onup = (e: PointerEvent): void => {
			const d = drag;
			drag = null;
			if (d && !d.moved) {
				const i = pick(e.clientX, e.clientY);
				if (i) open = { carrier: i.carrier, verb: null, done: false, back: false };
			}
		};
		const onwheel = (e: WheelEvent): void => {
			e.preventDefault();
			dist = MathUtils.clamp(dist * (e.deltaY > 0 ? 1.1 : 0.9), 1.2, 7);
			place();
		};
		c.addEventListener('pointerdown', ondown);
		c.addEventListener('pointermove', onmove);
		c.addEventListener('pointerup', onup);
		c.addEventListener('wheel', onwheel, { passive: false });

		const box = new Box3();
		const v = new Vector3();
		/** Projects each carrier's label point (just in front of it) to CSS px. */
		const project = (): void => {
			const w = c.clientWidth;
			const h = c.clientHeight;
			labels = items.map((i) => {
				box.setFromObject(i.object);
				v.set((box.min.x + box.max.x) / 2, 0, box.max.z + 0.03).project(cam);
				return {
					key: i.key,
					x: ((v.x + 1) / 2) * w,
					y: ((1 - v.y) / 2) * h,
					name: i.carrier.name,
					how: i.carrier.how,
					row: i.row
				};
			});
			rowLabels = ROWS.map((row, ri) => {
				// above the row's first carrier
				v.set(-3.4 * STEP, 0, rowZ[ri] - 0.22).project(cam);
				return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h, name: row.name };
			});
		};

		let raf = 0;
		let labelled = false;
		const frame = (): void => {
			const w = c.clientWidth;
			const h = c.clientHeight;
			if (c.width !== Math.round(w * r.getPixelRatio())) {
				r.setSize(w, h, false);
				moved = true;
			}
			cam.aspect = w / Math.max(1, h);
			cam.updateProjectionMatrix();
			r.render(scene, cam);
			if (built && (moved || !labelled)) {
				project();
				moved = false;
				labelled = true;
			}
			raf = requestAnimationFrame(frame);
		};
		raf = requestAnimationFrame(frame);
		Object.assign(window, {
			__gallery: {
				open: (k: string) =>
					(open = {
						carrier: items.find((i) => i.key === k)!.carrier,
						verb: null,
						done: false,
						back: false
					})
			}
		});
		return () => {
			cancelAnimationFrame(raf);
			c.removeEventListener('pointerdown', ondown);
			c.removeEventListener('pointermove', onmove);
			c.removeEventListener('pointerup', onup);
			c.removeEventListener('wheel', onwheel);
			env.dispose();
			pmrem.dispose();
			r.dispose();
		};
	});

	// the inspect view: a fresh model of the carrier, its interaction behind the button (or Space)
	$effect(() => {
		const o = open;
		if (!o || !inspectCanvas) return;
		const spec = o.carrier.build().inspect();
		o.verb = spec.act?.verb ?? null;
		const view = openPaperInspect(inspectCanvas, spec, {
			side: (s) => {
				if (open) open.back = s === 'back';
			},
			done: () => {
				if (open) open.done = true;
			}
		});
		playAct = view.act;
		return () => {
			view.dispose();
			playAct = null;
		};
	});

	const onkey = (e: KeyboardEvent): void => {
		if (!open) return;
		if (e.key === 'Escape') open = null;
		else if (e.key === ' ') {
			e.preventDefault();
			playAct?.();
		}
	};
</script>

<svelte:window onkeydown={onkey} />

<div class="gallery">
	<canvas bind:this={canvas}></canvas>
	<header>
		<b>Clue carriers</b>
		<span>
			SPIKE-012 · 21 carriers, three themes · drag to turn, wheel to zoom, click one to pick it up
		</span>
	</header>
	{#each rowLabels as l (l.name)}
		<span class="row" style="left: {l.x}px; top: {l.y}px">{l.name}</span>
	{/each}
	{#each labels as l (l.key)}
		<span class={['tag', { on: hover === l.key }]} style="left: {l.x}px; top: {l.y}px">
			<b>{l.name}</b>
			<small>{l.how}</small>
		</span>
	{/each}
	{#if open}
		<div class="inspect">
			<canvas bind:this={inspectCanvas}></canvas>
			<div class="card">
				<b>{open.carrier.name}</b>
				<span class="kind">{open.back ? 'the back' : 'the front'}</span>
				<p>{open.carrier.line}</p>
				<p class="how">{open.carrier.how}</p>
				{#if open.verb && !open.done}
					<button type="button" class="act" onclick={() => playAct?.()}>{open.verb}</button>
					<p class="hint">
						{open.verb.startsWith('Wipe') ? 'Drag over it to wipe, or' : 'Click it, or'} press Space.
					</p>
				{:else if open.done}
					<p class="hint">Done: the clue would be noted now.</p>
				{:else if open.carrier.side === 'back'}
					<p class="hint">Drag to turn it over: it is read on the back.</p>
				{/if}
				<button type="button" onclick={() => (open = null)}>Put it back</button>
			</div>
		</div>
	{/if}
</div>

<style>
	.gallery {
		position: fixed;
		inset: 0;
		z-index: 20;
		background: #140e0a;
		color: #f3e6cc;
		font-family: 'Cormorant Garamond', Georgia, serif;
	}
	.gallery > canvas {
		width: 100%;
		height: 100%;
		display: block;
		touch-action: none;
	}
	header {
		position: absolute;
		top: 14px;
		left: 20px;
		display: flex;
		flex-direction: column;
		pointer-events: none;
	}
	header b {
		font:
			600 30px 'Cinzel',
			Georgia,
			serif;
		letter-spacing: 0.08em;
	}
	header span {
		font:
			13px system-ui,
			sans-serif;
		opacity: 0.7;
	}
	.row {
		position: absolute;
		transform: translate(0, -50%);
		font:
			600 16px 'Cinzel',
			Georgia,
			serif;
		letter-spacing: 0.08em;
		color: #e8c88a;
		pointer-events: none;
		white-space: nowrap;
	}
	.tag {
		position: absolute;
		transform: translate(-50%, 0);
		display: flex;
		flex-direction: column;
		align-items: center;
		width: 150px;
		text-align: center;
		pointer-events: none;
		line-height: 1.1;
		text-shadow: 0 1px 3px rgba(0, 0, 0, 0.9);
	}
	.tag b {
		font-size: 15px;
	}
	.tag small {
		font:
			10.5px system-ui,
			sans-serif;
		opacity: 0.72;
	}
	.tag.on b {
		color: #ffd590;
	}
	.inspect {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		background: rgba(12, 8, 5, 0.82);
	}
	.inspect canvas {
		flex: 1;
		min-width: 0;
		width: 0;
		height: 100%;
		touch-action: none;
	}
	.card {
		width: 340px;
		margin-right: 40px;
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	.card b {
		font-size: 26px;
	}
	.card .kind {
		font-style: italic;
		opacity: 0.6;
	}
	.card .how {
		font:
			12px system-ui,
			sans-serif;
		opacity: 0.7;
	}
	.card .hint {
		color: #ffd590;
	}
	.card button {
		align-self: flex-start;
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
	.card button.act {
		font-weight: 600;
		border-color: rgba(255, 220, 160, 0.8);
		background: rgba(255, 220, 160, 0.22);
	}
</style>
