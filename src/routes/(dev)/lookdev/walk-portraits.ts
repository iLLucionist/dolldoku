/**
 * SPIKE-007 (throwaway): small portraits of the dolls for the first-person quick picker. One
 * short-lived renderer (lit like the inspect view) draws each doll from the front, head and
 * shoulders down to the stand, and hands back data URLs; the context is given back at once.
 */
import {
	AgXToneMapping,
	Box3,
	DirectionalLight,
	HemisphereLight,
	type Object3D,
	PerspectiveCamera,
	PMREMGenerator,
	Scene,
	Vector3,
	WebGLRenderer
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/** Portrait size in CSS pixels (drawn at twice that). */
const W = 56;
const H = 76;

/** Draws each doll (`id` in its userData) once; returns id → PNG data URL. */
export const portraits = (dolls: Object3D[]): Record<string, string> => {
	const canvas = document.createElement('canvas');
	const r = new WebGLRenderer({
		canvas,
		antialias: true,
		alpha: true,
		preserveDrawingBuffer: true
	});
	r.setPixelRatio(2);
	r.setSize(W, H, false);
	r.toneMapping = AgXToneMapping;
	const scene = new Scene();
	const pmrem = new PMREMGenerator(r);
	const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
	scene.environment = env;
	scene.environmentIntensity = 0.6;
	const key = new DirectionalLight('#ffe2bd', 2.2);
	key.position.set(1.5, 3, 3);
	const rim = new DirectionalLight('#cfe0ff', 0.8);
	rim.position.set(-2, 1.5, -2.5);
	scene.add(new HemisphereLight('#fff4e0', '#3a2a20', 0.8), key, rim);
	const cam = new PerspectiveCamera(24, W / H, 0.01, 50);
	const out: Record<string, string> = {};
	for (const d of dolls) {
		const copy = d.clone(true);
		copy.visible = true;
		copy.position.set(0, 0, 0);
		copy.rotation.set(0, 0, 0);
		copy.scale.setScalar(1);
		copy.updateMatrixWorld(true);
		const box = new Box3().setFromObject(copy);
		const size = box.getSize(new Vector3());
		const centre = box.getCenter(new Vector3());
		// fit the height, from a little above eye level, turned a touch toward the key light
		const dist = (size.y * 0.56) / Math.tan((cam.fov * Math.PI) / 360);
		cam.position.set(centre.x + dist * 0.25, centre.y + size.y * 0.08, centre.z + dist);
		cam.lookAt(centre);
		scene.add(copy);
		r.render(scene, cam);
		out[d.userData.id as string] = canvas.toDataURL('image/png');
		scene.remove(copy);
	}
	env.dispose();
	pmrem.dispose();
	r.dispose();
	r.forceContextLoss(); // browsers cap live WebGL contexts: give this one back now
	return out;
};
