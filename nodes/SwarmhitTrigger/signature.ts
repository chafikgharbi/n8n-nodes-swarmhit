import { createHmac, timingSafeEqual } from 'crypto';

/** Whether `signature` is the hex HMAC-SHA256 of the raw body, keyed by the webhook's secret. */
export function isValidSignature(rawBody: Buffer, signature: unknown, secret: unknown): boolean {
	if (typeof signature !== 'string' || typeof secret !== 'string' || !secret) return false;
	const expected = Buffer.from(createHmac('sha256', secret).update(rawBody).digest('hex'));
	const received = Buffer.from(signature);
	return received.length === expected.length && timingSafeEqual(received, expected);
}
