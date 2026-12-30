import { E as failureOf, M as succeeded, O as headers, T as exchange, up as isFields, x as RANKINGS } from "./crest-icon-BS08CHUG.js";
// src/backend/lobby-api.ts
var LOBBY_LIMITS = {
	rows: 100,
	levelUps: 50,
	present: 100,
	nameChars: 32
};
var NAME_REFUSALS = [
	"name_length",
	"name_characters",
	"name_blocked",
	"name_taken"
];
function wholeNumber(source, key, min) {
	const value = source[key];
	return typeof value === "number" && Number.isSafeInteger(value) && value >= min ? value : null;
}
function shortText(source, key) {
	const value = source[key];
	return typeof value === "string" && value !== "" && value.length <= LOBBY_LIMITS.nameChars ? value : null;
}
function readRow(value) {
	if (!isFields(value)) return null;
	const rank = wholeNumber(value, "rank", 1);
	const level = wholeNumber(value, "level", 1);
	const name = shortText(value, "name");
	const furthest = shortText(value, "furthest");
	const online = value["online"];
	if (rank === null || level === null || name === null || furthest === null || typeof online !== "boolean") return null;
	return {
		rank,
		name,
		level,
		damage: wholeNumber(value, "damage", 0) ?? 0,
		life: wholeNumber(value, "life", 0) ?? 0,
		playedMs: wholeNumber(value, "playedMs", 0) ?? 0,
		kills: wholeNumber(value, "kills", 0) ?? 0,
		deaths: wholeNumber(value, "deaths", 0) ?? 0,
		furthest,
		online,
		account: shortText(value, "account"),
		test: value["test"] === true
	};
}
function readYou(value) {
	if (value === null) return null;
	const row = readRow(value);
	const chosen = isFields(value) ? value["chosen"] : void 0;
	return row === null || typeof chosen !== "boolean" ? void 0 : {
		...row,
		chosen
	};
}
function readLevelUp(value) {
	if (!isFields(value)) return null;
	const name = shortText(value, "name");
	const level = wholeNumber(value, "level", 1);
	const minutesAgo = wholeNumber(value, "minutesAgo", 0);
	return name === null || level === null || minutesAgo === null ? null : {
		name,
		level,
		minutesAgo
	};
}
function readOnline(value) {
	if (!isFields(value)) return null;
	const name = shortText(value, "name");
	const level = wholeNumber(value, "level", 1);
	const furthest = shortText(value, "furthest");
	return name === null || level === null || furthest === null ? null : {
		name,
		level,
		furthest
	};
}
function distinctOnline(characters) {
	const seen = /* @__PURE__ */ new Set();
	return characters.filter((entry) => {
		const key = entry.name.toLowerCase();
		if (seen.has(key)) return false;
		seen.add(key);
		return true;
	});
}
function readPresent(value) {
	if (!isFields(value)) return null;
	const characters = readList(value["characters"], LOBBY_LIMITS.present, readOnline);
	const more = wholeNumber(value, "more", 0);
	const visitors = wholeNumber(value, "visitors", 0);
	if (characters === null || more === null || visitors === null) return null;
	return {
		characters: distinctOnline(characters),
		more,
		visitors
	};
}
function readList(value, limit, read) {
	if (!Array.isArray(value)) return null;
	const entries = value.slice(0, limit).map(read);
	return entries.every((entry) => entry !== null) ? entries.filter((entry) => entry !== null) : null;
}
function distinctNames(rows) {
	const seen = /* @__PURE__ */ new Set();
	return rows.filter((row) => {
		const key = row.name.toLowerCase();
		if (seen.has(key)) return false;
		seen.add(key);
		return true;
	});
}
function readRanking(value) {
	return RANKINGS.find((ranking) => ranking === value) ?? "level";
}
function rankingPath(by) {
	return by === "level" ? "/v1/leaderboard" : `/v1/leaderboard?by=${by}`;
}
function readLeaderboard(value) {
	if (!isFields(value)) return null;
	const top = readList(value["top"], LOBBY_LIMITS.rows, readRow);
	const levelUps = readList(value["levelUps"], LOBBY_LIMITS.levelUps, readLevelUp);
	const you = readYou(value["you"]);
	const online = wholeNumber(value, "online", 0);
	const characters = wholeNumber(value, "characters", 0);
	if (top === null || levelUps === null || you === void 0 || online === null || characters === null) return null;
	return {
		by: readRanking(value["by"]),
		top: distinctNames(top),
		you,
		online,
		present: readPresent(value["present"]),
		characters,
		levelUps
	};
}
function refusalOf(answer) {
	const error = isFields(answer.body) ? answer.body["error"] : null;
	const code = isFields(error) ? error["code"] : null;
	return NAME_REFUSALS.find((refusal) => refusal === code) ?? null;
}
function createLobbyApi(baseUrl, fetchFn) {
	return {
		async leaderboard(token, signal, by = "level") {
			const init = token === null ? {
				method: "GET",
				signal
			} : {
				method: "GET",
				headers: { Authorization: `Bearer ${token}` },
				signal
			};
			const answer = await exchange(fetchFn, `${baseUrl}${rankingPath(by)}`, init);
			if (!succeeded(answer)) return failureOf(answer);
			const board = readLeaderboard(answer.body);
			return board === null ? {
				kind: "refused",
				status: answer.status
			} : {
				kind: "ok",
				board
			};
		},
		async rename(token, name, signal) {
			const answer = await exchange(fetchFn, `${baseUrl}/v1/character/name`, {
				method: "PUT",
				headers: headers(token),
				body: JSON.stringify({ name }),
				signal
			});
			if (answer !== null && (answer.status === 400 || answer.status === 409)) {
				const reason = refusalOf(answer);
				if (reason !== null) return {
					kind: "invalid",
					reason
				};
			}
			if (answer !== null && answer.status === 429) return { kind: "limited" };
			if (!succeeded(answer)) return failureOf(answer);
			const named = isFields(answer.body) ? shortText(answer.body, "name") : null;
			return named === null ? {
				kind: "refused",
				status: answer.status
			} : {
				kind: "ok",
				name: named
			};
		}
	};
}
// src/party/party-protocol.ts
var PARTY_LIMITS = {
	size: 4,
	id: Number.MAX_SAFE_INTEGER,
	nameChars: 40,
	zoneChars: 64,
	level: 1e3,
	invites: 8,
	found: 20
};
var PARTY_NOTES = [
	"invited",
	"joined",
	"left",
	"kicked",
	"lead",
	"declined",
	"expired",
	"disbanded"
];
var PARTY_REFUSALS = [
	"unsupported",
	"no_such_player",
	"offline",
	"self",
	"in_party",
	"full",
	"not_leader",
	"not_in_party",
	"ignored",
	"slow_down",
	"expired",
	"bad_text",
	"name_needed",
	"blocked",
	"pending",
	"closed"
];
function text(value, limit) {
	return typeof value === "string" && value !== "" && value.length <= limit ? value : null;
}
function whole(value, low, high) {
	return typeof value === "number" && Number.isSafeInteger(value) && value >= low && value <= high ? value : null;
}
function instant(value) {
	if (typeof value !== "string") return null;
	const at = Date.parse(value);
	return Number.isFinite(at) ? at : null;
}
function known(list, value) {
	return list.find((entry) => entry === value) ?? null;
}
function readLevel(value) {
	if (value === null || value === void 0) return null;
	return whole(value, 1, PARTY_LIMITS.level) ?? void 0;
}
function readZone(value) {
	if (value === null || value === void 0) return null;
	return text(value, PARTY_LIMITS.zoneChars) ?? void 0;
}
function readHero(value) {
	if (value === null || value === void 0) return null;
	return whole(value, 1, PARTY_LIMITS.id) ?? void 0;
}
function readPartyMember(value) {
	if (!isFields(value)) return null;
	const name = text(value["name"], PARTY_LIMITS.nameChars);
	const leader = value["leader"];
	const online = value["online"];
	const you = value["you"];
	const zone = readZone(value["zone"]);
	const level = readLevel(value["level"]);
	const hero = readHero(value["hero"]);
	if (name === null || typeof leader !== "boolean" || typeof online !== "boolean" || typeof you !== "boolean" || zone === void 0 || level === void 0 || hero === void 0) return null;
	return hero === null ? {
		name,
		leader,
		online,
		you,
		zone,
		level
	} : {
		name,
		leader,
		online,
		you,
		zone,
		level,
		hero
	};
}
function readMembers(value) {
	if (!Array.isArray(value)) return null;
	const list = value;
	if (list.length > PARTY_LIMITS.size) return null;
	const members = [];
	for (const entry of list) {
		const member = readPartyMember(entry);
		if (member === null) return null;
		members.push(member);
	}
	return members;
}
function readPartyListing(value) {
	if (!isFields(value)) return null;
	const name = text(value["name"], PARTY_LIMITS.nameChars);
	const level = readLevel(value["level"]);
	const zone = readZone(value["zone"]);
	const size = whole(value["size"], 1, PARTY_LIMITS.size);
	const since = instant(value["since"]);
	if (name === null || level === void 0 || zone === void 0 || size === null || since === null) return null;
	return {
		name,
		level,
		zone,
		size,
		since
	};
}
function readListings(value) {
	if (!Array.isArray(value)) return null;
	const list = value;
	if (list.length > PARTY_LIMITS.found) return null;
	const listings = [];
	for (const entry of list) {
		const listing = readPartyListing(entry);
		if (listing === null) return null;
		listings.push(listing);
	}
	return listings;
}
function readPartyFrame(source, readLine) {
	switch (source["type"]) {
		case "party_wayfarer": {
			const state = known([
				"reserved",
				"home",
				"busy",
				"absent",
				"left"
			], source["state"]);
			return state === null ? null : {
				type: "party_wayfarer",
				state
			};
		}
		case "party_state": {
			const members = readMembers(source["members"]);
			return members === null ? null : {
				type: "party_state",
				members,
				open: source["open"] === true
			};
		}
		case "party_found": {
			const parties = readListings(source["parties"]);
			return parties === null ? null : {
				type: "party_found",
				parties
			};
		}
		case "party_invited": {
			const id = whole(source["id"], 0, PARTY_LIMITS.id);
			const from = text(source["from"], PARTY_LIMITS.nameChars);
			const level = readLevel(source["level"]);
			const expiresAt = instant(source["expiresAt"]);
			return id === null || from === null || level === void 0 || expiresAt === null ? null : {
				type: "party_invited",
				id,
				from,
				level,
				expiresAt
			};
		}
		case "party_offer": {
			const name = text(source["name"], PARTY_LIMITS.nameChars);
			const level = whole(source["level"], 1, PARTY_LIMITS.level);
			const expiresAt = instant(source["expiresAt"]);
			return name === null || level === null || expiresAt === null ? null : {
				type: "party_offer",
				name,
				level,
				expiresAt
			};
		}
		case "party_note": {
			const kind = known(PARTY_NOTES, source["kind"]);
			const name = text(source["name"], PARTY_LIMITS.nameChars);
			return kind === null || name === null ? null : {
				type: "party_note",
				kind,
				name
			};
		}
		case "party_refused": {
			const reason = known(PARTY_REFUSALS, source["reason"]);
			const raw = source["name"];
			const name = raw === null || raw === void 0 ? null : text(raw, PARTY_LIMITS.nameChars);
			return reason === null || raw !== null && raw !== void 0 && name === null ? null : {
				type: "party_refused",
				reason,
				name
			};
		}
		case "party_said": {
			const line = readLine(source["line"]);
			return line === null ? null : {
				type: "party_said",
				line
			};
		}
		default: return null;
	}
}
function partyInviteFrame(to) {
	return JSON.stringify({
		type: "party_invite",
		to
	});
}
function partyAnswerFrame(id, accept) {
	return JSON.stringify({
		type: "party_answer",
		id,
		accept
	});
}
function partyLeaveFrame() {
	return JSON.stringify({ type: "party_leave" });
}
function partyKickFrame(name) {
	return JSON.stringify({
		type: "party_kick",
		name
	});
}
function partyLeadFrame(name) {
	return JSON.stringify({
		type: "party_lead",
		name
	});
}
function partySayFrame(said, item = null) {
	return JSON.stringify({
		type: "party_say",
		text: said,
		...item === null ? {} : { item }
	});
}
function partyWhereFrame(zone, level) {
	return JSON.stringify({
		type: "party_where",
		zone: zone.slice(0, PARTY_LIMITS.zoneChars),
		level: Math.min(PARTY_LIMITS.level, Math.max(1, Math.floor(level)))
	});
}
function partyOpenFrame(open) {
	return JSON.stringify({
		type: "party_open",
		open
	});
}
function partyFindFrame() {
	return JSON.stringify({ type: "party_find" });
}
function partyJoinFrame(name) {
	return JSON.stringify({
		type: "party_join",
		name
	});
}
// src/party/invite-link.ts
var INVITE_LINK = {
	param: "join",
	sourceParam: "utm_source",
	sourceValue: "friend",
	storageKey: "the-lost-storm.party-join.v1",
	copiedMs: 2e3
};
function stripControlChars(text) {
	let out = "";
	for (let index = 0; index < text.length; index += 1) {
		const code = text.charCodeAt(index);
		if (code >= 32 && code !== 127) out += text[index] ?? "";
	}
	return out;
}
function sanitizeInviteName(raw) {
	if (raw === null) return null;
	const cleaned = stripControlChars(raw.trim());
	if (cleaned === "" || cleaned.length > PARTY_LIMITS.nameChars) return null;
	return cleaned;
}
function buildInviteUrl(site, heroName) {
	if (site === null) return null;
	const base = site.replace(/\/+$/, "");
	const url = new URL(`${base}/play/`);
	const safeName = sanitizeInviteName(heroName);
	if (safeName !== null) url.searchParams.set(INVITE_LINK.param, safeName);
	url.searchParams.set(INVITE_LINK.sourceParam, INVITE_LINK.sourceValue);
	return url.toString();
}
function captureInviteFromLocation(search, store) {
	const params = new URLSearchParams(search);
	if (params.has(INVITE_LINK.param)) {
		const fromUrl = sanitizeInviteName(params.get(INVITE_LINK.param));
		if (fromUrl !== null) {
			store.write(INVITE_LINK.storageKey, fromUrl);
			return fromUrl;
		}
		store.remove(INVITE_LINK.storageKey);
		return null;
	}
	return sanitizeInviteName(store.read(INVITE_LINK.storageKey));
}
function readStoredInvite(store) {
	return sanitizeInviteName(store.read(INVITE_LINK.storageKey));
}
function clearStoredInvite(store) {
	store.remove(INVITE_LINK.storageKey);
}
var MEMORY_SESSION = /* @__PURE__ */ new Map();
function createSessionStore() {
	return {
		read(key) {
			if (MEMORY_SESSION.has(key)) return MEMORY_SESSION.get(key) ?? null;
			try {
				return window.sessionStorage.getItem(key);
			} catch {
				return null;
			}
		},
		write(key, value) {
			MEMORY_SESSION.set(key, value);
			try {
				window.sessionStorage.setItem(key, value);
				return true;
			} catch {
				try {
					window.sessionStorage.removeItem(key);
				} catch {
					return false;
				}
				return false;
			}
		},
		remove(key) {
			MEMORY_SESSION.set(key, null);
			try {
				window.sessionStorage.removeItem(key);
			} catch {
				return;
			}
		}
	};
}
function stripSearchParam(param) {
	try {
		const url = new URL(window.location.href);
		if (!url.searchParams.has(param)) return;
		url.searchParams.delete(param);
		window.history.replaceState(null, "", url.toString());
	} catch {
		return;
	}
}
async function copyToClipboard(text) {
	try {
		await navigator.clipboard.writeText(text);
		return true;
	} catch {
		return false;
	}
}
export { createLobbyApi as S, partyLeaveFrame as _, copyToClipboard as a, partyWhereFrame as b, sanitizeInviteName as c, partyAnswerFrame as d, partyFindFrame as f, partyLeadFrame as g, partyKickFrame as h, clearStoredInvite as i, stripSearchParam as l, partyJoinFrame as m, buildInviteUrl as n, createSessionStore as o, partyInviteFrame as p, captureInviteFromLocation as r, readStoredInvite as s, INVITE_LINK as t, PARTY_LIMITS as u, partyOpenFrame as v, readPartyFrame as x, partySayFrame as y };
