/**
 * SPIKE-002 round 4 (throwaway): the six suspects as the crew of a Victorian aether-ship, on the
 * same turned figure prototype as the Victorian set (`figures.ts`: base, turned body, big painted
 * head, two arms, one prop), same names and signature colours, with brass goggles, rivets and
 * aether-age gadgets added to their period dress.
 *
 * Outlines keep the Victorian set's roles, from the front and from straight above:
 * - Ashby, the commodore: stocky; a bicorne worn athwart (a crescent across his shoulders from
 *   above) with brass goggles on its front, fringed brass epaulettes, a long ray pistol at his hip.
 * - Wren, the astronomer: slender gown; a wide-brimmed hat (the widest disc on the board) with
 *   goggles on its band, a brass telescope raised by her face.
 * - Pell, the steward: tall and thin, bare-headed, a monocle on a chain, a silver tray with a
 *   cloche held out in front.
 * - Hartley, the engineer's mate: small; goggles pushed up on her head, a leather apron, a big
 *   spanner raised high to the side.
 * - Finch, the ship's surgeon: a top hat with a brass lamp on its front (the tallest point), a
 *   bag at his side, a brass syringe held up.
 * - Bramble, the cook: the roundest; a puffed toque with goggles, a copper stockpot held across
 *   her front with a ladle standing in it.
 */
import { CircleGeometry, CylinderGeometry, type Group, SphereGeometry, TorusGeometry } from 'three';
import { lathe, limb, type Profile, sphere, type V3 } from './dolls.ts';
import {
	arm,
	band,
	BASE_H,
	BLACK,
	box,
	BRASS,
	cap,
	dot,
	figure,
	front,
	gloss,
	head,
	leg,
	matte,
	metal,
	panel,
	type Part,
	piece,
	SHOE,
	SILVER,
	SKIN,
	turned,
	WHITE
} from './figures.ts';

const TAU = Math.PI * 2;
const COPPER = '#c8734a';
const LENS = '#f0a040';
const AETHER = '#6ae8ff';

/** A pair of brass goggles at height y, front z, looking `tilt` radians up from straight ahead. */
const goggles = (y: number, z: number, tilt: number, gap = 0.028, lens = LENS, r = 0.017): Part[] =>
	[-1, 1].flatMap((s) => {
		const a: V3 = [s * gap, y, z];
		const b: V3 = [s * gap, y + Math.sin(tilt) * 0.018, z + Math.cos(tilt) * 0.018];
		return [piece(limb(a, b, r, r * 0.95, 14), metal(BRASS)), dot(b, r * 0.78, gloss(lens))];
	});

/** Thicker collars along a rod from a to b at fractions `ts`: coil bands on a barrel or tube. */
const collars = (a: V3, b: V3, ts: number[], r: number, color: string, len = 0.012): Part[] =>
	ts.map((t) => {
		const p = (k: number): V3 => [
			a[0] + (b[0] - a[0]) * k,
			a[1] + (b[1] - a[1]) * k,
			a[2] + (b[2] - a[2]) * k
		];
		const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
		return piece(limb(p(t - len / d / 2), p(t + len / d / 2), r, r, 12), metal(color));
	});

