/**
 * SPIKE-011 (throwaway): the Victorian museum's pieces for the fossil hall, the archive and the
 * curator's study, in the spike's procedural style (`kit.ts` blocks, lathes and plates; seeded, no
 * `Math.random`). The hero is a mounted dinosaur skeleton on a slate plinth, ribcage and long tail
 * reading from straight above; round it brass stanchions with crimson velvet ropes, a Foucault
 * pendulum on a brass tripod, glass cases (a tall mineral case, table cases of ammonites and skulls),
 * gas standards with milk-glass globes. The archive: tall racks of boxes and jars, a rolling ladder,
 * stencilled packing crates spilling straw, a dodo under a bell jar. The study: a partners' desk, a
 * cabinet of curiosities, a butterfly case, a stuffed owl, specimen jars. Story props: a stanchion
 * knocked down with its rope on the floor, a rib fallen from the skeleton, a crate jemmied open.
 * Ambient anchors (`theme-museum-ambient.ts`): `pendulum` (the swinging bob; the still one is a
 * `hide` stand-in), `shaft` (skylight beams), `moth` (round a lamp), `lantern` (the watchman's
 * bull's-eye lantern).
 */
import {
	CircleGeometry,
	DoubleSide,
	type Material,
	Mesh,
	MeshPhysicalMaterial,
	OctahedronGeometry,
	type Object3D,
	TorusGeometry
} from 'three';
import { anchor, tagged } from './ambient.ts';
import { limb, type V3 } from './dolls.ts';
import {
	ball,
	block,
	brass,
	ceramic,
	fabric,
	gilt,
	glow,
	group,
	iron,
	lathe,
	leather,
	mesh,
	painted,
	rbox,
	rod,
	slab,
	turnedLeg,
	wood
} from './kit.ts';
import { paint, rng } from './textures.ts';
import { butterflies, exhibitCard } from './theme-museum-tex.ts';

const TAU = Math.PI * 2;

/** The museum's palette of materials (memoized in the kit by colour). */
export const MUSE = {
	bone: () => painted('#e3d2ad', undefined, 0.55),
	boneDark: () => painted('#b89a6a', undefined, 0.6),
	ebony: () => wood('#1d1714', undefined, 1.2),
	mahogany: () => wood('#4a1e12'),
	stone: () => painted('#cfc6b4', undefined, 0.8),
	velvet: () => fabric('#8a1424'),
	baize: () => fabric('#2c4a36'),
	nickel: () => painted('#c9ccc8', undefined, 0.3)
};

let pane: Material | undefined;
/** Clear display-case glass: faintly green, mostly see-through (no transmission: cheap). */
export const caseGlass = (): Material =>
	(pane ??= new MeshPhysicalMaterial({
		color: '#e2f0ec',
		roughness: 0.04,
		metalness: 0.1,
		clearcoat: 1,
		clearcoatRoughness: 0.03,
		transparent: true,
		opacity: 0.16,
		depthWrite: false,
		side: DoubleSide
	}));

/** A mesh from a raw geometry (not memoized), for one-off shapes. */
const raw = (g: import('three').BufferGeometry, m: Material, at: V3 = [0, 0, 0]): Mesh => {
	const o = new Mesh(g, m);
	o.position.set(...at);
	o.castShadow = true;
	o.receiveShadow = true;
	return o;
};

/** A bone between two points: a shaft with a knuckle at each end. */
const bone = (a: V3, b: V3, r: number, m: Material): Object3D[] => [
	raw(limb(a, b, r, r * 0.8, 6), m),
	mesh(ball(r * 1.5, 6), m, a),
	mesh(ball(r * 1.3, 6), m, b)
];

/** A point on a Catmull-ish polyline through `pts` at t (0..1), linear between points. */
const along = (pts: V3[], t: number): V3 => {
	const f = Math.min(pts.length - 1.0001, Math.max(0, t * (pts.length - 1)));
	const i = Math.floor(f);
	const k = f - i;
	const [p, q] = [pts[i], pts[i + 1]];
	return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k];
};

// ---------------------------------------------------------------------------------------------
// The fossil hall
// ---------------------------------------------------------------------------------------------

/**
 * The hero: a mounted theropod skeleton on a slate plinth, head toward +x, about 1.7 long and 0.8
 * tall: a curved spine of vertebrae with dorsal spines, a ribcage of arched ribs, a long tail that
 * swings sideways (so it reads from above), two strong legs, small arms, a skull with a jaw and
 * teeth, held up by iron armature. `missing` leaves one rib out (it lies on the floor, a story prop).
 */
