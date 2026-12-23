/**
 * SPIKE-009 (throwaway): the Victorian courthouse theme (`?theme=courthouse`): a murder mystery in
 * the place where murders are tried. Same house, board, figure prototype and photographed-miniature
 * light as the manor; only the dressing changes. Rooms alternate dark and light on the diagonal, each
 * in its own hue, so neighbours differ in hue and value from straight above too:
 * - COURTROOM (dark, bottle green and fumed oak): tall oak panelling under a green portcullis paper,
 *   oak boards; the judge's raised bench with his high-backed scarlet chair under the royal arms, the
 *   punkah swinging over it, the clerk's table below, the witness box, counsel's table and bench, the
 *   dock with its iron spikes, the public bench, lancet windows, gas brackets.
 * - JUDGE'S CHAMBERS (light, buff and mahogany): a buff striped paper, pale herringbone, a Turkey
 *   carpet; a mahogany kneehole desk with a green banker's lamp, a glazed case of law books, the wig on
 *   its stand by the scarlet robe, a green Chesterfield, the strongbox of exhibits, the port.
 * - HOLDING CELLS (light, limewash and iron): limewashed brick over a dark green dado, stone flags;
 *   two cells behind iron bars (one door left ajar), iron cots, buckets, a barred window, the
 *   gaoler's table with his lantern, the key ring on its hook.
 * - JURY ROOM (dark, claret and walnut): claret damask over walnut panelling, dark boards, a red
 *   carpet; the long table, twelve chairs (one knocked over), carafe and tumblers, a hat stand, a clock.
 * Story props: ink spilt by the clerk's table and a barrister's wig dropped by the dock; a glass of port
 * tipped and spilt; the cell door left open and a key on the floor; a juror's chair knocked over.
 * World: the house stands on the judge's desk, on a green leather blotter with gilt tooling, among
 * desk-sized things: a giant gavel and its block, a cut-glass inkwell with a quill, briefs in pink tape,
 * wax seals, pince-nez, and a giant green banker's lamp lighting the desk at night.
 * Six point lights: the courtroom's gas, the dock's gas, the banker's lamp, the gaoler's lantern, the
 * jury table's lamps, the giant lamp. Ambient (`theme-courthouse-ambient.ts`): the gavel taps, the
 * punkah swings, the clerk's quill writes, the keys sway, pigeons on the cornice; plus gas flames.
 */
import { MeshStandardMaterial, type Object3D } from 'three';
import { anchor } from './ambient.ts';
import {
	at,
	boxFloor,
	F,
	type Hang,
	type HouseDressing,
	type Lamp,
	parquet,
	plankFloor,
	type RoomDef,
	rugAt
} from './house.ts';
import { fabric, painted, wood } from './kit.ts';
import { lay, spill } from './story.ts';
import { damask, persian, planks, portrait, tiled } from './textures.ts';
import type { LookTheme } from './themes.ts';
import { giltFrame, sashWindow } from './victorian.ts';
import {
	gasBracket,
	juryChair,
	lancet,
	OAK,
	MAHOG,
	royalArmsPanel,
	WALNUT,
	wallClock
} from './theme-courthouse-kit.ts';
import {
	blotterPad,
	briefStack,
	cellWindow,
	deskSeal,
	giantBankersLamp,
	giantGavel,
	giantInkwell,
	keyHook,
	pinceNez,
	soundBlock,
	waxSeal
} from './theme-courthouse-out.ts';
import {
	buffStripe,
	limewash,
	oakPanels,
	portcullisPaper,
	stoneFlags
} from './theme-courthouse-tex.ts';
import { courtCast } from './theme-courthouse-cast.ts';
import { COURT_AMBIENT } from './theme-courthouse-ambient.ts';
import { COURT_REWARD } from './theme-courthouse-reward.ts';
import { COURT_PLACES, type Placed } from './theme-courthouse-names.ts';

const pi = Math.PI;
/** The desk top around the house (the base stands on it). */
const TABLE = -0.3;

