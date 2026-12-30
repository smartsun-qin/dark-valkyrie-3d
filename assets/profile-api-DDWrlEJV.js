import { T as exchange, Td as t, Yf as parseSupporterTier, id as ITEM_SLOTS, lp as isFields } from "./crest-icon-Bk1EVhFd.js";
import { c as sanitizeInviteName, t as INVITE_LINK } from "./invite-link-BZQHFEbC.js";
// src/hud/build-share.ts
var BUILD_SHARE = {
	param: "build",
	prefix: "v2.",
	legacyPrefix: "v1.",
	storageKey: "the-lost-storm.shared-build.v1",
	maxNodes: 256,
	maxSkills: 8,
	maxEncodedChars: 4096,
	hashWidths: [3, 4],
	maxTextBytes: 255,
	maxLevel: 999
};
var DEFAULT_TINT = "#8fd8ff";
var FNV = {
	offset: 2166136261,
	prime: 16777619
};
function bytesToBase64Url(bytes) {
	let binary = "";
	for (const byte of bytes) binary += String.fromCharCode(byte);
	return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function base64UrlToBytes(encoded) {
	try {
		const padded = encoded.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(encoded.length / 4) * 4, "=");
		const binary = atob(padded);
		const bytes = new Uint8Array(binary.length);
		for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
		return bytes;
	} catch {
		return null;
	}
}
function toBase64Url(text) {
	return bytesToBase64Url(new TextEncoder().encode(text));
}
function fromBase64Url(encoded) {
	const bytes = base64UrlToBytes(encoded);
	return bytes === null ? null : new TextDecoder().decode(bytes);
}
function cleanName(raw) {
	if (typeof raw !== "string") return null;
	return sanitizeInviteName(raw);
}
function clampLevel(level) {
	return Math.max(1, Math.min(BUILD_SHARE.maxLevel, Math.round(level)));
}
function shareHash(id, width) {
	let hash = FNV.offset;
	for (const byte of new TextEncoder().encode(id)) {
		hash ^= byte;
		hash = Math.imul(hash, FNV.prime) >>> 0;
	}
	return hash >>> 8 * (4 - width);
}
function hashIndex(ids, width) {
	const index = /* @__PURE__ */ new Map();
	for (const id of ids) {
		const hash = shareHash(id, width);
		index.set(hash, index.has(hash) && index.get(hash) !== id ? null : id);
	}
	return index;
}
function collisionFree(ids, width) {
	const index = hashIndex(ids, width);
	for (const id of index.values()) if (id === null) return false;
	return true;
}
function shareHashWidth(content) {
	const nodes = content.skillTree.map((node) => node.id);
	const skills = [...content.skills.keys()];
	return BUILD_SHARE.hashWidths.find((width) => collisionFree(nodes, width) && collisionFree(skills, width)) ?? null;
}
function normalizedBuild(content, build) {
	const validNodes = new Set(content.skillTree.map((node) => node.id));
	const seen = /* @__PURE__ */ new Set();
	const allocated = [];
	for (const id of build.allocated) if (validNodes.has(id) && !seen.has(id) && allocated.length < BUILD_SHARE.maxNodes) {
		seen.add(id);
		allocated.push(id);
	}
	allocated.sort();
	const bar = build.bar.slice(0, BUILD_SHARE.maxSkills).map((id) => id !== null && content.skills.has(id) ? id : null);
	return {
		name: cleanName(build.name),
		hero: build.hero,
		level: clampLevel(build.level),
		allocated,
		bar
	};
}
function encodeLegacy(build) {
	const wire = build.name === null ? {
		h: build.hero,
		l: build.level,
		a: build.allocated,
		b: build.bar
	} : {
		h: build.hero,
		l: build.level,
		n: build.name,
		a: build.allocated,
		b: build.bar
	};
	return `${BUILD_SHARE.legacyPrefix}${toBase64Url(JSON.stringify(wire))}`;
}
function pushHash(out, hash, width) {
	for (let shift = 8 * (width - 1); shift >= 0; shift -= 8) out.push(hash >>> shift & 255);
}
function encodeCompact(build, width) {
	const hero = new TextEncoder().encode(build.hero);
	const name = new TextEncoder().encode(build.name ?? "");
	if (hero.length === 0 || hero.length > BUILD_SHARE.maxTextBytes || name.length > BUILD_SHARE.maxTextBytes) return null;
	const out = [
		width,
		build.level >>> 8 & 255,
		build.level & 255,
		hero.length,
		...hero,
		name.length,
		...name,
		build.bar.length
	];
	let mask = 0;
	build.bar.forEach((id, slot) => {
		if (id !== null) mask |= 1 << slot;
	});
	out.push(mask);
	for (const id of build.bar) if (id !== null) pushHash(out, shareHash(id, width), width);
	const nodeHashes = build.allocated.map((id) => shareHash(id, width)).toSorted((left, right) => left - right);
	for (const hash of nodeHashes) pushHash(out, hash, width);
	return `${BUILD_SHARE.prefix}${bytesToBase64Url(Uint8Array.from(out))}`;
}
function encodeBuild(content, build) {
	const normalized = normalizedBuild(content, build);
	const width = shareHashWidth(content);
	return (width === null ? null : encodeCompact(normalized, width)) ?? encodeLegacy(normalized);
}
function readByte(reader) {
	const value = reader.bytes[reader.offset];
	if (value === void 0) return null;
	reader.offset += 1;
	return value;
}
function readHash(reader, width) {
	let hash = 0;
	for (let index = 0; index < width; index += 1) {
		const byte = readByte(reader);
		if (byte === null) return null;
		hash = hash * 256 + byte;
	}
	return hash;
}
function readText(reader) {
	const length = readByte(reader);
	if (length === null || reader.offset + length > reader.bytes.length) return null;
	const slice = reader.bytes.subarray(reader.offset, reader.offset + length);
	reader.offset += length;
	try {
		return new TextDecoder("utf-8", { fatal: true }).decode(slice);
	} catch {
		return null;
	}
}
function skillHashIndex(content, width) {
	const index = hashIndex(content.skills.keys(), width);
	for (const [old, now] of content.chart.retired.skills) {
		const hash = shareHash(old, width);
		if (!index.has(hash) && content.skills.has(now)) index.set(hash, now);
	}
	return index;
}
function decodeCompact(content, encoded) {
	const bytes = base64UrlToBytes(encoded);
	if (bytes === null) return null;
	const reader = {
		bytes,
		offset: 0
	};
	const width = readByte(reader);
	if (width === null || !BUILD_SHARE.hashWidths.some((allowed) => allowed === width)) return null;
	const levelHigh = readByte(reader);
	const levelLow = readByte(reader);
	if (levelHigh === null || levelLow === null) return null;
	const level = levelHigh * 256 + levelLow;
	const hero = readText(reader);
	const name = readText(reader);
	const barLength = readByte(reader);
	const mask = readByte(reader);
	if (level < 1 || hero === null || hero === "" || name === null || barLength === null || mask === null || barLength > BUILD_SHARE.maxSkills) return null;
	const skillIndex = skillHashIndex(content, width);
	const bar = [];
	for (let slot = 0; slot < barLength; slot += 1) {
		if ((mask & 1 << slot) === 0) {
			bar.push(null);
			continue;
		}
		const hash = readHash(reader, width);
		if (hash === null) return null;
		bar.push(skillIndex.get(hash) ?? null);
	}
	if ((bytes.length - reader.offset) % width !== 0) return null;
	const nodeIndex = hashIndex(content.skillTree.map((node) => node.id), width);
	const seen = /* @__PURE__ */ new Set();
	const allocated = [];
	while (reader.offset < bytes.length && allocated.length < BUILD_SHARE.maxNodes) {
		const hash = readHash(reader, width);
		if (hash === null) return null;
		const id = nodeIndex.get(hash) ?? null;
		if (id === null || seen.has(id)) continue;
		seen.add(id);
		allocated.push(id);
	}
	return {
		name: cleanName(name),
		hero,
		level: clampLevel(level),
		allocated,
		bar
	};
}
function decodeLegacy(content, encoded) {
	const decoded = fromBase64Url(encoded);
	if (decoded === null) return null;
	let parsed;
	try {
		parsed = JSON.parse(decoded);
	} catch {
		return null;
	}
	if (!isFields(parsed)) return null;
	const hero = parsed["h"];
	const level = parsed["l"];
	const rawNodes = parsed["a"];
	const rawBar = parsed["b"];
	if (typeof hero !== "string" || hero === "" || typeof level !== "number" || !Number.isFinite(level) || level < 1 || !Array.isArray(rawNodes) || !Array.isArray(rawBar)) return null;
	const validNodes = new Set(content.skillTree.map((node) => node.id));
	const seen = /* @__PURE__ */ new Set();
	const allocated = [];
	for (const entry of rawNodes.slice(0, BUILD_SHARE.maxNodes)) {
		if (typeof entry !== "string" || !validNodes.has(entry) || seen.has(entry)) continue;
		seen.add(entry);
		allocated.push(entry);
	}
	const bar = rawBar.slice(0, BUILD_SHARE.maxSkills).map((entry) => {
		if (typeof entry !== "string") return null;
		const id = content.chart.retired.skills.get(entry) ?? entry;
		return content.skills.has(id) ? id : null;
	});
	return {
		name: cleanName(parsed["n"]),
		hero,
		level: Math.min(BUILD_SHARE.maxLevel, Math.round(level)),
		allocated,
		bar
	};
}
function decodeBuild(content, raw) {
	if (raw === null || raw.length > BUILD_SHARE.maxEncodedChars) return null;
	if (raw.startsWith(BUILD_SHARE.prefix)) return decodeCompact(content, raw.slice(BUILD_SHARE.prefix.length));
	if (raw.startsWith(BUILD_SHARE.legacyPrefix)) return decodeLegacy(content, raw.slice(BUILD_SHARE.legacyPrefix.length));
	return null;
}
function buildShareUrl(site, content, build) {
	if (site === null) return null;
	const base = site.replace(/\/+$/, "");
	const url = new URL(`${base}/play/`);
	url.searchParams.set(BUILD_SHARE.param, encodeBuild(content, build));
	url.searchParams.set(INVITE_LINK.sourceParam, INVITE_LINK.sourceValue);
	return url.toString();
}
function captureSharedBuild(search, content, store) {
	const params = new URLSearchParams(search);
	if (params.has(BUILD_SHARE.param)) {
		const fromUrl = params.get(BUILD_SHARE.param);
		const parsed = decodeBuild(content, fromUrl);
		if (parsed !== null && fromUrl !== null) {
			store.write(BUILD_SHARE.storageKey, fromUrl);
			return parsed;
		}
		store.remove(BUILD_SHARE.storageKey);
		return null;
	}
	return decodeBuild(content, store.read(BUILD_SHARE.storageKey));
}
function readStoredBuild(content, store) {
	return decodeBuild(content, store.read(BUILD_SHARE.storageKey));
}
function clearStoredBuild(store) {
	store.remove(BUILD_SHARE.storageKey);
}
function sharedBuildLine(content, build, touch) {
	if (build.allocated.length === 0) return null;
	const title = summarizeBuild(content, build).title;
	return touch ? t("Shared build: {title}. Open Skills in game to follow it", { title }) : t("Shared build: {title}. Open the Skill Tree (T) in game to follow it", { title });
}
function summarizeBuild(content, build) {
	const byId = new Map(content.skillTree.map((node) => [node.id, node]));
	const pathCounts = /* @__PURE__ */ new Map();
	const specialtyCounts = /* @__PURE__ */ new Map();
	const notables = [];
	for (const id of build.allocated) {
		const node = byId.get(id);
		if (node === void 0) continue;
		if (node.path !== "") pathCounts.set(node.path, (pathCounts.get(node.path) ?? 0) + 1);
		if (node.specialty !== null) specialtyCounts.set(node.specialty, (specialtyCounts.get(node.specialty) ?? 0) + 1);
		if (node.kind === "keystone" || node.kind === "notable") notables.push(node.name);
	}
	let topPath = null;
	let topPathCount = 0;
	for (const [id, count] of pathCounts) if (count > topPathCount) {
		topPath = content.chart.paths.find((path) => path.id === id) ?? null;
		topPathCount = count;
	}
	let topSpecialty = null;
	let topSpecialtyCount = 0;
	for (const [id, count] of specialtyCounts) if (count > topSpecialtyCount) {
		topSpecialty = content.chart.specialties.find((entry) => entry.id === id) ?? null;
		topSpecialtyCount = count;
	}
	const skills = [];
	for (const id of build.bar) {
		if (id === null) continue;
		const skill = content.skills.get(id);
		if (skill !== void 0 && !skills.includes(skill.name)) skills.push(skill.name);
	}
	const labelText = topSpecialty?.name ?? topPath?.name ?? t("Wanderer");
	return {
		title: build.name === null ? t("Level {level} {build}", {
			level: build.level,
			build: labelText
		}) : t("{name} · Level {level} {build}", {
			name: build.name,
			level: build.level,
			build: labelText
		}),
		pathName: topPath?.name ?? null,
		pathTint: topPath?.tint ?? DEFAULT_TINT,
		specialtyName: topSpecialty?.name ?? null,
		skills,
		notables: notables.slice(0, 6),
		points: build.allocated.length
	};
}
// src/backend/profile-api.ts
var PROFILE_LIMITS = {
	nameChars: 32,
	placeChars: 64,
	bar: 12
};
var MISSING_CODE = "no_such_character";
function whole(source, key) {
	const value = source[key];
	return typeof value === "number" && Number.isSafeInteger(value) && value > 0 ? value : 0;
}
function shortText(value, limit) {
	return typeof value === "string" && value !== "" && value.length <= limit ? value : null;
}
function readFound(content, value) {
	const found = {};
	if (!isFields(value)) return found;
	for (const rarity of content.rarities) {
		const counted = whole(value, rarity.id);
		if (counted > 0) found[rarity.id] = counted;
	}
	return found;
}
function readStats(content, value) {
	const source = isFields(value) ? value : {};
	return {
		playedMs: whole(source, "playedMs"),
		kills: whole(source, "kills"),
		bosses: whole(source, "bosses"),
		deaths: whole(source, "deaths"),
		bestLevel: whole(source, "bestLevel"),
		biggestHit: whole(source, "biggestHit"),
		goldLooted: whole(source, "goldLooted"),
		moments: whole(source, "moments"),
		quests: whole(source, "quests"),
		found: readFound(content, source["found"])
	};
}
function readAffix(content, value) {
	if (!isFields(value)) return null;
	const affix = value["affix"];
	const rolled = value["value"];
	return typeof affix === "string" && content.affixes.has(affix) && typeof rolled === "number" && Number.isFinite(rolled) ? {
		affix,
		value: rolled,
		...value["slotVersion"] === 1 ? { slotVersion: 1 } : {}
	} : null;
}
function readSlot(value) {
	return ITEM_SLOTS.find((slot) => slot === value) ?? null;
}
function readWorn(content, value) {
	if (!isFields(value)) return null;
	const slot = readSlot(value["slot"]);
	const base = value["base"];
	const rarity = value["rarity"];
	const level = whole(value, "level");
	const affixes = value["affixes"];
	if (slot === null || typeof base !== "string" || typeof rarity !== "string" || level < 1 || !Array.isArray(affixes)) return null;
	if (content.itemBases.get(base)?.slot !== slot || !content.rarities.some((entry) => entry.id === rarity)) return null;
	return {
		slot,
		base,
		rarity,
		level,
		affixes: affixes.map((entry) => readAffix(content, entry)).filter((entry) => entry !== null)
	};
}
function readWornList(content, value) {
	const list = Array.isArray(value) ? value : [];
	const worn = [];
	for (const entry of list.slice(0, ITEM_SLOTS.length)) {
		const item = readWorn(content, entry);
		if (item !== null && !worn.some((held) => held.slot === item.slot)) worn.push(item);
	}
	return worn;
}
function readAllocated(content, value) {
	if (!Array.isArray(value)) return void 0;
	const valid = new Set(content.skillTree.map((node) => node.id));
	const seen = /* @__PURE__ */ new Set();
	const out = [];
	for (const entry of value) if (typeof entry === "string" && valid.has(entry) && !seen.has(entry)) {
		seen.add(entry);
		out.push(entry);
	}
	return out;
}
function readBuild(content, value) {
	if (!isFields(value) || !Array.isArray(value["bar"])) return null;
	const bar = value["bar"];
	const allocated = readAllocated(content, value["allocated"]);
	return {
		bar: bar.slice(0, PROFILE_LIMITS.bar).map((entry) => typeof entry === "string" && content.skills.has(entry) ? entry : null),
		places: whole(value, "places"),
		...allocated === void 0 ? {} : { allocated }
	};
}
function readProfile(content, value) {
	if (!isFields(value)) return null;
	const name = shortText(value["name"], PROFILE_LIMITS.nameChars);
	const level = whole(value, "level");
	if (name === null || level < 1) return null;
	const hero = value["hero"];
	const supporterTier = parseSupporterTier(value["supporterTier"]);
	return {
		name,
		hero: typeof hero === "string" && content.player.heroes.some((entry) => entry.id === hero) ? hero : null,
		level,
		furthest: shortText(value["furthest"], PROFILE_LIMITS.placeChars) ?? "",
		online: value["online"] === true,
		...supporterTier === null ? {} : { supporterTier },
		stats: readStats(content, value["stats"]),
		worn: readWornList(content, value["worn"]),
		build: readBuild(content, value["build"])
	};
}
function profilePath(name) {
	return `/v1/profile?name=${encodeURIComponent(name)}`;
}
function missing(answer) {
	const error = isFields(answer.body) ? answer.body["error"] : null;
	return isFields(error) && error["code"] === MISSING_CODE;
}
function lookupOf(content, answer) {
	if (answer === null) return { kind: "failed" };
	if (answer.status >= 200 && answer.status < 300) {
		const profile = readProfile(content, answer.body);
		return profile === null ? { kind: "failed" } : {
			kind: "ok",
			profile
		};
	}
	if (answer.status === 404) return missing(answer) ? { kind: "missing" } : { kind: "unsupported" };
	if (answer.status === 405 || answer.status === 501) return { kind: "unsupported" };
	return { kind: "failed" };
}
function createProfileApi(content, baseUrl, fetchFn) {
	return {
		async profile(name, signal) {
			return lookupOf(content, await exchange(fetchFn, `${baseUrl}${profilePath(name)}`, {
				method: "GET",
				signal
			}));
		},
		async characterProfile(token, characterId, signal) {
			return lookupOf(content, await exchange(fetchFn, `${baseUrl}/v1/characters/${encodeURIComponent(characterId)}/profile`, {
				method: "GET",
				headers: { Authorization: `Bearer ${token}` },
				signal
			}));
		}
	};
}
export { clearStoredBuild as a, readStoredBuild as c, captureSharedBuild as i, sharedBuildLine as l, BUILD_SHARE as n, decodeBuild as o, buildShareUrl as r, encodeBuild as s, createProfileApi as t, summarizeBuild as u };
