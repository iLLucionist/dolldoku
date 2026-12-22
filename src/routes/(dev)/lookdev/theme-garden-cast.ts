/**
 * SPIKE-002 round 4 (throwaway): the six suspects wrapped up for a snowy Christmas garden, on the
 * same turned figure prototype as the Victorian set (figures.ts: base, turned body, big head, two
 * arms, one prop). Ids and signature colours stay; only the dressing changes.
 *
 * Silhouette rule (as in figures.ts), each told apart from the front and from straight above:
 * - Ashby, the head gardener (red quilted coat): a fur trapper hat whose ear-flaps stick straight
 *   out, a bar across his head wider than anyone's (the crescent role); stocky; a snow shovel at
 *   his right, its blade out in front.
 * - Wren, mistress of the manor (purple velvet coat, white fur trim): a wide velvet hat with holly
 *   on the crown, the widest disc on the board; slender; both hands in a white fur muff.
 * - Pell, the butler (navy greatcoat, blue scarf): bare-headed and tall, a silver tray of mulled
 *   wine held out in front (a rectangle from above).
 * - Hartley, the carol singer (teal cape): small, a bobble hat, a lantern on a crook raised high at
 *   her right, out past her shoulder.
 * - Finch, the family doctor (mustard caped greatcoat, striped scarf): a tall black top hat, the
 *   tallest point; a pair of skates dangling by their laces at his left side.
 * - Bramble, the housekeeper (green quilted coat): the roundest, a knitted bonnet with a pompom, a
 *   big holly wreath held flat across her front in both hands (a ring from above).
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
	type Part,
	piece,
	SILVER,
	SKIN,
	turned,
	WHITE,
	WOOD
} from './figures.ts';

const TAU = Math.PI * 2;
const HOLLY = '#1f5a32';
const BERRY = '#c41e24';
const FUR = '#f4f1ea';

/** A sprig of holly: two leaves and three berries at `at`. */
const holly = (at: V3, s = 1): Part[] => [
	...[-1, 1].map((k) =>
		piece(box(0.03 * s, 0.004, 0.014 * s, 0.002), gloss(HOLLY), {
			at: [at[0] + k * 0.014 * s, at[1], at[2]],
			rot: [0, k * 0.5, k * 0.2]
		})
	),
	...[
		[0, 0.006],
		[0.006, 0.004],
		[-0.005, 0.004]
	].map(([dx, dy]) =>
		dot([at[0] + dx * s, at[1] + dy * s, at[2] + 0.004], 0.0055 * s, gloss(BERRY))
	)
];

/** A skate hanging toe-down: a boot and its blade (for Finch's pair). */
const hangingSkate = (at: V3, turn: number): Part[] => [
	piece(box(0.03, 0.07, 0.034, 0.008), gloss('#5a3420'), { at, rot: [0.25, turn, 0] }),
	piece(box(0.028, 0.03, 0.05, 0.008), gloss('#5a3420'), {
		at: [at[0], at[1] - 0.03, at[2] + 0.01],
		rot: [0.25, turn, 0]
	}),
	piece(box(0.005, 0.012, 0.085, 0.002), metal(SILVER), {
		at: [at[0], at[1] - 0.052, at[2] + 0.012],
		rot: [0.25, turn, 0]
	})
];

