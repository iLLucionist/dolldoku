/**
 * SPIKE-002 round 4 (throwaway): the six suspects as a space station's crew, on the same turned
 * figure prototype as the Victorian set (`figures.ts`: base, turned body, big painted head, two
 * arms, one prop), same names and signature colours, dressed in lacquered flight suits.
 *
 * Silhouettes keep the Victorian set's differences, from the front and from straight above:
 * - Ashby, the commander: stocky; a flared crescent collar behind the head (a crescent across his
 *   shoulders from above) and a peaked cap; a blaster on the hip.
 * - Wren, the envoy: slender gown; a flying-saucer hat, the widest disc on the board, rim lights.
 * - Pell, the steward: tall and thin, bare-headed with a headset; a tablet held out in front.
 * - Hartley, the engineer cadet: small; a big wrench raised high to the side.
 * - Finch, the medic: a domed helmet with a tall antenna mast (the tallest point), a medkit at his side.
 * - Bramble, the cook: the roundest; a puffy cook's cap and a long ladle held across her front.
 */
import { CircleGeometry, CylinderGeometry, type Group, SphereGeometry, TorusGeometry } from 'three';
import { limb, type Profile, sphere, type V3 } from './dolls.ts';
import {
	arm,
	band,
	BASE_H,
	box,
	BRASS,
	BLACK,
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
	WHITE
} from './figures.ts';

const TAU = Math.PI * 2;
const GREY = '#3a3e48';
const GLOVE = '#e8e6e0';
const SCREEN = '#5fd8ff';

/** A belt with a square buckle round a turned body at height y. */
const belt = (pts: Profile, D: number, y: number, c = GREY): Part[] => [
	band(pts, y, 0.008, gloss(c), D, 0.001),
	piece(box(0.024, 0.018, 0.008, 0.003), metal(SILVER), { at: front(pts, D, y, 0, 0.008) })
];

