/* NSYSU Open World - Real OSM Buildings, Roads, Sports Courts, Landmarks & Instanced Flora */
window.NSYSU = window.NSYSU || {};

window.NSYSU.buildings = (function () {
  const colliders = [];       // Building polygon colliders
  const propGrid = new Map();   // Spatial hash 40m cells for solid circle & OBB prop colliders
  const grid = new Map();       // Spatial hash 40m cells for buildings
  const CELL = 40;
  let palmCount = 0, banyanCount = 0, forestCount = 0;

  function gridKey(cx, cz) { return cx + ',' + cz; }

  function addPropToGrid(p, minX, maxX, minZ, maxZ) {
    const cx0 = Math.floor(minX / CELL);
    const cx1 = Math.floor(maxX / CELL);
    const cz0 = Math.floor(minZ / CELL);
    const cz1 = Math.floor(maxZ / CELL);
    for (let cx = cx0; cx <= cx1; cx++) {
      for (let cz = cz0; cz <= cz1; cz++) {
        const k = gridKey(cx, cz);
        let arr = propGrid.get(k);
        if (!arr) { arr = []; propGrid.set(k, arr); }
        arr.push(p);
      }
    }
  }

  function addCircleCollider(x, z, r, topY = 999) {
    const p = { kind: 'circle', x, z, r, topY };
    addPropToGrid(p, x - r, x + r, z - r, z + r);
  }

  function addBoxCollider(cx, cz, halfW, halfD, yaw = 0, topY = 999) {
    const cos = Math.cos(yaw), sin = Math.sin(yaw);
    const ext = Math.hypot(halfW, halfD);
    const p = { kind: 'obb', cx, cz, halfW, halfD, cos, sin, topY };
    addPropToGrid(p, cx - ext, cx + ext, cz - ext, cz + ext);
  }

  function addColliderToGrid(col) {
    const cx0 = Math.floor(col.minX / CELL);
    const cx1 = Math.floor(col.maxX / CELL);
    const cz0 = Math.floor(col.minZ / CELL);
    const cz1 = Math.floor(col.maxZ / CELL);
    for (let cx = cx0; cx <= cx1; cx++) {
      for (let cz = cz0; cz <= cz1; cz++) {
        const k = gridKey(cx, cz);
        if (!grid.has(k)) grid.set(k, []);
        grid.get(k).push(col);
      }
    }
  }

  function pointInPoly(x, z, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], zi = poly[i][1];
      const xj = poly[j][0], zj = poly[j][1];
      const intersect = ((zi > z) !== (zj > z)) &&
        (x < (xj - xi) * (z - zi) / ((zj - zi) || 1e-6) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function queryNearbyColliders(x, z, radius = 1.5) {
    const cx0 = Math.floor((x - radius) / CELL);
    const cx1 = Math.floor((x + radius) / CELL);
    const cz0 = Math.floor((z - radius) / CELL);
    const cz1 = Math.floor((z + radius) / CELL);
    const out = [];
    const seen = new Set();
    for (let cx = cx0; cx <= cx1; cx++) {
      for (let cz = cz0; cz <= cz1; cz++) {
        const arr = grid.get(gridKey(cx, cz));
        if (!arr) continue;
        for (const c of arr) {
          if (!seen.has(c.id)) {
            seen.add(c.id);
            out.push(c);
          }
        }
      }
    }
    return out;
  }

  // Returns { y, col } if standing/landing on a building rooftop
  function getRooftopUnder(x, z, currentY) {
    const near = queryNearbyColliders(x, z, 0.5);
    let bestY = -Infinity;
    let bestCol = null;
    for (const c of near) {
      if (x < c.minX || x > c.maxX || z < c.minZ || z > c.maxZ) continue;
      if (currentY >= c.topY - 0.85 && pointInPoly(x, z, c.poly)) {
        if (c.topY > bestY) {
          bestY = c.topY;
          bestCol = c;
        }
      }
    }
    return bestCol ? { y: bestY, col: bestCol } : null;
  }

  // Camera ray anti-clipping helper: checks whether a 3D point sits inside any building below its roof
  function isPointInsideSolidBuilding(x, z, y, pad = 0.45) {
    const near = queryNearbyColliders(x, z, pad);
    for (const c of near) {
      if (y >= c.topY - 0.35 || y < c.baseY) continue;
      if (x < c.minX - pad || x > c.maxX + pad || z < c.minZ - pad || z > c.maxZ + pad) continue;
      if (pointInPoly(x, z, c.poly)) return true;
    }
    return false;
  }

  // 2-pass anti-clipping collision solver: buildings + OBB monuments/booths + circle islands/MMBCUs/trees/bus!
  function resolveBuildingCollision(x, z, y, radius) {
    let nx = x, nz = z;
    let hit = null;

    for (let pass = 0; pass < 2; pass++) {
      // 1. Solid building polygon footprints
      const near = queryNearbyColliders(nx, nz, radius + 0.5);
      for (const c of near) {
        if (y >= c.topY - 0.7) continue; // above rooftop -> walkable!
        if (nx + radius < c.minX || nx - radius > c.maxX || nz + radius < c.minZ || nz - radius > c.maxZ) continue;
        if (pointInPoly(nx, nz, c.poly)) {
          let bestD = Infinity, pushX = nx, pushZ = nz;
          const p = c.poly;
          for (let i = 0; i < p.length; i++) {
            const a = p[i], b = p[(i + 1) % p.length];
            const dx = b[0] - a[0], dz = b[1] - a[1];
            const l2 = dx * dx + dz * dz;
            const t = l2 > 1e-6 ? Math.max(0, Math.min(1, ((nx - a[0]) * dx + (nz - a[1]) * dz) / l2)) : 0;
            const px = a[0] + dx * t, pz = a[1] + dz * t;
            const d = Math.hypot(nx - px, nz - pz);
            if (d < bestD) {
              bestD = d;
              const outX = px - c.cx, outZ = pz - c.cz;
              const outLen = Math.hypot(outX, outZ) || 1;
              pushX = px + (outX / outLen) * (radius + 0.16);
              pushZ = pz + (outZ / outLen) * (radius + 0.16);
            }
          }
          nx = pushX; nz = pushZ;
          hit = c;
        } else {
          const p = c.poly;
          for (let i = 0; i < p.length; i++) {
            const a = p[i], b = p[(i + 1) % p.length];
            const dx = b[0] - a[0], dz = b[1] - a[1];
            const l2 = dx * dx + dz * dz;
            const t = l2 > 1e-6 ? Math.max(0, Math.min(1, ((nx - a[0]) * dx + (nz - a[1]) * dz) / l2)) : 0;
            const px = a[0] + dx * t, pz = a[1] + dz * t;
            const ox = nx - px, oz = nz - pz;
            const d = Math.hypot(ox, oz);
            if (d < radius && d > 1e-5) {
              const push = (radius - d);
              nx += (ox / d) * push;
              nz += (oz / d) * push;
              hit = c;
            }
          }
        }
      }

      // 2. Solid prop colliders (校碑, 圓環安全島, 停放曼巴, 攤販, 遮陽傘, 樹幹, 隧道口石柱)
      const cx0 = Math.floor((nx - radius - 1) / CELL);
      const cx1 = Math.floor((nx + radius + 1) / CELL);
      const cz0 = Math.floor((nz - radius - 1) / CELL);
      const cz1 = Math.floor((nz + radius + 1) / CELL);
      for (let cx = cx0; cx <= cx1; cx++) {
        for (let cz = cz0; cz <= cz1; cz++) {
          const arr = propGrid.get(gridKey(cx, cz));
          if (!arr) continue;
          for (let i = 0; i < arr.length; i++) {
            const pr = arr[i];
            if (y >= pr.topY - 0.3) continue;
            if (pr.kind === 'circle') {
              const ox = nx - pr.x, oz = nz - pr.z;
              const minD = pr.r + radius;
              const d2 = ox * ox + oz * oz;
              if (d2 < minD * minD) {
                const d = Math.sqrt(d2) || 0.001;
                const push = minD - d;
                nx += (ox / d) * push;
                nz += (oz / d) * push;
                hit = pr;
              }
            } else if (pr.kind === 'obb') {
              // Transform circle center into box local space
              const relX = nx - pr.cx, relZ = nz - pr.cz;
              const lx = relX * pr.cos + relZ * pr.sin;
              const lz = -relX * pr.sin + relZ * pr.cos;
              const clX = Math.max(-pr.halfW, Math.min(pr.halfW, lx));
              const clZ = Math.max(-pr.halfD, Math.min(pr.halfD, lz));
              let dx = lx - clX, dz = lz - clZ;
              let d2 = dx * dx + dz * dz;
              if (d2 < radius * radius) {
                let nlx = lx, nlz = lz;
                if (d2 < 1e-6) {
                  // Inside box center -> eject out closest axis
                  const ox = pr.halfW - Math.abs(lx);
                  const oz = pr.halfD - Math.abs(lz);
                  if (ox < oz) nlx = (lx >= 0 ? pr.halfW + radius : -(pr.halfW + radius));
                  else nlz = (lz >= 0 ? pr.halfD + radius : -(pr.halfD + radius));
                } else {
                  const d = Math.sqrt(d2);
                  nlx = clX + (dx / d) * radius;
                  nlz = clZ + (dz / d) * radius;
                }
                nx = pr.cx + nlx * pr.cos - nlz * pr.sin;
                nz = pr.cz + nlx * pr.sin + nlz * pr.cos;
                hit = pr;
              }
            }
          }
        }
      }
    }

    // 3. Moving AI Campus Shuttle Bus solid collision (when not riding it!)
    if (window.NSYSU.entities && window.NSYSU.player && !window.NSYSU.player.getState().ridingBus) {
      const bp = window.NSYSU.entities.getBusPose();
      if (bp && y < bp.y + 3.4) {
        const dx = nx - bp.x, dz = nz - bp.z;
        const d = Math.hypot(dx, dz);
        const minBus = 3.2 + radius;
        if (d < minBus && d > 0.01) {
          nx += (dx / d) * (minBus - d);
          nz += (dz / d) * (minBus - d);
        }
      }
    }

    // 4. Solid collision against all ACTIVE parked scooters/cars/YouBikes (stolen ones disappear!)
    if (window.NSYSU.vehicles && window.NSYSU.vehicles.resolveParkedCollision) {
      const vr = window.NSYSU.vehicles.resolveParkedCollision(nx, nz, y, radius);
      nx = vr.x;
      nz = vr.z;
    }

    return { x: nx, z: nz, hit };
  }

  function polyCenter(poly) {
    let sx = 0, sz = 0, minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const pt of poly) {
      sx += pt[0]; sz += pt[1];
      if (pt[0] < minX) minX = pt[0];
      if (pt[0] > maxX) maxX = pt[0];
      if (pt[1] < minZ) minZ = pt[1];
      if (pt[1] > maxZ) maxZ = pt[1];
    }
    return { cx: sx / poly.length, cz: sz / poly.length, minX, maxX, minZ, maxZ };
  }

  function isInsideAnyBuilding(x, z, pad = 2.0) {
    const near = queryNearbyColliders(x, z, pad);
    for (const c of near) {
      if (x < c.minX - pad || x > c.maxX + pad || z < c.minZ - pad || z > c.maxZ + pad) continue;
      if (pointInPoly(x, z, c.poly)) return true;
    }
    return false;
  }

  function isNearRoad(x, z, pad = 4.5) {
    if (window.NSYSU.roads && window.NSYSU.roads.isPrepared()) {
      return window.NSYSU.roads.isNearRoad(x, z, pad);
    }
    return false;
  }

  // Create flat roof / parapet / dome / pitched roof details
  function addRoofDetail(group, b, boxInfo, topY, styleInfo, roofMat, trimMat) {
    const w = boxInfo.maxX - boxInfo.minX;
    const d = boxInfo.maxZ - boxInfo.minZ;
    const cx = boxInfo.cx;
    const cz = boxInfo.cz;

    if (styleInfo.roof === 'dome') {
      const r = Math.min(w, d) * 0.48;
      const domeGeo = new THREE.SphereGeometry(r, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5);
      const dome = new THREE.Mesh(domeGeo, new THREE.MeshStandardMaterial({ color: 0x456b8c, roughness: 0.45, metalness: 0.35 }));
      dome.scale.set((w * 0.5) / r, 0.55, (d * 0.5) / r);
      dome.position.set(cx, topY, cz);
      dome.castShadow = true; dome.receiveShadow = true;
      group.add(dome);
    } else if (styleInfo.roof === 'vault') {
      const cylR = Math.min(w, d) * 0.45;
      const len = Math.max(w, d) * 0.92;
      const vGeo = new THREE.CylinderGeometry(cylR, cylR, len, 14, 1, false, 0, Math.PI);
      vGeo.rotateZ(Math.PI / 2);
      if (d > w) vGeo.rotateY(Math.PI / 2);
      const vault = new THREE.Mesh(vGeo, new THREE.MeshStandardMaterial({ color: 0x9b5a44, roughness: 0.65, metalness: 0.1 }));
      vault.scale.y = 0.42;
      vault.position.set(cx, topY, cz);
      vault.castShadow = true; vault.receiveShadow = true;
      group.add(vault);
    } else if (styleInfo.roof === 'hip' || styleInfo.roof === 'gable') {
      const tileColor = b.name && b.name.includes('蔣') ? 0x6b3a2e : 0xa64430;
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(Math.max(w, d) * 0.62, Math.min(6.5, Math.min(w, d) * 0.28 + 2.2), 4),
        new THREE.MeshStandardMaterial({ color: tileColor, roughness: 0.78 })
      );
      cone.rotation.y = Math.PI / 4;
      cone.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
      cone.position.set(cx, topY + (cone.geometry.parameters.height * 0.5), cz);
      cone.castShadow = true; cone.receiveShadow = true;
      group.add(cone);
    } else if (styleInfo.roof === 'helipad') {
      // Top observation deck & penthouse on 圖資大樓 (12F)
      const pent = new THREE.Mesh(new THREE.BoxGeometry(w * 0.35, 3.8, d * 0.35), trimMat);
      pent.position.set(cx, topY + 1.9, cz);
      pent.castShadow = true;
      group.add(pent);
      const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 12, 8), trimMat);
      antenna.position.set(cx, topY + 9.5, cz);
      group.add(antenna);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff3b30 }));
      beacon.position.set(cx, topY + 15.6, cz);
      group.add(beacon);
    } else if (styleInfo.roof === 'terrace') {
      // Iconic rooftop glass railing for 文學院觀海平台 / 藝術大樓
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.86, 1.0, 0.3),
        new THREE.MeshStandardMaterial({ color: 0x8ad0ff, transparent: true, opacity: 0.55 })
      );
      rail.position.set(cx - w * 0.02, topY + 0.6, cz);
      group.add(rail);
    } else {
      // Standard campus rooftop AC unit / water tower boxes
      if (w * d > 180) {
        const ac = new THREE.Mesh(new THREE.BoxGeometry(Math.min(5, w * 0.2), 2.1, Math.min(4, d * 0.2)), roofMat);
        ac.position.set(cx + w * 0.14, topY + 1.05, cz - d * 0.12);
        ac.castShadow = true;
        group.add(ac);
        const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 2.6, 10), new THREE.MeshStandardMaterial({ color: 0xc8d0d8, metalness: 0.55, roughness: 0.35 }));
        tower.position.set(cx - w * 0.18, topY + 1.3, cz + d * 0.14);
        group.add(tower);
      }
    }
  }

  function buildBuildings(scene, data) {
    const grp = new THREE.Group();
    const terrain = window.NSYSU.terrain;
    const roofMat = new THREE.MeshLambertMaterial({ color: 0xa85c48, flatShading: true });
    const concreteRoofMat = new THREE.MeshLambertMaterial({ color: 0xc4b7a6, flatShading: true });
    const trimMat = new THREE.MeshLambertMaterial({ color: 0xe4dccd, flatShading: true });
    const signList = [
      { match: '行政大樓', zh: '行政大樓', en: 'Administration Bldg' },
      { match: '圖資大樓', zh: '圖資大樓', en: 'Library & Information' },
      { match: '社會科學與管理學院', zh: '管理 / 社科院', en: 'Management & Social Sci.' },
      { match: '學生活動中心', zh: '學生活動中心', en: 'Student Activity Center' },
      { match: '逸仙館', zh: '逸仙館', en: 'Sun Yat-sen Hall' },
      { match: '海洋科學學院', zh: '海洋科學學院', en: 'Marine Sciences' },
      { match: '文學院', zh: '文學院', en: 'College of Liberal Arts' },
      { match: '武嶺二村', zh: '武嶺山莊', en: 'Wu-Ling Dormitory' },
      { match: '翠亨山莊L棟', zh: '翠亨山莊 L棟', en: 'Tsui-Heng Dormitory' },
      { match: '蔣介石行館', zh: '蔣公行館 · 西灣藝廊', en: 'Sizihwan Memorial Hall' },
      { match: '打狗英國領事館官邸', zh: '打狗英國領事館', en: 'British Consulate at Takow' },
      { match: '中山大學體育館', zh: '中山體育館', en: 'NSYSU Gymnasium' },
      { match: '西子灣沙灘會館', zh: '西子灣沙灘會館', en: 'Sunset Beach Resort' }
    ];

    for (const b of (data.buildings || [])) {
      const poly = b.poly;
      if (!poly || poly.length < 3) continue;
      // Ground emblem circle (not a building!)
      if (b.name && b.name.includes('國徽')) continue;

      const boxInfo = polyCenter(poly);
      const styleInfo = window.NSYSU.config.getBuildingStyle(b);

      // Compute terrain min/max across footprint vertices so hillside buildings anchor deep into 壽山!
      let minY = Infinity, maxY = -Infinity;
      for (const pt of poly) {
        const ty = terrain.getTerrainHeight(pt[0], pt[1]);
        if (ty < minY) minY = ty;
        if (ty > maxY) maxY = ty;
      }
      const centerY = terrain.getTerrainHeight(boxInfo.cx, boxInfo.cz);
      if (centerY < minY) minY = centerY;
      if (centerY > maxY) maxY = centerY;

      // Skip tiny stray structures clearly underwater
      if (maxY < -0.5) continue;

      const baseY = minY - 3.5;
      const topY = Math.max(maxY, 1.5) + styleInfo.height;
      const extrudeH = Math.max(5, topY - baseY);

      // CRITICAL: Construct Shape in (x, -z), extrude along +Z, rotateX(-PI/2) -> (x, +y, +z)
      const shape = new THREE.Shape();
      shape.moveTo(poly[0][0], -poly[0][1]);
      for (let i = 1; i < poly.length; i++) {
        shape.lineTo(poly[i][0], -poly[i][1]);
      }
      shape.closePath();

      let geo;
      try {
        geo = new THREE.ExtrudeGeometry(shape, { depth: extrudeH, bevelEnabled: false });
      } catch (e) {
        continue;
      }
      geo.rotateX(-Math.PI / 2);
      geo.translate(0, baseY, 0);

      // Material array: [0] = top/bottom caps (roof), [1] = extruded walls (facade)
      const facadeMat = window.NSYSU.textures.getFacadeMaterial(styleInfo.style);
      const capMat = (styleInfo.style === 'marineBlue' || styleInfo.style === 'libraryTower') ? concreteRoofMat : roofMat;
      const mesh = new THREE.Mesh(geo, [capMat, facadeMat]);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      grp.add(mesh);

      // Subtle concrete parapet lip & mounted Chinese/English building plaque for hero NSYSU buildings
      addRoofDetail(grp, b, boxInfo, topY, styleInfo, capMat, trimMat);
      addAcademicArchitecture(grp, b, boxInfo, minY, maxY, topY, styleInfo, terrain, trimMat);
      // Mount Chinese/English building plaque & entrance canopy FLUSH against the longest west-facing polygon edge!
      if (b.name && (maxY - minY < 16)) {
        const hitSign = signList.find(s => b.name.includes(s.match));
        if (hitSign && poly.length >= 3) {
          let bestEdge = null, bestScore = -Infinity;
          for (let i = 0; i < poly.length; i++) {
            const a = poly[i], cPt = poly[(i + 1) % poly.length];
            const len = Math.hypot(cPt[0] - a[0], cPt[1] - a[1]);
            if (len < 7) continue;
            const mx = (a[0] + cPt[0]) * 0.5, mz = (a[1] + cPt[1]) * 0.5;
            // Outward normal away from centroid
            let nx = -(cPt[1] - a[1]) / len, nz = (cPt[0] - a[0]) / len;
            if ((mx - boxInfo.cx) * nx + (mz - boxInfo.cz) * nz < 0) { nx = -nx; nz = -nz; }
            const score = len * 0.6 + (-nx) * 20; // Prefer wide west-facing facades
            if (score > bestScore) {
              bestScore = score;
              bestEdge = { mx, mz, nx, nz, len };
            }
          }
          if (bestEdge) {
            const isLouisa = b.name.includes('蔣介石行館');
            const sTex = isLouisa && window.NSYSU.textures.getLouisaSignTexture
              ? window.NSYSU.textures.getLouisaSignTexture()
              : window.NSYSU.textures.getBuildingSignTexture(hitSign.zh, hitSign.en);
            const signW = isLouisa ? Math.max(9.5, Math.min(11.5, bestEdge.len * 0.48)) : Math.min(11, Math.max(6, bestEdge.len * 0.42));
            const signH = isLouisa ? 3.1 : 2.7;
            const sMesh = new THREE.Mesh(
              new THREE.PlaneGeometry(signW, signH),
              new THREE.MeshBasicMaterial({ map: sTex, side: THREE.FrontSide })
            );
            const groundEdge = terrain.getTerrainHeight(bestEdge.mx, bestEdge.mz);
            const sy = Math.min(topY - 2.4, Math.max(groundEdge, 1.5) + 5.8);
            sMesh.position.set(bestEdge.mx + bestEdge.nx * 0.38, sy, bestEdge.mz + bestEdge.nz * 0.38);
            sMesh.lookAt(bestEdge.mx + bestEdge.nx * 10, sy, bestEdge.mz + bestEdge.nz * 10);
            grp.add(sMesh);
            // Entrance canopy flush against the same wall edge (Louisa warm espresso awning!)
            const canopy = new THREE.Mesh(
              new THREE.BoxGeometry(Math.min(10, Math.max(5.5, bestEdge.len * 0.32)), 0.42, 3.2),
              isLouisa ? new THREE.MeshStandardMaterial({ color: 0x3b2216, roughness: 0.75 }) : trimMat
            );
            canopy.position.set(bestEdge.mx + bestEdge.nx * 1.4, Math.max(groundEdge, 1.5) + 3.5, bestEdge.mz + bestEdge.nz * 1.4);
            canopy.lookAt(bestEdge.mx + bestEdge.nx * 10, Math.max(groundEdge, 1.5) + 3.5, bestEdge.mz + bestEdge.nz * 10);
            canopy.castShadow = true;
            grp.add(canopy);
          }
        }
      }

      const col = {
        id: b.id,
        name: b.name || '',
        poly,
        cx: boxInfo.cx, cz: boxInfo.cz,
        minX: boxInfo.minX, maxX: boxInfo.maxX,
        minZ: boxInfo.minZ, maxZ: boxInfo.maxZ,
        baseY, topY
      };
      colliders.push(col);
      addColliderToGrid(col);
    }

    scene.add(grp);
  }

  // Authentic architectural detailing for NSYSU academic landmarks (colonnades, glass atriums, skybridges, sun-fins, observation decks!)
  function addAcademicArchitecture(grp, b, boxInfo, minY, maxY, topY, styleInfo, terrain, trimMat) {
    const n = b.name || '';
    if (!n) return;
    const w = boxInfo.maxX - boxInfo.minX;
    const d = boxInfo.maxZ - boxInfo.minZ;
    const cx = boxInfo.cx, cz = boxInfo.cz;
    const gBase = Math.max(1.5, maxY);
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x3b6c8c, roughness: 0.16, metalness: 0.58, transparent: true, opacity: 0.86 });
    const stoneMat = new THREE.MeshLambertMaterial({ color: 0xe6dfd3, flatShading: true });
    const brickMat = new THREE.MeshLambertMaterial({ color: 0xa64d36, flatShading: true });
    const marineTrimMat = new THREE.MeshStandardMaterial({ color: 0x2b7e99, roughness: 0.45, metalness: 0.25 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x9c6e46, roughness: 0.85 });

    if (n.includes('圖資大樓')) {
      // Grand Bodhi Plaza west entrance colonnade steps & portico (avoiding filling L-shaped courtyard!)
      const plazaSteps = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.4, Math.min(24, d * 0.42)), stoneMat);
      plazaSteps.position.set(boxInfo.minX - 2.6, gBase + 0.65, cz);
      grp.add(plazaSteps);
      const entSlab = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.85, Math.min(24, d * 0.42)), stoneMat);
      entSlab.position.set(boxInfo.minX - 2.4, gBase + 9.8, cz);
      entSlab.castShadow = true;
      grp.add(entSlab);
      for (let i = 0; i < 6; i++) {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.95, 9.8, 0.95), stoneMat);
        col.position.set(boxInfo.minX - 3.6, gBase + 4.9, cz - 9.5 + i * 3.8);
        col.castShadow = true;
        grp.add(col);
      }
      // Iconic vertical sea-facing glass atrium bay
      const atriumH = Math.max(12, topY - gBase - 6);
      const atrium = new THREE.Mesh(new THREE.BoxGeometry(3.2, atriumH, Math.min(18, d * 0.34)), glassMat);
      atrium.position.set(boxInfo.minX - 0.8, gBase + atriumH * 0.5 + 3.0, cz);
      grp.add(atrium);
      // 3F mountain-side rear skybridge linking 圖資 east facade (X~56) to upper mountain terrace (X~101, y=21.4)
      const bridgeLen = 46;
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(bridgeLen, 3.2, 6.2), stoneMat);
      bridge.position.set(boxInfo.maxX + bridgeLen * 0.5 - 1.5, 22.8, cz + 4.0);
      bridge.castShadow = true; bridge.receiveShadow = true;
      grp.add(bridge);
      const bGlass = new THREE.Mesh(new THREE.BoxGeometry(bridgeLen - 2, 1.8, 6.45), glassMat);
      bGlass.position.set(boxInfo.maxX + bridgeLen * 0.5 - 1.5, 23.0, cz + 4.0);
      grp.add(bGlass);
    } else if (n.includes('行政大樓')) {
      // Grand 2-story white colonnade entrance portico + horizontal concrete sun-fins + clock crest!
      const porticoSlab = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.9, Math.min(28, d * 0.65)), stoneMat);
      porticoSlab.position.set(boxInfo.minX - 2.6, gBase + 7.6, cz);
      porticoSlab.castShadow = true;
      grp.add(porticoSlab);
      const steps = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.1, Math.min(26, d * 0.6)), stoneMat);
      steps.position.set(boxInfo.minX - 2.6, gBase + 0.55, cz);
      grp.add(steps);
      for (let i = 0; i < 6; i++) {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.85, 7.6, 0.85), stoneMat);
        col.position.set(boxInfo.minX - 4.4, gBase + 3.8, cz - 10.5 + i * 4.2);
        col.castShadow = true;
        grp.add(col);
      }
      // Horizontal sun-fins along floors 3-6
      for (let f = 2; f < 6; f++) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(w + 1.1, 0.36, d + 1.1), stoneMat);
        fin.position.set(cx, gBase + f * 3.6 + 2.2, cz);
        grp.add(fin);
      }
      // Signature rooftop clock crest
      const crest = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.8, 7.6), brickMat);
      crest.position.set(boxInfo.minX + 1.4, topY + 1.9, cz);
      grp.add(crest);
      const clock = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.35, 20), new THREE.MeshBasicMaterial({ color: 0xfff8e6 }));
      clock.rotation.z = Math.PI / 2;
      clock.position.set(boxInfo.minX + 0.25, topY + 2.0, cz);
      grp.add(clock);
    } else if (n === '理工學院') {
      // Iconic white-pillared 理工長廊 breezeway arcade running along the west facade!
      const arcadeLen = Math.min(220, d * 0.84);
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.55, arcadeLen), stoneMat);
      canopy.position.set(boxInfo.minX - 1.8, gBase + 4.5, cz);
      canopy.castShadow = true; canopy.receiveShadow = true;
      grp.add(canopy);
      const nCols = Math.max(8, Math.floor(arcadeLen / 9.5));
      for (let i = 0; i <= nCols; i++) {
        const pz = cz - arcadeLen * 0.5 + (i / nCols) * arcadeLen;
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.68, 4.8, 0.68), stoneMat);
        col.position.set(boxInfo.minX - 3.4, gBase + 2.3, pz);
        col.castShadow = true;
        grp.add(col);
      }
      // Two elevated concrete-and-glass aerial skybridges linking 理工學院 (X=108) -> 材料/化學/物理館 (X=134)!
      for (const bz of [-54.0, -14.0]) {
        const sk = new THREE.Mesh(new THREE.BoxGeometry(28, 3.0, 5.2), stoneMat);
        sk.position.set(120.5, 24.4, bz);
        sk.castShadow = true;
        grp.add(sk);
        const skG = new THREE.Mesh(new THREE.BoxGeometry(26, 1.7, 5.45), glassMat);
        skG.position.set(120.5, 24.6, bz);
        grp.add(skG);
      }
    } else if (n.includes('社會科學與管理學院')) {
      // Covered colonnade pillars along plaza side + crisp horizontal sun-fins
      const pCount = 8;
      for (let i = 0; i < pCount; i++) {
        const pz = cz - d * 0.35 + (i / (pCount - 1)) * d * 0.7;
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.75, 4.6, 0.75), stoneMat);
        col.position.set(boxInfo.maxX + 1.4, gBase + 2.3, pz);
        grp.add(col);
      }
      for (let f = 1; f < 4; f++) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(w + 0.9, 0.32, d + 0.9), stoneMat);
        fin.position.set(cx, gBase + f * 3.6 + 2.4, cz);
        grp.add(fin);
      }
    } else if (n.includes('國際研究大樓')) {
      // Dramatic cantilevered glass-and-steel main entrance canopy facing campus gate + vertical stone fins
      const entCanopy = new THREE.Mesh(new THREE.BoxGeometry(Math.min(20, w * 0.55), 0.75, 9.5), glassMat);
      entCanopy.position.set(cx, gBase + 6.2, boxInfo.minZ - 4.4);
      entCanopy.castShadow = true;
      grp.add(entCanopy);
      for (const sx of [-7.5, 7.5]) {
        const pCol = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 6.2, 8), stoneMat);
        pCol.position.set(cx + sx, gBase + 3.1, boxInfo.minZ - 8.2);
        grp.add(pCol);
      }
      for (let f = 0; f < 5; f++) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.55, topY - gBase - 1.5, 1.4), stoneMat);
        fin.position.set(boxInfo.minX - 0.5, gBase + (topY - gBase) * 0.5, boxInfo.minZ + 8 + f * ((d - 16) / 4));
        grp.add(fin);
      }
      const pent = new THREE.Mesh(new THREE.BoxGeometry(w * 0.45, 3.6, d * 0.35), stoneMat);
      pent.position.set(cx, topY + 1.8, cz);
      grp.add(pent);
    } else if (n.includes('逸仙館')) {
      // Grand stone colonnade portico (6 tall columns + wide steps + vertical glass lobby curtain)
      const lobby = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, 10.2, 3.2), glassMat);
      lobby.position.set(cx, gBase + 5.1, boxInfo.minZ - 1.2);
      grp.add(lobby);
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 1.0, 6.4), stoneMat);
      canopy.position.set(cx, gBase + 10.4, boxInfo.minZ - 2.6);
      canopy.castShadow = true;
      grp.add(canopy);
      for (let i = 0; i < 6; i++) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 10.4, 10), stoneMat);
        col.position.set(cx - w * 0.3 + i * (w * 0.12), gBase + 5.2, boxInfo.minZ - 5.2);
        col.castShadow = true;
        grp.add(col);
      }
    } else if (n.includes('海洋科學學院') || n.includes('海工館')) {
      // Coastal wave-canopy roof overhang + ocean-blue horizontal trim bands + rooftop weather dome!
      const band = new THREE.Mesh(new THREE.BoxGeometry(w + 1.6, 0.85, d + 1.6), marineTrimMat);
      band.position.set(cx, topY - 0.2, cz);
      grp.add(band);
      if (n.includes('海洋科學學院')) {
        const wDome = new THREE.Mesh(
          new THREE.SphereGeometry(2.6, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
          new THREE.MeshStandardMaterial({ color: 0xf4f7f9, roughness: 0.35, metalness: 0.15 })
        );
        wDome.position.set(cx + w * 0.18, topY + 0.4, cz - d * 0.15);
        wDome.castShadow = true;
        grp.add(wDome);
      }
    } else if (n.includes('文學院') || n.includes('藝術大樓')) {
      // Sweeping cantilevered ocean-view observation terrace (文院觀海平台) with warm wood deck & glass railing!
      const deckW = n.includes('文學院') ? 13.5 : 8.5;
      const deckD = Math.min(26, d * 0.48);
      const deckY = gBase + 3.2;
      const deck = new THREE.Mesh(new THREE.BoxGeometry(deckW, 0.65, deckD), woodMat);
      deck.position.set(boxInfo.minX - deckW * 0.45, deckY, cz);
      deck.castShadow = true; deck.receiveShadow = true;
      grp.add(deck);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.15, deckD), glassMat);
      rail.position.set(boxInfo.minX - deckW * 0.92, deckY + 0.88, cz);
      grp.add(rail);
      for (const rz of [-deckD * 0.36, 0, deckD * 0.36]) {
        const stilt = new THREE.Mesh(new THREE.BoxGeometry(0.75, deckY - minY + 2, 0.75), stoneMat);
        stilt.position.set(boxInfo.minX - deckW * 0.82, minY + (deckY - minY) * 0.5, cz + rz);
        grp.add(stilt);
      }
    }
  }

  function buildLeisureAndLandmarks(scene, data) {
    const grp = new THREE.Group();
    const terrain = window.NSYSU.terrain;
    const trackTex = window.NSYSU.textures.getTrackTexture();

    for (const l of (data.leisure || [])) {
      const poly = l.poly;
      if (!poly || poly.length < 3) continue;
      const box = polyCenter(poly);
      const y = Math.max(0.4, terrain.getTerrainHeight(box.cx, box.cz)) + 0.28;

      const shape = new THREE.Shape();
      shape.moveTo(poly[0][0], -poly[0][1]);
      for (let i = 1; i < poly.length; i++) shape.lineTo(poly[i][0], -poly[i][1]);
      shape.closePath();

      const geo = new THREE.ShapeGeometry(shape);
      geo.rotateX(-Math.PI / 2);
      geo.translate(0, y, 0);

      let mat;
      if (l.type === 'swimming_pool') {
        mat = new THREE.MeshLambertMaterial({ color: 0x3fa7b5, flatShading: true });
      } else if (l.name && l.name.includes('足球場')) {
        const uvs = geo.attributes.uv;
        const pos = geo.attributes.position;
        const w = (box.maxX - box.minX) || 1;
        const d = (box.maxZ - box.minZ) || 1;
        for (let i = 0; i < pos.count; i++) {
          uvs.setXY(i, (pos.getX(i) - box.minX) / w, 1 - (pos.getZ(i) - box.minZ) / d);
        }
        mat = new THREE.MeshLambertMaterial({ map: trackTex });
      } else if (l.type === 'pitch' || l.type === 'ice_rink') {
        // nsysu-guard crisp sport court palette!
        let col = 0x5f9e6e;
        if (l.name && l.name.includes('籃球')) col = 0xb8694a;
        else if (l.name && l.name.includes('網球')) col = 0x3f7f8c;
        else if (l.name && l.name.includes('排球')) col = 0xc98f4f;
        else if (l.name && l.name.includes('棒壘')) col = 0x7da85a;
        else if (l.name && l.name.includes('冰')) col = 0x9aa3a8;
        mat = new THREE.MeshLambertMaterial({ color: col, flatShading: true });
      } else {
        mat = new THREE.MeshLambertMaterial({ color: 0x7fb35a, flatShading: true });
      }
      const mesh = new THREE.Mesh(geo, mat);
      mesh.receiveShadow = true;
      grp.add(mesh);

      // Crisp white perimeter court lines (nsysu-guard #fff6e6)
      if (l.type === 'pitch' && !(l.name && l.name.includes('足球場'))) {
        const lineMat = new THREE.MeshBasicMaterial({ color: 0xfff6e6, side: THREE.DoubleSide });
        for (let i = 0; i < poly.length; i++) {
          const p = poly[i], q = poly[(i + 1) % poly.length];
          const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
          if (len < 4) continue;
          const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.18, len), lineMat);
          strip.rotation.x = -Math.PI / 2;
          strip.rotation.z = -Math.atan2(q[0] - p[0], q[1] - p[1]);
          strip.position.set((p[0] + q[0]) * 0.5, y + 0.04, (p[1] + q[1]) * 0.5);
          grp.add(strip);
        }
      }

      // Add soccer goalposts on 中山大學足球場
      if (l.name && l.name.includes('足球場')) {
        const goalMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
        for (const side of [-1, 1]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.4, 0.25), goalMat);
          post.position.set(box.cx, y + 1.2, box.cz + side * ((box.maxZ - box.minZ) * 0.36));
          grp.add(post);
        }
      }
    }

    // Iconic Bodhi Plaza / National Emblem Circle (菩提樹廣場 / 國徽圓環) + Red-Brick Plaza Deck + 「國立中山大學」校碑!
    const emblemLm = window.NSYSU.config.landmarkDefs.find(d => d.id === 'plaza');
    if (emblemLm) {
      const ex = emblemLm.x || 0, ez = emblemLm.z || 0;
      const ey = terrain.getTerrainHeight(ex, ez) + 0.25;

      // Expansive red-brick plaza paving around Bodhi Circle (NSYSU signature!)
      const brickPlaza = new THREE.Mesh(
        new THREE.CylinderGeometry(28, 28.6, 0.24, 32),
        new THREE.MeshStandardMaterial({ map: window.NSYSU.textures.getRedBrickPlazaTexture(), roughness: 0.9 })
      );
      brickPlaza.position.set(ex, ey - 0.04, ez);
      brickPlaza.receiveShadow = true;
      grp.add(brickPlaza);

      const circle = new THREE.Mesh(
        new THREE.CylinderGeometry(11.5, 12.2, 0.5, 28),
        new THREE.MeshStandardMaterial({ color: 0xe3d7c6, roughness: 0.85 })
      );
      circle.position.set(ex, ey + 0.08, ez);
      grp.add(circle);
      const blueRing = new THREE.Mesh(
        new THREE.CylinderGeometry(6.8, 6.8, 0.62, 28),
        new THREE.MeshStandardMaterial({ color: 0x16468c, roughness: 0.65 })
      );
      blueRing.position.set(ex, ey + 0.16, ez);
      grp.add(blueRing);
      const star = new THREE.Mesh(
        new THREE.CylinderGeometry(2.6, 2.6, 0.72, 12),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 })
      );
      star.position.set(ex, ey + 0.22, ez);
      grp.add(star);

      // Iconic 「國立中山大學」 Red-Brick Campus Monument Wall (校碑) right on the plaza edge!
      const monX = ex - 18, monZ = ez + 6;
      const monY = terrain.getTerrainHeight(monX, monZ);
      const monGrp = new THREE.Group();
      const monBase = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.6, 8.6), new THREE.MeshStandardMaterial({ color: 0xd9cec0, roughness: 0.88 }));
      monBase.position.y = 0.3;
      monBase.receiveShadow = true;
      monGrp.add(monBase);
      const monWall = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.9, 7.6), new THREE.MeshStandardMaterial({ color: 0x993d2e, roughness: 0.86 }));
      monWall.position.y = 2.05;
      monWall.castShadow = true; monWall.receiveShadow = true;
      monGrp.add(monWall);
      const monCap = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.26, 8.1), new THREE.MeshStandardMaterial({ color: 0xe6ddd0, roughness: 0.8 }));
      monCap.position.y = 3.55;
      monGrp.add(monCap);
      const signTex = window.NSYSU.textures.getBuildingSignTexture('國立中山大學', 'National Sun Yat-sen University');
      const plaqueF = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 1.8), new THREE.MeshBasicMaterial({ map: signTex }));
      plaqueF.position.set(-0.50, 2.1, 0);
      plaqueF.rotation.y = -Math.PI / 2;
      monGrp.add(plaqueF);
      const plaqueB = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 1.8), new THREE.MeshBasicMaterial({ map: signTex }));
      plaqueB.position.set(0.50, 2.1, 0);
      plaqueB.rotation.y = Math.PI / 2;
      monGrp.add(plaqueB);
      // Warm flowerbed planter strip
      const planter = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.45, 7.4), new THREE.MeshStandardMaterial({ color: 0x3b6e33, roughness: 0.95 }));
      planter.position.set(0, 0.65, 0);
      monGrp.add(planter);
      monGrp.position.set(monX, monY, monZ);
      monGrp.rotation.y = -0.18;
      grp.add(monGrp);
      // Solid anti-clipping collider for 「國立中山大學」校碑 (includes front planter ledge!)
      addBoxCollider(monX, monZ, 1.32, 4.45, -0.18, monY + 4.2);
    }

    // Solid anti-clipping collider for the real NSYSU roundabout center island!
    if (window.NSYSU.roads && window.NSYSU.roads.getRoundabouts) {
      for (const rb of window.NSYSU.roads.getRoundabouts()) {
        addCircleCollider(rb.x, rb.z, rb.innerR + 0.3, rb.y + 4.5);
      }
    }

    // Solid anti-clipping colliders for 蓮海路高架橋 reinforced-concrete bridge piers!
    if (window.NSYSU.roads && window.NSYSU.roads.getViaductPiers) {
      for (const pr of window.NSYSU.roads.getViaductPiers()) {
        addCircleCollider(pr.x, pr.z, pr.r, pr.topY);
      }
    }

    // Iconic nsysu-guard Campus Props: 3D colorful N-S-Y-S-U letters, white circular pavilion & guard booths!
    const gOff = terrain.getGuardOffset ? terrain.getGuardOffset() : { dx: -71.93, dz: -210.40 };
    const gdX = gOff.dx, gdZ = gOff.dz;

    // 1. 3D Colorful 「N-S-Y-S-U」 Block Letters at 中庭廣場
    {
      const lx = 117 + gdX, lz = 226.5 + gdZ;
      const ly = terrain.getTerrainHeight(lx, lz);
      const lGrp = new THREE.Group();
      lGrp.position.set(lx, ly, lz);
      lGrp.rotation.y = -0.12;
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.25, 1.0), new THREE.MeshLambertMaterial({ color: 0x6d6a66, flatShading: true }));
      plinth.position.y = 0.12; plinth.receiveShadow = true; lGrp.add(plinth);
      const letCols = [0x1f8a4c, 0xe87a22, 0xf2c01e, 0x2456b8, 0xd3262f];
      const mkBar = (w, h, bx, by, rz, mat, xOff) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.45), mat);
        m.position.set(xOff + bx, 0.24 + by, 0);
        m.rotation.z = rz;
        m.castShadow = true;
        lGrp.add(m);
      };
      ['N', 'S', 'Y', 'S', 'U'].forEach((ch, idx) => {
        const xOff = -3.8 + idx * 1.9;
        const mMat = new THREE.MeshLambertMaterial({ color: letCols[idx], flatShading: true });
        if (ch === 'N') {
          mkBar(0.38, 2.0, -0.52, 1.0, 0, mMat, xOff);
          mkBar(0.38, 2.0, 0.52, 1.0, 0, mMat, xOff);
          mkBar(0.38, 2.1, 0, 1.0, 0.5, mMat, xOff);
        } else if (ch === 'U') {
          mkBar(0.38, 1.7, -0.52, 1.15, 0, mMat, xOff);
          mkBar(0.38, 1.7, 0.52, 1.15, 0, mMat, xOff);
          mkBar(1.3, 0.40, 0, 0.20, 0, mMat, xOff);
        } else if (ch === 'Y') {
          mkBar(0.38, 1.0, 0, 0.5, 0, mMat, xOff);
          mkBar(0.38, 1.25, -0.35, 1.45, 0.55, mMat, xOff);
          mkBar(0.38, 1.25, 0.35, 1.45, -0.55, mMat, xOff);
        } else {
          for (const sy of [0.2, 1.0, 1.8]) mkBar(1.32, 0.38, 0, sy, 0, mMat, xOff);
          mkBar(0.38, 0.8, -0.46, 1.4, 0, mMat, xOff);
          mkBar(0.38, 0.8, 0.46, 0.6, 0, mMat, xOff);
        }
      });
      grp.add(lGrp);
      addBoxCollider(lx, lz, 4.9, 0.65, -0.12, ly + 2.6);
    }

    // 2. White Circular Pavilion (白色圓亭與銅像) on the 4-step 中庭廣場 disc!
    {
      const px = 108 + gdX, pz = 183.4 + gdZ;
      const py = terrain.getTerrainHeight(px, pz) + 0.68;
      const pGrp = new THREE.Group();
      pGrp.position.set(px, py, pz);
      const wMat = new THREE.MeshLambertMaterial({ color: 0xefece4, flatShading: true });
      const bzMat = new THREE.MeshLambertMaterial({ color: 0x5b5a4c, flatShading: true });
      const pBase = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.5, 0.45, 20), wMat);
      pBase.position.y = 0.22; pBase.receiveShadow = true; pGrp.add(pBase);
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.24, 3.8, 8), wMat);
        col.position.set(Math.cos(ang) * 3.6, 2.3, Math.sin(ang) * 3.6);
        col.castShadow = true;
        pGrp.add(col);
      }
      const pRing = new THREE.Mesh(new THREE.CylinderGeometry(4.3, 4.3, 0.55, 20), wMat);
      pRing.position.y = 4.35; pRing.castShadow = true; pGrp.add(pRing);
      const pDome = new THREE.Mesh(new THREE.SphereGeometry(3.8, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), wMat);
      pDome.scale.y = 0.58; pDome.position.y = 4.6; pDome.castShadow = true; pGrp.add(pDome);
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.68, 1.35, 10), wMat);
      ped.position.y = 1.1; pGrp.add(ped);
      const statue = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.30, 1.45, 8), bzMat);
      statue.position.y = 2.45; pGrp.add(statue);
      grp.add(pGrp);
      addCircleCollider(px, pz, 0.85, py + 3.5);
    }

    // 3. Authentic Campus Security Guard Booths (管制哨) from nsysu-guard gates!
    const gGates = (window.NSYSU_GUARD_TERRAIN && window.NSYSU_GUARD_TERRAIN.gates) || [];
    const boothBodyMat = new THREE.MeshLambertMaterial({ color: 0xf3efe4, flatShading: true });
    const boothGlassMat = new THREE.MeshLambertMaterial({ color: 0x4b5d70, flatShading: true });
    const boothRoofMat = new THREE.MeshLambertMaterial({ color: 0xc73e3a, flatShading: true });
    const boothYelMat = new THREE.MeshLambertMaterial({ color: 0xf4c53a, flatShading: true });
    for (const g of gGates) {
      const gx = g.x + gdX, gz = g.z + gdZ;
      const rot = (g.rot || 0) * Math.PI / 180;
      const off = (g.width || 6) * 0.5 + 1.9;
      const bx = gx + Math.cos(rot) * off;
      const bz = gz - Math.sin(rot) * off;
      const by = terrain.getTerrainHeight(bx, bz);
      const bGrp = new THREE.Group();
      bGrp.position.set(bx, by, bz);
      bGrp.rotation.y = rot;
      const baseB = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.1, 1.9), boothBodyMat); baseB.position.y = 0.55; baseB.castShadow = true; bGrp.add(baseB);
      const midG = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.05, 1.8), boothGlassMat); midG.position.y = 1.6; bGrp.add(midG);
      const roofB = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.24, 2.4), boothRoofMat); roofB.position.y = 2.24; roofB.castShadow = true; bGrp.add(roofB);
      const postY = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.1, 0.32), boothYelMat); postY.position.set(-1.3, 0.55, 0); bGrp.add(postY);
      // Raised red/white barrier arm so cars & scooters pass freely!
      const armGrp = new THREE.Group();
      armGrp.position.set(-1.3, 1.1, 0);
      armGrp.rotation.z = -1.25;
      for (let k = 0; k < 6; k++) {
        const seg = new THREE.Mesh(
          new THREE.BoxGeometry(0.75, 0.11, 0.09),
          new THREE.MeshBasicMaterial({ color: k % 2 ? 0xfff6e6 : 0xe0302a })
        );
        seg.position.set(-0.45 - k * 0.75, 0, 0);
        armGrp.add(seg);
      }
      bGrp.add(armGrp);
      grp.add(bGrp);
      addBoxCollider(bx, bz, 0.95, 1.05, rot, by + 2.6);
    }

    // Cozy Louisa Coffee outdoor seaside patio right outside 蔣公行館!
    const lxP = -97.5, lzP = -92.0;
    const lyP = Math.max(4.4, terrain.getTerrainHeight(lxP, lzP));
    const patio = new THREE.Group();
    patio.position.set(lxP, lyP, lzP);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.22, 16.5), new THREE.MeshStandardMaterial({ color: 0x7a5134, roughness: 0.9 }));
    deck.position.y = 0.11; deck.receiveShadow = true; patio.add(deck);
    const umbMat = new THREE.MeshStandardMaterial({ color: 0xe87a1e, roughness: 0.65 });
    const tableMat = new THREE.MeshStandardMaterial({ color: 0xf0e6d8, roughness: 0.5 });
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x3b2416, roughness: 0.6 });
    for (const dz of [-5.2, -1.8, 1.8, 5.2]) {
      const tbl = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.08, 12), tableMat);
      tbl.position.set(0, 0.92, dz); patio.add(tbl);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.55, 8), poleMat);
      pole.position.set(0, 1.35, dz); patio.add(pole);
      const top = new THREE.Mesh(new THREE.ConeGeometry(1.55, 0.55, 8), umbMat);
      top.position.set(0, 2.65, dz); top.castShadow = true; patio.add(top);
    }
    grp.add(patio);

    // Solid anti-clipping colliders for tunnel portal stone piers!
    const tMeta = terrain.getTunnelMeta();
    if (tMeta && tMeta.pts.length >= 2) {
      for (const endIdx of [0, tMeta.pts.length - 1]) {
        const pt = tMeta.pts[endIdx];
        const next = tMeta.pts[endIdx === 0 ? 1 : endIdx - 1];
        const ang = Math.atan2(pt[1] - next[1], pt[0] - next[0]);
        const perpX = -Math.sin(ang), perpZ = Math.cos(ang);
        const pierDist = tMeta.halfWidth + 1.1;
        for (const side of [-1, 1]) {
          addCircleCollider(pt[0] + perpX * pierDist * side, pt[1] + perpZ * pierDist * side, 1.55, 45);
        }
      }
    }

    // Parked scooters, cars & YouBikes across all 21 official lots are now managed by js/vehicles.js!

    // Iconic Seawall Concrete Coping & Faceted Tetrapods (nsysu-guard #c9bfb2 / #a49c94)
    const tetraGeo = new THREE.TetrahedronGeometry(1.75);
    const tetraMat = new THREE.MeshLambertMaterial({ color: 0xa49c94, flatShading: true });
    const tetraPos = [];
    for (const seg of (data.coastline || [])) {
      for (let i = 0; i < seg.length - 1; i++) {
        const a = seg[i], b = seg[i + 1];
        const midZ = (a[1] + b[1]) * 0.5;
        const midX = (a[0] + b[0]) * 0.5;
        if (midZ < -680 || midZ > 260 || midX > -120) continue;
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const steps = Math.max(1, Math.floor(len / 5.5));
        for (let s = 0; s < steps; s++) {
          const t = s / steps;
          tetraPos.push([a[0] + (b[0] - a[0]) * t - 3.5, a[1] + (b[1] - a[1]) * t]);
        }
      }
    }
    if (tetraPos.length > 0) {
      const cap = Math.min(260, tetraPos.length);
      const tetras = new THREE.InstancedMesh(tetraGeo, tetraMat, cap);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < cap; i++) {
        const p = tetraPos[i];
        dummy.position.set(p[0], 0.65 + Math.random() * 0.5, p[1]);
        dummy.rotation.set((Math.random() - 0.5) * 0.8, Math.random() * 6.28, (Math.random() - 0.5) * 0.8);
        dummy.scale.setScalar(0.85 + Math.random() * 0.45);
        dummy.updateMatrix();
        tetras.setMatrixAt(i, dummy.matrix);
      }
      tetras.instanceMatrix.needsUpdate = true;
      grp.add(tetras);
    }

    // Beach umbrellas & surf racks near 西子灣沙灘會館
    const beachLm = window.NSYSU.config.landmarkDefs.find(d => d.id === 'beach');
    if (beachLm) {
      const bx = beachLm.x - 42, bz = beachLm.z;
      const colors = [0xff6b57, 0xffd166, 0x4ecdc4, 0xffffff];
      for (let i = 0; i < 10; i++) {
        const ux = bx - 8 - (i % 2) * 10 + (Math.random() - 0.5) * 6;
        const uz = bz - 55 + i * 12;
        const uy = terrain.getTerrainHeight(ux, uz);
        if (uy < 0.3 || uy > 6) continue;
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.8, 6), new THREE.MeshStandardMaterial({ color: 0x8b6b4a }));
        pole.position.set(ux, uy + 1.4, uz);
        grp.add(pole);
        const top = new THREE.Mesh(new THREE.ConeGeometry(2.1, 0.75, 8), new THREE.MeshStandardMaterial({ color: colors[i % colors.length], roughness: 0.7 }));
        top.position.set(ux, uy + 2.8, uz);
        top.castShadow = true;
        grp.add(top);
        addCircleCollider(ux, uz, 0.35, uy + 3.2);
      }
    }

    // Snack vendor stalls
    for (const v of window.NSYSU.config.snackVendors) {
      const xz = window.NSYSU.config.latLonToXZ(v.lat, v.lon);
      v.x = xz.x; v.z = xz.z;
      const vy = Math.max(0.5, terrain.getTerrainHeight(xz.x, xz.z));
      const booth = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.1, 2.0), new THREE.MeshStandardMaterial({ color: 0xf4ece0, roughness: 0.7 }));
      base.position.y = 0.55;
      booth.add(base);
      const awning = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.35, 2.6), new THREE.MeshStandardMaterial({ color: 0xe6653d, roughness: 0.6 }));
      awning.position.y = 2.65;
      awning.castShadow = true;
      booth.add(awning);
      for (const sx of [-1.4, 1.4]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 6), new THREE.MeshStandardMaterial({ color: 0x5c4a38 }));
        post.position.set(sx, 1.3, 0.85);
        booth.add(post);
      }
      booth.position.set(xz.x, vy, xz.z);
      grp.add(booth);
      addBoxCollider(xz.x, xz.z, 1.75, 1.15, 0, vy + 3.0);
    }

    scene.add(grp);
  }

  // Minimal zero-dependency geometry merger for multi-frond palm crowns & multi-lobe banyans
  function mergeGeos(geos) {
    let totalVerts = 0;
    const nonIndexed = geos.map(g => g.index ? g.toNonIndexed() : g.clone());
    for (const g of nonIndexed) totalVerts += g.attributes.position.count;
    const pos = new Float32Array(totalVerts * 3);
    const norm = new Float32Array(totalVerts * 3);
    let offset = 0;
    for (const g of nonIndexed) {
      if (!g.attributes.normal) g.computeVertexNormals();
      pos.set(g.attributes.position.array, offset * 3);
      norm.set(g.attributes.normal.array, offset * 3);
      offset += g.attributes.position.count;
    }
    const merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    merged.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
    return merged;
  }

  function makePalmCrownGeo() {
    const parts = [];
    const frondCount = 8;
    for (let i = 0; i < frondCount; i++) {
      const ang = (i / frondCount) * Math.PI * 2;
      const g1 = new THREE.BoxGeometry(0.65, 0.12, 3.2);
      g1.translate(0, 0, 1.5);
      g1.rotateX(0.28 + (i % 2) * 0.18);
      g1.rotateY(ang);
      g1.translate(0, 8.9, 0);
      parts.push(g1);
      const g2 = new THREE.ConeGeometry(0.45, 2.2, 4);
      g2.rotateX(Math.PI * 0.5 + 0.65);
      g2.translate(0, -0.55, 3.4);
      g2.rotateY(ang);
      g2.translate(0, 8.9, 0);
      parts.push(g2);
    }
    return mergeGeos(parts);
  }

  function makeBanyanCanopyGeo() {
    // nsysu-guard crisp faceted low-poly banyan cluster (Icosahedron detail 0)
    const lobes = [
      [0, 6.4, 0, 3.0, 2.1, 3.0],
      [-2.1, 5.6, 1.1, 2.2, 1.6, 2.2],
      [2.0, 5.8, -0.9, 2.3, 1.65, 2.1],
      [0.6, 5.4, 2.0, 2.0, 1.5, 2.0],
      [-0.8, 5.5, -2.1, 2.1, 1.55, 2.1]
    ];
    const parts = lobes.map(([x, y, z, sx, sy, sz]) => {
      const g = new THREE.IcosahedronGeometry(1, 0);
      g.scale(sx, sy, sz);
      g.translate(x, y, z);
      return g;
    });
    return mergeGeos(parts);
  }

  function makeForestClusterGeo() {
    // nsysu-guard crisp faceted Shoushan jungle canopy
    const lobes = [
      [0, 3.6, 0, 4.1, 2.9, 4.1],
      [2.6, 2.7, 1.6, 3.0, 2.2, 3.0],
      [-2.5, 2.8, -1.4, 2.9, 2.3, 2.9]
    ];
    return mergeGeos(lobes.map(([x, y, z, sx, sy, sz]) => {
      const g = new THREE.IcosahedronGeometry(1, 0);
      g.scale(sx, sy, sz);
      g.translate(x, y, z);
      return g;
    }));
  }

  function buildVegetation(scene, data) {
    const terrain = window.NSYSU.terrain;
    const dem = data.dem;
    const dummy = new THREE.Object3D();
    const inParking = (px, pz) => window.NSYSU.vehicles && window.NSYSU.vehicles.isPointInParkingLot && window.NSYSU.vehicles.isPointInParkingLot(px, pz, 3.8);
    const inLeisure = (px, pz) => (data.leisure || []).some(l => l.poly && l.poly.length >= 3 && pointInPoly(px, pz, l.poly));

    // 1. Real arched multi-frond Coconut Palms along 西子灣 coastline & 蓮海路!
    const plazaLm = window.NSYSU.config.landmarkDefs.find(d => d.id === 'plaza');
    const palmTrunks = [];
    for (let i = 0; i < 900 && palmTrunks.length < 165; i++) {
      const x = dem.xMin + Math.random() * (dem.xMax - dem.xMin);
      const z = dem.zMin + Math.random() * (dem.zMax - dem.zMin);
      if (plazaLm && Math.hypot(x - plazaLm.x, z - plazaLm.z) < 20) continue;
      const y = terrain.getTerrainHeight(x, z);
      const dc = terrain.distToCoast(x, z);
      if (y > 1.2 && y < 14 && dc < 155 && !isInsideAnyBuilding(x, z, 3) && !isNearRoad(x, z, 3.5) && !inParking(x, z) && !inLeisure(x, z)) {
        palmTrunks.push({ x, y, z, s: 0.85 + Math.random() * 0.5, rot: Math.random() * 6.28 });
      }
    }
    if (palmTrunks.length > 0) {
      palmCount = palmTrunks.length;
      const tGeo = new THREE.CylinderGeometry(0.16, 0.34, 8.9, 7);
      tGeo.translate(0, 4.45, 0);
      const cGeo = makePalmCrownGeo();
      const tMesh = new THREE.InstancedMesh(tGeo, new THREE.MeshStandardMaterial({ color: 0x7d6245, roughness: 0.94 }), palmCount);
      const cMesh = new THREE.InstancedMesh(cGeo, new THREE.MeshStandardMaterial({ color: 0x357434, roughness: 0.78 }), palmCount);
      tMesh.castShadow = true; cMesh.castShadow = true;
      for (let i = 0; i < palmCount; i++) {
        const p = palmTrunks[i];
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(0.08 * Math.sin(p.rot), p.rot, 0.08 * Math.cos(p.rot));
        dummy.scale.setScalar(p.s);
        dummy.updateMatrix();
        tMesh.setMatrixAt(i, dummy.matrix);
        cMesh.setMatrixAt(i, dummy.matrix);
        addCircleCollider(p.x, p.z, 0.38 * p.s, p.y + 8.5 * p.s);
      }
      tMesh.instanceMatrix.needsUpdate = true;
      cMesh.instanceMatrix.needsUpdate = true;
      scene.add(tMesh); scene.add(cMesh);
    }

    // 2. Real multi-lobe Banyan / Bodhi Trees (榕樹/菩提樹) — keep spawn center completely clear!
    const banyans = [];
    for (let i = 0; i < 1100 && banyans.length < 210; i++) {
      const x = dem.xMin + Math.random() * (dem.xMax - dem.xMin);
      const z = dem.zMin + Math.random() * (dem.zMax - dem.zMin);
      if (plazaLm && Math.hypot(x - plazaLm.x, z - plazaLm.z) < 32) continue;
      const y = terrain.getTerrainHeight(x, z);
      if (y > 2.2 && y < 28 && !isInsideAnyBuilding(x, z, 3.8) && !isNearRoad(x, z, 3.8) && !inParking(x, z) && !inLeisure(x, z)) {
        banyans.push({ x, y, z, s: 0.78 + Math.random() * 0.62, rot: Math.random() * 6.28 });
      }
    }
    if (banyans.length > 0) {
      banyanCount = banyans.length;
      const tGeo = new THREE.CylinderGeometry(0.32, 0.56, 4.9, 7);
      tGeo.translate(0, 2.45, 0);
      const cGeo = makeBanyanCanopyGeo();
      const tMesh = new THREE.InstancedMesh(tGeo, new THREE.MeshLambertMaterial({ color: 0x8d7a66, flatShading: true }), banyanCount);
      const cMesh = new THREE.InstancedMesh(cGeo, new THREE.MeshLambertMaterial({ color: 0x6fa03e, flatShading: true }), banyanCount);
      tMesh.castShadow = false; cMesh.castShadow = true;
      for (let i = 0; i < banyanCount; i++) {
        const p = banyans[i];
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(0, p.rot, 0);
        dummy.scale.setScalar(p.s);
        dummy.updateMatrix();
        tMesh.setMatrixAt(i, dummy.matrix);
        cMesh.setMatrixAt(i, dummy.matrix);
        addCircleCollider(p.x, p.z, 0.52 * p.s, p.y + 7 * p.s);
      }
      tMesh.instanceMatrix.needsUpdate = true;
      cMesh.instanceMatrix.needsUpdate = true;
      scene.add(tMesh); scene.add(cMesh);
    }

    // 3. Lush Shoushan / Chaishan multi-lobe jungle canopy (rich varied deep greens!)
    const forest = [];
    for (let i = 0; i < 4000 && forest.length < 1100; i++) {
      const x = dem.xMin + Math.random() * (dem.xMax - dem.xMin);
      const z = dem.zMin + Math.random() * (dem.zMax - dem.zMin);
      const y = terrain.getTerrainHeight(x, z);
      if (y > 15 && !isInsideAnyBuilding(x, z, 3.0) && !isNearRoad(x, z, 6.2) && !inParking(x, z)) {
        const ti = terrain.getTunnelInfo(x, z);
        if (ti && ti.insideCorridor && y < ti.floorY + 12) continue;
        forest.push({ x, y, z, s: 0.95 + Math.random() * 1.1, rot: Math.random() * 6.28 });
      }
    }
    if (forest.length > 0) {
      forestCount = forest.length;
      const cGeo = makeForestClusterGeo();
      const cMesh = new THREE.InstancedMesh(
        cGeo,
        new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }),
        forestCount
      );
      const guardGreens = [0x56793f, 0x486b3b, 0x4f7340, 0x658a48, 0x5d8f38, 0x7fb04a];
      const col = new THREE.Color();
      for (let i = 0; i < forestCount; i++) {
        const p = forest[i];
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(0, p.rot, 0);
        dummy.scale.setScalar(p.s);
        dummy.updateMatrix();
        cMesh.setMatrixAt(i, dummy.matrix);
        col.setHex(guardGreens[i % guardGreens.length]);
        cMesh.setColorAt(i, col);
      }
      cMesh.instanceMatrix.needsUpdate = true;
      if (cMesh.instanceColor) cMesh.instanceColor.needsUpdate = true;
      scene.add(cMesh);
    }
  }

  function resolveLandmarks(data) {
    const defs = window.NSYSU.config.landmarkDefs;
    const terrain = window.NSYSU.terrain;
    for (const d of defs) {
      let resolved = null;
      if (d.match) {
        if (d.matchType === 'road') {
          const hit = (data.roads || []).find(r => r.name && r.name.includes(d.match));
          if (hit && hit.pts && hit.pts.length > 0) {
            const mid = hit.pts[Math.floor(hit.pts.length / 2)];
            resolved = { x: mid[0], z: mid[1] };
          }
        } else if (d.matchType === 'leisure') {
          const hit = (data.leisure || []).find(l => l.name && l.name.includes(d.match));
          if (hit && hit.poly && hit.poly.length > 0) {
            const box = polyCenter(hit.poly);
            resolved = { x: box.cx, z: box.cz };
          }
        } else {
          const hit = (data.buildings || []).find(b => b.name && b.name.includes(d.match));
          if (hit && hit.poly && hit.poly.length > 0) {
            const box = polyCenter(hit.poly);
            resolved = { x: box.cx, z: box.cz };
          }
        }
      }
      if (!resolved) {
        resolved = window.NSYSU.config.latLonToXZ(d.lat, d.lon);
      }
      d.x = resolved.x + (d.offset ? d.offset[0] : 0);
      d.z = resolved.z + (d.offset ? d.offset[1] : 0);
      d.y = terrain.getSurfaceHeight(d.x, d.z);
    }
  }

  function updateNightLights(isNight, sunsetFactor) {
    // Streetlamp bulbs are now managed by window.NSYSU.roads.updateNightLights()
  }

  function init(scene, data) {
    colliders.length = 0;
    grid.clear();
    propGrid.clear();
    resolveLandmarks(data);
    buildBuildings(scene, data);
    buildLeisureAndLandmarks(scene, data);
    buildVegetation(scene, data);
  }

  return {
    init,
    getColliders: () => colliders,
    getRooftopUnder,
    resolveBuildingCollision,
    isInsideAnyBuilding,
    isPointInsideSolidBuilding,
    addCircleCollider,
    addBoxCollider,
    updateNightLights,
    getStats: () => ({ buildings: colliders.length, palms: palmCount, banyans: banyanCount, forest: forestCount })
  };
})();
