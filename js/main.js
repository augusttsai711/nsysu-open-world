/* NSYSU Open World - Bootstrap & Main Loop */
window.NSYSU = window.NSYSU || {};

window.NSYSU.game = (function () {
  let renderer = null;
  let scene = null;
  let camera = null;
  let lastTime = 0;
  let timeOfDay = 16.8;
  let autoTime = false;
  let hudAccum = 0;
  let envState = { isNight: 0, sunsetFactor: 0.6, dayFactor: 0.6 };

  function init() {
    const data = window.NSYSU_WORLD;
    if (!data) {
      alert('找不到校園地理資料 data/nsysu-world.js，請先執行 scripts/fetch-nsysu-data.ps1。');
      return;
    }

    const canvas = document.getElementById('game-canvas');
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    if (THREE.sRGBEncoding) renderer.outputEncoding = THREE.sRGBEncoding;
    if (THREE.ACESFilmicToneMapping) {
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 0.95;
    }

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.35, 3600);

    // Procedural bright coastal sky/studio reflection map so cars & scooters gleam like real showroom lacquer!
    if (THREE.PMREMGenerator) {
      const envC = document.createElement('canvas');
      envC.width = 256; envC.height = 128;
      const ectx = envC.getContext('2d');
      const g = ectx.createLinearGradient(0, 0, 0, 128);
      g.addColorStop(0.0, '#6db6df');
      g.addColorStop(0.45, '#d6eef8');
      g.addColorStop(0.50, '#fff7e8');
      g.addColorStop(0.56, '#b8c49e');
      g.addColorStop(1.0, '#5a6650');
      ectx.fillStyle = g;
      ectx.fillRect(0, 0, 256, 128);
      // Warm sun studio softbox highlight
      const sg = ectx.createRadialGradient(85, 32, 2, 85, 32, 26);
      sg.addColorStop(0, 'rgba(255,250,235,1.0)');
      sg.addColorStop(0.4, 'rgba(255,240,200,0.45)');
      sg.addColorStop(1, 'rgba(255,240,200,0.0)');
      ectx.fillStyle = sg;
      ectx.fillRect(50, 0, 70, 70);
      const envTex = new THREE.CanvasTexture(envC);
      envTex.mapping = THREE.EquirectangularReflectionMapping;
      if (THREE.sRGBEncoding) envTex.encoding = THREE.sRGBEncoding;
      const pmrem = new THREE.PMREMGenerator(renderer);
      pmrem.compileEquirectangularShader();
      scene.environment = pmrem.fromEquirectangular(envTex).texture;
      envTex.dispose();
      pmrem.dispose();
    }

    timeOfDay = window.NSYSU.config.defaultTimeOfDay;

    // Build real-world subsystems (three-stage terrain/roadbed/parking-pad grading!)
    window.NSYSU.terrain.initData(data);
    if (window.NSYSU.roads) window.NSYSU.roads.prepare(data, window.NSYSU.terrain);
    if (window.NSYSU.vehicles) window.NSYSU.vehicles.prepare(data, window.NSYSU.terrain);
    window.NSYSU.terrain.buildScene(scene);
    if (window.NSYSU.roads) window.NSYSU.roads.build(scene, window.NSYSU.terrain);
    window.NSYSU.buildings.init(scene, data);
    if (window.NSYSU.vehicles) window.NSYSU.vehicles.build(scene, window.NSYSU.terrain);
    window.NSYSU.player.init(scene, canvas);
    window.NSYSU.entities.init(scene);
    window.NSYSU.gameplay.init(scene);
    if (window.NSYSU.mp) window.NSYSU.mp.init(scene);
    window.NSYSU.ui.init(data, {
      onTimeChange(t) { timeOfDay = t; }
    });

    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    lastTime = performance.now();
    requestAnimationFrame(loop);
  }

  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    if (autoTime) {
      timeOfDay = (timeOfDay + dt * 0.08) % 24;
    }

    const pState = window.NSYSU.player.getState();
    envState = window.NSYSU.terrain.updateEnvironment(timeOfDay, dt, pState, scene);
    window.NSYSU.buildings.updateNightLights(envState.isNight, envState.sunsetFactor);
    if (window.NSYSU.roads) {
      window.NSYSU.roads.updateNightLights(envState.isNight, envState.sunsetFactor);
      if (window.NSYSU.roads.updateTrafficLights) window.NSYSU.roads.updateTrafficLights(dt, envState.isNight);
    }
    window.NSYSU.player.update(dt, camera, envState.isNight);
    if (window.NSYSU.vehicles) window.NSYSU.vehicles.update(dt, pState, envState.isNight);
    window.NSYSU.entities.update(dt, pState);
    const nearestLm = window.NSYSU.gameplay.update(dt, pState);
    const localScore = window.NSYSU.gameplay.getDiscovered().size * 100 + window.NSYSU.gameplay.getCollectedCount() * 150;
    if (window.NSYSU.mp) window.NSYSU.mp.update(dt, pState, localScore);

    window.NSYSU.audio.update(dt, {
      distCoast: window.NSYSU.terrain.distToCoast(pState.x, pState.z),
      inWater: pState.inWater,
      mode: pState.mode,
      vehModel: pState.vehModel,
      speed: pState.speed,
      rpm: pState.rpm,
      gear: pState.gear,
      autoGearNum: pState.autoGearNum,
      y: pState.y,
      isNight: envState.isNight > 0.5
    });

    hudAccum += dt;
    if (hudAccum >= 0.1) {
      hudAccum = 0;
      window.NSYSU.ui.updateHud(pState, nearestLm, localScore);
    }

    renderer.render(scene, camera);
  }

  // Expose debug helpers for automated verification
  function getStats() {
    return {
      player: window.NSYSU.player.getState(),
      timeOfDay,
      worldBuildings: window.NSYSU.buildings.getStats(),
      discovered: window.NSYSU.gameplay.getDiscovered().size,
      totalLandmarks: window.NSYSU.config.landmarkDefs.length,
      demRange: window.NSYSU_WORLD ? [window.NSYSU_WORLD.dem.minH, window.NSYSU_WORLD.dem.maxH] : null
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  return {
    getStats,
    fastTravelById(id) {
      const lm = window.NSYSU.config.landmarkDefs.find(d => d.id === id);
      if (lm) window.NSYSU.ui.fastTravel(lm);
    },
    setTime(t) {
      window.NSYSU.ui.setTimeOfDay(t);
    }
  };
})();
