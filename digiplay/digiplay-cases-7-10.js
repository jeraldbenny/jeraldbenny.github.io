// =============================================================
// CASES 7, 8, 9, 10: PBR + PROCEDURAL NORMALS + AO + BLOOM + ACES
// Inspired by story-reel-animator lighting, depth, contact shadow & organic shape rules
// =============================================================

// Procedural Tangent-Space Normal Map generator from 2D height callback
function makeNormalTex(w, h, heightFn, strength = 2.4) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  const heights = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      heights[y * w + x] = heightFn(x, y, w, h);
    }
  }
  const img = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const xL = heights[y * w + ((x - 1 + w) % w)];
      const xR = heights[y * w + ((x + 1) % w)];
      const yU = heights[((y - 1 + h) % h) * w + x];
      const yD = heights[((y + 1) % h) * w + x];
      const dx = (xL - xR) * strength;
      const dy = (yU - yD) * strength;
      const dz = 1.0;
      const len = Math.hypot(dx, dy, dz);
      const idx = (y * w + x) * 4;
      img.data[idx] = Math.floor(((dx / len) * 0.5 + 0.5) * 255);
      img.data[idx + 1] = Math.floor(((dy / len) * 0.5 + 0.5) * 255);
      img.data[idx + 2] = Math.floor(((dz / len) * 0.5 + 0.5) * 255);
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// Procedural Roughness Map generator
function makeRoughTex(w, h, drawFn) {
  const tex = makeCanvasTex(w, h, drawFn);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// Contact Shadow (Ambient Occlusion base ellipse under placed props & furniture)
let _aoTex = null;
function getAoShadowTex() {
  if (_aoTex) return _aoTex;
  _aoTex = makeCanvasTex(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(0,0,0,0.62)');
    g.addColorStop(0.55, 'rgba(0,0,0,0.28)');
    g.addColorStop(1, 'rgba(0,0,0,0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
  return _aoTex;
}
function addContactShadow(parent, x, y, z, sx = 0.24, sz = 0.24, op = 0.65) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(sx * 0.9, sz * 0.9),
    new THREE.MeshBasicMaterial({ map: getAoShadowTex(), transparent: true, opacity: op * 0.65, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, y + 0.002, z);
  parent.add(m);
  return m;
}

// Crisp Additive Radial Light Glint Sprite (restrained so scene stays sharp)
let _bloomTex = null;
function getBloomTex() {
  if (_bloomTex) return _bloomTex;
  _bloomTex = makeCanvasTex(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.25, 'rgba(255,255,255,0.30)');
    g.addColorStop(0.55, 'rgba(255,255,255,0.05)');
    g.addColorStop(1, 'rgba(255,255,255,0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
  return _bloomTex;
}
function addBloomHalo(parent, x, y, z, colorHex, scale = 0.45, opacity = 0.55) {
  if (scale >= 1.0) return null;
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({
    map: getBloomTex(),
    color: colorHex,
    transparent: true,
    opacity: opacity * 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  spr.scale.set(scale * 0.65, scale * 0.65, 1);
  spr.position.set(x, y, z);
  parent.add(spr);
  return spr;
}

// Atmospheric dust disabled to keep scenes sharp and high-contrast
function addFloatingDust() { return; }

// Rounded extruded plate helper (avoids harsh sharp-cornered boxes)
function makeBevelBoxGeo(w, h, d, r = 0.014, bevel = 0.005) {
  const s = new THREE.Shape();
  const hw = w / 2 - r, hd = d / 2 - r;
  s.moveTo(-hw, -d / 2);
  s.lineTo(hw, -d / 2); s.quadraticCurveTo(w / 2, -d / 2, w / 2, -hd);
  s.lineTo(w / 2, hd); s.quadraticCurveTo(w / 2, d / 2, hw, d / 2);
  s.lineTo(-hw, d / 2); s.quadraticCurveTo(-w / 2, d / 2, -w / 2, hd);
  s.lineTo(-w / 2, -hd); s.quadraticCurveTo(-w / 2, -d / 2, -hw, -d / 2);
  const geo = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.004, h - bevel * 2), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2 });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, bevel, 0);
  return geo;
}

function buildCases7to10Room(caseId) {
  const darkMetalNorm = makeNormalTex(128, 128, (x, y) => Math.sin(x * 0.45) * 0.15 + Math.cos(y * 0.35) * 0.1, 1.2);
  const darkSteel = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.72, roughness: 0.36, normalMap: darkMetalNorm });
  const silverSteel = new THREE.MeshStandardMaterial({ color: 0xd8e2ef, metalness: 0.88, roughness: 0.22, normalMap: darkMetalNorm });

  if (caseId === 7) {
    // =========================================================================
    // CASE 7: SUPPLY-CHAIN IMPLANT — PORT SHIPPING CONTAINER BAY
    // =========================================================================
    const dockTex = makeCanvasTex(512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#181e28'; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 4200; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.20)';
        ctx.fillRect((i * 79) % w, (i * 131) % h, 2, 2);
      }
      ctx.fillStyle = '#eab308'; ctx.fillRect(0, 470, w, 16);
      ctx.fillStyle = '#111827';
      for (let x = 0; x < w; x += 48) ctx.fillRect(x, 470, 22, 16);
    });
    dockTex.wrapS = dockTex.wrapT = THREE.RepeatWrapping; dockTex.repeat.set(3, 3);
    const dockNorm = makeNormalTex(256, 256, (x, y) => Math.sin(x * 0.4) * Math.cos(y * 0.4) * 0.35 + (((x * 37 + y * 91) % 13) / 20), 1.6);
    dockNorm.repeat.set(3, 3);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(13, 11), new THREE.MeshStandardMaterial({ map: dockTex, normalMap: dockNorm, roughness: 0.86, metalness: 0.08 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

    // Animated Rippling Harbor Water with Painted Sea Texture, Scrolling Ripples & Harbor Shimmer Light
    const waterTex = makeCanvasTex(256, 256, (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#0c3b5e');
      grad.addColorStop(0.5, '#13507a');
      grad.addColorStop(1, '#0b3252');
      ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
      for (let y = 8; y < h; y += 20) {
        ctx.strokeStyle = y % 40 === 8 ? 'rgba(125,211,252,0.34)' : 'rgba(56,189,248,0.22)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 8) {
          const wy = y + Math.sin((x / w) * Math.PI * 4 + y * 0.1) * 4;
          if (x === 0) ctx.moveTo(x, wy); else ctx.lineTo(x, wy);
        }
        ctx.stroke();
      }
    });
    waterTex.wrapS = waterTex.wrapT = THREE.RepeatWrapping;
    waterTex.repeat.set(6, 3);
    const waveNorm = makeNormalTex(256, 256, (x, y, w, h) => (
      Math.sin((x / w) * Math.PI * 8) * 0.6 + Math.cos((y / h) * Math.PI * 10) * 0.6 + Math.sin(((x + y) / w) * Math.PI * 6) * 0.4
    ), 2.8);
    waveNorm.repeat.set(6, 3);
    const waterGeo = new THREE.PlaneGeometry(44, 15, 52, 24);
    const waterMat = new THREE.MeshStandardMaterial({
      map: waterTex,
      color: 0x3898c8,
      emissive: 0x0b3456,
      emissiveIntensity: 0.48,
      roughness: 0.24,
      metalness: 0.16,
      normalMap: waveNorm,
      normalScale: new THREE.Vector2(1.4, 1.4)
    });
    const water = new THREE.Mesh(waterGeo, waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.set(0, -0.22, -10.5);
    water.userData = { isSeaWaves: true };
    scene.add(water);
    const seaLight = new THREE.PointLight(0x38bdf8, 0.95, 22);
    seaLight.position.set(0, 2.8, -10.0); scene.add(seaLight);

    const quayEdge = new THREE.Mesh(makeBevelBoxGeo(16, 0.36, 0.54, 0.04, 0.015), new THREE.MeshStandardMaterial({ color: 0x334155, normalMap: dockNorm, roughness: 0.88 }));
    quayEdge.position.set(0, -0.22, -5.2); scene.add(quayEdge);
    [-3.7, 3.7].forEach(bx => {
      const bGeo = new THREE.LatheGeometry([new THREE.Vector2(0.12, 0), new THREE.Vector2(0.10, 0.06), new THREE.Vector2(0.075, 0.24), new THREE.Vector2(0.105, 0.28), new THREE.Vector2(0.09, 0.33), new THREE.Vector2(0, 0.34)], 14);
      const bollard = new THREE.Mesh(bGeo, darkSteel);
      bollard.position.set(bx, -0.02, -4.85); scene.add(bollard);
    });

    function makeCorrugatedContainerMat(baseHex, codeStr, stickerHex) {
      const tex = makeCanvasTex(256, 128, (ctx, w, h) => {
        ctx.fillStyle = baseHex; ctx.fillRect(0, 0, w, h);
        for (let x = 0; x < w; x += 14) {
          ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(x, 0, 5, h);
          ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(x + 6, 0, 4, h);
        }
        ctx.fillStyle = 'rgba(120,53,15,0.22)'; ctx.fillRect(14, 90, 68, 32);
        ctx.fillStyle = stickerHex || '#facc15'; ctx.fillRect(18, 22, 26, 26);
        ctx.fillStyle = '#0f172a'; ctx.fillRect(22, 26, 18, 6);
        ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 16px monospace'; ctx.fillText(codeStr, 118, 34);
        ctx.font = '10px monospace'; ctx.fillText('45G1 • MAX 30T', 118, 52);
      });
      const nMap = makeNormalTex(128, 64, (x) => Math.sin((x / 128) * Math.PI * 18) * 0.85, 2.2);
      return new THREE.MeshStandardMaterial({ map: tex, normalMap: nMap, roughness: 0.65, metalness: 0.34 });
    }

    // Moving Twilight Clouds across 3 depth & altitude bands
    const cloudMat = new THREE.MeshBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.28, fog: false });
    [
      [-6.5, 2.72, -9.2,  1.2, 0.0042],
      [ 1.8, 2.80, -8.8,  1.3, 0.0036],
      [ 6.8, 2.70, -9.6,  1.1, 0.0048],
      [-4.2, 3.35, -10.8, 1.5, 0.0030],
      [ 0.5, 3.45, -11.4, 1.7, 0.0025],
      [ 5.4, 3.30, -10.4, 1.4, 0.0034],
      [-2.2, 3.95, -12.6, 1.8, 0.0022],
      [ 4.2, 4.02, -12.2, 1.6, 0.0027]
    ].forEach(([cx, cy, cz, sc, spd]) => {
      const cloud = new THREE.Group();
      [[0, 0, 0.85, 0.23], [-0.62, -0.05, 0.62, 0.18], [0.64, -0.04, 0.66, 0.20]].forEach(([ox, oy, rx, ry]) => {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), cloudMat);
        puff.scale.set(rx * sc, ry * sc, 0.32 * sc);
        puff.position.set(ox * sc, oy * sc, 0);
        cloud.add(puff);
      });
      cloud.position.set(cx, cy, cz);
      cloud.userData = { isDriftX: true, driftSpeed: spd, driftBound: 12 };
      scene.add(cloud);
    });

    // Sculpted Realistic Cargo Container Ship bobbing gently in sea waves (no blocky rectangle hull)
    const ship = new THREE.Group();
    const hullShape = new THREE.Shape();
    hullShape.moveTo(-4.1, -0.78);
    hullShape.lineTo(2.4, -0.84);
    hullShape.quadraticCurveTo(4.0, -0.76, 4.85, 0.0);
    hullShape.quadraticCurveTo(4.0, 0.76, 2.4, 0.84);
    hullShape.lineTo(-4.1, 0.78);
    hullShape.quadraticCurveTo(-4.45, 0.45, -4.35, 0);
    hullShape.quadraticCurveTo(-4.45, -0.45, -4.1, -0.78);
    const hullGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 0.70, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 2 });
    hullGeo.rotateX(-Math.PI / 2);
    const shipTex = makeCanvasTex(256, 128, (ctx) => {
      ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, 256, 128);
      ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 16px monospace'; ctx.fillText('MV PACIFIC CREST', 42, 68);
    });
    const hullMesh = new THREE.Mesh(hullGeo, new THREE.MeshStandardMaterial({ map: shipTex, color: 0x162238, roughness: 0.55, metalness: 0.35 }));
    hullMesh.position.y = 0.0; ship.add(hullMesh);

    const waterLineGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 0.16, bevelEnabled: false });
    waterLineGeo.rotateX(-Math.PI / 2);
    const waterLineMesh = new THREE.Mesh(waterLineGeo, new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.65 }));
    waterLineMesh.scale.set(1.01, 1, 1.01); waterLineMesh.position.y = -0.05; ship.add(waterLineMesh);

    const foamRing = new THREE.Mesh(waterLineGeo, new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.25 }));
    foamRing.scale.set(1.05, 0.2, 1.08); foamRing.position.y = -0.02; ship.add(foamRing);

    const deckPlate = new THREE.Mesh(waterLineGeo, new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 }));
    deckPlate.scale.set(0.97, 0.35, 0.96); deckPlate.position.y = 0.72; ship.add(deckPlate);

    // Multi-tier sculpted white ship bridge with bridge wings, radar & funnel
    const bridgeBase = new THREE.Mesh(makeBevelBoxGeo(1.15, 0.86, 1.32, 0.04, 0.015), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45 }));
    bridgeBase.position.set(-3.1, 0.74, 0); ship.add(bridgeBase);
    const bridgeUpper = new THREE.Mesh(makeBevelBoxGeo(0.94, 0.40, 1.62, 0.04, 0.015), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }));
    bridgeUpper.position.set(-2.98, 1.56, 0); ship.add(bridgeUpper);
    const bridgeWin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 1.48), new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xfacc15, emissiveIntensity: 0.85 }));
    bridgeWin.position.set(-2.50, 1.76, 0); ship.add(bridgeWin);
    addBloomHalo(ship, -2.50, 1.76, 0, 0xfacc15, 0.55, 0.35);
    const radarMast = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.042, 0.52, 8), silverSteel);
    radarMast.position.set(-2.98, 2.20, 0); ship.add(radarMast);
    const radarBar = new THREE.Mesh(makeBevelBoxGeo(0.36, 0.04, 0.06, 0.01, 0.005), silverSteel);
    radarBar.position.set(-2.98, 2.40, 0); radarBar.userData = { isSpinY: true, spinSpeed: 0.08 }; ship.add(radarBar);
    const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, 0.58, 12), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 }));
    funnel.position.set(-3.55, 1.85, 0); ship.add(funnel);
    const shipMastLed = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xfacc15, emissiveIntensity: 1.0 }));
    shipMastLed.position.set(-2.98, 2.50, 0);
    shipMastLed.userData = { isBlinkLed: true, onCol: 0xfacc15, offCol: 0x332200, onBase: 0xfde047, offBase: 0x443300, period: 700, phase: 120 };
    ship.add(shipMastLed);
    addBloomHalo(ship, -2.98, 2.50, 0, 0xfacc15, 0.45, 0.5);

    const shipMats = [
      makeCorrugatedContainerMat('#991b1b', 'EVER-409', '#facc15'),
      makeCorrugatedContainerMat('#0f766e', 'MAER-882', '#fb923c'),
      makeCorrugatedContainerMat('#1d4ed8', 'CMA-2041', '#facc15'),
      makeCorrugatedContainerMat('#b45309', 'HAPA-771', '#38bdf8'),
      makeCorrugatedContainerMat('#15803d', 'ONE-3310', '#facc15')
    ];
    for (let sx = 0; sx < 4; sx++) {
      for (let tier = 0; tier < 2; tier++) {
        [-0.36, 0.36].forEach((sz, rz) => {
          const scBox = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.42, 0.62), shipMats[(sx + tier + rz) % shipMats.length]);
          scBox.position.set(-1.55 + sx * 1.24, 0.94 + tier * 0.44, sz);
          ship.add(scBox);
        });
      }
    }
    ship.position.set(0.4, -0.18, -8.8);
    ship.userData = { isBobWater: true, baseY: -0.18 };
    scene.add(ship);

    // Main Investigation Shipping Container Shell
    const containerTex = makeCanvasTex(512, 256, (ctx, w, h) => {
      ctx.fillStyle = '#1e3a5f'; ctx.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 24) {
        ctx.fillStyle = '#162d4a'; ctx.fillRect(x, 0, 10, h);
        ctx.fillStyle = '#264b7a'; ctx.fillRect(x + 12, 0, 8, h);
      }
      ctx.fillStyle = 'rgba(180,83,9,0.16)'; ctx.fillRect(30, 180, 140, 60); ctx.fillRect(320, 40, 90, 85);
      ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 24px monospace'; ctx.fillText('MAER-409218', 300, 60);
      ctx.font = '15px monospace'; ctx.fillText('22G1 • TARE 2240 KG', 300, 86);
    });
    containerTex.wrapS = containerTex.wrapT = THREE.RepeatWrapping; containerTex.repeat.set(2, 1);
    const containerNorm = makeNormalTex(256, 64, (x) => Math.sin((x / 256) * Math.PI * 22) * 0.85, 2.2);
    const containerMat = new THREE.MeshStandardMaterial({ map: containerTex, normalMap: containerNorm, roughness: 0.68, metalness: 0.35 });

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.20, 0.14), containerMat);
    backWall.position.set(0, 1.10, -2.35); backWall.receiveShadow = true; scene.add(backWall);
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.20, 3.8), containerMat);
    leftWall.position.set(-2.6, 1.10, -0.45); leftWall.receiveShadow = true; scene.add(leftWall);
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.20, 3.8), containerMat);
    rightWall.position.set(2.6, 1.10, -0.45); rightWall.receiveShadow = true; scene.add(rightWall);
    const roofBeam = new THREE.Mesh(new THREE.BoxGeometry(5.34, 0.12, 3.9), containerMat);
    roofBeam.position.set(0, 2.22, -0.45); scene.add(roofBeam);

    // Side Container Stacks with corrugated texture + stickers + contact shadow
    [
      [-4.25, 0.90, -1.65, '#991b1b', 'MSC-4410',  '#facc15'],
      [-4.25, 2.65, -1.65, '#065f46', 'ONE-8832',  '#fb923c'],
      [ 4.25, 0.90, -1.65, '#b45309', 'CMA-5520',  '#38bdf8'],
      [ 4.25, 2.65, -1.65, '#0f766e', 'COSC-991',  '#facc15']
    ].forEach(([sx, sy, sz, col, code, stick]) => {
      const sideStack = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.72, 3.2), makeCorrugatedContainerMat(col, code, stick));
      sideStack.position.set(sx, sy, sz); scene.add(sideStack);
    });

    [-1, 1].forEach(side => {
      const door = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.12, 0.10), containerMat);
      door.position.set(side * 2.95, 1.06, 1.95);
      door.rotation.y = side * -0.52;
      scene.add(door);
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 2.04, 8), silverSteel);
      bar.position.set(side * 2.92, 1.06, 1.95);
      scene.add(bar);
    });

    // Realistic STS Harbor Gantry Cranes with A-frame legs, operator cab, boom, cables & blinking red beacons + bloom
    const craneMat = new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.5, metalness: 0.42, normalMap: darkMetalNorm });
    [-2.4, 2.4].forEach((cx, idx) => {
      const sign = cx < 0 ? -1 : 1;
      const crane = new THREE.Group();
      [-0.24, 0.24].forEach(lx => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.55, 0.16), craneMat);
        leg.position.set(lx, 1.275, 0); leg.rotation.z = lx > 0 ? 0.07 : -0.07; crane.add(leg);
      });
      const crossTie = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.10, 0.18), craneMat);
      crossTie.position.set(0, 1.85, 0); crane.add(crossTie);
      const cab = new THREE.Mesh(makeBevelBoxGeo(0.46, 0.30, 0.34, 0.04, 0.01), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }));
      cab.position.set(0, 2.15, 0.04); crane.add(cab);
      const jib = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.14, 0.20), craneMat);
      jib.position.set(-sign * 0.55, 2.48, 0); crane.add(jib);
      const trolley = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.10, 0.22), darkSteel);
      trolley.position.set(-sign * 0.85, 2.36, 0); crane.add(trolley);
      [-0.06, 0.06].forEach(cx2 => {
        const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.52, 6), silverSteel);
        cable.position.set(-sign * 0.85 + cx2, 2.08, 0); crane.add(cable);
      });
      [[0, 2.66, 0], [-sign * 0.72, 2.60, 0], [-sign * 1.38, 2.58, 0]].forEach(([bx, by, bz], bIdx) => {
        const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), new THREE.MeshStandardMaterial({ color: 0xff2222, emissive: 0xff2222, emissiveIntensity: 1.0 }));
        beacon.position.set(bx, by, bz);
        beacon.userData = { isBlinkLed: true, onCol: 0xff2222, offCol: 0x220000, onBase: 0xff3333, offBase: 0x330000, period: 520, phase: idx * 260 + bIdx * 130 };
        crane.add(beacon);
        addBloomHalo(crane, bx, by, bz, 0xff3333, 0.42, 0.45);
      });
      crane.position.set(cx, 0, -5.6);
      scene.add(crane);
    });

    // Wood-grained Pallets & Unobstructed Shipping Crate + AO Contact Shadows
    const woodTex = makeCanvasTex(256, 256, (ctx) => {
      ctx.fillStyle = '#7c532c'; ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#4a2f15'; ctx.lineWidth = 3;
      for (let y = 0; y < 256; y += 42) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke(); }
    });
    const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, normalMap: dockNorm, roughness: 0.88 });
    [-1.75, 1.35].forEach((px) => {
      const pallet = new THREE.Mesh(makeBevelBoxGeo(1.15, 0.14, 0.95, 0.02, 0.008), woodMat);
      pallet.position.set(px, 0, -1.25); pallet.receiveShadow = true; scene.add(pallet);
      addContactShadow(scene, px, 0, -1.25, 1.35, 1.15, 0.55);
    });
    const crate = new THREE.Mesh(makeBevelBoxGeo(0.68, 0.48, 0.58, 0.025, 0.01), woodMat);
    crate.position.set(1.92, 0.01, 0.22); crate.castShadow = true; crate.receiveShadow = true; scene.add(crate);
    addContactShadow(scene, 1.92, 0, 0.22, 0.88, 0.78, 0.6);

    const benchTop = new THREE.Mesh(makeBevelBoxGeo(3.1, 0.055, 1.05, 0.03, 0.01), darkSteel);
    benchTop.position.set(0, 0.70, -0.02); benchTop.castShadow = true; benchTop.receiveShadow = true; scene.add(benchTop);
    addContactShadow(scene, 0, 0, -0.02, 3.3, 1.25, 0.62);
    [[-1.4, -0.45], [1.4, -0.45], [-1.4, 0.42], [1.4, 0.42]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(makeBevelBoxGeo(0.06, 0.70, 0.06, 0.012, 0.004), darkSteel);
      leg.position.set(lx, 0, lz); scene.add(leg);
    });

    const workLamp = new THREE.Mesh(makeBevelBoxGeo(1.4, 0.05, 0.12, 0.02, 0.005), new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0xe0f2fe, emissiveIntensity: 0.9 }));
    workLamp.position.set(0, 2.11, -0.1); scene.add(workLamp);
    addBloomHalo(scene, 0, 2.08, -0.1, 0xbae6fd, 1.2, 0.35);
    const bayLight = new THREE.PointLight(0xe0f2fe, 0.85, 7.5);
    bayLight.position.set(0, 1.98, 0.1); scene.add(bayLight);
    const harborAmber = new THREE.PointLight(0xf59e0b, 0.55, 9.0);
    harborAmber.position.set(2.8, 2.0, 1.8); scene.add(harborAmber);
    addFloatingDust(22, 0xbae6fd, 5.2, 0.4, 2.0, -2.0, 1.2);
  }
  else if (caseId === 8) {
    // =========================================================================
    // CASE 8: SMART VAULT HEIST — LUXURY BANK SAFETY-DEPOSIT ROOM
    // =========================================================================
    const marbleTex = makeCanvasTex(512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#0e1118'; ctx.fillRect(0, 0, w, h);
      // Luxury Nero Marquina gold & silver marble veining
      for (let v = 0; v < 18; v++) {
        ctx.strokeStyle = v % 3 === 0 ? 'rgba(212,175,55,0.22)' : 'rgba(226,232,240,0.12)';
        ctx.lineWidth = v % 3 === 0 ? 1.8 : 1.0;
        ctx.beginPath();
        let x = (v * 67) % w, y = 0;
        ctx.moveTo(x, y);
        for (let s = 1; s <= 6; s++) {
          x += Math.sin(v + s * 1.4) * 42;
          y = (s * h) / 6;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(212,175,55,0.16)'; ctx.lineWidth = 2;
      for (let p = 0; p < w; p += 128) { ctx.strokeRect(p, 0, 128, h); ctx.strokeRect(0, p, w, 128); }
    });
    marbleTex.wrapS = marbleTex.wrapT = THREE.RepeatWrapping; marbleTex.repeat.set(3, 3);
    const marbleNorm = makeNormalTex(256, 256, (x, y) => ((x % 64 < 2 || y % 64 < 2) ? -0.8 : 0.05 * Math.sin(x * 0.2)), 1.5);
    marbleNorm.repeat.set(3, 3);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(11, 10),
      new THREE.MeshPhysicalMaterial({ map: marbleTex, normalMap: marbleNorm, roughness: 0.18, metalness: 0.15, clearcoat: 0.9, clearcoatRoughness: 0.1 })
    );
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

    // Fluted Walnut & Brass Vault Architecture Walls
    const panelTex = makeCanvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#231610'; ctx.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 24) {
        ctx.fillStyle = '#180f0a'; ctx.fillRect(x, 0, 5, h);
        ctx.fillStyle = '#311f17'; ctx.fillRect(x + 8, 0, 10, h);
      }
      ctx.fillStyle = '#ca8a04'; ctx.fillRect(0, 210, w, 8);
    });
    panelTex.wrapS = panelTex.wrapT = THREE.RepeatWrapping; panelTex.repeat.set(4, 1);
    const woodWallMat = new THREE.MeshStandardMaterial({ map: panelTex, normalMap: darkMetalNorm, roughness: 0.62 });
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(12, 4.6), woodWallMat);
    backWall.position.set(0, 2.3, -2.55); scene.add(backWall);
    const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(10, 4.6), woodWallMat);
    leftWall.rotation.y = Math.PI / 2; leftWall.position.set(-3.8, 2.3, 0); scene.add(leftWall);
    const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(10, 4.6), woodWallMat);
    rightWall.rotation.y = -Math.PI / 2; rightWall.position.set(3.8, 2.3, 0); scene.add(rightWall);

    // Safety-Deposit Lockbox Wall Arrays (Left & Right of Central Vault Frame)
    const brassTex = makeCanvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#9a7830'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 3;
      for (let y = 8; y < h - 8; y += 30) {
        for (let x = 8; x < w - 8; x += 48) {
          ctx.fillStyle = ((x + y) % 60 === 0) ? '#b69142' : '#856726';
          ctx.fillRect(x + 2, y + 2, 42, 24);
          ctx.strokeRect(x + 2, y + 2, 42, 24);
          ctx.fillStyle = '#0f172a'; ctx.fillRect(x + 32, y + 11, 6, 6);
        }
      }
    });
    const brassMat = new THREE.MeshStandardMaterial({ map: brassTex, metalness: 0.82, roughness: 0.28, normalMap: darkMetalNorm });
    [-1.72, 1.72].forEach(lx => {
      const boxBank = new THREE.Mesh(makeBevelBoxGeo(1.75, 2.15, 0.26, 0.03, 0.01), brassMat);
      boxBank.position.set(lx, 0.05, -2.36); boxBank.castShadow = true; boxBank.receiveShadow = true; scene.add(boxBank);
    });
    // One pulled-out brass safety-deposit drawer on right bank
    const openDrawer = new THREE.Mesh(makeBevelBoxGeo(0.28, 0.14, 0.26, 0.015, 0.004), new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.85, roughness: 0.25 }));
    openDrawer.position.set(1.38, 1.25, -2.14); scene.add(openDrawer);

    // Massive Circular Brushed-Steel Bank Vault Door Swung Ajar in Center-Back
    const vaultDoorGroup = new THREE.Group();
    const steelFrame = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.12, 14, 36), silverSteel);
    steelFrame.position.set(0, 1.22, -2.44); scene.add(steelFrame);
    const innerVaultGlow = new THREE.Mesh(new THREE.CircleGeometry(0.86, 28), new THREE.MeshBasicMaterial({ color: 0x161b26 }));
    innerVaultGlow.position.set(0, 1.22, -2.48); scene.add(innerVaultGlow);

    const doorDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.90, 0.90, 0.16, 32), silverSteel);
    doorDisc.rotation.x = Math.PI / 2; vaultDoorGroup.add(doorDisc);
    const dialRim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.032, 10, 24), new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.9, roughness: 0.2 }));
    dialRim.position.z = 0.095; vaultDoorGroup.add(dialRim);
    for (let s = 0; s < 5; s++) {
      const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.58, 8), silverSteel);
      spoke.rotation.z = (s * Math.PI) / 5; spoke.position.z = 0.095; vaultDoorGroup.add(spoke);
    }
    for (let b = 0; b < 8; b++) {
      const a = (b * Math.PI * 2) / 8;
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.12, 10), silverSteel);
      bolt.rotation.z = a + Math.PI / 2;
      bolt.position.set(Math.cos(a) * 0.92, Math.sin(a) * 0.92, 0);
      vaultDoorGroup.add(bolt);
    }
    vaultDoorGroup.position.set(-0.52, 1.22, -1.85);
    vaultDoorGroup.rotation.y = 0.72;
    scene.add(vaultDoorGroup);

    // Subtle Red Laser Security Tripwire Grid in front of Vault Door (non-clickable bloom glow)
    [[0.85, 1.35], [1.45, 0.95], [0.55, 0.55]].forEach(([yL, yR]) => {
      const pts = [new THREE.Vector3(-2.4, yL, -1.95), new THREE.Vector3(2.4, yR, -1.95)];
      const curve = new THREE.LineCurve3(pts[0], pts[1]);
      const beam = new THREE.Mesh(new THREE.TubeGeometry(curve, 2, 0.005, 6, false), new THREE.MeshBasicMaterial({ color: 0xff2244, transparent: true, opacity: 0.75 }));
      scene.add(beam);
      addBloomHalo(scene, -2.4, yL, -1.95, 0xff2244, 0.25, 0.5);
    });

    // Mahogany & Brass Customer Inspection Table (center-left [-0.45, 0, 0.02], top y=0.76)
    const mahogTex = makeCanvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#3b1e14'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(20,8,4,0.35)'; ctx.lineWidth = 2;
      for (let y = 6; y < h; y += 8) { ctx.beginPath(); ctx.moveTo(0, y); ctx.bezierCurveTo(80, y + 3, 170, y - 3, w, y); ctx.stroke(); }
    });
    const mahogMat = new THREE.MeshPhysicalMaterial({ map: mahogTex, normalMap: darkMetalNorm, roughness: 0.32, clearcoat: 0.65 });
    const custTop = new THREE.Mesh(makeBevelBoxGeo(2.35, 0.055, 0.96, 0.04, 0.012), mahogMat);
    custTop.position.set(-0.45, 0.705, 0.02); custTop.castShadow = true; custTop.receiveShadow = true; scene.add(custTop);
    addContactShadow(scene, -0.45, 0, 0.02, 2.55, 1.15, 0.65);
    [[-1.45, -0.34], [0.55, -0.34], [-1.45, 0.38], [0.55, 0.38]].forEach(([lx, lz]) => {
      const legGeo = new THREE.LatheGeometry([new THREE.Vector2(0.032, 0), new THREE.Vector2(0.042, 0.15), new THREE.Vector2(0.028, 0.58), new THREE.Vector2(0.045, 0.70)], 12);
      const leg = new THREE.Mesh(legGeo, mahogMat);
      leg.position.set(lx, 0, lz); scene.add(leg);
    });

    // Velvet & Brushed-Steel Locksmith Hacker Cart (right [1.62, 0, 0.18], top y=0.80)
    const brassTrimMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.88, roughness: 0.24 });
    const cartCab = new THREE.Mesh(makeBevelBoxGeo(0.98, 0.72, 0.66, 0.03, 0.01), darkSteel);
    cartCab.position.set(1.62, 0.05, 0.18); cartCab.castShadow = true; cartCab.receiveShadow = true; scene.add(cartCab);
    const velvetMat = new THREE.MeshStandardMaterial({ color: 0x16382b, roughness: 0.92 });
    const cartTop = new THREE.Mesh(makeBevelBoxGeo(0.94, 0.025, 0.62, 0.025, 0.005), velvetMat);
    cartTop.position.set(1.62, 0.775, 0.18); cartTop.receiveShadow = true; scene.add(cartTop);
    const cartTrim = new THREE.Mesh(makeBevelBoxGeo(1.00, 0.02, 0.68, 0.03, 0.005), brassTrimMat);
    cartTrim.position.set(1.62, 0.76, 0.18); scene.add(cartTrim);
    addContactShadow(scene, 1.62, 0, 0.18, 1.18, 0.85, 0.65);

    const vaultWarm = new THREE.PointLight(0xffd27d, 0.95, 8.5);
    vaultWarm.position.set(-0.6, 2.7, 0.2); scene.add(vaultWarm);
    const vaultLaserTint = new THREE.PointLight(0xff3355, 0.45, 5.5);
    vaultLaserTint.position.set(0.2, 1.6, -1.6); scene.add(vaultLaserTint);
    addBloomHalo(scene, -0.6, 2.65, 0.2, 0xfde047, 1.3, 0.28);
    addFloatingDust(26, 0xfef3c7, 5.5, 0.4, 2.4, -2.0, 1.2);
  }
  else if (caseId === 9) {
    // =========================================================================
    // CASE 9: MEDICAL IoT SABOTAGE — HOSPITAL ICU & BIOMED ROOM
    // =========================================================================
    const tileTex = makeCanvasTex(512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#5c748a'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#334155'; ctx.lineWidth = 3;
      for (let p = 0; p <= w; p += 64) {
        ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, h); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(w, p); ctx.stroke();
      }
      ctx.fillStyle = '#0f766e'; ctx.fillRect(0, 0, w, 12);
    });
    tileTex.wrapS = tileTex.wrapT = THREE.RepeatWrapping; tileTex.repeat.set(4, 4);
    const tileNorm = makeNormalTex(256, 256, (x, y) => ((x % 32 < 2 || y % 32 < 2) ? -0.9 : 0.0), 1.8);
    tileNorm.repeat.set(4, 4);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 11), new THREE.MeshStandardMaterial({ map: tileTex, normalMap: tileNorm, roughness: 0.42, metalness: 0.08 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

    const hospWallMat = new THREE.MeshStandardMaterial({ color: 0x8ea4ba, roughness: 0.82 });
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(14, 4.8), hospWallMat);
    backWall.position.set(0, 2.4, -2.5); scene.add(backWall);
    const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(12, 4.8), hospWallMat);
    leftWall.rotation.y = Math.PI / 2; leftWall.position.set(-3.8, 2.4, 0); scene.add(leftWall);
    const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(12, 4.8), hospWallMat);
    rightWall.rotation.y = -Math.PI / 2; rightWall.position.set(3.8, 2.4, 0); scene.add(rightWall);

    const tealRail = new THREE.Mesh(makeBevelBoxGeo(8.6, 0.16, 0.05, 0.02, 0.005), new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.45 }));
    tealRail.position.set(0, 0.94, -2.47); scene.add(tealRail);
    const headTex = makeCanvasTex(512, 112, (ctx) => {
      ctx.fillStyle = '#1e293b'; ctx.fillRect(0, 0, 512, 112);
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4; ctx.strokeRect(4, 4, 504, 104);
      ctx.fillStyle = '#4ade80'; ctx.font = 'bold 24px monospace'; ctx.fillText('O2', 110, 96);
      ctx.fillStyle = '#f8fafc'; ctx.fillText('VAC', 180, 96);
      ctx.fillStyle = '#facc15'; ctx.fillText('AIR', 258, 96);
      ctx.fillStyle = '#38bdf8'; ctx.fillText('LAN-ICU', 348, 96);
    });
    const headwall = new THREE.Mesh(makeBevelBoxGeo(2.6, 0.52, 0.08, 0.02, 0.006), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.48 }));
    headwall.position.set(-1.1, 1.22, -2.45); scene.add(headwall);
    const headFace = new THREE.Mesh(new THREE.PlaneGeometry(2.54, 0.48), new THREE.MeshStandardMaterial({ map: headTex, roughness: 0.4 }));
    headFace.position.set(-1.1, 1.48, -2.401); scene.add(headFace);
    [[-1.82, 0x22c55e], [-1.45, 0xf8fafc], [-1.06, 0xfacc15]].forEach(([gx, col]) => {
      const outlet = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.045, 12), new THREE.MeshStandardMaterial({ color: col }));
      outlet.rotation.x = Math.PI / 2; outlet.position.set(gx, 1.54, -2.38); scene.add(outlet);
    });
    const baySignTex = makeCanvasTex(320, 72, (ctx) => {
      ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, 320, 72);
      ctx.strokeStyle = '#2dd4bf'; ctx.lineWidth = 3; ctx.strokeRect(3, 3, 314, 66);
      ctx.fillStyle = '#2dd4bf'; ctx.font = 'bold 24px monospace'; ctx.fillText('ICU ISOLATION 03', 36, 44);
    });
    const baySign = new THREE.Mesh(makeBevelBoxGeo(0.90, 0.22, 0.04, 0.02, 0.005), darkSteel);
    baySign.position.set(1.25, 2.04, -2.47); scene.add(baySign);
    const bayFace = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.18), new THREE.MeshStandardMaterial({ map: baySignTex, emissiveMap: baySignTex, emissive: 0xffffff, emissiveIntensity: 0.25 }));
    bayFace.position.set(1.25, 2.15, -2.442); scene.add(bayFace);

    // Wall-mounted ICU Clinical Whiteboard (right side of back wall, x=2.05)
    const wbTex = makeCanvasTex(384, 224, (ctx) => {
      ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, 0, 384, 224);
      ctx.fillStyle = '#0f766e'; ctx.fillRect(0, 0, 384, 38);
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 18px monospace'; ctx.fillText('ICU CARE BOARD • BED 03', 18, 25);
      ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2;
      for (let y = 74; y < 210; y += 36) { ctx.beginPath(); ctx.moveTo(14, y); ctx.lineTo(370, y); ctx.stroke(); }
      ctx.fillStyle = '#0f172a'; ctx.font = 'bold 15px monospace';
      ctx.fillText('PATIENT : J. DOE (ISO-3)', 18, 66);
      ctx.fillText('DRIP CAP: 15 mL/hr MAX', 18, 102);
      ctx.fillText('NET PORT: VLAN-MED-03', 18, 138);
      ctx.fillStyle = '#dc2626';
      ctx.fillText('ALERT: CHECK HL7 / PUMP!', 18, 174);
      ctx.fillStyle = '#0284c7';
      ctx.fillText('BIOMED CALL: EXT 4402', 18, 206);
    });
    const wbFrame = new THREE.Mesh(makeBevelBoxGeo(1.02, 0.62, 0.03, 0.015, 0.004), silverSteel);
    wbFrame.position.set(2.02, 1.32, -2.48); scene.add(wbFrame);
    const wbFace = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.56), new THREE.MeshStandardMaterial({ map: wbTex, roughness: 0.35 }));
    wbFace.position.set(2.02, 1.63, -2.458); scene.add(wbFace);

    // ICU Hospital Bed
    const bedFrame = new THREE.Mesh(makeBevelBoxGeo(1.15, 0.28, 2.05, 0.04, 0.01), darkSteel);
    bedFrame.position.set(-1.20, 0.18, -1.05); bedFrame.castShadow = true; scene.add(bedFrame);
    addContactShadow(scene, -1.20, 0, -1.05, 1.4, 2.3, 0.65);
    const mattress = new THREE.Mesh(makeBevelBoxGeo(1.08, 0.16, 1.98, 0.06, 0.02), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.75 }));
    mattress.position.set(-1.20, 0.46, -1.05); mattress.receiveShadow = true; scene.add(mattress);
    const blanket = new THREE.Mesh(makeBevelBoxGeo(1.10, 0.07, 1.15, 0.05, 0.015), new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.85 }));
    blanket.position.set(-1.20, 0.57, -0.62); scene.add(blanket);
    const pillow = new THREE.Mesh(makeBevelBoxGeo(0.65, 0.11, 0.38, 0.08, 0.025), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 }));
    pillow.position.set(-1.20, 0.61, -1.72); scene.add(pillow);
    [-1.78, -0.62].forEach(rx => {
      const rail = new THREE.Mesh(makeBevelBoxGeo(0.03, 0.22, 1.1, 0.01, 0.005), silverSteel);
      rail.position.set(rx, 0.57, -1.10); scene.add(rail);
    });

    // Chrome Rolling IV Stand with Curved Top Hook & Continuous TubeGeometry IV Line into Pump
    const ivPole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 1.98, 10), silverSteel);
    ivPole.position.set(-2.05, 0.99, -0.65); scene.add(ivPole);
    const ivBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 10), silverSteel);
    ivBase.position.set(-2.05, 0.03, -0.65); scene.add(ivBase);
    addContactShadow(scene, -2.05, 0, -0.65, 0.55, 0.55, 0.5);
    const hookCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(-2.05, 1.96, -0.65), new THREE.Vector3(-1.98, 2.02, -0.65), new THREE.Vector3(-1.92, 1.96, -0.65)]);
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(hookCurve, 10, 0.008, 8, false), silverSteel));
    const ivDripChamber = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.055, 10), new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.85, roughness: 0.1 }));
    ivDripChamber.position.set(-1.92, 1.66, -0.65); scene.add(ivDripChamber);
    const tubeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.92, 1.63, -0.65),
      new THREE.Vector3(-1.92, 1.44, -0.65),
      new THREE.Vector3(-1.98, 1.33, -0.65),
      new THREE.Vector3(-2.05, 1.33, -0.65)
    ]);
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(tubeCurve, 16, 0.0045, 8, false), new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.88 })));

    // Articulated Wall-Mount Bracket clearly right of headwall (x=0.72 -> ZERO overlap with headwall or whiteboard!)
    const wallPlate = new THREE.Mesh(makeBevelBoxGeo(0.18, 0.24, 0.032, 0.02, 0.005), darkSteel);
    wallPlate.position.set(0.72, 1.52, -2.48); scene.add(wallPlate);
    [[-0.06, 0.09], [0.06, 0.09], [-0.06, -0.09], [0.06, -0.09]].forEach(([bx, by]) => {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.015, 6), silverSteel);
      bolt.rotation.x = Math.PI / 2; bolt.position.set(0.72 + bx, 1.64 + by, -2.46); scene.add(bolt);
    });
    const mountArm = new THREE.Mesh(makeBevelBoxGeo(0.055, 0.055, 0.42, 0.014, 0.004), silverSteel);
    mountArm.position.set(0.72, 1.62, -2.27); scene.add(mountArm);
    const armCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.08, 12), darkSteel);
    armCollar.position.set(0.72, 1.65, -2.26); scene.add(armCollar);

    // Side-Wall Medical Stands: Left Oxygen Cylinder Cart (brass yoke, valve handwheel & PSI gauge) & Mayo Tray
    const o2TankGeo = new THREE.LatheGeometry([
      new THREE.Vector2(0, 0), new THREE.Vector2(0.11, 0), new THREE.Vector2(0.11, 0.80),
      new THREE.Vector2(0.085, 0.92), new THREE.Vector2(0.038, 1.00), new THREE.Vector2(0.024, 1.06), new THREE.Vector2(0, 1.06)
    ], 18);
    const o2Tank = new THREE.Mesh(o2TankGeo, new THREE.MeshStandardMaterial({ color: 0x047857, metalness: 0.45, roughness: 0.32 }));
    o2Tank.position.set(-3.35, 0.06, -0.35); scene.add(o2Tank);
    const o2Collar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.05, 14), new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.88, roughness: 0.22 }));
    o2Collar.position.set(-3.35, 1.13, -0.35); scene.add(o2Collar);
    const o2Stem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.09, 10), new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.88, roughness: 0.22 }));
    o2Stem.position.set(-3.35, 1.19, -0.35); scene.add(o2Stem);
    const o2Wheel = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.008, 8, 14), new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.6 }));
    o2Wheel.rotation.x = Math.PI / 2; o2Wheel.position.set(-3.35, 1.24, -0.35); scene.add(o2Wheel);
    const o2RegBody = new THREE.Mesh(makeBevelBoxGeo(0.08, 0.04, 0.045, 0.01, 0.004), new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.85, roughness: 0.24 }));
    o2RegBody.position.set(-3.30, 1.16, -0.35); scene.add(o2RegBody);
    const o2GaugeCase = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.022, 14), silverSteel);
    o2GaugeCase.rotation.z = Math.PI / 2; o2GaugeCase.position.set(-3.24, 1.20, -0.35); scene.add(o2GaugeCase);
    const psiTex = makeCanvasTex(96, 96, (ctx) => {
      ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, 0, 96, 96);
      ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(48, 48, 42, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#10b981'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(48, 48, 34, Math.PI * 0.8, Math.PI * 1.9); ctx.stroke();
      ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(48, 48); ctx.lineTo(70, 26); ctx.stroke();
    });
    const o2Dial = new THREE.Mesh(new THREE.CircleGeometry(0.029, 14), new THREE.MeshBasicMaterial({ map: psiTex }));
    o2Dial.rotation.y = Math.PI / 2; o2Dial.position.set(-3.228, 1.20, -0.35); scene.add(o2Dial);
    const o2Stand = new THREE.Mesh(makeBevelBoxGeo(0.32, 0.04, 0.32, 0.03, 0.006), silverSteel);
    o2Stand.position.set(-3.35, 0.02, -0.35); scene.add(o2Stand);
    const o2CartHandle = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(-3.48, 0.05, -0.45), new THREE.Vector3(-3.52, 0.98, -0.45), new THREE.Vector3(-3.52, 1.04, -0.25), new THREE.Vector3(-3.48, 0.05, -0.25)
    ]), 20, 0.014, 8, false), silverSteel);
    scene.add(o2CartHandle);
    addContactShadow(scene, -3.35, 0, -0.35, 0.48, 0.48, 0.55);

    const mayoPole = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.95, 10), silverSteel);
    mayoPole.position.set(-3.20, 0.475, 0.65); scene.add(mayoPole);
    const mayoTray = new THREE.Mesh(makeBevelBoxGeo(0.46, 0.03, 0.36, 0.03, 0.005), silverSteel);
    mayoTray.position.set(-3.20, 0.95, 0.65); scene.add(mayoTray);
    const mayoCloth = new THREE.Mesh(makeBevelBoxGeo(0.38, 0.018, 0.28, 0.02, 0.004), new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.85 }));
    mayoCloth.position.set(-3.20, 0.98, 0.65); scene.add(mayoCloth);
    addContactShadow(scene, -3.20, 0, 0.65, 0.45, 0.45, 0.5);

    // Right Side-Wall Mobile Defibrillator Cart Stand
    const defibStand = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 1.08, 10), silverSteel);
    defibStand.position.set(3.22, 0.54, -0.95); scene.add(defibStand);
    const defibBase = new THREE.Mesh(makeBevelBoxGeo(0.38, 0.04, 0.38, 0.04, 0.006), darkSteel);
    defibBase.position.set(3.22, 0.02, -0.95); scene.add(defibBase);
    const defibTex = makeCanvasTex(160, 128, (ctx) => {
      ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, 160, 128);
      ctx.fillStyle = '#facc15'; ctx.font = 'bold 16px monospace'; ctx.fillText('AED 200J', 32, 46);
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(16, 86); ctx.lineTo(62, 86); ctx.lineTo(74, 62); ctx.lineTo(88, 102); ctx.lineTo(100, 86); ctx.lineTo(144, 86); ctx.stroke();
    });
    const defibUnit = new THREE.Mesh(makeBevelBoxGeo(0.32, 0.24, 0.22, 0.03, 0.008), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.38 }));
    defibUnit.position.set(3.22, 1.06, -0.95); defibUnit.rotation.y = -0.6; scene.add(defibUnit);
    const defibScr = new THREE.Mesh(new THREE.PlaneGeometry(0.20, 0.14), new THREE.MeshStandardMaterial({ map: defibTex, emissiveMap: defibTex, emissive: 0xffffff, emissiveIntensity: 0.5 }));
    defibScr.position.set(3.15, 1.18, -0.87); defibScr.rotation.y = -0.6; scene.add(defibScr);
    addContactShadow(scene, 3.22, 0, -0.95, 0.5, 0.5, 0.5);

    // Contrasting Clinical Overbed Workstation with full 4-leg Rolling Frame
    const obRim = new THREE.Mesh(makeBevelBoxGeo(1.09, 0.036, 0.66, 0.03, 0.006), darkSteel);
    obRim.position.set(-0.08, 0.74, 0.05); obRim.castShadow = true; scene.add(obRim);
    const obTop = new THREE.Mesh(makeBevelBoxGeo(1.03, 0.04, 0.60, 0.025, 0.005), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.42 }));
    obTop.position.set(-0.08, 0.745, 0.05); obTop.receiveShadow = true; scene.add(obTop);
    addContactShadow(scene, -0.08, 0, 0.05, 1.25, 0.85, 0.55);
    [[-0.55, -0.22], [0.39, -0.22], [-0.55, 0.32], [0.39, 0.32]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.74, 8), silverSteel);
      leg.position.set(lx, 0.37, lz); scene.add(leg);
      const caster = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.03, 8), darkSteel);
      caster.rotation.z = Math.PI / 2; caster.position.set(lx, 0.025, lz); scene.add(caster);
    });

    // Red & Stainless Medical Crash Cart
    const cartCab = new THREE.Mesh(makeBevelBoxGeo(1.08, 0.82, 0.62, 0.03, 0.01), new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.42 }));
    cartCab.position.set(1.48, 0.07, -0.15); cartCab.castShadow = true; cartCab.receiveShadow = true; scene.add(cartCab);
    const cartTop = new THREE.Mesh(makeBevelBoxGeo(1.12, 0.04, 0.66, 0.03, 0.006), silverSteel);
    cartTop.position.set(1.48, 0.88, -0.15); cartTop.receiveShadow = true; scene.add(cartTop);
    addContactShadow(scene, 1.48, 0, -0.15, 1.28, 0.82, 0.6);

    const icuLight = new THREE.PointLight(0xe0f2fe, 0.42, 8.5);
    icuLight.position.set(0, 2.9, 0.5); scene.add(icuLight);
    addFloatingDust(18, 0xbae6fd, 5.4, 0.4, 2.2, -2.0, 1.2);
  }
  else if (caseId === 10) {
    // =========================================================================
    // CASE 10: AVIONICS & RADAR SPOOFING — AIRPORT ATC TOWER CAB
    // Tables moved to sides to showcase panoramic night runway & commercial jet!
    // =========================================================================
    const carpetTex = makeCanvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#111827'; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 1600; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(56,189,248,0.03)' : 'rgba(0,0,0,0.22)';
        ctx.fillRect((i * 53) % w, (i * 97) % h, 2, 2);
      }
      ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 2; ctx.strokeRect(4, 4, w - 8, h - 8);
    });
    carpetTex.wrapS = carpetTex.wrapT = THREE.RepeatWrapping; carpetTex.repeat.set(4, 4);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 8.6), new THREE.MeshStandardMaterial({ map: carpetTex, roughness: 0.9 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

    const cabWallMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72, normalMap: darkMetalNorm });
    const mullionMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.75, roughness: 0.3 });
    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x0c4a6e, transparent: true, opacity: 0.14, roughness: 0.08, metalness: 0.25, clearcoat: 1.0 });

    const kneeBack = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.86, 0.18), cabWallMat);
    kneeBack.position.set(0, 0.43, -2.35); scene.add(kneeBack);
    const glassBack = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 2.15), glassMat);
    glassBack.position.set(0, 1.92, -2.52); glassBack.rotation.x = 0.14; scene.add(glassBack);
    [-3.4, -1.7, 0, 1.7, 3.4].forEach(mx => {
      const mull = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.2, 0.10), mullionMat);
      mull.position.set(mx, 1.92, -2.52); mull.rotation.x = 0.14; scene.add(mull);
    });
    [-3.5, 3.5].forEach(sx => {
      const sideKnee = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.86, 5.2), cabWallMat);
      sideKnee.position.set(sx, 0.43, 0.2); scene.add(sideKnee);
      const sideGlass = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 2.15), glassMat);
      sideGlass.rotation.y = sx < 0 ? Math.PI / 2 : -Math.PI / 2;
      sideGlass.position.set(sx * 1.04, 1.92, 0.2); scene.add(sideGlass);
    });

    // Detailed Asphalt Night Airport Runway, Taxiways, Markings, PAPI Lights & Guidance Sign
    const runwayTex = makeCanvasTex(512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#121824'; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 4500; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.22)';
        ctx.fillRect((i * 71) % w, (i * 113) % h, 2, 2);
      }
      // Concrete shoulders & tarmac contrast strips
      ctx.fillStyle = '#0a1219'; ctx.fillRect(0, 0, 96, h); ctx.fillRect(w - 96, 0, 96, h);
      // White runway edge stripes
      ctx.fillStyle = '#e2e8f0'; ctx.fillRect(102, 0, 8, h); ctx.fillRect(w - 110, 0, 8, h);
      // Threshold piano keys near tower
      for (let kx = 122; kx <= 376; kx += 24) {
        if (Math.abs(kx - 252) > 16) ctx.fillRect(kx, h - 76, 14, 54);
      }
      // Dashed centerline stripes
      for (let y = 24; y < h - 105; y += 52) ctx.fillRect(250, y, 12, 32);
      // Yellow taxiway lead-off line & hold-short bar on right
      ctx.strokeStyle = '#eab308'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(256, 240); ctx.quadraticCurveTo(360, 220, 440, 140); ctx.stroke();
      ctx.fillStyle = '#eab308'; ctx.fillRect(398, 290, 8, 56); ctx.fillRect(412, 290, 8, 56);
    });
    const rwyNorm = makeNormalTex(256, 256, (x, y) => (((x * 37 + y * 97) % 19) / 19 - 0.5) * 0.4, 1.4);
    const runwaySlab = new THREE.Mesh(
      new THREE.PlaneGeometry(20, 10.5),
      new THREE.MeshStandardMaterial({ map: runwayTex, normalMap: rwyNorm, roughness: 0.84, metalness: 0.08 })
    );
    runwaySlab.rotation.x = -Math.PI / 2 + 0.08; runwaySlab.position.set(0, 0.52, -7.8); scene.add(runwaySlab);

    // Centerline white, blue edge, green threshold, and PAPI glide-slope lights + Taxiway Sign
    for (let i = 0; i < 8; i++) {
      const rz = -4.2 - i * 0.92;
      const ry = 0.35 + i * 0.078;
      const rwyCenter = new THREE.Mesh(new THREE.SphereGeometry(0.052, 6, 6), new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
      rwyCenter.position.set(-0.08, ry, rz); scene.add(rwyCenter);
      addBloomHalo(scene, -0.08, ry, rz, 0xf8fafc, 0.22, 0.35);
      [-1.42, 1.26].forEach((tx, sideIdx) => {
        const bx = tx - (tx < 0 ? i * 0.11 : -i * 0.11);
        const col = i === 0 ? 0x22c55e : (sideIdx === 1 && i > 4 ? 0xf59e0b : 0x38bdf8);
        const taxiLight = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), new THREE.MeshBasicMaterial({ color: col }));
        taxiLight.position.set(bx, ry, rz); scene.add(taxiLight);
        addBloomHalo(scene, bx, ry, rz, col, 0.24, 0.45);
      });
    }
    [-2.15, -1.92, -1.69, -1.46].forEach((px, pIdx) => {
      const pBox = new THREE.Mesh(makeBevelBoxGeo(0.16, 0.10, 0.12, 0.015, 0.004), darkSteel);
      pBox.position.set(px, 0.44, -5.1); scene.add(pBox);
      const pLamp = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), new THREE.MeshStandardMaterial({
        color: pIdx < 2 ? 0xf8fafc : 0xef4444, emissive: pIdx < 2 ? 0xf8fafc : 0xef4444, emissiveIntensity: 1.0
      }));
      pLamp.position.set(px, 0.49, -5.03); scene.add(pLamp);
    });
    const signTex = makeCanvasTex(160, 48, (ctx) => {
      ctx.fillStyle = '#eab308'; ctx.fillRect(0, 0, 160, 48);
      ctx.fillStyle = '#0f172a'; ctx.font = 'bold 22px monospace'; ctx.fillText('TWY ALPHA', 18, 32);
    });
    const rwySign = new THREE.Mesh(makeBevelBoxGeo(0.56, 0.16, 0.06, 0.01, 0.003), new THREE.MeshStandardMaterial({ map: signTex, emissiveMap: signTex, emissive: 0xffffff, emissiveIntensity: 0.45 }));
    rwySign.position.set(1.75, 0.46, -4.6); scene.add(rwySign);
    const guardLed = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 1.0 }));
    guardLed.position.set(1.42, 0.52, -4.58);
    guardLed.userData = { isBlinkLed: true, onCol: 0xf59e0b, offCol: 0x3b1a00, period: 420 };
    scene.add(guardLed);

    // Night Sky Elements: Twinkling Stars, Textured Crescent Moon, Layered Drifting Clouds & Approach Jet
    const starCoords = [
      [-4.8, 3.8, -12.8], [-3.2, 4.2, -13.2], [-1.8, 3.5, -12.4], [-0.4, 4.4, -13.5],
      [ 1.1, 3.9, -12.6], [ 2.9, 4.3, -13.0], [ 4.5, 3.6, -12.2], [-5.5, 3.1, -12.0],
      [ 0.2, 3.1, -12.8], [ 3.7, 3.0, -12.5], [-2.5, 4.6, -13.4], [ 1.9, 4.5, -13.1]
    ];
    starCoords.forEach(([sx, sy, sz], idx) => {
      const st = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), new THREE.MeshBasicMaterial({ color: idx % 3 === 0 ? 0xbae6fd : 0xfef9c3 }));
      st.position.set(sx, sy, sz); scene.add(st);
    });
    const cMoonTex = makeCanvasTex(256, 256, (ctx) => {
      ctx.clearRect(0, 0, 256, 256);
      ctx.save();
      ctx.beginPath(); ctx.arc(128, 128, 102, 0, Math.PI * 2); ctx.clip();
      const mg = ctx.createRadialGradient(104, 102, 14, 128, 128, 104);
      mg.addColorStop(0, '#fffbeb'); mg.addColorStop(0.65, '#fde68a'); mg.addColorStop(1, '#d97706');
      ctx.fillStyle = mg; ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = 'rgba(120,53,15,0.22)';
      [[95, 110, 16], [132, 152, 12], [86, 156, 9]].forEach(([cx, cy, cr]) => {
        ctx.beginPath(); ctx.arc(cx, cy, cr, 0, Math.PI * 2); ctx.fill();
      });
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath(); ctx.arc(170, 106, 94, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });
    const moonDisc = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), new THREE.MeshBasicMaterial({ map: cMoonTex, transparent: true, depthWrite: false }));
    moonDisc.position.set(2.55, 3.65, -12.6); scene.add(moonDisc);
    const skyCloudMat = new THREE.MeshBasicMaterial({ color: 0x334155, transparent: true, opacity: 0.35 });
    [[-3.6, 3.25, -11.4, 1.2, 0.0035], [0.8, 3.55, -11.8, 1.4, 0.0028], [4.4, 3.15, -11.0, 1.1, 0.0032]].forEach(([cx, cy, cz, sc, spd]) => {
      const cl = new THREE.Group();
      [[0, 0, 0.75, 0.19], [-0.55, -0.04, 0.55, 0.15], [0.58, -0.04, 0.58, 0.16]].forEach(([ox, oy, rx, ry]) => {
        const pf = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), skyCloudMat);
        pf.scale.set(rx * sc, ry * sc, 0.25 * sc); pf.position.set(ox * sc, oy * sc, 0); cl.add(pf);
      });
      cl.position.set(cx, cy, cz); cl.userData = { isDriftX: true, driftSpeed: spd, driftBound: 11 }; scene.add(cl);
    });
    // Complete Sculpted Distant Jetliner on Final Approach framed cleanly inside the upper-left ATC window!
    const skyJet = new THREE.Group();
    const skyFuseGeo = new THREE.LatheGeometry([
      new THREE.Vector2(0, -0.56), new THREE.Vector2(0.055, -0.48), new THREE.Vector2(0.092, -0.34),
      new THREE.Vector2(0.098, 0.22), new THREE.Vector2(0.042, 0.52), new THREE.Vector2(0, 0.56)
    ], 16);
    skyFuseGeo.rotateX(Math.PI / 2);
    skyJet.add(new THREE.Mesh(skyFuseGeo, new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.35, roughness: 0.3 })));
    const skyCockpit = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.03, 0.06), new THREE.MeshStandardMaterial({ color: 0x090d16, metalness: 0.9, roughness: 0.1 }));
    skyCockpit.position.set(0, 0.042, -0.43); skyJet.add(skyCockpit);
    const skyWingShape = new THREE.Shape();
    skyWingShape.moveTo(0, -0.14); skyWingShape.lineTo(0.62, 0.16); skyWingShape.lineTo(0.62, 0.26); skyWingShape.lineTo(0, 0.10);
    skyWingShape.lineTo(-0.62, 0.26); skyWingShape.lineTo(-0.62, 0.16); skyWingShape.closePath();
    const skyWingGeo = new THREE.ExtrudeGeometry(skyWingShape, { depth: 0.018, bevelEnabled: false });
    skyWingGeo.rotateX(Math.PI / 2);
    const skyWings = new THREE.Mesh(skyWingGeo, silverSteel);
    skyWings.position.set(0, -0.01, -0.02); skyJet.add(skyWings);
    const skyHStab = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.014, 0.10), silverSteel);
    skyHStab.position.set(0, 0.02, 0.44); skyJet.add(skyHStab);
    const skyTailShape = new THREE.Shape();
    skyTailShape.moveTo(0, 0); skyTailShape.lineTo(0.18, 0); skyTailShape.lineTo(0.25, 0.22); skyTailShape.lineTo(0.13, 0.22); skyTailShape.closePath();
    const skyTailGeo = new THREE.ExtrudeGeometry(skyTailShape, { depth: 0.016, bevelEnabled: false });
    skyTailGeo.rotateY(Math.PI / 2);
    const skyFin = new THREE.Mesh(skyTailGeo, new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.4 }));
    skyFin.position.set(-0.008, 0.04, 0.36); skyJet.add(skyFin);
    [-0.24, 0.24].forEach(ex => {
      const sEng = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.038, 0.16, 10), silverSteel);
      sEng.rotation.x = Math.PI / 2; sEng.position.set(ex, -0.055, -0.02); skyJet.add(sEng);
    });
    const skyHeadlight = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfef9c3 }));
    skyHeadlight.position.set(0, -0.04, -0.52); skyJet.add(skyHeadlight);
    addBloomHalo(skyJet, 0, -0.04, -0.52, 0xfef9c3, 0.45, 0.65);
    const skyNavL = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    skyNavL.position.set(-0.62, 0, 0.20); skyJet.add(skyNavL);
    const skyNavR = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
    skyNavR.position.set(0.62, 0, 0.20); skyJet.add(skyNavR);
    const skyStrobe = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), new THREE.MeshStandardMaterial({ color: 0xff3333, emissive: 0xff2222, emissiveIntensity: 1.0 }));
    skyStrobe.position.set(0, 0.10, 0);
    skyStrobe.userData = { isBlinkLed: true, onCol: 0xff2222, offCol: 0x110000, onBase: 0xff3333, offBase: 0x220000, period: 620 };
    skyJet.add(skyStrobe);
    skyJet.position.set(-1.60, 1.62, -9.4);
    skyJet.rotation.set(0.16, 2.55, -0.06);
    scene.add(skyJet);

    // Realistic Commercial Jet Airliner on Runway visible straight through Center ATC Window!
    const jet = new THREE.Group();
    const jetTex = makeCanvasTex(256, 128, (ctx) => {
      ctx.fillStyle = '#e2e8f0'; ctx.fillRect(0, 0, 256, 128);
      ctx.fillStyle = '#0284c7'; ctx.fillRect(0, 74, 256, 14);
      ctx.fillStyle = '#0f172a';
      for (let wx = 40; wx < 220; wx += 14) ctx.fillRect(wx, 54, 7, 10);
    });
    const jetMat = new THREE.MeshStandardMaterial({ map: jetTex, metalness: 0.35, roughness: 0.3 });
    const fusePts = [
      new THREE.Vector2(0, -1.65),
      new THREE.Vector2(0.14, -1.50),
      new THREE.Vector2(0.24, -1.15),
      new THREE.Vector2(0.26, 0.65),
      new THREE.Vector2(0.12, 1.55),
      new THREE.Vector2(0, 1.65)
    ];
    const fuseGeo = new THREE.LatheGeometry(fusePts, 20);
    fuseGeo.rotateX(Math.PI / 2);
    const fuselage = new THREE.Mesh(fuseGeo, jetMat);
    jet.add(fuselage);
    const cockpitWin = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.16), new THREE.MeshStandardMaterial({ color: 0x090d16, metalness: 0.9, roughness: 0.1 }));
    cockpitWin.position.set(0, 0.12, -1.30); jet.add(cockpitWin);
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, -0.35); wingShape.lineTo(1.55, 0.38); wingShape.lineTo(1.55, 0.62); wingShape.lineTo(0, 0.28);
    wingShape.lineTo(-1.55, 0.62); wingShape.lineTo(-1.55, 0.38); wingShape.closePath();
    const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 1 });
    wingGeo.rotateX(Math.PI / 2);
    const wings = new THREE.Mesh(wingGeo, new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.4, roughness: 0.35 }));
    wings.position.set(0, -0.04, -0.05); jet.add(wings);
    [-0.58, 0.58].forEach(ex => {
      const eng = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.10, 0.42, 14), silverSteel);
      eng.rotation.x = Math.PI / 2; eng.position.set(ex, -0.14, -0.05); jet.add(eng);
    });
    const tailShape = new THREE.Shape();
    tailShape.moveTo(0, 0); tailShape.lineTo(0.45, 0); tailShape.lineTo(0.62, 0.55); tailShape.lineTo(0.32, 0.55); tailShape.closePath();
    const tailGeo = new THREE.ExtrudeGeometry(tailShape, { depth: 0.035, bevelEnabled: false });
    tailGeo.rotateY(Math.PI / 2);
    const tailFin = new THREE.Mesh(tailGeo, new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 }));
    tailFin.position.set(-0.018, 0.10, 1.05); jet.add(tailFin);
    const noseGlow = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfef9c3 }));
    noseGlow.position.set(0, -0.12, -1.42); jet.add(noseGlow);
    addBloomHalo(jet, 0, -0.12, -1.42, 0xfef9c3, 0.75, 0.55);
    const topStrobe = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), new THREE.MeshStandardMaterial({ color: 0xff3333, emissive: 0xff2222, emissiveIntensity: 1.2 }));
    topStrobe.position.set(0, 0.28, -0.1);
    topStrobe.userData = { isBlinkLed: true, onCol: 0xff2222, offCol: 0x110000, onBase: 0xff3333, offBase: 0x220000, period: 550 };
    jet.add(topStrobe);
    addBloomHalo(jet, 0, 0.28, -0.1, 0xff2222, 0.45, 0.45);
    jet.position.set(-0.05, 1.08, -6.9);
    jet.rotation.y = -0.35;
    scene.add(jet);

    // Grounded Rotating Airport Beacon Mast anchored solidly to tower roof pad (no mid-air pole!)
    const beaconPad = new THREE.Mesh(makeBevelBoxGeo(0.55, 0.45, 0.55, 0.03, 0.01), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 }));
    beaconPad.position.set(-2.75, -0.25, -3.55); scene.add(beaconPad);
    const beaconMast = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.075, 2.55, 10), darkSteel);
    beaconMast.position.set(-2.75, 1.40, -3.55); scene.add(beaconMast);
    [0.85, 1.45, 2.05].forEach(cy => {
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 10), silverSteel);
      collar.position.set(-2.75, cy, -3.55); scene.add(collar);
    });
    const beaconSpin = new THREE.Group();
    beaconSpin.position.set(-2.75, 2.70, -3.55);
    beaconSpin.userData = { isSpinY: true, spinSpeed: 0.07 };
    const bGreen = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.14, 10), new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 1.0 }));
    bGreen.rotation.z = Math.PI / 2; bGreen.position.x = 0.08; beaconSpin.add(bGreen);
    const bWhite = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.14, 10), new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0xf8fafc, emissiveIntensity: 1.0 }));
    bWhite.rotation.z = Math.PI / 2; bWhite.position.x = -0.08; beaconSpin.add(bWhite);
    scene.add(beaconSpin);

    // Textured Side-Offset ATC Consoles (Left Main Desk + Right Ops Desk — keeping center window clear to runway aircraft!)
    const deskTex = makeCanvasTex(512, 256, (ctx, w, h) => {
      ctx.fillStyle = '#1b2230'; ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 8) for (let x = (y % 16 === 0 ? 0 : 4); x < w; x += 8) {
        ctx.fillStyle = 'rgba(255,255,255,0.03)'; ctx.fillRect(x, y, 3, 3);
      }
      ctx.fillStyle = '#334155'; ctx.fillRect(0, h - 18, w, 18);
      ctx.fillStyle = '#38bdf8'; ctx.fillRect(0, h - 22, w, 3);
    });
    const deskMat = new THREE.MeshStandardMaterial({ map: deskTex, normalMap: darkMetalNorm, roughness: 0.42, metalness: 0.35 });

    // Left Controller Workstation Desk (x=-1.55, z=0.05, width=2.1, depth=1.0, top y=0.78)
    const leftTop = new THREE.Mesh(makeBevelBoxGeo(2.15, 0.06, 1.02, 0.04, 0.012), deskMat);
    leftTop.position.set(-1.55, 0.72, 0.05); leftTop.castShadow = true; leftTop.receiveShadow = true; scene.add(leftTop);
    const leftPedestal = new THREE.Mesh(makeBevelBoxGeo(0.56, 0.72, 0.88, 0.03, 0.01), darkSteel);
    leftPedestal.position.set(-2.30, 0, 0.05); scene.add(leftPedestal);
    const leftLegR = new THREE.Mesh(makeBevelBoxGeo(0.08, 0.72, 0.86, 0.02, 0.005), darkSteel);
    leftLegR.position.set(-0.62, 0, 0.05); scene.add(leftLegR);
    addContactShadow(scene, -1.55, 0, 0.05, 2.35, 1.25, 0.65);

    // Right Avionics Console Desk (x=1.45, z=0.08, width=1.65, depth=0.98, top y=0.78)
    const rightTop = new THREE.Mesh(makeBevelBoxGeo(1.65, 0.06, 0.98, 0.04, 0.012), deskMat);
    rightTop.position.set(1.45, 0.72, 0.08); rightTop.castShadow = true; rightTop.receiveShadow = true; scene.add(rightTop);
    [0.74, 2.16].forEach(rx => {
      const rLeg = new THREE.Mesh(makeBevelBoxGeo(0.08, 0.72, 0.84, 0.02, 0.005), darkSteel);
      rLeg.position.set(rx, 0, 0.08); scene.add(rLeg);
    });
    addContactShadow(scene, 1.45, 0, 0.08, 1.85, 1.20, 0.65);

    // Open-Front Right-Side Avionics Calibration Rack moved clearly to far right side (x=2.82, z=-0.78)
    const rackBack = new THREE.Mesh(new THREE.BoxGeometry(0.88, 1.52, 0.06), darkSteel);
    rackBack.position.set(2.82, 0.76, -1.07); scene.add(rackBack);
    [[2.40, -1.07], [3.24, -1.07], [2.40, -0.49], [3.24, -0.49]].forEach(([rx, rz]) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.52, 0.04), darkSteel);
      post.position.set(rx, 0.76, rz); scene.add(post);
    });
    [0.04, 0.84, 1.50].forEach(sy => {
      const shelf = new THREE.Mesh(makeBevelBoxGeo(0.88, 0.04, 0.62, 0.02, 0.005), silverSteel);
      shelf.position.set(2.82, sy, -0.78); shelf.receiveShadow = true; scene.add(shelf);
    });
    addContactShadow(scene, 2.82, 0, -0.78, 1.05, 0.80, 0.55);

    const towerGlow = new THREE.PointLight(0x38bdf8, 0.65, 8.5);
    towerGlow.position.set(0, 2.5, 0.2); scene.add(towerGlow);
    addFloatingDust(20, 0xbae6fd, 5.4, 0.5, 2.3, -2.0, 1.2);
  }
}

