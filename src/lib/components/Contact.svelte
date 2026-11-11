<script lang="ts">
	import { site, credits } from '#lib/content.ts';
</script>

<footer id="contacto" class="bg-void px-6 pt-32 pb-12 text-white sm:px-12">
	<div class="mx-auto max-w-6xl">
		<p class="font-serif text-[clamp(3rem,9vw,8rem)] leading-none italic">hablemos.</p>
		<a
			href="mailto:{site.email}"
			class="mt-8 inline-block text-[clamp(1.6rem,4vw,3rem)] font-semibold tracking-[-0.03em] text-sky decoration-2 underline-offset-8 hover:underline"
		>
			{site.email}
		</a>
		<ul class="meta mt-10 flex flex-wrap gap-x-8 gap-y-3 text-white/70">
			{#each site.links as l (l.href)}
				<li><a href={l.href} class="hover:text-white">{l.label} ↗</a></li>
			{/each}
		</ul>

		<div class="mt-28 flex flex-col justify-between gap-8 border-t border-white/10 pt-8 sm:flex-row">
			<ul class="space-y-1.5 font-mono text-[11px] tracking-wide text-white/40">
				{#each credits as c (c)}
					<li>{c}</li>
				{/each}
			</ul>
			<p class="-rotate-2 self-end font-hand text-3xl text-white/60">hecho en Buenos Aires · 2026</p>
		</div>
	</div>
</footer>
