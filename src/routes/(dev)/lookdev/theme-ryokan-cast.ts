/**
 * SPIKE-010 (throwaway): the six suspects as the people of an autumn inn, on the same turned-figure
 * prototype as the Victorian set (figures.ts: base, turned body, big painted head, two arms, one
 * hand-held prop). Same ids and signature colours; new characters, dressed as themselves, with
 * the columnar, kokeshi-like silhouettes kimono give a turned figure.
 *
 * The silhouette rule carries over, outline for outline, so each still reads from straight above:
 * - Ashby, Mr Ashida the gardener: stocky in a rust-red happi coat, a white headband; a bamboo
 *   carrying pole across his shoulders with a basket of maple leaves at each end (the bar).
 * - Wren, Madam Wakana the okami: slender in a plum kimono with a gold obi, her hair up with a
 *   kanzashi; an open paper umbrella held over her (the widest disc).
 * - Pell, Mr Seki the head clerk: tall and bare-headed in an indigo happi with the inn's white
 *   crest, a lacquer tray of tea held out in front.
 * - Hartley, Miss Hana, a guest: small in a teal yukata patterned with white morning glories, a
 *   red obi bow behind, a round uchiwa fan raised high.
 * - Finch, Master Fujita the travelling poet: an ochre robe and a soft dark hood, a white beard, a
 *   walking staff taller than anyone (the tallest point), a cloth bundle at his side.
 * - Bramble, Mrs Mori the cook: the roundest, a white kappōgi smock over green, a green headscarf,
 *   a long soba rolling pin held across her front.
 */
import { CylinderGeometry, type Group, SphereGeometry, TorusGeometry } from 'three';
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
	SKIN,
	turned,
	WHITE,
	WOOD
} from './figures.ts';

const TAU = Math.PI * 2;
const HAIR = '#1c1614';
const GREY = '#8c8a86';
const SKIN2 = '#f0caa6';
const MAPLE = ['#c0301e', '#d8541e', '#e08a2a'];

/** A small cluster of maple leaves heaped in a basket at `at`. */
const leafHeap = (at: V3): Part[] =>
	[0, 1, 2, 3, 4].map((i) =>
		piece(sphere(0.018, 8, 6), gloss(MAPLE[i % 3]), {
			at: [
				at[0] + Math.cos(i * 1.3) * 0.02,
				at[1] + 0.008 + (i % 2) * 0.006,
				at[2] + Math.sin(i * 1.3) * 0.02
			],
			scale: [1.2, 0.5, 1]
		})
	);