/** The courthouse's four rooms (index order and footprints fixed by `HouseDressing`). */
const courtRooms = (): RoomDef[] => [
	{
		name: 'COURTROOM',
		x: [-2.5, 0.5],
		z: [-2.5, 0.5],
		paper: portcullisPaper('#1c3a2a', '#28503a', '#c9a24a'),
		floor: () => plankFloor(9, 24, 22, 3, 3, 8),
		style: {
			dado: 0.62,
			wains: wood('#ffffff', oakPanels(OAK, 3), 0.8),
			trim: wood('#2a1a0e', undefined, 0.9),
			pediment: true
		}
	},
	{
		name: "JUDGE'S CHAMBERS",
		x: [0.5, 2.5],
		z: [-2.5, 0.5],
		paper: buffStripe('#efe2c0', '#e4d0a2', '#7a2a22'),
		floor: () => parquet(12, 32, 50, 2, 3, 0.9),
		style: {
			dado: 0.34,
			wains: wood('#ffffff', oakPanels('#6e2e1c', 5), 0.8),
			trim: wood(MAHOG, undefined, 0.9),
			pediment: false
		}
	},
	{
		name: 'HOLDING CELLS',
		x: [-2.5, -0.5],
		z: [0.5, 2.5],
		paper: limewash(21),
		floor: () =>
			boxFloor(
				painted('#ffffff', tiled(stoneFlags([170, 164, 150], 23), 2, 2), 0.8),
				painted('#5a564e', undefined, 0.8)
			),
		style: {
			dado: 0.3,
			wains: painted('#3a4a3c', undefined, 0.5),
			trim: painted('#2c3228', undefined, 0.45),
			pediment: false
		}
	},
	{
		name: 'JURY ROOM',
		x: [-0.5, 2.5],
		z: [0.5, 2.5],
		paper: damask('#4a1216', '#5e1c20', '#b8903e'),
		floor: () => plankFloor(27, 20, 16, 3, 2, 10),
		style: {
			dado: 0.4,
			wains: wood('#ffffff', oakPanels(WALNUT, 7), 0.8),
			trim: wood('#2a140a', undefined, 0.9),
			pediment: true
		}
	}
];

/** A pigeon on the cornice, hopping between perches along the wall top (local x); an ambient mover. */
const pigeons = (xs: number[]): Object3D =>
	anchor('mover', {
		label: 'Pigeons',
		model: 'pigeon',
		mode: 'perch',
		points: xs.map((x) => [x, 0, 0]),
		pause: [2, 6],
		hop: 0.05,
		hopTime: 0.4,
		scale: 1.3,
		night: 0.35
	});

/** The walls' dressing: windows, the royal arms, gas brackets, portraits, the key hook, the clock. */
const courtHang = (rs: RoomDef[]): Partial<Record<number, Hang[]>> => {
	const [court, chambers] = rs;
	const oakTrim = court.style.trim;
	return {
		// back wall: two courtroom lancets either side of the bench, the arms over it; the chambers' sash
		0: [
			{ o: lancet(0.35, 0.8, oakTrim), along: -2.12, y: 0.45, out: -0.05 },
			{ o: lancet(0.35, 0.8, oakTrim), along: 0.12, y: 0.45, out: -0.05 },
			{ o: royalArmsPanel(0.42), along: -1.0, y: 1.02 },
			{ o: gasBracket(), along: -1.72, y: 0.92 },
			{ o: gasBracket(), along: -0.28, y: 0.92 },
			{
				o: sashWindow(0.5, 0.6, {
					drape: fabric('#5a1a14'),
					pelmet: fabric('#5a1a14'),
					trim: chambers.style.trim,
					sill: 0.55
				}),
				along: 1.55,
				y: 0.55,
				out: -0.05
			},
			{ o: giltFrame(0.24, 0.3, portrait()), along: 2.22, y: 0.72 },
			// pigeons on the cornice (ambient movers, model 'pigeon')
			{ o: pigeons([-0.5, -0.25, 0.05, 0.35]), along: -1.3, y: 1.52, out: -0.05 },
			{ o: pigeons([-0.3, 0.0, 0.3]), along: 1.6, y: 1.52, out: -0.05 }
		],
		// left wall: a courtroom lancet over counsel's table, a gas bracket; the cells' barred window
		1: [
			{ o: lancet(0.35, 0.8, oakTrim), along: -0.88, y: 0.45, out: -0.05 },
			{ o: gasBracket(), along: -1.5, y: 0.92 },
			{ o: gasBracket(), along: -0.2, y: 0.92 },
			{ o: cellWindow(0.3, 0.27), along: 1.9, y: 0.85, out: -0.05 }
		],
		2: [{ o: wallClock(), along: 1.0, y: 1.02 }],
		3: [{ o: giltFrame(0.3, 0.38, portrait()), along: -1.4, y: 0.72 }],
		// interior: a judge's portrait on the courtroom side of the chambers wall
		4: [{ o: giltFrame(0.26, 0.32, portrait()), along: -1.6, y: 0.5 }],
		// the key ring on its hook, on the cells' side of the courtroom wall
		6: [{ o: keyHook(), along: -2.15, y: 0.62, side: -1 }],
		11: [{ o: wallClock(), along: 1.95, y: 0.66, side: -1 }],
		9: [{ o: giltFrame(0.3, 0.22, portrait()), along: 1.9, y: 0.6, side: -1 }]
	};
};

