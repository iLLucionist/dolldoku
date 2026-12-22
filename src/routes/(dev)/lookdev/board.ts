/**
 * SPIKE-002 (throwaway): board readability: A–E / 1–5 labels on the edges facing the camera, a
 * subtle cell grid, a hover marker, floating room name tags, and the wall cutaway (fold, lower or
 * fade) driven by the camera's orbit.
 */
import {
	Group,
	MathUtils,
	Mesh,
	MeshBasicMaterial,
	PlaneGeometry,
	Scene,
	Sprite,
	SpriteMaterial,
	type Material,
	Vector2
} from 'three';
import { F, type RoomDef, type WallRig } from './house.ts';
import { cellMarker, gridLines, label } from './textures.ts';
import { occludeByHouse } from './toplayer.ts';
import { UI } from './ui-themes.ts';

/** Labels and room tags render in this scene after the blur and grade, so they stay crisp. */
export const overlay = new Scene();

export const N = 5;

/** Grid shader inputs: hover point (board x, z), whether it's on the board, faint and focus opacity, spot radius. */
export const gridUniforms = {
	uHover: { value: new Vector2() },
	uOn: { value: 0 },
	uBase: { value: 0.12 },
	uFocus: { value: 0.9 },
	uRadius: { value: 1.6 }
};
export const COLS = 'ABCDE';

export type Cutaway = 'xray' | 'fold' | 'lower' | 'fade' | 'off';

/**
 * X-ray inputs shared by every wall: cursor (0..1, y up), drawing-buffer size, hole radius (fraction
 * of screen height), whether the cursor is on the board, the view depth of the hovered floor point
 * (walls in front of it open up), and the master switch.
 */
export const xray = {
	uXCursor: { value: new Vector2(0.5, 0.5) },
	uXRes: { value: new Vector2(1, 1) },
	uXRadius: { value: 0.14 },
	uXOn: { value: 0 },
	uXDepth: { value: 0 },
	uXEnable: { value: 0 }
};

/**
 * Smooth alpha (round 2 used a Bayer dither, which looks grainy without temporal antialiasing):
 * the wall's own fade times a soft circular hole round the cursor, for parts in front of the
 * hovered point. Walls are drawn as transparent, sorted back to front, after the opaque scene.
 */
const XRAY_GLSL = `
	float xAlpha = 1.0;
	if (uXEnable > 0.5) {
		vec2 xd = (gl_FragCoord.xy / uXRes - uXCursor) * vec2(uXRes.x / uXRes.y, 1.0);
		float inFront = smoothstep(uXDepth + 0.05, uXDepth - 0.25, -vViewPosition.z);
		float hole = (1.0 - smoothstep(uXRadius * 0.35, uXRadius, length(xd))) * uXOn * inFront;
		xAlpha = min(uXWall, 1.0 - hole * 0.9);
		if (xAlpha < 0.01) discard;
	}
`;

/** Patches a wall's materials once with the x-ray shader; its own fade lives in `userData.xWall`. */
const patchWall = (w: WallRig): { value: number } => {
	const existing = w.pivot.userData.xWall as { value: number } | undefined;
	if (existing) return existing;
	const uXWall = { value: 1 };
	w.pivot.userData.xWall = uXWall;
	for (const m of w.mats as (Material & { isMeshStandardMaterial?: boolean })[]) {
		if (!m.isMeshStandardMaterial) continue;
		m.onBeforeCompile = (shader) => {
			Object.assign(shader.uniforms, xray, { uXWall });
			shader.fragmentShader = shader.fragmentShader
				.replace(
					'void main() {',
					'uniform vec2 uXCursor, uXRes; uniform float uXRadius, uXOn, uXDepth, uXEnable, uXWall;\nvoid main() {'
				)
				.replace(
					'#include <clipping_planes_fragment>',
					'#include <clipping_planes_fragment>' + XRAY_GLSL
				)
				.replace(
					'#include <opaque_fragment>',
					'diffuseColor.a *= xAlpha;\n#include <opaque_fragment>'
				);
		};
		m.customProgramCacheKey = () => 'xray-wall';
		m.needsUpdate = true;
	}
	return uXWall;
};
export type Board = {
	root: Group;
	cols: Sprite[];
	rows: Sprite[];
	tags: { sprite: Sprite; room: RoomDef }[];
	grid: Mesh;
	marker: Mesh;
};

