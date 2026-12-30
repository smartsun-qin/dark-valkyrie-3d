import { F as readLedgerItem, Nr as companyOutfit, O as headers, Ou as baseOf, P as readEntries, Qu as heroWears, T as exchange, hl as goodItem, id as ITEM_SLOTS, lp as isFields, w as errorCodeOf } from "./crest-icon-Bk1EVhFd.js";
import { C as wearKey, x as ownPiece } from "./content-DpyrLkZ-.js";
// src/hud/order.ts
function moves(current, desired) {
	const working = [...current];
	const planned = [];
	desired.forEach((item, index) => {
		if (working[index] === item) return;
		const from = working.indexOf(item);
		if (from >= 0) working.splice(from, 1);
		planned.push({
			item,
			before: working[index] ?? null
		});
		working.splice(index, 0, item);
	});
	return planned;
}
// src/hud/dom.ts
function el(tag, className, parent) {
	const node = document.createElement(tag);
	if (className !== "") node.className = className;
	if (parent !== null) parent.appendChild(node);
	return node;
}
function retrigger(node, className) {
	if (!node.classList.contains(className)) {
		node.classList.add(className);
		return;
	}
	node.classList.remove(className);
	node.getBoundingClientRect();
	node.classList.add(className);
}
function label(className, content, parent) {
	const node = el("div", className, parent);
	node.textContent = content;
	return node;
}
function labelWhen(className, content, parent) {
	if (content !== null) label(className, content, parent);
}
var TICK_CLASS = "tick";
var TEXT_NODE = 3;
var settling = /* @__PURE__ */ new WeakMap();
function settle(node, className) {
	const known = settling.get(node);
	if (known?.has(className) === true) return;
	if (known === void 0) settling.set(node, /* @__PURE__ */ new Set([className]));
	else known.add(className);
	node.addEventListener("animationend", (event) => {
		if (event.target === node) node.classList.remove(className);
	});
}
function replay(node, className) {
	settle(node, className);
	retrigger(node, className);
}
function tick(node) {
	replay(node, TICK_CLASS);
}
function writeText(node, value) {
	const only = node.firstChild;
	if (value !== "" && only?.nodeType === TEXT_NODE && only.nextSibling === null) only.nodeValue = value;
	else node.textContent = value;
}
function setText(node, value, animate) {
	if (node.textContent === value) return false;
	writeText(node, value);
	if (animate) tick(node);
	return true;
}
function setClass(node, className, on) {
	if (node.classList.contains(className) === on) return false;
	node.classList.toggle(className, on);
	return true;
}
function setAttr(node, name, value) {
	if (node.getAttribute(name) === value) return false;
	node.setAttribute(name, value);
	return true;
}
function setFlag(node, name, on) {
	if (node.hasAttribute(name) === on) return false;
	node.toggleAttribute(name, on);
	return true;
}
function setData(node, key, value) {
	if (node.dataset[key] === value) return false;
	node.dataset[key] = value;
	return true;
}
function setVar(node, property, value) {
	if (node.style.getPropertyValue(property) === value) return false;
	node.style.setProperty(property, value);
	return true;
}
function arrange(parent, desired) {
	const wanted = new Set(desired);
	const planned = moves([...parent.childNodes].filter((node) => wanted.has(node)), desired);
	for (const step of planned) parent.insertBefore(step.item, step.before);
	return planned.length > 0;
}
var pulseTimers = /* @__PURE__ */ new WeakMap();
function pulseClass(node, className, ms, timers = window) {
	let active = pulseTimers.get(node);
	if (active === void 0) {
		active = /* @__PURE__ */ new Map();
		pulseTimers.set(node, active);
	}
	const previous = active.get(className);
	if (previous !== void 0) timers.clearTimeout(previous);
	if (!node.classList.contains(className)) node.classList.add(className);
	const owned = active;
	const id = timers.setTimeout(() => {
		if (owned.get(className) !== id) return;
		owned.delete(className);
		node.classList.remove(className);
	}, ms);
	owned.set(className, id);
}
function clamp01(value) {
	return Math.min(1, Math.max(0, value));
}
function approach(current, target, dt, rate) {
	const next = current + (target - current) * (1 - Math.exp(-rate * dt));
	return Math.abs(target - next) < .5 ? target : next;
}
// src/backend/auction-api.ts
var LISTING_ID = /^lst_[A-Za-z0-9_-]{22}$/;
var AUCTION_API = {
	listingsPath: "/v1/auction/listings",
	pricePath: "/v1/auction/price",
	mePath: "/v1/auction/me",
	collectPath: "/v1/auction/collect",
	historyPath: "/v1/auction/history",
	salesPath: "/v1/auction/sales",
	maxPage: 1e4
};
var AUCTION_REFUSALS = [
	"bad_request",
	"bad_price",
	"no_such_listing",
	"listing_gone",
	"price_changed",
	"own_listing",
	"not_enough_gold",
	"not_listable",
	"no_character",
	"too_many_listings",
	"level_too_low",
	"rate_limited",
	"unauthorized"
];
var SALE_OUTCOMES = [
	"sold",
	"expired",
	"cancelled"
];
var SALE_SIDES = ["seller", "buyer"];
function offerBody(sale, purse) {
	return sale.unidentified ? {
		item: sale.ledger,
		price: sale.price,
		purse,
		unidentified: true
	} : {
		item: sale.ledger,
		price: sale.price,
		purse
	};
}
function wholeOf(source, key, min) {
	const value = source[key];
	return typeof value === "number" && Number.isSafeInteger(value) && value >= min ? value : null;
}
function timeOf(source, key) {
	const value = source[key];
	return typeof value === "string" && Number.isFinite(Date.parse(value)) ? value : null;
}
function nullableTimeOf(source, key) {
	const value = source[key];
	if (value === null) return null;
	return typeof value === "string" && Number.isFinite(Date.parse(value)) ? value : void 0;
}
function forHero(content, base) {
	const def = content.itemBases.get(base);
	return def !== void 0 && heroWears(content, def);
}
function readListing(content, value) {
	if (!isFields(value)) return null;
	const id = value["id"];
	const item = readLedgerItem(content, value["item"]);
	const price = wholeOf(value, "price", 1);
	const seller = value["seller"];
	const listedAt = timeOf(value, "listedAt");
	const endsAt = nullableTimeOf(value, "endsAt");
	const yours = value["yours"];
	if (typeof id !== "string" || !LISTING_ID.test(id) || item === null || price === null || listedAt === null || endsAt === void 0 || typeof yours !== "boolean") return null;
	if (seller !== null && typeof seller !== "string") return null;
	return {
		id,
		item,
		price,
		seller,
		listedAt,
		endsAt,
		yours
	};
}
function readListings(content, value) {
	if (!Array.isArray(value)) return null;
	return value.map((entry) => readListing(content, entry)).filter((entry) => entry !== null);
}
function readListingPage(content, value) {
	const result = readMarketPage(content, value);
	if (result === null) return null;
	return {
		...result,
		listings: result.listings.filter((listing) => listing.yours || forHero(content, listing.item.base))
	};
}
function readMarketPage(content, value) {
	if (!isFields(value)) return null;
	const listings = readListings(content, value["listings"]);
	const page = wholeOf(value, "page", 1);
	const more = value["more"];
	if (listings === null || page === null || typeof more !== "boolean") return null;
	return {
		listings,
		page,
		more
	};
}
function readRules(value) {
	if (!isFields(value)) return null;
	const minPrice = wholeOf(value, "minPrice", 1);
	const maxPrice = wholeOf(value, "maxPrice", 1);
	const maxListings = wholeOf(value, "maxListings", 0);
	const rawLife = value["lifeHours"];
	const lifeHours = rawLife === null ? null : typeof rawLife === "number" && Number.isFinite(rawLife) && rawLife > 0 ? rawLife : void 0;
	const sellLevel = wholeOf(value, "sellLevel", 0);
	const cut = value["cut"];
	if (minPrice === null || maxPrice === null || maxPrice < minPrice || maxListings === null || sellLevel === null || lifeHours === void 0) return null;
	if (typeof cut !== "number" || !Number.isFinite(cut) || cut < 0 || cut >= 1) return null;
	return {
		minPrice,
		maxPrice,
		maxListings,
		cut,
		lifeHours,
		sellLevel,
		unidentified: value["unidentified"] === true
	};
}
function readBasis(value) {
	if (!isFields(value)) return null;
	if (value["kind"] === "default") return { kind: "default" };
	const count = wholeOf(value, "count", 1);
	return value["kind"] === "similar" && count !== null ? {
		kind: "similar",
		count
	} : null;
}
function readPriceSuggestion(value) {
	if (!isFields(value)) return null;
	const price = wholeOf(value, "price", 1);
	const basis = readBasis(value["basis"]);
	return price === null || basis === null ? null : {
		price,
		basis
	};
}
function readWaiting(content, value) {
	if (!isFields(value) || !Array.isArray(value["items"])) return null;
	const gold = wholeOf(value, "gold", 0);
	const items = value["items"].map((entry) => readLedgerItem(content, entry));
	if (gold === null || !items.every((entry) => entry !== null)) return null;
	return {
		gold,
		items: items.filter((entry) => entry !== null)
	};
}
function readMyAuction(content, value) {
	if (!isFields(value)) return null;
	const listings = readListings(content, value["listings"]);
	const waiting = readWaiting(content, value["waiting"]);
	const rules = readRules(value["rules"]);
	const entries = readEntries(content, value["entries"]);
	return listings === null || waiting === null || rules === null || entries === null ? null : {
		listings,
		waiting,
		rules,
		entries
	};
}
function outcomeOf(value) {
	return SALE_OUTCOMES.find((outcome) => outcome === value) ?? null;
}
function readSale(content, value) {
	if (!isFields(value)) return null;
	const id = value["id"];
	const item = readLedgerItem(content, value["item"]);
	const price = wholeOf(value, "price", 1);
	const cut = wholeOf(value, "cut", 0);
	const proceeds = wholeOf(value, "proceeds", 0);
	const outcome = outcomeOf(value["outcome"]);
	const closedAt = timeOf(value, "closedAt");
	const collected = value["collected"];
	if (typeof id !== "string" || id === "" || item === null || price === null || cut === null || proceeds === null || outcome === null || closedAt === null || typeof collected !== "boolean") return null;
	return {
		id,
		item,
		price,
		cut,
		proceeds,
		outcome,
		closedAt,
		collected
	};
}
function readHistory(content, value) {
	if (!isFields(value) || !Array.isArray(value["sales"])) return null;
	return value["sales"].map((entry) => readSale(content, entry)).filter((entry) => entry !== null);
}
function nameOf(value) {
	if (value === null) return null;
	return typeof value === "string" && value !== "" ? value : void 0;
}
function sideOf(value) {
	if (value === null || value === void 0) return null;
	return SALE_SIDES.find((side) => side === value);
}
function readPublicSale(content, value) {
	if (!isFields(value)) return null;
	const id = value["id"];
	const item = readLedgerItem(content, value["item"]);
	const price = wholeOf(value, "price", 1);
	const seller = nameOf(value["seller"]);
	const buyer = nameOf(value["buyer"]);
	const soldAt = timeOf(value, "soldAt");
	const you = sideOf(value["you"]);
	if (typeof id !== "string" || id === "" || item === null || price === null || seller === void 0 || buyer === void 0 || soldAt === null || you === void 0) return null;
	return {
		id,
		item,
		price,
		seller,
		buyer,
		soldAt,
		you
	};
}
function readPublicSales(content, value) {
	if (!isFields(value) || !Array.isArray(value["sales"])) return null;
	return value["sales"].map((entry) => readPublicSale(content, entry)).filter((entry) => entry !== null);
}
function entriesOf(content, value) {
	return isFields(value) ? readEntries(content, value["entries"]) : null;
}
function refusalOf(code) {
	return AUCTION_REFUSALS.find((known) => known === code) ?? null;
}
function settled(answer, read, ok) {
	if (answer === null || answer.status === 408 || answer.status >= 500) return { kind: "failed" };
	if (ok.includes(answer.status)) {
		const value = read(answer.body);
		return value === null ? { kind: "failed" } : {
			kind: "ok",
			value
		};
	}
	const code = errorCodeOf(answer.body);
	if (answer.status === 401) return {
		kind: "refused",
		code: "unauthorized"
	};
	const refusal = refusalOf(code);
	if (refusal !== null) return {
		kind: "refused",
		code: refusal
	};
	if (answer.status === 404 || answer.status === 405) return { kind: "closed" };
	return { kind: "failed" };
}
function filterQuery(filters) {
	const query = new URLSearchParams();
	if (filters.slot !== null) query.set("slot", filters.slot);
	if (filters.rarity !== null) query.set("rarity", filters.rarity);
	if (filters.minLevel !== null) query.set("minLevel", String(filters.minLevel));
	if (filters.maxLevel !== null) query.set("maxLevel", String(filters.maxLevel));
	if (filters.maxPrice !== null) query.set("maxPrice", String(filters.maxPrice));
	query.set("sort", filters.sort);
	query.set("page", String(Math.min(AUCTION_API.maxPage, Math.max(1, Math.floor(filters.page)))));
	return query.toString();
}
function listingPath(listing, verb) {
	return `${AUCTION_API.listingsPath}/${encodeURIComponent(listing)}/${verb}`;
}
function createAuctionApi(baseUrl, fetchFn, content) {
	const get = (token, path, signal) => exchange(fetchFn, `${baseUrl}${path}`, {
		method: "GET",
		headers: headers(token),
		signal
	});
	const post = (token, path, body, signal) => exchange(fetchFn, `${baseUrl}${path}`, {
		method: "POST",
		headers: headers(token),
		body: JSON.stringify(body),
		signal
	});
	const entries = (body) => entriesOf(content, body);
	return {
		browse: async (token, filters, signal) => settled(await get(token, `${AUCTION_API.listingsPath}?${filterQuery(filters)}`, signal), (body) => readListingPage(content, body), [200]),
		mine: async (token, purse, signal) => settled(await get(token, `${AUCTION_API.mePath}?purse=${purse}`, signal), (body) => readMyAuction(content, body), [200]),
		list: async (token, sale, purse, signal) => settled(await post(token, AUCTION_API.listingsPath, offerBody(sale, purse), signal), (body) => {
			const listing = isFields(body) ? readListing(content, body["listing"]) : null;
			const read = entries(body);
			return listing === null || read === null ? null : {
				listing,
				entries: read
			};
		}, [200, 201]),
		buy: async (token, listing, price, purse, signal) => settled(await post(token, listingPath(listing, "buy"), {
			price,
			purse
		}, signal), entries, [200]),
		cancel: async (token, listing, purse, signal) => settled(await post(token, listingPath(listing, "cancel"), { purse }, signal), entries, [200]),
		collect: async (token, purse, signal) => settled(await post(token, AUCTION_API.collectPath, { purse }, signal), entries, [200]),
		history: async (token, signal) => settled(await get(token, AUCTION_API.historyPath, signal), (body) => readHistory(content, body), [200]),
		sales: async (token, signal) => settled(await exchange(fetchFn, `${baseUrl}${AUCTION_API.salesPath}`, token === null ? {
			method: "GET",
			signal
		} : {
			method: "GET",
			headers: headers(token),
			signal
		}), (body) => readPublicSales(content, body), [200]),
		price: async (token, ledger, signal) => settled(await get(token, `${AUCTION_API.pricePath}?item=${encodeURIComponent(ledger)}`, signal), readPriceSuggestion, [200])
	};
}
// src/hud/svg.ts
function svg(tag, className, parent, attributes) {
	const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
	if (className !== "") node.setAttribute("class", className);
	for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, String(value));
	if (parent !== null) parent.appendChild(node);
	return node;
}
// src/hud/dropdown.ts
var DROPDOWN = {
	gap: 4,
	margin: 8,
	caretBox: "0 0 10 6",
	caretPath: "M0.7 0.7 L5 5.3 L9.3 0.7",
	checkBox: "0 0 10 8",
	checkPath: "M0.8 4.2 L3.8 7 L9.2 1",
	strokeWidth: "1.4"
};
function snap(value, ratio) {
	return Math.round(value * ratio) / ratio;
}
function listSpot(anchor, width, height, view, ratio) {
	const room = view.right - view.left - DROPDOWN.margin * 2;
	const fitted = Math.min(width, room);
	const below = view.bottom - DROPDOWN.margin - (anchor.bottom + DROPDOWN.gap);
	const over = anchor.top - DROPDOWN.gap - (view.top + DROPDOWN.margin);
	const above = height > below && over > below;
	const maxHeight = Math.max(0, above ? over : below);
	const shown = Math.min(height, maxHeight);
	const left = Math.min(Math.max(anchor.left, view.left + DROPDOWN.margin), view.right - DROPDOWN.margin - fitted);
	const top = above ? anchor.top - DROPDOWN.gap - shown : anchor.bottom + DROPDOWN.gap;
	return {
		left: snap(left, ratio),
		top: snap(top, ratio),
		width: fitted,
		maxHeight,
		above
	};
}
function jumpTo(labels, from, letter) {
	const wanted = letter.toLowerCase();
	for (let step = 1; step <= labels.length; step += 1) {
		const index = (from + step) % labels.length;
		if ((labels[index] ?? "").toLowerCase().startsWith(wanted)) return index;
	}
	return null;
}
function isLetter(key) {
	return key.length === 1 && key !== " ";
}
function react(key, open, active, labels) {
	const last = labels.length - 1;
	if (last < 0) return { kind: "ignore" };
	if (!open) {
		if (key === "Enter" || key === " " || key === "ArrowDown" || key === "ArrowUp") return {
			kind: "open",
			active
		};
		if (key === "Home") return {
			kind: "open",
			active: 0
		};
		if (key === "End") return {
			kind: "open",
			active: last
		};
		if (isLetter(key)) {
			const found = jumpTo(labels, active, key);
			return found === null ? { kind: "hold" } : {
				kind: "open",
				active: found
			};
		}
		return { kind: "ignore" };
	}
	if (key === "ArrowDown") return {
		kind: "move",
		active: Math.min(last, active + 1)
	};
	if (key === "ArrowUp") return {
		kind: "move",
		active: Math.max(0, active - 1)
	};
	if (key === "Home") return {
		kind: "move",
		active: 0
	};
	if (key === "End") return {
		kind: "move",
		active: last
	};
	if (key === "Enter" || key === " ") return {
		kind: "choose",
		active
	};
	if (key === "Escape") return { kind: "close" };
	if (isLetter(key)) {
		const found = jumpTo(labels, active, key);
		return found === null ? { kind: "hold" } : {
			kind: "move",
			active: found
		};
	}
	return { kind: "ignore" };
}
var created = 0;
function glyph(parent, className, box, path) {
	svg("path", "", svg("svg", className, parent, {
		viewBox: box,
		"aria-hidden": "true",
		fill: "none",
		stroke: "currentColor",
		"stroke-width": DROPDOWN.strokeWidth,
		"stroke-linecap": "round",
		"stroke-linejoin": "round"
	}), { d: path });
}
function createDropdown(parent, options) {
	created += 1;
	const id = `dropdown-${created}`;
	const labels = options.choices.map((choice) => choice.label);
	const indexOf = (value) => Math.max(0, options.choices.findIndex((choice) => choice.value === value));
	let selected = indexOf(options.value);
	let active = selected;
	let opened = false;
	const button = el("button", "dropdown-button", parent);
	button.type = "button";
	button.setAttribute("role", "combobox");
	button.setAttribute("aria-haspopup", "listbox");
	button.setAttribute("aria-expanded", "false");
	button.setAttribute("aria-controls", id);
	button.setAttribute("aria-label", options.name);
	const face = el("span", "dropdown-face", button);
	const current = el("span", "dropdown-current", face);
	current.textContent = labels[selected] ?? "";
	for (const text of labels) {
		const ghost = el("span", "dropdown-ghost", face);
		ghost.textContent = text;
		ghost.setAttribute("aria-hidden", "true");
	}
	glyph(el("span", "dropdown-caret", button), "dropdown-caret-glyph", DROPDOWN.caretBox, DROPDOWN.caretPath);
	const list = el("div", "dropdown-list", options.layer);
	list.id = id;
	list.setAttribute("role", "listbox");
	list.setAttribute("aria-label", options.name);
	list.setAttribute("aria-hidden", "true");
	const rows = options.choices.map((choice, index) => {
		const row = el("div", "dropdown-option", list);
		row.id = `${id}-${index}`;
		row.setAttribute("role", "option");
		row.setAttribute("aria-selected", String(index === selected));
		el("span", "dropdown-option-label", row).textContent = choice.label;
		glyph(el("span", "dropdown-check", row), "dropdown-check-glyph", DROPDOWN.checkBox, DROPDOWN.checkPath);
		return row;
	});
	const markActive = (next) => {
		active = next;
		rows.forEach((row, index) => {
			row.classList.toggle("active", index === next);
		});
		const row = rows[next];
		if (row === void 0) return;
		button.setAttribute("aria-activedescendant", row.id);
		const top = row.offsetTop;
		const bottom = top + row.offsetHeight;
		if (top < list.scrollTop) list.scrollTop = top;
		else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
	};
	const fit = () => {
		face.style.minWidth = "";
		face.style.minWidth = `${Math.ceil(face.getBoundingClientRect().width)}px`;
	};
	fit();
	document.fonts.ready.then(fit);
	document.fonts.addEventListener("loadingdone", fit);
	const place = () => {
		const layerBox = options.layer.getBoundingClientRect();
		const box = button.getBoundingClientRect();
		const anchor = {
			left: box.left - layerBox.left,
			top: box.top - layerBox.top,
			right: box.right - layerBox.left,
			bottom: box.bottom - layerBox.top
		};
		list.style.maxHeight = "";
		list.style.maxWidth = "";
		list.style.width = "";
		list.style.minWidth = `${Math.ceil(box.width)}px`;
		const spot = listSpot(anchor, Math.ceil(Number.parseFloat(getComputedStyle(list).width)), list.offsetHeight, {
			left: 0,
			top: 0,
			right: layerBox.width,
			bottom: layerBox.height
		}, window.devicePixelRatio);
		list.style.left = `${spot.left}px`;
		list.style.top = `${spot.top}px`;
		list.style.maxHeight = `${spot.maxHeight}px`;
		list.style.width = `${spot.width}px`;
		list.classList.toggle("above", spot.above);
	};
	const onOutside = (event) => {
		const target = event.target;
		if (target instanceof Node && (list.contains(target) || button.contains(target))) return;
		close();
	};
	const onDetach = (event) => {
		if (event.target instanceof Node && list.contains(event.target)) return;
		close();
	};
	function close() {
		if (!opened) return;
		opened = false;
		list.classList.remove("open");
		list.setAttribute("aria-hidden", "true");
		button.classList.remove("open");
		button.setAttribute("aria-expanded", "false");
		button.removeAttribute("aria-activedescendant");
		window.removeEventListener("pointerdown", onOutside, true);
		window.removeEventListener("resize", close);
		window.removeEventListener("scroll", onDetach, true);
	}
	const open = (at) => {
		if (opened) {
			markActive(at);
			return;
		}
		opened = true;
		place();
		list.classList.add("open");
		list.setAttribute("aria-hidden", "false");
		button.classList.add("open");
		button.setAttribute("aria-expanded", "true");
		markActive(at);
		window.addEventListener("pointerdown", onOutside, true);
		window.addEventListener("resize", close);
		window.addEventListener("scroll", onDetach, true);
	};
	const select = (value) => {
		selected = indexOf(value);
		setText(current, labels[selected] ?? "", true);
		rows.forEach((row, index) => {
			row.setAttribute("aria-selected", String(index === selected));
		});
	};
	const choose = (index) => {
		const choice = options.choices[index];
		close();
		button.focus({ preventScroll: true });
		if (choice === void 0 || index === selected) return;
		select(choice.value);
		options.onChange(choice.value);
	};
	button.addEventListener("click", () => {
		if (opened) close();
		else open(selected);
	});
	button.addEventListener("keydown", (event) => {
		if (event.ctrlKey || event.metaKey || event.altKey) return;
		const reaction = react(event.key, opened, active, labels);
		if (reaction.kind === "ignore") return;
		event.preventDefault();
		event.stopPropagation();
		if (reaction.kind === "open" || reaction.kind === "move") open(reaction.active);
		else if (reaction.kind === "choose") choose(reaction.active);
		else if (reaction.kind === "close") {
			close();
			button.focus({ preventScroll: true });
		}
	});
	button.addEventListener("blur", close);
	list.addEventListener("pointerdown", (event) => event.preventDefault());
	list.addEventListener("mousedown", (event) => event.preventDefault());
	rows.forEach((row, index) => {
		row.addEventListener("pointermove", () => {
			if (index !== active) markActive(index);
		});
		row.addEventListener("click", () => choose(index));
	});
	new MutationObserver(() => {
		if (!options.host.classList.contains("open")) close();
	}).observe(options.host, {
		attributes: true,
		attributeFilter: ["class"]
	});
	return {
		button,
		list,
		value: () => options.choices[selected]?.value ?? "",
		select,
		close
	};
}
function pictureSource(base, own = null) {
	if (base.visual !== null) return {
		kind: "held",
		attachment: base.visual
	};
	if (own !== null) return {
		kind: "worn",
		piece: own.piece,
		frame: own.frame
	};
	const piece = base.wear[0];
	if (piece !== void 0) return {
		kind: "worn",
		piece
	};
	if (base.book !== null) return {
		kind: "book",
		base: base.id
	};
	if (base.keepsake !== null) return {
		kind: "keepsake",
		model: base.keepsake
	};
	return { kind: "none" };
}
function pictureKey(source) {
	let key = null;
	switch (source.kind) {
		case "held":
			key = source.attachment;
			break;
		case "worn":
			key = `worn:${source.frame === void 0 ? source.piece : wearKey(source.frame, source.piece)}`;
			break;
		case "book":
			key = `book:${source.base}`;
			break;
		case "keepsake": key = `keepsake:${source.model}`;
	}
	return key;
}
function hasPicture(base) {
	return base !== null && pictureSource(base).kind !== "none";
}
function pictureOfBase(base, own = null) {
	const source = pictureSource(base, own);
	const key = pictureKey(source);
	return key === null ? null : {
		key,
		source
	};
}
function pictureFor(content, base, rig) {
	return pictureOfBase(base, rig === null ? null : ownPiece(content, base, rig));
}
function pictureOf(content, item, rig = null) {
	const base = baseOf(content, item);
	return base === null ? null : pictureFor(content, base, rig);
}
function dropPictures(content, rig = null) {
	const found = /* @__PURE__ */ new Map();
	for (const base of content.itemBases.values()) {
		const picture = base.dropWeight > 0 ? pictureFor(content, base, rig) : null;
		if (picture !== null) found.set(picture.key, picture);
	}
	return [...found.values()];
}
function picturesOf(content, items, rig = null) {
	const seen = /* @__PURE__ */ new Set();
	const found = [];
	for (const item of items) {
		if (item === null) continue;
		const picture = pictureOf(content, item, rig);
		if (picture === null || seen.has(picture.key)) continue;
		seen.add(picture.key);
		found.push(picture);
	}
	return found;
}
function carriedPictures(content, player, rig = null) {
	const worn = ITEM_SLOTS.map((slot) => player.equipped[slot]);
	for (const member of player.company ?? []) worn.push(...Object.values(companyOutfit(member)), member.gear.charm);
	return picturesOf(content, [...worn, ...player.inventory], rig);
}
function goodsPictures(content, rig = null) {
	return picturesOf(content, content.trade.goods.map((_good, index) => goodItem(content, index)), rig);
}
function nextBatch(waiting, limit = 6) {
	return {
		now: waiting.slice(0, limit),
		later: waiting.slice(limit)
	};
}
export { setVar as A, replay as C, setData as D, setClass as E, writeText as M, setFlag as O, pulseClass as S, setAttr as T, arrange as _, nextBatch as a, label as b, pictureSource as c, AUCTION_API as d, createAuctionApi as f, approach as g, readPublicSales as h, hasPicture as i, tick as j, setText as k, createDropdown as l, readMarketPage as m, dropPictures as n, pictureKey as o, filterQuery as p, goodsPictures as r, pictureOf as s, carriedPictures as t, svg as u, clamp01 as v, retrigger as w, labelWhen as x, el as y };
