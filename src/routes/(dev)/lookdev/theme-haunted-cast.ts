/**
 * SPIKE-008 (throwaway): the six suspects as the haunted house's people, on the same turned figure
 * prototype (figures.ts: base, turned body, big head, two arms, one prop). Ids and base-band colours
 * stay (the clue case uses the ids); the characters change. Their faces are old porcelain: pale, a
 * little grey, and each painted face has a hairline crack (drawn onto the face map after building).
 *
 * Silhouette roles kept from the Victorian set, so all six read apart from straight above:
 * - Ashby, the gravedigger: a long spade carried across his shoulders behind his neck, wider than he
 *   is (the bar across, like the bicorne's crescent); a flat cap, a shabby coat, a red neckerchief.
 * - Wren, the widow (the victim): the widest disc, a great black mourning hat with a short veil
 *   over her eyes and a purple ribbon; black bombazine, slender.
 * - Pell, the ghost-hunting professor: tall, bare-headed and bald with white tufts, round
 *   spectacles, a tweed coat; a brass spirit-meter held out in front of him, its antenna up.
 * - Hartley, the governess: small and pale, dove grey with a white collar, her hair in a bun, a
 *   candlestick raised high.
 * - Finch, the undertaker: the tallest, a stovepipe hat with a long crape weeper down his back, a
 *   black frock coat, a lantern hanging at his side.
 * - Bramble, the medium: the roundest, a fringed shawl, a jewelled turban with a plume, big hoops,
 *   a crystal ball cradled in front of her.
 */
import {
	CylinderGeometry,
	type Group,
	type Mesh,
	type MeshPhysicalMaterial,
	SphereGeometry,
	TorusGeometry
} from 'three';
import { limb, type Profile, rng, sphere, type V3 } from './dolls.ts';
import {
	arm,
	band,
	BASE_H,
	BLACK,
	box,
	cap,
	dot,
	type Face,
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
	turned,
	WHITE
} from './figures.ts';

const TAU = Math.PI * 2;
/** Old porcelain skin: pale, a touch grey. */
const PALE = '#eee2d6';
const ASHEN = '#e2dcd4';
const BRASSY = '#c9a04a';

/**
 * Paints a hairline crack over the face map (the map's front is at u = 0.25): a jagged line from the
 * crown down past one eye, with a short branch; seeded, so each doll keeps its own crack.
 */
const crack = (g: Group, seed: number): Group => {
	g.traverse((o) => {
		const m = (o as Mesh).material as MeshPhysicalMaterial | undefined;
		const canvas = m?.map?.image as HTMLCanvasElement | undefined;
		if (!m?.map || !(canvas instanceof HTMLCanvasElement) || canvas.width !== 512) return;
		const c = canvas.getContext('2d')!;
		const r = rng(seed);
		const k = 512 / TAU;
		const side = r() < 0.5 ? -1 : 1;
		let x = 128 + side * (0.12 + r() * 0.2) * k;
		let y = 128 - 0.75 * k;
		c.strokeStyle = 'rgba(60,44,40,0.75)';
		c.lineWidth = 1.6;
		c.beginPath();
		c.moveTo(x, y);
		const pts: [number, number][] = [];
		for (let i = 0; i < 7; i++) {
			x += (r() - 0.5) * 14 + side * 3;
			y += 9 + r() * 8;
			pts.push([x, y]);
			c.lineTo(x, y);
		}
		c.stroke();
		const [bx, by] = pts[3];
		c.lineWidth = 1.1;
		c.beginPath();
		c.moveTo(bx, by);
		c.lineTo(bx + side * (10 + r() * 8), by + 6 + r() * 6);
		c.stroke();
		m.map.needsUpdate = true;
	});
	return g;
};

/** A ghostly face: no rosy cheeks, a grey-violet shadow for cheeks, lids or lashes as given. */
const ghostly = (f: Partial<Face> & Pick<Face, 'brow' | 'mouth' | 'slant'>): Face => ({
	skin: PALE,
	cheek: '#8a7a9a',
	rosy: 0.35,
	lips: '#7a4a52',
	...f
});

/** A pair of round spectacles on the face. */
const specs = (hy: number, hr: number, color: string, r = 0.02) => [
	...[-1, 1].map((s) =>
		piece(new TorusGeometry(r, 0.003, 4, 16), metal(color), {
			at: [s * (r + 0.004), hy + 0.004, hr * 0.98]
		})
	),
	piece(box(0.01, 0.003, 0.003, 0.001), metal(color), { at: [0, hy + 0.008, hr * 1.0] })
];