/** Commander Ashby: stocky, red tunic with gold piping, a crescent collar, a peaked cap, a hip blaster. */
const ashby = (): Group => {
	const RED = '#c4352a';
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
	const capY = HY + 0.05;
	return figure(
		RED,
		[
			...[-1, 1].flatMap((s) => leg(s * 0.038, 0.2, 0.032, gloss(GREY))),
			turned(coat, gloss(RED), D),
			band(coat, 0.178, 0.008, gloss(BRASS), D),
			...belt(coat, D, 0.25, BLACK),
			// a gold chevron of rank badges and a diagonal piping across the chest
			...[0.3, 0.325, 0.35].map((y) => dot(front(coat, D, y, -0.035, 0.004), 0.007, metal(BRASS))),
			piece(box(0.012, 0.13, 0.006, 0.003), gloss(BRASS), {
				at: front(coat, D, 0.33, 0.02, 0.003),
				rot: [0, 0, 0.6]
			}),
			piece(limb([0, 0.39, 0], [0, 0.43, 0.002], 0.04, 0.036, 16), gloss(BLACK)),
			// square shoulder boards
			...[-1, 1].map((s) =>
				piece(box(0.07, 0.022, 0.08, 0.008), gloss(BRASS), { at: [s * 0.088, 0.398, 0] })
			),
			// the flared crescent collar behind the head: his outline from above
			piece(
				new CylinderGeometry(0.15, 0.07, 0.11, 28, 1, true, Math.PI / 2, Math.PI),
				gloss(BLACK),
				{
					at: [0, 0.45, -0.01],
					scale: [1.3, 1, 1]
				}
			),
			piece(new TorusGeometry(0.15, 0.006, 5, 28, Math.PI), gloss(BRASS), {
				at: [0, 0.505, -0.01],
				rot: [-Math.PI / 2, 0, 0],
				scale: [1.3, 1, 1]
			}),
			...arm(
				[-0.1, 0.37, 0],
				[-0.118, 0.29, 0.012],
				[-0.1, 0.225, 0.03],
				0.027,
				gloss(RED),
				gloss(GLOVE)
			),
			// right hand resting on the holstered blaster
			...arm(
				[0.1, 0.37, 0],
				[0.124, 0.29, 0.0],
				[0.112, 0.235, 0.035],
				0.027,
				gloss(RED),
				gloss(GLOVE)
			),
			piece(box(0.03, 0.06, 0.05, 0.008), gloss(BLACK), { at: [0.11, 0.2, 0.0] }),
			piece(limb([0.11, 0.215, 0.03], [0.115, 0.215, 0.09], 0.009, 0.007, 8), metal(SILVER)),
			dot([0.115, 0.215, 0.092], 0.008, gloss('#ff5a3a')),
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
			// the peaked cap: a red band, a white crown, a black visor, a gold star
			piece(new CylinderGeometry(0.082, 0.074, 0.03, 28), gloss(RED), { at: [0, capY, 0] }),
			piece(new CylinderGeometry(0.094, 0.082, 0.03, 28), gloss(WHITE), {
				at: [0, capY + 0.03, -0.004],
				rot: [-0.1, 0, 0]
			}),
			piece(new CircleGeometry(0.07, 14, 0, Math.PI), gloss(BLACK), {
				at: [0, capY - 0.012, 0.05],
				rot: [Math.PI / 2 + 0.3, 0, 0]
			}),
			dot([0, capY + 0.005, 0.082], 0.012, metal(BRASS))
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

/** Envoy Wren: slender, a purple gown with silver hoops, a flying-saucer hat with rim lights, a scanner wand raised. */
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
	const hat = HY + 0.055;
	const tilt: V3 = [-0.45, 0, 0.08];
	return figure(
		PURPLE,
		[
			turned(skirt, gloss(PURPLE), D),
			...[0.05, 0.11, 0.17].map((y) => band(skirt, y, 0.007, metal(SILVER), D, 0.002)),
			turned(bodice, gloss(PURPLE), D),
			panel(bodice, [0.3, 0.33, 0.36, 0.38], 0.45, gloss(BLACK), D),
			dot(front(bodice, D, 0.34, 0, 0.006), 0.012, gloss('#ffd84a')),
			// a high silver collar
			piece(limb([0, 0.382, 0], [0, 0.425, 0.002], 0.036, 0.044, 16), metal(SILVER)),
			// left hand raises a little scanner wand by her face
			...arm(
				[-0.066, 0.368, 0],
				[-0.094, 0.3, 0.05],
				[-0.07, 0.385, 0.085],
				0.021,
				gloss(PURPLE),
				gloss(BLACK)
			),
			piece(limb([-0.07, 0.38, 0.085], [-0.075, 0.47, 0.1], 0.005, 0.004, 8), metal(SILVER)),
			dot([-0.075, 0.475, 0.1], 0.016, gloss('#c8f0ff')),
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
			// the saucer: the widest disc on the board, a purple dome, a ring of lights round the rim
			piece(new CylinderGeometry(0.175, 0.165, 0.014, 44), metal(SILVER), {
				at: [0, hat, -0.03],
				rot: tilt
			}),
			piece(new SphereGeometry(0.06, 20, 8, 0, TAU, 0, Math.PI / 2), gloss(PURPLE), {
				at: [0, hat + 0.006, -0.03],
				rot: tilt,
				scale: [1, 0.9, 1]
			}),
			piece(new TorusGeometry(0.06, 0.006, 6, 28), gloss('#ffd84a'), {
				at: [0, hat + 0.006, -0.03],
				rot: [Math.PI / 2 + tilt[0], 0, tilt[2]]
			}),
			...Array.from({ length: 10 }, (_, i) => {
				const a = (i / 10) * TAU;
				// a point on the rim, turned with the brim
				const [x, z] = [Math.cos(a) * 0.165, Math.sin(a) * 0.165];
				const c = Math.cos(tilt[0]);
				const s = Math.sin(tilt[0]);
				return dot(
					[x, hat + 0.004 - z * s, -0.03 + z * c],
					0.009,
					gloss(i % 2 ? '#ffd84a' : WHITE)
				);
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

/** Steward Pell: tall and thin, a navy suit with a blue chest panel, slicked hair, a headset, a tablet held out. */
const pell = (): Group => {
	const COAT = '#1c2030';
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
	const pad: V3 = [-0.02, 0.405, 0.13];
	return figure(
		BLUE,
		[
			...[-1, 1].flatMap((s) => leg(s * 0.03, 0.25, 0.027, gloss(COAT))),
			turned(coat, gloss(COAT), D),
			panel(coat, [0.27, 0.32, 0.37, 0.42, 0.45], 0.5, gloss(BLUE), D),
			...belt(coat, D, 0.29, '#101218'),
			// blue shoulder yokes and a white stand collar
			...[-1, 1].map((s) =>
				piece(sphere(0.03, 12, 8), gloss(BLUE), { at: [s * 0.06, 0.452, 0], scale: [1.2, 0.5, 1] })
			),
			piece(limb([0, 0.455, 0], [0, 0.49, 0.002], 0.032, 0.029, 16), gloss(WHITE)),
			...[0.35, 0.39].map((y) => dot(front(coat, D, y, 0.025, 0.005), 0.006, metal(SILVER))),
			// left hand holds the tablet out flat in front, its screen lit
			...arm(
				[-0.076, 0.445, 0],
				[-0.096, 0.37, 0.04],
				[-0.045, 0.39, 0.1],
				0.022,
				gloss(COAT),
				gloss(WHITE)
			),
			piece(box(0.15, 0.01, 0.105, 0.006), metal(SILVER), { at: pad, rot: [0.15, 0, 0] }),
			piece(box(0.13, 0.004, 0.085, 0.002), gloss(SCREEN), {
				at: [pad[0], pad[1] + 0.006, pad[2] + 0.001],
				rot: [0.15, 0, 0]
			}),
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
			// a headset: band over the crown, an ear cup, a mic boom to the mouth
			piece(new TorusGeometry(0.073, 0.005, 5, 20, Math.PI), metal(SILVER), {
				at: [0, HY + 0.005, 0],
				scale: [1, 1.12, 1]
			}),
			piece(new CylinderGeometry(0.02, 0.02, 0.014, 14), gloss(BLACK), {
				at: [0.072, HY, 0],
				rot: [0, 0, Math.PI / 2]
			}),
			piece(
				limb([0.076, HY - 0.01, 0.01], [0.03, HY - 0.05, 0.065], 0.003, 0.003, 6),
				gloss(BLACK)
			),
			dot([0.028, HY - 0.05, 0.066], 0.007, gloss(BLACK))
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

/** Cadet Hartley: small, a teal tunic dress with a grey tool apron, a bun, a twin-antenna headband, a big wrench raised. */
const hartley = (): Group => {
	const TEAL = '#1f8f86';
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
	const jaw: V3 = [0.19, 0.63, 0.075];
	const pencil = front(skirt, D, 0.15, 0.035, 0.012);
	return figure(
		TEAL,
		[
			turned(skirt, gloss(TEAL), D),
			panel(skirt, [0.06, 0.12, 0.18, 0.235], 0.7, gloss('#8a9098'), D),
			// apron pockets with a screwdriver and a pencil sticking out
			...[-1, 1].map((s) =>
				piece(box(0.04, 0.035, 0.008, 0.003), gloss('#6a7078'), {
					at: front(skirt, D, 0.14, s * 0.035, 0.008)
				})
			),
			piece(
				limb(pencil, [pencil[0] + 0.006, pencil[1] + 0.045, pencil[2]], 0.004, 0.003, 6),
				gloss('#f0c030')
			),
			band(skirt, 0.24, 0.007, gloss(WHITE), D, 0.003),
			turned(bodice, gloss(TEAL), D),
			...belt(bodice, D, 0.255, GREY),
			piece(limb([0, 0.335, 0], [0, 0.36, 0.002], 0.036, 0.03, 16), gloss(WHITE)),
			...[-1, 1].map((s) =>
				piece(sphere(0.022, 10, 8), gloss(BLACK), {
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
			// right arm raised with the wrench, its open jaw high above her head to the side
			...arm([0.068, 0.322, 0], [0.112, 0.37, 0.03], hand, 0.021, gloss(TEAL), gloss(SKIN)),
			piece(limb([0.11, 0.41, 0.046], jaw, 0.009, 0.009, 8), metal(SILVER)),
			piece(new TorusGeometry(0.026, 0.01, 6, 14, Math.PI * 1.35), metal(SILVER), {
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
			// a headband with two little antennae
			piece(new TorusGeometry(0.074, 0.006, 5, 22, Math.PI), gloss(TEAL), {
				at: [0, HY + 0.01, -0.005],
				rot: [-0.2, 0, 0]
			}),
			...[-1, 1].flatMap((s) => [
				piece(
					limb([s * 0.05, HY + 0.055, 0], [s * 0.075, HY + 0.11, 0.01], 0.003, 0.003, 6),
					metal(SILVER)
				),
				dot([s * 0.076, HY + 0.115, 0.01], 0.011, gloss('#ff5a3a'))
			])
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

/** Dr Finch: a mustard flight coat with a red-cross badge, spectacles, a domed helmet with a tall antenna, a medkit at his side. */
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
	const kit: V3 = [-0.14, 0.2, 0.02];
	const CROSS = '#d8302a';
	return figure(
		MUSTARD,
		[
			...[-1, 1].flatMap((s) => leg(s * 0.032, 0.14, 0.028, gloss(GREY))),
			turned(coat, gloss(MUSTARD), D),
			band(coat, 0.118, 0.006, gloss('#7a5210'), D),
			panel(coat, [0.25, 0.3, 0.36, 0.41, 0.44], 0.3, gloss(WHITE), D),
			...belt(coat, D, 0.24, '#5a3a10'),
			// the red cross badge on a white disc
			piece(new CylinderGeometry(0.022, 0.022, 0.004, 18), gloss(WHITE), {
				at: front(coat, D, 0.36, -0.045, 0.004),
				rot: [Math.PI / 2, 0, 0]
			}),
			piece(box(0.026, 0.008, 0.004, 0.001), gloss(CROSS), {
				at: front(coat, D, 0.36, -0.045, 0.008)
			}),
			piece(box(0.008, 0.026, 0.004, 0.001), gloss(CROSS), {
				at: front(coat, D, 0.36, -0.045, 0.008)
			}),
			piece(limb([0, 0.44, 0], [0, 0.47, 0.002], 0.032, 0.03, 16), gloss(WHITE)),
			// left hand carries the medkit at his side
			...arm(
				[-0.092, 0.415, 0],
				[-0.114, 0.335, 0.0],
				[-0.128, 0.258, 0.02],
				0.025,
				gloss(MUSTARD),
				gloss(GLOVE)
			),
			piece(box(0.065, 0.08, 0.14, 0.012), gloss(WHITE), { at: kit }),
			piece(new TorusGeometry(0.02, 0.004, 5, 14, Math.PI), gloss(GREY), {
				at: [kit[0], kit[1] + 0.04, kit[2]],
				rot: [0, Math.PI / 2, 0]
			}),
			...[-1, 1].flatMap((s) => [
				piece(box(0.004, 0.012, 0.05, 0.001), gloss(CROSS), {
					at: [kit[0] + s * 0.034, kit[1], kit[2]]
				}),
				piece(box(0.004, 0.05, 0.012, 0.001), gloss(CROSS), {
					at: [kit[0] + s * 0.034, kit[1], kit[2]]
				})
			]),
			// right hand holds a scanner up at his chest
			...arm(
				[0.092, 0.415, 0],
				[0.11, 0.335, 0.03],
				[0.05, 0.33, 0.078],
				0.025,
				gloss(MUSTARD),
				gloss(GLOVE)
			),
			piece(box(0.035, 0.06, 0.018, 0.005), gloss(GREY), { at: [0.045, 0.36, 0.09] }),
			dot([0.045, 0.375, 0.1], 0.008, gloss('#7af0a0')),
			...head(HY, HR, SKIN),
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
			// the helmet: a white dome with a mustard band, a tall antenna mast: the tallest point on the board
			cap(HY, HR, gloss(WHITE), 0.35, 0.42, 1.16, [1, 1.08, 1], 0.006),
			piece(new TorusGeometry(0.078, 0.008, 6, 28), gloss(MUSTARD), {
				at: [0, HY + 0.028, -0.008],
				rot: [Math.PI / 2 - 0.35, 0, 0]
			}),
			piece(
				limb([0.03, HY + 0.07, -0.02], [0.035, HY + 0.24, -0.025], 0.005, 0.003, 8),
				metal(SILVER)
			),
			dot([0.035, HY + 0.245, -0.025], 0.014, gloss(CROSS)),
			piece(new CylinderGeometry(0.014, 0.018, 0.02, 12), gloss(GREY), {
				at: [0.03, HY + 0.07, -0.02]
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

/** Cook Bramble: short and round, a green galley suit with a big white apron, a puffy cap, a long ladle held across. */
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
	const bowl: V3 = [0.2, pin + 0.005, 0.125];
	return figure(
		GREEN,
		[
			turned(skirt, gloss(GREEN), D),
			panel(skirt, [0.05, 0.12, 0.2, 0.26, 0.29], 0.95, gloss(WHITE), D),
			band(skirt, 0.287, 0.008, metal(SILVER), D, 0.002),
			turned(bodice, gloss(GREEN), D),
			panel(bodice, [0.29, 0.315, 0.34], 0.55, gloss(WHITE), D),
			// rolled sleeves, bare forearms, both hands on the ladle
			...[-1, 1].flatMap((s) => [
				...arm(
					[s * 0.1, 0.345, 0],
					[s * 0.125, 0.28, 0.05],
					[s * 0.078, pin, 0.12],
					0.03,
					gloss(GREEN),
					gloss(SKIN),
					gloss(SKIN)
				),
				piece(new TorusGeometry(0.03, 0.009, 6, 16), gloss(WHITE), {
					at: [s * 0.113, 0.31, 0.025],
					rot: [Math.PI / 2 - 0.4, s * 0.3, 0]
				})
			]),
			// the ladle: a long steel handle across her front, the bowl out past her right hip
			piece(limb([-0.17, pin, 0.125], [0.17, pin, 0.125], 0.008, 0.008, 10), metal(SILVER)),
			dot([-0.172, pin, 0.125], 0.012, gloss('#c8382a')),
			piece(new SphereGeometry(0.042, 16, 8, 0, TAU, Math.PI / 2, Math.PI / 2), metal(SILVER), {
				at: bowl
			}),
			piece(new TorusGeometry(0.042, 0.004, 5, 20), metal(SILVER), {
				at: bowl,
				rot: [Math.PI / 2, 0, 0]
			}),
			...head(HY, HR, SKIN, HS),
			cap(HY, HR, gloss('#6a5040'), 0.3, 0.5, 1.04, HS),
			// the cook's cap: puffed well over the head, a green band, a tiny antenna bead
			cap(HY, HR, matte(WHITE), 0.2, 0.5, 1.32, HS, 0.02),
			piece(new TorusGeometry(0.088, 0.012, 8, 32), gloss(GREEN), {
				at: [0, HY + 0.03, -0.004],
				rot: [Math.PI / 2 - 0.2, 0, 0]
			}),
			piece(limb([0, HY + 0.12, -0.01], [0, HY + 0.16, -0.012], 0.003, 0.003, 6), metal(SILVER)),
			dot([0, HY + 0.165, -0.012], 0.01, gloss('#ffd84a'))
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

/** The crew, per suspect id: same figure prototype, space-station dressing. */
export const crew: Record<string, () => Group> = { ashby, wren, pell, hartley, finch, bramble };
