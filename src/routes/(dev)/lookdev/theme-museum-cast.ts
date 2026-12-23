/**
 * SPIKE-011 (throwaway): the six suspects as the museum's people, on the same turned-figure
 * prototype (figures.ts: base, turned body, big painted head, two arms, one prop). Same ids and
 * signature colours; new characters. The silhouette rule carries over, outline for outline, so all
 * six read apart from straight above:
 * - Major Ashby, the explorer: a scarlet Norfolk jacket, khaki breeches and puttees, a white pith
 *   helmet, and an elephant gun carried across his shoulders: a long bar, the widest line about him.
 * - Lady Wren, the patron: violet silk, a lorgnette raised, a wide hat with ostrich plumes: the
 *   widest disc on the board.
 * - Mr Pell, the curator: tall and bald, a blue frock coat, pince-nez, white side-whiskers, holding
 *   out a glazed specimen drawer of butterflies in front.
 * - Old Hartley, the night watchman: small and stooped in a teal greatcoat with a cape, a peaked cap,
 *   a white beard, his lantern raised high on a crook.
 * - Dr Finch, the Egyptologist: a mustard linen frock coat, spectacles, a tall red tarboosh with a
 *   black tassel (the tallest point), a satchel of finds at his side.
 * - Mrs Bramble, the archaeologist: short and round in a green dust coat and apron, a cream
 *   headscarf with green spots, a long soft brush held across her front.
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
	piece,
	SILVER,
	SKIN,
	turned,
	WHITE,
	WOOD
} from './figures.ts';

const TAU = Math.PI * 2;
const KHAKI = '#c8b48a';

/** Major Ashby: stocky, scarlet Norfolk jacket with a belt, khaki breeches and puttees, a white pith helmet, an elephant gun across his shoulders. */
const ashby = (): Group => {
	const RED = '#c4352a';
	const DARK = '#8e2219';
	const D = 0.85;
	const coat: Profile = [
		[0, 0.17],
		[0.09, 0.17],
		[0.096, 0.2],
		[0.092, 0.25],
		[0.1, 0.31],
		[0.096, 0.36],
		[0.076, 0.395],
		[0.038, 0.412],
		[0, 0.412]
	];
	const HY = 0.48;
	const HR = 0.075;
	const gun: [V3, V3] = [
		[-0.23, 0.425, -0.05],
		[0.25, 0.41, -0.035]
	];
	return figure(
		RED,
		[
			// khaki breeches over brown puttees
			...[-1, 1].flatMap((s) => leg(s * 0.038, 0.2, 0.032, gloss('#7a5a3a'))),
			...[-1, 1].map((s) =>
				piece(limb([s * 0.038, 0.12, 0], [s * 0.038, 0.2, 0], 0.036, 0.04, 12), gloss(KHAKI))
			),
			turned(coat, gloss(RED), D),
			// the Norfolk pleats and belt
			...[-0.04, 0.04].map((x) =>
				piece(box(0.012, 0.2, 0.006, 0.003), gloss(DARK), { at: front(coat, D, 0.29, x, 0.002) })
			),
			band(coat, 0.255, 0.01, gloss('#4a2a14'), D),
			piece(box(0.024, 0.02, 0.008, 0.003), metal(BRASS), { at: front(coat, D, 0.255, 0, 0.01) }),
			...[0.29, 0.33, 0.37].map((y) => dot(front(coat, D, y, 0, 0.004), 0.0065, metal(BRASS))),
			piece(limb([0, 0.39, 0], [0, 0.43, 0.002], 0.04, 0.036, 16), gloss(KHAKI)),
			// both hands up on the gun carried across his shoulders (behind the neck)
			...[-1, 1].flatMap((s) =>
				arm(
					[s * 0.1, 0.37, 0],
					[s * 0.15, 0.36, 0.02],
					[s * 0.14, 0.42, -0.03],
					0.027,
					gloss(RED),
					gloss(SKIN)
				)
			),
			piece(limb(gun[0], gun[1], 0.009, 0.008, 8), metal('#3a3a40')),
			piece(box(0.1, 0.03, 0.022, 0.008), WOOD, { at: [-0.25, 0.42, -0.05], rot: [0, 0, 0.04] }),
			piece(limb([-0.08, 0.418, -0.045], [0.06, 0.414, -0.04], 0.012, 0.012, 8), WOOD),
			...head(HY, HR, SKIN),
			cap(HY, HR, gloss('#a87a4a'), 0.55, 0.42, 1.04),
			// a ginger moustache with waxed points
			...[-1, 1].map((s) =>
				piece(sphere(0.02, 10, 8), gloss('#b8642a'), {
					at: [s * 0.022, HY - 0.03, HR * 0.9],
					rot: [0, 0, s * -0.3],
					scale: [1.8, 0.5, 0.6]
				})
			),
			// the pith helmet: a white dome, a brim long fore and aft, a red pugaree band
			piece(new SphereGeometry(0.084, 24, 10, 0, TAU, 0, Math.PI / 2), gloss('#f2ecdc'), {
				at: [0, HY + 0.03, -0.004],
				scale: [1, 0.95, 1.12]
			}),
			piece(new CylinderGeometry(0.1, 0.104, 0.008, 32), gloss('#e8e0cc'), {
				at: [0, HY + 0.03, -0.004],
				scale: [1, 1, 1.25]
			}),
			piece(new TorusGeometry(0.083, 0.008, 6, 32), gloss(RED), {
				at: [0, HY + 0.042, -0.004],
				rot: [Math.PI / 2, 0, 0],
				scale: [1, 1.12, 1]
			}),
			dot([0, HY + 0.112, -0.004], 0.01, metal(BRASS))
		],
		{
			skin: SKIN,
			cheek: '#d94a3a',
			rosy: 1,
			brow: '#b8642a',
			slant: 0.8,
			mouth: 'none',
			lips: '#9a3a32'
		}
	);
};