/** Ashby, the gravedigger: stocky, a shabby brown coat, a red neckerchief, a flat cap, a spade across his shoulders. */
const ashby = (): Group => {
	const RED = '#b8342a';
	const COAT = '#4a3a2a';
	const D = 0.86;
	const coat: Profile = [
		[0, 0.15],
		[0.092, 0.15],
		[0.096, 0.2],
		[0.092, 0.26],
		[0.1, 0.32],
		[0.095, 0.36],
		[0.076, 0.395],
		[0.038, 0.41],
		[0, 0.41]
	];
	const HY = 0.475;
	const HR = 0.074;
	// the spade's shaft behind his neck, across both shoulders; the blade at his left
	const y = 0.43;
	const z = -0.07;
	return crack(
		figure(
			RED,
			[
				...[-1, 1].flatMap((s) => leg(s * 0.042, 0.18, 0.034, gloss('#3a342e'))),
				turned(coat, gloss(COAT), D),
				band(coat, 0.27, 0.011, gloss('#2a2018'), D),
				...[0.2, 0.25, 0.3].map((yy) =>
					dot(front(coat, D, yy, 0.03, 0.004), 0.006, metal('#8a7a5a'))
				),
				// patched elbows and a red neckerchief
				piece(box(0.05, 0.026, 0.02, 0.008), gloss(RED), { at: front(coat, D, 0.39, 0, 0.004) }),
				piece(box(0.024, 0.05, 0.008, 0.004), gloss(RED), {
					at: front(coat, D, 0.355, 0.012, 0.008),
					rot: [0, 0, 0.3]
				}),
				piece(limb([0, 0.39, 0], [0, 0.43, 0.002], 0.036, 0.033, 16), gloss(PALE)),
				// both arms up over the shaft
				...[-1, 1].flatMap((s) =>
					arm(
						[s * 0.1, 0.37, 0],
						[s * 0.155, 0.41, -0.03],
						[s * 0.13, y + 0.01, z],
						0.028,
						gloss(COAT),
						gloss(PALE)
					)
				),
				piece(limb([-0.24, y, z], [0.26, y, z], 0.011, 0.011, 8), gloss('#7a6a52')),
				piece(box(0.012, 0.03, 0.05, 0.004), gloss('#5a4a3a'), { at: [-0.26, y, z] }),
				piece(box(0.09, 0.012, 0.08, 0.004), metal('#7a7a78'), {
					at: [0.31, y - 0.002, z],
					rot: [0, 0, 0.12]
				}),
				...head(HY, HR, PALE),
				// grizzled side hair and stubble, a flat cap with a peak
				cap(HY, HR, gloss('#6a6258'), 0.5, 0.44, 1.03),
				piece(new SphereGeometry(HR * 1.08, 22, 8, 0, TAU, 0, Math.PI * 0.32), gloss('#3a3a32'), {
					at: [0, HY + 0.012, -0.004],
					scale: [1.05, 0.8, 1.05]
				}),
				piece(box(0.1, 0.008, 0.05, 0.004), gloss('#3a3a32'), {
					at: [0, HY + 0.045, HR * 0.9],
					rot: [0.25, 0, 0]
				}),
				piece(sphere(0.03, 10, 8), gloss('#6a6258'), {
					at: [0, HY - 0.05, HR * 0.78],
					scale: [1.6, 0.6, 0.8]
				})
			],
			ghostly({ brow: '#3a342e', slant: 0.6, mouth: 'flat', lids: true, skin: ASHEN })
		),
		11
	);
};

