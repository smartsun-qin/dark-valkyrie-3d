(function() {
	// src/title-gate/motion.ts
	const GATE_MOTION = {
		attention: {
			rate: 7,
			angle: .012,
			glow: .7,
			seam: .4
		},
		ring: {
			at: .05,
			rate: 9,
			damping: .82,
			turn: Math.PI / 2,
			lands: .42
		},
		bars: {
			low: .36,
			high: .46,
			takes: .32,
			power: 1.8,
			bounce: .05,
			bounceRate: 13,
			bounceSpeed: 20
		},
		strain: {
			at: .84,
			holds: .22,
			rate: 5,
			angle: .026,
			tremble: .0016,
			tremors: [31, 47]
		},
		swing: {
			rate: 3.1,
			angle: 1.4
		},
		walk: {
			after: .26,
			rate: 2.7,
			from: -17,
			to: 1.4
		},
		cross: {
			passes: {
				lobby: .58,
				mist: .74
			},
			takes: {
				lobby: 1.7,
				mist: 1.02
			},
			clearFrom: .48,
			clearTo: 1.48,
			mistFrom: .16,
			mistTo: 1
		},
		thin: {
			takes: 1.2,
			slows: 1.6
		},
		rush: {
			farShutter: .012,
			nearShutter: .026,
			farEye: -14,
			nearEye: -6.5,
			nearest: 1.6,
			arch: .2,
			most: .085
		},
		back: {
			takes: 1.7,
			walkRate: 3.6,
			swingAfter: .12,
			swingRate: 4.2,
			clearTo: .55,
			barsAfter: 1.05,
			ringAfter: 1.1,
			ringRate: 9
		},
		fill: {
			rate: 8,
			finishRate: 12,
			fullFrom: .996,
			flash: 2.5,
			kindle: .1
		},
		focus: {
			take: .96,
			closer: .042,
			release: .85
		},
		light: {
			eye: .55,
			seam: 1,
			dawn: 1,
			swell: .75
		},
		shake: {
			fade: 9,
			across: 38,
			up: 53,
			ring: .02,
			bar: .012,
			part: .034
		}
	};
	const GATE_AT_REST = {
		pressed: null,
		parted: null,
		thinned: null,
		returned: null,
		ending: "lobby"
	};
	function clamp(value, low = 0, high = 1) {
		return Math.min(high, Math.max(low, value));
	}
	function ease(from, to, value) {
		const share = clamp((value - from) / (to - from));
		return share * share * (3 - 2 * share);
	}
	function thinning(age) {
		const { takes, slows } = GATE_MOTION.thin;
		return 1 - (1 - clamp(age / takes)) ** slows;
	}
	function springTo(age, rate, damping = 1) {
		if (age <= 0) return 0;
		const fade = Math.exp(-damping * rate * age);
		if (damping >= 1) return 1 - (1 + rate * age) * fade;
		const swing = rate * Math.sqrt(1 - damping * damping);
		return 1 - fade * (Math.cos(swing * age) + damping * rate / swing * Math.sin(swing * age));
	}
	const GATE_UNFILLED = {
		level: 0,
		speed: 0,
		fullAt: null
	};
	function filledTo(share) {
		return {
			level: share,
			speed: 0,
			fullAt: share >= 1 ? Number.NEGATIVE_INFINITY : null
		};
	}
	function fillStep(fill, target, now, step) {
		const { rate, finishRate, fullFrom } = GATE_MOTION.fill;
		const pull = target >= 1 ? finishRate : rate;
		const distance = fill.level - target;
		const drift = fill.speed + pull * distance;
		const decay = Math.exp(-pull * step);
		const speed = Math.max(0, (fill.speed - pull * drift * step) * decay);
		const level = Math.max(fill.level, Math.min(target, target + (distance + drift * step) * decay));
		if (target < 1 || level < fullFrom) return {
			level,
			speed,
			fullAt: null
		};
		return {
			level: 1,
			speed: 0,
			fullAt: fill.fullAt ?? now
		};
	}
	function fillFlash(fill, now) {
		if (fill.fullAt === null) return 0;
		const { flash, kindle } = GATE_MOTION.fill;
		const age = now - fill.fullAt;
		return ease(0, kindle, age) * Math.exp(-flash * Math.max(0, age - kindle));
	}
	function gateFocus(pressed, parted) {
		if (pressed === null) return 1;
		const { take, closer, release } = GATE_MOTION.focus;
		return 1 + closer * ease(0, take, pressed) * (1 - ease(0, release, parted ?? 0));
	}
	function barSlide(age) {
		const { takes, power, bounce, bounceRate, bounceSpeed } = GATE_MOTION.bars;
		if (age <= 0) return 0;
		if (age < takes) return (age / takes) ** power;
		const after = age - takes;
		return 1 - bounce * Math.exp(-bounceRate * after) * Math.abs(Math.sin(bounceSpeed * after));
	}
	function gateImpacts(times) {
		const { ring, bars, shake } = GATE_MOTION;
		const locks = times.pressed === null ? [] : [
			{
				at: times.pressed + ring.lands,
				power: shake.ring
			},
			{
				at: times.pressed + bars.low + bars.takes,
				power: shake.bar
			},
			{
				at: times.pressed + bars.high + bars.takes,
				power: shake.bar
			}
		];
		return times.parted === null ? locks : [...locks, {
			at: times.parted,
			power: shake.part
		}];
	}
	function sway(times, now) {
		const { fade, across, up } = GATE_MOTION.shake;
		return gateImpacts(times).reduce((sum, hit) => {
			const age = now - hit.at;
			if (age <= 0) return sum;
			const power = hit.power * Math.exp(-fade * age);
			return [sum[0] + power * .5 * Math.sin(across * age), sum[1] + power * Math.sin(up * age)];
		}, [0, 0]);
	}
	function restingPose(attention) {
		const { attention: held, walk } = GATE_MOTION;
		return {
			ring: 0,
			low: 0,
			high: 0,
			angle: held.angle * attention,
			eye: walk.from,
			rush: 0,
			across: 0,
			up: 0,
			glow: held.glow * attention,
			seam: held.seam * attention,
			dawn: 0,
			clear: 0,
			mist: 0
		};
	}
	function rushOf(age, rate, eye) {
		const { walk, rush } = GATE_MOTION;
		if (age <= 0) return 0;
		const speed = (walk.to - walk.from) * rate * rate * age * Math.exp(-rate * age);
		const shutter = rush.farShutter + (rush.nearShutter - rush.farShutter) * ease(rush.farEye, rush.nearEye, eye);
		return Math.min(rush.most, shutter * speed / Math.max(rush.nearest, Math.abs(rush.arch - eye)));
	}
	function returningPose(age, attention) {
		const { back, swing, walk, ring } = GATE_MOTION;
		const rest = restingPose(attention);
		const home = springTo(age, back.walkRate);
		const shut = springTo(age - back.swingAfter, back.swingRate);
		const barred = 1 - barSlide(age - back.barsAfter);
		const eye = walk.to + (walk.from - walk.to) * home;
		return {
			...rest,
			ring: ring.turn * (1 - springTo(age - back.ringAfter, back.ringRate, ring.damping)),
			low: barred,
			high: barred,
			angle: swing.angle * (1 - shut) + rest.angle * shut,
			eye,
			rush: rushOf(age, back.walkRate, eye),
			glow: Math.max(rest.glow, 1 - springTo(age - back.ringAfter, back.ringRate)),
			seam: Math.max(rest.seam, 1 - shut),
			dawn: 1 - shut,
			clear: 1 - ease(0, back.clearTo, age)
		};
	}
	function strainAt(age) {
		const { strain } = GATE_MOTION;
		const pressed = springTo(age, strain.rate);
		const [slow, fast] = strain.tremors;
		return strain.angle * pressed + strain.tremble * pressed * Math.sin(slow * age) * Math.sin(fast * age);
	}
	function gatePose(times, now, attention) {
		if (times.returned !== null) return returningPose(now - times.returned, attention);
		const rest = restingPose(attention);
		if (times.pressed === null) return rest;
		const { ring, bars, strain, swing, walk, cross, light } = GATE_MOTION;
		const age = now - times.pressed;
		const parted = times.parted === null ? 0 : Math.max(0, now - times.parted);
		const opening = springTo(parted, swing.rate);
		const [across, up] = sway(times, now);
		const straining = Math.max(rest.angle, strainAt(age - strain.at));
		const released = ease(0, strain.at, age);
		const thinned = times.thinned === null ? 0 : thinning(now - times.thinned);
		const eye = walk.from + (walk.to - walk.from) * springTo(parted - walk.after, walk.rate);
		const misty = times.ending === "mist" ? clamp((parted - cross.mistFrom) / (cross.mistTo - cross.mistFrom)) : 0;
		return {
			ring: ring.turn * springTo(age - ring.at, ring.rate, ring.damping),
			low: barSlide(age - bars.low),
			high: barSlide(age - bars.high),
			angle: straining + (swing.angle - straining) * opening,
			eye,
			rush: rushOf(parted - walk.after, walk.rate, eye),
			across,
			up,
			glow: Math.max(rest.glow, light.eye + (1 - light.eye) * released),
			seam: Math.max(rest.seam, released * light.seam),
			dawn: light.dawn * ease(0, light.swell, parted),
			clear: Math.max(times.ending === "lobby" ? ease(cross.clearFrom, cross.clearTo, parted) : 0, thinned),
			mist: misty * (1 - thinned)
		};
	}
	function strainReached(times, now) {
		const { at, holds } = GATE_MOTION.strain;
		return times.pressed !== null && now - times.pressed >= at + holds;
	}
	function passing(times, now) {
		return times.parted !== null && now - times.parted >= GATE_MOTION.cross.passes[times.ending];
	}
	function crossedAt(times) {
		return times.parted === null ? null : times.parted + GATE_MOTION.cross.takes[times.ending];
	}
	function passed(times, now) {
		const at = crossedAt(times);
		return at !== null && now >= at;
	}
	function settled(times, now) {
		if (times.returned !== null) return now - times.returned >= GATE_MOTION.back.takes;
		return times.thinned !== null && now - times.thinned >= GATE_MOTION.thin.takes;
	}
	// src/title-gate/player.ts
	const GATE_PLAYER = {
		longestStep: .05,
		attendRate: 7,
		fire: { takes: .9 },
		storm: {
			first: 5.5,
			every: 13,
			spread: 9,
			flashes: [
				0,
				.11,
				.34
			],
			powers: [
				.7,
				1,
				.45
			],
			fade: 7
		}
	};
	function boltLight(age) {
		const { flashes, powers, fade } = GATE_PLAYER.storm;
		return flashes.reduce((sum, at, index) => {
			const since = age - at;
			return since < 0 ? sum : sum + (powers[index] ?? 0) * Math.min(1, since / .02) * Math.exp(-fade * since);
		}, 0);
	}
	function createGatePlayer(parts) {
		const attention = {
			level: 0,
			speed: 0,
			target: 0
		};
		let now = 0;
		let times = GATE_AT_REST;
		let colour = [
			0,
			0,
			0
		];
		let fill = GATE_UNFILLED;
		let share = 0;
		let told = false;
		let strike = GATE_PLAYER.storm.first;
		let said = /* @__PURE__ */ new Set();
		const say = (beat, due) => {
			if (!due || said.has(beat)) return;
			said = /* @__PURE__ */ new Set([...said, beat]);
			parts.say(beat);
		};
		const begin = (next) => {
			times = next;
			said = new Set(said.has("drawn") ? ["drawn"] : []);
		};
		const lean = (step) => {
			const pull = GATE_PLAYER.attendRate;
			attention.speed += (pull * pull * (attention.target - attention.level) - 2 * pull * attention.speed) * step;
			attention.level = Math.min(1, Math.max(0, attention.level + attention.speed * step));
		};
		const storm = () => {
			const age = now - strike;
			if (age > 1.5) strike = now + GATE_PLAYER.storm.every + parts.chance() * GATE_PLAYER.storm.spread;
			return age < 0 ? 0 : boltLight(age);
		};
		return {
			order(order) {
				switch (order.kind) {
					case "attend":
						attention.target = order.held ? 1 : 0;
						break;
					case "load":
						share = Math.max(share, order.share);
						if (!told && (share < 1 || order.restored === true || said.has("drawn"))) fill = filledTo(share);
						told = true;
						break;
					case "press":
						colour = order.colour;
						begin({
							...GATE_AT_REST,
							pressed: now,
							ending: order.ending
						});
						break;
					case "part":
						times = {
							...times,
							parted: now
						};
						break;
					case "thin":
						times = {
							...times,
							thinned: Math.max(now, crossedAt(times) ?? now)
						};
						break;
					case "back":
						begin({
							...GATE_AT_REST,
							returned: now
						});
						break;
					case "rest": begin(GATE_AT_REST);
				}
			},
			frame(step) {
				const moved = Math.min(GATE_PLAYER.longestStep, Math.max(0, step));
				now += moved;
				lean(moved);
				fill = fillStep(fill, share, now, moved);
				const pose = gatePose(times, now, attention.level);
				parts.draw({
					pose,
					time: now,
					fire: springTo(now, 1 / GATE_PLAYER.fire.takes * 4),
					bolt: storm(),
					fill: fill.level,
					flash: fillFlash(fill, now),
					sinceRelease: times.pressed === null ? null : now - times.pressed,
					sincePart: times.parted === null ? null : now - times.parted,
					mistAlone: times.thinned === null || now < times.thinned ? null : thinning(now - times.thinned),
					mistColour: colour
				});
				say("drawn", true);
				say("turned", times.returned !== null);
				say("strained", strainReached(times, now));
				say("passing", passing(times, now));
				say("passed", passed(times, now));
				if (settled(times, now)) {
					say("settled", true);
					if (times.returned !== null) begin(GATE_AT_REST);
				}
			}
		};
	}
	// src/title-gate/panorama.ts
	const STORM_SKY = {
		url: new URL("/dark-valkyrie-3d/assets/sky-DiSSse-k.webp", "" + self.location.href).href,
		pitch: 11.14275024,
		centre: .5126994556,
		width: 4096,
		height: 2048,
		drift: .006
	};
	const GATE_SKY_CROP = {
		width: 1280,
		height: 1536
	};
	// src/title-gate/gl-kit.ts
	const ANISOTROPY = 16;
	const FLOAT_BYTES = 4;
	const NOISE = {
		size: 128,
		seed: 9151
	};
	const OCTAVES = [
		{
			cells: 8,
			weight: .6
		},
		{
			cells: 16,
			weight: .27
		},
		{
			cells: 32,
			weight: .13
		}
	];
	function shader(gl, kind, source) {
		const made = gl.createShader(kind);
		if (made === null) throw new Error("The gate could not make a shader");
		gl.shaderSource(made, source);
		gl.compileShader(made);
		return made;
	}
	function startProgram(gl, vertex, fragment) {
		const program = gl.createProgram();
		const parts = [shader(gl, gl.VERTEX_SHADER, vertex), shader(gl, gl.FRAGMENT_SHADER, fragment)];
		parts.forEach((part) => gl.attachShader(program, part));
		gl.bindAttribLocation(program, 0, "a_spot");
		gl.bindAttribLocation(program, 1, "a_seed");
		gl.linkProgram(program);
		return {
			program,
			parts
		};
	}
	function finishProgram(gl, pending) {
		const { program, parts } = pending;
		if (gl.getProgramParameter(program, gl.LINK_STATUS) !== true) {
			const said = parts.map((part) => gl.getShaderInfoLog(part));
			throw new Error(`The gate could not build a shader: ${[gl.getProgramInfoLog(program), ...said].filter((line) => line !== null && line !== "").join(" ")}`);
		}
		parts.forEach((part) => gl.deleteShader(part));
		const spots = /* @__PURE__ */ new Map();
		return {
			program,
			spot(name) {
				const known = spots.get(name);
				if (known !== void 0) return known;
				const found = gl.getUniformLocation(program, name);
				spots.set(name, found);
				return found;
			}
		};
	}
	function newArray(gl) {
		const array = gl.createVertexArray();
		gl.bindVertexArray(array);
		return array;
	}
	function fill(gl, place, size, data, divisor) {
		gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
		gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
		gl.enableVertexAttribArray(place);
		gl.vertexAttribPointer(place, size, gl.FLOAT, false, size * FLOAT_BYTES, 0);
		gl.vertexAttribDivisor(place, divisor);
	}
	function gridSpots(columns, rows) {
		const spots = new Float32Array((columns + 1) * (rows + 1) * 2);
		for (let row = 0; row <= rows; row += 1) for (let column = 0; column <= columns; column += 1) {
			const at = (row * (columns + 1) + column) * 2;
			spots[at] = column / columns;
			spots[at + 1] = row / rows;
		}
		return spots;
	}
	function gridFaces(columns, rows) {
		const faces = new Uint32Array(columns * rows * 6);
		for (let row = 0; row < rows; row += 1) for (let column = 0; column < columns; column += 1) {
			const from = row * (columns + 1) + column;
			const above = from + columns + 1;
			faces.set([
				from,
				from + 1,
				above + 1,
				from,
				above + 1,
				above
			], (row * columns + column) * 6);
		}
		return faces;
	}
	function gridMesh(gl, columns, rows) {
		const array = newArray(gl);
		fill(gl, 0, 2, gridSpots(columns, rows), 0);
		gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
		const faces = gridFaces(columns, rows);
		gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, faces, gl.STATIC_DRAW);
		gl.bindVertexArray(null);
		return {
			array,
			count: faces.length
		};
	}
	function scatter(count, seed) {
		let state = seed;
		return Float32Array.from({ length: count * 4 }, () => {
			state = Math.imul(state, 1664525) + 1013904223 >>> 0;
			return state / 4294967296;
		});
	}
	function seedMesh(gl, count, seed, quads) {
		const array = newArray(gl);
		if (quads) fill(gl, 0, 2, new Float32Array([
			0,
			0,
			1,
			0,
			0,
			1,
			1,
			1
		]), 0);
		fill(gl, 1, 4, scatter(count, seed), quads ? 1 : 0);
		gl.bindVertexArray(null);
		return {
			array,
			count
		};
	}
	function pictureTexture(gl, picture, grey, mipped) {
		const texture = gl.createTexture();
		gl.bindTexture(gl.TEXTURE_2D, texture);
		gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
		gl.texImage2D(gl.TEXTURE_2D, 0, grey ? gl.R8 : gl.RGBA8, grey ? gl.RED : gl.RGBA, gl.UNSIGNED_BYTE, picture);
		if (mipped) {
			gl.generateMipmap(gl.TEXTURE_2D);
			const anisotropic = gl.getExtension("EXT_texture_filter_anisotropic");
			if (anisotropic !== null) {
				const limit = gl.getParameter(anisotropic.MAX_TEXTURE_MAX_ANISOTROPY_EXT);
				if (typeof limit === "number") gl.texParameterf(gl.TEXTURE_2D, anisotropic.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(limit, ANISOTROPY));
			}
		}
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mipped ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		return { texture };
	}
	function frameCopy(gl, unit) {
		const texture = gl.createTexture();
		let size = [0, 0];
		let made = false;
		const bind = () => {
			gl.activeTexture(gl.TEXTURE0 + unit);
			gl.bindTexture(gl.TEXTURE_2D, texture);
		};
		return {
			resize(width, height) {
				size = [width, height];
				made = false;
			},
			take() {
				bind();
				if (made) {
					gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, size[0], size[1]);
					return;
				}
				gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 0, 0, size[0], size[1], 0);
				gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
				gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
				gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
				gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
				made = true;
			}
		};
	}
	function smooth(share) {
		return share * share * (3 - 2 * share);
	}
	function noisePixels(size = NOISE.size) {
		const sheets = OCTAVES.map(({ cells, weight }, index) => {
			const sheet = scatter(cells * cells, NOISE.seed + index * 77);
			const pick = (x, y) => sheet[y % cells * cells + x % cells] ?? 0;
			return (x, y) => {
				const [left, low] = [Math.floor(x * cells), Math.floor(y * cells)];
				const [across, up] = [smooth(x * cells - left), smooth(y * cells - low)];
				const bottom = pick(left, low) * (1 - across) + pick(left + 1, low) * across;
				const top = pick(left, low + 1) * (1 - across) + pick(left + 1, low + 1) * across;
				return (bottom * (1 - up) + top * up) * weight;
			};
		});
		return Uint8Array.from({ length: size * size }, (_, index) => {
			const sum = sheets.reduce((total, sheet) => total + sheet(index % size / size, Math.floor(index / size) / size), 0);
			return Math.round(Math.min(1, Math.max(0, (sum - .5) * 1.5 + .5)) * 255);
		});
	}
	function noiseTexture(gl) {
		const texture = gl.createTexture();
		gl.bindTexture(gl.TEXTURE_2D, texture);
		gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, NOISE.size, NOISE.size, 0, gl.RED, gl.UNSIGNED_BYTE, noisePixels());
		gl.generateMipmap(gl.TEXTURE_2D);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		return { texture };
	}
	// src/title-gate/shaders.ts
	const GATE_LIGHT = {
		exposure: 1.6,
		gamma: 2.2,
		gap: [
			.62,
			.82,
			1
		],
		bolt: [
			.7,
			.82,
			1
		],
		fire: [
			1,
			.47,
			.17
		],
		moon: [
			.49,
			.69,
			1
		],
		tint: {
			least: .25,
			most: .95,
			floor: .0015
		},
		shed: {
			soft: .045,
			share: .7,
			knee: .9,
			near: 4.5,
			floor: .004,
			least: .25,
			most: 1.9,
			plain: .25
		},
		dawn: [
			.5,
			.7,
			.95
		],
		mistSettles: .55,
		sky: STORM_SKY,
		crisp: -.5
	};
	const CRISP = GATE_LIGHT.crisp.toFixed(2);
	const vector = (parts) => `vec3(${parts.map((part) => part.toFixed(4)).join(", ")})`;
	const GATE_HEAD = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
