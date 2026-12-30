import { D as fetchSiteGitHubEndpoint, bp as readServerUrl } from "./crest-icon-BS08CHUG.js";
/* empty css               */
import { S as createLobbyApi, c as sanitizeInviteName } from "./invite-link-BB3dmsrm.js";
import { a as gateUrls, c as acquisitionSource, i as whenIdle, r as wireLeave, s as gateView, t as LEAVE } from "./leave-DQNNQVt0.js";
import { t as mountSiteHeader } from "./header-BZBkqYhV.js";
// src/landing/changelog.ts
var REVEAL = {
	armedClass: "armed",
	seenClass: "seen",
	stepProperty: "--changelog-step",
	threshold: .15,
	maxSteps: 8
};
function revealStart(top, viewportHeight, reduced) {
	return !reduced && top > viewportHeight ? "armed" : "shown";
}
function revealStep(index) {
	return Math.min(index, REVEAL.maxSteps);
}
function mountChangelog(section) {
	const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
	if (revealStart(section.getBoundingClientRect().top, window.innerHeight, reduced) === "shown") return;
	[...section.querySelectorAll(".changelog-head, .changelog-summary, .changelog-lines li, .changelog-pick")].forEach((part, index) => part.style.setProperty(REVEAL.stepProperty, String(revealStep(index))));
	section.classList.add(REVEAL.armedClass);
	new IntersectionObserver((entries, observer) => {
		if (!entries.some((entry) => entry.isIntersecting)) return;
		section.classList.add(REVEAL.seenClass);
		observer.disconnect();
	}, { threshold: REVEAL.threshold }).observe(section);
}
// src/landing/changelog-entry.ts
var section = document.querySelector("section.changelog");
if (section instanceof HTMLElement) mountChangelog(section);
// src/landing/media-play.ts
var MEDIA = {
	nearMargin: "400px 0px",
	slowConnections: [
		"slow-2g",
		"2g",
		"3g"
	],
	playShare: .35,
	onClass: "on",
	reducedQuery: "(prefers-reduced-motion: reduce)"
};
function shouldPlay(state) {
	return state.onScreen && !state.tabHidden && !state.reducedMotion;
}
function shouldStream(reduced, sparing, connection) {
	return !reduced && !sparing && !MEDIA.slowConnections.some((slow) => slow === connection);
}
function fillSources(video) {
	let filled = false;
	for (const source of video.querySelectorAll("source[data-src]")) {
		const src = source.dataset["src"] ?? "";
		if (src === "") continue;
		source.src = src;
		source.removeAttribute("data-src");
		filled = true;
	}
	if (filled) video.load();
	return filled;
}
function reducedMotion() {
	return window.matchMedia(MEDIA.reducedQuery).matches;
}
function hasConnection(value) {
	return typeof value === "object" && value !== null && "connection" in value && typeof value.connection === "object" && value.connection !== null;
}
function saveData() {
	return hasConnection(navigator) && navigator.connection.saveData === true;
}
function connectionType() {
	return hasConnection(navigator) ? navigator.connection.effectiveType : void 0;
}
function syncPlayback(video, state) {
	if (shouldPlay(state)) {
		video.play().catch(() => void 0);
		return;
	}
	video.pause();
}
// src/landing/ahead.ts
var AHEAD = {
	signs: [
		"pointerover",
		"pointerdown",
		"focusin"
	],
	settleMs: 2500
};
function gatePicture(width, height) {
	return gateUrls(gateView(width, height).name).plate;
}
function createAhead(ask, thrifty) {
	let asked = false;
	const once = (hurry) => {
		if (asked) return;
		asked = true;
		ask(hurry);
	};
	return {
		reached: () => once("high"),
		settled() {
			if (!thrifty) once("low");
		}
	};
}
function wireAhead() {
	const ahead = createAhead((hurry) => {
		const picture = new Image();
		picture.fetchPriority = hurry;
		picture.src = gatePicture(window.innerWidth, window.innerHeight);
	}, saveData());
	const notice = (event) => {
		if (event.target instanceof Element && event.target.closest(LEAVE.linkSelector) !== null) ahead.reached();
	};
	for (const sign of AHEAD.signs) document.addEventListener(sign, notice, { passive: true });
	const rest = () => void window.setTimeout(() => whenIdle(() => ahead.settled()), AHEAD.settleMs);
	if (document.readyState === "complete") rest();
	else window.addEventListener("load", rest, { once: true });
}
// src/landing/clips.ts
function mountClips(root) {
	const frame = root.querySelector(".clip-frame");
	const clips = [...root.querySelectorAll("video.clip-video")];
	const choices = [...root.querySelectorAll(".shots button")];
	const first = clips[0];
	if (frame === null || first === void 0) return;
	let current = first;
	let visible = false;
	let resume = shouldStream(reducedMotion(), saveData(), connectionType());
	const start = () => {
		if (document.hidden || !visible || !resume || !current.muted) return;
		current.play().catch(() => void 0);
	};
	const update = () => {
		if (visible && !document.hidden) start();
		else if (!current.paused) {
			resume = current.muted;
			current.pause();
		}
	};
	for (const clip of clips) {
		clip.addEventListener("pause", () => {
			if (clip === current && visible && !document.hidden && clip.paused) resume = false;
		});
		clip.addEventListener("play", () => {
			if (clip !== current || document.hidden) clip.pause();
		});
		clip.addEventListener("waiting", () => {
			if (clip === current) frame.classList.add("buffering");
		});
		for (const event of [
			"playing",
			"pause",
			"error",
			"canplay"
		]) clip.addEventListener(event, () => {
			if (clip === current) frame.classList.remove("buffering");
		});
	}
	for (const button of choices) button.addEventListener("click", () => {
		const next = clips.find((clip) => clip.id === button.getAttribute("aria-controls"));
		if (next === void 0 || next === current) return;
		current.pause();
		current.muted = true;
		current.hidden = true;
		frame.classList.remove("buffering");
		current = next;
		current.hidden = false;
		current.currentTime = 0;
		for (const choice of choices) choice.setAttribute("aria-pressed", String(choice === button));
		resume = true;
		start();
	});
	new IntersectionObserver((entries, observer) => {
		if (!entries.some((entry) => entry.isIntersecting)) return;
		for (const clip of clips) clip.poster = clip.dataset["poster"] ?? "";
		observer.disconnect();
	}, { rootMargin: MEDIA.nearMargin }).observe(frame);
	new IntersectionObserver((entries) => {
		for (const entry of entries) visible = entry.isIntersecting && entry.intersectionRatio >= MEDIA.playShare;
		update();
	}, { threshold: [0, MEDIA.playShare] }).observe(frame);
	document.addEventListener("visibilitychange", update);
}
// src/landing/hero.ts
var HERO = {
	fallback: "man",
	startAfterLoadMs: 300
};
function readPick(value) {
	return value === "woman" || value === "man" ? value : HERO.fallback;
}
function fillStill(stage, pick) {
	const picture = stage.querySelector(`[data-hero-still="${pick}"]`);
	if (picture === null) return;
	for (const source of picture.querySelectorAll("source[data-srcset]")) {
		source.srcset = source.dataset["srcset"] ?? "";
		source.removeAttribute("data-srcset");
	}
	const img = picture.querySelector("img[data-src]");
	if (img === null) return;
	img.src = img.dataset["src"] ?? "";
	img.removeAttribute("data-src");
}
function loopOf(stage, pick) {
	return stage.querySelector(`video[data-hero-loop="${pick}"]`);
}
function afterLoad(start) {
	const later = () => {
		window.setTimeout(start, HERO.startAfterLoadMs);
	};
	if (document.readyState === "complete") later();
	else window.addEventListener("load", later, { once: true });
}
function mountHero(stage, picks) {
	const stream = shouldStream(reducedMotion(), saveData(), connectionType());
	let pick = readPick(stage.dataset["hero"]);
	let onScreen = false;
	let started = false;
	const sync = () => {
		for (const choice of ["man", "woman"]) {
			const video = loopOf(stage, choice);
			if (video !== null) syncPlayback(video, {
				onScreen: onScreen && choice === pick,
				tabHidden: document.hidden,
				reducedMotion: !stream
			});
		}
	};
	const startLoop = (choice) => {
		const video = loopOf(stage, choice);
		if (video === null || !stream || !started || !onScreen) return;
		if (fillSources(video)) video.addEventListener("playing", () => video.classList.add(MEDIA.onClass), { once: true });
		sync();
	};
	const choose = (choice) => {
		pick = choice;
		fillStill(stage, choice);
		stage.dataset["hero"] = choice;
		for (const button of picks) button.setAttribute("aria-pressed", String(readPick(button.dataset["pick"]) === choice));
		startLoop(choice);
		sync();
	};
	for (const button of picks) {
		const choice = readPick(button.dataset["pick"]);
		button.addEventListener("pointerenter", () => fillStill(stage, choice), { once: true });
		button.addEventListener("focus", () => fillStill(stage, choice), { once: true });
		button.addEventListener("click", () => choose(choice));
	}
	new IntersectionObserver((entries) => {
		onScreen = entries.some((entry) => entry.isIntersecting);
		if (onScreen) startLoop(pick);
		else sync();
	}).observe(stage);
	document.addEventListener("visibilitychange", sync);
	afterLoad(() => {
		started = true;
		startLoop(pick);
	});
}
// src/landing/storm-canvas.ts
var STORM_CANVAS = {
	desktopCount: 54,
	mobileCount: 24,
	maxParticles: 96,
	mobileBreakpoint: 760,
	maxDpr: 2,
	pointerTrailCooldownMs: 40,
	gridStep: 32
};
var HUE_RGB = {
	storm: [
		152,
		213,
		222
	],
	gold: [
		255,
		214,
		170
	],
	ember: [
		255,
		116,
		42
	],
	spark: [
		255,
		206,
		124
	]
};
function pickHue(rng) {
	const roll = rng();
	if (roll < .52) return "storm";
	if (roll < .82) return "gold";
	if (roll < .94) return "ember";
	return "spark";
}
function spawnParticle(width, height, rng, scattered) {
	const x = width * rng();
	const y = scattered ? height * rng() : height + 8 + rng() * 64;
	const maxLife = 4.6 + rng() * 6.2;
	return {
		x,
		y,
		vx: (rng() - .5) * 10,
		vy: -(10 + rng() * 20),
		size: 1.4 + rng() * 1.6,
		alpha: .16 + rng() * .42,
		life: scattered ? rng() * maxLife : 0,
		maxLife,
		phase: rng() * Math.PI * 2,
		hue: pickHue(rng)
	};
}
function createEmberField(width, height, count, rng = Math.random) {
	const safeW = Math.max(1, width);
	const safeH = Math.max(1, height);
	const particles = [];
	for (let i = 0; i < count; i += 1) particles.push(spawnParticle(safeW, safeH, rng, true));
	return {
		width: safeW,
		height: safeH,
		particles,
		pointerX: .58,
		pointerY: .44,
		targetPointerX: .58,
		targetPointerY: .44,
		pointerActive: false,
		time: 0
	};
}
function seedPointerEmbers(field, clientNormX, clientNormY, rng = Math.random) {
	const x = clientNormX * field.width;
	const y = clientNormY * field.height;
	for (let i = 0; i < 2; i += 1) {
		if (field.particles.length >= STORM_CANVAS.maxParticles) break;
		field.particles.push({
			x: x + (rng() - .5) * 16,
			y: y + (rng() - .5) * 12,
			vx: (rng() - .5) * 20,
			vy: -(16 + rng() * 26),
			size: 1.5 + rng() * 1.4,
			alpha: .36 + rng() * .32,
			life: 0,
			maxLife: 1.2 + rng() * 1.2,
			phase: rng() * Math.PI * 2,
			hue: rng() < .65 ? "storm" : "spark"
		});
	}
}
function stepEmberField(field, dtSec, baseCount, rng = Math.random) {
	const dt = Math.min(.05, Math.max(0, dtSec));
	field.time += dt;
	const smooth = Math.min(1, dt * 4.2);
	field.pointerX += (field.targetPointerX - field.pointerX) * smooth;
	field.pointerY += (field.targetPointerY - field.pointerY) * smooth;
	let write = 0;
	for (let i = 0; i < field.particles.length; i += 1) {
		const p = field.particles[i];
		if (p === void 0) continue;
		p.life += dt;
		const sway = Math.sin(field.time * .95 + p.phase) * 8;
		p.x += (p.vx + sway) * dt;
		p.y += p.vy * dt;
		if (p.life >= p.maxLife || p.y < -20 || p.x < -30 || p.x > field.width + 30) {
			if (write < baseCount) {
				field.particles[write] = spawnParticle(field.width, field.height, rng, false);
				write += 1;
			}
			continue;
		}
		field.particles[write] = p;
		write += 1;
	}
	field.particles.length = write;
	while (field.particles.length < baseCount) field.particles.push(spawnParticle(field.width, field.height, rng, false));
}
function buildDotGridLayer(width, height, dpr) {
	const layer = document.createElement("canvas");
	layer.width = Math.round(width * dpr);
	layer.height = Math.round(height * dpr);
	const gctx = layer.getContext("2d");
	if (gctx === null) return null;
	gctx.setTransform(dpr, 0, 0, dpr, 0, 0);
	const step = STORM_CANVAS.gridStep;
	const cx = width * .56;
	const cy = height * .48;
	const maxDist = Math.hypot(width * .62, height * .62);
	for (let y = step * .5; y < height; y += step) for (let x = step * .5; x < width; x += step) {
		const dist = Math.hypot(x - cx, y - cy);
		const falloff = Math.max(0, 1 - dist / maxDist);
		if (falloff <= .08) continue;
		gctx.fillStyle = `rgba(232, 214, 190, ${(.042 * falloff * falloff).toFixed(3)})`;
		gctx.fillRect(Math.round(x), Math.round(y), 1.5, 1.5);
	}
	return layer;
}
function measureOrbit(host) {
	const copy = host.querySelector(".hero-body");
	if (copy === null) return null;
	const box = copy.getBoundingClientRect();
	const bounds = host.getBoundingClientRect();
	const mobile = bounds.width <= 860;
	return {
		x: box.left - bounds.left + box.width * .5,
		y: box.top - bounds.top + box.height * .5,
		rx: box.width * (mobile ? .63 : .57),
		ry: box.height * .68
	};
}
function drawDial(ctx, orbit, time) {
	ctx.save();
	ctx.translate(orbit.x, orbit.y);
	const turn = Math.PI * 2;
	for (let i = 0; i < 120; i += 1) {
		const angle = turn * (i / 120 + time / 180);
		const shimmer = .5 + Math.sin(angle * 3 - time * .4) * .5;
		const length = i % 10 === 0 ? 11 : 3;
		const x = Math.cos(angle);
		const y = Math.sin(angle);
		ctx.strokeStyle = "rgba(255, 207, 143, 0.48)";
		ctx.globalAlpha = shimmer * shimmer;
		ctx.beginPath();
		ctx.moveTo(orbit.rx * x, orbit.ry * y);
		ctx.lineTo((orbit.rx + length) * x, (orbit.ry + length) * y);
		ctx.stroke();
	}
	ctx.restore();
}
function drawFrame(ctx, field, dotLayer, orbit) {
	const { width: w, height: h, time } = field;
	ctx.clearRect(0, 0, w, h);
	if (orbit !== null) drawDial(ctx, orbit, time);
	const px = (field.pointerX - .5) * 18;
	const py = (field.pointerY - .5) * 12;
	if (dotLayer !== null) ctx.drawImage(dotLayer, px * .14, py * .14, w, h);
	if (field.pointerActive) {
		const step = STORM_CANVAS.gridStep;
		const mx = field.pointerX * w;
		const my = field.pointerY * h;
		const radius = 148;
		const startX = Math.max(step * .5, Math.floor((mx - radius) / step) * step + step * .5);
		const endX = Math.min(w, mx + radius);
		const startY = Math.max(step * .5, Math.floor((my - radius) / step) * step + step * .5);
		const endY = Math.min(h, my + radius);
		for (let y = startY; y <= endY; y += step) for (let x = startX; x <= endX; x += step) {
			const gx = x + px * .14;
			const gy = y + py * .14;
			const pd = Math.hypot(gx - mx, gy - my);
			if (pd >= radius) continue;
			ctx.fillStyle = `rgba(232, 214, 190, ${((1 - pd / radius) * .13).toFixed(3)})`;
			ctx.fillRect(Math.round(gx), Math.round(gy), 1.5, 1.5);
		}
	}
	for (let i = 0; i < field.particles.length; i += 1) {
		const p = field.particles[i];
		if (p === void 0) continue;
		const progress = p.life / p.maxLife;
		const fadeIn = Math.min(1, progress * 5);
		const fadeOut = Math.max(0, 1 - Math.pow(progress, 2.2));
		const twinkle = .72 + Math.sin(time * 2.2 + p.phase) * .28;
		const alpha = p.alpha * fadeIn * fadeOut * twinkle;
		if (alpha <= .015) continue;
		const [r, g, b] = HUE_RGB[p.hue];
		const drawX = p.x + px * (.2 + p.size * .08);
		const drawY = p.y + py * (.16 + p.size * .06);
		const side = Math.max(1.5, Math.round(p.size * 1.15));
		ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
		const ray = side * (1.6 + Math.sin(time + p.phase));
		ctx.beginPath();
		ctx.moveTo(drawX - ray, drawY + side);
		ctx.lineTo(drawX, drawY - side * .6);
		ctx.lineTo(drawX + ray, drawY - side);
		ctx.lineTo(drawX, drawY + side * .6);
		ctx.fill();
	}
}
function mountStormCanvas(canvas, host) {
	const ctx = canvas.getContext("2d");
	if (ctx === null) return () => void 0;
	const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
	const finePointer = window.matchMedia("(pointer: fine)").matches;
	let width = Math.max(1, host.clientWidth);
	let height = Math.max(1, host.clientHeight);
	let baseCount = width <= STORM_CANVAS.mobileBreakpoint ? STORM_CANVAS.mobileCount : STORM_CANVAS.desktopCount;
	let orbit = null;
	let dotLayer = null;
	const field = createEmberField(width, height, baseCount);
	const resize = () => {
		const nextW = Math.max(1, host.clientWidth);
		const nextH = Math.max(1, host.clientHeight);
		const rawDpr = window.devicePixelRatio > 0 ? window.devicePixelRatio : 1;
		const dpr = Math.min(rawDpr, STORM_CANVAS.maxDpr);
		width = nextW;
		height = nextH;
		field.width = width;
		field.height = height;
		baseCount = width <= STORM_CANVAS.mobileBreakpoint ? STORM_CANVAS.mobileCount : STORM_CANVAS.desktopCount;
		canvas.width = Math.round(width * dpr);
		canvas.height = Math.round(height * dpr);
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		orbit = measureOrbit(host);
		dotLayer = buildDotGridLayer(width, height, dpr);
		if (reducedMotion) drawFrame(ctx, field, dotLayer, orbit);
	};
	resize();
	drawFrame(ctx, field, dotLayer, orbit);
	const ro = new ResizeObserver(resize);
	ro.observe(host);
	const copy = host.querySelector(".hero-body");
	if (copy !== null) ro.observe(copy);
	if (reducedMotion) return () => ro.disconnect();
	let onScreen = true;
	let rafId = 0;
	let lastTime = 0;
	let lastSeedAt = 0;
	const tick = (now) => {
		rafId = 0;
		if (!onScreen || document.hidden) return;
		const dt = lastTime > 0 ? (now - lastTime) / 1e3 : 1 / 60;
		lastTime = now;
		stepEmberField(field, dt, baseCount);
		drawFrame(ctx, field, dotLayer, orbit);
		rafId = window.requestAnimationFrame(tick);
	};
	const sync = () => {
		if (onScreen && !document.hidden) {
			if (rafId === 0) {
				lastTime = 0;
				rafId = window.requestAnimationFrame(tick);
			}
		} else if (rafId !== 0) {
			window.cancelAnimationFrame(rafId);
			rafId = 0;
		}
	};
	const onPointerMove = (event) => {
		if (!finePointer) return;
		const rect = host.getBoundingClientRect();
		if (rect.width <= 0 || rect.height <= 0) return;
		const nx = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
		const ny = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
		field.targetPointerX = nx;
		field.targetPointerY = ny;
		field.pointerActive = true;
		const now = performance.now();
		if (now - lastSeedAt >= STORM_CANVAS.pointerTrailCooldownMs) {
			lastSeedAt = now;
			seedPointerEmbers(field, nx, ny);
		}
	};
	const onPointerLeave = () => {
		field.pointerActive = false;
		field.targetPointerX = .58;
		field.targetPointerY = .44;
	};
	const io = new IntersectionObserver((entries) => {
		onScreen = entries.some((entry) => entry.isIntersecting);
		sync();
	});
	io.observe(host);
	document.addEventListener("visibilitychange", sync);
	host.addEventListener("pointermove", onPointerMove, { passive: true });
	host.addEventListener("pointerleave", onPointerLeave, { passive: true });
	sync();
	return () => {
		if (rafId !== 0) window.cancelAnimationFrame(rafId);
		ro.disconnect();
		io.disconnect();
		document.removeEventListener("visibilitychange", sync);
		host.removeEventListener("pointermove", onPointerMove);
		host.removeEventListener("pointerleave", onPointerLeave);
	};
}
// src/landing/reveal.ts
function shouldArmReveal(top, viewportHeight, reducedMotion) {
	if (reducedMotion) return false;
	return top > viewportHeight * .96;
}
function mountReveals(root = document, options = {}) {
	const targets = [...root.querySelectorAll("[data-reveal]")];
	if (targets.length === 0) return () => void 0;
	if ((options.reducedMotion ?? window.matchMedia("(prefers-reduced-motion: reduce)").matches) || typeof IntersectionObserver === "undefined") {
		for (const el of targets) {
			el.classList.remove("home-reveal");
			el.classList.add("is-visible");
		}
		return () => void 0;
	}
	const vh = window.innerHeight > 0 ? window.innerHeight : 900;
	const pending = [];
	for (const el of targets) if (shouldArmReveal(el.getBoundingClientRect().top, vh, false)) {
		el.classList.add("home-reveal");
		pending.push(el);
	} else el.classList.add("is-visible");
	if (pending.length === 0) return () => void 0;
	const observer = new IntersectionObserver((entries) => {
		for (const entry of entries) {
			if (!entry.isIntersecting) continue;
			entry.target.classList.add("is-visible");
			observer.unobserve(entry.target);
		}
	}, {
		rootMargin: options.rootMargin ?? "0px 0px -6% 0px",
		threshold: options.threshold ?? .04
	});
	for (const el of pending) observer.observe(el);
	return () => observer.disconnect();
}
// src/landing/faq.ts
var ACCORDION_MS = 280;
var ACCORDION_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
function animateHeight(body, fromPx, toPx, opening, onFinish) {
	if (typeof body.animate !== "function") {
		onFinish();
		return null;
	}
	body.style.overflow = "hidden";
	const keyframes = opening ? [{
		height: `${fromPx}px`,
		opacity: fromPx > 0 ? .6 : 0,
		transform: "translateY(-4px)"
	}, {
		height: `${toPx}px`,
		opacity: 1,
		transform: "translateY(0)"
	}] : [{
		height: `${fromPx}px`,
		opacity: 1,
		transform: "translateY(0)"
	}, {
		height: "0px",
		opacity: 0,
		transform: "translateY(-4px)"
	}];
	const anim = body.animate(keyframes, {
		duration: ACCORDION_MS,
		easing: ACCORDION_EASE
	});
	anim.addEventListener("finish", onFinish, { once: true });
	return anim;
}
function mountFaqAccordion(root = document) {
	if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
	for (const details of root.querySelectorAll("details.faq-item")) {
		const summary = details.querySelector("summary");
		const body = details.querySelector(".faq-body");
		if (summary === null || body === null) continue;
		let running = null;
		let state = details.open ? "open" : "closed";
		let token = 0;
		summary.addEventListener("click", (event) => {
			event.preventDefault();
			const wantOpen = state === "closed" || state === "closing";
			const currentHeight = details.open ? body.getBoundingClientRect().height : 0;
			token += 1;
			const myToken = token;
			if (running !== null) {
				running.cancel();
				running = null;
			}
			if (wantOpen) {
				details.classList.remove("is-closing");
				details.open = true;
				state = "opening";
				const targetHeight = body.scrollHeight;
				running = animateHeight(body, currentHeight, targetHeight, true, () => {
					if (myToken !== token) return;
					body.style.overflow = "";
					state = "open";
					running = null;
				});
			} else {
				details.classList.add("is-closing");
				state = "closing";
				const fromHeight = currentHeight > 0 ? currentHeight : body.scrollHeight;
				running = animateHeight(body, fromHeight, 0, false, () => {
					if (myToken !== token) return;
					body.style.overflow = "";
					details.open = false;
					details.classList.remove("is-closing");
					state = "closed";
					running = null;
				});
			}
		});
	}
}
// src/site/github-stats.ts
var FALLBACK_GITHUB_STATS = {
	repo: "marginsystems/the-lost-storm",
	url: "https://github.com/marginsystems/the-lost-storm",
	stars: 18,
	forks: 11,
	openIssues: 23,
	license: "MIT",
	live: false
};
async function fetchSiteGitHubStats(rawServerUrl, fetchFn = (url, init) => fetch(url, init)) {
	const parsed = readServerUrl(rawServerUrl);
	if (parsed.kind !== "ok") return FALLBACK_GITHUB_STATS;
	return await fetchSiteGitHubEndpoint(parsed.url, FALLBACK_GITHUB_STATS, fetchFn, AbortSignal.timeout(4e3)) ?? FALLBACK_GITHUB_STATS;
}
function mountGitHubStats(root, rawServerUrl) {
	const starNodes = [...root.querySelectorAll("[data-github-stars]")];
	const forkNodes = [...root.querySelectorAll("[data-github-forks]")];
	if (starNodes.length === 0 && forkNodes.length === 0) return;
	const apply = (stats) => {
		for (const el of starNodes) el.textContent = stats.stars.toLocaleString("en-US");
		for (const el of forkNodes) el.textContent = stats.forks.toLocaleString("en-US");
	};
	apply(FALLBACK_GITHUB_STATS);
	fetchSiteGitHubStats(rawServerUrl).then(apply);
}
// src/landing/main.ts
var LIVE = {
	refreshMs: 3e4,
	rows: 10,
	timeoutMs: 4e3
};
function element(id, kind) {
	const found = document.getElementById(id);
	return found instanceof kind ? found : null;
}
function row(entry) {
	const item = document.createElement("li");
	const rank = document.createElement("span");
	rank.className = "live-rank";
	rank.textContent = String(entry.rank);
	const name = document.createElement("span");
	name.className = entry.online ? "live-name on" : "live-name";
	const text = document.createElement("a");
	text.className = "live-name-text";
	text.href = `/heroes/?name=${encodeURIComponent(entry.name)}`;
	text.textContent = entry.name;
	name.append(text);
	if (entry.test) {
		const tag = document.createElement("span");
		tag.className = "live-test";
		tag.textContent = "Test";
		name.append(tag);
	}
	const level = document.createElement("span");
	level.className = "live-level";
	level.textContent = `Level ${entry.level}`;
	item.append(rank, name, level);
	return item;
}
function show(panel, ladder) {
	const online = element("live-online", HTMLElement);
	const list = element("live-top", HTMLOListElement);
	const empty = element("live-empty", HTMLElement);
	if (online === null || list === null || empty === null) return;
	online.textContent = String(ladder.online);
	const now = element("live-now", HTMLElement);
	const nowCount = element("live-now-count", HTMLElement);
	if (now !== null && nowCount !== null && ladder.online > 0) {
		nowCount.textContent = String(ladder.online);
		now.classList.add("ready");
	}
	list.replaceChildren(...ladder.top.slice(0, LIVE.rows).map(row));
	empty.hidden = ladder.top.length > 0;
	panel.classList.add("ready");
}
function watch(panel, serverUrl) {
	const api = createLobbyApi(serverUrl, (url, init) => fetch(url, init));
	const refresh = async () => {
		if (document.hidden) return;
		const result = await api.leaderboard(null, AbortSignal.timeout(LIVE.timeoutMs));
		if (result.kind === "ok") show(panel, result.board);
	};
	refresh();
	window.setInterval(() => void refresh(), LIVE.refreshMs);
	document.addEventListener("visibilitychange", () => void refresh());
}
var headerMount = document.querySelector("[data-site-header]");
if (headerMount !== null) mountSiteHeader(headerMount);
mountGitHubStats(document, void 0);
var server = readServerUrl(void 0);
var panel = element("live", HTMLElement);
if (server.kind === "ok" && panel !== null) watch(panel, server.url);
var source = acquisitionSource(window.location.search, document.referrer);
var incoming = new URLSearchParams(window.location.search);
var hasJoin = incoming.has("join");
var joinParam = sanitizeInviteName(incoming.get("join"));
var hasBuild = incoming.has("build");
var buildParam = (incoming.get("build") ?? "").trim();
if (source !== null || hasJoin || hasBuild) for (const link of document.querySelectorAll("a[href=\"/play/\"]")) {
	const play = new URL(link.href);
	if (source !== null) play.searchParams.set("utm_source", source);
	if (hasJoin) play.searchParams.set("join", joinParam ?? "");
	if (hasBuild) play.searchParams.set("build", buildParam);
	link.href = play.href;
}
wireLeave();
wireAhead();
var heroRoot = element("top", HTMLElement);
var heroCanvas = element("hero-canvas", HTMLCanvasElement);
if (heroRoot !== null && heroCanvas !== null) mountStormCanvas(heroCanvas, heroRoot);
var stage = element("hero-stage", HTMLElement);
if (stage !== null) mountHero(stage, [...document.querySelectorAll("button[data-pick]")]);
mountClips(document);
mountReveals(document);
mountFaqAccordion(document);
var COPY = { shownMs: 1800 };
function wireCopy(button) {
	const link = button.dataset["copy"] ?? "";
	if (link === "") return;
	let reset = 0;
	const copy = async () => {
		await navigator.clipboard.writeText(link);
		button.classList.add("copied");
		window.clearTimeout(reset);
		reset = window.setTimeout(() => button.classList.remove("copied"), COPY.shownMs);
	};
	button.addEventListener("click", () => {
		copy().catch(() => void 0);
	});
}
for (const button of document.querySelectorAll("button[data-copy]")) wireCopy(button);
var sunrise = document.querySelector(".dawn img");
if (sunrise !== null) {
	const reveal = () => sunrise.parentElement?.classList.add("ready");
	sunrise.decode().then(reveal, reveal);
}
