/* NSYSU.io - Showroom-Realistic 1:1 Sculpted Vehicles, Audi A6 Sedan 40 TFSI 2.0L & True-Scale Campus Parking Complexes */
window.NSYSU = window.NSYSU || {};

window.NSYSU.vehicles = (function () {
  // 11 authentic Taiwanese campus & enthusiast vehicles
  const MODELS = {
    audi_a6: {
      id: 'audi_a6', name: 'Audi A6 Sedan 40 TFSI 2.0L', short: 'Audi A6 40TFSI', kind: 'car',
      maxSpd: 30.0, sprintSpd: 40.5, accel: 9.8, turnRate: 2.25, colRadius: 1.48,
      platePrefix: 'AUD', isLuxury: true, wheelRad: 0.355, wheelBase: 1.46,
      colors: [
        { name: '天雲灰 Daytona Gray', hex: 0x4b525c },
        { name: '冰川白 Glacier White', hex: 0xf2f5f9 },
        { name: '傳奇黑 Mythos Black', hex: 0x16191f },
        { name: '星際藍 Firmament Blue', hex: 0x183052 },
        { name: '進取紅 Tango Red', hex: 0xa81822 }
      ]
    },
    mmbcu: {
      id: 'mmbcu', name: 'SYM MMBCU 曼巴 158', short: '曼巴158', kind: 'scooter',
      maxSpd: 21.5, sprintSpd: 28.5, accel: 8.2, turnRate: 2.8, colRadius: 0.9,
      platePrefix: 'NSU', wheelRad: 0.24,
      colors: [
        { name: '曠野綠', hex: 0x2c5c46 },
        { name: '幻光白', hex: 0xdce3e8 },
        { name: '曼巴黑', hex: 0x20252c },
        { name: '幻影藍', hex: 0x2d4f6b }
      ]
    },
    jetsl: {
      id: 'jetsl', name: 'SYM JET SL+ 158', short: 'JET SL+', kind: 'scooter',
      maxSpd: 22.8, sprintSpd: 30.2, accel: 9.2, turnRate: 3.1, colRadius: 0.88,
      platePrefix: 'MJP', wheelRad: 0.23,
      colors: [
        { name: '賽道藍', hex: 0x1d5cb8 },
        { name: '消光黑', hex: 0x22252b },
        { name: '極致白', hex: 0xeef2f5 },
        { name: '消光灰', hex: 0x626b75 }
      ]
    },
    cygnus: {
      id: 'cygnus', name: 'YAMAHA 六代勁戰 125', short: '六代勁戰', kind: 'scooter',
      maxSpd: 20.5, sprintSpd: 26.8, accel: 8.0, turnRate: 2.95, colRadius: 0.88,
      platePrefix: 'NUC', wheelRad: 0.23,
      colors: [
        { name: '競賽藍', hex: 0x164a9b },
        { name: '疾風白', hex: 0xf0f2f4 },
        { name: '闇夜黑', hex: 0x1f2228 },
        { name: '水泥灰', hex: 0x80878f }
      ]
    },
    drg: {
      id: 'drg', name: 'SYM DRGBT 158 龍', short: 'DRGBT', kind: 'scooter',
      maxSpd: 23.2, sprintSpd: 31.0, accel: 9.5, turnRate: 3.0, colRadius: 0.9,
      platePrefix: 'DRG', wheelRad: 0.24,
      colors: [
        { name: '疾光藍', hex: 0x1e7ea8 },
        { name: '消光綠', hex: 0x2c4f44 },
        { name: '闇黑', hex: 0x1d2026 },
        { name: '幻白', hex: 0xe6ebee }
      ]
    },
    gogoro: {
      id: 'gogoro', name: 'Gogoro 2 Delight', short: 'Gogoro 2', kind: 'scooter',
      isElectric: true,
      maxSpd: 19.2, sprintSpd: 24.8, accel: 8.8, turnRate: 3.05, colRadius: 0.85,
      platePrefix: 'EPR', wheelRad: 0.22,
      colors: [
        { name: '薄荷綠', hex: 0x76c2ab },
        { name: '玫瑰粉', hex: 0xe69aa8 },
        { name: '雲朵白', hex: 0xf3f5f7 },
        { name: '石墨灰', hex: 0x454c54 },
        { name: '冰川藍', hex: 0x7cb7de }
      ]
    },
    many: {
      id: 'many', name: 'KYMCO Many 110', short: 'Many 110', kind: 'scooter',
      maxSpd: 17.5, sprintSpd: 22.5, accel: 7.4, turnRate: 3.25, colRadius: 0.82,
      platePrefix: 'MNY', wheelRad: 0.21,
      colors: [
        { name: '奶茶色', hex: 0xcfb497 },
        { name: '薄荷藍', hex: 0x8ec5d1 },
        { name: '珍珠白', hex: 0xf5f2eb },
        { name: '櫻花粉', hex: 0xebb4c4 }
      ]
    },
    duke: {
      id: 'duke', name: 'SYM 全新迪爵 125', short: '全新迪爵', kind: 'scooter',
      maxSpd: 18.6, sprintSpd: 23.8, accel: 7.6, turnRate: 2.9, colRadius: 0.86,
      platePrefix: 'NSK', wheelRad: 0.21,
      colors: [
        { name: '鐵灰', hex: 0x565c66 },
        { name: '深藍', hex: 0x263f66 },
        { name: '銀白', hex: 0xcfd4d9 }
      ]
    },
    sedan: {
      id: 'sedan', name: 'Toyota Corolla Altis', short: 'Altis', kind: 'car',
      maxSpd: 25.0, sprintSpd: 34.0, accel: 6.8, turnRate: 1.98, colRadius: 1.38,
      platePrefix: 'BKA', wheelRad: 0.33, wheelBase: 1.35,
      colors: [
        { name: '珍珠白', hex: 0xf0f2f4 },
        { name: '銀灰', hex: 0x9aa2ab },
        { name: '深鐵灰', hex: 0x3b424c },
        { name: '寶石藍', hex: 0x1d4e89 }
      ]
    },
    pickup: {
      id: 'pickup', name: '中華菱利藍色發財車', short: '發財車', kind: 'car',
      maxSpd: 21.0, sprintSpd: 28.0, accel: 5.5, turnRate: 1.75, colRadius: 1.42,
      platePrefix: 'KEP', wheelRad: 0.33, wheelBase: 1.24,
      colors: [
        { name: '經典發財藍', hex: 0x1b5eb8 },
        { name: '純白', hex: 0xeef1f5 }
      ]
    },
    youbike: {
      id: 'youbike', name: 'YouBike 2.0 微笑單車', short: 'YouBike', kind: 'bike',
      maxSpd: 12.8, sprintSpd: 17.5, accel: 8.4, turnRate: 3.3, colRadius: 0.65,
      platePrefix: 'UBK', wheelRad: 0.31,
      colors: [
        { name: '微笑黃', hex: 0xf5be2a },
        { name: '活力橘', hex: 0xf08524 }
      ]
    }
  };

  const HIJACK_TOASTS = {
    audi_a6: ['「哇靠！這是我的 Audi A6 40 TFSI 2.0L！慢點開別刮到 19 吋框！」', '「同學這台剛打完蠟，S-tronic 雙離合順順開喔！」'],
    mmbcu: ['「欸！我的曼巴 158！早八快遲到了啦！」', '「同學這台剛改避震，借你騎記得停回海堤格！」'],
    jetsl: ['「靠北我的 JET SL+！車廂裡還有海科院實驗報告欸！」', '「喂～別摔我的雙魚眼大燈！」'],
    cygnus: ['「六代勁戰借你衝文學院，油箱幫我加滿喔！」', '「欸同學！那是我的戰車啦！」'],
    drg: ['「我的龍車 DRGBT！上柴山小心猴子坐墊上尿尿！」', '「喂！懸浮車尾很貴不要撞到消波塊！」'],
    gogoro: ['「欸等等！我這顆電池剩 20% 快去活動中心換電！」', '「我的 Gogoro！記得小心不要衝進海裡！」'],
    many: ['「啊啊啊我的奶茶 Many！早八飲料還在掛鉤上！」', '「同學～別撞花我的鍍鉻後照鏡啦！」'],
    duke: ['「前籃子裡有我剛買的飯糰與大冰奶，幫我留著！」', '「全新迪爵省油王，借你環校啦！」'],
    sedan: ['「教授：喂！那是我的 Altis，期中考見喔！」', '「欸同學！不能開進菩提樹廣場啦！」'],
    pickup: ['「喂！那是系辦工友伯伯的藍色發財車欸！」', '「總務處：發財車載器材用，借你兜風記得停回來！」'],
    youbike: ['「欸我剛感應解鎖 YouBike 欸！」', '「微笑單車超好騎，記得到站還車喔！」']
  };

  // True-scale pre-verified 22 Official NSYSU Motorcycle Parking Complexes (aligned with nsysu-guard, zero road overlap!)
  const PARKING_LOT_DEFS = [
    { id: 'P01', name: '翠嶺道兩側機車停放區', x: -88, z: -278, cols: 26, rows: 2, hasCanopy: false, yawHint: -0.35 },
    { id: 'P02', name: '武嶺宿舍米羅廣場停車場', x: -179.0, z: -336.0, cols: 22, rows: 4, hasCanopy: true, yawHint: 1.57 },
    { id: 'P03', name: '翠嶺道西側入口機車區', x: -192.0, z: -244.0, cols: 20, rows: 2, hasCanopy: false, yawHint: 0.05 },
    { id: 'P04', name: '翠亨宿舍後方機車停車場', x: 252, z: -312, cols: 28, rows: 4, hasCanopy: false, yawHint: 0.0 },
    { id: 'P05', name: 'L棟機車停車場', x: 288, z: -142, cols: 32, rows: 4, hasCanopy: true, yawHint: -0.55 },
    { id: 'P06', name: '生態步道區來賓機車停車場', x: 116, z: -146, cols: 16, rows: 2, hasCanopy: false, yawHint: 1.52 },
    { id: 'P07', name: '活動中心前路橋下停車場', x: -82, z: -152, cols: 24, rows: 2, hasCanopy: true, yawHint: 1.60 },
    { id: 'P08', name: '蔣公行館後方蓮海路橋下停車場', x: -120.8, z: -112.0, cols: 42, rows: 2, hasCanopy: false, underViaduct: true, yawHint: 1.55 },
    { id: 'P09', name: '海工館機車停車場', x: -236, z: -295, cols: 26, rows: 4, hasCanopy: false, yawHint: 1.55 },
    { id: 'P10', name: '海科院機車停車場', x: -296, z: -514, cols: 30, rows: 4, hasCanopy: true, yawHint: 0.0 },
    { id: 'P11', name: '海科院來賓機車停車場', x: -260, z: -472, cols: 22, rows: 2, hasCanopy: false, yawHint: 1.45 },
    { id: 'P12', name: '海科院造波池旁機車停車場', x: -386, z: -622, cols: 20, rows: 2, hasCanopy: false, yawHint: 1.10 },
    { id: 'P13', name: '文學院機車停車場（大）', x: -486.0, z: -814.0, cols: 28, rows: 4, hasCanopy: false, yawHint: 0.45 },
    { id: 'P14', name: '文學院機車停車場（小）', x: -518, z: -834, cols: 18, rows: 2, hasCanopy: false, yawHint: 1.10 },
    { id: 'P15', name: '文藝大樓東側彎道機車區', x: -302, z: -810, cols: 18, rows: 2, hasCanopy: false, yawHint: 1.14 },
    { id: 'P16', name: '國研大樓來賓機車停車場', x: 75.5, z: 231.0, cols: 24, rows: 4, hasCanopy: false, yawHint: 0.0 },
    { id: 'P17', name: '海堤來賓機車停車場', x: -110, z: 518, cols: 40, rows: 4, hasCanopy: false, yawHint: -0.26 },
    { id: 'P18', name: '室外籃球場旁機車停放區', x: -84, z: 232, cols: 24, rows: 2, hasCanopy: false, yawHint: 0.0 },
    { id: 'P19', name: '單槓場旁機車停放區', x: -24, z: 324, cols: 20, rows: 2, hasCanopy: false, yawHint: 1.57 },
    { id: 'P20', name: '網球場旁機車停放區', x: -103, z: 346, cols: 20, rows: 2, hasCanopy: false, yawHint: 1.57 },
    { id: 'P21', name: '司令台後方泳池前機車區', x: -62, z: 472, cols: 28, rows: 2, hasCanopy: false, yawHint: 0.0 },
    { id: 'P22', name: '國研大樓南側來賓機車停車場', x: 54.0, z: 385.0, cols: 28, rows: 4, hasCanopy: false, yawHint: 0.0 }
  ];

  // 5 True-Scale Campus Car Parking Zones (C01 holds user's VIP Audi A6 Sedan 40 TFSI 2.0L!)
  const CAR_LOT_DEFS = [
    { id: 'C01', name: '菩提樹廣場貴賓車位', x: 24, z: -4, cols: 5, rows: 1, yawHint: 1.57, isCarOnly: true, hasVipA6: true },
    { id: 'C02', name: '行政大樓汽車停車場', x: 34, z: 108, cols: 8, rows: 1, yawHint: 0.0, isCarOnly: true },
    { id: 'C03', name: '海堤觀夕陽汽車停車帶', x: -28, z: 496, cols: 13, rows: 1, yawHint: -0.26, isCarOnly: true },
    { id: 'C04', name: '西子灣沙灘會館汽車區', x: -50, z: 186, cols: 7, rows: 1, yawHint: 1.52, isCarOnly: true },
    { id: 'C05', name: '海科院教職員汽車區', x: -334, z: -552, cols: 6, rows: 1, yawHint: 0.35, isCarOnly: true }
  ];

  const YOUBIKE_DOCK_DEFS = [
    { id: 'YB1', name: 'YouBike 菩提樹廣場站', x: -18, z: -26, yaw: 1.57, count: 4 },
    { id: 'YB2', name: 'YouBike 學生活動中心站', x: -104, z: -150, yaw: 0.2, count: 4 },
    { id: 'YB3', name: 'YouBike 行政大樓站', x: 8, z: 62, yaw: 1.57, count: 3 },
    { id: 'YB4', name: 'YouBike 西子灣沙灘站', x: -122, z: 148, yaw: 1.5, count: 4 },
    { id: 'YB5', name: 'YouBike 海科院站', x: -326, z: -535, yaw: 0.3, count: 3 },
    { id: 'YB6', name: 'YouBike 西子灣隧道口站', x: 106, z: 132, yaw: 0.35, count: 3 }
  ];

  const GRID_CELL = 16;
  const parkedGrid = new Map();
  let lots = [];
  let carLots = [];
  let parkedSlots = [];
  let trafficAgents = [];
  let displacedNpcs = [];
  let instPools = {};
  let targetRing = null;
  let grp = null;
  let prepared = false;
  let built = false;
  let plateSeq = 100;
  let currentHighlight = null;
  let sparkPool = [];

  function attachDamageSmoke(root, isCar) {
    const sg = new THREE.Group();
    sg.position.set(0, isCar ? 0.96 : 0.72, isCar ? -1.65 : -0.25);
    const pGeo = new THREE.SphereGeometry(isCar ? 0.28 : 0.16, 7, 6);
    const puffs = [];
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(
        pGeo,
        new THREE.MeshBasicMaterial({ color: 0x52575e, transparent: true, opacity: 0.42, depthWrite: false })
      );
      m.position.set((Math.random() - 0.5) * 0.22, i * 0.25, (Math.random() - 0.5) * 0.22);
      m.userData = { phase: i * 0.25, ox: (Math.random() - 0.5) * 0.28, oz: (Math.random() - 0.5) * 0.28 };
      sg.add(m);
      puffs.push(m);
    }
    sg.visible = false;
    sg.userData.puffs = puffs;
    root.add(sg);
    return sg;
  }

  function initSparkPool() {
    if (!grp) return;
    sparkPool = [];
    const sGeo = new THREE.BoxGeometry(0.06, 0.06, 0.26);
    for (let i = 0; i < 36; i++) {
      const sMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xffd24d : 0xff7b1a,
        transparent: true, opacity: 0.95, depthWrite: false
      });
      const m = new THREE.Mesh(sGeo, sMat);
      m.visible = false;
      grp.add(m);
      sparkPool.push({ mesh: m, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.4 });
    }
  }

  function spawnCrashSparks(x, y, z, count = 14) {
    if (!sparkPool.length) return;
    let spawned = 0;
    for (let i = 0; i < sparkPool.length && spawned < count; i++) {
      const sp = sparkPool[i];
      if (sp.life > 0) continue;
      sp.life = 0.28 + Math.random() * 0.26;
      sp.maxLife = sp.life;
      const ang = Math.random() * Math.PI * 2;
      const hSpd = 3.2 + Math.random() * 6.5;
      sp.vx = Math.cos(ang) * hSpd;
      sp.vy = 2.6 + Math.random() * 4.8;
      sp.vz = Math.sin(ang) * hSpd;
      sp.mesh.position.set(x + (Math.random() - 0.5) * 0.4, y + 0.35 + Math.random() * 0.4, z + (Math.random() - 0.5) * 0.4);
      sp.mesh.visible = true;
      sp.mesh.material.opacity = 1.0;
      spawned++;
    }
  }

  const dummy = new THREE.Object3D();
  const zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
  const tmpColor = new THREE.Color();

  // Shared realistic palette constants
  const COL = {
    TIRE: 0x16191e,
    ALLOY: 0xcad2dc,
    ALLOY_DARK: 0x3b424c,
    DISC: 0xaab2bc,
    CALIPER_RED: 0xd92d2d,
    SEAT_BLK: 0x1b1e24,
    SEAT_BRN: 0x73492c,
    CHROME: 0xdbe2ea,
    DARK: 0x20242b,
    CVT: 0x343942,
    GLASS: 0x111f2e,
    HL: 0xfbf8ec,
    DRL: 0xdcf6ff,
    TL: 0xef1f26,
    AMBER: 0xffa822,
    PLATE: 0xf2f5f8,
    SHOCK_YLW: 0xe6b81c
  };

  function gridKey(cx, cz) { return cx + ',' + cz; }

  function registerInGrid(s) {
    const k = gridKey(Math.floor(s.x / GRID_CELL), Math.floor(s.z / GRID_CELL));
    let arr = parkedGrid.get(k);
    if (!arr) { arr = []; parkedGrid.set(k, arr); }
    arr.push(s);
    s._gridKey = k;
  }

  function unregisterFromGrid(s) {
    if (!s._gridKey) return;
    const arr = parkedGrid.get(s._gridKey);
    if (arr) {
      const idx = arr.indexOf(s);
      if (idx >= 0) arr.splice(idx, 1);
    }
    s._gridKey = null;
  }

  function randPlate(prefix) {
    plateSeq = (plateSeq + 37) % 899;
    return `${prefix}-${100 + plateSeq}`;
  }

  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  function randomScooterModel() {
    const r = Math.random();
    if (r < 0.17) return 'mmbcu';
    if (r < 0.33) return 'jetsl';
    if (r < 0.48) return 'cygnus';
    if (r < 0.62) return 'drg';
    if (r < 0.77) return 'gogoro';
    if (r < 0.89) return 'many';
    return 'duke';
  }

  function nearestColorObj(modelId, hex) {
    const spec = MODELS[modelId] || MODELS.mmbcu;
    return spec.colors.find(c => c.hex === hex) || spec.colors[0];
  }

  function mergeColoredParts(parts) {
    let total = 0;
    const ready = [];
    for (const p of parts) {
      const g = p.geo.index ? p.geo.toNonIndexed() : p.geo.clone();
      if (!g.attributes.normal) g.computeVertexNormals();
      total += g.attributes.position.count;
      ready.push({ g, c: new THREE.Color(p.color !== undefined ? p.color : 0xffffff) });
    }
    const pos = new Float32Array(total * 3);
    const norm = new Float32Array(total * 3);
    const col = new Float32Array(total * 3);
    let off = 0;
    for (const item of ready) {
      const cnt = item.g.attributes.position.count;
      pos.set(item.g.attributes.position.array, off * 3);
      norm.set(item.g.attributes.normal.array, off * 3);
      for (let i = 0; i < cnt; i++) {
        col[(off + i) * 3] = item.c.r;
        col[(off + i) * 3 + 1] = item.c.g;
        col[(off + i) * 3 + 2] = item.c.b;
      }
      off += cnt;
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
    out.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return out;
  }

  // Geometry primitives centered in vehicle local frame (forward = -Z, up = +Y, right = +X)
  function mkBox(w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) {
    const g = new THREE.BoxGeometry(w, h, d);
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    return g;
  }

  function mkCyl(rt, rb, h, segs, x, y, z, rx = 0, ry = 0, rz = 0) {
    const g = new THREE.CylinderGeometry(rt, rb, h, segs);
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    return g;
  }

  function mkTorus(r, t, rs, ts, x, y, z, rx = 0, ry = Math.PI / 2, rz = 0) {
    const g = new THREE.TorusGeometry(r, t, rs, ts);
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    return g;
  }

  function mkSphere(r, ws, hs, sx, sy, sz, x, y, z) {
    const g = new THREE.SphereGeometry(r, ws, hs);
    g.scale(sx, sy, sz);
    g.translate(x, y, z);
    return g;
  }

  // Smooth automotive side-profile extrusion:
  // Define points as [z, y] (or ['q', cz, cy, z, y] for smooth quadratic curves, ['arc', cz, cy, r, a0, a1, n]).
  // Maps shape sX = -z so after rotateY(+PI/2), world Z stays exact!
  function mkProfileExtrude(cmds, width, bevelT = 0.06, bevelS = 3, curveSegs = 10) {
    const shape = new THREE.Shape();
    for (let i = 0; i < cmds.length; i++) {
      const cmd = cmds[i];
      if (i === 0) {
        shape.moveTo(-cmd[0], cmd[1]);
      } else if (cmd[0] === 'q') {
        shape.quadraticCurveTo(-cmd[1], cmd[2], -cmd[3], cmd[4]);
      } else if (cmd[0] === 'b') {
        shape.bezierCurveTo(-cmd[1], cmd[2], -cmd[3], cmd[4], -cmd[5], cmd[6]);
      } else if (cmd[0] === 'arc') {
        // Sample wheel-arch cutout cleanly in (z, y)
        const cz = cmd[1], cy = cmd[2], r = cmd[3], a0 = cmd[4], a1 = cmd[5], segs = cmd[6] || 10;
        for (let k = 0; k <= segs; k++) {
          const a = a0 + (a1 - a0) * (k / segs);
          shape.lineTo(-(cz + Math.cos(a) * r), cy + Math.sin(a) * r);
        }
      } else {
        shape.lineTo(-cmd[0], cmd[1]);
      }
    }
    shape.closePath();
    const coreW = Math.max(0.05, width - bevelT * 2);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: coreW,
      bevelEnabled: bevelT > 0.001,
      bevelThickness: bevelT,
      // Keep profile bevel minimal along Z/Y so front/rear grilles, lights & windshields NEVER sink inside the skin!
      bevelSize: Math.min(0.014, bevelT * 0.18),
      bevelSegments: bevelS,
      curveSegments: curveSegs
    });
    geo.translate(0, 0, -coreW * 0.5);
    geo.rotateY(Math.PI / 2);
    geo.computeVertexNormals();
    return geo;
  }

  // Detailed automotive multi-spoke wheel (tire + sidewalls + rim + spokes + disc + caliper)
  function pushCarWheelParts(trim, wx, wy, wz, rad, width, isAudi = false, isSteel = false) {
    const outSign = wx >= 0 ? 1 : -1;
    // Rounded tire tread + curved sidewalls
    trim.push({ geo: mkCyl(rad, rad, width, 16, wx, wy, wz, 0, 0, Math.PI / 2), color: COL.TIRE });
    trim.push({ geo: mkTorus(rad * 0.80, rad * 0.21, 6, 16, wx + outSign * width * 0.34, wy, wz, 0, Math.PI / 2, 0), color: COL.TIRE });
    // Deep rim barrel
    trim.push({ geo: mkCyl(rad * 0.67, rad * 0.67, width * 0.86, 14, wx, wy, wz, 0, 0, Math.PI / 2), color: isSteel ? 0x626b75 : COL.DARK });
    // Outer alloy rim lip
    trim.push({ geo: mkTorus(rad * 0.66, rad * 0.045, 5, 16, wx + outSign * width * 0.45, wy, wz, 0, Math.PI / 2, 0), color: isSteel ? 0x9aa3ad : COL.ALLOY });
    // Ventilated brake disc rotor + caliper
    trim.push({ geo: mkCyl(rad * 0.48, rad * 0.48, 0.035, 12, wx + outSign * width * 0.14, wy, wz, 0, 0, Math.PI / 2), color: COL.DISC });
    if (!isSteel) {
      trim.push({ geo: mkBox(0.06, 0.12, 0.08, wx + outSign * width * 0.22, wy + rad * 0.18, wz - rad * 0.26), color: isAudi ? 0x3b424c : COL.CALIPER_RED });
    }
    // Diamond-cut S-line twin-5-spoke (10 spokes!) or Altis 5-spoke
    const spokeCol = isSteel ? 0x9099a3 : COL.ALLOY;
    const spokeCnt = isAudi ? 5 : (isSteel ? 4 : 5);
    for (let i = 0; i < spokeCnt; i++) {
      const a = (i / spokeCnt) * Math.PI * 2;
      if (isAudi) {
        for (const off of [-0.14, 0.14]) {
          const sa = a + off;
          trim.push({ geo: mkBox(0.032, rad * 0.60, 0.032, wx + outSign * width * 0.46, wy + Math.sin(sa) * rad * 0.36, wz + Math.cos(sa) * rad * 0.36, -sa), color: spokeCol });
        }
      } else {
        trim.push({ geo: mkBox(0.035, rad * 0.64, isSteel ? 0.08 : 0.048, wx + outSign * width * 0.45, wy + Math.sin(a) * rad * 0.34, wz + Math.cos(a) * rad * 0.34, -a), color: spokeCol });
      }
    }
    // Center hub cap
    trim.push({ geo: mkCyl(rad * 0.16, rad * 0.16, 0.05, 10, wx + outSign * width * 0.47, wy, wz, 0, 0, Math.PI / 2), color: isAudi ? COL.DARK : COL.ALLOY });
  }

  // Detailed scooter wheel (torus tire + alloy rim + 5 spokes + brake disc + red sport caliper!)
  function pushScooterWheelParts(trim, wy, wz, rad, width, isRetro = false) {
    trim.push({ geo: mkTorus(rad * 0.80, width * 0.48, 8, 16, 0, wy, wz, 0, Math.PI / 2, 0), color: COL.TIRE });
    trim.push({ geo: mkTorus(rad * 0.64, 0.022, 5, 14, 0.03, wy, wz, 0, Math.PI / 2, 0), color: isRetro ? COL.CHROME : COL.ALLOY_DARK });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      trim.push({ geo: mkBox(0.045, rad * 0.56, 0.026, 0, wy + Math.sin(a) * rad * 0.31, wz + Math.cos(a) * rad * 0.31, -a), color: isRetro ? COL.ALLOY : COL.ALLOY_DARK });
    }
    trim.push({ geo: mkCyl(rad * 0.16, rad * 0.16, 0.12, 8, 0, wy, wz, 0, 0, Math.PI / 2), color: COL.ALLOY_DARK });
    // Brake disc rotor + red caliper (visible on front right!)
    if (wz < 0) {
      trim.push({ geo: mkCyl(rad * 0.52, rad * 0.52, 0.018, 12, 0.068, wy, wz, 0, 0, Math.PI / 2), color: COL.DISC });
      trim.push({ geo: mkBox(0.042, 0.068, 0.075, 0.082, wy + 0.05, wz + 0.11), color: COL.CALIPER_RED });
    }
  }

  // Helper to push 3D interlocking Audi Four-Ring emblem (OOOO)
  function pushFourRings(trim, x0, y0, z0, ringR = 0.042, thickness = 0.0085, color = COL.CHROME) {
    const step = ringR * 1.62;
    for (let i = 0; i < 4; i++) {
      trim.push({
        geo: mkTorus(ringR, thickness, 5, 12, x0 + (i - 1.5) * step, y0, z0, 0, 0, 0),
        color
      });
    }
  }

  // Unified 1:1 sculpted geometry specs for ALL 11 models (shared between InstancedMesh parked fleet & Hero mounts!)
  function buildModelParts(modelId) {
    const body = [];
    const trim = [];

    if (modelId === 'audi_a6') {
      // === 1:1 Audi A6 Sedan 40 TFSI 2.0L (C8, 4.94m x 1.88m x 1.46m, WB 2.92m) ===
      // Lower body extruded profile with curved wheel-arch cutouts at z = +-1.46
      body.push({
        geo: mkProfileExtrude([
          [-2.42, 0.25],
          ['q', -2.47, 0.44, -2.43, 0.66],
          ['q', -2.35, 0.80, -2.02, 0.86],
          ['q', -1.48, 0.96, -0.96, 1.00], // Sleek C8 sculpted hood
          [0.90, 1.01],                    // Beltline shoulder
          [1.68, 1.00],
          ['q', 2.20, 0.99, 2.38, 0.95],   // Integrated ducktail trunk lip
          ['q', 2.48, 0.88, 2.46, 0.62],
          ['q', 2.44, 0.34, 2.34, 0.27],
          // Rear wheel-arch cutout (z=+1.46, r=0.415)
          [1.90, 0.27],
          ['arc', 1.46, 0.355, 0.415, 0.14, Math.PI - 0.14, 10],
          [1.02, 0.24],
          [-1.02, 0.24],
          // Front wheel-arch cutout (z=-1.46, r=0.415)
          ['arc', -1.46, 0.355, 0.415, 0.14, Math.PI - 0.14, 10],
          [-1.90, 0.24]
        ], 1.88, 0.085, 3, 12)
      });

      // C8 Fastback Cabin Roofline (sleek sweeping silhouette peaking at y=1.45)
      body.push({
        geo: mkProfileExtrude([
          [-1.04, 0.96],
          ['q', -0.60, 1.33, -0.18, 1.445], // Raked C8 windshield
          ['q', 0.46, 1.465, 1.06, 1.36],   // Sweeping executive roofline
          ['q', 1.54, 1.24, 1.92, 0.97],    // Fastback C-pillar
          [1.76, 0.94],
          [-0.88, 0.94]
        ], 1.54, 0.06, 3, 12)
      });

      // Sculpted C8 hood power-domes + interior cabin dashboard/seats silhouette visible along greenhouse
      for (const side of [-1, 1]) {
        body.push({ geo: mkBox(0.14, 0.028, 1.16, side * 0.42, 0.935, -1.62, 0.11, side * -0.05) });
        // Door-seam shadow accents & wheel-arch lip moldings
        trim.push({ geo: mkBox(0.015, 0.56, 0.016, side * 0.945, 0.68, -0.84), color: COL.DARK });
        trim.push({ geo: mkBox(0.015, 0.58, 0.016, side * 0.945, 0.69, 0.12), color: COL.DARK });
        trim.push({ geo: mkBox(0.015, 0.52, 0.016, side * 0.945, 0.72, 1.02), color: COL.DARK });
        // ACC radar sensor domes inside lower Singleframe side intakes
        trim.push({ geo: mkSphere(0.046, 8, 6, 1, 1, 0.65, side * 0.66, 0.37, -2.478), color: 0x101418 });
      }
      // Subtle front interior seats & steering wheel silhouette
      trim.push({ geo: mkBox(1.32, 0.24, 0.36, 0, 1.01, -0.34), color: 0x1c2026 });
      for (const side of [-0.36, 0.36]) {
        trim.push({ geo: mkBox(0.42, 0.38, 0.14, side, 1.16, 0.08, 0.12), color: 0x22262e });
        trim.push({ geo: mkBox(0.20, 0.16, 0.10, side, 1.37, 0.12), color: 0x262b33 });
      }

      // Flared quattro fender arches + S-line side rocker skirts + door handles + body-color mirrors
      for (const side of [-1, 1]) {
        body.push({ geo: mkBox(0.10, 0.11, 2.10, side * 0.91, 0.29, 0.0) }); // S-line skirt
        // Door handles
        body.push({ geo: mkBox(0.055, 0.04, 0.20, side * 0.955, 0.85, -0.18) });
        body.push({ geo: mkBox(0.055, 0.04, 0.20, side * 0.955, 0.86, 0.72) });
        // Aerodynamic S-line wing mirror + stalk + LED indicator strip
        trim.push({ geo: mkBox(0.12, 0.05, 0.08, side * 0.86, 0.98, -0.66), color: COL.DARK });
        body.push({ geo: mkSphere(0.10, 8, 6, 1.15, 0.62, 0.82, side * 0.96, 1.02, -0.64) });
        trim.push({ geo: mkBox(0.14, 0.018, 0.025, side * 1.00, 1.02, -0.715), color: COL.DRL });
        // Subtle lower chrome door blade
        trim.push({ geo: mkBox(0.03, 0.035, 1.88, side * 0.95, 0.36, 0.0), color: COL.CHROME });
        // Flush glossy dark side glass + B-pillar + chrome window surround beltline trim!
        trim.push({ geo: mkBox(0.045, 0.34, 1.94, side * 0.778, 1.18, 0.24), color: COL.GLASS });
        trim.push({ geo: mkBox(0.055, 0.36, 0.11, side * 0.785, 1.18, 0.14), color: COL.DARK });
        trim.push({ geo: mkBox(0.035, 0.028, 2.26, side * 0.80, 1.00, 0.28), color: COL.CHROME }); // lower beltline
        trim.push({ geo: mkBox(0.035, 0.024, 1.30, side * 0.77, 1.385, 0.42), color: COL.CHROME }); // upper arch
      }

      // Flush curved front windshield & sweeping rear glass (aligned strictly parallel to cabin slope!) + shark-fin antenna
      trim.push({ geo: mkBox(1.40, 0.04, 0.88, 0, 1.225, -0.62, -0.50), color: COL.GLASS });
      trim.push({ geo: mkBox(1.36, 0.04, 0.96, 0, 1.205, 1.44, 0.42), color: COL.GLASS });
      body.push({ geo: mkBox(0.06, 0.11, 0.24, 0, 1.49, 1.02, -0.25) });

      // Dark wheel-well inner tubs so ground never peeks behind the 19" wheels!
      for (const side of [-1, 1]) {
        for (const wz of [-1.46, 1.46]) {
          trim.push({ geo: mkCyl(0.39, 0.39, 0.32, 12, side * 0.72, 0.36, wz, 0, 0, Math.PI / 2), color: COL.DARK });
        }
      }

      // === FRONT: Proud Hexagonal Audi Singleframe® Grille + 3D Four Rings (OOOO) + HD Matrix LEDs ===
      trim.push({ geo: mkBox(1.12, 0.43, 0.08, 0, 0.50, -2.462), color: COL.DARK }); // Gloss-black backing
      // Chrome Singleframe hexagonal outer surround
      trim.push({ geo: mkBox(1.08, 0.038, 0.055, 0, 0.71, -2.495), color: COL.CHROME });
      trim.push({ geo: mkBox(0.86, 0.038, 0.055, 0, 0.295, -2.495), color: COL.CHROME });
      for (const side of [-1, 1]) {
        trim.push({ geo: mkBox(0.038, 0.23, 0.055, side * 0.55, 0.60, -2.495, 0, 0, side * 0.18), color: COL.CHROME });
        trim.push({ geo: mkBox(0.038, 0.23, 0.055, side * 0.49, 0.39, -2.495, 0, 0, side * -0.34), color: COL.CHROME });
      }
      // 7 crisp horizontal satin-chrome Singleframe slats
      for (let s = 0; s < 7; s++) {
        const sy = 0.335 + s * 0.056;
        const sw = 0.85 + Math.min(s, 5) * 0.045;
        trim.push({ geo: mkBox(sw, 0.016, 0.035, 0, sy, -2.502), color: COL.CHROME });
      }
      // Iconic 3D interlocking Four Rings emblem (OOOO) proudly mounted in upper Singleframe!
      pushFourRings(trim, 0, 0.61, -2.525, 0.048, 0.010, COL.CHROME);
      // Lower front lip splitter & S-line side air intakes
      trim.push({ geo: mkBox(1.78, 0.045, 0.14, 0, 0.23, -2.44), color: COL.DARK });
      for (const side of [-1, 1]) {
        trim.push({ geo: mkBox(0.32, 0.17, 0.075, side * 0.69, 0.37, -2.435, 0, side * -0.18), color: COL.DARK });
        trim.push({ geo: mkBox(0.29, 0.028, 0.05, side * 0.69, 0.37, -2.468, 0, side * -0.18), color: COL.CHROME });
        // Sharp HD Matrix LED headlight housing + DRL brow + 5 vertical LED ticks!
        trim.push({ geo: mkBox(0.44, 0.12, 0.10, side * 0.68, 0.69, -2.43, 0, side * -0.22), color: COL.DARK });
        trim.push({ geo: mkBox(0.40, 0.026, 0.04, side * 0.68, 0.735, -2.482, 0, side * -0.22), color: COL.DRL });
        for (let t = 0; t < 5; t++) {
          const lx = side * (0.52 + t * 0.075);
          trim.push({ geo: mkBox(0.024, 0.058, 0.035, lx, 0.682, -2.485 + t * 0.015, 0, side * -0.22), color: COL.HL });
        }
      }
      // Front Taiwan plate
      trim.push({ geo: mkBox(0.38, 0.15, 0.03, 0, 0.43, -2.525), color: COL.PLATE });

      // === REAR: Proud C8 Segmented Matrix LED Taillights + Full-Width Chrome Bar + Dual Trapezoidal Exhausts ===
      for (const side of [-1, 1]) {
        trim.push({ geo: mkBox(0.54, 0.13, 0.08, side * 0.64, 0.81, 2.465, 0, side * 0.10), color: COL.DARK });
        // 6 vertical glowing red Matrix comb segments per side!
        for (let c = 0; c < 6; c++) {
          const cx = side * (0.42 + c * 0.078);
          trim.push({ geo: mkBox(0.036, 0.092, 0.04, cx, 0.81, 2.506 - c * 0.006, 0, side * 0.10), color: COL.TL });
        }
        // S-line dual trapezoidal chrome exhaust finishers
        trim.push({ geo: mkBox(0.30, 0.10, 0.08, side * 0.56, 0.295, 2.465), color: COL.CHROME });
        trim.push({ geo: mkBox(0.23, 0.064, 0.08, side * 0.56, 0.295, 2.478), color: COL.DARK });
      }
      // Signature C8 full-width horizontal chrome trim bar & thin LED connecting bar!
      trim.push({ geo: mkBox(1.46, 0.032, 0.045, 0, 0.82, 2.512), color: COL.CHROME });
      trim.push({ geo: mkBox(1.40, 0.022, 0.04, 0, 0.782, 2.510), color: COL.TL });
      // Rear 3D chrome Four Rings emblem (OOOO)
      pushFourRings(trim, 0, 0.895, 2.505, 0.042, 0.009, COL.CHROME);
      // Rear lower diffuser + Taiwan plate
      trim.push({ geo: mkBox(1.66, 0.14, 0.09, 0, 0.29, 2.44), color: COL.DARK });
      trim.push({ geo: mkBox(0.40, 0.165, 0.03, 0, 0.62, 2.515), color: COL.PLATE });

      // 4 x 19-inch S-line twin-5-spoke diamond-cut alloy wheels + ventilated discs!
      for (const [wx, wz] of [[-0.86, -1.46], [0.86, -1.46], [-0.86, 1.46], [0.86, 1.46]]) {
        pushCarWheelParts(trim, wx, 0.355, wz, 0.355, 0.24, true, false);
      }
    } else if (modelId === 'sedan') {
      // === Toyota Corolla Altis 3-box sculpted sedan (4.62m x 1.78m) ===
      body.push({
        geo: mkProfileExtrude([
          [-2.26, 0.24], ['q', -2.31, 0.44, -2.26, 0.64], ['q', -2.14, 0.80, -1.80, 0.86],
          ['q', -1.32, 0.94, -0.84, 0.98], [1.46, 0.99], ['q', 2.02, 0.98, 2.24, 0.92],
          ['q', 2.31, 0.82, 2.30, 0.56], ['q', 2.28, 0.32, 2.18, 0.26],
          [1.76, 0.26], ['arc', 1.35, 0.33, 0.385, 0.14, Math.PI - 0.14, 9],
          [0.94, 0.24], [-0.94, 0.24],
          ['arc', -1.35, 0.33, 0.385, 0.14, Math.PI - 0.14, 9], [-1.76, 0.24]
        ], 1.78, 0.08, 2, 10)
      });
      body.push({
        geo: mkProfileExtrude([
          [-0.92, 0.95], ['q', -0.50, 1.33, -0.10, 1.44],
          ['q', 0.48, 1.45, 0.98, 1.36], ['q', 1.42, 1.24, 1.74, 0.96],
          [1.60, 0.93], [-0.80, 0.93]
        ], 1.46, 0.055, 2, 10)
      });
      for (const side of [-1, 1]) {
        trim.push({ geo: mkBox(0.04, 0.34, 1.76, side * 0.725, 1.16, 0.22), color: COL.GLASS });
        trim.push({ geo: mkBox(0.05, 0.36, 0.10, side * 0.73, 1.16, 0.14), color: COL.DARK });
        body.push({ geo: mkSphere(0.09, 7, 5, 1.1, 0.6, 0.8, side * 0.91, 1.0, -0.58) });
        trim.push({ geo: mkBox(0.36, 0.10, 0.09, side * 0.62, 0.66, -2.23, 0, side * -0.24), color: COL.HL });
        trim.push({ geo: mkBox(0.42, 0.11, 0.08, side * 0.58, 0.78, 2.26, 0, side * 0.14), color: COL.TL });
        for (const wz of [-1.35, 1.35]) {
          trim.push({ geo: mkCyl(0.36, 0.36, 0.28, 10, side * 0.68, 0.34, wz, 0, 0, Math.PI / 2), color: COL.DARK });
        }
      }
      // Flush curved front & rear glass on Altis + cabin dashboard/seats + Toyota grille mesh
      trim.push({ geo: mkBox(1.32, 0.04, 0.82, 0, 1.22, -0.52, -0.52), color: COL.GLASS });
      trim.push({ geo: mkBox(1.30, 0.04, 0.88, 0, 1.20, 1.36, 0.44), color: COL.GLASS });
      trim.push({ geo: mkBox(1.22, 0.22, 0.34, 0, 1.00, -0.28), color: 0x1c2026 });
      for (const sx of [-0.34, 0.34]) {
        trim.push({ geo: mkBox(0.38, 0.34, 0.14, sx, 1.15, 0.10, 0.12), color: 0x22262e });
        trim.push({ geo: mkBox(0.18, 0.14, 0.10, sx, 1.35, 0.14), color: 0x252a32 });
      }
      trim.push({ geo: mkBox(1.06, 0.24, 0.08, 0, 0.38, -2.28), color: COL.DARK });
      for (let s = 0; s < 3; s++) {
        trim.push({ geo: mkBox(1.02, 0.018, 0.03, 0, 0.31 + s * 0.068, -2.318), color: COL.ALLOY_DARK });
      }
      trim.push({ geo: mkBox(1.18, 0.028, 0.03, 0, 0.80, 2.295), color: COL.CHROME }); // Rear trunk chrome bar
      trim.push({ geo: mkBox(0.18, 0.08, 0.04, 0, 0.66, -2.29), color: COL.CHROME });
      for (const side of [-1, 1]) {
        body.push({ geo: mkBox(0.05, 0.038, 0.18, side * 0.905, 0.84, -0.16) });
        body.push({ geo: mkBox(0.05, 0.038, 0.18, side * 0.905, 0.85, 0.68) });
        trim.push({ geo: mkBox(0.08, 0.048, 0.045, side * 0.78, 0.66, -2.22, 0, side * -0.24), color: COL.AMBER });
      }
      trim.push({ geo: mkBox(0.36, 0.15, 0.03, 0, 0.40, -2.32), color: COL.PLATE });
      trim.push({ geo: mkBox(0.36, 0.15, 0.03, 0, 0.58, 2.31), color: COL.PLATE });
      for (const [wx, wz] of [[-0.81, -1.35], [0.81, -1.35], [-0.81, 1.35], [0.81, 1.35]]) {
        pushCarWheelParts(trim, wx, 0.33, wz, 0.33, 0.22, false, false);
      }
    } else if (modelId === 'pickup') {
      // === Taiwanese 中華菱利藍色發財車 (flat-nose cab + ribbed steel cargo bed!) ===
      body.push({
        geo: mkProfileExtrude([
          [-2.04, 0.34], [-2.08, 0.92], ['q', -1.96, 1.56, -1.66, 1.84],
          [-0.64, 1.86], [-0.58, 0.62], [-2.04, 0.62]
        ], 1.70, 0.055, 2, 8)
      });
      body.push({ geo: mkBox(1.74, 0.24, 2.58, 0, 0.64, 0.72) });
      for (const side of [-1, 1]) {
        body.push({ geo: mkBox(0.08, 0.48, 2.54, side * 0.83, 0.98, 0.72) });
        // 7 vertical corrugated steel ribs along drop-side bed walls
        for (let r = 0; r < 7; r++) {
          body.push({ geo: mkBox(0.035, 0.40, 0.06, side * 0.875, 0.98, -0.35 + r * 0.36) });
        }
        trim.push({ geo: mkBox(0.04, 0.52, 0.92, side * 0.83, 1.38, -1.18), color: COL.GLASS });
        trim.push({ geo: mkBox(0.10, 0.24, 0.06, side * 0.95, 1.32, -1.68), color: COL.DARK }); // truck mirror
        trim.push({ geo: mkBox(0.28, 0.16, 0.06, side * 0.58, 0.72, -2.07), color: COL.HL });
        trim.push({ geo: mkBox(0.30, 0.11, 0.06, side * 0.62, 0.58, 2.02), color: COL.TL });
      }
      body.push({ geo: mkBox(1.72, 0.48, 0.09, 0, 0.98, 1.98) });
      trim.push({ geo: mkBox(1.48, 0.60, 0.06, 0, 1.40, -1.90, -0.26), color: COL.GLASS });
      // Wipers, roof drip rail, amber fog lights, chrome CMC badge & spare tire under rear bed!
      for (const side of [-0.36, 0.28]) {
        trim.push({ geo: mkBox(0.46, 0.022, 0.022, side, 1.13, -2.01, -0.26, 0, 0.08), color: COL.DARK });
      }
      trim.push({ geo: mkBox(1.74, 0.035, 1.06, 0, 1.855, -1.16), color: COL.ALLOY_DARK });
      trim.push({ geo: mkBox(0.24, 0.055, 0.03, 0, 0.69, -2.105), color: COL.CHROME });
      for (const side of [-1, 1]) {
        trim.push({ geo: mkBox(0.16, 0.085, 0.04, side * 0.62, 0.42, -2.09), color: COL.AMBER });
      }
      trim.push({ geo: mkCyl(0.29, 0.29, 0.19, 12, 0, 0.38, 1.38), color: COL.TIRE });
      trim.push({ geo: mkBox(1.50, 0.08, 2.38, 0, 0.76, 0.72), color: COL.DARK });
      trim.push({ geo: mkBox(1.74, 0.24, 0.16, 0, 0.42, -2.02), color: COL.DARK });
      trim.push({ geo: mkBox(0.76, 0.16, 0.06, 0, 0.68, -2.08), color: COL.DARK });
      trim.push({ geo: mkBox(0.36, 0.15, 0.03, 0, 0.48, 2.04), color: COL.PLATE });
      for (const [wx, wz] of [[-0.78, -1.24], [0.78, -1.24], [-0.78, 1.24], [0.78, 1.24]]) {
        pushCarWheelParts(trim, wx, 0.33, wz, 0.33, 0.21, false, true);
      }
    } else if (modelId === 'youbike') {
      body.push(
        { geo: mkCyl(0.032, 0.032, 1.18, 8, 0, 0.62, -0.02, Math.PI / 2 - 0.18) },
        { geo: mkCyl(0.028, 0.028, 0.62, 8, 0, 0.74, -0.46, 0.22) },
        { geo: mkCyl(0.028, 0.028, 0.56, 8, 0, 0.76, 0.34, -0.22) },
        { geo: mkTorus(0.33, 0.025, 5, 10, 0, 0.34, 0.66, 0, Math.PI / 2, 0) },
        { geo: mkTorus(0.33, 0.025, 5, 10, 0, 0.34, -0.66, 0, Math.PI / 2, 0) }
      );
      trim.push(
        { geo: mkTorus(0.30, 0.036, 6, 16, 0, 0.32, -0.66), color: COL.TIRE },
        { geo: mkTorus(0.30, 0.036, 6, 16, 0, 0.32, 0.66), color: COL.TIRE },
        // Open-wire YouBike front basket frame
        { geo: mkBox(0.34, 0.03, 0.26, 0, 0.78, -0.62), color: COL.DARK },
        { geo: mkBox(0.34, 0.025, 0.025, 0, 1.00, -0.74), color: COL.DARK },
        { geo: mkBox(0.34, 0.025, 0.025, 0, 1.00, -0.50), color: COL.DARK },
        { geo: mkBox(0.025, 0.22, 0.025, -0.16, 0.89, -0.74), color: COL.DARK },
        { geo: mkBox(0.025, 0.22, 0.025, 0.16, 0.89, -0.74), color: COL.DARK },
        { geo: mkCyl(0.022, 0.022, 0.60, 8, 0, 1.07, -0.50, 0, 0, Math.PI / 2), color: COL.DARK },
        { geo: mkSphere(0.10, 7, 5, 0.9, 0.38, 1.3, 0, 1.03, 0.38), color: COL.SEAT_BLK }
      );
    } else {
      // === 7 Ultra-Detailed 1:1 Sculpted Taiwanese Scooters ===
      const spec = MODELS[modelId] || MODELS.mmbcu;
      const wRad = spec.wheelRad || 0.23;
      const fZ = (modelId === 'mmbcu' || modelId === 'drg') ? -0.72 : -0.64;
      const rZ = (modelId === 'mmbcu' || modelId === 'drg') ? 0.72 : 0.64;
      const isRetro = (modelId === 'many');

      pushScooterWheelParts(trim, wRad + 0.04, fZ, wRad, 0.13, isRetro);
      pushScooterWheelParts(trim, wRad + 0.04, rZ, wRad, 0.14, isRetro);

      // Chrome telescopic front forks, flat footboard, left CVT transmission cover & rear coil shock
      for (const sx of [-0.10, 0.10]) {
        trim.push({ geo: mkCyl(0.022, 0.026, 0.60, 7, sx, 0.56, fZ + 0.08, 0.22), color: COL.CHROME });
      }
      trim.push({ geo: mkBox(0.42, 0.09, 0.60, 0, 0.30, -0.06), color: COL.DARK });
      trim.push({ geo: mkBox(0.11, 0.18, 0.54, -0.17, 0.34, rZ - 0.18), color: COL.CVT }); // Left CVT cover
      // Handlebar + grips + brake levers + master cylinders + bar-end weights + LCD speedo + mirrors
      trim.push({ geo: mkCyl(0.018, 0.018, 0.72, 7, 0, 1.12, -0.44, 0, 0, Math.PI / 2), color: COL.DARK });
      trim.push({ geo: mkBox(0.20, 0.075, 0.04, 0, 1.165, -0.42, -0.52), color: 0x102833 }); // Backlit LCD speedo cowl
      trim.push({ geo: mkBox(0.15, 0.042, 0.015, 0, 1.17, -0.40, -0.52), color: 0x48e0b8 }); // Digital LCD glow
      for (const side of [-1, 1]) {
        trim.push({ geo: mkCyl(0.024, 0.024, 0.14, 7, side * 0.32, 1.12, -0.42, 0, 0, Math.PI / 2), color: COL.SEAT_BLK });
        trim.push({ geo: mkCyl(0.022, 0.022, 0.036, 7, side * 0.40, 1.12, -0.42, 0, 0, Math.PI / 2), color: COL.ALLOY_DARK }); // Bar-end weight
        trim.push({ geo: mkBox(0.048, 0.042, 0.038, side * 0.21, 1.148, -0.45), color: COL.DARK }); // Brake master cylinder
        trim.push({ geo: mkBox(0.13, 0.013, 0.016, side * 0.27, 1.115, -0.49, 0, side * -0.18), color: isRetro ? COL.CHROME : COL.ALLOY }); // Brake lever
        trim.push({ geo: mkBox(0.09, 0.025, 0.055, side * 0.22, 0.41, 0.44), color: COL.ALLOY }); // Aluminum pillion footpeg
        trim.push({ geo: mkCyl(0.010, 0.010, 0.22, 6, side * 0.23, 1.22, -0.46, 0, 0, side * -0.42), color: isRetro ? COL.CHROME : COL.DARK });
        trim.push({
          geo: isRetro
            ? mkCyl(0.056, 0.056, 0.022, 10, side * 0.30, 1.32, -0.46, Math.PI / 2)
            : mkBox(0.13, 0.065, 0.028, side * 0.30, 1.32, -0.46, 0, side * -0.25),
          color: isRetro ? COL.CHROME : COL.DARK
        });
      }
      // License plate, rear mudguard, red reflector strip & rear pillion grab rail
      trim.push({ geo: mkBox(0.05, 0.26, 0.04, 0, 0.56, rZ + 0.18, 0.48), color: COL.DARK });
      trim.push({ geo: mkBox(0.22, 0.11, 0.025, 0, 0.50, rZ + 0.26, -0.18), color: COL.PLATE });
      trim.push({ geo: mkBox(0.16, 0.026, 0.02, 0, 0.59, rZ + 0.24, -0.18), color: COL.TL }); // Rear reflector
      trim.push({ geo: mkTorus(0.19, 0.018, 5, 12, 0, 0.90, rZ + 0.10, Math.PI / 2 - 0.12, 0, 0), color: isRetro ? COL.CHROME : COL.ALLOY_DARK }); // Grab rail

      if (modelId === 'gogoro') {
        // Gogoro 2 Delight: iconic smooth pill-capsule unibody + glowing stadium-oval halo LEDs!
        body.push(
          { geo: mkSphere(0.27, 12, 9, 0.90, 1.25, 0.88, 0, 0.74, -0.48) },
          { geo: mkSphere(0.28, 12, 9, 0.96, 0.80, 1.54, 0, 0.66, 0.36) },
          { geo: mkSphere(0.16, 10, 6, 0.68, 0.48, 1.35, 0, 0.50, fZ - 0.02) }
        );
        trim.push(
          { geo: mkSphere(0.22, 10, 7, 0.84, 0.38, 1.72, 0, 0.89, 0.28), color: COL.SEAT_BLK },
          { geo: mkTorus(0.11, 0.024, 6, 14, 0, 0.84, -0.71, 0, 0, 0), color: COL.HL },
          { geo: mkTorus(0.105, 0.024, 6, 14, 0, 0.76, 0.79, 0, 0, 0), color: COL.TL },
          { geo: mkBox(0.18, 0.07, 0.04, 0, 1.15, -0.46, -0.35), color: COL.DARK }
        );
      } else if (modelId === 'many') {
        // KYMCO Many 110: curvy retro wasp-waist + chrome trim + round headlight + cognac brown seat!
        body.push(
          { geo: mkSphere(0.26, 12, 9, 0.92, 1.28, 0.78, 0, 0.72, -0.48) },
          { geo: mkSphere(0.28, 12, 9, 0.98, 0.74, 1.38, 0, 0.62, 0.30) },
          { geo: mkSphere(0.15, 10, 6, 0.72, 0.44, 1.3, 0, 0.48, fZ) }
        );
        trim.push(
          { geo: mkSphere(0.21, 10, 7, 0.86, 0.36, 1.62, 0, 0.86, 0.25), color: COL.SEAT_BRN },
          { geo: mkCyl(0.115, 0.115, 0.07, 12, 0, 1.12, -0.52, Math.PI / 2), color: COL.CHROME },
          { geo: mkCyl(0.095, 0.095, 0.08, 12, 0, 1.12, -0.535, Math.PI / 2), color: COL.HL },
          { geo: mkBox(0.24, 0.08, 0.05, 0, 0.74, 0.69), color: COL.TL },
          { geo: mkTorus(0.19, 0.015, 5, 12, 0, 0.64, 0.60, Math.PI / 2 - 0.1), color: COL.CHROME }
        );
      } else if (modelId === 'drg') {
        // SYM DRGBT 158 龍: aggressive swept dragon nose + hollow cantilevered floating tail + exhaust!
        body.push(
          { geo: mkProfileExtrude([[-0.98, 0.78], ['q', -0.78, 1.02, -0.38, 1.08], [-0.26, 0.42], [-0.68, 0.48]], 0.46, 0.04, 2, 8) },
          { geo: mkProfileExtrude([[0.02, 0.72], ['q', 0.42, 0.92, 0.94, 0.96], [0.80, 0.76], [0.06, 0.56]], 0.40, 0.035, 2, 8) },
          { geo: mkBox(0.20, 0.08, 0.38, 0, 0.54, fZ - 0.02, 0.22) }
        );
        trim.push(
          { geo: mkBox(0.32, 0.11, 0.64, 0, 0.92, 0.28, -0.14), color: COL.SEAT_BLK },
          { geo: mkBox(0.26, 0.042, 0.07, 0, 0.79, -0.98), color: COL.DRL },
          { geo: mkBox(0.08, 0.13, 0.06, -0.13, 0.92, 0.88, -0.24), color: COL.TL },
          { geo: mkBox(0.08, 0.13, 0.06, 0.13, 0.92, 0.88, -0.24), color: COL.TL },
          { geo: mkCyl(0.062, 0.052, 0.58, 9, 0.23, 0.44, 0.56, Math.PI / 2 - 0.36), color: COL.DARK },
          { geo: mkBox(0.022, 0.08, 0.38, 0.285, 0.45, 0.54, -0.36), color: COL.CHROME },
          { geo: mkCyl(0.028, 0.028, 0.24, 7, -0.13, 0.48, 0.54, 0.45), color: COL.CALIPER_RED }
        );
      } else if (modelId === 'jetsl') {
        // SYM JET SL+ 158: angular racing cowl, twin fish-eye projectors, aero winglets, sport muffler!
        body.push(
          { geo: mkProfileExtrude([[-0.82, 0.62], ['q', -0.68, 1.00, -0.38, 1.08], [-0.30, 0.40], [-0.64, 0.44]], 0.48, 0.04, 2, 8) },
          { geo: mkBox(0.64, 0.08, 0.22, 0, 0.74, -0.68, 0.14) }, // front aero winglets
          { geo: mkProfileExtrude([[-0.06, 0.52], ['q', 0.36, 0.84, 0.84, 0.90], [0.78, 0.62], [0.02, 0.46]], 0.46, 0.035, 2, 8) },
          { geo: mkBox(0.20, 0.08, 0.36, 0, 0.52, fZ) }
        );
        trim.push(
          { geo: mkBox(0.35, 0.12, 0.72, 0, 0.88, 0.24, -0.06), color: COL.SEAT_BLK },
          { geo: mkCyl(0.068, 0.068, 0.06, 10, -0.11, 0.71, -0.78, Math.PI / 2), color: COL.HL },
          { geo: mkCyl(0.068, 0.068, 0.06, 10, 0.11, 0.71, -0.78, Math.PI / 2), color: COL.HL },
          { geo: mkBox(0.28, 0.08, 0.06, 0, 0.82, 0.82), color: COL.TL },
          { geo: mkCyl(0.065, 0.055, 0.52, 9, 0.23, 0.40, 0.54, Math.PI / 2 - 0.32), color: COL.DARK },
          { geo: mkBox(0.022, 0.08, 0.34, 0.285, 0.41, 0.52, -0.32), color: COL.CHROME },
          { geo: mkCyl(0.026, 0.026, 0.24, 6, -0.14, 0.48, 0.50, 0.22), color: COL.CALIPER_RED }
        );
      } else if (modelId === 'cygnus') {
        // YAMAHA 六代勁戰 125: sculpted muscular fairing, twin predator eyes & dual yellow rear shocks!
        body.push(
          { geo: mkProfileExtrude([[-0.80, 0.62], ['q', -0.68, 0.98, -0.38, 1.06], [-0.30, 0.40], [-0.62, 0.44]], 0.52, 0.045, 2, 8) },
          { geo: mkProfileExtrude([[-0.08, 0.52], ['q', 0.36, 0.84, 0.82, 0.86], [0.76, 0.58], [0.02, 0.44]], 0.48, 0.04, 2, 8) },
          { geo: mkBox(0.22, 0.08, 0.36, 0, 0.51, fZ) }
        );
        trim.push(
          { geo: mkBox(0.36, 0.13, 0.72, 0, 0.88, 0.24), color: COL.SEAT_BLK },
          { geo: mkBox(0.17, 0.065, 0.06, -0.14, 0.75, -0.76), color: COL.HL },
          { geo: mkBox(0.17, 0.065, 0.06, 0.14, 0.75, -0.76), color: COL.HL },
          { geo: mkBox(0.11, 0.085, 0.06, -0.13, 0.81, 0.80), color: COL.TL },
          { geo: mkBox(0.11, 0.085, 0.06, 0.13, 0.81, 0.80), color: COL.TL },
          // Dual yellow sport rear shock springs!
          { geo: mkCyl(0.026, 0.026, 0.24, 6, -0.16, 0.48, 0.52, 0.2), color: COL.SHOCK_YLW },
          { geo: mkCyl(0.026, 0.026, 0.24, 6, 0.16, 0.48, 0.52, 0.2), color: COL.SHOCK_YLW },
          { geo: mkCyl(0.064, 0.054, 0.54, 9, 0.24, 0.40, 0.54, Math.PI / 2 - 0.30), color: COL.DARK }
        );
      } else if (modelId === 'duke') {
        // SYM 全新迪爵 125 (早八菜籃版): smooth practical body + OPEN wire breakfast basket!
        body.push(
          { geo: mkProfileExtrude([[-0.70, 0.58], ['q', -0.60, 0.96, -0.34, 1.04], [-0.28, 0.38], [-0.56, 0.42]], 0.46, 0.04, 2, 8) },
          { geo: mkProfileExtrude([[-0.08, 0.48], [0.76, 0.82], [0.74, 0.54], [0.02, 0.42]], 0.45, 0.035, 2, 8) },
          { geo: mkBox(0.20, 0.08, 0.36, 0, 0.48, fZ) }
        );
        trim.push(
          { geo: mkBox(0.38, 0.13, 0.78, 0, 0.84, 0.26), color: COL.SEAT_BLK },
          { geo: mkBox(0.24, 0.12, 0.06, 0, 1.12, -0.54), color: COL.HL },
          { geo: mkBox(0.26, 0.08, 0.05, 0, 0.76, 0.75), color: COL.TL },
          // Open wire breakfast basket (never a solid black block!)
          { geo: mkBox(0.36, 0.022, 0.24, 0, 0.74, -0.72), color: COL.DARK },
          { geo: mkBox(0.36, 0.020, 0.020, 0, 0.94, -0.83), color: COL.DARK },
          { geo: mkBox(0.36, 0.020, 0.020, 0, 0.94, -0.61), color: COL.DARK },
          { geo: mkBox(0.020, 0.20, 0.020, -0.17, 0.84, -0.83), color: COL.DARK },
          { geo: mkBox(0.020, 0.20, 0.020, 0.17, 0.84, -0.83), color: COL.DARK },
          { geo: mkBox(0.16, 0.13, 0.14, -0.04, 0.82, -0.72), color: 0xf4a261 }, // Breakfast bag!
          // Silver rear grab rack
          { geo: mkBox(0.32, 0.03, 0.24, 0, 0.86, 0.78), color: COL.ALLOY }
        );
      } else {
        // SYM MMBCU 曼巴 158 GT Sport-Tourer (sculpted European GT fairing matching hero mmbcu.js!)
        body.push(
          { geo: mkProfileExtrude([[-0.98, 0.76], ['q', -0.82, 1.04, -0.40, 1.12], [-0.30, 0.42], [-0.68, 0.46]], 0.52, 0.055, 2, 10) },
          { geo: mkProfileExtrude([[-0.08, 0.54], ['q', 0.44, 0.86, 0.94, 0.90], [0.84, 0.60], [0.02, 0.44]], 0.50, 0.05, 2, 10) },
          { geo: mkBox(0.22, 0.09, 0.42, 0, 0.52, fZ - 0.04, 0.18) }
        );
        trim.push(
          { geo: mkBox(0.38, 0.14, 0.80, 0, 0.87, 0.28, -0.06), color: COL.SEAT_BLK },
          { geo: mkBox(0.18, 0.11, 0.07, 0, 0.75, -0.96), color: COL.HL },
          { geo: mkBox(0.20, 0.042, 0.06, -0.17, 0.87, -0.92, 0.15, 0.38, 0.32), color: COL.DRL },
          { geo: mkBox(0.20, 0.042, 0.06, 0.17, 0.87, -0.92, 0.15, -0.38, -0.32), color: COL.DRL },
          { geo: mkBox(0.32, 0.22, 0.035, 0, 1.24, -0.58, -0.42), color: COL.GLASS },
          { geo: mkBox(0.052, 0.16, 0.07, -0.14, 0.87, 0.95, -0.22, 0, -0.32), color: COL.TL },
          { geo: mkBox(0.052, 0.16, 0.07, 0.14, 0.87, 0.95, -0.22, 0, 0.32), color: COL.TL },
          { geo: mkCyl(0.068, 0.055, 0.62, 10, 0.24, 0.40, 0.66, Math.PI / 2 - 0.34), color: COL.DARK },
          { geo: mkBox(0.025, 0.09, 0.42, 0.30, 0.42, 0.64, -0.34), color: COL.CHROME },
          { geo: mkCyl(0.028, 0.028, 0.24, 6, -0.14, 0.48, 0.56, 0.42), color: COL.CALIPER_RED }
        );
      }
    }

    return { body, trim };
  }

  function makeSpinWheelGroup(rad, width, isAudi, isSteel, isCar) {
    const wg = new THREE.Group();
    const parts = [];
    if (isCar) pushCarWheelParts(parts, 0, 0, 0, rad, width, isAudi, isSteel);
    else pushScooterWheelParts(parts, 0, 0, rad, width, false);
    const geo = mergeColoredParts(parts);
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.38 });
    wg.add(new THREE.Mesh(geo, mat));
    return wg;
  }

  function createHeroVehicle(modelId, colorHex, plate, withLight = false) {
    const spec = MODELS[modelId] || MODELS.mmbcu;
    const cHex = (colorHex !== undefined && colorHex !== null) ? colorHex : spec.colors[0].hex;
    const cObj = nearestColorObj(modelId, cHex);
    const plateStr = plate || randPlate(spec.platePrefix);

    if (modelId === 'mmbcu' && window.NSYSU.mmbcu) {
      const cwMap = { 0x2c5c46: 'mambaGreen', 0xdce3e8: 'pearlWhite', 0x20252c: 'obsidianBlack', 0x2d4f6b: 'steelBlue' };
      const mm = window.NSYSU.mmbcu.createMMBCU({
        colorway: cwMap[cHex] || 'mambaGreen',
        lod: withLight ? 'high' : 'low',
        withLight,
        plate: plateStr
      });
      const smokeGroup = attachDamageSmoke(mm.group, false);
      return {
        group: mm.group, bodyMat: mm.bodyMat, tailMat: mm.tailMat, revMat: null, smokeGroup, headlight: mm.headlight,
        wheelF: mm.wheelF, wheelR: mm.wheelR, wheels: [mm.wheelF, mm.wheelR], steerWheels: [], steerGrp: mm.steerGrp,
        spec, modelId, colorHex: cHex, colorName: cObj.name, plate: plateStr
      };
    }

    const root = new THREE.Group();
    const isCar = (spec.kind === 'car');
    const bodyMat = new THREE.MeshStandardMaterial({
      color: cHex,
      roughness: isCar ? (modelId === 'audi_a6' ? 0.14 : 0.22) : 0.22,
      metalness: isCar ? (modelId === 'audi_a6' ? 0.72 : 0.52) : 0.46,
      envMapIntensity: isCar ? (modelId === 'audi_a6' ? 1.05 : 0.85) : 0.85
    });
    const trimMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.44, envMapIntensity: 0.90 });
    const tailMat = new THREE.MeshStandardMaterial({ color: 0xff2b2b, emissive: 0xd90000, emissiveIntensity: 1.4, roughness: 0.2 });

    const mp = buildModelParts(modelId);
    const bodyMesh = new THREE.Mesh(mergeColoredParts(mp.body), bodyMat);
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    root.add(bodyMesh);
    const trimMesh = new THREE.Mesh(mergeColoredParts(mp.trim), trimMat);
    trimMesh.receiveShadow = true;
    root.add(trimMesh);

    // Extra emissive brake-light & reverse backup light overlay strips!
    let wheels = [];
    let steerWheels = [];
    let wheelF = null, wheelR = null;
    let revMat = null;
    if (isCar) {
      const wb = spec.wheelBase || 1.35;
      const wxOff = modelId === 'audi_a6' ? 0.86 : (modelId === 'pickup' ? 0.78 : 0.81);
      const isAudi = (modelId === 'audi_a6');
      const isSteel = (modelId === 'pickup');
      const wRad = spec.wheelRad || 0.34;
      const wWidth = isAudi ? 0.24 : 0.21;
      for (const [sx, wz] of [[-wxOff, -wb], [wxOff, -wb], [-wxOff, wb], [wxOff, wb]]) {
        const knuckle = new THREE.Group();
        knuckle.position.set(sx, wRad, wz);
        const w = makeSpinWheelGroup(wRad, wWidth, isAudi, isSteel, true);
        if (sx < 0) w.rotation.y = Math.PI;
        knuckle.add(w);
        root.add(knuckle);
        wheels.push(w);
        if (wz < 0) steerWheels.push(knuckle);
      }
      wheelF = wheels[0]; wheelR = wheels[2];

      // Crisp rear brake bar overlay + white LED reverse backup lights + canvas-textured license plate!
      const rearZ = modelId === 'audi_a6' ? 2.52 : (modelId === 'pickup' ? 2.05 : 2.33);
      const tlY = modelId === 'audi_a6' ? 0.81 : (modelId === 'pickup' ? 0.58 : 0.78);
      revMat = new THREE.MeshStandardMaterial({
        color: 0xe6edf2, emissive: 0xffffff, emissiveIntensity: 0.0, roughness: 0.2
      });
      for (const side of [-1, 1]) {
        const brake = new THREE.Mesh(new THREE.BoxGeometry(modelId === 'audi_a6' ? 0.46 : 0.34, 0.085, 0.025), tailMat);
        brake.position.set(side * (modelId === 'audi_a6' ? 0.64 : 0.58), tlY, rearZ);
        root.add(brake);
        const rev = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.065, 0.028), revMat);
        rev.position.set(side * (modelId === 'audi_a6' ? 0.34 : 0.32), tlY, rearZ + 0.005);
        root.add(rev);
      }
      if (window.NSYSU.textures && window.NSYSU.textures.getVehiclePlateAndBadgeTexture) {
        const pTex = window.NSYSU.textures.getVehiclePlateAndBadgeTexture(
          plateStr,
          modelId === 'audi_a6' ? 'A6' : '',
          modelId === 'audi_a6' ? '40 TFSI' : ''
        );
        const pMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.20), new THREE.MeshBasicMaterial({ map: pTex }));
        pMesh.position.set(0, modelId === 'audi_a6' ? 0.62 : (modelId === 'pickup' ? 0.48 : 0.58), rearZ + 0.02);
        root.add(pMesh);
        // Matching front license plate!
        const fPlateTex = window.NSYSU.textures.getVehiclePlateAndBadgeTexture(plateStr, '', '');
        const fZ = modelId === 'audi_a6' ? -2.53 : (modelId === 'pickup' ? -2.09 : -2.33);
        const fpMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.155), new THREE.MeshBasicMaterial({ map: fPlateTex }));
        fpMesh.position.set(0, modelId === 'audi_a6' ? 0.43 : (modelId === 'pickup' ? 0.42 : 0.40), fZ);
        fpMesh.rotation.y = Math.PI;
        root.add(fpMesh);
      }
    } else {
      const fZ = (modelId === 'mmbcu' || modelId === 'drg') ? -0.72 : -0.64;
      const rZ = (modelId === 'mmbcu' || modelId === 'drg') ? 0.72 : 0.64;
      const wRad = spec.wheelRad || 0.23;
      wheelF = makeSpinWheelGroup(wRad, 0.13, false, false, false);
      wheelF.position.set(0, wRad + 0.04, fZ);
      root.add(wheelF);
      wheelR = makeSpinWheelGroup(wRad, 0.14, false, false, false);
      wheelR.position.set(0, wRad + 0.04, rZ);
      root.add(wheelR);
      wheels = [wheelF, wheelR];
      const br = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.07, 0.04), tailMat);
      br.position.set(0, 0.80, rZ + 0.14);
      root.add(br);
    }

    let headlight = null;
    if (withLight) {
      headlight = new THREE.SpotLight(0xfff5dc, 0, isCar ? 96 : 62, Math.PI / 4.4, 0.44, 1.1);
      headlight.position.set(0, isCar ? 0.78 : 0.88, isCar ? -2.45 : -0.88);
      headlight.target.position.set(0, 0.08, -24);
      root.add(headlight);
      root.add(headlight.target);
    }

    const smokeGroup = attachDamageSmoke(root, isCar);
    return {
      group: root, bodyMat, tailMat, revMat, smokeGroup, headlight,
      wheelF, wheelR, wheels, steerWheels, steerGrp: new THREE.Group(),
      spec, modelId, colorHex: cHex, colorName: cObj.name, plate: plateStr
    };
  }

  function prepare(data, terrainApi) {
    lots = [];
    carLots = [];
    parkedSlots = [];
    parkedGrid.clear();
    prepared = false;

    for (const def of PARKING_LOT_DEFS) {
      const cellW = 1.06; // Real Taiwanese campus scooter stall width!
      const depth = def.rows >= 4 ? 15.0 : 7.6;
      const width = def.cols * cellW + 2.0;
      const y = Math.max(1.5, terrainApi.getRawDemHeight(def.x, def.z));
      lots.push({ ...def, isOfficial: true, isCarOnly: false, cellW, width, depth, yaw: def.yawHint || 0, y, cap: def.cols * def.rows });
    }
    for (const def of CAR_LOT_DEFS) {
      const cellW = 2.85;
      const depth = 6.2;
      const width = def.cols * cellW + 1.8;
      const y = Math.max(1.5, terrainApi.getRawDemHeight(def.x, def.z));
      carLots.push({ ...def, isOfficial: true, isCarOnly: true, cellW, width, depth, yaw: def.yawHint || 0, y, cap: def.cols });
    }
    prepared = true;
  }

  function smoothstep(e0, e1, x) {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  }

  function isPointInParkingLot(x, z, pad = 2.0) {
    const all = lots.concat(carLots);
    for (let i = 0; i < all.length; i++) {
      const lt = all[i];
      const relX = x - lt.x, relZ = z - lt.z;
      const cos = Math.cos(lt.yaw), sin = Math.sin(lt.yaw);
      const lx = relX * cos - relZ * sin;
      const lz = relX * sin + relZ * cos;
      if (Math.abs(lx) < lt.width * 0.5 + pad && Math.abs(lz) < lt.depth * 0.5 + pad) return true;
    }
    return false;
  }

  function getLotGradedHeight(x, z, h) {
    if (!prepared) return h;
    const all = lots.concat(carLots);
    let bestW = 0, wSum = 0, hSum = 0;
    for (let i = 0; i < all.length; i++) {
      const lt = all[i];
      if (lt.underViaduct) continue; // Under-bridge pocket is graded by roads.getGradedHeight!
      const flatR = Math.max(lt.width, lt.depth) * 0.52 + 1.2;
      const blendR = flatR + 9.0;
      const d = Math.hypot(x - lt.x, z - lt.z);
      if (d >= blendR) continue;
      const w = 1.0 - smoothstep(flatR, blendR, d);
      wSum += w;
      hSum += lt.y * w;
      if (w > bestW) bestW = w;
    }
    if (bestW <= 0 || wSum <= 1e-6) return h;
    return h * (1 - bestW) + (hSum / wSum) * bestW;
  }

  function buildInstancedPools() {
    const counts = {};
    for (const id of Object.keys(MODELS)) counts[id] = 0;
    for (const s of parkedSlots) counts[s.modelId] = (counts[s.modelId] || 0) + 1;

    instPools = {};
    for (const modelId of Object.keys(MODELS)) {
      const maxCount = (counts[modelId] || 0) + 48;
      const spec = MODELS[modelId];
      const mp = buildModelParts(modelId);
      const bodyGeo = mergeColoredParts(mp.body);
      const trimGeo = mergeColoredParts(mp.trim);
      const bodyMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: spec.kind === 'car' ? (modelId === 'audi_a6' ? 0.14 : 0.22) : 0.22,
        metalness: spec.kind === 'car' ? (modelId === 'audi_a6' ? 0.72 : 0.52) : 0.46,
        envMapIntensity: spec.kind === 'car' ? (modelId === 'audi_a6' ? 1.05 : 0.85) : 0.85
      });
      const trimMat = new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.36,
        metalness: 0.42,
        envMapIntensity: 0.88
      });
      const bodyMesh = new THREE.InstancedMesh(bodyGeo, bodyMat, maxCount);
      const trimMesh = new THREE.InstancedMesh(trimGeo, trimMat, maxCount);
      bodyMesh.castShadow = true;
      bodyMesh.receiveShadow = true;
      trimMesh.receiveShadow = true;
      bodyMesh.frustumCulled = false;
      trimMesh.frustumCulled = false;
      for (let i = 0; i < maxCount; i++) {
        bodyMesh.setMatrixAt(i, zeroMat);
        trimMesh.setMatrixAt(i, zeroMat);
        bodyMesh.setColorAt(i, tmpColor.setHex(spec.colors[0].hex));
      }
      bodyMesh.instanceMatrix.needsUpdate = true;
      trimMesh.instanceMatrix.needsUpdate = true;
      if (bodyMesh.instanceColor) bodyMesh.instanceColor.needsUpdate = true;
      grp.add(bodyMesh);
      grp.add(trimMesh);
      instPools[modelId] = { bodyMesh, trimMesh, nextIdx: 0, maxCount };
    }
    for (const s of parkedSlots) assignPoolSlot(s);
  }

  function assignPoolSlot(s) {
    const pool = instPools[s.modelId];
    if (!pool || pool.nextIdx >= pool.maxCount) return false;
    s.poolIdx = pool.nextIdx++;
    updateSlotMatrix(s);
    return true;
  }

  function updateSlotMatrix(s) {
    const pool = instPools[s.modelId];
    if (!pool || s.poolIdx === undefined) return;
    if (s.active) {
      const lean = s.tipped ? 1.28 : (s.kind === 'scooter' ? -0.055 : (s.modelId === 'youbike' ? 0.04 : 0));
      dummy.position.set(s.x, s.tipped ? s.y + 0.12 : s.y, s.z);
      dummy.rotation.set(0, s.yaw, lean);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      pool.bodyMesh.setMatrixAt(s.poolIdx, dummy.matrix);
      pool.trimMesh.setMatrixAt(s.poolIdx, dummy.matrix);
      pool.bodyMesh.setColorAt(s.poolIdx, tmpColor.setHex(s.colorHex));
      if (pool.bodyMesh.instanceColor) pool.bodyMesh.instanceColor.needsUpdate = true;
    } else {
      pool.bodyMesh.setMatrixAt(s.poolIdx, zeroMat);
      pool.trimMesh.setMatrixAt(s.poolIdx, zeroMat);
    }
    pool.bodyMesh.instanceMatrix.needsUpdate = true;
    pool.trimMesh.instanceMatrix.needsUpdate = true;
  }

  function addParkedEntry(modelId, x, y, z, yaw, colorHex, plateOverride) {
    const spec = MODELS[modelId] || MODELS.mmbcu;
    const cObj = colorHex !== undefined ? nearestColorObj(modelId, colorHex) : pick(spec.colors);
    const entry = {
      id: 'pk_' + parkedSlots.length,
      modelId, kind: spec.kind, spec,
      colorHex: cObj.hex, colorName: cObj.name,
      plate: plateOverride || randPlate(spec.platePrefix),
      x, y, z, yaw,
      active: true,
      colRadius: spec.colRadius,
      _gridKey: null
    };
    parkedSlots.push(entry);
    registerInGrid(entry);
    return entry;
  }

  function buildLotVisuals(lot, meshH) {
    const tx = window.NSYSU.textures;
    const cy = meshH(lot.x, lot.z) + 0.085;
    lot.deckY = cy;
    const cosY = Math.cos(lot.yaw), sinY = Math.sin(lot.yaw);
    const toWorld = (lx, lz) => [lot.x + lx * cosY + lz * sinY, lot.z - lx * sinY + lz * cosY];
    const hw = lot.width * 0.5, hd = lot.depth * 0.5;

    // Drape parking lot pad strictly onto terrain.json triangles (ZERO buried corners or floating crests!)
    if (window.NSYSU.terrain && window.NSYSU.terrain.drapePolyToAcc) {
      const lotAcc = { pos: [], uv: [], idx: [] };
      const cTL = toWorld(-hw, -hd), cTR = toWorld(hw, -hd), cBR = toWorld(hw, hd), cBL = toWorld(-hw, hd);
      window.NSYSU.terrain.drapePolyToAcc([
        [cTL[0], cTL[1], 0, 1],
        [cTR[0], cTR[1], 1, 1],
        [cBR[0], cBR[1], 1, 0],
        [cBL[0], cBL[1], 0, 0]
      ], 0.085, lotAcc, 0);
      if (lotAcc.idx.length >= 3) {
        const padGeo = new THREE.BufferGeometry();
        padGeo.setAttribute('position', new THREE.Float32BufferAttribute(lotAcc.pos, 3));
        padGeo.setAttribute('uv', new THREE.Float32BufferAttribute(lotAcc.uv, 2));
        padGeo.setIndex(lotAcc.idx);
        padGeo.computeVertexNormals();
        const pad = new THREE.Mesh(padGeo, new THREE.MeshStandardMaterial({
          map: tx.getParkingLotTexture(lot.cols, lot.rows, lot.isCarOnly),
          roughness: 0.88, side: THREE.DoubleSide,
          polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3
        }));
        pad.renderOrder = 3;
        pad.receiveShadow = true;
        grp.add(pad);
      }
    } else {
      const padGeo = new THREE.PlaneGeometry(lot.width, lot.depth);
      padGeo.rotateX(-Math.PI / 2);
      const pad = new THREE.Mesh(padGeo, new THREE.MeshStandardMaterial({
        map: tx.getParkingLotTexture(lot.cols, lot.rows, lot.isCarOnly),
        roughness: 0.88, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3
      }));
      pad.position.set(lot.x, cy, lot.z);
      pad.rotation.y = lot.yaw;
      pad.renderOrder = 3; pad.receiveShadow = true;
      grp.add(pad);
    }

    // Sleek 4.8m high translucent frosted polycarbonate carports anchored flush to terrain at every post!
    if (lot.hasCanopy) {
      const canGrp = new THREE.Group();
      const maxCornerY = Math.max(
        meshH(...toWorld(-hw, -hd)), meshH(...toWorld(hw, -hd)),
        meshH(...toWorld(hw, hd)), meshH(...toWorld(-hw, hd)), meshH(lot.x, lot.z)
      );
      const roofWorldY = maxCornerY + 4.4;
      const roofMat = new THREE.MeshStandardMaterial({ color: 0x8fb0c9, roughness: 0.35, metalness: 0.25, transparent: true, opacity: 0.62 });
      const beamMat = new THREE.MeshStandardMaterial({ color: 0x3b444e, roughness: 0.55, metalness: 0.65 });
      const roof = new THREE.Mesh(new THREE.BoxGeometry(lot.width + 0.6, 0.14, lot.depth + 0.4), roofMat);
      roof.position.set(lot.x, roofWorldY, lot.z);
      roof.rotation.y = lot.yaw;
      roof.castShadow = true; roof.receiveShadow = true;
      canGrp.add(roof);
      for (const sx of [-lot.width * 0.47, 0, lot.width * 0.47]) {
        for (const sz of [-lot.depth * 0.46, lot.depth * 0.46]) {
          const [px, pz] = toWorld(sx, sz);
          const pyBot = meshH(px, pz) - 0.15;
          const postH = Math.max(1.5, roofWorldY - pyBot);
          const p = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.11, postH, 8), beamMat);
          p.position.set(px, pyBot + postH * 0.5, pz);
          canGrp.add(p);
        }
      }
      grp.add(canGrp);
    }

    // Authentic NSYSU Blue P Signboard
    const lxS = lot.width * 0.5 + 0.9, lzS = lot.depth * 0.42;
    const sx = lot.x + lxS * cosY + lzS * sinY;
    const sz = lot.z - lxS * sinY + lzS * cosY;
    const sy = meshH(sx, sz) + 0.05;
    const signGrp = new THREE.Group();
    signGrp.position.set(sx, sy, sz);
    signGrp.rotation.y = lot.yaw;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 2.9, 8), new THREE.MeshStandardMaterial({ color: 0x5c646d, roughness: 0.5, metalness: 0.6 }));
    post.position.y = 1.45; signGrp.add(post);
    const subLabel = lot.isCarOnly ? `汽車格 · ${lot.cap}車位` : `機車格 · ${lot.cap}車位`;
    const sTex = tx.getParkingSignTexture(lot.id, lot.name, subLabel);
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.96, 0.08), [
      new THREE.MeshStandardMaterial({ color: 0x1456a0 }), new THREE.MeshStandardMaterial({ color: 0x1456a0 }),
      new THREE.MeshStandardMaterial({ color: 0x1456a0 }), new THREE.MeshStandardMaterial({ color: 0x1456a0 }),
      new THREE.MeshBasicMaterial({ map: sTex }), new THREE.MeshBasicMaterial({ map: sTex })
    ]);
    board.position.y = 2.75; signGrp.add(board);
    grp.add(signGrp);

    // Populate authentic tightly packed NSYSU campus scooter rows (~78% natural occupancy) & car zones!
    const rowFracs = lot.rows >= 4 ? [-0.39, -0.09, 0.09, 0.39] : (lot.rows >= 2 ? [-0.32, 0.32] : [0]);
    for (let ri = 0; ri < rowFracs.length; ri++) {
      for (let c = 0; c < lot.cols; c++) {
        if (!lot.hasVipA6 && Math.random() < (lot.isCarOnly ? 0.16 : 0.22) && !(c === 0 && ri === 0)) continue;
        const lx = -lot.width * 0.5 + (lot.isCarOnly ? 0.9 : 1.0) + (c + 0.5) * lot.cellW;
        const lz = rowFracs[ri] * lot.depth;
        const wx = lot.x + lx * cosY + lz * sinY;
        const wz = lot.z - lx * sinY + lz * cosY;
        const vy = meshH(wx, wz) + 0.095;
        const faceOut = (ri === 0 || ri === 2) ? Math.PI : 0;
        const vYaw = lot.yaw + faceOut + (Math.random() - 0.5) * (lot.isCarOnly ? 0.03 : 0.08);

        if (lot.isCarOnly) {
          if (lot.hasVipA6 && c === 0) {
            // User's beloved Audi A6 Sedan 40 TFSI 2.0L (Daytona Gray, AUD-4020)!
            addParkedEntry('audi_a6', wx, vy, wz, vYaw, 0x4b525c, 'AUD-4020');
          } else if (lot.hasVipA6 && c === 1) {
            addParkedEntry('audi_a6', wx, vy, wz, vYaw, 0xf2f5f9, 'AUD-2024');
          } else {
            const cr = Math.random();
            const mId = cr < 0.28 ? 'audi_a6' : (cr < 0.78 ? 'sedan' : 'pickup');
            addParkedEntry(mId, wx, vy, wz, vYaw);
          }
        } else {
          addParkedEntry(randomScooterModel(), wx, vy, wz, vYaw);
        }
      }
    }
  }

  function buildYouBikeDocks(meshH) {
    const dockMat = new THREE.MeshStandardMaterial({ color: 0xf4a01c, roughness: 0.45, metalness: 0.2 });
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x3b424c, roughness: 0.85 });
    for (const st of YOUBIKE_DOCK_DEFS) {
      const sy = meshH(st.x, st.z) + 0.24;
      const g = new THREE.Group();
      g.position.set(st.x, sy, st.z);
      g.rotation.y = st.yaw;
      const len = st.count * 1.45 + 1.2;
      const base = new THREE.Mesh(new THREE.BoxGeometry(len, 0.14, 1.8), baseMat);
      base.position.y = 0.05; g.add(base);
      const cosY = Math.cos(st.yaw), sinY = Math.sin(st.yaw);
      for (let i = 0; i < st.count; i++) {
        const lx = -len * 0.5 + 1.1 + i * 1.45;
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.88, 0.22), dockMat);
        pillar.position.set(lx, 0.46, -0.62); g.add(pillar);
        const wx = st.x + lx * cosY;
        const wz = st.z - lx * sinY;
        addParkedEntry('youbike', wx, sy + 0.06, wz, st.yaw, i % 2 === 0 ? 0xf5be2a : 0xf08524);
      }
      grp.add(g);
    }
  }

  function spawnTraffic(meshH) {
    const loops = [
      { pts: [[-96, 240], [-104, 120], [-112, 0], [-114, -108], [-106, -168], [-94, -182], [-106, -196], [-118, -182], [-114, -108], [-108, 25], [-92, 165], [-66, 246]] },
      { pts: [[-120, -185], [-168, -212], [-212, -278], [-234, -396], [-262, -495], [-310, -525], [-380, -580], [-250, -505], [-225, -390], [-204, -274], [-160, -206]] },
      { pts: [[14, 248], [-58, 248], [-132, 248], [-192, 340], [-218, 466], [-320, 440], [-420, 408], [-210, 462], [-125, 258], [-20, 258], [60, 258]] },
      { pts: [[-92, -182], [-56, -158], [22, -160], [112, -165], [196, -152], [238, -142], [185, -160], [95, -156], [20, -158], [-52, -156], [-86, -172]] },
      { pts: [[-265, -525], [-310, -622], [-348, -765], [-438, -812], [-490, -838], [-440, -814], [-342, -762], [-304, -618]] }
    ];
    const roster = [
      { loop: 0, modelId: 'audi_a6' }, { loop: 0, modelId: 'jetsl' },
      { loop: 0, modelId: 'gogoro' },  { loop: 0, modelId: 'mmbcu' },
      { loop: 1, modelId: 'drg' },     { loop: 1, modelId: 'cygnus' },
      { loop: 1, modelId: 'pickup' },  { loop: 2, modelId: 'audi_a6' },
      { loop: 2, modelId: 'many' },    { loop: 2, modelId: 'sedan' },
      { loop: 3, modelId: 'mmbcu' },   { loop: 3, modelId: 'gogoro' },
      { loop: 4, modelId: 'jetsl' },   { loop: 4, modelId: 'duke' }
    ];
    const curves = loops.map(lp => new THREE.CatmullRomCurve3(lp.pts.map(p => new THREE.Vector3(p[0], 0, p[1])), true, 'centripetal', 0.45));

    trafficAgents = [];
    for (let i = 0; i < roster.length; i++) {
      const r = roster[i];
      const spec = MODELS[r.modelId];
      const colObj = pick(spec.colors);
      const plate = randPlate(spec.platePrefix);
      const hero = createHeroVehicle(r.modelId, colObj.hex, plate, false);
      let rider = null;
      if (spec.kind === 'scooter' && window.NSYSU.character) {
        rider = window.NSYSU.character.createCharacter({ shirtColor: pick(['#2b6cb0', '#c53030', '#2f855a', '#d69e2e', '#6b46c1', '#38b2ac']) });
        rider.group.position.set(0, 0.24, 0.16);
        hero.group.add(rider.group);
      }
      const curve = curves[r.loop];
      const t = (i * 0.23) % 1;
      const p0 = curve.getPointAt(t);
      const y0 = meshH(p0.x, p0.z) + 0.28;
      hero.group.position.set(p0.x, y0, p0.z);
      grp.add(hero.group);
      trafficAgents.push({
        id: 'tr_' + i, curve, t,
        speedT: spec.kind === 'car' ? 0.011 : 0.016,
        speedScale: 1, honkCd: 0, hitTimer: 0, curSpd: 0,
        modelId: r.modelId, spec,
        colorHex: colObj.hex, colorName: colObj.name, plate,
        hero, rider, x: p0.x, y: y0, z: p0.z, yaw: 0
      });
    }
  }

  function build(scene, terrainApi) {
    if (!prepared) return;
    grp = new THREE.Group();
    const meshH = (x, z) => terrainApi.getMeshHeight ? terrainApi.getMeshHeight(x, z) : terrainApi.getTerrainHeight(x, z);

    for (const lot of lots) buildLotVisuals(lot, meshH);
    for (const lot of carLots) buildLotVisuals(lot, meshH);
    buildYouBikeDocks(meshH);
    buildInstancedPools();
    spawnTraffic(meshH);

    targetRing = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 1.48, 32),
      new THREE.MeshBasicMaterial({ color: 0x38f2ff, side: THREE.DoubleSide, transparent: true, opacity: 0.85, depthWrite: false })
    );
    targetRing.rotation.x = -Math.PI / 2;
    targetRing.visible = false;
    targetRing.renderOrder = 8;
    grp.add(targetRing);

    initSparkPool();
    scene.add(grp);
    built = true;
  }

  // O(1) spatial-hashed collision across 1,200+ parked scooters & cars (with GTA scooter knock-over!)
  function resolveParkedCollision(x, z, y, radius, speed = 0) {
    if (!built) return { x, z, hit: false, nx: 0, nz: 0, knockedOver: false, targetName: '', isScooter: false };
    let cx = x, cz = z;
    let hit = false, hNx = 0, hNz = 0, knockedOver = false, targetName = '', isScooter = false;
    const gx0 = Math.floor((cx - 4) / GRID_CELL);
    const gx1 = Math.floor((cx + 4) / GRID_CELL);
    const gz0 = Math.floor((cz - 4) / GRID_CELL);
    const gz1 = Math.floor((cz + 4) / GRID_CELL);
    for (let pass = 0; pass < 2; pass++) {
      for (let gx = gx0; gx <= gx1; gx++) {
        for (let gz = gz0; gz <= gz1; gz++) {
          const arr = parkedGrid.get(gridKey(gx, gz));
          if (!arr) continue;
          for (let i = 0; i < arr.length; i++) {
            const s = arr[i];
            if (!s.active || Math.abs(y - s.y) > 2.0) continue;
            const dx = cx - s.x, dz = cz - s.z;
            const minR = radius + s.colRadius * 0.66;
            if (Math.abs(dx) > minR || Math.abs(dz) > minR) continue;
            const d = Math.hypot(dx, dz);
            if (d < minR) {
              const nx = d < 0.001 ? 1 : dx / d;
              const nz = d < 0.001 ? 0 : dz / d;
              const push = minR - d;
              cx += nx * push; cz += nz * push;
              if (!hit) {
                hit = true; hNx = nx; hNz = nz;
                targetName = s.spec ? s.spec.short : '車輛';
                isScooter = (s.kind !== 'car');
              }
              if (speed > 4.0 && s.kind !== 'car' && !s.tipped) {
                s.tipped = true;
                unregisterFromGrid(s);
                s.x -= nx * 0.65;
                s.z -= nz * 0.65;
                registerInGrid(s);
                updateSlotMatrix(s);
                knockedOver = true;
              }
            }
          }
        }
      }
    }
    return { x: cx, z: cz, hit, nx: hNx, nz: hNz, knockedOver, targetName, isScooter };
  }

  function resolveTrafficCollision(px, py, pz, pRad, pVx, pVz) {
    if (!built) return { hit: false };
    let cx = px, cz = pz;
    for (let i = 0; i < trafficAgents.length; i++) {
      const ag = trafficAgents[i];
      if (Math.abs(py - ag.y) > 2.6) continue;
      const agRad = ag.spec.kind === 'car' ? 1.75 : 0.95;
      const minR = pRad + agRad;
      const dx = cx - ag.x, dz = cz - ag.z;
      const d = Math.hypot(dx, dz);
      if (d < minR) {
        const nx = d < 0.001 ? 1 : dx / d;
        const nz = d < 0.001 ? 0 : dz / d;
        const push = minR - d + 0.08;
        cx += nx * push; cz += nz * push;
        const relSpd = -(pVx * nx + pVz * nz);
        const impSpd = Math.max(relSpd, ag.curSpd * 0.6 + Math.hypot(pVx, pVz) * 0.5);
        ag.hitTimer = 2.6;
        ag.curSpd = 0;
        ag.speedScale = 0;
        return {
          hit: true, x: cx, z: cz, nx, nz, impSpd,
          targetName: ag.spec.short,
          isCar: ag.spec.kind === 'car'
        };
      }
    }
    return { hit: false };
  }

  function findNearestClaimable(px, pz, maxDist = 5.6) {
    if (!built) return null;
    let best = null;
    let bestD = maxDist;
    const gx0 = Math.floor((px - 6) / GRID_CELL);
    const gx1 = Math.floor((px + 6) / GRID_CELL);
    const gz0 = Math.floor((pz - 6) / GRID_CELL);
    const gz1 = Math.floor((pz + 6) / GRID_CELL);

    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const arr = parkedGrid.get(gridKey(gx, gz));
        if (!arr) continue;
        for (let i = 0; i < arr.length; i++) {
          const s = arr[i];
          if (!s.active) continue;
          const d = Math.hypot(px - s.x, pz - s.z);
          if (d < Math.min(4.2, bestD)) {
            bestD = d;
            const star = s.modelId === 'audi_a6' ? '★ 駕駛愛車 ' : '騎走 ';
            best = {
              type: 'parked', entry: s, dist: d, x: s.x, y: s.y, z: s.z,
              promptLabel: `按 [F] / [E] ${star}${s.spec.name}（${s.colorName} · ${s.plate}）`
            };
          }
        }
      }
    }
    for (let i = 0; i < trafficAgents.length; i++) {
      const ag = trafficAgents[i];
      const d = Math.hypot(px - ag.x, pz - ag.z);
      if (d < bestD) {
        bestD = d;
        best = {
          type: 'traffic', entry: ag, dist: d, x: ag.x, y: ag.y, z: ag.z,
          promptLabel: `按 [F] / [E] 攔下借騎 ${ag.spec.name}（${ag.colorName} · ${ag.plate}）`
        };
      }
    }
    return best;
  }

  function spawnDisplacedNpc(x, y, z, yaw, shirtColor) {
    if (!window.NSYSU.character || !grp) return;
    const parts = window.NSYSU.character.createCharacter({ shirtColor: shirtColor || '#e06655' });
    parts.group.position.set(x + Math.cos(yaw) * 1.9, y, z - Math.sin(yaw) * 1.9);
    parts.group.rotation.y = yaw + Math.PI * 0.5;
    grp.add(parts.group);
    displacedNpcs.push({ parts, life: 16, phase: 0, baseY: y });
  }

  function claimVehicle(cand) {
    if (!cand) return null;
    if (cand.type === 'parked') {
      const s = cand.entry;
      s.active = false;
      unregisterFromGrid(s);
      updateSlotMatrix(s);
      return { modelId: s.modelId, colorHex: s.colorHex, colorName: s.colorName, plate: s.plate, spec: s.spec };
    } else if (cand.type === 'traffic') {
      const ag = cand.entry;
      const out = { modelId: ag.modelId, colorHex: ag.colorHex, colorName: ag.colorName, plate: ag.plate, spec: ag.spec };
      spawnDisplacedNpc(ag.x, ag.y, ag.z, ag.yaw, '#e87a52');
      const lines = HIJACK_TOASTS[ag.modelId] || ['「欸同學借你騎記得停回停車場！」'];
      if (window.NSYSU.ui) window.NSYSU.ui.toast(pick(lines));
      if (window.NSYSU.audio && window.NSYSU.audio.playHorn) window.NSYSU.audio.playHorn(ag.modelId === 'audi_a6' ? 'audi_a6' : ag.spec.kind);
      ag.t = (ag.t + 0.48) % 1;
      const newCol = pick(ag.spec.colors);
      ag.colorHex = newCol.hex; ag.colorName = newCol.name; ag.plate = randPlate(ag.spec.platePrefix);
      if (ag.hero && ag.hero.bodyMat) {
        if (ag.modelId === 'mmbcu' && window.NSYSU.mmbcu) {
          const cwMap = { 0x2c5c46: 'mambaGreen', 0xdce3e8: 'pearlWhite', 0x20252c: 'obsidianBlack', 0x2d4f6b: 'steelBlue' };
          window.NSYSU.mmbcu.applyColorway(ag.hero, cwMap[newCol.hex] || 'mambaGreen');
        } else ag.hero.bodyMat.color.setHex(newCol.hex);
      }
      return out;
    }
    return null;
  }

  function parkVehicleAt(vehData, x, y, z, yaw) {
    if (!vehData || !built) return;
    let reused = parkedSlots.find(s => !s.active && s.modelId === vehData.modelId);
    if (reused) {
      reused.x = x; reused.y = y; reused.z = z; reused.yaw = yaw;
      reused.colorHex = vehData.colorHex; reused.colorName = vehData.colorName; reused.plate = vehData.plate;
      reused.active = true;
      reused.tipped = false;
      registerInGrid(reused);
      updateSlotMatrix(reused);
      return;
    }
    const entry = addParkedEntry(vehData.modelId, x, y, z, yaw, vehData.colorHex, vehData.plate);
    assignPoolSlot(entry);
  }

  function update(dt, playerState, isNight = 0) {
    if (!built) return;
    const terrain = window.NSYSU.terrain;
    for (let i = 0; i < trafficAgents.length; i++) {
      const ag = trafficAgents[i];
      if (ag.honkCd > 0) ag.honkCd -= dt;
      if (ag.hitTimer > 0) ag.hitTimer -= dt;
      const dxP = playerState.x - ag.x, dzP = playerState.z - ag.z;
      const distPlayer = Math.hypot(dxP, dzP);
      const fwdX = -Math.sin(ag.yaw), fwdZ = -Math.cos(ag.yaw);
      const pDot = distPlayer > 0.01 ? (dxP * fwdX + dzP * fwdZ) / distPlayer : 0;
      const yieldToPlayer = (playerState.mode === 'walk' && distPlayer < 7.2) ||
        ((playerState.mode === 'car' || playerState.mode === 'scooter') && distPlayer < 9.0 && pDot > 0.65);

      let redLightStop = false;
      if (window.NSYSU.roads && window.NSYSU.roads.getTrafficLightSignal) {
        const sig = window.NSYSU.roads.getTrafficLightSignal(ag.x, ag.z, fwdX, fwdZ);
        if (sig && sig.state === 'red' && sig.approaching && sig.dist < 13 && sig.dist > 3.2) {
          redLightStop = true;
        }
      }

      const shouldYield = yieldToPlayer || redLightStop || ag.hitTimer > 0;
      ag.speedScale = THREE.MathUtils.lerp(ag.speedScale, shouldYield ? 0 : 1, dt * (shouldYield ? 8 : 4));
      if (yieldToPlayer && ag.honkCd <= 0 && distPlayer < 6.0) {
        ag.honkCd = 5.5;
        if (window.NSYSU.audio && window.NSYSU.audio.playHorn) window.NSYSU.audio.playHorn(ag.modelId === 'audi_a6' ? 'audi_a6' : ag.spec.kind);
      }
      ag.t = (ag.t + dt * ag.speedT * ag.speedScale) % 1;
      const p = ag.curve.getPointAt(ag.t);
      const pn = ag.curve.getPointAt((ag.t + 0.012) % 1);
      const py = Math.max(0.4, terrain.getSurfaceHeight(p.x, p.z, 10.5));
      const yaw = Math.atan2(-(pn.x - p.x), -(pn.z - p.z));
      ag.x = p.x; ag.y = py; ag.z = p.z; ag.yaw = yaw;
      ag.hero.group.position.set(p.x, py, p.z);
      ag.hero.group.rotation.y = yaw;
      const effSpd = ag.speedScale * (ag.spec.kind === 'car' ? 12 : 14);
      ag.curSpd = effSpd;
      if (ag.hero.wheels) {
        const spin = -effSpd * dt / (ag.spec.wheelRad || 0.24);
        for (const w of ag.hero.wheels) w.rotation.x += spin;
      }
      if (ag.hero.tailMat) ag.hero.tailMat.emissiveIntensity = shouldYield ? 3.2 : (isNight > 0.25 ? 1.8 : 1.0);
      if (ag.rider && window.NSYSU.character) {
        window.NSYSU.character.animate(ag.rider, { mode: 'scooter', speed: effSpd, onGround: true, dt });
      }
    }

    // Update 3D crash spark particles
    for (let i = 0; i < sparkPool.length; i++) {
      const sp = sparkPool[i];
      if (sp.life <= 0) continue;
      sp.life -= dt;
      if (sp.life <= 0) {
        sp.mesh.visible = false;
        continue;
      }
      sp.vy -= 14.5 * dt;
      sp.mesh.position.x += sp.vx * dt;
      sp.mesh.position.y += sp.vy * dt;
      sp.mesh.position.z += sp.vz * dt;
      sp.mesh.rotation.x += dt * 14;
      sp.mesh.rotation.y += dt * 10;
      sp.mesh.material.opacity = Math.max(0, sp.life / sp.maxLife);
    }

    for (let i = displacedNpcs.length - 1; i >= 0; i--) {
      const n = displacedNpcs[i];
      n.life -= dt; n.phase += dt * 7;
      n.parts.group.position.y = n.life > 14.5 ? n.baseY + Math.abs(Math.sin(n.phase)) * 0.28 : n.baseY;
      if (n.life <= 0) { grp.remove(n.parts.group); displacedNpcs.splice(i, 1); }
    }

    if (playerState.mode === 'walk') {
      currentHighlight = findNearestClaimable(playerState.x, playerState.z, 5.6);
      if (currentHighlight && targetRing) {
        targetRing.visible = true;
        targetRing.position.set(currentHighlight.x, currentHighlight.y + 0.08, currentHighlight.z);
        const pulse = 1 + Math.sin(performance.now() * 0.008) * 0.08;
        const radScale = currentHighlight.type === 'traffic' ? 1.18 : (currentHighlight.entry.kind === 'car' ? 1.98 : 0.88);
        targetRing.scale.setScalar(radScale * pulse);
        targetRing.material.color.setHex(currentHighlight.entry.modelId === 'audi_a6' ? 0xffd166 : (currentHighlight.type === 'traffic' ? 0xffb830 : 0x38f2ff));
      } else if (targetRing) targetRing.visible = false;
    } else {
      currentHighlight = null;
      if (targetRing) targetRing.visible = false;
    }
  }

  // === Real 3D First-Person Car Cockpit (Audi Virtual Cockpit / Sport Wheel / Live Gauges / Shifter / Hood) ===
  function createCarCockpit(modelId, colorHex) {
    const cg = new THREE.Group();
    const isAudi = (modelId === 'audi_a6');
    const isPickup = (modelId === 'pickup');
    const dashMat = new THREE.MeshStandardMaterial({ color: 0x1a1d22, roughness: 0.72, metalness: 0.12 });
    const trimMetal = new THREE.MeshStandardMaterial({ color: 0xc2c8ce, roughness: 0.25, metalness: 0.78 });
    const hoodMat = new THREE.MeshStandardMaterial({ color: colorHex !== undefined ? colorHex : 0x4b525c, roughness: 0.16, metalness: 0.68 });
    const mirrorMat = new THREE.MeshStandardMaterial({ color: 0x6ba8cc, roughness: 0.08, metalness: 0.85 });

    // Body-colored front hood visible through the windshield!
    const hoodLen = isPickup ? 0.55 : 1.75;
    const hoodZ = isPickup ? -1.05 : -1.48;
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.70, 0.10, hoodLen), hoodMat);
    hood.position.set(0, 0.86, hoodZ);
    hood.rotation.x = 0.05;
    cg.add(hood);
    if (isAudi) {
      for (const sx of [-0.46, 0.46]) {
        const crease = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 1.45), hoodMat);
        crease.position.set(sx, 0.915, hoodZ + 0.05);
        crease.rotation.x = 0.05;
        cg.add(crease);
      }
    }

    // Dashboard cowl & sun-visor hood ABOVE the live Virtual Cockpit gauge screen (never blocking it!)
    const dashMain = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.32, 0.54), dashMat);
    dashMain.position.set(0, 0.78, -0.74);
    cg.add(dashMain);
    const cowl = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.06, 0.24), dashMat);
    cowl.position.set(-0.36, 1.04, -0.60);
    cg.add(cowl);
    // Silver horizontal trim strip across dashboard
    const deco = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.032, 0.04), trimMetal);
    deco.position.set(0, 0.82, -0.455);
    cg.add(deco);

    // Live Digital Instrument Cluster (Audi Virtual Cockpit / Gauge Display) — cleanly visible ABOVE wheel hub!
    const dashCanvas = document.createElement('canvas');
    dashCanvas.width = 256; dashCanvas.height = 112;
    const dashCtx = dashCanvas.getContext('2d');
    const dashTex = new THREE.CanvasTexture(dashCanvas);
    if (THREE.sRGBEncoding) dashTex.encoding = THREE.sRGBEncoding;
    const gaugeScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.42, 0.18),
      new THREE.MeshBasicMaterial({ map: dashTex })
    );
    gaugeScreen.position.set(-0.36, 0.945, -0.475);
    gaugeScreen.rotation.x = -0.10;
    cg.add(gaugeScreen);

    // Center infotainment MMI screen
    const mmiC = document.createElement('canvas');
    mmiC.width = 160; mmiC.height = 96;
    const mmiCtx = mmiC.getContext('2d');
    mmiCtx.fillStyle = '#0f1722'; mmiCtx.fillRect(0, 0, 160, 96);
    mmiCtx.fillStyle = '#2d8eff'; mmiCtx.fillRect(0, 0, 160, 18);
    mmiCtx.fillStyle = '#fff'; mmiCtx.font = 'bold 11px sans-serif'; mmiCtx.fillText('NSYSU NAV · 15:10', 8, 13);
    mmiCtx.strokeStyle = '#38e079'; mmiCtx.lineWidth = 3; mmiCtx.beginPath(); mmiCtx.moveTo(22, 78); mmiCtx.quadraticCurveTo(75, 42, 132, 34); mmiCtx.stroke();
    const mmiTex = new THREE.CanvasTexture(mmiC);
    const mmiMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.26, 0.155),
      new THREE.MeshBasicMaterial({ map: mmiTex })
    );
    mmiMesh.position.set(0.08, 0.91, -0.44);
    mmiMesh.rotation.x = -0.14;
    cg.add(mmiMesh);

    // Left & Right A-pillars + top windshield header + interior rearview mirror
    for (const sx of [-0.78, 0.78]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.84, 0.09), dashMat);
      pillar.position.set(sx, 1.24, -0.52);
      pillar.rotation.x = 0.56;
      cg.add(pillar);
      // Exterior wing mirror visible beside A-pillar
      const wingArm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.07), hoodMat);
      wingArm.position.set(sx + Math.sign(sx) * 0.11, 1.00, -0.62);
      cg.add(wingArm);
      const wingCap = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.10, 0.05), hoodMat);
      wingCap.position.set(sx + Math.sign(sx) * 0.21, 1.02, -0.60);
      cg.add(wingCap);
      const wingGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.075), mirrorMat);
      wingGlass.position.set(sx + Math.sign(sx) * 0.21, 1.02, -0.573);
      cg.add(wingGlass);
    }
    const header = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.10, 0.22), dashMat);
    header.position.set(0, 1.56, -0.26);
    cg.add(header);
    const rearMirror = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.07, 0.03), dashMat);
    rearMirror.position.set(0, 1.44, -0.34);
    cg.add(rearMirror);

    // Center console + automatic transmission shifter lever!
    const consoleBox = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.22, 0.90), dashMat);
    consoleBox.position.set(0, 0.58, -0.18);
    cg.add(consoleBox);
    const shifterPivot = new THREE.Group();
    shifterPivot.position.set(-0.02, 0.70, -0.24);
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.13, 8), trimMetal);
    stalk.position.y = 0.065;
    shifterPivot.add(stalk);
    const knob = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.08), dashMat);
    knob.position.y = 0.135;
    shifterPivot.add(knob);
    cg.add(shifterPivot);

    // 3-Spoke Sport Steering Wheel with live rotation pivot + Audi 4-Rings emblem!
    const wheelMount = new THREE.Group();
    wheelMount.position.set(-0.36, 0.85, -0.36);
    wheelMount.rotation.x = 0.34;
    const colShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.24, 10), dashMat);
    colShaft.rotation.x = Math.PI / 2;
    colShaft.position.z = -0.12;
    wheelMount.add(colShaft);

    const wheelPivot = new THREE.Group();
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.020, 10, 28), dashMat);
    wheelPivot.add(rim);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.036, 16), dashMat);
    hub.rotation.x = Math.PI / 2;
    wheelPivot.add(hub);
    for (const ang of [Math.PI, Math.PI * 0.55, -Math.PI * 0.55]) {
      const spk = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.135, 0.018), trimMetal);
      spk.position.set(Math.sin(ang) * 0.105, Math.cos(ang) * 0.105, 0);
      spk.rotation.z = -ang;
      wheelPivot.add(spk);
    }
    if (isAudi) {
      for (let ri = 0; ri < 4; ri++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.0028, 6, 14), trimMetal);
        ring.position.set(-0.027 + ri * 0.018, 0.0, 0.021);
        wheelPivot.add(ring);
      }
    }
    wheelMount.add(wheelPivot);
    cg.add(wheelMount);

    let lastDashKey = '';
    function updateDash(speedKmh, rpm, gear, autoGearNum) {
      const spd = Math.round(speedKmh || 0);
      const r = Math.round(rpm || 850);
      const gStr = (gear === 'D' || gear === 'S') ? `${gear}${autoGearNum || 1}` : (gear || 'D');
      const k = `${spd}_${Math.round(r / 150)}_${gStr}`;
      if (k === lastDashKey) return;
      lastDashKey = k;
      dashCtx.fillStyle = '#0b1018';
      dashCtx.fillRect(0, 0, 256, 112);
      // Speed readout
      dashCtx.fillStyle = '#eef6ff';
      dashCtx.font = 'bold 46px monospace';
      dashCtx.textAlign = 'center';
      dashCtx.fillText(String(spd), 128, 62);
      dashCtx.fillStyle = '#8fa3bc';
      dashCtx.font = 'bold 12px sans-serif';
      dashCtx.fillText('km/h', 128, 80);
      // Gear badge
      dashCtx.fillStyle = gStr.startsWith('S') ? '#ff4242' : (gStr === 'R' ? '#ff6b6b' : '#4cd995');
      dashCtx.font = 'bold 28px monospace';
      dashCtx.fillText(gStr, 214, 58);
      // Brand tag
      dashCtx.fillStyle = '#70849c';
      dashCtx.font = 'bold 11px sans-serif';
      dashCtx.fillText(isAudi ? 'AUDI VIRTUAL' : (isPickup ? 'CMC' : 'DIGITAL'), 44, 30);
      // RPM bar across bottom
      const pct = Math.max(0.06, Math.min(1, r / 7200));
      dashCtx.fillStyle = '#1e2938';
      dashCtx.fillRect(16, 92, 224, 12);
      dashCtx.fillStyle = r >= 6000 ? '#ff3b30' : (r >= 4500 ? '#f6b24c' : '#38e079');
      dashCtx.fillRect(16, 92, Math.round(224 * pct), 12);
      dashTex.needsUpdate = true;
    }
    updateDash(0, 850, 'D', 1);
    cg.visible = false;
    return { group: cg, wheelPivot, shifterPivot, hoodMat, dashCanvas, dashCtx, dashTex, updateDash };
  }

  // === Real 3D First-Person Scooter / Bike Cockpit (Handlebars, LCD Dash, Windscreen, Mirrors) ===
  function createScooterCockpit(modelId, colorHex) {
    const sg = new THREE.Group();
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1c2026, roughness: 0.68, metalness: 0.2 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0xc8cfd6, roughness: 0.28, metalness: 0.72 });
    const hoodMat = new THREE.MeshStandardMaterial({ color: colorHex !== undefined ? colorHex : 0x2c5c46, roughness: 0.22, metalness: 0.50 });
    const visorMat = new THREE.MeshStandardMaterial({ color: 0x1d2b3a, roughness: 0.14, metalness: 0.4, transparent: true, opacity: 0.52 });
    const mirrorMat = new THREE.MeshStandardMaterial({ color: 0x7cb0d1, roughness: 0.1, metalness: 0.85 });

    // Front colored nose apron visible below eye line
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.26, 0.30), hoodMat);
    nose.position.set(0, 0.78, -0.56);
    nose.rotation.x = 0.28;
    sg.add(nose);

    const barPivot = new THREE.Group();
    barPivot.position.set(0, 0.96, -0.42);
    // Handlebar center shroud + tinted windscreen visor
    const shroud = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.18), hoodMat);
    barPivot.add(shroud);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.22, 0.025), visorMat);
    visor.position.set(0, 0.16, -0.10);
    visor.rotation.x = -0.35;
    barPivot.add(visor);

    // Live color LCD digital speedometer dash!
    const dashCanvas = document.createElement('canvas');
    dashCanvas.width = 192; dashCanvas.height = 96;
    const dashCtx = dashCanvas.getContext('2d');
    const dashTex = new THREE.CanvasTexture(dashCanvas);
    if (THREE.sRGBEncoding) dashTex.encoding = THREE.sRGBEncoding;
    const lcd = new THREE.Mesh(
      new THREE.PlaneGeometry(0.18, 0.09),
      new THREE.MeshBasicMaterial({ map: dashTex })
    );
    lcd.position.set(0, 0.068, 0.055);
    lcd.rotation.x = -0.62;
    barPivot.add(lcd);

    // Left & right handlebar tubes, grips, brake levers, switch housings & chrome-stem mirrors!
    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.24, 8), darkMat);
      arm.rotation.z = Math.PI / 2;
      arm.position.set(side * 0.22, 0.0, 0.02);
      arm.rotation.y = side * -0.18;
      barPivot.add(arm);
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.14, 10), darkMat);
      grip.rotation.z = Math.PI / 2;
      grip.position.set(side * 0.34, 0.0, 0.045);
      grip.rotation.y = side * -0.18;
      barPivot.add(grip);
      const lever = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.012, 0.016), metalMat);
      lever.position.set(side * 0.31, -0.01, -0.02);
      lever.rotation.y = side * -0.12;
      barPivot.add(lever);
      // Chrome mirror stem + mirror head
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.007, 0.20, 6), metalMat);
      stem.position.set(side * 0.22, 0.12, -0.02);
      stem.rotation.z = side * -0.35;
      barPivot.add(stem);
      const mHead = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.072, 0.025), darkMat);
      mHead.position.set(side * 0.29, 0.21, -0.02);
      mHead.rotation.y = side * -0.25;
      barPivot.add(mHead);
      const mGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.10, 0.056), mirrorMat);
      mGlass.position.set(side * 0.29, 0.21, -0.006);
      mGlass.rotation.y = side * -0.25;
      barPivot.add(mGlass);
    }

    sg.add(barPivot);

    let lastDashKey = '';
    function updateDash(speedKmh, modelShort) {
      const spd = Math.round(speedKmh || 0);
      const k = `${spd}_${modelShort}`;
      if (k === lastDashKey) return;
      lastDashKey = k;
      dashCtx.fillStyle = '#071422';
      dashCtx.fillRect(0, 0, 192, 96);
      dashCtx.strokeStyle = '#38d9f5'; dashCtx.lineWidth = 3;
      dashCtx.strokeRect(4, 4, 184, 88);
      dashCtx.fillStyle = '#38f2ff';
      dashCtx.font = 'bold 44px monospace';
      dashCtx.textAlign = 'center';
      dashCtx.fillText(String(spd), 96, 58);
      dashCtx.fillStyle = '#c8e4f5';
      dashCtx.font = 'bold 12px sans-serif';
      dashCtx.fillText(`${modelShort || 'SCOOTER'} · km/h`, 96, 80);
      dashTex.needsUpdate = true;
    }
    updateDash(0, (MODELS[modelId] && MODELS[modelId].short) || 'MMBCU');
    sg.visible = false;
    return { group: sg, barPivot, hoodMat, dashCanvas, dashCtx, dashTex, updateDash };
  }

  return {
    MODELS,
    prepare,
    build,
    update,
    getLotGradedHeight,
    isPointInParkingLot,
    resolveParkedCollision,
    resolveTrafficCollision,
    spawnCrashSparks,
    findNearestClaimable,
    getCurrentHighlight: () => currentHighlight,
    claimVehicle,
    parkVehicleAt,
    createHeroVehicle,
    createCarCockpit,
    createScooterCockpit,
    getParkingLots: () => lots.concat(carLots),
    getScooterLots: () => lots,
    getCarLots: () => carLots,
    getAllParkingSpots: () => lots.concat(carLots),
    getStats: () => ({ lots: lots.length, carLots: carLots.length, parked: parkedSlots.filter(s => s.active).length, traffic: trafficAgents.length })
  };
})();
