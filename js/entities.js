/* NSYSU Open World - Formosan Macaques AI, Campus Shuttle Bus, Students & Harbor Ships */
window.NSYSU = window.NSYSU || {};

window.NSYSU.entities = (function () {
  const monkeys = [];
  const students = [];
  const ships = [];
  const bananas = [];
  let busObj = null;
  let busCurve = null;
  let busT = 0;
  let busPose = { x: 0, y: 5, z: 0, yaw: 0, speed: 12 };
  let monkeyMat = null;
  let grp = null;

  function buildMonkeyMesh() {
    const g = new THREE.Group();
    const fur = monkeyMat || new THREE.MeshStandardMaterial({ color: 0x7c5c3f, roughness: 0.9 });
    const face = new THREE.MeshStandardMaterial({ color: 0xd9a88a, roughness: 0.7 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.46, 0.56), fur);
    body.position.y = 0.42;
    body.castShadow = true;
    g.add(body);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, 0.32), fur);
    head.position.set(0, 0.74, -0.2);
    g.add(head);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.1), face);
    snout.position.set(0, 0.70, -0.37);
    g.add(snout);
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.52, 6), fur);
    tail.position.set(0, 0.62, 0.32);
    tail.rotation.x = 0.55;
    g.add(tail);
    return g;
  }

  function spawnMonkeys() {
    monkeyMat = new THREE.MeshStandardMaterial({ color: 0x75563b, roughness: 0.92 });
    const hotspots = [
      { id: 'liberal_arts', count: 8 },
      { id: 'wuling', count: 6 },
      { id: 'cuiheng', count: 5 },
      { id: 'activity', count: 5 },
      { id: 'shoushan_peak', count: 4 }
    ];
    const terrain = window.NSYSU.terrain;
    for (const hs of hotspots) {
      const lm = window.NSYSU.config.landmarkDefs.find(d => d.id === hs.id);
      if (!lm) continue;
      for (let i = 0; i < hs.count; i++) {
        const ang = (i / hs.count) * Math.PI * 2 + Math.random();
        const dist = 6 + Math.random() * 24;
        const x = lm.x + Math.cos(ang) * dist;
        const z = lm.z + Math.sin(ang) * dist;
        const y = terrain.getSurfaceHeight(x, z);
        const mesh = buildMonkeyMesh();
        mesh.position.set(x, y, z);
        grp.add(mesh);
        monkeys.push({
          mesh,
          homeX: lm.x, homeZ: lm.z,
          x, y, z,
          tx: x, tz: z,
          yaw: Math.random() * 6.28,
          state: 'wander',
          timer: Math.random() * 3,
          stealCooldown: 0,
          hopPhase: Math.random() * 6.28
        });
      }
    }
  }

  function buildCampusBus() {
    // Build smooth closed spline loop connecting real NSYSU landmarks
    const routeIds = ['tunnel', 'admin', 'library', 'activity', 'wuling', 'marine_sci', 'liberal_arts', 'wuling', 'mgmt', 'gym'];
    const pts = [];
    for (const id of routeIds) {
      const lm = window.NSYSU.config.landmarkDefs.find(d => d.id === id);
      if (lm) {
        const offsetX = id === 'liberal_arts' ? 14 : (id === 'admin' ? 12 : 0);
        pts.push(new THREE.Vector3(lm.x + offsetX, 0, lm.z));
      }
    }
    if (pts.length < 4) return;
    busCurve = new THREE.CatmullRomCurve3(pts, true, 'centripetal', 0.5);

    busObj = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(2.7, 2.7, 8.6),
      new THREE.MeshStandardMaterial({ color: 0xf7f7f2, roughness: 0.45, metalness: 0.1 })
    );
    body.position.y = 1.95;
    body.castShadow = true;
    busObj.add(body);
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(2.76, 0.72, 8.64),
      new THREE.MeshStandardMaterial({ color: 0x1e6ab3, roughness: 0.4 })
    );
    stripe.position.y = 1.25;
    busObj.add(stripe);
    const winBand = new THREE.Mesh(
      new THREE.BoxGeometry(2.74, 0.92, 7.6),
      new THREE.MeshStandardMaterial({ color: 0x20354a, roughness: 0.2, metalness: 0.6 })
    );
    winBand.position.y = 2.45;
    busObj.add(winBand);
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.8, 0.48),
      new THREE.MeshBasicMaterial({ map: window.NSYSU.textures.getTunnelSignTexture('環校公車') })
    );
    sign.position.set(0, 2.9, -4.34);
    sign.rotation.y = Math.PI;
    busObj.add(sign);
    const wGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.34, 12);
    wGeo.rotateZ(Math.PI / 2);
    const wMat = new THREE.MeshStandardMaterial({ color: 0x1c1f24 });
    for (const [wx, wz] of [[-1.3, -2.6], [1.3, -2.6], [-1.3, 2.6], [1.3, 2.6]]) {
      const w = new THREE.Mesh(wGeo, wMat);
      w.position.set(wx, 0.48, wz);
      busObj.add(w);
    }
    grp.add(busObj);
  }

  function spawnStudents() {
    const colors = ['#2b6cb0', '#c53030', '#2f855a', '#d69e2e', '#6b46c1', '#e2e8f0'];
    const centerIds = ['admin', 'plaza', 'library', 'activity', 'track', 'beach', 'seawall'];
    const terrain = window.NSYSU.terrain;
    for (let i = 0; i < 24; i++) {
      const lm = window.NSYSU.config.landmarkDefs.find(d => d.id === centerIds[i % centerIds.length]);
      if (!lm) continue;
      const parts = window.NSYSU.character
        ? window.NSYSU.character.createCharacter({ shirtColor: colors[i % colors.length] })
        : null;
      const g = parts ? parts.group : new THREE.Group();
      const ang = Math.random() * Math.PI * 2;
      const r = 10 + Math.random() * 34;
      const x = lm.x + Math.cos(ang) * r;
      const z = lm.z + Math.sin(ang) * r;
      const y = Math.max(0.5, terrain.getSurfaceHeight(x, z));
      g.position.set(x, y, z);
      grp.add(g);
      students.push({
        mesh: g, parts, x, z, baseX: lm.x, baseZ: lm.z,
        ang: Math.random() * 6.28, rad: 10 + Math.random() * 28,
        speed: 0.08 + Math.random() * 0.14, bumpCd: 0
      });
    }
  }

  function spawnHarborShips() {
    const configs = [
      { x: -580, z: -200, len: 115, w: 20, col: 0x204868, speed: 9.5, dir: 1 },
      { x: -820, z: 450, len: 145, w: 24, col: 0x9e3428, speed: 7.2, dir: -1 },
      { x: -420, z: 980, len: 32, w: 9, col: 0xf4f4f0, speed: 12.0, dir: 1 }, // Kaohsiung ferry
      { x: -1020, z: -580, len: 160, w: 26, col: 0x2d6b5e, speed: 6.5, dir: 1 }
    ];
    for (const c of configs) {
      const sg = new THREE.Group();
      const hull = new THREE.Mesh(
        new THREE.BoxGeometry(c.w, 8.5, c.len),
        new THREE.MeshStandardMaterial({ color: c.col, roughness: 0.6, metalness: 0.2 })
      );
      hull.position.y = 3.2;
      sg.add(hull);
      const bridge = new THREE.Mesh(
        new THREE.BoxGeometry(c.w * 0.85, 11, c.len * 0.16),
        new THREE.MeshStandardMaterial({ color: 0xf0f2f5, roughness: 0.5 })
      );
      bridge.position.set(0, 12.5, -c.len * 0.34);
      sg.add(bridge);
      // Colorful cargo containers on big ships
      if (c.len > 60) {
        const boxColors = [0xd64538, 0x2b7cb3, 0xeb9e34, 0x3b8a5a];
        for (let k = 0; k < 5; k++) {
          const cont = new THREE.Mesh(
            new THREE.BoxGeometry(c.w * 0.78, 5.5, c.len * 0.11),
            new THREE.MeshStandardMaterial({ color: boxColors[k % boxColors.length], roughness: 0.7 })
          );
          cont.position.set(0, 10.2, c.len * 0.02 + (k - 1.5) * (c.len * 0.13));
          sg.add(cont);
        }
      }
      sg.position.set(c.x, 0.0, c.z);
      grp.add(sg);
      ships.push({ mesh: sg, x: c.x, z: c.z, speed: c.speed, dir: c.dir });
    }
  }

  function dropBanana(x, z) {
    const y = window.NSYSU.terrain.getSurfaceHeight(x, z) + 0.25;
    const mesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.09, 6, 10, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0xffe042, emissive: 0x806000, emissiveIntensity: 0.3 })
    );
    mesh.position.set(x, y, z);
    mesh.rotation.x = Math.PI * 0.4;
    grp.add(mesh);
    bananas.push({ mesh, x, z, life: 16 });
  }

  function shooMonkeys(px, pz) {
    let count = 0;
    for (const m of monkeys) {
      if (Math.hypot(m.x - px, m.z - pz) < 28) {
        m.state = 'flee';
        m.timer = 5.0;
        const dx = m.x - px, dz = m.z - pz;
        const l = Math.hypot(dx, dz) || 1;
        m.tx = m.x + (dx / l) * 30;
        m.tz = m.z + (dz / l) * 30;
        count++;
      }
    }
    if (count > 0) {
      window.NSYSU.audio.playMonkey();
      window.NSYSU.ui.toast(`👏 啪啪！成功嚇跑了 ${count} 隻台灣獼猴！`);
    } else {
      window.NSYSU.ui.toast('附近暫時沒有獼猴出沒～');
    }
  }

  function isNearBus(px, pz) {
    if (!busObj) return false;
    return Math.hypot(px - busPose.x, pz - busPose.z) < 12;
  }

  function update(dt, playerState) {
    const terrain = window.NSYSU.terrain;

    // Update decoy bananas
    for (let i = bananas.length - 1; i >= 0; i--) {
      bananas[i].life -= dt;
      bananas[i].mesh.rotation.z += dt * 1.6;
      if (bananas[i].life <= 0) {
        grp.remove(bananas[i].mesh);
        bananas.splice(i, 1);
      }
    }

    // Update Formosan Rock Macaque AI
    for (const m of monkeys) {
      if (m.stealCooldown > 0) m.stealCooldown -= dt;
      m.timer -= dt;

      const dPlayer = Math.hypot(playerState.x - m.x, playerState.z - m.z);

      // Check decoy banana attraction first!
      let targetBanana = null;
      let minBD = 35;
      for (const b of bananas) {
        const bd = Math.hypot(b.x - m.x, b.z - m.z);
        if (bd < minBD) { minBD = bd; targetBanana = b; }
      }

      if (m.state === 'flee') {
        if (m.timer <= 0) m.state = 'wander';
      } else if (targetBanana) {
        m.state = 'banana';
        m.tx = targetBanana.x; m.tz = targetBanana.z;
      } else if (playerState.snacks > 0 && dPlayer < 26 && m.stealCooldown <= 0 && !playerState.ridingBus && playerState.mode !== 'drone') {
        m.state = 'chase';
        m.tx = playerState.x; m.tz = playerState.z;
      } else if (m.timer <= 0) {
        m.state = 'wander';
        m.timer = 2.5 + Math.random() * 4;
        const ang = Math.random() * 6.28;
        const rad = Math.random() * 24;
        m.tx = m.homeX + Math.cos(ang) * rad;
        m.tz = m.homeZ + Math.sin(ang) * rad;
      }

      const dx = m.tx - m.x;
      const dz = m.tz - m.z;
      const dist = Math.hypot(dx, dz);
      const speed = m.state === 'chase' ? 6.8 : (m.state === 'flee' ? 8.5 : (m.state === 'banana' ? 7.5 : 2.3));

      if (dist > 0.6) {
        m.x += (dx / dist) * speed * dt;
        m.z += (dz / dist) * speed * dt;
        m.yaw = Math.atan2(-dx, -dz);
        m.hopPhase += dt * (speed * 2.1);
      }

      // Playful snack theft!
      if (m.state === 'chase' && dPlayer < 2.2 && playerState.snacks > 0 && m.stealCooldown <= 0 && !(playerState.graceTimer > 0)) {
        playerState.snacks--;
        m.stealCooldown = 14;
        m.state = 'flee';
        m.timer = 6;
        m.tx = m.x + (Math.random() - 0.5) * 40;
        m.tz = m.z + (Math.random() - 0.5) * 40;
        window.NSYSU.audio.playMonkey();
        window.NSYSU.ui.toast('🐒 糟了！你的早餐被柴山獼猴搶走了！（按 [F] 可驅趕、[Q] 可丟香蕉誘餌）');
      }

      m.y = Math.max(0.2, terrain.getSurfaceHeight(m.x, m.z));
      m.mesh.position.set(m.x, m.y + Math.abs(Math.sin(m.hopPhase)) * (dist > 0.6 ? 0.25 : 0.02), m.z);
      m.mesh.rotation.y = m.yaw;
    }

    // Update Campus Shuttle Bus
    if (busCurve && busObj) {
      busT = (busT + dt * 0.0046) % 1;
      const p = busCurve.getPointAt(busT);
      const pNext = busCurve.getPointAt((busT + 0.008) % 1);
      const by = Math.max(0.5, terrain.getSurfaceHeight(p.x, p.z));
      const yaw = Math.atan2(-(pNext.x - p.x), -(pNext.z - p.z));
      busObj.position.set(p.x, by, p.z);
      busObj.rotation.y = yaw;
      busPose = { x: p.x, y: by, z: p.z, yaw, speed: 12 };
    }

    // Update strolling students
    for (const s of students) {
      if (s.bumpCd > 0) s.bumpCd -= dt;
      s.ang += s.speed * dt;
      s.x = s.baseX + Math.cos(s.ang) * s.rad;
      s.z = s.baseZ + Math.sin(s.ang) * s.rad;
      const sy = Math.max(0.4, terrain.getSurfaceHeight(s.x, s.z));
      s.mesh.position.set(s.x, s.bumpCd > 2.2 ? sy + 0.35 : sy, s.z);
      s.mesh.rotation.y = -s.ang;
      if (s.parts && window.NSYSU.character) {
        window.NSYSU.character.animate(s.parts, { mode: 'walk', speed: s.speed * s.rad * 0.85, onGround: true, dt });
      }
    }

    // Update harbor ships cruising offshore Taiwan Strait / Kaohsiung Port
    for (const sh of ships) {
      sh.z += sh.dir * sh.speed * dt;
      if (sh.z > 1650) sh.z = -1650;
      if (sh.z < -1650) sh.z = 1650;
      sh.mesh.position.set(sh.x, 0.0 + Math.sin(performance.now() * 0.001 + sh.x) * 0.22, sh.z);
      sh.mesh.rotation.y = sh.dir > 0 ? Math.PI : 0;
    }
  }

  function init(scene) {
    grp = new THREE.Group();
    spawnMonkeys();
    buildCampusBus();
    spawnStudents();
    spawnHarborShips();
    scene.add(grp);
  }

  function resolveEntityCollisions(px, py, pz, pRad, pSpd) {
    const out = { hitBus: false, hitNpc: false, hitMonkey: false, x: px, z: pz, nx: 0, nz: 0 };
    // Solid collision against Campus Shuttle Bus
    if (busObj && Math.abs(py - busPose.y) < 3.2) {
      const minR = pRad + 2.65;
      const dx = out.x - busPose.x, dz = out.z - busPose.z;
      const d = Math.hypot(dx, dz);
      if (d < minR) {
        const nx = d < 0.001 ? 1 : dx / d;
        const nz = d < 0.001 ? 0 : dz / d;
        out.x = busPose.x + nx * (minR + 0.08);
        out.z = busPose.z + nz * (minR + 0.08);
        out.hitBus = true; out.nx = nx; out.nz = nz;
      }
    }
    // Pedestrian bumps (startle & leap aside)
    if (pSpd > 3.2) {
      for (const s of students) {
        if (s.bumpCd > 0) continue;
        const dx = s.x - out.x, dz = s.z - out.z;
        const d = Math.hypot(dx, dz);
        if (d < pRad + 0.85) {
          s.bumpCd = 3.0;
          s.ang += 0.25;
          out.hitNpc = true;
          out.nx = d > 0.001 ? -dx / d : 1;
          out.nz = d > 0.001 ? -dz / d : 0;
          break;
        }
      }
      // Monkey bumps (scamper away)
      for (const m of monkeys) {
        if (m.state === 'flee' && m.timer > 2.5) continue;
        const dx = m.x - out.x, dz = m.z - out.z;
        const d = Math.hypot(dx, dz);
        if (d < pRad + 0.75) {
          m.state = 'flee';
          m.timer = 4.0;
          const l = d > 0.001 ? d : 1;
          m.tx = m.x + (dx / l) * 28;
          m.tz = m.z + (dz / l) * 28;
          out.hitMonkey = true;
          if (window.NSYSU.audio && window.NSYSU.audio.playMonkey) window.NSYSU.audio.playMonkey();
          break;
        }
      }
    }
    return out;
  }

  return {
    init,
    update,
    shooMonkeys,
    dropBanana,
    isNearBus,
    resolveEntityCollisions,
    getBusPose: () => busPose,
    getMonkeyPositions: () => monkeys.map(m => ({ x: m.x, z: m.z }))
  };
})();
