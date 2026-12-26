<!-- @component SPIKE-002 (throwaway): the post chain (N8AO or SSAO → bloom → tilt-shift → tone mapping, film grade (lift, split tone), saturation and contrast, vignette, grain), rendered in a useTask. -->
<script lang="ts">
	import { useTask, useThrelte } from '@threlte/core';
	import {
		BlendFunction,
		BloomEffect,
		SMAAEffect,
		SMAAPreset,
		BrightnessContrastEffect,
		EffectComposer,
		EffectPass,
		HueSaturationEffect,
		NoiseEffect,
		NormalPass,
		RenderPass,
		SSAOEffect,
		TiltShiftEffect,
		ToneMappingEffect,
		ToneMappingMode,
		VignetteEffect
	} from 'postprocessing';
	import { N8AOPostPass } from 'n8ao';
	import {
		HalfFloatType,
		type Material,
		type Mesh,
		type MeshPhysicalMaterial,
		MeshStandardMaterial,
		type Object3D,
		Vector2,
		Vector3,
		type WebGLRenderTarget
	} from 'three';
	import { untrack } from 'svelte';
	import { overlay } from './board.ts';
	import { topLayer } from './cursor.ts';
	import { dirty, frame, houseHooks, legacy, perf, tick } from './frame.ts';
	import { FilmGrade } from './grade.ts';
	import { record, report } from './timing.ts';
	import {
		buildBlit,
		buildHandShadow,
		buildLayerCache,
		handScene,
		sceneColor,
		sceneDepth
	} from './toplayer.ts';
	import { view, vibe } from './vibe.svelte.ts';
	import { walk } from './walk-state.svelte.ts';

	const { scene, renderer, camera, size, autoRender, renderStage, invalidate } = useThrelte();
	const composer = new EffectComposer(renderer, {
		frameBufferType: HalfFloatType,
		multisampling: vibe.msaa
	});

	const hueSat = new HueSaturationEffect();
	const contrast = new BrightnessContrastEffect();
	const vignette = new VignetteEffect();
	const grain = new NoiseEffect({ blendFunction: BlendFunction.OVERLAY, premultiply: true });
	const toneMapping = new ToneMappingEffect({ mode: ToneMappingMode.AGX });
	const film = new FilmGrade();
	const buf = new Vector2();
	let tilt: TiltShiftEffect | undefined;
	let ssao: SSAOEffect | undefined;
	let n8ao: N8AOPostPass | undefined;
	let aoQuality = '';
	let firstDone = false;
	let compiled = false;
	let compiling = false;
	const smaa = new SMAAEffect({ preset: SMAAPreset.HIGH });
	const bloom = new BloomEffect({ mipmapBlur: true, luminanceSmoothing: 0.25, radius: 0.7 });
	/** The `perf.mergePost` the current passes were built with. */
	let builtMerge = perf.mergePost;
	let tableStandard = false;

	/**
	 * dev (A/B): draws the table (the mesh named "table") in a MeshStandardMaterial copy of its own
	 * material (no clearcoat or sheen), or back in its own.
	 */
	const swapTable = (root: Object3D, standard: boolean): void => {
		const t = root.getObjectByName('table') as Mesh | undefined;
		if (!t) return;
		const own = (t.userData.ownMaterial ??= t.material) as MeshPhysicalMaterial;
		if (t.material !== own) (t.material as Material).dispose();
		t.material = standard
			? new MeshStandardMaterial({
					color: own.color,
					map: own.map,
					roughness: own.roughness,
					roughnessMap: own.roughnessMap,
					metalness: own.metalness,
					envMapIntensity: own.envMapIntensity
				})
			: own;
	};

	/** Copies the knob values into the current effects. */
	const applyKnobs = (): void => {
		const t = vibe.tilt;
		const g = vibe.grade;
		if (tilt)
			Object.assign(tilt, {
				offset: t.offset,
				rotation: t.rotation,
				focusArea: t.focusArea,
				feather: t.feather
			});
		if (ssao) Object.assign(ssao, { intensity: vibe.ao.intensity, radius: vibe.ao.radius * 0.15 });
		if (n8ao)
			Object.assign(n8ao.configuration, {
				intensity: vibe.ao.intensity,
				aoRadius: vibe.ao.radius,
				distanceFalloff: vibe.ao.radius * 1.5,
				halfRes: vibe.ao.halfRes
			});
		if (n8ao && aoQuality !== vibe.ao.quality) {
			n8ao.setQualityMode(vibe.ao.quality);
			aoQuality = vibe.ao.quality;
		}
		if (composer.multisampling !== vibe.msaa) composer.multisampling = vibe.msaa;
		bloom.intensity = vibe.bloom.intensity;
		bloom.luminanceMaterial.threshold = vibe.bloom.threshold;
		hueSat.saturation = g.saturation;
		contrast.contrast = g.contrast;
		contrast.brightness = g.brightness;
		vignette.darkness = g.vignette;
		grain.blendMode.opacity.value = g.grain;
		film.set(vibe.film);
	};

	/** Builds the post passes for the current camera, blur kernel, AO mode, SMAA and `perf.mergePost`. */
	const buildPasses = (): void => {
		const cam = camera.current;
		const kernel = vibe.tilt.kernel;
		const aoMode = vibe.ao.mode;
		const smaaOn = vibe.smaa;
		builtMerge = perf.mergePost;
		composer.removeAllPasses();
		composer.addPass(new RenderPass(scene, cam));
		ssao = undefined;
		n8ao = undefined;
		aoQuality = '';
		if (aoMode === 'n8ao') {
			n8ao = new N8AOPostPass(scene, cam, size.current.width, size.current.height);
			n8ao.configuration.gammaCorrection = false; // tone mapping comes later in the chain
			composer.addPass(n8ao);
		}
		if (aoMode === 'ssao') {
			const normals = new NormalPass(scene, cam);
			composer.addPass(normals);
			ssao = new SSAOEffect(cam, normals.texture, {
				samples: 16,
				rings: 7,
				luminanceInfluence: 0.6,
				bias: 0.02,
				fade: 0.02,
				resolutionScale: 1
			});
			composer.addPass(new EffectPass(cam, ssao));
		}
		tilt = new TiltShiftEffect({ kernelSize: kernel });
		// Tone map first: grading and grain on HDR values above 1 go negative and turn black.
		const grading = [toneMapping, film, hueSat, contrast, vignette, grain];
		let last: EffectPass;
		if (perf.mergePost) {
			// Round 5: one full-screen pass instead of four (each one reads and writes a 1080p
			// half-float buffer). SMAA (the only convolution) first; the tilt blur before the bloom,
			// so out-of-focus glow stays (the glow is blurred already).
			last = new EffectPass(cam, ...(smaaOn ? [smaa] : []), tilt, bloom, ...grading);
		} else {
			// cheap screen-space antialiasing, far cheaper than MSAA on integrated GPUs
			if (smaaOn) composer.addPass(new EffectPass(cam, smaa));
			composer.addPass(new EffectPass(cam, bloom));
			composer.addPass(new EffectPass(cam, tilt));
			last = new EffectPass(cam, ...grading);
		}
		composer.addPass(last);
		// The chain ends in an off-screen buffer (the cached house picture), not on the screen.
		last.renderToScreen = false;
		const render = last.render.bind(last);
		last.render = (r, input, out, ...rest) => {
			output = out ?? undefined;
			render(r, input, out, ...rest);
		};
		// the top layer needs the house's depth, even when no pass asks for it (AO off)
		const c = composer as unknown as { depthRenderTarget: unknown; createDepthTexture(): void };
		if (!c.depthRenderTarget) c.createDepthTexture();
		// addPass sizes a pass to the canvas; the house picture can be smaller (pixel budget on hi-DPI
		// screens), and the AO then draws a shrunken ghost of the house
		const { width, height } = composer.inputBuffer;
		for (const p of composer.passes) p.setSize(width, height);
		(window as unknown as { __fx: unknown }).__fx = { composer, tilt };
		applyKnobs();
		dirty(true);
		invalidate();
	};

	// Rebuild the passes when the camera, the blur kernel, the AO mode or SMAA changes.
	// (SPIKE-003: `camera.current` isn't reactive; the walk mode's switch is)
	$effect(() => {
		void [camera.current, walk.on, vibe.tilt.kernel, vibe.ao.mode, vibe.smaa];
		untrack(buildPasses);
		return () => composer.removeAllPasses();
	});

	// Push the knob values into the effects.
	$effect(() => {
		void (
			JSON.stringify(vibe.tilt) +
			JSON.stringify(vibe.ao) +
			JSON.stringify(vibe.grade) +
			JSON.stringify(vibe.film) +
			JSON.stringify(vibe.bloom) +
			vibe.msaa
		); // track every knob
		applyKnobs();
		invalidate();
	});

	$effect(() => {
		composer.setSize(size.current.width, size.current.height);
		dirty();
		invalidate();
	});

	// Shadows are redrawn only when something that casts one moved (orbiting doesn't change them).
	renderer.shadowMap.autoUpdate = false;
	let output: WebGLRenderTarget | undefined;
	const blit = buildBlit();
	const handShadow = buildHandShadow();
	const toLight = new Vector3();
	const camSig = new Float64Array(32);
	let lastMove = -1e9;
	let settle = 0;
	let vibeSig = '';
	/** The benchmark is drawing still-quality frames (the camera counts as still). */
	let benchStill = false;
	/**
	 * True when the camera moved or zoomed visibly since the house was last drawn. The orbit
	 * controls' damping keeps nudging the camera by microscopic amounts long after it stops, so
	 * changes under 1e-5 don't count (they still add up against the last drawn camera).
	 */
	const cameraMoved = (): boolean => {
		const c = camera.current;
		c.updateMatrixWorld();
		const a = c.matrixWorld.elements;
		const b = c.projectionMatrix.elements;
		let moved = false;
		for (let i = 0; i < 16; i++)
			if (Math.abs(camSig[i] - a[i]) > 1e-5 || Math.abs(camSig[16 + i] - b[i]) > 1e-5) moved = true;
		if (moved) {
			camSig.set(a, 0);
			camSig.set(b, 16);
		}
		return moved;
	};
	$effect(() => () => {
		blit.dispose();
		handShadow.dispose();
	});

	$effect(() => {
		const before = autoRender.current;
		autoRender.set(false);
		return () => autoRender.set(before);
	});

	$effect(() => () => composer.dispose());

	const post = new Vector2();
	/**
	 * The house picture's size in pixels: the canvas's drawing buffer, scaled down to fit the pixel
	 * budget (`vibe.res.budget` megapixels, for hi-DPI screens). Round 5: the same size while the
	 * camera moves (no more blurry orbiting).
	 */
	const houseSize = (): Vector2 => {
		renderer.getDrawingBufferSize(buf);
		const s = legacy ? 1 : Math.min(1, Math.sqrt((vibe.res.budget * 1e6) / (buf.x * buf.y)));
		return post.set(Math.max(1, Math.round(buf.x * s)), Math.max(1, Math.round(buf.y * s)));
	};
	/** Round 5: the bookcase's cached picture; redrawn only when the shelf says its picture changed. */
	const shelfCache = buildLayerCache();
	let shelfSig = '';

	$effect(() => () => shelfCache.dispose());
	/** Resizes the post buffers and passes without touching the canvas (EffectComposer.setSize would). */
	const resizePost = (w: number, h: number): void => {
		composer.inputBuffer.setSize(w, h);
		composer.outputBuffer.setSize(w, h);
		const d = (composer as unknown as { depthRenderTarget: WebGLRenderTarget | null })
			.depthRenderTarget;
		d?.setSize(w, h);
		for (const p of composer.passes) p.setSize(w, h);
	};

	/** One frame: the house through the post chain when it changed, then the top layer. */
	const draw = (delta: number): void => {
		{
			// compile every shader program in the background first (parallel where the GPU driver allows),
			// so the page shows a loading card instead of freezing on the first frame
			if (!compiled) {
				if (!compiling) {
					compiling = true;
					const c0 = performance.now();
					// the house, the top layer (hand, plaques, grid) and the post passes' full-screen
					// materials, all at once
					const passes = composer.passes as unknown as {
						scene?: typeof scene;
						camera?: typeof camera.current;
						fullscreenMaterial?: unknown;
					}[];
					// (shaders depend on the target's colour format: the house and the passes draw into the
					// post buffers, the top layer onto the screen)
					renderer.setRenderTarget(composer.inputBuffer);
					const house = [
						renderer.compileAsync(scene, camera.current),
						...passes
							.filter((p) => p.fullscreenMaterial && p.scene && p.camera)
							.map((p) => renderer.compileAsync(p.scene!, p.camera!))
					];
					// the bookcase draws into its cache (linear colour, like the post buffers)
					renderer.setRenderTarget(shelfCache.target);
					const shelf = topLayer.shelf
						? [renderer.compileAsync(topLayer.shelf.scene, topLayer.shelf.camera)]
						: [];
					renderer.setRenderTarget(null);
					const top = [
						...shelf,
						renderer.compileAsync(overlay, camera.current),
						renderer.compileAsync(handScene, camera.current)
					];
					void Promise.all([...house, ...top]).then(() => {
						record('compile shaders (async)', performance.now() - c0);
						record('shader programs before the first frame', renderer.info.programs?.length ?? 0);
						compiled = true;
						invalidate();
					});
				}
				return;
			}
			const t0 = performance.now();
			// dev: A/B switches flipped from the console
			if (perf.mergePost !== builtMerge) buildPasses();
			if (perf.tableStandard !== tableStandard) {
				tableStandard = perf.tableStandard;
				swapTable(scene, tableStandard);
				dirty();
			}
			if (cameraMoved() || legacy) {
				dirty(legacy);
				lastMove = t0;
			}
			// AO only when the camera is still: skipped while it moves, one more frame once it stops
			const moving = !benchStill && t0 - lastMove < 120;
			if (n8ao) n8ao.enabled = !(vibe.ao.still && moving && !legacy);
			// Round 4: the house picture renders at a pixel budget, and lower still while the camera
			// moves; the frame is limited by shaded pixels, not geometry. Labels, hand and shelf stay sharp.
			const want = houseSize();
			if (want.x !== composer.inputBuffer.width || want.y !== composer.inputBuffer.height) {
				resizePost(want.x, want.y);
				dirty();
			}
			if (moving) {
				clearTimeout(settle);
				settle = window.setTimeout(() => {
					dirty();
					invalidate();
				}, 130);
			}
			const sig = JSON.stringify(vibe); // any knob (lights, colours, walls) changes the house
			if (sig !== vibeSig) {
				vibeSig = sig;
				dirty(true);
			}
			// The house through the whole post chain, only when something in it changed.
			if (frame.scene || !output) {
				renderer.shadowMap.needsUpdate = frame.shadows || !firstDone;
				houseHooks.beforeRender?.(camera.current);
				composer.render(delta);
				frame.scene = false;
				frame.shadows = false;
				frame.lastFull = t0;
				tick(frame.fulls, t0);
			}
			// The top layer on the screen: the cached house, the hand's shadow, then the overlay
			// (hand, grid, marker, plaques), unblurred and ungraded.
			const depthTarget = (composer as unknown as { depthRenderTarget: WebGLRenderTarget | null })
				.depthRenderTarget;
			sceneDepth.uSceneDepth.value = depthTarget?.depthTexture ?? null;
			// the depth is looked up by screen position, so divide by the canvas's size, not the depth's
			if (depthTarget) sceneDepth.uDepthRes.value.set(buf.x, buf.y);
			renderer.autoClear = false;
			renderer.setRenderTarget(null);
			renderer.clear();
			sceneColor.uSceneColor.value = output?.texture ?? null;
			if (output) blit.draw(renderer, output.texture);
			// round 5: an idling doll, lifted out of the cached house, drawn over it with the house's lights
			topLayer.idle?.(renderer, camera.current);
			const az = (vibe.key.azimuth * Math.PI) / 180;
			// a steep light, so the shadow lands near the hand and shows its height (Black & White)
			const el = (Math.max(vibe.key.elevation, 62) * Math.PI) / 180;
			toLight.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
			handShadow.draw(
				renderer,
				handScene,
				topLayer.casters,
				camera.current,
				toLight,
				topLayer.shadow
			);
			renderer.render(overlay, camera.current);
			// SPIKE-004: the search's hover cue and the first clue's sparkle (top layer only)
			topLayer.search?.(renderer, camera.current);
			// the bookcase, through its own perspective camera, then the hand over everything
			const sh = topLayer.shelf;
			if (sh && (legacy || !perf.cacheShelf)) {
				// round 4: drawn every frame
				renderer.clearDepth();
				renderer.shadowMap.needsUpdate = sh.shadows;
				sh.shadows = false;
				sh.redraw = false;
				shelfSig = '';
				renderer.render(sh.scene, sh.camera);
			} else if (sh) {
				// Round 5: its picture is cached (it has its own camera, so orbiting never changes it)
				// and drawn again only when the shelf flags a change, the canvas resizes or a knob moves.
				const s = `${buf.x}x${buf.y}|${vibeSig}`;
				if (sh.redraw || sh.shadows || s !== shelfSig) {
					renderer.shadowMap.needsUpdate = sh.shadows;
					sh.shadows = false;
					sh.redraw = false;
					shelfSig = s;
					shelfCache.render(renderer, sh.scene, sh.camera, buf.x, buf.y);
				}
				shelfCache.draw(renderer);
			}
			renderer.clearDepth();
			renderer.render(handScene, camera.current);
			renderer.autoClear = true;
			if (!firstDone) {
				firstDone = true;
				// the first frame compiles every shader program, so it is the slow one
				renderer.getContext().finish();
				record('first frame (shader compile + render)', performance.now() - t0);
				record('shader programs after it', renderer.info.programs?.length ?? 0);
				report('first frame shown (ms since navigation)');
				view.ready = true;
			}
			tick(frame.frames, t0);
		}
	};
	useTask(draw, { stage: renderStage, autoInvalidate: false });
	/** Waits for timer query results and returns their average and p95 in ms (null if unavailable). */
	const gpuTimes = async (
		gl: WebGL2RenderingContext,
		queries: WebGLQuery[]
	): Promise<{ gpuAvgMs: number; gpuP95Ms: number } | null> => {
		for (let i = 0; i < 100; i++) {
			if (queries.every((q) => gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE))) break;
			await new Promise((r) => setTimeout(r, 10));
		}
		const ms = queries.every((q) => gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE))
			? queries.map((q) => gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6).sort((a, b) => a - b)
			: [];
		for (const q of queries) gl.deleteQuery(q);
		if (!ms.length) return null;
		return {
			gpuAvgMs: +(ms.reduce((a, b) => a + b, 0) / ms.length).toFixed(2),
			gpuP95Ms: +ms[Math.floor(ms.length * 0.95)].toFixed(2)
		};
	};
	/**
	 * Standard benchmark (round 4): renders `frames` full frames synchronously at exactly w × h
	 * drawing-buffer pixels (default 1920 × 1080, pixel ratio 1) whatever the window's size, along
	 * a fixed orbit (full turn, tilt from near-top to low), each timed to GPU completion with a
	 * one-pixel read-back. Independent of requestAnimationFrame, so a throttled or hidden page still
	 * measures right. `still: true` renders every frame at still quality (AO on): the cost of the
	 * picture you look at; otherwise frames are "moving" (what orbiting draws). `shadows` (default
	 * true, the worst case) redraws the key light's shadow map every frame, as when walls fold.
	 * Round 5: also the GPU time per frame (timer queries, where the browser has them): a real frame
	 * loop overlaps the CPU's work with the GPU's, so the GPU time is what limits the frame rate,
	 * while the read-back timing adds the two (the conservative number). `pipelined: true` reads back
	 * only once at the end, so CPU and GPU overlap as in a real frame loop: its average is the frame
	 * time the page can sustain (no per-frame p95).
	 */
	const benchSync = (
		o: {
			w?: number;
			h?: number;
			frames?: number;
			still?: boolean;
			shadows?: boolean;
			pipelined?: boolean;
		} = {}
	): Record<string, unknown> => {
		const w = o.w ?? 1920;
		const h = o.h ?? 1080;
		const n = o.frames ?? 48;
		const pr = renderer.getPixelRatio();
		const was = renderer.getSize(new Vector2());
		const cam = camera.current;
		const saved = { pos: cam.position.clone(), q: cam.quaternion.clone() };
		benchStill = !!o.still;
		renderer.setPixelRatio(1);
		renderer.setSize(w, h, false);
		// the bookcase fits a w × h screen (it is placed by Cast's frame task, which this loop skips)
		topLayer.shelf?.place(w, h);
		const gl = renderer.getContext() as WebGL2RenderingContext;
		const px = new Uint8Array(4);
		const target = new Vector3(0, 0.3, 0);
		const radius = cam.position.distanceTo(target);
		const times: number[] = [];
		const timer = gl.getExtension('EXT_disjoint_timer_query_webgl2') as {
			TIME_ELAPSED_EXT: number;
		} | null;
		const queries: WebGLQuery[] = [];
		let start = 0;
		for (let i = 0; i <= n; i++) {
			const t = i / n;
			const theta = Math.PI / 4 + t * Math.PI * 2;
			const phi = 0.15 + 1.1 * Math.abs(Math.sin(t * Math.PI * 2));
			cam.position
				.set(Math.sin(phi) * Math.sin(theta), Math.cos(phi), Math.sin(phi) * Math.cos(theta))
				.multiplyScalar(radius)
				.add(target);
			cam.lookAt(target);
			dirty(o.shadows ?? true);
			const q = timer && i > 0 ? gl.createQuery() : null;
			if (q) gl.beginQuery(timer!.TIME_ELAPSED_EXT, q);
			const s = performance.now();
			draw(1 / 60);
			if (q) {
				gl.endQuery(timer!.TIME_ELAPSED_EXT);
				queries.push(q);
			}
			renderer.setRenderTarget(null);
			if (o.pipelined && i > 0 && i < n) continue;
			gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
			if (o.pipelined) {
				if (i === 0) start = performance.now();
				else times.push(...Array<number>(n).fill((performance.now() - start) / n));
			} else if (i > 0) times.push(performance.now() - s); // frame 0 warms up (resizes, compiles)
		}
		renderer.setPixelRatio(pr);
		renderer.setSize(was.x, was.y, false);
		const el = renderer.domElement;
		topLayer.shelf?.place(el.clientWidth, el.clientHeight);
		benchStill = false;
		cam.position.copy(saved.pos);
		cam.quaternion.copy(saved.q);
		dirty(true);
		invalidate();
		const sorted = [...times].sort((a, b) => a - b);
		const avg = times.reduce((a, b) => a + b, 0) / times.length;
		const result = {
			size: `${w}×${h}`,
			mode: o.still ? 'still quality' : 'moving',
			house: `${post.x}×${post.y}`,
			frames: times.length,
			avgMs: +avg.toFixed(2),
			p50Ms: +sorted[Math.floor(sorted.length / 2)].toFixed(2),
			p95Ms: +sorted[Math.floor(sorted.length * 0.95)].toFixed(2),
			fps: +(1000 / avg).toFixed(1),
			budget: vibe.res.budget,
			/** Resolves to the GPU time per frame (WebGL hands query results out a task later). */
			gpu: gpuTimes(gl, queries)
		};
		console.info('[benchSync]', JSON.stringify(result));
		return result;
	};

	// dev: lets a timing harness draw one frame on demand (the browser pane may throttle rAF)
	Object.assign(window, {
		__draw: draw,
		__frame: frame,
		__top: topLayer,
		__hs: handShadow,
		__benchSync: benchSync,
		__houseHooks: houseHooks
	});
</script>
