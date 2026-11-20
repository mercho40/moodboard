<script lang="ts">
	import { onMount } from 'svelte';
	import { site, screenList, about } from '#lib/content.ts';

	let { onstage }: { onstage?: (api: { easterEgg: () => void }) => void } = $props();

	let section: HTMLElement;
	let bhCanvas: HTMLCanvasElement;
	let earthCanvas: HTMLCanvasElement;
	let threeCanvas: HTMLCanvasElement;

	let p = $state(0);
	let gpuFailed = $state(false);
	let bhReady = $state(false);
	let earthReady = $state(false);

	const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
	const smooth = (a: number, b: number, x: number) => {
		const t = clamp01((x - a) / (b - a));
		return t * t * (3 - 2 * t);
	};

	// Línea de tiempo del scroll (0 → 1):
	// 0.03–0.20  la cámara cae dentro del agujero negro hasta que la sombra llena la pantalla
	// 0.20–0.34  desde el negro aparece la Tierra, lejísimos, y se acerca
	// 0.34–0.60  "sobre mí" · 0.60–1  la Apple II
	const dive = $derived(smooth(0.03, 0.2, p));
	const bh = $derived(1 - smooth(0.18, 0.22, p));
	const out = $derived(1 - smooth(0.7, 0.84, p)); // al final queda el cielo fijo de la página
	const earth = $derived(smooth(0.2, 0.27, p) * out);
	const arrive = $derived(smooth(0.19, 0.36, p));
	const t1 = $derived(1 - smooth(0.02, 0.08, p));
	const t2 = $derived(smooth(0.33, 0.39, p) * (1 - smooth(0.58, 0.64, p)));
	const t3 = $derived(smooth(0.86, 0.94, p));
	// La Tierra se corre a la derecha (abajo en celular) mientras se lee "sobre mí".
	const shift = $derived(smooth(0.27, 0.37, p) * (1 - smooth(0.6, 0.76, p)));

	onMount(() => {
		let disposed = false;
		const cleanups: (() => void)[] = [];
		let earthApi: { setView: (v: { yaw?: number; pitch?: number; radius?: number }) => void; setPaused: (v: boolean) => void } | undefined;
		let bhApi: { setPaused: (v: boolean) => void; setView: (v: { dive?: number }) => void } | undefined;
		let inView = true;
		const reconcile = () => {
			// Only the layer you can see renders; the other one waits.
			bhApi?.setPaused(!inView || p > 0.23);
			// La Tierra arranca un poco antes de verse, para que su cámara ya esté lejos.
			earthApi?.setPaused(!inView || p < 0.13 || p > 0.86);
		};
		let stage: Awaited<ReturnType<typeof import('#lib/three/stage.ts').createStage>> | undefined;

		const onScroll = () => {
			const r = section.getBoundingClientRect();
			p = clamp01(-r.top / Math.max(1, r.height - window.innerHeight));
			// La escena de la Apple II usa su propia escala: su vuelo empieza en p = 0.6.
			stage?.setProgress(p < 0.6 ? p * 0.75 : 0.45 + ((p - 0.6) / 0.4) * 0.55);
			bhApi?.setView({ dive: smooth(0.03, 0.2, p) });
			// Tierra: llega desde lejos, se acerca mientras leés y después se aleja detrás de la compu.
			const zoomIn = smooth(0.32, 0.46, p);
			const away = smooth(0.62, 0.92, p);
			earthApi?.setView({ radius: 7.4 + 48 * (1 - arrive) - 2.6 * zoomIn + 9 * away, yaw: 0.62 + p * 0.9 });
			reconcile();
		};
		window.addEventListener('scroll', onScroll, { passive: true });
		window.addEventListener('resize', onScroll);
		cleanups.push(() => {
			window.removeEventListener('scroll', onScroll);
			window.removeEventListener('resize', onScroll);
		});

		const io = new IntersectionObserver(([e]) => {
			inView = e.isIntersecting;
			stage?.setVisible(inView);
			reconcile();
		});
		io.observe(section);
		cleanups.push(() => io.disconnect());

		(async () => {
			const hasGpu = !!(navigator.gpu && (await navigator.gpu.requestAdapter().catch(() => null)));
			if (!hasGpu) gpuFailed = true;
			else {
				try {
					const [{ createRenderer: blackHole }, { createRenderer: earthRenderer }] = await Promise.all([
						import('#lib/gpu/blackhole/renderer.ts'),
						import('#lib/gpu/earth/renderer.ts')
					]);
					if (disposed) return;
					const a = blackHole({ canvas: bhCanvas });
					const b = earthRenderer({ canvas: earthCanvas });
					earthApi = b;
					bhApi = a;
					reconcile();
					cleanups.push(() => a.dispose(), () => b.dispose());
					a.ready.then(() => (bhReady = true)).catch(() => (gpuFailed = true));
					b.ready.then(() => (earthReady = true)).catch(() => (gpuFailed = true));
				} catch (err) {
					console.warn('WebGPU no arrancó, uso imágenes fijas', err);
					gpuFailed = true;
				}
			}
			try {
				const { createStage } = await import('#lib/three/stage.ts');
				if (disposed) return;
				stage = createStage({ canvas: threeCanvas, projects: screenList });
				cleanups.push(() => stage?.dispose());
				onstage?.({ easterEgg: () => stage?.easterEgg() });
				onScroll();
			} catch (err) {
				console.warn('three.js no arrancó', err);
			}
		})();

		onScroll();
		return () => {
			disposed = true;
			cleanups.forEach((c) => c());
		};
	});
