/**
 * SPIKE-002 round 5 (throwaway): the six suspects dressed as 1980s corporate staff, on the same
 * turned figure prototype as the Victorian set (figures.ts: base, turned body, big head, two arms,
 * one prop). Ids and signature colours stay; only the dressing changes. Every name and role is
 * invented.
 *
 * Silhouette rule (as in figures.ts), each told apart from the front and from straight above:
 * - Ashby, systems operator (red tie, short-sleeved white shirt, pocket protector): big red ear
 *   defenders against the machine-room din, a band and two cups wider than his shoulders (the
 *   crescent from above); a tape reel held at his chest.
 * - Wren, the division head (purple power suit, shoulder pads): a wide-brimmed purple hat, the
 *   widest disc on the board; slender, a dark bob.
 * - Pell, the auditor (navy three-piece with wide lapels, big square glasses): bare-headed and tall,
 *   a clipboard of figures held well out in front (a flat slab ahead of him from above).
 * - Hartley, data entry clerk (teal blouse, a perm, big round glasses): small, a fan-fold print-out
 *   raised high in her right hand, its sheets cascading down beside her.
 * - Finch, the tape librarian (mustard cardigan, brown tie, green visor): a tall stack of tape cans
 *   carried at his left side, the tallest point on the board and a round tower beside him from above.
 * - Bramble, the supervisor (green cardigan, cat-eye glasses on a chain): the roundest, a big round
 *   perm, a beige keyboard held across her front.
 */
import { CylinderGeometry, type Group, SphereGeometry, TorusGeometry } from 'three';
import { limb, type Profile, sphere, type V3 } from './dolls.ts';
import {
	arm,
	band,
	BASE_H,
	BLACK,
	box,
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
	piece,
	SILVER,
	SKIN,
	turned,
	WHITE
} from './figures.ts';

const TAU = Math.PI * 2;
const BEIGE = '#d9cdb0';

/** A pair of big glasses on the face: two rings and a bridge, in `color`; `square` makes them boxy. */
const glasses = (hy: number, hr: number, color: string, square = false, r = 0.022) => [
	...[-1, 1].map((s) =>
		piece(new TorusGeometry(r, 0.003, 4, square ? 4 : 18), metal(color), {
			at: [s * (r + 0.004), hy + 0.004, hr * 0.98],
			rot: [0, 0, square ? Math.PI / 4 : 0],
			scale: square ? [1.2, 0.9, 1] : [1, 1, 1]
		})
	),
	piece(box(0.012, 0.003, 0.003, 0.001), metal(color), { at: [0, hy + 0.01, hr * 1.0] })
];

