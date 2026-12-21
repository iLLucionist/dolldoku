/** SPIKE-002 (throwaway): every look knob in one reactive object, bound to the Tweakpane panel. */
export const vibe = $state({
	tilt: { offset: 0, rotation: 0, focusArea: 0.62, feather: 0.32, kernel: 3 },
	key: { intensity: 3.2, azimuth: -40, elevation: 52, color: '#ffd29e' },
	fill: { intensity: 1.1, sky: '#b9cdf5', ground: '#5a3d2a' },
	lamp: { intensity: 2.5, color: '#ffae5c' },
	ao: { enabled: true, intensity: 2.2, radius: 0.06 },
	grade: { saturation: 0.18, contrast: 0.1, brightness: 0.0, vignette: 0.5, grain: 0.05 }
});

/** Horizontal direction from the board center to the camera (unit length), updated as the camera orbits. */
export const view = $state({ dirX: Math.SQRT1_2, dirZ: Math.SQRT1_2 });

/** A deterministic 0..1 value per index (no Math.random), for plank and book color variation. */
export const hash01 = (i: number): number => (((i + 1) * 2654435761) >>> 0) / 4294967296;

/** Camera commands, registered by Scene and called from the page's buttons and keys. */
export type CameraAction =
	'top' | 'iso' | 'side' | 'left' | 'right' | 'zoomIn' | 'zoomOut' | 'reset';
export const cameraActions: Partial<Record<CameraAction, () => void>> = {};
