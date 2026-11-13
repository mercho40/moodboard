<script lang="ts">
	import { onMount } from 'svelte';
	import Nav from '#lib/components/Nav.svelte';
	import Intro from '#lib/components/Intro.svelte';
	import Projects from '#lib/components/Projects.svelte';
	import IceWalk from '#lib/components/IceWalk.svelte';
	import About from '#lib/components/About.svelte';
	import Contact from '#lib/components/Contact.svelte';

	let stage: { easterEgg: () => void } | undefined;
	let egg = $state(0);

	onMount(() => {
		console.log('%c¿buscás algo? probá escribir dos letras… (pista: Graduation)', 'color:#c4532f');
		let typed = '';
		const onKey = (e: KeyboardEvent) => {
			const el = e.target instanceof Element ? e.target : null;
			if (el?.closest('input, textarea, [contenteditable]') || e.key.length !== 1) return;
			typed = (typed + e.key.toLowerCase()).slice(-2);
			if (typed === 'ye') {
				typed = '';
				stage?.easterEgg();
				egg++;
			}
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	});
</script>

<svelte:head>
	<title>Simon Mersich — construyo cosas que piensan</title>
	<meta
		name="description"
		content="Portfolio de Simon Mersich, 17 años, Buenos Aires. C3PO (un robot humanoide controlado por Claude), IceWalk (NASA Space Apps 2026), RestoMan y más."
	/>
</svelte:head>

<div id="top"></div>
<Nav />
<main>
	<Intro onstage={(api: { easterEgg: () => void }) => (stage = api)} />
	<Projects />
	<IceWalk />
	<About />
</main>
<Contact />

{#key egg}
	{#if egg > 0}
		<div class="pointer-events-none fixed inset-0 z-[60] overflow-hidden" aria-live="polite">
			<img src="/img/cd.webp" alt="" class="egg-cd absolute w-48" />
			<p class="egg-toast meta absolute bottom-8 left-1/2 -translate-x-1/2 rounded-full bg-[#7a0006] px-5 py-2.5 text-white">
				Graduation — dic 2026
			</p>
		</div>
	{/if}
{/key}

<style>
	.egg-cd {
		top: 30%;
		left: -16rem;
		animation: fly 2.6s cubic-bezier(0.3, 0.1, 0.3, 1) forwards;
	}
	@keyframes fly {
		to {
			transform: translate(calc(100vw + 32rem), -12vh) rotate(720deg);
		}
	}
	.egg-toast {
		opacity: 0;
		animation: toast 5s ease forwards;
	}
	@keyframes toast {
		10%,
		80% {
			opacity: 1;
		}
		100% {
			opacity: 0;
		}
	}
</style>
