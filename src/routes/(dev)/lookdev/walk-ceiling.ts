/**
 * SPIKE-003 (throwaway): ceilings for the walk mode, one look per theme, shown only in first person
 * (from above the house stays open). Each room gets a ceiling at the outer walls' height with a
 * cornice round its edge and, in some themes, a pendant lamp; the interior walls (lower than the
 * outer ones) are raised to the ceiling in their rooms' wallpaper. The garden is outdoors: it gets a
 * sky dome instead. Nothing here casts shadows, so the key light still reaches the floor.
 */
import {
	BackSide,
	BoxGeometry,
	type CanvasTexture,
	ConeGeometry,
	CylinderGeometry,
	Group,
	type Material,
	Mesh,
	MeshBasicMaterial,
	MeshStandardMaterial,
	PlaneGeometry,
	SphereGeometry,
	type Texture
} from 'three';
import type { RoomDef } from './house.ts';
import { paint } from './textures.ts';
import { ryokanCeiling } from './theme-ryokan-names.ts'; // SPIKE-010
import { hauntedCeiling } from './theme-haunted-tex.ts'; // SPIKE-008
import { skylight, tombStars } from './theme-museum-tex.ts'; // SPIKE-011

type Ctx = CanvasRenderingContext2D;

/** Canvas one-liners. */
const ring = (g: Ctx, lw: number, draw: () => void): void => {
	g.lineWidth = lw;
	draw();
};
const line = (g: Ctx, x0: number, y0: number, x1: number, y1: number): void => {
	g.beginPath();
	g.moveTo(x0, y0);
	g.lineTo(x1, y1);
	g.stroke();
};
const dot = (g: Ctx, x: number, y: number, r: number): void => {
	g.beginPath();
	g.arc(x, y, r, 0, Math.PI * 2);
	g.fill();
};
const puff = (g: Ctx, x: number, y: number): void => {
	g.beginPath();
	g.ellipse(x, y, 22, 9, 0, 0, Math.PI * 2);
	g.fill();
};

/** A deterministic 0..1 sequence (no Math.random). */
const seq = (seed: number): (() => number) => {
	let s = seed >>> 0 || 1;
	return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
};

/** Plaster with a faint mottle, a border band and a ceiling rose in the middle (one per room). */
const plasterRose = (base: string, line: string, rose: string, aspect: number) =>
	paint(512, Math.round(512 * aspect), (g: Ctx, w, h) => {
		g.fillStyle = base;
		g.fillRect(0, 0, w, h);
		const r = seq(7);
		for (let i = 0; i < 900; i++) {
			g.fillStyle = `rgba(0,0,0,${0.015 + r() * 0.02})`;
			g.fillRect(r() * w, r() * h, 6 + r() * 14, 6 + r() * 14);
		}
		// a moulded border band
		g.strokeStyle = line;
		for (const [inset, lw] of [
			[18, 5],
			[30, 2]
		])
			ring(g, lw, () => g.strokeRect(inset, inset, w - inset * 2, h - inset * 2));
		// the rose: rings of petals round a boss
		const cx = w / 2;
		const cy = h / 2;
		g.fillStyle = rose;
		g.strokeStyle = line;
		for (const [rad, n, size] of [
			[62, 16, 13],
			[40, 10, 11]
		]) {
			for (let k = 0; k < n; k++) {
				const a = (k / n) * Math.PI * 2;
				g.beginPath();
				g.ellipse(
					cx + Math.cos(a) * rad,
					cy + Math.sin(a) * rad,
					size,
					size * 0.5,
					a,
					0,
					Math.PI * 2
				);
				g.fill();
				g.lineWidth = 1;
				g.stroke();
			}
		}
		g.lineWidth = 3;
		for (const rad of [84, 24]) {
			g.beginPath();
			g.arc(cx, cy, rad, 0, Math.PI * 2);
			g.stroke();
		}
		g.beginPath();
		g.arc(cx, cy, 14, 0, Math.PI * 2);
		g.fill();
	});

/** Recessed square coffers in a timber grid (one repeat: two by two coffers). */
const coffers = (frame: string, panel: string) =>
	paint(256, 256, (g: Ctx, w) => {
		g.fillStyle = frame;
		g.fillRect(0, 0, w, w);
		const c = w / 2;
		for (const [x, y] of [
			[0, 0],
			[c, 0],
			[0, c],
			[c, c]
		]) {
			g.fillStyle = 'rgba(0,0,0,0.35)';
			g.fillRect(x + 14, y + 14, c - 28, c - 28);
			g.fillStyle = panel;
			g.fillRect(x + 22, y + 22, c - 44, c - 44);
			g.strokeStyle = 'rgba(255,255,255,0.12)';
			g.lineWidth = 2;
			g.strokeRect(x + 30, y + 30, c - 60, c - 60);
		}
	});

