<script lang="ts">
	import { about } from '#lib/content.ts';
</script>

<section id="sobre-mi" class="paper relative overflow-hidden px-6 py-28 sm:px-12 sm:py-36">
	<div class="mx-auto grid max-w-6xl gap-16 lg:grid-cols-[1.15fr_1fr]">
		<div>
			<p class="meta text-accent">Sobre mí</p>
			<h2 class="mt-4 text-[clamp(2.6rem,6vw,5rem)] leading-none font-semibold tracking-[-0.04em]">
				Hola, soy <span class="font-serif font-normal italic">Simon</span>.
			</h2>
			<div class="mt-8 space-y-5 text-xl leading-relaxed text-ink/80">
				{#each about.paragraphs as para, i (i)}
					<p>{para}</p>
				{/each}
			</div>
			<dl class="mt-10 grid gap-x-8 gap-y-3 font-mono text-sm sm:grid-cols-2">
				{#each about.facts as [k, v] (k)}
					<div class="border-t border-edge pt-3">
						<dt class="meta text-muted">{k}</dt>
						<dd class="mt-1">{v}</dd>
					</div>
				{/each}
			</dl>
		</div>

		<div class="relative min-h-[640px]">
			<figure class="card absolute top-4 right-0 w-[min(100%,440px)] rotate-[2.5deg] p-3 pb-4">
				<span class="tape -top-3 left-1/2 w-24 rotate-3"></span>
				<img src="/img/cs50x-certificado.webp" alt="Certificado de CS50x de Harvard a nombre de Simon Mersich, 2024" class="w-full" loading="lazy" />
				<figcaption class="mt-3 font-hand text-2xl">CS50x — Harvard, 2024</figcaption>
			</figure>
			<div class="absolute bottom-0 left-2 w-60 -rotate-3 bg-postit p-6 font-hand text-2xl leading-tight shadow-[0_10px_24px_rgb(0_0_0/0.1)]">
				<p class="text-3xl">reglas:</p>
				<p>1. una columna</p>
				<p>2. un acento</p>
				<p>3. cero ruido</p>
				<p>4. construir antes de presumir</p>
			</div>
		</div>
	</div>
</section>