/** Ashby, the head gardener: stocky, a red quilted coat, cords and boots, a trapper hat with ear-flaps out, a snow shovel. */
const ashby = (): Group => {
	const RED = '#c4352a';
	const D = 0.88;
	const coat: Profile = [
		[0, 0.15],
		[0.096, 0.15],
		[0.1, 0.19],
		[0.096, 0.25],
		[0.1, 0.32],
		[0.096, 0.36],
		[0.078, 0.395],
		[0.04, 0.412],
		[0, 0.412]
	];
	const HY = 0.48;
	const HR = 0.075;
	const FURC = '#7a5434';
	const top: V3 = [0.12, 0.4, 0.0];
	const foot: V3 = [0.17, 0.06, 0.16];
	const grip: V3 = [0.142, 0.25, 0.066];
	return figure(
		RED,
		[
			...[-1, 1].flatMap((s) => leg(s * 0.04, 0.18, 0.033, gloss('#4a3a2a'))),
			turned(coat, gloss(RED), D),
			// quilting: three darker bands, toggles down the front
			...[0.2, 0.26, 0.32].map((y) => band(coat, y, 0.006, gloss('#a82a20'), D)),
			band(coat, 0.156, 0.009, gloss('#a82a20'), D),
			...[0.23, 0.29, 0.35].map((y) => dot(front(coat, D, y, 0, 0.004), 0.008, WOOD)),
			// a green scarf at the neck
			piece(limb([0, 0.39, 0], [0, 0.43, 0.002], 0.046, 0.04, 16), matte('#2f6a3a')),
			piece(box(0.03, 0.08, 0.012, 0.005), matte('#2f6a3a'), {
				at: front(coat, D, 0.37, -0.03, 0.01),
				rot: [0, 0, 0.1]
			}),
			...arm(
				[-0.104, 0.37, 0],
				[-0.118, 0.29, 0.012],
				[-0.106, 0.22, 0.03],
				0.028,
				gloss(RED),
				gloss('#3a2a1e')
			),
			// right hand down the shaft of the shovel, its blade out in front by his foot
			...arm([0.104, 0.37, 0], [0.13, 0.3, 0.03], grip, 0.028, gloss(RED), gloss('#3a2a1e')),
			piece(limb(top, foot, 0.007, 0.007, 8), WOOD),
			piece(box(0.06, 0.012, 0.012, 0.004), WOOD, { at: top }),
			piece(box(0.11, 0.006, 0.1, 0.003), metal(SILVER), {
				at: [foot[0] + 0.005, foot[1] - 0.02, foot[2] + 0.04],
				rot: [0.5, 0.2, 0]
			}),
			piece(sphere(0.03, 10, 6), matte(FUR), {
				at: [foot[0] + 0.005, foot[1] - 0.005, foot[2] + 0.05],
				scale: [1.5, 0.4, 1.1]
			}),
			...head(HY, HR, SKIN),
			// grey whiskers
			piece(sphere(0.024, 10, 8), gloss('#d8d2c8'), {
				at: [0, HY - 0.032, HR * 0.9],
				scale: [1.7, 0.6, 0.7]
			}),
			// the trapper hat: a fur crown, a fur brim turned up at the front, ear-flaps sticking straight out
			cap(HY, HR, matte('#3a2a1e'), 0.35, 0.42, 1.1, [1, 1.1, 0.97], 0.008),
			piece(new TorusGeometry(HR * 1.06, 0.016, 8, 28), matte(FURC), {
				at: [0, HY + 0.035, 0],
				rot: [Math.PI / 2 - 0.25, 0, 0]
			}),
			...[-1, 1].flatMap((s) => [
				piece(sphere(0.038, 12, 8), matte('#3a2a1e'), {
					at: [s * (HR + 0.045), HY + 0.0, 0],
					rot: [0, 0, s * 0.35],
					scale: [1.7, 0.42, 1]
				}),
				piece(sphere(0.026, 10, 8), matte(FURC), {
					at: [s * (HR + 0.075), HY + 0.01, 0],
					rot: [0, 0, s * 0.35],
					scale: [1.2, 0.5, 1]
				})
			])
		],
		{
			skin: SKIN,
			cheek: '#d94a3a',
			rosy: 1,
			brow: '#d8d2c8',
			slant: 0.6,
			mouth: 'none',
			lips: '#9a3a32'
		}
	);
};

