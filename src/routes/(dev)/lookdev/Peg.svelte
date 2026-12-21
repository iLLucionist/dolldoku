<!-- @component SPIKE-002 (throwaway): a wooden peg figure (body, head, base) standing on `at`. -->
<script lang="ts">
	import { T } from '@threlte/core';

	let { at, color }: { at: [number, number]; color: string } = $props();
</script>

<T.Group position={[at[0], 0.04, at[1]]}>
	<T.Mesh position.y={0.02} castShadow receiveShadow>
		<T.CylinderGeometry args={[0.17, 0.18, 0.04, 24]} />
		<T.MeshStandardMaterial {color} roughness={0.55} />
	</T.Mesh>
	<T.Mesh position.y={0.26} castShadow receiveShadow>
		<T.CylinderGeometry args={[0.11, 0.15, 0.44, 24]} />
		<T.MeshStandardMaterial {color} roughness={0.55} />
	</T.Mesh>
	<T.Mesh position.y={0.6} castShadow receiveShadow>
		<T.SphereGeometry args={[0.13, 24, 16]} />
		<T.MeshStandardMaterial color="#f1d2b0" roughness={0.6} />
	</T.Mesh>
</T.Group>
