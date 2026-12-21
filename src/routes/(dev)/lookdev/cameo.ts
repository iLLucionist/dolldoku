/**
 * SPIKE-002 (throwaway): cameos for reading the board from above. From straight above every doll
 * looks like a hat; so as the camera tilts toward Top view each placed doll gets a brass-framed
 * medallion over it with a three-quarter bust of its 3D model (rendered once into a small texture),
 * rimmed in the suspect's colour, plus a ring of that colour round its base. Both live in the
 * overlay (top layer); the ring hides behind furniture by the house's depth.
 */
import {
	Box3,
	CanvasTexture,
	DirectionalLight,
	Group,
	HemisphereLight,
	MathUtils,
	Mesh,
	MeshBasicMaterial,
	type OrthographicCamera,
	PerspectiveCamera,
	PlaneGeometry,
	RingGeometry,
	Scene,
	SRGBColorSpace,
	type Texture,
	Vector3,
	WebGLRenderTarget,
	type WebGLRenderer
} from 'three';
import type { Suspect } from './dolls.ts';
import { occludeByHouse } from './toplayer.ts';

/** On-screen cameo diameter in CSS pixels. */
const SIZE = 58;

/** A round alpha mask (white disc on black) for the portrait. */
const disc = (): Texture => {
	const c = document.createElement('canvas');
	c.width = c.height = 128;
	const g = c.getContext('2d')!;
	g.fillStyle = '#000';
	g.fillRect(0, 0, 128, 128);
	g.fillStyle = '#fff';
	g.beginPath();
	g.arc(64, 64, 54, 0, Math.PI * 2);
	g.fill();
	return new CanvasTexture(c);
};

/** The frame: a polished brass ring with a bead edge, the suspect's colour just inside it. */
const frame = (color: string): Texture => {
	const c = document.createElement('canvas');
	c.width = c.height = 256;
	const g = c.getContext('2d')!;
	const ring = (r0: number, r1: number, fill: string | CanvasGradient): void => {
		g.beginPath();
		g.arc(128, 128, r1, 0, Math.PI * 2);
		g.arc(128, 128, r0, 0, Math.PI * 2, true);
		g.fillStyle = fill;
		g.fill();
	};
	const brass = g.createLinearGradient(40, 20, 216, 236);
	brass.addColorStop(0, '#fff0bf');
	brass.addColorStop(0.35, '#d7a64c');
	brass.addColorStop(0.6, '#8a5f22');
	brass.addColorStop(1, '#e8c477');
	ring(106, 126, brass);
	ring(99, 108, color);
	g.strokeStyle = 'rgba(60,35,10,0.8)';
	g.lineWidth = 2;
	for (const r of [99, 108, 125]) {
		g.beginPath();
		g.arc(128, 128, r, 0, Math.PI * 2);
		g.stroke();
	}
	// beads round the outer edge
	for (let i = 0; i < 36; i++) {
		const a = (i / 36) * Math.PI * 2;
		g.beginPath();
		g.arc(128 + Math.cos(a) * 116, 128 + Math.sin(a) * 116, 3.2, 0, Math.PI * 2);
		g.fillStyle = i % 2 ? '#f6dc93' : '#a87a32';
		g.fill();
	}
	const t = new CanvasTexture(c);
	t.colorSpace = SRGBColorSpace;
	return t;
};

export type Cameos = {
	group: Group;
	/** Renders the busts once (call when the renderer is idle). */
	paint: (r: WebGLRenderer, env: Texture | null) => void;
	/** Places and fades the cameos for this camera; `at` gives each placed doll's base point and height. */
	update: (
		cam: OrthographicCamera,
		phi: number,
		at: (id: string) => [Vector3, number] | null
	) => void;
	dispose: () => void;
};

