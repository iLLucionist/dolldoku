/**
 * SPIKE-002 round 5 (throwaway): ambient animations, the small motions that sell a theme (a fire
 * burning, a kettle steaming, console lamps blinking, a canary hopping). This file is the guide and
 * the system; the primitives live in `ambient-*.ts`.
 *
 * ## Rules
 * - Everything draws in the cheap **top layer** over the cached house picture, hidden behind walls
 *   and furniture by the house's depth (`occludeByHouse`). Nothing here changes a house material or a
 *   lamp's intensity (that would redraw the whole house): moving light is faked with `glow`.
 * - GPU-animated: effect shaders read one shared time uniform (`AMBIENT.uTime`). CPU work only for
 *   movers, one-off bursts and arcs, and only while they move.
 * - Deterministic: phases and "occasional" timetables come from seeds (scan order), never `Math.random`.
 * - One draw call per anchor. The whole layer stays under 1 ms a frame at 1920 × 1080.
 * - One switch for the layer (the theme bar's ✦ Ambient, `vibe.fx.ambient`) and one per **label**
 *   (its ▾ menu; `vibe.fx.kinds` holds the labels switched off), saved per theme; off under
 *   `prefers-reduced-motion`; frozen while the tab is hidden.
 * - Every anchor, tag and hook effect has a `label`: what a player would call it ('Fireplace',
 *   'Candles'). Effects sharing a label switch together. A `hide` tag with a label is hidden only
 *   while that label is on (without one it hides whenever the layer runs).
 *
 * ## How a theme declares effects
 * 1. **Point anchors**: a prop builder adds `anchor(kind, params, [x, y, z], rotY?)` as a child: an
 *    empty (local +y up, +z the prop's front) that survives the merges and folds with its wall.
 * 2. **Surface tags**: a mesh gets `tagged(material, '<theme>:<what>', kind, params)`, a tagged clone
 *    the merges keep apart; the effect draws a top-layer copy of that mesh.
 * 3. **The theme**: `effects: { ambient: { defaults?, hooks?, core? } }` in its `LookTheme`. `defaults` tunes
 *    a kind theme-wide (an anchor's own params win); `hooks` are `(ctx) => effect(s)` for effects that
 *    don't hang on one anchor (ctx: `anchors(kind)`, `dolls()`, `burst(at, opts)`, `seed`, `scene`);
 *    `core: { mouse: false, dust: false }` opts out of the effects every theme gets from the house
 *    (ambient-house.ts: a mouse along a skirting board now and then, dust motes in the lamp light).
 *    A theme without `ambient` has no ✦ Ambient button.
 *
 * ## Kinds (sizes in world units: the house is 5 × 5, a doll about 0.3 tall)
 * Every point-like kind (flame, steam, smoke, embers, lamps) takes `nudge` (default 0): world units
 * toward the camera before the depth test, so a flame in a lantern globe or a sprite at a bulb's
 * centre isn't hidden by the mesh it sits in (~0.03 lantern flames, ~0.015 bulbs). `defaults` can set
 * it per kind.
 * Point anchors:
 * - `flame` (ambient-flame.ts): { tongues 1, width 0.02, height 0.05, spread 0, depth 0,
 *   colors [core, mid, tip], opacity 1, speed 1 }
 * - `glow` (ambient-flame.ts): { radius 0.3 | [rx, rz], color, strength 0.35,
 *   mode 'flicker' | 'breathe' | 'pulse', speed 1, day 0.5, wall false, lift 0.004 }
 * - `steam`, `smoke` (soft, normal blend), `embers` (additive sparks) (ambient-particles.ts):
 *   { count, life s, rise, spread, drift, size [start, end], color, opacity, wind [x, y, z],
 *   burst [minGap, maxGap] for occasional seeded puffs instead of a stream }
 * - `lamps` (ambient-lamps.ts): { points [[x, y, z], …] | grid [cols, rows, dx, dy] (local XY,
 *   facing +z), colors [hex, …], pattern 'counter' | 'chaser' | 'random' | 'breathe' | 'twinkle' |
 *   'status', rate steps/s, size, off 0..1, duty }
 * - `arc` (ambient-lamps.ts): an occasional Tesla arc { to [x, y, z], color, gap [min, max], length s }
 * - `mover` (ambient-mover.ts): { model, mode 'perch' | 'loop', points [[x, y, z], …] (local; loop: a
 *   closed, smoothed path), pause [min, max], hop, speed, dip [min, max] (loop: the head tips forward
 *   now and then), wake (loop: ripple rings at the anchor's y), scale, night } — models come from
 *   `registerModel(name, build)` ('canary' is built in): they face +z, stand on their origin (a
 *   swimmer's is its waterline), and may have a child 'head' (origin at the neck pivot).
 * Surface tags:
 * - `stars` (ambient-surface.ts): a drifting, twinkling starfield with parallax { bg, density, drift [x, y],
 *   shoot [min, max] }
 * - `screen` (ambient-surface.ts): procedural content over the mesh's UVs { mode 'scope' | 'terminal' |
 *   'flicker' | 'chart', ink, bg, rate }
 * - `spin` (ambient-surface.ts): a copy whose map turns (a tape reel) { rate rad/s, step rad, center [u, v] }
 * - `hide`: a static stand-in hidden while the effect that replaces it runs { for: kind (default 'flame') }
 */