/** Boards across, with one heavy beam a repeat (the beams run along the texture's v). */
const beams = (boards: string, beam: string) =>
	paint(256, 256, (g: Ctx, w) => {
		const r = seq(11);
		const n = 8;
		for (let i = 0; i < n; i++) {
			const t = r();
			g.fillStyle = boards;
			g.globalAlpha = 1;
			g.fillRect(0, (i * w) / n, w, w / n);
			g.fillStyle = `rgba(0,0,0,${0.05 + t * 0.12})`;
			g.fillRect(0, (i * w) / n, w, w / n);
			g.fillStyle = 'rgba(0,0,0,0.35)';
			g.fillRect(0, (i * w) / n, w, 2);
		}
		// the beam, with a shadowed edge
		g.fillStyle = beam;
		g.fillRect(w * 0.4, 0, w * 0.2, w);
		g.fillStyle = 'rgba(0,0,0,0.35)';
		g.fillRect(w * 0.6, 0, 6, w);
		g.fillStyle = 'rgba(255,255,255,0.1)';
		g.fillRect(w * 0.4, 0, 3, w);
	});

/** Pressed tin: square tiles with a raised medallion and corner fans. */
const tin = (metal: string) =>
	paint(256, 256, (g: Ctx, w) => {
		g.fillStyle = metal;
		g.fillRect(0, 0, w, w);
		const c = w / 2;
		for (const [x, y] of [
			[0, 0],
			[c, 0],
			[0, c],
			[c, c]
		]) {
			g.strokeStyle = 'rgba(0,0,0,0.4)';
			g.lineWidth = 3;
			g.strokeRect(x + 3, y + 3, c - 6, c - 6);
			g.strokeStyle = 'rgba(255,255,255,0.25)';
			g.lineWidth = 2;
			g.strokeRect(x + 8, y + 8, c - 16, c - 16);
			for (const rad of [36, 26, 12]) {
				g.beginPath();
				g.arc(x + c / 2, y + c / 2, rad, 0, Math.PI * 2);
				g.strokeStyle = rad === 26 ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.35)';
				g.stroke();
			}
			for (let k = 0; k < 8; k++) {
				const a = (k / 8) * Math.PI * 2;
				g.beginPath();
				g.moveTo(x + c / 2 + Math.cos(a) * 12, y + c / 2 + Math.sin(a) * 12);
				g.lineTo(x + c / 2 + Math.cos(a) * 36, y + c / 2 + Math.sin(a) * 36);
				g.strokeStyle = 'rgba(0,0,0,0.25)';
				g.stroke();
			}
		}
	});

/** Acoustic tiles in a metal grid, one tile in four a fluorescent panel; returns colour and glow. */
const acoustic = (): { map: CanvasTexture; glow: CanvasTexture } => {
	const light = (g: Ctx, w: number, glow: boolean): void => {
		const c = w / 2;
		g.fillStyle = glow ? '#000000' : '#d9d4c6';
		g.fillRect(0, 0, w, w);
		if (!glow) {
			const r = seq(5);
			for (let i = 0; i < 1400; i++) {
				g.fillStyle = `rgba(60,50,40,${0.1 + r() * 0.2})`;
				g.fillRect(r() * w, r() * w, 1.5, 1.5);
			}
			g.fillStyle = '#9a958a';
			for (const v of [0, c]) {
				g.fillRect(v, 0, 4, w);
				g.fillRect(0, v, w, 4);
			}
		}
		// the panel: two tubes behind a prismatic lens
		g.fillStyle = glow ? '#fff6e0' : '#f6f3ea';
		g.fillRect(10, 14, c - 18, c - 26);
		if (!glow) {
			g.strokeStyle = 'rgba(0,0,0,0.08)';
			for (let y = 18; y < c - 14; y += 5) line(g, 12, y, c - 10, y);
		}
	};
	return {
		map: paint(256, 256, (g, w) => light(g, w, false)),
		glow: paint(256, 256, (g, w) => light(g, w, true))
	};
};