/** Commodore Ashby: stocky, red coat with gold, fringed brass epaulettes, a goggled bicorne athwart, a long brass ray pistol at his hip. */
const ashby = (): Group => {
	const RED = '#c4352a';
	const NAVY = '#1d2440';
	const D = 0.85;
	const coat: Profile = [
		[0, 0.17],
		[0.088, 0.17],
		[0.094, 0.2],
		[0.09, 0.25],
		[0.098, 0.31],
		[0.094, 0.36],
		[0.076, 0.395],
		[0.038, 0.412],
		[0, 0.412]
	];
	const HY = 0.48;
	const HR = 0.075;
	const hilt: V3 = [0.12, 0.215, 0.035];
	const muzzle: V3 = [0.2, 0.05, -0.16];
	return figure(
		RED,
		[
			...[-1, 1].flatMap((s) => leg(s * 0.038, 0.2, 0.032, gloss(NAVY))),
			turned(coat, gloss(RED), D),
			band(coat, 0.178, 0.008, gloss(BRASS), D),
			band(coat, 0.245, 0.009, gloss(BLACK), D),
			piece(box(0.026, 0.022, 0.008, 0.003), metal(BRASS), { at: front(coat, D, 0.245, 0, 0.01) }),
			...[0.28, 0.31, 0.34, 0.37].flatMap((y) => [
				dot(front(coat, D, y, 0, 0.004), 0.007, metal(BRASS)),
				piece(box(0.07, 0.007, 0.006, 0.003), gloss(BRASS), { at: front(coat, D, y, 0, 0.001) })
			]),
			piece(limb([0, 0.39, 0], [0, 0.43, 0.002], 0.04, 0.036, 16), gloss(NAVY)),
			// fringed brass epaulettes
			...[-1, 1].flatMap((s) => [
				piece(sphere(0.036, 14, 8), metal(BRASS), {
					at: [s * 0.09, 0.394, 0],
					scale: [1.25, 0.38, 1]
				}),
				...[-0.02, 0, 0.02].map((z) =>
					piece(limb([s * 0.128, 0.39, z], [s * 0.132, 0.355, z], 0.005, 0.004, 6), metal(BRASS))
				)
			]),
			...arm(
				[-0.1, 0.37, 0],
				[-0.112, 0.29, 0.012],
				[-0.104, 0.22, 0.03],
				0.027,
				gloss(RED),
				gloss(WHITE)
			),
			// right hand on the ray pistol's basket grip; the long barrel runs back and down past the hip
			...arm(
				[0.1, 0.37, 0],
				[0.122, 0.29, 0.0],
				[0.11, 0.235, 0.04],
				0.027,
				gloss(RED),
				gloss(WHITE)
			),
			piece(limb([0.115, 0.225, 0.05], [0.118, 0.26, 0.06], 0.007, 0.007, 8), metal(BRASS)),
			piece(new TorusGeometry(0.02, 0.003, 5, 12, Math.PI), metal(BRASS), {
				at: [0.12, 0.235, 0.045],
				rot: [0, Math.PI / 2, 0]
			}),
			piece(limb(hilt, muzzle, 0.011, 0.008, 10), metal(BRASS)),
			...collars(hilt, muzzle, [0.18, 0.3, 0.42], 0.016, COPPER),
			piece(limb(muzzle, [0.215, 0.025, -0.19], 0.012, 0.006, 10), metal(COPPER)),
			dot([0.217, 0.022, -0.193], 0.01, gloss(AETHER)),
			...head(HY, HR, SKIN),
			cap(HY, HR, gloss('#e9e5dc'), 0.55, 0.42, 1.04),
			// white sideburns and walrus moustache
			...[-1, 1].flatMap((s) => [
				piece(sphere(0.02, 10, 8), gloss('#eeebe4'), {
					at: [s * 0.066, HY - 0.012, 0.006],
					scale: [0.5, 1.4, 0.9]
				}),
				piece(sphere(0.022, 10, 8), gloss('#f3f0ea'), {
					at: [s * 0.02, HY - 0.032, HR * 0.9],
					rot: [0, 0, s * -0.45],
					scale: [1.6, 0.6, 0.7]
				})
			]),
			// the bicorne, worn side to side: a crescent from above, the widest thing about him
			piece(new SphereGeometry(0.08, 28, 10, 0, TAU, 0, Math.PI / 2), gloss(BLACK), {
				at: [0, HY + 0.035, -0.004],
				scale: [1.95, 1.25, 0.95]
			}),
			piece(new TorusGeometry(0.08, 0.004, 5, 40, Math.PI), metal(BRASS), {
				at: [0, HY + 0.035, -0.004],
				scale: [1.95, 1.25, 1]
			}),
			// brass flying goggles strapped across the bicorne's front
			...goggles(HY + 0.075, 0.066, 0.15, 0.032, '#7ad8a0', 0.018),
			piece(box(0.03, 0.008, 0.008, 0.003), metal(BRASS), { at: [0, HY + 0.077, 0.074] }),
			piece(sphere(0.026, 10, 8), matte(WHITE), {
				at: [0, HY + 0.15, 0.0],
				scale: [0.55, 1.4, 0.55]
			})
		],
		{
			skin: SKIN,
			cheek: '#d94a3a',
			rosy: 1,
			brow: '#e8e3da',
			slant: 1,
			mouth: 'none',
			lips: '#9a3a32'
		}
	);
};

