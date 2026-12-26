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

  function loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const obj = JSON.parse(raw);
      (obj.discovered || []).forEach(id => discovered.add(id));
      (obj.coins || []).forEach(id => collectedCoins.add(id));
    } catch (e) {}
  }

  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        discovered: Array.from(discovered),
        coins: Array.from(collectedCoins)
      }));
    } catch (e) {}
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
        window.NSYSU.audio.playCoin();
        window.NSYSU.ui.toast(`🪙 找到中山彩蛋金幣！（${collectedCoins.size} / 15）`);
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
    getActiveChallenge: () => activeChallenge
  };
})();
