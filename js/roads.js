/* NSYSU.io - Engineered Road Network Engine
 * Features:
 * - OSM polyline stitching & curve smoothing (Chaikin corner rounding + max-6m resampling)
 * - Graded terrain roadbed elevation profiles (eliminates floating ribbons & steep cross-slopes)
 * - Fast 24m spatial hash grid for O(1) terrain grading & vegetation clearance
 * - Continuous mitered road decks (zero gaps / bowtie overlaps)
 * - 3D raised concrete curbs + solid hillside retaining embankment walls
 * - Seamless circular intersection hubs + zebra crosswalks at major campus junctions
 * - Mountain guardrails, coastal seawall railings, and curved-arm Taiwanese streetlamps
 */
window.NSYSU = window.NSYSU || {};

window.NSYSU.roads = (function () {
  const GRID_CELL = 24;
  const grid = new Map();
  let prepared = false;
  let chains = [];        // { tier, width, hw, name, isSeawall, pts: [[x,y,z], ...] }
  let junctions = [];     // { x, y, z, maxHW, isMajor, dirs: [[dx,dz], ...] }
  let streetLampBulbMat = null;

  const TIER_PRI = { main: 4, local: 3, paver: 2, trail: 1 };
  const TIER_DECK_Y = { main: 0.28, local: 0.24, paver: 0.20, trail: 0.18 };

  // 3 Real NSYSU Traffic Roundabouts (蓮海路三大標線/迎賓圓環!)
  const ROUNDABOUT_DEFS = [
    { id: 'rb_activity', name: '活動中心圓環', x: -115.0, z: -180.0, outerR: 13.5, innerR: 5.4, y: 0 },
    { id: 'rb_admin',    name: '校門迎賓圓環', x: 33.3,   z: 145.0,  outerR: 12.5, innerR: 4.8, y: 0 },
    { id: 'rb_south',    name: '海景操場圓環', x: -57.6,  z: 246.0,  outerR: 13.0, innerR: 5.0, y: 0 }
  ];
  let roundabouts = [];

  function key(cx, cz) { return cx + ',' + cz; }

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

  function classifyRoad(r) {
    const n = r.name || '';
    const t = r.type || 'service';
    if (['primary', 'secondary', 'tertiary', 'unclassified'].includes(t) ||
        n.includes('蓮海路') || n.includes('中山大學海堤道路')) {
      return { tier: 'main', width: Math.max(7.6, Math.min(8.8, r.width || 8.0)) };
    }
    if (['residential', 'living_street', 'service'].includes(t)) {
      return { tier: 'local', width: Math.max(5.2, Math.min(6.0, r.width || 5.4)) };
    }
    if (['pedestrian', 'footway', 'cycleway'].includes(t)) {
      return { tier: 'paver', width: Math.max(3.0, Math.min(3.8, r.width || 3.2)) };
    }
    return { tier: 'trail', width: Math.max(2.4, Math.min(2.8, r.width || 2.5)) };
  }

  function ptKey(p) {
    return Math.round(p[0] * 1.2) + ',' + Math.round(p[1] * 1.2);
  }

  // Stitch connected OSM ways of same tier into longer smooth polylines
  function stitchWays(rawList) {
    const byTier = { main: [], local: [], paver: [], trail: [] };
    for (const r of rawList) byTier[r.tier].push(r);

    const out = [];
    for (const tier of ['main', 'local', 'paver', 'trail']) {
      const pool = byTier[tier].map(r => ({
        tier, width: r.width, name: r.name, isSeawall: r.isSeawall,
        pts: r.pts.map(p => [p[0], p[1]]), used: false
      }));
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

  // Smooth sharp vehicle corners (preserving endpoints!) and resample max spacing to 6m
  function smoothAndResample(pts, tier) {
    let cur = pts;
    if ((tier === 'main' || tier === 'local') && cur.length >= 3) {
      const rounded = [cur[0]];
      for (let i = 1; i < cur.length - 1; i++) {
        const a = cur[i - 1], b = cur[i], c = cur[i + 1];
        const l1 = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const l2 = Math.hypot(c[0] - b[0], c[1] - b[1]);
        if (l1 > 3 && l2 > 3) {
          const d1x = (b[0] - a[0]) / l1, d1z = (b[1] - a[1]) / l1;
          const d2x = (c[0] - b[0]) / l2, d2z = (c[1] - b[1]) / l2;
          const dot = Math.max(-1, Math.min(1, d1x * d2x + d1z * d2z));
          if (dot < 0.94 && dot > -0.8) {
            const cut = Math.min(l1 * 0.24, l2 * 0.24, 5.5);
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

    const maxStep = (tier === 'main' || tier === 'local') ? 6.0 : 7.0;
    const res = [cur[0]];
    for (let i = 0; i < cur.length - 1; i++) {
      const a = cur[i], b = cur[i + 1];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len < 0.5) continue;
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
    prepared = false;

    const rawList = [];
    for (const r of (data.roads || [])) {
      if (!r.pts || r.pts.length < 2) continue;
      if (r.tunnel || (r.name && r.name.includes('西子灣隧道'))) continue;
      const cls = classifyRoad(r);
      // Drop pure offshore artifacts
      let anyLand = false;
      for (const p of r.pts) {
        if (terrainApi.getRawDemHeight(p[0], p[1]) > 0.35) { anyLand = true; break; }
      }
      if (!anyLand) continue;
      rawList.push({
        tier: cls.tier,
        width: cls.width,
        name: r.name || '',
        isSeawall: !!(r.name && r.name.includes('海堤')),
        pts: r.pts
      });
    }

    const stitched = stitchWays(rawList);
    const tm = terrainApi.getTunnelMeta();
    const junctionBuckets = new Map();

    // Initialize roundabout base elevations FIRST so all incoming roads smoothly ramp flush into them!
    roundabouts = ROUNDABOUT_DEFS.map(rb => {
      const hC = terrainApi.getRawDemHeight(rb.x, rb.z);
      const hS = terrainApi.getRawDemHeight(rb.x, rb.z + rb.outerR);
      const hW = terrainApi.getRawDemHeight(rb.x - rb.outerR, rb.z);
      let baseY = rb.id === 'rb_activity' ? (hC * 0.45 + hS * 0.30 + hW * 0.25) : hC;
      if (baseY <= 0.6) baseY = 1.0;
      else if (baseY < 2.2) baseY = 0.6 + (baseY - 0.6) * 0.9;
      return { ...rb, y: baseY, deckY: baseY + 0.34 };
    });

    for (const ch of stitched) {
      const smoothPts = smoothAndResample(ch.pts, ch.tier);
      if (smoothPts.length < 2) continue;

      // Sample raw terrain height & blend seamlessly into roundabouts + 西子灣隧道 portals!
      const rawH = smoothPts.map(p => {
        let h = terrainApi.getRawDemHeight(p[0], p[1]);
        if (h <= 0.6) h = 0.55;
        else if (h < 2.2) h = 0.6 + (h - 0.6) * 0.9;
        // Blend smoothly into nearby roundabout deck elevation (zero vertical cliff step!)
        for (let rbi = 0; rbi < roundabouts.length; rbi++) {
          const rb = roundabouts[rbi];
          const dRb = Math.hypot(p[0] - rb.x, p[1] - rb.z);
          if (dRb < rb.outerR + 24) {
            const bl = 1.0 - smoothstep(rb.outerR + 2, rb.outerR + 24, dRb);
            h = h * (1 - bl) + rb.y * bl;
          }
        }
        if (tm) {
          const ti = terrainApi.getTunnelInfo(p[0], p[1]);
          if (ti && ti.d < 16) {
            const endDist = Math.min(Math.abs(ti.s), Math.abs(ti.s - tm.totalLen));
            if (endDist < 22) {
              const bl = Math.max(0, 1 - endDist / 22) * Math.max(0, 1 - ti.d / 16);
              h = h * (1 - bl) + ti.floorY * bl;
            }
          }
        }
        return h;
      });

      // 3-pass longitudinal smoothing for silky mountain road grades (keeps endpoints anchored)
      let curH = rawH.slice();
      for (let pass = 0; pass < 3; pass++) {
        const nextH = curH.slice();
        for (let i = 1; i < curH.length - 1; i++) {
          nextH[i] = curH[i - 1] * 0.25 + curH[i] * 0.5 + curH[i + 1] * 0.25;
        }
        curH = nextH;
      }

      const pts3 = smoothPts.map((p, i) => [p[0], curH[i], p[1]]);
      const hw = ch.width * 0.5;
      chains.push({
        tier: ch.tier,
        width: ch.width,
        hw,
        name: ch.name,
        isSeawall: ch.isSeawall,
        pts: pts3
      });

      // Register segments in spatial grid
      for (let i = 0; i < pts3.length - 1; i++) {
        const a = pts3[i], b = pts3[i + 1];
        const seg = {
          ax: a[0], ay: a[1], az: a[2],
          bx: b[0], by: b[1], bz: b[2],
          hw, tier: ch.tier, pri: TIER_PRI[ch.tier]
        };
        addSegToGrid(seg);
      }

      // Collect endpoint candidates for vehicle road junctions
      if (ch.tier === 'main' || ch.tier === 'local') {
        const pFirst = pts3[0], pFirstN = pts3[1];
        const pLast = pts3[pts3.length - 1], pLastP = pts3[pts3.length - 2];
        const regEp = (p, pn) => {
          const jK = Math.round(p[0] / 3.8) + ',' + Math.round(p[2] / 3.8);
          let b = junctionBuckets.get(jK);
          if (!b) { b = { sx: 0, sy: 0, sz: 0, cnt: 0, maxHW: 0, hasMain: false, dirs: [] }; junctionBuckets.set(jK, b); }
          b.sx += p[0]; b.sy += p[1]; b.sz += p[2]; b.cnt++;
          if (hw > b.maxHW) b.maxHW = hw;
          if (ch.tier === 'main') b.hasMain = true;
          const dx = pn[0] - p[0], dz = pn[2] - p[2];
          const dl = Math.hypot(dx, dz) || 1;
          b.dirs.push([dx / dl, dz / dl]);
        };
        regEp(pFirst, pFirstN);
        regEp(pLast, pLastP);
      }
    }

    // Finalize junctions (>= 2 meeting vehicle road ends)
    for (const b of junctionBuckets.values()) {
      if (b.cnt >= 2) {
        junctions.push({
          x: b.sx / b.cnt,
          y: b.sy / b.cnt,
          z: b.sz / b.cnt,
          maxHW: b.maxHW,
          isMajor: b.hasMain && b.cnt >= 3,
          dirs: b.dirs
        });
      }
    }

    prepared = true;
  }

  function smoothstep(edge0, edge1, x) {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  }

  // O(1) spatial hash terrain roadbed grading (includes flat roundabout aprons!)
  function getGradedHeight(x, z, rawTerrainH) {
    if (!prepared) return rawTerrainH;

    // Roundabout flat grading prioritized first so incoming roads meet smoothly
    for (let i = 0; i < roundabouts.length; i++) {
      const rb = roundabouts[i];
      const d = Math.hypot(x - rb.x, z - rb.z);
      const flatR = rb.outerR + 3.0;
      const blendR = rb.outerR + 13.0;
      if (d < blendR) {
        const bl = 1.0 - smoothstep(flatR, blendR, d);
        rawTerrainH = rawTerrainH * (1 - bl) + (rb.y - 0.12) * bl;
      }
    }

    const arr = grid.get(key(Math.floor(x / GRID_CELL), Math.floor(z / GRID_CELL)));
    if (!arr || arr.length === 0) return rawTerrainH;

    let bestBlend = 0;
    let bestPri = 0;
    let wSum = 0, hSum = 0;

    for (let i = 0; i < arr.length; i++) {
      const s = arr[i];
      const dx = s.bx - s.ax, dz = s.bz - s.az;
      const l2 = dx * dx + dz * dz;
      const t = l2 > 1e-5 ? Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / l2)) : 0;
      const px = s.ax + dx * t;
      const pz = s.az + dz * t;
      const d = Math.hypot(x - px, z - pz);

      const flatR = s.hw + (s.tier === 'main' ? 1.1 : 0.7);
      const blendR = s.hw + (s.tier === 'main' ? 8.5 : (s.tier === 'local' ? 6.5 : 4.0));
      if (d >= blendR) continue;

      const py = s.ay + (s.by - s.ay) * t - 0.04;
      const influence = 1.0 - smoothstep(flatR, blendR, d);

      // Weight higher-tier roads strongly so main roads dominate crossings cleanly
      const wt = influence * (s.pri * s.pri) / (Math.max(0.5, d - s.hw + 1.0));
      wSum += wt;
      hSum += py * wt;
      if (influence > bestBlend || (influence === bestBlend && s.pri > bestPri)) {
        bestBlend = influence;
        bestPri = s.pri;
      }
    }

    if (wSum <= 1e-6 || bestBlend <= 0.001) return rawTerrainH;
    const roadTargetH = hSum / wSum;
    return rawTerrainH * (1 - bestBlend) + roadTargetH * bestBlend;
  }

  // Returns exact roundabout deck Y if standing inside any roundabout apron
  function getRoundaboutDeckY(x, z) {
    if (!prepared) return null;
    for (let i = 0; i < roundabouts.length; i++) {
      const rb = roundabouts[i];
      if (Math.hypot(x - rb.x, z - rb.z) <= rb.outerR + 0.5) {
        return rb.deckY;
      }
    }
    return null;
  }

  // Returns deck height offset above terrain so player shoes & MMBCU wheels sit flush (zero sinking!)
  function getRoadSurfaceOffset(x, z) {
    if (!prepared) return 0;
    for (let i = 0; i < roundabouts.length; i++) {
      const rb = roundabouts[i];
      if (Math.hypot(x - rb.x, z - rb.z) <= rb.outerR + 0.3) return 0.34;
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
      if (d <= s.hw + 0.15) {
        const off = TIER_DECK_Y[s.tier];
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
      const d = Math.hypot(x - (s.ax + dx * t), z - (s.az + dz * t));
      if (d < pad + s.hw) return true;
    }
    return false;
  }

  // Helper to push a quad into a merged BufferGeometry accumulator (CCW upward +Y normal!)
  function pushQuad(acc, a, b, c, d, u0, v0, u1, v1) {
    const base = acc.pos.length / 3;
    acc.pos.push(
      a[0], a[1], a[2],
      b[0], b[1], b[2],
      c[0], c[1], c[2],
      d[0], d[1], d[2]
    );
    acc.uv.push(u0, v0, u1, v0, u0, v1, u1, v1);
    acc.idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
  }

  function finalizeAcc(acc, mat, receiveShadow = true, castShadow = false) {
    if (acc.idx.length < 3) return null;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(acc.pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(acc.uv, 2));
    geo.setIndex(acc.idx);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = receiveShadow;
    mesh.castShadow = castShadow;
    return mesh;
  }

  // Compute clamped mitered side vectors for every vertex in a polyline
  function computeMiters(pts) {
    const n = pts.length;
    const dirs = [];
    for (let i = 0; i < n - 1; i++) {
      const dx = pts[i + 1][0] - pts[i][0];
      const dz = pts[i + 1][2] - pts[i][2];
      const len = Math.hypot(dx, dz) || 1;
      dirs.push([-dz / len, dx / len]); // left-hand normal in XZ plane
    }
    const miters = [];
    for (let i = 0; i < n; i++) {
      if (i === 0) miters.push({ nx: dirs[0][0], nz: dirs[0][1], scale: 1 });
      else if (i === n - 1) miters.push({ nx: dirs[n - 2][0], nz: dirs[n - 2][1], scale: 1 });
      else {
        const n0 = dirs[i - 1], n1 = dirs[i];
        let bx = n0[0] + n1[0], bz = n0[1] + n1[1];
        const bl = Math.hypot(bx, bz);
        if (bl < 0.05) {
          miters.push({ nx: n0[0], nz: n0[1], scale: 1 });
        } else {
          bx /= bl; bz /= bl;
          const dot = bx * n0[0] + bz * n0[1];
          const sc = Math.min(1.65, 1 / Math.max(0.55, dot));
          miters.push({ nx: bx, nz: bz, scale: sc });
        }
      }
    }
    return miters;
  }

  function build(scene, terrainApi) {
    if (!prepared) return;
    const grp = new THREE.Group();

    const makeAcc = () => ({ pos: [], uv: [], idx: [] });
    const decks = { main: makeAcc(), local: makeAcc(), paver: makeAcc(), trail: makeAcc() };
    const curbAcc = makeAcc();
    const retainAcc = makeAcc();

    const lampPositions = [];
    const guardrailPosts = [];
    const guardrailRails = [];

    for (const ch of chains) {
      const pts = ch.pts;
      if (pts.length < 2) continue;
      const miters = computeMiters(pts);
      const yDeck = TIER_DECK_Y[ch.tier];
      const vScale = ch.tier === 'main' ? 16 : (ch.tier === 'local' ? 12 : (ch.tier === 'paver' ? 6 : 5));
      const acc = decks[ch.tier];

      let accDist = 0;
      let lampDist = 0;
      const isVeh = (ch.tier === 'main' || ch.tier === 'local');
      const curbW = ch.tier === 'main' ? 0.36 : 0.28;
      const curbH = ch.tier === 'main' ? 0.21 : 0.16;

      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i], p1 = pts[i + 1];
        const segLen = Math.hypot(p1[0] - p0[0], p1[2] - p0[2]);
        if (segLen < 0.2) continue;

        const m0 = miters[i], m1 = miters[i + 1];
        const hw0 = ch.hw * m0.scale;
        const hw1 = ch.hw * m1.scale;

        // Re-sample terrain slightly beneath endpoints so deck never sinks below graded hill
        const t0 = Math.max(p0[1], terrainApi.getTerrainHeight(p0[0], p0[2]));
        const t1 = Math.max(p1[1], terrainApi.getTerrainHeight(p1[0], p1[2]));
        const y0 = t0 + yDeck;
        const y1 = t1 + yDeck;

        const L0 = [p0[0] - m0.nx * hw0, y0, p0[2] - m0.nz * hw0];
        const R0 = [p0[0] + m0.nx * hw0, y0, p0[2] + m0.nz * hw0];
        const L1 = [p1[0] - m1.nx * hw1, y1, p1[2] - m1.nz * hw1];
        const R1 = [p1[0] + m1.nx * hw1, y1, p1[2] + m1.nz * hw1];

        const v0 = accDist / vScale;
        const v1 = (accDist + segLen) / vScale;
        pushQuad(acc, L0, R0, L1, R1, 0, v0, 1, v1);

        // Skip curb/retaining walls inside any roundabout ring or across 西子灣隧道 portals!
        let blocksTunnel = false;
        const midX = (p0[0] + p1[0]) * 0.5, midZ = (p0[2] + p1[2]) * 0.5;
        const tMeta = terrainApi.getTunnelMeta();
        if (tMeta) {
          const midTi = terrainApi.getTunnelInfo(midX, midZ);
          if (midTi && midTi.d < 15 && midTi.s > 4 && midTi.s < tMeta.totalLen - 4) {
            continue; // Don't drop hillside cross-paths inside the tunnel!
          }
          if (midTi && midTi.d < 14 && midTi.s > -14 && midTi.s < tMeta.totalLen + 14) {
            blocksTunnel = true;
          }
        }
        let inRoundabout = false;
        let skipInsideRoundabout = false;
        for (let rbi = 0; rbi < roundabouts.length; rbi++) {
          const rb = roundabouts[rbi];
          const d0 = Math.hypot(p0[0] - rb.x, p0[2] - rb.z);
          const d1 = Math.hypot(p1[0] - rb.x, p1[2] - rb.z);
          const dM = Math.hypot(midX - rb.x, midZ - rb.z);
          if (d0 < rb.outerR - 0.5 && d1 < rb.outerR - 0.5) {
            skipInsideRoundabout = true;
            break;
          }
          if (d0 < rb.outerR + 2.8 || d1 < rb.outerR + 2.8 || dM < rb.outerR + 2.8) {
            inRoundabout = true;
          }
        }
        if (skipInsideRoundabout) continue;

        // Raised 3D curbs + deep hillside retaining embankment walls on both edges!
        if (!blocksTunnel && !inRoundabout && (isVeh || ch.tier === 'paver')) {
          const cw0 = curbW * m0.scale;
          const cw1 = curbW * m1.scale;
          const chTop = isVeh ? curbH : 0.09;
          const skirtDepth = 2.4;

          for (const side of [-1, 1]) {
            const inner0 = side < 0 ? L0 : R0;
            const inner1 = side < 0 ? L1 : R1;
            const ox0 = inner0[0] + side * m0.nx * cw0;
            const oz0 = inner0[2] + side * m0.nz * cw0;
            const ox1 = inner1[0] + side * m1.nx * cw1;
            const oz1 = inner1[2] + side * m1.nz * cw1;

            const iTop0 = [inner0[0], y0 + chTop, inner0[2]];
            const iTop1 = [inner1[0], y1 + chTop, inner1[2]];
            const oTop0 = [ox0, y0 + chTop, oz0];
            const oTop1 = [ox1, y1 + chTop, oz1];

            // Curb top cap & inner vertical lip
            if (side < 0) {
              pushQuad(curbAcc, oTop0, iTop0, oTop1, iTop1, 0, v0, 0.3, v1);
              pushQuad(curbAcc, iTop0, inner0, iTop1, inner1, 0, v0, 0.2, v1);
            } else {
              pushQuad(curbAcc, iTop0, oTop0, iTop1, oTop1, 0, v0, 0.3, v1);
              pushQuad(curbAcc, inner0, iTop0, inner1, iTop1, 0, v0, 0.2, v1);
            }

            // Solid outer retaining embankment skirt dropping deep into the hillside
            const bot0 = [ox0 + side * m0.nx * 0.42, y0 - skirtDepth, oz0 + side * m0.nz * 0.42];
            const bot1 = [ox1 + side * m1.nx * 0.42, y1 - skirtDepth, oz1 + side * m1.nz * 0.42];
            if (side < 0) pushQuad(retainAcc, bot0, oTop0, bot1, oTop1, 0, v0, 1, v1);
            else pushQuad(retainAcc, oTop0, bot0, oTop1, bot1, 0, v0, 1, v1);

            // Mountain guardrails on steep downhill edges & coastal seawall railing
            if (isVeh) {
              const outGround = terrainApi.getRawDemHeight(ox0 + side * m0.nx * 4.5, oz0 + side * m0.nz * 4.5);
              const isDropOff = (y0 - outGround > 2.2 && y0 > 16);
              const isSeaEdge = (ch.isSeawall && side * m0.nx < -0.2);
              if ((isDropOff || isSeaEdge) && guardrailRails.length < 480) {
                const gx0 = ox0, gz0 = oz0, gx1 = ox1, gz1 = oz1;
                const gy = (y0 + y1) * 0.5 + chTop + 0.62;
                const ang = Math.atan2(gz1 - gz0, gx1 - gx0);
                guardrailRails.push({ x: (gx0 + gx1) * 0.5, y: gy, z: (gz0 + gz1) * 0.5, len: segLen + 0.2, ang, sea: isSeaEdge });
                guardrailPosts.push({ x: gx0, y: y0 + chTop, z: gz0 });
              }
            }
          }
        } else {
          // Timber side edge sleepers for mountain trails
          const skirtD = 0.9;
          for (const side of [-1, 1]) {
            const pA = side < 0 ? L0 : R0;
            const pB = side < 0 ? L1 : R1;
            const bA = [pA[0], y0 - skirtD, pA[2]];
            const bB = [pB[0], y1 - skirtD, pB[2]];
            if (side < 0) pushQuad(retainAcc, bA, pA, bB, pB, 0, v0, 0.5, v1);
            else pushQuad(retainAcc, pA, bA, pB, bB, 0, v0, 0.5, v1);
          }
        }

        // Curved-arm Taiwanese streetlamps every ~34m on main campus roads
        lampDist += segLen;
        if (ch.tier === 'main' && lampDist >= 34 && lampPositions.length < 110 && p0[0] < 420 && y0 < 95) {
          lampDist = 0;
          const side = 1;
          const lx = p0[0] + side * m0.nx * (ch.hw + 0.85);
          const lz = p0[2] + side * m0.nz * (ch.hw + 0.85);
          const ly = y0 + curbH * 0.5;
          // Arm points inward across road
          const armYaw = Math.atan2(-side * m0.nx, -side * m0.nz);
          lampPositions.push({ x: lx, y: ly, z: lz, yaw: armYaw });
        }

        accDist += segLen;
      }
    }

    // Build merged road meshes (DoubleSide guaranteed visible on any winding / miter!)
    const tx = window.NSYSU.textures;
    const mMain = finalizeAcc(decks.main, new THREE.MeshStandardMaterial({
      map: tx.getRoadTexture('asphalt_main'), roughness: 0.90, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2
    }));
    const mLocal = finalizeAcc(decks.local, new THREE.MeshStandardMaterial({
      map: tx.getRoadTexture('asphalt_local'), roughness: 0.91, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1
    }));
    const mPaver = finalizeAcc(decks.paver, new THREE.MeshStandardMaterial({
      map: tx.getRoadTexture('paver'), roughness: 0.88, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1
    }));
    const mTrail = finalizeAcc(decks.trail, new THREE.MeshStandardMaterial({
      map: tx.getRoadTexture('trail'), roughness: 0.94, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1
    }));
    const mCurb = finalizeAcc(curbAcc, new THREE.MeshStandardMaterial({
      map: tx.getRoadTexture('curb'), roughness: 0.86, side: THREE.DoubleSide
    }), true, false);
    const mRetain = finalizeAcc(retainAcc, new THREE.MeshStandardMaterial({
      map: tx.getRoadTexture('retaining'), roughness: 0.95, side: THREE.DoubleSide
    }), true, false);

    for (const m of [mMain, mLocal, mPaver, mTrail, mCurb, mRetain]) {
      if (m) grp.add(m);
    }

    // Seamless circular intersection hubs + crisp zebra crosswalks!
    const juncMat = new THREE.MeshStandardMaterial({
      map: tx.getRoadTexture('asphalt_junction'), roughness: 0.90, polygonOffset: true, polygonOffsetFactor: -3
    });
    const cwMat = new THREE.MeshBasicMaterial({
      map: tx.getRoadTexture('crosswalk'), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4
    });

    for (const j of junctions) {
      const jy = Math.max(j.y, terrainApi.getTerrainHeight(j.x, j.z)) + 0.155;
      const rad = j.maxHW + 1.3;
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad + 0.25, 0.12, 18), juncMat);
      disc.position.set(j.x, jy - 0.04, j.z);
      disc.receiveShadow = true;
      grp.add(disc);

      // Zebra crosswalks on major campus intersections
      if (j.isMajor && j.x < 400 && jy < 55) {
        const usedDirs = [];
        for (const d of j.dirs) {
          if (usedDirs.some(u => u[0] * d[0] + u[1] * d[1] > 0.72)) continue;
          usedDirs.push(d);
          if (usedDirs.length > 4) break;
          const cx = j.x + d[0] * (rad + 2.1);
          const cz = j.z + d[1] * (rad + 2.1);
          const cy = Math.max(j.y, terrainApi.getTerrainHeight(cx, cz)) + 0.175;
          const cw = new THREE.Mesh(new THREE.PlaneGeometry(j.maxHW * 1.65, 3.0), cwMat);
          cw.rotation.x = -Math.PI / 2;
          cw.rotation.z = -Math.atan2(d[0], d[1]);
          cw.position.set(cx, cy, cz);
          grp.add(cw);
        }
      }
    }

    // Instanced hillside guardrails
    if (guardrailRails.length > 0) {
      const railGeo = new THREE.BoxGeometry(1, 0.24, 0.12);
      const railMat = new THREE.MeshStandardMaterial({ color: 0xe6e8eb, roughness: 0.45, metalness: 0.45 });
      const railsMesh = new THREE.InstancedMesh(railGeo, railMat, guardrailRails.length);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < guardrailRails.length; i++) {
        const r = guardrailRails[i];
        dummy.position.set(r.x, r.y, r.z);
        dummy.rotation.set(0, -r.ang, 0);
        dummy.scale.set(r.len, r.sea ? 1.35 : 1.0, r.sea ? 1.8 : 1.0);
        dummy.updateMatrix();
        railsMesh.setMatrixAt(i, dummy.matrix);
      }
      railsMesh.instanceMatrix.needsUpdate = true;
      grp.add(railsMesh);

      const postGeo = new THREE.BoxGeometry(0.12, 0.85, 0.12);
      postGeo.translate(0, 0.425, 0);
      const postsMesh = new THREE.InstancedMesh(postGeo, new THREE.MeshStandardMaterial({ color: 0x5c646d, roughness: 0.6, metalness: 0.5 }), guardrailPosts.length);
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

    // Curved-arm Taiwanese streetlamps (InstancedMesh)
    if (lampPositions.length > 0) {
      const poleGeo = new THREE.CylinderGeometry(0.09, 0.15, 6.8, 7);
      poleGeo.translate(0, 3.4, 0);
      const armGeo = new THREE.BoxGeometry(0.11, 0.11, 1.85);
      armGeo.translate(0, 6.72, 0.82);
      const poleMat = new THREE.MeshStandardMaterial({ color: 0x3b444e, roughness: 0.55, metalness: 0.65 });
      const poles = new THREE.InstancedMesh(poleGeo, poleMat, lampPositions.length);
      const arms = new THREE.InstancedMesh(armGeo, poleMat, lampPositions.length);

      const bulbGeo = new THREE.BoxGeometry(0.32, 0.16, 0.58);
      bulbGeo.translate(0, 6.62, 1.62);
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

    // Build 3 Real NSYSU Traffic Roundabouts (蓮海路標線/迎賓圓環 + 中央綠化安全島 + 逆時針標線 + 反光導標!)
    const rbMat = new THREE.MeshStandardMaterial({
      map: tx.getRoadTexture('roundabout'), roughness: 0.90, polygonOffset: true, polygonOffsetFactor: -4
    });
    const redCurbMat = new THREE.MeshStandardMaterial({ color: 0xb83c32, roughness: 0.82 });
    const whiteCurbMat = new THREE.MeshStandardMaterial({ color: 0xe6e4de, roughness: 0.82 });
    const grassIslandMat = new THREE.MeshStandardMaterial({ color: 0x356e32, roughness: 0.94 });
    const shrubMat = new THREE.MeshStandardMaterial({ color: 0x2a5a29, roughness: 0.88 });
    const flowerMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.8 });
    const signArrowMat = new THREE.MeshBasicMaterial({ map: tx.getTunnelSignTexture('↺ 圓環禮讓') });

    for (const rb of roundabouts) {
      const ry = Math.max(rb.y, terrainApi.getTerrainHeight(rb.x, rb.z)) + 0.34;
      rb.deckY = ry;
      const rg = new THREE.Group();
      rg.position.set(rb.x, ry, rb.z);

      // Smooth circular asphalt roundabout deck with counterclockwise yield markings
      const deckGeo = new THREE.CircleGeometry(rb.outerR, 40);
      deckGeo.rotateX(-Math.PI / 2);
      const deck = new THREE.Mesh(deckGeo, rbMat);
      deck.receiveShadow = true;
      rg.add(deck);

      // Outer raised concrete curb ring
      const outerCurb = new THREE.Mesh(
        new THREE.TorusGeometry(rb.outerR + 0.18, 0.22, 8, 40),
        whiteCurbMat
      );
      outerCurb.rotation.x = Math.PI / 2;
      outerCurb.position.y = 0.08;
      rg.add(outerCurb);

      // Tapered earthen/stone shoulder apron below outer ring (no vertical cliff wall!)
      const apron = new THREE.Mesh(
        new THREE.CylinderGeometry(rb.outerR + 0.22, rb.outerR + 2.4, 1.4, 32, 1, true),
        new THREE.MeshStandardMaterial({ map: tx.getRoadTexture('retaining'), roughness: 0.95, side: THREE.DoubleSide })
      );
      apron.position.y = -0.72;
      rg.add(apron);

      // Central raised island: alternating red/white safety curb segments
      const segs = 12;
      for (let s = 0; s < segs; s++) {
        const a0 = (s / segs) * Math.PI * 2;
        const arc = new THREE.Mesh(
          new THREE.CylinderGeometry(rb.innerR + 0.22, rb.innerR + 0.28, 0.42, 6, 1, false, a0, (Math.PI * 2 / segs) + 0.02),
          s % 2 === 0 ? whiteCurbMat : redCurbMat
        );
        arc.position.y = 0.21;
        arc.castShadow = true; arc.receiveShadow = true;
        rg.add(arc);
      }

      // Landscaped tropical central garden mound
      const mound = new THREE.Mesh(
        new THREE.CylinderGeometry(rb.innerR - 0.15, rb.innerR + 0.05, 0.56, 28),
        grassIslandMat
      );
      mound.position.y = 0.28;
      mound.receiveShadow = true;
      rg.add(mound);

      // Decorative shrubs & flowers around center
      for (let k = 0; k < 6; k++) {
        const ang = (k / 6) * Math.PI * 2;
        const sr = rb.innerR * 0.58;
        const bush = new THREE.Mesh(new THREE.SphereGeometry(0.95, 8, 6), k % 2 === 0 ? shrubMat : flowerMat);
        bush.scale.set(1.1, 0.65, 1.1);
        bush.position.set(Math.cos(ang) * sr, 0.72, Math.sin(ang) * sr);
        bush.castShadow = true;
        rg.add(bush);
      }

      // Central ornamental palm + roundabout directional sign plaque
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 5.4, 7), new THREE.MeshStandardMaterial({ color: 0x7c6244, roughness: 0.94 }));
      trunk.position.y = 3.0;
      trunk.castShadow = true;
      rg.add(trunk);
      for (let f = 0; f < 6; f++) {
        const fa = (f / 6) * Math.PI * 2;
        const frond = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.10, 2.8), new THREE.MeshStandardMaterial({ color: 0x357434, roughness: 0.8 }));
        frond.position.set(Math.sin(fa) * 1.2, 5.7, Math.cos(fa) * 1.2);
        frond.rotation.set(0.32, fa, 0);
        rg.add(frond);
      }
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.9, 6), new THREE.MeshStandardMaterial({ color: 0x3b444e }));
      post.position.set(0, 1.2, rb.innerR - 0.6);
      rg.add(post);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.72), signArrowMat);
      sign.position.set(0, 2.1, rb.innerR - 0.56);
      rg.add(sign);

      // Zebra crosswalks on approach sides of the roundabout
      for (let k = 0; k < 4; k++) {
        const ca = k * Math.PI * 0.5 + 0.3;
        const cwX = Math.cos(ca) * (rb.outerR + 2.2);
        const cwZ = Math.sin(ca) * (rb.outerR + 2.2);
        const cw = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 2.6), cwMat);
        cw.rotation.x = -Math.PI / 2;
        cw.rotation.z = -ca + Math.PI * 0.5;
        cw.position.set(cwX, 0.02, cwZ);
        rg.add(cw);
      }

      grp.add(rg);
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
    getRoundaboutDeckY,
    getRoundabouts: () => roundabouts,
    isNearRoad,
    isPrepared: () => prepared,
    updateNightLights,
    getStats: () => ({ chains: chains.length, junctions: junctions.length, roundabouts: roundabouts.length })
  };
})();
