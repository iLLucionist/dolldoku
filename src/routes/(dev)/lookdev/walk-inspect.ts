/**
 * SPIKE-003 (throwaway): the inspect view, Resident Evil style. One piece (or doll) alone on a dark
 * backdrop, drawn by its own small renderer on its own canvas: a copy of the piece (sharing its
 * geometry and materials), a studio light, drag to turn it, wheel to come closer. A lit lamp gets a
 * warm light inside; a steaming kettle gets a few puffs rising from its steam anchor.
 */
import {
	AgXToneMapping,
	Box3,
	CanvasTexture,
	DirectionalLight,
	Group,
	HemisphereLight,
	MathUtils,
	type Object3D,
	PerspectiveCamera,
	PMREMGenerator,
	PointLight,
	Scene,
	Sprite,
	SpriteMaterial,
	Vector3,
	WebGLRenderer
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/** A soft white puff for the steam sprites. */
const puffTexture = (): CanvasTexture => {
	const c = document.createElement('canvas');
	c.width = c.height = 64;
	const g = c.getContext('2d')!;
	const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
	grad.addColorStop(0, 'rgba(255,255,255,0.9)');
	grad.addColorStop(1, 'rgba(255,255,255,0)');
	g.fillStyle = grad;
	g.fillRect(0, 0, 64, 64);
	return new CanvasTexture(c);
};

/** An open inspect view: turn and zoom it from outside (the locked mouse), then dispose it. */
export type InspectView = {
	turn: (dx: number, dy: number) => void;
	zoom: (deltaY: number) => void;
	dispose: () => void;
};

export type InspectOptions = {
	/** A warm light inside at this fraction of the piece's height. */
	glow?: number;
	/** Steam puffs rising from the piece's steam anchor (or its top). */
	steam?: boolean;
	night: boolean;
};

/** Opens the inspect view on `canvas` showing a copy of `source`; returns its disposer. */
export const openInspect = (
	canvas: HTMLCanvasElement,
	source: Object3D,
	o: InspectOptions
): InspectView => {
	const r = new WebGLRenderer({ canvas, antialias: true, alpha: true });
	r.setPixelRatio(Math.min(devicePixelRatio, 2));
	r.toneMapping = AgXToneMapping;
	const scene = new Scene();
	const pmrem = new PMREMGenerator(r);
	const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
	scene.environment = env;
	scene.environmentIntensity = o.night ? 0.35 : 0.6;
	const key = new DirectionalLight(o.night ? '#b8c8ff' : '#ffe2bd', o.night ? 1.2 : 2.2);
	key.position.set(2, 3, 2.5);
	const rim = new DirectionalLight('#cfe0ff', 0.8);
	rim.position.set(-2, 1.5, -2.5);
	scene.add(new HemisphereLight('#fff4e0', '#3a2a20', o.night ? 0.35 : 0.8), key, rim);

	// a copy, standing at the origin facing the viewer, centred on its bounds
	const copy = source.clone(true);
	copy.position.set(0, 0, 0);
	copy.rotation.set(0, 0, 0);
	copy.updateMatrixWorld(true);
	const box = new Box3().setFromObject(copy);
	const centre = box.getCenter(new Vector3());
	const sizeV = box.getSize(new Vector3());
	const radius = Math.max(sizeV.length() / 2, 0.02);
	// the steam anchor, in the copy's own frame (read before the copy moves into its holder)
	let steamAt: Vector3 | null = null;
	copy.traverse((c) => {
		if (!steamAt && c.name === 'ambient:steam') steamAt = c.getWorldPosition(new Vector3());
	});
	const turn = new Group();
	const holder = new Group();
	holder.add(copy);
	holder.position.copy(centre).negate();
	turn.add(holder);
	scene.add(turn);

	if (o.glow !== undefined) {
		const lamp = new PointLight('#ffb46b', 0.6, radius * 4, 2);
		lamp.position.set(0, box.min.y + sizeV.y * o.glow - centre.y, 0);
		turn.add(lamp);
	}

	// steam: from the piece's steam anchor (ambient.ts) if it has one, else from its top
	const puffs: { s: Sprite; phase: number }[] = [];
	if (o.steam) {
		const from: Vector3 = steamAt ?? new Vector3(0, box.max.y, 0);
		const map = puffTexture();
		for (let i = 0; i < 10; i++) {
			const s = new Sprite(new SpriteMaterial({ map, transparent: true, depthWrite: false }));
			s.position.copy(from);
			holder.add(s);
			puffs.push({ s, phase: i / 10 });
		}
	}

	const cam = new PerspectiveCamera(28, 1, radius * 0.05, radius * 40);
	const fit = radius / Math.sin(MathUtils.degToRad(14));
	let dist = fit * 1.3;
	let yaw = 0.35;
	let pitch = 0.25;
	let auto = true;
	let drag: { x: number; y: number } | null = null;

	const ondown = (e: PointerEvent): void => {
		drag = { x: e.clientX, y: e.clientY };
		auto = false;
		canvas.setPointerCapture(e.pointerId);
	};
	/** Turns the piece by a mouse movement in pixels. */
	const spin = (dx: number, dy: number): void => {
		auto = false;
		yaw += dx * 0.01;
		pitch = MathUtils.clamp(pitch + dy * 0.008, -1.2, 1.4);
	};
	const zoom = (deltaY: number): void => {
		dist = MathUtils.clamp(dist * (deltaY > 0 ? 1.1 : 0.9), fit * 0.35, fit * 2);
	};
	const onmove = (e: PointerEvent): void => {
		if (!drag) return;
		spin(e.clientX - drag.x, e.clientY - drag.y);
		drag = { x: e.clientX, y: e.clientY };
	};
	const onup = (): void => void (drag = null);
	const onwheel = (e: WheelEvent): void => {
		e.preventDefault();
		zoom(e.deltaY);
	};
	canvas.addEventListener('pointerdown', ondown);
	canvas.addEventListener('pointermove', onmove);
	canvas.addEventListener('pointerup', onup);
	canvas.addEventListener('wheel', onwheel, { passive: false });

	let raf = 0;
	let last = performance.now();
	const t0 = last;
	const frame = (now: number): void => {
		const dt = Math.min(0.05, (now - last) / 1000);
		last = now;
		const w = canvas.clientWidth;
		const h = canvas.clientHeight;
		if (canvas.width !== Math.round(w * r.getPixelRatio())) r.setSize(w, h, false);
		cam.aspect = w / Math.max(1, h);
		cam.updateProjectionMatrix();
		if (auto) yaw += dt * 0.35;
		turn.rotation.y = yaw;
		cam.position.set(0, Math.sin(pitch) * dist, Math.cos(pitch) * dist);
		cam.lookAt(0, 0, 0);
		const t = (now - t0) / 1000;
		for (const p of puffs) {
			const k = (t * 0.45 + p.phase) % 1;
			const from: Vector3 = steamAt ?? new Vector3(0, box.max.y, 0);
			p.s.position.set(
				from.x + Math.sin(k * 6 + p.phase * 9) * 0.008,
				from.y + k * radius * 0.5,
				from.z + k * 0.02
			);
			p.s.scale.setScalar(radius * (0.05 + k * 0.18));
			p.s.material.opacity = Math.sin(k * Math.PI) * 0.45;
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
		for (const p of puffs) p.s.material.dispose();
		puffs[0]?.s.material.map?.dispose();
		env.dispose();
		pmrem.dispose();
		// the copy shares the house's geometry and materials: only this renderer's copies go
		r.dispose();
		r.forceContextLoss(); // browsers cap live WebGL contexts: give this one back now
	};
	return { turn: spin, zoom, dispose };
};