/** Mr Ashida, the gardener: stocky, a rust happi coat, indigo trousers, a white headband, a carrying pole with two baskets of leaves. */
const ashby = (): Group => {
	const RUST = '#b8401e';
	const INDIGO = '#22304e';
	const D = 0.86;
	const coat: Profile = [
		[0, 0.2],
		[0.094, 0.2],
		[0.1, 0.25],
		[0.1, 0.32],
		[0.094, 0.37],
		[0.07, 0.4],
		[0.04, 0.412],
		[0, 0.412]
	];
	const HY = 0.478;
	const HR = 0.074;
	const poleY = 0.425;
	const poleZ = -0.045;
	const ends = [-1, 1].map((s): V3 => [s * 0.2, poleY, poleZ]);
	return figure(
		RUST,
		[
			...[-1, 1].flatMap((s) => leg(s * 0.04, 0.21, 0.033, gloss(INDIGO))),
			turned(coat, gloss(RUST), D),
			band(coat, 0.205, 0.008, gloss('#7a2410'), D),
			// the collar band down the front, in black with white characters' marks
			panel(coat, [0.22, 0.28, 0.34, 0.39, 0.41], 0.12, gloss(BLACK), D, 0.004),
			...[0.25, 0.3, 0.35].map((y) => dot(front(coat, D, y, 0.008, 0.008), 0.005, gloss(WHITE))),
			band(coat, 0.29, 0.009, gloss(INDIGO), D, 0.002),
			piece(limb([0, 0.4, 0], [0, 0.425, 0.002], 0.034, 0.03, 16), gloss(SKIN)),
			// both hands up on the pole behind his neck
			...[-1, 1].flatMap((s) =>
				arm(
					[s * 0.1, 0.38, 0],
					[s * 0.15, 0.37, -0.02],
					[s * 0.14, poleY, poleZ + 0.02],
					0.028,
					gloss(RUST),
					gloss(SKIN)
				)
			),
			// the carrying pole across his shoulders, a basket hung from each end
			piece(limb(ends[0], ends[1], 0.008, 0.008, 8), gloss('#b8a860')),
			...ends.flatMap((e) => [
				piece(limb(e, [e[0], 0.25, e[2]], 0.0025, 0.0025, 4), matte('#6a5030')),
				piece(
					lathe(
						[
							[0, 0],
							[0.032, 0],
							[0.046, 0.06],
							[0.042, 0.062],
							[0.028, 0.006],
							[0, 0.006]
						],
						16
					),
					matte('#a8884a'),
					{ at: [e[0], 0.19, e[2]] }
				),
				...leafHeap([e[0], 0.245, e[2]])
			]),
			...head(HY, HR, SKIN),
			cap(HY, HR, gloss(GREY), 0.4, 0.42, 1.03),
			// the hachimaki: a twisted white band round the brow, tied at the side
			piece(new TorusGeometry(HR * 1.01, 0.009, 6, 28), matte(WHITE), {
				at: [0, HY + 0.03, 0],
				rot: [Math.PI / 2 - 0.12, 0, 0]
			}),
			piece(sphere(0.014, 8, 6), matte(WHITE), { at: [HR * 0.92, HY + 0.04, -0.02] })
		],
		{
			skin: SKIN,
			cheek: '#d9705a',
			rosy: 0.9,
			brow: '#5a5450',
			slant: 0.6,
			mouth: 'flat',
			lips: '#9a4a3a',
			lids: true
		}
	);
};

/** Madam Wakana, the okami: slender, a plum kimono with a white collar and a gold obi, hair up with a kanzashi, an open paper umbrella. */
const wren = (): Group => {
	const PLUM = '#6e3a8e';
	const GOLD = '#d0a248';
	const D = 0.9;
	const robe: Profile = [
		[0, BASE_H],
		[0.078, BASE_H],
		[0.082, 0.06],
		[0.072, 0.2],
		[0.064, 0.27],
		[0.066, 0.33],
		[0.06, 0.38],
		[0.04, 0.4],
		[0, 0.4]
	];
	const HY = 0.462;
	const HR = 0.066;
	const shaft: V3 = [-0.075, 0.34, 0.07];
	const top: V3 = [-0.03, 0.66, 0.0];
	return figure(
		PLUM,
		[
			turned(robe, gloss(PLUM), D),
			// the hem's wadding and a band of maple leaves printed round it
			band(robe, 0.04, 0.008, gloss('#4a2260'), D, 0.002),
			...[-0.05, -0.02, 0.01, 0.04].map((x, i) =>
				dot(front(robe, D, 0.07 + (i % 2) * 0.03, x, 0.003), 0.008, gloss(MAPLE[i % 3]))
			),
			// the overlap of the kimono down the front, the white collar at the neck
			panel(robe, [0.06, 0.15, 0.24, 0.3], 0.05, gloss('#5a2e76'), D, 0.003),
			panel(robe, [0.33, 0.36, 0.385, 0.398], 0.22, gloss(WHITE), D, 0.003),
			// the obi: a wide gold band, a red cord across it
			band(robe, 0.29, 0.028, gloss(GOLD), D, 0.004),
			band(robe, 0.29, 0.005, gloss('#b8281e'), D, 0.03),
			piece(box(0.1, 0.06, 0.04, 0.01), gloss(GOLD), { at: [0, 0.29, -0.07] }),
			piece(limb([0, 0.39, 0], [0, 0.42, 0.002], 0.026, 0.024, 16), gloss(SKIN2)),
			// left hand up on the umbrella's shaft, the right at her waist
			...arm([-0.06, 0.37, 0], [-0.09, 0.3, 0.04], shaft, 0.02, gloss(PLUM), gloss(SKIN2)),
			...arm(
				[0.06, 0.37, 0],
				[0.072, 0.3, 0.04],
				[0.02, 0.29, 0.075],
				0.02,
				gloss(PLUM),
				gloss(SKIN2)
			),
			// the wagasa: a shaft up past her head and an open canopy, the widest disc on the board
			piece(limb(shaft, top, 0.005, 0.005, 6), WOOD),
			piece(
				lathe(
					[
						[0, 0.05],
						[0.06, 0.042],
						[0.13, 0.022],
						[0.18, 0],
						[0.176, -0.004],
						[0, 0.045]
					],
					32
				),
				gloss('#b8281e'),
				{ at: [top[0], top[1] - 0.05, top[2]], rot: [0.12, 0, 0.12] }
			),
			piece(new TorusGeometry(0.06, 0.006, 5, 32), gloss('#f0e6d0'), {
				at: [top[0], top[1] - 0.008, top[2]],
				rot: [Math.PI / 2 + 0.12, 0, 0.12]
			}),
			...head(HY, HR, SKIN2),
			cap(HY, HR, gloss(HAIR), 0.25, 0.55, 1.05),
			// the hair up in a neat bun, a kanzashi pin through it with a red bead
			dot([0, HY + 0.06, -0.05], 0.036, gloss(HAIR)),
			piece(
				limb([-0.05, HY + 0.07, -0.05], [0.06, HY + 0.08, -0.05], 0.003, 0.003, 4),
				metal('#d4a64a')
			),
			dot([0.065, HY + 0.08, -0.05], 0.008, gloss('#c8281e'))
		],
		{
			skin: SKIN2,
			cheek: '#d87a8a',
			rosy: 0.6,
			brow: HAIR,
			slant: -0.4,
			mouth: 'small',
			lips: '#a8283a',
			lashes: true,
			lids: true
		},
		0.105
	);
};