export const skeleton = (missing = 3): Object3D => {
	const b = MUSE.bone();
	const dark = MUSE.boneDark();
	const arm = iron();
	const stone = painted('#4a4a50', undefined, 0.55);
	const parts: Object3D[] = [];
	// the plinth: a stepped slate base with a brass label on its front
	parts.push(
		mesh(slab(1.86, 0.66, 0.05, 0.03), stone, [0, 0, 0]),
		mesh(slab(1.74, 0.54, 0.05, 0.02), stone, [0, 0.05, 0]),
		block([0.22, 0.05, 0.008], brass(), [0.3, 0.025, 0.272], 0.003)
	);
	const base = 0.1;
	// the spine: tail tip at -x (curving to -z), up over the hips, the neck rising to the skull
	const spine: V3[] = [
		[-0.88, base + 0.16, -0.18],
		[-0.7, base + 0.26, -0.13],
		[-0.48, base + 0.4, -0.06],
		[-0.22, base + 0.55, -0.01],
		[0.0, base + 0.6, 0],
		[0.22, base + 0.6, 0],
		[0.42, base + 0.66, 0],
		[0.56, base + 0.76, 0]
	];
	const n = 26;
	for (let i = 0; i < n; i++) {
		const t = i / (n - 1);
		const p = along(spine, t);
		const s = 0.016 + Math.sin(Math.min(1, t * 1.4) * Math.PI * 0.5) * 0.026;
		const v = mesh(rbox(s * 1.6, s * 1.5, s * 1.8, s * 0.4), b, p);
		parts.push(v);
		// dorsal spines, tallest over the hips
		if (t > 0.15 && t < 0.85) {
			const hgt = 0.03 + Math.sin(((t - 0.15) / 0.7) * Math.PI) * 0.07;
			parts.push(block([0.012, hgt, 0.016], b, [p[0], p[1] + s * 0.6, p[2]], 0.003));
		}
	}
	// the ribcage: arched ribs hanging from the chest vertebrae, widest in the middle
	for (let i = 0; i < 7; i++) {
		if (i === missing) continue;
		const t = 0.52 + i * 0.045;
		const p = along(spine, t);
		const rr = 0.08 + Math.sin((i / 6) * Math.PI) * 0.07;
		const rib = raw(new TorusGeometry(rr, 0.011, 5, 14, Math.PI), b, [p[0], p[1] - rr, p[2]]);
		rib.rotation.set(0, Math.PI / 2, 0);
		parts.push(rib);
	}
	// gastralia (belly ribs) as a light row under the cage
	for (let i = 0; i < 5; i++) {
		const p = along(spine, 0.55 + i * 0.05);
		parts.push(block([0.006, 0.006, 0.12], dark, [p[0], base + 0.3 + i * 0.006, 0], 0.002));
	}
	// pelvis and the legs: thigh down-forward, shin down-back, a long foot with three toes
	const hip = along(spine, 0.43);
	parts.push(mesh(rbox(0.17, 0.1, 0.16, 0.03), b, [hip[0], hip[1] - 0.05, hip[2]]));
	for (const s of [-1, 1]) {
		const z = s * 0.075;
		const knee: V3 = [hip[0] + 0.1, base + 0.3, z * 1.1];
		const ankle: V3 = [hip[0] - 0.02, base + 0.1, z * 1.15];
		const ball0: V3 = [hip[0] + 0.05, base + 0.03, z * 1.2];
		parts.push(
			...bone([hip[0], hip[1] - 0.06, z], knee, 0.03, b),
			...bone(knee, ankle, 0.022, b),
			...bone(ankle, ball0, 0.015, b),
			...[-0.4, 0, 0.4].flatMap((a) =>
				bone(
					ball0,
					[ball0[0] + Math.cos(a) * 0.08, base + 0.01, ball0[2] + Math.sin(a) * 0.05],
					0.009,
					b
				)
			)
		);
	}
	// small arms off the chest
	const chest = along(spine, 0.74);
	for (const s of [-1, 1]) {
		const sh: V3 = [chest[0], chest[1] - 0.09, s * 0.06];
		const el: V3 = [chest[0] + 0.04, chest[1] - 0.16, s * 0.08];
		parts.push(
			...bone(sh, el, 0.012, b),
			...bone(el, [el[0] + 0.05, el[1] - 0.02, el[2]], 0.009, b)
		);
	}
	// the skull: a long boxy head with a jaw, dark eye holes and a row of teeth
	const head = spine[spine.length - 1];
	const hx = head[0] + 0.1;
	const hy = head[1] + 0.02;
	parts.push(
		mesh(rbox(0.28, 0.12, 0.12, 0.035), b, [hx + 0.02, hy, 0]),
		mesh(rbox(0.25, 0.04, 0.1, 0.015), b, [hx + 0.03, hy - 0.085, 0]),
		...[-1, 1].map((s) =>
			mesh(ball(0.016, 8), painted('#2a2018', undefined, 0.9), [hx - 0.04, hy + 0.02, s * 0.055])
		),
		...[-1, 1].map((s) =>
			mesh(ball(0.014, 6), painted('#2a2018', undefined, 0.9), [hx + 0.06, hy - 0.005, s * 0.057])
		)
	);
	for (let i = 0; i < 7; i++) {
		const tooth = raw(new OctahedronGeometry(0.008), painted('#f4ead4', undefined, 0.4), [
			hx - 0.06 + i * 0.026,
			hy - 0.062,
			0.04
		]);
		tooth.scale.set(0.6, 1.6, 0.6);
		parts.push(tooth, tooth.clone().translateZ(-0.08));
	}
	// iron armature: two posts from the plinth up to the hips and the chest
	for (const t of [0.43, 0.7]) {
		const p = along(spine, t);
		parts.push(mesh(rod(0.008, p[1] - base - 0.02), arm, [p[0], base, p[2]]));
	}
	// the mount stands taller than the plinth is long: scale the bones, not the slate
	const bones = group(parts.slice(3));
	bones.scale.set(1.18, 1.22, 1.15);
	bones.position.y = -base * 0.22; // the feet stay on the plinth
	return group([...parts.slice(0, 3), bones]);
};

/** A fallen rib, lying on the floor (story). */
export const fallenRib = (): Object3D => {
	const rib = raw(
		new TorusGeometry(0.11, 0.007, 4, 12, Math.PI * 0.95),
		MUSE.bone(),
		[0, 0.007, 0]
	);
	rib.rotation.x = -Math.PI / 2;
	return group([rib]);
};

/** A brass stanchion: a weighted foot, a turned post and a knob with a ring. */
export const stanchion = (): Object3D =>
	group([
		mesh(
			lathe(
				'm-stanchion',
				[
					[0, 0],
					[0.045, 0],
					[0.045, 0.012],
					[0.02, 0.025],
					[0.008, 0.04],
					[0.008, 0.25],
					[0.016, 0.26],
					[0.02, 0.28],
					[0, 0.29]
				],
				14
			),
			brass()
		)
	]);

/** A crimson velvet rope sagging between two points (local), with brass clips at its ends. */
export const rope = (a: V3, b: V3, sag = 0.05): Object3D[] => {
	const n = 8;
	const pts = Array.from({ length: n + 1 }, (_, i): V3 => {
		const t = i / n;
		return [
			a[0] + (b[0] - a[0]) * t,
			a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag,
			a[2] + (b[2] - a[2]) * t
		];
	});
	const m = MUSE.velvet();
	return [
		...pts.slice(1).map((p, i) => raw(limb(pts[i], p, 0.008, 0.008, 6), m)),
		...pts.slice(1, -1).map((p) => mesh(ball(0.008, 6), m, p)),
		mesh(ball(0.011, 8), brass(), a),
		mesh(ball(0.011, 8), brass(), b)
	];
};