const sprite = (text: string, h: number, round = false): Sprite => {
	const { map, aspect } = label(text, round);
	const s = new Sprite(
		new SpriteMaterial({ map, depthTest: false, transparent: true, toneMapped: false })
	);
	s.scale.set(h * aspect, h, 1);
	s.renderOrder = 10;
	return s;
};

/** Builds labels, grid, marker and room tags. */
export const buildBoard = (rooms: RoomDef[]): Board => {
	const root = new Group();
	const cols = [...COLS].map((c) => sprite(c, 0.3, true));
	const rows = Array.from({ length: N }, (_, i) => sprite(String(i + 1), 0.3, true));
	const tags = rooms.map((room) => ({ sprite: sprite(room.name, 0.2), room }));
	const gridMat = new MeshBasicMaterial({
		map: gridLines(N),
		transparent: true,
		depthWrite: false,
		polygonOffset: true,
		polygonOffsetFactor: -2
	});
	// SimCity-style: the grid is faint everywhere and strong in a soft circle round the hovered point.
	gridMat.onBeforeCompile = (shader) => {
		Object.assign(shader.uniforms, gridUniforms);
		shader.fragmentShader = shader.fragmentShader
			.replace(
				'void main() {',
				'uniform vec2 uHover; uniform float uOn, uBase, uFocus, uRadius;\nvoid main() {'
			)
			.replace(
				'#include <map_fragment>',
				`#include <map_fragment>
				vec2 gp = vec2(vMapUv.x * ${N.toFixed(1)} - ${(N / 2).toFixed(1)}, ${(N / 2).toFixed(1)} - vMapUv.y * ${N.toFixed(1)});
				float spot = (1.0 - smoothstep(uRadius * 0.3, uRadius, distance(gp, uHover))) * uOn;
				diffuseColor.a *= mix(uBase, uFocus, spot);`
			);
	};
	const grid = new Mesh(new PlaneGeometry(N, N), gridMat);
	grid.rotation.x = -Math.PI / 2;
	grid.position.y = F + 0.026;
	grid.renderOrder = 2;
	const marker = new Mesh(
		new PlaneGeometry(0.98, 0.98),
		new MeshBasicMaterial({
			map: cellMarker(),
			transparent: true,
			depthWrite: false,
			color: UI.marker,
			polygonOffset: true,
			polygonOffsetFactor: -3
		})
	);
	marker.rotation.x = -Math.PI / 2;
	marker.position.y = F + 0.03;
	marker.visible = false;
	marker.renderOrder = 3;
	// grid and marker follow the cursor, so they live in the top layer, hidden by the house's depth
	occludeByHouse(gridMat);
	occludeByHouse(marker.material);
	root.add(grid, marker);
	overlay.add(root, ...cols, ...rows, ...tags.map((t) => t.sprite));
	return { root, cols, rows, tags, grid, marker };
};

/** The cell (column 0..4, row 0..4) under a floor point, or null off the board. */
export const cellAt = (x: number, z: number): [number, number] | null => {
	const c = Math.floor(x + N / 2);
	const r = Math.floor(z + N / 2);
	return c >= 0 && c < N && r >= 0 && r < N ? [c, r] : null;
};

/** A cell's name, e.g. "C3". */
export const cellName = ([c, r]: [number, number]): string => `${COLS[c]}${r + 1}`;

