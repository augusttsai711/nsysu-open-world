/* NSYSU.io - High-Craft Procedural Canvas Textures (Authentic Red-Brick NSYSU Palette) */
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
    tex.anisotropy = 8;
    if (srgb && THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function buildFacadeSet(opts) {
    const w = 512, h = 512;
    const colC = makeCanvas(w, h);
    const colCtx = colC.getContext('2d');
    const emC = makeCanvas(w, h);
    const emCtx = emC.getContext('2d');

    colCtx.fillStyle = opts.base;
    colCtx.fillRect(0, 0, w, h);
    emCtx.fillStyle = '#000000';
    emCtx.fillRect(0, 0, w, h);

    // Rich brick / terracotta / concrete texture
    if (opts.pattern === 'brick') {
      colCtx.strokeStyle = opts.mortar || 'rgba(232,216,196,0.34)';
      colCtx.lineWidth = 2;
      for (let y = 0; y < h; y += 14) {
        colCtx.beginPath(); colCtx.moveTo(0, y); colCtx.lineTo(w, y); colCtx.stroke();
        const off = (Math.floor(y / 14) % 2 === 0) ? 0 : 20;
        for (let x = off; x < w; x += 40) {
          const rnd = Math.sin(x * 13.3 + y * 7.1);
          colCtx.fillStyle = rnd > 0.3 ? 'rgba(40,12,8,0.10)' : (rnd < -0.3 ? 'rgba(255,210,175,0.08)' : 'rgba(0,0,0,0.02)');
          colCtx.fillRect(x, y, 40, 14);
          colCtx.beginPath(); colCtx.moveTo(x, y); colCtx.lineTo(x, y + 14); colCtx.stroke();
        }
      }
    } else if (opts.pattern === 'terracotta') {
      // Fine architectural ceramic tile courses characteristic of Taiwanese university buildings
      for (let y = 0; y < h; y += 16) {
        colCtx.fillStyle = (y % 32 === 0) ? 'rgba(255,220,195,0.05)' : 'rgba(0,0,0,0.05)';
        colCtx.fillRect(0, y, w, 16);
      }
      colCtx.strokeStyle = 'rgba(240,224,208,0.22)';
      colCtx.lineWidth = 1.2;
      for (let y = 0; y < h; y += 16) {
        colCtx.beginPath(); colCtx.moveTo(0, y); colCtx.lineTo(w, y); colCtx.stroke();
      }
      for (let x = 0; x < w; x += 32) {
        colCtx.beginPath(); colCtx.moveTo(x, 0); colCtx.lineTo(x, h); colCtx.stroke();
      }
    } else if (opts.pattern === 'stripe') {
      for (let y = 0; y < h; y += 128) {
        colCtx.fillStyle = opts.stripeColor || 'rgba(28,96,158,0.34)';
        colCtx.fillRect(0, y, w, 24);
      }
    }

    const rows = opts.rows || 4;
    const cols = opts.cols || 4;
    const cellW = w / cols;
    const cellH = h / rows;

    for (let r = 0; r < rows; r++) {
      const y0 = r * cellH;
      // Exposed concrete floor slab & overhanging sunshade shadow band (NSYSU signature!)
      colCtx.fillStyle = opts.slab || '#dfd7cc';
      colCtx.fillRect(0, y0, w, opts.slabH || 16);
      colCtx.fillStyle = 'rgba(25,18,14,0.24)';
      colCtx.fillRect(0, y0 + (opts.slabH || 16), w, 10);

      // Vertical pilaster columns between bays for architectural depth
      if (opts.pilasters) {
        for (let c = 0; c < cols; c++) {
          colCtx.fillStyle = opts.pilasterColor || opts.slab || '#e0d6c8';
          colCtx.fillRect(c * cellW - 5, y0, 10, cellH);
          colCtx.fillStyle = 'rgba(0,0,0,0.14)';
          colCtx.fillRect(c * cellW + 5, y0, 4, cellH);
        }
      }

      for (let c = 0; c < cols; c++) {
        const padX = opts.ribbon ? 6 : cellW * 0.16;
        const padTop = (opts.slabH || 16) + 14;
        const winW = cellW - padX * 2;
        const winH = cellH * (opts.winH || 0.48);
        const wx = c * cellW + padX;
        const wy = y0 + padTop;

        // Recessed shadow surround
        colCtx.fillStyle = 'rgba(18,14,12,0.32)';
        colCtx.fillRect(wx - 4, wy - 4, winW + 8, winH + 8);
        // Window frame
        colCtx.fillStyle = opts.frame || '#ece7df';
        colCtx.fillRect(wx - 2, wy - 2, winW + 4, winH + 4);

        // Glass gradient reflecting Kaohsiung sea & sunset
        const grad = colCtx.createLinearGradient(wx, wy, wx, wy + winH);
        grad.addColorStop(0, opts.glassTop || '#4a7a9e');
        grad.addColorStop(0.55, opts.glassMid || '#2c5372');
        grad.addColorStop(1, opts.glassBot || '#1b3145');
        colCtx.fillStyle = grad;
        colCtx.fillRect(wx, wy, winW, winH);

        // Crisp diagonal sky reflection sheen
        colCtx.fillStyle = 'rgba(255,244,225,0.16)';
        colCtx.beginPath();
        colCtx.moveTo(wx, wy + winH * 0.30);
        colCtx.lineTo(wx + winW * 0.42, wy);
        colCtx.lineTo(wx + winW * 0.65, wy);
        colCtx.lineTo(wx, wy + winH * 0.68);
        colCtx.closePath();
        colCtx.fill();

        // Multi-pane mullions
        colCtx.fillStyle = opts.frame || '#ece7df';
        colCtx.fillRect(wx + winW * 0.5 - 1.5, wy, 3, winH);
        if (!opts.ribbon) {
          colCtx.fillRect(wx, wy + winH * 0.66, winW, 2.5);
        } else {
          colCtx.fillRect(wx + winW * 0.25 - 1, wy, 2, winH);
          colCtx.fillRect(wx + winW * 0.75 - 1, wy, 2, winH);
        }

        // Window sill ledge
        colCtx.fillStyle = opts.slab || '#dfd7cc';
        colCtx.fillRect(wx - 4, wy + winH + 2, winW + 8, 6);

        // Night emissive windows
        const hVal = Math.abs(Math.sin((r * 31 + c * 17 + opts.seed) * 12.9898) * 43758.5453) % 1;
        if (hVal > (opts.darkRatio || 0.44)) {
          emCtx.fillStyle = hVal > 0.72 ? '#ffd28a' : '#cde8ff';
          emCtx.fillRect(wx + 2, wy + 2, winW - 4, winH - 4);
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
      // Classic NSYSU Administration Bldg & British Consulate deep fired red brick (nsysu-guard palette)
      redBrick: {
        base: '#a9523a', pattern: 'brick', mortar: 'rgba(235,220,200,0.28)',
        slab: '#e4dccd', slabH: 18, pilasters: true, pilasterColor: '#b56149',
        frame: '#e8e0d4', glassTop: '#4c5c6b', glassBot: '#2d3742',
        rows: 4, cols: 4, winH: 0.44, darkRatio: 0.46, seed: 1, roughness: 0.88, metalness: 0.04
      },
      // Authentic NSYSU campus-wide warm terracotta brick + limestone concrete slabs!
      nsysuTerracotta: {
        base: '#b0593f', pattern: 'terracotta',
        slab: '#e4dccd', slabH: 18, pilasters: true, pilasterColor: '#e0d6c6',
        frame: '#ede6db', glassTop: '#4a5a69', glassMid: '#3d4a57', glassBot: '#2a3540',
        rows: 4, cols: 4, winH: 0.42, darkRatio: 0.44, seed: 2, roughness: 0.86, metalness: 0.04
      },
      // 圖資大樓 11F signature crisp limestone pilasters + deep terracotta spandrels + tall slate curtain glass!
      libraryTower: {
        base: '#9c4330', pattern: 'terracotta', ribbon: true,
        slab: '#ece5d9', slabH: 18, pilasters: true, pilasterColor: '#efe9de',
        frame: '#2d3944', glassTop: '#5e7e98', glassMid: '#3a5469', glassBot: '#1f303d',
        rows: 4, cols: 3, winH: 0.56, darkRatio: 0.34, seed: 3, roughness: 0.66, metalness: 0.14
      },
      // 國際研究大樓 pale warm stone + modern ocean-blue horizontal glass curtain wall
      irGlass: {
        base: '#e4ddd2', pattern: 'terracotta', ribbon: true,
        slab: '#d6cfc4', slabH: 16, pilasters: true, pilasterColor: '#ebe5db',
        frame: '#25394a', glassTop: '#5c98bd', glassMid: '#2e6588', glassBot: '#1a3c54',
        rows: 4, cols: 4, winH: 0.58, darkRatio: 0.32, seed: 11, roughness: 0.42, metalness: 0.28
      },
      // 理工長廊（理工學院 / 物理 / 化學 / 生科 / 材料）warm red brick + bold cream concrete corridor slabs!
      engArcade: {
        base: '#a64d36', pattern: 'brick', mortar: 'rgba(238,224,205,0.28)',
        slab: '#ede7dc', slabH: 22, pilasters: true, pilasterColor: '#ebe4d8',
        frame: '#3e3530', glassTop: '#4c6578', glassBot: '#263642',
        rows: 4, cols: 4, winH: 0.46, darkRatio: 0.42, seed: 12, roughness: 0.84, metalness: 0.05
      },
      // 電資大樓 modern light-grey granite stone + sleek dark-tinted ribbon windows
      eecsModern: {
        base: '#cfd4d8', pattern: 'terracotta', ribbon: true,
        slab: '#b4bcc2', slabH: 16, pilasters: true, pilasterColor: '#dce0e3',
        frame: '#242b33', glassTop: '#4a647a', glassMid: '#2b3e4f', glassBot: '#192530',
        rows: 4, cols: 4, winH: 0.54, darkRatio: 0.36, seed: 13, roughness: 0.52, metalness: 0.20
      },
      // 文學院 / 藝術大樓 warm hillside brick & sunlit cream colonnades
      artsBrick: {
        base: '#a9523a', pattern: 'brick', mortar: 'rgba(240,226,210,0.26)',
        slab: '#e4dccd', slabH: 18, pilasters: true, pilasterColor: '#e6ddd0',
        frame: '#4a3d34', glassTop: '#4e6070', glassBot: '#2c3945',
        rows: 4, cols: 4, winH: 0.44, darkRatio: 0.48, seed: 4, roughness: 0.86, metalness: 0.04
      },
      // 海科院 clean marine white & Pacific ocean blue ribbon accents
      marineBlue: {
        base: '#eef2f4', pattern: 'stripe', stripeColor: 'rgba(47,143,152,0.40)', ribbon: true,
        slab: '#3a7f9c', slabH: 14, pilasters: false,
        frame: '#2d4b5e', glassTop: '#569ab3', glassBot: '#2a4d5c',
        rows: 4, cols: 4, winH: 0.44, darkRatio: 0.46, seed: 5, roughness: 0.68, metalness: 0.08
      },
      // 武嶺 / 翠亨 student dormitories warm brick-peach tile (nsysu-guard #c98a68 / #b9654a)
      dormTerracotta: {
        base: '#c98a68', pattern: 'terracotta',
        slab: '#e8dfd3', slabH: 14, pilasters: true, pilasterColor: '#e2d7c7',
        frame: '#594134', glassTop: '#4e5d6b', glassBot: '#2e3842',
        rows: 4, cols: 5, winH: 0.42, darkRatio: 0.34, seed: 6, roughness: 0.86, metalness: 0.04
      },
      // 蔣公行館 / 西子灣沙灘會館 white stucco seaside heritage villa
      historicVilla: {
        base: '#f0e9dc', pattern: 'terracotta',
        slab: '#d2a77d', slabH: 14, pilasters: true, pilasterColor: '#efe7d8',
        frame: '#4c382a', glassTop: '#4c5f6e', glassBot: '#2b3842',
        rows: 2, cols: 4, winH: 0.50, darkRatio: 0.42, seed: 7, roughness: 0.82, metalness: 0.03
      },
      modernGlass: {
        base: '#d8dde3', pattern: 'terracotta', ribbon: true,
        slab: '#a6503c', slabH: 14, pilasters: false,
        frame: '#323f4d', glassTop: '#5d95bf', glassBot: '#214059',
        rows: 4, cols: 4, winH: 0.56, darkRatio: 0.36, seed: 8, roughness: 0.38, metalness: 0.28
      },
      gymWall: {
        base: '#cfd4d8', pattern: 'stripe', stripeColor: 'rgba(155,70,55,0.28)',
        slab: '#a84d3c', slabH: 14,
        frame: '#3c4652', glassTop: '#6c92ad', glassBot: '#30495e',
        rows: 2, cols: 6, winH: 0.32, darkRatio: 0.52, seed: 9, roughness: 0.72, metalness: 0.12
      },
      containerBase: {
        base: '#2b7a9b', pattern: 'stripe', stripeColor: 'rgba(255,255,255,0.18)',
        slab: '#e08e3a', slabH: 10,
        frame: '#1f2933', glassTop: '#8bc3d9', glassBot: '#3c6e85',
        rows: 2, cols: 4, winH: 0.44, darkRatio: 0.5, seed: 10, roughness: 0.55, metalness: 0.35
      }
    };

    const p = presets[styleName] || presets.nsysuTerracotta;
    const set = buildFacadeSet(p);
    // Clean realistic meter scale: ~14-16m wide & 14m tall per 4-floor tile
    set.map.repeat.set(0.068, 0.072);
    set.emissiveMap.repeat.set(0.068, 0.072);

    const mat = new THREE.MeshStandardMaterial({
      map: set.map,
      emissive: new THREE.Color(0xffdfa8),
      emissiveMap: set.emissiveMap,
      emissiveIntensity: 0.10,
      roughness: p.roughness,
      metalness: p.metalness
    });
    cache[key] = mat;
    return mat;
  }

  function getTerrainDetailTexture() {
    if (cache.terrainDetail) return cache.terrainDetail;
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#efefef';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4200; i++) {
      const shade = Math.random() > 0.5 ? 255 : 180;
      ctx.fillStyle = `rgba(${shade},${shade},${shade},0.16)`;
      const s = 1 + Math.random() * 3;
      ctx.fillRect(Math.random() * 256, Math.random() * 256, s, s);
    }
    const tex = configureTex(c, 55, 72, false);
    cache.terrainDetail = tex;
    return tex;
  }

  function getRedBrickPlazaTexture() {
    if (cache.redBrickPlaza) return cache.redBrickPlaza;
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#b66953';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(235,220,204,0.45)';
    ctx.lineWidth = 2;
    for (let y = 0; y < 256; y += 16) {
      const off = (Math.floor(y / 16) % 2) * 16;
      for (let x = -16; x < 256; x += 32) {
        const v = (Math.sin(x * 7.7 + y * 3.1) > 0) ? 'rgba(255,215,185,0.08)' : 'rgba(60,15,10,0.08)';
        ctx.fillStyle = v;
        ctx.fillRect(x + off, y, 32, 16);
        ctx.strokeRect(x + off, y, 32, 16);
      }
    }
    const tex = configureTex(c, 8, 8, true);
    cache.redBrickPlaza = tex;
    return tex;
  }

  function getRoadTexture(kind) {
    const key = 'road_' + kind;
    if (cache[key]) return cache[key];
    const c = makeCanvas(512, 512);
    const ctx = c.getContext('2d');

    if (kind === 'asphalt_clean') {
      // nsysu-guard warm slate-charcoal asphalt with subtle fine mineral aggregate
      ctx.fillStyle = '#4d4953';
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 16; i++) {
        const px = Math.random() * 512, py = Math.random() * 512, r = 38 + Math.random() * 68;
        const g = ctx.createRadialGradient(px, py, 2, px, py, r);
        const col = Math.random() > 0.5 ? 'rgba(255,248,238,0.028)' : 'rgba(20,16,24,0.042)';
        g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        for (const ox of [-512, 0, 512]) {
          for (const oy of [-512, 0, 512]) {
            ctx.beginPath(); ctx.arc(px + ox, py + oy, r, 0, Math.PI * 2); ctx.fill();
          }
        }
      }
      for (let i = 0; i < 8200; i++) {
        const bright = Math.random() > 0.48;
        ctx.fillStyle = bright ? 'rgba(235,228,220,0.048)' : 'rgba(24,20,28,0.085)';
        const s = Math.random() > 0.85 ? 2 : 1.5;
        ctx.fillRect(Math.random() * 512, Math.random() * 512, s, s);
      }
    } else if (kind === 'curb_flat') {
      ctx.fillStyle = '#c9bfb2';
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 3800; i++) {
        ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,250,242,0.07)' : 'rgba(60,52,44,0.07)';
        ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
      }
    } else if (kind === 'centerline_dash') {
      ctx.clearRect(0, 0, 512, 512);
      ctx.fillStyle = 'rgba(240, 169, 58, 0.98)';
      ctx.fillRect(216, 40, 80, 190);
      ctx.fillRect(216, 300, 80, 190);
    } else if (kind === 'asphalt' || kind === 'asphalt_main') {
      // Dark aggregate asphalt with subtle tire-wear tracks
      ctx.fillStyle = '#33373d';
      ctx.fillRect(0, 0, 512, 512);
      // Tire tracks
      ctx.fillStyle = 'rgba(18, 20, 24, 0.24)';
      ctx.fillRect(108, 0, 68, 512);
      ctx.fillRect(336, 0, 68, 512);
      // Fine mineral aggregate speckle
      for (let i = 0; i < 6500; i++) {
        const bright = Math.random() > 0.45;
        ctx.fillStyle = bright ? 'rgba(220,225,232,0.06)' : 'rgba(10,12,15,0.12)';
        const s = Math.random() > 0.8 ? 3 : 2;
        ctx.fillRect(Math.random() * 512, Math.random() * 512, s, s);
      }
      // Subtle manhole cover hint
      ctx.strokeStyle = 'rgba(20,22,26,0.45)';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(385, 290, 22, 0, Math.PI * 2); ctx.stroke();
      // Crisp solid white shoulder edge lines (邊線)
      ctx.fillStyle = 'rgba(244, 242, 236, 0.90)';
      ctx.fillRect(18, 0, 12, 512);
      ctx.fillRect(482, 0, 12, 512);
      // Taiwanese dashed yellow center line (黃虛線)
      ctx.fillStyle = 'rgba(245, 198, 56, 0.94)';
      ctx.fillRect(250, 28, 12, 180);
      ctx.fillRect(250, 284, 12, 180);
    } else if (kind === 'asphalt_local') {
      ctx.fillStyle = '#383d44';
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 5200; i++) {
        ctx.fillStyle = Math.random() > 0.48 ? 'rgba(215,220,226,0.055)' : 'rgba(10,12,15,0.11)';
        ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
      }
      // Authentic Taiwanese campus lane: thin white edge + red no-parking stripe (紅線)
      ctx.fillStyle = 'rgba(238, 236, 230, 0.72)';
      ctx.fillRect(24, 0, 8, 512);
      ctx.fillRect(480, 0, 8, 512);
      ctx.fillStyle = 'rgba(212, 58, 52, 0.85)';
      ctx.fillRect(6, 0, 10, 512);
      ctx.fillRect(496, 0, 10, 512);
    } else if (kind === 'asphalt_junction') {
      ctx.fillStyle = '#343940';
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 5600; i++) {
        ctx.fillStyle = Math.random() > 0.48 ? 'rgba(220,224,230,0.055)' : 'rgba(8,10,12,0.12)';
        ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
      }
    } else if (kind === 'paver') {
      // Crisp NSYSU red-brick walkway with warm limestone edge trim (nsysu-guard #b5674d / #e4dccd)
      ctx.fillStyle = '#e4dccd';
      ctx.fillRect(0, 0, 512, 512);
      ctx.fillStyle = '#b5674d';
      ctx.fillRect(36, 0, 440, 512);
      ctx.strokeStyle = 'rgba(238, 224, 206, 0.45)';
      ctx.lineWidth = 3;
      for (let y = 0; y < 512; y += 32) {
        const off = (Math.floor(y / 32) % 2) * 32;
        for (let x = 36; x < 476; x += 64) {
          const rx = Math.max(36, x - (off ? 32 : 0));
          const rw = Math.min(476 - rx, 64);
          ctx.fillStyle = Math.sin(x * 7 + y * 3) > 0 ? 'rgba(255,215,180,0.08)' : 'rgba(55,15,10,0.09)';
          ctx.fillRect(rx, y, rw, 32);
          ctx.strokeRect(rx, y, rw, 32);
        }
      }
      // Stone border joint lines
      ctx.strokeStyle = 'rgba(90,82,72,0.45)';
      ctx.lineWidth = 3;
      for (let y = 0; y < 512; y += 64) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(36, y); ctx.moveTo(476, y); ctx.lineTo(512, y); ctx.stroke();
      }
    } else if (kind === 'trail') {
      // Shoushan wooden boardwalk planks & dark rail cleats
      ctx.fillStyle = '#73563a';
      ctx.fillRect(0, 0, 512, 512);
      for (let y = 0; y < 512; y += 32) {
        const shade = Math.sin(y * 1.7) * 14;
        ctx.fillStyle = `rgb(${Math.round(122 + shade)}, ${Math.round(90 + shade * 0.7)}, ${Math.round(58 + shade * 0.5)})`;
        ctx.fillRect(24, y + 2, 464, 28);
        ctx.fillStyle = 'rgba(30,18,10,0.55)';
        ctx.fillRect(24, y, 464, 3);
      }
      // Edge timber beams
      ctx.fillStyle = '#4e3925';
      ctx.fillRect(0, 0, 26, 512);
      ctx.fillRect(486, 0, 26, 512);
    } else if (kind === 'curb') {
      ctx.fillStyle = '#bbb6ad';
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 2000; i++) {
        ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(40,38,34,0.10)';
        ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 3);
      }
      ctx.strokeStyle = 'rgba(70,66,60,0.45)';
      ctx.lineWidth = 4;
      for (let y = 0; y < 512; y += 64) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
      }
    } else if (kind === 'retaining') {
      ctx.fillStyle = '#8b867d';
      ctx.fillRect(0, 0, 512, 512);
      // Weathered stone/concrete masonry courses for hillside road embankments
      ctx.strokeStyle = 'rgba(42,38,34,0.42)';
      ctx.lineWidth = 4;
      for (let y = 0; y < 512; y += 64) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
        const off = (Math.floor(y / 64) % 2) * 64;
        for (let x = off; x < 512; x += 128) {
          ctx.fillStyle = Math.sin(x * 3.1 + y * 5.7) > 0 ? 'rgba(255,250,240,0.06)' : 'rgba(20,18,15,0.10)';
          ctx.fillRect(x, y, 128, 64);
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 64); ctx.stroke();
        }
      }
    } else if (kind === 'crosswalk') {
      ctx.clearRect(0, 0, 512, 512);
      ctx.fillStyle = 'rgba(246, 246, 242, 0.92)';
      for (let x = 22; x < 490; x += 68) {
        ctx.fillRect(x, 24, 42, 464);
      }
    } else if (kind === 'roundabout') {
      // nsysu-guard authentic ringPaint roundabout: warm slate asphalt + radial white apron + yellow disc + CCW arrows + 往校區/往柴山/往市區!
      ctx.fillStyle = '#4a4650';
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 6500; i++) {
        ctx.fillStyle = Math.random() > 0.48 ? 'rgba(235,230,220,0.045)' : 'rgba(20,18,24,0.08)';
        ctx.fillRect(Math.random() * 512, Math.random() * 512, 1.8, 1.8);
      }
      const cx = 256, cy = 256;
      const W = '#f3f1ea', Y = '#f0a93a';
      // Outer solid white ring border
      ctx.strokeStyle = W;
      ctx.lineWidth = 8;
      ctx.beginPath(); ctx.arc(cx, cy, 244, 0, Math.PI * 2); ctx.stroke();

      // Radial white zebra-apron stripes (r = 198..244)
      ctx.strokeStyle = 'rgba(243, 241, 234, 0.72)';
      ctx.lineWidth = 5;
      for (let i = 0; i < 48; i++) {
        const a = (i / 48) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 198, cy + Math.sin(a) * 198);
        ctx.lineTo(cx + Math.cos(a) * 242, cy + Math.sin(a) * 242);
        ctx.stroke();
      }
      // Subtle red outer curb accent ring (nsysu-guard #c83a4a)
      ctx.strokeStyle = 'rgba(200, 58, 74, 0.85)';
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(cx, cy, 249, 0, Math.PI * 2); ctx.stroke();

      // Inner white ring & road surface before hatched center
      ctx.strokeStyle = W;
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(cx, cy, 198, 0, Math.PI * 2); ctx.stroke();

      // 4 crisp white strictly counter-clockwise directional lane arrows (逆時針: 南->東->北->西)
      ctx.fillStyle = W;
      ctx.strokeStyle = W;
      ctx.lineWidth = 9;
      for (let k = 0; k < 4; k++) {
        const aStart = k * Math.PI * 0.5 + 0.56;
        const aEnd = k * Math.PI * 0.5 - 0.04;
        ctx.beginPath();
        ctx.arc(cx, cy, 166, aStart, aEnd, true);
        ctx.stroke();
        const ax = cx + Math.cos(aEnd) * 166;
        const ay = cy + Math.sin(aEnd) * 166;
        const tx = Math.sin(aEnd), ty = -Math.cos(aEnd);
        const nx = -ty, ny = tx;
        ctx.beginPath();
        ctx.moveTo(ax + tx * 20, ay + ty * 20);
        ctx.lineTo(ax - tx * 6 + nx * 14, ay - ty * 6 + ny * 14);
        ctx.lineTo(ax - tx * 6 - nx * 14, ay - ty * 6 - ny * 14);
        ctx.closePath();
        ctx.fill();
      }

      // Painted Taiwanese directional road lettering (往校區 / 往柴山 / 往市區)
      ctx.fillStyle = 'rgba(243, 241, 234, 0.94)';
      ctx.font = 'bold 20px "Microsoft JhengHei", "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const drawArcWord = (word, angle, rad) => {
        ctx.save();
        ctx.translate(cx + Math.cos(angle) * rad, cy + Math.sin(angle) * rad);
        ctx.rotate(angle + Math.PI * 0.5);
        ctx.fillText(word, 0, 0);
        ctx.restore();
      };
      drawArcWord('往校區', 0.32, 220);
      drawArcWord('往柴山', -2.35, 220);
      drawArcWord('往市區', 1.80, 220);

      // Inner counter-clockwise angled yellow/white channelization stripes (槽化線, r = 90..136)
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, 136, 0, Math.PI * 2);
      ctx.arc(cx, cy, 90, 0, Math.PI * 2, true);
      ctx.clip();
      ctx.fillStyle = '#4a4650';
      ctx.fillRect(0, 0, 512, 512);
      for (let m = 0; m < 24; m++) {
        ctx.strokeStyle = (m % 2 === 0) ? Y : W;
        ctx.lineWidth = 7;
        const ang = (m / 24) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * 90, cy + Math.sin(ang) * 90);
        ctx.lineTo(cx + Math.cos(ang - 0.34) * 135, cy + Math.sin(ang - 0.34) * 135);
        ctx.stroke();
      }
      ctx.restore();

      // Solid white rings + iconic nsysu-guard warm yellow center disc (#f2c04a)
      ctx.fillStyle = '#f2c04a';
      ctx.beginPath(); ctx.arc(cx, cy, 90, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = W;
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(cx, cy, 136, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, 90, 0, Math.PI * 2); ctx.stroke();
    } else {
      ctx.fillStyle = '#8b6f4e';
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 1200; i++) {
        ctx.fillStyle = Math.random() > 0.5 ? 'rgba(220,190,140,0.12)' : 'rgba(50,35,20,0.14)';
        ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 4);
      }
    }

    const tex = configureTex(c, 1, 1, true);
    if (kind === 'crosswalk' || kind === 'roundabout') {
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
    } else if (kind === 'centerline_dash') {
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.RepeatWrapping;
    }
    cache[key] = tex;
    return tex;
  }

  function getTrackTexture() {
    if (cache.track) return cache.track;
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#a84436';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1200; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,210,190,0.06)' : 'rgba(60,10,10,0.07)';
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, 236, 236);
    ctx.fillStyle = '#387d3f';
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

  function getBuildingSignTexture(zhName, enName = '') {
    const key = 'bsign_' + zhName;
    if (cache[key]) return cache[key];
    const c = makeCanvas(512, 140);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#241a15';
    ctx.fillRect(0, 0, 512, 140);
    ctx.strokeStyle = '#e0b76e';
    ctx.lineWidth = 7;
    ctx.strokeRect(8, 8, 496, 124);
    ctx.fillStyle = '#fce5b3';
    ctx.font = 'bold 50px "Microsoft JhengHei", "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(zhName, 256, enName ? 56 : 72);
    if (enName) {
      ctx.fillStyle = '#e8d8bd';
      ctx.font = 'bold 20px "Segoe UI", Arial, sans-serif';
      ctx.fillText(enName, 256, 102);
    }
    const tex = configureTex(c, 1, 1, true);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    cache[key] = tex;
    return tex;
  }

  function getKeepRightRoundaboutSignTexture() {
    if (cache.rbSignTex) return cache.rbSignTex;
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 256, 256);
    ctx.fillStyle = '#1557a8';
    ctx.beginPath(); ctx.arc(128, 128, 122, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.arc(128, 128, 110, 0, Math.PI * 2); ctx.stroke();
    // 3 bold white counter-clockwise circulation arrows (遵行方向 ↺)
    ctx.strokeStyle = '#ffffff';
    ctx.fillStyle = '#ffffff';
    ctx.lineWidth = 15;
    for (let k = 0; k < 3; k++) {
      const aStart = -Math.PI * 0.5 + k * (Math.PI * 2 / 3) + 1.2;
      const aEnd = -Math.PI * 0.5 + k * (Math.PI * 2 / 3) + 0.15;
      ctx.beginPath();
      ctx.arc(128, 128, 62, aStart, aEnd, true);
      ctx.stroke();
      const ax = 128 + Math.cos(aEnd) * 62;
      const ay = 128 + Math.sin(aEnd) * 62;
      const tx = Math.sin(aEnd);
      const ty = -Math.cos(aEnd);
      const nx = -ty, ny = tx;
      ctx.beginPath();
      ctx.moveTo(ax + tx * 24, ay + ty * 24);
      ctx.lineTo(ax - tx * 10 + nx * 18, ay - ty * 10 + ny * 18);
      ctx.lineTo(ax - tx * 10 - nx * 18, ay - ty * 10 - ny * 18);
      ctx.closePath();
      ctx.fill();
    }
    const tex = configureTex(c, 1, 1, true);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    cache.rbSignTex = tex;
    return tex;
  }

  function getParkingLotTexture(cols = 24, rows = 2, isCar = false) {
    const key = `pk_${cols}_${rows}_${isCar ? 1 : 0}`;
    if (cache[key]) return cache[key];
    const W = 1024, H = 512;
    const c = makeCanvas(W, H);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#2d3239';
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 14000; i++) {
      ctx.fillStyle = Math.random() > 0.48 ? 'rgba(225,230,236,0.055)' : 'rgba(10,12,15,0.12)';
      ctx.fillRect(Math.random() * W, Math.random() * H, 2, 2);
    }
    ctx.strokeStyle = 'rgba(244, 242, 236, 0.90)';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, W - 16, H - 16);

    const padX = 20;
    const usableW = W - padX * 2;
    const cellW = usableW / Math.max(1, cols);
    const lineW = isCar ? 5 : Math.max(2, Math.min(4, cellW * 0.1));

    function drawStallRow(yTop, depth, stopsAtTop) {
      ctx.strokeStyle = 'rgba(246, 246, 240, 0.92)';
      ctx.lineWidth = lineW;
      for (let i = 0; i <= cols; i++) {
        const sx = padX + i * cellW;
        ctx.beginPath();
        ctx.moveTo(sx, yTop);
        ctx.lineTo(sx, yTop + depth);
        ctx.stroke();
      }
      ctx.beginPath();
      const baseY = stopsAtTop ? yTop : yTop + depth;
      ctx.moveTo(padX, baseY);
      ctx.lineTo(W - padX, baseY);
      ctx.stroke();
      ctx.fillStyle = 'rgba(236, 188, 56, 0.85)';
      const barY = stopsAtTop ? yTop + 10 : yTop + depth - 16;
      for (let i = 0; i < cols; i++) {
        ctx.fillRect(padX + i * cellW + cellW * 0.2, barY, cellW * 0.6, 5);
      }
    }

    function drawAisleArrow(ax, ay, dir) {
      ctx.fillStyle = 'rgba(244, 242, 236, 0.62)';
      ctx.beginPath();
      ctx.moveTo(ax + dir * 28, ay);
      ctx.lineTo(ax - dir * 8, ay - 14);
      ctx.lineTo(ax - dir * 2, ay - 5);
      ctx.lineTo(ax - dir * 28, ay - 5);
      ctx.lineTo(ax - dir * 28, ay + 5);
      ctx.lineTo(ax - dir * 2, ay + 5);
      ctx.lineTo(ax - dir * 8, ay + 14);
      ctx.closePath();
      ctx.fill();
    }

    if (rows >= 4) {
      // Authentic large NSYSU 4-row double-island compound (dual ride-through aisles!)
      drawStallRow(16, 78, true);
      drawStallRow(178, 78, false);
      drawStallRow(256, 78, true);
      drawStallRow(418, 78, false);
      // Solid spine separating center double island
      ctx.strokeStyle = 'rgba(246, 246, 240, 0.96)';
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(padX, 256); ctx.lineTo(W - padX, 256); ctx.stroke();
      // Dashed guide lines & arrows in both aisles
      ctx.save();
      ctx.setLineDash([28, 22]);
      ctx.strokeStyle = 'rgba(244, 242, 236, 0.42)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(32, 136); ctx.lineTo(W - 32, 136); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(32, 376); ctx.lineTo(W - 32, 376); ctx.stroke();
      ctx.restore();
      drawAisleArrow(W * 0.28, 136, 1);
      drawAisleArrow(W * 0.72, 136, 1);
      drawAisleArrow(W * 0.28, 376, -1);
      drawAisleArrow(W * 0.72, 376, -1);
    } else if (rows >= 2) {
      drawStallRow(18, 148, true);
      drawStallRow(346, 148, false);
      ctx.save();
      ctx.setLineDash([28, 22]);
      ctx.strokeStyle = 'rgba(244, 242, 236, 0.45)';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(32, 256); ctx.lineTo(W - 32, 256); ctx.stroke();
      ctx.restore();
      drawAisleArrow(W * 0.30, 256, 1);
      drawAisleArrow(W * 0.70, 256, -1);
    } else {
      drawStallRow(26, isCar ? 380 : 320, true);
    }

    const tex = configureTex(c, 1, 1, true);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.anisotropy = 8;
    cache[key] = tex;
    return tex;
  }

  function getVehiclePlateAndBadgeTexture(plateText = 'AUD-4020', leftBadge = '', rightBadge = '') {
    const key = `vplate_${plateText}_${leftBadge}_${rightBadge}`;
    if (cache[key]) return cache[key];
    const c = makeCanvas(256, 128);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#f6f8fa';
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = '#181d24';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 248, 120);
    ctx.fillStyle = '#12161c';
    ctx.font = 'bold 54px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(plateText, 128, (leftBadge || rightBadge) ? 54 : 68);
    if (leftBadge || rightBadge) {
      ctx.fillStyle = '#3c4654';
      ctx.font = 'bold 20px "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'left';
      if (leftBadge) ctx.fillText(leftBadge, 18, 102);
      ctx.textAlign = 'right';
      if (rightBadge) ctx.fillText(rightBadge, 238, 102);
    }
    const tex = configureTex(c, 1, 1, true);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    cache[key] = tex;
    return tex;
  }

  function getParkingSignTexture(code, title, sub = '國立中山大學 · 機車停車場') {
    const key = 'psign_' + code + '_' + title;
    if (cache[key]) return cache[key];
    const c = makeCanvas(512, 192);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#f8f9fb';
    ctx.fillRect(0, 0, 512, 192);
    ctx.fillStyle = '#1456a0';
    ctx.fillRect(0, 0, 148, 192);
    ctx.fillRect(148, 0, 364, 54);
    ctx.strokeStyle = '#1456a0';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 502, 182);
    // Big white P badge
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 116px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('P', 74, 96);
    // Code pill
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 30px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(code, 168, 30);
    ctx.fillStyle = '#e5eef8';
    ctx.font = 'bold 20px "Microsoft JhengHei", "Noto Sans TC", sans-serif';
    ctx.fillText(sub, 250, 30);
    // Title
    ctx.fillStyle = '#142235';
    ctx.font = 'bold 36px "Microsoft JhengHei", "Noto Sans TC", sans-serif';
    ctx.fillText(title, 168, 108);
    // Small footer
    ctx.fillStyle = '#4e5d73';
    ctx.font = 'bold 20px "Microsoft JhengHei", "Noto Sans TC", sans-serif';
    ctx.fillText('按 [F] / [E] 即可騎走任一車輛', 168, 156);
    const tex = configureTex(c, 1, 1, true);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    cache[key] = tex;
    return tex;
  }

  function getLouisaSignTexture() {
    if (cache.louisaSign) return cache.louisaSign;
    const c = makeCanvas(512, 160);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#2b1810';
    ctx.fillRect(0, 0, 512, 160);
    ctx.strokeStyle = '#e87a1e';
    ctx.lineWidth = 10;
    ctx.strokeRect(6, 6, 500, 148);
    // Warm orange Louisa circular coffee medallion
    ctx.fillStyle = '#e87a1e';
    ctx.beginPath(); ctx.arc(82, 80, 50, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff3e4';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(82, 80, 40, 0, Math.PI * 2); ctx.stroke();
    // Stylized coffee cup silhouette
    ctx.fillStyle = '#fff8f0';
    ctx.fillRect(62, 68, 34, 28);
    ctx.strokeStyle = '#fff8f0';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(96, 82, 9, -Math.PI * 0.5, Math.PI * 0.5); ctx.stroke();
    ctx.fillRect(58, 98, 42, 5);
    // Brand typography
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 46px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('LOUISA COFFEE', 148, 62);
    ctx.fillStyle = '#ffb366';
    ctx.font = 'bold 24px "Microsoft JhengHei", "Noto Sans TC", sans-serif';
    ctx.fillText('路易莎咖啡 · 西子灣蔣公行館門市', 150, 114);
    const tex = configureTex(c, 1, 1, true);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    cache.louisaSign = tex;
    return tex;
  }

  // nsysu-guard iconic painted ocean-mural staircase texture (海工館彩繪階梯!)
  function getSeaMuralTexture() {
    if (cache.seaMural) return cache.seaMural;
    const c = makeCanvas(1024, 512);
    const ctx = c.getContext('2d');
    const G = ctx.createLinearGradient(0, 512, 0, 0);
    G.addColorStop(0, '#0e2f6e');
    G.addColorStop(0.35, '#1c62ad');
    G.addColorStop(0.7, '#4fb0d6');
    G.addColorStop(1, '#c9eef2');
    ctx.fillStyle = G;
    ctx.fillRect(0, 0, 1024, 512);
    ctx.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      ctx.strokeStyle = i % 2 ? 'rgba(255,255,255,0.67)' : 'rgba(159,220,240,0.67)';
      ctx.lineWidth = 9 + (i % 3) * 5;
      ctx.beginPath();
      const y = 40 + i * 54;
      ctx.moveTo(-20, y);
      for (let x = 0; x < 1100; x += 180) {
        ctx.bezierCurveTo(x + 50, y - 46, x + 110, y + 46, x + 180, y + (i % 2 ? 8 : -8));
      }
      ctx.stroke();
    }
    const fish = (x, y, s, col, d = 1) => {
      ctx.save(); ctx.translate(x, y); ctx.scale(s * d, s);
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.ellipse(0, 0, 34, 17, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(-56, -20); ctx.lineTo(-50, 0); ctx.lineTo(-56, 20); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(18, -4, 5, 0, 7); ctx.fill();
      ctx.restore();
    };
    ctx.save(); ctx.translate(330, 300); ctx.fillStyle = '#f4fbff';
    ctx.beginPath(); ctx.moveTo(-190, 0);
    ctx.bezierCurveTo(-120, -120, 90, -120, 170, -10);
    ctx.bezierCurveTo(200, 10, 250, -10, 262, -62);
    ctx.bezierCurveTo(300, -40, 330, -50, 340, -74);
    ctx.bezierCurveTo(345, 0, 270, 50, 190, 60);
    ctx.bezierCurveTo(60, 110, -150, 90, -190, 0); ctx.fill();
    ctx.fillStyle = '#12408a'; ctx.beginPath(); ctx.arc(-120, -8, 9, 0, 7); ctx.fill();
    ctx.restore();
    for (const [x, y, s, k, d] of [[760, 170, 1.1, '#f2b84b', 1], [850, 220, 0.9, '#f2b84b', 1], [720, 240, 0.8, '#ef7f6a', 1], [900, 400, 1.3, '#ffffff', -1], [650, 430, 0.9, '#9fe0e6', -1], [120, 130, 0.9, '#ef7f6a', 1], [210, 90, 0.7, '#f2b84b', 1]]) {
      fish(x, y, s, k, d);
    }
    ctx.save(); ctx.translate(830, 320); ctx.fillStyle = '#3d9a86';
    ctx.beginPath(); ctx.ellipse(0, 0, 60, 44, 0, 0, 7); ctx.fill();
    for (const [x, y, r] of [[66, -4, 18], [38, -46, 16], [38, 46, 16], [-46, -36, 13], [-46, 36, 13]]) {
      ctx.beginPath(); ctx.ellipse(x, y, r * 1.3, r * 0.8, y / 50, 0, 7); ctx.fill();
    }
    ctx.restore();
    const tex = configureTex(c, 1, 1, true);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    cache.seaMural = tex;
    return tex;
  }

  // Crisp 2-digit glowing Taiwanese traffic light countdown LED texture (cached!)
  function getTrafficCountdownTexture(num, colorHex = '#38ff6e') {
    const val = Math.max(0, Math.min(99, Math.round(num)));
    const key = `tlcd_${val}_${colorHex}`;
    if (cache[key]) return cache[key];
    const c = makeCanvas(128, 128);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#111417';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#343b42';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 120, 120);
    ctx.fillStyle = colorHex;
    ctx.font = 'bold 78px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(val).padStart(2, '0'), 64, 68);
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
    getTerrainDetailTexture,
    getRedBrickPlazaTexture,
    getRoadTexture,
    getTrackTexture,
    getWaterNormalCanvas,
    getTunnelSignTexture,
    getBuildingSignTexture,
    getKeepRightRoundaboutSignTexture,
    getParkingLotTexture,
    getParkingSignTexture,
    getVehiclePlateAndBadgeTexture,
    getLouisaSignTexture,
    getSeaMuralTexture,
    getTrafficCountdownTexture,
    setNightEmissiveIntensity
  };
})();