/** A row of stanchions along `pts` (world xz) with ropes between them; `fallen` knocks one down. */
export const ropeLine = (pts: [number, number][], y: number, fallen = -1): Object3D[] => {
	const out: Object3D[] = [];
	const top = 0.27;
	pts.forEach(([x, z], i) => {
		if (i === fallen) {
			// knocked over: lying on its side, the rope dropped to the floor
			const s = stanchion();
			s.rotation.set(0, 0.6, Math.PI / 2 - 0.08);
			s.position.set(x, y + 0.045, z);
			out.push(s);
			return;
		}
		const s = stanchion();
		s.position.set(x, y, z);
		out.push(s);
	});
	for (let i = 0; i < pts.length - 1; i++) {
		const [a, b] = [pts[i], pts[i + 1]];
		const down = i === fallen || i + 1 === fallen;
		const g = group(
			rope(
				[a[0], y + (i === fallen ? 0.01 : top), a[1]],
				[b[0], y + (i + 1 === fallen ? 0.01 : top), b[1]],
				down ? 0.01 : 0.06
			)
		);
		out.push(g);
	}
	return out;
};

/**
 * The Foucault pendulum: a tall brass tripod, a compass rose on the floor ringed by a brass rail
 * with little skittles to knock down, and the bob hanging still (a `hide` stand-in: the ambient
 * layer swings a copy from the `pendulum` anchor at the pivot).
 */
export const foucault = (h = 1.28): Object3D => {
	const legs = [0, 1, 2].map((i) => (i / 3) * TAU + Math.PI / 6);
	const foot = 0.34;
	const pivot: V3 = [0, h, 0];
	const still = tagged(brass(), 'museum:bob', 'hide', { label: 'Foucault pendulum' });
	const wire = tagged(iron(), 'museum:wire', 'hide', { label: 'Foucault pendulum' });
	const rose = paint(128, 128, (g, w) => {
		g.fillStyle = '#e8dcc0';
		g.beginPath();
		g.arc(w / 2, w / 2, w / 2, 0, TAU);
		g.fill();
		g.strokeStyle = '#3a2a1a';
		g.lineWidth = 2;
		for (let i = 0; i < 24; i++) {
			const a = (i / 24) * TAU;
			const r0 = i % 6 === 0 ? 20 : 44;
			g.beginPath();
			g.moveTo(w / 2 + Math.cos(a) * r0, w / 2 + Math.sin(a) * r0);
			g.lineTo(w / 2 + Math.cos(a) * 60, w / 2 + Math.sin(a) * 60);
			g.stroke();
		}
		g.fillStyle = '#8a1a1a';
		g.beginPath();
		g.moveTo(w / 2, 6);
		g.lineTo(w / 2 + 8, w / 2);
		g.lineTo(w / 2, w - 6);
		g.lineTo(w / 2 - 8, w / 2);
		g.fill();
	});
	const floor = mesh(
		new CircleGeometry(0.28, 32),
		painted('#ffffff', rose, 0.4),
		[0, 0.003, 0],
		0,
		false
	);
	floor.rotation.x = -Math.PI / 2;
	const rail = raw(new TorusGeometry(0.3, 0.008, 6, 40), brass(), [0, 0.09, 0]);
	rail.rotation.x = Math.PI / 2;
	return group([
		floor,
		rail,
		...Array.from({ length: 8 }, (_, i) => {
			const a = (i / 8) * TAU;
			return mesh(rod(0.006, 0.09), brass(), [Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3]);
		}),
		// skittles round the rose (two already knocked flat)
		...Array.from({ length: 12 }, (_, i) => {
			const a = (i / 12) * TAU;
			const pin = mesh(
				lathe(
					'm-skittle',
					[
						[0, 0],
						[0.007, 0],
						[0.009, 0.015],
						[0.004, 0.028],
						[0.006, 0.034],
						[0, 0.038]
					],
					8
				),
				ceramic('#f2ead8'),
				[Math.cos(a) * 0.22, 0.004, Math.sin(a) * 0.22]
			);
			if (i % 5 === 1) pin.rotation.set(Math.PI / 2, 0, a);
			return pin;
		}),
		// the tripod
		...legs.map((a) =>
			raw(
				limb([Math.cos(a) * foot, 0, Math.sin(a) * foot], [0, h + 0.02, 0], 0.012, 0.008, 8),
				brass()
			)
		),
		mesh(ball(0.03, 12), brass(), [0, h + 0.03, 0]),
		// the bob hanging still, and its wire
		raw(limb(pivot, [0, 0.16, 0], 0.0025, 0.0025, 4), wire),
		mesh(
			lathe(
				'm-bob',
				[
					[0, -0.04],
					[0.03, 0],
					[0.045, 0.03],
					[0.04, 0.05],
					[0.006, 0.07],
					[0, 0.075]
				],
				16
			),
			still,
			[0, 0.085, 0]
		),
		anchor('pendulum', { label: 'Foucault pendulum', length: h - 0.125 }, pivot)
	]);
};

/** A gas standard: a fluted iron column with three milk-glass globes on scrolled arms. */
export const gasStandard = (h = 1.0): Object3D => {
	const globeM = glow('#fff4dc', '#ffd890', 1.4);
	return group([
		mesh(
			lathe(
				'm-gascol',
				[
					[0, 0],
					[0.07, 0],
					[0.07, 0.04],
					[0.04, 0.08],
					[0.022, 0.12],
					[0.018, h - 0.1],
					[0.03, h - 0.08],
					[0.03, h - 0.06],
					[0, h - 0.06]
				],
				12
			),
			iron()
		),
		...[0, 1, 2].flatMap((i) => {
			const a = (i / 3) * TAU;
			const tip: V3 = [Math.cos(a) * 0.11, h, Math.sin(a) * 0.11];
			return [
				raw(limb([0, h - 0.07, 0], tip, 0.006, 0.006, 6), iron()),
				mesh(ball(0.035, 12), globeM, [tip[0], tip[1] + 0.04, tip[2]]),
				anchor(
					'glow',
					{
						label: 'Gas lamps',
						radius: 0.32,
						color: '#ffc870',
						mode: 'breathe',
						strength: 0.22,
						day: 0.2
					},
					[tip[0], 0.002, tip[2]]
				)
			];
		})
	]);
};