/** Mr Seki, the head clerk: tall and thin, an indigo happi with the inn's white crest, grey trousers, a lacquer tray of tea held out. */
const pell = (): Group => {
	const INDIGO = '#26407a';
	const D = 0.8;
	const coat: Profile = [
		[0, 0.24],
		[0.07, 0.24],
		[0.072, 0.3],
		[0.068, 0.36],
		[0.074, 0.42],
		[0.066, 0.455],
		[0.036, 0.472],
		[0, 0.472]
	];
	const HY = 0.535;
	const HR = 0.066;
	const HS: V3 = [0.95, 1.12, 0.97];
	const tray: V3 = [-0.01, 0.405, 0.13];
	return figure(
		'#2f6fd6',
		[
			...[-1, 1].flatMap((s) => leg(s * 0.03, 0.25, 0.028, gloss('#5a5a62'))),
			turned(coat, gloss(INDIGO), D),
			band(coat, 0.245, 0.007, gloss('#18284e'), D),
			// the collar band and the crest: a white ring on the chest
			panel(coat, [0.26, 0.32, 0.38, 0.44, 0.465], 0.1, gloss(BLACK), D, 0.004),
			piece(new TorusGeometry(0.017, 0.004, 6, 18), gloss(WHITE), {
				at: front(coat, D, 0.4, 0.035, 0.006),
				rot: [0, 0.4, 0]
			}),
			dot(front(coat, D, 0.4, 0.035, 0.008), 0.006, gloss(WHITE)),
			band(coat, 0.33, 0.008, gloss('#18284e'), D, 0.002),
			piece(limb([0, 0.46, 0], [0, 0.49, 0.002], 0.028, 0.026, 16), gloss(SKIN)),
			// left hand holds the tray out; on it a teapot and two cups
			...arm(
				[-0.072, 0.445, 0],
				[-0.094, 0.37, 0.04],
				[-0.04, 0.39, 0.1],
				0.021,
				gloss(INDIGO),
				gloss(SKIN)
			),
			piece(box(0.15, 0.008, 0.11, 0.004), gloss('#17100d'), { at: tray }),
			piece(box(0.154, 0.004, 0.114, 0.002), gloss('#a3261b'), {
				at: [tray[0], tray[1] - 0.004, tray[2]]
			}),
			piece(
				lathe(
					[
						[0, 0],
						[0.018, 0],
						[0.024, 0.016],
						[0.016, 0.03],
						[0, 0.032]
					],
					14
				),
				gloss('#7a4a2e'),
				{ at: [tray[0] - 0.03, tray[1] + 0.004, tray[2]] }
			),
			...[0.025, 0.05].map((dx) =>
				piece(
					lathe(
						[
							[0, 0],
							[0.01, 0],
							[0.012, 0.02],
							[0, 0.02]
						],
						10
					),
					gloss('#d9d2bc'),
					{ at: [tray[0] + dx, tray[1] + 0.004, tray[2] + (dx - 0.04) * 0.8] }
				)
			),
			...arm(
				[0.072, 0.445, 0],
				[0.084, 0.35, 0.0],
				[0.078, 0.268, 0.012],
				0.021,
				gloss(INDIGO),
				gloss(SKIN)
			),
			...head(HY, HR, SKIN, HS),
			cap(HY, HR, gloss(HAIR), 0.15, 0.44, 1.035, HS)
		],
		{
			skin: SKIN,
			cheek: '#d98a7a',
			rosy: 0.45,
			brow: HAIR,
			slant: 0.2,
			mouth: 'flat',
			lips: '#7a3a34',
			lids: true
		}
	);
};