/** Lady Wren: slender patron, violet silk with a black lace flounce, a lorgnette raised, a wide hat heaped with ostrich plumes. */
const wren = (): Group => {
	const VIOLET = '#7a3aa8';
	const PLUM = '#3a1f52';
	const D = 0.95;
	const skirt: Profile = [
		[0, BASE_H],
		[0.118, BASE_H],
		[0.122, 0.045],
		[0.106, 0.1],
		[0.086, 0.17],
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
	const glass: V3 = [-0.05, 0.445, 0.085];
	return figure(
		VIOLET,
		[
			turned(skirt, gloss(VIOLET), D),
			band(skirt, 0.05, 0.012, gloss(BLACK), D, 0.003),
			band(skirt, 0.13, 0.008, gloss(BLACK), D, 0.002),
			piece(sphere(0.07, 16, 10), gloss(VIOLET), { at: [0, 0.2, -0.055], scale: [1, 0.85, 1] }),
			turned(bodice, gloss(VIOLET), D),
			panel(bodice, [0.3, 0.33, 0.36, 0.38], 0.35, gloss('#e8dcc8'), D),
			piece(limb([0, 0.382, 0], [0, 0.42, 0.002], 0.032, 0.028, 16), gloss('#f3d3bd')),
			// pearls at the throat
			piece(new TorusGeometry(0.03, 0.005, 5, 20), gloss('#f6f0e4'), {
				at: [0, 0.395, 0.002],
				rot: [Math.PI / 2 - 0.2, 0, 0]
			}),
			// left hand holds the lorgnette up to her eyes
			...arm(
				[-0.066, 0.368, 0],
				[-0.092, 0.31, 0.05],
				[-0.06, 0.41, 0.08],
				0.021,
				gloss(VIOLET),
				gloss(BLACK)
			),
			piece(limb([-0.06, 0.41, 0.08], glass, 0.003, 0.003, 6), metal(BRASS)),
			...[-1, 1].map((s) =>
				piece(new TorusGeometry(0.014, 0.003, 5, 14), metal(BRASS), {
					at: [glass[0] + s * 0.017, glass[1] + 0.006, glass[2] + 0.004]
				})
			),
			...arm(
				[0.066, 0.368, 0],
				[0.084, 0.29, 0.0],
				[0.078, 0.22, 0.03],
				0.021,
				gloss(VIOLET),
				gloss(BLACK)
			),
			...head(HY, HR, '#f3d3bd'),
			cap(HY, HR, gloss('#c9a05a'), 0.3, 0.55, 1.05),
			dot([0, HY + 0.015, -0.065], 0.032, gloss('#c9a05a')),
			// the plumed hat: the widest disc on the board, ostrich plumes curling over it
			piece(new CylinderGeometry(0.178, 0.174, 0.008, 44), gloss(PLUM), {
				at: [0, hat + 0.004, -0.03],
				rot: [-0.55, 0, 0.08]
			}),
			piece(new SphereGeometry(0.055, 20, 8, 0, TAU, 0, Math.PI / 2), gloss(PLUM), {
				at: [0, hat + 0.006, -0.032],
				rot: [-0.55, 0, 0.08],
				scale: [1, 0.8, 1]
			}),
			...[0, 1, 2, 3].map((i) =>
				piece(sphere(0.03, 12, 8), matte(['#f4eee4', '#d8c8e8', '#f4eee4', '#b89ad0'][i]), {
					at: [-0.05 + i * 0.035, hat + 0.05 - i * 0.004, -0.02 - i * 0.02],
					rot: [0.3, 0.9 - i * 0.5, 0.4],
					scale: [0.7, 0.55, 2.1]
				})
			)
		],
		{
			skin: '#f3d3bd',
			cheek: '#c85a78',
			rosy: 0.6,
			brow: '#8a6a3a',
			slant: -0.8,
			mouth: 'small',
			lips: '#9a1f3a',
			lashes: true,
			lids: true
		},
		0.13
	);
};

/** Mr Pell: tall and thin, bald with white side-whiskers, a blue frock coat, pince-nez, a glazed specimen drawer held out in front. */
const pell = (): Group => {
	const BLUE = '#24489a';
	const D = 0.8;
	const coat: Profile = [
		[0, 0.15],
		[0.07, 0.15],
		[0.068, 0.22],
		[0.066, 0.33],
		[0.073, 0.41],
		[0.066, 0.45],
		[0.038, 0.47],
		[0, 0.47]
	];
	const HY = 0.535;
	const HR = 0.066;
	const HS: V3 = [0.95, 1.14, 0.97];
	const tray: V3 = [0, 0.4, 0.13];
	const WINGS = ['#2a6ad0', '#e0802a', '#c8302a', '#f0c83a', '#3a9a6a', '#7a3a9a'];
	return figure(
		BLUE,
		[
			...[-1, 1].flatMap((s) => leg(s * 0.03, 0.18, 0.027, gloss('#4a4650'))),
			turned(coat, gloss(BLUE), D),
			panel(coat, [0.3, 0.34, 0.38, 0.41], 0.5, gloss('#8a8a90'), D),
			panel(coat, [0.405, 0.43, 0.45, 0.465], 0.32, gloss(WHITE), D, 0.004),
			piece(box(0.04, 0.014, 0.01, 0.004), gloss(BLACK), { at: front(coat, D, 0.455, 0, 0.008) }),
			...[0.32, 0.35, 0.38].map((y) => dot(front(coat, D, y, 0, 0.005), 0.005, metal(BRASS))),
			piece(limb([0, 0.46, 0], [0, 0.49, 0.002], 0.03, 0.028, 16), gloss(SKIN)),
			// both hands hold the specimen drawer out in front
			...[-1, 1].flatMap((s) =>
				arm(
					[s * 0.076, 0.445, 0],
					[s * 0.096, 0.37, 0.04],
					[s * 0.06, 0.4, 0.1],
					0.022,
					gloss(BLUE),
					gloss(WHITE)
				)
			),
			piece(box(0.17, 0.022, 0.11, 0.004), WOOD, { at: tray }),
			piece(box(0.155, 0.004, 0.095, 0.002), matte('#ece2c8'), {
				at: [tray[0], tray[1] + 0.011, tray[2]]
			}),
			...WINGS.map((c, i) =>
				piece(sphere(0.012, 8, 6), gloss(c), {
					at: [
						tray[0] - 0.05 + (i % 3) * 0.05,
						tray[1] + 0.014,
						tray[2] - 0.022 + Math.floor(i / 3) * 0.045
					],
					scale: [1.6, 0.25, 1]
				})
			),
			piece(box(0.17, 0.004, 0.11, 0.002), gloss('#d8ecef'), {
				at: [tray[0], tray[1] + 0.02, tray[2]]
			}),
			...head(HY, HR, SKIN, HS),
			// a fringe of white hair round a bald crown, white side-whiskers
			piece(new TorusGeometry(0.058, 0.012, 6, 24, Math.PI * 1.3), gloss('#efece6'), {
				at: [0, HY + 0.012, -0.006],
				rot: [Math.PI / 2, 0, Math.PI * 0.85]
			}),
			...[-1, 1].map((s) =>
				piece(sphere(0.02, 10, 8), gloss('#efece6'), {
					at: [s * 0.058, HY - 0.024, 0.01],
					scale: [0.55, 1.6, 0.9]
				})
			),
			// pince-nez
			...[-1, 1].map((s) =>
				piece(new TorusGeometry(0.014, 0.002, 4, 14), metal(SILVER), {
					at: [s * 0.018, HY + 0.004, HR * 0.97]
				})
			)
		],
		{
			skin: SKIN,
			cheek: '#d98a7a',
			rosy: 0.4,
			brow: '#e0dcd4',
			slant: -0.3,
			mouth: 'flat',
			lips: '#7a3a34',
			lids: true
		}
	);
};

/** Old Hartley: small and stooped, a teal greatcoat with a shoulder cape, a peaked cap, a white beard, his lantern raised high. */
const hartley = (): Group => {
	const TEAL = '#1d7f78';
	const DARK = '#0f4a46';
	const D = 0.9;
	const coat: Profile = [
		[0, BASE_H + 0.03],
		[0.098, BASE_H + 0.03],
		[0.1, 0.08],
		[0.088, 0.17],
		[0.078, 0.25],
		[0.074, 0.3],
		[0.05, 0.335],
		[0, 0.335]
	];
	const cape: Profile = [
		[0, 0.24],
		[0.098, 0.24],
		[0.094, 0.27],
		[0.078, 0.31],
		[0.05, 0.335],
		[0, 0.335]
	];
	const HY = 0.39;
	const HR = 0.068;
	const lamp: V3 = [0.14, 0.6, 0.06];
	return figure(
		TEAL,
		[
			...[-1, 1].map((s) =>
				piece(sphere(0.022, 10, 8), gloss('#1a1310'), {
					at: [s * 0.032, BASE_H + 0.01, 0.085],
					scale: [1, 0.5, 1.4]
				})
			),
			turned(coat, gloss(TEAL), D),
			turned(cape, gloss(DARK), D),
			band(coat, 0.17, 0.008, gloss('#3a2a1a'), D),
			...[0.1, 0.14, 0.2, 0.23].map((y) => dot(front(coat, D, y, 0, 0.004), 0.006, metal(BRASS))),
			// left hand at his side with a rattle-shaped truncheon
			...arm(
				[-0.07, 0.31, 0],
				[-0.09, 0.25, 0.012],
				[-0.085, 0.19, 0.03],
				0.021,
				gloss(DARK),
				gloss(SKIN)
			),
			// right arm raised: the lantern hangs from a crook held up high
			...arm(
				[0.07, 0.31, 0],
				[0.11, 0.36, 0.03],
				[0.12, 0.44, 0.05],
				0.021,
				gloss(DARK),
				gloss(SKIN)
			),
			piece(limb([0.118, 0.42, 0.05], [0.14, 0.66, 0.06], 0.005, 0.005, 6), WOOD),
			piece(new TorusGeometry(0.012, 0.003, 4, 10, Math.PI), metal('#3a3a40'), {
				at: [0.14, 0.66, 0.06]
			}),
			// the lantern: glowing amber panes in a dark iron frame
			piece(box(0.066, 0.075, 0.066, 0.008), gloss('#ffc840'), {
				at: [lamp[0], lamp[1] - 0.045, lamp[2]]
			}),
			...[-1, 1].flatMap((sx) =>
				[-1, 1].map((sz) =>
					piece(box(0.012, 0.08, 0.012, 0.003), metal('#2a2a2e'), {
						at: [lamp[0] + sx * 0.033, lamp[1] - 0.045, lamp[2] + sz * 0.033]
					})
				)
			),
			piece(box(0.074, 0.01, 0.074, 0.003), metal('#2a2a2e'), {
				at: [lamp[0], lamp[1] - 0.085, lamp[2]]
			}),
			piece(
				lathe(
					[
						[0, 0],
						[0.042, 0],
						[0, 0.03]
					],
					10
				),
				metal('#2a2a2e'),
				{
					at: [lamp[0], lamp[1] - 0.01, lamp[2]]
				}
			),
			...head(HY, HR, SKIN),
			// a full white beard
			piece(sphere(0.05, 14, 10), gloss('#efece6'), {
				at: [0, HY - 0.04, 0.03],
				scale: [1, 0.9, 0.75]
			}),
			// the peaked cap: a low crown and a short peak
			piece(new CylinderGeometry(0.066, 0.07, 0.04, 28), gloss('#0f2a30'), {
				at: [0, HY + 0.05, -0.005]
			}),
			piece(new CylinderGeometry(0.068, 0.068, 0.008, 28), gloss('#c9a04a'), {
				at: [0, HY + 0.035, -0.005]
			}),
			piece(box(0.08, 0.006, 0.045, 0.003), gloss(BLACK), {
				at: [0, HY + 0.032, 0.07],
				rot: [0.25, 0, 0]
			})
		],
		{
			skin: SKIN,
			cheek: '#e0705a',
			rosy: 0.9,
			brow: '#efece6',
			slant: 0.4,
			mouth: 'none',
			lips: '#b83a3a',
			lids: true
		},
		0.11
	);
};

/** Dr Finch: a mustard linen frock coat, spectacles, grey whiskers, a tall red tarboosh with a black tassel, a satchel of finds. */
const finch = (): Group => {
	const MUSTARD = '#c8922a';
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
	const fez = HY + 0.04;
	return figure(
		MUSTARD,
		[
			...[-1, 1].flatMap((s) => leg(s * 0.032, 0.14, 0.028, gloss('#e8dcc0'))),
			turned(coat, gloss(MUSTARD), D),
			panel(coat, [0.25, 0.3, 0.36, 0.41], 0.42, gloss('#efe6d0'), D),
			panel(coat, [0.405, 0.43, 0.445], 0.3, gloss(WHITE), D, 0.004),
			piece(box(0.03, 0.018, 0.01, 0.004), gloss('#8a1a1a'), {
				at: front(coat, D, 0.432, 0, 0.008)
			}),
			...[0.28, 0.31, 0.34].map((y) => dot(front(coat, D, y, 0, 0.005), 0.0045, metal(BRASS))),
			piece(limb([0, 0.44, 0], [0, 0.47, 0.002], 0.032, 0.03, 16), gloss(SKIN)),
			// left hand carries the satchel at his side, its strap over the shoulder
			...arm(
				[-0.092, 0.415, 0],
				[-0.114, 0.335, 0.0],
				[-0.128, 0.258, 0.02],
				0.025,
				gloss(MUSTARD),
				gloss(SKIN)
			),
			piece(box(0.05, 0.085, 0.12, 0.014), gloss('#6a3a1a'), { at: [-0.13, 0.2, 0.02] }),
			piece(box(0.052, 0.03, 0.122, 0.01), gloss('#4a2410'), { at: [-0.13, 0.235, 0.02] }),
			piece(limb([-0.128, 0.25, 0.02], [0.05, 0.43, 0.02], 0.005, 0.005, 6), gloss('#4a2410')),
			// right hand holds a little scarab up to look at
			...arm(
				[0.092, 0.415, 0],
				[0.11, 0.335, 0.03],
				[0.05, 0.37, 0.08],
				0.025,
				gloss(MUSTARD),
				gloss(SKIN)
			),
			piece(sphere(0.014, 10, 8), gloss('#2f9a8a'), {
				at: [0.045, 0.39, 0.09],
				scale: [0.8, 0.5, 1.1]
			}),
			...head(HY, HR, SKIN),
			cap(HY, HR, gloss('#a8a29a'), 0.5, 0.42, 1.04),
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
			// the tarboosh: a tall truncated cone, the tallest point on the board, a black tassel
			piece(
				lathe(
					[
						[0, 0],
						[0.066, 0],
						[0.058, 0.08],
						[0.05, 0.15],
						[0, 0.15]
					],
					28
				),
				gloss('#b0201c'),
				{ at: [0, fez, -0.004], rot: [-0.06, 0, 0] }
			),
			piece(
				limb([0, fez + 0.15, -0.01], [-0.045, fez + 0.1, -0.03], 0.004, 0.004, 6),
				gloss(BLACK)
			),
			piece(sphere(0.012, 8, 6), gloss(BLACK), {
				at: [-0.048, fez + 0.085, -0.032],
				scale: [0.8, 1.6, 0.8]
			})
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

/** Mrs Bramble: short and round, a green dust coat and canvas apron, a knotted headscarf, a long soft brush held across her front. */
const bramble = (): Group => {
	const GREEN = '#3f7a3a';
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
	const bar = 0.27;
	return figure(
		GREEN,
		[
			turned(skirt, gloss(GREEN), D),
			panel(skirt, [0.05, 0.12, 0.2, 0.26, 0.29], 0.85, gloss('#d8c8a0'), D),
			// apron pockets with a trowel tucked in
			piece(box(0.05, 0.04, 0.008, 0.004), gloss('#c8b48a'), {
				at: front(skirt, D, 0.16, -0.04, 0.008)
			}),
			piece(box(0.012, 0.06, 0.006, 0.002), metal(SILVER), {
				at: front(skirt, D, 0.19, -0.04, 0.014)
			}),
			band(skirt, 0.287, 0.008, gloss('#d8c8a0'), D, 0.002),
			turned(bodice, gloss(GREEN), D),
			...[-1, 1].flatMap((s) => [
				...arm(
					[s * 0.1, 0.345, 0],
					[s * 0.125, 0.28, 0.05],
					[s * 0.078, bar, 0.12],
					0.03,
					gloss(GREEN),
					gloss(SKIN),
					gloss(GREEN)
				)
			]),
			// the long soft brush: a handle across her front, the bristles to one side
			piece(limb([-0.17, bar, 0.125], [0.14, bar, 0.125], 0.009, 0.009, 10), WOOD),
			piece(box(0.1, 0.06, 0.06, 0.016), matte('#d8c8a0'), { at: [0.19, bar, 0.125] }),
			piece(box(0.016, 0.064, 0.064, 0.004), metal(BRASS), { at: [0.138, bar, 0.125] }),
			...head(HY, HR, SKIN, HS),
			cap(HY, HR, gloss('#8a5a3a'), 0.3, 0.5, 1.04, HS),
			// the headscarf: a dotted kerchief over the crown, knotted at the front
			cap(HY, HR, gloss('#efe6d0'), 0.15, 0.46, 1.16, HS, 0.006),
			piece(sphere(0.022, 10, 8), gloss('#efe6d0'), {
				at: [0.0, HY + 0.07, 0.06],
				scale: [1.4, 0.8, 0.8]
			}),
			...[-1, 1].map((s) =>
				piece(box(0.03, 0.012, 0.008, 0.003), gloss('#efe6d0'), {
					at: [s * 0.03, HY + 0.075, 0.066],
					rot: [0, 0, s * 0.6]
				})
			),
			...[0, 1, 2, 3, 4].map((i) =>
				dot(
					[Math.cos(i * 1.3) * 0.06, HY + 0.05 + (i % 2) * 0.02, Math.sin(i * 1.3) * 0.05 - 0.01],
					0.006,
					matte(GREEN)
				)
			)
		],
		{
			skin: SKIN,
			cheek: '#e0503f',
			rosy: 1,
			brow: '#6a4030',
			slant: -0.4,
			mouth: 'grin',
			lips: '#b83a32',
			freckles: true
		},
		0.145
	);
};

/** The museum's people, per suspect id. */
export const museumCast: Partial<Record<string, () => Group>> = {
	ashby,
	wren,
	pell,
	hartley,
	finch,
	bramble
};