/** Wren, mistress of the manor: slender, a long purple velvet coat edged in white fur, a fur muff, a wide velvet hat with holly. */
const wren = (): Group => {
	const PURPLE = '#6f3a9a';
	const PLUM = '#3a1f50';
	const D = 0.95;
	const coat: Profile = [
		[0, BASE_H],
		[0.11, BASE_H],
		[0.112, 0.05],
		[0.096, 0.12],
		[0.076, 0.2],
		[0.058, 0.27],
		[0.058, 0.32],
		[0.062, 0.36],
		[0.04, 0.396],
		[0, 0.396]
	];
	const HY = 0.455;
	const HR = 0.068;
	const hat = HY + 0.05;
	const muff: V3 = [0, 0.25, 0.085];
	return figure(
		PURPLE,
		[
			turned(coat, gloss(PURPLE), D),
			band(coat, 0.045, 0.014, matte(FUR), D, 0.003),
			panel(coat, [0.06, 0.15, 0.25, 0.33, 0.39], 0.12, matte(FUR), D, 0.004),
			band(coat, 0.27, 0.008, gloss(PLUM), D, 0.002),
			piece(limb([0, 0.382, 0], [0, 0.42, 0.002], 0.034, 0.03, 16), matte(FUR)),
			...[-1, 1].flatMap((s) =>
				arm(
					[s * 0.066, 0.368, 0],
					[s * 0.092, 0.3, 0.03],
					[s * 0.04, muff[1] + 0.004, muff[2]],
					0.021,
					gloss(PURPLE),
					matte(FUR)
				)
			),
			// the muff: a fat white fur roll, both hands inside
			piece(new CylinderGeometry(0.036, 0.036, 0.1, 18), matte(FUR), {
				at: muff,
				rot: [0, 0, Math.PI / 2]
			}),
			...[-1, 1].map((s) =>
				piece(new TorusGeometry(0.03, 0.008, 6, 16), matte('#e4dfd4'), {
					at: [s * 0.05, muff[1], muff[2]],
					rot: [0, Math.PI / 2, 0]
				})
			),
			...head(HY, HR, '#f3d3bd'),
			cap(HY, HR, gloss('#3a2416'), 0.3, 0.55, 1.05),
			dot([0, HY + 0.015, -0.065], 0.03, gloss('#3a2416')),
			// the wide velvet hat: the widest disc on the board, holly on the crown
			piece(new CylinderGeometry(0.172, 0.168, 0.008, 44), gloss(PLUM), {
				at: [0, hat + 0.004, -0.02],
				rot: [-0.35, 0, 0.06]
			}),
			piece(new SphereGeometry(0.058, 20, 8, 0, TAU, 0, Math.PI / 2), gloss(PURPLE), {
				at: [0, hat + 0.006, -0.022],
				rot: [-0.35, 0, 0.06],
				scale: [1, 0.8, 1]
			}),
			piece(new TorusGeometry(0.057, 0.008, 6, 28), matte(FUR), {
				at: [0, hat + 0.01, -0.022],
				rot: [Math.PI / 2 - 0.35, 0, 0.06]
			}),
			...holly([0.04, hat + 0.03, 0.02], 1.3)
		],
		{
			skin: '#f3d3bd',
			cheek: '#c85a78',
			rosy: 0.6,
			brow: '#3a2416',
			slant: -0.8,
			mouth: 'small',
			lips: '#9a1f3a',
			lashes: true,
			lids: true
		},
		0.12
	);
};

