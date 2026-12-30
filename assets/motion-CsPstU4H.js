// src/armory/motion.ts
var MOTION = {
	rise: "translateY(6px)",
	leaving: "leaving"
};
var calm = window.matchMedia("(prefers-reduced-motion: reduce)");
function spring(name) {
	const style = getComputedStyle(document.documentElement);
	const easing = style.getPropertyValue(`--spring-ios-${name}`).trim();
	const length = style.getPropertyValue(`--spring-ios-${name}-ms`).trim();
	const duration = Number.parseFloat(length) * (length.endsWith("ms") ? 1 : 1e3);
	return {
		duration: calm.matches || !Number.isFinite(duration) ? 0 : duration,
		easing: CSS.supports("animation-timing-function", easing) ? easing : "ease-out"
	};
}
function grow(host, from) {
	const to = host.offsetHeight;
	if (from === to) return;
	host.animate([{
		height: `${from}px`,
		overflow: "hidden"
	}, {
		height: `${to}px`,
		overflow: "hidden"
	}], spring("smooth"));
}
function reveal(element) {
	element.animate([{
		opacity: 0,
		transform: MOTION.rise
	}, {
		opacity: 1,
		transform: "none"
	}], spring("interactive"));
}
function unfold(host, change, from = host.offsetHeight) {
	change();
	grow(host, from);
	for (const child of host.children) if (child instanceof HTMLElement) reveal(child);
}
function createFold(host) {
	let closing = null;
	const opened = () => host.hidden === false && closing === null;
	return {
		opened,
		open: (change) => {
			const from = host.offsetHeight;
			if (closing !== null) closing.cancel();
			closing = null;
			unfold(host, () => {
				host.hidden = false;
				change();
			}, from);
		},
		close: () => {
			if (!opened()) return;
			const motion = host.animate([{
				height: `${host.offsetHeight}px`,
				opacity: 1,
				overflow: "hidden"
			}, {
				height: "0px",
				opacity: 0,
				overflow: "hidden"
			}], {
				...spring("smooth"),
				fill: "forwards"
			});
			closing = motion;
			motion.addEventListener("finish", () => {
				if (closing !== motion) return;
				host.hidden = true;
				closing = null;
				motion.cancel();
			});
		}
	};
}
function swapText(host, text) {
	if (host.dataset["text"] === text) return;
	host.dataset["text"] = text;
	const line = document.createElement("span");
	line.textContent = text;
	crossfade(host, line);
}
function crossfade(host, next) {
	const from = host.offsetHeight;
	const old = [...host.children].findLast((child) => child instanceof HTMLElement && !child.classList.contains(MOTION.leaving));
	const top = old?.getBoundingClientRect().top ?? 0;
	host.append(next);
	host.scrollTop = 0;
	if (old !== void 0) {
		old.classList.add(MOTION.leaving);
		old.inert = true;
		old.style.top = `${top - host.getBoundingClientRect().top - host.clientTop}px`;
		old.animate([{ opacity: 1 }, { opacity: 0 }], {
			...spring("interactive"),
			fill: "forwards"
		}).addEventListener("finish", () => old.remove());
	}
	if (from > 0) grow(host, from);
	reveal(next);
}
export { unfold as a, swapText as i, crossfade as n, reveal as r, createFold as t };
