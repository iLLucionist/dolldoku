/**
 * SPIKE-002 round 5 (throwaway): the shared core of the ambient animations (see `ambient.ts` for the
 * guide). Types, the anchor and tag helpers props use to say where effects go, the shared uniforms
 * every effect shader reads (one time value a frame), a seeded event schedule and a few GLSL helpers.
 * Everything here is drawn in the top layer and hidden behind the house by its depth picture.
 */
import {
	type Camera,
	type Material,
	Object3D,
	ShaderMaterial,
	type ShaderMaterialParameters,
	Vector3,
	AdditiveBlending,
	NormalBlending
} from 'three';
import { rng } from './dolls.ts';
import { occludeByHouse, sceneDepth } from './toplayer.ts';

export type V3 = [number, number, number];
/**
 * An effect's parameters (each primitive documents its own; unknown keys are ignored). Every anchor
 * and tag takes `label`: the player-facing switch name ('Fireplace', 'Candles'); effects that share
 * a label switch together in the theme bar's ✦ Ambient menu (default: the kind, capitalised).
 */
export type AmbientParams = Record<string, unknown> & { label?: string };

/** What every effect gets each frame. */
export type AmbientTick = {
	/** Seconds (monotonic). */
	time: number;
	/** Seconds since the last frame, clamped. */
	dt: number;
	cam: Camera;
	/** The night (gaslight) mood: additive glows may be stronger. */
	night: boolean;
};

/** One running effect: an object in the top layer, optionally glued to an anchor in the house. */
export type AmbientEffect = {
	object: Object3D;
	/** The per-effect switch it obeys (a primitive kind, or a hook's own name). */
	kind: string;
	/**
	 * The player-facing switch ('Fireplace', 'Mouse'): effects sharing a label switch together in the
	 * theme bar's menu. Anchored effects get their anchor's `params.label`; default: the kind, capitalised.
	 */
	label?: string;
	/** The anchor whose live world matrix the object copies every frame (walls fold, so read it live). */
	follow?: Object3D;
	/** Shown (still, unanimated) even with the ambient layer off: e.g. a canary lifted out of the house. */
	keep?: boolean;
	/** Per frame while running. Return true if CPU-side motion still needs frames when GPU time stops. */
	update?: (t: AmbientTick, running: boolean) => void;
	dispose: () => void;
};

/** An anchor found in the house, with its kind's defaults merged under its own params. */
export type AnchorInfo = {
	kind: string;
	/** The empty (point anchor) or the tagged mesh (surface anchor). */
	object: Object3D;
	params: AmbientParams;
	/** A stable per-anchor seed (scan order and kind), for phases and schedules. */
	seed: number;
};

/** Where a theme's hooks find things: anchors and tagged meshes by kind, and the dolls on the board. */
export type AmbientCtx = {
	/** Anchors (empties and tagged meshes) of a kind, in scan order. */
	anchors: (kind: string) => AnchorInfo[];
	/** The dolls standing on the board now: their feet and the height of their heads. */
	dolls: () => { id: string; at: Vector3; height: number }[];
	/** A one-off puff of particles (breath, steam, dust) at a world point; see `ambient-particles.ts`. */
	burst: (at: Vector3, o?: BurstOptions) => void;
	/** A seed for the hook (stable per theme and hook index). */
	seed: number;
	/** The scene the house hangs in (lamps, walls, furniture to probe). */
	scene: Object3D;
};

/** A one-off puff's look. Sizes in world units, colour hex, life in seconds. */
export type BurstOptions = {
	count?: number;
	color?: string;
	opacity?: number;
	size?: [number, number];
	life?: number;
	/** Initial velocity (world units/s) and its random spread. */
	velocity?: V3;
	spread?: number;
};

/** A theme's custom effect: built once the house stands, from the context. */
export type AmbientHook = (ctx: AmbientCtx) => AmbientEffect | AmbientEffect[];