/** Every placed piece, with the name the first-person crosshair gives it (see `theme-courthouse-names.ts`). */
const placedPieces = (): Placed[] => {
	const knocked = lay(juryChair(), -pi / 2 + 0.1, 0.06);
	return [
		...COURT_PLACES.map((p) => ({ ...p, o: p.build() })),
		{ o: knocked, x: 0.95, z: 2.28, r: pi + 0.5 }
	];
};

/** The courthouse: rooms, windows, wall dressing, furniture, story props, the desk outside, six lamps. */
const house = (): HouseDressing => {
	const rs = courtRooms();
	const placed = placedPieces().map(({ o, x, z, r = 0, y = F }) => at(o, x, z, r, y));
	const furniture = [
		// chambers: a Turkey carpet; the jury room: a claret carpet under the table
		rugAt(1.4, 1.5, persian('#7a1a1a', '#1f3a2a', '#c9a04a', '#d8c098', '#2a0a08', 31), 1.55, -1.2),
		rugAt(2.3, 1.2, persian('#5a1418', '#2a1a10', '#b8903e', '#c8a878', '#1a0806', 33), 1.0, 1.5),
		...placed,
		// story: ink spilt by the clerk's table; port spilt from the tipped glass on the decanter table
		spill(0.07, 41, painted('#0c0c18', undefined, 0.15), [-0.6, F + 0.002, -1.45]),
		spill(0.05, 42, painted('#4a0812', undefined, 0.2), [1.82, F + 0.014, -0.44]),
		// outside: the blotter and the judge's desk things at desk scale, behind the house
		at(blotterPad(7.0, 5.9), 0, 0, 0, TABLE),
		at(giantGavel(), -4.05, -1.1, pi + 0.45, TABLE),
		at(soundBlock(), -4.7, -2.6, 0, TABLE),
		at(giantInkwell(), 1.4, -4.35, 0.3, TABLE),
		at(briefStack(), -1.5, -4.75, 0.25, TABLE),
		at(waxSeal(1), 3.95, -2.05, 0.4, TABLE),
		at(waxSeal(2), 4.45, -1.45, 1.4, TABLE),
		at(waxSeal(3), 4.15, -3.05, 2.3, TABLE),
		at(deskSeal(), 4.75, -2.55, 0, TABLE),
		at(giantBankersLamp(), -4.35, -4.35, pi / 4, TABLE),
		at(pinceNez(), 4.3, 1.4, 0.5, TABLE)
	];

	const lamps: Lamp[] = [
		{ at: [-1.0, F + 0.95, -0.95], scale: 1.0, color: '#ffd29a', distance: 3.0 },
		{ at: [-1.7, F + 0.95, -0.2], scale: 0.6, color: '#ffc880', distance: 2.0 },
		{ at: [1.29, F + 0.48, -2.08], scale: 0.6, color: '#ffe2a8', distance: 1.8 },
		{ at: [-1.73, F + 0.42, 0.82], scale: 0.45, color: '#ffb050', distance: 1.9 },
		{ at: [1.0, F + 0.62, 1.5], scale: 0.8, color: '#ffc878', distance: 2.3 },
		{ at: [-3.95, TABLE + 1.3, -3.95], scale: 1.6, color: '#ffe2a8', distance: 7 }
	];

	const deskWood = planks(53, 10, 18, 10).map;
	return {
		rooms: rs,
		hang: courtHang(rs),
		holes: {
			0: [
				[-2.295, -1.945, 0.45, 1.25],
				[-0.055, 0.295, 0.45, 1.25],
				[1.3, 1.8, 0.55, 1.15]
			],
			1: [
				[-1.055, -0.705, 0.45, 1.25],
				[1.75, 2.05, 0.85, 1.12]
			]
		},
		exterior: {
			// Portland stone ashlar outside, a rusticated plinth, oak on the wall tops
			brick: painted('#ffffff', stoneFlags([214, 206, 188], 61), 0.8),
			plinth: painted('#8a8478', undefined, 0.85),
			shell: painted('#d8d0bc', undefined, 0.6),
			inner: wood('#8a6a44', undefined, 0.4),
			cap: wood('#2a1a0e', undefined, 0.8)
		},
		table: new MeshStandardMaterial({
			map: tiled(deskWood, 36, 18),
			color: '#b07a5a',
			roughness: 0.6
		}),
		base: wood('#3a1a10', undefined, 0.8),
		baseTrim: wood('#c9a04a', undefined, 0.6),
		furniture,
		lamps
	};
};

