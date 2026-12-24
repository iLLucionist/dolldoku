/**
 * SPIKE-004 (throwaway): the inspect view for paper props, on SPIKE-003's (walk-inspect.ts): a copy of
 * the thing alone, held up facing you, drawn by its own small renderer on its own canvas. Drag turns
 * it freely (left-right about the vertical, up-down about the horizontal), so it can be turned over;
 * the wheel brings it closer. It tells the caller which side faces the viewer. Round 2: it can also be
 * turned from outside (walk mode keeps the mouse locked: its movement turns the paper).
 *
 * SPIKE-012: a clue carrier can bring an interaction (`Act`): a click (or `act()`) plays an
 * animation (open a lid, untie, put two halves together, hold it to the light), or dragging over a
 * surface wipes it (dust, steam, moss); `act()` then wipes it by itself. `done` fires when it is over.
 */
import {
	AgXToneMapping,
	Box3,
	DirectionalLight,
	Group,
	HemisphereLight,
	type Mesh,
	MathUtils,
	type Object3D,
	PerspectiveCamera,
	PMREMGenerator,
	Quaternion,
	Raycaster,
	Scene,
	Vector2,
	Vector3,
	WebGLRenderer
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export type InspectHooks = {
	/** Which side faces the viewer, called when it changes. */
	side: (s: 'front' | 'back') => void;
	/** The player turned it (the first drag). */
	turned?: () => void;
	/** SPIKE-012: the carrier's interaction is done (opened, wiped, held up, joined). */
	done?: () => void;
};

/**
 * SPIKE-012: what a clue carrier lets you do in the inspect view. `anim`: a click plays
 * `apply(k)` for k 0 → 1 over `ms` (a lid opens, a cushion lifts, a light comes on). `wipe`:
 * dragging over `target` calls `wipe(u, v)` (which clears a spot and returns how much is clear,
 * 0–1); past `enough` it is done.
 */
export type Act =
	| { kind: 'anim'; verb: string; apply: (k: number) => void; ms?: number }
	| {
			kind: 'wipe';
			verb: string;
			target: Mesh;
			wipe: (u: number, v: number) => number;
			enough?: number;
	  };

/** What the inspect view shows: a model (used as it is, not cloned) and its interaction, if any. */
export type InspectSpec = { object: Object3D; act?: Act };

/** Opens the inspect view on `canvas` with a copy of `model` (front up, +y); returns its disposer. */
export const openPaperInspect = (
	canvas: HTMLCanvasElement,
	model: Object3D | InspectSpec,
	hooks: InspectHooks
): {
	dispose: () => void;
	turn: (dx: number, dy: number) => void;
	zoom: (dy: number) => void;
	act: () => void;
} => {
	const spec: InspectSpec | null = 'object' in model && !('isObject3D' in model) ? model : null;
	const act = spec?.act;
	const r = new WebGLRenderer({ canvas, antialias: true, alpha: true });
	r.setPixelRatio(Math.min(devicePixelRatio, 2));
	r.toneMapping = AgXToneMapping;
	r.toneMappingExposure = 0.95;
	const scene = new Scene();
	const pmrem = new PMREMGenerator(r);
	const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
	scene.environment = env;
	scene.environmentIntensity = 0.45;
	// a warm desk lamp from the upper left, a cool fill from behind
	const key = new DirectionalLight('#ffe6c4', 1.5);
	key.position.set(-1.5, 2, 3);
	const rim = new DirectionalLight('#cfe0ff', 0.9);
	rim.position.set(1.5, 1, -2.5);
	scene.add(new HemisphereLight('#fff4e0', '#3a2a20', 0.6), key, rim);

	// the copy, front turned toward the viewer (+y up becomes +z out), centred on its bounds
	const copy = spec ? spec.object : (model as Object3D).clone(true);
	copy.position.set(0, 0, 0);
	copy.rotation.set(0, 0, 0);
	const present = new Group();
	present.add(copy);
	present.rotation.x = Math.PI / 2;
	present.updateMatrixWorld(true);
	const box = new Box3().setFromObject(present);
	const centre = box.getCenter(new Vector3());
	const radius = Math.max(box.getSize(new Vector3()).length() / 2, 0.02);
	present.position.sub(centre);
	const turn = new Group();
	turn.add(present);
	scene.add(turn);

	const cam = new PerspectiveCamera(26, 1, radius * 0.05, radius * 40);
	const fit = radius / Math.sin(MathUtils.degToRad(13));
	let dist = fit * 1.45;
	const q = new Quaternion();
	const qa = new Quaternion();
	const X = new Vector3(1, 0, 0);
	const Y = new Vector3(0, 1, 0);
	const front = new Vector3();
	let side: 'front' | 'back' = 'front';
	let drag: { x: number; y: number } | null = null;
	let turned = false;
	// a small idle sway until the first drag: it hangs in the hand, it isn't a picture
	let sway = true;

	// SPIKE-012: the interaction. An animation runs once; a wipe follows the pointer over its surface
	let actT0 = 0;
	let actDone = false;
	let wiping = false;
	let auto = 0;
	let clickFrom: { x: number; y: number } | null = null;
	const ray = new Raycaster();
	const ndc = new Vector2();
	const finish = (): void => {
		if (actDone) return;
		actDone = true;
		hooks.done?.();
	};
	/** Wipes under client point (x, y), if it is over the surface; returns whether it was. */
	const wipeAt = (x: number, y: number): boolean => {
		if (act?.kind !== 'wipe') return false;
		const r = canvas.getBoundingClientRect();
		ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
		ray.setFromCamera(ndc, cam);
		const hit = ray.intersectObject(act.target, false)[0];
		if (!hit?.uv) return false;
		if (act.wipe(hit.uv.x, hit.uv.y) >= (act.enough ?? 0.55)) finish();
		return true;
	};
	/** Plays the interaction: the animation, or a wipe by itself (a few strokes across). */
	const play = (): void => {
		if (!act || actDone || actT0 || auto) return;
		if (act.kind === 'anim') actT0 = performance.now();
		else auto = performance.now();
	};

	const ondown = (e: PointerEvent): void => {
		clickFrom = { x: e.clientX, y: e.clientY };
		canvas.setPointerCapture(e.pointerId);
		if (!actDone && wipeAt(e.clientX, e.clientY)) {
			wiping = true;
			return;
		}
		drag = { x: e.clientX, y: e.clientY };
	};
	/** Turns it by a mouse movement (a drag, or the locked mouse in walk mode). */
	const turnBy = (dx: number, dy: number): void => {
		if (!dx && !dy) return;
		if (sway) {
			sway = false;
			q.copy(turn.quaternion);
		}
		q.premultiply(qa.setFromAxisAngle(Y, dx * 0.011));
		q.premultiply(qa.setFromAxisAngle(X, dy * 0.011));
		if (!turned) {
			turned = true;
			hooks.turned?.();
		}
	};
	const onmove = (e: PointerEvent): void => {
		if (wiping) {
			wipeAt(e.clientX, e.clientY);
			return;
		}
		if (!drag) return;
		const dx = e.clientX - drag.x;
		const dy = e.clientY - drag.y;
		drag = { x: e.clientX, y: e.clientY };
		turnBy(dx, dy);
	};
	const onup = (e: PointerEvent): void => {
		drag = null;
		wiping = false;
		// a click (no drag) plays an animation
		const c = clickFrom;
		clickFrom = null;
		if (c && act?.kind === 'anim' && Math.hypot(e.clientX - c.x, e.clientY - c.y) < 5) play();
	};
	const zoomBy = (deltaY: number): void => {
		dist = MathUtils.clamp(dist * (deltaY > 0 ? 1.1 : 0.9), fit * 0.4, fit * 2);
	};
	const onwheel = (e: WheelEvent): void => {
		e.preventDefault();
		zoomBy(e.deltaY);
	};
	canvas.addEventListener('pointerdown', ondown);
	canvas.addEventListener('pointermove', onmove);
	canvas.addEventListener('pointerup', onup);
	canvas.addEventListener('wheel', onwheel, { passive: false });

	let raf = 0;
	const t0 = performance.now();
	const frame = (now: number): void => {
		const w = canvas.clientWidth;
		const h = canvas.clientHeight;
		if (canvas.width !== Math.round(w * r.getPixelRatio())) r.setSize(w, h, false);
		cam.aspect = w / Math.max(1, h);
		cam.updateProjectionMatrix();
		const t = (now - t0) / 1000;
		// the interaction's animation, eased; the automatic wipe, a zigzag across the surface
		if (actT0 && act?.kind === 'anim') {
			const k = Math.min(1, (now - actT0) / (act.ms ?? 700));
			act.apply(k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
			if (k >= 1) {
				actT0 = 0;
				finish();
			}
		}
		if (auto && act?.kind === 'wipe') {
			const k = Math.min(1, (now - auto) / 1300);
			for (let i = 0; i < 6; i++) {
				const s = k - i * 0.003;
				const u = 0.5 + 0.45 * Math.sin(s * Math.PI * 11);
				act.wipe(u, 0.95 - 0.9 * s);
			}
			if (k >= 1) {
				// the last smears: a few passes over what the zigzag missed
				for (let v = 0.05; v < 1; v += 0.1) for (let u = 0.05; u < 1; u += 0.1) act.wipe(u, v);
				auto = 0;
				finish();
			}
		}
		if (sway) turn.quaternion.setFromAxisAngle(Y, Math.sin(t * 0.9) * 0.12);
		else turn.quaternion.slerp(q, 0.35);
		cam.position.set(0, 0, dist);
		cam.lookAt(0, 0, 0);
		// which face looks at the viewer: the front's normal is +z in the turned frame
		front.set(0, 0, 1).applyQuaternion(turn.quaternion);
		const now_side = front.z < -0.35 ? 'back' : front.z > 0.35 ? 'front' : side;
		if (now_side !== side) {
			side = now_side;
			hooks.side(side);
		}
		r.render(scene, cam);
		raf = requestAnimationFrame(frame);
	};
	raf = requestAnimationFrame(frame);

	const dispose = (): void => {
		cancelAnimationFrame(raf);
		canvas.removeEventListener('pointerdown', ondown);
		canvas.removeEventListener('pointermove', onmove);
		canvas.removeEventListener('pointerup', onup);
		canvas.removeEventListener('wheel', onwheel);
		env.dispose();
		pmrem.dispose();
		r.dispose();
		r.forceContextLoss();
	};
	return { dispose, turn: turnBy, zoom: zoomBy, act: play };
};
