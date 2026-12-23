/**
 * SPIKE-009 (throwaway): the six suspects as the people of a Victorian court, on the same turned
 * figure prototype as the manor set (figures.ts: base, turned body, big head, two arms, one prop).
 * Ids and signature colours stay (the clue case uses the ids; the base band keeps the colour); the
 * characters are new. Each keeps its outline role, so all six stay apart from straight above:
 * - Ashby, Mr Justice Ashby, the judge (scarlet robe, ermine-white mantle, black sash, white bands):
 *   a full-bottomed wig whose long curled lappets fall over both shoulders: the crescent-wide outline
 *   across his shoulders; stocky; the gavel raised in his hand.
 * - Wren, Lady Wren, the accused (plain dove-grey dress with black mourning bands, a black shawl): a
 *   wide black hat with a veil, the widest disc on the board; slender; a handkerchief in her hands.
 * - Pell, Mr Pell QC, counsel for the Crown (black silk gown over a blue waistcoat, white bands): a
 *   short grey tie-wig (bare-headed and tall from above), a brief in pink tape held well out in front:
 *   the flat slab ahead of him.
 * - Hartley, Miss Hartley, the reporter (teal jacket and skirt, a straw boater with a teal ribbon, a
 *   press card in the band): small, her notebook held up high at her side (the raised point beside
 *   her), a pencil in the other hand.
 * - Finch, Constable Finch, the officer of the court (dark blue tunic with brass buttons, a mustard
 *   duty band on the cuff, white gloves): the tall custodian helmet with its brass star, the tallest
 *   point on the board; a bullseye lantern hanging at his side (a block beside him from above).
 * - Bramble, Mrs Bramble, the clerk of the court (green dress under a short black gown, a lace cap,
 *   round spectacles, a quill behind her ear): the roundest, the court's great ledger held across her
 *   front.
 */
import { CylinderGeometry, type Group, SphereGeometry, TorusGeometry } from 'three';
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
	SKIN,
	turned,
	WHITE
} from './figures.ts';

const TAU = Math.PI * 2;
const WIG = '#ece6da';
const WIG2 = '#d8d0c0';
const SCARLET = '#b82422';
const GOWN = '#16141a';

/** White barrister's bands: two short tabs at the throat, on a front point. */
const bands = (at: V3, s = 1): Part[] =>
	[-1, 1].map((k) =>
		piece(box(0.016 * s, 0.042 * s, 0.004, 0.002), matte(WHITE), {
			at: [at[0] + k * 0.009 * s, at[1] - 0.018 * s, at[2]],
			rot: [0.15, 0, k * 0.05]
		})
	);

/** A column of wig curls falling from `top` to `bottom` at (x, z): stacked squashed balls. */
const curls = (x: number, z: number, top: number, bottom: number, r: number, c = WIG): Part[] => {
	const n = Math.max(2, Math.round((top - bottom) / (r * 1.3)));
	return Array.from({ length: n }, (_, i) =>
		piece(sphere(r, 10, 8), matte(i % 2 ? WIG2 : c), {
			at: [x + (i % 2 ? 0.004 : -0.004) * Math.sign(x), top - (i * (top - bottom)) / (n - 1), z],
			scale: [1, 0.8, 1]
		})
	);
};

