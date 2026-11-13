<script lang="ts">
	import { onMount } from 'svelte';
	import { icewalk } from '#lib/content.ts';

	let canvas: HTMLCanvasElement;
	let live = $state(false);
	const tone: Record<string, string> = { mars: 'text-mars', amber: 'text-[#E0A458]', sky: 'text-sky' };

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
			<p class="font-serif text-[clamp(2.6rem,6vw,5.5rem)] leading-none italic">mirar hacia arriba</p>

			<div class="relative mt-14 max-w-xl overflow-hidden rounded-2xl border border-white/10 bg-void/80 backdrop-blur-sm">
				<img src="/img/icewalk-helmet.webp" alt="Vista de casco de IceWalk: el terreno de Marte con la ruta planificada" class="aspect-[16/7] w-full object-cover" loading="lazy" />
				<div class="space-y-4 p-7">
					<div class="flex items-baseline justify-between gap-4">
						<p class="meta text-white/55">NASA Space Apps Challenge 2026</p>
						<p class="meta text-mars">Martian Map</p>
					</div>
					<h2 class="text-6xl font-semibold tracking-[-0.045em]">{icewalk.title}</h2>
					<p class="font-serif text-2xl text-white/80 italic">{icewalk.question}</p>
					<p class="leading-relaxed text-white/70">{icewalk.body}</p>
					<dl class="space-y-1.5 pt-2 font-mono text-xs tracking-wider">
						{#each icewalk.facts as [k, v] (k)}
							<div class="flex gap-4">
								<dt class="w-16 shrink-0 text-white/40">{k}</dt>
								<dd class="text-white/85">{v}</dd>
							</div>
						{/each}
					</dl>
					<div class="grid grid-cols-3 gap-2 pt-2">
						{#each icewalk.card as c (c.tool)}
							<div class="rounded-lg border border-white/15 bg-white/[0.04] p-3">
								<p class="font-mono text-[10px] tracking-wider text-white/50">{c.tool}</p>
								<p class="mt-1 font-mono text-[12px] font-medium {tone[c.tone]}">{c.status}</p>
								<p class="font-mono text-xl font-medium {tone[c.tone]}">{c.pct}</p>
							</div>
						{/each}
					</div>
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
			<p class="meta absolute top-[38rem] left-8 rotate-[4deg] text-white/35">HiRISE · NASA/JPL-Caltech/UArizona</p>
			<p class="absolute right-0 bottom-6 -rotate-3 font-hand text-4xl text-mars">¡pasamos a la etapa global!</p>
		</div>
	</div>
</section>