</script>

<section bind:this={section} class="relative h-[560vh] text-white" aria-label="Portada">
	<!-- Ancla del nav: el punto del scroll donde se lee "sobre mí" (p ≈ 0.48). -->
	<div id="sobre-mi" class="absolute top-[221svh]" aria-hidden="true"></div>
	<div class="sticky top-0 h-svh overflow-hidden">
		<div class="absolute inset-0 bg-black" style:opacity={out}></div>
		<!-- Imágenes fijas: se ven mientras carga WebGPU, o siempre si el navegador no lo soporta. -->
		<img
			src="/img/fallback-black-hole.webp"
			alt=""
			class="absolute inset-0 size-full origin-[85%_35%] object-cover transition-opacity duration-700"
			style:opacity={bhReady && !gpuFailed ? 0 : bh}
			style:transform="scale({1 + 7 * dive * dive})"
			style:filter="blur({dive * 6}px)"
		/>
		<div class="earth-layer" style:--shift={shift}>
			<img
				src="/img/fallback-earth.webp"
				alt=""
				class="absolute inset-0 size-full object-cover transition-opacity duration-700"
				style:opacity={earthReady && !gpuFailed ? 0 : earth}
				style:transform="scale({0.15 + 0.85 * arrive})"
			/>
		</div>
		<canvas
			bind:this={bhCanvas}
			class="pointer-events-none absolute inset-0 size-full"
			style:opacity={bhReady && !gpuFailed ? bh : 0}
			style:transform="scale({1 + 0.25 * dive * dive})"
		></canvas>
		<div class="earth-layer" style:--shift={shift}>
			<canvas
				bind:this={earthCanvas}
				class="pointer-events-none absolute inset-0 size-full transition-opacity duration-700"
				style:opacity={earthReady && !gpuFailed ? earth : 0}
			></canvas>
		</div>
		<canvas bind:this={threeCanvas} class="pointer-events-none absolute inset-0 size-full"></canvas>

		<!-- 01 · hero -->
		<div class="absolute inset-x-0 bottom-0 px-6 pb-16 sm:px-12 sm:pb-20" style:opacity={t1}>
			<p class="meta mb-5 text-white/60">{site.meta}</p>
			<h1 class="text-[clamp(3.5rem,11vw,10rem)] leading-[0.9] font-semibold tracking-[-0.045em]">
				{site.name}
			</h1>
		</div>
		<p
			class="meta absolute bottom-6 left-1/2 -translate-x-1/2 text-white/50"
			style:opacity={t1}
			aria-hidden="true"
		>
			scroll ↓
		</p>

		<!-- 02 · la Tierra: sobre mí -->
		<div class="absolute inset-x-0 bottom-0 h-[70svh] bg-gradient-to-t from-void via-void/80 to-transparent lg:hidden" style:opacity={t2} aria-hidden="true"></div>
		<div
			class="absolute inset-0 flex items-end px-6 pb-12 sm:px-12 lg:items-center lg:pb-0"
			style:opacity={t2}
			style:transform="translateY({(1 - t2) * (p < 0.45 ? 24 : -24)}px)"
			aria-hidden={t2 < 0.5}
		>
			<div class="frost w-full max-w-xl lg:w-[44%]">
				<h2 class="text-[clamp(2.4rem,6vw,5rem)] leading-none font-semibold tracking-[-0.045em]">Hola, soy Simon.</h2>
				<div class="mt-6 space-y-4 text-[0.95rem] leading-relaxed text-white/80 sm:text-lg">
					{#each about.paragraphs as para, i (i)}
						<p>{para}</p>
					{/each}
				</div>
				<dl class="mt-8 hidden gap-x-8 gap-y-3 font-mono text-sm sm:grid sm:grid-cols-2">
					{#each about.facts as [k, v] (k)}
						<div class="border-t border-white/15 pt-3">
							<dt class="meta text-white/50">{k}</dt>
							<dd class="mt-1">{v}</dd>
						</div>
					{/each}
				</dl>
			</div>
		</div>

		<!-- 03 · la compu vuela -->
		<div class="absolute inset-x-0 bottom-0 px-6 pb-16 sm:px-12 sm:pb-20" style:opacity={t3} aria-hidden={t3 < 0.5}>
			<p class="meta mb-4 text-white/55">1977 · apple II · modelo 3D</p>
			<a
				href="#proyectos"
				class="pointer-events-auto text-[clamp(2.4rem,6vw,5rem)] leading-none font-semibold tracking-[-0.04em] hover:text-sky"
				tabindex={t3 > 0.5 ? 0 : -1}
			>
				Proyectos ↓
			</a>
			<p class="meta mt-4 text-white/60">{screenList.join(' · ')}</p>
		</div>
	</div>
</section>

<style>
	.earth-layer {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		transform: translateY(calc(var(--shift) * -20svh));
	}
	/* Escritorio: canvas más ancho que la pantalla, para correr la Tierra sin que se vea el borde. */
	@media (min-width: 1024px) {
		.earth-layer {
			width: 150vw;
			transform: translateX(calc(-25vw + var(--shift) * 22vw));
		}
	}
</style>
