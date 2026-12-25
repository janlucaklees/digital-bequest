<script lang="ts">
	import { drawQrCode } from '../lib/qr-code';

	let { data, drawn = $bindable(false) }: { data: string; drawn?: boolean } = $props();

	let canvas = $state<HTMLCanvasElement | undefined>(undefined);

	$effect(() => {
		if (canvas) drawn = drawQrCode(canvas, data);
	});
</script>

<canvas bind:this={canvas}></canvas>

<style>
	canvas {
		width: auto !important;
		height: auto !important;

		min-width: 60%;
		max-width: 80%;

		aspect-ratio: 1 / 1;
	}
</style>
