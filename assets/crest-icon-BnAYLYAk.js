// \0vite/modulepreload-polyfill.js
(function polyfill() {
	const relList = document.createElement("link").relList;
	if (relList && relList.supports && relList.supports("modulepreload")) return;
	for (const link of document.querySelectorAll("link[rel=\"modulepreload\"]")) processPreload(link);
	new MutationObserver((mutations) => {
		for (const mutation of mutations) {
			if (mutation.type !== "childList") continue;
			for (const node of mutation.addedNodes) if (node.tagName === "LINK" && node.rel === "modulepreload") processPreload(node);
		}
	}).observe(document, {
		childList: true,
		subtree: true
	});
	function getFetchOpts(link) {
		const fetchOpts = {};
		if (link.integrity) fetchOpts.integrity = link.integrity;
		if (link.referrerPolicy) fetchOpts.referrerPolicy = link.referrerPolicy;
		if (link.crossOrigin === "use-credentials") fetchOpts.credentials = "include";
		else if (link.crossOrigin === "anonymous") fetchOpts.credentials = "omit";
		else fetchOpts.credentials = "same-origin";
		return fetchOpts;
	}
	function processPreload(link) {
		if (link.ep) return;
		link.ep = true;
		const fetchOpts = getFetchOpts(link);
		fetch(link.href, fetchOpts);
	}
})();
// src/backend/server-url.ts
function readServerUrl(raw) {
	const text = raw?.trim() ?? "";
	if (text === "") return { kind: "none" };
	try {
		const url = new URL(text);
		if (!(url.protocol === "https:" || url.protocol === "http:") || url.username !== "" || url.password !== "") return { kind: "invalid" };
		return {
			kind: "ok",
			url: `${url.origin}${url.pathname.replace(/\/+$/, "")}`
		};
	} catch {
		return { kind: "invalid" };
	}
}
// sim/content/read.ts
var ContentError = class extends Error {
	constructor(where, problem) {
		super(`${where}: ${problem}`);
		this.name = "ContentError";
	}
};
function isFields(value) {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}
function fields(value, where) {
	if (!isFields(value)) throw new ContentError(where, "expected an object");
	return value;
}
function items(value, where) {
	if (!Array.isArray(value)) throw new ContentError(where, "expected an array");
	return value;
}
function text(source, key, where) {
	const value = source[key];
	if (typeof value !== "string") throw new ContentError(`${where}.${key}`, "expected a string");
	return value;
}
var HEX_COLOUR = /^#[0-9a-f]{6}$/i;
function colour(source, key, where) {
	const value = text(source, key, where);
	if (!HEX_COLOUR.test(value)) throw new ContentError(`${where}.${key}`, "expected a #rrggbb colour");
	return value;
}
function nullableText(source, key, where) {
	const value = source[key];
	if (value === null || value === void 0) return null;
	if (typeof value !== "string") throw new ContentError(`${where}.${key}`, "expected a string or null");
	return value;
}
function numeric(source, key, where) {
	const value = source[key];
	if (typeof value !== "number" || !Number.isFinite(value)) throw new ContentError(`${where}.${key}`, "expected a number");
	return value;
}
function flag(source, key, where) {
	const value = source[key];
	if (typeof value !== "boolean") throw new ContentError(`${where}.${key}`, "expected true or false");
	return value;
}
function choice$1(source, key, options, where) {
	const value = source[key];
	const match = options.find((option) => option === value);
	if (match === void 0) throw new ContentError(`${where}.${key}`, `expected one of ${options.join(", ")}`);
	return match;
}
function each(value, where, read) {
	return items(value, where).map((entry, index) => read(entry, `${where}[${index}]`));
}
function textList(source, key, where) {
	return each(source[key], `${where}.${key}`, (entry, entryWhere) => {
		if (typeof entry !== "string") throw new ContentError(entryWhere, "expected a string");
		return entry;
	});
}
function choiceList(source, key, options, where) {
	return each(source[key], `${where}.${key}`, (entry, entryWhere) => {
		const match = options.find((option) => option === entry);
		if (match === void 0) throw new ContentError(entryWhere, `expected one of ${options.join(", ")}`);
		return match;
	});
}
function byId(defs, where) {
	const map = /* @__PURE__ */ new Map();
	for (const def of defs) {
		if (map.has(def.id)) throw new ContentError(where, `duplicate id ${def.id}`);
		map.set(def.id, def);
	}
	return map;
}
function positive(source, key, where) {
	const value = numeric(source, key, where);
	if (value <= 0) throw new ContentError(`${where}.${key}`, "expected a number above zero");
	return value;
}
function nonNegative(source, key, where) {
	const value = numeric(source, key, where);
	if (value < 0) throw new ContentError(`${where}.${key}`, "expected a number of zero or more");
	return value;
}
function share$1(source, key, where) {
	const value = numeric(source, key, where);
	if (value < 0 || value > 1) throw new ContentError(`${where}.${key}`, "expected a number from 0 to 1");
	return value;
}
function fraction(source, key, where) {
	const value = numeric(source, key, where);
	if (value <= 0 || value > 1) throw new ContentError(`${where}.${key}`, "expected a number above 0 and at most 1");
	return value;
}
function triple(source, key, where) {
	const values = each(source[key], `${where}.${key}`, (entry, entryWhere) => {
		if (typeof entry !== "number" || !Number.isFinite(entry)) throw new ContentError(entryWhere, "expected a number");
		return entry;
	});
	const [x, y, z] = values;
	if (values.length !== 3 || x === void 0 || y === void 0 || z === void 0) throw new ContentError(`${where}.${key}`, "expected three numbers");
	return [
		x,
		y,
		z
	];
}
// sim/content/supporter.ts
var SUPPORTER_TIERS = [
	"wayfarer",
	"stormkeeper",
	"warden"
];
var SUPPORTER_PERKS = {
	portal: "stormkeeper",
	aura: "warden",
	roll: "wayfarer",
	gildedRoll: "warden"
};
function parseSupporterTier(value) {
	return SUPPORTER_TIERS.find((tier) => tier === value) ?? null;
}
function readSupporterMark(value) {
	if (!isFields(value)) return null;
	const tier = parseSupporterTier(value["tier"]);
	return tier === null ? null : {
		tier,
		beta: value["beta"] === true
	};
}
function sameMark(one, other) {
	return one?.tier === other?.tier && one?.beta === other?.beta;
}
function tierReaches(tier, needed) {
	if (needed === null) return true;
	return tier !== null && SUPPORTER_TIERS.indexOf(tier) >= SUPPORTER_TIERS.indexOf(needed);
}
function readNeededTier(source, name, where) {
	return source[name] === void 0 ? null : choice$1(source, name, SUPPORTER_TIERS, where);
}
// sim/math.ts
var DEGREES_TO_RADIANS = Math.PI / 180;
function length(a) {
	return Math.hypot(a.x, a.z);
}
function distance(a, b) {
	return Math.hypot(a.x - b.x, a.z - b.z);
}
function within$2(a, b, radius) {
	const dx = a.x - b.x;
	const dz = a.z - b.z;
	return Math.abs(dx) <= radius && Math.abs(dz) <= radius && Math.hypot(dx, dz) <= radius;
}
function fartherThan(a, b, gap) {
	return Math.abs(a.x - b.x) > gap || Math.abs(a.z - b.z) > gap;
}
function normalize(a, fallback) {
	const size = length(a);
	if (size < 1e-6) return {
		x: fallback.x,
		z: fallback.z
	};
	return {
		x: a.x / size,
		z: a.z / size
	};
}
function dot(a, b) {
	return a.x * b.x + a.z * b.z;
}
function rotate(a, radians) {
	const cos = Math.cos(radians);
	const sin = Math.sin(radians);
	return {
		x: a.x * cos + a.z * sin,
		z: a.z * cos - a.x * sin
	};
}
function facingOf(direction) {
	return Math.atan2(direction.x, direction.z);
}
function directionOf$1(facing) {
	return {
		x: Math.sin(facing),
		z: Math.cos(facing)
	};
}
function clamp$1(value, min, max) {
	return Math.min(max, Math.max(min, value));
}
function lerp(from, to, t) {
	return from + (to - from) * t;
}
// sim/work.ts
function drained(work) {
	for (;;) {
		const step = work.next();
		if (step.done === true) return step.value;
	}
}
// sim/nav/outline.ts
function cross(origin, a, b) {
	return (a.x - origin.x) * (b.z - origin.z) - (a.z - origin.z) * (b.x - origin.x);
}
function convexHull(points) {
	const sorted = points.toSorted((a, b) => a.x === b.x ? a.z - b.z : a.x - b.x);
	if (sorted.length < 3) return sorted;
	const lower = [];
	for (const point of sorted) {
		while (lower.length >= 2 && cross(lower.at(-2) ?? point, lower.at(-1) ?? point, point) <= 0) lower.pop();
		lower.push(point);
	}
	const upper = [];
	for (const point of sorted.toReversed()) {
		while (upper.length >= 2 && cross(upper.at(-2) ?? point, upper.at(-1) ?? point, point) <= 0) upper.pop();
		upper.push(point);
	}
	return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}
function outlineGap(outline, x, z) {
	let inside = true;
	let nearest = Infinity;
	for (let index = 0; index < outline.length; index += 1) {
		const from = outline[index];
		const to = outline[(index + 1) % outline.length];
		if (from === void 0 || to === void 0) continue;
		const dx = to.x - from.x;
		const dz = to.z - from.z;
		const span = dx * dx + dz * dz;
		const t = span <= 0 ? 0 : Math.min(1, Math.max(0, ((x - from.x) * dx + (z - from.z) * dz) / span));
		nearest = Math.min(nearest, Math.hypot(x - (from.x + dx * t), z - (from.z + dz * t)));
		if (dx * (z - from.z) - dz * (x - from.x) < 0) inside = false;
	}
	return inside ? -nearest : nearest;
}
// sim/nav/layout.ts
var NEIGHBOURS = [
	{
		side: "north",
		dc: 0,
		dr: -1
	},
	{
		side: "south",
		dc: 0,
		dr: 1
	},
	{
		side: "west",
		dc: -1,
		dr: 0
	},
	{
		side: "east",
		dc: 1,
		dr: 0
	}
];
var CORNER_PILLAR_RADIUS = .95;
function tileAtCell(zone, column, row) {
	return zone.tiles[row]?.charAt(column) ?? "";
}
function isFloorTile(zone, tile) {
	return tile !== "" && zone.floors[tile] !== void 0;
}
function isFloorCell(zone, column, row) {
	return isFloorTile(zone, tileAtCell(zone, column, row));
}
function zoneColumns(zone) {
	return zone.tiles[0]?.length ?? 0;
}
function zoneRows(zone) {
	return zone.tiles.length;
}
function floorCells(zone) {
	const cells = [];
	for (let row = 0; row < zoneRows(zone); row += 1) for (let column = 0; column < zoneColumns(zone); column += 1) {
		const tile = tileAtCell(zone, column, row);
		if (isFloorTile(zone, tile)) cells.push({
			x: (column + .5) * zone.cellSize,
			z: (row + .5) * zone.cellSize,
			column,
			row,
			tile
		});
	}
	return cells;
}
function wallEdges(zone) {
	const edges = [];
	const half = zone.cellSize / 2;
	for (const cell of floorCells(zone)) for (const neighbour of NEIGHBOURS) {
		if (isFloorCell(zone, cell.column + neighbour.dc, cell.row + neighbour.dr)) continue;
		edges.push({
			x: cell.x + neighbour.dc * half,
			z: cell.z + neighbour.dr * half,
			side: neighbour.side,
			tall: neighbour.side === "north" || neighbour.side === "west",
			column: cell.column,
			row: cell.row
		});
	}
	return edges;
}
function wallCorners(zone) {
	const corners = [];
	for (let row = 0; row <= zoneRows(zone); row += 1) for (let column = 0; column <= zoneColumns(zone); column += 1) {
		const northWest = isFloorCell(zone, column - 1, row - 1);
		const northEast = isFloorCell(zone, column, row - 1);
		const southWest = isFloorCell(zone, column - 1, row);
		const southEast = isFloorCell(zone, column, row);
		if ((southEast && !northEast || southWest && !northWest) && (southEast && !southWest || northEast && !northWest)) corners.push({
			x: column * zone.cellSize,
			z: row * zone.cellSize
		});
	}
	return corners;
}
function outsideCells(zone, reach) {
	const cells = [];
	const span = Math.max(0, Math.ceil(reach));
	for (let row = -span; row < zoneRows(zone) + span; row += 1) for (let column = -span; column < zoneColumns(zone) + span; column += 1) {
		if (isFloorCell(zone, column, row)) continue;
		let near = false;
		for (let dr = -span; dr <= span && !near; dr += 1) for (let dc = -span; dc <= span && !near; dc += 1) near = isFloorCell(zone, column + dc, row + dr);
		if (near) cells.push({
			column,
			row
		});
	}
	return cells;
}
function distanceToCell(x, z, column, row, cellSize) {
	const dx = Math.max(column * cellSize - x, 0, x - (column + 1) * cellSize);
	const dz = Math.max(row * cellSize - z, 0, z - (row + 1) * cellSize);
	return Math.hypot(dx, dz);
}
// sim/content/terrain-types.ts
var CLIFF_SIDES = ["foot", "rim"];
var TERRAIN_MARKS = {
	levels: "0123456789abcdefghijklmnopqrstuvwxyz",
	ramp: "/"
};
// sim/zone-cache.ts
var ZONE_CACHE = {
	most: 6,
	numberBytes: 8
};
var stores = /* @__PURE__ */ new Set();
var holding = { every: false };
var DEFAULT_OPTIONS = {
	keepsStanding: true,
	most: ZONE_CACHE.most
};
function zoneCache(name, options = {}) {
	const settings = {
		...DEFAULT_OPTIONS,
		...options
	};
	const entries = /* @__PURE__ */ new Map();
	stores.add({
		name,
		keepsStanding: settings.keepsStanding,
		entries
	});
	let newest = null;
	return {
		name,
		get(zone) {
			const known = entries.get(zone);
			if (known === void 0 || newest === zone) return known;
			entries.delete(zone);
			entries.set(zone, known);
			newest = zone;
			return known;
		},
		set(zone, value) {
			entries.delete(zone);
			entries.set(zone, value);
			newest = zone;
			for (const oldest of entries.keys()) {
				if (holding.every || entries.size <= settings.most) break;
				entries.delete(oldest);
			}
		},
		has(zone) {
			return entries.has(zone);
		},
		drop(zone) {
			entries.delete(zone);
			if (newest === zone) newest = null;
		},
		zones() {
			return [...entries.keys()];
		}
	};
}
function keepZones(standing, near) {
	for (const store of stores) for (const zone of store.entries.keys()) {
		if (near.has(zone) || store.keepsStanding && zone === standing) continue;
		store.entries.delete(zone);
	}
}
// sim/nav/terrain.ts
var TERRAIN = {
	meet: .05,
	edgeSamples: [
		.1,
		.5,
		.9
	],
	slope: .75,
	probe: .25,
	hashX: 127.1,
	hashZ: 311.7,
	hashSalt: 74.7,
	hashScale: 43758.5453
};
function levelOf(mark, rise) {
	const index = TERRAIN_MARKS.levels.indexOf(mark);
	return index < 0 || mark === "" ? null : index * rise;
}
function runEnd(levels, rise, column, row, dc, dr) {
	let c = column + dc;
	let r = row + dr;
	while ((levels[r]?.charAt(c) ?? "") === TERRAIN_MARKS.ramp) {
		c += dc;
		r += dr;
	}
	const height = levelOf(levels[r]?.charAt(c) ?? "", rise);
	return height === null ? null : {
		at: dc !== 0 ? c : r,
		height
	};
}
function ramp(levels, rise, cellSize, column, row, axis) {
	const step = axis === "x" ? [1, 0] : [0, 1];
	const before = runEnd(levels, rise, column, row, -step[0], -step[1]);
	const after = runEnd(levels, rise, column, row, step[0], step[1]);
	if (before === null || after === null || before.height === after.height) return null;
	return {
		kind: "ramp",
		axis,
		start: (before.at + 1) * cellSize,
		length: (after.at - before.at - 1) * cellSize,
		from: before.height,
		to: after.height
	};
}
function buildTerrain(terrain, tiles, cellSize) {
	const { levels, rise } = terrain;
	const rows = tiles.length;
	const columns = tiles[0]?.length ?? 0;
	if (levels.length !== rows) return {
		ok: false,
		problem: `has ${levels.length} rows of levels for ${rows} rows of tiles`
	};
	const flats = /* @__PURE__ */ new Map();
	const surfaces = [];
	for (let row = 0; row < rows; row += 1) {
		const line = levels[row] ?? "";
		if (line.length !== columns) return {
			ok: false,
			problem: `row ${row} has ${line.length} levels for ${columns} tiles`
		};
		for (let column = 0; column < columns; column += 1) {
			const mark = line.charAt(column);
			const height = levelOf(mark, rise);
			if (height !== null) {
				let surface = flats.get(mark);
				if (surface === void 0) {
					surface = {
						kind: "flat",
						height
					};
					flats.set(mark, surface);
				}
				surfaces.push(surface);
				continue;
			}
			if (mark !== TERRAIN_MARKS.ramp) return {
				ok: false,
				problem: `row ${row} column ${column} has "${mark}", which is neither a level nor a ramp`
			};
			const found = ramp(levels, rise, cellSize, column, row, "x") ?? ramp(levels, rise, cellSize, column, row, "z");
			if (found === null) return {
				ok: false,
				problem: `the ramp at row ${row} column ${column} does not run between two different levels along a row or a column`
			};
			surfaces.push(found);
		}
	}
	return {
		ok: true,
		map: {
			columns,
			rows,
			cellSize,
			surfaces
		}
	};
}
var MAPS = zoneCache("terrain maps");
function terrainMap(zone) {
	const known = MAPS.get(zone);
	if (known !== void 0) return known;
	const built = zone.terrain === null ? null : buildTerrain(zone.terrain, zone.tiles, zone.cellSize);
	const map = built === null || !built.ok ? null : built.map;
	MAPS.set(zone, map);
	return map;
}
function clamp(value, low, high) {
	return Math.min(high, Math.max(low, value));
}
function surfaceHeight(map, column, row, x, z) {
	const c = clamp(column, 0, map.columns - 1);
	const r = clamp(row, 0, map.rows - 1);
	const surface = map.surfaces[r * map.columns + c];
	if (surface === void 0) return 0;
	if (surface.kind === "flat") return surface.height;
	const along = surface.axis === "x" ? clamp(x, c * map.cellSize, (c + 1) * map.cellSize) : clamp(z, r * map.cellSize, (r + 1) * map.cellSize);
	const share = surface.length > 0 ? clamp((along - surface.start) / surface.length, 0, 1) : 0;
	return surface.from + (surface.to - surface.from) * share;
}
function tileHeight(zone, column, row, x, z) {
	const map = terrainMap(zone);
	return zone.floorHeight + (map === null ? 0 : surfaceHeight(map, column, row, x, z));
}
function terrainHash(x, z, salt) {
	const value = Math.sin(x * TERRAIN.hashX + z * TERRAIN.hashZ + salt * TERRAIN.hashSalt) * TERRAIN.hashScale;
	return value - Math.floor(value);
}
function eased$1(t) {
	return t * t * (3 - 2 * t);
}
function terrainNoise(x, z, salt) {
	const ix = Math.floor(x);
	const iz = Math.floor(z);
	const fx = eased$1(x - ix);
	const fz = eased$1(z - iz);
	const northWest = terrainHash(ix, iz, salt);
	const southWest = terrainHash(ix, iz + 1, salt);
	const top = northWest + (terrainHash(ix + 1, iz, salt) - northWest) * fx;
	return (top + (southWest + (terrainHash(ix + 1, iz + 1, salt) - southWest) * fx - top) * fz) * 2 - 1;
}
var LATTICE_MARGIN = 1;
function noiseLattice(width, depth, scale, salt) {
	const columns = Math.ceil(width / scale) + 2 + 1;
	const rows = Math.ceil(depth / scale) + 2 + 1;
	const values = new Float64Array(columns * rows);
	for (let row = 0; row < rows; row += 1) for (let column = 0; column < columns; column += 1) values[row * columns + column] = terrainHash(column - LATTICE_MARGIN, row - LATTICE_MARGIN, salt);
	return {
		scale,
		salt,
		columns,
		rows,
		values
	};
}
function latticeNoise(lattice, x, z) {
	const sx = x / lattice.scale;
	const sz = z / lattice.scale;
	const ix = Math.floor(sx);
	const iz = Math.floor(sz);
	const column = ix + LATTICE_MARGIN;
	const row = iz + LATTICE_MARGIN;
	if (column < 0 || row < 0 || column + 1 >= lattice.columns || row + 1 >= lattice.rows) return terrainNoise(sx, sz, lattice.salt);
	const fx = eased$1(sx - ix);
	const fz = eased$1(sz - iz);
	const at = row * lattice.columns + column;
	const northWest = lattice.values[at] ?? 0;
	const southWest = lattice.values[at + lattice.columns] ?? 0;
	const top = northWest + ((lattice.values[at + 1] ?? 0) - northWest) * fx;
	return (top + (southWest + ((lattice.values[at + lattice.columns + 1] ?? 0) - southWest) * fx - top) * fz) * 2 - 1;
}
var CALM_MARK = {
	none: 0,
	calm: 1,
	quiet: 2
};
var CALM = zoneCache("calm tiles");
function calmTilesOf(zone, calm) {
	const known = CALM.get(zone);
	if (known !== void 0) return known;
	const width = zone.tiles.reduce((most, line) => Math.max(most, line.length), 0);
	const marks = new Uint8Array(width * zone.tiles.length);
	zone.tiles.forEach((line, row) => {
		for (let column = 0; column < line.length; column += 1) marks[row * width + column] = calm.includes(line.charAt(column)) ? CALM_MARK.calm : CALM_MARK.none;
	});
	const built = {
		map: terrainMap(zone),
		width,
		rows: zone.tiles.length,
		marks
	};
	for (let row = 0; row < built.rows; row += 1) for (let column = 0; column < width; column += 1) if (!calmAround(built, column, row)) marks[row * width + column] = CALM_MARK.quiet;
	CALM.set(zone, built);
	return built;
}
function calmTile(tiles, column, row) {
	if (tiles.map !== null && column >= 0 && column < tiles.map.columns && tiles.map.surfaces[row * tiles.map.columns + column]?.kind === "ramp") return true;
	return row >= 0 && row < tiles.rows && column >= 0 && column < tiles.width && tiles.marks[row * tiles.width + column] === CALM_MARK.calm;
}
function calmAround(tiles, column, row) {
	for (let dr = -1; dr <= 1; dr += 1) for (let dc = -1; dc <= 1; dc += 1) if (calmTile(tiles, column + dc, row + dr)) return true;
	return false;
}
function calmShare(zone, calm, x, z) {
	const tiles = calmTilesOf(zone, calm);
	const size = zone.cellSize;
	const column = Math.floor(x / size);
	const row = Math.floor(z / size);
	if (row >= 0 && row < tiles.rows && column >= 0 && column < tiles.width && tiles.marks[row * tiles.width + column] === CALM_MARK.quiet) return eased$1(1);
	if (calmTile(tiles, column, row)) return 0;
	let nearest = size;
	for (let dr = -1; dr <= 1; dr += 1) for (let dc = -1; dc <= 1; dc += 1) {
		if (!calmTile(tiles, column + dc, row + dr)) continue;
		const left = (column + dc) * size;
		const top = (row + dr) * size;
		nearest = Math.min(nearest, Math.hypot(Math.max(left - x, 0, x - left - size), Math.max(top - z, 0, z - top - size)));
	}
	return eased$1(clamp(nearest / size, 0, 1));
}
var WARP = zoneCache("terrain warp");
function warpOf(zone, rough) {
	const known = WARP.get(zone);
	if (known !== void 0) return known;
	const width = zone.tiles.reduce((most, line) => Math.max(most, line.length), 0) * zone.cellSize;
	const depth = zone.tiles.length * zone.cellSize;
	const built = {
		across: noiseLattice(width, depth, rough.scale, 1),
		down: noiseLattice(width, depth, rough.scale, 2)
	};
	WARP.set(zone, built);
	return built;
}
function terrainCell(zone, x, z) {
	const size = zone.cellSize;
	const rough = zone.terrain?.rough ?? null;
	if (rough === null || rough.reach <= 0) return {
		column: Math.floor(x / size),
		row: Math.floor(z / size)
	};
	const reach = rough.reach * calmShare(zone, rough.calm, x, z);
	if (reach <= 0) return {
		column: Math.floor(x / size),
		row: Math.floor(z / size)
	};
	const warp = warpOf(zone, rough);
	const warpedX = x + reach * latticeNoise(warp.across, x, z);
	const warpedZ = z + reach * latticeNoise(warp.down, x, z);
	return {
		column: Math.floor(warpedX / size),
		row: Math.floor(warpedZ / size)
	};
}
var EVEN_BITS = { perByte: 8 };
var EVEN = zoneCache("even heights");
function evenAround(map, column, row) {
	let only = null;
	for (let r = Math.max(0, row - 1); r <= Math.min(map.rows - 1, row + 1); r += 1) for (let c = Math.max(0, column - 1); c <= Math.min(map.columns - 1, column + 1); c += 1) {
		const surface = map.surfaces[r * map.columns + c];
		if (surface?.kind !== "flat" || only !== null && surface.height !== only) return false;
		only = surface.height;
	}
	return only !== null;
}
function evenBits(zone, map) {
	const known = EVEN.get(zone);
	if (known !== void 0) return known;
	const tiles = map.columns * map.rows;
	const built = new Uint8Array(Math.ceil(tiles / EVEN_BITS.perByte));
	for (let index = 0; index < tiles; index += 1) if (evenAround(map, index % map.columns, Math.floor(index / map.columns))) built[Math.floor(index / EVEN_BITS.perByte)] = (built[Math.floor(index / EVEN_BITS.perByte)] ?? 0) | 1 << index % EVEN_BITS.perByte;
	EVEN.set(zone, built);
	return built;
}
function evenHeight(zone, map, x, z) {
	if (spreadOf(zone, 0) > zone.cellSize) return null;
	const column = Math.floor(x / zone.cellSize);
	const row = Math.floor(z / zone.cellSize);
	if (column < 0 || row < 0 || column >= map.columns || row >= map.rows) return null;
	const index = row * map.columns + column;
	if (((evenBits(zone, map)[Math.floor(index / EVEN_BITS.perByte)] ?? 0) >> index % EVEN_BITS.perByte & 1) === 0) return null;
	const surface = map.surfaces[index];
	return surface?.kind === "flat" ? surface.height : null;
}
function heightAt(zone, x, z) {
	const map = terrainMap(zone);
	if (map === null) return zone.floorHeight;
	const even = evenHeight(zone, map, x, z);
	if (even !== null) return zone.floorHeight + even;
	const cell = terrainCell(zone, x, z);
	return tileHeight(zone, cell.column, cell.row, x, z);
}
function heightJump(zone, from, to) {
	if (zone.terrain === null) return 0;
	const steps = Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / TERRAIN.probe);
	let last = heightAt(zone, from.x, from.z);
	let jump = 0;
	for (let step = 1; step <= steps; step += 1) {
		const share = step / steps;
		const next = heightAt(zone, from.x + (to.x - from.x) * share, from.z + (to.z - from.z) * share);
		jump = Math.max(jump, Math.abs(next - last));
		last = next;
	}
	return jump;
}
function floorAt(zone, x, z) {
	const even = evenTile(zone, Math.floor(x / zone.cellSize), Math.floor(z / zone.cellSize), 0);
	if (even !== null) return even;
	const cell = terrainCell(zone, x, z);
	return isFloorCell(zone, cell.column, cell.row);
}
var GROUND_KIND = {
	none: 0,
	slope: -1,
	mixed: -1,
	bare: 0,
	level: 1,
	firstLevel: 1,
	slack: 1e-6
};
var KINDS = zoneCache("ground kinds");
function groundKindsOf(zone) {
	const known = KINDS.get(zone);
	if (known !== void 0) return known;
	const map = terrainMap(zone);
	const columns = zone.tiles.reduce((most, line) => Math.max(most, line.length), 0);
	const rows = zone.tiles.length;
	const kinds = new Int16Array(columns * rows);
	const levels = /* @__PURE__ */ new Map();
	for (let row = 0; row < rows; row += 1) for (let column = 0; column < columns; column += 1) {
		if (!isFloorCell(zone, column, row)) continue;
		const surface = map?.surfaces[row * map.columns + column];
		if (surface?.kind === "ramp") {
			kinds[row * columns + column] = GROUND_KIND.slope;
			continue;
		}
		const height = surface?.height ?? 0;
		const level = levels.get(height) ?? GROUND_KIND.firstLevel + levels.size;
		levels.set(height, level);
		kinds[row * columns + column] = level;
	}
	const around = new Int8Array(columns * rows);
	for (let row = 0; row < rows; row += 1) for (let column = 0; column < columns; column += 1) around[row * columns + column] = evenTiles({
		columns,
		rows,
		kinds
	}, column - 1, column + 1, row - 1, row + 1);
	const built = {
		columns,
		rows,
		kinds,
		around
	};
	KINDS.set(zone, built);
	return built;
}
function evenTiles(ground, firstColumn, lastColumn, firstRow, lastRow) {
	let only = null;
	for (let row = firstRow; row <= lastRow; row += 1) for (let column = firstColumn; column <= lastColumn; column += 1) {
		const kind = row >= 0 && row < ground.rows && column >= 0 && column < ground.columns ? ground.kinds[row * ground.columns + column] ?? GROUND_KIND.none : GROUND_KIND.none;
		if (kind === GROUND_KIND.slope || only !== null && kind !== only) return GROUND_KIND.mixed;
		only = kind;
	}
	return only === GROUND_KIND.none ? GROUND_KIND.bare : GROUND_KIND.level;
}
function spreadOf(zone, margin) {
	return margin + (zone.terrain?.rough?.reach ?? 0) + GROUND_KIND.slack;
}
function evenAnswer(even) {
	return even === GROUND_KIND.mixed ? null : even === GROUND_KIND.level;
}
function evenTile(zone, column, row, margin) {
	const ground = groundKindsOf(zone);
	if (spreadOf(zone, margin) > zone.cellSize || row < 0 || row >= ground.rows || column < 0 || column >= ground.columns) return null;
	return evenAnswer(ground.around[row * ground.columns + column] ?? GROUND_KIND.mixed);
}
function evenGround(zone, x, z, margin) {
	const size = zone.cellSize;
	const spread = spreadOf(zone, margin);
	return evenTile(zone, Math.floor(x / size), Math.floor(z / size), margin) ?? evenAnswer(evenTiles(groundKindsOf(zone), Math.floor((x - spread) / size), Math.floor((x + spread) / size), Math.floor((z - spread) / size), Math.floor((z + spread) / size)));
}
function standsAt(zone, x, z, margin) {
	const even = evenGround(zone, x, z, Math.max(0, margin));
	if (even !== null) return even;
	const centre = terrainCell(zone, x, z);
	if (!isFloorCell(zone, centre.column, centre.row)) return false;
	if (margin <= 0) return true;
	const here = tileHeight(zone, centre.column, centre.row, x, z);
	for (let step = 0; step < 8; step += 1) {
		const angle = step / 8 * Math.PI * 2;
		const px = x + Math.cos(angle) * margin;
		const pz = z + Math.sin(angle) * margin;
		const cell = terrainCell(zone, px, pz);
		if (!isFloorCell(zone, cell.column, cell.row) || Math.abs(tileHeight(zone, cell.column, cell.row, px, pz) - here) > Math.max(TERRAIN.meet, TERRAIN.slope * margin)) return false;
	}
	return true;
}
function rampAt(zone, column, row) {
	const map = terrainMap(zone);
	return map !== null && map.surfaces[row * map.columns + column]?.kind === "ramp";
}
function meetAt(map, column, row, other, x, z) {
	return Math.abs(surfaceHeight(map, column, row, x, z) - surfaceHeight(map, other[0], other[1], x, z)) <= TERRAIN.meet;
}
function surfacesMeet(zone, column, row, dc, dr) {
	if (!isFloorCell(zone, column + dc, row + dr)) return false;
	const map = terrainMap(zone);
	if (map === null || dc === 0 && dr === 0) return true;
	const size = zone.cellSize;
	const other = [column + dc, row + dr];
	if (dc !== 0 && dr !== 0) return meetAt(map, column, row, other, (column + (dc > 0 ? 1 : 0)) * size, (row + (dr > 0 ? 1 : 0)) * size);
	return TERRAIN.edgeSamples.every((share) => {
		const x = dc !== 0 ? (column + (dc > 0 ? 1 : 0)) * size : (column + share) * size;
		const z = dr !== 0 ? (row + (dr > 0 ? 1 : 0)) * size : (row + share) * size;
		return meetAt(map, column, row, other, x, z);
	});
}
// sim/nav/barrier.ts
var BARRIER = {
	tolerance: .25,
	slide: .25,
	reachCells: 2,
	joint: 1e-6,
	sample: .5,
	sizes: [
		1,
		.72,
		.5,
		.35,
		.25
	],
	fill: .2,
	propClear: .3,
	corridor: 40,
	drop: .5
};
var BARRIER_WORK = {
	placements: 0,
	gaps: 0
};
function gapAt(outline, x, z) {
	BARRIER_WORK.gaps += 1;
	return outlineGap(outline, x, z);
}
function boundsOf(outline) {
	let lowX = Infinity;
	let lowZ = Infinity;
	let highX = -Infinity;
	let highZ = -Infinity;
	for (const point of outline) {
		lowX = Math.min(lowX, point.x);
		lowZ = Math.min(lowZ, point.z);
		highX = Math.max(highX, point.x);
		highZ = Math.max(highZ, point.z);
	}
	return {
		low: {
			x: lowX,
			z: lowZ
		},
		high: {
			x: highX,
			z: highZ
		}
	};
}
function boundsGap(bounds, point) {
	return Math.hypot(Math.max(bounds.low.x - point.x, 0, point.x - bounds.high.x), Math.max(bounds.low.z - point.z, 0, point.z - bounds.high.z));
}
function fract(value) {
	return value - Math.floor(value);
}
function noise(a, b, salt) {
	const x = fract(a * .1031 + salt * .3713);
	const y = fract(b * .103 + salt * .1597);
	const mixed = x * (y + 33.33) + y * (x + 33.33);
	return fract((x + mixed) * (y + mixed));
}
function outwardOf(side) {
	let direction;
	switch (side) {
		case "north":
			direction = {
				x: 0,
				z: -1
			};
			break;
		case "south":
			direction = {
				x: 0,
				z: 1
			};
			break;
		case "west":
			direction = {
				x: -1,
				z: 0
			};
			break;
		case "east": direction = {
			x: 1,
			z: 0
		};
	}
	return direction;
}
function alongX(side) {
	return side === "north" || side === "south";
}
function runPoint(run, along) {
	return alongX(run.side) ? {
		x: along,
		z: run.line
	} : {
		x: run.line,
		z: along
	};
}
function overDrop(zone, edge) {
	const out = outwardOf(edge.side);
	return tileHeight(zone, edge.column + out.x, edge.row + out.z, edge.x, edge.z) < tileHeight(zone, edge.column, edge.row, edge.x, edge.z) - BARRIER.drop;
}
function barrierRuns(zone) {
	const half = zone.cellSize / 2;
	const pieces = wallEdges(zone).map((edge) => {
		const across = alongX(edge.side);
		const middle = across ? edge.x : edge.z;
		return {
			side: edge.side,
			line: across ? edge.z : edge.x,
			from: middle - half,
			to: middle + half,
			drop: overDrop(zone, edge)
		};
	});
	pieces.sort((a, b) => a.side === b.side ? a.line === b.line ? a.from - b.from : a.line - b.line : a.side.localeCompare(b.side));
	const runs = [];
	for (const piece of pieces) {
		const last = runs[runs.length - 1];
		if (last !== void 0 && last.side === piece.side && last.drop === piece.drop && Math.abs(last.line - piece.line) < BARRIER.joint && Math.abs(last.to - piece.from) < BARRIER.joint) runs[runs.length - 1] = {
			...last,
			to: piece.to
		};
		else runs.push(piece);
	}
	return runs;
}
function floorDepth(zone, x, z) {
	const size = zone.cellSize;
	const column = Math.floor(x / size);
	const row = Math.floor(z / size);
	if (!isFloorCell(zone, column, row)) return 0;
	let depth = BARRIER.reachCells * size;
	for (let dr = -BARRIER.reachCells; dr <= BARRIER.reachCells; dr += 1) for (let dc = -BARRIER.reachCells; dc <= BARRIER.reachCells; dc += 1) {
		if (isFloorCell(zone, column + dc, row + dr)) continue;
		const left = (column + dc) * size;
		const top = (row + dr) * size;
		const gapX = Math.max(left - x, 0, x - (left + size));
		const gapZ = Math.max(top - z, 0, z - (top + size));
		depth = Math.min(depth, Math.hypot(gapX, gapZ));
	}
	return depth;
}
function sizedProp(def, size) {
	return {
		...def,
		footprints: def.footprints.map((outline) => outline.map((point) => ({
			x: point.x * size,
			z: point.z * size
		}))),
		height: def.height * size
	};
}
function turned(outlines, rotationDegrees) {
	const angle = rotationDegrees * Math.PI / 180;
	const cos = Math.cos(angle);
	const sin = Math.sin(angle);
	return outlines.map((outline) => outline.map((point) => ({
		x: point.x * cos + point.z * sin,
		z: -point.x * sin + point.z * cos
	})));
}
function coveredUnless(outline, refuse) {
	const points = [];
	for (const point of outline) {
		if (refuse(point)) return null;
		points.push(point);
	}
	for (let index = 0; index < outline.length; index += 1) {
		const from = outline[index];
		const to = outline[(index + 1) % outline.length];
		if (from === void 0 || to === void 0) continue;
		const steps = Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / BARRIER.sample);
		for (let step = 1; step < steps; step += 1) {
			const point = {
				x: from.x + (to.x - from.x) * step / steps,
				z: from.z + (to.z - from.z) * step / steps
			};
			if (refuse(point)) return null;
			points.push(point);
		}
	}
	const bounds = boundsOf(outline);
	for (let x = bounds.low.x; x <= bounds.high.x; x += BARRIER.sample) for (let z = bounds.low.z; z <= bounds.high.z; z += BARRIER.sample) {
		if (gapAt(outline, x, z) > 0) continue;
		const point = {
			x,
			z
		};
		if (refuse(point)) return null;
		points.push(point);
	}
	return points;
}
function pieceOutlines(props, piece) {
	const def = props.get(piece.prop);
	if (def === void 0) return [];
	return turned(sizedProp(def, piece.size).footprints, piece.rotationDegrees).map((outline) => outline.map((point) => ({
		x: piece.x + point.x,
		z: piece.z + point.z
	})));
}
function segmentGap$2(point, from, to) {
	const dx = to.x - from.x;
	const dz = to.z - from.z;
	const span = dx * dx + dz * dz;
	const t = span <= 0 ? 0 : Math.min(1, Math.max(0, ((point.x - from.x) * dx + (point.z - from.z) * dz) / span));
	return Math.hypot(point.x - (from.x + dx * t), point.z - (from.z + dz * t));
}
function runGap(run, point) {
	return segmentGap$2(point, runPoint(run, run.from), runPoint(run, run.to));
}
function exitLane(runs, exit, clear) {
	const from = {
		x: exit.x,
		z: exit.z
	};
	const nearest = runs.toSorted((a, b) => runGap(a, from) - runGap(b, from))[0];
	const out = nearest === void 0 ? {
		x: 0,
		z: 0
	} : outwardOf(nearest.side);
	return {
		from,
		to: {
			x: exit.x + out.x * BARRIER.corridor,
			z: exit.z + out.z * BARRIER.corridor
		},
		clear: exit.radius + clear
	};
}
function keepout(zone, props, barrier, runs) {
	const outlines = [];
	const discs = [];
	for (const placed of zone.props) {
		if (placed.when.length > 0) continue;
		const def = props.get(placed.prop);
		if (def === void 0) continue;
		const shapes = turned(def.footprints, placed.rotationDegrees).filter((outline) => outline.length >= 3);
		if (![{
			x: 0,
			z: 0
		}, ...shapes.flat()].some((point) => isFloorCell(zone, Math.floor((placed.x + point.x) / zone.cellSize), Math.floor((placed.z + point.z) / zone.cellSize)))) continue;
		for (const outline of shapes) outlines.push(outline.map((point) => ({
			x: placed.x + point.x,
			z: placed.z + point.z
		})));
		if (shapes.length === 0 && def.blockRadius > 0) discs.push({
			from: {
				x: placed.x,
				z: placed.z
			},
			to: {
				x: placed.x,
				z: placed.z
			},
			clear: def.blockRadius + def.blockLength / 2 + BARRIER.propClear
		});
	}
	return {
		lanes: zone.exits.map((exit) => exitLane(runs, exit, barrier.exitClear)),
		outlines,
		discs
	};
}
function blocked(keep, points) {
	const xs = points.map((point) => point.x);
	const zs = points.map((point) => point.z);
	const low = {
		x: Math.min(...xs),
		z: Math.min(...zs)
	};
	const high = {
		x: Math.max(...xs),
		z: Math.max(...zs)
	};
	const lanes = [...keep.lanes, ...keep.discs];
	if (points.some((point) => lanes.some((lane) => segmentGap$2(point, lane.from, lane.to) < lane.clear))) return true;
	return keep.outlines.filter((outline) => outline.some((point) => point.x > low.x - BARRIER.propClear && point.x < high.x + BARRIER.propClear && point.z > low.z - BARRIER.propClear && point.z < high.z + BARRIER.propClear)).some((outline) => points.some((point) => gapAt(outline, point.x, point.z) < BARRIER.propClear));
}
function fitted(zone, keep, face, def, run, along, rotationDegrees) {
	const outlines = turned(def.footprints, rotationDegrees);
	const shape = outlines.flat();
	if (shape.length === 0) return null;
	const out = outwardOf(run.side);
	const inner = Math.min(...shape.map((point) => point.x * out.x + point.z * out.z));
	const base = runPoint(run, along);
	const centre = {
		x: base.x + out.x * (face.out - inner),
		z: base.z + out.z * (face.out - inner)
	};
	const placed = outlines.map((outline) => outline.map((point) => ({
		x: centre.x + point.x,
		z: centre.z + point.z
	})));
	const allowance = Math.max(0, -face.out) + BARRIER.tolerance;
	const onFloor = (point) => floorDepth(zone, point.x, point.z) > allowance;
	const corners = placed.flat();
	if (corners.some(onFloor)) return null;
	if (blocked(keep, [...corners, centre])) return null;
	const world = [];
	for (const outline of placed) {
		const covered = coveredUnless(outline, onFloor);
		if (covered === null) return null;
		world.push(...covered);
	}
	if (blocked(keep, [...world, centre])) return null;
	return centre;
}
var sizedCache = /* @__PURE__ */ new WeakMap();
function sizedOnce(def, size) {
	const sizes = sizedCache.get(def) ?? /* @__PURE__ */ new Map();
	sizedCache.set(def, sizes);
	const known = sizes.get(size);
	if (known !== void 0) return known;
	const made = sizedProp(def, size);
	sizes.set(size, made);
	return made;
}
function firstFit(zone, props, keep, face, run, along, rotationDegrees, first) {
	for (const size of BARRIER.sizes) for (let attempt = 0; attempt < face.props.length; attempt += 1) {
		const prop = face.props[(first + attempt) % face.props.length];
		const def = prop === void 0 ? void 0 : props.get(prop);
		if (prop === void 0 || def === void 0) continue;
		const centre = fitted(zone, keep, face, sizedOnce(def, size), run, along, rotationDegrees);
		if (centre !== null) return {
			prop,
			x: centre.x,
			z: centre.z,
			rotationDegrees,
			size,
			side: run.side,
			row: 0,
			collide: false,
			shadow: false
		};
	}
	return null;
}
function* rowPiecesWork(zone, props, barrier, keep, row, rowIndex, run, runIndex) {
	const face = barrier.nearSides.includes(run.side) ? row.near : row.far;
	if (face.props.length === 0) return [];
	const placed = [];
	const start = run.from - face.step / 2;
	const count = Math.ceil((run.to - run.from + face.step) / face.step);
	for (let index = 0; index <= count; index += 1) {
		const piece = firstFit(zone, props, keep, face, run, start + index * face.step + (noise(runIndex, index, rowIndex + 3) - .5) * face.step * BARRIER.slide, (noise(index, runIndex + 7, rowIndex + 5) - .5) * face.turn, Math.floor(noise(runIndex + 11, index, rowIndex + 9) * face.props.length));
		if (piece !== null) placed.push({
			...piece,
			row: rowIndex,
			collide: row.collide,
			shadow: row.shadow
		});
		yield;
	}
	if (!row.collide) return placed;
	const out = outwardOf(run.side);
	const shapes = placed.flatMap((piece) => pieceOutlines(props, piece));
	const boxes = shapes.map(boundsOf);
	for (let along = run.from; along <= run.to; along += BARRIER.sample) {
		yield;
		const base = runPoint(run, along);
		const probe = {
			x: base.x + out.x * face.out,
			z: base.z + out.z * face.out
		};
		if (Math.min(Infinity, ...shapes.filter((_outline, index) => {
			const box = boxes[index];
			return box === void 0 || boundsGap(box, probe) <= BARRIER.fill;
		}).map((outline) => gapAt(outline, probe.x, probe.z))) <= BARRIER.fill) continue;
		const salt = Math.round(along / BARRIER.sample);
		const rotationDegrees = (noise(salt, runIndex + 13, rowIndex + 5) - .5) * face.turn;
		const piece = firstFit(zone, props, keep, face, run, along, rotationDegrees, Math.floor(noise(runIndex + 17, salt, rowIndex) * face.props.length));
		if (piece === null) continue;
		const filled = {
			...piece,
			row: rowIndex,
			collide: row.collide,
			shadow: row.shadow
		};
		placed.push(filled);
		const added = pieceOutlines(props, filled);
		shapes.push(...added);
		boxes.push(...added.map(boundsOf));
	}
	return placed;
}
var placedCache = zoneCache("barriers");
function* barrierPiecesWork(zone, props) {
	const byProps = placedCache.get(zone) ?? /* @__PURE__ */ new WeakMap();
	if (!placedCache.has(zone)) placedCache.set(zone, byProps);
	const known = byProps.get(props);
	if (known !== void 0) return known;
	const made = yield* placeBarrierWork(zone, props);
	const settled = byProps.get(props);
	if (settled !== void 0) return settled;
	byProps.set(props, made);
	return made;
}
function barrierPieces(zone, props) {
	return drained(barrierPiecesWork(zone, props));
}
function* placeBarrierWork(zone, props) {
	const barrier = zone.outside?.barrier ?? null;
	if (barrier === null) return [];
	BARRIER_WORK.placements += 1;
	const runs = barrierRuns(zone);
	yield;
	const keep = keepout(zone, props, barrier, runs);
	yield;
	const placed = [];
	for (const [rows, drop] of [[barrier.rows, false], [barrier.drop, true]]) for (const [rowIndex, row] of rows.entries()) for (const [runIndex, run] of runs.entries()) {
		if (run.drop !== drop) continue;
		placed.push(...yield* rowPiecesWork(zone, props, barrier, keep, row, rowIndex, run, runIndex));
	}
	return placed;
}
// sim/nav/cliff-rocks.ts
var CLIFF_ROCKS = {
	reach: 1.6,
	patch: .09,
	jitter: .8,
	turn: .6,
	looks: 8,
	saltStep: 17,
	propClear: 3
};
var LOOKS = Array.from({ length: CLIFF_ROCKS.looks }, (_, index) => ({
	x: Math.cos(index / CLIFF_ROCKS.looks * Math.PI * 2),
	z: Math.sin(index / CLIFF_ROCKS.looks * Math.PI * 2)
}));
function cellRamp(zone, x, z) {
	return rampAt(zone, Math.floor(x / zone.cellSize), Math.floor(z / zone.cellSize));
}
function nearRamp(zone, x, z) {
	return cellRamp(zone, x, z) || LOOKS.some((look) => cellRamp(zone, x + look.x * CLIFF_ROCKS.reach, z + look.z * CLIFF_ROCKS.reach));
}
function nearExit(zone, x, z) {
	return zone.exits.some((exit) => Math.hypot(exit.x - x, exit.z - z) < exit.radius + CLIFF_ROCKS.reach);
}
function nearProp(zone, x, z) {
	return zone.props.some((placed) => Math.hypot(placed.x - x, placed.z - z) < CLIFF_ROCKS.propClear);
}
function cliffLook(zone, rule, x, z) {
	const here = heightAt(zone, x, z);
	let best = null;
	let bestRise = rule.drop;
	for (const look of LOOKS) {
		const there = heightAt(zone, x + look.x * CLIFF_ROCKS.reach, z + look.z * CLIFF_ROCKS.reach);
		const rise = rule.side === "foot" ? there - here : here - there;
		if (rise >= bestRise) {
			best = look;
			bestRise = rise;
		}
	}
	return best;
}
function cliffSpots(zone, rule, salt) {
	return drained(cliffSpotsWork(zone, rule, salt));
}
function* cliffSpotsWork(zone, rule, salt) {
	if (zone.terrain === null) return [];
	const width = zoneColumns(zone) * zone.cellSize;
	const depth = zoneRows(zone) * zone.cellSize;
	const spots = [];
	for (let row = 0; row * rule.step < depth; row += 1) {
		yield;
		for (let column = 0; column * rule.step < width; column += 1) {
			const x = (column + .5 + (terrainHash(column, row, salt) - .5) * CLIFF_ROCKS.jitter) * rule.step;
			const z = (row + .5 + (terrainHash(row, column, salt + 1) - .5) * CLIFF_ROCKS.jitter) * rule.step;
			if ((terrainNoise(x * CLIFF_ROCKS.patch, z * CLIFF_ROCKS.patch, salt) + 1) / 2 > rule.cover) continue;
			if (!floorAt(zone, x, z) || nearExit(zone, x, z) || nearRamp(zone, x, z)) continue;
			const look = cliffLook(zone, rule, x, z);
			if (look === null) continue;
			const atX = x + look.x * rule.tuck;
			const atZ = z + look.z * rule.tuck;
			if (nearProp(zone, atX, atZ)) continue;
			const turn = (terrainHash(column, row + 11, salt + 3) - .5) * CLIFF_ROCKS.turn * 360;
			spots.push({
				x: atX,
				z: atZ,
				rotationDegrees: Math.atan2(look.x, look.z) * 180 / Math.PI + turn,
				pick: terrainHash(column + 7, row + 3, salt + 2),
				grow: terrainHash(row + 5, column + 13, salt + 4)
			});
		}
	}
	return spots;
}
function* rocksOfWork(zone, props, rule, salt) {
	return (yield* cliffSpotsWork(zone, rule, salt)).flatMap((spot) => {
		const prop = rule.props[Math.min(rule.props.length - 1, Math.floor(spot.pick * rule.props.length))];
		if (prop === void 0 || !props.has(prop)) return [];
		return [{
			prop,
			x: spot.x,
			z: spot.z,
			rotationDegrees: spot.rotationDegrees,
			size: rule.size.least + (rule.size.most - rule.size.least) * spot.grow
		}];
	});
}
var placedRocks = zoneCache("cliff rocks");
function cliffRocks(zone, props) {
	return drained(cliffRocksWork(zone, props));
}
function* cliffRocksWork(zone, props) {
	const known = placedRocks.get(zone);
	if (known !== void 0) return known;
	const rocks = [];
	for (const [index, rule] of (zone.terrain?.cliffs ?? []).entries()) rocks.push(...yield* rocksOfWork(zone, props, rule, (index + 1) * CLIFF_ROCKS.saltStep));
	const placed = placedRocks.get(zone);
	if (placed !== void 0) return placed;
	placedRocks.set(zone, rocks);
	return rocks;
}
// sim/nav/tile-facts.ts
function tileFacts(zone, surfaces) {
	const columns = zone.tiles.reduce((most, line) => Math.max(most, line.length), 0);
	const rows = zone.tiles.length;
	const stride = columns + 2;
	const floor = new Uint8Array(stride * (rows + 2));
	const blocks = new Uint8Array(floor.length);
	const pace = new Float32Array(floor.length).fill(1);
	let anyBlocks = false;
	for (let row = 0; row < rows; row += 1) for (let column = 0; column < columns; column += 1) {
		const tile = tileAtCell(zone, column, row);
		if (!isFloorTile(zone, tile)) continue;
		const at = (row + 1) * stride + column + 1;
		const surface = surfaces.get(zone.floors[tile] ?? "");
		floor[at] = 1;
		pace[at] = surface?.pace ?? 1;
		if (surface?.blocks !== true) continue;
		blocks[at] = 1;
		anyBlocks = true;
	}
	return {
		columns,
		rows,
		stride,
		floor,
		blocks,
		pace,
		anyBlocks
	};
}
function tileSteps(count, step, shift, tileSize, tiles) {
	const steps = new Int32Array(count);
	for (let at = 0; at < count; at += 1) {
		const tile = Math.floor(((at + .5) * step + shift) / tileSize);
		steps[at] = Math.min(tiles, Math.max(-1, tile)) + 1;
	}
	return steps;
}
// sim/nav/grid.ts
function propBlocker(def, x, z, rotationDegrees) {
	if (def.blockRadius <= 0) return null;
	const angle = rotationDegrees * Math.PI / 180;
	const half = def.blockLength / 2;
	const ax = Math.cos(angle) * half;
	const az = -Math.sin(angle) * half;
	return {
		kind: "capsule",
		from: {
			x: x - ax,
			z: z - az
		},
		to: {
			x: x + ax,
			z: z + az
		},
		radius: def.blockRadius
	};
}
function propOutlines(def, x, z, rotationDegrees) {
	return outlineBlockers(def.footprints, x, z, rotationDegrees * Math.PI / 180);
}
function outlineBlockers(footprints, x, z, angle) {
	const cos = Math.cos(angle);
	const sin = Math.sin(angle);
	return footprints.filter((outline) => outline.length >= 3).map((outline) => ({
		kind: "outline",
		outline: outline.map((point) => ({
			x: x + point.x * cos + point.z * sin,
			z: z - point.x * sin + point.z * cos
		}))
	}));
}
function propBlockers(def, x, z, rotationDegrees) {
	const outlines = propOutlines(def, x, z, rotationDegrees);
	if (outlines.length > 0) return outlines;
	const capsule = propBlocker(def, x, z, rotationDegrees);
	return capsule === null ? [] : [capsule];
}
function blockerGap(blocker, x, z) {
	if (blocker.kind === "outline") return outlineGap(blocker.outline, x, z);
	const dx = blocker.to.x - blocker.from.x;
	const dz = blocker.to.z - blocker.from.z;
	const span = dx * dx + dz * dz;
	const t = span <= 0 ? 0 : Math.min(1, Math.max(0, ((x - blocker.from.x) * dx + (z - blocker.from.z) * dz) / span));
	return Math.hypot(x - (blocker.from.x + dx * t), z - (blocker.from.z + dz * t)) - blocker.radius;
}
var NAV = {
	cellSize: .5,
	lineStep: .25,
	searchStep: .5,
	normalStep: .01,
	touch: 1e-9,
	backOut: 1e-6,
	slideLeast: .2,
	slideShares: [1, .5],
	groundRings: 4,
	sliceRows: 6,
	sliceBodies: 12
};
function* blockersWork(zone, props) {
	const list = [];
	for (const [at, placed] of zone.props.entries()) {
		if ((at + 1) % NAV.sliceBodies === 0) yield;
		if (placed.when.length > 0) continue;
		const def = props.get(placed.prop);
		if (def !== void 0) list.push(...propBlockers(def, placed.x, placed.z, placed.rotationDegrees));
	}
	yield;
	for (const [at, piece] of (yield* barrierPiecesWork(zone, props)).entries()) {
		if (at % NAV.sliceBodies === 0) yield;
		if (!piece.collide) continue;
		const def = props.get(piece.prop);
		if (def !== void 0) list.push(...propBlockers(sizedProp(def, piece.size), piece.x, piece.z, piece.rotationDegrees));
	}
	for (const [at, rock] of (yield* cliffRocksWork(zone, props)).entries()) {
		if (at % NAV.sliceBodies === 0) yield;
		const def = props.get(rock.prop);
		if (def !== void 0) list.push(...propBlockers(sizedProp(def, rock.size), rock.x, rock.z, rock.rotationDegrees));
	}
	if (zone.walls !== null) for (const corner of wallCorners(zone)) list.push({
		kind: "capsule",
		from: {
			x: corner.x,
			z: corner.z
		},
		to: {
			x: corner.x,
			z: corner.z
		},
		radius: CORNER_PILLAR_RADIUS
	});
	return list;
}
function insideFloor(zone, x, z, margin) {
	if (zone.terrain?.rough !== null && zone.terrain?.rough !== void 0) return standsAt(zone, x, z, margin);
	const size = zone.cellSize;
	const column = Math.floor(x / size);
	const row = Math.floor(z / size);
	if (!isFloorCell(zone, column, row)) return false;
	const localX = x - column * size;
	const localZ = z - row * size;
	const nearWest = localX < margin;
	const nearEast = size - localX < margin;
	const nearNorth = localZ < margin;
	const nearSouth = size - localZ < margin;
	if (nearWest && !surfacesMeet(zone, column, row, -1, 0)) return false;
	if (nearEast && !surfacesMeet(zone, column, row, 1, 0)) return false;
	if (nearNorth && !surfacesMeet(zone, column, row, 0, -1)) return false;
	if (nearSouth && !surfacesMeet(zone, column, row, 0, 1)) return false;
	if (nearWest && nearNorth && !surfacesMeet(zone, column, row, -1, -1)) return false;
	if (nearEast && nearNorth && !surfacesMeet(zone, column, row, 1, -1)) return false;
	if (nearWest && nearSouth && !surfacesMeet(zone, column, row, -1, 1)) return false;
	if (nearEast && nearSouth && !surfacesMeet(zone, column, row, 1, 1)) return false;
	return true;
}
function blockerBounds(blocker, pad, columns, rows) {
	const points = blocker.kind === "outline" ? blocker.outline : [blocker.from, blocker.to];
	const reach = pad + (blocker.kind === "outline" ? 0 : blocker.radius);
	const xs = points.map((point) => point.x);
	const zs = points.map((point) => point.z);
	const clampColumn = (value) => Math.min(columns - 1, Math.max(0, Math.floor(value / NAV.cellSize)));
	const clampRow = (value) => Math.min(rows - 1, Math.max(0, Math.floor(value / NAV.cellSize)));
	return {
		fromColumn: clampColumn(Math.min(...xs) - reach),
		toColumn: clampColumn(Math.max(...xs) + reach),
		fromRow: clampRow(Math.min(...zs) - reach),
		toRow: clampRow(Math.max(...zs) + reach)
	};
}
function flatAxis(count, size, tiles, margin) {
	const side = new Int8Array(count * 2);
	for (let at = 0; at < count; at += 1) {
		const place = (at + .5) * NAV.cellSize;
		const local = place - Math.floor(place / size) * size;
		if (local < margin) side[at * 2] = -1;
		if (size - local < margin) side[at * 2 + 1] = 1;
	}
	return {
		tile: tileSteps(count, NAV.cellSize, 0, size, tiles),
		side
	};
}
function insideFlat(facts, at, west, east, north, south) {
	const { floor, stride } = facts;
	if (floor[at] !== 1) return false;
	if (west === 0 && east === 0 && north === 0 && south === 0) return true;
	const up = at + north * stride;
	const down = at + south * stride;
	if (floor[at + west] !== 1 || floor[at + east] !== 1 || floor[up] !== 1 || floor[down] !== 1) return false;
	return floor[up + west] === 1 && floor[up + east] === 1 && floor[down + west] === 1 && floor[down + east] === 1;
}
function* flatFloorWork(zone, facts, columns, rows, margin, cells) {
	const across = flatAxis(columns, zone.cellSize, facts.columns, margin);
	const down = flatAxis(rows, zone.cellSize, facts.rows, margin);
	for (let row = 0; row < rows; row += 1) {
		const line = (down.tile[row] ?? 0) * facts.stride;
		const north = down.side[row * 2] ?? 0;
		const south = down.side[row * 2 + 1] ?? 0;
		for (let column = 0; column < columns; column += 1) if (insideFlat(facts, line + (across.tile[column] ?? 0), across.side[column * 2] ?? 0, across.side[column * 2 + 1] ?? 0, north, south)) cells[row * columns + column] = 1;
		yield;
	}
}
function* floorWork(zone, facts, columns, rows, margin, cells) {
	if (zone.terrain === null) {
		yield* flatFloorWork(zone, facts, columns, rows, margin, cells);
		return;
	}
	const rough = zone.terrain.rough !== null;
	for (let row = 0; row < rows; row += 1) {
		const z = (row + .5) * NAV.cellSize;
		let tile = -1;
		let even = null;
		for (let column = 0; column < columns; column += 1) {
			const x = (column + .5) * NAV.cellSize;
			const under = Math.floor(x / zone.cellSize);
			if (rough && under !== tile) {
				tile = under;
				even = evenTile(zone, under, Math.floor(z / zone.cellSize), margin);
			}
			cells[row * columns + column] = even ?? insideFloor(zone, x, z, margin) ? 1 : 0;
		}
		yield;
	}
}
function* invertedWork(cells, columns, rows) {
	const inverted = new Uint8Array(cells.length);
	for (let row = 0; row < rows; row += 1) {
		for (let at = row * columns; at < (row + 1) * columns; at += 1) inverted[at] = 1 - (cells[at] ?? 0);
		if ((row + 1) % NAV.sliceRows === 0) yield;
	}
	return inverted;
}
function* carveWork(cells, obstacles, columns, rows, agentRadius) {
	for (const [at, blocker] of obstacles.entries()) {
		if ((at + 1) % NAV.sliceBodies === 0) yield;
		const bounds = blockerBounds(blocker, agentRadius, columns, rows);
		for (let row = bounds.fromRow; row <= bounds.toRow; row += 1) for (let column = bounds.fromColumn; column <= bounds.toColumn; column += 1) if (cells[row * columns + column] === 1 && blockerGap(blocker, (column + .5) * NAV.cellSize, (row + .5) * NAV.cellSize) < agentRadius) cells[row * columns + column] = 0;
	}
	return cells;
}
function* sealBlockedWork(zone, facts, cells, columns, rows, agentRadius) {
	if (!facts.anyBlocks) return cells;
	const { blocks, stride } = facts;
	const steps = (count, shift, tiles) => tileSteps(count, NAV.cellSize, shift, zone.cellSize, tiles);
	const middle = steps(columns, 0, facts.columns);
	const west = steps(columns, -agentRadius, facts.columns);
	const east = steps(columns, agentRadius, facts.columns);
	const centre = steps(rows, 0, facts.rows);
	const north = steps(rows, -agentRadius, facts.rows);
	const south = steps(rows, agentRadius, facts.rows);
	for (let row = 0; row < rows; row += 1) {
		if ((row + 1) % NAV.sliceRows === 0) yield;
		const line = (centre[row] ?? 0) * stride;
		const above = (north[row] ?? 0) * stride;
		const below = (south[row] ?? 0) * stride;
		for (let column = 0; column < columns; column += 1) {
			const at = middle[column] ?? 0;
			if (blocks[line + at] === 1 || blocks[line + (west[column] ?? 0)] === 1 || blocks[line + (east[column] ?? 0)] === 1 || blocks[above + at] === 1 || blocks[below + at] === 1) cells[row * columns + column] = 0;
		}
	}
	return cells;
}
function* paceOfWork(zone, facts, columns, rows) {
	const pace = new Float32Array(columns * rows);
	const across = tileSteps(columns, NAV.cellSize, 0, zone.cellSize, facts.columns);
	const down = tileSteps(rows, NAV.cellSize, 0, zone.cellSize, facts.rows);
	for (let row = 0; row < rows; row += 1) {
		if ((row + 1) % (NAV.sliceRows * 4) === 0) yield;
		const line = (down[row] ?? 0) * facts.stride;
		for (let column = 0; column < columns; column += 1) pace[row * columns + column] = facts.pace[line + (across[column] ?? 0)] ?? 1;
	}
	return pace;
}
function* driftCellsWork(zone, drift, walkable, ground, columns, rows) {
	const cells = [];
	const fromX = drift.column * zone.cellSize;
	const fromZ = drift.row * zone.cellSize;
	const toX = (drift.column + drift.columns) * zone.cellSize;
	const toZ = (drift.row + drift.rows) * zone.cellSize;
	const firstRow = Math.max(0, Math.floor(fromZ / NAV.cellSize) - 1);
	const lastRow = Math.min(rows - 1, Math.ceil(toZ / NAV.cellSize) + 1);
	const firstColumn = Math.max(0, Math.floor(fromX / NAV.cellSize) - 1);
	const lastColumn = Math.min(columns - 1, Math.ceil(toX / NAV.cellSize) + 1);
	for (let row = firstRow; row <= lastRow; row += 1) {
		if ((row - firstRow + 1) % NAV.sliceRows === 0) yield;
		const z = (row + .5) * NAV.cellSize;
		if (z < fromZ || z >= toZ) continue;
		for (let column = firstColumn; column <= lastColumn; column += 1) {
			const x = (column + .5) * NAV.cellSize;
			if (x >= fromX && x < toX) cells.push(row * columns + column);
		}
	}
	const indices = Int32Array.from(cells);
	return {
		drift,
		cells: indices,
		walkable: Uint8Array.from(indices, (index) => walkable[index] ?? 0),
		ground: Uint8Array.from(indices, (index) => ground[index] ?? 0),
		open: true
	};
}
var TEMPLATES = zoneCache("nav grids");
var UNDER_WAY = zoneCache("nav grids under way", {
	keepsStanding: false,
	most: 2
});
function copyGrid(grid) {
	return {
		...grid,
		walkable: grid.walkable.slice(),
		solid: grid.solid.slice(),
		ground: grid.ground.slice(),
		drifts: grid.drifts.map((drift) => ({ ...drift }))
	};
}
function templateFor(zone, props, surfaces, agentRadius) {
	const template = TEMPLATES.get(zone);
	if (template !== void 0 && template.props === props && template.surfaces === surfaces && template.radius === agentRadius) return template.grid;
	const grid = drained(finishedGrid(zone, gridUnderWay(zone, props, surfaces, agentRadius)));
	TEMPLATES.set(zone, {
		props,
		surfaces,
		radius: agentRadius,
		grid
	});
	return grid;
}
function buildNavGrid(zone, props, surfaces, agentRadius) {
	return copyGrid(templateFor(zone, props, surfaces, agentRadius));
}
function navGridPrepared(zone, props, surfaces, agentRadius) {
	const template = TEMPLATES.get(zone);
	return template !== void 0 && template.props === props && template.surfaces === surfaces && template.radius === agentRadius;
}
function* freshNavGridWork(zone, props, surfaces, agentRadius) {
	const columns = Math.ceil((zone.tiles[0]?.length ?? 0) * zone.cellSize / NAV.cellSize);
	const rows = Math.ceil(zone.tiles.length * zone.cellSize / NAV.cellSize);
	const obstacles = yield* blockersWork(zone, props);
	const wall = zone.walls?.halfThickness ?? 0;
	const facts = tileFacts(zone, surfaces);
	yield;
	const open = new Uint8Array(columns * rows);
	yield* floorWork(zone, facts, columns, rows, wall, open);
	yield* carveWork(open, obstacles, columns, rows, 0);
	const solid = yield* invertedWork(open, columns, rows);
	const floor = new Uint8Array(columns * rows);
	yield* floorWork(zone, facts, columns, rows, wall + agentRadius, floor);
	const walkable = yield* sealBlockedWork(zone, facts, yield* carveWork(floor.slice(), obstacles, columns, rows, agentRadius), columns, rows, agentRadius);
	const ground = yield* sealBlockedWork(zone, facts, floor, columns, rows, agentRadius);
	const drifts = [];
	for (const drift of zone.drifts) {
		drifts.push(yield* driftCellsWork(zone, drift, walkable, ground, columns, rows));
		yield;
	}
	const pace = yield* paceOfWork(zone, facts, columns, rows);
	const near = yield* nearBodiesWork(obstacles, agentRadius, columns, rows);
	return {
		cellSize: NAV.cellSize,
		columns,
		rows,
		walkable,
		solid,
		pace,
		drifts,
		ground,
		bodies: obstacles,
		near,
		radius: agentRadius,
		routed: false
	};
}
function gridUnderWay(zone, props, surfaces, agentRadius) {
	const begun = UNDER_WAY.get(zone);
	if (begun !== void 0 && begun.props === props && begun.surfaces === surfaces && begun.radius === agentRadius) return begun;
	const made = {
		props,
		surfaces,
		radius: agentRadius,
		work: freshNavGridWork(zone, props, surfaces, agentRadius),
		grid: null
	};
	UNDER_WAY.set(zone, made);
	return made;
}
function* finishedGrid(zone, begun) {
	while (begun.grid === null) {
		const step = begun.work.next();
		if (step.done === true) begun.grid = step.value;
		else yield;
	}
	UNDER_WAY.drop(zone);
	return begun.grid;
}
function* navGridWork(zone, props, surfaces, agentRadius) {
	if (navGridPrepared(zone, props, surfaces, agentRadius)) return;
	const grid = yield* finishedGrid(zone, gridUnderWay(zone, props, surfaces, agentRadius));
	if (!navGridPrepared(zone, props, surfaces, agentRadius)) TEMPLATES.set(zone, {
		props,
		surfaces,
		radius: agentRadius,
		grid
	});
}
function nearBodies(bodies, agentRadius, columns, rows) {
	return drained(nearBodiesWork(bodies, agentRadius, columns, rows));
}
function* nearBodiesWork(bodies, agentRadius, columns, rows) {
	const near = /* @__PURE__ */ new Map();
	const reach = agentRadius + NAV.cellSize * Math.SQRT1_2;
	for (const [at, body] of bodies.entries()) {
		if ((at + 1) % NAV.sliceBodies === 0) yield;
		const bounds = blockerBounds(body, reach, columns, rows);
		for (let row = bounds.fromRow; row <= bounds.toRow; row += 1) for (let column = bounds.fromColumn; column <= bounds.toColumn; column += 1) {
			if (blockerGap(body, (column + .5) * NAV.cellSize, (row + .5) * NAV.cellSize) >= reach) continue;
			const index = row * columns + column;
			const list = near.get(index);
			if (list === void 0) near.set(index, [at]);
			else list.push(at);
		}
	}
	return near;
}
function stampBlockers(grid, stamped, agentRadius) {
	const gaps = /* @__PURE__ */ new Map();
	for (const blocker of stamped) {
		const bounds = blockerBounds(blocker, agentRadius, grid.columns, grid.rows);
		for (let row = bounds.fromRow; row <= bounds.toRow; row += 1) for (let column = bounds.fromColumn; column <= bounds.toColumn; column += 1) {
			const index = row * grid.columns + column;
			const centre = cellCenter(grid, index);
			gaps.set(index, Math.min(gaps.get(index) ?? Infinity, blockerGap(blocker, centre.x, centre.z)));
		}
	}
	const touched = [...gaps].filter(([, gap]) => gap < agentRadius).toSorted((a, b) => a[0] - b[0]);
	const indices = Int32Array.from(touched, ([index]) => index);
	const stamp = {
		cells: indices,
		walkable: Uint8Array.from(indices, (index) => grid.walkable[index] ?? 0),
		solid: Uint8Array.from(indices, (index) => grid.solid[index] ?? 0),
		ground: Uint8Array.from(indices, (index) => grid.ground[index] ?? 0)
	};
	touched.forEach(([index, gap]) => {
		grid.walkable[index] = 0;
		grid.ground[index] = 0;
		if (gap < 0) grid.solid[index] = 1;
	});
	return stamp;
}
function withBodies(grid, added) {
	if (added.length === 0) return grid;
	stampBlockers(grid, added, grid.radius);
	const beside = new Map(grid.beside);
	for (const [index, list] of nearBodies(added, grid.radius, grid.columns, grid.rows)) beside.set(index, bodiesAt(grid, index).concat(list.map((at) => at + grid.bodies.length)));
	return {
		...grid,
		bodies: grid.bodies.concat(added),
		beside
	};
}
function liftStamp(grid, stamp) {
	stamp.cells.forEach((index, at) => {
		grid.walkable[index] = stamp.walkable[at] ?? 0;
		grid.solid[index] = stamp.solid[at] ?? 0;
		grid.ground[index] = stamp.ground[at] ?? 0;
	});
}
function paceAt(grid, x, z) {
	const index = cellIndex(grid, x, z);
	return index < 0 ? 1 : grid.pace[index] ?? 1;
}
function setDriftOpen(grid, patch, open) {
	patch.open = open;
	patch.cells.forEach((index, at) => {
		grid.walkable[index] = open ? patch.walkable[at] ?? 0 : 0;
		grid.ground[index] = open ? patch.ground[at] ?? 0 : 0;
	});
}
function cellIndex(grid, x, z) {
	const column = Math.floor(x / grid.cellSize);
	const row = Math.floor(z / grid.cellSize);
	if (column < 0 || row < 0 || column >= grid.columns || row >= grid.rows) return -1;
	return row * grid.columns + column;
}
function cellCenter(grid, index) {
	return {
		x: (index % grid.columns + .5) * grid.cellSize,
		z: (Math.floor(index / grid.columns) + .5) * grid.cellSize
	};
}
var NO_BODIES = [];
var NEAR_TABLES = /* @__PURE__ */ new WeakMap();
function nearTable(grid) {
	const cached = NEAR_TABLES.get(grid.near);
	if (cached !== void 0) return cached;
	const table = Array.from({ length: grid.columns * grid.rows });
	for (const [cell, list] of grid.near) table[cell] = list;
	NEAR_TABLES.set(grid.near, table);
	return table;
}
function bodiesAt(grid, index) {
	if (index < 0) return NO_BODIES;
	if (grid.beside !== void 0) {
		const extra = grid.beside.get(index);
		if (extra !== void 0) return extra;
	}
	return nearTable(grid)[index] ?? NO_BODIES;
}
function bodyGapAt(grid, index, x, z) {
	const list = bodiesAt(grid, index);
	if (list.length === 0) return Number.POSITIVE_INFINITY;
	let gap = Number.POSITIVE_INFINITY;
	for (let i = 0; i < list.length; i += 1) {
		const at = list[i];
		const body = at === void 0 ? void 0 : grid.bodies[at];
		if (body !== void 0) gap = Math.min(gap, blockerGap(body, x, z));
	}
	return gap;
}
function bodyGap(grid, x, z) {
	return bodyGapAt(grid, cellIndex(grid, x, z), x, z);
}
function onGround(grid, x, z) {
	const index = cellIndex(grid, x, z);
	return index >= 0 && grid.ground[index] === 1;
}
function isWalkable(grid, x, z) {
	const index = cellIndex(grid, x, z);
	if (index < 0 || grid.ground[index] !== 1) return false;
	if (grid.routed && grid.walkable[index] !== 1) return false;
	return bodyGapAt(grid, index, x, z) >= grid.radius - NAV.touch;
}
var ROUTED = /* @__PURE__ */ new WeakMap();
function routedGrid(grid) {
	if (grid.routed) return grid;
	const known = ROUTED.get(grid);
	if (known !== void 0) return known;
	const routed = {
		...grid,
		routed: true
	};
	ROUTED.set(grid, routed);
	return routed;
}
function groundReach(grid, x, z) {
	if (onGround(grid, x, z)) return 0;
	const column = Math.floor(x / grid.cellSize);
	const row = Math.floor(z / grid.cellSize);
	let best = Infinity;
	for (let dr = -NAV.groundRings; dr <= NAV.groundRings; dr += 1) for (let dc = -NAV.groundRings; dc <= NAV.groundRings; dc += 1) {
		const c = column + dc;
		const r = row + dr;
		if (c < 0 || r < 0 || c >= grid.columns || r >= grid.rows || grid.ground[r * grid.columns + c] !== 1) continue;
		const nx = Math.min(Math.max(x, c * grid.cellSize), (c + 1) * grid.cellSize);
		const nz = Math.min(Math.max(z, r * grid.cellSize), (r + 1) * grid.cellSize);
		best = Math.min(best, Math.hypot(x - nx, z - nz));
	}
	return best;
}
function canStep(grid, pos, x, z) {
	if (isWalkable(grid, x, z)) return true;
	if (grid.routed && isWalkable(grid, pos.x, pos.z)) return false;
	if (!onGround(grid, pos.x, pos.z)) return groundReach(grid, x, z) < groundReach(grid, pos.x, pos.z) && bodyGap(grid, x, z) >= Math.min(grid.radius - NAV.touch, bodyGap(grid, pos.x, pos.z));
	return onGround(grid, x, z) && bodyGap(grid, x, z) > bodyGap(grid, pos.x, pos.z);
}
function bodyNormal(grid, x, z) {
	let nearest = null;
	let gap = grid.radius;
	for (const at of bodiesAt(grid, cellIndex(grid, x, z))) {
		const body = grid.bodies[at];
		if (body === void 0) continue;
		const here = blockerGap(body, x, z);
		if (here < gap) {
			gap = here;
			nearest = body;
		}
	}
	if (nearest === null) return null;
	const step = NAV.normalStep;
	const gx = blockerGap(nearest, x + step, z) - blockerGap(nearest, x - step, z);
	const gz = blockerGap(nearest, x, z + step) - blockerGap(nearest, x, z - step);
	const length = Math.hypot(gx, gz);
	return length <= 0 ? null : {
		x: gx / length,
		z: gz / length
	};
}
function slideAlong(grid, pos, dx, dz) {
	const normal = bodyNormal(grid, pos.x + dx, pos.z + dz) ?? bodyNormal(grid, pos.x, pos.z);
	if (normal === null) return null;
	const into = dx * normal.x + dz * normal.z;
	if (into >= 0) return null;
	const along = {
		x: dx - normal.x * into,
		z: dz - normal.z * into
	};
	return Math.hypot(along.x, along.z) < Math.hypot(dx, dz) * NAV.slideLeast ? null : along;
}
function slideOnBody(grid, pos, dx, dz) {
	const along = slideAlong(grid, pos, dx, dz);
	if (along === null) return false;
	for (const share of NAV.slideShares) {
		const target = backOut(grid, {
			x: pos.x + along.x * share,
			z: pos.z + along.z * share
		});
		if (!canStep(grid, pos, target.x, target.z)) continue;
		pos.x = target.x;
		pos.z = target.z;
		return true;
	}
	return false;
}
function backOut(grid, point) {
	const short = grid.radius - bodyGap(grid, point.x, point.z);
	if (short <= 0) return point;
	const normal = bodyNormal(grid, point.x, point.z);
	if (normal === null) return point;
	const push = short + NAV.backOut;
	return {
		x: point.x + normal.x * push,
		z: point.z + normal.z * push
	};
}
function stepClear(grid, pos, dx, dz) {
	if (!canStep(grid, pos, pos.x + dx, pos.z + dz)) return false;
	pos.x += dx;
	pos.z += dz;
	return true;
}
function isSolid(grid, x, z) {
	const index = cellIndex(grid, x, z);
	return index < 0 || grid.solid[index] === 1;
}
function lineOpen(from, to, open) {
	const dx = to.x - from.x;
	const dz = to.z - from.z;
	const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / NAV.lineStep));
	for (let step = 0; step <= steps; step += 1) {
		const t = step / steps;
		if (!open(from.x + dx * t, from.z + dz * t)) return false;
	}
	return true;
}
function lineWalkable(grid, from, to) {
	const dx = to.x - from.x;
	const dz = to.z - from.z;
	const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / NAV.lineStep));
	for (let step = 0; step <= steps; step += 1) {
		const t = step / steps;
		if (!isWalkable(grid, from.x + dx * t, from.z + dz * t)) return false;
	}
	return true;
}
function linePace(grid, from, to) {
	let pace = Number.POSITIVE_INFINITY;
	lineOpen(from, to, (x, z) => {
		pace = Math.min(pace, paceAt(grid, x, z));
		return true;
	});
	return pace;
}
function lineOfSight(grid, from, to) {
	const dx = to.x - from.x;
	const dz = to.z - from.z;
	const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / NAV.lineStep));
	for (let step = 0; step <= steps; step += 1) {
		const t = step / steps;
		if (isSolid(grid, from.x + dx * t, from.z + dz * t)) return false;
	}
	return true;
}
function nearestWalkable(grid, point, maxRadius, accept = () => true) {
	if (isWalkable(grid, point.x, point.z)) return {
		x: point.x,
		z: point.z
	};
	for (let radius = NAV.searchStep; radius <= maxRadius; radius += NAV.searchStep) {
		const samples = Math.max(8, Math.ceil(2 * Math.PI * radius / NAV.searchStep));
		let best = null;
		for (let sample = 0; sample < samples; sample += 1) {
			const angle = sample / samples * Math.PI * 2;
			const x = point.x + Math.cos(angle) * radius;
			const z = point.z + Math.sin(angle) * radius;
			if (isWalkable(grid, x, z) && accept({
				x,
				z
			})) {
				best = {
					x,
					z
				};
				break;
			}
		}
		if (best !== null) return best;
	}
	return null;
}
function moveWithCollision(grid, pos, dx, dz) {
	if (stepClear(grid, pos, dx, dz) || slideOnBody(grid, pos, dx, dz)) return;
	if (stepClear(grid, pos, dx, 0)) return;
	stepClear(grid, pos, 0, dz);
}
// sim/world/floors.ts
function sameFloor(world, from, to) {
	const terrain = world.zone.terrain;
	return terrain === null || heightJump(world.zone, from, to) <= terrain.groundStep;
}
function canReach(world, from, to) {
	return lineOfSight(world.grid, from, to) && sameFloor(world, from, to);
}
// sim/rl/echo-contract.ts
var ECHO_POLICY = {
	version: 2,
	heads: [
		"ash",
		"pip",
		"vesper",
		"rook"
	],
	fields: [
		"reach",
		"interval",
		"windup",
		"arc",
		"force",
		"projectile",
		"gap",
		"margin",
		"clear",
		"cooldown",
		"attack",
		"move",
		"life",
		"heroThreat",
		"casting",
		"flank",
		"extraHits",
		"claimed",
		"space",
		"heroDistance",
		"held"
	],
	range: 10,
	circle: 180,
	threat: 6,
	separation: 2,
	neighbours: 3
};
function echoFingerprint() {
	const layout = JSON.stringify(ECHO_POLICY);
	let hash = 2166136261;
	for (let i = 0; i < layout.length; i += 1) hash = Math.imul(hash ^ layout.charCodeAt(i), 16777619) >>> 0;
	return hash.toString(16).padStart(8, "0");
}
function echoNetFits(net) {
	return net.fingerprint === echoFingerprint() && net.layers[0]?.inputs === ECHO_POLICY.fields.length && net.layers.at(-1)?.outputs === ECHO_POLICY.heads.length;
}
function echoInput(o) {
	const s = o.style;
	const scale = ECHO_POLICY.range;
	return Float32Array.of(s.reach / scale, s.every, s.windup, s.arc / ECHO_POLICY.circle, s.force, Number(s.missile !== void 0), o.gap / scale, (s.reach - o.gap) / scale, Number(o.clear), o.cooldown, Number(o.attack), Number(o.move), o.life, o.heroThreat, Number(o.casting), o.flank, o.extraHits / ECHO_POLICY.neighbours, o.claimed / ECHO_POLICY.neighbours, o.space, o.heroDistance / scale, Number(o.held));
}
// sim/rl/echo-team.ts
var TEAM = {
	overlap: 2,
	recent: 4,
	danger: .25,
	rate: .16,
	history: 12,
	idLength: 128,
	max: 1e6,
	precision: 1e4,
	pairing: .12,
	angle: .045,
	caution: .075,
	cap: .15
};
function identifier(value) {
	return typeof value === "string" && value.length > 0 && value.length <= TEAM.idLength;
}
function valid(value) {
	return typeof value === "number" && Math.abs(value) <= 1;
}
function readTeam(raw, self) {
	if (!isFields(raw)) return void 0;
	const pairs = [];
	const events = [];
	const rows = raw["pairs"];
	const history = raw["events"];
	if (Array.isArray(rows)) for (const row of rows.slice(0, ECHO_POLICY.heads.length - 1)) {
		if (!isFields(row)) continue;
		const { ally, samples, together, apart, angle } = row;
		if (!identifier(ally) || ally === self || !ECHO_POLICY.heads.some((id) => id === ally) || pairs.some((pair) => pair.ally === ally)) continue;
		if (typeof samples !== "number" || !Number.isSafeInteger(samples) || samples < 1 || samples > TEAM.max) continue;
		if (valid(together) && valid(apart) && valid(angle)) pairs.push({
			ally,
			samples,
			together,
			apart,
			angle
		});
	}
	if (Array.isArray(history)) for (const event of history.slice(0, TEAM.history)) {
		if (!isFields(event)) continue;
		const { zone, enemy, result } = event;
		if (identifier(zone) && identifier(enemy) && (result === "victory" || result === "narrow" || result === "loss")) events.push({
			zone,
			enemy,
			result
		});
	}
	return pairs.length + events.length === 0 ? void 0 : {
		pairs,
		events
	};
}
var battles = /* @__PURE__ */ new WeakMap();
var contacts = /* @__PURE__ */ new WeakMap();
function crossfire(a, b, target) {
	const scale = distance(a, target) * distance(b, target);
	if (scale === 0) return 0;
	return clamp$1(-((a.x - target.x) * (b.x - target.x) + (a.z - target.z) * (b.z - target.z)) / scale, -1, 1);
}
function recordPair(participant, ally, same, angle) {
	const pair = participant.partners.get(ally) ?? {
		together: 0,
		apart: 0,
		angle: 0
	};
	if (same) {
		pair.together += 1;
		pair.angle += angle;
	} else pair.apart += 1;
	participant.partners.set(ally, pair);
}
function teamHit(world, hero, foe, member, from, dealt) {
	if (!hero.alive || !hero.company.includes(member)) return;
	const players = battles.get(foe) ?? /* @__PURE__ */ new WeakMap();
	battles.set(foe, players);
	const battle = players.get(hero) ?? {
		zone: world.zone.id,
		members: /* @__PURE__ */ new Map(),
		lost: false
	};
	players.set(hero, battle);
	const participant = battle.members.get(member) ?? {
		partners: /* @__PURE__ */ new Map(),
		last: world.time,
		damage: 0,
		narrow: false,
		hurt: 0
	};
	participant.last = world.time;
	participant.damage += dealt;
	battle.members.set(member, participant);
	const recent = contacts.get(hero) ?? /* @__PURE__ */ new Map();
	contacts.set(hero, recent);
	for (const [ally, other] of recent) {
		const age = world.time - other.participant.last;
		if (age < 0 || age > TEAM.overlap || !other.foe.alive || other.battle.zone !== battle.zone || other.battle.members.get(ally) !== other.participant || !hero.company.includes(ally) || !sameFloor(world, foe.pos, other.foe.pos)) {
			recent.delete(ally);
			continue;
		}
		if (ally === member) continue;
		const same = other.foe === foe;
		const angle = same ? crossfire(from, other.from, foe.pos) : 0;
		recordPair(participant, ally.id, same, angle);
		recordPair(other.participant, member.id, same, angle);
	}
	recent.set(member, {
		foe,
		from: { ...from },
		participant,
		battle
	});
}
function teamHurt(world, foe, hero, dealt) {
	const battle = battles.get(foe)?.get(hero);
	if (battle === void 0) return;
	for (const participant of battle.members.values()) {
		if (world.time - participant.last > TEAM.recent) continue;
		participant.hurt += dealt / Math.max(1, hero.maxLife);
		if (hero.life > 0 && hero.life <= hero.maxLife * TEAM.danger) participant.narrow = true;
	}
}
function update$1(value, outcome, weight) {
	return Math.round((value + TEAM.rate * weight * (outcome - value)) * TEAM.precision) / TEAM.precision;
}
function learn$1(member, participant, score, event) {
	if (participant.partners.size === 0 && event === void 0) return;
	const pairs = [...member.team?.pairs ?? []];
	for (const [ally, link] of participant.partners) {
		const index = pairs.findIndex((pair) => pair.ally === ally);
		const prior = pairs[index];
		const total = link.together + link.apart;
		const next = {
			ally,
			samples: Math.min(TEAM.max, (prior?.samples ?? 0) + 1),
			together: update$1(prior?.together ?? 0, score, link.together / total),
			apart: update$1(prior?.apart ?? 0, score, link.apart / total),
			angle: update$1(prior?.angle ?? 0, score * link.angle / Math.max(1, link.together), link.together / total)
		};
		if (index < 0) pairs.push(next);
		else pairs[index] = next;
	}
	const previous = member.team?.events ?? [];
	member.team = {
		pairs,
		events: event === void 0 ? previous : [event, ...previous].slice(0, TEAM.history)
	};
}
function teamVictory(foe, hero, member) {
	const battle = battles.get(foe)?.get(hero);
	const participant = battle?.members.get(member);
	if (battle === void 0 || participant === void 0) return;
	battle.members.delete(member);
	const prior = member.team === void 0 ? void 0 : recalledFight(member.team, battle.zone, foe.def.id);
	const event = foe.def.boss !== null || participant.narrow || prior?.result === "loss" ? {
		zone: battle.zone,
		enemy: foe.def.id,
		result: participant.narrow ? "narrow" : "victory"
	} : void 0;
	learn$1(member, participant, clamp$1(.55 + participant.damage / Math.max(1, foe.maxLife) - participant.hurt, -1, 1), event);
}
function teamDefeat(world, foe, hero) {
	contacts.delete(hero);
	const battle = battles.get(foe)?.get(hero);
	if (battle === void 0) return;
	if (!battle.lost) {
		for (const [member, participant] of battle.members) if (world.time - participant.last <= TEAM.recent) learn$1(member, participant, -1, {
			zone: battle.zone,
			enemy: foe.def.id,
			result: "loss"
		});
	}
	battle.lost = true;
	battle.members.clear();
}
function recalledFight(team, zone, enemy) {
	return team.events.find((event) => event.zone === zone && event.enemy === enemy);
}
function teamScore(team, world, allies, target, point, threat, reachFraction) {
	let support = 0;
	let partners = 0;
	for (const ally of allies) {
		if (ally.timeLeft <= 0 || ally.calledBy !== "echo_company" || ally.targetId === null || ally.age < ally.def.rise) continue;
		const id = ECHO_POLICY.heads[ally.member];
		const pair = team.pairs.find((entry) => entry.ally === id);
		if (pair === void 0) continue;
		const same = ally.targetId === target.id;
		support += TEAM.pairing * (same ? pair.together : pair.apart);
		if (same) support += TEAM.angle * pair.angle * crossfire(point, ally.pos, target.pos);
		partners += 1;
	}
	const event = target.kind === "monster" ? recalledFight(team, world.zone.id, target.def.id) : void 0;
	const risk = event?.result === "loss" ? 1 : event?.result === "narrow" ? .5 : 0;
	return clamp$1(support / Math.max(1, partners) + risk * TEAM.caution * (.5 + threat + .5 * clamp$1(reachFraction, 0, 1)), -TEAM.cap, TEAM.cap);
}
// sim/content/item-types.ts
var RARITY_MARKERS = [
	"none",
	"glow",
	"shaft"
];
var ARMOUR_MATERIALS = [
	"cloth",
	"leather",
	"mail",
	"plate"
];
var WEAPON_KINDS = [
	"blade",
	"axe",
	"blunt",
	"greatsword",
	"crossbow",
	"staff"
];
var GROUND_MODELS = [
	"held",
	"worn",
	"bundle",
	"pouch"
];
var GROUND_KEEPS = ["all", "left"];
var POWER_TRIGGERS = [
	"hit",
	"kill",
	"pulse",
	"use",
	"struck"
];
var POWER_TARGETS = ["any", "echo"];
var CAST_ORIGINS = ["target", "caster"];
var ITEM_STATS = [
	"damagePercent",
	"damageMax",
	"attackSpeed",
	"critChance",
	"critMultiplier",
	"maxLife",
	"lifeRegen",
	"armour",
	"stormResist",
	"frostResist",
	"fireResist",
	"shadowResist",
	"moveSpeed",
	"maxMana",
	"manaRegen"
];
// sim/rng.ts
var UINT32 = 4294967296;
function createRng(seed) {
	let state = seed >>> 0;
	const next = () => {
		state = state + 1831565813 >>> 0;
		let mixed = state;
		mixed = Math.imul(mixed ^ mixed >>> 15, mixed | 1);
		mixed ^= mixed + Math.imul(mixed ^ mixed >>> 7, mixed | 61);
		return ((mixed ^ mixed >>> 14) >>> 0) / UINT32;
	};
	return {
		next,
		range: (min, max) => min + (max - min) * next(),
		int: (min, max) => Math.floor(min + (max - min + 1) * next()),
		chance: (probability) => next() < probability,
		state: () => state,
		reseed: (fresh) => {
			state = fresh >>> 0;
		}
	};
}
function pickWeighted(rng, options) {
	const total = options.reduce((sum, option) => sum + option.weight, 0);
	if (total <= 0) return null;
	let roll = rng.next() * total;
	for (const option of options) {
		roll -= option.weight;
		if (roll < 0) return option;
	}
	return options.at(-1) ?? null;
}
// sim/rl/echo-network.ts
var NET = {
	units: 12,
	inputs: [
		"focus",
		"guard",
		"near",
		"reach",
		"flank"
	],
	seed: 3734,
	spread: .55,
	rate: .08,
	limit: 2,
	precision: 1e6,
	warmup: 20,
	share: .6
};
var BIAS = NET.inputs.length;
var GENERAL = BIAS + 1;
var STRIDE = GENERAL + 1 + WEAPON_KINDS.length;
var SIZE = STRIDE * NET.units;
function readNetwork(raw, lessons) {
	if (!isFields(raw)) return void 0;
	const steps = raw["steps"];
	const values = raw["weights"];
	if (typeof steps !== "number" || !Number.isInteger(steps) || steps < 1 || steps > Math.min(lessons, NET.warmup)) return void 0;
	if (!Array.isArray(values) || values.length !== SIZE) return void 0;
	const weights = [];
	for (const value of values) {
		if (typeof value !== "number" || !Number.isFinite(value) || Math.abs(value) > NET.limit) return void 0;
		weights.push(value);
	}
	return {
		steps,
		weights
	};
}
function initial() {
	const rng = createRng(NET.seed);
	return Array.from({ length: SIZE }, (_, index) => index % STRIDE <= BIAS ? rng.range(-NET.spread, NET.spread) : 0);
}
function activation(weights, start, action) {
	return Math.tanh((weights[start + BIAS] ?? 0) + (weights[start] ?? 0) * action.focus + (weights[start + 1] ?? 0) * action.guard + (weights[start + 2] ?? 0) * action.near + (weights[start + 3] ?? 0) * action.reach + (weights[start + 4] ?? 0) * action.flank);
}
function output(weights, weapon, action, general) {
	let value = 0;
	for (let start = 0; start < SIZE; start += STRIDE) {
		const hidden = activation(weights, start, action) - Math.tanh(weights[start + BIAS] ?? 0);
		value += hidden * (general * (weights[start + GENERAL] ?? 0) + (1 - general) * (weights[start + weapon] ?? 0));
	}
	return Math.tanh(value);
}
function update(weight, change) {
	return Math.round(clamp$1(weight + change, -NET.limit, NET.limit) * NET.precision) / NET.precision;
}
function trainNetwork(previous, kind, action, reward, general, weight = 1) {
	const weights = previous?.weights ?? initial();
	const next = weights.slice();
	const weapon = GENERAL + 1 + WEAPON_KINDS.indexOf(kind);
	const prediction = output(weights, weapon, action, general);
	const step = weight * NET.rate * (reward - prediction) * (1 - prediction * prediction);
	for (let start = 0; start < SIZE; start += STRIDE) {
		const active = activation(weights, start, action);
		const bias = weights[start + BIAS] ?? 0;
		const neutral = Math.tanh(bias);
		const shared = weights[start + GENERAL] ?? 0;
		const specific = weights[start + weapon] ?? 0;
		const gradient = step * (general * shared + (1 - general) * specific);
		next[start + GENERAL] = update(shared, step * general * (active - neutral));
		next[start + weapon] = update(specific, step * (1 - general) * (active - neutral));
		next[start + BIAS] = update(bias, gradient * (neutral * neutral - active * active));
		for (const [index, key] of NET.inputs.entries()) next[start + index] = update(weights[start + index] ?? 0, gradient * (1 - active * active) * action[key]);
	}
	return {
		steps: Math.min(NET.warmup, (previous?.steps ?? 0) + 1),
		weights: next
	};
}
function networkValue(net, kind, action, general, baseline) {
	const share = NET.share * net.steps / NET.warmup;
	const prediction = output(net.weights, GENERAL + 1 + WEAPON_KINDS.indexOf(kind), action, general);
	return baseline * (1 - share) + prediction * share;
}
// sim/rl/echo-memory.ts
var LEARNING = {
	version: 1,
	initial: .15,
	veteran: .35,
	halfLife: 100,
	rate: .09,
	decay: .965,
	limit: 1,
	general: .55,
	habitRate: .2,
	imitation: .15,
	interval: 10,
	precision: 1e4,
	maxLessons: 1e6,
	features: [
		"focus",
		"guard",
		"near",
		"reach",
		"flank"
	]
};
var ZERO = {
	focus: 0,
	guard: 0,
	near: 0,
	reach: 0,
	flank: 0
};
function readWeights(raw) {
	if (!isFields(raw)) return null;
	const weights = { ...ZERO };
	for (const name of LEARNING.features) {
		const value = raw[name];
		if (typeof value !== "number" || !Number.isFinite(value) || Math.abs(value) > LEARNING.limit) return null;
		weights[name] = value;
	}
	return weights;
}
function readHabit(raw) {
	if (!isFields(raw)) return void 0;
	const guard = raw["guard"];
	const samples = raw["samples"];
	return typeof guard === "number" && Math.abs(guard) <= 1 && typeof samples === "number" && Number.isSafeInteger(samples) && samples > 0 && samples <= LEARNING.maxLessons ? {
		guard,
		samples
	} : void 0;
}
function readTraining(raw) {
	if (!isFields(raw)) return void 0;
	const lessons = raw["lessons"];
	const shared = readWeights(raw["shared"]);
	const rows = raw["weapons"];
	if (typeof lessons !== "number" || !Number.isSafeInteger(lessons) || lessons < 0 || lessons > LEARNING.maxLessons || shared === null || !isFields(rows)) return void 0;
	const weapons = {};
	for (const kind of WEAPON_KINDS) {
		const row = readWeights(rows[kind]);
		if (row !== null) weapons[kind] = row;
	}
	const network = readNetwork(raw["network"], lessons);
	const habit = readHabit(raw["habit"]);
	return {
		lessons,
		shared,
		weapons,
		...habit === void 0 || habit.samples > lessons ? {} : { habit },
		...network === void 0 ? {} : { network }
	};
}
function readEchoMemory(raw) {
	if (!isFields(raw) || raw["version"] !== LEARNING.version) return void 0;
	const state = readTraining(raw);
	if (state === void 0 || state.lessons === 0) return void 0;
	const checkpoint = readTraining(raw["checkpoint"]);
	const memory = {
		version: LEARNING.version,
		...state
	};
	return checkpoint !== void 0 && checkpoint.lessons < state.lessons && state.lessons - checkpoint.lessons <= LEARNING.interval ? {
		...memory,
		checkpoint
	} : memory;
}
function predict(weights, action) {
	return Math.tanh(weights.focus * action.focus + weights.guard * action.guard + weights.near * action.near + weights.reach * action.reach + weights.flank * action.flank);
}
function train(weights, action, reward, weight) {
	const prediction = predict(weights, action);
	const gradient = (reward - prediction) * (1 - prediction * prediction);
	const next = { ...ZERO };
	for (const name of LEARNING.features) {
		const updated = (1 - weight * (1 - LEARNING.decay)) * weights[name] + weight * LEARNING.rate * gradient * action[name];
		next[name] = Math.round(clamp$1(updated, -LEARNING.limit, LEARNING.limit) * LEARNING.precision) / LEARNING.precision;
	}
	return next;
}
function learnTactics(memory, kind, action, reward, playerGuard, weight = 1) {
	const prior = memory?.habit;
	const guard = prior?.guard ?? 0;
	const habit = playerGuard === void 0 ? prior : {
		guard: guard + LEARNING.habitRate * (playerGuard - guard),
		samples: Math.min(LEARNING.maxLessons, (prior?.samples ?? 0) + 1)
	};
	const lessons = memory?.lessons ?? 0;
	const checkpoint = memory?.checkpoint !== void 0 && lessons - memory.checkpoint.lessons < LEARNING.interval ? memory.checkpoint : {
		lessons,
		...prior === void 0 ? {} : { habit: prior },
		...memory?.network === void 0 ? {} : { network: memory.network },
		shared: memory?.shared ?? { ...ZERO },
		weapons: memory?.weapons ?? {}
	};
	return {
		...lessons < LEARNING.maxLessons ? { checkpoint } : {},
		version: LEARNING.version,
		lessons: Math.min(LEARNING.maxLessons, lessons + 1),
		...habit === void 0 ? {} : { habit },
		network: trainNetwork(memory?.network, kind, action, reward, LEARNING.general, weight),
		shared: train(memory?.shared ?? ZERO, action, reward, weight),
		weapons: {
			...memory?.weapons,
			[kind]: train(memory?.weapons[kind] ?? ZERO, action, reward, weight)
		}
	};
}
function learnedValue(memory, kind, action) {
	const specific = predict(memory.weapons[kind] ?? ZERO, action);
	const baseline = LEARNING.general * predict(memory.shared, action) + (1 - LEARNING.general) * specific;
	const outcome = memory.network === void 0 ? baseline : networkValue(memory.network, kind, action, LEARNING.general, baseline);
	const imitation = (memory.habit?.guard ?? 0) * action.guard;
	return outcome + LEARNING.imitation * imitation * (1 - Math.abs(outcome));
}
function personalScore(memory, kind, action) {
	const experience = memory.lessons / (memory.lessons + LEARNING.halfLife);
	return (LEARNING.initial + experience * (LEARNING.veteran - LEARNING.initial)) * learnedValue(memory, kind, action);
}
function tacticPreference(state, kind, feature) {
	return learnedValue(state, kind, {
		...ZERO,
		[feature]: 1
	}) / Math.tanh(LEARNING.limit);
}
// sim/rl/echo-experience.ts
var EXPERIENCE = {
	travel: 1.5,
	recent: 3,
	close: 5,
	cohesion: 4,
	baseline: .35,
	finish: .25,
	contribution: .65,
	harm: 2,
	maxPenalty: .5,
	partial: .25,
	phases: 2
};
var encounters = /* @__PURE__ */ new WeakMap();
var focus = /* @__PURE__ */ new WeakMap();
var weapons$1 = /* @__PURE__ */ new WeakMap();
function rememberWeapon(attack, kind) {
	weapons$1.set(attack, kind);
}
function encounter(foe, hero) {
	const participants = encounters.get(foe) ?? /* @__PURE__ */ new WeakMap();
	if (!encounters.has(foe)) encounters.set(foe, participants);
	const prior = participants.get(hero);
	if (prior !== void 0) return prior;
	const record = {
		attempts: /* @__PURE__ */ new Map(),
		attacks: 0,
		proximity: 0,
		hurt: false,
		phases: 0,
		defeated: false
	};
	participants.set(hero, record);
	return record;
}
function proximity(gap) {
	return clamp$1(1 - gap / EXPERIENCE.close, -1, 1);
}
function focusedEnemy(hero, time) {
	if (hero.intent.type === "attack") return hero.intent.targetId;
	const recent = focus.get(hero);
	return recent !== void 0 && recent.target.alive && time - recent.time <= EXPERIENCE.recent ? recent.target.id : null;
}
function tactics(heroGap, heroDistance, gap, reach, flank, focused) {
	return {
		focus: Number(focused),
		guard: proximity(heroGap),
		near: clamp$1(1 - heroDistance / EXPERIENCE.cohesion, -1, 1),
		reach: reach > 0 && gap <= reach ? clamp$1(2 * gap / reach - 1, -1, 1) : 0,
		flank: 2 * flank - 1
	};
}
function participation(hero, foe, from, skill, together) {
	const gap = distance(foe.pos, from);
	const heroGap = distance(hero.pos, foe.pos);
	const heroDistance = distance(from, hero.pos);
	const cosine = (gap * gap + heroGap * heroGap - heroDistance * heroDistance) / Math.max(Number.EPSILON, 2 * gap * heroGap);
	return tactics(heroGap, heroDistance, Math.max(0, gap - foe.radius), skill.engageRange, Math.acos(clamp$1(cosine, -1, 1)) / Math.PI, together);
}
function observeCombat(world, source, target, offence, skill, dealt) {
	if (dealt <= 0 || world.setAside !== null) return;
	if (source?.kind === "monster" && target.kind === "player") {
		if (world.minions.length === 0 && !encounters.has(source)) return;
		const record = encounter(source, target);
		record.hurt = true;
		teamHurt(world, source, target, dealt);
		for (const fighter of world.minions) {
			const style = fighter.technique;
			if (fighter.ownerId !== target.id || fighter.companyHome === void 0 || style === void 0 || fighter.age < fighter.def.rise || fighter.timeLeft <= 0 || fighter.cooldown > 0 || (fighter.actionLeft ?? 0) > 0) continue;
			const ally = target.company[fighter.member];
			const attempt = ally === void 0 ? void 0 : record.attempts.get(ally)?.get(style.kind);
			if (attempt === void 0 || world.time - attempt.last > EXPERIENCE.recent || distance(fighter.pos, source.pos) > style.reach + source.radius || !lineOfSight(world.grid, fighter.pos, source.pos)) continue;
			attempt.harm += dealt / Math.max(1, target.maxLife);
		}
		return;
	}
	if (source?.kind !== "player" || target.kind !== "monster") return;
	const member = offence.companion;
	if (member === void 0) {
		if (world.minions.length === 0 && !encounters.has(target)) return;
		const record = encounter(target, source);
		record.attacks += 1;
		record.proximity += proximity(distance(offence.from ?? source.pos, target.pos));
		focus.set(source, {
			target,
			time: world.time
		});
		return;
	}
	const kind = weapons$1.get(skill);
	if (kind === void 0 || offence.from === void 0) return;
	const record = encounter(target, source);
	teamHit(world, source, target, member, offence.from, dealt);
	const attempts = record.attempts.get(member) ?? /* @__PURE__ */ new Map();
	record.attempts.set(member, attempts);
	const action = participation(source, target, offence.from, skill, focusedEnemy(source, world.time) === target.id);
	const attempt = attempts.get(kind);
	if (attempt !== void 0) {
		const weight = dealt / (attempt.damage + dealt);
		const prior = attempt.action;
		prior.focus += weight * (action.focus - prior.focus);
		prior.guard += weight * (action.guard - prior.guard);
		prior.near += weight * (action.near - prior.near);
		prior.reach += weight * (action.reach - prior.reach);
		prior.flank += weight * (action.flank - prior.flank);
		if (distance(source.pos, attempt.firstPosition) >= EXPERIENCE.travel) attempt.moved = true;
		attempt.finished = target.life <= 0;
		attempt.last = world.time;
		attempt.damage += dealt;
		return;
	}
	attempts.set(kind, {
		action,
		last: world.time,
		harm: 0,
		firstPosition: { ...source.pos },
		moved: false,
		damage: dealt,
		finished: target.life <= 0
	});
}
function finishEncounter(foe, hero, member, finished) {
	const record = encounters.get(foe)?.get(hero);
	if (record === void 0) return;
	const attempts = record.attempts.get(member);
	if (attempts === void 0) return;
	record.attempts.delete(member);
	const guard = record.attacks > 0 ? record.proximity / record.attacks : void 0;
	let strongest = 0;
	for (const attempt of attempts.values()) strongest = Math.max(strongest, attempt.damage);
	let observed = false;
	for (const [kind, attempt] of attempts) {
		if (guard === void 0 && !record.hurt && !attempt.moved) continue;
		const share = attempt.damage / Math.max(1, foe.maxLife);
		const reward = EXPERIENCE.baseline + EXPERIENCE.contribution * share + (finished && attempt.finished ? EXPERIENCE.finish : 0);
		const sample = !observed && attempt.damage === strongest;
		member.memory = learnTactics(member.memory, kind, attempt.action, clamp$1(reward - penalty(attempt), -1, 1), sample ? guard : void 0);
		if (sample) observed = true;
	}
}
function penalty(attempt) {
	return Math.min(EXPERIENCE.maxPenalty, EXPERIENCE.harm * attempt.harm);
}
function partialLesson(world, record, defeated) {
	for (const [member, attempts] of record.attempts) {
		let best;
		for (const entry of attempts) {
			const attempt = entry[1];
			if (world.time - attempt.last > EXPERIENCE.recent || !record.hurt && record.attacks === 0 && !attempt.moved) continue;
			if (best === void 0 || attempt.damage > best[1].damage) best = entry;
		}
		if (best === void 0) continue;
		const [kind, attempt] = best;
		const reward = (defeated ? EXPERIENCE.baseline / 2 : EXPERIENCE.baseline) - penalty(attempt);
		member.memory = learnTactics(member.memory, kind, attempt.action, reward, void 0, EXPERIENCE.partial);
		attempts.delete(kind);
		if (attempts.size === 0) record.attempts.delete(member);
	}
	if (record.attempts.size === 0) resetEncounter(record);
}
function resetEncounter(record) {
	record.attempts.clear();
	record.hurt = false;
	record.attacks = 0;
	record.proximity = 0;
}
function phaseLesson(world, foe, hero) {
	const record = encounters.get(foe)?.get(hero);
	if (world.setAside !== null || !hero.alive || !foe.alive || foe.life <= 0 || record === void 0 || record.phases >= EXPERIENCE.phases) return;
	record.phases += 1;
	partialLesson(world, record, false);
}
function defeatLesson(world, hero, sourceId) {
	if (world.setAside !== null || sourceId === null) return;
	const foe = world.monsters.find((monster) => monster.id === sourceId);
	if (foe === void 0) return;
	teamDefeat(world, foe, hero);
	const record = encounters.get(foe)?.get(hero);
	if (record === void 0) return;
	if (!record.defeated && record.attempts.size > 0) {
		record.defeated = true;
		partialLesson(world, record, true);
	}
	resetEncounter(record);
}
// sim/text/translate.ts
var PLURAL_FORMS = [
	"zero",
	"one",
	"two",
	"few",
	"many",
	"other"
];
var PARAM = /\{([A-Za-z][A-Za-z0-9]*)\}/g;
var ENGLISH_LIST_JOIN = {
	and: ", ",
	or: " or "
};
var catalog = {
	text: /* @__PURE__ */ new Map(),
	plurals: new Intl.PluralRules("en"),
	lists: null
};
function setUiText(next, locale = "en") {
	const lists = locale === "en" ? null : {
		and: new Intl.ListFormat(locale, { type: "conjunction" }),
		or: new Intl.ListFormat(locale, { type: "disjunction" })
	};
	catalog = {
		text: next,
		plurals: new Intl.PluralRules(locale),
		lists
	};
}
function listText(items, kind = "and") {
	if (catalog.lists === null) return items.join(ENGLISH_LIST_JOIN[kind]);
	return catalog.lists[kind].format(items);
}
function fill(template, params) {
	return template.replace(PARAM, (whole, name) => {
		const value = params[name];
		return value === void 0 ? whole : String(value);
	});
}
function key(source) {
	return source;
}
function pluralOf(entry, count) {
	return entry[catalog.plurals.select(count)] ?? entry.other;
}
function t(source, params = {}) {
	const entry = catalog.text.get(source);
	if (entry === void 0) return fill(source, params);
	return fill(typeof entry === "string" ? entry : entry.other, params);
}
function tn(one, other, count, params = {}) {
	const all = {
		count,
		...params
	};
	const entry = catalog.text.get(other);
	if (entry === void 0) return fill(count === 1 ? one : other, all);
	return fill(typeof entry === "string" ? entry : pluralOf(entry, count), all);
}
// sim/echo-lines.ts
var SECRET = key("Which one of us summoned you?");
var COMPANY_CAST = [
	{
		id: "ash",
		instinct: "guard",
		name: key("Ash"),
		words: {
			attack: key("I’ll take this one."),
			guard: key("Behind me. Breathe."),
			return: key("Still with you."),
			turn: key("I see the one on you."),
			close: key("You like it close. I’ve got your back."),
			far: key("You keep your distance. I’ll hold the line."),
			rematch: key("Last time, we lost you here."),
			secret: SECRET
		}
	},
	{
		id: "pip",
		instinct: "return",
		name: key("Pip"),
		words: {
			attack: key("Race you to the next one."),
			guard: key("Hey. Stay with us."),
			return: key("You could warn us first."),
			turn: key("Hands off my friend."),
			close: key("Always first in, aren’t you?"),
			far: key("You’re getting good at keeping away."),
			rematch: key("Round two. We’ve got this."),
			secret: SECRET
		}
	},
	{
		id: "vesper",
		instinct: "turn",
		name: key("Vesper"),
		words: {
			attack: key("I remember this fight."),
			guard: key("We lose you, we all go."),
			return: key("For a breath, I lost you."),
			turn: key("I know that shadow."),
			close: key("You fight closer now. I hear your heartbeat."),
			far: key("You’ve learned to strike from afar."),
			rematch: key("I remember when you fell here."),
			secret: SECRET
		}
	},
	{
		id: "rook",
		instinct: "attack",
		name: key("Rook"),
		words: {
			attack: key("Leave the flank to me."),
			guard: key("Drink. I’ll buy you time."),
			return: key("On your flank again."),
			turn: key("Switching. Cover me."),
			close: key("You close in. I take the flank."),
			far: key("You keep them at range. I circle round."),
			rematch: key("This time, we cover each other."),
			secret: SECRET
		}
	}
];
function echoClip(member, cue) {
	return `${member.id}-${cue}`;
}
// sim/identify.ts
function isUnidentified(item) {
	return item.unidentified === true;
}
function hiddenAtDrop(content, rarity) {
	return content.trade.identify.prices[rarity] !== void 0;
}
function veiled(content, item) {
	return hiddenAtDrop(content, item.rarity) ? {
		...item,
		unidentified: true
	} : item;
}
function revealed(item) {
	const { unidentified: _hidden, ...known } = item;
	return isUnidentified(item) ? known : item;
}
function identifyCost(content, item) {
	const price = content.trade.identify.prices[item.rarity];
	if (price === void 0) return 0;
	return Math.max(1, Math.round(price.base * (1 + price.perLevel * (item.level - 1))));
}
function goodFind(content, item) {
	const rarity = content.rarities.find((candidate) => candidate.id === item.rarity);
	return rarity !== void 0 && (rarity.powers || rarity.affixMax > 0 && item.affixes.length >= rarity.affixMax);
}
function heldIn$1(content, place, list) {
	return list.flatMap((item, index) => item !== null && isUnidentified(item) ? [{
		place,
		index,
		item,
		cost: identifyCost(content, item)
	}] : []);
}
function bagUnidentified(world) {
	return heldIn$1(world.content, "bag", world.player.inventory);
}
function heldUnidentified(world) {
	return [...bagUnidentified(world), ...heldIn$1(world.content, "stash", world.stash)];
}
function totalCost(held) {
	return held.reduce((sum, entry) => sum + entry.cost, 0);
}
// sim/content/lean-rules.ts
function leanProblemsOf(content, lean) {
	const owner = `drop lean ${lean.id}`;
	const problems = [];
	if (lean.zones.length === 0) problems.push(`${owner} names no zone`);
	for (const zone of lean.zones) if (!content.zones.has(zone)) problems.push(`${owner} names unknown zone ${zone}`);
	for (const weapon of lean.weapons) if (!content.chart.weaponGroups.some((group) => group.id === weapon)) problems.push(`${owner} favours unknown weapon group ${weapon}`);
	for (const family of lean.families) if (!content.families.has(family)) problems.push(`${owner} favours unknown family ${family}`);
	const road = lean.road ?? null;
	if (road !== null && !content.rarities.some((rarity) => rarity.id === road.floor)) problems.push(`${owner} favours unknown rarity ${road.floor}`);
	if (!(lean.share > 1 && lean.weapons.length + lean.slots.length + lean.families.length > 0) && lean.legendary <= 1) problems.push(`${owner} favours nothing`);
	return problems;
}
function leanProblems(content) {
	const problems = content.leans.flatMap((lean) => leanProblemsOf(content, lean));
	const seen = /* @__PURE__ */ new Set();
	for (const lean of content.leans) for (const zone of lean.zones) {
		if (seen.has(zone)) problems.push(`zone ${zone} is in two drop leans`);
		seen.add(zone);
	}
	return problems;
}
function leanOf(content, zone) {
	if (zone === null || !content.leaning) return null;
	return content.leans.find((lean) => lean.zones.includes(zone)) ?? null;
}
function roadAt(lean, level) {
	const road = lean?.road ?? null;
	return road !== null && level >= road.from && level < road.below ? road : null;
}
// sim/content/stat-types.ts
var STAT_IDS = [
	"maxLife",
	"maxMana",
	"lifeRegen",
	"manaRegen",
	"damageMin",
	"damageMax",
	"damagePercent",
	"attackSpeed",
	"critChance",
	"critMultiplier",
	"moveSpeed",
	"armour",
	"goldFind",
	"stormResist",
	"frostResist",
	"fireResist",
	"shadowResist"
];
var MOD_OPS = ["add", "percent"];
var RESISTED_TYPES = [
	"storm",
	"frost",
	"fire",
	"shadow"
];
var DAMAGE_TYPES = ["physical", ...RESISTED_TYPES];
// sim/content/wear-types.ts
var ITEM_SLOTS = [
	"weapon",
	"head",
	"chest",
	"hands",
	"legs",
	"feet",
	"charm"
];
var WEAR_REGIONS = [
	"hair",
	"beard",
	"head",
	"neck",
	"shoulders",
	"chest",
	"arms",
	"hands",
	"legs",
	"stockings",
	"feet"
];
// sim/content/tree-types.ts
var STANCES = [
	"moving",
	"still",
	"low_life",
	"full_life"
];
var TREE_NODE_KINDS = [
	"minor",
	"notable",
	"keystone"
];
// sim/content/item-rules.ts
var BASE_DAMAGE = /* @__PURE__ */ new Set(["damageMin", "damageMax"]);
var ITEM_STAT_SET = new Set(ITEM_STATS);
function linesFor(content, slot) {
	return [...content.affixes.values()].filter((affix) => affix.slots.includes(slot));
}
function distinctStats(lines) {
	return new Set(lines.map((line) => line.stat)).size;
}
var WORN_LOOK_SLOTS = /* @__PURE__ */ new Set([
	"head",
	"chest",
	"hands",
	"legs",
	"feet",
	"charm"
]);
var SLOT_REGIONS = {
	weapon: [],
	head: ["head"],
	chest: [
		"chest",
		"shoulders",
		"arms"
	],
	hands: ["hands"],
	legs: ["legs", "stockings"],
	feet: ["feet"],
	charm: ["neck"]
};
var SLOT_LENDS = { chest: [
	"head",
	"hands",
	"stockings"
] };
var SLOT_KEEPS = { chest: ["feet"] };
function slotCovers(slot, region) {
	return slot !== null && SLOT_REGIONS[slot].includes(region);
}
function slotLends(slot, region) {
	return slot !== null && (SLOT_LENDS[slot]?.includes(region) ?? false);
}
function slotKeeps(slot, region) {
	return slot !== null && (SLOT_KEEPS[slot]?.includes(region) ?? false);
}
function mayDress(base, id, region) {
	const shared = base.wear.includes(id);
	return slotCovers(base.slot, region) || !shared && (slotLends(base.slot, region) || slotKeeps(base.slot, region));
}
function basesWithoutLook(content) {
	return [...content.itemBases.values()].filter((base) => {
		if (base.slot === null) return false;
		if (base.slot === "weapon") return base.visual === null;
		return WORN_LOOK_SLOTS.has(base.slot) && base.wear.length === 0 && base.wornModel;
	}).map((base) => base.id);
}
function heroWears(content, base) {
	return !base.wear.some((id) => content.player.neverWears.includes(id));
}
function handedBases(content) {
	const handed = new Set(content.player.startingItems);
	for (const zone of content.zones.values()) for (const met of zone.void?.encounters ?? []) if (met.find.type === "item") handed.add(met.find.item);
	return handed;
}
function handedProblems(content) {
	const problems = [];
	for (const id of handedBases(content)) if ((content.itemBases.get(id)?.dropWeight ?? 0) > 0) problems.push(`item ${id} is handed to the player, so it cannot also drop at random`);
	for (const id of content.player.neverWears) if (!content.wearables.has(id)) problems.push(`the hero never wears ${id}, which is not a wearable`);
	for (const base of content.itemBases.values()) if ((base.dropWeight > 0 || handedBases(content).has(base.id)) && !heroWears(content, base)) problems.push(`item ${base.id} reaches the hero but wears something he never wears`);
	const rarity = content.rarities.find((candidate) => candidate.id === content.player.firstDrop.rarity);
	if (rarity === void 0) problems.push(`the first drop names unknown rarity ${content.player.firstDrop.rarity}`);
	else if (rarity.powers) problems.push(`the first drop names ${rarity.id}, which only powered bases carry`);
	return problems;
}
function unplayed(content, rig, skillId, stance) {
	const clips = content.rigs.get(rig)?.clips;
	const skill = content.skills.get(skillId);
	if (clips === void 0 || skill === void 0) return [];
	const held = stance === null ? {} : clips.stances[stance]?.actions ?? {};
	return [skill.animation, ...(skill.combo?.steps ?? []).map((step) => step.animation)].filter((animation) => held[animation] === void 0 && clips.actions[animation] === void 0);
}
function variantProblems(content) {
	const problems = [];
	for (const base of content.itemBases.values()) {
		const stance = base.visual === null ? null : content.attachments.get(base.visual)?.stance ?? null;
		for (const variant of base.variants) {
			if (!content.skills.has(variant.skill)) problems.push(`item ${base.id} varies unknown skill ${variant.skill}`);
			if (!content.skills.has(variant.becomes)) problems.push(`item ${base.id} turns ${variant.skill} into unknown skill ${variant.becomes}`);
			if (variant.skill === variant.becomes) problems.push(`item ${base.id} turns ${variant.skill} into itself`);
			for (const hero of content.player.heroes) for (const animation of unplayed(content, hero.rig, variant.becomes, stance)) problems.push(`item ${base.id} turns ${variant.skill} into ${variant.becomes}, but rig ${hero.rig} has no action clip ${animation} for it`);
			for (const node of content.skillTree) for (const further of node.variants) {
				if (further.skill !== variant.becomes) continue;
				for (const hero of content.player.heroes) for (const animation of unplayed(content, hero.rig, further.becomes, stance)) problems.push(`tree node ${node.id} turns ${further.skill} into ${further.becomes} while ${base.id} is held, but rig ${hero.rig} has no action clip ${animation} for it`);
			}
		}
	}
	return problems;
}
function itemProblems(content) {
	const problems = basesWithoutLook(content).map((id) => `item ${id} has no look: give it a wear or a visual`);
	const { middleLevel, slots } = content.itemScaling;
	if (!Number.isInteger(middleLevel) || middleLevel <= 1 || middleLevel >= content.player.xp.maxLevel) problems.push("slot midpoint must be between the first and last levels");
	for (const slot of ITEM_SLOTS) {
		const lines = slots.get(slot) ?? [];
		if (lines.length === 0 || new Set(lines.map((line) => line.stat)).size !== lines.length) problems.push(`invalid slot bonuses for ${slot}`);
	}
	problems.push(...handedProblems(content));
	problems.push(...variantProblems(content));
	for (const base of content.itemBases.values()) {
		const wear = new Set(base.wear);
		for (const ids of base.wearByRig?.values() ?? []) for (const id of ids) wear.add(id);
		if (!base.wornModel && wear.size > 0) problems.push(`item ${base.id} has no worn model but wears ${[...wear].join(", ")}`);
		for (const id of wear) {
			const region = content.wearables.get(id)?.region;
			if (region !== void 0 && !mayDress(base, id, region)) problems.push(`item ${base.id} in slot ${base.slot ?? "none"} wears ${id}, which covers ${region}`);
		}
	}
	for (const base of content.itemBases.values()) for (const mod of base.implicit) if (!ITEM_STAT_SET.has(mod.stat) && !BASE_DAMAGE.has(mod.stat)) problems.push(`item ${base.id} has ${mod.stat}, which is not one of the item stats`);
	for (const base of content.itemBases.values()) if (base.stack > 1 && (base.slot !== null || base.implicit.length > 0 || base.power !== null || base.story || base.book !== null)) problems.push(`item ${base.id} stacks but is worn, rolled, a story item or a book`);
	for (const affix of content.affixes.values()) if (affix.min > affix.max) problems.push(`line ${affix.id} rolls from ${affix.min} down to ${affix.max}`);
	for (const base of content.itemBases.values()) {
		if (base.ground.model === "held" && (base.visual === null || !content.attachments.has(base.visual))) problems.push(`item ${base.id} lies on the ground as its held model but has no attachment`);
		if (base.ground.model === "worn" && !base.wear.some((id) => content.wearables.has(id))) problems.push(`item ${base.id} lies on the ground as its worn model but has no wearable`);
	}
	const dropped = [...content.itemBases.values()].filter((base) => base.dropWeight > 0 && base.slot !== null);
	for (const slot of ITEM_SLOTS) {
		if (!dropped.some((base) => base.slot === slot)) continue;
		const available = distinctStats(linesFor(content, slot));
		for (const rarity of content.rarities) {
			if (rarity.affixMin > rarity.affixMax) problems.push(`rarity ${rarity.id} wants at least ${rarity.affixMin} lines but at most ${rarity.affixMax}`);
			if (rarity.affixMax > available) problems.push(`rarity ${rarity.id} wants ${rarity.affixMax} lines but a ${slot} can roll only ${available}`);
		}
	}
	return problems;
}
// sim/stat-text.ts
var RATIO_STATS = /* @__PURE__ */ new Set([
	"damagePercent",
	"attackSpeed",
	"critChance",
	"critMultiplier",
	"goldFind",
	"stormResist",
	"frostResist",
	"fireResist",
	"shadowResist"
]);
var DECIMAL_STATS = /* @__PURE__ */ new Set(["lifeRegen", "manaRegen"]);
var STAT_LABELS = {
	maxLife: key("Maximum Life"),
	maxMana: key("Maximum Mana"),
	lifeRegen: key("Life Regenerated per Second"),
	manaRegen: key("Mana Regenerated per Second"),
	damageMin: key("Minimum Damage"),
	damageMax: key("Maximum Damage"),
	damagePercent: key("Damage"),
	attackSpeed: key("Attack Speed"),
	critChance: key("Critical Strike Chance"),
	critMultiplier: key("Critical Strike Damage"),
	moveSpeed: key("Movement Speed"),
	armour: key("Armour"),
	goldFind: key("Gold Found"),
	stormResist: key("Storm Resistance"),
	frostResist: key("Frost Resistance"),
	fireResist: key("Fire Resistance"),
	shadowResist: key("Shadow Resistance")
};
function statLabel(stat) {
	return t(STAT_LABELS[stat]);
}
function isRatio(stat, op) {
	return op === "percent" || RATIO_STATS.has(stat);
}
function roundStat(stat, op, value) {
	if (isRatio(stat, op)) return Math.round(value * 100) / 100;
	if (DECIMAL_STATS.has(stat)) return Math.round(value * 10) / 10;
	return Math.round(value);
}
function describeMod(mod) {
	const sign = mod.value < 0 ? "−" : "+";
	const size = Math.abs(mod.value);
	if (isRatio(mod.stat, mod.op)) return t("{sign}{amount}% {stat}", {
		sign,
		amount: Math.round(size * 100),
		stat: statLabel(mod.stat)
	});
	return t("{sign}{amount} {stat}", {
		sign,
		amount: size,
		stat: statLabel(mod.stat)
	});
}
function describeExactMod(mod) {
	if (!isRatio(mod.stat, mod.op)) return describeMod(mod);
	return t("{sign}{amount}% {stat}", {
		sign: mod.value < 0 ? "−" : "+",
		amount: Number((Math.abs(mod.value) * 100).toFixed(1)),
		stat: statLabel(mod.stat)
	});
}
function targetName(content, target) {
	if (target.type === "skill") return content.skills.get(target.skill)?.name ?? target.skill;
	return content.chart.groups.find((group) => group.id === target.group)?.name ?? target.group;
}
var FIELD_WORDS = {
	damagePercent: {
		word: key("damage"),
		count: false
	},
	areaPercent: {
		word: key("area"),
		count: false
	},
	rangePercent: {
		word: key("range"),
		count: false
	},
	durationPercent: {
		word: key("duration"),
		count: false
	},
	cooldownPercent: {
		word: key("cooldown"),
		count: false
	},
	manaCostPercent: {
		word: key("mana cost"),
		count: false
	},
	knockbackPercent: {
		word: key("knockback"),
		count: false
	},
	staggerPercent: {
		word: key("stagger"),
		count: false
	},
	projectiles: {
		word: key("projectiles"),
		count: true
	},
	fan: {
		word: key("fanned bolts"),
		count: true
	},
	pierce: {
		word: key("pierce"),
		count: true
	},
	chains: {
		word: key("chains"),
		count: true
	},
	chainFalloff: {
		word: key("chain falloff"),
		count: false
	},
	momentumCapPercent: {
		word: key("momentum cap"),
		count: false
	},
	momentumGracePercent: {
		word: key("momentum grace"),
		count: false
	},
	momentumSteadyPercent: {
		word: key("momentum to stand steady"),
		count: false
	},
	lifePerHit: {
		word: key("life per hit"),
		count: true
	},
	lifeOnHit: {
		word: key("life on hit"),
		count: true
	},
	leech: {
		word: key("life leech"),
		count: false
	},
	echo: {
		word: key("echo"),
		count: false
	},
	pull: {
		word: key("pull"),
		count: true
	},
	spread: {
		word: key("degrees of spread"),
		count: true
	},
	forkLength: {
		word: key("metres of forked seam"),
		count: true
	}
};
function describeEmpoweredMod(mod) {
	const sign = mod.value < 0 ? "-" : "+";
	const size = Math.abs(mod.value);
	const words = FIELD_WORDS[mod.field];
	if (words.count) return t("{sign}{amount} {field}", {
		sign,
		amount: size,
		field: t(words.word)
	});
	return t("{sign}{amount}% {field}", {
		sign,
		amount: Math.round(size * 100),
		field: t(words.word)
	});
}
function describeSkillMod(content, mod) {
	return t("{mod} ({target})", {
		mod: describeEmpoweredMod(mod),
		target: targetName(content, mod.target)
	});
}
// sim/items.ts
var FALLBACK_RARITY = {
	id: "unknown",
	name: key("Unknown"),
	color: "#9aa3ad",
	marker: "none",
	weight: 0,
	affixMin: 0,
	affixMax: 0,
	powers: false,
	implicitFloor: false,
	wornLimit: null
};
function emptyEquipment() {
	return {
		weapon: null,
		head: null,
		chest: null,
		hands: null,
		legs: null,
		feet: null,
		charm: null
	};
}
function rarityOf(content, item) {
	return content.rarities.find((rarity) => rarity.id === item.rarity) ?? {
		...FALLBACK_RARITY,
		name: t(FALLBACK_RARITY.name)
	};
}
function baseOf(content, item) {
	return content.itemBases.get(item.base) ?? null;
}
function isStoryItem(content, item) {
	return baseOf(content, item)?.story === true;
}
function slotOf(content, item) {
	return baseOf(content, item)?.slot ?? null;
}
function ratioImplicitFactor(content, steps) {
	const headroom = content.itemScaling.implicitRatioMax - 1;
	if (headroom <= 0 || steps <= 0) return 1;
	const linear = content.itemScaling.implicitPerLevel * steps;
	return 1 + linear * headroom / (headroom + linear);
}
var PLAIN_PEERS = /* @__PURE__ */ new WeakMap();
function plainPeer(content, base, level) {
	const known = PLAIN_PEERS.get(content) ?? /* @__PURE__ */ new Map();
	PLAIN_PEERS.set(content, known);
	const id = `${base.id}@${level}`;
	const held = known.get(id);
	if (held !== void 0) return held;
	let best = null;
	for (const candidate of content.itemBases.values()) if (candidate.power === null && candidate.dropWeight > 0 && candidate.slot === base.slot && candidate.weaponKind === base.weaponKind && candidate.minLevel <= level && (best === null || candidate.minLevel > best.minLevel)) best = candidate;
	known.set(id, best);
	return best;
}
function implicitOf(content, item) {
	const base = baseOf(content, item);
	if (base === null) return [];
	const peer = rarityOf(content, item).implicitFloor ? plainPeer(content, base, item.level) : null;
	if (peer === null) return base.implicit;
	const strongest = /* @__PURE__ */ new Map();
	for (const mod of [...base.implicit, ...peer.implicit]) {
		const slot = `${mod.stat}:${mod.op}`;
		const held = strongest.get(slot);
		if (held === void 0 || mod.value > held.value) strongest.set(slot, mod);
	}
	return [...strongest.values()];
}
function slotMods(content, slot, level) {
	const middle = content.itemScaling.middleLevel;
	const max = content.player.xp.maxLevel;
	return (content.itemScaling.slots.get(slot) ?? []).map((line) => {
		const value = level <= middle ? line.start + (line.mid - line.start) * (level - 1) / (middle - 1) : line.mid + (line.end - line.mid) * (Math.min(max, level) - middle) / (max - middle);
		return {
			stat: line.stat,
			op: "add",
			value: roundStat(line.stat, "add", value)
		};
	}).filter((mod) => mod.value > 0);
}
function legacyRare(item, slot) {
	return (slot === "weapon" || slot === "charm") && item.rarity === "rare" && !item.affixes.some((line) => line.slotVersion === 1);
}
function hitWorth(content, mods) {
	const total = (stat) => mods.reduce((sum, mod) => mod.stat === stat && mod.op === "add" ? sum + mod.value : sum, 0);
	return (total("damageMin") + total("damageMax")) / 2 * (1 + content.itemScaling.heroDamagePercent + total("damagePercent"));
}
function keepsOwnBase(content, base, level) {
	if (base.slot !== "weapon" || base.power !== null) return false;
	return hitWorth(content, scaledBaseMods(content, base.implicit, level)) > hitWorth(content, slotMods(content, base.slot, level));
}
function implicitMods(content, item, preview = false) {
	const base = baseOf(content, item);
	if (base !== null && base.slot !== null && base.power === null) {
		const armour = base.slot !== "weapon" && base.slot !== "charm";
		const ownBase = preview ? keepsOwnBase(content, base, item.level) : legacyRare(item, base.slot);
		if (armour || item.rarity === "rare" && !ownBase) return slotMods(content, base.slot, item.level);
	}
	return scaledBaseMods(content, implicitOf(content, item), item.level);
}
function scaledBaseMods(content, mods, level) {
	const steps = level - 1;
	const flatFactor = 1 + content.itemScaling.implicitPerLevel * steps;
	const ratioFactor = ratioImplicitFactor(content, steps);
	return mods.map((mod) => ({
		stat: mod.stat,
		op: mod.op,
		value: roundStat(mod.stat, mod.op, mod.value * (isRatio(mod.stat, mod.op) ? ratioFactor : flatFactor))
	}));
}
function affixMods(content, item) {
	const mods = [];
	for (const rolled of item.affixes) {
		const affix = content.affixes.get(rolled.affix);
		if (affix !== void 0) mods.push({
			stat: affix.stat,
			op: affix.op,
			value: rolled.value
		});
	}
	return mods;
}
function itemMods(content, item) {
	return [...implicitMods(content, item), ...affixMods(content, item)];
}
function orderOf(stat) {
	const index = ITEM_STATS.findIndex((candidate) => candidate === stat);
	return index === -1 ? ITEM_STATS.length : index;
}
function rolledLines(content, item) {
	const lines = [];
	for (const rolled of item.affixes) {
		const affix = content.affixes.get(rolled.affix);
		if (affix !== void 0) lines.push({
			affix,
			value: rolled.value
		});
	}
	return lines.toSorted((a, b) => orderOf(a.affix.stat) - orderOf(b.affix.stat));
}
var SLOT_NAMES = {
	weapon: key("Weapon"),
	head: key("Headgear"),
	chest: key("Body Armour"),
	hands: key("Gloves"),
	legs: key("Leggings"),
	feet: key("Boots"),
	charm: key("Charm")
};
function slotName(slot) {
	return t(SLOT_NAMES[slot]);
}
function veiledName(content, item, def) {
	if (def === null) return item.base;
	if (def.power === null || def.slot === null) return def.name;
	return t("{rarity} {slot}", {
		rarity: rarityOf(content, item).name,
		slot: slotName(def.slot)
	});
}
function namingAffix(content, item, def) {
	return (def?.power ?? null) === null ? rolledLines(content, item)[0]?.affix : void 0;
}
function itemName(content, item) {
	const def = baseOf(content, item);
	if (isUnidentified(item)) return veiledName(content, item, def);
	const base = def?.name ?? item.base;
	const top = namingAffix(content, item, def);
	return top === void 0 ? base : t("{prefix} {base}", {
		prefix: top.label,
		base
	});
}
function sourceItemName(content, item, source) {
	const def = baseOf(content, item);
	if (def === null || isUnidentified(item)) return itemName(content, item);
	const base = source(`items/bases/${def.id}/name`, def.name);
	const top = namingAffix(content, item, def);
	return top === void 0 ? base : `${source(`items/affixes/${top.id}/label`, top.label)} ${base}`;
}
function itemLines(content, item, preview = false) {
	const lines = [];
	if (isUnidentified(item)) return lines;
	const implicit = implicitMods(content, item, preview);
	const min = implicit.find((mod) => mod.stat === "damageMin" && mod.op === "add");
	const max = implicit.find((mod) => mod.stat === "damageMax" && mod.op === "add");
	if (min !== void 0 && max !== void 0) lines.push({
		text: t("{min}–{max} Damage", {
			min: min.value,
			max: max.value
		}),
		source: "implicit"
	});
	const rest = implicit.filter((mod) => !(min !== void 0 && max !== void 0 && (mod === min || mod === max)));
	for (const mod of rest.toSorted((a, b) => orderOf(a.stat) - orderOf(b.stat))) lines.push({
		text: describeMod(mod),
		source: "implicit"
	});
	for (const line of rolledLines(content, item)) lines.push({
		text: describeMod({
			stat: line.affix.stat,
			op: line.affix.op,
			value: line.value
		}),
		source: "affix"
	});
	return lines;
}
function unlockedAffixes(content, slot, level, restore = false) {
	const best = /* @__PURE__ */ new Map();
	for (const affix of linesFor(content, slot)) {
		if (affix.minLevel > level || restore && affix.legacyPerLevel === null) continue;
		const id = `${affix.stat}:${affix.op}`;
		const prev = best.get(id);
		if (prev === void 0 || affix.minLevel > prev.minLevel) best.set(id, affix);
	}
	return [...best.values()];
}
function affixValue(affix, level, strength, raw) {
	const scale = (1 + affix.perLevel * (level - 1)) * strength;
	return Math.min(affix.rollCap ?? Infinity, roundStat(affix.stat, affix.op, raw * scale));
}
function rollPool(content, slot, rarity, level) {
	const available = unlockedAffixes(content, slot, level);
	if (rarity.id !== "rare") return available;
	return available.filter((line) => {
		if (line.stat === "moveSpeed") return slot === "feet";
		if (line.stat === "attackSpeed") return slot === "hands" || slot === "charm";
		return true;
	});
}
function rollAffixes(content, rng, base, rarity, level, strength = 1, signature, restore = false) {
	const pool = base.slot === null ? [] : restore ? unlockedAffixes(content, base.slot, level, true) : rollPool(content, base.slot, rarity, level);
	const versioned = !restore && rarity.id === "rare" && (base.slot === "charm" || base.slot === "weapon" && !keepsOwnBase(content, base, level));
	const wanted = rng.int(rarity.affixMin, rarity.affixMax);
	const rolled = [];
	while (rolled.length < wanted && pool.length > 0) {
		const forced = rolled.length === 0 && signature !== void 0 ? pool.findIndex((entry) => entry.stat === signature) : -1;
		const affix = pool[forced < 0 ? rng.int(0, pool.length - 1) : forced];
		if (affix === void 0) break;
		const raw = rng.range(affix.min, affix.max);
		const value = restore ? roundStat(affix.stat, affix.op, raw * (1 + (affix.legacyPerLevel ?? affix.perLevel) * (level - 1))) : affixValue(affix, level, strength, raw);
		rolled.push({
			...versioned ? { slotVersion: 1 } : {},
			affix: affix.id,
			value
		});
		for (let at = pool.length - 1; at >= 0; at -= 1) if (pool[at]?.stat === affix.stat) pool.splice(at, 1);
	}
	return rolled;
}
function droppable(level, powered) {
	return (base) => base.minLevel <= level && base.dropWeight > 0 && base.power !== null === powered;
}
function favoured(content, base, lean) {
	if (base.power !== null && lean.families.includes(base.power.family)) return true;
	if (base.slot !== null && lean.slots.includes(base.slot)) return true;
	const kind = base.weaponKind;
	return kind !== null && content.chart.weaponGroups.some((group) => lean.weapons.includes(group.id) && group.kinds.some((held) => held === kind));
}
function boostedLean(lean, boost) {
	if (boost === 1) return lean;
	return {
		...lean,
		share: lean.share > 1 ? lean.share * boost : lean.share,
		legendary: lean.legendary > 1 ? lean.legendary * boost : lean.legendary
	};
}
function leanFor(content, zone, boost) {
	const lean = leanOf(content, zone);
	return lean === null ? null : boostedLean(lean, boost);
}
function leanedWeight(content, base, lean) {
	return lean !== null && favoured(content, base, lean) ? base.dropWeight * lean.share : base.dropWeight;
}
function pickBase(content, rng, bases, lean) {
	return pickWeighted(rng, bases.map((base) => ({
		weight: leanedWeight(content, base, lean),
		base
	})))?.base ?? null;
}
function leanedRarities(rarities, lean, legendaryWeight = 1) {
	const factor = (lean?.legendary ?? 1) * legendaryWeight;
	if (factor === 1) return rarities;
	return rarities.map((rarity) => rarity.powers ? {
		...rarity,
		weight: rarity.weight * factor
	} : rarity);
}
function roadRarities(content, rarities, road) {
	if (road === null) return rarities;
	const floor = rarityRank(content, road.floor);
	return rarities.map((rarity) => rarityRank(content, rarity.id) >= floor ? {
		...rarity,
		weight: rarity.weight * road.share
	} : rarity);
}
function pickRarity(content, rng, from, lean, level, legendaryWeight = 1) {
	const picked = pickWeighted(rng, roadRarities(content, leanedRarities(from, lean, legendaryWeight), roadAt(lean, level)));
	return picked === null ? null : content.rarities.find((rarity) => rarity.id === picked.id) ?? null;
}
function plainRarity(content) {
	return content.rarities.findLast((rarity) => !rarity.powers) ?? null;
}
function poweredRarity(content) {
	return content.rarities.find((rarity) => rarity.powers) ?? null;
}
function settle(content, rng, level, base, rarity, forced, lean) {
	if (base.power !== null) {
		const powered = poweredRarity(content);
		return powered === null ? null : {
			base,
			rarity: powered
		};
	}
	if (!rarity.powers) return {
		base,
		rarity
	};
	const named = forced ? null : pickBase(content, rng, [...content.itemBases.values()].filter(droppable(level, true)), lean);
	if (named !== null) return {
		base: named,
		rarity
	};
	const plain = plainRarity(content);
	return plain === null ? null : {
		base,
		rarity: plain
	};
}
function raritiesFrom(content, floor) {
	const start = content.rarities.findIndex((candidate) => candidate.id === floor);
	return start < 0 ? content.rarities : content.rarities.slice(start);
}
function generateAtLeast(content, rng, uid, level, forcedBase, floor, zone = null, boost = 1, legendaryWeight = 1) {
	const lean = leanFor(content, zone, boost);
	const rarity = pickRarity(content, rng, raritiesFrom(content, floor), lean, level, legendaryWeight);
	return rarity === null ? null : generateItem(content, rng, uid, level, forcedBase, rarity.id, zone, boost, legendaryWeight);
}
function generateItem(content, rng, uid, requestedLevel, forcedBase, forcedRarity, zone = null, boost = 1, legendaryWeight = 1, origin = "drop") {
	const level = origin === "restore" ? requestedLevel : Math.min(requestedLevel, content.player.xp.maxLevel);
	const lean = leanFor(content, zone, boost);
	const pickedBase = pickBase(content, rng, [...content.itemBases.values()].filter(droppable(level, false)), lean);
	const base = forcedBase === null ? pickedBase : content.itemBases.get(forcedBase) ?? null;
	const rarity = forcedRarity === null ? pickRarity(content, rng, content.rarities, lean, level, legendaryWeight) : content.rarities.find((candidate) => candidate.id === forcedRarity) ?? null;
	if (base === null || rarity === null) return null;
	const pick = settle(content, rng, level, base, rarity, forcedBase !== null, lean);
	if (pick === null) return null;
	return {
		uid,
		base: pick.base.id,
		rarity: pick.rarity.id,
		level,
		affixes: rollAffixes(content, rng, pick.base, pick.rarity, level, origin === "restore" ? 1 : pick.rarity.rollScale ?? 1, void 0, origin === "restore"),
		ledger: null
	};
}
function forgeTarget(content, zone, number) {
	const index = content.runTable.levels.indexOf(zone);
	const targets = content.runTable.forge.targets;
	return index < 0 ? null : targets[(index + number - 1) % targets.length] ?? null;
}
function forgeSignature(content, clear) {
	return clear.number % content.runTable.forge.guarantee === 0 || clear.total > 0 && clear.standing === clear.total;
}
function forgeItem(content, rng, uid, requestedLevel, clear) {
	const level = Math.min(requestedLevel, content.player.xp.maxLevel);
	const target = forgeTarget(content, clear.zone, clear.number);
	const rarity = content.rarities.find((entry) => entry.id === content.runTable.forge.rarity);
	if (target === null || rarity === void 0) return null;
	const bases = [...content.itemBases.values()].filter(droppable(level, false)).filter((base) => base.slot === target.slot);
	const best = Math.max(...bases.map((base) => base.minLevel));
	const base = pickBase(content, rng, bases.filter((entry) => entry.minLevel === best), null);
	if (base === null) return null;
	return {
		uid,
		base: base.id,
		rarity: rarity.id,
		level,
		affixes: rollAffixes(content, rng, base, rarity, level, rarity.rollScale ?? 1, forgeSignature(content, clear) ? target.stat : void 0),
		ledger: null
	};
}
function rollLeaned(content, rng, uid, level, plan, boost, legendaryWeight = 1) {
	if (plan.forge !== void 0) return forgeItem(content, rng, uid, level, plan.forge);
	if (plan.rarity === null && plan.floor !== null) return generateAtLeast(content, rng, uid, level, plan.base, plan.floor, plan.zone, boost, legendaryWeight);
	return generateItem(content, rng, uid, level, plan.base, plan.rarity, plan.zone, boost, legendaryWeight);
}
function rollItem(content, rng, uid, level, plan) {
	return rollLeaned(content, rng, uid, level, plan, 1);
}
function rarityRank(content, rarityId) {
	return content.rarities.findIndex((rarity) => rarity.id === rarityId);
}
function itemCategoryOrder(content, item) {
	const base = baseOf(content, item);
	if (base === null) return ITEM_SLOTS.length + 2;
	if (base.slot !== null) {
		const slotIndex = ITEM_SLOTS.indexOf(base.slot);
		if (slotIndex >= 0) return slotIndex;
	}
	if (base.story) return ITEM_SLOTS.length + 1;
	if (base.use !== null) return ITEM_SLOTS.length;
	return ITEM_SLOTS.length + 2;
}
function compareItems(content, first, second) {
	const rankDiff = rarityRank(content, second.rarity) - rarityRank(content, first.rarity);
	if (rankDiff !== 0) return rankDiff;
	const categoryDiff = itemCategoryOrder(content, first) - itemCategoryOrder(content, second);
	if (categoryDiff !== 0) return categoryDiff;
	const levelDiff = second.level - first.level;
	if (levelDiff !== 0) return levelDiff;
	const firstName = baseOf(content, first)?.name ?? first.base;
	const secondName = baseOf(content, second)?.name ?? second.base;
	if (firstName !== secondName) return firstName < secondName ? -1 : 1;
	return first.uid - second.uid;
}
function sortItemSlots(content, slots) {
	const filled = slots.filter((item) => item !== null).toSorted((a, b) => compareItems(content, a, b));
	return Array.from({ length: slots.length }, (_, index) => filled[index] ?? null);
}
// sim/company.ts
var COMPANY_SLOTS = [
	"weapon",
	"head",
	"chest",
	"legs",
	"feet"
];
var COMPANY_STORED = [...COMPANY_SLOTS, "charm"];
var COMPANY_LIMITS = {
	level: 30,
	baseXp: 80,
	stepXp: 40,
	finish: .25,
	damageStep: .01,
	itemBase: .02,
	itemStep: .001,
	rarityStep: .005,
	itemCap: .08,
	inheritance: .25,
	flatRate: .001,
	damageCap: .15,
	speedCap: .2,
	critCap: .1
};
function companyKnown(content, player) {
	if (player.company.some((member) => member.xp > 0 || Object.values(member.gear).some((item) => item !== null))) return true;
	return player.learned.some((id) => {
		const skill = content.skills.get(id);
		return skill !== void 0 && skill.delivery.type === "summon" && skill.delivery.companyHome !== void 0;
	});
}
function companyCopy(source = []) {
	return COMPANY_CAST.map((member) => {
		const saved = source.find((entry) => entry.id === member.id);
		const memory = readEchoMemory(saved?.memory);
		const copy = {
			id: member.id,
			gear: { ...saved?.gear ?? emptyEquipment() },
			xp: saved?.xp ?? 0,
			kills: saved?.kills ?? 0,
			damage: saved?.damage ?? 0
		};
		if (memory !== void 0) copy.memory = memory;
		const team = readTeam(saved?.team, member.id);
		if (team !== void 0) copy.team = team;
		return copy;
	});
}
function threshold(level) {
	return (level - 1) * (COMPANY_LIMITS.baseXp + (level - 2) * COMPANY_LIMITS.stepXp / 2);
}
var COMPANY_MAX_XP = threshold(COMPANY_LIMITS.level);
function companyStats(content, member) {
	const cap = COMPANY_LIMITS;
	let level = 1;
	while (level < cap.level && member.xp >= threshold(level + 1)) level += 1;
	let damage = (level - 1) * cap.damageStep;
	let bonus = 0;
	let speed = 0;
	let crit = 0;
	for (const slot of COMPANY_SLOTS) {
		const item = member.gear[slot];
		if (item === null) continue;
		damage += Math.min(cap.itemCap, cap.itemBase + item.level * cap.itemStep + rarityRank(content, item.rarity) * cap.rarityStep);
		for (const mod of itemMods(content, item)) {
			const value = Math.max(0, mod.value);
			if (mod.stat === "damagePercent") bonus += value * cap.inheritance;
			if (mod.stat === "damageMin" || mod.stat === "damageMax") bonus += value * cap.flatRate;
			if (mod.stat === "attackSpeed") speed += value * cap.inheritance;
			if (mod.stat === "critChance") crit += value * cap.inheritance;
		}
	}
	return {
		level,
		progress: member.xp - threshold(level),
		needed: level === cap.level ? 0 : threshold(level + 1) - threshold(level),
		damage: damage + Math.min(cap.damageCap, bonus),
		speed: Math.min(cap.speedCap, speed),
		crit: Math.min(cap.critCap, crit)
	};
}
function companySlot(content, item, stored = false) {
	const slot = slotOf(content, item);
	return slot !== null && (stored ? COMPANY_STORED : COMPANY_SLOTS).includes(slot) && !isStoryItem(content, item) && !isUnidentified(item) ? slot : null;
}
function changeCompanyGear(world, command, player = world.player) {
	const member = player.company[command.member];
	if (member === void 0 || !player.alive) return;
	if (world.setAside !== null) {
		world.events.push({
			type: "notice",
			reason: "duel_gear",
			hero: player.id
		});
		return;
	}
	if (command.action === "wear") {
		const index = player.inventory.findIndex((item) => item?.uid === command.uid);
		const item = player.inventory[index] ?? null;
		if (item === null) return;
		const slot = companySlot(world.content, item);
		if (slot === null) return;
		player.inventory[index] = member.gear[slot];
		member.gear[slot] = item;
	} else {
		const slot = COMPANY_STORED.find((key) => member.gear[key]?.uid === command.uid);
		if (slot === void 0) return;
		const free = player.inventory.indexOf(null);
		if (free < 0) {
			world.events.push({
				type: "notice",
				reason: "inventory_full",
				hero: player.id
			});
			return;
		}
		player.inventory[free] = member.gear[slot];
		member.gear[slot] = null;
	}
	world.events.push({ type: "character_changed" });
}
var credit = /* @__PURE__ */ new WeakMap();
function companyHit(target, member, dealt) {
	if (dealt <= 0) return;
	const score = credit.get(target) ?? {
		hits: /* @__PURE__ */ new Map(),
		finisher: null
	};
	score.hits.set(member, (score.hits.get(member) ?? 0) + dealt);
	member.damage += dealt;
	if (target.life <= 0) score.finisher = member;
	credit.set(target, score);
}
function rewardCompany(target, hero, xp) {
	const score = credit.get(target);
	if (score === void 0) return;
	for (const member of hero.company) {
		const damage = score.hits.get(member) ?? 0;
		if (damage <= 0) continue;
		const finished = member === score.finisher;
		teamVictory(target, hero, member);
		finishEncounter(target, hero, member, finished);
		if (finished) member.kills += 1;
		const share = Math.min(1, damage / Math.max(1, target.maxLife) + (finished ? COMPANY_LIMITS.finish : 0));
		member.xp = Math.min(COMPANY_MAX_XP, member.xp + Math.round(xp * share));
	}
}
// sim/content/regions.ts
var PREFIX = "expedition_";
function missingRegion(content, save) {
	const absent = (id) => typeof id === "string" && id.startsWith(PREFIX) && !content.zones.has(id);
	const visited = save["visited"];
	const quests = save["quests"];
	return absent(save["zone"]) || Array.isArray(visited) && visited.some(absent) || isFields(quests) && Object.keys(quests).some((id) => id.startsWith(PREFIX) && !content.quests.has(id));
}
function withRegions(base, value) {
	const regions = items(value, "regions");
	if (regions.length === 0) return base;
	const world = fields(base.world, "world");
	let acts = items(world["acts"], "world.acts");
	const zones = [...base.zones];
	const monsters = [...items(base.monsters, "monsters")];
	const quests = [...items(base.quests, "quests")];
	for (const [index, entry] of regions.entries()) {
		const where = `regions[${index}]`;
		const region = fields(entry, where);
		const host = text(region, "host", where);
		const at = base.zones.findIndex((zone) => isFields(zone) && zone["id"] === host);
		if (at < 0) throw new ContentError(where, `unknown host ${host}`);
		const parent = fields(zones[at], host);
		const zone = fields(region["zone"], where);
		const id = text(zone, "id", where);
		const quest = fields(region["quest"], where);
		const exit = fields(region["exit"], where);
		if (!id.startsWith(PREFIX) || quest["id"] !== id || exit["to"] !== id) throw new ContentError(where, "expected matching expedition_ zone, quest and exit destination");
		const exits = items(parent["exits"], host);
		if (exits.some((door) => isFields(door) && door["id"] === exit["id"])) throw new ContentError(where, "duplicate host exit");
		zones[at] = {
			...parent,
			exits: [...exits, exit],
			props: [...items(parent["props"], host), ...items(region["props"], where)]
		};
		const place = fields(region["place"], where);
		acts = acts.map((entryValue) => {
			const act = fields(entryValue, "act");
			const atlas = fields(act["atlas"], "atlas");
			const places = items(atlas["places"], "atlas.places");
			const anchor = places.find((spot) => isFields(spot) && spot["zone"] === host);
			if (!isFields(anchor)) return act;
			const spot = {
				zone: id,
				x: place["x"],
				y: place["y"],
				chain: anchor["chain"],
				when: [{
					type: "visited",
					zone: host
				}]
			};
			const road = {
				from: host,
				to: id,
				via: []
			};
			return {
				...act,
				atlas: {
					...atlas,
					places: [...places, spot],
					roads: [...items(atlas["roads"], "atlas.roads"), road]
				}
			};
		});
		for (const enemy of items(region["monsters"] ?? [], where)) {
			const monster = fields(enemy, where);
			if (!text(monster, "id", where).startsWith(id + "_")) throw new ContentError(where, "expected a regional monster ID");
			monsters.push(monster);
		}
		zones.push(zone);
		quests.push(quest);
	}
	return {
		...base,
		zones,
		quests,
		monsters,
		world: {
			...world,
			acts
		}
	};
}
function regionSources(value) {
	const sources = /* @__PURE__ */ new Map();
	for (const entry of items(value, "regions")) {
		const region = fields(entry, "region");
		const zone = fields(region["zone"], "region.zone");
		sources.set(text(zone, "id", "region.zone"), text(region, "host", "region"));
	}
	return sources;
}
// sim/content/withheld.ts
function heldBack(content, requires) {
	return requires.some((condition) => condition.type === "flag" && !condition.not && content.world.withheld.includes(condition.flag));
}
function reachable(content, roots, holding) {
	const found = new Set(roots.filter((id) => content.zones.has(id)));
	const queue = [...found];
	while (queue.length > 0) {
		const from = queue.pop();
		if (from === void 0) break;
		for (const exit of content.zones.get(from)?.exits ?? []) {
			if (found.has(exit.to) || holding && heldBack(content, exit.requires)) continue;
			found.add(exit.to);
			queue.push(exit.to);
		}
	}
	return found;
}
function withheldZones(content) {
	const roots = [
		content.world.start,
		content.world.town,
		...content.world.opening === null ? [] : [content.world.opening]
	];
	const everywhere = reachable(content, roots, false);
	const open = reachable(content, roots, true);
	return new Set([...content.zones.keys()].filter((id) => everywhere.has(id) && !open.has(id)));
}
// sim/mage-looks.ts
var MAGE_RIG = "hero_mage";
var MAGE_LOOKS = [
	{
		id: "serena",
		label: key("Serena")
	},
	{
		id: "ember",
		label: key("Ember")
	},
	{
		id: "frostveil",
		label: key("Frostveil")
	},
	{
		id: "briarwatch",
		label: key("Briarwatch")
	},
	{
		id: "crimson-vow",
		label: key("Crimson Vow")
	},
	{
		id: "tideglass",
		label: key("Tideglass")
	},
	{
		id: "ash-rose",
		label: key("Ash Rose")
	},
	{
		id: "gilded-dusk",
		label: key("Gilded Dusk")
	},
	{
		id: "obsidian",
		label: key("Obsidian")
	}
];
function findMageLook(value) {
	return MAGE_LOOKS.find((look) => look.id === value);
}
function mageLook(value) {
	return findMageLook(value) ?? MAGE_LOOKS[0];
}
function stepMageLook(value, change) {
	return MAGE_LOOKS[(MAGE_LOOKS.indexOf(mageLook(value)) + change + MAGE_LOOKS.length) % MAGE_LOOKS.length]?.id ?? MAGE_LOOKS[0].id;
}
// sim/appearance.ts
var BODY_PARTS = [
	"shoulders",
	"chest",
	"waist",
	"hips",
	"arms",
	"legs"
];
var DEFAULT_PROPORTIONS = {
	shoulders: 50,
	chest: 50,
	waist: 50,
	hips: 50,
	arms: 50,
	legs: 50
};
var LEGACY_SHARE = {
	shoulders: .55,
	chest: .35,
	waist: .9,
	hips: .7,
	arms: .45,
	legs: .65
};
var DEFAULT_APPEARANCE = {
	physique: 50,
	hairStyle: 0,
	skinTone: 0,
	hairColor: 0,
	eyeColor: 0
};
var CREATOR_HAIR = {
	man: [
		{
			id: "hair_cropped",
			label: key("Cropped")
		},
		{
			id: "hair_man_half_tie",
			label: key("Half Tie")
		},
		{
			id: "hair_man_quiff",
			label: key("Swept Quiff")
		},
		{
			id: "hair_man_low_tie",
			label: key("Low Tie")
		},
		{
			id: "hair_man_long",
			label: key("Long Sweep")
		}
	],
	woman: [
		{
			id: "long",
			label: key("Long")
		},
		{
			id: "MageHairSwept",
			label: key("Swept")
		},
		{
			id: "MageHairCollar",
			label: key("Collar")
		}
	]
};
var CREATOR_BEARD = [
	{
		id: "beard_stubble",
		label: key("Stubble")
	},
	{
		id: "beard_short",
		label: key("Short Beard")
	},
	{
		id: "beard_full",
		label: key("Full Beard")
	}
];
var APPEARANCE_LIMITS = {
	physique: 100,
	skinTone: 5,
	hairColor: 5,
	eyeColor: 5
};
function plainHero(hero) {
	return hero === "man" || hero === "woman";
}
/** Heroes selectable at character creation (苍蓝大陆 4职业全开; wight forms were oath-only upstream). */
function starterHero(hero) {
	return hero === "man" || hero === "woman" || hero === "wight_man" || hero === "wight_woman";
}
function choice(value, max) {
	return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= max ? value : 0;
}
function proportion(value, fallback = 50) {
	return typeof value === "number" && Number.isFinite(value) ? Math.min(100, Math.max(0, Math.round(value))) : fallback;
}
function bodyProportions(appearance) {
	if (appearance?.proportions !== void 0) return appearance.proportions;
	const offset = proportion(appearance?.physique) - 50;
	if (offset === 0) return DEFAULT_PROPORTIONS;
	return {
		shoulders: proportion(50 + offset * LEGACY_SHARE.shoulders),
		chest: proportion(50 + offset * LEGACY_SHARE.chest),
		waist: proportion(50 + offset * LEGACY_SHARE.waist),
		hips: proportion(50 + offset * LEGACY_SHARE.hips),
		arms: proportion(50 + offset * LEGACY_SHARE.arms),
		legs: proportion(50 + offset * LEGACY_SHARE.legs)
	};
}
function readProportions(value) {
	if (!isFields(value)) return void 0;
	return {
		shoulders: proportion(value["shoulders"]),
		chest: proportion(value["chest"]),
		waist: proportion(value["waist"]),
		hips: proportion(value["hips"]),
		arms: proportion(value["arms"]),
		legs: proportion(value["legs"])
	};
}
function readAppearance(value, frame) {
	if (!isFields(value)) return void 0;
	const proportions = readProportions(value["proportions"]);
	const beardStyle = frame === "man" ? choice(value["beardStyle"], CREATOR_BEARD.length) : 0;
	const mage = frame === "woman" ? findMageLook(value["mageLook"])?.id : void 0;
	return {
		physique: proportion(value["physique"]),
		...proportions === void 0 ? {} : { proportions },
		hairStyle: choice(value["hairStyle"], CREATOR_HAIR[frame].length),
		...beardStyle === 0 ? {} : { beardStyle },
		skinTone: choice(value["skinTone"], APPEARANCE_LIMITS.skinTone),
		hairColor: choice(value["hairColor"], APPEARANCE_LIMITS.hairColor),
		eyeColor: choice(value["eyeColor"], APPEARANCE_LIMITS.eyeColor),
		...mage === void 0 ? {} : {
			mageLook: mage,
			...value["mageMotion"] === true ? { mageMotion: true } : {}
		}
	};
}
// sim/save-renamed.ts
function renamedList(renames, value) {
	if (!Array.isArray(value)) return value;
	return value.map((entry) => typeof entry === "string" ? renames.get(entry) ?? entry : entry);
}
// sim/hero.ts
var HERO = { size: 1 };
function heroOf(content, id) {
	return content.player.heroes.find((hero) => hero.id === id) ?? content.player.hero;
}
function heroRig(content, id) {
	return heroOf(content, id).rig;
}
function heroOpen(player) {
	return player.level <= 1 && player.xp <= 0 && player.equipped.weapon === null;
}
function sameLook(standing, wanted) {
	return standing !== void 0 && JSON.stringify(standing) === JSON.stringify(wanted);
}
function chooseHero(world, id, appearance) {
	const wanted = world.content.player.heroes.find((hero) => hero.id === id);
	if (!starterHero(world.player.hero) || !starterHero(id) || wanted === void 0 || !heroOpen(world.player)) return false;
	const player = world.player;
	const chosen = plainHero(wanted.id) ? readAppearance(appearance, wanted.id) : void 0;
	if (player.hero === wanted.id && chosen === void 0) return true;
	if (player.hero !== wanted.id) delete player.appearance;
	player.hero = wanted.id;
	if (chosen !== void 0 && !sameLook(player.appearance, chosen)) player.appearance = chosen;
	world.events.push({ type: "character_changed" });
	return true;
}
function chooseAhead(world, commands) {
	let chose = false;
	for (const command of commands) if (command.type === "hero" && chooseHero(world, command.hero, command.appearance)) chose = true;
	return chose;
}
function heroFind(content, id) {
	const opening = content.world.opening;
	const encounters = (opening === null ? void 0 : content.zones.get(opening))?.void?.encounters ?? [];
	for (const met of encounters) {
		if (met.find.type !== "item" || !met.find.equip) continue;
		if (met.when.some((condition) => condition.type === "hero" && !condition.not && condition.is === id)) return met.find.item;
	}
	return null;
}
// sim/stacks.ts
function stackSize(content, item) {
	return baseOf(content, item)?.stack ?? 1;
}
function countOf(item) {
	return item.count ?? 1;
}
function withCount(item, count) {
	const known = {
		uid: item.uid,
		base: item.base,
		rarity: item.rarity,
		level: item.level,
		affixes: item.affixes,
		ledger: item.ledger,
		...item.pendingTicket === void 0 ? {} : { pendingTicket: item.pendingTicket }
	};
	const plain = item.unidentified === true ? {
		...known,
		unidentified: true
	} : known;
	return count === 1 ? plain : {
		...plain,
		count
	};
}
function stacksWith(content, held, item) {
	return held.base === item.base && held.rarity === item.rarity && held.affixes.length === 0 && item.affixes.length === 0 && held.ledger === null && item.ledger === null && held.pendingTicket === void 0 && item.pendingTicket === void 0 && stackSize(content, item) > 1;
}
function readCount(content, item, value) {
	const size = stackSize(content, item);
	return withCount(item, Math.min(size, Math.max(1, typeof value === "number" && Number.isFinite(value) ? Math.floor(value) : 1)));
}
function roomFor$1(content, list, item) {
	const size = stackSize(content, item);
	let room = 0;
	for (const held of list) if (held === null) room += size;
	else if (stacksWith(content, held, item)) room += Math.max(0, size - countOf(held));
	return room;
}
function fits(content, list, item) {
	return roomFor$1(content, list, item) >= countOf(item);
}
function topUp(content, list, item, before) {
	const size = stackSize(content, item);
	let left = countOf(item);
	for (let index = 0; index < before && left > 0; index += 1) {
		const held = list[index] ?? null;
		if (held === null || !stacksWith(content, held, item)) continue;
		const taken = Math.min(left, size - countOf(held));
		if (taken <= 0) continue;
		list[index] = withCount(held, countOf(held) + taken);
		left -= taken;
	}
	return left;
}
function placeIn(content, list, item) {
	const left = topUp(content, list, item, list.length);
	if (left === 0) return null;
	const rest = withCount(item, left);
	const free = list.indexOf(null);
	if (free < 0) return rest;
	list[free] = rest;
	return null;
}
function placeAt(content, from, fromIndex, to, toIndex) {
	const item = from[fromIndex] ?? null;
	if (item === null || toIndex < 0 || toIndex >= to.length || from === to && fromIndex === toIndex) return false;
	const there = to[toIndex] ?? null;
	const taken = there === null || !stacksWith(content, there, item) ? 0 : Math.min(countOf(item), stackSize(content, there) - countOf(there));
	if (there !== null && taken > 0) {
		to[toIndex] = withCount(there, countOf(there) + taken);
		from[fromIndex] = taken === countOf(item) ? null : withCount(item, countOf(item) - taken);
	} else {
		to[toIndex] = item;
		from[fromIndex] = there;
	}
	return true;
}
function moveStack(content, from, index, to) {
	const item = from[index] ?? null;
	if (item === null) return false;
	const rest = placeIn(content, to, item);
	if (rest !== null && countOf(rest) === countOf(item)) return false;
	from[index] = rest;
	restack(content, from);
	restack(content, to);
	return true;
}
function smallestLike(content, list, index, item) {
	let best = index;
	let fewest = countOf(item);
	list.forEach((held, at) => {
		if (held === null || at === index || !stacksWith(content, held, item) || countOf(held) >= fewest) return;
		best = at;
		fewest = countOf(held);
	});
	return best;
}
function takeOne(content, list, index) {
	const item = list[index] ?? null;
	if (item === null) return null;
	const from = smallestLike(content, list, index, item);
	const taken = list[from] ?? item;
	const count = countOf(taken);
	list[from] = count > 1 ? withCount(taken, count - 1) : null;
	restack(content, list);
	return withCount(taken, 1);
}
function restack(content, list) {
	list.forEach((item, index) => {
		if (item === null || stackSize(content, item) <= 1) return;
		const left = topUp(content, list, item, index);
		list[index] = left === 0 ? null : withCount(item, left);
	});
}
// sim/world/chatter.ts
function freshPools(world, speaker, pools) {
	const last = world.lastSaid[speaker];
	const kept = pools.map((pool) => pool.filter((id) => id !== last)).filter((pool) => pool.length > 0);
	return kept.length > 0 ? kept : pools.filter((pool) => pool.length > 0);
}
function pickLine(world, speaker, pools) {
	const fresh = freshPools(world, speaker, pools);
	const pool = fresh[fresh.length > 1 ? world.rng.int(0, fresh.length - 1) : 0];
	const lineId = pool === void 0 ? void 0 : pool[pool.length > 1 ? world.rng.int(0, pool.length - 1) : 0];
	const line = lineId === void 0 ? void 0 : world.content.lines.get(lineId);
	if (line === void 0) return null;
	world.lastSaid[speaker] = line.id;
	return line;
}
// sim/world/shore.ts
function metresInland(world) {
	const shore = world.shore;
	if (shore === null) return null;
	return (world.player.pos.x - shore.at.x) * shore.facing.x + (world.player.pos.z - shore.at.z) * shore.facing.z;
}
function shoreDepth(world) {
	const into = metresInland(world);
	const rules = world.zone.void?.shore ?? null;
	if (into === null || rules === null) return 0;
	return Math.min(1, Math.max(0, into / rules.thin));
}
function fromShore(shore, point) {
	return {
		x: shore.at.x + shore.facing.z * point.x + shore.facing.x * point.z,
		z: shore.at.z - shore.facing.x * point.x + shore.facing.z * point.z
	};
}
// sim/world/vault-state.ts
function zoneVault(zone) {
	return zone.props.find((prop) => prop.vault !== void 0)?.vault ?? null;
}
function asksFor(when, flag) {
	return when.some((entry) => entry.type === "flag" && entry.flag === flag && !entry.not);
}
function searchFor(world, seal) {
	for (const quest of world.content.quests.values()) {
		const step = quest.objectives.findIndex((objective) => asksFor(objective.when, seal));
		if (step >= 0) return {
			quest,
			step
		};
	}
	return null;
}
function noteLiesHere(zone, quest) {
	return zone.props.some((prop) => prop.discovery !== void 0 && asksFor(quest.when, prop.discovery.flag));
}
function vaultState(world, vault, hero = world.player) {
	if (hero.flags[vault.seal] === "yes") return "open";
	const search = searchFor(world, vault.seal);
	if (search === null) return "ready";
	const reached = hero.quests[search.quest.id];
	if (reached === void 0) return noteLiesHere(world.zone, search.quest) ? "here" : "elsewhere";
	return reached < search.step ? "twin" : "ready";
}
// sim/world/conditions.ts
function questState(world, questId, hero = world.player) {
	const quest = world.content.quests.get(questId);
	const index = hero.quests[questId];
	if (quest === void 0 || index === void 0) return "locked";
	return index >= quest.objectives.length ? "done" : "active";
}
function objectiveState(world, questId, objectiveId, hero = world.player) {
	const quest = world.content.quests.get(questId);
	const index = hero.quests[questId];
	const position = quest?.objectives.findIndex((objective) => objective.id === objectiveId) ?? -1;
	if (index === void 0 || position < 0 || index < position) return "pending";
	return index === position ? "current" : "done";
}
function defeated(world, monsterId, hero = world.player) {
	const flag = world.content.monsters.get(monsterId)?.boss?.firstKill?.flag;
	return flag !== void 0 && hero.flags[flag] !== void 0;
}
function restraintOf(world, hero = world.player) {
	const marks = world.content.world.restraint.filter((mark) => mark.when.every((condition) => holds$2(world, condition, hero))).length;
	return hero.tally.restraint + marks;
}
function freeBagSlots(hero) {
	return hero.inventory.filter((item) => item === null).length;
}
function unidentifiedInBag(hero) {
	return hero.inventory.filter((item) => item !== null && isUnidentified(item)).length;
}
function holds$2(world, condition, hero = world.player) {
	let held;
	switch (condition.type) {
		case "quest":
			held = questState(world, condition.quest, hero) === condition.is;
			break;
		case "objective":
			held = objectiveState(world, condition.quest, condition.objective, hero) === condition.is;
			break;
		case "flag":
			held = condition.is === null ? hero.flags[condition.flag] !== void 0 : hero.flags[condition.flag] === condition.is;
			break;
		case "shore":
			held = shoreDepth(world) >= condition.depth;
			break;
		case "hero":
			held = hero.hero === condition.is;
			break;
		case "level":
			held = hero.level >= condition.atLeast;
			break;
		case "visited":
			held = hero.visited.includes(condition.zone);
			break;
		case "zone":
			held = world.zone.id === condition.is;
			break;
		case "heard":
			held = hero.heard.includes(condition.id);
			break;
		case "defeated":
			held = defeated(world, condition.monster, hero);
			break;
		case "restraint":
			held = restraintOf(world, hero) >= condition.atLeast;
			break;
		case "gold":
			held = hero.gold >= condition.atLeast;
			break;
		case "bag":
			held = freeBagSlots(hero) <= condition.freeAtMost;
			break;
		case "unidentified":
			held = unidentifiedInBag(hero) >= condition.atLeast;
			break;
		case "vault": {
			const vault = zoneVault(world.zone);
			held = vault !== null && (condition.form === null || condition.form === vault.form) && (condition.is === null || condition.is === vaultState(world, vault, hero));
			break;
		}
	}
	return held !== condition.not;
}
function allHold(world, conditions, hero = world.player) {
	return conditions.every((condition) => holds$2(world, condition, hero));
}
// sim/world/glitch-word.ts
function spokenLine(world, line) {
	const state = world.glitch;
	const speaker = world.content.npcs.get(line.speaker);
	if (state.wrongWord !== null && world.time > state.wrongWord) state.wrongWord = null;
	if (state.wrongWord === null || speaker === void 0) return line;
	const names = state.def.wrongWord.names.filter((name) => !speaker.name.includes(name));
	const name = names[Math.min(names.length - 1, Math.floor(state.rng.next() * names.length))];
	if (name === void 0) return line;
	state.wrongWord = null;
	world.events.push({
		type: "glitch_word",
		npc: speaker.id,
		name
	});
	return {
		...line,
		text: state.def.wrongWord.template.replace("{name}", name).replace("{line}", line.text)
	};
}
// sim/world/npc-spots.ts
var NPC_SPOTS = { apart: 1.5 };
function onePerSpot(placements) {
	const kept = [];
	for (const placed of placements) {
		if (kept.some((other) => Math.hypot(placed.x - other.x, placed.z - other.z) < NPC_SPOTS.apart)) continue;
		kept.push(placed);
	}
	return kept;
}
// sim/world/party.ts
function partyMembers(world) {
	const party = world.party;
	if (party === null) return [world.player];
	return world.heroes.filter((hero) => party.members.includes(hero.id));
}
function isMember(world, hero) {
	return partyMembers(world).includes(hero);
}
function othersStand(world, hero) {
	return partyMembers(world).some((other) => other !== hero && other.alive);
}
function carrierOf(world, hero) {
	return world.party === null ? world.player : hero;
}
function rewardedHeroes(world, at) {
	if (world.party === null) return [world.player];
	const range = world.content.world.party.range;
	return partyMembers(world).filter((hero) => hero.alive && distance(hero.pos, at) <= range);
}
function besideFirst(world) {
	return rewardedHeroes(world, world.player.pos).map((hero) => hero.id);
}
function partyXpTimes(rules, sharing) {
	return 1 + rules.xpPerMember * Math.max(0, sharing - 1);
}
function partyLifeTimes(world) {
	if (world.party === null) return 1;
	return 1 + world.content.world.party.lifePerMember * Math.max(0, partyMembers(world).length - 1);
}
function lootOwner(world, hero) {
	return world.party === null ? null : hero.id;
}
// sim/world/dialogue.ts
var DIALOGUE = {
	reach: 2.6,
	retold: "+"
};
function present$2(world) {
	return onePerSpot(world.zone.npcs.filter((placed) => world.content.npcs.has(placed.npc) && allHold(world, placed.when)));
}
function npcAt(world, placed) {
	const def = world.content.npcs.get(placed.npc);
	if (def === void 0) return null;
	const facing = placed.facingDegrees * DEGREES_TO_RADIANS;
	const routine = placed.routine === void 0 ? null : {
		def: placed.routine,
		stop: 0,
		remaining: null,
		action: null
	};
	const npc = {
		id: world.nextId,
		def,
		placement: placed,
		routine,
		pos: {
			x: placed.x,
			z: placed.z
		},
		homeFacing: facing,
		facing,
		motion: "still",
		gait: 0,
		route: [],
		pace: 0,
		fade: 1
	};
	world.nextId += 1;
	return npc;
}
function spawnNpcs(world) {
	world.porter = null;
	world.npcs = present$2(world).flatMap((placed) => {
		const npc = npcAt(world, placed);
		return npc === null ? [] : [npc];
	});
}
function findNpc(world, npcId) {
	return world.npcs.find((npc) => npc.id === npcId) ?? null;
}
function talkable(world, npcId) {
	const npc = findNpc(world, npcId);
	return npc === null || isLeaving(world, npc) ? null : npc;
}
function nextTalk(world, def) {
	return def.talks.find((talk) => allHold(world, talk.when) && (!talk.once || !world.player.heard.includes(talk.id))) ?? null;
}
function hasNews(world, def) {
	return nextTalk(world, def)?.once ?? false;
}
function replayable(world, def) {
	return def.talks.filter((talk) => talk.once && world.player.heard.includes(talk.id) && allHold(world, talk.when));
}
function canReplay(world) {
	const dialogue = world.dialogue;
	return dialogue !== null && !dialogue.replay && !dialogue.talk.once && replayable(world, dialogue.npc).length > 0;
}
function retold(talks) {
	return {
		id: talks.map((talk) => talk.id).join(DIALOGUE.retold),
		once: false,
		pick: false,
		when: [],
		lines: talks.flatMap((talk) => talk.lines)
	};
}
function chatter(world, def) {
	return def.talks.filter((own) => own.pick && allHold(world, own.when)).map((own) => own.lines);
}
function picked(world, def, talk) {
	const line = pickLine(world, def.id, chatter(world, def));
	return line === null ? talk : {
		...talk,
		lines: [line.id]
	};
}
function say(world, dialogue) {
	const line = world.content.lines.get(dialogue.talk.lines[dialogue.index] ?? "");
	if (line === void 0) return;
	world.events.push({
		type: "dialogue_line",
		npcId: dialogue.npcId,
		npc: dialogue.npc.id,
		talk: dialogue.talk.id,
		line: spokenLine(world, line),
		index: dialogue.index,
		last: dialogue.index === dialogue.talk.lines.length - 1
	});
}
function closeDialogue(world, finished) {
	const dialogue = world.dialogue;
	if (dialogue === null) return;
	world.dialogue = null;
	const npc = findNpc(world, dialogue.npcId);
	if (npc !== null) npc.facing = npc.homeFacing;
	if (finished && dialogue.talk.once && !world.player.heard.includes(dialogue.talk.id)) world.player.heard.push(dialogue.talk.id);
	world.events.push({
		type: "dialogue_closed",
		npcId: dialogue.npcId,
		npc: dialogue.npc.id,
		talk: dialogue.talk.id,
		finished,
		replay: dialogue.replay,
		heroes: besideFirst(world)
	});
}
function openDialogue(world, npc) {
	closeDialogue(world, false);
	const fresh = nextTalk(world, npc.def);
	const again = fresh === null ? replayable(world, npc.def) : [];
	const told = fresh ?? (again.length > 0 ? retold(again) : null);
	const talk = told !== null && told.pick ? picked(world, npc.def, told) : told;
	if (talk === null) return;
	const toward = {
		x: world.player.pos.x - npc.pos.x,
		z: world.player.pos.z - npc.pos.z
	};
	if (Math.hypot(toward.x, toward.z) > .001) {
		npc.facing = facingOf(toward);
		world.player.facing = facingOf({
			x: -toward.x,
			z: -toward.z
		});
	}
	world.dialogue = {
		npcId: npc.id,
		npc: npc.def,
		talk,
		replay: fresh === null,
		index: 0,
		furthest: 0
	};
	say(world, world.dialogue);
}
function replayDialogue(world) {
	const dialogue = world.dialogue;
	if (dialogue === null || !canReplay(world)) return;
	world.dialogue = {
		npcId: dialogue.npcId,
		npc: dialogue.npc,
		talk: retold(replayable(world, dialogue.npc)),
		replay: true,
		index: 0,
		furthest: 0
	};
	say(world, world.dialogue);
}
function jumpDialogue(world, index) {
	const dialogue = world.dialogue;
	if (dialogue === null || !Number.isInteger(index) || index < 0 || index >= dialogue.talk.lines.length) return;
	dialogue.index = index;
	dialogue.furthest = Math.max(dialogue.furthest, index);
	say(world, dialogue);
}
function dismissDialogue(world) {
	const dialogue = world.dialogue;
	if (dialogue === null) return;
	closeDialogue(world, dialogue.furthest >= dialogue.talk.lines.length - 1);
}
function advanceDialogue(world) {
	const dialogue = world.dialogue;
	if (dialogue === null) return;
	if (dialogue.index + 1 >= dialogue.talk.lines.length) {
		closeDialogue(world, true);
		return;
	}
	dialogue.index += 1;
	dialogue.furthest = Math.max(dialogue.furthest, dialogue.index);
	say(world, dialogue);
}
function refreshNpcs(world) {
	const wanted = present$2(world);
	const staging = world.scene?.placement ?? null;
	const staged = world.npcs.filter((npc) => npc.placement === staging || npc === world.porter);
	const staying = world.npcs.filter((npc) => wanted.includes(npc.placement));
	const leaving = world.npcs.filter((npc) => npc.placement !== staging && !wanted.includes(npc.placement) && npc.placement.leave > 0 && npc.fade > 0);
	if (staying.length + staged.length + leaving.length === world.npcs.length && staying.length === wanted.length) return;
	if (world.dialogue !== null && ![...staying, ...staged].some((npc) => npc.id === world.dialogue?.npcId)) closeDialogue(world, false);
	const arriving = wanted.filter((placed) => !staying.some((npc) => npc.placement === placed)).flatMap((placed) => {
		const npc = npcAt(world, placed);
		return npc === null ? [] : [npc];
	});
	world.npcs = [
		...staying,
		...arriving,
		...staged,
		...leaving
	];
}
function isLeaving(world, npc) {
	return npc.placement.leave > 0 && npc.placement !== world.scene?.placement && !allHold(world, npc.placement.when);
}
function easeLeaving(world, dt) {
	let gone = false;
	for (const npc of world.npcs) {
		if (!isLeaving(world, npc)) {
			if (npc.placement.leave > 0 && npc.placement !== world.scene?.placement) npc.fade = 1;
			continue;
		}
		npc.fade = Math.max(0, npc.fade - dt / npc.placement.leave);
		if (npc.fade === 0) gone = true;
	}
	if (gone) world.npcs = world.npcs.filter((npc) => !isLeaving(world, npc) || npc.fade > 0);
}
// sim/world/flask-tiers.ts
function baseFlask(content, id) {
	return content.flasks.find((def) => def.id === id) ?? null;
}
function clampTier(base, tier) {
	return Number.isInteger(tier) ? Math.max(0, Math.min(base.tiers.length, tier)) : 0;
}
function tieredFlask(base, tier) {
	const step = base.tiers[clampTier(base, tier) - 1];
	if (step === void 0) return base;
	return {
		...base,
		amount: step.amount,
		share: step.share,
		duration: step.duration,
		maxCharges: step.maxCharges,
		chargesPerKill: step.chargesPerKill
	};
}
function flaskOffer(base, tier, level, gold) {
	const next = base.tiers[tier];
	if (next === void 0) return {
		kind: "top",
		tier
	};
	if (level < next.level) return {
		kind: "locked",
		tier,
		next
	};
	if (gold < next.price) return {
		kind: "short",
		tier,
		next,
		missing: next.price - gold
	};
	return {
		kind: "ready",
		tier,
		next
	};
}
function offerFor(content, player, flask) {
	return flaskOffer(baseFlask(content, flask.def.id) ?? flask.def, flask.tier, player.level, player.gold);
}
function upgradeReady(content, player, flask) {
	return offerFor(content, player, flask).kind === "ready";
}
function anyUpgradeReady(content, player) {
	return player.flasks.some((flask) => upgradeReady(content, player, flask));
}
function flaskTiers(flasks) {
	return Object.fromEntries(flasks.filter((flask) => flask.tier > 0).map((flask) => [flask.def.id, flask.tier]));
}
function setFlaskTier(base, flask, tier) {
	flask.tier = clampTier(base, tier);
	flask.def = tieredFlask(base, flask.tier);
	flask.charges = flask.def.maxCharges;
}
// sim/world/trade.ts
var TRADE = { leaveSlack: 1.5 };
function itemValue(content, item) {
	const price = content.trade.price;
	const rarity = price.rarity[item.rarity] ?? 1;
	const level = 1 + price.perLevel * (item.level - 1);
	const affixes = 1 + price.perAffix * (isUnidentified(item) ? 0 : item.affixes.length);
	return Math.max(1, Math.round(price.base * rarity * level * affixes));
}
function buyPrice(content, item) {
	return itemValue(content, item) * countOf(item);
}
function sellPrice(content, item) {
	return Math.max(1, Math.floor(itemValue(content, item) * content.trade.price.sellRatio)) * countOf(item);
}
function emptyStash(content) {
	return Array.from({ length: content.trade.stashSize }, () => null);
}
function stationAt(world, index) {
	const placed = world.zone.props[index];
	if (placed === void 0) return null;
	const def = world.content.props.get(placed.prop);
	if (def === void 0 || def.service === null || !allHold(world, placed.when)) return null;
	return {
		index,
		placed,
		def,
		service: def.service
	};
}
function stationNear(world, point) {
	for (let index = 0; index < world.zone.props.length; index += 1) {
		const station = stationAt(world, index);
		if (station !== null && distance(point, station.placed) <= station.def.blockRadius + world.content.player.radius) return station;
	}
	return null;
}
function stationReach(world, station) {
	return world.content.trade.reach + station.def.blockRadius;
}
function rollStock(world) {
	const content = world.content;
	const stock = [];
	for (let index = 0; index < content.trade.stockSize; index += 1) {
		const rarity = pickWeighted(world.rng, content.trade.stockRarities);
		const item = rarity === null ? null : generateItem(content, world.rng, world.nextItemUid, world.player.level, null, rarity.rarity);
		if (item !== null) world.nextItemUid += 1;
		stock.push(item);
	}
	return stock;
}
function vendorStock(world, owner) {
	const vendor = world.vendors[owner] ?? {
		stock: [],
		buyback: [],
		stale: true
	};
	if (vendor.stale) {
		vendor.stock = rollStock(world);
		vendor.stale = false;
	}
	world.vendors[owner] = vendor;
	return vendor;
}
function open(world, kind, owner, anchor) {
	world.service = {
		kind,
		owner,
		anchor: {
			x: anchor.x,
			z: anchor.z
		}
	};
	if (kind === "vendor") vendorStock(world, owner);
}
function sayFrom(world, speaker, pools) {
	const line = pickLine(world, speaker, pools);
	if (line !== null) world.events.push({
		type: "bark",
		speaker,
		line
	});
}
function greetingPools(world, def) {
	return def.talks.filter((talk) => !talk.once && allHold(world, talk.when)).map((talk) => talk.lines);
}
function greet(world, npc) {
	sayFrom(world, npc.def.id, greetingPools(world, npc.def));
}
function meetNpc(world, npc) {
	const service = npc.def.service;
	if (service === null || hasNews(world, npc.def)) {
		openDialogue(world, npc);
		return;
	}
	const toward = {
		x: world.player.pos.x - npc.pos.x,
		z: world.player.pos.z - npc.pos.z
	};
	if (Math.hypot(toward.x, toward.z) > .001) world.player.facing = facingOf({
		x: -toward.x,
		z: -toward.z
	});
	greet(world, npc);
	open(world, service, npc.def.id, npc.pos);
}
function openStation(world, station) {
	open(world, station.service, station.def.id, station.placed);
}
function closeService(world) {
	world.service = null;
}
function notice(world, reason) {
	world.events.push({
		type: "notice",
		reason
	});
}
function changed(world) {
	world.events.push({ type: "character_changed" });
}
function receive(world, item) {
	if (!fits(world.content, world.player.inventory, item)) {
		notice(world, "inventory_full");
		return false;
	}
	placeIn(world.content, world.player.inventory, item);
	return true;
}
function pay$2(world, price) {
	if (world.player.gold < price) {
		notice(world, "no_gold");
		return false;
	}
	return true;
}
function chargeGold(world, price) {
	if (!pay$2(world, price)) return false;
	world.player.gold -= price;
	changed(world);
	return true;
}
function upgradeFlask(world, id) {
	const flask = world.player.flasks.find((entry) => entry.def.id === id);
	const base = baseFlask(world.content, id);
	if (flask === void 0 || base === null) return;
	const offer = flaskOffer(base, flask.tier, world.player.level, world.player.gold);
	switch (offer.kind) {
		case "top":
		case "locked": return;
		case "short":
		case "ready":
			if (!chargeGold(world, offer.next.price)) return;
			setFlaskTier(base, flask, offer.tier + 1);
			world.events.push({
				type: "flask_upgraded",
				flask: id,
				tier: flask.tier
			});
			return;
	}
}
function buy(world, vendor, index) {
	const item = vendor.stock[index] ?? null;
	if (item === null) return;
	const price = buyPrice(world.content, item);
	if (!pay$2(world, price) || !receive(world, item)) return;
	world.player.gold -= price;
	vendor.stock[index] = null;
	changed(world);
}
function buysBack(world, item) {
	return !isStoryItem(world.content, item) && baseOf(world.content, item)?.unsellable !== true;
}
var GOOD_SHOWN = {
	seed: 1,
	uid: 0
};
function goodItem(content, index) {
	const good = content.trade.goods[index];
	return good === void 0 ? null : generateItem(content, createRng(GOOD_SHOWN.seed), GOOD_SHOWN.uid, 1, good.base, content.rarities[0]?.id ?? null);
}
function buyGood(world, index) {
	const good = world.content.trade.goods[index];
	const common = world.content.rarities[0]?.id ?? null;
	if (good === void 0 || !pay$2(world, good.price)) return;
	const item = generateItem(world.content, world.rng, world.nextItemUid, 1, good.base, common);
	if (item === null || !receive(world, item)) return;
	world.nextItemUid += 1;
	world.player.gold -= good.price;
	changed(world);
}
function sell(world, vendor, inventoryIndex) {
	const player = world.player;
	const item = player.inventory[inventoryIndex] ?? null;
	if (item === null || !buysBack(world, item)) return;
	player.inventory[inventoryIndex] = null;
	player.gold += sellPrice(world.content, item);
	vendor.buyback = [item, ...vendor.buyback].slice(0, world.content.trade.buybackSize);
	changed(world);
}
function buyBack(world, vendor, index) {
	const item = vendor.buyback[index];
	if (item === void 0) return;
	const price = sellPrice(world.content, item);
	if (!pay$2(world, price) || !receive(world, item)) return;
	world.player.gold -= price;
	vendor.buyback = vendor.buyback.filter((_, at) => at !== index);
	changed(world);
}
function stash(world, inventoryIndex) {
	const player = world.player;
	if ((player.inventory[inventoryIndex] ?? null) === null) return;
	if (!moveStack(world.content, player.inventory, inventoryIndex, world.stash)) {
		notice(world, "stash_full");
		return;
	}
	changed(world);
}
function gearInBag(world) {
	return world.player.inventory.flatMap((item, index) => item !== null && slotOf(world.content, item) !== null && !isStoryItem(world.content, item) ? [index] : []);
}
function stashGear(world) {
	const pieces = gearInBag(world);
	let stored = 0;
	for (const index of pieces) if (moveStack(world.content, world.player.inventory, index, world.stash)) stored += 1;
	if (stored < pieces.length) notice(world, "stash_full");
	if (stored > 0) changed(world);
}
function unstash(world, index) {
	if ((world.stash[index] ?? null) === null) return;
	if (!moveStack(world.content, world.stash, index, world.player.inventory)) {
		notice(world, "inventory_full");
		return;
	}
	changed(world);
}
function sortStash(world) {
	const sorted = sortItemSlots(world.content, world.stash);
	let moved = false;
	for (let index = 0; index < sorted.length; index += 1) if (sorted[index] !== (world.stash[index] ?? null)) {
		moved = true;
		break;
	}
	if (!moved) return;
	world.stash = sorted;
	changed(world);
}
function remark(world, kind) {
	const owner = world.service?.owner;
	const def = owner === void 0 ? void 0 : world.content.npcs.get(owner);
	if (def === void 0) return;
	sayFrom(world, def.id, [def.remarks[kind] ?? []]);
}
function short(world) {
	notice(world, "no_gold");
	remark(world, "no_gold");
}
function holderOf(world, place) {
	return place === "bag" ? world.player.inventory : world.stash;
}
function reveal(world, entry) {
	const holder = holderOf(world, entry.place);
	holder[entry.index] = revealed(entry.item);
	const good = goodFind(world.content, entry.item);
	world.events.push({
		type: "item_identified",
		place: entry.place,
		index: entry.index,
		uid: entry.item.uid,
		good
	});
	return good;
}
function identifyOne(world, place, index) {
	const item = holderOf(world, place)[index] ?? null;
	if (item === null || !isUnidentified(item)) return;
	const cost = identifyCost(world.content, item);
	if (world.player.gold < cost) {
		short(world);
		return;
	}
	world.player.gold -= cost;
	if (reveal(world, {
		place,
		index,
		item,
		cost
	})) remark(world, "good_find");
	changed(world);
}
function appraiserHere(world) {
	return world.npcs.some((npc) => npc.def.service === "identify");
}
function identifyHeld(world, held) {
	if (held.length === 0) return;
	const cost = totalCost(held);
	if (world.player.gold < cost) {
		short(world);
		return;
	}
	world.player.gold -= cost;
	let good = false;
	for (const entry of held) if (reveal(world, entry)) good = true;
	if (good) remark(world, "good_find");
	changed(world);
}
function handleTrade(world, action) {
	if (action.type === "identify_bag") {
		if (world.player.alive && appraiserHere(world)) identifyHeld(world, heldUnidentified(world).filter((one) => one.place === "bag"));
		return;
	}
	const service = world.service;
	if (action.type === "close" || service === null || !world.player.alive) {
		closeService(world);
		return;
	}
	const vendor = service.kind === "vendor" ? vendorStock(world, service.owner) : null;
	switch (action.type) {
		case "buy":
			if (vendor !== null) buy(world, vendor, action.index);
			return;
		case "sell":
			if (vendor !== null) sell(world, vendor, action.inventoryIndex);
			return;
		case "sell_many":
			if (vendor !== null) for (const uid of new Set(action.uids)) {
				const index = world.player.inventory.findIndex((item) => item?.uid === uid);
				if (index >= 0) sell(world, vendor, index);
			}
			return;
		case "hire_porter":
			if (service.kind === "porter" && world.zone.npcs.some((placed) => placed.npc === world.content.trade.porter.npc) && world.porterUntil <= world.now && chargeGold(world, world.content.trade.porter.price)) world.porterUntil = world.now + world.content.trade.porter.durationMs;
			return;
		case "take_satchel": {
			if (service.kind !== "porter") return;
			const index = world.satchel.findIndex((item) => item?.uid === action.uid);
			if (index < 0) return;
			if (moveStack(world.content, world.satchel, index, world.player.inventory)) changed(world);
			else notice(world, "inventory_full");
			return;
		}
		case "buy_back":
			if (vendor !== null) buyBack(world, vendor, action.index);
			return;
		case "buy_good":
			if (vendor !== null) buyGood(world, action.index);
			return;
		case "upgrade_flask":
			if (vendor !== null) upgradeFlask(world, action.flask);
			return;
		case "stash":
			if (service.kind === "stash") stash(world, action.inventoryIndex);
			return;
		case "stash_gear":
			if (service.kind === "stash") stashGear(world);
			return;
		case "unstash":
			if (service.kind === "stash") unstash(world, action.index);
			return;
		case "stash_at":
			if (service.kind === "stash" && placeAt(world.content, world.player.inventory, action.inventoryIndex, world.stash, action.index)) changed(world);
			return;
		case "unstash_at":
			if (service.kind === "stash" && placeAt(world.content, world.stash, action.index, world.player.inventory, action.inventoryIndex)) changed(world);
			return;
		case "arrange_stash":
			if (service.kind === "stash" && placeAt(world.content, world.stash, action.from, world.stash, action.to)) changed(world);
			return;
		case "sort_stash":
			if (service.kind === "stash") sortStash(world);
			return;
		case "identify":
			if (service.kind === "identify") identifyOne(world, action.place, action.index);
			return;
		case "identify_all":
			if (service.kind === "identify") identifyHeld(world, heldUnidentified(world));
			return;
	}
}
function stepTrade(world) {
	if (world.tradeZone !== world.zone.id) {
		world.tradeZone = world.zone.id;
		for (const vendor of Object.values(world.vendors)) vendor.stale = true;
		closeService(world);
		return;
	}
	const service = world.service;
	if (service === null) return;
	if (distance(world.player.pos, service.anchor) > world.content.trade.reach + TRADE.leaveSlack || !world.player.alive || world.dialogue !== null) closeService(world);
}
// sim/save-retire.ts
function heroCanWear(content, item) {
	const base = content.itemBases.get(item.base);
	return base === void 0 || heroWears(content, base);
}
var Refund = class {
	total = 0;
	content;
	constructor(content) {
		this.content = content;
	}
	keep(item) {
		if (item === null || heroCanWear(this.content, item)) return item;
		this.total += sellPrice(this.content, item);
		return null;
	}
};
function present$1(item) {
	return item !== null;
}
function vendor(content, stock) {
	const shelf = stock.stock.map((item) => item === null || heroCanWear(content, item) ? item : null);
	const buyback = stock.buyback.filter((item) => heroCanWear(content, item));
	const changed = shelf.some((item, index) => item !== stock.stock[index]) || buyback.length !== stock.buyback.length;
	return {
		stock: shelf,
		buyback,
		stale: stock.stale || changed
	};
}
function retireUnworn(content, save) {
	const refund = new Refund(content);
	const equipped = { ...save.equipped };
	for (const slot of ITEM_SLOTS) equipped[slot] = refund.keep(equipped[slot]);
	const inventory = save.inventory.map((item) => refund.keep(item));
	const satchel = save.satchel.map((item) => refund.keep(item));
	const stash = save.stash.map((item) => refund.keep(item));
	const spilled = save.spilled.map((item) => refund.keep(item)).filter(present$1);
	const vendors = {};
	for (const [id, stock] of Object.entries(save.vendors)) vendors[id] = vendor(content, stock);
	return {
		...save,
		gold: save.gold + refund.total,
		equipped,
		inventory,
		stash,
		satchel,
		spilled,
		vendors
	};
}
// sim/weapons.ts
function groupOfKind(content, kind) {
	return content.chart.weaponGroups.find((group) => group.kinds.includes(kind)) ?? null;
}
function weaponGroup(content, id) {
	return content.chart.weaponGroups.find((group) => group.id === id) ?? null;
}
function heldGroup(content, equipped) {
	const held = equipped.weapon;
	if (held === null) return null;
	const base = content.itemBases.get(held.base);
	if (base === void 0 || base.weaponKind === null) return null;
	return groupOfKind(content, base.weaponKind)?.id ?? null;
}
function empoweredBy(skill, base) {
	return skill.empowered ?? base.empowered;
}
function empoweredMods(empowerment, held) {
	if (empowerment === null) return [];
	return held === "*" || held === empowerment.weapon ? empowerment.mods : [];
}
var WEAPON_DAMAGE_STATS = /* @__PURE__ */ new Set([
	"damagePercent",
	"damageMin",
	"damageMax",
	"critChance",
	"critMultiplier",
	"attackSpeed"
]);
function placeLive(node, held) {
	return held === "*" || node.weapon === null || node.weapon === held;
}
function liveStatMod(mod) {
	return !WEAPON_DAMAGE_STATS.has(mod.stat);
}
function placeBound(node) {
	return node.weapon !== null && node.statMods.some((mod) => !liveStatMod(mod));
}
function heldPlace(node, held) {
	if (placeLive(node, held)) return node;
	return {
		...node,
		statMods: node.statMods.filter(liveStatMod),
		stances: []
	};
}
// sim/save-arm.ts
var ARMING = {
	flagPrefix: "armed_",
	toldPrefix: "told_armed_",
	told: "yes"
};
function armedFlag(group) {
	return `${ARMING.flagPrefix}${group}`;
}
function armedWhere(value) {
	return value === "hand" || value === "bag" || value === "ground" ? value : null;
}
function toldFlag(group) {
	return `${ARMING.toldPrefix}${group}`;
}
function toldValue() {
	return ARMING.told;
}
function ownedGroups(content, owned) {
	const groups = /* @__PURE__ */ new Set();
	for (const item of owned) {
		const base = item === null ? void 0 : content.itemBases.get(item.base);
		const group = base === void 0 || base.weaponKind === null ? null : groupOfKind(content, base.weaponKind);
		if (group !== null) groups.add(group.id);
	}
	return groups;
}
function wantedGroups(content, allocated) {
	return new Set(content.skillTree.filter((node) => allocated.includes(node.id)).flatMap((node) => node.weapon === null ? [] : [node.weapon]));
}
function starterFor(content, group, uid, level) {
	return generateItem(content, createRng(uid), uid, level, group.starter, content.rarities[0]?.id ?? null);
}
function armOnce(content, holding) {
	const wanted = wantedGroups(content, holding.allocated);
	const owned = ownedGroups(content, holding.owned);
	const laid = [];
	const flags = { ...holding.flags };
	let uid = holding.nextItemUid;
	for (const group of content.chart.weaponGroups) {
		const flag = armedFlag(group.id);
		if (!wanted.has(group.id) || owned.has(group.id) || flags[flag] !== void 0) continue;
		const item = starterFor(content, group, uid, holding.level);
		if (item === null) continue;
		const where = laid.length < holding.room ? "bag" : "ground";
		laid.push(item);
		uid += 1;
		flags[flag] = where;
	}
	return {
		laid,
		flags,
		nextItemUid: uid
	};
}
// sim/tally.ts
var TALLY = { ceiling: 0xe8d4a51000 };
function emptyTally() {
	return {
		bosses: 0,
		deaths: 0,
		biggestHit: 0,
		goldLooted: 0,
		played: 0,
		moments: 0,
		restraint: 0,
		found: {}
	};
}
function tallyToSave(tally) {
	return {
		...tally,
		found: { ...tally.found }
	};
}
function copyTally(tally) {
	return {
		...tally,
		found: { ...tally.found }
	};
}
function amount(source, key) {
	const value = source[key];
	if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) return 0;
	return Math.min(value, TALLY.ceiling);
}
function whole$2(source, key) {
	return Math.floor(amount(source, key));
}
function readFound(content, value) {
	const found = {};
	if (!isFields(value)) return found;
	for (const rarity of content.rarities) {
		const counted = whole$2(value, rarity.id);
		if (counted > 0) found[rarity.id] = counted;
	}
	return found;
}
function readTally(content, value) {
	if (!isFields(value)) return tallyToSave(emptyTally());
	return {
		bosses: whole$2(value, "bosses"),
		deaths: whole$2(value, "deaths"),
		biggestHit: whole$2(value, "biggestHit"),
		goldLooted: whole$2(value, "goldLooted"),
		played: amount(value, "played"),
		moments: whole$2(value, "moments"),
		restraint: whole$2(value, "restraint"),
		found: readFound(content, value["found"])
	};
}
function countEvent(world, tally, event) {
	if (event.type === "death" && event.actorId === world.player.id) tally.deaths += 1;
	else if (event.type === "boss_defeated" && event.heroes.includes(world.player.id)) tally.bosses += 1;
	else if (event.type === "damage" && event.sourceId === world.player.id && event.targetTeam === "monster") tally.biggestHit = Math.max(tally.biggestHit, Math.floor(event.amount));
	else if (event.type === "pickup" && event.hero === world.player.id && event.ground.content.kind === "gold") tally.goldLooted += event.ground.content.amount;
	else if (event.type === "moment_ended" && event.heroes.includes(world.player.id) && event.outcome === "resolved") tally.moments += 1;
	else if (event.type === "moment_ended" && event.heroes.includes(world.player.id) && event.outcome === "played" && event.moment.chest === "closed") tally.restraint += 1;
	else if (event.type === "item_found" && event.hero === world.player.id) tally.found[event.rarity] = (tally.found[event.rarity] ?? 0) + 1;
}
function stepTally(world, dt) {
	const tally = world.player.tally;
	tally.played += dt;
	for (const event of world.events) countEvent(world, tally, event);
}
function isFurther(content, zone, best) {
	if (zone.level !== best.level) return zone.level > best.level;
	return best.id === content.world.opening && zone.id !== best.id;
}
function furthestZone(content, subject) {
	let best = null;
	for (const id of [subject.zone, ...subject.visited]) {
		const zone = content.zones.get(id);
		if (zone !== void 0 && (best === null || isFurther(content, zone, best))) best = zone;
	}
	return best === null ? content.world.start : best.id;
}
function questsDone(content, quests) {
	return [...content.quests.values()].filter((quest) => (quests[quest.id] ?? -1) >= quest.objectives.length).length;
}
function playerStats(content, subject) {
	return {
		played: subject.tally.played,
		kills: subject.kills,
		bosses: subject.tally.bosses,
		deaths: subject.tally.deaths,
		level: subject.level,
		furthest: furthestZone(content, subject),
		goldLooted: subject.tally.goldLooted,
		found: { ...subject.tally.found },
		biggestHit: subject.tally.biggestHit,
		quests: questsDone(content, subject.quests),
		moments: subject.tally.moments
	};
}
// sim/specialty.ts
function specialtyOf(content, id) {
	return content.chart.specialties.find((entry) => entry.id === id) ?? null;
}
var SPECIALTY_INDEX = /* @__PURE__ */ new WeakMap();
function specialtyIndex(content) {
	const held = SPECIALTY_INDEX.get(content);
	if (held !== void 0) return held;
	const index = /* @__PURE__ */ new Map();
	for (const node of content.skillTree) if (node.specialty !== null) index.set(node.id, node.specialty);
	SPECIALTY_INDEX.set(content, index);
	return index;
}
function specialtyAt(content, id) {
	return specialtyIndex(content).get(id) ?? null;
}
function heldInSpecialty(content, allocated, specialty) {
	return new Set(allocated.filter((id) => specialtyAt(content, id) === specialty)).size;
}
function heldSpecialties(content, allocated) {
	const held = [];
	for (const id of allocated) {
		const specialty = specialtyAt(content, id);
		if (specialty !== null && !held.includes(specialty)) held.push(specialty);
	}
	return held;
}
function closingSpecialties(content, allocated, node) {
	if (node.specialty === null) return [];
	const held = heldSpecialties(content, allocated);
	if (held.includes(node.specialty) || held.length < content.chart.specialtyLimit) return [];
	return held.flatMap((id) => {
		const found = specialtyOf(content, id);
		return found === null ? [] : [found];
	});
}
function specialtyClosed(content, allocated, node) {
	return closingSpecialties(content, allocated, node).length > 0;
}
function specialtyPlaces(content, id) {
	return content.skillTree.filter((node) => node.specialty === id);
}
function withinSpecialtyLimit(content, allocated) {
	const chosen = [];
	return allocated.filter((id) => {
		const specialty = specialtyAt(content, id);
		if (specialty === null || chosen.includes(specialty)) return true;
		if (chosen.length >= content.chart.specialtyLimit) return false;
		chosen.push(specialty);
		return true;
	});
}
function armPlaces(content, path) {
	return content.skillTree.filter((node) => node.path === path && node.specialty === null && node.common === null && node.cluster === null);
}
function opensSpecialty(content, node) {
	return node.specialty === null && content.skillTree.some((other) => other.specialty !== null && other.requires.includes(node.id));
}
function armBody(content, path) {
	return armPlaces(content, path).filter((node) => !opensSpecialty(content, node));
}
function armTip(content, path) {
	return farthestPlace(armBody(content, path));
}
function farthestPlace(places) {
	let best = null;
	for (const node of places) if (best === null || Math.hypot(node.column, node.row) > Math.hypot(best.column, best.row)) best = node;
	return best;
}
// sim/progression.ts
function xpToNextLevel(curve, level) {
	const after = curve.after;
	const further = curve.further ?? null;
	if (after === null) {
		if (further === null || level <= further.from) return Math.round(curve.base * Math.pow(curve.growth, level - 1));
		return Math.round(curve.base * Math.pow(curve.growth, further.from - 1) * Math.pow(further.growth, level - further.from));
	}
	if (level <= after.from) return Math.round(curve.base * Math.pow(curve.growth, level - 1));
	if (further === null || level <= further.from) return Math.round(curve.base * Math.pow(curve.growth, after.from - 1) * Math.pow(after.growth, level - after.from));
	return Math.round(curve.base * Math.pow(curve.growth, after.from - 1) * Math.pow(after.growth, further.from - after.from) * Math.pow(further.growth, level - further.from));
}
function xpToReach(curve, level, xp, target) {
	const goal = Math.min(target, curve.maxLevel);
	let needed = -xp;
	for (let step = level; step < goal; step += 1) needed += xpToNextLevel(curve, step);
	return level >= goal ? 0 : Math.max(0, needed);
}
function gapBand(gap, heroLevel) {
	return gap.band + Math.floor(heroLevel / gap.widenEvery);
}
function gapScale(gap, heroLevel, foeLevel) {
	if (foeLevel > heroLevel && !gap.above) return 1;
	const excess = Math.max(0, Math.abs(heroLevel - foeLevel) - gapBand(gap, heroLevel));
	if (excess === 0) return 1;
	return Math.max(gap.floor, 1 / (1 + Math.pow(excess / gap.soft, gap.power)));
}
function xpLevel(gap, heroLevel, foeLevel) {
	return gap.aboveLevels === null ? foeLevel : Math.min(foeLevel, heroLevel + gap.aboveLevels);
}
function xpReduction(gap, heroLevel, foeLevel) {
	const share = gapScale(gap, heroLevel, foeLevel);
	if (share >= 1) return null;
	return {
		side: foeLevel < heroLevel ? "below" : "above",
		share
	};
}
function applyXp(curve, level, xp, gained) {
	let nextLevel = level;
	let nextXp = xp + gained;
	while (nextLevel < curve.maxLevel && nextXp >= xpToNextLevel(curve, nextLevel)) {
		nextXp -= xpToNextLevel(curve, nextLevel);
		nextLevel += 1;
	}
	if (nextLevel >= curve.maxLevel) nextXp = Math.min(nextXp, xpToNextLevel(curve, nextLevel));
	return {
		level: nextLevel,
		xp: nextXp,
		levelsGained: nextLevel - level
	};
}
var NODES = /* @__PURE__ */ new WeakMap();
function nodeIndex(content) {
	const cached = NODES.get(content.skillTree);
	if (cached !== void 0) return cached;
	const index = /* @__PURE__ */ new Map();
	for (const node of content.skillTree) index.set(node.id, node);
	NODES.set(content.skillTree, index);
	return index;
}
function findNode(content, nodeId) {
	return nodeIndex(content).get(nodeId) ?? null;
}
function isStartingPlace(node) {
	return node.requires.length === 0;
}
var LINKS = /* @__PURE__ */ new WeakMap();
function placeLinks(content) {
	const cached = LINKS.get(content);
	if (cached !== void 0) return cached;
	const links = new Map(content.skillTree.map((node) => [node.id, []]));
	for (const node of content.skillTree) for (const other of node.requires) {
		const near = links.get(other);
		const own = links.get(node.id);
		if (near === void 0 || own === void 0) continue;
		if (!own.includes(other)) own.push(other);
		if (!near.includes(node.id)) near.push(node.id);
	}
	LINKS.set(content, links);
	return links;
}
function startingPlaces(content) {
	return content.skillTree.filter(isStartingPlace).map((node) => node.id);
}
function startsAt(content, id) {
	const node = findNode(content, id);
	return node !== null && isStartingPlace(node);
}
function holdingParts(content, allocated) {
	const links = placeLinks(content);
	const held = new Set(allocated.filter((id) => links.has(id)));
	const seen = /* @__PURE__ */ new Set();
	const parts = [];
	for (const id of allocated) {
		if (!held.has(id) || seen.has(id)) continue;
		const part = [id];
		seen.add(id);
		for (let index = 0; index < part.length; index += 1) {
			const at = part[index];
			for (const next of at === void 0 ? [] : links.get(at) ?? []) {
				if (!held.has(next) || seen.has(next)) continue;
				seen.add(next);
				part.push(next);
			}
		}
		parts.push(part);
	}
	return parts;
}
function rooted(content, part) {
	return part.some((id) => startsAt(content, id));
}
function holdingTrunk(content, allocated) {
	const parts = holdingParts(content, allocated);
	return (parts.some((part) => rooted(content, part)) ? parts.filter((part) => rooted(content, part)) : parts).reduce((best, part) => part.length > best.length ? part : best, []);
}
function joinBlock(content, allocated, node, trunk = holdingTrunk(content, allocated)) {
	if (trunk.length === 0) return isStartingPlace(node) ? null : "begin";
	const near = placeLinks(content).get(node.id) ?? [];
	if (near.some((id) => trunk.includes(id))) return null;
	return near.some((id) => allocated.includes(id)) ? "branch" : "connect";
}
function offersChange(content, allocated, skill, becomes) {
	for (const id of allocated) {
		const node = findNode(content, id);
		if (node !== null && node.variants.some((variant) => variant.skill === skill && variant.becomes === becomes)) return true;
	}
	return false;
}
function changesHeld(content, allocated, skill) {
	const held = [];
	for (const id of allocated) {
		const place = findNode(content, id);
		if (place === null || place.variants.length === 0) continue;
		for (const variant of place.variants) if (variant.skill === skill && !held.some((entry) => entry.becomes === variant.becomes)) held.push({
			becomes: variant.becomes,
			place
		});
	}
	return held;
}
function heldChanges(content, allocated, changes) {
	return Object.fromEntries(Object.entries(changes).filter(([skill, becomes]) => offersChange(content, allocated, skill, becomes)));
}
function canAllocate(content, allocated, skillPoints, nodeId) {
	const node = findNode(content, nodeId);
	if (node === null || skillPoints <= 0 || allocated.includes(nodeId)) return false;
	return joinBlock(content, allocated, node) === null && !specialtyClosed(content, allocated, node);
}
function unrooted(content, parts) {
	return parts.filter((part) => !rooted(content, part)).length;
}
function refundBlock(content, allocated, nodeId) {
	if (!allocated.includes(nodeId)) return "not_held";
	const before = holdingParts(content, allocated);
	const after = holdingParts(content, allocated.filter((id) => id !== nodeId));
	if (after.length <= before.length && unrooted(content, after) <= unrooted(content, before)) return null;
	return startsAt(content, nodeId) ? "root" : "split";
}
function canRefund(content, allocated, nodeId) {
	return refundBlock(content, allocated, nodeId) === null;
}
function refundCost(content, level, points) {
	return Math.round(points * (content.chart.respec.goldPerPoint + content.chart.respec.goldPerLevel * level));
}
function affordable(content, holder, points) {
	return holder.gold < refundCost(content, holder.level, points) ? "no_gold" : "ready";
}
function refundState(content, holder, nodeId) {
	return canRefund(content, holder.allocated, nodeId) ? affordable(content, holder, 1) : "not_allowed";
}
function respecCost(content, holder) {
	return holder.freeReset ? 0 : refundCost(content, holder.level, holder.allocated.length);
}
function respecState(content, holder) {
	if (holder.allocated.length === 0) return "not_allowed";
	return holder.gold < respecCost(content, holder) ? "no_gold" : "ready";
}
function bankedReset(revision, seen, banked) {
	return banked === true || typeof seen !== "number" || seen < revision;
}
function reachablePlaces(content, listed) {
	const kept = new Set(holdingParts(content, listed).filter((part) => rooted(content, part)).flat());
	return withinSpecialtyLimit(content, listed.filter((id) => kept.has(id)));
}
function adoptLearned(content, learned, allocated, saved = allocated) {
	const taken = [...allocated];
	let refund = 0;
	const list = Array.isArray(learned) ? learned : [];
	for (const skill of new Set(list)) {
		if (typeof skill !== "string") continue;
		const choices = content.skillTree.filter((entry) => entry.unlock === skill);
		if (choices.some((entry) => taken.includes(entry.id) || saved.includes(entry.id))) continue;
		const node = choices.find((entry) => !specialtyClosed(content, taken, entry) && (isStartingPlace(entry) || (placeLinks(content).get(entry.id) ?? []).some((id) => taken.includes(id))));
		if (node === void 0) {
			if (choices.length > 0) refund += 1;
			continue;
		}
		taken.push(node.id);
	}
	return {
		allocated: taken,
		refund
	};
}
// sim/skill-book.ts
var BAR_RULES = { pointerBinding: "mouse_left" };
function startingSkills(content) {
	return content.player.skillBook.filter((entry) => entry.level <= 1 && entry.when.length === 0).map((entry) => entry.skill);
}
function chartSkills(content, allocated) {
	const skills = /* @__PURE__ */ new Set();
	for (const node of content.skillTree) if (node.unlock !== null && allocated.includes(node.id)) skills.add(node.unlock);
	return [...skills];
}
function everySkill(content) {
	const entries = [...content.player.skillBook];
	for (const node of content.skillTree) if (node.unlock !== null && !entries.some((entry) => entry.skill === node.unlock)) entries.push({
		skill: node.unlock,
		level: 1,
		when: []
	});
	return entries;
}
function learnable(content, learned, level, holds) {
	return content.player.skillBook.filter((entry) => !learned.includes(entry.skill) && entry.level <= level && holds(entry.when)).map((entry) => entry.skill);
}
function homeSlot(content, skill) {
	return content.player.skillBar.findIndex((binding) => binding.skill === skill);
}
function pointerSlot(content, slot) {
	return content.player.skillBar[slot]?.bindings.includes(BAR_RULES.pointerBinding) ?? false;
}
function availableSlots(content, learned) {
	const slots = content.player.skillBar;
	const last = slots.findLastIndex((binding) => binding.whenLearned !== true || binding.skill !== null && learned.includes(binding.skill));
	return slots.slice(0, last + 1);
}
function defaultBar(content) {
	const known = startingSkills(content);
	return availableSlots(content, known).map((binding) => binding.skill !== null && known.includes(binding.skill) ? binding.skill : null);
}
function placeLearned(content, bar, skill) {
	const next = [...bar];
	if (next.includes(skill)) return next;
	const home = homeSlot(content, skill);
	if (home >= next.length && content.player.skillBar[home]?.whenLearned === true) while (next.length <= home) next.push(null);
	const slot = home >= 0 && next[home] === null ? home : next.findIndex((entry, index) => entry === null && !pointerSlot(content, index));
	if (slot >= 0) next[slot] = skill;
	return next;
}
function readLearned(content, value, allocated) {
	const book = new Set(content.player.skillBook.map((entry) => entry.skill));
	const learned = startingSkills(content);
	const list = Array.isArray(value) ? value : [];
	for (const entry of list) if (typeof entry === "string" && book.has(entry) && !learned.includes(entry)) learned.push(entry);
	for (const skill of chartSkills(content, allocated)) if (!learned.includes(skill)) learned.push(skill);
	return learned;
}
function readBar(content, value, learned) {
	if (!Array.isArray(value)) return learned.reduce((bar, skill) => placeLearned(content, bar, skill), defaultBar(content));
	const list = value;
	const seen = /* @__PURE__ */ new Set();
	return availableSlots(content, learned).map((binding, slot) => {
		const entry = slot >= list.length && binding.whenLearned === true ? binding.skill : list[slot];
		if (typeof entry !== "string" || seen.has(entry) || !learned.includes(entry)) return null;
		seen.add(entry);
		return entry;
	});
}
function assignSlot(bar, slot, skill) {
	const next = [...bar];
	if (!Number.isInteger(slot) || slot < 0 || slot >= next.length) return next;
	const previous = next[slot] ?? null;
	const from = skill === null ? -1 : next.indexOf(skill);
	if (from >= 0) next[from] = previous;
	next[slot] = skill;
	return next;
}
// sim/world/learn.ts
function learn(world, skill, player = world.player) {
	if (player.learned.includes(skill)) return;
	player.learned.push(skill);
	player.bar = placeLearned(world.content, player.bar, skill);
	const slot = player.bar.indexOf(skill);
	world.events.push({
		type: "skill_unlocked",
		hero: player.id,
		skill,
		slot: slot < 0 ? null : slot
	});
}
function forget(world, skill, player = world.player) {
	player.learned = player.learned.filter((known) => known !== skill);
	const before = player.bar;
	player.bar = readBar(world.content, before, player.learned);
	for (const previous of before.slice(player.bar.length)) if (previous !== null && player.learned.includes(previous)) player.bar = placeLearned(world.content, player.bar, previous);
}
// sim/boons.ts
function flagHolds(condition, flags) {
	return (condition.is === null ? flags[condition.flag] !== void 0 : flags[condition.flag] === condition.is) !== condition.not;
}
function boonActive(boon, flags) {
	if (flags === void 0) return false;
	return boon.when.every((condition) => flagHolds(condition, flags));
}
function activeBoons(content, flags) {
	if (flags === void 0 || content.player.boons.length === 0) return [];
	return content.player.boons.filter((boon) => boonActive(boon, flags));
}
function boonStatMods(content, flags) {
	return activeBoons(content, flags).flatMap((boon) => boon.statMods);
}
function boonLegendaryWeight(content, flags) {
	return activeBoons(content, flags).reduce((weight, boon) => weight * boon.legendaryWeight, 1);
}
function boonTouches(content, keys) {
	if (keys.length === 0 || content.player.boons.length === 0) return false;
	return content.player.boons.some((boon) => boon.when.some((condition) => keys.includes(condition.flag)));
}
// sim/mastery.ts
function scaledStat(mod, count) {
	return {
		...mod,
		value: mod.value * count
	};
}
function scaledSkill(mod, count) {
	return {
		...mod,
		value: mod.value * count
	};
}
function masteredPlace(node, count) {
	const mastery = node.mastery;
	if (mastery === null || count <= 0) return node;
	return {
		...node,
		statMods: [...node.statMods, ...mastery.statMods.map((mod) => scaledStat(mod, count))],
		skillMods: [...node.skillMods, ...mastery.skillMods.map((mod) => scaledSkill(mod, count))]
	};
}
function masteryCount(content, node, allocated) {
	if (node.mastery === null || node.specialty === null) return 0;
	return heldInSpecialty(content, allocated, node.specialty);
}
// sim/widen.ts
function widerWave(vfx, scale) {
	if (vfx.wave === null || scale === 1) return vfx;
	return {
		...vfx,
		wave: {
			...vfx.wave,
			halfWidth: vfx.wave.halfWidth * scale
		}
	};
}
function widened(delivery, scale) {
	switch (delivery.type) {
		case "arc": return {
			...delivery,
			reach: delivery.reach * scale
		};
		case "nova":
		case "mark":
		case "field":
		case "area":
		case "blink":
		case "projectile": return {
			...delivery,
			radius: delivery.radius * scale
		};
		case "chain": return {
			...delivery,
			jumpRange: delivery.jumpRange * scale
		};
		case "beam": return {
			...delivery,
			range: delivery.range * scale
		};
		case "dash":
		case "revive":
		case "summon": return delivery;
	}
	return delivery;
}
function widenedSkill(skill, scale) {
	if (scale === 1) return skill;
	return {
		...skill,
		delivery: widened(skill.delivery, scale),
		vfx: widerWave(skill.vfx, scale)
	};
}
function lengthened(delivery, scale) {
	switch (delivery.type) {
		case "projectile":
		case "mark":
		case "field":
		case "area":
		case "blink":
		case "chain":
		case "beam":
		case "revive": return {
			...delivery,
			range: delivery.range * scale
		};
		case "dash": return {
			...delivery,
			distance: delivery.distance * scale
		};
		case "arc":
		case "nova":
		case "summon": return delivery;
	}
	return delivery;
}
// sim/stats.ts
var MIN_ATTACK_SPEED = .2;
var MIN_CYCLE = .05;
var ADDED_ECHO = {
	delay: .35,
	heldDamage: .5
};
var CONTENT_INDEX = /* @__PURE__ */ new WeakMap();
function contentIndex(content) {
	const cached = CONTENT_INDEX.get(content);
	if (cached !== void 0) return cached;
	const nodeById = /* @__PURE__ */ new Map();
	const nodeOrder = /* @__PURE__ */ new Map();
	content.skillTree.forEach((node, index) => {
		nodeById.set(node.id, node);
		nodeOrder.set(node.id, index);
	});
	const groupSkills = /* @__PURE__ */ new Map();
	for (const entry of content.chart.groups) {
		const existing = groupSkills.get(entry.id);
		if (existing === void 0) groupSkills.set(entry.id, new Set(entry.skills));
		else {
			const merged = new Set(existing);
			for (const skill of entry.skills) merged.add(skill);
			groupSkills.set(entry.id, merged);
		}
	}
	const built = {
		nodeById,
		nodeOrder,
		groupSkills
	};
	CONTENT_INDEX.set(content, built);
	return built;
}
function foldStatMods(base, mods) {
	const flat = { ...base };
	const percent = {};
	for (const mod of mods) if (mod.op === "add") flat[mod.stat] += mod.value;
	else percent[mod.stat] = (percent[mod.stat] ?? 0) + mod.value;
	return {
		flat,
		percent
	};
}
function applyMods(base, mods) {
	const { flat, percent } = foldStatMods(base, mods);
	for (const stat of STAT_IDS) flat[stat] *= 1 + (percent[stat] ?? 0);
	return flat;
}
function staticStatPrefix(content, level, equipped, placed) {
	const mods = [];
	for (const mod of content.player.perLevel) mods.push({
		...mod,
		value: mod.value * (level - 1)
	});
	for (const slot of ITEM_SLOTS) {
		const item = equipped[slot];
		if (item !== null) mods.push(...itemMods(content, item));
	}
	for (const node of placed) mods.push(...node.statMods);
	return foldStatMods(content.player.baseStats, mods);
}
function finishStats(content, prefix, extra) {
	const flat = { ...prefix.flat };
	const percent = { ...prefix.percent };
	for (const mod of extra) if (mod.op === "add") flat[mod.stat] += mod.value;
	else percent[mod.stat] = (percent[mod.stat] ?? 0) + mod.value;
	for (const stat of STAT_IDS) flat[stat] *= 1 + (percent[stat] ?? 0);
	flat.damageMax = Math.max(flat.damageMax, flat.damageMin);
	for (const cap of content.player.caps) flat[cap.stat] = Math.min(flat[cap.stat], cap.max);
	return flat;
}
function allocatedNodes(content, allocated, held) {
	const { nodeById, nodeOrder } = contentIndex(content);
	const seen = /* @__PURE__ */ new Set();
	const picked = [];
	for (const id of allocated) {
		if (seen.has(id)) continue;
		seen.add(id);
		const node = nodeById.get(id);
		const order = nodeOrder.get(id);
		if (node !== void 0 && order !== void 0) picked.push({
			order,
			node
		});
	}
	return (picked.length > 1 ? picked.toSorted((a, b) => a.order - b.order) : picked).map(({ node }) => heldPlace(masteredPlace(node, masteryCount(content, node, allocated)), held));
}
function inAllocationOrder(placed, allocated) {
	const rank = /* @__PURE__ */ new Map();
	allocated.forEach((id, index) => {
		if (!rank.has(id)) rank.set(id, index);
	});
	return placed.toSorted((a, b) => (rank.get(a.id) ?? -1) - (rank.get(b.id) ?? -1));
}
function computeStats(content, level, equipped, allocated, extra = [], held = heldGroup(content, equipped)) {
	const stats = uncappedStats(content, level, equipped, allocated, extra, held);
	for (const cap of content.player.caps) stats[cap.stat] = Math.min(stats[cap.stat], cap.max);
	return stats;
}
function uncappedStats(content, level, equipped, allocated, extra = [], held = heldGroup(content, equipped)) {
	const mods = [];
	for (const mod of content.player.perLevel) mods.push({
		...mod,
		value: mod.value * (level - 1)
	});
	for (const slot of ITEM_SLOTS) {
		const item = equipped[slot];
		if (item !== null) mods.push(...itemMods(content, item));
	}
	for (const node of allocatedNodes(content, allocated, held)) mods.push(...node.statMods);
	mods.push(...extra);
	const stats = applyMods(content.player.baseStats, mods);
	stats.damageMax = Math.max(stats.damageMax, stats.damageMin);
	return stats;
}
function sumSkillMod(mods, field) {
	return mods.filter((mod) => mod.field === field).reduce((sum, mod) => sum + mod.value, 0);
}
function volleyOf(delivery, scale) {
	const count = delivery.count + scale.projectiles;
	const fan = (delivery.fan ?? 0) + scale.fan;
	if (fan === 0) return { count };
	return delivery.oncePerVolley === true ? { count: count + fan } : {
		count,
		fan
	};
}
function scaledDelivery(delivery, scale) {
	const { area, range, duration } = scale;
	let scaled;
	switch (delivery.type) {
		case "arc":
			scaled = {
				...delivery,
				reach: delivery.reach * area
			};
			break;
		case "nova":
			scaled = {
				...delivery,
				radius: delivery.radius * area
			};
			break;
		case "mark":
			scaled = {
				...delivery,
				radius: delivery.radius * area,
				range: delivery.range * range
			};
			break;
		case "projectile":
			scaled = {
				...delivery,
				radius: delivery.radius * area,
				range: delivery.range * range,
				...volleyOf(delivery, scale),
				pierce: delivery.pierce + scale.pierce,
				spreadDegrees: Math.max(0, delivery.spreadDegrees + scale.spread)
			};
			break;
		case "dash":
			scaled = {
				...delivery,
				distance: delivery.distance * range
			};
			break;
		case "revive":
			scaled = {
				...delivery,
				range: delivery.range * range
			};
			break;
		case "field":
			scaled = {
				...delivery,
				radius: delivery.radius * area,
				range: delivery.range * range,
				duration: delivery.duration * duration
			};
			break;
		case "chain":
			scaled = {
				...delivery,
				jumpRange: delivery.jumpRange * area,
				range: delivery.range * range,
				jumps: Math.max(0, delivery.jumps + scale.chains),
				falloff: Math.max(0, delivery.falloff + scale.falloff)
			};
			break;
		case "area":
			scaled = {
				...delivery,
				radius: delivery.radius * area,
				length: delivery.length * area,
				range: delivery.range * range,
				duration: delivery.duration * duration,
				...delivery.fork === void 0 ? {} : { fork: {
					...delivery.fork,
					length: Math.max(0, delivery.fork.length + scale.forkLength)
				} }
			};
			break;
		case "blink":
			scaled = {
				...delivery,
				radius: delivery.radius * area,
				range: delivery.range * range
			};
			break;
		case "beam":
			scaled = {
				...delivery,
				width: delivery.width * area,
				range: delivery.range * range
			};
			break;
		case "summon": scaled = {
			...delivery,
			count: delivery.companyHome === void 0 ? delivery.count + scale.projectiles : delivery.count,
			limit: delivery.limit + scale.projectiles,
			lifetime: delivery.lifetime * duration,
			spread: delivery.spread * area
		};
	}
	return scaled;
}
function inGroup(content, group, skill) {
	return contentIndex(content).groupSkills.get(group)?.has(skill) ?? false;
}
function skillMatches(content, target, skill) {
	if (target === null) return true;
	return target.type === "skill" ? target.skill === skill.id || target.skill === skill.form : inGroup(content, target.group, skill.id) || inGroup(content, target.group, skill.form);
}
function modTargets(content, mod, through) {
	const target = mod.target;
	return target.type === "skill" ? through.includes(target.skill) : through.some((skill) => inGroup(content, target.group, skill));
}
function varied(content, chosen, variants) {
	const current = chosen.through[chosen.through.length - 1] ?? chosen.skill.id;
	for (const entry of variants) {
		if (entry.skill !== current) continue;
		const variant = content.skills.get(entry.becomes);
		if (variant !== void 0) return {
			skill: {
				...variant,
				id: chosen.skill.id
			},
			through: [...chosen.through, entry.becomes]
		};
	}
	return chosen;
}
function chained(content, chosen, variants) {
	let current = chosen;
	for (let step = 0; step < variants.length; step += 1) {
		const next = varied(content, current, variants);
		const reached = next.through[next.through.length - 1];
		if (next === current || reached === void 0 || current.through.includes(reached)) return current;
		current = next;
	}
	return current;
}
function activeChanges(variants, chosen) {
	return variants.filter((entry) => {
		const rivals = variants.filter((other) => other.skill === entry.skill);
		return (rivals.find((other) => other.becomes === chosen[entry.skill]) ?? rivals[0]) === entry;
	});
}
function chainFromOrdered(content, skill, taken, powers, worn, chosen) {
	const fromTree = activeChanges(taken.flatMap((node) => node.variants), chosen);
	const fromPowers = powers.flatMap((power) => power.variants);
	return chained(content, varied(content, {
		skill,
		through: [skill.id]
	}, worn), [...fromPowers, ...fromTree]);
}
function chainFrom(content, skill, placed, allocated, powers, worn, chosen) {
	return chainFromOrdered(content, skill, inAllocationOrder(placed, allocated), powers, worn, chosen);
}
function variantChain(content, skill, allocated, powers = [], worn = [], held = "*", chosen = {}) {
	return chainFrom(content, skill, allocatedNodes(content, allocated, held), allocated, powers, worn, chosen);
}
function echoOf$1(skill, share) {
	const kept = {
		echo: skill.echo,
		echoShare: skill.echoShare
	};
	if (skill.echo > 0 || share <= 0 || skill.momentum !== null) return kept;
	if (skill.delivery.type === "dash" || skill.delivery.type === "revive") return kept;
	return {
		echo: ADDED_ECHO.delay,
		echoShare: Math.min(1, share)
	};
}
function heldEchoScale(skill, share) {
	if (skill.momentum === null || skill.echo > 0 || share <= 0) return 1;
	return 1 + Math.min(1, share) * ADDED_ECHO.heldDamage;
}
function cappedSkillMod(caps, field, total) {
	let held = total;
	for (const cap of caps) {
		if (cap.field !== field) continue;
		if (cap.min !== null) held = Math.max(held, cap.min);
		if (cap.max !== null) held = Math.min(held, cap.max);
	}
	return held;
}
function scaleOf(total) {
	return Math.max(0, 1 + total);
}
function pulled(skill, sum) {
	const pull = sum("pull");
	return pull > 0 ? -pull : skill.knockback * (1 + sum("knockbackPercent"));
}
function cooldownAtLevel(content, skill, hero, modifier = 0) {
	const rule = content.player.levelCooldown;
	const recovery = hero.level > 1 && rule.skills.includes(skill.form) && rule.requiresAny.some((id) => hero.allocated.includes(id)) ? 1 + rule.recoveryPerLevel * (hero.level - 1) : 1;
	const reduction = cappedSkillMod(content.player.skillCaps, "cooldownPercent", (1 + modifier) / recovery - 1);
	return skill.cooldown * scaleOf(reduction);
}
function preStatsSkill(content, base, placed, ordered, allocated, powers, worn, held, chosen, level) {
	return modded(content, chainFromOrdered(content, base, ordered, powers, worn, chosen), base, placed, powers, held, {
		allocated,
		level
	});
}
function applySkillStats(content, skill, placed, allocated, powers, held, level, stats, resolveCast) {
	if (stats === void 0) return skill;
	const { dpsSupport, dpsFalloff, shortfall: rule } = skill.damage;
	if (rule === void 0 && dpsSupport === void 0 && dpsFalloff === void 0) return skill;
	const coverage = (start, count) => Math.min(1, allocated.length / (start * content.chart.pointsPerLevel), powers.filter((power) => power.family !== "").length / count);
	const castScale = skill.followUps.reduce((total, follow) => total + follow.share, 1) + (skill.echo > 0 ? skill.echoShare : 0);
	const cycle = skill.press?.type === "channel" ? skill.press.interval / (skill.scalesWithAttackSpeed ? effectiveAttackSpeed(stats) : 1) : Math.max(skill.windup + skill.recovery, skill.cooldown, MIN_CYCLE);
	const damage = skill.damage;
	let bonus = 0;
	if (dpsSupport !== void 0 && held !== null && level > dpsSupport.startLevel) {
		const target = Math.min(dpsSupport.limit, (level - dpsSupport.startLevel) * dpsSupport.perLevel) * cycle / (castScale * Math.max(1, critFactor(stats)));
		bonus = Math.max(0, target - normalHit(stats, skill)) * dpsSupport.share * coverage(dpsSupport.startLevel, dpsSupport.fullAtPowers);
	}
	if (rule !== void 0 && level > rule.startLevel) {
		const share = rule.fullAtPowers === void 0 ? 1 : coverage(rule.startLevel, rule.fullAtPowers);
		bonus = Math.max(bonus, shortfallBonus(skill, stats, level, castScale, rule) * share);
	}
	const lifted = bonus === 0 ? skill : {
		...skill,
		damage: {
			...damage,
			flatMin: damage.flatMin + bonus,
			flatMax: damage.flatMax + bonus
		}
	};
	if (dpsFalloff === void 0) return lifted;
	const rate = expectedHit(stats, lifted) * castScale / cycle;
	const direct = falloffScale(rate, falloffThreshold(dpsFalloff, level), dpsFalloff.retained);
	const reduced = direct === 1 ? lifted : scaleHit(lifted, direct);
	const combined = dpsFalloff.withHitCasts;
	if (combined === void 0) return reduced;
	const period = skill.echo > 0 ? cycle / 2 : cycle;
	let casts = 0;
	for (const source of [...placed, ...powers]) for (const trigger of source.triggers) {
		const effect = trigger.effect;
		if (trigger.on !== "hit" || trigger.target !== "any" || effect.type !== "cast" || !skillMatches(content, trigger.skill, skill)) continue;
		const spell = content.skills.get(effect.skill);
		if (spell === void 0) continue;
		const cast = resolveCast(spell);
		casts += expectedHit(stats, sharedDamage(cast, effect.weaponShare)) / Math.max(trigger.cooldown, period * trigger.every);
	}
	if (casts === 0) return reduced;
	const budget = combined.threshold * Math.max(1, level / dpsFalloff.baseLevel) ** combined.exponent;
	const scale = falloffScale(rate * direct + casts, budget, dpsFalloff.retained);
	if (scale === 1) return reduced;
	const scaled = scaleHit(reduced, scale);
	return {
		...scaled,
		damage: {
			...scaled.damage,
			hitTriggerScale: scale
		}
	};
}
function resolveSkill(content, base, allocated, powers = [], worn = [], held = "*", chosen = {}, level = 1, stats) {
	const placed = allocatedNodes(content, allocated, held);
	const ordered = inAllocationOrder(placed, allocated);
	return applySkillStats(content, preStatsSkill(content, base, placed, ordered, allocated, powers, worn, held, chosen, level), placed, allocated, powers, held, level, stats, (spell) => preStatsSkill(content, spell, placed, ordered, allocated, powers, worn, held, chosen, level));
}
function falloffScale(rate, threshold, retained) {
	return rate <= threshold ? 1 : (threshold + (rate - threshold) * retained) / rate;
}
function sharedDamage(skill, share) {
	return share === void 0 ? skill : {
		...skill,
		damage: {
			...skill.damage,
			weaponPercent: skill.damage.weaponPercent * share
		}
	};
}
function scaleHit(skill, scale) {
	const damage = skill.damage;
	return {
		...skill,
		damage: {
			...damage,
			weaponPercent: damage.weaponPercent * scale,
			flatMin: damage.flatMin * scale,
			flatMax: damage.flatMax * scale
		}
	};
}
function channelCast(skill, source, stats, every, cooldown) {
	if (source.momentum === null || source.press?.type !== "channel" || skill.cooldown <= 0) return skill;
	const interval = source.press.interval / (source.scalesWithAttackSpeed ? effectiveAttackSpeed(stats) : 1);
	const period = Math.max(cooldown, every * interval);
	return period >= skill.cooldown ? skill : scaleHit(skill, period / skill.cooldown);
}
function falloffThreshold(rule, level) {
	if (level >= rule.baseLevel) return rule.threshold * (level / rule.baseLevel) ** rule.exponent;
	if (rule.early === void 0) return rule.threshold;
	const progress = Math.max(0, level - rule.early.level) / (rule.baseLevel - rule.early.level);
	return rule.early.threshold + progress * (rule.threshold - rule.early.threshold);
}
function shortfallBonus(skill, stats, level, castScale, rule) {
	const perCast = Math.min(rule.limit, (level - rule.startLevel) * rule.perLevel);
	const channel = rule.channelDps;
	const rate = channel === void 0 ? 0 : Math.min(channel.limit, Math.max(0, level - channel.startLevel) * channel.perLevel);
	const speed = skill.scalesWithAttackSpeed ? effectiveAttackSpeed(stats) : 1;
	const perTurn = skill.press?.type === "channel" ? rate * skill.press.interval / (speed * Math.max(1, critFactor(stats))) : 0;
	const target = Math.max(perCast, perTurn) / castScale;
	return Math.max(0, target - normalHit(stats, skill)) * rule.share;
}
function resolveLeft(content, parent, left, allocated, powers = [], held = "*", level = 1) {
	return modded(content, {
		skill: left,
		through: [parent.id, left.id]
	}, left, allocatedNodes(content, allocated, held), powers, held, {
		allocated,
		level
	});
}
function scaledPress(press, duration) {
	return press !== null && press.type === "travel" ? {
		...press,
		max: press.max * duration
	} : press;
}
function modded(content, { skill, through }, base, placed, powers, held, hero) {
	const empowered = empoweredMods(empoweredBy(skill, base), held).map((mod) => ({
		target: {
			type: "skill",
			skill: skill.id
		},
		field: mod.field,
		value: mod.value
	}));
	const mods = [...placed.flatMap((node) => node.skillMods), ...powers.flatMap((power) => power.skillMods)].filter((mod) => modTargets(content, mod, through));
	mods.push(...empowered);
	const cooldown = cooldownAtLevel(content, skill, hero, sumSkillMod(mods, "cooldownPercent"));
	const ramp = Math.min(1, hero.level / (skill.damage.fullGrowthLevel ?? 1));
	const growth = (skill.damage.flatPerLevel ?? 0) * Math.max(0, hero.level - 1) * ramp;
	if (mods.length === 0 && growth === 0) return cooldown === skill.cooldown ? skill : {
		...skill,
		cooldown
	};
	const sum = (field) => cappedSkillMod(content.player.skillCaps, field, sumSkillMod(mods, field));
	const area = scaleOf(sum("areaPercent"));
	const duration = scaleOf(sum("durationPercent"));
	const delivery = scaledDelivery(skill.delivery, {
		area,
		range: scaleOf(sum("rangePercent")),
		duration,
		projectiles: sum("projectiles"),
		fan: sum("fan"),
		pierce: sum("pierce"),
		chains: sum("chains"),
		falloff: sum("chainFalloff"),
		spread: sum("spread"),
		forkLength: sum("forkLength")
	});
	const manaCost = Math.round(skill.manaCost * scaleOf(sum("manaCostPercent")));
	const refund = skill.momentum?.timedRegenLimit !== void 0 && manaCost < skill.manaCost ? manaCost / skill.manaCost : 1;
	const damageScale = scaleOf(sum("damagePercent")) * heldEchoScale(skill, sum("echo"));
	return {
		...skill,
		delivery,
		press: scaledPress(skill.press, duration),
		vfx: widerWave(skill.vfx, area),
		damage: {
			...skill.damage.shortfall === void 0 ? {} : { shortfall: skill.damage.shortfall },
			...skill.damage.dpsSupport === void 0 ? {} : { dpsSupport: skill.damage.dpsSupport },
			...skill.damage.dpsFalloff === void 0 ? {} : { dpsFalloff: skill.damage.dpsFalloff },
			type: skill.damage.type,
			weaponPercent: skill.damage.weaponPercent * damageScale,
			flatMin: (skill.damage.flatMin + growth) * damageScale,
			flatMax: (skill.damage.flatMax + growth) * damageScale
		},
		cooldown,
		manaCost,
		knockback: pulled(skill, sum),
		stagger: skill.stagger * scaleOf(sum("staggerPercent")),
		lifeOnHit: skill.lifeOnHit + sum("lifeOnHit"),
		leech: skill.leech + sum("leech"),
		...echoOf$1(skill, sum("echo")),
		momentum: skill.momentum === null ? null : {
			...skill.momentum,
			manaPerHit: skill.momentum.manaPerHit * refund,
			...skill.momentum.manaOnKill === void 0 ? {} : { manaOnKill: skill.momentum.manaOnKill * refund },
			cap: Math.max(skill.momentum.perHit, skill.momentum.cap * scaleOf(sum("momentumCapPercent"))),
			grace: skill.momentum.grace * scaleOf(sum("momentumGracePercent")),
			steady: skill.momentum.steady * scaleOf(sum("momentumSteadyPercent")),
			lifePerHit: skill.momentum.lifePerHit + sum("lifePerHit")
		}
	};
}
function resolveSkillBar(content, bar, allocated, powers = [], worn = [], held = "*", chosen = {}, level = 1, stats) {
	const placed = allocatedNodes(content, allocated, held);
	const ordered = inAllocationOrder(placed, allocated);
	const preCache = /* @__PURE__ */ new Map();
	const resolvePre = (spell) => {
		const known = preCache.get(spell.id);
		if (known !== void 0) return known;
		const made = preStatsSkill(content, spell, placed, ordered, allocated, powers, worn, held, chosen, level);
		preCache.set(spell.id, made);
		return made;
	};
	return bar.map((id) => {
		const skill = id === null ? void 0 : content.skills.get(id);
		if (skill === void 0) return null;
		return applySkillStats(content, resolvePre(skill), placed, allocated, powers, held, level, stats, resolvePre);
	});
}
function armourScaleAt(rules, level) {
	const scale = rules.armourScale;
	return scale.at + scale.perLevel * Math.max(0, level - scale.from);
}
function armourReduction(armour, rules, level) {
	const share = Math.max(0, armour) / armourScaleAt(rules, level);
	const plain = share / (1 + share);
	if (plain <= rules.armourKnee) return plain;
	const knee = rules.armourKnee / (1 - rules.armourKnee);
	const room = rules.armourCap - rules.armourKnee;
	const slope = (1 - rules.armourKnee) ** 2;
	return rules.armourCap - room / (1 + slope * (share - knee) / room);
}
function resistanceOf(stats, type, rules, stormTier) {
	const raw = stats[`${type}Resist`];
	return Math.min(rules.cap, Math.max(rules.floor, raw - rules.tierPenalty * stormTier));
}
function damageTakenScale(stats, type, rules, stormTier, level) {
	const armour = 1 - armourReduction(stats.armour, rules, level);
	switch (type) {
		case "physical": return armour;
		case "storm":
		case "frost":
		case "fire":
		case "shadow": return armour * (1 - resistanceOf(stats, type, rules, stormTier));
	}
	return armour;
}
function effectiveAttackSpeed(stats) {
	return Math.max(MIN_ATTACK_SPEED, stats.attackSpeed);
}
function skillCycle(stats, skill) {
	const speed = skill.scalesWithAttackSpeed ? effectiveAttackSpeed(stats) : 1;
	return Math.max((skill.windup + skill.recovery) / speed, skill.cooldown, MIN_CYCLE);
}
function normalHit(stats, skill) {
	return (stats.damageMin + stats.damageMax) / 2 * (1 + stats.damagePercent) * skill.damage.weaponPercent + (skill.damage.flatMin + skill.damage.flatMax) / 2;
}
function critFactor(stats) {
	return 1 + Math.min(1, stats.critChance) * (stats.critMultiplier - 1);
}
function expectedHit(stats, skill) {
	return normalHit(stats, skill) * critFactor(stats);
}
function damagePerSecond(stats, skill) {
	return expectedHit(stats, skill) / skillCycle(stats, skill);
}
// sim/world/vow-rules.ts
function openTiers(content, run) {
	return (content.runTable.vows ?? []).filter((tier) => run.bestDepth >= tier.depth);
}
function swornIn(tier, run) {
	return tier.choices.find((vow) => run.vows?.includes(vow.id) === true) ?? null;
}
function swornVows(content, run) {
	return openTiers(content, run).flatMap((tier) => {
		const vow = swornIn(tier, run);
		return vow === null ? [] : [vow];
	});
}
function vowMods(powers) {
	return (powers.sworn ?? []).flatMap((vow) => vow.statMods);
}
function sameVows(one, other) {
	return one.length === other.length && one.every((vow, index) => vow === other[index]);
}
function readVows(content, value, bestDepth) {
	if (!Array.isArray(value)) return [];
	return swornVows(content, {
		bestDepth,
		vows: value.filter((name) => typeof name === "string")
	}).map((vow) => vow.id);
}
function openedBy(content, before, after) {
	return (content.runTable.vows ?? []).findLast((tier) => tier.depth > before && tier.depth <= after) ?? null;
}
// sim/hero-cache.ts
var HERO_CACHE = /* @__PURE__ */ new WeakMap();
function sameWorn$1(cached, equipped) {
	for (let index = 0; index < ITEM_SLOTS.length; index += 1) {
		const slot = ITEM_SLOTS[index];
		if (slot === void 0 || cached[index] !== equipped[slot]) return false;
	}
	return true;
}
function sameList$1(a, b) {
	if (a.length !== b.length) return false;
	for (let index = 0; index < a.length; index += 1) if (a[index] !== b[index]) return false;
	return true;
}
function sameEmpowers(a, b) {
	if (a.length !== b.length) return false;
	for (let index = 0; index < a.length; index += 1) if (a[index] !== b[index]) return false;
	return true;
}
function sameChanges(a, b) {
	if (a === b) return true;
	const keysA = Object.keys(a);
	const keysB = Object.keys(b);
	if (keysA.length !== keysB.length) return false;
	for (const key of keysA) if (a[key] !== b[key]) return false;
	return true;
}
function heroBuild(content, player, powersOf, variantsOf) {
	const cached = HERO_CACHE.get(player);
	const sworn = player.powers.sworn ?? [];
	if (cached !== void 0 && cached.content === content && cached.level === player.level && cached.wielding === player.wielding && sameWorn$1(cached.worn, player.equipped) && sameList$1(cached.allocated, player.allocated) && sameChanges(cached.changes, player.changes) && sameEmpowers(cached.empowers, player.powers.empowers) && sameVows(cached.sworn, sworn)) return cached;
	const placed = allocatedNodes(content, player.allocated, player.wielding);
	const ordered = inAllocationOrder(placed, player.allocated);
	const stances = placed.flatMap((node) => node.stances);
	const prefix = staticStatPrefix(content, player.level, player.equipped, placed);
	const snapshot = {
		content,
		level: player.level,
		wielding: player.wielding,
		worn: ITEM_SLOTS.map((slot) => player.equipped[slot]),
		allocated: [...player.allocated],
		changes: { ...player.changes },
		empowers: [...player.powers.empowers],
		sworn: [...sworn],
		placed,
		ordered,
		stances,
		prefix,
		powers: powersOf(),
		variants: variantsOf(),
		preSkills: /* @__PURE__ */ new Map()
	};
	HERO_CACHE.set(player, snapshot);
	return snapshot;
}
function resolveCachedPre(build, spell) {
	const known = build.preSkills.get(spell.id);
	if (known !== void 0) return known;
	const made = preStatsSkill(build.content, spell, build.placed, build.ordered, build.allocated, build.powers, build.variants, build.wielding, build.changes, build.level);
	build.preSkills.set(spell.id, made);
	return made;
}
function resolveCachedSkill(build, base, stats) {
	return applySkillStats(build.content, resolveCachedPre(build, base), build.placed, build.allocated, build.powers, build.wielding, build.level, stats, (spell) => resolveCachedPre(build, spell));
}
function cachedStats(build, extra) {
	return finishStats(build.content, build.prefix, extra);
}
// sim/content/power-rules.ts
function targetProblem(content, owner, target) {
	if (target.type === "skill") return content.skills.has(target.skill) ? null : `${owner} names unknown skill ${target.skill}`;
	return content.chart.groups.some((group) => group.id === target.group) ? null : `${owner} names unknown skill group ${target.group}`;
}
function triggerProblems(content, owner, trigger) {
	const problems = [];
	const skill = trigger.skill === null ? null : targetProblem(content, owner, trigger.skill);
	if (skill !== null) problems.push(skill);
	if (trigger.on === "pulse" && trigger.skill === null) problems.push(`${owner} pulses without naming the held skill`);
	if (!Number.isInteger(trigger.every)) problems.push(`${owner} fires every ${trigger.every}, which is not a whole count`);
	const effect = trigger.effect;
	switch (effect.type) {
		case "cast":
			if (!content.skills.has(effect.skill)) problems.push(`${owner} casts unknown skill ${effect.skill}`);
			break;
		case "buff":
			if (!Number.isInteger(effect.stacks)) problems.push(`${owner} stacks ${effect.stacks} times, which is not a whole count`);
			break;
		case "empower":
			if (effect.skillMods.length === 0) problems.push(`${owner} empowers nothing`);
			for (const mod of effect.skillMods) {
				const problem = targetProblem(content, owner, mod.target);
				if (problem !== null) problems.push(problem);
			}
			break;
		case "flask":
			if (!Number.isInteger(effect.charges)) problems.push(`${owner} gives ${effect.charges} flask charges, which is not a whole count`);
			break;
		case "restore": if (effect.life <= 0 && effect.mana <= 0 && (effect.lifeShare ?? 0) <= 0) problems.push(`${owner} restores nothing`);
	}
	return problems;
}
function powerProblems(content, base, power) {
	const owner = `item ${base.id}`;
	const problems = [];
	if (!content.families.has(power.family)) problems.push(`${owner} belongs to unknown family ${power.family}`);
	for (const mod of power.skillMods) {
		const problem = targetProblem(content, owner, mod.target);
		if (problem !== null) problems.push(problem);
	}
	for (const variant of power.variants) {
		if (!content.skills.has(variant.skill)) problems.push(`${owner} varies unknown skill ${variant.skill}`);
		if (!content.skills.has(variant.becomes)) problems.push(`${owner} turns ${variant.skill} into unknown skill ${variant.becomes}`);
	}
	for (const trigger of power.triggers) problems.push(...triggerProblems(content, owner, trigger));
	return problems;
}
function powerRuleProblems(content) {
	const problems = [];
	const named = content.rarities.some((rarity) => rarity.powers);
	for (const base of content.itemBases.values()) {
		if (base.power === null) continue;
		if (!named) problems.push(`item ${base.id} has a power but no rarity carries powers`);
		if (base.slot === null) problems.push(`item ${base.id} has a power but no slot to wear it in`);
		problems.push(...powerProblems(content, base, base.power));
	}
	for (const node of content.skillTree) for (const trigger of node.triggers) problems.push(...triggerProblems(content, `tree node ${node.id}`, trigger));
	for (const family of content.families.values()) {
		if (![...content.itemBases.values()].some((base) => base.power?.family === family.id)) problems.push(`family ${family.id} has no pieces`);
		const pieces = familyPieces(content, family.id).length;
		if (family.complete !== null && (!Number.isInteger(family.complete) || family.complete > pieces)) problems.push(`family ${family.id} is complete at ${family.complete} pieces but has ${pieces}`);
	}
	return problems;
}
function familyPieces(content, family) {
	return [...content.itemBases.values()].filter((base) => base.power?.family === family && base.dropWeight > 0);
}
function familyComplete(content, family) {
	return family.complete ?? familyPieces(content, family.id).length;
}
function coreFamilyPieces(content, family) {
	const def = content.families.get(family);
	const pieces = familyPieces(content, family);
	return def === void 0 ? pieces : pieces.slice(0, familyComplete(content, def));
}
// sim/world/flask-charges.ts
function refillFlasks(player) {
	let changed = false;
	for (const flask of player.flasks) {
		if (flask.charges === flask.def.maxCharges) continue;
		flask.charges = flask.def.maxCharges;
		changed = true;
	}
	return changed;
}
function gainFlaskCharges(player) {
	for (const flask of player.flasks) flask.charges = Math.min(flask.def.maxCharges, flask.charges + flask.def.chargesPerKill);
}
function addFlaskCharges(player, charges) {
	for (const flask of player.flasks) flask.charges = Math.min(flask.def.maxCharges, flask.charges + charges);
}
// sim/world/heroes.ts
function partyHeroes(world) {
	return [world.player, ...world.heroes.filter((hero) => hero !== world.player && hero.id !== world.player.id)];
}
function findHero(world, id) {
	return world.heroes.find((hero) => hero.id === id) ?? null;
}
function isPrimary(world, actor) {
	return actor === world.player;
}
function heroFor(world, command) {
	return command.by === void 0 ? world.player : findHero(world, command.by);
}
function partyOf(world, sourceId) {
	return findHero(world, sourceId)?.party ?? null;
}
function hostileFrom(world, hero, team, ownerId) {
	if (team === "monster") return true;
	const party = partyOf(world, ownerId);
	return party !== null && party !== hero.party;
}
function sameSide(world, offence, actor) {
	if (offence.team !== actor.kind) return false;
	if (actor.kind !== "player") return true;
	const party = partyOf(world, offence.sourceId);
	return party === null || party === actor.party;
}
// sim/powers.ts
function emptyPowerState() {
	return {
		buffs: [],
		empowers: [],
		cooldowns: {},
		counts: {},
		stances: []
	};
}
function wornPowerList(content, equipped) {
	const worn = [];
	for (const slot of ITEM_SLOTS) {
		const item = equipped[slot];
		const power = item === null ? null : baseOf(content, item)?.power ?? null;
		if (item !== null && power !== null) worn.push({
			key: item.base,
			power
		});
	}
	return worn;
}
function wornPowers(content, equipped) {
	return wornPowerList(content, equipped).map((worn) => worn.power);
}
function heldPowers(content, equipped, state) {
	const worn = wornPowers(content, equipped);
	if (state.empowers.length === 0 && (state.sworn?.length ?? 0) === 0) return worn;
	const triggers = (state.sworn ?? []).flatMap((vow) => vow.triggers);
	return [...worn, {
		family: "",
		text: "",
		skillMods: state.empowers.flatMap((held) => held.skillMods),
		variants: [],
		triggers
	}];
}
function wornVariants(content, equipped) {
	return ITEM_SLOTS.flatMap((slot) => {
		const item = equipped[slot];
		return item === null ? [] : baseOf(content, item)?.variants ?? [];
	});
}
function buffMods(state, wielding = null) {
	return state.buffs.filter((held) => held.weapon === void 0 || held.weapon === wielding).map((held) => ({
		stat: held.mod.stat,
		op: held.mod.op,
		value: held.mod.value * held.stacks
	}));
}
function wouldPassLimit(content, equipped, item) {
	const rarity = rarityOf(content, item);
	if (rarity.wornLimit === null) return false;
	const slot = baseOf(content, item)?.slot ?? null;
	return ITEM_SLOTS.filter((other) => {
		const worn = equipped[other];
		return other !== slot && worn !== null && worn.rarity === rarity.id;
	}).length + 1 > rarity.wornLimit;
}
function targetMatches(content, trigger, target) {
	switch (trigger.target) {
		case "any": return true;
		case "echo": return target !== null && target.kind === "monster" && target.def.faction === content.moments.faction;
	}
	return false;
}
function leftBehind$2(world, sourceId, parent, left) {
	const hero = findHero(world, sourceId);
	if (hero === null) return left;
	return resolveLeft(world.content, parent, left, hero.allocated, heldPowers(world.content, hero.equipped, hero.powers), hero.wielding, hero.level);
}
function cast(world, player, effect, event, trigger) {
	const def = world.content.skills.get(effect.skill);
	if (def === void 0) return;
	const resolved = sharedDamage(resolveCachedSkill(heroBuild(world.content, player, () => heldPowers(world.content, player.equipped, player.powers), () => wornVariants(world.content, player.equipped)), def, player.stats), effect.weaponShare);
	const scale = event.on === "hit" && trigger.target === "any" ? event.skill.damage.hitTriggerScale : void 0;
	const skill = scale === void 0 ? resolved : scaleHit(resolved, scale);
	const origin = effect.at === "caster" ? player.pos : event.at;
	const facing = directionOf$1(player.facing);
	world.echoes.push({
		...event.on === "pulse" ? { fromPulse: true } : {},
		ownerId: player.id,
		team: "player",
		faction: null,
		skill: event.on === "pulse" || event.on === "hit" ? channelCast(skill, event.skill, player.stats, trigger.every, trigger.cooldown) : skill,
		origin: {
			x: origin.x,
			z: origin.z
		},
		direction: {
			x: facing.x,
			z: facing.z
		},
		target: {
			x: origin.x,
			z: origin.z
		},
		damageMin: player.stats.damageMin,
		damageMax: player.stats.damageMax,
		damagePercent: player.stats.damagePercent,
		critChance: player.stats.critChance,
		critMultiplier: player.stats.critMultiplier,
		follows: false,
		timeLeft: 0
	});
}
function restore(player, effect) {
	if (!player.alive) return;
	player.life = Math.min(player.maxLife, player.life + effect.life + player.maxLife * (effect.lifeShare ?? 0));
	player.mana = Math.min(player.stats.maxMana, player.mana + effect.mana);
}
function buff(state, key, effect) {
	const held = state.buffs.find((entry) => entry.key === key);
	if (held === void 0) {
		state.buffs.push({
			key,
			mod: {
				stat: effect.stat,
				op: effect.op,
				value: effect.value
			},
			stacks: 1,
			timeLeft: effect.duration
		});
		return true;
	}
	const before = held.stacks;
	held.stacks = Math.min(effect.stacks, before + 1);
	held.timeLeft = effect.duration;
	return held.stacks !== before;
}
function empower(state, key, effect) {
	state.empowers = [...state.empowers.filter((held) => held.key !== key), {
		key,
		skillMods: effect.skillMods,
		look: effect.look,
		timeLeft: effect.duration
	}];
}
function triggerSources(content, player) {
	const worn = wornPowerList(content, player.equipped).map((held) => ({
		key: held.key,
		triggers: held.power.triggers
	}));
	const placed = allocatedNodes(content, player.allocated, player.wielding).map((node) => ({
		key: `place:${node.id}`,
		triggers: node.triggers
	}));
	const sworn = (player.powers.sworn ?? []).map((vow) => ({
		key: `vow:${vow.id}`,
		triggers: vow.triggers
	}));
	return [
		...worn,
		...placed,
		...sworn
	].filter((source) => source.triggers.length > 0);
}
var SOURCES = /* @__PURE__ */ new WeakMap();
function sameWorn(worn, equipped) {
	for (let index = 0; index < ITEM_SLOTS.length; index += 1) {
		const slot = ITEM_SLOTS[index];
		if (slot === void 0 || worn[index] !== equipped[slot]) return false;
	}
	return true;
}
function sameAllocated(held, allocated) {
	if (held.length !== allocated.length) return false;
	for (let index = 0; index < held.length; index += 1) if (allocated[index] !== held[index]) return false;
	return true;
}
function indexTriggers(sources) {
	const byOn = /* @__PURE__ */ new Map();
	let total = 0;
	for (const source of sources) for (let index = 0; index < source.triggers.length; index += 1) {
		const trigger = source.triggers[index];
		if (trigger === void 0) continue;
		total += 1;
		const bucket = byOn.get(trigger.on);
		const entry = {
			key: `${source.key}:${index}`,
			trigger
		};
		if (bucket === void 0) byOn.set(trigger.on, [entry]);
		else bucket.push(entry);
	}
	return {
		total,
		byOn
	};
}
function heldSources(content, player) {
	const held = SOURCES.get(player);
	if (held !== void 0 && held.content === content && held.wielding === player.wielding && sameVows(held.sworn, player.powers.sworn ?? []) && sameWorn(held.worn, player.equipped) && sameAllocated(held.allocated, player.allocated)) return held;
	const indexed = indexTriggers(triggerSources(content, player));
	const next = {
		content,
		worn: ITEM_SLOTS.map((slot) => player.equipped[slot]),
		allocated: [...player.allocated],
		wielding: player.wielding,
		sworn: [...player.powers.sworn ?? []],
		total: indexed.total,
		byOn: indexed.byOn
	};
	SOURCES.set(player, next);
	return next;
}
function heldTriggers(content, player) {
	return heldSources(content, player).total;
}
function ready$1(state, key, trigger) {
	if ((state.cooldowns[key] ?? 0) > 0) return false;
	const count = (state.counts[key] ?? 0) + 1;
	state.counts[key] = count % trigger.every;
	if (count < trigger.every) return false;
	if (trigger.cooldown > 0) state.cooldowns[key] = trigger.cooldown;
	return true;
}
function firePowers(world, player, event) {
	const list = heldSources(world.content, player).byOn.get(event.on);
	if (list === void 0) return false;
	let buffed = false;
	for (const { key, trigger } of list) {
		if (!skillMatches(world.content, trigger.skill, event.skill) || !targetMatches(world.content, trigger, event.target)) continue;
		if (!ready$1(player.powers, key, trigger)) continue;
		const effect = trigger.effect;
		switch (effect.type) {
			case "cast":
				cast(world, player, effect, event, trigger);
				break;
			case "buff":
				if (buff(player.powers, key, effect)) buffed = true;
				break;
			case "empower":
				empower(player.powers, key, effect);
				world.events.push({
					type: "empowered",
					hero: player.id,
					key,
					duration: effect.duration,
					pos: {
						x: player.pos.x,
						z: player.pos.z
					}
				});
				buffed = true;
				break;
			case "flask":
				addFlaskCharges(player, effect.charges);
				break;
			case "restore": restore(player, effect);
		}
	}
	return buffed;
}
function stepPowerState(state, dt) {
	for (const key of Object.keys(state.cooldowns)) {
		const left = (state.cooldowns[key] ?? 0) - dt;
		if (left > 0) state.cooldowns[key] = left;
		else Reflect.deleteProperty(state.cooldowns, key);
	}
	const before = state.buffs.length + state.empowers.length;
	for (const held of state.buffs) held.timeLeft -= dt;
	for (const held of state.empowers) held.timeLeft -= dt;
	state.buffs = state.buffs.filter((held) => held.timeLeft > 0);
	state.empowers = state.empowers.filter((held) => held.timeLeft > 0);
	return state.buffs.length + state.empowers.length !== before;
}
function familyReading(content, item, equipped) {
	const power = baseOf(content, item)?.power ?? null;
	if (power === null) return null;
	const family = content.families.get(power.family);
	if (family === void 0) return null;
	const worn = /* @__PURE__ */ new Set([item.base, ...ITEM_SLOTS.flatMap((slot) => {
		const held = equipped[slot];
		return held === null ? [] : [held.base];
	})]);
	const pieces = familyPieces(content, family.id).map((base) => ({
		name: base.name,
		worn: worn.has(base.id)
	}));
	const count = pieces.filter((piece) => piece.worn).length;
	const complete = familyComplete(content, family);
	return {
		name: family.name,
		text: power.text,
		count,
		complete,
		full: count >= complete,
		pieces
	};
}
// sim/stances.ts
function holds$1(content, stance, reading) {
	switch (stance) {
		case "moving": return reading.moving;
		case "still": return !reading.moving;
		case "low_life": return reading.maxLife > 0 && reading.life <= reading.maxLife * content.chart.lowLife;
		case "full_life": return reading.maxLife > 0 && reading.life >= reading.maxLife;
	}
	return false;
}
function placedStances(content, allocated, wielding) {
	return allocatedNodes(content, allocated, wielding).flatMap((node) => node.stances);
}
function liveStances(content, held, reading) {
	return STANCES.filter((stance) => held.some((mod) => mod.when === stance) && holds$1(content, stance, reading));
}
function stanceMods(held, live) {
	return held.filter((mod) => live.includes(mod.when)).flatMap((mod) => mod.statMods);
}
function heroStanceMods(content, player) {
	return stanceMods(placedStances(content, player.allocated, player.wielding), player.powers.stances);
}
function sameList(a, b) {
	return a.length === b.length && a.every((id, index) => b[index] === id);
}
var HELD = /* @__PURE__ */ new WeakMap();
function heldStances(content, player) {
	const cached = HELD.get(player);
	if (cached !== void 0 && cached.content === content && cached.wielding === player.wielding && sameList(cached.allocated, player.allocated)) return cached.held;
	const held = placedStances(content, player.allocated, player.wielding);
	HELD.set(player, {
		content,
		allocated: [...player.allocated],
		wielding: player.wielding,
		held
	});
	return held;
}
function stepStances(content, player) {
	const live = liveStances(content, heldStances(content, player), player);
	const before = player.powers.stances;
	if (live.length === before.length && live.every((stance, index) => before[index] === stance)) return false;
	player.powers.stances = [...live];
	return true;
}
// sim/world/flags.ts
function endedActs(world, hero = world.player) {
	return new Set(world.content.world.acts.filter((act) => act.end !== null && allHold(world, act.end.when, hero)).map((act) => act.id));
}
function reportEndedActs(world, before, hero = world.player) {
	for (const act of endedActs(world, hero)) {
		if (before.has(act) || world.events.some((event) => event.type === "act_ended" && event.hero === hero.id && event.act === act)) continue;
		world.events.push({
			type: "act_ended",
			hero: hero.id,
			act
		});
	}
}
function writeFlags(world, sets, hero = world.player) {
	const keys = Object.keys(sets).filter((key) => sets[key] !== void 0 && hero.flags[key] !== sets[key]);
	if (keys.length === 0) return false;
	const before = endedActs(world, hero);
	for (const key of keys) {
		const value = sets[key];
		if (value !== void 0) hero.flags[key] = value;
	}
	world.events.push({
		type: "flags_changed",
		hero: hero.id,
		flags: keys
	});
	reportEndedActs(world, before, hero);
	return true;
}
// sim/world/ground.ts
var GROUND = {
	scatterMin: .9,
	scatterMax: 2.1,
	snapRadius: 4
};
function dropOnGround(world, from, content, owner = null) {
	const angle = world.rng.range(0, Math.PI * 2);
	const reach = world.rng.range(GROUND.scatterMin, GROUND.scatterMax);
	const wanted = {
		x: from.x + Math.cos(angle) * reach,
		z: from.z + Math.sin(angle) * reach
	};
	const pos = nearestWalkable(world.grid, wanted, GROUND.snapRadius) ?? {
		x: from.x,
		z: from.z
	};
	const ground = {
		id: world.nextId,
		pos,
		from: {
			x: from.x,
			z: from.z
		},
		content,
		age: 0,
		kept: false,
		find: null,
		...owner === null ? {} : { owner }
	};
	world.nextId += 1;
	world.ground.push(ground);
	world.events.push({
		type: "drop",
		ground
	});
	return ground;
}
function keptItems(world, hero) {
	return world.ground.flatMap((ground) => ground.kept && ground.content.kind === "item" && (ground.owner ?? world.player.id) === hero.id ? [ground.content.item] : []);
}
function removeGround(world, groundId) {
	world.ground = world.ground.filter((ground) => ground.id !== groundId);
}
// sim/world/monster-xp.ts
function monsterXpScale(scaling, level) {
	const beyond = scaling.xpBeyond;
	if (beyond === null || level <= beyond.from) return 1 + scaling.xpPerLevel * (level - 1);
	return (1 + scaling.xpPerLevel * (beyond.from - 1)) * beyond.lift * Math.pow(beyond.growth, level - beyond.from);
}
// sim/world/mend.ts
function restoreLife(actor, amount) {
	const gained = Math.min(amount, Math.max(0, actor.maxLife - actor.life));
	actor.life = Math.min(actor.maxLife, actor.life + amount);
	return gained;
}
function mendActor(world, actor, amount) {
	if (!actor.alive || amount <= 0) return;
	const gained = restoreLife(actor, amount);
	if (gained > 0) world.events.push({
		type: "mend",
		actorId: actor.id,
		amount: gained
	});
}
function leechRate(world, actor) {
	return actor.maxLife * world.content.world.recovery.leechCap;
}
function leechTaken(world, actor) {
	return Math.max(0, actor.leech.taken - (world.time - actor.leech.at) * leechRate(world, actor));
}
function leechRoom(world, actor) {
	return Math.max(0, leechRate(world, actor) - leechTaken(world, actor));
}
function leechActor(world, actor, amount) {
	if (!actor.alive || amount <= 0) return 0;
	const taken = leechTaken(world, actor);
	const allowed = Math.min(amount, leechRoom(world, actor), actor.maxLife - actor.life);
	actor.leech.at = world.time;
	actor.leech.taken = taken + allowed;
	mendActor(world, actor, allowed);
	return allowed;
}
// sim/world/dash.ts
var DASH = {
	step: .2,
	aimDeadZone: .3,
	clearStep: .15,
	clearReach: 2.4,
	clearHeadings: 16,
	clearGap: .02
};
function dashOf(action) {
	if (action === null || action.skill.delivery.type !== "dash") return null;
	return action.skill.delivery;
}
function isDashing(actor) {
	return actor.action !== null && actor.action.phase === "windup" && dashOf(actor.action) !== null;
}
function isInvulnerable(actor) {
	const action = actor.action;
	const dash = dashOf(action);
	if (action === null || dash === null || action.phase !== "windup") return false;
	return action.windup - action.timeLeft < dash.invulnerable;
}
function passesThrough(actor) {
	const action = actor.action;
	if (action !== null && action.skill.press?.type === "channel") return action.skill.press.passThrough;
	return isDashing(actor) && (dashOf(action)?.passThrough ?? false);
}
function rollsSteady(actor) {
	return isDashing(actor) && (dashOf(actor.action)?.steady ?? false);
}
function clearAt(grid, at, radius, crowd) {
	if (!isWalkable(grid, at.x, at.z)) return false;
	return crowd.every((other) => Math.hypot(other.pos.x - at.x, other.pos.z - at.z) >= radius + other.radius + DASH.clearGap);
}
function clearSpot(grid, from, heading, radius, crowd) {
	if (clearAt(grid, from, radius, crowd)) return {
		x: from.x,
		z: from.z
	};
	for (let reach = DASH.clearStep; reach <= DASH.clearReach + 1e-9; reach += DASH.clearStep) {
		const ahead = {
			x: from.x + heading.x * reach,
			z: from.z + heading.z * reach
		};
		if (clearAt(grid, ahead, radius, crowd)) return ahead;
		for (let turn = 1; turn < DASH.clearHeadings; turn += 1) {
			const angle = Math.atan2(heading.x, heading.z) + Math.PI * 2 * Math.ceil(turn / 2) * (turn % 2 === 0 ? -1 : 1) / DASH.clearHeadings;
			const around = {
				x: from.x + Math.sin(angle) * reach,
				z: from.z + Math.cos(angle) * reach
			};
			if (clearAt(grid, around, radius, crowd)) return around;
		}
	}
	return null;
}
function canDash(actor) {
	return actor.alive && actor.stagger <= 0;
}
function dashAim(actor, aim, path) {
	if (Math.hypot(aim.x - actor.pos.x, aim.z - actor.pos.z) > DASH.aimDeadZone) return aim;
	return path[0] ?? aim;
}
function stepDash(grid, actor, action, dt) {
	const dash = dashOf(action);
	if (dash === null || action.phase !== "windup" || action.windup <= 0) return;
	if (dash.steady) {
		actor.knock.x = 0;
		actor.knock.z = 0;
	}
	let travel = dash.distance * paceAt(grid, actor.pos.x, actor.pos.z) * Math.min(dt, Math.max(0, action.timeLeft)) / action.windup;
	while (travel > 0) {
		const step = Math.min(travel, DASH.step);
		travel -= step;
		moveWithCollision(grid, actor.pos, action.direction.x * step, action.direction.z * step);
		actor.motion = "dash";
	}
}
// sim/world/poise.ts
function steadiness(target) {
	if (target.kind === "player") return 1;
	return target.def.boss === null ? target.def.poise.knockback : target.def.boss.poise.knockback;
}
function sparedPull(recovery, target) {
	return target.kind === "monster" && (target.def.boss !== null || target.radius >= recovery.pullSpares);
}
function pushShare(a, b) {
	const aGives = steadiness(a) > 0;
	if (aGives === steadiness(b) > 0) return .5;
	return aGives ? 1 : 0;
}
function heroShare(monster) {
	return steadiness(monster) > 0 ? 0 : 1;
}
function recovering(monster) {
	return monster.recovery.guard > 0;
}
function holdScale(recovery, monster) {
	if (monster.def.boss !== null) return recovery.boss;
	return monster.def.rank !== null || monster.def.mods.length > 0 ? recovery.elite : 1;
}
function readyIn(monster) {
	return Math.max(0, ...Object.values(monster.cooldowns));
}
function controlRank(monster) {
	if (monster.def.rank?.id === "rare") return "rare";
	return monster.def.rank !== null || monster.def.mods.length > 0 ? "magic" : "normal";
}
function afterHold(recovery, monster, held) {
	if (held <= 0) return;
	monster.recovery.strain += held;
	const rank = controlRank(monster);
	const window = rank === "rare" ? recovery.rareWindow : rank === "magic" ? recovery.magicWindow : recovery.window;
	const shaken = held + window + recovery.perHeld * monster.recovery.strain;
	monster.recovery.guard = Math.max(monster.recovery.guard, shaken, readyIn(monster) + window);
}
function braceThrough(monster, windup) {
	if (recovering(monster)) monster.recovery.guard = Math.max(monster.recovery.guard, windup);
}
function unbroken(monster) {
	return monster.recovery.unbroken > 0 && monster.action?.phase === "windup";
}
function afterInterrupt(recovery, monster) {
	monster.recovery.unbroken = recovery.interruptRest;
}
function stepRecovery(world, monster, dt) {
	monster.recovery.guard = Math.max(0, monster.recovery.guard - dt);
	monster.recovery.unbroken = Math.max(0, monster.recovery.unbroken - dt);
	monster.recovery.resistance = Math.max(0, monster.recovery.resistance - dt);
	monster.recovery.stunned = Math.max(0, monster.recovery.stunned - dt);
	if (monster.recovery.guardOpen !== void 0) monster.recovery.guardOpen = Math.max(0, monster.recovery.guardOpen - dt);
	monster.recovery.strain = Math.max(0, monster.recovery.strain - world.content.world.recovery.fade * dt);
}
// sim/world/crowd-grid.ts
var CROWD_GRID = {
	offset: 2 ** 20,
	slack: 1.001
};
function cellOf(size, at) {
	return Math.floor(at / size) + CROWD_GRID.offset;
}
function place$2(grid, index, column, row) {
	let rows = grid.columns.get(column);
	if (rows === void 0) {
		rows = /* @__PURE__ */ new Map();
		grid.columns.set(column, rows);
	}
	const cell = rows.get(row);
	if (cell === void 0) rows.set(row, [index]);
	else cell.push(index);
}
function crowdGrid(positions, reach) {
	const size = reach * CROWD_GRID.slack;
	const grid = {
		size,
		columns: /* @__PURE__ */ new Map(),
		columnOf: [],
		rowOf: []
	};
	positions.forEach((pos, index) => {
		const column = cellOf(size, pos.x);
		const row = cellOf(size, pos.z);
		grid.columnOf.push(column);
		grid.rowOf.push(row);
		place$2(grid, index, column, row);
	});
	return grid;
}
function addToGrid(grid, index, pos) {
	const column = cellOf(grid.size, pos.x);
	const row = cellOf(grid.size, pos.z);
	grid.columnOf[index] = column;
	grid.rowOf[index] = row;
	place$2(grid, index, column, row);
}
function moveInGrid(grid, index, pos) {
	const wasColumn = grid.columnOf[index];
	const wasRow = grid.rowOf[index];
	const column = cellOf(grid.size, pos.x);
	const row = cellOf(grid.size, pos.z);
	if (wasColumn === void 0 || wasRow === void 0 || wasColumn === column && wasRow === row) return false;
	const cell = grid.columns.get(wasColumn)?.get(wasRow);
	if (cell !== void 0) {
		const at = cell.indexOf(index);
		if (at >= 0) {
			const last = cell.pop();
			if (last !== void 0 && at < cell.length) cell[at] = last;
		}
	}
	grid.columnOf[index] = column;
	grid.rowOf[index] = row;
	place$2(grid, index, column, row);
	return true;
}
var scratch = /* @__PURE__ */ new Int32Array(256);
function growScratch(needed) {
	let next = scratch.length;
	while (next < needed) next *= 2;
	const resized = new Int32Array(next);
	resized.set(scratch);
	scratch = resized;
}
function neighboursAfterView(grid, pos, after) {
	const cx = cellOf(grid.size, pos.x);
	const cz = cellOf(grid.size, pos.z);
	let count = 0;
	for (let dx = -1; dx <= 1; dx += 1) {
		const rows = grid.columns.get(cx + dx);
		if (rows === void 0) continue;
		for (let dz = -1; dz <= 1; dz += 1) {
			const cell = rows.get(cz + dz);
			if (cell === void 0) continue;
			for (let i = 0; i < cell.length; i += 1) {
				const index = cell[i];
				if (index === void 0 || index <= after) continue;
				if (count >= scratch.length) growScratch(count + 1);
				scratch[count] = index;
				count += 1;
			}
		}
	}
	const view = scratch.subarray(0, count);
	if (count > 1) view.sort();
	return view;
}
// sim/world/movement.ts
var MOVEMENT = {
	heroPairShare: .5,
	knockFriction: 9,
	knockRest: .08,
	readablePush: .05,
	arrive: 1e-4,
	separationPasses: 2,
	landingSpeed: 6,
	slideAlong: .76,
	wallLean: .2,
	turnOut: [
		.35,
		-.35,
		.7,
		-.7,
		1.05,
		-1.05
	],
	headOut: [
		.35,
		-.35,
		.7,
		-.7,
		1.05,
		-1.05,
		1.5,
		-1.5
	],
	strideCos: .76,
	glance: .5,
	closeShare: .25,
	contact: .001
};
function angleBetween(current, target) {
	let delta = (target - current) % (Math.PI * 2);
	if (delta > Math.PI) delta -= Math.PI * 2;
	if (delta < -Math.PI) delta += Math.PI * 2;
	return delta;
}
function turnToward(current, target, maxStep) {
	const delta = angleBetween(current, target);
	if (Math.abs(delta) <= maxStep) return target;
	return current + Math.sign(delta) * maxStep;
}
function steerHeading(current, target, dt, steering) {
	const delta = angleBetween(current, target);
	return turnToward(current, target, Math.max(steering.minTurnRate, Math.min(steering.maxTurnRate, steering.turnGain * Math.abs(delta))) * dt);
}
function alignedSpeed(misalignment, steering) {
	const off = Math.abs(misalignment);
	if (off <= steering.fullSpeedAngle) return 1;
	if (off >= steering.sharpAngle) return steering.sharpSpeed;
	const along = (off - steering.fullSpeedAngle) / (steering.sharpAngle - steering.fullSpeedAngle);
	const eased = along * along * (3 - 2 * along);
	return 1 + (steering.sharpSpeed - 1) * eased;
}
function faceToward$1(actor, direction, maxStep) {
	if (Math.hypot(direction.x, direction.z) <= MOVEMENT.arrive) return;
	actor.facing = turnToward(actor.facing, facingOf(direction), maxStep);
}
function stepTimers(actor, dt, controlDt = dt) {
	for (const key in actor.cooldowns) {
		const left = (actor.cooldowns[key] ?? 0) - dt;
		actor.cooldowns[key] = Math.max(0, left);
	}
	actor.stagger = Math.max(0, actor.stagger - controlDt);
	actor.root = Math.max(0, actor.root - dt);
	actor.rootGrace = Math.max(0, actor.rootGrace - dt);
	actor.knockGrace = Math.max(0, actor.knockGrace - dt);
	actor.tempoTime = Math.max(0, actor.tempoTime - (actor.tempo === 0 ? controlDt : dt));
	if (actor.tempoTime <= 0) actor.tempo = 1;
	if (actor.brand !== null) {
		actor.brand.timeLeft -= dt;
		if (actor.brand.timeLeft <= 0) actor.brand = null;
	}
	if (actor.combo === null) return;
	actor.combo.timeLeft -= dt;
	if (actor.combo.timeLeft <= 0) actor.combo = null;
}
function pushDistance(knock) {
	return Math.hypot(knock.x, knock.z) / MOVEMENT.knockFriction;
}
function readablePush(knock) {
	return pushDistance(knock) >= MOVEMENT.readablePush;
}
function knockTime(actor) {
	const speed = Math.hypot(actor.knock.x, actor.knock.z);
	if (speed < MOVEMENT.knockRest) return 0;
	return Math.log(speed / MOVEMENT.knockRest) / MOVEMENT.knockFriction;
}
function stepKnock(grid, actor, dt) {
	if (Math.hypot(actor.knock.x, actor.knock.z) < MOVEMENT.knockRest) {
		actor.knock.x = 0;
		actor.knock.z = 0;
		return;
	}
	moveWithCollision(grid, actor.pos, actor.knock.x * dt, actor.knock.z * dt);
	actor.motion = "knocked";
	const decay = Math.exp(-MOVEMENT.knockFriction * dt);
	actor.knock.x *= decay;
	actor.knock.z *= decay;
}
function beingKnocked(actor) {
	return actor.motion === "knocked";
}
function isTimeHeld(actor) {
	return actor.tempo <= 0 && actor.tempoTime > 0;
}
function cannotStep(actor) {
	return isTimeHeld(actor) || actor.root > 0 || beingKnocked(actor);
}
function strideOf(actor, from) {
	return {
		x: actor.pos.x - from.x,
		z: actor.pos.z - from.z
	};
}
function settleGaits(starts, dt) {
	for (const [actor, from] of starts) {
		const moved = Math.hypot(actor.pos.x - from.x, actor.pos.z - from.z);
		if (actor.motion === "stride" && moved <= MOVEMENT.arrive) actor.motion = "still";
		actor.gait = actor.motion === "stride" && dt > 0 ? moved / dt : 0;
	}
}
var NO_STEP = {
	moved: 0,
	tried: 0
};
function strideWithCollision(grid, pos, dx, dz) {
	const length = Math.hypot(dx, dz);
	if (length <= MOVEMENT.arrive) return;
	if (stepClear(grid, pos, dx, dz) || closeSlide(grid, pos, dx, dz) && slideOnBody(grid, pos, dx, dz)) return;
	const alongX = Math.abs(dx) / length;
	const alongZ = Math.abs(dz) / length;
	const slideX = alongX >= MOVEMENT.slideAlong && isWalkable(grid, pos.x + dx, pos.z);
	const slideZ = alongZ >= MOVEMENT.slideAlong && isWalkable(grid, pos.x, pos.z + dz);
	if (slideX && (!slideZ || alongX >= alongZ)) pos.x += dx;
	else if (slideZ) pos.z += dz;
	else turnOut(grid, pos, dx, dz);
}
function closeSlide(grid, pos, dx, dz) {
	const along = slideAlong(grid, pos, dx, dz);
	return along !== null && Math.hypot(along.x, along.z) >= Math.hypot(dx, dz) * MOVEMENT.strideCos;
}
function closesIn(grid, pos, dx, dz) {
	for (let share = 1; share >= MOVEMENT.closeShare; share /= 2) if (stepClear(grid, {
		x: pos.x,
		z: pos.z
	}, dx * share, dz * share)) return true;
	return false;
}
function freeHeading(grid, pos, wanted, probe) {
	if (closesIn(grid, pos, Math.sin(wanted) * probe, Math.cos(wanted) * probe)) return wanted;
	for (const angle of MOVEMENT.headOut) {
		const turned = wanted + angle;
		if (stepClear(grid, {
			x: pos.x,
			z: pos.z
		}, Math.sin(turned) * probe, Math.cos(turned) * probe)) return turned;
	}
	return wanted;
}
function turnOut(grid, pos, dx, dz) {
	const length = Math.hypot(dx, dz);
	for (let share = 1 / 2; share * length >= MOVEMENT.contact; share /= 2) if (stepClear(grid, pos, dx * share, dz * share)) return;
	for (const angle of MOVEMENT.turnOut) {
		const cos = Math.cos(angle);
		const sin = Math.sin(angle);
		if (stepClear(grid, pos, dx * cos + dz * sin, dz * cos - dx * sin)) return;
	}
}
function aroundWall(grid, pos, wanted, probe, reachable) {
	const dx = Math.sin(wanted);
	const dz = Math.cos(wanted);
	if (probe <= MOVEMENT.arrive || stepClear(grid, {
		x: pos.x,
		z: pos.z
	}, dx * probe, dz * probe)) return wanted;
	const along = slideAlong(grid, pos, dx * probe, dz * probe);
	if (along !== null && Math.hypot(along.x, along.z) > MOVEMENT.arrive) return facingOf(along);
	const alongX = Math.abs(dx) >= MOVEMENT.wallLean ? Math.sign(dx) * probe : 0;
	const alongZ = Math.abs(dz) >= MOVEMENT.wallLean ? Math.sign(dz) * probe : 0;
	const openX = alongX !== 0 && isWalkable(grid, pos.x + alongX, pos.z);
	const openZ = alongZ !== 0 && isWalkable(grid, pos.x, pos.z + alongZ);
	if (openX && (!openZ || Math.abs(dx) >= Math.abs(dz))) return facingOf({
		x: alongX,
		z: 0
	});
	if (openZ) return facingOf({
		x: 0,
		z: alongZ
	});
	return reachable ? freeHeading(grid, pos, wanted, probe) : wanted;
}
function steerToward(grid, actor, wanted, travel, dt, steering) {
	const pace = travel * paceAt(grid, actor.pos.x, actor.pos.z);
	const heading = aroundWall(grid, actor.pos, wanted, pace, true);
	actor.facing = steerHeading(actor.facing, heading, dt, steering);
	const reach = pace * alignedSpeed(angleBetween(actor.facing, heading), steering);
	const fromX = actor.pos.x;
	const fromZ = actor.pos.z;
	strideWithCollision(grid, actor.pos, Math.sin(actor.facing) * reach, Math.cos(actor.facing) * reach);
	const moved = Math.hypot(actor.pos.x - fromX, actor.pos.z - fromZ);
	if (moved > MOVEMENT.arrive) actor.motion = "stride";
	return {
		moved,
		tried: reach
	};
}
function steerAlong(grid, actor, path, travel, dt, steering, limit) {
	while (path.length > 1) {
		const passed = path[0];
		const after = path[1];
		if (passed === void 0 || after === void 0 || distance(actor.pos, passed) > steering.passRadius || !lineWalkable(grid, actor.pos, after)) break;
		path.shift();
	}
	let next = path[0];
	while (next !== void 0 && distance(actor.pos, next) <= MOVEMENT.arrive) {
		path.shift();
		next = path[0];
	}
	if (next === void 0) return NO_STEP;
	const dx = next.x - actor.pos.x;
	const dz = next.z - actor.pos.z;
	const gap = Math.hypot(dx, dz);
	const drive = limit?.() ?? 1;
	const settling = path.length === 1 && gap <= steering.settleRadius;
	const pace = travel * paceAt(grid, actor.pos.x, actor.pos.z);
	const wanted = settling ? facingOf({
		x: dx,
		z: dz
	}) : aroundWall(grid, actor.pos, facingOf({
		x: dx,
		z: dz
	}), Math.min(pace * drive, gap), isWalkable(grid, next.x, next.z));
	if (!settling) actor.facing = steerHeading(actor.facing, wanted, dt, steering);
	const reach = pace * Math.min(drive, settling ? 1 : alignedSpeed(angleBetween(actor.facing, wanted), steering));
	const fromX = actor.pos.x;
	const fromZ = actor.pos.z;
	const facingNext = Math.cos(angleBetween(actor.facing, facingOf({
		x: dx,
		z: dz
	}))) >= MOVEMENT.strideCos;
	if (settling && !facingNext) {
		path.shift();
		return NO_STEP;
	}
	if (settling) {
		const share = Math.min(1, reach / gap);
		moveWithCollision(grid, actor.pos, dx * share, dz * share);
	} else if (gap <= reach && facingNext) strideWithCollision(grid, actor.pos, dx, dz);
	else strideWithCollision(grid, actor.pos, Math.sin(actor.facing) * reach, Math.cos(actor.facing) * reach);
	if (distance(actor.pos, next) <= MOVEMENT.arrive) path.shift();
	const moved = Math.hypot(actor.pos.x - fromX, actor.pos.z - fromZ);
	if (moved > MOVEMENT.arrive) actor.motion = "stride";
	return {
		moved,
		tried: Math.min(gap, reach)
	};
}
function settlingLeap(actor) {
	return actor.kind === "monster" && actor.def.boss === null && actor.action?.phase === "recovery" && actor.action.travelSpeed > 0 && actor.action.skill.leap !== null;
}
function movable(actor) {
	return (actor.motion !== "still" || settlingLeap(actor)) && !isDashing(actor) && steadiness(actor) > 0;
}
function yieldTo(grid, budget, actor, wanted, awayX, awayZ) {
	if (settlingLeap(actor)) {
		const left = budget.left.get(actor) ?? MOVEMENT.landingSpeed * budget.dt;
		const step = Math.min(wanted, left);
		budget.left.set(actor, left - step);
		if (step <= 0) return;
		const { x, z } = actor.pos;
		moveWithCollision(grid, actor.pos, awayX * step, awayZ * step);
		if (actor.motion === "still" && (actor.pos.x !== x || actor.pos.z !== z)) actor.motion = "lunge";
		return;
	}
	if (actor.motion !== "stride") {
		moveWithCollision(grid, actor.pos, awayX * wanted, awayZ * wanted);
		return;
	}
	const step = budget.strides.get(actor);
	if (step === void 0) return;
	let length = budget.strideLen.get(actor);
	if (length === void 0) {
		length = Math.hypot(step.x, step.z);
		budget.strideLen.set(actor, length);
	}
	if (length <= MOVEMENT.arrive) return;
	const into = -(step.x * awayX + step.z * awayZ) / length;
	if (into <= 0) return;
	const left = budget.left.get(actor) ?? length;
	if (into <= MOVEMENT.glance) {
		const shed = Math.min(wanted, into * left);
		budget.left.set(actor, left - shed / into);
		moveWithCollision(grid, actor.pos, awayX * shed, awayZ * shed);
		return;
	}
	const back = Math.min(wanted / into, left);
	budget.left.set(actor, left - back);
	moveWithCollision(grid, actor.pos, -step.x / length * back, -step.z / length * back);
}
function pushApart(grid, a, b, shareA, budget, moveBoth = true) {
	const aMoves = movable(a);
	const bMoves = movable(b);
	if (!aMoves && !bMoves) return false;
	const dx = b.pos.x - a.pos.x;
	const dz = b.pos.z - a.pos.z;
	const gap = Math.hypot(dx, dz);
	const overlap = a.radius + b.radius - gap;
	if (overlap <= 0) return false;
	const nx = gap > MOVEMENT.arrive ? dx / gap : 1;
	const nz = gap > MOVEMENT.arrive ? dz / gap : 0;
	const share = !bMoves ? 1 : !aMoves ? 0 : shareA;
	if (share > 0) yieldTo(grid, budget, a, overlap * share, -nx, -nz);
	if (moveBoth && share < 1) yieldTo(grid, budget, b, overlap * (1 - share), nx, nz);
	return true;
}
function apart(a, b) {
	const reach = a.radius + b.radius;
	return Math.abs(b.pos.x - a.pos.x) >= reach || Math.abs(b.pos.z - a.pos.z) >= reach;
}
function separateFrom(grid, crowd, living, first, a, budget) {
	let near = neighboursAfterView(crowd, a.pos, first);
	let next = 0;
	let pushed = false;
	while (next < near.length) {
		const second = near[next];
		next += 1;
		const b = second === void 0 ? void 0 : living[second];
		if (second === void 0 || b === void 0 || apart(a, b)) continue;
		if (!pushApart(grid, a, b, pushShare(a, b), budget)) continue;
		pushed = true;
		moveInGrid(crowd, second, b.pos);
		if (!moveInGrid(crowd, first, a.pos)) continue;
		near = neighboursAfterView(crowd, a.pos, second);
		next = 0;
	}
	return pushed;
}
function holdAgainst(grid, crowd, living, first, a, budget) {
	const near = neighboursAfterView(crowd, a.pos, first);
	let pushed = false;
	for (let i = 0; i < near.length; i += 1) {
		const second = near[i];
		const b = second === void 0 ? void 0 : living[second];
		if (second === void 0 || b === void 0 || !movable(b) || apart(a, b) || !pushApart(grid, a, b, pushShare(a, b), budget)) continue;
		pushed = true;
		moveInGrid(crowd, second, b.pos);
	}
	return pushed;
}
function separateActors(world, dt, strides) {
	const living = world.monsters.filter((monster) => monster.alive && (monster.def.boss !== null || monster.motion !== "lunge") && !passesThrough(monster));
	const budget = {
		dt,
		strides,
		strideLen: /* @__PURE__ */ new Map(),
		left: /* @__PURE__ */ new Map()
	};
	const heroes = world.heroes.filter((hero) => hero.alive && !passesThrough(hero));
	let hasMovers = false;
	let widest = 0;
	for (const monster of living) {
		if (movable(monster)) hasMovers = true;
		widest = Math.max(widest, monster.radius);
	}
	const crowd = hasMovers && widest > 0 ? crowdGrid(living.map((monster) => monster.pos), 2 * widest) : null;
	let pushed = true;
	for (let pass = 0; pushed && pass < MOVEMENT.separationPasses; pass += 1) {
		pushed = false;
		for (let first = 0; first < living.length; first += 1) {
			const a = living[first];
			if (a === void 0) continue;
			if (crowd !== null && (movable(a) ? separateFrom(world.grid, crowd, living, first, a, budget) : holdAgainst(world.grid, crowd, living, first, a, budget))) pushed = true;
			for (const hero of heroes) {
				if (apart(hero, a)) continue;
				if (!pushApart(world.grid, hero, a, heroShare(a), budget)) continue;
				pushed = true;
				if (crowd !== null) moveInGrid(crowd, first, a.pos);
			}
		}
		for (let first = 0; first < heroes.length; first += 1) {
			const a = heroes[first];
			if (a === void 0) continue;
			for (let second = first + 1; second < heroes.length; second += 1) {
				const b = heroes[second];
				if (b !== void 0 && !apart(a, b) && pushApart(world.grid, a, b, MOVEMENT.heroPairShare, budget)) pushed = true;
			}
		}
	}
}
function predictContacts(world, hero, dt) {
	if (hero.motion !== "stride" || passesThrough(hero)) return;
	const budget = {
		dt,
		strides: /* @__PURE__ */ new Map([[hero, hero.walked]]),
		strideLen: /* @__PURE__ */ new Map(),
		left: /* @__PURE__ */ new Map()
	};
	for (let pass = 0; pass < MOVEMENT.separationPasses; pass += 1) {
		for (const enemy of world.monsters) {
			if (!enemy.alive || apart(hero, enemy) || enemy.def.boss === null && enemy.motion === "lunge" || passesThrough(enemy)) continue;
			pushApart(world.grid, hero, enemy, heroShare(enemy), budget, false);
		}
		for (const other of world.heroes) {
			if (other.id === hero.id || !other.alive || apart(hero, other) || passesThrough(other)) continue;
			pushApart(world.grid, hero, other, MOVEMENT.heroPairShare, budget, false);
		}
	}
}
function gridFor(world, actor) {
	return actor.kind === "monster" ? routedGrid(world.grid) : world.grid;
}
// sim/world/momentum.ts
var MOMENTUM = {
	arrive: .5,
	moved: 1e-4,
	fullTurn: Math.PI * 2
};
var STILL = {
	turn: 1,
	reach: 1
};
function momentumStep(def, value) {
	let step = STILL;
	for (const tier of def.tiers) if (value >= tier.at) step = tier;
	return step;
}
function momentumDef(player) {
	const id = player.momentum.skill;
	if (id === null) return null;
	return player.skills.find((skill) => skill !== null && skill.id === id)?.momentum ?? null;
}
function momentumOf(actor, skill) {
	if (actor.kind !== "player" || skill.momentum === null || actor.momentum.skill !== skill.id) return 0;
	return actor.momentum.value;
}
function momentumShare(player) {
	const def = momentumDef(player);
	return def === null ? 0 : Math.min(1, player.momentum.value / def.cap);
}
function feedMomentum(world, actor, skill, hits, killed = false, scale = 1) {
	const def = skill.momentum;
	if (actor.kind !== "player" || def === null || hits <= 0) return;
	const state = actor.momentum;
	if (state.skill !== skill.id) {
		state.skill = skill.id;
		state.value = 0;
	}
	state.value = Math.min(def.cap, state.value + def.perHit * hits);
	state.quiet = 0;
	actor.mana = Math.min(actor.stats.maxMana, actor.mana + scale * Math.min(skill.manaCost, def.manaPerHit + (killed ? def.manaOnKill ?? 0 : 0)));
	leechActor(world, actor, def.lifePerHit * hits);
}
function spentSkill(skill, held, share) {
	const spend = skill.spend;
	if (spend === null || held <= 0) return skill;
	const power = 1 + spend.damage * held;
	const weight = Math.sqrt(power);
	const wide = widenedSkill(skill, 1 + spend.area * held);
	return {
		...wide,
		delivery: lengthened(wide.delivery, 1 + spend.range * held),
		damage: {
			...skill.damage,
			weaponPercent: skill.damage.weaponPercent * power,
			flatMin: skill.damage.flatMin * power,
			flatMax: skill.damage.flatMax * power
		},
		shake: skill.shake * weight,
		hitStop: skill.hitStop * weight,
		stun: skill.stun > 0 ? skill.stun + spend.stun * share : 0,
		spent: share
	};
}
function spendMomentum(actor, skill) {
	if (actor.kind !== "player" || skill.spend === null) return skill;
	const state = actor.momentum;
	const def = momentumDef(actor);
	const held = def === null ? 0 : state.value;
	const share = def === null ? 0 : Math.min(1, held / def.cap);
	state.value = 0;
	return spentSkill(skill, held, share);
}
function stepMomentum(player, dt) {
	const state = player.momentum;
	if (state.value <= 0) return;
	const def = momentumDef(player);
	if (def === null) {
		state.skill = null;
		state.value = 0;
		return;
	}
	state.quiet += dt;
	const draining = Math.min(dt, state.quiet - def.grace);
	state.value = Math.min(def.cap, Math.max(0, state.value - def.drain * Math.max(0, draining)));
}
function steadied(actor) {
	if (actor.kind !== "player" || actor.momentum.value <= 0) return false;
	const def = momentumDef(actor);
	return def !== null && actor.momentum.value >= def.steady;
}
function glidesWith(press) {
	return press?.type === "travel" || press?.type === "channel" && press.move > 0 && press.strafe !== true;
}
function glideSpeed(action) {
	const press = action.skill.press;
	if (press?.type !== "channel" && press?.type !== "travel" || action.phase === "recovery") return 0;
	return press.move;
}
function aimGlide(player, dest) {
	const action = player.action;
	if (action === null || glideSpeed(action) <= 0) return false;
	action.goal = {
		x: dest.x,
		z: dest.z
	};
	return true;
}
function glide(grid, player, dt, turnRate, pace = 1) {
	const action = player.action;
	if (action === null || action.goal === null || player.root > 0 || player.tempo <= 0) return false;
	const share = glideSpeed(action);
	const goal = action.goal;
	const gap = distance(player.pos, goal);
	if (share <= 0 || gap <= MOMENTUM.arrive) return false;
	const step = Math.min(gap, player.stats.moveSpeed * pace * share * player.tempo * dt);
	const from = {
		x: player.pos.x,
		z: player.pos.z
	};
	const toward = {
		x: (goal.x - from.x) / gap,
		z: (goal.z - from.z) / gap
	};
	moveWithCollision(grid, player.pos, toward.x * step, toward.z * step);
	if (distance(from, player.pos) <= MOMENTUM.moved) return false;
	if (glidesWith(action.skill.press)) player.facing = turnToward(player.facing, facingOf(toward), turnRate * dt);
	else player.motion = "stride";
	return true;
}
function wrapTurn(angle) {
	const wrapped = angle % MOMENTUM.fullTurn;
	if (wrapped > Math.PI) return wrapped - MOMENTUM.fullTurn;
	if (wrapped <= -Math.PI) return wrapped + MOMENTUM.fullTurn;
	return wrapped;
}
function toRecovery(actor, action) {
	settleTurn(actor, action);
	action.phase = "recovery";
	action.timeLeft = Math.max(0, action.timeLeft) + action.recovery;
}
function settleTurn(actor, action) {
	if (action.turned === 0) return;
	actor.facing = wrapTurn(actor.facing + action.turned);
	action.turned = 0;
}
// sim/content/run-table-types.ts
var RUN_PICKS = [
	"none",
	"monster",
	"family"
];
var TEMPER_PILLARS = [
	"edge",
	"ward",
	"pace",
	"fortune"
];
var FORK_POWERS = [
	"smouldering",
	"swift",
	"brutal",
	"unyielding"
];
// sim/world/descent-verge.ts
var VERGE = {
	packClear: 5,
	startClear: 5,
	propClear: 3.5,
	gateClear: 5,
	arenaClear: 10,
	groupClear: 12,
	quarterTurn: 90,
	tilt: 16,
	fullTurn: 360
};
function dressVerge(rows, props, packs, floor, start, cell, pairs) {
	const groups = [];
	const gates = floor.forks.flatMap(({ cut, left, right }) => [{
		x: left,
		z: cut
	}, {
		x: right,
		z: cut
	}]);
	let previous = -1;
	const clear = (point) => !within$2(start, point, VERGE.startClear) && !packs.some((pack) => within$2(pack, point, VERGE.packClear)) && !gates.some((gate) => within$2(gate, point, VERGE.gateClear)) && !groups.some((group) => within$2(group, point, VERGE.groupClear)) && !props.some((prop) => within$2(prop, point, VERGE.propClear));
	const dressSide = (lower, upper, side) => {
		const pick = Math.floor(terrainHash(upper, start.x + side, start.z) * pairs.length);
		const next = pick === previous ? (pick + 1) % pairs.length : pick;
		const pair = pairs[next];
		if (pair === void 0) return;
		let best;
		for (let row = Math.ceil(lower / cell - .5); (row + .5) * cell < upper; row += 1) {
			const line = rows[row];
			if (line === void 0 || !line.includes("r")) continue;
			const centre = (line.indexOf("r") + line.lastIndexOf("r")) / 2;
			for (const [col, tile] of line.entries()) {
				if (tile !== "v" || (col - centre) * side <= 0) continue;
				const roads = [
					line[col - 1],
					line[col + 1],
					rows[row - 1]?.[col],
					rows[row + 1]?.[col]
				].filter((near) => near === "r");
				if (roads.length === 0) continue;
				const first = {
					x: (col + .5) * cell,
					z: (row + .5) * cell
				};
				const score = roads.length + terrainHash(col, row, start.z);
				if ((best?.score ?? 0) >= score || !clear(first)) continue;
				for (const [dx, dz] of [
					[side, 0],
					[0, 1],
					[-side, 0],
					[0, -1]
				]) {
					if (rows[row + dz]?.[col + dx] !== "v") continue;
					const second = {
						x: first.x + dx * pair.spacing,
						z: first.z + dz * pair.spacing
					};
					if (second.z < lower || second.z >= upper || !clear(second)) continue;
					best = {
						first,
						second,
						score
					};
					break;
				}
			}
		}
		if (best === void 0) return;
		const { first, second } = best;
		const angle = terrainHash(first.x, first.z, start.z) * VERGE.fullTurn;
		const tilt = (terrainHash(second.x, second.z, start.x) - .5) * VERGE.tilt;
		props.push({
			prop: pair.main,
			...first,
			y: 0,
			rotationDegrees: Math.floor(angle / VERGE.quarterTurn) * VERGE.quarterTurn + tilt,
			when: []
		});
		props.push({
			prop: pair.detail,
			...second,
			y: 0,
			rotationDegrees: angle,
			when: []
		});
		groups.push(first);
		previous = next;
	};
	const strip = (lower, upper) => {
		dressSide(lower, upper, -1);
		dressSide(lower, upper, 1);
	};
	for (const [index, fork] of floor.forks.entries()) {
		if (index === 0) strip(fork.cut, start.z + cell);
		const lower = (floor.forks[index + 1]?.cut ?? floor.arena) + VERGE.arenaClear;
		const middle = (lower + fork.cut) / 2;
		strip(middle, fork.cut);
		strip(lower, middle);
	}
}
// sim/world/descent-trail.ts
var TRACK = {
	through: [
		0,
		0,
		1,
		1,
		1
	],
	around: [
		0,
		2,
		3,
		4,
		4
	],
	steps: [
		[0, 0],
		[0, -1],
		[0, 1],
		[-1, 0],
		[1, 0]
	]
};
function wearTrail(rows, track, courts, stair, approach) {
	const wear = (x, z) => {
		for (const [dx, dz] of TRACK.steps) {
			const line = rows[z + dz];
			const col = x + dx;
			if (line !== void 0 && line[col] !== void 0 && line[col] !== " ") line[col] = "r";
		}
	};
	for (const { x, z } of track) wear(x, z);
	for (const { x, z, island, side } of courts) {
		const offsets = island ? TRACK.around : TRACK.through;
		for (const [step, offset] of offsets.entries()) {
			const column = x - side * offset;
			const distance = offsets.length - 1 - step;
			wear(column, z + distance);
			wear(column, z - distance);
		}
	}
	for (let step = 0; step <= approach; step += 1) wear(stair.x, stair.z + step);
	for (const [z, row] of rows.entries()) for (const [x, tile] of row.entries()) {
		if (tile !== "r") continue;
		if (row[x - 1] === " " || row[x + 1] === " " || rows[z - 1]?.[x] === " " || rows[z + 1]?.[x] === " ") row[x] = "v";
	}
}
var descent_scenes_default = {
	trails: [
		{
			"id": "mine",
			"pairs": [
				{
					"main": "cave_plank_pile",
					"detail": "cave_pickaxe_heads",
					"spacing": 1.66
				},
				{
					"main": "cave_moss_a",
					"detail": "cave_shroom_red",
					"spacing": 1.13
				},
				{
					"main": "cave_slab_pile",
					"detail": "cave_shield_broken",
					"spacing": 1.61
				},
				{
					"main": "cave_ribcage",
					"detail": "cave_chain_coil",
					"spacing": 1.28
				}
			]
		},
		{
			"id": "stormworks",
			"pairs": [
				{
					"main": "lava_slab_pile",
					"detail": "lava_pickaxe_heads",
					"spacing": 1.62
				},
				{
					"main": "lava_sack_split",
					"detail": "lava_rubble_grit",
					"spacing": 1.1
				},
				{
					"main": "lava_barrel_wreck",
					"detail": "lava_chain_coil",
					"spacing": 1.44
				},
				{
					"main": "lava_chunk_cool",
					"detail": "cave_pickaxe",
					"spacing": 1.47
				}
			]
		},
		{
			"id": "rearguard",
			"pairs": [
				{
					"main": "lava_shield_broken",
					"detail": "lava_spear_down",
					"spacing": 1.65
				},
				{
					"main": "ash_ribcage",
					"detail": "ash_skull",
					"spacing": 1.12
				},
				{
					"main": "lava_plank_pile",
					"detail": "lava_rubble_shard",
					"spacing": 1.58
				},
				{
					"main": "lava_roots_charred",
					"detail": "ash_skull",
					"spacing": 1.24
				}
			]
		},
		{
			"id": "woodland",
			"pairs": [
				{
					"main": "hideout_moss_a",
					"detail": "withered_sedge",
					"spacing": 1.12
				},
				{
					"main": "branches",
					"detail": "hideout_moss_b",
					"spacing": 1.53
				},
				{
					"main": "still_shards",
					"detail": "withered_sedge",
					"spacing": 1.12
				},
				{
					"main": "hideout_moss_b",
					"detail": "path_stone",
					"spacing": 1.08
				}
			]
		},
		{
			"id": "wharf",
			"pairs": [
				{
					"main": "hideout_plank_pile",
					"detail": "hideout_chain_coil",
					"spacing": 1.58
				},
				{
					"main": "cave_sack_open",
					"detail": "basket",
					"spacing": 1.16
				},
				{
					"main": "lampbreak_barrel_wreck",
					"detail": "pail",
					"spacing": 1.52
				},
				{
					"main": "hideout_chain_coil",
					"detail": "withered_sedge",
					"spacing": 1.14
				}
			]
		}
	],
	scenes: [
		{
			"id": "market",
			"rim": [
				"street_ruin_near",
				"street_tree_near",
				"still_slab_pile",
				"lampbreak_barrel_wreck"
			],
			"boundary": "bleeding_street",
			"bank": "black_rock",
			"road": "cobble",
			"verge": "dirt",
			"court": "ruined_road",
			"landmark": "still_cart",
			"ruin": "crate",
			"rubble": "lampbreak_barrel_wreck",
			"lamp": "gate_lantern_lit"
		},
		{
			"id": "cloister",
			"rim": [
				"hall_column_rim",
				"street_ruin_near",
				"still_slab_pile",
				"hall_column_broken"
			],
			"boundary": "first_margin",
			"bank": "basalt",
			"road": "worn_marble",
			"verge": "lichen_stone",
			"court": "hall_inlay",
			"landmark": "hall_column",
			"ruin": "hall_column_broken",
			"rubble": "rubble_shard",
			"lamp": "hall_brazier"
		},
		{
			"id": "quarry",
			"rim": [
				"cave_spire",
				"cave_column",
				"cave_crystal_big",
				"cave_rock_chunk_a"
			],
			"boundary": "expedition_siftworks",
			"bank": "cave_bed",
			"road": "cave_track",
			"verge": "cave_gravel",
			"court": "cave_stone",
			"landmark": "cave_crystal_big",
			"ruin": "cave_column",
			"rubble": "cave_shards",
			"lamp": "cave_lantern"
		},
		{
			"id": "hourfall_cloister",
			"trail": "mine",
			"rim": [
				"hall_column_rim",
				"street_ruin_near",
				"still_slab_pile",
				"hall_column_broken"
			],
			"boundary": "first_margin",
			"bank": "basalt",
			"road": "pale_flagstone",
			"verge": "lichen_stone",
			"court": "mended_road",
			"landmark": "hall_column",
			"ruin": "hall_column_broken",
			"rubble": "rubble_shard",
			"lamp": "hall_brazier"
		},
		{
			"id": "hourfall_quarry",
			"trail": "mine",
			"rim": [
				"cave_spire",
				"cave_column",
				"cave_crystal_big",
				"cave_rock_chunk_a"
			],
			"boundary": "expedition_siftworks",
			"bank": "cave_bed",
			"road": "hall_dust",
			"verge": "cave_gravel",
			"court": "cave_wet_floor",
			"landmark": "cave_crystal_big",
			"ruin": "cave_column",
			"rubble": "cave_shards",
			"lamp": "cave_lantern"
		},
		{
			"id": "foundry",
			"rim": [
				"lava_spire_tall",
				"basalt_spires",
				"lava_charred_tree_near",
				"lava_rubble_heap"
			],
			"boundary": "crossing_works",
			"bank": "scorch_bed",
			"road": "basalt_causeway",
			"verge": "cooled_crust",
			"court": "scorched_stone",
			"landmark": "basalt_spire",
			"ruin": "basalt_column",
			"rubble": "lava_shards",
			"lamp": "brazier"
		},
		{
			"id": "storm_quarry",
			"trail": "stormworks",
			"rim": [
				"cave_spire",
				"cave_column",
				"cave_crystal_big",
				"cave_rock_chunk_a"
			],
			"boundary": "expedition_siftworks",
			"bank": "cave_bed",
			"road": "pale_flagstone",
			"verge": "cave_wet_rock",
			"court": "cave_stone",
			"landmark": "cave_crystal_big",
			"ruin": "cave_column",
			"rubble": "cave_shards",
			"lamp": "cave_lantern"
		},
		{
			"id": "storm_causeway",
			"trail": "rearguard",
			"rim": [
				"lava_spire_tall",
				"basalt_spires",
				"lava_charred_tree_near",
				"lava_rubble_heap"
			],
			"boundary": "crossing_works",
			"bank": "scorch_bed",
			"road": "basalt_causeway",
			"verge": "cooled_crust",
			"court": "scorched_stone",
			"landmark": "basalt_spire",
			"ruin": "basalt_column",
			"rubble": "lava_shards",
			"lamp": "brazier"
		},
		{
			"id": "reach_copse",
			"trail": "woodland",
			"rim": [
				"mended_dead_tree_near_small",
				"still_tree_tall_rim",
				"still_rock_chunk_a",
				"stump"
			],
			"boundary": "torn_hearth",
			"bank": "black_rock",
			"road": "cave_pebbles",
			"verge": "ground_moss",
			"court": "cave_rock",
			"landmark": "still_tree_tall",
			"ruin": "stump",
			"rubble": "still_scree",
			"lamp": "post_lantern_lit"
		},
		{
			"id": "reach_quay",
			"trail": "wharf",
			"rim": [
				"street_ruin_near",
				"sunken_cart",
				"reeds",
				"still_slab_pile"
			],
			"boundary": "wicks_harbour",
			"bank": "sluice_water",
			"road": "flagstone",
			"verge": "cave_wet_floor",
			"court": "mended_road",
			"landmark": "sunken_cart",
			"ruin": "barrel",
			"rubble": "reeds",
			"lamp": "wick_lantern_lit"
		},
		{
			"id": "copse",
			"rim": [
				"street_tree_near",
				"still_tree_tall_rim",
				"still_rock_chunk_a",
				"stump"
			],
			"boundary": "torn_hearth",
			"bank": "black_rock",
			"road": "worn_path",
			"verge": "meadow",
			"court": "lichen_stone",
			"landmark": "still_tree_tall",
			"ruin": "stump",
			"rubble": "still_scree",
			"lamp": "post_lantern_lit"
		},
		{
			"id": "quay",
			"rim": [
				"street_ruin_near",
				"sunken_cart",
				"reeds",
				"still_slab_pile"
			],
			"boundary": "wicks_harbour",
			"bank": "sluice_water",
			"road": "wet_planks",
			"verge": "mud",
			"court": "cobble",
			"landmark": "sunken_cart",
			"ruin": "barrel",
			"rubble": "reeds",
			"lamp": "wick_lantern_lit"
		}
	],
	hosts: [
		{
			"startsWith": ["under_hall"],
			"zones": [],
			"scene": "hourfall_cloister",
			"alternate": "hourfall_quarry"
		},
		{
			"startsWith": ["lava_depths"],
			"zones": [],
			"scene": "quarry",
			"alternate": "foundry"
		},
		{
			"startsWith": ["storm_"],
			"zones": [],
			"scene": "storm_quarry",
			"alternate": "storm_causeway"
		},
		{
			"startsWith": ["still_reach"],
			"zones": [],
			"scene": "reach_copse",
			"alternate": "reach_quay"
		},
		{
			"startsWith": [],
			"zones": ["open_crossing"],
			"scene": "copse",
			"alternate": "quay"
		},
		{
			"startsWith": ["mended_ways"],
			"zones": ["torn_hearth", "lampbreak_road"],
			"scene": "market",
			"alternate": "copse"
		},
		{
			"startsWith": [],
			"zones": ["dam_of_hours"],
			"scene": "foundry",
			"alternate": "quay"
		}
	],
	otherwise: {
		"scene": "market",
		"alternate": "cloister"
	}
};
// sim/content/descent-scenes.ts
function readTrail(value, where) {
	const row = fields(value, where);
	const pairs = each(row["pairs"], `${where}.pairs`, (entry, at) => {
		const pair = fields(entry, at);
		return {
			main: text(pair, "main", at),
			detail: text(pair, "detail", at),
			spacing: positive(pair, "spacing", at)
		};
	});
	if (pairs.length === 0) throw new ContentError(where, "expected roadside details");
	return {
		id: text(row, "id", where),
		pairs
	};
}
function readScene(value, where, trails) {
	const row = fields(value, where);
	const name = nullableText(row, "trail", where);
	const trail = name === null ? [] : trails.get(name)?.pairs;
	if (trail === void 0) throw new ContentError(`${where}.trail`, "expected the id of a trail");
	return {
		trail,
		id: text(row, "id", where),
		rim: textList(row, "rim", where),
		boundary: text(row, "boundary", where),
		bank: text(row, "bank", where),
		road: text(row, "road", where),
		verge: text(row, "verge", where),
		court: text(row, "court", where),
		landmark: text(row, "landmark", where),
		ruin: text(row, "ruin", where),
		rubble: text(row, "rubble", where),
		lamp: text(row, "lamp", where)
	};
}
function readDescentScenes(value) {
	const source = fields(value, "descent scenes");
	const trails = byId(each(source["trails"], "descent trails", readTrail), "descent trails");
	const scenes = byId(each(source["scenes"], "descent scenes", (entry, where) => readScene(entry, where, trails)), "descent scenes");
	const named = (row, key, where) => {
		const scene = scenes.get(text(row, key, where));
		if (scene === void 0) throw new ContentError(`${where}.${key}`, "expected the id of a scene");
		return scene;
	};
	const pair = (entry, where) => {
		const row = fields(entry, where);
		return {
			scene: named(row, "scene", where),
			alternate: named(row, "alternate", where)
		};
	};
	return {
		scenes,
		hosts: each(source["hosts"], "descent hosts", (entry, where) => {
			const row = fields(entry, where);
			return {
				startsWith: textList(row, "startsWith", where),
				zones: textList(row, "zones", where),
				...pair(entry, where)
			};
		}),
		otherwise: pair(source["otherwise"], "descent scenes.otherwise")
	};
}
var DESCENT_SCENES = readDescentScenes(descent_scenes_default);
// sim/world/descent-scene.ts
function hosts(host, id) {
	return host.zones.includes(id) || host.startsWith.some((start) => id.startsWith(start));
}
function setting(id, alternate) {
	const pair = DESCENT_SCENES.hosts.find((host) => hosts(host, id)) ?? DESCENT_SCENES.otherwise;
	return alternate ? pair.alternate : pair.scene;
}
// sim/world/descent-compose.ts
var WIDTH = 85;
var SUMMIT = 12;
var STAIR_BACK = 5;
var AXIS = 42;
var COURTS = [
	"island",
	"terrace",
	"gallery",
	"crossing",
	"hollow"
];
function mix(a, b, t) {
	return Math.round(a + (b - a) * t);
}
function smallVoids(rows) {
	const width = rows[0]?.length ?? 0;
	const seen = new Uint8Array(width * rows.length);
	const gaps = [];
	for (let index = 0; index < seen.length; index += 1) {
		if (seen[index] === 1 || rows[Math.floor(index / width)]?.[index % width] !== " ") continue;
		const pocket = [{
			x: index % width,
			z: Math.floor(index / width)
		}];
		seen[index] = 1;
		let broad = false;
		let outside = false;
		for (const { x, z } of pocket) {
			if (x === 0 || x === width - 1 || z === 0 || z === rows.length - 1) outside = true;
			if (rows[z]?.[x + 1] === " " && rows[z + 1]?.[x] === " " && rows[z + 1]?.[x + 1] === " ") broad = true;
			for (const [dx, dz] of [
				[0, 1],
				[1, 0],
				[0, -1],
				[-1, 0]
			]) {
				const next = (z + dz) * width + x + dx;
				if (seen[next] === 1 || rows[z + dz]?.[x + dx] !== " ") continue;
				seen[next] = 1;
				pocket.push({
					x: x + dx,
					z: z + dz
				});
			}
		}
		if (!outside && (!broad || pocket.length < 9)) gaps.push(...pocket);
	}
	return gaps;
}
function smoothBanks(rows) {
	const open = (x, z) => (rows[z]?.[x] ?? " ") !== " ";
	let changed;
	do {
		changed = false;
		for (const [z, row] of rows.entries()) for (const [x, tile] of row.entries()) {
			if (tile !== " ") continue;
			if (open(x - 1, z) && open(x + 1, z) || open(x, z - 1) && open(x, z + 1)) {
				row[x] = "v";
				changed = true;
			}
		}
	} while (changed);
	for (const { x, z } of smallVoids(rows)) {
		const row = rows[z];
		if (row !== void 0) row[x] = "v";
	}
}
function composeFloor(id, enemies, rng, count, path) {
	const scene = setting(id, rng.chance(.5));
	const hasTrail = scene.trail.length > 0;
	const track = [];
	const courts = [];
	const lengths = Array.from({ length: count }, () => rng.int(29, 36));
	const start = 22 + lengths.reduce((a, b) => a + b, 0);
	const rows = Array.from({ length: start + 8 }, () => Array.from({ length: WIDTH }, () => " "));
	const props = [];
	const packs = [];
	const forks = [];
	const powers = [...path.powers];
	const at = (n) => (n + .5) * path.cell;
	const place = (prop, x, z, rotationDegrees = 0) => {
		props.push({
			prop,
			x: at(x),
			z: at(z),
			y: 0,
			rotationDegrees,
			when: []
		});
	};
	const party = (x, z) => {
		const enemy = enemies[rng.int(0, enemies.length - 1)];
		if (enemy !== void 0) packs.push({
			x: at(x),
			z: at(z),
			members: [{
				monster: enemy.id,
				count: rng.int(3, 5),
				mods: []
			}],
			when: []
		});
	};
	const stamp = (x, z, rx, rz, tile, power = 2) => {
		for (let dz = -rz; dz <= rz; dz += 1) {
			const row = rows[z + dz];
			if (row === void 0) continue;
			for (let dx = -rx; dx <= rx; dx += 1) {
				if (Math.abs(dx / rx) ** power + Math.abs(dz / rz) ** power > 1.05) continue;
				const col = x + dx;
				if (col >= 0 && col < WIDTH && (tile !== "v" || row[col] === " ")) row[col] = tile;
			}
		}
	};
	const trail = (a, b, width) => {
		const steps = Math.max(1, Math.abs(a.x - b.x), Math.abs(a.z - b.z));
		for (let i = 0; i <= steps; i += 1) {
			const x = mix(a.x, b.x, i / steps);
			const z = mix(a.z, b.z, i / steps);
			if (hasTrail) track.push({
				x,
				z
			});
			stamp(x, z, width, width, "v");
			stamp(x, z, rng.chance(.2) ? 2 : 1, 1, "r");
		}
	};
	const cluster = (x, z, side) => {
		place(scene.landmark, x, z, rng.int(0, 359));
		place(scene.ruin, x - side * .7, z + 1.4, rng.int(-30, 30));
		place(scene.rubble, x - side * 1.2, z - .7, rng.int(0, 359));
	};
	const origin = AXIS + rng.int(-14, 14);
	let hub = {
		x: origin,
		z: start
	};
	let previous = -1;
	for (const length of lengths) {
		const direction = hub.x < AXIS ? 1 : -1;
		const shift = rng.int(0, 3);
		const endX = shift === 0 ? hub.x + rng.int(-5, 5) : AXIS + direction * rng.int(6, 16);
		const next = {
			x: Math.max(26, Math.min(58, endX)),
			z: hub.z - length
		};
		const crossing = {
			x: mix(hub.x, next.x, .5),
			z: hub.z - Math.floor(length / 2)
		};
		const spread = rng.int(9, 16);
		const redLeft = rng.chance(.5);
		const power = powers.splice(rng.int(0, powers.length - 1), 1)[0] ?? path.powers[0];
		const left = hub.x - rng.int(6, 11);
		const right = hub.x + rng.int(6, 11);
		const cut = hub.z - path.gate;
		forks.push({
			cut: at(cut),
			split: at(hub.x),
			left: at(left),
			right: at(right),
			redLeft,
			power
		});
		stamp(hub.x, hub.z, 5, 4, "v");
		stamp(hub.x, hub.z, 3, 2, "c");
		if (forks.length > 1) {
			cluster(hub.x - direction * 3, hub.z + 2, -direction);
			place(scene.lamp, hub.x + direction * 3, hub.z - 2);
		}
		for (const side of [-1, 1]) {
			const risk = side < 0 === redLeft;
			const gate = side < 0 ? left : right;
			const mouth = {
				x: gate,
				z: hub.z - 1
			};
			trail(hub, mouth, 2);
			trail(mouth, {
				x: gate,
				z: cut
			}, 2);
			for (const edge of [-2, 2]) {
				place(risk ? "banner_red" : "banner_blue", gate + edge, cut + 2);
				place(risk ? "torch" : "cave_crystal", gate + edge, cut + 1);
			}
			const pick = previous < 0 ? rng.int(0, COURTS.length - 1) : (previous + rng.int(1, COURTS.length - 1)) % COURTS.length;
			previous = pick;
			const court = COURTS[pick];
			const z = hub.z - rng.int(14, length - 12);
			const x = Math.max(11, Math.min(73, crossing.x + side * (spread + rng.int(-1, 2))));
			const exit = {
				x: next.x + side * rng.int(6, 10),
				z: next.z + 3
			};
			const lower = {
				x,
				z: z + 4
			};
			const upper = {
				x,
				z: z - 4
			};
			const gateSite = {
				x: gate,
				z: cut - 2
			};
			trail({
				x: gate,
				z: cut
			}, gateSite, 2);
			if (shift === 0 || shift === 2 && side === direction) {
				const turn = {
					x: gate,
					z: lower.z
				};
				trail(gateSite, turn, 2);
				trail(turn, lower, 2);
			} else trail(gateSite, lower, 2);
			if (shift === 1) {
				const join = {
					x: next.x - direction * 5,
					z: next.z + 7
				};
				trail(upper, join, 2);
				trail(join, next, 3);
			} else if (shift === 3 && side === -direction) {
				const quay = {
					x,
					z: next.z + 3
				};
				trail(upper, quay, 2);
				trail(quay, next, 2);
				cluster(x + side, quay.z, side);
			} else {
				trail(upper, exit, 2);
				trail(exit, next, 2);
			}
			if (shift === 2) trail({
				x,
				z: z + 3
			}, crossing, 2);
			const island = court === "island";
			if (hasTrail) courts.push({
				x,
				z,
				island,
				side
			});
			const radius = island ? 7 : court === "gallery" ? 4 : rng.int(5, 6);
			stamp(x, z, radius, island ? 7 : 6, "v", court === "terrace" ? 1.4 : 3);
			stamp(x, z, radius - 2, 4, "c", court === "gallery" ? 5 : 2);
			if (island) {
				stamp(x, z, 2, 2, " ", 4);
				cluster(x, z, side);
			} else if (court === "crossing") {
				trail({
					x: x - side * 3,
					z
				}, {
					x: x + side * 6,
					z
				}, 2);
				stamp(x + side * 6, z, 3, 4, "v");
				cluster(x + side * 7, z, side);
			} else if (court === "hollow") {
				stamp(x + side * 3, z - 3, 4, 4, "v");
				stamp(x - side * 3, z + 3, 4, 4, "v");
				cluster(x + side * 4, z - 4, side);
			} else cluster(x + side * (radius - 1), z, side);
			place(scene.lamp, x - side * (radius - 1), z);
			place(scene.rubble, x - side * (radius - 1), z + 1.1, rng.int(0, 359));
			party(x, z + 3);
			party(x, z - 3);
		}
		if (shift === 2) {
			stamp(crossing.x, crossing.z, 4, 4, "v");
			stamp(crossing.x, crossing.z, 3, 2, "c");
			place(scene.lamp, crossing.x, crossing.z - 3);
		}
		hub = next;
		if (hub.z > 22) party(hub.x, hub.z);
	}
	const middle = hub.x + rng.int(-8, 8);
	trail(hub, {
		x: middle,
		z: SUMMIT
	}, 3);
	const wide = rng.chance(.5);
	const radius = wide ? 10 : 8;
	const form = rng.chance(.5) ? 2 : 4;
	stamp(middle, SUMMIT, radius, wide ? 7 : 9, "v", form);
	stamp(middle, SUMMIT, radius - 2, 6, "c", form);
	stamp(middle, SUMMIT, 4, 4, "r");
	if (form === 4) for (const side of [-1, 1]) {
		stamp(middle + side * radius, SUMMIT, 5, 4, "v");
		stamp(middle + side * radius, SUMMIT, 3, 2, "c");
		place(scene.lamp, middle + side * (radius + 3), SUMMIT);
	}
	else if (wide) {
		stamp(middle, 7, 5, 5, "v");
		stamp(middle, 6, 3, 3, "r");
		cluster(middle, 4, 1);
	}
	for (const side of [-1, 1]) {
		cluster(middle + side * (radius - 1), SUMMIT, side);
		for (const dz of [-4, 4]) place("great_lamp_lit", middle + side * 5, SUMMIT + dz);
	}
	smoothBanks(rows);
	const floor = {
		boundary: scene.boundary,
		forks,
		arena: at(16),
		middle: at(middle),
		fog: /* @__PURE__ */ new WeakMap()
	};
	const playerStart = {
		x: at(origin),
		z: at(start)
	};
	if (hasTrail) {
		wearTrail(rows, track, courts, {
			x: middle,
			z: 7
		}, STAIR_BACK);
		dressVerge(rows, props, packs, floor, playerStart, path.cell, scene.trail);
	}
	return {
		floor,
		tiles: rows.map((row) => row.join("")),
		floors: {
			r: scene.road,
			v: scene.verge,
			c: scene.court
		},
		outside: {
			surface: scene.bank,
			reach: 3,
			barrier: null,
			edge: {
				props: scene.rim,
				gap: 1.1,
				exitClear: 0
			}
		},
		playerStart,
		stair: {
			x: at(middle),
			z: at(7)
		},
		props,
		packs
	};
}
// sim/world/descent-pack.ts
var DESCENT_PACK = {
	salt: 1540483477,
	heft: 80,
	crest: .65,
	shooter: 1.6,
	puller: 2.2,
	faced: .6,
	light: 80,
	escort: 2,
	least: 2,
	most: 8
};
function countIn(pack, id) {
	return pack.members.reduce((sum, member) => sum + (member.monster === id ? member.count : 0), 0);
}
function harmOf(skill) {
	if (skill?.delivery.type === "projectile") return DESCENT_PACK.shooter;
	return skill?.delivery.type === "area" && skill.delivery.pull > 0 ? DESCENT_PACK.puller : 1;
}
function shieldOf(guard) {
	return guard === null ? 1 : 1 / (1 - DESCENT_PACK.faced * (1 - guard.damageTaken));
}
function heftOf(monster, skill) {
	return monster.life * harmOf(skill) * shieldOf(monster.guard ?? null);
}
function groundKinds(host, enemies, skills, companions = []) {
	return enemies.map((enemy) => {
		const companion = companions.find((kind) => kind.monster === enemy.id);
		if (companion !== void 0) return {
			id: enemy.id,
			together: companion.together,
			weight: companion.weight,
			heft: heftOf(enemy, skills.get(enemy.skill))
		};
		const counts = host.packs.map((pack) => countIn(pack, enemy.id));
		return {
			id: enemy.id,
			together: Math.max(1, ...counts),
			weight: counts.reduce((sum, count) => sum + count, 0),
			heft: heftOf(enemy, skills.get(enemy.skill))
		};
	});
}
function lightestOf(kinds) {
	return kinds.toSorted((one, other) => one.heft - other.heft)[0] ?? null;
}
function mixedMembers(rng, kinds, lead, count) {
	const members = [];
	let next = kinds.find((kind) => kind.id === lead) ?? null;
	let left = count * DESCENT_PACK.heft;
	let toughest = 0;
	let stood = 0;
	let alone = false;
	const crestOf = (kind) => Math.max(0, kind.heft - toughest) * DESCENT_PACK.crest;
	while (next !== null && stood < DESCENT_PACK.most) {
		left -= crestOf(next);
		toughest = Math.max(toughest, next.heft);
		const wanted = Math.max(alone && next.heft <= DESCENT_PACK.light ? DESCENT_PACK.escort : 1, Math.round(left / next.heft));
		const taken = Math.min(wanted, next.together, DESCENT_PACK.most - stood);
		members.push({
			monster: next.id,
			count: taken,
			mods: []
		});
		stood += taken;
		left -= taken * next.heft;
		const others = kinds.filter((kind) => !members.some((member) => member.monster === kind.id));
		next = pickWeighted(rng, others.filter((kind) => kind.heft + crestOf(kind) <= left * 2));
		alone = next === null && stood < DESCENT_PACK.least;
		if (alone) next = pickWeighted(rng, others.filter((kind) => kind.heft <= DESCENT_PACK.light)) ?? lightestOf(others);
	}
	return members;
}
function leadOf(rng, kinds, lead, count) {
	const holds = (kind) => kind.heft <= count * DESCENT_PACK.heft;
	if (kinds.every((kind) => kind.id !== lead || holds(kind))) return lead;
	return pickWeighted(rng, kinds.filter(holds))?.id ?? lead;
}
function mixPacks(host, enemies, packs, skills, seed, companions = []) {
	const kinds = groundKinds(host, enemies, skills, companions);
	const rng = createRng(Math.imul(seed, DESCENT_PACK.salt));
	return packs.map((pack) => ({
		...pack,
		members: pack.members.flatMap((member) => mixedMembers(rng, kinds, leadOf(rng, kinds, member.monster, member.count), member.count))
	}));
}
// sim/content/combat-types.ts
var TRAIL_FROM = [
	"feet",
	"aim",
	"across"
];
var REVIVE_KINDS = ["kin", "any"];
var REGARDS = [
	"hostile",
	"wary",
	"neutral",
	"friendly"
];
var PLAYER_SIDE = "player";
// sim/world/monster-index.ts
var ID_CACHE = /* @__PURE__ */ new WeakMap();
function idCacheOf(monsters) {
	const length = monsters.length;
	const firstId = length > 0 ? monsters[0]?.id ?? -1 : -1;
	const lastId = length > 0 ? monsters[length - 1]?.id ?? -1 : -1;
	const cached = ID_CACHE.get(monsters);
	if (cached !== void 0) {
		if (cached.length === length && cached.firstId === firstId && cached.lastId === lastId) return cached;
		if (length > cached.length && cached.length > 0 && firstId === cached.firstId && monsters[cached.length - 1]?.id === cached.lastId) {
			for (let i = cached.length; i < length; i += 1) {
				const monster = monsters[i];
				if (monster === void 0) continue;
				cached.byId.set(monster.id, monster);
				if (monster.def.boss !== null) cached.bosses = true;
			}
			cached.length = length;
			cached.lastId = lastId;
			return cached;
		}
	}
	const byId = /* @__PURE__ */ new Map();
	let bosses = false;
	for (let i = 0; i < length; i += 1) {
		const monster = monsters[i];
		if (monster === void 0) continue;
		byId.set(monster.id, monster);
		if (monster.def.boss !== null) bosses = true;
	}
	const built = {
		length,
		firstId,
		lastId,
		bosses,
		byId
	};
	ID_CACHE.set(monsters, built);
	return built;
}
function monsterById(world, id) {
	return idCacheOf(world.monsters).byId.get(id);
}
function hasBoss(world) {
	return idCacheOf(world.monsters).bosses;
}
var FRAMES = /* @__PURE__ */ new WeakMap();
function recordLiving(frame, monster) {
	if (!monster.alive) return;
	const index = frame.living.length;
	frame.living.push(monster);
	frame.livingIndex.set(monster, index);
	if (monster.radius > frame.widest) frame.widest = monster.radius;
	const faction = monster.def.faction;
	if (frame.onlyFaction === null) frame.onlyFaction = faction;
	else if (frame.onlyFaction !== faction) frame.hasMultiFaction = true;
	if (monster.def.behaviour.type === "fixed" && monster.def.behaviour.collateral > 0) frame.hasFixedCollateral = true;
	if (frame.livingGrid !== null) addToGrid(frame.livingGrid, index, monster.pos);
}
function populateFrame(frame, monsters) {
	frame.monstersRef = monsters;
	frame.seenCount = monsters.length;
	frame.living.length = 0;
	frame.livingIndex.clear();
	frame.widest = 0;
	frame.onlyFaction = null;
	frame.hasMultiFaction = false;
	frame.hasFixedCollateral = false;
	frame.livingGrid = null;
	frame.livingGridReach = 0;
	for (let i = 0; i < monsters.length; i += 1) {
		const monster = monsters[i];
		if (monster !== void 0) recordLiving(frame, monster);
	}
}
function beginMonsterFrame(world) {
	const frame = {
		monstersRef: world.monsters,
		seenCount: 0,
		living: [],
		livingIndex: /* @__PURE__ */ new Map(),
		widest: 0,
		onlyFaction: null,
		hasMultiFaction: false,
		hasFixedCollateral: false,
		livingGrid: null,
		livingGridReach: 0,
		eventsRef: null,
		eventsSeen: 0,
		hasNoise: false,
		noiseMinX: Infinity,
		noiseMaxX: -Infinity,
		noiseMinZ: Infinity,
		noiseMaxZ: -Infinity
	};
	populateFrame(frame, world.monsters);
	FRAMES.set(world, frame);
	return frame;
}
function endMonsterFrame(world) {
	FRAMES.delete(world);
}
function monsterFrameOf(world) {
	const frame = FRAMES.get(world);
	if (frame === void 0) return null;
	if (frame.monstersRef !== world.monsters || world.monsters.length < frame.seenCount) {
		populateFrame(frame, world.monsters);
		return frame;
	}
	if (world.monsters.length > frame.seenCount) {
		for (let i = frame.seenCount; i < world.monsters.length; i += 1) {
			const monster = world.monsters[i];
			if (monster !== void 0) recordLiving(frame, monster);
		}
		frame.seenCount = world.monsters.length;
	}
	return frame;
}
function moveLivingInFrame(frame, monster) {
	if (frame.livingGrid === null) return;
	const index = frame.livingIndex.get(monster);
	if (index !== void 0) moveInGrid(frame.livingGrid, index, monster.pos);
}
function livingGridOf(frame, minReach) {
	if (frame.living.length === 0) return null;
	const needed = Math.max(minReach, 1 + 3 * frame.widest);
	if (frame.livingGrid !== null && frame.livingGridReach >= needed) return frame.livingGrid;
	frame.livingGrid = crowdGrid(frame.living.map((monster) => monster.pos), needed);
	frame.livingGridReach = needed;
	return frame.livingGrid;
}
function canFactionHitLivingMonster(frame, faction) {
	if (frame.living.length === 0) return false;
	if (frame.hasFixedCollateral || frame.hasMultiFaction) return true;
	return frame.onlyFaction !== null && frame.onlyFaction !== faction;
}
function canFactionFeudMonster(frame, faction) {
	if (frame.living.length === 0) return false;
	if (frame.hasMultiFaction) return true;
	return frame.onlyFaction !== null && frame.onlyFaction !== faction;
}
function noiseMightReach(world, frame, pos, radius) {
	const events = world.events;
	if (frame.eventsRef !== events || events.length < frame.eventsSeen) {
		frame.eventsRef = events;
		frame.eventsSeen = 0;
		frame.hasNoise = false;
		frame.noiseMinX = Infinity;
		frame.noiseMaxX = -Infinity;
		frame.noiseMinZ = Infinity;
		frame.noiseMaxZ = -Infinity;
	}
	for (let i = frame.eventsSeen; i < events.length; i += 1) {
		const event = events[i];
		if (event === void 0) continue;
		let at = null;
		if (event.type === "skill_impact") at = event.origin;
		else if (event.type === "damage" || event.type === "death") at = event.pos;
		if (at === null) continue;
		frame.hasNoise = true;
		if (at.x < frame.noiseMinX) frame.noiseMinX = at.x;
		if (at.x > frame.noiseMaxX) frame.noiseMaxX = at.x;
		if (at.z < frame.noiseMinZ) frame.noiseMinZ = at.z;
		if (at.z > frame.noiseMaxZ) frame.noiseMaxZ = at.z;
	}
	frame.eventsSeen = events.length;
	if (!frame.hasNoise) return false;
	return pos.x >= frame.noiseMinX - radius && pos.x <= frame.noiseMaxX + radius && pos.z >= frame.noiseMinZ - radius && pos.z <= frame.noiseMaxZ + radius;
}
// sim/world/wards.ts
var WARDS = {
	rest: 1e-6,
	pushSearch: 2
};
function raiseWard(world, def, owner, pos, origin = "scene") {
	const ward = {
		id: world.nextId,
		def,
		ownerId: owner.id,
		origin,
		pos: {
			x: pos.x,
			z: pos.z
		},
		age: 0,
		lowering: null,
		calmed: null
	};
	world.nextId += 1;
	world.wards = [...world.wards, ward];
	return ward;
}
function lowerWard(ward) {
	ward.lowering ??= 0;
}
function wardStrength(ward) {
	const risen = Math.min(1, ward.age / ward.def.rise);
	const left = ward.lowering === null ? 1 : Math.max(0, 1 - ward.lowering / ward.def.fall);
	return Math.min(risen, left);
}
function findWard(world, id) {
	return world.wards.find((ward) => ward.id === id) ?? null;
}
function standing(ward) {
	return ward.lowering === null || ward.lowering < ward.def.fall;
}
function inside$1(ward, at) {
	return standing(ward) && distance(at, ward.pos) < ward.def.radius;
}
function sideOf$3(actor) {
	return actor.kind;
}
function admits(ward, actor) {
	return ward.def.admits.includes(sideOf$3(actor));
}
function strikeCrosses(world, from, to) {
	return world.wards.some((ward) => ward.def.stopsStrikes && inside$1(ward, from) !== inside$1(ward, to));
}
function wardedFrom(world, monster, target) {
	return strikeCrosses(world, monster.pos, target.pos);
}
function sourceAt(world, sourceId) {
	const hero = findHero(world, sourceId);
	if (hero !== null) return hero.pos;
	return world.monsters.find((monster) => monster.id === sourceId)?.pos ?? null;
}
function calms(ward, monster, target) {
	return ward.calmed !== null && ward.lowering !== null && ward.calmed.includes(monster.id) && admits(ward, target) && monster.calm >= ward.lowering;
}
function calmedFrom(world, sourceId, target) {
	const monster = world.monsters.find((each) => each.id === sourceId);
	return monster !== void 0 && world.wards.some((ward) => calms(ward, monster, target));
}
function strikerSide(world, sourceId, faction) {
	if (sourceId === world.player.id) return "player";
	if (world.monsters.some((monster) => monster.id === sourceId)) return "monster";
	return faction === null ? "player" : "monster";
}
function shelters(ward, target, striker) {
	return ward.def.stopsStrikes && admits(ward, target) && !ward.def.admits.includes(striker) && inside$1(ward, target.pos);
}
function launchPoint(world, sourceId, fallback) {
	const at = sourceAt(world, sourceId) ?? fallback;
	return {
		x: at.x,
		z: at.z
	};
}
function wardStops(world, side, target) {
	if (world.wards.length === 0) return false;
	const striker = strikerSide(world, side.sourceId, side.faction);
	if (world.wards.some((ward) => shelters(ward, target, striker))) return true;
	const from = side.from ?? sourceAt(world, side.sourceId);
	return from !== null && (strikeCrosses(world, from, target.pos) || calmedFrom(world, side.sourceId, target));
}
function heldOut(world, ward) {
	return world.monsters.filter((monster) => monster.alive && monster.spawnTime <= 0 && !admits(ward, monster) && distance(monster.pos, ward.pos) - ward.def.radius <= monster.def.aggroRadius).map((monster) => monster.id);
}
function pushOut(world, ward, body) {
	const shell = ward.def.radius + body.radius;
	const dx = body.pos.x - ward.pos.x;
	const dz = body.pos.z - ward.pos.z;
	const reach = Math.hypot(dx, dz);
	if (reach >= shell) return;
	const out = reach < WARDS.rest ? {
		x: 1,
		z: 0
	} : {
		x: dx / reach,
		z: dz / reach
	};
	const radial = {
		x: ward.pos.x + out.x * shell,
		z: ward.pos.z + out.z * shell
	};
	const grid = routedGrid(world.grid);
	const placed = isWalkable(grid, radial.x, radial.z) ? radial : nearestWalkable(grid, radial, shell * WARDS.pushSearch, (at) => distance(at, ward.pos) >= shell) ?? radial;
	body.pos.x = placed.x;
	body.pos.z = placed.z;
	const away = normalize({
		x: placed.x - ward.pos.x,
		z: placed.z - ward.pos.z
	}, out);
	const inward = -(body.knock.x * away.x + body.knock.z * away.z);
	if (inward <= 0) return;
	body.knock.x += away.x * inward;
	body.knock.z += away.z * inward;
}
function keepOutOfWards(world) {
	for (const ward of world.wards.filter(standing)) for (const body of [...world.heroes, ...world.monsters]) if (body.alive && !admits(ward, body)) pushOut(world, ward, body);
}
function stepWards(world, dt) {
	if (world.wards.length === 0) return;
	for (const ward of world.wards) {
		ward.age += dt;
		const owned = world.npcs.some((npc) => npc.id === ward.ownerId);
		const expired = ward.def.lifetime !== null && ward.age >= ward.def.lifetime;
		if (!owned || expired) lowerWard(ward);
		if (ward.lowering === null) continue;
		ward.calmed ??= heldOut(world, ward);
		ward.lowering += dt;
	}
	world.wards = world.wards.filter((ward) => ward.lowering === null || ward.lowering < ward.def.fall + ward.def.grace);
}
// sim/world/factions.ts
function sideOf$2(actor) {
	return actor.kind === "player" ? PLAYER_SIDE : actor.def.faction;
}
function regardOf(content, from, toward) {
	if (from === toward) return "friendly";
	const people = content.factions.get(from);
	if (people !== void 0) return people.regards[toward] ?? "neutral";
	if (from !== "player") return "neutral";
	const other = content.factions.get(toward)?.regards["player"] ?? "neutral";
	return other === "hostile" || other === "wary" ? "hostile" : "neutral";
}
function grudge(world, sourceId, target, source) {
	if (source !== null) return source.foeId === target.id;
	return monsterById(world, sourceId)?.foeId === target.id;
}
function mayStrike(world, side, target, source = null) {
	if (!target.alive || target.id === side.sourceId || target.kind === "monster" && target.sealed || wardStops(world, side, target)) return false;
	const striker = side.faction === null && target.kind === "player" ? findHero(world, side.sourceId) : null;
	if (striker !== null && target.kind === "player") return striker.party !== target.party;
	const from = side.faction ?? "player";
	const toward = sideOf$2(target);
	if (from === toward) return false;
	return regardOf(world.content, from, toward) === "hostile" || grudge(world, side.sourceId, target, source);
}
function provoke(world, target, sourceId, source) {
	if (sourceId === target.id) return;
	const regard = regardOf(world.content, target.def.faction, source);
	if (regard === "hostile" || regard === "wary") target.foeId = sourceId;
}
// sim/world/run-picks.ts
function plain(monster) {
	return monster.boss === null && monster.rank === null && monster.summon === null;
}
function levelMonsters(content, zone) {
	const seen = /* @__PURE__ */ new Map();
	for (const pack of zone.packs) for (const member of pack.members) {
		const monster = content.monsters.get(member.monster);
		if (monster !== void 0 && plain(monster)) seen.set(monster.id, monster);
	}
	return [...seen.values()];
}
function levelKinds(content, zone) {
	const seen = /* @__PURE__ */ new Map();
	for (const monster of levelMonsters(content, zone)) if (!seen.has(monster.name)) seen.set(monster.name, monster);
	return [...seen.values()];
}
function levelFamilies(content, zone) {
	const here = new Set(levelMonsters(content, zone).map((monster) => monster.id));
	return content.runTable.families.flatMap((family) => {
		const monsters = family.monsters.filter((id) => here.has(id));
		return monsters.length >= content.runTable.familyLeast ? [{
			id: family.id,
			name: family.name,
			monsters
		}] : [];
	});
}
function pickChoices(content, pick, zone) {
	let choices = [];
	switch (pick) {
		case "none": break;
		case "monster":
			choices = levelKinds(content, zone).map((monster) => ({
				id: monster.id,
				name: monster.name,
				monsters: [monster.id]
			}));
			break;
		case "family": choices = levelFamilies(content, zone);
	}
	return choices;
}
function pickName$1(content, pick, id) {
	if (id === null) return null;
	let name = null;
	switch (pick) {
		case "none": break;
		case "monster":
			name = content.monsters.get(id)?.name ?? null;
			break;
		case "family": name = content.runTable.families.find((family) => family.id === id)?.name ?? null;
	}
	return name;
}
// sim/world/stair-exit.ts
var STAIR_EXIT = {
	id: "long_stair",
	radius: 2,
	marker: "way_down",
	step: 3
};
function isStair(exit) {
	return exit.id === STAIR_EXIT.id;
}
function stairAt(at) {
	return {
		id: STAIR_EXIT.id,
		x: at.x,
		z: at.z,
		radius: STAIR_EXIT.radius,
		to: "",
		toExit: "",
		arrival: {
			x: at.x,
			z: at.z + STAIR_EXIT.step
		},
		requires: [],
		lockedHint: t("Beat the Warden before the clock runs out to open the Long Stair."),
		hiddenWhenLocked: false,
		look: "ring",
		marker: STAIR_EXIT.marker,
		label: t("The Long Stair")
	};
}
// sim/world/descent-path.ts
var PATH$1 = {
	seedMax: 2147483647,
	forks: 2,
	extraAt: 6,
	cell: 2,
	centre: 22,
	width: 45,
	crown: 10,
	legMin: 21,
	legMax: 26,
	laneMin: 7,
	laneMax: 11,
	gate: 5,
	clearShare: .32,
	gold: .5,
	powers: FORK_POWERS
};
var descent = Symbol("descent");
function floorOf(zone) {
	return zone[descent];
}
function forkCount(depth) {
	return PATH$1.forks + Number(depth >= PATH$1.extraAt);
}
function powerName(id) {
	if (id === "smouldering") return t("fire trail");
	if (id === "swift") return t("faster movement");
	if (id === "brutal") return t("harder hits");
	return t("stagger resistance");
}
function pathPowers(zone, setup) {
	const choices = setup.route?.choices;
	return floorOf(zone)?.forks.flatMap((fork, index) => choices?.[index] === true ? [fork.power] : []) ?? [];
}
function position(index) {
	return (index + .5) * PATH$1.cell;
}
function descentCrowd(content, host, enemies) {
	const companions = content.runTable.companions?.find((entry) => entry.ground === host.id)?.monsters ?? [];
	const joining = companions.flatMap((kind) => {
		const monster = enemies.some((enemy) => enemy.id === kind.monster) ? void 0 : content.monsters.get(kind.monster);
		return monster === void 0 ? [] : [monster];
	});
	return {
		monsters: [...enemies, ...joining],
		companions
	};
}
function buildDescent(content, host, setup) {
	if (setup?.route === void 0 || setup.zone !== host.id || setup.pins.length > 0) return host;
	const enemies = levelMonsters(content, host).filter((monster) => monster.behaviour.type !== "fixed" && regardOf(content, "player", monster.faction) === "hostile");
	if (enemies.length === 0) return host;
	const rng = createRng(setup.route.seed);
	const ambience = {
		...host.ambience,
		background: host.ambience.abyss,
		haze: {
			...host.ambience.haze,
			color: host.ambience.background
		}
	};
	if (setup.route.layout === 2) {
		const { monsters, companions } = descentCrowd(content, host, enemies);
		const { floor, tiles, floors, outside, props, playerStart, stair, packs } = composeFloor(host.id, monsters, rng, forkCount(setup.depth), PATH$1);
		return {
			...host,
			ambience,
			[descent]: floor,
			name: t("The Descent · {ground}", { ground: host.name }),
			terrain: null,
			cellSize: PATH$1.cell,
			floorHeight: 0,
			tiles,
			grewFrom: null,
			floors,
			outside,
			walls: null,
			props,
			scatter: [],
			playerStart,
			packs: mixPacks(host, monsters, packs, content.skills, setup.route.seed, companions),
			packReturn: null,
			surge: null,
			exits: content.runTable.stair === void 0 ? [] : [stairAt(stair)],
			checkpoints: [],
			waypoint: {
				...playerStart,
				marker: null,
				radius: 2
			},
			portalSpot: null,
			deathReturn: null,
			npcs: [],
			voices: [],
			scenes: [],
			flash: null,
			drifts: [],
			triggers: [],
			moments: null,
			tunnels: [],
			falls: []
		};
	}
	const lengths = Array.from({ length: forkCount(setup.depth) }, () => rng.int(PATH$1.legMin, PATH$1.legMax));
	const middle = PATH$1.centre;
	const start = PATH$1.crown + lengths.reduce((a, b) => a + b, 0);
	const tiles = Array.from({ length: start + 9 }, () => Array.from({ length: PATH$1.width }, () => " "));
	const packs = [];
	const props = [];
	const forks = [];
	const powers = [...PATH$1.powers];
	const ground = rng.chance(.5) ? "hall_stone" : "cracked_basalt";
	const paint = (x, z, width, height, tile) => {
		for (let row = z - height; row <= z + height; row += 1) {
			const line = tiles[row];
			if (line === void 0) continue;
			for (let col = x - width; col <= x + width; col += 1) line[col] = tile;
		}
	};
	const prop = (id, x, z) => {
		props.push({
			prop: id,
			x: position(x),
			z: position(z),
			y: 0,
			rotationDegrees: 0,
			when: []
		});
	};
	const pack = (x, z) => {
		const enemy = enemies[rng.int(0, enemies.length - 1)];
		if (enemy === void 0) return;
		packs.push({
			x: position(x),
			z: position(z),
			members: [{
				monster: enemy.id,
				count: rng.int(3, 5),
				mods: []
			}],
			when: []
		});
	};
	let from = start;
	for (const length of lengths) {
		const to = from - length;
		const redLeft = rng.chance(.5);
		const power = powers.splice(rng.int(0, powers.length - 1), 1)[0] ?? PATH$1.powers[0];
		const left = middle - rng.int(PATH$1.laneMin, PATH$1.laneMax);
		const right = middle + rng.int(PATH$1.laneMin, PATH$1.laneMax);
		forks.push({
			cut: position(from - PATH$1.gate),
			left: position(left),
			right: position(right),
			redLeft,
			power
		});
		paint(middle, from, 5, 4, "h");
		for (const x of [left, right]) {
			const risk = x < middle === redLeft;
			const away = x < middle ? -1 : 1;
			const centre = from - Math.floor(length / 2);
			const bend = rng.int(-1, 3) * away;
			const lane = risk ? "r" : "b";
			const span = Math.abs(x - middle);
			for (const end of [from, to]) {
				paint(middle + away * Math.floor(span / 2), end, Math.ceil(span / 2) + 2, 2, "h");
				paint(middle + away * Math.ceil(span / 2), end, Math.floor((span - 1) / 2), 0, lane);
			}
			paint(x, centre, 2, Math.ceil(length / 2), "h");
			paint(x, centre, 0, Math.floor(length / 2), lane);
			paint(x + bend, centre, rng.int(4, 6), rng.int(4, 5), "h");
			paint(x + bend, centre, 2, 2, lane);
			for (const side of [-1, 1]) {
				prop(risk ? "banner_red" : "banner_blue", x + side * 2, from - 3);
				prop(risk ? "torch" : "cave_crystal", x + side * 2, from - 4);
				prop("hall_pier", x + bend + side * 4, centre);
			}
			pack(x + bend, centre + 2);
			pack(x + bend, centre - 2);
		}
		if (to !== PATH$1.crown) pack(middle, to);
		from = to;
	}
	paint(middle, PATH$1.crown, 8, 7, "h");
	paint(middle, PATH$1.crown, 5, 5, "b");
	paint(middle, PATH$1.crown, 4, 4, "h");
	for (const side of [-1, 1]) {
		prop("great_lamp_lit", middle + side * 5, PATH$1.crown - 5);
		prop("great_lamp_lit", middle + side * 5, PATH$1.crown + 5);
	}
	const playerStart = {
		x: position(middle),
		z: position(start)
	};
	return {
		[descent]: {
			boundary: "first_margin",
			forks,
			arena: position(PATH$1.crown + 4),
			middle: position(middle),
			fog: /* @__PURE__ */ new WeakMap()
		},
		...host,
		ambience,
		name: t("The Descent · {ground}", { ground: host.name }),
		terrain: null,
		cellSize: PATH$1.cell,
		floorHeight: 0,
		tiles: tiles.map((row) => row.join("")),
		grewFrom: null,
		floors: {
			h: ground,
			r: "scorched_stone",
			b: "hall_inlay"
		},
		outside: {
			surface: "basalt",
			reach: 3,
			edge: null,
			barrier: null
		},
		walls: null,
		props,
		scatter: [],
		playerStart,
		packs,
		packReturn: null,
		surge: null,
		exits: [],
		checkpoints: [],
		waypoint: {
			...playerStart,
			marker: null,
			radius: 2
		},
		portalSpot: null,
		deathReturn: null,
		npcs: [],
		voices: [],
		scenes: [],
		flash: null,
		drifts: [],
		triggers: [],
		moments: null,
		tunnels: [],
		falls: []
	};
}
// sim/world/banner-pay.ts
var NO_WAGE = {
	gold: 0,
	leaderItems: 0
};
function bannerPay(content, power) {
	return content.runTable.banners?.find((banner) => banner.power === power) ?? NO_WAGE;
}
function bannersPaid(content, zone, setup) {
	if (setup === null) return NO_WAGE;
	return pathPowers(zone, setup).reduce((total, power) => {
		const pay = bannerPay(content, power);
		return {
			gold: total.gold + pay.gold,
			leaderItems: total.leaderItems + pay.leaderItems
		};
	}, NO_WAGE);
}
// sim/world/elites.ts
function withMod(def, mod) {
	return {
		...def,
		name: `${mod.prefix} ${def.name}`,
		scale: def.scale * mod.sizeScale,
		life: def.life * mod.lifeScale,
		damageMin: def.damageMin * mod.damageScale,
		damageMax: def.damageMax * mod.damageScale,
		moveSpeed: def.moveSpeed * mod.speedScale,
		xp: def.xp * mod.xpScale,
		loot: {
			goldChance: Math.min(1, def.loot.goldChance * mod.lootScale),
			goldMin: def.loot.goldMin * mod.lootScale,
			goldMax: def.loot.goldMax * mod.lootScale,
			itemChance: Math.min(1, def.loot.itemChance * mod.lootScale)
		},
		deathSkill: mod.deathSkill ?? def.deathSkill,
		summon: mod.summon ?? def.summon,
		poise: {
			...def.poise,
			stagger: def.poise.stagger * mod.staggerScale,
			knockback: def.poise.knockback * mod.knockbackScale
		},
		guard: mod.guard ?? def.guard,
		element: mod.element ?? def.element,
		trail: mod.trail ?? def.trail,
		regen: def.regen + mod.regen,
		mods: [...def.mods, mod.id]
	};
}
function withMods(def, mods) {
	return mods.reduce(withMod, def);
}
function modsNamed(known, ids) {
	return ids.flatMap((id) => {
		const mod = known.get(id);
		return mod === void 0 ? [] : [mod];
	});
}
// sim/world/ranks.ts
function rankChance(chance, level, boost = 0) {
	if (level < chance.from) return 0;
	return Math.min(1, Math.min(chance.max, chance.base + chance.perLevel * Math.max(0, level - 1)) * (1 + boost));
}
function lowestRank(ranks, level) {
	return ranks.ranks.find((rank) => rank.chance !== null && rankChance(rank.chance, level) > 0) ?? null;
}
function rollRank(ranks, rng, level, boost = 0) {
	const plain = ranks.ranks[0] ?? null;
	for (let index = ranks.ranks.length - 1; index > 0; index -= 1) {
		const rank = ranks.ranks[index];
		if (rank === void 0 || rank.chance === null) continue;
		if (rng.chance(rankChance(rank.chance, level, boost))) return rank;
	}
	return plain;
}
function keptApart(apart, one, other) {
	return apart.some(([first, second]) => first === one && second === other || first === other && second === one);
}
function tooHeavy(entry, level, toughest) {
	const rule = entry.heavy ?? null;
	return rule !== null && toughest >= rule.life && level < rule.from;
}
function modAvailable(entry, leader, level, toughest = 0) {
	return (leader || !entry.leader) && entry.from <= level && !tooHeavy(entry, level, toughest);
}
function toughestLife(bases) {
	return bases.reduce((most, base) => Math.max(most, base.life), 0);
}
function rollMods(content, rng, count, leader, held, level, toughest = 0) {
	const { apart, apartFirst = [], pool } = content.packRanks;
	const chosen = [...held];
	const wanted = held.length + count;
	for (const pairs of [...apartFirst, apart]) while (chosen.length < wanted) {
		const picked = pickWeighted(rng, pool.filter((entry) => modAvailable(entry, leader, level, toughest) && chosen.every((mod) => mod.id !== entry.mod && !keptApart(pairs, mod.id, entry.mod))));
		if (picked === null) break;
		const mod = content.monsterMods.get(picked.mod);
		if (mod === void 0) break;
		chosen.push(mod);
	}
	return chosen.slice(held.length);
}
function pickName(rng, names) {
	return names[rng.int(0, names.length - 1)] ?? "";
}
function leaderIndex(bases) {
	let best = 0;
	bases.forEach((base, index) => {
		if (base.life > (bases[best]?.life ?? 0)) best = index;
	});
	return best;
}
function scaled(def, rank, scale, leader, shown) {
	const ranked = {
		id: rank.id,
		name: rank.name,
		color: rank.color,
		aura: rank.aura,
		leader,
		title: leader ? shown : null,
		xp: scale.xp,
		items: scale.items,
		floor: scale.floor,
		size: scale.size,
		look: rank.look
	};
	return {
		...def,
		name: shown,
		scale: def.scale * scale.size,
		life: def.life * scale.life,
		damageMin: def.damageMin * scale.damage,
		damageMax: def.damageMax * scale.damage,
		xp: def.xp * scale.xp,
		loot: {
			goldChance: def.loot.goldChance,
			goldMin: def.loot.goldMin * scale.gold,
			goldMax: def.loot.goldMax * scale.gold,
			itemChance: Math.min(1, def.loot.itemChance * scale.itemChance)
		},
		rank: ranked
	};
}
function rankPack(content, rng, rank, bases, level, pinned = []) {
	if (rank === null || rank.chance === null || bases.length === 0) return [...bases];
	const lead = rank.leader;
	const toughest = toughestLife(bases);
	const shared = rollMods(content, rng, rank.members.mods, false, pinned, level, toughest);
	const mods = lead === null ? shared : [...shared, ...rollMods(content, rng, Math.max(0, lead.mods - rank.members.mods), true, [...pinned, ...shared], level, toughest)];
	const leader = lead === null ? -1 : leaderIndex(bases);
	const title = lead === null ? null : `${pickName(rng, content.packRanks.names.first)} ${pickName(rng, content.packRanks.names.second)}`;
	return bases.map((base, index) => {
		if (index === leader && lead !== null) return scaled(withMods(base, mods), rank, lead, true, title ?? base.name);
		return scaled(withMods(base, shared), rank, rank.members, false, base.name);
	});
}
function ranksHere(bases) {
	return bases.length > 0 && bases.every((base) => base.boss === null && base.rank === null && base.mods.length === 0);
}
function rankSize(def) {
	return def.rank?.size ?? 1;
}
// sim/world/depth-law.ts
function lawAt(content, depth) {
	return (content.runTable.laws ?? []).findLast((law) => law.from <= depth) ?? null;
}
function heldByLaw(content, conditionId, depth) {
	const law = lawAt(content, depth);
	const mods = content.runTable.conditions.find((entry) => entry.id === conditionId)?.shape.mods ?? [];
	return law !== null && mods.some((mod) => law.shape.mods.some((own) => own === mod || keptApart(content.packRanks.apart, own, mod))) ? law : null;
}
function openPins(content, pins, depth) {
	return pins.filter((pin) => heldByLaw(content, pin.condition, depth) === null);
}
// sim/world/run-temper.ts
function emptyTemper() {
	return {
		edge: 0,
		ward: 0,
		pace: 0,
		fortune: 0
	};
}
function copyTemper(temper) {
	return {
		edge: temper.edge,
		ward: temper.ward,
		pace: temper.pace,
		fortune: temper.fortune
	};
}
function earnedMarks(def, bestDepth, clears) {
	const raw = Math.max(0, bestDepth) * def.marksPerDepth + Math.max(0, clears) * def.marksPerClear;
	return Math.min(def.maxMarks, Math.floor(raw));
}
function spentMarks(temper) {
	return TEMPER_PILLARS.reduce((sum, pillar) => sum + temper[pillar], 0);
}
function availableMarks(def, run) {
	return Math.max(0, earnedMarks(def, run.bestDepth, run.clears) - spentMarks(run.temper));
}
function clampTemper(def, raw, budget) {
	const out = emptyTemper();
	let remaining = Math.max(0, Math.floor(budget));
	for (const pillar of TEMPER_PILLARS) {
		const value = Math.max(0, Math.min(def.pillarMax, Math.floor(raw[pillar]), remaining));
		out[pillar] = value;
		remaining -= value;
	}
	return out;
}
function temperMods(def, temper) {
	const mods = [];
	for (const pillar of def.pillars) {
		const rank = Math.max(0, Math.min(def.pillarMax, temper[pillar.id]));
		if (rank <= 0) continue;
		for (const mod of pillar.mods) mods.push({
			...mod,
			value: mod.value * rank
		});
	}
	return mods;
}
function applyTemper(world, pillar, delta) {
	if (world.service?.kind !== "descent") return false;
	const def = world.content.runTable.temper;
	const current = world.run.temper[pillar];
	if (delta > 0) {
		if (current >= def.pillarMax || availableMarks(def, world.run) <= 0) return false;
		world.run.temper[pillar] = current + 1;
		return true;
	}
	if (current <= 0) return false;
	world.run.temper[pillar] = current - 1;
	return true;
}
function clearTemper(world) {
	if (world.service?.kind !== "descent" || spentMarks(world.run.temper) === 0) return false;
	world.run.temper = emptyTemper();
	return true;
}
// sim/world/run-hoard.ts
function hoardGain(stair, row, depth, victory) {
	const step = Math.min(row - 1, stair.mostSteps);
	if (step <= 0) return {
		gold: 0,
		items: 0
	};
	const times = depth >= stair.deepFrom ? stair.deepTimes : 1;
	return {
		gold: Math.round(victory * stair.goldShare * step * times),
		items: (stair.items + (step - 1) * stair.itemsMore) * times
	};
}
function hoardHolds(hoard) {
	return hoard.gold > 0 || hoard.items > 0;
}
function withoutBeat(owed) {
	const { from: _from, ...spoils } = owed;
	return spoils;
}
function leftBehind$1(run) {
	const { hoard: _hoard, ...rest } = run;
	return {
		...rest,
		active: null
	};
}
function growHoard(stair, held, depth, victory, from) {
	const row = (held?.row ?? 0) + 1;
	const gain = hoardGain(stair, row, depth, victory);
	return {
		...from,
		row,
		gold: (held?.gold ?? 0) + gain.gold,
		items: Math.min(stair.mostItems, (held?.items ?? 0) + gain.items)
	};
}
function longerRow(best, row, depth) {
	return best === void 0 || row > best.row || row === best.row && depth > best.depth;
}
function restartRow(world) {
	const hoard = world.run.hoard;
	if (hoard === void 0 || !hoardHolds(hoard)) return;
	loseHoard(world, "fell");
	world.run.hoard = {
		...hoard,
		row: 1,
		gold: 0,
		items: 0
	};
}
function loseHoard(world, why) {
	const hoard = world.run.hoard;
	if (hoard === void 0) return;
	delete world.run.hoard;
	if (hoardHolds(hoard)) world.events.push({
		type: "hoard_lost",
		row: hoard.row,
		why
	});
}
// sim/world/run-state.ts
var NO_REWARD = {
	xp: 0,
	gold: 0,
	items: 0,
	rarity: 0
};
var LADDER = {
	limit: 480,
	death: 15,
	maxSkip: 5,
	fast: 120,
	quick: 240,
	steady: 360,
	quickSkip: 3,
	steadySkip: 2,
	levelCap: 80,
	initial: 10,
	lifeGrowth: 1.04,
	damageGrowth: 1.013,
	deep: 30,
	deepLife: 1.02,
	deepDamage: 1.02,
	rewardSlope: .1
};
function clockSeconds(seconds) {
	return Math.round(seconds * 1e6) / 1e6;
}
function depthAdvance(seconds) {
	const elapsed = clockSeconds(seconds);
	if (elapsed < LADDER.fast) return LADDER.maxSkip;
	if (elapsed < LADDER.quick) return LADDER.quickSkip;
	if (elapsed < LADDER.steady) return LADDER.steadySkip;
	return elapsed < LADDER.limit ? 1 : 0;
}
function paceTarget(depths, depth, elapsed) {
	return Math.min(depths.max, depth + depthAdvance(elapsed));
}
function runElapsed(run) {
	return run.elapsed ?? 0;
}
function tickDescent(run, seconds) {
	if (run.active !== null) run.elapsed = Math.min(LADDER.limit, runElapsed(run) + seconds);
}
var DEPTH_DANGER_WEIGHT = .5;
function clampDepth(depths, depth) {
	const whole = Number.isFinite(depth) ? Math.floor(depth) : 1;
	return Math.max(1, Math.min(depths.max, whole));
}
function depthLevel(depths, depth) {
	return Math.min(LADDER.levelCap, depths.baseLevel + (clampDepth(depths, depth) - 1) * depths.levelStep);
}
function maxUnlockedDepth(content, run) {
	return Math.min(content.runTable.depths.max, Math.max(1, run.bestDepth, run.unlocked ?? run.bestDepth + 1));
}
function depthPressure(depths, depth) {
	const current = clampDepth(depths, depth);
	const step = Math.min(current, LADDER.initial) - 1;
	const deep = Math.max(0, current - LADDER.deep);
	const extra = current - step - 1 - deep;
	return {
		level: depthLevel(depths, depth),
		life: extra === 0 ? step * depths.lifePerDepth : (1 + step * depths.lifePerDepth) * LADDER.lifeGrowth ** extra * LADDER.deepLife ** deep - 1,
		damage: extra === 0 ? step * depths.damagePerDepth : (1 + step * depths.damagePerDepth) * LADDER.damageGrowth ** extra * LADDER.deepDamage ** deep - 1,
		rankChance: step * depths.rankChancePerDepth
	};
}
function depthReward(depths, depth) {
	const current = clampDepth(depths, depth);
	const step = Math.min(current, LADDER.initial) - 1 + Math.max(0, current - LADDER.initial) * LADDER.rewardSlope;
	return {
		xp: step * depths.xpPerDepth,
		gold: step * depths.goldPerDepth,
		items: step * depths.itemsPerDepth,
		rarity: Math.min(1, depths.baseRarity + step * depths.rarityPerDepth)
	};
}
function depthDanger(depths, depth) {
	const pressure = depthPressure(depths, depth);
	return (pressure.life + pressure.damage) * DEPTH_DANGER_WEIGHT;
}
function emptyRun() {
	return {
		active: null,
		last: null,
		bestDepth: 0,
		clears: 0,
		temper: emptyTemper()
	};
}
function copySetup(setup) {
	return {
		...setup.route === void 0 ? {} : { route: {
			...setup.route,
			choices: [...setup.route.choices]
		} },
		zone: setup.zone,
		depth: setup.depth,
		pins: setup.pins.map((pin) => ({
			condition: pin.condition,
			pick: pin.pick
		}))
	};
}
function copyRun(run) {
	return {
		active: run.active === null ? null : copySetup(run.active),
		last: run.last === null ? null : copySetup(run.last),
		...run.active !== null ? { elapsed: runElapsed(run) } : {},
		...run.unlocked === void 0 ? {} : { unlocked: run.unlocked },
		...run.vows === void 0 ? {} : { vows: [...run.vows] },
		...run.active !== null && run.stood === true ? { stood: true } : {},
		...run.hoard === void 0 ? {} : { hoard: { ...run.hoard } },
		...run.owed === void 0 ? {} : { owed: withoutBeat(run.owed) },
		...run.longest === void 0 ? {} : { longest: { ...run.longest } },
		bestDepth: run.bestDepth,
		clears: run.clears,
		...run.forge === void 0 ? {} : { forge: run.forge.map((entry) => ({ ...entry })) },
		temper: copyTemper(run.temper)
	};
}
function pinned(content, pins) {
	return pins.flatMap((pin) => {
		const condition = content.runTable.conditions.find((entry) => entry.id === pin.condition);
		return condition === void 0 ? [] : [{
			condition,
			pick: pin.pick
		}];
	});
}
function shapedHere(world) {
	const active = world.run.active;
	return active !== null && active.zone === world.zone.id ? active : null;
}
function fillOf(content, zone, entry) {
	if (entry === void 0 || zone === void 0) return [];
	return pickChoices(content, entry.condition.pick, zone).find((choice) => choice.id === entry.pick)?.monsters ?? [];
}
function shapingOf(content, setup) {
	const list = pinned(content, setup.pins);
	const law = lawAt(content, setup.depth);
	const shapes = [...list.map((entry) => entry.condition.shape), ...law === null ? [] : [law.shape]];
	const sum = (read) => shapes.reduce((total, shape) => total + read(shape), 0);
	const fill = list.find((entry) => entry.condition.shape.fill && entry.pick !== null);
	const pressure = depthPressure(content.runTable.depths, setup.depth);
	return {
		rankChance: pressure.rankChance + sum((shape) => shape.rankChance),
		grow: sum((shape) => shape.grow),
		mods: [...new Set(shapes.flatMap((shape) => shape.mods))],
		life: pressure.life + sum((shape) => shape.life),
		damage: pressure.damage + sum((shape) => shape.damage),
		fill: fillOf(content, content.zones.get(setup.zone), fill),
		rise: shapes.reduce((best, shape) => shape.rise !== null && (best === null || shape.rise.chance > best.chance) ? shape.rise : best, null),
		leaderItems: law?.leaderItems ?? 0
	};
}
function runShaping(world) {
	const setup = shapedHere(world);
	return setup === null ? null : shapingOf(world.content, setup);
}
function rewardOf(content, pins) {
	return pinned(content, pins).reduce((total, entry) => addReward(total, entry.condition.reward), NO_REWARD);
}
function addReward(one, other) {
	return {
		xp: one.xp + other.xp,
		gold: one.gold + other.gold,
		items: one.items + other.items,
		rarity: Math.min(1, one.rarity + other.rarity)
	};
}
function setupReward(content, setup) {
	return addReward(addReward(depthReward(content.runTable.depths, setup.depth), rewardOf(content, setup.pins)), lawAt(content, setup.depth)?.reward ?? NO_REWARD);
}
function leanBoostOf(content, pins) {
	return pinned(content, pins).reduce((total, entry) => total + entry.condition.shape.lean, 1);
}
function runLeanBoost(world) {
	const setup = shapedHere(world);
	return setup === null ? 1 : leanBoostOf(world.content, setup.pins);
}
function dangerOf(content, pins, depth = 1) {
	const pinDanger = pinned(content, pins).reduce((total, entry) => total + entry.condition.danger, 0);
	return depthDanger(content.runTable.depths, depth) + pinDanger;
}
function runReward(world) {
	const setup = shapedHere(world);
	return setup === null ? NO_REWARD : addReward(setupReward(world.content, setup), {
		...NO_REWARD,
		gold: bannersPaid(world.content, world.zone, setup).gold
	});
}
function endRun(world, end, unlockedDepth = null, marksGained = 0, vowOpened = false, gold = 0) {
	const active = world.run.active;
	if (active === null) return;
	const elapsed = runElapsed(world.run);
	delete world.run.elapsed;
	delete world.run.stood;
	world.run.active = null;
	if (end === "left") {
		world.runTrial = null;
		loseHoard(world, "left");
	}
	world.events.push({
		type: "run_ended",
		zone: active.zone,
		depth: active.depth,
		end,
		unlockedDepth,
		marksGained,
		...end === "cleared" ? { elapsed } : {},
		...gold > 0 ? { gold } : {},
		...vowOpened ? { vowOpened } : {}
	});
}
function settleRunZone(world, keepRun) {
	const active = world.run.active;
	if (active === null || active.zone === world.zone.id || keepRun) return;
	endRun(world, "left");
}
function conditionNamed(content, id) {
	return content.runTable.conditions.find((entry) => entry.id === id);
}
function carries(one, other, a, b) {
	return one.shape.mods.includes(a) && other.shape.mods.includes(b);
}
function modsApart(content, first, second) {
	return content.packRanks.apart.some(([a, b]) => carries(first, second, a, b) || carries(first, second, b, a));
}
function clashes(content, first, second) {
	const one = conditionNamed(content, first);
	const two = conditionNamed(content, second);
	if (one === void 0 || two === void 0) return false;
	return one.excludes.includes(second) || two.excludes.includes(first) || modsApart(content, one, two);
}
function conditionFrom(content, condition) {
	return condition.shape.mods.reduce((least, mod) => Math.max(least, content.packRanks.pool.find((choice) => choice.mod === mod)?.from ?? 0), 0);
}
function tooEarly(content, zone, id, level = zone.level) {
	const condition = conditionNamed(content, id);
	return condition !== void 0 && conditionFrom(content, condition) > level;
}
function clashIn(content, pins, id) {
	return pins.find((pin) => pin.condition !== id && clashes(content, pin.condition, id))?.condition ?? null;
}
// sim/world/character.ts
function refreshPlayer(world) {
	refreshHero(world, world.player);
}
function buildOf(content, player) {
	return heroBuild(content, player, () => heldPowers(content, player.equipped, player.powers), () => wornVariants(content, player.equipped));
}
function chartStats(world, player, allocated) {
	const temper = player === world.player && world.setAside === null ? temperMods(world.content.runTable.temper, world.run.temper) : [];
	const boons = world.setAside === null ? boonStatMods(world.content, player.flags) : [];
	if (allocated === player.allocated) {
		const build = buildOf(world.content, player);
		return cachedStats(build, [
			...buffMods(player.powers, player.wielding),
			...stanceMods(build.stances, player.powers.stances),
			...temper,
			...boons,
			...vowMods(player.powers)
		]);
	}
	const bearer = {
		...player,
		allocated: [...allocated]
	};
	return computeStats(world.content, player.level, player.equipped, allocated, [
		...buffMods(player.powers, player.wielding),
		...heroStanceMods(world.content, bearer),
		...temper,
		...boons,
		...vowMods(player.powers)
	], player.wielding);
}
function reckonHero(world, player) {
	player.wielding = heldGroup(world.content, player.equipped);
	player.powers.sworn = player === world.player && world.setAside === null && shapedHere(world) !== null ? swornVows(world.content, world.run) : [];
	const build = buildOf(world.content, player);
	const temper = player === world.player && world.setAside === null ? temperMods(world.content.runTable.temper, world.run.temper) : [];
	const boons = world.setAside === null ? boonStatMods(world.content, player.flags) : [];
	player.stats = cachedStats(build, [
		...buffMods(player.powers, player.wielding),
		...stanceMods(build.stances, player.powers.stances),
		...temper,
		...boons,
		...vowMods(player.powers)
	]);
	player.skills = player.bar.map((id) => {
		const skill = id === null ? void 0 : world.content.skills.get(id);
		return skill === void 0 ? null : resolveCachedSkill(build, skill, player.stats);
	});
	player.maxLife = player.stats.maxLife;
	player.life = Math.min(player.life, player.maxLife);
	player.mana = Math.min(player.mana, player.stats.maxMana);
}
function refreshHero(world, player) {
	reckonHero(world, player);
	world.events.push({ type: "character_changed" });
}
function refreshPowers(world, player) {
	reckonHero(world, player);
	world.events.push({
		type: "powers_changed",
		hero: player.id
	});
}
function heldForm(content, player, base) {
	return resolveCachedSkill(buildOf(content, player), base, player.stats);
}
function heldLook(world, skillId) {
	const player = world.player;
	const base = world.content.skills.get(skillId);
	if (base === void 0) return null;
	const through = variantChain(world.content, base, player.allocated, heldPowers(world.content, player.equipped, player.powers), wornVariants(world.content, player.equipped), player.wielding, player.changes).through;
	return player.powers.empowers.find((entry) => entry.look !== null && entry.skillMods.some((mod) => modTargets(world.content, mod, through)))?.look ?? null;
}
function killXp(world, xp, level, share = gapScale(world.content.player.xp.gap, world.player.level, level), heroLevel = world.player.level) {
	const gained = Math.round(xp * monsterXpScale(world.content.world.scaling, xpLevel(world.content.player.xp.gap, heroLevel, level)) * share);
	return xp > 0 ? Math.max(1, gained) : gained;
}
function bountyReduction(bounty, full, last) {
	if (last === null || full <= 0 || bounty >= full) return null;
	return {
		side: last.side,
		share: bounty / full
	};
}
function killReduction(world, level, hero = world.player) {
	return xpReduction(world.content.player.xp.gap, hero.level, level);
}
function grantXp(world, amount, reduced = null, player = world.player) {
	const result = applyXp(world.content.player.xp, player.level, player.xp, amount);
	player.xp = result.xp;
	world.events.push({
		type: "xp",
		hero: player.id,
		amount,
		reduced
	});
	if (result.levelsGained === 0) return;
	player.level = result.level;
	const points = result.levelsGained * world.content.chart.pointsPerLevel;
	player.skillPoints += points;
	world.events.push({
		type: "chart_point",
		hero: player.id,
		source: "level",
		points
	});
	refreshHero(world, player);
	player.life = player.maxLife;
	player.mana = player.stats.maxMana;
	world.events.push({
		type: "level_up",
		hero: player.id,
		level: player.level
	});
}
function addToInventory(world, item, hero = world.player) {
	if (!fits(world.content, hero.inventory, item)) return false;
	placeIn(world.content, hero.inventory, item);
	return true;
}
function refreshEquipment(world, player) {
	const dependsOnGear = (skill) => {
		const damage = world.content.skills.get(skill.form)?.damage;
		return damage?.dpsSupport !== void 0 || damage?.dpsFalloff !== void 0 || damage?.shortfall !== void 0;
	};
	if (player.pivot !== null && dependsOnGear(player.pivot.skill)) player.pivot = null;
	const action = player.action;
	if (action !== null && action.phase !== "recovery" && dependsOnGear(action.skill)) {
		toRecovery(player, action);
		player.combo = null;
	}
	refreshHero(world, player);
}
function equipFromInventory(world, inventoryIndex, player = world.player) {
	const item = player.inventory[inventoryIndex] ?? null;
	if (item === null) return;
	const slot = slotOf(world.content, item);
	if (slot === null) return;
	if (world.setAside !== null) {
		world.events.push({
			type: "notice",
			reason: "duel_gear",
			hero: player.id
		});
		return;
	}
	if (isUnidentified(item)) {
		world.events.push({
			type: "notice",
			reason: "unidentified",
			hero: player.id
		});
		return;
	}
	if (wouldPassLimit(world.content, player.equipped, item)) {
		world.events.push({
			type: "notice",
			reason: "legendary_limit",
			hero: player.id
		});
		return;
	}
	player.inventory[inventoryIndex] = player.equipped[slot];
	player.equipped[slot] = item;
	refreshEquipment(world, player);
}
function unequip(world, slot, player = world.player) {
	const item = player.equipped[slot];
	if (item === null) return;
	if (world.setAside !== null) {
		world.events.push({
			type: "notice",
			reason: "duel_gear",
			hero: player.id
		});
		return;
	}
	if (!addToInventory(world, item, player)) {
		world.events.push({
			type: "notice",
			reason: "inventory_full",
			hero: player.id
		});
		return;
	}
	player.equipped[slot] = null;
	refreshEquipment(world, player);
}
function dropFromInventory(world, inventoryIndex, player = world.player) {
	const item = player.inventory[inventoryIndex] ?? null;
	if (item === null || isStoryItem(world.content, item)) return;
	player.inventory[inventoryIndex] = null;
	dropOnGround(world, player.pos, {
		kind: "item",
		item
	}).discarded = true;
	world.events.push({ type: "character_changed" });
}
function arrangeInventory(world, from, to, player = world.player) {
	if (placeAt(world.content, player.inventory, from, player.inventory, to)) world.events.push({ type: "character_changed" });
}
function sortInventory(world, player = world.player) {
	const sorted = sortItemSlots(world.content, player.inventory);
	let moved = false;
	for (let index = 0; index < sorted.length; index += 1) if (sorted[index] !== (player.inventory[index] ?? null)) {
		moved = true;
		break;
	}
	if (!moved) return;
	player.inventory = sorted;
	world.events.push({ type: "character_changed" });
}
function slotSkill(world, slot, skill, player = world.player) {
	if (skill !== null && !player.learned.includes(skill)) return;
	if (player.action !== null && player.action.slot !== null) return;
	player.bar = assignSlot(player.bar, slot, skill);
	refreshHero(world, player);
}
function layStarter(world, item, player) {
	if (player.equipped.weapon === null && world.setAside === null) {
		player.equipped.weapon = item;
		return "hand";
	}
	if (addToInventory(world, item, player)) return "bag";
	dropOnGround(world, player.pos, {
		kind: "item",
		item
	}, lootOwner(world, player));
	return "ground";
}
function armForChart(world, player) {
	const wanted = wantedGroups(world.content, player.allocated);
	const owned = ownedGroups(world.content, [
		...Object.values(player.equipped),
		...player.company.flatMap((member) => Object.values(member.gear)),
		...player.inventory,
		...player === world.player ? [...world.stash, ...world.satchel] : [],
		...world.setAside === null ? [] : Object.values(world.setAside)
	]);
	for (const group of world.content.chart.weaponGroups) {
		const flag = armedFlag(group.id);
		if (!wanted.has(group.id) || owned.has(group.id) || player.flags[flag] !== void 0) continue;
		const item = starterFor(world.content, group, world.nextItemUid, player.level);
		if (item === null) continue;
		world.nextItemUid += 1;
		writeFlags(world, { [flag]: layStarter(world, item, player) }, player);
	}
}
function allocateNode(world, nodeId, player = world.player) {
	if (!canAllocate(world.content, player.allocated, player.skillPoints, nodeId)) return;
	player.allocated.push(nodeId);
	player.skillPoints -= 1;
	const unlock = findNode(world.content, nodeId)?.unlock ?? null;
	if (unlock !== null) learn(world, unlock, player);
	armForChart(world, player);
	refreshHero(world, player);
}
function pay$1(world, player, change, price) {
	if (change === "no_gold") world.events.push({
		type: "notice",
		reason: "no_gold",
		hero: player.id
	});
	if (change !== "ready") return false;
	player.gold -= price;
	return true;
}
function refundNode(world, nodeId, player = world.player) {
	if (!pay$1(world, player, refundState(world.content, player, nodeId), refundCost(world.content, player.level, 1))) return;
	player.allocated = player.allocated.filter((id) => id !== nodeId);
	player.skillPoints += 1;
	player.changes = heldChanges(world.content, player.allocated, player.changes);
	const unlock = findNode(world.content, nodeId)?.unlock ?? null;
	if (unlock !== null && !chartSkills(world.content, player.allocated).includes(unlock)) forget(world, unlock, player);
	refreshHero(world, player);
}
function respecChart(world, player = world.player) {
	const points = player.allocated.length;
	if (!pay$1(world, player, respecState(world.content, player), respecCost(world.content, player))) return;
	player.freeReset = false;
	for (const skill of chartSkills(world.content, player.allocated)) forget(world, skill, player);
	player.allocated = [];
	player.changes = {};
	player.skillPoints += points;
	refreshHero(world, player);
}
function chooseChange(world, skill, becomes, player = world.player) {
	if (!offersChange(world.content, player.allocated, skill, becomes) || player.changes[skill] === becomes) return;
	player.changes = {
		...player.changes,
		[skill]: becomes
	};
	refreshHero(world, player);
}
// sim/world/learning.ts
function learnSkills(world, player = world.player) {
	const fresh = learnable(world.content, player.learned, player.level, (when) => allHold(world, when, player));
	if (fresh.length === 0) return;
	for (const skill of fresh) learn(world, skill, player);
	refreshHero(world, player);
}
function grantPoints(world, player = world.player) {
	for (const grant of world.content.chart.grants) {
		if (player.grantsTaken.includes(grant.id) || !allHold(world, grant.when, player)) continue;
		player.grantsTaken.push(grant.id);
		player.skillPoints += grant.points;
		world.events.push({
			type: "chart_point",
			hero: player.id,
			source: grant.id,
			points: grant.points
		});
	}
}
function grantIds(grants, value) {
	const list = Array.isArray(value) ? value : [];
	return grants.filter((grant) => list.includes(grant.id)).map((grant) => grant.id);
}
// sim/content/markers.ts
function exitRole(content, zone, exit) {
	const target = content.zones.get(exit.to);
	return target !== void 0 && target.level > zone.level ? "down" : "up";
}
function markerKind(content, role, named) {
	return content.markers.kinds.get(named ?? content.markers.roles[role]) ?? null;
}
function markerFootprintKey(kind) {
	return `${kind.model}#${kind.solid.join("+")}`;
}
function withMarkerFootprints(library, footprints) {
	const kinds = /* @__PURE__ */ new Map();
	for (const [id, kind] of library.kinds) {
		if (kind.solid.length === 0) {
			kinds.set(id, kind);
			continue;
		}
		const measured = footprints.get(markerFootprintKey(kind));
		if (measured === void 0) throw new ContentError(`markers.${id}.solid`, `no footprint is measured under ${markerFootprintKey(kind)}; run node tools/prop-footprints.ts`);
		kinds.set(id, {
			...kind,
			footprints: measured.outlines
		});
	}
	return {
		...library,
		kinds
	};
}
function placeYaw(library, kind, facing) {
	return kind.facing === "arrival" && facing !== null ? Math.atan2(facing.x, facing.z) : library.cameraYawDegrees * Math.PI / 180;
}
function markerDressing(kind, zone) {
	const dressed = { ...kind.surfaces };
	for (const [part, surface] of Object.entries(zone.markerSurfaces)) if (part in dressed) dressed[part] = surface;
	return dressed;
}
function towards(from, to) {
	const dx = to.x - from.x;
	const dz = to.z - from.z;
	const length = Math.hypot(dx, dz);
	return length <= 0 ? null : {
		x: dx / length,
		z: dz / length
	};
}
function zonePlaces(content, zone) {
	const places = [];
	const add = (ref, role, named, x, z, facing) => {
		const kind = markerKind(content, role, named);
		if (kind !== null) places.push({
			ref,
			role,
			kind,
			x,
			z,
			facing,
			yaw: placeYaw(content.markers, kind, facing)
		});
	};
	if (zone.waypoint !== null) add({ type: "waypoint" }, "waypoint", zone.waypoint.marker, zone.waypoint.x, zone.waypoint.z, null);
	for (const exit of zone.kind === "void" ? [] : zone.exits) {
		if (exit.look === "mist") continue;
		add({
			type: "exit",
			exit: exit.id
		}, exitRole(content, zone, exit), exit.marker, exit.x, exit.z, towards(exit, exit.arrival));
	}
	for (const checkpoint of zone.checkpoints) add({
		type: "checkpoint",
		checkpoint: checkpoint.id
	}, "checkpoint", checkpoint.marker, checkpoint.x, checkpoint.z, null);
	return places;
}
function wayHomePlace(content, at) {
	const kind = markerKind(content, "home", null);
	return kind === null ? null : {
		ref: { type: "portal" },
		role: "home",
		kind,
		x: at.x,
		z: at.z,
		facing: null,
		yaw: placeYaw(content.markers, kind, null)
	};
}
function placeKey(ref) {
	if (ref.type === "exit") return `exit:${ref.exit}`;
	if (ref.type === "checkpoint") return `checkpoint:${ref.checkpoint}`;
	return ref.type;
}
function samePlace(a, b) {
	return a === null || b === null ? a === b : placeKey(a) === placeKey(b);
}
function zoneMarkerModels(content, zone) {
	return zonePlaces(content, zone).map((place) => place.kind.model);
}
function zoneMarkerSurfaces(content, zone) {
	return zonePlaces(content, zone).flatMap((place) => Object.values(markerDressing(place.kind, zone)));
}
function markerProblems(content) {
	const problems = [];
	for (const kind of content.markers.kinds.values()) {
		for (const surface of Object.values(kind.surfaces)) if (!content.surfaces.has(surface)) problems.push(`marker ${kind.id} dresses in unknown surface ${surface}`);
		for (const part of kind.glow) if (part in kind.surfaces) problems.push(`marker ${kind.id} both dresses and lights its ${part}`);
		for (const part of kind.solid) if (!(part in kind.surfaces)) problems.push(`marker ${kind.id} stands solid on ${part}, which is not one of its dressed parts`);
	}
	for (const zone of content.zones.values()) {
		for (const surface of Object.values(zone.markerSurfaces)) if (!content.surfaces.has(surface)) problems.push(`zone ${zone.id} dresses its markers in unknown surface ${surface}`);
		const named = [
			{
				at: "waypoint",
				id: zone.waypoint?.marker ?? null
			},
			...zone.exits.map((exit) => ({
				at: `exit ${exit.id}`,
				id: exit.marker
			})),
			...zone.checkpoints.map((point) => ({
				at: `checkpoint ${point.id}`,
				id: point.marker
			}))
		];
		for (const entry of named) if (entry.id !== null && !content.markers.kinds.has(entry.id)) problems.push(`zone ${zone.id} ${entry.at} names unknown marker kind ${entry.id}`);
	}
	return problems;
}
// sim/world/press-buffer.ts
var PRESS_BUFFER = {
	wait: .25,
	stale: 1.2
};
var EMPTY_BUFFER = {
	dodge: null,
	skill: null,
	move: null
};
var RANK_ORDER = [
	"dodge",
	"skill",
	"move"
];
function olderThan(entry, at) {
	return entry !== null && entry.at <= at;
}
function keepsSkill(press) {
	const command = press.command;
	return command.type === "walk" || command.type === "stop" || command.type === "move" && command.held;
}
function bufferPress(buffer, press) {
	switch (press.rank) {
		case "dodge": return {
			dodge: press,
			skill: olderThan(buffer.skill, press.at) ? null : buffer.skill,
			move: olderThan(buffer.move, press.at) ? null : buffer.move
		};
		case "skill": return {
			dodge: buffer.dodge,
			skill: press,
			move: olderThan(buffer.move, press.at) ? null : buffer.move
		};
		case "move": return {
			dodge: buffer.dodge,
			skill: keepsSkill(press) ? buffer.skill : null,
			move: press
		};
	}
	return buffer;
}
function without(buffer, rank) {
	switch (rank) {
		case "dodge": return {
			...buffer,
			dodge: null
		};
		case "skill": return {
			...buffer,
			skill: null
		};
		case "move": return {
			...buffer,
			move: null
		};
	}
	return buffer;
}
function entryOf(buffer, rank) {
	switch (rank) {
		case "dodge": return buffer.dodge;
		case "skill": return buffer.skill;
		case "move": return buffer.move;
	}
	return null;
}
function takePress(buffer, now, allowed) {
	let rest = buffer;
	for (const rank of RANK_ORDER) {
		const entry = entryOf(rest, rank);
		if (entry === null) continue;
		const age = now - entry.at;
		if (rank !== "move" && age > PRESS_BUFFER.stale) {
			rest = without(rest, rank);
			continue;
		}
		if (age <= PRESS_BUFFER.wait && !allowed(entry.command)) return {
			press: null,
			rest
		};
		return {
			press: entry,
			rest: without(rest, rank)
		};
	}
	return {
		press: null,
		rest
	};
}
function isEmpty(buffer) {
	return buffer.dodge === null && buffer.skill === null && buffer.move === null;
}
// sim/world/tailwind.ts
function calmTailwind() {
	return {
		points: 0,
		kills: 0,
		tier: 0,
		best: 0,
		fuse: 0,
		full: 0,
		lastKill: 0,
		xp: 0,
		gold: 0
	};
}
function tierAt(def, points) {
	let tier = 0;
	for (const entry of def.tiers) if (points >= entry.at) tier += 1;
	return tier;
}
function tierDef(def, tier) {
	return tier <= 0 ? null : def.tiers[tier - 1] ?? null;
}
function fuseFor(def, tier) {
	return tierDef(def, tier)?.fuse ?? def.fuse;
}
function killWeight(def, monster) {
	if (monster.revived) return 0;
	if (monster.def.boss !== null) return def.weights.boss;
	const rank = monster.def.rank;
	if (rank === null) return def.weights.plain;
	if (rank.leader) return def.weights.leader;
	return def.weights.ranks[rank.id] ?? def.weights.plain;
}
var NO_SHARES = {
	xp: 0,
	loot: 0
};
function tailwindShares(world, hero = world.player) {
	return tierDef(world.content.tailwind, carrierOf(world, hero).tailwind.tier) ?? NO_SHARES;
}
function tailwindPace(world, hero = world.player) {
	return 1 + (tierDef(world.content.tailwind, carrierOf(world, hero).tailwind.tier)?.speed ?? 0);
}
function feedTailwind(world, monster, xp, gold, hero = world.player) {
	const def = world.content.tailwind;
	const weight = killWeight(def, monster);
	if (weight <= 0 || !hero.alive) return;
	const state = hero.tailwind;
	const burst = state.points > 0 && world.time - state.lastKill <= def.burst.window;
	state.points += weight;
	state.kills += 1;
	state.xp += xp;
	state.gold += gold;
	state.lastKill = world.time;
	const tier = tierAt(def, state.points);
	if (tier > state.tier) world.events.push({
		type: "tailwind_rise",
		hero: hero.id,
		tier,
		points: state.points
	});
	state.tier = tier;
	state.best = Math.max(state.best, tier);
	state.full = fuseFor(def, tier);
	state.fuse = Math.min(state.full * def.burst.most, Math.max(state.fuse, state.full) + (burst ? def.burst.seconds : 0));
}
function fuseRate(world, player = world.player) {
	const def = world.content.tailwind;
	const still = !player.moving && player.action === null;
	let near = false;
	for (const monster of world.monsters) {
		if (!monster.alive) continue;
		const gap = Math.hypot(monster.pos.x - player.pos.x, monster.pos.z - player.pos.z);
		if (gap > def.fight.reach && gap > def.idle.reach) continue;
		if (regardOf(world.content, "player", monster.def.faction) !== "hostile") continue;
		if (monster.aggro && gap <= def.fight.reach) return def.fight.drain;
		if (gap <= def.idle.reach) near = true;
	}
	return still && !near ? def.idle.drain : 1;
}
function endTailwind(world, reason, hero = world.player) {
	const state = hero.tailwind;
	if (state.points <= 0) return;
	const best = reason === "fell" ? null : tierDef(world.content.tailwind, state.best);
	const xp = Math.round(state.xp * (best?.windfallXp ?? 0));
	const gold = Math.round(state.gold * (best?.windfallGold ?? 0));
	world.events.push({
		type: "tailwind_end",
		hero: hero.id,
		reason,
		best: state.best,
		points: state.points,
		kills: state.kills,
		xp,
		gold
	});
	hero.tailwind = calmTailwind();
	if (gold > 0) hero.gold += gold;
	if (xp > 0) grantXp(world, xp, null, hero);
}
function stepTailwindOf(world, hero, dt) {
	const state = hero.tailwind;
	if (state.points <= 0) return;
	state.fuse -= dt * fuseRate(world, hero);
	if (state.fuse <= 0) endTailwind(world, "faded", hero);
}
function stepTailwind(world, dt) {
	for (const hero of partyMembers(world)) stepTailwindOf(world, hero, dt);
}
var duel_kit_default = {
	rarity: "common",
	rareRarity: "rare",
	weapons: [
		"warden_broadsword",
		"iron_maul",
		"warden_arbalest",
		"stormcaller_stave"
	],
	families: {
		"blade": "millwheel",
		"heavy": "groundbreaker",
		"crossbow": "quietshot",
		"staff": "forkweather"
	},
	armour: {
		"head": "norman_helm",
		"chest": "warden_jerkin",
		"hands": "warden_gloves",
		"legs": "warden_breeches",
		"feet": "warden_boots"
	}
};
// sim/rl/kit.ts
var KIT_KEYS = /* @__PURE__ */ new Set([
	"rarity",
	"rareRarity",
	"weapons",
	"armour",
	"families"
]);
function readArmour(raw, where) {
	const source = fields(raw, where);
	const unknown = Object.keys(source).filter((key) => key === "weapon" || !ITEM_SLOTS.some((slot) => slot === key));
	if (unknown.length > 0) throw new ContentError(where, `${unknown.join(", ")} is not an armour slot`);
	return ITEM_SLOTS.flatMap((slot) => source[slot] === void 0 ? [] : [{
		slot,
		base: text(source, slot, where)
	}]);
}
function readFamilies(raw, where) {
	const source = fields(raw, where);
	return Object.fromEntries(Object.keys(source).map((group) => [group, text(source, group, where)]));
}
function readKit(raw, where) {
	const source = fields(raw, where);
	const unknown = Object.keys(source).filter((key) => !KIT_KEYS.has(key));
	if (unknown.length > 0) throw new ContentError(where, `unknown field ${unknown.join(", ")}`);
	return {
		rarity: text(source, "rarity", where),
		weapons: textList(source, "weapons", where),
		armour: readArmour(source["armour"], `${where}.armour`),
		rareRarity: text(source, "rareRarity", where),
		families: readFamilies(source["families"], `${where}.families`)
	};
}
var DUEL_KIT = readKit(duel_kit_default, "duel kit");
function weaponGroupOf(content, base) {
	const kind = base.weaponKind;
	return kind === null ? null : content.chart.weaponGroups.find((group) => group.kinds.includes(kind)) ?? null;
}
// sim/world/bench-hero.ts
function xpUpTo(curve, level, xp, target) {
	let needed = -xp;
	for (let at = level; at < target; at += 1) needed += xpToNextLevel(curve, at);
	return Math.max(0, needed);
}
function arm(world, hero) {
	if (hero.weapon === null) return [];
	const item = generateItem(world.content, createRng(hero.seed), world.nextItemUid, world.player.level, hero.weapon, world.content.rarities[0]?.id ?? null);
	if (item === null || world.content.itemBases.get(hero.weapon)?.slot !== "weapon") return [hero.weapon];
	world.nextItemUid += 1;
	world.player.equipped.weapon = item;
	return [];
}
function refillHero(world) {
	const player = world.player;
	if (!player.alive) return;
	player.life = player.maxLife;
	player.mana = player.stats.maxMana;
}
function readyBenchHero(world, hero) {
	world.rng.reseed(hero.seed);
	const player = world.player;
	const curve = world.content.player.xp;
	const target = Math.min(hero.level, curve.maxLevel);
	if (player.level < target) grantXp(world, xpUpTo(curve, player.level, player.xp, target));
	const unknown = hero.bar.filter((skill) => skill !== null && !world.content.skills.has(skill));
	for (const skill of hero.bar) if (skill !== null && !unknown.includes(skill)) learn(world, skill);
	player.bar = player.bar.map((current, slot) => {
		if (slot >= hero.bar.length) return current !== null && hero.bar.includes(current) ? null : current;
		const wanted = hero.bar[slot] ?? null;
		return wanted !== null && unknown.includes(wanted) ? null : wanted;
	});
	unknown.push(...arm(world, hero));
	refreshPlayer(world);
	refillHero(world);
	return unknown;
}
// sim/world/duel-family.ts
function rareBase(bases, slot, group, rng) {
	const choices = bases.filter((base) => base.slot === slot && (slot !== "weapon" || base.weaponKind !== null && group.kinds.includes(base.weaponKind)));
	const base = choices[rng.int(0, choices.length - 1)];
	if (base === void 0) throw new Error(`no rare duel base for ${group.name} in ${slot}`);
	return base;
}
function equipDuelFamily(world, rng, kit = DUEL_KIT) {
	const worn = world.player.equipped.weapon;
	const weapon = worn === null ? void 0 : world.content.itemBases.get(worn.base);
	const group = weapon === void 0 ? null : weaponGroupOf(world.content, weapon);
	if (group === null) return false;
	const family = kit.families[group.id];
	if (family === void 0) throw new Error(`no duel family for ${group.name}`);
	const bases = [...world.content.itemBases.values()];
	const pieces = coreFamilyPieces(world.content, family);
	const level = world.player.level;
	const rares = bases.filter((base) => base.power === null && base.dropWeight > 0 && base.minLevel <= level);
	for (const slot of ITEM_SLOTS) {
		const base = pieces.find((piece) => piece.slot === slot) ?? rareBase(rares, slot, group, rng);
		const item = generateItem(world.content, rng, world.nextItemUid, level, base.id, kit.rareRarity);
		if (item === null) throw new Error(`could not roll duel item ${base.id}`);
		world.nextItemUid += 1;
		world.player.equipped[slot] = item;
	}
	refreshPlayer(world);
	refillHero(world);
	return true;
}
// sim/world/duel-gear.ts
function groupOf(world, item) {
	const base = item === null ? void 0 : world.content.itemBases.get(item.base);
	return base === void 0 ? null : weaponGroupOf(world.content, base);
}
function standardWeapon(world, kit, worn) {
	const group = groupOf(world, worn);
	if (group === null) return null;
	return kit.weapons.find((id) => {
		const base = world.content.itemBases.get(id);
		return base !== void 0 && weaponGroupOf(world.content, base)?.id === group.id;
	}) ?? null;
}
function standardPieces(world, kit, worn) {
	const weapon = standardWeapon(world, kit, worn.weapon);
	return [...weapon === null ? [] : [{
		slot: "weapon",
		base: weapon
	}], ...kit.armour];
}
function wearDuelKit(world, kit = DUEL_KIT) {
	if (world.setAside !== null) return;
	const player = world.player;
	world.setAside = { ...player.equipped };
	if (equipDuelFamily(world, createRng(world.rng.state()), kit)) return;
	const pieces = standardPieces(world, kit, player.equipped);
	for (const slot of ITEM_SLOTS) player.equipped[slot] = null;
	for (const piece of pieces) {
		player.equipped[piece.slot] = {
			uid: world.nextItemUid,
			base: piece.base,
			rarity: kit.rarity,
			level: player.level,
			affixes: [],
			ledger: null
		};
		world.nextItemUid += 1;
	}
	refreshPlayer(world);
	if (!player.alive) return;
	player.life = player.maxLife;
	player.mana = player.stats.maxMana;
}
function restoreDuelGear(world) {
	const kept = world.setAside;
	if (kept === null) return;
	const player = world.player;
	const share = player.maxLife > 0 ? player.life / player.maxLife : 1;
	const manaShare = player.stats.maxMana > 0 ? player.mana / player.stats.maxMana : 1;
	for (const slot of ITEM_SLOTS) player.equipped[slot] = kept[slot];
	world.setAside = null;
	refreshPlayer(world);
	if (!player.alive) return;
	player.life = Math.max(1, Math.round(player.maxLife * share));
	player.mana = player.stats.maxMana * manaShare;
}
// sim/content/regalia.ts
var CRESTS = [
	"bell",
	"scales",
	"snowflake",
	"candle",
	"keys",
	"sun",
	"anchor",
	"quill",
	"pipes",
	"bolt",
	"nautilus",
	"mirror"
];
var MANTLE_CUTS = [
	"stalker",
	"archer",
	"chanter",
	"reaver",
	"breaker",
	"sovereign",
	"rime",
	"dial"
];
var VAULTS = [
	"kiln",
	"glacier",
	"sluice",
	"folio"
];
var VAULT_RADIUS = 1.65;
// sim/nav/marker-bodies.ts
function markerBodies(content, zone) {
	return zonePlaces(content, zone).flatMap((place) => outlineBlockers(place.kind.footprints, place.x, place.z, place.yaw));
}
function zoneGrid(content, zone, flags) {
	const bodies = markerBodies(content, zone);
	for (const p of zone.props) if (p.vault !== void 0 && flags?.[p.vault.seal] !== "yes") bodies.push({
		kind: "capsule",
		from: p,
		to: p,
		radius: VAULT_RADIUS
	});
	return withBodies(buildNavGrid(zone, content.props, content.surfaces, content.player.radius), bodies);
}
// sim/content/road.ts
function objectivePaths(objective) {
	return objective.type === "either" ? objective.paths : [objective];
}
function roadFlagNames(content) {
	const names = [];
	for (const zone of content.zones.values()) {
		for (const prop of zone.props) if (prop.discovery !== void 0) names.push(prop.discovery.flag);
		for (const exit of zone.exits) names.push(...Object.keys(exit.sets ?? {}));
		for (const trigger of zone.triggers) names.push(...Object.keys(trigger.sets));
		for (const scene of zone.scenes) names.push(...Object.keys(scene.owes), ...Object.keys(scene.sets));
	}
	for (const quest of content.quests.values()) for (const objective of quest.objectives) {
		names.push(...Object.keys(objective.sets));
		for (const path of objectivePaths(objective)) if (path !== objective) names.push(...Object.keys(path.sets));
	}
	if (content.world.retired !== null) names.push(...Object.keys(content.world.retired.flags));
	names.push(...Object.keys(content.moments.cleared));
	return names;
}
function hearableIds(content) {
	const ids = /* @__PURE__ */ new Set();
	for (const npc of content.npcs.values()) for (const talk of npc.talks) ids.add(talk.id);
	for (const zone of content.zones.values()) for (const voice of zone.voices) ids.add(voice.id);
	return ids;
}
function conditionProblems(content, flags, holder, list) {
	const problems = [];
	for (const entry of list) {
		if (entry.type === "flag") {
			if (!flags.has(entry.flag)) problems.push(`${holder} names flag ${entry.flag}, which nothing sets`);
			continue;
		}
		if (entry.type === "shore" || entry.type === "level" || entry.type === "restraint" || entry.type === "gold" || entry.type === "bag" || entry.type === "unidentified" || entry.type === "vault") continue;
		if (entry.type === "defeated") {
			const def = content.monsters.get(entry.monster);
			if (def === void 0) problems.push(`${holder} names unknown monster ${entry.monster}`);
			else if ((def.boss?.firstKill ?? null) === null) problems.push(`${holder} names ${entry.monster}, whose defeat nothing records`);
			continue;
		}
		if (entry.type === "visited") {
			if (!content.zones.has(entry.zone)) problems.push(`${holder} names unknown zone ${entry.zone}`);
			continue;
		}
		if (entry.type === "zone") {
			if (!content.zones.has(entry.is)) problems.push(`${holder} names unknown zone ${entry.is}`);
			continue;
		}
		if (entry.type === "heard") {
			if (!hearableIds(content).has(entry.id)) problems.push(`${holder} names ${entry.id}, which no talk or voice has`);
			continue;
		}
		if (entry.type === "hero") {
			if (!content.player.heroes.some((hero) => hero.id === entry.is)) problems.push(`${holder} names unknown hero ${entry.is}`);
			continue;
		}
		const questDef = content.quests.get(entry.quest);
		if (questDef === void 0) problems.push(`${holder} names unknown quest ${entry.quest}`);
		else if (entry.type === "objective" && !questDef.objectives.some((candidate) => candidate.id === entry.objective)) problems.push(`${holder} names unknown objective ${entry.quest}.${entry.objective}`);
	}
	return problems;
}
function pathProblems(content, at, path) {
	let problem = null;
	switch (path.type) {
		case "talk":
			if (!content.npcs.has(path.npc)) problem = `${at} names unknown npc ${path.npc}`;
			else if (path.talk !== null && !(content.npcs.get(path.npc)?.talks.some((talk) => talk.id === path.talk) ?? false)) problem = `${at} names talk ${path.talk}, which ${path.npc} does not have`;
			break;
		case "reach":
			if (!content.zones.has(path.zone)) problem = `${at} names unknown zone ${path.zone}`;
			break;
		case "defeat":
			if (!content.monsters.has(path.monster)) problem = `${at} names unknown monster ${path.monster}`;
			break;
		case "moment": if (![...content.zones.values()].some((zone) => zone.moments?.combat === true)) problem = `${at} needs a zone whose moments can be fought`;
	}
	return problem === null ? [] : [problem];
}
function driftProblems(zone, drift) {
	const problems = [];
	for (let row = drift.row; row < drift.row + drift.rows; row += 1) for (let column = drift.column; column < drift.column + drift.columns; column += 1) if (!isFloorCell(zone, column, row)) problems.push(`zone ${zone.id} drift ${drift.id} covers cell ${column},${row}, which is not floor`);
	const covers = (x, z) => {
		const column = Math.floor(x / zone.cellSize);
		const row = Math.floor(z / zone.cellSize);
		return column >= drift.column && column < drift.column + drift.columns && row >= drift.row && row < drift.row + drift.rows;
	};
	const anchors = [
		{
			name: "the player start",
			x: zone.playerStart.x,
			z: zone.playerStart.z
		},
		...zone.exits.flatMap((exit) => [{
			name: `exit ${exit.id}`,
			x: exit.x,
			z: exit.z
		}, {
			name: `exit ${exit.id} arrival`,
			x: exit.arrival.x,
			z: exit.arrival.z
		}]),
		...zone.checkpoints.map((checkpoint) => ({
			name: `checkpoint ${checkpoint.id}`,
			x: checkpoint.x,
			z: checkpoint.z
		})),
		...zone.waypoint === null ? [] : [{
			name: "the waypoint",
			x: zone.waypoint.x,
			z: zone.waypoint.z
		}]
	];
	for (const anchor of anchors) if (covers(anchor.x, anchor.z)) problems.push(`zone ${zone.id} drift ${drift.id} covers ${anchor.name}, which must stay on firm ground`);
	return problems;
}
function overlaps(a, b) {
	return a.column < b.column + b.columns && b.column < a.column + a.columns && a.row < b.row + b.rows && b.row < a.row + a.rows;
}
function staysBeaten(pack, monster) {
	return pack.when.some((entry) => entry.type === "defeated" && entry.not && entry.monster === monster);
}
function bossPackProblems(content) {
	const problems = [];
	for (const zone of content.zones.values()) for (const pack of zone.packs) for (const member of pack.members) if ((content.monsters.get(member.monster)?.boss?.firstKill ?? null) !== null && !staysBeaten(pack, member.monster)) problems.push(`zone ${zone.id} places boss ${member.monster} without a defeated condition, so it would stand again after its defeat`);
	return problems;
}
function roadProblems(content, flags) {
	const problems = [];
	for (const zone of content.zones.values()) {
		for (const drift of zone.drifts) problems.push(...driftProblems(zone, drift));
		zone.drifts.forEach((drift, index) => {
			for (const other of zone.drifts.slice(index + 1)) if (overlaps(drift, other)) problems.push(`zone ${zone.id} drifts ${drift.id} and ${other.id} overlap; a cell drifts with one patch only`);
		});
		for (const trigger of zone.triggers) problems.push(...conditionProblems(content, flags, `zone ${zone.id} trigger ${trigger.id}`, trigger.when));
		if (zone.kind === "void" && (zone.drifts.length > 0 || zone.triggers.length > 0)) problems.push(`zone ${zone.id} is a void: it cannot hold drifts or triggers`);
	}
	for (const quest of content.quests.values()) for (const objective of quest.objectives) {
		const at = `quest ${quest.id} objective ${objective.id}`;
		problems.push(...conditionProblems(content, flags, at, objective.when));
		if (objective.meanwhile !== void 0 && !content.zones.has(objective.meanwhile)) problems.push(`${at} waits in unknown zone ${objective.meanwhile}`);
		for (const path of objectivePaths(objective)) {
			const where = path === objective ? at : `${at} path ${path.id}`;
			if (path !== objective) problems.push(...conditionProblems(content, flags, where, path.when));
			problems.push(...pathProblems(content, where, path));
		}
	}
	for (const act of content.world.acts) if (act.end !== null) problems.push(...conditionProblems(content, flags, `act ${act.id} end`, act.end.when));
	const retired = content.world.retired;
	if (retired !== null) {
		if (!content.zones.has(retired.to)) problems.push(`retired zones lead to unknown zone ${retired.to}`);
		for (const id of retired.zones) if (content.zones.has(id)) problems.push(`zone ${id} is retired but still exists`);
	}
	return problems;
}
// sim/world/wight-oath.ts
var WIGHT = {
	quest: "three_cold_lamps",
	last: "oath",
	form: "wight_man",
	limit: 50,
	lamps: [
		"east",
		"west",
		"north"
	]
};
function oathExpired(hero) {
	const flags = hero.flags;
	return hero.level >= WIGHT.limit || flags["thread_freed"] !== void 0 || flags["loom_defeated"] !== void 0 || flags["seeker_defeated"] !== void 0;
}
function canTakeOath(world) {
	const { dialogue, player } = world;
	return dialogue?.npc.id === "wick" && dialogue.talk.id === "wick_cold_lamps" && !dialogue.replay && dialogue.index === dialogue.talk.lines.length - 1 && world.zone.id === "hideout" && player.hero === "man" && player.life > 0 && !oathExpired(player) && player.flags["wight_lamp"] === "lit" && player.flags["wick_freed"] !== void 0 && player.flags["first_to_stop_defeated"] !== void 0 && objectiveState(world, WIGHT.quest, WIGHT.last) === "current";
}
function lampsMatch(lamps) {
	return Array.isArray(lamps) && lamps.length === WIGHT.lamps.length && WIGHT.lamps.every((lamp, index) => lamps[lamps.length - index - 1] === lamp);
}
function takeOath(world, lamps) {
	if (!canTakeOath(world) || !lampsMatch(lamps)) return;
	closeDialogue(world, true);
	world.player.hero = WIGHT.form;
	delete world.player.appearance;
	world.events.push({ type: "character_changed" });
}
// sim/world/ledger.ts
var LEDGER_ID = /^itm_[A-Za-z0-9_-]{22}$/;
var LIFT = { salt: 1597463007 };
function liftedBySeed(seed, chance) {
	return createRng((seed ^ LIFT.salt) >>> 0).chance(chance);
}
function liftsNext(world, chance) {
	const ticket = world.ledger.tickets[0];
	return ticket === void 0 ? world.rng.chance(chance) : liftedBySeed(ticket.seed, chance);
}
function emptyLedger() {
	return {
		tickets: [],
		claims: [],
		waiting: [],
		spent: /* @__PURE__ */ new Set()
	};
}
function seedless(world, base, rarity) {
	const def = base === null ? void 0 : world.content.itemBases.get(base);
	const tier = world.content.rarities.find((candidate) => candidate.id === rarity);
	return def !== void 0 && def.power === null && tier !== void 0 && tier.affixMax === 0;
}
function sourceZone(source) {
	switch (source.kind) {
		case "start":
		case "trader": return null;
		case "first": return source.from.zone;
		case "monster":
		case "forge":
		case "leader":
		case "lifted":
		case "boss":
		case "moment":
		case "find":
		case "cache": return source.zone;
	}
	return null;
}
function makeItem(world, level, base, rarity, source, fallback = world.rng, floor = null, finder = world.player) {
	const ticket = world.ledger.tickets.shift();
	const rng = ticket === void 0 ? fallback : createRng(ticket.seed);
	const zone = sourceZone(source);
	const boost = zone === null || source.kind === "forge" ? 1 : runLeanBoost(world);
	const legendary = zone === null || rarity !== null ? 1 : boonLegendaryWeight(world.content, finder.flags);
	const forge = source.kind === "forge" ? world.run.forge?.find((record) => record.number === source.number) : void 0;
	const rolled = rollLeaned(world.content, rng, world.nextItemUid, level, {
		base,
		rarity,
		floor,
		zone,
		...forge === void 0 ? {} : { forge }
	}, boost, legendary);
	if (rolled === null) {
		if (ticket !== void 0) world.ledger.tickets.unshift(ticket);
		return null;
	}
	const found = source.kind !== "start" && source.kind !== "trader";
	const item = found ? veiled(world.content, rolled) : rolled;
	world.nextItemUid += 1;
	if (found) world.events.push({
		type: "item_found",
		hero: finder.id,
		rarity: item.rarity
	});
	if (ticket === void 0 && seedless(world, base, rarity)) world.ledger.waiting.push({
		uid: item.uid,
		source,
		level: item.level
	});
	if (ticket !== void 0) {
		world.ledger.spent.add(ticket.id);
		world.ledger.claims.push({
			uid: item.uid,
			ticket: ticket.id,
			source,
			level: item.level,
			boost,
			...legendary !== 1 ? { legendary } : {}
		});
	}
	return item;
}
function giveTickets(world, tickets) {
	const held = new Set(world.ledger.tickets.map((ticket) => ticket.id));
	const fresh = [];
	for (const ticket of tickets) {
		if (held.has(ticket.id) || world.ledger.spent.has(ticket.id)) continue;
		held.add(ticket.id);
		fresh.push(ticket);
	}
	world.ledger.tickets = [...world.ledger.tickets, ...fresh];
	for (const late of world.ledger.waiting.splice(0, world.ledger.waiting.length)) {
		const ticket = world.ledger.tickets.shift();
		if (ticket === void 0) {
			world.ledger.waiting.push(late);
			continue;
		}
		world.ledger.spent.add(ticket.id);
		world.ledger.claims.push({
			uid: late.uid,
			ticket: ticket.id,
			source: late.source,
			level: late.level,
			boost: 1
		});
	}
}
function keepTickets(world, keep) {
	world.ledger.tickets = world.ledger.tickets.filter(keep);
}
function takeClaims(world) {
	const claims = world.ledger.claims;
	world.ledger.claims = [];
	return claims;
}
function sameRoll(item, minted) {
	if (item.base !== minted.base || item.rarity !== minted.rarity || item.level !== minted.level || item.affixes.length !== minted.affixes.length) return false;
	return item.affixes.every((affix, index) => {
		const other = minted.affixes[index];
		return other !== void 0 && affix.affix === other.affix && affix.value === other.value && affix.slotVersion === other.slotVersion;
	});
}
function withoutTicket(item) {
	const { pendingTicket: _ticket, ...rest } = item;
	return rest;
}
function settleList(list, uid, change) {
	const index = list.findIndex((item) => item !== null && item.uid === uid);
	const item = list[index];
	if (item === void 0 || item === null) return null;
	const next = change(item);
	if (next !== null) list[index] = next;
	return next !== null;
}
function settleWorn(world, uid, change) {
	for (const equipped of [world.player.equipped, ...world.player.company.map((member) => member.gear)]) for (const slot of ITEM_SLOTS) {
		const item = equipped[slot];
		if (item === null || item.uid !== uid) continue;
		const next = change(item);
		if (next !== null) equipped[slot] = next;
		return next !== null;
	}
	return null;
}
function settleGround(world, uid, change) {
	const parked = world.portal?.kept?.type === "live" ? world.portal.kept.ground : [];
	for (const ground of [...world.ground, ...parked]) {
		if (ground.content.kind !== "item" || ground.content.item.uid !== uid) continue;
		const next = change(ground.content.item);
		if (next !== null) ground.content = {
			kind: "item",
			item: next
		};
		return next !== null;
	}
	return null;
}
function settleVendors(world, uid, change) {
	for (const vendor of Object.values(world.vendors)) {
		const found = settleList(vendor.stock, uid, change) ?? settleList(vendor.buyback, uid, change);
		if (found !== null) return found;
	}
	return null;
}
function changeItem(world, uid, change) {
	return settleGround(world, uid, change) ?? settleList(world.player.inventory, uid, change) ?? settleWorn(world, uid, change) ?? settleList(world.satchel, uid, change) ?? settleList(world.stash, uid, change) ?? settleVendors(world, uid, change) ?? false;
}
function reserveItem(world, uid, ticket, clear) {
	return changeItem(world, uid, (item) => {
		if (item.ledger !== null) return null;
		if (clear) return item.pendingTicket === ticket ? withoutTicket(item) : null;
		return item.pendingTicket === void 0 ? {
			...item,
			pendingTicket: ticket
		} : null;
	});
}
function confirmItem(world, uid, minted, reserved) {
	if (!LEDGER_ID.test(minted.id)) return false;
	return changeItem(world, uid, (item) => {
		if (reserved !== void 0 && (item.pendingTicket !== reserved || item.ledger !== null)) return null;
		return sameRoll(item, minted) ? {
			...withoutTicket(item),
			ledger: minted.id
		} : null;
	});
}
// sim/world/loot.ts
function held(player) {
	const bases = /* @__PURE__ */ new Set();
	for (const item of Object.values(player.equipped)) if (item !== null) bases.add(item.base);
	for (const member of player.company) for (const item of Object.values(member.gear)) if (item !== null) bases.add(item.base);
	for (const item of player.inventory) if (item !== null) bases.add(item.base);
	return bases;
}
function firstDropBases(content, player, level) {
	const owned = held(player);
	return [...content.itemBases.values()].filter((base) => base.dropWeight > 0 && base.power === null && base.minLevel <= level && base.slot !== null && player.equipped[base.slot] === null && !owned.has(base.id));
}
function rank(content, rarity) {
	return rarity === null ? -1 : content.rarities.findIndex((candidate) => candidate.id === rarity);
}
function fightSource(source) {
	switch (source.kind) {
		case "monster":
		case "boss":
		case "moment": return source;
		case "forge":
		case "leader":
		case "lifted":
		case "first":
		case "find":
		case "cache":
		case "start":
		case "trader": return null;
	}
	return null;
}
function firstDrop(world, level, rarity, from, hero) {
	const content = world.content;
	const base = pickWeighted(world.rng, firstDropBases(content, hero, level).map((candidate) => ({
		weight: candidate.dropWeight,
		base: candidate
	})))?.base ?? null;
	if (base === null) return null;
	const floor = content.player.firstDrop.rarity;
	const chosen = rarity !== null && rank(content, rarity) > rank(content, floor) ? rarity : floor;
	return makeItem(world, level, base.id, chosen, {
		kind: "first",
		base: base.id,
		from
	}, world.rng, null, hero);
}
function rollDrop(world, level, rarity, source, floor = null, hero = world.player) {
	const flag = world.content.player.firstDrop.flag;
	const from = fightSource(source);
	const wantFirst = hero.flags[flag] === void 0 && floor === null && from !== null;
	if (wantFirst && world.ledger.tickets.length === 0) return makeItem(world, level, null, rarity, source, world.rng, floor, hero);
	const item = (wantFirst && from !== null ? firstDrop(world, level, rarity, from, hero) : null) ?? makeItem(world, level, null, rarity, source, world.rng, floor, hero);
	if (item === null) return null;
	writeFlags(world, { [flag]: "yes" }, hero);
	return item;
}
// sim/world/lead.ts
function alongPath(from, path, reach) {
	let at = {
		x: from.x,
		z: from.z
	};
	let left = reach;
	for (const point of path) {
		const gap = Math.hypot(point.x - at.x, point.z - at.z);
		if (gap >= left) return {
			x: at.x + (point.x - at.x) / gap * left,
			z: at.z + (point.z - at.z) / gap * left
		};
		left -= gap;
		at = {
			x: point.x,
			z: point.z
		};
	}
	return at;
}
function ledAim(foe, lead) {
	if (lead <= 0 || foe.kind !== "player" || !foe.moving || foe.path.length === 0) return {
		x: foe.pos.x,
		z: foe.pos.z
	};
	return alongPath(foe.pos, foe.path, foe.stats.moveSpeed * foe.tempo * lead);
}
// sim/world/pursuit.ts
var PACK = {
	reach: 4,
	clearance: .45,
	lookAhead: 2.6,
	lead: .16,
	maxLead: 1.1,
	heavy: .65,
	tight: .55,
	normal: 1.35,
	wide: 2,
	maxSlope: .58,
	fade: 2.5,
	step: .25,
	phase: .61803398875
};
function pursuitGroup(world) {
	if (world.monsters.some((m) => m.alive && m.aggro && m.def.boss !== null)) return null;
	const members = world.monsters.filter((m) => m.alive && m.def.boss === null && m.summonerId === null && m.aggro && !m.returning && m.spawnTime <= 0);
	return members.length < 2 ? null : {
		members,
		grid: crowdGrid(members.map((m) => m.pos), PACK.reach)
	};
}
function width(m) {
	const type = m.def.behaviour.type;
	return type === "stalker" || type === "ambush" || type === "swarm" ? PACK.wide : m.radius >= PACK.heavy ? PACK.tight : PACK.normal;
}
function pursuitGoal(world, group, m, foe, range) {
	const goal = foe.pos;
	if (group === null || foe.kind !== "player" || m.def.boss !== null || m.summonerId !== null || m.root > 0) return goal;
	const gap = distance(m.pos, goal);
	const remaining = gap - foe.radius - range;
	if (remaining <= PACK.step) return goal;
	const x = (goal.x - m.pos.x) / gap;
	const z = (goal.z - m.pos.z) / gap;
	const side = m.id % 2 === 0 ? 1 : -1;
	let pressure = 0;
	let aligned = 0;
	let blocked = false;
	let crowd = 0;
	const reachSq = PACK.reach * PACK.reach;
	const near = neighboursAfterView(group.grid, m.pos, -1);
	for (let i = 0; i < near.length; i += 1) {
		const index = near[i];
		const other = index === void 0 ? void 0 : group.members[index];
		if (other === void 0 || other === m) continue;
		const dx = other.pos.x - m.pos.x;
		const dz = other.pos.z - m.pos.z;
		if (dx * dx + dz * dz >= reachSq) continue;
		const separation = Math.hypot(dx, dz);
		if (separation >= PACK.reach) continue;
		const ahead = dx * x + dz * z;
		const across = dz * x - dx * z;
		const room = m.radius + other.radius + PACK.clearance;
		if (Math.abs(across) < room && Math.abs(ahead) > PACK.step) {
			aligned++;
			if (ahead > 0 && ahead < PACK.lookAhead) blocked = true;
		}
		crowd = Math.max(crowd, Math.min(1, PACK.reach - separation));
		if (ahead < 0 || ahead >= PACK.lookAhead || Math.abs(across) >= room) continue;
		const away = Math.abs(across) < PACK.step ? side : -Math.sign(across);
		pressure += away * (room - Math.abs(across)) * (1 - ahead / PACK.lookAhead);
	}
	if (crowd === 0) return goal;
	const nav = routedGrid(world.grid);
	if (blocked && aligned >= 2 && remaining > 1) {
		const forward = Math.min(remaining, PACK.lookAhead);
		const center = {
			x: m.pos.x + x * forward,
			z: m.pos.z + z * forward
		};
		const shift = (Math.abs(pressure) > PACK.step ? Math.sign(pressure) : side) * Math.min(forward, Math.max(1.1, width(m)));
		if (lineWalkable(nav, m.pos, center)) for (const offset of [shift, -shift]) {
			const shoulder = {
				x: m.pos.x - z * offset,
				z: m.pos.z + x * offset
			};
			const lane = {
				x: center.x - z * offset,
				z: center.z + x * offset
			};
			if (lineWalkable(nav, m.pos, shoulder) && lineWalkable(nav, m.pos, lane) && lineWalkable(nav, lane, center)) return lane;
		}
	}
	if (!foe.moving && pressure === 0 || m.stuckTime > 0 || !lineWalkable(nav, m.pos, goal)) return goal;
	const spread = width(m);
	const lane = side * spread * (.5 + .5 * (m.id * PACK.phase % 1));
	const aim = foe.moving && m.id % 3 === 0 ? ledAim(foe, PACK.lead) : goal;
	const intercept = distance(aim, goal) <= PACK.maxLead ? aim : goal;
	const shift = ((foe.moving ? lane : 0) + clamp$1(pressure, -spread, spread)) * crowd * Math.min(1, remaining / PACK.fade);
	const limit = remaining * PACK.maxSlope;
	const offset = clamp$1(shift, -limit, limit);
	const candidate = {
		x: intercept.x - z * offset,
		z: intercept.z + x * offset
	};
	if (distance(candidate, goal) > limit || !lineWalkable(nav, m.pos, candidate) || !lineWalkable(nav, candidate, goal)) return goal;
	const shoulder = {
		x: m.pos.x - z * offset,
		z: m.pos.z + x * offset
	};
	return lineWalkable(nav, m.pos, shoulder) ? candidate : goal;
}
// sim/world/glitch-hold.ts
function attacksHeld(world) {
	const phase = world.scene?.phase ?? null;
	return world.time < world.glitch.holdUntil || phase === "strike";
}
// sim/world/dodge.ts
function isDodge(skill) {
	switch (skill.delivery.type) {
		case "dash":
		case "blink": return true;
		case "arc":
		case "nova":
		case "projectile":
		case "mark":
		case "field":
		case "revive":
		case "summon":
		case "area":
		case "chain":
		case "beam": return false;
	}
	return false;
}
function recoveringFromDodge(action) {
	return action?.phase === "recovery" && isDodge(action.skill);
}
function dodgesAtOnce(skill, targeted) {
	return isDodge(skill) && (skill.delivery.type === "dash" || !targeted);
}
function givesWayToDodge(action, held) {
	switch (action.phase) {
		case "recovery":
		case "channel": return true;
		case "windup": return held && action.skill.press !== null;
	}
	return false;
}
// sim/world/vows.ts
var VOW = { grace: 1.5 };
function vowsHere(world) {
	return world.setAside !== null || shapedHere(world) === null ? [] : swornVows(world.content, world.run);
}
function stepVows(world) {
	if (sameVows(world.player.powers.sworn ?? [], vowsHere(world))) return;
	refreshPlayer(world);
}
function swear(world, id) {
	if (world.service?.kind !== "descent") return false;
	const tier = openTiers(world.content, world.run).find((entry) => entry.choices.some((vow) => vow.id === id));
	const held = world.run.vows ?? [];
	if (tier === void 0 || held.includes(id)) return false;
	world.run.vows = [...held.filter((other) => !tier.choices.some((vow) => vow.id === other)), id];
	return true;
}
function standsAgain(world, target) {
	if (target !== world.player || world.run.stood === true) return false;
	const share = Math.max(0, ...vowsHere(world).map((vow) => vow.standsUp));
	if (share === 0) return false;
	world.run.stood = true;
	target.life = Math.max(1, Math.round(target.maxLife * share));
	target.invulnerable = Math.max(target.invulnerable, VOW.grace);
	world.events.push({
		type: "stood_again",
		hero: target.id,
		pos: {
			x: target.pos.x,
			z: target.pos.z
		}
	});
	return true;
}
// sim/world/run-shape.ts
var SHAPE = {
	calls: 3,
	mendKept: .5
};
function rankContent(content, shaping, without = []) {
	const meets = (pair) => !pair.some((id) => without.includes(id));
	const own = (content.runTable.apart ?? []).filter(meets);
	if (shaping === null || own.length === 0) return content;
	const base = content.packRanks.apart;
	const narrowed = own.some((pair) => pair.some((id) => shaping.mods.includes(id)));
	const apartFirst = [[...base, ...own], ...narrowed ? [[...base.filter(meets), ...own]] : []];
	return {
		...content,
		packRanks: {
			...content.packRanks,
			apartFirst
		}
	};
}
function filledBy(content, rng, shaping, base) {
	if (shaping === null || shaping.fill.length === 0 || base.boss !== null || base.rank !== null || shaping.fill.includes(base.id)) return base;
	const id = shaping.fill.length === 1 ? shaping.fill[0] : shaping.fill[rng.int(0, shaping.fill.length - 1)];
	const fill = id === void 0 ? void 0 : content.monsters.get(id);
	return fill === void 0 || fill.boss !== null ? base : fill;
}
function grownCount(rng, shaping, count) {
	if (shaping === null || shaping.grow <= 0 || count <= 0) return count;
	const more = count * shaping.grow;
	const whole = Math.floor(more);
	return count + whole + (rng.chance(more - whole) ? 1 : 0);
}
function shapeDef(content, shaping, def) {
	if (def.boss !== null) return def;
	const fresh = modsNamed(content.monsterMods, shaping.mods.filter((id) => !def.mods.includes(id)));
	const all = withMods(def.rank?.leader === true ? {
		...def,
		rank: {
			...def.rank,
			items: def.rank.items + (shaping.leaderItems ?? 0)
		}
	} : def, fresh);
	const modded = all.summon === null ? all : {
		...all,
		summon: {
			...all.summon,
			total: SHAPE.calls
		}
	};
	if (shaping.life <= 0 && shaping.damage <= 0) return modded;
	return {
		...modded,
		regen: modded.regen * (1 + Math.max(0, shaping.life)) ** -SHAPE.mendKept,
		life: modded.life * (1 + shaping.life),
		damageMin: modded.damageMin * (1 + shaping.damage),
		damageMax: modded.damageMax * (1 + shaping.damage)
	};
}
function shapeDefs(content, shaping, defs) {
	if (shaping === null) return [...defs];
	return defs.map((def) => shapeDef(content, shaping, def));
}
// sim/world/monster-scale.ts
function lifeTimesAt(points, level) {
	const first = points[0];
	if (first === void 0) return 1;
	if (level <= first.level) return first.times;
	for (let index = 1; index < points.length; index += 1) {
		const low = points[index - 1];
		const high = points[index];
		if (low === void 0 || high === void 0 || level > high.level) continue;
		return low.times + (high.times - low.times) * (level - low.level) / (high.level - low.level);
	}
	return points[points.length - 1]?.times ?? 1;
}
function monsterScale(scaling, level) {
	const scale = rampScale(scaling, level);
	return {
		life: scale.life * lifeTimesAt(scaling.lifeTimes, level),
		damage: scale.damage
	};
}
function rampScale(scaling, level) {
	const steps = level - 1;
	const gentle = {
		life: 1 + scaling.lifePerLevel * steps,
		damage: 1 + scaling.damagePerLevel * steps
	};
	const ramp = scaling.ramp;
	if (ramp === null || level <= ramp.from) return gentle;
	const steep = {
		life: 1 + ramp.lifePerLevel * steps,
		damage: 1 + ramp.damagePerLevel * steps
	};
	if (level >= ramp.to) return steep;
	const weight = (level - ramp.from) / (ramp.to - ramp.from);
	return {
		life: gentle.life + (steep.life - gentle.life) * weight,
		damage: gentle.damage + (steep.damage - gentle.damage) * weight
	};
}
// sim/world/spawn.ts
var SPAWN = {
	spawnTime: .9,
	spawnScatter: 2.6,
	spawnSnap: 6,
	firstSummon: .4,
	summonScatter: 1.8
};
function areaLevel(world) {
	const active = shapedHere(world);
	if (active !== null) return depthLevel(world.content.runTable.depths, active.depth);
	return Math.max(world.zone.level, Math.min(world.zone.levelUpTo, world.player.level));
}
function monsterLevel(world) {
	return areaLevel(world) + (world.zone.surge === null ? 0 : world.surge - 1);
}
function packLevel(world, pack) {
	const active = shapedHere(world);
	if (active !== null) return depthLevel(world.content.runTable.depths, active.depth);
	return pack.level ?? monsterLevel(world);
}
function levelSpan(world) {
	const levels = world.zone.packs.map((pack) => packLevel(world, pack));
	if (levels.length === 0) return {
		least: monsterLevel(world),
		most: monsterLevel(world)
	};
	return {
		least: Math.min(...levels),
		most: Math.max(...levels)
	};
}
function spawnMonster(world, def, packId, center, origin) {
	const level = origin.level;
	const scale = monsterScale(world.content.world.scaling, level);
	const angle = world.rng.range(0, Math.PI * 2);
	const reach = world.rng.range(0, origin.scatter);
	const wanted = {
		x: center.x + Math.cos(angle) * reach,
		z: center.z + Math.sin(angle) * reach
	};
	const pos = nearestWalkable(routedGrid(world.grid), wanted, SPAWN.spawnSnap) ?? {
		x: center.x,
		z: center.z
	};
	const alone = def.scalesLife ? Math.round(def.life * scale.life) : def.life;
	const together = partyLifeTimes(world);
	const life = together === 1 ? alone : Math.round(alone * together);
	const monster = {
		kind: "monster",
		unison: {
			seen: false,
			lookUntil: 0,
			flinchUntil: 0
		},
		recovery: {
			guard: 0,
			strain: 0,
			unbroken: 0,
			stunned: 0,
			buildup: 0,
			resistance: 0
		},
		leech: {
			at: 0,
			taken: 0
		},
		id: world.nextId,
		def,
		level,
		packId,
		damageMin: def.damageMin * scale.damage,
		damageMax: def.damageMax * scale.damage,
		home: {
			x: pos.x,
			z: pos.z
		},
		strafeSign: world.rng.chance(.5) ? 1 : -1,
		pos,
		facing: world.rng.range(0, Math.PI * 2),
		knock: {
			x: 0,
			z: 0
		},
		radius: def.radius * def.scale,
		life,
		maxLife: life,
		action: null,
		pivot: null,
		cooldowns: {},
		stagger: 0,
		interrupts: 0,
		combo: null,
		root: 0,
		rootGrace: 0,
		knockGrace: 0,
		brand: null,
		burn: null,
		tempo: 1,
		tempoTime: 0,
		alive: true,
		deadTime: 0,
		moving: false,
		motion: "still",
		gait: 0,
		aggro: false,
		path: [],
		repathTimer: 0,
		stranded: 0,
		stance: "approach",
		blindTime: 0,
		stuckTime: 0,
		restTime: 0,
		stalledFor: null,
		calm: 0,
		lastPos: {
			x: pos.x,
			z: pos.z
		},
		lastTravel: 0,
		spawnTime: SPAWN.spawnTime,
		phase: 0,
		nextSkill: null,
		measureStep: 0,
		beatAt: 0,
		sealed: def.behaviour.type === "fixed" && def.behaviour.sealed,
		openUntil: 0,
		strikeReady: 0,
		held: false,
		yielded: false,
		credited: [],
		summonerId: origin.summonerId,
		summonTimer: (def.summon?.cooldown ?? 0) * SPAWN.firstSummon,
		trailFrom: {
			x: pos.x,
			z: pos.z
		},
		foeId: null,
		revived: origin.revived,
		leashTime: 0,
		returning: false
	};
	world.nextId += 1;
	world.monsters.push(monster);
	world.events.push({
		type: "monster_spawn",
		monsterId: monster.id
	});
	return monster;
}
// sim/world/run-rise.ts
var RUN_RISE = { scatter: .6 };
function risesFrom(monster, rise) {
	return monster.def.boss === null && monster.def.behaviour.type !== "fixed" && !monster.revived && monster.summonerId === null && monster.def.id !== rise.monster;
}
function raise(world, shaping, rise, fallen) {
	const base = world.content.monsters.get(rise.monster);
	if (base === void 0) return;
	const risen = spawnMonster(world, shapeDefs(world.content, shaping, [base])[0] ?? base, fallen.packId, fallen.pos, {
		summonerId: null,
		scatter: RUN_RISE.scatter,
		revived: true,
		level: fallen.level
	});
	risen.facing = fallen.facing;
	risen.aggro = true;
	world.events.push({
		type: "aggro",
		monsterId: risen.id
	});
}
function riseFrom(world, fallen) {
	const shaping = runShaping(world);
	const rise = shaping?.rise ?? null;
	if (shaping === null || rise === null || !risesFrom(fallen, rise) || !world.rng.chance(rise.chance)) return;
	raise(world, shaping, rise, fallen);
}
// sim/world/run-save.ts
var MAX_CLEARS = 1e6;
var MAX_GOLD = 1e9;
var MAX_OWED_ITEMS = 1e4;
function readPin(content, value) {
	if (!isFields(value)) return null;
	const id = value["condition"];
	const pick = value["pick"];
	const known = content.runTable.conditions.find((entry) => entry.id === id);
	if (known === void 0) return null;
	let read = null;
	switch (known.pick) {
		case "none":
			read = {
				condition: known.id,
				pick: null
			};
			break;
		case "monster":
			read = typeof pick === "string" && content.monsters.has(pick) ? {
				condition: known.id,
				pick
			} : null;
			break;
		case "family": read = typeof pick === "string" && content.runTable.families.some((family) => family.id === pick) ? {
			condition: known.id,
			pick
		} : null;
	}
	return read;
}
function readSetup(content, value, maxDepth) {
	if (!isFields(value)) return null;
	const zone = value["zone"];
	const pins = value["pins"];
	if (typeof zone !== "string" || !content.runTable.levels.includes(zone) || !Array.isArray(pins)) return null;
	const rawDepth = value["depth"];
	const depth = typeof rawDepth === "number" ? Math.min(maxDepth, clampDepth(content.runTable.depths, rawDepth)) : 1;
	const list = pins;
	const read = [];
	for (const entry of list) {
		const pin = readPin(content, entry);
		if (pin !== null && read.length < content.runTable.pins && !read.some((held) => held.condition === pin.condition) && clashIn(content, read, pin.condition) === null) read.push(pin);
	}
	const route = value["route"];
	if (isFields(route) && read.length === 0) {
		const seed = route["seed"];
		const choices = route["choices"];
		if (typeof seed === "number" && Number.isInteger(seed) && seed > 0 && seed <= PATH$1.seedMax && Array.isArray(choices)) {
			const picked = [];
			for (const choice of choices) {
				if (typeof choice !== "boolean" || picked.length === forkCount(depth)) break;
				picked.push(choice);
			}
			return {
				zone,
				depth,
				pins: [],
				route: {
					layout: route["layout"] === 2 ? 2 : 1,
					seed,
					choices: picked
				}
			};
		}
	}
	return {
		zone,
		depth,
		pins: read
	};
}
function readWhole(value, least, most) {
	if (typeof value !== "number" || !Number.isFinite(value)) return least;
	return Math.max(least, Math.min(most, Math.floor(value)));
}
function readTemper(value) {
	const out = emptyTemper();
	if (!isFields(value)) return out;
	for (const pillar of TEMPER_PILLARS) {
		const raw = value[pillar];
		out[pillar] = typeof raw === "number" && Number.isFinite(raw) ? Math.max(0, Math.floor(raw)) : 0;
	}
	return out;
}
function readForge(content, raw, clears, best) {
	if (!Array.isArray(raw)) return [];
	const list = raw;
	const result = [];
	for (const entry of list.slice(-8)) {
		if (!isFields(entry)) continue;
		const { number, zone, depth, standing, total } = entry;
		if (typeof zone !== "string" || !content.runTable.levels.includes(zone)) continue;
		if (typeof number !== "number" || !Number.isSafeInteger(number) || number <= (result.at(-1)?.number ?? 0) || number > clears) continue;
		if (typeof depth !== "number" || !Number.isInteger(depth) || depth < 1 || depth > best) continue;
		if (typeof total !== "number" || !Number.isInteger(total) || total < 0 || total > content.runTable.forge.attacks.length) continue;
		if (typeof standing !== "number" || !Number.isInteger(standing) || standing < 0 || standing > total) continue;
		result.push({
			number,
			zone,
			depth,
			standing,
			total
		});
	}
	return result;
}
function readSpoils(content, value, most) {
	if (!isFields(value) || content.runTable.stair === void 0) return null;
	const { monster, rank, zone } = value;
	if (typeof monster !== "string" || !content.monsters.has(monster) || typeof zone !== "string" || !content.runTable.levels.includes(zone)) return null;
	if (typeof rank !== "string" || !content.packRanks.ranks.some((entry) => entry.id === rank && entry.leader !== null)) return null;
	return {
		gold: readWhole(value["gold"], 0, MAX_GOLD),
		items: readWhole(value["items"], 0, most),
		level: readWhole(value["level"], 1, content.player.xp.maxLevel),
		monster,
		rank,
		zone
	};
}
function readHoard(content, value, clears) {
	const spoils = readSpoils(content, value, content.runTable.stair?.mostItems ?? 0);
	if (spoils === null || !isFields(value) || clears === 0) return null;
	return {
		...spoils,
		row: readWhole(value["row"], 1, clears)
	};
}
function readOwed(content, value) {
	const spoils = readSpoils(content, value, MAX_OWED_ITEMS);
	return spoils === null || !hoardHolds(spoils) ? null : spoils;
}
function readLongest(content, value, clears, best) {
	if (!isFields(value) || content.runTable.stair === void 0 || clears === 0 || best === 0) return null;
	return {
		row: readWhole(value["row"], 1, clears),
		depth: readWhole(value["depth"], 1, best)
	};
}
function readRun(content, value) {
	if (!isFields(value)) return emptyRun();
	const bestDepth = readWhole(value["bestDepth"], 0, content.runTable.depths.max);
	const stored = value["unlocked"];
	const modern = typeof stored === "number" && Number.isInteger(stored);
	const unlockedDepth = Math.min(content.runTable.depths.max, modern ? readWhole(stored, Math.max(1, bestDepth), bestDepth + LADDER.maxSkip) : bestDepth + 1);
	const clears = Math.max(modern ? 0 : bestDepth, readWhole(value["clears"], 0, MAX_CLEARS));
	const active = readSetup(content, value["active"], unlockedDepth);
	const elapsed = value["elapsed"];
	const forge = readForge(content, value["forge"], clears, bestDepth);
	const vows = readVows(content, value["vows"], bestDepth);
	const hoard = active === null && value["active"] !== null && value["active"] !== void 0 ? null : readHoard(content, value["hoard"], clears);
	const owed = readOwed(content, value["owed"]);
	const longest = readLongest(content, value["longest"], clears, bestDepth);
	const budget = earnedMarks(content.runTable.temper, bestDepth, clears);
	const temper = clampTemper(content.runTable.temper, readTemper(value["temper"]), budget);
	return {
		active,
		...modern ? { unlocked: unlockedDepth } : {},
		...active === null ? {} : { elapsed: typeof elapsed === "number" && Number.isFinite(elapsed) ? Math.min(LADDER.limit, Math.max(0, elapsed)) : 0 },
		last: readSetup(content, value["last"], unlockedDepth),
		...forge.length === 0 ? {} : { forge },
		...vows.length === 0 ? {} : { vows },
		...active !== null && value["stood"] === true ? { stood: true } : {},
		...hoard === null ? {} : { hoard },
		...owed === null ? {} : { owed },
		...longest === null ? {} : { longest },
		bestDepth,
		clears,
		temper
	};
}
// sim/world/clockforge.ts
var LAYOUT = {
	turns: 24,
	rings: [
		6,
		4,
		8
	],
	snap: 1,
	apart: 3,
	first: 1,
	offset: .8,
	middle: 4,
	high: 7
};
function forgeOpen(world) {
	const forge = world.content.runTable.forge;
	return world.player.flags[forge.flag] === forge.value;
}
function forged(world, setup) {
	return forgeOpen(world) && setup.pins.some((pin) => pin.condition === world.content.runTable.forge.condition);
}
function nextForge(world) {
	return (world.run.forge?.at(-1)?.number ?? 0) + 1;
}
function forgeSeed(world, setup) {
	const table = world.content.runTable;
	return (nextForge(world) * (table.depths.max + 1) + setup.depth) * table.levels.length + table.levels.indexOf(setup.zone);
}
function forgeWarden(world, setup, def) {
	if (!forged(world, setup)) return def;
	const table = world.content.runTable;
	const final = setup.depth >= LADDER.initial;
	const name = final ? t("The Last Hour") : t("Keeper of the Forge");
	return {
		...def,
		name,
		life: def.life * (final ? table.forge.finalLife : table.forge.wardenLife)
	};
}
function clockSpots(world, origin, warden, seed, count) {
	const grid = routedGrid(world.grid);
	const spots = [];
	const start = createRng(seed).range(0, Math.PI * 2);
	for (const radius of LAYOUT.rings) for (let step = 0; step < LAYOUT.turns && spots.length < count; step += 1) {
		const angle = start + Math.PI * 2 * (step / LAYOUT.turns + spots.length / count);
		const at = nearestWalkable(grid, {
			x: origin.x + Math.cos(angle) * radius,
			z: origin.z + Math.sin(angle) * radius
		}, LAYOUT.snap);
		if (at === null || !lineWalkable(grid, origin, at) || !lineOfSight(world.grid, origin, at)) continue;
		if ([
			origin,
			warden,
			...spots
		].some((other) => distance(at, other) < LAYOUT.apart)) continue;
		if (world.heroes.some((hero) => distance(at, hero.pos) < LAYOUT.apart)) continue;
		spots.push(at);
	}
	return spots;
}
function lightClocks(world, setup, warden, near) {
	if (!forged(world, setup) || world.runTrial === null) return;
	const rules = world.content.runTable.forge;
	const base = world.content.monsters.get(rules.clock);
	if (base?.behaviour.type !== "fixed") return;
	const count = Math.min(rules.attacks.length, setup.depth >= LAYOUT.high ? 3 : setup.depth >= LAYOUT.middle ? 2 : 1);
	const seed = forgeSeed(world, setup);
	const spots = clockSpots(world, near, warden.pos, seed, count);
	world.runTrial.clocks = spots.map((at, index) => {
		const skill = rules.attacks[(seed + index) % rules.attacks.length] ?? base.skill;
		const clock = spawnMonster(world, {
			...base,
			name: t("Forge Clock"),
			skill,
			faction: warden.def.faction,
			life: Math.max(1, warden.def.life * rules.clockLife),
			scalesLife: warden.def.scalesLife,
			damageMin: warden.def.damageMin * rules.clockDamage,
			damageMax: warden.def.damageMax * rules.clockDamage
		}, warden.packId, at, {
			summonerId: warden.id,
			scatter: 0,
			revived: true,
			level: warden.level
		});
		clock.restTime = LAYOUT.first + LAYOUT.offset * index;
		clock.aggro = true;
		return clock.id;
	});
}
function livingClocks(world) {
	const ids = world.runTrial?.clocks ?? [];
	return world.monsters.filter((monster) => monster.alive && ids.includes(monster.id));
}
function bankForge(world, setup, at) {
	if (!forged(world, setup) || world.runTrial === null || world.runTrial.wardenId === null) return 1;
	const clocks = livingClocks(world);
	const record = {
		number: nextForge(world),
		zone: setup.zone,
		depth: setup.depth,
		standing: clocks.length,
		total: world.runTrial.clocks?.length ?? 0
	};
	for (const clock of clocks) {
		clock.alive = false;
		clock.life = 0;
		clock.action = null;
	}
	world.run.forge = [...world.run.forge ?? [], record].slice(-8);
	const item = makeItem(world, Math.min(world.content.player.xp.maxLevel, depthLevel(world.content.runTable.depths, setup.depth)), null, world.content.runTable.forge.rarity, {
		kind: "forge",
		number: record.number,
		zone: setup.zone
	});
	if (item !== null) dropOnGround(world, at, {
		kind: "item",
		item
	}, lootOwner(world, world.player));
	return 1 + clocks.length * world.content.runTable.forge.goldPerClock;
}
// sim/world/element.ts
function elementOf(actor) {
	return actor?.kind === "monster" ? actor.def.element : null;
}
function heroTaken(stats, type, element, rules, stormTier, level) {
	const own = damageTakenScale(stats, type, rules, stormTier, level);
	if (element === null) return own;
	return own * (1 - element.share) + damageTakenScale(stats, element.type, rules, stormTier, level) * element.share;
}
function monsterTaken(element, type) {
	return element !== null && element.type === type ? 1 - element.resist : 1;
}
function elementTaken(affinity, element) {
	if (element === affinity.resists) return 1 - affinity.resist;
	return element === affinity.weakTo ? 1 + affinity.weakness : 1;
}
function affinityTaken(boss, element) {
	return boss === null ? 1 : elementTaken(boss.affinity, element);
}
// sim/world/warden-kind.ts
function wardenKind(content, setup) {
	const kinds = content.runTable.wardens ?? [];
	const ground = content.runTable.levels.indexOf(setup.zone);
	if (ground < 0 || kinds.length === 0 || setup.pins.some((pin) => pin.condition === content.runTable.forge.condition)) return null;
	return kinds[(ground + setup.depth) % kinds.length] ?? null;
}
function wardenKindOf(world, monster) {
	if (world.runTrial === null || world.runTrial.wardenId !== monster.id) return null;
	const setup = shapedHere(world);
	return setup === null ? null : wardenKind(world.content, setup);
}
function wardenTaken(world, target, element) {
	const kind = wardenKindOf(world, target);
	return kind === null ? 1 : elementTaken(kind.affinity, element);
}
// sim/world/run-trial.ts
var TRIAL = {
	normalWeight: 1,
	magicWeight: 2,
	rareWeight: 4,
	leaderWeight: 6,
	wardenRing: 7,
	wardenSteps: 12,
	wardenSnap: 10,
	wardenPool: 3
};
function monsterProgressWeight(world, monster) {
	if (monster.revived || monster.summonerId !== null || monster.def.boss !== null) return 0;
	if (regardOf(world.content, "player", monster.def.faction) !== "hostile") return 0;
	const rank = monster.def.rank;
	if (rank === null) return TRIAL.normalWeight;
	if (rank.leader) return TRIAL.leaderWeight;
	if (rank.id === "rare") return TRIAL.rareWeight;
	if (rank.id === "magic") return TRIAL.magicWeight;
	return TRIAL.normalWeight;
}
function waitingWeight(world) {
	let total = 0;
	for (const pack of world.zone.packs) {
		if (world.spawnedPacks.includes(pack) || !allHold(world, pack.when)) continue;
		for (const member of pack.members) {
			const def = world.content.monsters.get(member.monster);
			if (def !== void 0 && def.boss === null && regardOf(world.content, "player", def.faction) === "hostile") total += member.count * TRIAL.normalWeight;
		}
	}
	return total;
}
function startRunTrial(world) {
	const active = shapedHere(world);
	if (active === null) {
		world.runTrial = null;
		return;
	}
	const total = world.monsters.reduce((sum, monster) => sum + (monster.alive ? monsterProgressWeight(world, monster) : 0), 0) + waitingWeight(world);
	const goal = Math.max(1, Math.round(total * (floorOf(world.zone) === void 0 ? world.content.runTable.depths.clearShare : PATH$1.clearShare)));
	world.runTrial = {
		zone: active.zone,
		depth: active.depth,
		progress: 0,
		goal,
		wardenId: null,
		wardenName: null,
		cleared: false
	};
}
function syncRunTrial(world) {
	const active = shapedHere(world);
	if (active === null) {
		if (world.run.active === null && world.runTrial !== null && !world.runTrial.cleared) world.runTrial = null;
		return;
	}
	if (world.runTrial !== null && world.runTrial.zone === active.zone && world.runTrial.depth === active.depth && !world.runTrial.cleared) {
		if (world.runTrial.wardenId !== null && !world.monsters.some((monster) => monster.id === world.runTrial?.wardenId && monster.alive)) startRunTrial(world);
		return;
	}
	startRunTrial(world);
}
function wardenRank(world) {
	const ranks = world.content.packRanks.ranks;
	return ranks.find((rank) => rank.id === "rare" && rank.leader !== null) ?? ranks.toReversed().find((rank) => rank.leader !== null) ?? null;
}
function pickWardenBase(world) {
	const candidates = levelMonsters(world.content, world.zone).filter((monster) => monster.behaviour.type !== "fixed" && regardOf(world.content, "player", monster.faction) === "hostile").toSorted((a, b) => b.life === a.life ? a.id.localeCompare(b.id) : b.life - a.life);
	if (candidates.length === 0) return null;
	const top = candidates.slice(0, Math.min(TRIAL.wardenPool, candidates.length));
	return top[world.rng.int(0, top.length - 1)] ?? top[0] ?? null;
}
function wardenSpot(world, near) {
	const grid = routedGrid(world.grid);
	let fallback = null;
	for (let step = 0; step < TRIAL.wardenSteps; step += 1) {
		const angle = step / TRIAL.wardenSteps * Math.PI * 2;
		const candidate = nearestWalkable(grid, {
			x: near.x + Math.cos(angle) * TRIAL.wardenRing,
			z: near.z + Math.sin(angle) * TRIAL.wardenRing
		}, 2);
		if (candidate === null) continue;
		if (lineOfSight(world.grid, near, candidate)) return candidate;
		fallback ??= candidate;
	}
	return fallback ?? nearestWalkable(grid, near, TRIAL.wardenSnap) ?? {
		x: near.x,
		z: near.z
	};
}
function spawnDepthWarden(world, active, near) {
	const base = pickWardenBase(world);
	if (base === null) return null;
	const depths = world.content.runTable.depths;
	const level = depthLevel(depths, active.depth);
	const shaping = shapingOf(world.content, active);
	const floor = floorOf(world.zone);
	const without = wardenKind(world.content, active)?.without ?? [];
	const given = /* @__PURE__ */ new Set([...shaping.mods, ...pathPowers(world.zone, active)]);
	const absent = without.filter((id) => !given.has(id));
	const excludedFromRandomRolls = modsNamed(world.content.monsterMods, [
		...shaping.mods,
		...without,
		...floor?.forks.map((fork) => fork.power) ?? []
	]);
	const empowered = withMods(rankPack(rankContent(world.content, shaping, absent), world.rng, wardenRank(world), [base], level, excludedFromRandomRolls)[0] ?? base, modsNamed(world.content.monsterMods, pathPowers(world.zone, active)));
	const shaped = shapeDefs(world.content, shaping, [empowered])[0] ?? empowered;
	const wardenDef = forgeWarden(world, active, {
		...shaped,
		scale: shaped.scale * depths.wardenSize,
		life: shaped.life * depths.wardenLife / shieldOf(shaped.guard)
	});
	const packId = world.nextPackId;
	world.nextPackId += 1;
	const warden = spawnMonster(world, wardenDef, packId, wardenSpot(world, near), {
		summonerId: null,
		scatter: 0,
		revived: false,
		level
	});
	warden.aggro = true;
	lightClocks(world, active, warden, near);
	world.events.push({
		type: "aggro",
		monsterId: warden.id
	});
	world.events.push({
		type: "descent_warden",
		zone: active.zone,
		depth: active.depth,
		monsterId: warden.id,
		name: warden.def.name
	});
	return warden;
}
function clearGoldOf(world, active, killer) {
	const depths = world.content.runTable.depths;
	const base = depths.clearGoldBase + depths.clearGoldPerDepth * active.depth;
	const reward = setupReward(world.content, active);
	return Math.max(0, Math.round(base * (1 + killer.stats.goldFind) * (1 + reward.gold)));
}
function completeDescent(world, active, at, killer) {
	const temper = world.content.runTable.temper;
	const beforeMarks = earnedMarks(temper, world.run.bestDepth, world.run.clears);
	const previous = maxUnlockedDepth(world.content, world.run);
	const reached = paceTarget(world.content.runTable.depths, active.depth, runElapsed(world.run));
	const unlockedDepth = reached > previous ? reached : null;
	world.run.unlocked = unlockedDepth ?? previous;
	const vowOpened = openedBy(world.content, world.run.bestDepth, active.depth) !== null;
	if (active.depth > world.run.bestDepth) world.run.bestDepth = active.depth;
	world.run.clears += 1;
	const marksGained = Math.max(0, earnedMarks(temper, world.run.bestDepth, world.run.clears) - beforeMarks);
	const gold = Math.round(clearGoldOf(world, active, killer) * bankForge(world, active, at) * (1 + pathPowers(world.zone, active).length * PATH$1.gold));
	if (gold > 0) dropOnGround(world, at, {
		kind: "gold",
		amount: gold
	}, lootOwner(world, killer));
	if (world.runTrial !== null) world.runTrial.cleared = true;
	endRun(world, "cleared", unlockedDepth, marksGained, vowOpened, gold);
}
function zoneExhausted(world) {
	if (world.monsters.some((monster) => monster.alive && monster.def.boss === null && regardOf(world.content, "player", monster.def.faction) === "hostile")) return false;
	return !world.zone.packs.some((pack) => !world.spawnedPacks.includes(pack) && allHold(world, pack.when));
}
function advanceRunTrial(world, victim, killer) {
	const active = shapedHere(world);
	if (active === null) return;
	if (world.runTrial === null || world.runTrial.zone !== active.zone) startRunTrial(world);
	const trial = world.runTrial;
	if (trial === null || trial.cleared) return;
	if (trial.wardenId !== null) {
		if (victim.id === trial.wardenId) completeDescent(world, active, victim.pos, killer);
		return;
	}
	trial.progress = Math.min(trial.goal, trial.progress + monsterProgressWeight(world, victim));
	if (trial.progress < trial.goal && !zoneExhausted(world)) return;
	trial.progress = trial.goal;
	if (floorOf(world.zone) === void 0) summonWarden(world, active, trial, killer);
}
function stepDescent(world) {
	const floor = floorOf(world.zone);
	if (floor === void 0) return;
	const active = shapedHere(world);
	const trial = world.runTrial;
	const hero = world.player;
	if (!hero.alive || active?.route === void 0 || trial === null || trial.wardenId !== null || trial.cleared) return;
	const choices = active.route.choices;
	const fork = floor.forks[choices.length];
	if (fork !== void 0) {
		if (hero.pos.z <= fork.cut) choices.push(hero.pos.x < (fork.split ?? floor.middle) === fork.redLeft);
		return;
	}
	if (trial.progress >= trial.goal && hero.pos.z <= floor.arena && Math.abs(hero.pos.x - floor.middle) <= PATH$1.cell * 7) summonWarden(world, active, trial, hero);
}
function summonWarden(world, active, trial, killer) {
	const warden = spawnDepthWarden(world, active, killer.pos);
	if (warden === null) {
		completeDescent(world, active, killer.pos, killer);
		return;
	}
	trial.wardenId = warden.id;
	trial.wardenName = warden.def.name;
}
// sim/world/unison.ts
function unisonOf(world, monster) {
	return world.content.factions.get(monster.def.faction)?.unison ?? null;
}
function faceHero$1(world, monster) {
	const toward = {
		x: world.player.pos.x - monster.pos.x,
		z: world.player.pos.z - monster.pos.z
	};
	if (Math.hypot(toward.x, toward.z) > 0) monster.facing = facingOf(toward);
}
function kin(monster, other) {
	return other.alive && other.spawnTime <= 0 && other.def.faction === monster.def.faction;
}
function lookTogether(world, seer) {
	const unison = unisonOf(world, seer);
	if (unison === null || unison.look <= 0 || seer.unison.seen || seer.def.dormant !== null) return;
	const hero = world.player.pos;
	if (distance(seer.pos, hero) > unison.sight) return;
	const group = world.monsters.filter((other) => kin(seer, other) && !other.aggro && !other.unison.seen && other.def.dormant === null && distance(other.pos, hero) <= unison.sight && lineOfSight(world.grid, other.pos, hero));
	if (!group.includes(seer) || group.length < unison.gather) return;
	for (const member of group) {
		member.unison.seen = true;
		member.unison.lookUntil = world.time + unison.look;
		faceHero$1(world, member);
	}
	world.events.push({
		type: "unison_look",
		monsterIds: group.map((member) => member.id),
		turn: unison.turn
	});
}
function flinchTogether(world, fallen) {
	const unison = unisonOf(world, fallen);
	if (unison === null || unison.flinch <= 0) return;
	const group = world.monsters.filter((other) => other !== fallen && kin(fallen, other) && distance(other.pos, fallen.pos) <= unison.flinchRange);
	if (group.length === 0) return;
	for (const member of group) member.unison.flinchUntil = Math.max(member.unison.flinchUntil, world.time + unison.flinch);
	world.events.push({
		type: "unison_flinch",
		monsterIds: group.map((member) => member.id),
		time: unison.flinch
	});
}
function heldInUnison(world, monster) {
	if (world.time < monster.unison.flinchUntil) return true;
	if (world.time >= monster.unison.lookUntil) return false;
	faceHero$1(world, monster);
	return true;
}
// sim/world/weaken.ts
function dealtScale(world, actor) {
	let scale = 1;
	for (const area of world.areas) {
		const delivery = area.skill.delivery;
		if (delivery.type !== "area" || delivery.weaken <= 0 || sameSide(world, area.offence, actor)) continue;
		if (Math.hypot(actor.pos.x - area.pos.x, actor.pos.z - area.pos.z) > delivery.radius + actor.radius) continue;
		scale = Math.min(scale, 1 - delivery.weaken);
	}
	return scale;
}
// sim/content/aura-rules.ts
function auraTargets(aura) {
	return [...aura.skillMods.map((mod) => mod.target), ...aura.exposes.map((exposure) => exposure.target)];
}
function auraWeapons(aura) {
	return [aura.wielded?.weapon, ...aura.exposes.map((exposure) => exposure.weapon)].filter((weapon) => weapon !== void 0);
}
function auraProblems(content) {
	const problems = [];
	const weapons = new Set(content.chart.weaponGroups.map((group) => group.id));
	for (const skill of content.skills.values()) {
		const aura = auraOf(skill);
		if (aura === null) continue;
		for (const target of auraTargets(aura)) {
			const problem = targetProblem(content, `skill ${skill.id}'s aura`, target);
			if (problem !== null) problems.push(problem);
		}
		for (const weapon of auraWeapons(aura)) if (!weapons.has(weapon)) problems.push(`skill ${skill.id}'s aura names unknown weapon group ${weapon}`);
	}
	return problems;
}
function auraOf(skill) {
	return skill.delivery.type === "area" ? skill.delivery.aura : null;
}
// sim/world/aura.ts
var AURA = {
	keyPrefix: "aura:",
	outlast: 1
};
function auraKey(area) {
	return `${AURA.keyPrefix}${area.id}`;
}
function ownKey(area) {
	const key = auraKey(area);
	return (held) => held === key || held.startsWith(`${key}:`);
}
function auraDuration(area) {
	return area.skill.delivery.type === "area" ? area.skill.delivery.duration : 0;
}
function raiseAura(world, area) {
	const aura = auraOf(area.skill);
	const hero = findHero(world, area.ownerId);
	if (aura === null || hero === null) return;
	const timeLeft = auraDuration(area) + AURA.outlast;
	const key = auraKey(area);
	aura.statMods.forEach((mod, index) => {
		hero.powers.buffs.push({
			key: `${key}:${index}`,
			mod,
			stacks: 1,
			timeLeft
		});
	});
	const { wielded } = aura;
	wielded?.statMods.forEach((mod, index) => {
		hero.powers.buffs.push({
			key: `${key}:${wielded.weapon}:${index}`,
			mod,
			weapon: wielded.weapon,
			stacks: 1,
			timeLeft
		});
	});
	if (aura.skillMods.length > 0) hero.powers.empowers.push({
		key,
		skillMods: aura.skillMods,
		look: null,
		timeLeft
	});
	refreshPowers(world, hero);
}
function dropAura(world, area) {
	if (auraOf(area.skill) === null) return;
	const hero = findHero(world, area.ownerId);
	if (hero === null) return;
	const owned = ownKey(area);
	const buffs = hero.powers.buffs.filter((held) => !owned(held.key));
	const empowers = hero.powers.empowers.filter((held) => !owned(held.key));
	if (buffs.length === hero.powers.buffs.length && empowers.length === hero.powers.empowers.length) return;
	hero.powers.buffs = buffs;
	hero.powers.empowers = empowers;
	refreshPowers(world, hero);
}
function changesHolder(aura) {
	return aura !== null && (aura.statMods.length + aura.skillMods.length > 0 || aura.wielded !== void 0);
}
function replacedAuras(world, ownerId, skill) {
	if (!changesHolder(auraOf(skill))) return [];
	return world.areas.filter((area) => area.ownerId === ownerId && changesHolder(auraOf(area.skill)) && area.skill.form === skill.form);
}
function surrounds(world, area, actor) {
	const delivery = area.skill.delivery;
	if (delivery.type !== "area") return false;
	return Math.hypot(actor.pos.x - area.pos.x, actor.pos.z - area.pos.z) <= delivery.radius + actor.radius && sameFloor(world, area.pos, actor.pos);
}
function holds(striker, weapon) {
	return weapon === void 0 || striker.kind === "player" && striker.wielding === weapon;
}
function exposedScale(world, striker, target, skill) {
	if (striker === null) return 1;
	let bonus = 0;
	for (const area of world.areas) {
		const aura = auraOf(area.skill);
		if (aura === null || aura.exposes.length === 0) continue;
		if (!sameSide(world, area.offence, striker) || sameSide(world, area.offence, target) || !surrounds(world, area, target)) continue;
		for (const exposure of aura.exposes.filter((entry) => holds(striker, entry.weapon) && skillMatches(world.content, entry.target, skill))) bonus = Math.max(bonus, exposure.value);
	}
	return 1 + bonus;
}
function heroAuras(world, hero) {
	return world.areas.filter((area) => area.ownerId === hero.id && auraOf(area.skill) !== null).map((area) => ({
		skill: area.skill,
		timeLeft: Math.max(0, area.timeLeft),
		duration: auraDuration(area)
	}));
}
// sim/world/stoke.ts
function stokeHeat(delivery, pulses) {
	if (delivery.stoke === null) return 0;
	return Math.min(delivery.stoke.max, delivery.stoke.perPulse * pulses);
}
// sim/world/kindled-burn.ts
function kindledBurn(world, striker, target, struck) {
	if (striker?.kind !== "player") return null;
	let hottest = null;
	let most = 0;
	for (const area of world.areas) {
		const { delivery, burn } = area.skill;
		if (delivery.type !== "area" || burn === null || delivery.ignites === void 0 || area.ownerId !== striker.id) continue;
		const lit = delivery.ignites.find((entry) => entry.weapon === striker.wielding && skillMatches(world.content, entry.target, struck));
		if (lit === void 0 || !surrounds(world, area, target)) continue;
		const share = lit.share * (1 + stokeHeat(delivery, area.pulses));
		if (share <= most) continue;
		most = share;
		hottest = {
			...area.skill,
			burn: {
				...burn,
				share
			}
		};
	}
	return hottest;
}
// sim/world/stun.ts
function elite(monster) {
	return monster.def.rank !== null || monster.def.mods.length > 0;
}
function stunScale(recovery, monster) {
	if (monster.def.boss !== null) return recovery.stunBoss;
	return elite(monster) ? recovery.stunElite : 1;
}
function leechScale(recovery, monster, wardenId) {
	if (monster.def.boss !== null || monster.id === wardenId) return recovery.leechBoss;
	return elite(monster) ? recovery.leechElite : 1;
}
function stunned(monster) {
	return monster.alive && monster.tempo <= 0 && monster.tempoTime > 0;
}
function hasStaggerBar(world, monster) {
	return monster.def.boss !== null || world.runTrial?.wardenId === monster.id;
}
function stunMonster(world, target, seconds, light = 0) {
	if (!target.alive || target.life <= 0 || target.recovery.stunned > 0 || stunned(target)) return 0;
	const recovery = world.content.world.recovery;
	const state = target.recovery;
	const boss = hasStaggerBar(world, target);
	let time;
	if (boss) {
		const gain = Math.min(recovery.maxGain, light * recovery.lightGain + seconds * recovery.stunBoss);
		if (gain <= 0 || target.stagger > 0) return 0;
		state.buildup += gain * (state.resistance > 0 ? recovery.resistantGain : 1);
		if (state.buildup < 1) return 0;
		state.buildup = 0;
		time = recovery.breakDuration;
		state.resistance = time + recovery.breakRest;
	} else {
		const rank = controlRank(target);
		const cap = rank === "rare" ? recovery.rareCap : rank === "magic" ? recovery.magicCap : recovery.stunCap;
		time = Math.min(cap, seconds * stunScale(recovery, target));
		if (time <= 0) return 0;
	}
	target.tempo = 0;
	target.tempoTime = time;
	if (target.action !== null && (target.action.phase === "windup" || boss)) {
		target.interrupts += 1;
		settleTurn(target, target.action);
		afterInterrupt(recovery, target);
		target.action = null;
		world.events.push({
			type: "skill_interrupt",
			actorId: target.id
		});
	}
	state.stunned = time + recovery.stunRest;
	if (!boss) {
		afterHold(recovery, target, time);
		state.guard = Math.max(state.guard, state.stunned);
	}
	world.events.push({
		type: "stun",
		monsterId: target.id,
		pos: {
			x: target.pos.x,
			z: target.pos.z
		},
		duration: time
	});
	return time;
}
// sim/world/count.ts
var COUNT = { lastLine: 1 };
function phaseOf(monster) {
	return monster.def.boss?.phases[monster.phase] ?? null;
}
function lineOf(boss, phase) {
	return boss.phases[phase + 1]?.below ?? 0;
}
function holdersOf(world, monster) {
	const holds = phaseOf(monster)?.holds ?? [];
	if (holds.length === 0 || !monster.alive) return [];
	return world.monsters.filter((other) => other.alive && other !== monster && holds.includes(other.def.id));
}
function keepsPiece(boss, pieceId) {
	return boss.phases.some((phase) => phase.holds.includes(pieceId) || phase.unseal.includes(pieceId) || phase.anchor?.monster === pieceId);
}
function rouseKeepers(world, piece, sourceId, faction) {
	if (faction !== null || !hasBoss(world)) return;
	for (const boss of world.monsters) {
		const def = boss.def.boss;
		if (def === null || !boss.alive || !keepsPiece(def, piece.def.id)) continue;
		provoke(world, boss, sourceId, PLAYER_SIDE);
		if (boss.aggro) continue;
		boss.aggro = true;
		boss.returning = false;
		world.events.push({
			type: "aggro",
			monsterId: boss.id
		});
	}
}
function piecesHolding(world, monster) {
	const holds = phaseOf(monster)?.holds ?? [];
	if (holds.length === 0) return [];
	return world.monsters.filter((other) => other !== monster && holds.includes(other.def.id));
}
function lifeFloor(world, monster) {
	const boss = monster.def.boss;
	if (boss === null || holdersOf(world, monster).length === 0) return -Infinity;
	const line = lineOf(boss, monster.phase);
	return line <= 0 ? COUNT.lastLine : Math.floor(line * monster.maxLife) + 1;
}
function heldAtLine(world, monster) {
	return monster.alive && monster.life <= lifeFloor(world, monster);
}
function openScale(world, monster) {
	const broken = monster.def.boss?.countBreak ?? null;
	return broken !== null && world.time < monster.openUntil ? broken.damageTaken : 1;
}
function strikesOf(monster) {
	return monster.def.behaviour.type === "fixed" ? monster.def.behaviour.strikes : null;
}
function strike$2(world, monster, amount) {
	const strikes = strikesOf(monster);
	if (strikes === null) return amount;
	if (amount <= 0 || world.time < monster.strikeReady) return 0;
	monster.strikeReady = world.time + strikes.gap;
	return Math.min(monster.life, Math.ceil(monster.maxLife / strikes.count));
}
function holdLine(world, monster, amount) {
	const floor = lifeFloor(world, monster);
	const room = Math.max(0, monster.life - floor);
	if (amount <= room) return amount;
	if (!monster.held) {
		monster.held = true;
		world.events.push({
			type: "boss_held",
			monsterId: monster.id,
			holders: holdersOf(world, monster).map((holder) => holder.id)
		});
	}
	return room;
}
function breakCount(world, fallen) {
	if (!hasBoss(world)) return;
	for (const boss of world.monsters) {
		const def = boss.def.boss;
		if (def === null || !boss.alive || !(phaseOf(boss)?.holds ?? []).includes(fallen.def.id) || holdersOf(world, boss).length > 0) continue;
		boss.held = false;
		const broken = def.countBreak;
		if (broken !== null) {
			boss.stagger = Math.max(boss.stagger, broken.stagger);
			boss.action = null;
			boss.openUntil = world.time + broken.open;
		}
		world.events.push({
			type: "count_broken",
			monsterId: boss.id,
			piece: fallen.id,
			pos: {
				x: fallen.pos.x,
				z: fallen.pos.z
			}
		});
	}
}
function unseal(world, boss, phase) {
	const opened = boss.phases[phase]?.unseal ?? [];
	for (const monster of world.monsters) {
		if (!monster.sealed || !opened.includes(monster.def.id)) continue;
		monster.sealed = false;
		world.events.push({
			type: "piece_unsealed",
			monsterId: monster.id
		});
	}
}
function measureSkill(world, monster, phase) {
	const id = phase.measure[monster.measureStep % Math.max(1, phase.measure.length)];
	return id === void 0 ? null : world.content.skills.get(id) ?? null;
}
function onBeat(world, monster) {
	return world.time >= monster.beatAt;
}
function stepMeasure(world, monster) {
	const phase = phaseOf(monster);
	if (phase === null || phase.measure.length === 0) return;
	monster.measureStep = (monster.measureStep + 1) % phase.measure.length;
	monster.beatAt = world.time + phase.beat;
}
function opening(monster, phase) {
	return phase.opener !== null && monster.nextSkill?.id === phase.opener;
}
function stepMeasureAfter(world, monster, cast) {
	const phase = phaseOf(monster);
	if (phase !== null && cast.id === phase.opener) return;
	stepMeasure(world, monster);
}
function passOver(world, monster) {
	const phase = phaseOf(monster);
	if (phase === null || phase.measure.length === 0 || opening(monster, phase) || world.time < monster.beatAt + phase.beat) return false;
	stepMeasure(world, monster);
	monster.nextSkill = null;
	return true;
}
function anchorOf$1(world, monster) {
	const anchor = phaseOf(monster)?.anchor ?? null;
	if (anchor === null) return null;
	const piece = world.monsters.find((other) => other.def.id === anchor.monster);
	return piece === void 0 ? null : {
		pos: piece.pos,
		radius: anchor.radius
	};
}
function anchoredGoal(world, monster, goal) {
	const anchor = anchorOf$1(world, monster);
	if (anchor === null) return {
		x: goal.x,
		z: goal.z
	};
	const gap = distance(anchor.pos, goal);
	if (gap <= anchor.radius) return {
		x: goal.x,
		z: goal.z
	};
	const share = anchor.radius / gap;
	return {
		x: anchor.pos.x + (goal.x - anchor.pos.x) * share,
		z: anchor.pos.z + (goal.z - anchor.pos.z) * share
	};
}
// sim/world/combat.ts
var COMBAT = {
	guardedKnockback: .2,
	flingBase: 2.5,
	flingPerOverkill: 6,
	flingMost: 11
};
function corpseFling(overkill, maxLife) {
	const share = maxLife > 0 ? Math.max(0, overkill) / maxLife : 0;
	return Math.min(COMBAT.flingMost, COMBAT.flingBase + COMBAT.flingPerOverkill * share);
}
function flingCorpse(target, direction, overkill) {
	const speed = corpseFling(overkill, target.maxLife) * steadiness(target);
	target.knock.x += direction.x * speed;
	target.knock.z += direction.z * speed;
}
function teamOf(actor) {
	return actor.kind;
}
function offenceOf$1(actor) {
	if (actor.kind === "player") return {
		sourceId: actor.id,
		team: "player",
		faction: null,
		damageMin: actor.stats.damageMin,
		damageMax: actor.stats.damageMax,
		damagePercent: actor.stats.damagePercent,
		critChance: actor.stats.critChance,
		critMultiplier: actor.stats.critMultiplier
	};
	return {
		sourceId: actor.id,
		team: "monster",
		faction: actor.def.faction,
		damageMin: actor.damageMin,
		damageMax: actor.damageMax,
		damagePercent: 0,
		critChance: 0,
		critMultiplier: 1
	};
}
function collateralScale(offence, target) {
	const behaviour = target.def.behaviour;
	return behaviour.type === "fixed" && offence.faction !== null ? behaviour.collateral : 1;
}
function struckBeside(offence, actor) {
	return actor.kind === "monster" && actor.alive && !actor.sealed && actor.id !== offence.sourceId && offence.faction !== null && collateralScale(offence, actor) > 0 && actor.def.behaviour.type === "fixed";
}
function strikable(world, offence, actor) {
	return !isInvulnerable(actor) && (mayStrike(world, offence, actor) || struckBeside(offence, actor));
}
function targetsWhere(world, offence, near) {
	const found = [];
	for (const hero of world.heroes) if (hero.alive && near(hero) && strikable(world, offence, hero)) found.push(hero);
	const frame = monsterFrameOf(world);
	if (frame !== null && offence.faction !== null && !canFactionHitLivingMonster(frame, offence.faction)) return found;
	const list = frame === null ? world.monsters : frame.living;
	for (const monster of list) if (monster.alive && near(monster) && strikable(world, offence, monster)) found.push(monster);
	return found;
}
function anyone() {
	return true;
}
function targetsOf(world, offence) {
	return targetsWhere(world, offence, anyone);
}
function setTempo(actor, scale, time) {
	if (scale < actor.tempo || actor.tempoTime <= 0) {
		actor.tempo = scale;
		actor.tempoTime = time;
		return;
	}
	if (scale === actor.tempo) actor.tempoTime = Math.max(actor.tempoTime, time);
}
function findActor(world, id) {
	const hero = findHero(world, id);
	if (hero !== null) return hero;
	return monsterById(world, id) ?? null;
}
function aggroPack(world, monster) {
	for (const other of world.monsters) {
		if (other.packId !== monster.packId || other.aggro || !other.alive) continue;
		other.aggro = true;
		world.events.push({
			type: "aggro",
			monsterId: other.id
		});
	}
}
function liftedFloor(world, reward) {
	if (reward.rarity <= 0 || !liftsNext(world, reward.rarity)) return null;
	return world.content.rarities[1]?.id ?? null;
}
function rollLoot(world, monster, reward, loot, hero) {
	if (monster.revived) return 0;
	const drops = monster.def.loot;
	const owner = lootOwner(world, hero);
	let gold = 0;
	if (world.rng.chance(drops.goldChance)) {
		const scale = (1 + world.content.world.scaling.xpPerLevel * (monster.level - 1)) * (1 + hero.stats.goldFind) * (1 + reward.gold) * (1 + loot);
		gold = Math.max(1, Math.round(world.rng.int(drops.goldMin, drops.goldMax) * scale));
		dropOnGround(world, monster.pos, {
			kind: "gold",
			amount: gold
		}, owner);
	}
	const level = Math.min(world.content.player.xp.maxLevel, Math.max(monster.level, hero.level));
	if (world.rng.chance(Math.min(1, drops.itemChance * (1 + reward.items) * (1 + loot)))) {
		const floor = liftedFloor(world, reward);
		const item = rollDrop(world, level, null, floor === null ? {
			kind: "monster",
			monster: monster.def.id,
			zone: world.zone.id
		} : {
			kind: "lifted",
			monster: monster.def.id,
			zone: world.zone.id,
			floor
		}, floor, hero);
		if (item !== null) dropOnGround(world, monster.pos, {
			kind: "item",
			item
		}, owner);
	}
	const rank = monster.def.rank;
	if (rank === null || rank.items === 0) return gold;
	const source = rank.floor === null ? {
		kind: "monster",
		monster: monster.def.id,
		zone: world.zone.id
	} : {
		kind: "leader",
		monster: monster.def.id,
		zone: world.zone.id,
		rank: rank.id
	};
	const items = rank.items + (rank.leader ? bannersPaid(world.content, world.zone, shapedHere(world)).leaderItems : 0);
	for (let dropped = 0; dropped < items; dropped += 1) {
		const item = makeItem(world, level, null, null, source, world.rng, rank.floor, hero);
		if (item !== null) dropOnGround(world, monster.pos, {
			kind: "item",
			item
		}, owner);
	}
	return gold;
}
function kill(world, target, direction, sourceId = null) {
	if (target === world.player && target.alive) tickDescent(world.run, LADDER.death);
	target.alive = false;
	target.life = 0;
	if (target.kind === "monster" && target.def.boss?.yields === true) target.yielded = true;
	if (target.action !== null) settleTurn(target, target.action);
	target.action = null;
	target.moving = false;
	target.deadTime = 0;
	world.events.push({
		type: "death",
		actorId: target.id,
		team: teamOf(target),
		pos: {
			x: target.pos.x,
			z: target.pos.z
		},
		direction: {
			x: direction.x,
			z: direction.z
		}
	});
	if (target.kind === "player") {
		defeatLesson(world, target, sourceId);
		if (carrierOf(world, target) === world.player) closeDialogue(world, false);
		target.momentum = {
			skill: null,
			value: 0,
			quiet: 0
		};
		endTailwind(world, "fell", carrierOf(world, target));
		target.intent = { type: "idle" };
		target.path = [];
		target.buffered = EMPTY_BUFFER;
		return;
	}
	const sharing = rewardedHeroes(world, target.pos);
	target.credited = sharing.map((hero) => hero.id);
	flinchTogether(world, target);
	if (regardOf(world.content, "player", target.def.faction) !== "hostile") return;
	const killer = (sourceId === null ? null : findHero(world, sourceId)) ?? world.player;
	killer.kills += 1;
	gainFlaskCharges(killer);
	const reward = runReward(world);
	const shares = sharing.map((hero) => tailwindShares(world, hero));
	const golds = sharing.map((hero, index) => rollLoot(world, target, reward, shares[index]?.loot ?? 0, hero));
	const together = partyXpTimes(world.content.world.party, sharing.length);
	const gained = sharing.map((hero, index) => Math.round(killXp(world, target.def.xp, target.level, gapScale(world.content.player.xp.gap, hero.level, target.level), hero.level) * ((1 + reward.xp) * (1 + (shares[index]?.xp ?? 0)) * together)));
	sharing.forEach((hero, index) => rewardCompany(target, hero, gained[index] ?? 0));
	sharing.forEach((hero, index) => feedTailwind(world, target, gained[index] ?? 0, golds[index] ?? 0, hero));
	sharing.forEach((hero, index) => grantXp(world, gained[index] ?? 0, killReduction(world, target.level, hero), hero));
	riseFrom(world, target);
	advanceRunTrial(world, target, killer);
}
function guardRaised(target) {
	return target.def.guard !== null && target.stagger <= 0 && (target.recovery.guardOpen ?? 0) <= 0 && !stunned(target) && target.action?.phase !== "recovery";
}
function guardOutcome(target, skill, direction) {
	if (target.kind !== "monster" || target.def.guard === null || !guardRaised(target)) return "open";
	if (dot(directionOf$1(target.facing), {
		x: -direction.x,
		z: -direction.z
	}) < Math.cos(target.def.guard.arcDegrees / 2 * DEGREES_TO_RADIANS)) return "open";
	return skill.stagger >= target.def.guard.breakStagger ? "broken" : "blocked";
}
function staggerOf(target, skill, guard) {
	if (target.def.boss !== null) return 0;
	switch (guard) {
		case "open": return skill.stagger * target.def.poise.stagger;
		case "blocked": return 0;
		case "broken": return Math.max(skill.stagger, target.def.guard?.breakTime ?? 0);
	}
	return 0;
}
function holdsFirm(target, skill, guard) {
	const action = target.action;
	if (guard === "broken" || action === null || action.phase !== "windup" || action.skill.commit === null) return false;
	if (skill.stagger >= action.skill.commit.breakStagger) return false;
	return target.def.poise.resolve > 0 && target.interrupts >= target.def.poise.resolve || action.elapsed >= action.windup * action.skill.commit.at;
}
function pullOn(world, striker, target, direction, strength) {
	const full = {
		x: direction.x * strength,
		z: direction.z * strength
	};
	if (target.kind === "monster" && hasStaggerBar(world, target) || sparedPull(world.content.world.recovery, target)) return {
		x: 0,
		z: 0
	};
	if (striker === null || target.kind !== "monster") return full;
	const room = Math.max(0, Math.hypot(target.pos.x - striker.pos.x, target.pos.z - striker.pos.z) - striker.radius - target.radius);
	const inward = Math.max(0, -(target.knock.x * direction.x + target.knock.z * direction.z));
	const speed = Math.max(0, Math.min(-strength, room * MOVEMENT.knockFriction - inward));
	return {
		x: -direction.x * speed,
		z: -direction.z * speed
	};
}
function knockBack(target, push) {
	if (target.action !== null && !isDashing(target)) return false;
	const knock = {
		x: target.knock.x + push.x,
		z: target.knock.z + push.z
	};
	if (!readablePush(knock) && knockTime(target) <= 0) return false;
	target.knock.x = knock.x;
	target.knock.z = knock.z;
	return true;
}
function holdMonster(world, target, skill, guard, push, steady, hard) {
	const protectedNow = recovering(target) || unbroken(target);
	const firm = holdsFirm(target, skill, guard);
	const duration = hard > 0 ? stunMonster(world, target, hard) : 0;
	if (protectedNow) return duration > 0;
	const recovery = world.content.world.recovery;
	const scale = holdScale(recovery, target);
	const light = staggerOf(target, skill, guard) * scale;
	const stagger = duration > 0 ? Math.min(light, duration) : light;
	const staggered = stagger > 0 && !firm;
	if (staggered) {
		target.stagger = Math.max(target.stagger, stagger);
		if (target.action?.phase === "windup") {
			target.interrupts += 1;
			settleTurn(target, target.action);
			afterInterrupt(recovery, target);
			target.action = null;
			world.events.push({
				type: "skill_interrupt",
				actorId: target.id
			});
		}
	}
	const pushed = !steady && knockBack(target, {
		x: push.x * scale,
		z: push.z * scale
	});
	if (duration === 0) afterHold(recovery, target, Math.max(staggered ? target.stagger : 0, pushed ? knockTime(target) : 0));
	return staggered || duration > 0;
}
function mendSource(world, offence, target, skill, dealt) {
	if (skill.lifeOnHit <= 0 && skill.leech <= 0) return;
	const source = findActor(world, offence.sourceId);
	if (source === null || source === target || !source.alive) return;
	const leech = target.kind === "monster" ? leechScale(world.content.world.recovery, target, world.runTrial?.wardenId) : 1;
	leechActor(world, source, skill.lifeOnHit + dealt * skill.leech * leech);
}
function versusScale(world, striker, target) {
	return target.kind === "player" && striker?.kind === "player" ? world.zone.duel?.heroDamage ?? 1 : 1;
}
function knockGraced(striker, target) {
	return striker?.kind === "player" && target.kind === "player" && target.knockGrace > 0;
}
function canReceiveHit(world, target) {
	return target.alive && (target.kind !== "player" || target.invulnerable <= 0 && !attacksHeld(world));
}
function applyHit(world, offence, target, skill, direction) {
	if (!canReceiveHit(world, target)) return false;
	const guard = guardOutcome(target, skill, direction);
	const guarded = guard === "blocked" && target.kind === "monster" ? target.def.guard?.damageTaken ?? 1 : 1;
	const weapon = world.rng.range(offence.damageMin, offence.damageMax) * (1 + offence.damagePercent) * skill.damage.weaponPercent;
	const flat = world.rng.range(skill.damage.flatMin, skill.damage.flatMax);
	const crit = world.rng.chance(offence.critChance);
	const striker = findActor(world, offence.sourceId);
	const mitigation = target.kind === "player" ? heroTaken(target.stats, skill.damage.type, elementOf(striker), world.content.player.resistance, world.zone.stormTier, (striker ?? target).level) : monsterTaken(target.def.element, skill.damage.type) * affinityTaken(target.def.boss, skill.element) * wardenTaken(world, target, skill.element);
	const weakened = striker === null ? 1 : dealtScale(world, striker);
	const exposed = target.kind === "monster" ? openScale(world, target) * collateralScale(offence, target) : 1;
	const versus = versusScale(world, striker, target);
	const charged = exposedScale(world, striker, target, skill);
	const crushed = target.maxLife * skill.lifeStrike;
	const rolled = Math.max(1, Math.round((weapon + flat) * (crit ? offence.critMultiplier : 1) * mitigation * guarded * weakened * exposed * versus * charged + crushed));
	const amount = target.kind === "monster" ? holdLine(world, target, strike$2(world, target, rolled)) : rolled;
	const dealt = Math.max(0, Math.min(amount, target.life));
	target.life -= amount;
	const poise = steadiness(target) * (guard === "blocked" ? COMBAT.guardedKnockback : 1);
	const push = skill.knockback < 0 ? pullOn(world, striker, target, direction, skill.knockback * poise) : {
		x: direction.x * skill.knockback * poise,
		z: direction.z * skill.knockback * poise
	};
	const steady = steadied(target) || rollsSteady(target);
	if (skill.root > 0 && target.kind === "player" && target.rootGrace <= 0 && !steady) {
		target.root = Math.max(target.root, skill.root);
		target.rootGrace = target.root + world.content.player.rootGrace;
	}
	let staggered = false;
	if (target.kind === "player" && skill.hold > 0 && !steady) setTempo(target, 0, skill.hold);
	if (target.kind === "monster") {
		target.calm = 0;
		provoke(world, target, offence.sourceId, offence.faction ?? "player");
		const hard = Math.max(skill.stun, steady ? 0 : skill.hold);
		if (hasStaggerBar(world, target)) {
			staggered = stunMonster(world, target, hard, guard === "blocked" ? 0 : skill.stagger) > 0;
			if (guard === "broken" && target.def.boss === null) target.recovery.guardOpen = Math.max(target.recovery.guardOpen ?? 0, target.def.guard?.breakTime ?? 0);
		} else staggered = holdMonster(world, target, skill, guard, push, steady, hard);
		if (guard !== "open") world.events.push({
			type: "guarded",
			monsterId: target.id,
			broken: guard === "broken",
			pos: {
				x: target.pos.x,
				z: target.pos.z
			},
			direction: {
				x: direction.x,
				z: direction.z
			}
		});
		if (!target.aggro) {
			target.aggro = true;
			world.events.push({
				type: "aggro",
				monsterId: target.id
			});
		}
		aggroPack(world, target);
		rouseKeepers(world, target, offence.sourceId, offence.faction);
	}
	const heroShove = target.kind === "player" && !steady && readablePush(push);
	const shoveGraced = heroShove && knockGraced(striker, target);
	if (target.kind === "player" && !steady && !shoveGraced && knockBack(target, push) && heroShove && striker?.kind === "player") target.knockGrace = world.content.player.knockGrace;
	mendSource(world, offence, target, skill, dealt);
	observeCombat(world, striker, target, offence, skill, dealt);
	if (target.kind === "monster" && offence.companion !== void 0) companyHit(target, offence.companion, dealt);
	const killed = target.life <= 0 && !standsAgain(world, target);
	world.events.push({
		type: "damage",
		targetId: target.id,
		sourceId: offence.sourceId,
		targetTeam: teamOf(target),
		amount,
		dealt,
		crit,
		killed,
		pos: {
			x: target.pos.x,
			z: target.pos.z
		},
		direction: {
			x: direction.x,
			z: direction.z
		},
		skill,
		burn: false,
		...staggered && !killed ? { staggered: true } : {},
		shoveGraced
	});
	if (killed) {
		kill(world, target, direction, offence.sourceId);
		if (target.kind === "monster") flingCorpse(target, direction, amount - dealt);
	} else {
		ignite(world, offence, target, skill, amount);
		const fire = kindledBurn(world, striker, target, skill);
		if (fire !== null) ignite(world, offence, target, fire, amount);
		drench(world, target, skill);
	}
	if (striker?.kind === "player" && target.kind === "monster") powersOnHit(world, striker, target, skill, killed);
	if (target.kind === "player" && !killed && striker?.kind === "monster" && firePowers(world, target, {
		on: "struck",
		skill,
		target: striker,
		at: {
			x: target.pos.x,
			z: target.pos.z
		}
	})) refreshPowers(world, target);
	brandStrike(world, offence, target, skill);
	return true;
}
function burnTicks(skill) {
	return skill.burn === null ? 0 : Math.max(1, Math.floor(skill.burn.duration / skill.burn.tick + 1e-9));
}
function ignite(world, offence, target, skill, amount) {
	if (skill.burn === null || !target.alive) return;
	const perTick = Math.max(1, Math.round(amount * skill.burn.share));
	const ticks = burnTicks(skill);
	const held = target.burn;
	if (held !== null && held.source === skill.id) {
		held.perTick = Math.max(held.perTick, perTick);
		held.ticksLeft = ticks;
	} else if (held !== null && held.perTick * held.ticksLeft >= perTick * ticks) return;
	else target.burn = {
		source: skill.id,
		skill,
		offence,
		perTick,
		tickLeft: skill.burn.tick,
		ticksLeft: ticks
	};
	world.events.push({
		type: "burn",
		targetId: target.id,
		skill,
		pos: {
			x: target.pos.x,
			z: target.pos.z
		},
		duration: ticks * skill.burn.tick
	});
}
function drench(world, target, skill) {
	if (skill.soak === null || !target.alive) return;
	setTempo(target, skill.soak.tempo, skill.soak.duration);
	world.events.push({
		type: "soak",
		targetId: target.id,
		skill,
		pos: {
			x: target.pos.x,
			z: target.pos.z
		},
		duration: skill.soak.duration
	});
}
function powersOnHit(world, hero, target, skill, killed) {
	const at = {
		x: target.pos.x,
		z: target.pos.z
	};
	const hit = firePowers(world, hero, {
		on: "hit",
		skill,
		target,
		at
	});
	const slain = killed && firePowers(world, hero, {
		on: "kill",
		skill,
		target,
		at
	});
	if (hit || slain) refreshPowers(world, hero);
}
function heroBurst(world, offence, burst) {
	const hero = findHero(world, offence.sourceId) ?? world.player;
	return resolveSkill(world.content, burst, hero.allocated, [], [], hero.wielding, hero.changes, hero.level);
}
function burstBrand(world, target, brand) {
	const delivery = brand.burst.delivery;
	if (delivery.type !== "nova") return;
	const at = {
		x: target.pos.x,
		z: target.pos.z
	};
	world.events.push({
		type: "brand",
		targetId: target.id,
		skill: brand.burst,
		pos: {
			x: at.x,
			z: at.z
		},
		burst: true
	});
	const near = (other) => !(Math.hypot(other.pos.x - at.x, other.pos.z - at.z) > delivery.radius + other.radius) && sameFloor(world, at, other.pos);
	for (const other of targetsWhere(world, brand.offence, near)) {
		const offset = {
			x: other.pos.x - at.x,
			z: other.pos.z - at.z
		};
		const gap = Math.hypot(offset.x, offset.z);
		if (gap > delivery.radius + other.radius || !sameFloor(world, at, other.pos)) continue;
		applyHit(world, brand.offence, other, brand.burst, gap > 0 ? {
			x: offset.x / gap,
			z: offset.z / gap
		} : {
			x: 0,
			z: 1
		});
	}
}
function brandStrike(world, offence, target, skill) {
	const held = target.brand;
	if (held !== null && held.source !== skill.id) {
		target.brand = null;
		burstBrand(world, target, held);
	}
	if (skill.brand === null || !target.alive) return;
	const burst = world.content.skills.get(skill.brand.burst);
	if (burst === void 0) return;
	target.brand = {
		source: skill.id,
		burst: offence.team === "player" ? heroBurst(world, offence, burst) : burst,
		offence,
		timeLeft: skill.brand.duration
	};
	world.events.push({
		type: "brand",
		targetId: target.id,
		skill,
		pos: {
			x: target.pos.x,
			z: target.pos.z
		},
		burst: false
	});
}
// sim/nav/path.ts
var PATH = {
	snapRadius: 8,
	maxExpansions: 6e3,
	pocketCells: 400,
	nookCells: 12,
	faceStep: .1,
	goalRing: 2,
	lastSearch: 2147483646
};
var STEPS = [
	{
		dc: 1,
		dr: 0,
		cost: 1
	},
	{
		dc: -1,
		dr: 0,
		cost: 1
	},
	{
		dc: 0,
		dr: 1,
		cost: 1
	},
	{
		dc: 0,
		dr: -1,
		cost: 1
	},
	{
		dc: 1,
		dr: 1,
		cost: Math.SQRT2
	},
	{
		dc: 1,
		dr: -1,
		cost: Math.SQRT2
	},
	{
		dc: -1,
		dr: 1,
		cost: Math.SQRT2
	},
	{
		dc: -1,
		dr: -1,
		cost: Math.SQRT2
	}
];
var MinHeap = class {
	nodes = [];
	scores = [];
	get size() {
		return this.nodes.length;
	}
	clear() {
		this.nodes.length = 0;
		this.scores.length = 0;
	}
	push(node, score) {
		let index = this.nodes.length;
		this.nodes.push(node);
		this.scores.push(score);
		while (index > 0) {
			const parent = index - 1 >> 1;
			if ((this.scores[parent] ?? 0) <= score) break;
			this.swap(index, parent);
			index = parent;
		}
	}
	pop() {
		const top = this.nodes[0] ?? -1;
		const lastNode = this.nodes.pop();
		const lastScore = this.scores.pop();
		if (this.nodes.length > 0 && lastNode !== void 0 && lastScore !== void 0) {
			this.nodes[0] = lastNode;
			this.scores[0] = lastScore;
			this.sink(0);
		}
		return top;
	}
	sink(start) {
		let index = start;
		for (;;) {
			const left = index * 2 + 1;
			const right = left + 1;
			let smallest = index;
			if ((this.scores[left] ?? Infinity) < (this.scores[smallest] ?? Infinity)) smallest = left;
			if ((this.scores[right] ?? Infinity) < (this.scores[smallest] ?? Infinity)) smallest = right;
			if (smallest === index) return;
			this.swap(index, smallest);
			index = smallest;
		}
	}
	swap(a, b) {
		const nodeA = this.nodes[a] ?? 0;
		const scoreA = this.scores[a] ?? 0;
		this.nodes[a] = this.nodes[b] ?? 0;
		this.scores[a] = this.scores[b] ?? 0;
		this.nodes[b] = nodeA;
		this.scores[b] = scoreA;
	}
};
function heuristic(grid, a, b) {
	const dc = Math.abs(a % grid.columns - b % grid.columns);
	const dr = Math.abs(Math.floor(a / grid.columns) - Math.floor(b / grid.columns));
	return Math.max(dc, dr) + (Math.SQRT2 - 1) * Math.min(dc, dr);
}
function stepTarget(grid, cell, step) {
	const column = cell % grid.columns;
	const row = Math.floor(cell / grid.columns);
	const nextColumn = column + step.dc;
	const nextRow = row + step.dr;
	if (nextColumn < 0 || nextRow < 0 || nextColumn >= grid.columns || nextRow >= grid.rows) return -1;
	if (step.dc !== 0 && step.dr !== 0 && (grid.walkable[row * grid.columns + nextColumn] !== 1 || grid.walkable[nextRow * grid.columns + column] !== 1)) return -1;
	return nextRow * grid.columns + nextColumn;
}
function sealedFrom(grid, start, goal, cells = PATH.pocketCells) {
	if (grid.walkable[goal] !== 1) return true;
	const seen = /* @__PURE__ */ new Set([goal]);
	const queue = [goal];
	for (let at = 0; at < queue.length; at += 1) {
		if (seen.size > cells) return false;
		const cell = queue[at] ?? -1;
		for (const step of STEPS) {
			const next = stepTarget(grid, cell, step);
			if (next === start) return false;
			if (next < 0 || grid.walkable[next] !== 1 || seen.has(next)) continue;
			seen.add(next);
			queue.push(next);
		}
	}
	return true;
}
var SCRATCH = {
	cost: /* @__PURE__ */ new Float32Array(0),
	parent: /* @__PURE__ */ new Int32Array(0),
	stamp: /* @__PURE__ */ new Uint32Array(0),
	search: 0,
	open: new MinHeap()
};
function beginSearch(total) {
	if (SCRATCH.stamp.length < total) {
		SCRATCH.cost = new Float32Array(total);
		SCRATCH.parent = new Int32Array(total);
		SCRATCH.stamp = new Uint32Array(total);
		SCRATCH.search = 0;
	}
	if (SCRATCH.search >= PATH.lastSearch) {
		SCRATCH.stamp.fill(0);
		SCRATCH.search = 0;
	}
	SCRATCH.search += 1;
	SCRATCH.open.clear();
	return SCRATCH.search * 2;
}
function searchCells(grid, start, goal, limit) {
	if (goal !== start && sealedFrom(grid, start, goal)) return null;
	const seen = beginSearch(grid.columns * grid.rows);
	const shut = seen + 1;
	const { cost, parent, stamp, open } = SCRATCH;
	const costOf = (cell) => (stamp[cell] ?? 0) >= seen ? cost[cell] ?? Infinity : Infinity;
	const parentOf = (cell) => (stamp[cell] ?? 0) >= seen ? parent[cell] ?? -1 : -1;
	cost[start] = 0;
	parent[start] = -1;
	stamp[start] = seen;
	open.push(start, heuristic(grid, start, goal));
	let expansions = 0;
	while (open.size > 0 && expansions < limit) {
		const current = open.pop();
		if (current === goal) break;
		if (stamp[current] === shut) continue;
		stamp[current] = shut;
		expansions += 1;
		const column = current % grid.columns;
		const row = Math.floor(current / grid.columns);
		for (const step of STEPS) {
			const nextColumn = column + step.dc;
			const nextRow = row + step.dr;
			if (nextColumn < 0 || nextRow < 0 || nextColumn >= grid.columns || nextRow >= grid.rows) continue;
			const next = nextRow * grid.columns + nextColumn;
			if (grid.walkable[next] !== 1 || stamp[next] === shut) continue;
			if (step.dc !== 0 && step.dr !== 0 && (grid.walkable[row * grid.columns + nextColumn] !== 1 || grid.walkable[nextRow * grid.columns + column] !== 1)) continue;
			const nextCost = costOf(current) + step.cost / (grid.pace[next] ?? 1);
			if (nextCost >= costOf(next)) continue;
			cost[next] = nextCost;
			parent[next] = current;
			stamp[next] = seen;
			open.push(next, nextCost + heuristic(grid, next, goal));
		}
	}
	if (parentOf(goal) === -1 && goal !== start) return null;
	const cells = [];
	for (let cell = goal; cell !== -1 && cell !== start; cell = parentOf(cell)) cells.unshift(cell);
	return cells;
}
function slowest(grid, anchor, points, from, to) {
	let pace = paceAt(grid, anchor.x, anchor.z);
	for (let index = from; index <= to; index += 1) {
		const point = points[index];
		if (point !== void 0) pace = Math.min(pace, paceAt(grid, point.x, point.z));
	}
	return pace;
}
function smooth(grid, from, points) {
	const result = [];
	let anchor = from;
	let index = 0;
	while (index < points.length) {
		let reach = index;
		for (let candidate = points.length - 1; candidate > index; candidate -= 1) {
			const point = points[candidate];
			if (point !== void 0 && lineWalkable(grid, anchor, point) && linePace(grid, anchor, point) >= slowest(grid, anchor, points, index, candidate)) {
				reach = candidate;
				break;
			}
		}
		const chosen = points[reach];
		if (chosen === void 0) break;
		result.push(chosen);
		anchor = chosen;
		index = reach + 1;
	}
	return result;
}
function straight(grid, start, goal) {
	return lineWalkable(grid, start, goal) && linePace(grid, start, goal) >= Math.min(paceAt(grid, start.x, start.z), paceAt(grid, goal.x, goal.z));
}
function directPath(grid, from, to) {
	const start = nearestWalkable(grid, from, PATH.snapRadius);
	const goal = nearestWalkable(grid, to, PATH.snapRadius);
	if (start === null || goal === null) return [];
	return straight(grid, start, goal) ? [goal] : null;
}
function nearestCell(grid, point, ring, clear, leads = () => true) {
	const own = cellIndex(grid, point.x, point.z);
	let best = -1;
	let bestGap = Number.POSITIVE_INFINITY;
	const column = own % grid.columns;
	const row = Math.floor(own / grid.columns);
	for (let dr = -ring; dr <= ring; dr += 1) for (let dc = -ring; dc <= ring; dc += 1) {
		const nextColumn = column + dc;
		const nextRow = row + dr;
		if (nextColumn < 0 || nextRow < 0 || nextColumn >= grid.columns || nextRow >= grid.rows) continue;
		const next = nextRow * grid.columns + nextColumn;
		if (grid.walkable[next] !== 1) continue;
		const centre = cellCenter(grid, next);
		const gap = Math.hypot(centre.x - point.x, centre.z - point.z);
		if (gap < bestGap && (!clear || lineWalkable(grid, point, centre)) && leads(next)) {
			best = next;
			bestGap = gap;
		}
	}
	return best;
}
function openCell(grid, point) {
	const own = cellIndex(grid, point.x, point.z);
	if (own < 0 || grid.walkable[own] === 1) return own;
	const seen = nearestCell(grid, point, PATH.goalRing, true);
	if (seen >= 0) return seen;
	const near = nearestCell(grid, point, Math.ceil(PATH.snapRadius / grid.cellSize), false);
	return near >= 0 ? near : own;
}
function searchFromNook(grid, start, nook, goal, limit) {
	const shut = (cell) => sealedFrom(grid, goal, cell, PATH.nookCells);
	if (!shut(nook)) return null;
	const mouth = nearestCell(grid, start, PATH.goalRing, true, (cell) => !shut(cell));
	if (mouth < 0) return null;
	const cells = searchCells(grid, mouth, goal, limit);
	return cells === null ? null : [mouth, ...cells];
}
function findPath(grid, from, to, limit = PATH.maxExpansions) {
	const start = nearestWalkable(grid, from, PATH.snapRadius);
	const goal = nearestWalkable(grid, to, PATH.snapRadius);
	if (start === null || goal === null) return [];
	if (straight(grid, start, goal)) return [goal];
	const startCell = openCell(grid, start);
	const goalCell = openCell(grid, goal);
	if (startCell < 0 || goalCell < 0) return [];
	const cells = searchCells(grid, startCell, goalCell, limit) ?? searchFromNook(grid, start, startCell, goalCell, limit);
	if (cells === null) return [];
	const points = cells.map((cell) => cellCenter(grid, cell));
	if (lineWalkable(grid, points.at(-1) ?? start, goal)) points.push(goal);
	if (points.length === 0) return [];
	return smooth(grid, start, points);
}
function nearFace(grid, from, to) {
	if (isWalkable(grid, to.x, to.z)) return null;
	const dx = from.x - to.x;
	const dz = from.z - to.z;
	const steps = Math.ceil(Math.hypot(dx, dz) / PATH.faceStep);
	for (let step = 1; step <= steps; step += 1) {
		const t = step / steps;
		const x = to.x + dx * t;
		const z = to.z + dz * t;
		if (isWalkable(grid, x, z)) return {
			x,
			z
		};
	}
	return null;
}
function reachFrom(grid, from) {
	const reach = new Uint8Array(grid.columns * grid.rows);
	const start = nearestWalkable(grid, from, PATH.snapRadius);
	const first = start === null ? -1 : cellIndex(grid, start.x, start.z);
	if (first < 0 || grid.walkable[first] !== 1) return reach;
	reach[first] = 1;
	const queue = [first];
	for (let head = 0; head < queue.length; head += 1) {
		const current = queue[head] ?? 0;
		const column = current % grid.columns;
		const row = Math.floor(current / grid.columns);
		for (const step of STEPS) {
			const nextColumn = column + step.dc;
			const nextRow = row + step.dr;
			if (nextColumn < 0 || nextRow < 0 || nextColumn >= grid.columns || nextRow >= grid.rows) continue;
			const next = nextRow * grid.columns + nextColumn;
			if (grid.walkable[next] !== 1 || reach[next] === 1) continue;
			if (step.dc !== 0 && step.dr !== 0 && (grid.walkable[row * grid.columns + nextColumn] !== 1 || grid.walkable[nextRow * grid.columns + column] !== 1)) continue;
			reach[next] = 1;
			queue.push(next);
		}
	}
	return reach;
}
function nearestReached(grid, reach, point, maxRadius) {
	const own = cellIndex(grid, point.x, point.z);
	if (own >= 0 && reach[own] === 1 && isWalkable(grid, point.x, point.z)) return {
		x: point.x,
		z: point.z
	};
	const rings = Math.ceil(maxRadius / grid.cellSize);
	let best = null;
	let bestGap = Infinity;
	const column = Math.floor(point.x / grid.cellSize);
	const row = Math.floor(point.z / grid.cellSize);
	for (let dr = -rings; dr <= rings; dr += 1) for (let dc = -rings; dc <= rings; dc += 1) {
		const nextColumn = column + dc;
		const nextRow = row + dr;
		if (nextColumn < 0 || nextRow < 0 || nextColumn >= grid.columns || nextRow >= grid.rows) continue;
		const cell = nextRow * grid.columns + nextColumn;
		if (reach[cell] !== 1) continue;
		const centre = cellCenter(grid, cell);
		const gap = Math.hypot(centre.x - point.x, centre.z - point.z);
		if (gap > maxRadius || gap >= bestGap || !isWalkable(grid, centre.x, centre.z)) continue;
		best = centre;
		bestGap = gap;
	}
	return best;
}
// sim/world/minion-route.ts
var ROUTING = {
	retry: .6,
	moved: .65,
	arrived: .05
};
var routes = /* @__PURE__ */ new WeakMap();
function minionWaypoint(world, fighter, goal) {
	const { grid, time } = world;
	const from = fighter.pos;
	if (lineWalkable(grid, from, goal)) {
		routes.delete(fighter);
		return goal;
	}
	if (!isWalkable(grid, from.x, from.z)) return nearestWalkable(grid, from, fighter.def.radius * 2);
	const route = routes.get(fighter);
	if (route !== void 0 && route.grid === grid && route.recall === fighter.recalledAt && time < route.until && distance(route.goal, goal) < ROUTING.moved) {
		if (route.waypoint === void 0) return null;
		if (distance(from, route.waypoint) > ROUTING.arrived && lineWalkable(grid, from, route.waypoint)) return route.waypoint;
	}
	const waypoint = findPath(grid, from, goal).find((point) => distance(from, point) > ROUTING.arrived && lineWalkable(grid, from, point));
	routes.set(fighter, {
		grid,
		goal: { ...goal },
		waypoint,
		until: time + ROUTING.retry,
		recall: fighter.recalledAt
	});
	return waypoint ?? null;
}
// sim/company-kit.ts
var STARTERS = {
	ash: [
		"woodsman_hatchet",
		"iron_helm",
		"ringmail_hauberk",
		"gravedigger_breeches",
		"mudcaked_boots"
	],
	pip: [
		"warden_shortsword",
		"wayfarer_hood",
		"drowned_leathers",
		"stalker_leggings",
		"strider_boots"
	],
	vesper: [
		"driftwood_staff",
		"circlet",
		"penitent_robe",
		"marsh_breeches",
		"traveller_boots"
	],
	rook: [
		"tempest_greatsword",
		"great_helm",
		"squall_plate",
		"traveller_trousers",
		"mudcaked_boots"
	]
};
function companyOutfit(member) {
	const outfit = emptyEquipment();
	COMPANY_SLOTS.forEach((slot, index) => {
		const base = STARTERS[member.id]?.[index];
		outfit[slot] = member.gear[slot] ?? (base === void 0 ? null : {
			base,
			uid: 0,
			rarity: "common",
			level: 1,
			affixes: [],
			ledger: null
		});
	});
	return outfit;
}
// sim/world/minion-formation.ts
var FORMATION = {
	recall: 10,
	blink: 2.5,
	arrival: 1.65,
	rings: [
		1,
		.65,
		1.45
	],
	spokes: 12,
	slotAngle: 2.399963,
	spacing: 1.35,
	passCount: 3,
	approach: .72,
	flank: .58,
	guardTime: 1.3,
	guardRange: 4.5
};
function landing(world, owner, fighter) {
	const base = owner.facing + Math.PI + fighter.slot * FORMATION.slotAngle;
	for (const ring of FORMATION.rings) for (let i = 0; i < FORMATION.spokes; i += 1) {
		const dir = directionOf$1(base + i * Math.PI * 2 / FORMATION.spokes);
		const point = {
			x: owner.pos.x + dir.x * FORMATION.arrival * ring,
			z: owner.pos.z + dir.z * FORMATION.arrival * ring
		};
		if (!lineWalkable(world.grid, owner.pos, point) || !sameFloor(world, owner.pos, point)) continue;
		if (world.minions.some((other) => other !== fighter && other.timeLeft > 0 && distance(other.pos, point) < (fighter.def.radius + other.def.radius) * FORMATION.spacing)) continue;
		if (world.monsters.some((foe) => foe.alive && distance(foe.pos, point) < foe.radius + fighter.def.radius)) continue;
		return point;
	}
	return { ...owner.pos };
}
function regroup(world, owner, fighter) {
	fighter.pos = landing(world, owner, fighter);
	fighter.facing = owner.facing;
	fighter.moving = false;
	fighter.targetId = null;
	fighter.strikeLeft = 0;
	fighter.actionLeft = 0;
	fighter.recalledAt = world.time;
}
function followBlink(world, owner, from) {
	if (distance(from, owner.pos) < FORMATION.blink) return;
	for (const fighter of world.minions) if (fighter.ownerId === owner.id && fighter.timeLeft > 0) regroup(world, owner, fighter);
}
function approach$1(world, fighter, target) {
	const direction = directionOf$1(facingOf({
		x: fighter.pos.x - target.pos.x,
		z: fighter.pos.z - target.pos.z
	}) + (fighter.slot % 2 === 0 ? 1 : -1) * FORMATION.flank);
	const span = ((fighter.technique ?? fighter.def).reach + target.radius) * FORMATION.approach;
	const to = {
		x: target.pos.x + direction.x * span,
		z: target.pos.z + direction.z * span
	};
	return lineWalkable(world.grid, fighter.pos, to) && sameFloor(world, fighter.pos, to) ? to : target.pos;
}
function separateMinions(world) {
	for (let pass = 0; pass < FORMATION.passCount; pass += 1) {
		let crowded = false;
		for (const a of world.minions) {
			if (a.timeLeft <= 0) continue;
			for (const b of world.minions) {
				if (b.id <= a.id || b.timeLeft <= 0 || b.ownerId !== a.ownerId) continue;
				const gap = distance(a.pos, b.pos);
				const overlap = (a.def.radius + b.def.radius) * FORMATION.spacing - gap;
				if (overlap <= 0 || !sameFloor(world, a.pos, b.pos)) continue;
				const axis = gap === 0 ? directionOf$1(a.slot * FORMATION.slotAngle) : {
					x: (a.pos.x - b.pos.x) / gap,
					z: (a.pos.z - b.pos.z) / gap
				};
				const push = Math.min(overlap / 2, a.def.radius / 2, b.def.radius / 2);
				const shift = a.companyHome === void 0 || b.companyHome === void 0 || a.moving === b.moving ? 0 : a.moving ? 1 : -1;
				if (shift !== -1) moveWithCollision(world.grid, a.pos, axis.x * push * (1 + shift), axis.z * push * (1 + shift));
				if (shift !== 1) moveWithCollision(world.grid, b.pos, -axis.x * push * (1 - shift), -axis.z * push * (1 - shift));
				crowded = true;
			}
		}
		if (!crowded) return;
	}
}
// sim/world/company-combat.ts
var TECHNIQUES = {
	blade: {
		animation: "attack",
		every: .68,
		windup: .14,
		reach: 1.7,
		arc: 120,
		force: .8
	},
	axe: {
		animation: "attack_b",
		every: .8,
		windup: .18,
		reach: 1.55,
		arc: 105,
		force: 1
	},
	blunt: {
		animation: "slam",
		every: 1.04,
		windup: .29,
		reach: 1.8,
		arc: 95,
		force: 1.25
	},
	greatsword: {
		animation: "sweep",
		every: 1.15,
		windup: .35,
		reach: 2.35,
		arc: 175,
		force: 1.3
	},
	crossbow: {
		animation: "shoot",
		every: .95,
		windup: .12,
		reach: 10,
		arc: 0,
		force: 1,
		missile: "quarrel"
	},
	staff: {
		animation: "cast",
		every: 1.1,
		windup: .3,
		reach: 8,
		arc: 0,
		force: 1.2,
		missile: "storm_bolt"
	}
};
var AIM = {
	margin: .3,
	flight: 2,
	stagger: .48,
	space: .48,
	turnTime: .22,
	step: 1.8,
	wideStep: 4,
	angles: [
		0,
		.8,
		-.8,
		1.55,
		-1.55
	]
};
function armCompany(world, fighter, owner) {
	if (fighter.companyHome === void 0) return;
	const companion = owner.company[fighter.member];
	if (companion === void 0) return;
	const override = companion.gear.weapon?.base ?? null;
	if (fighter.weaponBase === override) return;
	const base = override ?? companyOutfit(companion).weapon?.base;
	const kind = base === void 0 ? null : world.content.itemBases.get(base)?.weaponKind;
	if (kind === void 0 || kind === null) return;
	const style = TECHNIQUES[kind];
	const strike = fighter.baseAttack ?? fighter.attack;
	const missile = style.missile === void 0 ? void 0 : world.content.skills.get(style.missile);
	if (style.missile !== void 0 && missile?.delivery.type !== "projectile") return;
	fighter.weaponBase = override;
	fighter.baseAttack = strike;
	fighter.strikeLeft = 0;
	fighter.actionLeft = 0;
	fighter.targetId = null;
	fighter.technique = {
		kind,
		attackEvery: style.every,
		windup: style.windup,
		reach: style.reach
	};
	const damage = strike.damage;
	fighter.attack = {
		...strike,
		cooldown: style.every,
		animation: style.animation,
		windup: style.windup,
		engageRange: style.reach,
		damage: {
			...damage,
			weaponPercent: damage.weaponPercent * style.force,
			flatMin: damage.flatMin * style.force,
			flatMax: damage.flatMax * style.force
		},
		stagger: kind === "blunt" ? AIM.stagger : strike.stagger,
		form: missile?.form ?? strike.form,
		category: missile?.category ?? strike.category,
		recovery: missile?.recovery ?? strike.recovery,
		vfx: missile?.vfx ?? strike.vfx,
		delivery: missile?.delivery.type === "projectile" ? {
			...missile.delivery,
			pierce: 0,
			range: style.reach + AIM.flight
		} : {
			type: "arc",
			reach: style.reach + AIM.margin,
			arcDegrees: style.arc
		}
	};
	rememberWeapon(fighter.attack, kind);
}
function reposition(world, fighter, target, blocked, step = AIM.step) {
	const owner = findHero(world, fighter.ownerId);
	if (owner === null) return null;
	const away = facingOf({
		x: fighter.pos.x - target.pos.x,
		z: fighter.pos.z - target.pos.z
	});
	const side = fighter.slot % 2 === 0 ? 1 : -1;
	const gap = distance(fighter.pos, target.pos);
	for (const turn of AIM.angles) {
		const dir = directionOf$1(away + side * turn);
		const to = {
			x: fighter.pos.x + dir.x * step,
			z: fighter.pos.z + dir.z * step
		};
		if (distance(to, owner.pos) >= FORMATION.recall || !sameFloor(world, fighter.pos, to) || !lineWalkable(world.grid, fighter.pos, to)) continue;
		if (!lineOfSight(world.grid, to, target.pos) || !blocked && distance(to, target.pos) <= gap) continue;
		return {
			type: "move",
			targetId: target.id,
			to,
			direct: true
		};
	}
	return null;
}
function engageOrder(world, fighter, target) {
	const gap = distance(fighter.pos, target.pos) - target.radius;
	const advance = {
		type: "move",
		to: { ...target.pos },
		targetId: target.id
	};
	if (fighter.attack.delivery.type === "projectile") {
		if (!lineOfSight(world.grid, fighter.pos, target.pos)) return reposition(world, fighter, target, true) ?? reposition(world, fighter, target, true, AIM.wideStep) ?? {
			type: "hold",
			facing: null
		};
		if (gap < (fighter.technique ?? fighter.def).reach * AIM.space && fighter.cooldown > AIM.turnTime && (fighter.actionLeft ?? 0) <= 0) {
			const retreat = reposition(world, fighter, target, false);
			if (retreat !== null) return retreat;
		}
	}
	return gap <= (fighter.technique ?? fighter.def).reach ? {
		type: "strike",
		targetId: target.id
	} : advance;
}
// sim/world/minion-pilot.ts
var HUNT = {
	crowding: 2.5,
	ringDegrees: 70,
	ringBack: 1.6,
	ringStep: .9,
	ringOpen: .5,
	settle: .7,
	stroll: 1.1,
	strollRange: 5,
	visitPause: 5.3,
	visitStagger: 1.15,
	visitDrift: .4,
	visitTurn: .17,
	visitSettle: .14,
	visitOffsets: [
		{
			x: -2.65,
			z: 1.65
		},
		{
			x: -2.3,
			z: -.25
		},
		{
			x: -.25,
			z: -2.3
		},
		{
			x: 1.65,
			z: -2.65
		}
	]
};
function owns(owner, minion, target) {
	return distance(owner.pos, target.pos) <= minion.def.leash;
}
function hunted(world, minion, target) {
	return world.minions.filter((other) => other !== minion && other.ownerId === minion.ownerId && other.timeLeft > 0 && other.targetId === target.id).length;
}
function huntable(world, owner, minion) {
	return targetsOf(world, {
		sourceId: owner.id,
		faction: null
	}).filter((target) => owns(owner, minion, target) && distance(minion.pos, target.pos) <= minion.def.sight && sameFloor(world, minion.pos, target.pos));
}
function chosen(world, owner, minion, foes) {
	const held = foes.find((target) => target.id === minion.targetId);
	if (held !== void 0) return held;
	let best = null;
	let bestScore = Number.POSITIVE_INFINITY;
	for (const target of foes) {
		const score = distance(minion.pos, target.pos) + HUNT.crowding * hunted(world, minion, target);
		if (score < bestScore) {
			best = target;
			bestScore = score;
		}
	}
	return owner.alive ? best : null;
}
function ringSpot(owner, slot) {
	const side = slot % 2 === 0 ? 1 : -1;
	const rank = Math.floor(slot / 2);
	const angle = owner.facing + Math.PI + side * (HUNT.ringDegrees * DEGREES_TO_RADIANS) * (HUNT.ringOpen + rank * HUNT.ringOpen);
	const reach = HUNT.ringBack + rank * HUNT.ringStep;
	const toward = directionOf$1(angle);
	return {
		x: owner.pos.x + toward.x * reach,
		z: owner.pos.z + toward.z * reach
	};
}
function huntPilot(world, minion) {
	const owner = findHero(world, minion.ownerId);
	if (owner === null) return {
		type: "hold",
		facing: null
	};
	const target = chosen(world, owner, minion, huntable(world, owner, minion));
	if (target !== null) return engageOrder(world, minion, target);
	const offset = minion.companyHome === world.zone.id ? HUNT.visitOffsets[minion.member] : void 0;
	if (offset !== void 0) {
		const stop = Math.floor((minion.age + minion.member * HUNT.visitStagger) / HUNT.visitPause);
		const reach = stop % 2 === 0 ? 1 : 1 + HUNT.visitDrift;
		const turn = Math.sin(stop + minion.member) * HUNT.visitTurn;
		const to = {
			x: owner.pos.x + offset.x * reach - offset.z * turn,
			z: owner.pos.z + offset.z * reach + offset.x * turn
		};
		const open = nearestWalkable(world.grid, to, HUNT.ringBack, (at) => sameFloor(world, owner.pos, at) && distance(at, owner.pos) > HUNT.ringStep);
		if (open !== null && sameFloor(world, owner.pos, open)) {
			if (distance(minion.pos, open) > HUNT.visitSettle) return {
				type: "move",
				to: open,
				targetId: null
			};
			if (stop % 2 !== 0) return {
				type: "hold",
				facing: null
			};
			return {
				type: "hold",
				facing: facingOf({
					x: owner.pos.x - minion.pos.x,
					z: owner.pos.z - minion.pos.z
				})
			};
		}
	}
	const spot = ringSpot(owner, minion.slot);
	if (distance(minion.pos, spot) > HUNT.settle) return {
		type: "move",
		to: spot,
		targetId: null
	};
	return {
		type: "hold",
		facing: facingOf({
			x: minion.pos.x - owner.pos.x,
			z: minion.pos.z - owner.pos.z
		})
	};
}
function pilotFor(kind) {
	return { hunt: huntPilot }[kind];
}
// sim/world/minions.ts
var MINIONS = {
	turnRate: 16,
	aimTolerance: .12,
	step: .25,
	minStep: .05,
	minimumSpeed: .15
};
function ownedBy(world, ownerId, def) {
	return world.minions.filter((minion) => minion.ownerId === ownerId && minion.def.id === def.id && minion.timeLeft > 0);
}
function riseSpot(world, origin, facing, index, count, spread) {
	const toward = directionOf$1(facing + 2 * Math.PI * index / count);
	const spot = {
		x: origin.x + toward.x * spread,
		z: origin.z + toward.z * spread
	};
	return isWalkable(world.grid, spot.x, spot.z) ? spot : {
		x: origin.x,
		z: origin.z
	};
}
function freeSlot(taken, field) {
	const used = new Set(taken.map((minion) => minion[field]));
	let slot = 0;
	while (used.has(slot)) slot += 1;
	return slot;
}
function sendBack(world, minion) {
	if (minion.timeLeft <= 0) return;
	minion.timeLeft = 0;
	world.events.push({
		type: "minion_fade",
		minionId: minion.id,
		calledBy: minion.calledBy,
		pos: {
			x: minion.pos.x,
			z: minion.pos.z
		}
	});
}
function callMinions(world, offence, skill, delivery, origin) {
	const owner = findHero(world, offence.sourceId);
	const def = world.content.minions.get(delivery.minion);
	const base = def === void 0 ? void 0 : world.content.skills.get(def.attack);
	if (owner === null || def === void 0 || base === void 0 || !owner.alive) return 0;
	const attack = heldForm(world.content, owner, base);
	const count = Math.max(1, Math.round(delivery.count));
	const standing = ownedBy(world, owner.id, def).toSorted((one, other) => other.age - one.age);
	const returning = delivery.companyHome !== void 0 ? standing.filter((fighter) => fighter.calledBy === skill.form) : [];
	for (const fighter of returning) {
		fighter.lifetime = delivery.lifetime;
		fighter.timeLeft = delivery.lifetime;
	}
	const missing = Math.max(0, count - returning.length);
	if (missing === 0) return count;
	const over = standing.length + missing - delivery.limit;
	for (const minion of standing.filter((fighter) => fighter.companyHome === void 0).slice(0, Math.max(0, over))) sendBack(world, minion);
	const kept = standing.filter((fighter) => fighter.timeLeft > 0);
	for (let index = 0; index < missing; index += 1) {
		const pos = riseSpot(world, origin, owner.facing, index, count, count === 1 ? 0 : delivery.spread);
		const minion = {
			id: world.nextId,
			def,
			ownerId: owner.id,
			calledBy: skill.form,
			...delivery.companyHome === void 0 ? {} : { companyHome: delivery.companyHome },
			attack,
			member: freeSlot(kept.filter((other) => other.calledBy === skill.form), "member"),
			slot: freeSlot(kept, "slot"),
			lifetime: delivery.lifetime,
			pos,
			facing: owner.facing,
			moving: false,
			age: 0,
			timeLeft: delivery.lifetime,
			cooldown: def.rise,
			strikeLeft: 0,
			recalledAt: null,
			targetId: null
		};
		world.nextId += 1;
		armCompany(world, minion, owner);
		world.minions.push(minion);
		kept.push(minion);
		world.events.push({
			type: "minion_rise",
			minionId: minion.id,
			pos: {
				x: pos.x,
				z: pos.z
			}
		});
	}
	return count;
}
function canStroll(world, minion) {
	if (world.zone.id !== minion.companyHome) return false;
	const rig = minion.def.look.rig ?? heroRig(world.content, findHero(world, minion.ownerId)?.hero ?? world.player.hero);
	return (world.content.rigs.get(rig)?.gaits.length ?? 0) > 1;
}
function walk(world, minion, goal, dt) {
	minion.moving = false;
	minion.strolling = false;
	const to = minion.companyHome === void 0 ? goal : minionWaypoint(world, minion, goal);
	if (to === null) return;
	const gap = distance(minion.pos, to);
	if (gap < MINIONS.minStep) return;
	const heading = normalize({
		x: to.x - minion.pos.x,
		z: to.z - minion.pos.z
	}, directionOf$1(minion.facing));
	const stroll = canStroll(world, minion) && minion.targetId === null && distance(minion.pos, goal) < HUNT.strollRange;
	minion.strolling = stroll;
	let left = Math.min(gap, (stroll ? HUNT.stroll : minion.def.speed) * dt);
	while (left > 0) {
		const part = Math.min(left, MINIONS.step);
		moveWithCollision(world.grid, minion.pos, heading.x * part, heading.z * part);
		left -= part;
	}
	minion.moving = true;
	if (minion.companyHome === void 0) minion.facing = turnToward(minion.facing, facingOf(heading), MINIONS.turnRate * dt);
}
function land$1(world, minion, strike) {
	const owner = findHero(world, minion.ownerId);
	if (owner === null || !owner.alive) return;
	const target = minion.targetId === null ? null : findActor(world, minion.targetId);
	const aim = target === null || !target.alive ? {
		x: minion.pos.x + directionOf$1(minion.facing).x,
		z: minion.pos.z + directionOf$1(minion.facing).z
	} : target.pos;
	const direction = normalize({
		x: aim.x - minion.pos.x,
		z: aim.z - minion.pos.z
	}, directionOf$1(minion.facing));
	const offence = offenceOf$1(owner);
	const companion = minion.companyHome !== void 0 ? owner.company[minion.member] : void 0;
	const stats = companion === void 0 ? null : companyStats(world.content, companion);
	strike(world, {
		...companion === void 0 || stats === null ? offence : {
			...offence,
			companion,
			damagePercent: (1 + offence.damagePercent) * (1 + stats.damage) - 1,
			critChance: Math.min(1, offence.critChance + stats.crit)
		},
		from: {
			x: minion.pos.x,
			z: minion.pos.z
		}
	}, minion.attack, minion.pos, direction, aim);
}
function aimAt(world, minion, dt) {
	const target = minion.targetId === null ? null : findActor(world, minion.targetId);
	if (target === null || !target.alive) return false;
	const facing = facingOf({
		x: target.pos.x - minion.pos.x,
		z: target.pos.z - minion.pos.z
	});
	minion.facing = turnToward(minion.facing, facing, MINIONS.turnRate * dt);
	return Math.abs(angleBetween(minion.facing, facing)) <= MINIONS.aimTolerance;
}
function obey(world, minion, order, dt) {
	switch (order.type) {
		case "hold":
			minion.moving = false;
			minion.targetId = null;
			if (order.facing !== null) minion.facing = turnToward(minion.facing, order.facing, MINIONS.turnRate * dt);
			return;
		case "move": {
			minion.targetId = order.targetId;
			const target = order.targetId === null ? null : findActor(world, order.targetId);
			walk(world, minion, target === null || order.direct === true ? order.to : approach$1(world, minion, target), dt);
			return;
		}
		case "strike": {
			minion.targetId = order.targetId;
			minion.moving = false;
			const aimed = aimAt(world, minion, dt);
			if (minion.cooldown > 0 || !aimed && minion.attack.delivery.type === "projectile") return;
			const companion = minion.companyHome !== void 0 ? findHero(world, minion.ownerId)?.company[minion.member] : void 0;
			const speed = companion === void 0 ? 0 : companyStats(world.content, companion).speed;
			const technique = minion.technique ?? minion.def;
			minion.cooldown = technique.attackEvery / (1 + speed);
			minion.strikeLeft = technique.windup;
			minion.actionLeft = technique.windup + minion.attack.recovery;
			world.events.push({
				type: "minion_strike",
				minionId: minion.id,
				targetId: order.targetId,
				skill: minion.attack,
				windup: technique.windup,
				pos: {
					x: minion.pos.x,
					z: minion.pos.z
				}
			});
			return;
		}
	}
}
function stepOne(world, minion, dt, strike) {
	const wasStanding = minion.timeLeft > 0;
	minion.age += dt;
	if (minion.actionLeft !== void 0) minion.actionLeft = Math.max(0, minion.actionLeft - dt);
	if (!(wasStanding && world.zone.id === minion.companyHome && minion.ownerId === world.player.id)) minion.timeLeft -= dt;
	minion.cooldown = Math.max(0, minion.cooldown - dt);
	const owner = findHero(world, minion.ownerId);
	if (wasStanding && (owner === null || !owner.alive)) minion.timeLeft = 0;
	if (minion.timeLeft <= 0) {
		if (wasStanding) world.events.push({
			type: "minion_fade",
			minionId: minion.id,
			calledBy: minion.calledBy,
			pos: {
				x: minion.pos.x,
				z: minion.pos.z
			}
		});
		minion.moving = false;
		return minion.timeLeft > -minion.def.fade;
	}
	if (owner !== null) armCompany(world, minion, owner);
	if (owner !== null && distance(minion.pos, owner.pos) > Math.min(minion.def.leash, FORMATION.recall)) regroup(world, owner, minion);
	if (minion.age < minion.def.rise) return true;
	if (minion.strikeLeft > 0) {
		if (minion.attack.delivery.type === "projectile" && !aimAt(world, minion, dt)) {
			minion.strikeLeft = 0;
			minion.actionLeft = 0;
			return true;
		}
		minion.strikeLeft -= dt;
		if (minion.strikeLeft <= 0) land$1(world, minion, strike);
		return true;
	}
	obey(world, minion, (world.minionBrain === null ? null : world.minionBrain(world, minion)) ?? pilotFor(minion.def.pilot)(world, minion), dt);
	return true;
}
function stepMinions(world, dt, strike) {
	if (world.minions.length === 0) return;
	const starts = /* @__PURE__ */ new Map();
	for (const fighter of world.minions) if (fighter.companyHome !== void 0) starts.set(fighter, { ...fighter.pos });
	world.minions = world.minions.filter((minion) => stepOne(world, minion, dt, strike));
	separateMinions(world);
	for (const fighter of world.minions) {
		const from = starts.get(fighter);
		if (from === void 0 || fighter.timeLeft <= 0 || fighter.recalledAt === world.time || fighter.strikeLeft > 0) continue;
		const delta = {
			x: fighter.pos.x - from.x,
			z: fighter.pos.z - from.z
		};
		const moved = Math.hypot(delta.x, delta.z) > MINIONS.minimumSpeed * dt;
		if (moved) {
			if (!fighter.moving) fighter.strolling = false;
			fighter.facing = turnToward(fighter.facing, facingOf(delta), MINIONS.turnRate * dt);
			if (fighter.moving) fighter.actionLeft = 0;
		}
		fighter.moving = moved;
	}
}
function minionShown(minion) {
	const rising = Math.min(1, minion.age / minion.def.rise);
	const fading = minion.timeLeft >= 0 ? 1 : Math.max(0, 1 + minion.timeLeft / minion.def.fade);
	return Math.min(rising, fading);
}
// sim/world/shapes.ts
var SHAPES = {
	beamProbe: .25,
	beamOrigin: .6
};
function scaledDamage(skill, scale) {
	if (scale === 1) return skill;
	return {
		...skill,
		damage: {
			...skill.damage,
			weaponPercent: skill.damage.weaponPercent * scale,
			flatMin: skill.damage.flatMin * scale,
			flatMax: skill.damage.flatMax * scale
		}
	};
}
function gapTo$1(from, target) {
	return Math.hypot(target.pos.x - from.x, target.pos.z - from.z) - target.radius;
}
function closest(world, candidates, from, near, reach) {
	let best = null;
	let bestGap = Infinity;
	for (const target of candidates) {
		if (gapTo$1(from, target) > reach || !canReach(world, from, target.pos)) continue;
		const gap = gapTo$1(near, target);
		if (gap < bestGap) {
			bestGap = gap;
			best = target;
		}
	}
	return best;
}
function resolveChain(world, from, skill, delivery, aim, offence) {
	const origin = {
		x: from.x,
		z: from.z
	};
	const points = [origin];
	let candidates = targetsOf(world, offence);
	let current = closest(world, candidates, origin, aim, delivery.range);
	let hits = 0;
	let scale = 1;
	let last = origin;
	for (let link = 0; link <= delivery.jumps && current !== null; link += 1) {
		const struck = current;
		points.push({
			x: struck.pos.x,
			z: struck.pos.z
		});
		const toward = normalize({
			x: struck.pos.x - last.x,
			z: struck.pos.z - last.z
		}, {
			x: 0,
			z: 1
		});
		if (applyHit(world, offence, struck, scaledDamage(skill, scale), toward)) hits += 1;
		candidates = candidates.filter((candidate) => candidate !== struck && candidate.alive);
		last = {
			x: struck.pos.x,
			z: struck.pos.z
		};
		scale *= delivery.falloff;
		current = closest(world, candidates, last, last, delivery.jumpRange);
	}
	if (points.length === 1) points.push({
		x: aim.x,
		z: aim.z
	});
	world.events.push({
		type: "chain",
		actorId: offence.sourceId,
		team: offence.team,
		skill,
		points
	});
	return hits;
}
function beamEnd(world, from, direction, range) {
	let reach = 0;
	while (reach < range) {
		const next = Math.min(range, reach + SHAPES.beamProbe);
		const ahead = {
			x: from.x + direction.x * next,
			z: from.z + direction.z * next
		};
		if (isSolid(world.grid, ahead.x, ahead.z) || !sameFloor(world, {
			x: from.x + direction.x * reach,
			z: from.z + direction.z * reach
		}, ahead)) return reach;
		reach = next;
	}
	return reach;
}
function resolveBeam(world, origin, skill, delivery, direction, offence) {
	const from = {
		x: origin.x + direction.x * SHAPES.beamOrigin,
		z: origin.z + direction.z * SHAPES.beamOrigin
	};
	const length = beamEnd(world, from, direction, delivery.range);
	let hits = 0;
	for (const target of targetsOf(world, offence)) {
		const offset = {
			x: target.pos.x - from.x,
			z: target.pos.z - from.z
		};
		const along = dot(offset, direction);
		const across = Math.abs(offset.x * direction.z - offset.z * direction.x);
		if (along < -target.radius || along > length + target.radius || across > delivery.width / 2 + target.radius) continue;
		if (applyHit(world, offence, target, skill, direction)) hits += 1;
	}
	world.events.push({
		type: "beam",
		actorId: offence.sourceId,
		team: offence.team,
		skill,
		from,
		to: {
			x: from.x + direction.x * length,
			z: from.z + direction.z * length
		},
		hits
	});
	return hits;
}
function resolveBlink(world, mover, origin, skill, delivery, target, offence) {
	const from = {
		x: origin.x,
		z: origin.z
	};
	const reached = target !== null && isWalkable(world.grid, target.x, target.z) && lineOfSight(world.grid, from, target);
	const arrival = target !== null && reached ? {
		x: target.x,
		z: target.z
	} : from;
	if (mover !== null) {
		mover.pos.x = arrival.x;
		mover.pos.z = arrival.z;
		followBlink(world, mover, from);
		world.events.push({
			type: "blink",
			actorId: mover.id,
			skill,
			from,
			to: {
				x: arrival.x,
				z: arrival.z
			}
		});
	}
	if (delivery.radius <= 0) return 0;
	let hits = 0;
	for (const struck of targetsOf(world, offence)) {
		const offset = {
			x: struck.pos.x - arrival.x,
			z: struck.pos.z - arrival.z
		};
		if (Math.hypot(offset.x, offset.z) > delivery.radius + struck.radius || !sameFloor(world, arrival, struck.pos)) continue;
		if (applyHit(world, offence, struck, skill, normalize(offset, {
			x: 0,
			z: 1
		}))) hits += 1;
	}
	return hits;
}
// sim/world/areas.ts
var AREAS = {
	pullStop: .6,
	settle: 1e-6,
	facing: {
		x: 0,
		z: 1
	},
	releaseDelay: 0
};
function areaOf(skill) {
	return skill.delivery.type === "area" ? skill.delivery : null;
}
function placeArea(world, offence, skill, at, toward = AREAS.facing, span = null, fork) {
	return openArea(world, offence, skill, at, toward, span, fork)?.area ?? null;
}
function openArea(world, offence, skill, at, toward, span = null, inheritedFork) {
	const delivery = areaOf(skill);
	if (delivery === null) return null;
	for (const replaced of replacedAuras(world, offence.sourceId, skill)) endArea(world, replaced);
	const length = delivery.length > 0 ? span ?? delivery.length : 0;
	const reach = inheritedFork?.trunkLength ?? (length > 0 ? beamEnd(world, at, toward, length) : 0);
	const lane = {
		pos: { ...at },
		toward: { ...toward },
		reach
	};
	const from = launchPoint(world, offence.sourceId, lane.pos);
	const contact = inheritedFork === void 0 ? forkOnContact(world, offence, from, lane, delivery) : void 0;
	const fork = inheritedFork ?? contact?.fork;
	const area = {
		id: world.nextId,
		ownerId: offence.sourceId,
		from,
		skill,
		offence,
		pos: lane.pos,
		toward: lane.toward,
		reach: fork?.trunkLength ?? reach,
		...fork === void 0 ? {} : { fork },
		timeLeft: delivery.duration,
		pulseLeft: delivery.pulse,
		pulses: 0
	};
	world.nextId += 1;
	world.areas.push(area);
	world.events.push({
		type: "area",
		area,
		stage: "start",
		hits: 0
	});
	raiseAura(world, area);
	return {
		area,
		hits: delivery.opening ? pulse(world, area, delivery, contact?.target) : 0
	};
}
function endArea(world, area) {
	world.areas = world.areas.filter((other) => other !== area);
	world.events.push({
		type: "area",
		area,
		stage: "end",
		hits: 0
	});
	dropAura(world, area);
}
function endAreas(world, ownerId) {
	for (const area of world.areas.filter((other) => other.ownerId === ownerId)) endArea(world, area);
}
function laneDistance(lane, pos) {
	return (pos.x - lane.pos.x) * lane.toward.x + (pos.z - lane.pos.z) * lane.toward.z;
}
function laneCovers(lane, width, pos, radius) {
	const along = laneDistance(lane, pos);
	const across = Math.abs((pos.x - lane.pos.x) * lane.toward.z - (pos.z - lane.pos.z) * lane.toward.x);
	return along >= -radius && along <= lane.reach + radius && across <= width + radius;
}
function forkOnContact(world, offence, from, lane, delivery) {
	const spec = delivery.fork;
	if (spec === void 0 || spec.length <= 0 || lane.reach <= 0) return void 0;
	const side = {
		sourceId: offence.sourceId,
		faction: offence.faction,
		from
	};
	let first;
	let nearest = Infinity;
	for (const actor of targetsWhere(world, side, (target) => laneCovers(lane, delivery.radius, target.pos, target.radius))) {
		const along = laneDistance(lane, actor.pos);
		if (along < nearest && sameFloor(world, lane.pos, actor.pos) && canReceiveHit(world, actor)) {
			first = actor;
			nearest = along;
		}
	}
	if (first === void 0) return void 0;
	const trunkLength = Math.max(0, Math.min(lane.reach, nearest));
	const pos = {
		x: lane.pos.x + lane.toward.x * trunkLength,
		z: lane.pos.z + lane.toward.z * trunkLength
	};
	const arms = [];
	for (const degrees of [-spec.degrees, spec.degrees]) {
		const toward = rotate(lane.toward, degrees * DEGREES_TO_RADIANS);
		const reach = beamEnd(world, pos, toward, spec.length);
		if (reach > 0) arms.push({
			pos,
			toward,
			reach
		});
	}
	return {
		target: first,
		fork: {
			trunkLength,
			arms
		}
	};
}
function struckLane(area, delivery, pos, radius) {
	if (laneCovers(area, delivery.radius, pos, radius)) return area;
	return area.fork?.arms.find((lane) => laneCovers(lane, delivery.radius, pos, radius));
}
function areaReach(area, delivery) {
	return delivery.radius * grownBy(delivery, area.pulses);
}
function areaCovers(area, delivery, pos, radius) {
	if (delivery.length === 0) {
		const reach = areaReach(area, delivery) + radius;
		const dx = pos.x - area.pos.x;
		const dz = pos.z - area.pos.z;
		if (Math.abs(dx) > reach || Math.abs(dz) > reach) return false;
		return Math.hypot(dx, dz) <= reach;
	}
	return struckLane(area, delivery, pos, radius) !== void 0;
}
function covers(world, area, delivery, pos, radius) {
	if (area.fork === void 0) return areaCovers(area, delivery, pos, radius) && sameFloor(world, area.pos, pos);
	const lane = struckLane(area, delivery, pos, radius);
	return lane !== void 0 && sameFloor(world, lane.pos, pos);
}
function standsIn(world, area, actor) {
	const delivery = areaOf(area.skill);
	return delivery !== null && covers(world, area, delivery, actor.pos, actor.radius);
}
function timeScaleAt(world, team, pos, radius) {
	let scale = 1;
	for (const area of world.areas) {
		const delivery = areaOf(area.skill);
		if (delivery === null || delivery.slow >= scale || area.offence.team === team || !covers(world, area, delivery, pos, radius)) continue;
		scale = delivery.slow;
	}
	return scale;
}
function timeScaleOf(world, actor) {
	return timeScaleAt(world, actor.kind, actor.pos, actor.radius);
}
function pull(world, area, delivery, dt) {
	if (delivery.pull <= 0) return;
	for (const target of targetsWhere(world, {
		sourceId: area.offence.sourceId,
		faction: area.offence.faction,
		from: area.from
	}, (actor) => covers(world, area, delivery, actor.pos, actor.radius))) {
		if (!covers(world, area, delivery, target.pos, target.radius) || target.action !== null && !isDashing(target) || rollsSteady(target) || target.kind === "monster" && hasStaggerBar(world, target) || sparedPull(world.content.world.recovery, target)) continue;
		const offset = {
			x: area.pos.x - target.pos.x,
			z: area.pos.z - target.pos.z
		};
		const gap = Math.hypot(offset.x, offset.z);
		const step = Math.min(delivery.pull * steadiness(target) * dt, gap - AREAS.pullStop);
		if (step <= 0) continue;
		moveWithCollision(gridFor(world, target), target.pos, offset.x / gap * step, offset.z / gap * step);
		target.motion = "pulled";
	}
}
function stokeShare(delivery, pulses) {
	if (delivery.stoke === null) return 0;
	return stokeHeat(delivery, pulses) / delivery.stoke.max;
}
function grownBy(delivery, pulses) {
	if (delivery.stoke === null || delivery.length > 0) return 1;
	return 1 + delivery.stoke.grow * stokeShare(delivery, pulses);
}
function stokedOffence(area, delivery) {
	if (delivery.stoke === null || area.pulses === 0) return area.offence;
	const heat = stokeHeat(delivery, area.pulses);
	return {
		...area.offence,
		damagePercent: (1 + area.offence.damagePercent) * (1 + heat) - 1
	};
}
function areaAxisPoint(lane, delivery, pos) {
	if (delivery.length === 0) return {
		x: lane.pos.x,
		z: lane.pos.z
	};
	const along = Math.min(lane.reach, Math.max(0, laneDistance(lane, pos)));
	return {
		x: lane.pos.x + lane.toward.x * along,
		z: lane.pos.z + lane.toward.z * along
	};
}
function awayFrom$1(area, delivery, pos) {
	const axis = areaAxisPoint(area, delivery, pos);
	const offset = {
		x: pos.x - axis.x,
		z: pos.z - axis.z
	};
	const gap = Math.hypot(offset.x, offset.z);
	return gap > 0 ? {
		x: offset.x / gap,
		z: offset.z / gap
	} : {
		x: area.toward.x,
		z: area.toward.z
	};
}
function pulse(world, area, delivery, first) {
	const offence = stokedOffence(area, delivery);
	let hits = 0;
	const targets = targetsWhere(world, {
		sourceId: area.offence.sourceId,
		faction: area.offence.faction,
		from: area.from
	}, (actor) => actor !== first && covers(world, area, delivery, actor.pos, actor.radius));
	if (first !== void 0) targets.unshift(first);
	for (const target of targets) {
		if (!covers(world, area, delivery, target.pos, target.radius)) continue;
		const lane = area.fork === void 0 ? area : struckLane(area, delivery, target.pos, target.radius) ?? area;
		const toward = delivery.pushForward ? lane.toward : awayFrom$1(lane, delivery, target.pos);
		if (applyHit(world, offence, target, area.skill, toward)) hits += 1;
	}
	area.pulses += 1;
	world.events.push({
		type: "area",
		area,
		stage: "pulse",
		hits
	});
	return hits;
}
function holdsOpen(owner, area) {
	const action = owner.action;
	return action !== null && action.phase === "channel" && action.skill.id === area.skill.id;
}
function holdsArea(world, owner, skill) {
	if (areaOf(skill)?.hold === void 0) return false;
	return world.areas.some((area) => area.ownerId === owner.id && area.skill.id === skill.id && holdsOpen(owner, area));
}
function releaseArea(world, area, delivery) {
	const hold = delivery.hold;
	if (hold === void 0 || hold.release === null || stokeShare(delivery, area.pulses) < hold.least) return;
	const left = world.content.skills.get(hold.release);
	if (left === void 0) return;
	const burst = widenedSkill(leftBehind$2(world, area.ownerId, area.skill, left), grownBy(delivery, area.pulses));
	const offence = stokedOffence(area, delivery);
	world.echoes.push({
		ownerId: area.ownerId,
		...offence,
		skill: burst,
		origin: {
			x: area.pos.x,
			z: area.pos.z
		},
		direction: {
			x: area.toward.x,
			z: area.toward.z
		},
		target: null,
		follows: false,
		timeLeft: AREAS.releaseDelay
	});
}
function stepArea(world, area, dt) {
	const delivery = areaOf(area.skill);
	if (delivery === null) return false;
	if (delivery.anchor === "caster") {
		const owner = findActor(world, area.ownerId);
		if (owner === null || !owner.alive) {
			world.events.push({
				type: "area",
				area,
				stage: "end",
				hits: 0
			});
			dropAura(world, area);
			return false;
		}
		area.pos.x = owner.pos.x;
		area.pos.z = owner.pos.z;
		if (delivery.hold !== void 0 && !holdsOpen(owner, area)) {
			world.events.push({
				type: "area",
				area,
				stage: "end",
				hits: 0
			});
			dropAura(world, area);
			releaseArea(world, area, delivery);
			return false;
		}
	}
	area.timeLeft -= dt;
	pull(world, area, delivery, dt);
	if (delivery.pulse > 0) {
		area.pulseLeft -= dt;
		while (area.pulseLeft <= AREAS.settle && area.timeLeft - area.pulseLeft > -AREAS.settle) {
			pulse(world, area, delivery);
			area.pulseLeft += delivery.pulse;
		}
	}
	if (area.timeLeft > AREAS.settle) return true;
	world.events.push({
		type: "area",
		area,
		stage: "end",
		hits: 0
	});
	dropAura(world, area);
	return false;
}
function stepAreas(world, dt) {
	world.areas = world.areas.filter((area) => stepArea(world, area, dt));
}
function clearAreas(world) {
	const cleared = world.areas;
	world.areas = [];
	for (const area of cleared) dropAura(world, area);
}
// sim/world/hazards.ts
var WARDEN_MARK = "warden_fault";
var HAZARDS = { fieldGrip: .2 };
function placeHazard(world, offence, skill, at, later = 0) {
	const delivery = skill.delivery;
	if (delivery.type !== "mark" && delivery.type !== "field") return null;
	const delay = (delivery.type === "mark" ? delivery.delay : delivery.duration) + later;
	const hazard = {
		id: world.nextId,
		ownerId: offence.sourceId,
		from: launchPoint(world, offence.sourceId, {
			x: at.x,
			z: at.z
		}),
		team: offence.team,
		faction: offence.faction,
		skill,
		pos: {
			x: at.x,
			z: at.z
		},
		radius: delivery.radius,
		delay,
		damageMin: offence.damageMin,
		damageMax: offence.damageMax,
		damagePercent: offence.damagePercent,
		critChance: offence.critChance,
		critMultiplier: offence.critMultiplier,
		timeLeft: delay
	};
	world.nextId += 1;
	world.hazards.push(hazard);
	world.events.push({
		type: "hazard",
		hazard,
		burst: false,
		hits: 0
	});
	return hazard;
}
function markRow(at, direction, count, spacing) {
	const along = normalize(direction, {
		x: 0,
		z: 1
	});
	const spots = [];
	for (let index = 0; index < count; index += 1) {
		const offset = (index - (count - 1) / 2) * spacing;
		spots.push({
			x: at.x + along.x * offset,
			z: at.z + along.z * offset
		});
	}
	return spots;
}
function placeMarks(world, offence, skill, at, direction) {
	const delivery = skill.delivery;
	if (delivery.type !== "mark") return placeHazard(world, offence, skill, at) === null ? 0 : 1;
	const spots = markRow(at, direction, delivery.count, delivery.spacing);
	spots.forEach((spot, index) => {
		placeHazard(world, offence, skill, spot, index * delivery.step);
	});
	return spots.length;
}
function inside(world, hazard) {
	return targetsWhere(world, {
		sourceId: hazard.ownerId,
		faction: hazard.faction,
		from: hazard.from
	}, (target) => Math.hypot(target.pos.x - hazard.pos.x, target.pos.z - hazard.pos.z) <= hazard.radius + target.radius && sameFloor(world, hazard.pos, target.pos));
}
function slowInside(world, hazard, dt) {
	const delivery = hazard.skill.delivery;
	if (delivery.type !== "field") return;
	for (const target of inside(world, hazard)) if (target.kind === "monster" && delivery.slow === 1) stunMonster(world, target, hasStaggerBar(world, target) ? dt : HAZARDS.fieldGrip);
	else setTempo(target, 1 - delivery.slow, HAZARDS.fieldGrip);
}
function burst(world, hazard) {
	let hits = 0;
	if (hazard.skill.delivery.type === "field") {
		world.events.push({
			type: "hazard",
			hazard,
			burst: true,
			hits
		});
		return;
	}
	for (const target of inside(world, hazard)) {
		const offset = {
			x: target.pos.x - hazard.pos.x,
			z: target.pos.z - hazard.pos.z
		};
		const gap = Math.hypot(offset.x, offset.z);
		const away = gap > 0 ? {
			x: offset.x / gap,
			z: offset.z / gap
		} : {
			x: 0,
			z: 1
		};
		if (applyHit(world, {
			sourceId: hazard.ownerId,
			...hazard
		}, target, hazard.skill, away)) hits += 1;
	}
	world.events.push({
		type: "hazard",
		hazard,
		burst: true,
		hits
	});
}
function deathBursts(world, count) {
	for (let i = 0; i < count; i += 1) {
		const event = world.events[i];
		if (event === void 0 || event.type !== "death" || event.team !== "monster") continue;
		const monster = monsterById(world, event.actorId);
		const skillId = monster?.def.deathSkill ?? null;
		const skill = skillId === null ? void 0 : world.content.skills.get(skillId);
		if (monster !== void 0 && skill !== void 0) placeMarks(world, offenceOf$1(monster), skill, monster.pos, directionOf$1(monster.facing));
	}
}
function stepHazards(world, dt) {
	const due = [];
	world.hazards = world.hazards.filter((hazard) => {
		if (hazard.skill.id === "warden_fault" && (world.runTrial?.wardenId !== hazard.ownerId || world.runTrial.cleared)) return false;
		hazard.timeLeft -= dt * timeScaleAt(world, hazard.team, hazard.pos, hazard.radius);
		slowInside(world, hazard, dt);
		if (hazard.timeLeft > 0) return true;
		due.push(hazard);
		return false;
	});
	for (const hazard of due) burst(world, hazard);
	deathBursts(world, world.events.length);
}
function clearHazards(world) {
	world.hazards = [];
	world.echoes = [];
	world.minions = [];
}
// sim/world/revive.ts
var REVIVE = { corpseWindow: 5.5 };
function raisable(monster, faction, delivery) {
	if (monster.def.behaviour.type === "fixed") return false;
	return delivery.raises === "any" || monster.def.faction === faction;
}
function canPay(caster, delivery) {
	return delivery.cost === 0 || caster.life > Math.ceil(caster.maxLife * delivery.cost);
}
function revivable(world, faction, delivery, origin) {
	return world.monsters.filter((monster) => !monster.alive && !monster.revived && monster.def.boss === null && raisable(monster, faction, delivery) && monster.deadTime < REVIVE.corpseWindow && distance(monster.pos, origin) <= delivery.range).toSorted((a, b) => distance(a.pos, origin) - distance(b.pos, origin)).slice(0, delivery.count);
}
function pay(world, casterId, delivery) {
	if (delivery.cost === 0) return true;
	const caster = world.monsters.find((monster) => monster.id === casterId && monster.alive);
	if (caster === void 0 || !canPay(caster, delivery)) return false;
	caster.life -= Math.ceil(caster.maxLife * delivery.cost);
	return true;
}
function raiseFallen(world, casterId, faction, delivery, origin) {
	const fallen = revivable(world, faction, delivery, origin);
	let raisedCount = 0;
	for (const corpse of fallen) {
		if (!pay(world, casterId, delivery)) break;
		raisedCount += 1;
		world.monsters = world.monsters.filter((monster) => monster !== corpse);
		world.events.push({
			type: "monster_remove",
			monsterId: corpse.id
		});
		const raised = spawnMonster(world, corpse.def, corpse.packId, corpse.pos, {
			summonerId: null,
			scatter: 0,
			revived: true,
			level: corpse.level
		});
		raised.facing = corpse.facing;
		raised.life = Math.max(1, Math.round(raised.maxLife * delivery.lifeShare));
		raised.aggro = true;
		if (corpse.summoned !== void 0) raised.summoned = corpse.summoned;
		world.events.push({
			type: "revive",
			monsterId: raised.id,
			corpseId: corpse.id,
			by: casterId
		});
		world.events.push({
			type: "aggro",
			monsterId: raised.id
		});
	}
	return raisedCount;
}
// sim/world/heal.ts
function isAlly(world, side, target) {
	if (!target.alive || target.kind === "monster" && target.sealed) return false;
	const healer = side.faction === null && target.kind === "player" ? findHero(world, side.sourceId) : null;
	if (healer !== null && target.kind === "player") return healer.party === target.party;
	const from = side.faction ?? "player";
	const toward = sideOf$2(target);
	return from === toward || regardOf(world.content, toward, from) === "friendly" || regardOf(world.content, from, toward) === "friendly";
}
function alliesOf(world, side) {
	return [...world.heroes, ...world.monsters].filter((actor) => isAlly(world, side, actor));
}
function mendAmount(mend, target) {
	return Math.round(mend.flat + mend.lifeShare * target.maxLife);
}
function healActor(world, sourceId, target, amount, skill) {
	if (!target.alive || amount <= 0) return 0;
	const gained = restoreLife(target, amount);
	if (gained > 0) world.events.push({
		type: "heal",
		sourceId,
		targetId: target.id,
		amount: gained,
		wanted: amount,
		skill,
		pos: {
			x: target.pos.x,
			z: target.pos.z
		}
	});
	return gained;
}
function within$1(world, pulse, target) {
	return Math.hypot(target.pos.x - pulse.origin.x, target.pos.z - pulse.origin.z) <= pulse.radius + target.radius && sameFloor(world, pulse.origin, target.pos);
}
function hasWoundedAlly(world, side, pulse) {
	const needsMend = (target) => {
		if (target.id === side.sourceId || target.life >= target.maxLife || !within$1(world, pulse, target) || !isAlly(world, side, target)) return false;
		const amount = mendAmount(pulse.mend, target);
		return amount > 0 && target.maxLife - target.life >= amount;
	};
	return world.monsters.some(needsMend) || world.heroes.some(needsMend);
}
function mendAllies(world, side, pulse) {
	let healed = 0;
	for (const target of alliesOf(world, side)) {
		if (!within$1(world, pulse, target)) continue;
		if (healActor(world, side.sourceId, target, mendAmount(pulse.mend, target), pulse.skill) > 0) healed += 1;
	}
	return healed;
}
// sim/world/channels.ts
function beginChannel(world, actor, action, aim) {
	const press = action.skill.press;
	if (press?.type === "channel" || press?.type === "travel" && action.skill.trail !== null) {
		const last = action.skill.trail?.from === "feet" ? {
			x: actor.pos.x,
			z: actor.pos.z
		} : null;
		world.channels.push({
			actorId: actor.id,
			action,
			aim: {
				x: aim.x,
				z: aim.z
			},
			last,
			piecesDrawn: 0
		});
	}
}
function aimChannel(world, actor, aim) {
	for (const channel of world.channels) {
		if (channel.actorId !== actor.id || channel.action !== actor.action) continue;
		channel.aim = {
			x: aim.x,
			z: aim.z
		};
	}
}
function channelling(world, channel) {
	const actor = findActor(world, channel.actorId);
	return actor !== null && actor.alive && actor.action === channel.action && channel.action.phase !== "recovery";
}
function endChannels(world) {
	if (world.channels.length === 0) return;
	world.channels = world.channels.filter((channel) => {
		if (channelling(world, channel)) return true;
		if (channel.action.skill.press?.type === "channel") world.events.push({
			type: "channel_end",
			actorId: channel.actorId,
			skill: channel.action.skill
		});
		return false;
	});
}
function ownTrail(world, actor, skill) {
	return world.areas.filter((area) => area.ownerId === actor.id && area.skill.id === skill && area.timeLeft > 0);
}
function drawCapacity(world, actor, trail) {
	return trail?.stopAtLimit === true ? trail.limit - ownTrail(world, actor, trail.skill).length : Infinity;
}
function layTrail(world, actor, parent, trail) {
	const left = world.content.skills.get(trail.skill);
	if (left === void 0) return;
	const laid = ownTrail(world, actor, trail.skill);
	if (laid.length >= trail.limit || laid.some((area) => distance(area.pos, actor.pos) < trail.every)) return;
	placeArea(world, offenceOf$1(actor), leftBehind$2(world, actor.id, parent, left), actor.pos);
}
function drawnPoint(world, actor, aim, range) {
	const offset = {
		x: aim.x - actor.pos.x,
		z: aim.z - actor.pos.z
	};
	const gap = Math.hypot(offset.x, offset.z);
	if (gap === 0) return {
		x: actor.pos.x,
		z: actor.pos.z
	};
	const toward = {
		x: offset.x / gap,
		z: offset.z / gap
	};
	const reach = beamEnd(world, actor.pos, toward, Math.min(gap, range));
	return {
		x: actor.pos.x + toward.x * reach,
		z: actor.pos.z + toward.z * reach
	};
}
function burnOutOldest(world, actor, trail) {
	const laid = ownTrail(world, actor, trail.skill);
	const spare = laid.length - trail.limit + 1;
	for (const area of laid.slice(0, Math.max(0, spare))) area.timeLeft = 0;
}
function drawAlong(world, actor, channel, trail, left, point) {
	let last = channel.last;
	if (last === null) {
		channel.last = point;
		return;
	}
	let gap = distance(last, point);
	if (gap < trail.every) return;
	let remaining = trail.stopAtLimit ? Math.min(trail.limit - channel.piecesDrawn, drawCapacity(world, actor, trail)) : Infinity;
	while (gap >= trail.every && remaining > 0) {
		const toward = {
			x: (point.x - last.x) / gap,
			z: (point.z - last.z) / gap
		};
		const clear = beamEnd(world, last, toward, trail.every);
		if (clear < 1e-4) {
			last = point;
			break;
		}
		if (!trail.stopAtLimit) burnOutOldest(world, actor, trail);
		const placed = placeArea(world, offenceOf$1(actor), leftBehind$2(world, actor.id, channel.action.skill, left), last, toward, clear);
		if (placed === null || placed.reach < 1e-4) {
			last = point;
			break;
		}
		const step = placed.reach;
		last = {
			x: last.x + toward.x * step,
			z: last.z + toward.z * step
		};
		channel.piecesDrawn += 1;
		remaining -= 1;
		if (step < trail.every - 1e-4) break;
		gap -= step;
	}
	channel.last = last;
	if (remaining === 0) dropChannel(actor);
}
function stepChannelTrails(world) {
	for (const channel of world.channels) {
		const trail = channel.action.skill.trail;
		if (trail === null || !channelling(world, channel)) continue;
		const actor = findActor(world, channel.actorId);
		if (actor === null) continue;
		const left = world.content.skills.get(trail.skill);
		if (left === void 0) continue;
		switch (trail.from) {
			case "feet":
				if (left.delivery.type === "area" && left.delivery.length > 0) drawAlong(world, actor, channel, trail, left, {
					x: actor.pos.x,
					z: actor.pos.z
				});
				else layTrail(world, actor, channel.action.skill, trail);
				break;
			case "aim": drawAlong(world, actor, channel, trail, left, drawnPoint(world, actor, channel.aim, trail.range));
		}
	}
}
function dropChannel(actor) {
	const action = actor.action;
	if (action === null || action.skill.press?.type !== "channel") return;
	settleTurn(actor, action);
	actor.action = null;
}
// sim/world/flare.ts
var FLARE = {
	ripple: .025,
	first: .02
};
function middleOf(area) {
	return {
		x: area.pos.x + area.toward.x * area.reach / 2,
		z: area.pos.z + area.toward.z * area.reach / 2
	};
}
function flareAreas(world, offence, skill, from) {
	const flare = skill.flare;
	if (flare === null) return 0;
	const left = world.content.skills.get(flare.burst);
	if (left === void 0) return 0;
	const burst = leftBehind$2(world, offence.sourceId, skill, left);
	const lit = world.areas.filter((area) => area.ownerId === offence.sourceId && area.skill.id === flare.areas && area.timeLeft > 0);
	for (const area of lit) {
		const at = middleOf(area);
		world.echoes.push({
			ownerId: offence.sourceId,
			...offence,
			skill: burst,
			origin: at,
			direction: {
				x: area.toward.x,
				z: area.toward.z
			},
			target: null,
			follows: false,
			timeLeft: FLARE.first + distance(from, at) * FLARE.ripple
		});
	}
	return lit.length;
}
// sim/world/flight.ts
var FLIGHT = {
	launch: .35,
	arrive: .4,
	gatherSeconds: .24,
	gatherShare: .3,
	settleSeconds: .34,
	settleShare: .34,
	searches: 26
};
function eased(t) {
	const clamped = Math.min(1, Math.max(0, t));
	return clamped * clamped * (3 - 2 * clamped);
}
function easedSum(t) {
	return t * t * t * (1 - t / 2);
}
function flightPlan(speed, range) {
	const seconds = speed > 0 && range > 0 ? range / speed : 0;
	const gather = Math.min(FLIGHT.gatherSeconds, seconds * FLIGHT.gatherShare);
	const settle = Math.min(FLIGHT.settleSeconds, seconds * FLIGHT.settleShare);
	const full = seconds - (1 - FLIGHT.launch) * gather * .5 - (1 - FLIGHT.arrive) * settle * .5;
	return {
		seconds,
		gather,
		settle,
		cruise: full > 0 ? range / full : speed
	};
}
function flownAt(plan, time) {
	const at = Math.min(plan.seconds, Math.max(0, time));
	const rising = plan.gather > 0 ? Math.min(1, at / plan.gather) : 1;
	const falling = plan.settle > 0 ? Math.max(0, (at - (plan.seconds - plan.settle)) / plan.settle) : 0;
	const held = (1 - FLIGHT.launch) * plan.gather * (rising - easedSum(rising)) + (1 - FLIGHT.arrive) * plan.settle * easedSum(falling);
	return plan.cruise * (at - held);
}
function flownFor(plan, distance) {
	if (distance <= 0) return 0;
	let low = 0;
	let high = plan.seconds;
	for (let search = 0; search < FLIGHT.searches; search += 1) {
		const middle = (low + high) / 2;
		if (flownAt(plan, middle) < distance) low = middle;
		else high = middle;
	}
	return high;
}
function flightReach(age, speed, range) {
	if (age <= 0) return age * speed;
	const plan = flightPlan(speed, range);
	return age > plan.seconds ? range + (age - plan.seconds) * speed : flownAt(plan, age);
}
function flightTravel(delivery, distanceLeft, dt) {
	if (dt <= 0) return 0;
	const plan = flightPlan(delivery.speed, delivery.range);
	const flown = delivery.range - distanceLeft;
	const time = flownFor(plan, flown) + dt;
	if (time >= plan.seconds) return distanceLeft;
	return Math.min(distanceLeft, Math.max(0, flownAt(plan, time) - flown));
}
function flightSpeed(delivery, distanceLeft) {
	const plan = flightPlan(delivery.speed, delivery.range);
	const time = flownFor(plan, delivery.range - distanceLeft);
	const rising = plan.gather > 0 ? FLIGHT.launch + (1 - FLIGHT.launch) * eased(time / plan.gather) : 1;
	const falling = plan.settle > 0 ? 1 - (1 - FLIGHT.arrive) * eased((time - (plan.seconds - plan.settle)) / plan.settle) : 1;
	return plan.cruise * Math.min(rising, falling);
}
// sim/world/volley.ts
var VOLLEY = { fanDegrees: 6 };
function fanned(size) {
	return Array.from({ length: size }, (_, at) => ({
		degrees: (at - (size - 1) / 2) * VOLLEY.fanDegrees,
		shares: true
	}));
}
function volleyBolts(delivery) {
	const count = Math.max(1, Math.round(delivery.count));
	const fan = Math.max(0, Math.round(delivery.fan ?? 0));
	const middle = Math.floor((count - 1) / 2);
	const lanes = Array.from({ length: count }, (_, index) => ({
		degrees: (index - (count - 1) / 2) * delivery.spreadDegrees,
		shares: delivery.oncePerVolley === true
	}));
	if (fan === 0) return lanes;
	const odd = count % 2;
	const own = odd === 1 ? [] : lanes.slice(middle, middle + 1).map((lane) => ({
		degrees: lane.degrees,
		shares: true
	}));
	return [
		...lanes.slice(0, middle),
		...own,
		...fanned(fan + odd),
		...lanes.slice(middle + 1)
	];
}
// sim/world/walls.ts
function sideOf$1(area, pos) {
	return (pos.x - area.pos.x) * area.toward.z - (pos.z - area.pos.z) * area.toward.x;
}
function alongOf(area, pos) {
	return (pos.x - area.pos.x) * area.toward.x + (pos.z - area.pos.z) * area.toward.z;
}
function crossesWall(area, from, to, radius) {
	const before = sideOf$1(area, from);
	const after = sideOf$1(area, to);
	if (before === 0 || Math.sign(before) === Math.sign(after)) return false;
	const share = before / (before - after);
	const along = alongOf(area, {
		x: from.x + (to.x - from.x) * share,
		z: from.z + (to.z - from.z) * share
	});
	return along >= -radius && along <= area.reach + radius;
}
function wallsOf(world) {
	return world.areas.flatMap((area) => {
		const delivery = areaOf(area.skill);
		return delivery !== null && delivery.blocks && area.reach > 0 && area.timeLeft > 0 ? [{
			area,
			delivery
		}] : [];
	});
}
function backFrom(area, from) {
	const side = Math.sign(sideOf$1(area, from));
	return {
		x: area.toward.z * side,
		z: -area.toward.x * side
	};
}
function slamInto(world, wall, actor, from) {
	if (wall.delivery.slam === null) return;
	const slam = world.content.skills.get(wall.delivery.slam);
	if (slam === void 0) return;
	applyHit(world, wall.area.offence, actor, slam, backFrom(wall.area, from));
}
function holdBehindWalls(world, starts) {
	const walls = wallsOf(world);
	if (walls.length === 0) return;
	const actors = [...world.heroes, ...world.monsters];
	for (const actor of actors) {
		const from = starts.get(actor);
		if (from === void 0 || !actor.alive) continue;
		const held = walls.find((wall) => wall.area.offence.team !== actor.kind && crossesWall(wall.area, from, actor.pos, actor.radius));
		if (held === void 0) continue;
		const thrown = actor.knock.x !== 0 || actor.knock.z !== 0;
		actor.pos.x = from.x;
		actor.pos.z = from.z;
		actor.knock.x = 0;
		actor.knock.z = 0;
		if (thrown) slamInto(world, held, actor, from);
	}
}
// sim/world/kindle.ts
var KINDLE = {
	delay: .02,
	sample: .25,
	apart: 3
};
function kindlingOf(world, ownerId) {
	return world.areas.flatMap((area) => {
		const kindle = areaOf(area.skill)?.kindle;
		return kindle !== void 0 && area.ownerId === ownerId && area.reach > 0 && area.timeLeft > 0 ? [{
			area,
			kindle
		}] : [];
	});
}
function erupt(world, wall, at) {
	const burst = world.content.skills.get(wall.kindle.burst);
	if (burst === void 0) return;
	const offence = wall.area.offence;
	world.echoes.push({
		ownerId: offence.sourceId,
		...offence,
		skill: leftBehind$2(world, offence.sourceId, wall.area.skill, burst),
		origin: {
			x: at.x,
			z: at.z
		},
		direction: {
			x: wall.area.toward.x,
			z: wall.area.toward.z
		},
		target: null,
		follows: false,
		timeLeft: KINDLE.delay
	});
}
function nearestOnWall(area, pos) {
	const along = Math.min(area.reach, Math.max(0, (pos.x - area.pos.x) * area.toward.x + (pos.z - area.pos.z) * area.toward.z));
	return {
		x: area.pos.x + area.toward.x * along,
		z: area.pos.z + area.toward.z * along
	};
}
function segmentGap$1(a, b) {
	const samples = Math.max(2, Math.ceil(b.reach / KINDLE.sample) + 1);
	let best = {
		gap: Infinity,
		at: nearestOnWall(a, b.pos)
	};
	for (let index = 0; index < samples; index += 1) {
		const share = b.reach === 0 ? 0 : index / (samples - 1) * b.reach;
		const point = {
			x: b.pos.x + b.toward.x * share,
			z: b.pos.z + b.toward.z * share
		};
		const on = nearestOnWall(a, point);
		const gap = Math.hypot(point.x - on.x, point.z - on.z);
		if (gap < best.gap) best = {
			gap,
			at: on
		};
	}
	return best;
}
function kindleUnder(world, opened) {
	const delivery = areaOf(opened.skill);
	if (delivery === null || delivery.kindle !== void 0) return;
	const erupted = [];
	for (const wall of kindlingOf(world, opened.ownerId)) {
		const wallRadius = areaOf(wall.area.skill)?.radius ?? 0;
		const touch = segmentGap$1(wall.area, opened);
		if (touch.gap > delivery.radius + wallRadius || erupted.some((at) => Math.hypot(at.x - touch.at.x, at.z - touch.at.z) < KINDLE.apart)) continue;
		erupted.push(touch.at);
		erupt(world, wall, touch.at);
	}
}
function kindleCrossing(world, projectile, was) {
	if (projectile.echo) return;
	const radius = projectile.skill.delivery.type === "projectile" ? projectile.skill.delivery.radius : 0;
	if ((projectile.kindledBy ?? []).length > 0) return;
	for (const wall of kindlingOf(world, projectile.ownerId)) {
		if (!crossesWall(wall.area, was, projectile.pos, radius)) continue;
		projectile.kindledBy = [wall.area.id];
		projectile.damagePercent = (1 + projectile.damagePercent) * (1 + wall.kindle.damagePercent) - 1;
		erupt(world, wall, nearestOnWall(wall.area, projectile.pos));
		return;
	}
}
// sim/world/laid-wall.ts
var LAID_WALL = { shortest: .05 };
function ownWalls(world, actor, laidBy) {
	return world.areas.filter((area) => area.ownerId === actor.id && area.laidBy === laidBy && area.timeLeft > 0);
}
function piecesPerWall(trail) {
	return 2 * Math.ceil(trail.span / 2 / trail.every);
}
function makeRoom(world, actor, skill, trail) {
	const laid = ownWalls(world, actor, skill.id);
	const spare = laid.length + piecesPerWall(trail) - trail.limit;
	for (const area of laid.slice(0, Math.max(0, spare))) area.timeLeft = 0;
}
function layHalf(world, actor, laidBy, piece, centre, toward, trail) {
	let at = {
		x: centre.x,
		z: centre.z
	};
	let left = trail.span / 2;
	while (left > LAID_WALL.shortest) {
		const clear = beamEnd(world, at, toward, Math.min(trail.every, left));
		if (clear < LAID_WALL.shortest) return;
		const placed = placeArea(world, offenceOf$1(actor), piece, at, toward, clear);
		if (placed === null || placed.reach < LAID_WALL.shortest) return;
		placed.laidBy = laidBy;
		at = {
			x: at.x + toward.x * placed.reach,
			z: at.z + toward.z * placed.reach
		};
		left -= placed.reach;
		if (placed.reach < Math.min(trail.every, left + placed.reach) - LAID_WALL.shortest) return;
	}
}
function wallCentre(world, actor, aim, forward, range) {
	const wanted = Math.min(range, Math.hypot(aim.x - actor.pos.x, aim.z - actor.pos.z));
	const reached = {
		x: actor.pos.x + forward.x * wanted,
		z: actor.pos.z + forward.z * wanted
	};
	if (!isSolid(world.grid, reached.x, reached.z) && sameFloor(world, actor.pos, reached)) return reached;
	const clear = beamEnd(world, actor.pos, forward, wanted);
	return {
		x: actor.pos.x + forward.x * clear,
		z: actor.pos.z + forward.z * clear
	};
}
function layWallAcross(world, actor, skill, centre, aim) {
	const trail = skill.trail;
	if (trail?.from !== "across") return;
	const left = world.content.skills.get(trail.skill);
	if (left === void 0) return;
	const piece = leftBehind$2(world, actor.id, skill, left);
	const gap = Math.hypot(aim.x, aim.z);
	const forward = gap > 0 ? {
		x: aim.x / gap,
		z: aim.z / gap
	} : {
		x: 0,
		z: 1
	};
	const middle = wallCentre(world, actor, centre, forward, trail.range);
	makeRoom(world, actor, skill, trail);
	layHalf(world, actor, skill.id, piece, middle, {
		x: -forward.z,
		z: forward.x
	}, trail);
	layHalf(world, actor, skill.id, piece, middle, {
		x: forward.z,
		z: -forward.x
	}, trail);
}
// sim/world/pivot.ts
var TURNING = {
	monsterRate: 10,
	castCone: .25,
	still: 1e-6
};
var FACES_AIM = {
	arc: true,
	projectile: true,
	mark: true,
	field: true,
	chain: true,
	area: true,
	beam: true,
	nova: false,
	dash: false,
	revive: false,
	blink: false,
	summon: false
};
function facesAim(delivery) {
	return FACES_AIM[delivery.type];
}
function turnRateOf(world, actor) {
	return actor.kind === "player" ? world.content.player.turnRate : TURNING.monsterRate;
}
function strikeTurnRateOf(world, actor) {
	return actor.kind === "player" ? world.content.player.strikeTurnRate : TURNING.monsterRate;
}
function needsPivot(actor, skill, direction) {
	if (actor.kind === "player" && skill.delivery.type === "area" && skill.delivery.anchor === "caster") return false;
	if (!facesAim(skill.delivery) || Math.hypot(direction.x, direction.z) <= TURNING.still) return false;
	return Math.abs(angleBetween(actor.facing, facingOf(direction))) > TURNING.castCone;
}
function turnInPlace(world, actor, direction, dt, rate = turnRateOf(world, actor)) {
	if (Math.hypot(direction.x, direction.z) <= TURNING.still) return;
	actor.facing = turnToward(actor.facing, facingOf(direction), rate * dt);
}
// sim/world/skills.ts
var SKILLS = {
	projectileOrigin: .9,
	projectileStep: .3,
	leapProbe: .2
};
function blockedReason(actor, skill) {
	if ((actor.cooldowns[skill.id] ?? 0) > 0) return "on_cooldown";
	if (actor.kind === "player" && actor.mana < skill.manaCost) return "no_mana";
	return null;
}
function readyToRepeat(player, skill) {
	if (skill === void 0 || skill === null || skill.press !== null) return false;
	if (blockedReason(player, skill) !== null) return false;
	if (player.action === null) return isEmpty(player.buffered);
	return isDodge(player.action.skill) && !isDodge(skill) && player.buffered.skill === null && player.buffered.dodge === null;
}
function comboHits(actor, skill) {
	const chain = actor.combo;
	if (skill.combo === null || chain === null || chain.skill !== skill.id || chain.timeLeft <= 0) return 0;
	return chain.hits > skill.combo.steps.length ? 0 : chain.hits;
}
function chainedSkill(actor, skill) {
	const step = skill.combo?.steps[comboHits(actor, skill) - 1];
	return step === void 0 ? skill : stepSkill(skill, step);
}
function bodySized(actor, skill) {
	if (actor.kind !== "monster" || skill.delivery.type !== "arc") return skill;
	return widenedSkill(skill, rankSize(actor.def));
}
function stepSkill(skill, step) {
	return {
		...widenedSkill(skill, step.areaScale),
		animation: step.animation,
		windup: step.windup,
		recovery: step.recovery,
		damage: {
			...skill.damage,
			weaponPercent: skill.damage.weaponPercent * step.damageScale,
			flatMin: skill.damage.flatMin * step.damageScale,
			flatMax: skill.damage.flatMax * step.damageScale
		},
		knockback: skill.knockback * step.knockbackScale,
		stagger: step.stagger,
		shake: step.shake,
		hitStop: step.hitStop
	};
}
function areaStart(delivery, origin, direction, target) {
	if (delivery.anchor === "caster") return origin;
	if (delivery.length > 0) return {
		x: origin.x + direction.x * delivery.range,
		z: origin.z + direction.z * delivery.range
	};
	return target ?? origin;
}
function aimedRange(delivery) {
	switch (delivery.type) {
		case "mark":
		case "field":
		case "chain":
		case "blink": return delivery.range;
		case "area": return delivery.anchor === "ground" && delivery.length === 0 ? delivery.range : null;
		case "arc":
		case "nova":
		case "projectile":
		case "dash":
		case "beam":
		case "revive":
		case "summon": return null;
	}
	return null;
}
function aimedReach(skill) {
	return skill.trail?.from === "across" ? skill.trail.range : aimedRange(skill.delivery);
}
function reachOf(skill, leap, wanted) {
	if (leap !== null) return Math.min(leap.distance, Math.max(0, wanted - leap.stopShort));
	return Math.min(aimedReach(skill) ?? 0, wanted);
}
function walksTo(skill) {
	return skill.leap !== null || skill.delivery.type === "blink" || skill.delivery.type === "area";
}
function payCost(actor, skill, scale = 1) {
	if (actor.kind !== "player") return true;
	if (actor.mana < skill.manaCost * scale) return false;
	actor.mana -= skill.manaCost * scale;
	return true;
}
function isHeld(actor, action) {
	return actor.kind === "player" && action.slot !== null && actor.held.includes(action.slot);
}
function stillCharging(actor, action) {
	const hold = action.skill.press;
	return hold?.type === "charge" && action.elapsed < hold.max && isHeld(actor, action);
}
function chargeOf(action) {
	const hold = action.skill.press;
	if (hold?.type !== "charge") return 0;
	return Math.min(1, action.elapsed / hold.max);
}
function chargedSkill(skill, charge) {
	const hold = skill.press;
	if (hold?.type !== "charge" || charge <= 0) return skill;
	const power = 1 + (hold.damageScale - 1) * charge;
	const weight = Math.sqrt(power);
	return {
		...widenedSkill(skill, 1 + (hold.areaScale - 1) * charge),
		damage: {
			...skill.damage,
			weaponPercent: skill.damage.weaponPercent * power,
			flatMin: skill.damage.flatMin * power,
			flatMax: skill.damage.flatMax * power
		},
		knockback: skill.knockback * weight,
		stagger: skill.stagger * weight,
		shake: skill.shake * weight,
		hitStop: skill.hitStop * weight
	};
}
function clearReach(world, actor, aim, wanted) {
	let reach = 0;
	while (reach < wanted) {
		const next = Math.min(wanted, reach + SKILLS.leapProbe);
		if (!isWalkable(gridFor(world, actor), actor.pos.x + aim.x * next, actor.pos.z + aim.z * next)) return reach;
		reach = next;
	}
	return reach;
}
function monsterAttackRate(world, monster) {
	const trial = world.runTrial;
	if (trial === null) return 1;
	const depths = world.content.runTable.depths;
	let speed = 1;
	for (const id of monster.def.mods) speed = Math.max(speed, world.content.monsterMods.get(id)?.speedScale ?? 1);
	return Math.min(depths.maxRecoveryRate, speed * (1 + (trial.depth - 1) * depths.recoveryPerDepth));
}
function startSkill(world, actor, requested, direction, slot = null) {
	if (drawCapacity(world, actor, requested.trail) <= 0) {
		actor.pivot = null;
		if (actor === world.player) world.events.push({
			type: "notice",
			reason: "wall_full"
		});
		return;
	}
	if (!(actor.kind === "player" && (recoveringFromDodge(actor.action) || requested.press?.type === "travel" || requested.press?.type === "channel" && requested.press.strafe === true)) && needsPivot(actor, requested, direction)) {
		actor.pivot = {
			skill: requested,
			at: {
				x: actor.pos.x + direction.x,
				z: actor.pos.z + direction.z
			},
			slot
		};
		return;
	}
	actor.pivot = null;
	const hits = comboHits(actor, requested);
	const skill = bodySized(actor, chainedSkill(actor, requested));
	const speed = actor.kind === "player" && skill.scalesWithAttackSpeed ? effectiveAttackSpeed(actor.stats) : 1;
	const aim = normalize(direction, directionOf$1(actor.facing));
	const windup = skill.delivery.type === "dash" ? skill.delivery.duration : skill.windup / speed;
	const rate = actor.kind === "monster" ? monsterAttackRate(world, actor) : 1;
	const recovery = skill.recovery / (speed * rate);
	payCost(actor, skill);
	actor.cooldowns[skill.id] = skill.cooldown / rate;
	actor.facing = facingOf(aim);
	actor.moving = false;
	const planned = reachOf(skill, skill.leap, Math.hypot(direction.x, direction.z));
	const reach = walksTo(skill) ? clearReach(world, actor, aim, planned) : planned;
	const target = skill.leap !== null || aimedReach(skill) !== null ? {
		x: actor.pos.x + aim.x * reach,
		z: actor.pos.z + aim.z * reach
	} : null;
	const travelSpeed = skill.leap === null ? 0 : reach / Math.min(windup, skill.leap.airTime);
	const goal = glidesWith(skill.press) ? {
		x: actor.pos.x + direction.x,
		z: actor.pos.z + direction.z
	} : null;
	if (actor.kind === "monster") braceThrough(actor, windup);
	const action = {
		skill,
		phase: "windup",
		timeLeft: windup,
		windup,
		recovery,
		direction: aim,
		target,
		travelSpeed,
		travelLeft: skill.leap === null ? 0 : reach,
		slot,
		elapsed: 0,
		goal,
		turned: 0,
		steeredAt: 0
	};
	if (skill.press?.type === "travel") {
		action.phase = "channel";
		action.timeLeft = skill.press.max;
	}
	actor.action = action;
	actor.combo = requested.combo === null ? null : {
		skill: requested.id,
		hits: hits + 1,
		timeLeft: windup + recovery + requested.combo.window
	};
	endChannels(world);
	world.events.push({
		type: "skill_start",
		actorId: actor.id,
		skill,
		direction: aim,
		windup,
		recovery
	});
	beginChannel(world, actor, action, {
		x: actor.pos.x + direction.x,
		z: actor.pos.z + direction.z
	});
}
var VOLLEY_SCATTER = (Math.sqrt(5) - 1) / 2;
function volleyOrder(count, interval) {
	const scatter = (index) => interval > 0 ? index * VOLLEY_SCATTER % 1 : index;
	return Array.from({ length: count }, (_, index) => index).toSorted((a, b) => scatter(a) - scatter(b));
}
function launch(world, projectile) {
	world.projectiles.push(projectile);
	world.events.push({
		type: "projectile_spawn",
		projectile
	});
}
function spawnProjectiles(world, origin, skill, delivery, direction, offence, echo) {
	const bolts = volleyBolts(delivery);
	const primary = Math.floor((bolts.length - 1) / 2);
	const side = sharedSkill(skill, delivery.sideDamageShare ?? 1);
	const sharedHits = [];
	volleyOrder(bolts.length, delivery.interval).forEach((index, rank) => {
		const bolt = bolts[index];
		if (bolt === void 0) return;
		const aim = rotate(direction, bolt.degrees * DEGREES_TO_RADIANS);
		const start = offence.companion === void 0 ? SKILLS.projectileOrigin : 0;
		const projectile = {
			...offence.companion === void 0 ? {} : { companionId: offence.companion.id },
			id: world.nextId,
			ownerId: offence.sourceId,
			from: {
				x: origin.x,
				z: origin.z
			},
			team: offence.team,
			faction: offence.faction,
			skill: bolt.shares || index === primary ? skill : side,
			damageMin: offence.damageMin,
			damageMax: offence.damageMax,
			damagePercent: offence.damagePercent,
			critChance: offence.critChance,
			critMultiplier: offence.critMultiplier,
			pos: {
				x: origin.x + aim.x * start,
				z: origin.z + aim.z * start
			},
			direction: aim,
			distanceLeft: delivery.range,
			pierceLeft: delivery.pierce,
			hitIds: bolt.shares ? sharedHits : [],
			echo
		};
		world.nextId += 1;
		const wait = rank * delivery.interval;
		if (wait > 0) world.shots.push({
			projectile,
			timeLeft: wait
		});
		else launch(world, projectile);
	});
}
function strike$1(world, impact) {
	const { offence, skill, origin, direction } = impact;
	let hits = 0;
	const delivery = skill.delivery;
	switch (delivery.type) {
		case "arc": {
			const minDot = Math.cos(delivery.arcDegrees / 2 * DEGREES_TO_RADIANS);
			const near = (target) => !(Math.hypot(target.pos.x - origin.x, target.pos.z - origin.z) > delivery.reach + target.radius) && sameFloor(world, origin, target.pos);
			for (const target of targetsWhere(world, offence, near)) {
				const offset = {
					x: target.pos.x - origin.x,
					z: target.pos.z - origin.z
				};
				const gap = Math.hypot(offset.x, offset.z);
				if (gap > delivery.reach + target.radius || !sameFloor(world, origin, target.pos)) continue;
				const toward = normalize(offset, direction);
				if (gap > target.radius && dot(toward, direction) < minDot) continue;
				if (applyHit(world, offence, target, skill, toward)) hits += 1;
			}
			return hits;
		}
		case "nova": {
			if (delivery.side === "allies") return skill.mend === null ? 0 : mendAllies(world, offence, {
				skill,
				mend: skill.mend,
				origin,
				radius: delivery.radius
			});
			const near = (target) => !(Math.hypot(target.pos.x - origin.x, target.pos.z - origin.z) > delivery.radius + target.radius) && sameFloor(world, origin, target.pos);
			for (const target of targetsWhere(world, offence, near)) {
				const offset = {
					x: target.pos.x - origin.x,
					z: target.pos.z - origin.z
				};
				if (Math.hypot(offset.x, offset.z) > delivery.radius + target.radius || !sameFloor(world, origin, target.pos)) continue;
				if (applyHit(world, offence, target, skill, normalize(offset, direction))) hits += 1;
			}
			return hits;
		}
		case "projectile":
			spawnProjectiles(world, origin, skill, delivery, direction, offence, impact.echo);
			return 0;
		case "dash": return 0;
		case "mark":
			placeMarks(world, offence, skill, impact.target ?? origin, direction);
			return 0;
		case "field":
			placeHazard(world, offence, skill, impact.target ?? origin);
			return 0;
		case "revive": return offence.faction === null ? 0 : raiseFallen(world, offence.sourceId, offence.faction, delivery, origin);
		case "area": {
			const opened = openArea(world, offence, skill, areaStart(delivery, origin, direction, impact.target), direction);
			if (opened !== null && delivery.opening) kindleUnder(world, opened.area);
			leave(world, impact, opened?.area.fork);
			return delivery.pushForward ? opened?.hits ?? 0 : 0;
		}
		case "chain": return resolveChain(world, origin, skill, delivery, impact.target ?? origin, offence);
		case "beam": return resolveBeam(world, origin, skill, delivery, direction, offence);
		case "blink": return resolveBlink(world, impact.actor, origin, skill, delivery, impact.target, offence);
		case "summon": return callMinions(world, offence, skill, delivery, origin);
	}
	return hits;
}
function leave(world, impact, fork) {
	if (impact.echo || impact.skill.leaves === null) return;
	const left = world.content.skills.get(impact.skill.leaves);
	if (left === void 0) return;
	const parent = impact.skill.delivery;
	const at = parent.type === "area" && parent.length > 0 ? areaStart(parent, impact.origin, impact.direction, impact.target) : impact.origin;
	placeArea(world, impact.offence, leftBehind$2(world, impact.offence.sourceId, impact.skill, left), at, impact.direction, null, fork);
}
function resolve(world, impact, team) {
	const hits = strike$1(world, impact);
	if (impact.skill.delivery.type !== "area") leave(world, impact);
	const { offence, skill, origin, direction, target } = impact;
	world.events.push({
		type: "skill_impact",
		actorId: offence.sourceId,
		team,
		skill,
		origin: {
			x: origin.x,
			z: origin.z
		},
		direction: {
			x: direction.x,
			z: direction.z
		},
		hits,
		echo: impact.echo,
		...impact.fromPulse === true ? { fromPulse: true } : {}
	});
	if (impact.echo) return hits;
	const aimed = target === null ? null : {
		x: target.x,
		z: target.z
	};
	for (const follow of skill.followUps) world.echoes.push({
		ownerId: offence.sourceId,
		...offence,
		skill: followedSkill(skill, follow.share),
		origin: {
			x: origin.x,
			z: origin.z
		},
		direction: {
			x: direction.x,
			z: direction.z
		},
		target: aimed,
		timeLeft: follow.delay,
		follows: true
	});
	if (skill.echo <= 0) return hits;
	const turned = skill.echoTurn === 0 ? {
		x: direction.x,
		z: direction.z
	} : rotate(direction, skill.echoTurn * DEGREES_TO_RADIANS);
	world.echoes.push({
		ownerId: offence.sourceId,
		...offence,
		skill: echoedSkill(skill),
		origin: {
			x: origin.x,
			z: origin.z
		},
		direction: turned,
		target: aimed,
		timeLeft: skill.echo,
		follows: false
	});
	return hits;
}
function strikeFrom(world, offence, skill, origin, direction, target) {
	return resolve(world, {
		actor: null,
		offence,
		skill,
		origin,
		direction,
		target,
		echo: true
	}, offence.team);
}
function sharedSkill(skill, share) {
	if (share >= 1) return skill;
	return {
		...skill,
		damage: {
			...skill.damage,
			weaponPercent: skill.damage.weaponPercent * share,
			flatMin: skill.damage.flatMin * share,
			flatMax: skill.damage.flatMax * share
		}
	};
}
function followedSkill(skill, share) {
	return {
		...sharedSkill(skill, share),
		shake: skill.shake * share,
		hitStop: skill.hitStop * share
	};
}
function echoedSkill(skill) {
	return sharedSkill(skill, skill.echoShare);
}
function echoOrigin(world, echo) {
	const owner = echo.follows ? findActor(world, echo.ownerId) : null;
	return owner === null || !owner.alive ? {
		x: echo.origin.x,
		z: echo.origin.z
	} : {
		x: owner.pos.x,
		z: owner.pos.z
	};
}
function spunSkill(actor, skill) {
	if (skill.momentum === null) return skill;
	return widenedSkill(skill, momentumStep(skill.momentum, momentumOf(actor, skill)).reach);
}
function channelInterval(actor, skill, interval) {
	return interval / ((actor.kind === "player" && skill.scalesWithAttackSpeed ? effectiveAttackSpeed(actor.stats) : 1) * (skill.momentum === null ? 1 : momentumStep(skill.momentum, momentumOf(actor, skill)).turn));
}
function turnRate(actor, action) {
	const press = action.skill.press;
	if (press?.type !== "channel" || !glidesWith(press) || action.phase === "recovery") return 0;
	const full = MOMENTUM.fullTurn / channelInterval(actor, action.skill, press.interval);
	if (action.phase === "channel" || action.windup <= 0) return full;
	return full * Math.min(1, Math.max(0, 1 - action.timeLeft / action.windup));
}
function resolveImpact(world, actor, action, skill, scale = 1) {
	const before = actor.kind === "player" ? actor.kills : 0;
	const hits = resolve(world, {
		actor,
		offence: offenceOf$1(actor),
		skill: spendMomentum(actor, spunSkill(actor, skill)),
		origin: actor.pos,
		direction: action.direction,
		target: action.target,
		echo: false
	}, teamOf(actor));
	layWallAcross(world, actor, skill, action.target ?? actor.pos, action.direction);
	flareAreas(world, offenceOf$1(actor), skill, actor.pos);
	feedMomentum(world, actor, skill, hits, actor.kind === "player" && actor.kills > before, scale);
}
function stepEchoes(world, dt) {
	const due = [];
	world.echoes = world.echoes.filter((echo) => {
		echo.timeLeft -= dt;
		if (echo.timeLeft > 0) return true;
		due.push(echo);
		return false;
	});
	for (const echo of due) {
		const origin = echoOrigin(world, echo);
		resolve(world, {
			actor: null,
			offence: {
				sourceId: echo.ownerId,
				team: echo.team,
				faction: echo.faction,
				damageMin: echo.damageMin,
				damageMax: echo.damageMax,
				damagePercent: echo.damagePercent,
				critChance: echo.critChance,
				critMultiplier: echo.critMultiplier,
				from: origin
			},
			skill: echo.skill,
			origin,
			direction: echo.direction,
			target: echo.target,
			echo: true,
			...echo.fromPulse === true ? { fromPulse: true } : {}
		}, echo.team);
	}
}
function landsAt(world, actor, target) {
	return target !== null && isWalkable(gridFor(world, actor), target.x, target.z) && canReach(world, actor.pos, target);
}
function fly(world, actor, action, step) {
	const target = action.target;
	if (!landsAt(world, actor, target)) {
		moveWithCollision(gridFor(world, actor), actor.pos, action.direction.x * step, action.direction.z * step);
		return;
	}
	const share = Math.min(1, step / action.travelLeft);
	actor.pos.x += (target.x - actor.pos.x) * share;
	actor.pos.z += (target.z - actor.pos.z) * share;
}
function land(world, actor, action) {
	const target = action.target;
	if (!landsAt(world, actor, target)) return;
	actor.pos.x = target.x;
	actor.pos.z = target.z;
	actor.motion = "lunge";
	action.travelLeft = 0;
}
function stepChannel(world, actor, action) {
	const hold = action.skill.press;
	if (hold?.type !== "channel" || !isHeld(actor, action) || action.elapsed >= hold.max) {
		toRecovery(actor, action);
		return;
	}
	while (action.timeLeft <= 0) {
		const interval = channelInterval(actor, action.skill, hold.interval);
		const scale = action.skill.momentum?.timedRegenLimit === void 0 ? 1 : interval / hold.interval;
		if (!payCost(actor, action.skill, scale)) {
			world.events.push({
				type: "notice",
				reason: "no_mana"
			});
			toRecovery(actor, action);
			return;
		}
		action.timeLeft += interval;
		const current = actor.kind === "player" && action.slot !== null ? actor.skills[action.slot] : null;
		const pulse = action.skill.damage.dpsFalloff !== void 0 && current?.form === action.skill.form ? {
			...action.skill,
			damage: current.damage
		} : action.skill;
		if (!holdsArea(world, actor, pulse)) resolveImpact(world, actor, action, pulse, scale);
		if (actor.kind === "player" && firePowers(world, actor, {
			on: "pulse",
			skill: pulse,
			target: null,
			at: actor.pos
		})) refreshPowers(world, actor);
	}
}
function finishWindup(world, actor, action) {
	actor.interrupts = 0;
	const from = {
		x: actor.pos.x,
		z: actor.pos.z
	};
	if (action.travelSpeed > 0) land(world, actor, action);
	const hold = action.skill.press;
	const skill = chargedSkill(action.skill, chargeOf(action));
	if (hold?.type === "channel" && isHeld(actor, action)) {
		action.phase = "channel";
		action.timeLeft = Math.max(0, action.timeLeft) + channelInterval(actor, action.skill, hold.interval);
		action.elapsed = 0;
		action.steeredAt = 0;
	} else {
		settleTurn(actor, action);
		action.phase = "recovery";
		action.timeLeft += action.recovery;
	}
	resolveImpact(world, actor, action, skill);
	const at = skill.delivery.type === "blink" ? actor.pos : from;
	if (actor.kind === "player" && firePowers(world, actor, {
		on: "use",
		skill: action.skill,
		target: null,
		at
	})) refreshPowers(world, actor);
}
function stepPivot(world, actor, dt) {
	const pivot = actor.pivot;
	if (pivot === null) return;
	if (!actor.alive || actor.action !== null || actor.stagger > 0) {
		actor.pivot = null;
		return;
	}
	const direction = {
		x: pivot.at.x - actor.pos.x,
		z: pivot.at.z - actor.pos.z
	};
	turnInPlace(world, actor, direction, dt, strikeTurnRateOf(world, actor));
	if (needsPivot(actor, pivot.skill, direction)) return;
	actor.pivot = null;
	if (blockedReason(actor, pivot.skill) === null) startSkill(world, actor, pivot.skill, direction, pivot.slot);
}
function endTravel(world, actor, action) {
	if (actor.action === action) actor.action = null;
	const press = action.skill.press;
	if (press?.type !== "travel" || press.land === null || !actor.alive) return;
	const landing = world.content.skills.get(press.land);
	if (landing === void 0) return;
	resolveImpact(world, actor, action, leftBehind$2(world, actor.id, action.skill, landing));
}
function stepAction(world, actor, dt) {
	const action = actor.action;
	if (action === null) return;
	if (action.skill.press?.type === "travel") {
		action.elapsed += dt;
		action.timeLeft -= dt;
		if (action.timeLeft <= 0) endTravel(world, actor, action);
		else if (!isHeld(actor, action)) actor.action = null;
		return;
	}
	const passing = passesThrough(actor);
	stepDash(gridFor(world, actor), actor, action, dt);
	action.timeLeft -= dt;
	action.elapsed += dt;
	action.turned = (action.turned + turnRate(actor, action) * dt) % MOMENTUM.fullTurn;
	if (action.phase === "windup" && action.travelLeft > 0 && action.timeLeft < action.travelLeft / action.travelSpeed + dt) {
		const step = Math.min(action.travelLeft, action.travelSpeed * dt);
		fly(world, actor, action, step);
		actor.motion = "lunge";
		action.travelLeft -= step;
	}
	if (action.phase === "windup" && action.timeLeft <= 0) {
		if (stillCharging(actor, action)) action.timeLeft = 0;
		else finishWindup(world, actor, action);
	}
	if (actor.action === action && action.phase === "channel") stepChannel(world, actor, action);
	if (actor.action === action && action.phase === "recovery" && action.timeLeft <= 0) actor.action = null;
	if (passing && !passesThrough(actor)) settleClear(world, actor, action.direction);
}
function settleClear(world, actor, heading) {
	const crowd = [world.player, ...world.monsters].filter((other) => other !== actor && other.alive);
	const spot = clearSpot(gridFor(world, actor), actor.pos, heading, actor.radius, crowd);
	if (spot === null) return;
	actor.pos.x = spot.x;
	actor.pos.z = spot.z;
}
function steerAction(world, actor, aim) {
	const action = actor.action;
	if (action === null || action.skill.press === null || action.phase === "recovery") return;
	const offset = {
		x: aim.x - actor.pos.x,
		z: aim.z - actor.pos.z
	};
	const wanted = facingOf(normalize(offset, action.direction));
	const turned = turnToward(facingOf(action.direction), wanted, turnRateOf(world, actor) * Math.max(0, action.elapsed - action.steeredAt));
	action.steeredAt = action.elapsed;
	const toward = directionOf$1(turned);
	action.direction = toward;
	actor.facing = turned;
	if (glidesWith(action.skill.press)) action.goal = {
		x: aim.x,
		z: aim.z
	};
	aimChannel(world, actor, aim);
	if (action.target === null || action.skill.leap !== null) return;
	const planned = reachOf(action.skill, null, Math.hypot(offset.x, offset.z));
	const reach = walksTo(action.skill) ? clearReach(world, actor, toward, planned) : planned;
	action.target = {
		x: actor.pos.x + toward.x * reach,
		z: actor.pos.z + toward.z * reach
	};
}
var HIT_SET_FROM = 8;
var HIT_SETS = /* @__PURE__ */ new WeakMap();
function alreadyHit(hitIds, id) {
	if (hitIds.length < HIT_SET_FROM) return hitIds.includes(id);
	let seen = HIT_SETS.get(hitIds);
	if (seen === void 0 || seen.size !== hitIds.length) {
		seen = new Set(hitIds);
		HIT_SETS.set(hitIds, seen);
	}
	return seen.has(id);
}
function markHit(hitIds, id) {
	hitIds.push(id);
	const seen = HIT_SETS.get(hitIds);
	if (seen !== void 0) seen.add(id);
}
function stepProjectile(world, projectile, dt) {
	const delivery = projectile.skill.delivery;
	if (delivery.type !== "projectile") return false;
	let travel = flightTravel(delivery, projectile.distanceLeft, dt * timeScaleAt(world, projectile.team, projectile.pos, delivery.radius));
	while (travel > 0) {
		const step = Math.min(travel, SKILLS.projectileStep);
		const was = {
			x: projectile.pos.x,
			z: projectile.pos.z
		};
		travel -= step;
		projectile.pos.x += projectile.direction.x * step;
		projectile.pos.z += projectile.direction.z * step;
		projectile.distanceLeft -= step;
		kindleCrossing(world, projectile, was);
		if (isSolid(world.grid, projectile.pos.x, projectile.pos.z) || !sameFloor(world, was, projectile.pos)) {
			world.events.push({
				type: "projectile_end",
				id: projectile.id,
				pos: { ...projectile.pos },
				hit: true,
				skill: projectile.skill
			});
			return false;
		}
		const near = (target) => !alreadyHit(projectile.hitIds, target.id) && !(Math.hypot(target.pos.x - projectile.pos.x, target.pos.z - projectile.pos.z) > delivery.radius + target.radius);
		for (const target of targetsWhere(world, {
			sourceId: projectile.ownerId,
			faction: projectile.faction,
			from: projectile.from
		}, near)) {
			if (alreadyHit(projectile.hitIds, target.id)) continue;
			if (Math.hypot(target.pos.x - projectile.pos.x, target.pos.z - projectile.pos.z) > delivery.radius + target.radius) continue;
			markHit(projectile.hitIds, target.id);
			const companion = projectile.companionId === void 0 ? void 0 : findHero(world, projectile.ownerId)?.company.find((member) => member.id === projectile.companionId);
			const hurt = applyHit(world, {
				sourceId: projectile.ownerId,
				...projectile,
				...companion === void 0 ? {} : { companion }
			}, target, projectile.skill, projectile.direction);
			projectile.pierceLeft -= 1;
			if (projectile.pierceLeft < 0) {
				world.events.push({
					type: "projectile_end",
					id: projectile.id,
					pos: { ...projectile.pos },
					hit: true,
					hurt,
					skill: projectile.skill
				});
				return false;
			}
		}
	}
	if (projectile.distanceLeft <= 0) {
		world.events.push({
			type: "projectile_end",
			id: projectile.id,
			pos: { ...projectile.pos },
			hit: false,
			skill: projectile.skill
		});
		return false;
	}
	return true;
}
function launchDue(world, dt) {
	const due = [];
	world.shots = world.shots.filter((shot) => {
		shot.timeLeft -= dt;
		if (shot.timeLeft > 0) return true;
		due.push(shot);
		return false;
	});
	for (const shot of due) {
		launch(world, shot.projectile);
		if (!stepProjectile(world, shot.projectile, Math.min(dt, -shot.timeLeft))) world.projectiles = world.projectiles.filter((projectile) => projectile !== shot.projectile);
	}
}
function stepProjectiles(world, dt) {
	world.projectiles = world.projectiles.filter((projectile) => stepProjectile(world, projectile, dt));
	launchDue(world, dt);
}
function clearProjectiles(world) {
	for (const projectile of world.projectiles) world.events.push({
		type: "projectile_end",
		id: projectile.id,
		pos: { ...projectile.pos },
		hit: false,
		skill: projectile.skill
	});
	world.projectiles = [];
	world.shots = [];
}
// sim/world/clock-beams.ts
function stepClock(world, clock, dt) {
	if (clock.summonerId === null || clock.def.id !== world.content.runTable.forge.clock) return;
	const setup = shapedHere(world);
	if (setup === null || world.runTrial?.clocks?.includes(clock.id) !== true) {
		clock.alive = false;
		clock.life = 0;
		clock.action = null;
		return;
	}
	stepAction(world, clock, dt);
	clock.restTime -= dt;
	if (clock.restTime > 0 || clock.action !== null || attacksHeld(world)) return;
	const skill = world.content.skills.get(clock.def.skill);
	if (skill === void 0 || skill.delivery.type !== "area" || blockedReason(clock, skill) !== null) return;
	const reach = skill.delivery.length;
	const target = world.heroes.filter((hero) => hero.alive && distance(clock.pos, hero.pos) <= reach && lineOfSight(world.grid, clock.pos, hero.pos)).toSorted((a, b) => distance(clock.pos, a.pos) - distance(clock.pos, b.pos))[0];
	if (target === void 0) return;
	const aim = {
		x: target.pos.x - clock.pos.x,
		z: target.pos.z - clock.pos.z
	};
	clock.facing = facingOf(aim);
	startSkill(world, clock, skill, aim);
	const table = world.content.runTable;
	clock.restTime = setup.depth >= LADDER.initial ? table.forge.finalInterval : table.forge.interval;
}
// sim/world/boss-fall.ts
function winnerOf(world, boss) {
	const blow = world.events.find((event) => event.type === "damage" && event.killed && event.targetId === boss.id);
	return blow?.type === "damage" ? blow.sourceId : null;
}
function awayFrom(centre, pos) {
	return normalize({
		x: pos.x - centre.x,
		z: pos.z - centre.z
	}, {
		x: 0,
		z: 1
	});
}
function endAttacks(world, boss) {
	world.echoes = world.echoes.filter((echo) => echo.ownerId !== boss.id);
	world.hazards = world.hazards.filter((hazard) => hazard.ownerId !== boss.id || hazard.skill.id === boss.def.deathSkill);
	world.shots = world.shots.filter((shot) => shot.projectile.ownerId !== boss.id);
	for (const shot of world.projectiles) if (shot.ownerId === boss.id) world.events.push({
		type: "projectile_end",
		id: shot.id,
		pos: { ...shot.pos },
		hit: false,
		skill: shot.skill
	});
	world.projectiles = world.projectiles.filter((shot) => shot.ownerId !== boss.id);
	endAreas(world, boss.id);
}
function endBossFight(world, boss) {
	if (world.runTrial?.wardenId === boss.id || world.zone.duel !== null) return;
	endAttacks(world, boss);
	const winner = winnerOf(world, boss);
	const called = world.monsters.filter((monster) => monster.alive && monster.summonerId === boss.id);
	for (const monster of called) kill(world, monster, awayFrom(boss.pos, monster.pos), winner);
}
function phaseAt(boss, lifeFraction) {
	let phase = 0;
	boss.phases.forEach((entry, index) => {
		if (lifeFraction <= entry.below) phase = index;
	});
	return phase;
}
function lifePhase(monster, boss) {
	return Math.max(monster.phase, phaseAt(boss, Math.max(0, monster.life) / monster.maxLife));
}
function pickBossSkill(world, monster, boss) {
	const phase = boss.phases[lifePhase(monster, boss)];
	if (phase !== void 0 && phase.measure.length > 0) return measureSkill(world, monster, phase);
	const options = phase?.skills ?? [];
	const usable = options.filter((option) => world.content.skills.has(option.skill) && (monster.cooldowns[option.skill] ?? 0) <= 0);
	if (usable.length === 0) {
		let soonest = null;
		for (const option of options) if (soonest === null || (monster.cooldowns[option.skill] ?? 0) < (monster.cooldowns[soonest.skill] ?? 0)) soonest = option;
		return soonest === null ? null : world.content.skills.get(soonest.skill) ?? null;
	}
	const total = usable.reduce((sum, option) => sum + option.weight, 0);
	let roll = world.rng.next() * total;
	for (const option of usable) {
		roll -= option.weight;
		if (roll < 0) return world.content.skills.get(option.skill) ?? null;
	}
	return world.content.skills.get(usable.at(-1)?.skill ?? "") ?? null;
}
function bark(world, lineIds) {
	for (const lineId of lineIds) {
		const line = world.content.lines.get(lineId);
		if (line !== void 0) world.events.push({
			type: "bark",
			speaker: line.speaker,
			line
		});
	}
}
function reward$2(world, monster, boss, hero) {
	for (let dropped = 0; dropped < boss.drop.items; dropped += 1) {
		const level = Math.max(monster.level, hero.level);
		const item = boss.drop.base === void 0 ? rollDrop(world, level, world.content.leaning ? null : boss.drop.floor, {
			kind: "boss",
			monster: monster.def.id,
			zone: world.zone.id
		}, world.content.leaning ? boss.drop.floor : null, hero) : makeItem(world, level, boss.drop.base, boss.drop.floor, {
			kind: "boss",
			monster: monster.def.id,
			zone: world.zone.id
		}, world.rng, null, hero);
		if (item === null) continue;
		dropOnGround(world, monster.pos, {
			kind: "item",
			item
		}, lootOwner(world, hero));
	}
	if (boss.drop.goldMax > 0) dropOnGround(world, monster.pos, {
		kind: "gold",
		amount: Math.max(1, Math.round(world.rng.int(boss.drop.goldMin, boss.drop.goldMax) * (1 + hero.stats.goldFind)))
	}, lootOwner(world, hero));
}
function firstVictory(boss, hero) {
	const first = boss.firstKill;
	return first === null || hero.flags[first.flag] !== void 0 ? null : first;
}
function rewardFirst(world, monster, first, hero) {
	const boonChanged = writeFlags(world, { [first.flag]: "defeated" }, hero) && boonTouches(world.content, [first.flag]);
	const levelBefore = hero.level;
	const xp = Math.round(xpToNextLevel(world.content.player.xp, hero.level) * first.xpShare);
	if (xp > 0) grantXp(world, xp, null, hero);
	if (boonChanged && hero.level === levelBefore) refreshHero(world, hero);
	if (first.goldMax > 0) dropOnGround(world, monster.pos, {
		kind: "gold",
		amount: Math.max(1, world.rng.int(first.goldMin, first.goldMax))
	}, lootOwner(world, hero));
}
function bossOf(world, monsterId) {
	const monster = monsterById(world, monsterId);
	return monster === void 0 || monster.def.boss === null ? null : monster;
}
function onAggro(world, monsterId) {
	const monster = monsterById(world, monsterId);
	if (monster === void 0) return;
	if (monster.def.boss !== null) {
		bark(world, monster.def.boss.barks.aggro);
		return;
	}
	const said = monster.def.barks[world.rng.int(0, monster.def.barks.length - 1)];
	if (monster.def.barks.length > 0 && said !== void 0) bark(world, [said]);
}
function openerQueued(monster) {
	const queued = monster.nextSkill?.id ?? null;
	return queued !== null && (monster.def.boss?.phases.some((phase) => phase.opener === queued) ?? false);
}
function openerOf(world, entered) {
	const opener = entered.findLast((phase) => phase.opener !== null)?.opener ?? null;
	return opener === null ? null : world.content.skills.get(opener) ?? null;
}
function onHurt(world, monsterId) {
	const monster = bossOf(world, monsterId);
	const boss = monster?.def.boss ?? null;
	if (monster === null || boss === null) return;
	const phase = lifePhase(monster, boss);
	if (phase <= monster.phase) return;
	for (const hero of partyHeroes(world)) phaseLesson(world, monster, hero);
	for (let entered = monster.phase + 1; entered <= phase; entered += 1) {
		world.events.push({
			type: "boss_phase",
			monsterId: monster.id,
			phase: entered
		});
		bark(world, boss.phases[entered]?.barks ?? []);
		unseal(world, boss, entered);
	}
	monster.nextSkill = openerOf(world, boss.phases.slice(monster.phase + 1, phase + 1));
	monster.phase = phase;
	monster.measureStep = 0;
	monster.held = false;
}
function onDeath(world, monsterId) {
	const monster = bossOf(world, monsterId);
	const boss = monster?.def.boss ?? null;
	if (monster === null || boss === null) return;
	const sharing = world.heroes.filter((hero) => monster.credited.includes(hero.id));
	for (const hero of sharing) reward$2(world, monster, boss, hero);
	const victories = sharing.flatMap((hero) => {
		const victory = firstVictory(boss, hero);
		return victory === null ? [] : [[hero, victory]];
	});
	world.events.push({
		type: "boss_defeated",
		monsterId: monster.id,
		monster: monster.def.id,
		heroes: sharing.map((hero) => hero.id),
		firstFor: victories.map(([hero]) => hero.id),
		yielded: monster.yielded
	});
	for (const [hero, victory] of victories) rewardFirst(world, monster, victory, hero);
	endBossFight(world, monster);
	bark(world, boss.barks.death);
}
function stepBosses(world) {
	const count = world.events.length;
	const anyBoss = hasBoss(world);
	for (let i = 0; i < count; i += 1) {
		const event = world.events[i];
		if (event === void 0) continue;
		if (event.type === "aggro") onAggro(world, event.monsterId);
		else if (anyBoss && event.type === "damage" && event.targetTeam === "monster") onHurt(world, event.targetId);
		else if (anyBoss && event.type === "death" && event.team === "monster") {
			const fallen = monsterById(world, event.actorId);
			if (fallen !== void 0) breakCount(world, fallen);
			onDeath(world, event.actorId);
		}
	}
}
// sim/world/trail.ts
function trailAreas(world, monster, skill) {
	return world.areas.filter((area) => area.ownerId === monster.id && area.skill.id === skill && area.timeLeft > 0).length;
}
function stepTrail(world, monster) {
	const trail = monster.def.trail;
	if (trail === null || !monster.alive || !monster.aggro || trail.retreatOnly && monster.stance !== "retreat") {
		monster.trailFrom = {
			x: monster.pos.x,
			z: monster.pos.z
		};
		return;
	}
	if (distance(monster.pos, monster.trailFrom) < trail.every) return;
	monster.trailFrom = {
		x: monster.pos.x,
		z: monster.pos.z
	};
	const skill = world.content.skills.get(trail.skill);
	if (skill === void 0 || trailAreas(world, monster, trail.skill) >= trail.limit) return;
	placeArea(world, offenceOf$1(monster), skill, monster.pos);
}
// sim/world/packs.ts
function surgeExtra(world) {
	const rules = world.zone.surge;
	return rules === null ? 0 : Math.min(rules.maxExtraMonsters, Math.floor((world.surge - 1) / Math.max(1, rules.surgesPerExtraMonster)));
}
function freshRun() {
	return {
		rolled: 0,
		ranked: false
	};
}
function plannedRank(world, level, boost = 0) {
	const ranks = world.content.packRanks;
	const rolled = rollRank(ranks, world.rng, level, boost);
	if (level < ranks.stretchFrom) return rolled;
	const run = world.rankRun;
	run.rolled += 1;
	const closing = run.rolled >= ranks.stretch;
	const chosen = (rolled === null || rolled.chance === null) && closing && !run.ranked ? lowestRank(ranks, level) ?? rolled : rolled;
	run.ranked = run.ranked || chosen !== null && chosen.chance !== null;
	if (closing) world.rankRun = freshRun();
	return chosen;
}
function packRank(world, pack, level, shaping) {
	const ranks = world.content.packRanks;
	const boost = shaping?.rankChance ?? 0;
	if (pack.rank === void 0) return plannedRank(world, level, boost);
	const named = ranks.ranks.find((entry) => entry.id === pack.rank) ?? null;
	if (boost <= 0 || named === null || named !== ranks.ranks[0]) return named;
	return rollRank(ranks, world.rng, level, boost - 1);
}
function spawnPack(world, pack, extra, awake) {
	world.spawnedPacks.push(pack);
	const packId = world.nextPackId;
	world.nextPackId += 1;
	if (world.zone.packReturn !== null) world.packReturns.push({
		pack,
		packId,
		left: null
	});
	const level = packLevel(world, pack);
	const shaping = runShaping(world);
	const defs = [];
	pack.members.forEach((member, index) => {
		const base = world.content.monsters.get(member.monster);
		if (base === void 0) return;
		const mods = modsNamed(world.content.monsterMods, member.mods);
		const made = /* @__PURE__ */ new Map();
		const count = grownCount(world.rng, shaping, member.count + (index === 0 ? extra : 0));
		for (let spawned = 0; spawned < count; spawned += 1) {
			const filled = filledBy(world.content, world.rng, shaping, base);
			const def = made.get(filled) ?? withMods(filled, mods);
			made.set(filled, def);
			defs.push(def);
		}
	});
	const ranked = shapeDefs(world.content, shaping, world.zone.ranks && ranksHere(defs) ? rankPack(rankContent(world.content, shaping), world.rng, packRank(world, pack, level, shaping), defs, level, modsNamed(world.content.monsterMods, shaping?.mods ?? [])) : defs);
	const row = pack.row ?? {
		x: 0,
		z: 0
	};
	const spawned = ranked.map((def, place) => spawnMonster(world, def, packId, {
		x: pack.x + row.x * place,
		z: pack.z + row.z * place
	}, {
		summonerId: null,
		scatter: pack.row === void 0 && def.behaviour.type !== "fixed" ? SPAWN.spawnScatter : 0,
		revived: false,
		level
	}));
	if (pack.patrol !== void 0) for (const member of spawned) member.patrol = {
		end: pack.patrol.end,
		outward: true
	};
	const first = spawned[0];
	if (!awake || first === void 0) return;
	first.aggro = true;
	world.events.push({
		type: "aggro",
		monsterId: first.id
	});
	aggroPack(world, first);
}
function waiting(world, pack) {
	return pack.waits !== void 0 && !world.spawnedPacks.includes(pack) && allHold(world, pack.when);
}
function wakePack(world, pack) {
	if (!waiting(world, pack)) return;
	world.roused.push(pack);
	spawnPack(world, pack, surgeExtra(world), true);
}
function stepWaitingPacks(world) {
	if (!world.player.alive) return;
	for (const pack of world.zone.packs) {
		const near = pack.waits?.near;
		if (near === void 0 || !waiting(world, pack)) continue;
		if (distance(world.player.pos, pack) <= near && lineOfSight(world.grid, world.player.pos, pack)) wakePack(world, pack);
	}
}
function alarmTarget(world, monster) {
	const alarm = monster.def.alarm;
	if (alarm === null) return null;
	let best = null;
	let bestGap = alarm.reach;
	for (const pack of world.zone.packs) {
		if (!waiting(world, pack)) continue;
		const gap = distance(monster.pos, pack);
		if (gap > bestGap) continue;
		best = pack;
		bestGap = gap;
	}
	return best;
}
// sim/world/leash.ts
var LEASH = {
	wait: 3,
	shellGap: .4,
	homeReach: .6,
	crowdReach: 5,
	rest: 1e-6
};
function echoOf(moment, monster) {
	return moment.figures.some((figure) => figure.monsterId === monster.id);
}
function outside(moment, monster) {
	return moment.phase === "awake" && !echoOf(moment, monster);
}
function shutOut(world, monster, at) {
	return world.moments.find((moment) => outside(moment, monster) && distance(at, moment.pos) < moment.def.radius) ?? null;
}
function away(from, to) {
	const dx = from.x - to.x;
	const dz = from.z - to.z;
	const reach = Math.hypot(dx, dz);
	return reach < LEASH.rest ? {
		x: 1,
		z: 0
	} : {
		x: dx / reach,
		z: dz / reach
	};
}
function shellPoint(moment, monster) {
	const out = away(monster.pos, moment.pos);
	const reach = moment.def.radius + monster.radius + LEASH.shellGap;
	return {
		x: moment.pos.x + out.x * reach,
		z: moment.pos.z + out.z * reach
	};
}
function keepOut(world) {
	for (const monster of world.monsters) {
		if (!monster.alive) continue;
		for (const moment of world.moments) {
			if (!outside(moment, monster)) continue;
			const shell = moment.def.radius + monster.radius;
			if (distance(monster.pos, moment.pos) >= shell) continue;
			const out = away(monster.pos, moment.pos);
			monster.pos.x = moment.pos.x + out.x * shell;
			monster.pos.z = moment.pos.z + out.z * shell;
			const inward = -(monster.knock.x * out.x + monster.knock.z * out.z);
			if (inward <= 0) continue;
			monster.knock.x += out.x * inward;
			monster.knock.z += out.z * inward;
		}
	}
}
function settledBody(actor) {
	return actor.kind === "player" ? actor.life > 0 : actor.alive && !actor.returning;
}
function homeReached(world, monster) {
	const gap = distance(monster.pos, monster.home);
	if (gap <= LEASH.homeReach) return true;
	if (gap > LEASH.crowdReach) return false;
	return [world.player, ...world.monsters].some((body) => body !== monster && settledBody(body) && distance(body.pos, monster.home) <= body.radius + monster.radius + LEASH.homeReach);
}
// sim/world/queue.ts
var QUEUE = { squarely: .7 };
function gapTo(monster, other, dir) {
	const dx = other.pos.x - monster.pos.x;
	const dz = other.pos.z - monster.pos.z;
	const along = dx * dir.x + dz * dir.z;
	if (along <= 0) return Number.POSITIVE_INFINITY;
	const contact = monster.radius + other.radius;
	const side = Math.abs(dx * dir.z - dz * dir.x);
	if (side >= contact * QUEUE.squarely) return Number.POSITIVE_INFINITY;
	return Math.max(0, along - Math.sqrt(contact * contact - side * side));
}
function roomAhead(world, monster, heading, stopBelow) {
	const dir = directionOf$1(heading);
	const frame = monsterFrameOf(world);
	let room = Number.POSITIVE_INFINITY;
	if (stopBelow !== void 0 && frame !== null) {
		const grid = livingGridOf(frame, stopBelow + 3 * frame.widest);
		if (grid === null) return room;
		const near = neighboursAfterView(grid, monster.pos, -1);
		for (let i = 0; i < near.length; i += 1) {
			const index = near[i];
			const other = index === void 0 ? void 0 : frame.living[index];
			if (other === void 0 || other === monster || !other.alive) continue;
			const gap = gapTo(monster, other, dir);
			if (gap < room) {
				room = gap;
				if (room < stopBelow) return room;
			}
		}
		return room;
	}
	const list = frame === null ? world.monsters : frame.living;
	for (const other of list) {
		if (other === monster || !other.alive) continue;
		const gap = gapTo(monster, other, dir);
		if (gap < room) {
			room = gap;
			if (stopBelow !== void 0 && room < stopBelow) return room;
		}
	}
	return room;
}
// sim/world/moment-comes.ts
var COMES = {
	stands: 5,
	lingers: 14,
	reach: 3,
	follows: 4,
	turnsBack: 8
};
function looseReach(moment) {
	return Math.max(moment.def.radius * COMES.follows, (moment.closest ?? 0) + COMES.turnsBack);
}
function noticed(moment, reach) {
	return reach <= moment.def.radius * COMES.reach;
}
function isLoose(moment) {
	return moment.loose === true;
}
function standsStill(player) {
	return !player.moving && player.action === null && player.intent.type === "idle";
}
function noteReach(world, moment) {
	const reach = distance(world.player.pos, moment.pos);
	moment.closest = Math.min(moment.closest ?? reach, reach);
	return reach;
}
function noteWait(world, moment, dt) {
	const reach = noteReach(world, moment);
	moment.stood = standsStill(world.player) && world.dialogue === null ? (moment.stood ?? 0) + dt : 0;
	moment.beside = noticed(moment, reach) ? (moment.beside ?? 0) + dt : 0;
}
function comesOut(world, moment) {
	const near = noticed(moment, distance(world.player.pos, moment.pos));
	return (moment.stood ?? 0) >= COMES.stands || moment.phase === "dormant" && near && (moment.beside ?? 0) >= COMES.lingers;
}
function leftBehind(world, moment) {
	const reach = distance(world.player.pos, moment.pos);
	return !noticed(moment, reach) && reach - (moment.closest ?? reach) >= COMES.turnsBack;
}
// sim/world/shell.ts
function shellLimit(moment, radius) {
	return Math.max(0, (isLoose(moment) ? looseReach(moment) : moment.def.radius) - radius);
}
function insideShell(world, monster, point) {
	const moment = world.moments.find((each) => each.figures.some((figure) => figure.monsterId === monster.id));
	return moment === void 0 || moment.phase !== "awake" || distance(point, moment.pos) <= shellLimit(moment, monster.radius);
}
// sim/world/wade.ts
function wadeOf(world, actor) {
	let deepest = null;
	for (const area of world.areas) {
		const delivery = area.skill.delivery;
		if (delivery.type !== "area" || delivery.wade === void 0 || sameSide(world, area.offence, actor) || !standsIn(world, area, actor)) continue;
		if (deepest === null || delivery.wade.slow > deepest.slow) deepest = delivery.wade;
	}
	return deepest;
}
function wadePace(world, actor) {
	return 1 - (wadeOf(world, actor)?.slow ?? 0);
}
// sim/world/monsters.ts
var MONSTERS = {
	anchorRest: .4,
	mendAfter: 4,
	repathInterval: .45,
	repathDrift: 1,
	corpseTime: 6,
	retreatSpeed: .75,
	strafeSpeed: .45,
	strafeAngle: 1.35,
	holdBand: .8,
	retreatBand: 1.2,
	retreatProbe: 1.5,
	roomBand: 1.5,
	engageBand: .6,
	blindGrace: .6,
	sightFlicker: .1,
	stuckFraction: .3,
	stuckLimit: .3,
	restTime: .6,
	queueRoom: 1,
	queueBodies: 2,
	queuePatience: 2,
	stillStep: 1e-4,
	blockedGrace: .1,
	orbitBand: 1.5,
	orbitPull: .7,
	orbitSpeed: .85,
	feudReach: 1.5,
	strandSeconds: 2,
	strandReach: 6,
	strandSpeed: 2.5,
	swarmTurn: 2.399963,
	swarmSide: .75
};
var STEERING = {
	maxTurnRate: 11.5,
	minTurnRate: 2,
	turnGain: 20,
	fullSpeedAngle: .25,
	sharpAngle: 1,
	sharpSpeed: .3,
	passRadius: .45,
	settleRadius: .2
};
function towardOf(monster, target) {
	return normalize({
		x: target.x - monster.pos.x,
		z: target.z - monster.pos.z
	}, directionOf$1(monster.facing));
}
function face(monster, target, dt) {
	faceToward$1(monster, {
		x: target.x - monster.pos.x,
		z: target.z - monster.pos.z
	}, TURNING.monsterRate * dt);
}
function travel(world, monster, direction, speed, foe, dt) {
	if (monster.root > 0) {
		face(monster, foe, dt);
		return;
	}
	const step = steerToward(routedGrid(world.grid), monster, facingOf(direction), speed * wadePace(world, monster) * dt, dt, STEERING);
	monster.lastTravel = step.tried;
	monster.moving = step.moved > MONSTERS.stillStep || step.tried > 0 && monster.stuckTime < MONSTERS.blockedGrace;
}
function approach(world, monster, target, dt) {
	if (monster.root > 0) {
		face(monster, target, dt);
		return;
	}
	monster.repathTimer -= dt;
	const goal = monster.path.at(-1);
	const drifted = goal === void 0 || distance(goal, target) > MONSTERS.repathDrift;
	if (monster.repathTimer <= 0 && drifted) {
		monster.path = findPath(routedGrid(world.grid), monster.pos, target);
		monster.repathTimer = MONSTERS.repathInterval;
	}
	if (monster.path.length === 1 && lineWalkable(routedGrid(world.grid), monster.pos, target)) monster.path = [{
		x: target.x,
		z: target.z
	}];
	if (monster.path.length === 0) {
		face(monster, target, dt);
		return;
	}
	const step = steerAlong(routedGrid(world.grid), monster, monster.path, monster.def.moveSpeed * wadePace(world, monster) * dt, dt, STEERING);
	if (monster.path.length === 0) monster.repathTimer = 0;
	monster.lastTravel = step.tried;
	monster.moving = step.moved > MONSTERS.stillStep || step.tried > 0 && monster.stuckTime < MONSTERS.blockedGrace;
}
function attack(world, monster, skill, foe, dt) {
	if (blockedReason(monster, skill) !== null || attacksHeld(world) || !onBeat(world, monster)) return false;
	const aim = ledAim(foe, monster.def.behaviour.type === "ranged" ? monster.def.behaviour.lead : 0);
	const toward = {
		x: aim.x - monster.pos.x,
		z: aim.z - monster.pos.z
	};
	if (needsPivot(monster, skill, toward)) {
		turnInPlace(world, monster, toward, dt);
		return true;
	}
	startSkill(world, monster, skill, toward);
	monster.nextSkill = null;
	stepMeasureAfter(world, monster, skill);
	return true;
}
function chosenSkill(world, monster) {
	if (monster.def.boss === null) return world.content.skills.get(monster.def.skill) ?? null;
	if (lifePhase(monster, monster.def.boss) > monster.phase) monster.nextSkill = null;
	monster.nextSkill ??= pickBossSkill(world, monster, monster.def.boss);
	return monster.nextSkill;
}
function chase(world, monster, skill, foe, dt, pursuit) {
	const gap = distance(monster.pos, foe.pos) - foe.radius;
	const sight = gap <= skill.engageRange + MONSTERS.engageBand && canReach(world, monster.pos, foe.pos);
	const inReach = sight && gap <= skill.engageRange;
	const waiting = sight && monster.stance === "engage" && blockedReason(monster, skill) !== null;
	if (inReach || waiting) {
		monster.stance = "engage";
		if (!inReach || !attack(world, monster, skill, foe, dt)) face(monster, foe.pos, dt);
		return;
	}
	passOver(world, monster);
	monster.stance = "approach";
	const goal = anchoredGoal(world, monster, pursuitGoal(world, pursuit, monster, foe, skill.engageRange));
	if (distance(goal, monster.pos) <= MONSTERS.anchorRest) face(monster, foe.pos, dt);
	else approach(world, monster, goal, dt);
}
function rangeStance(monster, behaviour, gap, sight, roomBehind, reach) {
	const away = monster.blindTime > MONSTERS.blindGrace || gap > Math.max(behaviour.preferredRange + MONSTERS.holdBand, reach);
	const blockedInReach = monster.stuckTime > 0 && gap <= reach;
	if (monster.stance === "approach" || monster.stance === "engage") return sight && (gap <= behaviour.preferredRange || blockedInReach) ? "hold" : "approach";
	if (away) return "approach";
	if (monster.stance === "hold") return gap < behaviour.retreatRange && roomBehind ? "retreat" : "hold";
	return gap > behaviour.retreatRange + MONSTERS.retreatBand || !roomBehind ? "hold" : "retreat";
}
function keepRange(world, monster, behaviour, skill, foe, dt, pursuit) {
	const gap = distance(monster.pos, foe.pos);
	const toward = towardOf(monster, foe.pos);
	const sight = canReach(world, monster.pos, foe.pos);
	const lostSight = !sight && monster.blindTime === 0;
	monster.blindTime = sight ? 0 : monster.blindTime + dt;
	const reach = skill.engageRange + foe.radius;
	if (sight && gap <= reach && attack(world, monster, skill, foe, dt)) return;
	if (!sight && gap <= reach && monster.blindTime <= MONSTERS.sightFlicker && (monster.stance === "approach" || monster.stance === "engage")) {
		face(monster, foe.pos, dt);
		return;
	}
	const probe = MONSTERS.retreatProbe + (monster.stance === "retreat" ? 0 : MONSTERS.roomBand);
	const behind = {
		x: monster.pos.x - toward.x * probe,
		z: monster.pos.z - toward.z * probe
	};
	monster.stance = rangeStance(monster, behaviour, gap, sight, lineWalkable(routedGrid(world.grid), monster.pos, behind) && insideShell(world, monster, behind), reach);
	switch (monster.stance) {
		case "approach":
		case "engage":
			approach(world, monster, pursuitGoal(world, pursuit, monster, foe, skill.engageRange), dt);
			return;
		case "retreat":
			travel(world, monster, {
				x: -toward.x,
				z: -toward.z
			}, monster.def.moveSpeed * MONSTERS.retreatSpeed, foe.pos, dt);
			return;
		case "hold":
			if (lostSight) {
				monster.strafeSign = -monster.strafeSign;
				monster.restTime = MONSTERS.restTime;
			}
			travel(world, monster, rotate(toward, MONSTERS.strafeAngle * monster.strafeSign), monster.def.moveSpeed * MONSTERS.strafeSpeed, foe.pos, dt);
			return;
	}
}
function circle(world, monster, foe, range, gap, dt) {
	monster.stance = "hold";
	const pull = clamp$1((gap - range) / MONSTERS.orbitBand, -1, 1);
	travel(world, monster, rotate(towardOf(monster, foe.pos), (Math.PI / 2 - pull * MONSTERS.orbitPull) * monster.strafeSign), monster.def.moveSpeed * MONSTERS.orbitSpeed, foe.pos, dt);
}
function stalk(world, monster, behaviour, skill, foe, dt, pursuit) {
	const gap = distance(monster.pos, foe.pos) - foe.radius;
	const sight = canReach(world, monster.pos, foe.pos);
	if (sight && gap <= skill.engageRange && attack(world, monster, skill, foe, dt)) return;
	if (!sight || gap > behaviour.orbitRange + MONSTERS.orbitBand) {
		monster.stance = "approach";
		approach(world, monster, pursuitGoal(world, pursuit, monster, foe, skill.engageRange), dt);
		return;
	}
	circle(world, monster, foe, behaviour.orbitRange, gap, dt);
}
function sideOf(monster) {
	return directionOf$1(monster.id * MONSTERS.swarmTurn);
}
function flankOf(world, monster, foe, ring) {
	const side = sideOf(monster);
	const flank = {
		x: foe.pos.x + side.x * (ring + foe.radius),
		z: foe.pos.z + side.z * (ring + foe.radius)
	};
	return isWalkable(world.grid, flank.x, flank.z) ? flank : foe.pos;
}
function onItsSide(monster, foe) {
	const side = sideOf(monster);
	const from = normalize({
		x: monster.pos.x - foe.pos.x,
		z: monster.pos.z - foe.pos.z
	}, side);
	return from.x * side.x + from.z * side.z >= MONSTERS.swarmSide;
}
function turnTowardSide(monster, foe) {
	const side = sideOf(monster);
	const fromX = monster.pos.x - foe.pos.x;
	const fromZ = monster.pos.z - foe.pos.z;
	return fromX * side.z - fromZ * side.x >= 0 ? 1 : -1;
}
function swarm(world, monster, behaviour, skill, foe, dt, pursuit) {
	const gap = distance(monster.pos, foe.pos) - foe.radius;
	const sight = canReach(world, monster.pos, foe.pos);
	if (sight && gap <= skill.engageRange && attack(world, monster, skill, foe, dt)) return;
	if (!sight || gap > behaviour.ring + MONSTERS.orbitBand) {
		monster.stance = "approach";
		const route = pursuitGoal(world, pursuit, monster, foe, skill.engageRange);
		approach(world, monster, sight && route === foe.pos ? flankOf(world, monster, foe, behaviour.ring) : route, dt);
		return;
	}
	const ready = blockedReason(monster, skill) === null;
	if (ready && onItsSide(monster, foe)) {
		monster.stance = "approach";
		approach(world, monster, foe.pos, dt);
		return;
	}
	if (ready) monster.strafeSign = turnTowardSide(monster, foe);
	circle(world, monster, foe, behaviour.ring, gap, dt);
}
function lurk(world, monster, behaviour, skill, foe, dt, pursuit) {
	const gap = distance(monster.pos, foe.pos) - foe.radius;
	const sight = canReach(world, monster.pos, foe.pos);
	if (sight && gap <= skill.engageRange && attack(world, monster, skill, foe, dt)) return;
	const ready = blockedReason(monster, skill) === null;
	if (!sight || gap > skill.engageRange || ready && gap > behaviour.spring) {
		monster.stance = "approach";
		approach(world, monster, pursuitGoal(world, pursuit, monster, foe, skill.engageRange), dt);
		return;
	}
	const toward = towardOf(monster, foe.pos);
	const behind = {
		x: monster.pos.x - toward.x * MONSTERS.retreatProbe,
		z: monster.pos.z - toward.z * MONSTERS.retreatProbe
	};
	if (gap < behaviour.spring && lineWalkable(routedGrid(world.grid), monster.pos, behind) && insideShell(world, monster, behind)) {
		monster.stance = "retreat";
		travel(world, monster, {
			x: -toward.x,
			z: -toward.z
		}, monster.def.moveSpeed * MONSTERS.retreatSpeed, foe.pos, dt);
		return;
	}
	monster.stance = "hold";
	face(monster, foe.pos, dt);
}
function wakeRadius$1(def) {
	return def.behaviour.type === "ambush" ? Math.min(def.aggroRadius, def.behaviour.spring) : def.aggroRadius;
}
function summonOf(world, monster, summon, dt) {
	monster.summonTimer -= dt;
	if (monster.summonTimer > 0) return;
	monster.summonTimer = summon.cooldown;
	const def = world.content.monsters.get(summon.monster ?? monster.def.id);
	if (def === void 0) return;
	const called = world.monsters.filter((other) => other.alive && other.summonerId === monster.id).length;
	const spent = monster.summoned ?? 0;
	const coming = Math.max(0, Math.min(summon.count, summon.limit - called, (summon.total ?? Infinity) - spent));
	monster.summoned = spent + coming;
	for (let index = 0; index < coming; index += 1) {
		const minion = spawnMonster(world, def, monster.packId, monster.pos, {
			summonerId: monster.id,
			scatter: SPAWN.summonScatter,
			revived: false,
			level: monster.level
		});
		minion.aggro = true;
		world.events.push({
			type: "aggro",
			monsterId: minion.id
		});
	}
}
function stillBlocked(world, monster, foe, pursuit) {
	if (monster.stalledFor === null || monster.stalledFor >= MONSTERS.queuePatience) return false;
	const skill = monster.nextSkill ?? world.content.skills.get(monster.def.skill) ?? null;
	if (monster.stance === "hold") return skill !== null && blockedReason(monster, skill) !== null;
	const room = Math.min(MONSTERS.queueRoom, monster.radius * MONSTERS.queueBodies);
	const blocked = (goal) => roomAhead(world, monster, facingOf({
		x: goal.x - monster.pos.x,
		z: goal.z - monster.pos.z
	}), room) < room;
	if (!blocked(foe.pos)) return false;
	if (skill === null || monster.def.behaviour.type !== "chaser") return true;
	const lane = pursuitGoal(world, pursuit, monster, foe, skill.engageRange);
	return lane === foe.pos || blocked(lane);
}
function trackProgress(monster, dt) {
	const progress = distance(monster.lastPos, monster.pos);
	monster.stuckTime = monster.lastTravel > 0 && progress < monster.lastTravel * MONSTERS.stuckFraction ? monster.stuckTime + dt : 0;
	monster.lastPos = {
		x: monster.pos.x,
		z: monster.pos.z
	};
	monster.lastTravel = 0;
	if (monster.stuckTime < MONSTERS.stuckLimit) return;
	monster.stuckTime = 0;
	monster.restTime = MONSTERS.restTime;
	monster.stalledFor = 0;
	monster.path = [];
	monster.repathTimer = 0;
	monster.strafeSign = -monster.strafeSign;
	if (monster.stance === "retreat") monster.stance = "hold";
}
function heard$1(world, monster, radius) {
	const frame = monsterFrameOf(world);
	if (frame !== null && !noiseMightReach(world, frame, monster.pos, radius)) return false;
	const near = (pos) => distance(monster.pos, pos) <= radius;
	return world.events.some((event) => {
		if (event.type === "skill_impact") return event.actorId !== monster.id && near(event.origin);
		if (event.type === "damage" || event.type === "death") return near(event.pos);
		return false;
	});
}
function sideOfMonster(monster) {
	return {
		sourceId: monster.id,
		faction: monster.def.faction
	};
}
function strikes(world, monster, actor, side = sideOfMonster(monster)) {
	return mayStrike(world, side, actor, monster);
}
function heldFoe(world, foeId) {
	if (foeId === null) return void 0;
	return findActor(world, foeId) ?? void 0;
}
function pickFoe(world, monster) {
	const held = heldFoe(world, monster.foeId);
	if (held !== void 0 && strikes(world, monster, held)) return held;
	return nearestFoe(world, monster);
}
function foeOf(world, monster) {
	const foe = pickFoe(world, monster);
	if (foe === null || foe.id !== monster.foeId) monster.foeId = null;
	return foe;
}
function nearestFoe(world, monster) {
	const side = sideOfMonster(monster);
	let best = null;
	let bestGap = Infinity;
	for (const hero of world.heroes) {
		if (!strikes(world, monster, hero, side)) continue;
		const gap = distance(monster.pos, hero.pos);
		if (gap >= bestGap) continue;
		best = hero;
		bestGap = gap;
	}
	const frame = monsterFrameOf(world);
	if (frame !== null && !canFactionFeudMonster(frame, monster.def.faction)) return best;
	const candidates = frame === null ? world.monsters : frame.living;
	const reach = monster.def.aggroRadius * MONSTERS.feudReach;
	for (const other of candidates) {
		if (fartherThan(monster.pos, other.pos, Math.min(reach, bestGap))) continue;
		const gap = distance(monster.pos, other.pos);
		if (gap >= bestGap || gap > reach || !strikes(world, monster, other, side)) continue;
		best = other;
		bestGap = gap;
	}
	return best;
}
function rouse(world, monster) {
	monster.aggro = true;
	world.events.push({
		type: "aggro",
		monsterId: monster.id
	});
	aggroPack(world, monster);
}
function fighting$1(actor) {
	return actor.kind === "player" || actor.aggro;
}
function rousedBy(world, monster, actor, radius, side) {
	return fighting$1(actor) && within$2(monster.pos, actor.pos, radius) && strikes(world, monster, actor, side) && lineOfSight(world.grid, monster.pos, actor.pos);
}
function seesFight(world, monster) {
	const radius = wakeRadius$1(monster.def);
	const side = sideOfMonster(monster);
	for (const hero of world.heroes) if (rousedBy(world, monster, hero, radius, side)) return true;
	const frame = monsterFrameOf(world);
	if (frame !== null && !canFactionFeudMonster(frame, monster.def.faction)) return false;
	const candidates = frame === null ? world.monsters : frame.living;
	for (const other of candidates) if (rousedBy(world, monster, other, radius, side)) return true;
	return false;
}
function wake(world, monster) {
	const roused = monster.def.dormant !== null ? heard$1(world, monster, monster.def.dormant.noiseRadius) : seesFight(world, monster);
	if (roused) rouse(world, monster);
	return roused;
}
function supportSkill(monster) {
	const boss = monster.def.boss;
	if (boss === null) return monster.def.support;
	return boss.phases[lifePhase(monster, boss)]?.support ?? monster.def.support;
}
function support(world, monster) {
	if (openerQueued(monster)) return false;
	const chosen = supportSkill(monster);
	const skill = chosen === null ? void 0 : world.content.skills.get(chosen);
	if (skill === void 0 || blockedReason(monster, skill) !== null) return false;
	if (skill.delivery.type === "nova" && skill.delivery.side === "allies" && skill.mend !== null) {
		if (!hasWoundedAlly(world, sideOfMonster(monster), {
			skill,
			mend: skill.mend,
			origin: monster.pos,
			radius: skill.delivery.radius
		})) return false;
		startSkill(world, monster, skill, directionOf$1(monster.facing));
		return true;
	}
	if (skill.delivery.type !== "revive" || !canPay(monster, skill.delivery)) return false;
	const fallen = revivable(world, monster.def.faction, skill.delivery, monster.pos)[0];
	if (fallen === void 0) return false;
	startSkill(world, monster, skill, {
		x: fallen.pos.x - monster.pos.x,
		z: fallen.pos.z - monster.pos.z
	});
	return true;
}
function unstrand(world, monster, dt) {
	const grid = routedGrid(world.grid);
	if (isWalkable(grid, monster.pos.x, monster.pos.z)) {
		monster.stranded = 0;
		return;
	}
	monster.stranded += dt;
	if (monster.stranded < MONSTERS.strandSeconds) return;
	const way = nearestWalkable(grid, monster.pos, MONSTERS.strandReach, (at) => sameFloor(world, monster.pos, at));
	if (way === null) return;
	const gap = distance(monster.pos, way);
	if (gap <= 0) return;
	const step = Math.min(gap, MONSTERS.strandSpeed * dt);
	monster.pos.x += (way.x - monster.pos.x) / gap * step;
	monster.pos.z += (way.z - monster.pos.z) / gap * step;
	monster.motion = "stride";
}
function heldAtShell(world, monster, moment, foe, dt) {
	monster.leashTime += dt;
	if (monster.leashTime >= LEASH.wait) {
		monster.aggro = false;
		monster.foeId = null;
		monster.returning = true;
		monster.leashTime = 0;
		monster.path = [];
		return;
	}
	const shell = shellPoint(moment, monster);
	if (distance(monster.pos, shell) > LEASH.shellGap) approach(world, monster, shell, dt);
	else face(monster, foe.pos, dt);
}
function loseInterest(world, monster) {
	monster.aggro = false;
	if (!world.heroes.some((hero) => wardedFrom(world, monster, hero))) return;
	monster.foeId = null;
	monster.returning = true;
	monster.leashTime = 0;
	monster.path = [];
}
function walkHome(world, monster, dt) {
	if (homeReached(world, monster)) {
		monster.returning = false;
		monster.path = [];
		return;
	}
	approach(world, monster, monster.home, dt);
}
function stepMonster(world, monster, dt, controlDt = dt, pursuit = null) {
	monster.motion = "still";
	stepKnock(routedGrid(world.grid), monster, dt);
	monster.moving = false;
	if (!monster.alive) {
		monster.deadTime += dt;
		return;
	}
	unstrand(world, monster, dt);
	stepTimers(monster, dt, controlDt);
	stepRecovery(world, monster, controlDt);
	monster.calm += dt;
	if (monster.def.regen > 0 && monster.calm >= MONSTERS.mendAfter) monster.life = Math.min(monster.maxLife, monster.life + monster.maxLife * monster.def.regen * dt);
	if (monster.spawnTime > 0) {
		monster.motion = "rising";
		monster.spawnTime = Math.max(0, monster.spawnTime - dt);
		return;
	}
	if (monster.def.behaviour.type === "fixed") {
		if (monster.tempo > 0) stepClock(world, monster, dt * monster.tempo);
		return;
	}
	if (heldInUnison(world, monster)) {
		if (!monster.aggro && !monster.returning) wake(world, monster);
		return;
	}
	const local = dt * monster.tempo;
	stepAction(world, monster, local);
	trackProgress(monster, dt);
	stepTrail(world, monster);
	if (local <= 0) return;
	const foe = monster.aggro ? foeOf(world, monster) : null;
	if (foe !== null && monster.summonerId === null && monster.def.summon !== null) summonOf(world, monster, monster.def.summon, local);
	if (monster.action !== null || monster.stagger > 0 || beingKnocked(monster)) return;
	if (!monster.aggro) {
		if (world.player.alive) lookTogether(world, monster);
		const roused = (!monster.returning || shutOut(world, monster, world.player.pos) === null) && wake(world, monster);
		if (!roused && monster.returning) walkHome(world, monster, local);
		else if (!roused && monster.patrol !== void 0) {
			const patrol = monster.patrol;
			if (distance(monster.pos, patrol.outward ? patrol.end : monster.home) < .75) {
				patrol.outward = !patrol.outward;
				monster.path = [];
				monster.repathTimer = 0;
			}
			approach(world, monster, patrol.outward ? patrol.end : monster.home, local);
		}
		return;
	}
	monster.returning = false;
	if (foe === null) {
		loseInterest(world, monster);
		return;
	}
	const call = alarmTarget(world, monster);
	if (call !== null) {
		if (distance(monster.pos, call) > (monster.def.alarm?.cry ?? 0)) {
			approach(world, monster, call, local);
			return;
		}
		wakePack(world, call);
	}
	if (support(world, monster)) return;
	const shut = foe.kind === "player" ? shutOut(world, monster, foe.pos) : null;
	if (shut !== null) {
		heldAtShell(world, monster, shut, foe, local);
		return;
	}
	monster.leashTime = 0;
	if (monster.restTime > 0) {
		monster.restTime = Math.max(0, monster.restTime - local);
		face(monster, foe.pos, local);
		if (monster.stalledFor !== null) monster.stalledFor += local;
		if (monster.restTime === 0 && stillBlocked(world, monster, foe, pursuit)) monster.restTime = local;
		return;
	}
	monster.stalledFor = null;
	const skill = chosenSkill(world, monster);
	if (skill === null) return;
	const behaviour = monster.def.behaviour;
	switch (behaviour.type) {
		case "chaser":
			chase(world, monster, skill, foe, local, pursuit);
			return;
		case "ranged":
			keepRange(world, monster, behaviour, skill, foe, local, pursuit);
			return;
		case "stalker":
			stalk(world, monster, behaviour, skill, foe, local, pursuit);
			return;
		case "swarm":
			swarm(world, monster, behaviour, skill, foe, local, pursuit);
			return;
		case "ambush":
			lurk(world, monster, behaviour, skill, foe, local, pursuit);
			return;
	}
}
function rotted(monster) {
	return !monster.alive && !monster.yielded && monster.deadTime > MONSTERS.corpseTime;
}
function removeCorpses(world) {
	if (!world.monsters.some(rotted)) return;
	const kept = [];
	for (const monster of world.monsters) if (rotted(monster)) world.events.push({
		type: "monster_remove",
		monsterId: monster.id
	});
	else kept.push(monster);
	world.monsters = kept;
}
function spawnPackNear(world, monster, count, at) {
	const def = world.content.monsters.get(monster);
	if (def === void 0 || count < 1) return [];
	const packId = world.nextPackId;
	world.nextPackId += 1;
	return Array.from({ length: Math.floor(count) }, () => spawnMonster(world, def, packId, at, {
		summonerId: null,
		scatter: SPAWN.spawnScatter,
		revived: false,
		level: monsterLevel(world)
	}));
}
function spawnPacks(world) {
	const extra = surgeExtra(world);
	for (const pack of world.zone.packs) {
		if (world.spawnedPacks.includes(pack) || !allHold(world, pack.when)) continue;
		if (pack.waits !== void 0 && !world.roused.includes(pack)) continue;
		if (pack.patrol !== void 0 && !world.rng.chance(pack.patrol.chance)) {
			world.spawnedPacks.push(pack);
			continue;
		}
		spawnPack(world, pack, extra, false);
	}
}
function stepSurge(world, dt) {
	const rules = world.zone.surge;
	if (rules === null) return;
	if (world.surgeTimer === null) {
		if (world.monsters.some((monster) => monster.alive)) return;
		world.surgeTimer = rules.delay;
		world.events.push({
			type: "surge_cleared",
			surge: world.surge,
			delay: world.surgeTimer
		});
		return;
	}
	world.surgeTimer -= dt;
	if (world.surgeTimer > 0) return;
	world.surgeTimer = null;
	world.surge += 1;
	world.spawnedPacks = [];
	world.rankRun = freshRun();
	world.roused = [];
	world.packReturns = [];
	spawnPacks(world);
	world.events.push({
		type: "surge",
		surge: world.surge
	});
}
// sim/world/quests.ts
function currentObjective(world, quest, hero = world.player) {
	const index = hero.quests[quest.id];
	return index === void 0 ? null : quest.objectives[index] ?? null;
}
function activeQuests(world, hero = world.player) {
	return [...world.content.quests.values()].filter((quest) => questState(world, quest.id, hero) === "active");
}
function ready(world, quest, hero) {
	return quest.requires.every((required) => questState(world, required, hero) === "done");
}
function settleQuests(world, hero = world.player) {
	const unready = new Set([...world.content.quests.values()].filter((quest) => hero.quests[quest.id] === 0 && !ready(world, quest, hero)).map((quest) => quest.id));
	hero.quests = Object.fromEntries(Object.entries(hero.quests).filter(([id]) => !unready.has(id)));
}
function closes(world, quest, hero) {
	if (quest.id === WIGHT.quest && oathExpired(hero)) return true;
	const when = quest.closes ?? [];
	return when.length > 0 && allHold(world, when, hero);
}
function close(world, quest, hero, from) {
	hero.quests[quest.id] = quest.objectives.length;
	const skipped = {};
	for (const objective of quest.objectives.slice(from)) Object.assign(skipped, objective.sets);
	writeFlags(world, skipped, hero);
}
function closeQuests(world, hero) {
	let closed = false;
	for (const quest of world.content.quests.values()) {
		const from = hero.quests[quest.id];
		if (from === void 0 || from >= quest.objectives.length || !closes(world, quest, hero)) continue;
		close(world, quest, hero, from);
		reward$1(world, quest, hero);
		closed = true;
	}
	return closed;
}
function startQuests(world, hero = world.player) {
	let any = closeQuests(world, hero);
	let started = true;
	while (started) {
		started = false;
		for (const quest of world.content.quests.values()) {
			if (hero.quests[quest.id] !== void 0) continue;
			if (!ready(world, quest, hero) || !allHold(world, quest.when, hero)) continue;
			started = true;
			any = true;
			if (closes(world, quest, hero)) {
				close(world, quest, hero, 0);
				continue;
			}
			hero.quests[quest.id] = 0;
			world.events.push({
				type: "quest_started",
				hero: hero.id,
				quest: quest.id
			});
		}
	}
	return any;
}
function give(world, quest, gift, hero) {
	if (gift === null) return;
	for (let given = 0; given < gift.items; given += 1) {
		const item = rollDrop(world, hero.level, world.content.leaning ? null : gift.rarity, {
			kind: "find",
			find: quest.id,
			zone: world.zone.id
		}, gift.rarity, hero);
		if (item !== null) dropOnGround(world, hero.pos, {
			kind: "item",
			item
		}, lootOwner(world, hero)).kept = true;
	}
}
function reward$1(world, quest, hero) {
	const last = quest.objectives.at(-1);
	if (last === void 0 || last.gift === null) return;
	world.events.push({
		type: "quest_advanced",
		hero: hero.id,
		quest: quest.id,
		objective: last.id
	});
	give(world, quest, last.gift, hero);
	world.events.push({
		type: "quest_completed",
		hero: hero.id,
		quest: quest.id
	});
}
function advance(world, quest, objective, path, hero) {
	const next = (hero.quests[quest.id] ?? 0) + 1;
	hero.quests[quest.id] = next;
	world.events.push({
		type: "quest_advanced",
		hero: hero.id,
		quest: quest.id,
		objective: objective.id
	});
	const pathChanged = path !== objective && writeFlags(world, path.sets, hero);
	const objectiveChanged = writeFlags(world, objective.sets, hero);
	if (pathChanged && boonTouches(world.content, Object.keys(path.sets)) || objectiveChanged && boonTouches(world.content, Object.keys(objective.sets))) refreshHero(world, hero);
	if (path !== objective) give(world, quest, path.gift, hero);
	give(world, quest, objective.gift, hero);
	if (next >= quest.objectives.length) world.events.push({
		type: "quest_completed",
		hero: hero.id,
		quest: quest.id
	});
}
function died(world, events, monsterId, hero) {
	return events.some((event) => {
		if (event.type !== "death" || event.team !== "monster") return false;
		return world.monsters.some((monster) => monster.id === event.actorId && monster.def.id === monsterId && (world.party === null || monster.credited.includes(hero.id)));
	});
}
function pathMet(world, objective, events, hero) {
	if (!allHold(world, objective.when, hero)) return false;
	let done;
	switch (objective.type) {
		case "talk":
			done = events.some((event) => event.type === "dialogue_closed" && event.heroes.includes(hero.id) && event.finished && !event.replay && event.npc === objective.npc && (objective.talk === null || event.talk === objective.talk));
			break;
		case "reach":
			done = world.zone.id === objective.zone && hero.alive && distance(hero.pos, objective) <= objective.radius;
			break;
		case "defeat":
			done = died(world, events, objective.monster, hero) || defeated(world, objective.monster, hero);
			break;
		case "moment": done = events.some((event) => event.type === "moment_ended" && event.outcome === "resolved" && event.heroes.includes(hero.id));
	}
	return done;
}
function metPath(world, objective, events, hero) {
	if (!allHold(world, objective.when, hero)) return null;
	return objectivePaths(objective).find((path) => pathMet(world, path, events, hero)) ?? null;
}
function advanceQuests(world, events, hero) {
	const ended = endedActs(world, hero);
	let changed = false;
	for (const quest of world.content.quests.values()) {
		const objective = currentObjective(world, quest, hero);
		if (quest.id === WIGHT.quest && objective?.id === WIGHT.last && hero.hero !== WIGHT.form) continue;
		const path = objective === null ? null : metPath(world, objective, events, hero);
		if (objective === null || path === null) continue;
		advance(world, quest, objective, path, hero);
		changed = true;
	}
	if (!changed) return events.some((event) => (event.type === "flags_changed" || event.type === "level_up") && event.hero === hero.id) && startQuests(world, hero);
	reportEndedActs(world, ended, hero);
	startQuests(world, hero);
	return true;
}
function stepQuests(world) {
	const events = [...world.events];
	if (!partyMembers(world).map((hero) => advanceQuests(world, events, hero)).includes(true) && !events.some((event) => event.type === "cache_opened" && event.note !== void 0)) return;
	refreshNpcs(world);
	spawnPacks(world);
}
// sim/world/story-wards.ts
function combatZone(world) {
	return world.zone.kind !== "town" && world.zone.duel === null && (world.zone.packs.length > 0 || world.zone.moments !== null || world.monsters.length > 0);
}
function objectiveAsksNpc(world, objective, npcId) {
	if (!allHold(world, objective.when)) return false;
	return objectivePaths(objective).some((path) => path.type === "talk" && path.npc === npcId && allHold(world, path.when));
}
function questTalkFor(world, npcId) {
	return activeQuests(world).some((quest) => {
		const objective = currentObjective(world, quest);
		return objective !== null && objectiveAsksNpc(world, objective, npcId);
	});
}
function bossNear(world, npc, ward) {
	return world.monsters.some((monster) => monster.alive && monster.def.boss !== null && (monster.aggro || distance(monster.pos, npc.pos) <= monster.def.aggroRadius + ward.radius));
}
function storyWardFor(world, npc) {
	if (!combatZone(world)) return null;
	if (npc === world.porter || npc.placement === world.scene?.placement || isLeaving(world, npc)) return null;
	if (npc.placement.ward === false) return null;
	const def = npc.placement.ward ?? world.content.world.storyWard;
	if (hasNews(world, npc.def) || questTalkFor(world, npc.def.id)) return def;
	if (world.dialogue !== null && world.dialogue.npcId === npc.id && world.dialogue.replay && !bossNear(world, npc, def)) return def;
	return null;
}
function standingStoryWard(world, ownerId) {
	return world.wards.find((ward) => ward.origin === "story" && ward.ownerId === ownerId && standing(ward)) ?? null;
}
function expired(ward) {
	return ward.def.lifetime !== null && ward.age >= ward.def.lifetime;
}
function syncStoryWards(world, immediate = false) {
	for (const ward of world.wards) if (ward.origin === "story" && ward.lowering === null && !world.npcs.some((npc) => npc.id === ward.ownerId)) lowerWard(ward);
	let raised = false;
	for (const npc of world.npcs) {
		const def = storyWardFor(world, npc);
		const existing = standingStoryWard(world, npc.id);
		if (def === null) {
			if (existing !== null) lowerWard(existing);
			continue;
		}
		if (existing !== null) {
			if (existing.lowering !== null && !expired(existing)) {
				existing.age = wardStrength(existing) * existing.def.rise;
				existing.lowering = null;
				existing.calmed = null;
				raised = true;
			}
			continue;
		}
		const ward = raiseWard(world, def, npc, npc.pos, "story");
		if (immediate) ward.age = def.rise;
		raised = true;
	}
	if (raised) keepOutOfWards(world);
}
// sim/world/exits.ts
function moveExit(world, exitId, pos) {
	const zone = world.zone;
	const exits = [...zone.exits];
	const index = exits.findIndex((exit) => exit.id === exitId);
	const exit = exits[index];
	if (exit === void 0) return;
	exits[index] = {
		...exit,
		x: pos.x,
		z: pos.z
	};
	world.zone = {
		...zone,
		exits
	};
}
function wayBack(content, exit) {
	return content.zones.get(exit.to)?.void?.wayBack ?? [];
}
function exitNeeds(content, exit) {
	const back = wayBack(content, exit);
	return back.length === 0 ? exit.requires : [...exit.requires, ...back];
}
function exitHidesShut(content, exit) {
	return exit.hiddenWhenLocked || wayBack(content, exit).length > 0;
}
function exitShown(world, exit) {
	return !exitHidesShut(world.content, exit) || exitAllowed(world, exit);
}
function exitAllowed(world, exit) {
	if (isStair(exit)) return world.run.way !== void 0;
	const crossing = exit.sets === void 0 ? [world.player] : partyMembers(world);
	const needs = exitNeeds(world.content, exit);
	return crossing.every((hero) => allHold(world, needs, hero));
}
function exitUnder(world, point) {
	return world.zone.exits.find((exit) => Math.hypot(exit.x - point.x, exit.z - point.z) <= exit.radius && exitShown(world, exit)) ?? null;
}
// sim/world/wake.ts
var WAKE_FACING = Math.PI;
var FIRST_STEP = {
	least: 4,
	most: 8
};
var RETURN = {
	exitGap: 2,
	inland: 16
};
function exitBehind(world, met, back) {
	if (met.find.type !== "exit" || !allHold(world, met.when)) return;
	const exitId = met.find.exit;
	const exit = world.zone.exits.find((entry) => entry.id === exitId);
	if (exit === void 0) return;
	const away = exit.radius + RETURN.exitGap;
	const pos = {
		x: world.player.pos.x + back.x * away,
		z: world.player.pos.z + back.z * away
	};
	moveExit(world, exitId, pos);
	world.encounters.push({
		id: met.id,
		walked: 0,
		moving: 0,
		neared: false,
		approached: false,
		pos,
		off: 0,
		groundId: null
	});
}
function returnToShore(world, rules) {
	const shore = rules.shore;
	if (shore === null || !allHold(world, shore.when)) return;
	const back = {
		x: -world.heading.x,
		z: -world.heading.z
	};
	const inland = shore.thin + RETURN.inland;
	world.shore = {
		at: {
			x: world.player.pos.x - back.x * inland,
			z: world.player.pos.z - back.z * inland
		},
		facing: back,
		returned: true
	};
	for (const met of rules.encounters) exitBehind(world, met, back);
}
function beginVoid(world, arrival) {
	const rules = world.zone.void;
	world.wake = rules === null || rules.wake === null || arrival === "return" ? null : {
		elapsed: 0,
		rate: 1,
		plan: rules.wake
	};
	if (rules === null) return;
	if (world.wake !== null) world.player.facing = WAKE_FACING;
	world.player.buffered = EMPTY_BUFFER;
	world.player.held = [];
	world.trail = {
		x: world.player.pos.x,
		z: world.player.pos.z
	};
	world.heading = {
		x: Math.sin(world.player.facing),
		z: Math.cos(world.player.facing)
	};
	world.voidWalked = 0;
	world.voidWaited = 0;
	world.encounters = [];
	world.shore = null;
	world.shoreBlocks = null;
	for (const [key, value] of Object.entries(rules.sets)) world.player.flags[key] ??= value;
	if (arrival === "return") returnToShore(world, rules);
}
var WAKE_BEATS = [
	"stir",
	"front",
	"standing"
];
function share(elapsed, start, length) {
	return Math.min(1, Math.max(0, (elapsed - start) / length));
}
function wakeLength(plan) {
	return plan.still + plan.stir + plan.rise + plan.settle;
}
function beatAt(plan, beat) {
	const riseAt = plan.still + plan.stir;
	return {
		stir: plan.still,
		front: riseAt + plan.rise * plan.front,
		standing: riseAt + plan.rise
	}[beat];
}
function wakeStage(plan, elapsed) {
	const riseAt = plan.still + plan.stir;
	const settleAt = riseAt + plan.rise;
	const frontAt = beatAt(plan, "front");
	return {
		phase: elapsed < plan.still ? "still" : elapsed < riseAt ? "stir" : elapsed < settleAt ? "rise" : "settle",
		stir: share(elapsed, plan.still, plan.stir),
		rise: share(elapsed, riseAt, plan.rise),
		front: share(elapsed, frontAt, settleAt + plan.settle - frontAt),
		settle: share(elapsed, settleAt, plan.settle),
		through: share(elapsed, 0, wakeLength(plan))
	};
}
function beatsBetween(plan, before, after) {
	return WAKE_BEATS.filter((beat) => {
		const at = beatAt(plan, beat);
		return at > before && at <= after;
	});
}
function stepWake(world, dt) {
	const wake = world.wake;
	if (wake === null) return;
	const before = wake.elapsed;
	wake.elapsed += dt * wake.rate;
	for (const beat of beatsBetween(wake.plan, before, wake.elapsed)) world.events.push({
		type: "wake",
		beat
	});
	if (wake.elapsed < wakeLength(wake.plan)) return;
	world.wake = null;
	if (wake.firstStep !== void 0) world.player.buffered = bufferPress(world.player.buffered, {
		command: {
			type: "move",
			held: false,
			dest: wake.firstStep
		},
		rank: "move",
		at: world.time
	});
}
function rememberStep(world, wake, command) {
	if (command.type !== "move" && command.type !== "walk") return;
	const from = world.player.pos;
	const away = distance(from, command.dest);
	const toward = away > 0 ? {
		x: (command.dest.x - from.x) / away,
		z: (command.dest.z - from.z) / away
	} : world.heading;
	const reach = Math.min(FIRST_STEP.most, Math.max(FIRST_STEP.least, away));
	wake.firstStep = {
		x: from.x + toward.x * reach,
		z: from.z + toward.z * reach
	};
}
var NUDGES = /* @__PURE__ */ new Set([
	"move",
	"steer",
	"strike",
	"slot",
	"skill",
	"pickup",
	"flask",
	"use",
	"talk"
]);
function hurryWake(world, command) {
	const wake = world.wake;
	if (wake === null) return;
	rememberStep(world, wake, command);
	if (wake.rate > 1 || wake.elapsed < wake.plan.still || !NUDGES.has(command.type)) return;
	wake.rate = Math.max(1, (wakeLength(wake.plan) - wake.elapsed) / wake.plan.hurry);
}
function acceptsCommand(world, command) {
	if (command.type === "hold" && !command.down) return true;
	if (command.type === "hero" || command.type === "purse") return true;
	if (world.wake !== null) return false;
	return !(world.zone.kind === "void" && command.type === "skill");
}
// sim/world/moment-chest.ts
function goldScale(world, moment) {
	return (1 + world.content.world.scaling.xpPerLevel * (moment.level - 1)) * (1 + world.player.stats.goldFind);
}
function chestSpot(moment) {
	const chest = moment.def.chest;
	return chest === null ? null : {
		x: moment.pos.x + chest.x,
		z: moment.pos.z + chest.z
	};
}
function closedChest(moment) {
	return moment.phase === "awake" && moment.chest === "closed";
}
function chestOf(world, momentId) {
	return world.moments.find((moment) => moment.id === momentId && closedChest(moment)) ?? null;
}
function chestNear(world, point) {
	const rules = world.content.moments.chest;
	const pick = (world.content.props.get(rules.prop)?.blockRadius ?? 0) + world.content.player.radius;
	return world.moments.find((moment) => {
		const spot = chestSpot(moment);
		return closedChest(moment) && spot !== null && distance(point, spot) <= pick;
	}) ?? null;
}
function chestReach(world) {
	const rules = world.content.moments.chest;
	return rules.reach + (world.content.props.get(rules.prop)?.blockRadius ?? 0);
}
function openChest(world, moment) {
	const chest = moment.def.chest;
	const spot = chestSpot(moment);
	if (!closedChest(moment) || chest === null || spot === null) return;
	const gold = Math.round(world.rng.int(chest.goldMin, chest.goldMax) * goldScale(world, moment));
	moment.chest = "opening";
	moment.timeLeft = world.content.moments.chest.open;
	if (gold > 0) dropOnGround(world, spot, {
		kind: "gold",
		amount: gold
	});
	world.events.push({
		type: "chest_opened",
		moment,
		pos: spot,
		gold
	});
}
// sim/world/moment-joining.ts
function joinChance(rule, level) {
	if (rule === void 0 || level < rule.from || level > rule.to) return 0;
	return Math.min(rule.max, rule.perLevel * (level - rule.from + 1));
}
// sim/world/moment-transit.ts
var TRANSIT = {
	samples: 32,
	checkStep: .2,
	turnStep: 12 * DEGREES_TO_RADIANS,
	lead: .5,
	headingSpan: .3,
	seedMix: 2654435761,
	walkerMix: 3266489909,
	crossingMix: 2246822507
};
var TRANSIT_RULES = {
	clips: ["run"],
	pause: {
		min: 1.5,
		max: 4
	},
	pace: {
		min: .85,
		max: 1.1
	},
	margin: .7,
	offset: .6,
	bend: .12,
	clearance: .55,
	chestClearance: 1,
	tries: 40
};
var STILL_PATH = {
	points: [],
	marks: [],
	length: 0
};
function walkGait(rig) {
	let slowest = null;
	rig.gaits.forEach((gait, index) => {
		const held = slowest === null ? void 0 : rig.gaits[slowest];
		if (held === void 0 || gait.groundSpeed < held.groundSpeed) slowest = index;
	});
	return slowest;
}
function echoGait(content, echo) {
	const monster = content.monsters.get(echo.monster);
	if (monster === void 0) return null;
	const rig = content.rigs.get(echo.look?.rig ?? monster.rig);
	const gait = rig === void 0 ? null : walkGait(rig);
	const chosen = gait === null ? void 0 : rig?.gaits[gait];
	if (gait === null || chosen === void 0) return null;
	return {
		gait,
		stride: chosen.groundSpeed * (echo.look?.scale ?? monster.scale)
	};
}
function walksAcross(rules, echo) {
	return rules.clips.includes(echo.pose.clip);
}
function bezier(from, control, to) {
	const points = [];
	const marks = [];
	let length = 0;
	for (let step = 0; step <= TRANSIT.samples; step += 1) {
		const t = step / TRANSIT.samples;
		const a = (1 - t) * (1 - t);
		const b = 2 * (1 - t) * t;
		const c = t * t;
		const point = {
			x: a * from.x + b * control.x + c * to.x,
			z: a * from.z + b * control.z + c * to.z
		};
		const last = points[points.length - 1];
		if (last !== void 0) length += Math.hypot(point.x - last.x, point.z - last.z);
		points.push(point);
		marks.push(length);
	}
	return {
		points,
		marks,
		length
	};
}
function pointAlong(path, along) {
	const first = path.points[0];
	if (first === void 0) return {
		x: 0,
		z: 0
	};
	const reach = Math.min(path.length, Math.max(0, along));
	for (let index = 1; index < path.points.length; index += 1) {
		const end = path.marks[index] ?? path.length;
		if (end < reach && index < path.points.length - 1) continue;
		const start = path.marks[index - 1] ?? 0;
		const a = path.points[index - 1] ?? first;
		const b = path.points[index] ?? a;
		const share = end > start ? (reach - start) / (end - start) : 0;
		return {
			x: a.x + (b.x - a.x) * share,
			z: a.z + (b.z - a.z) * share
		};
	}
	return {
		x: first.x,
		z: first.z
	};
}
function placeAlong(path, along) {
	const pos = pointAlong(path, along);
	const behind = pointAlong(path, along - TRANSIT.headingSpan);
	const ahead = pointAlong(path, along + TRANSIT.headingSpan);
	return {
		pos,
		heading: facingOf({
			x: ahead.x - behind.x,
			z: ahead.z - behind.z
		})
	};
}
function pathGap(path, obstacles, spare) {
	let gap = Infinity;
	const steps = Math.max(1, Math.ceil(path.length / TRANSIT.checkStep));
	for (let step = 0; step <= steps; step += 1) {
		const point = pointAlong(path, step / steps * path.length);
		for (const obstacle of obstacles) gap = Math.min(gap, blockerGap(obstacle.blocker, point.x, point.z) - (spare ? obstacle.clearance : 0));
	}
	return gap;
}
function rim(angle, reach) {
	return {
		x: Math.cos(angle) * reach,
		z: Math.sin(angle) * reach
	};
}
function within(rng, span) {
	return rng.range(span.min, span.max);
}
function rngFor(seed, echo, index) {
	return createRng((seed ^ Math.imul(echo + 1, TRANSIT.walkerMix) ^ Math.imul(index + 1, TRANSIT.crossingMix)) >>> 0);
}
function timed(path, index, enter, rate, stride) {
	const speed = stride * rate;
	return {
		index,
		path,
		enter,
		leave: enter + path.length / speed,
		rate,
		speed
	};
}
function firstCrossing(state, gait, echo, slot) {
	const rate = within(rngFor(state.seed, slot, 0), state.rules.pace);
	const from = {
		x: echo.x,
		z: echo.z
	};
	const ahead = directionOf$1(echo.facingDegrees * DEGREES_TO_RADIANS);
	const reach = state.radius + state.rules.margin;
	const along = from.x * ahead.x + from.z * ahead.z;
	const out = -along + Math.sqrt(Math.max(0, along * along - (from.x * from.x + from.z * from.z - reach * reach)));
	const straight = Math.atan2(from.z + ahead.z * out, from.x + ahead.x * out);
	let best = null;
	let bestGap = -Infinity;
	for (let attempt = 0; attempt < state.rules.tries; attempt += 1) {
		const to = rim(straight + (attempt % 2 === 1 ? 1 : -1) * Math.ceil(attempt / 2) * TRANSIT.turnStep, reach);
		const lead = Math.hypot(to.x - from.x, to.z - from.z) * TRANSIT.lead;
		const path = bezier(from, {
			x: from.x + ahead.x * lead,
			z: from.z + ahead.z * lead
		}, to);
		const gap = pathGap(path, state.obstacles, true);
		if (gap >= 0) return timed(path, 0, 0, rate, gait.stride);
		if (gap > bestGap) {
			best = path;
			bestGap = gap;
		}
	}
	return timed(best ?? STILL_PATH, 0, 0, rate, gait.stride);
}
function nextCrossing(state, gait, slot, previous) {
	const index = previous.index + 1;
	const rng = rngFor(state.seed, slot, index);
	const enter = previous.leave + within(rng, state.rules.pause);
	const rate = within(rng, state.rules.pace);
	const reach = state.radius + state.rules.margin;
	const spread = Math.PI - 2 * Math.acos(state.rules.offset);
	for (let attempt = 0; attempt < state.rules.tries; attempt += 1) {
		const entry = rng.range(0, Math.PI * 2);
		const exit = entry + Math.PI + rng.range(-spread, spread);
		const from = rim(entry, reach);
		const to = rim(exit, reach);
		const span = Math.hypot(to.x - from.x, to.z - from.z);
		const bow = rng.range(-state.rules.bend, state.rules.bend) * state.radius;
		const path = bezier(from, {
			x: (from.x + to.x) / 2 - (to.z - from.z) / span * bow,
			z: (from.z + to.z) / 2 + (to.x - from.x) / span * bow
		}, to);
		if (pathGap(path, state.obstacles, true) >= 0) return timed(path, index, enter, rate, gait.stride);
	}
	return timed(STILL_PATH, index, enter, rate, gait.stride);
}
function place$1(walker, time) {
	const crossing = walker.crossing;
	walker.walking = time >= crossing.enter && time < crossing.leave && crossing.path.length > 0;
	if (!walker.walking) return;
	const placed = placeAlong(crossing.path, (time - crossing.enter) * crossing.speed);
	walker.pos = placed.pos;
	walker.heading = placed.heading;
}
function stepTransit(state, dt) {
	state.time += dt;
	for (const walker of state.walkers) {
		while (state.time >= walker.crossing.leave) walker.crossing = nextCrossing(state, walker, walker.echo, walker.crossing);
		place$1(walker, state.time);
	}
}
function momentObstacles(content, def) {
	const rules = TRANSIT_RULES;
	const list = [];
	for (const placed of def.props) {
		const prop = content.props.get(placed.prop);
		if (prop === void 0) continue;
		for (const blocker of propBlockers(prop, placed.x, placed.z, placed.rotationDegrees)) list.push({
			blocker,
			clearance: rules.clearance
		});
	}
	const box = content.props.get(content.moments.chest.prop);
	if (def.chest !== null && box !== void 0) for (const blocker of propBlockers(box, def.chest.x, def.chest.z, def.chest.rotationDegrees)) list.push({
		blocker,
		clearance: rules.chestClearance
	});
	return list;
}
function createTransit(content, def, obstacles, seed) {
	const rules = TRANSIT_RULES;
	const state = {
		seed,
		radius: def.radius,
		rules,
		obstacles,
		time: 0,
		walkers: []
	};
	def.echoes.forEach((echo, index) => {
		if (!walksAcross(rules, echo)) return;
		const gait = echoGait(content, echo);
		if (gait === null) return;
		const crossing = firstCrossing(state, gait, echo, index);
		const placed = crossing.path.length > 0 ? placeAlong(crossing.path, 0) : {
			pos: {
				x: echo.x,
				z: echo.z
			},
			heading: echo.facingDegrees * DEGREES_TO_RADIANS
		};
		state.walkers.push({
			...gait,
			echo: index,
			crossing,
			pos: placed.pos,
			heading: placed.heading,
			walking: crossing.path.length > 0
		});
	});
	return state.walkers.length === 0 ? null : state;
}
function transitSeed(state, momentId) {
	return (state ^ Math.imul(momentId + 1, TRANSIT.seedMix)) >>> 0;
}
function walkerOf(state, echo) {
	return state?.walkers.find((walker) => walker.echo === echo) ?? null;
}
// sim/world/moment-ground.ts
var MOMENT_GROUND = {
	shoveReach: 6,
	tallProp: 1.5,
	sightMargin: 1,
	sightFrom: 1,
	sightStep: .1,
	slack: 1e-6
};
var extents = /* @__PURE__ */ new WeakMap();
function propExtent(def) {
	const known = extents.get(def);
	if (known !== void 0) return known;
	const points = Math.max(0, ...def.footprints.flat().map((point) => Math.hypot(point.x, point.z)));
	const extent = Math.max(points, def.blockLength / 2 + def.blockRadius);
	extents.set(def, extent);
	return extent;
}
function momentFootprint(world, def) {
	let reach = def.radius;
	for (const placed of def.props) {
		const prop = world.content.props.get(placed.prop);
		if (prop !== void 0) reach = Math.max(reach, Math.hypot(placed.x, placed.z) + propExtent(prop));
	}
	return reach;
}
function segmentGap(from, to, x, z) {
	const dx = to.x - from.x;
	const dz = to.z - from.z;
	const span = dx * dx + dz * dz;
	const along = span <= 0 ? 0 : Math.min(1, Math.max(0, ((x - from.x) * dx + (z - from.z) * dz) / span));
	return Math.hypot(x - (from.x + dx * along), z - (from.z + dz * along));
}
function tallProps(world, counts) {
	const list = [];
	for (const placed of world.zone.props) {
		const def = world.content.props.get(placed.prop);
		if (def === void 0 || def.height < MOMENT_GROUND.tallProp) continue;
		const x = placed.x + world.shift.x;
		const z = placed.z + world.shift.z;
		if (!counts(def, x, z) || !allHold(world, placed.when)) continue;
		list.push(...propBlockers(def, x, z, placed.rotationDegrees));
	}
	return list;
}
function tallBlockersNear(world, from, to, within) {
	return tallProps(world, (def, x, z) => segmentGap(from, to, x, z) <= propExtent(def) + within + MOMENT_GROUND.slack);
}
function clearOfTallProps(world, def, pos) {
	const reach = momentFootprint(world, def);
	return tallBlockersNear(world, pos, pos, reach).every((blocker) => blockerGap(blocker, pos.x, pos.z) >= reach);
}
function inSight(world, from, to) {
	const span = Math.hypot(to.x - from.x, to.z - from.z);
	const tall = tallBlockersNear(world, from, to, MOMENT_GROUND.sightMargin);
	if (tall.length === 0) return true;
	for (let along = MOMENT_GROUND.sightFrom; along < span + MOMENT_GROUND.sightStep; along += MOMENT_GROUND.sightStep) {
		const share = Math.min(1, along / span);
		const x = from.x + (to.x - from.x) * share;
		const z = from.z + (to.z - from.z) * share;
		if (tall.some((blocker) => blockerGap(blocker, x, z) < MOMENT_GROUND.sightMargin)) return false;
	}
	return true;
}
function momentBlockers(world, moment) {
	const list = [];
	for (const placed of moment.def.props) {
		if (!placed.blocks) continue;
		const def = world.content.props.get(placed.prop);
		const blocker = def === void 0 ? null : propBlocker(def, moment.pos.x + placed.x, moment.pos.z + placed.z, placed.rotationDegrees);
		if (blocker !== null) list.push(blocker);
	}
	const chest = moment.def.chest;
	const box = world.content.props.get(world.content.moments.chest.prop);
	if (moment.chest !== "none" && chest !== null && box !== void 0) list.push(...propBlockers(box, moment.pos.x + chest.x, moment.pos.z + chest.z, chest.rotationDegrees));
	return list;
}
function standClear(world, actor) {
	const grid = gridFor(world, actor);
	if (isWalkable(grid, actor.pos.x, actor.pos.z)) return;
	const free = nearestWalkable(grid, actor.pos, MOMENT_GROUND.shoveReach);
	if (free === null) return;
	actor.pos.x = free.x;
	actor.pos.z = free.z;
}
function standJoined(world, actor, reach) {
	const grid = gridFor(world, actor);
	const own = cellIndex(grid, actor.pos.x, actor.pos.z);
	if (own >= 0 && reach[own] === 1) return;
	const spot = nearestReached(grid, reach, actor.pos, MOMENT_GROUND.shoveReach);
	if (spot === null) return;
	actor.pos.x = spot.x;
	actor.pos.z = spot.z;
}
function raiseProps(world, moment) {
	if (moment.blocks !== null) return;
	const blockers = momentBlockers(world, moment);
	if (blockers.length === 0) return;
	moment.blocks = stampBlockers(world.grid, blockers, world.content.player.radius);
	standClear(world, world.player);
	for (const monster of world.monsters) if (monster.alive) standClear(world, monster);
}
function lowerProps(world, moment) {
	if (moment.blocks === null) return;
	liftStamp(world.grid, moment.blocks);
	moment.blocks = null;
}
// sim/content/story.ts
function storyFlagNames(content) {
	const names = new Set(Object.keys(content.world.legacyFlags));
	for (const zone of content.zones.values()) {
		for (const met of zone.void?.encounters ?? []) {
			if (met.find.type !== "item") continue;
			for (const key of Object.keys(met.find.sets)) names.add(key);
			for (const key of Object.keys(met.find.walkPast ?? {})) names.add(key);
		}
		for (const key of Object.keys(zone.flash?.sets ?? {})) names.add(key);
	}
	for (const book of content.books.values()) for (const page of book.pages) for (const key of Object.keys(page.sets)) names.add(key);
	for (const key of roadFlagNames(content)) names.add(key);
	for (const monster of content.monsters.values()) {
		const first = monster.boss?.firstKill?.flag ?? null;
		if (first !== null) names.add(first);
	}
	return names;
}
function encounterProblems(content, zone, met) {
	const at = `zone ${zone.id} encounter ${met.id}`;
	let problems = [];
	switch (met.find.type) {
		case "item":
			if (!content.itemBases.has(met.find.item)) problems = [`${at} finds unknown item ${met.find.item}`];
			break;
		case "exit": {
			const exitId = met.find.exit;
			if (!zone.exits.some((exit) => exit.id === exitId)) problems = [`${at} places unknown exit ${exitId}`];
			break;
		}
	}
	return problems;
}
function storyProblems(content) {
	const problems = [];
	for (const base of content.itemBases.values()) {
		const at = `item ${base.id}`;
		if ([
			base.slot,
			base.book,
			base.use
		].filter((kind) => kind !== null).length !== 1) problems.push(`${at} must have exactly one of a slot, a book or a use`);
		if (base.book !== null && !content.books.has(base.book)) problems.push(`${at} is unknown book ${base.book}`);
		if (base.book !== null && base.dropWeight > 0) problems.push(`${at} is a book and cannot drop at random`);
	}
	const shelved = new Set([...content.itemBases.values()].flatMap((base) => base.book === null ? [] : [base.book]));
	for (const book of content.books.values()) if (!shelved.has(book.id)) problems.push(`book ${book.id} is not the book of any item`);
	for (const zone of content.zones.values()) for (const met of zone.void?.encounters ?? []) problems.push(...encounterProblems(content, zone, met));
	return problems;
}
function bookOf(content, base) {
	return base === null || base.book === null ? null : content.books.get(base.book) ?? null;
}
// sim/world/story.ts
function setFlags(world, sets) {
	if (!writeFlags(world, sets)) return;
	if (boonTouches(world.content, Object.keys(sets))) refreshHero(world, world.player);
	startQuests(world);
	refreshNpcs(world);
	spawnPacks(world);
}
function carriedBook(world, bookId) {
	for (const item of world.player.inventory) {
		if (item === null) continue;
		const base = world.content.itemBases.get(item.base) ?? null;
		const book = bookOf(world.content, base);
		if (book?.id === bookId) return book;
	}
	return null;
}
function readablePages(world, book) {
	return book.pages.filter((page) => allHold(world, page.when));
}
function readPage(world, bookId, pageId) {
	const book = carriedBook(world, bookId);
	if (book === null) return;
	const page = readablePages(world, book).find((entry) => entry.id === pageId);
	if (page !== void 0) setFlags(world, page.sets);
}
// sim/world/moments.ts
var MOMENTS = {
	placementTries: 100,
	aimedTries: 60,
	firstAreaTries: 400,
	nearRings: 4,
	ringTries: 400,
	nearWiden: 1.25,
	retry: 2,
	startLifeMin: .35,
	startLifeMax: 1,
	settle: 1.2,
	wakeDepth: .7,
	presence: 1.4,
	awayLimit: 6,
	strayLimit: 15,
	strayReach: 2.6,
	breather: 40,
	calmDetour: 30
};
var NO_LOOT = {
	goldChance: 0,
	goldMin: 0,
	goldMax: 0,
	itemChance: 0
};
function fieldOf$2(world) {
	return world.zone.moments;
}
function live(world) {
	return world.moments.filter((moment) => moment.phase !== "fading").length;
}
function nextInterval(world, field) {
	return world.rng.range(field.interval.min, field.interval.max);
}
function figuresOf(def, centre) {
	return def.echoes.map((entry, index) => ({
		echo: index,
		pos: {
			x: centre.x + entry.x,
			z: centre.z + entry.z
		},
		facing: entry.facingDegrees * DEGREES_TO_RADIANS,
		turned: false,
		monsterId: null
	}));
}
function begin$2(world, def, pos, combat, mark) {
	const library = world.content.moments;
	const moment = {
		id: world.nextId,
		def,
		combat,
		level: monsterLevel(world),
		pos: {
			x: pos.x,
			z: pos.z
		},
		phase: mark ? "mark" : "dormant",
		timeLeft: mark ? library.telegraph : def.lifetime * world.rng.range(MOMENTS.startLifeMin, MOMENTS.startLifeMax),
		phaseTime: 0,
		armed: distance(world.player.pos, pos) >= def.radius,
		closest: distance(world.player.pos, pos),
		away: 0,
		entered: false,
		strayed: null,
		bounty: 0,
		full: 0,
		reduced: null,
		blocks: null,
		outcome: null,
		chest: "none",
		figures: figuresOf(def, pos),
		transit: null
	};
	world.nextId += 1;
	world.moments.push(moment);
	if (mark) world.events.push({
		type: "moment_mark",
		moment
	});
	else raiseProps(world, moment);
	return moment;
}
function pickArea(world, areas) {
	return pickWeighted(world.rng, areas.map((area) => ({
		...area,
		weight: area.radius * area.radius
	})));
}
function pointIn(world, area) {
	const angle = world.rng.range(0, Math.PI * 2);
	const reach = area.radius * Math.sqrt(world.rng.next());
	return {
		x: area.x + world.shift.x + Math.cos(angle) * reach,
		z: area.z + world.shift.z + Math.sin(angle) * reach
	};
}
function serves(world, prop) {
	const def = world.content.props.get(prop);
	return def !== void 0 && def.service !== null;
}
function safeSpots(world, clearance) {
	const zone = world.zone;
	const spots = world.npcs.map((npc) => ({
		at: npc.pos,
		clear: clearance.safe
	}));
	if (zone.waypoint !== null) spots.push({
		at: zone.waypoint,
		clear: clearance.waypoint
	});
	for (const placed of zone.props) if (serves(world, placed.prop)) spots.push({
		at: placed,
		clear: clearance.safe
	});
	return spots.map((spot) => ({
		at: {
			x: spot.at.x + world.shift.x,
			z: spot.at.z + world.shift.z
		},
		clear: spot.clear
	}));
}
function nearAngle(world, near, aimed) {
	if (near.bearing === null || !aimed) return world.rng.range(0, Math.PI * 2);
	const spread = near.bearing.spreadDegrees * Math.PI / 180;
	return Math.atan2(near.bearing.z, near.bearing.x) + world.rng.range(-spread, spread);
}
function pointNear(world, near, aimed) {
	const angle = nearAngle(world, near, aimed);
	const reach = world.rng.range(near.min, near.max);
	return {
		x: world.player.pos.x + Math.cos(angle) * reach,
		z: world.player.pos.z + Math.sin(angle) * reach
	};
}
function roomFor(world, field, def, pos) {
	if (!isWalkable(world.grid, pos.x, pos.z)) return false;
	if (safeSpots(world, field.clearance).some((spot) => distance(spot.at, pos) < def.radius + spot.clear)) return false;
	const bubble = sureHolds(world, field) ? def.radius : 0;
	if (world.monsters.some((monster) => monster.alive && monster.def.faction !== world.content.moments.faction && distance(monster.pos, pos) < monster.def.aggroRadius + bubble + field.clearance.packs)) return false;
	if (world.zone.exits.some((exit) => distance(exit, pos) < def.radius + field.clearance.exits)) return false;
	if (!clearOfTallProps(world, def, pos)) return false;
	return world.moments.every((other) => distance(other.pos, pos) >= def.radius + other.def.radius + field.clearance.between);
}
function clear(world, field, def, pos) {
	if (!roomFor(world, field, def, pos)) return false;
	if (distance(world.player.pos, pos) < def.radius + field.clearance.hero) return false;
	return !field.avoid.some((keep) => distance({
		x: keep.x + world.shift.x,
		z: keep.z + world.shift.z
	}, pos) < def.radius + keep.radius);
}
function clearNear(world, field, def, pos) {
	return roomFor(world, field, def, pos) && lineWalkable(world.grid, world.player.pos, pos) && inSight(world, world.player.pos, pos);
}
function nearRing(near, ring) {
	return ring === 0 ? near : {
		...near,
		min: near.max * MOMENTS.nearWiden ** (ring - 1),
		max: near.max * MOMENTS.nearWiden ** ring
	};
}
function spotBeside(world, field, def, near) {
	for (let ring = 0; ring < MOMENTS.nearRings; ring += 1) {
		const around = nearRing(near, ring);
		for (let attempt = 0; attempt < MOMENTS.ringTries; attempt += 1) {
			const pos = pointNear(world, around, ring === 0 && attempt < MOMENTS.aimedTries);
			if (clearNear(world, field, def, pos)) return pos;
		}
	}
	return null;
}
function reachableInSight(world, pos) {
	return inSight(world, world.player.pos, pos) && findPath(world.grid, world.player.pos, pos).length > 0;
}
function sureHolds(world, field) {
	return field !== null && field.combat && field.sure.length > 0 && allHold(world, field.sure);
}
function canTurn(def) {
	return def.turnChance > 0 && def.echoes.some((entry) => entry.turns);
}
function pickDef(world, field) {
	const table = field.table.filter((entry) => allHold(world, entry.when ?? []));
	const fights = table.filter((entry) => {
		const def = world.content.moments.defs.get(entry.moment);
		return def !== void 0 && canTurn(def);
	});
	const sure = sureHolds(world, field);
	const entry = pickWeighted(world.rng, sure && field.first.length > 0 ? field.first : sure && fights.length > 0 ? fights : table);
	return entry === null ? null : world.content.moments.defs.get(entry.moment) ?? null;
}
function place(world, field, mark) {
	const def = pickDef(world, field);
	if (def === null) return null;
	const near = sureHolds(world, field) && world.player.alive ? field.near : null;
	const beside = near === null ? null : spotBeside(world, field, def, near);
	if (beside !== null) return begin$2(world, def, beside, field.combat, mark);
	const areaTries = near === null ? MOMENTS.placementTries : MOMENTS.firstAreaTries;
	for (let attempt = 0; attempt < areaTries; attempt += 1) {
		const area = pickArea(world, field.areas);
		if (area === null) return null;
		const pos = pointIn(world, area);
		if (clear(world, field, def, pos) && (near === null || reachableInSight(world, pos))) return begin$2(world, def, pos, field.combat, mark);
	}
	return null;
}
function echoDef(world, entry) {
	const base = world.content.monsters.get(entry.monster);
	if (base === void 0) return null;
	const echo = {
		...base,
		faction: world.content.moments.faction,
		loot: NO_LOOT,
		summon: null,
		boss: null,
		xp: 0,
		poise: {
			...base.poise,
			knockback: base.poise.knockback * world.content.moments.echoKnockback
		}
	};
	return entry.look === null ? echo : {
		...echo,
		rig: entry.look.rig,
		scale: entry.look.scale,
		gear: entry.look.gear,
		wear: entry.look.wear
	};
}
function turning(world, moment, sure) {
	const able = moment.figures.filter((figure) => moment.def.echoes[figure.echo]?.turns === true);
	const rolled = able.filter(() => world.rng.chance(moment.def.turnChance));
	const first = able[0];
	if (rolled.length === 0) return first !== void 0 && sure ? [first] : rolled;
	const joins = sure ? 0 : joinChance(world.content.moments.joining, moment.level);
	return joins === 0 ? rolled : able.filter((figure) => rolled.includes(figure) || world.rng.chance(joins));
}
function turn(world, moment, sure) {
	if (!moment.combat) return [];
	const packId = world.nextPackId;
	world.nextPackId += 1;
	const turned = [];
	const rising = [];
	for (const figure of turning(world, moment, sure)) {
		const entry = moment.def.echoes[figure.echo];
		const def = entry === void 0 ? null : echoDef(world, entry);
		if (entry !== void 0 && def !== null) rising.push({
			figure,
			entry,
			def
		});
	}
	const bases = rising.map((one) => one.def);
	const ranked = world.zone.ranks && !sure && ranksHere(bases) ? rankPack(world.content, world.rng, rollRank(world.content.packRanks, world.rng, monsterLevel(world)), bases, monsterLevel(world)) : bases;
	const reach = reachFrom(routedGrid(world.grid), world.player.pos);
	rising.forEach(({ figure, entry, def: base }, index) => {
		const def = ranked[index] ?? base;
		const monster = spawnMonster(world, def, packId, figure.pos, {
			summonerId: null,
			scatter: 0,
			revived: false,
			level: monsterLevel(world)
		});
		standClear(world, monster);
		standJoined(world, monster, reach);
		monster.facing = figure.facing;
		monster.aggro = true;
		monster.foeId = world.player.id;
		monster.restTime = world.content.moments.rouse + turned.length * world.content.moments.stagger;
		const xp = (world.content.monsters.get(entry.monster)?.xp ?? 0) * (def.rank?.xp ?? 1);
		moment.bounty += killXp(world, xp, monster.level);
		moment.full += killXp(world, xp, monster.level, 1);
		moment.reduced = killReduction(world, monster.level) ?? moment.reduced;
		world.events.push({
			type: "aggro",
			monsterId: monster.id
		});
		figure.turned = true;
		figure.monsterId = monster.id;
		turned.push(monster.id);
	});
	return turned;
}
function zoneObstacles(world, moment) {
	const rules = TRANSIT_RULES;
	const list = [];
	for (const placed of world.zone.props) {
		const def = world.content.props.get(placed.prop);
		if (def === void 0 || !allHold(world, placed.when)) continue;
		for (const blocker of propBlockers(def, placed.x + world.shift.x - moment.pos.x, placed.z + world.shift.z - moment.pos.z, placed.rotationDegrees)) if (blockerGap(blocker, 0, 0) < moment.def.radius + rules.margin) list.push({
			blocker,
			clearance: rules.clearance
		});
	}
	return list;
}
function startTransit(world, moment) {
	return createTransit(world.content, moment.def, [...momentObstacles(world.content, moment.def), ...zoneObstacles(world, moment)], transitSeed(world.rng.state(), moment.id));
}
function wakeMoment(world, moment, sure) {
	moment.phase = "awake";
	moment.entered = true;
	moment.stood = 0;
	moment.timeLeft = moment.def.awake;
	moment.phaseTime = 0;
	const turned = turn(world, moment, sure);
	const player = world.player;
	if (sure && turned.length > 0 && !staged(world, moment) && !isLoose(moment) && player.intent.type === "move" && distance(player.intent.dest, moment.pos) > moment.def.radius) {
		player.intent = { type: "idle" };
		player.path = [];
	}
	if (turned.length === 0) moment.transit = startTransit(world, moment);
	world.events.push({
		type: "moment_woke",
		moment,
		turned
	});
	if (turned.length > 0 || !moment.combat || moment.def.chest === null) return;
	moment.chest = "closed";
	moment.timeLeft = world.content.moments.chest.linger;
	lowerProps(world, moment);
	raiseProps(world, moment);
	world.events.push({
		type: "moment_chest",
		moment
	});
}
function echoMonsters(world, moment) {
	const ids = new Set(moment.figures.flatMap((figure) => figure.monsterId === null ? [] : [figure.monsterId]));
	return world.monsters.filter((monster) => ids.has(monster.id));
}
function removeEchoes(world, moment, onlyLiving) {
	const gone = new Set(echoMonsters(world, moment).filter((monster) => !onlyLiving || monster.alive).map((monster) => monster.id));
	if (gone.size === 0) return;
	for (const id of gone) world.events.push({
		type: "monster_remove",
		monsterId: id
	});
	world.monsters = world.monsters.filter((monster) => !gone.has(monster.id));
	for (const projectile of world.projectiles) if (gone.has(projectile.ownerId)) world.events.push({
		type: "projectile_end",
		id: projectile.id,
		pos: { ...projectile.pos },
		hit: false,
		skill: projectile.skill
	});
	world.projectiles = world.projectiles.filter((projectile) => !gone.has(projectile.ownerId));
	world.shots = world.shots.filter((shot) => !gone.has(shot.projectile.ownerId));
	world.echoes = world.echoes.filter((echo) => !gone.has(echo.ownerId));
}
function reward(world, moment, share, items) {
	const table = moment.def.reward;
	const gold = Math.round(world.rng.int(table.goldMin, table.goldMax) * goldScale(world, moment) * share);
	if (gold > 0) dropOnGround(world, moment.pos, {
		kind: "gold",
		amount: gold
	});
	if (!items) return;
	for (let index = 0; index < table.items; index += 1) {
		if (!world.rng.chance(table.itemChance)) continue;
		const item = rollDrop(world, moment.level, table.rarity, {
			kind: "moment",
			moment: moment.def.id,
			zone: world.zone.id
		});
		if (item === null) continue;
		dropOnGround(world, moment.pos, {
			kind: "item",
			item
		});
	}
}
function end(world, moment, outcome) {
	if (outcome === "played" && moment.combat && moment.chest === "none") reward(world, moment, world.content.moments.playedShare, false);
	if (outcome === "resolved") {
		if (sureHolds(world, fieldOf$2(world))) world.strikeTimer = Math.max(world.strikeTimer, MOMENTS.breather);
		reward(world, moment, 1, true);
		const earned = Math.max(moment.bounty, xpToReach(world.content.player.xp, world.player.level, world.player.xp, moment.def.reward.raisesTo ?? 0));
		if (earned > 0) grantXp(world, earned, bountyReduction(earned, moment.full, moment.reduced));
		setFlags(world, world.content.moments.cleared);
	}
	if ((outcome === "left" || outcome === "faded") && sureHolds(world, fieldOf$2(world))) world.strikeTimer = world.content.moments.comeback;
	removeEchoes(world, moment, true);
	moment.phase = "fading";
	moment.outcome = outcome;
	moment.timeLeft = world.content.moments.fade;
	moment.phaseTime = 0;
	world.events.push({
		type: "moment_ended",
		moment,
		outcome,
		heroes: besideFirst(world)
	});
}
function stepChest(world, moment) {
	if (moment.timeLeft > 0) return;
	if (moment.chest === "opening") {
		moment.chest = "opened";
		end(world, moment, "opened");
		return;
	}
	end(world, moment, "played");
}
function staged(world, moment) {
	const scene = world.scene;
	return scene !== null && scene.momentId === moment.id && (scene.phase === "fight" || scene.phase === "strike");
}
function noteStray(world, moment, inside, dt) {
	if (inside) moment.strayed = null;
	else if (moment.strayed !== null) moment.strayed += dt;
	else if (moment.entered && !staged(world, moment)) moment.strayed = 0;
	moment.entered = inside || moment.entered && moment.strayed === null;
}
function waitsFor(world, moment, strayed, reach) {
	return sureHolds(world, fieldOf$2(world)) && strayed < MOMENTS.strayLimit && reach <= moment.def.radius * MOMENTS.strayReach;
}
function strayedFromFight(world) {
	return world.player.alive && world.moments.some((moment) => moment.phase === "awake" && moment.strayed !== null);
}
function followsAgain(world, moment, reach, dt) {
	if (moment.entered || moment.strayed !== null || reach <= moment.def.radius || !sureHolds(world, fieldOf$2(world))) return;
	noteWait(world, moment, dt);
	if (!comesOut(world, moment)) return;
	moment.loose = true;
	moment.closest = reach;
}
function stepDormant(world, moment, inside, deep, dt) {
	const sure = sureHolds(world, fieldOf$2(world));
	if (!inside) moment.armed = true;
	if (deep && (moment.armed || moment.phaseTime >= MOMENTS.settle)) {
		wakeMoment(world, moment, sure);
		return;
	}
	if (sure && world.player.alive && !staged(world, moment)) {
		noteWait(world, moment, dt);
		if (comesOut(world, moment)) {
			moment.loose = !inside;
			wakeMoment(world, moment, sure);
			return;
		}
		if (leftBehind(world, moment)) {
			end(world, moment, "faded");
			return;
		}
	}
	if (moment.timeLeft <= 0) end(world, moment, "faded");
}
function stepAwake(world, moment, dt) {
	if (moment.chest === "closed" || moment.chest === "opening") {
		stepChest(world, moment);
		return;
	}
	const turned = moment.figures.some((figure) => figure.turned);
	const fighting = turned && echoMonsters(world, moment).some((monster) => monster.alive);
	if (turned && !fighting) {
		end(world, moment, "resolved");
		return;
	}
	if (world.player.alive) {
		const reach = distance(world.player.pos, moment.pos);
		if (fighting) followsAgain(world, moment, reach, dt);
		noteStray(world, moment, reach <= (isLoose(moment) ? looseReach(moment) : moment.def.radius), dt);
		if (moment.strayed !== null && !(fighting && waitsFor(world, moment, moment.strayed, reach))) {
			end(world, moment, "left");
			return;
		}
	}
	moment.away = world.player.alive && distance(world.player.pos, moment.pos) < moment.def.radius * MOMENTS.presence ? 0 : moment.away + dt;
	const held = fighting && (sureHolds(world, world.zone.moments) || moment.away < MOMENTS.awayLimit);
	if (moment.timeLeft <= 0 && !held) end(world, moment, turned ? "expired" : "played");
}
function stepMoment(world, moment, dt) {
	if (moment.transit !== null) stepTransit(moment.transit, dt);
	moment.timeLeft -= dt;
	moment.phaseTime += dt;
	const reach = world.player.alive ? distance(world.player.pos, moment.pos) : Infinity;
	const inside = reach < moment.def.radius;
	const deep = reach < moment.def.radius * MOMENTS.wakeDepth;
	switch (moment.phase) {
		case "mark":
			noteReach(world, moment);
			if (moment.timeLeft > 0) return true;
			moment.phase = "dormant";
			moment.timeLeft = moment.def.lifetime;
			moment.phaseTime = 0;
			moment.armed = !inside;
			raiseProps(world, moment);
			world.events.push({
				type: "moment_strike",
				moment
			});
			return true;
		case "dormant":
			stepDormant(world, moment, inside, deep, dt);
			return true;
		case "awake":
			stepAwake(world, moment, dt);
			return true;
		case "fading":
			if (moment.timeLeft > 0) return true;
			removeEchoes(world, moment, false);
			lowerProps(world, moment);
			world.events.push({
				type: "moment_gone",
				momentId: moment.id
			});
			return false;
	}
	return true;
}
function stepMoments(world, dt) {
	world.moments = world.moments.filter((moment) => stepMoment(world, moment, dt));
	const field = fieldOf$2(world);
	if (field === null || live(world) >= (sureHolds(world, field) ? 1 : field.max)) return;
	world.strikeTimer -= dt;
	if (world.strikeTimer > 0) return;
	world.strikeTimer = nextInterval(world, field);
	const missed = place(world, field, true) === null;
	world.strikeMisses = missed ? world.strikeMisses + 1 : 0;
	if (missed) world.strikeTimer = Math.min(world.strikeTimer, MOMENTS.retry);
}
function awakeAround(world) {
	if (!world.player.alive) return [];
	return world.moments.filter((moment) => moment.phase === "awake" && !isLoose(moment) && distance(world.player.pos, moment.pos) < moment.def.radius);
}
function insideAwakeMoment(world) {
	return awakeAround(world).length > 0;
}
function insideChestMoment(world) {
	return awakeAround(world).some((moment) => moment.chest === "closed");
}
function clearMoments(world) {
	for (const moment of world.moments) {
		removeEchoes(world, moment, false);
		lowerProps(world, moment);
		world.events.push({
			type: "moment_gone",
			momentId: moment.id
		});
	}
	world.moments = [];
}
function startMoments(world) {
	clearMoments(world);
	const field = fieldOf$2(world);
	world.strikeTimer = field === null ? 0 : sureHolds(world, field) ? field.grace : Math.max(field.grace, nextInterval(world, field));
	if (field === null) return;
	for (let index = 0; index < field.start; index += 1) place(world, field, false);
}
function forceStrike(world, at, momentId) {
	const field = fieldOf$2(world);
	const def = (momentId === null ? void 0 : world.content.moments.defs.get(momentId)) ?? (field === null ? null : pickDef(world, field)) ?? [...world.content.moments.defs.values()][0] ?? null;
	if (def === null) return null;
	return begin$2(world, def, at, field?.combat ?? true, true);
}
function restEchoes(world) {
	for (const moment of world.moments) {
		moment.entered = false;
		moment.strayed = null;
		moment.loose = false;
		moment.stood = 0;
		echoMonsters(world, moment).forEach((monster, order) => {
			monster.restTime = world.content.moments.rouse + order * world.content.moments.stagger;
		});
	}
}
function momentOfEcho(world, monsterId) {
	return world.moments.find((moment) => moment.figures.some((figure) => figure.monsterId === monsterId)) ?? null;
}
function momentFade(world, moment) {
	return moment.phase === "fading" ? Math.min(1, moment.phaseTime / world.content.moments.fade) : 0;
}
function echoFade(world, monsterId) {
	const moment = momentOfEcho(world, monsterId);
	return moment === null ? 0 : momentFade(world, moment);
}
function shiftMoments(world, by) {
	for (const moment of world.moments) {
		moment.pos = {
			x: moment.pos.x + by.x,
			z: moment.pos.z + by.z
		};
		for (const figure of moment.figures) figure.pos = {
			x: figure.pos.x + by.x,
			z: figure.pos.z + by.z
		};
		for (const monster of echoMonsters(world, moment)) {
			monster.pos = {
				x: monster.pos.x + by.x,
				z: monster.pos.z + by.z
			};
			monster.lastPos = {
				x: monster.lastPos.x + by.x,
				z: monster.lastPos.z + by.z
			};
			monster.path = [];
		}
	}
}
function fightZones(content) {
	return [...content.zones.values()].filter((zone) => zone.moments?.combat === true).map((zone) => zone.id);
}
function staysCalm(moment) {
	return moment.phase === "awake" ? !moment.figures.some((figure) => figure.turned) : !canTurn(moment.def);
}
function spent(moment) {
	return moment.phase === "fading" || moment.phase === "awake" && moment.chest !== "closed" && staysCalm(moment);
}
function nearestFight(world) {
	const wayTo = (moment) => distance(world.player.pos, moment.pos) + (staysCalm(moment) ? MOMENTS.calmDetour : 0);
	return world.moments.filter((moment) => moment.combat && !spent(moment)).toSorted((a, b) => wayTo(a) - wayTo(b))[0] ?? null;
}
function strikeGround(world) {
	const field = fieldOf$2(world);
	if (field === null || !field.combat || field.near !== null && sureHolds(world, field)) return null;
	const widest = field.areas.toSorted((a, b) => b.radius - a.radius)[0];
	return widest === void 0 ? null : {
		x: widest.x + world.shift.x,
		z: widest.z + world.shift.z,
		radius: widest.radius
	};
}
// sim/world/npc-routine.ts
var ROUTINE = { atStop: .01 };
function stepNpcRoutine(grid, npc, routine, dt) {
	if (dt <= 0) {
		routine.action = null;
		return;
	}
	if (npc.route.length > 0) return;
	const stop = routine.def.stops[routine.stop];
	if (stop === void 0) return;
	const atStop = distance(npc.pos, stop) < ROUTINE.atStop;
	if (routine.remaining !== null) {
		routine.remaining -= dt;
		if (routine.remaining <= 0) {
			routine.stop = (routine.stop + 1) % routine.def.stops.length;
			routine.remaining = null;
			routine.action = null;
			return;
		}
	} else {
		if (!atStop) {
			const route = findPath(grid, npc.pos, stop);
			const end = route.at(-1);
			if (end !== void 0 && distance(end, stop) < ROUTINE.atStop) {
				npc.route = route;
				npc.pace = routine.def.pace;
				return;
			}
		}
		routine.remaining = stop.wait;
		npc.pace = 0;
	}
	if (atStop) {
		npc.facing = stop.facingDegrees * DEGREES_TO_RADIANS;
		routine.action = stop.action;
	}
}
// sim/world/npc-walk.ts
var NPC_WALK = {
	settle: 1e-6,
	beside: 1.4,
	behind: .6,
	reach: 3,
	porterTurnRate: 9
};
var WICK_WALK = {
	id: "wick",
	greetRange: 9,
	stopRange: 2.6,
	leash: 5.5,
	stepFloor: .6,
	greetPace: 1.8,
	departPace: 2.4,
	departStep: 14,
	departReach: 6,
	facingRest: .001
};
function faceToward(npc, target) {
	const dx = target.x - npc.pos.x;
	const dz = target.z - npc.pos.z;
	if (Math.hypot(dx, dz) > WICK_WALK.facingRest) npc.facing = facingOf({
		x: dx,
		z: dz
	});
}
function clampLeash(home, point, leash) {
	if (distance(home, point) <= leash) return point;
	const dir = normalize({
		x: point.x - home.x,
		z: point.z - home.z
	}, {
		x: 1,
		z: 0
	});
	return {
		x: home.x + dir.x * leash,
		z: home.z + dir.z * leash
	};
}
function stepWick(world, npc, talking) {
	if (talking) return;
	if (isLeaving(world, npc)) {
		if (npc.route.length > 0) return;
		const exit = world.zone.exits.find((candidate) => candidate.id === "up") ?? world.zone.exits[0];
		if (exit === void 0) return;
		const toward = normalize({
			x: exit.x - npc.pos.x,
			z: exit.z - npc.pos.z
		}, {
			x: 0,
			z: -1
		});
		const step = Math.min(WICK_WALK.departStep, distance(npc.pos, exit));
		const goal = nearestWalkable(world.grid, {
			x: npc.pos.x + toward.x * step,
			z: npc.pos.z + toward.z * step
		}, WICK_WALK.departReach);
		if (goal === null) return;
		const path = findPath(world.grid, npc.pos, goal);
		if (path.length === 0) return;
		npc.route = path;
		npc.pace = WICK_WALK.departPace;
		return;
	}
	const home = {
		x: npc.placement.x,
		z: npc.placement.z
	};
	const hero = world.player.pos;
	const gap = distance(npc.pos, hero);
	if (world.zone.id === world.content.world.town) return;
	if (gap <= WICK_WALK.stopRange) {
		npc.route = [];
		npc.pace = 0;
		faceToward(npc, hero);
		return;
	}
	if (gap > WICK_WALK.greetRange || npc.route.length > 0) return;
	const fromHero = normalize({
		x: npc.pos.x - hero.x,
		z: npc.pos.z - hero.z
	}, {
		x: 1,
		z: 0
	});
	const meet = clampLeash(home, {
		x: hero.x + fromHero.x * WICK_WALK.stopRange,
		z: hero.z + fromHero.z * WICK_WALK.stopRange
	}, WICK_WALK.leash);
	if (distance(npc.pos, meet) <= WICK_WALK.stepFloor) {
		faceToward(npc, hero);
		return;
	}
	const spot = nearestWalkable(world.grid, meet, NPC_WALK.reach);
	if (spot === null) return;
	const path = findPath(world.grid, npc.pos, spot);
	if (path.length > 0) {
		npc.route = path;
		npc.pace = WICK_WALK.greetPace;
	}
}
function walkNpc(npc, dt, turnRate) {
	const from = {
		x: npc.pos.x,
		z: npc.pos.z
	};
	let travel = npc.pace * dt;
	while (travel > 0) {
		const next = npc.route[0];
		if (next === void 0) break;
		const gap = distance(npc.pos, next);
		if (gap <= travel) {
			npc.pos.x = next.x;
			npc.pos.z = next.z;
			npc.route.shift();
			travel -= gap;
			continue;
		}
		npc.pos.x += (next.x - npc.pos.x) / gap * travel;
		npc.pos.z += (next.z - npc.pos.z) / gap * travel;
		travel = 0;
	}
	const moved = distance(from, npc.pos);
	const walking = moved > NPC_WALK.settle;
	if (walking) {
		const heading = facingOf({
			x: npc.pos.x - from.x,
			z: npc.pos.z - from.z
		});
		npc.facing = turnRate === void 0 ? heading : turnToward(npc.facing, heading, turnRate * dt);
	}
	npc.motion = walking ? "stride" : "still";
	npc.gait = walking && dt > 0 ? moved / dt : 0;
}
function stepNpcs(world, dt) {
	const staged = world.scene?.npcId ?? null;
	for (const npc of world.npcs) {
		const talking = world.dialogue?.npcId === npc.id;
		if (npc.id !== staged && npc !== world.porter && npc.routine !== null && !isLeaving(world, npc)) {
			const approaching = world.player.intent.type === "talk" && world.player.intent.npcId === npc.id;
			const serving = world.service?.owner === npc.def.id;
			const paused = talking || approaching || serving;
			if (serving) faceToward(npc, world.player.pos);
			stepNpcRoutine(world.grid, npc, npc.routine, paused ? 0 : dt);
			walkNpc(npc, paused ? 0 : dt);
			continue;
		}
		if (npc.def.id === WICK_WALK.id && npc.id !== staged) stepWick(world, npc, talking);
		const homing = npc !== world.porter && npc.id !== staged && npc.def.id !== WICK_WALK.id && npc.route.length > 0;
		walkNpc(npc, talking ? 0 : dt, npc === world.porter ? NPC_WALK.porterTurnRate : void 0);
		if (homing && npc.route.length === 0) {
			npc.facing = npc.homeFacing;
			npc.pace = 0;
		}
	}
}
function arriveWith(world, escort) {
	const npc = world.npcs.find((candidate) => candidate.def.id === escort.npc);
	if (npc === void 0) return;
	const home = {
		x: npc.placement.x,
		z: npc.placement.z
	};
	const hero = world.player.pos;
	const toward = normalize({
		x: home.x - hero.x,
		z: home.z - hero.z
	}, {
		x: 1,
		z: 0
	});
	const aside = {
		x: hero.x - toward.z * NPC_WALK.beside - toward.x * NPC_WALK.behind,
		z: hero.z + toward.x * NPC_WALK.beside - toward.z * NPC_WALK.behind
	};
	const start = nearestWalkable(world.grid, aside, NPC_WALK.reach) ?? {
		x: hero.x,
		z: hero.z
	};
	npc.pos.x = start.x;
	npc.pos.z = start.z;
	npc.facing = facingOf(toward);
	npc.route = findPath(world.grid, start, home);
	npc.pace = escort.pace;
}
// sim/world/bubble.ts
var BUBBLE = {
	rest: 1e-6,
	easeSpeed: 3
};
function inward(actor, centre, limit) {
	const dx = actor.pos.x - centre.x;
	const dz = actor.pos.z - centre.z;
	const reach = Math.hypot(dx, dz);
	if (reach <= limit || reach < BUBBLE.rest) return;
	const nx = dx / reach;
	const nz = dz / reach;
	actor.pos.x = centre.x + nx * limit;
	actor.pos.z = centre.z + nz * limit;
	const outward = actor.knock.x * nx + actor.knock.z * nz;
	if (outward <= 0) return;
	actor.knock.x -= nx * outward;
	actor.knock.z -= nz * outward;
}
function heldIn(world, start) {
	return world.moments.find((moment) => moment.phase === "awake" && moment.entered && !isLoose(moment) && distance(start, moment.pos) <= moment.def.radius) ?? null;
}
function bindEchoes(world, dt, starts) {
	for (const moment of world.moments) {
		if (moment.phase !== "awake") continue;
		for (const monster of echoMonsters(world, moment)) {
			const limit = shellLimit(moment, monster.radius);
			const stray = distance(starts.get(monster) ?? monster.pos, moment.pos) - limit;
			if (stray <= BUBBLE.rest) {
				inward(monster, moment.pos, limit);
				continue;
			}
			inward(monster, moment.pos, Math.max(limit, Math.min(distance(monster.pos, moment.pos), limit + stray - BUBBLE.easeSpeed * dt)));
		}
	}
}
function chasesInside(world, bubble) {
	const intent = world.player.intent;
	if (intent.type !== "attack") return false;
	const target = world.monsters.find((monster) => monster.id === intent.targetId);
	return target !== void 0 && distance(target.pos, bubble.pos) <= bubble.def.radius;
}
function holdHero(world, start, bubble) {
	const player = world.player;
	if (bubble === null || !player.alive) return;
	const walked = chasesInside(world, bubble) ? {
		x: 0,
		z: 0
	} : player.walked;
	const pushed = {
		x: player.pos.x - walked.x,
		z: player.pos.z - walked.z
	};
	const limit = Math.max(bubble.def.radius - player.radius, distance(start, bubble.pos));
	if (distance(pushed, bubble.pos) <= limit) return;
	player.pos.x = pushed.x;
	player.pos.z = pushed.z;
	inward(player, bubble.pos, limit);
	if (!isWalkable(world.grid, player.pos.x, player.pos.z)) {
		player.pos.x = start.x;
		player.pos.z = start.z;
	}
	player.pos.x += walked.x;
	player.pos.z += walked.z;
}
// sim/world/scene.ts
var SCENE = {
	appear: .45,
	pause: .9,
	lead: .5,
	missAfter: 2.5,
	exitClear: 2.5,
	reach: 4,
	slack: 1.5,
	facingRest: .001,
	watch: 2.5,
	beside: 3
};
function npcOf(world, scene) {
	return world.npcs.find((npc) => npc.id === scene.npcId) ?? null;
}
function momentOf(world, scene) {
	return world.moments.find((moment) => moment.id === scene.momentId) ?? null;
}
function exitOf(world, def) {
	return world.zone.exits.find((exit) => exit.id === def.lead.exit) ?? null;
}
function living(world, moment) {
	return moment === null ? [] : echoMonsters(world, moment).filter((monster) => monster.alive);
}
function faceHero(world, npc) {
	const toward = {
		x: world.player.pos.x - npc.pos.x,
		z: world.player.pos.z - npc.pos.z
	};
	if (Math.hypot(toward.x, toward.z) > SCENE.facingRest) npc.facing = facingOf(toward);
}
function strikePoint(world, def, radius) {
	const player = world.player;
	const ahead = player.gait * world.content.moments.telegraph * SCENE.lead;
	const facing = directionOf$1(player.facing);
	let point = {
		x: player.pos.x + facing.x * ahead,
		z: player.pos.z + facing.z * ahead
	};
	const exit = exitOf(world, def);
	if (exit !== null) {
		const keep = radius + exit.radius + SCENE.exitClear;
		if (distance(point, exit) < keep) {
			const away = normalize({
				x: point.x - exit.x,
				z: point.z - exit.z
			}, {
				x: player.pos.x - exit.x,
				z: player.pos.z - exit.z
			});
			point = {
				x: exit.x + away.x * keep,
				z: exit.z + away.z * keep
			};
		}
	}
	return nearestWalkable(world.grid, point, SCENE.reach) ?? {
		x: player.pos.x,
		z: player.pos.z
	};
}
function adopt(scene, moment) {
	scene.momentId = moment.id;
	scene.phase = "fight";
	scene.elapsed = 0;
	scene.missed = 0;
}
function fighting(world) {
	const held = heldIn(world, world.player.pos) ?? world.moments.find((moment) => moment.phase === "awake" && isLoose(moment)) ?? null;
	return held !== null && held.combat && living(world, held).length > 0 ? held : null;
}
function quietAround(world, landing, radius) {
	const hero = world.player.pos;
	return world.moments.find((moment) => moment.combat && (moment.phase === "mark" || moment.phase === "dormant") && (distance(hero, moment.pos) <= moment.def.radius || distance(landing, moment.pos) < moment.def.radius + radius)) ?? null;
}
function bring(world, scene) {
	const radius = world.content.moments.defs.get(scene.def.moment)?.radius ?? 0;
	const landing = strikePoint(world, scene.def, radius);
	const held = fighting(world) ?? quietAround(world, landing, radius);
	if (held !== null) {
		adopt(scene, held);
		return;
	}
	if (atTheDoor(world, scene)) {
		arrive(world, scene, null);
		return;
	}
	const struck = forceStrike(world, landing, scene.def.moment);
	if (struck !== null) adopt(scene, struck);
}
function arrivalPoint(world, scene, moment) {
	const exit = exitOf(world, scene.def);
	const hero = world.player.pos;
	if (moment === null) {
		const back = normalize({
			x: hero.x - (exit?.x ?? hero.x),
			z: hero.z - (exit?.z ?? hero.z)
		}, {
			x: -1,
			z: 0
		});
		return {
			x: hero.x + back.x * SCENE.beside,
			z: hero.z + back.z * SCENE.beside
		};
	}
	const exitward = normalize({
		x: (exit?.x ?? hero.x) - moment.pos.x,
		z: (exit?.z ?? hero.z) - moment.pos.z
	}, {
		x: 1,
		z: 0
	});
	const outward = normalize({
		x: hero.x - moment.pos.x,
		z: hero.z - moment.pos.z
	}, exitward);
	return {
		x: hero.x + outward.x * scene.def.arrive,
		z: hero.z + outward.z * scene.def.arrive
	};
}
function arrive(world, scene, moment) {
	const aim = arrivalPoint(world, scene, moment);
	const pos = nearestWalkable(world.grid, aim, SCENE.reach) ?? aim;
	const facing = facingOf({
		x: (moment?.pos.x ?? world.player.pos.x) - pos.x,
		z: (moment?.pos.z ?? world.player.pos.z) - pos.z
	});
	const placement = {
		npc: scene.def.npc,
		x: pos.x,
		z: pos.z,
		facingDegrees: facing / DEGREES_TO_RADIANS,
		when: [],
		leave: 0
	};
	const npc = npcAt(world, placement);
	if (npc === null) {
		world.scene = null;
		return;
	}
	world.npcs = [...world.npcs, npc];
	scene.placement = placement;
	scene.npcId = npc.id;
	scene.momentId = moment?.id ?? null;
	scene.phase = "strike";
	scene.elapsed = 0;
}
function atTheDoor(world, scene) {
	const exit = exitOf(world, scene.def);
	return exit !== null && distance(world.player.pos, exit) <= exit.radius + SCENE.watch;
}
function fight(world, scene, dt) {
	const held = fighting(world);
	if (held !== null && held.id !== scene.momentId) adopt(scene, held);
	const moment = momentOf(world, scene);
	if (moment === null) {
		scene.phase = "bring";
		return;
	}
	switch (moment.phase) {
		case "mark":
			if (atTheDoor(world, scene)) arrive(world, scene, null);
			return;
		case "fading":
			if (moment.outcome === "resolved") arrive(world, scene, moment);
			else scene.phase = "bring";
			return;
		case "dormant":
			if (distance(world.player.pos, moment.pos) < moment.def.radius) {
				wakeMoment(world, moment, true);
				return;
			}
			scene.missed += dt;
			if (atTheDoor(world, scene)) arrive(world, scene, null);
			else if (scene.missed >= SCENE.missAfter) scene.phase = "bring";
			return;
		case "awake":
			scene.elapsed += dt;
			if (distance(world.player.pos, moment.pos) > moment.def.radius || scene.elapsed >= scene.def.fight || living(world, moment).length === 0) arrive(world, scene, moment);
			return;
	}
}
function offenceOf(npc, blow) {
	return {
		sourceId: npc.id,
		team: "player",
		faction: npc.def.faction,
		damageMin: blow,
		damageMax: blow,
		damagePercent: 0,
		critChance: 0,
		critMultiplier: 1
	};
}
function cut(world, npc, skill, foes) {
	const direction = directionOf$1(npc.facing);
	let hits = 0;
	for (const foe of foes) {
		if (!foe.alive) continue;
		const toward = normalize({
			x: foe.pos.x - npc.pos.x,
			z: foe.pos.z - npc.pos.z
		}, direction);
		if (applyHit(world, offenceOf(npc, skill.damage.weaponPercent > 0 ? foe.life / skill.damage.weaponPercent : foe.life), foe, skill, toward)) hits += 1;
		if (foe.life > 0) kill(world, foe, toward);
	}
	world.events.push({
		type: "skill_impact",
		actorId: npc.id,
		team: "player",
		skill,
		origin: {
			x: npc.pos.x,
			z: npc.pos.z
		},
		direction,
		hits,
		echo: false
	});
}
function strike(world, scene, dt) {
	const npc = npcOf(world, scene);
	const skill = world.content.skills.get(scene.def.strike);
	if (npc === null || skill === void 0) {
		ward(world, scene);
		return;
	}
	const before = scene.elapsed;
	scene.elapsed += dt;
	const swing = SCENE.appear;
	const lands = swing + skill.windup;
	const moment = momentOf(world, scene);
	const foes = living(world, moment);
	if (before < swing && scene.elapsed >= swing && moment !== null && foes.length > 0) {
		const toward = normalize({
			x: moment.pos.x - npc.pos.x,
			z: moment.pos.z - npc.pos.z
		}, directionOf$1(npc.facing));
		npc.facing = facingOf(toward);
		world.events.push({
			type: "skill_start",
			actorId: npc.id,
			skill,
			direction: toward,
			windup: skill.windup,
			recovery: skill.recovery
		});
	}
	if (before < lands && scene.elapsed >= lands) cut(world, npc, skill, foes);
	if (scene.elapsed < lands + skill.recovery + SCENE.pause) return;
	ward(world, scene);
}
function wardCentre(world, npc) {
	const hero = world.player.pos;
	const middle = {
		x: (hero.x + npc.pos.x) / 2,
		z: (hero.z + npc.pos.z) / 2
	};
	return nearestWalkable(world.grid, middle, SCENE.reach) ?? middle;
}
function ward(world, scene) {
	const npc = npcOf(world, scene);
	scene.phase = "ward";
	scene.elapsed = 0;
	if (npc === null) return;
	scene.wardId = raiseWard(world, scene.def.ward, npc, wardCentre(world, npc)).id;
	setFlags(world, scene.def.owes);
	world.events.push({
		type: "scene_ward",
		scene: scene.def.id,
		npcId: npc.id,
		wardId: scene.wardId
	});
}
function heard(world, scene) {
	return world.player.heard.includes(scene.def.talk);
}
function talkingWith(world, npc) {
	return world.dialogue?.npcId === npc.id;
}
function walkedAway(world, scene, raised) {
	const centre = raised?.pos ?? world.player.pos;
	return distance(world.player.pos, centre) > scene.def.ward.radius + scene.def.ward.leave;
}
function sheltering(world, scene) {
	const npc = npcOf(world, scene);
	if (npc === null) {
		dropScene(world);
		return;
	}
	const raised = findWard(world, scene.wardId);
	const talking = talkingWith(world, npc);
	if (!talking) faceHero(world, npc);
	const away = walkedAway(world, scene, raised);
	const standing = raised !== null && raised.lowering === null;
	if (!heard(world, scene) && !away && (standing || talking)) return;
	if (talking && !away) return;
	if (raised !== null) lowerWard(raised);
	if (heard(world, scene)) setFlags(world, scene.def.sets);
	scene.phase = "lead";
	npc.route = findPath(world.grid, npc.pos, scene.def.lead);
	world.events.push({
		type: "scene_lead",
		scene: scene.def.id,
		npcId: npc.id
	});
}
function lags(world, scene, npc, ahead) {
	if (!scene.def.lead.waits) return false;
	const waiting = npc.pace === 0;
	return distance(npc.pos, world.player.pos) > (waiting ? ahead - SCENE.slack : ahead);
}
function lead(world, scene) {
	const npc = npcOf(world, scene);
	if (npc === null) return;
	const def = scene.def.lead;
	const hero = world.player.pos;
	const ahead = distance(hero, def) < distance(npc.pos, def);
	const behind = lags(world, scene, npc, def.ahead);
	const exit = exitOf(world, scene.def);
	if (npc.route.length === 0 && def.through !== null && exit !== null && !behind) {
		npc.route = findPath(world.grid, npc.pos, exit);
		scene.phase = "through";
		scene.elapsed = 0;
		npc.pace = def.walk;
		return;
	}
	npc.pace = npc.route.length === 0 ? 0 : ahead ? def.run : behind ? 0 : def.walk;
	if (npc.pace === 0) faceHero(world, npc);
}
function through(world, scene, dt) {
	const npc = npcOf(world, scene);
	const exit = exitOf(world, scene.def);
	const fade = scene.def.lead.through;
	if (npc === null || exit === null || fade === null) {
		dropScene(world);
		return;
	}
	if (!(scene.elapsed > 0 || distance(npc.pos, exit) <= exit.radius || npc.route.length === 0)) {
		npc.pace = lags(world, scene, npc, scene.def.lead.ahead) ? 0 : scene.def.lead.walk;
		if (npc.pace === 0) faceHero(world, npc);
		return;
	}
	npc.pace = scene.def.lead.walk;
	scene.elapsed += dt;
	npc.fade = Math.max(0, 1 - scene.elapsed / fade);
	if (npc.fade <= 0) dropScene(world);
}
function begin$1(world) {
	if (!world.player.alive) return;
	const def = world.zone.scenes.find((entry) => distance(world.player.pos, entry) <= entry.radius && allHold(world, entry.when));
	if (def === void 0) return;
	world.scene = {
		def,
		phase: "bring",
		momentId: null,
		elapsed: 0,
		missed: 0,
		wardId: null,
		npcId: null,
		placement: null
	};
}
function dropScene(world) {
	const scene = world.scene;
	world.scene = null;
	if (scene === null || scene.npcId === null) return;
	world.npcs = world.npcs.filter((npc) => npc.id !== scene.npcId);
}
function stepScene(world, dt) {
	if (world.scene === null) begin$1(world);
	const scene = world.scene;
	if (scene === null) return;
	if (!world.player.alive) {
		dropScene(world);
		return;
	}
	switch (scene.phase) {
		case "bring":
			if (distance(world.player.pos, scene.def) > scene.def.radius) world.scene = null;
			else bring(world, scene);
			return;
		case "fight":
			fight(world, scene, dt);
			return;
		case "strike":
			strike(world, scene, dt);
			return;
		case "ward":
			sheltering(world, scene);
			return;
		case "lead":
			lead(world, scene);
			return;
		case "through":
			through(world, scene, dt);
			return;
	}
}
function exitWaits(world, exitId) {
	const scene = world.scene;
	return scene !== null && scene.def.lead.exit === exitId && (scene.phase === "bring" || scene.phase === "fight" || scene.phase === "strike");
}
function leavingWith(world, exitId) {
	const scene = world.scene;
	if (scene === null || scene.npcId === null || scene.def.lead.exit !== exitId) return null;
	if (scene.phase !== "ward" && scene.phase !== "lead" && scene.phase !== "through") return null;
	return {
		npc: scene.def.npc,
		pace: scene.def.lead.walk
	};
}
// sim/world/portal-keep.ts
var PORTAL_KEEP = {
	monsters: 400,
	ground: 64,
	settledAge: 60,
	places: 100,
	recoverRadius: 12
};
function keptMonster$1(world, monster) {
	return monster.alive && monster.summonerId === null && momentOfEcho(world, monster.id) === null;
}
function keepLive(world) {
	return {
		type: "live",
		monsters: world.monsters.filter((monster) => keptMonster$1(world, monster)),
		spawnedPacks: [...world.spawnedPacks],
		roused: [...world.roused],
		packReturns: [...world.packReturns],
		rankRun: { ...world.rankRun },
		cachesOpened: [...world.cachesOpened],
		ground: world.ground.filter((ground) => !ground.kept)
	};
}
function closePortal(world) {
	const portal = world.portal;
	if (portal === null) return;
	world.portal = null;
	world.events.push({
		type: "portal",
		stage: "closed",
		zone: portal.zone,
		pos: {
			x: portal.pos.x,
			z: portal.pos.z
		}
	});
}
function parkZone(world) {
	const portal = world.portal;
	if (portal === null || portal.zone !== world.zone.id) return;
	portal.kept = keepLive(world);
}
function placed(value) {
	return Math.round(value * PORTAL_KEEP.places) / PORTAL_KEEP.places;
}
function packIndices(zone, packs) {
	return packs.map((pack) => zone.packs.indexOf(pack)).filter((index) => index >= 0);
}
function saveGround(ground) {
	const saved = {
		x: placed(ground.pos.x),
		z: placed(ground.pos.z),
		content: ground.content
	};
	return ground.discarded === true ? {
		...saved,
		discarded: true
	} : saved;
}
function keptToSave(zone, live) {
	return {
		type: "saved",
		packs: packIndices(zone, live.spawnedPacks),
		roused: packIndices(zone, live.roused),
		monsters: live.monsters.slice(0, PORTAL_KEEP.monsters).map((monster) => ({
			monster: monster.def.id,
			group: monster.packId,
			level: monster.level,
			x: placed(monster.pos.x),
			z: placed(monster.pos.z),
			life: Math.max(1, Math.round(monster.life))
		})),
		caches: [...live.cachesOpened],
		ground: live.ground.slice(0, PORTAL_KEEP.ground).map(saveGround)
	};
}
function calm(monster) {
	monster.aggro = false;
	monster.path = [];
	monster.action = null;
	monster.foeId = null;
	monster.stance = "approach";
	return monster;
}
function packsAt(zone, indices) {
	return indices.flatMap((index) => {
		const pack = zone.packs[index];
		return pack === void 0 ? [] : [pack];
	});
}
function recovery(world, anchor) {
	let reached = null;
	return (point) => {
		if (isWalkable(world.grid, point.x, point.z)) return {
			x: point.x,
			z: point.z
		};
		reached ??= reachFrom(routedGrid(world.grid), anchor);
		return nearestReached(world.grid, reached, point, PORTAL_KEEP.recoverRadius) ?? { ...anchor };
	};
}
function restoreSaved(world, kept, recover) {
	world.spawnedPacks = packsAt(world.zone, kept.packs);
	world.roused = packsAt(world.zone, kept.roused);
	world.cachesOpened = [...kept.caches];
	const groups = /* @__PURE__ */ new Map();
	for (const saved of kept.monsters) {
		const def = world.content.monsters.get(saved.monster);
		if (def === void 0) continue;
		const packId = groups.get(saved.group) ?? world.nextPackId;
		if (!groups.has(saved.group)) {
			groups.set(saved.group, packId);
			world.nextPackId += 1;
		}
		const monster = spawnMonster(world, def, packId, recover(saved), {
			summonerId: null,
			scatter: 0,
			revived: false,
			level: saved.level
		});
		monster.life = Math.min(monster.maxLife, saved.life);
	}
	for (const ground of kept.ground) {
		const pos = recover(ground);
		world.ground.push({
			id: world.nextId,
			pos,
			from: { ...pos },
			content: ground.content,
			find: null,
			age: PORTAL_KEEP.settledAge,
			kept: false,
			discarded: ground.discarded === true
		});
		world.nextId += 1;
	}
}
function restoreLive(world, kept) {
	world.spawnedPacks = [...kept.spawnedPacks];
	world.roused = [...kept.roused];
	world.packReturns = [...kept.packReturns];
	world.rankRun = { ...kept.rankRun };
	world.cachesOpened = [...kept.cachesOpened];
	for (const monster of kept.monsters) {
		world.monsters.push(calm(monster));
		world.events.push({
			type: "monster_spawn",
			monsterId: monster.id
		});
	}
	world.ground.push(...kept.ground);
}
function restoreKept(world) {
	const portal = world.portal;
	if (portal === null || portal.zone !== world.zone.id) return false;
	const grid = world.grid;
	const anchor = isWalkable(grid, world.player.pos.x, world.player.pos.z) ? world.player.pos : nearestReached(grid, grid.walkable, world.zone.playerStart, Math.hypot(grid.columns, grid.rows) * grid.cellSize);
	if (anchor === null) {
		world.portal = null;
		return false;
	}
	const recover = recovery(world, anchor);
	const landing = recover(portal.pos);
	portal.pos.x = landing.x;
	portal.pos.z = landing.z;
	if (portal.kept === null) return false;
	const kept = portal.kept;
	portal.kept = null;
	if (kept.type === "live") restoreLive(world, kept);
	else restoreSaved(world, kept, recover);
	return true;
}
// sim/world/zones.ts
function startZone(content) {
	const zone = content.zones.get(content.world.start);
	if (zone === void 0) throw new ContentError("world.start", `unknown zone ${content.world.start}`);
	return zone;
}
function townZone(content) {
	const zone = content.zones.get(content.world.town);
	if (zone === void 0) throw new ContentError("world.town", `unknown zone ${content.world.town}`);
	return zone;
}
function findExit(zone, exitId) {
	return zone.exits.find((exit) => exit.id === exitId) ?? null;
}
function findCheckpoint(zone, checkpointId) {
	return zone.checkpoints.find((checkpoint) => checkpoint.id === checkpointId) ?? null;
}
function anchorOf(zone, respawn) {
	let anchor;
	switch (respawn.type) {
		case "start":
			anchor = zone.playerStart;
			break;
		case "exit":
			anchor = findExit(zone, respawn.exit)?.arrival ?? null;
			break;
		case "checkpoint":
			anchor = findCheckpoint(zone, respawn.checkpoint);
			break;
		case "waypoint": anchor = zone.waypoint;
	}
	return anchor;
}
function respawnExists(zone, respawn) {
	return anchorOf(zone, respawn) !== null;
}
function standingRoom(zone, respawn) {
	let room;
	switch (respawn.type) {
		case "waypoint":
			room = zone.waypoint?.radius ?? 0;
			break;
		case "checkpoint":
			room = findCheckpoint(zone, respawn.checkpoint)?.radius ?? 0;
			break;
		case "start":
		case "exit": room = 0;
	}
	return room;
}
function respawnPosition(zone, respawn) {
	const anchor = anchorOf(zone, respawn) ?? zone.playerStart;
	return {
		x: anchor.x,
		z: anchor.z
	};
}
function placePlayer(world, player = world.player, spot) {
	const anchor = respawnPosition(world.zone, player.respawn);
	const fallback = nearestWalkable(world.grid, anchor, standingRoom(world.zone, player.respawn)) ?? anchor;
	player.pos = spot === void 0 ? fallback : nearestWalkable(world.grid, spot, 6) ?? fallback;
	player.knock = {
		x: 0,
		z: 0
	};
	player.knockGrace = 0;
	player.intent = { type: "idle" };
	player.path = [];
	player.buffered = EMPTY_BUFFER;
	player.moving = false;
	dropChannel(player);
}
function restoreOnEntry(player) {
	player.life = player.maxLife;
	player.mana = player.stats.maxMana;
}
function enterZone(world, zone, respawn, keepRun = false, spot) {
	if (world.zone.duel !== null) world.heroes.splice(0, world.heroes.length, ...partyMembers(world));
	restoreDuelGear(world);
	for (const hero of partyMembers(world)) endTailwind(world, "left", hero);
	if (world.portal?.way === "boss" && world.portal.zone === world.zone.id && zone.id !== townZone(world.content).id) closePortal(world);
	if (world.portal?.floor !== void 0 && world.portal.zone === zone.id && world.portal.floor !== zone) closePortal(world);
	parkZone(world);
	closeDialogue(world, false);
	world.scene = null;
	world.wards = [];
	clearMoments(world);
	clearProjectiles(world);
	clearHazards(world);
	clearAreas(world);
	for (const monster of world.monsters) world.events.push({
		type: "monster_remove",
		monsterId: monster.id
	});
	world.monsters = [];
	world.spawnedPacks = [];
	world.rankRun = freshRun();
	world.roused = [];
	world.packReturns = [];
	world.cachesOpened = [];
	const carried = world.ground.filter((ground) => ground.kept && ground.content.kind === "item");
	world.ground = [];
	world.surgeTimer = null;
	world.zone = zone;
	world.grid = zoneGrid(world.content, zone, world.player.flags);
	for (const hero of partyMembers(world)) hero.respawn = respawn;
	if (world.run.active?.route !== void 0 && !keepRun && floorOf(zone) === void 0) endRun(world, "left");
	settleRunZone(world, keepRun);
	world.shift = {
		x: 0,
		z: 0
	};
	const arrival = world.player.visited.includes(zone.id) ? "return" : "first";
	for (const hero of partyMembers(world)) if (!hero.visited.includes(zone.id)) hero.visited.push(zone.id);
	for (const hero of partyMembers(world)) placePlayer(world, hero, spot);
	if (zone.restoresOnEntry) {
		for (const hero of partyMembers(world)) if (hero.alive) restoreOnEntry(hero);
	}
	beginVoid(world, arrival);
	for (const { content, owner } of carried) {
		const holder = partyMembers(world).find((hero) => hero.id === owner);
		dropOnGround(world, (holder ?? world.player).pos, content, holder?.id ?? null).kept = true;
	}
	for (const hero of partyMembers(world)) startQuests(world, hero);
	spawnNpcs(world);
	if (world.escort !== null) arriveWith(world, world.escort);
	world.escort = null;
	const restored = restoreKept(world);
	if (!restored) spawnPacks(world);
	if (restored || keepRun) syncRunTrial(world);
	else startRunTrial(world);
	syncStoryWards(world, true);
	startMoments(world);
	if (zone.duel?.gear === "standard") wearDuelKit(world);
}
function prepareZoneWork(content, zone) {
	return navGridWork(zone, content.props, content.surfaces, content.player.radius);
}
function* prepareZonesWork(content, zones) {
	for (const zone of zones) yield* prepareZoneWork(content, zone);
}
function travelThrough(world, exit) {
	const target = world.content.zones.get(exit.to);
	const sets = exit.sets;
	if (target === void 0 || sets !== void 0 && !exitAllowed(world, exit)) return;
	const from = world.zone.id;
	world.escort = leavingWith(world, exit.id);
	if (sets !== void 0) {
		const keys = Object.keys(sets);
		const affectsBoons = boonTouches(world.content, keys);
		for (const hero of partyMembers(world)) if (writeFlags(world, sets, hero) && affectsBoons) refreshHero(world, hero);
	}
	enterZone(world, target, {
		type: "exit",
		exit: exit.toExit
	});
	world.events.push({
		type: "zone_changed",
		from,
		to: target.id
	});
}
function stepCheckpoints(world, player = world.player) {
	for (const checkpoint of world.zone.checkpoints) {
		if (player.respawn.type === "checkpoint" && player.respawn.checkpoint === checkpoint.id) continue;
		if (distance(player.pos, checkpoint) > checkpoint.radius) continue;
		player.respawn = {
			type: "checkpoint",
			checkpoint: checkpoint.id
		};
		world.events.push({
			type: "checkpoint",
			hero: player.id,
			checkpoint: checkpoint.id,
			pos: {
				x: checkpoint.x,
				z: checkpoint.z
			}
		});
	}
}
// sim/world/waypoints.ts
function onWaypoint(world, hero = world.player) {
	const waypoint = world.zone.waypoint;
	return waypoint !== null && hero.alive && distance(hero.pos, waypoint) <= waypoint.radius;
}
function waypointAt(world, point) {
	const waypoint = world.zone.waypoint;
	return waypoint !== null && distance(point, waypoint) <= waypoint.radius;
}
function insideCheckpoint(world, hero) {
	const respawn = hero.respawn;
	return respawn.type === "checkpoint" && world.zone.checkpoints.some((checkpoint) => checkpoint.id === respawn.checkpoint && distance(hero.pos, checkpoint) <= checkpoint.radius);
}
function wakeRadius(world, waypoint) {
	const kind = markerKind(world.content, "waypoint", waypoint.marker);
	return Math.max(waypoint.radius, kind?.awaken?.radius ?? 0);
}
function restAtWaypoint(world, hero) {
	if (onWaypoint(world, hero) && hero.respawn.type !== "waypoint" && !insideCheckpoint(world, hero)) hero.respawn = { type: "waypoint" };
}
function stepWaypoints(world, hero = world.player) {
	const waypoint = world.zone.waypoint;
	if (waypoint === null || !hero.alive) return;
	restAtWaypoint(world, hero);
	if (hero.waypoints.includes(world.zone.id) || distance(hero.pos, waypoint) > wakeRadius(world, waypoint)) return;
	hero.waypoints.push(world.zone.id);
	world.events.push({
		type: "waypoint_unlocked",
		hero: hero.id,
		zone: world.zone.id
	});
}
function canTeleport(world, zoneId) {
	const target = world.content.zones.get(zoneId);
	return target !== void 0 && target.waypoint !== null && target.id !== world.zone.id && world.player.waypoints.includes(zoneId) && onWaypoint(world);
}
function teleport(world, zoneId) {
	const target = world.content.zones.get(zoneId);
	if (target === void 0 || !canTeleport(world, zoneId)) return;
	const from = world.zone.id;
	enterZone(world, target, { type: "waypoint" });
	world.events.push({
		type: "zone_changed",
		from,
		to: target.id
	});
}
function teleportSpot(world, zoneId, x, z) {
	const target = world.content.zones.get(zoneId);
	if (target === void 0 || !world.player.alive) return;
	if (!(world.zone.id === target.id || target.id === townZone(world.content).id || world.player.waypoints.includes(zoneId))) return;
	const wanted = {
		x,
		z
	};
	if (world.zone.id === target.id) {
		const dest = nearestWalkable(world.grid, wanted, 6);
		if (dest === null) return;
		placePlayer(world, world.player, dest);
		world.events.push({
			type: "portal",
			stage: "arrived",
			zone: world.zone.id,
			pos: {
				x: world.player.pos.x,
				z: world.player.pos.z
			}
		});
		return;
	}
	const from = world.zone.id;
	enterZone(world, target, target.waypoint === null ? { type: "start" } : { type: "waypoint" }, false, wanted);
	world.events.push({
		type: "zone_changed",
		from,
		to: target.id
	});
	world.events.push({
		type: "portal",
		stage: "arrived",
		zone: target.id,
		pos: {
			x: world.player.pos.x,
			z: world.player.pos.z
		}
	});
}
// sim/world/flasks.ts
var FULL_NOTICE = {
	life: "life_full",
	mana: "mana_full"
};
function createFlasks(content, saved, tiers = null) {
	return content.flasks.map((base) => {
		const tier = clampTier(base, tiers?.[base.id] ?? 0);
		const def = tieredFlask(base, tier);
		const charges = saved?.[def.id];
		return {
			def,
			tier,
			charges: charges === void 0 ? def.maxCharges : Math.max(0, Math.min(def.maxCharges, Math.floor(charges))),
			cooldown: 0,
			doses: []
		};
	});
}
function flaskCharges(flasks) {
	return Object.fromEntries(flasks.map((flask) => [flask.def.id, flask.charges]));
}
var POOLS = {
	life: {
		current: (player) => player.life,
		maximum: (player) => player.maxLife,
		restore: (player, amount) => {
			player.life = Math.min(player.maxLife, player.life + amount);
		}
	},
	mana: {
		current: (player) => player.mana,
		maximum: (player) => player.stats.maxMana,
		restore: (player, amount) => {
			player.mana = Math.min(player.stats.maxMana, player.mana + amount);
		}
	}
};
function flaskRestores(def, maximum) {
	return Math.max(def.amount, def.share * maximum);
}
function blockedFlask(player, flask) {
	if (flask.cooldown > 0) return "on_cooldown";
	if (flask.charges < flask.def.chargesPerUse) return "flask_empty";
	const pool = POOLS[flask.def.resource];
	if (pool.current(player) >= pool.maximum(player)) return FULL_NOTICE[flask.def.resource];
	return null;
}
function useFlask(world, player, slot) {
	const flask = player.flasks[slot];
	if (flask === void 0 || !player.alive) return;
	const reason = blockedFlask(player, flask);
	if (reason !== null) {
		world.events.push({
			type: "notice",
			reason
		});
		return;
	}
	flask.charges -= flask.def.chargesPerUse;
	flask.cooldown = flask.def.cooldown;
	const restores = flaskRestores(flask.def, POOLS[flask.def.resource].maximum(player));
	flask.doses.push({
		rate: restores / flask.def.duration,
		timeLeft: flask.def.duration
	});
	world.events.push({
		type: "flask_used",
		slot,
		flask: flask.def.id,
		resource: flask.def.resource,
		pos: {
			x: player.pos.x,
			z: player.pos.z
		}
	});
}
function isRestoring(flask) {
	return flask.doses.length > 0;
}
function stepFlask(player, flask, dt) {
	flask.cooldown = Math.max(0, flask.cooldown - dt);
	if (!player.alive) {
		flask.doses = [];
		return;
	}
	for (const dose of flask.doses) {
		const spent = Math.min(dt, dose.timeLeft);
		POOLS[flask.def.resource].restore(player, dose.rate * spent);
		dose.timeLeft -= spent;
	}
	flask.doses = flask.doses.filter((dose) => dose.timeLeft > 0);
}
function stepFlasks(world, player, dt) {
	for (const flask of player.flasks) stepFlask(player, flask, dt);
	if (player.alive && (world.zone.kind === "town" || waypointAt(world, player.pos)) && refillFlasks(player)) world.events.push({
		type: "flasks_refilled",
		hero: player.id
	});
}
// sim/world/glitch.ts
var GLITCH = { secondsPerMinute: 60 };
function createGlitchState(def, seed, save) {
	return {
		def,
		rng: createRng((seed ^ def.seed) >>> 0),
		enabled: true,
		progress: save?.progress ?? 0,
		fired: save === null ? [] : [...save.fired],
		active: null,
		holdUntil: 0,
		readyAt: 0,
		combatTime: 0,
		lastFight: -Infinity,
		requests: [],
		wrongWord: null
	};
}
function glitchToSave(state) {
	return {
		progress: state.progress,
		fired: [...state.fired]
	};
}
function stageOf(def, progress) {
	let found = def.stages[0];
	for (const stage of def.stages) if (stage.from <= progress) found = stage;
	if (found === void 0) throw new Error("glitch data has no stages");
	return found;
}
function storyProgress(world) {
	return world.glitch.def.progress.reduce((best, entry) => entry.value > best && allHold(world, entry.when) ? entry.value : best, world.glitch.progress);
}
function lethalTelegraph(world) {
	return world.monsters.some((monster) => monster.alive && monster.action?.phase === "windup" && (monster.def.boss !== null || monster.damageMax >= world.player.life));
}
function glitchBlock(world, request) {
	const state = world.glitch;
	const player = world.player;
	if (!state.enabled && request.source !== "debug") return "off";
	if (!player.alive || world.player.death !== null) return "dead";
	if (state.active !== null) return "active";
	if (request.source !== "debug" && world.time < state.readyAt) return "cooldown";
	if (lethalTelegraph(world)) return "telegraph";
	if (player.life < player.maxLife * state.def.rules.minLifeFraction) return "low_life";
	return null;
}
function noteFights(world) {
	const hero = world.player.id;
	if (world.events.some((event) => event.type === "damage" && (event.targetId === hero || event.sourceId === hero))) world.glitch.lastFight = world.time;
}
function requestGlitch(world, kind, source) {
	world.glitch.requests.push({
		kind,
		source,
		trigger: null
	});
}
function setGlitchesEnabled(world, enabled) {
	world.glitch.enabled = enabled;
	if (!enabled) {
		world.glitch.requests = world.glitch.requests.filter((request) => request.source === "debug");
		world.glitch.wrongWord = null;
	}
}
function interruptMonsters(world) {
	for (const monster of world.monsters) {
		if (!monster.alive || monster.action === null || monster.action.phase !== "windup") continue;
		monster.action = null;
		world.events.push({
			type: "skill_interrupt",
			actorId: monster.id
		});
	}
}
function holdFor(world, seconds) {
	const state = world.glitch;
	state.holdUntil = Math.max(state.holdUntil, world.time + seconds + state.def.rules.grace);
	interruptMonsters(world);
}
function begin(world, request) {
	const state = world.glitch;
	if (request.trigger !== null && !state.fired.includes(request.trigger)) state.fired.push(request.trigger);
	state.readyAt = world.time + state.def.rules.cooldown;
	if (request.kind === "wrong_word") {
		state.wrongWord = world.time + state.def.wrongWord.window;
		world.events.push({
			type: "glitch_start",
			kind: request.kind,
			duration: 0
		});
		return;
	}
	const duration = state.def.stutter;
	state.active = {
		kind: request.kind,
		duration,
		elapsed: 0
	};
	holdFor(world, duration);
	world.events.push({
		type: "glitch_start",
		kind: request.kind,
		duration
	});
}
function finish(world, active) {
	world.glitch.active = null;
	world.events.push({
		type: "glitch_end",
		kind: active.kind
	});
}
function inCombat(world) {
	const radius = world.glitch.def.rules.combatRadius;
	return world.monsters.some((monster) => monster.alive && monster.aggro && distance(monster.pos, world.player.pos) <= radius);
}
function queued(state, trigger) {
	return state.requests.some((request) => request.trigger === trigger);
}
function rollCombat(world, stage, dt) {
	const state = world.glitch;
	if (!inCombat(world)) {
		state.combatTime = 0;
		return;
	}
	state.combatTime += dt;
	const tick = state.def.rules.combatTick;
	while (state.combatTime >= tick) {
		state.combatTime -= tick;
		if (state.active !== null || state.requests.length > 0 || world.time < state.readyAt) continue;
		if (!state.rng.chance(stage.combatChancePerMinute * tick / GLITCH.secondsPerMinute)) continue;
		const kind = stage.kinds[Math.min(stage.kinds.length - 1, Math.floor(state.rng.next() * stage.kinds.length))];
		if (kind !== void 0) state.requests.push({
			kind,
			source: "combat",
			trigger: null
		});
	}
}
function momentHolds(world, moment) {
	const engaged = inCombat(world);
	return {
		combat: engaged,
		calm: !engaged,
		any: true
	}[moment];
}
function watchStory(world) {
	const state = world.glitch;
	for (const trigger of state.def.triggers) {
		if (state.fired.includes(trigger.id) || queued(state, trigger.id) || !momentHolds(world, trigger.during) || !allHold(world, trigger.when)) continue;
		state.requests.push({
			kind: trigger.kind,
			source: "story",
			trigger: trigger.id
		});
	}
}
var LASTING = {
	story: true,
	debug: true,
	combat: false
};
function lasting(source) {
	return LASTING[source];
}
function serve(world) {
	const state = world.glitch;
	const waiting = [];
	let started = false;
	for (const request of state.requests) {
		if (started) {
			if (lasting(request.source)) waiting.push(request);
			continue;
		}
		const block = glitchBlock(world, request);
		if (block === null) {
			begin(world, request);
			started = true;
		} else if (lasting(request.source) && block !== "off") waiting.push(request);
	}
	state.requests = waiting;
}
function stepGlitch(world, dt) {
	const state = world.glitch;
	const active = state.active;
	if (active !== null) {
		active.elapsed += dt;
		if (active.elapsed >= active.duration) finish(world, active);
	}
	noteFights(world);
	state.progress = storyProgress(world);
	const stage = stageOf(state.def, state.progress);
	if (state.enabled) {
		watchStory(world);
		rollCombat(world, stage, dt);
	}
	serve(world);
}
// sim/world/glitch-save.ts
function readGlitchSave(value) {
	if (!isFields(value)) return {
		progress: 0,
		fired: []
	};
	const progress = value["progress"];
	const fired = value["fired"];
	const list = Array.isArray(fired) ? fired : [];
	return {
		progress: typeof progress === "number" && Number.isFinite(progress) && progress >= 0 ? progress : 0,
		fired: list.filter((id) => typeof id === "string")
	};
}
// sim/world/glitch-types.ts
var PATH_ACTS = [
	"step",
	"zone",
	"kill",
	"level",
	"death",
	"quest",
	"glitch"
];
// sim/world/path-log.ts
var PATH_LOG = {
	version: 1,
	cap: 1200,
	stride: 3,
	precision: 10
};
function emptyPathLog() {
	return {
		entries: [],
		clock: 0
	};
}
var NOTABLE = {
	zone_changed: "zone",
	level_up: "level",
	quest_completed: "quest",
	glitch_start: "glitch"
};
function actOf(world, event) {
	if (event.type === "death") return event.team === "monster" ? "kill" : event.actorId === world.player.id ? "death" : null;
	return NOTABLE[event.type] ?? null;
}
function compactPath(entries, cap) {
	if (entries.length <= cap) return [...entries];
	let hasStep = false;
	for (let i = 0; i < entries.length; i += 1) if (entries[i]?.act === "step") {
		hasStep = true;
		break;
	}
	if (!hasStep) return entries.slice(entries.length - cap);
	const half = Math.floor(entries.length / 2);
	let keep = false;
	const thinned = entries.filter((entry, index) => {
		if (index >= half || entry.act !== "step") return true;
		keep = !keep;
		return keep;
	});
	let excess = thinned.length - cap;
	const stepsDropped = thinned.filter((entry) => {
		if (excess <= 0 || entry.act !== "step") return true;
		excess -= 1;
		return false;
	});
	return stepsDropped.length > cap ? stepsDropped.slice(stepsDropped.length - cap) : stepsDropped;
}
function push(world, entry) {
	const log = world.path;
	world.events.push({
		type: "path_marked",
		act: entry.act
	});
	log.entries.push(entry);
	if (log.entries.length > PATH_LOG.cap) log.entries = compactPath(log.entries, PATH_LOG.cap);
}
function round(value) {
	return Math.round(value * PATH_LOG.precision) / PATH_LOG.precision;
}
function entryAt(world, act) {
	return {
		t: round(world.path.clock),
		zone: world.zone.id,
		x: round(world.player.pos.x),
		z: round(world.player.pos.z),
		act
	};
}
function recordPath(world, dt) {
	const log = world.path;
	log.clock += dt;
	const count = world.events.length;
	for (let i = 0; i < count; i += 1) {
		const event = world.events[i];
		if (event === void 0) continue;
		const act = actOf(world, event);
		if (act !== null) push(world, entryAt(world, act));
	}
	if (strayed(world)) push(world, entryAt(world, "step"));
}
function strayed(world) {
	const last = world.path.entries.at(-1);
	return last === void 0 || last.zone !== world.zone.id || distance(last, world.player.pos) >= PATH_LOG.stride;
}
function markStart(world) {
	if (strayed(world)) world.path.entries.push(entryAt(world, "step"));
}
function pathToSave(log) {
	const zones = [];
	const entries = log.entries.map((entry) => {
		let zone = zones.indexOf(entry.zone);
		if (zone < 0) {
			zone = zones.length;
			zones.push(entry.zone);
		}
		return [
			Math.round(entry.t * PATH_LOG.precision),
			zone,
			Math.round(entry.x * PATH_LOG.precision),
			Math.round(entry.z * PATH_LOG.precision),
			PATH_ACTS.indexOf(entry.act)
		];
	});
	return {
		version: PATH_LOG.version,
		zones,
		entries
	};
}
function readEntry$1(value, zones) {
	if (!Array.isArray(value)) return null;
	const [t, zone, x, z, act] = value;
	if (typeof t !== "number" || typeof zone !== "number" || typeof x !== "number" || typeof z !== "number" || typeof act !== "number") return null;
	if (!Number.isFinite(t) || !Number.isFinite(x) || !Number.isFinite(z) || t < 0) return null;
	const zoneId = zones[zone] ?? null;
	const actId = PATH_ACTS[act];
	if (zoneId === null || actId === void 0) return null;
	return {
		t: t / PATH_LOG.precision,
		zone: zoneId,
		x: x / PATH_LOG.precision,
		z: z / PATH_LOG.precision,
		act: actId
	};
}
function readPathLog(value, knownZones) {
	if (!isFields(value) || value["version"] !== PATH_LOG.version) return emptyPathLog();
	const zones = value["zones"];
	const entries = value["entries"];
	if (!Array.isArray(zones) || !Array.isArray(entries)) return emptyPathLog();
	const zoneList = zones;
	const entryList = entries;
	const names = zoneList.map((zone) => typeof zone === "string" && knownZones.has(zone) ? zone : null);
	const kept = compactPath(entryList.map((entry) => readEntry$1(entry, names)).filter((entry) => entry !== null), PATH_LOG.cap);
	return {
		entries: kept,
		clock: kept.at(-1)?.t ?? 0
	};
}
// sim/world/exploration.ts
var EXPLORE = {
	cellSize: 1,
	revealRadius: 14,
	runSeparator: "."
};
function exploreGrid(zone) {
	return {
		columns: Math.ceil((zone.tiles[0]?.length ?? 0) * zone.cellSize / EXPLORE.cellSize),
		rows: Math.ceil(zone.tiles.length * zone.cellSize / EXPLORE.cellSize),
		cellSize: EXPLORE.cellSize
	};
}
function exploredCells(world, zone, hero = world.player) {
	const floor = floorOf(zone);
	const known = floor === void 0 ? hero.explored[zone.id] : floor.fog.get(hero);
	if (known !== void 0) return known;
	const grid = exploreGrid(zone);
	const fresh = new Uint8Array(grid.columns * grid.rows);
	if (floor === void 0) hero.explored[zone.id] = fresh;
	else floor.fog.set(hero, fresh);
	return fresh;
}
function isExplored(world, x, z) {
	const grid = exploreGrid(world.zone);
	const column = Math.floor(x / grid.cellSize);
	const row = Math.floor(z / grid.cellSize);
	if (column < 0 || row < 0 || column >= grid.columns || row >= grid.rows) return false;
	const floor = floorOf(world.zone);
	return (floor === void 0 ? world.player.explored[world.zone.id] : floor.fog.get(world.player))?.[row * grid.columns + column] === 1;
}
function revealAround(world, centre, hero = world.player) {
	const grid = exploreGrid(world.zone);
	const cells = exploredCells(world, world.zone, hero);
	const reach = Math.ceil(EXPLORE.revealRadius / grid.cellSize);
	const centreColumn = Math.floor(centre.x / grid.cellSize);
	const centreRow = Math.floor(centre.z / grid.cellSize);
	let changed = false;
	for (let row = Math.max(0, centreRow - reach); row <= Math.min(grid.rows - 1, centreRow + reach); row += 1) for (let column = Math.max(0, centreColumn - reach); column <= Math.min(grid.columns - 1, centreColumn + reach); column += 1) {
		const index = row * grid.columns + column;
		if (cells[index] === 1) continue;
		const dx = (column + .5) * grid.cellSize - centre.x;
		const dz = (row + .5) * grid.cellSize - centre.z;
		if (Math.hypot(dx, dz) > EXPLORE.revealRadius) continue;
		cells[index] = 1;
		changed = true;
	}
	if (changed) {
		hero.exploredRevision += 1;
		ENCODED.delete(cells);
	}
	return changed;
}
function shiftExplored(world, by, hero = world.player) {
	const grid = exploreGrid(world.zone);
	const known = hero.explored[world.zone.id];
	if (known === void 0) return;
	const columns = Math.round(by.x / grid.cellSize);
	const rows = Math.round(by.z / grid.cellSize);
	if (columns === 0 && rows === 0) return;
	const moved = new Uint8Array(known.length);
	for (let row = Math.max(0, rows); row < Math.min(grid.rows, grid.rows + rows); row += 1) for (let column = Math.max(0, columns); column < Math.min(grid.columns, grid.columns + columns); column += 1) moved[row * grid.columns + column] = known[(row - rows) * grid.columns + (column - columns)] ?? 0;
	hero.explored[world.zone.id] = moved;
	hero.exploredRevision += 1;
}
function stepExploration(world) {
	for (const hero of partyMembers(world)) if (hero.alive && revealAround(world, hero.pos, hero)) world.events.push({
		type: "explored",
		hero: hero.id,
		zone: world.zone.id
	});
}
function encodeExplored(cells) {
	const runs = [];
	let current = 0;
	let run = 0;
	for (const cell of cells) {
		if (cell === current) {
			run += 1;
			continue;
		}
		runs.push(run);
		current = cell;
		run = 1;
	}
	runs.push(run);
	return runs.join(EXPLORE.runSeparator);
}
var ENCODED = /* @__PURE__ */ new WeakMap();
function savedExplored(cells) {
	const known = ENCODED.get(cells);
	if (known !== void 0) return known;
	const text = encodeExplored(cells);
	ENCODED.set(cells, text);
	return text;
}
function decodeExplored(text, size) {
	if (typeof text !== "string" || text === "") return null;
	const cells = new Uint8Array(size);
	let at = 0;
	let value = 0;
	for (const part of text.split(EXPLORE.runSeparator)) {
		const run = Number(part);
		if (!Number.isInteger(run) || run < 0 || at + run > size) return null;
		cells.fill(value, at, at + run);
		at += run;
		value = 1 - value;
	}
	return at === size ? cells : null;
}
function exploredSize(zone) {
	const grid = exploreGrid(zone);
	return grid.columns * grid.rows;
}
function gridOf(columns, rows, cellSize) {
	return {
		columns: Math.ceil(columns * cellSize / EXPLORE.cellSize),
		rows: Math.ceil(rows * cellSize / EXPLORE.cellSize),
		cellSize: EXPLORE.cellSize
	};
}
function grownExplored(zone, text) {
	if (zone.grewFrom === null) return null;
	const before = gridOf(zone.grewFrom.columns, zone.grewFrom.rows, zone.cellSize);
	const old = decodeExplored(text, before.columns * before.rows);
	if (old === null) return null;
	const now = exploreGrid(zone);
	const cells = new Uint8Array(now.columns * now.rows);
	for (let row = 0; row < before.rows; row += 1) cells.set(old.subarray(row * before.columns, (row + 1) * before.columns), row * now.columns);
	return cells;
}
// sim/world/portal-save.ts
function portalToSave(world) {
	const portal = world.portal;
	const zone = portal === null ? void 0 : world.content.zones.get(portal.zone);
	if (portal === null || portal.floor !== void 0 || zone === void 0) return null;
	const kept = world.zone.id === portal.zone ? keptToSave(zone, keepLive(world)) : portal.kept === null ? null : portal.kept.type === "saved" ? portal.kept : keptToSave(zone, portal.kept);
	const saved = {
		zone: portal.zone,
		x: portal.pos.x,
		z: portal.pos.z,
		respawn: portal.respawn,
		reach: portal.reach,
		kept
	};
	return portal.way === "boss" ? {
		way: "boss",
		...saved
	} : saved;
}
function portalFromSave(save) {
	if (save === null) return null;
	return {
		way: save.way ?? "scroll",
		zone: save.zone,
		pos: {
			x: save.x,
			z: save.z
		},
		respawn: save.respawn,
		reach: save.reach,
		kept: save.kept
	};
}
function finite(source, key) {
	const value = source[key];
	return typeof value === "number" && Number.isFinite(value) ? value : null;
}
function whole$1(value, below) {
	return typeof value === "number" && Number.isInteger(value) && value >= 0 && value < below;
}
function indices(value, below) {
	return [...new Set((Array.isArray(value) ? value : []).filter((entry) => whole$1(entry, below)))];
}
function keptMonster(content, value) {
	if (!isFields(value)) return null;
	const monster = value["monster"];
	const group = value["group"];
	const level = value["level"];
	const x = finite(value, "x");
	const z = finite(value, "z");
	const life = finite(value, "life");
	if (typeof monster !== "string" || !content.monsters.has(monster) || !whole$1(group, Number.MAX_SAFE_INTEGER) || !whole$1(level, Number.MAX_SAFE_INTEGER) || level < 1) return null;
	if (x === null || z === null || life === null || life <= 0) return null;
	return {
		monster,
		group,
		level,
		x,
		z,
		life
	};
}
function keptGround(value, readers) {
	if (!isFields(value)) return null;
	const x = finite(value, "x");
	const z = finite(value, "z");
	const content = value["content"];
	if (x === null || z === null || !isFields(content)) return null;
	const amount = content["amount"];
	if (content["kind"] === "gold") return Number.isSafeInteger(amount) && typeof amount === "number" && amount > 0 ? {
		x,
		z,
		content: {
			kind: "gold",
			amount
		}
	} : null;
	const item = content["kind"] === "item" ? readers.item(content["item"]) : null;
	const drop = item === null ? null : {
		kind: "item",
		item
	};
	return drop === null ? null : {
		x,
		z,
		content: drop,
		...value["discarded"] === true ? { discarded: true } : {}
	};
}
function present(entry) {
	return entry !== null;
}
function readKept(content, zone, value, readers) {
	if (!isFields(value)) return null;
	const monsters = Array.isArray(value["monsters"]) ? value["monsters"] : [];
	const ground = Array.isArray(value["ground"]) ? value["ground"] : [];
	return {
		type: "saved",
		packs: indices(value["packs"], zone.packs.length),
		roused: indices(value["roused"], zone.packs.length),
		monsters: monsters.slice(0, PORTAL_KEEP.monsters).map((entry) => keptMonster(content, entry)).filter(present),
		caches: indices(value["caches"], zone.props.length),
		ground: ground.slice(0, PORTAL_KEEP.ground).map((entry) => keptGround(entry, readers)).filter(present)
	};
}
function readPortal(content, value, readers) {
	if (!isFields(value)) return null;
	const zoneId = value["zone"];
	const zone = typeof zoneId === "string" && !withheldZones(content).has(zoneId) ? content.zones.get(zoneId) : void 0;
	const x = finite(value, "x");
	const z = finite(value, "z");
	const reach = finite(value, "reach");
	if (zone === void 0 || zone.kind === "town" || x === null || z === null || reach === null || reach <= 0) return null;
	const respawn = readers.respawn(value["respawn"]);
	const way = value["way"] === "boss" ? "boss" : "scroll";
	return {
		...way === "boss" ? { way } : {},
		zone: zone.id,
		x,
		z,
		respawn: respawnExists(zone, respawn) ? respawn : { type: "start" },
		reach,
		kept: readKept(content, zone, value["kept"], readers)
	};
}
var PATH_VERSION = 6;
var FLAGGED_VERSION = 5;
var READABLE_VERSIONS = /* @__PURE__ */ new Set([
	1,
	2,
	3,
	4,
	5,
	PATH_VERSION,
	7
]);
function copyVendors(vendors) {
	return Object.fromEntries(Object.entries(vendors).map(([id, vendor]) => [id, {
		stock: [...vendor.stock],
		buyback: [...vendor.buyback],
		stale: vendor.stale
	}]));
}
function earnedPoints(content, level, grants) {
	const granted = content.chart.grants.filter((grant) => grants.includes(grant.id)).reduce((sum, grant) => sum + grant.points, 0);
	return (level - 1) * content.chart.pointsPerLevel + granted;
}
function toSave(world) {
	const player = world.player;
	return {
		version: 7,
		hero: player.hero,
		...player.appearance === void 0 ? {} : { appearance: player.appearance },
		level: player.level,
		xp: player.xp,
		gold: player.gold,
		kills: player.kills,
		skillPoints: player.skillPoints,
		allocated: [...player.allocated],
		changes: { ...player.changes },
		learned: [...player.learned],
		grants: [...player.grantsTaken],
		treeRevision: world.content.chart.revision,
		freeReset: player.freeReset,
		bar: [...player.bar],
		company: companyCopy(player.company),
		inventory: [...player.inventory],
		equipped: { ...world.setAside ?? player.equipped },
		spilled: keptItems(world, player),
		surge: world.surge,
		nextItemUid: world.nextItemUid,
		zone: floorOf(world.zone) !== void 0 && world.run.active === null ? world.content.world.town : world.zone.duel?.home.zone ?? world.zone.id,
		respawn: world.zone.duel === null ? world.player.respawn : {
			type: "exit",
			exit: world.zone.duel.home.exit
		},
		visited: [...world.player.visited],
		heard: [...world.player.heard],
		quests: { ...world.player.quests },
		waypoints: [...world.player.waypoints],
		explored: Object.fromEntries(Object.entries(world.player.explored).map(([zone, cells]) => [zone, savedExplored(cells)])),
		flasks: flaskCharges(player.flasks),
		flaskTiers: flaskTiers(player.flasks),
		porterClock: world.porterUntil > world.now ? world.now : 0,
		porterUntil: world.porterUntil > world.now ? world.porterUntil : 0,
		satchel: [...world.satchel],
		stash: [...world.stash],
		vendors: copyVendors(world.vendors),
		flags: { ...world.player.flags },
		glitch: glitchToSave(world.glitch),
		path: pathToSave(world.path),
		purse: world.purse,
		tally: tallyToSave(player.tally),
		portal: portalToSave(world),
		run: copyRun(world.portal?.floor !== void 0 && world.zone.kind === "town" && world.run.active !== null ? leftBehind$1(world.run) : world.run)
	};
}
function count(source, key, min) {
	const value = source[key];
	if (typeof value !== "number" || !Number.isFinite(value) || value < min) return null;
	return value;
}
function readAffix$1(content, value) {
	if (!isFields(value)) return null;
	const affix = value["affix"];
	const rolled = value["value"];
	if (typeof affix !== "string" || typeof rolled !== "number" || !content.affixes.has(affix)) return null;
	return {
		affix,
		value: rolled,
		...value["slotVersion"] === 1 ? { slotVersion: 1 } : {}
	};
}
function readItem(content, value) {
	if (!isFields(value)) return null;
	const item = readOne(content, value);
	return item === null ? null : readCount(content, item, value["count"]);
}
function readOne(content, value) {
	const uid = count(value, "uid", 0);
	const level = count(value, "level", 1);
	const base = value["base"];
	const rarity = value["rarity"];
	const affixes = value["affixes"];
	const ledger = value["ledger"];
	if (uid === null || level === null || typeof base !== "string" || typeof rarity !== "string" || !Array.isArray(affixes)) return null;
	if (!content.itemBases.has(base) || !content.rarities.some((candidate) => candidate.id === rarity)) return null;
	const list = affixes;
	const rolled = list.map((entry) => readAffix$1(content, entry)).filter((entry) => entry !== null);
	const minted = typeof ledger === "string" && LEDGER_ID.test(ledger) ? ledger : null;
	const hidden = value["unidentified"] === true ? { unidentified: true } : {};
	const ticket = value["pendingTicket"];
	const pending = minted === null && typeof ticket === "number" && Number.isSafeInteger(ticket) && ticket > 0 ? { pendingTicket: ticket } : {};
	if (rolled.length === list.length) return {
		uid,
		base,
		rarity,
		level,
		affixes: rolled,
		ledger: minted,
		...hidden,
		...pending
	};
	const fresh = generateItem(content, createRng(uid), uid, level, base, rarity, null, 1, 1, "restore");
	return {
		uid,
		base,
		rarity,
		level,
		affixes: fresh === null ? rolled : fresh.affixes,
		ledger: null,
		...hidden,
		...pending
	};
}
function readCompany(content, value, held) {
	const result = companyCopy();
	if (!Array.isArray(value)) return result;
	const list = value;
	const ids = new Set(held.flatMap((item) => item === null ? [] : [item.uid]));
	const ledgers = new Set(held.flatMap((item) => item?.ledger === null || item === null ? [] : [item.ledger]));
	for (const member of result) {
		const row = list.find((entry) => isFields(entry) && entry["id"] === member.id);
		if (!isFields(row)) continue;
		const team = readTeam(row["team"], member.id);
		if (team !== void 0) member.team = team;
		const memory = readEchoMemory(row["memory"]);
		if (memory !== void 0) member.memory = memory;
		member.xp = Math.min(COMPANY_MAX_XP, Math.floor(count(row, "xp", 0) ?? 0));
		member.kills = Math.min(Number.MAX_SAFE_INTEGER, Math.floor(count(row, "kills", 0) ?? 0));
		member.damage = Math.min(Number.MAX_SAFE_INTEGER, Math.floor(count(row, "damage", 0) ?? 0));
		const gear = row["gear"];
		if (!isFields(gear)) continue;
		for (const slot of COMPANY_STORED) {
			const item = readItem(content, gear[slot]);
			if (item === null || companySlot(content, item, true) !== slot || ids.has(item.uid) || item.ledger !== null && ledgers.has(item.ledger)) continue;
			member.gear[slot] = item;
			ids.add(item.uid);
			if (item.ledger !== null) ledgers.add(item.ledger);
		}
	}
	return result;
}
function readEquipped(content, value, inventory) {
	const equipped = emptyEquipment();
	const spilled = [];
	if (!isFields(value)) return {
		equipped,
		spilled
	};
	const strays = [];
	for (const key of Object.keys(value)) {
		const read = readItem(content, value[key]);
		if (read === null) continue;
		const item = revealed(read);
		const slot = slotOf(content, item);
		if (slot !== null && slot === key && equipped[slot] === null) equipped[slot] = item;
		else strays.push(item);
	}
	for (const item of strays) {
		const slot = slotOf(content, item);
		if (slot !== null && equipped[slot] === null) {
			equipped[slot] = item;
			continue;
		}
		const rest = placeIn(content, inventory, item);
		if (rest !== null) spilled.push(rest);
	}
	return {
		equipped,
		spilled
	};
}
function dressOnce(content, equipped, flags, nextItemUid) {
	if (flags[content.player.dressedFlag] !== void 0) return {
		flags,
		nextItemUid
	};
	const common = content.rarities[0]?.id ?? null;
	let uid = nextItemUid;
	for (const id of content.player.startingItems) {
		const base = content.itemBases.get(id);
		if (base === void 0 || base.slot === null || base.wear.length === 0 || equipped[base.slot] !== null) continue;
		const item = generateItem(content, createRng(uid), uid, 1, id, common);
		if (item === null) continue;
		equipped[base.slot] = item;
		uid += 1;
	}
	return {
		flags: {
			...flags,
			[content.player.dressedFlag]: "yes"
		},
		nextItemUid: uid
	};
}
function readRespawn(value) {
	if (!isFields(value)) return { type: "start" };
	const exit = value["exit"];
	const checkpoint = value["checkpoint"];
	if (value["type"] === "exit" && typeof exit === "string") return {
		type: "exit",
		exit
	};
	if (value["type"] === "checkpoint" && typeof checkpoint === "string") return {
		type: "checkpoint",
		checkpoint
	};
	if (value["type"] === "waypoint") return { type: "waypoint" };
	return { type: "start" };
}
function readVisited(content, value, zone) {
	const visited = (Array.isArray(value) ? value : []).filter((id) => typeof id === "string" && content.zones.has(id));
	return visited.includes(zone) ? visited : [...visited, zone];
}
function readHeard(content, value) {
	const list = Array.isArray(value) ? value : [];
	const talks = [...content.npcs.values()].flatMap((npc) => npc.talks.map((talk) => talk.id));
	const voices = [...content.zones.values()].flatMap((zone) => zone.voices.map((voice) => voice.id));
	const known = /* @__PURE__ */ new Set([...talks, ...voices]);
	return list.filter((id) => typeof id === "string" && known.has(id));
}
function readQuests(content, value) {
	const quests = {};
	if (!isFields(value)) return quests;
	for (const quest of content.quests.values()) {
		const index = count(value, quest.id, 0);
		if (index !== null) quests[quest.id] = Math.min(Math.floor(index), quest.objectives.length);
	}
	return quests;
}
function readWaypoints(content, value) {
	return (Array.isArray(value) ? value : []).filter((id) => typeof id === "string" && (content.zones.get(id)?.waypoint ?? null) !== null);
}
function readExplored(content, value) {
	const explored = {};
	if (!isFields(value)) return explored;
	for (const zone of content.zones.values()) {
		const text = value[zone.id];
		if (typeof text !== "string") continue;
		if (decodeExplored(text, exploredSize(zone)) !== null) explored[zone.id] = text;
		else {
			const grown = grownExplored(zone, text);
			if (grown !== null) explored[zone.id] = encodeExplored(grown);
		}
	}
	return explored;
}
function readFlaskTiers(content, value) {
	const tiers = {};
	if (!isFields(value)) return tiers;
	for (const flask of content.flasks) {
		const saved = count(value, flask.id, 0);
		const tier = saved === null ? 0 : clampTier(flask, saved);
		if (tier > 0) tiers[flask.id] = tier;
	}
	return tiers;
}
function readFlasks(content, value, tiers) {
	const flasks = {};
	if (!isFields(value)) return flasks;
	for (const flask of content.flasks) {
		const charges = count(value, flask.id, 0);
		if (charges !== null) flasks[flask.id] = Math.min(Math.floor(charges), tieredFlask(flask, tiers[flask.id] ?? 0).maxCharges);
	}
	return flasks;
}
function readStash(content, value, size = content.trade.stashSize) {
	const list = Array.isArray(value) ? value : [];
	const stash = Array.from({ length: size }, (_, index) => readItem(content, list[index]));
	restack(content, stash);
	return {
		stash,
		overflow: list.slice(size).map((entry) => readItem(content, entry)).filter((entry) => entry !== null)
	};
}
function readItemList(content, value) {
	return (Array.isArray(value) ? value : []).map((entry) => readItem(content, entry));
}
function readItems(content, value) {
	return (Array.isArray(value) ? value : []).map((entry) => readItem(content, entry)).filter((entry) => entry !== null);
}
function readVendors(content, value) {
	const vendors = {};
	if (!isFields(value)) return vendors;
	for (const npc of content.npcs.values()) {
		const saved = value[npc.id];
		if (npc.service !== "vendor" || !isFields(saved)) continue;
		const stock = saved["stock"];
		const list = Array.isArray(stock) ? stock : [];
		vendors[npc.id] = {
			stock: Array.from({ length: content.trade.stockSize }, (_, index) => readItem(content, list[index])),
			buyback: readItems(content, saved["buyback"]).slice(0, content.trade.buybackSize),
			stale: saved["stale"] !== false || !Array.isArray(stock)
		};
	}
	return vendors;
}
function readFlags(content, value, legacy) {
	const flags = legacy ? { ...content.world.legacyFlags } : {};
	if (!isFields(value)) return flags;
	for (const key of Object.keys(value)) {
		const flag = value[key];
		if (typeof flag === "string" && !content.world.withheld.includes(key)) flags[key] = flag;
	}
	return flags;
}
function readPurse(value) {
	return typeof value === "number" && Number.isSafeInteger(value) && value > 0 ? value : 0;
}
function readChanges(value) {
	if (!isFields(value)) return {};
	return Object.fromEntries(Object.entries(value).filter((entry) => typeof entry[1] === "string"));
}
function readSave(content, value) {
	if (!isFields(value) || !READABLE_VERSIONS.has(value["version"]) || missingRegion(content, value)) return null;
	const level = count(value, "level", 1);
	const xp = count(value, "xp", 0);
	const gold = count(value, "gold", 0);
	const kills = count(value, "kills", 0);
	const skillPoints = count(value, "skillPoints", 0);
	const surge = count(value, "surge", 1);
	const nextItemUid = count(value, "nextItemUid", 1);
	const renamed = content.chart.retired;
	const allocated = renamedList(renamed.places, value["allocated"]);
	const inventory = value["inventory"];
	if (level === null || xp === null || gold === null || kills === null || skillPoints === null || surge === null || nextItemUid === null) return null;
	if (!Array.isArray(allocated) || !Array.isArray(inventory)) return null;
	const allocatedList = allocated;
	const inventoryList = inventory;
	const size = content.player.inventorySize;
	const savedZone = value["zone"];
	const held = withheldZones(content);
	const known = typeof savedZone === "string" && content.zones.has(savedZone) && !held.has(savedZone);
	const legacy = typeof value["version"] !== "number" || value["version"] < FLAGGED_VERSION;
	const retired = typeof savedZone === "string" && !known && content.world.retired?.zones.includes(savedZone) === true ? content.world.retired : null;
	const zone = typeof savedZone === "string" && known ? savedZone : retired !== null ? retired.to : legacy || typeof savedZone === "string" && held.has(savedZone) ? content.world.town : content.world.start;
	const slots = Array.from({ length: size }, (_, index) => readItem(content, inventoryList[index]));
	const worn = readEquipped(content, value["equipped"], slots);
	restack(content, slots);
	const spilled = value["spilled"];
	const spilledList = Array.isArray(spilled) ? spilled : [];
	const satchel = readStash(content, value["satchel"], content.trade.porter.capacity);
	const stashed = readStash(content, value["stash"]);
	const kept = spilledList.map((entry) => readItem(content, entry)).filter((entry) => entry !== null);
	const company = readCompany(content, value["company"], [
		...Object.values(worn.equipped),
		...slots,
		...stashed.stash,
		...stashed.overflow,
		...satchel.stash,
		...satchel.overflow,
		...kept,
		...worn.spilled
	]);
	const companyGear = company.flatMap((member) => Object.values(member.gear));
	const reached = Math.min(Math.floor(level), content.player.xp.maxLevel);
	const savedBar = renamedList(renamed.skills, value["bar"]);
	const savedLearned = renamedList(renamed.skills, value["learned"]);
	const saved = new Set(allocatedList.filter((node) => typeof node === "string"));
	const listed = [...saved].filter((node) => findNode(content, node) !== null);
	const standing = reachablePlaces(content, listed);
	const adopted = adoptLearned(content, savedLearned, standing, listed);
	const taken = [...adopted.allocated];
	const grants = grantIds(content.chart.grants, value["grants"]);
	const unreached = listed.length - standing.length + adopted.refund;
	const room = Math.max(0, earnedPoints(content, reached, grants) - Math.floor(skillPoints) - taken.length - unreached);
	const removed = Math.min(saved.size - listed.length, room);
	const learned = readLearned(content, savedLearned, taken);
	const dressed = dressOnce(content, worn.equipped, {
		...readFlags(content, value["flags"], legacy),
		...retired?.flags
	}, Math.max(Math.floor(nextItemUid), ...companyGear.map((item) => (item?.uid ?? 0) + 1)));
	const armed = armOnce(content, {
		level: reached,
		allocated: taken,
		owned: [
			...companyGear,
			...Object.values(worn.equipped),
			...slots,
			...stashed.stash,
			...satchel.stash,
			...kept
		],
		flags: dressed.flags,
		nextItemUid: dressed.nextItemUid,
		room: slots.filter((slot) => slot === null).length
	});
	const unplaced = [];
	for (const item of armed.laid) {
		const free = slots.indexOf(null);
		if (free < 0) unplaced.push(item);
		else slots[free] = item;
	}
	const savedHero = value["hero"];
	const hero = heroOf(content, typeof savedHero === "string" ? savedHero : null).id;
	const appearance = plainHero(hero) ? readAppearance(value["appearance"], hero) : void 0;
	const tiers = readFlaskTiers(content, value["flaskTiers"]);
	return retireUnworn(content, {
		version: 7,
		hero,
		...appearance === void 0 ? {} : { appearance },
		level: reached,
		xp,
		gold,
		kills,
		skillPoints: Math.floor(skillPoints) + unreached + removed,
		allocated: taken,
		changes: heldChanges(content, taken, readChanges(value["changes"])),
		learned,
		grants,
		treeRevision: content.chart.revision,
		freeReset: bankedReset(content.chart.revision, value["treeRevision"], value["freeReset"]),
		bar: readBar(content, savedBar, learned),
		company,
		inventory: slots,
		equipped: worn.equipped,
		spilled: [
			...kept,
			...worn.spilled,
			...stashed.overflow,
			...satchel.overflow,
			...unplaced
		],
		surge: Math.floor(surge),
		nextItemUid: armed.nextItemUid,
		zone,
		respawn: known ? readRespawn(value["respawn"]) : { type: "start" },
		visited: readVisited(content, value["visited"], zone).filter((id) => !held.has(id)),
		heard: readHeard(content, value["heard"]),
		quests: readQuests(content, value["quests"]),
		waypoints: readWaypoints(content, value["waypoints"]).filter((id) => !held.has(id)),
		explored: readExplored(content, value["explored"]),
		flasks: readFlasks(content, value["flasks"], tiers),
		flaskTiers: tiers,
		porterClock: count(value, "porterClock", 0) ?? 0,
		porterUntil: count(value, "porterUntil", 0) ?? 0,
		satchel: satchel.stash,
		stash: stashed.stash,
		vendors: readVendors(content, value["vendors"]),
		flags: armed.flags,
		glitch: readGlitchSave(value["glitch"]),
		path: typeof value["version"] === "number" && value["version"] >= PATH_VERSION ? pathToSave(readPathLog(value["path"], new Set(content.zones.keys()))) : pathToSave(emptyPathLog()),
		purse: readPurse(value["purse"]),
		tally: readTally(content, value["tally"]),
		portal: readPortal(content, value["portal"], {
			item: (entry) => readItem(content, entry),
			respawn: readRespawn
		}),
		run: readRun(content, value["run"])
	});
}
function isEpoch(value) {
	return typeof value === "number" && Number.isSafeInteger(value) && value >= 1;
}
function epochOf(source, key) {
	const value = source[key] ?? 1;
	return isEpoch(value) ? value : null;
}
function createEpochs(minimum) {
	let current = minimum;
	let dropped = false;
	return {
		current: () => current,
		drop() {
			dropped = true;
		},
		dropped: () => dropped,
		raise(epoch) {
			if (epoch <= current) return false;
			current = epoch;
			return true;
		}
	};
}
// src/backend/ledger-read.ts
var LEDGER_READ = { maxAffixes: 16 };
function whole(source, key, min, max) {
	const value = source[key];
	return typeof value === "number" && Number.isSafeInteger(value) && value >= min && value <= max ? value : null;
}
function readAffix(content, value) {
	if (!isFields(value)) return null;
	const affix = value["affix"];
	const rolled = value["value"];
	if (typeof affix !== "string" || !content.affixes.has(affix) || typeof rolled !== "number" || !Number.isFinite(rolled)) return null;
	return {
		affix,
		value: rolled,
		...value["slotVersion"] === 1 ? { slotVersion: 1 } : {}
	};
}
function readLedgerItem(content, value) {
	if (!isFields(value)) return null;
	const id = value["id"];
	const base = value["base"];
	const rarity = value["rarity"];
	const level = whole(value, "level", 1, content.player.xp.maxLevel);
	const affixes = value["affixes"];
	if (typeof id !== "string" || !LEDGER_ID.test(id) || typeof base !== "string" || !content.itemBases.has(base) || level === null) return null;
	if (typeof rarity !== "string" || !content.rarities.some((entry) => entry.id === rarity)) return null;
	if (!Array.isArray(affixes) || affixes.length > LEDGER_READ.maxAffixes) return null;
	const rolled = affixes.map((entry) => readAffix(content, entry));
	if (!rolled.every((entry) => entry !== null)) return null;
	const read = {
		id,
		base,
		rarity,
		level,
		affixes: rolled.filter((entry) => entry !== null)
	};
	return value["unidentified"] === true ? {
		...read,
		unidentified: true
	} : read;
}
// src/backend/purse-read.ts
var NO_FOLD = {
	folded: [],
	stripped: [],
	unverified: []
};
var PURSE_KINDS = [
	"list",
	"cancel",
	"buy",
	"collect"
];
function kindOf(value) {
	return PURSE_KINDS.find((kind) => kind === value) ?? null;
}
function directionOf(value) {
	if (value === null) return null;
	return value === "in" || value === "out" ? value : void 0;
}
function readEntry(content, value) {
	if (!isFields(value)) return null;
	const id = value["id"];
	const gold = value["gold"];
	const kind = kindOf(value["kind"]);
	const direction = directionOf(value["direction"]);
	if (typeof id !== "number" || !Number.isSafeInteger(id) || id < 1 || typeof gold !== "number" || !Number.isSafeInteger(gold) || kind === null || direction === void 0) return null;
	if (value["item"] === null) return direction === null ? {
		id,
		kind,
		gold,
		item: null,
		direction
	} : null;
	const item = readLedgerItem(content, value["item"]);
	return item === null || direction === null ? null : {
		id,
		kind,
		gold,
		item,
		direction
	};
}
function readEntries(content, value) {
	if (!Array.isArray(value)) return null;
	const read = value.map((entry) => readEntry(content, entry));
	return read.every((entry) => entry !== null) ? read.filter((entry) => entry !== null) : null;
}
function readLedgerIds(value) {
	if (!Array.isArray(value)) return null;
	const list = value;
	return list.every((id) => typeof id === "string" && LEDGER_ID.test(id)) ? list.filter((id) => typeof id === "string") : null;
}
function readFold(content, body) {
	if (!isFields(body)) return NO_FOLD;
	const folded = body["folded"] === void 0 ? [] : readEntries(content, body["folded"]);
	const stripped = body["stripped"] === void 0 ? [] : readLedgerIds(body["stripped"]);
	const unverified = body["unverified"] === void 0 ? [] : readLedgerIds(body["unverified"]);
	return {
		folded: folded ?? [],
		stripped: stripped ?? [],
		unverified: unverified ?? []
	};
}
function emptyFold(fold) {
	return fold.folded.length === 0 && fold.stripped.length === 0 && fold.unverified.length === 0;
}
var SIGNED_OUT = "signed_out";
var PERF_PROTOCOL = {
	path: "/v1/perf",
	histogramEdgesMs: [
		6,
		10,
		14,
		20,
		25,
		30,
		36,
		45,
		55,
		70,
		100,
		150,
		250,
		500,
		1e3
	],
	overMs: [
		33,
		50,
		100,
		250
	],
	maxWindows: 6,
	hardwareChars: 120
};
var EVENTS_PROTOCOL = {
	path: "/v1/events",
	maxEvents: 60,
	maxFields: 8,
	textChars: 64
};
var RANKINGS = [
	"level",
	"damage",
	"life",
	"played",
	"kills",
	"deaths"
];
var RETRY_AFTER_CAP_MS = 12e4;
var KEEPALIVE_LIMIT_CHARS = 6e4;
function retryAfterMs(header) {
	if (header === null || header.trim() === "") return null;
	const seconds = Number(header);
	return Number.isFinite(seconds) && seconds > 0 ? Math.min(RETRY_AFTER_CAP_MS, seconds * 1e3) : null;
}
function revisionOf(source) {
	const value = source["revision"];
	return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : null;
}
function readCloudState(content, value) {
	if (!isFields(value)) return null;
	const revision = revisionOf(value);
	const epoch = epochOf(value, "epoch");
	const updatedAt = value["updatedAt"];
	if (revision === null || epoch === null) return null;
	if (value["save"] === null) return updatedAt === null || typeof updatedAt === "string" ? {
		save: null,
		revision,
		updatedAt,
		epoch
	} : null;
	const save = readSave(content, value["save"]);
	if (save === null || typeof updatedAt !== "string") return null;
	return {
		save,
		revision,
		updatedAt,
		epoch
	};
}
function readCloudStash(content, value) {
	const stash = isFields(value) ? value["stash"] : null;
	if (!isFields(stash) || !Array.isArray(stash["items"])) return null;
	const revision = revisionOf(stash);
	const gold = stash["gold"];
	const shared = typeof gold === "number" && Number.isSafeInteger(gold) && gold >= 0 ? gold : null;
	return revision === null ? null : {
		items: readItemList(content, stash["items"]),
		gold: shared,
		revision
	};
}
function stashRevisionOf(value) {
	const revision = isFields(value) ? value["stashRevision"] : null;
	return typeof revision === "number" && Number.isSafeInteger(revision) && revision >= 0 ? revision : null;
}
function cloudSaveUnreadable(content, value) {
	return isFields(value) && value["save"] !== null && value["save"] !== void 0 && readSave(content, value["save"]) === null;
}
function readGuest(value) {
	if (!isFields(value)) return null;
	const accountId = value["accountId"];
	const token = value["token"];
	return typeof accountId === "string" && typeof token === "string" && accountId !== "" && token !== "" ? {
		accountId,
		token
	} : null;
}
function textOf$1(source, key) {
	const value = source[key];
	return typeof value === "string" && value !== "" ? value : null;
}
function nameOf(source) {
	const value = source["name"];
	if (value === null || value === void 0) return null;
	return typeof value === "string" ? value : void 0;
}
function offered(value, key) {
	if (value === null || value === void 0) return null;
	if (!isFields(value)) return void 0;
	return textOf$1(value, key) ?? void 0;
}
function readProviders(value) {
	if (!isFields(value)) return null;
	const googleClientId = offered(value["google"], "clientId");
	const emailSiteKey = offered(value["email"], "turnstileSiteKey");
	if (googleClientId === void 0 || emailSiteKey === void 0 || !("google" in value)) return null;
	return {
		googleClientId,
		emailSiteKey,
		signOutEverywhere: value["signOutEverywhere"] === true
	};
}
function readEverywhereToken(value) {
	if (!isFields(value)) return null;
	const token = value["token"];
	return typeof token === "string" && token !== "" ? token : null;
}
var MS_PER_SECOND = 1e3;
var DEFAULT_RESEND_MS = 6e4;
var MAX_RESEND_MS = 6e5;
function readEmailSent(value) {
	if (!isFields(value) || value["sent"] !== true) return null;
	const seconds = value["resendAfterSeconds"];
	if (seconds === void 0) return DEFAULT_RESEND_MS;
	return typeof seconds === "number" && Number.isFinite(seconds) && seconds >= 0 ? Math.min(MAX_RESEND_MS, seconds * MS_PER_SECOND) : null;
}
function errorCodeOf(body) {
	const error = isFields(body) ? body["error"] : null;
	return (isFields(error) ? textOf$1(error, "code") : null) ?? "unknown";
}
function attemptsLeftOf(body) {
	const left = isFields(body) ? body["attemptsLeft"] : null;
	return typeof left === "number" && Number.isSafeInteger(left) && left >= 0 ? left : null;
}
function readProfile(value) {
	if (!isFields(value)) return null;
	const accountId = textOf$1(value, "accountId");
	const kind = value["kind"];
	const name = nameOf(value);
	if (accountId === null || name === void 0 || kind !== "guest" && kind !== "google" && kind !== "email") return null;
	const supporterTier = parseSupporterTier(value["supporterTier"]);
	return supporterTier === null ? {
		accountId,
		kind,
		name
	} : {
		accountId,
		kind,
		name,
		supporterTier
	};
}
function readSession(value) {
	if (!isFields(value)) return null;
	const accountId = textOf$1(value, "accountId");
	const token = textOf$1(value, "token");
	const outcome = value["outcome"];
	const name = nameOf(value);
	if (accountId === null || token === null || name === void 0 || outcome !== "linked" && outcome !== "existing") return null;
	return {
		accountId,
		token,
		outcome,
		name
	};
}
async function exchange(fetchFn, url, init) {
	try {
		const response = await fetchFn(url, init);
		const raw = await response.text();
		let body = null;
		try {
			body = JSON.parse(raw);
		} catch {
			body = null;
		}
		const timing = /(?:^|,)\s*game;dur=(\d{1,7})\s*(?:,|$)/.exec(response.headers.get("server-timing") ?? "")?.[1];
		return {
			...timing === void 0 ? {} : { serverMs: Number(timing) },
			status: response.status,
			retryAfter: response.headers.get("retry-after"),
			body
		};
	} catch {
		return null;
	}
}
function failureOf(answer) {
	if (answer === null) return {
		kind: "retry",
		afterMs: null
	};
	if (answer.status === 401) return errorCodeOf(answer.body) === "signed_out" ? { kind: "signed-out" } : { kind: "unauthorized" };
	if (answer.status === 429) return {
		kind: "retry",
		afterMs: retryAfterMs(answer.retryAfter)
	};
	if (answer.status === 408 || answer.status >= 500) return {
		kind: "retry",
		afterMs: null
	};
	return {
		kind: "refused",
		status: answer.status
	};
}
function succeeded(answer) {
	return answer !== null && answer.status >= 200 && answer.status < 300;
}
function headers(token) {
	return {
		Authorization: `Bearer ${token}`,
		"Content-Type": "application/json"
	};
}
function nonNegInt(value) {
	return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : null;
}
function readSiteGitHubStatsPayload(raw, fallback) {
	if (!isFields(raw)) return null;
	const stars = nonNegInt(raw["stars"]);
	const forks = nonNegInt(raw["forks"]);
	if (stars === null || forks === null) return null;
	const openIssues = nonNegInt(raw["openIssues"]) ?? fallback.openIssues;
	const url = raw["url"];
	const license = raw["license"];
	const repo = raw["repo"];
	return {
		repo: typeof repo === "string" && repo !== "" ? repo : fallback.repo,
		url: typeof url === "string" && url.startsWith("https://github.com/") ? url : fallback.url,
		stars,
		forks,
		openIssues,
		license: typeof license === "string" && license !== "" ? license : fallback.license,
		live: raw["live"] === true
	};
}
async function fetchSiteGitHubEndpoint(baseUrl, fallback, fetchFn, signal) {
	const answer = await exchange(fetchFn, `${baseUrl}/v1/site/github`, {
		method: "GET",
		signal
	});
	if (!succeeded(answer)) return null;
	return readSiteGitHubStatsPayload(answer.body, fallback);
}
var plainRequest = (_operation, fetchFn, url, init) => exchange(fetchFn, url, init);
function createApi(baseUrl, fetchFn, content, request = plainRequest) {
	return {
		async createGuest(signal) {
			const answer = await exchange(fetchFn, `${baseUrl}/v1/guest`, {
				method: "POST",
				signal
			});
			if (!succeeded(answer)) return failureOf(answer);
			const account = readGuest(answer.body);
			return account === null ? {
				kind: "refused",
				status: answer.status
			} : {
				kind: "ok",
				account
			};
		},
		async readSave(token, signal) {
			const answer = await request("load", fetchFn, `${baseUrl}/v1/save`, {
				method: "GET",
				headers: headers(token),
				signal
			});
			if (!succeeded(answer)) return failureOf(answer);
			const state = readCloudState(content, answer.body);
			if (state !== null) return {
				kind: "ok",
				state,
				stash: readCloudStash(content, answer.body)
			};
			return cloudSaveUnreadable(content, answer.body) ? { kind: "unreadable" } : {
				kind: "refused",
				status: answer.status
			};
		},
		async writeSave(token, save, baseRevision, epoch, signal, play = null, stashRevision = null, sharedGold = false) {
			const shared = stashRevision === null ? {} : sharedGold ? {
				stashRevision,
				sharedGold
			} : { stashRevision };
			const body = JSON.stringify(play === null ? {
				save,
				baseRevision,
				epoch,
				...shared
			} : {
				save,
				baseRevision,
				epoch,
				play: play.id,
				claim: play.claim,
				receipt: true,
				...shared
			});
			const answer = await request("save", fetchFn, `${baseUrl}/v1/save`, {
				method: "PUT",
				headers: headers(token),
				body,
				signal,
				keepalive: body.length < KEEPALIVE_LIMIT_CHARS
			});
			if (answer !== null && answer.status === 409 && errorCodeOf(answer.body) === "stale_epoch") {
				const current = isFields(answer.body) ? answer.body["epoch"] : null;
				return isEpoch(current) && current > epoch ? {
					kind: "stale",
					epoch: current
				} : {
					kind: "refused",
					status: 409
				};
			}
			if (answer !== null && answer.status === 409 && errorCodeOf(answer.body) === "server_behind") return { kind: "behind" };
			if (answer !== null && answer.status === 409 && errorCodeOf(answer.body) === "played_elsewhere") return { kind: "elsewhere" };
			if (answer !== null && answer.status === 409 && errorCodeOf(answer.body) === "stash_conflict") {
				const stash = readCloudStash(content, answer.body);
				return stash === null ? {
					kind: "refused",
					status: 409
				} : {
					kind: "stash_conflict",
					stash
				};
			}
			if (answer !== null && answer.status === 409) {
				const current = isFields(answer.body) ? readCloudState(content, answer.body["current"]) : null;
				return current === null ? {
					kind: "refused",
					status: 409
				} : {
					kind: "conflict",
					current
				};
			}
			if (!succeeded(answer)) return failureOf(answer);
			if (play !== null && isFields(answer.body) && answer.body["receipt"] === true) {
				const revision = revisionOf(answer.body);
				const updatedAt = answer.body["updatedAt"];
				const sharedRevision = stashRevisionOf(answer.body);
				if (revision !== baseRevision + 1 || answer.body["epoch"] !== epoch || typeof updatedAt !== "string" || !Number.isFinite(Date.parse(updatedAt)) || !Array.isArray(answer.body["folded"]) || !Array.isArray(answer.body["stripped"]) || !Array.isArray(answer.body["unverified"]) || stashRevision !== null && sharedRevision === null) return {
					kind: "refused",
					status: answer.status
				};
				const fold = readFold(content, answer.body);
				if (fold.folded.length !== answer.body["folded"].length || fold.stripped.length !== answer.body["stripped"].length || fold.unverified.length !== answer.body["unverified"].length) return {
					kind: "refused",
					status: answer.status
				};
				return {
					kind: "ok",
					copy: {
						revision,
						updatedAt,
						epoch
					},
					fold,
					stashRevision: sharedRevision
				};
			}
			const state = readCloudState(content, answer.body);
			return state === null || state.save === null ? {
				kind: "refused",
				status: answer.status
			} : {
				kind: "ok",
				copy: state,
				fold: readFold(content, answer.body),
				stashRevision: stashRevisionOf(answer.body)
			};
		},
		leavePlay(token, play) {
			exchange(fetchFn, `${baseUrl}/v1/play/leave`, {
				method: "POST",
				headers: headers(token),
				body: JSON.stringify({ play }),
				keepalive: true
			});
		},
		async providers(signal) {
			const answer = await exchange(fetchFn, `${baseUrl}/v1/auth/providers`, {
				method: "GET",
				signal
			});
			if (!succeeded(answer)) return failureOf(answer);
			const providers = readProviders(answer.body);
			return providers === null ? {
				kind: "refused",
				status: answer.status
			} : {
				kind: "ok",
				providers
			};
		},
		async profile(token, signal) {
			const answer = await exchange(fetchFn, `${baseUrl}/v1/me`, {
				method: "GET",
				headers: headers(token),
				signal
			});
			if (!succeeded(answer)) return failureOf(answer);
			const profile = readProfile(answer.body);
			return profile === null ? {
				kind: "refused",
				status: answer.status
			} : {
				kind: "ok",
				profile
			};
		},
		async googleSignIn(token, accessToken, signal) {
			const answer = await exchange(fetchFn, `${baseUrl}/v1/auth/google`, {
				method: "POST",
				headers: headers(token),
				body: JSON.stringify({ accessToken }),
				signal
			});
			if (!succeeded(answer)) return failureOf(answer);
			const session = readSession(answer.body);
			return session === null ? {
				kind: "refused",
				status: answer.status
			} : {
				kind: "ok",
				session
			};
		},
		async signOut(token, signal) {
			const answer = await exchange(fetchFn, `${baseUrl}/v1/signout`, {
				method: "POST",
				headers: headers(token),
				signal
			});
			return succeeded(answer) ? { kind: "ok" } : failureOf(answer);
		},
		async signOutEverywhere(token, signal) {
			const answer = await exchange(fetchFn, `${baseUrl}/v1/signout/everywhere`, {
				method: "POST",
				headers: headers(token),
				signal
			});
			if (!succeeded(answer)) return failureOf(answer);
			const next = readEverywhereToken(answer.body);
			return next === null ? {
				kind: "refused",
				status: answer.status
			} : {
				kind: "ok",
				token: next
			};
		},
		async emailStart(token, email, turnstileToken, signal) {
			const answer = await exchange(fetchFn, `${baseUrl}/v1/auth/email/start`, {
				method: "POST",
				headers: headers(token),
				body: JSON.stringify({
					email,
					turnstileToken
				}),
				signal
			});
			if (answer === null) return { kind: "unreachable" };
			const resendAfterMs = succeeded(answer) ? readEmailSent(answer.body) : null;
			if (resendAfterMs !== null) return {
				kind: "sent",
				resendAfterMs
			};
			return {
				kind: "refused",
				status: answer.status,
				code: errorCodeOf(answer.body),
				retryAfterMs: retryAfterMs(answer.retryAfter)
			};
		},
		async emailVerify(token, email, code, signal) {
			const answer = await exchange(fetchFn, `${baseUrl}/v1/auth/email/verify`, {
				method: "POST",
				headers: headers(token),
				body: JSON.stringify({
					email,
					code
				}),
				signal
			});
			if (answer === null) return { kind: "unreachable" };
			const session = succeeded(answer) ? readSession(answer.body) : null;
			if (session !== null) return {
				kind: "ok",
				session
			};
			const attemptsLeft = attemptsLeftOf(answer.body);
			if (answer.status === 422 && errorCodeOf(answer.body) === "wrong_code" && attemptsLeft !== null) return {
				kind: "wrong",
				attemptsLeft
			};
			return {
				kind: "refused",
				status: answer.status,
				code: errorCodeOf(answer.body),
				retryAfterMs: retryAfterMs(answer.retryAfter)
			};
		}
	};
}
// src/browser-timers.ts
function createBrowserTimers() {
	return { after: (ms, task) => {
		const handle = window.setTimeout(task, ms);
		return () => {
			window.clearTimeout(handle);
		};
	} };
}
function createBrowserFrames() {
	return { request: (callback) => {
		requestAnimationFrame(() => callback());
	} };
}
function createBrowserScheduler() {
	return { request: (callback) => {
		requestAnimationFrame(callback);
	} };
}
function createBrowserFrameClock() {
	return {
		timers: createBrowserTimers(),
		now: () => performance.now()
	};
}
// src/google-identity.ts
var GOOGLE_IDENTITY = {
	script: "https://accounts.google.com/gsi/client?hl=en",
	mark: "https://www.gstatic.com/images/branding/googleg/svg/googleg_standard_clr_18px.svg",
	markLoaded: "loaded",
	attempts: 4,
	retryMs: 1500,
	scope: "openid profile email",
	prompt: "select_account"
};
var POPUP_ENDS = {
	popup_closed: "closed",
	popup_failed_to_open: "blocked"
};
var DECLINED = "access_denied";
function fieldOf$1(source, key) {
	if (typeof source !== "object" && typeof source !== "function" || source === null) return void 0;
	return Reflect.get(source, key);
}
function isTokenApi(value) {
	return typeof fieldOf$1(value, "initTokenClient") === "function";
}
function isTokenClient(value) {
	return typeof fieldOf$1(value, "requestAccessToken") === "function";
}
function readAccessToken(response) {
	const token = fieldOf$1(response, "access_token");
	return typeof token === "string" && token !== "" ? token : null;
}
function readEnd(error) {
	const type = fieldOf$1(error, "type");
	if (fieldOf$1(error, "error") === DECLINED) return "closed";
	return (typeof type === "string" ? POPUP_ENDS[type] : void 0) ?? "failed";
}
function readIdentityApi(globals) {
	const api = fieldOf$1(fieldOf$1(fieldOf$1(globals, "google"), "accounts"), "oauth2");
	if (!isTokenApi(api)) return null;
	return { start(options) {
		const client = api.initTokenClient({
			client_id: options.clientId,
			scope: GOOGLE_IDENTITY.scope,
			prompt: GOOGLE_IDENTITY.prompt,
			callback: (response) => {
				const token = readAccessToken(response);
				if (token === null) options.onEnd(readEnd(response));
				else options.onToken(token);
			},
			error_callback: (error) => {
				options.onEnd(readEnd(error));
			}
		});
		return { ask() {
			if (isTokenClient(client)) client.requestAccessToken();
			else options.onEnd("failed");
		} };
	} };
}
function showGoogleMark(image) {
	return new Promise((resolve) => {
		image.addEventListener("load", () => {
			image.classList.add(GOOGLE_IDENTITY.markLoaded);
			resolve();
		}, { once: true });
		image.addEventListener("error", resolve, { once: true });
		image.src = GOOGLE_IDENTITY.mark;
	});
}
function fetchScript$1() {
	return new Promise((resolve) => {
		const script = document.createElement("script");
		script.src = GOOGLE_IDENTITY.script;
		script.async = true;
		script.addEventListener("load", () => {
			resolve(readIdentityApi(window));
		});
		script.addEventListener("error", () => {
			script.remove();
			resolve(null);
		});
		document.head.append(script);
	});
}
function pause$1(ms) {
	return new Promise((resolve) => {
		window.setTimeout(resolve, ms);
	});
}
async function loadWithin$1(attemptsLeft) {
	const ready = readIdentityApi(window);
	if (ready !== null) return ready;
	if (attemptsLeft <= 0) return null;
	const loaded = await fetchScript$1();
	if (loaded !== null) return loaded;
	await pause$1(GOOGLE_IDENTITY.retryMs);
	return loadWithin$1(attemptsLeft - 1);
}
function loadGoogleIdentity() {
	return loadWithin$1(GOOGLE_IDENTITY.attempts);
}
// src/turnstile.ts
var TURNSTILE = {
	script: "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit",
	action: "email-sign-in",
	attempts: 3,
	retryMs: 1500,
	tokenWaitMs: 6e4
};
function fieldOf(source, key) {
	if (typeof source !== "object" && typeof source !== "function" || source === null) return void 0;
	return Reflect.get(source, key);
}
function isTurnstileApi(value) {
	return typeof fieldOf(value, "render") === "function" && typeof fieldOf(value, "reset") === "function" && typeof fieldOf(value, "remove") === "function";
}
function readTurnstileApi(globals) {
	const api = fieldOf(globals, "turnstile");
	return isTurnstileApi(api) ? api : null;
}
function createTurnstileGate(options) {
	const { api, mount, siteKey, timers, onInteractive } = options;
	let current = null;
	let failed = false;
	let waiting = [];
	const settle = (token) => {
		const ready = waiting;
		waiting = [];
		for (const resolve of ready) resolve(token);
	};
	const rendered = api.render(mount, {
		sitekey: siteKey,
		action: TURNSTILE.action,
		theme: "dark",
		size: "normal",
		appearance: "interaction-only",
		callback: (token) => {
			if (typeof token !== "string" || token === "") return;
			current = token;
			failed = false;
			onInteractive(false);
			settle(token);
		},
		"expired-callback": () => {
			current = null;
		},
		"error-callback": () => {
			current = null;
			failed = true;
			onInteractive(false);
			settle(null);
		},
		"before-interactive-callback": () => {
			onInteractive(true);
		},
		"after-interactive-callback": () => {
			onInteractive(false);
		}
	});
	const widgetId = typeof rendered === "string" ? rendered : null;
	return {
		token() {
			if (current !== null) return Promise.resolve(current);
			if (failed || widgetId === null) {
				failed = false;
				if (widgetId !== null) api.reset(widgetId);
				if (widgetId === null) return Promise.resolve(null);
			}
			return new Promise((resolve) => {
				let done = false;
				const finish = (token) => {
					if (done) return;
					done = true;
					cancel();
					resolve(token);
				};
				const cancel = timers.after(TURNSTILE.tokenWaitMs, () => {
					waiting = waiting.filter((entry) => entry !== finish);
					finish(null);
				});
				waiting.push(finish);
			});
		},
		spend() {
			current = null;
			if (widgetId !== null) api.reset(widgetId);
		}
	};
}
function fetchScript() {
	return new Promise((resolve) => {
		const script = document.createElement("script");
		script.src = TURNSTILE.script;
		script.async = true;
		script.addEventListener("load", () => {
			resolve(readTurnstileApi(window));
		});
		script.addEventListener("error", () => {
			script.remove();
			resolve(null);
		});
		document.head.append(script);
	});
}
function pause(ms) {
	return new Promise((resolve) => {
		window.setTimeout(resolve, ms);
	});
}
async function loadWithin(attemptsLeft) {
	const ready = readTurnstileApi(window);
	if (ready !== null) return ready;
	if (attemptsLeft <= 0) return null;
	const loaded = await fetchScript();
	if (loaded !== null) return loaded;
	await pause(TURNSTILE.retryMs);
	return loadWithin(attemptsLeft - 1);
}
var loading = null;
function loadTurnstile() {
	loading ??= loadWithin(TURNSTILE.attempts).then((api) => {
		if (api === null) loading = null;
		return api;
	});
	return loading;
}
// src/backend/local.ts
var SAVE_KEY = "the-lost-storm.save.v1";
var UNREADABLE_KEY = "the-lost-storm.save.v1.unreadable";
function localSaveText(save, epoch) {
	return JSON.stringify({
		...save,
		epoch
	});
}
function readLocalSave(content, text) {
	if (text === null) return null;
	let parsed;
	try {
		parsed = JSON.parse(text);
	} catch {
		return null;
	}
	if (!isFields(parsed)) return null;
	const epoch = epochOf(parsed, "epoch");
	const save = readSave(content, parsed);
	return epoch === null || save === null ? null : {
		save,
		epoch
	};
}
function unreadable(content, text) {
	if (text === null) return false;
	let parsed;
	try {
		parsed = JSON.parse(text);
	} catch {
		return true;
	}
	return readSave(content, parsed) === null;
}
function keepUnreadable(content, store, text) {
	if (text === null || store.read("the-lost-storm.save.v1.unreadable") !== null || !unreadable(content, text)) return false;
	return store.write(UNREADABLE_KEY, text);
}
function createLocalBackend(content, store, epochs, shared = null) {
	let setAside = false;
	let stash = null;
	let gold = null;
	return {
		load: () => {
			const held = shared?.read() ?? null;
			stash = shared === null ? null : held?.items ?? shared.gathered();
			gold = shared === null ? null : held?.gold ?? shared.gatheredGold();
			const text = store.read(SAVE_KEY);
			const stored = readLocalSave(content, text);
			if (stored === null) {
				setAside = keepUnreadable(content, store, text) || setAside;
				return Promise.resolve(null);
			}
			if (stored.epoch >= epochs.current()) return Promise.resolve(stored.save);
			epochs.drop();
			store.remove(SAVE_KEY);
			return Promise.resolve(null);
		},
		save: (save) => {
			return store.write("the-lost-storm.save.v1", localSaveText(save, epochs.current())) && shared?.keep(save.stash, save.gold) !== false;
		},
		stash: () => stash,
		gold: () => gold,
		reset: () => {
			store.remove(SAVE_KEY);
			return Promise.resolve();
		},
		flush: () => void 0,
		leave: () => void 0,
		close: () => void 0,
		sync: () => Promise.resolve(),
		settled: () => false,
		account: () => Promise.resolve(false),
		onFold: () => void 0,
		state: () => "offline",
		subscribe: () => void 0,
		freshStart: () => epochs.dropped(),
		setAside: () => setAside
	};
}
// src/web-storage.ts
function createWebStore(storage) {
	return {
		read(key) {
			try {
				return storage().getItem(key);
			} catch {
				return null;
			}
		},
		write(key, value) {
			try {
				storage().setItem(key, value);
				return true;
			} catch {
				return false;
			}
		},
		remove(key) {
			try {
				storage().removeItem(key);
			} catch {
				return;
			}
		}
	};
}
// src/storage.ts
function storageReady() {
	return Promise.resolve();
}
function createBrowserStore() {
	return createWebStore(() => window.localStorage);
}
// src/backend/sync-record.ts
var SYNC_KEY = "the-lost-storm.cloud.v1";
function textOf(source, key) {
	const value = source[key];
	return typeof value === "string" && value !== "" ? value : null;
}
function nullableTextOf(source, key) {
	const value = source[key];
	if (value === null) return null;
	return typeof value === "string" ? value : void 0;
}
function flagOf(source, key) {
	const value = source[key];
	return typeof value === "boolean" ? value : null;
}
function parseSyncRecord(text, serverUrl) {
	if (text === null) return null;
	let parsed;
	try {
		parsed = JSON.parse(text);
	} catch {
		return null;
	}
	if (!isFields(parsed)) return null;
	const url = textOf(parsed, "serverUrl");
	const accountId = textOf(parsed, "accountId");
	const token = textOf(parsed, "token");
	const revision = parsed["revision"];
	const updatedAt = nullableTextOf(parsed, "updatedAt");
	const savedAt = nullableTextOf(parsed, "savedAt");
	const pending = flagOf(parsed, "pending");
	const overwriteCloud = flagOf(parsed, "overwriteCloud");
	if (url !== serverUrl || accountId === null || token === null) return null;
	if (typeof revision !== "number" || !Number.isSafeInteger(revision) || revision < 0) return null;
	if (updatedAt === void 0 || savedAt === void 0 || pending === null || overwriteCloud === null) return null;
	return {
		serverUrl: url,
		accountId,
		token,
		revision,
		updatedAt,
		savedAt,
		pending,
		overwriteCloud
	};
}
function serializeSyncRecord(record) {
	return JSON.stringify(record);
}
// src/site/crest-icon.ts
var SVG_NS = "http://www.w3.org/2000/svg";
var VIEW = 16;
var CREST_PATHS = {
	wayfarer: "M8 1L9.7 6.3L15 8L9.7 9.7L8 15L6.3 9.7L1 8L6.3 6.3Z",
	stormkeeper: "M8 .8L15.2 8L8 15.2L.8 8ZM9.2 3.9L5 8.7H7.6L6.8 12.1L11 7.3H8.4Z",
	warden: "M1.4 3.2L4.6 5.4L8 1.2L11.4 5.4L14.6 3.2V9.2C14.6 12.2 11.6 14 8 15.2C4.4 14 1.4 12.2 1.4 9.2ZM9 5.6L5.2 9.6H7.5L6.9 12.6L10.8 8.6H8.5Z"
};
function createCrestIcon(tier, size) {
	const icon = document.createElementNS(SVG_NS, "svg");
	icon.setAttribute("viewBox", `0 0 ${String(VIEW)} ${String(VIEW)}`);
	icon.setAttribute("width", String(size));
	icon.setAttribute("height", String(size));
	icon.setAttribute("aria-hidden", "true");
	const path = document.createElementNS(SVG_NS, "path");
	path.setAttribute("fill", "currentColor");
	path.setAttribute("fill-rule", "evenodd");
	path.setAttribute("d", CREST_PATHS[tier]);
	icon.append(path);
	return icon;
}
export { requestGlitch as $, hoardHolds as $a, toldFlag as $c, lineWalkable as $d, sameMark as $f, bufferPress as $i, placeIn as $l, stepEchoes as $n, MOVEMENT as $o, heroAuras as $r, computeStats as $s, storyFlagNames as $t, heroWears as $u, readSession as A, clampDepth as Aa, refundBlock as Ac, personalScore as Ad, isFloorCell as Af, reserveItem as Ai, advanceDialogue as Al, pickFoe as An, keepOutOfWards as Ao, TECHNIQUES as Ar, emptyPowerState as As, heldIn as At, emptyEquipment as Au, portalFromSave as B, emptyRun as Ba, closingSpecialties as Bc, RARITY_MARKERS as Bd, clamp$1 as Bf, zoneGrid as Bi, spawnNpcs as Bl, stepBosses as Bn, REVIVE_KINDS as Bo, kill as Br, hostileFrom as Bs, momentFade as Bt, rarityRank as Bu, createApi as C, refreshPowers as Ca, canRefund as Cc, key as Cd, tileHeight as Cf, pursuitGroup as Ci, stepTrade as Cl, moveExit as Cn, pathPowers as Co, stepAreas as Cr, dropOnGround as Cs, townZone as Ct, changeCompanyGear as Cu, fetchSiteGitHubEndpoint as D, sortInventory as Da, isStartingPlace as Dc, tn as Dd, CORNER_PILLAR_RADIUS as Df, giveTickets as Di, tieredFlask as Dl, settleQuests as Dn, pickName$1 as Do, stepMinions as Dr, heroStanceMods as Ds, exitWaits as Dt, companyStats as Du, failureOf as E, slotSkill as Ea, holdingTrunk as Ec, t as Ed, CLIFF_SIDES as Ef, emptyLedger as Ei, offerFor as El, currentObjective as En, pickChoices as Eo, minionShown as Er, writeFlags as Es, restoreKept as Et, companySlot as Eu, readLedgerItem as F, copySetup as Fa, startingPlaces as Fc, GROUND_KEEPS as Fd, zoneColumns as Ff, takeOath as Fi, hasNews as Fl, stepSurge as Fn, endMonsterFrame as Fo, findPath as Fr, wornPowers as Fs, echoFade as Ft, itemName as Fu, isExplored as G, pinned as Ga, specialtyOf as Gc, echoInput as Gd, length as Gf, equipDuelFamily as Gi, partyMembers as Gl, clearProjectiles as Gn, MOMENTUM as Go, heldAtLine as Gr, targetProblem as Gs, startMoments as Gt, sourceItemName as Gu, decodeExplored as H, leanBoostOf as Ha, heldInSpecialty as Hc, recalledFight as Hd, distance as Hf, MANTLE_CUTS as Hi, isMember as Hl, blockedReason as Hn, FORK_POWERS as Ho, targetsOf as Hr, partyHeroes as Hs, nearestFight as Ht, rollPool as Hu, createEpochs as I, dangerOf as Ia, xpToNextLevel as Ic, GROUND_MODELS as Id, zoneRows as If, bossPackProblems as Ii, isLeaving as Il, wadeOf as In, monsterById as Io, nearFace as Ir, wornVariants as Is, fightZones as It, keepsOwnBase as Iu, emptyPathLog as J, shapedHere as Ja, emptyTally as Jc, blockerGap as Jd, rotate as Jf, DUEL_KIT as Ji, questState as Jl, readyToRepeat as Jn, glidesWith as Jo, piecesHolding as Jr, swornIn as Js, strikeGround as Jt, describeMod as Ju, shiftExplored as K, runElapsed as Ka, specialtyPlaces as Kc, echoNetFits as Kd, lerp as Kf, readyBenchHero as Ki, allHold as Kl, endTravel as Kn, aimGlide as Ko, holdLine as Kr, triggerProblems as Ks, stepMoments as Kt, describeEmpoweredMod as Ku, copyVendors as L, depthAdvance as La, xpToReach as Lc, ITEM_STATS as Ld, convexHull as Lf, conditionProblems as Li, jumpDialogue as Ll, keepOut as Ln, moveLivingInFrame as Lo, findActor as Lr, wouldPassLimit as Ls, forceStrike as Lt, leanedWeight as Lu, succeeded as M, clockSeconds as Ma, refundState as Mc, createRng as Md, tileAtCell as Mf, WIGHT as Mi, closeDialogue as Ml, spawnPackNear as Mn, wardStops as Mo, FORMATION as Mr, heldPowers as Ms, NPC_WALK as Mt, isStoryItem as Mu, emptyFold as N, conditionFrom as Na, respecCost as Nc, ARMOUR_MATERIALS as Nd, wallCorners as Nf, canTakeOath as Ni, dismissDialogue as Nl, spawnPacks as Nn, wardStrength as No, companyOutfit as Nr, heldTriggers as Ns, stepNpcs as Nt, itemLines as Nu, headers as O, unequip as Oa, joinBlock as Oc, focusedEnemy as Od, distanceToCell as Of, keepTickets as Oi, upgradeReady as Ol, startQuests as On, mayStrike as Oo, HUNT as Or, stepStances as Os, stepScene as Ot, affixValue as Ou, readEntries as P, copyRun as Pa, respecState as Pc, CAST_ORIGINS as Pd, wallEdges as Pf, lampsMatch as Pi, easeLeaving as Pl, stepMonster as Pn, beginMonsterFrame as Po, directPath as Pr, stepPowerState as Ps, MOMENTS as Pt, itemMods as Pu, createGlitchState as Q, hoardGain as Qa, armedWhere as Qc, lineOfSight as Qd, readSupporterMark as Qf, EMPTY_BUFFER as Qi, fits as Ql, stepAction as Qn, stepMomentum as Qo, stokeHeat as Qr, armourScaleAt as Qs, bookOf as Qt, statLabel as Qu, readItemList as R, depthLevel as Ra, armBody as Rc, POWER_TARGETS as Rd, drained as Rf, objectivePaths as Ri, npcAt as Rl, stepWaitingPacks as Rn, PLAYER_SIDE as Ro, guardRaised as Rr, findHero as Rs, insideAwakeMoment as Rt, legacyRare as Ru, SIGNED_OUT as S, refreshPlayer as Sa, canAllocate as Sc, fill as Sd, terrainNoise as Sf, attacksHeld as Si, stationReach as Sl, exitUnder as Sn, forkCount as So, clearAreas as Sr, rollsSteady as Ss, stepCheckpoints as St, COMPANY_STORED as Su, exchange as T, respecChart as Ta, findNode as Tc, setUiText as Td, zoneCache as Tf, confirmItem as Ti, baseFlask as Tl, activeQuests as Tn, isStair as To, timeScaleOf as Tr, endedActs as Ts, closePortal as Tt, companyKnown as Tu, exploreGrid as U, maxUnlockedDepth as Ua, heldSpecialties as Uc, teamScore as Ud, dot as Uf, VAULTS as Ui, lootOwner as Ul, channelInterval as Un, RUN_PICKS as Uo, teamOf as Ur, partyOf as Us, restEchoes as Ut, slotName as Uu, EXPLORE as V, endRun as Va, farthestPlace as Vc, WEAPON_KINDS as Vd, directionOf$1 as Vf, CRESTS as Vi, talkable as Vl, SKILLS as Vn, TRAIL_FROM as Vo, offenceOf$1 as Vr, isPrimary as Vs, momentOfEcho as Vt, rollItem as Vu, exploredSize as W, paceTarget as Wa, specialtyClosed as Wc, ECHO_POLICY as Wd, facingOf as Wf, VAULT_RADIUS as Wi, othersStand as Wl, chargeOf as Wn, TEMPER_PILLARS as Wo, versusScale as Wr, powerRuleProblems as Ws, shiftMoments as Wt, slotOf as Wu, readPathLog as X, tooEarly as Xa, stepTally as Xc, isWalkable as Xd, parseSupporterTier as Xf, stepTailwind as Xi, metresInland as Xl, startSkill as Xn, momentumShare as Xo, hasStaggerBar as Xr, allocatedNodes as Xs, readablePages as Xt, isRatio as Xu, markStart as Y, tickDescent as Ya, playerStats as Yc, isSolid as Yd, SUPPORTER_PERKS as Yf, calmTailwind as Yi, fromShore as Yl, spunSkill as Yn, momentumDef as Yo, strikesOf as Yr, vowMods as Ys, readPage as Yt, describeSkillMod as Yu, recordPath as Z, growHoard as Za, armedFlag as Zc, liftStamp as Zd, readNeededTier as Zf, tailwindPace as Zi, countOf as Zl, steerAction as Zn, steadied as Zo, stunned as Zr, armourReduction as Zs, setFlags as Zt, roundStat as Zu, createBrowserScheduler as _, chooseChange as _a, boonStatMods as _c, revealed as _d, rampAt as _f, swear as _i, meetNpc as _l, wakeStage as _n, bannerPay as _o, text as _p, placeHazard as _r, stepRecovery as _s, placePlayer as _t, MAGE_RIG as _u, createBrowserStore as a, samePlace as aa, inGroup as ac, ITEM_SLOTS as ad, setDriftOpen as af, wardenKind as ai, placeBound as al, walksAcross as an, clearTemper as ao, colour as ap, volleyBolts as ar, knockTime as as, flaskRestores as at, heroFind as au, PERF_PROTOCOL as b, heldForm as ba, placeLearned as bc, echoClip as bd, terrainCell as bf, isDodge as bi, stationAt as bl, exitNeeds as bn, buildDescent as bo, readServerUrl as bp, areaOf as br, isDashing as bs, respawnExists as bt, regionSources as bu, UNREADABLE_KEY as c, zoneMarkerModels as ca, resolveLeft as cc, MOD_OPS as cd, cliffSpots as cf, forged as ci, heroCanWear as cl, chestReach as cn, temperMods as co, flag as cp, flightSpeed as cr, separateActors as cs, useFlask as ct, heroRig as cu, createTurnstileGate as d, grantPoints as da, skillCycle as dc, leanOf as dd, TERRAIN as df, levelSpan as di, buysBack as dl, WAKE_FACING as dn, openPins as do, items as dp, endChannels as dr, stepKnock as ds, stepWaypoints as dt, CREATOR_HAIR as du, takePress as ea, cooldownAtLevel as ec, itemProblems as ed, moveWithCollision as ef, auraProblems as ei, toldValue as el, storyProblems as en, longerRow as eo, tierReaches as ep, stepPivot as er, angleBetween as es, setGlitchesEnabled as et, restack as eu, loadTurnstile as f, learnSkills as fa, uncappedStats as fc, leanProblems as fd, buildTerrain as ff, monsterLevel as fi, chargeGold as fl, acceptsCommand as fn, modAvailable as fo, nonNegative as fp, stepChannelTrails as fr, stepTimers as fs, teleport as ft, DEFAULT_APPEARANCE as fu, createBrowserFrames as g, chartStats as ga, activeBoons as gc, isUnidentified as gd, noiseLattice as gf, stepVows as gi, handleTrade as gl, wakeLength as gn, withMods as go, share$1 as gp, markRow as gr, steadiness as gs, findExit as gt, starterHero as gu, createBrowserFrameClock as h, arrangeInventory as ha, masteryCount as hc, identifyCost as hd, latticeNoise as hf, standsAgain as hi, goodItem as hl, stepWake as hn, modsNamed as ho, positive as hp, clearHazards as hr, sparedPull as hs, enterZone as ht, plainHero as hu, serializeSyncRecord as i, placeKey as ia, expectedHit as ic, TREE_NODE_KINDS as id, propOutlines as if, syncRunTrial as ii, liveStatMod as il, walkerOf as in, availableMarks as io, choiceList as ip, holdBehindWalls as ir, isTimeHeld as is, createFlasks as it, chooseHero as iu, retryAfterMs as j, clashIn as ja, refundCost as jc, tacticPreference as jd, outsideCells as jf, takeClaims as ji, canReplay as jl, removeCorpses as jn, stepWards as jo, engageOrder as jr, familyReading as js, holdHero as jt, forgeTarget as ju, plainRequest as k, LADDER as ka, placeLinks as kc, tactics as kd, floorCells as kf, makeItem as ki, DIALOGUE as kl, stepQuests as kn, regardOf as ko, ringSpot as kr, buffMods as ks, bindEchoes as kt, baseOf as ku, createLocalBackend as l, zoneMarkerSurfaces as la, resolveSkill as lc, RESISTED_TYPES as ld, barrierPieces as lf, livingClocks as li, appraiserHere as ll, chestSpot as ln, heldByLaw as lo, fraction as lp, flightTravel as lr, settleGaits as ls, canTeleport as lt, BODY_PARTS as lu, showGoogleMark as m, allocateNode as ma, masteredPlace as mc, heldUnidentified as md, heightAt as mf, spawnMonster as mi, gearInBag as ml, hurryWake as mn, toughestLife as mo, numeric as mp, WARDEN_MARK as mr, turnToward as ms, waypointAt as mt, bodyProportions as mu, SYNC_KEY as n, markerKind as na, damageTakenScale as nc, slotLends as nd, paceAt as nf, unisonOf as ni, groupOfKind as nl, standClear as nn, restartRow as no, byId as np, stepSkill as nr, cannotStep as ns, storyProgress as nt, HERO as nu, storageReady as o, wayHomePlace as oa, modTargets as oc, WEAR_REGIONS as od, stampBlockers as of, wardenKindOf as oi, placeLive as ol, chestNear as on, earnedMarks as oo, each as op, flightPlan as or, predictContacts as os, isRestoring as ot, heroOf as ou, loadGoogleIdentity as p, addToInventory as pa, variantChain as pc, bagUnidentified as pd, floorAt as pf, packLevel as pi, emptyStash as pl, beginVoid as pn, rankChance as po, nullableText as pp, revivable as pr, strideOf as ps, teleportSpot as pt, DEFAULT_PROPORTIONS as pu, stepExploration as q, setupReward as qa, copyTally as qc, sameFloor as qd, normalize as qf, refillHero as qi, holds$2 as ql, isHeld as qn, glide as qo, holdersOf as qr, openTiers as qs, strayedFromFight as qt, describeExactMod as qu, parseSyncRecord as r, markerProblems as ra, effectiveAttackSpeed as rc, STANCES as rd, propBlockers as rf, stepDescent as ri, heldGroup as rl, TRANSIT_RULES as rn, applyTemper as ro, choice$1 as rp, strikeFrom as rr, faceToward$1 as rs, blockedFlask as rt, chooseAhead as ru, SAVE_KEY as s, withMarkerFootprints as sa, resistanceOf as sc, DAMAGE_TYPES as sd, cliffRocks as sf, forgeOpen as si, weaponGroup as sl, chestOf as sn, spentMarks as so, fields as sp, flightReach as sr, pushDistance as ss, stepFlasks as st, heroOpen as su, createCrestIcon as t, markerDressing as ta, damagePerSecond as tc, slotKeeps as td, nearestWalkable as tf, dealtScale as ti, empoweredBy as tl, raiseProps as tn, loseHoard as to, ContentError as tp, stepProjectiles as tr, beingKnocked as ts, stepGlitch as tt, takeOne as tu, readLocalSave as u, zonePlaces as ua, resolveSkillBar as uc, STAT_IDS as ud, sizedProp as uf, nextForge as ui, buyPrice as ul, openChest as un, lawAt as uo, isFields as up, flownFor as ur, steerAlong as us, onWaypoint as ut, CREATOR_BEARD as uu, createBrowserTimers as v, dropFromInventory as va, defaultBar as vc, totalCost as vd, standsAt as vf, dodgesAtOnce as vi, openStation as vl, exitAllowed as vn, bannersPaid as vo, textList as vp, stepHazards as vr, canDash as vs, prepareZoneWork as vt, mageLook as vu, errorCodeOf as w, refundNode as wa, changesHeld as wc, listText as wd, keepZones as wf, rollDrop as wi, anyUpgradeReady as wl, syncStoryWards as wn, powerName as wo, stokeShare as wr, removeGround as ws, travelThrough as wt, companyCopy as wu, RANKINGS as x, heldLook as xa, startingSkills as xc, PLURAL_FORMS as xd, terrainMap as xf, recoveringFromDodge as xi, stationNear as xl, exitShown as xn, floorOf as xo, areaReach as xr, isInvulnerable as xs, startZone as xt, withRegions as xu, EVENTS_PROTOCOL as y, equipFromInventory as ya, everySkill as yc, COMPANY_CAST as yd, surfacesMeet as yf, givesWayToDodge as yi, sellPrice as yl, exitHidesShut as yn, PATH$1 as yo, triple as yp, areaCovers as yr, dashAim as ys, prepareZonesWork as yt, stepMageLook as yu, toSave as z, depthPressure as za, armTip as zc, POWER_TRIGGERS as zd, DEGREES_TO_RADIANS as zf, roadProblems as zi, replayDialogue as zl, bark as zn, REGARDS as zo, ignite as zr, heroFor as zs, insideChestMoment as zt, rarityOf as zu };
