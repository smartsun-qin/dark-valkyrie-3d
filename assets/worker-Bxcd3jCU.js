(function() {
	// src/three-kit/bounce-light/occlusion.ts
	const BOUNCE_OCCLUSION = {
		blockCell: 32,
		blockInset: .05,
		rayMargin: .002,
		epsilon: 1e-8,
		stride: 6,
		hashOffset: 32768,
		hashStride: 65536
	};
	function cellHash(x, z) {
		return (x + BOUNCE_OCCLUSION.hashOffset) * BOUNCE_OCCLUSION.hashStride + (z + BOUNCE_OCCLUSION.hashOffset);
	}
	function buildBlockerGrid(blockers) {
		const lists = /* @__PURE__ */ new Map();
		const size = BOUNCE_OCCLUSION.blockCell;
		for (const box of blockers) {
			if (box.maxX <= box.minX || box.maxY <= box.minY || box.maxZ <= box.minZ) continue;
			const x0 = Math.floor(box.minX / size);
			const x1 = Math.floor(box.maxX / size);
			const z0 = Math.floor(box.minZ / size);
			const z1 = Math.floor(box.maxZ / size);
			for (let z = z0; z <= z1; z += 1) for (let x = x0; x <= x1; x += 1) {
				const key = cellHash(x, z);
				const list = lists.get(key);
				if (list !== void 0) list.push(box.minX, box.maxX, box.minY, box.maxY, box.minZ, box.maxZ);
				else lists.set(key, [
					box.minX,
					box.maxX,
					box.minY,
					box.maxY,
					box.minZ,
					box.maxZ
				]);
			}
		}
		const packed = /* @__PURE__ */ new Map();
		for (const [key, values] of lists) packed.set(key, Float32Array.from(values));
		return packed;
	}
	function isInsideBlocker(grid, x, y, z) {
		const arr = grid.get(cellHash(Math.floor(x / BOUNCE_OCCLUSION.blockCell), Math.floor(z / BOUNCE_OCCLUSION.blockCell)));
		if (arr === void 0) return false;
		const inset = BOUNCE_OCCLUSION.blockInset;
		for (let i = 0; i < arr.length; i += BOUNCE_OCCLUSION.stride) {
			const minX = arr[i] ?? 0;
			const maxX = arr[i + 1] ?? 0;
			const minY = arr[i + 2] ?? 0;
			const maxY = arr[i + 3] ?? 0;
			const minZ = arr[i + 4] ?? 0;
			const maxZ = arr[i + 5] ?? 0;
			if (x > minX + inset && x < maxX - inset && y > minY + inset && y < maxY - inset && z > minZ + inset && z < maxZ - inset) return true;
		}
		return false;
	}
	function segmentHitsBox(ax, ay, az, bx, by, bz, minX, maxX, minY, maxY, minZ, maxZ) {
		if (ay <= minY && by <= minY || ay >= maxY && by >= maxY) return false;
		if (ax <= minX && bx <= minX || ax >= maxX && bx >= maxX) return false;
		if (az <= minZ && bz <= minZ || az >= maxZ && bz >= maxZ) return false;
		const dx = bx - ax;
		const dy = by - ay;
		const dz = bz - az;
		let t0 = BOUNCE_OCCLUSION.rayMargin;
		let t1 = 1 - BOUNCE_OCCLUSION.rayMargin;
		if (Math.abs(dx) < BOUNCE_OCCLUSION.epsilon) {
			if (ax <= minX || ax >= maxX) return false;
		} else {
			let s0 = (minX - ax) / dx;
			let s1 = (maxX - ax) / dx;
			if (s0 > s1) {
				const swap = s0;
				s0 = s1;
				s1 = swap;
			}
			if (s0 > t0) t0 = s0;
			if (s1 < t1) t1 = s1;
			if (t0 >= t1) return false;
		}
		if (Math.abs(dz) < BOUNCE_OCCLUSION.epsilon) {
			if (az <= minZ || az >= maxZ) return false;
		} else {
			let s0 = (minZ - az) / dz;
			let s1 = (maxZ - az) / dz;
			if (s0 > s1) {
				const swap = s0;
				s0 = s1;
				s1 = swap;
			}
			if (s0 > t0) t0 = s0;
			if (s1 < t1) t1 = s1;
			if (t0 >= t1) return false;
		}
		if (Math.abs(dy) < BOUNCE_OCCLUSION.epsilon) {
			if (ay <= minY || ay >= maxY) return false;
		} else {
			let s0 = (minY - ay) / dy;
			let s1 = (maxY - ay) / dy;
			if (s0 > s1) {
				const swap = s0;
				s0 = s1;
				s1 = swap;
			}
			if (s0 > t0) t0 = s0;
			if (s1 < t1) t1 = s1;
			if (t0 >= t1) return false;
		}
		return true;
	}
	function segmentVisible(grid, ax, ay, az, bx, by, bz) {
		const size = BOUNCE_OCCLUSION.blockCell;
		const x0 = Math.floor(Math.min(ax, bx) / size);
		const x1 = Math.floor(Math.max(ax, bx) / size);
		const z0 = Math.floor(Math.min(az, bz) / size);
		const z1 = Math.floor(Math.max(az, bz) / size);
		for (let z = z0; z <= z1; z += 1) for (let x = x0; x <= x1; x += 1) {
			const arr = grid.get(cellHash(x, z));
			if (arr === void 0) continue;
			for (let i = 0; i < arr.length; i += BOUNCE_OCCLUSION.stride) if (segmentHitsBox(ax, ay, az, bx, by, bz, arr[i] ?? 0, arr[i + 1] ?? 0, arr[i + 2] ?? 0, arr[i + 3] ?? 0, arr[i + 4] ?? 0, arr[i + 5] ?? 0)) return false;
		}
		return true;
	}
	function raycastBlocker(grid, ox, oy, oz, dx, dy, dz, maxDist, minDist) {
		const len = Math.hypot(dx, dy, dz);
		if (len < BOUNCE_OCCLUSION.epsilon || maxDist <= minDist) return null;
		const ndx = dx / len;
		const ndy = dy / len;
		const ndz = dz / len;
		const ex = ox + ndx * maxDist;
		const ez = oz + ndz * maxDist;
		const size = BOUNCE_OCCLUSION.blockCell;
		const x0 = Math.floor(Math.min(ox, ex) / size);
		const x1 = Math.floor(Math.max(ox, ex) / size);
		const z0 = Math.floor(Math.min(oz, ez) / size);
		const z1 = Math.floor(Math.max(oz, ez) / size);
		let bestDist = maxDist;
		let bestNx = -ndx;
		let bestNy = -ndy;
		let bestNz = -ndz;
		let bestMinY = 0;
		let bestMaxY = 0;
		let found = false;
		for (let z = z0; z <= z1; z += 1) for (let x = x0; x <= x1; x += 1) {
			const arr = grid.get(cellHash(x, z));
			if (arr === void 0) continue;
			for (let i = 0; i < arr.length; i += BOUNCE_OCCLUSION.stride) {
				const minX = arr[i] ?? 0;
				const maxX = arr[i + 1] ?? 0;
				const minY = arr[i + 2] ?? 0;
				const maxY = arr[i + 3] ?? 0;
				const minZ = arr[i + 4] ?? 0;
				const maxZ = arr[i + 5] ?? 0;
				let tMin = minDist;
				let tMax = bestDist;
				let hitAxis = 0;
				if (Math.abs(ndx) < BOUNCE_OCCLUSION.epsilon) {
					if (ox <= minX || ox >= maxX) continue;
				} else {
					let s0 = (minX - ox) / ndx;
					let s1 = (maxX - ox) / ndx;
					if (s0 > s1) {
						const swap = s0;
						s0 = s1;
						s1 = swap;
					}
					if (s0 > tMin) {
						tMin = s0;
						hitAxis = 1;
					}
					if (s1 < tMax) tMax = s1;
					if (tMin >= tMax) continue;
				}
				if (Math.abs(ndy) < BOUNCE_OCCLUSION.epsilon) {
					if (oy <= minY || oy >= maxY) continue;
				} else {
					let s0 = (minY - oy) / ndy;
					let s1 = (maxY - oy) / ndy;
					if (s0 > s1) {
						const swap = s0;
						s0 = s1;
						s1 = swap;
					}
					if (s0 > tMin) {
						tMin = s0;
						hitAxis = 2;
					}
					if (s1 < tMax) tMax = s1;
					if (tMin >= tMax) continue;
				}
				if (Math.abs(ndz) < BOUNCE_OCCLUSION.epsilon) {
					if (oz <= minZ || oz >= maxZ) continue;
				} else {
					let s0 = (minZ - oz) / ndz;
					let s1 = (maxZ - oz) / ndz;
					if (s0 > s1) {
						const swap = s0;
						s0 = s1;
						s1 = swap;
					}
					if (s0 > tMin) {
						tMin = s0;
						hitAxis = 3;
					}
					if (s1 < tMax) tMax = s1;
					if (tMin >= tMax) continue;
				}
				if (hitAxis > 0 && tMin < bestDist) {
					bestDist = tMin;
					bestNx = hitAxis === 1 ? ndx > 0 ? -1 : 1 : 0;
					bestNy = hitAxis === 2 ? ndy > 0 ? -1 : 1 : 0;
					bestNz = hitAxis === 3 ? ndz > 0 ? -1 : 1 : 0;
					bestMinY = minY;
					bestMaxY = maxY;
					found = true;
				}
			}
		}
		return found ? {
			dist: bestDist,
			nx: bestNx,
			ny: bestNy,
			nz: bestNz,
			minY: bestMinY,
			maxY: bestMaxY
		} : null;
	}
	// src/three-kit/bounce-light/bounce-patches.ts
	const BOUNCE_PATCHES = {
		floorOutsets: [2.8, 7.2],
		floorLift: .12,
		floorArea: 14,
		floorAlbedo: .36,
		wallOutset: .22,
		wallBackOffset: .34,
		wallDrop: 1,
		wallArea: 7.5,
		wallAlbedo: .42,
		oppositeReach: 38,
		oppositeMinDist: 2.5,
		oppositeArea: 16,
		pointWallReach: 14,
		pointWallMinDist: .5,
		pointFloorArea: 10,
		pointWallArea: 6,
		bounceReach: 28,
		softening: 2.5,
		minFloorGap: .2,
		minWallHeight: .5,
		wallTopMargin: .5,
		minIncidentDist: .5,
		upDotCutoff: .7,
		verticalLineThreshold: .7,
		verticalWallAreaScale: .65,
		rectWallLift: .6
	};
	const CARDINALS = [
		[1, 0],
		[-1, 0],
		[0, 1],
		[0, -1]
	];
	function sampleGroundHeight(ground, x, z) {
		if (ground === null || ground.cols <= 0 || ground.rows <= 0 || ground.spanX <= 0 || ground.spanZ <= 0) return 0;
		const u = Math.min(1, Math.max(0, (x - ground.minX) / ground.spanX));
		const v = Math.min(1, Math.max(0, (z - ground.minZ) / ground.spanZ));
		const gx = u * (ground.cols - 1);
		const gz = v * (ground.rows - 1);
		const x0 = Math.min(ground.cols - 1, Math.floor(gx));
		const z0 = Math.min(ground.rows - 1, Math.floor(gz));
		const x1 = Math.min(ground.cols - 1, x0 + 1);
		const z1 = Math.min(ground.rows - 1, z0 + 1);
		const fx = gx - x0;
		const fz = gz - z0;
		const h00 = ground.heights[z0 * ground.cols + x0] ?? 0;
		const h10 = ground.heights[z0 * ground.cols + x1] ?? 0;
		const h01 = ground.heights[z1 * ground.cols + x0] ?? 0;
		const h11 = ground.heights[z1 * ground.cols + x1] ?? 0;
		return (h00 * (1 - fx) + h10 * fx) * (1 - fz) + (h01 * (1 - fx) + h11 * fx) * fz;
	}
	function lightCenter(light) {
		let center;
		switch (light.kind) {
			case "point":
				center = light.position;
				break;
			case "line":
				center = [
					(light.start[0] + light.end[0]) * .5,
					(light.start[1] + light.end[1]) * .5,
					(light.start[2] + light.end[2]) * .5
				];
				break;
			case "rect": center = light.center;
		}
		return center;
	}
	function isVerticalLine(light) {
		if (light.kind !== "line") return false;
		const dx = light.end[0] - light.start[0];
		const dy = light.end[1] - light.start[1];
		const dz = light.end[2] - light.start[2];
		const len = Math.hypot(dx, dy, dz);
		return len > 1e-5 && Math.abs(dy) / len >= BOUNCE_PATCHES.verticalLineThreshold;
	}
	function normalized$1(v) {
		const len = Math.hypot(v[0], v[1], v[2]);
		return len > 1e-5 ? [
			v[0] / len,
			v[1] / len,
			v[2] / len
		] : [
			0,
			1,
			0
		];
	}
	function generateBouncePatches(lights, blockersGrid, ground = null, options) {
		const patches = [];
		const floorOutsets = options?.floorOutsets ?? BOUNCE_PATCHES.floorOutsets;
		const floorLift = options?.floorLift ?? BOUNCE_PATCHES.floorLift;
		const floorArea = options?.floorArea ?? BOUNCE_PATCHES.floorArea;
		const floorAlbedo = options?.floorAlbedo ?? BOUNCE_PATCHES.floorAlbedo;
		const wallBackOffset = options?.wallBackOffset ?? BOUNCE_PATCHES.wallBackOffset;
		const wallDrop = options?.wallDrop ?? BOUNCE_PATCHES.wallDrop;
		const wallArea = options?.wallArea ?? BOUNCE_PATCHES.wallArea;
		const wallAlbedo = options?.wallAlbedo ?? BOUNCE_PATCHES.wallAlbedo;
		const oppositeReach = options?.oppositeReach ?? BOUNCE_PATCHES.oppositeReach;
		const oppositeMinDist = options?.oppositeMinDist ?? BOUNCE_PATCHES.oppositeMinDist;
		const oppositeArea = options?.oppositeArea ?? BOUNCE_PATCHES.oppositeArea;
		const pointWallReach = options?.pointWallReach ?? BOUNCE_PATCHES.pointWallReach;
		const pointFloorArea = options?.pointFloorArea ?? BOUNCE_PATCHES.pointFloorArea;
		const pointWallArea = options?.pointWallArea ?? BOUNCE_PATCHES.pointWallArea;
		const bounceReach = options?.bounceReach ?? BOUNCE_PATCHES.bounceReach;
		const softening = options?.softening ?? BOUNCE_PATCHES.softening;
		const r0Sq = softening * softening;
		for (const light of lights) {
			if (light.power <= 0 || light.reach <= 0) continue;
			const [cx, cy, cz] = lightCenter(light);
			const localReach = Math.min(bounceReach, light.reach);
			if (light.facing !== void 0) {
				const [nx, ny, nz] = normalized$1(light.facing.normal);
				if (ny >= BOUNCE_PATCHES.upDotCutoff) {
					const probeY = cy + BOUNCE_PATCHES.rectWallLift;
					const maxWallDist = Math.min(pointWallReach, light.reach);
					for (const [dx, dz] of CARDINALS) {
						const hit = raycastBlocker(blockersGrid, cx, probeY, cz, dx, 0, dz, maxWallDist, BOUNCE_PATCHES.pointWallMinDist);
						if (hit === null) continue;
						const hitX = cx + dx * hit.dist + hit.nx * BOUNCE_PATCHES.wallOutset;
						const hitZ = cz + dz * hit.dist + hit.nz * BOUNCE_PATCHES.wallOutset;
						const hitY = Math.min(hit.maxY - BOUNCE_PATCHES.wallTopMargin, Math.max(hit.minY + BOUNCE_PATCHES.minWallHeight, probeY));
						if (hitY <= hit.minY || isInsideBlocker(blockersGrid, hitX, hitY, hitZ)) continue;
						const incident = light.power / (hit.dist * hit.dist + r0Sq);
						patches.push({
							kind: "wall",
							position: [
								hitX,
								hitY,
								hitZ
							],
							normal: [
								hit.nx,
								0,
								hit.nz
							],
							color: light.color,
							incident,
							area: pointWallArea,
							albedo: wallAlbedo,
							reach: localReach
						});
					}
					continue;
				}
				const horizLen = Math.hypot(nx, nz);
				if (ny <= -BOUNCE_PATCHES.upDotCutoff || horizLen < 1e-4) {
					const downSpotY = sampleGroundHeight(ground, cx, cz) + floorLift;
					if (cy > downSpotY + BOUNCE_PATCHES.minFloorGap && !isInsideBlocker(blockersGrid, cx, downSpotY, cz) && segmentVisible(blockersGrid, cx, downSpotY, cz, cx, cy, cz)) {
						const dy = cy - downSpotY;
						const incident = light.power / (dy * dy + r0Sq);
						patches.push({
							kind: "floor",
							position: [
								cx,
								downSpotY,
								cz
							],
							normal: [
								0,
								1,
								0
							],
							color: light.color,
							incident,
							area: pointFloorArea,
							albedo: floorAlbedo,
							reach: localReach
						});
					}
					continue;
				}
				const hnx = nx / horizLen;
				const hnz = nz / horizLen;
				const vertical = isVerticalLine(light);
				if (!vertical) for (const outset of floorOutsets) {
					const spotX = cx + hnx * outset;
					const spotZ = cz + hnz * outset;
					const spotY = sampleGroundHeight(ground, spotX, spotZ) + floorLift;
					if (cy <= spotY + BOUNCE_PATCHES.minFloorGap) continue;
					if (isInsideBlocker(blockersGrid, spotX, spotY, spotZ)) continue;
					if (!segmentVisible(blockersGrid, spotX, spotY, spotZ, cx, cy, cz)) continue;
					const dx = cx - spotX;
					const dy = cy - spotY;
					const dz = cz - spotZ;
					const d2 = dx * dx + dy * dy + dz * dz;
					const incident = light.power * (dy / Math.max(BOUNCE_PATCHES.minIncidentDist, Math.sqrt(d2))) / (d2 + r0Sq);
					patches.push({
						kind: "floor",
						position: [
							spotX,
							spotY,
							spotZ
						],
						normal: [
							0,
							1,
							0
						],
						color: light.color,
						incident,
						area: floorArea,
						albedo: floorAlbedo,
						reach: localReach
					});
				}
				const wallSpotX = cx - hnx * wallBackOffset;
				const wallSpotZ = cz - hnz * wallBackOffset;
				const baseFloorY = sampleGroundHeight(ground, wallSpotX, wallSpotZ);
				const wallY = vertical ? cy : Math.max(baseFloorY + 1, cy - wallDrop);
				if (!isInsideBlocker(blockersGrid, wallSpotX, wallY, wallSpotZ)) {
					const dropUsed = cy - wallY;
					const wallD2 = dropUsed * dropUsed + wallBackOffset * wallBackOffset;
					const area = vertical ? wallArea * BOUNCE_PATCHES.verticalWallAreaScale : wallArea;
					patches.push({
						kind: "wall",
						position: [
							wallSpotX,
							wallY,
							wallSpotZ
						],
						normal: [
							hnx,
							0,
							hnz
						],
						color: light.color,
						incident: light.power / (wallD2 + r0Sq),
						area,
						albedo: wallAlbedo,
						reach: localReach
					});
				}
				if (!vertical) {
					const hit = raycastBlocker(blockersGrid, cx, cy, cz, hnx, 0, hnz, Math.min(oppositeReach, light.reach), oppositeMinDist);
					if (hit !== null) {
						const hitX = cx + hnx * hit.dist + hit.nx * BOUNCE_PATCHES.wallOutset;
						const hitZ = cz + hnz * hit.dist + hit.nz * BOUNCE_PATCHES.wallOutset;
						const hitY = Math.min(hit.maxY - BOUNCE_PATCHES.wallTopMargin, cy);
						if (hitY > hit.minY + BOUNCE_PATCHES.minWallHeight && !isInsideBlocker(blockersGrid, hitX, hitY, hitZ)) patches.push({
							kind: "wall",
							position: [
								hitX,
								hitY,
								hitZ
							],
							normal: [
								hit.nx,
								0,
								hit.nz
							],
							color: light.color,
							incident: light.power / (hit.dist * hit.dist + r0Sq),
							area: oppositeArea,
							albedo: wallAlbedo,
							reach: localReach
						});
					}
				}
				continue;
			}
			const spotY = sampleGroundHeight(ground, cx, cz) + floorLift;
			if (cy > spotY + BOUNCE_PATCHES.minFloorGap && !isInsideBlocker(blockersGrid, cx, spotY, cz) && segmentVisible(blockersGrid, cx, spotY, cz, cx, cy, cz)) {
				const dy = cy - spotY;
				const d2 = dy * dy;
				const incident = light.power / (d2 + r0Sq);
				patches.push({
					kind: "floor",
					position: [
						cx,
						spotY,
						cz
					],
					normal: [
						0,
						1,
						0
					],
					color: light.color,
					incident,
					area: pointFloorArea,
					albedo: floorAlbedo,
					reach: localReach
				});
			}
			const maxWallDist = Math.min(pointWallReach, light.reach);
			for (const [dx, dz] of CARDINALS) {
				const hit = raycastBlocker(blockersGrid, cx, cy, cz, dx, 0, dz, maxWallDist, BOUNCE_PATCHES.pointWallMinDist);
				if (hit === null) continue;
				const hitX = cx + dx * hit.dist + hit.nx * BOUNCE_PATCHES.wallOutset;
				const hitZ = cz + dz * hit.dist + hit.nz * BOUNCE_PATCHES.wallOutset;
				const hitY = Math.min(hit.maxY - BOUNCE_PATCHES.wallTopMargin, Math.max(hit.minY + BOUNCE_PATCHES.minWallHeight, cy));
				if (hitY <= hit.minY || isInsideBlocker(blockersGrid, hitX, hitY, hitZ)) continue;
				const incident = light.power / (hit.dist * hit.dist + r0Sq);
				patches.push({
					kind: "wall",
					position: [
						hitX,
						hitY,
						hitZ
					],
					normal: [
						hit.nx,
						0,
						hit.nz
					],
					color: light.color,
					incident,
					area: pointWallArea,
					albedo: wallAlbedo,
					reach: localReach
				});
			}
		}
		return patches;
	}
	// src/three-kit/bounce-light/pack.ts
	const BOUNCE_PACK = {
		minInnerCells: 4,
		minDirInnerCells: 2,
		innerStepDown: 2,
		pagePresentByte: 255,
		dirNeutralByte: 128,
		dirByteScale: 127,
		groundTexelBytes: 2,
		maxPageTableDim: 1024,
		maxAtlasDim: 255
	};
	function encodeIrrad(value, maxIrradiance) {
		if (maxIrradiance <= 0) return 0;
		return Math.round(Math.sqrt(Math.max(0, Math.min(1, value / maxIrradiance))) * 255);
	}
	function encodeDir(value) {
		return Math.round(Math.max(-1, Math.min(1, value)) * BOUNCE_PACK.dirByteScale + BOUNCE_PACK.dirNeutralByte);
	}
	function chooseAtlasResolution(pageCount, pageTableBytes, groundBytes, config) {
		let inner = config.innerCells;
		let dirInner = config.dirInnerCells;
		const layers = config.heights.length;
		const cols = Math.max(1, Math.ceil(Math.sqrt(pageCount)));
		const rows = Math.max(1, Math.ceil(pageCount / cols));
		const bytes = (ic, dc) => pageTableBytes + groundBytes + (cols * (ic + 1) * rows * (ic + 1) + cols * (dc + 1) * rows * (dc + 1)) * layers * 4;
		while (inner > BOUNCE_PACK.minInnerCells && bytes(inner, dirInner) > config.maxMemoryBytes) {
			inner = Math.max(BOUNCE_PACK.minInnerCells, inner - BOUNCE_PACK.innerStepDown);
			dirInner = Math.max(BOUNCE_PACK.minDirInnerCells, Math.floor(inner / 2));
		}
		return {
			innerCells: inner,
			dirInnerCells: dirInner
		};
	}
	function samplePageFloat(src, stride, layer, u, v, out) {
		const x = u * (stride - 1);
		const z = v * (stride - 1);
		const x0 = Math.floor(x);
		const z0 = Math.floor(z);
		const x1 = Math.min(stride - 1, x0 + 1);
		const z1 = Math.min(stride - 1, z0 + 1);
		const fx = x - x0;
		const fz = z - z0;
		const base = layer * stride * stride;
		const i00 = (base + z0 * stride + x0) * 4;
		const i10 = (base + z0 * stride + x1) * 4;
		const i01 = (base + z1 * stride + x0) * 4;
		const i11 = (base + z1 * stride + x1) * 4;
		const w00 = (1 - fx) * (1 - fz);
		const w10 = fx * (1 - fz);
		const w01 = (1 - fx) * fz;
		const w11 = fx * fz;
		for (let c = 0; c < 4; c += 1) out[c] = (src[i00 + c] ?? 0) * w00 + (src[i10 + c] ?? 0) * w10 + (src[i01 + c] ?? 0) * w01 + (src[i11 + c] ?? 0) * w11;
	}
	function packLayerVolume(pages, pick, srcStride, outInner, atlasCols, atlasRows, layerCount, encodeRgb, fillDefault) {
		const outStride = outInner + 1;
		const w = atlasCols * outStride;
		const h = atlasRows * outStride;
		const data = new Uint8Array(w * h * layerCount * 4);
		if (fillDefault !== 0) for (let i = 0; i < data.length; i += 4) {
			data[i] = fillDefault;
			data[i + 1] = fillDefault;
			data[i + 2] = fillDefault;
		}
		const tmp = [
			0,
			0,
			0,
			0
		];
		for (let slot = 0; slot < pages.length; slot += 1) {
			const page = pages[slot];
			if (page === void 0) continue;
			const src = pick(page);
			const col = slot % atlasCols;
			const row = Math.floor(slot / atlasCols);
			for (let ly = 0; ly < layerCount; ly += 1) {
				const layerBase = ly * w * h;
				for (let z = 0; z < outStride; z += 1) {
					const dstY = row * outStride + z;
					const v = z / outInner;
					for (let x = 0; x < outStride; x += 1) {
						const dstX = col * outStride + x;
						const u = x / outInner;
						if (outStride === srcStride) {
							const s = ((ly * srcStride + z) * srcStride + x) * 4;
							tmp[0] = src[s] ?? 0;
							tmp[1] = src[s + 1] ?? 0;
							tmp[2] = src[s + 2] ?? 0;
							tmp[3] = src[s + 3] ?? 0;
						} else samplePageFloat(src, srcStride, ly, u, v, tmp);
						const d = (layerBase + dstY * w + dstX) * 4;
						data[d] = encodeRgb(tmp[0]);
						data[d + 1] = encodeRgb(tmp[1]);
						data[d + 2] = encodeRgb(tmp[2]);
						data[d + 3] = Math.round(Math.max(0, Math.min(1, tmp[3])) * 255);
					}
				}
			}
		}
		return data;
	}
	function createEmptyVolume(config, bakeMs, lightCount, patchCount) {
		const irradianceData = /* @__PURE__ */ new Uint8Array(4);
		const directionData = new Uint8Array([
			BOUNCE_PACK.dirNeutralByte,
			BOUNCE_PACK.dirNeutralByte,
			BOUNCE_PACK.dirNeutralByte,
			0
		]);
		const pageData = /* @__PURE__ */ new Uint8Array(4);
		return {
			pageCols: 0,
			pageRows: 0,
			minPageX: 0,
			minPageZ: 0,
			atlasCols: 1,
			atlasRows: 1,
			innerCells: config.innerCells,
			dirInnerCells: config.dirInnerCells,
			layerCount: config.heights.length,
			pageMetres: config.pageMetres,
			maxIrradiance: config.maxIrradiance,
			heights: config.heights,
			topFade: config.topFade,
			irradianceData,
			directionData,
			pageData,
			ground: null,
			stats: {
				pageCount: 0,
				textureBytes: irradianceData.byteLength + directionData.byteLength + pageData.byteLength,
				bakeMs,
				innerCells: config.innerCells,
				dirInnerCells: config.dirInnerCells,
				lightCount,
				patchCount
			}
		};
	}
	function minAtlasBytesFor(pageCount, layers) {
		if (pageCount <= 0) return 0;
		const cols = Math.max(1, Math.ceil(Math.sqrt(pageCount)));
		const rows = Math.max(1, Math.ceil(pageCount / cols));
		const minStride = BOUNCE_PACK.minInnerCells + 1;
		const minDirStride = BOUNCE_PACK.minDirInnerCells + 1;
		return (cols * minStride * rows * minStride + cols * minDirStride * rows * minDirStride) * layers * 4;
	}
	function pagePeakIrradiance(page) {
		let peak = 0;
		for (let i = 0; i < page.irrad.length; i += 4) {
			const r = page.irrad[i] ?? 0;
			const g = page.irrad[i + 1] ?? 0;
			const b = page.irrad[i + 2] ?? 0;
			const m = Math.max(r, g, b);
			if (m > peak) peak = m;
		}
		return peak;
	}
	function pageSpan(pages) {
		let minPageX = Infinity;
		let maxPageX = -Infinity;
		let minPageZ = Infinity;
		let maxPageZ = -Infinity;
		for (const p of pages) {
			if (p.tx < minPageX) minPageX = p.tx;
			if (p.tx > maxPageX) maxPageX = p.tx;
			if (p.tz < minPageZ) minPageZ = p.tz;
			if (p.tz > maxPageZ) maxPageZ = p.tz;
		}
		return {
			minPageX,
			maxPageX,
			minPageZ,
			maxPageZ
		};
	}
	const MAX_ATLAS_PAGES = BOUNCE_PACK.maxAtlasDim * BOUNCE_PACK.maxAtlasDim;
	function fitPagesToBudget(litPages, groundBytes, config) {
		const layers = config.heights.length;
		const initial = pageSpan(litPages);
		const initCols = initial.maxPageX - initial.minPageX + 1;
		const initRows = initial.maxPageZ - initial.minPageZ + 1;
		if (litPages.length <= MAX_ATLAS_PAGES && initCols <= BOUNCE_PACK.maxPageTableDim && initRows <= BOUNCE_PACK.maxPageTableDim && initCols * initRows * 4 + groundBytes + minAtlasBytesFor(litPages.length, layers) <= config.maxMemoryBytes) return litPages;
		const ranked = litPages.map((page) => ({
			page,
			peak: pagePeakIrradiance(page)
		})).toSorted((a, b) => {
			if (b.peak !== a.peak) return b.peak - a.peak;
			if (a.page.tz !== b.page.tz) return a.page.tz - b.page.tz;
			return a.page.tx - b.page.tx;
		});
		const kept = [];
		let minX = Infinity;
		let maxX = -Infinity;
		let minZ = Infinity;
		let maxZ = -Infinity;
		for (const entry of ranked) {
			if (kept.length >= MAX_ATLAS_PAGES) break;
			const p = entry.page;
			const nextMinX = Math.min(minX, p.tx);
			const nextMaxX = Math.max(maxX, p.tx);
			const nextMinZ = Math.min(minZ, p.tz);
			const nextMaxZ = Math.max(maxZ, p.tz);
			const cols = nextMaxX - nextMinX + 1;
			const rows = nextMaxZ - nextMinZ + 1;
			if (cols > BOUNCE_PACK.maxPageTableDim || rows > BOUNCE_PACK.maxPageTableDim) continue;
			if (cols * rows * 4 + groundBytes + minAtlasBytesFor(kept.length + 1, layers) > config.maxMemoryBytes) continue;
			kept.push(p);
			minX = nextMinX;
			maxX = nextMaxX;
			minZ = nextMinZ;
			maxZ = nextMaxZ;
		}
		return kept.toSorted((a, b) => a.tz !== b.tz ? a.tz - b.tz : a.tx - b.tx);
	}
	function packLitPages(litPages, stride, dirStride, config, bakeMs, lightCount, patchCount) {
		const groundBytes = config.ground === null ? 0 : config.ground.cols * config.ground.rows * BOUNCE_PACK.groundTexelBytes;
		const activePages = fitPagesToBudget(litPages, groundBytes, config);
		if (activePages.length === 0) return createEmptyVolume(config, bakeMs, lightCount, patchCount);
		const { minPageX, maxPageX, minPageZ, maxPageZ } = pageSpan(activePages);
		const pageCols = maxPageX - minPageX + 1;
		const pageRows = maxPageZ - minPageZ + 1;
		const pageTableBytes = pageCols * pageRows * 4;
		const { innerCells: outInner, dirInnerCells: outDirInner } = chooseAtlasResolution(activePages.length, pageTableBytes, groundBytes, config);
		const atlasCols = Math.max(1, Math.ceil(Math.sqrt(activePages.length)));
		const atlasRows = Math.max(1, Math.ceil(activePages.length / atlasCols));
		const pageData = new Uint8Array(pageTableBytes);
		for (let slot = 0; slot < activePages.length; slot += 1) {
			const p = activePages[slot];
			if (p === void 0) continue;
			const off = ((p.tz - minPageZ) * pageCols + (p.tx - minPageX)) * 4;
			pageData[off] = slot % atlasCols;
			pageData[off + 1] = Math.floor(slot / atlasCols);
			pageData[off + 2] = BOUNCE_PACK.pagePresentByte;
			pageData[off + 3] = BOUNCE_PACK.pagePresentByte;
		}
		const layerCount = config.heights.length;
		const irradianceData = packLayerVolume(activePages, (p) => p.irrad, stride, outInner, atlasCols, atlasRows, layerCount, (v) => encodeIrrad(v, config.maxIrradiance), 0);
		const directionData = packLayerVolume(activePages, (p) => p.dir, dirStride, outDirInner, atlasCols, atlasRows, layerCount, encodeDir, BOUNCE_PACK.dirNeutralByte);
		const textureBytes = pageData.byteLength + irradianceData.byteLength + directionData.byteLength + groundBytes;
		return {
			pageCols,
			pageRows,
			minPageX,
			minPageZ,
			atlasCols,
			atlasRows,
			innerCells: outInner,
			dirInnerCells: outDirInner,
			layerCount,
			pageMetres: config.pageMetres,
			maxIrradiance: config.maxIrradiance,
			heights: config.heights,
			topFade: config.topFade,
			irradianceData,
			directionData,
			pageData,
			ground: config.ground,
			stats: {
				pageCount: activePages.length,
				textureBytes,
				bakeMs,
				innerCells: outInner,
				dirInnerCells: outDirInner,
				lightCount,
				patchCount
			}
		};
	}
	// src/three-kit/bounce-light/types.ts
	const BOUNCE_DEFAULTS = {
		sliceMs: 7,
		pageMetres: 20,
		innerCells: 10,
		dirInnerCells: 5,
		maxMemoryBytes: 4194304,
		heights: [
			.5,
			2,
			4.5,
			8
		],
		topFade: [7.5, 13.5],
		maxIrradiance: 10,
		softening: 2.5,
		pageThreshold: .005,
		multiVisDist: 14,
		emitterCell: 40,
		lineSamples: 3,
		rectSamplesU: 2,
		rectSamplesV: 2,
		ambientFloor: .14,
		bounceWrap: .52,
		lumaWeights: [
			.2126,
			.7152,
			.0722
		]
	};
	// src/three-kit/bounce-light/bake.ts
	const BOUNCE_BAKE = {
		defaultBackCutoff: -.55,
		floorBackCutoff: .02,
		wallBackCutoff: .01,
		minDistance: 1e-5,
		boundsEpsilon: 1e-6
	};
	function resolveConfig(scene) {
		const s = scene.settings;
		return {
			bounds: s?.bounds ?? null,
			ground: s?.ground ?? null,
			pageMetres: s?.pageMetres ?? BOUNCE_DEFAULTS.pageMetres,
			innerCells: s?.innerCells ?? BOUNCE_DEFAULTS.innerCells,
			dirInnerCells: s?.dirInnerCells ?? BOUNCE_DEFAULTS.dirInnerCells,
			heights: s?.heights ?? BOUNCE_DEFAULTS.heights,
			topFade: s?.topFade ?? BOUNCE_DEFAULTS.topFade,
			maxMemoryBytes: s?.maxMemoryBytes ?? BOUNCE_DEFAULTS.maxMemoryBytes,
			maxIrradiance: s?.maxIrradiance ?? BOUNCE_DEFAULTS.maxIrradiance,
			softening: s?.softening ?? BOUNCE_DEFAULTS.softening,
			pageThreshold: s?.pageThreshold ?? BOUNCE_DEFAULTS.pageThreshold,
			multiVisDist: s?.multiVisDist ?? BOUNCE_DEFAULTS.multiVisDist,
			sliceMs: s?.sliceMs ?? BOUNCE_DEFAULTS.sliceMs,
			emitterCell: s?.emitterCell ?? BOUNCE_DEFAULTS.emitterCell,
			includeAutoBounce: s?.includeAutoBounce ?? false
		};
	}
	function lumaOf(r, g, b) {
		return r * BOUNCE_DEFAULTS.lumaWeights[0] + g * BOUNCE_DEFAULTS.lumaWeights[1] + b * BOUNCE_DEFAULTS.lumaWeights[2];
	}
	function normalized(v) {
		const len = Math.hypot(v[0], v[1], v[2]);
		return len > BOUNCE_BAKE.minDistance ? [
			v[0] / len,
			v[1] / len,
			v[2] / len
		] : [
			0,
			1,
			0
		];
	}
	function compileLight(light) {
		if (light.power <= 0 || light.reach <= 0) return null;
		const [r, g, b] = light.color;
		const luma = lumaOf(r, g, b);
		if (luma <= 0) return null;
		const hasFacing = light.facing !== void 0;
		const [nx, ny, nz] = light.facing !== void 0 ? normalized(light.facing.normal) : [
			0,
			1,
			0
		];
		const frontBias = light.facing !== void 0 ? Math.min(1, Math.max(0, light.facing.frontBias)) : 1;
		const backCutoff = light.facing?.backCutoff ?? BOUNCE_BAKE.defaultBackCutoff;
		let cx = 0;
		let cy = 0;
		let cz = 0;
		let extent = 0;
		const points = [];
		switch (light.kind) {
			case "point":
				[cx, cy, cz] = light.position;
				points.push({
					x: cx,
					y: cy,
					z: cz
				});
				break;
			case "line": {
				const [sx, sy, sz] = light.start;
				const [ex, ey, ez] = light.end;
				cx = (sx + ex) * .5;
				cy = (sy + ey) * .5;
				cz = (sz + ez) * .5;
				const dx = ex - sx;
				const dy = ey - sy;
				const dz = ez - sz;
				extent = Math.hypot(dx, dy, dz) * .5;
				const count = Math.max(1, Math.round(light.samples ?? BOUNCE_DEFAULTS.lineSamples));
				for (let i = 0; i < count; i += 1) {
					const t = (i + .5) / count;
					points.push({
						x: sx + dx * t,
						y: sy + dy * t,
						z: sz + dz * t
					});
				}
				break;
			}
			case "rect": {
				[cx, cy, cz] = light.center;
				const [ux, uy, uz] = light.axisU;
				const [vx, vy, vz] = light.axisV;
				extent = Math.hypot(Math.abs(ux) + Math.abs(vx), Math.abs(uy) + Math.abs(vy), Math.abs(uz) + Math.abs(vz)) * .5;
				const su = Math.max(1, Math.round(light.samplesU ?? BOUNCE_DEFAULTS.rectSamplesU));
				const sv = Math.max(1, Math.round(light.samplesV ?? BOUNCE_DEFAULTS.rectSamplesV));
				for (let iv = 0; iv < sv; iv += 1) {
					const tv = (iv + .5) / sv - .5;
					for (let iu = 0; iu < su; iu += 1) {
						const tu = (iu + .5) / su - .5;
						points.push({
							x: cx + ux * tu + vx * tv,
							y: cy + uy * tu + vy * tv,
							z: cz + uz * tu + vz * tv
						});
					}
				}
				break;
			}
		}
		return {
			x: cx,
			y: cy,
			z: cz,
			hasFacing,
			nx,
			ny,
			nz,
			frontBias,
			backCutoff,
			r,
			g,
			b,
			power: light.power / points.length,
			luma,
			reach: light.reach,
			reachSq: light.reach * light.reach,
			extent,
			bounce: false,
			points
		};
	}
	function compilePatch(patch) {
		const power = patch.incident * patch.area * patch.albedo;
		if (power <= 0 || patch.reach <= 0) return null;
		const [r, g, b] = patch.color;
		const luma = lumaOf(r, g, b);
		if (luma <= 0) return null;
		const [x, y, z] = patch.position;
		const [nx, ny, nz] = normalized(patch.normal);
		return {
			x,
			y,
			z,
			hasFacing: true,
			nx,
			ny,
			nz,
			frontBias: 0,
			backCutoff: patch.kind === "floor" ? BOUNCE_BAKE.floorBackCutoff : BOUNCE_BAKE.wallBackCutoff,
			r,
			g,
			b,
			power,
			luma,
			reach: patch.reach,
			reachSq: patch.reach * patch.reach,
			extent: 0,
			bounce: true,
			points: [{
				x,
				y,
				z
			}]
		};
	}
	function buildEmitterGrid(emitters, cellSize) {
		const grid = /* @__PURE__ */ new Map();
		for (const e of emitters) {
			const key = cellHash(Math.floor(e.x / cellSize), Math.floor(e.z / cellSize));
			const bucket = grid.get(key);
			if (bucket !== void 0) bucket.push(e);
			else grid.set(key, [e]);
		}
		return grid;
	}
	function collectCandidatePages(emitters, pageMetres, bounds) {
		const seen = /* @__PURE__ */ new Set();
		const pages = [];
		const clampMinX = bounds === null ? -Infinity : Math.floor(bounds.minX / pageMetres);
		const clampMaxX = bounds === null ? Infinity : Math.floor((bounds.maxX - BOUNCE_BAKE.boundsEpsilon) / pageMetres);
		const clampMinZ = bounds === null ? -Infinity : Math.floor(bounds.minZ / pageMetres);
		const clampMaxZ = bounds === null ? Infinity : Math.floor((bounds.maxZ - BOUNCE_BAKE.boundsEpsilon) / pageMetres);
		for (const e of emitters) {
			const r = e.reach + e.extent;
			const x0 = Math.max(clampMinX, Math.floor((e.x - r) / pageMetres));
			const x1 = Math.min(clampMaxX, Math.floor((e.x + r) / pageMetres));
			const z0 = Math.max(clampMinZ, Math.floor((e.z - r) / pageMetres));
			const z1 = Math.min(clampMaxZ, Math.floor((e.z + r) / pageMetres));
			for (let tz = z0; tz <= z1; tz += 1) for (let tx = x0; tx <= x1; tx += 1) {
				const key = cellHash(tx, tz);
				if (seen.has(key)) continue;
				seen.add(key);
				pages.push([tx, tz]);
			}
		}
		pages.sort((a, b) => a[1] !== b[1] ? a[1] - b[1] : a[0] - b[0]);
		return pages;
	}
	function* bakeBounceVolume(scene) {
		const startMs = performance.now();
		const config = resolveConfig(scene);
		const blockersGrid = buildBlockerGrid(scene.blockers);
		const emitters = [];
		let lightCount = 0;
		for (const light of scene.lights) {
			const compiled = compileLight(light);
			if (compiled !== null) {
				emitters.push(compiled);
				lightCount += 1;
			}
		}
		const autoPatches = config.includeAutoBounce ? generateBouncePatches(scene.lights, blockersGrid, config.ground, scene.settings?.autoBounce) : [];
		const allPatches = scene.patches !== void 0 ? [...autoPatches, ...scene.patches] : autoPatches;
		let patchCount = 0;
		for (const patch of allPatches) {
			const compiled = compilePatch(patch);
			if (compiled !== null) {
				emitters.push(compiled);
				patchCount += 1;
			}
		}
		if (emitters.length === 0) return createEmptyVolume(config, performance.now() - startMs, lightCount, patchCount);
		let maxQueryReach = 0;
		for (const e of emitters) {
			const r = e.reach + e.extent;
			if (r > maxQueryReach) maxQueryReach = r;
		}
		const emitterGrid = buildEmitterGrid(emitters, config.emitterCell);
		const candidates = collectCandidatePages(emitters, config.pageMetres, config.bounds);
		const pm = config.pageMetres;
		const inner = config.innerCells;
		const stride = inner + 1;
		const dirStep = Math.max(1, Math.round(inner / config.dirInnerCells));
		const dirStride = Math.floor(inner / dirStep) + 1;
		const step = pm / inner;
		const layers = config.heights;
		const layerCount = layers.length;
		const multiVisR2 = config.multiVisDist * config.multiVisDist;
		const r0Sq = config.softening * config.softening;
		const eCell = config.emitterCell;
		const litPages = [];
		for (let pIdx = 0; pIdx < candidates.length; pIdx += 1) {
			const candidate = candidates[pIdx];
			if (candidate === void 0) continue;
			const [tx, tz] = candidate;
			const px0 = tx * pm;
			const pz0 = tz * pm;
			const px1 = px0 + pm;
			const pz1 = pz0 + pm;
			const gx0 = Math.floor((px0 - maxQueryReach) / eCell);
			const gx1 = Math.floor((px1 + maxQueryReach) / eCell);
			const gz0 = Math.floor((pz0 - maxQueryReach) / eCell);
			const gz1 = Math.floor((pz1 + maxQueryReach) / eCell);
			const near = [];
			for (let gz = gz0; gz <= gz1; gz += 1) for (let gx = gx0; gx <= gx1; gx += 1) {
				const bucket = emitterGrid.get(cellHash(gx, gz));
				if (bucket === void 0) continue;
				for (let i = 0; i < bucket.length; i += 1) {
					const e = bucket[i];
					if (e === void 0) continue;
					const lim = e.reach + e.extent;
					const dx = e.x < px0 ? px0 - e.x : e.x > px1 ? e.x - px1 : 0;
					const dz = e.z < pz0 ? pz0 - e.z : e.z > pz1 ? e.z - pz1 : 0;
					if (dx * dx + dz * dz < lim * lim) near.push(e);
				}
			}
			if (near.length === 0) {
				yield;
				continue;
			}
			const irrad = new Float32Array(layerCount * stride * stride * 4);
			const dir = new Float32Array(layerCount * dirStride * dirStride * 4);
			let pageMax = 0;
			for (let lz = 0; lz < stride; lz += 1) {
				const wz = pz0 + lz * step;
				const storeDirZ = lz % dirStep === 0;
				const dzIdx = Math.floor(lz / dirStep);
				for (let lx = 0; lx < stride; lx += 1) {
					const wx = px0 + lx * step;
					const storeDir = storeDirZ && lx % dirStep === 0;
					const dxIdx = Math.floor(lx / dirStep);
					const groundY = sampleGroundHeight(config.ground, wx, wz);
					for (let ly = 0; ly < layerCount; ly += 1) {
						const wy = groundY + (layers[ly] ?? .5);
						if (isInsideBlocker(blockersGrid, wx, wy, wz)) continue;
						let sumR = 0;
						let sumG = 0;
						let sumB = 0;
						let totalLuma = 0;
						let bounceLuma = 0;
						let dirX = 0;
						let dirY = 0;
						let dirZ = 0;
						for (let i = 0; i < near.length; i += 1) {
							const e = near[i];
							if (e === void 0) continue;
							const cdx = wx - e.x;
							const cdy = wy - e.y;
							const cdz = wz - e.z;
							if (e.hasFacing && cdx * e.nx + cdy * e.ny + cdz * e.nz <= e.backCutoff) continue;
							const roughR = e.reach + e.extent;
							const cd2 = cdx * cdx + cdy * cdy + cdz * cdz;
							if (cd2 >= roughR * roughR) continue;
							const testEachSample = e.points.length === 1 || cd2 < multiVisR2;
							if (!testEachSample && !segmentVisible(blockersGrid, wx, wy, wz, e.x, e.y, e.z)) continue;
							const points = e.points;
							for (let s = 0; s < points.length; s += 1) {
								const pt = points[s];
								if (pt === void 0) continue;
								const toEx = pt.x - wx;
								const toEy = pt.y - wy;
								const toEz = pt.z - wz;
								const d2 = toEx * toEx + toEy * toEy + toEz * toEz;
								if (d2 >= e.reachSq) continue;
								const d = Math.sqrt(d2);
								const invD = d > BOUNCE_BAKE.minDistance ? 1 / d : 0;
								let emitWeight = 1;
								if (e.hasFacing) {
									const cosOut = Math.max(0, -(toEx * e.nx + toEy * e.ny + toEz * e.nz) * invD);
									emitWeight = e.frontBias + (1 - e.frontBias) * cosOut;
									if (emitWeight <= 0) continue;
								}
								if (testEachSample && !segmentVisible(blockersGrid, wx, wy, wz, pt.x, pt.y, pt.z)) continue;
								const cutoff = 1 - d2 / e.reachSq;
								const weight = e.power * emitWeight * (cutoff * cutoff) / (d2 + r0Sq);
								sumR += e.r * weight;
								sumG += e.g * weight;
								sumB += e.b * weight;
								const wLuma = e.luma * weight;
								totalLuma += wLuma;
								if (e.bounce) bounceLuma += wLuma;
								dirX += toEx * invD * wLuma;
								dirY += toEy * invD * wLuma;
								dirZ += toEz * invD * wLuma;
							}
						}
						if (totalLuma > 0) {
							const peak = Math.max(sumR, sumG, sumB);
							if (peak > pageMax) pageMax = peak;
							const outIdx = ((ly * stride + lz) * stride + lx) * 4;
							irrad[outIdx] = sumR;
							irrad[outIdx + 1] = sumG;
							irrad[outIdx + 2] = sumB;
							irrad[outIdx + 3] = Math.min(1, bounceLuma / totalLuma);
							if (storeDir) {
								const dIdx = ((ly * dirStride + dzIdx) * dirStride + dxIdx) * 4;
								dir[dIdx] = dirX / totalLuma;
								dir[dIdx + 1] = dirY / totalLuma;
								dir[dIdx + 2] = dirZ / totalLuma;
								dir[dIdx + 3] = 1;
							}
						}
					}
				}
			}
			if (pageMax > config.pageThreshold) litPages.push({
				tx,
				tz,
				irrad,
				dir
			});
			yield;
		}
		return litPages.length === 0 ? createEmptyVolume(config, performance.now() - startMs, lightCount, patchCount) : packLitPages(litPages, stride, dirStride, config, performance.now() - startMs, lightCount, patchCount);
	}
	function bakeBounceLight(scene) {
		const generator = bakeBounceVolume(scene);
		let next = generator.next();
		while (next.done !== true) next = generator.next();
		return next.value;
	}
	// src/three-kit/bounce-light/worker-protocol.ts
	function collectVolumeTransfers(volume) {
		const seen = /* @__PURE__ */ new Set();
		const buffers = [];
		for (const view of [
			volume.irradianceData,
			volume.directionData,
			volume.pageData
		]) if (view.buffer instanceof ArrayBuffer && !seen.has(view.buffer)) {
			seen.add(view.buffer);
			buffers.push(view.buffer);
		}
		return buffers;
	}
	function isBounceWorkerRequest(value) {
		if (typeof value !== "object" || value === null) return false;
		const id = Reflect.get(value, "id");
		const scene = Reflect.get(value, "scene");
		return typeof id === "number" && typeof scene === "object" && scene !== null;
	}
	// src/three-kit/bounce-light/worker.ts
	const BOUNCE_WORKER = { messageEvent: "message" };
	function isWorkerScope(value) {
		if (typeof value !== "object" || value === null) return false;
		return typeof Reflect.get(value, "postMessage") === "function" && typeof Reflect.get(value, "addEventListener") === "function" && Reflect.get(value, "document") === void 0;
	}
	function handleBounceWorkerMessage(payload) {
		if (!isBounceWorkerRequest(payload)) return null;
		try {
			const volume = {
				...bakeBounceLight(payload.scene),
				ground: null
			};
			return {
				response: {
					id: payload.id,
					ok: true,
					volume
				},
				transfers: collectVolumeTransfers(volume)
			};
		} catch (error) {
			const message = error instanceof Error ? error.message : String(error);
			return {
				response: {
					id: payload.id,
					ok: false,
					error: message
				},
				transfers: []
			};
		}
	}
	function attachBounceWorker(scope = globalThis) {
		if (!isWorkerScope(scope)) return false;
		scope.addEventListener(BOUNCE_WORKER.messageEvent, (event) => {
			const reply = handleBounceWorkerMessage(event.data);
			if (reply === null) return;
			scope.postMessage(reply.response, reply.transfers);
		});
		return true;
	}
	attachBounceWorker();
})();
