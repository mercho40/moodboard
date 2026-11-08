// Marte y la Luna en WebGPU: el mismo shader procedural del moodboard ("Planeta 3D"),
// adaptado para dibujar los dos cuerpos en un solo pase de pantalla completa.

const WGSL = /* wgsl */ `
struct U {
  a: vec4f, // res.x, res.y, time (s), rotation speed
  mars: vec4f, // center.x, center.y, radius, tilt
  moon: vec4f, // center.x, center.y, radius, tilt
  b: vec4f, // light angle, stars, relief, atmosphere
};
@group(0) @binding(0) var<uniform> u: U;

struct VsOut { @builtin(position) position: vec4f, @location(0) uv: vec2f };

@vertex fn vs_main(@builtin(vertex_index) i: u32) -> VsOut {
  var p = array(vec2f(-1.0, -1.0), vec2f(3.0, -1.0), vec2f(-1.0, 3.0));
  var out: VsOut;
  out.position = vec4f(p[i], 0.0, 1.0);
  out.uv = vec2f(p[i].x * 0.5 + 0.5, 0.5 - p[i].y * 0.5);
  return out;
}

fn h1(p: vec3f) -> f32 { return fract(sin(dot(p, vec3f(127.1, 311.7, 74.7))) * 43758.5453); }
fn h2(p: vec2f) -> f32 { return fract(sin(dot(p, vec2f(12.9898, 78.233))) * 43758.5453); }
fn h33(p: vec3f) -> vec3f {
  return fract(sin(vec3f(dot(p, vec3f(127.1, 311.7, 74.7)), dot(p, vec3f(269.5, 183.3, 246.1)), dot(p, vec3f(113.5, 271.9, 124.6)))) * 43758.5453);
}
fn vnoise(p: vec3f) -> f32 {
  let i = floor(p); let f = fract(p); let w = f * f * (3.0 - 2.0 * f);
  let x00 = mix(h1(i), h1(i + vec3f(1.0, 0.0, 0.0)), w.x);
  let x10 = mix(h1(i + vec3f(0.0, 1.0, 0.0)), h1(i + vec3f(1.0, 1.0, 0.0)), w.x);
  let x01 = mix(h1(i + vec3f(0.0, 0.0, 1.0)), h1(i + vec3f(1.0, 0.0, 1.0)), w.x);
  let x11 = mix(h1(i + vec3f(0.0, 1.0, 1.0)), h1(i + vec3f(1.0, 1.0, 1.0)), w.x);
  return mix(mix(x00, x10, w.y), mix(x01, x11, w.y), w.z);
}
fn fbm(p0: vec3f) -> f32 {
  var p = p0; var a = 0.5; var s = 0.0;
  for (var i = 0; i < 5; i = i + 1) { s = s + a * vnoise(p); p = p * 2.03 + vec3f(1.7, 9.2, 3.1); a = a * 0.5; }
  return s;
}
fn craters(p: vec3f) -> f32 {
  let i = floor(p); let f = fract(p); var h = 0.0;
  for (var z = -1; z <= 1; z = z + 1) { for (var y = -1; y <= 1; y = y + 1) { for (var x = -1; x <= 1; x = x + 1) {
    let g = vec3f(f32(x), f32(y), f32(z));
    let o = h33(i + g);
    let r = 0.18 + 0.3 * o.x;
    let d = length(g + o - f) / r;
    let rim = exp(-(d - 1.0) * (d - 1.0) * 18.0) * 0.35;
    let bowl = select(0.0, (d * d - 1.0) * 0.7, d < 1.0);
    h = h + (bowl + rim) * step(0.35, o.y) * step(d, 2.0);
  }}}
  return h;
}
fn heightAt(p: vec3f, isMoon: bool) -> f32 {
  if (isMoon) { return fbm(p * 3.0) * 0.6 + craters(p * 4.0) * 0.35 + craters(p * 10.0 + vec3f(7.0)) * 0.15; }
  return fbm(p * 2.5) * 0.9 + craters(p * 5.0) * 0.12;
}
fn rotY(v: vec3f, a: f32) -> vec3f { let c = cos(a); let s = sin(a); return vec3f(c * v.x + s * v.z, v.y, -s * v.x + c * v.z); }
fn rotZ(v: vec3f, a: f32) -> vec3f { let c = cos(a); let s = sin(a); return vec3f(c * v.x - s * v.y, s * v.x + c * v.y, v.z); }

// rgb = lit color, a = coverage; halo returned separately.
fn planet(q: vec2f, r: f32, tilt: f32, t: f32, isMoon: bool, l: vec3f, px: f32) -> vec4f {
  let len = length(q);
  if (len > r + px * 2.0) { return vec4f(0.0); }
  let z = sqrt(max(r * r - len * len, 0.0));
  let nv0 = normalize(vec3f(q, z) + vec3f(0.0, 0.0, 0.00001));
  let po = rotY(rotZ(nv0, tilt), t);
  let h0 = heightAt(po, isMoon);
  let up = select(vec3f(0.0, 1.0, 0.0), vec3f(1.0, 0.0, 0.0), abs(po.y) > 0.99);
  let t1 = normalize(cross(po, up)); let t2 = cross(po, t1);
  let e = 0.003;
  let ha = heightAt(normalize(po + t1 * e), isMoon);
  let hb = heightAt(normalize(po + t2 * e), isMoon);
  let relief = u.b.z * select(1.0, 1.2, isMoon);
  let no = normalize(po - relief * ((ha - h0) / e * t1 + (hb - h0) / e * t2));
  let nv = rotZ(rotY(no, -t), -tilt);
  var col = vec3f(0.5);
  if (isMoon) {
    var al = 0.56 + (fbm(po * 7.0) - 0.5) * 0.3;
    al = mix(al, al * 0.5, smoothstep(0.5, 0.6, fbm(po * 1.4 + vec3f(5.0))));
    al = al * (0.85 + 0.3 * clamp(h0 * 0.5 + 0.5, 0.0, 1.0));
    col = vec3f(al) * vec3f(1.0, 0.97, 0.93);
  } else {
    col = mix(vec3f(0.80, 0.43, 0.24), vec3f(0.36, 0.19, 0.12), smoothstep(0.48, 0.62, fbm(po * 1.6 + vec3f(3.0))));
    col = mix(col, vec3f(0.92, 0.64, 0.44), smoothstep(0.55, 0.7, fbm(po * 4.0 + vec3f(11.0))) * 0.35);
    col = mix(col, vec3f(0.96, 0.95, 0.94), smoothstep(0.84, 0.9, abs(po.y) + (fbm(po * 8.0) - 0.5) * 0.08));
  }
  let atmoCol = select(vec3f(1.0, 0.55, 0.32), vec3f(0.55, 0.65, 1.0), isMoon);
  let atmo = u.b.w * select(1.0, 0.25, isMoon);
  var lit = col * clamp(dot(nv, l), 0.0, 1.0) * 1.3 * smoothstep(-0.08, 0.25, dot(nv0, l)) + col * 0.012;
  lit = lit + atmoCol * pow(1.0 - clamp(nv0.z, 0.0, 1.0), 3.0) * clamp(dot(nv0, l) + 0.35, 0.0, 1.0) * atmo * 0.7;
  return vec4f(lit, clamp((r - len) / px + 0.5, 0.0, 1.0));
}
fn halo(q: vec2f, r: f32, isMoon: bool, l: vec3f) -> vec3f {
  let len = length(q);
  let atmoCol = select(vec3f(1.0, 0.55, 0.32), vec3f(0.55, 0.65, 1.0), isMoon);
  let atmo = u.b.w * select(1.0, 0.25, isMoon);
  let facing = clamp(dot(normalize(q + vec2f(0.00001, 0.0)), normalize(l.xy + vec2f(0.00001, 0.0))) * 0.5 + 0.6, 0.0, 1.0);
  return atmoCol * exp(-max(len - r, 0.0) / r * 14.0) * atmo * facing * step(r, len);
}

@fragment fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let res = max(u.a.xy, vec2f(1.0));
  let m = min(res.x, res.y);
  let pp = vec2f((uv.x * 2.0 - 1.0) * res.x / m, (1.0 - uv.y * 2.0) * res.y / m);
  let px = 2.0 / m;
  let l = normalize(vec3f(cos(u.b.x), 0.25, sin(u.b.x)));
  let t = u.a.z * u.a.w * 0.15;

  let cell = floor(uv * res / 2.0);
  let hs = h2(cell);
  let tw = 0.75 + 0.25 * sin(u.a.z * 1.7 + hs * 90.0);
  var col = vec3f(0.006, 0.008, 0.014) + vec3f(step(1.0 - 0.006 * u.b.y, hs) * (0.35 + 0.65 * h2(cell + vec2f(7.0, 3.0))) * tw);

  let qm = pp - u.mars.xy;
  col = col + halo(qm, u.mars.z, false, l);
  let pm = planet(qm, u.mars.z, u.mars.w, t, false, l, px);
  col = mix(col, pm.rgb, pm.a);

  let ql = pp - u.moon.xy;
  col = col + halo(ql, u.moon.z, true, l);
  let pl = planet(ql, u.moon.z, u.moon.w, t * 0.6, true, l, px);
  col = mix(col, pl.rgb, pl.a);

  return vec4f(clamp(col, vec3f(0.0), vec3f(1.0)), 1.0);
}
`;