/** Lady Wren: slender astronomer, a purple bustle gown banded in brass, a wide-brimmed hat with goggles on the band, a brass telescope raised. */
const wren = (): Group => {
	const PURPLE = '#6f3a9a';
	const D = 0.95;
	const skirt: Profile = [
		[0, BASE_H],
		[0.118, BASE_H],
		[0.122, 0.045],
		[0.108, 0.1],
		[0.088, 0.17],
		[0.064, 0.23],
		[0.048, 0.265],
		[0, 0.265]
	];
	const bodice: Profile = [
		[0, 0.258],
		[0.048, 0.258],
		[0.052, 0.3],
		[0.062, 0.35],
		[0.058, 0.378],
		[0.038, 0.396],
		[0, 0.396]
	];
	const HY = 0.455;
	const HR = 0.068;
	const hat = HY + 0.05;
	const eye: V3 = [-0.06, 0.37, 0.09];
	const lens: V3 = [-0.17, 0.56, 0.2];
	return figure(
		PURPLE,
		[
			turned(skirt, gloss(PURPLE), D),
			...[0.05, 0.11, 0.17].map((y) => band(skirt, y, 0.007, metal(BRASS), D, 0.002)),
			piece(sphere(0.07, 16, 10), gloss(PURPLE), { at: [0, 0.2, -0.055], scale: [1, 0.85, 1] }),
			piece(sphere(0.02, 10, 8), gloss(BLACK), { at: [0, 0.255, -0.115], scale: [2, 0.8, 0.8] }),
			turned(bodice, gloss(PURPLE), D),
			...[0.3, 0.32, 0.34, 0.36].map((y) => dot(front(bodice, D, y), 0.0055, metal(BRASS))),
			piece(limb([0, 0.382, 0], [0, 0.42, 0.002], 0.032, 0.028, 16), matte(BLACK)),
			dot([0, 0.398, 0.031], 0.009, metal(BRASS)),
			// left hand raises the telescope from beside her face toward the stars
			...arm(
				[-0.066, 0.368, 0],
				[-0.094, 0.3, 0.05],
				[-0.085, 0.41, 0.11],
				0.021,
				gloss(PURPLE),
				gloss(BLACK)
			),
			piece(limb(eye, lens, 0.011, 0.019, 14), metal(BRASS)),
			...collars(eye, lens, [0.35, 0.65, 0.97], 0.022, BRASS, 0.016),
			piece(limb(eye, [-0.055, 0.36, 0.08], 0.008, 0.008, 10), gloss(BLACK)),
			dot(lens, 0.016, gloss('#1a2a4a')),
			...arm(
				[0.066, 0.368, 0],
				[0.084, 0.29, 0.0],
				[0.078, 0.22, 0.03],
				0.021,
				gloss(PURPLE),
				gloss(BLACK)
			),
			...head(HY, HR, '#f3d3bd'),
			cap(HY, HR, gloss('#3a2416'), 0.3, 0.55, 1.05),
			dot([0, HY + 0.015, -0.065], 0.032, gloss('#3a2416')),
			// the wide-brimmed hat: the widest disc on the board, goggles strapped to its band
			piece(new CylinderGeometry(0.175, 0.171, 0.008, 44), gloss(BLACK), {
				at: [0, hat + 0.004, -0.03],
				rot: [-0.6, 0, 0.08]
			}),
			piece(new SphereGeometry(0.055, 20, 8, 0, TAU, 0, Math.PI / 2), gloss(BLACK), {
				at: [0, hat + 0.006, -0.032],
				rot: [-0.6, 0, 0.08],
				scale: [1, 0.8, 1]
			}),
			piece(new TorusGeometry(0.054, 0.008, 6, 28), gloss(PURPLE), {
				at: [0, hat + 0.01, -0.032],
				rot: [Math.PI / 2 - 0.6, 0, 0.08]
			}),
			...goggles(hat + 0.04, 0.012, 0.75, 0.024, '#8ad0ff', 0.014),
			piece(sphere(0.03, 12, 8), matte('#ece6f2'), {
				at: [0.06, hat + 0.04, -0.06],
				rot: [0.5, 0.7, 0],
				scale: [0.65, 0.5, 2.6]
			})
		],
		{
			skin: '#f3d3bd',
			cheek: '#c85a78',
			rosy: 0.55,
			brow: '#3a2416',
			slant: -0.8,
			mouth: 'small',
			lips: '#9a1f3a',
			lashes: true,
			lids: true
		},
		0.13
	);
};