/** Some rough mineral crystals in seeded colours, standing in a cluster (inside a case). */
const minerals = (seed: number, w: number, d: number): Object3D[] => {
	const r = rng(seed);
	const hues = ['#7a3a9a', '#d8e4f0', '#2a8a6a', '#c8602a', '#e8c840', '#3a5aa8', '#c83a5a'];
	return Array.from({ length: 9 }, () => {
		const c = hues[Math.floor(r() * hues.length)];
		const s = 0.02 + r() * 0.025;
		const m = raw(new OctahedronGeometry(s), ceramic(c), [
			(r() - 0.5) * w,
			s * 0.9,
			(r() - 0.5) * d
		]);
		m.scale.set(0.7, 1.6, 0.7);
		m.rotation.set(r() * 0.4, r() * TAU, r() * 0.4);
		return m;
	});
};

/** An ammonite lying flat: a spiral painted on a disc. */
const ammoniteTex = () =>
	paint(64, 64, (g, w) => {
		g.fillStyle = '#9a7a54';
		g.beginPath();
		g.arc(w / 2, w / 2, w / 2, 0, TAU);
		g.fill();
		g.strokeStyle = '#4a3420';
		g.lineWidth = 2;
		g.beginPath();
		for (let a = 0; a < TAU * 3.2; a += 0.15) {
			const rr = 1 + a * 2.9;
			g.lineTo(w / 2 + Math.cos(a) * rr, w / 2 + Math.sin(a) * rr);
		}
		g.stroke();
		for (let a = 0; a < TAU * 3; a += 0.5) {
			const rr = 1 + a * 2.9;
			g.beginPath();
			g.moveTo(w / 2 + Math.cos(a) * rr, w / 2 + Math.sin(a) * rr);
			g.lineTo(w / 2 + Math.cos(a) * (rr + 7), w / 2 + Math.sin(a) * (rr + 7));
			g.stroke();
		}
	});
let ammo: Material | undefined;

/** A small skull (a fox or a monkey): a ball cranium, a snout, dark sockets. */
const skull = (at: V3, s: number, rotY: number): Object3D => {
	const b = MUSE.bone();
	const g = group(
		[
			mesh(ball(0.03 * s, 10), b, [0, 0.026 * s, 0]),
			mesh(rbox(0.028 * s, 0.022 * s, 0.04 * s, 0.008 * s), b, [0, 0.016 * s, 0.03 * s]),
			...[-1, 1].map((k) =>
				mesh(ball(0.009 * s, 6), painted('#2a2018', undefined, 0.9), [
					k * 0.013 * s,
					0.03 * s,
					0.022 * s
				])
			)
		],
		at,
		rotY
	);
	return g;
};

/**
 * A table case: an ebonised stand on turned legs, a baize bed and a glass lid; `contents` is
 * 'ammonites' or 'skulls'. Its top is at about 0.44 (a paper may lie on the glass).
 */
export const tableCase = (
	w: number,
	d: number,
	contents: 'ammonites' | 'skulls',
	seed: number
): Object3D => {
	const e = MUSE.ebony();
	const legH = 0.3;
	const r = rng(seed);
	const items: Object3D[] = [];
	if (contents === 'ammonites') {
		ammo ??= painted('#ffffff', ammoniteTex(), 0.6);
		for (let i = 0; i < 6; i++) {
			const s = 0.025 + r() * 0.025;
			const m = mesh(
				new CircleGeometry(s, 16),
				ammo,
				[(-0.5 + (i + 0.5) / 6) * (w - 0.1), legH + 0.052, (r() - 0.5) * (d - 0.12)],
				0,
				false
			);
			m.rotation.set(-Math.PI / 2, 0, r() * TAU);
			items.push(
				m,
				mesh(
					new CircleGeometry(0.012, 8),
					painted('#f4ecd8', undefined, 0.8),
					[m.position.x, legH + 0.052, m.position.z + s + 0.02],
					0,
					false
				)
			);
			items[items.length - 1].rotation.x = -Math.PI / 2;
		}
	} else
		for (let i = 0; i < 4; i++)
			items.push(
				skull(
					[(-0.5 + (i + 0.5) / 4) * (w - 0.1), legH + 0.05, (r() - 0.5) * 0.05],
					0.9 + r() * 0.4,
					(r() - 0.5) * 0.8
				)
			);
	return group([
		...[-1, 1].flatMap((sx) =>
			[-1, 1].map((sz) =>
				mesh(turnedLeg(legH, 0.018), e, [sx * (w / 2 - 0.03), 0, sz * (d / 2 - 0.03)])
			)
		),
		block([w, 0.06, d], e, [0, legH, 0], 0.008),
		block([w - 0.04, 0.005, d - 0.04], MUSE.baize(), [0, legH + 0.06, 0], 0.002),
		...items,
		// the glass lid in a thin ebony frame
		block([w, 0.07, 0.008], caseGlass(), [0, legH + 0.06, d / 2 - 0.004], 0.001),
		block([w, 0.07, 0.008], caseGlass(), [0, legH + 0.06, -d / 2 + 0.004], 0.001),
		block([0.008, 0.07, d], caseGlass(), [w / 2 - 0.004, legH + 0.06, 0], 0.001),
		block([0.008, 0.07, d], caseGlass(), [-w / 2 + 0.004, legH + 0.06, 0], 0.001),
		block([w, 0.006, d], caseGlass(), [0, legH + 0.13, 0], 0.001),
		...[-1, 1].flatMap((sx) =>
			[-1, 1].map((sz) =>
				block(
					[0.012, 0.076, 0.012],
					e,
					[sx * (w / 2 - 0.006), legH + 0.06, sz * (d / 2 - 0.006)],
					0.002
				)
			)
		),
		mesh(
			rbox(0.07, 0.044, 0.002, 0.001),
			painted('#ffffff', exhibitCard(contents === 'ammonites' ? 'No. 14' : 'No. 22'), 0.8),
			[0, legH + 0.03, d / 2 + 0.002],
			0,
			false
		)
	]);
};

