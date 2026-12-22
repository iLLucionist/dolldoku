/**
 * SPIKE-002 round 4 (throwaway): the few materials the themed ornaments need that the kit doesn't
 * make (polished brass plate, brushed aluminium, gunmetal, fairy-light glass), memoized by key and
 * freed together.
 */
import { type Material, MeshPhysicalMaterial } from 'three';

const made = new Map<string, Material>();

/** A memoized material for the ornaments. */
export const uiMat = (key: string, make: () => Material): Material =>
	made.get(key) ?? made.set(key, make()).get(key)!;

/** A memoized physical material from its parameters (keyed by `key`). */
export const uiPhys = (
	key: string,
	o: ConstructorParameters<typeof MeshPhysicalMaterial>[0]
): Material => uiMat(key, () => new MeshPhysicalMaterial(o));

/** Frees every ornament material (they rebuild on next use). */
export const disposeUiMats = (): void => {
	made.forEach((m) => m.dispose());
	made.clear();
};
