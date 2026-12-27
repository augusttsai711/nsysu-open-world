/* NSYSU Open World - Configuration, Landmarks & Building Style Rules */
window.NSYSU = window.NSYSU || {};

window.NSYSU.config = {
  world: {
    lat0: 22.6265,
    lon0: 120.2655,
    metersPerDegLon: 111320 * Math.cos(22.6265 * Math.PI / 180),
    metersPerDegLat: 110740
  },
  defaultTimeOfDay: 15.2, // Bright warm Kaohsiung sunlit afternoon matching nsysu-guard!
  seaLevel: 0.0,
  spawnMatch: '行政大樓',
  // Convert lat/lon to local world (x, z)
  latLonToXZ(lat, lon) {
    const w = this.world;
    return {
      x: (lon - w.lon0) * w.metersPerDegLon,
      z: -(lat - w.lat0) * w.metersPerDegLat
    };
  },
  // Curated 22 real NSYSU landmarks. When `match` is set, resolved dynamically from OSM building/road center.
  landmarkDefs: [
    {
      id: 'tunnel',
      name: '西子灣隧道',
      en: 'Sizihwan Tunnel',
      category: '校門/交通',
      icon: '🚇',
      match: '西子灣隧道',
      matchType: 'road',
      offset: [0, 0],
      radius: 165,
      lat: 22.62482, lon: 120.26797,
      desc: '建於1928年日治時期的穿山古蹟隧道，是所有中山人通往哈瑪星與市區的必經時光通道，全長約260公尺。'
    },
    {
      id: 'admin',
      name: '行政大樓',
      en: 'Administration Building',
      category: '行政核心',
      icon: '🏛️',
      match: '行政大樓',
      radius: 42,
      lat: 22.62586, lon: 120.26582,
      desc: '中山大學最具代表性的紅磚地標建築，位於校園心臟地帶，面向菩提樹廣場與西子灣夕陽。'
    },
    {
      id: 'plaza',
      name: '菩提樹廣場 / 國徽圓環',
      en: 'Bodhi Plaza & Emblem Circle',
      category: '行政核心',
      icon: '🌳',
      match: '中華民國國徽',
      radius: 36,
      lat: 22.62674, lon: 120.26585,
      desc: '校園中央最著名的交會地標，被翠綠菩提樹環繞，是迎新、社團擺攤與拍照集合的起點。'
    },
    {
      id: 'library',
      name: '圖資大樓',
      en: 'Library & Information Bldg',
      category: '行政核心',
      icon: '📚',
      match: '圖資大樓',
      radius: 40,
      lat: 22.62741, lon: 120.26586,
      desc: '高達12層的校園最高地標，期中期末考人滿為患；從高樓層遠眺，整個西子灣與高雄港盡收眼底。'
    },
    {
      id: 'mgmt',
      name: '社會科學與管理學院',
      en: 'Colleges of Management & Social Sciences',
      category: '學院',
      icon: '💼',
      match: '社會科學與管理學院',
      radius: 44,
      lat: 22.62656, lon: 120.26535,
      desc: '中山著名的商管與社科重鎮，多次榮獲AACSB國際商管認證，緊鄰圖資大樓與菩提樹廣場。'
    },
    {
      id: 'eng_sci',
      name: '理工學院 / 電資大樓',
      en: 'Science, Engineering & EE/CS',
      category: '學院',
      icon: '⚙️',
      match: '電資大樓',
      radius: 52,
      lat: 22.62725, lon: 120.26752,
      desc: '集結物理、化學、生科、材料與電資大樓的理工核心聚落，夜間實驗室總是燈火通明。'
    },
    {
      id: 'hall',
      name: '逸仙館',
      en: 'Sun Yat-sen Hall',
      category: '行政核心',
      icon: '🎭',
      match: '逸仙館',
      radius: 36,
      lat: 22.62481, lon: 120.26533,
      desc: '中山大學舉辦畢業典禮、重要演講與大型藝文演出的主場館，見證無數屆學子的青春回憶。'
    },
    {
      id: 'ir_bldg',
      name: '國際研究大樓',
      en: 'International Research Bldg',
      category: '學院',
      icon: '🌐',
      match: '國際研究大樓',
      radius: 40,
      lat: 22.62385, lon: 120.26607,
      desc: '位於靠山側的大型國際會議與教學大樓，鄰近體育館與田徑場。'
    },
    {
      id: 'activity',
      name: '學生活動中心',
      en: 'Student Activity Center',
      category: '行政核心',
      icon: '🧋',
      match: '學生活動中心',
      radius: 42,
      lat: 22.62835, lon: 120.26505,
      desc: '社團辦公室、便利商店與學生餐廳聚集地。溫馨提醒：提著早餐和珍奶出門時請嚴防柴山獼猴！'
    },
    {
      id: 'cks_villa',
      name: '蔣公行館 / 路易莎咖啡 Louisa Coffee',
      en: 'Louisa Coffee (Sizihwan Memorial Hall)',
      category: '古蹟/秘境',
      icon: '☕',
      match: '蔣介石行館',
      radius: 35,
      lat: 22.62733, lon: 120.26473,
      desc: '海景第一排的歷史古蹟現為超人氣「路易莎咖啡 Louisa Coffee 西子灣蔣公行館門市」，戶外露天座可邊喝莊園拿鐵邊看夕陽；後方即是被蓮海路高架橋完整覆蓋的路橋下機車停車場（P08）！'
    },
    {
      id: 'beach',
      name: '西子灣沙灘會館 / 海水浴場',
      en: 'Sizihwan Beach Resort',
      category: '運動/海灘',
      icon: '🏖️',
      match: '西子灣沙灘會館',
      radius: 48,
      lat: 22.62481, lon: 120.26459,
      desc: '全台唯一擁有天然沙灘的國立大學！每逢傍晚，金色夕陽灑滿台灣海峽，浪漫得宛如明信片。'
    },
    {
      id: 'marine_sports',
      name: '西子灣海域運動中心',
      en: 'Sizihwan Water Sports Center',
      category: '運動/海灘',
      icon: '🛶',
      match: '西子灣海域運動中心',
      matchType: 'leisure',
      radius: 44,
      lat: 22.62677, lon: 120.26410,
      desc: '風帆、SUP與獨木舟出海基地！按 [4] 即可划著西灣獨木舟探索台灣海峽。'
    },
    {
      id: 'seawall',
      name: '中山大學海堤道路',
      en: 'NSYSU Seawall Road',
      category: '運動/海灘',
      icon: '🌅',
      match: '中山大學海堤道路',
      matchType: 'road',
      radius: 50,
      lat: 22.6262, lon: 120.2623,
      desc: '傳說中「蘿蔔坑」與情侶看夕陽的聖地，海堤旁排滿消波塊，吹著海風騎單車或機車最為愜意。'
    },
    {
      id: 'track',
      name: '田徑場 / 泳池與球場群',
      en: 'Track, Pool & Sports Courts',
      category: '運動/海灘',
      icon: '🏃',
      match: '中山大學足球場',
      matchType: 'leisure',
      radius: 58,
      lat: 22.62299, lon: 120.26494,
      desc: '擁有標準紅土跑道、足球場、露天泳池及籃排網棒壘球場，傍晚總有熱血的體育課與社團練習。'
    },
    {
      id: 'gym',
      name: '中山大學體育館',
      en: 'NSYSU Gymnasium',
      category: '運動/海灘',
      icon: '🏀',
      match: '中山大學體育館',
      radius: 38,
      lat: 22.62478, lon: 120.26627,
      desc: '校園室內運動主場館，可舉辦籃球、排球、羽球與大型校內賽事。'
    },
    {
      id: 'marine_sci',
      name: '海洋科學學院 / 海工館 / 造波池',
      en: 'College of Marine Sciences',
      category: '學院',
      icon: '🌊',
      match: '海洋科學學院',
      radius: 50,
      lat: 22.63123, lon: 120.26179,
      desc: '全台灣最靠近海的學院！海工館、海資館與造波池就在海岸線旁，出教室就能做海洋觀測。'
    },
    {
      id: 'liberal_arts',
      name: '文學院 / 觀海平台',
      en: 'College of Liberal Arts',
      category: '學院',
      icon: '⛰️',
      match: '文學院',
      radius: 46,
      lat: 22.63458, lon: 120.26097,
      desc: '坐落於柴山半山腰的最高學府！擁有360度無敵海景平台與全校最密集的台灣獼猴軍團。非常適合開滑翔翼 [5] 起飛！'
    },
    {
      id: 'art_bldg',
      name: '藝術大樓',
      en: 'Fine Arts Building',
      category: '學院',
      icon: '🎨',
      match: '藝術大樓',
      radius: 38,
      lat: 22.63424, lon: 120.26213,
      desc: '隱身於半山腰林蔭中的藝文殿堂，與文學院相望，四周常傳來悠揚的琴聲與海浪拍岸聲。'
    },
    {
      id: 'wuling',
      name: '武嶺山莊（一～四村）',
      en: 'Wu-Ling Student Dormitories',
      category: '宿舍',
      icon: '🏠',
      match: '武嶺二村',
      radius: 48,
      lat: 22.63009, lon: 120.26364,
      desc: '依山而建的經典學生宿舍群，住武嶺的人每天都有免費的腿力訓練與猴子早安叫醒服務。'
    },
    {
      id: 'cuiheng',
      name: '翠亨山莊（H/L棟與山莊群）',
      en: 'Tsui-Heng Student Dormitories',
      category: '宿舍',
      icon: '🏡',
      match: '翠亨山莊L棟',
      radius: 48,
      lat: 22.62803, lon: 120.26866,
      desc: '位於靠山側的大型宿舍聚落，環境清幽綠意盎然，但記得關緊窗戶以免獼猴來訪。'
    },
    {
      id: 'consulate',
      name: '打狗英國領事館官邸',
      en: 'Former British Consulate at Takow',
      category: '古蹟/秘境',
      icon: '🧱',
      match: '打狗英國領事館官邸',
      radius: 44,
      lat: 22.61880, lon: 120.26698,
      desc: '矗立在哨船頭山丘上的維多利亞紅磚古蹟，可俯瞰高雄港第一港口大船入港與西子灣壯闊海景。'
    },
    {
      id: 'rb_activity',
      name: '蓮海路標線圓環（活動中心口）',
      en: 'Activity Center Marked Roundabout',
      category: '校門/交通',
      icon: '🔄',
      match: null,
      offset: [0, 0],
      radius: 26,
      lat: 22.62814, lon: 120.26447,
      desc: '中山大學總務處與學生會透過參與式設計啟用的「單車道標線圓環」，配合槽化線與逆時針標線簡化三岔路口動線，禮讓環內來車與行人。'
    },
    {
      id: 'shoushan_peak',
      name: '柴山秘境觀海高點',
      en: 'Shoushan Ridge Overlook',
      category: '古蹟/秘境',
      icon: '🪂',
      match: null,
      radius: 50,
      lat: 22.6335, lon: 120.2680,
      desc: '東北側壽山高處的絕佳視野，海拔超過120公尺！在這裡按下 [5] 張開滑翔翼，一路俯瞰整個中山大學滑降西子灣沙灘吧！'
    }
  ],
  // Style resolver for OSM buildings — authentic NSYSU red-brick & terracotta campus identity!
  getBuildingStyle(b) {
    const n = b.name || '';
    const t = b.type || 'yes';
    let style = 'nsysuTerracotta';
    let roof = 'flat';
    let levels = b.levels || 0;

    if (n.includes('行政大樓') || n.includes('英國領事館') || n.includes('十八王公') || n.includes('代天宮') || n.includes('福德宮') || n.includes('二位元帥')) {
      style = 'redBrick';
      if (n.includes('英國領事館')) { roof = 'hip'; levels = 2; }
      else if (n.includes('行政大樓')) { roof = 'flat'; levels = levels || 7; }
      else { roof = 'gable'; levels = levels || 2; }
    } else if (n.includes('圖資大樓')) {
      style = 'libraryTower';
      levels = 11;
      roof = 'helipad';
    } else if (n.includes('國際研究')) {
      style = 'irGlass';
      levels = levels || 6;
    } else if (n.includes('電資')) {
      style = 'eecsModern';
      levels = levels || 7;
    } else if (n.includes('理工學院') || n.includes('材料') || n.includes('物理') || n.includes('化學') || n.includes('生科')) {
      style = 'engArcade';
      levels = levels || 5;
    } else if (n.includes('海洋科學') || n.includes('海工館') || n.includes('海洋資源') || n.includes('造波池')) {
      style = 'marineBlue';
      levels = n.includes('造波池') ? 1 : (levels || 4);
    } else if (n.includes('蔣介石行館') || n.includes('蔣公行館') || n.includes('西灣藝廊')) {
      style = 'historicVilla';
      roof = 'hip';
      levels = 2;
    } else if (n.includes('武嶺') || n.includes('翠亨') || n.includes('宿舍') || t === 'dormitory') {
      style = 'dormTerracotta';
      levels = levels || (n.includes('L棟') || n.includes('H棟') ? 7 : 5);
    } else if (n.includes('體育館') || t === 'stadium') {
      style = 'gymWall';
      roof = 'dome';
      levels = 4;
    } else if (n.includes('逸仙館')) {
      style = 'nsysuTerracotta';
      roof = 'vault';
      levels = 4;
    } else if (n.includes('文學院') || n.includes('藝術大樓')) {
      style = 'artsBrick';
      levels = levels || 4;
      roof = 'terrace';
    } else if (n.includes('社會科學') || n.includes('管理學院')) {
      style = 'nsysuTerracotta';
      levels = levels || 5;
    } else if (n.includes('西子灣沙灘會館')) {
      style = 'historicVilla';
      levels = 3;
      roof = 'hip';
    } else if (n.includes('貨櫃')) {
      style = 'containerBase';
      levels = 2;
    } else if (n.includes('看臺') || t === 'grandstand') {
      style = 'nsysuTerracotta';
      levels = 2;
    } else if (n.includes('學生活動中心')) {
      style = 'nsysuTerracotta';
      levels = levels || 6;
    } else if (n.includes('理') || n.includes('物理') || n.includes('化學') || n.includes('生科')) {
      style = 'nsysuTerracotta';
      levels = levels || 5;
    } else if (t === 'apartments' || t === 'hotel') {
      style = 'dormTerracotta';
      levels = levels || 6;
    } else if (t === 'retail' || t === 'transportation') {
      style = 'artsBrick';
      levels = levels || 2;
    }

    if (!levels || levels <= 0) {
      levels = (t === 'university') ? 4 : 3;
    }
    const height = Math.max(4.5, levels * 3.6);
    return { style, roof, levels, height };
  },
  // Snacks and collectible coin spots
  snackVendors: [
    { name: '活動中心早餐店', lat: 22.62835, lon: 120.26478, snack: '蛋餅＋大冰奶', icon: '🥪' },
    { name: '路易莎咖啡（蔣公行館門市）', lat: 22.62733, lon: 120.26455, snack: '莊園拿鐵＋腿排瑪芬堡', icon: '☕' },
    { name: '西灣海堤攤販', lat: 22.62615, lon: 120.26248, snack: '西灣黑糖珍奶', icon: '🧋' },
    { name: '隧道口超商', lat: 22.62472, lon: 120.26930, snack: '香蕉誘餌束', icon: '🍌' },
    { name: '武嶺補給站', lat: 22.62958, lon: 120.26412, snack: '飯糰與豆漿', icon: '🍙' }
  ]
};
