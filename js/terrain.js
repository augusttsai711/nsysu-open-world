/* NSYSU Open World - Real DEM Terrain, Sizihwan Tunnel, Ocean & Dynamic Sky */
window.NSYSU = window.NSYSU || {};

window.NSYSU.terrain = (function () {
  let dem = null;
  let worldData = null;
  let tunnelPts = [];
  let tunnelMeta = null;
  let coastSegs = [];
  let terrainMesh = null;
  let meshHeights = null;
  let meshSegX = 384;
  let meshSegZ = 480;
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

  // Approximate distance from (x,z) to a line segment (ax,az)-(bx,bz)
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

  // Correct Copernicus 90m DSM roof/cliff bleed onto NSYSU's flat coastalplain (蓮海路 / 活動中心圓環 / 海科院)
  // Capping strictly downward so real hillsides (武嶺 x>=-188, 翠亨, 文學院) & ocean/beach remain authentic!
  const COASTAL_CAPS = [
    // Spine A: South 蓮海路 -> 菩提廣場/蔣公行館口 -> 活動中心標線圓環 -> 學生活動中心前
    [-70, 245, 4.8, -98, 95, 5.2, 44, 92],
    [-98, 95, 5.2, -114, -25, 5.6, 44, 92],
    [-114, -25, 5.6, -114, -115, 6.3, 44, 92],
    [-114, -115, 6.3, -106.3, -181.9, 7.0, 42, 86],
    [-106.3, -181.9, 7.0, -62, -198, 7.6, 34, 72],
    // Basin B: Central Plaza / 行政大樓 / 社管院 / 圖資大樓 / 蔣公行館
    [-55, -90, 6.2, 35, -85, 6.6, 48, 98],
    [0, -25, 5.8, 35, 75, 5.6, 55, 105],
    // Spine C: NW 蓮海路 west of 武嶺 (gentle coastal width so no cliff wall right behind roundabout!)
    [-106.3, -181.9, 7.0, -172, -214, 6.8, 34, 64],
    [-172, -214, 6.8, -215, -278, 6.6, 30, 58],
    [-215, -278, 6.6, -238, -398, 7.0, 26, 54],
    [-238, -398, 7.0, -252, -505, 8.2, 22, 48],
    [-252, -505, 8.2, -285, -565, 11.5, 22, 48],
    // Spine D: 海工館 -> 海資館 -> 海科院 -> 造波池 coastal terrace
    [-292, -299, 6.0, -315, -445, 6.4, 44, 84],
    [-315, -445, 6.4, -365, -510, 6.8, 44, 84],
    [-365, -510, 6.8, -450, -645, 6.5, 44, 84],
    // Spine E: 武嶺山莊 (一～四村 & 米羅廣場) gentle hillside terrace (~11m–22m instead of 37m–59m DSM roof spikes!)
    [-205, -245, 10.5, -162, -310, 14.5, 42, 86],   // 翠嶺道西口 -> 武嶺一村
    [-162, -310, 14.5, -184, -395, 17.5, 44, 88],   // 武嶺一村 / 米羅廣場 -> 武嶺二村
    [-184, -395, 17.5, -186, -488, 21.5, 44, 88],   // 武嶺二村 -> 武嶺三村
    [-155, -345, 16.0, -126, -412, 19.5, 40, 82],   // 武嶺一村 -> 武嶺四村
    // Spine F: 翠嶺道 west-to-central smooth campus climb (11m -> 15m -> 19m -> 32m, no cliff behind 活動中心!)
    [-205, -245, 10.5, -120, -248, 14.8, 30, 66],
    [-120, -248, 14.8, -50, -258, 18.2, 30, 68],
    [-50, -258, 18.2, 60, -234, 24.5, 28, 66],
    [60, -234, 24.5, 185, -216, 32.0, 26, 64]
  ];

  function correctCoastalDsmArtifact(x, z, rawH) {
    if (rawH <= 1.2) return rawH;
    let bestW = 0;
    let wSum = 0;
    let hSum = 0;
    for (let i = 0; i < COASTAL_CAPS.length; i++) {
      const c = COASTAL_CAPS[i];
      const dx = c[3] - c[0], dz = c[4] - c[1];
      const l2 = dx * dx + dz * dz;
      const t = l2 > 1e-5 ? Math.max(0, Math.min(1, ((x - c[0]) * dx + (z - c[1]) * dz) / l2)) : 0;
      const d = Math.hypot(x - (c[0] + dx * t), z - (c[1] + dz * t));
      const blendR = c[7];
      if (d >= blendR) continue;
      const flatR = c[6];
      const u = Math.max(0, Math.min(1, (d - flatR) / (blendR - flatR)));
      const w = 1 - u * u * (3 - 2 * u);
      const ht = c[2] + (c[5] - c[2]) * t;
      wSum += w;
      hSum += ht * w;
      if (w > bestW) bestW = w;
    }
    if (bestW <= 0 || wSum <= 1e-6) return rawH;
    const capH = hSum / wSum;
    if (rawH <= capH) return rawH;
    return rawH * (1 - bestW) + capH * bestW;
  }

  function getRawDemHeight(x, z) {
    if (!dem) return 0;
    const u = (x - dem.xMin) / (dem.xMax - dem.xMin);
    const v = (z - dem.zMin) / (dem.zMax - dem.zMin);
    if (u < 0 || u > 1 || v < 0 || v > 1) {
      // Outside DEM: west is sea, east is gentle slope
      const cu = Math.max(0, Math.min(1, u));
      const cv = Math.max(0, Math.min(1, v));
      const edgeH = sampleDemUV(cu, cv);
      const distOut = Math.hypot(u - cu, v - cv);
      if (u < 0) return Math.min(-3, edgeH - distOut * 25);
      return Math.max(-2, edgeH - distOut * 12);
    }
    return correctCoastalDsmArtifact(x, z, sampleDemUV(u, v));
  }

  function sampleDemUV(u, v) {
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

  // Build ordered centerline for 西子灣隧道 from OSM roads
  function initTunnelData() {
    tunnelPts = [];
    const tunRoads = (worldData.roads || []).filter(r =>
      (r.name && r.name.includes('西子灣隧道')) || r.tunnel
    );
    // Pick longest segment matching 西子灣隧道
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
      // Fallback exact known coordinates of Sizihwan Tunnel portals
      const pWest = window.NSYSU.config.latLonToXZ(22.62482, 120.26690);
      const pEast = window.NSYSU.config.latLonToXZ(22.62485, 120.26930);
      tunnelPts = [[pWest.x, pWest.z], [pEast.x, pEast.z]];
    }

    // Ensure west -> east ordering (smaller x first)
    if (tunnelPts[0][0] > tunnelPts[tunnelPts.length - 1][0]) {
      tunnelPts.reverse();
    }

    // Compute cumulative arc length & gentle floor elevation connecting both portals
    const pStart = tunnelPts[0];
    const pEnd = tunnelPts[tunnelPts.length - 1];
    const yStart = Math.max(4, Math.min(20, getRawDemHeight(pStart[0] - 20, pStart[1])));
    const yEnd = Math.max(4, Math.min(24, getRawDemHeight(pEnd[0] + 22, pEnd[1])));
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

  // Approximate distance to coastline for beach coloring
  function distToCoast(x, z) {
    let minD = 9999;
    for (let i = 0; i < coastSegs.length; i++) {
      const s = coastSegs[i];
      const res = distToSeg(x, z, s[0], s[1], s[2], s[3]);
      if (res.d < minD) minD = res.d;
    }
    return minD;
  }

  // Smoothed base terrain elevation (sea floor below 0 where DEM <= 0.6) + graded roadbeds!
  function getTerrainHeight(x, z) {
    let h = getRawDemHeight(x, z);
    // Keep deep west sea cleanly submerged so wave ripples never clip ugly flats
    if (h <= 0.6) {
      return Math.min(-0.8, h - 1.2);
    }
    // Slight smooth coastal lip near water
    if (h < 2.2) {
      h = 0.6 + (h - 0.6) * 0.9;
    }
    // Grade terrain smoothly beneath prepared roads & roundabouts (skip strictly inside tunnel ridge!)
    if (window.NSYSU.roads && window.NSYSU.roads.isPrepared()) {
      let skipGrade = false;
      if (tunnelMeta) {
        const ti = getTunnelInfo(x, z);
        if (ti && ti.s > 16 && ti.s < tunnelMeta.totalLen - 16 && ti.d < 14) skipGrade = true;
      }
      if (!skipGrade) {
        if (window.NSYSU.vehicles && window.NSYSU.vehicles.getLotGradedHeight) {
          h = window.NSYSU.vehicles.getLotGradedHeight(x, z, h);
        }
        h = window.NSYSU.roads.getGradedHeight(x, z, h);
      }
    }
    return h;
  }

  // Exact barycentric height on the rendered THREE.PlaneGeometry triangle!
  // Matches r128 PlaneGeometry after rotateX(-PI/2): row 0 = -Z (zMin), row segZ = +Z (zMax),
  // triangle split diagonal is from (ix, iz+1) [c] to (ix+1, iz) [b].
  function getMeshHeight(x, z) {
    if (!meshHeights || !dem) return getTerrainHeight(x, z);
    const u = (x - dem.xMin) / (dem.xMax - dem.xMin);
    const v = (z - dem.zMin) / (dem.zMax - dem.zMin);
    if (u <= 0 || u >= 1 || v <= 0 || v >= 1) return getTerrainHeight(x, z);
    const gx = u * meshSegX;
    const gz = v * meshSegZ;
    const ix = Math.min(meshSegX - 1, Math.max(0, Math.floor(gx)));
    const iz = Math.min(meshSegZ - 1, Math.max(0, Math.floor(gz)));
    const fx = gx - ix;
    const fz = gz - iz;
    const stride = meshSegX + 1;
    const h00 = meshHeights[iz * stride + ix];         // a
    const h10 = meshHeights[iz * stride + ix + 1];     // b
    const h01 = meshHeights[(iz + 1) * stride + ix];   // c
    const h11 = meshHeights[(iz + 1) * stride + ix + 1]; // d
    if (fx + fz <= 1.0) {
      // Triangle (a, c, b)
      return h00 + (h10 - h00) * fx + (h01 - h00) * fz;
    }
    // Triangle (c, d, b)
    return h11 + (h01 - h11) * (1 - fx) + (h10 - h11) * (1 - fz);
  }

  // Walkable surface height (accounts for 西子灣隧道 floor, exact terrain triangle + road deck + Bodhi Plaza!)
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
    let y = th;
    // Check 2-level 蓮海路 elevated viaduct overpass/underpass & exact level mountain road deck height!
    if (window.NSYSU.roads && window.NSYSU.roads.isPrepared()) {
      if (window.NSYSU.roads.getRoadSurfaceHeight) {
        const rh = window.NSYSU.roads.getRoadSurfaceHeight(x, z, currentY);
        if (rh !== null && rh !== undefined) return rh;
      }
      const roadOff = window.NSYSU.roads.getRoadSurfaceOffset(x, z);
      if (roadOff > 0) y += roadOff;
    }
    // Bodhi Plaza stepped red-brick deck & National Emblem pedestal (walkable on top without sinking!)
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
    const width = dem.xMax - dem.xMin;
    const depth = dem.zMax - dem.zMin;
    const segX = meshSegX;
    const segZ = meshSegZ;
    const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
    geo.rotateX(-Math.PI / 2);
    geo.translate((dem.xMin + dem.xMax) * 0.5, 0, (dem.zMin + dem.zMax) * 0.5);

    const pos = geo.attributes.position;
    meshHeights = new Float32Array(pos.count);
    const colors = new Float32Array(pos.count * 3);
    const c = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      let y = getTerrainHeight(x, z);

      // Carve terrain cleanly below tunnel floor along the full corridor so zero terrain crosses the interior
      if (tunnelMeta) {
        const ti = getTunnelInfo(x, z);
        if (ti && ti.s >= -18 && ti.s <= tunnelMeta.totalLen + 18 && ti.d < 12) {
          const radial = ti.d < 7.5 ? 1.0 : Math.max(0, 1 - (ti.d - 7.5) / 4.5);
          const endFade = ti.s < 0 ? Math.max(0, 1 + ti.s / 18)
            : (ti.s > tunnelMeta.totalLen ? Math.max(0, 1 - (ti.s - tunnelMeta.totalLen) / 18) : 1.0);
          const blend = radial * endFade;
          // At portal mouth, grade terrain to floorY - 0.25 so approach asphalt (+0.27) meets tunnel floor (+0.02) flush!
          const mouthOffset = (ti.s >= 0 && ti.s <= tunnelMeta.totalLen) ? -0.35 : -0.25;
          y = y * (1 - blend) + (ti.floorY + mouthOffset) * blend;
        }
      }

      pos.setY(i, y);
      meshHeights[i] = y;
    }

    geo.computeVertexNormals();
    const norm = geo.attributes.normal;

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const ny = norm.getY(i); // 1 = flat, <0.7 = steep cliff
      const dc = distToCoast(x, z);
      const noise = Math.sin(x * 0.045) * Math.cos(z * 0.041) * 0.5 + Math.sin(x * 0.11 + z * 0.09) * 0.25;

      if (y < -0.2) {
        // Underwater sandy seabed
        c.setRGB(0.14, 0.25, 0.30);
      } else if (y < 4.5 && dc < 70 && x < -10) {
        // Warm golden Sizihwan beach sand
        c.setRGB(0.84 + noise * 0.05, 0.70 + noise * 0.04, 0.48 + noise * 0.03);
      } else if (ny < 0.74 && y > 10) {
        // Shoushan limestone / coral reef cliff (壽山珊瑚礁岩)
        c.setRGB(0.42 + noise * 0.06, 0.38 + noise * 0.05, 0.31 + noise * 0.04);
      } else if (y < 14) {
        // Warm sunlit subtropical campus lawn & earth (no flat mint-green plastic!)
        c.setRGB(0.27 + noise * 0.05, 0.37 + noise * 0.05, 0.17 + noise * 0.03);
      } else {
        // Lush deep tropical jungle hillside on Shoushan/Chaishan
        const altMix = Math.min(1, (y - 14) / 110);
        const r = 0.13 + altMix * 0.05 + noise * 0.03;
        const g = 0.29 - altMix * 0.05 + noise * 0.04;
        const b = 0.11 + altMix * 0.02 + noise * 0.02;
        c.setRGB(r, g, b);
      }
      colors[i * 3] = Math.max(0, Math.min(1, c.r));
      colors[i * 3 + 1] = Math.max(0, Math.min(1, c.g));
      colors[i * 3 + 2] = Math.max(0, Math.min(1, c.b));
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: window.NSYSU.textures.getTerrainDetailTexture(),
      roughness: 0.95,
      metalness: 0.02
    });
    terrainMesh = new THREE.Mesh(geo, mat);
    terrainMesh.receiveShadow = true;
    terrainMesh.castShadow = false;
    scene.add(terrainMesh);
  }

  // Build 3D 西子灣隧道 arch interior, lights, and both historic portals
  function buildTunnelStructure(scene) {
    if (!tunnelMeta || tunnelMeta.pts.length < 2) return;
    const grp = new THREE.Group();
    const pts = tunnelMeta.pts;
    const hw = tunnelMeta.halfWidth;
    const th = tunnelMeta.height;

    const wallMat = new THREE.MeshStandardMaterial({ color: 0x3b3834, roughness: 0.95, side: THREE.DoubleSide });
    const floorMat = new THREE.MeshStandardMaterial({
      map: window.NSYSU.textures.getRoadTexture('asphalt_clean'),
      roughness: 0.9
    });
    const archTrimMat = new THREE.MeshStandardMaterial({ color: 0x7a6552, roughness: 0.85, side: THREE.DoubleSide });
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
      // Apply pitch around local Z first, then yaw around Y so local +X aligns strictly from A to B in 3D!
      segGrp.rotation.order = 'YZX';
      segGrp.rotation.y = -angle;
      segGrp.rotation.z = pitch;

      // Solid sloped floor slab whose top surface sits at y = +0.02 (flush with approach road deck)
      const floorGeo = new THREE.BoxGeometry(segLen3D + 2.2, 0.5, hw * 2 + 0.4);
      const floorMesh = new THREE.Mesh(floorGeo, floorMat);
      floorMesh.position.y = -0.23;
      segGrp.add(floorMesh);

      // Arch ceiling shell (half cylinder oriented cleanly overhead along X axis!)
      // Default CylinderGeometry has axis Y; theta in [0, PI] has X >= 0.
      // rotateZ(PI/2) maps (x, y, z) -> (-y, x, z), so Y >= 0 arches OVER the tunnel from -hw to +hw!
      const cylGeo = new THREE.CylinderGeometry(hw + 0.15, hw + 0.15, segLen3D + 2.6, 20, 1, true, 0, Math.PI);
      cylGeo.rotateZ(Math.PI / 2);
      const archMesh = new THREE.Mesh(cylGeo, wallMat);
      archMesh.position.y = 2.0;
      segGrp.add(archMesh);

      // Side vertical walls (solid floor-to-springline on BOTH sides)
      const wallGeo = new THREE.PlaneGeometry(segLen3D + 2.6, 2.8);
      const leftW = new THREE.Mesh(wallGeo, wallMat);
      leftW.position.set(0, 1.0, -hw);
      segGrp.add(leftW);
      const rightW = new THREE.Mesh(wallGeo, wallMat);
      rightW.position.set(0, 1.0, hw);
      segGrp.add(rightW);

      // Dark outer rock backing wall so terrain underside can never bleed through
      const outerGeo = new THREE.CylinderGeometry(hw + 0.9, hw + 0.9, segLen3D + 2.6, 16, 1, true, 0, Math.PI);
      outerGeo.rotateZ(Math.PI / 2);
      const outerMesh = new THREE.Mesh(outerGeo, archTrimMat);
      outerMesh.position.y = 2.0;
      segGrp.add(outerMesh);

      // Ceiling sodium lamps every ~22m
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

    // Build historic entrance portals with 「西子灣隧道」 plaque at both ends
    const signTex = window.NSYSU.textures.getTunnelSignTexture('西子灣隧道');
    const signMat = new THREE.MeshBasicMaterial({ map: signTex });
    const portalEnds = [
      { pt: pts[0], next: pts[1], flip: true },
      { pt: pts[pts.length - 1], next: pts[pts.length - 2], flip: false }
    ];
    for (const end of portalEnds) {
      const info = getTunnelInfo(end.pt[0], end.pt[1]);
      const angle = Math.atan2(end.pt[1] - end.next[1], end.pt[0] - end.next[0]);
      const pGrp = new THREE.Group();
      pGrp.position.set(end.pt[0], info.floorY, end.pt[1]);
      pGrp.rotation.y = -angle;

      // Stone portal pillars & top lintel (open arch hole inside!)
      const pillarGeo = new THREE.BoxGeometry(3.2, th + 2.8, 2.2);
      const pL = new THREE.Mesh(pillarGeo, archTrimMat);
      pL.position.set(0, (th + 2.8) * 0.5, -(hw + 1.0));
      pL.castShadow = true; pL.receiveShadow = true;
      pGrp.add(pL);
      const pR = new THREE.Mesh(pillarGeo, archTrimMat);
      pR.position.set(0, (th + 2.8) * 0.5, hw + 1.0);
      pR.castShadow = true; pR.receiveShadow = true;
      pGrp.add(pR);

      const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.0, hw * 2 + 4.4), archTrimMat);
      lintel.position.set(0, th + 1.4, 0);
      lintel.castShadow = true; lintel.receiveShadow = true;
      pGrp.add(lintel);

      const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.4), signMat);
      sign.position.set(1.75, th + 1.4, 0);
      sign.rotation.y = Math.PI / 2;
      pGrp.add(sign);
      const signBack = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.4), signMat);
      signBack.position.set(-1.75, th + 1.4, 0);
      signBack.rotation.y = -Math.PI / 2;
      pGrp.add(signBack);

      grp.add(pGrp);
    }

    scene.add(grp);
  }

  function buildOcean(scene) {
    const normalMap = window.NSYSU.textures.getWaterNormalCanvas();
    const oceanGeo = new THREE.PlaneGeometry(5200, 5200, 40, 40);
    oceanGeo.rotateX(-Math.PI / 2);

    oceanMat = new THREE.MeshStandardMaterial({
      color: 0x165f82,
      emissive: 0x051824,
      emissiveIntensity: 0.25,
      roughness: 0.14,
      metalness: 0.42,
      normalMap: normalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      transparent: true,
      opacity: 0.90
    });

    oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    oceanMesh.position.set(-400, 0.0, 0);
    oceanMesh.receiveShadow = true;
    scene.add(oceanMesh);

    // Subtle shoreline foam ribbon along OSM coastline segments
    const foamMat = new THREE.MeshBasicMaterial({
      color: 0xeaf6ff,
      transparent: true,
      opacity: 0.42,
      depthWrite: false
    });
    const foamGeo = new THREE.BufferGeometry();
    const verts = [];
    for (const seg of coastSegs) {
      const dx = seg[2] - seg[0], dz = seg[3] - seg[1];
      const len = Math.hypot(dx, dz);
      if (len < 0.5) continue;
      const nx = -dz / len * 4.5;
      const nz = dx / len * 4.5;
      // Two triangles forming a foam strip
      verts.push(
        seg[0] - nx, 0.12, seg[1] - nz,
        seg[0] + nx, 0.12, seg[1] + nz,
        seg[2] - nx, 0.12, seg[3] - nz,
        seg[2] - nx, 0.12, seg[3] - nz,
        seg[0] + nx, 0.12, seg[1] + nz,
        seg[2] + nx, 0.12, seg[3] + nz
      );
    }
    if (verts.length > 0) {
      foamGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      const foam = new THREE.Mesh(foamGeo, foamMat);
      scene.add(foam);
    }
  }

  function buildSkyAndLights(scene) {
    // Gradient shader sky dome
    skyUniforms = {
      topColor: { value: new THREE.Color(0x1f4b82) },
      horizonColor: { value: new THREE.Color(0xf2a365) },
      bottomColor: { value: new THREE.Color(0x28384e) },
      sunDir: { value: new THREE.Vector3(-1, 0.25, 0.2).normalize() },
      sunColor: { value: new THREE.Color(0xffd280) }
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
            ? mix(horizonColor, topColor, pow(clamp(h, 0.0, 1.0), 0.55))
            : mix(horizonColor, bottomColor, pow(clamp(-h, 0.0, 1.0), 0.45));
          float sunAmt = max(dot(dir, normalize(sunDir)), 0.0);
          col += sunColor * pow(sunAmt, 16.0) * 0.45;
          col += sunColor * pow(sunAmt, 180.0) * 1.1;
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    skyMesh = new THREE.Mesh(skyGeo, skyMat);
    scene.add(skyMesh);

    // Sun & moon discs
    sunDisc = new THREE.Mesh(
      new THREE.SphereGeometry(62, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xffefc2 })
    );
    scene.add(sunDisc);

    moonDisc = new THREE.Mesh(
      new THREE.SphereGeometry(42, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xe6f0ff })
    );
    scene.add(moonDisc);

    // Starfield for night sky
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
    starField = new THREE.Points(starGeo, new THREE.PointsMaterial({
      color: 0xffffff, size: 7, transparent: true, opacity: 0.0, sizeAttenuation: true
    }));
    scene.add(starField);

    // Soft drifting clouds
    cloudGroup = new THREE.Group();
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff, roughness: 0.95, metalness: 0.0, transparent: true, opacity: 0.72
    });
    for (let i = 0; i < 24; i++) {
      const cg = new THREE.Group();
      const puffs = 3 + Math.floor(Math.random() * 3);
      for (let p = 0; p < puffs; p++) {
        const s = 26 + Math.random() * 34;
        const puff = new THREE.Mesh(new THREE.BoxGeometry(s * 1.9, s * 0.55, s * 1.25), cloudMat);
        puff.position.set((p - puffs * 0.5) * 32, (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 20);
        cg.add(puff);
      }
      cg.position.set((Math.random() - 0.5) * 2800, 320 + Math.random() * 160, (Math.random() - 0.5) * 2800);
      cg.userData.speed = 4 + Math.random() * 6;
      cloudGroup.add(cg);
    }
    scene.add(cloudGroup);

    // Lights
    hemiLight = new THREE.HemisphereLight(0xaad0ff, 0x3b4d34, 0.75);
    scene.add(hemiLight);

    dirLight = new THREE.DirectionalLight(0xffe0b2, 1.35);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.camera.near = 50;
    dirLight.shadow.camera.far = 2600;
    const d = 620;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    dirLight.shadow.bias = -0.0005;
    scene.add(dirLight);
    scene.add(dirLight.target);

    fillLight = new THREE.DirectionalLight(0x88b4e6, 0.35);
    fillLight.position.set(200, 120, -200);
    scene.add(fillLight);

    scene.fog = new THREE.FogExp2(0xd8b89d, 0.00042);
  }

  function updateEnvironment(timeOfDay, dt, focusPos, scene) {
    timeElapsed += dt;
    // Animate ocean wave ripples
    if (oceanMat && oceanMat.normalMap) {
      oceanMat.normalMap.offset.x = (timeElapsed * 0.032) % 1;
      oceanMat.normalMap.offset.y = (timeElapsed * 0.021) % 1;
    }
    // Drift clouds gently
    if (cloudGroup) {
      for (const cg of cloudGroup.children) {
        cg.position.x += cg.userData.speed * dt;
        if (cg.position.x > 1600) cg.position.x = -1600;
      }
    }

    // Sun angle: 6:00 rises East (+X), 12:00 zenith, 17:30-18:10 sets West (-X over Taiwan Strait!)
    const sunArc = ((timeOfDay - 6.0) / 12.0) * Math.PI;
    const sunElev = Math.sin(sunArc);
    const sunX = Math.cos(sunArc) * 1800; // +X East at 6am, -X West at 6pm
    const sunY = sunElev * 1400;
    const sunZ = 420; // slight southern tilt

    const sunVec = new THREE.Vector3(sunX, sunY, sunZ).normalize();
    if (sunDisc) {
      sunDisc.position.copy(sunVec).multiplyScalar(2350);
      sunDisc.visible = sunElev > -0.14;
    }
    if (moonDisc) {
      moonDisc.position.copy(sunVec).multiplyScalar(-2350);
      moonDisc.visible = sunElev < 0.08;
    }

    // Keep shadow frustum anchored near player for crisp shadows anywhere on map
    const fx = focusPos ? focusPos.x : 0;
    const fz = focusPos ? focusPos.z : 0;
    const keyVec = sunElev > -0.05 ? sunVec : sunVec.clone().negate();
    dirLight.position.set(fx + keyVec.x * 520, Math.max(80, keyVec.y * 520), fz + keyVec.z * 520);
    dirLight.target.position.set(fx, 0, fz);
    dirLight.target.updateMatrixWorld();

    // Color palettes driven by sunElev
    const isNight = Math.max(0, Math.min(1, (-sunElev + 0.05) / 0.25));
    const sunsetFactor = Math.exp(-Math.pow((sunElev - 0.08) / 0.16, 2));
    const dayFactor = Math.max(0, Math.min(1, (sunElev - 0.02) / 0.35));

    const topDay = new THREE.Color(0x2867b2);
    const topSet = new THREE.Color(0x3a3b75);
    const topNight = new THREE.Color(0x060d1c);
    const horDay = new THREE.Color(0xbce0ff);
    const horSet = new THREE.Color(0xf58c4e);
    const horNight = new THREE.Color(0x13223b);

    const topCol = topDay.clone().lerp(topSet, sunsetFactor * 0.85).lerp(topNight, isNight);
    const horCol = horDay.clone().lerp(horSet, sunsetFactor).lerp(horNight, isNight);
    const botCol = new THREE.Color(0x1d3145).lerp(new THREE.Color(0x08111e), isNight);

    skyUniforms.topColor.value.copy(topCol);
    skyUniforms.horizonColor.value.copy(horCol);
    skyUniforms.bottomColor.value.copy(botCol);
    skyUniforms.sunDir.value.copy(sunVec);
    skyUniforms.sunColor.value.copy(
      new THREE.Color(0xfff0c8).lerp(new THREE.Color(0xff7e38), sunsetFactor).multiplyScalar(1 - isNight * 0.9)
    );

    if (starField) {
      starField.material.opacity = isNight * 0.92;
    }

    // Lighting intensities & fog
    dirLight.intensity = dayFactor * 1.45 + sunsetFactor * 0.95 + isNight * 0.38;
    dirLight.color.copy(
      new THREE.Color(0xfff4e0).lerp(new THREE.Color(0xff9f59), sunsetFactor).lerp(new THREE.Color(0x9ab8e8), isNight)
    );
    hemiLight.intensity = 0.25 + dayFactor * 0.65 + sunsetFactor * 0.28;
    hemiLight.color.copy(new THREE.Color(0x9bc8ff).lerp(new THREE.Color(0xffb480), sunsetFactor * 0.6).lerp(new THREE.Color(0x2d4870), isNight));

    if (oceanMat) {
      oceanMat.color.copy(
        new THREE.Color(0x0d5c85).lerp(new THREE.Color(0x3a486b), sunsetFactor * 0.65).lerp(new THREE.Color(0x07192b), isNight)
      );
      oceanMat.emissive.copy(
        new THREE.Color(0x061f30).lerp(new THREE.Color(0x4a2414), sunsetFactor * 0.55).lerp(new THREE.Color(0x020810), isNight)
      );
    }

    if (scene && scene.fog) {
      scene.fog.color.copy(horCol);
      scene.fog.density = 0.00034 + sunsetFactor * 0.00018 + isNight * 0.00015;
    }

    // Night window glow & streetlight glow
    const nightGlow = Math.max(0.06, isNight * 1.25 + sunsetFactor * 0.55);
    if (window.NSYSU.textures) {
      window.NSYSU.textures.setNightEmissiveIntensity(nightGlow);
    }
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
    initTunnelData();
  }

  function buildScene(scene) {
    buildTerrainMesh(scene);
    buildTunnelStructure(scene);
    buildOcean(scene);
    buildSkyAndLights(scene);
  }

  function init(scene, data) {
    initData(data);
    buildScene(scene);
  }

  return {
    init,
    initData,
    buildScene,
    getRawDemHeight,
    getTerrainHeight,
    getMeshHeight,
    getSurfaceHeight,
    getNormal,
    getTunnelInfo,
    getTunnelMeta: () => tunnelMeta,
    distToCoast,
    updateEnvironment,
    getSunIntensity: () => dirLight ? dirLight.intensity : 1
  };
})();