/**
 * A tall glazed case on an ebonised cabinet base: glass on all four sides and the top, brass-capped
 * corner posts, three glass shelves of `contents` ('minerals' or 'birds'). About 1.05 tall.
 */
export const tallCase = (
	w: number,
	d: number,
	contents: 'minerals' | 'jars',
	seed: number
): Object3D => {
	const e = MUSE.ebony();
	const baseH = 0.34;
	const glassH = 0.66;
	const parts: Object3D[] = [
		block([w, baseH, d], e, [0, 0, 0], 0.01),
		block([w + 0.03, 0.025, d + 0.03], e, [0, baseH, 0], 0.006),
		...[0, 1].map((i) =>
			block(
				[w / 2 - 0.04, baseH - 0.1, 0.008],
				wood('#2a201a'),
				[(i - 0.5) * (w / 2), 0.05, d / 2],
				0.004
			)
		),
		...[0, 1].map((i) =>
			mesh(ball(0.008, 6), brass(), [
				(i - 0.5) * (w / 2) + (i ? -0.04 : 0.04),
				baseH / 2,
				d / 2 + 0.008
			])
		),
		// glass box
		block([w - 0.02, glassH, 0.006], caseGlass(), [0, baseH + 0.025, d / 2 - 0.01], 0.001),
		block([w - 0.02, glassH, 0.006], caseGlass(), [0, baseH + 0.025, -d / 2 + 0.01], 0.001),
		block([0.006, glassH, d - 0.02], caseGlass(), [w / 2 - 0.01, baseH + 0.025, 0], 0.001),
		block([0.006, glassH, d - 0.02], caseGlass(), [-w / 2 + 0.01, baseH + 0.025, 0], 0.001),
		block([w + 0.02, 0.04, d + 0.02], e, [0, baseH + 0.025 + glassH, 0], 0.008),
		block([w + 0.05, 0.015, d + 0.05], e, [0, baseH + 0.065 + glassH, 0], 0.005),
		...[-1, 1].flatMap((sx) =>
			[-1, 1].flatMap((sz) => [
				block(
					[0.018, glassH, 0.018],
					e,
					[sx * (w / 2 - 0.009), baseH + 0.025, sz * (d / 2 - 0.009)],
					0.003
				),
				mesh(ball(0.012, 8), brass(), [
					sx * (w / 2 - 0.009),
					baseH + 0.1 + glassH,
					sz * (d / 2 - 0.009)
				])
			])
		)
	];
	const r = rng(seed);
	for (let s = 0; s < 3; s++) {
		const y = baseH + 0.025 + s * 0.21;
		if (s > 0) parts.push(block([w - 0.04, 0.006, d - 0.04], caseGlass(), [0, y, 0], 0.001));
		const shelf = group(
			contents === 'minerals' ? minerals(seed + s, w - 0.12, d - 0.1) : jars(r, w - 0.1),
			[0, y + 0.006, 0]
		);
		parts.push(shelf);
	}
	return group(parts);
};

/** Specimen jars of seeded size and tint, in a row along x (spirit jars with a floating shape). */
const jars = (r: () => number, w: number): Object3D[] => {
	const tints = ['#d8c87a', '#c8b060', '#b8c898', '#e0d0a0'];
	const n = 4;
	return Array.from({ length: n }, (_, i) => {
		const h = 0.07 + r() * 0.06;
		const rr = 0.025 + r() * 0.012;
		const x = (-0.5 + (i + 0.5) / n) * w;
		const liquid = new MeshPhysicalMaterial({
			color: tints[Math.floor(r() * tints.length)],
			roughness: 0.1,
			transparent: true,
			opacity: 0.55,
			depthWrite: false
		});
		return group(
			[
				mesh(rod(rr, h, 12), liquid),
				mesh(ball(rr * 0.6, 8), painted('#c8a890', undefined, 0.5), [0, h * 0.45, 0]),
				mesh(rod(rr * 1.08, 0.012, 12), painted('#2a2420', undefined, 0.5), [0, h, 0])
			],
			[x, 0, 0]
		);
	});
};

/** A row of spirit jars on a little stand (the study's desk and the archive's racks). */
export const jarRow = (w: number, seed: number): Object3D => group(jars(rng(seed), w));

// ---------------------------------------------------------------------------------------------
// The archive
// ---------------------------------------------------------------------------------------------

/** A stencilled packing-crate side. */
const stencil = (text: string) =>
	paint(128, 96, (g, w, h) => {
		g.fillStyle = '#b8976a';
		g.fillRect(0, 0, w, h);
		g.fillStyle = 'rgba(80,50,20,0.25)';
		for (let i = 0; i < 4; i++) g.fillRect(0, (i * h) / 4, w, 2);
		g.fillStyle = '#2a1e14';
		g.font = 'bold 18px monospace';
		g.textAlign = 'center';
		g.fillText(text, w / 2, h / 2 + 6);
	});