/** Riveted hull plates with a lit strip (colour and glow). */
const hull = (): { map: CanvasTexture; glow: CanvasTexture } => {
	const draw = (g: Ctx, w: number, glow: boolean): void => {
		g.fillStyle = glow ? '#000000' : '#5d6670';
		g.fillRect(0, 0, w, w);
		if (!glow) {
			const r = seq(3);
			for (const [x, y, pw, ph] of [
				[0, 0, w / 2, w / 2],
				[w / 2, 0, w / 2, w / 2],
				[0, w / 2, w, w / 2]
			]) {
				g.fillStyle = `rgba(255,255,255,${0.03 + r() * 0.06})`;
				g.fillRect(x + 3, y + 3, pw - 6, ph - 6);
				g.strokeStyle = 'rgba(0,0,0,0.5)';
				g.lineWidth = 3;
				g.strokeRect(x + 2, y + 2, pw - 4, ph - 4);
				g.fillStyle = '#2c3138';
				for (let k = 10; k < pw - 6; k += 22)
					for (const yy of [y + 9, y + ph - 9]) dot(g, x + k, yy, 2.5);
			}
		}
		g.fillStyle = glow ? '#9fe8ff' : '#cdeffc';
		g.fillRect(w * 0.47, 6, w * 0.06, w / 2 - 12);
	};
	return {
		map: paint(256, 256, (g, w) => draw(g, w, false)),
		glow: paint(256, 256, (g, w) => draw(g, w, true))
	};
};

/** A vertical sky gradient for the garden's dome (with stars at night). */
const sky = (night: boolean) =>
	paint(512, 256, (g: Ctx, w, h) => {
		const grad = g.createLinearGradient(0, 0, 0, h);
		if (night) {
			grad.addColorStop(0, '#04060f');
			grad.addColorStop(0.5, '#0d1430');
			grad.addColorStop(1, '#1d2440');
		} else {
			grad.addColorStop(0, '#5f8fd0');
			grad.addColorStop(0.55, '#a9c6e8');
			grad.addColorStop(1, '#e8eef4');
		}
		g.fillStyle = grad;
		g.fillRect(0, 0, w, h);
		const r = seq(19);
		if (night)
			for (let i = 0; i < 260; i++) {
				g.fillStyle = `rgba(255,255,240,${0.4 + r() * 0.6})`;
				const s = r() < 0.1 ? 2 : 1;
				g.fillRect(r() * w, r() * h * 0.55, s, s);
			}
		else
			for (let i = 0; i < 12; i++) {
				const x = r() * w;
				const y = h * (0.15 + r() * 0.3);
				g.fillStyle = 'rgba(255,255,255,0.55)';
				for (let k = 0; k < 5; k++) puff(g, x + k * 14, y + (k % 2) * 5);
			}
	});

/** A room's ceiling: its texture, how many repeats a world unit, glow, cornice and pendant lamp. */
type Look = {
	map: Texture;
	/** World size of one repeat (0: the texture covers the room once). */
	tile: number;
	glow?: Texture;
	cornice: string;
	pendant?: { metal: string; shade: 'globe' | 'cone'; glass: string };
	rough?: number;
};