/** Ashby, systems operator: stocky, white short-sleeved shirt, red tie, grey slacks, ear defenders, a tape reel. */
const ashby = (): Group => {
	const RED = '#c4352a';
	const D = 0.88;
	const shirt: Profile = [
		[0, 0.19],
		[0.09, 0.19],
		[0.094, 0.24],
		[0.096, 0.3],
		[0.098, 0.35],
		[0.08, 0.395],
		[0.04, 0.412],
		[0, 0.412]
	];
	const HY = 0.48;
	const HR = 0.075;
	const reel: V3 = [0.0, 0.31, 0.12];
	return figure(
		RED,
		[
			...[-1, 1].flatMap((s) => leg(s * 0.04, 0.21, 0.033, gloss('#5a5a60'))),
			turned(shirt, gloss(WHITE), D),
			band(shirt, 0.2, 0.01, gloss('#2a2420'), D),
			piece(box(0.02, 0.15, 0.008, 0.003), gloss(RED), { at: front(shirt, D, 0.32, 0, 0.006) }),
			piece(box(0.026, 0.018, 0.01, 0.004), gloss(RED), { at: front(shirt, D, 0.395, 0, 0.006) }),
			// pocket protector with three pens
			piece(box(0.03, 0.035, 0.006, 0.002), gloss('#e8e4d8'), {
				at: front(shirt, D, 0.355, 0.045, 0.006)
			}),
			...[-1, 0, 1].map((i) =>
				piece(box(0.005, 0.02, 0.005, 0.002), gloss(['#2a4ea0', RED, BLACK][i + 1]), {
					at: [0.045 + i * 0.008, 0.385, front(shirt, D, 0.36, 0.045)[2] + 0.006]
				})
			),
			piece(limb([0, 0.39, 0], [0, 0.43, 0.002], 0.038, 0.034, 16), gloss(SKIN)),
			// short sleeves, bare forearms; both hands hold the reel at his chest
			...[-1, 1].flatMap((s) =>
				arm(
					[s * 0.104, 0.37, 0],
					[s * 0.12, 0.29, 0.04],
					[s * 0.055, reel[1], reel[2] - 0.01],
					0.028,
					gloss(WHITE),
					gloss(SKIN),
					gloss(SKIN)
				)
			),
			piece(new CylinderGeometry(0.075, 0.075, 0.012, 28), gloss('#9aa0a8'), {
				at: reel,
				rot: [Math.PI / 2, 0, 0]
			}),
			piece(new CylinderGeometry(0.06, 0.06, 0.014, 24), gloss('#3a2416'), {
				at: reel,
				rot: [Math.PI / 2, 0, 0]
			}),
			piece(new CylinderGeometry(0.02, 0.02, 0.018, 12), metal(SILVER), {
				at: reel,
				rot: [Math.PI / 2, 0, 0]
			}),
			...head(HY, HR, SKIN),
			cap(HY, HR, gloss('#3a2a1c'), 0.45, 0.4, 1.04),
			...glasses(HY, HR, '#2a2420', true, 0.024),
			// the ear defenders: a band over the crown and two big red cups, wider than his shoulders
			piece(new TorusGeometry(0.15, 0.012, 6, 28, Math.PI), gloss(BLACK), {
				at: [0, HY - 0.005, 0],
				scale: [1, 0.6, 1]
			}),
			...[-1, 1].flatMap((s) => [
				piece(new CylinderGeometry(0.06, 0.06, 0.055, 22), gloss(RED), {
					at: [s * 0.15, HY - 0.012, 0],
					rot: [0, 0, Math.PI / 2],
					scale: [1, 1, 1.2]
				}),
				piece(new TorusGeometry(0.044, 0.013, 6, 18), matte('#2a2a2e'), {
					at: [s * 0.122, HY - 0.012, 0],
					rot: [0, Math.PI / 2, 0],
					scale: [1, 1.2, 1]
				})
			])
		],
		{
			skin: SKIN,
			cheek: '#d94a3a',
			rosy: 0.6,
			brow: '#3a2a1c',
			slant: 0.4,
			mouth: 'flat',
			lips: '#9a3a32'
		}
	);
};

