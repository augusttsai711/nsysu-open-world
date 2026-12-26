/* NSYSU Open World - Multi-Mode Player & Vehicle Controller + Smooth Camera */
window.NSYSU = window.NSYSU || {};

window.NSYSU.player = (function () {
  const state = {
    x: 0, y: 8, z: 0,
    vx: 0, vy: 0, vz: 0,
    yaw: Math.PI * 0.45,  // Facing west-ish toward Sizihwan sea at spawn
    pitch: 0.18,
    camYaw: Math.PI * 0.45,
    camPitch: 0.22,
    camDist: 10.5,
    firstPerson: false,
    mode: 'walk', // 'walk' | 'scooter' | 'bike' | 'kayak' | 'glider' | 'drone' | 'bus'
    onGround: true,
    inWater: false,
    speed: 0,
    snacks: 2,
    bananas: 3,
    ridingBus: false,
    onRooftop: null,
    insideTunnel: false
  };

  let avatarGrp = null;
  let charParts = null;
  let mmbcuParts = null;
  let mmbcuColorIdx = 0;
  let scooterMesh = null;
  let scooterLight = null;
  let bikeMesh = null;
  let kayakMesh = null;
  let gliderMesh = null;

  const keys = {};
  let pointerLocked = false;
  let isDragging = false;
  let lastMouseX = 0, lastMouseY = 0;
  let walkAnim = 0;

  function buildAvatar(scene) {
    avatarGrp = new THREE.Group();

    // Refined articulated collegiate student avatar with auto-helmet
    charParts = window.NSYSU.character.createCharacter({ shirtColor: '#2663a8' });
    avatarGrp.add(charParts.group);

    // Authentic SYM MMBCU (曼巴 158) GT Sport-Tourer Scooter!
    mmbcuParts = window.NSYSU.mmbcu.createMMBCU({
      colorway: 'mambaGreen',
      lod: 'high',
      withLight: true,
      plate: 'NSU-158'
    });
    scooterMesh = mmbcuParts.group;
    scooterLight = mmbcuParts.headlight;
    scooterMesh.visible = false;
    avatarGrp.add(scooterMesh);

    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1a1d20, roughness: 0.9 });

    // YouBike style Campus Bicycle
    bikeMesh = new THREE.Group();
    const yMat = new THREE.MeshStandardMaterial({ color: 0xf4b632, roughness: 0.4, metalness: 0.25 });
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.55, 1.45), yMat);
    frame.position.y = 0.65;
    bikeMesh.add(frame);
    const bwGeo = new THREE.TorusGeometry(0.32, 0.045, 8, 16);
    bwGeo.rotateY(Math.PI / 2);
    const bwF = new THREE.Mesh(bwGeo, wheelMat); bwF.position.set(0, 0.34, -0.68); bikeMesh.add(bwF);
    const bwR = new THREE.Mesh(bwGeo, wheelMat); bwR.position.set(0, 0.34, 0.68); bikeMesh.add(bwR);
    const bBar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.64, 6), new THREE.MeshStandardMaterial({ color: 0x333333 }));
    bBar.rotation.z = Math.PI / 2;
    bBar.position.set(0, 1.06, -0.58);
    bikeMesh.add(bBar);
    bikeMesh.visible = false;
    avatarGrp.add(bikeMesh);

    // Sizihwan Sea Kayak (西灣獨木舟)
    kayakMesh = new THREE.Group();
    const kBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.45, 3.6, 10),
      new THREE.MeshStandardMaterial({ color: 0xff8c2b, roughness: 0.38, metalness: 0.1 })
    );
    kBody.rotation.x = Math.PI / 2;
    kBody.scale.set(1.05, 1.0, 0.48);
    kBody.position.y = 0.18;
    kBody.castShadow = true;
    kayakMesh.add(kBody);
    const paddle = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.06, 0.14), new THREE.MeshStandardMaterial({ color: 0x22262b }));
    paddle.position.set(0, 0.85, -0.2);
    kayakMesh.add(paddle);
    kayakMesh.visible = false;
    avatarGrp.add(kayakMesh);

    // Shoushan Paraglider canopy (壽山滑翔翼)
    gliderMesh = new THREE.Group();
    const wingMat = new THREE.MeshStandardMaterial({ color: 0xf7b731, side: THREE.DoubleSide, roughness: 0.55 });
    const wingGeo = new THREE.BoxGeometry(7.2, 0.18, 2.2);
    const wing = new THREE.Mesh(wingGeo, wingMat);
    wing.position.set(0, 3.6, 0);
    wing.castShadow = true;
    gliderMesh.add(wing);
    const wingAccent = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.22, 2.26), new THREE.MeshStandardMaterial({ color: 0xeb3b5a, roughness: 0.55 }));
    wingAccent.position.set(0, 3.62, 0);
    gliderMesh.add(wingAccent);
    // Subtle angled wingtips for realistic paraglider silhouette
    for (const side of [-1, 1]) {
      const tip = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.16, 2.1), new THREE.MeshStandardMaterial({ color: 0x227093, roughness: 0.55 }));
      tip.position.set(side * 4.15, 3.3, 0);
      tip.rotation.z = side * -0.45;
      gliderMesh.add(tip);
    }
    const lineMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 });
    for (const sx of [-2.4, -1.0, 1.0, 2.4]) {
      const lGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(sx, 3.5, 0),
        new THREE.Vector3(sx * 0.1, 1.4, 0)
      ]);
      gliderMesh.add(new THREE.Line(lGeo, lineMat));
    }
    gliderMesh.visible = false;
    avatarGrp.add(gliderMesh);

    scene.add(avatarGrp);
  }

  function bindInput(canvas) {
    window.addEventListener('keydown', e => {
      const tag = document.activeElement && document.activeElement.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') {
        return; // Allow typing nicknames & chat messages without moving player!
      }
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        if (!document.getElementById('map-modal').classList.contains('open')) e.preventDefault();
      }
      keys[e.code] = true;

      if (window.NSYSU.ui && window.NSYSU.ui.isOverlayOpen()) return;
      if (e.code === 'Enter') {
        const ci = document.getElementById('chat-input');
        if (ci) { e.preventDefault(); ci.focus(); }
        return;
      }

      if (e.code === 'Digit1') setMode('walk');
      else if (e.code === 'Digit2') setMode('scooter');
      else if (e.code === 'Digit3') setMode('bike');
      else if (e.code === 'Digit4') setMode('kayak');
      else if (e.code === 'Digit5') setMode('glider');
      else if (e.code === 'KeyP') setMode(state.mode === 'drone' ? 'walk' : 'drone');
      else if (e.code === 'KeyV') {
        state.firstPerson = !state.firstPerson;
        window.NSYSU.ui.toast(state.firstPerson ? '📷 第一人稱視角' : '🎥 第三人稱視角');
      } else if (e.code === 'KeyH') {
        if (state.mode === 'bike' || state.mode === 'scooter') {
          window.NSYSU.audio.playBell();
          window.NSYSU.ui.toast(state.mode === 'bike' ? '🔔 叮鈴叮鈴！借過一下～' : '📢 叭叭！');
        } else {
          document.body.classList.toggle('hud-hidden');
        }
      } else if (e.code === 'KeyG') {
        cycleMmbcuColor();
      } else if (e.code === 'KeyF') {
        if (window.NSYSU.entities) window.NSYSU.entities.shooMonkeys(state.x, state.z);
      } else if (e.code === 'KeyQ') {
        tossBanana();
      } else if (e.code === 'KeyE') {
        handleInteract();
      } else if (e.code === 'KeyM') {
        window.NSYSU.ui.toggleMap();
      } else if (e.code === 'Tab' || e.code === 'Slash') {
        e.preventDefault();
        window.NSYSU.ui.toggleHelp();
      }
    });

    window.addEventListener('keyup', e => { keys[e.code] = false; });

    // Seamless dual camera look: Pointer Lock OR click-and-drag fallback!
    canvas.addEventListener('mousedown', e => {
      if (e.button === 0 || e.button === 2) {
        isDragging = true;
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;
        window.NSYSU.audio.init();
      }
    });
    window.addEventListener('mouseup', () => { isDragging = false; });
    window.addEventListener('mousemove', e => {
      if (pointerLocked) {
        state.camYaw -= e.movementX * 0.0028;
        state.camPitch = Math.max(-0.55, Math.min(1.15, state.camPitch + e.movementY * 0.0024));
      } else if (isDragging) {
        const dx = e.clientX - lastMouseX;
        const dy = e.clientY - lastMouseY;
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;
        state.camYaw -= dx * 0.0052;
        state.camPitch = Math.max(-0.55, Math.min(1.15, state.camPitch + dy * 0.0042));
      }
    });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    canvas.addEventListener('dblclick', () => {
      if (canvas.requestPointerLock) canvas.requestPointerLock();
    });
    document.addEventListener('pointerlockchange', () => {
      pointerLocked = (document.pointerLockElement === canvas);
    });
    canvas.addEventListener('wheel', e => {
      state.camDist = Math.max(3.5, Math.min(36, state.camDist + e.deltaY * 0.015));
    }, { passive: true });
  }

  function tossBanana() {
    if (state.bananas <= 0) {
      window.NSYSU.ui.toast('🍌 香蕉誘餌用完了！去活動中心或隧道口超商補充吧。');
      return;
    }
    state.bananas--;
    const fx = -Math.sin(state.camYaw);
    const fz = -Math.cos(state.camYaw);
    const tx = state.x + fx * 11;
    const tz = state.z + fz * 11;
    if (window.NSYSU.entities) window.NSYSU.entities.dropBanana(tx, tz);
    window.NSYSU.ui.toast('🍌 丟出香蕉誘餌！附近獼猴被分散注意力了！');
  }

  function handleInteract() {
    if (state.ridingBus) {
      state.ridingBus = false;
      state.mode = 'walk';
      const ground = window.NSYSU.terrain.getSurfaceHeight(state.x, state.z, state.y);
      state.y = ground + 0.1;
      window.NSYSU.ui.toast('🚌 已從環校公車下車');
      return;
    }
    // Check bus proximity
    if (window.NSYSU.entities && window.NSYSU.entities.isNearBus(state.x, state.z)) {
      state.ridingBus = true;
      state.mode = 'bus';
      window.NSYSU.ui.toast('🚌 已搭乘中山環校公車！按 [E] 隨時下車。');
      return;
    }
    // Check snack vendor proximity
    for (const v of window.NSYSU.config.snackVendors) {
      if (Math.hypot(state.x - v.x, state.z - v.z) < 10) {
        state.snacks = Math.min(5, state.snacks + 1);
        state.bananas = Math.min(5, state.bananas + 2);
        window.NSYSU.audio.playCoin();
        window.NSYSU.ui.toast(`${v.icon} 在「${v.name}」買了 ${v.snack}！（早餐+1、香蕉誘餌+2）`);
        return;
      }
    }
  }

  function findNearestWaterPoint(x, z) {
    // Search westward toward Taiwan Strait in small steps
    for (let step = 1; step <= 60; step++) {
      const tx = x - step * 12;
      if (window.NSYSU.terrain.getTerrainHeight(tx, z) < -0.5) {
        return { x: tx - 8, z };
      }
    }
    // Fallback off Sizihwan Beach
    const b = window.NSYSU.config.latLonToXZ(22.6252, 120.2610);
    return { x: b.x, z: b.z };
  }

  function setMode(newMode) {
    if (state.ridingBus && newMode !== 'bus') {
      state.ridingBus = false;
    }
    if (newMode === 'kayak') {
      if (window.NSYSU.terrain.getTerrainHeight(state.x, state.z) > -0.2) {
        const wp = findNearestWaterPoint(state.x, state.z);
        state.x = wp.x; state.z = wp.z; state.y = 0.05;
        state.vx = 0; state.vy = 0; state.vz = 0;
        window.NSYSU.ui.toast('🛶 已幫你移至西子灣水域啟航獨木舟！');
      }
    }
    if (newMode === 'glider') {
      // Launch upward gently so glider works anywhere (or jump off 文學院/柴山!)
      const g = window.NSYSU.terrain.getSurfaceHeight(state.x, state.z, state.y);
      if (state.y < g + 8) {
        state.y = g + 26;
        state.vy = 2.0;
        window.NSYSU.ui.toast('🪂 乘著柴山上升氣流張開滑翔翼！');
      }
    }
    state.mode = newMode;
    updateVehicleMeshes();
    if (window.NSYSU.ui) window.NSYSU.ui.syncModeButtons(newMode);
  }

  function cycleMmbcuColor() {
    if (!mmbcuParts || !window.NSYSU.mmbcu) return;
    mmbcuColorIdx = (mmbcuColorIdx + 1) % window.NSYSU.mmbcu.COLORWAYS.length;
    const cw = window.NSYSU.mmbcu.applyColorway(mmbcuParts, window.NSYSU.mmbcu.COLORWAYS[mmbcuColorIdx].id);
    window.NSYSU.ui.toast(`🐍 曼巴 MMBCU 車色已切換：${cw.name}`);
  }

  function updateVehicleMeshes() {
    if (!avatarGrp || !charParts) return;
    scooterMesh.visible = (state.mode === 'scooter');
    bikeMesh.visible = (state.mode === 'bike');
    kayakMesh.visible = (state.mode === 'kayak');
    gliderMesh.visible = (state.mode === 'glider');
    charParts.group.visible = !state.firstPerson && state.mode !== 'drone' && state.mode !== 'bus';
    if (state.mode === 'scooter') {
      charParts.group.position.set(0, 0.28, 0.16);
    } else if (state.mode === 'bike') {
      charParts.group.position.set(0, 0.28, 0.14);
    } else if (state.mode === 'kayak') {
      charParts.group.position.set(0, -0.45, 0);
    } else if (state.mode === 'glider') {
      charParts.group.position.set(0, 0.15, 0);
    } else {
      charParts.group.position.set(0, 0, 0);
    }
  }

  function teleport(x, z, optionalY, optionalYaw) {
    state.ridingBus = false;
    state.x = x; state.z = z;
    const ground = window.NSYSU.terrain.getSurfaceHeight(x, z, optionalY !== undefined ? optionalY : undefined);
    state.y = optionalY !== undefined ? Math.max(optionalY, ground) : Math.max(0.1, ground);
    state.vx = 0; state.vy = 0; state.vz = 0;
    state.graceTimer = 4.5; // Brief monkey-theft grace window after fast travel!
    if (optionalYaw !== undefined) {
      state.yaw = optionalYaw;
      state.camYaw = optionalYaw;
    }
    if (state.mode === 'kayak' && window.NSYSU.terrain.getTerrainHeight(x, z) > 0) {
      state.mode = 'walk';
    }
    if (state.mode === 'bus') state.mode = 'walk';
    updateVehicleMeshes();
    if (window.NSYSU.ui) window.NSYSU.ui.syncModeButtons(state.mode);
  }

  function update(dt, camera, isNight) {
    if (!avatarGrp) return;
    const terrain = window.NSYSU.terrain;
    const bld = window.NSYSU.buildings;

    if (scooterLight) {
      scooterLight.intensity = (state.mode === 'scooter' && isNight > 0.25) ? 2.2 : 0;
    }

    // Riding AI Campus Shuttle Bus
    if (state.ridingBus && window.NSYSU.entities) {
      const bp = window.NSYSU.entities.getBusPose();
      state.x = bp.x; state.y = bp.y + 1.8; state.z = bp.z;
      state.yaw = bp.yaw;
      state.speed = bp.speed;
      avatarGrp.visible = false;
      updateCamera(camera, dt, bp.y + 3.2);
      return;
    }
    avatarGrp.visible = (state.mode !== 'drone');

    // Read movement input
    let fIn = 0, rIn = 0;
    if (keys['KeyW'] || keys['ArrowUp']) fIn += 1;
    if (keys['KeyS'] || keys['ArrowDown']) fIn -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) rIn += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) rIn -= 1;
    const sprint = !!(keys['ShiftLeft'] || keys['ShiftRight']);

    const fwdX = -Math.sin(state.camYaw);
    const fwdZ = -Math.cos(state.camYaw);
    const rightX = Math.cos(state.camYaw);
    const rightZ = -Math.sin(state.camYaw);

    let moveX = fwdX * fIn + rightX * rIn;
    let moveZ = fwdZ * fIn + rightZ * rIn;
    const mLen = Math.hypot(moveX, moveZ);
    if (mLen > 1e-4) { moveX /= mLen; moveZ /= mLen; }

    // Drone Free Camera Mode
    if (state.mode === 'drone') {
      const dSpeed = sprint ? 85 : 32;
      state.x += moveX * dSpeed * dt;
      state.z += moveZ * dSpeed * dt;
      if (keys['Space']) state.y += dSpeed * 0.7 * dt;
      if (keys['KeyC'] || keys['ControlLeft']) state.y -= dSpeed * 0.7 * dt;
      const minG = Math.max(0.8, terrain.getTerrainHeight(state.x, state.z) + 1.2);
      if (state.y < minG) state.y = minG;
      if (state.y > 460) state.y = 460;
      state.speed = Math.hypot(moveX, moveZ) * dSpeed;
      camera.position.set(state.x, state.y, state.z);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = state.camYaw;
      camera.rotation.x = -state.camPitch;
      camera.rotation.z = 0;
      return;
    }

    if (state.graceTimer > 0) state.graceTimer -= dt;
    const baseTerrainY = terrain.getTerrainHeight(state.x, state.z);
    // Update tunnel detection
    const tiCheck = terrain.getTunnelInfo(state.x, state.z);
    state.insideTunnel = !!(tiCheck && tiCheck.strictlyInside && state.y < tiCheck.floorY + 8);
    const isOcean = baseTerrainY < -0.25;
    state.inWater = (isOcean && state.y <= 0.35 && state.mode !== 'glider');

    if (state.mode === 'glider') {
      const glideFwd = 15 + (fIn > 0 ? 7 : (fIn < 0 ? -4 : 0));
      // Turn smoothly with A/D or mouse yaw
      if (rIn !== 0) state.camYaw -= rIn * 1.45 * dt;
      const gx = -Math.sin(state.camYaw);
      const gz = -Math.cos(state.camYaw);
      state.vx = gx * glideFwd;
      state.vz = gz * glideFwd;
      // Gentle sink rate + thermal updrafts over Shoushan ridges!
      const ridgeUpdraft = (baseTerrainY > 38 && state.y < 190) ? 2.6 : 0;
      const diveRate = (fIn > 0 ? -3.4 : (fIn < 0 ? -0.9 : -1.8)) + ridgeUpdraft;
      state.vy = THREE.MathUtils.lerp(state.vy, keys['Space'] ? 3.2 : diveRate, dt * 3);
      state.x += state.vx * dt;
      state.y += state.vy * dt;
      state.z += state.vz * dt;
      state.yaw = state.camYaw;

      const ground = terrain.getSurfaceHeight(state.x, state.z, state.y);
      const roof = bld.getRooftopUnder(state.x, state.z, state.y);
      const floorY = Math.max(0.05, ground, roof ? roof.y : -99);
      if (state.y <= floorY + 0.1) {
        state.y = floorY;
        state.mode = isOcean && floorY <= 0.2 ? 'kayak' : 'walk';
        updateVehicleMeshes();
        if (window.NSYSU.ui) {
          window.NSYSU.ui.syncModeButtons(state.mode);
          window.NSYSU.ui.toast(state.mode === 'kayak' ? '🌊 降落西子灣海域！' : '🪂 安全著陸！');
        }
      }
      state.speed = Math.hypot(state.vx, state.vz);
    } else if (state.mode === 'kayak') {
      const kSpeed = sprint ? 14.5 : 10.0;
      const tvx = moveX * kSpeed;
      const tvz = moveZ * kSpeed;
      state.vx = THREE.MathUtils.lerp(state.vx, tvx, dt * 3.5);
      state.vz = THREE.MathUtils.lerp(state.vz, tvz, dt * 3.5);
      const nx = state.x + state.vx * dt;
      const nz = state.z + state.vz * dt;
      if (terrain.getTerrainHeight(nx, nz) < 0.25) {
        state.x = nx; state.z = nz;
      } else {
        state.vx *= -0.2; state.vz *= -0.2;
      }
      state.y = 0.05 + Math.sin(performance.now() * 0.003) * 0.08;
      if (mLen > 0.1) {
        state.yaw = lerpAngle(state.yaw, Math.atan2(-moveX, -moveZ), dt * 5);
      }
      state.speed = Math.hypot(state.vx, state.vz);
    } else {
      // Walk / Swim / Scooter / Bike
      let maxSpd = state.inWater ? 5.2 : (sprint ? 11.2 : 6.6);
      let accel = 10.0;
      if (state.mode === 'scooter') { maxSpd = sprint ? 27 : 20; accel = 7.5; }
      else if (state.mode === 'bike') { maxSpd = sprint ? 17 : 12.5; accel = 8.0; }

      const tvx = moveX * maxSpd;
      const tvz = moveZ * maxSpd;
      state.vx = THREE.MathUtils.lerp(state.vx, tvx, Math.min(1, dt * accel));
      state.vz = THREE.MathUtils.lerp(state.vz, tvz, Math.min(1, dt * accel));

      let nx = state.x + state.vx * dt;
      let nz = state.z + state.vz * dt;

      // Tunnel corridor lateral guardrail when inside 西子灣隧道
      const ti = terrain.getTunnelInfo(nx, nz);
      state.insideTunnel = !!(ti && ti.strictlyInside && state.y < ti.floorY + 8);
      if (state.insideTunnel && ti.d > (terrain.getTunnelMeta().halfWidth - 0.9)) {
        const pushBack = (ti.d - (terrain.getTunnelMeta().halfWidth - 0.9));
        const dx = nx - ti.px, dz = nz - ti.pz;
        const dl = Math.hypot(dx, dz) || 1;
        nx -= (dx / dl) * pushBack;
        nz -= (dz / dl) * pushBack;
      }

      // Building footprint collision (unless above rooftop!)
      const colRadius = state.mode === 'scooter' ? 0.9 : 0.6;
      const res = bld.resolveBuildingCollision(nx, nz, state.y, colRadius);
      state.x = res.x;
      state.z = res.z;

      // Determine surface under feet (terrain, tunnel floor, or rooftop!)
      const surfY = terrain.getSurfaceHeight(state.x, state.z, state.y);
      const roof = bld.getRooftopUnder(state.x, state.z, state.y);
      state.onRooftop = roof ? roof.col.name : null;
      const targetGround = roof ? Math.max(surfY, roof.y) : surfY;

      if (isOcean && targetGround < -0.25 && state.y <= 0.45) {
        // Swimming in Taiwan Strait
        state.y = THREE.MathUtils.lerp(state.y, -0.35 + Math.sin(performance.now() * 0.004) * 0.08, dt * 6);
        state.vy = 0;
        state.onGround = false;
      } else {
        // Gravity & Jump
        state.vy -= 22 * dt;
        state.y += state.vy * dt;
        if (state.y <= targetGround) {
          state.y = targetGround;
          state.vy = 0;
          state.onGround = true;
        } else {
          state.onGround = false;
        }

        if (keys['Space']) {
          if (state.onGround) {
            state.vy = state.mode === 'walk' ? 9.2 : 6.2;
            state.onGround = false;
          } else if (state.y > targetGround + 4.5 && state.vy < 0) {
            // Auto-deploy paraglider in mid-air when pressing Space off a cliff/rooftop!
            setMode('glider');
          }
        }
      }

      if (mLen > 0.05) {
        const targetYaw = Math.atan2(-moveX, -moveZ);
        state.yaw = lerpAngle(state.yaw, targetYaw, dt * (state.mode === 'walk' ? 11 : 7));
      }
      state.speed = Math.hypot(state.vx, state.vz);
    }

    // World bounds soft clamp
    state.x = Math.max(-1350, Math.min(720, state.x));
    state.z = Math.max(-1350, Math.min(1150, state.z));

    // Animate articulated student avatar + SYM MMBCU 曼巴 wheels, steering & brake fang taillights!
    avatarGrp.position.set(state.x, state.y, state.z);
    avatarGrp.rotation.y = state.yaw;
    if (charParts && window.NSYSU.character) {
      window.NSYSU.character.animate(charParts, {
        mode: state.mode,
        speed: state.speed,
        onGround: state.onGround,
        inWater: state.inWater,
        steer: rIn,
        dt
      });
    }
    if (mmbcuParts && state.mode === 'scooter') {
      const spin = -state.speed * dt / 0.24;
      mmbcuParts.wheelF.rotation.x += spin;
      mmbcuParts.wheelR.rotation.x += spin;
      mmbcuParts.steerGrp.rotation.y = THREE.MathUtils.lerp(mmbcuParts.steerGrp.rotation.y, -rIn * 0.22, dt * 10);
      // Brighten separated viper-fang LED taillights while braking!
      const braking = fIn < 0;
      mmbcuParts.tailMat.emissiveIntensity = braking ? 3.2 : 1.3;
    }

    if (state.mode === 'scooter' || state.mode === 'bike') {
      avatarGrp.rotation.z = THREE.MathUtils.lerp(avatarGrp.rotation.z, -rIn * 0.14 * Math.min(1, state.speed / 12), dt * 6);
    } else if (state.mode === 'glider') {
      avatarGrp.rotation.z = THREE.MathUtils.lerp(avatarGrp.rotation.z, -rIn * 0.25, dt * 4);
    } else {
      avatarGrp.rotation.z = THREE.MathUtils.lerp(avatarGrp.rotation.z, 0, dt * 6);
    }

    updateVehicleMeshes();
    updateCamera(camera, dt, state.y + (state.mode === 'glider' ? 2.4 : 1.75));
  }

  function updateCamera(camera, dt, targetY) {
    if (state.firstPerson) {
      camera.position.set(state.x, targetY + 0.1, state.z);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = state.camYaw;
      camera.rotation.x = -state.camPitch;
      camera.rotation.z = 0;
      return;
    }
    const dist = state.mode === 'glider' ? Math.max(12, state.camDist) : (state.mode === 'bus' ? 15 : state.camDist);
    const cosP = Math.cos(state.camPitch);
    const dirX = Math.sin(state.camYaw) * cosP;
    const dirZ = Math.cos(state.camYaw) * cosP;
    const dirY = Math.sin(state.camPitch);

    // Camera wall anti-clipping: march 7 samples along the spring arm so camera never clips inside buildings!
    let safeDist = dist;
    if (!state.insideTunnel && window.NSYSU.buildings) {
      for (let step = 1; step <= 7; step++) {
        const testD = (dist * step) / 7;
        const tx = state.x + dirX * testD;
        const tz = state.z + dirZ * testD;
        const ty = targetY + dirY * testD + 0.8;
        if (window.NSYSU.buildings.isPointInsideSolidBuilding(tx, tz, ty, 0.5)) {
          safeDist = Math.max(2.1, testD - 0.8);
          break;
        }
      }
    }

    const cx = state.x + dirX * safeDist;
    const cz = state.z + dirZ * safeDist;
    let cy = targetY + dirY * safeDist + 1.1;
    const minTerrain = window.NSYSU.terrain.getSurfaceHeight(cx, cz, cy) + 0.85;
    if (cy < minTerrain && !state.insideTunnel) cy = minTerrain;
    // Keep camera tighter inside the tunnel so it never clips outside mountain roof
    if (state.insideTunnel) {
      const ti = window.NSYSU.terrain.getTunnelInfo(cx, cz);
      if (ti) cy = Math.min(cy, ti.floorY + 4.8);
    }
    camera.position.lerp(new THREE.Vector3(cx, cy, cz), Math.min(1, dt * 14));
    camera.lookAt(state.x, targetY, state.z);
  }

  function lerpAngle(a, b, t) {
    let diff = b - a;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return a + diff * Math.min(1, t);
  }

  function init(scene, canvas) {
    buildAvatar(scene);
    bindInput(canvas);
    // Iconic NSYSU opening frame: standing on the red-brick Bodhi Plaza facing the
    // 「國立中山大學」校碑, parked SYM MMBCU 曼巴 scooters, red-brick campus & sunset bay!
    const plaza = window.NSYSU.config.landmarkDefs.find(d => d.id === 'plaza');
    const sx = plaza ? plaza.x - 24 : -18;
    const sz = plaza ? plaza.z + 9 : 9;
    state.camPitch = 0.09;
    state.camDist = 6.8;
    // Facing slightly east-northeast (+X, -Z) so the camera frames the red-brick monument,
    // Emblem Circle, red-brick 行政大樓 & towering 圖資大樓!
    teleport(sx, sz, undefined, -Math.PI * 0.44);
  }

  function setShirtColor(hex) {
    if (charParts && window.NSYSU.character) {
      window.NSYSU.character.setShirtColor(charParts, hex);
    }
  }

  return {
    init,
    update,
    setMode,
    teleport,
    setShirtColor,
    cycleMmbcuColor,
    getState: () => state,
    isOnRooftop: () => !!state.onRooftop
  };
})();
