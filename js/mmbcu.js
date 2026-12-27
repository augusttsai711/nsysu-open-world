/* NSYSU.io - Authentic SYM MMBCU (曼巴 158) GT Sport-Tourer Scooter Model */
window.NSYSU = window.NSYSU || {};

window.NSYSU.mmbcu = (function () {
  const COLORWAYS = [
    { id: 'mambaGreen', name: '曠野綠（經典曼巴）', hex: 0x2c5c46, accent: 0x457d60, sheen: 0x3f8f72 },
    { id: 'pearlWhite', name: '幻光白', hex: 0xdce3e8, accent: 0xf4f7fa, sheen: 0x99b8cc },
    { id: 'obsidianBlack', name: '曼巴黑', hex: 0x20252c, accent: 0x343c47, sheen: 0x4d5b6e },
    { id: 'steelBlue', name: '幻影藍', hex: 0x2d4f6b, accent: 0x44749c, sheen: 0x5ca0cc }
  ];

  const texCache = {};

  function getScalePaintTexture(hex) {
    const key = 'scale_' + hex.toString(16);
    if (texCache[key]) return texCache[key];

    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    const col = '#' + hex.toString(16).padStart(6, '0');
    ctx.fillStyle = col;
    ctx.fillRect(0, 0, 256, 256);

    // Subtle hexagonal snake-scale micro-texture (立體蛇鱗咬花)
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1.2;
    const r = 10;
    for (let y = 0; y < 256 + r; y += r * 1.45) {
      const off = (Math.round(y / (r * 1.45)) % 2 === 0) ? 0 : r;
      for (let x = -r; x < 256 + r; x += r * 2) {
        ctx.beginPath();
        ctx.arc(x + off, y, r * 0.85, Math.PI * 0.12, Math.PI * 0.88);
        ctx.stroke();
        ctx.fillStyle = ((x + y) % 3 === 0) ? 'rgba(0,0,0,0.05)' : 'rgba(180,255,220,0.03)';
        ctx.fill();
      }
    }

    // Subtle diagonal iridescent sheen gradient (保護色科技烤漆)
    const grad = ctx.createLinearGradient(0, 0, 256, 256);
    grad.addColorStop(0, 'rgba(255,255,255,0.08)');
    grad.addColorStop(0.5, 'rgba(0,0,0,0.06)');
    grad.addColorStop(1, 'rgba(130,220,185,0.10)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    texCache[key] = tex;
    return tex;
  }

  function getBellyRibTexture() {
    if (texCache.belly) return texCache.belly;
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#24272c';
    ctx.fillRect(0, 0, 128, 128);
    // Horizontal snake-belly ribbed PP plastic pattern (蛇腹前飾板咬花)
    for (let y = 0; y < 128; y += 8) {
      ctx.fillStyle = 'rgba(255,255,255,0.07)';
      ctx.fillRect(0, y, 128, 2);
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.fillRect(0, y + 4, 128, 3);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    texCache.belly = tex;
    return tex;
  }

  function getDashTexture() {
    if (texCache.dash) return texCache.dash;
    const c = document.createElement('canvas');
    c.width = 256; c.height = 96;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#0c161d';
    ctx.fillRect(0, 0, 256, 96);
    ctx.strokeStyle = '#38d9a9';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, 248, 88);
    ctx.fillStyle = '#7ef9d4';
    ctx.font = 'bold 46px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('MMBCU', 128, 42);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('058 km/h  ●  ECO', 128, 76);
    const tex = new THREE.CanvasTexture(c);
    if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    texCache.dash = tex;
    return tex;
  }

  function getPlateTexture(text = 'NSU-158') {
    const key = 'plate_' + text;
    if (texCache[key]) return texCache[key];
    const c = document.createElement('canvas');
    c.width = 256; c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#f4f6f8';
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = '#1e242c';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 248, 120);
    ctx.fillStyle = '#161b22';
    ctx.font = 'bold 58px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 128, 68);
    const tex = new THREE.CanvasTexture(c);
    if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    texCache[key] = tex;
    return tex;
  }

  function getSideBadgeTexture() {
    if (texCache.badge) return texCache.badge;
    const c = document.createElement('canvas');
    c.width = 256; c.height = 48;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 256, 48);
    ctx.fillStyle = 'rgba(220, 242, 232, 0.9)';
    ctx.font = 'italic bold 34px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MMBCU', 128, 25);
    const tex = new THREE.CanvasTexture(c);
    if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    texCache.badge = tex;
    return tex;
  }

  function buildWheel(radius, width, highDetail) {
    const wg = new THREE.Group();
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x181b1f, roughness: 0.92, metalness: 0.05 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0x2f3640, roughness: 0.32, metalness: 0.72 });
    const tire = new THREE.Mesh(new THREE.TorusGeometry(radius, width * 0.42, 10, highDetail ? 24 : 14), tireMat);
    tire.rotation.y = Math.PI / 2;
    tire.castShadow = true;
    wg.add(tire);

    const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.76, radius * 0.76, width * 0.56, highDetail ? 16 : 10), rimMat);
    rim.rotation.z = Math.PI / 2;
    wg.add(rim);

    // 5 sporty spokes (五輻暗灰輪框)
    if (highDetail) {
      for (let i = 0; i < 5; i++) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(width * 0.58, radius * 1.4, 0.036), rimMat);
        spoke.rotation.x = (i / 5) * Math.PI * 2;
        wg.add(spoke);
      }
      // Hub & brake disc + red sport caliper
      const disc = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, 0.025, 16),
        new THREE.MeshStandardMaterial({ color: 0xbac3cd, roughness: 0.25, metalness: 0.88 })
      );
      disc.rotation.z = Math.PI / 2;
      disc.position.x = 0.065;
      wg.add(disc);
    }
    return wg;
  }

  function createMMBCU(opts = {}) {
    const cw = COLORWAYS.find(c => c.id === opts.colorway) || COLORWAYS[0];
    const high = opts.lod !== 'low';
    const root = new THREE.Group();

    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: getScalePaintTexture(cw.hex),
      roughness: 0.22,
      metalness: 0.65,
      envMapIntensity: 0.95
    });
    const darkPlasticMat = new THREE.MeshStandardMaterial({
      map: getBellyRibTexture(),
      roughness: 0.68,
      metalness: 0.16,
      envMapIntensity: 0.55
    });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x3b424d, roughness: 0.28, metalness: 0.82, envMapIntensity: 1.0 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xdbe2ea, roughness: 0.14, metalness: 0.94, envMapIntensity: 1.25 });
    const seatMat = new THREE.MeshStandardMaterial({ color: 0x1e2126, roughness: 0.65, metalness: 0.08 });
    const drlMat = new THREE.MeshBasicMaterial({ color: 0xdff8ff });
    const hlMat = new THREE.MeshBasicMaterial({ color: 0xfff8df });
    const tailMat = new THREE.MeshStandardMaterial({ color: 0xff2b2b, emissive: 0xd90000, emissiveIntensity: 1.4, roughness: 0.2 });
    const amberMat = new THREE.MeshBasicMaterial({ color: 0xffaa22 });

    // Front & rear 13-inch wheels (forward = -Z)
    const wheelF = buildWheel(0.24, 0.14, high);
    wheelF.position.set(0, 0.28, -0.74);
    root.add(wheelF);

    const wheelR = buildWheel(0.24, 0.15, high);
    wheelR.position.set(0, 0.28, 0.72);
    root.add(wheelR);

    // Front telescopic forks + red brake caliper + sculpted front fender
    for (const sx of [-0.11, 0.11]) {
      const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.66, 8), chromeMat);
      fork.position.set(sx, 0.56, -0.68);
      fork.rotation.x = 0.22;
      root.add(fork);
    }
    const fFender = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.44), bodyMat);
    fFender.position.set(0, 0.52, -0.78);
    fFender.rotation.x = 0.18;
    fFender.castShadow = true;
    root.add(fFender);
    if (high) {
      const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.1), new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.35 }));
      caliper.position.set(0.09, 0.32, -0.60);
      root.add(caliper);
    }

    // Ribbed snake-belly flat footboard (蛇腹踏板) & lower keel
    const footboard = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.68), darkPlasticMat);
    footboard.position.set(0, 0.32, -0.10);
    footboard.castShadow = true;
    root.add(footboard);

    // Sculpted lower side skirts
    for (const sx of [-0.22, 0.22]) {
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.16, 0.88), bodyMat);
      skirt.position.set(sx, 0.34, -0.02);
      skirt.rotation.y = sx > 0 ? -0.05 : 0.05;
      root.add(skirt);
    }

    // Bulky European GT front fairing / apron (圓潤飽滿 GT 車頭)
    const frontCore = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.68, 0.42), bodyMat);
    frontCore.position.set(0, 0.78, -0.58);
    frontCore.rotation.x = 0.28;
    frontCore.castShadow = true;
    root.add(frontCore);

    // Sleek sculpted aerodynamic GT side cheeks (slimmed so DRL viper-eyes & headlight shine proud!)
    const cheekGeo = new THREE.SphereGeometry(0.27, high ? 14 : 8, high ? 10 : 6);
    for (const sx of [-0.17, 0.17]) {
      const cheek = new THREE.Mesh(cheekGeo, bodyMat);
      cheek.scale.set(0.42, 1.08, 1.08);
      cheek.position.set(sx, 0.80, -0.58);
      cheek.castShadow = true;
      root.add(cheek);
    }

    // Inner ribbed leg shield (蛇腹前飾板)
    const legShield = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.56, 0.16), darkPlasticMat);
    legShield.position.set(0, 0.72, -0.40);
    legShield.rotation.x = 0.22;
    root.add(legShield);

    // Front nose snout + central Class-D LED scale headlight + fierce 「蛇眸」DRL eyebrows!
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.34), bodyMat);
    nose.position.set(0, 0.82, -0.84);
    nose.rotation.x = 0.40;
    root.add(nose);

    const headlightMesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.08), hlMat);
    headlightMesh.position.set(0, 0.75, -0.99);
    headlightMesh.rotation.x = 0.24;
    root.add(headlightMesh);

    // Signature glowing 「蛇眸」 LED DRL eyebrows positioned clearly ahead of fairing cheeks!
    for (const side of [-1, 1]) {
      const drl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.048, 0.08), drlMat);
      drl.position.set(side * 0.18, 0.88, -0.95);
      drl.rotation.set(0.15, side * -0.40, side * -0.34);
      root.add(drl);
      const signal = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.036, 0.06), amberMat);
      signal.position.set(side * 0.29, 0.96, -0.78);
      signal.rotation.y = side * -0.48;
      root.add(signal);
    }

    // Smoked sport windshield (微薰黑風鏡) & handlebar cowl
    const handleCowl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.22), darkPlasticMat);
    handleCowl.position.set(0, 1.15, -0.46);
    root.add(handleCowl);
    const screen = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.24, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x111920, transparent: true, opacity: 0.72, roughness: 0.1, metalness: 0.5 })
    );
    screen.position.set(0, 1.24, -0.58);
    screen.rotation.x = -0.42;
    root.add(screen);

    // Digital LCD dashboard + front brake levers & master cylinder reservoirs + bar-end weights!
    if (high) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.20, 0.08), new THREE.MeshBasicMaterial({ map: getDashTexture() }));
      dash.position.set(0, 1.19, -0.34);
      dash.rotation.x = -0.6;
      root.add(dash);
      for (const side of [-1, 1]) {
        const res = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.048, 0.045), darkPlasticMat);
        res.position.set(side * 0.22, 1.155, -0.45);
        root.add(res);
        const lever = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.014, 0.018), chromeMat);
        lever.position.set(side * 0.28, 1.12, -0.50);
        lever.rotation.y = side * -0.18;
        root.add(lever);
        const barEnd = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.045, 8), metalMat);
        barEnd.rotation.z = Math.PI / 2;
        barEnd.position.set(side * 0.39, 1.12, -0.42);
        root.add(barEnd);
      }
    }

    // Steering handlebar group (rotates slightly on turn!)
    const steerGrp = new THREE.Group();
    steerGrp.position.set(0, 1.14, -0.44);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.76, 8), metalMat);
    bar.rotation.z = Math.PI / 2;
    steerGrp.add(bar);
    for (const side of [-1, 1]) {
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.15, 8), seatMat);
      grip.rotation.z = Math.PI / 2;
      grip.position.set(side * 0.34, 0, 0.02);
      steerGrp.add(grip);
      // Angular sport wing mirrors (銳利幾何後照鏡)
      if (high) {
        const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.22, 6), metalMat);
        stalk.position.set(side * 0.24, 0.11, -0.02);
        stalk.rotation.z = side * -0.42;
        steerGrp.add(stalk);
        const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.08, 0.03), darkPlasticMat);
        mirror.position.set(side * 0.32, 0.22, -0.02);
        mirror.rotation.y = side * -0.25;
        steerGrp.add(mirror);
      }
    }
    root.add(steerGrp);

    // Sleek muscular GT rear side body cowls (立體蛇鱗側殼)
    const rearCore = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.44, 0.92), bodyMat);
    rearCore.position.set(0, 0.68, 0.38);
    rearCore.rotation.x = -0.10;
    rearCore.castShadow = true;
    root.add(rearCore);

    const flankGeo = new THREE.SphereGeometry(0.26, high ? 12 : 8, high ? 8 : 6);
    for (const side of [-1, 1]) {
      const flank = new THREE.Mesh(flankGeo, bodyMat);
      flank.scale.set(0.46, 0.78, 1.95);
      flank.position.set(side * 0.22, 0.70, 0.40);
      flank.castShadow = true;
      root.add(flank);

      // MMBCU emblem stripe on rear flank
      if (high) {
        const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.075), new THREE.MeshBasicMaterial({ map: getSideBadgeTexture(), transparent: true }));
        badge.position.set(side * 0.34, 0.74, 0.38);
        badge.rotation.y = side * (Math.PI / 2);
        root.add(badge);
      }
    }

    // Dual-tone stepped GT seat (跑旅寬厚階梯坐墊)
    const seatFront = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.50), seatMat);
    seatFront.position.set(0, 0.84, 0.14);
    seatFront.castShadow = true;
    root.add(seatFront);
    const seatRear = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.42), seatMat);
    seatRear.position.set(0, 0.92, 0.52);
    seatRear.rotation.x = -0.10;
    seatRear.castShadow = true;
    root.add(seatRear);

    // Upswept tail cowl + black rear grab rails
    const tailCowl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.18, 0.36), bodyMat);
    tailCowl.position.set(0, 0.86, 0.86);
    tailCowl.rotation.x = -0.22;
    root.add(tailCowl);
    if (high) {
      for (const side of [-1, 1]) {
        const grab = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, 0.36), metalMat);
        grab.position.set(side * 0.21, 0.95, 0.72);
        grab.rotation.x = -0.18;
        root.add(grab);
      }
    }

    // Signature separated LED 「毒蛇獠牙」 taillights! (分離式獠牙尾燈)
    for (const side of [-1, 1]) {
      const fang = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.17, 0.08), tailMat);
      fang.position.set(side * 0.14, 0.88, 1.00);
      fang.rotation.set(-0.22, 0, side * 0.32);
      root.add(fang);
    }

    // Floating rear mudguard & authentic Taiwan white license plate (NSU-158)
    const mudArm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.32, 0.05), darkPlasticMat);
    mudArm.position.set(0, 0.62, 0.96);
    mudArm.rotation.x = 0.45;
    root.add(mudArm);
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.12), new THREE.MeshBasicMaterial({ map: getPlateTexture(opts.plate || 'NSU-158') }));
    plate.position.set(0, 0.56, 1.05);
    plate.rotation.x = -0.22;
    root.add(plate);

    // Angled black/titanium sport exhaust muffler + silver heat shield on RIGHT side (+X)
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.055, 0.64, 10), darkPlasticMat);
    exhaust.rotation.x = Math.PI / 2 - 0.34;
    exhaust.position.set(0.24, 0.40, 0.68);
    root.add(exhaust);
    if (high) {
      const shield = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.095, 0.44), chromeMat);
      shield.position.set(0.305, 0.42, 0.66);
      shield.rotation.x = -0.34;
      root.add(shield);
      // Visible red mono-shock coil hint
      const shock = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.24, 8), new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.35 }));
      shock.position.set(-0.15, 0.48, 0.58);
      shock.rotation.x = 0.45;
      root.add(shock);
    }

    // Optional real headlight SpotLight beam for night riding
    let headlight = null;
    if (opts.withLight) {
      headlight = new THREE.SpotLight(0xfff1cc, 0, 62, Math.PI / 4.8, 0.48, 1.15);
      headlight.position.set(0, 0.9, -0.96);
      headlight.target.position.set(0, 0.1, -18);
      root.add(headlight);
      root.add(headlight.target);
    }

    return {
      group: root,
      bodyMat,
      tailMat,
      headlight,
      wheelF,
      wheelR,
      steerGrp,
      colorway: cw
    };
  }

  function applyColorway(parts, colorwayId) {
    const cw = COLORWAYS.find(c => c.id === colorwayId) || COLORWAYS[0];
    parts.bodyMat.map = getScalePaintTexture(cw.hex);
    parts.bodyMat.needsUpdate = true;
    parts.colorway = cw;
    return cw;
  }

  return {
    COLORWAYS,
    createMMBCU,
    applyColorway
  };
})();
