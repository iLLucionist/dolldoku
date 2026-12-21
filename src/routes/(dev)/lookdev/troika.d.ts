/** SPIKE-002 (throwaway): minimal types for the untyped `troika-three-text` package (only what labels.ts uses). */
declare module 'troika-three-text' {
	import type { Material, Mesh } from 'three';
	export class Text extends Mesh {
		text: string;
		font: string | null;
		fontSize: number;
		color: string | number;
		anchorX: number | 'left' | 'center' | 'right';
		anchorY: number | 'top' | 'middle' | 'bottom';
		letterSpacing: number;
		outlineWidth: number | string;
		outlineColor: string | number;
		outlineOpacity: number;
		material: Material;
		sync(callback?: () => void): void;
		dispose(): void;
	}
}