function buildCases7to10Evidence(items) {
  const darkNorm = makeNormalTex(64, 64, (x, y) => Math.sin(x * 0.5) * 0.15, 1.0);
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.74, roughness: 0.3, normalMap: darkNorm });
  const silverMetal = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.88, roughness: 0.2, normalMap: darkNorm });
  const brassMetal = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.9, roughness: 0.22 });

  items.forEach(ev => {
    const group = new THREE.Group();
    group.userData = { isEvidence: true, id: ev.id, name: ev.name, desc: ev.desc };

    switch (ev.id) {
      // ===== CASE 7 =====
      case "bladeimplant": {
        const pcbTex = makeCanvasTex(256, 192, (ctx) => {
          ctx.fillStyle = '#065f46'; ctx.fillRect(0, 0, 256, 192);
          ctx.strokeStyle = '#34d399'; ctx.lineWidth = 2;
          for (let y = 20; y < 170; y += 22) { ctx.beginPath(); ctx.moveTo(15, y); ctx.lineTo(240, y); ctx.stroke(); }
          ctx.fillStyle = '#1e293b'; ctx.fillRect(36, 40, 64, 64); ctx.fillRect(140, 40, 64, 64);
          ctx.fillStyle = '#dc2626'; ctx.fillRect(98, 125, 42, 34);
          ctx.fillStyle = '#facc15'; ctx.font = 'bold 10px monospace'; ctx.fillText('IMPLANT', 100, 146);
        });
        const chassis = new THREE.Mesh(makeBevelBoxGeo(0.46, 0.045, 0.34, 0.02, 0.005), silverMetal);
        group.add(chassis);
        const board = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.008, 0.30), new THREE.MeshStandardMaterial({ map: pcbTex }));
        board.position.y = 0.049; group.add(board);
        const spyChip = new THREE.Mesh(makeBevelBoxGeo(0.055, 0.014, 0.045, 0.006, 0.002), new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0x991b1b, emissiveIntensity: 0.45 }));
        spyChip.position.set(0.04, 0.052, 0.07); group.add(spyChip);
        break;
      }
      case "aisspoofer": {
        const tex = makeCanvasTex(192, 128, (ctx) => {
          ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, 192, 128);
          ctx.fillStyle = '#022c22'; ctx.fillRect(16, 16, 160, 74);
          ctx.fillStyle = '#34d399'; ctx.font = 'bold 15px monospace'; ctx.fillText('AIS TX SPOOF', 24, 42);
          ctx.fillStyle = '#facc15'; ctx.font = '12px monospace'; ctx.fillText('MMSI: 367991020', 24, 68);
        });
        const box = new THREE.Mesh(makeBevelBoxGeo(0.22, 0.07, 0.16, 0.018, 0.006), darkMetal);
        group.add(box);
        const scr = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.005, 0.10), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.4 }));
        scr.position.set(0, 0.072, 0.01); group.add(scr);
        const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.01, 0.22, 8), darkMetal);
        ant.position.set(0.08, 0.14, -0.05); group.add(ant);
        break;
      }
      case "spiprog": {
        const spiTex = makeCanvasTex(256, 160, (ctx) => {
          ctx.fillStyle = '#0369a1'; ctx.fillRect(0, 0, 256, 160);
          ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2; ctx.strokeRect(8, 8, 240, 144);
          ctx.fillStyle = '#0f172a'; ctx.fillRect(36, 42, 76, 62);
          ctx.fillStyle = '#facc15'; ctx.font = 'bold 14px monospace'; ctx.fillText('CH341A PROG', 24, 28);
          ctx.fillStyle = '#e2e8f0'; ctx.font = '11px monospace'; ctx.fillText('25Q64 • 3.3V', 24, 134);
        });
        const pcb = new THREE.Mesh(makeBevelBoxGeo(0.145, 0.014, 0.092, 0.008, 0.003), new THREE.MeshStandardMaterial({ map: spiTex, roughness: 0.4 }));
        group.add(pcb);
        const usbPlug = new THREE.Mesh(makeBevelBoxGeo(0.036, 0.014, 0.042, 0.004, 0.002), silverMetal);
        usbPlug.position.set(-0.088, 0.001, 0); group.add(usbPlug);
        const zif = new THREE.Mesh(makeBevelBoxGeo(0.056, 0.022, 0.048, 0.005, 0.002), new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.45 }));
        zif.position.set(0.01, 0.012, 0); group.add(zif);
        const wireCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0.03, 0.02, 0), new THREE.Vector3(0.08, 0.035, 0.015), new THREE.Vector3(0.12, 0.016, 0.02)]);
        group.add(new THREE.Mesh(new THREE.TubeGeometry(wireCurve, 10, 0.005, 6, false), darkMetal));
        const clip = new THREE.Mesh(makeBevelBoxGeo(0.042, 0.024, 0.032, 0.006, 0.002), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 }));
        clip.position.set(0.125, 0.002, 0.02); group.add(clip);
        break;
      }
      case "boltseal": {
        const sealTex = makeCanvasTex(192, 96, (ctx) => {
          ctx.fillStyle = '#facc15'; ctx.fillRect(0, 0, 192, 96);
          ctx.fillStyle = '#dc2626'; ctx.fillRect(0, 0, 192, 24);
          ctx.fillStyle = '#ffffff'; ctx.font = 'bold 13px monospace'; ctx.fillText('ISO-17712 • CUT', 16, 17);
          ctx.fillStyle = '#09090b'; ctx.font = 'bold 15px monospace'; ctx.fillText('SEAL #88412', 18, 52);
          for (let x = 16; x < 176; x += 6) ctx.fillRect(x, 62, x % 12 === 0 ? 4 : 2, 24);
        });
        const pinCap = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.045, 12), new THREE.MeshStandardMaterial({ map: sealTex, roughness: 0.4 }));
        pinCap.rotation.z = Math.PI / 2; pinCap.position.set(-0.075, 0.018, 0); group.add(pinCap);
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.09, 10), silverMetal);
        shaft.rotation.z = Math.PI / 2; shaft.position.set(-0.015, 0.018, 0); group.add(shaft);
        const lock = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.075, 12), new THREE.MeshStandardMaterial({ map: sealTex, roughness: 0.4 }));
        lock.rotation.z = Math.PI / 2; lock.position.set(0.075, 0.024, 0.025); group.add(lock);
        break;
      }
      case "gpslogger": {
        const puckGeo = new THREE.LatheGeometry([new THREE.Vector2(0, 0), new THREE.Vector2(0.082, 0), new THREE.Vector2(0.076, 0.036), new THREE.Vector2(0.06, 0.044), new THREE.Vector2(0, 0.045)], 18);
        const puck = new THREE.Mesh(puckGeo, new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.36 }));
        group.add(puck);
        const led = new THREE.Mesh(new THREE.SphereGeometry(0.01, 8, 8), new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x22c55e }));
        led.position.set(0, 0.046, 0); led.userData = { isBlinkLed: true, onCol: 0x22c55e, offCol: 0x05200a, period: 500 }; group.add(led);
        break;
      }
      case "satcom": {
        const satTex = makeCanvasTex(256, 256, (ctx) => {
          ctx.fillStyle = '#e2e8f0'; ctx.fillRect(0, 0, 256, 256);
          ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 5; ctx.strokeRect(10, 10, 236, 236);
          ctx.fillStyle = '#0f172a'; ctx.fillRect(24, 24, 208, 44);
          ctx.fillStyle = '#38bdf8'; ctx.font = 'bold 17px monospace'; ctx.fillText('INMARSAT BGAN', 34, 52);
          ctx.fillStyle = '#334155'; ctx.font = '13px monospace'; ctx.fillText('TX/RX PHASED ARRAY', 36, 118);
          ctx.fillStyle = '#0284c7'; ctx.fillRect(36, 148, 184, 6);
          ctx.fillStyle = '#16a34a'; ctx.font = 'bold 14px monospace'; ctx.fillText('LOCKED • SAT-04', 44, 198);
        });
        const dome = new THREE.Mesh(makeBevelBoxGeo(0.28, 0.048, 0.24, 0.03, 0.008), new THREE.MeshStandardMaterial({ map: satTex, roughness: 0.35 }));
        group.add(dome);
        const uart = new THREE.Mesh(makeBevelBoxGeo(0.065, 0.016, 0.042, 0.005, 0.002), new THREE.MeshStandardMaterial({ color: 0x16a34a }));
        uart.position.set(0.08, 0.044, 0.075); group.add(uart);
        break;
      }
      case "craneplc": {
        const plcTex = makeCanvasTex(256, 256, (ctx) => {
          ctx.fillStyle = '#334155'; ctx.fillRect(0, 0, 256, 256);
          ctx.fillStyle = '#0f172a'; ctx.fillRect(14, 16, 228, 52);
          ctx.fillStyle = '#facc15'; ctx.font = 'bold 16px monospace'; ctx.fillText('PORT-PLC S7-1200', 22, 46);
          ctx.fillStyle = '#1e293b'; ctx.fillRect(14, 82, 228, 108);
          ctx.fillStyle = '#94a3b8'; ctx.font = '13px monospace'; ctx.fillText('DI 0..7   DO 0..7', 24, 108);
          ctx.fillText('RUN  FAULT  ETH0', 24, 146);
          for (let x = 24; x < 224; x += 18) { ctx.fillStyle = '#475569'; ctx.fillRect(x, 204, 10, 34); }
        });
        const plc = new THREE.Mesh(makeBevelBoxGeo(0.19, 0.145, 0.125, 0.016, 0.005), new THREE.MeshStandardMaterial({ map: plcTex, roughness: 0.45 }));
        group.add(plc);
        const term = new THREE.Mesh(makeBevelBoxGeo(0.17, 0.025, 0.02, 0.004, 0.002), new THREE.MeshStandardMaterial({ color: 0xf97316 }));
        term.position.set(0, 0.012, 0.068); group.add(term);
        const fault = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444 }));
        fault.position.set(-0.04, 0.11, 0.066); fault.userData = { isBlinkLed: true, onCol: 0xef4444, offCol: 0x220000, onBase: 0xff3333, offBase: 0x220000, period: 420 }; group.add(fault);
        break;
      }
      case "manifest": {
        const tex = makeCanvasTex(192, 256, (ctx) => {
          ctx.fillStyle = '#fefce8'; ctx.fillRect(0, 0, 192, 256);
          ctx.fillStyle = '#0f172a'; ctx.font = 'bold 14px monospace'; ctx.fillText('BILL OF LADING #9941', 12, 30);
          ctx.strokeStyle = '#94a3b8';
          for (let y = 52; y < 220; y += 22) { ctx.beginPath(); ctx.moveTo(12, y); ctx.lineTo(180, y); ctx.stroke(); }
          ctx.fillStyle = '#dc2626'; ctx.font = 'bold 13px monospace'; ctx.fillText('SERIAL OVERRIDE!', 18, 130);
        });
        const clip = new THREE.Mesh(makeBevelBoxGeo(0.24, 0.012, 0.31, 0.015, 0.003), new THREE.MeshStandardMaterial({ color: 0x78350f }));
        group.add(clip);
        const page = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.005, 0.27), new THREE.MeshStandardMaterial({ map: tex }));
        page.position.y = 0.014; group.add(page);
        break;
      }
      case "customsstamp": {
        const pad = new THREE.Mesh(makeBevelBoxGeo(0.11, 0.024, 0.08, 0.012, 0.004), new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.5 }));
        pad.position.set(-0.04, 0, 0); group.add(pad);
        const handleGeo = new THREE.LatheGeometry([new THREE.Vector2(0.036, 0), new THREE.Vector2(0.036, 0.02), new THREE.Vector2(0.015, 0.042), new THREE.Vector2(0.022, 0.095), new THREE.Vector2(0, 0.108)], 14);
        const stamp = new THREE.Mesh(handleGeo, new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.45 }));
        stamp.position.set(0.06, 0, 0.01); group.add(stamp);
        break;
      }
      case "iridium": {
        const irTex = makeCanvasTex(128, 256, (ctx) => {
          ctx.fillStyle = '#eab308'; ctx.fillRect(0, 0, 128, 256);
          ctx.fillStyle = '#111827'; ctx.fillRect(10, 16, 108, 224);
          ctx.fillStyle = '#064e3b'; ctx.fillRect(18, 28, 92, 74);
          ctx.fillStyle = '#4ade80'; ctx.font = 'bold 12px monospace'; ctx.fillText('IRIDIUM SOS', 22, 48);
          ctx.fillStyle = '#facc15'; ctx.font = '10px monospace'; ctx.fillText('LAT 19.07 N', 22, 72); ctx.fillText('TX ENCRYPTED', 22, 90);
          for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
            ctx.fillStyle = '#334155'; ctx.fillRect(22 + c * 30, 118 + r * 26, 22, 18);
          }
        });
        const body = new THREE.Mesh(makeBevelBoxGeo(0.084, 0.034, 0.165, 0.018, 0.006), new THREE.MeshStandardMaterial({ map: irTex, roughness: 0.45 }));
        group.add(body);
        const antGeo = new THREE.LatheGeometry([new THREE.Vector2(0.016, 0), new THREE.Vector2(0.013, 0.04), new THREE.Vector2(0.010, 0.12), new THREE.Vector2(0, 0.13)], 12);
        antGeo.rotateX(-Math.PI / 2);
        const ant = new THREE.Mesh(antGeo, darkMetal);
        ant.position.set(0.022, 0.02, -0.082); group.add(ant);
        break;
      }

      // ===== CASE 8: SMART VAULT HEIST =====
      case "safescope": {
        const bellGeo = new THREE.LatheGeometry([new THREE.Vector2(0.055, 0), new THREE.Vector2(0.052, 0.012), new THREE.Vector2(0.022, 0.034), new THREE.Vector2(0.015, 0.048), new THREE.Vector2(0, 0.05)], 18);
        group.add(new THREE.Mesh(bellGeo, silverMetal));
        const ampTex = makeCanvasTex(192, 128, (ctx) => {
          ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, 192, 128);
          ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3;
          ctx.beginPath();
          for (let x = 14; x < 178; x += 6) ctx.lineTo(x, 64 + Math.sin(x * 0.25) * 28);
          ctx.stroke();
          ctx.fillStyle = '#facc15'; ctx.font = 'bold 13px monospace'; ctx.fillText('TUMBLER PING', 28, 26);
        });
        const amp = new THREE.Mesh(makeBevelBoxGeo(0.14, 0.036, 0.10, 0.015, 0.005), darkMetal);
        amp.position.set(0.13, 0, 0.02); group.add(amp);
        const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.10, 0.065), new THREE.MeshStandardMaterial({ map: ampTex, emissiveMap: ampTex, emissive: 0xffffff, emissiveIntensity: 0.45 }));
        scr.rotation.x = -Math.PI / 2; scr.position.set(0.13, 0.038, 0.02); group.add(scr);
        const lead = new THREE.CatmullRomCurve3([new THREE.Vector3(0.015, 0.038, 0), new THREE.Vector3(0.045, 0.052, -0.02), new THREE.Vector3(0.075, 0.022, 0.01)]);
        group.add(new THREE.Mesh(new THREE.TubeGeometry(lead, 12, 0.0045, 6, false), darkMetal));
        break;
      }
      case "thermalpad": {
        const thTex = makeCanvasTex(192, 192, (ctx) => {
          ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, 192, 192);
          [[52, 54, 24, '#ef4444'], [128, 62, 20, '#f97316'], [92, 118, 26, '#facc15'], [54, 146, 18, '#38bdf8']].forEach(([cx, cy, r, col]) => {
            const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, r);
            g.addColorStop(0, col); g.addColorStop(1, 'rgba(15,23,42,0)');
            ctx.fillStyle = g; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
          });
          ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 12px monospace'; ctx.fillText('FLIR PIN TRACE', 28, 22);
        });
        const pad = new THREE.Mesh(makeBevelBoxGeo(0.18, 0.022, 0.20, 0.024, 0.006), darkMetal);
        group.add(pad);
        const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.15), new THREE.MeshStandardMaterial({ map: thTex, emissiveMap: thTex, emissive: 0xffffff, emissiveIntensity: 0.5 }));
        scr.rotation.x = -Math.PI / 2; scr.position.y = 0.024; group.add(scr);
        break;
      }
      case "biomold": {
        // Subsurface translucent silicone fingertip prosthetic cast + glass ridge slide
        const dish = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(0, 0), new THREE.Vector2(0.085, 0), new THREE.Vector2(0.09, 0.016), new THREE.Vector2(0.075, 0.016), new THREE.Vector2(0.07, 0.005), new THREE.Vector2(0, 0.005)], 18), silverMetal);
        group.add(dish);
        const fingerGeo = new THREE.LatheGeometry([new THREE.Vector2(0, 0), new THREE.Vector2(0.016, 0), new THREE.Vector2(0.015, 0.045), new THREE.Vector2(0.012, 0.062), new THREE.Vector2(0, 0.068)], 14);
        fingerGeo.rotateZ(Math.PI / 2.2);
        const siliconeMat = new THREE.MeshPhysicalMaterial({ color: 0xf4a28c, emissive: 0x451208, emissiveIntensity: 0.25, roughness: 0.28, clearcoat: 0.6, transparent: true, opacity: 0.90 });
        const finger = new THREE.Mesh(fingerGeo, siliconeMat);
        finger.position.set(-0.025, 0.022, 0); group.add(finger);
        const uvRing = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.004, 6, 20), new THREE.MeshStandardMaterial({ color: 0xa855f7, emissive: 0x9333ea, emissiveIntensity: 0.85 }));
        uvRing.rotation.x = Math.PI / 2; uvRing.position.y = 0.018; group.add(uvRing);
        break;
      }
      case "laserbypass": {
        const base = new THREE.Mesh(makeBevelBoxGeo(0.11, 0.02, 0.11, 0.025, 0.004), darkMetal);
        group.add(base);
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.014, 0.11, 10), silverMetal);
        stem.position.y = 0.065; group.add(stem);
        const prism = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.068, 3), new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.72, roughness: 0.05, clearcoat: 1.0 }));
        prism.position.set(0, 0.135, 0); prism.rotation.y = 0.5; group.add(prism);
        const emitter = new THREE.Mesh(new THREE.SphereGeometry(0.01, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff2244 }));
        emitter.position.set(0.032, 0.135, 0.02); group.add(emitter);
        break;
      }
      case "vaulttablet": {
        const tabTex = makeCanvasTex(256, 176, (ctx) => {
          ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, 256, 176);
          ctx.fillStyle = '#14532d'; ctx.fillRect(14, 14, 228, 36);
          ctx.fillStyle = '#4ade80'; ctx.font = 'bold 15px monospace'; ctx.fillText('TIME-LOCK OVERRIDE', 24, 38);
          ctx.fillStyle = '#facc15'; ctx.font = 'bold 13px monospace'; ctx.fillText('BOLT BUS: UNLOCKED', 24, 86);
          ctx.fillStyle = '#38bdf8'; ctx.fillText('VAULT DOOR: 00:00:00', 24, 122);
        });
        const shell = new THREE.Mesh(makeBevelBoxGeo(0.30, 0.022, 0.21, 0.024, 0.005), darkMetal);
        group.add(shell);
        const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.17), new THREE.MeshStandardMaterial({ map: tabTex, emissiveMap: tabTex, emissive: 0xffffff, emissiveIntensity: 0.45 }));
        scr.rotation.x = -Math.PI / 2; scr.position.y = 0.024; group.add(scr);
        break;
      }
      case "borescope": {
        const gripTex = makeCanvasTex(160, 128, (ctx) => {
          ctx.fillStyle = '#064e3b'; ctx.fillRect(0, 0, 160, 128);
          ctx.strokeStyle = '#34d399'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(80, 64, 42, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = '#facc15'; ctx.font = 'bold 12px monospace'; ctx.fillText('PIN TUMBLER CAM', 18, 22);
        });
        const handle = new THREE.Mesh(makeBevelBoxGeo(0.14, 0.045, 0.16, 0.02, 0.006), new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.4 }));
        group.add(handle);
        const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.085), new THREE.MeshStandardMaterial({ map: gripTex, emissiveMap: gripTex, emissive: 0xffffff, emissiveIntensity: 0.45 }));
        scr.rotation.x = -Math.PI / 2; scr.position.set(0, 0.047, -0.01); group.add(scr);
        const snake = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0.025, -0.08),
          new THREE.Vector3(0.06, 0.04, -0.15),
          new THREE.Vector3(-0.04, 0.06, -0.22),
          new THREE.Vector3(0.02, 0.03, -0.28)
        ]);
        group.add(new THREE.Mesh(new THREE.TubeGeometry(snake, 20, 0.007, 8, false), silverMetal));
        const tipLed = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
        tipLed.position.set(0.02, 0.03, -0.28); group.add(tipLed);
        break;
      }
      case "masterkey": {
        const velvetBox = new THREE.Mesh(makeBevelBoxGeo(0.20, 0.024, 0.13, 0.018, 0.004), new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.9 }));
        group.add(velvetBox);
        const bowGeo = new THREE.TorusGeometry(0.022, 0.006, 8, 16);
        const kBow = new THREE.Mesh(bowGeo, brassMetal);
        kBow.rotation.x = Math.PI / 2; kBow.position.set(-0.045, 0.028, 0); group.add(kBow);
        const kShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.09, 8), brassMetal);
        kShaft.rotation.z = Math.PI / 2; kShaft.position.set(0.02, 0.028, 0); group.add(kShaft);
        const kBit = new THREE.Mesh(makeBevelBoxGeo(0.028, 0.006, 0.022, 0.003, 0.001), brassMetal);
        kBit.position.set(0.052, 0.025, 0.012); group.add(kBit);
        break;
      }
      case "motionjam": {
        const jamBody = new THREE.Mesh(makeBevelBoxGeo(0.16, 0.048, 0.12, 0.022, 0.006), darkMetal);
        group.add(jamBody);
        const hornGeo = new THREE.LatheGeometry([new THREE.Vector2(0.012, 0), new THREE.Vector2(0.014, 0.02), new THREE.Vector2(0.026, 0.045), new THREE.Vector2(0.022, 0.045), new THREE.Vector2(0.01, 0.005)], 14);
        hornGeo.rotateX(Math.PI / 2);
        [-0.036, 0.036].forEach(hx => {
          const horn = new THREE.Mesh(hornGeo, silverMetal);
          horn.position.set(hx, 0.028, 0.06); group.add(horn);
        });
        const led = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 8), new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b }));
        led.position.set(0, 0.050, 0); led.userData = { isBlinkLed: true, onCol: 0xf59e0b, offCol: 0x3b1a00, period: 360 }; group.add(led);
        break;
      }
      case "alarmbox": {
        const box = new THREE.Mesh(makeBevelBoxGeo(0.28, 0.34, 0.10, 0.018, 0.005), darkMetal);
        box.rotation.x = Math.PI / 2; box.position.y = 0.17; group.add(box);
        const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, 0.015), new THREE.MeshStandardMaterial({ color: 0x15803d }));
        pcb.position.set(0, 0.17, 0.055); group.add(pcb);
        const wireJumper = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.06, 0.12, 0.065), new THREE.Vector3(0, 0.22, 0.12), new THREE.Vector3(0.07, 0.15, 0.065)]);
        group.add(new THREE.Mesh(new THREE.TubeGeometry(wireJumper, 12, 0.006, 6, false), new THREE.MeshStandardMaterial({ color: 0xfacc15 })));
        const led = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444 }));
        led.position.set(0.08, 0.28, 0.065); led.userData = { isBlinkLed: true, onCol: 0xef4444, offCol: 0x220000, period: 320 }; group.add(led);
        break;
      }
      case "vaultledger": {
        const ldTex = makeCanvasTex(512, 384, (ctx) => {
          ctx.fillStyle = '#fefce8'; ctx.fillRect(0, 0, 512, 384);
          ctx.fillStyle = '#334155'; ctx.fillRect(253, 0, 6, 384);
          ctx.fillStyle = '#0f172a'; ctx.font = 'bold 20px monospace';
          ctx.fillText('CUSTODIAN LOG', 24, 38); ctx.fillText('AFTER-HOURS ENTRY', 278, 38);
          ctx.fillStyle = '#475569'; ctx.font = 'bold 14px monospace';
          ctx.fillText('TIME   BOX   GUARD', 22, 68); ctx.fillText('AUTH   STATUS', 278, 68);
          ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2;
          for (let y = 84; y < 356; y += 34) {
            ctx.beginPath(); ctx.moveTo(20, y); ctx.lineTo(240, y); ctx.moveTo(272, y); ctx.lineTo(492, y); ctx.stroke();
          }
          ctx.fillStyle = '#1e293b'; ctx.font = '15px monospace';
          ctx.fillText('21:10  #14A  J.Cole', 22, 112); ctx.fillText('KEY-02 SEALED', 278, 112);
          ctx.fillText('22:45  #29C  M.Diaz', 22, 146); ctx.fillText('KEY-04 LOCKED', 278, 146);
          ctx.fillText('23:30  #07B  A.Chen', 22, 180); ctx.fillText('PIN-OK VERIFIED', 278, 180);
          ctx.fillStyle = '#dc2626'; ctx.font = 'bold 16px monospace';
          ctx.fillText('02:14  #88B  [FORGED]', 22, 248);
          ctx.fillText('BYPASS OVERRIDE!', 278, 248);
          ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 3; ctx.strokeRect(284, 276, 174, 42);
          ctx.font = 'bold 18px monospace'; ctx.fillText('UNAUTHORIZED', 298, 303);
        });
        const cover = new THREE.Mesh(makeBevelBoxGeo(0.32, 0.018, 0.23, 0.012, 0.004), new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.55 }));
        group.add(cover);
        const pages = new THREE.Mesh(makeBevelBoxGeo(0.29, 0.012, 0.20, 0.006, 0.002), new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.85 }));
        pages.position.y = 0.014; group.add(pages);
        const pageFace = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.19), new THREE.MeshStandardMaterial({ map: ldTex, roughness: 0.78 }));
        pageFace.rotation.x = -Math.PI / 2; pageFace.position.y = 0.028; group.add(pageFace);
        const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.007, 0.14, 10), brassMetal);
        pen.rotation.z = Math.PI / 2; pen.rotation.y = 0.4; pen.position.set(0.04, 0.034, 0.06); group.add(pen);
        break;
      }

      // ===== CASE 9 =====
      case "infusion": {
        const tex = makeCanvasTex(160, 128, (ctx) => {
          ctx.fillStyle = '#7f1d1d'; ctx.fillRect(0, 0, 160, 128);
          ctx.fillStyle = '#fecaca'; ctx.font = 'bold 16px monospace'; ctx.fillText('BOLUS ALERT', 16, 42);
          ctx.fillStyle = '#facc15'; ctx.fillText('999 mL/hr!!', 16, 82);
        });
        const body = new THREE.Mesh(makeBevelBoxGeo(0.22, 0.18, 0.14, 0.025, 0.006), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 }));
        group.add(body);
        const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.10), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.5 }));
        scr.position.set(0, 0.095, 0.072); group.add(scr);
        break;
      }
      case "vitalsmon": {
        const tex = makeCanvasTex(256, 160, (ctx) => {
          ctx.fillStyle = '#020617'; ctx.fillRect(0, 0, 256, 160);
          ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, 256, 26);
          ctx.fillStyle = '#38bdf8'; ctx.font = 'bold 12px monospace'; ctx.fillText('BED 03 • HR: 0 BPM', 12, 18);
          ctx.strokeStyle = '#22c55e'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(12, 70); ctx.lineTo(120, 70); ctx.lineTo(132, 34); ctx.lineTo(144, 98); ctx.lineTo(156, 70); ctx.lineTo(240, 70); ctx.stroke();
          ctx.fillStyle = '#ef4444'; ctx.fillRect(10, 118, 236, 30);
          ctx.fillStyle = '#ffffff'; ctx.font = 'bold 14px monospace'; ctx.fillText('SPOOFED HL7 STREAM', 34, 138);
        });
        const bezel = new THREE.Mesh(makeBevelBoxGeo(0.50, 0.34, 0.056, 0.024, 0.006), darkMetal);
        group.add(bezel);
        const vesaHub = new THREE.Mesh(makeBevelBoxGeo(0.12, 0.12, 0.03, 0.015, 0.004), silverMetal);
        vesaHub.position.set(0, 0.11, -0.04); group.add(vesaHub);
        const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.27), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.72 }));
        scr.position.set(0, 0.17, 0.037); group.add(scr);
        const alarmBar = new THREE.Mesh(makeBevelBoxGeo(0.18, 0.018, 0.022, 0.006, 0.003), new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.9 }));
        alarmBar.position.set(0, 0.345, 0); group.add(alarmBar);
        break;
      }
      case "hl7box": {
        const hlTex = makeCanvasTex(256, 160, (ctx) => {
          ctx.fillStyle = '#f1f5f9'; ctx.fillRect(0, 0, 256, 160);
          ctx.fillStyle = '#0f766e'; ctx.fillRect(0, 96, 256, 64);
          ctx.fillStyle = '#0f172a'; ctx.font = 'bold 20px monospace'; ctx.fillText('HL7-GATEWAY v4', 20, 44);
          ctx.fillStyle = '#334155'; ctx.font = '13px monospace'; ctx.fillText('SN: BIO-4410 • AES', 20, 74);
          ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 14px monospace'; ctx.fillText('FHIR / MLLP • ETH0/1', 20, 134);
        });
        const box = new THREE.Mesh(makeBevelBoxGeo(0.22, 0.058, 0.16, 0.018, 0.005), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.38 }));
        group.add(box);
        const topLabel = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.13), new THREE.MeshStandardMaterial({ map: hlTex, roughness: 0.4 }));
        topLabel.rotation.x = -Math.PI / 2; topLabel.position.set(0, 0.060, 0); group.add(topLabel);
        const portRow = new THREE.Mesh(makeBevelBoxGeo(0.16, 0.020, 0.014, 0.004, 0.002), darkMetal);
        portRow.position.set(-0.01, 0.016, 0.084); group.add(portRow);
        [-0.08, 0.08].forEach(ax => {
          const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.006, 0.10, 8), darkMetal);
          ant.position.set(ax, 0.08, -0.07); group.add(ant);
        });
        const led = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 8), new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b }));
        led.position.set(0.078, 0.044, 0.086); led.userData = { isBlinkLed: true, onCol: 0xf59e0b, offCol: 0x451a03, period: 380 }; group.add(led);
        break;
      }
      case "dicompc": {
        const tex = makeCanvasTex(256, 160, (ctx) => {
          ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, 256, 160);
          ctx.fillStyle = '#1e293b'; ctx.fillRect(12, 12, 114, 136);
          ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.ellipse(69, 78, 34, 46, 0, 0, Math.PI * 2); ctx.stroke();
          for (let ry = 46; ry <= 102; ry += 14) { ctx.beginPath(); ctx.moveTo(42, ry); ctx.lineTo(96, ry); ctx.stroke(); }
          ctx.fillStyle = '#dc2626'; ctx.fillRect(136, 18, 108, 124);
          ctx.fillStyle = '#ffffff'; ctx.font = 'bold 13px monospace'; ctx.fillText('DICOM ALERT', 146, 52); ctx.fillText('EXFIL ACTIVE', 144, 82);
          ctx.fillStyle = '#facc15'; ctx.font = '11px monospace'; ctx.fillText('PACS -> EXT', 148, 114);
        });
        const base = new THREE.Mesh(makeBevelBoxGeo(0.20, 0.014, 0.14, 0.016, 0.004), silverMetal);
        group.add(base);
        const neck = new THREE.Mesh(makeBevelBoxGeo(0.052, 0.14, 0.032, 0.008, 0.003), darkMetal);
        neck.position.set(0, 0.014, -0.024); group.add(neck);
        const monGroup = new THREE.Group();
        monGroup.position.set(0, 0.075, 0);
        const bezel = new THREE.Mesh(makeBevelBoxGeo(0.48, 0.30, 0.038, 0.02, 0.005), darkMetal);
        monGroup.add(bezel);
        const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.43, 0.25), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.72 }));
        scr.position.set(0, 0.15, 0.027); monGroup.add(scr);
        const camDot = new THREE.Mesh(new THREE.SphereGeometry(0.005, 6, 6), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8 }));
        camDot.position.set(0, 0.286, 0.027); monGroup.add(camDot);
        group.add(monGroup);
        break;
      }
      case "walltap": {
        const tap = new THREE.Mesh(makeBevelBoxGeo(0.10, 0.07, 0.05, 0.015, 0.004), new THREE.MeshPhysicalMaterial({ color: 0x0284c7, transparent: true, opacity: 0.85, clearcoat: 0.9 }));
        group.add(tap);
        break;
      }
      case "blehub": {
        const bleTex = makeCanvasTex(256, 256, (ctx) => {
          ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, 0, 256, 256);
          ctx.strokeStyle = '#0ea5e9'; ctx.lineWidth = 10;
          ctx.beginPath(); ctx.arc(128, 128, 98, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = '#0f172a'; ctx.font = 'bold 22px monospace'; ctx.fillText('BLE / ZIGBEE', 46, 118);
          ctx.fillStyle = '#0284c7'; ctx.font = 'bold 15px monospace'; ctx.fillText('MED-SENSOR HUB', 56, 150);
          ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(128, 186, 9, 0, Math.PI * 2); ctx.fill();
        });
        const hubGeo = new THREE.LatheGeometry([new THREE.Vector2(0, 0), new THREE.Vector2(0.084, 0), new THREE.Vector2(0.078, 0.028), new THREE.Vector2(0.062, 0.036), new THREE.Vector2(0, 0.037)], 22);
        const hub = new THREE.Mesh(hubGeo, new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.28 }));
        group.add(hub);
        const topDecal = new THREE.Mesh(new THREE.CircleGeometry(0.060, 22), new THREE.MeshStandardMaterial({ map: bleTex, roughness: 0.3 }));
        topDecal.rotation.x = -Math.PI / 2; topDecal.position.y = 0.0385; group.add(topDecal);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.005, 8, 22), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8 }));
        ring.rotation.x = Math.PI / 2; ring.position.y = 0.035; group.add(ring);
        const stubAnt = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.006, 0.07, 8), darkMetal);
        stubAnt.position.set(0.06, 0.055, -0.05); group.add(stubAnt);
        break;
      }
      case "rs232dongle": {
        // Realistic DB-9 Trapezoidal Metal D-Sub Connector, Thumbscrews, Strain-Relief Boot & Shielded Coiled Cord
        const trap = new THREE.Shape();
        trap.moveTo(-0.040, -0.016); trap.lineTo(0.040, -0.016); trap.lineTo(0.034, 0.016); trap.lineTo(-0.034, 0.016); trap.closePath();
        const db9Geo = new THREE.ExtrudeGeometry(trap, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 1 });
        const db9 = new THREE.Mesh(db9Geo, silverMetal);
        db9.position.set(0, 0.022, 0.048); group.add(db9);
        [-0.044, 0.044].forEach(sx => {
          const thumb = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.045, 8), silverMetal);
          thumb.rotation.x = Math.PI / 2; thumb.position.set(sx, 0.022, 0.036); group.add(thumb);
        });
        const rsTex = makeCanvasTex(128, 128, (ctx) => {
          ctx.fillStyle = '#1e3a8a'; ctx.fillRect(0, 0, 128, 128);
          ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 14px monospace'; ctx.fillText('RS-232', 34, 58);
          ctx.fillStyle = '#38bdf8'; ctx.font = '11px monospace'; ctx.fillText('FTDI-SERIAL', 24, 84);
        });
        const hood = new THREE.Mesh(makeBevelBoxGeo(0.088, 0.030, 0.082, 0.016, 0.004), new THREE.MeshStandardMaterial({ map: rsTex, roughness: 0.38 }));
        hood.position.set(0, 0.006, -0.005); group.add(hood);
        const cordCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.020, -0.045), new THREE.Vector3(0.025, 0.022, -0.095), new THREE.Vector3(-0.02, 0.012, -0.14)]);
        group.add(new THREE.Mesh(new THREE.TubeGeometry(cordCurve, 14, 0.006, 8, false), darkMetal));
        break;
      }
      case "usprobe": {
        const probeGeo = new THREE.LatheGeometry([new THREE.Vector2(0, 0), new THREE.Vector2(0.015, 0.01), new THREE.Vector2(0.019, 0.07), new THREE.Vector2(0.026, 0.13), new THREE.Vector2(0.032, 0.16), new THREE.Vector2(0, 0.165)], 14);
        probeGeo.rotateX(Math.PI / 2);
        const body = new THREE.Mesh(probeGeo, new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28 }));
        body.position.set(0, 0.024, -0.06); group.add(body);
        const head = new THREE.Mesh(makeBevelBoxGeo(0.066, 0.026, 0.032, 0.012, 0.004), new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.35 }));
        head.position.set(0, 0.012, 0.105); group.add(head);
        break;
      }
      case "rfidband": {
        const prTex = makeCanvasTex(256, 160, (ctx) => {
          ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, 256, 160);
          ctx.fillStyle = '#38bdf8'; ctx.font = 'bold 18px monospace'; ctx.fillText('RFID WRIST ENCODER', 22, 42);
          ctx.fillStyle = '#22c55e'; ctx.font = 'bold 15px monospace'; ctx.fillText('STATUS: CLONING ID', 22, 82);
          ctx.fillStyle = '#facc15'; ctx.font = '14px monospace'; ctx.fillText('TAG #884 • MED-ICU', 22, 118);
        });
        const printer = new THREE.Mesh(makeBevelBoxGeo(0.20, 0.115, 0.17, 0.025, 0.006), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.38 }));
        group.add(printer);
        const topRim = new THREE.Mesh(makeBevelBoxGeo(0.18, 0.012, 0.15, 0.02, 0.003), new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.4 }));
        topRim.position.set(0, 0.112, 0); group.add(topRim);
        const lcd = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.095), new THREE.MeshStandardMaterial({ map: prTex, emissiveMap: prTex, emissive: 0xffffff, emissiveIntensity: 0.55 }));
        lcd.rotation.x = -Math.PI / 2; lcd.position.set(0, 0.125, -0.01); group.add(lcd);
        const slot = new THREE.Mesh(makeBevelBoxGeo(0.13, 0.012, 0.014, 0.003, 0.001), darkMetal);
        slot.position.set(0, 0.024, 0.088); group.add(slot);
        const bandTex = makeCanvasTex(128, 256, (ctx) => {
          ctx.fillStyle = '#38bdf8'; ctx.fillRect(0, 0, 128, 256);
          ctx.fillStyle = '#ffffff'; ctx.fillRect(10, 36, 108, 184);
          ctx.fillStyle = '#0f172a'; ctx.font = 'bold 18px monospace'; ctx.fillText('ID:884', 24, 82);
          ctx.font = '12px monospace'; ctx.fillText('ISO-03', 30, 108);
          for (let y = 126; y < 206; y += 8) ctx.fillRect(18, y, 92, 4);
        });
        const bandBase = new THREE.Mesh(makeBevelBoxGeo(0.044, 0.006, 0.135, 0.008, 0.002), new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.45 }));
        bandBase.position.set(0, 0.018, 0.132); group.add(bandBase);
        const bandFace = new THREE.Mesh(new THREE.PlaneGeometry(0.040, 0.125), new THREE.MeshStandardMaterial({ map: bandTex, roughness: 0.45 }));
        bandFace.rotation.x = -Math.PI / 2; bandFace.position.set(0, 0.0245, 0.132); group.add(bandFace);
        break;
      }
      case "biomedlog": {
        const tex = makeCanvasTex(192, 240, (ctx) => {
          ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, 0, 192, 240);
          ctx.fillStyle = '#0f766e'; ctx.fillRect(0, 0, 192, 34);
          ctx.fillStyle = '#ffffff'; ctx.font = 'bold 13px monospace'; ctx.fillText('BIOMED OVERRIDE', 16, 22);
          ctx.fillStyle = '#dc2626'; ctx.font = 'bold 14px monospace'; ctx.fillText('PIN: 9482-ADMIN', 16, 90);
        });
        const binder = new THREE.Mesh(makeBevelBoxGeo(0.24, 0.028, 0.28, 0.014, 0.004), new THREE.MeshStandardMaterial({ color: 0x0f766e }));
        group.add(binder);
        const page = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.004, 0.25), new THREE.MeshStandardMaterial({ map: tex }));
        page.position.y = 0.03; group.add(page);
        break;
      }

      // ===== CASE 10 =====
      case "radarscope": {
        const tex = makeCanvasTex(256, 256, (ctx) => {
          ctx.fillStyle = '#021a10'; ctx.fillRect(0, 0, 256, 256);
          ctx.strokeStyle = '#10b981'; ctx.lineWidth = 2;
          [40, 80, 118].forEach(r => { ctx.beginPath(); ctx.arc(128, 128, r, 0, Math.PI * 2); ctx.stroke(); });
          ctx.beginPath(); ctx.moveTo(128, 10); ctx.lineTo(128, 246); ctx.moveTo(10, 128); ctx.lineTo(246, 128); ctx.stroke();
          [[74, 82], [176, 92], [160, 168], [94, 152], [128, 52]].forEach(([bx, by]) => {
            ctx.fillStyle = '#ef4444'; ctx.fillRect(bx, by, 10, 10);
          });
          ctx.fillStyle = '#facc15'; ctx.font = 'bold 20px monospace'; ctx.fillText('GHOST TARGETS: 14', 22, 240);
        });
        const base = new THREE.Mesh(makeBevelBoxGeo(0.24, 0.016, 0.16, 0.018, 0.004), silverMetal);
        group.add(base);
        const neck = new THREE.Mesh(makeBevelBoxGeo(0.06, 0.16, 0.038, 0.01, 0.003), darkMetal);
        neck.position.set(0, 0.016, -0.024); group.add(neck);
        const screenGroup = new THREE.Group();
        screenGroup.position.set(0, 0.09, 0);
        screenGroup.rotation.y = 0.08;
        const frame = new THREE.Mesh(makeBevelBoxGeo(0.60, 0.40, 0.044, 0.022, 0.006), darkMetal);
        screenGroup.add(frame);
        const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.34), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.72 }));
        scr.position.set(0, 0.20, 0.031); screenGroup.add(scr);
        const led = new THREE.Mesh(new THREE.SphereGeometry(0.006, 6, 6), new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981 }));
        led.position.set(0.25, 0.03, 0.030); screenGroup.add(led);
        group.add(screenGroup);
        break;
      }
      case "adsbspoofer": {
        const box = new THREE.Mesh(makeBevelBoxGeo(0.22, 0.06, 0.16, 0.02, 0.006), darkMetal);
        group.add(box);
        [-0.06, 0.06].forEach(ax => {
          const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.007, 0.18, 8), silverMetal);
          ant.position.set(ax, 0.15, -0.04); group.add(ant);
        });
        const led = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 8), new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444 }));
        led.position.set(0, 0.062, 0.05); led.userData = { isBlinkLed: true, onCol: 0xef4444, offCol: 0x220000, period: 300 }; group.add(led);
        break;
      }
      case "flightbox": {
        const tex = makeCanvasTex(256, 160, (ctx) => {
          ctx.fillStyle = '#ea580c'; ctx.fillRect(0, 0, 256, 160);
          ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 68, 256, 22);
          ctx.fillStyle = '#0f172a'; ctx.font = 'bold 18px monospace'; ctx.fillText('FLIGHT RECORDER', 36, 44);
          ctx.font = 'bold 14px monospace'; ctx.fillText('CVR / FDR • DO NOT OPEN', 20, 128);
          ctx.fillStyle = '#facc15'; ctx.fillRect(18, 138, 220, 8);
        });
        const box = new THREE.Mesh(makeBevelBoxGeo(0.32, 0.20, 0.22, 0.025, 0.008), new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.36 }));
        group.add(box);
        const frontDecal = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.16), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35 }));
        frontDecal.position.set(0, 0.10, 0.120); group.add(frontDecal);
        const topDecal = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.16), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35 }));
        topDecal.rotation.x = -Math.PI / 2; topDecal.position.set(0, 0.202, 0); group.add(topDecal);
        const ulb = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.11, 12), silverMetal);
        ulb.rotation.z = Math.PI / 2; ulb.position.set(-0.08, 0.04, 0.125); group.add(ulb);
        const handle = new THREE.Mesh(makeBevelBoxGeo(0.14, 0.024, 0.03, 0.008, 0.003), darkMetal);
        handle.position.set(0, 0.212, -0.04); group.add(handle);
        break;
      }
      case "modesunit": {
        const tex = makeCanvasTex(256, 160, (ctx) => {
          ctx.fillStyle = '#052e16'; ctx.fillRect(0, 0, 256, 160);
          ctx.strokeStyle = '#10b981'; ctx.lineWidth = 4; ctx.strokeRect(4, 4, 248, 152);
          ctx.fillStyle = '#34d399'; ctx.font = 'bold 24px monospace'; ctx.fillText('SQUAWK 7700', 34, 56);
          ctx.fillStyle = '#facc15'; ctx.font = 'bold 16px monospace'; ctx.fillText('MODE-S OVERRIDE', 34, 96);
          ctx.fillStyle = '#38bdf8'; ctx.font = '13px monospace'; ctx.fillText('1090ES TX • ACTIVE', 34, 132);
        });
        const unit = new THREE.Mesh(makeBevelBoxGeo(0.25, 0.075, 0.19, 0.02, 0.006), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.42 }));
        group.add(unit);
        const lcd = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.105), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.65 }));
        lcd.rotation.x = -Math.PI / 2; lcd.position.set(-0.015, 0.077, -0.02); group.add(lcd);
        [-0.06, -0.02, 0.02, 0.06].forEach((kx, idx) => {
          const btn = new THREE.Mesh(makeBevelBoxGeo(0.024, 0.012, 0.022, 0.004, 0.002), new THREE.MeshStandardMaterial({ color: idx === 3 ? 0xef4444 : 0x94a3b8 }));
          btn.position.set(kx, 0.075, 0.06); group.add(btn);
        });
        const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.018, 12), brassMetal);
        dial.position.set(0.095, 0.084, -0.01); group.add(dial);
        const bnc = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.026, 10), silverMetal);
        bnc.rotation.z = Math.PI / 2; bnc.position.set(0.132, 0.04, 0); group.add(bnc);
        break;
      }
      case "vhfconsole": {
        const vhfTex = makeCanvasTex(256, 128, (ctx) => {
          ctx.fillStyle = '#041e30'; ctx.fillRect(0, 0, 256, 128);
          ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4; ctx.strokeRect(4, 4, 248, 120);
          ctx.fillStyle = '#38bdf8'; ctx.font = 'bold 22px monospace'; ctx.fillText('121.500 GUARD', 24, 44);
          ctx.fillStyle = '#ef4444'; ctx.font = 'bold 16px monospace'; ctx.fillText('CARRIER JAMMED!', 24, 78);
          ctx.fillStyle = '#facc15'; ctx.font = '13px monospace'; ctx.fillText('CH2: 119.850 TWR', 24, 108);
        });
        const spkTex = makeCanvasTex(128, 128, (ctx) => {
          ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, 128, 128);
          ctx.fillStyle = '#475569';
          for (let y = 16; y < 116; y += 14) for (let x = 16; x < 116; x += 14) {
            ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
          }
        });
        const chassis = new THREE.Mesh(makeBevelBoxGeo(0.32, 0.095, 0.20, 0.02, 0.006), darkMetal);
        group.add(chassis);
        const slopeFace = new THREE.Group();
        slopeFace.position.set(0, 0.098, 0);
        slopeFace.rotation.x = 0.26;
        const panel = new THREE.Mesh(makeBevelBoxGeo(0.30, 0.022, 0.17, 0.014, 0.004), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4 }));
        slopeFace.add(panel);
        const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.085), new THREE.MeshStandardMaterial({ map: vhfTex, emissiveMap: vhfTex, emissive: 0xffffff, emissiveIntensity: 0.65 }));
        scr.rotation.x = -Math.PI / 2; scr.position.set(0.055, 0.024, -0.022); slopeFace.add(scr);
        const spk = new THREE.Mesh(new THREE.PlaneGeometry(0.085, 0.085), new THREE.MeshStandardMaterial({ map: spkTex, roughness: 0.6 }));
        spk.rotation.x = -Math.PI / 2; spk.position.set(-0.088, 0.024, -0.020); slopeFace.add(spk);
        [-0.08, -0.02, 0.04, 0.10].forEach((kx, idx) => {
          const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.013, 0.018, 12), idx === 3 ? brassMetal : silverMetal);
          knob.position.set(kx, 0.030, 0.052); slopeFace.add(knob);
        });
        group.add(slopeFace);
        const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.006, 0.14, 8), darkMetal);
        ant.position.set(-0.12, 0.15, -0.07); group.add(ant);
        break;
      }
      case "arincbus": {
        const mod = new THREE.Mesh(makeBevelBoxGeo(0.26, 0.12, 0.18, 0.018, 0.005), silverMetal);
        group.add(mod);
        const led = new THREE.Mesh(new THREE.SphereGeometry(0.01, 8, 8), new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b }));
        led.position.set(0.06, 0.08, 0.095); led.userData = { isBlinkLed: true, onCol: 0xf59e0b, offCol: 0x3b1a00, period: 350 }; group.add(led);
        break;
      }
      case "flightstrips": {
        const tray = new THREE.Mesh(makeBevelBoxGeo(0.28, 0.036, 0.20, 0.015, 0.004), silverMetal);
        group.add(tray);
        const stripLabels = [
          { sz: -0.052, bg: '#f8fafc', fg: '#0f172a', txt: 'UAL412 | B738 | FL340 | OK' },
          { sz:  0.000, bg: '#fef08a', fg: '#dc2626', txt: 'GHOST77 | SPOOF | RWY 27R!' },
          { sz:  0.052, bg: '#f8fafc', fg: '#0f172a', txt: 'DAL189 | A320 | 250KT | APP' }
        ];
        stripLabels.forEach(s => {
          const stTex = makeCanvasTex(256, 48, (ctx) => {
            ctx.fillStyle = s.bg; ctx.fillRect(0, 0, 256, 48);
            ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2; ctx.strokeRect(2, 2, 252, 44);
            ctx.fillStyle = s.fg; ctx.font = 'bold 14px monospace'; ctx.fillText(s.txt, 10, 30);
          });
          const holder = new THREE.Mesh(makeBevelBoxGeo(0.24, 0.008, 0.040, 0.004, 0.001), darkMetal);
          holder.position.set(0, 0.036, s.sz); group.add(holder);
          const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.23, 0.034), new THREE.MeshStandardMaterial({ map: stTex, roughness: 0.75 }));
          paper.rotation.x = -Math.PI / 2; paper.position.set(0, 0.045, s.sz); group.add(paper);
        });
        break;
      }
      case "metarscreen": {
        const tex = makeCanvasTex(256, 160, (ctx) => {
          ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, 256, 160);
          ctx.fillStyle = '#facc15'; ctx.font = 'bold 16px monospace'; ctx.fillText('ATIS INFO KILO', 20, 42);
          ctx.fillStyle = '#ef4444'; ctx.fillText('RWY 27R CLOSED!', 20, 82);
          ctx.fillStyle = '#38bdf8'; ctx.font = '13px monospace'; ctx.fillText('WIND 310/48G62KT', 20, 118);
        });
        const base = new THREE.Mesh(makeBevelBoxGeo(0.18, 0.014, 0.13, 0.016, 0.004), silverMetal);
        group.add(base);
        const neck = new THREE.Mesh(makeBevelBoxGeo(0.046, 0.13, 0.032, 0.008, 0.003), darkMetal);
        neck.position.set(0, 0.014, -0.02); group.add(neck);
        const wingPanel = new THREE.Group();
        wingPanel.position.set(0, 0.075, 0);
        wingPanel.rotation.y = -0.26;
        const housing = new THREE.Mesh(makeBevelBoxGeo(0.44, 0.28, 0.036, 0.018, 0.005), darkMetal);
        wingPanel.add(housing);
        const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.39, 0.23), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.72 }));
        scr.position.set(0, 0.14, 0.026); wingPanel.add(scr);
        const led = new THREE.Mesh(new THREE.SphereGeometry(0.005, 6, 6), new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444 }));
        led.position.set(0.17, 0.022, 0.025); wingPanel.add(led);
        group.add(wingPanel);
        break;
      }
      case "rfattenuator": {
        // Fluted Machined-Brass Lathe Coaxial GPS Notch Filter w/ SMA Connectors & Label
        const rfTex = makeCanvasTex(256, 128, (ctx) => {
          ctx.fillStyle = '#ca8a04'; ctx.fillRect(0, 0, 256, 128);
          ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 34, 256, 56);
          ctx.fillStyle = '#facc15'; ctx.font = 'bold 16px monospace'; ctx.fillText('1575.42 MHz NOTCH', 24, 62);
          ctx.fillStyle = '#e2e8f0'; ctx.font = '12px monospace'; ctx.fillText('L1 GPS FILTER • 50 OHM', 28, 82);
        });
        const cavGeo = new THREE.LatheGeometry([
          new THREE.Vector2(0, 0), new THREE.Vector2(0.011, 0), new THREE.Vector2(0.011, 0.024),
          new THREE.Vector2(0.028, 0.028), new THREE.Vector2(0.028, 0.112),
          new THREE.Vector2(0.011, 0.116), new THREE.Vector2(0.011, 0.140), new THREE.Vector2(0, 0.140)
        ], 18);
        cavGeo.rotateZ(-Math.PI / 2);
        const cav = new THREE.Mesh(cavGeo, new THREE.MeshStandardMaterial({ map: rfTex, metalness: 0.82, roughness: 0.25 }));
        cav.position.set(-0.07, 0.028, 0); group.add(cav);
        [-0.056, 0.056].forEach(hx => {
          const hexNut = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.016, 6), silverMetal);
          hexNut.rotation.z = Math.PI / 2; hexNut.position.set(hx, 0.028, 0); group.add(hexNut);
        });
        break;
      }
      case "towerpass": {
        const tex = makeCanvasTex(160, 100, (ctx) => {
          ctx.fillStyle = '#facc15'; ctx.fillRect(0, 0, 160, 100);
          ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, 160, 26);
          ctx.fillStyle = '#facc15'; ctx.font = 'bold 12px monospace'; ctx.fillText('ATC RAMP ACCESS', 16, 18);
          ctx.fillStyle = '#0f172a'; ctx.font = 'bold 14px monospace'; ctx.fillText('TECH-09 TEMP', 18, 66);
        });
        const card = new THREE.Mesh(makeBevelBoxGeo(0.12, 0.007, 0.08, 0.008, 0.002), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.3 }));
        group.add(card);
        const chip = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.002, 0.015), brassMetal);
        chip.position.set(-0.036, 0.0075, 0.005); group.add(chip);
        const lanCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0.06, 0.006, 0), new THREE.Vector3(0.10, 0.012, -0.04), new THREE.Vector3(0.04, 0.006, -0.09)]);
        group.add(new THREE.Mesh(new THREE.TubeGeometry(lanCurve, 12, 0.004, 6, false), new THREE.MeshStandardMaterial({ color: 0x0284c7 })));
        break;
      }
      default: {
        const box = new THREE.Mesh(makeBevelBoxGeo(0.14, 0.06, 0.14, 0.02, 0.005), new THREE.MeshStandardMaterial({ color: 0x38bdf8 }));
        group.add(box);
      }
    }

    group.position.set(...ev.pos);
    addContactShadow(scene, ev.pos[0], ev.pos[1], ev.pos[2], 0.24, 0.20, 0.48);
    group.traverse(child => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        child.userData = Object.assign({}, child.userData, group.userData);
        if (child.material) {
          child.material = child.material.clone();
          child.userData.origHex = child.material.color.getHex();
          child.userData.origEmissive = child.material.emissive ? child.material.emissive.getHex() : 0x000000;
        }
        clickableObjects.push(child);
      }
    });
    scene.add(group);
  });
}

