import { Du as affixValue, Hu as slotName, Iu as leanedWeight, Lu as legacyRare, Mu as itemLines, Pu as itemName, Ru as rarityOf, T as exchange, Vu as rollPool, Yu as isRatio, Zu as statLabel, id as ITEM_SLOTS, lp as isFields, yp as readServerUrl } from "./crest-icon-Bk1EVhFd.js";
import { t as loadContent } from "./content-DpyrLkZ-.js";
import { t as mountSiteHeader } from "./header-2WKvOSmy.js";
import { c as pictureSource, d as AUCTION_API, h as readPublicSales, l as createDropdown, m as readMarketPage, o as pictureKey, p as filterQuery, u as svg } from "./pictures-DFUxKpe4.js";
import { a as unfold, n as crossfade, r as reveal } from "./motion-CsPstU4H.js";
// src/armory/pictures.ts
var SHEET = {
	side: 11,
	percent: 100
};
var keys = [
	"rusted_blade",
	"worn_crossbow",
	"sword_1h",
	"field_hex_staff",
	"hand_crossbow",
	"greatsword",
	"worn:sackcloth_cowl",
	"worn:leather_hood",
	"worn:circlet",
	"worn:lens_mask",
	"worn:keeper_loupe",
	"worn:slit_mask",
	"worn:field_iron_helm",
	"worn:spangenhelm",
	"worn:norman_helm",
	"worn:sallet",
	"worn:barbute",
	"worn:visored_barbute",
	"worn:great_helm",
	"worn:visored_bascinet",
	"worn:hundsgugel",
	"worn:gothic_bascinet",
	"worn:horned_helm",
	"worn:spiked_war_helm",
	"worn:linen_shirt",
	"worn:sackcloth_robe",
	"worn:leather_vest",
	"worn:ringmail_hauberk",
	"worn:squall_hauberk",
	"worn:tanner_gloves",
	"worn:leather_bracers",
	"worn:wool_trousers",
	"worn:gravedigger_breeches",
	"worn:leather_leggings",
	"worn:worn_boots",
	"worn:strider_boots",
	"worn:traveller_coat",
	"worn:traveller_trousers",
	"worn:traveller_boots",
	"worn:gale_charm",
	"worn:ember_charm",
	"shortsword_bronze",
	"driftwood_staff",
	"hand_axe",
	"reed_crossbow",
	"tidecut_sabre",
	"flanged_mace",
	"keeper_rod",
	"iron_maul",
	"field_bearded_axe",
	"riverbreaker",
	"warden_broadsword",
	"warden_arbalest",
	"stormcaller_stave",
	"gale_repeater",
	"stormglass_longsword",
	"skinning_knife",
	"field_quarry_maul",
	"couriers_dirk",
	"ashwood_stave",
	"fordbreaker",
	"longwatch_arbalest",
	"windcutter",
	"thunderwood_staff",
	"cairn_maul",
	"stormlatch_repeater",
	"deepwater_staff",
	"gullwing_blade",
	"bearded_axe",
	"quarry_maul",
	"worn:stitched_tunic",
	"worn:warden_jerkin",
	"worn:salvaged_mail",
	"worn:stormwarden_plate",
	"worn:warden_field_gloves",
	"worn:mismatched_gloves",
	"worn:stitched_trousers",
	"worn:warden_field_breeches",
	"worn:odd_breeches",
	"worn:warden_field_boots",
	"worn:cast_off_boots",
	"worn:drover_smock",
	"worn:militia_tunic",
	"worn:open_jerkin",
	"worn:iron_vambraces",
	"worn:iron_greaves",
	"worn:iron_sabatons",
	"worn:blackened_plate",
	"worn:leather_boots",
	"worn:stormcrest_helm",
	"worn:storm_idol",
	"worn:tidestone_charm",
	"worn:gilded_token",
	"worn:wirethread_bracers",
	"worn:lantern_of_second_sounds",
	"worn:struck_hour_crown",
	"worn:legend_strider_boots",
	"millwheel",
	"worn:legend_leather_bracers",
	"worn:legend_warden_breeches",
	"worn:legend_tidestone_charm",
	"quietshot",
	"worn:tanned_gloves",
	"worn:legend_traveller_coat",
	"worn:legend_leather_boots",
	"groundbreaker",
	"worn:bellwether_helm",
	"worn:legend_blackened_plate",
	"worn:legend_storm_idol",
	"rainmaker",
	"worn:mist_treader_boots",
	"worn:legend_warden_boots",
	"worn:stormwarden_hauberk",
	"worn:legend_warden_gloves",
	"worn:legend_keeper_loupe",
	"worn:legend_gilded_token"
];
function picturePosition(base) {
	const key = pictureKey(pictureSource(base));
	const index = key === null ? -1 : keys.indexOf(key);
	if (index < 0) return null;
	const side = SHEET.side;
	const step = SHEET.percent / (side - 1);
	return `${index % side * step}% ${Math.floor(index / side) * step}%`;
}
// src/armory/places.ts
function reaches(content, base, lean) {
	return lean.zones.some((id) => {
		const zone = content.zones.get(id);
		return zone !== void 0 && Math.max(zone.level, zone.levelUpTo) >= base.minLevel;
	});
}
function placesOf(content, base) {
	if (!content.leaning) return [];
	return content.leans.filter((lean) => leanedWeight(content, base, lean) > base.dropWeight && reaches(content, base, lean)).map((lean) => lean.name);
}
// src/armory/rolls.ts
function ranges(content, slot, rarity, level) {
	if (rarity.affixMax === 0) return [];
	const strength = rarity.rollScale ?? 1;
	return rollPool(content, slot, rarity, level).map((affix) => ({
		affix,
		low: affixValue(affix, level, strength, affix.min),
		high: affixValue(affix, level, strength, affix.min + (affix.max - affix.min) * (1 - 1 / 4294967296))
	}));
}
function rollSpot(range, value) {
	if (range === void 0 || value < range.low || value > range.high) return { kind: "outside" };
	if (value === range.high) return { kind: "max" };
	return {
		kind: "inside",
		at: (value - range.low) / (range.high - range.low)
	};
}
// src/armory/view.ts
function node(tag, text = "", style = "") {
	const element = document.createElement(tag);
	element.textContent = text;
	element.className = style;
	return element;
}
function link(text, href) {
	const element = node("a", text);
	element.href = href;
	return element;
}
function button(text, action, selected) {
	const element = node("button", text);
	element.type = "button";
	if (selected !== void 0) element.setAttribute("aria-pressed", String(selected));
	element.addEventListener("click", action);
	return element;
}
function icon(base) {
	const element = node("span", "", "glyph");
	const position = picturePosition(base);
	if (position !== null) element.style.backgroundPosition = position;
	else element.hidden = true;
	element.setAttribute("aria-hidden", "true");
	return element;
}
function gold(price) {
	const element = node("b", "", "gold");
	element.append(price.toLocaleString("en-US"), node("span", " gold", "unseen"));
	return element;
}
function graded(text, rarity, tag) {
	const element = node(tag, text, "name");
	element.style.color = rarity.color;
	return element;
}
function identity(content, base, item) {
	const rarity = rarityOf(content, item);
	const heading = node("div", "", "identity");
	const words = node("div");
	const kind = base.slot === null ? "" : ` · ${slotName(base.slot)}`;
	words.append(graded(itemName(content, item), rarity, "h2"), node("small", `${rarity.name}${kind} · Level ${item.level}`));
	heading.append(icon(base), words);
	return heading;
}
function implicitText(content, item, preview = false) {
	return itemLines(content, item, preview).filter((line) => line.source === "implicit").map((line) => line.text).join(" · ");
}
function summaryText(content, item) {
	return item.unidentified === true ? "Unidentified" : itemLines(content, item).map((line) => line.text).join(" · ");
}
function amount(affix, value) {
	return isRatio(affix.stat, affix.op) ? `${Number((value * 100).toFixed(2))}%` : String(value);
}
function rolled(content, base, item) {
	const list = node("div", "", "rolls");
	if (base.slot === null) return list;
	const pool = ranges(content, base.slot, rarityOf(content, item), item.level);
	for (const roll of item.affixes) {
		const affix = content.affixes.get(roll.affix);
		if (affix === void 0) continue;
		const range = pool.find((entry) => entry.affix.id === affix.id);
		const spot = rollSpot(range, roll.value);
		const row = node("div", "", spot.kind);
		const value = node("b", amount(affix, roll.value));
		if (spot.kind === "max") value.append(node("span", ", highest roll", "unseen"));
		row.append(node("span", statLabel(affix.stat)), value);
		if (spot.kind === "outside") row.append(node("small", affix.rollCap !== void 0 && roll.value > affix.rollCap ? "Above the current cap" : "Outside current rolls"));
		else if (range !== void 0) {
			const track = node("i");
			track.style.setProperty("--roll", String(spot.kind === "max" ? 1 : spot.at));
			const span = node("small");
			span.append(amount(affix, range.low), track, amount(affix, range.high));
			row.append(span);
		}
		list.append(row);
	}
	return list;
}
function possible(content, base, item) {
	const body = node("div", "", "possible");
	if (base.slot === null) return body;
	const rarity = rarityOf(content, item);
	const pool = ranges(content, base.slot, rarity, item.level);
	if (pool.length > 0) {
		const count = rarity.affixMin === rarity.affixMax ? String(rarity.affixMax) : `${rarity.affixMin}–${rarity.affixMax}`;
		const table = node("dl");
		for (const { affix, low, high } of pool) {
			const row = node("div");
			row.append(node("dt", statLabel(affix.stat)), node("dd", low === high ? amount(affix, low) : `${amount(affix, low)}–${amount(affix, high)}`));
			table.append(row);
		}
		body.append(node("h3", `Rolls ${count} of these`), table);
	}
	if (rarity.id === "rare") body.append(link("Shared slot stats and roll limits →", "/guide/items/#rare-" + base.slot));
	const places = placesOf(content, base);
	if (base.dropWeight === 0) body.append(node("p", "Does not drop at random."));
	else if (places.length > 0) body.append(node("p", `Drops more in ${places.join(", ")}.`));
	return body;
}
// src/armory/browser.ts
function gearBrowser(root) {
	const bar = root.querySelector(".bar") ?? node("header", "", "bar");
	const filters = node("div", "", "filters");
	const grid = node("div", "", "split");
	const list = node("div", "", "catalog");
	const panel = node("article");
	const status = node("span", "", "unseen");
	const phone = window.matchMedia("(max-width: 760px)");
	let offset = 0;
	const back = button("← Back", () => {
		root.classList.remove("inspecting");
		if (root.dataset["page"] === "armory") history.replaceState(null, "", location.pathname);
		list.querySelector("[aria-pressed=true]")?.focus({ preventScroll: true });
		window.scrollTo(0, offset);
	});
	back.className = "return";
	phone.addEventListener("change", () => root.classList.remove("inspecting"));
	status.setAttribute("role", "status");
	bar.append(filters);
	grid.append(list, panel);
	root.append(bar, back, grid, status);
	return {
		bar,
		filters,
		list,
		panel,
		open() {
			if (!phone.matches) return;
			offset = window.scrollY;
			root.classList.add("inspecting");
			window.scrollTo(0, 0);
			back.focus({ preventScroll: true });
		},
		inspecting: () => !phone.matches || root.classList.contains("inspecting"),
		say(text) {
			status.textContent = text;
		},
		top() {
			list.scrollTop = 0;
			if (window.scrollY > 0) window.scrollTo(0, 0);
		}
	};
}
// src/armory/controls.ts
function segments(name, choices, value, onChange) {
	const element = node("div", "", "segments");
	element.setAttribute("role", "group");
	element.setAttribute("aria-label", name);
	element.style.setProperty("--count", String(choices.length));
	const buttons = choices.map((choice) => button(choice.label, () => {
		if (choice.value === current) return;
		select(choice.value);
		onChange(choice.value);
	}, false));
	let current = value;
	function select(next) {
		current = next;
		const at = Math.max(0, choices.findIndex((choice) => choice.value === next));
		element.style.setProperty("--at", String(at));
		buttons.forEach((entry, index) => entry.setAttribute("aria-pressed", String(index === at)));
	}
	select(value);
	element.append(node("span", "", "thumb"), ...buttons);
	return {
		element,
		select
	};
}
function picker(parent, layer, name, choices, value, onChange) {
	return createDropdown(parent, {
		layer,
		host: layer,
		name,
		choices,
		value,
		onChange
	});
}
function field(name) {
	const input = node("input", "", "field");
	input.type = "text";
	input.placeholder = name;
	input.autocomplete = "off";
	input.setAttribute("aria-label", name);
	return input;
}
// src/armory/feed.ts
var FEED = {
	maxPages: 100,
	maxGold: 1e6,
	minuteMs: 6e4,
	hourMinutes: 60,
	dayMinutes: 1440
};
function extend(feed, next) {
	const known = new Set(feed.rows.map((row) => row.id));
	const added = [];
	for (const row of next.rows) {
		if (known.has(row.id)) continue;
		known.add(row.id);
		added.push(row);
	}
	return {
		rows: [...feed.rows, ...added],
		page: next.page,
		more: next.more && next.page < FEED.maxPages
	};
}
function goldLimit(text) {
	const digits = text.replace(/\D/g, "");
	const value = Number(digits);
	return value === 0 ? null : Math.min(FEED.maxGold, value);
}
function age(from, now) {
	const minutes = Math.max(0, Math.floor((now - Date.parse(from)) / FEED.minuteMs));
	if (minutes < 1) return "now";
	if (minutes < FEED.hourMinutes) return `${minutes}m`;
	if (minutes < FEED.dayMinutes) return `${Math.floor(minutes / FEED.hourMinutes)}h`;
	return `${Math.floor(minutes / FEED.dayMinutes)}d`;
}
// src/armory/summary.ts
var HISTORY = { limit: 3 };
function whole(value) {
	return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}
