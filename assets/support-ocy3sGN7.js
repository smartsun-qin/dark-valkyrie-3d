import { Yf as SUPPORTER_PERKS, bp as readServerUrl, ep as tierReaches, t as createCrestIcon } from "./crest-icon-BS08CHUG.js";
/* empty css               */
import { i as isSafeCheckoutUrl, n as createSupporterApi, r as formatPackPrice, t as OFFLINE_PACKS_PAYLOAD } from "./supporter-api-We6j-5bS.js";
import { a as createPixelAvatarSvg, i as supporterTierLabel, r as createSupporterMark, t as mountSiteHeader } from "./header-BZBkqYhV.js";
import { a as unfold, i as swapText, n as crossfade, t as createFold } from "./motion-CsPstU4H.js";
// src/support/dom.ts
function byId(id, kind) {
	const found = document.getElementById(id);
	return found instanceof kind ? found : null;
}
function el(tag, className = "", text = "") {
	const node = document.createElement(tag);
	if (className !== "") node.className = className;
	if (text !== "") node.textContent = text;
	return node;
}
function formatDate(iso) {
	const ms = Date.parse(iso);
	if (!Number.isFinite(ms)) return "";
	return new Date(ms).toLocaleDateString("en-US", {
		month: "short",
		day: "numeric",
		year: "numeric"
	});
}
// src/support/pack-action.ts
function packAction(shop, pack) {
	const { supporter } = shop;
	if (supporter.kind === "known" && tierReaches(supporter.highestTier, pack)) return "owned";
	if (!shop.loaded || supporter.kind === "unread") return "loading";
	if (!shop.packs.live) return "unreachable";
	if (!shop.packs.enabled) return "soon";
	if (supporter.kind === "known" && !supporter.canCheckout) return "restricted";
	if (supporter.kind === "unknown" && shop.packs.testMode) return "restricted";
	if (shop.busyWith === pack) return "busy";
	return shop.busyWith === null ? "open" : "waiting";
}
function packPricing(pack, upgradePrices) {
	if (upgradePrices === null) return {
		fullCents: pack.priceCents,
		dueCents: pack.priceCents,
		upgrade: false
	};
	const due = upgradePrices[pack.id];
	if (due > 0 && due < pack.priceCents) return {
		fullCents: pack.priceCents,
		dueCents: due,
		upgrade: true
	};
	return {
		fullCents: pack.priceCents,
		dueCents: pack.priceCents,
		upgrade: false
	};
}
function packActionLabel(action, name, upgrade) {
	const support = upgrade !== void 0 && upgrade !== null ? `Upgrade to ${name} · ${formatPackPrice(upgrade.cents, upgrade.currency)}` : `Support as ${name}`;
	return {
		loading: support,
		open: support,
		waiting: support,
		unreachable: "Not reachable right now",
		soon: "Opening soon",
		restricted: "Not open to this account yet",
		busy: "Opening Stripe…",
		owned: "Yours, thank you"
	}[action];
}
function upgradeCreditLine(packs, paidCents, upgradePrices) {
	if (upgradePrices === null) return null;
	const discounted = packs.find((pack) => packPricing(pack, upgradePrices).upgrade);
	if (discounted === void 0) return null;
	if (paidCents !== null && paidCents > 0) return `Your ${formatPackPrice(paidCents, discounted.currency)} already counts toward upgrading, so you only pay the difference.`;
	return "Your current pack counts toward upgrading, so you only pay the difference.";
}
function receipts(orders) {
	return orders.filter((order) => order.status === "paid" || order.status === "refunded");
}
function unpaidLine(status) {
	return status === "pending" ? "Stripe has not finished this payment yet. Your crest turns on by itself as soon as it does." : "This payment did not go through.";
}
function wallLine(total, named) {
	if (total === 0) return "Nobody has backed the game yet. The first name here could be yours.";
	const backed = `${total.toLocaleString("en-US")} ${total === 1 ? "player has" : "players have"} backed the game.`;
	return named === 0 ? `${backed} None of them has put a name here yet.` : backed;
}
// src/support/packs-view.ts
var CREST_SIZE = 18;
function priceNode(pack, pricing) {
	const line = el("span", "support-pack-price-line");
	if (pricing.upgrade) {
		line.append(el("s", "support-pack-price-was", formatPackPrice(pricing.fullCents, pack.currency)), el("span", "support-pack-price-due", formatPackPrice(pricing.dueCents, pack.currency)));
		return line;
	}
	line.textContent = formatPackPrice(pricing.fullCents, pack.currency);
	return line;
}
function createPackCard(pack, onPick) {
	const element = el("article", `support-pack tier-${pack.id}`);
	const head = el("div", "support-pack-head");
	const price = el("span", "support-pack-price");
	head.append(createCrestIcon(pack.id, CREST_SIZE), el("h2", "", pack.name), price);
	const perks = el("ul", "support-pack-perks");
	for (const perk of pack.perks) perks.append(el("li", "", perk));
	const button = el("button", pack.id === "warden" ? "support-btn" : "support-btn quiet");
	button.type = "button";
	const label = el("span", "support-btn-label");
	button.append(label);
	button.addEventListener("click", () => onPick(pack));
	element.append(head, el("p", "support-pack-summary", pack.summary), perks, button);
	return {
		pack,
		element,
		price,
		button,
		label,
		priceKey: ""
	};
}
function createPacksView(host, onPick) {
	let cards = [];
	let shown = "";
	return { show: (packs, actionOf, upgradePrices = null) => {
		const next = JSON.stringify(packs);
		if (next !== shown) {
			shown = next;
			cards = packs.map((pack) => createPackCard(pack, onPick));
			host.replaceChildren(...cards.map((card) => card.element));
		}
		for (const card of cards) {
			const action = actionOf(card.pack.id);
			const pricing = packPricing(card.pack, upgradePrices);
			const key = pricing.upgrade ? `up:${pricing.fullCents}:${pricing.dueCents}:${card.pack.currency}` : `full:${pricing.fullCents}:${card.pack.currency}`;
			if (key !== card.priceKey) {
				const initial = card.priceKey === "";
				card.priceKey = key;
				const node = priceNode(card.pack, pricing);
				if (initial) card.price.replaceChildren(node);
				else crossfade(card.price, node);
			}
			card.button.disabled = action !== "open";
			card.button.dataset["action"] = action;
			const upgrade = pricing.upgrade ? {
				cents: pricing.dueCents,
				currency: card.pack.currency
			} : null;
			swapText(card.label, packActionLabel(action, card.pack.name, upgrade));
		}
	} };
}
// src/support/main.ts
var FETCH_FN = (url, init) => fetch(url, init);
var PAID_SESSION_RE = /^cs_(test|live)_[A-Za-z0-9]{10,200}$/;
var WALL_AVATAR_SIZE = 24;
var WALL_READ_LIMIT = 100;
var headerTarget = document.querySelector("[data-site-header]");
var header = headerTarget === null ? null : mountSiteHeader(headerTarget);
var server = readServerUrl(void 0);
var api = server.kind === "ok" ? createSupporterApi(server.url, FETCH_FN) : null;
var bannerHost = byId("support-banner-fold", HTMLDivElement);
var bannerFold = bannerHost === null ? null : createFold(bannerHost);
var bannerEl = byId("support-banner", HTMLParagraphElement);
var packsGrid = byId("support-packs-grid", HTMLDivElement);
var upgradeHost = byId("support-upgrade-fold", HTMLDivElement);
var upgradeFold = upgradeHost === null ? null : createFold(upgradeHost);
var upgradeNoteEl = byId("support-upgrade-note", HTMLParagraphElement);
var accountHost = byId("support-account-fold", HTMLDivElement);
var accountFold = accountHost === null ? null : createFold(accountHost);
var accountHeading = byId("support-account-heading", HTMLHeadingElement);
var prefsForm = byId("support-prefs-form", HTMLFormElement);
var wallToggle = byId("support-wall-toggle", HTMLButtonElement);
var wallLabel = byId("support-wall-label", HTMLSpanElement);
var wallNameInput = byId("support-wall-name", HTMLInputElement);
var prefsSaveBtn = byId("support-prefs-save", HTMLButtonElement);
var prefsNote = byId("support-prefs-note", HTMLSpanElement);
var ordersList = byId("support-orders-list", HTMLUListElement);
var wallSubtitle = byId("support-wall-subtitle", HTMLParagraphElement);
var wallNames = byId("support-wall-names", HTMLDivElement);
var packsState = OFFLINE_PACKS_PAYLOAD;
var packsLoaded = false;
var wallLoadedLive = false;
var wallShown = "";
var accountShown = "";
var meFailed = false;
var meState = null;
var checkoutBusy = null;
var pendingConfirmSessionId = null;
var confirmDone = false;
var confirmBusy = false;
var stoneOptInBusy = false;
var meSeq = 0;
var wallSeq = 0;
var packsSeq = 0;
var lastAuthKey = "";
var setWallShown = (shown) => wallToggle?.setAttribute("aria-checked", String(shown));
var wallOffer = (tier) => tierReaches(tier, SUPPORTER_PERKS.roll) ? "Show my name on the Supporter Wall and on the Patrons' Stone" : "Show my name on the Supporter Wall";
var authState = () => header?.auth.snapshot() ?? null;
var showBanner = (message, tone = "info", action) => {
	if (bannerEl === null || bannerFold === null) return;
	if (message === "") {
		bannerFold.close();
		return;
	}
	const line = el("span", "support-banner-line");
	line.append(el("span", "", message));
	if (action !== void 0) {
		const button = el("button", "support-banner-btn", action.label);
		button.type = "button";
		button.addEventListener("click", action.onClick);
		line.append(button);
	}
	bannerEl.dataset["tone"] = tone;
	if (bannerFold.opened()) crossfade(bannerEl, line);
	else bannerFold.open(() => bannerEl.replaceChildren(line));
};
var showPrefsNote = (message, isError = false) => {
	if (prefsNote === null) return;
	prefsNote.dataset["tone"] = isError ? "error" : "ok";
	swapText(prefsNote, message);
};
var cleanUrlParams = () => {
	const url = new URL(window.location.href);
	if (!url.searchParams.has("paid") && !url.searchParams.has("canceled")) return;
	url.searchParams.delete("paid");
	url.searchParams.delete("canceled");
	window.history.replaceState(null, "", url.toString());
};
var beginCheckout = (pack) => {
	const state = authState();
	if (state === null || !state.signedIn || state.token === null) {
		header?.openSignIn();
		return;
	}
	if (api === null || checkoutBusy !== null) return;
	checkoutBusy = pack.id;
	renderPacks();
	showBanner("");
	const token = state.token;
	(async () => {
		const res = await api.startCheckout({
			token,
			packId: pack.id
		});
		if (res.kind === "ok") {
			if (isSafeCheckoutUrl(res.url)) {
				window.location.assign(res.url);
				return;
			}
			checkoutBusy = null;
			renderPacks();
			showBanner("Checkout URL was not recognized as Stripe Checkout.", "error");
			return;
		}
		checkoutBusy = null;
		renderPacks();
		showBanner(res.message, "error");
	})();
};
var packsView = packsGrid === null ? null : createPacksView(packsGrid, beginCheckout);
var supporterNow = () => {
	const state = authState();
	if (state === null || !state.signedIn) return { kind: "guest" };
	if (meState !== null) return {
		kind: "known",
		highestTier: meState.highestTier,
		canCheckout: meState.canCheckout
	};
	return { kind: meFailed ? "unknown" : "unread" };
};
var renderUpgradeNote = () => {
	if (upgradeFold === null || upgradeNoteEl === null) return;
	const line = upgradeCreditLine(packsState.packs, meState?.paidCents ?? null, meState?.upgradePrices ?? null);
	if (line === null) {
		upgradeFold.close();
		return;
	}
	if (upgradeFold.opened()) swapText(upgradeNoteEl, line);
	else upgradeFold.open(() => swapText(upgradeNoteEl, line));
};
function renderPacks() {
	const supporter = supporterNow();
	const upgradePrices = meState?.upgradePrices ?? null;
	packsView?.show(packsState.packs, (tier) => packAction({
		loaded: packsLoaded,
		packs: packsState,
		supporter,
		busyWith: checkoutBusy
	}, tier), upgradePrices);
	renderUpgradeNote();
}
var receiptRow = (order) => {
	const row = el("li");
	const when = formatDate(order.paidAt ?? order.createdAt);
	row.append(el("strong", "", supporterTierLabel(order.packId)), el("span", "", formatPackPrice(order.amountCents, order.currency)), el("span", "", order.status === "paid" ? when : `${when} · ${order.status}`));
	return row;
};
var renderAccountSection = () => {
	if (accountFold === null || accountHeading === null || ordersList === null) return;
	const state = authState();
	const me = meState;
	if (state === null || !state.signedIn || me === null || me.highestTier === null && receipts(me.orders).length === 0) {
		accountShown = "";
		accountFold.close();
		return;
	}
	const shown = JSON.stringify([state.displayName, me]);
	if (shown === accountShown) return;
	accountShown = shown;
	const fill = () => {
		accountHeading.replaceChildren(el("span", "", me.highestTier === null ? "Your receipts" : `Thank you, ${state.displayName}`));
		if (me.highestTier !== null) accountHeading.append(createSupporterMark(me.highestTier));
		setWallShown(me.showOnWall);
		if (wallLabel !== null) wallLabel.textContent = wallOffer(me.highestTier);
		if (wallNameInput !== null) wallNameInput.value = me.wallName ?? "";
		ordersList.replaceChildren(...receipts(me.orders).map(receiptRow));
	};
	if (accountFold.opened() && accountHost !== null) unfold(accountHost, fill);
	else accountFold.open(fill);
};
var wallEntry = (entry) => {
	const row = el("li");
	row.append(createPixelAvatarSvg(entry.avatarSeed, WALL_AVATAR_SIZE), el("strong", "", entry.displayName), createSupporterMark(entry.tier));
	return row;
};
var renderWall = (payload) => {
	if (wallNames === null || wallSubtitle === null) return;
	swapText(wallSubtitle, payload.live ? wallLine(payload.totalSupporters, payload.supporters.length) : "The names are not reachable right now.");
	const shown = JSON.stringify(payload.supporters);
	if (shown === wallShown) return;
	wallShown = shown;
	const list = el("ul", "support-wall-list");
	list.append(...payload.supporters.map(wallEntry));
	crossfade(wallNames, list);
};
var loadWall = async () => {
	if (api === null) {
		renderWall({
			supporters: [],
			totalSupporters: 0,
			live: false
		});
		return;
	}
	const reqId = ++wallSeq;
	const payload = await api.wall(WALL_READ_LIMIT);
	if (reqId !== wallSeq) return;
	if (!payload.live && wallLoadedLive) return;
	if (payload.live) wallLoadedLive = true;
	renderWall(payload);
};
var loadPacks = async () => {
	if (api === null) {
		packsLoaded = true;
		packsState = OFFLINE_PACKS_PAYLOAD;
		renderPacks();
		return;
	}
	const reqId = ++packsSeq;
	const loaded = await api.packs();
	if (reqId !== packsSeq) return;
	if (!loaded.live && packsState.live) return;
	packsLoaded = true;
	packsState = loaded;
	renderPacks();
};
var loadMe = async (token) => {
	if (api === null) return;
	const reqId = ++meSeq;
	const res = await api.me(token);
	if (reqId !== meSeq) return;
	if (res.kind === "ok") {
		meState = res;
		renderAccountSection();
	} else meFailed = true;
	renderPacks();
};
var confirmPendingCheckout = async (token) => {
	if (api === null || pendingConfirmSessionId === null || confirmDone || confirmBusy) return;
	const sessionId = pendingConfirmSessionId;
	confirmBusy = true;
	showBanner("Confirming your payment…", "info");
	const res = await api.confirmSession({
		token,
		sessionId
	});
	confirmBusy = false;
	if (res.kind !== "ok") {
		if (res.status >= 400 && res.status < 500) {
			confirmDone = true;
			cleanUrlParams();
			showBanner(res.message, "error");
			return;
		}
		showBanner(res.message, "error", {
			label: "Retry confirmation",
			onClick: () => {
				const currentToken = authState()?.token ?? null;
				if (currentToken !== null) confirmPendingCheckout(currentToken);
			}
		});
		return;
	}
	confirmDone = true;
	cleanUrlParams();
	const tier = res.highestTier ?? res.order.packId;
	if (res.order.status === "paid") showBanner(`Thank you. Your ${supporterTierLabel(tier)} pack is active now, in the game too.`, "ok");
	else showBanner(unpaidLine(res.order.status), "info");
	await header?.auth.refresh();
	await Promise.all([
		loadMe(token),
		loadWall(),
		loadPacks()
	]);
	const refreshedMe = meState;
	if (res.order.status === "paid" && refreshedMe !== null && !refreshedMe.showOnWall && tierReaches(tier, SUPPORTER_PERKS.roll)) {
		const enableStone = () => {
			const currentToken = authState()?.token ?? null;
			const currentMe = meState;
			if (currentToken === null || currentMe === null || stoneOptInBusy) return;
			stoneOptInBusy = true;
			showBanner("Adding your name to the Patrons' Stone…", "info");
			(async () => {
				const updated = await api.updatePreferences({
					token: currentToken,
					showOnWall: true,
					wallName: currentMe.wallName
				});
				stoneOptInBusy = false;
				if (updated.kind === "ok") {
					if (meState !== null) meState = {
						...meState,
						showOnWall: updated.showOnWall,
						wallName: updated.wallName,
						highestTier: updated.highestTier
					};
					renderAccountSection();
					loadWall();
					showBanner("Your name is now on the Supporter Wall and the Patrons' Stone.", "ok");
					return;
				}
				showBanner(updated.message, "error", {
					label: "Show my name on the Patrons' Stone",
					onClick: enableStone
				});
			})();
		};
		showBanner(`Thank you. Your ${supporterTierLabel(tier)} pack is active now, in the game too.`, "ok", {
			label: "Show my name on the Patrons' Stone",
			onClick: enableStone
		});
	}
};
wallToggle?.addEventListener("click", () => setWallShown(wallToggle.getAttribute("aria-checked") !== "true"));
if (prefsForm !== null) prefsForm.addEventListener("submit", (event) => {
	event.preventDefault();
	if (api === null || wallToggle === null || wallNameInput === null) return;
	const token = authState()?.token ?? null;
	if (token === null) return;
	if (prefsSaveBtn !== null) prefsSaveBtn.disabled = true;
	showPrefsNote("Saving…");
	const showOnWall = wallToggle.getAttribute("aria-checked") === "true";
	const trimmedName = wallNameInput.value.trim();
	const wallName = trimmedName === "" ? null : trimmedName;
	(async () => {
		const res = await api.updatePreferences({
			token,
			showOnWall,
			wallName
		});
		if (prefsSaveBtn !== null) prefsSaveBtn.disabled = false;
		if (res.kind === "ok") {
			if (meState !== null) meState = {
				...meState,
				showOnWall: res.showOnWall,
				wallName: res.wallName,
				highestTier: res.highestTier
			};
			showPrefsNote("Saved");
			loadWall();
		} else showPrefsNote(res.message, true);
	})();
});
var initParams = new URLSearchParams(window.location.search);
var rawPaid = initParams.get("paid");
if (rawPaid !== null && PAID_SESSION_RE.test(rawPaid)) pendingConfirmSessionId = rawPaid;
else if (initParams.get("canceled") === "1") {
	showBanner("Checkout was canceled. No charge was made.", "info");
	cleanUrlParams();
}
var handleAuthChange = (state) => {
	const key = `${state.status}:${state.signedIn}:${state.token ?? ""}:${state.supporterTier ?? ""}`;
	if (key === lastAuthKey) return;
	lastAuthKey = key;
	if (!state.signedIn || state.token === null) {
		meSeq += 1;
		meState = null;
		meFailed = false;
		renderAccountSection();
		renderPacks();
		if (state.status !== "loading" && pendingConfirmSessionId !== null && !confirmDone) showBanner("Sign in with the account you used for checkout to confirm your Supporter Pack.", "info");
		return;
	}
	loadMe(state.token);
	if (pendingConfirmSessionId !== null && !confirmDone) confirmPendingCheckout(state.token);
};
window.addEventListener("pageshow", (event) => {
	if (!event.persisted || checkoutBusy === null) return;
	checkoutBusy = null;
	showBanner("");
	renderPacks();
});
renderPacks();
if (header !== null) {
	handleAuthChange(header.auth.snapshot());
	header.auth.subscribe(handleAuthChange);
}
Promise.all([loadPacks(), loadWall()]);
