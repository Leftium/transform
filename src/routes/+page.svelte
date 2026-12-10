<script lang="ts">
	import '../app.scss'

	import CopyButtonInput from '$lib/CopyButtonInput.svelte'
	import { onMount, tick } from 'svelte'
	import { relayHtmlToTsv } from '$lib/relayHtmlToTsv'
	import { fetchLiveRates, loadCachedRates, type Rates } from '$lib/rates'

	let rates: Rates | null = null
	let loadingRates = true
	let rateError: string | null = null

	async function refreshRates() {
		loadingRates = true
		rateError = null
		try {
			rates = await fetchLiveRates()
		} catch (err) {
			rateError = err instanceof Error ? err.message : 'Failed to fetch rates'
		} finally {
			loadingRates = false
		}
	}

	onMount(() => {
		rates = loadCachedRates()
		refreshRates()
	})

	// Bindings:
	let inputQuery: HTMLInputElement
	let query = ''

	let usdToKrwInput: CopyButtonInput
	let krwToUsdInput: CopyButtonInput
	let btcToSatInput: CopyButtonInput
	let usdToSatInput: CopyButtonInput
	let krwToSatInput: CopyButtonInput
	let copiedInput: CopyButtonInput | null = null

	const parseQuery = (q: string) => {
		const query = q.toUpperCase() // Normalize query.

		let value = parseFloat(query.replace(/[^0-9.]/g, ''))
		if (isNaN(value)) {
			value = 1
		}

		let unit = 'none'
		if (query.includes('$') || query.includes('USD')) {
			unit = 'USD'
		} else if (query.includes('BTC')) {
			unit = 'BTC'
		} else if (query.includes('원') || query.includes('₩') || query.includes('KRW')) {
			unit = 'krw'
		}

		return {
			value,
			unit,
		}
	}

	function nullHandler() {}

	function handleFocus(this: HTMLInputElement) {
		this.select()
	}

	function clearCopied() {
		copiedInput = null
	}

	async function handlePaste(event: ClipboardEvent) {
		copiedInput = null
		const clipboardText = event.clipboardData?.getData('text')

		if (clipboardText) {
			let text = relayHtmlToTsv(clipboardText)
			if (text) {
				inputQuery.value = 'TSV copied to clipboard!'
				parsedQuery = parseQuery(inputQuery.value)
			} else {
				inputQuery.value = clipboardText
				parsedQuery = parseQuery(clipboardText)

				await tick()
				switch (parsedQuery.unit) {
					case 'BTC':
						copiedInput = btcToSatInput
						break
					case 'USD':
						copiedInput = usdToSatInput
						break
					case 'krw':
						copiedInput = krwToSatInput
						break
				}
				text = copiedInput?.value || ''
			}
			if (text) {
				navigator.clipboard.writeText(text)
			}
		}
	}

	$: parsedQuery = parseQuery(query)
</script>

<svelte:body on:paste={handlePaste} on:copy={clearCopied} on:cut={clearCopied} />

<main class="container">
	<div>
		<input
			type="text"
			bind:this={inputQuery}
			bind:value={query}
			on:paste|preventDefault={nullHandler}
			on:focus={handleFocus}
			on:input={clearCopied}
		/>
	</div>

	<div><b>value:</b> {parsedQuery.value}</div>
	<div><b>unit:</b> {parsedQuery.unit}</div>

	<hr />

	<div>
		<CopyButtonInput
			bind:this={usdToKrwInput}
			label="USD&#8680;KRW"
			value={rates ? Math.round(parsedQuery.value * rates.krwPerUsd).toLocaleString() : '…'}
			copied={copiedInput === usdToKrwInput}
			onCopy={() => (copiedInput = usdToKrwInput)}
		/>
	</div>

	<div>
		<CopyButtonInput
			bind:this={krwToUsdInput}
			label="KRW&#8680;USD"
			value={rates ? (parsedQuery.value * rates.usdPerKrw).toLocaleString() : '…'}
			copied={copiedInput === krwToUsdInput}
			onCopy={() => (copiedInput = krwToUsdInput)}
		/>
	</div>

	<hr />

	<div>
		<CopyButtonInput
			bind:this={btcToSatInput}
			label="BTC&#8680;SAT"
			value={(parsedQuery.value * 100_000_000).toLocaleString()}
			copied={copiedInput === btcToSatInput}
			onCopy={() => (copiedInput = btcToSatInput)}
		/>
	</div>
	<div>
		<CopyButtonInput
			bind:this={usdToSatInput}
			label="USD&#8680;SAT"
			value={rates ? Math.round(parsedQuery.value * rates.satsPerUsd).toLocaleString() : '…'}
			copied={copiedInput === usdToSatInput}
			onCopy={() => (copiedInput = usdToSatInput)}
		/>
	</div>
	<div>
		<CopyButtonInput
			bind:this={krwToSatInput}
			label="KRW&#8680;SAT"
			value={rates ? (parsedQuery.value * rates.satsPerKrw).toLocaleString() : '…'}
			copied={copiedInput === krwToSatInput}
			onCopy={() => (copiedInput = krwToSatInput)}
		/>
	</div>

	<footer class="rates-status">
		<small>
			{#if loadingRates && !rates}
				Loading exchange rates…
			{:else if rateError && rates}
				Using cached rates ({new Date(rates.updatedAt).toLocaleString()}) — {rateError}.
			{:else if rateError}
				Could not load exchange rates: {rateError}.
			{:else if rates}
				Rates updated {new Date(rates.updatedAt).toLocaleString()}{loadingRates
					? ' (refreshing…)'
					: ''}
			{/if}
			{#if !loadingRates}
				<a href="#refresh" on:click|preventDefault={refreshRates}>Refresh</a>
			{/if}
		</small>
	</footer>
</main>

<style>
	main {
		margin: 1em auto;
	}

	.rates-status {
		margin-top: 1em;
		opacity: 0.75;
	}

	.rates-status a {
		margin-left: 0.5em;
	}
</style>
