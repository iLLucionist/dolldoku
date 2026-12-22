/**
 * SPIKE-002 (throwaway): the cheap top layer drawn over the cached picture of the house. It shows the
 * cached picture, then the hand's shadow (a deferred decal: the house's depth turned back into world
 * points and tested against a tiny shadow map of the hand alone), then the overlay scene (hand,
 * carried doll, hover grid and marker, plaques). Grid and marker sit "in" the house by testing their
 * depth against the house's depth picture, so furniture still hides them.
 */
import {
	Camera,
	DirectionalLight,
	HemisphereLight,
	Mesh,
	MeshBasicMaterial,
	MeshDepthMaterial,
	RGBADepthPacking,
	Color,
	CustomBlending,
	OneFactor,
	SRGBColorSpace,
	OneMinusSrcAlphaFactor,
	type Material,
	type Object3D,
	OrthographicCamera,
	PlaneGeometry,
	Scene,
	ShaderMaterial,
	Sphere,
	Box3,
	type Texture,
	Vector2,
	Vector3,
	WebGLRenderTarget,
	type WebGLRenderer
} from 'three';

/** The house's depth picture (the post chain's stable depth texture) and its size in pixels. */
export const sceneDepth = {
	uSceneDepth: { value: null as Texture | null },
	uDepthRes: { value: new Vector2(1, 1) }
};

/** The cached house picture (the post chain's output), for top-layer copies that redraw house pixels. */
export const sceneColor = { uSceneColor: { value: null as Texture | null } };

/**
 * Patches a material so fragments behind the house's depth are dropped: it can be drawn in the top
 * layer and still be hidden by furniture and walls. With `xray` > 0 the hidden fragments aren't
 * dropped but drawn at that fraction of their opacity (a marker seen through the sofa that covers it).
 */
export const occludeByHouse = (m: Material, xray = 0): void => {
	const before = m.onBeforeCompile.bind(m);
	const hidden = 'gl_FragCoord.z > texture2D(uSceneDepth, gl_FragCoord.xy / uDepthRes).r + 0.00006';
	m.onBeforeCompile = (shader, r) => {
		before(shader, r);
		Object.assign(shader.uniforms, sceneDepth);
		shader.fragmentShader = shader.fragmentShader.replace(
			'void main() {',
			`uniform sampler2D uSceneDepth; uniform vec2 uDepthRes;
void main() {
	${xray > 0 ? `float xrayFade = ${hidden} ? ${xray.toFixed(3)} : 1.0;` : `if (${hidden}) discard;`}`
		);
		if (xray > 0)
			shader.fragmentShader = shader.fragmentShader.replace(
				/}\s*$/,
				'\tgl_FragColor.a *= xrayFade;\n}'
			);
	};
	const key = m.customProgramCacheKey.bind(m);
	m.customProgramCacheKey = () => `${key()}+occlude${xray}`;
	m.needsUpdate = true;
};

const quad = new PlaneGeometry(2, 2);
const screenCam = new Camera();

/** The cached house picture, drawn as a full-screen quad (three converts it to the screen's colours). */
export const buildBlit = () => {
	const material = new MeshBasicMaterial({
		depthTest: false,
		depthWrite: false,
		toneMapped: false
	});
	const scene = new Scene();
	const mesh = new Mesh(quad, material);
	mesh.frustumCulled = false;
	scene.add(mesh);
	return {
		draw: (r: WebGLRenderer, tex: Texture): void => {
			material.map = tex;
			r.render(scene, screenCam);
		},
		dispose: () => material.dispose()
	};
};

/**
 * Round 5: a cached picture of a top-layer scene (the bookcase shelf), so orbiting frames blit it
 * instead of shading it again. `render` draws the scene into a 4× multisampled 8-bit target cleared
 * to transparent, encoded and blended exactly as on the screen (sRGB values; with normal blending
 * the colour ends up premultiplied); `draw` composites it over the screen, so the result matches
 * drawing the scene directly, antialiased edges and see-through glass included.
 */
export const buildLayerCache = () => {
	const target = new WebGLRenderTarget(1, 1, { samples: 4 });
	// three writes sRGB values only to the screen and to XR targets: this one stands in for the
	// screen; plain 8-bit storage, so nothing decodes or re-encodes the values on the way
	target.texture.colorSpace = SRGBColorSpace;
	target.texture.internalFormat = 'RGBA8';
	(target as unknown as { isXRRenderTarget: boolean }).isXRRenderTarget = true;
	const material = new ShaderMaterial({
		depthTest: false,
		depthWrite: false,
		transparent: true,
		blending: CustomBlending,
		blendSrc: OneFactor,
		blendDst: OneMinusSrcAlphaFactor,
		blendSrcAlpha: OneFactor,
		blendDstAlpha: OneMinusSrcAlphaFactor,
		uniforms: { uTex: { value: target.texture } },
		vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
		// premultiplied sRGB in, as is out (no colour conversion: the bytes are screen values already)
		fragmentShader: `
			uniform sampler2D uTex;
			varying vec2 vUv;
			void main() {
				vec4 c = texture2D(uTex, vUv);
				if (c.a <= 0.0) discard;
				gl_FragColor = c;
			}`
	});
	const scene = new Scene();
	const mesh = new Mesh(quad, material);
	mesh.frustumCulled = false;
	scene.add(mesh);
	const clearColor = new Color();
	return {
		/** The cache's colour target (for compiling the scene's shaders against it). */
		target,
		/** Draws `layer` through `cam` into the cache, at `w` × `h` pixels. */
		render: (r: WebGLRenderer, layer: Scene, cam: Camera, w: number, h: number): void => {
			if (target.width !== w || target.height !== h) target.setSize(w, h);
			const before = r.getRenderTarget();
			r.getClearColor(clearColor);
			const alpha = r.getClearAlpha();
			r.setRenderTarget(target);
			r.setClearColor(0x000000, 0);
			r.clear();
			r.render(layer, cam);
			r.setClearColor(clearColor, alpha);
			r.setRenderTarget(before);
		},
		/** Composites the cached picture over the current target. */
		draw: (r: WebGLRenderer): void => r.render(scene, screenCam),
		dispose: () => {
			target.dispose();
			material.dispose();
		}
	};
};

