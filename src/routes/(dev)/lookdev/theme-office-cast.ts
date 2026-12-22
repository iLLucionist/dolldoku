/**
 * SPIKE-002 round 4 (throwaway): the six suspects dressed as office staff, on the same turned
 * figure prototype as the Victorian set (figures.ts: base, turned body, big head, two arms, one
 * prop). Ids and signature colours stay; only the dressing changes.
 *
 * Silhouette rule (as in figures.ts), each told apart from the front and from straight above:
 * - Ashby, head of IT (red hoodie): a support headset with oversized cups swept back past his
 *   shoulders and a boom mic, the crescent-wide headgear (an H wider than anyone's shoulders from
 *   above); stocky; a mug at his chest. He works the open plan's desks.
 * - Wren, the CEO (purple trench): an open umbrella over her head, the widest disc on the board,
 *   a purple-and-plum pinwheel from above; slender.
 * - Pell, the CFO (navy suit, blue tie): bare-headed and tall, an open laptop held well out in
 *   front (a flat slab ahead of him from above), the quarter's figures on it.
 * - Hartley, the intern (teal jumper, lanyard): small, a striped party hat, a bunch of three
 *   birthday balloons raised high at her right (a lobed cluster beside her from above): the break
 *   room's birthday.
 * - Finch, the facilities manager (mustard work jacket with reflective bands, flat cap): a mop
 *   standing in a yellow mop bucket at his left side; the handle is the tallest point on the board
 *   and the bucket a square block beside him from above.
 * - Bramble, the office manager (green cardigan, round glasses): the roundest, a big round cloud of
 *   curls, a row of ring binders held across her front.
 */
import { CircleGeometry, CylinderGeometry, type Group, SphereGeometry, TorusGeometry } from 'three';
import { lathe, limb, type Profile, sphere, type V3 } from './dolls.ts';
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
	WHITE,
	WOOD
} from './figures.ts';

const TAU = Math.PI * 2;

