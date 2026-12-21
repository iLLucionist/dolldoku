<!-- @component SPIKE-002 (throwaway): the hand cursor, drawn in its own small transparent WebGL layer on top of the whole page, so it works over the board and the shelf alike. Points (fingertip on the mouse), taps on click, opens into a "ready to pinch" pose over something it can pick up, and pinches a carried doll at the doll's head. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import {
		DirectionalLight,
		HemisphereLight,
		MathUtils,
		Matrix4,
		PerspectiveCamera,
		PMREMGenerator,
		Quaternion,
		Scene,
		SRGBColorSpace,
		Vector3,
		WebGLRenderer
	} from 'three';
	import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
	import { aimHand, cursor, pointLean } from './cursor.ts';
	import { buildHand } from './hand.ts';

	let canvas: HTMLCanvasElement;

	onMount(() => {
		const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
		renderer.setPixelRatio(devicePixelRatio);
		renderer.outputColorSpace = SRGBColorSpace;
		renderer.setClearColor(0x000000, 0);
		const scene = new Scene();
		const pmrem = new PMREMGenerator(renderer);
		const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
		scene.environment = env;
		scene.environmentIntensity = 0.6;
		const key = new DirectionalLight('#fff1dc', 2.0);
		key.position.set(-2, 3, 4);
		scene.add(new HemisphereLight('#fff6ea', '#5a3d2a', 0.9), key);
		// a perspective camera at the origin looking down -z: the hand reaches into the screen, so the
		// cuff near you is large and the fingertip far away is small, like an arm in a first-person game
		const FOV = 32;
		const cam = new PerspectiveCamera(FOV, 1, 0.05, 100);
		const hand = buildHand();
		scene.add(hand.root);

		const resize = (): void => {
			renderer.setSize(innerWidth, innerHeight, false);
			cam.aspect = innerWidth / innerHeight;
			cam.updateProjectionMatrix();
			cursor.dirty = true;
		};
		resize();
		addEventListener('resize', resize);

		/**
		 * The hand's orientation from where the finger points (camera space) and which way the palm faces.
		 * The hand's local -y is the finger, +z the palm.
		 */
		const aim = (finger: Vector3, palm: Vector3): Quaternion => {
			const y = finger.clone().normalize().negate();
			const z = palm.clone().addScaledVector(y, -palm.dot(y)).normalize();
			const x = new Vector3().crossVectors(y, z);
			return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, z));
		};
		// pointing: away into the scene and up-left (north-west), palm down, so you see the back of the hand
		const qPoint = aim(new Vector3(-0.55, 0.5, -1), new Vector3(0.15, -1, 0.2));
		// carrying: fingers down and a little away, pinching the doll's head, back of the hand to you
		const qCarry = aim(new Vector3(0, -1, -0.35), new Vector3(0, -0.2, -1));
		const DIST = 6; // how far into the screen the fingertip sits
		let grip = 0;
		let tap = 0;
		let ready = 0;
		let visible = 0;
		const anchor = new Vector3();
		let last = performance.now();
		let raf = 0;

		const ease = (v: number, to: number, k: number, dt: number): number =>
			v + (to - v) * (1 - Math.exp(-dt * k));

		const frame = (now: number): void => {
			raf = requestAnimationFrame(frame);
			const dt = Math.min((now - last) / 1000, 1 / 20);
			last = now;
			const goals = [
				cursor.carry ? 1 : 0,
				cursor.pressed ? 1 : 0,
				cursor.ready && !cursor.carry ? 1 : 0
			];
			const moving =
				Math.abs(goals[0] - grip) + Math.abs(goals[1] - tap) + Math.abs(goals[2] - ready) > 0.003;
			if (!moving && !cursor.dirty) return;
			cursor.dirty = false;
			grip = ease(grip, goals[0], 14, dt);
			tap = ease(tap, goals[1], 30, dt);
			ready = ease(ready, goals[2], 12, dt);
			visible = cursor.show ? 1 : 0;
			hand.root.visible = visible > 0;
			hand.setPose(grip, tap, ready);
			// size: at the fingertip's depth the hand is about one and a half board cells long
			const worldPerPx = (2 * DIST * Math.tan(MathUtils.degToRad(FOV / 2))) / innerHeight;
			hand.root.scale.setScalar((cursor.pxPerUnit * 1.6 * worldPerPx) / 0.25);
			// the finger leans north-west over the house and north-east toward the shelf
			const [lx, ly] = pointLean(cursor.x, innerWidth);
			aimHand(new Vector3(lx, ly, -1), new Vector3(0.15 * Math.sign(-lx), -1, 0.2), qPoint);
			hand.root.quaternion.slerpQuaternions(qPoint, qCarry, grip);
			// the fingertip (pointing) or the pinch (carrying) sits DIST away along the ray through the target pixel
			const px = cursor.carry ? cursor.carryX : cursor.x;
			const py = cursor.carry ? cursor.carryY : cursor.y;
			const target = new Vector3((px / innerWidth) * 2 - 1, -(py / innerHeight) * 2 + 1, 0.5)
				.unproject(cam)
				.normalize()
				.multiplyScalar(DIST);
			hand.root.position.set(0, 0, 0);
			hand.root.updateMatrixWorld(true);
			const tipAt = hand.tip.getWorldPosition(new Vector3());
			const pinchAt = hand.pinch.getWorldPosition(new Vector3());
			anchor.lerpVectors(tipAt, pinchAt, grip);
			hand.root.position.copy(target).sub(anchor);
			renderer.render(scene, cam);
		};
		raf = requestAnimationFrame(frame);

		// The hand follows the mouse over the board's canvas and the shelf; elsewhere the normal pointer shows.
		const onmove = (ev: PointerEvent): void => {
			cursor.x = ev.clientX;
			cursor.y = ev.clientY;
			const t = ev.target as Element;
			cursor.show = !!t.closest('.shelf');
			cursor.dirty = true;
		};
		const ondown = (): void => {
			cursor.pressed = true;
			cursor.dirty = true;
		};
		const onup = (): void => {
			cursor.pressed = false;
			cursor.dirty = true;
		};
		addEventListener('pointermove', onmove, true);
		addEventListener('pointerdown', ondown, true);
		addEventListener('pointerup', onup, true);

		return () => {
			cancelAnimationFrame(raf);
			removeEventListener('pointermove', onmove, true);
			removeEventListener('pointerdown', ondown, true);
			removeEventListener('pointerup', onup, true);
			removeEventListener('resize', resize);
			hand.dispose();
			env.dispose();
			pmrem.dispose();
			renderer.dispose();
		};
	});
</script>

<canvas class="hand" bind:this={canvas} aria-hidden="true"></canvas>

<style>
	.hand {
		position: fixed;
		inset: 0;
		width: 100vw;
		height: 100vh;
		pointer-events: none;
		z-index: 50;
	}
</style>