/** Mr Pell: tall and thin, black tailcoat, blue waistcoat, slicked hair, a monocle on a chain, a silver tray with a cloche held out. */
const pell = (): Group => {
	const COAT = '#18181f';
	const BLUE = '#2b58b0';
	const D = 0.8;
	const coat: Profile = [
		[0, 0.22],
		[0.064, 0.22],
		[0.068, 0.27],
		[0.066, 0.33],
		[0.073, 0.41],
		[0.066, 0.45],
		[0.038, 0.47],
		[0, 0.47]
	];
	const HY = 0.535;
	const HR = 0.066;
	const HS: V3 = [0.95, 1.14, 0.97];
	const tray: V3 = [-0.02, 0.405, 0.13];
	const mono: V3 = [0.022, HY + 0.004, HR * 0.95];
	return figure(
		BLUE,
		[
			...[-1, 1].flatMap((s) => leg(s * 0.03, 0.25, 0.027, gloss(COAT))),
			turned(coat, gloss(COAT), D),
			piece(box(0.11, 0.15, 0.012, 0.005), gloss(COAT), {
				at: [0, 0.2, -0.048],
				rot: [0.14, 0, 0]
			}),
			panel(coat, [0.3, 0.34, 0.38, 0.41], 0.55, gloss(BLUE), D),
			panel(coat, [0.405, 0.43, 0.45, 0.465], 0.32, gloss(WHITE), D, 0.004),
			...[0.32, 0.35, 0.38].map((y) => dot(front(coat, D, y, 0, 0.005), 0.005, metal(BRASS))),
			piece(box(0.04, 0.014, 0.01, 0.004), gloss(BLACK), { at: front(coat, D, 0.455, 0, 0.008) }),
			piece(limb([0, 0.46, 0], [0, 0.49, 0.002], 0.03, 0.028, 16), gloss(SKIN)),
			// left hand holds the tray out in front: a silver cloche and a teacup on it
			...arm(
				[-0.076, 0.445, 0],
				[-0.096, 0.37, 0.04],
				[-0.045, 0.39, 0.1],
				0.022,
				gloss(COAT),
				gloss(WHITE)
			),
			piece(new CylinderGeometry(0.078, 0.074, 0.006, 32), metal(SILVER), { at: tray }),
			piece(new TorusGeometry(0.078, 0.004, 5, 32), metal(SILVER), {
				at: [tray[0], tray[1] + 0.004, tray[2]],
				rot: [Math.PI / 2, 0, 0]
			}),
			piece(new SphereGeometry(0.045, 20, 8, 0, TAU, 0, Math.PI / 2), metal(SILVER), {
				at: [tray[0] - 0.012, tray[1] + 0.003, tray[2]],
				scale: [1, 0.85, 1]
			}),
			dot([tray[0] - 0.012, tray[1] + 0.045, tray[2]], 0.009, metal(BRASS)),
			piece(
				lathe(
					[
						[0, 0],
						[0.01, 0],
						[0.016, 0.012],
						[0.017, 0.02],
						[0, 0.016]
					],
					12
				),
				gloss(WHITE),
				{ at: [tray[0] + 0.048, tray[1] + 0.003, tray[2] + 0.01] }
			),
			...arm(
				[0.076, 0.445, 0],
				[0.086, 0.35, 0.0],
				[0.08, 0.265, 0.012],
				0.022,
				gloss(COAT),
				gloss(WHITE)
			),
			...head(HY, HR, SKIN, HS),
			cap(HY, HR, gloss('#2a2a30'), 0.12, 0.42, 1.035, HS),
			...[-1, 1].map((s) =>
				piece(sphere(0.016, 10, 8), gloss('#5a5a60'), {
					at: [s * 0.06, HY - 0.006, -0.002],
					scale: [0.45, 1.6, 0.9]
				})
			),
			// the monocle in his right eye, on a fine brass chain to his lapel
			piece(new TorusGeometry(0.02, 0.003, 5, 18), metal(BRASS), { at: mono }),
			piece(new CircleGeometry(0.019, 16), gloss('#cfe0e8'), {
				at: [mono[0], mono[1], mono[2] + 0.001]
			}),
			piece(limb([0.04, HY - 0.01, 0.055], [0.045, 0.44, 0.05], 0.0015, 0.0015, 4), metal(BRASS))
		],
		{
			skin: SKIN,
			cheek: '#d98a7a',
			rosy: 0.35,
			brow: '#2a2a30',
			slant: 0.25,
			mouth: 'flat',
			lips: '#7a3a34',
			lids: true
		}
	);
};