`;
	const GATE_SCENE = `
uniform mat4 u_lens;
uniform vec3 u_camera;
uniform vec4 u_window;
uniform vec4 u_doorWindow;
uniform float u_time;
uniform float u_release;
uniform float u_part;
uniform float u_ring;
uniform float u_angle;
uniform float u_glow;
uniform float u_fill;
uniform float u_flash;
uniform float u_seam;
uniform float u_dawn;
uniform float u_fire;
uniform float u_bolt;
uniform float u_clear;
uniform float u_mist;
uniform vec3 u_mistColour;
uniform vec2 u_size;
uniform sampler2D u_noise;
const float REACH = 17.0;
const float EYE = 1.55;
const float PLANE = 1.2;
const float HALF = 3.5;
const float SEAL = 3.17;
const float TURN = 6.28318530718;
const float CATCH = ${GATE_MOTION.ring.lands.toFixed(3)};
const float LOW = ${(GATE_MOTION.bars.low + GATE_MOTION.bars.takes).toFixed(3)};
const float HIGH = ${(GATE_MOTION.bars.high + GATE_MOTION.bars.takes).toFixed(3)};
const vec3 GAP = ${vector(GATE_LIGHT.gap)};
const vec3 BOLT = ${vector(GATE_LIGHT.bolt)};
const vec3 FIRE = ${vector(GATE_LIGHT.fire)};
const vec3 MOON = ${vector(GATE_LIGHT.moon)};
const vec3 DAWN = ${vector(GATE_LIGHT.dawn)};
vec4 project(vec3 world) {
  return u_lens * vec4(world.x - u_camera.x, world.y - u_camera.y, world.z - u_camera.z, 1.0);
}
vec2 spot(vec4 frame, vec3 world) {
  float share = REACH / (world.y + REACH);
  return vec2((world.x * share - frame.x) / (frame.y - frame.x), (EYE + (world.z - EYE) * share - frame.z) / (frame.w - frame.z));
}
float noise(vec2 at) {
  return texture(u_noise, at).r;
}
float clouds(vec2 at) {
  return noise(at) * 0.55 + noise(at * 2.13 + 0.37) * 0.28 + noise(at * 4.41 + 0.71) * 0.17;
}
float impulse(float age, float attack, float fall) {
  return smoothstep(0.0, attack, age) * exp(-max(0.0, age - attack) * fall);
}
float wind() {
  return impulse(u_part, 0.36, 2.8);
}
vec2 cell(vec2 at, vec2 tile, vec2 tiles) {
  vec2 inset = vec2(0.002);
  return (tile + clamp(at, inset, 1.0 - inset)) / tiles;
}
float misted() {
  return smoothstep(${GATE_LIGHT.mistSettles.toFixed(2)}, 1.0, u_mist);
}
float gapWidth() {
  return HALF * (1.0 - cos(u_angle));
}
float hole(vec2 plane) {
  float away = 0.2 - u_camera.y;
  if (away < 0.02) return 1.0;
  vec2 wall = plane * away / REACH + u_camera.xz;
  return 1.0 - smoothstep(3.7, 4.0, length(vec2(wall.x, max(wall.y - 3.2, 0.0))));
}
float spill(vec3 at) {
  float share = clamp((PLANE - at.y) / (9.5 - at.y), 0.0, 1.0);
  float middle = at.x * (1.0 - share);
  float reach = HALF * share + 0.02;
  float gap = gapWidth();
  float seen = max(0.0, min(middle + reach, gap) - max(middle - reach, -gap));
  return smoothstep(0.0, 1.0, seen / (2.0 * reach));
}
`;
	const GATE_PAINT = `