/** Miss Hana, a guest: small, a teal yukata with white morning glories, a red obi bow, hair in a bun, a round fan raised high. */
const hartley = (): Group => {
	const TEAL = '#1f8a86';
	const D = 0.92;
	const robe: Profile = [
		[0, BASE_H],
		[0.07, BASE_H],
		[0.074, 0.05],
		[0.068, 0.17],
		[0.06, 0.23],
		[0.062, 0.28],
		[0.056, 0.32],
		[0.036, 0.342],
		[0, 0.342]
	];
	const HY = 0.405;
	const HR = 0.07;
	const fan: V3 = [0.13, 0.55, 0.06];
	return figure(
		TEAL,
		[
			turned(robe, gloss(TEAL), D),
			// morning glories: white five-petal flowers scattered round the yukata
			...(
				[
					[0.07, -0.04],
					[0.11, 0.035],
					[0.16, -0.02],
					[0.2, 0.04],
					[0.13, -0.06]
				] as [number, number][]
			).flatMap(([y, x]) => [
				dot(front(robe, D, y, x, 0.002), 0.009, gloss(WHITE)),
				dot(front(robe, D, y, x, 0.008), 0.003, gloss('#2a5aa8'))
			]),
			panel(robe, [0.28, 0.31, 0.33, 0.34], 0.18, gloss(WHITE), D, 0.003),
			// the red obi and its bow behind
			band(robe, 0.245, 0.022, gloss('#c8281e'), D, 0.004),
			...[-1, 1].map((s) =>
				piece(sphere(0.03, 12, 8), gloss('#c8281e'), {
					at: [s * 0.03, 0.255, -0.075],
					scale: [1.1, 0.7, 0.5]
				})
			),
			dot([0, 0.25, -0.07], 0.014, gloss('#a01e16')),
			// wooden geta peeping out at the hem
			...[-1, 1].map((s) =>
				piece(box(0.03, 0.012, 0.05, 0.003), WOOD, { at: [s * 0.03, BASE_H + 0.006, 0.07] })
			),
			piece(limb([0, 0.335, 0], [0, 0.36, 0.002], 0.026, 0.024, 16), gloss(SKIN2)),
			...arm(
				[-0.06, 0.322, 0],
				[-0.074, 0.262, 0.012],
				[-0.068, 0.205, 0.034],
				0.02,
				gloss(TEAL),
				gloss(SKIN2)
			),
			// right arm raised with the uchiwa
			...arm(
				[0.06, 0.322, 0],
				[0.1, 0.38, 0.03],
				[0.11, 0.455, 0.05],
				0.02,
				gloss(TEAL),
				gloss(SKIN2)
			),
			piece(limb([0.11, 0.45, 0.05], fan, 0.004, 0.004, 6), WOOD),
			piece(new CylinderGeometry(0.06, 0.06, 0.006, 28), gloss('#f2ecdc'), {
				at: [fan[0] + 0.01, fan[1] + 0.055, fan[2]],
				rot: [Math.PI / 2 - 0.5, 0, -0.15]
			}),
			piece(new CylinderGeometry(0.04, 0.04, 0.007, 20), gloss('#2a5aa8'), {
				at: [fan[0] + 0.012, fan[1] + 0.058, fan[2] + 0.006],
				rot: [Math.PI / 2 - 0.5, 0, -0.15]
			}),
			...head(HY, HR, SKIN2),
			cap(HY, HR, gloss(HAIR), 0.3, 0.55, 1.06),
			dot([0, HY + HR * 0.95, -0.02], 0.032, gloss(HAIR)),
			dot([0.02, HY + HR * 1.2, -0.01], 0.01, gloss('#f2a0b0'))
		],
		{
			skin: SKIN2,
			cheek: '#e8707a',
			rosy: 0.9,
			brow: HAIR,
			slant: -0.3,
			mouth: 'smile',
			lips: '#c83a4a',
			lashes: true
		},
		0.1
	);
};