/** Miss Hartley: small and young, a teal dress under a leather apron, goggles pushed up, an auburn bun, freckles, a big spanner raised. */
const hartley = (): Group => {
	const TEAL = '#1f8f86';
	const APRON = '#7a4a2a';
	const D = 0.92;
	const skirt: Profile = [
		[0, BASE_H],
		[0.1, BASE_H],
		[0.103, 0.045],
		[0.092, 0.12],
		[0.072, 0.2],
		[0.052, 0.245],
		[0, 0.245]
	];
	const bodice: Profile = [
		[0, 0.238],
		[0.05, 0.238],
		[0.055, 0.28],
		[0.058, 0.318],
		[0.042, 0.345],
		[0, 0.345]
	];
	const HY = 0.405;
	const HR = 0.07;
	const hand: V3 = [0.122, 0.45, 0.05];
	const jaw: V3 = [0.19, 0.64, 0.075];
	const pencil = front(skirt, D, 0.15, 0.035, 0.012);
	return figure(
		TEAL,
		[
			turned(skirt, gloss(TEAL), D),
			panel(skirt, [0.045, 0.1, 0.16, 0.22, 0.245], 0.8, gloss(APRON), D),
			...[-1, 1].map((s) =>
				piece(box(0.04, 0.035, 0.008, 0.003), gloss('#5a3418'), {
					at: front(skirt, D, 0.14, s * 0.035, 0.008)
				})
			),
			piece(
				limb(pencil, [pencil[0] + 0.006, pencil[1] + 0.045, pencil[2]], 0.004, 0.003, 6),
				metal(BRASS)
			),
			band(skirt, 0.24, 0.007, gloss(WHITE), D, 0.003),
			turned(bodice, gloss(TEAL), D),
			panel(bodice, [0.245, 0.28, 0.31], 0.6, gloss(APRON), D),
			...[-1, 1].map((s) => dot(front(bodice, D, 0.3, s * 0.03, 0.006), 0.006, metal(BRASS))),
			piece(limb([0, 0.335, 0], [0, 0.36, 0.002], 0.036, 0.03, 16), gloss(WHITE)),
			...[-1, 1].map((s) =>
				piece(sphere(0.022, 10, 8), gloss(SHOE), {
					at: [s * 0.032, BASE_H + 0.006, 0.09],
					scale: [1, 0.5, 1.4]
				})
			),
			...arm(
				[-0.068, 0.322, 0],
				[-0.08, 0.262, 0.012],
				[-0.074, 0.205, 0.034],
				0.021,
				gloss(TEAL),
				gloss(SKIN)
			),
			// right arm raised with the spanner, its open jaw high above her head to the side
			...arm([0.068, 0.322, 0], [0.112, 0.37, 0.03], hand, 0.021, gloss(TEAL), gloss(SKIN)),
			piece(limb([0.11, 0.41, 0.046], jaw, 0.01, 0.01, 8), metal(SILVER)),
			piece(new TorusGeometry(0.028, 0.011, 6, 14, Math.PI * 1.35), metal(SILVER), {
				at: [jaw[0] + 0.012, jaw[1] + 0.02, jaw[2]],
				rot: [0, 0, -0.9]
			}),
			piece(new TorusGeometry(0.016, 0.007, 6, 14), metal(SILVER), {
				at: [0.105, 0.395, 0.044],
				rot: [0, 0, 0.6]
			}),
			...head(HY, HR, SKIN),
			cap(HY, HR, gloss('#9a3f1c'), 0.35, 0.55, 1.06),
			dot([0, HY + 0.005, -0.068], 0.033, gloss('#9a3f1c')),
			// goggles pushed up on her head on a leather strap
			piece(new TorusGeometry(0.072, 0.007, 5, 26), gloss('#3a2414'), {
				at: [0, HY + 0.03, -0.004],
				rot: [Math.PI / 2 - 0.5, 0, 0]
			}),
			...goggles(HY + 0.058, 0.052, 0.95, 0.03, LENS, 0.019)
		],
		{
			skin: SKIN,
			cheek: '#e0705a',
			rosy: 0.8,
			brow: '#8a3a1a',
			slant: -0.3,
			mouth: 'smile',
			lips: '#b83a3a',
			lashes: true,
			freckles: true
		},
		0.11
	);
};

