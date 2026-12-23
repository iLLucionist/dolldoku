/**
 * SPIKE-004 (throwaway): the polaroid. At the moment a clue is found, the main renderer draws the house
 * once more from a small perspective camera aimed at where it was found (from the side the player is
 * looking from, a little lower), into a small linear half-float target, exactly as the post chain's
 * own input is drawn, so no shader has to compile. The pixels are read back, tone-mapped and given a
 * faded instant-film look in a 2D canvas.
 */
import {
	type Camera,
	DataUtils,
	HalfFloatType,
	PerspectiveCamera,
	RGBAFormat,
	type Scene,
	Vector3,
	WebGLRenderTarget,
	type WebGLRenderer
} from 'three';

const SIZE = 320;
let target: WebGLRenderTarget | null = null;

/** Linear light to a display value: a soft filmic shoulder, then sRGB, then the film look. */
const film = (v: number, lift: number, gain: number): number => {
	const t = 1 - Math.exp(-v * 1.6);
	const s = t <= 0.0031308 ? t * 12.92 : 1.055 * Math.pow(t, 1 / 2.4) - 0.055;
	return Math.min(255, (lift + s * gain) * 255);
};

/** Takes the snapshot; returns the polaroid's photo (a canvas, SIZE square) and how long it took. */
export const snapshot = (
	r: WebGLRenderer,
	scene: Scene,
	view: Camera,
	at: Vector3
): { photo: HTMLCanvasElement; ms: number } => {
	const t0 = performance.now();
	target ??= new WebGLRenderTarget(SIZE, SIZE, {
		samples: 4,
		type: HalfFloatType,
		format: RGBAFormat
	});
	// from where the player looks, flattened, a little closer and lower: a photo taken in the room
	const e = view.matrixWorld.elements;
	const back = new Vector3(e[8], 0, e[10]).normalize();
	const cam = new PerspectiveCamera(42, 1, 0.02, 40);
	cam.position
		.copy(at)
		.addScaledVector(back, 0.95)
		.add(new Vector3(0, 0.75, 0));
	cam.lookAt(at.x, at.y + 0.02, at.z);
	cam.updateMatrixWorld();
	const before = r.getRenderTarget();
	const shadows = r.shadowMap.needsUpdate;
	r.shadowMap.needsUpdate = false;
	r.setRenderTarget(target);
	r.clear();
	r.render(scene, cam);
	const px = new Uint16Array(SIZE * SIZE * 4);
	r.readRenderTargetPixels(target, 0, 0, SIZE, SIZE, px);
	r.setRenderTarget(before);
	r.shadowMap.needsUpdate = shadows;
	// rows come bottom first; lifted blacks, warm highlights, a soft vignette
	const photo = document.createElement('canvas');
	photo.width = photo.height = SIZE;
	const g = photo.getContext('2d')!;
	const img = g.createImageData(SIZE, SIZE);
	const h = (v: number): number => DataUtils.fromHalfFloat(v);
	for (let y = 0; y < SIZE; y++) {
		const src = (SIZE - 1 - y) * SIZE * 4;
		for (let x = 0; x < SIZE; x++) {
			const i = src + x * 4;
			const o = (y * SIZE + x) * 4;
			const dx = x / SIZE - 0.5;
			const dy = y / SIZE - 0.5;
			const vig = 1.25 * (1 - (dx * dx + dy * dy) * 1.1);
			img.data[o] = film(h(px[i]) * vig, 0.08, 0.9);
			img.data[o + 1] = film(h(px[i + 1]) * vig, 0.07, 0.86);
			img.data[o + 2] = film(h(px[i + 2]) * vig, 0.06, 0.76);
			img.data[o + 3] = 255;
		}
	}
	g.putImageData(img, 0, 0);
	return { photo, ms: performance.now() - t0 };
};
