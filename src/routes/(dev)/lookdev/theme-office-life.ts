/**
 * SPIKE-002 round 5, animations round 2 (throwaway): the steampunk office's living things, as theme
 * hooks for the ambient layer (see `ambient.ts`). Each replaces a static stand-in in the house (a
 * 'hide' tag with the same label) with a moving copy in the top layer, glued to an anchor:
 * - **Corgi:** the office dog breathes in its basket, and every 14–28 s (seeded) lifts its head,
 *   looks about and settles again.
 * - **Pneumatic post:** every 16–32 s a brass capsule stands up in the receiver's tray and shoots up
 *   into the bell with a puff; a few seconds later another drops back into the tray with a smaller one.
 * - **Ceiling fan:** the engine hall's brass fan turns slowly.
 * Copies use plain standard materials hidden behind the house's depth (so the basket rim and the
 * bell still cover them); everything is seeded, nothing uses `Math.random`.
 */
import {
	CylinderGeometry,
	Group,
	type Material,
	Mesh,
	MeshStandardMaterial,
	Quaternion,
	Vector3
} from 'three';
import { type AmbientEffect, type AmbientHook, type AnchorInfo, schedule } from './ambient.ts';
import { ceilingFanBlades, CORGI_NECK, corgiParts } from './theme-office-sp-props.ts';
import { occludeByHouse } from './toplayer.ts';

const PI = Math.PI;

/** A standard material hidden behind the house's depth, owned by one effect. */
const matOf = (
	owned: Material[],
	o: ConstructorParameters<typeof MeshStandardMaterial>[0]
): MeshStandardMaterial => {
	const m = new MeshStandardMaterial(o);
	occludeByHouse(m);
	owned.push(m);
	return m;
};

/** Smoothstep between 0 and 1. */
const ease = (x: number): number => {
	const t = Math.min(1, Math.max(0, x));
	return t * t * (3 - 2 * t);
};

/** Disposes the materials an effect owns (geometries come from the kit's memo or are listed too). */
const disposer =
	(owned: Material[], geos: { dispose: () => void }[] = []) =>
	(): void => {
		owned.forEach((m) => m.dispose());
		geos.forEach((g) => g.dispose());
	};

// ---------------------------------------------------------------------------------------------
// The corgi
// ---------------------------------------------------------------------------------------------

/** One dog: its breathing body and a head that lifts and looks about now and then. */
const corgi = (a: AnchorInfo): AmbientEffect => {
	const owned: Material[] = [];
	const parts = corgiParts(
		// a shade darker than the house's dog: the top layer has no shadows or occlusion to darken it
		matOf(owned, { color: '#9e5524', roughness: 0.7 }),
		matOf(owned, { color: '#d6cbb8', roughness: 0.7 }),
		matOf(owned, { color: '#17181b', roughness: 0.4 }),
		matOf(owned, { color: '#d4a74e', metalness: 0.4, roughness: 0.35 })
	);
	const root = new Group();
	root.add(...parts.body, ...parts.chest);
	const neck = new Vector3(...CORGI_NECK);
	const head = new Group();
	head.position.copy(neck);
	for (const o of parts.head) {
		o.position.sub(neck);
		head.add(o);
	}
	root.add(head);
	const breathers = [...parts.body.slice(0, 1), ...parts.chest].map((o) => ({
		o,
		y: o.scale.y,
		z: o.scale.z
	}));
	// the nose points from the neck toward the muzzle; lifting turns it about (nose × up)
	const nose = new Vector3(0.125, 0.07, 0.08).sub(neck).setY(0).normalize();
	const liftAxis = new Vector3().crossVectors(nose, new Vector3(0, 1, 0)).normalize();
	const up = new Vector3(0, 1, 0);
	const qLift = new Quaternion();
	const qLook = new Quaternion();
	const when = schedule(a.seed, 14, 28, 6);
	return {
		object: root,
		kind: 'mover',
		label: 'Corgi',
		follow: a.object,
		update: (t, running) => {
			if (!running) return;
			// slow sleepy breathing, a little faster while awake
			const e = when(t.time);
			const awake = e.index >= 0 ? e.age : Infinity;
			const lift = ease(awake / 0.8) * (1 - ease((awake - 3.6) / 1.3));
			const breath = Math.sin(t.time * (PI * 2) * (0.32 + 0.12 * lift));
			for (const b of breathers) {
				b.o.scale.y = b.y * (1 + 0.05 * breath);
				b.o.scale.z = b.z * (1 + 0.025 * breath);
			}
			const look = lift * 0.45 * Math.sin(Math.max(0, awake - 0.8) * 1.6);
			qLift.setFromAxisAngle(liftAxis, 0.55 * lift);
			qLook.setFromAxisAngle(up, look);
			head.quaternion.multiplyQuaternions(qLook, qLift);
			head.position.copy(neck);
			head.position.y += 0.012 * lift + 0.002 * breath;
		},
		dispose: disposer(owned)
	};
};

