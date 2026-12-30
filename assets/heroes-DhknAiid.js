import { Cc as canRefund, Fc as startingPlaces, Ju as describeMod, Qu as statLabel, Sc as canAllocate, Xu as isRatio, Yu as describeSkillMod, ad as ITEM_SLOTS, bp as readServerUrl, kc as placeLinks, qu as describeExactMod, zc as armTip } from "./crest-icon-BS08CHUG.js";
/* empty css               */
import { t as loadContent } from "./content-CTY2fjhh.js";
import { S as createLobbyApi } from "./invite-link-BB3dmsrm.js";
import { n as BUILD_SHARE, o as decodeBuild, s as encodeBuild, t as createProfileApi } from "./profile-api-ZQzBmg4I.js";
import { n as createSupporterBadge, t as mountSiteHeader } from "./header-BZBkqYhV.js";
// src/heroes/profile-view.ts
var SLOT_LABELS = {
	weapon: "Weapon",
	head: "Head",
	chest: "Chest",
	hands: "Hands",
	legs: "Legs",
	feet: "Feet",
	charm: "Charm"
};
function formatPlayed(ms) {
	const totalMinutes = Math.floor(ms / 6e4);
	const hours = Math.floor(totalMinutes / 60);
	const minutes = totalMinutes % 60;
	if (hours > 0) return `${hours}h ${minutes}m`;
	return `${minutes}m`;
}
function humanizeId(id) {
	return id.split(/[_-]+/).filter((part) => part !== "").map((part) => `${part.slice(0, 1).toUpperCase()}${part.slice(1)}`).join(" ");
}
function formatAffixLine(content, affixId, value) {
	const def = content.affixes.get(affixId);
	if (def === void 0) return `${humanizeId(affixId)}: ${value}`;
	return describeMod({
		stat: def.stat,
		op: def.op,
		value
	});
}
function rarityOf(content, id) {
	return content.rarities.find((entry) => entry.id === id) ?? null;
}
function el$1(tag, className = "", text = "") {
	const node = document.createElement(tag);
	if (className !== "") node.className = className;
	if (text !== "") node.textContent = text;
	return node;
}
function renderCharacterProfile(host, content, profile) {
	host.replaceChildren();
	const header = el$1("div", "hero-sheet-head");
	const titleWrap = el$1("div", "hero-sheet-title");
	const nameRow = el$1("div", "hero-sheet-namerow");
	nameRow.append(el$1("h2", "", profile.name));
	if (profile.supporterTier !== void 0 && profile.supporterTier !== null) nameRow.append(createSupporterBadge(profile.supporterTier));
	if (profile.online) nameRow.append(el$1("span", "hero-online-pill", "Online now"));
	const heroLabel = profile.hero === "woman" ? "Mage" : profile.hero === "man" ? "Wayfarer" : "Hero";
	const meta = el$1("p", "hero-sheet-meta", `Level ${profile.level} ${heroLabel}${profile.furthest !== "" ? ` · Reached ${profile.furthest}` : ""}`);
	titleWrap.append(nameRow, meta);
	header.append(titleWrap);
	host.append(header);
	const statsGrid = el$1("div", "hero-stats-grid");
	const statPairs = [
		{
			label: "Time Played",
			value: formatPlayed(profile.stats.playedMs)
		},
		{
			label: "Kills",
			value: profile.stats.kills.toLocaleString("en-US")
		},
		{
			label: "Bosses Slain",
			value: profile.stats.bosses.toLocaleString("en-US")
		},
		{
			label: "Biggest Hit",
			value: profile.stats.biggestHit.toLocaleString("en-US")
		},
		{
			label: "Gold Looted",
			value: profile.stats.goldLooted.toLocaleString("en-US")
		},
		{
			label: "Quests Done",
			value: profile.stats.quests.toLocaleString("en-US")
		},
		{
			label: "Deaths",
			value: profile.stats.deaths.toLocaleString("en-US")
		},
		{
			label: "Tree Places",
			value: String(profile.build?.places ?? 0)
		}
	];
	for (const item of statPairs) {
		const card = el$1("div", "hero-stat-card");
		card.append(el$1("span", "hero-stat-label", item.label), el$1("strong", "hero-stat-value", item.value));
		statsGrid.append(card);
	}
	host.append(statsGrid);
	if (profile.build !== null) {
		const skillsSection = el$1("div", "hero-section");
		skillsSection.append(el$1("h3", "hero-section-title", "Active Skill Bar"));
		const skillRow = el$1("div", "hero-skill-bar");
		let shown = 0;
		for (const skillId of profile.build.bar) {
			if (skillId === null) continue;
			shown += 1;
			const chip = el$1("span", "hero-skill-chip", content.skills.get(skillId)?.name ?? humanizeId(skillId));
			skillRow.append(chip);
		}
		if (shown === 0) skillRow.append(el$1("span", "hero-muted", "No active skills slotted yet."));
		skillsSection.append(skillRow);
		host.append(skillsSection);
	}
	const gearSection = el$1("div", "hero-section");
	gearSection.append(el$1("h3", "hero-section-title", "Equipped Gear"));
	const gearGrid = el$1("div", "hero-gear-grid");
	const bySlot = new Map(profile.worn.map((item) => [item.slot, item]));
	for (const slot of ITEM_SLOTS) {
		const item = bySlot.get(slot);
		const card = el$1("article", item === void 0 ? "hero-gear-card empty" : "hero-gear-card");
		const slotTag = el$1("span", "hero-gear-slot", SLOT_LABELS[slot]);
		if (item === void 0) {
			card.append(slotTag, el$1("p", "hero-gear-empty", "Empty slot"));
			gearGrid.append(card);
			continue;
		}
		const base = content.itemBases.get(item.base);
		const rarity = rarityOf(content, item.rarity);
		if (rarity !== null) card.style.setProperty("--rarity-color", rarity.color);
		const head = el$1("div", "hero-gear-head");
		head.append(slotTag, el$1("span", "hero-gear-lvl", `iLvl ${item.level}`));
		const title = el$1("p", "hero-gear-name", base?.name ?? item.base);
		const rarityLine = el$1("p", "hero-gear-rarity", rarity?.name ?? item.rarity);
		const affixes = el$1("ul", "hero-gear-affixes");
		for (const rolled of item.affixes) affixes.append(el$1("li", "", formatAffixLine(content, rolled.affix, rolled.value)));
		if (base?.power !== null && base?.power !== void 0) affixes.append(el$1("li", "hero-gear-power", base.power.text));
		card.append(head, title, rarityLine, affixes);
		gearGrid.append(card);
	}
	gearSection.append(gearGrid);
	host.append(gearSection);
}
// src/heroes/tree-canvas.ts
var SVG_NS = "http://www.w3.org/2000/svg";
var MIN_SCALE = .65;
var MAX_SCALE = 8;
var DRAG_THRESHOLD = 5;
var TIP_OFFSET = 14;
var TIP_EDGE = 12;
function svgEl(tag, attrs) {
	const el = document.createElementNS(SVG_NS, tag);
	for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
	return el;
}
function div(className, text = "") {
	const node = document.createElement("div");
	node.className = className;
	if (text !== "") node.textContent = text;
	return node;
}
function createTreeCanvas(options) {
	const { host, graph, onSelect, onToggle } = options;
	const { bounds } = graph;
	let viewX = bounds.left;
	let viewY = bounds.top;
	let viewW = bounds.width;
	let viewH = bounds.height;
	let planning = false;
	let latestAllocated = /* @__PURE__ */ new Set();
	const svg = svgEl("svg", {
		class: "tree-svg",
		viewBox: `${viewX} ${viewY} ${viewW} ${viewH}`,
		role: "img",
		"aria-label": `Interactive Skill Tree with ${graph.nodes.length} places`
	});
	const edgeLayer = svgEl("g", { class: "tree-edges" });
	const nodeLayer = svgEl("g", { class: "tree-nodes" });
	const labelLayer = svgEl("g", { class: "tree-labels" });
	const edgeEls = /* @__PURE__ */ new Map();
	for (const edge of graph.edges) {
		const line = svgEl("line", {
			x1: String(edge.x1),
			y1: String(edge.y1),
			x2: String(edge.x2),
			y2: String(edge.y2),
			class: "tree-edge"
		});
		edgeLayer.append(line);
		edgeEls.set(edge.key, {
			el: line,
			edge
		});
	}
	const nodeEls = /* @__PURE__ */ new Map();
	for (const node of graph.nodes) {
		const circle = svgEl("circle", {
			cx: String(node.x),
			cy: String(node.y),
			r: String(node.radius),
			class: `tree-node tree-node-${node.kind}`,
			"data-node-id": node.id,
			style: `--node-tint: ${node.pathTint}`
		});
		nodeLayer.append(circle);
		nodeEls.set(node.id, {
			el: circle,
			node
		});
	}
	for (const label of graph.labels) {
		const text = svgEl("text", {
			x: String(label.x),
			y: String(label.y),
			fill: label.tint,
			class: "tree-path-label",
			"text-anchor": "middle"
		});
		text.textContent = label.name;
		labelLayer.append(text);
	}
	const tip = div("tree-hover-tip");
	tip.setAttribute("aria-hidden", "true");
	svg.append(edgeLayer, nodeLayer, labelLayer);
	host.replaceChildren(svg, tip);
	let tipNodeId = null;
	let tipNodeAllocated = false;
	let tipClientX = 0;
	let tipClientY = 0;
	const hideTip = () => {
		tipNodeId = null;
		tipNodeAllocated = false;
		tip.classList.remove("visible");
	};
	const positionTip = (clientX, clientY) => {
		tipClientX = clientX;
		tipClientY = clientY;
		const hostRect = host.getBoundingClientRect();
		if (hostRect.width <= 0 || hostRect.height <= 0) return;
		const tipW = tip.offsetWidth > 0 ? tip.offsetWidth : 260;
		const tipH = tip.offsetHeight > 0 ? tip.offsetHeight : 110;
		let left = clientX - hostRect.left + TIP_OFFSET;
		let top = clientY - hostRect.top + TIP_OFFSET;
		if (left + tipW + TIP_EDGE > hostRect.width) left = Math.max(TIP_EDGE, clientX - hostRect.left - tipW - TIP_OFFSET);
		if (top + tipH + TIP_EDGE > hostRect.height) top = Math.max(TIP_EDGE, clientY - hostRect.top - tipH - TIP_OFFSET);
		tip.style.left = `${Math.round(left)}px`;
		tip.style.top = `${Math.round(top)}px`;
	};
	const renderTipContent = (node) => {
		const held = latestAllocated.has(node.id);
		tipNodeId = node.id;
		tipNodeAllocated = held;
		tip.replaceChildren();
		const head = div("tree-hover-meta");
		const pathSpan = document.createElement("span");
		pathSpan.className = "tree-hover-path";
		pathSpan.style.color = node.pathTint;
		pathSpan.textContent = node.pathName;
		const kindSpan = document.createElement("span");
		kindSpan.className = "tree-hover-kind";
		kindSpan.textContent = node.specialty !== null ? `${node.kind} · ${node.specialty}` : node.kind;
		head.append(pathSpan, kindSpan);
		if (held) {
			const heldSpan = document.createElement("span");
			heldSpan.className = "tree-hover-held";
			heldSpan.textContent = "Allocated";
			head.append(heldSpan);
		}
		const titleEl = document.createElement("p");
		titleEl.className = "tree-hover-name";
		titleEl.textContent = node.name;
		const descEl = document.createElement("p");
		descEl.className = "tree-hover-desc";
		descEl.textContent = node.description;
		tip.append(head, titleEl, descEl);
		const generatedSummary = node.bonuses.join(" · ");
		if (node.bonuses.length > 0 && node.description !== generatedSummary) {
			const list = document.createElement("ul");
			list.className = "tree-hover-bonuses";
			for (const bonus of node.bonuses) {
				const item = document.createElement("li");
				item.textContent = bonus;
				list.append(item);
			}
			tip.append(list);
		} else if (node.bonuses.length === 0 && node.weapon !== null) {
			const reqEl = document.createElement("p");
			reqEl.className = "tree-hover-req";
			reqEl.textContent = `Requires ${node.weapon}`;
			tip.append(reqEl);
		}
	};
	const showTip = (node, clientX, clientY) => {
		tipClientX = clientX;
		tipClientY = clientY;
		const held = latestAllocated.has(node.id);
		if (tipNodeId !== node.id || tipNodeAllocated !== held) renderTipContent(node);
		tip.classList.add("visible");
		positionTip(clientX, clientY);
	};
	const applyViewBox = () => {
		svg.setAttribute("viewBox", `${viewX.toFixed(1)} ${viewY.toFixed(1)} ${viewW.toFixed(1)} ${viewH.toFixed(1)}`);
	};
	const clampZoom = (nextW, nextH, anchorX, anchorY) => {
		const minW = bounds.width / MAX_SCALE;
		const maxW = bounds.width / MIN_SCALE;
		const clampedW = Math.min(maxW, Math.max(minW, nextW));
		const clampedH = nextH * (clampedW / nextW);
		const fracX = (anchorX - viewX) / viewW;
		const fracY = (anchorY - viewY) / viewH;
		viewW = clampedW;
		viewH = clampedH;
		viewX = anchorX - fracX * viewW;
		viewY = anchorY - fracY * viewH;
		applyViewBox();
	};
	const fit = () => {
		viewX = bounds.left;
		viewY = bounds.top;
		viewW = bounds.width;
		viewH = bounds.height;
		applyViewBox();
	};
	const zoomBy = (factor) => {
		const cx = viewX + viewW / 2;
		const cy = viewY + viewH / 2;
		clampZoom(viewW / factor, viewH / factor, cx, cy);
	};
	const focusNode = (nodeId) => {
		const entry = nodeEls.get(nodeId);
		if (entry === void 0) return;
		const targetW = Math.min(viewW, bounds.width / 2.6);
		const targetH = bounds.height * (targetW / bounds.width);
		viewW = targetW;
		viewH = targetH;
		viewX = entry.node.x - viewW / 2;
		viewY = entry.node.y - viewH / 2;
		applyViewBox();
	};
	let dragging = false;
	let moved = false;
	let startClientX = 0;
	let startClientY = 0;
	let startViewX = 0;
	let startViewY = 0;
	svg.addEventListener("pointerdown", (event) => {
		if (event.button !== 0) return;
		dragging = true;
		moved = false;
		startClientX = event.clientX;
		startClientY = event.clientY;
		startViewX = viewX;
		startViewY = viewY;
		hideTip();
		svg.classList.add("dragging");
	});
	svg.addEventListener("pointermove", (event) => {
		if (dragging) {
			const dx = event.clientX - startClientX;
			const dy = event.clientY - startClientY;
			if (!moved && Math.hypot(dx, dy) > DRAG_THRESHOLD) {
				moved = true;
				svg.setPointerCapture(event.pointerId);
			}
			if (!moved) return;
			const rect = svg.getBoundingClientRect();
			if (rect.width <= 0 || rect.height <= 0) return;
			viewX = startViewX - dx / rect.width * viewW;
			viewY = startViewY - dy / rect.height * viewH;
			applyViewBox();
			return;
		}
		if (tipNodeId !== null) positionTip(event.clientX, event.clientY);
	});
	const endDrag = (event) => {
		if (!dragging) return;
		dragging = false;
		svg.classList.remove("dragging");
		if (svg.hasPointerCapture(event.pointerId)) svg.releasePointerCapture(event.pointerId);
	};
	svg.addEventListener("pointerup", endDrag);
	svg.addEventListener("pointercancel", endDrag);
	window.addEventListener("pointerup", endDrag);
	window.addEventListener("pointercancel", endDrag);
	svg.addEventListener("wheel", (event) => {
		event.preventDefault();
		hideTip();
		const rect = svg.getBoundingClientRect();
		if (rect.width <= 0 || rect.height <= 0) return;
		const anchorX = viewX + (event.clientX - rect.left) / rect.width * viewW;
		const anchorY = viewY + (event.clientY - rect.top) / rect.height * viewH;
		const factor = event.deltaY < 0 ? 1.18 : 1 / 1.18;
		clampZoom(viewW / factor, viewH / factor, anchorX, anchorY);
	}, { passive: false });
	svg.addEventListener("click", (event) => {
		if (moved) return;
		const target = event.target;
		if (!(target instanceof Element)) return;
		const nodeEl = target.closest("[data-node-id]");
		if (nodeEl === null) return;
		const id = nodeEl.getAttribute("data-node-id");
		if (id === null) return;
		const found = nodeEls.get(id);
		if (found === void 0) return;
		onSelect(found.node);
		if (planning) onToggle(found.node);
	});
	svg.addEventListener("pointerover", (event) => {
		if (dragging) return;
		const target = event.target;
		if (!(target instanceof Element)) {
			hideTip();
			return;
		}
		const id = target.getAttribute("data-node-id");
		if (id === null) {
			hideTip();
			return;
		}
		const found = nodeEls.get(id);
		if (found !== void 0) {
			onSelect(found.node);
			if (event.pointerType !== "touch") showTip(found.node, event.clientX, event.clientY);
		}
	});
	svg.addEventListener("pointerleave", hideTip);
	const update = (state) => {
		planning = state.planning;
		latestAllocated = state.allocated;
		if (tipNodeId !== null && tip.classList.contains("visible")) {
			if (latestAllocated.has(tipNodeId) !== tipNodeAllocated) {
				const activeTipNode = nodeEls.get(tipNodeId);
				if (activeTipNode !== void 0) {
					renderTipContent(activeTipNode.node);
					positionTip(tipClientX, tipClientY);
				}
			}
		}
		svg.classList.toggle("planning", planning);
		const hasSearch = state.matches.size > 0;
		for (const { el, edge } of edgeEls.values()) {
			const lit = state.allocated.has(edge.from) && state.allocated.has(edge.to);
			const near = !lit && planning && (state.allocated.has(edge.from) && state.reachable.has(edge.to) || state.allocated.has(edge.to) && state.reachable.has(edge.from));
			el.classList.toggle("lit", lit);
			el.classList.toggle("near", near);
		}
		for (const { el, node } of nodeEls.values()) {
			const held = state.allocated.has(node.id);
			const reach = planning && !held && state.reachable.has(node.id);
			const matched = hasSearch && state.matches.has(node.id);
			const dimmed = hasSearch && !matched && !held;
			el.classList.toggle("held", held);
			el.classList.toggle("reach", reach);
			el.classList.toggle("match", matched);
			el.classList.toggle("dim", dimmed);
			el.classList.toggle("selected", state.selectedId === node.id);
		}
	};
	return {
		update,
		zoomBy,
		fit,
		focusNode
	};
}
// src/heroes/tree-planner.ts
var SCALE = 12;
var MARGIN = 32;
var RADIUS = {
	minor: 2.6,
	notable: 4.5,
	keystone: 6.4
};
var FALLBACK_TINT = "#f59e3d";
function formatStatMod(mod) {
	return describeExactMod(mod);
}
function weaponLabelOf(weapon) {
	if (weapon === null || weapon.trim() === "") return null;
	return weapon.split(/[_-]+/).filter((part) => part !== "").map((part) => `${part.slice(0, 1).toUpperCase()}${part.slice(1)}`).join(" ");
}
function pathInfoOf(content, node) {
	if (node.common !== null) return {
		name: "Common",
		tint: content.chart.common.tint
	};
	const path = content.chart.paths.find((entry) => entry.id === node.path);
	return {
		name: path?.name ?? "Origin",
		tint: path?.tint ?? FALLBACK_TINT
	};
}
function specialtyNameOf(content, id) {
	if (id === null) return null;
	return content.chart.specialties.find((entry) => entry.id === id)?.name ?? id;
}
function bonusesOf(content, node) {
	const lines = node.statMods.map(formatStatMod);
	for (const mod of node.skillMods) lines.push(describeSkillMod(content, mod));
	if (node.unlock !== null) {
		const skillName = content.skills.get(node.unlock)?.name ?? node.unlock;
		lines.push(`Unlocks skill: ${skillName}`);
	}
	for (const variant of node.variants) {
		const baseName = content.skills.get(variant.skill)?.name ?? variant.skill;
		const nextName = content.skills.get(variant.becomes)?.name ?? variant.becomes;
		lines.push(`Transforms ${baseName} into ${nextName}`);
	}
	const weaponLabel = weaponLabelOf(node.weapon);
	if (weaponLabel !== null) lines.push(`Requires weapon: ${weaponLabel}`);
	return lines;
}
function buildTreeGraph(content) {
	const nodes = content.skillTree.map((node) => {
		const pathInfo = pathInfoOf(content, node);
		const bonuses = bonusesOf(content, node);
		const cleanDesc = node.description.trim();
		const description = cleanDesc !== "" ? cleanDesc : bonuses.join(" · ");
		return {
			id: node.id,
			name: node.name,
			description,
			kind: node.kind,
			pathName: pathInfo.name,
			pathTint: pathInfo.tint,
			specialty: specialtyNameOf(content, node.specialty),
			weapon: weaponLabelOf(node.weapon),
			x: Math.round(node.column * SCALE * 10) / 10,
			y: Math.round(node.row * SCALE * 10) / 10,
			radius: RADIUS[node.kind],
			bonuses
		};
	});
	const byId = new Map(nodes.map((node) => [node.id, node]));
	const links = placeLinks(content);
	const seenEdges = /* @__PURE__ */ new Set();
	const edges = [];
	for (const node of nodes) for (const neighborId of links.get(node.id) ?? []) {
		const key = node.id < neighborId ? `${node.id}|${neighborId}` : `${neighborId}|${node.id}`;
		if (seenEdges.has(key)) continue;
		seenEdges.add(key);
		const other = byId.get(neighborId);
		if (other === void 0) continue;
		edges.push({
			key,
			from: node.id,
			to: other.id,
			x1: node.x,
			y1: node.y,
			x2: other.x,
			y2: other.y
		});
	}
	const labels = [];
	for (const path of content.chart.paths) {
		const tip = armTip(content, path.id);
		if (tip === null) continue;
		const tipView = byId.get(tip.id);
		if (tipView === void 0) continue;
		const dist = Math.hypot(tipView.x, tipView.y);
		const factor = dist === 0 ? 1 : (dist + 22) / dist;
		labels.push({
			name: path.name,
			tint: path.tint,
			x: Math.round(tipView.x * factor * 10) / 10,
			y: Math.round(tipView.y * factor * 10) / 10
		});
	}
	let minX = Infinity;
	let maxX = -Infinity;
	let minY = Infinity;
	let maxY = -Infinity;
	for (const node of nodes) {
		if (node.x < minX) minX = node.x;
		if (node.x > maxX) maxX = node.x;
		if (node.y < minY) minY = node.y;
		if (node.y > maxY) maxY = node.y;
	}
	for (const label of labels) {
		if (label.x - 40 < minX) minX = label.x - 40;
		if (label.x + 40 > maxX) maxX = label.x + 40;
		if (label.y - 16 < minY) minY = label.y - 16;
		if (label.y + 16 > maxY) maxY = label.y + 16;
	}
	return {
		nodes,
		byId,
		edges,
		labels,
		bounds: {
			left: Math.round((minX - MARGIN) * 10) / 10,
			top: Math.round((minY - MARGIN) * 10) / 10,
			width: Math.round((maxX - minX + 64) * 10) / 10,
			height: Math.round((maxY - minY + 64) * 10) / 10
		}
	};
}
function reachableIds(content, allocated) {
	if (allocated.length >= BUILD_SHARE.maxNodes) return /* @__PURE__ */ new Set();
	const out = /* @__PURE__ */ new Set();
	if (allocated.length === 0) {
		for (const id of startingPlaces(content)) out.add(id);
		return out;
	}
	const held = new Set(allocated);
	const links = placeLinks(content);
	for (const id of allocated) for (const next of links.get(id) ?? []) if (!held.has(next) && canAllocate(content, allocated, 1, next)) out.add(next);
	return out;
}
function clampAllocated(allocated) {
	return allocated.length > BUILD_SHARE.maxNodes ? allocated.slice(0, BUILD_SHARE.maxNodes) : allocated;
}
function togglePlannedNode(content, allocated, nodeId) {
	const bounded = clampAllocated(allocated);
	if (bounded.includes(nodeId)) {
		if (canRefund(content, bounded, nodeId)) return {
			kind: "ok",
			allocated: bounded.filter((id) => id !== nodeId)
		};
		return {
			kind: "refused",
			reason: startingPlaces(content).includes(nodeId) ? "root" : "split"
		};
	}
	if (bounded.length >= BUILD_SHARE.maxNodes) return {
		kind: "refused",
		reason: "max_nodes"
	};
	if (!canAllocate(content, bounded, 1, nodeId)) {
		const node = content.skillTree.find((entry) => entry.id === nodeId);
		if (node !== void 0 && node.specialty !== null) return {
			kind: "refused",
			reason: "specialty"
		};
		return {
			kind: "refused",
			reason: "connect"
		};
	}
	return {
		kind: "ok",
		allocated: [...bounded, nodeId]
	};
}
function searchTreeNodes(graph, rawQuery) {
	const query = rawQuery.trim().toLowerCase();
	if (query === "") return /* @__PURE__ */ new Set();
	const matches = /* @__PURE__ */ new Set();
	for (const node of graph.nodes) if (`${node.name} ${node.pathName} ${node.specialty ?? ""} ${node.weapon ?? ""} ${node.kind} ${node.description} ${node.bonuses.join(" ")}`.toLowerCase().includes(query)) matches.add(node.id);
	return matches;
}
function formatRatioPercent(value) {
	const pct = Number((Math.abs(value) * 100).toFixed(1));
	return `${value < 0 ? "−" : "+"}${pct}%`;
}
function summarizeAllocatedTree(content, allocated) {
	const held = new Set(allocated);
	const keystones = [];
	const unlockedSkills = [];
	const transforms = [];
	const flatTotals = /* @__PURE__ */ new Map();
	const ratioTotals = /* @__PURE__ */ new Map();
	for (const node of content.skillTree) {
		if (!held.has(node.id)) continue;
		if (node.kind === "keystone") keystones.push(node.name);
		if (node.unlock !== null) {
			const skillName = content.skills.get(node.unlock)?.name ?? node.unlock;
			if (!unlockedSkills.includes(skillName)) unlockedSkills.push(skillName);
		}
		for (const variant of node.variants) {
			const line = `${content.skills.get(variant.skill)?.name ?? variant.skill} → ${content.skills.get(variant.becomes)?.name ?? variant.becomes}`;
			if (!transforms.includes(line)) transforms.push(line);
		}
		for (const mod of node.statMods) if (isRatio(mod.stat, mod.op)) ratioTotals.set(mod.stat, (ratioTotals.get(mod.stat) ?? 0) + mod.value);
		else flatTotals.set(mod.stat, (flatTotals.get(mod.stat) ?? 0) + mod.value);
	}
	const stats = [];
	for (const [stat, value] of flatTotals.entries()) {
		if (Math.abs(value) < .001) continue;
		const rounded = Math.round(value * 10) / 10;
		const sign = rounded < 0 ? "−" : "+";
		stats.push({
			label: statLabel(stat),
			value: `${sign}${Math.abs(rounded)}`
		});
	}
	for (const [stat, value] of ratioTotals.entries()) {
		if (Math.abs(value) < 5e-4) continue;
		stats.push({
			label: statLabel(stat),
			value: formatRatioPercent(value)
		});
	}
	stats.sort((left, right) => left.label.localeCompare(right.label));
	return {
		points: allocated.length,
		maxPoints: BUILD_SHARE.maxNodes,
		keystones,
		unlockedSkills,
		transforms,
		stats
	};
}
function buildUrls(content, build, origin) {
	const encoded = encodeBuild(content, build);
	const param = `${BUILD_SHARE.param}=${encodeURIComponent(encoded)}`;
	return {
		encoded,
		webUrl: `${origin}/heroes/?${param}`,
		playUrl: `/play/?${param}`
	};
}
// src/heroes/main.ts
var FETCH_FN = (url, init) => fetch(url, init);
var TIMEOUT_MS = 8e3;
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
var headerMount = document.querySelector("[data-site-header]");
var header = headerMount === null ? null : mountSiteHeader(headerMount);
var content = loadContent();
var graph = buildTreeGraph(content);
var server = readServerUrl(void 0);
var profileApi = server.kind === "ok" ? createProfileApi(content, server.url, FETCH_FN) : null;
var rosterPanel = byId("heroes-roster", HTMLElement);
var ladderStrip = byId("heroes-ladder-strip", HTMLElement);
var searchForm = byId("hero-lookup-form", HTMLFormElement);
var searchInput = byId("hero-lookup-input", HTMLInputElement);
var statusBanner = byId("heroes-status", HTMLElement);
var profileCard = byId("hero-profile-card", HTMLElement);
var treeStage = byId("tree-canvas-stage", HTMLElement);
var treeSearch = byId("tree-search-input", HTMLInputElement);
var treeModeBtn = byId("tree-mode-toggle", HTMLButtonElement);
var treeResetBtn = byId("tree-reset-btn", HTMLButtonElement);
var treeCopyBtn = byId("tree-copy-btn", HTMLButtonElement);
var treePlayLink = byId("tree-play-link", HTMLAnchorElement);
var treeZoomIn = byId("tree-zoom-in", HTMLButtonElement);
var treeZoomOut = byId("tree-zoom-out", HTMLButtonElement);
var treeFitBtn = byId("tree-fit-btn", HTMLButtonElement);
var treeCountBadge = byId("tree-count-badge", HTMLElement);
var treeInspector = byId("tree-inspector", HTMLElement);
var treeSummary = byId("tree-summary", HTMLElement);
var treeTotalLabel = byId("tree-total-places", HTMLElement);
if (treeTotalLabel !== null) treeTotalLabel.textContent = graph.nodes.length.toLocaleString("en-US");
var activeProfile = null;
var activeRosterId = null;
var planning = false;
var allocated = [];
var buildHero = "man";
var buildName = null;
var buildLevel = 1;
var buildBar = [];
var selectedNode = null;
var searchMatches = /* @__PURE__ */ new Set();
var noteText = "";
var showStatus = (message, isError = false) => {
	if (statusBanner === null) return;
	statusBanner.textContent = message;
	statusBanner.className = isError ? "heroes-status error" : "heroes-status";
	statusBanner.hidden = message === "";
};
var renderInspector = () => {
	if (treeInspector === null) return;
	treeInspector.replaceChildren();
	if (selectedNode === null) {
		treeInspector.append(el("p", "tree-inspector-kicker", "Skill Tree Inspector"), el("h3", "", `${graph.nodes.length.toLocaleString("en-US")} Places Across Five Paths`), el("p", "tree-inspector-desc", planning ? "Click any highlighted place to allocate or refund a point. Drag to pan and scroll to zoom." : "Hover or click any place on the tree to read its stats, keystones, and skill transforms. Toggle Plan Build to experiment."));
		return;
	}
	const node = selectedNode;
	const held = allocated.includes(node.id);
	const badgeRow = el("div", "tree-inspector-badges");
	const pathBadge = el("span", "tree-badge", node.pathName);
	pathBadge.style.setProperty("--badge-tint", node.pathTint);
	badgeRow.append(pathBadge, el("span", "tree-badge muted", node.kind));
	if (node.specialty !== null) badgeRow.append(el("span", "tree-badge spec", node.specialty));
	if (node.weapon !== null) badgeRow.append(el("span", "tree-badge muted", node.weapon));
	if (held) badgeRow.append(el("span", "tree-badge held", "Allocated"));
	treeInspector.append(badgeRow, el("h3", "", node.name));
	const generatedSummary = node.bonuses.join(" · ");
	const hasAuthoredDescription = node.description !== "" && node.description !== generatedSummary;
	if (hasAuthoredDescription) treeInspector.append(el("p", "tree-inspector-desc", node.description));
	const extraBonuses = hasAuthoredDescription ? node.bonuses.filter((line) => line.trim().toLowerCase() !== node.description.trim().toLowerCase()) : node.bonuses;
	if (extraBonuses.length > 0) {
		const list = el("ul", "tree-inspector-bonuses");
		for (const line of extraBonuses) list.append(el("li", "", line));
		treeInspector.append(list);
	} else if (!hasAuthoredDescription && node.description !== "") treeInspector.append(el("p", "tree-inspector-desc", node.description));
	if (noteText !== "") treeInspector.append(el("p", "tree-inspector-note", noteText));
	if (planning) {
		const action = el("button", held ? "heroes-btn quiet" : "heroes-btn", held ? "Remove point" : "Allocate point");
		action.type = "button";
		action.addEventListener("click", () => {
			handleToggle(node);
		});
		treeInspector.append(action);
	}
};
var renderSummary = () => {
	if (treeSummary === null) return;
	const totals = summarizeAllocatedTree(content, allocated);
	if (treeCountBadge !== null) treeCountBadge.textContent = `${totals.points} / ${totals.maxPoints} points`;
	const urls = buildUrls(content, {
		name: buildName,
		hero: buildHero,
		level: Math.max(buildLevel, totals.points + 1),
		allocated,
		bar: buildBar
	}, window.location.origin);
	if (treePlayLink !== null) treePlayLink.href = urls.playUrl;
	treeSummary.replaceChildren();
	const top = el("div", "tree-summary-head");
	top.append(el("h3", "", "Allocated Tree Summary"), el("span", "tree-summary-count", `${totals.points} places`));
	treeSummary.append(top);
	if (totals.points === 0) {
		const emptyMsg = activeProfile !== null && activeProfile.build !== null && activeProfile.build.places > 0 && activeProfile.build.allocated === void 0 ? `${activeProfile.name} has ${activeProfile.build.places} skill points allocated (node breakdown unlocks after the server update).` : "No skill tree places selected yet. Pick a hero above or enable Plan Build to chart a route.";
		treeSummary.append(el("p", "hero-muted", emptyMsg));
		return;
	}
	if (totals.keystones.length > 0) {
		const kWrap = el("div", "tree-summary-block");
		kWrap.append(el("h4", "", "Keystones"));
		const tags = el("div", "tree-summary-tags");
		for (const k of totals.keystones) tags.append(el("span", "tree-tag keystone", k));
		kWrap.append(tags);
		treeSummary.append(kWrap);
	}
	if (totals.unlockedSkills.length > 0) {
		const sWrap = el("div", "tree-summary-block");
		sWrap.append(el("h4", "", "Unlocked Skills"));
		const tags = el("div", "tree-summary-tags");
		for (const s of totals.unlockedSkills) tags.append(el("span", "tree-tag skill", s));
		sWrap.append(tags);
		treeSummary.append(sWrap);
	}
	if (totals.transforms.length > 0) {
		const tWrap = el("div", "tree-summary-block");
		tWrap.append(el("h4", "", "Skill Transforms"));
		const tags = el("div", "tree-summary-tags");
		for (const tr of totals.transforms) tags.append(el("span", "tree-tag transform", tr));
		tWrap.append(tags);
		treeSummary.append(tWrap);
	}
	if (totals.stats.length > 0) {
		const grid = el("dl", "tree-summary-stats");
		for (const stat of totals.stats.slice(0, 18)) {
			const row = el("div", "tree-summary-stat");
			row.append(el("dt", "", stat.label), el("dd", "", stat.value));
			grid.append(row);
		}
		treeSummary.append(grid);
	}
};
var canvas = null;
var syncCanvas = () => {
	if (canvas === null) return;
	canvas.update({
		allocated: new Set(allocated),
		reachable: reachableIds(content, allocated),
		matches: searchMatches,
		selectedId: selectedNode?.id ?? null,
		planning
	});
	if (treeModeBtn !== null) {
		treeModeBtn.textContent = planning ? "Exit Planner" : "Plan Build";
		treeModeBtn.setAttribute("aria-pressed", String(planning));
	}
	if (treeResetBtn !== null) treeResetBtn.hidden = !planning || allocated.length === 0;
	renderInspector();
	renderSummary();
};
var handleToggle = (node) => {
	const outcome = togglePlannedNode(content, allocated, node.id);
	if (outcome.kind === "ok") {
		allocated = outcome.allocated;
		noteText = "";
	} else if (outcome.reason === "max_nodes") noteText = `Shareable builds hold at most ${BUILD_SHARE.maxNodes} places.`;
	else if (outcome.reason === "specialty") noteText = "That specialty is closed by another specialty already chosen.";
	else if (outcome.reason === "connect") noteText = "Select a starting place or a place adjacent to your current route.";
	else if (outcome.reason === "root") noteText = "Remove outer branches before removing a starting place.";
	else noteText = "Removing this place would disconnect part of your route.";
	syncCanvas();
};
if (treeStage !== null) canvas = createTreeCanvas({
	host: treeStage,
	graph,
	onSelect: (node) => {
		selectedNode = node;
		noteText = "";
		syncCanvas();
	},
	onToggle: (node) => {
		handleToggle(node);
	}
});
var profileRequestSeq = 0;
var autoLoadedAccountId = null;
var lastRosterAccountId = null;
var clearOwnedProfile = () => {
	if (activeRosterId === null) return;
	profileRequestSeq += 1;
	activeRosterId = null;
	activeProfile = null;
	buildHero = "man";
	buildName = "Planned Build";
	buildLevel = 1;
	buildBar = [];
	allocated = [];
	planning = false;
	noteText = "";
	showStatus("");
	if (profileCard !== null) {
		profileCard.hidden = true;
		profileCard.replaceChildren();
	}
	syncCanvas();
};
var showProfileSkeleton = (label) => {
	if (profileCard === null) return;
	profileCard.hidden = false;
	profileCard.classList.add("loading");
	profileCard.replaceChildren();
	const head = el("div", "hero-skeleton-head");
	head.append(el("div", "ui-skeleton hero-skel-title"), el("p", "hero-muted", label));
	const grid = el("div", "hero-stats-grid");
	for (let i = 0; i < 6; i += 1) grid.append(el("div", "ui-skeleton hero-skel-stat"));
	profileCard.append(head, grid);
};
var applyProfile = (profile) => {
	activeProfile = profile;
	buildHero = profile.hero ?? "man";
	buildName = profile.name;
	buildLevel = profile.level;
	buildBar = profile.build?.bar ?? [];
	const rawAllocated = profile.build?.allocated ?? [];
	allocated = clampAllocated(rawAllocated);
	planning = false;
	noteText = rawAllocated.length > allocated.length ? `Showing the first ${allocated.length} of ${rawAllocated.length} allocated places (the build share limit).` : "";
	if (profileCard !== null) {
		profileCard.hidden = false;
		profileCard.classList.remove("loading");
		renderCharacterProfile(profileCard, content, profile);
	}
	syncCanvas();
};
var restoreProfileCard = () => {
	if (profileCard === null) return;
	profileCard.classList.remove("loading");
	if (activeProfile !== null) {
		profileCard.hidden = false;
		renderCharacterProfile(profileCard, content, activeProfile);
	} else profileCard.hidden = true;
};
var loadByName = async (name) => {
	const trimmed = name.trim();
	if (trimmed === "") return;
	if (profileApi === null) {
		showStatus("Live character lookup requires a connected game server. You can still browse and plan on the Skill Tree below.", true);
		return;
	}
	const reqId = ++profileRequestSeq;
	showStatus("");
	showProfileSkeleton(`Looking up ${trimmed}...`);
	const result = await profileApi.profile(trimmed, AbortSignal.timeout(TIMEOUT_MS));
	if (reqId !== profileRequestSeq) return;
	if (result.kind === "ok") {
		showStatus("");
		activeRosterId = null;
		applyProfile(result.profile);
		const url = new URL(window.location.href);
		url.searchParams.set("name", result.profile.name);
		url.searchParams.delete(BUILD_SHARE.param);
		window.history.replaceState(null, "", url.toString());
		return;
	}
	restoreProfileCard();
	if (result.kind === "missing") showStatus(`No character named "${trimmed}" was found on the live server.`, true);
	else showStatus("Could not reach the character server right now. Try again shortly.", true);
};
var loadOwnedCharacter = async (character, token) => {
	if (profileApi === null) return false;
	const reqId = ++profileRequestSeq;
	const prevRosterId = activeRosterId;
	activeRosterId = character.id;
	showStatus("");
	showProfileSkeleton(`Loading ${character.name}...`);
	let result = await profileApi.characterProfile(token, character.id, AbortSignal.timeout(TIMEOUT_MS));
	if (reqId !== profileRequestSeq) return false;
	if (result.kind === "unsupported" || result.kind === "missing") {
		result = await profileApi.profile(character.name, AbortSignal.timeout(TIMEOUT_MS));
		if (reqId !== profileRequestSeq) return false;
	}
	if (result.kind === "ok") {
		showStatus("");
		applyProfile(result.profile);
		return true;
	}
	activeRosterId = prevRosterId;
	restoreProfileCard();
	showStatus(`Could not load ${character.name} right now.`, true);
	return false;
};
var renderRoster = (state) => {
	if (rosterPanel === null) return;
	if (state.probing && !state.signedIn) {
		rosterPanel.replaceChildren();
		const skel = el("div", "heroes-roster-cards");
		for (let i = 0; i < 3; i += 1) skel.append(el("div", "ui-skeleton hero-roster-skel"));
		rosterPanel.append(skel);
		return;
	}
	rosterPanel.replaceChildren();
	const nextAccountKey = state.signedIn ? state.accountId ?? "signed-in" : null;
	if (lastRosterAccountId !== null && lastRosterAccountId !== nextAccountKey) clearOwnedProfile();
	lastRosterAccountId = nextAccountKey;
	if (!state.signedIn) {
		autoLoadedAccountId = null;
		clearOwnedProfile();
		const prompt = el("div", "heroes-roster-guest");
		prompt.append(el("p", "", "Sign in to view all of your characters, equipped gear, and Skill Trees outside the game."));
		if (state.status !== "offline") {
			const btn = el("button", "heroes-btn", "Sign in to view my heroes");
			btn.type = "button";
			btn.addEventListener("click", () => header?.openSignIn());
			prompt.append(btn);
		}
		rosterPanel.append(prompt);
		return;
	}
	if (state.characters.length === 0) {
		const empty = el("div", "heroes-roster-guest");
		empty.append(el("p", "", `Signed in as ${state.displayName}. You have no cloud heroes saved yet.`), el("a", "heroes-btn", "Create your first hero in Play"));
		const link = empty.querySelector("a");
		if (link instanceof HTMLAnchorElement) link.href = "/play/";
		rosterPanel.append(empty);
		return;
	}
	const list = el("div", "heroes-roster-cards");
	for (const character of state.characters) {
		const btn = el("button", character.id === activeRosterId ? "hero-roster-card active" : "hero-roster-card");
		btn.type = "button";
		const heroLabel = character.hero === "woman" ? "Mage" : "Wayfarer";
		btn.append(el("strong", "", character.name), el("span", "", `Lv ${character.level} ${heroLabel}${character.furthest !== "" ? ` · ${character.furthest}` : ""}`));
		btn.addEventListener("click", () => {
			const currentToken = header?.auth.snapshot().token ?? null;
			if (currentToken !== null) (async () => {
				if (await loadOwnedCharacter(character, currentToken)) renderRoster(header?.auth.snapshot() ?? state);
			})();
		});
		list.append(btn);
	}
	rosterPanel.append(list);
	const incoming = new URLSearchParams(window.location.search);
	const accountKey = state.accountId ?? "signed-in";
	if (activeProfile === null && autoLoadedAccountId !== accountKey && !incoming.has("name") && !incoming.has(BUILD_SHARE.param) && state.token !== null) {
		autoLoadedAccountId = accountKey;
		const first = state.characters[0];
		if (first !== void 0) {
			const token = state.token;
			(async () => {
				if (await loadOwnedCharacter(first, token)) renderRoster(header?.auth.snapshot() ?? state);
			})();
		}
	}
};
if (searchForm !== null && searchInput !== null) searchForm.addEventListener("submit", (event) => {
	event.preventDefault();
	loadByName(searchInput.value);
});
if (treeModeBtn !== null) treeModeBtn.addEventListener("click", () => {
	planning = !planning;
	noteText = "";
	syncCanvas();
});
if (treeResetBtn !== null) treeResetBtn.addEventListener("click", () => {
	allocated = [];
	noteText = "";
	syncCanvas();
});
if (treeCopyBtn !== null) treeCopyBtn.addEventListener("click", () => {
	const urls = buildUrls(content, {
		name: buildName,
		hero: buildHero,
		level: Math.max(buildLevel, allocated.length + 1),
		allocated,
		bar: buildBar
	}, window.location.origin);
	(async () => {
		try {
			await navigator.clipboard.writeText(urls.webUrl);
			treeCopyBtn.textContent = "Link copied";
			window.setTimeout(() => {
				treeCopyBtn.textContent = "Copy Build Link";
			}, 1800);
		} catch {
			return;
		}
	})();
});
if (treeZoomIn !== null) treeZoomIn.addEventListener("click", () => canvas?.zoomBy(1.35));
if (treeZoomOut !== null) treeZoomOut.addEventListener("click", () => canvas?.zoomBy(1 / 1.35));
if (treeFitBtn !== null) treeFitBtn.addEventListener("click", () => canvas?.fit());
if (treeSearch !== null) treeSearch.addEventListener("input", () => {
	searchMatches = searchTreeNodes(graph, treeSearch.value);
	if (searchMatches.size === 1) {
		const only = [...searchMatches][0];
		if (only !== void 0) {
			selectedNode = graph.byId.get(only) ?? selectedNode;
			canvas?.focusNode(only);
		}
	}
	syncCanvas();
});
var loadLadderQuickPicks = async () => {
	if (server.kind !== "ok" || ladderStrip === null) {
		if (ladderStrip !== null) ladderStrip.replaceChildren(el("span", "heroes-ladder-label", "Top Ladder:"), el("span", "hero-muted", "Connect to live server to browse ladder heroes."));
		return;
	}
	const result = await createLobbyApi(server.url, FETCH_FN).leaderboard(null, AbortSignal.timeout(TIMEOUT_MS));
	if (result.kind !== "ok" || result.board.top.length === 0) {
		ladderStrip.replaceChildren(el("span", "heroes-ladder-label", "Top Ladder:"), el("span", "hero-muted", "Enter any hero name above to inspect their build."));
		return;
	}
	ladderStrip.replaceChildren();
	ladderStrip.append(el("span", "heroes-ladder-label", "Top Ladder:"));
	result.board.top.slice(0, 8).forEach((entry) => {
		const btn = el("button", "heroes-ladder-chip", `#${entry.rank} ${entry.name} (Lv ${entry.level})`);
		btn.type = "button";
		btn.addEventListener("click", () => {
			if (searchInput !== null) searchInput.value = entry.name;
			loadByName(entry.name);
		});
		ladderStrip.append(btn);
	});
};
var params = new URLSearchParams(window.location.search);
var initialBuildRaw = params.get(BUILD_SHARE.param);
var initialName = params.get("name");
if (initialBuildRaw !== null) {
	const decoded = decodeBuild(content, initialBuildRaw);
	if (decoded !== null) {
		buildHero = decoded.hero;
		buildName = decoded.name;
		buildLevel = decoded.level;
		buildBar = decoded.bar;
		allocated = decoded.allocated;
		planning = true;
		showStatus(`Loaded shared build${decoded.name !== null ? ` "${decoded.name}"` : ""} (${decoded.allocated.length} places).`);
	} else showStatus("That shared build link could not be decoded.", true);
} else if (initialName !== null && initialName.trim() !== "") {
	if (searchInput !== null) searchInput.value = initialName.trim();
	loadByName(initialName.trim());
}
if (header !== null) {
	renderRoster(header.auth.snapshot());
	header.auth.subscribe(renderRoster);
}
loadLadderQuickPicks();
syncCanvas();
