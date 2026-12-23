/**
 * SPIKE-004 (throwaway): the hover cues, drawn in the cheap top layer over the cached house picture, so
 * hovering never redraws the house. Three to compare:
 * - outline: the hovered thing's visible silhouette (a mask tested against the house's depth) grown
 *   by a few pixels in a small full-screen pass, scissored to the thing's screen box;
 * - glint: a twinkling four-point star on the thing's top;
 * - tint: the thing drawn again over itself in warm additive light, pulsing.
 * Plus the first clue's sparkle: a glint that flashes every few seconds until the letter is read.
 */
import {
	AdditiveBlending,
	Box3,
	type Camera,
	CanvasTexture,
	Color,
	type Material,
	Mesh,
	MeshBasicMaterial,
	type Object3D,
	PlaneGeometry,
	Scene,
	ShaderMaterial,
	Sprite,
	SpriteMaterial,
	Vector2,
	Vector3,
	Vector4,
	WebGLRenderTarget,
	type WebGLRenderer,
	Camera as PlainCamera
} from 'three';
import { occludeByHouse, sceneDepth } from './toplayer.ts';
import type { Cue } from './search-state.svelte.ts';

/** A four-point star with a soft core, for the glint. */
const starTexture = (): CanvasTexture => {
	const c = document.createElement('canvas');
	c.width = c.height = 128;
	const g = c.getContext('2d')!;
	const core = g.createRadialGradient(64, 64, 0, 64, 64, 40);
	core.addColorStop(0, 'rgba(255,250,235,1)');
	core.addColorStop(0.25, 'rgba(255,225,160,0.55)');
	core.addColorStop(1, 'rgba(255,200,120,0)');
	g.fillStyle = core;
	g.fillRect(0, 0, 128, 128);
	g.fillStyle = 'rgba(255,245,220,0.95)';
	for (const [dx, dy] of [
		[1, 0],
		[0, 1]
	]) {
		g.beginPath();
		g.moveTo(64 - dx * 62, 64 - dy * 62);
		g.lineTo(64 + dy * 4, 64 + dx * 4);
		g.lineTo(64 + dx * 62, 64 + dy * 62);
		g.lineTo(64 - dy * 4, 64 - dx * 4);
		g.fill();
	}
	const t = new CanvasTexture(c);
	return t;
};

const quad = new PlaneGeometry(2, 2);
const screenCam = new PlainCamera();

/** The meshes under `root`, as proxies with `material` that follow their world matrices. */
const proxies = (root: Object3D, material: Material): Mesh[] => {
	const out: Mesh[] = [];
	root.traverse((o) => {
		const m = o as Mesh;
		if (!m.isMesh || !m.visible) return;
		const p = new Mesh(m.geometry, material);
		p.matrixAutoUpdate = false;
		p.userData.source = m;
		p.frustumCulled = false;
		out.push(p);
	});
	return out;
};

