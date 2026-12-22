/**
 * SPIKE-002 round 4 (throwaway): the six suspects dressed for Christmas at the lodge, on the same
 * turned-figure prototype as the Victorian set (figures.ts: base, turned body, big painted head,
 * two arms, one hand-held prop). Same ids, names and signature colours; only the dressing changes.
 *
 * The silhouette rule carries over, outline for outline, so each still reads from the front and
 * from straight above: Ashby's fur ushanka (holly in the flap) with its ear flaps tied out is a bar
 * across his shoulders and a snow shovel trails behind his hip; Wren's felt picture hat with a fur
 * crown is the widest disc and she holds a present up by her face; Pell is bare-headed (only
 * earmuffs) and tall, holding a tray of cocoa out in front; Hartley is small in a bobble hat with
 * the carol singers' gold star raised on a pole; Finch's striped stocking cap is the tallest point
 * with a first-aid bag at his side; Bramble is the roundest, in a puffer and a fur hat, with a candy
 * cane held across her front.
 */
import {
	CylinderGeometry,
	ExtrudeGeometry,
	type Group,
	Shape,
	SphereGeometry,
	TorusGeometry,
	Vector2
} from 'three';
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
	SILVER,
	SKIN,
	turned,
	WHITE,
	WOOD
} from './figures.ts';

const TAU = Math.PI * 2;
/** White fur and wool trims. */
const FUR = '#f4efe4';
const HOLLY = '#1f6a3a';
const BERRY = '#c4201c';

/** A rod from a to b in alternating colours, `n` segments (candy canes, striped scarves and caps). */
const stripes = (a: V3, b: V3, r: number, n: number, c1: string, c2: string): Part[] =>
	Array.from({ length: n }, (_, i) => {
		const p = (t: number): V3 => [
			a[0] + (b[0] - a[0]) * t,
			a[1] + (b[1] - a[1]) * t,
			a[2] + (b[2] - a[2]) * t
		];
		return piece(limb(p(i / n), p((i + 1) / n), r, r, 12), gloss(i % 2 ? c2 : c1));
	});

/** A five-pointed star `t` thick in the xy plane (outer radius `R`, inner `r`), centred on the origin. */
const starGeometry = (R: number, r: number, t: number): ExtrudeGeometry => {
	const s = new Shape(
		Array.from({ length: 10 }, (_, i) => {
			const a = Math.PI / 2 + (i / 10) * TAU;
			const k = i % 2 ? r : R;
			return new Vector2(Math.cos(a) * k, Math.sin(a) * k);
		})
	);
	const g = new ExtrudeGeometry(s, { depth: t, bevelEnabled: false });
	g.translate(0, 0, -t / 2);
	return g;
};

/** A cocoa mug with a dollop of cream, standing on `at`. */
const mug = (at: V3, color: string): Part[] => [
	piece(
		lathe(
			[
				[0, 0],
				[0.016, 0],
				[0.018, 0.032],
				[0, 0.032]
			],
			14
		),
		gloss(color),
		{ at }
	),
	piece(sphere(0.012, 10, 6), matte(FUR), {
		at: [at[0], at[1] + 0.033, at[2]],
		scale: [1, 0.7, 1]
	}),
	piece(new TorusGeometry(0.009, 0.003, 4, 10), gloss(color), {
		at: [at[0] + 0.019, at[1] + 0.017, at[2]]
	})
];

