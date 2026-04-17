/**
 * Compute the SHA-256 hex digest of a File using the Web Crypto API.
 */
export async function hashFile(file: File): Promise<string> {
	const buffer = await file.arrayBuffer()
	const hashBuffer = await crypto.subtle.digest("SHA-256", buffer)
	const hashArray = Array.from(new Uint8Array(hashBuffer))
	return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("")
}

/**
 * Format a Unix timestamp (seconds) into a human-readable local date string.
 */
export function formatTimestamp(ts: number): string {
	return new Date(ts * 1000).toLocaleString("tr-TR", {
		day: "2-digit",
		month: "long",
		year: "numeric",
		hour: "2-digit",
		minute: "2-digit",
	})
}

/**
 * Shorten a Stellar address for display.
 */
export function shortenAddress(addr: string, pre = 6, suf = 4): string {
	if (addr.length <= pre + suf) return addr
	return `${addr.slice(0, pre)}…${addr.slice(-suf)}`
}