/** Ashby, head of IT: stocky, red hoodie with a kangaroo pocket, jeans, stubble, big headphones, a mug. */
const ashby = (): Group => {
	const RED = '#c4352a';
	const JEANS = '#34466e';
	const D = 0.88;
	const hoodie: Profile = [
		[0, 0.19],
		[0.09, 0.19],
		[0.096, 0.22],
		[0.094, 0.27],
		[0.1, 0.32],
		[0.096, 0.36],
		[0.078, 0.395],
		[0.04, 0.412],
		[0, 0.412]
	];
	const HY = 0.48;
	const HR = 0.075;
	const mugAt: V3 = [0.045, 0.31, 0.11];
	return figure(
		RED,
		[
			...[-1, 1].flatMap((s) => leg(s * 0.04, 0.21, 0.033, gloss(JEANS))),
			turned(hoodie, gloss(RED), D),
			band(hoodie, 0.196, 0.009, gloss('#a82a20'), D),
			panel(hoodie, [0.21, 0.24, 0.27], 0.6, gloss('#a82a20'), D),
			// drawstrings and the hood lying down at the back
			...[-1, 1].map((s) =>
				piece(
					limb([s * 0.014, 0.4, 0.075], [s * 0.016, 0.35, 0.085], 0.003, 0.003, 6),
					gloss(WHITE)
				)
			),
			piece(sphere(0.06, 14, 8), gloss(RED), { at: [0, 0.4, -0.06], scale: [1.1, 0.6, 0.7] }),
			piece(limb([0, 0.39, 0], [0, 0.43, 0.002], 0.038, 0.034, 16), gloss(SKIN)),
			...arm(
				[-0.104, 0.37, 0],
				[-0.118, 0.29, 0.012],
				[-0.106, 0.22, 0.03],
				0.028,
				gloss(RED),
				gloss(SKIN)
			),
			// right hand holds a mug up at his chest
			...arm([0.104, 0.37, 0], [0.12, 0.29, 0.05], mugAt, 0.028, gloss(RED), gloss(SKIN)),
			piece(
				lathe(
					[
						[0, 0],
						[0.024, 0],
						[0.026, 0.055],
						[0, 0.055]
					],
					16
				),
				gloss(WHITE),
				{ at: [mugAt[0] - 0.03, mugAt[1] - 0.02, mugAt[2] + 0.02] }
			),
			...head(HY, HR, SKIN),
			cap(HY, HR, gloss('#2a1c14'), 0.45, 0.4, 1.04),
			// stubble along the jaw
			piece(
				new SphereGeometry(HR * 1.01, 20, 8, 0, Math.PI, Math.PI * 0.62, Math.PI * 0.2),
				matte('#6a5448'),
				{
					at: [0, HY, 0],
					scale: [1, 1.04, 0.97]
				}
			),
			// the headset: a padded band arching low over the crown to two oversized cups, oval front
			// to back and swept back, wider than anyone's shoulders; a boom mic to his mouth
			piece(new TorusGeometry(0.155, 0.011, 6, 28, Math.PI), gloss(BLACK), {
				at: [0, HY - 0.005, -0.012],
				scale: [1, 0.62, 1]
			}),
			...[-1, 1].flatMap((s) => [
				piece(new CylinderGeometry(0.058, 0.058, 0.05, 22), gloss(BLACK), {
					at: [s * 0.155, HY - 0.01, -0.012],
					rot: [0, 0, Math.PI / 2],
					scale: [1, 1, 1.25]
				}),
				piece(new CylinderGeometry(0.04, 0.04, 0.012, 18), gloss(RED), {
					at: [s * 0.183, HY - 0.01, -0.012],
					rot: [0, 0, Math.PI / 2],
					scale: [1, 1, 1.25]
				}),
				piece(new TorusGeometry(0.042, 0.012, 6, 18), matte('#3a3d44'), {
					at: [s * 0.128, HY - 0.01, -0.012],
					rot: [0, Math.PI / 2, 0],
					scale: [1, 1.25, 1]
				})
			]),
			piece(
				limb([-0.15, HY - 0.035, 0.02], [-0.06, HY - 0.06, 0.086], 0.005, 0.005, 6),
				gloss(BLACK)
			),
			dot([-0.055, HY - 0.062, 0.09], 0.012, gloss('#3a3d44'))
		],
		{
			skin: SKIN,
			cheek: '#d94a3a',
			rosy: 0.7,
			brow: '#2a1c14',
			slant: 0.4,
			mouth: 'flat',
			lips: '#9a3a32'
		}
	);
};