/** Colonel Ashby: stocky, red parka with fur hem and a belt, navy trousers, mittens, white walrus moustache, fur ushanka with flaps tied out, a snow shovel. */
const ashby = (): Group => {
	const RED = '#c4352a';
	const DARK = '#8e2219';
	const NAVY = '#1d2440';
	const BROWN = '#6b4a30';
	const D = 0.85;
	const coat: Profile = [
		[0, 0.17],
		[0.092, 0.17],
		[0.1, 0.2],
		[0.096, 0.25],
		[0.104, 0.31],
		[0.098, 0.36],
		[0.078, 0.395],
		[0.04, 0.412],
		[0, 0.412]
	];
	const HY = 0.48;
	const HR = 0.075;
	return figure(
		RED,
		[
			...[-1, 1].flatMap((s) => leg(s * 0.038, 0.2, 0.032, gloss(NAVY))),
			turned(coat, gloss(RED), D),
			band(coat, 0.18, 0.013, matte(FUR), D, 0.002),
			...[0.225, 0.31, 0.345].map((y) => band(coat, y, 0.004, gloss(DARK), D)),
			band(coat, 0.265, 0.009, gloss('#2a1a12'), D),
			piece(box(0.026, 0.022, 0.008, 0.003), metal(BRASS), { at: front(coat, D, 0.265, 0, 0.01) }),
			// toggles down the front
			...[0.29, 0.32, 0.35, 0.38].map((y) =>
				piece(box(0.022, 0.008, 0.008, 0.003), WOOD, { at: front(coat, D, y, 0, 0.004) })
			),
			piece(limb([0, 0.385, 0], [0, 0.43, 0.002], 0.05, 0.042, 16), matte(FUR)),
			...arm(
				[-0.104, 0.37, 0],
				[-0.116, 0.29, 0.012],
				[-0.108, 0.22, 0.03],
				0.029,
				gloss(RED),
				gloss(NAVY)
			),
			// right mitten on the shovel's grip; the shaft runs back and down past the hip
			...arm(
				[0.104, 0.37, 0],
				[0.126, 0.29, 0.0],
				[0.114, 0.235, 0.04],
				0.029,
				gloss(RED),
				gloss(NAVY)
			),
			piece(new TorusGeometry(0.018, 0.004, 5, 12, Math.PI), gloss('#3a2a1a'), {
				at: [0.12, 0.25, 0.045],
				rot: [0, Math.PI / 2, 0]
			}),
			piece(limb([0.12, 0.25, 0.045], [0.2, 0.075, -0.15], 0.007, 0.007, 8), WOOD),
			piece(box(0.1, 0.006, 0.09, 0.003), metal('#aab4bf'), {
				at: [0.215, 0.05, -0.19],
				rot: [-0.45, 0.4, 0]
			}),
			...head(HY, HR, SKIN),
			cap(HY, HR, gloss('#e9e5dc'), 0.55, 0.42, 1.04),
			...[-1, 1].map((s) =>
				piece(sphere(0.022, 10, 8), gloss('#f3f0ea'), {
					at: [s * 0.02, HY - 0.032, HR * 0.9],
					rot: [0, 0, s * -0.45],
					scale: [1.6, 0.6, 0.7]
				})
			),
			// the ushanka: fur crown, a leather top, the front flap turned up, the ear flaps tied out
			// sideways: a bar across his shoulders from above, the widest thing about him
			piece(new SphereGeometry(0.086, 24, 10, 0, TAU, 0, Math.PI / 2), matte(BROWN), {
				at: [0, HY + 0.01, -0.004],
				scale: [1.05, 0.95, 1.02]
			}),
			piece(new SphereGeometry(0.072, 20, 8, 0, TAU, 0, Math.PI / 2), gloss('#3a2418'), {
				at: [0, HY + 0.03, -0.004]
			}),
			piece(box(0.13, 0.05, 0.022, 0.01), matte(BROWN), {
				at: [0, HY + 0.065, 0.078],
				rot: [-0.35, 0, 0]
			}),
			...[-1, 1].map((s) =>
				piece(box(0.11, 0.018, 0.08, 0.008), matte(BROWN), {
					at: [s * 0.13, HY + 0.035, -0.004],
					rot: [0, 0, s * 0.3]
				})
			),
			piece(box(0.022, 0.022, 0.006, 0.002), metal(BRASS), {
				at: [0, HY + 0.075, 0.092],
				rot: [-0.35, 0, Math.PI / 4]
			}),
			// a sprig of holly tucked into the flap
			...[0, 1].map((i) =>
				piece(sphere(0.022, 10, 6), gloss(HOLLY), {
					at: [0.035 + i * 0.016, HY + 0.08, 0.086],
					rot: [0.3, 0, 0.5 - i * 1.1],
					scale: [1.5, 0.55, 0.25]
				})
			),
			...[0, 1, 2].map((i) =>
				dot([0.03 + (i % 2) * 0.01, HY + 0.07 + i * 0.006, 0.096], 0.008, gloss(BERRY))
			)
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

/** Lady Wren: slender, a purple skating coat to the floor with fur hem and placket, a fur stole, a wide felt picture hat with a fur crown and holly, a present held up by her face. */
const wren = (): Group => {
	const PURPLE = '#6f3a9a';
	const PLUM = '#3a1f52';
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
	const gift: V3 = [-0.085, 0.405, 0.1];
	return figure(
		PURPLE,
		[
			turned(skirt, gloss(PURPLE), D),
			band(skirt, 0.05, 0.016, matte(FUR), D, 0.003),
			panel(skirt, [0.045, 0.1, 0.17, 0.23, 0.262], 0.16, matte(FUR), D, 0.004),
			turned(bodice, gloss(PURPLE), D),
			...[0.3, 0.33].map((y) => dot(front(bodice, D, y, 0, 0.004), 0.007, metal(BRASS))),
			// the fur stole
			piece(new TorusGeometry(0.05, 0.022, 8, 24), matte(FUR), {
				at: [0, 0.385, 0],
				rot: [Math.PI / 2, 0, 0]
			}),
			piece(limb([0, 0.38, 0], [0, 0.42, 0.002], 0.032, 0.028, 16), gloss('#f3d3bd')),
			// left hand holds the present up by her face
			...arm(
				[-0.066, 0.368, 0],
				[-0.092, 0.3, 0.05],
				[-0.075, 0.375, 0.085],
				0.021,
				gloss(PURPLE),
				gloss(BLACK)
			),
			piece(box(0.07, 0.06, 0.07, 0.004), gloss('#c9a24a'), { at: gift, rot: [0, 0.4, 0.1] }),
			piece(box(0.074, 0.064, 0.014, 0.003), gloss(BERRY), { at: gift, rot: [0, 0.4, 0.1] }),
			piece(box(0.014, 0.064, 0.074, 0.003), gloss(BERRY), { at: gift, rot: [0, 0.4, 0.1] }),
			...[-1, 1].map((s) =>
				piece(sphere(0.014, 10, 6), gloss(BERRY), {
					at: [gift[0] + s * 0.012, gift[1] + 0.038, gift[2]],
					scale: [1.3, 0.6, 0.8]
				})
			),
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
			// the picture hat: plum felt, the widest disc on the board, a white fur crown, holly
			piece(new CylinderGeometry(0.175, 0.171, 0.008, 44), gloss(PLUM), {
				at: [0, hat + 0.004, -0.03],
				rot: [-0.6, 0, 0.08]
			}),
			piece(new SphereGeometry(0.058, 20, 8, 0, TAU, 0, Math.PI / 2), matte(FUR), {
				at: [0, hat + 0.006, -0.032],
				rot: [-0.6, 0, 0.08],
				scale: [1, 0.85, 1]
			}),
			piece(new TorusGeometry(0.06, 0.012, 6, 28), matte(FUR), {
				at: [0, hat + 0.01, -0.032],
				rot: [Math.PI / 2 - 0.6, 0, 0.08]
			}),
			...[0, 1, 2].map((i) =>
				piece(sphere(0.024, 10, 6), gloss(HOLLY), {
					at: [0.07 + i * 0.012, hat + 0.03, -0.04 - i * 0.018],
					rot: [0.4, 0.5 + i * 0.7, 0],
					scale: [0.5, 0.25, 1.6]
				})
			),
			...[0, 1, 2].map((i) =>
				dot([0.062 + (i % 2) * 0.012, hat + 0.045, -0.05 - i * 0.008], 0.009, gloss(BERRY))
			)
		],
		{
			skin: '#f3d3bd',
			cheek: '#c85a78',
			rosy: 0.7,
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

/** Mr Pell: tall and thin, a black overcoat over a blue Fair Isle jumper, a blue striped scarf, earmuffs on slicked hair, white gloves, a tray of cocoa held out. */
const pell = (): Group => {
	const COAT = '#18181f';
	const BLUE = '#2b58b0';
	const D = 0.8;
	const coat: Profile = [
		[0, 0.18],
		[0.068, 0.18],
		[0.07, 0.27],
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
	return figure(
		BLUE,
		[
			...[-1, 1].flatMap((s) => leg(s * 0.03, 0.21, 0.027, gloss(COAT))),
			turned(coat, gloss(COAT), D),
			panel(coat, [0.3, 0.34, 0.38, 0.41, 0.44], 0.5, gloss(BLUE), D),
			// Fair Isle: two rows of white flecks across the jumper
			...[0.35, 0.39].flatMap((y) =>
				[-0.024, -0.008, 0.008, 0.024].map((x) =>
					dot(front(coat, D, y, x, 0.004), 0.0045, gloss(WHITE))
				)
			),
			...[0.24, 0.28].map((y) => dot(front(coat, D, y, 0.025, 0.004), 0.005, gloss(BLACK))),
			// the scarf: wound round the neck, one striped tail down the front
			piece(new TorusGeometry(0.036, 0.016, 8, 20), gloss(BLUE), {
				at: [0, 0.465, 0],
				rot: [Math.PI / 2, 0, 0]
			}),
			...stripes([0.022, 0.455, 0.05], [0.03, 0.33, 0.062], 0.012, 5, BLUE, WHITE),
			piece(limb([0, 0.46, 0], [0, 0.49, 0.002], 0.03, 0.028, 16), gloss(SKIN)),
			// left hand holds the tray out in front, three mugs of cocoa on it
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
			...mug([tray[0] - 0.03, tray[1] + 0.003, tray[2] - 0.02], BERRY),
			...mug([tray[0] + 0.03, tray[1] + 0.003, tray[2] - 0.025], WHITE),
			...mug([tray[0] + 0.005, tray[1] + 0.003, tray[2] + 0.035], HOLLY),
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
			// earmuffs: two blue puffs on a silver band over the crown
			...[-1, 1].map((s) =>
				piece(sphere(0.026, 12, 8), matte(BLUE), {
					at: [s * 0.064, HY - 0.004, 0],
					scale: [0.65, 1, 1]
				})
			),
			piece(new TorusGeometry(0.07, 0.004, 4, 20, Math.PI), metal(SILVER), {
				at: [0, HY - 0.004, 0],
				scale: [1, 1.18, 1]
			})
		],
		{
			skin: SKIN,
			cheek: '#d98a7a',
			rosy: 0.5,
			brow: '#2a2a30',
			slant: 0.25,
			mouth: 'flat',
			lips: '#7a3a34',
			lids: true
		}
	);
};

/** Miss Hartley: small and young, a teal knitted coat dress flecked with snowflakes, white mittens, auburn plaits, a bobble hat, the carol singers' gold star raised on a pole. */
const hartley = (): Group => {
	const TEAL = '#1f8f86';
	const AUBURN = '#9a3f1c';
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
	const tip: V3 = [0.16, 0.6, 0.07];
	return figure(
		TEAL,
		[
			turned(skirt, gloss(TEAL), D),
			band(skirt, 0.045, 0.01, matte(FUR), D, 0.002),
			// snowflake flecks round the skirt
			...[
				[0.08, -0.05],
				[0.1, 0.03],
				[0.13, -0.01],
				[0.16, 0.035],
				[0.17, -0.035],
				[0.2, 0.005]
			].map(([y, x]) => dot(front(skirt, D, y, x, 0.002), 0.006, gloss(WHITE))),
			turned(bodice, gloss(TEAL), D),
			...[0.27, 0.3].map((y) => dot(front(bodice, D, y, 0, 0.004), 0.006, gloss(WHITE))),
			piece(limb([0, 0.335, 0], [0, 0.36, 0.002], 0.036, 0.03, 16), matte(FUR)),
			...[-1, 1].map((s) =>
				piece(sphere(0.022, 10, 8), gloss('#3a2418'), {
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
				matte(FUR)
			),
			// right arm raised with the carol singers' star on its pole
			...arm(
				[0.068, 0.322, 0],
				[0.112, 0.37, 0.03],
				[0.122, 0.45, 0.05],
				0.021,
				gloss(TEAL),
				matte(FUR)
			),
			piece(limb([0.115, 0.41, 0.048], tip, 0.0065, 0.0055, 8), gloss('#3a2014')),
			// a big gold star tilted back a little (so it shows from above too), red and white ribbons
			piece(starGeometry(0.058, 0.025, 0.012), metal(BRASS), {
				at: [tip[0], tip[1] + 0.045, tip[2]],
				rot: [-0.5, 0, 0]
			}),
			piece(sphere(0.014, 10, 8), gloss('#ffd27a'), {
				at: [tip[0], tip[1] + 0.045, tip[2] + 0.01]
			}),
			...[-1, 1].map((s) =>
				piece(box(0.008, 0.07, 0.003, 0.001), gloss(s < 0 ? BERRY : WHITE), {
					at: [tip[0] + s * 0.01, tip[1] - 0.03, tip[2] + 0.004],
					rot: [0, 0, s * 0.25]
				})
			),
			...head(HY, HR, '#f1c7a5'),
			cap(HY, HR, gloss(AUBURN), 0.35, 0.55, 1.06),
			// plaits with ribbon ends
			...[-1, 1].flatMap((s) => [
				piece(
					limb([s * 0.058, HY - 0.02, -0.02], [s * 0.07, HY - 0.12, 0.0], 0.014, 0.01, 8),
					gloss(AUBURN)
				),
				dot([s * 0.07, HY - 0.125, 0.0], 0.011, gloss(BERRY))
			]),
			// the bobble hat: teal knit, a white turned-up band, a big pompom
			cap(HY, HR, gloss(TEAL), 0.22, 0.46, 1.1, [1, 1.08, 0.97], 0.006),
			piece(new TorusGeometry(0.068, 0.014, 8, 28), matte(FUR), {
				at: [0, HY + 0.03, -0.012],
				rot: [Math.PI / 2 - 0.22, 0, 0]
			}),
			piece(sphere(0.034, 14, 10), matte(FUR), { at: [0, HY + HR * 1.18 + 0.02, -0.022] })
		],
		{
			skin: '#f1c7a5',
			cheek: '#e0705a',
			rosy: 1,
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

/** Dr Finch: a mustard quilted ski coat, a brown scarf, grey mutton chops, spectacles, a tall striped stocking cap with a pompom, a first-aid bag at his side. */
const finch = (): Group => {
	const MUSTARD = '#c48a1c';
	const DARK = '#8a5e10';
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
	const hat = HY + 0.035;
	const capH = 0.22;
	const bag: V3 = [-0.135, 0.198, 0.02];
	return figure(
		MUSTARD,
		[
			...[-1, 1].flatMap((s) => leg(s * 0.032, 0.14, 0.028, gloss('#4a4650'))),
			turned(coat, gloss(MUSTARD), D),
			band(coat, 0.118, 0.008, gloss(DARK), D),
			...[0.18, 0.25, 0.32, 0.39].map((y) => band(coat, y, 0.004, gloss(DARK), D)),
			...[0.28, 0.31, 0.34].map((y) => dot(front(coat, D, y, 0, 0.005), 0.0045, metal(BRASS))),
			// the scarf, tails crossed on the chest
			piece(new TorusGeometry(0.04, 0.015, 8, 20), gloss('#6a3a1e'), {
				at: [0, 0.445, 0],
				rot: [Math.PI / 2, 0, 0]
			}),
			...stripes([-0.012, 0.44, 0.06], [0.02, 0.36, 0.08], 0.011, 4, '#6a3a1e', WHITE),
			piece(limb([0, 0.44, 0], [0, 0.47, 0.002], 0.032, 0.03, 16), gloss(SKIN)),
			// left hand carries the first-aid bag at his side
			...arm(
				[-0.092, 0.415, 0],
				[-0.114, 0.335, 0.0],
				[-0.128, 0.258, 0.02],
				0.025,
				gloss(MUSTARD),
				gloss('#3a2418')
			),
			piece(box(0.06, 0.075, 0.135, 0.012), gloss('#24160f'), { at: bag }),
			piece(new TorusGeometry(0.02, 0.004, 5, 14, Math.PI), gloss('#24160f'), {
				at: [bag[0], 0.236, bag[2]],
				rot: [0, Math.PI / 2, 0]
			}),
			piece(box(0.064, 0.008, 0.02, 0.003), metal(BRASS), { at: [bag[0], 0.228, bag[2]] }),
			// a white cross on the outer face
			piece(box(0.004, 0.044, 0.014, 0.001), gloss(WHITE), {
				at: [bag[0] - 0.031, bag[1], bag[2]]
			}),
			piece(box(0.004, 0.014, 0.044, 0.001), gloss(WHITE), {
				at: [bag[0] - 0.031, bag[1], bag[2]]
			}),
			...arm(
				[0.092, 0.415, 0],
				[0.11, 0.335, 0.03],
				[0.05, 0.33, 0.078],
				0.025,
				gloss(MUSTARD),
				gloss('#3a2418')
			),
			...head(HY, HR, SKIN),
			cap(HY, HR, gloss('#a8a29a'), 0.5, 0.45, 1.04),
			...[-1, 1].map((s) =>
				piece(sphere(0.022, 10, 8), gloss('#a8a29a'), {
					at: [s * 0.06, HY - 0.022, 0.012],
					scale: [0.55, 1.3, 1]
				})
			),
			...[-1, 1].map((s) =>
				piece(new TorusGeometry(0.019, 0.0028, 5, 18), metal(BRASS), {
					at: [s * 0.022, HY + 0.002, HR * 0.95]
				})
			),
			piece(box(0.008, 0.003, 0.003, 0.001), metal(BRASS), { at: [0, HY + 0.008, HR * 0.99] }),
			// the stocking cap: a ribbed brim, then a tall cone in mustard and white rings, a pompom
			// on the tip: the tallest point on the board
			piece(new TorusGeometry(0.07, 0.014, 8, 28), gloss(WHITE), {
				at: [0, hat, -0.004],
				rot: [Math.PI / 2 - 0.08, 0, 0]
			}),
			...Array.from({ length: 6 }, (_, i) => {
				const y0 = (i / 6) * capH;
				const y1 = ((i + 1) / 6) * capH;
				const r = (y: number): number => 0.072 * (1 - y / capH) + 0.008;
				return piece(
					lathe(
						[
							[0, y0],
							[r(y0), y0],
							[r(y1), y1],
							[0, y1]
						],
						20
					),
					gloss(i % 2 ? WHITE : MUSTARD),
					{ at: [0, hat, -0.004], rot: [-0.08, 0, 0] }
				);
			}),
			piece(sphere(0.03, 14, 10), matte(FUR), { at: [0, hat + capH + 0.01, -0.022] })
		],
		{
			skin: SKIN,
			cheek: '#d9705a',
			rosy: 0.8,
			brow: '#8a847c',
			slant: -0.5,
			mouth: 'smile',
			lips: '#8a3a32'
		}
	);
};

/** Mrs Bramble: short and round, a green puffer with quilted bands and a fur hem, red mittens, a puffed fur hat with a pompom, a candy cane held across her front. */
const bramble = (): Group => {
	const GREEN = '#367c3c';
	const DARK = '#245a2a';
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
	return figure(
		GREEN,
		[
			turned(skirt, gloss(GREEN), D),
			band(skirt, 0.05, 0.016, matte(FUR), D, 0.002),
			...[0.1, 0.15, 0.2, 0.245].map((y) => band(skirt, y, 0.007, gloss(DARK), D, 0.001)),
			turned(bodice, gloss(GREEN), D),
			band(bodice, 0.32, 0.007, gloss(DARK), D, 0.001),
			piece(limb([0, 0.355, 0], [0, 0.375, 0.002], 0.06, 0.05, 16), matte(FUR)),
			// fur cuffs, red mittens, both hands on the candy cane
			...[-1, 1].flatMap((s) => [
				...arm(
					[s * 0.1, 0.345, 0],
					[s * 0.125, 0.28, 0.05],
					[s * 0.078, pin, 0.12],
					0.03,
					gloss(GREEN),
					gloss(BERRY)
				),
				piece(new TorusGeometry(0.026, 0.01, 6, 16), matte(FUR), {
					at: [s * 0.09, pin + 0.002, 0.1],
					rot: [Math.PI / 2 - 0.4, s * 0.9, 0]
				})
			]),
			...stripes([-0.16, pin, 0.125], [0.13, pin, 0.125], 0.017, 9, BERRY, WHITE),
			piece(new TorusGeometry(0.03, 0.017, 8, 14, Math.PI), gloss(BERRY), {
				at: [0.16, pin, 0.125]
			}),
			...head(HY, HR, SKIN, HS),
			cap(HY, HR, gloss('#6a5040'), 0.3, 0.5, 1.04, HS),
			// the fur hat: puffed well over the head, a ruff of fur, a green pompom
			cap(HY, HR, matte(FUR), 0.28, 0.5, 1.28, HS, 0.012),
			piece(new TorusGeometry(0.088, 0.018, 8, 32), matte(FUR), {
				at: [0, HY + 0.026, -0.006],
				rot: [Math.PI / 2 - 0.28, 0, 0]
			}),
			piece(sphere(0.03, 12, 8), gloss(GREEN), { at: [0, HY + HR * 1.3 + 0.03, -0.03] })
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

/** The six suspects dressed for the lodge, by suspect id. */
export const snowCast: Record<string, () => Group> = { ashby, wren, pell, hartley, finch, bramble };
