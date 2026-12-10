export interface Rates {
	satsPerUsd: number
	satsPerKrw: number
	krwPerUsd: number
	usdPerKrw: number
	updatedAt: number
}

const STORAGE_KEY = 'transform:rates:v1'
const COINGECKO_URL =
	'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd,krw'

function isValidRates(value: unknown): value is Rates {
	if (!value || typeof value !== 'object') return false
	const r = value as Record<string, unknown>
	return (
		typeof r.satsPerUsd === 'number' &&
		Number.isFinite(r.satsPerUsd) &&
		r.satsPerUsd > 0 &&
		typeof r.satsPerKrw === 'number' &&
		Number.isFinite(r.satsPerKrw) &&
		r.satsPerKrw > 0 &&
		typeof r.krwPerUsd === 'number' &&
		Number.isFinite(r.krwPerUsd) &&
		r.krwPerUsd > 0 &&
		typeof r.usdPerKrw === 'number' &&
		Number.isFinite(r.usdPerKrw) &&
		r.usdPerKrw > 0 &&
		typeof r.updatedAt === 'number' &&
		Number.isFinite(r.updatedAt)
	)
}

export function loadCachedRates(): Rates | null {
	try {
		const raw = localStorage.getItem(STORAGE_KEY)
		if (!raw) return null
		const parsed: unknown = JSON.parse(raw)
		return isValidRates(parsed) ? parsed : null
	} catch {
		return null
	}
}

function saveCachedRates(rates: Rates): void {
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(rates))
	} catch {
		// Ignore storage quota / private-browsing errors
	}
}

export async function fetchLiveRates(): Promise<Rates> {
	const response = await fetch(COINGECKO_URL)
	if (!response.ok) {
		throw new Error(`CoinGecko returned HTTP ${response.status}`)
	}

	const json = await response.json()
	const usd = json?.bitcoin?.usd
	const krw = json?.bitcoin?.krw

	if (
		typeof usd !== 'number' ||
		!Number.isFinite(usd) ||
		usd <= 0 ||
		typeof krw !== 'number' ||
		!Number.isFinite(krw) ||
		krw <= 0
	) {
		throw new Error('Unexpected CoinGecko response format')
	}

	const rates: Rates = {
		satsPerUsd: 100_000_000 / usd,
		satsPerKrw: 100_000_000 / krw,
		krwPerUsd: krw / usd,
		usdPerKrw: usd / krw,
		updatedAt: Date.now(),
	}

	saveCachedRates(rates)
	return rates
}
