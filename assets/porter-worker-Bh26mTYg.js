(function() {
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
	function numeric(source, key, where) {
		const value = source[key];
		if (typeof value !== "number" || !Number.isFinite(value)) throw new ContentError(`${where}.${key}`, "expected a number");
		return value;
	}
	function each$1(value, where, read) {
		return items(value, where).map((entry, index) => read(entry, `${where}[${index}]`));
	}
	// sim/content/skill-types.ts
	const SKILL_CATEGORIES = [
		"none",
		"area",
		"single",
		"chain",
		"charged",
		"mark",
		"movement",
		"defence",
		"channel",
		"lasting",
		"melee",
		"root",
		"revive"
	];
	// sim/rl/contract.ts
	const MODEL_DAMAGE_TYPES = [
		"physical",
		"storm",
		"frost"
	];
	const SITUATIONS = [
		"arena",
		"duel",
		"quest",
		"roam"
	];
	const ENTITY_KINDS = [
		"monster",
		"rival",
		"ally",
		"projectile",
		"hazard",
		"area",
		"loot",
		"exit",
		"npc",
		"objective"
	];
	const DELIVERY_ORDER = {
		arc: 0,
		nova: 1,
		projectile: 2,
		dash: 3,
		mark: 4,
		revive: 5,
		field: 6,
		chain: 7,
		area: 8,
		blink: 9,
		beam: 10
	};
	const DELIVERY_NAMES = [
		"arc",
		"nova",
		"projectile",
		"dash",
		"mark",
		"revive",
		"field",
		"chain",
		"area",
		"blink",
		"beam"
	];
	const BEHAVIOUR_ORDER = {
		chaser: 0,
		ranged: 1,
		stalker: 2,
		swarm: 3,
		ambush: 4,
		fixed: 5
	};
	const BEHAVIOUR_NAMES = [
		"chaser",
		"ranged",
		"stalker",
		"swarm",
		"ambush",
		"fixed"
	];
	const RL = {
		version: 8,
		tick: 1 / 30,
		ticksPerDecision: 4,
		actionParts: 4,
		slots: 6,
		flasks: 2,
		entities: 24,
		remembered: 4,
		targets: 8,
		rays: 16,
		rayReach: 12,
		rayStep: .5,
		moveReach: 3,
		distanceScale: 20,
		speedScale: 10,
		timeScale: 10,
		areaScale: 10,
		damageScale: 100,
		levelScale: 30,
		lifeScale: 1e3,
		manaScale: 200,
		countScale: 10,
		nearReach: 6,
		pickupReach: 12,
		goldScale: 10,
		dangerSteps: [1, 2.5],
		recentWindow: 1,
		memoryWindow: 5,
		clip: 5,
		spareSelf: 3,
		spareSlot: 4,
		spareEntity: 4
	};
	function spare(prefix, count) {
		return Array.from({ length: count }, (_unused, index) => `${prefix}spare_${index}`);
	}
	function each(prefix, names) {
		return names.map((name) => `${prefix}${name}`);
	}
	const LOOT_FEATURES = [
		"rarity",
		"gold_amount",
		"wanted",
		"fits"
	];
	const STATUS_FEATURES = [
		"burning",
		"branded",
		"slowed",
		"weakened"
	];
	const FOE_FEATURES = [
		"targeting_me",
		"rooted",
		"leader",
		"mods",
		"death_burst",
		"summons",
		"regen",
		"guarded",
		"recovering",
		"strain"
	];
	const FLASK_FEATURES = [
		"present",
		"charges",
		"ready",
		"life",
		"mana"
	];
	function flaskNames(count) {
		return Array.from({ length: count }, (_unused, index) => each(`flask${index}_`, FLASK_FEATURES)).flat();
	}
	const SKILL_CHOICES = RL.slots + 1;
	const USE_CHOICES = RL.flasks + 1 + 1;
	function counted(prefix, count) {
		return Array.from({ length: count }, (_unused, index) => `${prefix}${index}`);
	}
	function decisionNames(prefix) {
		return [
			...counted(`${prefix}move_`, 9),
			...counted(`${prefix}skill_`, SKILL_CHOICES),
			...counted(`${prefix}target_`, RL.targets),
			...counted(`${prefix}use_`, USE_CHOICES)
		];
	}
	const SELF_FEATURES = [
		"life",
		"mana",
		"max_life",
		"max_mana",
		"level",
		"move_speed",
		"armour",
		"crit_chance",
		"damage",
		"attack_speed",
		"acting",
		"phase_windup",
		"phase_channel",
		"phase_recovery",
		"action_left",
		"stagger",
		"rooted",
		"invulnerable",
		"moving",
		"dead",
		...flaskNames(RL.flasks),
		...each("situation_", SITUATIONS),
		"objective_has",
		"objective_dx",
		"objective_dz",
		"objective_dist",
		"time_left",
		"foes_alive",
		"foes_near",
		"progress",
		...counted("danger_", 9),
		...decisionNames("last1_"),
		...decisionNames("last2_"),
		"life_lost_recent",
		"dealt_recent",
		"since_hit",
		"hit_unseen",
		"pickup_rule",
		"bag_free",
		...STATUS_FEATURES,
		"targeted_by",
		"facing_x",
		"facing_z",
		"turning",
		"damage_percent",
		"crit_multiplier",
		"life_regen",
		"mana_regen",
		"storm_resist",
		"frost_resist",
		"powers",
		"knock_left",
		"knock_grace",
		...spare("", RL.spareSelf)
	];
	const SLOT_FEATURES = [
		"present",
		"ready",
		"cooldown_left",
		"cooldown",
		"mana_cost",
		"affordable",
		"windup",
		"recovery",
		"reach",
		"area",
		"weapon_percent",
		"flat_damage",
		"knockback",
		"stun",
		"stagger",
		"press",
		"duration",
		"count",
		"held",
		"life_on_hit",
		"leech",
		"pierce",
		"echo",
		"momentum",
		...each("delivery_", DELIVERY_NAMES),
		...each("category_", SKILL_CATEGORIES),
		...each("damage_", MODEL_DAMAGE_TYPES),
		...spare("", RL.spareSlot)
	];
	const ENTITY_FEATURES = [
		"present",
		...each("kind_", ENTITY_KINDS),
		"hostile",
		"dx",
		"dz",
		"dist",
		"life",
		"max_life",
		"damage",
		"move_speed",
		"radius",
		"aggro",
		"acting",
		"windup_left",
		"reach",
		"area",
		"boss",
		"rank",
		"stunned",
		"dir_x",
		"dir_z",
		"speed",
		"time_left",
		"remembered",
		...LOOT_FEATURES,
		...STATUS_FEATURES,
		...FOE_FEATURES,
		...each("behaviour_", BEHAVIOUR_NAMES),
		...spare("", RL.spareEntity)
	];
	const ACTION_HEADS = [
		9,
		SKILL_CHOICES,
		RL.targets,
		USE_CHOICES
	];
	const LAYOUT = {
		self: SELF_FEATURES.length,
		slot: SLOT_FEATURES.length,
		slots: RL.slots,
		entity: ENTITY_FEATURES.length,
		entities: RL.entities + RL.remembered,
		rays: RL.rays,
		size: SELF_FEATURES.length + SLOT_FEATURES.length * RL.slots + ENTITY_FEATURES.length * (RL.entities + RL.remembered) + RL.rays,
		mask: ACTION_HEADS.reduce((sum, choices) => sum + choices, 0)
	};
	function hashText(text) {
		let hash = 2166136261;
		for (let index = 0; index < text.length; index += 1) hash = Math.imul(hash ^ text.charCodeAt(index), 16777619) >>> 0;
		return hash.toString(16).padStart(8, "0");
	}
	function contractShape() {
		const names = [
			SELF_FEATURES,
			SLOT_FEATURES,
			ENTITY_FEATURES,
			ACTION_HEADS.map(String),
			[
				JSON.stringify(RL),
				JSON.stringify(DELIVERY_ORDER),
				JSON.stringify(BEHAVIOUR_ORDER)
			]
		].map((list) => list.join(",")).join("|");
		return {
			version: RL.version,
			fingerprint: hashText(names),
			layout: LAYOUT,
			heads: ACTION_HEADS,
			self: SELF_FEATURES,
			slot: SLOT_FEATURES,
			entity: ENTITY_FEATURES,
			situations: SITUATIONS,
			tick: RL.tick,
			ticksPerDecision: RL.ticksPerDecision
		};
	}
	// sim/rl/policy-file.ts
	const POLICY_FILE = {
		magic: "LSPL",
		format: 1,
		dtype: "float16",
		lengthBytes: 4,
		halfBytes: 2,
		kinds: 3,
		feedForward: 2
	};
	const HALF = {
		signBit: 32768,
		exponentShift: 10,
		exponentMask: 31,
		fractionMask: 1023,
		fractionScale: 1024,
		bias: 15,
		subnormalScale: 2 ** -24,
		infinite: 31
	};
	function halfToFloat(bits) {
		const sign = (bits & HALF.signBit) === 0 ? 1 : -1;
		const exponent = bits >> HALF.exponentShift & HALF.exponentMask;
		const fraction = bits & HALF.fractionMask;
		if (exponent === 0) return sign * fraction * HALF.subnormalScale;
		if (exponent === HALF.infinite) return fraction === 0 ? sign * Infinity : NaN;
		return sign * (1 + fraction / HALF.fractionScale) * 2 ** (exponent - HALF.bias);
	}
	function whole(source, key, where) {
		const value = numeric(source, key, where);
		if (!Number.isInteger(value) || value < 0) throw new ContentError(`${where}.${key}`, "expected a whole number");
		return value;
	}
	function readLayout(raw) {
		const source = fields(raw, "policy contract layout");
		const where = "policy contract layout";
		return {
			self: whole(source, "self", where),
			slot: whole(source, "slot", where),
			slots: whole(source, "slots", where),
			entity: whole(source, "entity", where),
			entities: whole(source, "entities", where),
			rays: whole(source, "rays", where),
			size: whole(source, "size", where),
			mask: whole(source, "mask", where)
		};
	}
	function readContract(raw) {
		const source = fields(raw, "policy contract");
		const heads = each$1(source["heads"], "policy contract heads", (entry, where) => {
			if (typeof entry !== "number" || !Number.isInteger(entry) || entry < 1) throw new ContentError(where, "expected a whole number of choices");
			return entry;
		});
		return {
			version: whole(source, "version", "policy contract"),
			fingerprint: text(source, "fingerprint", "policy contract"),
			layout: readLayout(source["layout"]),
			heads
		};
	}
	function readListed(raw, where) {
		const source = fields(raw, where);
		const shape = each$1(source["shape"], `${where}.shape`, (entry, at) => {
			if (typeof entry !== "number" || !Number.isInteger(entry) || entry < 1) throw new ContentError(at, "expected a positive whole size");
			return entry;
		});
		return {
			name: text(source, "name", where),
			shape
		};
	}
	function linear(out, name, outputs, inputs) {
		out.set(`${name}.weight`, [outputs, inputs]);
		out.set(`${name}.bias`, [outputs]);
	}
	function norm(out, name, width) {
		out.set(`${name}.weight`, [width]);
		out.set(`${name}.bias`, [width]);
	}
	function expectedShapes(contract, width, layers) {
		const out = /* @__PURE__ */ new Map();
		const layout = contract.layout;
		const inner = width * POLICY_FILE.feedForward;
		out.set("kind", [POLICY_FILE.kinds, width]);
		linear(out, "self_in.0", width, layout.self + layout.rays);
		linear(out, "self_in.2", width, width);
		linear(out, "slot_in.0", width, layout.slot);
		linear(out, "slot_in.2", width, width);
		linear(out, "entity_in.0", width, layout.entity);
		linear(out, "entity_in.2", width, width);
		for (let layer = 0; layer < layers; layer += 1) {
			const at = `mixer.layers.${layer}`;
			out.set(`${at}.self_attn.in_proj_weight`, [width * 3, width]);
			out.set(`${at}.self_attn.in_proj_bias`, [width * 3]);
			linear(out, `${at}.self_attn.out_proj`, width, width);
			linear(out, `${at}.linear1`, inner, width);
			linear(out, `${at}.linear2`, width, inner);
			norm(out, `${at}.norm1`, width);
			norm(out, `${at}.norm2`, width);
		}
		norm(out, "norm", width);
		linear(out, "trunk.0", inner, inner);
		linear(out, "trunk.2", width, inner);
		linear(out, "move", contract.heads[0] ?? 0, width);
		linear(out, "skip_skill", 1, width);
		linear(out, "skill_query", width, width);
		linear(out, "target_query", width, width);
		linear(out, "use", contract.heads[3] ?? 0, width);
		return out;
	}
	function sameShape(a, b) {
		return a.length === b.length && a.every((size, index) => size === b[index]);
	}
	function checkHeads(contract) {
		const layout = contract.layout;
		const [move, skill, target, use] = contract.heads;
		if (contract.heads.length !== 4 || move === void 0 || skill === void 0 || target === void 0 || use === void 0) throw new Error(`a policy file has 4 action heads, this one has ${contract.heads.length}`);
		if (skill !== layout.slots + 1) throw new Error(`the skill head has ${skill} choices, the layout has ${layout.slots} slots`);
		if (target > layout.entities) throw new Error(`the target head has ${target} choices, more than the ${layout.entities} entity tokens`);
		if (move + skill + target + use !== layout.mask) throw new Error(`the heads have ${move + skill + target + use} choices, the mask ${layout.mask}`);
		if (layout.self + layout.slot * layout.slots + layout.entity * layout.entities + layout.rays !== layout.size) throw new Error("the layout blocks do not add up to its size");
	}
	function headerText(bytes) {
		if (String.fromCharCode(...bytes.subarray(0, POLICY_FILE.magic.length)) !== POLICY_FILE.magic) throw new Error("not a Lost Storm policy file: wrong magic");
		const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
		const lengthAt = POLICY_FILE.magic.length;
		if (bytes.byteLength < lengthAt + POLICY_FILE.lengthBytes) throw new Error("a policy file ends before its header length");
		const length = view.getUint32(lengthAt, true);
		const start = lengthAt + POLICY_FILE.lengthBytes;
		if (start + length > bytes.byteLength) throw new Error("a policy file ends inside its header");
		const parsed = JSON.parse(new TextDecoder().decode(bytes.subarray(start, start + length)));
		const end = start + length;
		return {
			header: parsed,
			dataStart: end + end % POLICY_FILE.halfBytes
		};
	}
	function readUpdate(raw) {
		if (raw === void 0 || raw === null) return null;
		const update = fields(raw, "policy source")["update"];
		return typeof update === "number" && Number.isFinite(update) ? update : null;
	}
	function readPolicyFile(bytes) {
		const { header, dataStart } = headerText(bytes);
		const source = fields(header, "policy file header");
		if (numeric(source, "format", "policy file header") !== POLICY_FILE.format) throw new Error(`policy file format ${String(source["format"])} is not ${POLICY_FILE.format}`);
		if (text(source, "dtype", "policy file header") !== POLICY_FILE.dtype) throw new Error(`policy file numbers are ${String(source["dtype"])}, not ${POLICY_FILE.dtype}`);
		const contract = readContract(source["contract"]);
		checkHeads(contract);
		const width = whole(source, "width", "policy file header");
		const layers = whole(source, "layers", "policy file header");
		const attentionHeads = whole(source, "attentionHeads", "policy file header");
		if (width < 1 || layers < 1 || attentionHeads < 1 || width % attentionHeads !== 0) throw new Error(`a width of ${width} does not split into ${attentionHeads} attention heads`);
		const listed = items(source["tensors"], "policy file tensors").map((entry, index) => readListed(entry, `policy file tensors[${index}]`));
		const expected = expectedShapes(contract, width, layers);
		const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
		const tensors = /* @__PURE__ */ new Map();
		let at = dataStart;
		for (const entry of listed) {
			const wanted = expected.get(entry.name);
			if (wanted === void 0) throw new Error(`a policy file holds ${entry.name}, which the policy has no use for`);
			if (!sameShape(wanted, entry.shape)) throw new Error(`${entry.name} is ${entry.shape.join("x")}, the policy needs ${wanted.join("x")}`);
			if (tensors.has(entry.name)) throw new Error(`a policy file holds ${entry.name} twice`);
			const count = entry.shape.reduce((product, size) => product * size, 1);
			if (at + count * POLICY_FILE.halfBytes > bytes.byteLength) throw new Error(`a policy file ends inside ${entry.name}`);
			const values = new Float32Array(count);
			for (let index = 0; index < count; index += 1) values[index] = halfToFloat(view.getUint16(at + index * POLICY_FILE.halfBytes, true));
			at += count * POLICY_FILE.halfBytes;
			tensors.set(entry.name, {
				name: entry.name,
				shape: entry.shape,
				values
			});
		}
		const missing = [...expected.keys()].filter((name) => !tensors.has(name));
		if (missing.length > 0) throw new Error(`a policy file lacks ${missing.join(", ")}`);
		if (at !== bytes.byteLength) throw new Error(`a policy file holds ${bytes.byteLength - at} bytes past its last tensor`);
		return {
			contract,
			width,
			layers,
			attentionHeads,
			tensors,
			update: readUpdate(source["source"])
		};
	}
	function policyFits(file) {
		return file.contract.fingerprint === contractShape().fingerprint;
	}
	// sim/rl/policy-net.ts
	const POLICY_NET = {
		masked: -1e9,
		normEpsilon: 1e-5,
		heroKind: 0,
		slotKind: 1,
		entityKind: 2
	};
	const ERFC = {
		half: .5,
		offset: -1.26551223,
		terms: [
			1.00002368,
			.37409196,
			.09678418,
			-.18628806,
			.27886807,
			-1.13520398,
			1.48851587,
			-.82215223,
			.17087277
		]
	};
	function tensor(file, name) {
		const found = file.tensors.get(name);
		if (found === void 0) throw new Error(`the policy lacks ${name}`);
		return found;
	}
	function linearOf(file, name) {
		const weight = tensor(file, `${name}.weight`);
		return {
			weight: weight.values,
			bias: tensor(file, `${name}.bias`).values,
			outputs: weight.shape[0] ?? 0,
			inputs: weight.shape[1] ?? 0
		};
	}
	function normOf(file, name) {
		return {
			weight: tensor(file, `${name}.weight`).values,
			bias: tensor(file, `${name}.bias`).values
		};
	}
	function layerOf(file, layer) {
		const at = `mixer.layers.${layer}`;
		const inWeight = tensor(file, `${at}.self_attn.in_proj_weight`);
		return {
			inProj: {
				weight: inWeight.values,
				bias: tensor(file, `${at}.self_attn.in_proj_bias`).values,
				outputs: inWeight.shape[0] ?? 0,
				inputs: inWeight.shape[1] ?? 0
			},
			outProj: linearOf(file, `${at}.self_attn.out_proj`),
			up: linearOf(file, `${at}.linear1`),
			down: linearOf(file, `${at}.linear2`),
			norm1: normOf(file, `${at}.norm1`),
			norm2: normOf(file, `${at}.norm2`)
		};
	}
	function createPolicyNet(file) {
		const layout = file.contract.layout;
		const width = file.width;
		const tokenCount = 1 + layout.slots + layout.entities;
		const inner = width * POLICY_FILE.feedForward;
		const widest = Math.max(layout.self + layout.rays, layout.slot, layout.entity, inner);
		return {
			layout,
			heads: file.contract.heads,
			width,
			attentionHeads: file.attentionHeads,
			tokenCount,
			targets: file.contract.heads[2] ?? 0,
			kind: tensor(file, "kind").values,
			heroIn: [linearOf(file, "self_in.0"), linearOf(file, "self_in.2")],
			slotIn: [linearOf(file, "slot_in.0"), linearOf(file, "slot_in.2")],
			entityIn: [linearOf(file, "entity_in.0"), linearOf(file, "entity_in.2")],
			layers: Array.from({ length: file.layers }, (_unused, layer) => layerOf(file, layer)),
			norm: normOf(file, "norm"),
			trunk: [linearOf(file, "trunk.0"), linearOf(file, "trunk.2")],
			move: linearOf(file, "move"),
			skipSkill: linearOf(file, "skip_skill"),
			skillQuery: linearOf(file, "skill_query"),
			targetQuery: linearOf(file, "target_query"),
			use: linearOf(file, "use"),
			scratch: {
				tokens: new Float64Array(tokenCount * width),
				normed: new Float64Array(tokenCount * width),
				qkv: new Float64Array(tokenCount * width * 3),
				attended: new Float64Array(tokenCount * width),
				inner: new Float64Array(inner),
				wide: new Float64Array(inner),
				scores: new Float64Array(tokenCount),
				embedIn: new Float64Array(widest),
				embedMid: new Float64Array(width),
				state: new Float64Array(width),
				query: new Float64Array(width),
				absent: new Uint8Array(tokenCount),
				needed: new Uint8Array(tokenCount),
				computed: new Int32Array(tokenCount)
			}
		};
	}
	function erf(x) {
		const z = Math.abs(x);
		const t = 1 / (1 + ERFC.half * z);
		let poly = 0;
		for (let index = ERFC.terms.length - 1; index >= 0; index -= 1) poly = t * (poly + (ERFC.terms[index] ?? 0));
		const tail = t * Math.exp(-z * z + ERFC.offset + poly);
		return x >= 0 ? 1 - tail : tail - 1;
	}
	function gelu(x) {
		return .5 * x * (1 + erf(x / Math.SQRT2));
	}
	function apply(layer, input, inputAt, out, outAt) {
		const inputs = layer.inputs;
		for (let row = 0; row < layer.outputs; row += 1) {
			let sum = layer.bias[row] ?? 0;
			const base = row * inputs;
			for (let column = 0; column < inputs; column += 1) sum += (layer.weight[base + column] ?? 0) * (input[inputAt + column] ?? 0);
			out[outAt + row] = sum;
		}
	}
	function geluInPlace(values, from, count) {
		for (let index = from; index < from + count; index += 1) values[index] = gelu(values[index] ?? 0);
	}
	function layerNorm(norm, input, inputAt, out, outAt, width) {
		let mean = 0;
		for (let index = 0; index < width; index += 1) mean += input[inputAt + index] ?? 0;
		mean /= width;
		let variance = 0;
		for (let index = 0; index < width; index += 1) {
			const gap = (input[inputAt + index] ?? 0) - mean;
			variance += gap * gap;
		}
		const scale = 1 / Math.sqrt(variance / width + POLICY_NET.normEpsilon);
		for (let index = 0; index < width; index += 1) out[outAt + index] = ((input[inputAt + index] ?? 0) - mean) * scale * (norm.weight[index] ?? 0) + (norm.bias[index] ?? 0);
	}
	function embed(net, pair, input, inputAt, kind, token) {
		const scratch = net.scratch;
		apply(pair[0], input, inputAt, scratch.embedMid, 0);
		geluInPlace(scratch.embedMid, 0, net.width);
		apply(pair[1], scratch.embedMid, 0, scratch.tokens, token * net.width);
		for (let index = 0; index < net.width; index += 1) scratch.tokens[token * net.width + index] = (scratch.tokens[token * net.width + index] ?? 0) + (net.kind[kind * net.width + index] ?? 0);
	}
	function allowedChoice(net, mask, token) {
		const moves = net.heads[0] ?? 0;
		const skills = net.heads[1] ?? 0;
		const slot = token - 1;
		if (slot >= 0 && slot < net.layout.slots) return (mask[moves + 1 + slot] ?? 0) > 0;
		const entity = slot - net.layout.slots;
		return entity >= 0 && entity < net.targets && (mask[moves + skills + entity] ?? 0) > 0;
	}
	function markNeeded(net, mask) {
		const scratch = net.scratch;
		for (let token = 0; token < net.tokenCount; token += 1) scratch.needed[token] = scratch.absent[token] === 0 || allowedChoice(net, mask, token) ? 1 : 0;
	}
	function markAbsent(net, obs) {
		const layout = net.layout;
		const scratch = net.scratch;
		scratch.absent[0] = 0;
		for (let slot = 0; slot < layout.slots; slot += 1) scratch.absent[1 + slot] = (obs[layout.self + slot * layout.slot] ?? 0) <= 0 ? 1 : 0;
		const entitiesAt = layout.self + layout.slot * layout.slots;
		for (let entity = 0; entity < layout.entities; entity += 1) scratch.absent[1 + layout.slots + entity] = (obs[entitiesAt + entity * layout.entity] ?? 0) <= 0 ? 1 : 0;
	}
	function embedTokens(net, obs) {
		const layout = net.layout;
		const scratch = net.scratch;
		scratch.embedIn.set(obs.subarray(0, layout.self), 0);
		scratch.embedIn.set(obs.subarray(layout.size - layout.rays, layout.size), layout.self);
		embed(net, net.heroIn, scratch.embedIn, 0, POLICY_NET.heroKind, 0);
		for (let slot = 0; slot < layout.slots; slot += 1) if (scratch.needed[1 + slot] === 1) embed(net, net.slotIn, obs, layout.self + slot * layout.slot, POLICY_NET.slotKind, 1 + slot);
		const entitiesAt = layout.self + layout.slot * layout.slots;
		for (let entity = 0; entity < layout.entities; entity += 1) {
			const token = 1 + layout.slots + entity;
			if (scratch.needed[token] === 1) embed(net, net.entityIn, obs, entitiesAt + entity * layout.entity, POLICY_NET.entityKind, token);
		}
	}
	function computedTokens(net) {
		const scratch = net.scratch;
		let count = 0;
		for (let token = 0; token < net.tokenCount; token += 1) {
			if (scratch.needed[token] === 0) continue;
			scratch.computed[count] = token;
			count += 1;
		}
		return count;
	}
	function attend(net, layer, count) {
		const scratch = net.scratch;
		const width = net.width;
		const perHead = width / net.attentionHeads;
		const scale = 1 / Math.sqrt(perHead);
		for (let index = 0; index < count; index += 1) {
			const token = scratch.computed[index] ?? 0;
			layerNorm(layer.norm1, scratch.tokens, token * width, scratch.normed, token * width, width);
			apply(layer.inProj, scratch.normed, token * width, scratch.qkv, token * width * 3);
		}
		for (let index = 0; index < count; index += 1) {
			const token = scratch.computed[index] ?? 0;
			for (let head = 0; head < net.attentionHeads; head += 1) {
				const offset = head * perHead;
				let top = -Infinity;
				for (let keyIndex = 0; keyIndex < count; keyIndex += 1) {
					const key = scratch.computed[keyIndex] ?? 0;
					if (scratch.absent[key] === 1) continue;
					let dot = 0;
					for (let feature = 0; feature < perHead; feature += 1) dot += (scratch.qkv[token * width * 3 + offset + feature] ?? 0) * (scratch.qkv[key * width * 3 + width + offset + feature] ?? 0);
					const score = dot * scale;
					scratch.scores[key] = score;
					if (score > top) top = score;
				}
				let total = 0;
				for (let keyIndex = 0; keyIndex < count; keyIndex += 1) {
					const key = scratch.computed[keyIndex] ?? 0;
					if (scratch.absent[key] === 1) continue;
					const weight = Math.exp((scratch.scores[key] ?? 0) - top);
					scratch.scores[key] = weight;
					total += weight;
				}
				for (let feature = 0; feature < perHead; feature += 1) {
					let sum = 0;
					for (let keyIndex = 0; keyIndex < count; keyIndex += 1) {
						const key = scratch.computed[keyIndex] ?? 0;
						if (scratch.absent[key] === 1) continue;
						sum += (scratch.scores[key] ?? 0) * (scratch.qkv[key * width * 3 + width * 2 + offset + feature] ?? 0);
					}
					scratch.normed[token * width + offset + feature] = sum / total;
				}
			}
		}
		for (let index = 0; index < count; index += 1) {
			const token = scratch.computed[index] ?? 0;
			apply(layer.outProj, scratch.normed, token * width, scratch.attended, token * width);
			for (let feature = 0; feature < width; feature += 1) scratch.tokens[token * width + feature] = (scratch.tokens[token * width + feature] ?? 0) + (scratch.attended[token * width + feature] ?? 0);
		}
	}
	function feedForward(net, layer, count) {
		const scratch = net.scratch;
		const width = net.width;
		for (let index = 0; index < count; index += 1) {
			const token = scratch.computed[index] ?? 0;
			layerNorm(layer.norm2, scratch.tokens, token * width, scratch.normed, token * width, width);
			apply(layer.up, scratch.normed, token * width, scratch.inner, 0);
			for (let feature = 0; feature < layer.up.outputs; feature += 1) scratch.inner[feature] = Math.max(0, scratch.inner[feature] ?? 0);
			apply(layer.down, scratch.inner, 0, scratch.attended, token * width);
			for (let feature = 0; feature < width; feature += 1) scratch.tokens[token * width + feature] = (scratch.tokens[token * width + feature] ?? 0) + (scratch.attended[token * width + feature] ?? 0);
		}
	}
	function trunkState(net, count) {
		const scratch = net.scratch;
		const width = net.width;
		for (let index = 0; index < count; index += 1) {
			const token = scratch.computed[index] ?? 0;
			layerNorm(net.norm, scratch.tokens, token * width, scratch.normed, token * width, width);
		}
		const joined = scratch.wide;
		joined.fill(0);
		for (let feature = 0; feature < width; feature += 1) joined[feature] = scratch.normed[feature] ?? 0;
		let present = 0;
		for (let token = 1; token < net.tokenCount; token += 1) {
			if (scratch.absent[token] === 1) continue;
			present += 1;
			for (let feature = 0; feature < width; feature += 1) joined[width + feature] = (joined[width + feature] ?? 0) + (scratch.normed[token * width + feature] ?? 0);
		}
		const share = 1 / Math.max(1, present);
		for (let feature = 0; feature < width; feature += 1) joined[width + feature] = (joined[width + feature] ?? 0) * share;
		apply(net.trunk[0], joined, 0, scratch.inner, 0);
		geluInPlace(scratch.inner, 0, net.trunk[0].outputs);
		apply(net.trunk[1], scratch.inner, 0, scratch.state, 0);
		geluInPlace(scratch.state, 0, width);
	}
	function scored(net, query, first, count, out, outAt) {
		const scratch = net.scratch;
		const width = net.width;
		const scale = width ** -.5;
		apply(query, scratch.state, 0, scratch.query, 0);
		for (let index = 0; index < count; index += 1) {
			const token = first + index;
			let dot = 0;
			for (let feature = 0; feature < width; feature += 1) dot += (scratch.query[feature] ?? 0) * (scratch.normed[token * width + feature] ?? 0);
			out[outAt + index] = dot * scale;
		}
	}
	function maskHead(values, mask, at) {
		for (let index = 0; index < values.length; index += 1) if ((mask[at + index] ?? 0) === 0) values[index] = POLICY_NET.masked;
	}
	function policyLogits(net, obs, mask) {
		if (obs.length !== net.layout.size) throw new Error(`the policy reads ${net.layout.size} numbers, got ${obs.length}`);
		if (mask.length !== net.layout.mask) throw new Error(`the policy reads a mask of ${net.layout.mask}, got ${mask.length}`);
		markAbsent(net, obs);
		markNeeded(net, mask);
		embedTokens(net, obs);
		const count = computedTokens(net);
		for (const layer of net.layers) {
			attend(net, layer, count);
			feedForward(net, layer, count);
		}
		trunkState(net, count);
		const [moves, skills, targets, uses] = [
			net.heads[0] ?? 0,
			net.heads[1] ?? 0,
			net.heads[2] ?? 0,
			net.heads[3] ?? 0
		];
		const move = new Float64Array(moves);
		const skill = new Float64Array(skills);
		const target = new Float64Array(targets);
		const use = new Float64Array(uses);
		apply(net.move, net.scratch.state, 0, move, 0);
		apply(net.skipSkill, net.scratch.state, 0, skill, 0);
		scored(net, net.skillQuery, 1, skills - 1, skill, 1);
		scored(net, net.targetQuery, 1 + net.layout.slots, targets, target, 0);
		apply(net.use, net.scratch.state, 0, use, 0);
		maskHead(move, mask, 0);
		maskHead(skill, mask, moves);
		maskHead(target, mask, moves + skills);
		maskHead(use, mask, moves + skills + targets);
		return {
			move,
			skill,
			target,
			use
		};
	}
	function argmax(values) {
		let best = 0;
		for (let index = 1; index < values.length; index += 1) if ((values[index] ?? 0) > (values[best] ?? 0)) best = index;
		return best;
	}
	function greedyAction(net, obs, mask) {
		const logits = policyLogits(net, obs, mask);
		return {
			move: argmax(logits.move),
			skill: argmax(logits.skill),
			target: argmax(logits.target),
			use: argmax(logits.use)
		};
	}
	// sim/rl/resident-model.ts
	function residentPilotFrom(bytes) {
		const file = readPolicyFile(bytes);
		if (!policyFits(file)) throw new Error(`the resident's model was trained for contract ${file.contract.fingerprint}, not the one the game speaks`);
		const net = createPolicyNet(file);
		return (obs, mask) => greedyAction(net, obs, mask);
	}
	// src/porter-worker.ts
	let pilot = null;
	const MODEL_TIMEOUT_MS = 15e3;
	async function reply(request) {
		try {
			const { url, obs, mask } = request;
			if (pilot === null) {
				const response = await fetch(url, { signal: AbortSignal.timeout(MODEL_TIMEOUT_MS) });
				if (!response.ok) throw new Error("HTTP " + response.status);
				pilot = residentPilotFrom(new Uint8Array(await response.arrayBuffer()));
			}
			self.postMessage(pilot(obs, mask).move, {});
		} catch (error) {
			self.postMessage(String(error), {});
		}
	}
	self.addEventListener("message", (event) => {
		reply(event.data);
	});
})();
