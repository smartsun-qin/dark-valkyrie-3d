import { t as mountSiteHeader } from "./header-2WKvOSmy.js";
// src/site/header-entry.ts
var mount = document.querySelector("[data-site-header]");
if (mount !== null) mountSiteHeader(mount);
var guideStage = document.querySelector("[data-guide-hero-stage]");
if (guideStage instanceof HTMLElement) {
	const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
	const pickButtons = [...guideStage.querySelectorAll("[data-guide-pick]")];
	const activateVideo = (hero) => {
		if (reduced) return;
		const video = guideStage.querySelector(`[data-guide-video="${hero}"]`);
		if (video === null) return;
		for (const source of video.querySelectorAll("source[data-src]")) {
			const url = source.getAttribute("data-src");
			if (url !== null) {
				source.src = url;
				source.removeAttribute("data-src");
			}
		}
		if (video.readyState === 0) video.load();
		(async () => {
			try {
				await video.play();
				video.classList.add("on");
			} catch {
				return;
			}
		})();
	};
	const chooseHero = (hero) => {
		guideStage.dataset["hero"] = hero;
		for (const btn of pickButtons) btn.setAttribute("aria-pressed", String(btn.dataset["guidePick"] === hero));
		for (const img of guideStage.querySelectorAll(`[data-guide-still="${hero}"] img[data-src]`)) {
			const src = img.getAttribute("data-src");
			if (src !== null) {
				img.src = src;
				img.removeAttribute("data-src");
			}
		}
		for (const source of guideStage.querySelectorAll(`[data-guide-still="${hero}"] source[data-srcset]`)) {
			const srcset = source.getAttribute("data-srcset");
			if (srcset !== null) {
				source.srcset = srcset;
				source.removeAttribute("data-srcset");
			}
		}
		activateVideo(hero);
	};
	for (const btn of pickButtons) btn.addEventListener("click", () => {
		chooseHero(btn.dataset["guidePick"] === "woman" ? "woman" : "man");
	});
	activateVideo("man");
}