/** A packing crate, slatted, with a stencilled side; `open` leaves its lid askew and straw spilling. */
export const crate = (w: number, h: number, d: number, text: string, open = false): Object3D => {
	const m = wood('#a8875c', undefined, 0.3);
	const side = painted('#ffffff', stencil(text), 0.85);
	const straw = fabric('#d8bc6a');
	const parts: Object3D[] = [
		block([w, h, d], m, [0, 0, 0], 0.006),
		mesh(rbox(w * 0.8, h * 0.6, 0.002, 0.001), side, [0, h / 2, d / 2 + 0.002], 0, false),
		...[0.15, 0.85].map((t) =>
			block(
				[w + 0.01, 0.02, d + 0.01],
				wood('#8a6a44', undefined, 0.3),
				[0, h * t - 0.01, 0],
				0.004
			)
		)
	];
	if (open) {
		const lid = block([w, 0.015, d], m, [0, 0, 0], 0.004);
		const g = group([lid], [w * 0.3, h + 0.01, -d * 0.2], 0.4);
		g.rotation.z = -0.25;
		parts.push(g, mesh(rbox(w * 0.9, 0.03, d * 0.9, 0.015), straw, [0, h - 0.005, 0]));
		const r = rng(text.length * 13);
		for (let i = 0; i < 14; i++)
			parts.push(
				block(
					[0.04 + r() * 0.05, 0.003, 0.004],
					straw,
					[w / 2 + r() * 0.2, 0, (r() - 0.5) * d],
					0.001,
					r() * TAU
				)
			);
	} else parts.push(block([w + 0.004, 0.015, d + 0.004], m, [0, h, 0], 0.004));
	return group(parts);
};

/** A crowbar on the floor (story: the crate was jemmied open). */
export const crowbar = (): Object3D =>
	group([
		raw(limb([-0.12, 0.008, 0], [0.12, 0.008, 0.01], 0.006, 0.006, 6), iron()),
		raw(limb([0.12, 0.008, 0.01], [0.14, 0.008, 0.04], 0.006, 0.004, 6), iron())
	]);

/** Archive boxes in seeded colours with a label each, `n` in a row of width `w`. */
const boxes = (w: number, seed: number): Object3D[] => {
	const r = rng(seed);
	const cols = ['#6a4a32', '#4a5a4a', '#7a6a4a', '#3a3a4a', '#8a3a2a'];
	const out: Object3D[] = [];
	let x = -w / 2 + 0.02;
	while (x < w / 2 - 0.1) {
		const bw = 0.08 + r() * 0.06;
		const bh = 0.1 + r() * 0.06;
		out.push(
			block(
				[bw - 0.008, bh, 0.16],
				painted(cols[Math.floor(r() * cols.length)], undefined, 0.75),
				[x + bw / 2, 0, 0],
				0.004
			),
			block(
				[bw * 0.5, 0.03, 0.002],
				painted('#efe4c8', undefined, 0.8),
				[x + bw / 2, bh * 0.55, 0.081],
				0.001
			)
		);
		x += bw;
	}
	return out;
};

/** A tall archive rack: four plank shelves of boxes and jars between ladder-frame uprights. */
export const rack = (w: number, h: number, seed: number): Object3D => {
	const m = wood('#6a5236', undefined, 0.4);
	const parts: Object3D[] = [
		...[-1, 1].flatMap((s) => [
			block([0.03, h, 0.04], m, [s * (w / 2 - 0.015), 0, 0.08], 0.005),
			block([0.03, h, 0.04], m, [s * (w / 2 - 0.015), 0, -0.08], 0.005)
		]),
		block([w, h - 0.02, 0.01], wood('#4a3a28', undefined, 0.3), [0, 0.01, -0.1], 0.003)
	];
	const shelves = 4;
	for (let i = 0; i < shelves; i++) {
		const y = 0.04 + (i * (h - 0.06)) / shelves;
		parts.push(block([w, 0.015, 0.22], m, [0, y, 0], 0.004));
		parts.push(
			group(i === 2 ? [jarRow(w - 0.1, seed + i)] : boxes(w, seed + i), [0, y + 0.015, 0])
		);
	}
	parts.push(block([w, 0.02, 0.22], m, [0, h - 0.02, 0], 0.004));
	return group(parts);
};

/** A library ladder leaning against a rack: two rails and rungs, `h` tall. */
export const ladder = (h: number): Object3D => {
	const m = wood('#7a5a36', undefined, 0.6);
	const lean = 0.25;
	const parts: Object3D[] = [];
	for (const s of [-1, 1])
		parts.push(raw(limb([s * 0.08, 0, lean], [s * 0.08, h, 0], 0.01, 0.01, 6), m));
	for (let i = 1; i < 8; i++) {
		const t = i / 8;
		parts.push(
			raw(limb([-0.08, t * h, lean * (1 - t)], [0.08, t * h, lean * (1 - t)], 0.006, 0.006, 6), m)
		);
	}
	parts.push(...[-1, 1].map((s) => mesh(ball(0.015, 8), brass(), [s * 0.08, 0.012, lean])));
	return group(parts);
};

/** A stuffed dodo on a turned stand under a glass bell jar. */
export const dodo = (): Object3D => {
	const grey = fabric('#8a8478');
	const bell = caseGlass();
	return group([
		mesh(
			lathe(
				'm-dodostand',
				[
					[0, 0],
					[0.12, 0],
					[0.12, 0.03],
					[0.1, 0.04],
					[0, 0.04]
				],
				20
			),
			MUSE.ebony()
		),
		mesh(ball(0.06, 12), grey, [0, 0.11, 0]),
		mesh(ball(0.035, 10), grey, [0.05, 0.17, 0]),
		raw(limb([0.07, 0.17, 0], [0.12, 0.15, 0], 0.016, 0.01, 8), painted('#c8b878', undefined, 0.5)),
		mesh(ball(0.013, 6), painted('#c8b878', undefined, 0.5), [0.122, 0.143, 0]),
		mesh(ball(0.006, 6), painted('#141010', undefined, 0.2), [0.065, 0.18, 0.025]),
		mesh(ball(0.025, 8), fabric('#efe6d4'), [-0.065, 0.13, 0]),
		...[-1, 1].map((s) =>
			raw(
				limb([0, 0.07, s * 0.025], [0.01, 0.04, s * 0.03], 0.007, 0.006, 6),
				painted('#d8b858', undefined, 0.5)
			)
		),
		mesh(
			lathe(
				'm-bell',
				[
					[0, 0.3],
					[0.06, 0.295],
					[0.1, 0.26],
					[0.11, 0.2],
					[0.11, 0.04],
					[0.108, 0.04],
					[0.108, 0.2],
					[0.098, 0.258],
					[0.058, 0.29],
					[0, 0.295]
				],
				24
			),
			bell,
			[0, 0.0, 0]
		)
	]);
};

