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
  let deliveryJob = null; // Multi-step interactive GTA job!
  let jobBeacon = null;

  const MISSION_TEMPLATES = [
    {
      title: '路易莎熱拿鐵急送', icon: '☕', type: 'fragile', reward: 650, tip: 250, timeLimit: 120,
      stages: [
        { targetId: 'cks_villa', targetName: '蔣公行館（路易莎）', actionLabel: '減速按 [E] 取餐', trigger: 'interact', maxKmh: 12, shirt: '#8b4513' },
        { targetId: 'liberal_arts', targetName: '文學院 / 觀海平台', actionLabel: '減速按 [E] 送達熱拿鐵', trigger: 'interact', maxKmh: 12, shirt: '#2b6cb0' }
      ]
    },
    {
      title: '隧道口接教授趕課', icon: '🚕', type: 'taxi', reward: 850, tip: 250, timeLimit: 115,
      stages: [
        { targetId: 'tunnel', targetName: '西子灣隧道口', actionLabel: '停車按 [H] 鳴喇叭（或 [E]）接客', trigger: 'horn_or_e', maxKmh: 10, shirt: '#4a5568' },
        { targetId: 'library', targetName: '圖資大樓', actionLabel: '完全停穩 (<8km/h) 按 [E] 下車', trigger: 'interact', maxKmh: 8, shirt: '#4a5568' }
      ]
    },
    {
      title: '活動中心防猴便當護送', icon: '🐒', type: 'monkey_guard', reward: 850, tip: 200, timeLimit: 125,
      stages: [
        { targetId: 'activity', targetName: '學生活動中心', actionLabel: '減速按 [E] 領取便當箱', trigger: 'interact', maxKmh: 12, shirt: '#d97706' },
        { targetId: 'wuling', targetName: '武嶺山莊', actionLabel: '驅趕猴子 [X]/[Q] 後按 [E] 交付', trigger: 'monkey_guard', maxKmh: 12, shirt: '#2f855a' }
      ]
    },
    {
      title: '校園三站急件連單', icon: '📦', type: 'multi_stop', reward: 450, tip: 0, perStop: 300, timeLimit: 165,
      stages: [
        { targetId: 'ir_bldg', targetName: '國際研究大樓', actionLabel: '減速按 [E] 收件 (1/3)', trigger: 'interact', maxKmh: 12, shirt: '#2c5282' },
        { targetId: 'admin', targetName: '行政大樓', actionLabel: '減速按 [E] 用印簽收 (2/3)', trigger: 'interact', maxKmh: 12, shirt: '#9b2c2c' },
        { targetId: 'marine_sci', targetName: '海洋科學學院', actionLabel: '減速按 [E] 送達結案 (3/3)', trigger: 'interact', maxKmh: 12, shirt: '#0e7490' }
      ]
    },
    {
      title: '西灣海堤珍奶急送', icon: '🧋', type: 'fragile', reward: 700, tip: 200, timeLimit: 120,
      stages: [
        { targetId: 'seawall', targetName: '西子灣海堤道路', actionLabel: '減速按 [E] 取黑糖珍奶', trigger: 'interact', maxKmh: 12, shirt: '#b45309' },
        { targetId: 'cuiheng', targetName: '翠亨山莊', actionLabel: '減速按 [E] 送達珍奶', trigger: 'interact', maxKmh: 12, shirt: '#6b46c1' }
      ]
    },
    {
      title: '行政公文快遞專線', icon: '📄', type: 'multi_stop', reward: 350, tip: 0, perStop: 300, timeLimit: 150,
      stages: [
        { targetId: 'admin', targetName: '行政大樓', actionLabel: '減速按 [E] 領取公文袋 (1/3)', trigger: 'interact', maxKmh: 12, shirt: '#9b2c2c' },
        { targetId: 'mgmt', targetName: '社會科學與管理學院', actionLabel: '減速按 [E] 會簽 (2/3)', trigger: 'interact', maxKmh: 12, shirt: '#2d3748' },
        { targetId: 'library', targetName: '圖資大樓', actionLabel: '減速按 [E] 送達歸檔 (3/3)', trigger: 'interact', maxKmh: 12, shirt: '#2b6cb0' }
      ]
    }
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
    if (deliveryJob && deliveryJob.carrying && (deliveryJob.type === 'fragile' || deliveryJob.type === 'taxi') && impSpd > 6.5) {
      deliveryJob.integrity = Math.max(0, deliveryJob.integrity - 25);
      if (window.NSYSU.ui) {
        window.NSYSU.ui.toast(`☕ 糟糕！碰撞導致餐點灑出／乘客受驚（完整度 ${deliveryJob.integrity}%）`);
      }
    }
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

  function createJobBeacon(x, z, shirtColor) {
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
    // Visible 3D waiting customer / staff NPC standing right beside the golden beacon!
    if (window.NSYSU.character && window.NSYSU.character.createCharacter) {
      const npc = window.NSYSU.character.createCharacter({ shirtColor: shirtColor || '#e87a22' });
      npc.group.position.set(2.2, 0.05, 0);
      npc.group.rotation.y = -Math.PI * 0.5;
      g.add(npc.group);
      g.userData.npc = npc;
    }
    grp.add(g);
    jobBeacon = g;
  }

  function applyMissionStageCoords(job) {
    const st = job.stages[job.stageIdx];
    job.x = st.x;
    job.z = st.z;
    job.targetName = st.targetName;
    job.actionLabel = st.actionLabel;
    job.maxKmh = st.maxKmh || 12;
    job.trigger = st.trigger || 'interact';
    createJobBeacon(st.x, st.z, st.shirt);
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
    const built = MISSION_TEMPLATES.map(tpl => {
      const stages = tpl.stages.map(s => {
        const lm = defs.find(d => d.id === s.targetId);
        return lm ? { ...s, x: lm.x, z: lm.z } : null;
      }).filter(Boolean);
      if (stages.length !== tpl.stages.length) return null;
      return {
        ...tpl,
        stages,
        dist0: Math.hypot(stages[0].x - p.x, stages[0].z - p.z)
      };
    }).filter(Boolean);
    if (!built.length) return;
    // Pick a varied mission (preferring first pickup reasonably close or random)
    const chosen = built[Math.floor(Math.random() * built.length)];
    deliveryJob = {
      title: chosen.title,
      icon: chosen.icon,
      type: chosen.type,
      reward: chosen.reward,
      tip: chosen.tip || 0,
      perStop: chosen.perStop || 0,
      stages: chosen.stages,
      stageIdx: 0,
      totalStages: chosen.stages.length,
      carrying: false,
      integrity: 100,
      timer: chosen.timeLimit,
      timeLimit: chosen.timeLimit,
      x: chosen.stages[0].x,
      z: chosen.stages[0].z,
      targetName: chosen.stages[0].targetName,
      actionLabel: chosen.stages[0].actionLabel,
      maxKmh: chosen.stages[0].maxKmh || 12,
      trigger: chosen.stages[0].trigger || 'interact'
    };
    applyMissionStageCoords(deliveryJob);
    if (window.NSYSU.ui) {
      window.NSYSU.ui.toast(`${deliveryJob.icon} 接獲任務：${deliveryJob.title}（階段 1/${deliveryJob.totalStages}）→ ${deliveryJob.targetName}`);
    }
  }

  function handleMissionInteract(playerState, triggerKind = 'interact') {
    if (!deliveryJob) return false;
    const dist = Math.hypot(playerState.x - deliveryJob.x, playerState.z - deliveryJob.z);
    if (dist > 22) return false;

    const kmh = (playerState.speed || 0) * 3.6;
    const st = deliveryJob.stages[deliveryJob.stageIdx];
    const allowHorn = (st.trigger === 'horn_or_e');
    if (triggerKind === 'horn' && !allowHorn) return false;

    if (kmh > (st.maxKmh || 12)) {
      if (window.NSYSU.ui) window.NSYSU.ui.toast(`⚠️ 請先減速到 ${st.maxKmh || 12} km/h 以下再互動！（目前 ${Math.round(kmh)} km/h）`);
      return true;
    }

    if (st.trigger === 'monkey_guard' && window.NSYSU.entities && window.NSYSU.entities.getMonkeyPositions) {
      const nearMonkey = window.NSYSU.entities.getMonkeyPositions().some(m => Math.hypot(m.x - deliveryJob.x, m.z - deliveryJob.z) < 14);
      if (nearMonkey) {
        if (window.NSYSU.ui) window.NSYSU.ui.toast('🐒 附近有台灣獼猴虎視眈眈！先按 [X] 驅趕或 [Q] 丟香蕉引開牠們！');
        return true;
      }
    }

    // Advance stage or complete mission!
    const isLast = (deliveryJob.stageIdx >= deliveryJob.totalStages - 1);
    if (!isLast) {
      deliveryJob.stageIdx++;
      deliveryJob.carrying = true;
      if (deliveryJob.perStop > 0) {
        addCash(deliveryJob.perStop, `${deliveryJob.title} 站點簽收`);
      } else if (window.NSYSU.audio && window.NSYSU.audio.playCoin) {
        window.NSYSU.audio.playCoin();
      }
      applyMissionStageCoords(deliveryJob);
      if (window.NSYSU.ui) {
        const nextMsg = deliveryJob.type === 'taxi'
          ? `🧑‍🏫 教授已上車！請平穩載往「${deliveryJob.targetName}」（階段 ${deliveryJob.stageIdx + 1}/${deliveryJob.totalStages}）`
          : `✅ 已完成階段 ${deliveryJob.stageIdx}/${deliveryJob.totalStages}！下一站：${deliveryJob.targetName}`;
        window.NSYSU.ui.toast(nextMsg);
      }
      return true;
    }

    // Mission complete payout!
    const intactTip = (deliveryJob.type === 'fragile' || deliveryJob.type === 'taxi')
      ? Math.round(deliveryJob.tip * (deliveryJob.integrity / 100))
      : deliveryJob.tip;
    const speedBonus = Math.round(Math.max(0, deliveryJob.timer) * 2.5);
    const total = deliveryJob.reward + intactTip + speedBonus;
    const doneTitle = deliveryJob.title;
    const doneIcon = deliveryJob.icon;
    deliveryJob = null;
    clearJobBeacon();
    addCash(total, `${doneTitle} 完成`);
    if (window.NSYSU.audio && window.NSYSU.audio.playDiscovery) window.NSYSU.audio.playDiscovery();
    if (window.NSYSU.ui) {
      window.NSYSU.ui.toast(`🎉 ${doneIcon} 任務「${doneTitle}」完成！獲得 $${total}（含小費 $${intactTip} + 速達 $${speedBonus}）`);
    }
    return true;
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

    // Gentler Red-light violation camera check (outer perimeter lights only, >32km/h, 40s cd, -$100, $200 cash floor!)
    for (const k of Object.keys(redLightCooldowns)) {
      redLightCooldowns[k] -= dt;
      if (redLightCooldowns[k] <= 0) delete redLightCooldowns[k];
    }
    if ((playerState.mode === 'car' || playerState.mode === 'scooter') && playerState.speed > 9.0 &&
        window.NSYSU.roads && window.NSYSU.roads.getTrafficLightSignal) {
      const sig = window.NSYSU.roads.getTrafficLightSignal(playerState.x, playerState.z, playerState.vx, playerState.vz);
      if (sig && sig.state === 'red' && sig.dist < 8.5 && !redLightCooldowns[sig.name]) {
        redLightCooldowns[sig.name] = 40.0;
        const fl = document.getElementById('camera-flash');
        if (fl) {
          fl.classList.add('flash');
          setTimeout(() => fl.classList.remove('flash'), 75);
        }
        if (cash > 200) {
          const fine = Math.min(100, cash - 200);
          spendCash(fine, '闖紅燈罰鍰', true);
          if (window.NSYSU.ui) window.NSYSU.ui.toast(`📸 【${sig.name}】超速闖紅燈！罰鍰 -$${fine}`);
        } else if (window.NSYSU.ui) {
          window.NSYSU.ui.toast(`📸 【${sig.name}】闖紅燈警告（低現金保護免罰）`);
        }
        addWanted(1, '闖紅燈遭照相舉發');
      }
    }

    // Update active multi-step interactive GTA mission (never auto-completes on touch — requires [E]/[H]!)
    if (deliveryJob) {
      deliveryJob.timer -= dt;
      if (jobBeacon) {
        if (jobBeacon.userData.ring) {
          const s = 1 + Math.sin(performance.now() * 0.006) * 0.16;
          jobBeacon.userData.ring.scale.setScalar(s);
          jobBeacon.userData.ring.rotation.z += dt * 1.2;
        }
        if (jobBeacon.userData.npc) {
          jobBeacon.userData.npc.group.position.y = 0.05 + Math.abs(Math.sin(performance.now() * 0.005)) * 0.18;
        }
      }
      if (deliveryJob.timer <= 0) {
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
    handleMissionInteract,
    getDeliveryJob: () => deliveryJob
  };
})();
