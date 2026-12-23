/**
 * SPIKE-004 (throwaway): the inspect view for paper props, on SPIKE-003's (walk-inspect.ts): a copy of
 * the thing alone, held up facing you, drawn by its own small renderer on its own canvas. Drag turns
 * it freely (left-right about the vertical, up-down about the horizontal), so it can be turned over;
 * the wheel brings it closer. It tells the caller which side faces the viewer. Round 2: it can also be
 * turned from outside (walk mode keeps the mouse locked: its movement turns the paper).
 */
import {
	AgXToneMapping,
	Box3,
	DirectionalLight,
	Group,
	HemisphereLight,
	MathUtils,
	type Object3D,
	PerspectiveCamera,
	PMREMGenerator,
	Quaternion,
	Scene,
	Vector3,
	WebGLRenderer
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export type InspectHooks = {
	/** Which side faces the viewer, called when it changes. */
	side: (s: 'front' | 'back') => void;
	/** The player turned it (the first drag). */
	turned?: () => void;
};

/** Opens the inspect view on `canvas` with a copy of `model` (front up, +y); returns its disposer. */
export const openPaperInspect = (
	canvas: HTMLCanvasElement,
	model: Object3D,
	hooks: InspectHooks
): { dispose: () => void; turn: (dx: number, dy: number) => void; zoom: (dy: number) => void } => {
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
	const copy = model.clone(true);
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

	const ondown = (e: PointerEvent): void => {
		drag = { x: e.clientX, y: e.clientY };
		canvas.setPointerCapture(e.pointerId);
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
		if (!drag) return;
		const dx = e.clientX - drag.x;
		const dy = e.clientY - drag.y;
		drag = { x: e.clientX, y: e.clientY };
		turnBy(dx, dy);
	};
	const onup = (): void => void (drag = null);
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
	return { dispose, turn: turnBy, zoom: zoomBy };
};
