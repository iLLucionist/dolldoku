/**
 * SPIKE-002 (throwaway): "world" labels: A–E and 1–5 on the rim around the board (on all four sides,
 * each readable from its own side, like a printed game board), and room plates that stand on each
 * room's camera-facing wall. Text is SDF (troika-three-text), so it stays sharp at any zoom. Round 4:
 * the rim's band, lettering, highlight and the plates follow the theme (`ui-themes.ts`). Round 5: the
 * band stays painted in the house, but the letters are drawn in the top layer after the post chain
 * (like the plaques), hidden by the house's depth, so the tilt-shift blur never smears them and the
 * hover highlight doesn't re-render the house.
 */
import { Box3, Group, MeshStandardMaterial, Vector3 } from 'three';
import { Text } from 'troika-three-text';
import type { RoomDef } from './house.ts';
import { block, wood } from './kit.ts';
import { occludeByHouse } from './toplayer.ts';
import { disposeUiMats } from './ui-mats.ts';
import { RIM, IN as RIM_IN, OUT as RIM_OUT } from './ui-rim.ts';
import { disposeInks, sdf } from './ui-text.ts';
import { UI } from './ui-themes.ts';

export { RIM };
const COLS = 'ABCDE';

export type WorldLabels = {
	/** Everything that lives in the house: the rim band (and pinstripes) and, at first, the plaques. */
	root: Group;
	/** The painted band under the letters (in the house). */
	rim: Group;
	/** The rim letters, for the top layer (drawn after post, occluded by the house's depth). */
	letters: Group;
	/** Every rim letter by its text (each appears on two sides), for the hover highlight. */
	marks: Map<string, Text[]>;
	/** The room plaques, each with its plate's local bounds. */
	plaques: { group: Group; room: RoomDef; box: Box3 }[];
	/** The letters' resting and hovered inks (top-layer materials, freed with the labels). */
	inks: { rest: MeshStandardMaterial; lit: MeshStandardMaterial };
};

const R = UI.rim;

/** A top-layer ink: paint with an optional glow, dropped where the house is in front of it. */
const letterInk = (rough: number, glow?: [string, number]): MeshStandardMaterial => {
	const m = new MeshStandardMaterial({
		roughness: rough,
		emissive: glow?.[0] ?? '#000000',
		emissiveIntensity: glow?.[1] ?? 0
	});
	occludeByHouse(m);
	return m;
};

/** One side of the rim, turned by `angle`: its letters lie flat, upright for someone looking from outside that side. */
const side = (
	labels: string[],
	angle: number,
	onSync: () => void,
	marks: Map<string, Text[]>,
	paint: MeshStandardMaterial
): Group => {
	const g = new Group();
	g.rotation.y = angle;
	labels.forEach((s, i) => {
		const t = sdf(s, 0.3, R.ink, R.letters, paint, onSync);
		marks.set(s, [...(marks.get(s) ?? []), t]);
		t.rotation.x = -Math.PI / 2;
		t.position.set(i - 2, R.top + 0.003, RIM);
		g.add(t);
	});
	return g;
};

/** Two painted pinstripes framing the letters on one side (Victorian), in the house. */
const stripes = (angle: number): Group => {
	const g = new Group();
	g.rotation.y = angle;
	const cream = wood(R.stripes!, undefined, 0.6);
	for (const z of [RIM - 0.2, RIM + 0.2])
		g.add(block([2 * z, 0.004, 0.018], cream, [0, R.top, z], 0.002));
	return g;
};

/** The theme's name plate (front +z); `onWall` for room plates, false on the shelf. */
export const nameplate = (name: string, onSync: () => void, onWall = false): Group =>
	UI.plate(name, onSync, onWall);

/** Builds the rim (band in the house, letters for the top layer) and the room plaques; `onSync` fires when a glyph atlas is ready. */
export const buildWorldLabels = (rooms: RoomDef[], onSync: () => void): WorldLabels => {
	const nums = ['1', '2', '3', '4', '5'];
	// the resting paint, and the hovered tile's (it glows softly, readable in the gaslight mood too)
	const inks = { rest: letterInk(0.5, R.inkGlow), lit: letterInk(0.4, R.glow) };
	const rim = new Group();
	const letters = new Group();
	const marks = new Map<string, Text[]>();
	if (R.band) rim.add(R.band(onSync));
	// front (+z) and back (-z) carry the columns, right (+x) and left (-x) the rows
	const turns = [0, Math.PI, Math.PI / 2, -Math.PI / 2];
	const sets = [[...COLS], [...COLS].reverse(), [...nums].reverse(), nums];
	letters.add(...turns.map((a, i) => side(sets[i], a, onSync, marks, inks.rest)));
	if (R.stripes) rim.add(...turns.map(stripes));
	const plaques = rooms.map((room) => {
		const group = nameplate(room.name, onSync, true);
		// the plate's own outline (built at the origin, unturned), for keeping it off the letters
		return { group, room, box: new Box3().setFromObject(group) };
	});
	const root = new Group();
	root.add(rim, ...plaques.map((p) => p.group));
	return { root, rim, letters, marks, plaques, inks };
};