import { Group, type Camera, type Mesh, type Object3D } from 'three';
import {
	AMBIENT,
	type AmbientCtx,
	type AmbientEffect,
	type AmbientSpec,
	type AnchorInfo,
	hashString,
	hiddenUp,
	MODELS
} from './ambient-core.ts';
import { flame, glow } from './ambient-flame.ts';
import { arc, lamps } from './ambient-lamps.ts';
import { mover } from './ambient-mover.ts';
import { buildBurstPool, particles } from './ambient-particles.ts';
import { dust, mouse } from './ambient-house.ts';
import { screen, spin, stars } from './ambient-surface.ts';
import { dirty } from './frame.ts';
import { occludeByHouse } from './toplayer.ts';
import { ambientUi } from './ambient-ui.svelte.ts';

export {
	anchor,
	tagged,
	AMBIENT,
	schedule,
	effectMaterial,
	srgb,
	param,
	type AmbientCtx,
	type AmbientEffect,
	type AmbientHook,
	type AmbientParams,
	type AmbientSpec,
	type AmbientTick,
	type AnchorInfo,
	type BurstOptions
} from './ambient-core.ts';

/** Registers a model a `mover` anchor can name (`model: 'duck'`); built once per mover. */
export const registerModel = (name: string, build: () => Object3D): void => {
	MODELS.set(name, build);
};

/** Builds one effect for an anchor (null: nothing to draw). */
export type Primitive = (a: AnchorInfo) => AmbientEffect | null;

/** The primitives by anchor kind. Hooks may call them too, with an anchor of their own. */
export const PRIMITIVES: Record<string, Primitive> = {
	flame,
	glow,
	steam: particles,
	smoke: particles,
	embers: particles,
	lamps,
	arc,
	mover,
	stars,
	screen,
	spin
};

/** Every switchable kind, in panel order. */
export const KINDS = [
	'flame',
	'glow',
	'embers',
	'steam',
	'smoke',
	'lamps',
	'arc',
	'stars',
	'screen',
	'spin',
	'mover',
	'custom'
] as const;

/** What the system needs each frame. */
export type AmbientFrame = {
	time: number;
	dt: number;
	cam: Camera;
	/** Drawing-buffer height in pixels. */
	pxH: number;
	/** The scene the house hangs in (scanned once for anchors, when `ready`). */
	scene: Object3D;
	ready: boolean;
	/** The layer is switched on (and the page visible, and motion allowed). */
	on: boolean;
	/** Switches by label (a missing label counts as on). Named `kinds` for history. */
	kinds: Record<string, boolean>;
	night: boolean;
};

/** The ambient layer: add `group` to the top layer, call `update` every frame. */
export type AmbientSystem = {
	group: Group;
	/** Advances the layer; true while it animates (keep drawing frames). */
	update: (f: AmbientFrame) => boolean;
	dispose: () => void;
};

/** The default switch name for a kind: 'steam' → 'Steam'. */
export const labelOf = (kind: string): string => kind.charAt(0).toUpperCase() + kind.slice(1);

/** SPIKE-007: every material under `o` that isn't depth-tested against the house yet gets the test. */
const occludeAll = (o: Object3D): void =>
	o.traverse((c) => {
		const m = (c as Mesh).material;
		if (!m) return;
		for (const x of [m].flat())
			if (!x.customProgramCacheKey().includes('occlude')) occludeByHouse(x);
	});

/** Point and surface anchors under `root`, in traversal order (deterministic). */
const scan = (root: Object3D, spec: AmbientSpec): AnchorInfo[] => {
	const out: AnchorInfo[] = [];
	root.traverse((o) => {
		const kind = o.userData.ambient as unknown;
		if (typeof kind !== 'string') return;
		const m = (o as Mesh).material as { userData?: Record<string, unknown> } | undefined;
		const own = (o.userData.ambientParams ?? m?.userData?.ambientParams ?? {}) as Record<
			string,
			unknown
		>;
		out.push({
			kind,
			object: o,
			params: { ...spec.defaults?.[kind], ...own },
			seed: (hashString(`${kind}:${o.name}`) ^ Math.imul(out.length + 1, 2654435761)) >>> 0
		});
	});
	return out;
};