vec3 unpack(vec3 shown) {
  return -log(1.0 - min(pow(max(shown, vec3(0.0)), vec3(${GATE_LIGHT.gamma.toFixed(1)})), vec3(0.995))) / ${GATE_LIGHT.exposure.toFixed(2)};
}
vec3 pack(vec3 light) {
  return pow(max(1.0 - exp(-${GATE_LIGHT.exposure.toFixed(2)} * max(light, vec3(0.0))), vec3(0.0)), vec3(${(1 / GATE_LIGHT.gamma).toFixed(5)}));
}
vec3 struck(vec3 light, float warm, float bolt) {
  vec3 lamp = mix(MOON, FIRE, clamp(warm, 0.0, 1.0));
  vec3 own = light / lamp + ${GATE_LIGHT.tint.floor.toFixed(4)};
  own /= max(own.r, max(own.g, own.b));
  return BOLT * bolt * bolt * u_bolt * (${GATE_LIGHT.tint.least.toFixed(2)} + ${GATE_LIGHT.tint.most.toFixed(2)} * own);
}
vec4 shown(vec3 light, float alpha) {
  float grain = (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
  return vec4((pack(light) + grain) * alpha, alpha);
}
`;
	const PLATE_VERTEX = `${GATE_HEAD}${GATE_SCENE}
in vec2 a_spot;
uniform sampler2D u_depth;
uniform vec2 u_depthRange;
out vec2 v_spot;
out vec3 v_world;
void main() {
  vec2 stored = texelFetch(u_depth, ivec2(a_spot * vec2(textureSize(u_depth, 0) - 1) + 0.5), 0).rg;
  float near = (stored.r * 65280.0 + stored.g * 255.0) / 65535.0;
  float away = 1.0 / mix(u_depthRange.x, u_depthRange.y, near);
  vec2 flat_ = vec2(mix(u_window.x, u_window.y, a_spot.x), mix(u_window.z, u_window.w, a_spot.y) - EYE);
  vec3 world = vec3(flat_.x * away / REACH, away - REACH, flat_.y * away / REACH + EYE);
  v_spot = a_spot;
  v_world = world;
  gl_Position = project(world);
}
`;
	const FRONT_SHARED = `
uniform sampler2D u_plate;
uniform sampler2D u_shares;
uniform sampler2D u_posts;
const vec2 FRONT_TILES = vec2(2.0, 2.0);
const float POST = 4.434;
vec2 postCell(vec2 plane) {
  float side = step(0.0, plane.x);
  float across = (plane.x - (side * 2.0 - 1.0) * POST) / 1.6 + 0.5;
  return vec2((clamp(across, 0.004, 0.996) + side) * 0.5, clamp((plane.y + 0.4) / 2.85, 0.004, 0.996));
}
float shed(vec2 at, vec3 light) {
  vec2 off = vec2(${GATE_LIGHT.shed.soft.toFixed(3)}) / vec2(u_window.y - u_window.x, u_window.w - u_window.z);
  float sharp = texture(u_shares, cell(at, vec2(1.0, 0.0), FRONT_TILES)).r;
  float round_ = texture(u_shares, cell(at + off, vec2(1.0, 0.0), FRONT_TILES)).r + texture(u_shares, cell(at - off, vec2(1.0, 0.0), FRONT_TILES)).r;
  round_ += texture(u_shares, cell(at + vec2(off.x, -off.y), vec2(1.0, 0.0), FRONT_TILES)).r + texture(u_shares, cell(at + vec2(-off.x, off.y), vec2(1.0, 0.0), FRONT_TILES)).r;
  float held = mix(sharp, round_ * 0.25, ${GATE_LIGHT.shed.share.toFixed(2)});
  float level = held * held;
  const vec3 EYES = vec3(0.3, 0.55, 0.15);
  float around = dot(unpack(textureLod(u_plate, at, ${GATE_LIGHT.shed.near.toFixed(1)}).rgb), EYES);
  float grain = clamp((dot(light, EYES) + ${GATE_LIGHT.shed.floor.toFixed(4)}) / (around + ${GATE_LIGHT.shed.floor.toFixed(4)}), ${GATE_LIGHT.shed.least.toFixed(2)}, ${GATE_LIGHT.shed.most.toFixed(2)});
  return level / (1.0 + level * ${GATE_LIGHT.shed.knee.toFixed(2)}) * mix(grain, 1.0, ${GATE_LIGHT.shed.plain.toFixed(2)});
}
vec3 lit(vec2 at, vec3 world, vec3 light) {
  float warm = texture(u_shares, cell(at, vec2(0.0, 0.0), FRONT_TILES)).r;
  float gap = u_dawn + u_seam > 0.001 ? shed(at, light) : 0.0;
  float bolt = texture(u_shares, cell(at, vec2(0.0, 1.0), FRONT_TILES)).r;
  float side = world.x < 0.0 ? 0.0 : 0.37;
  float flicker = u_fire * (0.86 + 0.34 * noise(vec2(u_time * 0.21 + side, side)));
  vec3 struckLight = struck(light, warm, bolt) * 1.7;
  light *= 1.0 - warm + warm * flicker;
  light += GAP * gap * 0.62 * spill(world) * u_dawn;
  float path = exp(-abs(world.x) * 0.9);
  float tide = impulse(u_part + min(world.y, 0.0) * 0.042, 0.32, 4.5);
  light += GAP * gap * (0.2 * u_seam + 1.05 * tide) * path;
  light += struckLight;
  float low = max(world.z + 0.8, 0.0);
  float drift = clouds(vec2(world.x * 0.045 + u_time * 0.006, world.y * 0.05 + world.z * 0.03 - u_time * 0.003));
  float fog = smoothstep(0.38, 0.78, drift) * exp(-low * 1.25) * 0.34;
  vec3 air = vec3(0.028, 0.045, 0.075) + BOLT * u_bolt * 0.12 + GAP * 0.4 * spill(world) * u_dawn;
  return mix(light, air, fog * smoothstep(0.6, 3.0, world.y - u_camera.y));
}
`;
	const PLATE_FRAGMENT = `${GATE_HEAD}${GATE_SCENE}${GATE_PAINT}${FRONT_SHARED}
in vec2 v_spot;
in vec3 v_world;
out vec4 o_colour;
void main() {
  float cover = smoothstep(0.12, 0.88, texture(u_shares, cell(v_spot, vec2(1.0, 1.0), FRONT_TILES)).r);
  if (cover < 0.004) discard;
  vec2 plane = vec2(mix(u_window.x, u_window.y, v_spot.x), mix(u_window.z, u_window.w, v_spot.y));
  vec2 aside = vec2(abs(abs(plane.x) - POST), abs(plane.y - 1.025)) / vec2(0.8, 1.425);
  float behind = (1.0 - smoothstep(0.9, 0.99, aside.x)) * (1.0 - smoothstep(0.93, 0.99, aside.y));
  vec3 painted = mix(texture(u_plate, v_spot, ${CRISP}).rgb, texture(u_posts, postCell(plane), ${CRISP}).rgb, behind);
  o_colour = shown(lit(v_spot, v_world, unpack(painted)), cover * (1.0 - smoothstep(0.8, 1.0, u_clear)));
}
`;
	const POST_VERTEX = `${GATE_HEAD}${GATE_SCENE}
in vec2 a_spot;
uniform vec2 u_post;
out vec2 v_plane;
out vec3 v_world;
void main() {
  float share = REACH / (u_post.y + REACH);
  vec2 plane = vec2(u_post.x * share + (a_spot.x - 0.5) * 1.6, a_spot.y * 2.85 - 0.4);
  v_plane = plane;
  v_world = vec3(plane.x / share, u_post.y, EYE + (plane.y - EYE) / share);
  gl_Position = project(v_world);
}
`;
	const POST_FRAGMENT = `${GATE_HEAD}${GATE_SCENE}${GATE_PAINT}${FRONT_SHARED}
in vec2 v_plane;
in vec3 v_world;
out vec4 o_colour;
void main() {
  float cut = texture(u_posts, postCell(v_plane)).a;
  if (cut < 0.004) discard;
  vec2 at = vec2((v_plane.x - u_window.x) / (u_window.y - u_window.x), (v_plane.y - u_window.z) / (u_window.w - u_window.z));
  o_colour = shown(lit(at, v_world, unpack(texture(u_plate, at, ${CRISP}).rgb)), cut * (1.0 - smoothstep(0.8, 1.0, u_clear)));
}
`;
	const FULL_VERTEX = `${GATE_HEAD}
in vec2 a_spot;
out vec2 v_screen;
void main() {
  v_screen = a_spot;
  gl_Position = vec4(a_spot * 2.0 - 1.0, 0.0, 1.0);
}
`;
	const SKY_FRAGMENT = `${GATE_HEAD}${GATE_SCENE}${GATE_PAINT}
in vec2 v_screen;
uniform sampler2D u_sky;
uniform sampler2D u_far;
uniform vec4 u_view;
out vec4 o_colour;
void main() {
  vec2 plane = vec2(mix(u_view.x, u_view.y, v_screen.x), mix(u_view.z, u_view.w, v_screen.y));
  vec2 strip = vec2((plane.x + 13.0) / 26.0, (plane.y - 5.0) / 5.6);
  vec4 far = texture(u_far, strip) * vec4(1.0, 1.0, 1.0, step(strip.y, 1.0));
  const float pitch = radians(${GATE_LIGHT.sky.pitch});
  float height = plane.y - EYE;
  float forward = REACH * cos(pitch) - height * sin(pitch);
  float up = REACH * sin(pitch) + height * cos(pitch);
  vec2 at = vec2(${GATE_LIGHT.sky.centre} + atan(plane.x, forward) / TURN, 0.5 + 2.0 * atan(up, length(vec2(plane.x, forward))) / TURN);
  at.x += ${GATE_LIGHT.sky.drift} * sin(0.098 * u_time);
  vec2 fullSize = vec2(${GATE_LIGHT.sky.width}.0, ${GATE_LIGHT.sky.height}.0);
  vec2 crop = (at - 0.5) * fullSize / vec2(textureSize(u_sky, 0)) + 0.5;
  vec3 light = unpack(texture(u_sky, crop).rgb);
  float flash = exp(-length((plane - vec2(5.2, 9.0)) * vec2(0.22, 0.32)));
  light += BOLT * u_bolt * (0.05 + flash * 0.75) * (0.35 + clouds(at * 1.7 + 0.2));
  light = mix(light, unpack(far.rgb) + BOLT * u_bolt * 0.02, far.a);
  o_colour = shown(light, 1.0 - smoothstep(0.0, 0.2, u_clear) * hole(plane - vec2(0.0, EYE)));
}
`;
	const BEYOND_FRAGMENT = `${GATE_HEAD}${GATE_SCENE}${GATE_PAINT}
in vec2 v_screen;
uniform vec4 u_view;
out vec4 o_colour;
void main() {
  vec2 plane = vec2(mix(u_view.x, u_view.y, v_screen.x), mix(u_view.z, u_view.w, v_screen.y) - EYE);
  float away = 5.05 - u_camera.y;
  if (away < 0.05) discard;
  vec2 at = plane * away / REACH + u_camera.xz;
  float roll = clouds(vec2(at.x * 0.05 + u_time * 0.012, at.y * 0.06 - u_time * 0.02));
  float core = exp(-length((at - vec2(0.0, 3.1)) * vec2(0.46, 0.36)));
  float wisp = clouds(vec2(at.x * 0.13 - u_time * 0.02, at.y * 0.09 + u_time * 0.015));
  vec2 screen = (v_screen - 0.5) * vec2(u_size.x / u_size.y, 1.0);
  float bank = length(screen * vec2(1.45, 0.72)) + (wisp - 0.5) * 0.35 + (roll - 0.5) * 0.45;
  float edge = clamp(bank, 0.0, 1.0);
  float parted = smoothstep(0.04 + 0.38 * edge, 0.57 + 0.43 * edge, u_clear);
  float beam = exp(-abs(at.x + (at.y - 3.1) * 0.09) * 1.35);
  vec3 light = DAWN * (0.055 + core * 0.92 + beam * 0.62) * (0.14 + roll * 0.74 + wisp * 0.88) * max(u_dawn, u_seam * 0.55);
  light += GAP * wind() * (0.22 + 0.54 * beam) * wisp;
  light = mix(light, u_mistColour, misted());
  o_colour = shown(light, (1.0 - parted) * hole(plane));
}
`;
	const PASSAGE_VERTEX = `${GATE_HEAD}${GATE_SCENE}
in vec2 a_spot;
uniform vec4 u_passageWindow;
uniform float u_passageEye;
out vec2 v_spot;
out vec3 v_world;
void main() {
  float round_ = abs(a_spot.x - 0.5) * 2.0;
  float side = a_spot.x < 0.5 ? -1.0 : 1.0;
  float turn = min(round_ / 0.28, 1.0) * 1.5708;
  vec2 at = vec2(sin(turn) * 3.78, 3.2 + cos(turn) * 3.78);
  if (round_ > 0.28) at = vec2(3.78, 3.2 * (1.0 - min((round_ - 0.28) / 0.32, 1.0)));
  if (round_ > 0.6) at = vec2(3.78 * (1.0 - (round_ - 0.6) / 0.4), 0.0);
  vec3 world = vec3(at.x * side, mix(PLANE, 5.05, a_spot.y), at.y);
  float share = -u_passageEye / (world.y - u_passageEye);
  v_spot = vec2((world.x * share - u_passageWindow.x) / (u_passageWindow.y - u_passageWindow.x), (EYE + (world.z - EYE) * share - u_passageWindow.z) / (u_passageWindow.w - u_passageWindow.z));
  v_world = world;
  gl_Position = project(world);
}
`;
	const PASSAGE_FRAGMENT = `${GATE_HEAD}${GATE_SCENE}${GATE_PAINT}
in vec2 v_spot;
in vec3 v_world;
uniform sampler2D u_passage;
out vec4 o_colour;
void main() {
  vec3 light = unpack(texture(u_passage, v_spot).rgb) * (0.04 + 0.36 * max(u_dawn, u_seam * 0.3));
  light = mix(light, DAWN * u_dawn * 0.42, 0.35 * smoothstep(1.2, 5.05, v_world.y));
  light = mix(light, u_mistColour, misted());
  o_colour = shown(light, 1.0 - smoothstep(0.35, 1.0, u_clear));
}
`;
	const DOOR_SHARED = `
uniform float u_side;
uniform sampler2D u_relief;
const vec2 DOOR_TILES = vec2(3.0, 2.0);
const vec2 DOOR_FLAT = vec2(7.0, 6.7);
vec2 turned(vec2 flat_) {
  vec2 from = flat_ - vec2(0.0, SEAL);
  float reach = length(from);
  float inside = step(0.6, reach) * step(reach, 1.01);
  float turn = u_ring * inside;
  float c = cos(turn), s = sin(turn);
  return vec2(c * from.x - s * from.y, s * from.x + c * from.y) + vec2(0.0, SEAL);
}
vec4 part(vec2 flat_, vec2 tile) {
  return texture(u_relief, cell(vec2(flat_.x / DOOR_FLAT.x + 0.5, flat_.y / DOOR_FLAT.y), tile, DOOR_TILES));
}
float relief(vec2 flat_) {
  return part(flat_, vec2(2.0, 0.0)).r * 0.34 - 0.04;
}
vec3 swung(vec3 local) {
  float hinge = u_side * HALF;
  float c = cos(u_angle), s = sin(u_angle);
  vec2 from = vec2(local.x - hinge, local.y - PLANE);
  return vec3(hinge + from.x * c + u_side * s * from.y, PLANE - u_side * s * from.x + from.y * c, local.z);
}
`;
	const LEAF_VERTEX = `${GATE_HEAD}${GATE_SCENE}${DOOR_SHARED}
in vec2 a_spot;
out vec2 v_flat;
out vec3 v_world;
void main() {
  vec2 flat_ = vec2(u_side * HALF * (1.0 - a_spot.x), a_spot.y * DOOR_FLAT.y);
  float high = relief(turned(flat_));
  vec3 world = swung(vec3(flat_.x, PLANE - high, flat_.y));
  v_flat = flat_;
  v_world = world;
  gl_Position = project(world);
}
`;
	const DOOR_FIRE = `
vec3 facing(vec3 local) {
  float c = cos(u_angle), s = sin(u_angle);
  return vec3(local.x * c + local.y * s * u_side, -local.x * s * u_side + local.y * c, local.z);
}
float flame(vec3 at, vec3 normal) {
  vec3 left = vec3(-3.98, -1.74, 2.05) - at;
  vec3 right = vec3(3.98, -1.74, 2.05) - at;
  return max(dot(normal, normalize(left)), 0.0) / dot(left, left) + max(dot(normal, normalize(right)), 0.0) / dot(right, right);
}
float flicker(vec3 at) {
  float side = at.x < 0.0 ? 0.0 : 0.37;
  return u_fire * (0.86 + 0.34 * noise(vec2(u_time * 0.21 + side, side)));
}
`;
	const LEAF_FRAGMENT = `${GATE_HEAD}${GATE_SCENE}${GATE_PAINT}${DOOR_SHARED}${DOOR_FIRE}
in vec2 v_flat;
in vec3 v_world;
uniform sampler2D u_doors;
out vec4 o_colour;
void main() {
  vec2 looked = turned(v_flat);
  float high = relief(looked);
  float inside = (1.0 - smoothstep(3.47, 3.52, length(vec2(v_flat.x, max(v_flat.y - 3.2, 0.0)))));
  if (inside < 0.01) discard;
  vec2 at = spot(u_doorWindow, vec3(looked.x, PLANE - high, looked.y));
  vec3 light = unpack(texture(u_doors, at, ${CRISP}).rgb);
  float warm = part(looked, vec2(0.0, 1.0)).r;
  float glow = part(looked, vec2(1.0, 1.0)).r;
  float bolt = part(looked, vec2(2.0, 1.0)).r;
  vec2 tilt = vec2(part(looked, vec2(0.0, 0.0)).r, part(looked, vec2(1.0, 0.0)).r) * 2.0 - 1.0;
  vec2 from = v_flat - vec2(0.0, SEAL);
  float reach = length(from);
  float turn = -u_ring * step(0.6, reach) * step(reach, 1.01);
  tilt = vec2(cos(turn) * tilt.x - sin(turn) * tilt.y, sin(turn) * tilt.x + cos(turn) * tilt.y);
  vec3 still = normalize(vec3(tilt.x, -sqrt(max(1.0 - dot(tilt, tilt), 0.04)), tilt.y));
  vec3 normal = facing(still);
  vec3 closed = vec3(v_flat.x, PLANE - high, v_flat.y);
  float fired = clamp((flame(v_world, normal) + 0.006) / (flame(closed, still) + 0.006), 0.0, 1.8);
  vec3 moon = normalize(vec3(-0.56, -0.72, 0.62));
  float cooled = clamp((max(dot(normal, moon), 0.0) + 0.35) / (max(dot(still, moon), 0.0) + 0.35), 0.0, 1.6);
  vec3 lit = light * ((1.0 - warm) * cooled + warm * fired * flicker(v_world));
  vec3 beyond = vec3(0.0, 9.5, 4.0) - v_world;
  vec3 view = normalize(u_camera - v_world);
  float graze = max(dot(normal, normalize(beyond)), 0.0);
  float gleam = pow(max(dot(reflect(-view, normal), normalize(beyond)), 0.0), 14.0);
  float strength = dot(light, vec3(0.333)) / (dot(light, vec3(0.333)) + 0.05);
  float open = smoothstep(0.3, 0.8, -still.y);
  lit += GAP * u_dawn * (graze * 0.38 + gleam * 0.5) * (0.2 + strength * 0.8) * open;
  float seam = abs(v_flat.x);
  float run = abs(from.y) + (from.y > 0.0 ? HIGH - LOW : 0.0) * 6.0;
  float split = smoothstep(0.0, 0.19, u_release - CATCH * 0.62 - run * 0.14);
  float leak = exp(-seam * 65.0) * 1.55 + exp(-seam * 8.0) * 0.09;
  float jag = 0.65 + 0.35 * noise(vec2(v_flat.y * 0.31, u_time * 0.35));
  float rim = 1.0 + split * (0.45 + 0.18 * sin(u_time * 4.2 - run)) + 3.2 * wind();
  lit += GAP * leak * min(u_seam, max(0.4, split)) * jag * rim;
  float pulse = 0.8 + 0.2 * sin(u_time * 1.3 + reach * 5.0);
  float around = fract(atan(from.x, from.y) / 6.2832 + 1.0);
  float channel = smoothstep(0.6, 0.66, reach) * (1.0 - smoothstep(0.96, 1.01, reach));
  float filled = u_fill >= 1.0 ? 1.0 : (1.0 - smoothstep(u_fill - 0.012, u_fill + 0.003, around)) * step(0.0005, u_fill);
  float lead = filled * exp(-max(u_fill - around, 0.0) * 34.0) * (1.0 - smoothstep(0.97, 1.0, u_fill));
  float wake = impulse(u_release - CATCH + 0.055, 0.065, 5.5);
  float centre = 1.0 - smoothstep(0.28, 0.62, reach);
  float held = channel * (filled * 0.8 + lead * 1.7) + u_flash + wake;
  held += centre * smoothstep(0.9, 1.0, u_fill) * 0.55;
  vec3 ice = vec3(0.18, 0.56, 1.0);
  lit += ice * glow * max(u_glow * rim, held) * pulse * 2.2;
  float tipped = 0.12 + strength * 0.6 + 0.32 * (1.0 + still.y);
  float pool = exp(-reach * reach * 1.7) * (u_flash + u_glow * 0.54 + wake);
  float travel = reach * 0.118 + (0.16 - high) * 0.26;
  float chase = impulse(u_release - CATCH - travel, 0.105, 8.0);
  float cut = max(dot(tilt, -from / max(reach, 0.01)), 0.0);
  float inlay = strength * (0.09 + 0.5 * cut + 0.65 * strength);
  lit += ice * (tipped * (pool * 0.45 + lead * channel * 0.5) + chase * inlay * 0.65);
  float glint = exp(-abs(from.x) * 2.0 - abs(from.y) * 47.0);
  lit += GAP * glint * (wake + u_flash) * 0.95;
  lit += struck(light, warm, bolt) * 1.5;
  o_colour = shown(lit, inside * (1.0 - smoothstep(0.8, 1.0, u_clear)));
}
`;
	const BAR_VERTEX = `${GATE_HEAD}${GATE_SCENE}${DOOR_SHARED}
in vec2 a_spot;
uniform vec4 u_bar;
uniform float u_slide;
out vec2 v_spot;
out vec3 v_closed;
out vec3 v_world;
void main() {
  vec2 flat_ = vec2(mix(u_bar.x, u_bar.y, a_spot.x), mix(u_bar.z, u_bar.w, a_spot.y));
  float out_ = PLANE - 0.19;
  vec2 share = vec2(REACH / (out_ + REACH));
  vec3 rest = vec3(flat_.x / share.x, out_, EYE + (flat_.y - EYE) / share.y);
  v_spot = a_spot;
  v_closed = rest + vec3(u_side * u_slide, 0.0, 0.0);
  v_world = swung(v_closed);
  gl_Position = project(v_world);
}
`;
	const BAR_FRAGMENT = `${GATE_HEAD}${GATE_SCENE}${GATE_PAINT}
uniform float u_side;
${DOOR_FIRE}
in vec2 v_spot;
in vec3 v_closed;
in vec3 v_world;
uniform sampler2D u_bars;
uniform vec4 u_barCell;
out vec4 o_colour;
void main() {
  vec4 bar = texture(u_bars, mix(u_barCell.xz, u_barCell.yw, v_spot), ${CRISP});
  if (bar.a < 0.01) discard;
  vec3 still = vec3(0.0, -1.0, 0.0);
  float fired = clamp((flame(v_world, facing(still)) + 0.006) / (flame(v_closed, still) + 0.006), 0.0, 1.8);
  vec3 light = unpack(bar.rgb) * (0.3 + 0.7 * fired * flicker(v_world)) * (1.0 + u_bolt * 1.4);
  float knock = impulse(u_release - (u_side < 0.0 ? LOW : HIGH) + 0.045, 0.052, 9.0);
  float ridge = smoothstep(0.018, 0.26, max(light.r, light.b));
  light += FIRE * (0.04 + ridge) * knock * 1.3;
  light += GAP * u_seam * exp(-abs(v_closed.x) * 5.0) * (0.025 + ridge * 0.62);
  o_colour = shown(light, bar.a * (1.0 - smoothstep(0.8, 1.0, u_clear)));
}
`;
	// src/title-gate/air-shaders.ts
	const MIST_STREAM = {
		rate: .42,
		far: .62,
		octaves: 2.1,
		dawns: .7
	};
	const MIST_POUR = {
		edge: .5,
		reach: .85,
		roll: .32,
		wisp: .55,
		door: -.08
	};
	const MIST_BANKS = {
		low: .12,
		high: .92,
		dark: .36,
		gain: 1.2
	};
	const MIST_WHOLE = MIST_POUR.edge + MIST_POUR.reach + MIST_POUR.roll + MIST_POUR.wisp;
	const FLAME_VERTEX = `${GATE_HEAD}${GATE_SCENE}
in vec2 a_spot;
uniform vec2 u_post;
out vec2 v_spot;
void main() {
  vec3 world = vec3(u_post.x + (a_spot.x - 0.5) * 2.6, u_post.y, 0.6 + a_spot.y * 2.7);
  v_spot = a_spot;
  gl_Position = project(world);
}
`;
	const FLAME_FRAGMENT = `${GATE_HEAD}${GATE_SCENE}${GATE_PAINT}
in vec2 v_spot;
uniform vec2 u_post;
out vec4 o_colour;
void main() {
  float own = u_post.x * 0.13;
  vec2 at = vec2((v_spot.x - 0.5) * 3.467, v_spot.y * 1.543 - 0.434);
  float rise = u_time * 0.42;
  float sway = ((noise(vec2(own, u_time * 0.09)) - 0.5) * 0.7 + sign(u_post.x) * 0.58 * wind()) * at.y;
  float torn = (noise(vec2(at.x * 0.13 + own, at.y * 0.16 - rise)) - 0.5) * (0.25 + at.y * 1.15) + (noise(vec2(at.x * 0.31 + own, at.y * 0.36 - rise * 1.9)) - 0.5) * (0.1 + at.y * 0.55);
  float x = at.x - sway + torn * 0.55;
  float tall = 0.62 + 0.26 * noise(vec2(own + 0.4, u_time * 0.16)) + 0.1 * u_dawn - 0.22 * wind();
  float up = at.y / tall;
  float wide = 0.44 * pow(clamp(1.0 - up, 0.0, 1.0), 0.7) * smoothstep(-0.02, 0.16, at.y + 0.06);
  float body = (1.0 - smoothstep(wide * 0.15 - 0.03, wide, abs(x))) * (1.0 - smoothstep(0.35, 1.02, up + torn * 0.6));
  body *= smoothstep(0.0, 0.05, at.y) * (1.0 - smoothstep(0.8, 1.0, at.y));
  body *= 0.62 + 0.75 * noise(vec2(at.x * 0.2 + own, at.y * 0.2 - rise * 1.3));
  float core = smoothstep(0.35, 1.1, body) * (1.0 - smoothstep(0.0, 0.75, up));
  vec3 light = mix(vec3(0.75, 0.13, 0.015), vec3(1.0, 0.42, 0.08), smoothstep(0.1, 0.6, body)) * body * 2.3 + vec3(1.0, 0.72, 0.32) * core * 2.6;
  float halo = exp(-length(vec2(at.x * 1.5, (at.y - 0.24) * 1.9)) * 3.1);
  vec3 glow = FIRE * halo * 0.34 * (0.8 + 0.4 * noise(vec2(u_time * 0.21 + (u_post.x < 0.0 ? 0.0 : 0.37), u_post.x < 0.0 ? 0.0 : 0.37)));
  float kept = 1.0 - smoothstep(0.12, 0.96, length((v_spot - vec2(0.5, 0.463)) * 2.0));
  vec3 colour = pack(light * u_fire) + pack(glow * u_fire) * kept * kept;
  o_colour = vec4(colour, max(colour.r, max(colour.g, colour.b)) * smoothstep(0.2, 0.9, body) * 0.7) * (1.0 - u_clear);
}
`;
	const MOTE_VERTEX = `${GATE_HEAD}${GATE_SCENE}
in vec4 a_seed;
uniform int u_kind;
uniform float u_since;
uniform float u_scale;
out float v_power;
out vec3 v_tint;
void main() {
  vec3 world = vec3(0.0);
  float size = 0.02;
  v_power = 0.0;
  v_tint = FIRE;
  if (u_kind == 0) {
    float life = 1.6 + a_seed.w * 2.2;
    float age = fract(u_time / life + a_seed.z);
    float side = a_seed.x < 0.5 ? -1.0 : 1.0;
    float turn = a_seed.y * 6.2832;
    world = vec3(side * 3.98 + cos(turn) * 0.24 * (1.0 + age * 1.6) + sin(age * 7.0 + a_seed.w * 9.0) * 0.12, -1.74 + sin(turn) * 0.24, 1.7 + age * (1.3 + a_seed.w * 1.9));
    world.x += side * age * wind() * 1.4;
    size = mix(0.036, 0.013, age);
    v_power = smoothstep(0.0, 0.12, age) * pow(max(1.0 - age, 0.0), 1.4) * step(0.45, a_seed.y) * u_fire * 1.6;
    v_tint = mix(vec3(1.0, 0.62, 0.22), vec3(1.0, 0.24, 0.05), age);
  } else if (u_kind == 3) {
    float side = a_seed.x < 0.5 ? -1.0 : 1.0;
    float age = u_since - (side < 0.0 ? LOW : HIGH) - a_seed.y * 0.06;
    float life = 0.24 + a_seed.z * 0.48;
    if (age > 0.0 && age < life) {
      float lift = a_seed.w * 3.4 - 0.8;
      float speed = 1.1 + abs(a_seed.x - 0.5) * 6.0;
      float high = side < 0.0 ? 1.18 : 5.13;
      world = vec3(side * (1.4 + speed * age), 0.78 - age * (0.5 + 2.0 * a_seed.y), high + lift * age - 4.9 * age * age);
      size = mix(0.026, 0.088, a_seed.y) * (1.0 - age / life);
      v_tint = mix(vec3(1.0, 0.78, 0.42), vec3(1.0, 0.25, 0.03), age / life);
      v_power = 1.9 * (1.0 - smoothstep(0.1, 1.0, age / life));
    }
  } else if (u_kind == 4) {
    float age = fract(a_seed.x + u_time * (0.22 + 0.19 * a_seed.w));
    float push = smoothstep(0.0, 1.16, u_since);
    float turn = a_seed.y * TURN + age * 2.6 + u_ring + push * 0.75;
    float radius = mix(1.26 + 1.3 * a_seed.z, 0.46, age) + push * (1.0 + 2.6 * a_seed.w);
    float depth = 0.58 - (1.0 - age) * 2.6 * a_seed.z - push * (1.2 + 4.2 * a_seed.z);
    world = vec3(sin(turn) * radius, depth, SEAL + cos(turn) * radius);
    float caught = smoothstep(0.04, 0.38, age) * (1.0 - smoothstep(0.72, 1.0, age));
    float light = 0.21 * u_fill + 0.56 * u_glow + 0.62 * u_flash + 0.54 * wind();
    v_power = caught * light * (0.24 + 0.76 * a_seed.w) * smoothstep(0.7, 3.0, depth - u_camera.y);
    size = mix(0.018, 0.071, a_seed.w) * (1.0 + 0.7 * push);
    v_tint = mix(vec3(0.29, 0.66, 1.0), vec3(0.95, 0.91, 0.78), a_seed.z);
  } else {
    float wait = a_seed.w * 0.5;
    float age = u_since - wait;
    float fade = 0.9 + a_seed.z * 1.5;
    if (age > 0.0 && age < fade) {
      float share = age / fade;
      if (u_kind == 1) {
        float turn = (a_seed.x - 0.5) * 3.0;
        world = vec3(sin(turn) * 3.6, 0.7 + a_seed.y * 0.7, 3.2 + cos(turn) * 3.6);
        world.z -= 0.35 * age + 1.1 * age * age * (0.4 + a_seed.y * 0.6);
        world.x += (a_seed.z - 0.5) * age * 0.3;
        size = mix(0.012, 0.07, a_seed.y * a_seed.y) * (1.0 + share * 2.2);
        v_power = 0.16;
      } else {
        world = vec3((a_seed.x - 0.5) * 6.4, 1.0 - age * (1.6 + a_seed.y * 2.6) * exp(-share), 0.06 + a_seed.z * 0.5 * share + a_seed.y * 0.3 * age);
        size = mix(0.1, 0.42, a_seed.y) * (0.6 + share * 1.8);
        v_power = 0.07;
      }
      v_power *= smoothstep(0.0, 0.1, share) * pow(max(1.0 - share, 0.0), 1.5);
      v_tint = mix(vec3(0.34, 0.3, 0.28), GAP * 1.5, u_dawn * 0.8);
    }
  }
  v_power *= 1.0 - u_clear;
  gl_Position = v_power > 0.0 ? project(world) : vec4(2.0, 2.0, 2.0, 1.0);
  gl_PointSize = clamp(size * u_scale / max(gl_Position.w, 0.4), 1.5, 220.0);
}
`;
	const MOTE_FRAGMENT = `${GATE_HEAD}
in float v_power;
in vec3 v_tint;
uniform int u_kind;
out vec4 o_colour;
void main() {
  float away = length(gl_PointCoord - 0.5) * 2.0;
  bool luminous = u_kind == 0 || u_kind >= 3;
  float soft = luminous ? exp(-away * away * 5.0) - 0.007 : pow(max(1.0 - away, 0.0), 1.6);
  if (soft <= 0.0) discard;
  float power = soft * v_power;
  o_colour = vec4(v_tint * power, luminous ? 0.0 : power * 0.5);
}
`;
	const RAIN_VERTEX = `${GATE_HEAD}${GATE_SCENE}
in vec2 a_spot;
in vec4 a_seed;
out float v_power;
out vec2 v_spot;
void main() {
  float y = mix(-15.2, 0.0, pow(a_seed.z, 0.6));
  float away = y + REACH;
  float reach = away * 0.72;
  float speed = 9.0 + a_seed.w * 3.5;
  float fall = fract(a_seed.y + u_time * speed / 16.0);
  vec3 low = vec3((a_seed.x * 2.0 - 1.0) * reach, y, 13.0 - fall * 16.0);
  float tall = 0.42 + a_seed.w * 0.3;
  float wide = 0.0022 + away * 0.00028;
  float blast = wind() * smoothstep(-9.0, 0.0, y) * tanh(low.x * 0.6);
  low.x += blast * (0.4 + fall);
  vec3 world = low + vec3((a_spot.x - 0.5) * wide * 2.0 + a_spot.y * tall * 0.07, 0.0, a_spot.y * tall);
  float fired = exp(-length(vec2(abs(world.x) - 3.98, world.z - 2.0)) * 0.55);
  v_power = 0.05 + fired * 0.16 * u_fire + u_bolt * 0.22 + u_dawn * 0.1 * exp(-abs(world.x) * 0.5);
  v_power *= 1.0 - u_clear;
  v_spot = a_spot;
  gl_Position = project(world);
}
`;
	const RAIN_FRAGMENT = `${GATE_HEAD}
in float v_power;
in vec2 v_spot;
out vec4 o_colour;
void main() {
  float power = v_power * smoothstep(0.0, 0.5, v_spot.x) * (1.0 - smoothstep(0.5, 1.0, v_spot.x)) * smoothstep(0.0, 0.3, v_spot.y) * (1.0 - smoothstep(0.4, 1.0, v_spot.y));
  o_colour = vec4(vec3(0.72, 0.82, 1.0) * power, 0.0);
}
`;
	const SHAFT_FRAGMENT = `${GATE_HEAD}${GATE_SCENE}${GATE_PAINT}
in vec2 v_screen;
uniform vec4 u_view;
out vec4 o_colour;
void main() {
  vec2 plane = vec2(mix(u_view.x, u_view.y, v_screen.x), mix(u_view.z, u_view.w, v_screen.y) - EYE) / REACH;
  float sum = 0.0;
  float start = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  for (int index = 0; index < 10; index += 1) {
    float y = PLANE - 0.1 - (float(index) + start) * 0.75;
    float ahead = step(0.3, y - u_camera.y);
    float away = max(y - u_camera.y, 0.3);
    vec3 at = vec3(plane.x * away + u_camera.x, y, plane.y * away + u_camera.z);
    float tall = 3.2 + sqrt(max(HALF * HALF - at.x * at.x, 0.0)) + (at.y - PLANE) * 0.2;
    float dusty = 0.45 + 1.1 * noise(vec2(at.x * 0.11 + u_time * 0.013, at.z * 0.09 + at.y * 0.05 - u_time * 0.03));
    sum += ahead * spill(at) * (1.0 - smoothstep(tall - 1.0, tall + 0.9, at.z)) * dusty * exp((at.y - PLANE) * 0.2);
  }
  float rays = 0.62 + 0.66 * noise(vec2(plane.x * 4.0 - plane.y * 0.72, u_time * 0.045));
  float bright = rays * (0.017 * u_dawn + 0.026 * wind());
  vec3 light = pack(GAP * sum * bright * (1.0 - smoothstep(0.0, 0.72, u_clear)) * (1.0 - u_mist));
  o_colour = vec4(light, dot(light, vec3(0.3333)));
}
`;
	const RUSH_FRAGMENT = `${GATE_HEAD}${GATE_SCENE}
in vec2 v_screen;
uniform vec4 u_view;
uniform float u_rush;
uniform sampler2D u_frame;
out vec4 o_colour;
void main() {
  vec2 ahead = vec2(-u_view.x / (u_view.y - u_view.x), (EYE - u_view.z) / (u_view.w - u_view.z));
  float early = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  float shutter = u_rush * mix(0.14, 0.64, smoothstep(0.12, 0.64, length(v_screen - 0.5)));
  vec4 sum = vec4(0.0);
  for (int at = 0; at < 14; at++) {
    float along = (float(at) + early) / 14.0 - 0.5;
    sum += texture(u_frame, mix(ahead, v_screen, 1.0 + along * shutter));
  }
  o_colour = sum / 14.0;
}
`;
	const MIST_FRAGMENT = `${GATE_HEAD}${GATE_SCENE}${GATE_PAINT}
in vec2 v_screen;
uniform vec4 u_view;
uniform float u_thin;
uniform float u_waited;
out vec4 o_colour;
float streamed(vec2 at) {
  float sum = 0.0;
  float power = 0.0;
  for (int layer = 0; layer < 2; layer++) {
    float age = u_time * ${MIST_STREAM.rate.toFixed(3)} + float(layer) * 0.5;
    float share = fract(age);
    float weight = 1.0 - abs(2.0 * share - 1.0);
    vec2 shift = vec2(0.37, 0.61) * floor(age) + float(layer) * 0.29;
    sum += (clouds(at * ${MIST_STREAM.far.toFixed(3)} * exp2(-${MIST_STREAM.octaves.toFixed(3)} * share) + shift) - 0.5) * weight;
    power += weight * weight;
  }
  return clamp(0.5 + sum / sqrt(power), 0.0, 1.0);
}
float poured(vec2 at, float roll, float wisp) {
  vec2 door = vec2(0.0, ${MIST_POUR.door.toFixed(3)});
  float reach = length(at - door) / length(vec2(0.5 * u_size.x / u_size.y, 0.5) - door);
  float held = reach * ${MIST_POUR.reach.toFixed(3)} + smoothstep(0.25, 0.75, roll) * ${MIST_POUR.roll.toFixed(3)} + wisp * ${MIST_POUR.wisp.toFixed(3)};
  return smoothstep(0.0, ${MIST_POUR.edge.toFixed(3)}, u_mist * ${MIST_WHOLE.toFixed(3)} - held);
}
void main() {
  vec2 at = (v_screen - 0.5) * vec2(u_size.x / u_size.y, 1.0);
  float settled = u_thin >= 0.0 ? 1.0 : misted();
  float roll = clouds(at * 0.16 + vec2(u_time * 0.02, -u_time * 0.013));
  float wisp = streamed(at);
  float kept = 1.0 - smoothstep(0.0, 0.5, u_thin * 1.7 - max(roll * 0.6 + wisp * 0.35 - 0.25, 0.0) - length(at) * 0.25);
  vec3 bright = DAWN * (0.5 + 0.7 * exp(-dot(at, at) * 2.4));
  float banks = ${MIST_BANKS.dark.toFixed(3)} + ${MIST_BANKS.gain.toFixed(3)} * smoothstep(${MIST_BANKS.low.toFixed(3)}, ${MIST_BANKS.high.toFixed(3)}, wisp) * (0.6 + roll);
  vec3 light = mix(bright, u_mistColour * (0.86 + (0.4 + ${MIST_STREAM.dawns.toFixed(3)} * (1.0 - exp(-u_waited))) * exp(-dot(at, at) * 2.0)), settled) * mix(0.72 + 0.62 * wisp * (0.6 + roll), banks, settled);
  float alpha = u_thin >= 0.0 ? kept : poured(at, roll, wisp);
  o_colour = shown(light, alpha);
}
`;
	// src/title-gate/frame.ts
	const GATE_EYE = {
		y: -17,
		z: 1.55
	};
	const GATE_WINDOWS = {
		wide: {
			left: -12.6,
			right: 12.6,
			low: -3.1,
			high: 11.075
		},
		tall: {
			left: -5.3,
			right: 5.3,
			low: -7.2,
			high: 15.74
		},
		door: {
			left: -3.75,
			right: 3.75,
			low: -.2,
			high: 7
		},
		passage: {
			left: -3.2,
			right: 3.2,
			low: .1,
			high: 6.4
		}
	};
	const GATE_FRAME = {
		tallBelow: .7,
		near: .2,
		far: 160,
		keystone: 8.88,
		middle: 4.35,
		head: {
			from: .155,
			fades: .08,
			atAspect: 16 / 9
		},
		aside: {
			above: 2.12,
			lowAbove: 1.95,
			lowBelow: 840,
			head: .07
		}
	};
	function gateAside(width, height) {
		const { above, lowAbove, lowBelow } = GATE_FRAME.aside;
		const aspect = width / Math.max(1, height);
		return aspect >= above || aspect >= lowAbove && height <= lowBelow;
	}
	function gateTop(width, height, up) {
		const { keystone, middle, head, aside } = GATE_FRAME;
		const aspect = width / Math.max(1, height);
		const room = gateAside(width, height) ? aside.head : head.from - head.fades * (aspect - head.atAspect);
		return Math.min(GATE_WINDOWS.wide.high, keystone + room * up, middle + up / 2);
	}
	function gateView(width, height, plate) {
		const aspect = width / Math.max(1, height);
		const name = plate ?? (aspect <= GATE_FRAME.tallBelow ? "tall" : "wide");
		const whole = GATE_WINDOWS[name];
		const across = whole.right - whole.left;
		const up = whole.high - whole.low;
		const metre = Math.max(width / across, height / up);
		const halfAcross = width / metre / 2;
		const halfUp = height / metre / 2;
		const high = name === "tall" ? (whole.low + whole.high) / 2 + halfUp : gateTop(width, height, halfUp * 2);
		return {
			name,
			window: {
				left: -halfAcross,
				right: halfAcross,
				low: high - 2 * halfUp,
				high
			}
		};
	}
	function focusedWindow(window, zoom) {
		if (zoom === 1) return window;
		const middle = (window.low + window.high) / 2;
		return {
			left: window.left / zoom,
			right: window.right / zoom,
			low: middle + (window.low - middle) / zoom,
			high: middle + (window.high - middle) / zoom
		};
	}
	function gateLens(window) {
		const { near, far } = GATE_FRAME;
		const reach = -GATE_EYE.y;
		const across = window.right - window.left;
		const up = window.high - window.low;
		const rise = window.high + window.low - 2 * GATE_EYE.z;
		return new Float32Array([
			2 * reach / across,
			0,
			0,
			0,
			-(window.right + window.left) / across,
			-rise / up,
			(far + near) / (far - near),
			1,
			0,
			2 * reach / up,
			0,
			0,
			0,
			0,
			-2 * far * near / (far - near),
			0
		]);
	}
	// src/title-gate/renderer.ts
	const GATE_DRAWN = {
		plateGrid: {
			wide: [420, 238],
			tall: [210, 450]
		},
		leafGrid: [120, 220],
		passageGrid: [50, 12],
		embers: 90,
		sparks: 96,
		currents: 172,
		dust: 260,
		puffs: 70,
		rain: 420,
		slide: 1.4,
		shaftFrom: .02,
		rushFrom: .002,
		frameUnit: 11,
		posts: [-3.98, 3.98],
		post: -1.74,
		depth: [.009, .25],
		bars: {
			low: [
				-1.37,
				1.37,
				.94,
				1.5
			],
			high: [
				-1.37,
				1.37,
				4.65,
				5.21
			]
		},
		barCells: {
			low: [
				0,
				1,
				0,
				.5
			],
			high: [
				0,
				1,
				.5,
				1
			]
		}
	};
	function gateInSight(moment) {
		return moment.mistAlone === null && moment.pose.mist < 1 && moment.pose.clear < 1;
	}
	const PROGRAMS = {
		sky: [FULL_VERTEX, SKY_FRAGMENT],
		beyond: [FULL_VERTEX, BEYOND_FRAGMENT],
		passage: [PASSAGE_VERTEX, PASSAGE_FRAGMENT],
		leaf: [LEAF_VERTEX, LEAF_FRAGMENT],
		bar: [BAR_VERTEX, BAR_FRAGMENT],
		plate: [PLATE_VERTEX, PLATE_FRAGMENT],
		post: [POST_VERTEX, POST_FRAGMENT],
		shaft: [FULL_VERTEX, SHAFT_FRAGMENT],
		flame: [FLAME_VERTEX, FLAME_FRAGMENT],
		mote: [MOTE_VERTEX, MOTE_FRAGMENT],
		rain: [RAIN_VERTEX, RAIN_FRAGMENT],
		rush: [FULL_VERTEX, RUSH_FRAGMENT],
		mist: [FULL_VERTEX, MIST_FRAGMENT]
	};
	const UNITS = {
		u_noise: 0,
		u_plate: 1,
		u_shares: 2,
		u_depth: 3,
		u_sky: 4,
		u_doors: 5,
		u_relief: 6,
		u_bars: 7,
		u_passage: 8,
		u_far: 9,
		u_posts: 10
	};
	function prepareGate(gl) {
		const pending = [
			"sky",
			"beyond",
			"passage",
			"leaf",
			"bar",
			"plate",
			"post",
			"shaft",
			"flame",
			"mote",
			"rain",
			"rush",
			"mist"
		].map((name) => [name, startProgram(gl, PROGRAMS[name][0], PROGRAMS[name][1])]);
		return () => new Map(pending.map(([name, started]) => [name, finishProgram(gl, started)]));
	}
	function bindPictures(kit, pictures) {
		const { gl, programs } = kit;
		const textures = {
			u_noise: noiseTexture(gl),
			u_plate: pictures.plate,
			u_shares: pictures.shares,
			u_depth: pictures.depth,
			u_sky: pictures.sky,
			u_doors: pictures.doors,
			u_relief: pictures.relief,
			u_bars: pictures.bars,
			u_passage: pictures.passage,
			u_far: pictures.far,
			u_posts: pictures.posts
		};
		const samplers = [
			"u_noise",
			"u_plate",
			"u_shares",
			"u_depth",
			"u_sky",
			"u_doors",
			"u_relief",
			"u_bars",
			"u_passage",
			"u_far",
			"u_posts"
		];
		samplers.forEach((name) => {
			gl.activeTexture(gl.TEXTURE0 + UNITS[name]);
			gl.bindTexture(gl.TEXTURE_2D, textures[name].texture);
		});
		programs.forEach((made) => {
			gl.useProgram(made.program);
			samplers.forEach((name) => gl.uniform1i(made.spot(name), UNITS[name]));
		});
	}
	function four(window) {
		return [
			window.left,
			window.right,
			window.low,
			window.high
		];
	}
	function createGateRenderer(gl, pictures, plateName, programs) {
		bindPictures({
			gl,
			programs
		}, pictures);
		const [plateAcross, plateUp] = GATE_DRAWN.plateGrid[plateName];
		const full = gridMesh(gl, 1, 1);
		const plate = gridMesh(gl, plateAcross, plateUp);
		const leaf = gridMesh(gl, GATE_DRAWN.leafGrid[0], GATE_DRAWN.leafGrid[1]);
		const passage = gridMesh(gl, GATE_DRAWN.passageGrid[0], GATE_DRAWN.passageGrid[1]);
		const embers = seedMesh(gl, GATE_DRAWN.embers, 71, false);
		const sparks = seedMesh(gl, GATE_DRAWN.sparks, 151, false);
		const currents = seedMesh(gl, GATE_DRAWN.currents, 571, false);
		const dust = seedMesh(gl, GATE_DRAWN.dust, 402, false);
		const puffs = seedMesh(gl, GATE_DRAWN.puffs, 977, false);
		const rain = seedMesh(gl, GATE_DRAWN.rain, 1311, true);
		const copy = frameCopy(gl, GATE_DRAWN.frameUnit);
		let size = [1, 1];
		let view = gateView(1, 1);
		let frame = view.window;
		let lens = gateLens(frame);
		const begin = (name, moment) => {
			const made = programs.get(name);
			if (made === void 0) throw new Error(`The gate has no ${name} program`);
			const { pose } = moment;
			gl.useProgram(made.program);
			gl.uniformMatrix4fv(made.spot("u_lens"), false, lens);
			gl.uniform3f(made.spot("u_camera"), pose.across, pose.eye, GATE_EYE.z + pose.up);
			gl.uniform4f(made.spot("u_window"), ...four(GATE_WINDOWS[plateName]));
			gl.uniform4f(made.spot("u_doorWindow"), ...four(GATE_WINDOWS.door));
			gl.uniform4f(made.spot("u_passageWindow"), ...four(GATE_WINDOWS.passage));
			gl.uniform1f(made.spot("u_passageEye"), -6);
			gl.uniform4f(made.spot("u_view"), ...four(frame));
			gl.uniform1f(made.spot("u_release"), moment.sinceRelease ?? -1);
			gl.uniform1f(made.spot("u_part"), moment.sincePart ?? -1);
			gl.uniform2f(made.spot("u_size"), size[0], size[1]);
			gl.uniform1f(made.spot("u_time"), moment.time);
			gl.uniform1f(made.spot("u_ring"), pose.ring);
			gl.uniform1f(made.spot("u_angle"), pose.angle);
			gl.uniform1f(made.spot("u_glow"), pose.glow);
			gl.uniform1f(made.spot("u_fill"), moment.fill);
			gl.uniform1f(made.spot("u_flash"), moment.flash);
			gl.uniform1f(made.spot("u_seam"), pose.seam);
			gl.uniform1f(made.spot("u_dawn"), pose.dawn);
			gl.uniform1f(made.spot("u_fire"), moment.fire);
			gl.uniform1f(made.spot("u_bolt"), moment.bolt);
			gl.uniform1f(made.spot("u_clear"), pose.clear);
			gl.uniform1f(made.spot("u_mist"), pose.mist);
			gl.uniform1f(made.spot("u_thin"), moment.mistAlone ?? -1);
			gl.uniform1f(made.spot("u_waited"), Math.max(0, (moment.sincePart ?? 0) - GATE_MOTION.cross.takes.mist));
			gl.uniform3f(made.spot("u_mistColour"), ...moment.mistColour);
			return made;
		};
		const faces = (mesh) => {
			gl.bindVertexArray(mesh.array);
			gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_INT, 0);
		};
		const inDepth = (tested) => {
			if (tested) gl.enable(gl.DEPTH_TEST);
			else gl.disable(gl.DEPTH_TEST);
		};
		const drawDoors = (moment) => {
			const leaves = begin("leaf", moment);
			[-1, 1].forEach((side) => {
				gl.uniform1f(leaves.spot("u_side"), side);
				faces(leaf);
			});
			inDepth(false);
			const bars = begin("bar", moment);
			[{
				side: -1,
				name: "low",
				slide: moment.pose.low
			}, {
				side: 1,
				name: "high",
				slide: moment.pose.high
			}].forEach(({ side, name, slide }) => {
				gl.uniform1f(bars.spot("u_side"), side);
				gl.uniform1f(bars.spot("u_slide"), slide * GATE_DRAWN.slide);
				gl.uniform4fv(bars.spot("u_bar"), GATE_DRAWN.bars[name]);
				gl.uniform4fv(bars.spot("u_barCell"), GATE_DRAWN.barCells[name]);
				faces(full);
			});
			inDepth(true);
		};
		const drawPosts = (name, moment) => {
			const posts = begin(name, moment);
			GATE_DRAWN.posts.forEach((x) => {
				gl.uniform2f(posts.spot("u_post"), x, GATE_DRAWN.post);
				faces(full);
			});
		};
		const drawMotes = (moment, kind, mesh, since) => {
			const motes = begin("mote", moment);
			gl.uniform1i(motes.spot("u_kind"), kind);
			gl.uniform1f(motes.spot("u_since"), since);
			gl.uniform1f(motes.spot("u_scale"), size[0] * -GATE_EYE.y / (frame.right - frame.left));
			gl.bindVertexArray(mesh.array);
			gl.drawArrays(gl.POINTS, 0, mesh.count);
		};
		const drawRush = (moment) => {
			if (moment.pose.rush < GATE_DRAWN.rushFrom) return;
			copy.take();
			const rush = begin("rush", moment);
			gl.uniform1f(rush.spot("u_rush"), moment.pose.rush);
			gl.uniform1i(rush.spot("u_frame"), GATE_DRAWN.frameUnit);
			gl.disable(gl.BLEND);
			faces(full);
			gl.enable(gl.BLEND);
		};
		const drawAir = (moment) => {
			if (moment.pose.dawn > GATE_DRAWN.shaftFrom && moment.pose.clear < 1) {
				begin("shaft", moment);
				faces(full);
			}
			drawPosts("flame", moment);
			drawMotes(moment, 0, embers, 0);
			if (moment.sinceRelease !== null) drawMotes(moment, 3, sparks, moment.sinceRelease);
			drawMotes(moment, 4, currents, moment.sincePart ?? -1);
			if (moment.sinceRelease !== null) drawMotes(moment, 1, dust, moment.sinceRelease);
			if (moment.sincePart !== null) drawMotes(moment, 2, puffs, moment.sincePart);
			begin("rain", moment);
			gl.bindVertexArray(rain.array);
			gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, rain.count);
		};
		gl.disable(gl.CULL_FACE);
		gl.enable(gl.BLEND);
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
		gl.depthFunc(gl.LEQUAL);
		gl.clearColor(0, 0, 0, 0);
		return {
			resize(width, height) {
				size = [width, height];
				view = gateView(width, height, plateName);
				copy.resize(width, height);
				gl.viewport(0, 0, width, height);
			},
			draw(moment) {
				gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
				if (moment.pose.clear >= 1 && moment.pose.mist <= 0) return;
				frame = focusedWindow(view.window, gateFocus(moment.sinceRelease, moment.sincePart));
				lens = gateLens(frame);
				const programFor = (name) => begin(name, moment);
				inDepth(false);
				if (gateInSight(moment)) {
					programFor("sky");
					faces(full);
					programFor("beyond");
					faces(full);
					inDepth(true);
					programFor("passage");
					faces(passage);
					drawDoors(moment);
					const front = programFor("plate");
					gl.uniform2f(front.spot("u_depthRange"), ...GATE_DRAWN.depth);
					faces(plate);
					gl.depthMask(false);
					drawPosts("post", moment);
					drawAir(moment);
					gl.depthMask(true);
					inDepth(false);
					drawRush(moment);
				}
				if (moment.pose.mist > 0) {
					programFor("mist");
					faces(full);
				}
				gl.bindVertexArray(null);
			}
		};
	}
	// src/title-gate/sharpness.ts
	const GATE_SHARPNESS = {
		scales: [
			1,
			.8,
			.64,
			.5
		],
		slowMs: 24,
		slowFrames: 24,
		fastFrames: 150,
		hitch: 3,
		longestMs: 100,
		blend: .08,
		helped: .85,
		tries: 2,
		givesUp: 2
	};
	function createGateSharpness() {
		const last = GATE_SHARPNESS.scales.length - 1;
		let level = 0;
		let sharpest = 0;
		let slow = 0;
		let fast = 0;
		let mean = 0;
		let raised = false;
		let failed = 0;
		let trial = null;
		const go = (next) => {
			const moved = next !== level;
			level = next;
			slow = 0;
			fast = 0;
			return moved;
		};
		const lower = () => {
			if (raised) sharpest = Math.min(last, level + 1);
			raised = false;
			if (trial === null || mean < trial.mean * GATE_SHARPNESS.helped) trial = {
				level,
				mean
			};
			if (level - trial.level < GATE_SHARPNESS.tries && level < last) return go(level + 1);
			const back = trial.level;
			trial = null;
			if (back !== level) failed += 1;
			return go(back);
		};
		const higher = () => {
			trial = null;
			raised = level > sharpest;
			return go(Math.max(sharpest, level - 1));
		};
		return {
			scale: () => GATE_SHARPNESS.scales[level] ?? 1,
			frame(stepMs) {
				const step = Math.min(stepMs, GATE_SHARPNESS.longestMs);
				const late = step > GATE_SHARPNESS.slowMs;
				mean = mean === 0 ? step : mean + (step - mean) * GATE_SHARPNESS.blend;
				slow = late ? slow + 1 : Math.max(0, slow - 1);
				fast = late ? Math.max(0, fast - GATE_SHARPNESS.fastFrames / GATE_SHARPNESS.hitch) : fast + 1;
				if (slow > GATE_SHARPNESS.slowFrames) return failed < GATE_SHARPNESS.givesUp ? lower() : go(level);
				if (fast > GATE_SHARPNESS.fastFrames) return higher();
				return false;
			}
		};
	}
	// src/title-gate/live.ts
	const GATE_LIVE = {
		context: {
			alpha: true,
			antialias: true,
			depth: true,
			premultipliedAlpha: true,
			powerPreference: "high-performance",
			preserveDrawingBuffer: false
		},
		decode: {
			imageOrientation: "flipY",
			premultiplyAlpha: "none",
			colorSpaceConversion: "none"
		}
	};
	async function fetchPicture(url) {
		const answer = await fetch(url);
		if (!answer.ok) throw new Error(`The gate picture ${url} answered ${answer.status}`);
		return answer.blob();
	}
	async function decodePicture(blob, crop) {
		if (crop === null) return createImageBitmap(blob, GATE_LIVE.decode);
		const x = (STORM_SKY.width - crop.width) / 2;
		const y = (STORM_SKY.height - crop.height) / 2;
		try {
			return await createImageBitmap(blob, x, y, crop.width, crop.height, GATE_LIVE.decode);
		} catch {
			return createImageBitmap(blob, GATE_LIVE.decode);
		}
	}
	async function loadGatePictures(urls, fetchBlob, decode, upload) {
		let uploading = Promise.resolve();
		const send = (url, grey, mipped, crop = null) => fetchBlob(url).then((blob) => {
			const sent = uploading.then(async () => {
				const picture = await decode(blob, crop);
				try {
					return upload(picture, grey, mipped);
				} finally {
					picture.close();
				}
			});
			uploading = sent;
			return sent;
		});
		const [plate, shares, depth, sky, far, posts, doors, relief, bars, passage] = await Promise.all([
			send(urls.plate, false, true),
			send(urls.shares, true, false),
			send(urls.depth, false, false),
			send(urls.sky, false, true, GATE_SKY_CROP),
			send(urls.far, false, true),
			send(urls.posts, false, true),
			send(urls.doors, false, true),
			send(urls.relief, true, true),
			send(urls.bars, false, true),
			send(urls.passage, false, true)
		]);
		return {
			plate,
			shares,
			depth,
			sky,
			far,
			posts,
			doors,
			relief,
			bars,
			passage
		};
	}
	function fitGateCanvas(canvas, width, height) {
		if (width < canvas.width) canvas.width = width;
		if (height !== canvas.height) canvas.height = height;
		if (width > canvas.width) canvas.width = width;
	}
	function createGateLive(parts) {
		let player = null;
		let resize = null;
		const waiting = [];
		const apply = (order) => {
			if (player === null || resize === null) {
				waiting.push(order);
				return;
			}
			if (order.kind === "size") resize(order.width, order.height);
			else player.order(order);
		};
		const run = (canvas, renderer, width, height) => {
			let wanted = [width, height];
			let sharpness = createGateSharpness();
			let last = null;
			let changed = true;
			resize = (nextWidth, nextHeight) => {
				if (nextWidth === wanted[0] && nextHeight === wanted[1]) return;
				wanted = [nextWidth, nextHeight];
				sharpness = createGateSharpness();
				changed = true;
			};
			const made = createGatePlayer({
				draw: (moment) => renderer.draw(moment),
				say: parts.say,
				chance: Math.random
			});
			player = made;
			waiting.forEach(apply);
			waiting.length = 0;
			const frame = (at) => {
				const step = last === null ? 0 : at - last;
				last = at;
				if (changed || step > 0 && sharpness.frame(step)) {
					changed = false;
					const scale = sharpness.scale();
					fitGateCanvas(canvas, Math.max(1, Math.round(wanted[0] * scale)), Math.max(1, Math.round(wanted[1] * scale)));
					renderer.resize(canvas.width, canvas.height);
				}
				made.frame(step / 1e3);
				parts.nextFrame(frame);
			};
			parts.nextFrame(frame);
		};
		const start = async (order) => {
			const gl = order.canvas.getContext("webgl2", GATE_LIVE.context);
			if (gl === null) throw new Error("The gate has no WebGL 2");
			order.canvas.addEventListener("webglcontextlost", () => parts.say("failed"));
			const finish = prepareGate(gl);
			const pictures = await loadGatePictures(order.urls, fetchPicture, decodePicture, (picture, grey, mipped) => pictureTexture(gl, picture, grey, mipped));
			run(order.canvas, createGateRenderer(gl, pictures, order.plate, finish()), order.width, order.height);
		};
		return { hear(message) {
			if (message.kind !== "start") {
				apply(message);
				return;
			}
			start(message).catch(() => parts.say("failed"));
		} };
	}
	// src/title-gate/gate-worker.ts
	const live = createGateLive({
		say: (beat) => self.postMessage(beat, {}),
		nextFrame: (draw) => void self.requestAnimationFrame(draw)
	});
	self.addEventListener("message", (event) => live.hear(event.data));
})();
