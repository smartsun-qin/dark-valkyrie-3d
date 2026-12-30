import { A as readSession, M as succeeded, O as headers, T as exchange, up as isFields, w as errorCodeOf } from "./crest-icon-BnAYLYAk.js";
// src/backend/device-api.ts
var DEVICE_API = {
	codePattern: /^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/,
	minIntervalMs: 1e3,
	maxIntervalMs: 1e4,
	maxLifetimeMs: 18e5
};
var MS_PER_SECOND = 1e3;
function ok(answer) {
	return answer.status >= 200 && answer.status < 300;
}
var SECRET_PATTERN = /^[A-Za-z0-9_-]{16,128}$/;
function readDeviceCode(value) {
	if (!isFields(value)) return null;
	const { code, secret, expiresInSeconds, intervalSeconds } = value;
	if (typeof code !== "string" || !DEVICE_API.codePattern.test(code)) return null;
	if (typeof secret !== "string" || !SECRET_PATTERN.test(secret)) return null;
	if (typeof expiresInSeconds !== "number" || typeof intervalSeconds !== "number" || !Number.isFinite(expiresInSeconds) || !Number.isFinite(intervalSeconds)) return null;
	const expiresInMs = Math.min(DEVICE_API.maxLifetimeMs, expiresInSeconds * MS_PER_SECOND);
	const intervalMs = Math.min(DEVICE_API.maxIntervalMs, Math.max(DEVICE_API.minIntervalMs, intervalSeconds * MS_PER_SECOND));
	return expiresInMs > 0 ? {
		code,
		secret,
		expiresInMs,
		intervalMs
	} : null;
}
function normaliseTypedCode(value) {
	const bare = value.toUpperCase().replace(/[\s-]/g, "");
	const shown = `${bare.slice(0, 4)}-${bare.slice(4)}`;
	return DEVICE_API.codePattern.test(shown) ? shown : null;
}
function readPoll(answer) {
	const body = answer.body;
	if (!isFields(body)) return { kind: "retry" };
	if (body["status"] === "pending") return { kind: "pending" };
	if (body["status"] !== "approved") return { kind: "retry" };
	const session = readSession(body);
	return session === null ? { kind: "retry" } : {
		kind: "approved",
		session
	};
}
function createDeviceApi(baseUrl, fetchFn) {
	return {
		async start(token, signal) {
			const answer = await exchange(fetchFn, `${baseUrl}/v1/auth/device/start`, {
				method: "POST",
				headers: headers(token),
				signal
			});
			const device = succeeded(answer) ? readDeviceCode(answer.body) : null;
			return device === null ? { kind: "unavailable" } : {
				kind: "ok",
				device
			};
		},
		async approve(token, code, signal) {
			const answer = await exchange(fetchFn, `${baseUrl}/v1/auth/device/approve`, {
				method: "POST",
				headers: headers(token),
				body: JSON.stringify({ code }),
				signal
			});
			if (answer === null) return "failed";
			if (ok(answer)) return "approved";
			const reason = errorCodeOf(answer.body);
			if (reason === "sign_in_first") return "sign-in-first";
			if (reason === "code_expired" || answer.status === 400) return "expired";
			return "failed";
		},
		async poll(token, secret, signal) {
			const answer = await exchange(fetchFn, `${baseUrl}/v1/auth/device/poll`, {
				method: "POST",
				headers: headers(token),
				body: JSON.stringify({ secret }),
				signal
			});
			if (answer === null) return { kind: "retry" };
			if (ok(answer)) return readPoll(answer);
			if (answer.status === 410 || answer.status === 400 || answer.status === 401 || answer.status === 404) return { kind: "expired" };
			return { kind: "retry" };
		}
	};
}
export { normaliseTypedCode as n, createDeviceApi as t };