/**
 * What a theme declares in `LookTheme.effects.ambient`. Anchored effects run wherever the theme's
 * props placed anchors; `defaults` tunes a kind theme-wide (anchor params still win); `hooks` add
 * effects that don't hang on one anchor.
 */
export type AmbientSpec = {
	defaults?: Partial<Record<string, AmbientParams>>;
	hooks?: AmbientHook[];
	/** The effects every theme gets from the house (ambient-house.ts); each defaults to on. */
	core?: { mouse?: boolean; dust?: boolean };
};

/** Shared uniforms: every effect material points at these, so animating costs one write a frame. */
export const AMBIENT = {
	uTime: { value: 0 },
	/** Drawing-buffer height in pixels (point sprites are sized in world units). */
	uPx: { value: 1080 },
	/** 1 at night (gaslight), 0 by day. */
	uNight: { value: 1 }
};

/**
 * A point anchor: an empty that tells the ambient layer to run `kind` here, with `params`. Place it
 * like any piece (it survives `merge` and `mergeStatic` and folds with its wall). Local axes: +y up,
 * +z the piece's front.
 */
export const anchor = (kind: string, params: AmbientParams = {}, at: V3 = [0, 0, 0], rotY = 0) => {
	const o = new Object3D();
	o.name = `ambient:${kind}`;
	o.userData.ambient = kind;
	o.userData.ambientParams = params;
	o.position.set(...at);
	o.rotation.y = rotY;
	return o;
};

/**
 * A surface anchor: a clone of `m` tagged for the ambient layer (`stars` on viewport glass, `spin` on
 * a tape reel, `hide` on a static stand-in the animation replaces). The merge keeps tagged materials
 * apart, so the mesh drawing it carries `userData.ambient` and the name `<theme>:<what>`.
 */
export const tagged = <M extends Material>(
	m: M,
	name: string,
	kind: string,
	params: AmbientParams = {}
): M => {
	const c = m.clone();
	c.name = name;
	c.userData.ambient = kind;
	c.userData.ambientParams = params;
	return c;
};

/** A hex colour as sRGB numbers (the top layer writes straight to the screen, no conversion). */
export const srgb = (hex: string): Vector3 =>
	new Vector3(
		parseInt(hex.slice(1, 3), 16) / 255,
		parseInt(hex.slice(3, 5), 16) / 255,
		parseInt(hex.slice(5, 7), 16) / 255
	);

/** Reads a param with a default (numbers, strings, arrays: whatever the default's type is). */
export const param = <T>(p: AmbientParams, key: string, fallback: T): T =>
	(p[key] as T | undefined) ?? fallback;

/**
 * A seeded schedule of "occasional" events, gaps uniformly between `min` and `max` seconds. Returns,
 * for a time `t` (monotonic), the index and start of the latest event at or before `t` (−1 before the
 * first). Deterministic: the same seed gives the same timetable.
 */
export const schedule = (seed: number, min: number, max: number, first = min * 0.5) => {
	const r = rng(seed);
	const starts = [first + r() * (max - min) * 0.5];
	return (t: number): { index: number; start: number; age: number } => {
		while (starts[starts.length - 1] <= t) {
			starts.push(starts[starts.length - 1] + min + r() * (max - min));
			if (starts.length > 4096) starts.splice(0, 2048); // never grows without bound
		}
		const i = starts.length - 2;
		if (i < 0 || starts[i] > t) return { index: -1, start: -Infinity, age: Infinity };
		return { index: i, start: starts[i], age: t - starts[i] };
	};
};

/** A simple string hash (FNV-1a), for seeds from names. */
export const hashString = (s: string): number => {
	let h = 0x811c9dc5;
	for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
	return h >>> 0;
};

/**
 * A top-layer effect material: transparent, no depth writes, hidden behind the house's depth.
 * `add` picks additive blending (light: flames, glows, lamps); otherwise normal (steam, smoke).
 */
