/* NSYSU.io - Clean Layered Seamless Road Engine & Real OSM Marked Roundabout
 *
 * Key upgrades:
 * - Zero fake roundabouts: ONLY renders NSYSU's real OSM junction=roundabout
 *   at 蓮海路 / 學生活動中心口 (single-lane painted roundabout 單車道標線圓環).
 * - Zero ugly vertical brick retaining walls or stepped cliff lips cutting across lanes!
 * - Exact barycentric terrain-triangle matching (terrain.getMeshHeight) with 3-vertex-across
 *   (L - C - R) conforming road decks subdivided to <= 3m steps.
 * - CSG-style layered round-joined asphalt:
 *     Layer 1 (+0.026m): Filtered campus red-brick walkways & Shoushan wooden trails
 *     Layer 2 (+0.040m): Clean pale-concrete curb/shoulder border (width + 0.72m) + round caps
 *     Layer 3 (+0.056m): Seamless world-space aggregate dark asphalt (width) + round caps
 *       -> Curb border automatically appears ONLY along the true outer boundary!
 *     Layer 4 (+0.070m): Trimmed Taiwanese dashed yellow centerlines + zebra crosswalks
 * - Unified junction elevations (all meeting roads share exact endpoint height).
 */
window.NSYSU = window.NSYSU || {};