/** Dr Finch: mustard frock coat, a watch chain, grey mutton chops, spectacles, a top hat with a brass surgeon's lamp, a bag and a brass syringe. */
const finch = (): Group => {
	const MUSTARD = '#c48a1c';
	const D = 0.86;
	const coat: Profile = [
		[0, 0.11],
		[0.094, 0.11],
		[0.09, 0.16],
		[0.08, 0.22],
		[0.082, 0.3],
		[0.088, 0.38],
		[0.07, 0.43],
		[0.038, 0.448],
		[0, 0.448]
	];
	const HY = 0.51;
	const HR = 0.07;
	const hat = HY + 0.064;
	const lamp: V3 = [0, hat + 0.06, 0.058];
	const syr: V3 = [0.05, 0.335, 0.082];
	return figure(
		MUSTARD,
		[
			...[-1, 1].flatMap((s) => leg(s * 0.032, 0.14, 0.028, gloss('#4a4650'))),
			turned(coat, gloss(MUSTARD), D),
			band(coat, 0.118, 0.006, gloss('#7a5210'), D),
			panel(coat, [0.25, 0.3, 0.36, 0.41], 0.42, gloss('#3a2a22'), D),
			panel(coat, [0.405, 0.43, 0.445], 0.3, gloss(WHITE), D, 0.004),
			piece(box(0.03, 0.018, 0.01, 0.004), gloss(BLACK), { at: front(coat, D, 0.432, 0, 0.008) }),
			...[0.28, 0.31, 0.34].map((y) => dot(front(coat, D, y, 0, 0.005), 0.0045, metal(BRASS))),
			piece(new TorusGeometry(0.028, 0.0022, 4, 16, Math.PI), metal(BRASS), {
				at: front(coat, D, 0.3, 0.012, 0.006),
				rot: [0, 0, Math.PI]
			}),
			piece(limb([0, 0.44, 0], [0, 0.47, 0.002], 0.032, 0.03, 16), gloss(SKIN)),
			// left hand carries the bag at his side
			...arm(
				[-0.092, 0.415, 0],
				[-0.114, 0.335, 0.0],
				[-0.128, 0.258, 0.02],
				0.025,
				gloss(MUSTARD),
				gloss(SKIN)
			),
			piece(box(0.06, 0.075, 0.135, 0.012), gloss('#24160f'), { at: [-0.135, 0.198, 0.02] }),
			piece(new TorusGeometry(0.02, 0.004, 5, 14, Math.PI), gloss('#24160f'), {
				at: [-0.135, 0.236, 0.02],
				rot: [0, Math.PI / 2, 0]
			}),
			piece(box(0.064, 0.008, 0.02, 0.003), metal(BRASS), { at: [-0.135, 0.228, 0.02] }),
			// right hand holds a brass syringe up, needle to the sky
			...arm(
				[0.092, 0.415, 0],
				[0.11, 0.335, 0.03],
				[0.05, 0.33, 0.078],
				0.025,
				gloss(MUSTARD),
				gloss(SKIN)
			),
			piece(limb(syr, [0.052, 0.41, 0.09], 0.009, 0.009, 10), gloss('#bfe8d0')),
			...collars(syr, [0.052, 0.41, 0.09], [0.05, 0.95], 0.011, BRASS, 0.01),
			piece(limb([0.052, 0.41, 0.09], [0.053, 0.45, 0.092], 0.0018, 0.0012, 4), metal(SILVER)),
			piece(limb([0.05, 0.31, 0.08], syr, 0.003, 0.003, 4), metal(BRASS)),
			...head(HY, HR, SKIN),
			cap(HY, HR, gloss('#a8a29a'), 0.5, 0.45, 1.04),
			...[-1, 1].map((s) =>
				piece(sphere(0.022, 10, 8), gloss('#a8a29a'), {
					at: [s * 0.06, HY - 0.022, 0.012],
					scale: [0.55, 1.3, 1]
				})
			),
			// spectacles
			...[-1, 1].map((s) =>
				piece(new TorusGeometry(0.019, 0.0028, 5, 18), metal(BRASS), {
					at: [s * 0.022, HY + 0.002, HR * 0.95]
				})
			),
			piece(box(0.008, 0.003, 0.003, 0.001), metal(BRASS), { at: [0, HY + 0.008, HR * 0.99] }),
			// the top hat: the tallest point on the board, a brass band and the surgeon's lamp on its front
			piece(new CylinderGeometry(0.092, 0.092, 0.007, 36), gloss(BLACK), {
				at: [0, hat, 0],
				rot: [-0.08, 0, 0]
			}),
			piece(
				lathe(
					[
						[0, 0],
						[0.056, 0],
						[0.054, 0.06],
						[0.06, 0.125],
						[0.058, 0.13],
						[0, 0.13]
					],
					32
				),
				gloss(BLACK),
				{ at: [0, hat, 0], rot: [-0.08, 0, 0] }
			),
			piece(new CylinderGeometry(0.0565, 0.057, 0.02, 32, 1, true), metal(BRASS), {
				at: [0, hat + 0.014, 0.001],
				rot: [-0.08, 0, 0]
			}),
			piece(limb([0, lamp[1], 0.04], lamp, 0.024, 0.026, 14), metal(BRASS)),
			piece(new TorusGeometry(0.028, 0.005, 5, 18), metal(BRASS), { at: lamp }),
			dot([lamp[0], lamp[1], lamp[2] - 0.002], 0.02, gloss('#ffe8a0')),
			piece(
				limb([0, lamp[1] + 0.02, 0.045], [0, lamp[1] + 0.04, 0.045], 0.006, 0.004, 6),
				metal(BRASS)
			)
		],
		{
			skin: SKIN,
			cheek: '#d9705a',
			rosy: 0.6,
			brow: '#8a847c',
			slant: -0.5,
			mouth: 'smile',
			lips: '#8a3a32'
		}
	);
};

