/**
 * SPIKE-002 (throwaway): "world" labels: A–E and 1–5 painted on the wooden rim around the board
 * (on all four sides, each readable from its own side, like a printed game board), and brass room
 * nameplates that stand on each room's camera-facing wall. Text is SDF (troika-three-text), so it
 * stays sharp at any zoom and is lit like everything else.
 */
import fontUrl from '@fontsource/cinzel/files/cinzel-latin-700-normal.woff?url';
import { Group, MeshStandardMaterial, type Vector3 } from 'three';
import { Text } from 'troika-three-text';
import type { RoomDef } from './house.ts';
import { block, mesh, rbox, wood } from './kit.ts';

/** Where the painted letters sit: the middle of the rim between the outer walls and the base edge. */
export const RIM = 2.86;
const COLS = 'ABCDE';

export type WorldLabels = {
	root: Group;
	rim: Group;
	/** Every painted rim letter by its text (each appears on two sides), for the hover highlight. */
	marks: Map<string, Text[]>;
	plaques: { group: Group; room: RoomDef }[];
};

const paint = new MeshStandardMaterial({ roughness: 0.5 });
/** The hovered tile's letters: gold paint that glows softly, readable in the gaslight mood too. */
const litPaint = new MeshStandardMaterial({
	roughness: 0.4,
	emissive: '#ff9a2a',
	emissiveIntensity: 2.2
});

/** A centered SDF text mesh in the xy plane facing +z. */
const text = (s: string, size: number, color: string, onSync: () => void): Text => {
	const t = new Text();
	t.text = s;
	t.font = fontUrl;
	t.fontSize = size;
	t.color = color;
	t.anchorX = 'center';
	t.anchorY = 'middle';
	t.letterSpacing = 0.04;
	t.material = paint;
	t.sync(onSync);
	return t;
};

/** One side of the rim: its labels lie flat, upright for someone looking from outside that side. */
const side = (
	labels: string[],
	angle: number,
	onSync: () => void,
	marks: Map<string, Text[]>
): Group => {
	const g = new Group();
	g.rotation.y = angle;
	const cream = wood('#f3e6c8', undefined, 0.6);
	labels.forEach((s, i) => {
		const t = text(s, 0.3, RIM_INK, onSync);
		marks.set(s, [...(marks.get(s) ?? []), t]);
		t.rotation.x = -Math.PI / 2;
		t.position.set(i - 2, 0.003, RIM);
		g.add(t);
	});
	// two painted pinstripes framing the letters
	for (const z of [RIM - 0.2, RIM + 0.2])
		g.add(block([2 * z, 0.004, 0.018], cream, [0, 0, z], 0.002));
	return g;
};

/** Polished pale brass, light enough for dark engraved text to read. */
const plate = new MeshStandardMaterial({ color: '#f0cf86', metalness: 0.85, roughness: 0.28 });

/** A brass nameplate on a small dark backing, text engraved in dark brown; its front faces +z. */
export const nameplate = (name: string, onSync: () => void): Group => {
	const w = 0.085 * name.length + 0.16;
	const t = text(name, 0.1, '#2a1a10', onSync);
	t.position.z = 0.016;
	const g = new Group();
	g.add(
		mesh(rbox(w + 0.04, 0.19, 0.02, 0.008), wood('#3b2418'), [0, 0, -0.004]),
		mesh(rbox(w, 0.15, 0.02, 0.01), plate, [0, 0, 0.004]),
		t
	);
	g.rotation.order = 'YXZ';
	return g;
};

/** Builds the rim letters and the room plaques; `onSync` fires when a glyph atlas is ready. */
export const buildWorldLabels = (rooms: RoomDef[], onSync: () => void): WorldLabels => {
	const nums = ['1', '2', '3', '4', '5'];
	const rim = new Group();
	const marks = new Map<string, Text[]>();
	// front (+z) and back (-z) carry the columns, right (+x) and left (-x) the rows
	rim.add(
		side([...COLS], 0, onSync, marks),
		side([...COLS].reverse(), Math.PI, onSync, marks),
		side([...nums].reverse(), Math.PI / 2, onSync, marks),
		side(nums, -Math.PI / 2, onSync, marks)
	);
	const plaques = rooms.map((room) => ({ group: nameplate(room.name, onSync), room }));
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

/** Frees the SDF text meshes (the kit owns the other geometry and materials). */
export const disposeWorldLabels = (w: WorldLabels): void => {
	w.root.traverse((o) => {
		if (o instanceof Text) o.dispose();
	});
	paint.dispose();
	litPaint.dispose();
	plate.dispose();
};

const RIM_INK = '#f6ead0';
const RIM_LIT = '#ffb040';

/**
 * Softly lights the hovered tile's column letter and row number on the rim (warm gold, a little
 * larger), so "B3" reads at a glance; null clears it. Returns true when anything changed.
 */
export const highlightRim = (w: WorldLabels, col: string | null, row: string | null): boolean => {
	let changed = false;
	for (const [s, texts] of w.marks) {
		const lit = s === col || s === row;
		for (const t of texts) {
			const color = lit ? RIM_LIT : RIM_INK;
			if (t.color === color) continue;
			t.color = color;
			t.material = lit ? litPaint : paint;
			t.scale.setScalar(lit ? 1.3 : 1);
			changed = true;
		}
	}
	return changed;
};
