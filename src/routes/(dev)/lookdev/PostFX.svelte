<!-- @component SPIKE-002 (throwaway): the post chain (AO → tilt-shift → grade → vignette, grain, tone mapping), rendered in a useTask. -->
<script lang="ts">
	import { useTask, useThrelte } from '@threlte/core';
	import {
		BlendFunction,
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
	import { HalfFloatType } from 'three';
	import { untrack } from 'svelte';
	import { vibe } from './vibe.svelte.ts';

	const { scene, renderer, camera, size, autoRender, renderStage, invalidate } = useThrelte();
	const composer = new EffectComposer(renderer, {
		frameBufferType: HalfFloatType,
		multisampling: 4
	});

	const hueSat = new HueSaturationEffect();
	const contrast = new BrightnessContrastEffect();
	const vignette = new VignetteEffect();
	const grain = new NoiseEffect({ blendFunction: BlendFunction.OVERLAY, premultiply: true });
	const toneMapping = new ToneMappingEffect({ mode: ToneMappingMode.AGX });
	let tilt: TiltShiftEffect | undefined;
	let ssao: SSAOEffect | undefined;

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
		if (ssao) Object.assign(ssao, { intensity: vibe.ao.intensity, radius: vibe.ao.radius });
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
		const aoOn = vibe.ao.enabled;
		composer.removeAllPasses();
		composer.addPass(new RenderPass(scene, cam));
		ssao = undefined;
		if (aoOn) {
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
		void (JSON.stringify(vibe.tilt) + JSON.stringify(vibe.ao) + JSON.stringify(vibe.grade)); // track every knob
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

	useTask((delta) => composer.render(delta), { stage: renderStage, autoInvalidate: false });
</script>