export const effectMaterial = (
	o: ShaderMaterialParameters & { add?: boolean; occlude?: boolean }
): ShaderMaterial => {
	const { add, occlude = true, ...rest } = o;
	const m = new ShaderMaterial({
		transparent: true,
		depthWrite: false,
		blending: add ? AdditiveBlending : NormalBlending,
		...rest
	});
	if (occlude) occludeByHouse(m);
	return m;
};

/** GLSL: cheap smooth 1D noise from three sines (−1..1) and a 1D/2D hash (0..1). */
export const GLSL_NOISE = /* glsl */ `
float n1(float x) { return sin(x) * 0.5 + sin(x * 2.31 + 1.7) * 0.3 + sin(x * 5.13 + 0.3) * 0.2; }
float h1(float x) { return fract(sin(x * 127.1) * 43758.5453); }
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
`;

/**
 * GLSL: a world-size point sprite's diameter in pixels (orthographic or perspective), for a point
 * already in view space `mv`.
 */
export const GLSL_POINT_PX = /* glsl */ `
uniform float uPx;
float pointPx(float size, vec4 mv) {
	float persp = projectionMatrix[2][3] == -1.0 ? 1.0 / -mv.z : 1.0;
	return size * projectionMatrix[1][1] * 0.5 * uPx * persp;
}
`;

/**
 * GLSL: moves a view-space point `uNudge` world units toward the camera before the depth test, so a
 * flame inside a lantern globe or a sprite at a bulb's centre isn't hidden by the mesh it sits in.
 */
export const GLSL_NUDGE = /* glsl */ `
uniform float uNudge;
vec3 nudge(vec3 v) {
	if (projectionMatrix[2][3] == -1.0) return v + normalize(-v) * uNudge;
	return v + vec3(0.0, 0.0, uNudge);
}
`;

/**
 * Like `occludeByHouse`, with its own depth bias (in depth-buffer units; 1e-5 is about 6 mm at the
 * board's distance): for a top-layer copy drawn on a house surface (stars on viewport glass, a
 * spinning reel), which must beat its own surface but not a planet or mullion just in front of it.
 * Round 5 fix: the house's depth picture is coarser than the screen (the pixel budget) and sampled
 * at its nearest texel, so on a surface seen at a slant the house's depth there and the copy's own
 * depth differ by more than the bias, in patches that move with the camera (half reels, flickering
 * screens). The copy's depth is now carried over to that texel's centre along its own slope
 * (screen-space derivatives) before the comparison: exact on its own surface, so the bias stays tiny.
 */
export const occludeLoose = (m: Material, bias = 0.00001): void => {
	const before = m.onBeforeCompile.bind(m);
	m.onBeforeCompile = (shader, r) => {
		before(shader, r);
		Object.assign(shader.uniforms, sceneDepth);
		shader.fragmentShader = shader.fragmentShader.replace(
			'void main() {',
			`uniform sampler2D uSceneDepth; uniform vec2 uDepthRes;
void main() {
	{
		vec2 houseRes = vec2(textureSize(uSceneDepth, 0));
		vec2 uvHere = gl_FragCoord.xy / uDepthRes;
		vec2 uvTexel = (floor(uvHere * houseRes) + 0.5) / houseRes;
		vec2 toTexel = (uvTexel - uvHere) * uDepthRes; // in screen pixels
		float zThere = gl_FragCoord.z + dFdx(gl_FragCoord.z) * toTexel.x + dFdy(gl_FragCoord.z) * toTexel.y;
		if (zThere > texture2D(uSceneDepth, uvTexel).r + ${bias.toFixed(6)}) discard;
	}`
		);
	};
	const key = m.customProgramCacheKey.bind(m);
	m.customProgramCacheKey = () => `${key()}+occludeSlope${bias}`;
	m.needsUpdate = true;
};

/** Model builders for movers (`mover` anchors name one in `model`). */
export const MODELS = new Map<string, () => Object3D>();

/** True while any ancestor (up to the scene) is hidden: a lowered wall hides its hangings. */
export const hiddenUp = (o: Object3D | null): boolean => {
	for (let p = o; p; p = p.parent) if (!p.visible) return true;
	return false;
};
