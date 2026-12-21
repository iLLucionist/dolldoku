<!-- @component SPIKE-002 (throwaway): isometric orthographic camera, warm key light with soft shadows, cool fill, the room and the post chain. -->
<script lang="ts">
	import { T, useThrelte } from '@threlte/core';
	import PostFX from './PostFX.svelte';
	import Room from './Room.svelte';
	import { vibe } from './vibe.svelte.ts';

	const { size } = useThrelte();
	const zoom = $derived((Math.min(size.current.width, size.current.height) / 8.8) * vibe.view.zoom);
	const rad = Math.PI / 180;
	const keyPos = $derived.by((): [number, number, number] => {
		const az = vibe.key.azimuth * rad;
		const el = vibe.key.elevation * rad;
		return [12 * Math.cos(el) * Math.cos(az), 12 * Math.sin(el), 12 * Math.cos(el) * Math.sin(az)];
	});
</script>

<T.Color attach="background" args={['#160f0a']} />

<!-- classic isometric: azimuth 45°, elevation ≈35.26°, so the camera sits on the (1, 1, 1) diagonal -->
<T.OrthographicCamera
	makeDefault
	position={[10, 10, 10]}
	{zoom}
	near={0.1}
	far={60}
	oncreate={(c) => c.lookAt(0, 0.3, 0)}
/>

<T.DirectionalLight
	position={keyPos}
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
	shadow.bias={-0.0004}
	shadow.normalBias={0.015}
/>
<T.HemisphereLight args={[vibe.fill.sky, vibe.fill.ground, vibe.fill.intensity]} />

<Room />
<PostFX />