function readSummary(body) {
	if (!isFields(body) || !whole(body["listed"]) || !Array.isArray(body["sales"]) || body["sales"].length > HISTORY.limit) return null;
	const rows = body["sales"];
	const sales = [];
	for (const row of rows) {
		if (!isFields(row)) return null;
		const { price, level, rarity, soldAt } = row;
		if (!whole(price) || price === 0 || !whole(level) || level === 0 || typeof rarity !== "string" || typeof soldAt !== "string" || !Number.isFinite(Date.parse(soldAt))) return null;
		sales.push({
			price,
			level,
			rarity,
			soldAt
		});
	}
	return {
		listed: body["listed"],
		sales
	};
}
// src/armory/prices.ts
var POLLING = {
	timeoutMs: 1e4,
	intervalMs: 3e4,
	freshMs: 25e3,
	debounceMs: 180
};
function shortDate(at) {
	const time = node("time", new Date(at).toLocaleDateString("en-US", {
		month: "short",
		day: "numeric"
	}));
	time.dateTime = at;
	return time;
}
function prices(content) {
	const server = readServerUrl(void 0);
	const known = /* @__PURE__ */ new Map();
	let section = node("section", "", "prices");
	let current = "";
	let shown = "";
	let request = null;
	let timer = 0;
	function draw(summary) {
		const heading = node("div");
		if (summary === null) heading.append(node("h3", "Sales unavailable"));
		else {
			const count = `${summary.listed.toLocaleString("en-US")} listed`;
			const target = `/auction/?base=${encodeURIComponent(current)}`;
			heading.append(node("h3", summary.sales.length === 0 ? "No sales yet" : "Last sales"));
			heading.append(summary.listed === 0 || location.pathname + location.search === target ? node("small", count) : link(`${count} →`, target));
		}
		section.replaceChildren(heading);
		for (const sale of summary?.sales ?? []) {
			const row = node("div");
			const rarity = content.rarities.find((r) => r.id === sale.rarity)?.name ?? sale.rarity;
			row.append(shortDate(sale.soldAt), node("span", `${rarity} · Lv ${sale.level}`), gold(sale.price));
			section.append(row);
		}
	}
	async function refresh() {
		if (request !== null || !section.isConnected || section.getClientRects().length === 0 || document.hidden) return;
		if (Date.now() - (known.get(current)?.at ?? -Infinity) < POLLING.freshMs) return;
		const controller = new AbortController();
		request = controller;
		const timeout = window.setTimeout(() => controller.abort(), POLLING.timeoutMs);
		const response = server.kind === "ok" ? await exchange(fetch, `${server.url}/v1/auction/summary?base=${encodeURIComponent(current)}`, {
			method: "GET",
			credentials: "omit",
			cache: "no-store",
			signal: controller.signal
		}) : null;
		window.clearTimeout(timeout);
		if (request !== controller) return;
		request = null;
		const answer = response?.status === 200 ? readSummary(response.body) : null;
		if (answer !== null) known.set(current, {
			summary: answer,
			at: Date.now()
		});
		const summary = answer ?? known.get(current)?.summary ?? null;
		const next = JSON.stringify(summary);
		if (next === shown) return;
		shown = next;
		unfold(section, () => draw(summary));
	}
	window.setInterval(() => {
		refresh();
	}, POLLING.intervalMs);
	document.addEventListener("visibilitychange", () => {
		refresh();
	});
	window.addEventListener("resize", () => {
		if (shown === "") refresh();
	});
	return (base) => {
		request?.abort();
		request = null;
		current = base;
		shown = "";
		section = node("section", "", "prices");
		section.setAttribute("aria-live", "polite");
		const last = known.get(base);
		if (last !== void 0) {
			shown = JSON.stringify(last.summary);
			draw(last.summary);
		}
		window.clearTimeout(timer);
		timer = window.setTimeout(() => {
			refresh();
		}, POLLING.debounceMs);
		return section;
	};
}
// src/armory/sales.ts
function filteredSales(content, sales, filters) {
	const { base, slot, rarity, maxPrice, sort } = filters;
	const matches = sales.filter((sale) => (base === null || base === sale.item.base) && (slot === null || content.itemBases.get(sale.item.base)?.slot === slot) && (rarity === null || rarity === sale.item.rarity) && (maxPrice === null || sale.price <= maxPrice));
	if (sort === "price") matches.sort((a, b) => a.price - b.price);
	return matches;
}
// src/armory/market.ts
var MARKET = {
	timeoutMs: 1e4,
	typingMs: 350,
	leadRows: 8,
	maxDigits: 9
};
var ANY$1 = "";
function offerOf(content, entry) {
	const base = content.itemBases.get(entry.item.base);
	if (base === void 0) return [];
	return [{
		id: entry.id,
		base,
		item: {
			...entry.item,
			uid: 0,
			ledger: entry.item.id
		},
		price: entry.price,
		seller: entry.seller,
		at: "soldAt" in entry ? entry.soldAt : entry.listedAt
	}];
}
function refreshIcon(parent) {
	const drawing = svg("svg", "", parent, {
		viewBox: "0 0 16 16",
		"aria-hidden": "true",
		fill: "none",
		stroke: "currentColor",
		"stroke-width": "1.5",
		"stroke-linecap": "round",
		"stroke-linejoin": "round"
	});
	svg("path", "", drawing, { d: "M13.2 8a5.2 5.2 0 1 1-1.6-3.75M13.2 2.2v2.9h-2.9" });
}
function market(root, content) {
	const server = readServerUrl(void 0);
	if (server.kind !== "ok") {
		root.append(node("p", "The market is offline in this build.", "note"));
		return;
	}
	const url = server.url;
	const only = content.itemBases.get(new URLSearchParams(location.search).get("base") ?? "");
	const marketFor = prices(content);
	const browser = gearBrowser(root);
	const { bar, filters, list, panel } = browser;
	const sorts = {
		listings: "price",
		sales: "newest"
	};
	let mode = "listings";
	let slot = null;
	let rarity = null;
	let maxPrice = null;
	let feed = {
		rows: [],
		page: 0,
		more: false
	};
	let rows = node("div", "", "rows");
	let active = "";
	let listed = {
		mode,
		query: ""
	};
	let request = null;
	let typing = 0;
	const heads = node("div", "", "heads cols");
	const when = node("span", "Listed", "at");
	heads.setAttribute("aria-hidden", "true");
	heads.append(node("span", "Item", "item"), node("span", "Lv", "lv"), node("span", "Stats", "stats"), node("span", "Seller", "seller"), when, node("span", "Price", "cost"));
	const stage = node("div", "", "stage");
	const late = node("div", "", "late");
	list.append(heads, late, stage);
	const ahead = new IntersectionObserver((entries) => {
		if (!entries.some((entry) => entry.isIntersecting)) return;
		ahead.disconnect();
		load(false);
	});
	const tabs = segments("View", [{
		value: "listings",
		label: "Listings"
	}, {
		value: "sales",
		label: "Sales"
	}], mode, (value) => {
		mode = value === "sales" ? "sales" : "listings";
		when.textContent = mode === "sales" ? "Sold" : "Listed";
		reveal(when);
		sort.select(sorts[mode]);
		load(true);
	});
	filters.before(tabs.element);
	const rarities = [{
		value: ANY$1,
		label: "All rarities"
	}, ...content.rarities.map((r) => ({
		value: r.id,
		label: r.name
	}))];
	const slots = [{
		value: ANY$1,
		label: "All slots"
	}, ...ITEM_SLOTS.map((id) => ({
		value: id,
		label: slotName(id)
	}))];
	const slotPicker = only === void 0 ? picker(filters, root, "Slot", slots, ANY$1, (value) => {
		slot = ITEM_SLOTS.find((id) => id === value) ?? null;
		load(true);
	}) : null;
	if (only !== void 0) {
		const chip = link(only.name, "/auction/");
		chip.className = "chip";
		chip.append(node("span", "×"));
		chip.setAttribute("aria-label", `${only.name}, show all items`);
		filters.append(chip);
	}
	const rarityPicker = picker(filters, root, "Rarity", rarities, ANY$1, (value) => {
		rarity = value === ANY$1 ? null : value;
		load(true);
	});
	const sort = picker(filters, root, "Sort", [{
		value: "price",
		label: "Cheapest"
	}, {
		value: "newest",
		label: "Newest"
	}], sorts[mode], (value) => {
		sorts[mode] = value === "newest" ? "newest" : "price";
		load(true);
	});
	const price = field("Max gold");
	price.inputMode = "numeric";
	price.maxLength = MARKET.maxDigits;
	const limit = () => {
		window.clearTimeout(typing);
		const next = goldLimit(price.value);
		if (next !== null && Number(price.value.replace(/\D/g, "")) > next) price.value = String(next);
		if (next === maxPrice) return;
		maxPrice = next;
		load(true);
	};
	price.addEventListener("input", () => {
		window.clearTimeout(typing);
		typing = window.setTimeout(limit, MARKET.typingMs);
	});
	price.addEventListener("keydown", (event) => {
		if (event.key === "Enter") limit();
	});
	filters.append(price);
	const reload = button("", () => {
		load(true);
	});
	reload.className = "reload";
	reload.setAttribute("aria-label", "Refresh");
	refreshIcon(reload);
	bar.append(reload);
	function clear() {
		window.clearTimeout(typing);
		slot = null;
		rarity = null;
		maxPrice = null;
		price.value = "";
		slotPicker?.select(ANY$1);
		rarityPicker.select(ANY$1);
		load(true);
	}
	function card(offer) {
		const { base, item } = offer;
		const body = node("div", "", "card");
		const deal = node("div", "", "deal");
		const from = node("small", `${offer.seller ?? "Unknown seller"} · `);
		from.append(shortDate(offer.at));
		deal.append(gold(offer.price), from);
		body.append(identity(content, base, item), deal);
		const links = node("footer");
		if (item.unidentified === true) body.append(node("p", "Identify it in game to see its stats."));
		else {
			body.append(node("p", implicitText(content, item), "stats"));
			if (base.slot !== null && legacyRare(item, base.slot)) body.append(node("small", "Built-in stats of its own base. Most rares share the stats of their slot."));
			if (base.power !== null) body.append(node("p", base.power.text, "power"));
			if (item.affixes.length > 0) body.append(rolled(content, base, item));
			body.append(marketFor(base.id));
			links.append(link("View in Armory", `/armory/?base=${base.id}&level=${item.level}&rarity=${item.rarity}`));
		}
		if (mode === "listings") links.append(link("Buy in the Hideout", "/play/"));
		if (links.childElementCount > 0) body.append(links);
		return body;
	}
	function select(offer, row) {
		rows.querySelector("[aria-pressed=true]")?.setAttribute("aria-pressed", "false");
		row.setAttribute("aria-pressed", "true");
		active = offer.id;
		crossfade(panel, card(offer));
	}
	function rowOf(offer, now) {
		const { base, item } = offer;
		const grade = rarityOf(content, item);
		const row = button("", () => {
			select(offer, row);
			browser.open();
		}, false);
		row.className = "cols";
		const name = graded(itemName(content, item), grade, "span");
		name.append(node("span", ` ${grade.name}`, "unseen"));
		const cost = gold(offer.price);
		cost.classList.add("cost");
		row.append(icon(base), name, node("span", String(item.level), "lv"), node("span", summaryText(content, item), "stats"), node("span", offer.seller ?? "Unknown", "seller"), node("span", age(offer.at, now), "at"), cost);
		return row;
	}
	function grow(offers) {
		const now = Date.now();
		const added = offers.map((offer) => rowOf(offer, now));
		rows.append(...added);
		follow();
		return added;
	}
	function ending(label, run) {
		rows.querySelector(".again")?.remove();
		const again = button(label, () => {
			again.remove();
			run();
		});
		again.className = "again";
		rows.append(again);
		reveal(again);
	}
	function follow() {
		rows.querySelector(".again")?.remove();
		const lead = [...rows.children].at(-MARKET.leadRows) ?? rows.children[0];
		if (feed.more && lead !== void 0) ahead.observe(lead);
	}
	function note(text, action, run) {
		const message = node("div", "", "note");
		message.append(node("p", text), button(action, run));
		root.toggleAttribute("data-bare", true);
		active = "";
		rows = message;
		crossfade(stage, message);
		browser.say(text);
	}
	function show() {
		if (feed.rows.length === 0) {
			const filtered = slot !== null || rarity !== null || maxPrice !== null;
			note("Nothing here right now.", filtered ? "Clear filters" : "Refresh", filtered ? clear : () => {
				load(true);
			});
			return;
		}
		root.toggleAttribute("data-bare", false);
		rows = node("div", "", "rows");
		const added = grow(feed.rows);
		crossfade(stage, rows);
		browser.say(`${feed.rows.length} ${mode} shown`);
		const kept = Math.max(0, feed.rows.findIndex((offer) => offer.id === active));
		const offer = feed.rows[kept];
		const row = added[kept];
		if (offer === void 0 || row === void 0) return;
		if (offer.id === active) row.setAttribute("aria-pressed", "true");
		else select(offer, row);
	}
	function queryFor(page) {
		const query = new URLSearchParams(filterQuery({
			slot,
			rarity,
			sort: sorts[mode],
			maxPrice,
			page,
			minLevel: null,
			maxLevel: null
		}));
		if (only !== void 0) query.set("base", only.id);
		return query.toString();
	}
	async function ask(page, signal) {
		const sales = mode === "sales";
		const path = sales ? AUCTION_API.salesPath : `/v1/auction/public?${queryFor(page)}`;
		const response = await exchange(fetch, url + path, {
			method: "GET",
			credentials: "omit",
			cache: "no-store",
			signal
		});
		if (response?.status === 429) return {
			kind: "failed",
			why: "Too many requests. Try again in a minute."
		};
		if (response?.status === 200 && sales) {
			const sold = readPublicSales(content, response.body);
			if (sold !== null) return {
				kind: "ok",
				feed: {
					rows: filteredSales(content, sold, {
						base: only?.id ?? null,
						slot,
						rarity,
						maxPrice,
						sort: sorts.sales
					}).flatMap((sale) => offerOf(content, sale)),
					page: 1,
					more: false
				}
			};
		} else if (response?.status === 200) {
			const live = readMarketPage(content, response.body);
			if (live !== null) return {
				kind: "ok",
				feed: {
					rows: live.listings.flatMap((listing) => offerOf(content, listing)),
					page,
					more: live.more
				}
			};
		}
		return {
			kind: "failed",
			why: "The auction house did not answer."
		};
	}
	function warn(text) {
		if (text !== "") browser.say(text);
		if (late.textContent === text) return;
		unfold(late, () => late.replaceChildren(...text === "" ? [] : [node("p", text)]));
	}
	async function load(fresh) {
		request?.abort();
		ahead.disconnect();
		const controller = new AbortController();
		const asked = {
			mode,
			query: queryFor(1)
		};
		request = controller;
		const timer = window.setTimeout(() => controller.abort(), MARKET.timeoutMs);
		if (fresh) {
			stage.inert = true;
			root.toggleAttribute("data-busy", true);
		}
		const answer = await ask(fresh ? 1 : feed.page + 1, controller.signal);
		window.clearTimeout(timer);
		if (request !== controller) return;
		request = null;
		stage.inert = false;
		root.toggleAttribute("data-busy", false);
		if (fresh && answer.kind === "failed" && feed.rows.length > 0 && asked.mode === listed.mode) {
			warn(`${answer.why} This is the last list.`);
			if (asked.query === listed.query) follow();
			else if (feed.more) ending("Try again", () => {
				load(true);
			});
			return;
		}
		if (fresh) {
			warn("");
			browser.top();
			if (answer.kind === "ok") {
				feed = answer.feed;
				listed = asked;
				show();
			} else {
				feed = {
					rows: [],
					page: 0,
					more: false
				};
				note(answer.why, "Retry", () => {
					load(true);
				});
			}
			return;
		}
		if (answer.kind === "failed") {
			ending("Load more", () => {
				load(false);
			});
			return;
		}
		const before = feed.rows.length;
		feed = extend(feed, answer.feed);
		for (const row of grow(feed.rows.slice(before))) reveal(row);
	}
	load(true);
}
// src/armory/main.ts
var ANY = "";
function armory(root, content) {
	const marketFor = prices(content);
	const query = new URLSearchParams(location.search);
	const gear = [...content.itemBases.values()].filter((base) => base.slot !== null);
	const browser = gearBrowser(root);
	const { list, panel, filters } = browser;
	const stage = node("div", "", "stage");
	list.append(stage);
	let slot = null;
	let legendary = false;
	let selected = gear.find((base) => base.id === query.get("base"));
	let drawn;
	const requested = Number(query.get("level"));
	let level = Number.isInteger(requested) ? Math.min(content.player.xp.maxLevel, Math.max(1, requested)) : 1;
	let quality = query.get("rarity") ?? "rare";
	function details(base) {
		drawn = base;
		const choices = content.rarities.filter((r) => r.powers === (base.power !== null));
		let rarity = choices.find((r) => r.id === quality) ?? choices.at(-1);
		if (rarity === void 0) return;
		const slider = node("input");
		slider.type = "range";
		slider.min = String(base.minLevel);
		slider.max = String(content.player.xp.maxLevel);
		slider.value = String(Math.max(level, base.minLevel));
		const label = node("label");
		const caption = node("span");
		label.append(caption, slider);
		const tune = node("div", "", "tune");
		if (choices.length > 1) tune.append(segments("Rarity", choices.map((r) => ({
			value: r.id,
			label: r.name
		})), rarity.id, (value) => {
			quality = value;
			rarity = choices.find((r) => r.id === value) ?? rarity;
			crossfade(body, view());
			sync();
		}).element);
		tune.append(label);
		const body = node("div", "", "live");
		const sample = () => ({
			uid: 0,
			base: base.id,
			rarity: rarity?.id ?? quality,
			level: slider.valueAsNumber,
			affixes: [],
			ledger: null
		});
		const view = () => {
			const item = sample();
			const { min, max, valueAsNumber } = slider;
			caption.textContent = `Level ${item.level}`;
			slider.style.setProperty("--fill", String((valueAsNumber - Number(min)) / Math.max(1, Number(max) - Number(min))));
			const part = node("div", "", "card");
			part.append(identity(content, base, item), node("p", implicitText(content, item, true), "stats"));
			if (base.power !== null) part.append(node("p", base.power.text, "power"));
			part.append(possible(content, base, item));
			return part;
		};
		const sync = () => {
			const target = `?base=${base.id}&level=${slider.value}&rarity=${rarity?.id ?? quality}`;
			if (browser.inspecting() && location.search !== target) history.replaceState(null, "", target);
		};
		slider.addEventListener("input", () => {
			level = slider.valueAsNumber;
			body.replaceChildren(view());
		});
		slider.addEventListener("change", sync);
		body.append(view());
		sync();
		const card = node("div", "", "card");
		card.append(tune, body, marketFor(base.id));
		crossfade(panel, card);
	}
	const search = field("Search gear or stats");
	search.addEventListener("input", draw);
	const slots = [{
		value: ANY,
		label: "All slots"
	}, ...ITEM_SLOTS.map((id) => ({
		value: id,
		label: slotName(id)
	}))];
	filters.append(search);
	const slotPicker = picker(filters, root, "Slot", slots, ANY, (value) => {
		slot = ITEM_SLOTS.find((id) => id === value) ?? null;
		draw();
	});
	const grades = segments("Show", [{
		value: "all",
		label: "All"
	}, {
		value: "legendary",
		label: "Legendary"
	}], "all", (value) => {
		legendary = value === "legendary";
		draw();
	});
	filters.append(grades.element);
	function clear() {
		search.value = "";
		slot = null;
		legendary = false;
		slotPicker.select(ANY);
		grades.select("all");
		draw();
	}
	function draw() {
		const term = search.value.trim().toLowerCase();
		const results = gear.filter((base) => {
			if (base.slot === null || slot !== null && base.slot !== slot || legendary && base.power === null) return false;
			const words = [
				base.name,
				base.weaponKind ?? "",
				base.power?.text ?? "",
				slotName(base.slot)
			];
			for (const affix of content.affixes.values()) if (affix.slots.includes(base.slot)) words.push(affix.label, statLabel(affix.stat));
			return words.join(" ").toLowerCase().includes(term);
		});
		browser.say(`${results.length} of ${gear.length} items`);
		browser.top();
		root.toggleAttribute("data-bare", results.length === 0);
		if (results.length === 0) {
			const message = node("div", "", "note");
			message.append(node("p", "No gear matches."), button("Clear filters", clear));
			crossfade(stage, message);
			return;
		}
		if (selected === void 0 || !results.includes(selected)) selected = results[0];
		const tiles = node("div", "", "tiles");
		for (const base of results) {
			if (base.slot === null) continue;
			const grade = base.power === null ? void 0 : content.rarities.find((r) => r.powers);
			const pick = button("", () => {
				tiles.querySelector("[aria-pressed=true]")?.setAttribute("aria-pressed", "false");
				pick.setAttribute("aria-pressed", "true");
				selected = base;
				browser.open();
				details(base);
			}, selected === base);
			const words = node("span");
			const name = grade === void 0 ? node("span", base.name, "name") : graded(base.name, grade, "span");
			if (grade !== void 0) name.append(node("span", ` ${grade.name}`, "unseen"));
			words.append(name, node("small", `${slotName(base.slot)} · Lv ${base.minLevel}`));
			pick.append(icon(base), words);
			tiles.append(pick);
		}
		crossfade(stage, tiles);
		if (selected !== void 0 && selected !== drawn) details(selected);
		const active = tiles.querySelector("[aria-pressed=true]");
		if (active instanceof HTMLElement && active.offsetTop + active.offsetHeight > list.clientHeight) list.scrollTop = active.offsetTop;
	}
	if (selected !== void 0) browser.open();
	draw();
}
var header = document.querySelector("[data-site-header]");
if (header !== null) mountSiteHeader(header);
var root = document.getElementById("gear-root");
if (root !== null) {
	const content = loadContent();
	if (root.dataset["page"] === "auction") market(root, content);
	else armory(root, content);
}
