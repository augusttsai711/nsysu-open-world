/* NSYSU Open World - 1:1 nsysu-guard Terrain (terrain.json), Patches, Terraces, Tunnel, Ocean & Sunlit Sky */
window.NSYSU = window.NSYSU || {};

window.NSYSU.terrain = (function () {
  let dem = null;
  let guardRaw = null;
  let guardDX = -71.93;
  let guardDZ = -210.40;
  let guardBounds = null;
  let guardH = null;
  let guardCampus = null;
  let guardTerraces = [];
  let guardPatches = [];
  let worldData = null;
  let tunnelPts = [];
  let tunnelMeta = null;
  let coastSegs = [];
  let terrainMesh = null;
  let meshHeights = null;
  let meshSegX = 304;
  let meshSegZ = 350;
  let oceanMesh = null;
  let oceanMat = null;
  let skyMesh = null;
  let skyUniforms = null;
  let sunDisc = null;
  let moonDisc = null;
  let starField = null;
  let cloudGroup = null;
  let dirLight = null;
  let hemiLight = null;
  let fillLight = null;
  let tunnelLights = [];
  let timeElapsed = 0;

  function distToSeg(x, z, ax, az, bx, bz) {
    const dx = bx - ax, dz = bz - az;
    const lenSq = dx * dx + dz * dz;
    let t = 0;
    if (lenSq > 1e-6) {
      t = ((x - ax) * dx + (z - az) * dz) / lenSq;
      t = Math.max(0, Math.min(1, t));
    }
    const px = ax + dx * t;
    const pz = az + dz * t;
    return { d: Math.hypot(x - px, z - pz), t, px, pz };
  }

  function pointInPoly(poly, x, z) {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i], b = poly[j];
      if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / ((b[1] - a[1]) || 1e-9) + a[0]) c = !c;
    }
    return c;
  }

  function isInsideCampus(x, z) {
    if (!guardCampus) return false;
    return pointInPoly(guardCampus, x, z);
  }

  // Exact nsysu-guard 5m triangle interpolation matching PlaneGeometry diagonal (a + b < 1)
  function sampleGuardLand(x, z) {
    if (!guardBounds || !guardH) return null;
    const gx = (x - guardBounds.xMin) / guardBounds.step;
    const gz = (z - guardBounds.zMin) / guardBounds.step;
    const ix = Math.max(0, Math.min(guardBounds.nx - 2, Math.floor(gx)));
    const iz = Math.max(0, Math.min(guardBounds.nz - 2, Math.floor(gz)));
    const a = Math.max(0, Math.min(1, gx - ix));
    const b = Math.max(0, Math.min(1, gz - iz));
    const nx = guardBounds.nx;
    const p = guardH[iz * nx + ix] * 0.1;
    const q = guardH[iz * nx + ix + 1] * 0.1;
    const r = guardH[(iz + 1) * nx + ix] * 0.1;
    const s = guardH[(iz + 1) * nx + ix + 1] * 0.1;
    const val = (a + b < 1)
      ? (p + (q - p) * a + (r - p) * b)
      : (s + (r - s) * (1 - a) + (q - s) * (1 - b));
    return val <= 0.05 ? -1.8 : val;
  }

  function sampleDemUV(u, v) {
    if (!dem) return 0;
    const fx = u * (dem.nx - 1);
    const fz = v * (dem.nz - 1);
    const ix = Math.min(dem.nx - 2, Math.max(0, Math.floor(fx)));
    const iz = Math.min(dem.nz - 2, Math.max(0, Math.floor(fz)));
    const tx = fx - ix;
    const tz = fz - iz;
    const h00 = dem.heights[iz * dem.nx + ix];
    const h10 = dem.heights[iz * dem.nx + ix + 1];
    const h01 = dem.heights[(iz + 1) * dem.nx + ix];
    const h11 = dem.heights[(iz + 1) * dem.nx + ix + 1];
    const h0 = h00 + (h10 - h00) * tx;
    const h1 = h01 + (h11 - h01) * tx;
    return h0 + (h1 - h0) * tz;
  }

  function sampleFallbackDem(x, z) {
    if (!dem) return 0;
    const u = (x - dem.xMin) / (dem.xMax - dem.xMin);
    const v = (z - dem.zMin) / (dem.zMax - dem.zMin);
    if (u < 0 || u > 1 || v < 0 || v > 1) {
      const cu = Math.max(0, Math.min(1, u));
      const cv = Math.max(0, Math.min(1, v));
      const edgeH = sampleDemUV(cu, cv);
      const distOut = Math.hypot(u - cu, v - cv);
      if (u < 0) return Math.min(-3, edgeH - distOut * 25);
      return Math.max(-2, edgeH - distOut * 12);
    }
    const h = sampleDemUV(u, v);
    return h <= 0.6 ? Math.min(-1.8, h - 1.5) : h;
  }

  // Exact 1:1 nsysu-guard elevation inside guardBounds, blended smoothly into outer DEM beyond south/west edges
  function getRawDemHeight(x, z) {
    if (guardBounds) {
      const inX = x >= guardBounds.xMin && x <= guardBounds.xMax;
      const inZ = z >= guardBounds.zMin && z <= guardBounds.zMax;
      if (inX && inZ) {
        return sampleGuardLand(x, z);
      }
      const cx = Math.max(guardBounds.xMin, Math.min(guardBounds.xMax, x));
      const cz = Math.max(guardBounds.zMin, Math.min(guardBounds.zMax, z));
      const dOut = Math.hypot(x - cx, z - cz);
      const edgeG = sampleGuardLand(cx, cz);
      if (x < guardBounds.xMin) return Math.min(-2.2, edgeG - dOut * 0.25);
      const edgeF = sampleFallbackDem(cx, cz);
      const rawF = sampleFallbackDem(x, z);
      const blend = Math.min(1, dOut / 30);
      return edgeG * (1 - blend) + (rawF + (edgeG - edgeF) * (1 - blend * 0.5)) * blend;
    }
    return sampleFallbackDem(x, z);
  }

  function guardTerraceAt(x, z) {
    for (let i = 0; i < guardTerraces.length; i++) {
      const t = guardTerraces[i];
      if (x > t.box[0] && x < t.box[2] && z > t.box[1] && z < t.box[3] && pointInPoly(t.poly, x, z)) {
        return t.f ? t.f(x, z) : t.y;
      }
    }
    return null;
  }

  function guardPatchAt(x, z) {
    for (let i = 0; i < guardPatches.length; i++) {
      const p = guardPatches[i];
      if (p.kind === 'plate') continue; // Roundabout is rendered by roads.js
      if (p.poly) {
        if (x > p.box[0] && x < p.box[2] && z > p.box[1] && z < p.box[3] && pointInPoly(p.poly, x, z)) return p.y;
        continue;
      }
      if (p.kind === 'disc') {
        const d = p.r - Math.hypot(x - p.c[0], z - p.c[1]);
        if (d >= 0) return p.y0 + p.rise * Math.min(p.steps, 1 + Math.floor(d / p.run));
        continue;
      }
      const dx = x - p.a[0][0], dz = z - p.a[0][1];
      const t = dx * p.n[0] + dz * p.n[1];
      if (t < 0 || t > p.len) continue;
      const u = dx * p.d[0] + dz * p.d[1];
      const k = t / p.len;
      if (u < p.u0 * k || u > p.w + (p.u1 - p.w) * k) continue;
      if (p.kind === 'stairs') {
        const mk = p.marks.find(m => t <= m[1]) || p.marks[p.marks.length - 1];
        return mk[2];
      }
      return p.y0 + (p.y1 - p.y0) * k;
    }
    return null;
  }

  function initGuardData() {
    guardRaw = window.NSYSU_GUARD_TERRAIN;
    if (!guardRaw || !guardRaw.terrain) return;
    guardDX = guardRaw.dx !== undefined ? guardRaw.dx : -71.93;
    guardDZ = guardRaw.dz !== undefined ? guardRaw.dz : -210.40;
    const t = guardRaw.terrain;
    guardH = t.h;
    guardBounds = {
      xMin: t.x + guardDX,
      zMin: t.z + guardDZ,
      step: t.step,
      nx: t.nx,
      nz: t.nz,
      xMax: t.x + guardDX + (t.nx - 1) * t.step,
      zMax: t.z + guardDZ + (t.nz - 1) * t.step
    };
    meshSegX = t.nx - 1;
    meshSegZ = t.nz - 1;

    guardCampus = (guardRaw.campus || []).map(p => [p[0] + guardDX, p[1] + guardDZ]);

    guardTerraces = (t.terraces || []).map(tr => {
      const poly = tr.poly.map(q => [q[0] + guardDX, q[1] + guardDZ]);
      const xs = poly.map(q => q[0]), zs = poly.map(q => q[1]);
      const out = {
        name: tr.name || '',
        poly,
        box: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)],
        y: tr.y,
        road: tr.road
      };
      if (tr.a && tr.b) {
        const ax = tr.a[0] + guardDX, az = tr.a[1] + guardDZ;
        const bx = tr.b[0] + guardDX, bz = tr.b[1] + guardDZ;
        const u = bx - ax, v = bz - az, l = u * u + v * v || 1;
        out.a = [ax, az]; out.b = [bx, bz]; out.y0 = tr.y0; out.y1 = tr.y1;
        out.f = (x, z) => tr.y0 + (tr.y1 - tr.y0) * Math.max(0, Math.min(1, ((x - ax) * u + (z - az) * v) / l));
      }
      return out;
    });

    guardPatches = (t.patches || []).map(src => {
      const p = { ...src };
      if (p.poly) {
        p.poly = src.poly.map(q => [q[0] + guardDX, q[1] + guardDZ]);
        const xs = p.poly.map(q => q[0]), zs = p.poly.map(q => q[1]);
        p.box = [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)];
        return p;
      }
      if (p.kind === 'disc') {
        p.c = [src.c[0] + guardDX, src.c[1] + guardDZ];
        return p;
      }
      p.a = src.a.map(q => [q[0] + guardDX, q[1] + guardDZ]);
      p.b = src.b.map(q => [q[0] + guardDX, q[1] + guardDZ]);
      const a0 = p.a[0], e = p.a[1];
      const l = Math.hypot(e[0] - a0[0], e[1] - a0[1]) || 1;
      p.d = [(e[0] - a0[0]) / l, (e[1] - a0[1]) / l];
      let n = [-p.d[1], p.d[0]];
      p.len = (p.b[0][0] - a0[0]) * n[0] + (p.b[0][1] - a0[1]) * n[1];
      if (p.len < 0) { n = [-n[0], -n[1]]; p.len = -p.len; }
      p.n = n; p.w = l;
      const uFn = q => (q[0] - a0[0]) * p.d[0] + (q[1] - a0[1]) * p.d[1];
      p.u0 = uFn(p.b[0]); p.u1 = uFn(p.b[1]);
      p.marks = [];
      if (p.kind === 'stairs') {
        const run = (p.len - (p.deck || 0) - p.landing * (p.flights - 1)) / p.steps;
        const per = p.steps / p.flights;
        let s = 0;
        for (let i = 0; i < p.steps; i++) {
          const stay = ((i + 1) % per === 0 && i + 1 < p.steps) ? p.landing : 0;
          p.marks.push([s, s + run + stay, p.y0 + (p.y1 - p.y0) * (i + 1) / p.steps, i % per === 0 || stay > 0]);
          s += run + stay;
        }
        if (p.marks.length) p.marks[p.marks.length - 1][1] = p.len;
      }
      return p;
    });
  }

  // Build ordered centerline for 西子灣隧道 from OSM roads
  function initTunnelData() {
    tunnelPts = [];
    const tunRoads = (worldData.roads || []).filter(r =>
      (r.name && r.name.includes('西子灣隧道')) || r.tunnel
    );
    let best = null;
    for (const r of tunRoads) {
      if (!r.pts || r.pts.length < 2) continue;
      if (r.name && r.name.includes('西子灣隧道')) {
        if (!best || r.pts.length > best.pts.length) best = r;
      }
    }
    if (!best && tunRoads.length) best = tunRoads[0];

    if (best && best.pts.length >= 2) {
      tunnelPts = best.pts.map(p => [p[0], p[1]]);
    } else {
      const pWest = window.NSYSU.config.latLonToXZ(22.62482, 120.26690);
      const pEast = window.NSYSU.config.latLonToXZ(22.62485, 120.26930);
      tunnelPts = [[pWest.x, pWest.z], [pEast.x, pEast.z]];
    }
    if (tunnelPts[0][0] > tunnelPts[tunnelPts.length - 1][0]) {
      tunnelPts.reverse();
    }
    const pStart = tunnelPts[0];
    const pEnd = tunnelPts[tunnelPts.length - 1];
    const yStart = Math.max(8, Math.min(22, getRawDemHeight(pStart[0] - 18, pStart[1])));
    const yEnd = Math.max(8, Math.min(24, getRawDemHeight(pEnd[0] + 18, pEnd[1])));
    let totalLen = 0;
    const cum = [0];
    for (let i = 1; i < tunnelPts.length; i++) {
      totalLen += Math.hypot(tunnelPts[i][0] - tunnelPts[i - 1][0], tunnelPts[i][1] - tunnelPts[i - 1][1]);
      cum.push(totalLen);
    }
    tunnelMeta = { pts: tunnelPts, cum, totalLen, yStart, yEnd, halfWidth: 4.8, height: 6.4 };
  }

  function getTunnelInfo(x, z) {
    if (!tunnelMeta || tunnelMeta.pts.length < 2) return null;
    const pts = tunnelMeta.pts;
    let bestD = Infinity, bestS = 0, bestPt = null, bestDir = [1, 0];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const res = distToSeg(x, z, a[0], a[1], b[0], b[1]);
      if (res.d < bestD) {
        bestD = res.d;
        const segLen = Math.hypot(b[0] - a[0], b[1] - a[1]);
        bestS = tunnelMeta.cum[i] + res.t * segLen;
        bestPt = [res.px, res.pz];
        bestDir = segLen > 1e-4 ? [(b[0] - a[0]) / segLen, (b[1] - a[1]) / segLen] : [1, 0];
      }
    }
    const frac = tunnelMeta.totalLen > 0 ? bestS / tunnelMeta.totalLen : 0;
    const floorY = tunnelMeta.yStart + (tunnelMeta.yEnd - tunnelMeta.yStart) * frac;
    const insideCorridor = bestD < (tunnelMeta.halfWidth + 1.8) && bestS >= -8 && bestS <= tunnelMeta.totalLen + 8;
    const strictlyInside = bestD < tunnelMeta.halfWidth && bestS > 0 && bestS < tunnelMeta.totalLen;
    return { d: bestD, s: bestS, frac, floorY, px: bestPt[0], pz: bestPt[1], dir: bestDir, insideCorridor, strictlyInside };
  }

  function distToCoast(x, z) {
    let minD = 9999;
    for (let i = 0; i < coastSegs.length; i++) {
      const s = coastSegs[i];
      const res = distToSeg(x, z, s[0], s[1], s[2], s[3]);
      if (res.d < minD) minD = res.d;
    }
    return minD;
  }

  // Exact 1:1 nsysu-guard ground height + crisp Activity Center & Library mountain-side grading!
  function getTerrainHeight(x, z) {
    const tr = guardTerraceAt(x, z);
    if (tr !== null) return tr;
    let h = getRawDemHeight(x, z);

    // 1. Library mountain-side (圖資大樓面山側: rear parking court X[4..96], Z[-150..-126] flat at 14.4m;
    //    north slope ramps cleanly 14.4 -> 19.2; east mountain tier sits crisply at 14.6m vs upper 21.4m)
    if (x >= 2 && x <= 130 && z >= -164 && z <= -58) {
      if (x >= 4 && x <= 96 && z >= -150 && z <= -126) {
        h = 14.4;
      } else if (x >= 4 && x <= 96 && z >= -164 && z < -150) {
        const tN = Math.max(0, Math.min(1, (-150 - z) / 14.0));
        const stN = tN * tN * (3 - 2 * tN);
        h = 14.4 + (Math.max(19.2, h) - 14.4) * stN;
      } else if (x >= 56 && x <= 98.5 && z >= -126 && z <= -60) {
        // Lower court east of 圖資大樓 & west of 理工二道 retaining wall (clean flat 14.6m)
        const tx = Math.max(0, Math.min(1, (x - 94.0) / 4.5));
        h = Math.min(h, 14.6 + tx * 0.4);
      } else if (x >= 102 && x <= 128 && z >= -136 && z <= -60) {
        // Upper terrace (理工二道 / 工學院北翼 at 21.4m)
        const tx = Math.max(0, Math.min(1, (x - 102) / 5.0));
        h = h * (1 - tx * 0.6) + 21.4 * (tx * 0.6);
      }
    }

    // 2. Activity Center south/west front apron (eliminate mountain foothill lump outside south wall!)
    if (x >= -98 && x <= -16 && z >= -196 && z <= -156) {
      const bx = Math.max(0, Math.min(1, (x + 96) / 6.0)) * Math.max(0, Math.min(1, (-16 - x) / 8.0));
      const bz = Math.max(0, Math.min(1, (z + 193) / 6.0)) * Math.max(0, Math.min(1, (-156 - z) / 8.0));
      const blend = bx * bz;
      if (blend > 0.001) {
        const wFrac = Math.max(0, Math.min(1, (x + 96) / 62.0));
        const targetApron = 12.6 + wFrac * 2.0; // 12.6m at roundabout -> 14.6m at south front entry
        h = h * (1 - blend) + Math.min(h, targetApron) * blend;
      }
    }

    return h;
  }

  // Exact barycentric height matching THREE.PlaneGeometry triangle split diagonal (a + b < 1)
  function getMeshHeight(x, z) {
    if (!meshHeights || !guardBounds) return getTerrainHeight(x, z);
    if (x <= guardBounds.xMin || x >= guardBounds.xMax || z <= guardBounds.zMin || z >= guardBounds.zMax) {
      return getTerrainHeight(x, z);
    }
    const gx = (x - guardBounds.xMin) / guardBounds.step;
    const gz = (z - guardBounds.zMin) / guardBounds.step;
    const ix = Math.min(meshSegX - 1, Math.max(0, Math.floor(gx)));
    const iz = Math.min(meshSegZ - 1, Math.max(0, Math.floor(gz)));
    const fx = gx - ix;
    const fz = gz - iz;
    const stride = meshSegX + 1;
    const h00 = meshHeights[iz * stride + ix];
    const h10 = meshHeights[iz * stride + ix + 1];
    const h01 = meshHeights[(iz + 1) * stride + ix];
    const h11 = meshHeights[(iz + 1) * stride + ix + 1];
    if (fx + fz <= 1.0) {
      return h00 + (h10 - h00) * fx + (h01 - h00) * fz;
    }
    return h11 + (h01 - h11) * (1 - fx) + (h10 - h11) * (1 - fz);
  }

  function getSurfaceHeight(x, z, currentY) {
    const th = meshHeights ? getMeshHeight(x, z) : getTerrainHeight(x, z);
    if (tunnelMeta) {
      const info = getTunnelInfo(x, z);
      if (info && info.insideCorridor) {
        const nearPortal = info.s < 16 || info.s > tunnelMeta.totalLen - 16;
        if (currentY === undefined || currentY < info.floorY + 9 || nearPortal) {
          return info.floorY;
        }
      }
    }
    // Check 2-level viaduct overpass/underpass & exact level road deck height!
    if (window.NSYSU.roads && window.NSYSU.roads.isPrepared()) {
      if (window.NSYSU.roads.getRoadSurfaceHeight) {
        const rh = window.NSYSU.roads.getRoadSurfaceHeight(x, z, currentY);
        if (rh !== null && rh !== undefined) return rh;
      }
    }
    // Check nsysu-guard stairs/ramps/disc patches (never sink below stair tread!)
    const ph = guardPatchAt(x, z);
    if (ph !== null) return Math.max(th, ph);
    let y = th;
    if (window.NSYSU.roads && window.NSYSU.roads.isPrepared()) {
      const roadOff = window.NSYSU.roads.getRoadSurfaceOffset(x, z);
      if (roadOff > 0) y += roadOff;
    }
    // Bodhi Plaza stepped red-brick deck & National Emblem pedestal
    const plaza = window.NSYSU.config && window.NSYSU.config.landmarkDefs.find(d => d.id === 'plaza');
    if (plaza && plaza.x !== undefined) {
      const dp = Math.hypot(x - plaza.x, z - plaza.z);
      if (dp < 28.2) {
        const ey = th + 0.33;
        if (dp < 6.8) y = Math.max(y, ey + 0.45);
        else if (dp < 12.2) y = Math.max(y, ey + 0.33);
        else y = Math.max(y, ey);
      }
    }
    return y;
  }

  function getNormal(x, z) {
    const eps = 2.0;
    const hL = getTerrainHeight(x - eps, z);
    const hR = getTerrainHeight(x + eps, z);
    const hD = getTerrainHeight(x, z - eps);
    const hU = getTerrainHeight(x, z + eps);
    return new THREE.Vector3(hL - hR, 2 * eps, hD - hU).normalize();
  }

  function buildTerrainMesh(scene) {
    const b = guardBounds || { xMin: dem.xMin, xMax: dem.xMax, zMin: dem.zMin, zMax: dem.zMax };
    const width = b.xMax - b.xMin;
    const depth = b.zMax - b.zMin;
    const geo = new THREE.PlaneGeometry(width, depth, meshSegX, meshSegZ);
    geo.rotateX(-Math.PI / 2);
    geo.translate((b.xMin + b.xMax) * 0.5, 0, (b.zMin + b.zMax) * 0.5);

    const pos = geo.attributes.position;
    meshHeights = new Float32Array(pos.count);
    const colors = new Float32Array(pos.count * 3);
    const c = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      let y = getTerrainHeight(x, z);

      // Ensure no raw hillside vertex pokes above any guardTerrace slab (within 2.6m margin!)
      for (let tiIdx = 0; tiIdx < guardTerraces.length; tiIdx++) {
        const tr = guardTerraces[tiIdx];
        if (x >= tr.box[0] - 2.6 && x <= tr.box[2] + 2.6 && z >= tr.box[1] - 2.6 && z <= tr.box[3] + 2.6) {
          const trY = tr.f ? tr.f(x, z) : tr.y;
          if (pointInPoly(tr.poly, x, z)) {
            y = Math.min(y, trY - 0.08);
          } else {
            y = Math.min(y, trY + 0.02);
          }
        }
      }

      // Carve terrain cleanly below ALL staircase patches using exact local (t, u) coordinates!
      let stairCarve = null;
      for (let pi = 0; pi < guardPatches.length; pi++) {
        const p = guardPatches[pi];
        if (p.kind !== 'stairs' || !p.a || !p.n || !p.d) continue;
        const ddx = x - p.a[0][0], ddz = z - p.a[0][1];
        const tLoc = ddx * p.n[0] + ddz * p.n[1];
        if (tLoc < -3.8 || tLoc > p.len + 3.8) continue;
        const uLoc = ddx * p.d[0] + ddz * p.d[1];
        const uMin = Math.min(0, p.u0) - 3.8;
        const uMax = Math.max(p.w, p.u1) + 3.8;
        if (uLoc < uMin || uLoc > uMax) continue;
        const tClamp = Math.max(0, Math.min(p.len, tLoc));
        let sY = p.y0 + (p.y1 - p.y0) * (tClamp / (p.len || 1));
        if (p.marks && p.marks.length) {
          const mk = p.marks.find(m => tClamp <= m[1]) || p.marks[p.marks.length - 1];
          sY = Math.min(sY, mk[2]);
        }
        if (stairCarve === null || sY < stairCarve) stairCarve = sY;
      }
      if (stairCarve !== null) y = Math.min(y, stairCarve - 0.85);

      // Carve 西子灣隧道 mouths WIDE OPEN (interior bore triangles are cleanly cut from geo.index below!)
      if (tunnelMeta) {
        const ti = getTunnelInfo(x, z);
        if (ti && ti.s >= -32 && ti.s <= tunnelMeta.totalLen + 32 && ti.d < 11.5) {
          const radial = ti.d < 7.2 ? 1.0 : Math.max(0, 1 - (ti.d - 7.2) / 4.3);
          const nearWest = ti.s >= -32 && ti.s <= 14;
          const nearEast = ti.s >= tunnelMeta.totalLen - 14 && ti.s <= tunnelMeta.totalLen + 32;
          if (nearWest || nearEast) {
            const endFade = nearWest
              ? (ti.s < 0 ? Math.max(0, 1 + ti.s / 32) : 1.0)
              : (ti.s > tunnelMeta.totalLen ? Math.max(0, 1 - (ti.s - tunnelMeta.totalLen) / 32) : 1.0);
            const blend = radial * Math.max(0, Math.min(1, endFade));
            y = y * (1 - blend) + (ti.floorY - 0.70) * blend;
          }
        }
      }

      pos.setY(i, y);
      meshHeights[i] = y;
    }

    // Cut genuine 3D holes in terrainMesh index strictly for:
    //   (a) 西子灣隧道 bore openings (so mountain triangles never block the tunnel arch!)
    //   (b) All nsysu-guard staircases (so sloping grass never slices across concrete treads!)
    if (geo.index) {
      const srcIdx = geo.index.array;
      const keptIdx = [];
      for (let ii = 0; ii < srcIdx.length; ii += 3) {
        const i0 = srcIdx[ii], i1 = srcIdx[ii + 1], i2 = srcIdx[ii + 2];
        const cx = (pos.getX(i0) + pos.getX(i1) + pos.getX(i2)) / 3;
        const cz = (pos.getZ(i0) + pos.getZ(i1) + pos.getZ(i2)) / 3;
        let skip = false;
        if (tunnelMeta) {
          const ti = getTunnelInfo(cx, cz);
          if (ti && ti.d < tunnelMeta.halfWidth + 0.5 && ti.s > -4 && ti.s < tunnelMeta.totalLen + 4) {
            skip = true;
          }
        }
        if (!skip) {
          for (let pi = 0; pi < guardPatches.length; pi++) {
            const p = guardPatches[pi];
            if (p.kind !== 'stairs' || !p.a || !p.n || !p.d) continue;
            const ddx = cx - p.a[0][0], ddz = cz - p.a[0][1];
            const tLoc = ddx * p.n[0] + ddz * p.n[1];
            if (tLoc < -1.0 || tLoc > p.len + 1.0) continue;
            const uLoc = ddx * p.d[0] + ddz * p.d[1];
            const k = Math.max(0, Math.min(1, tLoc / (p.len || 1)));
            const uL = p.u0 * k - 1.0;
            const uR = p.w + (p.u1 - p.w) * k + 1.0;
            if (uLoc >= uL && uLoc <= uR) { skip = true; break; }
          }
        }
        if (!skip) keptIdx.push(i0, i1, i2);
      }
      geo.setIndex(keptIdx);
    }

    geo.computeVertexNormals();
    const norm = geo.attributes.normal;

    // Exact nsysu-guard warm sunlit diorama colors!
    const colSeaBed = new THREE.Color('#246c74');
    const colBeach = new THREE.Color('#e6cfa2');
    const colCampus = new THREE.Color('#8fae62');
    const colHill = new THREE.Color('#5d8145');
    const colCliff = new THREE.Color('#7a786b');

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const ny = norm.getY(i);
      const dc = distToCoast(x, z);
      const nVar = (Math.sin(x * 0.045) * Math.cos(z * 0.041)) * 0.03;

      if (y < -0.2) {
        c.copy(colSeaBed);
      } else if (y < 4.5 && dc < 65 && x < -10) {
        c.copy(colBeach);
        c.offsetHSL(0, 0, nVar * 0.5);
      } else if (ny < 0.72 && y > 18) {
        c.copy(colCliff);
        c.offsetHSL(0, 0, nVar * 0.6);
      } else if (guardCampus && isInsideCampus(x, z)) {
        c.copy(colCampus);
        c.offsetHSL(0, 0, nVar * 0.55);
      } else {
        c.copy(colHill);
        c.offsetHSL(0, 0, nVar * 0.6);
      }
      colors[i * 3] = Math.max(0, Math.min(1, c.r));
      colors[i * 3 + 1] = Math.max(0, Math.min(1, c.g));
      colors[i * 3 + 2] = Math.max(0, Math.min(1, c.b));
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const mat = new THREE.MeshLambertMaterial({
      vertexColors: true,
      flatShading: true
    });
    terrainMesh = new THREE.Mesh(geo, mat);
    terrainMesh.receiveShadow = true;
    terrainMesh.castShadow = false;
    scene.add(terrainMesh);

    // Lightweight south outer skirt covering 打狗英國領事館 (z = guardBounds.zMax .. 1052)
    if (dem && guardBounds && dem.zMax > guardBounds.zMax + 10) {
      const sW = guardBounds.xMax - guardBounds.xMin;
      const sD = dem.zMax - guardBounds.zMax;
      const sGeo = new THREE.PlaneGeometry(sW, sD, 48, 32);
      sGeo.rotateX(-Math.PI / 2);
      sGeo.translate((guardBounds.xMin + guardBounds.xMax) * 0.5, 0, (guardBounds.zMax + dem.zMax) * 0.5);
      const sp = sGeo.attributes.position;
      const sc = new Float32Array(sp.count * 3);
      for (let i = 0; i < sp.count; i++) {
        const sx = sp.getX(i), sz = sp.getZ(i);
        const sy = getRawDemHeight(sx, sz);
        sp.setY(i, sy);
        if (sy < -0.2) c.copy(colSeaBed);
        else if (sy < 4.5 && distToCoast(sx, sz) < 60 && sx < -10) c.copy(colBeach);
        else c.copy(colHill);
        sc[i * 3] = c.r; sc[i * 3 + 1] = c.g; sc[i * 3 + 2] = c.b;
      }
      sGeo.computeVertexNormals();
      sGeo.setAttribute('color', new THREE.BufferAttribute(sc, 3));
      const sMesh = new THREE.Mesh(sGeo, mat);
      sMesh.receiveShadow = true;
      scene.add(sMesh);
    }
  }

  // Render ALL 22 nsysu-guard terrain.json patches (19 staircases + 3 ramps + 4-step circular disc) & recessed terraces!
  function buildGuardPatchesAndTerraces(scene) {
    const grp = new THREE.Group();
    const concreteMat = new THREE.MeshLambertMaterial({ color: 0xc9bfb2, flatShading: true, side: THREE.DoubleSide });
    const treadMat = new THREE.MeshLambertMaterial({ color: 0xd6d0c4, flatShading: true, side: THREE.DoubleSide });
    const riserMat = new THREE.MeshLambertMaterial({ color: 0xb8b1a4, flatShading: true, side: THREE.DoubleSide });
    const asphaltPadMat = new THREE.MeshLambertMaterial({ color: 0x6b6470, flatShading: true, side: THREE.DoubleSide });
    const seaMuralMat = (window.NSYSU.textures && window.NSYSU.textures.getSeaMuralTexture)
      ? new THREE.MeshBasicMaterial({ map: window.NSYSU.textures.getSeaMuralTexture(), side: THREE.DoubleSide })
      : treadMat;

    // 1. Terraces (圖資大樓後方停車場 & 下坡車道)
    for (const tr of guardTerraces) {
      if (!tr.poly || tr.poly.length < 3) continue;
      if (tr.f) {
        // Sloped concrete ramp terrace (下坡車道)
        const pos = [];
        for (let i = 1; i < tr.poly.length - 1; i++) {
          const p0 = tr.poly[0], p1 = tr.poly[i], p2 = tr.poly[i + 1];
          pos.push(
            p0[0], tr.f(p0[0], p0[1]) + 0.08, p0[1],
            p2[0], tr.f(p2[0], p2[1]) + 0.08, p2[1],
            p1[0], tr.f(p1[0], p1[1]) + 0.08, p1[1]
          );
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.computeVertexNormals();
        const m = new THREE.Mesh(g, asphaltPadMat);
        m.receiveShadow = true;
        grp.add(m);
      } else {
        const shape = new THREE.Shape();
        shape.moveTo(tr.poly[0][0], -tr.poly[0][1]);
        for (let i = 1; i < tr.poly.length; i++) shape.lineTo(tr.poly[i][0], -tr.poly[i][1]);
        shape.closePath();
        const g = new THREE.ShapeGeometry(shape);
        g.rotateX(-Math.PI / 2);
        const m = new THREE.Mesh(g, asphaltPadMat);
        m.position.y = tr.y + 0.08;
        m.receiveShadow = true;
        grp.add(m);
      }
    }

    // 2. Patches (stairs, ramps, disc)
    for (const p of guardPatches) {
      if (p.kind === 'plate') continue;
      if (p.kind === 'disc') {
        for (let i = 0; i < p.steps; i++) {
          const r = p.r - i * p.run;
          const stepMesh = new THREE.Mesh(
            new THREE.CylinderGeometry(r, r, 1.2, 40),
            new THREE.MeshLambertMaterial({ color: i % 2 ? 0xc4beb3 : 0xb3ada2, flatShading: true })
          );
          stepMesh.position.set(p.c[0], p.y0 + p.rise * (i + 1) - 0.6, p.c[1]);
          stepMesh.receiveShadow = true;
          stepMesh.castShadow = true;
          grp.add(stepMesh);
        }
        continue;
      }

      const at = (t, u) => [p.a[0][0] + p.n[0] * t + p.d[0] * u, p.a[0][1] + p.n[1] * t + p.d[1] * u];
      const L = t => p.u0 * t / (p.len || 1);
      const R = t => p.w + (p.u1 - p.w) * t / (p.len || 1);

      if (p.kind === 'ramp') {
        const a0 = at(0, L(0)), a1 = at(0, R(0)), b0 = at(p.len, L(p.len)), b1 = at(p.len, R(p.len));
        const pos = [
          a0[0], p.y0 + 0.05, a0[1], b0[0], p.y1 + 0.05, b0[1], b1[0], p.y1 + 0.05, b1[1],
          a0[0], p.y0 + 0.05, a0[1], b1[0], p.y1 + 0.05, b1[1], a1[0], p.y0 + 0.05, a1[1]
        ];
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.computeVertexNormals();
        const m = new THREE.Mesh(g, concreteMat);
        m.receiveShadow = true;
        grp.add(m);
        continue;
      }

      if (p.kind === 'stairs' && p.marks && p.marks.length) {
        const nSteps = p.marks.length;
        const treadPos = [];
        const riserPos = [];
        const muralPos = [];
        const muralUV = [];
        const stepRise = (p.y1 - p.y0) / Math.max(1, nSteps);

        for (let i = 0; i < nSteps; i++) {
          const [t0, t1, yRaw] = p.marks[i];
          const y = yRaw + 0.10;
          const yLow = y - stepRise;
          const a0 = at(t0, L(t0)), b0 = at(t0, R(t0));
          const a1 = at(t1, L(t1)), b1 = at(t1, R(t1));

          // Horizontal tread
          treadPos.push(
            a0[0], y, a0[1], a1[0], y, a1[1], b1[0], y, b1[1],
            a0[0], y, a0[1], b1[0], y, b1[1], b0[0], y, b0[1]
          );

          // Vertical riser
          if (p.paint === 'sea') {
            const v0 = i / nSteps, v1 = (i + 1) / nSteps;
            muralPos.push(
              a0[0], yLow, a0[1], b0[0], yLow, b0[1], b0[0], y, b0[1],
              a0[0], yLow, a0[1], b0[0], y, b0[1], a0[0], y, a0[1]
            );
            muralUV.push(0, v0, 1, v0, 1, v1, 0, v0, 1, v1, 0, v1);
          } else {
            riserPos.push(
              a0[0], yLow, a0[1], b0[0], yLow, b0[1], b0[0], y, b0[1],
              a0[0], yLow, a0[1], b0[0], y, b0[1], a0[0], y, a0[1]
            );
          }
        }

        if (treadPos.length) {
          const tg = new THREE.BufferGeometry();
          tg.setAttribute('position', new THREE.Float32BufferAttribute(treadPos, 3));
          tg.computeVertexNormals();
          const tm = new THREE.Mesh(tg, treadMat);
          tm.receiveShadow = true; tm.castShadow = true;
          grp.add(tm);
        }
        if (riserPos.length) {
          const rg = new THREE.BufferGeometry();
          rg.setAttribute('position', new THREE.Float32BufferAttribute(riserPos, 3));
          rg.computeVertexNormals();
          const rm = new THREE.Mesh(rg, riserMat);
          rm.receiveShadow = true;
          grp.add(rm);
        }
        if (muralPos.length) {
          const mg = new THREE.BufferGeometry();
          mg.setAttribute('position', new THREE.Float32BufferAttribute(muralPos, 3));
          mg.setAttribute('uv', new THREE.Float32BufferAttribute(muralUV, 2));
          mg.computeVertexNormals();
          const mm = new THREE.Mesh(mg, seaMuralMat);
          grp.add(mm);
        }

        // Solid concrete cheek walls anchoring staircase sides neatly into hillside
        const s0 = at(0, L(0)), s1 = at(p.len, L(p.len));
        const r0 = at(0, R(0)), r1 = at(p.len, R(p.len));
        const cheekPos = [];
        for (const [cA, cB] of [[s0, s1], [r0, r1]]) {
          cheekPos.push(
            cA[0], p.y0 - 2.2, cA[1], cB[0], p.y1 - 2.2, cB[1], cB[0], p.y1 + 0.15, cB[1],
            cA[0], p.y0 - 2.2, cA[1], cB[0], p.y1 + 0.15, cB[1], cA[0], p.y0 + 0.15, cA[1]
          );
        }
        const cg = new THREE.BufferGeometry();
        cg.setAttribute('position', new THREE.Float32BufferAttribute(cheekPos, 3));
        cg.computeVertexNormals();
        const cm = new THREE.Mesh(cg, new THREE.MeshLambertMaterial({ color: 0xc9bfb2, side: THREE.DoubleSide, flatShading: true }));
        grp.add(cm);
      }
    }

    // 3. Architectural concrete retaining walls & mountain-side grand staircase behind 圖資大樓!
    const wallMat = new THREE.MeshLambertMaterial({ color: 0xc2b8aa, flatShading: true });
    const capMat = new THREE.MeshLambertMaterial({ color: 0xe3dbd0, flatShading: true });
    const hedgeMat = new THREE.MeshLambertMaterial({ color: 0x567f42, flatShading: true });

    // North retaining wall behind 圖資大樓後方停車場 (Z = -151.5, X[6..96], 14.2m -> 19.2m)
    const northWall = new THREE.Mesh(new THREE.BoxGeometry(90, 5.2, 1.4), wallMat);
    northWall.position.set(51, 16.6, -151.5);
    northWall.castShadow = true; northWall.receiveShadow = true;
    grp.add(northWall);
    const northCap = new THREE.Mesh(new THREE.BoxGeometry(90.6, 0.35, 1.9), capMat);
    northCap.position.set(51, 19.35, -151.5);
    grp.add(northCap);
    const northHedge = new THREE.Mesh(new THREE.BoxGeometry(88, 1.2, 1.6), hedgeMat);
    northHedge.position.set(51, 20.0, -152.3);
    grp.add(northHedge);

    // East mountain-side retaining wall between 圖資/理工 lower court (14.6m) and 理工二道 upper terrace (21.4m)
    const eastWall = new THREE.Mesh(new THREE.BoxGeometry(1.6, 7.2, 74), wallMat);
    eastWall.position.set(99.5, 17.8, -99.0);
    eastWall.castShadow = true; eastWall.receiveShadow = true;
    grp.add(eastWall);
    const eastCap = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.38, 74.6), capMat);
    eastCap.position.set(99.5, 21.55, -99.0);
    grp.add(eastCap);
    const eastHedge = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.1, 62), hedgeMat);
    eastHedge.position.set(100.6, 22.1, -92.0);
    grp.add(eastHedge);

    // Grand stone hillside staircase connecting 圖資 lower court (X=86, Y=14.6) up to 理工二道 (X=101, Y=21.4)
    const stSteps = 16;
    for (let si = 0; si < stSteps; si++) {
      const f = si / stSteps;
      const sx = 86.5 + f * 13.5;
      const sy = 14.6 + f * 6.8;
      const step = new THREE.Mesh(new THREE.BoxGeometry(1.05, sy - 13.8, 8.6), si % 2 ? treadMat : concreteMat);
      step.position.set(sx, 13.8 + (sy - 13.8) * 0.5, -124.5);
      step.receiveShadow = true; step.castShadow = true;
      grp.add(step);
    }

    scene.add(grp);
  }

  function buildTunnelStructure(scene) {
    if (!tunnelMeta || tunnelMeta.pts.length < 2) return;
    const grp = new THREE.Group();
    const pts = tunnelMeta.pts;
    const hw = tunnelMeta.halfWidth;
    const th = tunnelMeta.height;

    const wallMat = new THREE.MeshLambertMaterial({ color: 0x3b3834, side: THREE.DoubleSide });
    const floorMat = new THREE.MeshLambertMaterial({
      map: window.NSYSU.textures.getRoadTexture('asphalt_clean')
    });
    const archTrimMat = new THREE.MeshLambertMaterial({ color: 0xa39a8d, side: THREE.DoubleSide, flatShading: true });
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xffd58a });
    tunnelLights = [];

    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len < 1) continue;
      const midX = (a[0] + b[0]) * 0.5;
      const midZ = (a[1] + b[1]) * 0.5;
      const infoA = getTunnelInfo(a[0], a[1]);
      const infoB = getTunnelInfo(b[0], b[1]);
      const yMid = (infoA.floorY + infoB.floorY) * 0.5;
      const dy = infoB.floorY - infoA.floorY;
      const segLen3D = Math.hypot(len, dy);
      const pitch = Math.atan2(dy, len);
      const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);

      const segGrp = new THREE.Group();
      segGrp.position.set(midX, yMid, midZ);
      segGrp.rotation.order = 'YZX';
      segGrp.rotation.y = -angle;
      segGrp.rotation.z = pitch;

      const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(segLen3D + 2.2, 0.5, hw * 2 + 0.4), floorMat);
      floorMesh.position.y = -0.23;
      segGrp.add(floorMesh);

      const cylGeo = new THREE.CylinderGeometry(hw + 0.15, hw + 0.15, segLen3D + 2.6, 20, 1, true, 0, Math.PI);
      cylGeo.rotateZ(Math.PI / 2);
      const archMesh = new THREE.Mesh(cylGeo, wallMat);
      archMesh.position.y = 2.0;
      segGrp.add(archMesh);

      const wallGeo = new THREE.PlaneGeometry(segLen3D + 2.6, 2.8);
      const leftW = new THREE.Mesh(wallGeo, wallMat); leftW.position.set(0, 1.0, -hw); segGrp.add(leftW);
      const rightW = new THREE.Mesh(wallGeo, wallMat); rightW.position.set(0, 1.0, hw); segGrp.add(rightW);

      const outerGeo = new THREE.CylinderGeometry(hw + 0.9, hw + 0.9, segLen3D + 2.6, 16, 1, true, 0, Math.PI);
      outerGeo.rotateZ(Math.PI / 2);
      const outerMesh = new THREE.Mesh(outerGeo, archTrimMat); outerMesh.position.y = 2.0; segGrp.add(outerMesh);

      const nLamps = Math.max(1, Math.floor(segLen3D / 22));
      for (let k = 0; k < nLamps; k++) {
        const lx = -segLen3D * 0.5 + (k + 0.5) * (segLen3D / nLamps);
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.16, 0.4), lampMat);
        lamp.position.set(lx, th - 0.15, 0);
        segGrp.add(lamp);
        if (k % 2 === 0 && tunnelLights.length < 6) {
          const ptL = new THREE.PointLight(0xffb85c, 0.9, 32);
          ptL.position.set(lx, th - 0.8, 0);
          segGrp.add(ptL);
          tunnelLights.push(ptL);
        }
      }
      grp.add(segGrp);
    }

    const signTex = window.NSYSU.textures.getTunnelSignTexture('西子灣隧道');
    const signMat = new THREE.MeshBasicMaterial({ map: signTex });
    const portalEnds = [
      { pt: pts[0], next: pts[1] },
      { pt: pts[pts.length - 1], next: pts[pts.length - 2] }
    ];
    for (const end of portalEnds) {
      const info = getTunnelInfo(end.pt[0], end.pt[1]);
      const angle = Math.atan2(end.pt[1] - end.next[1], end.pt[0] - end.next[0]);
      const pGrp = new THREE.Group();
      pGrp.position.set(end.pt[0], info.floorY, end.pt[1]);
      pGrp.rotation.y = -angle;

      const pillarGeo = new THREE.BoxGeometry(3.2, th + 2.8, 2.2);
      const pL = new THREE.Mesh(pillarGeo, archTrimMat); pL.position.set(0, (th + 2.8) * 0.5, -(hw + 1.0)); pL.castShadow = true; pGrp.add(pL);
      const pR = new THREE.Mesh(pillarGeo, archTrimMat); pR.position.set(0, (th + 2.8) * 0.5, hw + 1.0); pR.castShadow = true; pGrp.add(pR);
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.0, hw * 2 + 4.4), archTrimMat); lintel.position.set(0, th + 1.4, 0); lintel.castShadow = true; pGrp.add(lintel);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.4), signMat); sign.position.set(1.75, th + 1.4, 0); sign.rotation.y = Math.PI / 2; pGrp.add(sign);
      const signBack = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.4), signMat); signBack.position.set(-1.75, th + 1.4, 0); signBack.rotation.y = -Math.PI / 2; pGrp.add(signBack);

      // Flanking stone/concrete portal retaining wing-walls angled back into the hillside (clean tunnel mouth!)
      for (const side of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(1.6, th + 3.6, 7.2), archTrimMat);
        wing.position.set(-1.4, (th + 3.6) * 0.5, side * (hw + 5.0));
        wing.rotation.y = side * 0.38;
        wing.castShadow = true; wing.receiveShadow = true;
        pGrp.add(wing);
      }
      grp.add(pGrp);
    }

    scene.add(grp);
  }

  function buildOcean(scene) {
    const normalMap = window.NSYSU.textures.getWaterNormalCanvas();
    const oceanGeo = new THREE.PlaneGeometry(5400, 5400, 40, 40);
    oceanGeo.rotateX(-Math.PI / 2);

    // nsysu-guard vibrant Sizihwan turquoise (#2f8f98)
    oceanMat = new THREE.MeshStandardMaterial({
      color: 0x2f8f98,
      emissive: 0x0b2c32,
      emissiveIntensity: 0.16,
      roughness: 0.22,
      metalness: 0.28,
      normalMap,
      normalScale: new THREE.Vector2(0.32, 0.32),
      transparent: true,
      opacity: 0.94
    });

    oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    oceanMesh.position.set(-380, 0.0, 0);
    oceanMesh.receiveShadow = true;
    scene.add(oceanMesh);

    const foamMat = new THREE.MeshBasicMaterial({
      color: 0xeefbff, transparent: true, opacity: 0.45, depthWrite: false
    });
    const foamGeo = new THREE.BufferGeometry();
    const verts = [];
    for (const seg of coastSegs) {
      const dx = seg[2] - seg[0], dz = seg[3] - seg[1];
      const len = Math.hypot(dx, dz);
      if (len < 0.5) continue;
      const nx = -dz / len * 4.5, nz = dx / len * 4.5;
      verts.push(
        seg[0] - nx, 0.12, seg[1] - nz, seg[0] + nx, 0.12, seg[1] + nz, seg[2] - nx, 0.12, seg[3] - nz,
        seg[2] - nx, 0.12, seg[3] - nz, seg[0] + nx, 0.12, seg[1] + nz, seg[2] + nx, 0.12, seg[3] + nz
      );
    }
    if (verts.length > 0) {
      foamGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      scene.add(new THREE.Mesh(foamGeo, foamMat));
    }
  }

  function buildSkyAndLights(scene) {
    skyUniforms = {
      topColor: { value: new THREE.Color(0x6fb5dc) },
      horizonColor: { value: new THREE.Color(0xa9d8ea) },
      bottomColor: { value: new THREE.Color(0x7ca6b8) },
      sunDir: { value: new THREE.Vector3(-0.6, 0.5, 0.3).normalize() },
      sunColor: { value: new THREE.Color(0xfff0c4) }
    };
    const skyGeo = new THREE.SphereGeometry(2800, 32, 18);
    const skyMat = new THREE.ShaderMaterial({
      uniforms: skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 horizonColor;
        uniform vec3 bottomColor;
        uniform vec3 sunDir;
        uniform vec3 sunColor;
        varying vec3 vWorldPos;
        void main() {
          vec3 dir = normalize(vWorldPos);
          float h = dir.y;
          vec3 col = h >= 0.0
            ? mix(horizonColor, topColor, pow(clamp(h, 0.0, 1.0), 0.6))
            : mix(horizonColor, bottomColor, pow(clamp(-h, 0.0, 1.0), 0.45));
          float sunAmt = max(dot(dir, normalize(sunDir)), 0.0);
          col += sunColor * pow(sunAmt, 16.0) * 0.32;
          col += sunColor * pow(sunAmt, 180.0) * 0.9;
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    skyMesh = new THREE.Mesh(skyGeo, skyMat);
    scene.add(skyMesh);

    sunDisc = new THREE.Mesh(new THREE.SphereGeometry(60, 16, 16), new THREE.MeshBasicMaterial({ color: 0xfff0c4 }));
    scene.add(sunDisc);
    moonDisc = new THREE.Mesh(new THREE.SphereGeometry(42, 16, 16), new THREE.MeshBasicMaterial({ color: 0xe6f0ff }));
    scene.add(moonDisc);

    const starCount = 900;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 0.88 + 0.08);
      const r = 2400;
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi);
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starField = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 7, transparent: true, opacity: 0.0 }));
    scene.add(starField);

    cloudGroup = new THREE.Group();
    const cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.82 });
    for (let i = 0; i < 20; i++) {
      const cg = new THREE.Group();
      const puffs = 3 + Math.floor(Math.random() * 3);
      for (let p = 0; p < puffs; p++) {
        const s = 26 + Math.random() * 32;
        const puff = new THREE.Mesh(new THREE.BoxGeometry(s * 1.9, s * 0.52, s * 1.2), cloudMat);
        puff.position.set((p - puffs * 0.5) * 32, (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 20);
        cg.add(puff);
      }
      cg.position.set((Math.random() - 0.5) * 2800, 340 + Math.random() * 140, (Math.random() - 0.5) * 2800);
      cg.userData.speed = 3.5 + Math.random() * 5;
      cloudGroup.add(cg);
    }
    scene.add(cloudGroup);

    // nsysu-guard warm bright sunlit diorama lighting!
    hemiLight = new THREE.HemisphereLight(0xfff0dc, 0x7a6a62, 1.05);
    scene.add(hemiLight);

    dirLight = new THREE.DirectionalLight(0xffe2b8, 1.65);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.camera.near = 50;
    dirLight.shadow.camera.far = 2600;
    const d = 620;
    dirLight.shadow.camera.left = -d; dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d; dirLight.shadow.camera.bottom = -d;
    dirLight.shadow.bias = -0.0005;
    scene.add(dirLight);
    scene.add(dirLight.target);

    fillLight = new THREE.DirectionalLight(0xbde2f5, 0.35);
    fillLight.position.set(200, 120, -200);
    scene.add(fillLight);

    scene.fog = new THREE.FogExp2(0xa9d8ea, 0.00048);
  }

  function updateEnvironment(timeOfDay, dt, focusPos, scene) {
    timeElapsed += dt;
    if (oceanMat && oceanMat.normalMap) {
      oceanMat.normalMap.offset.x = (timeElapsed * 0.028) % 1;
      oceanMat.normalMap.offset.y = (timeElapsed * 0.018) % 1;
    }
    if (cloudGroup) {
      for (const cg of cloudGroup.children) {
        cg.position.x += cg.userData.speed * dt;
        if (cg.position.x > 1600) cg.position.x = -1600;
      }
    }

    const sunArc = ((timeOfDay - 6.0) / 12.0) * Math.PI;
    const sunElev = Math.sin(sunArc);
    const sunVec = new THREE.Vector3(Math.cos(sunArc) * 1800, sunElev * 1400, 420).normalize();
    if (sunDisc) { sunDisc.position.copy(sunVec).multiplyScalar(2350); sunDisc.visible = sunElev > -0.14; }
    if (moonDisc) { moonDisc.position.copy(sunVec).multiplyScalar(-2350); moonDisc.visible = sunElev < 0.08; }

    const fx = focusPos ? focusPos.x : 0;
    const fz = focusPos ? focusPos.z : 0;
    const keyVec = sunElev > -0.05 ? sunVec : sunVec.clone().negate();
    dirLight.position.set(fx + keyVec.x * 520, Math.max(80, keyVec.y * 520), fz + keyVec.z * 520);
    dirLight.target.position.set(fx, 0, fz);
    dirLight.target.updateMatrixWorld();

    const isNight = Math.max(0, Math.min(1, (-sunElev + 0.05) / 0.25));
    const sunsetFactor = Math.exp(-Math.pow((sunElev - 0.08) / 0.16, 2));
    const dayFactor = Math.max(0, Math.min(1, (sunElev - 0.02) / 0.35));

    const topDay = new THREE.Color(0x6fb5dc);
    const topSet = new THREE.Color(0x3a3b75);
    const topNight = new THREE.Color(0x060d1c);
    const horDay = new THREE.Color(0xa9d8ea);
    const horSet = new THREE.Color(0xf58c4e);
    const horNight = new THREE.Color(0x13223b);

    const topCol = topDay.clone().lerp(topSet, sunsetFactor * 0.85).lerp(topNight, isNight);
    const horCol = horDay.clone().lerp(horSet, sunsetFactor).lerp(horNight, isNight);
    const botCol = new THREE.Color(0x7ca6b8).lerp(new THREE.Color(0x08111e), isNight);

    skyUniforms.topColor.value.copy(topCol);
    skyUniforms.horizonColor.value.copy(horCol);
    skyUniforms.bottomColor.value.copy(botCol);
    skyUniforms.sunDir.value.copy(sunVec);
    skyUniforms.sunColor.value.copy(
      new THREE.Color(0xfff0c4).lerp(new THREE.Color(0xff7e38), sunsetFactor).multiplyScalar(1 - isNight * 0.9)
    );
    if (starField) starField.material.opacity = isNight * 0.92;

    dirLight.intensity = dayFactor * 1.32 + sunsetFactor * 0.92 + isNight * 0.38;
    dirLight.color.copy(
      new THREE.Color(0xffe2b8).lerp(new THREE.Color(0xff9f59), sunsetFactor).lerp(new THREE.Color(0x9ab8e8), isNight)
    );
    hemiLight.intensity = 0.28 + dayFactor * 0.68 + sunsetFactor * 0.28;
    hemiLight.color.copy(new THREE.Color(0xfff0dc).lerp(new THREE.Color(0xffb480), sunsetFactor * 0.5).lerp(new THREE.Color(0x2d4870), isNight));

    if (oceanMat) {
      oceanMat.color.copy(
        new THREE.Color(0x2f8f98).lerp(new THREE.Color(0x3a486b), sunsetFactor * 0.55).lerp(new THREE.Color(0x07192b), isNight)
      );
      oceanMat.emissive.copy(
        new THREE.Color(0x0b2c32).lerp(new THREE.Color(0x4a2414), sunsetFactor * 0.45).lerp(new THREE.Color(0x020810), isNight)
      );
    }

    if (scene && scene.fog) {
      scene.fog.color.copy(horCol);
      scene.fog.density = 0.00046 + sunsetFactor * 0.00018 + isNight * 0.00015;
    }

    const nightGlow = Math.max(0.05, isNight * 1.25 + sunsetFactor * 0.50);
    if (window.NSYSU.textures) window.NSYSU.textures.setNightEmissiveIntensity(nightGlow);
    return { isNight, sunsetFactor, dayFactor };
  }

  function initData(data) {
    worldData = data;
    dem = data.dem;
    coastSegs = [];
    for (const line of (data.coastline || [])) {
      for (let i = 0; i < line.length - 1; i++) {
        coastSegs.push([line[i][0], line[i][1], line[i + 1][0], line[i + 1][1]]);
      }
    }
    initGuardData();
    initTunnelData();
  }

  function buildScene(scene) {
    buildTerrainMesh(scene);
    buildGuardPatchesAndTerraces(scene);
    buildTunnelStructure(scene);
    buildOcean(scene);
    buildSkyAndLights(scene);
  }

  function init(scene, data) {
    initData(data);
    buildScene(scene);
  }

  // === Exact nsysu-guard Triangle-Grid Polygon Clipper & Draper ===
  // Clips any convex polygon [ [x, z, u, v], ... ] against the exact 3 families of grid lines
  // defining our PlaneGeometry triangles (FX, FZ, FD = FX + FZ).
  // Every output sub-polygon lies 100% strictly inside a SINGLE planar terrain triangle,
  // so lifting vertices to getMeshHeight(x,z) + lift yields MATHEMATICALLY ZERO clipping & gaps!
  function clipPolyHalfPlane(poly, fFn, lim, sign) {
    const out = [];
    const n = poly.length;
    for (let i = 0; i < n; i++) {
      const p = poly[i];
      const q = poly[(i + 1) % n];
      const a = (fFn(p) - lim) * sign;
      const b = (fFn(q) - lim) * sign;
      if (a >= -1e-7) out.push(p);
      if ((a > 1e-7 && b < -1e-7) || (a < -1e-7 && b > 1e-7)) {
        const t = a / (a - b);
        out.push([
          p[0] + (q[0] - p[0]) * t,
          p[1] + (q[1] - p[1]) * t,
          (p[2] || 0) + ((q[2] || 0) - (p[2] || 0)) * t,
          (p[3] || 0) + ((q[3] || 0) - (p[3] || 0)) * t
        ]);
      }
    }
    return out;
  }

  function splitByFunc(polys, fFn) {
    const res = [];
    for (let pi = 0; pi < polys.length; pi++) {
      const poly = polys[pi];
      let lo = Infinity, hi = -Infinity;
      for (let i = 0; i < poly.length; i++) {
        const v = fFn(poly[i]);
        if (v < lo) lo = v;
        if (v > hi) hi = v;
      }
      const kStart = Math.floor(lo + 1e-6);
      const kEnd = Math.ceil(hi - 1e-6) - 1;
      if (kStart >= kEnd) {
        res.push(poly);
        continue;
      }
      // Safety cap of 24 slices per polygon per axis so huge quads never explode
      const limEnd = Math.min(kEnd, kStart + 24);
      let rem = poly;
      for (let k = kStart; k < limEnd; k++) {
        const slice = clipPolyHalfPlane(rem, fFn, k + 1, -1);
        if (slice.length >= 3) res.push(slice);
        rem = clipPolyHalfPlane(rem, fFn, k + 1, 1);
        if (rem.length < 3) break;
      }
      if (rem.length >= 3) res.push(rem);
    }
    return res;
  }

  function drapePolyToAcc(poly, lift, acc, worldUVScale = 0) {
    if (!poly || poly.length < 3 || !acc) return;
    let pieces = [poly];
    if (guardBounds) {
      const gx0 = guardBounds.xMin, gz0 = guardBounds.zMin, st = guardBounds.step;
      const inBounds = poly.every(p => p[0] >= gx0 - 2 && p[0] <= guardBounds.xMax + 2 && p[1] >= gz0 - 2 && p[1] <= guardBounds.zMax + 2);
      if (inBounds) {
        const FX = p => (p[0] - gx0) / st;
        const FZ = p => (p[1] - gz0) / st;
        const FD = p => (p[0] - gx0) / st + (p[1] - gz0) / st;
        pieces = splitByFunc(pieces, FX);
        pieces = splitByFunc(pieces, FZ);
        pieces = splitByFunc(pieces, FD);
      }
    }
    for (let pi = 0; pi < pieces.length; pi++) {
      const q = pieces[pi];
      if (q.length < 3) continue;
      // Ensure upward (+Y) CCW winding in XZ plane: signed area (b-a)x(c-a) in (x,z) < 0 gives +Y normal
      const a = q[0], b = q[1], c = q[2];
      const crossY = (b[2] !== undefined ? 1 : 1) * ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
      const flip = crossY > 0;
      const base = acc.pos.length / 3;
      for (let i = 0; i < q.length; i++) {
        const pt = q[i];
        const vy = getMeshHeight(pt[0], pt[1]) + lift;
        acc.pos.push(pt[0], vy, pt[1]);
        if (worldUVScale > 0) {
          acc.uv.push(pt[0] / worldUVScale, pt[1] / worldUVScale);
        } else {
          acc.uv.push(pt[2] || 0, pt[3] || 0);
        }
      }
      for (let i = 1; i < q.length - 1; i++) {
        if (flip) acc.idx.push(base, base + i + 1, base + i);
        else acc.idx.push(base, base + i, base + i + 1);
      }
    }
  }

  return {
    init,
    initData,
    buildScene,
    getRawDemHeight,
    getTerrainHeight,
    getMeshHeight,
    getSurfaceHeight,
    drapePolyToAcc,
    getNormal,
    getTunnelInfo,
    getTunnelMeta: () => tunnelMeta,
    isInsideCampus,
    getGuardOffset: () => ({ dx: guardDX, dz: guardDZ }),
    distToCoast,
    updateEnvironment,
    getSunIntensity: () => dirLight ? dirLight.intensity : 1
  };
})();
