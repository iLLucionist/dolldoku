<!-- @component SPIKE-002 (throwaway): the dollhouse floor (four rooms, furniture, peg dolls), its lamps, the board overlay (labels in three switchable styles, grid, hover marker, room tags) and the orbit-driven wall cutaway. -->
<script lang="ts">
	import { T, useTask, useThrelte } from '@threlte/core';
	import { onDestroy } from 'svelte';
	import {
		DirectionalLight,
		HemisphereLight,
		type Mesh,
		type Object3D,
		PointLight,
		type Camera,
		type OrthographicCamera,
		Plane,
		Raycaster,
		Spherical,
		Vector2,
		Vector3
	} from 'three';
	import {
		xray,
		gridUniforms,
		buildBoard,
		cellAt,
		cellName,
		overlay,
		placeLabels,
		updateCutaway
	} from './board.ts';
	import { buildHouse, depthOrder, disposeTree, F, roomAt } from './house.ts';
	import { THEME } from './themes.ts';
	import { disposeKit } from './kit.ts';
	import { mergeStatic, unifyMaterials } from './merge.ts';
	import { record, step } from './timing.ts';
	import { buildWorldLabels, disposeWorldLabels, highlightRim, placePlaques } from './labels.ts';
	import { view, vibe } from './vibe.svelte.ts';
	import { cursor, solids, towardCamera } from './cursor.ts';
	import { dirty, dirtySoon, houseHooks, legacy } from './frame.ts';
	import { acceleratedRaycast, MeshBVH } from 'three-mesh-bvh';

	const { camera, invalidate, renderer, scene } = useThrelte();
	record('script start (ms since navigation)', performance.now());
	const house = step('build house (geometry + canvas textures)', () => buildHouse(THEME.house));
	// one mesh per material for everything static (walls stay separate: they fade one by one)
	step('merge static meshes', () => {
		mergeStatic(
			house.root,
			house.walls.map((w) => w.pivot),
			!legacy
		);
		if (legacy) return;
		// inside each wall too (walls fade one by one, so each keeps its own merged meshes)
		for (const w of house.walls) {
			mergeStatic(w.content, []);
			w.mats = [];
			w.pivot.traverse((o) => {
				const m = o as Mesh;
				if (m.isMesh) w.mats.push(...[m.material].flat());
			});
		}
	});
	step('unify materials', () => unifyMaterials(house.root));
	// round 5: nearest first and the table last, so hidden pixels aren't shaded (PostFX calls it)
	let sortHouse: ((camera: Camera) => void) | undefined;
	if (!legacy)
		houseHooks.beforeRender = sortHouse = depthOrder(
			house.root,
			house.walls.map((w) => w.pivot)
		);
	// patch the x-ray wall shaders now, before the background compile (not during the first frame)
	updateCutaway(house.walls, 0.7, 0.7, 0.8, vibe.board.cutaway, vibe.board.fold, {
		angle: vibe.board.xrayAngle,
		min: vibe.board.xrayMin
	});
	const board = step('build board overlay', () => buildBoard(house.rooms));
	// The hand hovers over the house's solid meshes: give them a BVH (after the first frame, when idle)
	// so a hover raycast tests a few dozen triangles instead of all of them.
	$effect(() => {
		if (!view.ready || legacy) return;
		const id = requestIdleCallback(
			() =>
				step('hover BVH (after first frame)', () => {
					const walls = new Set<Object3D>(house.walls.map((w) => w.pivot));
					const inWall = (o: Object3D | null): boolean => !!o && (walls.has(o) || inWall(o.parent));
					solids.length = 0;
					house.root.traverse((o) => {
						const m = o as Mesh;
						if (!m.isMesh) return;
						m.geometry.boundsTree = new MeshBVH(m.geometry);
						m.raycast = acceleratedRaycast;
						if (!inWall(m)) solids.push(m);
					});
					// walls count while they are solid (lower and fold modes)
					for (const w of house.walls) solids.push(w.pivot);
					Object.assign(window, { __solids: solids }); // dev: for timing the hover raycast
				}),
			{ timeout: 2000 }
		);
		return () => cancelIdleCallback(id);
	});
	const world = step('build world labels', () =>
		buildWorldLabels(house.rooms, () => {
			dirty(); // the rim band and the plates still have glyphs in the house
			invalidate();
		})
	);
	// The plaques and the rim letters draw on top of everything (after the post chain), sharp; the
	// letters are still hidden by walls and furniture through the house's depth. The overlay scene
	// gets its own soft light and the same environment for the brass.
	const overlayLights = [
		new HemisphereLight('#fff4e0', '#6a4a33', 1.2),
		new DirectionalLight('#ffe2bd', 1.6)
	];
	overlayLights[1].position.set(4, 8, 6);
	overlay.add(world.letters, ...world.plaques.map((p) => p.group), ...overlayLights);
	overlay.environment = scene.environment;
	overlay.environmentIntensity = 0.8;
	const tagOf = new Map(board.tags.map((t) => [t.room, t.sprite]));
	const plaqueAt = (room: (typeof house.rooms)[number]): Vector3 =>
		tagOf.get(room)!.position.clone().setY(0.21);
	const ndc = new Vector3();

	/** Projects the label anchors to CSS pixels for the "screen" style. */
	const project = (): void => {
		const cam = camera.current;
		const w = renderer.domElement.clientWidth;
		const h = renderer.domElement.clientHeight;
		const at = (key: string, text: string, pos: Vector3, room: boolean, opacity: number) => {
			ndc.copy(pos).project(cam);
			return { key, text, x: ((ndc.x + 1) / 2) * w, y: ((1 - ndc.y) / 2) * h, room, opacity };
		};
		const b = vibe.board;
		view.screen = [
			...(b.labels
				? [...board.cols, ...board.rows].map((s, i) =>
						at(`c${i}`, i < 5 ? 'ABCDE'[i] : String(i - 4), s.position, false, s.material.opacity)
					)
				: []),
			...(b.tags
				? board.tags
						.filter((t) => !behind.includes(t.room))
						.map((t) => at(t.room.name, t.room.name, t.sprite.position, true, 1))
				: [])
		];
	};

	/** Rooms whose name would sit behind another room: at low camera angles their tags stack on the front ones. */
	let behind: (typeof house.rooms)[number][] = [];
	const findBehind = (dx: number, dz: number, phi: number): void => {
		behind = [];
		if (phi < 1.0) return;
		for (const t of board.tags) {
			const p = t.sprite.position;
			if (cellAt(p.x + dx * 0.6, p.z + dz * 0.6)) behind.push(t.room);
		}
	};
	/** Applies label-style and room-tag visibility to the badges and plaques. */
	const showTags = (): void => {
		const b = vibe.board;
		for (const t of board.tags)
			t.sprite.visible = b.labelStyle === 'badges' && b.tags && !behind.includes(t.room);
		for (const p of world.plaques)
			p.group.visible = b.labelStyle === 'world' && b.tags && !behind.includes(p.room);
	};

	const sph = new Spherical();
	const dir = new Vector3();
	let last = '';

	// Per frame: fold or lower the walls facing the camera and move the labels to the near edges.
	useTask(
		() => {
			const cam = camera.current;
			// from the camera's axes, not its position: panning moves the position
			const { phi } = towardCamera(cam, dir);
			sph.phi = phi;
			const [dx, dz] = [dir.x, dir.z];
			const b = vibe.board;
			const moving = updateCutaway(house.walls, dx, dz, Math.sin(sph.phi), b.cutaway, b.fold, {
				angle: b.xrayAngle,
				min: b.xrayMin
			});
			xray.uXRadius.value = b.xrayRadius;
			renderer.getDrawingBufferSize(xray.uXRes.value);
			const zoom = (cam as OrthographicCamera).zoom;
			const p = cam.position;
			const key =
				[dx, dz, b.tagHeight, zoom, p.x, p.y, p.z, sph.phi].map((v) => v.toFixed(3)).join() +
				`,${renderer.domElement.clientWidth}x${renderer.domElement.clientHeight}`;
			if (key !== last) {
				placeLabels(board, dx, dz, b.tagHeight);
				placePlaques(world, plaqueAt, dx, dz, sph.phi);
				findBehind(dx, dz, sph.phi);
				showTags();
				if (b.labelStyle === 'screen') project();
			}
			last = key;
			if (focusLight.intensity > 0 && focusLight.position.distanceTo(focusGoal) > 0.005) {
				focusLight.position.lerp(focusGoal, 0.3); // quick: each step redraws the house
				dirty();
				invalidate();
			}
			if (moving) {
				dirty(true);
				invalidate();
			}
		},
		{ autoInvalidate: false }
	);

	$effect(() => {
		const b = vibe.board;
		gridUniforms.uBase.value = b.grid;
		gridUniforms.uFocus.value = b.gridFocus;
		gridUniforms.uRadius.value = b.gridRadius;
		board.grid.visible = b.grid > 0 || b.gridFocus > 0;
		const badges = b.labelStyle === 'badges';
		for (const s of [...board.cols, ...board.rows]) s.visible = badges && b.labels;

		world.rim.visible = world.letters.visible = b.labelStyle === 'world' && b.labels;
		showTags();
		if (b.labelStyle !== 'screen') view.screen = [];
		last = '';
		void b.cutaway;
		void b.fold;
		void (b.xrayAngle + b.xrayMin + b.xrayRadius);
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
		// over the bookcase the board ignores the cursor (one redraw to close the x-ray hole)
		if (cursor.overShelf) {
			if (xray.uXOn.value) onleave();
			return;
		}
		ray.setFromCamera(ndc, camera.current);
		const cell = ray.ray.intersectPlane(floor, hit) ? cellAt(hit.x, hit.z) : null;
		board.marker.visible = !!cell;
		gridUniforms.uOn.value = cell ? 1 : 0;
		// x-ray hole: walls between the camera and the hovered floor point open up round the cursor
		// (in front of the board's center when the cursor isn't over the floor)
		xray.uXOn.value = 1;
		xray.uXCursor.value.set((ev.clientX - r.left) / r.width, 1 - (ev.clientY - r.top) / r.height);
		const focus = cell ? hit.clone() : new Vector3(0, F, 0);
		xray.uXDepth.value = -focus.applyMatrix4(camera.current.matrixWorldInverse).z;
		gridUniforms.uHover.value.set(hit.x, hit.z);
		// grid and marker are in the top layer (cheap); the x-ray hole is in the house's walls
		invalidate();
		if (vibe.board.cutaway === 'xray') dirtySoon(invalidate);
		if (cell) board.marker.position.set(cell[0] - 2, F + 0.03, cell[1] - 2);
		const room = cell ? roomAt(house.rooms, hit.x, hit.z) : undefined;
		if (room)
			focusGoal.set((room.x[0] + room.x[1]) / 2, vibe.focus.height, (room.z[0] + room.z[1]) / 2);
		// the hovered tile's column letter and row number light up on the rim (top layer: no house redraw)
		if (highlightRim(world, cell ? 'ABCDE'[cell[0]] : null, cell ? String(cell[1] + 1) : null))
			invalidate();
		const text = cell ? `${cellName(cell)} · ${room?.name.toLowerCase() ?? ''}` : '';
		if (text !== view.hover) {
			view.hover = text;
			invalidate();
		}
	};
	renderer.domElement.addEventListener('pointermove', onmove);
	/** The room-focus light: eases to the centre of the hovered room. */
	const focusLight = new PointLight('#ffc27a', 0, 3.2, 1.6);
	const focusGoal = new Vector3(-1, 1.1, -1);
	focusLight.position.copy(focusGoal);
	$effect(() => {
		focusLight.intensity = vibe.focus.intensity;
		focusLight.color.set(vibe.focus.color);
		focusGoal.y = vibe.focus.height;
		invalidate();
	});
	const onleave = (): void => {
		dirty();
		highlightRim(world, null, null);
		xray.uXOn.value = 0;
		gridUniforms.uOn.value = 0;
		board.marker.visible = false;
		view.hover = '';
		invalidate();
	};
	renderer.domElement.addEventListener('pointerleave', onleave);

	onDestroy(() => {
		renderer.domElement.removeEventListener('pointermove', onmove);
		renderer.domElement.removeEventListener('pointerleave', onleave);
		// (a hot reload mounts the new Room before this one goes: only clear our own sorter)
		if (houseHooks.beforeRender === sortHouse) houseHooks.beforeRender = undefined;
		disposeTree(house.root);
		disposeTree(board.root);
		for (const s of [...board.cols, ...board.rows, ...board.tags.map((t) => t.sprite)]) {
			s.material.map?.dispose();
			s.material.dispose();
		}
		overlay.clear();
		disposeWorldLabels(world);
		view.screen = [];
		disposeKit();
	});
</script>

<T is={house.root} />
<T is={world.root} />

<!-- the room-focus light: warm, over the hovered room (gaslight mood) -->
<T is={focusLight} />

{#each house.lamps as l, i (i)}
	<T.PointLight
		position={l.at}
		intensity={vibe.lamp.intensity * l.scale}
		color={l.color ?? vibe.lamp.color}
		distance={l.distance * vibe.lamp.reach}
		decay={2}
	/>
{/each}
