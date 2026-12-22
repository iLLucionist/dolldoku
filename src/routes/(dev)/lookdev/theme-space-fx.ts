/**
 * SPIKE-002 animations round 2 (throwaway): the aether station's own ambient effects, beyond the
 * anchors its props place (`theme-space-house.ts` lists those):
 * - **Passing ships:** now and then (every 40–90 s, seeded) an airship drifts slowly past the great
 *   viewport, or a comet streaks across it: a picture on the viewport's starfield, in front of the
 *   stars and behind the brass mullions (the house's depth hides it there).
 * - **Pneumatic post:** a copper capsule shoots along the glass tube on the deck's wall every 10–22 s
 *   and lands with a puff at the far terminal.
 * - **Gauge needles:** every live gauge on the consoles, mainframes and machines trembles and
 *   wanders a little; all needles in one draw call, turned on the GPU. Their static stand-ins hide.
 * - **Automaton:** a small brass automaton (registered model `space-automaton`, a `mover` anchor in
 *   the house) circles the reactor core, its head turning to look about and its eye blinking.
 * Everything lives in the top layer and switches with the ✦ Ambient menu by its `label`.
 */
import {
	BufferAttribute,
	BufferGeometry,
	CanvasTexture,
	CylinderGeometry,
	DoubleSide,
	Group,
	LatheGeometry,
	Mesh,
	MeshStandardMaterial,
	type Object3D,
	PlaneGeometry,
	SphereGeometry,
	TorusGeometry,
	Vector2,
	Vector3
} from 'three';
import {
	AMBIENT,
	type AmbientCtx,
	type AmbientEffect,
	type AmbientHook,
	type AmbientSpec,
	type AnchorInfo,
	effectMaterial,
	param,
	registerModel,
	schedule
} from './ambient.ts';
import { rng } from './textures.ts';

type V3 = [number, number, number];
const pi = Math.PI;
const TAU = pi * 2;

// ---------------------------------------------------------------------------------------------
// Passing ships (the great viewport)
// ---------------------------------------------------------------------------------------------

/** Paints a canvas picture as a texture whose colours go to the screen unconverted (the top layer is sRGB). */
const picture = (
	w: number,
	h: number,
	draw: (g: CanvasRenderingContext2D) => void
): CanvasTexture => {
	const c = document.createElement('canvas');
	c.width = w;
	c.height = h;
	draw(c.getContext('2d')!);
	return new CanvasTexture(c);
};

/** A distant airship, side on, heading +x: a bronze envelope lit along its top, ribs, fins, a gondola with lit windows. */
const airshipArt = (): CanvasTexture =>
	picture(256, 96, (g) => {
		const grad = g.createLinearGradient(0, 14, 0, 62);
		grad.addColorStop(0, '#e8c890');
		grad.addColorStop(0.25, '#8a6a44');
		grad.addColorStop(1, '#2a1e16');
		g.fillStyle = grad;
		g.beginPath();
		g.ellipse(124, 38, 100, 25, 0, 0, TAU);
		g.fill();
		g.strokeStyle = 'rgba(20,12,6,0.55)';
		g.lineWidth = 1.5;
		for (let x = 44; x < 210; x += 18) {
			const k = Math.sqrt(Math.max(0, 1 - ((x - 124) / 100) ** 2)) * 25;
			g.beginPath();
			g.moveTo(x, 38 - k);
			g.lineTo(x, 38 + k);
			g.stroke();
		}
		g.fillStyle = '#3a2a1c';
		for (const s of [-1, 1]) {
			g.beginPath();
			g.moveTo(40, 38);
			g.lineTo(14, 38 + s * 22);
			g.lineTo(30, 38 + s * 4);
			g.fill();
		}
		g.strokeStyle = '#5a4430';
		g.lineWidth = 1;
		for (const x of [104, 150]) {
			g.beginPath();
			g.moveTo(x, 60);
			g.lineTo(x + 6, 70);
			g.stroke();
		}
		g.fillStyle = '#4a3624';
		g.fillRect(100, 68, 60, 12);
		g.fillStyle = '#ffd27a';
		for (let x = 106; x < 156; x += 9) g.fillRect(x, 72, 4, 3);
		g.fillStyle = '#ff5a3a';
		g.beginPath();
		g.arc(222, 40, 2.5, 0, TAU);
		g.fill();
	});

