/**
 * SPIKE-002 round 5 (throwaway): makes a doll drawn in the top layer look like the same doll in the
 * cached house picture. The house went through the whole post chain (tone mapping, film grade,
 * saturation, contrast, vignette); the top layer only tone maps. So once per idle, while the doll is
 * still in the house picture, the doll is also drawn alone off screen, both pictures are read back
 * over its pixels, and a colour transform (3 × 3 matrix plus offset, least squares) is fitted from
 * one to the other. Idling dolls' materials apply it at the end of their shaders (`gradeMaterial`).
 */
import {
	Box3,
	type Camera,
	type Material,
	Matrix3,
	type Object3D,
	SRGBColorSpace,
	Vector2,
	Vector3,
	type WebGLRenderer,
	WebGLRenderTarget
} from 'three';

/** The fitted transform, shared by every graded material (identity until a fit). */
export const GRADE = {
	uIdleM: { value: new Matrix3() },
	uIdleB: { value: new Vector3() }
};

/** Patches a material to apply `GRADE` to its final (screen) colour. */
export const gradeMaterial = (m: Material): void => {
	const before = m.onBeforeCompile.bind(m);
	m.onBeforeCompile = (shader, r) => {
		before(shader, r);
		Object.assign(shader.uniforms, GRADE);
		shader.fragmentShader = shader.fragmentShader
			.replace('void main() {', 'uniform mat3 uIdleM; uniform vec3 uIdleB;\nvoid main() {')
			.replace(
				/}\s*$/,
				'\tgl_FragColor.rgb = clamp(uIdleM * gl_FragColor.rgb + uIdleB, 0.0, 1.0);\n}'
			);
	};
	const key = m.customProgramCacheKey.bind(m);
	m.customProgramCacheKey = () => `${key()}+idlegrade`;
	m.needsUpdate = true;
};

/** A rectangle in drawing-buffer pixels (origin bottom left, as WebGL reads). */
type Rect = { x: number; y: number; w: number; h: number };

const corner = new Vector3();
const box = new Box3();
const size = new Vector2();

/** Where an object is on screen, in drawing-buffer pixels, padded and clamped (null: off screen). */
export const screenRect = (o: Object3D, cam: Camera, r: WebGLRenderer): Rect | null => {
	r.getDrawingBufferSize(size);
	box.setFromObject(o);
	let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
	for (let i = 0; i < 8; i++) {
		corner
			.set(
				i & 1 ? box.max.x : box.min.x,
				i & 2 ? box.max.y : box.min.y,
				i & 4 ? box.max.z : box.min.z
			)
			.project(cam);
		x0 = Math.min(x0, corner.x);
		x1 = Math.max(x1, corner.x);
		y0 = Math.min(y0, corner.y);
		y1 = Math.max(y1, corner.y);
	}
	const px = (v: number, n: number): number => Math.round(((v + 1) / 2) * n);
	const x = Math.max(0, px(x0, size.x) - 4);
	const y = Math.max(0, px(y0, size.y) - 4);
	const w = Math.min(size.x, px(x1, size.x) + 4) - x;
	const h = Math.min(size.y, px(y1, size.y) + 4) - y;
	return w > 4 && h > 4 ? { x, y, w, h } : null;
};

/** Solves a 4 × 4 system in place (Gaussian elimination with partial pivoting); null if singular. */
const solve4 = (a: number[][], b: number[]): number[] | null => {
	const n = 4;
	for (let c = 0; c < n; c++) {
		let p = c;
		for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r;
		if (Math.abs(a[p][c]) < 1e-9) return null;
		[a[c], a[p]] = [a[p], a[c]];
		[b[c], b[p]] = [b[p], b[c]];
		for (let r = c + 1; r < n; r++) {
			const f = a[r][c] / a[c][c];
			for (let k = c; k < n; k++) a[r][k] -= f * a[c][k];
			b[r] -= f * b[c];
		}
	}
	const x = [0, 0, 0, 0];
	for (let r = n - 1; r >= 0; r--) {
		let s = b[r];
		for (let k = r + 1; k < n; k++) s -= a[r][k] * x[k];
		x[r] = s / a[r][r];
	}
	return x;
};

/**
 * Fits `GRADE` so `draw` (the doll alone, drawn into the current target) matches what the screen
 * shows over `rect` now (the house picture with the doll in it). Least squares with a pull toward
 * identity, so a doll mostly hidden by furniture doesn't get a wild transform.
 */
export const buildMatcher = () => {
	const target = new WebGLRenderTarget(1, 1);
	// sRGB values as on the screen, tone mapped as on the screen (three tone maps only the screen and XR targets)
	target.texture.colorSpace = SRGBColorSpace;
	target.texture.internalFormat = 'RGBA8'; // plain bytes: no second sRGB encode by the hardware
	(target as unknown as { isXRRenderTarget: boolean }).isXRRenderTarget = true;
	return {
		fit: (r: WebGLRenderer, draw: () => void, rect: Rect): number => {
			GRADE.uIdleM.value.identity();
			GRADE.uIdleB.value.set(0, 0, 0);
			const { x, y, w, h } = rect;
			const screen = new Uint8Array(w * h * 4);
			const gl = r.getContext();
			r.setRenderTarget(null);
			gl.readPixels(x, y, w, h, gl.RGBA, gl.UNSIGNED_BYTE, screen);
			r.getDrawingBufferSize(size);
			if (target.width !== size.x || target.height !== size.y) target.setSize(size.x, size.y);
			const clear = r.getClearAlpha();
			r.setRenderTarget(target);
			r.setClearAlpha(0);
			r.clear();
			draw();
			const doll = new Uint8Array(w * h * 4);
			r.readRenderTargetPixels(target, x, y, w, h, doll);
			r.setRenderTarget(null);
			r.setClearAlpha(clear);
			// normal equations for [r g b 1] → each of r, g, b
			const ata = [0, 1, 2, 3].map(() => [0, 0, 0, 0]);
			const atb = [0, 1, 2].map(() => [0, 0, 0, 0]);
			let n = 0;
			for (let i = 0; i < doll.length; i += 4) {
				if (doll[i + 3] < 250) continue; // only pixels fully covered by the doll
				const v = [doll[i] / 255, doll[i + 1] / 255, doll[i + 2] / 255, 1];
				for (let a = 0; a < 4; a++) {
					for (let b = 0; b < 4; b++) ata[a][b] += v[a] * v[b];
					for (let c = 0; c < 3; c++) atb[c][a] += v[a] * (screen[i + c] / 255);
				}
				n++;
			}
			if (n < 150) return n;
			const pull = n * 0.02;
			const rows: number[][] = [];
			for (let c = 0; c < 3; c++) {
				const a = ata.map((row, i) => row.map((v, j) => v + (i === j && i < 3 ? pull : 0)));
				const b = atb[c].map((v, i) => v + (i === c ? pull : 0));
				const sol = solve4(a, b);
				if (!sol) return n;
				rows.push(sol);
			}
			// Matrix3.set takes rows; the shader multiplies uIdleM * rgb
			GRADE.uIdleM.value.set(
				rows[0][0],
				rows[0][1],
				rows[0][2],
				rows[1][0],
				rows[1][1],
				rows[1][2],
				rows[2][0],
				rows[2][1],
				rows[2][2]
			);
			GRADE.uIdleB.value.set(rows[0][3], rows[1][3], rows[2][3]);
			return n;
		},
		dispose: () => target.dispose()
	};
};