/** Wren, the division head: slender, a purple power suit with shoulder pads, a dark bob, a wide-brimmed hat. */
const wren = (): Group => {
	const PURPLE = '#6f3a9a';
	const PLUM = '#2a1830';
	const D = 0.95;
	const skirt: Profile = [
		[0, 0.1],
		[0.07, 0.1],
		[0.072, 0.16],
		[0.07, 0.2],
		[0, 0.2]
	];
	const jacket: Profile = [
		[0, 0.19],
		[0.074, 0.19],
		[0.066, 0.24],
		[0.06, 0.28],
		[0.068, 0.34],
		[0.084, 0.375],
		[0.07, 0.395],
		[0, 0.395]
	];
	const HY = 0.455;
	const HR = 0.068;
	const hat = HY + 0.05;
	return figure(
		PURPLE,
		[
			...[-1, 1].flatMap((s) => leg(s * 0.024, 0.12, 0.02, gloss('#d9b8a0'))),
			turned(skirt, gloss(PLUM), D),
			turned(jacket, gloss(PURPLE), D),
			band(jacket, 0.21, 0.009, gloss(PLUM), D, 0.002),
			panel(jacket, [0.33, 0.36, 0.39], 0.3, gloss('#f3e7d4'), D),
			...[0.24, 0.29].map((y) => dot(front(jacket, D, y, 0.02, 0.004), 0.006, metal('#d4a64a'))),
			// the shoulder pads
			...[-1, 1].map((s) =>
				piece(sphere(0.036, 12, 8), gloss(PURPLE), {
					at: [s * 0.072, 0.378, 0],
					scale: [1.3, 0.55, 1]
				})
			),
			piece(limb([0, 0.385, 0], [0, 0.42, 0.002], 0.03, 0.027, 16), gloss('#f3d3bd')),
			...[-1, 1].flatMap((s) =>
				arm(
					[s * 0.086, 0.365, 0],
					[s * 0.098, 0.29, 0.0],
					[s * 0.09, 0.22, 0.03],
					0.021,
					gloss(PURPLE),
					gloss('#f3d3bd')
				)
			),
			...head(HY, HR, '#f3d3bd'),
			cap(HY, HR, gloss('#1e1418'), 0.1, 0.62, 1.08, [1.04, 1.04, 1]),
			piece(
				new CylinderGeometry(
					HR * 1.02,
					HR * 1.12,
					0.07,
					24,
					1,
					true,
					Math.PI * 0.25,
					Math.PI * 1.5
				),
				gloss('#1e1418'),
				{ at: [0, HY - 0.02, -0.002] }
			),
			// the hat: a wide brim, a low crown, a plum band
			piece(new CylinderGeometry(0.185, 0.18, 0.008, 44), gloss(PURPLE), {
				at: [0, hat + 0.004, -0.02],
				rot: [-0.25, 0, 0.06]
			}),
			piece(new SphereGeometry(0.06, 20, 8, 0, TAU, 0, Math.PI / 2), gloss(PURPLE), {
				at: [0, hat + 0.006, -0.022],
				rot: [-0.25, 0, 0.06],
				scale: [1, 0.75, 1]
			}),
			piece(new TorusGeometry(0.06, 0.008, 6, 28), gloss(PLUM), {
				at: [0, hat + 0.012, -0.022],
				rot: [Math.PI / 2 - 0.25, 0, 0.06]
			}),
			...[-1, 1].map((s) => dot([s * 0.07, HY - 0.03, 0.01], 0.008, metal('#d4a64a')))
		],
		{
			skin: '#f3d3bd',
			cheek: '#c85a78',
			rosy: 0.5,
			brow: '#1e1418',
			slant: -0.8,
			mouth: 'small',
			lips: '#9a1f3a',
			lashes: true,
			lids: true
		},
		0.12
	);
};

