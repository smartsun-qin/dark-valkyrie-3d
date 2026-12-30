// src/parsed-url.ts
function parsedUrl(text) {
	try {
		return new URL(text);
	} catch {
		return null;
	}
}
// src/track/acquisition.ts
var CAMPAIGN_SOURCES = [
	"stream",
	"clip",
	"discord",
	"friend",
	"portal",
	"creator",
	"producthunt"
];
var AI_SOURCES = [
	"chatgpt",
	"perplexity",
	"gemini",
	"copilot",
	"claude"
];
var ACQUISITION_SOURCES = [...CAMPAIGN_SOURCES, ...AI_SOURCES];
var AI_HOSTS = {
	chatgpt: ["chatgpt.com", "chat.openai.com"],
	perplexity: ["perplexity.ai"],
	gemini: ["gemini.google.com", "bard.google.com"],
	copilot: ["copilot.microsoft.com", "copilot.cloud.microsoft"],
	claude: ["claude.ai"]
};
function isAcquisitionSource(tag) {
	return ACQUISITION_SOURCES.some((source) => source === tag);
}
function underHost(host, root) {
	return host === root || host.endsWith(`.${root}`);
}
function hostSource(host) {
	const bare = host.toLowerCase().replace(/\.$/, "");
	if (bare === "") return null;
	return AI_SOURCES.find((source) => AI_HOSTS[source].some((root) => underHost(bare, root))) ?? null;
}
function tagSource(tag) {
	if (isAcquisitionSource(tag)) return tag;
	return hostSource(tag.replace(/^https?:\/\//, "").split(/[/?#]/)[0] ?? "");
}
function referrerSource(referrer) {
	const url = parsedUrl(referrer);
	if (url === null) return null;
	return url.protocol === "https:" || url.protocol === "http:" ? hostSource(url.hostname) : null;
}
function acquisitionSource(search, referrer = "") {
	const tag = new URLSearchParams(search).get("utm_source")?.trim().toLowerCase() ?? "";
	return (tag === "" ? null : tagSource(tag)) ?? referrerSource(referrer);
}
// src/title-gate/frame.ts
var GATE_WINDOWS = {
	wide: {
		left: -12.6,
		right: 12.6,
		low: -3.1,
		high: 11.075
	},
	tall: {
		left: -5.3,
		right: 5.3,
		low: -7.2,
		high: 15.74
	},
	door: {
		left: -3.75,
		right: 3.75,
		low: -.2,
		high: 7
	},
	passage: {
		left: -3.2,
		right: 3.2,
		low: .1,
		high: 6.4
	}
};
var GATE_FRAME = {
	tallBelow: .7,
	near: .2,
	far: 160,
	keystone: 8.88,
	middle: 4.35,
	head: {
		from: .155,
		fades: .08,
		atAspect: 16 / 9
	},
	aside: {
		above: 2.12,
		lowAbove: 1.95,
		lowBelow: 840,
		head: .07
	}
};
function gateAside(width, height) {
	const { above, lowAbove, lowBelow } = GATE_FRAME.aside;
	const aspect = width / Math.max(1, height);
	return aspect >= above || aspect >= lowAbove && height <= lowBelow;
}
function gateTop(width, height, up) {
	const { keystone, middle, head, aside } = GATE_FRAME;
	const aspect = width / Math.max(1, height);
	const room = gateAside(width, height) ? aside.head : head.from - head.fades * (aspect - head.atAspect);
	return Math.min(GATE_WINDOWS.wide.high, keystone + room * up, middle + up / 2);
}
function gateView(width, height, plate) {
	const aspect = width / Math.max(1, height);
	const name = plate ?? (aspect <= GATE_FRAME.tallBelow ? "tall" : "wide");
	const whole = GATE_WINDOWS[name];
	const across = whole.right - whole.left;
	const up = whole.high - whole.low;
	const metre = Math.max(width / across, height / up);
	const halfAcross = width / metre / 2;
	const halfUp = height / metre / 2;
	const high = name === "tall" ? (whole.low + whole.high) / 2 + halfUp : gateTop(width, height, halfUp * 2);
	return {
		name,
		window: {
			left: -halfAcross,
			right: halfAcross,
			low: high - 2 * halfUp,
			high
		}
	};
}
// src/title-gate/panorama.ts
var STORM_SKY = {
	url: new URL("/dark-valkyrie-3d/assets/sky-DiSSse-k.webp", "" + import.meta.url).href,
	pitch: 11.14275024,
	centre: .5126994556,
	width: 4096,
	height: 2048,
	drift: .006
};
// src/title-gate/pictures.ts
var SHARED = {
	sky: STORM_SKY.url,
	far: new URL("/dark-valkyrie-3d/assets/far-Dd-tC2-_.webp", "" + import.meta.url).href,
	posts: new URL("/dark-valkyrie-3d/assets/posts-cIV2CLQS.webp", "" + import.meta.url).href,
	doors: new URL("/dark-valkyrie-3d/assets/doors-qwMXOWAe.webp", "" + import.meta.url).href,
	relief: new URL("/dark-valkyrie-3d/assets/relief-BExPS-Ly.webp", "" + import.meta.url).href,
	bars: new URL("/dark-valkyrie-3d/assets/bars-gm6VCeBG.webp", "" + import.meta.url).href,
	passage: new URL("/dark-valkyrie-3d/assets/passage-jsJHE2RX.webp", "" + import.meta.url).href
};
var PLATES = {
	wide: {
		...SHARED,
		plate: new URL("/dark-valkyrie-3d/assets/wide-fS_6wEO9.webp", "" + import.meta.url).href,
		shares: new URL("/dark-valkyrie-3d/assets/wide-shares-CSChIYAu.webp", "" + import.meta.url).href,
		depth: new URL("/dark-valkyrie-3d/assets/wide-depth-BHQTvE_k.webp", "" + import.meta.url).href
	},
	tall: {
		...SHARED,
		plate: new URL("/dark-valkyrie-3d/assets/tall-DiQKHod0.webp", "" + import.meta.url).href,
		shares: new URL("/dark-valkyrie-3d/assets/tall-shares-DmxYOpml.webp", "" + import.meta.url).href,
		depth: new URL("/dark-valkyrie-3d/assets/tall-depth-D4cXflRZ.webp", "" + import.meta.url).href
	}
};
function gateUrls(plate) {
	return PLATES[plate];
}
// src/when-idle.ts
var WHEN_IDLE = { waitMs: 1500 };
function whenIdle(work) {
	if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(work, { timeout: WHEN_IDLE.waitMs });
	else window.setTimeout(work, WHEN_IDLE.waitMs);
}
// src/landing/leave.ts
var LEAVE = {
	linkSelector: "a.play",
	leavingClass: "leaving",
	durationToken: "--spring-snappy-ms",
	fallbackMs: 260,
	msPerSecond: 1e3,
	abandonKey: "Escape",
	abandonEvent: "navigateerror"
};
function fadesOut(click) {
	if (click.defaultPrevented || click.button !== 0) return false;
	return !click.metaKey && !click.ctrlKey && !click.shiftKey && !click.altKey;
}
function leaveMs(token) {
	const trimmed = token.trim();
	const parsed = Number.parseFloat(trimmed);
	if (!Number.isFinite(parsed) || parsed < 0) return LEAVE.fallbackMs;
	return trimmed.endsWith("s") && !trimmed.endsWith("ms") ? parsed * LEAVE.msPerSecond : parsed;
}
function fadePageOut() {
	document.body.classList.add(LEAVE.leavingClass);
	const ms = leaveMs(getComputedStyle(document.documentElement).getPropertyValue(LEAVE.durationToken));
	return new Promise((resolve) => {
		window.setTimeout(resolve, ms);
	});
}
function wireLeave() {
	let pending = null;
	document.addEventListener("click", (event) => {
		const target = event.target;
		const link = target instanceof Element ? target.closest(LEAVE.linkSelector) : null;
		if (!(link instanceof HTMLAnchorElement) || !fadesOut(event)) return;
		event.preventDefault();
		document.body.classList.add(LEAVE.leavingClass);
		const ms = leaveMs(getComputedStyle(document.documentElement).getPropertyValue(LEAVE.durationToken));
		if (pending !== null) window.clearTimeout(pending);
		pending = window.setTimeout(() => {
			pending = null;
			window.location.assign(link.href);
		}, ms);
	});
	const restore = () => {
		if (pending !== null) window.clearTimeout(pending);
		pending = null;
		document.body.classList.remove(LEAVE.leavingClass);
	};
	window.addEventListener("pageshow", (event) => {
		if (event.persisted) restore();
	});
	window.addEventListener("keydown", (event) => {
		if (event.key === LEAVE.abandonKey) restore();
	});
	const navigation = Reflect.get(window, "navigation");
	if (navigation instanceof EventTarget) navigation.addEventListener(LEAVE.abandonEvent, restore);
}
export { gateUrls as a, acquisitionSource as c, whenIdle as i, parsedUrl as l, fadePageOut as n, STORM_SKY as o, wireLeave as r, gateView as s, LEAVE as t };