/** Mr Justice Ashby: scarlet robe, an ermine mantle, a full-bottomed wig, the gavel raised. */
const ashby = (): Group => {
	const D = 0.88;
	const robe: Profile = [
		[0, BASE_H],
		[0.1, BASE_H],
		[0.104, 0.05],
		[0.096, 0.16],
		[0.092, 0.25],
		[0.1, 0.32],
		[0.096, 0.37],
		[0.076, 0.4],
		[0.038, 0.414],
		[0, 0.414]
	];
	const HY = 0.48;
	const HR = 0.075;
	const grip: V3 = [0.075, 0.36, 0.11];
	return figure(
		SCARLET,
		[
			turned(robe, gloss(SCARLET), D),
			// the ermine-white mantle across the shoulders, black sash, white bands
			band(robe, 0.375, 0.02, matte(WHITE), D, 0.004),
			...[-0.06, -0.02, 0.02, 0.06].map((x) =>
				dot(front(robe, D, 0.375, x, 0.022), 0.004, gloss(BLACK))
			),
			piece(box(0.03, 0.2, 0.01, 0.004), gloss(BLACK), {
				at: front(robe, D, 0.28, 0.02, 0.004),
				rot: [0, 0, 0.5]
			}),
			band(robe, 0.06, 0.009, matte(WHITE), D, 0.002),
			...bands(front(robe, D, 0.4, 0, 0.006)),
			piece(limb([0, 0.4, 0], [0, 0.43, 0.002], 0.04, 0.036, 16), gloss(SKIN)),
			// left arm at rest, white cuff; right hand raises the gavel before his chest
			...arm(
				[-0.1, 0.37, 0],
				[-0.114, 0.29, 0.014],
				[-0.104, 0.22, 0.03],
				0.028,
				gloss(SCARLET),
				gloss(SKIN),
				gloss(SCARLET)
			),
			piece(limb([-0.106, 0.235, 0.028], [-0.105, 0.225, 0.03], 0.03, 0.03, 12), matte(WHITE)),
			...arm([0.1, 0.37, 0], [0.13, 0.31, 0.05], grip, 0.028, gloss(SCARLET), gloss(SKIN)),
			piece(
				limb(
					[grip[0], grip[1] - 0.03, grip[2]],
					[grip[0], grip[1] + 0.07, grip[2] + 0.01],
					0.007,
					0.006,
					8
				),
				gloss('#5a2a14')
			),
			piece(new CylinderGeometry(0.02, 0.02, 0.07, 14), gloss('#5a2a14'), {
				at: [grip[0], grip[1] + 0.085, grip[2] + 0.012],
				rot: [0, 0, Math.PI / 2]
			}),
			...head(HY, HR, SKIN),
			// the full-bottomed wig: a curled crown and long lappets over both shoulders
			cap(HY, HR, matte(WIG), 0.35, 0.58, 1.1),
			...[-1, 1].flatMap((s) => [
				...curls(s * 0.085, 0.0, HY + 0.02, 0.34, 0.03),
				...curls(s * 0.112, 0.03, HY - 0.02, 0.33, 0.027),
				...curls(s * 0.07, -0.05, HY - 0.0, 0.35, 0.028),
				...curls(s * 0.135, 0.01, HY - 0.05, 0.33, 0.027),
				...curls(s * 0.152, -0.015, HY - 0.09, 0.35, 0.022)
			]),
			...curls(0, -0.07, HY + 0.02, 0.37, 0.03)
		],
		{
			skin: SKIN,
			cheek: '#d9604a',
			rosy: 0.8,
			brow: '#e8e3da',
			slant: 0.9,
			mouth: 'flat',
			lips: '#9a3a32',
			lids: true
		}
	);
};

