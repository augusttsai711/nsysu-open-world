/* NSYSU.io - Refined Articulated Collegiate 3D Character with Auto-Helmet */
window.NSYSU = window.NSYSU || {};

window.NSYSU.character = (function () {
  let faceTex = null;

  function getFaceTexture() {
    if (faceTex) return faceTex;
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#f3cbb0';
    ctx.fillRect(0, 0, 256, 256);

    // Subtle rosy cheeks
    const blushL = ctx.createRadialGradient(78, 152, 4, 78, 152, 26);
    blushL.addColorStop(0, 'rgba(240,120,110,0.28)');
    blushL.addColorStop(1, 'rgba(240,120,110,0)');
    ctx.fillStyle = blushL; ctx.fillRect(50, 126, 56, 52);
    const blushR = ctx.createRadialGradient(178, 152, 4, 178, 152, 26);
    blushR.addColorStop(0, 'rgba(240,120,110,0.28)');
    blushR.addColorStop(1, 'rgba(240,120,110,0)');
    ctx.fillStyle = blushR; ctx.fillRect(150, 126, 56, 52);

    // Eyebrows
    ctx.strokeStyle = '#33251e';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(64, 102); ctx.quadraticCurveTo(84, 93, 102, 100); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(154, 100); ctx.quadraticCurveTo(172, 93, 192, 102); ctx.stroke();

    // Eyes with crisp white specular highlights
    for (const ex of [84, 172]) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.ellipse(ex, 128, 19, 15, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#231c18';
      ctx.beginPath(); ctx.arc(ex, 129, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5c4132';
      ctx.beginPath(); ctx.arc(ex, 134, 7, 0, Math.PI); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(ex - 4, 124, 4.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(ex + 5, 133, 2, 0, Math.PI * 2); ctx.fill();
    }

    // Subtle nose & friendly smile
    ctx.strokeStyle = '#c49172';
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(128, 138); ctx.lineTo(125, 154); ctx.lineTo(132, 156); ctx.stroke();
    ctx.strokeStyle = '#a85d4c';
    ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.arc(128, 166, 19, Math.PI * 0.16, Math.PI * 0.84); ctx.stroke();

    faceTex = new THREE.CanvasTexture(c);
    if (THREE.sRGBEncoding) faceTex.encoding = THREE.sRGBEncoding;
    return faceTex;
  }

  function createCharacter(opts = {}) {
    const shirtColor = opts.shirtColor || '#2663a8';
    const root = new THREE.Group();

    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf3cbb0, roughness: 0.65 });
    const hairMat = new THREE.MeshStandardMaterial({ color: opts.hairColor || 0x241d19, roughness: 0.72 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.68 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xecf0f4, roughness: 0.6 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x2c3645, roughness: 0.82 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0x232931, roughness: 0.55 });
    const bagMat = new THREE.MeshStandardMaterial({ color: 0x3b4858, roughness: 0.75 });
    const bagAccent = new THREE.MeshStandardMaterial({ color: 0xf29f3d, roughness: 0.6 });

    // Torso pivot (leans slightly forward when riding scooter/bike)
    const bodyPivot = new THREE.Group();
    bodyPivot.position.y = 0.88;
    root.add(bodyPivot);

    // Tailored hoodie torso (rounded tapered cylinder)
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.16, 0.50, 12), shirtMat);
    torso.scale.set(1.25, 1.0, 0.78);
    torso.position.y = 0.25;
    torso.castShadow = true;
    bodyPivot.add(torso);

    // Shoulders rounded cap
    const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 8), shirtMat);
    shoulderCap.scale.set(1.18, 0.42, 0.72);
    shoulderCap.position.y = 0.47;
    bodyPivot.add(shoulderCap);

    // Hoodie collar & front drawstring/zipper stripe
    const hood = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.048, 8, 14), shirtMat);
    hood.rotation.x = Math.PI / 2 - 0.18;
    hood.position.set(0, 0.52, 0.03);
    bodyPivot.add(hood);
    const zipLine = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.44, 0.02), trimMat);
    zipLine.position.set(0, 0.24, -0.145);
    bodyPivot.add(zipLine);

    // Slim campus backpack with straps & water bottle
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.40, 0.16), bagMat);
    bag.position.set(0, 0.27, 0.21);
    bag.castShadow = true;
    bodyPivot.add(bag);
    const bagPocket = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.04), bagAccent);
    bagPocket.position.set(0, 0.18, 0.30);
    bodyPivot.add(bagPocket);
    const bottle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 0.16, 8),
      new THREE.MeshStandardMaterial({ color: 0x4db8ff, transparent: true, opacity: 0.85 })
    );
    bottle.position.set(0.18, 0.21, 0.20);
    bodyPivot.add(bottle);

    // Neck & sculpted head (facing -Z!)
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.068, 0.12, 10), skinMat);
    neck.position.y = 0.56;
    bodyPivot.add(neck);

    const headGrp = new THREE.Group();
    headGrp.position.y = 0.72;
    bodyPivot.add(headGrp);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 14), skinMat);
    head.scale.set(0.96, 1.04, 0.94);
    head.castShadow = true;
    headGrp.add(head);

    // Face decal plane cleanly curving right in front (-Z)
    const facePlane = new THREE.Mesh(
      new THREE.CircleGeometry(0.135, 16),
      new THREE.MeshStandardMaterial({ map: getFaceTexture(), roughness: 0.65 })
    );
    facePlane.position.set(0, -0.01, -0.155);
    facePlane.rotation.y = Math.PI;
    headGrp.add(facePlane);

    // Sculpted multi-piece hair (hidden when wearing full scooter helmet)
    const hairGrp = new THREE.Group();
    const hairCrown = new THREE.Mesh(new THREE.SphereGeometry(0.182, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
    hairCrown.position.y = 0.025;
    hairCrown.scale.set(0.98, 1.02, 1.0);
    hairGrp.add(hairCrown);
    const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.165, 12, 10), hairMat);
    hairBack.position.set(0, 0.0, 0.06);
    hairBack.scale.set(0.96, 0.96, 0.85);
    hairGrp.add(hairBack);
    const bangs = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.065, 0.07), hairMat);
    bangs.position.set(0, 0.115, -0.13);
    bangs.rotation.x = 0.25;
    hairGrp.add(bangs);
    headGrp.add(hairGrp);

    // Auto-toggled 3/4 Open-Face Motorcycle Helmet (leaves face & eyes clearly visible!)
    const helmetGrp = new THREE.Group();
    const helmetMat = new THREE.MeshStandardMaterial({ color: 0x222a30, roughness: 0.22, metalness: 0.52 });
    // Crown shell covers top & back only so front face (-Z) stays wide open!
    const hShell = new THREE.Mesh(
      new THREE.SphereGeometry(0.205, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.50),
      helmetMat
    );
    hShell.position.set(0, 0.04, 0.01);
    hShell.castShadow = true;
    helmetGrp.add(hShell);
    // Back/side cheek wrap (open front!)
    const hBack = new THREE.Mesh(
      new THREE.CylinderGeometry(0.198, 0.190, 0.20, 14, 1, true, -Math.PI * 0.62, Math.PI * 1.24),
      helmetMat
    );
    hBack.position.set(0, -0.02, 0.02);
    helmetGrp.add(hBack);
    // Flush subtle racing stripe following dome curve
    const hStripe = new THREE.Mesh(
      new THREE.TorusGeometry(0.207, 0.014, 6, 14, Math.PI * 0.65),
      new THREE.MeshStandardMaterial({ color: 0x3b8c6b, roughness: 0.3 })
    );
    hStripe.rotation.y = Math.PI / 2;
    hStripe.rotation.z = Math.PI * 0.18;
    hStripe.position.set(0, 0.04, 0.01);
    helmetGrp.add(hStripe);
    // Flipped-up clear smoked half-visor brow shield above eyes so face shows!
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.045, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x18242e, transparent: true, opacity: 0.72, roughness: 0.1 })
    );
    visor.position.set(0, 0.125, -0.175);
    visor.rotation.x = 0.25;
    helmetGrp.add(visor);
    helmetGrp.visible = false;
    headGrp.add(helmetGrp);

    // Articulated arms (shoulder -> upper arm -> forearm -> hand)
    function makeArm(side) {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * 0.25, 0.45, 0);
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.048, 0.26, 8), shirtMat);
      upper.position.y = -0.13;
      upper.castShadow = true;
      shoulder.add(upper);
      const elbow = new THREE.Group();
      elbow.position.y = -0.25;
      const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.040, 0.24, 8), shirtMat);
      fore.position.y = -0.12;
      fore.castShadow = true;
      elbow.add(fore);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.046, 8, 8), skinMat);
      hand.position.y = -0.25;
      elbow.add(hand);
      shoulder.add(elbow);
      bodyPivot.add(shoulder);
      return { shoulder, elbow };
    }
    const armL = makeArm(-1);
    const armR = makeArm(1);

    // Articulated legs (hip -> thigh -> knee -> shin -> sneakers with white sole)
    function makeLeg(side) {
      const hip = new THREE.Group();
      hip.position.set(side * 0.10, 0.875, 0);
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.062, 0.39, 10), pantsMat);
      thigh.position.y = -0.20;
      thigh.castShadow = true;
      hip.add(thigh);
      const knee = new THREE.Group();
      knee.position.y = -0.39;
      const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.060, 0.050, 0.39, 10), pantsMat);
      shin.position.y = -0.20;
      shin.castShadow = true;
      knee.add(shin);
      // Sneaker
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.085, 0.22), shoeMat);
      shoe.position.set(0, -0.42, -0.04);
      shoe.castShadow = true;
      knee.add(shoe);
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.028, 0.226), trimMat);
      sole.position.set(0, -0.46, -0.04);
      knee.add(sole);
      hip.add(knee);
      root.add(hip);
      return { hip, knee };
    }
    const legL = makeLeg(-1);
    const legR = makeLeg(1);

    return {
      group: root,
      bodyPivot,
      headGrp,
      hairGrp,
      helmetGrp,
      shirtMat,
      armL, armR,
      legL, legR,
      animPhase: 0
    };
  }

  function setShirtColor(parts, hex) {
    if (parts && parts.shirtMat && hex) {
      parts.shirtMat.color.set(hex);
    }
  }

  function animate(parts, ctx) {
    if (!parts) return;
    const mode = ctx.mode || 'walk';
    const speed = ctx.speed || 0;
    const dt = ctx.dt || 0.016;
    const steer = ctx.steer || 0;

    // Auto-helmet on MMBCU scooter!
    const onScooter = (mode === 'scooter');
    parts.helmetGrp.visible = onScooter;
    parts.hairGrp.visible = !onScooter;

    if (onScooter) {
      parts.bodyPivot.rotation.x = -0.18;
      parts.bodyPivot.position.y = 0.88;
      // Arms reach smoothly forward to grip MMBCU handlebars
      parts.armL.shoulder.rotation.set(0.95, 0.08, -0.18);
      parts.armL.elbow.rotation.set(0.38, 0, 0);
      parts.armR.shoulder.rotation.set(0.95, -0.08, 0.18);
      parts.armR.elbow.rotation.set(0.38, 0, 0);
      // Legs seated cleanly above footboard with generous fairing clearance (zero leg clipping!)
      parts.legL.hip.rotation.set(1.08, 0, -0.18);
      parts.legL.knee.rotation.set(-1.22, 0, 0);
      parts.legR.hip.rotation.set(1.08, 0, 0.18);
      parts.legR.knee.rotation.set(-1.22, 0, 0);
      parts.headGrp.rotation.y = steer * 0.25;
    } else if (mode === 'bike') {
      parts.bodyPivot.rotation.x = -0.26;
      parts.armL.shoulder.rotation.set(1.05, 0.05, -0.12);
      parts.armL.elbow.rotation.set(0.28, 0, 0);
      parts.armR.shoulder.rotation.set(1.05, -0.05, 0.12);
      parts.armR.elbow.rotation.set(0.28, 0, 0);
      parts.animPhase += dt * (speed * 1.1);
      parts.legL.hip.rotation.set(0.95 + Math.sin(parts.animPhase) * 0.42, 0, 0);
      parts.legL.knee.rotation.set(-0.9 - Math.cos(parts.animPhase) * 0.35, 0, 0);
      parts.legR.hip.rotation.set(0.95 - Math.sin(parts.animPhase) * 0.42, 0, 0);
      parts.legR.knee.rotation.set(-0.9 + Math.cos(parts.animPhase) * 0.35, 0, 0);
    } else if (mode === 'kayak') {
      parts.bodyPivot.rotation.x = 0.0;
      parts.animPhase += dt * Math.max(1.5, speed * 0.55);
      parts.armL.shoulder.rotation.set(0.85, 0.2, -0.25);
      parts.armL.elbow.rotation.set(0.5 + Math.sin(parts.animPhase) * 0.3, 0, 0);
      parts.armR.shoulder.rotation.set(0.85, -0.2, 0.25);
      parts.armR.elbow.rotation.set(0.5 - Math.sin(parts.animPhase) * 0.3, 0, 0);
      parts.legL.hip.rotation.set(1.35, 0, 0);
      parts.legR.hip.rotation.set(1.35, 0, 0);
      parts.legL.knee.rotation.set(-0.3, 0, 0);
      parts.legR.knee.rotation.set(-0.3, 0, 0);
    } else if (mode === 'glider') {
      parts.bodyPivot.rotation.x = -0.15;
      parts.armL.shoulder.rotation.set(2.4, 0, -0.45);
      parts.armL.elbow.rotation.set(0.25, 0, 0);
      parts.armR.shoulder.rotation.set(2.4, 0, 0.45);
      parts.armR.elbow.rotation.set(0.25, 0, 0);
      parts.legL.hip.rotation.set(0.25, 0, -0.06);
      parts.legL.knee.rotation.set(-0.45, 0, 0);
      parts.legR.hip.rotation.set(0.10, 0, 0.06);
      parts.legR.knee.rotation.set(-0.32, 0, 0);
    } else {
      // Walk / Sprint / Idle
      parts.bodyPivot.rotation.x = speed > 7.5 ? -0.14 : (speed > 0.5 ? -0.04 : 0);
      parts.headGrp.rotation.y = 0;
      if (speed > 0.45 && ctx.onGround !== false) {
        parts.animPhase += dt * speed * 1.65;
        const swing = Math.min(0.75, speed * 0.085);
        const s = Math.sin(parts.animPhase);
        parts.legL.hip.rotation.set(s * swing, 0, 0);
        parts.legL.knee.rotation.set(Math.max(0, -s * swing * 0.85), 0, 0);
        parts.legR.hip.rotation.set(-s * swing, 0, 0);
        parts.legR.knee.rotation.set(Math.max(0, s * swing * 0.85), 0, 0);
        parts.armL.shoulder.rotation.set(-s * swing * 0.82, 0, -0.08);
        parts.armL.elbow.rotation.set(Math.max(0, s * 0.35 + 0.15), 0, 0);
        parts.armR.shoulder.rotation.set(s * swing * 0.82, 0, 0.08);
        parts.armR.elbow.rotation.set(Math.max(0, -s * 0.35 + 0.15), 0, 0);
        parts.bodyPivot.position.y = 0.88 + Math.abs(Math.cos(parts.animPhase)) * 0.032;
      } else {
        // Relaxed breathing idle
        parts.animPhase += dt * 2.0;
        const breath = Math.sin(parts.animPhase) * 0.012;
        parts.legL.hip.rotation.set(0, 0, -0.03);
        parts.legL.knee.rotation.set(0, 0, 0);
        parts.legR.hip.rotation.set(0, 0, 0.03);
        parts.legR.knee.rotation.set(0, 0, 0);
        parts.armL.shoulder.rotation.set(0.05, 0, -0.10 + breath);
        parts.armL.elbow.rotation.set(0.18, 0, 0);
        parts.armR.shoulder.rotation.set(0.05, 0, 0.10 - breath);
        parts.armR.elbow.rotation.set(0.18, 0, 0);
        parts.bodyPivot.position.y = 0.88 + breath * 0.6;
      }
    }
  }

  return {
    createCharacter,
    setShirtColor,
    animate
  };
})();
