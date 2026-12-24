<!-- @component SPIKE-002 (throwaway): orbiting orthographic camera with view presets, warm key light with soft shadows, cool fill, the room and the post chain. -->
<script lang="ts">
	import { T, useThrelte } from '@threlte/core';
	import { OrbitControls } from '@threlte/extras';
	import { MathUtils, PMREMGenerator, Spherical, Vector3, type OrthographicCamera } from 'three';
	import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
	import { step } from './timing.ts';
	import { cullLights } from './lightcull.ts';
	import type { OrbitControls as Controls } from 'three/examples/jsm/controls/OrbitControls.js';
	import PostFX from './PostFX.svelte';
	import Cast from './Cast.svelte';
	import Room from './Room.svelte';
	import Walk from './Walk.svelte';
	import Search from './Search.svelte';
	import { walk } from './walk-state.svelte.ts';
	import { cameraActions, view, vibe } from './vibe.svelte.ts';

	const { size, invalidate, scene, renderer } = useThrelte();
	// round 5: lamps cost nothing where their range ends (an exact skip; before any shader compiles)
	cullLights();

	// Image-based light: a soft studio room baked into a PMREM, for bounce light and reflections.
	const pmrem = new PMREMGenerator(renderer);
	const envMap = step(
		'environment map (PMREM)',
		() => pmrem.fromScene(new RoomEnvironment(), 0.04).texture
	);
	scene.environment = envMap;
	$effect(() => {
		scene.environmentIntensity = vibe.env.intensity;
		invalidate();
	});
	$effect(() => () => {
		scene.environment = null;
		envMap.dispose();
		pmrem.dispose();
	});
	const target: [number, number, number] = [0, 0.3, 0];
	// (a tab mounted hidden has a zero-size canvas: fall back to the window, or the view starts blank)
	const baseZoom =
		Math.min(size.current.width || innerWidth, size.current.height || innerHeight) / 7.8;
	const ISO_PHI = Math.acos(1 / Math.sqrt(3)); // ≈54.7° from straight down: the classic isometric tilt
	/** Round 4's main view: a high iso, 57° above the table (33° from straight down), where walls hide little. */
	const MAIN_PHI = MathUtils.degToRad(33);
	const QUARTER = Math.PI / 2;

	let cam = $state<OrthographicCamera>();
	let controls = $state<Controls>();
	let flight = 0;
	/** Where the current flight is heading; new actions build on it, so quick key presses add up. */
	let goal: { theta: number; phi: number; zoom: number } | null = null;

	/** Rounds an azimuth to the nearest multiple of 90°, plus an optional 45° offset. */
	const snap = (theta: number, offset = 0): number =>
		offset + Math.round((theta - offset) / QUARTER) * QUARTER;

	/** Eases the camera to a new azimuth, polar angle and zoom around the current target. */
	const flyTo = (
		to: { theta?: (t: number) => number; phi?: number; zoom?: (z: number) => number },
		ms = 450
	): void => {
		if (!cam || !controls) return;
		const c = cam;
		const ctl = controls;
		const from = new Spherical().setFromVector3(c.position.clone().sub(ctl.target));
		const base = goal ?? { theta: from.theta, phi: from.phi, zoom: c.zoom };
		const theta1 = to.theta ? to.theta(base.theta) : base.theta;
		const dTheta = Math.atan2(Math.sin(theta1 - from.theta), Math.cos(theta1 - from.theta));
		const phi1 = to.phi ?? base.phi;
		const zoom0 = c.zoom;
		const zoom1 = MathUtils.clamp(
			to.zoom ? to.zoom(base.zoom) : base.zoom,
			ctl.minZoom,
			ctl.maxZoom
		);
		goal = { theta: from.theta + dTheta, phi: phi1, zoom: zoom1 };
		const id = ++flight;
		const t0 = performance.now();
		const step = (now: number): void => {
			if (id !== flight) return; // a newer flight took over
			const k = Math.min(1, (now - t0) / ms);
			const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
			const s = new Spherical(
				from.radius,
				MathUtils.lerp(from.phi, phi1, e),
				from.theta + dTheta * e
			);
			c.position.setFromSpherical(s).add(ctl.target);
			c.zoom = MathUtils.lerp(zoom0, zoom1, e);
			c.updateProjectionMatrix();
			ctl.update();
			invalidate();
			if (k < 1) requestAnimationFrame(step);
			else goal = null;
		};
		requestAnimationFrame(step);
	};

	cameraActions.top = () => flyTo({ theta: (t) => snap(t), phi: 0.001 });
	cameraActions.iso = () => flyTo({ theta: (t) => snap(t, Math.PI / 4), phi: MAIN_PHI });
	cameraActions.side = () => flyTo({ theta: (t) => snap(t), phi: 1.42 });
	cameraActions.left = () => flyTo({ theta: (t) => t - QUARTER });
	cameraActions.right = () => flyTo({ theta: (t) => t + QUARTER });
	cameraActions.zoomIn = () => flyTo({ zoom: (z) => z * 1.3 }, 200);
	cameraActions.zoomOut = () => flyTo({ zoom: (z) => z / 1.3 }, 200);
	// SPIKE-012 (dev): frame a point from where the camera looks now, at a zoom (screenshots of clues)
	Object.assign(window, {
		__cam: {
			focus: (x: number, y: number, z: number, zoom?: number) => {
				if (!cam || !controls) return;
				const off = cam.position.clone().sub(controls.target);
				controls.target.set(x, y, z);
				cam.position.copy(controls.target).add(off);
				if (zoom) cam.zoom = zoom;
				cam.updateProjectionMatrix();
				controls.update();
				invalidate();
			}
		}
	});
	cameraActions.reset = () => {
		controls?.target.set(...target);
		flyTo({ theta: () => Math.PI / 4, phi: MAIN_PHI, zoom: () => baseZoom });
	};

	/**
	 * Benchmark: a fixed 12 s flight (full orbit with Top, Iso and Side tilts, zooming in and out),
	 * rendering every frame; reports average fps and the worst 1% of frames.
	 */
	cameraActions.bench = () => {
		if (!cam || !controls || view.bench?.running) return;
		const c = cam;
		const ctl = controls;
		flight++; // cancel any preset flight
		goal = null;
		ctl.target.set(...target);
		const gl = renderer.getContext();
		const dbg = gl.getExtension('WEBGL_debug_renderer_info');
		const gpu = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : 'unknown';
		const size = `${renderer.domElement.width}×${renderer.domElement.height}`;
		const a = vibe.ao;
		const settings = `AO ${a.mode}${a.mode === 'n8ao' ? ` ${a.quality}${a.halfRes ? ' half-res' : ''}` : ''}, MSAA ${vibe.msaa}×, SMAA ${vibe.smaa ? 'on' : 'off'}, blur kernel ${vibe.tilt.kernel}, bloom ${vibe.bloom.intensity}, shadows ${vibe.key.softness}, cutaway ${vibe.board.cutaway}, labels ${vibe.board.labelStyle}`;
		view.bench = { running: true, avg: 0, low1: 0, frames: 0, gpu, size, settings };
		const radius = c.position.distanceTo(ctl.target);
		const DURATION = 12000;
		const dts: number[] = [];
		let t0 = 0;
		let prev = 0;
		const step = (now: number): void => {
			if (!t0) t0 = prev = now;
			else dts.push(now - prev);
			prev = now;
			const k = Math.min(1, (now - t0) / DURATION);
			// tilt: iso → top → iso → side → iso over the orbit; zoom breathes in and out twice
			const tilt = [ISO_PHI, 0.05, ISO_PHI, 1.42, ISO_PHI];
			const seg = k * 4;
			const i = Math.min(3, Math.floor(seg));
			const e = 0.5 - Math.cos((seg - i) * Math.PI) / 2;
			const phi = MathUtils.lerp(tilt[i], tilt[i + 1], e);
			const theta = Math.PI / 4 + k * Math.PI * 2;
			c.position.setFromSpherical(new Spherical(radius, phi, theta)).add(ctl.target);
			c.zoom = baseZoom * (1 + 0.8 * Math.sin(k * Math.PI * 4) ** 2);
			c.updateProjectionMatrix();
			ctl.update();
			invalidate();
			if (k < 1) {
				requestAnimationFrame(step);
				return;
			}
			const sorted = [...dts].sort((x, y) => y - x);
			const worst = sorted.slice(0, Math.max(1, Math.round(sorted.length / 100)));
			const mean = (xs: number[]): number => xs.reduce((s, x) => s + x, 0) / xs.length;
			view.bench = {
				running: false,
				avg: Math.round(1000 / mean(dts)),
				low1: Math.round(1000 / mean(worst)),
				frames: dts.length,
				gpu,
				size,
				settings
			};
			console.info('[bench]', JSON.stringify(view.bench));
			cameraActions.reset?.();
		};
		requestAnimationFrame(step);
	};

	const keys: Record<string, keyof typeof cameraActions> = {
		b: 'bench',
		'1': 'top',
		'2': 'iso',
		'3': 'side',
		q: 'left',
		e: 'right',
		'+': 'zoomIn',
		'=': 'zoomIn',
		'-': 'zoomOut',
		r: 'reset'
	};
	// SPIKE-003: the orbit controls rest while walking in first person
	$effect(() => {
		if (controls) controls.enabled = !walk.on;
	});

	const onkeydown = (ev: KeyboardEvent): void => {
		if (ev.target instanceof HTMLInputElement || ev.target instanceof HTMLTextAreaElement) return;
		const action = keys[ev.key.toLowerCase()];
		if (action) cameraActions[action]?.();
	};
