/**
 * SPIKE-002 round 4 (throwaway): Christmas-only snow effects, in the top layer (they never redraw
 * the cached house picture, so they cost a cheap top-layer frame each).
 * - **Snowfall:** a few thousand flakes drifting down over the board like a snow globe. Each flake's
 *   path is a pure function of its seed and the time (computed on the GPU), so animating costs one
 *   uniform per frame. Indoors (the lodge) the house's footprint stays clear: snow falls around it.
 *   Flakes hide behind walls and furniture by the house's depth picture.
 * - **Drop puff:** where a doll lands, a little burst of snow kicks up off the ground and settles.
 * Deterministic: seeded positions, no `Math.random`.
 */
import {
	BufferAttribute,
	BufferGeometry,
	CanvasTexture,
	type OrthographicCamera,
	Points,
	ShaderMaterial,
	Vector3
} from 'three';
import { canvas2d, rng } from './dolls.ts';
import { occludeByHouse } from './toplayer.ts';

/** A soft six-armed flake sprite: a glowing dot with fine arms, readable as a snowflake up close. */
const flakeSprite = (): CanvasTexture => {
	const S = 64;
	const [c, g] = canvas2d(S, S);
	const grad = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
	grad.addColorStop(0, 'rgba(255,255,255,1)');
	grad.addColorStop(0.25, 'rgba(255,255,255,0.85)');
	grad.addColorStop(0.6, 'rgba(220,235,255,0.25)');
	grad.addColorStop(1, 'rgba(220,235,255,0)');
	g.fillStyle = grad;
	g.fillRect(0, 0, S, S);
	g.strokeStyle = 'rgba(255,255,255,0.7)';
	g.lineWidth = 2;
	g.lineCap = 'round';
	for (let k = 0; k < 6; k++) {
		const a = (k / 6) * Math.PI * 2;
		g.beginPath();
		g.moveTo(S / 2, S / 2);
		g.lineTo(S / 2 + Math.cos(a) * S * 0.42, S / 2 + Math.sin(a) * S * 0.42);
		g.stroke();
	}
	return new CanvasTexture(c);
};

const fallVertex = /* glsl */ `
attribute vec4 seed;
uniform float uTime;
uniform float uHeight;
uniform float uScale;
uniform float uSize;
varying float vAlpha;
void main() {
	float speed = 0.18 + seed.w * 0.22;
	float y = mod(seed.y - uTime * speed, uHeight);
	vec3 p = vec3(
		seed.x + sin(uTime * (0.5 + seed.w) + seed.w * 31.0) * 0.12,
		y,
		seed.z + cos(uTime * (0.4 + seed.w * 0.7) + seed.w * 17.0) * 0.12
	);
	vAlpha = smoothstep(0.0, 0.25, y) * smoothstep(uHeight, uHeight - 0.4, y);
	gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
	gl_PointSize = uSize * uScale * (0.55 + seed.w * 0.9);
}`;

const puffVertex = /* glsl */ `
attribute float alpha;
attribute float size;
uniform float uScale;
uniform float uSize;
varying float vAlpha;
void main() {
	vAlpha = alpha;
	gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
	gl_PointSize = uSize * uScale * size;
}`;

const fragment = /* glsl */ `
uniform sampler2D uMap;
uniform float uOpacity;
varying float vAlpha;
void main() {
	vec4 t = texture2D(uMap, gl_PointCoord);
	gl_FragColor = vec4(vec3(1.0, 1.0, 1.02) * t.rgb, t.a * vAlpha * uOpacity);
}`;

/** The snow effects: add `group` objects to the top layer, call `update` every frame while shown. */
export type SnowFx = {
	fall: Points;
	puffs: Points;
	/** Advances both effects; returns true while anything moves (keep rendering). */
	update: (time: number, dt: number, cam: OrthographicCamera, baseZoom: number) => boolean;
	/** A burst of snow at a floor point; `strength` 0..1 by the impact speed. */
	puff: (at: Vector3, strength: number) => void;
	dispose: () => void;
};

/**
 * Builds the snowfall and the puff pool. `indoors` keeps the house's footprint (|x|, |z| < 3.2)
 * clear of falling snow; a garden lets it fall everywhere.
 */
