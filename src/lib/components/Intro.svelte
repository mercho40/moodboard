<script lang="ts">
	import { onMount } from 'svelte';
	import { site, screenList } from '#lib/content.ts';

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

	const bh = $derived(1 - smooth(0.24, 0.42, p));
	const earth = $derived(smooth(0.24, 0.42, p));
	const t1 = $derived(1 - smooth(0.06, 0.18, p));
	const t2 = $derived(smooth(0.33, 0.41, p) * (1 - smooth(0.54, 0.62, p)));
	const t3 = $derived(smooth(0.74, 0.84, p));

	onMount(() => {
		let disposed = false;
		const cleanups: (() => void)[] = [];
		let earthApi: { setView: (v: { yaw?: number; pitch?: number; radius?: number }) => void; setPaused: (v: boolean) => void } | undefined;
		let bhApi: { setPaused: (v: boolean) => void } | undefined;
		let inView = true;
		const reconcile = () => {
			// Only the layer you can see renders; the other one waits.
			bhApi?.setPaused(!inView || p > 0.45);
			earthApi?.setPaused(!inView || p < 0.2);
		};
		let stage: Awaited<ReturnType<typeof import('#lib/three/stage.ts').createStage>> | undefined;

		const onScroll = () => {
			const r = section.getBoundingClientRect();
			p = clamp01(-r.top / Math.max(1, r.height - window.innerHeight));
			stage?.setProgress(p);
			// Earth: zoom in towards "Buenos Aires", then fall away behind the computer.
			const zoomIn = smooth(0.4, 0.6, p);
			const away = smooth(0.6, 0.92, p);
			earthApi?.setView({ radius: 7.4 - 3.4 * zoomIn + 9 * away, yaw: 0.62 + p * 0.9 });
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

<section bind:this={section} class="relative h-[420vh] bg-void text-white" aria-label="Portada">
	<div class="sticky top-0 h-svh overflow-hidden">
		<!-- Imágenes fijas: se ven mientras carga WebGPU, o siempre si el navegador no lo soporta. -->
		<img
			src="/img/fallback-black-hole.webp"
			alt=""
			class="absolute inset-0 size-full object-cover transition-opacity duration-700"
			style:opacity={bhReady && !gpuFailed ? 0 : bh}
		/>
		<img
			src="/img/fallback-earth.webp"
			alt=""
			class="absolute inset-0 size-full object-cover transition-opacity duration-700"
			style:opacity={earthReady && !gpuFailed ? 0 : earth}
		/>
		<canvas
			bind:this={bhCanvas}
			class="pointer-events-none absolute inset-0 size-full transition-opacity duration-700"
			style:opacity={bhReady && !gpuFailed ? bh : 0}
		></canvas>
		<canvas
			bind:this={earthCanvas}
			class="pointer-events-none absolute inset-0 size-full transition-opacity duration-700"
			style:opacity={earthReady && !gpuFailed ? earth : 0}
		></canvas>
		<canvas bind:this={threeCanvas} class="pointer-events-none absolute inset-0 size-full"></canvas>

		<!-- 01 · hero -->
		<div class="absolute inset-x-0 bottom-0 px-6 pb-16 sm:px-12 sm:pb-20" style:opacity={t1}>
			<p class="meta mb-5 text-white/60">{site.meta}</p>
			<h1 class="text-[clamp(3.5rem,11vw,10rem)] leading-[0.9] font-semibold tracking-[-0.045em]">
				{site.name}
			</h1>
			<p class="mt-3 font-serif text-[clamp(1.6rem,3.6vw,3rem)] text-white/85 italic">
				{site.tagline}
			</p>
		</div>
		<p
			class="meta absolute bottom-6 left-1/2 -translate-x-1/2 text-white/50"
			style:opacity={t1}
			aria-hidden="true"
		>
			scroll ↓
		</p>

		<!-- 02 · la Tierra -->
		<div class="absolute inset-x-0 bottom-0 px-6 pb-16 sm:px-12 sm:pb-20" style:opacity={t2} aria-hidden={t2 < 0.5}>
			<p class="font-serif text-[clamp(2.4rem,6vw,5.5rem)] leading-none italic">desde Buenos Aires,</p>
			<p class="mt-2 text-[clamp(2rem,5vw,4.5rem)] leading-none font-semibold tracking-[-0.04em]">
				hacia Marte.
			</p>
			<p class="meta mt-5 text-white/55">34.60°S · 58.38°W</p>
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