/** Pell, the butler: tall and thin, a navy greatcoat, a blue scarf, white gloves, a tray of mulled wine held out. */
const pell = (): Group => {
	const COAT = '#1c2744';
	const BLUE = '#2f6fd6';
	const D = 0.8;
	const coat: Profile = [
		[0, 0.14],
		[0.074, 0.14],
		[0.07, 0.2],
		[0.066, 0.27],
		[0.066, 0.33],
		[0.073, 0.41],
		[0.066, 0.45],
		[0.038, 0.47],
		[0, 0.47]
	];
	const HY = 0.535;
	const HR = 0.066;
	const HS: V3 = [0.95, 1.14, 0.97];
	const tray: V3 = [-0.02, 0.4, 0.13];
	const cup: Profile = [
		[0, 0],
		[0.014, 0],
		[0.016, 0.03],
		[0, 0.03]
	];
	return figure(
		BLUE,
		[
			...[-1, 1].flatMap((s) => leg(s * 0.03, 0.17, 0.027, gloss(COAT))),
			turned(coat, gloss(COAT), D),
			panel(coat, [0.15, 0.25, 0.35, 0.44], 0.12, gloss('#26345a'), D, 0.003),
			...[0.24, 0.3, 0.36].map((y) => dot(front(coat, D, y, 0.03, 0.005), 0.006, metal(SILVER))),
			// the blue scarf wound twice, one end down the front
			piece(limb([0, 0.44, 0], [0, 0.49, 0.002], 0.04, 0.034, 16), matte(BLUE)),
			band(coat, 0.452, 0.012, matte('#2a5ab4'), D, 0.004),
			piece(box(0.03, 0.12, 0.01, 0.004), matte(BLUE), {
				at: front(coat, D, 0.4, 0.03, 0.012),
				rot: [0, 0, -0.08]
			}),
			...[0.36, 0.38].map((y) =>
				piece(box(0.031, 0.006, 0.011, 0.002), matte(WHITE), {
					at: front(coat, D, y, 0.03 + (y - 0.4) * 0.08, 0.013)
				})
			),
			// left hand holds the tray out in front, three cups of mulled wine on it
			...arm(
				[-0.076, 0.445, 0],
				[-0.096, 0.37, 0.04],
				[-0.045, 0.385, 0.1],
				0.022,
				gloss(COAT),
				matte(WHITE)
			),
			piece(box(0.17, 0.008, 0.11, 0.003), metal(SILVER), { at: tray }),
			...[-0.05, 0, 0.05].flatMap((x, i) => [
				piece(lathe(cup, 12), gloss('#f3efe6'), {
					at: [tray[0] + x, tray[1] + 0.004, tray[2] + (i % 2 ? 0.02 : -0.015)]
				}),
				piece(new CircleGeometry(0.013, 10), gloss('#6a0f1c'), {
					at: [tray[0] + x, tray[1] + 0.03, tray[2] + (i % 2 ? 0.02 : -0.015)],
					rot: [-Math.PI / 2, 0, 0]
				})
			]),
			...arm(
				[0.076, 0.445, 0],
				[0.086, 0.35, 0.0],
				[0.08, 0.265, 0.012],
				0.022,
				gloss(COAT),
				matte(WHITE)
			),
			...head(HY, HR, SKIN, HS),
			cap(HY, HR, gloss('#8a8a92'), 0.12, 0.42, 1.035, HS)
		],
		{
			skin: SKIN,
			cheek: '#d98a7a',
			rosy: 0.6,
			brow: '#6a6a72',
			slant: 0.25,
			mouth: 'flat',
			lips: '#7a3a34',
			lids: true
		}
	);
};

