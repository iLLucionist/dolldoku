<!-- @component SPIKE-002 (throwaway): a 5×5 dollhouse floor with a library and a bedroom, placeholder furniture and peg figures. -->
<script lang="ts">
	import { T } from '@threlte/core';
	import { Color } from 'three';
	import Block from './Block.svelte';
	import Peg from './Peg.svelte';
	import { hash01, vibe } from './vibe.svelte.ts';

	type V3 = [number, number, number];
	type Spec = {
		at: V3;
		size: V3;
		color: string;
		radius?: number;
		emissive?: string;
		glow?: number;
	};

	const F = 0.04; // floor top: planks sit on the base slab at y = 0
	const H = 1.6; // back wall height
	const T_ = 0.1; // wall thickness
	const shade = (hex: string, i: number, amount = 0.06): string =>
		'#' + new Color(hex).offsetHSL(0, 0, (hash01(i) - 0.5) * amount).getHexString();

	const libraryWall = '#3f6b57';
	const bedroomWall = '#c98f8f';
	const trim = '#efe4cc';

	const planks: Spec[] = [
		...Array.from({ length: 12 }, (_, i): Spec => ({
			at: [-2.5 + 0.125 + i * 0.25, 0, 0],
			size: [0.24, F, 5],
			color: shade('#c08a55', i),
			radius: 0.008
		})),
		...Array.from({ length: 20 }, (_, i): Spec => ({
			at: [1.5, 0, -2.5 + 0.125 + i * 0.25],
			size: [2, F, 0.24],
			color: shade('#d9b48a', i + 50),
			radius: 0.008
		}))
	];

	const walls: Spec[] = [
		{ at: [-2.5, 0, 0], size: [T_, H, 5.1], color: libraryWall },
		{ at: [-1, 0, -2.5], size: [3, H, T_], color: libraryWall },
		{ at: [0.85, 0, -2.5], size: [0.7, H, T_], color: bedroomWall },
		{ at: [2.2, 0, -2.5], size: [0.6, H, T_], color: bedroomWall },
		{ at: [1.55, 0, -2.5], size: [0.7, 0.55, T_], color: bedroomWall },
		{ at: [1.55, 1.25, -2.5], size: [0.7, 0.35, T_], color: bedroomWall },
		{ at: [1.55, 0.55, -2.43], size: [0.82, 0.04, 0.18], color: trim },
		{ at: [-2.5, H, 0], size: [0.16, 0.05, 5.16], color: trim },
		{ at: [0, H, -2.5], size: [5.16, 0.05, 0.16], color: trim },
		{ at: [0.5, 0, -1.45], size: [T_, 0.45, 2.1], color: trim },
		{ at: [0.5, 0, 1.45], size: [T_, 0.45, 2.1], color: trim },
		{ at: [2.5, 0, 0], size: [T_, 0.22, 5.1], color: '#b98b5e' },
		{ at: [0, 0, 2.5], size: [5.1, 0.22, T_], color: '#b98b5e' }
	];

	const bookColors = ['#8c2f39', '#2f5d8c', '#c9a227', '#3d7a4a', '#6b4c8c', '#d97b3f', '#e8dcc4'];
	const books: Spec[] = [0.17, 0.57, 0.97].flatMap((y, row) => {
		const out: Spec[] = [];
		let z = -2.3;
		for (let i = 0; z < -0.75; i++) {
			const k = row * 40 + i;
			const w = 0.06 + hash01(k) * 0.05;
			out.push({
				at: [-2.07, F + y, z + w / 2],
				size: [0.07, 0.24 + hash01(k + 7) * 0.1, w - 0.008],
				color: bookColors[Math.floor(hash01(k + 3) * bookColors.length)],
				radius: 0.008
			});
			z += w;
		}
		return out;
	});

	const wood = '#8a5a36';
	const furniture: Spec[] = [
		// library: bookshelf, rug, armchair, table and chairs, floor lamp, plant
		{ at: [-2.27, F, -1.5], size: [0.36, 1.25, 1.7], color: '#6e4428' },
		{ at: [-1, F, 0.5], size: [2, 0.025, 2.2], color: '#8e3434', radius: 0.01 },
		{ at: [-1, F + 0.004, 0.5], size: [1.7, 0.025, 1.9], color: '#c96b4a', radius: 0.01 },
		{ at: [-1.95, F, 1.6], size: [0.6, 0.28, 0.6], color: '#4f7a8c', radius: 0.06 },
		{ at: [-2.2, F, 1.6], size: [0.15, 0.68, 0.62], color: '#4f7a8c', radius: 0.05 },
		{ at: [-1.95, F, 1.33], size: [0.6, 0.45, 0.1], color: '#476e7f', radius: 0.04 },
		{ at: [-1.95, F, 1.87], size: [0.6, 0.45, 0.1], color: '#476e7f', radius: 0.04 },
		{ at: [-0.5, F + 0.44, -1], size: [0.85, 0.05, 0.85], color: wood },
		...[-1, 1].flatMap((sx) =>
			[-1, 1].map((sz): Spec => ({
				at: [-0.5 + sx * 0.34, F, -1 + sz * 0.34],
				size: [0.06, 0.44, 0.06],
				color: wood,
				radius: 0.01
			}))
		),
		{ at: [-1.15, F, -1], size: [0.34, 0.27, 0.34], color: '#6e4428' },
		{ at: [-1.3, F, -1], size: [0.06, 0.62, 0.34], color: '#6e4428' },
		{ at: [0.15, F, -1], size: [0.34, 0.27, 0.34], color: '#6e4428' },
		{ at: [0.3, F, -1], size: [0.06, 0.62, 0.34], color: '#6e4428' },
		{ at: [-2.1, F, 2.2], size: [0.24, 0.04, 0.24], color: '#2b2b2b' },
		{ at: [-2.1, F, 2.2], size: [0.05, 0.95, 0.05], color: '#2b2b2b', radius: 0.01 },
		{
			at: [-2.1, 0.86, 2.2],
			size: [0.34, 0.24, 0.34],
			color: '#f3e2c0',
			emissive: '#ffcf8a',
			glow: 1.4
		},
		{ at: [0.1, F, 2.1], size: [0.3, 0.28, 0.3], color: '#b5633b', radius: 0.06 },
		// bedroom: bed, nightstand and lamp, dresser, chair
		{ at: [1.25, F, -1.65], size: [0.86, 0.22, 1.6], color: '#a8744a' },
		{ at: [1.25, F, -2.4], size: [0.86, 0.62, 0.08], color: '#a8744a' },
		{ at: [1.25, F + 0.22, -1.62], size: [0.78, 0.1, 1.5], color: '#f3eee4', radius: 0.04 },
		{ at: [1.25, F + 0.27, -1.3], size: [0.84, 0.1, 1.0], color: '#5b7fb3', radius: 0.045 },
		{ at: [1.25, F + 0.32, -2.12], size: [0.55, 0.1, 0.26], color: '#ffffff', radius: 0.05 },
		{ at: [2.1, F, -2.15], size: [0.45, 0.4, 0.4], color: '#a8744a' },
		{
			at: [2.1, F + 0.4, -2.15],
			size: [0.14, 0.18, 0.14],
			color: '#f3e2c0',
			emissive: '#ffcf8a',
			glow: 1.2
		},
		{ at: [0.78, F, 1.6], size: [0.4, 0.55, 0.9], color: '#d9c7a6' },
		{ at: [2.0, F, 1.9], size: [0.34, 0.27, 0.34], color: '#7a8c4f' },
		{ at: [2.0, F, 2.05], size: [0.34, 0.62, 0.06], color: '#7a8c4f' }
	];