/** Lady Wren, the accused: a plain dove-grey dress, black mourning bands, a wide hat with a veil. */
const wren = (): Group => {
	const GREY = '#8a8494';
	const PLUM = '#6f3a9a';
	const D = 0.95;
	const skirt: Profile = [
		[0, BASE_H],
		[0.114, BASE_H],
		[0.118, 0.045],
		[0.1, 0.12],
		[0.082, 0.19],
		[0.06, 0.24],
		[0.048, 0.265],
		[0, 0.265]
	];
	const bodice: Profile = [
		[0, 0.258],
		[0.048, 0.258],
		[0.052, 0.3],
		[0.06, 0.35],
		[0.056, 0.378],
		[0.036, 0.396],
		[0, 0.396]
	];
	const HY = 0.455;
	const HR = 0.068;
	const hat = HY + 0.05;
	const hands: V3 = [0, 0.27, 0.085];
	return figure(
		PLUM,
		[
			turned(skirt, gloss(GREY), D),
			...[0.05, 0.12].map((y) => band(skirt, y, 0.008, gloss(BLACK), D, 0.002)),
			turned(bodice, gloss(GREY), D),
			// a black shawl crossed over the bodice
			panel(bodice, [0.32, 0.35, 0.375, 0.39], 1.4, gloss(BLACK), D, 0.004),
			piece(limb([0, 0.382, 0], [0, 0.42, 0.002], 0.032, 0.028, 16), matte(BLACK)),
			dot([0, 0.395, 0.032], 0.008, gloss(PLUM)),
			// both hands together in front, a white handkerchief
			...arm(
				[-0.064, 0.368, 0],
				[-0.08, 0.3, 0.04],
				[-0.012, hands[1], hands[2]],
				0.02,
				gloss(GREY),
				gloss(BLACK)
			),
			...arm(
				[0.064, 0.368, 0],
				[0.08, 0.3, 0.04],
				[0.012, hands[1], hands[2]],
				0.02,
				gloss(GREY),
				gloss(BLACK)
			),
			piece(sphere(0.022, 10, 8), matte(WHITE), {
				at: [0.0, hands[1] - 0.02, hands[2] + 0.01],
				scale: [1.2, 1.4, 0.6]
			}),
			...head(HY, HR, '#f3d3bd'),
			cap(HY, HR, gloss('#3a2416'), 0.3, 0.55, 1.05),
			dot([0, HY + 0.015, -0.065], 0.032, gloss('#3a2416')),
			// the wide black hat, its plum band, a short black veil over the brim's front
			piece(new CylinderGeometry(0.178, 0.174, 0.008, 44), gloss(BLACK), {
				at: [0, hat + 0.004, -0.02],
				rot: [-0.45, 0, -0.06]
			}),
			piece(new SphereGeometry(0.055, 20, 8, 0, TAU, 0, Math.PI / 2), gloss(BLACK), {
				at: [0, hat + 0.006, -0.022],
				rot: [-0.45, 0, -0.06],
				scale: [1, 0.85, 1]
			}),
			piece(new TorusGeometry(0.054, 0.007, 6, 28), gloss(PLUM), {
				at: [0, hat + 0.012, -0.022],
				rot: [Math.PI / 2 - 0.45, 0, -0.06]
			}),
			piece(new CylinderGeometry(0.17, 0.17, 0.05, 32, 1, true, -0.9, 1.8), matte('#2a2430'), {
				at: [0, hat - 0.03, 0.0],
				rot: [-0.25, 0, 0]
			})
		],
		{
			skin: '#f3d3bd',
			cheek: '#c87a88',
			rosy: 0.35,
			brow: '#3a2416',
			slant: -0.6,
			mouth: 'small',
			lips: '#8a2a3a',
			lashes: true,
			lids: true
		},
		0.13
	);
};