/** Hartley, the carol singer: small, a teal hooded cape over a cream skirt, a bobble hat, a lantern raised high on a crook. */
const hartley = (): Group => {
	const TEAL = '#1f8f86';
	const D = 0.92;
	const skirt: Profile = [
		[0, BASE_H],
		[0.098, BASE_H],
		[0.098, 0.045],
		[0.088, 0.12],
		[0.07, 0.2],
		[0.052, 0.245],
		[0, 0.245]
	];
	const cape: Profile = [
		[0, 0.17],
		[0.092, 0.17],
		[0.088, 0.21],
		[0.074, 0.27],
		[0.062, 0.318],
		[0.042, 0.345],
		[0, 0.345]
	];
	const HY = 0.405;
	const HR = 0.07;
	const hand: V3 = [0.13, 0.42, 0.05];
	const crook: V3 = [0.15, 0.6, 0.05];
	const lamp: V3 = [0.21, 0.5, 0.05];
	return figure(
		TEAL,
		[
			turned(skirt, gloss('#e9e1cf'), D),
			band(skirt, 0.05, 0.008, gloss('#c0392b'), D, 0.002),
			turned(cape, gloss(TEAL), D),
			band(cape, 0.176, 0.008, gloss('#177068'), D),
			dot(front(cape, D, 0.33, 0, 0.004), 0.009, metal('#d4a64a')),
			// the hood lying back on her shoulders
			piece(sphere(0.06, 14, 8), gloss(TEAL), { at: [0, 0.35, -0.055], scale: [1.1, 0.6, 0.7] }),
			piece(limb([0, 0.335, 0], [0, 0.36, 0.002], 0.034, 0.03, 16), gloss(SKIN)),
			...[-1, 1].map((s) =>
				piece(sphere(0.022, 10, 8), gloss('#3a2a22'), {
					at: [s * 0.032, BASE_H + 0.006, 0.09],
					scale: [1, 0.5, 1.4]
				})
			),
			// left hand holds a carol sheet at her chest
			...arm(
				[-0.068, 0.322, 0],
				[-0.09, 0.27, 0.04],
				[-0.03, 0.28, 0.08],
				0.021,
				gloss(TEAL),
				gloss('#c0392b')
			),
			piece(box(0.06, 0.07, 0.003, 0.001), gloss(WHITE), {
				at: [-0.01, 0.29, 0.09],
				rot: [-0.4, 0.2, 0]
			}),
			// right arm raised, a lantern swinging from the crook of a pole
			...arm([0.068, 0.322, 0], [0.12, 0.36, 0.03], hand, 0.021, gloss(TEAL), gloss('#c0392b')),
			piece(limb([hand[0] - 0.01, hand[1] - 0.08, hand[2]], crook, 0.005, 0.005, 6), WOOD),
			piece(new TorusGeometry(0.03, 0.004, 5, 12, Math.PI), WOOD, {
				at: [crook[0] + 0.03, crook[1], crook[2]]
			}),
			piece(
				limb([lamp[0], lamp[1] + 0.05, lamp[2]], [lamp[0], crook[1], lamp[2]], 0.0015, 0.0015, 4),
				metal(BLACK)
			),
			piece(
				lathe(
					[
						[0, 0],
						[0.026, 0],
						[0.028, 0.012],
						[0.024, 0.016],
						[0, 0.016]
					],
					12
				),
				metal(BLACK),
				{ at: [lamp[0], lamp[1] - 0.04, lamp[2]] }
			),
			piece(new CylinderGeometry(0.02, 0.022, 0.06, 12), gloss('#ffcf6a'), {
				at: [lamp[0], lamp[1] - 0.004, lamp[2]]
			}),
			piece(new SphereGeometry(0.026, 12, 6, 0, TAU, 0, Math.PI / 2), metal(BLACK), {
				at: [lamp[0], lamp[1] + 0.026, lamp[2]]
			}),
			...head(HY, HR, SKIN),
			cap(HY, HR, gloss('#9a3f1c'), 0.3, 0.55, 1.05),
			...[-1, 1].map((s) =>
				piece(sphere(0.02, 10, 8), gloss('#9a3f1c'), {
					at: [s * 0.062, HY - 0.04, -0.005],
					scale: [0.6, 1.6, 0.9]
				})
			),
			// the bobble hat: cream with a red band and a big red pompom
			cap(HY, HR, matte('#efe6d2'), 0.15, 0.4, 1.12, [1, 1.12, 0.97], 0.006),
			piece(new TorusGeometry(HR * 1.08, 0.012, 8, 28), matte('#c0392b'), {
				at: [0, HY + 0.038, -0.004],
				rot: [Math.PI / 2 - 0.15, 0, 0]
			}),
			piece(sphere(0.03, 12, 8), matte('#c0392b'), { at: [0, HY + HR * 1.2 + 0.032, -0.01] })
		],
		{
			skin: SKIN,
			cheek: '#e0705a',
			rosy: 1,
			brow: '#8a3a1a',
			slant: -0.3,
			mouth: 'small',
			lips: '#b83a3a',
			lashes: true,
			freckles: true
		},
		0.11
	);
};