</script>

<!-- tabletop and the dollhouse base -->
<Block
	at={[0, -0.5, 0]}
	size={[120, 0.2, 120]}
	color="#3b2618"
	roughness={0.55}
	radius={0}
	cast={false}
/>
<Block at={[0, -0.3, 0]} size={[5.4, 0.3, 5.4]} color="#b98b5e" radius={0.05} />

{#each [...planks, ...walls, ...books, ...furniture] as b, i (i)}
	<Block
		at={b.at}
		size={b.size}
		color={b.color}
		radius={b.radius ?? 0.025}
		emissive={b.emissive}
		emissiveIntensity={b.glow ?? 0}
	/>
{/each}

<!-- round bedroom rug and plant foliage -->
<T.Mesh position={[1.6, F + 0.012, 0.6]} receiveShadow>
	<T.CylinderGeometry args={[0.7, 0.7, 0.025, 48]} />
	<T.MeshStandardMaterial color="#e0b84a" roughness={0.9} />
</T.Mesh>
{#each [[0.1, 0.48, 2.1, 0.2], [0.0, 0.62, 2.05, 0.14], [0.2, 0.58, 2.18, 0.13]] as [x, y, z, r], i (i)}
	<T.Mesh position={[x, y, z]} castShadow receiveShadow>
		<T.SphereGeometry args={[r, 20, 14]} />
		<T.MeshStandardMaterial color="#4f8a4a" roughness={0.8} />
	</T.Mesh>
{/each}

<!-- lamp lights -->
<T.PointLight
	position={[-2.1, 0.95, 2.2]}
	intensity={vibe.lamp.intensity}
	color={vibe.lamp.color}
	distance={3}
	decay={2}
/>
<T.PointLight
	position={[2.1, 0.62, -2.15]}
	intensity={vibe.lamp.intensity * 0.5}
	color={vibe.lamp.color}
	distance={2}
	decay={2}
/>

<Peg at={[-1.2, 0.3]} color="#2f6db3" />
<Peg at={[1.7, 0.5]} color="#d6a531" />
<Peg at={[-0.5, 1.7]} color="#8c3b6b" />