/** Wren, the widow: slender, black mourning dress, the widest black hat with a veil and a purple ribbon. */
const wren = (): Group => {
	const PURPLE = '#7a3fae';
	const BLACKS = '#1a161c';
	const D = 0.94;
	const skirt: Profile = [
		[0, BASE_H],
		[0.088, BASE_H],
		[0.086, 0.07],
		[0.074, 0.15],
		[0.062, 0.21],
		[0, 0.21]
	];
	const bodice: Profile = [
		[0, 0.2],
		[0.064, 0.2],
		[0.058, 0.25],
		[0.064, 0.32],
		[0.06, 0.36],
		[0.04, 0.385],
		[0, 0.385]
	];
	const HY = 0.445;
	const HR = 0.066;
	const hat = HY + 0.045;
	return crack(
		figure(
			PURPLE,
			[
				turned(skirt, gloss(BLACKS), D),
				turned(bodice, gloss(BLACKS), D),
				band(skirt, 0.08, 0.008, gloss('#2e2a30'), D),
				band(bodice, 0.205, 0.008, gloss(PURPLE), D, 0.002),
				// a jet mourning brooch and a high lace collar
				dot(front(bodice, D, 0.33, 0, 0.006), 0.009, gloss('#0a0a0c')),
				piece(limb([0, 0.37, 0], [0, 0.41, 0.002], 0.034, 0.03, 16), matte('#2a2630')),
				...[-1, 1].flatMap((s) =>
					arm(
						[s * 0.066, 0.355, 0],
						[s * 0.08, 0.28, 0.01],
						[s * 0.05, 0.22, 0.05],
						0.019,
						gloss(BLACKS),
						matte('#2a2630')
					)
				),
				// a black lace handkerchief in her clasped hands
				piece(box(0.05, 0.03, 0.01, 0.004), matte('#3a3640'), {
					at: [0, 0.215, 0.07],
					rot: [0.4, 0, 0.2]
				}),
				...head(HY, HR, PALE),
				cap(HY, HR, gloss('#120e12'), 0.15, 0.6, 1.07),
				// the hat: the widest brim, a low crown, a purple ribbon, a veil down over her eyes
				piece(new CylinderGeometry(0.19, 0.185, 0.008, 48), gloss(BLACKS), {
					at: [0, hat, -0.01],
					rot: [-0.12, 0, 0]
				}),
				piece(new SphereGeometry(0.065, 20, 8, 0, TAU, 0, Math.PI / 2), gloss(BLACKS), {
					at: [0, hat + 0.002, -0.012],
					rot: [-0.12, 0, 0],
					scale: [1, 0.7, 1]
				}),
				piece(new TorusGeometry(0.066, 0.009, 6, 28), gloss(PURPLE), {
					at: [0, hat + 0.01, -0.012],
					rot: [Math.PI / 2 - 0.12, 0, 0]
				}),
				piece(
					new CylinderGeometry(0.082, 0.082, 0.05, 24, 1, true, -Math.PI * 0.4, Math.PI * 0.8),
					matte('#2a2430'),
					{ at: [0, hat - 0.03, 0.0] }
				)
			],
			ghostly({
				brow: '#120e12',
				slant: -0.6,
				mouth: 'small',
				lashes: true,
				lids: true,
				lips: '#5a2a4a'
			}),
			0.11
		),
		23
	);
};

