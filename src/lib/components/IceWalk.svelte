<script lang="ts">
	import { onMount } from 'svelte';
	import { icewalk } from '#lib/content.ts';

	let canvas: HTMLCanvasElement;
	let live = $state(false);

	onMount(() => {
		let dispose: (() => void) | undefined;
		let gone = false;
		import('#lib/gpu/planets.ts')
			.then(({ createPlanets }) =>
				createPlanets(canvas, (aspect: number) =>
					aspect > 1
						? { mars: [aspect * 0.52, -0.28, 0.78], moon: [aspect * 0.86, 0.68, 0.15] }
						: { mars: [0.35, -0.95, 0.6], moon: [-0.55, -0.35, 0.12] }
				)
			)
			.then((p) => {
				if (gone) p.dispose();
				else {
					dispose = p.dispose;
					live = true;
				}
			})
			.catch((e) => console.warn('Planetas sin WebGPU', e));
		return () => {
			gone = true;
			dispose?.();
		};
	});
</script>

<section id="icewalk" class="relative overflow-hidden bg-void text-white">
	<canvas bind:this={canvas} class="absolute inset-0 size-full transition-opacity duration-1000" style:opacity={live ? 1 : 0} aria-hidden="true"></canvas>
	{#if !live}
		<div class="absolute inset-0 bg-[radial-gradient(ellipse_at_75%_80%,#3a1a10_0%,transparent_55%)]" aria-hidden="true"></div>
	{/if}

	<div class="relative mx-auto grid min-h-[110svh] max-w-6xl gap-14 px-6 py-28 sm:px-12 lg:grid-cols-[1.1fr_1fr]">
		<div class="self-center">
			<h2 class="text-[clamp(2.6rem,6vw,5rem)] leading-none font-semibold tracking-[-0.04em]">{icewalk.title}</h2>

			<div class="relative mt-14 max-w-xl overflow-hidden rounded-2xl border border-white/10 bg-void/80 backdrop-blur-sm">
				<img src="/img/icewalk-helmet.webp" alt="Vista de casco de IceWalk: el terreno de Marte con la ruta planificada" class="aspect-[16/7] w-full object-cover" loading="lazy" />
				<div class="space-y-3 p-7">
					<p class="meta text-white/55">NASA Space Apps Challenge 2026</p>
					<p class="leading-relaxed text-white/80">{icewalk.summary}</p>
				</div>
			</div>
		</div>

		<div class="relative hidden min-h-[520px] lg:block">
			<div
				class="absolute top-10 right-4 grid size-44 rotate-[-14deg] place-items-center rounded-full border-[3px] border-mars text-center text-mars opacity-90"
				aria-label="Etapa global"
			>
				<div class="absolute inset-2.5 rounded-full border border-dashed border-mars/70"></div>
				<div>
					<p class="font-mono text-[9px] tracking-[0.2em]">NASA SPACE APPS</p>
					<p class="text-2xl leading-none font-semibold tracking-widest">ETAPA<br />GLOBAL</p>
					<p class="mt-1 font-mono text-[9px] tracking-[0.2em]">★ 2026 ★</p>
				</div>
			</div>
			<figure class="card absolute top-56 left-6 w-64 rotate-[4deg] p-3 pb-4 text-ink">
				<span class="tape -top-3 left-1/3 w-20 -rotate-6"></span>
				<img src="/img/s1094b-hirise.webp" alt="Foto HiRISE del cráter S1094b en Marte" class="aspect-square w-full object-cover" loading="lazy" />
				<figcaption class="mt-3 font-hand text-2xl">S1094b — hielo en Marte</figcaption>
			</figure>
		</div>
	</div>
</section>
