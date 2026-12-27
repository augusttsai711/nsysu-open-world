/* NSYSU Open World - Landmark Discovery, Collectibles & Optional Side Challenges */
window.NSYSU = window.NSYSU || {};

window.NSYSU.gameplay = (function () {
  const STORAGE_KEY = 'nsysu_openworld_save_v1';
  const discovered = new Set();
  const collectedCoins = new Set();
  const coinMeshes = [];
  const buoyMeshes = [];
  let activeChallenge = null; // { id, name, timer, goal, progress, photos:Set, buoys:[] }
  let grp = null;

  // === GTA Economy, Wanted Stars, Red-Light Camera & Delivery/Taxi Missions ===
  let cash = 2500;
  let turboUpgraded = false;
  let wantedLevel = 0; // 0..3
  let wantedTimer = 0;
  let redLightCooldowns = {};
  let deliveryJob = null; // { title, targetId, targetName, x, z, reward, timer, timeLimit }
  let jobBeacon = null;

  const DELIVERY_TEMPLATES = [
    { title: '路易莎拿鐵急送', targetId: 'liberal_arts', targetName: '文學院 / 觀海平台', reward: 600, timeLimit: 95 },
    { title: '活動中心早餐外送', targetId: 'wuling', targetName: '武嶺山莊', reward: 450, timeLimit: 80 },
    { title: '隧道口載教授', targetId: 'library', targetName: '圖資大樓', reward: 800, timeLimit: 85 },
    { title: '國研快遞專件', targetId: 'marine_sci', targetName: '海科院', reward: 700, timeLimit: 90 },
    { title: '深夜鹽酥雞外送', targetId: 'cuiheng', targetName: '翠亨宿舍', reward: 550, timeLimit: 85 },
    { title: '行政公文速遞', targetId: 'admin', targetName: '行政大樓', reward: 500, timeLimit: 75 },
    { title: '海堤夕陽專車', targetId: 'seawall', targetName: '西子灣海堤道路', reward: 650, timeLimit: 90 },
    { title: '蔣公行館咖啡豆補給', targetId: 'cks_villa', targetName: '蔣公行館（路易莎）', reward: 520, timeLimit: 80 }
  ];

  function loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const obj = JSON.parse(raw);
      (obj.discovered || []).forEach(id => discovered.add(id));
      (obj.coins || []).forEach(id => collectedCoins.add(id));
      if (typeof obj.cash === 'number' && !isNaN(obj.cash)) cash = Math.max(0, Math.round(obj.cash));
      if (typeof obj.turboUpgraded === 'boolean') turboUpgraded = obj.turboUpgraded;
    } catch (e) {}
  }

  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        discovered: Array.from(discovered),
        coins: Array.from(collectedCoins),
        cash,
        turboUpgraded
      }));
    } catch (e) {}
  }

  function addCash(amount, reason = '') {
    const val = Math.max(0, Math.round(amount));
    if (!val) return;
    cash += val;
    saveProgress();
    if (window.NSYSU.audio && window.NSYSU.audio.playCash) window.NSYSU.audio.playCash();
    if (window.NSYSU.ui && window.NSYSU.ui.showCashDelta) window.NSYSU.ui.showCashDelta(val, reason);
  }

  function spendCash(amount, reason = '', forceFine = false) {
    const val = Math.max(0, Math.round(amount));
    if (!forceFine && cash < val) {
      if (window.NSYSU.ui) window.NSYSU.ui.toast(`💸 現金不足！（需要 $${val}，目前 $${cash}）可按 [J] 接取任務賺錢`);
      return false;
    }
    cash = Math.max(0, cash - val);
    saveProgress();
    if (!forceFine && window.NSYSU.audio && window.NSYSU.audio.playCash) window.NSYSU.audio.playCash();
    if (window.NSYSU.ui && window.NSYSU.ui.showCashDelta) window.NSYSU.ui.showCashDelta(-val, reason);
    return true;
  }

  function addWanted(delta, reason = '') {
    const next = Math.max(0, Math.min(3, wantedLevel + delta));
    const gained = next > wantedLevel;
    wantedLevel = next;
    wantedTimer = 20.0;
    if (gained && window.NSYSU.audio && window.NSYSU.audio.playSirenChirp) {
      window.NSYSU.audio.playSirenChirp();
    }
    if (reason && window.NSYSU.ui) {
      window.NSYSU.ui.toast(`🚨 校安通緝 ${'★'.repeat(wantedLevel)}：${reason}`);
    }
  }

  function clearWanted() {
    wantedLevel = 0;
    wantedTimer = 0;
  }

  function unlockTurbo() {
    if (turboUpgraded) return false;
    turboUpgraded = true;
    saveProgress();
    return true;
  }

  function onCollisionEvent(kind, impSpd, label) {
    if (kind === 'traffic' || kind === 'bus') {
      if (impSpd > 6.5) {
        addWanted(1, `撞擊行駛中 ${label}`);
      }
      if (window.NSYSU.ui) window.NSYSU.ui.toast(`💥 撞到 ${label}！對方狂按喇叭：「欸！怎麼開車的啦！」`);
    } else if (kind === 'npc') {
      addWanted(1, '擦撞校園行人');
      if (window.NSYSU.ui) window.NSYSU.ui.toast(`⚠️ 擦撞到路人！（校安通緝 +1★）`);
    } else if (kind === 'scooter_knock') {
      if (window.NSYSU.ui) window.NSYSU.ui.toast(`💥 撞倒路邊停放的 ${label}！車況下降！`);
    } else if (kind === 'parked' && impSpd > 7.0) {
      if (window.NSYSU.ui) window.NSYSU.ui.toast(`💥 擦撞停放的 ${label}！`);
    } else if (kind === 'wall' && impSpd > 9.0) {
      if (window.NSYSU.ui) window.NSYSU.ui.toast(`💥 猛烈撞擊${label}！車況受損（按 [B] 維修）`);
    }
  }

  function clearJobBeacon() {
    if (jobBeacon && grp) {
      grp.remove(jobBeacon);
    }
    jobBeacon = null;
  }

  function createJobBeacon(x, z) {
    clearJobBeacon();
    if (!grp) return;
    const g = new THREE.Group();
    const gy = Math.max(0.2, window.NSYSU.terrain.getSurfaceHeight(x, z));
    g.position.set(x, gy, z);
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 2.2, 68, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffd54f, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false })
    );
    pillar.position.y = 34;
    g.add(pillar);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(4.8, 0.32, 8, 32),
      new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.9 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.8;
    g.add(ring);
    g.userData.ring = ring;
    grp.add(g);
    jobBeacon = g;
  }

  function toggleDeliveryMission() {
    if (deliveryJob) {
      const oldName = deliveryJob.title;
      deliveryJob = null;
      clearJobBeacon();
      if (window.NSYSU.ui) window.NSYSU.ui.toast(`📦 已取消任務「${oldName}」`);
      return;
    }
    const p = window.NSYSU.player.getState();
    const defs = window.NSYSU.config.landmarkDefs;
    const candidates = DELIVERY_TEMPLATES.map(tpl => {
      const lm = defs.find(d => d.id === tpl.targetId);
      if (!lm) return null;
      return { ...tpl, x: lm.x, z: lm.z, dist: Math.hypot(lm.x - p.x, lm.z - p.z) };
    }).filter(Boolean);
    const far = candidates.filter(c => c.dist > 120);
    const pool = far.length > 0 ? far : candidates;
    if (!pool.length) return;
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    deliveryJob = {
      title: chosen.title,
      targetId: chosen.targetId,
      targetName: chosen.targetName,
      x: chosen.x,
      z: chosen.z,
      reward: chosen.reward,
      timer: chosen.timeLimit,
      timeLimit: chosen.timeLimit
    };
    createJobBeacon(chosen.x, chosen.z);
    if (window.NSYSU.ui) {
      window.NSYSU.ui.toast(`📦 接獲任務：${chosen.title} → ${chosen.targetName}（報酬 $${chosen.reward} · 限時 ${chosen.timeLimit}s）`);
    }
  }

  function spawnCollectibles() {
    const terrain = window.NSYSU.terrain;
    const coinSpots = [
      { id: 'c1', lat: 22.62586, lon: 120.26582, yOff: 28 }, // 行政大樓頂樓
      { id: 'c2', lat: 22.62741, lon: 120.26586, yOff: 46 }, // 圖資大樓頂樓
      { id: 'c3', lat: 22.63458, lon: 120.26097, yOff: 18 }, // 文學院
      { id: 'c4', lat: 22.62482, lon: 120.26797, yOff: 2.0 }, // 西子灣隧道內
      { id: 'c5', lat: 22.62674, lon: 120.26585, yOff: 2.5 }, // 國徽圓環
      { id: 'c6', lat: 22.62620, lon: 120.26230, yOff: 2.5 }, // 海堤道路
      { id: 'c7', lat: 22.61880, lon: 120.26698, yOff: 10.0 }, // 英國領事館
      { id: 'c8', lat: 22.63350, lon: 120.26800, yOff: 2.5 }, // 柴山秘境
      { id: 'c9', lat: 22.63123, lon: 120.26179, yOff: 16.0 }, // 海科院
      { id: 'c10', lat: 22.62299, lon: 120.26494, yOff: 2.5 }, // 田徑場
      { id: 'c11', lat: 22.62733, lon: 120.26473, yOff: 9.0 }, // 蔣公行館
      { id: 'c12', lat: 22.63009, lon: 120.26364, yOff: 20.0 }, // 武嶺
      { id: 'c13', lat: 22.62803, lon: 120.26866, yOff: 26.0 }, // 翠亨
      { id: 'c14', lat: 22.62560, lon: 120.25980, yOff: 1.5 }, // 海上浮標1
      { id: 'c15', lat: 22.62840, lon: 120.25920, yOff: 1.5 }  // 海上浮標2
    ];

    const coinGeo = new THREE.OctahedronGeometry(1.15, 0);
    const coinMat = new THREE.MeshStandardMaterial({
      color: 0xffd54f, emissive: 0xd98a00, emissiveIntensity: 0.65,
      roughness: 0.2, metalness: 0.85
    });

    for (const c of coinSpots) {
      if (collectedCoins.has(c.id)) continue;
      const xz = window.NSYSU.config.latLonToXZ(c.lat, c.lon);
      const base = Math.max(0.2, terrain.getSurfaceHeight(xz.x, xz.z));
      const y = (c.id === 'c14' || c.id === 'c15') ? 1.8 : base + c.yOff;
      const mesh = new THREE.Mesh(coinGeo, coinMat);
      mesh.position.set(xz.x, y, xz.z);
      grp.add(mesh);
      coinMeshes.push({ id: c.id, mesh, x: xz.x, y, z: xz.z, baseY: y });
    }
  }

  function startChallenge(id) {
    clearBuoys();
    const player = window.NSYSU.player;
    if (id === 'morning_rush') {
      const tun = window.NSYSU.config.landmarkDefs.find(d => d.id === 'tunnel');
      if (tun) player.teleport(tun.x - 10, tun.z, undefined, Math.PI * 0.48);
      player.getState().snacks = Math.max(1, player.getState().snacks);
      player.setMode('scooter');
      activeChallenge = {
        id, name: '早八衝堂大作戰', timer: 90,
        targetId: 'liberal_arts', targetName: '文學院 / 觀海平台'
      };
      window.NSYSU.ui.toast('🏁 挑戰開始！90秒內從隧道口衝上文學院（小心保住早餐！）');
    } else if (id === 'sunset_photo') {
      window.NSYSU.ui.setTimeOfDay(17.45);
      activeChallenge = {
        id, name: '西灣夕陽攝影師', timer: 180,
        targets: ['seawall', 'liberal_arts', 'consulate'],
        photos: new Set()
      };
      window.NSYSU.ui.toast('📸 挑戰開始！前往「海堤道路」「文學院」「英國領事館」拍下夕陽美照！');
    } else if (id === 'kayak_run') {
      const beach = window.NSYSU.config.landmarkDefs.find(d => d.id === 'beach');
      player.teleport(beach ? beach.x - 140 : -300, beach ? beach.z : 100, 0.1, Math.PI);
      player.setMode('kayak');
      const buoys = [];
      const bGeo = new THREE.TorusGeometry(4.5, 0.45, 8, 20);
      const bMat = new THREE.MeshStandardMaterial({ color: 0x00e5ff, emissive: 0x0099bb, emissiveIntensity: 0.7 });
      for (let i = 0; i < 6; i++) {
        const bx = (beach ? beach.x - 165 : -320) - (i % 2) * 55;
        const bz = (beach ? beach.z - 60 : 40) - i * 88;
        const mesh = new THREE.Mesh(bGeo, bMat);
        mesh.position.set(bx, 2.2, bz);
        mesh.rotation.y = Math.PI * 0.5;
        grp.add(mesh);
        buoyMeshes.push(mesh);
        buoys.push({ x: bx, z: bz, hit: false, mesh });
      }
      activeChallenge = { id, name: '西子灣海域巡航', timer: 120, buoys, hitCount: 0 };
      window.NSYSU.ui.toast('🛶 挑戰開始！划過海上 6 個發光浮標！');
    }
    window.NSYSU.ui.updateChallengeCard(activeChallenge);
  }

  function clearBuoys() {
    for (const m of buoyMeshes) grp.remove(m);
    buoyMeshes.length = 0;
  }

  function cancelChallenge() {
    clearBuoys();
    activeChallenge = null;
    window.NSYSU.ui.updateChallengeCard(null);
  }

  function takePhoto() {
    window.NSYSU.audio.playShutter();
    const fl = document.getElementById('camera-flash');
    if (fl) {
      fl.classList.add('flash');
      setTimeout(() => fl.classList.remove('flash'), 60);
    }
    const p = window.NSYSU.player.getState();
    if (activeChallenge && activeChallenge.id === 'sunset_photo') {
      for (const tid of activeChallenge.targets) {
        if (activeChallenge.photos.has(tid)) continue;
        const lm = window.NSYSU.config.landmarkDefs.find(d => d.id === tid);
        if (lm && Math.hypot(p.x - lm.x, p.z - lm.z) < 85) {
          activeChallenge.photos.add(tid);
          window.NSYSU.audio.playDiscovery();
          window.NSYSU.ui.toast(`📸 成功拍下「${lm.name}」夕陽！（${activeChallenge.photos.size} / 3）`);
          if (activeChallenge.photos.size >= 3) {
            finishChallenge(true, '🏆 恭喜完成「西灣夕陽攝影師」！絕美三景全數收藏！');
          }
          return;
        }
      }
    }
    window.NSYSU.ui.toast('📸 喀嚓！已捕捉西子灣美景（按 [H] 可隱藏介面純淨截圖）');
  }

  function finishChallenge(success, msg) {
    if (success && activeChallenge) {
      const reward = activeChallenge.id === 'morning_rush' ? 1200 : (activeChallenge.id === 'sunset_photo' ? 1500 : 1000);
      addCash(reward, activeChallenge.name);
    }
    clearBuoys();
    activeChallenge = null;
    if (success) window.NSYSU.audio.playDiscovery();
    window.NSYSU.ui.toast(msg);
    window.NSYSU.ui.updateChallengeCard(null);
  }

  function update(dt, playerState) {
    const t = performance.now() * 0.0025;

    // Spin & collect coins
    for (let i = coinMeshes.length - 1; i >= 0; i--) {
      const c = coinMeshes[i];
      c.mesh.rotation.y += dt * 2.2;
      c.mesh.position.y = c.baseY + Math.sin(t + i) * 0.45;
      if (Math.hypot(playerState.x - c.x, playerState.z - c.z) < 5.5 && Math.abs(playerState.y - c.y) < 6.0) {
        collectedCoins.add(c.id);
        grp.remove(c.mesh);
        coinMeshes.splice(i, 1);
        saveProgress();
        addCash(200, '彩蛋金幣');
        window.NSYSU.audio.playCoin();
        window.NSYSU.ui.toast(`🪙 找到中山彩蛋金幣！（${collectedCoins.size} / 15 · +$200）`);
      }
    }

    // Landmark discovery check
    const defs = window.NSYSU.config.landmarkDefs;
    let nearestLm = null;
    let nearestD = Infinity;
    for (const lm of defs) {
      const d = Math.hypot(playerState.x - lm.x, playerState.z - lm.z);
      if (d < nearestD) { nearestD = d; nearestLm = lm; }
      if (!discovered.has(lm.id) && d < (lm.radius || 42) && playerState.mode !== 'drone') {
        discovered.add(lm.id);
        saveProgress();
        addCash(300, `發現 ${lm.name}`);
        window.NSYSU.audio.playDiscovery();
        window.NSYSU.ui.showDiscovery(lm);
      }
    }

    // Update active challenge
    if (activeChallenge) {
      activeChallenge.timer -= dt;
      if (activeChallenge.timer <= 0) {
        finishChallenge(false, `⏰ 「${activeChallenge.name}」時間到！下次再挑戰吧！`);
      } else if (activeChallenge.id === 'morning_rush') {
        const tgt = defs.find(d => d.id === activeChallenge.targetId);
        if (tgt && Math.hypot(playerState.x - tgt.x, playerState.z - tgt.z) < 48) {
          const bonus = playerState.snacks > 0 ? '早餐也平安保住了！' : '可惜早餐被猴子搶走了！';
          finishChallenge(true, `🎉 成功準時衝進文學院早八！${bonus}`);
        }
      } else if (activeChallenge.id === 'kayak_run') {
        for (const b of activeChallenge.buoys) {
          if (b.hit) continue;
          b.mesh.rotation.z += dt * 1.4;
          if (Math.hypot(playerState.x - b.x, playerState.z - b.z) < 8.5) {
            b.hit = true;
            b.mesh.visible = false;
            activeChallenge.hitCount++;
            window.NSYSU.audio.playCoin();
            window.NSYSU.ui.toast(`🌊 通過浮標 ${activeChallenge.hitCount} / 6！`);
            if (activeChallenge.hitCount >= activeChallenge.buoys.length) {
              finishChallenge(true, '🏆 恭喜完成「西子灣海域巡航」！');
              break;
            }
          }
        }
      }
      window.NSYSU.ui.updateChallengeCard(activeChallenge);
    }

    // GTA Wanted Star cooldown (1 star decays every 20s)
    if (wantedLevel > 0) {
      wantedTimer -= dt;
      if (wantedTimer <= 0) {
        wantedLevel = Math.max(0, wantedLevel - 1);
        wantedTimer = wantedLevel > 0 ? 20.0 : 0;
        if (window.NSYSU.ui) {
          window.NSYSU.ui.toast(wantedLevel === 0 ? '✅ 校安通緝已解除！' : `⚠️ 通緝降低為 ${'★'.repeat(wantedLevel)}`);
        }
      }
    }

    // Red-light violation camera check (driving car/scooter through RED light!)
    for (const k of Object.keys(redLightCooldowns)) {
      redLightCooldowns[k] -= dt;
      if (redLightCooldowns[k] <= 0) delete redLightCooldowns[k];
    }
    if ((playerState.mode === 'car' || playerState.mode === 'scooter') && playerState.speed > 4.2 &&
        window.NSYSU.roads && window.NSYSU.roads.getTrafficLightSignal) {
      const sig = window.NSYSU.roads.getTrafficLightSignal(playerState.x, playerState.z, playerState.vx, playerState.vz);
      if (sig && sig.state === 'red' && sig.dist < 8.5 && !redLightCooldowns[sig.name]) {
        redLightCooldowns[sig.name] = 18.0;
        const fl = document.getElementById('camera-flash');
        if (fl) {
          fl.classList.add('flash');
          setTimeout(() => fl.classList.remove('flash'), 75);
        }
        spendCash(300, '闖紅燈罰鍰', true);
        addWanted(1, '闖紅燈遭照相舉發');
        if (window.NSYSU.ui) window.NSYSU.ui.toast(`📸 【${sig.name}】闖紅燈遭測速照相！罰鍰 -$300`);
      }
    }

    // Update active GTA Delivery / Taxi job
    if (deliveryJob) {
      deliveryJob.timer -= dt;
      if (jobBeacon && jobBeacon.userData.ring) {
        const s = 1 + Math.sin(performance.now() * 0.006) * 0.16;
        jobBeacon.userData.ring.scale.setScalar(s);
        jobBeacon.rotation.y += dt * 1.2;
      }
      const dist = Math.hypot(playerState.x - deliveryJob.x, playerState.z - deliveryJob.z);
      if (dist < 18) {
        const speedBonus = Math.round(Math.max(0, deliveryJob.timer) * 4);
        const total = deliveryJob.reward + speedBonus;
        const doneTitle = deliveryJob.title;
        deliveryJob = null;
        clearJobBeacon();
        addCash(total, `${doneTitle}（含速達獎金 +$${speedBonus}）`);
        window.NSYSU.audio.playDiscovery();
        if (window.NSYSU.ui) window.NSYSU.ui.toast(`🎉 任務完成！「${doneTitle}」獲得 $${total}（含速達 +$${speedBonus}）`);
      } else if (deliveryJob.timer <= 0) {
        const failTitle = deliveryJob.title;
        deliveryJob = null;
        clearJobBeacon();
        if (window.NSYSU.ui) window.NSYSU.ui.toast(`⏰ 任務「${failTitle}」超時失敗！按 [J] 重新接取`);
      }
    }

    return nearestLm;
  }

  function init(scene) {
    loadSave();
    grp = new THREE.Group();
    spawnCollectibles();
    scene.add(grp);
  }

  return {
    init,
    update,
    startChallenge,
    cancelChallenge,
    takePhoto,
    getDiscovered: () => discovered,
    getCollectedCount: () => collectedCoins.size,
    getActiveChallenge: () => activeChallenge,
    getCash: () => cash,
    addCash,
    spendCash,
    getWanted: () => wantedLevel,
    addWanted,
    clearWanted,
    onCollisionEvent,
    isTurboUpgraded: () => turboUpgraded,
    unlockTurbo,
    toggleDeliveryMission,
    getDeliveryJob: () => deliveryJob
  };
})();