/** Finch, the family doctor: a mustard caped greatcoat, a striped scarf, a tall top hat, a pair of skates dangling at his side. */
const finch = (): Group => {
	const MUSTARD = '#c48a1c';
	const D = 0.86;
	const coat: Profile = [
		[0, 0.14],
		[0.09, 0.14],
		[0.086, 0.2],
		[0.082, 0.28],
		[0.086, 0.36],
		[0.07, 0.43],
		[0.038, 0.448],
		[0, 0.448]
	];
	const cape: Profile = [
		[0, 0.32],
		[0.104, 0.32],
		[0.1, 0.36],
		[0.082, 0.42],
		[0.04, 0.45],
		[0, 0.45]
	];
	const HY = 0.51;
	const HR = 0.07;
	const hand: V3 = [-0.13, 0.25, 0.03];
	return figure(
		MUSTARD,
		[
			...[-1, 1].flatMap((s) => leg(s * 0.034, 0.17, 0.03, gloss('#3a3530'))),
			turned(coat, gloss(MUSTARD), D),
			turned(cape, gloss('#b07a14'), D),
			band(cape, 0.324, 0.007, gloss('#7a5210'), D),
			...[0.18, 0.23, 0.28].map((y) => dot(front(coat, D, y, 0, 0.004), 0.007, gloss('#3a2a10'))),
			// the striped scarf: a collar and a long tail over the shoulder
			piece(limb([0, 0.44, 0], [0, 0.48, 0.002], 0.04, 0.035, 16), matte('#7a1020')),
			...[0, 1, 2, 3, 4].map((i) =>
				piece(box(0.032, 0.026, 0.01, 0.004), matte(i % 2 ? WHITE : '#7a1020'), {
					at: [0.035, 0.42 - i * 0.026, front(coat, D, 0.42 - i * 0.026, 0.035, 0.012)[2]]
				})
			),
			// left hand at his side, a pair of skates hanging from it by their laces
			...arm([-0.092, 0.415, 0], [-0.124, 0.33, 0.0], hand, 0.025, gloss(MUSTARD), gloss(BLACK)),
			piece(limb(hand, [hand[0] - 0.02, hand[1] - 0.06, hand[2]], 0.0015, 0.0015, 4), matte(WHITE)),
			piece(
				limb(hand, [hand[0] + 0.02, hand[1] - 0.06, hand[2] + 0.02], 0.0015, 0.0015, 4),
				matte(WHITE)
			),
			...hangingSkate([hand[0] - 0.02, hand[1] - 0.1, hand[2] - 0.005], 0.3),
			...hangingSkate([hand[0] + 0.022, hand[1] - 0.105, hand[2] + 0.025], -0.4),
			...arm(
				[0.092, 0.415, 0],
				[0.11, 0.335, 0.01],
				[0.1, 0.258, 0.03],
				0.025,
				gloss(MUSTARD),
				gloss(BLACK)
			),
			...head(HY, HR, SKIN),
			cap(HY, HR, gloss('#a8a29a'), 0.5, 0.45, 1.04),
			piece(sphere(0.024, 10, 8), gloss('#a8a29a'), {
				at: [0, HY - 0.03, HR * 0.9],
				scale: [1.6, 0.55, 0.7]
			}),
			// the top hat: the tallest point on the board
			piece(new CylinderGeometry(0.09, 0.088, 0.008, 32), gloss(BLACK), {
				at: [0, HY + 0.055, -0.004],
				rot: [-0.1, 0, 0]
			}),
			piece(new CylinderGeometry(0.058, 0.054, 0.16, 28), gloss(BLACK), {
				at: [0, HY + 0.14, -0.012],
				rot: [-0.1, 0, 0]
			}),
			piece(new CylinderGeometry(0.0555, 0.0555, 0.022, 28), gloss('#7a1020'), {
				at: [0, HY + 0.075, -0.006],
				rot: [-0.1, 0, 0]
			}),
			...holly([0.045, HY + 0.08, 0.03], 1)
		],
		{
			skin: SKIN,
			cheek: '#d9705a',
			rosy: 0.8,
			brow: '#8a847c',
			slant: 0.3,
			mouth: 'none',
			lips: '#8a3a32'
		},
		0.115
	);
};

