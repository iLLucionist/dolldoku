/** SPIKE-002 (throwaway): minimal types for the untyped `n8ao` package (only what PostFX uses). */
declare module 'n8ao' {
	import type { Pass } from 'postprocessing';
	import type { Camera, Scene } from 'three';
	export class N8AOPostPass extends Pass {
		constructor(scene: Scene, camera: Camera, width?: number, height?: number);
		configuration: {
			aoRadius: number;
			distanceFalloff: number;
			intensity: number;
			aoSamples: number;
			denoiseSamples: number;
			denoiseRadius: number;
			gammaCorrection: boolean;
			halfRes: boolean;
			screenSpaceRadius: boolean;
		};
		setQualityMode(mode: 'Performance' | 'Low' | 'Medium' | 'High' | 'Ultra'): void;
	}
}