/** Master Fujita, the travelling poet: an ochre robe, a soft dark hood, a white beard, a tall walking staff, a cloth bundle at his side. */
const finch = (): Group => {
	const OCHRE = '#c08a28';
	const DARK = '#7a5418';
	const D = 0.88;
	const robe: Profile = [
		[0, BASE_H],
		[0.084, BASE_H],
		[0.088, 0.06],
		[0.08, 0.2],
		[0.08, 0.3],
		[0.086, 0.38],
		[0.07, 0.43],
		[0.038, 0.448],
		[0, 0.448]
	];
	const HY = 0.51;
	const HR = 0.07;
	const staffTop: V3 = [0.13, 0.78, 0.05];
	const bundle: V3 = [-0.12, 0.215, 0.02];
	return figure(
		'#e0a21c',
		[
			turned(robe, gloss(OCHRE), D),
			band(robe, 0.04, 0.008, gloss(DARK), D, 0.002),
			panel(robe, [0.06, 0.2, 0.32, 0.42, 0.445], 0.06, gloss(DARK), D, 0.003),
			// a dark sash and the poet's brush case tucked in it
			band(robe, 0.27, 0.014, gloss('#3a2a1a'), D, 0.003),
			piece(
				limb(front(robe, D, 0.26, 0.03, 0.01), front(robe, D, 0.33, 0.05, 0.014), 0.006, 0.006, 6),
				gloss('#17100d')
			),
			piece(limb([0, 0.44, 0], [0, 0.47, 0.002], 0.03, 0.028, 16), gloss(SKIN)),
			// left hand carries the bundle at his side
			...arm(
				[-0.086, 0.415, 0],
				[-0.108, 0.335, 0.0],
				[-0.118, 0.262, 0.02],
				0.024,
				gloss(OCHRE),
				gloss(SKIN)
			),
			piece(sphere(0.05, 14, 10), matte('#3a5a7a'), { at: bundle, scale: [0.75, 0.9, 1.1] }),
			piece(sphere(0.016, 8, 6), matte('#3a5a7a'), {
				at: [bundle[0], bundle[1] + 0.05, bundle[2]],
				scale: [1, 0.6, 1.6]
			}),
			// right hand on the staff, which rises well above his hood: the tallest point on the board
			...arm(
				[0.086, 0.415, 0],
				[0.11, 0.34, 0.03],
				[0.125, 0.36, 0.055],
				0.024,
				gloss(OCHRE),
				gloss(SKIN)
			),
			piece(limb([0.13, BASE_H, 0.05], staffTop, 0.01, 0.009, 8), gloss('#6a4a2a')),
			piece(sphere(0.012, 10, 8), WOOD, { at: staffTop }),
			piece(new TorusGeometry(0.01, 0.003, 4, 12), metal('#d4a64a'), {
				at: [staffTop[0], staffTop[1] - 0.03, staffTop[2]]
			}),
			...head(HY, HR, SKIN),
			// a white beard and moustache
			piece(sphere(0.04, 12, 8), gloss('#ece8e0'), {
				at: [0, HY - 0.05, HR * 0.6],
				scale: [0.9, 1.2, 0.6]
			}),
			...[-1, 1].map((s) =>
				piece(sphere(0.016, 8, 6), gloss('#ece8e0'), {
					at: [s * 0.018, HY - 0.03, HR * 0.9],
					rot: [0, 0, s * -0.4],
					scale: [1.5, 0.6, 0.7]
				})
			),
			// the soft hood (zukin): a rounded dark cap with a fold at the back
			cap(HY, HR, gloss('#2a2630'), 0.35, 0.5, 1.12, [1, 1.12, 1.05], 0.01),
			piece(new SphereGeometry(0.04, 12, 8, 0, TAU, 0, Math.PI / 2), gloss('#2a2630'), {
				at: [0, HY + HR * 1.1, -0.02],
				scale: [1.2, 0.7, 1]
			})
		],
		{
			skin: SKIN,
			cheek: '#d9705a',
			rosy: 0.6,
			brow: '#e0dcd4',
			slant: -0.5,
			mouth: 'none',
			lips: '#8a3a32',
			lids: true
		}
	);
};