// ---------------------------------------------------------------------------------------------
// The pneumatic post
// ---------------------------------------------------------------------------------------------

/** One receiver: a capsule fired up into the bell, and later another dropping back into the tray. */
const post = (a: AnchorInfo, ctx: Parameters<AmbientHook>[0]): AmbientEffect => {
	const owned: Material[] = [];
	const brass = matOf(owned, { color: '#d4a74e', metalness: 0.45, roughness: 0.35 });
	const cap = matOf(owned, { color: '#5e1a16', roughness: 0.4 });
	const body = new CylinderGeometry(0.016, 0.016, 0.08, 12);
	const ends = new CylinderGeometry(0.018, 0.018, 0.012, 12);
	const capsule = new Group();
	capsule.add(new Mesh(body, brass));
	for (const s of [-1, 1]) {
		const e = new Mesh(ends, cap);
		e.position.y = s * 0.04;
		capsule.add(e);
	}
	const root = new Group();
	root.add(capsule);
	// in the anchor's frame: the tray's resting spot (lying along x) and the bell's mouth above
	const tray = new Vector3(0.02, -0.024, 0);
	const mouth = new Vector3(0, 0, 0);
	const gone = new Vector3(0, 0.14, 0);
	const when = schedule(a.seed, 16, 32, 7);
	const puffed = new Set<string>();
	const world = new Vector3();
	const puff = (key: string, y: number, count: number): void => {
		if (puffed.has(key)) return;
		puffed.add(key);
		if (puffed.size > 64) puffed.delete(puffed.values().next().value as string);
		world.set(0, y, 0.01);
		a.object.localToWorld(world);
		ctx.burst(world, {
			count,
			color: '#f2eee4',
			opacity: 0.5,
			size: [0.012, 0.045],
			life: 0.9,
			velocity: [0, -0.04, 0.05],
			spread: 0.02
		});
	};
	const at = new Vector3();
	return {
		object: root,
		kind: 'mover',
		label: 'Pneumatic post',
		follow: a.object,
		update: (t, running) => {
			if (!running) return;
			const e = when(t.time);
			const age = e.index >= 0 ? e.age : Infinity;
			// 0–0.4 s: stand up under the bell; 0.4–0.6 s: shoot up (the bell hides it); 6–6.3 s: one
			// drops back; then it lies in the tray until the next
			let lying = 1;
			if (age < 0.4) {
				const k = ease(age / 0.4);
				at.lerpVectors(tray, mouth, k);
				lying = 1 - k;
			} else if (age < 0.6) {
				at.lerpVectors(mouth, gone, ease((age - 0.4) / 0.2));
				lying = 0;
				puff(`up${e.index}`, 0, 10);
			} else if (age < 6) {
				at.copy(gone);
				lying = 0;
			} else if (age < 6.35) {
				const k = ease((age - 6) / 0.35);
				at.lerpVectors(gone, tray, k);
				lying = ease((age - 6.2) / 0.15);
				puff(`down${e.index}`, 0, 5);
			} else at.copy(tray);
			capsule.position.copy(at);
			capsule.rotation.set(0, 0, (PI / 2) * lying);
			capsule.visible = at.y < 0.06;
		},
		dispose: disposer(owned, [body, ends])
	};
};

// ---------------------------------------------------------------------------------------------
// The ceiling fan
// ---------------------------------------------------------------------------------------------

/** One fan: its blades turning slowly about the hub. */
const fan = (a: AnchorInfo): AmbientEffect => {
	const owned: Material[] = [];
	const blades = new Group();
	blades.add(
		...ceilingFanBlades(
			matOf(owned, { color: '#4a2a17', roughness: 0.45 }),
			matOf(owned, { color: '#d4a74e', metalness: 0.45, roughness: 0.35 })
		)
	);
	const root = new Group();
	root.add(blades);
	const phase = (a.seed % 628) / 100;
	return {
		object: root,
		kind: 'spin',
		label: 'Ceiling fan',
		follow: a.object,
		update: (t, running) => {
			if (running) blades.rotation.y = phase + t.time * 2.4;
		},
		dispose: disposer(owned)
	};
};

/** The office's living things: the corgi, the pneumatic post, the ceiling fan. */
export const officeLife: AmbientHook = (ctx) => [
	...ctx.anchors('corgi').map(corgi),
	...ctx.anchors('post').map((a) => post(a, ctx)),
	...ctx.anchors('fan').map(fan)
];
