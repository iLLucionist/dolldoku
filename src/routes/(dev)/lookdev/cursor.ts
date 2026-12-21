/**
 * SPIKE-002 (throwaway): what the hand cursor should show, shared between the board (Cast), the
 * shelf (the page) and the hand layer (HandCursor). Plain mutable object, read every frame.
 */
import { Matrix4, type Object3D, Quaternion, Vector3 } from 'three';

/** What the top layer draws a shadow for (the hand and a carried doll), and how dark (0 = none). */
export const topLayer = { casters: [] as Object3D[], shadow: 0 };

/** The house's solid meshes the hand hovers over (set by Room, with a BVH for fast raycasts). */
export const solids: Object3D[] = [];

export const cursor = {
	/** Pointer position in CSS pixels. */
	x: 0,
	y: 0,
	/** Over the shelf: the hand layer draws the hand there (over the board, the board draws its own). */
	show: false,
	/** Carrying a doll over the board: the pinch is drawn at (carryX, carryY). */
	carry: false,
	carryX: 0,
	carryY: 0,
	/** Hovering something that can be picked up (a doll on the board or the shelf). */
	ready: false,
	/** The mouse button is down (the index finger taps). */
	pressed: false,
	/** Pixels per world unit on the board camera, so the hand matches the dolls' scale. */
	pxPerUnit: 100,
	/** Something changed: the hand layer redraws. */
	dirty: true
};

/**
 * Which way the pointing finger leans on screen, from the cursor's horizontal position: north-west
 * (arm from the bottom right) over the house, turning to north-east (arm from the bottom left) as the
 * cursor nears the shelf on the right, so the arm never covers the shelf. Returns (x, y) in screen
 * terms, y up.
 */
export const pointLean = (x: number, width: number): [number, number] => {
	const s = x / Math.max(1, width);
	const t = Math.min(1, Math.max(0, (s - 0.55) / 0.25));
	const b = t * t * (3 - 2 * t);
	return [-0.55 + 1.1 * b, 0.5];
};

/** A hand orientation from where the finger points and which way the palm faces (hand: -y finger, +z palm). */
export const aimHand = (finger: Vector3, palm: Vector3, out = new Quaternion()): Quaternion => {
	const y = finger.clone().normalize().negate();
	const z = palm.clone().addScaledVector(y, -palm.dot(y)).normalize();
	const x = new Vector3().crossVectors(y, z);
	return out.setFromRotationMatrix(new Matrix4().makeBasis(x, y, z));
};
