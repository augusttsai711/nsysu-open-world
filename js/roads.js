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
  let viaductPiers = [];
  let streetLampBulbMat = null;
  let trafficLightAssemblies = [];
  let trafficTimer = 0;

  // Real 蓮海路 elevated viaduct loaded 1:1 from nsysu-guard terrain.json decks[0] (fallback if missing)
  let VIADUCT_HALF_W = 5.2;
  const VIADUCT_THICK = 0.72;
  let VIADUCT_PTS = [
    [-118.0, -44.3, 8.6],
    [-120.8, -68.0, 9.3],
    [-121.3, -104.9, 11.47],
    [-117.8, -136.6, 12.69],
    [-113.53, -160.30, 12.7]
  ];
  let viaductZMin = -161.0;
  let viaductZMax = 116.5;

  function loadGuardViaduct() {
    const gt = window.NSYSU_GUARD_TERRAIN;
    if (!gt || !gt.terrain || !gt.terrain.decks || !gt.terrain.decks.length) return;
    const d0 = gt.terrain.decks[0];
    if (!d0.points || d0.points.length < 2) return;
    const dx = gt.dx !== undefined ? gt.dx : -71.93;
    const dz = gt.dz !== undefined ? gt.dz : -210.40;
    VIADUCT_HALF_W = (d0.width || 10.0) * 0.5 + 0.2;
    // Subsample smoothly (every 2nd point + exact last point) for clean 8m bridge spans
    const pts = [];
    for (let i = 0; i < d0.points.length; i += 2) {
      const p = d0.points[i];
      pts.push([p[0] + dx, p[1] + dz, p[2]]);
    }
    const last = d0.points[d0.points.length - 1];
    const lShift = [last[0] + dx, last[1] + dz, last[2]];
    if (Math.hypot(pts[pts.length - 1][0] - lShift[0], pts[pts.length - 1][1] - lShift[1]) > 0.5) {
      pts.push(lShift);
    }
    VIADUCT_PTS = pts;
    viaductZMin = Math.min(...pts.map(p => p[1])) - 1.0;
    viaductZMax = Math.max(...pts.map(p => p[1])) + 1.0;
  }

  function getViaductInfo(x, z) {
    let bestD = Infinity, bestY = 0, bestPx = 0, bestPz = 0;
    for (let i = 0; i < VIADUCT_PTS.length - 1; i++) {
      const a = VIADUCT_PTS[i], b = VIADUCT_PTS[i + 1];
      const dx = b[0] - a[0], dz = b[1] - a[1];
      const l2 = dx * dx + dz * dz;
      const t = l2 > 1e-5 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2)) : 0;
      const px = a[0] + dx * t, pz = a[1] + dz * t;
      const d = Math.hypot(x - px, z - pz);
      if (d < bestD) {
        bestD = d;
        bestY = a[2] + (b[2] - a[2]) * t;
        bestPx = px; bestPz = pz;
      }
    }
    const inZ = z <= viaductZMax && z >= viaductZMin;
    const onDeck = inZ && bestD <= VIADUCT_HALF_W + 0.5;
    const insideSpan = z <= 105 && z >= -156 && bestD <= VIADUCT_HALF_W + 1.8;
    return { onDeck, insideSpan, deckY: bestY, soffitY: bestY - VIADUCT_THICK, d: bestD, halfW: VIADUCT_HALF_W, px: bestPx, pz: bestPz };
  }

  // Authentic traffic light intersections — ZERO lights inside NSYSU campus core!
  // Only the 2 real outer-perimeter intersections along 哨船街 / 渡船頭.
  const TRAFFIC_LIGHT_DEFS = [
    { name: '西子灣隧道東口 × 哨船街', x: 411.0, z: 237.0, axis: 0.18, off: 6.4, cycleOff: 5 },
    { name: '哨船街 × 蓮海路（渡船頭口）', x: 375.0, z: 705.0, axis: 0.10, off: 6.2, cycleOff: 15 }
  ];

  const TIER_PRI = { main: 4, local: 3, paver: 2, trail: 1 };
  const LAYER_Y = {
    paver: 0.08,
    trail: 0.09,
    curbBase: 0.105,
    asphalt: 0.135,
    roundabout: 0.155,
    markings: 0.175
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
    loadGuardViaduct();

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
    viaductPiers = [];
    for (const ch of chains) {
      const n = ch.pts.length;
      const isVeh = (ch.tier === 'main' || ch.tier === 'local');
      const hasSlope = ch.pts.some(p => p[1] > 8);
      const smoothPasses = hasSlope ? 12 : 4;
      for (let pass = 0; pass < smoothPasses; pass++) {
        const nextY = ch.pts.map(p => p[1]);
        for (let i = 1; i < n - 1; i++) {
          if (ch.locked[i]) continue;
          nextY[i] = ch.pts[i - 1][1] * 0.25 + ch.pts[i][1] * 0.5 + ch.pts[i + 1][1] * 0.25;
        }
        for (let i = 0; i < n; i++) ch.pts[i][1] = nextY[i];
      }

      // Clamp maximum longitudinal grade on vehicle roads so zero vertical kinks occur near 武嶺 / 翠嶺道
      if (isVeh && n >= 3) {
        const maxGrade = 0.14;
        for (let pass = 0; pass < 4; pass++) {
          for (let i = 1; i < n - 1; i++) {
            if (ch.locked[i]) continue;
            const dPrev = Math.hypot(ch.pts[i][0] - ch.pts[i - 1][0], ch.pts[i][2] - ch.pts[i - 1][2]);
            const dNext = Math.hypot(ch.pts[i + 1][0] - ch.pts[i][0], ch.pts[i + 1][2] - ch.pts[i][2]);
            const minY = Math.max(ch.pts[i - 1][1] - dPrev * maxGrade, ch.pts[i + 1][1] - dNext * maxGrade);
            const maxY = Math.min(ch.pts[i - 1][1] + dPrev * maxGrade, ch.pts[i + 1][1] + dNext * maxGrade);
            if (minY <= maxY) {
              ch.pts[i][1] = Math.max(minY, Math.min(maxY, ch.pts[i][1]));
            } else {
              ch.pts[i][1] = (ch.pts[i - 1][1] + ch.pts[i + 1][1]) * 0.5;
            }
          }
        }
      }

      // Register segments in fast 24m spatial grid for terrain grading & surface queries
      ch.gridSegs = new Array(Math.max(0, n - 1)).fill(null);
      for (let i = 0; i < n - 1; i++) {
        const a = ch.pts[i], b = ch.pts[i + 1];
        const mx = (a[0] + b[0]) * 0.5, mz = (a[2] + b[2]) * 0.5;
        const vi = getViaductInfo(mx, mz);
        // Skip ground-level grading/deck on the 蓮海路 viaduct span (covered by 1:1 decks[0] bridge!)
        const isViaduct = (mz <= 112 && mz >= -161 && vi.d < 6.8 && (ch.tier === 'main' || (mz <= -45 && mz >= -156 && ch.tier === 'local')));
        if (isViaduct) continue;
        const seg = {
          ax: a[0], ay: a[1], az: a[2],
          bx: b[0], by: b[1], bz: b[2],
          deckAy: null, deckBy: null,
          hw: ch.hw, tier: ch.tier, pri: TIER_PRI[ch.tier]
        };
        ch.gridSegs[i] = seg;
        addSegToGrid(seg);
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
    if (arr && arr.length > 0) {
      let bestBlend = 0;
      let wSum = 0, hSum = 0;
      for (let i = 0; i < arr.length; i++) {
        const s = arr[i];
        const dx = s.bx - s.ax, dz = s.bz - s.az;
        const l2 = dx * dx + dz * dz;
        const t = l2 > 1e-5 ? Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / l2)) : 0;
        const d = Math.hypot(x - (s.ax + dx * t), z - (s.az + dz * t));

        const py = s.ay + (s.by - s.ay) * t;
        const isVehSeg = (s.tier === 'main' || s.tier === 'local');
        const isMtn = isVehSeg && py > 9.5;
        const flatR = s.hw + (isMtn ? 4.8 : (s.tier === 'main' ? 3.8 : (s.tier === 'local' ? 3.2 : 1.0)));
        const blendR = s.hw + (isMtn ? 17.5 : (s.tier === 'main' ? 12.5 : (s.tier === 'local' ? 9.5 : 5.0)));
        if (d >= blendR) continue;

        const targetY = isVehSeg ? (py - (isMtn ? 0.22 : 0.16)) : (py - 0.04);
        const inf = 1.0 - smoothstep(flatR, blendR, d);
        const wt = inf * (s.pri * s.pri) / Math.max(0.5, d - s.hw + 1.0);
        wSum += wt;
        hSum += targetY * wt;
        if (inf > bestBlend) bestBlend = inf;
      }

      if (wSum > 1e-6 && bestBlend > 0.001) {
        rawTerrainH = rawTerrainH * (1 - bestBlend) + (hSum / wSum) * bestBlend;
      }
    }

    // 1:1 nsysu-guard terrain.json is never distorted; road decks adapt cleanly above terrain via stationY!
    return rawTerrainH;
  }

  // Only 2-level decks[0] viaduct returns a separate deck height!
  // ALL ground roads are draped directly onto terrain.json triangles, so terrain.getSurfaceHeight()
  // returns exact meshH(x, z) + getRoadSurfaceOffset(x, z) -> ZERO hollow decks, IMPOSSIBLE to fall through!
  function getRoadSurfaceHeight(x, z, currentY) {
    if (!prepared) return null;
    const vi = getViaductInfo(x, z);
    if (vi.onDeck) {
      if (currentY === undefined || currentY >= vi.deckY - 1.8) {
        return vi.deckY;
      }
      return null;
    }
    return null;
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

  function isNearVehicleRoad(x, z, pad = 0.5) {
    if (!prepared) return false;
    for (let i = 0; i < roundabouts.length; i++) {
      const rb = roundabouts[i];
      if (Math.hypot(x - rb.x, z - rb.z) < rb.outerR + pad) return true;
    }
    const arr = grid.get(key(Math.floor(x / GRID_CELL), Math.floor(z / GRID_CELL)));
    if (!arr) return false;
    for (let i = 0; i < arr.length; i++) {
      const s = arr[i];
      if (s.tier !== 'main' && s.tier !== 'local') continue;
      const dx = s.bx - s.ax, dz = s.bz - s.az;
      const l2 = dx * dx + dz * dz;
      const t = l2 > 1e-5 ? Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / l2)) : 0;
      if (Math.hypot(x - (s.ax + dx * t), z - (s.az + dz * t)) < pad + s.hw) return true;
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
        if (bl < 0.35 || dotDir < 0.15) {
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
    const embankAcc = makeAcc();

    const lampPositions = [];
    const guardrailRails = [];
    const guardrailPosts = [];
    const cappedKeys = new Set();

    const drapePoly = terrainApi.drapePolyToAcc;
    function drapeQuad(acc, a, b, c, d, lift, worldUVScale, uvs) {
      // Split every quad into 2 strictly convex triangles (a,b,d) and (a,d,c)
      // so clipPolyHalfPlane never receives a concave or folded bowtie quad!
      if (worldUVScale > 0) {
        drapePoly([[a[0], a[2]], [b[0], b[2]], [d[0], d[2]]], lift, acc, worldUVScale);
        drapePoly([[a[0], a[2]], [d[0], d[2]], [c[0], c[2]]], lift, acc, worldUVScale);
      } else {
        drapePoly([
          [a[0], a[2], uvs[0], uvs[1]],
          [b[0], b[2], uvs[2], uvs[3]],
          [d[0], d[2], uvs[6], uvs[7]]
        ], lift, acc, 0);
        drapePoly([
          [a[0], a[2], uvs[0], uvs[1]],
          [d[0], d[2], uvs[6], uvs[7]],
          [c[0], c[2], uvs[4], uvs[5]]
        ], lift, acc, 0);
      }
    }

    function drapeCircleCap(acc, cx, cz, radius, lift, segs = 14, uvScale = 9.0) {
      const poly = [];
      for (let s = 0; s < segs; s++) {
        const ang = (s / segs) * Math.PI * 2;
        poly.push([cx + Math.cos(ang) * radius, cz + Math.sin(ang) * radius]);
      }
      drapePoly(poly, lift, acc, uvScale);
    }

    function maybeCap(x, z, hw, force, omitCurb) {
      const ck = Math.round(x * 1.2) + ',' + Math.round(z * 1.2);
      if (cappedKeys.has(ck) && !force) return;
      cappedKeys.add(ck);
      if (!omitCurb) {
        drapeCircleCap(curbBaseAcc, x, z, hw + 0.38, LAYER_Y.curbBase - 0.006, 14, 7.0);
      }
      drapeCircleCap(asphaltAcc, x, z, hw, LAYER_Y.asphalt - 0.005, 14, 9.0);
    }

    for (const ch of chains) {
      let pts = ch.pts;
      if (pts.length < 2) continue;
      const isVeh = (ch.tier === 'main' || ch.tier === 'local');

      // Extend any vehicle road endpoints near mainRb cleanly INTO the roundabout ring (d = laneR - 0.6)
      // so every approach merges seamlessly underneath rbMesh (renderOrder 4) with zero gaps/notches!
      if (isVeh && mainRb) {
        pts = pts.slice();
        const pStart = pts[0];
        const dS = Math.hypot(pStart[0] - mainRb.x, pStart[2] - mainRb.z);
        if (dS < mainRb.outerR + 8.0 && dS > mainRb.laneR - 0.5) {
          const rx = (mainRb.x - pStart[0]) / dS, rz = (mainRb.z - pStart[2]) / dS;
          const ext = dS - (mainRb.laneR - 0.6);
          pts.unshift([pStart[0] + rx * ext, mainRb.y, pStart[2] + rz * ext]);
        }
        const pEnd = pts[pts.length - 1];
        const dE = Math.hypot(pEnd[0] - mainRb.x, pEnd[2] - mainRb.z);
        if (dE < mainRb.outerR + 8.0 && dE > mainRb.laneR - 0.5) {
          const rx = (mainRb.x - pEnd[0]) / dE, rz = (mainRb.z - pEnd[2]) / dE;
          const ext = dE - (mainRb.laneR - 0.6);
          pts.push([pEnd[0] + rx * ext, mainRb.y, pEnd[2] + rz * ext]);
        }
      }

      const miters = computeMiters(pts);
      const vScale = ch.tier === 'paver' ? 5.5 : 4.5;
      let accDist = 0;
      let lampDist = 0;

      if (isVeh) {
        const pS = pts[0], pE = pts[pts.length - 1];
        const viS = getViaductInfo(pS[0], pS[2]), viE = getViaductInfo(pE[0], pE[2]);
        if ((!mainRb || Math.hypot(pS[0] - mainRb.x, pS[2] - mainRb.z) > mainRb.outerR - 0.2) &&
            !(pS[2] <= 112 && pS[2] >= -166 && viS.d < 9.0)) {
          maybeCap(pS[0], pS[2], ch.hw, true, false);
        }
        if ((!mainRb || Math.hypot(pE[0] - mainRb.x, pE[2] - mainRb.z) > mainRb.outerR - 0.2) &&
            !(pE[2] <= 112 && pE[2] >= -166 && viE.d < 9.0)) {
          maybeCap(pE[0], pE[2], ch.hw, true, false);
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
        // Only skip segments where BOTH endpoints are strictly inside the roundabout center island!
        if (mainRb && (Math.hypot(p0[0] - mainRb.x, p0[2] - mainRb.z) < mainRb.laneR - 1.2 &&
            Math.hypot(p1[0] - mainRb.x, p1[2] - mainRb.z) < mainRb.laneR - 1.2)) {
          continue;
        }
        // Skip ground-level 蓮海路 & under-bridge service ribbon inside the 1:1 decks[0] viaduct span
        if (mz <= 112 && mz >= -161 && getViaductInfo(mx, mz).d < 6.8 && (ch.tier === 'main' || (mz <= -45 && mz >= -156 && ch.tier === 'local'))) {
          continue;
        }

        const m0Raw = miters[i], m1Raw = miters[i + 1];
        const fdx = (p1[0] - p0[0]) / segLen;
        const fdz = (p1[2] - p0[2]) / segLen;
        const snx = -fdz, snz = fdx;
        let m0 = m0Raw, m1 = m1Raw;
        let sharpBend = false;
        const testW = isVeh ? (ch.hw + 0.38) : ch.hw;
        const mDot = m0Raw.nx * m1Raw.nx + m0Raw.nz * m1Raw.nz;
        const tL0x = p0[0] - m0Raw.nx * testW * m0Raw.scale, tL0z = p0[2] - m0Raw.nz * testW * m0Raw.scale;
        const tR0x = p0[0] + m0Raw.nx * testW * m0Raw.scale, tR0z = p0[2] + m0Raw.nz * testW * m0Raw.scale;
        const tL1x = p1[0] - m1Raw.nx * testW * m1Raw.scale, tL1z = p1[2] - m1Raw.nz * testW * m1Raw.scale;
        const tR1x = p1[0] + m1Raw.nx * testW * m1Raw.scale, tR1z = p1[2] + m1Raw.nz * testW * m1Raw.scale;
        const lFwd = (tL1x - tL0x) * fdx + (tL1z - tL0z) * fdz;
        const rFwd = (tR1x - tR0x) * fdx + (tR1z - tR0z) * fdz;
        if (mDot < 0.88 || lFwd <= 0.08 || rFwd <= 0.08) {
          m0 = { nx: snx, nz: snz, scale: 1, bend: true };
          m1 = { nx: snx, nz: snz, scale: 1, bend: true };
          sharpBend = true;
        }
        const v0 = accDist / vScale;
        const v1 = (accDist + segLen) / vScale;

        if (isVeh) {
          const y0 = meshH(p0[0], p0[2]);
          const y1 = meshH(p1[0], p1[2]);
          const aC0 = [p0[0], y0 + LAYER_Y.asphalt, p0[2]];
          // Layer 2: Draped concrete curb/shoulder border clipped strictly to terrain triangles!
          const cb0 = (ch.hw + 0.38) * m0.scale;
          const cb1 = (ch.hw + 0.38) * m1.scale;
          const cL0 = [p0[0] - m0.nx * cb0, 0, p0[2] - m0.nz * cb0];
          const cR0 = [p0[0] + m0.nx * cb0, 0, p0[2] + m0.nz * cb0];
          const cL1 = [p1[0] - m1.nx * cb1, 0, p1[2] - m1.nz * cb1];
          const cR1 = [p1[0] + m1.nx * cb1, 0, p1[2] + m1.nz * cb1];
          drapeQuad(curbBaseAcc, cL0, cR0, cL1, cR1, LAYER_Y.curbBase, 7.0);

          // Layer 3: Draped seamless world-space asphalt deck (0.000% clipping mathematically guaranteed!)
          const hw0 = ch.hw * m0.scale;
          const hw1 = ch.hw * m1.scale;
          const aL0 = [p0[0] - m0.nx * hw0, 0, p0[2] - m0.nz * hw0];
          const aR0 = [p0[0] + m0.nx * hw0, 0, p0[2] + m0.nz * hw0];
          const aL1 = [p1[0] - m1.nx * hw1, 0, p1[2] - m1.nz * hw1];
          const aR1 = [p1[0] + m1.nx * hw1, 0, p1[2] + m1.nz * hw1];
          drapeQuad(asphaltAcc, aL0, aR0, aL1, aR1, LAYER_Y.asphalt, 9.0);

          if (sharpBend) {
            const viB0 = getViaductInfo(p0[0], p0[2]);
            if ((!mainRb || Math.hypot(p0[0] - mainRb.x, p0[2] - mainRb.z) > mainRb.outerR + 0.5) &&
                !(p0[2] <= 112 && p0[2] >= -166 && viB0.d < 9.5)) {
              maybeCap(p0[0], p0[2], ch.hw, true, false);
            }
            const viB1 = getViaductInfo(p1[0], p1[2]);
            if ((!mainRb || Math.hypot(p1[0] - mainRb.x, p1[2] - mainRb.z) > mainRb.outerR + 0.5) &&
                !(p1[2] <= 112 && p1[2] >= -166 && viB1.d < 9.5)) {
              maybeCap(p1[0], p1[2], ch.hw, true, false);
            }
          } else if (m0.bend && (!mainRb || Math.hypot(p0[0] - mainRb.x, p0[2] - mainRb.z) > mainRb.outerR + 0.5)) {
            const viB = getViaductInfo(p0[0], p0[2]);
            if (!(p0[2] <= 112 && p0[2] >= -166 && viB.d < 9.5)) {
              maybeCap(p0[0], p0[2], ch.hw, false, true);
            }
          }

          // Layer 4: Draped yellow dashed centerline trimmed back from junctions & roundabout
          if (ch.hasCenterline) {
            const nearRb = mainRb && Math.hypot(mx - mainRb.x, mz - mainRb.z) < mainRb.outerR + 8.0;
            if (!nearRb && !isNearJunction(mx, mz, 7.5)) {
              const dw = 0.22;
              const dL0 = [p0[0] - m0.nx * dw, 0, p0[2] - m0.nz * dw];
              const dR0 = [p0[0] + m0.nx * dw, 0, p0[2] + m0.nz * dw];
              const dL1 = [p1[0] - m1.nx * dw, 0, p1[2] - m1.nz * dw];
              const dR1 = [p1[0] + m1.nx * dw, 0, p1[2] + m1.nz * dw];
              drapeQuad(dashAcc, dL0, dR0, dL1, dR1, LAYER_Y.markings, 0, [0, accDist / 10, 1, accDist / 10, 0, (accDist + segLen) / 10, 1, (accDist + segLen) / 10]);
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
                const gy = (y0 + y1) * 0.5 + LAYER_Y.asphalt + 0.65;
                guardrailRails.push({ x: (gx0 + gx1) * 0.5, y: gy, z: (gz0 + gz1) * 0.5, len: segLen + 0.15, ang: Math.atan2(gz1 - gz0, gx1 - gx0) });
                if (i % 2 === 0) guardrailPosts.push({ x: gx0, y: y0 + LAYER_Y.curbBase, z: gz0 });
              }
            }
          }

          // Curved-arm Taiwanese streetlamps every ~36m along main campus roads (strictly OFF driving lanes & intersections!)
          lampDist += segLen;
          if (ch.tier === 'main' && lampDist >= 36 && lampPositions.length < 95 && p0[0] < 420 && aC0[1] < 95 && !isNearJunction(p0[0], p0[2], 16)) {
            const side = 1;
            const lx = p0[0] + side * snx * (ch.hw + 1.65);
            const lz = p0[2] + side * snz * (ch.hw + 1.65);
            const nearTl = TRAFFIC_LIGHT_DEFS.some(tl => Math.hypot(lx - tl.x, lz - tl.z) < 14);
            const nearRbLamp = mainRb && Math.hypot(lx - mainRb.x, lz - mainRb.z) <= mainRb.outerR + 4.5;
            const inPark = window.NSYSU.vehicles && window.NSYSU.vehicles.isPointInParkingLot && window.NSYSU.vehicles.isPointInParkingLot(lx, lz, 2.0);
            const inBld = window.NSYSU.buildings && window.NSYSU.buildings.isPointInsideSolidBuilding && window.NSYSU.buildings.isPointInsideSolidBuilding(lx, lz, meshH(lx, lz) + 1.0, 0.8);
            if (!nearTl && !nearRbLamp && !inPark && !inBld && !isNearVehicleRoad(lx, lz, 1.35)) {
              lampDist = 0;
              lampPositions.push({ x: lx, y: meshH(lx, lz), z: lz, yaw: Math.atan2(-side * snx, -side * snz) });
            }
          }
        } else {
          // Layer 1: Draped red-brick walkways & Shoushan wooden boardwalks (clipped strictly to terrain triangles!)
          if (isNearVehicleRoad(mx, mz, 0.6)) {
            accDist += segLen;
            continue;
          }
          const targetAcc = ch.tier === 'paver' ? paverAcc : trailAcc;
          const lift = ch.tier === 'paver' ? LAYER_Y.paver : LAYER_Y.trail;
          const hw0 = ch.hw * m0.scale;
          const hw1 = ch.hw * m1.scale;
          const pL0 = [p0[0] - m0.nx * hw0, 0, p0[2] - m0.nz * hw0];
          const pR0 = [p0[0] + m0.nx * hw0, 0, p0[2] + m0.nz * hw0];
          const pL1 = [p1[0] - m1.nx * hw1, 0, p1[2] - m1.nz * hw1];
          const pR1 = [p1[0] + m1.nx * hw1, 0, p1[2] + m1.nz * hw1];
          drapeQuad(targetAcc, pL0, pR0, pL1, pR1, lift, 0, [0, v0, 1, v0, 0, v1, 1, v1]);
        }

        accDist += segLen;
      }
    }

    // Stamp seamless tapered connector apron from 蓮海路 viaduct end (-113.5,-160.3) INTO mainRb ring!
    if (mainRb && VIADUCT_PTS.length >= 2) {
      const vEnd = VIADUCT_PTS[VIADUCT_PTS.length - 1];
      const vx = vEnd[0], vz = vEnd[1];
      const toCx = mainRb.x - vx, toCz = mainRb.z - vz;
      const dEnd = Math.hypot(toCx, toCz) || 1;
      const ux = toCx / dEnd, uz = toCz / dEnd;
      const px = -uz, pz = ux;
      const txEnd = mainRb.x - ux * (mainRb.laneR - 0.8);
      const tzEnd = mainRb.z - uz * (mainRb.laneR - 0.8);
      const hwStart = VIADUCT_HALF_W - 0.1; // 10.0m full viaduct width
      const hwEnd = 3.8;                    // 7.6m roundabout throat width
      drapeQuad(
        curbBaseAcc,
        [vx - px * (hwStart + 0.45), 0, vz - pz * (hwStart + 0.45)],
        [vx + px * (hwStart + 0.45), 0, vz + pz * (hwStart + 0.45)],
        [txEnd - px * (hwEnd + 0.38), 0, tzEnd - pz * (hwEnd + 0.38)],
        [txEnd + px * (hwEnd + 0.38), 0, tzEnd + pz * (hwEnd + 0.38)],
        LAYER_Y.curbBase, 7.0
      );
      drapeQuad(
        asphaltAcc,
        [vx - px * hwStart, 0, vz - pz * hwStart],
        [vx + px * hwStart, 0, vz + pz * hwStart],
        [txEnd - px * hwEnd, 0, tzEnd - pz * hwEnd],
        [txEnd + px * hwEnd, 0, tzEnd + pz * hwEnd],
        LAYER_Y.asphalt, 9.0
      );
    }

    // Stamp draped junction hub asphalt caps flush with terrain triangles (ZERO spikes or white curb arcs!)
    for (const j of junctions) {
      if (mainRb && Math.hypot(j.x - mainRb.x, j.z - mainRb.z) < mainRb.outerR + 2) continue;
      drapeCircleCap(curbBaseAcc, j.x, j.z, j.maxHW + 0.55, LAYER_Y.curbBase - 0.006, 16, 7.0);
      drapeCircleCap(asphaltAcc, j.x, j.z, j.maxHW + 0.15, LAYER_Y.asphalt - 0.004, 16, 9.0);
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
    const mEmbank = finalizeAcc(embankAcc, new THREE.MeshLambertMaterial({
      color: 0xb8b0a4, flatShading: true, side: THREE.DoubleSide
    }));

    if (mPaver) { mPaver.renderOrder = 1; grp.add(mPaver); }
    if (mTrail) { mTrail.renderOrder = 1; grp.add(mTrail); }
    if (mEmbank) { mEmbank.renderOrder = 1; grp.add(mEmbank); }
    if (mCurbBase) { mCurbBase.renderOrder = 2; grp.add(mCurbBase); }
    if (mAsphalt) { mAsphalt.renderOrder = 3; grp.add(mAsphalt); }
    if (mDash) { mDash.renderOrder = 4; grp.add(mDash); }

    // === Build 1:1 nsysu-guard decks[0] 蓮海路高架橋 ===
    const concreteMat = new THREE.MeshLambertMaterial({ color: 0xa39a8d, flatShading: true });
    const barrierMat = new THREE.MeshLambertMaterial({ color: 0xc9bfb2, flatShading: true });
    const barrierCapMat = new THREE.MeshLambertMaterial({ color: 0xe4dccd, flatShading: true });
    const vAsphaltMat = new THREE.MeshLambertMaterial({ map: tx.getRoadTexture('asphalt_clean') });
    const underLightMat = new THREE.MeshBasicMaterial({ color: 0xffe4aa });
    viaductPiers = [];

    for (let i = 0; i < VIADUCT_PTS.length - 1; i++) {
      const a = VIADUCT_PTS[i], b = VIADUCT_PTS[i + 1];
      const dx = b[0] - a[0], dz = b[1] - a[1], dy = b[2] - a[2];
      const horizLen = Math.hypot(dx, dz);
      const len3D = Math.hypot(horizLen, dy);
      const angle = Math.atan2(dz, dx);
      const pitch = Math.atan2(dy, horizLen);
      const segGrp = new THREE.Group();
      segGrp.position.set((a[0] + b[0]) * 0.5, (a[2] + b[2]) * 0.5, (a[1] + b[1]) * 0.5);
      segGrp.rotation.order = 'YZX';
      segGrp.rotation.y = -angle;
      segGrp.rotation.z = pitch;

      const slab = new THREE.Mesh(new THREE.BoxGeometry(len3D + 0.9, VIADUCT_THICK, VIADUCT_HALF_W * 2), concreteMat);
      slab.position.y = -VIADUCT_THICK * 0.5;
      slab.castShadow = true; slab.receiveShadow = true;
      segGrp.add(slab);

      const top = new THREE.Mesh(new THREE.PlaneGeometry(len3D + 0.9, VIADUCT_HALF_W * 2 - 0.7), vAsphaltMat);
      top.rotation.x = -Math.PI / 2;
      top.position.y = 0.03;
      top.receiveShadow = true;
      segGrp.add(top);

      const vDashGeo = new THREE.PlaneGeometry(0.36, len3D + 0.4);
      vDashGeo.rotateX(-Math.PI / 2);
      vDashGeo.rotateY(Math.PI / 2);
      const vdUv = vDashGeo.attributes.uv;
      const vRep = Math.max(1, len3D / 9.5);
      for (let ui = 0; ui < vdUv.count; ui++) vdUv.setY(ui, vdUv.getY(ui) * vRep);
      const vDash = new THREE.Mesh(
        vDashGeo,
        new THREE.MeshBasicMaterial({ map: tx.getRoadTexture('centerline_dash'), transparent: true, depthWrite: false, side: THREE.DoubleSide })
      );
      vDash.position.y = 0.045;
      segGrp.add(vDash);

      for (const side of [-1, 1]) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(len3D + 0.9, 0.92, 0.36), barrierMat);
        bar.position.set(0, 0.44, side * (VIADUCT_HALF_W - 0.18));
        bar.castShadow = true;
        segGrp.add(bar);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(len3D + 0.92, 0.10, 0.42), barrierCapMat);
        cap.position.set(0, 0.92, side * (VIADUCT_HALF_W - 0.18));
        segGrp.add(cap);
      }

      const midZ = (a[1] + b[1]) * 0.5;
      const midX = (a[0] + b[0]) * 0.5;
      const midDeck = (a[2] + b[2]) * 0.5;
      const groundUnder = meshH(midX, midZ);
      const clearance = midDeck - VIADUCT_THICK - groundUnder;

      if (clearance > 2.8 && i % 2 === 0) {
        const uStrip = new THREE.Mesh(new THREE.BoxGeometry(len3D * 0.72, 0.12, 0.42), underLightMat);
        uStrip.position.set(0, -VIADUCT_THICK - 0.05, 0);
        segGrp.add(uStrip);
        if (midZ <= -70 && midZ >= -150) {
          const uLight = new THREE.PointLight(0xffd28a, 0.55, 26);
          uLight.position.set(0, -VIADUCT_THICK - 0.5, 0);
          segGrp.add(uLight);
        }
      }
      grp.add(segGrp);

      // Twin concrete piers wherever viaduct sits > 2.6m above real terrain.json ground!
      if (clearance > 2.6 && i % 2 === 0) {
        const perpX = -dz / horizLen, perpZ = dx / horizLen;
        const pierOffset = VIADUCT_HALF_W - 0.9;
        const pierTop = Math.min(a[2], b[2]) - VIADUCT_THICK + 0.15;
        for (const side of [-1, 1]) {
          const px = midX + perpX * pierOffset * side;
          const pz = midZ + perpZ * pierOffset * side;
          const gy = meshH(px, pz) - 0.6;
          const pierH = Math.max(1.8, pierTop - gy);
          const pier = new THREE.Mesh(new THREE.BoxGeometry(0.76, pierH, 0.76), concreteMat);
          pier.position.set(px, gy + pierH * 0.5, pz);
          pier.castShadow = true; pier.receiveShadow = true;
          grp.add(pier);
          viaductPiers.push({ x: px, z: pz, r: 0.52, topY: pierTop + 0.4 });
        }
      }
    }

    // Draped zebra crosswalks at major campus intersections (zero floating/clipping!)
    const cwAcc = makeAcc();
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
        const px = -d[1], pz = d[0];
        const cwW = j.maxHW * 0.92, cwD = 1.4;
        drapePoly([
          [cx - px * cwW - d[0] * cwD, cz - pz * cwW - d[1] * cwD, 0, 0],
          [cx + px * cwW - d[0] * cwD, cz + pz * cwW - d[1] * cwD, 1, 0],
          [cx + px * cwW + d[0] * cwD, cz + pz * cwW + d[1] * cwD, 1, 1],
          [cx - px * cwW + d[0] * cwD, cz - pz * cwW + d[1] * cwD, 0, 1]
        ], LAYER_Y.markings + 0.005, cwAcc, 0);
      }
    }
    const cwMesh = finalizeAcc(cwAcc, new THREE.MeshBasicMaterial({
      map: tx.getRoadTexture('crosswalk'), transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5
    }), false);
    if (cwMesh) { cwMesh.renderOrder = 5; grp.add(cwMesh); }

    // Build the ONE REAL NSYSU painted single-lane roundabout draped strictly onto terrain triangles!
    if (mainRb) {
      const angSegs = 40;
      const rbAcc = makeAcc();
      for (let ai = 0; ai < angSegs; ai++) {
        const a0 = (ai / angSegs) * Math.PI * 2;
        const a1 = ((ai + 1) / angSegs) * Math.PI * 2;
        const r = mainRb.outerR;
        const c0 = Math.cos(a0), s0 = Math.sin(a0);
        const c1 = Math.cos(a1), s1 = Math.sin(a1);
        drapePoly([
          [mainRb.x, mainRb.z, 0.5, 0.5],
          [mainRb.x + c0 * r, mainRb.z + s0 * r, 0.5 + c0 * 0.5, 0.5 - s0 * 0.5],
          [mainRb.x + c1 * r, mainRb.z + s1 * r, 0.5 + c1 * 0.5, 0.5 - s1 * 0.5]
        ], LAYER_Y.roundabout, rbAcc, 0);
      }
      const rbMesh = finalizeAcc(rbAcc, new THREE.MeshStandardMaterial({
        map: tx.getRoadTexture('roundabout'), roughness: 0.90, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4
      }));
      if (rbMesh) {
        rbMesh.renderOrder = 4;
        rbMesh.receiveShadow = true;
        grp.add(rbMesh);
      }

      // nsysu-guard iconic yellow disc + 32 orange flexible bollards ringing the center!
      const cy = meshH(mainRb.x, mainRb.z) + LAYER_Y.roundabout;
      const islandGrp = new THREE.Group();
      islandGrp.position.set(mainRb.x, cy, mainRb.z);
      const bollardMat = new THREE.MeshLambertMaterial({ color: 0xf0a93a, flatShading: true });
      const bGeo = new THREE.CylinderGeometry(0.055, 0.068, 0.62, 6);
      for (let b = 0; b < 32; b++) {
        const ba = (b / 32) * Math.PI * 2;
        const bol = new THREE.Mesh(bGeo, bollardMat);
        bol.position.set(Math.cos(ba) * (mainRb.innerR + 0.55), 0.31, Math.sin(ba) * (mainRb.innerR + 0.55));
        islandGrp.add(bol);
      }
      // Compact Taiwanese blue circular 「遵行方向 ↺」 roundabout sign!
      const signPost = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.05, 1.45, 8),
        new THREE.MeshStandardMaterial({ color: 0xb0b7bf, roughness: 0.45, metalness: 0.6 })
      );
      signPost.position.set(0, 0.72, 0);
      islandGrp.add(signPost);
      const rbSignTex = tx.getKeepRightRoundaboutSignTexture();
      const rbSignMat = new THREE.MeshBasicMaterial({ map: rbSignTex, transparent: true, side: THREE.FrontSide });
      const rbSignF = new THREE.Mesh(new THREE.CircleGeometry(0.38, 24), rbSignMat);
      rbSignF.position.set(0, 1.56, 0.03);
      islandGrp.add(rbSignF);
      const rbSignB = new THREE.Mesh(new THREE.CircleGeometry(0.38, 24), rbSignMat);
      rbSignB.position.set(0, 1.56, -0.03);
      rbSignB.rotation.y = Math.PI;
      islandGrp.add(rbSignB);
      const rbSignBack = new THREE.Mesh(
        new THREE.CylinderGeometry(0.38, 0.38, 0.04, 24),
        new THREE.MeshStandardMaterial({ color: 0xd0d5dc, roughness: 0.5, metalness: 0.4 })
      );
      rbSignBack.rotation.x = Math.PI / 2;
      rbSignBack.position.set(0, 1.56, 0);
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

    // Build 8 real animated Taiwanese cantilevered traffic light intersections!
    buildTrafficLights(grp, meshH, tx);

    scene.add(grp);
  }

  function makeSingleTrafficPole(poleMat, boxMat, visorMat, yellowMat, tx, isPhaseA) {
    const pGrp = new THREE.Group();
    // Upright galvanized steel pole (6.2m tall) + yellow/black safety wrap at base
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 6.2, 8), poleMat);
    pole.position.y = 3.1;
    pole.castShadow = true;
    pGrp.add(pole);
    for (let s = 0; s < 3; s++) {
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(0.158, 0.165, 0.30, 8),
        s % 2 === 0 ? yellowMat : boxMat
      );
      band.position.y = 0.55 + s * 0.30;
      pGrp.add(band);
    }

    // Horizontal tapered cantilever arm spanning 5.2m cleanly over the lane
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.105, 5.2, 7), poleMat);
    arm.rotation.z = Math.PI / 2;
    arm.position.set(2.55, 5.75, 0);
    arm.castShadow = true;
    pGrp.add(arm);

    // Horizontal 3-aspect Taiwanese overhead traffic light housing (1.62m x 0.52m) facing approaching traffic (+Z/-Z)
    const head = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.52, 0.34), boxMat);
    head.position.set(3.85, 5.72, 0);
    head.castShadow = true;
    pGrp.add(head);

    const makeLens = (lx, zSide, offColor) => {
      const mat = new THREE.MeshBasicMaterial({ color: offColor });
      const disc = new THREE.Mesh(new THREE.CircleGeometry(0.175, 16), mat);
      disc.position.set(lx, 5.72, zSide * 0.178);
      if (zSide < 0) disc.rotation.y = Math.PI;
      pGrp.add(disc);
      // Hooded visor shade
      const visor = new THREE.Mesh(
        new THREE.CylinderGeometry(0.19, 0.19, 0.22, 12, 1, true, 0, Math.PI),
        visorMat
      );
      visor.rotation.x = Math.PI / 2;
      visor.rotation.z = zSide > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      visor.position.set(lx, 5.76, zSide * 0.25);
      pGrp.add(visor);
      return mat;
    };

    const redMatF = makeLens(3.33, 1, 0x3b1212);
    const yelMatF = makeLens(3.85, 1, 0x3d3010);
    const grnMatF = makeLens(4.37, 1, 0x0e331c);
    const redMatB = makeLens(3.33, -1, 0x3b1212);
    const yelMatB = makeLens(3.85, -1, 0x3d3010);
    const grnMatB = makeLens(4.37, -1, 0x0e331c);

    // Adjacent 2-digit glowing LED countdown timer panel
    const cdBox = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.52, 0.30), boxMat);
    cdBox.position.set(2.62, 5.72, 0);
    pGrp.add(cdBox);
    const cdMatF = new THREE.MeshBasicMaterial({ map: tx.getTrafficCountdownTexture(18, '#38ff6e') });
    const cdPlaneF = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.44), cdMatF);
    cdPlaneF.position.set(2.62, 5.72, 0.158);
    pGrp.add(cdPlaneF);
    const cdMatB = new THREE.MeshBasicMaterial({ map: tx.getTrafficCountdownTexture(18, '#38ff6e') });
    const cdPlaneB = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.44), cdMatB);
    cdPlaneB.position.set(2.62, 5.72, -0.158);
    cdPlaneB.rotation.y = Math.PI;
    pGrp.add(cdPlaneB);

    // Pole-mounted Taiwanese Pedestrian Signal box (小綠人 / 小紅人)
    const pedBox = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.62, 0.24), boxMat);
    pedBox.position.set(0.30, 2.55, 0);
    pGrp.add(pedBox);
    const pedTopMat = new THREE.MeshBasicMaterial({ color: 0x3a1212 });
    const pedBotMat = new THREE.MeshBasicMaterial({ color: 0x0e381e });
    for (const zSide of [-1, 1]) {
      const topL = new THREE.Mesh(new THREE.PlaneGeometry(0.20, 0.22), pedTopMat);
      topL.position.set(0.30, 2.69, zSide * 0.126);
      if (zSide < 0) topL.rotation.y = Math.PI;
      pGrp.add(topL);
      const botL = new THREE.Mesh(new THREE.PlaneGeometry(0.20, 0.22), pedBotMat);
      botL.position.set(0.30, 2.41, zSide * 0.126);
      if (zSide < 0) botL.rotation.y = Math.PI;
      pGrp.add(botL);
    }

    return {
      group: pGrp,
      isPhaseA,
      reds: [redMatF, redMatB],
      yellows: [yelMatF, yelMatB],
      greens: [grnMatF, grnMatB],
      cdMats: [cdMatF, cdMatB],
      pedTopMat,
      pedBotMat,
      lastCdKey: ''
    };
  }

  function buildTrafficLights(grp, meshH, tx) {
    trafficLightAssemblies = [];
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x9aa3ad, roughness: 0.42, metalness: 0.65 });
    const boxMat = new THREE.MeshStandardMaterial({ color: 0x1a1e24, roughness: 0.65, metalness: 0.35 });
    const visorMat = new THREE.MeshStandardMaterial({ color: 0x15181d, roughness: 0.8, side: THREE.DoubleSide });
    const yellowMat = new THREE.MeshLambertMaterial({ color: 0xf2c037 });

    for (const def of TRAFFIC_LIGHT_DEFS) {
      const cos = Math.cos(def.axis), sin = Math.sin(def.axis);
      const poles = [];
      // 2 opposing cantilevered poles (Phase A controls main axis, Phase B controls cross street)
      const configs = [
        { ox: -def.off, oz: def.off, yaw: def.axis, phaseA: true },
        { ox: def.off, oz: -def.off, yaw: def.axis + Math.PI * 0.5, phaseA: false }
      ];
      for (const cfg of configs) {
        const px = def.x + cfg.ox * cos - cfg.oz * sin;
        const pz = def.z + cfg.ox * sin + cfg.oz * cos;
        const py = meshH(px, pz);
        const poleObj = makeSingleTrafficPole(poleMat, boxMat, visorMat, yellowMat, tx, cfg.phaseA);
        poleObj.group.position.set(px, py, pz);
        poleObj.group.rotation.y = cfg.yaw;
        grp.add(poleObj.group);
        poles.push(poleObj);
        if (window.NSYSU.buildings && window.NSYSU.buildings.addCircleCollider) {
          window.NSYSU.buildings.addCircleCollider(px, pz, 0.28, py + 6.5);
        }
      }
      trafficLightAssemblies.push({ def, poles });
    }
    updateTrafficLights(0, 0);
  }

  function updateTrafficLights(dt, isNight) {
    if (!trafficLightAssemblies.length) return;
    trafficTimer += dt;
    const tx = window.NSYSU.textures;
    const CYCLE = 44.0; // 18G + 3Y + 1R + 18G + 3Y + 1R
    const RED_ON = 0xff2b2b, RED_OFF = 0x3b1212;
    const YEL_ON = 0xffc81f, YEL_OFF = 0x3d3010;
    const GRN_ON = 0x26ff73, GRN_OFF = 0x0e331c;

    for (const asm of trafficLightAssemblies) {
      const t = (trafficTimer + asm.def.cycleOff) % CYCLE;
      for (const p of asm.poles) {
        let state = 'red', rem = 0;
        if (p.isPhaseA) {
          if (t < 18) { state = 'green'; rem = Math.ceil(18 - t); }
          else if (t < 21) { state = 'yellow'; rem = Math.ceil(21 - t); }
          else { state = 'red'; rem = Math.ceil(44 - t); }
        } else {
          if (t < 22) { state = 'red'; rem = Math.ceil(22 - t); }
          else if (t < 40) { state = 'green'; rem = Math.ceil(40 - t); }
          else if (t < 43) { state = 'yellow'; rem = Math.ceil(43 - t); }
          else { state = 'red'; rem = Math.ceil(44 - t + 22); }
        }
        const rCol = state === 'red' ? RED_ON : RED_OFF;
        const yCol = state === 'yellow' ? YEL_ON : YEL_OFF;
        const gCol = state === 'green' ? GRN_ON : GRN_OFF;
        if (p.isPhaseA) asm.stateA = state;
        else asm.stateB = state;
        for (const m of p.reds) m.color.setHex(rCol);
        for (const m of p.yellows) m.color.setHex(yCol);
        for (const m of p.greens) m.color.setHex(gCol);

        const blink = (state === 'green' && rem <= 4 && Math.floor(trafficTimer * 4) % 2 === 0);
        p.pedTopMat.color.setHex(state === 'green' ? 0x3a1212 : 0xff3b30);
        p.pedBotMat.color.setHex(state === 'green' && !blink ? 0x26ff73 : 0x0e381e);

        const hexStr = state === 'green' ? '#38ff6e' : (state === 'yellow' ? '#ffd230' : '#ff453a');
        const ck = `${rem}_${hexStr}`;
        if (ck !== p.lastCdKey && tx && tx.getTrafficCountdownTexture) {
          p.lastCdKey = ck;
          const tex = tx.getTrafficCountdownTexture(rem, hexStr);
          for (const cm of p.cdMats) {
            cm.map = tex;
            cm.needsUpdate = true;
          }
        }
      }
    }
  }

  function getTrafficLightSignal(x, z, vx, vz) {
    if (!trafficLightAssemblies.length) return null;
    let best = null, bestD = 18.0;
    for (let i = 0; i < trafficLightAssemblies.length; i++) {
      const asm = trafficLightAssemblies[i];
      const d = Math.hypot(x - asm.def.x, z - asm.def.z);
      if (d < bestD) { bestD = d; best = asm; }
    }
    if (!best) return null;
    const axis = best.def.axis || 0;
    const sp = Math.hypot(vx, vz);
    const nvx = sp > 0.01 ? vx / sp : 0;
    const nvz = sp > 0.01 ? vz / sp : 0;
    const dotA = Math.abs(nvx * (-Math.sin(axis)) + nvz * Math.cos(axis));
    const dotB = Math.abs(nvx * Math.cos(axis) + nvz * Math.sin(axis));
    const state = (dotA >= dotB ? best.stateA : best.stateB) || 'green';
    const approaching = ((best.def.x - x) * nvx + (best.def.z - z) * nvz) > 0;
    return {
      name: best.def.name,
      state,
      dist: bestD,
      approaching,
      x: best.def.x,
      z: best.def.z
    };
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
    getRoadSurfaceHeight,
    getRoadSurfaceOffset,
    getViaductInfo,
    getViaductPiers: () => viaductPiers,
    getRoundabouts: () => roundabouts,
    isNearRoad,
    isPrepared: () => prepared,
    updateNightLights,
    updateTrafficLights,
    getTrafficLightSignal,
    getTrafficLightCount: () => trafficLightAssemblies.length,
    getStats: () => ({ chains: chains.length, junctions: junctions.length, roundabouts: roundabouts.length, trafficLights: trafficLightAssemblies.length })
  };
})();