/** The ceiling of room `i` in a theme (null: none, the garden). */
const lookOf = (theme: string, i: number, room: RoomDef): Look | null => {
	const w = room.x[1] - room.x[0];
	const d = room.z[1] - room.z[0];
	const aspect = d / w;
	const brass = { metal: '#b8923e', shade: 'globe' as const, glass: '#ffe7b8' };
	switch (theme) {
		case 'victorian':
			return [
				{ map: coffers('#3a2616', '#4d3420'), tile: 0.5, cornice: '#2a1a0e', pendant: brass },
				{
					map: plasterRose('#eef2ec', '#b9c8c0', '#dfe8e2', aspect),
					tile: 0,
					cornice: '#f4efe4',
					pendant: brass
				},
				{ map: beams('#efe6cf', '#6b4a2c'), tile: 0.6, cornice: '#e8dcc0' },
				{
					map: plasterRose('#f3e7cf', '#b8913e', '#e9d6a8', aspect),
					tile: 0,
					cornice: '#c9a04a',
					pendant: brass
				}
			][i];
		case 'snow':
			return [
				{
					map: beams('#7a5232', '#3e2614'),
					tile: 0.7,
					cornice: '#3e2614',
					pendant: { metal: '#2a2420', shade: 'cone' as const, glass: '#ffd9a0' }
				},
				{ map: beams('#dfe8f0', '#9fb6cc'), tile: 0.6, cornice: '#f6f2ea' },
				{ map: beams('#efe4d0', '#7a5232'), tile: 0.6, cornice: '#e6d8bc' },
				{ map: coffers('#3a2414', '#5a1a16'), tile: 0.5, cornice: '#c9a04a', pendant: brass }
			][i];
		case 'office':
			return {
				map: tin(i === 1 ? '#9a6a3e' : '#b9b2a2'),
				tile: 0.5,
				cornice: '#7a5a34',
				pendant: { metal: '#7a4a24', shade: 'cone' as const, glass: '#ffe2a8' }
			};
		case 'retro': {
			const a = acoustic();
			return { map: a.map, glow: a.glow, tile: 0.6, cornice: '#b8b2a4' };
		}
		// SPIKE-008: cracked, stained plaster with cobwebs
		case 'haunted':
			return hauntedCeiling(i, aspect);
		// SPIKE-009: the courthouse: a dark oak coffered courtroom, plaster roses in chambers and the jury room, limewashed beams over the cells
		case 'courthouse':
			return [
				{ map: coffers('#2a1c10', '#3b2817'), tile: 0.5, cornice: '#2a1a0e', pendant: brass },
				{
					map: plasterRose('#f2ead6', '#c8b890', '#e8dcc0', aspect),
					tile: 0,
					cornice: '#5a2418',
					pendant: { metal: '#7a4a24', shade: 'cone' as const, glass: '#d8f0c8' }
				},
				{ map: beams('#e4ded0', '#5a5448'), tile: 0.6, cornice: '#3a4a3c' },
				{
					map: plasterRose('#e8dcc4', '#8a2a22', '#d8c8a8', aspect),
					tile: 0,
					cornice: '#2a140a',
					pendant: brass
				}
			][i];
		case 'space': {
			const h = hull();
			return { map: h.map, glow: h.glow, tile: 0.6, cornice: '#3a4048', rough: 0.45 };
		}
		case 'ryokan': // SPIKE-010
			return ryokanCeiling(i);
		// SPIKE-011: the museum: a glazed skylight over the fossils, a starry tomb ceiling over Egypt,
		// whitewashed beams in the archive, a plaster rose in the curator's office
		case 'museum':
			return [
				{ map: skylight(false).map, tile: 0.75, cornice: '#4e5c6a', pendant: brass },
				{ map: tombStars(), tile: 0.6, cornice: '#c9973f' },
				{ map: beams('#e6e2d6', '#5a4a36'), tile: 0.6, cornice: '#23302a' },
				{
					map: plasterRose('#efe6d2', '#8a6a3a', '#e2d2b0', aspect),
					tile: 0,
					cornice: '#2a120a',
					pendant: brass
				}
			][i];
		default:
			return null;
	}
};

/** Interior wall lines between rooms (they match `buildHouse`'s walls), split where the rooms change. */
const INNER: { along: 'x' | 'z'; at: number; from: number; to: number }[] = [
	{ along: 'z', at: 0.5, from: -2.5, to: 0.5 },
	{ along: 'x', at: 0.5, from: -2.5, to: -0.5 },
	{ along: 'x', at: 0.5, from: -0.5, to: 0.5 },
	{ along: 'x', at: 0.5, from: 0.5, to: 2.5 },
	{ along: 'z', at: -0.5, from: 0.5, to: 2.5 }
];

const roomAt = (rooms: RoomDef[], x: number, z: number): RoomDef | undefined =>
	rooms.find((r) => x >= r.x[0] && x <= r.x[1] && z >= r.z[0] && z <= r.z[1]);

/** A wallpaper material for a face `w` × `h` (the room's paper, repeated every 0.5). */
const paper = (room: RoomDef | undefined, w: number, h: number, owned: Texture[]): Material => {
	if (!room) return new MeshStandardMaterial({ color: '#d8d0c0', roughness: 0.85 });
	const t = room.paper.clone();
	t.repeat.set(w / 0.5, h / 0.5);
	t.needsUpdate = true;
	owned.push(t);
	return new MeshStandardMaterial({ map: t, roughness: 0.85 });
};

