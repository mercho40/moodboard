<script lang="ts">
	import { onMount } from 'svelte';
	import { projects, icewalk, receipt, about, site, credits } from '#lib/content.ts';

	const [c3po, restoman, lendy] = projects;

	let section: HTMLElement;
	let canvas: HTMLCanvasElement;
	let panels: HTMLElement[] = [];
	let live = $state(false);

	onMount(() => {
		let disposed = false;
		let story: Awaited<ReturnType<typeof import('#lib/three/story.ts').createStory>> | undefined;

		// d: cuánto le falta a cada sección para llegar al centro, en alturas de pantalla.
		// Si la sección es más alta que la pantalla, d se queda en 0 mientras la leés.
		const onScroll = () => {
			const vh = window.innerHeight;
			const d = panels.map((el) => {
				const r = el.getBoundingClientRect();
				if (r.top > 0) return r.top / vh;
				if (r.bottom < vh) return (r.bottom - vh) / vh;
				return 0;
			});
			story?.setOffsets(d, window.scrollY);
			const r = section.getBoundingClientRect();
			story?.setVisible(r.bottom > 0 && r.top < vh);
		};
		window.addEventListener('scroll', onScroll, { passive: true });
		window.addEventListener('resize', onScroll);


		(async () => {
			try {
				const [{ createStory }, o] = await Promise.all([import('#lib/three/story.ts'), import('#lib/three/objects.ts')]);
				if (disposed) return;
				story = createStory({
					canvas,
					objects: [o.g1(), o.mars(), o.printer(), o.phone(), o.medal(), o.belt(), o.appleII([site.email, 'github.com/mercho40', 'simon.mersich.net'])]
				});
				onScroll();
				live = true;
			} catch (err) {
				console.warn('three.js no arrancó', err);
			}
		})();

		return () => {
			disposed = true;
			window.removeEventListener('scroll', onScroll);
			window.removeEventListener('resize', onScroll);
			story?.dispose();
		};
	});

	const panel = 'relative flex min-h-svh items-end px-6 pt-[52svh] pb-20 sm:px-12 lg:items-center lg:py-28';
	const col = 'w-full max-w-xl lg:w-[44%]';
	const h2 = 'text-[clamp(2.8rem,7vw,5.5rem)] leading-none font-semibold tracking-[-0.045em]';
	const body = 'mt-6 text-lg leading-relaxed text-white/75 sm:text-xl';
	const link = 'meta mt-8 inline-block text-sky hover:underline';
</script>

<section bind:this={section} class="relative bg-void text-white">
	<div class="pointer-events-none sticky top-0 -mb-[100svh] h-svh" aria-hidden="true">
		<canvas bind:this={canvas} class="size-full transition-opacity duration-1000" style:opacity={live ? 1 : 0}></canvas>
		<!-- En celular el texto va abajo, sobre el objeto: un degradé para que se lea. -->
		<div class="absolute inset-x-0 bottom-0 h-[55svh] bg-gradient-to-t from-void via-void/85 to-transparent lg:hidden"></div>
	</div>

	<article id="proyectos" bind:this={panels[0]} class={panel}>
		<div class={col}>
			<p class="meta text-white/50">{c3po.year}</p>
			<h2 class="mt-5 {h2}">{c3po.title}</h2>
			<p class={body}>{c3po.body}</p>
			<a href={c3po.href} class={link}>{c3po.linkLabel} →</a>
		</div>
	</article>

	<article id="icewalk" bind:this={panels[1]} class={panel}>
		<div class={col}>
			<p class="meta text-mars">NASA Space Apps Challenge 2026 · etapa global</p>
			<h2 class="mt-5 {h2}">{icewalk.title}</h2>
			<p class={body}>{icewalk.summary}</p>
		</div>
	</article>

	{#each [restoman, lendy] as p, i (p.slug)}
		<article id={p.slug} bind:this={panels[2 + i]} class={panel}>
			<div class={col}>
				<p class="meta text-white/50">{p.year}</p>
				<h2 class="mt-5 {h2}">{p.title}</h2>
				<p class={body}>{p.body}</p>
				<a href={p.href} class={link}>{p.linkLabel} →</a>
			</div>
		</article>
	{/each}

	<article id="ademas" bind:this={panels[4]} class={panel}>
		<div class={col}>
			<h2 class={h2}>Además</h2>
			<ul class="mt-10 font-mono text-sm">
				{#each receipt as [name, desc] (name)}
					<li class="flex flex-wrap justify-between gap-x-6 gap-y-1 border-t border-white/10 py-4">
						<span class="tracking-wide">{name}</span>
						<span class="text-white/55">{desc}</span>
					</li>
				{/each}
			</ul>
		</div>
	</article>

	<article id="sobre-mi" bind:this={panels[5]} class={panel}>
		<div class={col}>
			<h2 class={h2}>Hola, soy Simon.</h2>
			<div class="mt-8 space-y-5 text-lg leading-relaxed text-white/75">
				{#each about.paragraphs as para, i (i)}
					<p>{para}</p>
				{/each}
			</div>
			<dl class="mt-10 grid gap-x-8 gap-y-3 font-mono text-sm sm:grid-cols-2">
				{#each about.facts as [k, v] (k)}
					<div class="border-t border-white/10 pt-3">
						<dt class="meta text-white/45">{k}</dt>
						<dd class="mt-1">{v}</dd>
					</div>
				{/each}
			</dl>
		</div>
	</article>

	<article id="contacto" bind:this={panels[6]} class={panel}>
		<div class={col}>
			<p class="meta text-white/50">Contacto</p>
			<a
				href="mailto:{site.email}"
				class="mt-6 inline-block text-[clamp(2rem,4.6vw,4rem)] leading-tight font-semibold tracking-[-0.03em] break-all text-sky decoration-2 underline-offset-8 hover:underline"
			>
				{site.email}
			</a>
			<ul class="meta mt-10 flex flex-wrap gap-x-8 gap-y-3 text-white/70">
				{#each site.links as l (l.href)}
					<li><a href={l.href} class="hover:text-white">{l.label} ↗</a></li>
				{/each}
			</ul>
		</div>
	</article>
</section>

<footer class="relative bg-void px-6 pb-12 text-white sm:px-12">
	<ul class="space-y-1.5 border-t border-white/10 pt-8 font-mono text-[11px] tracking-wide text-white/40">
		{#each credits as c (c)}
			<li>{c}</li>
		{/each}
	</ul>
</footer>
