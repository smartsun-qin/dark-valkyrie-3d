import { Yf as parseSupporterTier, a as createBrowserStore, d as createTurnstileGate, f as loadTurnstile, i as serializeSyncRecord, lp as isFields, n as SYNC_KEY, p as loadGoogleIdentity, r as parseSyncRecord, s as SAVE_KEY, t as createCrestIcon, v as createBrowserTimers, yp as readServerUrl } from "./crest-icon-Bk1EVhFd.js";
var PIXEL_AVATAR_PALETTE = [
	"#0c121b",
	"#7fd4ff",
	"#e8b866",
	"#38bdf8",
	"#c4b5fd"
];
var GUEST_AVATAR_SEED = "the-lost-storm-guest";
function hashString(input) {
	let hash = 2166136261;
	for (let index = 0; index < input.length; index += 1) {
		hash ^= input.charCodeAt(index);
		hash = Math.imul(hash, 16777619);
	}
	return hash >>> 0;
}
function mulberry32(initial) {
	let seed = initial;
	return () => {
		seed |= 0;
		seed = seed + 1831565813 | 0;
		let mixed = Math.imul(seed ^ seed >>> 15, 1 | seed);
		mixed = mixed + Math.imul(mixed ^ mixed >>> 7, 61 | mixed) ^ mixed;
		return ((mixed ^ mixed >>> 14) >>> 0) / 4294967296;
	};
}
function generatePixelAvatarGrid(seed) {
	const rng = mulberry32(hashString(seed));
	const cells = Array.from({ length: 49 }, () => 0);
	const half = Math.ceil(7 / 2);
	const accents = PIXEL_AVATAR_PALETTE.length - 1;
	for (let y = 0; y < 7; y += 1) for (let x = 0; x < half; x += 1) {
		const colorIndex = rng() < .42 ? 0 : 1 + Math.floor(rng() * accents);
		cells[y * 7 + x] = colorIndex;
		cells[y * 7 + (6 - x)] = colorIndex;
	}
	return cells;
}
var SVG_NS = "http://www.w3.org/2000/svg";
function createPixelAvatarSvg(seed, size, className = "site-pixel-avatar") {
	const svg = document.createElementNS(SVG_NS, "svg");
	svg.setAttribute("viewBox", "0 0 100 100");
	svg.setAttribute("width", String(size));
	svg.setAttribute("height", String(size));
	svg.setAttribute("role", "img");
	svg.setAttribute("aria-hidden", "true");
	svg.setAttribute("class", className);
	const bg = document.createElementNS(SVG_NS, "rect");
	bg.setAttribute("x", "0");
	bg.setAttribute("y", "0");
	bg.setAttribute("width", "100");
	bg.setAttribute("height", "100");
	bg.setAttribute("fill", PIXEL_AVATAR_PALETTE[0] ?? "#0c121b");
	svg.append(bg);
	const cells = generatePixelAvatarGrid(seed);
	const cellSize = 100 / 7;
	cells.forEach((colorIndex, index) => {
		if (colorIndex === 0) return;
		const fill = PIXEL_AVATAR_PALETTE[colorIndex];
		if (fill === void 0) return;
		const rect = document.createElementNS(SVG_NS, "rect");
		rect.setAttribute("x", String(index % 7 * cellSize));
		rect.setAttribute("y", String(Math.floor(index / 7) * cellSize));
		rect.setAttribute("width", String(14.435714285714287));
		rect.setAttribute("height", String(14.435714285714287));
		rect.setAttribute("fill", fill);
		svg.append(rect);
	});
	return svg;
}
// src/site/sign-in-modal.ts
function createEl(tag, className = "", text = "") {
	const el = document.createElement(tag);
	if (className !== "") el.className = className;
	if (text !== "") el.textContent = text;
	return el;
}
function createSiteSignInModal(auth, mount) {
	const backdrop = createEl("div", "site-auth-backdrop");
	backdrop.hidden = true;
	backdrop.setAttribute("role", "dialog");
	backdrop.setAttribute("aria-modal", "true");
	backdrop.setAttribute("aria-label", "Sign in to The Lost Storm");
	const card = createEl("div", "site-auth-card");
	const top = createEl("div", "site-auth-top");
	const heading = createEl("h2", "", "Sign in");
	const closeBtn = createEl("button", "site-auth-close", "×");
	closeBtn.type = "button";
	closeBtn.setAttribute("aria-label", "Close sign in");
	top.append(heading, closeBtn);
	const lead = createEl("p", "site-auth-lead", "Sign in with the same Google or email account you use in-game to view your characters, inspect skill trees, and post in the forums.");
	const googleBtn = createEl("button", "site-auth-google", "Continue with Google");
	googleBtn.type = "button";
	const divider = createEl("div", "site-auth-or", "or email code");
	const emailForm = createEl("form", "site-auth-form");
	const emailLabel = createEl("label", "site-auth-label", "Email address");
	const emailInput = createEl("input", "site-auth-input");
	emailInput.type = "email";
	emailInput.autocomplete = "email";
	emailInput.placeholder = "you@example.com";
	emailInput.required = true;
	emailLabel.append(emailInput);
	const turnstileMount = createEl("div", "site-auth-turnstile");
	const sendBtn = createEl("button", "site-auth-submit", "Send sign-in code");
	sendBtn.type = "submit";
	emailForm.append(emailLabel, turnstileMount, sendBtn);
	const codeForm = createEl("form", "site-auth-form");
	codeForm.hidden = true;
	const codeLabel = createEl("label", "site-auth-label", "6-digit code from your inbox");
	const codeInput = createEl("input", "site-auth-input");
	codeInput.type = "text";
	codeInput.inputMode = "numeric";
	codeInput.autocomplete = "one-time-code";
	codeInput.placeholder = "123456";
	codeInput.maxLength = 12;
	codeInput.required = true;
	codeLabel.append(codeInput);
	const verifyBtn = createEl("button", "site-auth-submit", "Verify and sign in");
	verifyBtn.type = "submit";
	codeForm.append(codeLabel, verifyBtn);
	const note = createEl("p", "site-auth-note");
	note.hidden = true;
	card.append(top, lead, googleBtn, divider, emailForm, codeForm, note);
	backdrop.append(card);
	mount.append(backdrop);
	let busy = false;
	let pendingEmail = "";
	let turnstileGate = null;
	let turnstileSiteKey = null;
	let turnstilePromise = null;
	const showNote = (message, isError) => {
		note.textContent = message;
		note.className = isError ? "site-auth-note error" : "site-auth-note";
		note.hidden = message === "";
	};
	const setBusy = (next) => {
		busy = next;
		googleBtn.disabled = next;
		sendBtn.disabled = next;
		verifyBtn.disabled = next;
	};
	const ensureTurnstile = (siteKey) => {
		if (turnstileGate !== null && turnstileSiteKey === siteKey) return Promise.resolve(turnstileGate);
		if (turnstilePromise !== null && turnstileSiteKey === siteKey) return turnstilePromise;
		turnstileSiteKey = siteKey;
		const pending = (async () => {
			turnstileMount.replaceChildren();
			const api = await loadTurnstile();
			if (api === null) {
				if (turnstileSiteKey === siteKey) turnstilePromise = null;
				return null;
			}
			if (turnstileSiteKey !== siteKey) return null;
			turnstileGate = createTurnstileGate({
				api,
				mount: turnstileMount,
				siteKey,
				timers: createBrowserTimers(),
				onInteractive: () => void 0
			});
			return turnstileGate;
		})();
		turnstilePromise = pending;
		return pending;
	};
	const syncProviders = (state) => {
		const hasGoogle = state.providers.googleClientId !== null;
		const hasEmail = state.providers.emailSiteKey !== null;
		googleBtn.hidden = !hasGoogle;
		emailForm.hidden = !hasEmail || pendingEmail !== "";
		codeForm.hidden = !hasEmail || pendingEmail === "";
		divider.hidden = !(hasGoogle && hasEmail);
		if (hasGoogle || hasEmail) {
			if (note.className === "site-auth-note error" || state.status === "ready") showNote("", false);
			return;
		}
		if (state.status === "loading") showNote("Checking sign-in providers...", false);
		else if (state.status === "offline") showNote("Sign-in server is not reachable right now.", true);
		else showNote("Sign-in providers are not configured on this server.", true);
	};
	const close = () => {
		backdrop.hidden = true;
		showNote("", false);
	};
	const open = () => {
		pendingEmail = "";
		codeInput.value = "";
		showNote("", false);
		const state = auth.snapshot();
		syncProviders(state);
		backdrop.hidden = false;
		if (state.providers.emailSiteKey !== null) ensureTurnstile(state.providers.emailSiteKey);
		if (googleBtn.hidden === false) googleBtn.focus();
		else if (emailForm.hidden === false) emailInput.focus();
		else closeBtn.focus();
	};
	closeBtn.addEventListener("click", close);
	backdrop.addEventListener("click", (event) => {
		if (event.target === backdrop) close();
	});
	document.addEventListener("keydown", (event) => {
		if (backdrop.hidden === false && event.key === "Escape") close();
	});
	googleBtn.addEventListener("click", () => {
		if (busy) return;
		const clientId = auth.snapshot().providers.googleClientId;
		if (clientId === null) {
			showNote("Google sign-in is not available right now.", true);
			return;
		}
		setBusy(true);
		showNote("Opening Google sign-in...", false);
		(async () => {
			const identity = await loadGoogleIdentity();
			if (identity === null) {
				setBusy(false);
				showNote("Google sign-in could not load. Check your connection and try again.", true);
				return;
			}
			identity.start({
				clientId,
				onToken: (accessToken) => {
					showNote("Finishing sign-in...", false);
					(async () => {
						const ok = await auth.signInWithGoogleToken(accessToken);
						setBusy(false);
						if (ok) close();
						else showNote("Sign-in could not be confirmed. Try again.", true);
					})();
				},
				onEnd: (end) => {
					setBusy(false);
					if (end === "closed") showNote("", false);
					else if (end === "blocked") showNote("Your browser blocked the Google pop-up. Allow pop-ups for this site and try again.", true);
					else showNote("Google sign-in did not complete. Try again.", true);
				}
			}).ask();
		})();
	});
	emailForm.addEventListener("submit", (event) => {
		event.preventDefault();
		if (busy) return;
		const email = emailInput.value.trim();
		const siteKey = auth.snapshot().providers.emailSiteKey;
		if (email === "" || siteKey === null) return;
		setBusy(true);
		showNote("Verifying check and sending code...", false);
		(async () => {
			const gate = await ensureTurnstile(siteKey);
			const token = gate === null ? null : await gate.token();
			if (token === null) {
				setBusy(false);
				showNote("Human check did not finish. Try again in a moment.", true);
				return;
			}
			const result = await auth.startEmail(email, token);
			gate?.spend();
			setBusy(false);
			switch (result.kind) {
				case "sent":
					pendingEmail = email;
					emailForm.hidden = true;
					codeForm.hidden = false;
					showNote(`We sent a 6-digit code to ${email}.`, false);
					codeInput.focus();
					break;
				case "invalid-email":
					showNote("Enter a valid email address.", true);
					break;
				case "bot-check":
					showNote("The check expired. Try again.", true);
					break;
				case "wait":
					showNote("Too many attempts. Wait a minute and try again.", true);
					break;
				case "failed": showNote("Could not send the code right now. Try again shortly.", true);
			}
		})();
	});
	codeForm.addEventListener("submit", (event) => {
		event.preventDefault();
		if (busy || pendingEmail === "") return;
		const code = codeInput.value.replaceAll(/\s+/g, "");
		if (code === "") return;
		setBusy(true);
		showNote("Checking code...", false);
		(async () => {
			const result = await auth.verifyEmail(pendingEmail, code);
			setBusy(false);
			switch (result.kind) {
				case "ok":
					close();
					break;
				case "wrong":
					showNote(`That code did not match (${result.attemptsLeft} attempts left).`, true);
					break;
				case "expired":
					pendingEmail = "";
					emailForm.hidden = false;
					codeForm.hidden = true;
					showNote("That code expired. Request a fresh code.", true);
					break;
				case "locked":
					pendingEmail = "";
					emailForm.hidden = false;
					codeForm.hidden = true;
					showNote("Too many wrong codes. Request a fresh code.", true);
					break;
				case "wait":
					showNote("Too many attempts. Wait a minute and try again.", true);
					break;
				case "failed": showNote("Could not verify the code right now. Try again.", true);
			}
		})();
	});
	auth.subscribe((state) => {
		if (backdrop.hidden === false) syncProviders(state);
		if (state.signedIn && backdrop.hidden === false) close();
	});
	return { open };
}
// src/site/site-auth-cache.ts
var SITE_AUTH_CACHE_KEY = "tls_site_auth_cache_v1";
var CACHE_VERSION = 1;
var MAX_CACHED_CHARACTERS = 12;
function str(source, key) {
	const value = source[key];
	return typeof value === "string" && value.trim() !== "" ? value.trim() : null;
}
function readKind$1(value) {
	if (value === "google" || value === "email") return value;
	return null;
}
function readCachedCharacters(raw) {
	if (!Array.isArray(raw)) return [];
	const list = [];
	for (const item of raw) {
		if (list.length >= MAX_CACHED_CHARACTERS || !isFields(item)) continue;
		const id = str(item, "id");
		const name = str(item, "name");
		const level = item["level"];
		if (id === null || name === null || typeof level !== "number" || !Number.isSafeInteger(level) || level < 1) continue;
		list.push({
			id,
			name,
			hero: str(item, "hero"),
			level,
			furthest: str(item, "furthest") ?? ""
		});
	}
	return list;
}
function parseSiteAuthCache(raw, expectedServerUrl, expectedAccountId) {
	if (raw === null || raw === "") return null;
	let parsed;
	try {
		parsed = JSON.parse(raw);
	} catch {
		return null;
	}
	if (!isFields(parsed) || parsed["version"] !== CACHE_VERSION) return null;
	const serverUrl = str(parsed, "serverUrl");
	const accountId = str(parsed, "accountId");
	const kind = readKind$1(parsed["kind"]);
	const displayName = str(parsed, "displayName");
	const pixelSeed = str(parsed, "pixelSeed");
	if (serverUrl !== expectedServerUrl || accountId !== expectedAccountId || kind === null || displayName === null || pixelSeed === null) return null;
	return {
		version: 1,
		serverUrl,
		accountId,
		kind,
		displayName,
		username: str(parsed, "username"),
		supporterTier: parseSupporterTier(parsed["supporterTier"]),
		pixelSeed,
		characters: readCachedCharacters(parsed["characters"])
	};
}
function readSiteAuthCache(store, serverUrl, accountId) {
	return parseSiteAuthCache(store.read(SITE_AUTH_CACHE_KEY), serverUrl, accountId);
}
function writeSiteAuthCache(store, entry) {
	const payload = {
		version: 1,
		serverUrl: entry.serverUrl,
		accountId: entry.accountId,
		kind: entry.kind,
		displayName: entry.displayName,
		username: entry.username,
		supporterTier: entry.supporterTier,
		pixelSeed: entry.pixelSeed,
		characters: entry.characters.slice(0, MAX_CACHED_CHARACTERS)
	};
	store.write(SITE_AUTH_CACHE_KEY, JSON.stringify(payload));
}
function clearSiteAuthCache(store) {
	store.remove(SITE_AUTH_CACHE_KEY);
}
// src/site/site-auth.ts
var TIMEOUT_MS = 8e3;
var SIGN_IN_TIMEOUT_MS = 25e3;
var NO_PROVIDERS = {
	googleClientId: null,
	emailSiteKey: null
};
function textField(source, key) {
	const value = source[key];
	return typeof value === "string" && value.trim() !== "" ? value.trim() : null;
}
function intField(source, key) {
	const value = source[key];
	return typeof value === "number" && Number.isSafeInteger(value) ? value : null;
}
function readProviders(raw) {
	if (!isFields(raw)) return NO_PROVIDERS;
	const google = raw["google"];
	const email = raw["email"];
	return {
		googleClientId: isFields(google) ? textField(google, "clientId") : null,
		emailSiteKey: isFields(email) ? textField(email, "turnstileSiteKey") : null
	};
}
function readKind(value) {
	if (value === "guest" || value === "google" || value === "email") return value;
	return null;
}
function readCharacters(raw) {
	if (!isFields(raw) || !Array.isArray(raw["characters"])) return {
		characters: [],
		username: null
	};
	const characters = [];
	for (const item of raw["characters"]) {
		if (!isFields(item)) continue;
		const id = textField(item, "id");
		const name = textField(item, "name");
		const level = intField(item, "level");
		if (id === null || name === null || level === null || level < 1) continue;
		characters.push({
			id,
			name,
			hero: textField(item, "hero"),
			level,
			furthest: textField(item, "furthest") ?? ""
		});
	}
	return {
		characters,
		username: textField(raw, "username")
	};
}
async function readJson(fetchFn, url, init) {
	try {
		const response = await fetchFn(url, init);
		const retry = response.headers.get("retry-after");
		const retrySeconds = retry !== null && /^\d+$/.test(retry) ? Number(retry) : -1;
		let body = null;
		try {
			body = await response.json();
		} catch {
			body = null;
		}
		return {
			status: response.status,
			retryAfterMs: retrySeconds >= 0 ? retrySeconds * 1e3 : null,
			body
		};
	} catch {
		return null;
	}
}
function errorCode(body) {
	if (!isFields(body)) return "";
	const error = body["error"];
	return isFields(error) ? textField(error, "code") ?? "" : "";
}
function authHeaders(token) {
	return {
		Authorization: `Bearer ${token}`,
		"Content-Type": "application/json"
	};
}
function createSiteAuth(rawServerUrl, store = createBrowserStore(), fetchFn = (url, init) => fetch(url, init)) {
	const parsed = readServerUrl(rawServerUrl);
	const serverUrl = parsed.kind === "ok" ? parsed.url : null;
	const listeners = /* @__PURE__ */ new Set();
	const initialRecord = serverUrl === null ? null : parseSyncRecord(store.read(SYNC_KEY), serverUrl);
	const initialCache = serverUrl !== null && initialRecord !== null ? readSiteAuthCache(store, serverUrl, initialRecord.accountId) : null;
	let state = initialCache !== null && initialRecord !== null ? {
		status: "loading",
		probing: true,
		serverUrl,
		signedIn: true,
		kind: initialCache.kind,
		accountId: initialCache.accountId,
		token: initialRecord.token,
		displayName: initialCache.displayName,
		username: initialCache.username,
		supporterTier: initialCache.supporterTier,
		pixelSeed: initialCache.pixelSeed,
		characters: initialCache.characters,
		providers: NO_PROVIDERS
	} : {
		status: serverUrl === null ? "offline" : "loading",
		probing: initialRecord !== null,
		serverUrl,
		signedIn: false,
		kind: "guest",
		accountId: initialRecord?.accountId ?? null,
		token: initialRecord?.token ?? null,
		displayName: "Guest",
		username: null,
		supporterTier: null,
		pixelSeed: initialRecord !== null ? initialRecord.accountId : GUEST_AVATAR_SEED,
		characters: [],
		providers: NO_PROVIDERS
	};
	const emit = (next) => {
		state = next;
		for (const listener of listeners) listener(state);
		return state;
	};
	const heldRecord = () => serverUrl === null ? null : parseSyncRecord(store.read(SYNC_KEY), serverUrl);
	let tokenExpired = false;
	const ensureGuestRecord = async () => {
		if (serverUrl === null) return null;
		const existing = heldRecord();
		if (existing !== null && !tokenExpired) return existing;
		const created = await readJson(fetchFn, `${serverUrl}/v1/guest`, {
			method: "POST",
			signal: AbortSignal.timeout(TIMEOUT_MS)
		});
		if (created === null || created.status < 200 || created.status >= 300 || !isFields(created.body)) return null;
		const accountId = textField(created.body, "accountId");
		const token = textField(created.body, "token");
		if (accountId === null || token === null) return null;
		const record = {
			serverUrl,
			accountId,
			token,
			revision: 0,
			updatedAt: null,
			savedAt: existing !== null && existing.pending ? existing.savedAt : null,
			pending: existing?.pending ?? false,
			overwriteCloud: existing?.overwriteCloud ?? false
		};
		tokenExpired = false;
		store.write(SYNC_KEY, serializeSyncRecord(record));
		return record;
	};
	const adoptSession = (held, body) => {
		if (!isFields(body)) return false;
		const accountId = textField(body, "accountId");
		const token = textField(body, "token");
		if (accountId === null || token === null) return false;
		const next = accountId === held.accountId ? {
			...held,
			token
		} : {
			serverUrl: held.serverUrl,
			accountId,
			token,
			revision: 0,
			updatedAt: null,
			savedAt: held.pending ? held.savedAt : null,
			pending: held.pending,
			overwriteCloud: false
		};
		return store.write(SYNC_KEY, serializeSyncRecord(next));
	};
	let refreshSeq = 0;
	const refresh = async () => {
		const seq = ++refreshSeq;
		if (serverUrl === null) return emit({
			...state,
			status: "offline",
			probing: false
		});
		const providersRes = await readJson(fetchFn, `${serverUrl}/v1/auth/providers`, {
			method: "GET",
			signal: AbortSignal.timeout(TIMEOUT_MS)
		});
		if (seq !== refreshSeq) return state;
		const providers = providersRes !== null && providersRes.status === 200 ? readProviders(providersRes.body) : NO_PROVIDERS;
		const record = heldRecord();
		if (record === null) {
			clearSiteAuthCache(store);
			return emit({
				status: providersRes === null ? "offline" : "ready",
				probing: false,
				serverUrl,
				signedIn: false,
				kind: "guest",
				accountId: null,
				token: null,
				displayName: "Guest",
				username: null,
				supporterTier: null,
				pixelSeed: GUEST_AVATAR_SEED,
				characters: [],
				providers
			});
		}
		const [meRes, charsRes] = await Promise.all([readJson(fetchFn, `${serverUrl}/v1/me`, {
			method: "GET",
			headers: { Authorization: `Bearer ${record.token}` },
			signal: AbortSignal.timeout(TIMEOUT_MS)
		}), readJson(fetchFn, `${serverUrl}/v1/characters`, {
			method: "GET",
			headers: { Authorization: `Bearer ${record.token}` },
			signal: AbortSignal.timeout(TIMEOUT_MS)
		})]);
		if (seq !== refreshSeq) return state;
		if (meRes !== null && meRes.status === 401) {
			const current = heldRecord();
			if (current !== null && current.token !== record.token) return refresh();
			if (current === null) tokenExpired = false;
			else if (!current.pending && !current.overwriteCloud) {
				tokenExpired = false;
				store.remove(SYNC_KEY);
				if (errorCode(meRes.body) === "signed_out") store.remove(SAVE_KEY);
			} else tokenExpired = true;
			clearSiteAuthCache(store);
			return emit({
				status: "ready",
				probing: false,
				serverUrl,
				signedIn: false,
				kind: "guest",
				accountId: null,
				token: null,
				displayName: "Guest",
				username: null,
				supporterTier: null,
				pixelSeed: GUEST_AVATAR_SEED,
				characters: [],
				providers
			});
		}
		if (meRes === null || meRes.status < 200 || meRes.status >= 300 || !isFields(meRes.body)) return emit({
			...state,
			status: meRes === null ? "offline" : state.status === "loading" ? "ready" : state.status,
			probing: false,
			providers
		});
		tokenExpired = false;
		const kind = readKind(meRes.body["kind"]) ?? "guest";
		const accountId = textField(meRes.body, "accountId") ?? record.accountId;
		const profileName = textField(meRes.body, "name");
		const meUsername = textField(meRes.body, "username");
		const supporterTier = parseSupporterTier(meRes.body["supporterTier"]);
		const sameAccount = state.signedIn && state.accountId === accountId;
		const parsedChars = charsRes !== null && charsRes.status === 200 ? readCharacters(charsRes.body) : null;
		const characters = parsedChars !== null ? parsedChars.characters : sameAccount ? state.characters : [];
		const username = meUsername ?? (parsedChars !== null ? parsedChars.username : sameAccount ? state.username : null);
		const signedIn = kind !== "guest";
		const displayName = username ?? characters[0]?.name ?? profileName ?? (signedIn ? "Account" : "Guest");
		const pixelSeed = signedIn ? accountId : GUEST_AVATAR_SEED;
		const resolvedTier = signedIn ? supporterTier : null;
		if (signedIn) writeSiteAuthCache(store, {
			serverUrl,
			accountId,
			kind,
			displayName,
			username,
			supporterTier: resolvedTier,
			pixelSeed,
			characters
		});
		else clearSiteAuthCache(store);
		return emit({
			status: "ready",
			probing: false,
			serverUrl,
			signedIn,
			kind,
			accountId,
			token: record.token,
			displayName,
			username,
			supporterTier: resolvedTier,
			pixelSeed,
			characters,
			providers
		});
	};
	return {
		snapshot() {
			return state;
		},
		subscribe(listener) {
			listeners.add(listener);
			return () => {
				listeners.delete(listener);
			};
		},
		refresh,
		async signInWithGoogleToken(accessToken) {
			if (serverUrl === null) return false;
			const record = await ensureGuestRecord();
			if (record === null) return false;
			const res = await readJson(fetchFn, `${serverUrl}/v1/auth/google`, {
				method: "POST",
				headers: authHeaders(record.token),
				body: JSON.stringify({ accessToken }),
				signal: AbortSignal.timeout(SIGN_IN_TIMEOUT_MS)
			});
			if (res === null || res.status < 200 || res.status >= 300) return false;
			if (!adoptSession(record, res.body)) return false;
			await refresh();
			return true;
		},
		async startEmail(email, turnstileToken) {
			if (serverUrl === null) return { kind: "failed" };
			const record = await ensureGuestRecord();
			if (record === null) return { kind: "failed" };
			const res = await readJson(fetchFn, `${serverUrl}/v1/auth/email/start`, {
				method: "POST",
				headers: authHeaders(record.token),
				body: JSON.stringify({
					email,
					turnstileToken
				}),
				signal: AbortSignal.timeout(SIGN_IN_TIMEOUT_MS)
			});
			if (res === null) return { kind: "failed" };
			if (res.status >= 200 && res.status < 300) return {
				kind: "sent",
				resendAfterMs: (isFields(res.body) ? intField(res.body, "resendAfterSeconds") ?? 30 : 30) * 1e3
			};
			const code = errorCode(res.body);
			if (code === "invalid_email") return { kind: "invalid-email" };
			if (code === "bot_check_failed") return { kind: "bot-check" };
			if (res.status === 429) return {
				kind: "wait",
				afterMs: res.retryAfterMs
			};
			return { kind: "failed" };
		},
		async verifyEmail(email, code) {
			if (serverUrl === null) return { kind: "failed" };
			const record = heldRecord();
			if (record === null) return { kind: "failed" };
			const res = await readJson(fetchFn, `${serverUrl}/v1/auth/email/verify`, {
				method: "POST",
				headers: authHeaders(record.token),
				body: JSON.stringify({
					email,
					code
				}),
				signal: AbortSignal.timeout(SIGN_IN_TIMEOUT_MS)
			});
			if (res === null) return { kind: "failed" };
			if (res.status >= 200 && res.status < 300) {
				if (!adoptSession(record, res.body)) return { kind: "failed" };
				await refresh();
				return { kind: "ok" };
			}
			const err = errorCode(res.body);
			if (err === "wrong_code") return {
				kind: "wrong",
				attemptsLeft: isFields(res.body) ? intField(res.body, "attemptsLeft") ?? 0 : 0
			};
			if (err === "code_expired") return { kind: "expired" };
			if (err === "too_many_attempts") return { kind: "locked" };
			if (res.status === 429) return {
				kind: "wait",
				afterMs: res.retryAfterMs
			};
			return { kind: "failed" };
		},
		async signOut() {
			const record = heldRecord();
			if (record !== null && (record.pending || record.overwriteCloud)) return "unsynced";
			if (serverUrl !== null && record !== null) await readJson(fetchFn, `${serverUrl}/v1/signout`, {
				method: "POST",
				headers: { Authorization: `Bearer ${record.token}` },
				signal: AbortSignal.timeout(TIMEOUT_MS)
			});
			const current = heldRecord();
			if (current !== null && (current.pending || current.overwriteCloud)) {
				await refresh();
				return "unsynced";
			}
			store.remove(SYNC_KEY);
			if (record !== null) store.remove(SAVE_KEY);
			clearSiteAuthCache(store);
			await refresh();
			return "ok";
		}
	};
}
var sharedAuth = null;
function getSiteAuth() {
	sharedAuth ??= createSiteAuth(void 0);
	return sharedAuth;
}
// src/site/supporter-badge.ts
var BADGE_ICON_SIZE = 12;
function supporterTierLabel(tier) {
	if (tier === "warden") return "Warden Patron";
	if (tier === "stormkeeper") return "Stormkeeper";
	return "Wayfarer";
}
function createSupporterBadge(tier) {
	const badge = document.createElement("span");
	badge.className = `supporter-badge tier-${tier}`;
	const label = document.createElement("span");
	label.textContent = supporterTierLabel(tier);
	badge.append(createCrestIcon(tier, BADGE_ICON_SIZE), label);
	return badge;
}
function createSupporterMark(tier) {
	const mark = document.createElement("span");
	mark.className = `supporter-mark tier-${tier}`;
	mark.setAttribute("role", "img");
	mark.setAttribute("aria-label", `${supporterTierLabel(tier)} supporter`);
	mark.append(createCrestIcon(tier, BADGE_ICON_SIZE));
	return mark;
}
// src/site/header.ts
var SITE_NAV_LINKS = [
	{
		href: "/play/",
		label: "Play"
	},
	{
		href: "/guide/",
		label: "Guide",
		matchPrefix: "/guide/"
	},
	{
		href: "/story/",
		label: "Story",
		matchPrefix: "/story/"
	},
	{
		href: "/armory/",
		label: "Armory",
		matchPrefix: "/armory/"
	},
	{
		href: "/auction/",
		label: "Auction",
		matchPrefix: "/auction/"
	},
	{
		href: "/heroes/",
		label: "Heroes",
		matchPrefix: "/heroes/"
	},
	{
		href: "/forums/",
		label: "Forums",
		matchPrefix: "/forums/"
	},
	{
		href: "/changelog/",
		label: "Updates",
		matchPrefix: "/changelog/"
	},
	{
		href: "/support/",
		label: "Support",
		matchPrefix: "/support/"
	}
];
function createBrandMark() {
	const mark = document.createElement("span");
	mark.className = "site-nav-mark";
	mark.setAttribute("aria-hidden", "true");
	return mark;
}
function isNavCurrent(link, pathname) {
	if (pathname === link.href) return true;
	if (link.matchPrefix !== void 0 && pathname.startsWith(link.matchPrefix)) return true;
	return false;
}
function menuLink(href, label, current, meta = "") {
	const anchor = document.createElement("a");
	anchor.className = current ? "site-menu-item active" : "site-menu-item";
	anchor.href = href;
	if (current) anchor.setAttribute("aria-current", "page");
	const text = document.createElement("span");
	text.textContent = label;
	anchor.append(text);
	if (meta !== "") {
		const tag = document.createElement("span");
		tag.className = "site-menu-meta";
		tag.textContent = meta;
		anchor.append(tag);
	}
	return anchor;
}
var mountedSingleton = null;
function mountSiteHeader(target, auth = getSiteAuth()) {
	if (mountedSingleton !== null && target.getAttribute("data-mounted") === "1") return mountedSingleton;
	target.setAttribute("data-mounted", "1");
	const pathname = window.location.pathname;
	const header = document.createElement("header");
	header.className = "site-nav";
	header.setAttribute("aria-label", "Site");
	const row = document.createElement("div");
	row.className = "site-nav-row";
	const brand = document.createElement("a");
	brand.className = "site-nav-brand";
	brand.href = "/";
	brand.setAttribute("aria-label", "The Lost Storm home");
	const brandText = document.createElement("span");
	brandText.textContent = "The Lost Storm";
	brand.append(createBrandMark(), brandText);
	const nav = document.createElement("nav");
	nav.className = "site-nav-links";
	nav.setAttribute("aria-label", "Main");
	for (const link of SITE_NAV_LINKS) {
		const anchor = document.createElement("a");
		anchor.className = "site-nav-link";
		anchor.href = link.href;
		if (isNavCurrent(link, pathname)) anchor.setAttribute("aria-current", "page");
		const span = document.createElement("span");
		span.className = "site-nav-label";
		span.textContent = link.label;
		anchor.append(span);
		nav.append(anchor);
	}
	const right = document.createElement("div");
	right.className = "site-nav-right";
	const userWrap = document.createElement("div");
	userWrap.className = "site-user-wrap";
	const trigger = document.createElement("button");
	trigger.type = "button";
	trigger.className = "site-avatar-trigger";
	trigger.setAttribute("aria-label", "Account menu");
	trigger.setAttribute("aria-expanded", "false");
	trigger.setAttribute("aria-haspopup", "dialog");
	const avatarSlot = document.createElement("span");
	avatarSlot.className = "site-avatar-slot";
	trigger.append(avatarSlot);
	const scrim = document.createElement("button");
	scrim.type = "button";
	scrim.className = "site-menu-scrim";
	scrim.setAttribute("aria-label", "Close menu");
	scrim.tabIndex = -1;
	const panel = document.createElement("div");
	panel.className = "site-menu-panel";
	panel.setAttribute("role", "dialog");
	panel.setAttribute("aria-label", "Account and site menu");
	panel.inert = true;
	userWrap.append(trigger, panel);
	right.append(userWrap);
	row.append(brand, nav, right);
	header.append(row);
	target.replaceChildren(header, scrim);
	const modal = createSiteSignInModal(auth, target);
	let open = false;
	let lastAvatarSeed = "";
	let hydrated = false;
	const setOpen = (next) => {
		open = next;
		trigger.setAttribute("aria-expanded", String(open));
		panel.classList.toggle("open", open);
		scrim.classList.toggle("open", open);
		panel.inert = !open;
	};
	trigger.addEventListener("click", () => setOpen(!open));
	scrim.addEventListener("click", () => setOpen(false));
	document.addEventListener("mousedown", (event) => {
		if (!open) return;
		const node = event.target;
		if (node instanceof Node && !userWrap.contains(node)) setOpen(false);
	});
	document.addEventListener("keydown", (event) => {
		if (!open || event.key !== "Escape") return;
		setOpen(false);
		trigger.focus();
	});
	const renderState = (state) => {
		if (state.pixelSeed !== lastAvatarSeed) {
			const shouldMorph = hydrated && lastAvatarSeed !== "";
			lastAvatarSeed = state.pixelSeed;
			avatarSlot.replaceChildren(createPixelAvatarSvg(state.pixelSeed, 30));
			if (shouldMorph) {
				avatarSlot.classList.remove("morphing");
				avatarSlot.offsetWidth;
				avatarSlot.classList.add("morphing");
			}
		}
		trigger.setAttribute("aria-label", state.signedIn ? `${state.displayName} account menu` : "Navigation and guest menu");
		panel.replaceChildren();
		const head = document.createElement("div");
		head.className = "site-menu-head";
		const ident = document.createElement("div");
		ident.className = "site-menu-ident";
		const name = document.createElement("p");
		name.className = "site-menu-name";
		name.textContent = state.displayName;
		const sub = document.createElement("p");
		sub.className = "site-menu-sub";
		sub.textContent = state.signedIn ? `${state.characters.length > 0 ? `${state.characters.length} ${state.characters.length === 1 ? "hero" : "heroes"}` : "Signed in"} · ${state.kind}` : "Not signed in";
		const nameLine = document.createElement("div");
		nameLine.className = "site-menu-nameline";
		nameLine.append(name);
		if (state.supporterTier !== null) nameLine.append(createSupporterMark(state.supporterTier));
		ident.append(nameLine, sub);
		head.append(createPixelAvatarSvg(state.pixelSeed, 36), ident);
		panel.append(head);
		if (!state.signedIn && !state.probing && state.status !== "offline") {
			const cta = document.createElement("button");
			cta.type = "button";
			cta.className = "site-menu-cta";
			cta.textContent = "Sign in with Google or Email";
			cta.addEventListener("click", () => {
				setOpen(false);
				modal.open();
			});
			panel.append(cta);
		}
		const div1 = document.createElement("div");
		div1.className = "site-menu-divider";
		panel.append(div1);
		const primaryGroup = document.createElement("nav");
		primaryGroup.className = "site-menu-group";
		primaryGroup.setAttribute("aria-label", "Site navigation");
		for (const link of SITE_NAV_LINKS) {
			const meta = link.href === "/play/" ? "Free" : link.href === "/heroes/" && state.characters.length > 0 ? String(state.characters.length) : "";
			const label = link.href === "/heroes/" && state.signedIn ? "My Heroes & Skill Tree" : link.label;
			primaryGroup.append(menuLink(link.href, label, isNavCurrent(link, pathname), meta));
		}
		panel.append(primaryGroup);
		if (state.signedIn) {
			const div2 = document.createElement("div");
			div2.className = "site-menu-divider";
			const actionGroup = document.createElement("div");
			actionGroup.className = "site-menu-group";
			const signOutBtn = document.createElement("button");
			signOutBtn.type = "button";
			signOutBtn.className = "site-menu-item danger";
			signOutBtn.textContent = "Sign out";
			const signOutNote = document.createElement("p");
			signOutNote.className = "site-menu-note";
			signOutNote.hidden = true;
			signOutBtn.addEventListener("click", () => {
				signOutBtn.disabled = true;
				(async () => {
					const outcome = await auth.signOut();
					signOutBtn.disabled = false;
					if (outcome === "unsynced") {
						signOutNote.textContent = "Open the game to finish syncing your save before signing out.";
						signOutNote.hidden = false;
						return;
					}
					setOpen(false);
				})();
			});
			actionGroup.append(signOutBtn, signOutNote);
			panel.append(div2, actionGroup);
		}
		const div3 = document.createElement("div");
		div3.className = "site-menu-divider";
		const foot = document.createElement("div");
		foot.className = "site-menu-foot";
		for (const item of [
			{
				href: "https://github.com/marginsystems/the-lost-storm",
				label: "GitHub"
			},
			{
				href: "https://openwebarcade.com/games/the-lost-storm",
				label: "Open Web Arcade"
			},
			{
				href: "https://mergestorm.ai",
				label: "Built by Mergestorm"
			}
		]) {
			const a = document.createElement("a");
			a.href = item.href;
			a.textContent = item.label;
			foot.append(a);
		}
		panel.append(div3, foot);
	};
	renderState(auth.snapshot());
	window.requestAnimationFrame(() => {
		window.requestAnimationFrame(() => {
			hydrated = true;
		});
	});
	auth.subscribe(renderState);
	auth.refresh();
	mountedSingleton = {
		auth,
		openSignIn: () => modal.open()
	};
	return mountedSingleton;
}
export { createPixelAvatarSvg as a, supporterTierLabel as i, createSupporterBadge as n, createSupporterMark as r, mountSiteHeader as t };