/** Builds the theme's ceilings (or sky); `dispose` frees what it made. */
export const buildCeilings = (
	theme: string,
	rooms: RoomDef[],
	heights: { outer: number; inner: number },
	night: boolean
): { group: Group; dispose: () => void } => {
	const group = new Group();
	group.name = 'walk-ceilings';
	const textures: Texture[] = [];
	const add = (m: Mesh): Mesh => {
		m.castShadow = false;
		m.receiveShadow = false;
		group.add(m);
		return m;
	};
	const H = heights.outer;
	if (theme === 'garden' || H < 1) {
		// outdoors: a sky dome over the garden
		const map = sky(night);
		textures.push(map);
		const dome = add(
			new Mesh(
				new SphereGeometry(40, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2),
				new MeshBasicMaterial({ map, side: BackSide, depthWrite: false, fog: false })
			)
		);
		dome.position.y = -2;
		dome.renderOrder = -1;
	} else {
		rooms.forEach((room, i) => {
			const look = lookOf(theme, i, room);
			if (!look) return;
			const w = room.x[1] - room.x[0];
			const d = room.z[1] - room.z[0];
			const cx = (room.x[0] + room.x[1]) / 2;
			const cz = (room.z[0] + room.z[1]) / 2;
			const map = look.map.clone();
			const glow = look.glow?.clone();
			for (const t of [map, glow]) {
				if (!t) continue;
				if (look.tile) t.repeat.set(w / look.tile, d / look.tile);
				t.needsUpdate = true;
				textures.push(t);
			}
			textures.push(look.map, ...(look.glow ? [look.glow] : []));
			const plane = add(
				new Mesh(
					new PlaneGeometry(w, d),
					new MeshStandardMaterial({
						map,
						emissiveMap: glow ?? null,
						emissive: glow ? '#ffffff' : '#000000',
						emissiveIntensity: glow ? (night ? 1.6 : 0.9) : 0,
						roughness: look.rough ?? 0.9
					})
				)
			);
			plane.rotation.x = Math.PI / 2; // facing down
			plane.position.set(cx, H, cz);
			// a cornice round the room's edge
			const cornice = new MeshStandardMaterial({ color: look.cornice, roughness: 0.6 });
			for (const [sx, sz, px, pz] of [
				[w, 0.05, cx, room.z[0] + 0.025],
				[w, 0.05, cx, room.z[1] - 0.025],
				[0.05, d, room.x[0] + 0.025, cz],
				[0.05, d, room.x[1] - 0.025, cz]
			])
				add(new Mesh(new BoxGeometry(sx, 0.07, sz), cornice)).position.set(px, H - 0.035, pz);
			// a pendant lamp over the middle of the room
			const p = look.pendant;
			if (p) {
				const metal = new MeshStandardMaterial({ color: p.metal, metalness: 0.8, roughness: 0.35 });
				const drop = 0.32;
				add(new Mesh(new CylinderGeometry(0.004, 0.004, drop, 6), metal)).position.set(
					cx,
					H - drop / 2,
					cz
				);
				add(new Mesh(new CylinderGeometry(0.03, 0.03, 0.012, 16), metal)).position.set(
					cx,
					H - 0.006,
					cz
				);
				const glass = new MeshStandardMaterial({
					color: p.glass,
					emissive: p.glass,
					emissiveIntensity: night ? 2.2 : 0.5,
					roughness: 0.3
				});
				if (p.shade === 'globe')
					add(new Mesh(new SphereGeometry(0.045, 20, 14), glass)).position.set(
						cx,
						H - drop - 0.03,
						cz
					);
				else {
					add(new Mesh(new ConeGeometry(0.07, 0.06, 20, 1, true), metal)).position.set(
						cx,
						H - drop - 0.02,
						cz
					);
					add(new Mesh(new SphereGeometry(0.022, 14, 10), glass)).position.set(
						cx,
						H - drop - 0.035,
						cz
					);
				}
			}
		});
		// the interior walls, raised to the ceiling in each side's wallpaper
		const h = H - heights.inner;
		if (h > 0.02)
			for (const s of INNER) {
				const L = s.to - s.from;
				const mid = (s.from + s.to) / 2;
				const [x, z] = s.along === 'x' ? [mid, s.at] : [s.at, mid];
				const t = 0.08;
				// faces in BoxGeometry order: +x, -x, +y, -y, +z, -z
				const side = (dx: number, dz: number) => roomAt(rooms, x + dx * 0.2, z + dz * 0.2);
				const plain = new MeshStandardMaterial({ color: '#d8d0c0', roughness: 0.85 });
				const mats =
					s.along === 'x'
						? [
								plain,
								plain,
								plain,
								plain,
								paper(side(0, 1), L, h, textures),
								paper(side(0, -1), L, h, textures)
							]
						: [
								paper(side(1, 0), L, h, textures),
								paper(side(-1, 0), L, h, textures),
								plain,
								plain,
								plain,
								plain
							];
				const box = add(
					new Mesh(new BoxGeometry(s.along === 'x' ? L : t, h, s.along === 'x' ? t : L), mats)
				);
				box.position.set(x, heights.inner + h / 2, z);
			}
	}
	return {
		group,
		dispose: () => {
			group.traverse((o) => {
				const m = o as Mesh;
				if (!m.isMesh) return;
				m.geometry.dispose();
				for (const mat of [m.material].flat()) mat.dispose();
			});
			for (const t of textures) t.dispose();
		}
	};
};
