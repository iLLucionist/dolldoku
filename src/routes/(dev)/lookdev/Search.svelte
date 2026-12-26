<!-- @component SPIKE-004 (throwaway): searching the dollhouse for clues, from the orbit view. Adds the clue props, the desk drawer, the morning letter and the journal to the house (Victorian manor only); hovering a searchable thing draws a cue in the top layer (never a house redraw) and the hand reaches for it; a click opens the inspect view, slides the drawer or opens the journal. Finding a clue takes a polaroid of the spot and writes it in the journal. -->
<script lang="ts">
	import { useTask, useThrelte } from '@threlte/core';
	import { onDestroy } from 'svelte';
	import { Box3, type Mesh, type Object3D, Raycaster, Vector2 } from 'three';
	import { houseItems } from './house.ts';
	import { THEME } from './themes.ts';
	import { cursor, solids, topLayer } from './cursor.ts';
	import { dirty, frame } from './frame.ts';
	import { cast } from './vibe.svelte.ts';
	import { peekJournal, walk } from './walk-state.svelte.ts';
	import { CLUES, cluesOf, SUSPECTS } from './search-case.ts';
	import { buildCues } from './search-cue.ts';
	import { paintSpread, pageOf, type JournalModel } from './search-journal.ts';
	import { loadFonts } from './search-paper.ts';
	import { buildSearch, topOf, type SearchHouse, type Thing } from './search-props.ts';
	import { snapshot } from './search-snap.ts';
	import { whenIdle } from './when-idle.ts';
	import { varietyTheme } from './clue-case.ts';
	import { buildVariety } from './clue-variety.ts';
	import { nextCue, photos, search, searchActions } from './search-state.svelte.ts';

	const { camera, renderer, scene, invalidate } = useThrelte();
	// SPIKE-006: every theme with a clue-found reward gets the search (its papers lie as in the manor)
	const on = !!THEME.effects?.reward;

	let house: SearchHouse | null = null;
	const spread = document.createElement('canvas');
	const cues = buildCues();
	let hovered: Thing | null = null;
	let inspecting: Thing | null = null;
	const t0 = performance.now();
	let wake = 0;
	let camKey = '';

	/** The journal model the painter reads: found clues, their photos, all fully written. */
	const model = (): JournalModel => ({
		found: search.found,
		photos,
		progress: new Map()
	});

	/** Repaints the journal lying beside the house at the spread of page `n` (one house redraw). */
	const paintBook = (n: number): void => {
		if (!house) return;
		paintSpread(spread, n, 1, model());
		for (const m of house.journalMaps) m.needsUpdate = true;
		dirty();
		invalidate();
	};

	if (on)
		void loadFonts().then(() => {
			// SPIKE-012: `?clues=variety` places the theme's varied carriers instead of the papers
			house = varietyTheme
				? buildVariety(varietyTheme, houseItems, spread)
				: buildSearch(houseItems, spread);
			paintBook(0);
			scene.add(house.root);
			dirty(true);
			invalidate();
			// warm the polaroid's target once while idle: the first snapshot otherwise hitches (~160 ms)
			whenIdle(() => {
				if (house) snapshot(renderer, scene, camera.current, house.things[0].anchor);
			}, 4000);
		});

	/** A thing's top now (things in the drawer move with it). */
	const anchorOf = (t: Thing) => (t.when ? topOf(t.object) : t.anchor);

	// Picking: the nearest searchable thing under the pointer, unless furniture stands in front of it.
	const ray = new Raycaster();
	const ndc = new Vector2();
	const blockers = (): Object3D[] => solids.filter((o) => (o as Mesh).isMesh);

	const box = new Box3();
	/** The nearest thing hit by the ray through (x, y) client px, or null when furniture hides it. */
	const pickAt = (x: number, y: number): Thing | null => {
		if (!house) return null;
		const r = renderer.domElement.getBoundingClientRect();
		ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
		ray.setFromCamera(ndc, camera.current);
		let best: { t: Thing; d: number } | null = null;
		for (const t of house.things) {
			// round 2: only clues and what holds them are selectable (flavour props are decoration)
			if (t.kind === 'flavour' || (t.when && !t.when())) continue;
			const hit = ray.intersectObject(t.object, true)[0];
			// (a thing inside the open drawer wins over the desk it lies in)
			const d = hit ? hit.distance - (t.when ? 10 : 0) : Infinity;
			if (hit && (!best || d < best.d)) best = { t, d };
		}
		if (!best) return null;
		// the journal lies outside the house: nothing hides it
		if (best.t.kind === 'journal') return best.t;
		ray.firstHitOnly = true;
		const wall = ray.intersectObjects(blockers(), false)[0];
		ray.firstHitOnly = false;
		const at = best.d + (best.t.when ? 10 : 0);
		if (!wall || wall.distance >= at - 0.04) return best.t;
		// round 2: what it lies on doesn't hide it (a soft cushion pokes up through a thin magazine)
		box.setFromObject(best.t.object).expandByScalar(0.03);
		return box.containsPoint(wall.point) ? best.t : null;
	};

	/**
	 * Round 2: forgiving picking. The ray under the pointer first, then four more a few pixels round it,
	 * so a 20–40 px prop under the fingertip doesn't flicker in and out at its edges.
	 */
	const NEAR = [
		[0, 0],
		[7, 0],
		[-7, 0],
		[0, 7],
		[0, -7]
	];
	const pick = (ev: { clientX: number; clientY: number }): Thing | null => {
		for (const [dx, dy] of NEAR) {
			const t = pickAt(ev.clientX + dx, ev.clientY + dy);
			if (t) return t;
		}
		return null;
	};

	const busy = (): boolean =>
		!!(walk.on || cast.carrying || search.inspecting || search.journal || cursor.overShelf);

	const setHover = (t: Thing | null, ev?: { clientX: number; clientY: number }): void => {
		if (t !== hovered) {
			hovered = t;
			if (t) active();
			invalidate(); // the cue is in the top layer: no house redraw
		}
		if (t && ev) {
			const r = renderer.domElement.getBoundingClientRect();
			search.hover = {
				id: t.id,
				name: t.name,
				kind: t.kind,
				verb: t.verb,
				x: ev.clientX - r.left,
				y: ev.clientY - r.top
			};
		} else if (search.hover) search.hover = null;
	};

	/** The pointer's last position over the canvas (round 2: hover again when the camera moves). */
	let pointer: { clientX: number; clientY: number } | null = null;
	const onmove = (ev: { clientX: number; clientY: number }): void => {
		pointer = { clientX: ev.clientX, clientY: ev.clientY };
		const t = busy() || cast.hover ? null : pick(ev);
		setHover(t, ev);
		// (not cursor.ready: the hand's open pinch would hang right over a small prop; the pointing
		// hand keeps its fingertip at the pointer and its body trails down-right, clear of the prop)
	};
	const onleave = (): void => {
		pointer = null;
		setHover(null);
	};

	let down: { x: number; y: number; t: Thing | null } | null = null;
	const ondown = (ev: PointerEvent): void => {
		down = ev.button === 0 && !busy() ? { x: ev.clientX, y: ev.clientY, t: hovered } : null;
	};
	const onup = (ev: PointerEvent): void => {
		const d = down;
		down = null;
		if (!d?.t || busy()) return;
		if (Math.hypot(ev.clientX - d.x, ev.clientY - d.y) > 5) return; // an orbit drag
		activate(d.t);
	};

	// The drawer: eases open or shut, redrawing the house each frame it moves.
	let drawerGoal = 0;
	let drawerStart = 0;
	let drawerT0 = 0;
	let drawerFrames = 0;
	const activate = (t: Thing): void => {
		active();
		// SPIKE-012: a cover lifts (or settles back) over what it hides
		const cover = t.kind === 'cover' && house?.covers?.find((c) => `cover:${c.id}` === t.id);
		if (cover) {
			cover.goal = cover.goal ? 0 : 1;
			cover.start = performance.now();
			invalidate();
			return;
		}
		if (t.kind === 'drawer' && house) {
			drawerGoal = drawerGoal ? 0 : 1;
			drawerStart = drawerT0 = performance.now();
			drawerFrames = 0;
			invalidate();
			return;
		}
		if (t.kind === 'journal') {
			openJournal();
			return;
		}
		inspecting = t;
		setHover(null);
		if (!search.looked.includes(t.id)) search.looked.push(t.id);
		search.back = false;
		search.justFound = null;
		search.inspecting = { id: t.id, name: t.name, line: t.line, kind: t.kind };
	};

	const openJournal = (): void => {
		setHover(null);
		const next = search.unwritten[0];
		search.page = next ? pageOf(next) : 0;
		search.journal = true;
	};

	/** Notes a clue: a polaroid of the spot, the journal (in the house and the reading view), a toast. */
	const found = (id: string): void => {
		if (!house || search.found.includes(id)) return;
		const clue = CLUES.find((c) => c.id === id)!;
		const thing = house.things.find((t) => t.id === clue.prop)!;
		const shot = snapshot(renderer, scene, camera.current, anchorOf(thing));
		photos.set(id, shot.photo);
		search.perf.snapshot = +shot.ms.toFixed(1);
		active();
		search.found.push(id);
		search.unwritten.push(id);
		search.justFound = id;
		search.justFoundLast = id;
		if (id === 'letter') house.beam.visible = false;
		// SPIKE-012: the carrier in the house shows it done (opened, untied, put together)
		house.settle?.get(clue.prop)?.();
		dirty(true);
		paintBook(pageOf(id));
		const s = SUSPECTS.find((x) => x.id === clue.suspect)!;
		const n = cluesOf(s.id).filter((c) => search.found.includes(c.id)).length;
		search.toast = {
			text: `${s.name}: ${n} of ${cluesOf(s.id).length}`,
			clue: id,
			at: performance.now()
		};
	};

	searchActions.read = (side) => {
		const t = inspecting;
		if (!t) return;
		const clue = CLUES.find((c) => c.prop === t.id);
		if (clue && clue.side === side) found(clue.id);
	};
	searchActions.inspected = () =>
		inspecting ? (inspecting.inspect?.() ?? inspecting.object) : null;
	searchActions.closeInspect = () => {
		inspecting = null;
		// SPIKE-012: a wiped film is shared with the house: draw the house again with it
		if (house?.covers) {
			dirty(true);
			invalidate();
		}
		search.inspecting = null;
		search.justFound = null;
		// SPIKE-007: in first person the book never opens by itself: the journal page peeks in at the left
		if (walk.on) {
			if (search.unwritten.length) peekJournal();
			return;
		}
		const first = search.autoJournal === 'first' && search.found.length === 1;
		if (search.unwritten.length && (first || search.autoJournal === 'every')) openJournal();
		// later finds go to the docked page (it opens to show them)
		else if (search.unwritten.length) search.dock = true;
	};
	searchActions.pickRay = (r) => {
		if (!house) return null;
		let best: null | { t: Thing; d: number } = null;
		for (const t of house.things) {
			if (t.kind === 'journal' || t.kind === 'flavour' || (t.when && !t.when())) continue;
			const hit = r.intersectObject(t.object, true)[0];
			const d = hit ? hit.distance - (t.when ? 10 : 0) : Infinity;
			if (hit && (!best || d < best.d)) best = { t, d };
		}
		if (!best) return null;
		const { t, d } = best;
		const kind =
			t.kind === 'cover'
				? (t.verb ?? 'lift it').replace('click to ', '')
				: t.kind === 'drawer'
					? 'desk · open the drawer'
					: t.kind === 'clue'
						? 'paper · read it'
						: 'paper';
		return { id: t.id, name: t.name, kind, distance: d + (t.when ? 10 : 0), object: t.object };
	};
	searchActions.openId = (id) => {
		const t = house?.things.find((x) => x.id === id);
		if (t) activate(t);
	};
	searchActions.journalChanged = () => paintBook(search.page);
	searchActions.reset = () => {
		search.found.length = 0;
		search.unwritten.length = 0;
		search.looked.length = 0;
		photos.clear();
		if (house) house.beam.visible = true;
		// (SPIKE-012: covers and settled carriers stay as they are: reload for a fresh house)
		paintBook(0);
	};

	// Round 2: the idle nudge. After NUDGE seconds with no find, no hover and no click, the next missing
	// clue sparkles (the drawer it is in, if shut); after twice that, the docked page gets a hunch.
	const NUDGE = Number(new URLSearchParams(location.search).get('nudge') ?? 45) * 1000;
	let lastActive = performance.now();
	/** Something happened: the player isn't stuck. */
	function active(): void {
		lastActive = performance.now();
		if (search.nudge) search.nudge = null;
	}
	/** The room a floor point is in (the Victorian house's four rooms). */
	const roomOf = (x: number, z: number): string =>
		z < 0.5 ? (x < 0.5 ? 'the library' : 'the bedroom') : x < -0.5 ? 'the kitchen' : 'the parlour';
	/** Sets or clears the nudge from how long the player has been idle. */
	const nudge = (): void => {
		if (!house || !NUDGE || busy() || !search.found.includes('letter')) return;
		const idle = performance.now() - lastActive;
		if (idle < NUDGE) return;
		const clue = CLUES.find((c) => !search.found.includes(c.id));
		if (!clue) return;
		let thing = house.things.find((x) => x.id === clue.prop)!;
		if (thing.when && !thing.when())
			thing = house.things.find((x) => x.id === thing.cover || x.kind === 'drawer') ?? thing;
		const stage = idle < NUDGE * 2 ? 1 : 2;
		if (search.nudge?.clue === clue.id && search.nudge.stage === stage) return;
		search.nudge = {
			clue: clue.id,
			thing: thing.id,
			stage,
			room: roomOf(thing.anchor.x, thing.anchor.z)
		};
		invalidate();
	};

	/** What sparkles now: the morning letter until it is read, then the nudged thing, if any. */
	const beacon = () => {
		if (!house) return null;
		if (!search.found.includes('letter')) return house.things[0].anchor;
		const t = search.nudge && house.things.find((x) => x.id === search.nudge!.thing);
		return t ? anchorOf(t) : null;
	};

	/** What gets the hover cue: the hovered thing, or in walk mode the one under the crosshair. */
	const cueTarget = (): Thing | null =>
		walk.on ? (house?.things.find((x) => x.id === walk.pointed?.search) ?? null) : hovered;

	topLayer.search = (r, cam) => {
		const target = cueTarget();
		// (walk mode: the crosshair is the cue; a sparkle would show through the walls)
		const first = walk.on ? null : beacon();
		cues.draw(
			r,
			cam,
			target?.object ?? null,
			target ? anchorOf(target) : null,
			search.cue,
			first,
			(performance.now() - t0) / 1000
		);
	};

	useTask(
		() => {
			if (!house) return;
			const t = (performance.now() - t0) / 1000;
			// round 2: the camera moved (orbit keys, wheel, damping) under a still pointer: hover again
			const c = camera.current;
			const key = `${c.matrixWorld.elements.map((v) => v.toFixed(4)).join()}|${(c as { zoom?: number }).zoom}`;
			if (key !== camKey) {
				camKey = key;
				if (pointer) onmove(pointer);
			}
			// animated cues and the first clue's sparkle keep the top layer drawing (not the house)
			// (round 2: the outline animates too: a running shimmer and sparks)
			const target = cueTarget();
			const animated = !!target && search.cue !== 'none';
			nudge();
			const lit = !!beacon();
			const sparkling = lit && cues.sparkling(t);
			if (animated || sparkling) invalidate();
			else if (lit && !wake) wake = window.setTimeout(() => ((wake = 0), invalidate()), 300); // wake for the next flash
			// SPIKE-012: the covers ease open or shut, redrawing the house each frame they move
			for (const c of house.covers ?? []) {
				if (!c.start) continue;
				const k = Math.min(1, (performance.now() - c.start) / 520);
				const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
				c.open = c.goal ? e : 1 - e;
				if (k >= 1) {
					c.open = c.goal;
					c.start = 0;
				}
				c.apply(c.open);
				dirty(!c.start);
				invalidate();
			}
			// the drawer
			const d = house.drawer;
			if (drawerStart) {
				const k = Math.min(1, (performance.now() - drawerStart) / 380);
				const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
				d.open = drawerGoal ? e : 1 - e;
				if (k >= 1) {
					d.open = drawerGoal;
					drawerStart = 0;
				}
				d.tray.position.z = 0.22 + d.open * 0.3;
				drawerFrames++;
				// the shadow map only once it stops (a moving drawer's shadow lags a few frames)
				dirty(!drawerStart);
				invalidate();
				if (!drawerStart) {
					search.perf.drawerFrames = drawerFrames;
					search.perf.drawer = +(performance.now() - drawerT0).toFixed(0);
				}
			}
		},
		{ autoInvalidate: false }
	);

	const onkey = (ev: KeyboardEvent): void => {
		const el = ev.target as HTMLElement | null;
		if (el?.closest?.('input, textarea, select, [contenteditable]') || walk.on) return;
		const k = ev.key.toLowerCase();
		if (k === 'j') {
			if (search.journal) search.journal = false;
			else if (!search.inspecting) openJournal();
		} else if (k === 'k') {
			nextCue();
			invalidate();
		} else if (k === 'escape') {
			if (search.inspecting) searchActions.closeInspect?.();
			else if (search.journal) search.journal = false;
		}
	};

	/**
	 * Dev: times `n` top-layer frames (cached house, overlay, cue, hand) with the given cue on a thing,
	 * each synced to the GPU with a one-pixel read-back, and counts house redraws meanwhile.
	 */
	const benchHover = (id = 'card', n = 60): Record<string, number | string> => {
		const draw = (window as unknown as { __draw?: (d: number) => void }).__draw;
		const t = house?.things.find((x) => x.id === id);
		if (!draw || !t) return { error: 'not ready' };
		const gl = renderer.getContext();
		const px = new Uint8Array(4);
		const time = (target: Thing | null): number => {
			hovered = target;
			draw(1 / 60); // settle (a pending house redraw goes here)
			const s = performance.now();
			for (let i = 0; i < n; i++) {
				draw(1 / 60);
				gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
			}
			return (performance.now() - s) / n;
		};
		const fulls = frame.fulls.length;
		const base = time(null);
		const cue = time(t);
		hovered = null;
		const result = {
			cue: search.cue,
			size: `${renderer.domElement.width}×${renderer.domElement.height}`,
			topLayerMs: +base.toFixed(2),
			withCueMs: +cue.toFixed(2),
			cueMs: +(cue - base).toFixed(2),
			houseRedrawsDuring: frame.fulls.length - fulls
		};
		search.perf.cue = result.cueMs;
		console.info('[benchHover]', JSON.stringify(result));
		return result;
	};

	const el = renderer.domElement;
	el.addEventListener('pointermove', onmove);
	el.addEventListener('pointerleave', onleave);
	el.addEventListener('pointerdown', ondown);
	window.addEventListener('pointerup', onup);
	window.addEventListener('keydown', onkey);
	Object.assign(window, {
		__search: {
			state: search,
			benchHover,
			find: (id: string) => found(id),
			open: (id: string) => {
				const t = house?.things.find((x) => x.id === id);
				if (t) activate(t);
			},
			hover: (id: string | null) => {
				hovered = house?.things.find((x) => x.id === id) ?? null;
				invalidate();
			},
			things: () => house?.things.map((t) => ({ id: t.id, anchor: t.anchor.toArray() })),
			/** Where a thing's top is on the screen (client CSS px), to hover it. */
			screen: (id: string) => {
				const t = house?.things.find((x) => x.id === id);
				if (!t) return null;
				const v = anchorOf(t).clone().project(camera.current);
				const r = el.getBoundingClientRect();
				return {
					x: Math.round(r.left + ((v.x + 1) / 2) * r.width),
					y: Math.round(r.top + ((1 - v.y) / 2) * r.height)
				};
			}
		}
	});

	onDestroy(() => {
		el.removeEventListener('pointermove', onmove);
		el.removeEventListener('pointerleave', onleave);
		el.removeEventListener('pointerdown', ondown);
		window.removeEventListener('pointerup', onup);
		window.removeEventListener('keydown', onkey);
		if (house) scene.remove(house.root);
		topLayer.search = null;
		cues.dispose();
		for (const k of Object.keys(searchActions) as (keyof typeof searchActions)[])
			delete searchActions[k];
	});
</script>