/** Mr Pell QC: tall, a black silk gown over a blue waistcoat, white bands, a tie-wig, the brief held out. */
const pell = (): Group => {
	const BLUE = '#2b58b0';
	const D = 0.8;
	const gown: Profile = [
		[0, 0.06],
		[0.074, 0.06],
		[0.076, 0.15],
		[0.068, 0.27],
		[0.07, 0.34],
		[0.076, 0.41],
		[0.068, 0.45],
		[0.038, 0.47],
		[0, 0.47]
	];
	const HY = 0.535;
	const HR = 0.066;
	const HS: V3 = [0.95, 1.12, 0.97];
	const brief: V3 = [-0.01, 0.39, 0.13];
	return figure(
		BLUE,
		[
			...[-1, 1].flatMap((s) => leg(s * 0.03, 0.1, 0.026, gloss('#2a2a32'))),
			turned(gown, gloss(GOWN), D),
			// the gown hangs open over a blue waistcoat; the gown's pleated yoke at the back
			panel(gown, [0.3, 0.34, 0.38, 0.42], 0.42, gloss(BLUE), D, 0.004),
			...[0.32, 0.35, 0.38].map((y) => dot(front(gown, D, y, 0, 0.007), 0.005, metal(BRASS))),
			piece(box(0.11, 0.12, 0.016, 0.006), gloss(GOWN), {
				at: [0, 0.38, -0.062],
				rot: [0.12, 0, 0]
			}),
			...bands(front(gown, D, 0.455, 0, 0.008)),
			piece(limb([0, 0.46, 0], [0, 0.49, 0.002], 0.03, 0.028, 16), gloss(SKIN)),
			// left hand holds the brief out before him (a slab in pink tape); right hand on his lapel
			...arm(
				[-0.076, 0.445, 0],
				[-0.1, 0.38, 0.05],
				[-0.05, 0.385, 0.105],
				0.022,
				gloss(GOWN),
				gloss(SKIN)
			),
			piece(box(0.1, 0.022, 0.15, 0.004), matte('#efe6cc'), { at: brief, rot: [0.15, 0.1, 0] }),
			piece(box(0.104, 0.026, 0.012, 0.003), matte('#d86a86'), {
				at: [brief[0], brief[1], brief[2] + 0.01],
				rot: [0.15, 0.1, 0]
			}),
			piece(box(0.012, 0.026, 0.154, 0.003), matte('#d86a86'), {
				at: [brief[0] + 0.02, brief[1], brief[2]],
				rot: [0.15, 0.1, 0]
			}),
			...arm(
				[0.076, 0.445, 0],
				[0.09, 0.37, 0.02],
				[0.04, 0.42, 0.06],
				0.022,
				gloss(GOWN),
				gloss(SKIN)
			),
			...head(HY, HR, SKIN, HS),
			// the tie-wig: a short grey crown, two rolled curls over each ear, a little queue behind
			cap(HY, HR, matte(WIG2), 0.25, 0.46, 1.06, HS),
			...[-1, 1].flatMap((s) =>
				[0, 1].map((k) =>
					piece(new TorusGeometry(0.014, 0.007, 6, 14), matte(WIG), {
						at: [s * 0.066, HY - 0.008 - k * 0.022, -0.012],
						rot: [0, Math.PI / 2, 0]
					})
				)
			),
			piece(limb([0, HY - 0.02, -0.07], [0, HY - 0.07, -0.078], 0.008, 0.006, 8), matte(WIG2)),
			dot([0, HY - 0.072, -0.078], 0.01, gloss(BLACK))
		],
		{
			skin: SKIN,
			cheek: '#d98a7a',
			rosy: 0.3,
			brow: '#2a2a30',
			slant: 0.5,
			mouth: 'flat',
			lips: '#7a3a34',
			lids: true
		}
	);
};