/** Pell, the ghost-hunting professor: tall, bald with white tufts, round spectacles, tweed, a spirit-meter held out. */
const pell = (): Group => {
	const BLUE = '#2f6fd6';
	const TWEED = '#5a6270';
	const D = 0.8;
	const coat: Profile = [
		[0, 0.2],
		[0.068, 0.2],
		[0.07, 0.26],
		[0.066, 0.33],
		[0.072, 0.41],
		[0.064, 0.45],
		[0.036, 0.47],
		[0, 0.47]
	];
	const HY = 0.535;
	const HR = 0.068;
	const HS: V3 = [0.95, 1.12, 0.97];
	const meter: V3 = [0.0, 0.4, 0.15];
	return crack(
		figure(
			BLUE,
			[
				...[-1, 1].flatMap((s) => leg(s * 0.03, 0.23, 0.027, gloss('#3a3a40'))),
				turned(coat, gloss(TWEED), D),
				panel(coat, [0.34, 0.39, 0.44, 0.465], 0.3, gloss('#7a6a4a'), D, 0.003),
				panel(coat, [0.41, 0.44, 0.465], 0.14, gloss(WHITE), D, 0.005),
				piece(box(0.03, 0.014, 0.01, 0.004), gloss(BLUE), { at: front(coat, D, 0.452, 0, 0.007) }),
				...[0.3, 0.34, 0.38].map((yy) => dot(front(coat, D, yy, 0.02, 0.004), 0.005, gloss(BLACK))),
				// a watch chain
				piece(new TorusGeometry(0.03, 0.0015, 4, 16, Math.PI), metal(BRASSY), {
					at: front(coat, D, 0.37, 0, 0.004),
					rot: [0, 0, Math.PI]
				}),
				piece(limb([0, 0.46, 0], [0, 0.49, 0.002], 0.03, 0.028, 16), gloss(PALE)),
				...[-1, 1].flatMap((s) =>
					arm(
						[s * 0.078, 0.445, 0],
						[s * 0.096, 0.37, 0.05],
						[s * 0.05, meter[1] + 0.004, meter[2] - 0.03],
						0.022,
						gloss(TWEED),
						gloss(PALE)
					)
				),
				// the spirit-meter: a mahogany box, a brass dial, an antenna with a ball on top
				piece(box(0.13, 0.05, 0.08, 0.008), gloss('#5a2a18'), { at: meter }),
				piece(new CylinderGeometry(0.026, 0.026, 0.006, 18), metal(BRASSY), {
					at: [meter[0] - 0.02, meter[1] + 0.028, meter[2]]
				}),
				piece(new CylinderGeometry(0.02, 0.02, 0.004, 16), matte('#f0e8d0'), {
					at: [meter[0] - 0.02, meter[1] + 0.032, meter[2]]
				}),
				piece(
					limb(
						[meter[0] + 0.04, meter[1] + 0.02, meter[2]],
						[meter[0] + 0.05, meter[1] + 0.17, meter[2] + 0.01],
						0.003,
						0.002,
						5
					),
					metal(SILVER)
				),
				piece(sphere(0.011, 8, 6), gloss('#7affb0'), {
					at: [meter[0] + 0.05, meter[1] + 0.175, meter[2] + 0.01]
				}),
				...head(HY, HR, PALE, HS),
				// bald on top, white tufts over the ears, a white moustache
				...[-1, 1].map((s) =>
					piece(sphere(0.03, 10, 8), gloss('#f2f0ea'), {
						at: [s * 0.06, HY + 0.01, -0.012],
						scale: [0.8, 1.1, 1.2]
					})
				),
				piece(sphere(0.02, 10, 8), gloss('#f2f0ea'), {
					at: [0, HY - 0.035, HR * 0.86],
					scale: [1.7, 0.5, 0.7]
				}),
				...specs(HY, HR * 0.97, BRASSY)
			],
			ghostly({ brow: '#d8d4cc', slant: -0.4, mouth: 'flat' })
		),
		37
	);
};

/** Hartley, the governess: small and pale, dove grey with a white collar, a bun, a candlestick raised high. */
const hartley = (): Group => {
	const TEAL = '#22a39a';
	const GREY = '#6e6a72';
	const D = 0.92;
	const skirt: Profile = [
		[0, BASE_H],
		[0.096, BASE_H],
		[0.096, 0.05],
		[0.084, 0.12],
		[0.066, 0.2],
		[0.05, 0.24],
		[0, 0.24]
	];
	const bodice: Profile = [
		[0, 0.18],
		[0.07, 0.18],
		[0.064, 0.23],
		[0.058, 0.28],
		[0.06, 0.315],
		[0.04, 0.342],
		[0, 0.342]
	];
	const HY = 0.4;
	const HR = 0.068;
	const hand: V3 = [0.11, 0.49, 0.04];
	const HAIR = '#3a2a22';
	return crack(
		figure(
			TEAL,
			[
				turned(skirt, gloss(GREY), D),
				turned(bodice, gloss(GREY), D),
				band(skirt, 0.06, 0.007, gloss(TEAL), D, 0.001),
				panel(bodice, [0.3, 0.325, 0.342], 0.32, gloss(WHITE), D),
				...[0.23, 0.26, 0.29].map((yy) => dot(front(bodice, D, yy, 0, 0.004), 0.004, gloss(WHITE))),
				piece(limb([0, 0.335, 0], [0, 0.36, 0.002], 0.032, 0.03, 16), gloss(WHITE)),
				...arm(
					[-0.066, 0.32, 0],
					[-0.08, 0.26, 0.012],
					[-0.072, 0.2, 0.034],
					0.02,
					gloss(GREY),
					gloss(PALE)
				),
				...arm([0.066, 0.32, 0], [0.105, 0.4, 0.03], hand, 0.02, gloss(GREY), gloss(PALE)),
				// the candlestick: a brass dish, a stem, a white candle and its flame-tip
				piece(new CylinderGeometry(0.03, 0.03, 0.006, 16), metal(BRASSY), {
					at: [hand[0], hand[1] - 0.02, hand[2]]
				}),
				piece(
					limb(
						[hand[0], hand[1] - 0.02, hand[2]],
						[hand[0], hand[1] + 0.03, hand[2]],
						0.008,
						0.008,
						8
					),
					metal(BRASSY)
				),
				piece(
					limb(
						[hand[0], hand[1] + 0.03, hand[2]],
						[hand[0], hand[1] + 0.1, hand[2]],
						0.011,
						0.01,
						10
					),
					gloss('#f2ead8')
				),
				piece(sphere(0.01, 8, 6), gloss('#ffc860'), {
					at: [hand[0], hand[1] + 0.118, hand[2]],
					scale: [0.8, 1.6, 0.8]
				}),
				...head(HY, HR, PALE),
				cap(HY, HR, gloss(HAIR), 0.15, 0.55, 1.06),
				piece(sphere(0.036, 12, 10), gloss(HAIR), { at: [0, HY + 0.035, -0.06] })
			],
			ghostly({ brow: HAIR, slant: 0.2, mouth: 'small', lids: true, lips: '#8a5a5a' }),
			0.105
		),
		41
	);
};

