<!-- @component SPIKE-002 (throwaway): a rounded box standing on `at` (its bottom center), for toy-like placeholder geometry. -->
<script lang="ts">
	import { T } from '@threlte/core';
	import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

	type V3 = [number, number, number];
	let {
		at,
		size,
		color,
		radius = 0.03,
		roughness = 0.75,
		emissive = '#000000',
		emissiveIntensity = 0,
		cast = true
	}: {
		at: V3;
		size: V3;
		color: string;
		radius?: number;
		roughness?: number;
		emissive?: string;
		emissiveIntensity?: number;
		cast?: boolean;
	} = $props();

	const geometry = $derived(
		new RoundedBoxGeometry(
			size[0],
			size[1],
			size[2],
			3,
			Math.min(radius, Math.min(...size) / 2 - 0.001)
		)
	);
	$effect(() => {
		const g = geometry;
		return () => g.dispose();
	});
</script>

<T.Mesh position={[at[0], at[1] + size[1] / 2, at[2]]} castShadow={cast} receiveShadow>
	<T is={geometry} />
	<T.MeshStandardMaterial {color} {roughness} {emissive} {emissiveIntensity} />
</T.Mesh>
