// Los objetos 3D de cada sección. Cada función devuelve un grupo de ~1,7 unidades de alto,
// centrado, y una función `tick(t)` para animarlo.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

export interface Obj {
	group: THREE.Group;
	tick: (t: number) => void;
	ready: Promise<unknown>;
}

const MONO = '"Geist Mono Variable", ui-monospace, monospace';
const SANS = '"Geist Variable", ui-sans-serif, system-ui, sans-serif';

const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);

/** Centra `obj` y lo escala para que su lado más largo mida `size`. */
export function fit(obj: THREE.Object3D, size: number) {
	const box = new THREE.Box3().setFromObject(obj);
	const s = box.getSize(new THREE.Vector3());
	obj.position.sub(box.getCenter(new THREE.Vector3()));
	const wrap = new THREE.Group();
	wrap.add(obj);
	wrap.scale.setScalar(size / Math.max(s.x, s.y, s.z));
	return wrap;
}

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
	const c = document.createElement('canvas');
	c.width = w;
	c.height = h;
	const g = c.getContext('2d')!;
	const tex = new THREE.CanvasTexture(c);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.anisotropy = 4;
	const redraw = () => {
		draw(g);
		tex.needsUpdate = true;
	};
	redraw();
	document.fonts?.ready.then(redraw);
	return { tex, redraw, g };
}

// ─── C3PO · Unitree G1 ────────────────────────────────────────────────────────
export function g1(): Obj {
	const group = new THREE.Group();
	const joints: { node: THREE.Object3D; base: THREE.Quaternion; axis: THREE.Vector3 }[] = [];
	const get = (name: string) => joints.find((j) => j.node.name === name);
	const q = new THREE.Quaternion();
	const set = (name: string, a: number) => {
		const j = get(name);
		if (j) j.node.quaternion.copy(j.base).multiply(q.setFromAxisAngle(j.axis, a));
	};
	const ready = loader.loadAsync('/3d/unitree-g1.glb').then((gltf) => {
		const model = gltf.scene;
		model.traverse((o) => {
			const m = o as THREE.Mesh;
			if (m.isMesh) m.geometry = toCreasedNormals(m.geometry, 0.6);
			const axis = o.userData?.axis as number[] | undefined;
			if (axis) joints.push({ node: o, base: o.quaternion.clone(), axis: new THREE.Vector3(...axis).normalize() });
		});
		// Brazos relajados, un poco abiertos.
		set('left_shoulder_roll_joint', 0.18);
		set('right_shoulder_roll_joint', -0.18);
		set('left_elbow_joint', 0.5);
		const w = fit(model, 1.75);
		w.rotation.y = -Math.PI / 2; // el URDF mira hacia +X
		const turn = new THREE.Group();
		turn.add(w);
		group.add(turn);
	});
	return {
		group,
		ready,
		tick(t) {
			// Saluda cada tanto.
			const k = Math.max(0, Math.sin(t * 0.55));
			const wave = Math.sin(t * 7) * 0.35 * k;
			// Brazo al costado, antebrazo para arriba (el G1 tiene el codo a 90° en cero).
			set('right_shoulder_roll_joint', -0.18 - 1.32 * k);
			set('right_shoulder_yaw_joint', -1.5 * k);
			set('right_elbow_joint', 0.5 + (-0.5 + wave) * k);
			set('waist_yaw_joint', Math.sin(t * 0.4) * 0.12);
			set('head_joint', Math.sin(t * 0.4) * 0.2);
		}
	};
}

