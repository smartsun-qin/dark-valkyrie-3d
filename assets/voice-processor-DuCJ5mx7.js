(function() {
	// src/hideout/voice-encode.ts
	const VOICE_WIRE = {
		rate: 16e3,
		packet: 640
	};
	const FILTER = {
		passband: .45,
		lobes: 8
	};
	function sharedFactor(a, b) {
		return b === 0 ? a : sharedFactor(b, a % b);
	}
	function filterFor(rate) {
		const shared = sharedFactor(rate, VOICE_WIRE.rate);
		const from = rate / shared;
		const to = VOICE_WIRE.rate / shared;
		const cutoff = 2 * FILTER.passband * Math.min(from, to) / from;
		const half = Math.ceil(FILTER.lobes * Math.max(from, to) / to);
		const taps = half * 2;
		const weights = new Float32Array(taps * to);
		for (let phase = 0; phase < to; phase += 1) {
			let total = 0;
			for (let tap = 0; tap < taps; tap += 1) {
				const away = tap - half + 1 - phase / to;
				const turn = Math.PI * cutoff * away;
				const weight = (away === 0 ? 1 : Math.sin(turn) / turn) * (.5 + .5 * Math.cos(Math.PI * away / half));
				weights[phase * taps + tap] = weight;
				total += weight;
			}
			for (let tap = 0; tap < taps; tap += 1) weights[phase * taps + tap] = (weights[phase * taps + tap] ?? 0) / total;
		}
		return {
			from,
			to,
			half,
			taps,
			weights
		};
	}
	function companded(sample) {
		return (sample < 0 ? 128 : 0) + Math.round(127 * Math.log1p(255 * Math.min(1, Math.abs(sample))) / Math.log(256));
	}
	function createVoiceEncoder(contextRate, send) {
		const rate = Math.round(contextRate);
		const packet = new Uint8Array(VOICE_WIRE.packet);
		let filled = 0;
		const put = (sample) => {
			packet[filled] = companded(sample);
			filled += 1;
			if (filled < packet.length) return;
			filled = 0;
			send(packet);
		};
		if (rate === VOICE_WIRE.rate) return { push(block) {
			for (const sample of block) put(sample);
		} };
		const { from, to, half, taps, weights } = filterFor(rate);
		const recent = new Float32Array(taps);
		let cursor = 0;
		let wait = half + 1;
		let phase = 0;
		const mixed = () => {
			let sum = 0;
			for (let tap = 0; tap < taps; tap += 1) sum += (recent[(cursor + tap) % taps] ?? 0) * (weights[phase * taps + tap] ?? 0);
			return sum;
		};
		return { push(block) {
			for (const sample of block) {
				recent[cursor] = sample;
				cursor = (cursor + 1) % taps;
				wait -= 1;
				while (wait === 0) {
					put(mixed());
					phase += from;
					wait = Math.floor(phase / to);
					phase %= to;
				}
			}
		} };
	}
	// src/hideout/voice-processor.ts
	var VoiceProcessor = class extends AudioWorkletProcessor {
		encoder = createVoiceEncoder(sampleRate, (packet) => this.port.postMessage(packet, []));
		process(inputs) {
			const input = inputs[0]?.[0];
			if (input !== void 0) this.encoder.push(input);
			return true;
		}
	};
	registerProcessor("voice-capture", VoiceProcessor);
})();
