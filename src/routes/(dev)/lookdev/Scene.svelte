<!-- @component SPIKE-002 (throwaway): orbiting orthographic camera with view presets, warm key light with soft shadows, cool fill, the room and the post chain. -->
<script lang="ts">
	import { T, useThrelte } from '@threlte/core';
	import { OrbitControls } from '@threlte/extras';
	import { MathUtils, PMREMGenerator, Spherical, Vector3, type OrthographicCamera } from 'three';
	import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
	import type { OrbitControls as Controls } from 'three/examples/jsm/controls/OrbitControls.js';
	import PostFX from './PostFX.svelte';
	import Room from './Room.svelte';
	import { cameraActions, vibe } from './vibe.svelte.ts';

	const { size, invalidate, scene, renderer } = useThrelte();

	// Image-based light: a soft studio room baked into a PMREM, for bounce light and reflections.
	const pmrem = new PMREMGenerator(renderer);
	const envMap = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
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
	const baseZoom = Math.min(size.current.width, size.current.height) / 8.8;
	const ISO_PHI = Math.acos(1 / Math.sqrt(3)); // ≈54.7° from straight down: the classic isometric tilt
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
	cameraActions.iso = () => flyTo({ theta: (t) => snap(t, Math.PI / 4), phi: ISO_PHI });
	cameraActions.side = () => flyTo({ theta: (t) => snap(t), phi: 1.42 });
	cameraActions.left = () => flyTo({ theta: (t) => t - QUARTER });
	cameraActions.right = () => flyTo({ theta: (t) => t + QUARTER });
	cameraActions.zoomIn = () => flyTo({ zoom: (z) => z * 1.3 }, 200);
	cameraActions.zoomOut = () => flyTo({ zoom: (z) => z / 1.3 }, 200);
	cameraActions.reset = () => {
		controls?.target.set(...target);
		flyTo({ theta: () => Math.PI / 4, phi: ISO_PHI, zoom: () => baseZoom });
	};

	const keys: Record<string, keyof typeof cameraActions> = {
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
	const onkeydown = (ev: KeyboardEvent): void => {
		if (ev.target instanceof HTMLInputElement || ev.target instanceof HTMLTextAreaElement) return;
		const action = keys[ev.key.toLowerCase()];
		if (action) cameraActions[action]?.();
	};
</script>

<svelte:window {onkeydown} />

<T.Color attach="background" args={['#160f0a']} />

<!-- starts at the classic isometric view: azimuth 45°, on the (1, 1, 1) diagonal -->
<T.OrthographicCamera
	makeDefault
	position={[10, 10.3, 10]}
	zoom={baseZoom}
	near={0.1}
	far={80}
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

<Room />
<PostFX />