/** Builds the hover cue renderer. `draw` is called by the top layer every frame it is drawn. */
export const buildCues = () => {
	// outline: a mask of the thing's visible pixels, then a ring round it
	const mask = new WebGLRenderTarget(1, 1);
	const maskMat = new ShaderMaterial({
		uniforms: { ...sceneDepth },
		vertexShader: `void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
		fragmentShader: `
			uniform sampler2D uSceneDepth; uniform vec2 uDepthRes;
			void main() {
				float d = texture2D(uSceneDepth, gl_FragCoord.xy / uDepthRes).r;
				if (gl_FragCoord.z > d + 0.0001) discard;
				gl_FragColor = vec4(1.0);
			}`
	});
	const ringMat = new ShaderMaterial({
		transparent: true,
		depthTest: false,
		depthWrite: false,
		uniforms: {
			uMask: { value: mask.texture },
			uRes: { value: new Vector2(1, 1) },
			uRadius: { value: 3.5 },
			uColor: { value: new Color('#fff1c8') },
			uAlpha: { value: 0.95 },
			uTime: { value: 0 }
		},
		vertexShader: `void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`,
		fragmentShader: `
			uniform sampler2D uMask; uniform vec2 uRes; uniform float uRadius, uAlpha, uTime; uniform vec3 uColor;
			void main() {
				vec2 uv = gl_FragCoord.xy / uRes;
				if (texture2D(uMask, uv).r > 0.5) discard;
				float near = 0.0, far = 0.0;
				for (int i = 0; i < 16; i++) {
					float a = float(i) * 0.3927;
					vec2 o = vec2(cos(a), sin(a)) / uRes;
					near = max(near, texture2D(uMask, uv + o * uRadius).r);
					near = max(near, texture2D(uMask, uv + o * uRadius * 0.5).r);
					far = max(far, texture2D(uMask, uv + o * uRadius * 3.0).r);
				}
				// round 2: alive: light runs along the border in waves, the glow breathes
				float wave = 0.5 + 0.5 * sin(dot(gl_FragCoord.xy, vec2(0.11, 0.07)) - uTime * 5.0);
				float breathe = 0.75 + 0.25 * sin(uTime * 3.2);
				float a = max(near * uAlpha * (0.7 + 0.3 * wave), far * 0.45 * breathe);
				if (a < 0.01) discard;
				gl_FragColor = vec4(mix(uColor, vec3(1.0, 0.98, 0.9), wave * near), a);
			}`
	});
	const ring = new Scene();
	const ringMesh = new Mesh(quad, ringMat);
	ringMesh.frustumCulled = false;
	ring.add(ringMesh);
	const maskScene = new Scene();

	// tint: the thing again, in warm additive light, only where the house shows it
	const tintMat = new MeshBasicMaterial({
		color: '#ffb35a',
		transparent: true,
		blending: AdditiveBlending,
		depthTest: false,
		depthWrite: false,
		opacity: 0.35
	});
	occludeByHouse(tintMat);
	const tintScene = new Scene();

	// glint: a star sprite (and a second one for the first clue's sparkle)
	const star = starTexture();
	const glintScene = new Scene();
	const glintMat = new SpriteMaterial({
		map: star,
		blending: AdditiveBlending,
		depthTest: false,
		depthWrite: false,
		transparent: true
	});
	const glint = new Sprite(glintMat);
	const sparkle = new Sprite(glintMat.clone());
	// round 2: sparks running round the hovered thing's top edge, each twinkling in turn
	const sparks = [0, 1, 2, 3].map(() => new Sprite(glintMat.clone()));
	glintScene.add(glint, sparkle, ...sparks);

	let current: Object3D | null = null;
	let maskProxies: Mesh[] = [];
	let tintProxies: Mesh[] = [];
	const box = new Box3();
	const v = new Vector3();
	const buf = new Vector2();
	const rect = new Vector4();
	const clear = new Color();

	let time = 0;
	const sparkBox = new Box3();
	/** The sparks: along the perimeter of the thing's box top, a quarter apart, each flashing in turn. */
	const placeSparks = (target: Object3D | null, t: number): void => {
		for (const sp of sparks) sp.visible = !!target;
		if (!target) return;
		sparkBox.setFromObject(target);
		const { min, max } = sparkBox;
		const w = max.x - min.x;
		const d = max.z - min.z;
		const size = Math.min(0.06, Math.max(0.03, Math.hypot(w, d) * 0.16));
		sparks.forEach((sp, i) => {
			// a point on the rectangle's perimeter, walked at a steady pace
			const u = ((t * 0.18 + i / 4) % 1) * 2 * (w + d);
			let x = min.x;
			let z = min.z;
			if (u < w) x += u;
			else if (u < w + d) {
				x = max.x;
				z += u - w;
			} else if (u < 2 * w + d) {
				x = max.x - (u - w - d);
				z = max.z;
			} else z = max.z - (u - 2 * w - d);
			sp.position.set(x, max.y + size * 0.15, z);
			const k = (t * 1.3 + i * 0.31) % 1;
			const flash = Math.sin(k * Math.PI);
			sp.scale.setScalar(size * (0.35 + flash));
			sp.material.rotation = t * 1.5 + i;
			sp.material.opacity = 0.25 + 0.75 * flash;
		});
	};

	/** Rebuilds the proxies when the hovered thing changes. */
	const follow = (target: Object3D | null): void => {
		if (target === current) return;
		current = target;
		maskScene.clear();
		tintScene.clear();
		maskProxies = target ? proxies(target, maskMat) : [];
		tintProxies = target ? proxies(target, tintMat) : [];
		if (maskProxies.length) maskScene.add(...maskProxies);
		if (tintProxies.length) tintScene.add(...tintProxies);
	};

	/** The thing's box on the screen, in drawing-buffer pixels (x, y from the bottom left, w, h), with a margin. */
	const screenRect = (cam: Camera, margin: number): Vector4 => {
		box.setFromObject(current!);
		let x0 = Infinity;
		let y0 = Infinity;
		let x1 = -Infinity;
		let y1 = -Infinity;
		for (let i = 0; i < 8; i++) {
			v.set(
				i & 1 ? box.max.x : box.min.x,
				i & 2 ? box.max.y : box.min.y,
				i & 4 ? box.max.z : box.min.z
			);
			v.project(cam);
			x0 = Math.min(x0, v.x);
			x1 = Math.max(x1, v.x);
			y0 = Math.min(y0, v.y);
			y1 = Math.max(y1, v.y);
		}
		const px = (n: number, size: number): number => ((n + 1) / 2) * size;
		const ax = Math.max(0, Math.floor(px(x0, buf.x) - margin));
		const ay = Math.max(0, Math.floor(px(y0, buf.y) - margin));
		const bx = Math.min(buf.x, Math.ceil(px(x1, buf.x) + margin));
		const by = Math.min(buf.y, Math.ceil(px(y1, buf.y) + margin));
		return rect.set(ax, ay, Math.max(1, bx - ax), Math.max(1, by - ay));
	};

	/** The outline: the mask into its target (scissored), then the ring onto the screen (scissored). */
	const outline = (r: WebGLRenderer, cam: Camera): void => {
		const dpr = r.getPixelRatio();
		if (mask.width !== buf.x || mask.height !== buf.y) mask.setSize(buf.x, buf.y);
		for (const p of maskProxies) p.matrix.copy((p.userData.source as Object3D).matrixWorld);
		// the border swells a little with the breathing
		const radius = (3.5 + 0.8 * Math.sin(time * 3.2)) * dpr;
		ringMat.uniforms.uTime.value = time;
		ringMat.uniforms.uRadius.value = radius;
		(ringMat.uniforms.uRes.value as Vector2).copy(buf);
		const s = screenRect(cam, radius * 3 + 2);
		const before = r.getRenderTarget();
		r.getClearColor(clear);
		const alpha = r.getClearAlpha();
		mask.scissor.copy(s);
		mask.scissorTest = true;
		r.setRenderTarget(mask);
		r.setClearColor(0x000000, 0);
		r.clear();
		r.render(maskScene, cam);
		r.setClearColor(clear, alpha);
		r.setRenderTarget(before);
		r.setScissor(s.x / dpr, s.y / dpr, s.z / dpr, s.w / dpr);
		r.setScissorTest(true);
		r.render(ring, screenCam);
		r.setScissorTest(false);
	};

	return {
		/**
		 * Draws the cue for `target` (null: none) with `mode`, and the first clue's sparkle at `first`
		 * (null once the letter is read). `t` is the time in seconds, for the animated cues.
		 */
		draw: (
			r: WebGLRenderer,
			cam: Camera,
			target: Object3D | null,
			anchor: Vector3 | null,
			mode: Cue,
			first: Vector3 | null,
			t: number
		): void => {
			r.getDrawingBufferSize(buf);
			follow(target);
			time = t;
			if (target && mode === 'outline' && maskProxies.length) outline(r, cam);
			placeSparks(target && mode === 'outline' ? target : null, t);
			if (target && mode === 'tint') {
				for (const p of tintProxies) p.matrix.copy((p.userData.source as Object3D).matrixWorld);
				tintMat.opacity = 0.4 + 0.25 * Math.sin(t * 5);
				r.render(tintScene, cam);
			}
			glint.visible = !!(target && anchor && mode === 'glint');
			if (glint.visible) {
				const k = (t * 1.1) % 1;
				// up and left of the thing on the screen: the pointing hand trails down and right
				const e = cam.matrixWorld.elements;
				glint.position
					.copy(anchor!)
					.add(v.set(e[4], e[5], e[6]).multiplyScalar(0.07))
					.add(v.set(e[0], e[1], e[2]).multiplyScalar(-0.05));
				glint.scale.setScalar(0.12 + 0.1 * Math.sin(k * Math.PI));
				glintMat.rotation = t * 0.8;
				glintMat.opacity = 0.55 + 0.45 * Math.sin(k * Math.PI);
			}
			// the first clue: a flash of light every three seconds
			const k = (t % 3) / 0.7;
			sparkle.visible = !!first && k < 1;
			if (sparkle.visible) {
				sparkle.position.copy(first!).y += 0.04;
				sparkle.scale.setScalar(0.04 + 0.2 * Math.sin(k * Math.PI));
				sparkle.material.rotation = k * 1.2;
				sparkle.material.opacity = Math.sin(k * Math.PI);
			}
			if (glint.visible || sparkle.visible || sparks[0].visible) r.render(glintScene, cam);
		},
		/** Is the first clue's sparkle mid-flash at time `t` (so the top layer must keep drawing)? */
		sparkling: (t: number): boolean => t % 3 < 0.75,
		dispose: (): void => {
			mask.dispose();
			maskMat.dispose();
			ringMat.dispose();
			tintMat.dispose();
			glintMat.dispose();
			sparkle.material.dispose();
			for (const sp of sparks) sp.material.dispose();
			star.dispose();
		}
	};
};
