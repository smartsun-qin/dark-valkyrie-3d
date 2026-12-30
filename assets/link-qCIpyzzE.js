import { Cd as key, Ed as t, bp as readServerUrl } from "./crest-icon-BS08CHUG.js";
import { n as normaliseTypedCode, t as createDeviceApi } from "./device-api-D3v9KQDs.js";
import { t as mountSiteHeader } from "./header-BZBkqYhV.js";
// src/link/approve-step.ts
function codeFromQuery(search) {
	const raw = new URLSearchParams(search).get("code");
	return raw === null ? null : normaliseTypedCode(raw);
}
function approveStep(auth, code, outcome) {
	if (outcome === "approved") return { kind: "approved" };
	if (outcome === "expired") return { kind: "expired" };
	if (code === null) return { kind: "no-code" };
	if (auth.status === "loading") return { kind: "loading" };
	if (auth.status === "offline") return { kind: "offline" };
	if (!auth.signedIn) return {
		kind: "sign-in",
		code
	};
	return {
		kind: "confirm",
		code,
		name: auth.displayName,
		busy: outcome === "approving",
		failed: outcome === "failed"
	};
}
// src/link/main.ts
var LINK_PAGE = {
	swapMs: 260,
	requestMs: 8e3
};
var TEXT = {
	kicker: key("Desktop app"),
	noCodeTitle: key("This link has no code"),
	noCodeBody: key("Press Sign in with your browser in The Lost Storm app to get a new link."),
	loadingTitle: key("Checking your account"),
	loadingBody: key("One moment."),
	offlineTitle: key("The server cannot be reached"),
	offlineBody: key("Try again in a moment."),
	signInTitle: key("Sign in to approve the app"),
	signInBody: key("Sign in on this page first. The app will then sign in to the same account."),
	confirmTitle: key("Sign in the app?"),
	confirmBody: key("The Lost Storm app asks to sign in as"),
	confirmCheck: key("Approve only if the app shows this code."),
	failedBody: key("That did not go through. Try again."),
	approvedTitle: key("The app is signed in"),
	approvedBody: key("You can close this tab and go back to the app."),
	expiredTitle: key("This code has expired"),
	expiredBody: key("Press Sign in with your browser in the app again for a new code."),
	approve: key("Approve"),
	approving: key("Approving…"),
	signIn: key("Sign in")
};
function plain(title, body) {
	return {
		kicker: t(TEXT.kicker),
		title: t(title),
		body: t(body),
		name: "",
		code: null,
		action: null,
		busy: false
	};
}
var PLAIN_STEPS = {
	"no-code": [TEXT.noCodeTitle, TEXT.noCodeBody],
	loading: [TEXT.loadingTitle, TEXT.loadingBody],
	offline: [TEXT.offlineTitle, TEXT.offlineBody],
	approved: [TEXT.approvedTitle, TEXT.approvedBody],
	expired: [TEXT.expiredTitle, TEXT.expiredBody]
};
function shownFor(step) {
	if (step.kind === "sign-in") return {
		...plain(TEXT.signInTitle, TEXT.signInBody),
		code: step.code,
		action: "sign-in"
	};
	if (step.kind === "confirm") return {
		...plain(TEXT.confirmTitle, step.failed ? TEXT.failedBody : TEXT.confirmBody),
		name: step.failed ? "" : step.name,
		code: step.code,
		action: "approve",
		busy: step.busy
	};
	const [title, body] = PLAIN_STEPS[step.kind];
	return plain(title, body);
}
function part(root, selector, kind) {
	const found = root.querySelector(selector);
	if (!(found instanceof kind)) throw new Error(`The link page is missing ${selector}.`);
	return found;
}
function draw(card, shown) {
	part(card, ".link-kicker", HTMLParagraphElement).textContent = shown.kicker;
	part(card, ".link-title", HTMLHeadingElement).textContent = shown.title;
	part(card, ".link-body-text", HTMLSpanElement).textContent = shown.body;
	const name = part(card, ".link-name", HTMLElement);
	name.textContent = shown.name;
	name.hidden = shown.name === "";
	const code = part(card, ".link-code", HTMLElement);
	code.textContent = shown.code ?? "";
	code.hidden = shown.code === null;
	const check = part(card, ".link-check", HTMLElement);
	check.textContent = t(TEXT.confirmCheck);
	check.hidden = shown.action !== "approve";
	const button = part(card, ".link-action", HTMLButtonElement);
	button.hidden = shown.action === null;
	button.disabled = shown.busy;
	button.textContent = shown.action === "sign-in" ? t(TEXT.signIn) : t(shown.busy ? TEXT.approving : TEXT.approve);
	button.dataset["action"] = shown.action ?? "";
}
function start() {
	const headerTarget = document.querySelector("[data-site-header]");
	const card = document.querySelector(".link-card");
	if (headerTarget === null || !(card instanceof HTMLElement)) return;
	const header = mountSiteHeader(headerTarget);
	const server = readServerUrl(void 0);
	const api = server.kind === "ok" ? createDeviceApi(server.url, (url, init) => fetch(url, init)) : null;
	const code = codeFromQuery(window.location.search);
	let outcome = "none";
	let drawn = null;
	let swap = null;
	const render = () => {
		const auth = header.auth.snapshot();
		const shown = shownFor(approveStep({
			status: api === null ? "offline" : auth.status,
			signedIn: auth.signedIn && auth.kind !== "guest",
			displayName: auth.displayName
		}, code, outcome));
		const next = JSON.stringify(shown);
		if (next === drawn) return;
		const first = drawn === null;
		drawn = next;
		if (swap !== null) window.clearTimeout(swap);
		if (first) {
			draw(card, shown);
			card.classList.add("shown");
			return;
		}
		card.classList.remove("shown");
		swap = window.setTimeout(() => {
			swap = null;
			draw(card, shown);
			card.classList.add("shown");
		}, LINK_PAGE.swapMs);
	};
	const approve = async () => {
		const token = header.auth.snapshot().token;
		if (api === null || token === null || code === null || outcome === "approving") return;
		outcome = "approving";
		render();
		const answer = await api.approve(token, code, AbortSignal.timeout(LINK_PAGE.requestMs));
		if (answer === "sign-in-first") {
			outcome = "none";
			await header.auth.refresh();
		} else outcome = answer;
		render();
	};
	part(card, ".link-action", HTMLButtonElement).addEventListener("click", (event) => {
		const target = event.currentTarget;
		if (!(target instanceof HTMLButtonElement)) return;
		if (target.dataset["action"] === "sign-in") header.openSignIn();
		else approve();
	});
	header.auth.subscribe(() => {
		render();
	});
	render();
}
start();