/** Wren, the CEO: slender, a belted purple trench coat, a dark bob, an open umbrella overhead. */
const wren = (): Group => {
	const PURPLE = '#6f3a9a';
	const PLUM = '#2a1830';
	const D = 0.95;
	const coat: Profile = [
		[0, 0.1],
		[0.09, 0.1],
		[0.086, 0.15],
		[0.074, 0.22],
		[0.06, 0.27],
		[0.06, 0.32],
		[0.064, 0.36],
		[0.04, 0.396],
		[0, 0.396]
	];
	const HY = 0.455;
	const HR = 0.068;
	// the umbrella: a shallow dome of eight gores, rim radius 0.19, top at about 0.69
	const R = 0.22;
	const theta = Math.asin(0.19 / R);
	const uc: V3 = [0.06, 0.69 - R, 0];
	return figure(
		PURPLE,
		[
			...[-1, 1].flatMap((s) => leg(s * 0.026, 0.12, 0.022, gloss(BLACK))),
			turned(coat, gloss(PURPLE), D),
			band(coat, 0.27, 0.01, gloss(PLUM), D, 0.002),
			panel(coat, [0.33, 0.36, 0.39], 0.35, gloss('#f3e7d4'), D),
			...[0.2, 0.24, 0.3, 0.34].map((y) =>
				dot(front(coat, D, y, 0.025, 0.004), 0.006, gloss(PLUM))
			),
			piece(limb([0, 0.385, 0], [0, 0.42, 0.002], 0.03, 0.027, 16), gloss('#f3d3bd')),
			...arm(
				[-0.066, 0.368, 0],
				[-0.084, 0.29, 0.0],
				[-0.078, 0.22, 0.03],
				0.021,
				gloss(PURPLE),
				gloss(BLACK)
			),
			// right hand holds the umbrella's shaft up
			...arm(
				[0.066, 0.368, 0],
				[0.12, 0.3, 0.05],
				[0.1, 0.37, 0.045],
				0.021,
				gloss(PURPLE),
				gloss(BLACK)
			),
			piece(limb([0.1, 0.33, 0.045], [uc[0], 0.69, 0], 0.005, 0.005, 8), metal(SILVER)),
			piece(new TorusGeometry(0.018, 0.005, 5, 12, Math.PI), gloss(PLUM), {
				at: [0.1, 0.33, 0.045],
				rot: [0, Math.PI / 2, Math.PI]
			}),
			...Array.from({ length: 8 }, (_, i) =>
				piece(
					new SphereGeometry(R, 6, 6, (i / 8) * TAU, TAU / 8, 0, theta),
					gloss(i % 2 ? PURPLE : PLUM),
					{ at: uc }
				)
			),
			piece(new TorusGeometry(0.19, 0.003, 4, 40), metal(SILVER), {
				at: [uc[0], uc[1] + R * Math.cos(theta), uc[2]],
				rot: [Math.PI / 2, 0, 0]
			}),
			dot([uc[0], 0.695, 0], 0.008, metal(SILVER)),
			...head(HY, HR, '#f3d3bd'),
			// a sleek dark bob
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
				{
					at: [0, HY - 0.02, -0.002]
				}
			)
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

/** Pell, the CFO: tall and thin, a navy suit, white shirt, blue tie, grey slicked hair, an open laptop held out. */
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
	const lap: V3 = [-0.01, 0.4, 0.165];
	return figure(
		BLUE,
		[
			...[-1, 1].flatMap((s) => leg(s * 0.03, 0.25, 0.027, gloss(SUIT))),
			turned(coat, gloss(SUIT), D),
			panel(coat, [0.36, 0.4, 0.44, 0.465], 0.3, gloss(WHITE), D, 0.003),
			piece(box(0.018, 0.1, 0.008, 0.003), gloss(BLUE), { at: front(coat, D, 0.405, 0, 0.007) }),
			piece(box(0.024, 0.016, 0.01, 0.004), gloss(BLUE), { at: front(coat, D, 0.455, 0, 0.008) }),
			...[0.3, 0.33].map((y) => dot(front(coat, D, y, 0, 0.005), 0.005, gloss(BLACK))),
			piece(box(0.03, 0.012, 0.006, 0.002), gloss(WHITE), {
				at: front(coat, D, 0.42, -0.04, 0.004)
			}),
			piece(limb([0, 0.46, 0], [0, 0.49, 0.002], 0.03, 0.028, 16), gloss(SKIN)),
			// left hand holds the laptop out in front, open, the screen toward him
			...arm(
				[-0.076, 0.445, 0],
				[-0.096, 0.37, 0.04],
				[-0.05, 0.385, 0.125],
				0.022,
				gloss(SUIT),
				gloss(SKIN)
			),
			piece(box(0.18, 0.008, 0.12, 0.003), metal(SILVER), { at: lap }),
			piece(box(0.18, 0.12, 0.006, 0.003), metal(SILVER), {
				at: [lap[0], lap[1] + 0.058, lap[2] + 0.065],
				rot: [0.35, 0, 0]
			}),
			piece(box(0.16, 0.1, 0.002, 0.001), gloss('#bfe3ff'), {
				at: [lap[0], lap[1] + 0.058, lap[2] + 0.061],
				rot: [0.35, 0, 0]
			}),
			...arm(
				[0.076, 0.445, 0],
				[0.086, 0.35, 0.0],
				[0.08, 0.265, 0.012],
				0.022,
				gloss(SUIT),
				gloss(SKIN)
			),
			...head(HY, HR, SKIN, HS),
			cap(HY, HR, gloss('#8a8a92'), 0.12, 0.42, 1.035, HS)
		],
		{
			skin: SKIN,
			cheek: '#d98a7a',
			rosy: 0.35,
			brow: '#6a6a72',
			slant: 0.25,
			mouth: 'flat',
			lips: '#7a3a34',
			lids: true
		}
	);
};

/** Hartley, the intern: small, teal jumper, grey skirt, a lanyard, a party hat, a bunch of birthday balloons raised. */
const hartley = (): Group => {
	const TEAL = '#1f8f86';
	const GREY = '#4a4f5a';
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
	const jumper: Profile = [
		[0, 0.18],
		[0.074, 0.18],
		[0.07, 0.22],
		[0.06, 0.28],
		[0.06, 0.318],
		[0.042, 0.345],
		[0, 0.345]
	];
	const HY = 0.405;
	const HR = 0.07;
	const hand: V3 = [0.122, 0.45, 0.05];
	// three balloons: [centre, radius, colour]; the highest top stays under Finch's mop
	const balloons: [V3, number, string][] = [
		[[0.17, 0.655, 0.06], 0.052, TEAL],
		[[0.255, 0.615, -0.005], 0.048, '#f3efe6'],
		[[0.145, 0.595, -0.06], 0.046, '#e0a21c']
	];
	return figure(
		TEAL,
		[
			turned(skirt, gloss(GREY), D),
			turned(jumper, gloss(TEAL), D),
			band(jumper, 0.186, 0.008, gloss('#177068'), D),
			// lanyard and badge
			piece(new TorusGeometry(0.038, 0.0025, 4, 18, Math.PI), gloss('#e0a21c'), {
				at: front(jumper, D, 0.325, 0, -0.02),
				rot: [0.2, 0, Math.PI]
			}),
			piece(box(0.026, 0.034, 0.004, 0.002), gloss(WHITE), {
				at: front(jumper, D, 0.29, 0, 0.006)
			}),
			piece(limb([0, 0.335, 0], [0, 0.36, 0.002], 0.034, 0.03, 16), gloss(SKIN)),
			...[-1, 1].map((s) =>
				piece(sphere(0.022, 10, 8), gloss('#e9e4da'), {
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
			// right arm raised holding the balloons' strings
			...arm([0.068, 0.322, 0], [0.112, 0.37, 0.03], hand, 0.021, gloss(TEAL), gloss(SKIN)),
			...balloons.flatMap(([c, r, col]) => [
				piece(sphere(r, 16, 12), gloss(col), { at: c, scale: [1, 1.15, 1] }),
				piece(sphere(0.008, 6, 4), gloss(col), { at: [c[0], c[1] - r * 1.15, c[2]] }),
				piece(limb(hand, [c[0], c[1] - r * 1.15, c[2]], 0.0018, 0.0018, 4), matte(WHITE))
			]),
			...head(HY, HR, SKIN),
			cap(HY, HR, gloss('#9a3f1c'), 0.3, 0.55, 1.05),
			...[-1, 1].map((s) =>
				piece(sphere(0.018, 10, 8), gloss('#9a3f1c'), {
					at: [s * 0.06, HY - 0.035, -0.01],
					scale: [0.6, 1.5, 0.9]
				})
			),
			// the party hat: a striped cone worn at an angle, a pompom on its tip
			...[0, 1, 2].map((i) =>
				piece(
					lathe(
						[
							[0, 0],
							[0.046 * (1 - i / 3), 0],
							[0.046 * (1 - (i + 1) / 3), 0.034],
							[0, 0.034]
						],
						16
					),
					gloss(i % 2 ? WHITE : '#d94a8a'),
					{ at: [0.012, HY + 0.058 + i * 0.033, 0], rot: [0, 0, -0.22] }
				)
			),
			piece(sphere(0.014, 10, 8), matte('#e0a21c'), { at: [0.035, HY + 0.158, 0] }),
			piece(
				limb([-0.03, HY + 0.06, 0.02], [-0.03, HY - 0.05, 0.05], 0.0015, 0.0015, 4),
				matte(WHITE)
			)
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

/** Finch, the facilities manager: a mustard work jacket with reflective bands, grey trousers, a flat cap, a grey moustache, a mop. */
const finch = (): Group => {
	const MUSTARD = '#c48a1c';
	const D = 0.86;
	const jacket: Profile = [
		[0, 0.2],
		[0.088, 0.2],
		[0.084, 0.24],
		[0.082, 0.3],
		[0.088, 0.38],
		[0.07, 0.43],
		[0.038, 0.448],
		[0, 0.448]
	];
	const HY = 0.51;
	const HR = 0.07;
	const bucket: V3 = [-0.2, 0, 0.02];
	const mop: V3 = [bucket[0] - 0.025, 0.1, bucket[2]];
	return figure(
		MUSTARD,
		[
			...[-1, 1].flatMap((s) => leg(s * 0.034, 0.23, 0.03, gloss('#55585e'))),
			turned(jacket, gloss(MUSTARD), D),
			...[0.25, 0.35].map((y) => band(jacket, y, 0.008, metal(SILVER), D, 0.002)),
			panel(jacket, [0.405, 0.43, 0.445], 0.3, gloss('#3a3d44'), D, 0.004),
			piece(box(0.006, 0.2, 0.006, 0.002), gloss('#7a5210'), {
				at: front(jacket, D, 0.32, 0, 0.004)
			}),
			piece(limb([0, 0.44, 0], [0, 0.47, 0.002], 0.032, 0.03, 16), gloss(SKIN)),
			// left hand on the mop handle; the mop stands in a yellow bucket at his side
			...arm(
				[-0.092, 0.415, 0],
				[-0.15, 0.37, 0.0],
				[-0.193, 0.3, 0.015],
				0.025,
				gloss(MUSTARD),
				gloss(SKIN)
			),
			piece(box(0.12, 0.1, 0.11, 0.014), gloss('#e8c21c'), { at: [bucket[0], 0.05, bucket[2]] }),
			piece(box(0.05, 0.05, 0.1, 0.008), gloss('#55585e'), {
				at: [bucket[0] + 0.032, 0.12, bucket[2]]
			}),
			piece(box(0.06, 0.004, 0.09, 0.001), gloss('#7a9aa8'), {
				at: [bucket[0] - 0.026, 0.097, bucket[2]]
			}),
			piece(new TorusGeometry(0.05, 0.003, 4, 14, Math.PI), metal(SILVER), {
				at: [bucket[0], 0.1, bucket[2]],
				rot: [0, Math.PI / 2, 0]
			}),
			...[-1, 1].flatMap((sx) =>
				[-1, 1].map((sz) =>
					piece(sphere(0.01, 6, 4), gloss(BLACK), {
						at: [bucket[0] + sx * 0.048, 0.008, bucket[2] + sz * 0.042]
					})
				)
			),
			piece(sphere(0.036, 10, 6), matte('#ece6d6'), { at: mop, scale: [1, 0.55, 1.1] }),
			piece(limb(mop, [-0.12, 0.78, 0.0], 0.007, 0.007, 8), WOOD),
			piece(box(0.02, 0.012, 0.02, 0.004), gloss('#d03a2a'), {
				at: [mop[0] + 0.004, mop[1] + 0.03, mop[2]]
			}),
			...arm(
				[0.092, 0.415, 0],
				[0.11, 0.335, 0.01],
				[0.1, 0.258, 0.03],
				0.025,
				gloss(MUSTARD),
				gloss(SKIN)
			),
			...head(HY, HR, SKIN),
			cap(HY, HR, gloss('#a8a29a'), 0.5, 0.45, 1.04),
			piece(sphere(0.024, 10, 8), gloss('#a8a29a'), {
				at: [0, HY - 0.03, HR * 0.9],
				scale: [1.6, 0.55, 0.7]
			}),
			// the flat cap with its short peak
			cap(HY, HR, gloss('#5a5048'), 0.2, 0.3, 1.1, [1.05, 0.8, 1.08], 0.012),
			piece(new CircleGeometry(0.05, 14, 0, Math.PI), gloss('#5a5048'), {
				at: [0, HY + 0.045, 0.04],
				rot: [Math.PI / 2 - 0.25, 0, 0]
			})
		],
		{
			skin: SKIN,
			cheek: '#d9705a',
			rosy: 0.6,
			brow: '#8a847c',
			slant: -0.5,
			mouth: 'none',
			lips: '#8a3a32'
		},
		0.115
	);
};

/** Bramble, the office manager: short and round, a green cardigan over a white blouse, a cloud of curls, round glasses, binders across her front. */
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
	const files = 0.27;
	const BINDERS = ['#d03a2a', '#2a4ea0', '#e0a21c', WHITE, '#2a4ea0', '#d03a2a'];
	const HAIR = '#5a3020';
	return figure(
		GREEN,
		[
			turned(skirt, gloss('#2f3540'), D),
			turned(bodice, gloss(GREEN), D),
			panel(skirt, [0.2, 0.24, 0.29], 1.4, gloss(GREEN), D, 0.004),
			panel(bodice, [0.29, 0.32, 0.36], 0.35, gloss(WHITE), D),
			...[0.22, 0.26].map((y) => dot(front(skirt, D, y, 0.03, 0.008), 0.006, gloss(WHITE))),
			...[-1, 1].flatMap((s) =>
				arm(
					[s * 0.1, 0.345, 0],
					[s * 0.125, 0.28, 0.05],
					[s * 0.1, files + 0.01, 0.12],
					0.03,
					gloss(GREEN),
					gloss(SKIN)
				)
			),
			// six ring binders held across her front
			...BINDERS.map((c, i) =>
				piece(box(0.036, 0.09, 0.07, 0.004), gloss(c), {
					at: [-0.105 + i * 0.042, files, 0.12]
				})
			),
			...BINDERS.map((_, i) =>
				piece(box(0.02, 0.012, 0.002, 0.001), gloss(WHITE), {
					at: [-0.105 + i * 0.042, files + 0.02, 0.156]
				})
			),
			...head(HY, HR, SKIN, HS),
			// a round cloud of curls
			...Array.from({ length: 14 }, (_, i) => {
				const a = (i / 14) * TAU;
				const up = i % 2 ? 0.05 : 0.0;
				return piece(sphere(0.04, 10, 8), gloss(HAIR), {
					at: [Math.cos(a) * 0.072, HY + 0.03 + up, Math.sin(a) * 0.062 - 0.012]
				});
			}),
			cap(HY, HR, gloss(HAIR), 0.35, 0.5, 1.12, HS, 0.02),
			piece(sphere(0.05, 12, 8), gloss(HAIR), { at: [0, HY + 0.085, -0.01] }),
			...[-1, 1].map((s) =>
				piece(new TorusGeometry(0.02, 0.003, 5, 18), metal('#b0563a'), {
					at: [s * 0.024, HY + 0.004, HR * 0.97]
				})
			),
			piece(box(0.01, 0.003, 0.003, 0.001), metal('#b0563a'), { at: [0, HY + 0.01, HR * 1.0] })
		],
		{
			skin: SKIN,
			cheek: '#e0503f',
			rosy: 1,
			brow: HAIR,
			slant: -0.4,
			mouth: 'grin',
			lips: '#b83a32'
		},
		0.145
	);
};

/** The office cast, per suspect id. */
export const officeCast: Record<string, () => Group> = {
	ashby,
	wren,
	pell,
	hartley,
	finch,
	bramble
};