/** A stone head half out of its straw in a crate (an unpacked colossus). */
export const stoneHead = (): Object3D => {
	const s = painted('#b8a888', undefined, 0.85);
	return group([
		mesh(ball(0.08, 12), s, [0, 0.07, 0]),
		block([0.04, 0.05, 0.03], s, [0, 0.05, 0.07], 0.01),
		block([0.18, 0.1, 0.04], painted('#2a3a6a', undefined, 0.7), [0, 0.08, -0.04], 0.02),
		...[-1, 1].map((k) =>
			mesh(ball(0.01, 6), painted('#3a3028', undefined, 0.8), [k * 0.03, 0.09, 0.07])
		)
	]);
};

// ---------------------------------------------------------------------------------------------
// The curator's study
// ---------------------------------------------------------------------------------------------

/** A partners' desk: two pedestals, a tooled green leather top, a banker's lamp and spirit jars. */
export const partnersDesk = (): Object3D => {
	const m = MUSE.mahogany();
	const w = 0.7;
	const d = 0.42;
	return group([
		...[-1, 1].flatMap((s) => [
			block([0.22, 0.36, d - 0.02], m, [s * (w / 2 - 0.11), 0, 0], 0.01),
			...[0, 1, 2].map((i) =>
				block(
					[0.18, 0.09, 0.008],
					wood('#5a2a18'),
					[s * (w / 2 - 0.11), 0.04 + i * 0.105, d / 2 - 0.006],
					0.003
				)
			)
		]),
		mesh(slab(w + 0.02, d + 0.02, 0.03, 0.01), m, [0, 0.36, 0]),
		block([w - 0.08, 0.004, d - 0.08], leather('#1f4a30'), [0, 0.39, 0], 0.001),
		group([jarRow(0.2, 41)], [-0.18, 0.394, -0.12]),
		mesh(ball(0.03, 10), MUSE.bone(), [0.12, 0.42, 0.06]),
		block([0.1, 0.004, 0.08], fabric('#c8b890'), [0.0, 0.394, 0.05], 0.001, 0.3)
	]);
};

/** A brass microscope for the study desk. */
export const microscope = (): Object3D =>
	group([
		block([0.06, 0.01, 0.05], iron(), [0, 0, 0], 0.003),
		raw(limb([0, 0.01, -0.015], [0, 0.07, -0.01], 0.005, 0.005, 6), brass()),
		raw(limb([0, 0.05, 0.0], [0, 0.11, 0.02], 0.01, 0.008, 10), brass()),
		block([0.035, 0.004, 0.035], iron(), [0, 0.04, 0.008], 0.001)
	]);

/** A green-shaded desk lamp (the moth's lamp): brass foot and stem, a glowing glass shade. */
export const deskLamp = (): Object3D =>
	group([
		mesh(
			lathe(
				'm-lampfoot',
				[
					[0, 0],
					[0.04, 0],
					[0.04, 0.01],
					[0.015, 0.02],
					[0, 0.02]
				],
				12
			),
			brass()
		),
		mesh(rod(0.005, 0.12, 6), brass(), [0, 0.02, 0]),
		mesh(rbox(0.12, 0.035, 0.06, 0.017), glow('#1f6a3c', '#8ae0a8', 0.9, 0), [0, 0.14, 0.01]),
		anchor(
			'glow',
			{
				label: 'Gas lamps',
				radius: 0.25,
				color: '#ffe0a0',
				mode: 'breathe',
				strength: 0.2,
				day: 0.15
			},
			[0, -0.39, 0.04]
		),
		anchor('moth', { label: 'Moth', radius: 0.07 }, [0, 0.15, 0.02])
	]);

/** A stuffed owl on a branch perch. */
export const owl = (): Object3D => {
	const f = fabric('#8a6a44');
	return group([
		raw(limb([-0.06, 0.02, 0], [0.06, 0.03, 0], 0.008, 0.007, 6), wood('#5a3a20')),
		mesh(ball(0.045, 12), f, [0, 0.08, 0]),
		mesh(ball(0.035, 10), f, [0, 0.14, 0.005]),
		...[-1, 1].flatMap((s) => [
			mesh(ball(0.013, 8), painted('#f0b020', undefined, 0.2), [s * 0.015, 0.145, 0.033]),
			mesh(ball(0.006, 6), painted('#100c08', undefined, 0.2), [s * 0.015, 0.145, 0.044]),
			block([0.012, 0.025, 0.008], f, [s * 0.022, 0.165, 0], 0.003)
		]),
		mesh(ball(0.006, 6), painted('#3a2a1a', undefined, 0.4), [0, 0.13, 0.04])
	]);
};

/** A shallow glazed wall case of pinned butterflies (hung on a wall; front toward +z). */
export const butterflyCase = (w: number, h: number, seed: number): Object3D =>
	group([
		mesh(rbox(w + 0.04, h + 0.04, 0.03, 0.006), MUSE.mahogany(), [0, h / 2, 0]),
		mesh(
			rbox(w, h, 0.002, 0.001),
			painted('#ffffff', butterflies(seed), 0.7),
			[0, h / 2, 0.016],
			0,
			false
		),
		mesh(rbox(w, h, 0.003, 0.001), caseGlass(), [0, h / 2, 0.026], 0, false)
	]);

/** A framed painting (a print `map`) in a plain gilt frame, hung on a wall; front toward +z. */
export const framed = (w: number, h: number, map: import('three').Texture): Object3D =>
	group([
		mesh(rbox(w + 0.05, h + 0.05, 0.025, 0.008), gilt(), [0, h / 2, 0]),
		mesh(rbox(w, h, 0.003, 0.001), painted('#ffffff', map, 0.8), [0, h / 2, 0.013], 0, false)
	]);