/** Mrs Bramble: short and round, green dress, big apron, rolled sleeves, a puffed toque with goggles, a copper stockpot held across her front. */
const bramble = (): Group => {
	const GREEN = '#367c3c';
	const D = 0.95;
	const skirt: Profile = [
		[0, BASE_H],
		[0.115, BASE_H],
		[0.126, 0.06],
		[0.136, 0.12],
		[0.128, 0.2],
		[0.11, 0.26],
		[0.09, 0.292],
		[0, 0.292]
	];
	const bodice: Profile = [
		[0, 0.286],
		[0.092, 0.286],
		[0.09, 0.31],
		[0.08, 0.342],
		[0.052, 0.366],
		[0, 0.366]
	];
	const HY = 0.428;
	const HR = 0.076;
	const HS: V3 = [1.06, 1, 0.98];
	const pin = 0.27;
	const pot: V3 = [0, pin - 0.045, 0.175];
	return figure(
		GREEN,
		[
			turned(skirt, gloss(GREEN), D),
			panel(skirt, [0.05, 0.12, 0.2, 0.26, 0.29], 0.95, gloss(WHITE), D),
			band(skirt, 0.287, 0.008, metal(BRASS), D, 0.002),
			turned(bodice, gloss(GREEN), D),
			panel(bodice, [0.29, 0.315, 0.34], 0.55, gloss(WHITE), D),
			// rolled sleeves, bare forearms, both hands on the pot's handles
			...[-1, 1].flatMap((s) => [
				...arm(
					[s * 0.1, 0.345, 0],
					[s * 0.125, 0.28, 0.05],
					[s * 0.09, pin, 0.165],
					0.03,
					gloss(GREEN),
					gloss(SKIN),
					gloss(SKIN)
				),
				piece(new TorusGeometry(0.03, 0.009, 6, 16), gloss(WHITE), {
					at: [s * 0.113, 0.31, 0.025],
					rot: [Math.PI / 2 - 0.4, s * 0.3, 0]
				}),
				piece(
					limb([s * 0.062, pin - 0.005, pot[2]], [s * 0.092, pin - 0.005, pot[2]], 0.007, 0.007, 8),
					metal(BRASS)
				)
			]),
			// the copper stockpot, a brass rim, a ladle standing in it
			piece(
				lathe(
					[
						[0, 0],
						[0.055, 0],
						[0.062, 0.01],
						[0.064, 0.055],
						[0.067, 0.06],
						[0.058, 0.062],
						[0, 0.05]
					],
					28
				),
				metal(COPPER),
				{ at: pot }
			),
			piece(new TorusGeometry(0.065, 0.004, 5, 28), metal(BRASS), {
				at: [pot[0], pot[1] + 0.06, pot[2]],
				rot: [Math.PI / 2, 0, 0]
			}),
			piece(
				limb([0.015, pot[1] + 0.04, pot[2]], [0.06, pot[1] + 0.16, pot[2] - 0.03], 0.006, 0.006, 8),
				metal(SILVER)
			),
			dot([0.062, pot[1] + 0.165, pot[2] - 0.031], 0.01, gloss('#c8382a')),
			...head(HY, HR, SKIN, HS),
			cap(HY, HR, gloss('#6a5040'), 0.3, 0.5, 1.04, HS),
			// the toque: puffed well over the head, a brass-goggled band
			cap(HY, HR, matte(WHITE), 0.2, 0.5, 1.32, HS, 0.02),
			piece(new TorusGeometry(0.088, 0.011, 8, 32), gloss('#3a2414'), {
				at: [0, HY + 0.03, -0.004],
				rot: [Math.PI / 2 - 0.2, 0, 0]
			}),
			...goggles(HY + 0.045, 0.078, 0.2, 0.03, LENS, 0.017)
		],
		{
			skin: SKIN,
			cheek: '#e0503f',
			rosy: 1,
			brow: '#6a5040',
			slant: -0.4,
			mouth: 'grin',
			lips: '#b83a32'
		},
		0.145
	);
};

/** The crew, per suspect id: same figure prototype, aether-ship dressing. */
export const crew: Record<string, () => Group> = { ashby, wren, pell, hartley, finch, bramble };