/**
 * The hand and the doll it carries: drawn last, over the overlay and the bookcase, with its own
 * soft light (the house's environment is set by Cast).
 */
export const handScene = new Scene();
{
	const key = new DirectionalLight('#ffe2bd', 1.6);
	key.position.set(4, 8, 6);
	handScene.add(new HemisphereLight('#fff4e0', '#6a4a33', 1.2), key);
	handScene.environmentIntensity = 0.8;
}

/** Objects on this layer cast the hand's shadow (the hand and the doll it carries). */
export const SHADOW_LAYER = 2;

/** The hand's shadow: a small depth map of the hand seen from the light, and a full-screen decal. */
export const buildHandShadow = () => {
	const SIZE = 512;
	const target = new WebGLRenderTarget(SIZE, SIZE, {
		depthBuffer: true
	});
	const cam = new OrthographicCamera(-1, 1, 1, -1, 0.05, 20);
	cam.layers.set(SHADOW_LAYER);
	const material = new ShaderMaterial({
		transparent: true,
		depthTest: false,
		depthWrite: false,
		uniforms: {
			...sceneDepth,
			uShadow: { value: target.texture },
			uProjInv: { value: null },
			uCamWorld: { value: null },
			uShadowMat: { value: null },
			uTexel: { value: 1 / SIZE },
			uStrength: { value: 0.5 }
		},
		vertexShader: `void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`,
		fragmentShader: `
			#include <packing>
			uniform sampler2D uSceneDepth, uShadow;
			uniform vec2 uDepthRes;
			uniform mat4 uProjInv, uCamWorld, uShadowMat;
			uniform float uTexel, uStrength;
			void main() {
				vec2 uv = gl_FragCoord.xy / uDepthRes;
				float d = texture2D(uSceneDepth, uv).r;
				if (d >= 0.99999) discard;
				vec4 v = uProjInv * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
				vec4 w = uCamWorld * vec4(v.xyz / v.w, 1.0);
				vec4 s = uShadowMat * w;
				vec3 p = s.xyz / s.w * 0.5 + 0.5;
				if (p.x < 0.0 || p.y < 0.0 || p.x > 1.0 || p.y > 1.0 || p.z > 1.0) discard;
				float sh = 0.0;
				for (int i = -2; i <= 2; i++)
					for (int j = -2; j <= 2; j++) {
						float z = unpackRGBAToDepth(texture2D(uShadow, p.xy + vec2(float(i), float(j)) * uTexel * 1.5));
						sh += (z < 0.999 && p.z - 0.004 > z) ? 1.0 : 0.0;
					}
				sh /= 25.0;
				if (sh <= 0.0) discard;
				gl_FragColor = vec4(0.04, 0.025, 0.02, sh * uStrength);
			}`
	});
	const scene = new Scene();
	const mesh = new Mesh(quad, material);
	mesh.frustumCulled = false;
	scene.add(mesh);
	const depthOnly = new MeshDepthMaterial({ depthPacking: RGBADepthPacking }); // depth packed in colour
	const box = new Box3();
	const clearColor = new Color();
	const WHITE = new Color(1, 1, 1);
	const sphere = new Sphere();
	const u = material.uniforms;

	return {
		/**
		 * Draws the shadow of the casters (objects of `layerScene` on SHADOW_LAYER) from a light in
		 * direction `toLight`, seen by `view`. `strength` 0 skips it.
		 */
		draw: (
			r: WebGLRenderer,
			layerScene: Scene,
			casters: Object3D[],
			view: Camera,
			toLight: Vector3,
			strength: number
		): void => {
			const shown = casters.filter((c) => c.visible);
			if (!shown.length || strength <= 0.001 || !sceneDepth.uSceneDepth.value) return;
			layerScene.updateMatrixWorld(); // the hand was moved this frame, after its last update
			box.makeEmpty();
			for (const c of shown) box.expandByObject(c);
			box.getBoundingSphere(sphere);
			const R = sphere.radius * 1.05;
			Object.assign(cam, { left: -R, right: R, top: R, bottom: -R, near: 0.05, far: 10 + R * 2 });
			cam.position.copy(sphere.center).addScaledVector(toLight, 10);
			cam.lookAt(sphere.center);
			cam.updateProjectionMatrix();
			cam.updateMatrixWorld();
			const before = r.getRenderTarget();
			const bg = layerScene.background;
			layerScene.background = null;
			layerScene.overrideMaterial = depthOnly;
			r.setRenderTarget(target);
			// white = farthest, in the packed depth
			r.getClearColor(clearColor);
			const clearAlpha = r.getClearAlpha();
			r.setClearColor(WHITE, 1);
			r.clear();
			r.render(layerScene, cam);
			r.setClearColor(clearColor, clearAlpha);
			layerScene.overrideMaterial = null;
			layerScene.background = bg;
			r.setRenderTarget(before);
			u.uProjInv.value = view.projectionMatrixInverse;
			u.uCamWorld.value = view.matrixWorld;
			u.uShadowMat.value = cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse);
			u.uStrength.value = strength;
			r.render(scene, screenCam);
		},
		/** dev: the hand's depth map and light camera, for debugging */
		target,
		cam,
		dispose: () => {
			target.dispose();
			material.dispose();
			depthOnly.dispose();
		}
	};
};