/** A fossil slab hung on the wall: a plesiosaur's bones on a stone panel (front toward +z). */
export const fossilSlab = (w: number, h: number): Object3D => {
	const tex = paint(256, 128, (g, W, H) => {
		const r = rng(31);
		g.fillStyle = '#a89878';
		g.fillRect(0, 0, W, H);
		for (let i = 0; i < 300; i++) {
			g.fillStyle = `rgba(60,50,30,${r() * 0.08})`;
			g.fillRect(r() * W, r() * H, 4, 4);
		}
		g.strokeStyle = '#efe2c0';
		g.fillStyle = '#efe2c0';
		g.lineWidth = 5;
		g.beginPath();
		g.moveTo(20, 50);
		g.bezierCurveTo(60, 30, 100, 70, 160, 64);
		g.bezierCurveTo(200, 60, 220, 90, 240, 96);
		g.stroke();
		for (let i = 0; i < 14; i++) {
			const x = 100 + i * 5;
			g.lineWidth = 2;
			g.beginPath();
			g.moveTo(x, 66);
			g.lineTo(x + 4, 96);
			g.stroke();
		}
		g.beginPath();
		g.ellipse(18, 50, 12, 7, -0.3, 0, TAU);
		g.fill();
		for (const [x, y, a] of [
			[110, 70, 0.8],
			[110, 60, -0.8],
			[170, 66, 0.9],
			[170, 60, -0.9]
		] as [number, number, number][]) {
			g.save();
			g.translate(x, y);
			g.rotate(a);
			g.beginPath();
			g.ellipse(18, 0, 20, 5, 0, 0, TAU);
			g.fill();
			g.restore();
		}
	});
	return group([
		mesh(rbox(w + 0.04, h + 0.04, 0.03, 0.006), MUSE.ebony(), [0, h / 2, 0]),
		mesh(rbox(w, h, 0.004, 0.002), painted('#ffffff', tex, 0.85), [0, h / 2, 0.016], 0, false)
	]);
};

/**
 * A tall arched museum window for a wall hole `w` × `h` (its own glazing painted on: an arched
 * light in stone, glazing bars), glowing with the day; front (+z) the room.
 */
export const archWindow = (w: number, h: number, trim: Material): Object3D => {
	const tex = paint(128, Math.round(128 * (h / w)), (g, W, H) => {
		g.fillStyle = '#d9d2c2';
		g.fillRect(0, 0, W, H);
		const r = W / 2 - 8;
		g.fillStyle = '#eef4fa';
		g.beginPath();
		g.moveTo(8, H - 6);
		g.lineTo(8, r + 8);
		g.arc(W / 2, r + 8, r, Math.PI, 0);
		g.lineTo(W - 8, H - 6);
		g.closePath();
		g.fill();
		g.fillStyle = '#3a3430';
		g.fillRect(W / 2 - 2, 8, 4, H);
		for (let y = r + 8; y < H; y += (H - r) / 3) g.fillRect(8, y, W - 16, 4);
		g.strokeStyle = '#3a3430';
		g.lineWidth = 4;
		g.beginPath();
		g.arc(W / 2, r + 8, r * 0.55, Math.PI, 0);
		g.stroke();
	});
	const glass = new MeshPhysicalMaterial({
		map: tex,
		emissive: '#ffffff',
		emissiveMap: tex,
		emissiveIntensity: 0.55,
		roughness: 0.6
	});
	return group([
		mesh(rbox(w, h, 0.01, 0.002), glass, [0, h / 2, -0.02], 0, false),
		block([0.04, h + 0.04, 0.02], trim, [-w / 2 - 0.02, -0.02, 0.06], 0.005),
		block([0.04, h + 0.04, 0.02], trim, [w / 2 + 0.02, -0.02, 0.06], 0.005),
		block([w + 0.12, 0.06, 0.03], trim, [0, h, 0.06], 0.006),
		block([0.06, 0.08, 0.035], trim, [0, h - 0.02, 0.07], 0.006),
		block([w + 0.12, 0.03, 0.12], trim, [0, -0.03, 0.04], 0.006)
	]);
};

/** A free-standing easel with the museum's floor plan, for outside the house. */
export const planEasel = (map: import('three').Texture): Object3D => {
	const m = MUSE.ebony();
	return group([
		...[-1, 1].map((s) => raw(limb([s * 0.2, 0, 0.1], [s * 0.05, 0.75, 0], 0.012, 0.01, 6), m)),
		raw(limb([0, 0, -0.18], [0, 0.72, 0], 0.01, 0.01, 6), m),
		block([0.5, 0.02, 0.06], m, [0, 0.3, 0.05], 0.005),
		group(
			[
				mesh(rbox(0.48, 0.36, 0.015, 0.004), MUSE.ebony(), [0, 0, 0]),
				mesh(rbox(0.44, 0.32, 0.002, 0.001), painted('#ffffff', map, 0.8), [0, 0, 0.009], 0, false)
			],
			[0, 0.5, 0.06]
		)
	]);
};

/** The watchman's bull's-eye lantern standing on a surface (the lantern beam's home). */
export const bullseye = (): Object3D =>
	group([
		mesh(
			lathe(
				'm-bulls',
				[
					[0, 0],
					[0.03, 0],
					[0.032, 0.06],
					[0.026, 0.08],
					[0.01, 0.1],
					[0, 0.1]
				],
				12
			),
			iron()
		),
		mesh(new CircleGeometry(0.02, 16), glow('#fff0c0', '#ffc860', 2.2), [0, 0.04, 0.031], 0, false),
		raw(new TorusGeometry(0.02, 0.004, 5, 12), brass(), [0, 0.04, 0.03]),
		raw(new TorusGeometry(0.025, 0.003, 4, 12, Math.PI), iron(), [0, 0.1, 0]),
		anchor('lantern', { label: "Watchman's lantern" }, [0, 0.04, 0.035])
	]);

/** A skylight shaft's anchor (no mesh): the beam falls from above along `dir` onto this point. */
export const shaft = (w: number, d: number, seed: number): Object3D =>
	anchor('shaft', { label: 'Skylight dust', w, d, seed }, [0, 0, 0]);