/** Pell, the auditor: tall and thin, a navy three-piece with wide lapels, big square glasses, a clipboard held out. */
const pell = (): Group => {
	const SUIT = '#1c2744';
	const BLUE = '#2f6fd6';
	const D = 0.8;
	const coat: Profile = [
		[0, 0.22],
		[0.064, 0.22],
		[0.066, 0.27],
		[0.065, 0.33],
		[0.073, 0.41],
		[0.066, 0.45],
		[0.038, 0.47],
		[0, 0.47]
	];
	const HY = 0.535;
	const HR = 0.066;
	const HS: V3 = [0.95, 1.14, 0.97];
	const board: V3 = [-0.01, 0.39, 0.16];
	return figure(
		BLUE,
		[
			...[-1, 1].flatMap((s) => leg(s * 0.03, 0.25, 0.027, gloss(SUIT))),
			turned(coat, gloss(SUIT), D),
			panel(coat, [0.36, 0.4, 0.44, 0.465], 0.32, gloss('#9a8a6a'), D, 0.003),
			panel(coat, [0.4, 0.44, 0.465], 0.16, gloss(WHITE), D, 0.005),
			piece(box(0.022, 0.1, 0.008, 0.003), gloss(BLUE), { at: front(coat, D, 0.405, 0, 0.009) }),
			// the wide lapels
			...[-1, 1].map((s) =>
				piece(box(0.03, 0.1, 0.006, 0.003), gloss('#121a30'), {
					at: front(coat, D, 0.42, s * 0.035, 0.007),
					rot: [0, 0, s * 0.35]
				})
			),
			...[0.3, 0.33].map((y) => dot(front(coat, D, y, 0, 0.005), 0.005, gloss(BLACK))),
			piece(limb([0, 0.46, 0], [0, 0.49, 0.002], 0.03, 0.028, 16), gloss(SKIN)),
			// both hands hold the clipboard out in front, flat
			...[-1, 1].flatMap((s) =>
				arm(
					[s * 0.076, 0.445, 0],
					[s * 0.096, 0.37, 0.05],
					[s * 0.06, board[1] + 0.01, board[2] - 0.04],
					0.022,
					gloss(SUIT),
					gloss(SKIN)
				)
			),
			piece(box(0.17, 0.008, 0.13, 0.003), gloss('#8a5a2a'), { at: board }),
			piece(box(0.14, 0.004, 0.1, 0.001), matte(WHITE), {
				at: [board[0], board[1] + 0.006, board[2] + 0.01]
			}),
			piece(box(0.05, 0.01, 0.02, 0.003), metal(SILVER), {
				at: [board[0], board[1] + 0.008, board[2] - 0.055]
			}),
			...head(HY, HR, SKIN, HS),
			cap(HY, HR, gloss('#3a2a20'), 0.12, 0.42, 1.035, HS),
			...glasses(HY, HR * 0.97, '#3a2a20', true, 0.024)
		],
		{
			skin: SKIN,
			cheek: '#d98a7a',
			rosy: 0.35,
			brow: '#3a2a20',
			slant: 0.25,
			mouth: 'flat',
			lips: '#7a3a34',
			lids: true
		}
	);
};

