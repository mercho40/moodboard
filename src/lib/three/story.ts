// Escena de las secciones: un solo canvas fijo; cada sección tiene su objeto 3D, que entra
// desde arriba cuando la sección llega al centro de la pantalla y se va por abajo.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { Obj } from './objects.ts';

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number) => {
	const t = clamp01((x - a) / (b - a));
	return t * t * (3 - 2 * t);
};

export interface StoryOptions {
	canvas: HTMLCanvasElement;
	objects: Obj[];
}

export function createStory({ canvas, objects }: StoryOptions) {
	const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
	renderer.setClearColor(0x000000, 1);
	renderer.toneMapping = THREE.ACESFilmicToneMapping;
	renderer.outputColorSpace = THREE.SRGBColorSpace;

	const scene = new THREE.Scene();
	const pmrem = new THREE.PMREMGenerator(renderer);
	scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
	scene.environmentIntensity = 0.6;
	const key = new THREE.DirectionalLight(0xfff4e6, 2.6);
	key.position.set(3, 4, 5);
	const rim = new THREE.DirectionalLight(0x7ab6e3, 3.2);
	rim.position.set(-5, 2, -4);
	const fill = new THREE.DirectionalLight(0xc4532f, 0.6);
	fill.position.set(-2, -3, 3);
	scene.add(key, rim, fill);

	const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 100);
	camera.position.set(0, 0, 6);
	const halfH = Math.tan(THREE.MathUtils.degToRad(15)) * 6;

	// Estrellas como las del cielo de la Tierra (vgpu): densas, redondas, de tamaños distintos.
	// Están fijas respecto a la cámara, así el fondo es el mismo en todas las secciones.
	const N = 6000;
	const sp = new Float32Array(N * 3), ss = new Float32Array(N), sa = new Float32Array(N);
	const Z = -10, H = Math.tan(THREE.MathUtils.degToRad(15)) * 16;
	for (let i = 0; i < N; i++) {
		sp[i * 3] = (Math.random() - 0.5) * H * 2 * 2.6;
		sp[i * 3 + 1] = (Math.random() - 0.5) * H * 2;
		sp[i * 3 + 2] = Z;
		const r = Math.random();
		ss[i] = r < 0.7 ? 2.2 + Math.random() * 2 : r < 0.95 ? 4.2 + Math.random() * 2.4 : 6.6 + Math.random() * 3;
		sa[i] = 0.6 + Math.random() * 0.4;
	}
	const sg = new THREE.BufferGeometry();
	sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
	sg.setAttribute('size', new THREE.BufferAttribute(ss, 1));
	sg.setAttribute('alpha', new THREE.BufferAttribute(sa, 1));
	const starMat = new THREE.ShaderMaterial({
		transparent: true,
		depthWrite: false,
		uniforms: { dpr: { value: 1 } },
		vertexShader: `attribute float size; attribute float alpha; uniform float dpr; varying float vA;
			void main(){ vA = alpha; gl_PointSize = size * dpr; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
		fragmentShader: `varying float vA;
			void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5, .15, d) * vA; gl_FragColor = vec4(vec3(1.), a); }`
	});
	const stars = new THREE.Points(sg, starMat);
	stars.renderOrder = -1;
	scene.add(stars);

	const holders = objects.map((o) => {
		const h = new THREE.Group();
		h.add(o.group);
		h.visible = false;
		scene.add(h);
		return h;
	});

	let offsets = objects.map(() => 9);
	let scroll = 0;
	let visible = true;
	let raf = 0;
	const t0 = performance.now();

	const resize = () => {
		const w = canvas.clientWidth, h = canvas.clientHeight;
		const dpr = Math.min(window.devicePixelRatio || 1, 2);
		if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
			renderer.setPixelRatio(dpr);
			renderer.setSize(w, h, false);
			camera.aspect = w / Math.max(1, h);
			camera.updateProjectionMatrix();
			starMat.uniforms.dpr.value = dpr;
		}
	};

	const loop = () => {
		raf = 0;
		if (!visible) return;
		resize();
		const t = (performance.now() - t0) / 1000;
		const wide = camera.aspect > 1.05;
		// Escritorio: el objeto va en la mitad derecha. Celular: arriba, el texto abajo.
		const cx = wide ? halfH * camera.aspect * 0.48 : 0;
		const cy = wide ? 0 : halfH * 0.42;
		const size = wide ? Math.min(1.25, camera.aspect * 0.62) : Math.min(0.78, camera.aspect * 1.1);

		holders.forEach((h, i) => {
			const d = offsets[i];
			const vis = 1 - smooth(0.45, 1, Math.abs(d));
			h.visible = Math.abs(d) < 1.05;
			if (!h.visible) return;
			objects[i].tick(t);
			h.position.set(cx - d * 0.35, cy + d * halfH * 1.7, -Math.abs(d) * 1.5);
			h.rotation.set(-d * 0.5, d * 1.4 + Math.sin(t * 0.35 + i) * 0.25, 0);
			h.scale.setScalar(size * (0.55 + 0.45 * vis));
		});

		renderer.render(scene, camera);
		raf = requestAnimationFrame(loop);
	};
	raf = requestAnimationFrame(loop);

	return {
		ready: Promise.allSettled(objects.map((o) => o.ready)),
		/** d de cada sección: 0 = centrada, +1 = una pantalla más abajo, −1 = una más arriba. */
		setOffsets(d: number[], scrollY: number) {
			offsets = d;
			scroll = scrollY;
		},
		setVisible(v: boolean) {
			visible = v;
			if (v && !raf) raf = requestAnimationFrame(loop);
		},
		dispose() {
			visible = false;
			if (raf) cancelAnimationFrame(raf);
			renderer.dispose();
			pmrem.dispose();
		}
	};
}