/** True where a rim letter (or its lit, larger self) lies: the band's middle stretch on each side. */
const onLetters = (x: number, z: number): boolean => {
	const [ax, az] = [Math.abs(x), Math.abs(z)];
	const band = (a: number) => a > RIM_IN - 0.02 && a < RIM_OUT + 0.02;
	return (band(ax) && az < 2.25) || (band(az) && ax < 2.25);
};

const corner = new Vector3();

/**
 * Whether a plaque, seen along `view` (unit, toward an orthographic camera), covers any rim letter:
 * its outline is projected down the view onto the board and sampled on a 5 × 3 grid.
 */
const coversLetters = (g: Group, box: Box3, view: Vector3): boolean => {
	g.updateMatrix();
	const ground = [box.min.x, box.max.x].flatMap((x) =>
		[box.min.y, box.max.y].map((y) => {
			corner.set(x, y, 0).applyMatrix4(g.matrix);
			const k = corner.y / view.y;
			return [corner.x - view.x * k, corner.z - view.z * k];
		})
	);
	// ground: [x0y0, x0y1, x1y0, x1y1]
	const lerp = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);
	for (const s of [0, 0.25, 0.5, 0.75, 1])
		for (const t of [0, 0.5, 1]) {
			const [x, z] = lerp(lerp(ground[0], ground[2], s), lerp(ground[1], ground[3], s), t);
			if (onLetters(x, z)) return true;
		}
	return false;
};

const view = new Vector3();

/**
 * Stands each plaque at its tag point (on the room's camera-facing wall), turned toward the camera,
 * then slides it back toward its room's middle until it no longer covers a rim letter (the plaques
 * draw on top of everything, so one at an outer wall would hide the letters in front of it).
 */
export const placePlaques = (
	w: WorldLabels,
	at: (room: RoomDef) => Vector3,
	dx: number,
	dz: number,
	phi: number
): void => {
	view.set(dx, Math.cos(phi), dz);
	for (const p of w.plaques) {
		const g = p.group;
		g.position.copy(at(p.room));
		// tip back toward the camera's elevation, so the plate faces it in Top view too
		g.rotation.set(-(Math.PI / 2 - phi) * 0.9, Math.atan2(dx, dz), 0);
		// edge-on (Side view) the letters fade out anyway and the projection runs away
		if (view.y < 0.2) continue;
		const cx = (p.room.x[0] + p.room.x[1]) / 2;
		const cz = (p.room.z[0] + p.room.z[1]) / 2;
		for (let i = 0; i < 30 && coversLetters(g, p.box, view); i++) {
			const [ox, oz] = [cx - g.position.x, cz - g.position.z];
			const len = Math.hypot(ox, oz);
			if (len < 0.05) break;
			const step = Math.min(0.04, len) / len;
			g.position.x += ox * step;
			g.position.z += oz * step;
		}
	}
};

/** Frees the SDF text meshes, the theme's baked rim band, inks and ornament materials (the kit owns the rest). */
export const disposeWorldLabels = (w: WorldLabels): void => {
	const all = [w.root, w.letters, ...w.plaques.map((p) => p.group)];
	for (const g of all)
		g.traverse((o) => {
			if (o instanceof Text) o.dispose();
			else if (o.userData.owned)
				o.traverse((m) => (m as { geometry?: { dispose: () => void } }).geometry?.dispose());
		});
	w.inks.rest.dispose();
	w.inks.lit.dispose();
	disposeInks();
	disposeUiMats();
};

/**
 * Lights the hovered tile's column letter and row number on the rim (in the theme's highlight, a
 * little larger), so "B3" reads at a glance; null clears it. Returns true when anything changed (the
 * letters are in the top layer: a redraw is enough, the house picture stays).
 */
export const highlightRim = (w: WorldLabels, col: string | null, row: string | null): boolean => {
	let changed = false;
	for (const [s, texts] of w.marks) {
		const lit = s === col || s === row;
		for (const t of texts) {
			const color = lit ? R.lit : R.ink;
			if (t.color === color) continue;
			t.color = color;
			t.material = lit ? w.inks.lit : w.inks.rest;
			t.scale.setScalar(lit ? 1.3 : 1);
			changed = true;
		}
	}
	return changed;
};