/** Hartley, data entry clerk: small, teal blouse, a grey skirt, a perm, big round glasses, a print-out raised high. */
const hartley = (): Group => {
	const TEAL = '#1f8f86';
	const D = 0.92;
	const skirt: Profile = [
		[0, BASE_H],
		[0.1, BASE_H],
		[0.1, 0.045],
		[0.088, 0.12],
		[0.07, 0.2],
		[0.052, 0.245],
		[0, 0.245]
	];
	const blouse: Profile = [
		[0, 0.18],
		[0.074, 0.18],
		[0.07, 0.22],
		[0.06, 0.28],
		[0.062, 0.318],
		[0.042, 0.345],
		[0, 0.345]
	];
	const HY = 0.405;
	const HR = 0.07;
	const hand: V3 = [0.12, 0.5, 0.04];
	const HAIR = '#7a3a1c';
	return figure(
		TEAL,
		[
			turned(skirt, gloss('#4a4f5a'), D),
			turned(blouse, gloss(TEAL), D),
			panel(blouse, [0.3, 0.325, 0.345], 0.3, gloss(WHITE), D),
			piece(limb([0, 0.335, 0], [0, 0.36, 0.002], 0.034, 0.03, 16), gloss(SKIN)),
			...[-1, 1].map((s) =>
				piece(sphere(0.022, 10, 8), gloss('#2a2420'), {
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
			...arm([0.068, 0.322, 0], [0.11, 0.4, 0.03], hand, 0.021, gloss(TEAL), gloss(SKIN)),
			// the print-out: fan-folded sheets zigzagging down from her raised hand
			...Array.from({ length: 6 }, (_, i) =>
				piece(box(0.1, 0.004, 0.075, 0.001), matte(i % 2 ? '#d8ecd0' : '#f3f1e6'), {
					at: [hand[0] + 0.04, hand[1] + 0.03 - i * 0.07, hand[2] + 0.005],
					rot: [Math.PI / 2 + (i % 2 ? 0.5 : -0.5), 0, 0]
				})
			),
			...head(HY, HR, SKIN),
			cap(HY, HR, gloss(HAIR), 0.3, 0.55, 1.08),
			// the perm: tight curls round the head
			...Array.from({ length: 11 }, (_, i) => {
				const a = (i / 11) * TAU;
				return piece(sphere(0.028, 8, 6), gloss(HAIR), {
					at: [Math.cos(a) * 0.066, HY + 0.035 + (i % 2) * 0.02, Math.sin(a) * 0.05 - 0.018]
				});
			}),
			...glasses(HY, HR, '#c4a060', false, 0.025)
		],
		{
			skin: SKIN,
			cheek: '#e0705a',
			rosy: 0.8,
			brow: HAIR,
			slant: -0.3,
			mouth: 'small',
			lips: '#b83a3a',
			lashes: true,
			freckles: true
		},
		0.11
	);
};

/** Finch, the tape librarian: tall, a mustard cardigan, a brown tie, a green visor, a stack of tape cans at his side. */
const finch = (): Group => {
	const MUSTARD = '#c48a1c';
	const D = 0.86;
	const cardigan: Profile = [
		[0, 0.2],
		[0.084, 0.2],
		[0.082, 0.24],
		[0.08, 0.3],
		[0.084, 0.38],
		[0.07, 0.43],
		[0.038, 0.448],
		[0, 0.448]
	];
	const HY = 0.51;
	const HR = 0.07;
	const stack: V3 = [-0.17, 0.12, 0.02];
	return figure(
		MUSTARD,
		[
			...[-1, 1].flatMap((s) => leg(s * 0.034, 0.23, 0.03, gloss('#5a4a3a'))),
			turned(cardigan, gloss(MUSTARD), D),
			panel(cardigan, [0.34, 0.38, 0.42, 0.445], 0.22, gloss('#efe6cf'), D, 0.004),
			piece(box(0.016, 0.09, 0.008, 0.003), gloss('#5a3420'), {
				at: front(cardigan, D, 0.39, 0, 0.009)
			}),
			...[0.26, 0.3, 0.34].map((y) =>
				dot(front(cardigan, D, y, 0.03, 0.004), 0.005, gloss('#5a3420'))
			),
			piece(limb([0, 0.44, 0], [0, 0.47, 0.002], 0.032, 0.03, 16), gloss(SKIN)),
			// left arm round the stack of tape cans standing on a little trolley at his side
			...arm(
				[-0.09, 0.415, 0],
				[-0.13, 0.36, 0.02],
				[stack[0] + 0.05, 0.4, stack[2] + 0.02],
				0.025,
				gloss(MUSTARD),
				gloss(SKIN)
			),
			piece(box(0.13, 0.01, 0.13, 0.003), metal(SILVER), { at: [stack[0], 0.03, stack[2]] }),
			piece(
				limb(
					[stack[0] + 0.06, 0.03, stack[2]],
					[stack[0] + 0.06, stack[1], stack[2]],
					0.004,
					0.004,
					6
				),
				metal(SILVER)
			),
			...Array.from({ length: 9 }, (_, i) =>
				piece(
					new CylinderGeometry(0.058, 0.058, 0.07, 20),
					gloss(i % 3 === 1 ? '#3a5a8a' : '#9aa0a8'),
					{
						at: [stack[0], stack[1] - 0.075 + i * 0.075 + 0.035, stack[2]],
						rot: [0, i * 0.4, (i % 2 ? 1 : -1) * 0.04]
					}
				)
			),
			...arm(
				[0.09, 0.415, 0],
				[0.105, 0.335, 0.01],
				[0.096, 0.258, 0.03],
				0.025,
				gloss(MUSTARD),
				gloss(SKIN)
			),
			...head(HY, HR, SKIN),
			cap(HY, HR, gloss('#a8a29a'), 0.5, 0.45, 1.04),
			// the green eyeshade visor
			piece(new CylinderGeometry(0.078, 0.078, 0.018, 24, 1, true), gloss('#2a7a4a'), {
				at: [0, HY + 0.035, 0]
			}),
			piece(
				new CylinderGeometry(0.085, 0.085, 0.004, 20, 1, false, -Math.PI / 2, Math.PI),
				gloss('#2a8a4a'),
				{
					at: [0, HY + 0.028, 0.03],
					rot: [0.25, 0, 0],
					scale: [1, 1, 0.9]
				}
			),
			piece(sphere(0.022, 10, 8), gloss('#a8a29a'), {
				at: [0, HY - 0.03, HR * 0.9],
				scale: [1.5, 0.5, 0.7]
			})
		],
		{
			skin: SKIN,
			cheek: '#d9705a',
			rosy: 0.5,
			brow: '#8a847c',
			slant: -0.5,
			mouth: 'none',
			lips: '#8a3a32'
		},
		0.115
	);
};

/** Bramble, the supervisor: short and round, a green cardigan, a big round perm, cat-eye glasses on a chain, a keyboard across her front. */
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
	const kb = 0.27;
	const HAIR = '#8a8a90';
	return figure(
		GREEN,
		[
			turned(skirt, gloss('#5a4632'), D),
			turned(bodice, gloss(GREEN), D),
			panel(skirt, [0.2, 0.24, 0.29], 1.4, gloss(GREEN), D, 0.004),
			panel(bodice, [0.29, 0.32, 0.36], 0.35, gloss('#f0e2d0'), D),
			...[0.22, 0.26].map((y) => dot(front(skirt, D, y, 0.03, 0.008), 0.006, gloss('#f0e2d0'))),
			...[-1, 1].flatMap((s) =>
				arm(
					[s * 0.1, 0.345, 0],
					[s * 0.125, 0.28, 0.05],
					[s * 0.1, kb + 0.01, 0.12],
					0.03,
					gloss(GREEN),
					gloss(SKIN)
				)
			),
			// a beige keyboard held across her front, its coiled lead hanging
			piece(box(0.26, 0.02, 0.08, 0.006), gloss(BEIGE), { at: [0, kb, 0.13], rot: [0.5, 0, 0] }),
			piece(box(0.23, 0.006, 0.055, 0.002), gloss('#3a3632'), {
				at: [0, kb + 0.012, 0.134],
				rot: [0.5, 0, 0]
			}),
			piece(limb([0.08, kb - 0.03, 0.12], [0.1, 0.14, 0.12], 0.004, 0.004, 6), gloss('#3a3632')),
			...head(HY, HR, SKIN, HS),
			...Array.from({ length: 14 }, (_, i) => {
				const a = (i / 14) * TAU;
				const up = i % 2 ? 0.05 : 0.0;
				return piece(sphere(0.042, 10, 8), gloss(HAIR), {
					at: [Math.cos(a) * 0.074, HY + 0.03 + up, Math.sin(a) * 0.064 - 0.012]
				});
			}),
			cap(HY, HR, gloss(HAIR), 0.35, 0.5, 1.12, HS, 0.02),
			piece(sphere(0.052, 12, 8), gloss(HAIR), { at: [0, HY + 0.088, -0.01] }),
			// cat-eye glasses and their chain
			...[-1, 1].map((s) =>
				piece(new TorusGeometry(0.021, 0.0035, 5, 18), gloss('#8a2a6a'), {
					at: [s * 0.025, HY + 0.006, HR * 0.97],
					rot: [0, 0, s * 0.35],
					scale: [1.25, 0.8, 1]
				})
			),
			piece(new TorusGeometry(0.06, 0.0015, 4, 20, Math.PI), metal('#d4a64a'), {
				at: [0, HY - 0.02, 0.03],
				rot: [0.3, 0, Math.PI]
			})
		],
		{
			skin: SKIN,
			cheek: '#e0503f',
			rosy: 0.9,
			brow: '#6a6a70',
			slant: -0.4,
			mouth: 'grin',
			lips: '#b83a32'
		},
		0.145
	);
};

/** The retro office cast, per suspect id. */
export const retroCast: Record<string, () => Group> = {
	ashby,
	wren,
	pell,
	hartley,
	finch,
	bramble
};
