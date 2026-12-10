<svelte:options accessors={true} />

<script lang="ts">
	import IconCopyToClipboard from '~icons/clarity/copy-to-clipboard-line'

	// Component props:
	export let label: string = ''
	export let value: string = ''
	export let copied: boolean = false
	export let onCopy: (() => void) | undefined = undefined

	function handleClickButton() {
		navigator.clipboard.writeText(value)
		onCopy?.()
	}

	function handleFocusInput(this: HTMLInputElement) {
		this.select()
	}

	function handleCopyInput(this: HTMLInputElement, event: ClipboardEvent) {
		if (
			this.value.length > 0 &&
			this.selectionStart === 0 &&
			this.selectionEnd === this.value.length
		) {
			event.stopPropagation()
			onCopy?.()
		}
	}
</script>

<div role="group">
	<button on:click={handleClickButton}>
		<IconCopyToClipboard style="vertical-align: -0.225em" />
		{label}
	</button>
	<div class="copied" hidden={!copied}>Copied!</div>
	<input type="text" {value} on:focus={handleFocusInput} on:copy={handleCopyInput} />
</div>

<style>
	button {
		min-width: 11em;
	}

	div[role='group'] {
		position: relative;
	}

	/* Place inside input right side, vertically centered */
	.copied {
		z-index: 1000;
		position: absolute;
		top: 50%;
		right: 0.5em;
		transform: translate(0, -50%);
		opacity: 50%;
	}
</style>