</script>

<svelte:window {onkeydown} />

<T.Color attach="background" args={[vibe.background]} />

<!-- starts at the main view: azimuth 45°, 57° above the table -->
<T.OrthographicCamera
	makeDefault
	position={[6.67, 14.83, 6.67]}
	zoom={baseZoom}
	near={0.1}
	far={600}
	bind:ref={cam}
>
	<OrbitControls
		bind:ref={controls}
		{target}
		enableDamping
		dampingFactor={0.12}
		minPolarAngle={0}
		maxPolarAngle={1.45}
		minZoom={baseZoom * 0.5}
		maxZoom={baseZoom * 6}
		zoomToCursor
	/>
</T.OrthographicCamera>

<T.DirectionalLight
	position={(() => {
		const az = (vibe.key.azimuth * Math.PI) / 180;
		const el = (vibe.key.elevation * Math.PI) / 180;
		return new Vector3(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az))
			.multiplyScalar(12)
			.toArray();
	})()}
	intensity={vibe.key.intensity}
	color={vibe.key.color}
	castShadow
	shadow.mapSize={[2048, 2048]}
	shadow.camera.left={-4.5}
	shadow.camera.right={4.5}
	shadow.camera.top={4.5}
	shadow.camera.bottom={-4.5}
	shadow.camera.near={1}
	shadow.camera.far={30}
	shadow.radius={vibe.key.softness}
	shadow.blurSamples={12}
	shadow.bias={-0.0004}
	shadow.normalBias={0.015}
/>
<T.HemisphereLight args={[vibe.fill.sky, vibe.fill.ground, vibe.fill.intensity]} />
<!-- round 4: a shadowless back light from the window walls, for rim highlights -->
<T.DirectionalLight
	position={(() => {
		const az = (vibe.rim.azimuth * Math.PI) / 180;
		const el = (vibe.rim.elevation * Math.PI) / 180;
		return new Vector3(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az))
			.multiplyScalar(12)
			.toArray();
	})()}
	intensity={vibe.rim.intensity}
	color={vibe.rim.color}
/>

<Room />
<Cast />
<PostFX />
<Walk />
<Search />
