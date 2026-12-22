/**
 * SPIKE-002 round 5 (throwaway): the Christmas lodge's moving pieces for the ambient layer (see
 * `ambient.ts`). A baked piece marked with `standIn` and a `swing` anchor is lifted into the top
 * layer as a copy while the effect runs (the baked one steps aside): the nursery rocking horse rocks
 * now and then on its bows and settles, and the stockings over the hearth sway gently in the fire's
 * draught, each on its own seeded beat. CPU work is one rotation per piece a frame.
 */
import { type Color, Group, type Material, type Mesh, type Object3D } from 'three';
import { type AmbientEffect, type AmbientHook, type AnchorInfo, schedule } from './ambient.ts';
import { rng } from './textures.ts';
import { rockingHorseModel, stocking } from './theme-snow-xmas.ts';

/** The rocking horse's bows: a circle of about this radius (y = x² / 2R near the bottom). */
const BOW_R = 0.61;

/** A material with a colour (the copies' own, for dimming at night). */
type Tinted = Material & { color: Color };

/** Gives every mesh under `o` its own clone of its material, so dimming the copy never touches the kit's shared ones. */
const ownMaterials = (o: Object3D): { m: Tinted; day: Color }[] => {
	const memo = new Map<Material, Tinted>();
	o.traverse((c) => {
		const mesh = c as Mesh;
		if (!mesh.isMesh) return;
		const m = mesh.material as Material;
		if (!memo.has(m)) memo.set(m, m.clone() as Tinted);
		mesh.material = memo.get(m)!;
	});
	return [...memo.values()].filter((m) => m.color).map((m) => ({ m, day: m.color.clone() }));
};

/** One lifted piece: a copy following the anchor, its pivot turned each frame by `pose(time)`. */
const lifted = (
	a: AnchorInfo,
	label: string,
	model: Object3D,
	pose: (time: number, pivot: Object3D) => void,
	night: number
): AmbientEffect => {
	const object = new Group();
	const pivot = new Group();
	pivot.add(model);
	object.add(pivot);
	const mats = ownMaterials(model);
	let wasNight: boolean | null = null;
	return {
		object,
		kind: 'mover',
		label,
		follow: a.object,
		update: (t) => {
			if (t.night !== wasNight) {
				wasNight = t.night;
				for (const { m, day } of mats) m.color.copy(day).multiplyScalar(t.night ? night : 1);
			}
			pose(t.time, pivot);
		},
		dispose: () => mats.forEach(({ m }) => m.dispose())
	};
};

/**
 * The rocking horse: now and then (every 10–24 s, seeded) it is set rocking and settles over about
 * five seconds, rolling on its bows (a turn about the contact point, so it lifts and shifts a hair).
 */
const rocker = (a: AnchorInfo): AmbientEffect => {
	const beat = schedule(a.seed, 10, 24, 4);
	const swing = 0.12 + rng(a.seed)() * 0.04;
	return lifted(
		a,
		'Rocking horse',
		rockingHorseModel(),
		(time, pivot) => {
			const { age } = beat(time);
			const th = age < 6 ? swing * Math.exp(-age / 1.7) * Math.sin((age / 1.25) * Math.PI * 2) : 0;
			pivot.rotation.z = th;
			pivot.position.set(BOW_R * (Math.sin(th) - th), BOW_R * (1 - Math.cos(th)), 0);
		},
		0.62
	);
};

/** A stocking swaying from its hook: a slow, uneven swing, out of step with its neighbours. */
const sock = (a: AnchorInfo): AmbientEffect => {
	const r = rng(a.seed);
	const [body, stripe] = a.params.colors as [string, string];
	const period = 2.8 + r() * 1.4;
	const ph = r() * Math.PI * 2;
	const ph2 = r() * Math.PI * 2;
	return lifted(
		a,
		'Stockings',
		stocking(body, stripe),
		(time, pivot) => {
			const w = (time / period) * Math.PI * 2;
			pivot.rotation.z = 0.04 * Math.sin(w + ph) + 0.012 * Math.sin(w * 2.7 + ph2);
			pivot.rotation.x = 0.025 * Math.sin(w * 0.8 + ph2);
		},
		0.7
	);
};

/** The lodge's lifted pieces: every `swing` anchor becomes a rocking horse or a swaying stocking. */
export const swingers: AmbientHook = (ctx) =>
	ctx.anchors('swing').map((a) => (a.params.piece === 'horse' ? rocker(a) : sock(a)));