export const buildSnow = (indoors: boolean, count = 1100): SnowFx => {
	const map = flakeSprite();
	const rand = rng(1225);
	const seeds = new Float32Array(count * 4);
	const H = 3.4;
	for (let i = 0; i < count; i++) {
		let x: number;
		let z: number;
		do {
			x = (rand() * 2 - 1) * 6;
			z = (rand() * 2 - 1) * 6;
		} while (indoors && Math.abs(x) < 3.2 && Math.abs(z) < 3.2);
		seeds.set([x, rand() * H, z, rand()], i * 4);
	}
	const fallGeo = new BufferGeometry();
	// position is required by three; the shader uses the seed instead
	fallGeo.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3));
	fallGeo.setAttribute('seed', new BufferAttribute(seeds, 4));
	fallGeo.boundingSphere = null;
	const uniforms = {
		uTime: { value: 0 },
		uHeight: { value: H },
		uScale: { value: 1 },
		uSize: { value: 6.5 },
		uMap: { value: map },
		uOpacity: { value: 0.7 }
	};
	const fallMat = new ShaderMaterial({
		uniforms,
		vertexShader: fallVertex,
		fragmentShader: fragment,
		transparent: true,
		depthWrite: false
	});
	occludeByHouse(fallMat);
	const fall = new Points(fallGeo, fallMat);
	fall.frustumCulled = false;
	fall.renderOrder = 5;

	// the puff pool: particles with CPU-side motion (few, short-lived)
	const N = 160;
	const pos = new Float32Array(N * 3);
	const vel = new Float32Array(N * 3);
	const life = new Float32Array(N);
	const alpha = new Float32Array(N);
	const size = new Float32Array(N);
	const puffGeo = new BufferGeometry();
	puffGeo.setAttribute('position', new BufferAttribute(pos, 3));
	puffGeo.setAttribute('alpha', new BufferAttribute(alpha, 1));
	puffGeo.setAttribute('size', new BufferAttribute(size, 1));
	const puffMat = new ShaderMaterial({
		uniforms: {
			uScale: uniforms.uScale,
			uSize: { value: 17 },
			uMap: { value: map },
			uOpacity: { value: 1 }
		},
		vertexShader: puffVertex,
		fragmentShader: fragment,
		transparent: true,
		depthWrite: false
	});
	occludeByHouse(puffMat);
	const puffs = new Points(puffGeo, puffMat);
	puffs.frustumCulled = false;
	puffs.renderOrder = 6;
	const prand = rng(2512);
	let next = 0;
	let live = 0;

	return {
		fall,
		puffs,
		update: (time, dt, cam, baseZoom) => {
			uniforms.uTime.value = time;
			uniforms.uScale.value = Math.sqrt(cam.zoom / baseZoom);
			if (live <= 0) return false;
			live = 0;
			for (let i = 0; i < N; i++) {
				if (life[i] <= 0) continue;
				life[i] -= dt;
				const k = i * 3;
				vel[k + 1] -= 2.6 * dt; // gravity
				for (const a of [0, 2]) vel[k + a] *= 1 - 3 * dt; // air drag
				for (const a of [0, 1, 2]) pos[k + a] += vel[k + a] * dt;
				if (pos[k + 1] < 0.045) {
					pos[k + 1] = 0.045;
					vel[k + 1] = 0;
				}
				alpha[i] = Math.max(0, Math.min(1, life[i] * 1.6));
				if (life[i] > 0) live++;
				else alpha[i] = 0;
			}
			puffGeo.attributes.position.needsUpdate = true;
			puffGeo.attributes.alpha.needsUpdate = true;
			return true;
		},
		puff: (at, strength) => {
			const n = Math.round(30 + 40 * strength);
			for (let j = 0; j < n; j++) {
				const i = next;
				next = (next + 1) % N;
				const a = prand() * Math.PI * 2;
				const out = (0.5 + prand() * 0.9) * (0.6 + strength);
				const k = i * 3;
				pos.set([at.x + Math.cos(a) * 0.12, at.y + 0.03, at.z + Math.sin(a) * 0.12], k);
				vel.set(
					[Math.cos(a) * out, (0.7 + prand() * 1.1) * (0.6 + strength), Math.sin(a) * out],
					k
				);
				life[i] = 0.7 + prand() * 0.6;
				size[i] = 0.5 + prand() * 0.9;
				alpha[i] = 1;
			}
			puffGeo.attributes.size.needsUpdate = true;
			live = n;
		},
		dispose: () => {
			fallGeo.dispose();
			puffGeo.dispose();
			fallMat.dispose();
			puffMat.dispose();
			map.dispose();
		}
	};
};
