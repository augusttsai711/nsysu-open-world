/* NSYSU Open World - Procedural Canvas Textures */
window.NSYSU = window.NSYSU || {};

window.NSYSU.textures = (function () {
  const cache = {};

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }

  function configureTex(canvas, repeatX, repeatY, srgb = true) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    if (repeatX !== undefined && repeatY !== undefined) {
      tex.repeat.set(repeatX, repeatY);
    }
    tex.anisotropy = 4;
    if (srgb && THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function buildFacadeSet(opts) {
    const w = 256, h = 256;
    const colC = makeCanvas(w, h);
    const colCtx = colC.getContext('2d');
    const emC = makeCanvas(w, h);
    const emCtx = emC.getContext('2d');

    colCtx.fillStyle = opts.base;
    colCtx.fillRect(0, 0, w, h);
    emCtx.fillStyle = '#000000';
    emCtx.fillRect(0, 0, w, h);

    // Subtle texture noise / bricks / tiles
    if (opts.pattern === 'brick') {
      colCtx.strokeStyle = opts.mortar || 'rgba(220,205,190,0.35)';
      colCtx.lineWidth = 1.5;
      for (let y = 0; y < h; y += 12) {
        colCtx.beginPath(); colCtx.moveTo(0, y); colCtx.lineTo(w, y); colCtx.stroke();
        const off = (y / 12) % 2 === 0 ? 0 : 16;
        for (let x = off; x < w; x += 32) {
          colCtx.fillStyle = (Math.sin(x * 13 + y * 7) > 0) ? 'rgba(0,0,0,0.08)' : 'rgba(255,220,190,0.06)';
          colCtx.fillRect(x, y, 32, 12);
          colCtx.beginPath(); colCtx.moveTo(x, y); colCtx.lineTo(x, y + 12); colCtx.stroke();
        }
      }
    } else if (opts.pattern === 'tile') {
      colCtx.strokeStyle = 'rgba(0,0,0,0.06)';
      colCtx.lineWidth = 1;
      for (let y = 0; y < h; y += 16) {
        colCtx.beginPath(); colCtx.moveTo(0, y); colCtx.lineTo(w, y); colCtx.stroke();
      }
      for (let x = 0; x < w; x += 32) {
        colCtx.beginPath(); colCtx.moveTo(x, 0); colCtx.lineTo(x, h); colCtx.stroke();
      }
    } else if (opts.pattern === 'stripe') {
      for (let y = 0; y < h; y += 64) {
        colCtx.fillStyle = opts.stripeColor || 'rgba(30,90,150,0.22)';
        colCtx.fillRect(0, y, w, 12);
      }
    }

    // Floors and windows
    const rows = opts.rows || 4;
    const cols = opts.cols || 4;
    const cellW = w / cols;
    const cellH = h / rows;

    for (let r = 0; r < rows; r++) {
      // Floor ledge
      colCtx.fillStyle = opts.ledge || 'rgba(255,255,255,0.25)';
      colCtx.fillRect(0, r * cellH, w, 4);
      colCtx.fillStyle = 'rgba(0,0,0,0.12)';
      colCtx.fillRect(0, r * cellH + 4, w, 2);

      for (let c = 0; c < cols; c++) {
        const padX = opts.ribbon ? 2 : cellW * 0.18;
        const padTop = cellH * 0.22;
        const winW = cellW - padX * 2;
        const winH = cellH * (opts.winH || 0.5);
        const wx = c * cellW + padX;
        const wy = r * cellH + padTop;

        // Frame
        colCtx.fillStyle = opts.frame || '#3a424c';
        colCtx.fillRect(wx - 2, wy - 2, winW + 4, winH + 4);

        // Glass gradient
        const grad = colCtx.createLinearGradient(wx, wy, wx, wy + winH);
        grad.addColorStop(0, opts.glassTop || '#4f7ea8');
        grad.addColorStop(1, opts.glassBot || '#243c52');
        colCtx.fillStyle = grad;
        colCtx.fillRect(wx, wy, winW, winH);

        // Subtle sky reflection sheen
        colCtx.fillStyle = 'rgba(255,255,255,0.16)';
        colCtx.beginPath();
        colCtx.moveTo(wx, wy + winH * 0.25);
        colCtx.lineTo(wx + winW * 0.45, wy);
        colCtx.lineTo(wx + winW * 0.72, wy);
        colCtx.lineTo(wx, wy + winH * 0.65);
        colCtx.closePath();
        colCtx.fill();

        // Mullion
        if (!opts.ribbon) {
          colCtx.fillStyle = opts.frame || '#3a424c';
          colCtx.fillRect(wx + winW * 0.5 - 1, wy, 2, winH);
        }

        // Night emissive windows (deterministic pseudo-random so lights look realistic)
        const hVal = Math.abs(Math.sin((r * 31 + c * 17 + opts.seed) * 12.9898) * 43758.5453) % 1;
        if (hVal > (opts.darkRatio || 0.42)) {
          const warm = hVal > 0.72 ? '#ffd996' : '#cfe9ff';
          emCtx.fillStyle = warm;
          emCtx.fillRect(wx + 1, wy + 1, winW - 2, winH - 2);
        }
      }
    }

    const map = configureTex(colC, 1, 1, true);
    const emissiveMap = configureTex(emC, 1, 1, true);
    return { map, emissiveMap };
  }

  function getFacadeMaterial(styleName) {
    const key = 'mat_' + styleName;
    if (cache[key]) return cache[key];

    const presets = {
      redBrick: {
        base: '#9f4739', pattern: 'brick', mortar: 'rgba(235,215,195,0.35)',
        ledge: '#e4d5c3', frame: '#f0ece4', glassTop: '#4c6d85', glassBot: '#1f3140',
        rows: 4, cols: 4, winH: 0.48, darkRatio: 0.45, seed: 1, roughness: 0.85, metalness: 0.05
      },
      modernGlass: {
        base: '#d8dde3', pattern: 'tile', ribbon: true,
        ledge: '#9aa5b1', frame: '#323f4d', glassTop: '#5d95bf', glassBot: '#214059',
        rows: 4, cols: 4, winH: 0.58, darkRatio: 0.35, seed: 2, roughness: 0.35, metalness: 0.35
      },
      marineBlue: {
        base: '#eaf1f6', pattern: 'stripe', stripeColor: 'rgba(24,112,175,0.36)', ribbon: true,
        ledge: '#2d7fb8', frame: '#1f4e73', glassTop: '#4fa3d1', glassBot: '#1a425e',
        rows: 4, cols: 4, winH: 0.45, darkRatio: 0.48, seed: 3, roughness: 0.5, metalness: 0.15
      },
      dormTerracotta: {
        base: '#d7b89c', pattern: 'tile',
        ledge: '#ede2d5', frame: '#5e4638', glassTop: '#536f82', glassBot: '#253642',
        rows: 4, cols: 5, winH: 0.46, darkRatio: 0.30, seed: 4, roughness: 0.82, metalness: 0.04
      },
      historicVilla: {
        base: '#f2ece1', pattern: 'tile',
        ledge: '#c8b8a2', frame: '#4a372a', glassTop: '#4e6f80', glassBot: '#21353e',
        rows: 2, cols: 4, winH: 0.52, darkRatio: 0.40, seed: 5, roughness: 0.78, metalness: 0.04
      },
      artsCream: {
        base: '#e8e0d0', pattern: 'tile',
        ledge: '#b5a892', frame: '#4c453a', glassTop: '#5d8499', glassBot: '#283f4d',
        rows: 4, cols: 4, winH: 0.5, darkRatio: 0.46, seed: 6, roughness: 0.75, metalness: 0.06
      },
      campusTile: {
        base: '#cfd4d8', pattern: 'tile',
        ledge: '#eef1f4', frame: '#444c54', glassTop: '#5982a1', glassBot: '#243a4c',
        rows: 4, cols: 4, winH: 0.48, darkRatio: 0.42, seed: 7, roughness: 0.72, metalness: 0.08
      },
      gymWall: {
        base: '#bfc7d1', pattern: 'stripe', stripeColor: 'rgba(60,90,120,0.2)',
        ledge: '#dde3ea', frame: '#3d4a57', glassTop: '#6c92ad', glassBot: '#30495e',
        rows: 2, cols: 6, winH: 0.34, darkRatio: 0.52, seed: 8, roughness: 0.65, metalness: 0.15
      },
      containerBase: {
        base: '#2b7a9b', pattern: 'stripe', stripeColor: 'rgba(255,255,255,0.16)',
        ledge: '#e08e3a', frame: '#1f2933', glassTop: '#8bc3d9', glassBot: '#3c6e85',
        rows: 2, cols: 4, winH: 0.44, darkRatio: 0.5, seed: 9, roughness: 0.55, metalness: 0.35
      }
    };

    const p = presets[styleName] || presets.campusTile;
    const set = buildFacadeSet(p);
    // Use world-scaled UVs in buildings.js (ExtrudeGeometry wall UVs are in meters)
    set.map.repeat.set(0.085, 0.068);
    set.emissiveMap.repeat.set(0.085, 0.068);

    const mat = new THREE.MeshStandardMaterial({
      map: set.map,
      emissive: new THREE.Color(0xffdfa8),
      emissiveMap: set.emissiveMap,
      emissiveIntensity: 0.12,
      roughness: p.roughness,
      metalness: p.metalness
    });
    cache[key] = mat;
    return mat;
  }

  function getRoadTexture(kind) {
    const key = 'road_' + kind;
    if (cache[key]) return cache[key];
    const c = makeCanvas(128, 256);
    const ctx = c.getContext('2d');
    if (kind === 'asphalt') {
      ctx.fillStyle = '#3a3f46';
      ctx.fillRect(0, 0, 128, 256);
      for (let i = 0; i < 650; i++) {
        ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.08)';
        ctx.fillRect(Math.random() * 128, Math.random() * 256, 2, 2);
      }
      // Side lines
      ctx.fillStyle = 'rgba(240,240,235,0.75)';
      ctx.fillRect(6, 0, 4, 256);
      ctx.fillRect(118, 0, 4, 256);
      // Center dashed yellow line
      ctx.fillStyle = 'rgba(245,198,66,0.88)';
      ctx.fillRect(62, 16, 4, 88);
      ctx.fillRect(62, 144, 4, 88);
    } else if (kind === 'paver') {
      ctx.fillStyle = '#b9ab98';
      ctx.fillRect(0, 0, 128, 256);
      ctx.strokeStyle = 'rgba(90,75,60,0.28)';
      ctx.lineWidth = 2;
      for (let y = 0; y < 256; y += 32) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(128, y); ctx.stroke();
        for (let x = (y % 64 === 0 ? 0 : 16); x < 128; x += 32) {
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 32); ctx.stroke();
        }
      }
    } else {
      ctx.fillStyle = '#8b7355';
      ctx.fillRect(0, 0, 128, 256);
      for (let i = 0; i < 400; i++) {
        ctx.fillStyle = Math.random() > 0.5 ? 'rgba(220,190,140,0.12)' : 'rgba(50,35,20,0.12)';
        ctx.fillRect(Math.random() * 128, Math.random() * 256, 3, 4);
      }
    }
    const tex = configureTex(c, 1, 1, true);
    cache[key] = tex;
    return tex;
  }

  function getTrackTexture() {
    if (cache.track) return cache.track;
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#a9483b';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1200; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,210,190,0.06)' : 'rgba(60,10,10,0.07)';
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }
    // White inner/outer lines
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, 236, 236);
    // Green soccer pitch inside
    ctx.fillStyle = '#3b8242';
    ctx.fillRect(42, 46, 172, 164);
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    for (let y = 46; y < 210; y += 20) ctx.fillRect(42, y, 172, 10);
    ctx.strokeStyle = 'rgba(255,255,255,0.88)';
    ctx.lineWidth = 3;
    ctx.strokeRect(48, 52, 160, 152);
    ctx.beginPath(); ctx.moveTo(48, 128); ctx.lineTo(208, 128); ctx.stroke();
    ctx.beginPath(); ctx.arc(128, 128, 22, 0, Math.PI * 2); ctx.stroke();

    cache.track = configureTex(c, 1, 1, true);
    cache.track.wrapS = THREE.ClampToEdgeWrapping;
    cache.track.wrapT = THREE.ClampToEdgeWrapping;
    return cache.track;
  }

  function getWaterNormalCanvas() {
    if (cache.waterTex) return cache.waterTex;
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(256, 256);
    const d = img.data;
    const TWO_PI = Math.PI * 2;
    for (let y = 0; y < 256; y++) {
      const ny = (y / 256) * TWO_PI;
      for (let x = 0; x < 256; x++) {
        const nx = (x / 256) * TWO_PI;
        // Exact integer frequencies -> 100% seamless toroidal tiling with zero grid seams!
        const dx =
          Math.cos(nx * 2 + Math.sin(ny * 2)) * 0.45 +
          Math.cos(nx * 5 - ny * 3) * 0.28 +
          Math.cos(nx * 9 + ny * 7) * 0.14;
        const dy =
          Math.sin(ny * 2 + Math.cos(nx * 3)) * 0.45 +
          Math.sin(ny * 4 + nx * 2) * 0.28 +
          Math.sin(ny * 8 - nx * 6) * 0.14;
        const idx = (y * 256 + x) * 4;
        d[idx] = Math.max(0, Math.min(255, Math.round(128 + dx * 28)));
        d[idx + 1] = Math.max(0, Math.min(255, Math.round(128 + dy * 28)));
        d[idx + 2] = 240;
        d[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = configureTex(c, 36, 36, false);
    cache.waterTex = tex;
    return tex;
  }

  function getTunnelSignTexture(text) {
    const key = 'sign_' + text;
    if (cache[key]) return cache[key];
    const c = makeCanvas(512, 128);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#2d2621';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#d4b483';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 496, 112);
    ctx.fillStyle = '#f8e6b8';
    ctx.font = 'bold 58px "Microsoft JhengHei", "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 66);
    const tex = configureTex(c, 1, 1, true);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    cache[key] = tex;
    return tex;
  }

  function setNightEmissiveIntensity(intensity) {
    Object.keys(cache).forEach(k => {
      if (k.startsWith('mat_')) {
        cache[k].emissiveIntensity = intensity;
      }
    });
  }

  return {
    getFacadeMaterial,
    getRoadTexture,
    getTrackTexture,
    getWaterNormalCanvas,
    getTunnelSignTexture,
    setNightEmissiveIntensity
  };
})();
