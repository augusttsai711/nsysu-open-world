/* NSYSU Open World - Minimap, Fullscreen Interactive OSM Map, Fast Travel & HUD */
window.NSYSU = window.NSYSU || {};

window.NSYSU.ui = (function () {
  let worldData = null;
  let timeOfDay = 16.8;
  let onTimeChange = null;
  let miniCtx = null, miniW = 166, miniH = 198;
  let fullCtx = null;
  let discoveryTimer = null;

  function init(data, callbacks) {
    worldData = data;
    onTimeChange = callbacks.onTimeChange;
    timeOfDay = window.NSYSU.config.defaultTimeOfDay;

    const mc = document.getElementById('minimap-canvas');
    if (mc) {
      mc.width = miniW; mc.height = miniH;
      miniCtx = mc.getContext('2d');
    }

    // .io Lobby profile defaults (saved nickname, color swatch, room code)
    const prof = window.NSYSU.mp ? window.NSYSU.mp.getProfile() : { nickname: '西灣探險家', colorHex: '#2663a8', roomCode: 'WESTBAY' };
    let selectedColor = prof.colorHex || '#2663a8';
    const nickInput = document.getElementById('io-nickname');
    const roomInput = document.getElementById('io-room');
    if (nickInput) nickInput.value = prof.nickname || '西灣探險家';
    if (roomInput) roomInput.value = prof.roomCode || 'WESTBAY';

    const swatches = document.querySelectorAll('.color-swatch');
    swatches.forEach(sw => {
      sw.classList.toggle('active', sw.dataset.col === selectedColor);
      sw.addEventListener('click', () => {
        selectedColor = sw.dataset.col;
        swatches.forEach(s => s.classList.toggle('active', s === sw));
        if (window.NSYSU.player && window.NSYSU.player.setShirtColor) {
          window.NSYSU.player.setShirtColor(selectedColor);
        }
      });
    });

    // Welcome start button -> connects to NSYSU.io room!
    const btnStart = document.getElementById('btn-start');
    if (btnStart) {
      btnStart.addEventListener('click', () => {
        window.NSYSU.audio.init();
        const nick = nickInput ? nickInput.value : '西灣探險家';
        const room = roomInput ? roomInput.value : 'WESTBAY';
        if (window.NSYSU.mp) {
          window.NSYSU.mp.connect({ nickname: nick, colorHex: selectedColor, roomCode: room });
        }
        const ov = document.getElementById('welcome-overlay');
        if (ov) {
          ov.classList.add('fade-out');
          setTimeout(() => ov.style.display = 'none', 520);
        }
        window.NSYSU.ui.toast(`歡迎來到 NSYSU.io！按 [Enter] 聊天，[M] 開啟地圖傳送`);
      });
    }

    // Invite link button
    document.getElementById('btn-invite')?.addEventListener('click', () => {
      const url = window.NSYSU.mp ? window.NSYSU.mp.getInviteUrl() : window.location.href;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(() => {
          toast(`🔗 已複製房間連結：${url}`);
        }).catch(() => toast(`🔗 分享網址：${url}`));
      } else {
        toast(`🔗 分享網址：${url}`);
      }
    });

    // Chat input & quick emotes
    const chatInput = document.getElementById('chat-input');
    const sendChatNow = () => {
      if (!chatInput) return;
      const val = chatInput.value.trim();
      if (val && window.NSYSU.mp) window.NSYSU.mp.sendChat(val);
      chatInput.value = '';
      chatInput.blur();
    };
    document.getElementById('btn-chat-send')?.addEventListener('click', sendChatNow);
    chatInput?.addEventListener('keydown', e => {
      if (e.code === 'Enter') { e.preventDefault(); sendChatNow(); }
      else if (e.code === 'Escape') { chatInput.blur(); }
    });
    document.querySelectorAll('.emote-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        if (window.NSYSU.mp) window.NSYSU.mp.sendChat(btn.dataset.msg);
      });
    });

    // Time slider & presets
    const slider = document.getElementById('time-slider');
    if (slider) {
      slider.value = timeOfDay;
      slider.addEventListener('input', e => setTimeOfDay(parseFloat(e.target.value)));
    }
    document.querySelectorAll('.time-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        setTimeOfDay(parseFloat(btn.dataset.time));
      });
    });

    // Mode buttons
    document.querySelectorAll('.mode-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        window.NSYSU.audio.init();
        window.NSYSU.player.setMode(btn.dataset.mode);
      });
    });

    // Action buttons
    document.getElementById('btn-map-open')?.addEventListener('click', toggleMap);
    document.getElementById('minimap-wrap')?.addEventListener('click', toggleMap);
    document.getElementById('btn-map-close')?.addEventListener('click', toggleMap);
    document.getElementById('btn-help')?.addEventListener('click', toggleHelp);
    document.getElementById('btn-help-close')?.addEventListener('click', toggleHelp);
    document.getElementById('btn-mute')?.addEventListener('click', () => {
      window.NSYSU.audio.init();
      const m = window.NSYSU.audio.toggleMute();
      document.getElementById('btn-mute').textContent = m ? '🔇' : '🔊';
      toast(m ? '已靜音' : '已開啟環境音效');
    });
    document.getElementById('btn-photo')?.addEventListener('click', () => window.NSYSU.gameplay.takePhoto());
    document.getElementById('btn-enter-veh')?.addEventListener('click', () => {
      if (window.NSYSU.player && window.NSYSU.player.handleVehicleToggleF) {
        window.NSYSU.player.handleVehicleToggleF();
      }
    });
    document.getElementById('btn-shoo')?.addEventListener('click', () => {
      const p = window.NSYSU.player.getState();
      window.NSYSU.entities.shooMonkeys(p.x, p.z);
    });
    document.getElementById('btn-banana')?.addEventListener('click', () => {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyQ' }));
    });
    document.getElementById('chal-morning')?.addEventListener('click', () => window.NSYSU.gameplay.startChallenge('morning_rush'));
    document.getElementById('chal-photo')?.addEventListener('click', () => window.NSYSU.gameplay.startChallenge('sunset_photo'));
    document.getElementById('chal-kayak')?.addEventListener('click', () => window.NSYSU.gameplay.startChallenge('kayak_run'));
    document.getElementById('btn-chal-cancel')?.addEventListener('click', () => window.NSYSU.gameplay.cancelChallenge());

    // Automatic transmission shifter buttons (P / R / N / D / S)
    document.querySelectorAll('.gear-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        window.NSYSU.audio.init();
        if (window.NSYSU.player && window.NSYSU.player.setGear) {
          window.NSYSU.player.setGear(btn.dataset.gear);
        }
      });
    });

    document.getElementById('btn-fp')?.addEventListener('click', () => {
      window.NSYSU.audio.init();
      if (window.NSYSU.player && window.NSYSU.player.toggleFirstPerson) {
        window.NSYSU.player.toggleFirstPerson();
      }
    });
    // GTA Delivery / Taxi Mission buttons
    document.getElementById('btn-job')?.addEventListener('click', () => {
      window.NSYSU.audio.init();
      if (window.NSYSU.gameplay && window.NSYSU.gameplay.toggleDeliveryMission) {
        window.NSYSU.gameplay.toggleDeliveryMission();
      }
    });
    document.getElementById('btn-delivery-cancel')?.addEventListener('click', () => {
      if (window.NSYSU.gameplay && window.NSYSU.gameplay.toggleDeliveryMission) {
        window.NSYSU.gameplay.toggleDeliveryMission();
      }
    });

    // GTA Pay'n'Spray / Garage modal & services
    document.getElementById('btn-garage')?.addEventListener('click', toggleGarage);
    document.getElementById('btn-garage-close')?.addEventListener('click', toggleGarage);
    document.getElementById('garage-repair-btn')?.addEventListener('click', () => {
      const p = window.NSYSU.player.getState();
      if (p.mode !== 'car' && p.mode !== 'scooter') { toast('⚠️ 請先上車或騎車再進行維修！'); return; }
      if (!window.NSYSU.gameplay.spendCash(200, '全車修復')) return;
      window.NSYSU.player.repairVehicle();
      toast('🛠️ 車輛已修復至 100%！');
      syncGarageModal();
    });
    document.getElementById('garage-paint-btn')?.addEventListener('click', () => {
      const p = window.NSYSU.player.getState();
      if (p.mode !== 'car' && p.mode !== 'scooter' && p.mode !== 'bike') { toast('⚠️ 請先上車再進行烤漆換色！'); return; }
      if (!window.NSYSU.gameplay.spendCash(300, '金屬烤漆換色')) return;
      window.NSYSU.player.cycleVehicleColor();
      syncGarageModal();
    });
    document.getElementById('garage-turbo-btn')?.addEventListener('click', () => {
      if (window.NSYSU.gameplay.isTurboUpgraded()) { toast('✅ 已安裝 ECU Stage 1 渦輪套件！'); return; }
      if (!window.NSYSU.gameplay.spendCash(1200, 'ECU Stage 1 渦輪升級')) return;
      window.NSYSU.gameplay.unlockTurbo();
      toast('⚡ ECU Stage 1 渦輪升級完成！極速 +18%、加速 +22%！');
      syncGarageModal();
    });
    document.getElementById('garage-wanted-btn')?.addEventListener('click', () => {
      if (window.NSYSU.gameplay.getWanted() <= 0) { toast('✅ 目前沒有任何通緝星或未繳罰單！'); return; }
      if (!window.NSYSU.gameplay.spendCash(500, '繳清罰單消星')) return;
      window.NSYSU.gameplay.clearWanted();
      toast('🚨 已繳清罰單，校安通緝星全部清除！');
      syncGarageModal();
    });
    document.getElementById('garage-supply-btn')?.addEventListener('click', () => {
      if (!window.NSYSU.gameplay.spendCash(120, '補給箱')) return;
      const p = window.NSYSU.player.getState();
      p.snacks = Math.min(5, p.snacks + 2);
      p.bananas = Math.min(5, p.bananas + 3);
      toast('🍌 已補充早餐 (+2) 與香蕉誘餌 (+3)！');
      syncGarageModal();
    });

    // Fullscreen map click to fast travel anywhere
    const fc = document.getElementById('fullmap-canvas');
    if (fc) {
      fc.addEventListener('click', e => {
        const rect = fc.getBoundingClientRect();
        const px = (e.clientX - rect.left) * (fc.width / rect.width);
        const py = (e.clientY - rect.top) * (fc.height / rect.height);
        const wxz = canvasToWorld(px, py, fc.width, fc.height);
        // If clicking near a landmark dot, snap cleanly to that landmark
        let snapped = null;
        for (const lm of window.NSYSU.config.landmarkDefs) {
          if (Math.hypot(lm.x - wxz.x, lm.z - wxz.z) < 38) { snapped = lm; break; }
        }
        if (snapped) fastTravel(snapped);
        else {
          let pLot = null;
          if (window.NSYSU.vehicles && window.NSYSU.vehicles.getParkingLots) {
            for (const lt of window.NSYSU.vehicles.getParkingLots()) {
              if (Math.hypot(lt.x - wxz.x, lt.z - wxz.z) < 30) { pLot = lt; break; }
            }
          }
          if (pLot) {
            fastTravelToParkingLot(pLot);
          } else {
            window.NSYSU.player.teleport(wxz.x, wxz.z);
            toggleMap();
            toast('✨ 已傳送至指定座標！');
          }
        }
      });
    }

    syncTimeLabel();
    buildLandmarkSidebar();
  }

  function setTimeOfDay(val) {
    timeOfDay = ((val % 24) + 24) % 24;
    const slider = document.getElementById('time-slider');
    if (slider) slider.value = timeOfDay;
    syncTimeLabel();
    if (onTimeChange) onTimeChange(timeOfDay);
  }

  function syncTimeLabel() {
    const h = Math.floor(timeOfDay);
    const m = Math.floor((timeOfDay - h) * 60);
    const lbl = document.getElementById('time-label');
    if (lbl) lbl.textContent = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  function syncModeButtons(mode) {
    document.querySelectorAll('.mode-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mode === mode);
    });
  }

  function worldToCanvas(x, z, w, h) {
    const dem = worldData.dem;
    const pad = 16;
    const rx = (dem.xMax - dem.xMin) || 1;
    const rz = (dem.zMax - dem.zMin) || 1;
    const scale = Math.min((w - pad * 2) / rx, (h - pad * 2) / rz);
    const ox = (w - rx * scale) * 0.5;
    const oy = (h - rz * scale) * 0.5;
    return {
      cx: ox + (x - dem.xMin) * scale,
      cy: oy + (z - dem.zMin) * scale
    };
  }

  function canvasToWorld(cx, cy, w, h) {
    const dem = worldData.dem;
    const pad = 16;
    const rx = (dem.xMax - dem.xMin) || 1;
    const rz = (dem.zMax - dem.zMin) || 1;
    const scale = Math.min((w - pad * 2) / rx, (h - pad * 2) / rz);
    const ox = (w - rx * scale) * 0.5;
    const oy = (h - rz * scale) * 0.5;
    return {
      x: dem.xMin + (cx - ox) / scale,
      z: dem.zMin + (cy - oy) / scale
    };
  }

  function drawOsmMap(ctx, w, h, showLabels) {
    if (!ctx || !worldData) return;
    const dem = worldData.dem;
    ctx.clearRect(0, 0, w, h);

    // Ocean background
    ctx.fillStyle = '#0e324d';
    ctx.fillRect(0, 0, w, h);

    // Draw smooth DEM elevation backdrop (bilinear interpolated offscreen canvas -> zero blocky squares!)
    const elevCanvas = document.createElement('canvas');
    elevCanvas.width = dem.nx; elevCanvas.height = dem.nz;
    const eCtx = elevCanvas.getContext('2d');
    const eImg = eCtx.createImageData(dem.nx, dem.nz);
    for (let iz = 0; iz < dem.nz; iz++) {
      for (let ix = 0; ix < dem.nx; ix++) {
        const elev = dem.heights[iz * dem.nx + ix];
        const idx = (iz * dem.nx + ix) * 4;
        if (elev <= 0.5) {
          eImg.data[idx + 3] = 0;
        } else {
          const g = Math.min(1, elev / 145);
          eImg.data[idx] = Math.round(58 - g * 20);
          eImg.data[idx + 1] = Math.round(112 - g * 28);
          eImg.data[idx + 2] = Math.round(66 - g * 22);
          eImg.data[idx + 3] = 235;
        }
      }
    }
    eCtx.putImageData(eImg, 0, 0);
    const pMin = worldToCanvas(dem.xMin, dem.zMin, w, h);
    const pMax = worldToCanvas(dem.xMax, dem.zMax, w, h);
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(elevCanvas, pMin.cx, pMin.cy, pMax.cx - pMin.cx, pMax.cy - pMin.cy);
    ctx.restore();

    // Coastline
    ctx.strokeStyle = 'rgba(135, 212, 255, 0.72)';
    ctx.lineWidth = showLabels ? 2 : 1.2;
    for (const seg of (worldData.coastline || [])) {
      ctx.beginPath();
      for (let i = 0; i < seg.length; i++) {
        const p = worldToCanvas(seg[i][0], seg[i][1], w, h);
        if (i === 0) ctx.moveTo(p.cx, p.cy); else ctx.lineTo(p.cx, p.cy);
      }
      ctx.stroke();
    }

    // Roads
    ctx.strokeStyle = 'rgba(220, 226, 232, 0.58)';
    ctx.lineWidth = showLabels ? 1.8 : 1.0;
    for (const r of (worldData.roads || [])) {
      if (!r.pts || r.pts.length < 2) continue;
      ctx.beginPath();
      for (let i = 0; i < r.pts.length; i++) {
        const p = worldToCanvas(r.pts[i][0], r.pts[i][1], w, h);
        if (i === 0) ctx.moveTo(p.cx, p.cy); else ctx.lineTo(p.cx, p.cy);
      }
      if (r.tunnel || (r.name && r.name.includes('西子灣隧道'))) {
        ctx.save();
        ctx.strokeStyle = '#ffcb6b';
        ctx.lineWidth = showLabels ? 3.5 : 2;
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.stroke();
      }
    }

    // Draw the 1 real NSYSU counter-clockwise marked roundabout on minimap & full-screen map!
    if (window.NSYSU.roads && window.NSYSU.roads.getRoundabouts) {
      for (const rb of window.NSYSU.roads.getRoundabouts()) {
        const rp = worldToCanvas(rb.x, rb.z, w, h);
        const rPx = showLabels ? 7.5 : 3.8;
        ctx.beginPath();
        ctx.arc(rp.cx, rp.cy, rPx, 0, Math.PI * 2);
        ctx.fillStyle = '#3d4552';
        ctx.fill();
        ctx.strokeStyle = '#f6e6b8';
        ctx.lineWidth = showLabels ? 1.8 : 1.0;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(rp.cx, rp.cy, rPx * 0.42, 0, Math.PI * 2);
        ctx.fillStyle = '#3a8744';
        ctx.fill();
      }
    }

    // Draw all 21 official NSYSU motorcycle parking lots (blue P) + 5 car zones (gold C)!
    if (window.NSYSU.vehicles && window.NSYSU.vehicles.getParkingLots) {
      for (const lt of window.NSYSU.vehicles.getParkingLots()) {
        const lp = worldToCanvas(lt.x, lt.z, w, h);
        const s = showLabels ? (lt.isCarOnly ? 6.8 : 7.0) : 3.2;
        ctx.fillStyle = lt.isCarOnly ? '#b8861c' : '#1456a0';
        ctx.fillRect(lp.cx - s, lp.cy - s, s * 2, s * 2);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = showLabels ? 1.2 : 0.7;
        ctx.strokeRect(lp.cx - s, lp.cy - s, s * 2, s * 2);
        if (showLabels) {
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 9px Arial, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(lt.isCarOnly ? 'C' : 'P', lp.cx, lp.cy + 0.5);
        }
      }
    }

    // Buildings
    ctx.fillStyle = 'rgba(235, 210, 178, 0.8)';
    for (const b of (worldData.buildings || [])) {
      if (!b.poly || b.poly.length < 3) continue;
      ctx.beginPath();
      for (let i = 0; i < b.poly.length; i++) {
        const p = worldToCanvas(b.poly[i][0], b.poly[i][1], w, h);
        if (i === 0) ctx.moveTo(p.cx, p.cy); else ctx.lineTo(p.cx, p.cy);
      }
      ctx.closePath();
      ctx.fill();
    }

    // Landmark pins with smart anti-overlap label placement
    const disc = window.NSYSU.gameplay.getDiscovered();
    const placedLabels = [];
    const priorityIds = new Set(['tunnel', 'admin', 'liberal_arts', 'marine_sci', 'consulate', 'beach', 'seawall', 'track', 'wuling', 'cuiheng', 'shoushan_peak', 'library']);
    const orderedLms = [...window.NSYSU.config.landmarkDefs].sort((a, b) =>
      (priorityIds.has(b.id) ? 1 : 0) - (priorityIds.has(a.id) ? 1 : 0)
    );
    for (const lm of orderedLms) {
      const p = worldToCanvas(lm.x, lm.z, w, h);
      const found = disc.has(lm.id);
      ctx.fillStyle = found ? '#4cd995' : '#f6b24c';
      ctx.beginPath();
      ctx.arc(p.cx, p.cy, showLabels ? 5.2 : 2.6, 0, Math.PI * 2);
      ctx.fill();
      if (showLabels) {
        ctx.strokeStyle = '#0d1a2a';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        const shortName = lm.name.split('/')[0].split('（')[0].trim();
        const lx = p.cx, ly = p.cy - 10;
        const collides = placedLabels.some(pl => Math.abs(pl.x - lx) < 62 && Math.abs(pl.y - ly) < 15);
        if (!collides) {
          placedLabels.push({ x: lx, y: ly });
          ctx.font = 'bold 11px "Noto Sans TC", "Microsoft JhengHei", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = 'rgba(10, 18, 30, 0.78)';
          const tw = ctx.measureText(shortName).width + 8;
          ctx.fillRect(lx - tw * 0.5, ly - 10, tw, 14);
          ctx.fillStyle = '#ffffff';
          ctx.fillText(shortName, lx, ly + 1);
        }
      }
    }

    // AI Campus Shuttle Bus icon
    if (window.NSYSU.entities) {
      const bp = window.NSYSU.entities.getBusPose();
      const bPt = worldToCanvas(bp.x, bp.z, w, h);
      ctx.fillStyle = '#4db8ff';
      ctx.fillRect(bPt.cx - 3.5, bPt.cy - 3.5, 7, 7);
    }

    // NSYSU.io Multiplayer Peers & AI Campus Peers
    if (window.NSYSU.mp && window.NSYSU.mp.getPeerMarkers) {
      for (const pm of window.NSYSU.mp.getPeerMarkers()) {
        const pPt = worldToCanvas(pm.x, pm.z, w, h);
        ctx.fillStyle = pm.color || '#ffd166';
        ctx.beginPath();
        ctx.arc(pPt.cx, pPt.cy, showLabels ? 4.4 : 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = pm.isReal ? '#ffffff' : 'rgba(0,0,0,0.45)';
        ctx.lineWidth = pm.isReal ? 1.5 : 1;
        ctx.stroke();
      }
    }

    // Active GTA Delivery Mission target marker (pulsing golden diamond!)
    if (window.NSYSU.gameplay && window.NSYSU.gameplay.getDeliveryJob) {
      const job = window.NSYSU.gameplay.getDeliveryJob();
      if (job) {
        const jp = worldToCanvas(job.x, job.z, w, h);
        const pulse = (showLabels ? 8.0 : 5.0) + Math.sin(performance.now() * 0.008) * 1.6;
        ctx.save();
        ctx.translate(jp.cx, jp.cy);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = '#ffd54f';
        ctx.fillRect(-pulse * 0.5, -pulse * 0.5, pulse, pulse);
        ctx.strokeStyle = '#111822';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-pulse * 0.5, -pulse * 0.5, pulse, pulse);
        ctx.restore();
      }
    }

    // Player cone
    const ps = window.NSYSU.player.getState();
    const pp = worldToCanvas(ps.x, ps.z, w, h);
    ctx.save();
    ctx.translate(pp.cx, pp.cy);
    ctx.rotate(-ps.camYaw);
    ctx.fillStyle = 'rgba(255, 107, 107, 0.95)';
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(5.5, 6);
    ctx.lineTo(0, 3);
    ctx.lineTo(-5.5, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function buildLandmarkSidebar() {
    const sb = document.getElementById('landmark-sidebar');
    if (!sb) return;
    sb.innerHTML = '';
    const disc = window.NSYSU.gameplay.getDiscovered();
    for (const lm of window.NSYSU.config.landmarkDefs) {
      const el = document.createElement('div');
      el.className = 'lm-item' + (disc.has(lm.id) ? ' found' : '');
      el.innerHTML = `
        <div class="lm-top"><span>${lm.icon} ${lm.name}</span><span>${disc.has(lm.id) ? '✅' : '➤'}</span></div>
        <div class="lm-sub">${lm.category} · 點擊快速傳送</div>
      `;
      el.addEventListener('click', () => fastTravel(lm));
      sb.appendChild(el);
    }

    // Add all 21 official NSYSU motorcycle lots + 5 car lots (including VIP Audi A6)!
    if (window.NSYSU.vehicles && window.NSYSU.vehicles.getParkingLots) {
      const lots = window.NSYSU.vehicles.getParkingLots();
      if (lots.length > 0) {
        const hdr = document.createElement('div');
        hdr.style.cssText = 'font-size:11px;font-weight:700;color:#7cb7de;padding:10px 4px 4px;border-top:1px solid rgba(255,255,255,0.12);margin-top:6px;';
        hdr.textContent = `🅿️ 校園停車場（21機車區 + 5汽車區）`;
        sb.appendChild(hdr);
        for (const lt of lots) {
          const el = document.createElement('div');
          el.className = 'lm-item';
          const icon = lt.isCarOnly ? '🚘' : '🅿️';
          const capLabel = `${lt.cap || lt.cols * lt.rows}格`;
          const extra = lt.hasVipA6 ? '含愛車 Audi A6 40TFSI · ' : (lt.hasCanopy ? '有採光雨棚 · ' : '');
          el.innerHTML = `
            <div class="lm-top"><span>${icon} ${lt.id} ${lt.name}</span><span>➤</span></div>
            <div class="lm-sub">${extra}${capLabel} · 按 [F] 自由騎開</div>
          `;
          el.addEventListener('click', () => fastTravelToParkingLot(lt));
          sb.appendChild(el);
        }
      }
    }
  }

  function fastTravelToParkingLot(lt) {
    let tx, tz, ty, yaw;
    if (lt.underViaduct) {
      // Teleport cleanly into the lower aisle underneath 蓮海路高架橋 looking straight down P08!
      tx = lt.x;
      tz = lt.z + 24.0;
      ty = lt.y + 0.35;
      yaw = 0.0;
    } else {
      const offD = lt.depth * 0.5 + 3.8;
      tx = lt.x + Math.sin(lt.yaw) * offD;
      tz = lt.z + Math.cos(lt.yaw) * offD;
      ty = window.NSYSU.terrain.getSurfaceHeight(tx, tz);
      yaw = lt.yaw;
    }
    window.NSYSU.player.teleport(tx, tz, ty, yaw);
    const modal = document.getElementById('map-modal');
    if (modal) modal.classList.remove('open');
    toast(`🅿️ 已傳送至「${lt.id} ${lt.name}」`);
  }

  function fastTravel(lm) {
    let tx = lm.x, tz = lm.z, yaw = Math.PI * 0.45, optY = undefined;
    if (lm.id === 'tunnel') {
      const tm = window.NSYSU.terrain.getTunnelMeta();
      if (tm && tm.pts.length >= 2) {
        // Place squarely on the west campus asphalt approach lane looking straight into the glowing arch!
        tx = tm.pts[0][0] - 18;
        tz = tm.pts[0][1] - 0.5;
        const dx = tm.pts[tm.pts.length - 1][0] - tx;
        const dz = tm.pts[tm.pts.length - 1][1] - tz;
        yaw = Math.atan2(-dx, -dz);
      } else {
        tx = lm.x - 16;
      }
    } else if (lm.id === 'plaza') {
      tx = lm.x - 15; tz = lm.z + 15; yaw = Math.PI * 0.56;
    } else if (lm.id === 'admin') {
      tx = lm.x - 18; tz = lm.z + 28; yaw = Math.PI * 0.1;
    } else if (lm.id === 'library') {
      tx = lm.x - 28; tz = lm.z + 12; yaw = Math.PI * 0.42;
    } else if (lm.id === 'cks_villa') {
      // Frame both Louisa Coffee (蔣公行館) outdoor patio & the elevated 蓮海路 viaduct behind it!
      tx = -106.5; tz = -70.0; yaw = -0.35;
      optY = window.NSYSU.terrain.getSurfaceHeight(tx, tz, 4.8);
    } else if (lm.id === 'beach') {
      tx = lm.x - 36; tz = lm.z; yaw = Math.PI * 0.5;
    } else if (lm.id === 'liberal_arts') {
      tx = lm.x - 8; tz = lm.z + 12; yaw = Math.PI * 0.45;
    } else if (lm.id === 'rb_activity') {
      const rb = window.NSYSU.roads && window.NSYSU.roads.getRoundabouts()[0];
      if (rb) {
        tx = rb.x - 1.5;
        tz = rb.z + rb.outerR + 8.5;
        optY = window.NSYSU.terrain.getSurfaceHeight(tx, tz);
        yaw = -0.08;
      } else {
        tx = -107.8; tz = -157.5; yaw = -0.08;
      }
    }
    window.NSYSU.player.teleport(tx, tz, optY, yaw);
    const modal = document.getElementById('map-modal');
    if (modal) modal.classList.remove('open');
    toast(`${lm.icon} 已快速傳送至「${lm.name}」`);
  }

  function toggleMap() {
    const modal = document.getElementById('map-modal');
    if (!modal) return;
    const opening = !modal.classList.contains('open');
    modal.classList.toggle('open', opening);
    if (opening) {
      if (document.pointerLockElement) document.exitPointerLock();
      buildLandmarkSidebar();
      const fc = document.getElementById('fullmap-canvas');
      if (fc) {
        const wrap = document.getElementById('fullmap-wrap');
        fc.width = Math.max(400, wrap.clientWidth);
        fc.height = Math.max(400, wrap.clientHeight);
        fullCtx = fc.getContext('2d');
        drawOsmMap(fullCtx, fc.width, fc.height, true);
      }
    }
  }

  function toggleHelp() {
    const modal = document.getElementById('help-modal');
    if (!modal) return;
    modal.classList.toggle('open');
    if (modal.classList.contains('open') && document.pointerLockElement) {
      document.exitPointerLock();
    }
  }

  function syncGarageModal() {
    const gc = document.getElementById('garage-cash');
    if (gc && window.NSYSU.gameplay) gc.textContent = `$ ${window.NSYSU.gameplay.getCash().toLocaleString()}`;
    const tb = document.getElementById('garage-turbo-btn');
    if (tb && window.NSYSU.gameplay) {
      const installed = window.NSYSU.gameplay.isTurboUpgraded();
      tb.disabled = installed;
      const pr = tb.querySelector('.g-price');
      if (pr) pr.textContent = installed ? '已安裝 ✓' : '$1,200';
    }
  }

  function toggleGarage() {
    const modal = document.getElementById('garage-modal');
    if (!modal) return;
    const opening = !modal.classList.contains('open');
    modal.classList.toggle('open', opening);
    if (opening) {
      if (document.pointerLockElement) document.exitPointerLock();
      syncGarageModal();
    }
  }

  function showCashDelta(amount, reason = '') {
    const wrap = document.getElementById('cash-popups');
    if (!wrap) return;
    const el = document.createElement('div');
    const isPlus = amount >= 0;
    el.className = 'cash-pop ' + (isPlus ? 'plus' : 'minus');
    el.textContent = `${isPlus ? '+' : '-'}$${Math.abs(Math.round(amount)).toLocaleString()}${reason ? ' · ' + reason : ''}`;
    wrap.appendChild(el);
    setTimeout(() => el.remove(), 2150);
  }

  function isOverlayOpen() {
    const welcome = document.getElementById('welcome-overlay');
    const map = document.getElementById('map-modal');
    const help = document.getElementById('help-modal');
    const garage = document.getElementById('garage-modal');
    return (welcome && welcome.style.display !== 'none' && !welcome.classList.contains('fade-out')) ||
           (map && map.classList.contains('open')) ||
           (help && help.classList.contains('open')) ||
           (garage && garage.classList.contains('open'));
  }

  function showDiscovery(lm) {
    const b = document.getElementById('discovery-banner');
    if (!b) return;
    b.querySelector('.d-tag').textContent = `發現新地標 · ${lm.category}`;
    b.querySelector('.d-title').textContent = `${lm.icon} ${lm.name}`;
    b.querySelector('.d-desc').textContent = lm.desc;
    b.classList.add('show');
    clearTimeout(discoveryTimer);
    discoveryTimer = setTimeout(() => b.classList.remove('show'), 4600);
    buildLandmarkSidebar();
  }

  function toast(msg) {
    const c = document.getElementById('toast-container');
    if (!c) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    c.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.3s';
      setTimeout(() => el.remove(), 320);
    }, 3400);
  }

  function updateChallengeCard(chal) {
    const card = document.getElementById('challenge-card');
    if (!card) return;
    if (!chal) { card.style.display = 'none'; return; }
    card.style.display = 'block';
    const secs = Math.max(0, Math.ceil(chal.timer));
    let info = '';
    if (chal.id === 'morning_rush') info = `目標：${chal.targetName}`;
    else if (chal.id === 'sunset_photo') info = `已拍攝：${chal.photos.size} / 3 景點`;
    else if (chal.id === 'kayak_run') info = `浮標：${chal.hitCount} / 6`;
    document.getElementById('chal-title').textContent = `🏁 ${chal.name}`;
    document.getElementById('chal-info').textContent = `${info} · 剩餘 ${secs}s`;
  }

  function updateMpStatus(status, room, humanCount, botCount) {
    const badge = document.getElementById('io-room-badge');
    const dot = document.getElementById('io-status-dot');
    if (badge) {
      const total = humanCount + botCount;
      badge.textContent = `#${room} · ${total}人`;
    }
    if (dot) {
      dot.className = 'status-dot ' + status;
    }
  }

  function renderLeaderboard(localScore) {
    const el = document.getElementById('io-lb-list');
    if (!el || !window.NSYSU.mp) return;
    const rows = window.NSYSU.mp.getLeaderboard(localScore);
    el.innerHTML = rows.map((r, i) => `
      <div class="lb-row ${r.isLocal ? 'me' : ''}">
        <span class="lb-rank">${i + 1}</span>
        <span class="lb-dot" style="background:${r.color};"></span>
        <span class="lb-name">${escapeHtml(r.name)}${r.isReal ? '' : '<em>AI</em>'}</span>
        <span class="lb-score">${r.score}</span>
      </div>
    `).join('');
  }

  function renderChat(list) {
    const el = document.getElementById('chat-log');
    if (!el) return;
    el.innerHTML = list.slice(-5).map(m =>
      m.isSystem
        ? `<div class="chat-msg sys">${escapeHtml(m.text)}</div>`
        : `<div class="chat-msg"><strong style="color:${m.col};">${escapeHtml(m.sender)}：</strong>${escapeHtml(m.text)}</div>`
    ).join('');
    el.scrollTop = el.scrollHeight;
  }

  function escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function updateHud(playerState, nearestLm, localScore = 0) {
    const zEl = document.getElementById('zone-name');
    if (zEl) {
      let label = nearestLm ? nearestLm.name : '西子灣校區';
      if (playerState.insideTunnel) label = '🚇 西子灣隧道內';
      else if (playerState.onRooftop) label = `🏙️ ${playerState.onRooftop || '大樓'} 頂樓`;
      else if (playerState.mode === 'kayak' || playerState.inWater) label = '🌊 台灣海峽 / 西子灣海域';
      else if (playerState.mode === 'glider') label = '🪂 壽山高空滑翔中';
      else if (playerState.mode === 'drone') label = '🎥 自由攝影無人機';
      zEl.textContent = label;
    }
    const elevEl = document.getElementById('stat-elev');
    if (elevEl) elevEl.textContent = `海拔 ${Math.round(Math.max(0, playerState.y))}m`;
    const discEl = document.getElementById('stat-disc');
    if (discEl) discEl.textContent = `地標 ${window.NSYSU.gameplay.getDiscovered().size}/${window.NSYSU.config.landmarkDefs.length}`;
    const coinEl = document.getElementById('stat-coin');
    if (coinEl) coinEl.textContent = `彩蛋 ${window.NSYSU.gameplay.getCollectedCount()}/15`;
    const snEl = document.getElementById('stat-snack');
    if (snEl) snEl.textContent = `早餐 ${playerState.snacks} · 香蕉 ${playerState.bananas}`;

    const spdEl = document.getElementById('speed-val');
    if (spdEl) spdEl.textContent = Math.round(playerState.speed * 3.6);
    const unitEl = document.getElementById('speed-unit');
    if (unitEl) {
      unitEl.textContent = playerState.vehName
        ? `${playerState.vehName.replace(/\s*\(.*\)/, '')} · ${playerState.vehPlate}`
        : 'km/h';
    }

    // GTA Cash & Wanted Stars HUD
    if (window.NSYSU.gameplay) {
      const cashEl = document.getElementById('gta-cash-val');
      if (cashEl && window.NSYSU.gameplay.getCash) {
        cashEl.textContent = `$ ${window.NSYSU.gameplay.getCash().toLocaleString()}`;
      }
      const wLv = window.NSYSU.gameplay.getWanted ? window.NSYSU.gameplay.getWanted() : 0;
      document.querySelectorAll('#gta-wanted .wanted-star').forEach((st, idx) => {
        st.classList.toggle('active', idx < wLv);
      });
      // Active Delivery Mission Card
      const dc = document.getElementById('delivery-card');
      const job = window.NSYSU.gameplay.getDeliveryJob ? window.NSYSU.gameplay.getDeliveryJob() : null;
      if (dc) {
        if (job) {
          dc.style.display = 'block';
          const dist = Math.round(Math.hypot(playerState.x - job.x, playerState.z - job.z));
          const dtEl = document.getElementById('delivery-title');
          const dsEl = document.getElementById('delivery-stage');
          const drEl = document.getElementById('delivery-reward');
          const daEl = document.getElementById('delivery-action');
          const dgEl = document.getElementById('delivery-target');
          const ddEl = document.getElementById('delivery-dist');
          const dtmEl = document.getElementById('delivery-timer');
          const iwEl = document.getElementById('delivery-integrity-wrap');
          const itEl = document.getElementById('delivery-integrity-txt');
          const ifEl = document.getElementById('delivery-integrity-fill');
          if (dtEl) dtEl.textContent = `${job.icon || '📦'} ${job.title}`;
          if (dsEl) dsEl.textContent = `${(job.stageIdx || 0) + 1}/${job.totalStages || 1}`;
          if (drEl) drEl.textContent = `+$${job.reward}`;
          if (daEl) daEl.textContent = job.actionLabel || '抵達後按 [E] 互動';
          if (dgEl) dgEl.textContent = `→ ${job.targetName}`;
          if (ddEl) ddEl.textContent = `${dist}m`;
          if (dtmEl) dtmEl.textContent = `${Math.max(0, Math.ceil(job.timer))}s`;
          if (iwEl) {
            const showInt = !!job.carrying && (job.type === 'fragile' || job.type === 'taxi');
            iwEl.style.display = showInt ? 'flex' : 'none';
            if (showInt) {
              const pct = Math.max(0, Math.min(100, job.integrity !== undefined ? job.integrity : 100));
              if (itEl) itEl.textContent = `${pct}%`;
              if (ifEl) {
                ifEl.style.width = `${pct}%`;
                ifEl.style.backgroundColor = pct < 40 ? '#ff4242' : (pct < 70 ? '#f6b24c' : '#4cd995');
              }
            }
          }
        } else {
          dc.style.display = 'none';
        }
      }
    }

    // Automatic Gearbox Console & RPM Tachometer (visible when in car!)
    const gb = document.getElementById('gearbox-panel');
    if (gb) {
      const inCar = (playerState.mode === 'car');
      gb.style.display = inCar ? 'flex' : 'none';
      if (inCar) {
        const g = playerState.gear || 'D';
        gb.querySelectorAll('.gear-btn').forEach(btn => {
          btn.classList.toggle('active', btn.dataset.gear === g);
        });
        const ratioEl = document.getElementById('gear-ratio');
        if (ratioEl) {
          ratioEl.textContent = (g === 'D' || g === 'S') ? `${g}${playerState.autoGearNum || 1}` : g;
        }
        const rpm = Math.round(playerState.rpm || 850);
        const pct = Math.max(8, Math.min(100, (rpm / 7200) * 100));
        const fill = document.getElementById('rpm-fill');
        if (fill) {
          fill.style.width = `${pct}%`;
          fill.style.backgroundColor = rpm >= 6000 ? '#ff4242' : (rpm >= 4500 ? '#f6b24c' : '#4cd995');
        }
        const rt = document.getElementById('rpm-text');
        if (rt) rt.textContent = `${(rpm / 1000).toFixed(1)}k`;
      }
    }

    // Vehicle HP Bar (visible in car / scooter)
    const hpWrap = document.getElementById('veh-hp-wrap');
    if (hpWrap) {
      const showHp = (playerState.mode === 'car' || playerState.mode === 'scooter');
      hpWrap.style.display = showHp ? 'block' : 'none';
      if (showHp) {
        const hpPct = Math.max(0, Math.min(100, playerState.vehHp !== undefined ? playerState.vehHp : 100));
        const hpFill = document.getElementById('veh-hp-fill');
        if (hpFill) {
          hpFill.style.width = `${hpPct}%`;
          hpFill.style.backgroundColor = hpPct < 35 ? '#ff4242' : (hpPct < 65 ? '#f6b24c' : '#4cd995');
        }
      }
    }

    // Highlight [V] first-person button when active
    document.getElementById('btn-fp')?.classList.toggle('active', !!playerState.firstPerson);

    // Context interact prompt (mission target + GTA vehicle highlight + bus + snack booth!)
    const pr = document.getElementById('interact-prompt');
    if (pr) {
      let msg = '';
      const activeJob = window.NSYSU.gameplay && window.NSYSU.gameplay.getDeliveryJob ? window.NSYSU.gameplay.getDeliveryJob() : null;
      if (activeJob && Math.hypot(playerState.x - activeJob.x, playerState.z - activeJob.z) < 24) {
        msg = `${activeJob.icon || '📦'} ${activeJob.targetName}：${activeJob.actionLabel}`;
      } else if (playerState.ridingBus) msg = '按 [E] 從環校公車下車';
      else if (window.NSYSU.entities && window.NSYSU.entities.isNearBus(playerState.x, playerState.z)) {
        msg = '按 [E] 搭乘中山環校公車';
      } else if (playerState.mode === 'walk' && window.NSYSU.vehicles && window.NSYSU.vehicles.getCurrentHighlight && window.NSYSU.vehicles.getCurrentHighlight()) {
        msg = window.NSYSU.vehicles.getCurrentHighlight().promptLabel;
      } else {
        for (const v of window.NSYSU.config.snackVendors) {
          if (Math.hypot(playerState.x - v.x, playerState.z - v.z) < 10) {
            msg = `按 [E] 在「${v.name}」購買 ${v.snack}`;
            break;
          }
        }
        if (!msg && (playerState.mode === 'scooter' || playerState.mode === 'car' || playerState.mode === 'bike')) {
          msg = `按 [F] / [E] 下車停放（${playerState.vehName} · [G] 換色）`;
        }
      }
      pr.textContent = msg;
      pr.classList.toggle('show', !!msg);
    }

    if (miniCtx) drawOsmMap(miniCtx, miniW, miniH, false);
    renderLeaderboard(localScore);
  }

  return {
    init,
    setTimeOfDay,
    getTimeOfDay: () => timeOfDay,
    syncModeButtons,
    toggleMap,
    toggleHelp,
    toggleGarage,
    showCashDelta,
    isOverlayOpen,
    showDiscovery,
    toast,
    updateChallengeCard,
    updateHud,
    fastTravel,
    updateMpStatus,
    renderChat
  };
})();