/** Miss Hartley, the reporter: small, a teal jacket and skirt, a boater, her notebook held up high. */
const hartley = (): Group => {
	const TEAL = '#1f8f86';
	const D = 0.92;
	const skirt: Profile = [
		[0, BASE_H],
		[0.098, BASE_H],
		[0.1, 0.045],
		[0.088, 0.13],
		[0.07, 0.2],
		[0.052, 0.245],
		[0, 0.245]
	];
	const jacket: Profile = [
		[0, 0.2],
		[0.064, 0.2],
		[0.058, 0.25],
		[0.058, 0.3],
		[0.056, 0.325],
		[0.04, 0.345],
		[0, 0.345]
	];
	const HY = 0.405;
	const HR = 0.07;
	const pad: V3 = [0.2, 0.5, 0.03];
	return figure(
		TEAL,
		[
			turned(skirt, gloss('#165f5a'), D),
			band(skirt, 0.04, 0.007, gloss(BLACK), D, 0.002),
			turned(jacket, gloss(TEAL), D),
			panel(jacket, [0.27, 0.3, 0.33], 0.4, gloss(WHITE), D, 0.004),
			...[0.24, 0.27].map((y) => dot(front(jacket, D, y, 0, 0.005), 0.0045, gloss(BLACK))),
			piece(limb([0, 0.335, 0], [0, 0.36, 0.002], 0.034, 0.03, 16), gloss(WHITE)),
			dot([0, 0.345, 0.034], 0.007, gloss('#c8302a')),
			// a pencil in the left hand at her side
			...arm(
				[-0.066, 0.322, 0],
				[-0.08, 0.262, 0.02],
				[-0.074, 0.22, 0.05],
				0.02,
				gloss(TEAL),
				gloss(SKIN)
			),
			piece(limb([-0.074, 0.2, 0.058], [-0.07, 0.25, 0.064], 0.0035, 0.003, 6), gloss('#c8a040')),
			// right arm raised high, the notebook open in her hand
			...arm(
				[0.066, 0.322, 0],
				[0.13, 0.37, 0.02],
				[0.185, 0.44, 0.03],
				0.02,
				gloss(TEAL),
				gloss(SKIN)
			),
			piece(box(0.07, 0.09, 0.012, 0.004), gloss('#2a1a12'), { at: pad, rot: [0.2, -0.3, 0.1] }),
			piece(box(0.062, 0.08, 0.004, 0.002), matte('#f4efe0'), {
				at: [pad[0] + 0.004, pad[1], pad[2] + 0.008],
				rot: [0.2, -0.3, 0.1]
			}),
			...head(HY, HR, SKIN),
			cap(HY, HR, gloss('#5a3418'), 0.35, 0.55, 1.06),
			dot([0, HY - 0.01, -0.07], 0.03, gloss('#5a3418')),
			// the boater: a flat straw crown, a teal ribbon, a white press card tucked in the band
			piece(new CylinderGeometry(0.085, 0.085, 0.008, 36), gloss('#e2c47a'), {
				at: [0, HY + 0.062, -0.006],
				rot: [-0.18, 0, 0]
			}),
			piece(new CylinderGeometry(0.056, 0.058, 0.04, 28), gloss('#e2c47a'), {
				at: [0, HY + 0.084, -0.01],
				rot: [-0.18, 0, 0]
			}),
			piece(new CylinderGeometry(0.059, 0.059, 0.014, 28), gloss(TEAL), {
				at: [0, HY + 0.074, -0.009],
				rot: [-0.18, 0, 0]
			}),
			piece(box(0.022, 0.03, 0.003, 0.001), matte(WHITE), {
				at: [0.035, HY + 0.088, 0.04],
				rot: [-0.18, 0.5, 0.1]
			})
		],
		{
			skin: SKIN,
			cheek: '#e0705a',
			rosy: 0.7,
			brow: '#5a3418',
			slant: -0.5,
			mouth: 'smile',
			lips: '#b83a3a',
			lashes: true,
			freckles: true
		},
		0.11
	);
};