/**
 * Courthouse light. Day: high, cool north light through the tall windows, pale ashlar outside, the
 * oak warm. Night: deep blue dark outside, the court lit by its gas (warm amber), the banker's lamps
 * green-gold, the giant lamp pooling light on the desk; a stronger bloom so the gas globes glow.
 */
const mood: LookTheme['mood'] = (m, v) => {
	if (m === 'cozy') {
		Object.assign(v.key, { intensity: 2.8, elevation: 48, color: '#fff4e2', softness: 4 });
		Object.assign(v.fill, { intensity: 0.42, sky: '#e8ecf0', ground: '#6a5038' });
		v.env.intensity = 0.45;
		Object.assign(v.rim, { intensity: 0.7, color: '#f0f4ff' });
		Object.assign(v.lamp, { intensity: 1.6, color: '#ffd09a' });
		Object.assign(v.bloom, { intensity: 0.45, threshold: 0.92 });
		Object.assign(v.grade, { saturation: 0.08, contrast: 0.1, vignette: 0.4 });
		Object.assign(v.film, {
			floor: '#1c1410',
			shadows: '#4a5a6a',
			highlights: '#ffe0b0',
			split: 0.14
		});
		v.background = '#2a2018';
	} else {
		Object.assign(v.key, { intensity: 0.6, azimuth: -55, elevation: 38, color: '#8aa0d8' });
		Object.assign(v.fill, { intensity: 0.16, sky: '#2a3452', ground: '#1a120c' });
		v.env.intensity = 0.18;
		Object.assign(v.rim, { intensity: 0.8, color: '#a0b8ff' });
		Object.assign(v.lamp, { intensity: 5.0, color: '#ffbe70' });
		Object.assign(v.bloom, { intensity: 0.95, threshold: 0.72 });
		Object.assign(v.grade, { saturation: 0.06, contrast: 0.12, vignette: 0.55 });
		Object.assign(v.film, {
			floor: '#0e120e',
			shadows: '#2a4a4a',
			highlights: '#ffb870',
			split: 0.24
		});
		v.background = '#0a0c10';
	}
};

/** The Victorian courthouse theme. */
export const courthouse: LookTheme = {
	id: 'courthouse',
	name: 'Victorian courthouse',
	house,
	cast: courtCast,
	people: {
		ashby: { name: 'Mr Justice Ashby', role: 'the judge, in his full-bottomed wig' },
		wren: { name: 'Lady Wren', role: 'the accused, dead before the verdict' },
		pell: { name: 'Mr Pell QC', role: 'counsel for the Crown' },
		hartley: { name: 'Miss Hartley', role: 'the reporter from the Evening Gazette' },
		finch: { name: 'Constable Finch', role: 'the officer of the court' },
		bramble: { name: 'Mrs Bramble', role: 'the clerk of the court' }
	},
	mood,
	effects: { ambient: COURT_AMBIENT, reward: COURT_REWARD },
	roomTitle: {
		font: "'Cinzel', Georgia, serif",
		color: '#e8c770',
		shadow: '0 2px 0 #2a1608, 0 0 14px rgba(0,0,0,0.65)',
		spacing: 0.14,
		upper: true,
		entrance: 'stamp',
		ornament: '⚖'
	}
};