/**
 * Builds the theme's ambient layer. `dolls` reports the dolls on the board (for hooks such as
 * breath puffs).
 */
export const buildAmbient = (
	spec: AmbientSpec | undefined,
	dolls: AmbientCtx['dolls']
): AmbientSystem => {
	const burstPool = buildBurstPool();
	const group = new Group();
	group.name = 'ambient';
	const effects: AmbientEffect[] = [];
	const hides: { mesh: Object3D; label?: string }[] = [];
	let scanned = false;
	/** dev: the last frame (camera included), for steering a check from the console */
	const dev: { frame: AmbientFrame | null } = { frame: null };
	let clock = 0;
	let hideSig = '';
	let lastSig = '';

	const build = (scene: Object3D): void => {
		scanned = true;
		if (!spec) return;
		const anchors = scan(scene, spec);
		for (const a of anchors) {
			if (a.kind === 'hide') {
				hides.push({ mesh: a.object, label: a.params.label });
				continue;
			}
			const e = PRIMITIVES[a.kind]?.(a);
			if (e) effects.push({ ...e, label: e.label ?? a.params.label ?? labelOf(a.kind) });
		}
		effects.push(burstPool.effect);
		const ctx: AmbientCtx = {
			anchors: (kind) => anchors.filter((a) => a.kind === kind),
			dolls,
			burst: burstPool.burst,
			seed: 0,
			scene
		};
		// every theme's own: a mouse along a skirting board now and then, dust motes in the lamp light
		if (spec.core?.mouse !== false) effects.push(mouse(hashString('mouse')));
		if (spec.core?.dust !== false) effects.push(...dust(scene, hashString('dust')));
		for (const [i, hook] of (spec.hooks ?? []).entries())
			for (const e of [hook({ ...ctx, seed: hashString(`hook${i}`) })].flat())
				effects.push({ ...e, label: e.label ?? labelOf(e.kind) });
		for (const e of effects) {
			if (e.follow) e.object.matrixAutoUpdate = false;
			// SPIKE-007: a lifted copy of a prop is always hidden by the house in front of it (a theme's
			// own mover that forgot it showed through walls in first person)
			if (e.kind === 'mover') occludeAll(e.object);
			group.add(e.object);
		}
		// the theme bar's menu: one switch per label, in scan order (the burst pool has none)
		ambientUi.labels = [...new Set(effects.map((e) => e.label ?? '').filter(Boolean))];
		Object.assign(window, { __ambient: { effects, anchors, hides, dev } }); // dev: inspect from the console
	};

	return {
		group,
		update: (f) => {
			dev.frame = f;
			if (!scanned && f.ready) build(f.scene);
			const running = f.on && effects.length + hides.length > 0;
			if (running) clock += Math.min(f.dt, 0.1);
			AMBIENT.uTime.value = clock;
			AMBIENT.uPx.value = f.pxH;
			AMBIENT.uNight.value = f.night ? 1 : 0;
			const tick = {
				time: clock,
				dt: running ? Math.min(f.dt, 0.1) : 0,
				cam: f.cam,
				night: f.night
			};
			for (const e of effects) {
				const on = running && f.kinds[e.label ?? ''] !== false;
				const shown = (on || !!e.keep) && !(e.follow && hiddenUp(e.follow));
				e.object.visible = shown;
				if (!shown) continue;
				if (e.follow) {
					e.follow.updateWorldMatrix(true, false);
					e.object.matrix.copy(e.follow.matrixWorld);
				}
				e.update?.(tick, on);
			}
			// static stand-ins (a baked fire) hide while their animation runs: a house redraw, once
			const hidden = (h: (typeof hides)[number]): boolean =>
				running && (!h.label || f.kinds[h.label] !== false);
			const sig = hides.map(hidden).join();
			if (sig !== hideSig) {
				hideSig = sig;
				for (const h of hides) h.mesh.visible = !hidden(h);
				if (hides.length) dirty();
			}
			// one more frame after a switch flips, so effects that just hid are drawn gone
			const state = `${running}${JSON.stringify(f.kinds)}`;
			const flipped = state !== lastSig;
			lastSig = state;
			return running || flipped;
		},
		dispose: () => {
			for (const e of effects) {
				group.remove(e.object);
				e.dispose();
			}
			effects.length = 0;
			for (const h of hides) h.mesh.visible = true;
			ambientUi.labels = [];
		}
	};
};