/** Moves the labels to the board edges facing the camera and the room tags toward each room's front. */
export const placeLabels = (b: Board, dx: number, dz: number, tagHeight: number): void => {
	const sz = dz >= 0 ? 1 : -1;
	const sx = dx >= 0 ? 1 : -1;
	const edge = N / 2 + 0.42;
	b.cols.forEach((s, i) => s.position.set(i - N / 2 + 0.5, 0.12, sz * edge));
	b.rows.forEach((s, i) => s.position.set(sx * edge, 0.12, i - N / 2 + 0.5));
	// a label row seen edge-on (side view) would stack up: fade it out
	for (const s of b.cols) s.material.opacity = smooth(0.12, 0.35, Math.abs(dz));
	for (const s of b.rows) s.material.opacity = smooth(0.12, 0.35, Math.abs(dx));
	for (const { sprite: s, room } of b.tags) {
		const cx = (room.x[0] + room.x[1]) / 2;
		const cz = (room.z[0] + room.z[1]) / 2;
		const hx = (room.x[1] - room.x[0]) / 2;
		const hz = (room.z[1] - room.z[0]) / 2;
		// the point on the room's outline in the camera's direction: on the lowered front wall
		const t = Math.min(hx / Math.max(Math.abs(dx), 1e-3), hz / Math.max(Math.abs(dz), 1e-3));
		s.position.set(cx + dx * t, tagHeight, cz + dz * t);
	}
};

const smooth = (a: number, b: number, x: number): number => MathUtils.smoothstep(x, a, b);

/**
 * Eases every wall toward its cutaway state for a camera looking from horizontal direction
 * (dx, dz) with tilt `tilt` (0 = top-down, 1 = level). Returns true while anything still moves.
 */
export const updateCutaway = (
	walls: WallRig[],
	dx: number,
	dz: number,
	tilt: number,
	mode: Cutaway,
	fold: number,
	xr: { angle: number; min: number } = { angle: 60, min: 0.15 }
): boolean => {
	let moving = false;
	const lean = smooth(0.12, 0.45, tilt);
	xray.uXEnable.value = mode === 'xray' ? 1 : 0;
	// x-ray: a wall fades when the angle between its outside and the camera is under `angle`
	const c0 = Math.cos(MathUtils.degToRad(Math.min(179, xr.angle + 20)));
	const c1 = Math.cos(MathUtils.degToRad(xr.angle));
	for (const w of walls) {
		const d = w.n[0] * dx + w.n[1] * dz;
		const target =
			mode === 'off'
				? 0
				: mode === 'xray'
					? smooth(c0, c1, w.outer ? d : Math.abs(d)) * lean
					: (w.outer ? smooth(0.0, 0.25, d) : smooth(0.3, 0.75, Math.abs(d))) * lean;
		const cur = (w.pivot.userData.f as number | undefined) ?? 0;
		const f = Math.abs(target - cur) < 0.002 ? target : MathUtils.lerp(cur, target, 0.18);
		if (f !== target) moving = true;
		w.pivot.userData.f = f;
		w.pivot.rotation.order = 'YXZ';
		const folds = mode === 'fold' && w.outer;
		w.pivot.rotation.x = folds ? -f * fold : 0;
		const low = (w.outer ? 0.22 : 0.14) / w.h;
		w.content.scale.y =
			mode === 'lower' || (mode === 'fold' && !w.outer) ? MathUtils.lerp(1, low, f) : 1;
		// hung pieces (pictures, wreaths, windows) hide on a lowered wall instead of squashing flat
		if (w.hung) w.hung.visible = w.content.scale.y > 0.85;
		const xWall = mode === 'xray' ? MathUtils.lerp(1, xr.min, f) : 1;
		patchWall(w).value = xWall;
		const opacity = mode === 'fade' ? MathUtils.lerp(1, 0.15, f) : 1;
		for (const m of w.mats as (Material & { opacity: number })[]) {
			// x-ray walls are always blended (the cursor hole can open any of them)
			const fading = opacity < 0.999 || mode === 'xray';
			if (m.transparent !== fading) {
				m.transparent = fading;
				m.needsUpdate = true;
			}
			m.opacity = opacity;
			// a mostly faded wall stops writing depth, so AO and the walls behind see through it
			m.depthWrite = mode === 'xray' ? xWall > 0.5 : !fading;
		}
	}
	return moving;
};