window.NSYSU.roads = (function () {
  const GRID_CELL = 24;
  const grid = new Map();
  let prepared = false;
  let chains = [];
  let junctions = [];
  let roundabouts = []; // Strictly 1 real OSM roundabout!
  let streetLampBulbMat = null;

  const TIER_PRI = { main: 4, local: 3, paver: 2, trail: 1 };
  const LAYER_Y = {
    trail: 0.16,
    paver: 0.16,
    curbBase: 0.20,
    asphalt: 0.27,
    roundabout: 0.28,
    markings: 0.31
  };

  function key(cx, cz) { return cx + ',' + cz; }

  function smoothstep(e0, e1, x) {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  }

  function polyLength(pts) {
    let sum = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      sum += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    }
    return sum;
  }

  function addSegToGrid(seg) {
    const pad = seg.hw + 9.0;
    const cx0 = Math.floor((Math.min(seg.ax, seg.bx) - pad) / GRID_CELL);
    const cx1 = Math.floor((Math.max(seg.ax, seg.bx) + pad) / GRID_CELL);
    const cz0 = Math.floor((Math.min(seg.az, seg.bz) - pad) / GRID_CELL);
    const cz1 = Math.floor((Math.max(seg.az, seg.bz) + pad) / GRID_CELL);
    for (let cx = cx0; cx <= cx1; cx++) {
      for (let cz = cz0; cz <= cz1; cz++) {
        const k = key(cx, cz);
        let arr = grid.get(k);
        if (!arr) { arr = []; grid.set(k, arr); }
        arr.push(seg);
      }
    }
  }

  function classifyRoad(r, rbCenter) {
    const n = r.name || '';
    const t = r.type || 'service';
    const len = polyLength(r.pts);

    // Real tunnel portal west connector (蓮海路 main campus entry)
    const touchesTunnel = r.pts.some(p => Math.hypot(p[0] - 122.7, p[1] - 148.8) < 12);

    if (['primary', 'secondary', 'tertiary', 'unclassified', 'residential'].includes(t) ||
        n.includes('蓮海路') || n.includes('柴山大路') || n.includes('翠亨道') || n.includes('翠嶺道') ||
        n.includes('中山大學海堤道路') || touchesTunnel) {
      // Narrow splitter legs within 32m of the single-lane roundabout so throats taper smoothly
      const nearRb = rbCenter && r.pts.some(p => Math.hypot(p[0] - rbCenter.x, p[1] - rbCenter.z) < 32);
      const isNarrowLeg = nearRb && len < 38;
      return {
        tier: 'main',
        width: isNarrowLeg ? 5.2 : 7.4,
        hasCenterline: !isNarrowLeg && !n.includes('翠亨道') && !n.includes('翠嶺道')
      };
    }
    if (['service', 'living_street'].includes(t)) {
      return { tier: 'local', width: 5.0, hasCenterline: false };
    }
    if (['pedestrian', 'cycleway', 'footway'].includes(t)) {
      if (len < 11) return null; // Skip noisy tiny sidewalk connector stubs
      return { tier: 'paver', width: t === 'pedestrian' ? 3.4 : 2.8, hasCenterline: false };
    }
    if (['steps', 'path', 'track'].includes(t)) {
      if (len < 12) return null;
      return { tier: 'trail', width: 2.3, hasCenterline: false };
    }
    return null;
  }

  function ptKey(p) {
    return Math.round(p[0] * 1.1) + ',' + Math.round(p[1] * 1.1);
  }

  function stitchWays(rawList) {
    const out = [];
    const groups = new Map();
    for (const r of rawList) {
      // Keep centerline & width flags separated so arteries don't merge width abruptly
      const gk = `${r.tier}_${Math.round(r.width * 10)}_${r.hasCenterline ? 1 : 0}`;
      if (!groups.has(gk)) groups.set(gk, []);
      groups.get(gk).push({
        ...r,
        pts: r.pts.map(p => [p[0], p[1]]),
        used: false
      });
    }

    for (const pool of groups.values()) {
      for (let i = 0; i < pool.length; i++) {
        if (pool[i].used) continue;
        pool[i].used = true;
        let cur = pool[i];
        let grew = true;
        while (grew) {
          grew = false;
          const sK = ptKey(cur.pts[0]);
          const eK = ptKey(cur.pts[cur.pts.length - 1]);
          if (sK === eK) break;
          for (let j = 0; j < pool.length; j++) {
            const cand = pool[j];
            if (cand.used) continue;
            const csK = ptKey(cand.pts[0]);
            const ceK = ptKey(cand.pts[cand.pts.length - 1]);
            if (eK === csK) {
              cur.pts = cur.pts.concat(cand.pts.slice(1));
              cand.used = true; grew = true; break;
            } else if (eK === ceK) {
              cur.pts = cur.pts.concat(cand.pts.slice(0, -1).reverse());
              cand.used = true; grew = true; break;
            } else if (sK === ceK) {
              cur.pts = cand.pts.slice(0, -1).concat(cur.pts);
              cand.used = true; grew = true; break;
            } else if (sK === csK) {
              cur.pts = cand.pts.slice(1).reverse().concat(cur.pts);
              cand.used = true; grew = true; break;
            }
          }
        }
        if (cur.pts.length >= 2) out.push(cur);
      }
    }
    return out;
  }

  // Smooth sharp vehicle corners (preserving endpoints!) and resample to <= 3.0m steps
  function smoothAndResample(pts, tier) {
    let cur = pts;
    if ((tier === 'main' || tier === 'local') && cur.length >= 3) {
      const rounded = [cur[0]];
      for (let i = 1; i < cur.length - 1; i++) {
        const a = cur[i - 1], b = cur[i], c = cur[i + 1];
        const l1 = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const l2 = Math.hypot(c[0] - b[0], c[1] - b[1]);
        if (l1 > 2.5 && l2 > 2.5) {
          const d1x = (b[0] - a[0]) / l1, d1z = (b[1] - a[1]) / l1;
          const d2x = (c[0] - b[0]) / l2, d2z = (c[1] - b[1]) / l2;
          const dot = Math.max(-1, Math.min(1, d1x * d2x + d1z * d2z));
          if (dot < 0.94 && dot > -0.75) {
            const cut = Math.min(l1 * 0.28, l2 * 0.28, 4.8);
            rounded.push([b[0] - d1x * cut, b[1] - d1z * cut]);
            rounded.push([b[0] + d2x * cut, b[1] + d2z * cut]);
            continue;
          }
        }
        rounded.push(b);
      }
      rounded.push(cur[cur.length - 1]);
      cur = rounded;
    }

    const maxStep = (tier === 'main' || tier === 'local') ? 3.0 : 3.5;
    const res = [cur[0]];
    for (let i = 0; i < cur.length - 1; i++) {
      const a = cur[i], b = cur[i + 1];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len < 0.4) continue;
      const steps = Math.max(1, Math.ceil(len / maxStep));
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        res.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }
    return res;
  }

  function prepare(data, terrainApi) {
    grid.clear();
    chains = [];
    junctions = [];
    roundabouts = [];
    prepared = false;

    // 1. Detect the ONE REAL OSM roundabout (junction=roundabout -> 蓮海路 / 學生活動中心 單車道標線圓環)
    const rbWays = (data.roads || []).filter(r => r.roundabout === true && r.pts && r.pts.length >= 2);
    if (rbWays.length > 0) {
      let sx = 0, sz = 0, cnt = 0;
      const allPts = [];
      for (const w of rbWays) {
        for (const p of w.pts) {
          sx += p[0]; sz += p[1]; cnt++;
          allPts.push(p);
        }
      }
      const rx = sx / cnt;
      const rz = sz / cnt;
      let rSum = 0;
      for (const p of allPts) rSum += Math.hypot(p[0] - rx, p[1] - rz);
      const laneR = Math.max(11.0, Math.min(14.0, rSum / cnt)); // ~12.6m exact OSM ring radius
      const hC = terrainApi.getRawDemHeight(rx, rz);
      const hS = terrainApi.getRawDemHeight(rx, rz + laneR);
      const hW = terrainApi.getRawDemHeight(rx - laneR, rz);
      const baseY = Math.max(1.0, hC * 0.45 + hS * 0.30 + hW * 0.25);
      roundabouts.push({
        id: 'rb_activity',
        name: '蓮海路標線圓環',
        x: rx,
        z: rz,
        laneR,
        outerR: laneR + 3.4,   // ~16.0m asphalt apron
        innerR: 5.0,           // neat low-profile center island
        y: baseY
      });
    } else {
      const rx = -106.3, rz = -181.9;
      roundabouts.push({
        id: 'rb_activity',
        name: '蓮海路標線圓環',
        x: rx, z: rz,
        laneR: 12.6, outerR: 16.0, innerR: 5.0,
        y: Math.max(1.0, terrainApi.getRawDemHeight(rx, rz))
      });
    }
    const mainRb = roundabouts[0];

    // 2. Collect & classify all real non-roundabout, non-tunnel OSM ways
    const rawList = [];
    for (const r of (data.roads || [])) {
      if (!r.pts || r.pts.length < 2) continue;
      if (r.tunnel || (r.name && r.name.includes('西子灣隧道'))) continue;
      if (r.roundabout === true) continue;
      if (r.type === 'corridor') continue;

      const cls = classifyRoad(r, mainRb);
      if (!cls) continue;

      let anyLand = false;
      for (const p of r.pts) {
        if (terrainApi.getRawDemHeight(p[0], p[1]) > 0.35) { anyLand = true; break; }
      }
      if (!anyLand) continue;

      rawList.push({
        tier: cls.tier,
        width: cls.width,
        hasCenterline: cls.hasCenterline,
        name: r.name || '',
        isSeawall: !!(r.name && r.name.includes('海堤')),
        pts: r.pts
      });
    }

    const stitched = stitchWays(rawList);
    const tm = terrainApi.getTunnelMeta();

    // 3. Smooth XY curves, sample DEM elevation, blend into real roundabout & tunnel portals
    for (const ch of stitched) {
      const smoothPts = smoothAndResample(ch.pts, ch.tier);
      if (smoothPts.length < 2) continue;

      const rawH = smoothPts.map(p => {
        let h = terrainApi.getRawDemHeight(p[0], p[1]);
        if (h <= 0.6) h = 0.55;
        else if (h < 2.2) h = 0.6 + (h - 0.6) * 0.9;

        // Blend smoothly into the single real roundabout
        if (mainRb) {
          const dRb = Math.hypot(p[0] - mainRb.x, p[1] - mainRb.z);
          if (dRb < mainRb.outerR + 24) {
            const bl = 1.0 - smoothstep(mainRb.outerR + 2, mainRb.outerR + 24, dRb);
            h = h * (1 - bl) + mainRb.y * bl;
          }
        }
        // Blend smoothly into 西子灣隧道 portals
        if (tm) {
          const ti = terrainApi.getTunnelInfo(p[0], p[1]);
          if (ti && ti.d < 16) {
            const endDist = Math.min(Math.abs(ti.s), Math.abs(ti.s - tm.totalLen));
            if (endDist < 24) {
              const bl = Math.max(0, 1 - endDist / 24) * Math.max(0, 1 - ti.d / 16);
              h = h * (1 - bl) + ti.floorY * bl;
            }
          }
        }
        return h;
      });

      chains.push({
        tier: ch.tier,
        width: ch.width,
        hw: ch.width * 0.5,
        hasCenterline: ch.hasCenterline,
        name: ch.name,
        isSeawall: ch.isSeawall,
        pts: smoothPts.map((p, i) => [p[0], rawH[i], p[1]]),
        locked: new Array(smoothPts.length).fill(false)
      });
    }

    // 4. Unify junction elevations across ALL meeting vehicle roads (zero step-cliffs!)
    const jBuckets = new Map();
    for (const ch of chains) {
      if (ch.tier !== 'main' && ch.tier !== 'local') continue;
      for (const idx of [0, ch.pts.length - 1]) {
        const p = ch.pts[idx];
        const jk = Math.round(p[0] / 4.2) + ',' + Math.round(p[2] / 4.2);
        let b = jBuckets.get(jk);
        if (!b) { b = { sx: 0, sy: 0, sz: 0, ws: 0, cnt: 0, maxHW: 0, hasMain: false, refs: [], dirs: [] }; jBuckets.set(jk, b); }
        const w = TIER_PRI[ch.tier];
        b.sx += p[0]; b.sy += p[1] * w; b.sz += p[2]; b.ws += w; b.cnt++;
        if (ch.hw > b.maxHW) b.maxHW = ch.hw;
        if (ch.tier === 'main') b.hasMain = true;
        b.refs.push({ ch, idx });
        const adj = ch.pts[idx === 0 ? 1 : idx - 1];
        const dx = adj[0] - p[0], dz = adj[2] - p[2];
        const dl = Math.hypot(dx, dz) || 1;
        b.dirs.push([dx / dl, dz / dl]);
      }
    }

    for (const b of jBuckets.values()) {
      const avgY = b.sy / b.ws;
      if (b.cnt >= 2) {
        const jx = b.sx / b.cnt, jz = b.sz / b.cnt;
        // Lock all meeting endpoints to the EXACT same unified elevation
        for (const ref of b.refs) {
          ref.ch.pts[ref.idx][1] = avgY;
          ref.ch.locked[ref.idx] = true;
        }
        junctions.push({
          x: jx, y: avgY, z: jz,
          maxHW: b.maxHW,
          isMajor: b.hasMain && b.cnt >= 3,
          dirs: b.dirs
        });
      }
    }

    // 5. Relax & longitudinally smooth each road's elevation keeping unified junctions locked!
    for (const ch of chains) {
      const n = ch.pts.length;
      for (let pass = 0; pass < 4; pass++) {
        const nextY = ch.pts.map(p => p[1]);
        for (let i = 1; i < n - 1; i++) {
          if (ch.locked[i]) continue;
          nextY[i] = ch.pts[i - 1][1] * 0.25 + ch.pts[i][1] * 0.5 + ch.pts[i + 1][1] * 0.25;
        }
        for (let i = 0; i < n; i++) ch.pts[i][1] = nextY[i];
      }

      // Register segments in fast 24m spatial grid for terrain grading & surface queries
      for (let i = 0; i < n - 1; i++) {
        const a = ch.pts[i], b = ch.pts[i + 1];
        addSegToGrid({
          ax: a[0], ay: a[1], az: a[2],
          bx: b[0], by: b[1], bz: b[2],
          hw: ch.hw, tier: ch.tier, pri: TIER_PRI[ch.tier]
        });
      }
    }

    prepared = true;
  }

  // Smooth terrain roadbed pre-grading (called while building the 255x319 terrain mesh!)
  function getGradedHeight(x, z, rawTerrainH) {
    if (!prepared) return rawTerrainH;

    // Flatten smoothly beneath the single real roundabout
    for (let i = 0; i < roundabouts.length; i++) {
      const rb = roundabouts[i];
      const d = Math.hypot(x - rb.x, z - rb.z);
      const flatR = rb.outerR + 3.0;
      const blendR = rb.outerR + 22.0;
      if (d < blendR) {
        const bl = 1.0 - smoothstep(flatR, blendR, d);
        rawTerrainH = rawTerrainH * (1 - bl) + rb.y * bl;
      }
    }

    const arr = grid.get(key(Math.floor(x / GRID_CELL), Math.floor(z / GRID_CELL)));
    if (!arr || arr.length === 0) return rawTerrainH;

    let bestBlend = 0;
    let wSum = 0, hSum = 0;
    for (let i = 0; i < arr.length; i++) {
      const s = arr[i];
      const dx = s.bx - s.ax, dz = s.bz - s.az;
      const l2 = dx * dx + dz * dz;
      const t = l2 > 1e-5 ? Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / l2)) : 0;
      const d = Math.hypot(x - (s.ax + dx * t), z - (s.az + dz * t));

      const flatR = s.hw + (s.tier === 'main' ? 1.4 : 0.9);
      const blendR = s.hw + (s.tier === 'main' ? 11.0 : (s.tier === 'local' ? 8.0 : 5.0));
      if (d >= blendR) continue;

      const py = s.ay + (s.by - s.ay) * t;
      const inf = 1.0 - smoothstep(flatR, blendR, d);
      const wt = inf * (s.pri * s.pri) / Math.max(0.5, d - s.hw + 1.0);
      wSum += wt;
      hSum += py * wt;
      if (inf > bestBlend) bestBlend = inf;
    }

    if (wSum <= 1e-6 || bestBlend <= 0.001) return rawTerrainH;
    return rawTerrainH * (1 - bestBlend) + (hSum / wSum) * bestBlend;
  }

  function getRoadSurfaceOffset(x, z) {
    if (!prepared) return 0;
    for (let i = 0; i < roundabouts.length; i++) {
      const rb = roundabouts[i];
      if (Math.hypot(x - rb.x, z - rb.z) <= rb.outerR + 0.3) return LAYER_Y.roundabout;
    }
    const arr = grid.get(key(Math.floor(x / GRID_CELL), Math.floor(z / GRID_CELL)));
    if (!arr) return 0;
    let best = 0;
    for (let i = 0; i < arr.length; i++) {
      const s = arr[i];
      const dx = s.bx - s.ax, dz = s.bz - s.az;
      const l2 = dx * dx + dz * dz;
      const t = l2 > 1e-5 ? Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / l2)) : 0;
      const d = Math.hypot(x - (s.ax + dx * t), z - (s.az + dz * t));
      if (d <= s.hw + 0.35) {
        const off = (s.tier === 'main' || s.tier === 'local') ? LAYER_Y.asphalt : LAYER_Y[s.tier];
        if (off > best) best = off;
      }
    }
    return best;
  }

  function isNearRoad(x, z, pad = 4.2) {
    if (!prepared) return false;
    for (let i = 0; i < roundabouts.length; i++) {
      const rb = roundabouts[i];
      if (Math.hypot(x - rb.x, z - rb.z) < rb.outerR + pad) return true;
    }
    const arr = grid.get(key(Math.floor(x / GRID_CELL), Math.floor(z / GRID_CELL)));
    if (!arr) return false;
    for (let i = 0; i < arr.length; i++) {
      const s = arr[i];
      const dx = s.bx - s.ax, dz = s.bz - s.az;
      const l2 = dx * dx + dz * dz;
      const t = l2 > 1e-5 ? Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / l2)) : 0;
      if (Math.hypot(x - (s.ax + dx * t), z - (s.az + dz * t)) < pad + s.hw) return true;
    }
    return false;
  }

  function isNearJunction(x, z, r) {
    for (let i = 0; i < junctions.length; i++) {
      if (Math.hypot(x - junctions[i].x, z - junctions[i].z) < r) return true;
    }
    return false;
  }

  function isNearOtherRoad(x, z, r, ownSegAx, ownSegAz) {
    const arr = grid.get(key(Math.floor(x / GRID_CELL), Math.floor(z / GRID_CELL)));
    if (!arr) return false;
    for (let i = 0; i < arr.length; i++) {
      const s = arr[i];
      if (s.tier !== 'main' && s.tier !== 'local') continue;
      if (Math.hypot(s.ax - ownSegAx, s.az - ownSegAz) < 6) continue;
      const dx = s.bx - s.ax, dz = s.bz - s.az;
      const l2 = dx * dx + dz * dz;
      const t = l2 > 1e-5 ? Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / l2)) : 0;
      if (Math.hypot(x - (s.ax + dx * t), z - (s.az + dz * t)) < r + s.hw) return true;
    }
    return false;
  }

  // Upward-facing (+Y) CCW quad accumulator
  function pushQuadWorldUV(acc, a, b, c, d, uvScale = 9.0) {
    const base = acc.pos.length / 3;
    acc.pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], d[0], d[1], d[2]);
    acc.uv.push(
      a[0] / uvScale, a[2] / uvScale,
      b[0] / uvScale, b[2] / uvScale,
      c[0] / uvScale, c[2] / uvScale,
      d[0] / uvScale, d[2] / uvScale
    );
    acc.idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
  }

  function pushQuadLocalUV(acc, a, b, c, d, u0, v0, u1, v1) {
    const base = acc.pos.length / 3;
    acc.pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], d[0], d[1], d[2]);
    acc.uv.push(u0, v0, u1, v0, u0, v1, u1, v1);
    acc.idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
  }

  // Conforming circular round cap (world-space UVs -> zero seams at bends & intersections!)
  function pushRoundCap(acc, cx, cz, radius, yLift, meshH, segs = 14, uvScale = 9.0) {
    const base = acc.pos.length / 3;
    const cy = meshH(cx, cz) + yLift;
    acc.pos.push(cx, cy, cz);
    acc.uv.push(cx / uvScale, cz / uvScale);
    for (let s = 0; s <= segs; s++) {
      const ang = (s / segs) * Math.PI * 2;
      const px = cx + Math.cos(ang) * radius;
      const pz = cz + Math.sin(ang) * radius;
      acc.pos.push(px, meshH(px, pz) + yLift, pz);
      acc.uv.push(px / uvScale, pz / uvScale);
    }
    for (let s = 1; s <= segs; s++) {
      // CCW upward (+Y) when increasing angle in XZ plane: (center, next, cur)
      acc.idx.push(base, base + s + 1, base + s);
    }
  }

  function finalizeAcc(acc, mat, receiveShadow = true) {
    if (acc.idx.length < 3) return null;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(acc.pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(acc.uv, 2));
    geo.setIndex(acc.idx);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = receiveShadow;
    mesh.castShadow = false;
    return mesh;
  }

  function computeMiters(pts) {
    const n = pts.length;
    const dirs = [];
    for (let i = 0; i < n - 1; i++) {
      const dx = pts[i + 1][0] - pts[i][0];
      const dz = pts[i + 1][2] - pts[i][2];
      const len = Math.hypot(dx, dz) || 1;
      dirs.push([-dz / len, dx / len]);
    }
    const out = [];
    for (let i = 0; i < n; i++) {
      if (i === 0) out.push({ nx: dirs[0][0], nz: dirs[0][1], scale: 1, bend: false });
      else if (i === n - 1) out.push({ nx: dirs[n - 2][0], nz: dirs[n - 2][1], scale: 1, bend: false });
      else {
        const n0 = dirs[i - 1], n1 = dirs[i];
        const dotDir = n0[0] * n1[0] + n0[1] * n1[1];
        let bx = n0[0] + n1[0], bz = n0[1] + n1[1];
        const bl = Math.hypot(bx, bz);
        if (bl < 0.08) {
          out.push({ nx: n0[0], nz: n0[1], scale: 1, bend: true });
        } else {
          bx /= bl; bz /= bl;
          const dot = bx * n0[0] + bz * n0[1];
          const sc = Math.min(1.55, 1 / Math.max(0.60, dot));
          out.push({ nx: bx, nz: bz, scale: sc, bend: dotDir < 0.992 });
        }
      }
    }
    return out;
  }

  function build(scene, terrainApi) {
    if (!prepared) return;
    const grp = new THREE.Group();
    const meshH = (x, z) => terrainApi.getMeshHeight ? terrainApi.getMeshHeight(x, z) : terrainApi.getTerrainHeight(x, z);
    const mainRb = roundabouts[0];
    const tMeta = terrainApi.getTunnelMeta();

    const makeAcc = () => ({ pos: [], uv: [], idx: [] });
    const curbBaseAcc = makeAcc();
    const asphaltAcc = makeAcc();
    const paverAcc = makeAcc();
    const trailAcc = makeAcc();
    const dashAcc = makeAcc();

    const lampPositions = [];
    const guardrailRails = [];
    const guardrailPosts = [];
    const cappedKeys = new Set();

    function maybeCap(x, z, hw, force) {
      const ck = Math.round(x * 1.2) + ',' + Math.round(z * 1.2);
      if (cappedKeys.has(ck) && !force) return;
      cappedKeys.add(ck);
      pushRoundCap(curbBaseAcc, x, z, hw + 0.38, LAYER_Y.curbBase, meshH, 14, 7.0);
      pushRoundCap(asphaltAcc, x, z, hw, LAYER_Y.asphalt, meshH, 14, 9.0);
    }

    for (const ch of chains) {
      const pts = ch.pts;
      if (pts.length < 2) continue;
      const miters = computeMiters(pts);
      const isVeh = (ch.tier === 'main' || ch.tier === 'local');
      const vScale = ch.tier === 'paver' ? 5.5 : 4.5;
      let accDist = 0;
      let lampDist = 0;

      // Round caps at endpoints of vehicle roads for clean joins
      if (isVeh) {
        const pS = pts[0], pE = pts[pts.length - 1];
        if (!mainRb || Math.hypot(pS[0] - mainRb.x, pS[2] - mainRb.z) > mainRb.outerR - 2) {
          maybeCap(pS[0], pS[2], ch.hw, true);
        }
        if (!mainRb || Math.hypot(pE[0] - mainRb.x, pE[2] - mainRb.z) > mainRb.outerR - 2) {
          maybeCap(pE[0], pE[2], ch.hw, true);
        }
      }

      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i], p1 = pts[i + 1];
        const segLen = Math.hypot(p1[0] - p0[0], p1[2] - p0[2]);
        if (segLen < 0.25) continue;

        const mx = (p0[0] + p1[0]) * 0.5;
        const mz = (p0[2] + p1[2]) * 0.5;

        // Keep 西子灣隧道 arch interior clean of cross-paths
        if (tMeta) {
          const ti = terrainApi.getTunnelInfo(mx, mz);
          if (ti && ti.d < 14 && ti.s > 3 && ti.s < tMeta.totalLen - 3) continue;
        }
        // Keep interior of the single real painted roundabout clean (except entering approach ends)
        if (mainRb && Math.hypot(p0[0] - mainRb.x, p0[2] - mainRb.z) < mainRb.outerR - 2.0 &&
            Math.hypot(p1[0] - mainRb.x, p1[2] - mainRb.z) < mainRb.outerR - 2.0) {
          continue;
        }

        const m0 = miters[i], m1 = miters[i + 1];
        const v0 = accDist / vScale;
        const v1 = (accDist + segLen) / vScale;

        if (isVeh) {
          // Layer 2: concrete curb/shoulder border (width + 0.76m total)
          const cb0 = (ch.hw + 0.38) * m0.scale;
          const cb1 = (ch.hw + 0.38) * m1.scale;
          const cL0 = [p0[0] - m0.nx * cb0, 0, p0[2] - m0.nz * cb0];
          const cC0 = [p0[0], 0, p0[2]];
          const cR0 = [p0[0] + m0.nx * cb0, 0, p0[2] + m0.nz * cb0];
          const cL1 = [p1[0] - m1.nx * cb1, 0, p1[2] - m1.nz * cb1];
          const cC1 = [p1[0], 0, p1[2]];
          const cR1 = [p1[0] + m1.nx * cb1, 0, p1[2] + m1.nz * cb1];
          cL0[1] = meshH(cL0[0], cL0[2]) + LAYER_Y.curbBase;
          cC0[1] = meshH(cC0[0], cC0[2]) + LAYER_Y.curbBase;
          cR0[1] = meshH(cR0[0], cR0[2]) + LAYER_Y.curbBase;
          cL1[1] = meshH(cL1[0], cL1[2]) + LAYER_Y.curbBase;
          cC1[1] = meshH(cC1[0], cC1[2]) + LAYER_Y.curbBase;
          cR1[1] = meshH(cR1[0], cR1[2]) + LAYER_Y.curbBase;
          pushQuadWorldUV(curbBaseAcc, cL0, cC0, cL1, cC1, 7.0);
          pushQuadWorldUV(curbBaseAcc, cC0, cR0, cC1, cR1, 7.0);

          // Layer 3: seamless world-space asphalt deck (3-vertex-across L-C-R conforming!)
          const hw0 = ch.hw * m0.scale;
          const hw1 = ch.hw * m1.scale;
          const aL0 = [p0[0] - m0.nx * hw0, 0, p0[2] - m0.nz * hw0];
          const aC0 = [p0[0], 0, p0[2]];
          const aR0 = [p0[0] + m0.nx * hw0, 0, p0[2] + m0.nz * hw0];
          const aL1 = [p1[0] - m1.nx * hw1, 0, p1[2] - m1.nz * hw1];
          const aC1 = [p1[0], 0, p1[2]];
          const aR1 = [p1[0] + m1.nx * hw1, 0, p1[2] + m1.nz * hw1];
          aL0[1] = meshH(aL0[0], aL0[2]) + LAYER_Y.asphalt;
          aC0[1] = meshH(aC0[0], aC0[2]) + LAYER_Y.asphalt;
          aR0[1] = meshH(aR0[0], aR0[2]) + LAYER_Y.asphalt;
          aL1[1] = meshH(aL1[0], aL1[2]) + LAYER_Y.asphalt;
          aC1[1] = meshH(aC1[0], aC1[2]) + LAYER_Y.asphalt;
          aR1[1] = meshH(aR1[0], aR1[2]) + LAYER_Y.asphalt;
          pushQuadWorldUV(asphaltAcc, aL0, aC0, aL1, aC1, 9.0);
          pushQuadWorldUV(asphaltAcc, aC0, aR0, aC1, aR1, 9.0);

          if (m0.bend && (!mainRb || Math.hypot(p0[0] - mainRb.x, p0[2] - mainRb.z) > mainRb.outerR - 1)) {
            maybeCap(p0[0], p0[2], ch.hw, false);
          }

          // Layer 4: crisp yellow dashed centerline trimmed back from junctions & roundabout
          if (ch.hasCenterline) {
            const nearRb = mainRb && Math.hypot(mx - mainRb.x, mz - mainRb.z) < mainRb.outerR + 8.0;
            if (!nearRb && !isNearJunction(mx, mz, 7.5)) {
              const dw = 0.22;
              const dL0 = [p0[0] - m0.nx * dw, meshH(p0[0], p0[2]) + LAYER_Y.markings, p0[2] - m0.nz * dw];
              const dR0 = [p0[0] + m0.nx * dw, meshH(p0[0], p0[2]) + LAYER_Y.markings, p0[2] + m0.nz * dw];
              const dL1 = [p1[0] - m1.nx * dw, meshH(p1[0], p1[2]) + LAYER_Y.markings, p1[2] - m1.nz * dw];
              const dR1 = [p1[0] + m1.nx * dw, meshH(p1[0], p1[2]) + LAYER_Y.markings, p1[2] + m1.nz * dw];
              pushQuadLocalUV(dashAcc, dL0, dR0, dL1, dR1, 0, accDist / 10, 1, (accDist + segLen) / 10);
            }
          }

          // Mountain guardrails ONLY on steep high-elevation outer cliff edges away from junctions!
          if (aC0[1] > 24 && !isNearJunction(mx, mz, 10) && guardrailRails.length < 280) {
            for (const side of [-1, 1]) {
              const ox = mx + side * m0.nx * (ch.hw + 0.55);
              const oz = mz + side * m0.nz * (ch.hw + 0.55);
              const farY = terrainApi.getRawDemHeight(ox + side * m0.nx * 5.0, oz + side * m0.nz * 5.0);
              if (aC0[1] - farY > 3.6 && !isNearOtherRoad(ox, oz, 6.0, p0[0], p0[2])) {
                const gx0 = p0[0] + side * m0.nx * (ch.hw + 0.45);
                const gz0 = p0[2] + side * m0.nz * (ch.hw + 0.45);
                const gx1 = p1[0] + side * m1.nx * (ch.hw + 0.45);
                const gz1 = p1[2] + side * m1.nz * (ch.hw + 0.45);
                const gy = (meshH(gx0, gz0) + meshH(gx1, gz1)) * 0.5 + 0.72;
                guardrailRails.push({ x: (gx0 + gx1) * 0.5, y: gy, z: (gz0 + gz1) * 0.5, len: segLen + 0.15, ang: Math.atan2(gz1 - gz0, gx1 - gx0) });
                if (i % 2 === 0) guardrailPosts.push({ x: gx0, y: meshH(gx0, gz0), z: gz0 });
              }
            }
          }

          // Curved-arm Taiwanese streetlamps every ~36m along main campus roads
          lampDist += segLen;
          if (ch.tier === 'main' && lampDist >= 36 && lampPositions.length < 95 && p0[0] < 420 && aC0[1] < 95 && !isNearJunction(p0[0], p0[2], 8)) {
            lampDist = 0;
            const side = 1;
            const lx = p0[0] + side * m0.nx * (ch.hw + 0.85);
            const lz = p0[2] + side * m0.nz * (ch.hw + 0.85);
            lampPositions.push({ x: lx, y: meshH(lx, lz), z: lz, yaw: Math.atan2(-side * m0.nx, -side * m0.nz) });
          }
        } else {
          // Layer 1: Conforming 3-vertex-across campus red-brick walkways & Shoushan wooden boardwalks
          const targetAcc = ch.tier === 'paver' ? paverAcc : trailAcc;
          const lift = ch.tier === 'paver' ? LAYER_Y.paver : LAYER_Y.trail;
          const hw0 = ch.hw * m0.scale;
          const hw1 = ch.hw * m1.scale;
          const pL0 = [p0[0] - m0.nx * hw0, 0, p0[2] - m0.nz * hw0];
          const pC0 = [p0[0], 0, p0[2]];
          const pR0 = [p0[0] + m0.nx * hw0, 0, p0[2] + m0.nz * hw0];
          const pL1 = [p1[0] - m1.nx * hw1, 0, p1[2] - m1.nz * hw1];
          const pC1 = [p1[0], 0, p1[2]];
          const pR1 = [p1[0] + m1.nx * hw1, 0, p1[2] + m1.nz * hw1];
          pL0[1] = meshH(pL0[0], pL0[2]) + lift;
          pC0[1] = meshH(pC0[0], pC0[2]) + lift;
          pR0[1] = meshH(pR0[0], pR0[2]) + lift;
          pL1[1] = meshH(pL1[0], pL1[2]) + lift;
          pC1[1] = meshH(pC1[0], pC1[2]) + lift;
          pR1[1] = meshH(pR1[0], pR1[2]) + lift;
          pushQuadLocalUV(targetAcc, pL0, pC0, pL1, pC1, 0, v0, 0.5, v1);
          pushQuadLocalUV(targetAcc, pC0, pR0, pC1, pR1, 0.5, v0, 1, v1);
        }

        accDist += segLen;
      }
    }

    // Stamp junction hub asphalt caps BEFORE finalizing so every T-junction / crossroad melts seamlessly!
    for (const j of junctions) {
      if (mainRb && Math.hypot(j.x - mainRb.x, j.z - mainRb.z) < mainRb.outerR + 2) continue;
      pushRoundCap(curbBaseAcc, j.x, j.z, j.maxHW + 0.55, LAYER_Y.curbBase, meshH, 16, 7.0);
      pushRoundCap(asphaltAcc, j.x, j.z, j.maxHW + 0.15, LAYER_Y.asphalt, meshH, 16, 9.0);
    }

    // Build layered meshes with guaranteed renderOrder & clean vertical separation -> ZERO green slits or curb bleed!
    const tx = window.NSYSU.textures;
    const mPaver = finalizeAcc(paverAcc, new THREE.MeshStandardMaterial({
      map: tx.getRoadTexture('paver'), roughness: 0.88, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
    }));
    const mTrail = finalizeAcc(trailAcc, new THREE.MeshStandardMaterial({
      map: tx.getRoadTexture('trail'), roughness: 0.94, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
    }));
    const mCurbBase = finalizeAcc(curbBaseAcc, new THREE.MeshStandardMaterial({
      map: tx.getRoadTexture('curb_flat'), roughness: 0.86, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
    }));
    const mAsphalt = finalizeAcc(asphaltAcc, new THREE.MeshStandardMaterial({
      map: tx.getRoadTexture('asphalt_clean'), roughness: 0.90, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3
    }));
    const mDash = finalizeAcc(dashAcc, new THREE.MeshBasicMaterial({
      map: tx.getRoadTexture('centerline_dash'), transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4
    }), false);

    if (mPaver) { mPaver.renderOrder = 1; grp.add(mPaver); }
    if (mTrail) { mTrail.renderOrder = 1; grp.add(mTrail); }
    if (mCurbBase) { mCurbBase.renderOrder = 2; grp.add(mCurbBase); }
    if (mAsphalt) { mAsphalt.renderOrder = 3; grp.add(mAsphalt); }
    if (mDash) { mDash.renderOrder = 4; grp.add(mDash); }

    // Zebra crosswalks at major campus intersections (skip inside roundabout!)
    const cwMat = new THREE.MeshBasicMaterial({
      map: tx.getRoadTexture('crosswalk'), transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5
    });
    for (const j of junctions) {
      if (!j.isMajor || j.x > 380 || j.y > 50) continue;
      if (mainRb && Math.hypot(j.x - mainRb.x, j.z - mainRb.z) < mainRb.outerR + 8) continue;
      const usedDirs = [];
      for (const d of j.dirs) {
        if (usedDirs.some(u => u[0] * d[0] + u[1] * d[1] > 0.72)) continue;
        usedDirs.push(d);
        if (usedDirs.length > 4) break;
        const cx = j.x + d[0] * (j.maxHW + 2.4);
        const cz = j.z + d[1] * (j.maxHW + 2.4);
        const cw = new THREE.Mesh(new THREE.PlaneGeometry(j.maxHW * 1.85, 2.8), cwMat);
        cw.rotation.x = -Math.PI / 2;
        cw.rotation.z = -Math.atan2(d[0], d[1]);
        cw.position.set(cx, meshH(cx, cz) + LAYER_Y.markings + 0.008, cz);
        grp.add(cw);
      }
    }

    // Build the ONE REAL NSYSU painted single-lane roundabout (蓮海路 / 學生活動中心 單車道標線圓環)
    if (mainRb) {
      const angSegs = 40;
      const radSegs = 6;
      const rbPos = [];
      const rbUV = [];
      const rbIdx = [];
      for (let ri = 0; ri <= radSegs; ri++) {
        const rFrac = ri / radSegs;
        const rad = rFrac * mainRb.outerR;
        for (let ai = 0; ai <= angSegs; ai++) {
          const ang = (ai / angSegs) * Math.PI * 2;
          const px = mainRb.x + Math.cos(ang) * rad;
          const pz = mainRb.z + Math.sin(ang) * rad;
          rbPos.push(px, meshH(px, pz) + LAYER_Y.roundabout, pz);
          // flipY=true maps v=1 to Canvas Top (-Z North), keeping CCW arrows un-mirrored!
          rbUV.push(0.5 + (Math.cos(ang) * rFrac) * 0.5, 0.5 - (Math.sin(ang) * rFrac) * 0.5);
        }
      }
      const stride = angSegs + 1;
      for (let ri = 0; ri < radSegs; ri++) {
        for (let ai = 0; ai < angSegs; ai++) {
          const a = ri * stride + ai;
          const b = a + 1;
          const c = (ri + 1) * stride + ai;
          const d = c + 1;
          rbIdx.push(a, c, b, b, c, d);
        }
      }
      const rbGeo = new THREE.BufferGeometry();
      rbGeo.setAttribute('position', new THREE.Float32BufferAttribute(rbPos, 3));
      rbGeo.setAttribute('uv', new THREE.Float32BufferAttribute(rbUV, 2));
      rbGeo.setIndex(rbIdx);
      rbGeo.computeVertexNormals();
      const rbMesh = new THREE.Mesh(rbGeo, new THREE.MeshStandardMaterial({
        map: tx.getRoadTexture('roundabout'), roughness: 0.90, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4
      }));
      rbMesh.renderOrder = 4;
      rbMesh.receiveShadow = true;
      grp.add(rbMesh);

      // Subtle low-profile inner center island (authentic Taiwanese campus標線圓環!)
      const cy = meshH(mainRb.x, mainRb.z) + LAYER_Y.roundabout;
      const islandGrp = new THREE.Group();
      islandGrp.position.set(mainRb.x, cy, mainRb.z);
      const lowCurb = new THREE.Mesh(
        new THREE.CylinderGeometry(mainRb.innerR, mainRb.innerR + 0.22, 0.20, 32),
        new THREE.MeshStandardMaterial({ color: 0xd4cfc7, roughness: 0.85 })
      );
      lowCurb.position.y = 0.08;
      lowCurb.receiveShadow = true;
      islandGrp.add(lowCurb);
      const lawn = new THREE.Mesh(
        new THREE.CylinderGeometry(mainRb.innerR - 0.35, mainRb.innerR - 0.28, 0.22, 28),
        new THREE.MeshStandardMaterial({ color: 0x3b6e34, roughness: 0.95 })
      );
      lawn.position.y = 0.11;
      lawn.receiveShadow = true;
      islandGrp.add(lawn);
      // Compact glowing yellow reflector bollard ring (no fake palm / no huge highway board!)
      const bollardMat = new THREE.MeshStandardMaterial({ color: 0xf4b632, emissive: 0xd48c00, emissiveIntensity: 0.35, roughness: 0.4 });
      for (let b = 0; b < 6; b++) {
        const ba = (b / 6) * Math.PI * 2;
        const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.72, 8), bollardMat);
        bol.position.set(Math.cos(ba) * (mainRb.innerR - 0.12), 0.38, Math.sin(ba) * (mainRb.innerR - 0.12));
        islandGrp.add(bol);
      }
      // Compact Taiwanese blue circular 「遵行方向 ↺」 roundabout sign facing approaching traffic!
      const signPost = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.045, 1.35, 8),
        new THREE.MeshStandardMaterial({ color: 0xb0b7bf, roughness: 0.45, metalness: 0.6 })
      );
      signPost.position.set(0, 0.72, mainRb.innerR * 0.62);
      islandGrp.add(signPost);
      const rbSignTex = tx.getKeepRightRoundaboutSignTexture();
      const rbSignMat = new THREE.MeshBasicMaterial({ map: rbSignTex, transparent: true, side: THREE.FrontSide });
      const rbSignF = new THREE.Mesh(new THREE.CircleGeometry(0.32, 24), rbSignMat);
      rbSignF.position.set(0, 1.48, mainRb.innerR * 0.62 + 0.03);
      islandGrp.add(rbSignF);
      const rbSignB = new THREE.Mesh(new THREE.CircleGeometry(0.32, 24), rbSignMat);
      rbSignB.position.set(0, 1.48, mainRb.innerR * 0.62 - 0.03);
      rbSignB.rotation.y = Math.PI;
      islandGrp.add(rbSignB);
      const rbSignBack = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, 0.04, 24),
        new THREE.MeshStandardMaterial({ color: 0xd0d5dc, roughness: 0.5, metalness: 0.4 })
      );
      rbSignBack.rotation.x = Math.PI / 2;
      rbSignBack.position.set(0, 1.48, mainRb.innerR * 0.62);
      islandGrp.add(rbSignBack);
      grp.add(islandGrp);
      mainRb.deckY = cy;
    }

    // Instanced mountain guardrails
    if (guardrailRails.length > 0) {
      const dummy = new THREE.Object3D();
      const railsMesh = new THREE.InstancedMesh(
        new THREE.BoxGeometry(1, 0.20, 0.09),
        new THREE.MeshStandardMaterial({ color: 0xe6e8eb, roughness: 0.45, metalness: 0.45 }),
        guardrailRails.length
      );
      for (let i = 0; i < guardrailRails.length; i++) {
        const r = guardrailRails[i];
        dummy.position.set(r.x, r.y, r.z);
        dummy.rotation.set(0, -r.ang, 0);
        dummy.scale.set(r.len, 1, 1);
        dummy.updateMatrix();
        railsMesh.setMatrixAt(i, dummy.matrix);
      }
      railsMesh.instanceMatrix.needsUpdate = true;
      grp.add(railsMesh);

      if (guardrailPosts.length > 0) {
        const pGeo = new THREE.BoxGeometry(0.10, 0.85, 0.10);
        pGeo.translate(0, 0.425, 0);
        const postsMesh = new THREE.InstancedMesh(pGeo, new THREE.MeshStandardMaterial({ color: 0x5c646d, roughness: 0.6, metalness: 0.5 }), guardrailPosts.length);
        for (let i = 0; i < guardrailPosts.length; i++) {
          const p = guardrailPosts[i];
          dummy.position.set(p.x, p.y, p.z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          postsMesh.setMatrixAt(i, dummy.matrix);
        }
        postsMesh.instanceMatrix.needsUpdate = true;
        grp.add(postsMesh);
      }
    }

    // Curved-arm Taiwanese streetlamps (InstancedMesh)
    if (lampPositions.length > 0) {
      const poleGeo = new THREE.CylinderGeometry(0.085, 0.14, 6.6, 7);
      poleGeo.translate(0, 3.3, 0);
      const armGeo = new THREE.BoxGeometry(0.10, 0.10, 1.75);
      armGeo.translate(0, 6.52, 0.78);
      const poleMat = new THREE.MeshStandardMaterial({ color: 0x3b444e, roughness: 0.55, metalness: 0.65 });
      const poles = new THREE.InstancedMesh(poleGeo, poleMat, lampPositions.length);
      const arms = new THREE.InstancedMesh(armGeo, poleMat, lampPositions.length);
      const bulbGeo = new THREE.BoxGeometry(0.30, 0.14, 0.52);
      bulbGeo.translate(0, 6.42, 1.54);
      streetLampBulbMat = new THREE.MeshStandardMaterial({
        color: 0xfff0cc, emissive: 0xffc66e, emissiveIntensity: 0.25, roughness: 0.2
      });
      const bulbs = new THREE.InstancedMesh(bulbGeo, streetLampBulbMat, lampPositions.length);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < lampPositions.length; i++) {
        const l = lampPositions[i];
        dummy.position.set(l.x, l.y, l.z);
        dummy.rotation.set(0, l.yaw, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        poles.setMatrixAt(i, dummy.matrix);
        arms.setMatrixAt(i, dummy.matrix);
        bulbs.setMatrixAt(i, dummy.matrix);
      }
      poles.instanceMatrix.needsUpdate = true;
      arms.instanceMatrix.needsUpdate = true;
      bulbs.instanceMatrix.needsUpdate = true;
      grp.add(poles);
      grp.add(arms);
      grp.add(bulbs);
    }

    scene.add(grp);
  }

  function updateNightLights(isNight, sunsetFactor) {
    if (streetLampBulbMat) {
      streetLampBulbMat.emissiveIntensity = 0.12 + isNight * 1.9 + sunsetFactor * 0.85;
    }
  }

  return {
    prepare,
    build,
    getGradedHeight,
    getRoadSurfaceOffset,
    getRoundabouts: () => roundabouts,
    isNearRoad,
    isPrepared: () => prepared,
    updateNightLights,
    getStats: () => ({ chains: chains.length, junctions: junctions.length, roundabouts: roundabouts.length })
  };
})();
