<!-- @component SPIKE-003 (throwaway): first-person walk mode. F (or the toolbar button) drops a perspective camera to a doll's eye height inside the house; WASD walks with collision against the house's walls, furniture footprints (or blocked cells) and the dolls; the mouse looks round (pointer lock, or drag where it isn't available). A centre ray names what the crosshair points at; E or a click opens the inspect view. F again (or Esc while unlocked) goes back to the orbit view, camera and knobs restored. SPIKE-005: a click (or E) on a doll picks it up and holds it at the lower right (walk-hold.ts); the crosshair then names the cell it would go on, a click puts it there, Q (or Esc when unlocked) back on the shelf; X switches how it gets to the hand (shrink or none). -->
<script lang="ts">
	import { useTask, useThrelte } from '@threlte/core';
	import { onDestroy } from 'svelte';
	import {
		Box3,
		type Camera,
		type Color,
		type Mesh,
		type Object3D,
		PerspectiveCamera,
		MathUtils,
		type OrthographicCamera,
		Plane,
		Quaternion,
		Raycaster,
		type Texture,
		Vector2,
		Vector3
	} from 'three';
	import { acceleratedRaycast, MeshBVH } from 'three-mesh-bvh';
	import { F, houseItems, houseShape } from './house.ts';
	import { buildCeilings } from './walk-ceiling.ts';
	import { ROSTER, THEME } from './themes.ts';
	import { solids, topLayer } from './cursor.ts';
	import { dirty } from './frame.ts';
	import { cast, castActions, vibe } from './vibe.svelte.ts';
	import { cellAt, cellName, overlay } from './board.ts';
	import { handScene } from './toplayer.ts';
	import { towardCamera } from './cursor.ts';
	import { buildHold, GRIP, HOLD, wallDistance } from './walk-hold.ts';
	import { portraits } from './walk-portraits.ts';
	import { IDLE_LAYER } from './idle.ts';
	import { blockedCells, footprint, slide, STEP, type Rect } from './walk-collide.ts';
	import { itemInfo, type ItemInfo } from './walk-names.ts';
	import {
		inspected,
		peekJournal,
		walk,
		walkActions,
		walkMap,
		type Pointed
	} from './walk-state.svelte.ts';
	import { search, searchActions } from './search-state.svelte.ts';

	const { camera, renderer, scene, invalidate, size } = useThrelte();
	const cam = new PerspectiveCamera(62, 16 / 9, 0.01, 200);
	cam.name = 'walk';

	/** Walker position on the floor, heading and pitch (radians). */
	let pos: [number, number] = [-1.0, -1.05];
	let yaw = Math.atan2(-1.02, 1.39);
	let pitch = 0.05;
	const RADIUS = 0.08;
	// eslint-disable-next-line svelte/prefer-svelte-reactivity -- read every frame, never rendered
	const keys = new Set<string>();

	type Item = { object: Object3D; box: Box3; info: ItemInfo };
	let items: Item[] = [];
	let rects: Rect[] = [];
	let cells: Rect[] = [];
	let dolls: Object3D[] = [];
	let saved: null | {
		cam: Camera;
		tilt: typeof vibe.tilt;
		rim: number;
		ao: typeof vibe.ao;
		board: typeof vibe.board;
		shelf: typeof topLayer.shelf;
		bg: Color | Texture | null;
	} = null;

	/** Prepares the pieces once: bounds, names, collision footprints, a BVH for picking. */
	const prepare = (): void => {
		if (items.length) return;
		items = houseItems.map((object) => {
			object.updateMatrixWorld(true);
			const box = new Box3().setFromObject(object);
			object.traverse((o) => {
				const m = o as Mesh;
				if (!m.isMesh || m.geometry.boundsTree) return;
				m.geometry.boundsTree = new MeshBVH(m.geometry);
				m.raycast = acceleratedRaycast;
			});
			return { object, box, info: itemInfo(THEME.id, object.position, box) };
		});
		// blocking: standing on the floor, taller than a step, smaller than a room (not the snow rim)
		rects = items
			.filter(({ box }) => {
				const w = box.max.x - box.min.x;
				const d = box.max.z - box.min.z;
				return box.min.y < F + 0.06 && box.max.y - F > STEP && w < 2.2 && d < 2.2;
			})
			.map(({ box }) => footprint(box));
		cells = blockedCells(rects);
		walkMap.rects = rects;
		Object.assign(window, {
			__walkItems: items.map((i) => ({
				name: i.info.name,
				at: [i.object.position.x, i.object.position.y, i.object.position.z].map(
					(v) => +v.toFixed(3)
				)
			}))
		});
	};

	/** The dolls standing on the board (Cast's, in the main scene). */
	const findDolls = (): Object3D[] => {
		const ids = new Set(ROSTER.map((s) => s.id));
		const out: Object3D[] = [];
		scene.traverse((o) => {
			if (typeof o.userData.id === 'string' && ids.has(o.userData.id)) out.push(o);
		});
		return out;
	};

	const applyBlur = (): void => {
		if (!saved) return;
		Object.assign(
			vibe.tilt,
			walk.blur === 'off'
				? { focusArea: 2, feather: 0.3 } // the band covers the whole screen: no blur
				: { focusArea: 0.62, feather: 0.55, offset: 0.08 }
		);
	};
	/** The theme's ceilings (or the garden's sky), built when first needed and again when the mood changes. */
	let ceil: ReturnType<typeof buildCeilings> | null = null;
	let ceilNight = false;
	const showCeilings = (on: boolean): void => {
		const night = vibe.mood === 'gaslight';
		if (on && (!ceil || ceilNight !== night)) {
			if (ceil) {
				scene.remove(ceil.group);
				ceil.dispose();
			}
			ceil = buildCeilings(THEME.id, houseShape.rooms, houseShape, night);
			ceilNight = night;
			scene.add(ceil.group);
		}
		if (ceil) ceil.group.visible = on;
	};
	$effect(() => {
		void vibe.mood;
		if (walk.on) applySky();
	});
	/**
	 * SPIKE-004 round 4: ambient occlusion for eye height. The board view's reach (0.35 units, at half
	 * resolution) is small seen from above but as tall as a bed post up close, where its darkening
	 * spreads onto the wall behind as a shifted ghost. Even at a quarter of the reach and full resolution
	 * the owner still saw ghosts (gone with it off), so it is off while walking; O tries the close-up one.
	 */
	const applyAo = (): void => {
		if (!saved) return;
		Object.assign(
			vibe.ao,
			walk.ao === 'off'
				? { mode: 'off' }
				: { mode: saved.ao.mode, radius: 0.09, intensity: 1.6, halfRes: false }
		);
		dirty();
		invalidate();
	};
	const applySky = (): void => {
		if (!saved) return;
		showCeilings(walk.sky === 'ceiling');
		scene.background = walk.sky === 'room' ? scene.environment : saved.bg;
		scene.backgroundIntensity = 0.55;
		scene.backgroundBlurriness = 0.25;
		dirty();
		invalidate();
	};

	// SPIKE-004 round 3: the flight between the board view and the eye. A long lens framing exactly what
	// the orthographic board view shows swoops down while it widens to the walk's 62°, and back out.
	type Pose = { pos: Vector3; quat: Quaternion };
	type BoardPose = { target: Vector3; dir: Vector3; quat: Quaternion; height: number };
	let fly: null | { t0: number; from: BoardPose; eye: Pose; out: boolean; done: () => void } = null;
	const FLY_MS = 1100;
	const LONG = MathUtils.degToRad(5);
	const WIDE = MathUtils.degToRad(62);
	const AHEAD = 1;
	const clampIn = (v: number): number => Math.max(-2.3, Math.min(2.3, v));
	/** The board view's look: the floor point at its centre, its direction, its frame height. */
	const boardPose = (c: Camera): BoardPose => {
		c.updateMatrixWorld();
		const e = c.matrixWorld.elements;
		const dir = new Vector3(-e[8], -e[9], -e[10]).normalize();
		const pos = new Vector3().setFromMatrixPosition(c.matrixWorld);
		const target = pos.clone().addScaledVector(dir, (pos.y - F) / Math.max(1e-3, -dir.y));
		const o = c as OrthographicCamera;
		const height = o.isOrthographicCamera ? (o.top - o.bottom) / o.zoom : 7.8;
		return { target, dir, quat: new Quaternion().setFromRotationMatrix(c.matrixWorld), height };
	};
	const fwd = new Vector3();
	/** The flight's camera at `k` (0: the board view, 1: the eye). */
	const flyAt = (from: BoardPose, eye: Pose, k: number): void => {
		const quat = from.quat.clone().slerp(eye.quat, k);
		const lens = Math.exp(
			MathUtils.lerp(Math.log(Math.tan(LONG / 2)), Math.log(Math.tan(WIDE / 2)), k)
		);
		const h1 = 2 * AHEAD * Math.tan(WIDE / 2);
		const height = Math.exp(MathUtils.lerp(Math.log(from.height), Math.log(h1), k));
		const dist = height / 2 / lens;
		const ahead = eye.pos
			.clone()
			.add(fwd.set(0, 0, -1).applyQuaternion(eye.quat).multiplyScalar(AHEAD));
		const target = from.target.clone().lerp(ahead, k);
		fwd.set(0, 0, -1).applyQuaternion(quat);
		cam.position.copy(target).addScaledVector(fwd, -dist);
		cam.quaternion.copy(quat);
		cam.fov = MathUtils.radToDeg(2 * Math.atan(lens));
		cam.near = Math.max(0.01, dist * 0.02); // far away, a near plane at 1 cm would starve the depth
		const w = size.current.width || innerWidth;
		const h = size.current.height || innerHeight;
		cam.aspect = w / h;
		cam.updateProjectionMatrix();
		cam.updateMatrixWorld();
	};

	const enter = (): void => {
		if (walk.on || fly) return;
		prepare();
		dolls = findDolls();
		// SPIKE-007: the quick picker's portraits, once per page (a theme switch reloads it)
		if (!Object.keys(walk.portraits).length) walk.portraits = portraits(dolls);
		// a doll's eye: 90% of a standing doll's height (the dolls are about twice furniture scale)
		const standing = dolls.find((d) => d.visible);
		if (standing) {
			const h = new Box3().setFromObject(standing).max.y - F;
			if (h > 0.05) walk.dollEye = +(h * 0.9).toFixed(2);
		}
		saved = {
			cam: camera.current,
			tilt: { ...vibe.tilt },
			rim: vibe.rim.intensity,
			ao: { ...vibe.ao },
			board: { ...vibe.board },
			shelf: topLayer.shelf,
			bg: scene.background
		};
		// the hand and the hover marker let go (they think the pointer left the canvas)
		renderer.domElement.dispatchEvent(new PointerEvent('pointerleave'));
		cast.hover = null;
		// (the cutaway and the ceilings change once landed: from above they'd hide the room)
		Object.assign(vibe.board, { labels: false, tags: false, grid: 0, gridFocus: 0 });
		topLayer.shelf = null;
		applyBlur();
		// SPIKE-004 round 3: land where the board view looks, facing the way it faces, and fly there
		const from = boardPose(saved.cam);
		pos = slide([clampIn(from.target.x), clampIn(from.target.z)], 0, 0, RADIUS, rects);
		yaw = Math.atan2(-from.dir.x, -from.dir.z);
		pitch = -0.12;
		place();
		const eye = { pos: cam.position.clone(), quat: cam.quaternion.clone() };
		camera.set(cam);
		walk.on = true;
		lock(); // (inside the key press: a lock asked for after the flight would be refused)
		fly = {
			t0: performance.now(),
			from,
			eye,
			out: false,
			done: () => {
				vibe.board.cutaway = 'off';
				// SPIKE-004 round 4: the shadowless rim light (a back light for silhouettes from above)
				// lights floors and shelves through walls up close: off while walking
				vibe.rim.intensity = 0;
				walk.lookHint = true;
				applyAo();
				applySky();
			}
		};
		dirty(true);
		invalidate();
	};

	/** Back to the board view, where it was left. */
	const finishExit = (): void => {
		if (!saved) return;
		Object.assign(vibe.tilt, saved.tilt);
		Object.assign(vibe.board, saved.board);
		vibe.rim.intensity = saved.rim;
		Object.assign(vibe.ao, saved.ao);
		topLayer.shelf = saved.shelf;
		scene.background = saved.bg;
		showCeilings(false);
		camera.set(saved.cam);
		cam.fov = 62;
		cam.near = 0.01;
		cam.updateProjectionMatrix();
		saved = null;
		fly = null;
		walk.on = false;
		walk.pointed = null;
		keys.clear();
		dirty(true);
		invalidate();
	};

	/** Leaves the walk: round 3 rises out to the board view first (`now`: at once). */
	const exit = (now = false): void => {
		if (!walk.on || !saved || (fly && !now)) return;
		closeInspect();
		unhold();
		if (document.pointerLockElement) document.exitPointerLock();
		if (now) return finishExit();
		// the ceilings go and the walls open first, so the house opens up as the camera rises
		showCeilings(false);
		scene.background = saved.bg;
		vibe.board.cutaway = saved.board.cutaway;
		walk.pointed = null;
		fly = {
			t0: performance.now(),
			from: boardPose(saved.cam),
			eye: { pos: cam.position.clone(), quat: cam.quaternion.clone() },
			out: true,
			done: finishExit
		};
		dirty(true);
		invalidate();
	};

	const lock = (): void => {
		const el = renderer.domElement;
		try {
			const p = el.requestPointerLock() as unknown as Promise<void> | undefined;
			p?.catch?.(() => {}); // no lock here (embedded browsers): drag to look instead
		} catch {
			/* drag to look */
		}
	};
	/** When the lock was last lost: the Esc that released it may also arrive as a key press. */
	let unlockedAt = 0;
	const onlockchange = (): void => {
		const was = walk.locked;
		walk.locked = document.pointerLockElement === renderer.domElement;
		if (was && !walk.locked) unlockedAt = performance.now();
		// Esc while inspecting: the browser lets go of the mouse; take it as 'back'
		if (was && !walk.locked && walk.inspecting) closeInspect();
	};
	// the system cursor shows over the view whenever the mouse isn't locked (the page hides it for the hand)
	$effect(() => {
		const st = renderer.domElement.style;
		if (walk.on && !walk.locked && !walk.inspecting)
			st.setProperty('cursor', 'crosshair', 'important');
		else st.removeProperty('cursor');
	});

	const place = (): void => {
		cam.position.set(pos[0], F + walk.eye, pos[1]);
		cam.rotation.set(pitch, yaw, 0, 'YXZ');
		const w = size.current.width || innerWidth;
		const h = size.current.height || innerHeight;
		if (Math.abs(cam.aspect - w / h) > 1e-4) {
			cam.aspect = w / h;
			cam.updateProjectionMatrix();
		}
		cam.updateMatrixWorld();
	};

	// Picking: what the centre of the screen points at.
	const ray = new Raycaster();
	ray.firstHitOnly = true;
	ray.layers.enable(IDLE_LAYER); // SPIKE-005: an idling doll can still be pointed at and picked up
	const centre = new Vector2(0, 0);
	const REACH = 3;
	let current: Pointed | null = null;

	const pick = (): Pointed | null => {
		if (walk.holding) return null; // SPIKE-005: holding a doll, the crosshair aims at a cell instead
		ray.setFromCamera(centre, cam);
		ray.far = REACH;
		// the nearest house surface (walls included) hides whatever stands behind it
		const wall = solids.length ? ray.intersectObjects(solids, true)[0] : undefined;
		const limit = (wall?.distance ?? REACH) + 0.02;
		// SPIKE-004 round 2: only the clue papers and what holds them (the desk drawer) are searchable;
		// the furniture's name tables no longer pick (a paper on a cushion pokes through a little)
		const paper = searchActions.pickRay?.(ray);
		if (paper && paper.distance <= limit + 0.05)
			return {
				name: paper.name,
				kind: paper.kind,
				line: '',
				object: paper.object,
				distance: paper.distance,
				search: paper.id
			};
		const doll = ray.intersectObjects(
			dolls.filter((d) => d.visible),
			true
		)[0];
		if (doll && doll.distance <= limit) {
			let o: Object3D | null = doll.object;
			while (o && typeof o.userData.id !== 'string') o = o.parent;
			const s = ROSTER.find((r) => r.id === o?.userData.id);
			if (o && s) {
				const at = cast.placed[s.id];
				return {
					name: s.name,
					kind: `suspect · ${s.role}`,
					line: `${s.name}, ${s.role}.`,
					state: at ? `Standing on ${'ABCDE'[at[0]]}${at[1] + 1}.` : undefined,
					object: o,
					distance: doll.distance,
					doll: s.id
				};
			}
		}
		return null;
	};

	const updatePick = (): void => {
		current = pick();
		if (walk.holding) updateAim();
		const next = current
			? {
					name: current.name,
					kind: current.kind,
					distance: +current.distance.toFixed(2),
					search: current.search,
					doll: current.doll
				}
			: null;
		if (JSON.stringify(next) !== JSON.stringify(walk.pointed)) walk.pointed = next;
	};

	const inspect = (): void => {
		if (walk.holding) return putDown();
		if (!current) return;
		if (current.doll) return pickUp(current.doll); // SPIKE-005: a doll is picked up, not inspected
		if (current.search) {
			// the search's own inspect view (turn it over, the journal); the mouse stays locked
			keys.clear();
			searchActions.openId?.(current.search);
			return;
		}
		inspected.current = current;
		walk.inspecting = {
			name: current.name,
			kind: current.kind,
			line: current.line,
			state: current.state,
			glow: current.glow,
			steam: current.steam
		};
		keys.clear();
		// the mouse stays locked: moving it turns the piece, a click goes back
	};
	const closeInspect = (): void => {
		walk.inspecting = null;
		inspected.current = null;
	};

	// SPIKE-005: holding a doll. A click (or E) on a doll on the board picks it up; the crosshair then
	// aims at a cell on the floor; a click (or E) puts it there, Q (or Esc when unlocked) back on the shelf.
	const hold = buildHold(handScene, overlay);
	const UP = new Vector3(0, 1, 0);
	const floorPlane = new Plane(new Vector3(0, 1, 0), -F);
	const floorHit = new Vector3();
	/** The cell the held doll came from (it goes back there when the walk ends). */
	let heldFrom: [number, number] | null = null;
	let heldColor = '#ffffff';
	let aimCell: [number, number] | null = null;
	let aimOk = false;

	/** The cell the crosshair aims at while holding, and the prompt for it. */
	const updateAim = (): void => {
		const h = walk.holding;
		aimCell = null;
		aimOk = false;
		let text: string | null = null;
		if (h) {
			ray.setFromCamera(centre, cam);
			ray.far = 50;
			if (ray.ray.intersectPlane(floorPlane, floorHit)) {
				// furniture in front of the floor: aim at the cell it stands on; a wall: nowhere
				const solid = solids.length ? ray.intersectObjects(solids, true)[0] : undefined;
				const floorDist = ray.ray.origin.distanceTo(floorHit);
				const hitsFirst = solid && solid.distance < floorDist - 0.03;
				const p = hitsFirst ? solid.point.clone() : floorHit;
				// the side of a piece: step into it, so the cell is the one it stands on
				if (hitsFirst && solid.face) {
					const n = solid.face.normal.clone().transformDirection(solid.object.matrixWorld);
					if (Math.abs(n.y) < 0.5) p.addScaledVector(n.setY(0).normalize(), -0.06);
				}
				const d = hitsFirst ? solid.distance : floorDist;
				const wall = p.y > F + 0.1 && wallDistance(p.x, p.z) < 0.07;
				const cell = wall ? null : cellAt(p.x, p.z);
				if (cell) {
					aimCell = cell;
					const name = cellName(cell);
					const other = ROSTER.find((s) => {
						const at = cast.placed[s.id];
						return s.id !== h.id && at && at[0] === cell[0] && at[1] === cell[1];
					});
					// (a doll dropped onto the walker would swallow the camera)
					const onMe = Math.hypot(cell[0] - 2 - pos[0], cell[1] - 2 - pos[1]) < RADIUS + 0.3;
					if (d > HOLD.reach) text = `${name} is too far`;
					else if (other) text = `${other.name} stands on ${name}`;
					else if (onMe) text = `Step aside to put ${h.name} on ${name}`;
					else {
						text = `Click to put ${h.name} on ${name}`;
						aimOk = true;
					}
				}
			}
		}
		const next = text ? { text, ok: aimOk } : null;
		if (JSON.stringify(next) !== JSON.stringify(walk.aim)) walk.aim = next;
		// SPIKE-007: the minimap's highlighted cell
		if (JSON.stringify(aimCell) !== JSON.stringify(walk.aimCell))
			walk.aimCell = aimCell ? [aimCell[0], aimCell[1]] : null;
	};

	/** SPIKE-007: the minimap follows the walker (only when it moved or turned enough to show). */
	const track = (): void => {
		const dx = -Math.sin(yaw);
		const dz = -Math.cos(yaw);
		const m = walk.me;
		if (
			Math.abs(m.x - pos[0]) + Math.abs(m.z - pos[1]) > 0.01 ||
			Math.abs(m.dx - dx) + Math.abs(m.dz - dz) > 0.02
		)
			walk.me = { x: pos[0], z: pos[1], dx, dz };
	};

	/**
	 * SPIKE-007: the quick picker. Takes a doll that is still on the shelf straight into the hand: it
	 * rises into view as the hand closes on it. A doll already held goes back to the shelf first.
	 */
	const take = (id: string): void => {
		if (walk.holding?.id === id || cast.placed[id]) return;
		if (!walk.holding && hold.busy()) return; // the last one is still on its way down
		const s = ROSTER.find((r) => r.id === id);
		const o = dolls.find((d) => d.userData.id === id);
		if (!s || !o) return;
		if (walk.holding) {
			// a doll lifted off the board goes to the shelf, as Q does
			hold.clear();
			walk.holding = null;
		}
		heldFrom = null;
		heldColor = s.color;
		castActions.lift?.(id);
		hold.take(o, 'shelf', cam);
		walk.holding = { id, name: s.name };
		walk.pointed = null;
		current = null;
		updateAim();
		invalidate();
	};
	walkActions.take = take;

	/** SPIKE-007: the wheel cycles the hand through the dolls still on the shelf (one step per notch). */
	let lastWheel = 0;
	const cycle = (dir: number): void => {
		const now = performance.now();
		if (now - lastWheel < 140) return;
		lastWheel = now;
		const ids = ROSTER.map((s) => s.id).filter((id) => !cast.placed[id]);
		if (!ids.length) return;
		const at = walk.holding ? ids.indexOf(walk.holding.id) : dir > 0 ? -1 : 0;
		const next = ids[(at + dir + ids.length) % ids.length];
		if (next !== walk.holding?.id) take(next);
	};

	/** Picks a doll up off the board into the hand. */
	const pickUp = (id: string): void => {
		const s = ROSTER.find((r) => r.id === id);
		const o = dolls.find((d) => d.userData.id === id);
		const at = cast.placed[id];
		// (not while the last one is still on its way down: it would never land)
		if (!s || !o || !at || walk.holding || hold.busy()) return;
		heldFrom = [at[0], at[1]];
		heldColor = s.color;
		castActions.lift?.(id);
		hold.take(o, walk.holdScale, cam);
		walk.holding = { id, name: s.name };
		walk.pointed = null;
		current = null;
		updateAim();
		invalidate();
	};

	/** Puts the held doll on the aimed cell (if it can go there). */
	const putDown = (): void => {
		const h = walk.holding;
		if (!h || !aimOk || !aimCell) return;
		const cell = aimCell;
		const { dir } = towardCamera(cam, new Vector3());
		const face = new Quaternion().setFromAxisAngle(UP, Math.atan2(dir.x, dir.z));
		hold.put(new Vector3(cell[0] - 2, F, cell[1] - 2), face, walk.holdScale, (from) =>
			castActions.land?.(h.id, cell, from)
		);
		walk.holding = null;
		walk.aim = null;
		walk.aimCell = null;
		heldFrom = null;
		invalidate();
	};

	/** Puts the held doll back on the shelf. */
	const stow = (): void => {
		if (!walk.holding) return;
		hold.stow(walk.holdScale, cam);
		walk.holding = null;
		walk.aim = null;
		walk.aimCell = null;
		heldFrom = null;
		invalidate();
	};

	/** Leaving the walk with a doll in hand: it goes back to where it stood. */
	const unhold = (): void => {
		const h = walk.holding;
		if (h && heldFrom) cast.placed[h.id] = heldFrom;
		hold.clear();
		walk.holding = null;
		walk.aim = null;
		walk.aimCell = null;
		heldFrom = null;
		hold.mark(null, heldColor, false, 0);
	};

	let lastPick = 0;
	useTask(
		(delta) => {
			if (!walk.on) return;
			if (fly) {
				const f = fly;
				const t = Math.min(1, (performance.now() - f.t0) / FLY_MS);
				const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
				flyAt(f.from, f.eye, f.out ? 1 - e : e);
				dirty();
				invalidate();
				if (t >= 1) {
					fly = null;
					if (!f.out) {
						cam.near = 0.01;
						place();
					}
					f.done();
				}
				return;
			}
			const dt = Math.min(delta, 0.05);
			let moving = false;
			if (keys.size && !walk.inspecting) {
				const fw =
					(keys.has('w') || keys.has('arrowup') ? 1 : 0) -
					(keys.has('s') || keys.has('arrowdown') ? 1 : 0);
				const st =
					(keys.has('d') || keys.has('arrowright') ? 1 : 0) -
					(keys.has('a') || keys.has('arrowleft') ? 1 : 0);
				if (fw || st) {
					const speed = (keys.has('shift') ? 1.7 : 0.95) * dt;
					const n = Math.hypot(fw, st);
					const sx = -Math.sin(yaw),
						sz = -Math.cos(yaw);
					const dx = ((sx * fw - sz * st) / n) * speed;
					const dz = ((sz * fw + sx * st) / n) * speed;
					const others = dolls
						.filter((d) => d.visible)
						.map((d) => ({ x: d.position.x, z: d.position.z, r: 0.12 }));
					pos = slide(pos, dx, dz, RADIUS, walk.collide === 'grid' ? cells : rects, others);
					moving = true;
				}
			}
			place();
			const now = performance.now();
			if (moving || looked || now - lastPick > 250) {
				updatePick();
				lastPick = now;
				looked = false;
			}
			track();
			// SPIKE-005: the held doll (bob, sway, flights) and the pulsing marker on the aimed cell
			const held = hold.update(cam, dt, moving);
			hold.mark(walk.holding ? aimCell : null, heldColor, aimOk, now / 1000);
			if (moving || held) invalidate();
		},
		{ autoInvalidate: false }
	);

	// Mouse look: relative motion under pointer lock, or a drag without it.
	let looked = false;
	let drag: { x: number; y: number; moved: number } | null = null;
	const look = (mx: number, my: number): void => {
		if (fly) return;
		if (walk.lookHint) walk.lookHint = false;
		yaw -= mx * 0.0024;
		pitch = Math.max(-1.5, Math.min(1.5, pitch - my * 0.0024));
		hold.nudge(mx, my);
		looked = true;
		place();
		invalidate();
	};
	const onmouse = (e: MouseEvent): void => {
		if (!walk.on) return;
		if (search.inspecting) {
			if (walk.locked) searchActions.inspectTurn?.(e.movementX, e.movementY);
			return;
		}
		if (walk.inspecting) {
			if (walk.locked) walkActions.inspectTurn?.(e.movementX, e.movementY);
			return;
		}
		if (walk.locked) look(e.movementX, e.movementY);
	};
	/** Is this event on the 3D view (not on the HUD or the page's buttons)? */
	const onCanvas = (e: Event): boolean => {
		const wrap = renderer.domElement.parentElement;
		return (
			e.target instanceof Node && (e.target === renderer.domElement || !!wrap?.contains(e.target))
		);
	};
	// While walking, the orbit controls, the hand, the board hover and the bookcase never see the pointer.
	const onpointer = (e: PointerEvent): void => {
		if (!walk.on || !onCanvas(e)) return;
		e.stopImmediatePropagation();
		if (search.inspecting || search.journal) {
			// locked: a click puts the paper back (the journal needs the cursor: it unlocks)
			if (walk.locked && e.type === 'pointerdown' && e.button === 0 && search.inspecting)
				searchActions.closeInspect?.();
			return;
		}
		if (walk.inspecting) {
			// locked: a click on the view goes back (no cursor for the Back button)
			if (walk.locked && e.type === 'pointerdown' && e.button === 0) closeInspect();
			return;
		}
		if (e.type === 'pointerdown') {
			drag = { x: e.clientX, y: e.clientY, moved: 0 };
			if (!walk.locked) lock();
		} else if (e.type === 'pointermove' && drag && !walk.locked) {
			drag.moved += Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y);
			look(e.clientX - drag.x, e.clientY - drag.y);
			drag.x = e.clientX;
			drag.y = e.clientY;
		} else if (e.type === 'pointermove' && !drag && !walk.locked) {
			// SPIKE-004 round 4: free look without a lock (Firefox refuses one asked for from the F key):
			// moving the mouse turns the view; a click still locks it for turning without limits
			look(e.movementX, e.movementY);
		} else if (e.type === 'pointerup') {
			// a click (not a drag) on something opens it (or picks the doll up, or puts the held one down)
			if (drag && drag.moved < 6 && (current || walk.holding)) inspect();
			drag = null;
		}
	};
	const swallow = (e: Event): void => {
		if (walk.on && onCanvas(e)) {
			if (e.type === 'wheel' && search.inspecting && walk.locked)
				searchActions.inspectZoom?.((e as WheelEvent).deltaY);
			else if (e.type === 'wheel' && walk.inspecting && walk.locked)
				walkActions.inspectZoom?.((e as WheelEvent).deltaY);
			// SPIKE-007: otherwise the wheel cycles the hand through the dolls still on the shelf
			else if (e.type === 'wheel' && !search.inspecting && !walk.inspecting && !search.journal) {
				const dy = (e as WheelEvent).deltaY;
				if (dy) cycle(Math.sign(dy));
			}
			e.stopImmediatePropagation();
			e.preventDefault();
		}
	};
	const onkeydown = (e: KeyboardEvent): void => {
		const t = e.target as HTMLElement | null;
		if (t?.closest?.('input, textarea, select, [contenteditable]')) return;
		const k = e.key.toLowerCase();
		if (!walk.on) {
			if (k === 'f') {
				e.stopImmediatePropagation();
				enter();
			}
			return;
		}
		if (k === 'h') return; // the page's dev UI toggle still works
		if (fly) {
			e.stopImmediatePropagation();
			e.preventDefault();
			return;
		}
		// the Esc that just released the mouse only does that (no closing the walk as well)
		if (k === 'escape' && (walk.locked || performance.now() - unlockedAt < 400)) return;
		// SPIKE-004: the search's inspect view and the journal (its arrows turn the pages)
		if (search.journal && (k === 'arrowleft' || k === 'arrowright')) return;
		e.stopImmediatePropagation();
		e.preventDefault();
		if (search.inspecting) {
			if (k === 'escape' || k === 'e') {
				searchActions.closeInspect?.();
				if (search.journal && document.pointerLockElement) document.exitPointerLock();
				else if (k === 'e') lock();
			}
			return;
		}
		if (search.journal) {
			if (k === 'escape' || k === 'j' || k === 'e') {
				search.journal = false;
				if (k !== 'escape') lock();
			}
			return;
		}
		if (k === 'j') {
			// SPIKE-007: first person shows the journal page at the left (J again folds it), not the book
			walk.peekPinned = !walk.peekPinned;
			if (!walk.peekPinned) walk.peekUntil = 0;
			else peekJournal(0);
			return;
		}
		if (walk.inspecting) {
			if (k === 'escape' || k === 'e') {
				closeInspect();
				if (k === 'e') lock(); // a key press may lock the pointer again (Esc may not)
			}
			return;
		}
		// SPIKE-005: Q (or Esc when unlocked) puts the held doll back on the shelf; X switches the A/B
		if (walk.holding && (k === 'q' || (k === 'escape' && !walk.locked))) stow();
		else if (k === 'x') walk.holdScale = walk.holdScale === 'shrink' ? 'none' : 'shrink';
		// SPIKE-007: M keeps the minimap up; 1–6 take a doll off the shelf (the quick picker)
		else if (k === 'm') walk.map = !walk.map;
		else if (/^[1-9]$/.test(k)) {
			const s = ROSTER[Number(k) - 1];
			if (s) take(s.id);
		} else if (k === 'f') exit();
		else if (k === 'escape' && !walk.locked) exit();
		else if (k === 'e') inspect();
		else if (k === 'o') {
			walk.ao = walk.ao === 'off' ? 'close' : 'off';
			applyAo();
		} else if (k === 'g') walk.collide = walk.collide === 'grid' ? 'footprint' : 'grid';
		else if (k === 't') {
			walk.blur = walk.blur === 'off' ? 'weak' : 'off';
			applyBlur();
		} else if (k === 'u') {
			walk.sky = walk.sky === 'ceiling' ? 'void' : walk.sky === 'void' ? 'room' : 'ceiling';
			applySky();
		} else if (k === 'y') {
			// person at furniture scale ↔ a doll's eye
			walk.eye = walk.eye === walk.dollEye ? 0.55 : walk.dollEye;
			place();
			invalidate();
		} else if (k === '[' || k === ']') {
			walk.eye = Math.max(0.08, Math.min(1.2, walk.eye + (k === ']' ? 0.05 : -0.05)));
			place();
			invalidate();
		} else {
			keys.add(k);
			invalidate();
		}
	};
	const onkeyup = (e: KeyboardEvent): void => {
		keys.delete(e.key.toLowerCase());
		if (e.key === 'Shift') keys.delete('shift');
	};
	const onblur = (): void => keys.clear();

	window.addEventListener('keydown', onkeydown, true);
	window.addEventListener('keyup', onkeyup, true);
	window.addEventListener('blur', onblur);
	for (const t of ['pointerdown', 'pointermove', 'pointerup'] as const)
		window.addEventListener(t, onpointer, true);
	for (const t of ['wheel', 'contextmenu', 'pointerleave'] as const)
		window.addEventListener(t, swallow, { capture: true, passive: false });
	document.addEventListener('mousemove', onmouse);
	document.addEventListener('pointerlockchange', onlockchange);

	/**
	 * Walk benchmark (dev): `frames` full frames at w × h along a fixed walk through the house
	 * (turning and looking up and down), each timed to GPU completion with a one-pixel read-back,
	 * the same way as the orbit view's `__benchSync`. Call it while walking.
	 */
	const bench = (o: { w?: number; h?: number; frames?: number } = {}): Record<string, unknown> => {
		const draw = (window as unknown as { __draw?: (d: number) => void }).__draw;
		if (!walk.on || !draw) return { error: 'walk first' };
		const w = o.w ?? 1920;
		const h = o.h ?? 1080;
		const n = o.frames ?? 96;
		const pr = renderer.getPixelRatio();
		const was = renderer.getSize(new Vector2());
		renderer.setPixelRatio(1);
		renderer.setSize(w, h, false);
		cam.aspect = w / h;
		cam.updateProjectionMatrix();
		const gl = renderer.getContext();
		const px = new Uint8Array(4);
		const keep = { pos: [...pos] as [number, number], yaw, pitch };
		// library → parlour door → parlour → bedroom door → bedroom
		const path: [number, number][] = [
			[-1.0, -1.05],
			[-0.2, -0.2],
			[0.0, 0.8],
			[1.0, 1.0],
			[1.0, 0.2],
			[1.0, -0.6]
		];
		const times: number[] = [];
		for (let i = 0; i <= n; i++) {
			const t = (i / n) * (path.length - 1);
			const a = path[Math.min(path.length - 2, Math.floor(t))];
			const b = path[Math.min(path.length - 1, Math.floor(t) + 1)];
			const f = t - Math.floor(t);
			pos = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
			yaw = (i / n) * Math.PI * 4;
			pitch = 0.4 * Math.sin((i / n) * Math.PI * 6);
			place();
			const s = performance.now();
			draw(1 / 60);
			renderer.setRenderTarget(null);
			gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
			if (i > 0) times.push(performance.now() - s);
		}
		renderer.setPixelRatio(pr);
		renderer.setSize(was.x, was.y, false);
		pos = keep.pos;
		yaw = keep.yaw;
		pitch = keep.pitch;
		place();
		dirty(true);
		invalidate();
		const sorted = [...times].sort((x, y) => x - y);
		const avg = times.reduce((x, y) => x + y, 0) / times.length;
		const result = {
			size: `${w}×${h}`,
			frames: times.length,
			avgMs: +avg.toFixed(2),
			p50Ms: +sorted[Math.floor(sorted.length / 2)].toFixed(2),
			p95Ms: +sorted[Math.floor(sorted.length * 0.95)].toFixed(2),
			fps: +(1000 / avg).toFixed(1)
		};
		walk.bench = `walk bench ${result.size}: ${result.fps} fps (p95 ${result.p95Ms} ms)`;
		console.info('[walkBench]', JSON.stringify(result));
		return result;
	};

	walkActions.toggle = () => (walk.on ? exit() : enter());
	walkActions.inspect = inspect;
	walkActions.closeInspect = closeInspect;
	// dev: drive the walk from the console (screenshots, timing)
	Object.assign(window, {
		__walk: {
			enter,
			exit,
			bench,
			set: (x: number, z: number, y = yaw, p = pitch) => {
				pos = slide([x, z], 0, 0, RADIUS, rects);
				yaw = y;
				pitch = p;
				place();
				updatePick();
				dirty();
				invalidate();
				return { pos, pointed: walk.pointed };
			},
			move: (dx: number, dz: number) => {
				pos = slide(pos, dx, dz, RADIUS, walk.collide === 'grid' ? cells : rects);
				place();
				invalidate();
				return pos;
			},
			inspect,
			pick: () => (updatePick(), walk.pointed),
			// SPIKE-005: hold a doll from the console (screenshots)
			take: (id: string) => (pickUp(id), walk.holding),
			put: () => (updatePick(), putDown(), walk.holding),
			stow,
			aim: () => (updatePick(), walk.aim),
			holdScale: (m: 'shrink' | 'none') => (walk.holdScale = m),
			holdMs: (ms: number) => (HOLD.ms = ms), // slow motion for mid-flight screenshots
			tune: { HOLD, GRIP }, // round 2: tune the held pose and the hand by eye
			state: () => ({ pos, yaw, pitch, eye: walk.eye, rects: rects.length, cells: cells.length })
		}
	});

	onDestroy(() => {
		exit(true);
		hold.dispose();
		if (ceil) {
			scene.remove(ceil.group);
			ceil.dispose();
		}
		window.removeEventListener('keydown', onkeydown, true);
		window.removeEventListener('keyup', onkeyup, true);
		window.removeEventListener('blur', onblur);
		for (const t of ['pointerdown', 'pointermove', 'pointerup'] as const)
			window.removeEventListener(t, onpointer, true);
		for (const t of ['wheel', 'contextmenu', 'pointerleave'] as const)
			window.removeEventListener(t, swallow, { capture: true });
		document.removeEventListener('mousemove', onmouse);
		document.removeEventListener('pointerlockchange', onlockchange);
		for (const k of Object.keys(walkActions) as (keyof typeof walkActions)[]) delete walkActions[k];
	});
</script>
