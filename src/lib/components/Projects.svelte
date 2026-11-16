<script lang="ts">
	import { projects, receipt } from '#lib/content.ts';
	const [c3po, ...rest] = projects;
	const tilts = ['-rotate-1', 'rotate-[1.4deg]'];
</script>

<section id="proyectos" class="paper relative overflow-hidden px-6 py-28 sm:px-12 sm:py-36">
	<div class="mx-auto max-w-6xl">
		<p class="meta text-accent">Proyectos — 2024/26</p>
		<h2 class="mt-4 text-[clamp(2.6rem,6vw,5rem)] leading-none font-semibold tracking-[-0.04em]">
			Cosas que construí
		</h2>
		<p class="mt-3 -rotate-1 font-hand text-3xl text-muted">productos reales, con gente real usándolos</p>

		<!-- C3PO -->
		<article class="mt-20 grid items-center gap-12 lg:grid-cols-[1.05fr_1fr]">
			<div class="card relative -rotate-[0.6deg] rounded-lg p-8 sm:p-10">
				<div class="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
					<p class="meta text-muted">{c3po.year}</p>
					<p class="meta text-accent">{c3po.stack}</p>
				</div>
				<h3 class="mt-6 text-5xl font-semibold tracking-[-0.04em]">{c3po.title}</h3>
				<p class="mt-1 font-serif text-3xl italic">{c3po.kicker}</p>
				<p class="mt-5 text-lg leading-relaxed text-ink/80">{c3po.body}</p>
				<a href={c3po.href} class="meta mt-6 inline-block text-accent hover:underline">{c3po.linkLabel} →</a>
			</div>
			<div class="relative h-[460px] sm:h-[520px]">
				<figure class="card absolute top-0 left-0 w-[64%] -rotate-[3.5deg] p-3 pb-4">
					<span class="tape -top-3 left-1/3 w-28 -rotate-3"></span>
					<img src="/img/c3po-isaac-sim.webp" alt="El robot G1 simulado en Isaac Sim, con la terminal de C3PO abajo" class="aspect-[4/3] w-full object-cover object-[50%_35%]" loading="lazy" />
					<figcaption class="mt-3 font-hand text-2xl">C3PO en Isaac Sim — mayo 2026</figcaption>
				</figure>
				<figure class="card absolute right-0 bottom-0 w-[46%] rotate-[4deg] p-3 pb-4">
					<span class="tape -top-3 left-1/4 w-20 rotate-6"></span>
					<img src="/img/unitree-g1.webp" alt="Un humanoide Unitree G1 con la cara iluminada en azul" class="aspect-square w-full object-cover object-top" loading="lazy" />
					<figcaption class="mt-3 font-hand text-2xl">Unitree G1 = C3PO</figcaption>
				</figure>
			</div>
		</article>

		<!-- RestoMan, Lendy + ticket -->
		<div class="mt-24 grid gap-10 md:grid-cols-2 lg:grid-cols-[1fr_1fr_0.85fr]">
			{#each rest as p, i (p.slug)}
				<article class="card {tilts[i % 2]} flex flex-col rounded-lg p-8">
					<div class="flex items-baseline justify-between">
						<p class="meta text-muted">{p.year}</p>
						<p class="font-hand text-2xl text-accent">{p.kicker}</p>
					</div>
					<h3 class="mt-5 text-4xl font-semibold tracking-[-0.04em]">{p.title}</h3>
					<p class="mt-4 flex-1 leading-relaxed text-ink/80">{p.body}</p>
					<p class="meta mt-6 text-accent">{p.stack}</p>
					<a href={p.href} class="meta mt-3 text-muted hover:text-accent">{p.linkLabel} →</a>
				</article>
			{/each}

			<aside class="card rotate-2 self-start p-7 font-mono text-sm md:col-span-2 lg:col-span-1" aria-label="Más proyectos">
				<p class="meta text-ink">Además ———— 2022/26</p>
				<p class="mt-2 text-edge select-none" aria-hidden="true">- - - - - - - - - - - - - - - -</p>
				<ul class="mt-2 space-y-4">
					{#each receipt as [name, desc] (name)}
						<li>
							<p class="font-medium tracking-wide">{name}</p>
							<p class="text-muted">{desc}</p>
						</li>
					{/each}
				</ul>
				<p class="mt-4 text-edge select-none" aria-hidden="true">- - - - - - - - - - - - - - - -</p>
				<p class="meta mt-2 text-accent">Total: hecho en Buenos Aires</p>
				<p class="mt-3 font-hand text-2xl">gracias por leer :)</p>
			</aside>
		</div>
	</div>
</section>
