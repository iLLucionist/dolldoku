/**
 * SPIKE-002 (throwaway): "world" labels: A–E and 1–5 painted on the rim around the board (on all
 * four sides, each readable from its own side, like a printed game board), and room plates that
 * stand on each room's camera-facing wall. Text is SDF (troika-three-text), so it stays sharp at any
 * zoom and is lit like everything else. Round 4: the rim's band, lettering, highlight and the plates
 * follow the theme (`ui-themes.ts`).
 */
import { Group, type Vector3 } from 'three';
import { Text } from 'troika-three-text';
import type { RoomDef } from './house.ts';
import { block, wood } from './kit.ts';
import { disposeUiMats } from './ui-mats.ts';
import { RIM } from './ui-rim.ts';
import { disposeInks, ink, sdf } from './ui-text.ts';
import { UI } from './ui-themes.ts';

export { RIM };
const COLS = 'ABCDE';

export type WorldLabels = {
	root: Group;
	rim: Group;
	/** Every painted rim letter by its text (each appears on two sides), for the hover highlight. */
	marks: Map<string, Text[]>;
	plaques: { group: Group; room: RoomDef }[];
};

const R = UI.rim;
/** The resting rim letters' paint, and the hovered tile's (it glows softly, readable in the gaslight mood too). */
const paint = ink(0.5, R.inkGlow);
const litPaint = ink(0.4, R.glow);

/** One side of the rim: its labels lie flat, upright for someone looking from outside that side. */
const side = (
	labels: string[],
	angle: number,
	onSync: () => void,
	marks: Map<string, Text[]>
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
	// two painted pinstripes framing the letters
	if (R.stripes) {
		const cream = wood(R.stripes, undefined, 0.6);
		for (const z of [RIM - 0.2, RIM + 0.2])
			g.add(block([2 * z, 0.004, 0.018], cream, [0, 0, z], 0.002));
	}
	return g;
};

/** The theme's name plate (front +z); `onWall` for room plates, false on the shelf. */
export const nameplate = (name: string, onSync: () => void, onWall = false): Group =>
	UI.plate(name, onSync, onWall);

/** Builds the rim letters (on the theme's band) and the room plaques; `onSync` fires when a glyph atlas is ready. */
export const buildWorldLabels = (rooms: RoomDef[], onSync: () => void): WorldLabels => {
	const nums = ['1', '2', '3', '4', '5'];
	const rim = new Group();
	const marks = new Map<string, Text[]>();
	if (R.band) rim.add(R.band(onSync));
	// front (+z) and back (-z) carry the columns, right (+x) and left (-x) the rows
	rim.add(
		side([...COLS], 0, onSync, marks),
		side([...COLS].reverse(), Math.PI, onSync, marks),
		side([...nums].reverse(), Math.PI / 2, onSync, marks),
		side(nums, -Math.PI / 2, onSync, marks)
	);
	const plaques = rooms.map((room) => ({ group: nameplate(room.name, onSync, true), room }));
	const root = new Group();
	root.add(rim, ...plaques.map((p) => p.group));
	return { root, rim, marks, plaques };
};

/** Stands each plaque at its tag point (on the room's camera-facing wall), turned toward the camera. */
export const placePlaques = (
	w: WorldLabels,
	at: (room: RoomDef) => Vector3,
	dx: number,
	dz: number,
	phi: number
): void => {
	for (const p of w.plaques) {
		p.group.position.copy(at(p.room));
		// tip back toward the camera's elevation, so the plate faces it in Top view too
		p.group.rotation.set(-(Math.PI / 2 - phi) * 0.9, Math.atan2(dx, dz), 0);
	}
};

/** Frees the SDF text meshes, the theme's baked rim band, inks and ornament materials (the kit owns the rest). */
export const disposeWorldLabels = (w: WorldLabels): void => {
	w.root.traverse((o) => {
		if (o instanceof Text) o.dispose();
		else if (o.userData.owned)
			o.traverse((m) => (m as { geometry?: { dispose: () => void } }).geometry?.dispose());
	});
	disposeInks();
	disposeUiMats();
};

/**
 * Lights the hovered tile's column letter and row number on the rim (in the theme's highlight, a
 * little larger), so "B3" reads at a glance; null clears it. Returns true when anything changed.
 */
export const highlightRim = (w: WorldLabels, col: string | null, row: string | null): boolean => {
	let changed = false;
	for (const [s, texts] of w.marks) {
		const lit = s === col || s === row;
		for (const t of texts) {
			const color = lit ? R.lit : R.ink;
			if (t.color === color) continue;
			t.color = color;
			t.material = lit ? litPaint : paint;
			t.scale.setScalar(lit ? 1.3 : 1);
			changed = true;
		}
	}
	return changed;
};