/** A comet heading +x: a white-hot head and a long blue-white tail fading behind it. */
const cometArt = (): CanvasTexture =>
	picture(256, 64, (g) => {
		const tail = g.createLinearGradient(0, 0, 236, 0);
		tail.addColorStop(0, 'rgba(120,170,255,0)');
		tail.addColorStop(0.7, 'rgba(170,210,255,0.35)');
		tail.addColorStop(1, 'rgba(240,248,255,0.9)');
		g.fillStyle = tail;
		g.beginPath();
		g.moveTo(0, 26);
		g.quadraticCurveTo(150, 22, 236, 29);
		g.lineTo(236, 35);
		g.quadraticCurveTo(150, 42, 0, 38);
		g.fill();
		const head = g.createRadialGradient(236, 32, 0, 236, 32, 18);
		head.addColorStop(0, 'rgba(255,255,255,1)');
		head.addColorStop(0.3, 'rgba(220,235,255,0.8)');
		head.addColorStop(1, 'rgba(160,200,255,0)');
		g.fillStyle = head;
		g.fillRect(212, 8, 44, 48);
	});

const pictureVertex = /* glsl */ `
varying vec2 vUv;
void main() {
	vUv = uv;
	gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const pictureFragment = /* glsl */ `
uniform sampler2D uMap;
uniform float uAlpha;
varying vec2 vUv;
void main() {
	vec4 c = texture2D(uMap, vUv);
	gl_FragColor = vec4(c.rgb, c.a * uAlpha);
}`;

/**
 * Something passing the viewport whose starfield is `a` (a `stars`-tagged mesh, baked in its wall's
 * frame): every 40–90 s an airship (slow, 18 s across) or a comet (2.5 s, on a slant), seeded.
 */
const passing = (a: AnchorInfo): AmbientEffect => {
	const src = a.object as Mesh;
	src.geometry.computeBoundingBox();
	const box = src.geometry.boundingBox!;
	const centre = box.getCenter(new Vector3());
	// the window is a circle about 0.5 across the middle of the starfield; looking down through it
	// you see the lower half of the plane, so the paths run a little below the centre
	const half = Math.min(box.max.x - box.min.x, box.max.y - box.min.y) / 2;
	const r = rng(a.seed);
	const ship = { tex: airshipArt(), w: 0.34, h: 0.13, time: 18 };
	const comet = { tex: cometArt(), w: 0.46, h: 0.11, time: 2.5 };
	const u = { uMap: { value: ship.tex }, uAlpha: { value: 0 } };
	const m = effectMaterial({
		uniforms: u,
		vertexShader: pictureVertex,
		fragmentShader: pictureFragment
	});
	const plane = new Mesh(new PlaneGeometry(1, 1), m);
	plane.renderOrder = 8;
	plane.visible = false;
	const root = new Group();
	root.add(plane);
	const events = schedule(a.seed, 40, 90, 8);
	const plans: { comet: boolean; y: number; dir: number; tilt: number }[] = [];
	const plan = (i: number) => {
		while (plans.length <= i)
			plans.push({
				comet: r() < 0.4,
				y: -0.3 + r() * 0.3,
				dir: r() < 0.5 ? 1 : -1,
				tilt: (r() - 0.5) * 0.5
			});
		return plans[i];
	};
	return {
		object: root,
		kind: 'custom',
		label: 'Passing ships',
		follow: src,
		update: (t, on) => {
			const ev = events(t.time);
			const p = ev.index >= 0 ? plan(ev.index) : null;
			const kind = p?.comet ? comet : ship;
			plane.visible = on && !!p && ev.age < kind.time;
			if (!plane.visible || !p) return;
			const f = ev.age / kind.time;
			const span = half * 1.1;
			u.uMap.value = kind.tex;
			// fade in and out at the ends of the run, so it never pops
			u.uAlpha.value = Math.min(1, f * 6, (1 - f) * 6) * (p.comet ? 1 : 0.9);
			const x = (-1 + 2 * f) * span * p.dir;
			const y = p.y * half + (p.comet ? x * Math.tan(p.tilt) : Math.sin(t.time * 0.6) * 0.004);
			plane.scale.set(kind.w * p.dir, kind.h, 1);
			plane.rotation.z = p.comet ? p.tilt : 0;
			plane.position.set(centre.x + x, centre.y + y, centre.z + 0.004);
		},
		dispose: () => {
			plane.geometry.dispose();
			m.dispose();
			ship.tex.dispose();
			comet.tex.dispose();
		}
	};
};

/** The viewports with traffic: the control deck's great one. */
const traffic: AmbientHook = (ctx) =>
	ctx
		.anchors('stars')
		.filter((a) => a.object.name === 'space:deck-viewport')
		.map(passing);

// ---------------------------------------------------------------------------------------------
// Pneumatic post
// ---------------------------------------------------------------------------------------------

const capsuleVertex = /* glsl */ `
varying vec3 vN;
void main() {
	vN = normalize(mat3(modelMatrix) * normal);
	gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const capsuleFragment = /* glsl */ `
uniform vec3 uDark;
uniform vec3 uLight;
uniform float uNight;
varying vec3 vN;
void main() {
	float k = clamp(vN.y * 0.6 + 0.5, 0.0, 1.0);
	vec3 c = mix(uDark, uLight, k) + pow(1.0 - abs(vN.z), 4.0) * 0.12;
	gl_FragColor = vec4(c * mix(1.0, 0.6, uNight), 1.0);
}`;

/**
 * A capsule along a `capsule` anchor's tube (local x, `len` long): every 10–22 s it shoots from one
 * terminal to the other in under a second, alternating, and lands with a little puff.
 */
const capsuleRun = (a: AnchorInfo, burst: AmbientCtx['burst']): AmbientEffect => {
	const len = param(a.params, 'len', 2);
	const g = new CylinderGeometry(0.02, 0.02, 0.09, 12);
	g.rotateZ(pi / 2);
	const m = effectMaterial({
		uniforms: {
			uDark: { value: new Vector3(0.35, 0.16, 0.08) },
			uLight: { value: new Vector3(0.95, 0.62, 0.4) },
			uNight: AMBIENT.uNight
		},
		vertexShader: capsuleVertex,
		fragmentShader: capsuleFragment
	});
	m.transparent = false;
	const capsule = new Mesh(g, m);
	capsule.visible = false;
	const root = new Group();
	root.add(capsule);
	const T = 0.9;
	const events = schedule(a.seed, 10, 22, 4);
	let landed = -1;
	const end = new Vector3();
	return {
		object: root,
		kind: 'custom',
		label: 'Pneumatic post',
		follow: a.object,
		update: (t, on) => {
			const ev = events(t.time);
			capsule.visible = on && ev.index >= 0 && ev.age < T;
			const dir = ev.index % 2 ? -1 : 1;
			if (capsule.visible) {
				const f = ev.age / T;
				// a fast start and a cushioned arrival
				const e = 1 - (1 - f) ** 3;
				capsule.position.set((-0.5 + e) * len * dir, 0, 0);
			} else if (on && ev.index >= 0 && ev.index !== landed && ev.age < T + 0.5) {
				landed = ev.index;
				end.set((len / 2) * dir, 0.02, 0).applyMatrix4(a.object.matrixWorld);
				burst(end, { count: 6, color: '#f2efe8', opacity: 0.45, size: [0.02, 0.06], life: 0.9 });
			}
		},
		dispose: () => {
			g.dispose();
			m.dispose();
		}
	};
};

/** Capsules for every pneumatic tube in the house. */
const post: AmbientHook = (ctx) => ctx.anchors('capsule').map((a) => capsuleRun(a, ctx.burst));

// ---------------------------------------------------------------------------------------------
// Gauge needles
// ---------------------------------------------------------------------------------------------

const needleVertex = /* glsl */ `
attribute vec3 aPivot;
attribute vec3 aU;
attribute vec3 aV;
attribute vec4 aMeta;
uniform float uTime;
void main() {
	float ph = aMeta.y;
	// a fine tremble on a slow wander, each needle out of step
	float a = aMeta.x
		+ 0.03 * sin(uTime * 23.0 + ph * 40.0)
		+ 0.018 * sin(uTime * 37.0 + ph * 13.0)
		+ 0.09 * sin(uTime * (0.4 + fract(ph * 7.0) * 0.5) + ph * 6.0);
	vec3 d = cos(a) * aU + sin(a) * aV;
	vec3 p = -sin(a) * aU + cos(a) * aV;
	vec3 n = normalize(cross(aU, aV));
	vec3 w = aPivot + n * 0.003 + d * aMeta.z + p * aMeta.w;
	gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}`;

const needleFragment = /* glsl */ `
void main() {
	gl_FragColor = vec4(0.07, 0.06, 0.05, 1.0);
}`;

/** Every `needle` anchor's needle in one mesh (the gauges stand still: they are furniture), turned on the GPU. */
const needles: AmbientHook = (ctx) => {
	const list = ctx.anchors('needle');
	const n = list.length;
	const pivot = new Float32Array(n * 4 * 3);
	const uA = new Float32Array(n * 4 * 3);
	const vA = new Float32Array(n * 4 * 3);
	const meta = new Float32Array(n * 4 * 4);
	const index: number[] = [];
	const ex = new Vector3();
	const ey = new Vector3();
	const at = new Vector3();
	for (const [i, a] of list.entries()) {
		a.object.updateWorldMatrix(true, false);
		const mw = a.object.matrixWorld;
		at.setFromMatrixPosition(mw);
		ex.setFromMatrixColumn(mw, 0).normalize();
		ey.setFromMatrixColumn(mw, 1).normalize();
		const len = param(a.params, 'len', 0.03);
		const tail = param(a.params, 'tail', 0.006);
		const w = param(a.params, 'width', 0.003) / 2;
		const rest = param(a.params, 'rest', 0);
		const ph = (a.seed % 1000) / 1000;
		const corners: [number, number][] = [
			[-tail, -w],
			[len, -w * 0.4],
			[len, w * 0.4],
			[-tail, w]
		];
		for (const [k, [s, c]] of corners.entries()) {
			const v = i * 4 + k;
			pivot.set(at.toArray(), v * 3);
			uA.set(ex.toArray(), v * 3);
			vA.set(ey.toArray(), v * 3);
			meta.set([rest, ph, s, c], v * 4);
		}
		index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
	}
	const g = new BufferGeometry();
	g.setAttribute('position', new BufferAttribute(pivot.slice(), 3));
	g.setAttribute('aPivot', new BufferAttribute(pivot, 3));
	g.setAttribute('aU', new BufferAttribute(uA, 3));
	g.setAttribute('aV', new BufferAttribute(vA, 3));
	g.setAttribute('aMeta', new BufferAttribute(meta, 4));
	g.setIndex(index);
	const m = effectMaterial({
		uniforms: { uTime: AMBIENT.uTime },
		vertexShader: needleVertex,
		fragmentShader: needleFragment
	});
	m.transparent = false;
	m.side = DoubleSide;
	const mesh = new Mesh(g, m);
	mesh.frustumCulled = false;
	return {
		object: mesh,
		kind: 'custom',
		label: 'Gauge needles',
		dispose: () => {
			g.dispose();
			m.dispose();
		}
	};
};

// ---------------------------------------------------------------------------------------------
// The automaton
// ---------------------------------------------------------------------------------------------

/**
 * A small brass automaton (faces +z, stands on its origin, about 0.17 tall): a wheeled iron skirt, a
 * riveted brass barrel with a copper band and two little arms, and a domed head (child `head`) with
 * a big round eye that blinks and an antenna. The head turns to look about on its own: the eye's
 * `onBeforeRender` reads the shared ambient clock.
 */
const automaton = (): Object3D => {
	const brassM = new MeshStandardMaterial({ color: '#d4a74e', metalness: 1, roughness: 0.32 });
	const copperM = new MeshStandardMaterial({ color: '#c8734a', metalness: 1, roughness: 0.3 });
	const ironM = new MeshStandardMaterial({ color: '#2c2a2a', metalness: 0.6, roughness: 0.45 });
	const eyeM = new MeshStandardMaterial({
		color: '#2a0a04',
		emissive: '#ff7a2a',
		emissiveIntensity: 2,
		roughness: 0.2
	});
	const lathe = (pts: [number, number][], m: MeshStandardMaterial, y = 0): Mesh => {
		const o = new Mesh(
			new LatheGeometry(
				pts.map(([x, yy]) => new Vector2(x, yy)),
				18
			),
			m
		);
		o.position.y = y;
		return o;
	};
	const g = new Group();
	g.add(
		lathe(
			[
				[0, 0],
				[0.042, 0],
				[0.046, 0.012],
				[0.038, 0.032],
				[0, 0.032]
			],
			ironM
		),
		lathe(
			[
				[0, 0],
				[0.036, 0],
				[0.042, 0.03],
				[0.038, 0.06],
				[0.026, 0.072],
				[0, 0.074]
			],
			brassM,
			0.03
		)
	);
	const band = new Mesh(new TorusGeometry(0.042, 0.005, 6, 20), copperM);
	band.rotation.x = pi / 2;
	band.position.y = 0.06;
	g.add(band);
	for (const s of [-1, 1]) {
		const arm = new Mesh(new CylinderGeometry(0.004, 0.004, 0.045, 6), brassM);
		arm.position.set(s * 0.048, 0.07, 0.008);
		arm.rotation.z = s * 0.35;
		const claw = new Mesh(new SphereGeometry(0.008, 8, 6), copperM);
		claw.position.set(s * 0.056, 0.048, 0.012);
		g.add(arm, claw);
	}
	const head = new Group();
	head.name = 'head';
	head.position.y = 0.104;
	const dome = new Mesh(new SphereGeometry(0.03, 16, 10, 0, TAU, 0, pi / 2), brassM);
	const rim = new Mesh(new TorusGeometry(0.03, 0.004, 6, 20), copperM);
	rim.rotation.x = pi / 2;
	const eye = new Mesh(new SphereGeometry(0.011, 12, 8), eyeM);
	eye.position.set(0, 0.014, 0.024);
	const bezel = new Mesh(new TorusGeometry(0.012, 0.0025, 6, 16), brassM);
	bezel.position.set(0, 0.014, 0.027);
	const stalk = new Mesh(new CylinderGeometry(0.0015, 0.0015, 0.04, 5), ironM);
	stalk.position.set(0.012, 0.045, -0.006);
	const tip = new Mesh(new SphereGeometry(0.005, 8, 6), copperM);
	tip.position.set(0.012, 0.066, -0.006);
	head.add(dome, rim, eye, bezel, stalk, tip);
	g.add(head);
	// look about and blink, from the shared clock (a frame late is invisible)
	const seed = 0.37;
	eye.onBeforeRender = () => {
		const t = AMBIENT.uTime.value;
		const glance = Math.floor(t / 1.7);
		const h = Math.sin((glance + 1) * 12.9898 + seed) * 43758.5453;
		const target = (h - Math.floor(h) - 0.5) * 1.8;
		head.rotation.y += (target - head.rotation.y) * 0.12;
		const blink = (t + seed * 5) % 3.7 < 0.14;
		eyeM.emissiveIntensity = blink ? 0.1 : 2 + Math.sin(t * 3) * 0.3;
	};
	return g;
};

registerModel('space-automaton', automaton);

/** The automaton's patrol: a smoothed circle of radius `r` round its anchor, `n` points. */
export const patrol = (r: number, n = 8): V3[] =>
	Array.from({ length: n }, (_, i): V3 => [
		Math.cos((i / n) * TAU) * r,
		0,
		Math.sin((i / n) * TAU) * r
	]);

/** The station's ambient spec: its props place the anchors; these hooks add what hangs on no single prop. */
export const spaceAmbient: AmbientSpec = {
	hooks: [traffic, post, needles],
	// no mouse on a sealed station (the automaton does the rounds); dust still drifts in the lamplight
	core: { mouse: false, dust: true }
};