/** Mrs Mori, the cook: short and round, a white kappōgi smock over a green kimono, a green headscarf, a soba rolling pin across her front. */
const bramble = (): Group => {
	const GREEN = '#3a7c40';
	const D = 0.95;
	const skirt: Profile = [
		[0, BASE_H],
		[0.1, BASE_H],
		[0.104, 0.05],
		[0.11, 0.1],
		[0, 0.1]
	];
	const smock: Profile = [
		[0, 0.09],
		[0.118, 0.09],
		[0.132, 0.15],
		[0.128, 0.22],
		[0.112, 0.28],
		[0.09, 0.32],
		[0.06, 0.352],
		[0, 0.352]
	];
	const HY = 0.418;
	const HR = 0.076;
	const HS: V3 = [1.06, 1, 0.98];
	const pin = 0.25;
	return figure(
		'#4caf50',
		[
			turned(skirt, gloss(GREEN), D),
			turned(smock, gloss('#f4f0e6'), D),
			band(smock, 0.095, 0.006, gloss('#e0dccc'), D, 0.001),
			// the green kimono collar showing at the neck, a tie at the back
			panel(smock, [0.31, 0.33, 0.345], 0.2, gloss(GREEN), D, 0.003),
			piece(limb([0, 0.345, 0], [0, 0.365, 0.002], 0.05, 0.044, 16), gloss(SKIN)),
			...[-1, 1].flatMap((s) =>
				arm(
					[s * 0.1, 0.33, 0],
					[s * 0.125, 0.27, 0.05],
					[s * 0.075, pin, 0.12],
					0.03,
					gloss('#f4f0e6'),
					gloss(SKIN)
				)
			),
			// the menbō: a long plain rolling pin across her front
			piece(limb([-0.17, pin, 0.125], [0.17, pin, 0.125], 0.012, 0.012, 12), WOOD),
			...head(HY, HR, SKIN, HS),
			cap(HY, HR, gloss('#4a3a30'), 0.3, 0.5, 1.04, HS),
			// the headscarf: green, tied at the back of the head
			cap(HY, HR, gloss(GREEN), 0.32, 0.46, 1.12, HS, 0.008),
			piece(sphere(0.018, 8, 6), gloss(GREEN), {
				at: [0, HY + 0.02, -HR * 1.05],
				scale: [1.4, 0.8, 0.8]
			}),
			piece(box(0.02, 0.05, 0.008, 0.003), gloss(GREEN), {
				at: [0.01, HY - 0.015, -HR * 1.05],
				rot: [0.3, 0, 0.2]
			})
		],
		{
			skin: SKIN,
			cheek: '#e0503f',
			rosy: 1,
			brow: '#4a3a30',
			slant: -0.4,
			mouth: 'grin',
			lips: '#b83a32'
		},
		0.14
	);
};

/** The six suspects as the inn's people, by suspect id. */
export const ryokanCast: Record<string, () => Group> = {
	ashby,
	wren,
	pell,
	hartley,
	finch,
	bramble
};