/** Builds a cameo and a base ring per suspect. */
export const buildCameos = (suspects: Suspect[]): Cameos => {
	const group = new Group();
	const plane = new PlaneGeometry(1, 1);
	const ringGeo = new RingGeometry(0.3, 0.37, 48);
	const mask = disc();
	const targets: WebGLRenderTarget[] = [];
	const items = suspects.map((s) => {
		const target = new WebGLRenderTarget(160, 160, { samples: 4 });
		target.texture.colorSpace = SRGBColorSpace;
		targets.push(target);
		const back = new Mesh(plane, new MeshBasicMaterial({ color: '#1c120b', transparent: true }));
		const bust = new Mesh(
			plane,
			new MeshBasicMaterial({ map: target.texture, alphaMap: mask, transparent: true })
		);
		const rim = new Mesh(plane, new MeshBasicMaterial({ map: frame(s.color), transparent: true }));
		bust.scale.setScalar(0.86);
		bust.position.z = 0.001;
		back.scale.setScalar(0.86);
		rim.position.z = 0.002;
		const cameo = new Group();
		cameo.add(back, bust, rim);
		const ringMat = new MeshBasicMaterial({
			color: s.color,
			transparent: true,
			depthWrite: false,
			polygonOffset: true,
			polygonOffsetFactor: -3
		});
		occludeByHouse(ringMat);
		const ring = new Mesh(ringGeo, ringMat);
		ring.rotation.x = -Math.PI / 2;
		group.add(cameo, ring);
		return { s, cameo, ring, mats: [back.material, bust.material, rim.material, ringMat] };
	});

	const studio = new Scene();
	const key = new DirectionalLight('#fff1dc', 2.4);
	key.position.set(2, 3, 4);
	studio.add(new HemisphereLight('#fff6ea', '#5a3d2a', 1.0), key);
	const cam = new PerspectiveCamera(22, 1, 0.05, 20);
	const q = new Vector3();

	return {
		group,
		paint: (r, env) => {
			studio.environment = env;
			studio.environmentIntensity = 0.7;
			const before = r.getRenderTarget();
			const alpha = r.getClearAlpha();
			r.setClearAlpha(0);
			for (const [i, it] of items.entries()) {
				const doll = it.s.build();
				studio.add(doll);
				// head and shoulders: the top quarter of the doll, from a three-quarter angle
				const box = new Box3().setFromObject(doll);
				const h = box.max.y - box.min.y;
				const head = new Vector3(0, box.max.y - h * 0.13, 0);
				cam.position.set(h * 0.38, head.y + h * 0.05, h * 0.62);
				cam.lookAt(head);
				r.setRenderTarget(targets[i]);
				r.clear();
				r.render(studio, cam);
				studio.remove(doll);
				doll.traverse((o) => {
					const m = o as Mesh;
					if (!m.isMesh) return;
					m.geometry.dispose();
					for (const mat of [m.material].flat()) mat.dispose();
				});
			}
			r.setRenderTarget(before);
			r.setClearAlpha(alpha);
		},
		update: (view, phi, at) => {
			// fade in from about 35° tilt toward straight down
			const k = MathUtils.smoothstep(0.62 - phi, 0, 0.3);
			const px = 1 / view.zoom; // world units per CSS pixel
			view.getWorldDirection(q);
			for (const it of items) {
				const p = at(it.s.id);
				const shown = !!p && k > 0.01;
				it.cameo.visible = it.ring.visible = shown;
				if (!p || !shown) continue;
				const [base, height] = p;
				it.ring.position.copy(base).setY(base.y + 0.03);
				// above the head, facing the camera, a constant size on screen
				it.cameo.position.copy(base).setY(base.y + height + 0.1);
				it.cameo.position.addScaledVector(q, -2); // nearer the camera than the doll
				it.cameo.quaternion.copy(view.quaternion);
				it.cameo.scale.setScalar(SIZE * px);
				for (const m of it.mats) m.opacity = k;
			}
		},
		dispose: () => {
			plane.dispose();
			ringGeo.dispose();
			mask.dispose();
			for (const t of targets) t.dispose();
			for (const it of items)
				for (const m of it.mats) {
					m.map?.dispose();
					m.dispose();
				}
		}
	};
};