export interface PlanetsLayout {
	mars: [number, number, number];
	moon: [number, number, number];
}

export async function createPlanets(
	canvas: HTMLCanvasElement,
	layout: (aspect: number) => PlanetsLayout
) {
	const adapter = await navigator.gpu?.requestAdapter();
	if (!adapter) throw new Error('WebGPU no disponible');
	const device = await adapter.requestDevice();
	const context = canvas.getContext('webgpu');
	if (!context) throw new Error('Sin contexto WebGPU');
	const format = navigator.gpu.getPreferredCanvasFormat();
	context.configure({ device, format, alphaMode: 'opaque' });

	const module = device.createShaderModule({ code: WGSL });
	const pipeline = device.createRenderPipeline({
		layout: 'auto',
		vertex: { module, entryPoint: 'vs_main' },
		fragment: { module, entryPoint: 'fs_main', targets: [{ format }] },
		primitive: { topology: 'triangle-list' }
	});
	const uniforms = device.createBuffer({ size: 64, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
	const bind = device.createBindGroup({
		layout: pipeline.getBindGroupLayout(0),
		entries: [{ binding: 0, resource: { buffer: uniforms } }]
	});

	let raf = 0;
	let visible = false;
	let disposed = false;
	const start = performance.now();
	const deg = Math.PI / 180;

	const resize = () => {
		const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
		const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
		const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
		if (canvas.width !== w || canvas.height !== h) {
			canvas.width = w;
			canvas.height = h;
		}
	};

	const frame = () => {
		raf = 0;
		if (disposed || !visible) return;
		resize();
		const aspect = canvas.width / canvas.height;
		const { mars, moon } = layout(aspect);
		const t = (performance.now() - start) / 1000;
		device.queue.writeBuffer(
			uniforms,
			0,
			new Float32Array([
				canvas.width, canvas.height, t, 1,
				mars[0], mars[1], mars[2], 22 * deg,
				moon[0], moon[1], moon[2], 6 * deg,
				25 * deg, 0.8, 0.05, 1.1
			])
		);
		const encoder = device.createCommandEncoder();
		const pass = encoder.beginRenderPass({
			colorAttachments: [
				{ view: context.getCurrentTexture().createView(), loadOp: 'clear', storeOp: 'store', clearValue: { r: 0, g: 0, b: 0, a: 1 } }
			]
		});
		pass.setPipeline(pipeline);
		pass.setBindGroup(0, bind);
		pass.draw(3);
		pass.end();
		device.queue.submit([encoder.finish()]);
		raf = requestAnimationFrame(frame);
	};

	const io = new IntersectionObserver(([entry]) => {
		visible = entry.isIntersecting;
		if (visible && !raf) raf = requestAnimationFrame(frame);
	});
	io.observe(canvas);

	return {
		dispose() {
			disposed = true;
			io.disconnect();
			if (raf) cancelAnimationFrame(raf);
			device.destroy();
		}
	};
}