/** Constable Finch: a dark blue tunic, brass buttons, a mustard duty band, the custodian helmet, a bullseye lantern. */
const finch = (): Group => {
	const NAVY = '#1c2238';
	const MUSTARD = '#d49a1c';
	const D = 0.86;
	const tunic: Profile = [
		[0, 0.15],
		[0.088, 0.15],
		[0.086, 0.2],
		[0.08, 0.25],
		[0.084, 0.32],
		[0.088, 0.38],
		[0.07, 0.425],
		[0.04, 0.44],
		[0, 0.44]
	];
	const HY = 0.5;
	const HR = 0.07;
	const helmet = HY + 0.02;
	const lantern: V3 = [-0.13, 0.19, 0.03];
	return figure(
		MUSTARD,
		[
			...[-1, 1].flatMap((s) => leg(s * 0.034, 0.17, 0.029, gloss(NAVY))),
			turned(tunic, gloss(NAVY), D),
			band(tunic, 0.2, 0.01, gloss(BLACK), D, 0.002),
			piece(box(0.022, 0.016, 0.008, 0.003), metal(BRASS), { at: front(tunic, D, 0.2, 0, 0.012) }),
			...[0.24, 0.28, 0.32, 0.36, 0.4].map((y) =>
				dot(front(tunic, D, y, 0, 0.005), 0.006, metal(BRASS))
			),
			// the high collar with his number
			piece(limb([0, 0.42, 0], [0, 0.455, 0.002], 0.038, 0.036, 16), gloss(NAVY)),
			piece(box(0.02, 0.012, 0.004, 0.002), metal(BRASS), {
				at: [0.024, 0.44, 0.033],
				rot: [0, 0.5, 0]
			}),
			// left hand holds the bullseye lantern by its handle at his side
			...arm(
				[-0.092, 0.405, 0],
				[-0.114, 0.33, 0.0],
				[-0.128, 0.255, 0.02],
				0.026,
				gloss(NAVY),
				gloss(WHITE)
			),
			piece(limb([-0.128, 0.248, 0.024], [-0.128, 0.258, 0.024], 0.032, 0.032, 12), gloss(MUSTARD)),
			piece(new CylinderGeometry(0.036, 0.036, 0.07, 16), gloss('#3a3a36'), { at: lantern }),
			piece(new CylinderGeometry(0.024, 0.024, 0.012, 16), gloss('#ffe8a0'), {
				at: [lantern[0], lantern[1] + 0.005, lantern[2] + 0.04],
				rot: [Math.PI / 2, 0, 0]
			}),
			piece(new TorusGeometry(0.02, 0.004, 5, 14, Math.PI), gloss('#3a3a36'), {
				at: [lantern[0], lantern[1] + 0.045, lantern[2]],
				rot: [0, Math.PI / 2, 0]
			}),
			...arm(
				[0.092, 0.405, 0],
				[0.108, 0.33, 0.01],
				[0.1, 0.26, 0.03],
				0.026,
				gloss(NAVY),
				gloss(WHITE)
			),
			piece(limb([0.106, 0.33, 0.012], [0.104, 0.31, 0.016], 0.03, 0.03, 12), gloss(MUSTARD)),
			...head(HY, HR, SKIN),
			cap(HY, HR, gloss('#3a2416'), 0.5, 0.45, 1.04),
			// a fine moustache
			...[-1, 1].map((s) =>
				piece(sphere(0.016, 10, 8), gloss('#3a2416'), {
					at: [s * 0.016, HY - 0.03, HR * 0.92],
					rot: [0, 0, s * -0.35],
					scale: [1.5, 0.5, 0.6]
				})
			),
			// the custodian helmet: a tall dome with a rim, a brass star at the front and a rose on top
			piece(
				lathe(
					[
						[0, 0],
						[0.084, 0],
						[0.086, 0.012],
						[0.074, 0.016],
						[0.07, 0.08],
						[0.058, 0.13],
						[0.034, 0.158],
						[0, 0.165]
					],
					28
				),
				gloss('#121420'),
				{ at: [0, helmet, -0.004], rot: [-0.08, 0, 0] }
			),
			piece(sphere(0.016, 10, 8), metal(BRASS), { at: [0, helmet + 0.168, -0.01] }),
			piece(box(0.036, 0.04, 0.006, 0.004), metal(BRASS), {
				at: [0, helmet + 0.07, 0.072],
				rot: [-0.25, 0, Math.PI / 4]
			}),
			piece(new TorusGeometry(0.06, 0.003, 4, 20, Math.PI), metal(BRASS), {
				at: [0, HY - 0.02, 0],
				rot: [0, 0, Math.PI]
			})
		],
		{
			skin: SKIN,
			cheek: '#e07a5a',
			rosy: 0.75,
			brow: '#3a2416',
			slant: 0.4,
			mouth: 'none',
			lips: '#9a4a3a'
		}
	);
};

