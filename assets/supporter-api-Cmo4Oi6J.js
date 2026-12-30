import { Xf as parseSupporterTier, up as isFields } from "./crest-icon-BnAYLYAk.js";
var OFFLINE_PACKS_PAYLOAD = {
	enabled: false,
	testMode: false,
	supporterCount: 0,
	packs: [
		{
			id: "wayfarer",
			name: "Wayfarer",
			priceCents: 500,
			currency: "usd",
			summary: "Be seen as someone who keeps the servers running.",
			perks: [
				"Wayfarer crest beside your name in the Hideout and in chat",
				"Beta mark on your crest for good, never sold after the beta",
				"Crest on your hero profile and forum posts",
				"Optional place on the Supporter Wall and Patrons' Stone in the Hideout"
			]
		},
		{
			id: "stormkeeper",
			name: "Stormkeeper",
			priceCents: 1500,
			currency: "usd",
			summary: "Bring the storm with you into the Hideout.",
			perks: [
				"Everything in Wayfarer, with the Stormkeeper crest",
				"Call the storm: an emote that brings lightning down beside you",
				"Storm-blue town portal, for you and for everyone who sees you arrive"
			]
		},
		{
			id: "warden",
			name: "Warden Patron",
			priceCents: 3500,
			currency: "usd",
			summary: "Leave your name in the Hideout itself.",
			perks: [
				"Everything in Stormkeeper, with the Warden Patron crest",
				"Storm aura around your hero in the Hideout",
				"Your name gilded at the top of the Patrons' Stone in the Hideout, if you like"
			]
		}
	],
	live: false
};
var TIMEOUT_MS = 1e4;
function str(source, key) {
	const value = source[key];
	return typeof value === "string" ? value : null;
}
function optionalInt(source, key) {
	const value = source[key];
	return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : null;
}
function int(source, key) {
	return optionalInt(source, key) ?? 0;
}
function readUpgradePrices(raw) {
	if (!isFields(raw)) return null;
	const wayfarer = optionalInt(raw, "wayfarer");
	const stormkeeper = optionalInt(raw, "stormkeeper");
	const warden = optionalInt(raw, "warden");
	if (wayfarer === null || stormkeeper === null || warden === null) return null;
	return {
		wayfarer,
		stormkeeper,
		warden
	};
}
function readOrderStatus(raw) {
	if (raw === "pending" || raw === "paid" || raw === "expired" || raw === "failed" || raw === "refunded") return raw;
	return "pending";
}
var ISO_CURRENCY_RE = /^[A-Za-z]{3}$/;
function readCurrency(raw) {
	const value = str(raw, "currency");
	if (value === null || !ISO_CURRENCY_RE.test(value)) return null;
	return value.toLowerCase();
}
function readPack(raw) {
	if (!isFields(raw)) return null;
	const id = parseSupporterTier(raw["id"]);
	const name = str(raw, "name");
	const currency = readCurrency(raw);
	const summary = str(raw, "summary");
	const priceCents = int(raw, "priceCents");
	const rawPerks = raw["perks"];
	if (id === null || name === null || currency === null || summary === null || priceCents <= 0 || !Array.isArray(rawPerks)) return null;
	return {
		id,
		name,
		priceCents,
		currency,
		summary,
		perks: rawPerks.filter((item) => typeof item === "string")
	};
}
function readWallEntry(raw) {
	if (!isFields(raw)) return null;
	const displayName = str(raw, "displayName");
	const tier = parseSupporterTier(raw["tier"]);
	const avatarSeed = str(raw, "avatarSeed");
	const since = str(raw, "since");
	if (displayName === null || tier === null || avatarSeed === null || since === null) return null;
	return {
		displayName,
		tier,
		avatarSeed,
		since
	};
}
function readOrder(raw) {
	if (!isFields(raw)) return null;
	const id = str(raw, "id");
	const packId = parseSupporterTier(raw["packId"]);
	const currency = readCurrency(raw);
	const createdAt = str(raw, "createdAt");
	if (id === null || packId === null || currency === null || createdAt === null) return null;
	return {
		id,
		packId,
		status: readOrderStatus(str(raw, "status")),
		amountCents: int(raw, "amountCents"),
		currency,
		createdAt,
		paidAt: str(raw, "paidAt")
	};
}
function readError(status, body) {
	if (isFields(body) && isFields(body["error"])) return {
		kind: "error",
		status,
		code: str(body["error"], "code") ?? "request_failed",
		message: str(body["error"], "message") ?? "Request could not be completed."
	};
	return {
		kind: "error",
		status,
		code: "request_failed",
		message: status === 0 ? "Could not reach the supporter server right now." : `Server answered ${status}.`
	};
}
function isSafeCheckoutUrl(url) {
	try {
		const parsed = new URL(url);
		return parsed.protocol === "https:" && parsed.hostname === "checkout.stripe.com" && parsed.username === "" && parsed.password === "";
	} catch {
		return false;
	}
}
async function callJson(fetchFn, url, init) {
	try {
		const response = await fetchFn(url, init);
		let body = null;
		try {
			body = await response.json();
		} catch {
			body = null;
		}
		return {
			status: response.status,
			body
		};
	} catch {
		return {
			status: 0,
			body: null
		};
	}
}
function formatPackPrice(cents, currency = "usd") {
	const digits = cents % 100 === 0 ? 0 : 2;
	const code = ISO_CURRENCY_RE.test(currency) ? currency.toUpperCase() : "USD";
	try {
		return new Intl.NumberFormat("en-US", {
			style: "currency",
			currency: code,
			minimumFractionDigits: digits
		}).format(cents / 100);
	} catch {
		return `$${(cents / 100).toFixed(digits)}`;
	}
}
function createSupporterApi(baseUrl, fetchFn = (url, init) => fetch(url, init)) {
	return {
		async packs(signal) {
			const res = await callJson(fetchFn, `${baseUrl}/v1/supporters/packs`, {
				method: "GET",
				signal: signal ?? AbortSignal.timeout(TIMEOUT_MS)
			});
			if (res.status !== 200 || !isFields(res.body)) return OFFLINE_PACKS_PAYLOAD;
			const rawPacks = res.body["packs"];
			const packs = Array.isArray(rawPacks) ? rawPacks.map(readPack).filter((item) => item !== null) : [];
			if (packs.length === 0) return OFFLINE_PACKS_PAYLOAD;
			return {
				enabled: res.body["enabled"] === true,
				testMode: res.body["testMode"] === true,
				supporterCount: int(res.body, "supporterCount"),
				packs,
				live: true
			};
		},
		async wall(limit = 100, signal) {
			const res = await callJson(fetchFn, `${baseUrl}/v1/supporters/wall?limit=${encodeURIComponent(String(limit))}`, {
				method: "GET",
				signal: signal ?? AbortSignal.timeout(TIMEOUT_MS)
			});
			if (res.status !== 200 || !isFields(res.body)) return {
				supporters: [],
				totalSupporters: 0,
				live: false
			};
			const raw = res.body["supporters"];
			return {
				supporters: Array.isArray(raw) ? raw.map(readWallEntry).filter((item) => item !== null) : [],
				totalSupporters: int(res.body, "totalSupporters"),
				live: true
			};
		},
		async me(token, signal) {
			const res = await callJson(fetchFn, `${baseUrl}/v1/supporters/me`, {
				method: "GET",
				headers: { Authorization: `Bearer ${token}` },
				signal: signal ?? AbortSignal.timeout(TIMEOUT_MS)
			});
			if (res.status !== 200 || !isFields(res.body)) return readError(res.status, res.body);
			const rawOrders = res.body["orders"];
			const orders = Array.isArray(rawOrders) ? rawOrders.map(readOrder).filter((item) => item !== null) : [];
			return {
				kind: "ok",
				highestTier: parseSupporterTier(res.body["highestTier"]),
				showOnWall: res.body["showOnWall"] === true,
				wallName: str(res.body, "wallName"),
				canCheckout: res.body["canCheckout"] === true,
				orders,
				paidCents: optionalInt(res.body, "paidCents"),
				upgradePrices: readUpgradePrices(res.body["upgradePrices"])
			};
		},
		async updatePreferences(input) {
			const res = await callJson(fetchFn, `${baseUrl}/v1/supporters/me`, {
				method: "PATCH",
				headers: {
					Authorization: `Bearer ${input.token}`,
					"Content-Type": "application/json"
				},
				body: JSON.stringify({
					showOnWall: input.showOnWall,
					wallName: input.wallName
				}),
				signal: AbortSignal.timeout(TIMEOUT_MS)
			});
			if (res.status !== 200 || !isFields(res.body)) return readError(res.status, res.body);
			return {
				kind: "ok",
				highestTier: parseSupporterTier(res.body["highestTier"]),
				showOnWall: res.body["showOnWall"] === true,
				wallName: str(res.body, "wallName")
			};
		},
		async startCheckout(input) {
			const res = await callJson(fetchFn, `${baseUrl}/v1/supporters/checkout`, {
				method: "POST",
				headers: {
					Authorization: `Bearer ${input.token}`,
					"Content-Type": "application/json"
				},
				body: JSON.stringify({ packId: input.packId }),
				signal: AbortSignal.timeout(TIMEOUT_MS)
			});
			if (res.status !== 201 || !isFields(res.body)) return readError(res.status, res.body);
			const orderId = str(res.body, "orderId");
			const sessionId = str(res.body, "sessionId");
			const url = str(res.body, "url");
			if (orderId === null || sessionId === null || url === null || !isSafeCheckoutUrl(url)) return {
				kind: "error",
				status: res.status,
				code: "invalid_checkout",
				message: "Stripe returned an invalid checkout link."
			};
			return {
				kind: "ok",
				orderId,
				sessionId,
				url
			};
		},
		async confirmSession(input) {
			const res = await callJson(fetchFn, `${baseUrl}/v1/supporters/confirm`, {
				method: "POST",
				headers: {
					Authorization: `Bearer ${input.token}`,
					"Content-Type": "application/json"
				},
				body: JSON.stringify({ sessionId: input.sessionId }),
				signal: AbortSignal.timeout(TIMEOUT_MS)
			});
			if (res.status !== 200 || !isFields(res.body)) return readError(res.status, res.body);
			const order = readOrder(res.body["order"]);
			if (order === null) return {
				kind: "error",
				status: res.status,
				code: "invalid_confirm",
				message: "Could not read the confirmed supporter order."
			};
			return {
				kind: "ok",
				order,
				highestTier: parseSupporterTier(res.body["highestTier"])
			};
		}
	};
}
export { isSafeCheckoutUrl as i, createSupporterApi as n, formatPackPrice as r, OFFLINE_PACKS_PAYLOAD as t };
