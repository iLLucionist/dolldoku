/**
 * SPIKE-002 (throwaway): varnished wooden peg dolls with painted faces (eyes, blush, smile), little
 * arms, a collar and hair or a hat. Origin at the feet, face toward +z.
 */
import {
	CircleGeometry,
	type Group,
	Mesh,
	MeshPhysicalMaterial,
	SphereGeometry,
	TorusGeometry
} from 'three';
import { ceramic, group, lathe, mesh, painted, rbox } from './kit.ts';

export type Hair = 'bob' | 'bun' | 'bowler' | 'cap' | 'curls';
export type PegSpec = {
	body: string;
	accent: string;
	hair: Hair;
	hairColor: string;
	skin?: string;
	apron?: boolean;
	mustache?: boolean;
};

const varnish = (color: string): MeshPhysicalMaterial =>
	new MeshPhysicalMaterial({ color, roughness: 0.45, clearcoat: 1, clearcoatRoughness: 0.15 });

const HEAD_Y = 0.56;
const HEAD_R = 0.115;

/** The peg body profile: flared base, skirt, waist, shoulders, neck. */
const BODY: [number, number][] = [
	[0, 0],
	[0.15, 0],
	[0.16, 0.015],
	[0.155, 0.04],
	[0.14, 0.12],
	[0.12, 0.24],
	[0.1, 0.33],
	[0.105, 0.38],
	[0.095, 0.42],
	[0.06, 0.45],
	[0.045, 0.47],
	[0, 0.47]
];

/** A point on the head surface at polar `phi` (from +y) and azimuth `theta` (0 = +z). */
const onHead = (phi: number, theta: number, r = HEAD_R): [number, number, number] => [
	Math.sin(phi) * Math.sin(theta) * r,
	HEAD_Y + Math.cos(phi) * r,
	Math.sin(phi) * Math.cos(theta) * r
];

/** Hair or hat on the head. */
const hair = (kind: Hair, color: string): Mesh[] => {
	const m = varnish(color);
	const cap = (thetaLen: number): Mesh => {
		const g = new SphereGeometry(HEAD_R * 1.08, 28, 16, 0, Math.PI * 2, 0, thetaLen);
		return mesh(g, m, [0, HEAD_Y, 0]);
	};
	switch (kind) {
		case 'bob': {
			const back = mesh(
				new SphereGeometry(HEAD_R * 1.1, 28, 16, Math.PI * 0.62, Math.PI * 1.76, 0, 2.1),
				m,
				[0, HEAD_Y - 0.005, -0.004]
			);
			return [cap(1.25), back];
		}
		case 'bun':
			return [cap(1.35), mesh(new SphereGeometry(0.055, 16, 12), m, [0, HEAD_Y + 0.1, -0.06])];
		case 'curls':
			return [
				cap(1.3),
				...Array.from({ length: 9 }, (_, i) => {
					const a = Math.PI * 0.55 + (i / 8) * Math.PI * 0.9;
					return mesh(
						new SphereGeometry(0.035, 12, 8),
						m,
						onHead(1.25 + (i % 2) * 0.25, a, HEAD_R * 1.02)
					);
				})
			];
		case 'bowler':
			return [
				cap(1.1),
				mesh(
					lathe(
						'bowler',
						[
							[0, 0],
							[0.16, 0],
							[0.165, 0.01],
							[0.15, 0.015],
							[0.1, 0.02],
							[0.105, 0.08],
							[0.08, 0.12],
							[0, 0.125]
						],
						32
					),
					m,
					[0, HEAD_Y + 0.06, 0]
				),
				mesh(
					lathe(
						'band',
						[
							[0.104, 0],
							[0.106, 0.025],
							[0.0, 0.025]
						],
						32
					),
					painted('#8c2f39'),
					[0, HEAD_Y + 0.085, 0]
				)
			];
		case 'cap':
			return [
				cap(1.2),
				mesh(
					new SphereGeometry(HEAD_R * 1.12, 28, 10, 0, Math.PI * 2, 0, 0.9),
					painted('#fbf7ef'),
					[0, HEAD_Y + 0.012, 0]
				)
			];
	}
};

/** A peg doll from its spec. */
export const peg = (s: PegSpec): Group => {
	const skin = varnish(s.skin ?? '#f1d2b0');
	const body = varnish(s.body);
	const dark = painted('#2a1f19', undefined, 0.3);
	const blush = new MeshPhysicalMaterial({
		color: '#f08a8a',
		roughness: 0.6,
		transparent: true,
		opacity: 0.55
	});
	const eye = new SphereGeometry(0.013, 10, 8);
	const parts: Mesh[] = [
		mesh(lathe('pegbody', BODY, 40), body),
		mesh(new SphereGeometry(HEAD_R, 32, 24), skin, [0, HEAD_Y, 0]),
		mesh(
			lathe(
				'collar',
				[
					[0.098, 0],
					[0.11, 0.012],
					[0.1, 0.028],
					[0, 0.028]
				],
				32
			),
			ceramic(s.accent),
			[0, 0.4, 0]
		),
		mesh(
			lathe(
				'belt',
				[
					[0.104, 0],
					[0.11, 0.008],
					[0.105, 0.022],
					[0, 0.022]
				],
				32
			),
			varnish(s.accent),
			[0, 0.3, 0]
		),
		...[-1, 1].map((k) => {
			const arm = mesh(rbox(0.05, 0.2, 0.06, 0.025), body, [k * 0.11, 0.3, 0.01]);
			arm.rotation.z = k * 0.18;
			return arm;
		}),
		...[-1, 1].map((k) => mesh(new SphereGeometry(0.03, 12, 10), skin, [k * 0.13, 0.205, 0.02])),
		...[-1, 1].map((k) => mesh(eye, dark, onHead(1.48, k * 0.36), 0, false)),
		...[-1, 1].map((k) => {
			const c = mesh(
				new CircleGeometry(0.022, 16),
				blush,
				onHead(1.72, k * 0.62, HEAD_R + 0.002),
				0,
				false
			);
			c.lookAt(c.position.x * 3, (c.position.y - HEAD_Y) * 3 + HEAD_Y, c.position.z * 3);
			return c;
		})
	];
	const smile = mesh(
		new TorusGeometry(0.024, 0.0045, 6, 12, Math.PI * 0.8),
		dark,
		onHead(1.73, 0, HEAD_R + 0.003),
		0,
		false
	);
	smile.rotation.set(-0.25, 0, Math.PI + Math.PI * 0.1);
	parts.push(smile);
	if (s.apron) parts.push(mesh(rbox(0.13, 0.2, 0.03, 0.02), painted('#fbf7ef'), [0, 0.15, 0.125]));
	if (s.mustache)
		parts.push(
			...[-1, 1].map((k) => {
				const mm = mesh(
					rbox(0.05, 0.016, 0.02, 0.008),
					varnish(s.hairColor),
					onHead(1.82, k * 0.22, HEAD_R + 0.005),
					0,
					false
				);
				mm.rotation.set(0, k * 0.3, k * -0.35);
				return mm;
			})
		);
	parts.push(...hair(s.hair, s.hairColor));
	return group(parts);
};
