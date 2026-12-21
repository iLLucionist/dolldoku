<!-- @component SPIKE-002 (throwaway): the dollhouse floor (four rooms, furniture, peg dolls), its lamps, the board overlay (labels, grid, hover marker, room tags) and the orbit-driven wall cutaway. -->
<script lang="ts">
	import { T, useTask, useThrelte } from '@threlte/core';
	import { onDestroy } from 'svelte';
	import { Plane, Raycaster, Spherical, Vector2, Vector3, type MeshBasicMaterial } from 'three';
	import { buildBoard, cellAt, cellName, overlay, placeLabels, updateCutaway } from './board.ts';
	import { buildHouse, disposeTree, F, roomAt } from './house.ts';
	import { disposeKit } from './kit.ts';
	import { view, vibe } from './vibe.svelte.ts';

	const { camera, invalidate, renderer } = useThrelte();
	const house = buildHouse();
	const board = buildBoard(house.rooms);

	const sph = new Spherical();
	const dir = new Vector3();
	let last = '';

	// Per frame: fold or lower the walls facing the camera and move the labels to the near edges.
	useTask(
		() => {
			const cam = camera.current;
			dir.copy(cam.position).sub(new Vector3(0, 0.3, 0));
			sph.setFromVector3(dir);
			const h = Math.hypot(dir.x, dir.z) || 1;
			const [dx, dz] = [dir.x / h, dir.z / h];
			const b = vibe.board;
			const moving = updateCutaway(house.walls, dx, dz, Math.sin(sph.phi), b.cutaway, b.fold);
			const key = `${dx.toFixed(3)},${dz.toFixed(3)},${b.tagHeight}`;
			if (key !== last) placeLabels(board, dx, dz, b.tagHeight);
			last = key;
			if (moving) invalidate();
		},
		{ autoInvalidate: false }
	);

	$effect(() => {
		const b = vibe.board;
		(board.grid.material as MeshBasicMaterial).opacity = b.grid;
		board.grid.visible = b.grid > 0;
		for (const s of [...board.cols, ...board.rows]) s.visible = b.labels;
		for (const t of board.tags) t.sprite.visible = b.tags;
		last = '';
		void b.cutaway;
		void b.fold;
		invalidate();
	});

	// Hover: highlight the cell under the pointer (SimCity-style) and report it in the toolbar.
	const ray = new Raycaster();
	const floor = new Plane(new Vector3(0, 1, 0), -F);
	const hit = new Vector3();
	const onmove = (ev: PointerEvent): void => {
		const r = renderer.domElement.getBoundingClientRect();
		const ndc = new Vector2(
			((ev.clientX - r.left) / r.width) * 2 - 1,
			-((ev.clientY - r.top) / r.height) * 2 + 1
		);
		ray.setFromCamera(ndc, camera.current);
		const cell = ray.ray.intersectPlane(floor, hit) ? cellAt(hit.x, hit.z) : null;
		board.marker.visible = !!cell;
		if (cell) board.marker.position.set(cell[0] - 2, F + 0.03, cell[1] - 2);
		const text = cell
			? `${cellName(cell)} · ${roomAt(house.rooms, hit.x, hit.z)?.name.toLowerCase() ?? ''}`
			: '';
		if (text !== view.hover) {
			view.hover = text;
			invalidate();
		}
	};
	renderer.domElement.addEventListener('pointermove', onmove);

	onDestroy(() => {
		renderer.domElement.removeEventListener('pointermove', onmove);
		disposeTree(house.root);
		disposeTree(board.root);
		for (const s of [...board.cols, ...board.rows, ...board.tags.map((t) => t.sprite)]) {
			s.material.map?.dispose();
			s.material.dispose();
		}
		overlay.clear();
		disposeKit();
	});
</script>

<T is={house.root} />
<T is={board.root} />

{#each house.lamps as l, i (i)}
	<T.PointLight
		position={l.at}
		intensity={vibe.lamp.intensity * l.scale}
		color={l.color ?? vibe.lamp.color}
		distance={l.distance}
		decay={2}
	/>
{/each}
