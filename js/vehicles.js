/* NSYSU.io - All 21 Official Motorcycle Parking Lots, 10 Campus Vehicles & GTA Free-Roam Traffic/Hijack Engine */
window.NSYSU = window.NSYSU || {};

window.NSYSU.vehicles = (function () {
  // 10 distinct Taiwanese campus vehicle definitions
  const MODELS = {
    mmbcu: {
      id: 'mmbcu', name: 'SYM MMBCU 曼巴 158', short: '曼巴158', kind: 'scooter',
      maxSpd: 21.5, sprintSpd: 28.5, accel: 8.2, turnRate: 2.8, colRadius: 0.9,
      platePrefix: 'NSU',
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
      platePrefix: 'MJP',
      colors: [
        { name: '賽道藍', hex: 0x1e5cb8 },
        { name: '消光黑', hex: 0x23262b },
        { name: '極致白', hex: 0xeef2f5 },
        { name: '消光灰', hex: 0x626b75 }
      ]
    },
    cygnus: {
      id: 'cygnus', name: 'YAMAHA 六代勁戰 125', short: '六代勁戰', kind: 'scooter',
      maxSpd: 20.5, sprintSpd: 26.8, accel: 8.0, turnRate: 2.95, colRadius: 0.88,
      platePrefix: 'NUC',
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
      platePrefix: 'DRG',
      colors: [
        { name: '疾光藍', hex: 0x1f7fa6 },
        { name: '消光綠', hex: 0x2c4f44 },
        { name: '闇黑', hex: 0x1d2026 },
        { name: '幻白', hex: 0xe6ebee }
      ]
    },
    gogoro: {
      id: 'gogoro', name: 'Gogoro 2 Delight', short: 'Gogoro 2', kind: 'scooter',
      isElectric: true,
      maxSpd: 19.2, sprintSpd: 24.8, accel: 8.8, turnRate: 3.05, colRadius: 0.85,
      platePrefix: 'EPR',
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
      platePrefix: 'MNY',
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
      platePrefix: 'NSK',
      colors: [
        { name: '鐵灰', hex: 0x565c66 },
        { name: '深藍', hex: 0x263f66 },
        { name: '銀白', hex: 0xcfd4d9 }
      ]
    },
    sedan: {
      id: 'sedan', name: '校園轎車 (Altis風)', short: '轎車', kind: 'car',
      maxSpd: 25.0, sprintSpd: 34.0, accel: 6.4, turnRate: 1.9, colRadius: 1.38,
      platePrefix: 'BKA',
      colors: [
        { name: '珍珠白', hex: 0xf0f2f4 },
        { name: '銀灰', hex: 0x9aa2ab },
        { name: '深鐵灰', hex: 0x3b424c },
        { name: '寶石藍', hex: 0x1d4e89 }
      ]
    },
    pickup: {
      id: 'pickup', name: '藍色發財小貨車', short: '發財車', kind: 'car',
      maxSpd: 21.0, sprintSpd: 28.0, accel: 5.5, turnRate: 1.75, colRadius: 1.42,
      platePrefix: 'KEP',
      colors: [
        { name: '經典發財藍', hex: 0x1b5eb8 },
        { name: '純白', hex: 0xeef1f5 }
      ]
    },
    youbike: {
      id: 'youbike', name: 'YouBike 2.0 微笑單車', short: 'YouBike', kind: 'bike',
      maxSpd: 12.8, sprintSpd: 17.5, accel: 8.4, turnRate: 3.3, colRadius: 0.65,
      platePrefix: 'UBK',
      colors: [
        { name: '微笑黃', hex: 0xf5be2a },
        { name: '活力橘', hex: 0xf08524 }
      ]
    }
  };

  const SCOOTER_POOL = ['mmbcu', 'jetsl', 'cygnus', 'drg', 'gogoro', 'many', 'duke'];
  const HIJACK_TOASTS = {
    mmbcu: ['「欸！我的曼巴 158！早八快遲到了啦！」', '「同學這台剛改避震，借你騎記得停回海堤格！」'],
    jetsl: ['「靠北我的 JET SL+！車廂裡還有海科院實驗報告欸！」', '「喂～別摔我的雙魚眼大燈！」'],
    cygnus: ['「六代勁戰借你衝文學院，油箱幫我加滿喔！」', '「欸同學！那是我的戰車啦！」'],
    drg: ['「我的龍車 DRGBT！上柴山小心猴子坐墊上尿尿！」', '「喂！懸浮車尾很貴不要撞到消波塊！」'],
    gogoro: ['「欸等等！我這顆電池剩 20% 快去活動中心換電！」', '「我的 Gogoro！記得小心不要按太快衝進海裡！」'],
    many: ['「啊啊啊我的奶茶 Many！早八飲料還在掛鉤上！」', '「同學～別撞花我的鍍鉻後照鏡啦！」'],
    duke: ['「前籃子裡有我剛買的飯糰與大冰奶，幫我留著！」', '「全新迪爵省油王，借你環校啦！」'],
    sedan: ['「教授：喂！那是我的代步車，期中考見喔！」', '「欸同學！不能開進菩提樹廣場啦！」'],
    pickup: ['「喂！那是系辦工友伯伯的藍色發財車欸！」', '「總務處：發財車載器材用，借你兜風記得停回來！」'],
    youbike: ['「欸我剛感應解鎖 YouBike 欸！」', '「微笑單車超好騎，記得到站還車喔！」']
  };

  // All 21 Official NSYSU Motorcycle Parking Lots (校安防護組編號 1~21) + 6 Roadside Bays + 6 YouBike 2.0 Docks
  const PARKING_LOT_DEFS = [
    { id: 'P01', name: '翠嶺道兩側機車停放區', x: -92, z: -274, cols: 8, rows: 1, hasCanopy: false, yawHint: -0.4 },
    { id: 'P02', name: '武嶺宿舍米羅廣場停車場', x: -244, z: -352, cols: 8, rows: 2, hasCanopy: true, yawHint: 1.57 },
    { id: 'P03', name: '翠嶺道西側入口機車區', x: -196, z: -244, cols: 7, rows: 1, hasCanopy: false, yawHint: 0 },
    { id: 'P04', name: '翠亨宿舍後方機車停車場', x: 256, z: -300, cols: 8, rows: 2, hasCanopy: false, yawHint: 0 },
    { id: 'P05', name: 'L棟機車停車場', x: 295, z: -146, cols: 8, rows: 2, hasCanopy: true, yawHint: -0.55 },
    { id: 'P06', name: '生態步道區來賓機車停車場', x: 116, z: -134, cols: 6, rows: 1, hasCanopy: false, yawHint: 1.52 },
    { id: 'P07', name: '活動中心前路橋下停車場', x: -82, z: -156, cols: 8, rows: 1, hasCanopy: true, yawHint: 1.6 },
    { id: 'P08', name: '蔣公行館後方路橋下停車場', x: -58, z: -116, cols: 7, rows: 1, hasCanopy: true, yawHint: 1.56 },
    { id: 'P09', name: '海工館機車停車場', x: -228, z: -295, cols: 7, rows: 2, hasCanopy: false, yawHint: 1.55 },
    { id: 'P10', name: '海科院機車停車場', x: -305, z: -512, cols: 8, rows: 2, hasCanopy: true, yawHint: 0 },
    { id: 'P11', name: '海科院來賓機車停車場', x: -262, z: -475, cols: 6, rows: 1, hasCanopy: false, yawHint: 1.45 },
    { id: 'P12', name: '海科院造波池旁機車停車場', x: -398, z: -614, cols: 7, rows: 1, hasCanopy: false, yawHint: 1.1 },
    { id: 'P13', name: '文學院機車停車場（大）', x: -454, z: -824, cols: 8, rows: 2, hasCanopy: false, yawHint: 0.45 },
    { id: 'P14', name: '文學院機車停車場（小）', x: -518, z: -832, cols: 6, rows: 1, hasCanopy: false, yawHint: 1.1 },
    { id: 'P15', name: '文藝大樓東側彎道機車區', x: -305, z: -812, cols: 6, rows: 1, hasCanopy: false, yawHint: 1.14 },
    { id: 'P16', name: '國研大樓來賓機車停車場', x: 22, z: 268, cols: 8, rows: 2, hasCanopy: false, yawHint: 1.57 },
    { id: 'P17', name: '海堤來賓機車停車場', x: -152, z: 476, cols: 10, rows: 2, hasCanopy: false, yawHint: 1.57 },
    { id: 'P18', name: '室外籃球場旁機車停放區', x: -62, z: 264, cols: 7, rows: 1, hasCanopy: false, yawHint: 0 },
    { id: 'P19', name: '單槓場旁機車停放區', x: -22, z: 324, cols: 6, rows: 1, hasCanopy: false, yawHint: 1.57 },
    { id: 'P20', name: '網球場旁機車停放區', x: -126, z: 312, cols: 7, rows: 1, hasCanopy: false, yawHint: 1.57 },
    { id: 'P21', name: '司令台後方泳池前機車區', x: -108, z: 438, cols: 8, rows: 1, hasCanopy: false, yawHint: 0 }
  ];

  const ROADSIDE_BAY_DEFS = [
    { id: 'R1', name: '菩提樹廣場路邊車格', x: -12, z: -12, cols: 6, rows: 1, yawHint: 1.48, mixCars: false, noSign: true },
    { id: 'R2', name: '行政大樓前汽車與機車格', x: 8, z: 96, cols: 5, rows: 1, yawHint: 1.57, mixCars: true, noSign: true },
    { id: 'R3', name: '圖資大樓西側車格', x: -4, z: -88, cols: 5, rows: 1, yawHint: 1.57, mixCars: false, noSign: true },
    { id: 'R4', name: '西子灣隧道口臨停車格', x: 100, z: 162, cols: 4, rows: 1, yawHint: 0.25, mixCars: true, noSign: true },
    { id: 'R5', name: '西子灣沙灘會館路邊車格', x: -122, z: 184, cols: 5, rows: 1, yawHint: 1.52, mixCars: true, noSign: true },
    { id: 'R6', name: '海堤夕陽汽車停車格', x: -206, z: 446, cols: 3, rows: 1, yawHint: 0.28, isCarOnly: true, noSign: true }
  ];

  const YOUBIKE_DOCK_DEFS = [
    { id: 'YB1', name: 'YouBike 菩提樹廣場站', x: -18, z: -26, yaw: 1.57, count: 4 },
    { id: 'YB2', name: 'YouBike 學生活動中心站', x: -104, z: -150, yaw: 0.2, count: 4 },
    { id: 'YB3', name: 'YouBike 行政大樓站', x: 8, z: 62, yaw: 1.57, count: 3 },
    { id: 'YB4', name: 'YouBike 西子灣沙灘站', x: -122, z: 148, yaw: 1.5, count: 4 },
    { id: 'YB5', name: 'YouBike 海科院站', x: -326, z: -535, yaw: 0.3, count: 3 },
    { id: 'YB6', name: 'YouBike 西子灣隧道口站', x: 106, z: 132, yaw: 0.35, count: 3 }
  ];

  let lots = [];
  let bays = [];
  let parkedSlots = [];
  let trafficAgents = [];
  let displacedNpcs = [];
  let instPools = {}; // modelId -> { bodyMesh, trimMesh, count, maxCount }
  let targetRing = null;
  let grp = null;
  let prepared = false;
  let built = false;
  let plateSeq = 100;
  let currentHighlight = null;

  const dummy = new THREE.Object3D();
  const zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
  const tmpColor = new THREE.Color();

  function randPlate(prefix) {
    plateSeq = (plateSeq + 37) % 899;
    return `${prefix}-${100 + plateSeq}`;
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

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

  // Merge array of { geo, color } into one BufferGeometry with baked vertex colors (zero extra draw calls!)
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

  // Static InstancedMesh geometry builders (each returns { bodyGeo, trimGeo })
  function buildStaticModelGeos(modelId) {
    const TIRE = 0x1a1d22;
    const RIM = 0x7e8794;
    const SEAT = 0x1f2228;
    const BROWN = 0x6f472c;
    const CHROME = 0xcad2dc;
    const DARK = 0x2a2f36;
    const HL = 0xfaf7e8;
    const TL = 0xe82424;
    const PLATE = 0xf2f4f7;
    const GLASS = 0x22384c;
    const body = [];
    const trim = [];

    if (modelId === 'sedan') {
      body.push(
        { geo: mkBox(1.82, 0.56, 4.32, 0, 0.62, 0) },
        { geo: mkBox(1.66, 0.52, 2.08, 0, 1.14, 0.14) },
        { geo: mkBox(1.70, 0.09, 1.32, 0, 0.92, -1.42, 0.12) },
        { geo: mkBox(1.72, 0.12, 0.72, 0, 0.92, 1.78, -0.06) }
      );
      trim.push(
        // Windows
        { geo: mkBox(1.52, 0.42, 0.08, 0, 1.12, -0.88, -0.58), color: GLASS },
        { geo: mkBox(1.50, 0.38, 0.08, 0, 1.12, 1.16, 0.56), color: GLASS },
        { geo: mkBox(0.06, 0.36, 1.68, -0.82, 1.12, 0.14), color: GLASS },
        { geo: mkBox(0.06, 0.36, 1.68, 0.82, 1.12, 0.14), color: GLASS },
        // Bumpers / grille / plates / lights
        { geo: mkBox(1.12, 0.22, 0.08, 0, 0.50, -2.16), color: DARK },
        { geo: mkBox(0.38, 0.12, 0.06, -0.62, 0.68, -2.15), color: HL },
        { geo: mkBox(0.38, 0.12, 0.06, 0.62, 0.68, -2.15), color: HL },
        { geo: mkBox(0.42, 0.12, 0.06, -0.60, 0.74, 2.15), color: TL },
        { geo: mkBox(0.42, 0.12, 0.06, 0.60, 0.74, 2.15), color: TL },
        { geo: mkBox(0.38, 0.16, 0.04, 0, 0.48, 2.17), color: PLATE },
        { geo: mkBox(0.38, 0.16, 0.04, 0, 0.40, -2.18), color: PLATE }
      );
      for (const [wx, wz] of [[-0.86, -1.30], [0.86, -1.30], [-0.86, 1.32], [0.86, 1.32]]) {
        trim.push({ geo: mkCyl(0.34, 0.34, 0.22, 12, wx, 0.34, wz, 0, 0, Math.PI / 2), color: TIRE });
        trim.push({ geo: mkCyl(0.20, 0.20, 0.24, 10, wx, 0.34, wz, 0, 0, Math.PI / 2), color: RIM });
      }
    } else if (modelId === 'pickup') {
      body.push(
        // Flat cab-over-engine front cab + open cargo bed sides
        { geo: mkBox(1.70, 1.28, 1.48, 0, 1.04, -1.24) },
        { geo: mkBox(1.72, 0.28, 2.52, 0, 0.62, 0.78) },
        { geo: mkBox(0.10, 0.48, 2.50, -0.81, 0.96, 0.78) },
        { geo: mkBox(0.10, 0.48, 2.50, 0.81, 0.96, 0.78) },
        { geo: mkBox(1.70, 0.48, 0.10, 0, 0.96, 1.98) }
      );
      trim.push(
        { geo: mkBox(1.50, 0.56, 0.06, 0, 1.32, -1.96), color: GLASS },
        { geo: mkBox(0.06, 0.50, 0.96, -0.85, 1.32, -1.22), color: GLASS },
        { geo: mkBox(0.06, 0.50, 0.96, 0.85, 1.32, -1.22), color: GLASS },
        { geo: mkBox(1.48, 0.08, 2.34, 0, 0.76, 0.78), color: DARK },
        { geo: mkBox(1.72, 0.22, 0.16, 0, 0.44, -1.96), color: DARK },
        { geo: mkBox(0.32, 0.16, 0.06, -0.60, 0.74, -1.98), color: HL },
        { geo: mkBox(0.32, 0.16, 0.06, 0.60, 0.74, -1.98), color: HL },
        { geo: mkBox(0.28, 0.12, 0.06, -0.62, 0.64, 2.04), color: TL },
        { geo: mkBox(0.28, 0.12, 0.06, 0.62, 0.64, 2.04), color: TL },
        { geo: mkBox(0.38, 0.16, 0.04, 0, 0.52, 2.05), color: PLATE }
      );
      for (const [wx, wz] of [[-0.80, -1.24], [0.80, -1.24], [-0.80, 1.24], [0.80, 1.24]]) {
        trim.push({ geo: mkCyl(0.34, 0.34, 0.22, 12, wx, 0.34, wz, 0, 0, Math.PI / 2), color: TIRE });
        trim.push({ geo: mkCyl(0.18, 0.18, 0.24, 10, wx, 0.34, wz, 0, 0, Math.PI / 2), color: RIM });
      }
    } else if (modelId === 'youbike') {
      body.push(
        { geo: mkBox(0.08, 0.10, 1.18, 0, 0.62, 0, -0.18) },
        { geo: mkBox(0.08, 0.62, 0.08, 0, 0.72, -0.46, 0.22) },
        { geo: mkBox(0.08, 0.52, 0.08, 0, 0.76, 0.34, -0.22) },
        { geo: mkBox(0.14, 0.10, 0.54, 0, 0.52, 0.60) },
        { geo: mkBox(0.14, 0.10, 0.52, 0, 0.52, -0.60) }
      );
      trim.push(
        { geo: mkTorus(0.31, 0.042, 6, 14, 0, 0.33, -0.66), color: TIRE },
        { geo: mkTorus(0.31, 0.042, 6, 14, 0, 0.33, 0.66), color: TIRE },
        { geo: mkBox(0.34, 0.26, 0.28, 0, 0.90, -0.62), color: DARK },
        { geo: mkCyl(0.025, 0.025, 0.58, 6, 0, 1.06, -0.52, 0, 0, Math.PI / 2), color: DARK },
        { geo: mkBox(0.18, 0.08, 0.26, 0, 1.02, 0.38), color: SEAT }
      );
    } else {
      // Shared scooter base chassis + wheels + handlebar + plate
      const wheelR = (modelId === 'many' || modelId === 'gogoro') ? 0.21 : 0.24;
      const rearZ = (modelId === 'mmbcu' || modelId === 'drg') ? 0.72 : 0.64;
      const frontZ = (modelId === 'mmbcu' || modelId === 'drg') ? -0.72 : -0.64;
      trim.push(
        { geo: mkTorus(wheelR, 0.06, 7, 14, 0, wheelR + 0.04, frontZ), color: TIRE },
        { geo: mkTorus(wheelR, 0.06, 7, 14, 0, wheelR + 0.04, rearZ), color: TIRE },
        { geo: mkCyl(wheelR * 0.65, wheelR * 0.65, 0.08, 10, 0, wheelR + 0.04, frontZ, 0, 0, Math.PI / 2), color: RIM },
        { geo: mkCyl(wheelR * 0.65, wheelR * 0.65, 0.08, 10, 0, wheelR + 0.04, rearZ, 0, 0, Math.PI / 2), color: RIM },
        { geo: mkCyl(0.02, 0.02, 0.66, 6, 0, 1.12, -0.44, 0, 0, Math.PI / 2), color: DARK },
        { geo: mkBox(0.42, 0.10, 0.62, 0, 0.32, -0.08), color: DARK },
        { geo: mkBox(0.22, 0.12, 0.04, 0, 0.56, rearZ + 0.28), color: PLATE }
      );

      if (modelId === 'gogoro') {
        body.push(
          { geo: mkSphere(0.32, 10, 8, 0.88, 1.18, 0.90, 0, 0.76, -0.48) },
          { geo: mkSphere(0.30, 10, 8, 0.95, 0.82, 1.55, 0, 0.68, 0.36) },
          { geo: mkBox(0.24, 0.12, 0.36, 0, 0.52, -0.68) }
        );
        trim.push(
          { geo: mkBox(0.36, 0.14, 0.72, 0, 0.92, 0.30), color: SEAT },
          { geo: mkTorus(0.11, 0.025, 6, 14, 0, 0.86, -0.76, 0, 0, 0), color: HL },
          { geo: mkTorus(0.11, 0.025, 6, 14, 0, 0.78, 0.84, 0, 0, 0), color: TL }
        );
      } else if (modelId === 'many') {
        body.push(
          { geo: mkSphere(0.28, 10, 8, 0.92, 1.25, 0.78, 0, 0.72, -0.48) },
          { geo: mkSphere(0.30, 10, 8, 0.98, 0.76, 1.38, 0, 0.64, 0.30) },
          { geo: mkBox(0.22, 0.10, 0.32, 0, 0.48, -0.66) }
        );
        trim.push(
          { geo: mkBox(0.36, 0.14, 0.66, 0, 0.86, 0.24), color: BROWN },
          { geo: mkCyl(0.11, 0.11, 0.08, 12, 0, 1.12, -0.54, Math.PI / 2), color: HL },
          { geo: mkCyl(0.12, 0.12, 0.05, 12, 0, 1.12, -0.52, Math.PI / 2), color: CHROME },
          { geo: mkBox(0.26, 0.09, 0.06, 0, 0.78, 0.74), color: TL }
        );
      } else if (modelId === 'drg') {
        body.push(
          { geo: mkBox(0.46, 0.56, 0.48, 0, 0.76, -0.54, 0.38) },
          { geo: mkBox(0.32, 0.22, 0.38, 0, 0.80, -0.86, 0.52) },
          { geo: mkBox(0.42, 0.28, 0.74, 0, 0.82, 0.34, -0.26) },
          { geo: mkBox(0.24, 0.10, 0.38, 0, 0.54, -0.74, 0.18) }
        );
        trim.push(
          { geo: mkBox(0.34, 0.14, 0.66, 0, 0.96, 0.26, -0.14), color: SEAT },
          { geo: mkBox(0.28, 0.05, 0.08, 0, 0.82, -1.02), color: HL },
          { geo: mkBox(0.10, 0.12, 0.06, -0.14, 0.94, 0.72), color: TL },
          { geo: mkBox(0.10, 0.12, 0.06, 0.14, 0.94, 0.72), color: TL },
          { geo: mkCyl(0.06, 0.05, 0.56, 8, 0.24, 0.42, 0.58, Math.PI / 2 - 0.38), color: DARK }
        );
      } else if (modelId === 'jetsl') {
        body.push(
          { geo: mkBox(0.50, 0.62, 0.42, 0, 0.76, -0.52, 0.28) },
          { geo: mkBox(0.62, 0.10, 0.22, 0, 0.76, -0.68, 0.12) }, // aero winglets
          { geo: mkBox(0.46, 0.36, 0.82, 0, 0.72, 0.30, -0.16) },
          { geo: mkBox(0.22, 0.10, 0.38, 0, 0.52, -0.68) }
        );
        trim.push(
          { geo: mkBox(0.36, 0.14, 0.74, 0, 0.90, 0.24), color: SEAT },
          { geo: mkCyl(0.075, 0.075, 0.06, 10, -0.11, 0.72, -0.76, Math.PI / 2), color: HL },
          { geo: mkCyl(0.075, 0.075, 0.06, 10, 0.11, 0.72, -0.76, Math.PI / 2), color: HL },
          { geo: mkBox(0.30, 0.10, 0.08, 0, 0.84, 0.74), color: TL },
          { geo: mkCyl(0.065, 0.055, 0.52, 8, 0.24, 0.38, 0.56, Math.PI / 2 - 0.32), color: DARK }
        );
      } else if (modelId === 'duke') {
        body.push(
          { geo: mkBox(0.48, 0.64, 0.34, 0, 0.72, -0.48, 0.18) },
          { geo: mkBox(0.46, 0.36, 0.86, 0, 0.68, 0.28) },
          { geo: mkBox(0.22, 0.10, 0.38, 0, 0.48, -0.66) }
        );
        trim.push(
          { geo: mkBox(0.38, 0.14, 0.80, 0, 0.86, 0.26), color: SEAT },
          // Breakfast front wire basket!
          { geo: mkBox(0.38, 0.24, 0.26, 0, 0.86, -0.74), color: DARK },
          { geo: mkBox(0.24, 0.14, 0.08, 0, 1.12, -0.56), color: HL },
          { geo: mkBox(0.28, 0.10, 0.06, 0, 0.78, 0.72), color: TL }
        );
      } else if (modelId === 'cygnus') {
        body.push(
          { geo: mkBox(0.54, 0.60, 0.40, 0, 0.76, -0.52, 0.24) },
          { geo: mkBox(0.48, 0.38, 0.84, 0, 0.70, 0.32, -0.10) },
          { geo: mkBox(0.22, 0.10, 0.38, 0, 0.50, -0.68) }
        );
        trim.push(
          { geo: mkBox(0.36, 0.14, 0.74, 0, 0.88, 0.24), color: SEAT },
          { geo: mkBox(0.18, 0.08, 0.06, -0.14, 0.78, -0.74), color: HL },
          { geo: mkBox(0.18, 0.08, 0.06, 0.14, 0.78, -0.74), color: HL },
          { geo: mkBox(0.12, 0.09, 0.06, -0.13, 0.82, 0.74), color: TL },
          { geo: mkBox(0.12, 0.09, 0.06, 0.13, 0.82, 0.74), color: TL }
        );
      } else {
        // MMBCU static silhouette
        body.push(
          { geo: mkBox(0.54, 0.66, 0.44, 0, 0.78, -0.58, 0.26) },
          { geo: mkBox(0.50, 0.42, 0.94, 0, 0.68, 0.38, -0.10) },
          { geo: mkBox(0.22, 0.10, 0.42, 0, 0.52, -0.76, 0.16) }
        );
        trim.push(
          { geo: mkBox(0.38, 0.16, 0.86, 0, 0.88, 0.28), color: SEAT },
          { geo: mkBox(0.18, 0.10, 0.06, 0, 0.76, -0.92), color: HL },
          { geo: mkBox(0.06, 0.16, 0.06, -0.14, 0.88, 0.94), color: TL },
          { geo: mkBox(0.06, 0.16, 0.06, 0.14, 0.88, 0.94), color: TL },
          { geo: mkCyl(0.065, 0.055, 0.60, 8, 0.24, 0.40, 0.66, Math.PI / 2 - 0.34), color: DARK }
        );
      }
    }

    return {
      bodyGeo: mergeColoredParts(body),
      trimGeo: mergeColoredParts(trim)
    };
  }

  function makeCarWheel(radius, width) {
    const wg = new THREE.Group();
    const tire = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, width, 16),
      new THREE.MeshStandardMaterial({ color: 0x1a1d22, roughness: 0.92 })
    );
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    wg.add(tire);
    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.62, radius * 0.62, width + 0.02, 12),
      new THREE.MeshStandardMaterial({ color: 0x8f9aa6, roughness: 0.28, metalness: 0.78 })
    );
    rim.rotation.z = Math.PI / 2;
    wg.add(rim);
    return wg;
  }

  function makeScooterWheel(radius, width) {
    const wg = new THREE.Group();
    const tire = new THREE.Mesh(
      new THREE.TorusGeometry(radius, width * 0.42, 9, 18),
      new THREE.MeshStandardMaterial({ color: 0x181b1f, roughness: 0.92 })
    );
    tire.rotation.y = Math.PI / 2;
    tire.castShadow = true;
    wg.add(tire);
    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.72, radius * 0.72, width * 0.5, 12),
      new THREE.MeshStandardMaterial({ color: 0x3b424c, roughness: 0.32, metalness: 0.74 })
    );
    rim.rotation.z = Math.PI / 2;
    wg.add(rim);
    return wg;
  }

  function createHeroVehicle(modelId, colorHex, plate, withLight = false) {
    const spec = MODELS[modelId] || MODELS.mmbcu;
    const cHex = (colorHex !== undefined && colorHex !== null) ? colorHex : spec.colors[0].hex;
    const cObj = nearestColorObj(modelId, cHex);
    const plateStr = plate || randPlate(spec.platePrefix);

    // Delegate MMBCU to the dedicated detailed snake-scale builder!
    if (modelId === 'mmbcu' && window.NSYSU.mmbcu) {
      const cwMap = { 0x2c5c46: 'mambaGreen', 0xdce3e8: 'pearlWhite', 0x20252c: 'obsidianBlack', 0x2d4f6b: 'steelBlue' };
      const mm = window.NSYSU.mmbcu.createMMBCU({
        colorway: cwMap[cHex] || 'mambaGreen',
        lod: withLight ? 'high' : 'low',
        withLight,
        plate: plateStr
      });
      return {
        group: mm.group, bodyMat: mm.bodyMat, tailMat: mm.tailMat, headlight: mm.headlight,
        wheelF: mm.wheelF, wheelR: mm.wheelR, wheels: [mm.wheelF, mm.wheelR], steerGrp: mm.steerGrp,
        spec, modelId, colorHex: cHex, colorName: cObj.name, plate: plateStr
      };
    }

    const root = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: cHex, roughness: spec.kind === 'car' ? 0.32 : 0.38, metalness: spec.kind === 'car' ? 0.45 : 0.25 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x22262d, roughness: 0.8 });
    const seatMat = new THREE.MeshStandardMaterial({ color: modelId === 'many' ? 0x6f472c : 0x1d2026, roughness: 0.65 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd0d7df, roughness: 0.2, metalness: 0.9 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x1f364b, roughness: 0.14, metalness: 0.65, transparent: true, opacity: 0.82 });
    const hlMat = new THREE.MeshBasicMaterial({ color: 0xfff8df });
    const tailMat = new THREE.MeshStandardMaterial({ color: 0xff2b2b, emissive: 0xd90000, emissiveIntensity: 1.35, roughness: 0.2 });

    let wheelF = null, wheelR = null, wheels = [];
    let steerGrp = new THREE.Group();
    let headlight = null;

    if (modelId === 'sedan') {
      const lower = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.56, 4.32), bodyMat);
      lower.position.y = 0.62; lower.castShadow = true; root.add(lower);
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.52, 2.08), bodyMat);
      cabin.position.set(0, 1.14, 0.14); cabin.castShadow = true; root.add(cabin);
      const windF = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.46, 0.08), glassMat);
      windF.position.set(0, 1.12, -0.88); windF.rotation.x = -0.58; root.add(windF);
      const windR = new THREE.Mesh(new THREE.BoxGeometry(1.50, 0.42, 0.08), glassMat);
      windR.position.set(0, 1.12, 1.16); windR.rotation.x = 0.56; root.add(windR);
      const sideG = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.36, 1.68), glassMat);
      sideG.position.set(0, 1.12, 0.14); root.add(sideG);
      const grille = new THREE.Mesh(new THREE.BoxGeometry(1.10, 0.22, 0.08), darkMat);
      grille.position.set(0, 0.50, -2.16); root.add(grille);
      for (const sx of [-0.62, 0.62]) {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.12, 0.08), hlMat);
        hl.position.set(sx, 0.68, -2.15); root.add(hl);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.12, 0.08), tailMat);
        tl.position.set(sx, 0.74, 2.15); root.add(tl);
        const mir = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.10, 0.12), bodyMat);
        mir.position.set(sx * 1.6, 0.96, -0.68); root.add(mir);
      }
      for (const [wx, wz] of [[-0.86, -1.30], [0.86, -1.30], [-0.86, 1.32], [0.86, 1.32]]) {
        const w = makeCarWheel(0.34, 0.22);
        w.position.set(wx, 0.34, wz);
        root.add(w);
        wheels.push(w);
      }
      wheelF = wheels[0]; wheelR = wheels[2];
    } else if (modelId === 'pickup') {
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.70, 1.28, 1.48), bodyMat);
      cab.position.set(0, 1.04, -1.24); cab.castShadow = true; root.add(cab);
      const wind = new THREE.Mesh(new THREE.BoxGeometry(1.50, 0.56, 0.08), glassMat);
      wind.position.set(0, 1.32, -1.96); root.add(wind);
      const sideG = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.50, 0.98), glassMat);
      sideG.position.set(0, 1.32, -1.22); root.add(sideG);
      const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.26, 2.52), bodyMat);
      bedFloor.position.set(0, 0.62, 0.78); bedFloor.castShadow = true; root.add(bedFloor);
      const liner = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.08, 2.34), darkMat);
      liner.position.set(0, 0.76, 0.78); root.add(liner);
      for (const sx of [-0.81, 0.81]) {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.48, 2.50), bodyMat);
        wall.position.set(sx, 0.96, 0.78); wall.castShadow = true; root.add(wall);
      }
      const gate = new THREE.Mesh(new THREE.BoxGeometry(1.70, 0.48, 0.10), bodyMat);
      gate.position.set(0, 0.96, 1.98); root.add(gate);
      const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.22, 0.18), darkMat);
      bumper.position.set(0, 0.44, -1.96); root.add(bumper);
      for (const sx of [-0.60, 0.60]) {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.08), hlMat);
        hl.position.set(sx, 0.74, -1.98); root.add(hl);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.12, 0.08), tailMat);
        tl.position.set(sx, 0.64, 2.04); root.add(tl);
      }
      for (const [wx, wz] of [[-0.80, -1.24], [0.80, -1.24], [-0.80, 1.24], [0.80, 1.24]]) {
        const w = makeCarWheel(0.34, 0.22);
        w.position.set(wx, 0.34, wz);
        root.add(w);
        wheels.push(w);
      }
      wheelF = wheels[0]; wheelR = wheels[2];
    } else if (modelId === 'youbike') {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.10, 1.20), bodyMat);
      frame.position.set(0, 0.62, 0); frame.rotation.x = -0.18; root.add(frame);
      const fork = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.64, 0.08), bodyMat);
      fork.position.set(0, 0.72, -0.46); fork.rotation.x = 0.22; root.add(fork);
      const seatPost = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.56, 0.07), bodyMat);
      seatPost.position.set(0, 0.78, 0.34); seatPost.rotation.x = -0.22; root.add(seatPost);
      const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.26), seatMat);
      saddle.position.set(0, 1.04, 0.38); root.add(saddle);
      const basket = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.24, 0.26), darkMat);
      basket.position.set(0, 0.90, -0.62); root.add(basket);
      steerGrp.position.set(0, 1.06, -0.50);
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.62, 8), darkMat);
      bar.rotation.z = Math.PI / 2; steerGrp.add(bar);
      root.add(steerGrp);
      wheelF = makeScooterWheel(0.31, 0.08); wheelF.position.set(0, 0.33, -0.66); root.add(wheelF);
      wheelR = makeScooterWheel(0.31, 0.08); wheelR.position.set(0, 0.33, 0.66); root.add(wheelR);
      wheels = [wheelF, wheelR];
    } else {
      // Hero Scooters (distinct silhouette for each Taiwanese model!)
      const wRadius = (modelId === 'many' || modelId === 'gogoro') ? 0.21 : 0.24;
      const rearZ = modelId === 'drg' ? 0.72 : 0.64;
      const frontZ = modelId === 'drg' ? -0.72 : -0.64;
      wheelF = makeScooterWheel(wRadius, 0.14); wheelF.position.set(0, wRadius + 0.04, frontZ); root.add(wheelF);
      wheelR = makeScooterWheel(wRadius, 0.14); wheelR.position.set(0, wRadius + 0.04, rearZ); root.add(wheelR);
      wheels = [wheelF, wheelR];

      const board = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.11, 0.64), darkMat);
      board.position.set(0, 0.32, -0.08); board.castShadow = true; root.add(board);

      if (modelId === 'gogoro') {
        const nose = new THREE.Mesh(new THREE.SphereGeometry(0.30, 14, 10), bodyMat);
        nose.scale.set(0.92, 1.22, 0.92); nose.position.set(0, 0.76, -0.48); nose.castShadow = true; root.add(nose);
        const pod = new THREE.Mesh(new THREE.SphereGeometry(0.30, 14, 10), bodyMat);
        pod.scale.set(0.96, 0.80, 1.56); pod.position.set(0, 0.68, 0.36); pod.castShadow = true; root.add(pod);
        const hlRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.026, 8, 20), hlMat);
        hlRing.position.set(0, 0.86, -0.75); root.add(hlRing);
        const tlRing = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.026, 8, 20), tailMat);
        tlRing.scale.set(1.25, 0.78, 1); tlRing.position.set(0, 0.78, 0.84); root.add(tlRing);
      } else if (modelId === 'many') {
        const nose = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10), bodyMat);
        nose.scale.set(0.94, 1.25, 0.78); nose.position.set(0, 0.72, -0.48); nose.castShadow = true; root.add(nose);
        const pod = new THREE.Mesh(new THREE.SphereGeometry(0.30, 14, 10), bodyMat);
        pod.scale.set(1.0, 0.76, 1.40); pod.position.set(0, 0.64, 0.30); pod.castShadow = true; root.add(pod);
        const hlBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.09, 16), chromeMat);
        hlBezel.rotation.x = Math.PI / 2; hlBezel.position.set(0, 1.12, -0.52); root.add(hlBezel);
        const hlLens = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.10, 16), hlMat);
        hlLens.rotation.x = Math.PI / 2; hlLens.position.set(0, 1.12, -0.54); root.add(hlLens);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.09, 0.08), tailMat);
        tl.position.set(0, 0.78, 0.74); root.add(tl);
      } else if (modelId === 'drg') {
        const front = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.48), bodyMat);
        front.position.set(0, 0.76, -0.54); front.rotation.x = 0.38; front.castShadow = true; root.add(front);
        const beak = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.22, 0.40), bodyMat);
        beak.position.set(0, 0.80, -0.88); beak.rotation.x = 0.52; root.add(beak);
        const tail = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.26, 0.76), bodyMat);
        tail.position.set(0, 0.84, 0.36); tail.rotation.x = -0.26; tail.castShadow = true; root.add(tail);
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.055, 0.08), hlMat);
        hl.position.set(0, 0.82, -1.03); root.add(hl);
        for (const sx of [-0.14, 0.14]) {
          const fang = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 0.08), tailMat);
          fang.position.set(sx, 0.94, 0.74); fang.rotation.x = -0.26; root.add(fang);
        }
        const exh = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.58, 10), darkMat);
        exh.rotation.x = Math.PI / 2 - 0.38; exh.position.set(0.24, 0.42, 0.58); root.add(exh);
      } else if (modelId === 'jetsl') {
        const front = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.62, 0.42), bodyMat);
        front.position.set(0, 0.76, -0.52); front.rotation.x = 0.28; front.castShadow = true; root.add(front);
        const winglet = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.10, 0.22), bodyMat);
        winglet.position.set(0, 0.76, -0.68); winglet.rotation.x = 0.12; root.add(winglet);
        const rear = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.82), bodyMat);
        rear.position.set(0, 0.72, 0.30); rear.rotation.x = -0.16; rear.castShadow = true; root.add(rear);
        for (const sx of [-0.11, 0.11]) {
          const eye = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.08, 12), hlMat);
          eye.rotation.x = Math.PI / 2; eye.position.set(sx, 0.72, -0.75); root.add(eye);
        }
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.10, 0.08), tailMat);
        tl.position.set(0, 0.84, 0.74); root.add(tl);
        const exh = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.54, 10), darkMat);
        exh.rotation.x = Math.PI / 2 - 0.34; exh.position.set(0.24, 0.38, 0.56); root.add(exh);
      } else if (modelId === 'duke') {
        const front = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.64, 0.34), bodyMat);
        front.position.set(0, 0.72, -0.48); front.rotation.x = 0.18; front.castShadow = true; root.add(front);
        const rear = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.86), bodyMat);
        rear.position.set(0, 0.68, 0.28); rear.castShadow = true; root.add(rear);
        const basket = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.26), darkMat);
        basket.position.set(0, 0.86, -0.74); root.add(basket);
        // Cute breakfast bag & milk tea cup inside basket!
        const bag = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.16), new THREE.MeshStandardMaterial({ color: 0xf4a261 }));
        bag.position.set(-0.05, 0.99, -0.74); root.add(bag);
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.08), hlMat);
        hl.position.set(0, 1.12, -0.56); root.add(hl);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.10, 0.08), tailMat);
        tl.position.set(0, 0.78, 0.72); root.add(tl);
      } else {
        // cygnus (六代勁戰)
        const front = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.60, 0.40), bodyMat);
        front.position.set(0, 0.76, -0.52); front.rotation.x = 0.24; front.castShadow = true; root.add(front);
        const rear = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.38, 0.84), bodyMat);
        rear.position.set(0, 0.70, 0.32); rear.rotation.x = -0.10; rear.castShadow = true; root.add(rear);
        for (const sx of [-0.14, 0.14]) {
          const hl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.08), hlMat);
          hl.position.set(sx, 0.78, -0.74); root.add(hl);
          const tl = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.08), tailMat);
          tl.position.set(sx, 0.82, 0.75); root.add(tl);
        }
      }

      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.72), seatMat);
      seat.position.set(0, modelId === 'drg' ? 0.96 : 0.88, 0.26); seat.castShadow = true; root.add(seat);

      steerGrp.position.set(0, 1.12, -0.44);
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.70, 8), darkMat);
      bar.rotation.z = Math.PI / 2; steerGrp.add(bar);
      for (const side of [-1, 1]) {
        const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.20, 6), chromeMat);
        stalk.position.set(side * 0.24, 0.10, -0.02); stalk.rotation.z = side * -0.4; steerGrp.add(stalk);
        const mir = modelId === 'many'
          ? new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.02, 12), chromeMat)
          : new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.07, 0.03), darkMat);
        if (modelId === 'many') mir.rotation.x = Math.PI / 2;
        mir.position.set(side * 0.30, 0.21, -0.02); steerGrp.add(mir);
      }
      root.add(steerGrp);
    }

    if (withLight) {
      headlight = new THREE.SpotLight(0xfff1cc, 0, spec.kind === 'car' ? 88 : 62, Math.PI / 4.6, 0.45, 1.15);
      headlight.position.set(0, spec.kind === 'car' ? 0.8 : 0.9, spec.kind === 'car' ? -2.2 : -0.9);
      headlight.target.position.set(0, 0.1, -20);
      root.add(headlight);
      root.add(headlight.target);
    }

    return {
      group: root, bodyMat, tailMat, headlight,
      wheelF, wheelR, wheels, steerGrp,
      spec, modelId, colorHex: cHex, colorName: cObj.name, plate: plateStr
    };
  }

  function ptInPoly(x, z, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], zi = poly[i][1];
      const xj = poly[j][0], zj = poly[j][1];
      if (((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / ((zj - zi) + 1e-9) + xi)) inside = !inside;
    }
    return inside;
  }

  function isSpotBlocked(x, z, data) {
    for (const b of (data.buildings || [])) {
      if (!b.poly || b.poly.length < 3 || (b.name && b.name.includes('國徽'))) continue;
      if (ptInPoly(x, z, b.poly)) return true;
    }
    for (const l of (data.leisure || [])) {
      if (!l.poly || l.poly.length < 3) continue;
      if (['pitch', 'swimming_pool', 'ice_rink'].includes(l.type) && ptInPoly(x, z, l.poly)) return true;
    }
    return false;
  }

  function findNearestRoadInfo(x, z, data) {
    let bestD = 999, bestAng = 0;
    for (const r of (data.roads || [])) {
      if (!r.pts || r.pts.length < 2) continue;
      if (!['primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'service', 'living_street'].includes(r.type)) continue;
      for (let i = 0; i < r.pts.length - 1; i++) {
        const a = r.pts[i], b = r.pts[i + 1];
        const dx = b[0] - a[0], dz = b[1] - a[1];
        const l2 = dx * dx + dz * dz;
        const t = l2 > 1e-5 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2)) : 0;
        const d = Math.hypot(x - (a[0] + dx * t), z - (a[1] + dz * t));
        if (d < bestD) { bestD = d; bestAng = Math.atan2(dz, dx); }
      }
    }
    return { d: bestD, ang: bestAng };
  }

  function prepare(data, terrainApi) {
    lots = [];
    bays = [];
    parkedSlots = [];
    prepared = false;

    const allDefs = [
      ...PARKING_LOT_DEFS.map(d => ({ ...d, isOfficial: true })),
      ...ROADSIDE_BAY_DEFS.map(d => ({ ...d, isOfficial: false }))
    ];

    for (const def of allDefs) {
      const isCar = !!def.isCarOnly;
      const cellW = isCar ? 3.2 : (def.mixCars ? 2.5 : 1.78);
      const depth = isCar ? 5.8 : (def.rows >= 2 ? 8.6 : 4.2);
      const width = def.cols * cellW + 1.8;
      const rd = findNearestRoadInfo(def.x, def.z, data);
      let x = def.x, z = def.z;
      const yaw = def.yawHint !== undefined ? def.yawHint : -rd.ang;

      // Gentle nudge if lot center sits right inside a building/court polygon
      if (isSpotBlocked(x, z, data)) {
        for (let r = 4; r <= 18; r += 4) {
          let moved = false;
          for (let a = 0; a < 8; a++) {
            const ang = (a / 8) * Math.PI * 2;
            const nx = def.x + Math.cos(ang) * r;
            const nz = def.z + Math.sin(ang) * r;
            if (!isSpotBlocked(nx, nz, data)) { x = nx; z = nz; moved = true; break; }
          }
          if (moved) break;
        }
      }

      const baseY = Math.max(1.5, terrainApi.getRawDemHeight(x, z));
      const lotObj = {
        ...def,
        x, z, y: baseY,
        width, depth, cellW, yaw,
        isCarOnly: isCar
      };
      if (def.isOfficial) lots.push(lotObj);
      else bays.push(lotObj);
    }

    prepared = true;
  }

  function smoothstep(e0, e1, x) {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  }

  // Smooth flat pad grading under all 21 official scooter parking lots & roadside bays!
  function getLotGradedHeight(x, z, h) {
    if (!prepared) return h;
    const all = lots.concat(bays);
    let bestW = 0, wSum = 0, hSum = 0;
    for (let i = 0; i < all.length; i++) {
      const lt = all[i];
      const hw = lt.width * 0.5;
      const hd = lt.depth * 0.5;
      const flatR = Math.max(hw, hd) + 1.4;
      const blendR = flatR + 8.5;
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

  function buildInstancedPools(scene) {
    const counts = {};
    for (const id of Object.keys(MODELS)) counts[id] = 0;
    for (const s of parkedSlots) counts[s.modelId] = (counts[s.modelId] || 0) + 1;

    instPools = {};
    for (const modelId of Object.keys(MODELS)) {
      const maxCount = (counts[modelId] || 0) + 56; // +56 spare dynamic slots for dismounted/re-parked rides!
      const geos = buildStaticModelGeos(modelId);
      const spec = MODELS[modelId];
      const bodyMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: spec.kind === 'car' ? 0.34 : 0.42,
        metalness: spec.kind === 'car' ? 0.40 : 0.22
      });
      const trimMat = new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.72,
        metalness: 0.18
      });
      const bodyMesh = new THREE.InstancedMesh(geos.bodyGeo, bodyMat, maxCount);
      const trimMesh = new THREE.InstancedMesh(geos.trimGeo, trimMat, maxCount);
      bodyMesh.castShadow = true;
      bodyMesh.receiveShadow = true;
      trimMesh.receiveShadow = true;
      bodyMesh.frustumCulled = false;
      trimMesh.frustumCulled = false;
      // Hide unused slots initially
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

    // Write all initial parked slots into the pools
    for (const s of parkedSlots) {
      assignPoolSlot(s);
    }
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
      dummy.position.set(s.x, s.y, s.z);
      dummy.rotation.set(0, s.yaw, s.modelId === 'youbike' ? 0.04 : 0.03);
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

  function addParkedEntry(modelId, x, y, z, yaw, colorHex) {
    const spec = MODELS[modelId] || MODELS.mmbcu;
    const cObj = colorHex !== undefined ? nearestColorObj(modelId, colorHex) : pick(spec.colors);
    const entry = {
      id: 'pk_' + parkedSlots.length,
      modelId,
      kind: spec.kind,
      spec,
      colorHex: cObj.hex,
      colorName: cObj.name,
      plate: randPlate(spec.platePrefix),
      x, y, z, yaw,
      active: true,
      colRadius: spec.colRadius
    };
    parkedSlots.push(entry);
    return entry;
  }

  function buildLotVisuals(lot, meshH) {
    const tx = window.NSYSU.textures;
    const cy = meshH(lot.x, lot.z) + 0.28;
    lot.deckY = cy;

    // Painted asphalt stall grid pad conforming gently over the graded flat pad
    const padGeo = new THREE.PlaneGeometry(lot.width, lot.depth);
    padGeo.rotateX(-Math.PI / 2);
    const padMat = new THREE.MeshStandardMaterial({
      map: tx.getParkingLotTexture(lot.cols, lot.rows, lot.isCarOnly),
      roughness: 0.88,
      polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3
    });
    const pad = new THREE.Mesh(padGeo, padMat);
    pad.position.set(lot.x, cy, lot.z);
    pad.rotation.y = lot.yaw;
    pad.renderOrder = 3;
    pad.receiveShadow = true;
    grp.add(pad);

    // Sleek 4.8m high frosted polycarbonate campus scooter canopy (clear sightlines & zero center pole!)
    if (lot.hasCanopy) {
      const canGrp = new THREE.Group();
      canGrp.position.set(lot.x, cy, lot.z);
      canGrp.rotation.y = lot.yaw;
      const roofY = 4.8;
      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(lot.width + 0.6, 0.14, lot.depth + 0.5),
        new THREE.MeshStandardMaterial({ color: 0x8fb0c9, roughness: 0.35, metalness: 0.25, transparent: true, opacity: 0.62 })
      );
      roof.position.y = roofY;
      roof.castShadow = true; roof.receiveShadow = true;
      canGrp.add(roof);
      const beamMat = new THREE.MeshStandardMaterial({ color: 0x3b444e, roughness: 0.55, metalness: 0.65 });
      const frontBeam = new THREE.Mesh(new THREE.BoxGeometry(lot.width + 0.6, 0.18, 0.16), beamMat);
      frontBeam.position.set(0, roofY - 0.08, lot.depth * 0.48);
      canGrp.add(frontBeam);
      const backBeam = new THREE.Mesh(new THREE.BoxGeometry(lot.width + 0.6, 0.18, 0.16), beamMat);
      backBeam.position.set(0, roofY - 0.08, -lot.depth * 0.48);
      canGrp.add(backBeam);
      const postGeo = new THREE.CylinderGeometry(0.095, 0.11, roofY, 8);
      for (const sx of [-lot.width * 0.47, lot.width * 0.47]) {
        for (const sz of [-lot.depth * 0.45, lot.depth * 0.45]) {
          const p = new THREE.Mesh(postGeo, beamMat);
          p.position.set(sx, roofY * 0.5, sz);
          canGrp.add(p);
        }
      }
      grp.add(canGrp);
    }

    // Authentic NSYSU Blue P Parking Signboard
    if (!lot.noSign) {
      const cosY = Math.cos(lot.yaw), sinY = Math.sin(lot.yaw);
      const lx = lot.width * 0.5 + 0.85, lz = lot.depth * 0.42;
      const sx = lot.x + lx * cosY + lz * sinY;
      const sz = lot.z - lx * sinY + lz * cosY;
      const sy = meshH(sx, sz) + 0.18;
      const signGrp = new THREE.Group();
      signGrp.position.set(sx, sy, sz);
      signGrp.rotation.y = lot.yaw;
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.065, 2.75, 8),
        new THREE.MeshStandardMaterial({ color: 0x5c646d, roughness: 0.5, metalness: 0.6 })
      );
      post.position.y = 1.38;
      signGrp.add(post);
      const sTex = tx.getParkingSignTexture(lot.id, lot.name);
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(2.35, 0.90, 0.08),
        [
          new THREE.MeshStandardMaterial({ color: 0x1456a0 }),
          new THREE.MeshStandardMaterial({ color: 0x1456a0 }),
          new THREE.MeshStandardMaterial({ color: 0x1456a0 }),
          new THREE.MeshStandardMaterial({ color: 0x1456a0 }),
          new THREE.MeshBasicMaterial({ map: sTex }),
          new THREE.MeshBasicMaterial({ map: sTex })
        ]
      );
      board.position.y = 2.62;
      signGrp.add(board);
      grp.add(signGrp);
    }

    // Populate diverse Taiwanese campus scooters/cars neatly inside the painted stalls (~80% full!)
    const cosY = Math.cos(lot.yaw), sinY = Math.sin(lot.yaw);
    for (let r = 0; r < lot.rows; r++) {
      for (let c = 0; c < lot.cols; c++) {
        // Leave ~18% open spaces so parking lots look realistic & invite players to park!
        if (lot.isOfficial && Math.random() < 0.18 && !(c === 0 && r === 0)) continue;
        const lx = -lot.width * 0.5 + 0.9 + (c + 0.5) * lot.cellW;
        const lz = lot.rows >= 2
          ? (r === 0 ? -lot.depth * 0.28 : lot.depth * 0.28)
          : 0;
        const wx = lot.x + lx * cosY + lz * sinY;
        const wz = lot.z - lx * sinY + lz * cosY;
        const wy = cy;
        const vYaw = lot.yaw + (r === 0 ? Math.PI : 0) + (Math.random() - 0.5) * 0.08;

        let modelId = randomScooterModel();
        if (lot.isCarOnly) {
          modelId = c === 0 ? 'pickup' : 'sedan';
        } else if (lot.mixCars) {
          if (c === 0) modelId = 'pickup';
          else if (c === lot.cols - 1) modelId = 'sedan';
          else modelId = randomScooterModel();
        }
        addParkedEntry(modelId, wx, wy, wz, vYaw);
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

  // Build 14 live AI campus traffic vehicles cruising real road loops (GTA Hijacking!)
  function spawnTraffic(meshH) {
    const loops = [
      {
        name: '蓮海路南北線',
        pts: [
          [-96, 240], [-104, 120], [-112, 0], [-114, -108],
          [-106, -168], [-94, -182], [-106, -196], [-118, -182],
          [-114, -108], [-108, 25], [-92, 165], [-66, 246]
        ]
      },
      {
        name: '海工海科院線',
        pts: [
          [-120, -185], [-168, -212], [-212, -278], [-234, -396],
          [-262, -495], [-310, -525], [-380, -580], [-250, -505],
          [-225, -390], [-204, -274], [-160, -206]
        ]
      },
      {
        name: '海堤夕陽線',
        pts: [
          [14, 248], [-58, 248], [-132, 248], [-192, 340],
          [-218, 466], [-320, 440], [-420, 408], [-210, 462],
          [-125, 258], [-20, 258], [60, 258]
        ]
      },
      {
        name: '圓環翠亨道線',
        pts: [
          [-92, -182], [-56, -158], [22, -160], [112, -165],
          [196, -152], [238, -142], [185, -160], [95, -156],
          [20, -158], [-52, -156], [-86, -172]
        ]
      },
      {
        name: '文學院柴山線',
        pts: [
          [-265, -525], [-310, -622], [-348, -765], [-438, -812],
          [-490, -838], [-440, -814], [-342, -762], [-304, -618]
        ]
      }
    ];

    const roster = [
      { loop: 0, modelId: 'jetsl' }, { loop: 0, modelId: 'gogoro' },
      { loop: 0, modelId: 'sedan' }, { loop: 0, modelId: 'mmbcu' },
      { loop: 1, modelId: 'drg' },   { loop: 1, modelId: 'cygnus' },
      { loop: 1, modelId: 'pickup' },{ loop: 2, modelId: 'many' },
      { loop: 2, modelId: 'sedan' }, { loop: 2, modelId: 'duke' },
      { loop: 3, modelId: 'mmbcu' }, { loop: 3, modelId: 'gogoro' },
      { loop: 4, modelId: 'jetsl' }, { loop: 4, modelId: 'drg' }
    ];

    const curves = loops.map(lp =>
      new THREE.CatmullRomCurve3(lp.pts.map(p => new THREE.Vector3(p[0], 0, p[1])), true, 'centripetal', 0.45)
    );

    trafficAgents = [];
    for (let i = 0; i < roster.length; i++) {
      const r = roster[i];
      const spec = MODELS[r.modelId];
      const colObj = pick(spec.colors);
      const plate = randPlate(spec.platePrefix);
      const hero = createHeroVehicle(r.modelId, colObj.hex, plate, false);
      let rider = null;
      if (spec.kind === 'scooter' && window.NSYSU.character) {
        rider = window.NSYSU.character.createCharacter({
          shirtColor: pick(['#2b6cb0', '#c53030', '#2f855a', '#d69e2e', '#6b46c1', '#38b2ac'])
        });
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
        id: 'tr_' + i,
        curve,
        t,
        speedT: spec.kind === 'car' ? 0.011 : 0.016,
        speedScale: 1,
        honkCd: 0,
        modelId: r.modelId,
        spec,
        colorHex: colObj.hex,
        colorName: colObj.name,
        plate,
        hero,
        rider,
        x: p0.x, y: y0, z: p0.z, yaw: 0
      });
    }
  }

  function build(scene, terrainApi) {
    if (!prepared) return;
    grp = new THREE.Group();
    const meshH = (x, z) => terrainApi.getMeshHeight ? terrainApi.getMeshHeight(x, z) : terrainApi.getTerrainHeight(x, z);

    for (const lot of lots) buildLotVisuals(lot, meshH);
    for (const bay of bays) buildLotVisuals(bay, meshH);
    buildYouBikeDocks(meshH);
    buildInstancedPools(scene);
    spawnTraffic(meshH);

    // Subtle pulsing ground highlight ring for the nearest claimable vehicle
    targetRing = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 1.48, 28),
      new THREE.MeshBasicMaterial({ color: 0x38f2ff, side: THREE.DoubleSide, transparent: true, opacity: 0.85, depthWrite: false })
    );
    targetRing.rotation.x = -Math.PI / 2;
    targetRing.visible = false;
    targetRing.renderOrder = 8;
    grp.add(targetRing);

    scene.add(grp);
    built = true;
  }

  // Solid collision against all ACTIVE parked scooters/cars (stolen ones immediately disappear!)
  function resolveParkedCollision(x, z, y, radius) {
    if (!built) return { x, z };
    let cx = x, cz = z;
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < parkedSlots.length; i++) {
        const s = parkedSlots[i];
        if (!s.active) continue;
        if (Math.abs(y - s.y) > 2.0) continue;
        const dx = cx - s.x, dz = cz - s.z;
        const minR = radius + s.colRadius * 0.72;
        if (Math.abs(dx) > minR || Math.abs(dz) > minR) continue;
        const d = Math.hypot(dx, dz);
        if (d < minR) {
          if (d < 0.001) { cx += minR; }
          else {
            const push = minR - d;
            cx += (dx / d) * push;
            cz += (dz / d) * push;
          }
        }
      }
    }
    return { x: cx, z: cz };
  }

  function findNearestClaimable(px, pz, maxDist = 5.6) {
    if (!built) return null;
    let best = null;
    let bestD = maxDist;

    for (let i = 0; i < parkedSlots.length; i++) {
      const s = parkedSlots[i];
      if (!s.active) continue;
      const d = Math.hypot(px - s.x, pz - s.z);
      if (d < Math.min(4.0, bestD)) {
        bestD = d;
        best = {
          type: 'parked',
          entry: s,
          dist: d,
          x: s.x, y: s.y, z: s.z,
          promptLabel: `按 [F] / [E] 騎走 ${s.spec.name}（${s.colorName} · ${s.plate}）`
        };
      }
    }
    for (let i = 0; i < trafficAgents.length; i++) {
      const ag = trafficAgents[i];
      const d = Math.hypot(px - ag.x, pz - ag.z);
      if (d < bestD) {
        bestD = d;
        best = {
          type: 'traffic',
          entry: ag,
          dist: d,
          x: ag.x, y: ag.y, z: ag.z,
          promptLabel: `按 [F] / [E] 攔下借騎 ${ag.spec.name}（${ag.colorName} · ${ag.plate}）`
        };
      }
    }
    return best;
  }

  function spawnDisplacedNpc(x, y, z, yaw, shirtColor) {
    if (!window.NSYSU.character || !grp) return;
    const parts = window.NSYSU.character.createCharacter({ shirtColor: shirtColor || '#e06655' });
    const sideX = x + Math.cos(yaw) * 1.9;
    const sideZ = z - Math.sin(yaw) * 1.9;
    parts.group.position.set(sideX, y, sideZ);
    parts.group.rotation.y = yaw + Math.PI * 0.5;
    grp.add(parts.group);
    displacedNpcs.push({ parts, life: 16, phase: 0, baseY: y });
  }

  function claimVehicle(cand) {
    if (!cand) return null;
    if (cand.type === 'parked') {
      const s = cand.entry;
      s.active = false;
      updateSlotMatrix(s);
      return {
        modelId: s.modelId,
        colorHex: s.colorHex,
        colorName: s.colorName,
        plate: s.plate,
        spec: s.spec
      };
    } else if (cand.type === 'traffic') {
      const ag = cand.entry;
      const out = {
        modelId: ag.modelId,
        colorHex: ag.colorHex,
        colorName: ag.colorName,
        plate: ag.plate,
        spec: ag.spec
      };
      // Displace NPC rider onto roadside with surprised hop + toast!
      spawnDisplacedNpc(ag.x, ag.y, ag.z, ag.yaw, '#e87a52');
      const lines = HIJACK_TOASTS[ag.modelId] || ['「欸同學借你騎記得停回停車場！」'];
      if (window.NSYSU.ui) window.NSYSU.ui.toast(pick(lines));
      if (window.NSYSU.audio && window.NSYSU.audio.playHorn) window.NSYSU.audio.playHorn(ag.spec.kind);

      // Respawn this traffic slot on the far side of its loop with a fresh color & plate
      ag.t = (ag.t + 0.48) % 1;
      const newCol = pick(ag.spec.colors);
      ag.colorHex = newCol.hex;
      ag.colorName = newCol.name;
      ag.plate = randPlate(ag.spec.platePrefix);
      if (ag.hero && ag.hero.bodyMat) {
        if (ag.modelId === 'mmbcu' && window.NSYSU.mmbcu) {
          const cwMap = { 0x2c5c46: 'mambaGreen', 0xdce3e8: 'pearlWhite', 0x20252c: 'obsidianBlack', 0x2d4f6b: 'steelBlue' };
          window.NSYSU.mmbcu.applyColorway(ag.hero, cwMap[newCol.hex] || 'mambaGreen');
        } else {
          ag.hero.bodyMat.color.setHex(newCol.hex);
        }
      }
      return out;
    }
    return null;
  }

  // Leave the player's current vehicle physically parked on the spot (reuses pool or allocates spare slot!)
  function parkVehicleAt(vehData, x, y, z, yaw) {
    if (!vehData || !built) return;
    // Try recycling an inactive slot of the same model first
    let reused = parkedSlots.find(s => !s.active && s.modelId === vehData.modelId);
    if (reused) {
      reused.x = x; reused.y = y; reused.z = z; reused.yaw = yaw;
      reused.colorHex = vehData.colorHex;
      reused.colorName = vehData.colorName;
      reused.plate = vehData.plate;
      reused.active = true;
      updateSlotMatrix(reused);
      return;
    }
    const entry = addParkedEntry(vehData.modelId, x, y, z, yaw, vehData.colorHex);
    entry.plate = vehData.plate;
    assignPoolSlot(entry);
  }

  function update(dt, playerState, isNight = 0) {
    if (!built) return;
    const terrain = window.NSYSU.terrain;

    // Animate moving AI traffic vehicles (brake & yield when walking player steps in front!)
    for (let i = 0; i < trafficAgents.length; i++) {
      const ag = trafficAgents[i];
      if (ag.honkCd > 0) ag.honkCd -= dt;
      const distPlayer = Math.hypot(playerState.x - ag.x, playerState.z - ag.z);
      const shouldYield = (playerState.mode === 'walk' && distPlayer < 7.2);
      ag.speedScale = THREE.MathUtils.lerp(ag.speedScale, shouldYield ? 0 : 1, dt * 6);
      if (shouldYield && ag.honkCd <= 0 && distPlayer < 5.5) {
        ag.honkCd = 5.5;
        if (window.NSYSU.audio && window.NSYSU.audio.playHorn) window.NSYSU.audio.playHorn(ag.spec.kind);
      }

      ag.t = (ag.t + dt * ag.speedT * ag.speedScale) % 1;
      const p = ag.curve.getPointAt(ag.t);
      const pn = ag.curve.getPointAt((ag.t + 0.012) % 1);
      const py = Math.max(0.4, terrain.getSurfaceHeight(p.x, p.z));
      const yaw = Math.atan2(-(pn.x - p.x), -(pn.z - p.z));
      ag.x = p.x; ag.y = py; ag.z = p.z; ag.yaw = yaw;
      ag.hero.group.position.set(p.x, py, p.z);
      ag.hero.group.rotation.y = yaw;

      // Wheel spin & brake light feedback
      const effSpd = ag.speedScale * (ag.spec.kind === 'car' ? 12 : 14);
      if (ag.hero.wheels) {
        const spin = -effSpd * dt / (ag.spec.kind === 'car' ? 0.34 : 0.24);
        for (const w of ag.hero.wheels) w.rotation.x += spin;
      }
      if (ag.hero.tailMat) {
        ag.hero.tailMat.emissiveIntensity = shouldYield ? 3.0 : (isNight > 0.25 ? 1.8 : 1.0);
      }
      if (ag.rider && window.NSYSU.character) {
        window.NSYSU.character.animate(ag.rider, { mode: 'scooter', speed: effSpd, onGround: true, dt });
      }
    }

    // Animate surprised dismounted NPC pedestrians
    for (let i = displacedNpcs.length - 1; i >= 0; i--) {
      const n = displacedNpcs[i];
      n.life -= dt;
      n.phase += dt * 7;
      if (n.life > 14.5) {
        n.parts.group.position.y = n.baseY + Math.abs(Math.sin(n.phase)) * 0.28;
      } else {
        n.parts.group.position.y = n.baseY;
      }
      if (n.life <= 0) {
        grp.remove(n.parts.group);
        displacedNpcs.splice(i, 1);
      }
    }

    // Update pulsing target ring under nearest claimable vehicle when walking
    if (playerState.mode === 'walk') {
      currentHighlight = findNearestClaimable(playerState.x, playerState.z, 5.6);
      if (currentHighlight && targetRing) {
        targetRing.visible = true;
        targetRing.position.set(currentHighlight.x, currentHighlight.y + 0.08, currentHighlight.z);
        const pulse = 1 + Math.sin(performance.now() * 0.008) * 0.09;
        const radScale = currentHighlight.type === 'traffic' ? 1.15 : (currentHighlight.entry.kind === 'car' ? 1.85 : 0.92);
        targetRing.scale.setScalar(radScale * pulse);
        targetRing.material.color.setHex(currentHighlight.type === 'traffic' ? 0xffcb42 : 0x38f2ff);
      } else if (targetRing) {
        targetRing.visible = false;
      }
    } else {
      currentHighlight = null;
      if (targetRing) targetRing.visible = false;
    }
  }

  return {
    MODELS,
    prepare,
    build,
    update,
    getLotGradedHeight,
    resolveParkedCollision,
    findNearestClaimable,
    getCurrentHighlight: () => currentHighlight,
    claimVehicle,
    parkVehicleAt,
    createHeroVehicle,
    getParkingLots: () => lots,
    getAllParkingSpots: () => lots.concat(bays),
    getStats: () => ({ lots: lots.length, bays: bays.length, parked: parkedSlots.filter(s => s.active).length, traffic: trafficAgents.length })
  };
})();
