/* NSYSU.io - Multi-Mode Player & GTA-Style Free-Roam Vehicle Controller */
window.NSYSU = window.NSYSU || {};

window.NSYSU.player = (function () {
  const state = {
    x: 0, y: 8, z: 0,
    vx: 0, vy: 0, vz: 0,
    yaw: Math.PI * 0.45,
    pitch: 0.18,
    camYaw: Math.PI * 0.45,
    camPitch: 0.22,
    camDist: 10.5,
    firstPerson: false,
    fpLookYaw: 0,
    fpLookPitch: 0,
    mode: 'walk', // 'walk' | 'scooter' | 'car' | 'bike' | 'kayak' | 'glider' | 'drone' | 'bus'
    vehModel: '',
    vehName: '',
    vehColorName: '',
    vehPlate: '',
    onGround: true,
    inWater: false,
    speed: 0,
    carThrottleSpd: 0,
    gear: 'D',           // 'P' | 'R' | 'N' | 'D' | 'S'
    autoGearNum: 1,      // 1..7 (or 1..4 for pickup)
    rpm: 850,
    vehHp: 100,
    vehMaxHp: 100,
    camShake: 0,
    impactCooldown: 0,
    parkHintCooldown: 0,
    snacks: 2,
    bananas: 3,
    ridingBus: false,
    onRooftop: null,
    insideTunnel: false
  };
  const GEAR_ORDER = ['P', 'R', 'N', 'D', 'S'];

  let avatarGrp = null;
  let charParts = null;
  let activeVehMount = null;   // Group holding the dynamically mounted hero vehicle
  let currentVehicle = null;   // { modelId, colorHex, colorName, plate, spec, hero }
  let lastVehicleInfo = { modelId: 'mmbcu', colorHex: 0x2c5c46, colorName: '曠野綠', plate: 'NSU-158' };
  let myAudiInfo = { modelId: 'audi_a6', colorHex: 0x4b525c, colorName: '天雲灰 Daytona Gray', plate: 'AUD-4020' };
  let kayakMesh = null;
  let gliderMesh = null;

  const keys = {};
  let pointerLocked = false;
  let isDragging = false;
  let lastMouseX = 0, lastMouseY = 0;

  function buildAvatar(scene) {
    avatarGrp = new THREE.Group();

    charParts = window.NSYSU.character.createCharacter({ shirtColor: '#2663a8' });
    avatarGrp.add(charParts.group);

    activeVehMount = new THREE.Group();
    avatarGrp.add(activeVehMount);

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
    const wing = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.18, 2.2), new THREE.MeshStandardMaterial({ color: 0xf7b731, side: THREE.DoubleSide, roughness: 0.55 }));
    wing.position.set(0, 3.6, 0);
    wing.castShadow = true;
    gliderMesh.add(wing);
    const wingAccent = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.22, 2.26), new THREE.MeshStandardMaterial({ color: 0xeb3b5a, roughness: 0.55 }));
    wingAccent.position.set(0, 3.62, 0);
    gliderMesh.add(wingAccent);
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

  function clearActiveHero() {
    while (activeVehMount.children.length > 0) {
      activeVehMount.remove(activeVehMount.children[0]);
    }
    currentVehicle = null;
    state.vehModel = '';
    state.vehName = '';
    state.vehColorName = '';
    state.vehPlate = '';
    state.carThrottleSpd = 0;
  }

  function mountVehicle(vehData) {
    if (!window.NSYSU.vehicles) return;
    clearActiveHero();
    const hero = window.NSYSU.vehicles.createHeroVehicle(vehData.modelId, vehData.colorHex, vehData.plate, true);
    activeVehMount.add(hero.group);
    let cockpit = null;
    if (hero.spec.kind === 'car' && window.NSYSU.vehicles.createCarCockpit) {
      cockpit = window.NSYSU.vehicles.createCarCockpit(hero.modelId, hero.colorHex);
      activeVehMount.add(cockpit.group);
    } else if ((hero.spec.kind === 'scooter' || hero.spec.kind === 'bike') && window.NSYSU.vehicles.createScooterCockpit) {
      cockpit = window.NSYSU.vehicles.createScooterCockpit(hero.modelId, hero.colorHex);
      activeVehMount.add(cockpit.group);
    }
    currentVehicle = {
      modelId: hero.modelId,
      colorHex: hero.colorHex,
      colorName: hero.colorName,
      plate: hero.plate,
      spec: hero.spec,
      hero,
      cockpit,
      dashAccum: 0
    };
    lastVehicleInfo = {
      modelId: hero.modelId,
      colorHex: hero.colorHex,
      colorName: hero.colorName,
      plate: hero.plate
    };
    state.mode = hero.spec.kind; // 'scooter' | 'car' | 'bike'
    state.vehModel = hero.modelId;
    state.vehName = hero.spec.name;
    state.vehColorName = hero.colorName;
    state.vehPlate = hero.plate;
    state.carThrottleSpd = 0;
    state.gear = 'D';
    state.autoGearNum = 1;
    state.rpm = 850;
    state.vehHp = 100;
    if (hero.spec.kind === 'car') {
      state.camDist = Math.max(state.camDist, 10.2);
    }
    updateVehicleMeshes();
    if (window.NSYSU.ui) {
      const btnKey = state.vehModel === 'audi_a6' ? 'audi_a6' : (state.mode === 'car' ? 'scooter' : state.mode);
      window.NSYSU.ui.syncModeButtons(btnKey);
    }
  }

  function dismountAndPark() {
    if (!currentVehicle) {
      state.mode = 'walk';
      updateVehicleMeshes();
      if (window.NSYSU.ui) window.NSYSU.ui.syncModeButtons('walk');
      return;
    }
    const vehInfo = {
      modelId: currentVehicle.modelId,
      colorHex: currentVehicle.colorHex,
      colorName: currentVehicle.colorName,
      plate: currentVehicle.plate
    };
    const isCar = currentVehicle.spec.kind === 'car';
    const px = state.x, pz = state.z, pyaw = state.yaw;
    const py = window.NSYSU.terrain.getSurfaceHeight(px, pz, state.y);
    if (window.NSYSU.vehicles) {
      window.NSYSU.vehicles.parkVehicleAt(vehInfo, px, py, pz, pyaw);
    }
    // Step cleanly off to the left side of the vehicle
    const sideOff = isCar ? 1.8 : 1.25;
    const sx = px - Math.cos(pyaw) * sideOff;
    const sz = pz + Math.sin(pyaw) * sideOff;
    const res = window.NSYSU.buildings.resolveBuildingCollision(sx, sz, py, 0.55);
    state.x = res.x;
    state.z = res.z;
    state.y = window.NSYSU.terrain.getSurfaceHeight(state.x, state.z, state.y);
    state.vx = 0; state.vz = 0; state.speed = 0;
    clearActiveHero();
    state.mode = 'walk';
    updateVehicleMeshes();
    if (window.NSYSU.ui) {
      window.NSYSU.ui.syncModeButtons('walk');
      window.NSYSU.ui.toast(`🅿️ 已將「${window.NSYSU.vehicles.MODELS[vehInfo.modelId].short}（${vehInfo.plate}）」停在路邊`);
    }
  }

  function tryClaimOrEnterVehicle() {
    if (!window.NSYSU.vehicles) return false;
    const cand = window.NSYSU.vehicles.findNearestClaimable(state.x, state.z, 5.6);
    if (!cand) return false;
    const vData = window.NSYSU.vehicles.claimVehicle(cand);
    if (!vData) return false;
    state.x = cand.x;
    state.z = cand.z;
    state.y = window.NSYSU.terrain.getSurfaceHeight(cand.x, cand.z, state.y);
    if (cand.type === 'traffic' && cand.entry) {
      state.yaw = cand.entry.yaw;
      state.camYaw = cand.entry.yaw;
    } else if (cand.entry) {
      state.yaw = cand.entry.yaw;
    }
    mountVehicle(vData);
    if (cand.type === 'parked' && window.NSYSU.ui) {
      window.NSYSU.ui.toast(`🔑 騎走「${vData.spec.name}」(${vData.colorName} · ${vData.plate})`);
    }
    return true;
  }

  function handleVehicleToggleF() {
    if (state.mode === 'scooter' || state.mode === 'car' || state.mode === 'bike') {
      dismountAndPark();
      return;
    }
    if (state.mode === 'walk') {
      if (tryClaimOrEnterVehicle()) return;
      // Fallback: if no vehicle right next to player, keep F handy for shooing monkeys!
      if (window.NSYSU.entities) window.NSYSU.entities.shooMonkeys(state.x, state.z);
    }
  }

  function bindInput(canvas) {
    window.addEventListener('keydown', e => {
      const tag = document.activeElement && document.activeElement.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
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
      else if (e.code === 'Digit6') setMode('audi_a6');
      else if (e.code === 'KeyP') setMode(state.mode === 'drone' ? 'walk' : 'drone');
      else if (e.code === 'KeyV') {
        toggleFirstPerson();
      } else if (e.code === 'KeyH') {
        if (state.mode === 'bike' || state.mode === 'scooter' || state.mode === 'car') {
          const kind = state.vehModel === 'audi_a6' ? 'audi_a6' : (state.mode === 'car' ? 'car' : (state.mode === 'bike' ? 'bike' : 'scooter'));
          if (window.NSYSU.audio.playHorn) window.NSYSU.audio.playHorn(kind);
          else window.NSYSU.audio.playBell();
          if (window.NSYSU.gameplay && window.NSYSU.gameplay.handleMissionInteract && window.NSYSU.gameplay.handleMissionInteract(state, 'horn')) {
            return;
          }
          window.NSYSU.ui.toast(kind === 'audi_a6' ? '📢 叭——！（Audi 雙音低沉喇叭）' : (kind === 'car' ? '📢 叭——！（汽車喇叭）' : (kind === 'bike' ? '🔔 叮鈴叮鈴！借過一下～' : '📢 叭叭！')));
        } else {
          document.body.classList.toggle('hud-hidden');
        }
      } else if (e.code === 'KeyG') {
        cycleVehicleColor();
      } else if (e.code === 'KeyZ' || e.code === 'PageUp') {
        if (state.mode === 'car') { e.preventDefault(); shiftGear(-1); }
      } else if (e.code === 'KeyC' || e.code === 'PageDown') {
        if (state.mode === 'car') { e.preventDefault(); shiftGear(1); }
      } else if (e.code === 'KeyJ') {
        if (window.NSYSU.gameplay && window.NSYSU.gameplay.toggleDeliveryMission) {
          window.NSYSU.gameplay.toggleDeliveryMission();
        }
      } else if (e.code === 'KeyB') {
        if (window.NSYSU.ui && window.NSYSU.ui.toggleGarage) {
          window.NSYSU.ui.toggleGarage();
        }
      } else if (e.code === 'KeyF') {
        handleVehicleToggleF();
      } else if (e.code === 'KeyX') {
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
      const inFpVeh = state.firstPerson && (state.mode === 'car' || state.mode === 'scooter' || state.mode === 'bike');
      if (pointerLocked) {
        if (inFpVeh) {
          state.fpLookYaw = Math.max(-1.45, Math.min(1.45, state.fpLookYaw - e.movementX * 0.0028));
          state.fpLookPitch = Math.max(-0.28, Math.min(0.38, state.fpLookPitch + e.movementY * 0.0024));
        } else {
          state.camYaw -= e.movementX * 0.0028;
          state.camPitch = Math.max(-0.55, Math.min(1.15, state.camPitch + e.movementY * 0.0024));
        }
      } else if (isDragging) {
        const dx = e.clientX - lastMouseX;
        const dy = e.clientY - lastMouseY;
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;
        if (inFpVeh) {
          state.fpLookYaw = Math.max(-1.45, Math.min(1.45, state.fpLookYaw - dx * 0.0052));
          state.fpLookPitch = Math.max(-0.28, Math.min(0.38, state.fpLookPitch + dy * 0.0042));
        } else {
          state.camYaw -= dx * 0.0052;
          state.camPitch = Math.max(-0.55, Math.min(1.15, state.camPitch + dy * 0.0042));
        }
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
    if (window.NSYSU.entities) window.NSYSU.entities.dropBanana(state.x + fx * 11, state.z + fz * 11);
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
    if (window.NSYSU.gameplay && window.NSYSU.gameplay.handleMissionInteract && window.NSYSU.gameplay.handleMissionInteract(state, 'interact')) {
      return;
    }
    if (window.NSYSU.entities && window.NSYSU.entities.isNearBus(state.x, state.z)) {
      if (currentVehicle) dismountAndPark();
      state.ridingBus = true;
      state.mode = 'bus';
      window.NSYSU.ui.toast('🚌 已搭乘中山環校公車！按 [E] 隨時下車。');
      return;
    }
    for (const v of window.NSYSU.config.snackVendors) {
      if (Math.hypot(state.x - v.x, state.z - v.z) < 10) {
        if (window.NSYSU.gameplay && window.NSYSU.gameplay.spendCash && !window.NSYSU.gameplay.spendCash(65, v.snack)) {
          return;
        }
        state.snacks = Math.min(5, state.snacks + 1);
        state.bananas = Math.min(5, state.bananas + 2);
        window.NSYSU.ui.toast(`${v.icon} 在「${v.name}」買了 ${v.snack}（-$65 · 早餐+1、香蕉誘餌+2）`);
        return;
      }
    }
    // GTA convenience: [E] also claims/dismounts vehicles when not next to bus or snack booth!
    if (state.mode === 'walk') {
      tryClaimOrEnterVehicle();
    } else if (state.mode === 'scooter' || state.mode === 'car' || state.mode === 'bike') {
      dismountAndPark();
    }
  }

  function findNearestWaterPoint(x, z) {
    for (let step = 1; step <= 60; step++) {
      const tx = x - step * 12;
      if (window.NSYSU.terrain.getTerrainHeight(tx, z) < -0.5) return { x: tx - 8, z };
    }
    const b = window.NSYSU.config.latLonToXZ(22.6252, 120.2610);
    return { x: b.x, z: b.z };
  }

  function setMode(newMode) {
    if (state.ridingBus && newMode !== 'bus') state.ridingBus = false;

    if (newMode === 'walk') {
      if (currentVehicle) {
        dismountAndPark();
        return;
      }
      state.mode = 'walk';
      updateVehicleMeshes();
      if (window.NSYSU.ui) window.NSYSU.ui.syncModeButtons('walk');
      return;
    }

    if (newMode === 'scooter') {
      if (state.mode === 'walk' && tryClaimOrEnterVehicle()) return;
      if (currentVehicle && currentVehicle.spec.kind === 'scooter') return;
      if (currentVehicle) dismountAndPark();
      const targetVeh = (lastVehicleInfo && window.NSYSU.vehicles && window.NSYSU.vehicles.MODELS[lastVehicleInfo.modelId] && window.NSYSU.vehicles.MODELS[lastVehicleInfo.modelId].kind === 'scooter')
        ? lastVehicleInfo
        : { modelId: 'mmbcu', colorHex: 0x2c5c46, colorName: '曠野綠', plate: 'NSU-158' };
      mountVehicle(targetVeh);
      return;
    }

    if (newMode === 'audi_a6') {
      if (currentVehicle && currentVehicle.modelId === 'audi_a6') return;
      if (currentVehicle) dismountAndPark();
      mountVehicle(myAudiInfo);
      if (window.NSYSU.ui) window.NSYSU.ui.toast(`🚘 已召喚愛車 Audi A6 Sedan 40 TFSI 2.0L（${myAudiInfo.colorName} · ${myAudiInfo.plate}）`);
      return;
    }

    if (newMode === 'bike') {
      if (currentVehicle && currentVehicle.modelId === 'youbike') return;
      if (currentVehicle) dismountAndPark();
      mountVehicle({ modelId: 'youbike', colorHex: 0xf5be2a, colorName: '微笑黃', plate: 'UBK-201' });
      return;
    }

    if (currentVehicle) dismountAndPark();
    if (newMode === 'kayak') {
      if (window.NSYSU.terrain.getTerrainHeight(state.x, state.z) > -0.2) {
        const wp = findNearestWaterPoint(state.x, state.z);
        state.x = wp.x; state.z = wp.z; state.y = 0.05;
        state.vx = 0; state.vy = 0; state.vz = 0;
        window.NSYSU.ui.toast('🛶 已幫你移至西子灣水域啟航獨木舟！');
      }
    }
    if (newMode === 'glider') {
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

  function setGear(g) {
    if (state.mode !== 'car' || !GEAR_ORDER.includes(g) || g === state.gear) return;
    const absSpd = Math.abs(state.carThrottleSpd);
    if ((g === 'P' && absSpd > 3.5) ||
        (g === 'R' && state.carThrottleSpd > 4.5) ||
        ((g === 'D' || g === 'S') && state.carThrottleSpd < -4.5)) {
      if (window.NSYSU.ui) window.NSYSU.ui.toast(`⚠️ 請先煞車減速再切入 ${g} 檔！`);
      return;
    }
    state.gear = g;
    if (window.NSYSU.audio && window.NSYSU.audio.playGearShift) {
      window.NSYSU.audio.playGearShift(g === 'S');
    }
    const labels = { P: 'P 停車檔', R: 'R 倒車檔', N: 'N 空檔', D: 'D 前進檔', S: 'S 運動檔' };
    if (window.NSYSU.ui) window.NSYSU.ui.toast(`⚙️ 自排切換：${labels[g]}`);
  }

  function shiftGear(delta) {
    if (state.mode !== 'car') return;
    const idx = GEAR_ORDER.indexOf(state.gear);
    const nextIdx = Math.max(0, Math.min(GEAR_ORDER.length - 1, idx + delta));
    if (nextIdx !== idx) setGear(GEAR_ORDER[nextIdx]);
  }

  function repairVehicle() {
    state.vehHp = state.vehMaxHp;
    if (currentVehicle && currentVehicle.hero && currentVehicle.hero.smokeGroup) {
      currentVehicle.hero.smokeGroup.visible = false;
    }
  }

  function toggleFirstPerson() {
    state.firstPerson = !state.firstPerson;
    if (state.firstPerson) {
      state.fpLookYaw = 0;
      state.fpLookPitch = 0;
    }
    updateVehicleMeshes();
    const msg = state.firstPerson
      ? (state.mode === 'car' ? '🚘 第一人稱駕駛座視角（滑鼠拖曳可左右轉頭）' : (state.mode === 'scooter' || state.mode === 'bike' ? '🛵 第一人稱龍頭視角（滑鼠拖曳可左右查看）' : '📷 第一人稱視角'))
      : '🎥 第三人稱視角';
    if (window.NSYSU.ui) window.NSYSU.ui.toast(msg);
  }

  function applyPaintColor(hex, name) {
    if (!currentVehicle) return false;
    currentVehicle.colorHex = hex;
    currentVehicle.colorName = name;
    state.vehColorName = name;
    lastVehicleInfo.colorHex = hex;
    lastVehicleInfo.colorName = name;
    if (currentVehicle.modelId === 'audi_a6') {
      myAudiInfo.colorHex = hex;
      myAudiInfo.colorName = name;
    }
    if (currentVehicle.modelId === 'mmbcu' && window.NSYSU.mmbcu) {
      const cwMap = { 0x2c5c46: 'mambaGreen', 0xdce3e8: 'pearlWhite', 0x20252c: 'obsidianBlack', 0x2d4f6b: 'steelBlue' };
      window.NSYSU.mmbcu.applyColorway(currentVehicle.hero, cwMap[hex] || 'mambaGreen');
    } else if (currentVehicle.hero && currentVehicle.hero.bodyMat) {
      currentVehicle.hero.bodyMat.color.setHex(hex);
    }
    if (currentVehicle.cockpit && currentVehicle.cockpit.hoodMat) {
      currentVehicle.cockpit.hoodMat.color.setHex(hex);
    }
    return true;
  }

  function handleImpact(nx, nz, impSpd, kind, label) {
    if (state.impactCooldown > 0) return;
    state.impactCooldown = 0.35;
    const clampedImp = Math.max(2.0, Math.min(35.0, impSpd));
    const vn = state.vx * nx + state.vz * nz;
    if (vn < 0) {
      state.vx -= nx * vn * 1.45;
      state.vz -= nz * vn * 1.45;
    }
    if (state.mode === 'car') {
      state.carThrottleSpd = -Math.sign(state.carThrottleSpd || 1) * Math.min(3.5, clampedImp * 0.32);
    }
    state.camShake = Math.min(0.65, clampedImp * 0.042);
    if (window.NSYSU.audio && window.NSYSU.audio.playCrash) {
      window.NSYSU.audio.playCrash(Math.min(1, clampedImp / 18));
    }
    if (window.NSYSU.vehicles && window.NSYSU.vehicles.spawnCrashSparks) {
      const sx = state.x - nx * 1.1;
      const sz = state.z - nz * 1.1;
      window.NSYSU.vehicles.spawnCrashSparks(sx, state.y + 0.55, sz, Math.min(18, Math.round(6 + clampedImp * 0.7)));
    }
    if ((state.mode === 'car' || state.mode === 'scooter') && clampedImp > 4.2) {
      const dmg = Math.min(26, (clampedImp - 3.8) * 2.0);
      state.vehHp = Math.max(0, state.vehHp - dmg);
    }
    if (window.NSYSU.gameplay && window.NSYSU.gameplay.onCollisionEvent) {
      window.NSYSU.gameplay.onCollisionEvent(kind, clampedImp, label);
    }
  }

  function cycleVehicleColor() {
    if (!currentVehicle || !currentVehicle.spec) return;
    const cols = currentVehicle.spec.colors;
    const idx = Math.max(0, cols.findIndex(c => c.hex === currentVehicle.colorHex));
    const next = cols[(idx + 1) % cols.length];
    currentVehicle.colorHex = next.hex;
    currentVehicle.colorName = next.name;
    state.vehColorName = next.name;
    lastVehicleInfo.colorHex = next.hex;
    lastVehicleInfo.colorName = next.name;
    if (currentVehicle.modelId === 'audi_a6') {
      myAudiInfo.colorHex = next.hex;
      myAudiInfo.colorName = next.name;
    }
    if (currentVehicle.modelId === 'mmbcu' && window.NSYSU.mmbcu) {
      const cwMap = { 0x2c5c46: 'mambaGreen', 0xdce3e8: 'pearlWhite', 0x20252c: 'obsidianBlack', 0x2d4f6b: 'steelBlue' };
      window.NSYSU.mmbcu.applyColorway(currentVehicle.hero, cwMap[next.hex] || 'mambaGreen');
    } else if (currentVehicle.hero && currentVehicle.hero.bodyMat) {
      currentVehicle.hero.bodyMat.color.setHex(next.hex);
    }
    if (currentVehicle.cockpit && currentVehicle.cockpit.hoodMat) {
      currentVehicle.cockpit.hoodMat.color.setHex(next.hex);
    }
    window.NSYSU.ui.toast(`🎨 「${currentVehicle.spec.short}」烤漆已切換：${next.name}`);
  }

  function updateVehicleMeshes() {
    if (!avatarGrp || !charParts) return;
    const inVeh = !!currentVehicle && (state.mode === 'scooter' || state.mode === 'car' || state.mode === 'bike');
    activeVehMount.visible = inVeh;
    if (currentVehicle && currentVehicle.hero && currentVehicle.cockpit) {
      const useCockpit = state.firstPerson && inVeh;
      currentVehicle.hero.group.visible = !useCockpit;
      currentVehicle.cockpit.group.visible = useCockpit;
    }
    kayakMesh.visible = (state.mode === 'kayak');
    gliderMesh.visible = (state.mode === 'glider');
    charParts.group.visible = !state.firstPerson && state.mode !== 'drone' && state.mode !== 'bus';
    if (state.mode === 'scooter') {
      charParts.group.position.set(0, 0.28, 0.16);
    } else if (state.mode === 'car') {
      charParts.group.position.set(-0.36, -0.10, -0.05);
      charParts.group.visible = false; // Seated inside cabin glasshouse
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
    state.carThrottleSpd = 0;
    state.graceTimer = 4.5;
    if (optionalYaw !== undefined) {
      state.yaw = optionalYaw;
      state.camYaw = optionalYaw;
    }
    if (state.mode === 'kayak' && window.NSYSU.terrain.getTerrainHeight(x, z) > 0) state.mode = 'walk';
    if (state.mode === 'bus') state.mode = 'walk';
    updateVehicleMeshes();
    if (window.NSYSU.ui) {
      const btnKey = state.vehModel === 'audi_a6' ? 'audi_a6' : (state.mode === 'car' ? 'scooter' : state.mode);
      window.NSYSU.ui.syncModeButtons(btnKey);
    }
  }

  function update(dt, camera, isNight) {
    if (!avatarGrp) return;
    const terrain = window.NSYSU.terrain;
    const bld = window.NSYSU.buildings;

    if (currentVehicle && currentVehicle.hero && currentVehicle.hero.headlight) {
      currentVehicle.hero.headlight.intensity = ((state.mode === 'scooter' || state.mode === 'car') && isNight > 0.25) ? 2.4 : 0;
    }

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
    if (state.impactCooldown > 0) state.impactCooldown -= dt;
    if (state.parkHintCooldown > 0) state.parkHintCooldown -= dt;
    if (state.camShake > 0) state.camShake = Math.max(0, state.camShake - dt * 1.8);
    const baseTerrainY = terrain.getTerrainHeight(state.x, state.z);
    const tiCheck = terrain.getTunnelInfo(state.x, state.z);
    state.insideTunnel = !!(tiCheck && tiCheck.strictlyInside && state.y < tiCheck.floorY + 8);
    const isOcean = baseTerrainY < -0.25;
    state.inWater = (isOcean && state.y <= 0.35 && state.mode !== 'glider');

    if (state.mode === 'glider') {
      const glideFwd = 15 + (fIn > 0 ? 7 : (fIn < 0 ? -4 : 0));
      if (rIn !== 0) state.camYaw -= rIn * 1.45 * dt;
      const gx = -Math.sin(state.camYaw), gz = -Math.cos(state.camYaw);
      state.vx = gx * glideFwd; state.vz = gz * glideFwd;
      const ridgeUpdraft = (baseTerrainY > 38 && state.y < 190) ? 2.6 : 0;
      const diveRate = (fIn > 0 ? -3.4 : (fIn < 0 ? -0.9 : -1.8)) + ridgeUpdraft;
      state.vy = THREE.MathUtils.lerp(state.vy, keys['Space'] ? 3.2 : diveRate, dt * 3);
      state.x += state.vx * dt; state.y += state.vy * dt; state.z += state.vz * dt;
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
      state.vx = THREE.MathUtils.lerp(state.vx, moveX * kSpeed, dt * 3.5);
      state.vz = THREE.MathUtils.lerp(state.vz, moveZ * kSpeed, dt * 3.5);
      const nx = state.x + state.vx * dt, nz = state.z + state.vz * dt;
      if (terrain.getTerrainHeight(nx, nz) < 0.25) { state.x = nx; state.z = nz; }
      else { state.vx *= -0.2; state.vz *= -0.2; }
      state.y = 0.05 + Math.sin(performance.now() * 0.003) * 0.08;
      if (mLen > 0.1) state.yaw = lerpAngle(state.yaw, Math.atan2(-moveX, -moveZ), dt * 5);
      state.speed = Math.hypot(state.vx, state.vz);
    } else if (state.mode === 'car' && currentVehicle) {
      // === Authentic Automatic Transmission (P / R / N / D / S) ===
      const sp = currentVehicle.spec;
      const turboOn = !!(window.NSYSU.gameplay && window.NSYSU.gameplay.isTurboUpgraded && window.NSYSU.gameplay.isTurboUpgraded());
      const turboMul = turboOn ? 1.18 : 1.0;
      const hpMul = state.vehHp <= 15 ? 0.55 : (state.vehHp <= 35 ? 0.78 : 1.0);
      const gas = (keys['KeyW'] || keys['ArrowUp']) ? 1 : 0;
      const brake = (keys['KeyS'] || keys['ArrowDown']) ? 1 : 0;
      const handbrake = !!keys['Space'];
      const isSport = (state.gear === 'S');
      const maxGears = currentVehicle.modelId === 'pickup' ? 4 : 7;
      const maxSpd = (sprint ? sp.sprintSpd : sp.maxSpd) * (isSport ? 1.18 : 1.0) * turboMul * hpMul;
      const accelRate = sp.accel * (isSport ? 1.32 : 1.0) * (turboOn ? 1.22 : 1.0) * hpMul;
      let targetRpm = 850;
      const prevGearNum = state.autoGearNum;

      if (state.gear === 'P') {
        state.carThrottleSpd = THREE.MathUtils.lerp(state.carThrottleSpd, 0, Math.min(1, dt * 10));
        if (Math.abs(state.carThrottleSpd) < 0.08) state.carThrottleSpd = 0;
        targetRpm = gas ? 4400 : 820;
        if (gas && state.parkHintCooldown <= 0 && window.NSYSU.ui) {
          state.parkHintCooldown = 3.2;
          window.NSYSU.ui.toast('🅿️ 目前為 P 檔！按 [C] 或點擊排檔桿切至 D 檔');
        }
      } else if (state.gear === 'N') {
        if (brake || handbrake) {
          state.carThrottleSpd = THREE.MathUtils.lerp(state.carThrottleSpd, 0, Math.min(1, dt * (handbrake ? 7.5 : 5.8)));
        } else {
          state.carThrottleSpd *= Math.exp(-dt * 0.45);
        }
        targetRpm = gas ? 5800 : 820;
      } else if (state.gear === 'R') {
        if (brake || handbrake) {
          state.carThrottleSpd = THREE.MathUtils.lerp(state.carThrottleSpd, 0, Math.min(1, dt * (handbrake ? 8.0 : 6.2)));
        } else if (gas) {
          state.carThrottleSpd = THREE.MathUtils.lerp(state.carThrottleSpd, -5.6 * hpMul, Math.min(1, dt * accelRate * 0.55));
        } else {
          // Idle reverse creep (~4 km/h)
          state.carThrottleSpd = THREE.MathUtils.lerp(state.carThrottleSpd, -1.1 * hpMul, Math.min(1, dt * 2.4));
        }
        targetRpm = 900 + (Math.abs(state.carThrottleSpd) / 5.6) * 2600 + (gas ? 650 : 0);
      } else {
        // D (Drive) or S (Sport)
        if (handbrake) {
          state.carThrottleSpd = THREE.MathUtils.lerp(state.carThrottleSpd, 0, Math.min(1, dt * 7.8));
        } else if (brake) {
          state.carThrottleSpd = THREE.MathUtils.lerp(state.carThrottleSpd, 0, Math.min(1, dt * 6.8));
        } else if (gas) {
          state.carThrottleSpd = THREE.MathUtils.lerp(state.carThrottleSpd, maxSpd, Math.min(1, dt * accelRate * 0.62));
        } else if (state.carThrottleSpd > -0.2 && state.carThrottleSpd < 1.35) {
          // Authentic automatic transmission idle auto-creep (~5 km/h)
          state.carThrottleSpd = THREE.MathUtils.lerp(state.carThrottleSpd, 1.35 * hpMul, Math.min(1, dt * 2.2));
        } else {
          state.carThrottleSpd *= Math.exp(-dt * 1.15);
        }
        const spdRatio = Math.max(0, Math.min(1, Math.abs(state.carThrottleSpd) / Math.max(1, maxSpd)));
        state.autoGearNum = Math.max(1, Math.min(maxGears, Math.floor(spdRatio * maxGears * 0.96) + 1));
        const gearStart = (state.autoGearNum - 1) / maxGears;
        const inGearFrac = Math.max(0, Math.min(1, (spdRatio - gearStart) * maxGears));
        const shiftCap = isSport ? 6900 : 5700;
        targetRpm = 850 + inGearFrac * (shiftCap - 1650) + (gas ? 800 : 0);
        if (state.autoGearNum > prevGearNum && gas > 0 && window.NSYSU.audio && window.NSYSU.audio.playGearShift) {
          window.NSYSU.audio.playGearShift(isSport);
        }
      }
      state.rpm = THREE.MathUtils.lerp(state.rpm, Math.min(7200, targetRpm), Math.min(1, dt * 9.5));

      if (Math.abs(state.carThrottleSpd) > 0.35 && rIn !== 0) {
        const dirSign = state.carThrottleSpd >= 0 ? 1 : -1;
        const driftMul = handbrake ? 1.45 : 1.0;
        state.yaw -= rIn * sp.turnRate * driftMul * dirSign * Math.min(1, Math.abs(state.carThrottleSpd) / 8) * dt;
      }
      state.vx = -Math.sin(state.yaw) * state.carThrottleSpd;
      state.vz = -Math.cos(state.yaw) * state.carThrottleSpd;
      let nx = state.x + state.vx * dt;
      let nz = state.z + state.vz * dt;
      const preSpeed = Math.abs(state.carThrottleSpd);

      const ti = terrain.getTunnelInfo(nx, nz);
      state.insideTunnel = !!(ti && ti.strictlyInside && state.y < ti.floorY + 8);
      if (state.insideTunnel && ti.d > (terrain.getTunnelMeta().halfWidth - 1.35)) {
        const pushBack = (ti.d - (terrain.getTunnelMeta().halfWidth - 1.35));
        const dx = nx - ti.px, dz = nz - ti.pz, dl = Math.hypot(dx, dz) || 1;
        nx -= (dx / dl) * pushBack; nz -= (dz / dl) * pushBack;
        if (preSpeed > 5.0) handleImpact(-dx / dl, -dz / dl, preSpeed, 'wall', '隧道牆面');
      }

      // 1. Moving AI traffic solid collision
      if (window.NSYSU.vehicles && window.NSYSU.vehicles.resolveTrafficCollision) {
        const tr = window.NSYSU.vehicles.resolveTrafficCollision(nx, state.y, nz, sp.colRadius, state.vx, state.vz);
        if (tr.hit) {
          nx = tr.x; nz = tr.z;
          handleImpact(tr.nx, tr.nz, Math.max(tr.impSpd, preSpeed), 'traffic', tr.targetName);
        }
      }
      // 2. Campus bus, pedestrian & monkey collisions
      if (window.NSYSU.entities && window.NSYSU.entities.resolveEntityCollisions) {
        const er = window.NSYSU.entities.resolveEntityCollisions(nx, state.y, nz, sp.colRadius, preSpeed);
        nx = er.x; nz = er.z;
        if (er.hitBus) handleImpact(er.nx, er.nz, preSpeed, 'bus', '環校公車');
        else if (er.hitNpc) handleImpact(er.nx, er.nz, Math.max(4.5, preSpeed * 0.5), 'npc', '校園行人');
        else if (er.hitMonkey && window.NSYSU.ui) window.NSYSU.ui.toast('🐒 吱吱吱！！差點撞到台灣獼猴！');
      }
      // 3. Parked vehicle collisions (with scooter knock-over!)
      if (window.NSYSU.vehicles && window.NSYSU.vehicles.resolveParkedCollision) {
        const pr = window.NSYSU.vehicles.resolveParkedCollision(nx, nz, state.y, sp.colRadius, preSpeed);
        if (pr.hit) {
          nx = pr.x; nz = pr.z;
          if (preSpeed > 3.2) {
            handleImpact(pr.nx, pr.nz, preSpeed, pr.knockedOver ? 'scooter_knock' : 'parked', pr.targetName);
          }
        }
      }
      // 4. Buildings, poles & walls
      const res = bld.resolveBuildingCollision(nx, nz, state.y, sp.colRadius);
      const bldDx = res.x - nx, bldDz = res.z - nz;
      const bldPush = Math.hypot(bldDx, bldDz);
      if (bldPush > 0.05 && preSpeed > 5.0) {
        handleImpact(bldDx / bldPush, bldDz / bldPush, preSpeed, 'wall', '建築／護欄');
      } else if (bldPush > 0.05) {
        state.carThrottleSpd *= 0.35;
      }
      state.x = res.x; state.z = res.z;
      // Keep car safely inside 蓮海路高架橋 side concrete barriers when driving on top!
      if (window.NSYSU.roads && window.NSYSU.roads.getViaductInfo) {
        const vi = window.NSYSU.roads.getViaductInfo(state.x, state.z);
        if (vi.onDeck && state.y >= vi.deckY - 1.8 && vi.d > vi.halfW - 1.15) {
          const dx = state.x - vi.px, dz = state.z - vi.pz, dl = Math.hypot(dx, dz) || 1;
          state.x = vi.px + (dx / dl) * (vi.halfW - 1.15);
          state.z = vi.pz + (dz / dl) * (vi.halfW - 1.15);
          if (preSpeed > 5.0) handleImpact(-dx / dl, -dz / dl, preSpeed, 'wall', '高架護欄');
        }
      }
      const surfY = terrain.getSurfaceHeight(state.x, state.z, state.y);
      state.y = Math.max(0.15, surfY);
      state.onGround = true;
      state.speed = Math.abs(state.carThrottleSpd);
    } else {
      // Walk / Swim / Scooter / Bike using per-model spec!
      const sp = currentVehicle ? currentVehicle.spec : null;
      let maxSpd = state.inWater ? 5.2 : (sprint ? 11.2 : 6.6);
      let accel = 10.0;
      if (sp) {
        maxSpd = sprint ? sp.sprintSpd : sp.maxSpd;
        accel = sp.accel;
      }
      state.vx = THREE.MathUtils.lerp(state.vx, moveX * maxSpd, Math.min(1, dt * accel));
      state.vz = THREE.MathUtils.lerp(state.vz, moveZ * maxSpd, Math.min(1, dt * accel));

      let nx = state.x + state.vx * dt;
      let nz = state.z + state.vz * dt;
      const ti = terrain.getTunnelInfo(nx, nz);
      state.insideTunnel = !!(ti && ti.strictlyInside && state.y < ti.floorY + 8);
      if (state.insideTunnel && ti.d > (terrain.getTunnelMeta().halfWidth - 0.9)) {
        const pushBack = (ti.d - (terrain.getTunnelMeta().halfWidth - 0.9));
        const dx = nx - ti.px, dz = nz - ti.pz, dl = Math.hypot(dx, dz) || 1;
        nx -= (dx / dl) * pushBack; nz -= (dz / dl) * pushBack;
      }

      const colRadius = sp ? sp.colRadius : 0.6;
      const preSpd = Math.hypot(state.vx, state.vz);
      if (sp && window.NSYSU.vehicles && window.NSYSU.vehicles.resolveTrafficCollision) {
        const tr = window.NSYSU.vehicles.resolveTrafficCollision(nx, state.y, nz, colRadius, state.vx, state.vz);
        if (tr.hit) {
          nx = tr.x; nz = tr.z;
          handleImpact(tr.nx, tr.nz, Math.max(tr.impSpd, preSpd), 'traffic', tr.targetName);
        }
      }
      if (sp && window.NSYSU.entities && window.NSYSU.entities.resolveEntityCollisions) {
        const er = window.NSYSU.entities.resolveEntityCollisions(nx, state.y, nz, colRadius, preSpd);
        nx = er.x; nz = er.z;
        if (er.hitBus) handleImpact(er.nx, er.nz, preSpd, 'bus', '環校公車');
        else if (er.hitNpc) handleImpact(er.nx, er.nz, Math.max(4.5, preSpd * 0.5), 'npc', '校園行人');
        else if (er.hitMonkey && window.NSYSU.ui) window.NSYSU.ui.toast('🐒 吱吱吱！！差點撞到台灣獼猴！');
      }
      if (sp && window.NSYSU.vehicles && window.NSYSU.vehicles.resolveParkedCollision) {
        const pr = window.NSYSU.vehicles.resolveParkedCollision(nx, nz, state.y, colRadius, preSpd);
        if (pr.hit) {
          nx = pr.x; nz = pr.z;
          if (preSpd > 3.2) {
            handleImpact(pr.nx, pr.nz, preSpd, pr.knockedOver ? 'scooter_knock' : 'parked', pr.targetName);
          }
        }
      }
      const res = bld.resolveBuildingCollision(nx, nz, state.y, colRadius);
      if (sp && preSpd > 5.0) {
        const bDx = res.x - nx, bDz = res.z - nz;
        const bPush = Math.hypot(bDx, bDz);
        if (bPush > 0.05) handleImpact(bDx / bPush, bDz / bPush, preSpd, 'wall', '建築／護欄');
      }
      state.x = res.x; state.z = res.z;
      if (window.NSYSU.roads && window.NSYSU.roads.getViaductInfo) {
        const vi = window.NSYSU.roads.getViaductInfo(state.x, state.z);
        if (vi.onDeck && state.y >= vi.deckY - 1.8 && vi.d > vi.halfW - 0.85) {
          const dx = state.x - vi.px, dz = state.z - vi.pz, dl = Math.hypot(dx, dz) || 1;
          state.x = vi.px + (dx / dl) * (vi.halfW - 0.85);
          state.z = vi.pz + (dz / dl) * (vi.halfW - 0.85);
        }
      }

      const surfY = terrain.getSurfaceHeight(state.x, state.z, state.y);
      const roof = bld.getRooftopUnder(state.x, state.z, state.y);
      state.onRooftop = roof ? roof.col.name : null;
      const targetGround = roof ? Math.max(surfY, roof.y) : surfY;

      if (isOcean && targetGround < -0.25 && state.y <= 0.45) {
        state.y = THREE.MathUtils.lerp(state.y, -0.35 + Math.sin(performance.now() * 0.004) * 0.08, dt * 6);
        state.vy = 0; state.onGround = false;
      } else {
        state.vy -= 22 * dt;
        state.y += state.vy * dt;
        if (state.y <= targetGround) {
          state.y = targetGround; state.vy = 0; state.onGround = true;
        } else {
          state.onGround = false;
        }
        if (keys['Space']) {
          if (state.onGround) {
            state.vy = state.mode === 'walk' ? 9.2 : 6.2;
            state.onGround = false;
          } else if (state.y > targetGround + 4.5 && state.vy < 0) {
            setMode('glider');
          }
        }
      }
      if (mLen > 0.05) {
        state.yaw = lerpAngle(state.yaw, Math.atan2(-moveX, -moveZ), dt * (state.mode === 'walk' ? 11 : (sp ? sp.turnRate * 2.5 : 7)));
      }
      state.speed = Math.hypot(state.vx, state.vz);
    }

    state.x = Math.max(-1350, Math.min(720, state.x));
    state.z = Math.max(-1350, Math.min(1150, state.z));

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
    if (currentVehicle && currentVehicle.hero) {
      const h = currentVehicle.hero;
      const wRad = state.mode === 'car' ? 0.34 : 0.24;
      const dirMul = (state.mode === 'car' && state.carThrottleSpd < 0) ? 1 : -1;
      const spin = dirMul * state.speed * dt / wRad;
      if (h.wheels) {
        for (const w of h.wheels) w.rotation.x += spin;
      }
      if (h.steerWheels && h.steerWheels.length > 0) {
        const targetSteer = -rIn * 0.34;
        for (const sk of h.steerWheels) {
          sk.rotation.y = THREE.MathUtils.lerp(sk.rotation.y, targetSteer, dt * 10);
        }
      }
      if (h.steerGrp) {
        h.steerGrp.rotation.y = THREE.MathUtils.lerp(h.steerGrp.rotation.y, -rIn * 0.22, dt * 10);
      }
      if (h.tailMat) {
        h.tailMat.emissiveIntensity = (state.mode === 'car' ? (keys['KeyS'] || keys['ArrowDown'] || keys['Space']) : fIn < 0) ? 3.5 : 1.3;
      }
      if (h.revMat) {
        h.revMat.emissiveIntensity = (state.mode === 'car' && state.gear === 'R') ? 3.2 : 0.0;
      }
      if (h.smokeGroup) {
        const showSmoke = (state.mode === 'car' || state.mode === 'scooter') && state.vehHp < 35;
        h.smokeGroup.visible = showSmoke;
        if (showSmoke && h.smokeGroup.userData.puffs) {
          const tNow = performance.now() * 0.0018;
          for (const pf of h.smokeGroup.userData.puffs) {
            const ph = (tNow + pf.userData.phase) % 1;
            pf.position.set(
              pf.userData.ox + Math.sin(tNow * 2 + pf.userData.phase * 6) * 0.14,
              ph * 1.45,
              pf.userData.oz + ph * 0.55
            );
            pf.scale.setScalar(0.6 + ph * 1.4);
            pf.material.opacity = (1 - ph) * 0.52;
          }
        }
      }
      // Animate first-person 3D cockpit steering wheel / handlebars / shifter / live digital dash!
      if (state.firstPerson && currentVehicle.cockpit) {
        const ck = currentVehicle.cockpit;
        if (ck.wheelPivot) {
          ck.wheelPivot.rotation.z = THREE.MathUtils.lerp(ck.wheelPivot.rotation.z, -rIn * 1.35, dt * 10);
        }
        if (ck.barPivot) {
          ck.barPivot.rotation.y = THREE.MathUtils.lerp(ck.barPivot.rotation.y, -rIn * 0.30, dt * 10);
        }
        if (ck.shifterPivot) {
          const gAng = { P: -0.32, R: -0.16, N: 0.0, D: 0.16, S: 0.32 }[state.gear || 'D'] || 0;
          ck.shifterPivot.rotation.x = THREE.MathUtils.lerp(ck.shifterPivot.rotation.x, gAng, dt * 12);
        }
        if (!isDragging && !pointerLocked && Math.abs(state.speed) > 1.5) {
          state.fpLookYaw = THREE.MathUtils.lerp(state.fpLookYaw, 0, dt * 2.2);
        }
        currentVehicle.dashAccum = (currentVehicle.dashAccum || 0) + dt;
        if (currentVehicle.dashAccum >= 0.09) {
          currentVehicle.dashAccum = 0;
          if (state.mode === 'car') {
            ck.updateDash(state.speed * 3.6, state.rpm, state.gear, state.autoGearNum);
          } else {
            ck.updateDash(state.speed * 3.6, currentVehicle.spec.short);
          }
        }
      }
    }

    if (state.mode === 'scooter' || state.mode === 'bike') {
      avatarGrp.rotation.z = THREE.MathUtils.lerp(avatarGrp.rotation.z, -rIn * 0.14 * Math.min(1, state.speed / 12), dt * 6);
    } else if (state.mode === 'glider') {
      avatarGrp.rotation.z = THREE.MathUtils.lerp(avatarGrp.rotation.z, -rIn * 0.25, dt * 4);
    } else {
      avatarGrp.rotation.z = THREE.MathUtils.lerp(avatarGrp.rotation.z, 0, dt * 6);
    }

    updateVehicleMeshes();
    updateCamera(camera, dt, state.y + (state.mode === 'glider' ? 2.4 : (state.mode === 'car' ? 2.1 : 1.75)));
  }

  function updateCamera(camera, dt, targetY) {
    if (state.firstPerson) {
      if ((state.mode === 'car' || state.mode === 'scooter' || state.mode === 'bike') && currentVehicle) {
        const localEye = state.mode === 'car'
          ? new THREE.Vector3(-0.36, 1.24, 0.16)
          : new THREE.Vector3(0, 1.48, 0.22);
        localEye.applyAxisAngle(new THREE.Vector3(0, 1, 0), state.yaw);
        camera.position.set(
          state.x + localEye.x + (state.camShake > 0.01 ? (Math.random() - 0.5) * state.camShake * 0.5 : 0),
          state.y + localEye.y + (state.camShake > 0.01 ? (Math.random() - 0.5) * state.camShake * 0.4 : 0),
          state.z + localEye.z + (state.camShake > 0.01 ? (Math.random() - 0.5) * state.camShake * 0.5 : 0)
        );
        camera.rotation.order = 'YXZ';
        camera.rotation.y = state.yaw + state.fpLookYaw;
        camera.rotation.x = -state.fpLookPitch;
        camera.rotation.z = (state.mode === 'scooter' || state.mode === 'bike') ? avatarGrp.rotation.z * 0.45 : 0;
        return;
      }
      camera.position.set(state.x, targetY + 0.1, state.z);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = state.camYaw;
      camera.rotation.x = -state.camPitch;
      camera.rotation.z = 0;
      return;
    }
    const dist = state.mode === 'glider' ? Math.max(12, state.camDist)
      : (state.mode === 'bus' ? 15 : (state.mode === 'car' ? Math.max(9.8, state.camDist) : state.camDist));
    const cosP = Math.cos(state.camPitch);
    const dirX = Math.sin(state.camYaw) * cosP;
    const dirZ = Math.cos(state.camYaw) * cosP;
    const dirY = Math.sin(state.camPitch);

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
    if (state.insideTunnel) {
      const ti = window.NSYSU.terrain.getTunnelInfo(cx, cz);
      if (ti) cy = Math.min(cy, ti.floorY + 4.8);
    }
    // Keep camera cleanly beneath the 蓮海路高架橋 concrete soffit when exploring P08 underneath!
    if (window.NSYSU.roads && window.NSYSU.roads.getViaductInfo) {
      const vi = window.NSYSU.roads.getViaductInfo(state.x, state.z);
      if (vi && vi.insideSpan && state.y < vi.deckY - 1.8) {
        cy = Math.min(cy, vi.soffitY - 0.55);
      }
    }
    camera.position.lerp(new THREE.Vector3(cx, cy, cz), Math.min(1, dt * 14));
    if (state.camShake > 0.01) {
      camera.position.x += (Math.random() - 0.5) * state.camShake;
      camera.position.y += (Math.random() - 0.5) * state.camShake * 0.7;
      camera.position.z += (Math.random() - 0.5) * state.camShake;
    }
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
    const plaza = window.NSYSU.config.landmarkDefs.find(d => d.id === 'plaza');
    const sx = plaza ? plaza.x - 24 : -18;
    const sz = plaza ? plaza.z + 9 : 9;
    state.camPitch = 0.09;
    state.camDist = 6.8;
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
    handleVehicleToggleF,
    cycleVehicleColor,
    cycleMmbcuColor: cycleVehicleColor,
    setGear,
    shiftGear,
    repairVehicle,
    applyPaintColor,
    toggleFirstPerson,
    getState: () => state,
    isOnRooftop: () => !!state.onRooftop
  };
})();