/** Finch, the undertaker: tall, a black frock coat, the tallest stovepipe hat with a weeper, a lantern at his side. */
const finch = (): Group => {
	const AMBER = '#e0a21c';
	const BLACKS = '#16141a';
	const D = 0.84;
	const coat: Profile = [
		[0, 0.12],
		[0.084, 0.12],
		[0.078, 0.2],
		[0.074, 0.3],
		[0.078, 0.39],
		[0.068, 0.43],
		[0.036, 0.448],
		[0, 0.448]
	];
	const HY = 0.51;
	const HR = 0.068;
	const hatY = HY + 0.05;
	const lantern: V3 = [-0.15, 0.16, 0.03];
	return crack(
		figure(
			AMBER,
			[
				...[-1, 1].flatMap((s) => leg(s * 0.032, 0.15, 0.028, gloss('#22202a'))),
				turned(coat, gloss(BLACKS), D),
				panel(coat, [0.36, 0.41, 0.445], 0.16, gloss(WHITE), D, 0.004),
				piece(box(0.028, 0.012, 0.01, 0.004), gloss(BLACKS), {
					at: front(coat, D, 0.432, 0, 0.008)
				}),
				...[0.24, 0.29, 0.34].map((yy) =>
					dot(front(coat, D, yy, 0.022, 0.004), 0.005, gloss('#3a3640'))
				),
				piece(limb([0, 0.44, 0], [0, 0.47, 0.002], 0.03, 0.028, 16), gloss(WHITE)),
				// left hand down, holding the lantern's ring at his side
				...arm(
					[-0.084, 0.415, 0],
					[-0.12, 0.33, 0.01],
					[lantern[0], lantern[1] + 0.12, lantern[2]],
					0.023,
					gloss(BLACKS),
					matte('#2a2630')
				),
				piece(new TorusGeometry(0.014, 0.0025, 4, 12), metal('#3a3a3a'), {
					at: [lantern[0], lantern[1] + 0.105, lantern[2]]
				}),
				piece(box(0.06, 0.01, 0.06, 0.003), metal('#3a3a3a'), {
					at: [lantern[0], lantern[1] + 0.085, lantern[2]]
				}),
				piece(box(0.05, 0.07, 0.05, 0.004), gloss(AMBER), {
					at: [lantern[0], lantern[1] + 0.045, lantern[2]]
				}),
				piece(box(0.06, 0.01, 0.06, 0.003), metal('#3a3a3a'), {
					at: [lantern[0], lantern[1], lantern[2]]
				}),
				...arm(
					[0.084, 0.415, 0],
					[0.1, 0.33, 0.01],
					[0.09, 0.25, 0.03],
					0.023,
					gloss(BLACKS),
					matte('#2a2630')
				),
				...head(HY, HR, ASHEN),
				cap(HY, HR, gloss('#2a2620'), 0.4, 0.42, 1.03),
				// the stovepipe: a narrow brim and the tallest crown, a crape band and its weeper down the back
				piece(new CylinderGeometry(0.105, 0.1, 0.008, 32), gloss(BLACKS), { at: [0, hatY, 0] }),
				piece(new CylinderGeometry(0.066, 0.062, 0.2, 28), gloss(BLACKS), {
					at: [0, hatY + 0.1, 0]
				}),
				piece(new CylinderGeometry(0.067, 0.064, 0.03, 28), matte('#2a2630'), {
					at: [0, hatY + 0.02, 0]
				}),
				piece(box(0.035, 0.22, 0.008, 0.003), matte('#2a2630'), {
					at: [0, hatY - 0.09, -0.075],
					rot: [-0.12, 0, 0]
				}),
				// long side-whiskers
				...[-1, 1].map((s) =>
					piece(sphere(0.022, 8, 6), gloss('#2a2620'), {
						at: [s * 0.058, HY - 0.025, 0.01],
						scale: [0.6, 1.5, 0.9]
					})
				)
			],
			ghostly({ brow: '#2a2620', slant: 0.1, mouth: 'flat', lids: true, skin: ASHEN }),
			0.11
		),
		53
	);
};

