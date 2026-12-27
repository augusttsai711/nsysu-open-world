/* NSYSU.io - Zero-Backend Multiplayer (MQTT over WSS) + AI Campus Peers */
window.NSYSU = window.NSYSU || {};

window.NSYSU.mp = (function () {
  const BROKERS = [
    'wss://broker.emqx.io:8084/mqtt',
    'wss://broker.hivemq.com:8884/mqtt'
  ];
  const MODE_ICONS = {
    walk: '🚶', scooter: '🛵', car: '🚗', bike: '🚲', kayak: '🛶', glider: '🪂', drone: '🎥', bus: '🚌'
  };

  let sceneRef = null;
  let mpGroup = null;
  let client = null;
  let brokerIdx = 0;
  let status = 'offline'; // 'offline' | 'connecting' | 'online'
  let localId = 'p_' + Math.random().toString(36).slice(2, 9);
  let nickname = '西灣探險家';
  let colorHex = '#2663a8';
  let roomCode = 'WESTBAY';
  let pubAccum = 0;
  let lastPubStr = '';
  let localBubbleText = '';
  let localBubbleTimer = 0;
  let connectAttempted = false;
  let retryTimer = null;

  const remotePlayers = new Map(); // id -> { id, name, col, x,y,z,tx,ty,tz, yaw, tyaw, mode, score, disc, coins, lastSeen, mesh, sprite, ... }
  const bots = [];
  const chatLog = [];

  function sanitizeRoom(raw) {
    const clean = (raw || 'WESTBAY').toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 14);
    return clean || 'WESTBAY';
  }

  function sanitizeName(raw) {
    const clean = (raw || '西灣探險家').trim().slice(0, 12);
    return clean || '西灣探險家';
  }

  function makeLabelCanvas(name, mode, colHex, bubble) {
    const c = document.createElement('canvas');
    c.width = 320;
    c.height = bubble ? 116 : 64;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);

    if (bubble) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
      roundRect(ctx, 20, 6, 280, 44, 14);
      ctx.fill();
      ctx.fillStyle = '#16202e';
      ctx.font = 'bold 20px "Noto Sans TC", "Microsoft JhengHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(bubble.slice(0, 14), 160, 29);
    }

    const baseY = bubble ? 62 : 10;
    ctx.fillStyle = 'rgba(10, 18, 30, 0.78)';
    roundRect(ctx, 42, baseY, 236, 44, 22);
    ctx.fill();
    ctx.strokeStyle = colHex || '#f6b24c';
    ctx.lineWidth = 3;
    ctx.stroke();

    const icon = MODE_ICONS[mode] || '🚶';
    ctx.font = 'bold 21px "Noto Sans TC", "Microsoft JhengHei", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${icon} ${name}`, 160, baseY + 23);
    return c;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function createPeerAvatar(name, colHex, mode) {
    const g = new THREE.Group();

    // Refined articulated student peer
    const charParts = window.NSYSU.character.createCharacter({ shirtColor: colHex || '#3b82f6' });
    g.add(charParts.group);

    // Build diverse campus scooters for .io peers (MMBCU, JET SL+, 六代勁戰, Gogoro 2!)
    const peerModels = ['mmbcu', 'jetsl', 'cygnus', 'gogoro'];
    const pMod = peerModels[Math.floor(Math.random() * peerModels.length)];
    const mmbcu = window.NSYSU.vehicles
      ? window.NSYSU.vehicles.createHeroVehicle(pMod, undefined, 'IO-' + Math.floor(100 + Math.random() * 899), false)
      : window.NSYSU.mmbcu.createMMBCU({ colorway: 'mambaGreen', lod: 'low', plate: 'MB-888' });
    const sc = mmbcu.group;
    sc.visible = false;
    g.add(sc);

    const ky = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 3.2, 8), new THREE.MeshStandardMaterial({ color: 0xff8c2b, roughness: 0.4 }));
    ky.rotation.x = Math.PI / 2;
    ky.scale.set(1.0, 1.0, 0.45);
    ky.position.y = 0.2;
    ky.visible = false;
    g.add(ky);

    const gl = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.16, 2.0), new THREE.MeshStandardMaterial({ color: colHex || '#f7b731', roughness: 0.5 }));
    gl.position.y = 3.5;
    gl.visible = false;
    g.add(gl);

    const bk = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.6, 1.5), new THREE.MeshStandardMaterial({ color: 0xf4b632, roughness: 0.45 }));
    bk.position.y = 0.48;
    bk.visible = false;
    g.add(bk);

    const labelTex = new THREE.CanvasTexture(makeLabelCanvas(name, mode, colHex, ''));
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTex, depthTest: false, transparent: true }));
    sprite.scale.set(5.4, 1.08, 1);
    sprite.position.y = 2.8;
    g.add(sprite);

    return { grp: g, body: charParts.group, charParts, mmbcu, sc, ky, gl, bk, sprite, labelTex };
  }

  function updatePeerLabel(peer, name, mode, colHex, bubble) {
    const c = makeLabelCanvas(name, mode, colHex, bubble);
    if (peer.labelTex) peer.labelTex.dispose();
    peer.labelTex = new THREE.CanvasTexture(c);
    peer.sprite.material.map = peer.labelTex;
    peer.sprite.material.needsUpdate = true;
    peer.sprite.scale.set(5.4, bubble ? 1.95 : 1.08, 1);
    peer.sprite.position.y = (mode === 'glider' ? 4.8 : 2.8) + (bubble ? 0.45 : 0);
  }

  function syncPeerModeVisuals(peer, mode) {
    peer.sc.visible = (mode === 'scooter');
    peer.ky.visible = (mode === 'kayak');
    peer.gl.visible = (mode === 'glider');
    peer.bk.visible = (mode === 'bike');
    peer.body.position.y = (mode === 'scooter') ? 0.20 : ((mode === 'bike') ? 0.28 : (mode === 'kayak' ? -0.4 : 0));
    peer.grp.visible = (mode !== 'drone');
    if (peer.charParts) {
      window.NSYSU.character.animate(peer.charParts, { mode, speed: mode === 'scooter' ? 12 : 4, onGround: true, dt: 0.016 });
    }
  }

  // Spawn 5 lively .io campus bots so the world & leaderboard always feel alive
  function spawnBots() {
    const terrain = window.NSYSU.terrain;
    const defs = [
      { id: 'bot_1', name: '西灣猴王', col: '#ff6b57', mode: 'scooter', score: 920, route: ['admin', 'library', 'activity', 'wuling', 'mgmt'] },
      { id: 'bot_2', name: '文院早八人', col: '#f7b731', mode: 'glider', score: 1180, route: ['liberal_arts', 'shoushan_peak', 'seawall', 'beach', 'marine_sci'] },
      { id: 'bot_3', name: '海堤看夕陽', col: '#20bf6b', mode: 'bike', score: 650, route: ['seawall', 'beach', 'cks_villa', 'admin', 'gym'] },
      { id: 'bot_4', name: '武嶺腿力王', col: '#a55eea', mode: 'walk', score: 480, route: ['wuling', 'activity', 'cuiheng', 'library', 'plaza'] },
      { id: 'bot_5', name: '西灣獨木舟', col: '#00d2d3', mode: 'kayak', score: 810, water: true }
    ];

    for (const d of defs) {
      let pts = [];
      if (d.water) {
        const b = window.NSYSU.config.latLonToXZ(22.6252, 120.2602);
        pts = [
          new THREE.Vector3(b.x - 90, 0.1, b.z + 220),
          new THREE.Vector3(b.x - 160, 0.1, b.z - 40),
          new THREE.Vector3(b.x - 110, 0.1, b.z - 340),
          new THREE.Vector3(b.x - 40, 0.1, b.z - 120)
        ];
      } else {
        for (const id of d.route) {
          const lm = window.NSYSU.config.landmarkDefs.find(x => x.id === id);
          if (lm) pts.push(new THREE.Vector3(lm.x + (Math.random() - 0.5) * 14, 0, lm.z + (Math.random() - 0.5) * 14));
        }
      }
      if (pts.length < 3) continue;
      const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal', 0.5);
      const vis = createPeerAvatar(d.name, d.col, d.mode);
      syncPeerModeVisuals(vis, d.mode);
      mpGroup.add(vis.grp);
      const startPt = curve.getPointAt(0);
      const y0 = d.water ? 0.1 : Math.max(0.5, terrain.getSurfaceHeight(startPt.x, startPt.z));
      vis.grp.position.set(startPt.x, y0, startPt.z);

      bots.push({
        ...d,
        ...vis,
        curve,
        t: Math.random(),
        speedT: d.mode === 'scooter' ? 0.011 : (d.mode === 'glider' ? 0.014 : (d.mode === 'bike' ? 0.0085 : 0.0055)),
        x: startPt.x, y: y0, z: startPt.z,
        bubble: '', bubbleTimer: 0, chatCd: 12 + Math.random() * 20
      });
    }
  }

  function addChatMessage(sender, col, text, isSystem = false) {
    chatLog.push({ sender, col, text, isSystem, ts: Date.now() });
    if (chatLog.length > 26) chatLog.shift();
    if (window.NSYSU.ui && window.NSYSU.ui.renderChat) {
      window.NSYSU.ui.renderChat(chatLog);
    }
  }

  function connect(opts) {
    nickname = sanitizeName(opts?.nickname || nickname);
    colorHex = opts?.colorHex || colorHex;
    roomCode = sanitizeRoom(opts?.roomCode || roomCode);
    try {
      localStorage.setItem('nsysu_io_profile', JSON.stringify({ nickname, colorHex, roomCode }));
    } catch (e) {}

    if (window.NSYSU.player && window.NSYSU.player.setShirtColor) {
      window.NSYSU.player.setShirtColor(colorHex);
    }

    if (retryTimer) { clearTimeout(retryTimer); retryTimer = null; }
    if (client) {
      try { client.end(true); } catch (e) {}
      client = null;
    }

    if (typeof window.mqtt === 'undefined' || !window.mqtt.connect) {
      status = 'offline';
      updateStatusUI();
      addChatMessage('系統', '#f6b24c', '目前為離線單機＋AI 同學模式（未載入連線元件）', true);
      return;
    }

    connectAttempted = true;
    status = 'connecting';
    updateStatusUI();

    const url = BROKERS[brokerIdx % BROKERS.length];
    const baseTopic = `nsysu-io/v1/${roomCode}`;

    try {
      client = window.mqtt.connect(url, {
        clientId: 'nsysu_' + localId + '_' + Math.floor(Math.random() * 9999),
        clean: true,
        connectTimeout: 5500,
        reconnectPeriod: 0
      });

      const failTimeout = setTimeout(() => {
        if (status === 'connecting') {
          tryNextBroker('連線逾時');
        }
      }, 6500);

      client.on('connect', () => {
        clearTimeout(failTimeout);
        status = 'online';
        updateStatusUI();
        client.subscribe([`${baseTopic}/state`, `${baseTopic}/chat`, `${baseTopic}/leave`]);
        addChatMessage('系統', '#4cd995', `已加入房間 #${roomCode}！把網址分享給朋友就能同樂。`, true);
        if (window.NSYSU.ui) window.NSYSU.ui.toast(`🌐 已連線至 NSYSU.io 房間 #${roomCode}`);
      });

      client.on('message', (topic, payload) => {
        try {
          const msg = JSON.parse(payload.toString());
          if (!msg || msg.id === localId) return;
          if (topic.endsWith('/state')) {
            handleRemoteState(msg);
          } else if (topic.endsWith('/chat')) {
            addChatMessage(msg.name || '同學', msg.col || '#4db8ff', String(msg.text || '').slice(0, 60));
            const rp = remotePlayers.get(msg.id);
            if (rp) {
              rp.bubble = String(msg.text || '').slice(0, 14);
              rp.bubbleTimer = 6.0;
              updatePeerLabel(rp, rp.name, rp.mode, rp.col, rp.bubble);
            }
          } else if (topic.endsWith('/leave')) {
            removeRemotePlayer(msg.id);
          }
        } catch (e) {}
      });

      client.on('error', () => {
        clearTimeout(failTimeout);
        if (status !== 'online') tryNextBroker('連線失敗');
      });

      client.on('close', () => {
        clearTimeout(failTimeout);
        if (status === 'online') {
          status = 'offline';
          updateStatusUI();
        }
      });
    } catch (e) {
      status = 'offline';
      updateStatusUI();
    }
  }

  function tryNextBroker() {
    if (client) {
      try { client.end(true); } catch (e) {}
      client = null;
    }
    if (brokerIdx < BROKERS.length - 1) {
      brokerIdx++;
      connect({ nickname, colorHex, roomCode });
    } else {
      status = 'offline';
      updateStatusUI();
      addChatMessage('系統', '#f6b24c', '公共連線伺服器暫時忙碌，已切換為 AI 同學陪伴模式（仍可正常遊玩！）', true);
    }
  }

  function handleRemoteState(msg) {
    let rp = remotePlayers.get(msg.id);
    if (!rp) {
      const safeName = sanitizeName(msg.name);
      const safeCol = /^#[0-9a-fA-F]{6}$/.test(msg.col || '') ? msg.col : '#4db8ff';
      const vis = createPeerAvatar(safeName, safeCol, msg.mode || 'walk');
      mpGroup.add(vis.grp);
      vis.grp.position.set(msg.x || 0, msg.y || 10, msg.z || 0);
      rp = {
        id: msg.id,
        name: safeName,
        col: safeCol,
        mode: msg.mode || 'walk',
        score: Number(msg.score) || 0,
        x: msg.x || 0, y: msg.y || 10, z: msg.z || 0,
        tx: msg.x || 0, ty: msg.y || 10, tz: msg.z || 0,
        yaw: msg.yaw || 0, tyaw: msg.yaw || 0,
        bubble: '', bubbleTimer: 0,
        lastSeen: performance.now(),
        ...vis
      };
      syncPeerModeVisuals(rp, rp.mode);
      remotePlayers.set(msg.id, rp);
      addChatMessage('系統', '#4db8ff', `${safeName} 加入了 #${roomCode}`, true);
    } else {
      rp.tx = Number(msg.x) || 0;
      rp.ty = Number(msg.y) || 0;
      rp.tz = Number(msg.z) || 0;
      rp.tyaw = Number(msg.yaw) || 0;
      rp.score = Number(msg.score) || 0;
      rp.lastSeen = performance.now();
      if (msg.mode && msg.mode !== rp.mode) {
        rp.mode = msg.mode;
        syncPeerModeVisuals(rp, rp.mode);
        updatePeerLabel(rp, rp.name, rp.mode, rp.col, rp.bubble);
      }
    }
  }

  function removeRemotePlayer(id) {
    const rp = remotePlayers.get(id);
    if (!rp) return;
    mpGroup.remove(rp.grp);
    if (rp.labelTex) rp.labelTex.dispose();
    remotePlayers.delete(id);
  }

  function sendChat(text) {
    const clean = String(text || '').trim().slice(0, 60);
    if (!clean) return;
    addChatMessage(nickname, colorHex, clean);
    localBubbleText = clean;
    localBubbleTimer = 6.0;
    if (client && status === 'online') {
      try {
        client.publish(`nsysu-io/v1/${roomCode}/chat`, JSON.stringify({
          id: localId, name: nickname, col: colorHex, text: clean
        }));
      } catch (e) {}
    }
  }

  function updateStatusUI() {
    if (window.NSYSU.ui && window.NSYSU.ui.updateMpStatus) {
      window.NSYSU.ui.updateMpStatus(status, roomCode, remotePlayers.size + 1, bots.length);
    }
  }

  function update(dt, pState, localScore) {
    const terrain = window.NSYSU.terrain;
    const now = performance.now();

    if (localBubbleTimer > 0) {
      localBubbleTimer -= dt;
      if (localBubbleTimer <= 0) localBubbleText = '';
    }

    // Broadcast local state at ~8 Hz while connected
    if (client && status === 'online') {
      pubAccum += dt;
      const moving = pState.speed > 0.25;
      if (pubAccum >= (moving ? 0.12 : 1.5)) {
        pubAccum = 0;
        const payload = JSON.stringify({
          id: localId,
          name: nickname,
          col: colorHex,
          x: Math.round(pState.x * 10) / 10,
          y: Math.round(pState.y * 10) / 10,
          z: Math.round(pState.z * 10) / 10,
          yaw: Math.round(pState.yaw * 100) / 100,
          mode: pState.mode,
          vehModel: pState.vehModel || '',
          score: localScore
        });
        if (payload !== lastPubStr || pubAccum === 0) {
          lastPubStr = payload;
          try { client.publish(`nsysu-io/v1/${roomCode}/state`, payload); } catch (e) {}
        }
      }
    }

    // Interpolate & prune remote human players
    for (const [id, rp] of remotePlayers.entries()) {
      if (now - rp.lastSeen > 11000) {
        removeRemotePlayer(id);
        continue;
      }
      const k = Math.min(1, dt * 8);
      rp.x += (rp.tx - rp.x) * k;
      rp.y += (rp.ty - rp.y) * k;
      rp.z += (rp.tz - rp.z) * k;
      rp.yaw += (rp.tyaw - rp.yaw) * k;
      rp.grp.position.set(rp.x, rp.y, rp.z);
      rp.grp.rotation.y = rp.yaw;
      if (rp.bubbleTimer > 0) {
        rp.bubbleTimer -= dt;
        if (rp.bubbleTimer <= 0) {
          rp.bubble = '';
          updatePeerLabel(rp, rp.name, rp.mode, rp.col, '');
        }
      }
    }

    // Animate lively AI campus bots (hide bots gracefully when 4+ real players join)
    const showBots = remotePlayers.size < 4;
    const botLines = ['🐒 剛在文學院差點被搶早餐！', '🌅 西子灣夕陽真的超美', '🛵 衝啊早八快遲到了', '🪂 壽山氣流超讚！', '🛶 海上好多大貨櫃輪'];
    for (const b of bots) {
      b.grp.visible = showBots;
      if (!showBots) continue;
      b.t = (b.t + dt * b.speedT) % 1;
      const p = b.curve.getPointAt(b.t);
      const pn = b.curve.getPointAt((b.t + 0.01) % 1);
      const baseH = b.water ? 0.1 : Math.max(0.4, terrain.getSurfaceHeight(p.x, p.z));
      const y = b.mode === 'glider' ? Math.max(baseH + 28, 78 + Math.sin(b.t * Math.PI * 2) * 18) : baseH;
      const yaw = Math.atan2(-(pn.x - p.x), -(pn.z - p.z));
      b.x = p.x; b.y = y; b.z = p.z;
      b.grp.position.set(p.x, y, p.z);
      b.grp.rotation.y = yaw;
      if (b.charParts) {
        window.NSYSU.character.animate(b.charParts, { mode: b.mode, speed: b.mode === 'scooter' ? 14 : 4, onGround: true, dt });
      }
      if (b.mmbcu && b.mode === 'scooter') {
        const sp = -14 * dt / 0.24;
        b.mmbcu.wheelF.rotation.x += sp;
        b.mmbcu.wheelR.rotation.x += sp;
      }

      // Occasional playful bot chat bubble near the player
      if (b.bubbleTimer > 0) {
        b.bubbleTimer -= dt;
        if (b.bubbleTimer <= 0) {
          b.bubble = '';
          updatePeerLabel(b, b.name, b.mode, b.col, '');
        }
      } else {
        b.chatCd -= dt;
        if (b.chatCd <= 0 && Math.hypot(pState.x - b.x, pState.z - b.z) < 180) {
          b.chatCd = 28 + Math.random() * 26;
          b.bubble = botLines[Math.floor(Math.random() * botLines.length)];
          b.bubbleTimer = 5.5;
          updatePeerLabel(b, b.name, b.mode, b.col, b.bubble);
        }
      }
    }
  }

  function getLeaderboard(localScore) {
    const pState = window.NSYSU.player.getState();
    const list = [{
      id: localId, name: nickname, color: colorHex,
      score: localScore, isLocal: true, isReal: true, mode: pState.mode
    }];
    for (const rp of remotePlayers.values()) {
      list.push({
        id: rp.id, name: rp.name, color: rp.col,
        score: rp.score, isLocal: false, isReal: true, mode: rp.mode
      });
    }
    if (remotePlayers.size < 4) {
      for (const b of bots) {
        list.push({
          id: b.id, name: b.name, color: b.col,
          score: b.score, isLocal: false, isReal: false, mode: b.mode
        });
      }
    }
    list.sort((a, b) => b.score - a.score);
    return list.slice(0, 8);
  }

  function getPeerMarkers() {
    const out = [];
    for (const rp of remotePlayers.values()) {
      out.push({ x: rp.x, z: rp.z, color: rp.col, isReal: true });
    }
    if (remotePlayers.size < 4) {
      for (const b of bots) {
        out.push({ x: b.x, z: b.z, color: b.col, isReal: false });
      }
    }
    return out;
  }

  function getSavedProfile() {
    try {
      const raw = localStorage.getItem('nsysu_io_profile');
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return null;
  }

  function getInviteUrl() {
    try {
      const u = new URL(window.location.href);
      u.searchParams.set('room', roomCode);
      u.searchParams.delete('v');
      return u.toString();
    } catch (e) {
      return `https://augusttsai711.github.io/nsysu-open-world/?room=${roomCode}`;
    }
  }

  function init(scene) {
    sceneRef = scene;
    mpGroup = new THREE.Group();
    scene.add(mpGroup);
    const saved = getSavedProfile();
    if (saved) {
      nickname = sanitizeName(saved.nickname);
      colorHex = saved.colorHex || colorHex;
      roomCode = sanitizeRoom(saved.roomCode);
    }
    try {
      const params = new URLSearchParams(window.location.search);
      const qRoom = params.get('room');
      if (qRoom) roomCode = sanitizeRoom(qRoom);
    } catch (e) {}
    spawnBots();
    window.addEventListener('beforeunload', () => {
      if (client && status === 'online') {
        try {
          client.publish(`nsysu-io/v1/${roomCode}/leave`, JSON.stringify({ id: localId }));
        } catch (e) {}
      }
    });
  }

  return {
    init,
    connect,
    update,
    sendChat,
    getLeaderboard,
    getPeerMarkers,
    getInviteUrl,
    getProfile: () => ({ nickname, colorHex, roomCode, status, onlineCount: remotePlayers.size + 1, botCount: remotePlayers.size < 4 ? bots.length : 0 }),
    getChatLog: () => chatLog,
    isConnected: () => connectAttempted
  };
})();
