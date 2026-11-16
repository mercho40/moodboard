// Escena three.js de la portada: la Apple II que entra volando con los proyectos en la
// pantalla, y la caja de CD de Yeezus (el easter egg) que cruza el espacio.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number) => {
	const t = clamp01((x - a) / (b - a));
	return t * t * (3 - 2 * t);
};
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export interface StageOptions {
	canvas: HTMLCanvasElement;
	projects: readonly string[];
}

export function createStage({ canvas, projects }: StageOptions) {
	const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
	renderer.setClearColor(0x000000, 0);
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

	const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 100);
	camera.position.set(0, 0, 5);

	// ---- Apple II screen (canvas texture) ----
	const screenCanvas = document.createElement('canvas');
	screenCanvas.width = 512;
	screenCanvas.height = 384;
	const sctx = screenCanvas.getContext('2d')!;
	const screenTex = new THREE.CanvasTexture(screenCanvas);
	screenTex.colorSpace = THREE.SRGBColorSpace;
	let egg = 0; // seconds left showing the easter egg
	const drawScreen = (time: number) => {
		const g = sctx;
		g.fillStyle = '#04120a';
		g.fillRect(0, 0, 512, 384);
		g.fillStyle = '#6BE38A';
		g.shadowColor = '#6BE38A';
		g.shadowBlur = 8;
		g.font = '22px "Geist Mono Variable", ui-monospace, monospace';
		const cursor = Math.floor(time * 2) % 2 === 0 ? '█' : ' ';
		if (egg > 0) {
			g.font = 'bold 40px "Geist Mono Variable", ui-monospace, monospace';
			g.fillText('GRADUATION', 70, 170);
			g.font = '24px "Geist Mono Variable", ui-monospace, monospace';
			g.fillText('DIC 2026 ' + cursor, 70, 215);
		} else {
			g.fillText('SIMON@MERSICH:~$ ls', 34, 54);
			projects.forEach((p, i) => g.fillText('> ' + p, 34, 100 + i * 36));
			g.fillText('$ ' + cursor, 34, 100 + projects.length * 36 + 10);
		}
		g.shadowBlur = 0;
		g.fillStyle = 'rgba(0,0,0,0.22)';
		for (let y = 0; y < 384; y += 4) g.fillRect(0, y, 512, 2);
		screenTex.needsUpdate = true;
	};
	drawScreen(0);

	// ---- Apple II ----
	const computer = new THREE.Group();
	scene.add(computer);
	const loader = new GLTFLoader();
	loader.setMeshoptDecoder(MeshoptDecoder);
	const loaded = loader.loadAsync('/3d/apple-ii.glb').then((gltf) => {
		const model = gltf.scene;
		const box = new THREE.Box3().setFromObject(model);
		const size = box.getSize(new THREE.Vector3());
		const center = box.getCenter(new THREE.Vector3());
		model.position.sub(center);
		const wrap = new THREE.Group();
		wrap.add(model);
		wrap.scale.setScalar(1.7 / Math.max(size.x, size.y, size.z));
		computer.add(wrap);
		model.traverse((o) => {
			const mesh = o as THREE.Mesh;
			if (!mesh.isMesh) return;
			const mat = mesh.material as THREE.MeshStandardMaterial;
			if (mat?.name === 'monitor_screen_mat') {
				mesh.material = new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false });
			}
		});
	});

	// ---- Yeezus CD case (procedural) ----
	const cd = new THREE.Group();
	scene.add(cd);
	{
		const clear = (op: number, rough: number) =>
			new THREE.MeshPhysicalMaterial({ color: 0xf4f8fb, transparent: true, opacity: op, roughness: rough, clearcoat: 1, clearcoatRoughness: 0.03, side: THREE.DoubleSide, depthWrite: false });
		const edge = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 });
		const box = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, edges = true) => {
			const g = new THREE.BoxGeometry(w, h, d);
			const m = new THREE.Mesh(g, mat);
			m.position.set(x, y, z);
			cd.add(m);
			if (edges) {
				const e = new THREE.LineSegments(new THREE.EdgesGeometry(g), edge);
				e.position.copy(m.position);
				cd.add(e);
			}
		};
		box(1.42, 1.25, 0.032, clear(0.07, 0.03), 0, 0, 0.034);
		box(1.38, 1.23, 0.05, clear(0.1, 0.1), 0.01, 0, -0.012);
		box(0.07, 1.25, 0.1, clear(0.18, 0.08), -0.675, 0, 0.01);
		const c = document.createElement('canvas');
		c.width = c.height = 512;
		const x = c.getContext('2d')!;
		x.fillStyle = '#c9ccd2';
		x.fillRect(0, 0, 512, 512);
		const cg = x.createConicGradient(0.6, 256, 256);
		[
			[0, 'rgba(255,255,255,0.15)'], [0.08, 'rgba(255,90,140,0.85)'], [0.14, 'rgba(255,225,90,0.85)'], [0.2, 'rgba(90,255,190,0.8)'],
			[0.26, 'rgba(90,150,255,0.85)'], [0.34, 'rgba(255,255,255,0.12)'], [0.5, 'rgba(255,255,255,0.1)'], [0.58, 'rgba(255,90,140,0.8)'],
			[0.64, 'rgba(255,225,90,0.8)'], [0.7, 'rgba(90,255,190,0.75)'], [0.76, 'rgba(90,150,255,0.8)'], [0.84, 'rgba(255,255,255,0.12)'], [1, 'rgba(255,255,255,0.15)']
		].forEach(([p, col]) => cg.addColorStop(p as number, col as string));
		x.fillStyle = cg;
		x.fillRect(0, 0, 512, 512);
		const tex = new THREE.CanvasTexture(c);
		tex.colorSpace = THREE.SRGBColorSpace;
		const dg = new THREE.RingGeometry(0.2, 0.58, 96);
		const uv = dg.attributes.uv, pos = dg.attributes.position;
		for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / 1.16 + 0.5, pos.getY(i) / 1.16 + 0.5);
		const disc = new THREE.Mesh(dg, new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.18, metalness: 0.85, iridescence: 0.8, side: THREE.DoubleSide }));
		disc.position.set(0.03, 0, 0.006);
		cd.add(disc);
		const hub = new THREE.Mesh(new THREE.RingGeometry(0.075, 0.2, 64), clear(0.35, 0.15));
		hub.position.set(0.03, 0, 0.009);
		cd.add(hub);
		const tape = new THREE.MeshStandardMaterial({ color: 0x7a0006, roughness: 0.9 });
		box(0.402, 0.37, 0.004, tape, 0.511, 0.06, 0.0525, false);
		box(0.402, 0.37, 0.004, tape, 0.511, 0.06, -0.0385, false);
		box(0.004, 0.37, 0.095, tape, 0.713, 0.06, 0.007, false);
		cd.scale.setScalar(0.42);
	}

	// ---- state ----
	let progress = 0;
	let eggStart = -10;
	let visible = true;
	let raf = 0;
	let lastT = 0;
	const t0 = performance.now();
	const now = () => (performance.now() - t0) / 1000;

	const resize = () => {
		const w = canvas.clientWidth, h = canvas.clientHeight;
		const dpr = Math.min(window.devicePixelRatio || 1, 2);
		if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
			renderer.setPixelRatio(dpr);
			renderer.setSize(w, h, false);
			camera.aspect = w / Math.max(1, h);
			camera.updateProjectionMatrix();
		}
	};

	const loop = () => {
		raf = 0;
		if (!visible) return;
		resize();
		const t = now();
		const mobile = camera.aspect < 0.9;

		// The computer flies in between 55% and 85% of the intro scroll.
		const fly = easeOut(smooth(0.5, 0.86, progress));
		const tx = mobile ? 0 : 0.62, ty = mobile ? 0.42 : -0.02;
		computer.position.set(lerp(3.4, tx, fly), lerp(1.4, ty, fly) + Math.sin(t * 1.1) * 0.03 * fly, lerp(-1.5, 0, fly));
		computer.rotation.set(lerp(0.9, 0.12, fly) + Math.sin(t * 0.7) * 0.02, lerp(-2.2, -0.5, fly) + Math.sin(t * 0.5) * 0.04, lerp(0.9, -0.08, fly));
		const s = mobile ? Math.max(0.42, camera.aspect * 0.95) : 1;
		computer.scale.setScalar(s);
		computer.visible = progress > 0.45;

		// CD: drifts across behind the computer during scene 3; on the easter egg it zips past.
		const e = clamp01((t - eggStart) / 2.4);
		const eggActive = t - eggStart < 2.4;
		if (eggActive) {
			cd.position.set(lerp(-3.5, 3.5, e), lerp(-0.6, 0.9, e), 1.2);
			cd.rotation.set(t * 3, t * 4, t * 1.5);
			cd.visible = true;
		} else {
			const d = smooth(0.6, 1, progress);
			cd.position.set(lerp(-2.6, 1.8, d), lerp(1.3, -1.1, d), -1.6);
			cd.rotation.set(t * 0.6, t * 0.9, 0.3 + t * 0.2);
			cd.visible = progress > 0.58 && progress < 1.05;
		}
		if (egg > 0) egg = Math.max(0, egg - (t - lastT));
		lastT = t;
		drawScreen(t);
		renderer.render(scene, camera);
		raf = requestAnimationFrame(loop);
	};
	raf = requestAnimationFrame(loop);

	return {
		loaded,
		setProgress(p: number) {
			progress = p;
		},
		setVisible(v: boolean) {
			visible = v;
			if (v && !raf) raf = requestAnimationFrame(loop);
		},
		easterEgg() {
			eggStart = now();
			egg = 6;
		},
		dispose() {
			visible = false;
			if (raf) cancelAnimationFrame(raf);
			renderer.dispose();
			pmrem.dispose();
		}
	};
}