function buildCases7to10Distractors(caseId) {
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.32 });
  const silverMetal = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.24 });
  const brassMetal = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.9, roughness: 0.22 });

  const map = {
    7: [
      { id: "d7_hardhat", name: "Dockworker Safety Helmet", pos: [ 1.36, 0.76, -0.02] },
      { id: "d7_crowbar", name: "Heavy Steel Pry Bar",      pos: [ 1.65, 0.01,  0.65] },
      { id: "d7_thermos", name: "Steel Dock Thermos",       pos: [ 1.15, 0.76,  0.28] },
      { id: "d7_strap",   name: "Ratchet Cargo Strap Coil", pos: [-0.45, 0.01,  0.92] }
    ],
    8: [
      { id: "d8_lamp",    name: "Brass Banker Lamp",        pos: [-1.42, 0.76, -0.25] },
      { id: "d8_tray",    name: "Deposit Box Steel Tray",   pos: [ 0.42, 0.76, -0.26] },
      { id: "d8_loupe",   name: "Jeweler Inspection Loupe", pos: [-0.82, 0.76,  0.34] },
      { id: "d8_gloves",  name: "Cotton Handling Gloves",   pos: [ 1.32, 0.80,  0.08] }
    ],
    9: [
      { id: "d9_ivbag",   name: "Saline IV Drip Bag",       pos: [-1.92, 1.80, -0.65] },
      { id: "d9_gloves",  name: "Nitrile Exam Gloves Box",  pos: [ 1.48, 0.92,  0.04] },
      { id: "d9_sharps",  name: "Biohazard Sharps Bin",     pos: [ 2.02, 0.01,  0.25] },
      { id: "d9_steth",   name: "Clinician Stethoscope",    pos: [ 0.24, 0.79,  0.24] }
    ],
    10: [
      { id: "d10_bino",   name: "Tower Observation Binoculars", pos: [ 1.38, 0.78,  0.36] },
      { id: "d10_mug",    name: "ATC Night-Shift Mug",      pos: [ 1.72, 0.78,  0.34] },
      { id: "d10_headset",name: "Controller Headset",       pos: [-1.42, 0.78,  0.34] },
      { id: "d10_chart",  name: "Sectional Air Chart",      pos: [ 1.85, 0.78, -0.16] }
    ]
  };

  (map[caseId] || []).forEach(d => {
    const g = new THREE.Group();
    g.userData = { isEvidence: false, id: d.id, name: d.name };

    if (d.id === "d7_hardhat") {
      const hatTex = makeCanvasTex(256, 128, (ctx) => {
        ctx.fillStyle = '#facc15'; ctx.fillRect(0, 0, 256, 128);
        ctx.fillStyle = '#ea580c'; ctx.fillRect(0, 88, 256, 18);
        ctx.fillStyle = '#0f172a'; ctx.fillRect(92, 26, 72, 34);
        ctx.fillStyle = '#facc15'; ctx.font = 'bold 14px monospace'; ctx.fillText('PORT', 108, 48);
      });
      const hatMat = new THREE.MeshStandardMaterial({ map: hatTex, roughness: 0.35 });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), hatMat);
      dome.position.y = 0.008; g.add(dome);
      const ridge = new THREE.Mesh(makeBevelBoxGeo(0.032, 0.024, 0.21, 0.008, 0.003), new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.35 }));
      ridge.position.y = 0.105; g.add(ridge);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.14, 0.012, 16), new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.35 }));
      brim.position.y = 0.006; g.add(brim);
      const visor = new THREE.Mesh(makeBevelBoxGeo(0.14, 0.012, 0.055, 0.016, 0.003), new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.35 }));
      visor.position.set(0, 0.002, 0.13); g.add(visor);
    } else if (d.id === "d7_crowbar") {
      const barRed = new THREE.MeshStandardMaterial({ color: 0xb91c1c, metalness: 0.55, roughness: 0.35 });
      const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.24, 0.015, 0.04), new THREE.Vector3(-0.20, 0.015, 0), new THREE.Vector3(0.20, 0.015, 0), new THREE.Vector3(0.24, 0.024, 0)]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.013, 8, false), barRed));
    } else if (d.id === "d7_thermos") {
      const thTex = makeCanvasTex(256, 256, (ctx) => {
        ctx.fillStyle = '#94a3b8'; ctx.fillRect(0, 0, 256, 256);
        ctx.fillStyle = '#1e293b'; ctx.fillRect(0, 74, 256, 86);
        ctx.fillStyle = '#ea580c'; ctx.fillRect(0, 74, 256, 6); ctx.fillRect(0, 154, 256, 6);
        ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 20px monospace'; ctx.fillText('DOCK-VAC', 64, 114);
        ctx.fillStyle = '#cbd5e1'; ctx.font = '13px monospace'; ctx.fillText('1.2L STAINLESS', 56, 140);
      });
      const thGeo = new THREE.LatheGeometry([new THREE.Vector2(0, 0), new THREE.Vector2(0.042, 0), new THREE.Vector2(0.042, 0.16), new THREE.Vector2(0.032, 0.185), new THREE.Vector2(0.034, 0.235), new THREE.Vector2(0, 0.235)], 18);
      g.add(new THREE.Mesh(thGeo, new THREE.MeshStandardMaterial({ map: thTex, metalness: 0.55, roughness: 0.35 })));
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.007, 6, 12, Math.PI), darkMetal);
      handle.rotation.z = -Math.PI / 2; handle.position.set(0.042, 0.10, 0); g.add(handle);
    } else if (d.id === "d8_lamp") {
      const baseGeo = new THREE.LatheGeometry([new THREE.Vector2(0, 0), new THREE.Vector2(0.085, 0), new THREE.Vector2(0.078, 0.025), new THREE.Vector2(0.015, 0.05), new THREE.Vector2(0.015, 0.28)], 16);
      g.add(new THREE.Mesh(baseGeo, brassMetal));
      const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.18, 12, 1, false, 0, Math.PI), new THREE.MeshPhysicalMaterial({ color: 0x059669, emissive: 0x065f46, emissiveIntensity: 0.65, roughness: 0.15, clearcoat: 0.8 }));
      shade.rotation.z = Math.PI / 2; shade.position.set(0, 0.28, 0.03); g.add(shade);
      addBloomHalo(g, 0, 0.25, 0.04, 0x34d399, 0.45, 0.4);
    } else if (d.id === "d8_tray") {
      const tray = new THREE.Mesh(makeBevelBoxGeo(0.24, 0.045, 0.16, 0.02, 0.004), silverMetal);
      g.add(tray);
      const recess = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.01, 0.12), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
      recess.position.y = 0.043; g.add(recess);
    } else if (d.id === "d8_loupe") {
      const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.026, 16), brassMetal);
      housing.position.y = 0.014; g.add(housing);
      const lens = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 8), new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.72, clearcoat: 1.0 }));
      lens.scale.y = 0.4; lens.position.y = 0.026; g.add(lens);
    } else if (d.id === "d8_gloves") {
      const cotMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.92 });
      [-0.032, 0.034].forEach((gx, idx) => {
        const gloveG = new THREE.Group();
        const palm = new THREE.Mesh(makeBevelBoxGeo(0.056, 0.011, 0.072, 0.018, 0.004), cotMat);
        gloveG.add(palm);
        const cuff = new THREE.Mesh(makeBevelBoxGeo(0.048, 0.012, 0.034, 0.01, 0.003), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.95 }));
        cuff.position.set(0, 0, -0.048); gloveG.add(cuff);
        [-0.020, -0.007, 0.007, 0.020].forEach((fx, fIdx) => {
          const flen = fIdx === 1 || fIdx === 2 ? 0.054 : 0.044;
          const finger = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.006, flen, 8), cotMat);
          finger.rotation.x = Math.PI / 2; finger.position.set(fx, 0.0055, 0.036 + flen / 2); gloveG.add(finger);
        });
        const thumb = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.0065, 0.036, 8), cotMat);
        thumb.rotation.x = Math.PI / 2; thumb.rotation.z = idx ? 0.55 : -0.55;
        thumb.position.set(idx ? -0.036 : 0.036, 0.0055, 0.018); gloveG.add(thumb);
        gloveG.position.set(gx, 0.002 + idx * 0.008, 0);
        gloveG.rotation.y = idx ? 0.24 : -0.18;
        g.add(gloveG);
      });
    } else if (d.id === "d9_sharps") {
      const shTex = makeCanvasTex(256, 256, (ctx) => {
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, 0, 256, 256);
        ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 10; ctx.strokeRect(8, 8, 240, 240);
        ctx.fillStyle = '#dc2626';
        ctx.beginPath(); ctx.arc(128, 72, 24, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.arc(128, 72, 10, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#dc2626'; ctx.font = 'bold 26px monospace'; ctx.fillText('BIOHAZARD', 54, 134);
        ctx.fillStyle = '#0f172a'; ctx.font = 'bold 18px monospace'; ctx.fillText('SHARPS ONLY', 64, 168);
        ctx.strokeStyle = '#dc2626'; ctx.setLineDash([8, 5]); ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(24, 206); ctx.lineTo(232, 206); ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = 'bold 14px monospace'; ctx.fillText('MAX FILL LINE', 68, 232);
      });
      const bin = new THREE.Mesh(makeBevelBoxGeo(0.22, 0.27, 0.18, 0.028, 0.006), new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.4 }));
      g.add(bin);
      const frontDecal = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16), new THREE.MeshStandardMaterial({ map: shTex, roughness: 0.35 }));
      frontDecal.position.set(0, 0.135, 0.098); g.add(frontDecal);
      const sideDecal = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.15), new THREE.MeshStandardMaterial({ map: shTex, roughness: 0.35 }));
      sideDecal.rotation.y = -Math.PI / 2; sideDecal.position.set(-0.118, 0.135, 0); g.add(sideDecal);
      const lid = new THREE.Mesh(makeBevelBoxGeo(0.23, 0.032, 0.19, 0.028, 0.005), new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35 }));
      lid.position.y = 0.265; g.add(lid);
      const chute = new THREE.Mesh(makeBevelBoxGeo(0.12, 0.016, 0.09, 0.012, 0.003), new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.4 }));
      chute.position.set(0, 0.296, 0.01); g.add(chute);
    } else if (d.id === "d9_ivbag") {
      const bagTex = makeCanvasTex(128, 192, (ctx) => {
        ctx.fillStyle = '#bae6fd'; ctx.fillRect(0, 0, 128, 192);
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(14, 34, 100, 118);
        ctx.fillStyle = '#0284c7'; ctx.font = 'bold 16px monospace'; ctx.fillText('0.9% NaCl', 18, 72);
        ctx.fillStyle = '#0f172a'; ctx.font = '12px monospace'; ctx.fillText('1000 mL IV', 22, 104);
      });
      const hookLoop = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.004, 6, 12), silverMetal);
      hookLoop.position.set(0, 0.145, 0); g.add(hookLoop);
      const bag = new THREE.Mesh(makeBevelBoxGeo(0.10, 0.16, 0.038, 0.02, 0.008), new THREE.MeshPhysicalMaterial({ map: bagTex, transparent: true, opacity: 0.88, clearcoat: 0.7 }));
      bag.position.y = -0.02; g.add(bag);
    } else if (d.id === "d9_steth") {
      const loopCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.06, 0.01, -0.04), new THREE.Vector3(-0.08, 0.01, 0.03),
        new THREE.Vector3(0, 0.01, 0.08), new THREE.Vector3(0.07, 0.01, 0.02)
      ]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(loopCurve, 18, 0.0065, 8, false), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 })));
      const headSet = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.0045, 6, 16, Math.PI), silverMetal);
      headSet.rotation.x = Math.PI / 2; headSet.rotation.z = Math.PI; headSet.position.set(-0.065, 0.012, -0.04); g.add(headSet);
      [-0.11, -0.02].forEach(ex => {
        const earTip = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 6), darkMetal);
        earTip.position.set(ex, 0.012, -0.04); g.add(earTip);
      });
      const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.016, 16), silverMetal);
      chest.position.set(0.07, 0.012, 0.02); g.add(chest);
      const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.010, 14), darkMetal);
      bell.position.set(0.07, 0.022, 0.02); g.add(bell);
    } else if (d.id === "d10_bino") {
      // Sculpted Dual Porro-Prism Observation Binoculars w/ Coated Objective Lenses & Focus Wheel
      const binoMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.78 });
      const barrelGeo = new THREE.LatheGeometry([new THREE.Vector2(0, 0), new THREE.Vector2(0.018, 0), new THREE.Vector2(0.020, 0.06), new THREE.Vector2(0.030, 0.14), new THREE.Vector2(0.032, 0.155), new THREE.Vector2(0, 0.155)], 16);
      barrelGeo.rotateX(Math.PI / 2);
      [-0.034, 0.034].forEach(bx => {
        const b = new THREE.Mesh(barrelGeo, binoMat);
        b.position.set(bx, 0.032, -0.075); g.add(b);
        const objGlass = new THREE.Mesh(new THREE.CircleGeometry(0.026, 14), new THREE.MeshPhysicalMaterial({ color: 0x10b981, metalness: 0.6, roughness: 0.1, clearcoat: 1.0 }));
        objGlass.position.set(bx, 0.032, 0.082); g.add(objGlass);
      });
      const bridge = new THREE.Mesh(makeBevelBoxGeo(0.06, 0.02, 0.05, 0.008, 0.003), silverMetal);
      bridge.position.set(0, 0.025, -0.01); g.add(bridge);
      const focusWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.032, 12), brassMetal);
      focusWheel.rotation.x = Math.PI / 2; focusWheel.position.set(0, 0.045, -0.01); g.add(focusWheel);
    } else if (d.id === "d10_mug") {
      // Sculpted Ceramic Tower Night-Shift Mug (LatheGeometry + Handle + Coffee Top)
      const mugTex = makeCanvasTex(256, 128, (ctx) => {
        ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, 256, 128);
        ctx.fillStyle = '#38bdf8'; ctx.fillRect(0, 22, 256, 10);
        ctx.fillStyle = '#facc15'; ctx.font = 'bold 20px monospace'; ctx.fillText('ATC-07', 84, 72);
        ctx.fillStyle = '#e2e8f0'; ctx.font = '12px monospace'; ctx.fillText('NIGHT SHIFT', 76, 98);
      });
      const mugGeo = new THREE.LatheGeometry([new THREE.Vector2(0, 0), new THREE.Vector2(0.036, 0), new THREE.Vector2(0.041, 0.02), new THREE.Vector2(0.042, 0.095), new THREE.Vector2(0.038, 0.098), new THREE.Vector2(0.035, 0.080), new THREE.Vector2(0, 0.080)], 18);
      g.add(new THREE.Mesh(mugGeo, new THREE.MeshPhysicalMaterial({ map: mugTex, roughness: 0.25, clearcoat: 0.85 })));
      const coffeeTop = new THREE.Mesh(new THREE.CircleGeometry(0.034, 16), new THREE.MeshStandardMaterial({ color: 0x261409, roughness: 0.12 }));
      coffeeTop.rotation.x = -Math.PI / 2; coffeeTop.position.y = 0.082; g.add(coffeeTop);
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.006, 8, 14, Math.PI), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25 }));
      handle.rotation.z = -Math.PI / 2; handle.position.set(0.040, 0.052, 0); g.add(handle);
    } else if (d.id === "d10_headset") {
      // Realistic Sculpted Controller Headset (Headband + Earcup Cushion + Boom Mic + Coiled Cord)
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.012, 10, 22, Math.PI), darkMetal);
      band.rotation.x = Math.PI / 2; band.position.set(0, 0.016, 0); g.add(band);
      const earCup = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.032, 16), darkMetal);
      earCup.rotation.z = Math.PI / 2; earCup.position.set(-0.09, 0.020, 0); g.add(earCup);
      const cushion = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.012, 8, 16), new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.9 }));
      cushion.rotation.y = Math.PI / 2; cushion.position.set(-0.075, 0.020, 0); g.add(cushion);
      const boomCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.09, 0.022, 0.02), new THREE.Vector3(-0.06, 0.022, 0.09), new THREE.Vector3(-0.01, 0.022, 0.11)]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(boomCurve, 12, 0.004, 6, false), silverMetal));
      const micFoam = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 8), new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.95 }));
      micFoam.position.set(-0.01, 0.022, 0.11); g.add(micFoam);
    } else if (d.id === "d10_chart") {
      // Textured Unrolled Aviation Sectional Air Chart w/ Readable Airway Writings & VOR Compass Rose
      const chTex = makeCanvasTex(512, 384, (ctx) => {
        ctx.fillStyle = '#fef3c7'; ctx.fillRect(0, 0, 512, 384);
        ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.5;
        for (let x = 32; x < 512; x += 64) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 384); ctx.stroke(); }
        for (let y = 32; y < 384; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke(); }
        ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(256, 200, 108, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(256, 200, 52, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 4; ctx.setLineDash([12, 8]);
        ctx.beginPath(); ctx.moveTo(32, 340); ctx.lineTo(468, 68); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#0f172a'; ctx.font = 'bold 26px monospace'; ctx.fillText('VFR SECTIONAL • RWY 27R', 26, 40);
        ctx.fillStyle = '#0284c7'; ctx.font = 'bold 20px monospace';
        ctx.fillText('VOR 114.80', 194, 206);
        ctx.fillText('TWR 119.85', 26, 76);
        ctx.fillStyle = '#dc2626'; ctx.font = 'bold 18px monospace';
        ctx.fillText('ALT 2500 FT • SPOOF ZONE!', 198, 344);
        ctx.fillText('HDG 270 ->', 356, 118);
      });
      const chartBase = new THREE.Mesh(makeBevelBoxGeo(0.28, 0.006, 0.22, 0.008, 0.002), new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.72 }));
      g.add(chartBase);
      const chartFace = new THREE.Mesh(new THREE.PlaneGeometry(0.265, 0.205), new THREE.MeshStandardMaterial({ map: chTex, roughness: 0.68 }));
      chartFace.rotation.x = -Math.PI / 2; chartFace.position.y = 0.008; g.add(chartFace);
      const scrollRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.22, 12), new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.65 }));
      scrollRoll.rotation.x = Math.PI / 2; scrollRoll.position.set(0.145, 0.015, 0); g.add(scrollRoll);
    } else if (d.id === "d9_gloves") {
      // Textured Medical Nitrile Exam Gloves Dispenser Box w/ Blue Glove Emerging from Top Opening
      const glBoxTex = makeCanvasTex(256, 160, (ctx) => {
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, 0, 256, 160);
        ctx.fillStyle = '#0284c7'; ctx.fillRect(0, 0, 256, 52);
        ctx.fillStyle = '#0f766e'; ctx.fillRect(0, 128, 256, 32);
        ctx.fillStyle = '#ffffff'; ctx.font = 'bold 20px monospace'; ctx.fillText('NITRILE GLOVES', 26, 34);
        ctx.fillStyle = '#0f172a'; ctx.font = 'bold 16px monospace'; ctx.fillText('POWDER-FREE • SIZE M', 22, 88);
        ctx.fillStyle = '#e0f2fe'; ctx.fillRect(72, 102, 112, 18);
        ctx.fillStyle = '#ffffff'; ctx.font = '13px monospace'; ctx.fillText('100 EXAM GLOVES', 64, 149);
      });
      const glMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.45 });
      const box = new THREE.Mesh(makeBevelBoxGeo(0.22, 0.072, 0.125, 0.012, 0.004), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 }));
      g.add(box);
      const frontLabel = new THREE.Mesh(new THREE.PlaneGeometry(0.195, 0.056), new THREE.MeshStandardMaterial({ map: glBoxTex, roughness: 0.45 }));
      frontLabel.position.set(0, 0.036, 0.068); g.add(frontLabel);
      const topLabel = new THREE.Mesh(new THREE.PlaneGeometry(0.195, 0.105), new THREE.MeshStandardMaterial({ map: glBoxTex, roughness: 0.45 }));
      topLabel.rotation.x = -Math.PI / 2; topLabel.position.set(0, 0.074, 0); g.add(topLabel);
      const slot = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.004, 14), darkMetal);
      slot.scale.set(1.5, 1, 0.65); slot.position.set(0, 0.075, 0); g.add(slot);
      // Emerging sculpted blue nitrile glove peeking out of the dispenser slot
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.016, 0.045, 12), glMat);
      cuff.position.set(0, 0.095, 0); cuff.rotation.z = -0.18; cuff.rotation.x = 0.15; g.add(cuff);
      const palmOut = new THREE.Mesh(makeBevelBoxGeo(0.042, 0.034, 0.014, 0.01, 0.004), glMat);
      palmOut.position.set(0.008, 0.108, 0.006); palmOut.rotation.z = -0.22; palmOut.rotation.x = 0.25; g.add(palmOut);
      [-0.015, -0.005, 0.005, 0.015].forEach((fx, fIdx) => {
        const finger = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.005, fIdx === 1 || fIdx === 2 ? 0.030 : 0.024, 8), glMat);
        finger.position.set(0.012 + fx, 0.144 + (fIdx === 1 || fIdx === 2 ? 0.004 : 0), 0.016);
        finger.rotation.x = 0.35; finger.rotation.z = -0.20; g.add(finger);
      });
    } else if (d.id === "d7_strap") {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.014, 8, 18), new THREE.MeshStandardMaterial({ color: 0xeab308 }));
      coil.rotation.x = Math.PI / 2; coil.position.y = 0.014; g.add(coil);
    } else {
      const box = new THREE.Mesh(makeBevelBoxGeo(0.20, 0.06, 0.14, 0.016, 0.005), new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.6 }));
      g.add(box);
    }

    g.position.set(...d.pos);
    addContactShadow(scene, d.pos[0], d.pos[1], d.pos[2], 0.20, 0.18, 0.44);
    g.traverse(child => {
      if (child.isMesh) {
        child.castShadow = true; child.receiveShadow = true;
        child.userData = Object.assign({}, child.userData, g.userData);
        child.material = child.material.clone();
        child.userData.origHex = child.material.color.getHex();
        clickableObjects.push(child);
      }
    });
    scene.add(g);
  });
}