/** Bramble, the medium: the roundest, a fringed shawl, a jewelled turban with a plume, hoops, a crystal ball. */
const bramble = (): Group => {
	const GREEN = '#3f9a48';
	const PLUM = '#5a2a5a';
	const D = 0.95;
	const skirt: Profile = [
		[0, BASE_H],
		[0.115, BASE_H],
		[0.128, 0.06],
		[0.136, 0.13],
		[0.128, 0.2],
		[0.11, 0.26],
		[0.09, 0.292],
		[0, 0.292]
	];
	const bodice: Profile = [
		[0, 0.286],
		[0.094, 0.286],
		[0.09, 0.31],
		[0.08, 0.342],
		[0.052, 0.366],
		[0, 0.366]
	];
	const HY = 0.43;
	const HR = 0.074;
	const HS: V3 = [1.06, 1, 0.98];
	const ball: V3 = [0, 0.3, 0.15];
	return crack(
		figure(
			GREEN,
			[
				turned(skirt, gloss(PLUM), D),
				turned(bodice, gloss(PLUM), D),
				// the shawl over her shoulders, its fringe
				panel(skirt, [0.2, 0.25, 0.292], 1.6, gloss(GREEN), D, 0.006),
				panel(bodice, [0.286, 0.32, 0.35], 2.2, gloss(GREEN), D, 0.004),
				...Array.from({ length: 14 }, (_, i) => {
					const a = -Math.PI * 0.8 + (i / 13) * Math.PI * 1.6;
					return piece(box(0.006, 0.03, 0.006, 0.002), gloss('#d4b04a'), {
						at: [Math.sin(a) * 0.132, 0.185, Math.cos(a) * 0.125]
					});
				}),
				...[-1, 1].flatMap((s) =>
					arm(
						[s * 0.1, 0.345, 0],
						[s * 0.125, 0.28, 0.06],
						[s * 0.045, ball[1] - 0.03, ball[2]],
						0.03,
						gloss(GREEN),
						gloss(PALE)
					)
				),
				// the crystal ball, cradled in both hands
				piece(sphere(0.055, 18, 12), gloss('#bfe8d8'), { at: ball }),
				...head(HY, HR, PALE, HS),
				cap(HY, HR, gloss('#1a1010'), 0.25, 0.5, 1.06, HS),
				// the turban: a wrapped dome, a jewel, a plume; big gold hoops
				// (a dome over the crown only, tilted back, so her face shows under it)
				piece(new SphereGeometry(0.085, 22, 12, 0, TAU, 0, Math.PI * 0.5), gloss(GREEN), {
					at: [0, HY + 0.04, -0.012],
					rot: [-0.25, 0, 0],
					scale: [1.08, 1.15, 1.02]
				}),
				piece(new TorusGeometry(0.079, 0.014, 8, 28), gloss('#2f7a36'), {
					at: [0, HY + 0.045, -0.01],
					rot: [Math.PI / 2 - 0.25, 0, 0]
				}),
				dot([0, HY + 0.075, 0.07], 0.012, gloss('#c43a6a')),
				piece(
					limb([0.01, HY + 0.08, 0.055], [0.04, HY + 0.18, 0.03], 0.008, 0.016, 8),
					gloss('#efe8d8')
				),
				...[-1, 1].map((s) =>
					piece(new TorusGeometry(0.018, 0.003, 4, 14), metal(BRASSY), {
						at: [s * 0.078, HY - 0.04, 0],
						rot: [0, Math.PI / 2, 0]
					})
				)
			],
			ghostly({
				brow: '#1a1010',
				slant: -0.5,
				mouth: 'smile',
				lashes: true,
				lips: '#7a2a52',
				cheek: '#9a5a8a',
				rosy: 0.5
			}),
			0.145
		),
		67
	);
};

/** The haunted house's cast, per suspect id. */
export const hauntedCast: Record<string, () => Group> = {
	ashby,
	wren,
	pell,
	hartley,
	finch,
	bramble
};
