import { Xf as parseSupporterTier, bp as readServerUrl, up as isFields } from "./crest-icon-BnAYLYAk.js";
/* empty css               */
import { a as createPixelAvatarSvg, n as createSupporterBadge, r as createSupporterMark, t as mountSiteHeader } from "./header-2ksLEJAy.js";
// src/forums/forums-api.ts
var FORUM_CATEGORY_INFO = [
	{
		id: "general",
		label: "General"
	},
	{
		id: "builds",
		label: "Builds & Guides"
	},
	{
		id: "feedback",
		label: "Feedback & Ideas"
	},
	{
		id: "bugs",
		label: "Bug Reports"
	}
];
var TIMEOUT_MS = 8e3;
var BUILD_LINK_RE = /(?:https?:\/\/[^\s)]+)?\/?(?:heroes|play)?\/?\?build=([A-Za-z0-9._-]+)/g;
function str(source, key) {
	const val = source[key];
	return typeof val === "string" ? val : null;
}
function int(source, key) {
	const val = source[key];
	return typeof val === "number" && Number.isSafeInteger(val) && val >= 0 ? val : 0;
}
function categoryOf(raw) {
	if (raw === "general" || raw === "builds" || raw === "feedback" || raw === "bugs") return raw;
	return "general";
}
function readThread(raw) {
	if (!isFields(raw)) return null;
	const id = str(raw, "id");
	const title = str(raw, "title");
	const authorName = str(raw, "authorName");
	const avatarSeed = str(raw, "avatarSeed");
	const createdAt = str(raw, "createdAt");
	const bumpedAt = str(raw, "bumpedAt");
	if (id === null || title === null || authorName === null || avatarSeed === null || createdAt === null || bumpedAt === null) return null;
	return {
		id,
		category: categoryOf(str(raw, "category")),
		title,
		authorName,
		avatarSeed,
		authorSupporterTier: parseSupporterTier(raw["authorSupporterTier"]),
		createdAt,
		bumpedAt,
		replyCount: int(raw, "replyCount"),
		pinned: raw["pinned"] === true,
		locked: raw["locked"] === true,
		preview: str(raw, "preview") ?? "",
		isAuthor: raw["isAuthor"] === true
	};
}
function readPost(raw) {
	if (!isFields(raw)) return null;
	const id = str(raw, "id");
	const threadId = str(raw, "threadId");
	const authorName = str(raw, "authorName");
	const avatarSeed = str(raw, "avatarSeed");
	const body = str(raw, "body");
	const createdAt = str(raw, "createdAt");
	if (id === null || threadId === null || authorName === null || avatarSeed === null || body === null || createdAt === null) return null;
	const editedRaw = raw["editedAt"];
	return {
		id,
		threadId,
		authorName,
		avatarSeed,
		authorSupporterTier: parseSupporterTier(raw["authorSupporterTier"]),
		body,
		createdAt,
		editedAt: typeof editedRaw === "string" ? editedRaw : null,
		isOpening: raw["isOpening"] === true,
		isAuthor: raw["isAuthor"] === true
	};
}
function readError(status, body) {
	if (isFields(body) && isFields(body["error"])) return {
		kind: "error",
		status,
		code: str(body["error"], "code") ?? "request_failed",
		message: str(body["error"], "message") ?? "Request could not be completed."
	};
	return {
		kind: "error",
		status,
		code: "request_failed",
		message: status === 0 ? "Could not reach the forum server." : `Server answered ${status}.`
	};
}
async function callJson(fetchFn, url, init) {
	try {
		const response = await fetchFn(url, init);
		let body = null;
		try {
			body = await response.json();
		} catch {
			body = null;
		}
		return {
			status: response.status,
			body
		};
	} catch {
		return {
			status: 0,
			body: null
		};
	}
}
function makeHeaders(token, withJson) {
	const out = {};
	if (token !== null) out["Authorization"] = `Bearer ${token}`;
	if (withJson) out["Content-Type"] = "application/json";
	return out;
}
function extractBuildCodes(text) {
	const seen = /* @__PURE__ */ new Set();
	const out = [];
	for (const match of text.matchAll(BUILD_LINK_RE)) {
		const raw = match[1];
		const code = raw === void 0 ? void 0 : raw.replace(/\.+$/, "");
		if (code !== void 0 && (code.startsWith("v2.") || code.startsWith("v1.")) && code.length > 3 && !seen.has(code)) {
			seen.add(code);
			out.push(code);
		}
	}
	return out;
}
function formatRelativeTime(iso, nowMs = Date.now()) {
	const at = Date.parse(iso);
	if (!Number.isFinite(at)) return iso;
	const diffSec = Math.max(0, Math.floor((nowMs - at) / 1e3));
	if (diffSec < 60) return "just now";
	const mins = Math.floor(diffSec / 60);
	if (mins < 60) return `${mins}m ago`;
	const hours = Math.floor(mins / 60);
	if (hours < 24) return `${hours}h ago`;
	const days = Math.floor(hours / 24);
	if (days < 30) return `${days}d ago`;
	return new Date(at).toLocaleDateString("en-US", {
		month: "short",
		day: "numeric",
		year: "numeric"
	});
}
function createForumsApi(baseUrl, fetchFn = (url, init) => fetch(url, init)) {
	return {
		async listThreads(options) {
			const qs = new URLSearchParams();
			if (options.category !== "all") qs.set("category", options.category);
			if (options.query.trim() !== "") qs.set("q", options.query.trim());
			qs.set("limit", String(options.limit));
			qs.set("offset", String(options.offset));
			const res = await callJson(fetchFn, `${baseUrl}/v1/forums/threads?${qs.toString()}`, {
				method: "GET",
				headers: makeHeaders(options.token, false),
				signal: AbortSignal.timeout(TIMEOUT_MS)
			});
			if (res.status !== 200 || !isFields(res.body) || !Array.isArray(res.body["threads"])) return readError(res.status, res.body);
			return {
				kind: "ok",
				threads: res.body["threads"].map(readThread).filter((item) => item !== null),
				total: int(res.body, "total"),
				hasMore: res.body["hasMore"] === true
			};
		},
		async getThread(id, options) {
			const qs = new URLSearchParams({
				limit: String(options.limit),
				offset: String(options.offset)
			});
			const res = await callJson(fetchFn, `${baseUrl}/v1/forums/threads/${encodeURIComponent(id)}?${qs.toString()}`, {
				method: "GET",
				headers: makeHeaders(options.token, false),
				signal: AbortSignal.timeout(TIMEOUT_MS)
			});
			if (res.status !== 200 || !isFields(res.body) || !Array.isArray(res.body["posts"])) return readError(res.status, res.body);
			const thread = readThread(res.body["thread"]);
			if (thread === null) return readError(res.status, res.body);
			return {
				kind: "ok",
				thread,
				posts: res.body["posts"].map(readPost).filter((item) => item !== null),
				total: int(res.body, "total"),
				hasMore: res.body["hasMore"] === true
			};
		},
		async createThread(input) {
			const res = await callJson(fetchFn, `${baseUrl}/v1/forums/threads`, {
				method: "POST",
				headers: makeHeaders(input.token, true),
				body: JSON.stringify({
					category: input.category,
					title: input.title,
					body: input.body
				}),
				signal: AbortSignal.timeout(TIMEOUT_MS)
			});
			if (res.status !== 201 || !isFields(res.body)) return readError(res.status, res.body);
			const thread = readThread(res.body["thread"]);
			const post = readPost(res.body["post"]);
			if (thread === null || post === null) return readError(res.status, res.body);
			return {
				kind: "ok",
				thread,
				post
			};
		},
		async createReply(input) {
			const res = await callJson(fetchFn, `${baseUrl}/v1/forums/threads/${encodeURIComponent(input.threadId)}/posts`, {
				method: "POST",
				headers: makeHeaders(input.token, true),
				body: JSON.stringify({ body: input.body }),
				signal: AbortSignal.timeout(TIMEOUT_MS)
			});
			if (res.status !== 201 || !isFields(res.body)) return readError(res.status, res.body);
			const post = readPost(res.body["post"]);
			return post === null ? readError(res.status, res.body) : {
				kind: "ok",
				post
			};
		},
		async editPost(input) {
			const res = await callJson(fetchFn, `${baseUrl}/v1/forums/posts/${encodeURIComponent(input.postId)}`, {
				method: "PATCH",
				headers: makeHeaders(input.token, true),
				body: JSON.stringify({ body: input.body }),
				signal: AbortSignal.timeout(TIMEOUT_MS)
			});
			if (res.status !== 200 || !isFields(res.body)) return readError(res.status, res.body);
			const post = readPost(res.body["post"]);
			return post === null ? readError(res.status, res.body) : {
				kind: "ok",
				post
			};
		},
		async deletePost(input) {
			const res = await callJson(fetchFn, `${baseUrl}/v1/forums/posts/${encodeURIComponent(input.postId)}`, {
				method: "DELETE",
				headers: makeHeaders(input.token, false),
				signal: AbortSignal.timeout(TIMEOUT_MS)
			});
			if (res.status !== 200 || !isFields(res.body)) return readError(res.status, res.body);
			return {
				kind: "ok",
				threadDeleted: res.body["threadDeleted"] === true
			};
		}
	};
}
// src/forums/main.ts
var PAGE_SIZE = 20;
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
function categoryLabel(category) {
	return FORUM_CATEGORY_INFO.find((entry) => entry.id === category)?.label ?? "General";
}
var headerMount = document.querySelector("[data-site-header]");
var header = headerMount === null ? null : mountSiteHeader(headerMount);
var server = readServerUrl(void 0);
var api = server.kind === "ok" ? createForumsApi(server.url) : null;
var tabsEl = byId("forum-tabs", HTMLElement);
var searchForm = byId("forum-search-form", HTMLFormElement);
var searchInput = byId("forum-search-input", HTMLInputElement);
var newThreadBtn = byId("forum-new-btn", HTMLButtonElement);
var statusEl = byId("forum-status", HTMLElement);
var listView = byId("forum-list-view", HTMLElement);
var threadListEl = byId("forum-thread-list", HTMLElement);
var loadMoreBtn = byId("forum-load-more", HTMLButtonElement);
var detailView = byId("forum-detail-view", HTMLElement);
var composerBackdrop = byId("forum-composer-backdrop", HTMLElement);
var composerForm = byId("forum-composer-form", HTMLFormElement);
var composerClose = byId("forum-composer-close", HTMLButtonElement);
var composerCat = byId("forum-composer-category", HTMLSelectElement);
var composerTitle = byId("forum-composer-title", HTMLInputElement);
var composerBody = byId("forum-composer-body", HTMLTextAreaElement);
var composerError = byId("forum-composer-error", HTMLElement);
var activeCategory = "all";
var activeQuery = "";
var threads = [];
var threadsOffset = 0;
var threadsHasMore = false;
var activeThreadId = null;
var authState = () => header?.auth.snapshot() ?? null;
var setStatus = (message, isError = false) => {
	if (statusEl === null) return;
	statusEl.textContent = message;
	statusEl.className = isError ? "forum-status error" : "forum-status";
	statusEl.hidden = message === "";
};
var syncUrl = (threadId) => {
	const url = new URL(window.location.href);
	if (threadId !== null) url.searchParams.set("thread", threadId);
	else url.searchParams.delete("thread");
	if (activeCategory !== "all") url.searchParams.set("category", activeCategory);
	else url.searchParams.delete("category");
	window.history.pushState(null, "", url.toString());
};
var renderBodyParagraphs = (container, body) => {
	const blocks = body.split(/\n{2,}/);
	for (const block of blocks) {
		const trimmed = block.trim();
		if (trimmed === "") continue;
		const p = el("p", "forum-post-para");
		trimmed.split("\n").forEach((line, index) => {
			if (index > 0) p.append(document.createElement("br"));
			p.append(document.createTextNode(line));
		});
		container.append(p);
	}
	const codes = extractBuildCodes(body);
	if (codes.length > 0) {
		const strip = el("div", "forum-build-links");
		for (const code of codes) {
			const a = el("a", "forum-build-chip", "Inspect linked Skill Tree build →");
			a.href = `/heroes/?build=${encodeURIComponent(code)}`;
			strip.append(a);
		}
		container.append(strip);
	}
};
var renderTabs = () => {
	if (tabsEl === null) return;
	tabsEl.replaceChildren();
	const options = [{
		id: "all",
		label: "All Boards"
	}, ...FORUM_CATEGORY_INFO.map((entry) => ({
		id: entry.id,
		label: entry.label
	}))];
	for (const opt of options) {
		const btn = el("button", activeCategory === opt.id ? "forum-tab active" : "forum-tab", opt.label);
		btn.type = "button";
		btn.setAttribute("aria-pressed", String(activeCategory === opt.id));
		btn.addEventListener("click", () => {
			activeCategory = opt.id;
			activeThreadId = null;
			syncUrl(null);
			renderTabs();
			loadThreads(true);
		});
		tabsEl.append(btn);
	}
};
var renderThreadRows = () => {
	if (listView === null || detailView === null || threadListEl === null) return;
	listView.hidden = false;
	detailView.hidden = true;
	threadListEl.replaceChildren();
	if (threads.length === 0) {
		const empty = el("div", "forum-empty");
		empty.append(el("h3", "", activeQuery !== "" ? "No matching threads" : "Start the conversation"), el("p", "", activeQuery !== "" ? `Nothing matched "${activeQuery}". Try a broader search or start a new thread.` : "No threads in this board yet. Be the first to share a build, report a bug, or say hello."));
		threadListEl.append(empty);
	} else for (const thread of threads) {
		const card = el("article", thread.pinned ? "forum-thread-row pinned" : "forum-thread-row");
		const left = el("div", "forum-thread-avatar");
		left.append(createPixelAvatarSvg(thread.avatarSeed, 36));
		const body = el("div", "forum-thread-main");
		const badges = el("div", "forum-badges");
		badges.append(el("span", `forum-cat-pill cat-${thread.category}`, categoryLabel(thread.category)));
		if (thread.pinned) badges.append(el("span", "forum-flag pinned", "Pinned"));
		if (thread.locked) badges.append(el("span", "forum-flag locked", "Locked"));
		const titleBtn = el("button", "forum-thread-title", thread.title);
		titleBtn.type = "button";
		titleBtn.addEventListener("click", () => {
			activeThreadId = thread.id;
			syncUrl(thread.id);
			loadThreadDetail(thread.id);
		});
		const preview = el("p", "forum-thread-preview", thread.preview);
		const meta = el("p", "forum-thread-meta");
		meta.append(document.createTextNode(thread.authorName));
		if (thread.authorSupporterTier !== null) meta.append(document.createTextNode(" "), createSupporterMark(thread.authorSupporterTier));
		meta.append(document.createTextNode(` · ${formatRelativeTime(thread.bumpedAt)}`));
		body.append(badges, titleBtn, preview, meta);
		const stats = el("div", "forum-thread-stats");
		stats.append(el("strong", "", String(thread.replyCount)), el("span", "", thread.replyCount === 1 ? "reply" : "replies"));
		card.append(left, body, stats);
		threadListEl.append(card);
	}
	if (loadMoreBtn !== null) loadMoreBtn.hidden = !threadsHasMore;
};
var threadsRequestSeq = 0;
var detailRequestSeq = 0;
var loadThreads = async (reset) => {
	detailRequestSeq += 1;
	if (api === null) {
		setStatus("Community Forums connect to the live game server when configured.", true);
		renderThreadRows();
		return;
	}
	const reqId = ++threadsRequestSeq;
	const requestedCategory = activeCategory;
	const requestedQuery = activeQuery;
	const requestedOffset = reset ? 0 : threadsOffset;
	if (reset) {
		threads = [];
		threadsOffset = 0;
		threadsHasMore = false;
	}
	setStatus("Loading discussions...");
	const res = await api.listThreads({
		category: requestedCategory,
		query: requestedQuery,
		limit: PAGE_SIZE,
		offset: requestedOffset,
		token: authState()?.token ?? null
	});
	if (reqId !== threadsRequestSeq || activeCategory !== requestedCategory || activeQuery !== requestedQuery) return;
	if (res.kind !== "ok") {
		setStatus(res.message, true);
		renderThreadRows();
		return;
	}
	setStatus("");
	threads = reset ? [...res.threads] : [...threads, ...res.threads];
	threadsOffset = threads.length;
	threadsHasMore = res.hasMore;
	renderThreadRows();
};
var renderPostCard = (post, threadLocked, onChanged) => {
	const card = el("article", post.isOpening ? "forum-post opening" : "forum-post");
	const head = el("div", "forum-post-head");
	const author = el("div", "forum-post-author");
	author.append(createPixelAvatarSvg(post.avatarSeed, 34));
	const authorText = el("div", "forum-post-author-text");
	const nameLine = el("div", "forum-post-nameline");
	nameLine.append(el("strong", "", post.authorName));
	if (post.authorSupporterTier !== null) nameLine.append(createSupporterBadge(post.authorSupporterTier));
	if (post.isOpening) nameLine.append(el("span", "forum-flag op", "OP"));
	const stamp = el("span", "forum-post-time", `${formatRelativeTime(post.createdAt)}${post.editedAt !== null ? " · edited" : ""}`);
	authorText.append(nameLine, stamp);
	author.append(authorText);
	head.append(author);
	const contentWrap = el("div", "forum-post-body");
	renderBodyParagraphs(contentWrap, post.body);
	if (post.isAuthor && !threadLocked && api !== null) {
		const actions = el("div", "forum-post-actions");
		const editBtn = el("button", "forum-link-btn", "Edit");
		editBtn.type = "button";
		const delBtn = el("button", "forum-link-btn danger", post.isOpening ? "Delete thread" : "Delete");
		delBtn.type = "button";
		editBtn.addEventListener("click", () => {
			const form = el("form", "forum-inline-edit");
			const area = el("textarea", "forum-textarea");
			area.value = post.body;
			area.rows = 4;
			area.maxLength = 4e3;
			area.required = true;
			const err = el("p", "forum-inline-error");
			err.hidden = true;
			const row = el("div", "forum-inline-actions");
			const saveBtn = el("button", "forum-btn", "Save changes");
			saveBtn.type = "submit";
			const cancelBtn = el("button", "forum-btn quiet", "Cancel");
			cancelBtn.type = "button";
			cancelBtn.addEventListener("click", onChanged);
			row.append(saveBtn, cancelBtn);
			form.append(area, err, row);
			form.addEventListener("submit", (event) => {
				event.preventDefault();
				const token = authState()?.token ?? null;
				if (token === null) return;
				saveBtn.disabled = true;
				(async () => {
					const result = await api.editPost({
						postId: post.id,
						body: area.value,
						token
					});
					saveBtn.disabled = false;
					if (result.kind === "ok") onChanged();
					else {
						err.textContent = result.message;
						err.hidden = false;
					}
				})();
			});
			contentWrap.replaceChildren(form);
		});
		let confirmingDelete = false;
		const cancelDeleteBtn = el("button", "forum-btn quiet", "Cancel");
		cancelDeleteBtn.type = "button";
		cancelDeleteBtn.hidden = true;
		const resetDeleteConfirm = () => {
			confirmingDelete = false;
			delBtn.textContent = "Delete";
			cancelDeleteBtn.hidden = true;
		};
		cancelDeleteBtn.addEventListener("click", resetDeleteConfirm);
		delBtn.addEventListener("click", () => {
			const token = authState()?.token ?? null;
			if (token === null) return;
			if (!confirmingDelete) {
				confirmingDelete = true;
				delBtn.textContent = post.isOpening ? "Confirm delete thread" : "Confirm delete";
				cancelDeleteBtn.hidden = false;
				return;
			}
			delBtn.disabled = true;
			cancelDeleteBtn.disabled = true;
			(async () => {
				const result = await api.deletePost({
					postId: post.id,
					token
				});
				delBtn.disabled = false;
				cancelDeleteBtn.disabled = false;
				resetDeleteConfirm();
				if (result.kind === "ok") {
					if (result.threadDeleted) {
						activeThreadId = null;
						syncUrl(null);
						loadThreads(true);
					} else onChanged();
				} else setStatus(result.message, true);
			})();
		});
		actions.append(editBtn, delBtn, cancelDeleteBtn);
		head.append(actions);
	}
	card.append(head, contentWrap);
	return card;
};
var loadThreadDetail = async (threadId) => {
	if (api === null || listView === null || detailView === null) return;
	threadsRequestSeq += 1;
	const reqId = ++detailRequestSeq;
	listView.hidden = true;
	detailView.hidden = false;
	setStatus("Loading thread...");
	const res = await api.getThread(threadId, {
		limit: 50,
		offset: 0,
		token: authState()?.token ?? null
	});
	if (reqId !== detailRequestSeq || activeThreadId !== threadId) return;
	if (res.kind !== "ok") {
		setStatus(res.message, true);
		detailView.replaceChildren();
		const backBtn = el("button", "forum-btn quiet", "← Back to Forums");
		backBtn.type = "button";
		backBtn.addEventListener("click", () => {
			activeThreadId = null;
			syncUrl(null);
			loadThreads(true);
		});
		detailView.append(backBtn);
		return;
	}
	setStatus("");
	detailView.replaceChildren();
	const backBtn = el("button", "forum-back-btn", "← All discussions");
	backBtn.type = "button";
	backBtn.addEventListener("click", () => {
		activeThreadId = null;
		syncUrl(null);
		loadThreads(true);
	});
	const headerBlock = el("div", "forum-detail-head");
	const badges = el("div", "forum-badges");
	badges.append(el("span", `forum-cat-pill cat-${res.thread.category}`, categoryLabel(res.thread.category)));
	if (res.thread.pinned) badges.append(el("span", "forum-flag pinned", "Pinned"));
	if (res.thread.locked) badges.append(el("span", "forum-flag locked", "Locked"));
	headerBlock.append(backBtn, badges, el("h2", "", res.thread.title), el("p", "forum-thread-meta", `Started by ${res.thread.authorName} · ${res.thread.replyCount} ${res.thread.replyCount === 1 ? "reply" : "replies"}`));
	detailView.append(headerBlock);
	const postsList = el("div", "forum-posts-list");
	const reloadDetail = () => {
		loadThreadDetail(threadId);
	};
	for (const post of res.posts) postsList.append(renderPostCard(post, res.thread.locked, reloadDetail));
	detailView.append(postsList);
	const replyBox = el("div", "forum-reply-box");
	const state = authState();
	if (res.thread.locked) replyBox.append(el("p", "forum-muted", "This thread is locked and no longer accepting new replies."));
	else if (state === null || !state.signedIn || state.token === null) {
		replyBox.append(el("p", "forum-muted", "Sign in with Google or email to join the discussion."));
		const signInBtn = el("button", "forum-btn", "Sign in to reply");
		signInBtn.type = "button";
		signInBtn.addEventListener("click", () => header?.openSignIn());
		replyBox.append(signInBtn);
	} else {
		const form = el("form", "forum-reply-form");
		const label = el("label", "forum-field-label", `Reply as ${state.displayName}`);
		const textarea = el("textarea", "forum-textarea");
		textarea.rows = 4;
		textarea.maxLength = 4e3;
		textarea.placeholder = "Write your reply... Paste a /heroes/?build=... link to embed a Skill Tree preview.";
		textarea.required = true;
		label.append(textarea);
		const err = el("p", "forum-inline-error");
		err.hidden = true;
		const submit = el("button", "forum-btn", "Post Reply");
		submit.type = "submit";
		form.append(label, err, submit);
		form.addEventListener("submit", (event) => {
			event.preventDefault();
			const token = authState()?.token ?? null;
			if (token === null) return;
			submit.disabled = true;
			err.hidden = true;
			(async () => {
				const outcome = await api.createReply({
					threadId,
					body: textarea.value,
					token
				});
				submit.disabled = false;
				if (outcome.kind === "ok") loadThreadDetail(threadId);
				else {
					err.textContent = outcome.message;
					err.hidden = false;
				}
			})();
		});
		replyBox.append(form);
	}
	detailView.append(replyBox);
};
var closeComposer = () => {
	if (composerBackdrop !== null) composerBackdrop.hidden = true;
	if (composerError !== null) composerError.hidden = true;
};
var openComposer = () => {
	const state = authState();
	if (state === null || !state.signedIn) {
		header?.openSignIn();
		return;
	}
	if (composerBackdrop === null) return;
	if (composerCat !== null && activeCategory !== "all") composerCat.value = activeCategory;
	if (composerTitle !== null) composerTitle.value = "";
	if (composerBody !== null) composerBody.value = "";
	if (composerError !== null) composerError.hidden = true;
	composerBackdrop.hidden = false;
	composerTitle?.focus();
};
if (newThreadBtn !== null) newThreadBtn.addEventListener("click", openComposer);
if (composerClose !== null) composerClose.addEventListener("click", closeComposer);
if (composerBackdrop !== null) composerBackdrop.addEventListener("click", (event) => {
	if (event.target === composerBackdrop) closeComposer();
});
if (composerForm !== null) composerForm.addEventListener("submit", (event) => {
	event.preventDefault();
	if (api === null || composerCat === null || composerTitle === null || composerBody === null) return;
	const token = authState()?.token ?? null;
	if (token === null) {
		closeComposer();
		header?.openSignIn();
		return;
	}
	const rawCat = composerCat.value;
	const category = rawCat === "builds" || rawCat === "feedback" || rawCat === "bugs" ? rawCat : "general";
	const submitBtn = composerForm.querySelector("button[type=\"submit\"]");
	if (submitBtn instanceof HTMLButtonElement) submitBtn.disabled = true;
	(async () => {
		const res = await api.createThread({
			category,
			title: composerTitle.value,
			body: composerBody.value,
			token
		});
		if (submitBtn instanceof HTMLButtonElement) submitBtn.disabled = false;
		if (res.kind === "ok") {
			closeComposer();
			activeThreadId = res.thread.id;
			syncUrl(res.thread.id);
			loadThreadDetail(res.thread.id);
		} else if (composerError !== null) {
			composerError.textContent = res.message;
			composerError.hidden = false;
		}
	})();
});
if (searchForm !== null && searchInput !== null) searchForm.addEventListener("submit", (event) => {
	event.preventDefault();
	activeQuery = searchInput.value.trim();
	activeThreadId = null;
	syncUrl(null);
	loadThreads(true);
});
if (loadMoreBtn !== null) loadMoreBtn.addEventListener("click", () => {
	loadThreads(false);
});
var syncFromLocation = () => {
	const qs = new URLSearchParams(window.location.search);
	const cat = qs.get("category");
	activeCategory = cat === "general" || cat === "builds" || cat === "feedback" || cat === "bugs" ? cat : "all";
	const thread = qs.get("thread");
	activeThreadId = thread !== null && thread.trim() !== "" ? thread.trim() : null;
	renderTabs();
	if (activeThreadId !== null) loadThreadDetail(activeThreadId);
	else loadThreads(true);
};
window.addEventListener("popstate", syncFromLocation);
var lastAuthKey = `${header?.auth.snapshot().signedIn ?? false}:${header?.auth.snapshot().token ?? ""}`;
header?.auth.subscribe((nextState) => {
	const nextKey = `${nextState.signedIn}:${nextState.token ?? ""}`;
	if (nextKey === lastAuthKey) return;
	lastAuthKey = nextKey;
	if (activeThreadId !== null) loadThreadDetail(activeThreadId);
});
syncFromLocation();