/** Bramble, the housekeeper: short and round, a green quilted coat, a knitted bonnet, a big holly wreath held across her front. */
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
	const w: V3 = [0, 0.27, 0.2];
	const KNIT = '#b8141c';
	return figure(
		GREEN,
		[
			turned(skirt, gloss(GREEN), D),
			...[0.08, 0.14, 0.2, 0.25].map((y) => band(skirt, y, 0.006, gloss('#2c6a32'), D)),
			turned(bodice, gloss(GREEN), D),
			band(bodice, 0.29, 0.01, matte(FUR), D, 0.003),
			piece(limb([0, 0.36, 0], [0, 0.39, 0.002], 0.04, 0.036, 16), matte(KNIT)),
			// both hands hold the wreath, flat across her front
			...[-1, 1].flatMap((s) =>
				arm(
					[s * 0.1, 0.345, 0],
					[s * 0.13, 0.29, 0.05],
					[s * 0.09, w[1] + 0.01, w[2] - 0.01],
					0.03,
					gloss(GREEN),
					matte(KNIT)
				)
			),
			piece(new TorusGeometry(0.1, 0.026, 8, 24), matte(HOLLY), {
				at: w,
				rot: [Math.PI / 2 - 0.25, 0, 0]
			}),
			...Array.from({ length: 10 }, (_, i) => {
				const a = (i / 10) * TAU;
				return dot(
					[
						w[0] + Math.cos(a) * 0.1,
						w[1] + 0.022 + Math.sin(a) * 0.1 * 0.247,
						w[2] + Math.sin(a) * 0.1 * 0.969
					],
					0.008,
					gloss(BERRY)
				);
			}),
			piece(sphere(0.024, 10, 8), gloss(KNIT), {
				at: [w[0], w[1] + 0.015, w[2] + 0.1],
				scale: [1.8, 0.8, 0.7]
			}),
			...head(HY, HR, SKIN, HS),
			cap(HY, HR, gloss('#7a5a4a'), 0.35, 0.5, 1.06, HS, 0.006),
			// the knitted bonnet, tied under the chin, a white pompom on top
			cap(HY, HR, matte(KNIT), 0.45, 0.5, 1.14, HS, 0.012),
			piece(new TorusGeometry(HR * 1.1, 0.012, 8, 28, Math.PI), matte(WHITE), {
				at: [0, HY, 0.01],
				rot: [0, 0, 0],
				scale: [1.06, 1, 1]
			}),
			...[-1, 1].map((s) =>
				piece(
					limb([s * 0.07, HY - 0.02, 0.02], [s * 0.02, HY - 0.08, 0.05], 0.004, 0.004, 4),
					matte(WHITE)
				)
			),
			piece(sphere(0.034, 12, 8), matte(WHITE), { at: [0, HY + HR * 1.1 + 0.03, -0.03] }),
			...[-1, 1].map((s) =>
				piece(new TorusGeometry(0.02, 0.003, 5, 18), metal('#b0563a'), {
					at: [s * 0.024, HY + 0.004, HR * 0.97]
				})
			)
		],
		{
			skin: SKIN,
			cheek: '#e0503f',
			rosy: 1,
			brow: '#5a3020',
			slant: -0.4,
			mouth: 'grin',
			lips: '#b83a32'
		},
		0.145
	);
};

/** The garden cast, per suspect id. */
export const gardenCast: Record<string, () => Group> = {
	ashby,
	wren,
	pell,
	hartley,
	finch,
	bramble
};
