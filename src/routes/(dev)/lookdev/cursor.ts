/**
 * SPIKE-002 (throwaway): what the hand cursor should show, shared between the board (Room), the
 * suspects and the hand (Cast) and the top layer (PostFX). Plain mutable objects, read every frame.
 */
import {
	type Camera,
	Matrix4,
	type Object3D,
	Quaternion,
	Vector3,
	type WebGLRenderer
} from 'three';
import type { Shelf } from './shelf.ts';

/** What the top layer draws a shadow for (the hand and a carried doll), and how dark (0 = none). */
export const topLayer = {
	casters: [] as Object3D[],
	shadow: 0,
	/** The bookcase: its own scene and perspective camera, drawn between the overlay and the hand. */
	shelf: null as Shelf | null,
	/** Round 5: draws an idling doll over the cached house, before the overlay (Cast sets it, PostFX calls it). */
	idle: null as ((r: WebGLRenderer, cam: Camera) => void) | null,
	/** SPIKE-004: the search's hover cue, drawn after the overlay (Search sets it, PostFX calls it). */
	search: null as ((r: WebGLRenderer, cam: Camera) => void) | null
};

/** The house's solid meshes the hand hovers over (set by Room, with a BVH for fast raycasts). */
export const solids: Object3D[] = [];

export const cursor = {
	/** Pointer position in CSS pixels over the canvas, and the canvas width. */
	x: 0,
	y: 0,
	width: 1,
	/** Hovering something that can be picked up (a doll on the board or the shelf). */
	ready: false,
	/** The mouse button is down (the index finger taps). */
	pressed: false,
	/** The pointer is over the bookcase (the board ignores it there). */
	overShelf: false
};

/**
 * The horizontal direction toward the camera, from the camera's own axes (not its position, which
 * panning moves): its backward axis plus its down axis, both flattened, so it stays defined in Top
 * view (backward is vertical there, down still points toward the viewer's side). Also the tilt:
 * 0 looking straight down, π/2 level.
 */
export const towardCamera = (cam: Object3D, out = new Vector3()): { dir: Vector3; phi: number } => {
	const e = cam.matrixWorld.elements;
	out.set(e[8] - e[4], 0, e[10] - e[6]).normalize();
	return { dir: out, phi: Math.acos(Math.min(1, Math.max(-1, e[9]))) };
};

/** A hand orientation from where the finger points and which way the palm faces (hand: -y finger, +z palm). */
export const aimHand = (finger: Vector3, palm: Vector3, out = new Quaternion()): Quaternion => {
	const y = finger.clone().normalize().negate();
	const z = palm.clone().addScaledVector(y, -palm.dot(y)).normalize();
	const x = new Vector3().crossVectors(y, z);
	return out.setFromRotationMatrix(new Matrix4().makeBasis(x, y, z));
};
