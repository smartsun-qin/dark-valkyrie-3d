import "./crest-icon-Bk1EVhFd.js";
/* empty css               */
import "./header-entry-BAvUVdaG.js";
// src/story/chapters.ts
function chapterLabel(open, act) {
	return open ? `Close ${act}` : `Read ${act}`;
}
function chapterAct(raw) {
	const act = (raw ?? "").trim();
	return act.length > 0 ? act : "the chapter";
}
function setChapter(toggle, open) {
	const act = chapterAct(toggle.button.dataset["act"]);
	toggle.button.setAttribute("aria-expanded", String(open));
	toggle.panel.classList.toggle("open", open);
	toggle.panel.inert = !open;
	toggle.label.textContent = chapterLabel(open, act);
}
function mountChapters(root) {
	const toggles = [];
	for (const button of root.querySelectorAll("button[data-chapter]")) {
		const id = button.getAttribute("aria-controls");
		const panel = id === null ? null : document.getElementById(id);
		const label = button.querySelector("[data-chapter-label]");
		if (panel === null || label === null) continue;
		const toggle = {
			button,
			panel,
			label
		};
		setChapter(toggle, false);
		button.addEventListener("click", () => {
			setChapter(toggle, button.getAttribute("aria-expanded") !== "true");
		});
		toggles.push(toggle);
	}
	return toggles;
}
// src/story/main.ts
mountChapters(document);