// ─── IceWalk · Marte con la ruta de la caminata ──────────────────────────────
export function mars(): Obj {
	const group = new THREE.Group();
	const R = 0.82;
	const tex = new THREE.TextureLoader().load('/img/mars-2k.webp');
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.anisotropy = 8;
	const planet = new THREE.Mesh(
		new THREE.SphereGeometry(R, 96, 64),
		new THREE.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: 2.5, roughness: 1, metalness: 0 })
	);
	const spin = new THREE.Group();
	spin.add(planet);
	spin.rotation.z = 0.44; // inclinación de Marte, 25°
	group.add(spin);

	// Atmósfera: un borde anaranjado tenue.
	const halo = new THREE.Mesh(
		new THREE.SphereGeometry(R * 1.12, 64, 48),
		new THREE.ShaderMaterial({
			transparent: true,
			depthWrite: false,
			blending: THREE.AdditiveBlending,
			side: THREE.BackSide,
			vertexShader: `varying vec3 vN; varying vec3 vV;
				void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
			fragmentShader: `varying vec3 vN; varying vec3 vV;
				void main(){ float f = pow(clamp(-dot(vN, vV) / 0.45, 0., 1.), 2.) * 0.7; gl_FragColor = vec4(vec3(0.95,0.5,0.32)*f, f); }`
		})
	);
	group.add(halo);

	// La ruta: puntos sobre la superficie, que se van "caminando".
	const route: THREE.Vector3[] = [];
	const ll = (lat: number, lon: number) =>
		new THREE.Vector3().setFromSphericalCoords(R * 1.004, Math.PI / 2 - lat, lon);
	const N = 60;
	for (let i = 0; i < N; i++) {
		const s = i / (N - 1);
		route.push(ll(0.15 + 0.35 * s + Math.sin(s * 9) * 0.05, -0.9 + 1.1 * s + Math.sin(s * 5) * 0.08));
	}
	const dotMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, toneMapped: false });
	const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.011, 8, 6), dotMat, N);
	route.forEach((p, i) => dots.setMatrixAt(i, new THREE.Matrix4().makeTranslation(p)));
	dots.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3).fill(1), 3);
	planet.add(dots);
	const pin = (color: number) => {
		const m = new THREE.Mesh(new THREE.SphereGeometry(0.022, 16, 12), new THREE.MeshBasicMaterial({ color, toneMapped: false }));
		planet.add(m);
		return m;
	};
	const walker = pin(0x7ab6e3);
	const goal = pin(0xffffff);
	goal.position.copy(route[N - 1]).multiplyScalar(1.01);

	// Fobos, chiquito y deforme.
	const pg = new THREE.IcosahedronGeometry(0.07, 3);
	const pp = pg.attributes.position;
	for (let i = 0; i < pp.count; i++) {
		const v = new THREE.Vector3().fromBufferAttribute(pp, i);
		v.multiplyScalar(1 + 0.18 * Math.sin(v.x * 40) * Math.cos(v.y * 33) + 0.1 * Math.sin(v.z * 51));
		v.y *= 0.8;
		pp.setXYZ(i, v.x, v.y, v.z);
	}
	pg.computeVertexNormals();
	const phobos = new THREE.Mesh(pg, new THREE.MeshStandardMaterial({ color: 0x8a7a6e, roughness: 1 }));
	group.add(phobos);

	const c = new THREE.Color();
	return {
		group,
		ready: Promise.resolve(),
		tick(t) {
			planet.rotation.y = 0.25 + Math.sin(t * 0.12) * 0.35;
			const k = (t * 0.12) % 1;
			const idx = Math.floor(k * (N - 1));
			walker.position.copy(route[idx]).multiplyScalar(1.01);
			for (let i = 0; i < N; i++) dots.setColorAt(i, c.set(i <= idx ? 0x7ab6e3 : 0xffffff));
			dots.instanceColor!.needsUpdate = true;
			const a = t * 0.35;
			phobos.position.set(Math.cos(a) * 1.25, Math.sin(a) * 0.22, Math.sin(a) * 1.25);
			phobos.rotation.set(t * 0.3, t * 0.5, 0);
		}
	};
}

// ─── RestoMan · impresora de comandas ────────────────────────────────────────
export function printer(): Obj {
	const group = new THREE.Group();
	const body = new THREE.MeshStandardMaterial({ color: 0x2a2c2f, roughness: 0.55, metalness: 0.1 });
	const lid = new THREE.MeshStandardMaterial({ color: 0x3a3d41, roughness: 0.4, metalness: 0.15 });
	const base = new THREE.Mesh(new RoundedBoxGeometry(1.1, 0.5, 0.95, 4, 0.08), body);
	base.position.y = -0.35;
	const top = new THREE.Mesh(new RoundedBoxGeometry(1.06, 0.14, 0.62, 4, 0.06), lid);
	top.position.set(0, -0.06, -0.15);
	top.rotation.x = -0.12;
	const slot = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.03, 0.06), new THREE.MeshBasicMaterial({ color: 0x050505 }));
	slot.position.set(0, -0.09, 0.17);
	const led = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 8), new THREE.MeshBasicMaterial({ color: 0x5be38a, toneMapped: false }));
	led.position.set(0.4, -0.3, 0.48);
	group.add(base, top, slot, led);

	// El ticket: tira de papel que sale de la ranura y se curva hacia adelante.
	const W = 0.74, L = 1.15;
	const ticket = canvasTex(256, 1024, (g) => {
		g.fillStyle = '#fbfaf6';
		g.fillRect(0, 0, 256, 1024);
		g.fillStyle = '#1b1b1b';
		g.textAlign = 'center';
		g.font = `bold 26px ${MONO}`;
		g.fillText('RESTOMAN', 128, 60);
		g.font = `15px ${MONO}`;
		g.fillText('— COCINA —', 128, 90);
		g.fillText('MESA 4 · 21:42', 128, 118);
		g.textAlign = 'left';
		const line = (y: number) => {
			g.fillText('- - - - - - - - - - - - - -', 18, y);
		};
		line(150);
		g.font = `bold 18px ${MONO}`;
		[['2x', 'MILANESA NAPO'], ['1x', 'ÑOQUIS'], ['1x', 'PROVOLETA'], ['3x', 'AGUA S/GAS'], ['1x', 'FLAN C/DDL']].forEach(([n, d], i) => {
			g.fillText(n, 22, 190 + i * 36);
			g.fillText(d, 62, 190 + i * 36);
		});
		g.font = `15px ${MONO}`;
		line(370);
		g.fillText('NOTA: sin sal la provoleta', 22, 404);
		line(436);
		g.textAlign = 'center';
		g.font = `bold 18px ${MONO}`;
		g.fillText('PEDIDO POR QR', 128, 476);
		g.font = `15px ${MONO}`;
		g.fillText('stock descontado ✓', 128, 504);
		// Un QR de mentira.
		let seed = 7;
		const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
		const qx = 68, qy = 540, cell = 6;
		for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++) if (rnd() > 0.5) g.fillRect(qx + x * cell, qy + y * cell, cell, cell);
		[[0, 0], [13, 0], [0, 13]].forEach(([x, y]) => {
			g.fillStyle = '#fbfaf6';
			g.fillRect(qx + x * cell - 2, qy + y * cell - 2, cell * 7 + 4, cell * 7 + 4);
			g.fillStyle = '#1b1b1b';
			g.fillRect(qx + x * cell, qy + y * cell, cell * 7, cell * 7);
			g.fillStyle = '#fbfaf6';
			g.fillRect(qx + x * cell + cell, qy + y * cell + cell, cell * 5, cell * 5);
			g.fillStyle = '#1b1b1b';
			g.fillRect(qx + x * cell + cell * 2, qy + y * cell + cell * 2, cell * 3, cell * 3);
		});
		g.font = `15px ${MONO}`;
		g.fillText('¡GRACIAS!', 128, 700);
	});
	ticket.tex.wrapT = THREE.ClampToEdgeWrapping;
	const SEG = 60;
	const geo = new THREE.PlaneGeometry(W, L, 1, SEG);
	const curve = new THREE.CatmullRomCurve3([
		new THREE.Vector3(0, 0, 0),
		new THREE.Vector3(0, 0.2, 0.03),
		new THREE.Vector3(0, 0.34, 0.16),
		new THREE.Vector3(0, 0.32, 0.38),
		new THREE.Vector3(0, 0.12, 0.56),
		new THREE.Vector3(0, -0.22, 0.64),
		new THREE.Vector3(0, -0.52, 0.66)
	]);
	const pos = geo.attributes.position, uv = geo.attributes.uv;
	for (let i = 0; i < pos.count; i++) {
		const s = 0.5 - pos.getY(i) / L; // 0 en la ranura, 1 en la punta
		const p = curve.getPointAt(s);
		pos.setXYZ(i, pos.getX(i), p.y, p.z);
		uv.setY(i, s);
	}
	geo.computeVertexNormals();
	const paperMat = new THREE.MeshStandardMaterial({ map: ticket.tex, roughness: 0.85, side: THREE.DoubleSide });
	ticket.tex.repeat.y = -1;
	const paper = new THREE.Mesh(geo, paperMat);
	paper.position.set(0, -0.09, 0.17);
	group.add(paper);
	group.rotation.x = 0.32; // un poco desde arriba, para ver la ranura
	const rows = SEG;

	return {
		group,
		ready: Promise.resolve(),
		tick(t) {
			// Imprime en ~4 s, se queda, y vuelve a empezar.
			const k = Math.min(1, ((t * 0.18) % 1.6) / 1);
			const len = Math.max(0.02, k);
			geo.setDrawRange(0, Math.ceil(len * rows) * 6);
			ticket.tex.offset.y = len; // la punta muestra el principio del ticket
			led.visible = k < 1 ? Math.floor(t * 6) % 2 === 0 : true;
		}
	};
}

// ─── Lendy · teléfono con el chat de WhatsApp ────────────────────────────────
export function phone(): Obj {
	const group = new THREE.Group();
	const shell = new THREE.Mesh(
		new RoundedBoxGeometry(0.82, 1.68, 0.09, 6, 0.11),
		new THREE.MeshPhysicalMaterial({ color: 0x1a1b1e, roughness: 0.3, metalness: 0.6, clearcoat: 1 })
	);
	group.add(shell);
	const msgs: { me: boolean; text: string[]; voice?: boolean }[] = [
		{ me: true, text: ['Hola! Necesito un', 'préstamo para mi kiosco'] },
		{ me: false, text: ['¡Hola! Soy Lendy.', 'Mandame un audio para', 'verificar que sos vos.'] },
		{ me: true, text: [''], voice: true },
		{ me: false, text: ['Voz verificada ✓', 'Ahora hablo con tus', 'referencias.'] },
		{ me: false, text: ['Aprobado: $350.000', 'en 6 cuotas.'] },
		{ me: true, text: ['Genial, gracias!'] },
		{ me: false, text: ['Ya te lo depositamos.'] }
	];
	let shown = 0;
	const screen = canvasTex(380, 780, (g) => {
		g.fillStyle = '#0b141a';
		g.fillRect(0, 0, 380, 780);
		g.fillStyle = '#202c33';
		g.fillRect(0, 0, 380, 96);
		g.fillStyle = '#00a884';
		g.beginPath();
		g.arc(48, 62, 20, 0, Math.PI * 2);
		g.fill();
		g.fillStyle = '#0b141a';
		g.font = `bold 20px ${SANS}`;
		g.textAlign = 'center';
		g.fillText('L', 48, 69);
		g.textAlign = 'left';
		g.fillStyle = '#e9edef';
		g.font = `600 21px ${SANS}`;
		g.fillText('Lendy', 82, 58);
		g.fillStyle = '#8696a0';
		g.font = `15px ${SANS}`;
		g.fillText('en línea', 82, 80);
		g.font = `22px ${SANS}`;
		// Burbujas desde abajo hacia arriba.
		let y = 760;
		const list = msgs.slice(0, shown);
		for (let i = list.length - 1; i >= 0 && y > 110; i--) {
			const m = list[i];
			const lines = m.voice ? [''] : m.text;
			const w = m.voice ? 250 : Math.max(...lines.map((l) => g.measureText(l).width)) + 28;
			const h = lines.length * 29 + 20;
			y -= h;
			const x = m.me ? 380 - 14 - w : 14;
			g.fillStyle = m.me ? '#005c4b' : '#202c33';
			g.beginPath();
			g.roundRect(x, y, w, h, 12);
			g.fill();
			g.fillStyle = '#e9edef';
			if (m.voice) {
				g.beginPath();
				g.moveTo(x + 18, y + 14);
				g.lineTo(x + 34, y + 24);
				g.lineTo(x + 18, y + 34);
				g.fill();
				for (let b = 0; b < 26; b++) {
					const bh = 4 + Math.abs(Math.sin(b * 1.7) * 14);
					g.fillRect(x + 44 + b * 7, y + 24 - bh / 2, 3, bh);
				}
			} else lines.forEach((l, j) => g.fillText(l, x + 14, y + 32 + j * 29));
			y -= 12;
		}
		g.fillStyle = '#202c33';
		g.beginPath();
		g.roundRect(14, 768 - 2, 352, 1, 1);
		g.fill();
	});
	const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 1.52), new THREE.MeshBasicMaterial({ map: screen.tex, toneMapped: false }));
	glass.position.z = 0.0455;
	group.add(glass);
	const notch = new THREE.Mesh(new THREE.CircleGeometry(0.018, 16), new THREE.MeshBasicMaterial({ color: 0x000000 }));
	notch.position.set(0, 0.72, 0.046);
	group.add(notch);

	// Monedas orbitando.
	const coinMat = new THREE.MeshStandardMaterial({ color: 0xd8a93b, metalness: 1, roughness: 0.28 });
	const coinGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.022, 40);
	const coins = Array.from({ length: 6 }, (_, i) => {
		const m = new THREE.Mesh(coinGeo, coinMat);
		group.add(m);
		return { m, a: (i / 6) * Math.PI * 2, y: (i % 3) * 0.45 - 0.45 };
	});

	return {
		group,
		ready: Promise.resolve(),
		tick(t) {
			const n = Math.min(msgs.length, 1 + Math.floor((t * 0.6) % (msgs.length + 2)));
			if (n !== shown) {
				shown = n;
				screen.redraw();
			}
			coins.forEach((c) => {
				const a = c.a + t * 0.5;
				c.m.position.set(Math.cos(a) * 0.78, c.y + Math.sin(t + c.a) * 0.06, Math.sin(a) * 0.55);
				c.m.rotation.set(t * 1.3 + c.a, 0, Math.PI / 2.4);
			});
		}
	};
}

// ─── Además · medalla de la OIA ──────────────────────────────────────────────
export function medal(): Obj {
	const group = new THREE.Group();
	const face = canvasTex(512, 512, (g) => {
		const r = g.createRadialGradient(220, 200, 20, 256, 256, 256);
		r.addColorStop(0, '#fff1b8');
		r.addColorStop(0.6, '#d6a83e');
		r.addColorStop(1, '#9b7220');
		g.fillStyle = r;
		g.fillRect(0, 0, 512, 512);
		g.strokeStyle = 'rgba(80,50,0,0.6)';
		g.lineWidth = 6;
		g.beginPath();
		g.arc(256, 256, 236, 0, Math.PI * 2);
		g.stroke();
		g.beginPath();
		g.arc(256, 256, 176, 0, Math.PI * 2);
		g.stroke();
		g.fillStyle = 'rgba(70,45,0,0.85)';
		g.textAlign = 'center';
		g.font = `600 30px ${MONO}`;
		const ring = 'OLIMPÍADA INFORMÁTICA ARGENTINA · ';
		const chars = [...ring];
		chars.forEach((ch, i) => {
			const a = (i / chars.length) * Math.PI * 2 - Math.PI / 2;
			g.save();
			g.translate(256 + Math.cos(a) * 206, 256 + Math.sin(a) * 206);
			g.rotate(a + Math.PI / 2);
			g.fillText(ch, 0, 10);
			g.restore();
		});
		g.font = `bold 120px ${SANS}`;
		g.fillText('OIA', 256, 280);
		g.font = `600 24px ${MONO}`;
		g.fillText('FINAL NACIONAL', 256, 330);
		g.fillText('2025 · 2026', 256, 362);
	});
	face.tex.center.set(0.5, 0.5);
	face.tex.rotation = Math.PI / 2;
	const gold = new THREE.MeshStandardMaterial({ color: 0xd8a93b, metalness: 1, roughness: 0.25 });
	const faceMat = new THREE.MeshStandardMaterial({ map: face.tex, bumpMap: face.tex, bumpScale: 3, metalness: 0.85, roughness: 0.3 });
	const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.09, 96), [gold, faceMat, faceMat]);
	disc.rotation.x = Math.PI / 2;
	disc.position.y = -0.38;
	group.add(disc);
	const loop = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.018, 12, 32), gold);
	loop.position.y = 0.3;
	group.add(loop);
	// Cinta celeste y blanca.
	const ribbon = canvasTex(64, 256, (g) => {
		g.fillStyle = '#7ab6e3';
		g.fillRect(0, 0, 64, 256);
		g.fillStyle = '#ffffff';
		g.fillRect(22, 0, 20, 256);
	});
	const rMat = new THREE.MeshStandardMaterial({ map: ribbon.tex, roughness: 0.7, side: THREE.DoubleSide });
	[-1, 1].forEach((s) => {
		const r = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 1.1), rMat);
		r.position.set(s * 0.2, 0.82, -0.03 - (s > 0 ? 0.01 : 0));
		r.rotation.z = -s * 0.32;
		group.add(r);
	});
	return {
		group,
		ready: Promise.resolve(),
		tick(t) {
			group.rotation.z = Math.sin(t * 0.9) * 0.04;
		}
	};
}

// ─── Sobre mí · cinturón negro de taekwondo, 1er dan ─────────────────────────
export function belt(): Obj {
	const group = new THREE.Group();
	const fabric = new THREE.MeshPhysicalMaterial({ color: 0x141414, roughness: 0.8, sheen: 1, sheenColor: new THREE.Color(0x6a7078), sheenRoughness: 0.5 });
	const strap = (path: THREE.Curve<THREE.Vector3>, steps: number, width = 0.16, thick = 0.025, closed = false) => {
		const shape = new THREE.Shape();
		shape.moveTo(-thick / 2, -width / 2);
		shape.lineTo(thick / 2, -width / 2);
		shape.lineTo(thick / 2, width / 2);
		shape.lineTo(-thick / 2, width / 2);
		shape.closePath();
		const g = new THREE.ExtrudeGeometry(shape, { steps, extrudePath: path, bevelEnabled: false });
		if (closed) g.computeVertexNormals();
		return new THREE.Mesh(g, fabric);
	};
	// Vuelta del cinturón (elipse inclinada, como si estuviera atado a una cintura).
	const loopCurve = () =>
		new THREE.CatmullRomCurve3(
			Array.from({ length: 48 }, (_, i) => {
				const a = (i / 48) * Math.PI * 2 + Math.PI / 2;
				return new THREE.Vector3(Math.cos(a) * 0.7, Math.sin(a * 2) * 0.015, Math.sin(a) * 0.45);
			}),
			true
		);
	const ring = new THREE.Group();
	ring.add(strap(loopCurve(), 160, 0.16, 0.025, true));
	const ring2 = strap(loopCurve(), 160, 0.16, 0.025, true);
	ring2.scale.setScalar(1.035);
	ring2.position.y = -0.01;
	ring.add(ring2);
	ring.rotation.x = 0.42;
	ring.position.y = 0.45;
	group.add(ring);
	// Nudo.
	const knot = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.2, 0.09, 4, 0.04), fabric);
	knot.position.set(0, 0.36, 0.48);
	knot.rotation.set(0.42, 0, 0.6);
	group.add(knot);
	// Puntas que cuelgan.
	const tail = (dx: number, sway: number) =>
		new THREE.CatmullRomCurve3([
			new THREE.Vector3(0, 0.3, 0.5),
			new THREE.Vector3(dx * 0.4, 0.05, 0.56),
			new THREE.Vector3(dx * 0.6 + sway, -0.35, 0.57),
			new THREE.Vector3(dx * 0.68 + sway * 1.5, -0.8, 0.55)
		]);
	const tails = [-0.35, 0.3].map((dx) => {
		const m = strap(tail(dx, 0), 40);
		group.add(m);
		return { m, dx };
	});
	// La barra dorada del 1er dan, cerca de la punta.
	const bar = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.04, 0.03), new THREE.MeshStandardMaterial({ color: 0xd8a93b, metalness: 1, roughness: 0.3 }));
	group.add(bar);
	const place = () => {
		const c = tail(tails[1].dx, 0);
		const p = c.getPointAt(0.82);
		bar.position.copy(p).add(new THREE.Vector3(0, 0, 0.012));
		const tg = c.getTangentAt(0.82);
		bar.rotation.z = Math.atan2(tg.y, tg.x) + Math.PI / 2;
	};
	place();
	return {
		group,
		ready: Promise.resolve(),
		tick(t) {
			group.rotation.z = Math.sin(t * 0.8) * 0.03;
		}
	};
}

// ─── Contacto · la Apple II otra vez, con el mail en pantalla ────────────────
export function appleII(lines: string[]): Obj {
	const group = new THREE.Group();
	let time = 0;
	const screen = canvasTex(512, 384, (g) => {
		g.fillStyle = '#04120a';
		g.fillRect(0, 0, 512, 384);
		g.fillStyle = '#6BE38A';
		g.shadowColor = '#6BE38A';
		g.shadowBlur = 8;
		g.font = `22px ${MONO}`;
		g.fillText('SIMON@MERSICH:~$ contacto', 30, 84);
		lines.forEach((l, i) => g.fillText('> ' + l, 30, 134 + i * 38));
		g.fillText('$ ' + (Math.floor(time * 2) % 2 === 0 ? '█' : ' '), 30, 144 + lines.length * 38);
		g.shadowBlur = 0;
		g.fillStyle = 'rgba(0,0,0,0.22)';
		for (let y = 0; y < 384; y += 4) g.fillRect(0, y, 512, 2);
	});
	const ready = loader.loadAsync('/3d/apple-ii.glb').then((gltf) => {
		const model = gltf.scene;
		model.traverse((o) => {
			const m = o as THREE.Mesh;
			if (m.isMesh && (m.material as THREE.Material)?.name === 'monitor_screen_mat')
				m.material = new THREE.MeshBasicMaterial({ map: screen.tex, toneMapped: false });
		});
		group.add(fit(model, 1.75));
	});
	let blink = -1;
	return {
		group,
		ready,
		tick(t) {
			time = t;
			const b = Math.floor(t * 2) % 2;
			if (b !== blink) {
				blink = b;
				screen.redraw();
			}
		}
	};
}