/** Mrs Bramble, the clerk of the court: the roundest, a green dress, a short black gown, the great ledger. */
const bramble = (): Group => {
	const GREEN = '#3e8a46';
	const D = 0.94;
	const body: Profile = [
		[0, BASE_H],
		[0.11, BASE_H],
		[0.122, 0.06],
		[0.13, 0.13],
		[0.126, 0.2],
		[0.112, 0.27],
		[0.09, 0.32],
		[0.06, 0.35],
		[0, 0.355]
	];
	const HY = 0.42;
	const HR = 0.072;
	const book: V3 = [0, 0.245, 0.135];
	return figure(
		GREEN,
		[
			turned(body, gloss(GREEN), D),
			band(body, 0.06, 0.009, gloss('#2a5a2e'), D, 0.002),
			// a short black gown over the shoulders, a white collar
			panel(body, [0.26, 0.29, 0.32, 0.345], 2.2, gloss(GOWN), D, 0.005),
			piece(limb([0, 0.34, 0], [0, 0.37, 0.002], 0.04, 0.034, 16), matte(WHITE)),
			// both arms hold the court's great ledger across her front
			...arm(
				[-0.098, 0.31, 0],
				[-0.12, 0.25, 0.06],
				[-0.07, 0.25, 0.12],
				0.026,
				gloss(GOWN),
				gloss(SKIN)
			),
			...arm(
				[0.098, 0.31, 0],
				[0.12, 0.25, 0.06],
				[0.07, 0.25, 0.12],
				0.026,
				gloss(GOWN),
				gloss(SKIN)
			),
			piece(box(0.2, 0.11, 0.03, 0.006), gloss('#5a1a12'), { at: book, rot: [0.2, 0, 0] }),
			piece(box(0.19, 0.1, 0.034, 0.004), matte('#efe6cc'), {
				at: [book[0], book[1], book[2] - 0.002],
				rot: [0.2, 0, 0]
			}),
			...[-1, 1].map((s) =>
				piece(box(0.024, 0.024, 0.036, 0.003), metal(BRASS), {
					at: [s * 0.09, book[1] + 0.046, book[2] + 0.002],
					rot: [0.2, 0, 0]
				})
			),
			...head(HY, HR, SKIN),
			cap(HY, HR, gloss('#a8a29a'), 0.3, 0.55, 1.07),
			dot([0, HY + 0.03, -0.06], 0.036, gloss('#a8a29a')),
			// the lace cap, the round spectacles, the quill behind her ear
			cap(HY, HR, matte(WHITE), 0.5, 0.26, 1.13, [1, 1.04, 0.97], 0.006),
			...[-1, 1].map((s) =>
				piece(new TorusGeometry(0.02, 0.003, 5, 18), metal(BRASS), {
					at: [s * 0.026, HY + 0.004, HR * 0.96]
				})
			),
			piece(
				limb([0.06, HY + 0.02, 0.01], [0.09, HY + 0.13, -0.05], 0.003, 0.002, 6),
				matte('#f4efe4')
			),
			piece(sphere(0.016, 8, 6), matte('#f4efe4'), {
				at: [0.082, HY + 0.1, -0.035],
				rot: [0.5, 0, -0.3],
				scale: [0.4, 2.2, 0.6]
			})
		],
		{
			skin: SKIN,
			cheek: '#e0705a',
			rosy: 0.9,
			brow: '#8a8478',
			slant: -0.2,
			mouth: 'smile',
			lips: '#b84a3a'
		},
		0.13
	);
};

/** The court's six, by suspect id. */
export const courtCast: Record<string, () => Group> = {
	ashby,
	wren,
	pell,
	hartley,
	finch,
	bramble
};
