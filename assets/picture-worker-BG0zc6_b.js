(function() {
	// src/render/pixel-readback.ts
	function straightRows(pixels, width, height, first = "bottom") {
		const out = new Uint8ClampedArray(/* @__PURE__ */ new ArrayBuffer(width * height * 4));
		const rowBytes = width * 4;
		for (let row = 0; row < height; row += 1) {
			const from = (first === "top" ? row : height - 1 - row) * rowBytes;
			const to = row * rowBytes;
			for (let at = 0; at < rowBytes; at += 4) {
				const alpha = pixels[from + at + 3] ?? 0;
				const scale = alpha === 0 ? 0 : 255 / alpha;
				out[to + at] = (pixels[from + at] ?? 0) * scale;
				out[to + at + 1] = (pixels[from + at + 1] ?? 0) * scale;
				out[to + at + 2] = (pixels[from + at + 2] ?? 0) * scale;
				out[to + at + 3] = alpha;
			}
		}
		return out;
	}
	// src/render/picture-lift.ts
	const PICTURE_LIFT = {
		floor: .25,
		strongest: .7,
		solid: 128,
		darkest: 1 / 255,
		red: .2126,
		green: .7152,
		blue: .0722,
		white: 255,
		channels: 4
	};
	function lightAt(rgba, at) {
		return ((rgba[at] ?? 0) * PICTURE_LIFT.red + (rgba[at + 1] ?? 0) * PICTURE_LIFT.green + (rgba[at + 2] ?? 0) * PICTURE_LIFT.blue) / PICTURE_LIFT.white;
	}
	function meanLight(rgba) {
		let total = 0;
		let solid = 0;
		for (let at = 0; at < rgba.length; at += PICTURE_LIFT.channels) {
			if ((rgba[at + 3] ?? 0) < PICTURE_LIFT.solid) continue;
			total += lightAt(rgba, at);
			solid += 1;
		}
		return solid === 0 ? 1 : total / solid;
	}
	function liftDark(rgba) {
		const mean = Math.max(meanLight(rgba), PICTURE_LIFT.darkest);
		if (mean >= PICTURE_LIFT.floor) return rgba;
		const power = Math.max(PICTURE_LIFT.strongest, Math.log(PICTURE_LIFT.floor) / Math.log(mean));
		for (let at = 0; at < rgba.length; at += PICTURE_LIFT.channels) {
			const scale = Math.max(lightAt(rgba, at), PICTURE_LIFT.darkest) ** (power - 1);
			rgba[at] = (rgba[at] ?? 0) * scale;
			rgba[at + 1] = (rgba[at + 1] ?? 0) * scale;
			rgba[at + 2] = (rgba[at + 2] ?? 0) * scale;
		}
		return rgba;
	}
	function pictureRows(pixels, width, height, first = "bottom") {
		return liftDark(straightRows(pixels, width, height, first));
	}
	// src/render/png.ts
	const PNG = {
		signature: [
			137,
			80,
			78,
			71,
			13,
			10,
			26,
			10
		],
		bitDepth: 8,
		colourType: 6,
		channels: 4,
		headerBytes: 13,
		lengthBytes: 4,
		typeBytes: 4,
		crcBytes: 4,
		noFilter: 0,
		crcPolynomial: 3988292384,
		byteValues: 256,
		bitsPerByte: 8,
		mimeType: "image/png"
	};
	function crcTable() {
		const table = new Uint32Array(PNG.byteValues);
		for (let value = 0; value < PNG.byteValues; value += 1) {
			let crc = value;
			for (let bit = 0; bit < PNG.bitsPerByte; bit += 1) crc = (crc & 1) === 1 ? PNG.crcPolynomial ^ crc >>> 1 : crc >>> 1;
			table[value] = crc >>> 0;
		}
		return table;
	}
	const CRC_TABLE = crcTable();
	function crc32(bytes, from = 0, to = bytes.length) {
		let crc = 4294967295;
		for (let at = from; at < to; at += 1) crc = (CRC_TABLE[(crc ^ (bytes[at] ?? 0)) & 255] ?? 0) ^ crc >>> 8;
		return (crc ^ 4294967295) >>> 0;
	}
	function chunk(type, data) {
		const bytes = new Uint8Array(PNG.lengthBytes + PNG.typeBytes + data.length + PNG.crcBytes);
		const view = new DataView(bytes.buffer);
		view.setUint32(0, data.length);
		for (let at = 0; at < PNG.typeBytes; at += 1) bytes[PNG.lengthBytes + at] = type.charCodeAt(at);
		bytes.set(data, PNG.lengthBytes + PNG.typeBytes);
		const end = PNG.lengthBytes + PNG.typeBytes + data.length;
		view.setUint32(end, crc32(bytes, PNG.lengthBytes, end));
		return bytes;
	}
	function header(width, height) {
		const data = new Uint8Array(PNG.headerBytes);
		const view = new DataView(data.buffer);
		view.setUint32(0, width);
		view.setUint32(PNG.lengthBytes, height);
		data[PNG.lengthBytes * 2] = PNG.bitDepth;
		data[PNG.lengthBytes * 2 + 1] = PNG.colourType;
		return data;
	}
	function scanlines(rgba, width, height) {
		const rowBytes = width * PNG.channels;
		const out = new Uint8Array(height * (rowBytes + 1));
		for (let row = 0; row < height; row += 1) {
			const at = row * (rowBytes + 1);
			out[at] = PNG.noFilter;
			out.set(rgba.subarray(row * rowBytes, (row + 1) * rowBytes), at + 1);
		}
		return out;
	}
	async function deflate(data) {
		const stream = new Blob([data]).stream().pipeThrough(new CompressionStream("deflate"));
		return new Uint8Array(await new Response(stream).arrayBuffer());
	}
	async function encodePng(rgba, width, height) {
		const compressed = await deflate(scanlines(rgba, width, height));
		return new Blob([
			new Uint8Array(PNG.signature),
			chunk("IHDR", header(width, height)),
			chunk("IDAT", compressed),
			chunk("IEND", /* @__PURE__ */ new Uint8Array(0))
		], { type: PNG.mimeType });
	}
	// src/render/picture-worker.ts
	function isWorkerScope(value) {
		if (typeof value !== "object" || value === null) return false;
		return typeof Reflect.get(value, "postMessage") === "function" && typeof Reflect.get(value, "addEventListener") === "function" && Reflect.get(value, "document") === void 0;
	}
	function isPictureRequest(value) {
		if (typeof value !== "object" || value === null) return false;
		return typeof Reflect.get(value, "id") === "number" && typeof Reflect.get(value, "bitmap") === "object" && Reflect.get(value, "bitmap") !== null;
	}
	function bitmapReader() {
		let gl = null;
		return (bitmap) => {
			gl ??= new OffscreenCanvas(1, 1).getContext("webgl2");
			if (gl === null) throw new Error("no WebGL2 in the picture worker");
			const { width, height } = bitmap;
			const texture = gl.createTexture();
			const framebuffer = gl.createFramebuffer();
			gl.bindTexture(gl.TEXTURE_2D, texture);
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bitmap);
			gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
			gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
			const pixels = new Uint8Array(width * height * 4);
			gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
			const error = gl.getError();
			gl.deleteFramebuffer(framebuffer);
			gl.deleteTexture(texture);
			if (error !== gl.NO_ERROR) throw new Error(`the picture worker could not read a bitmap: ${error}`);
			return {
				pixels,
				width,
				height
			};
		};
	}
	async function answerPicture(payload, read) {
		if (!isPictureRequest(payload)) return null;
		const { id, bitmap } = payload;
		try {
			const { pixels, width, height } = read(bitmap);
			return {
				id,
				ok: true,
				png: await encodePng(pictureRows(pixels, width, height, "top"), width, height)
			};
		} catch (error) {
			return {
				id,
				ok: false,
				error: String(error)
			};
		} finally {
			bitmap.close();
		}
	}
	function attachPictureWorker(scope = globalThis) {
		if (!isWorkerScope(scope)) return false;
		const read = bitmapReader();
		const answer = async (payload) => {
			const reply = await answerPicture(payload, read);
			if (reply !== null) scope.postMessage(reply, []);
		};
		scope.addEventListener("message", (event) => {
			answer(event.data);
		});
		return true;
	}
	attachPictureWorker();
})();
