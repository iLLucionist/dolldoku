<!-- @component SPIKE-002 (throwaway): the post chain (N8AO or SSAO → bloom → tilt-shift → tone mapping, grade, vignette, grain), rendered in a useTask. -->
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
	import { HalfFloatType, Vector2 } from 'three';
	import { untrack } from 'svelte';
	import { overlay } from './board.ts';
	import { record, report } from './timing.ts';
	import { view, vibe } from './vibe.svelte.ts';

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
	};

	// Rebuild the passes when the camera, the blur kernel or the AO toggle changes.
	$effect(() => {
		const cam = camera.current;
		const kernel = vibe.tilt.kernel;
		const aoMode = vibe.ao.mode;
		const smaaOn = vibe.smaa;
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
		// cheap screen-space antialiasing, far cheaper than MSAA on integrated GPUs
		if (smaaOn) composer.addPass(new EffectPass(cam, smaa));
		composer.addPass(new EffectPass(cam, bloom));
		tilt = new TiltShiftEffect({ kernelSize: kernel });
		composer.addPass(new EffectPass(cam, tilt));
		// Tone map first: grading and grain on HDR values above 1 go negative and turn black.
		composer.addPass(new EffectPass(cam, toneMapping, hueSat, contrast, vignette, grain));
		(window as unknown as { __fx: unknown }).__fx = { composer, tilt };
		untrack(applyKnobs);
		invalidate();
		return () => composer.removeAllPasses();
	});

	// Push the knob values into the effects.
	$effect(() => {
		void (
			JSON.stringify(vibe.tilt) +
			JSON.stringify(vibe.ao) +
			JSON.stringify(vibe.grade) +
			JSON.stringify(vibe.bloom) +
			vibe.msaa
		); // track every knob
		applyKnobs();
		invalidate();
	});

	$effect(() => {
		composer.setSize(size.current.width, size.current.height);
		invalidate();
	});

	$effect(() => {
		const before = autoRender.current;
		autoRender.set(false);
		return () => autoRender.set(before);
	});

	$effect(() => () => composer.dispose());

	useTask(
		(delta) => {
			// compile every shader program in the background first (parallel where the GPU driver allows),
			// so the page shows a loading card instead of freezing on the first frame
			if (!compiled) {
				if (!compiling) {
					compiling = true;
					const c0 = performance.now();
					void renderer.compileAsync(scene, camera.current).then(() => {
						record('compile shaders (async)', performance.now() - c0);
						compiled = true;
						invalidate();
					});
				}
				return;
			}
			const t0 = performance.now();
			// Keep the post buffers at the canvas's real pixel size (window resizes, monitor changes).
			renderer.getDrawingBufferSize(buf);
			if (buf.x !== composer.inputBuffer.width || buf.y !== composer.inputBuffer.height)
				composer.setSize(size.current.width, size.current.height);
			composer.render(delta);
			if (!firstDone) {
				firstDone = true;
				// the first frame compiles every shader program, so it is the slow one
				renderer.getContext().finish();
				record('first frame (shader compile + render)', performance.now() - t0);
				report('first frame shown (ms since navigation)');
				view.ready = true;
			}
			// Labels and room tags straight onto the screen: unblurred and ungraded.
			renderer.autoClear = false;
			renderer.setRenderTarget(null);
			renderer.clearDepth();
			renderer.render(overlay, camera.current);
			renderer.autoClear = true;
			view.ms = view.ms * 0.8 + (performance.now() - t0) * 0.2;
			// real frame rate: frames rendered in the last second (rendering is on demand)
			view.frames = [...view.frames.filter((t) => t0 - t < 1000), t0];
		},
		{ stage: renderStage, autoInvalidate: false }
	);
</script>
