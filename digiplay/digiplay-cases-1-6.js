// =============================================================================
// DIGIPLAY — CASES 1 TO 6 HIGH-FIDELITY PBR & PHYSICS UPGRADE MODULE
// Built cleanly on Three.js r128 with procedural normal/roughness maps,
// beveled extrusions, crisp PlaneGeometry decals, contact shadows, and zero
// floating/overlapping props. Keeps all CASE_EVIDENCE_MAP IDs & coordinates.
// =============================================================================

(function () {
  'use strict';

  // Local safe helpers (never collide with digiplay-cases-7-10.js globals, work standalone too)
  function c16CanvasTex(w, h, drawFn, repeatX, repeatY) {
    const cvs = document.createElement('canvas');
    cvs.width = w; cvs.height = h;
    const ctx = cvs.getContext('2d');
    drawFn(ctx, w, h);
    const tex = new THREE.CanvasTexture(cvs);
    tex.anisotropy = 4;
    if (repeatX || repeatY) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX || 1, repeatY || 1);
    }
    return tex;
  }

  function c16NormalTex(w, h, heightFn, strength, repeatX, repeatY) {
    if (typeof makeNormalTex === 'function') {
      const t = makeNormalTex(w, h, heightFn, strength);
      if (repeatX || repeatY) {
        t.wrapS = THREE.RepeatWrapping;
        t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(repeatX || 1, repeatY || 1);
      }
      return t;
    }
    const cvs = document.createElement('canvas');
    cvs.width = w; cvs.height = h;
    const ctx = cvs.getContext('2d');
    const img = ctx.createImageData(w, h);
    const hm = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) hm[y * w + x] = heightFn(x, y, w, h);
    }
    const s = strength || 2.0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const xm = (x - 1 + w) % w, xp = (x + 1) % w;
        const ym = (y - 1 + h) % h, yp = (y + 1) % h;
        const dx = (hm[y * w + xp] - hm[y * w + xm]) * s;
        const dy = (hm[yp * w + x] - hm[ym * w + x]) * s;
        const len = Math.sqrt(dx * dx + dy * dy + 1);
        const idx = (y * w + x) * 4;
        img.data[idx] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
        img.data[idx + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
        img.data[idx + 2] = Math.round(((1 / len) * 0.5 + 0.5) * 255);
        img.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(cvs);
    tex.anisotropy = 4;
    if (repeatX || repeatY) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX || 1, repeatY || 1);
    }
    return tex;
  }

  function c16RoughTex(w, h, drawFn, repeatX, repeatY) {
    const tex = c16CanvasTex(w, h, drawFn, repeatX, repeatY);
    return tex;
  }

  function c16BevelBox(w, h, d, r, bevel) {
    if (typeof makeBevelBoxGeo === 'function') return makeBevelBoxGeo(w, h, d, r, bevel);
    const b = bevel !== undefined ? bevel : 0.004;
    const rad = Math.min(r || 0.008, w * 0.4, d * 0.4);
    const hw = Math.max(0.001, w / 2 - rad), hd = Math.max(0.001, d / 2 - rad);
    const shape = new THREE.Shape();
    shape.moveTo(-hw, -d / 2);
    shape.lineTo(hw, -d / 2);
    shape.quadraticCurveTo(w / 2, -d / 2, w / 2, -hd);
    shape.lineTo(w / 2, hd);
    shape.quadraticCurveTo(w / 2, d / 2, hw, d / 2);
    shape.lineTo(-hw, d / 2);
    shape.quadraticCurveTo(-w / 2, d / 2, -w / 2, hd);
    shape.lineTo(-w / 2, -hd);
    shape.quadraticCurveTo(-w / 2, -d / 2, -hw, -d / 2);
    const extrudeH = Math.max(0.002, h - 2 * b);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: extrudeH,
      bevelEnabled: true,
      bevelThickness: b,
      bevelSize: b,
      bevelSegments: 2
    });
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, b, 0);
    return geo;
  }

  // Horizontal PlaneGeometry decal strictly flat on top (avoid ExtrudeGeometry UVs)
  function c16TopDecal(w, d, tex, yPos, emissiveHex, emissiveInt) {
    const matOpts = { map: tex, roughness: 0.48, metalness: 0.04 };
    if (emissiveHex !== undefined) {
      matOpts.emissiveMap = tex;
      matOpts.emissive = new THREE.Color(emissiveHex);
      matOpts.emissiveIntensity = emissiveInt !== undefined ? emissiveInt : 0.45;
    }
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial(matOpts));
    plane.rotation.x = -Math.PI / 2;
    plane.position.y = yPos;
    return plane;
  }

  // Upright PlaneGeometry screen/panel decal
  function c16FrontDecal(w, h, tex, zPos, yPos, emissiveHex, emissiveInt) {
    const matOpts = { map: tex, roughness: 0.28, metalness: 0.05 };
    if (emissiveHex !== undefined) {
      matOpts.emissiveMap = tex;
      matOpts.emissive = new THREE.Color(emissiveHex);
      matOpts.emissiveIntensity = emissiveInt !== undefined ? emissiveInt : 0.45;
    }
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial(matOpts));
    plane.position.set(0, yPos || 0, zPos);
    return plane;
  }

  function c16Shadow(parent, x, y, z, sx, sz, op) {
    if (typeof addContactShadow === 'function') {
      return addContactShadow(parent, x, y, z, sx, sz, op);
    }
    const tex = c16CanvasTex(64, 64, ctx => {
      const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
      g.addColorStop(0, `rgba(0,0,0,${op !== undefined ? op : 0.42})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 64);
    });
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(sx, sz),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 1 })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }

  function c16Led(radius, colorHex, intensity) {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 8, 8),
      new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: intensity || 0.9,
        roughness: 0.2
      })
    );
    m.userData.onCol = colorHex;
    m.userData.offCol = 0x090d16;
    m.userData.onBase = colorHex;
    m.userData.offBase = 0x111827;
    return m;
  }

  // Procedural material caches
  function makeWoodTex(baseHex, grainHex, plankRows) {
    return c16CanvasTex(512, 512, (ctx, w, h) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, w, h);
      const rows = plankRows || 8;
      const rh = h / rows;
      for (let r = 0; r < rows; r++) {
        const y0 = r * rh;
        ctx.fillStyle = r % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.05)';
        ctx.fillRect(0, y0, w, rh);
        ctx.strokeStyle = grainHex;
        ctx.lineWidth = 1.2;
        for (let i = 0; i < 18; i++) {
          ctx.beginPath();
          const gy = y0 + (i + 0.5) * (rh / 18);
          ctx.moveTo(0, gy);
          ctx.bezierCurveTo(w * 0.3, gy + Math.sin(i + r) * 3, w * 0.7, gy - Math.cos(i) * 3, w, gy);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(0,0,0,0.32)';
        ctx.fillRect(0, y0, w, 2);
      }
    }, 2, 2);
  }

  function makeWoodNormal(plankRows) {
    const rows = plankRows || 8;
    return c16NormalTex(256, 256, (x, y, w, h) => {
      const rh = h / rows;
      const inRow = y % rh;
      const seam = inRow < 2 ? -0.8 : 0;
      return seam + Math.sin(y * 0.35 + Math.sin(x * 0.08) * 1.5) * 0.14;
    }, 1.8, 2, 2);
  }

  function makeConcreteTex(baseRgb, stains) {
    return c16CanvasTex(512, 512, (ctx, w, h) => {
      ctx.fillStyle = baseRgb;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 3200; i++) {
        const x = (i * 197) % w;
        const y = (i * 313) % h;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.065)';
        ctx.fillRect(x, y, (i % 4) + 1, (i % 3) + 1);
      }
      if (stains) {
        for (let s = 0; s < 10; s++) {
          const sx = (s * 113 + 40) % w, sy = (s * 179 + 60) % h, sr = 24 + (s % 4) * 14;
          const g = ctx.createRadialGradient(sx, sy, 2, sx, sy, sr);
          g.addColorStop(0, 'rgba(10,12,18,0.18)');
          g.addColorStop(1, 'rgba(10,12,18,0)');
          ctx.fillStyle = g;
          ctx.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
        }
      }
    }, 3, 3);
  }

  function makeConcreteNormal() {
    return c16NormalTex(256, 256, (x, y) => {
      return Math.sin(x * 0.31) * Math.cos(y * 0.29) * 0.18 + Math.sin((x + y) * 0.7) * 0.08;
    }, 1.5, 3, 3);
  }

  // Shared helpers reused cleanly across Cases 1-3 & 4-6
  function addDeskLegs(parent, xMin, xMax, zMin, zMax, topY, steelMat) {
    [[xMin, zMin], [xMax, zMin], [xMin, zMax], [xMax, zMax]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.020, topY, 12), steelMat);
      leg.position.set(lx, topY / 2, lz);
      leg.castShadow = true;
      leg.receiveShadow = true;
      parent.add(leg);
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.034, 0.016, 12), steelMat);
      foot.position.set(lx, 0.008, lz);
      parent.add(foot);
      c16Shadow(parent, lx, 0.002, lz, 0.14, 0.14, 0.36);
    });
  }

  function addTripodLegs(parent, rBottom, hubY, rTube, legMat) {
    const up = new THREE.Vector3(0, 1, 0);
    const hub = new THREE.Vector3(0, hubY, 0);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(rTube * 2.1, rTube * 2.4, rTube * 3.4, 12), legMat);
    collar.position.set(0, hubY, 0);
    parent.add(collar);
    for (let l = 0; l < 3; l++) {
      const a = (l / 3) * Math.PI * 2 + 0.35;
      const footPos = new THREE.Vector3(Math.sin(a) * rBottom, 0.004, Math.cos(a) * rBottom);
      const dir = hub.clone().sub(footPos);
      const len = dir.length();
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(rTube, rTube * 1.05, len, 8), legMat);
      leg.position.copy(footPos).addScaledVector(dir, 0.5);
      leg.quaternion.setFromUnitVectors(up, dir.clone().normalize());
      leg.castShadow = true;
      parent.add(leg);
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(rTube * 1.4, rTube * 1.7, 0.008, 10), legMat);
      pad.position.set(footPos.x, 0.004, footPos.z);
      parent.add(pad);
    }
  }

  // Grounded ergonomic chair builder
  function makeUpgradedChair(accentColor, pos, rotY) {
    const g = new THREE.Group();
    const darkMesh = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75 });
    const fabricMat = new THREE.MeshStandardMaterial({
      color: accentColor || 0x263244,
      roughness: 0.88,
      normalMap: c16NormalTex(128, 128, (x, y) => ((x % 4 < 2) ^ (y % 4 < 2)) ? 0.15 : -0.15, 1.4)
    });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.22 });

    // 5-star caster base resting cleanly on floor y=0
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.022, 0.28), chromeMat);
      arm.position.set(Math.sin(ang) * 0.14, 0.055, Math.cos(ang) * 0.14);
      arm.rotation.y = ang;
      arm.castShadow = true;
      g.add(arm);
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.02, 12), darkMesh);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(Math.sin(ang) * 0.26, 0.022, Math.cos(ang) * 0.26);
      g.add(wheel);
    }
    const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.36, 12), chromeMat);
    piston.position.y = 0.23;
    g.add(piston);
    const seat = new THREE.Mesh(c16BevelBox(0.48, 0.06, 0.46, 0.05, 0.012), fabricMat);
    seat.position.y = 0.39;
    seat.castShadow = true;
    seat.receiveShadow = true;
    g.add(seat);
    const spine = new THREE.Mesh(c16BevelBox(0.06, 0.34, 0.04, 0.01, 0.005), chromeMat);
    spine.position.set(0, 0.42, -0.22);
    g.add(spine);
    const back = new THREE.Mesh(c16BevelBox(0.44, 0.44, 0.05, 0.05, 0.012), fabricMat);
    back.position.set(0, 0.56, -0.22);
    back.rotation.x = -0.08;
    back.castShadow = true;
    g.add(back);
    [-0.25, 0.25].forEach(ax => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.17, 0.025), chromeMat);
      post.position.set(ax, 0.50, -0.04);
      g.add(post);
      const pad = new THREE.Mesh(c16BevelBox(0.05, 0.024, 0.22, 0.01, 0.005), darkMesh);
      pad.position.set(ax, 0.585, -0.02);
      g.add(pad);
    });
    c16Shadow(g, 0, 0.003, 0, 0.65, 0.65, 0.42);
    g.position.set(...pos);
    g.rotation.y = rotY || 0;
    return g;
  }

  // Creased angular polygonal crumpled paper sheet (NEVER smooth spheres!)
  function makeCrumpledPaperMesh(scale, withText) {
    const s = scale || 1.0;
    const geo = new THREE.IcosahedronGeometry(0.036 * s, 1);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
      const fold = 0.68 + 0.48 * Math.abs(Math.sin(vx * 77 + vy * 53 + vz * 91));
      const pinch = ((i % 3 === 0) ? 1.24 : (i % 3 === 1 ? 0.72 : 1.02));
      pos.setXYZ(i, vx * fold * pinch, vy * fold * 0.88, vz * fold * (2.0 - pinch * 0.85));
    }
    geo.computeVertexNormals();
    const tex = c16CanvasTex(128, 128, ctx => {
      ctx.fillStyle = withText ? '#f8fafc' : '#e9e4d8';
      ctx.fillRect(0, 0, 128, 128);
      ctx.strokeStyle = withText ? 'rgba(59,130,246,0.35)' : 'rgba(100,116,139,0.22)';
      ctx.lineWidth = 2;
      for (let y = 16; y < 120; y += 14) { ctx.beginPath(); ctx.moveTo(8, y); ctx.lineTo(120, y); ctx.stroke(); }
      if (withText) {
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(14, 24, 62, 6);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(14, 42, 88, 5);
        ctx.fillRect(14, 58, 72, 5);
      }
    });
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.92,
      flatShading: true
    }));
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  // Animated steam wisps (matches index.html animate() loop isSteam!)
  function addHotSteamPlume(parent, x, y, z, count) {
    const steamMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      transparent: true,
      opacity: 0.34,
      roughness: 1.0,
      depthWrite: false
    });
    const n = count || 4;
    for (let i = 0; i < n; i++) {
      const sy = y + 0.015 + i * 0.032;
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.013 + i * 0.003, 8, 8), steamMat.clone());
      p.position.set(x + Math.sin(i * 1.9) * 0.014, sy, z + Math.cos(i * 2.1) * 0.012);
      p.userData = { isSteam: true, startY: sy - 0.015 };
      parent.add(p);
    }
  }

  // Multi-part sculpted multifunction laser printer (front tray stops cleanly behind z=-0.36!)
  function makeRealisticPrinterMesh() {
    const g = new THREE.Group();
    const ivoryMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.38, metalness: 0.06 });
    const slateMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.15 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.65 });
    const paperMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.22 });

    // 4 rubber feet resting flush on table y=0..0.01
    [[-0.22, -0.17], [0.22, -0.17], [-0.22, 0.17], [0.22, 0.17]].forEach(([fx, fz]) => {
      const ft = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.010, 10), darkMat);
      ft.position.set(fx, 0.005, fz); g.add(ft);
    });
    // Main chassis body
    const base = new THREE.Mesh(c16BevelBox(0.54, 0.21, 0.42, 0.016, 0.005), ivoryMat);
    base.position.y = 0.01; base.castShadow = true; base.receiveShadow = true; g.add(base);
    // Lower paper cassette drawer
    const drawer = new THREE.Mesh(c16BevelBox(0.42, 0.075, 0.025, 0.006, 0.003), slateMat);
    drawer.position.set(0, 0.022, 0.21); g.add(drawer);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.014, 0.014), chromeMat);
    grip.position.set(0, 0.058, 0.226); g.add(grip);
    // Recessed paper output bay + angled exit tray + printed invoice stack
    const bay = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.068, 0.12), darkMat);
    bay.position.set(0, 0.155, 0.17); g.add(bay);
    const exitTray = new THREE.Mesh(c16BevelBox(0.32, 0.010, 0.14, 0.005, 0.002), slateMat);
    exitTray.position.set(0, 0.115, 0.24); exitTray.rotation.x = 0.14; g.add(exitTray);
    const outSheet = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.003, 0.15), paperMat);
    outSheet.position.set(0, 0.126, 0.23); outSheet.rotation.x = 0.14; g.add(outSheet);
    // Side ventilation grilles
    for (let v = 0; v < 4; v++) {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.012, 0.22), darkMat);
      vent.position.set(0.272, 0.075 + v * 0.026, 0); g.add(vent);
    }
    // Flatbed scanner upper deck + hinged lid + ADF paper feeder
    const scanDeck = new THREE.Mesh(c16BevelBox(0.52, 0.045, 0.40, 0.012, 0.004), slateMat);
    scanDeck.position.y = 0.22; scanDeck.castShadow = true; g.add(scanDeck);
    const scanLid = new THREE.Mesh(c16BevelBox(0.50, 0.028, 0.38, 0.012, 0.003), ivoryMat);
    scanLid.position.y = 0.265; scanLid.castShadow = true; g.add(scanLid);
    const adfTray = new THREE.Mesh(c16BevelBox(0.36, 0.032, 0.18, 0.01, 0.003), slateMat);
    adfTray.position.set(0, 0.293, -0.05); g.add(adfTray);
    const adfSheets = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.008, 0.14), paperMat);
    adfSheets.position.set(0, 0.326, -0.04); adfSheets.rotation.x = -0.18; g.add(adfSheets);
    // Tilted front LCD control panel + tactile buttons
    const ctrlPod = new THREE.Mesh(c16BevelBox(0.22, 0.055, 0.045, 0.008, 0.002), darkMat);
    ctrlPod.position.set(0.14, 0.228, 0.215); ctrlPod.rotation.x = -0.45; g.add(ctrlPod);
    const lcdTex = c16CanvasTex(160, 64, ctx => {
      ctx.fillStyle = '#041224'; ctx.fillRect(0, 0, 160, 64);
      ctx.fillStyle = '#38bdf8'; ctx.font = 'bold 14px monospace'; ctx.fillText('LASERJET PRO', 12, 22);
      ctx.fillStyle = '#4ade80'; ctx.font = '12px monospace'; ctx.fillText('JOB: INV-8842', 12, 46);
    });
    const lcd = c16FrontDecal(0.12, 0.040, lcdTex, 0.025, 0, 0xffffff, 0.55);
    lcd.position.set(0.10, 0.240, 0.236); lcd.rotation.x = -0.45; g.add(lcd);
    const led = c16Led(0.004, 0x22c55e); led.position.set(0.21, 0.245, 0.235); led.userData.isBlinkLed = true; g.add(led);
    return g;
  }

  // Realistic static botanical planter (LatheGeometry ribbed pot + saucer + normal-mapped soil & pebbles + carved ExtrudeGeometry leaves)
  function makeRealisticPlantMesh() {
    const g = new THREE.Group();
    const terraTex = makeConcreteTex('#9a4826', false);
    const terraNorm = makeConcreteNormal();
    const potMat = new THREE.MeshStandardMaterial({ map: terraTex, normalMap: terraNorm, roughness: 0.68 });
    const saucerMat = new THREE.MeshStandardMaterial({ color: 0x7c361a, roughness: 0.72 });
    const soilMat = new THREE.MeshStandardMaterial({
      color: 0x26160a,
      normalMap: c16NormalTex(128, 128, (x, y) => Math.sin(x * 0.9) * Math.cos(y * 0.9) * 0.4, 2.5),
      roughness: 0.95
    });
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x3b2f1e, roughness: 0.75 });
    const leafNorm = c16NormalTex(128, 128, (x, y) => Math.abs(x - 64) < 3 ? 0.5 : Math.sin((x + y) * 0.35) * 0.12, 1.8);
    const leafMat1 = new THREE.MeshStandardMaterial({ color: 0x166534, normalMap: leafNorm, roughness: 0.38 });
    const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x228b45, normalMap: leafNorm, roughness: 0.36 });

    // Grounded saucer
    const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.115, 0.024, 24), saucerMat);
    saucer.position.y = 0.012; saucer.receiveShadow = true; g.add(saucer);
    // LatheGeometry sculpted ribbed pot resting inside saucer
    const potPts = [
      new THREE.Vector2(0, 0.016), new THREE.Vector2(0.088, 0.016),
      new THREE.Vector2(0.115, 0.13), new THREE.Vector2(0.132, 0.23),
      new THREE.Vector2(0.144, 0.24), new THREE.Vector2(0.144, 0.265),
      new THREE.Vector2(0.124, 0.265), new THREE.Vector2(0.118, 0.225),
      new THREE.Vector2(0, 0.225)
    ];
    const pot = new THREE.Mesh(new THREE.LatheGeometry(potPts, 28), potMat);
    pot.castShadow = true; pot.receiveShadow = true; g.add(pot);

    // Static organic soil bed + small river pebbles (NEVER rotates!)
    const soil = new THREE.Mesh(new THREE.SphereGeometry(0.118, 20, 12), soilMat);
    soil.scale.set(1, 0.16, 1); soil.position.y = 0.226; soil.receiveShadow = true; g.add(soil);
    const pebMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.6 });
    [[-0.05, 0.04], [0.06, -0.03], [-0.02, -0.06], [0.04, 0.06]].forEach(([px, pz]) => {
      const peb = new THREE.Mesh(new THREE.DodecahedronGeometry(0.012, 0), pebMat);
      peb.scale.set(1.2, 0.55, 0.9); peb.position.set(px, 0.240, pz); g.add(peb);
    });

    // Teardrop botanical leaf ExtrudeGeometry
    const lShape = new THREE.Shape();
    lShape.moveTo(0, 0);
    lShape.bezierCurveTo(0.048, 0.035, 0.052, 0.105, 0, 0.165);
    lShape.bezierCurveTo(-0.052, 0.105, -0.048, 0.035, 0, 0);
    const leafGeo = new THREE.ExtrudeGeometry(lShape, { depth: 0.003, bevelEnabled: false });

    const stems = [
      { x: -0.025, z: -0.015, rz: 0.18, rx: -0.10, h: 0.25 },
      { x: 0.025, z: 0.015, rz: -0.20, rx: 0.12, h: 0.29 },
      { x: 0.0, z: -0.03, rz: 0.04, rx: -0.22, h: 0.31 },
      { x: -0.015, z: 0.03, rz: 0.14, rx: 0.20, h: 0.23 }
    ];
    stems.forEach((sd, idx) => {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.008, sd.h, 8), stemMat);
      st.position.set(sd.x, 0.22 + sd.h * 0.45, sd.z);
      st.rotation.set(sd.rx, 0, sd.rz);
      st.castShadow = true;
      g.add(st);
      for (let b = 0; b < 2; b++) {
        const lf = new THREE.Mesh(leafGeo, (idx + b) % 2 === 0 ? leafMat1 : leafMat2);
        const topY = 0.22 + sd.h * (0.68 + b * 0.22);
        lf.position.set(sd.x * 1.4, topY, sd.z * 1.4);
        lf.rotation.set(1.05 + b * 0.22, (idx * 1.55) + b * 1.2, 0);
        lf.castShadow = true;
        g.add(lf);
      }
    });
    return g;
  }

  // Grounded Closed Luxury Dress Shoe Box (world min.y === 0.000 at [1.80, 0.01, 0.20])
  function makeUpgradedShoe() {
    const g = new THREE.Group();
    const boxTex = c16CanvasTex(256, 256, ctx => {
      ctx.fillStyle = '#1e293b'; ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#d4af37'; ctx.lineWidth = 5; ctx.strokeRect(12, 12, 232, 232);
      ctx.fillStyle = '#facc15'; ctx.font = 'bold 22px sans-serif'; ctx.fillText('MILANO OXFORD', 34, 118);
      ctx.fillStyle = '#cbd5e1'; ctx.font = 'bold 14px monospace'; ctx.fillText('SIZE 43 // CALF SKIN', 34, 148);
    });
    const labelTex = c16CanvasTex(192, 96, ctx => {
      ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, 0, 192, 96);
      ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3; ctx.strokeRect(4, 4, 184, 88);
      ctx.fillStyle = '#0f172a'; ctx.font = 'bold 16px sans-serif'; ctx.fillText('MILANO OXFORD', 14, 28);
      ctx.font = 'bold 14px monospace'; ctx.fillText('EUR 43 / US 10', 14, 52);
      ctx.fillStyle = '#111827';
      for (let bx = 14; bx < 176; bx += 6) ctx.fillRect(bx, 64, (bx % 12 === 0 ? 4 : 2), 20);
    });
    const cardNorm = c16NormalTex(128, 128, (x, y) => Math.sin(x * 0.5) * Math.cos(y * 0.5) * 0.12, 1.2);
    const boxMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, normalMap: cardNorm, roughness: 0.65 });
    const lidMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, normalMap: cardNorm, roughness: 0.52 });

    // Closed rigid rectangular shoebox base resting flush on floor (local y=-0.010 -> world 0.000)
    const boxBody = new THREE.Mesh(c16BevelBox(0.28, 0.125, 0.42, 0.006, 0.002), boxMat);
    boxBody.position.set(0, -0.010, 0);
    g.add(boxBody);

    // Fitted overhanging closed shoebox lid seated squarely over the top edge
    const lid = new THREE.Mesh(c16BevelBox(0.296, 0.036, 0.436, 0.007, 0.002), lidMat);
    lid.position.set(0, 0.098, 0);
    g.add(lid);

    // Crisp gold-trimmed top brand plate & front retail size sticker
    g.add(c16TopDecal(0.26, 0.39, boxTex, 0.137));
    const frontLbl = c16FrontDecal(0.15, 0.072, labelTex, 0.214, 0.050);
    g.add(frontLbl);

    g.rotation.y = 0.12;
    c16Shadow(g, 0, -0.009, 0, 0.36, 0.50, 0.38);
    return g;
  }

  // Sleek Curved-Front Wall Split AC Unit (non-boxy)
  function makeUpgradedSplitAC() {
    const g = new THREE.Group();
    const whiteGloss = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.22, metalness: 0.08 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.18, metalness: 0.88 });
    const darkSlot = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 });

    // Contoured main chassis + tapered curved upper cowl
    const backBox = new THREE.Mesh(c16BevelBox(1.06, 0.28, 0.16, 0.03, 0.012), whiteGloss);
    backBox.position.set(0, 0, 0.08); backBox.castShadow = true; g.add(backBox);
    const frontCowl = new THREE.Mesh(c16BevelBox(1.04, 0.22, 0.10, 0.04, 0.018), whiteGloss);
    frontCowl.position.set(0, 0.055, 0.155); frontCowl.rotation.x = 0.09; g.add(frontCowl);
    const trimBar = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.014, 0.012), chromeMat);
    trimBar.position.set(0, 0.14, 0.204); g.add(trimBar);

    // Lower curved discharge vent + tilted airflow louver vane
    const ventBay = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.055, 0.06), darkSlot);
    ventBay.position.set(0, 0.032, 0.16); g.add(ventBay);
    const louver = new THREE.Mesh(c16BevelBox(0.92, 0.008, 0.042, 0.004, 0.002), chromeMat);
    louver.rotation.x = 0.38; louver.position.set(0, 0.025, 0.188); g.add(louver);

    // Top intake grille lines
    for (let s = -4; s <= 4; s++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.005, 0.09), darkSlot);
      slat.position.set(s * 0.10, 0.285, 0.09); g.add(slat);
    }
    // Digital LED display badge (71F ECO)
    const acTex = c16CanvasTex(128, 64, ctx => {
      ctx.fillStyle = '#050811'; ctx.fillRect(0, 0, 128, 64);
      ctx.fillStyle = '#38bdf8'; ctx.font = 'bold 28px monospace'; ctx.fillText('71°F', 14, 38);
      ctx.fillStyle = '#22c55e'; ctx.font = 'bold 12px monospace'; ctx.fillText('QUIET ECO', 14, 56);
    });
    const acScr = c16FrontDecal(0.11, 0.055, acTex, 0.207, 0.175, 0xffffff, 0.65);
    acScr.position.x = 0.36; g.add(acScr);
    return g;
  }

  // Sculpted PET Plastic Water Bottle (grounded min.y = 0)
  function makePlasticWaterBottle() {
    const g = new THREE.Group();
    const petMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe, transparent: true, opacity: 0.42, roughness: 0.12, metalness: 0.08
    });
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8, transparent: true, opacity: 0.55, roughness: 0.08
    });
    const capMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 });
    const pts = [
      new THREE.Vector2(0.0, 0.0), new THREE.Vector2(0.028, 0.0), new THREE.Vector2(0.032, 0.015),
      new THREE.Vector2(0.030, 0.045), new THREE.Vector2(0.032, 0.065), new THREE.Vector2(0.029, 0.085),
      new THREE.Vector2(0.032, 0.105), new THREE.Vector2(0.031, 0.138), new THREE.Vector2(0.022, 0.165),
      new THREE.Vector2(0.013, 0.185), new THREE.Vector2(0.013, 0.198)
    ];
    const shell = new THREE.Mesh(new THREE.LatheGeometry(pts, 20), petMat);
    shell.castShadow = true; g.add(shell);
    const fill = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.125, 16), waterMat);
    fill.position.y = 0.066; g.add(fill);
    const lblTex = c16CanvasTex(192, 64, ctx => {
      ctx.fillStyle = '#0369a1'; ctx.fillRect(0, 0, 192, 64);
      ctx.fillStyle = '#38bdf8'; ctx.fillRect(0, 0, 192, 12);
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 20px sans-serif'; ctx.fillText('ALPINE SPRING', 18, 42);
    });
    const lbl = new THREE.Mesh(new THREE.CylinderGeometry(0.0325, 0.0325, 0.048, 20, 1, true),
      new THREE.MeshStandardMaterial({ map: lblTex, roughness: 0.35 }));
    lbl.position.y = 0.088; g.add(lbl);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.0145, 0.0145, 0.018, 16), capMat);
    cap.position.y = 0.203; g.add(cap);
    c16Shadow(g, 0, 0.001, 0, 0.08, 0.08, 0.25);
    return g;
  }

  // Grounded Spare Cable Coils (world min.y === 0.000 at [-0.68, 0.01, 0.35])
  function makeUpgradedCableCoils() {
    const g = new THREE.Group();
    const cols = [0x0284c7, 0xeab308, 0x334155];
    for (let i = 0; i < 3; i++) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.09 - i * 0.01, 0.011, 10, 24),
        new THREE.MeshStandardMaterial({ color: cols[i], roughness: 0.48 }));
      coil.rotation.x = Math.PI / 2;
      coil.position.set(i * 0.012 - 0.01, 0.001 + i * 0.018, (i % 2) * 0.01);
      g.add(coil);
    }
    c16Shadow(g, 0, -0.008, 0, 0.26, 0.26, 0.35);
    return g;
  }

  // Open wire-mesh waste bin FILLED with creased office paper sheets!
  function makeUpgradedTrashBin(pos) {
    const g = new THREE.Group();
    const wireMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.35 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.2 });
    const bagMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.14, 0.012, 20), wireMat);
    base.position.y = 0.006; g.add(base);
    // Open-ribbed steel cage + semi-open mesh wall so crumpled paper filling inside is clearly visible!
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.14, 0.40, 20, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.45, transparent: true, opacity: 0.72, side: THREE.DoubleSide }));
    body.position.y = 0.205; body.castShadow = true; g.add(body);
    for (let r = 0; r < 12; r++) {
      const a = (r / 12) * Math.PI * 2;
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.40, 6), rimMat);
      strut.position.set(Math.sin(a) * 0.163, 0.205, Math.cos(a) * 0.163);
      strut.rotation.z = -Math.sin(a) * 0.11; strut.rotation.x = Math.cos(a) * 0.11;
      g.add(strut);
    }
    const liner = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.125, 0.16, 16), bagMat);
    liner.position.y = 0.09; g.add(liner);

    // Fill bin generously from y = 0.18 up to 0.35 with non-forensic creased paper sheets!
    for (let p = 0; p < 10; p++) {
      const sheet = makeCrumpledPaperMesh(0.95 + (p % 3) * 0.12, p % 2 === 0);
      const a = p * 2.15;
      const rad = (p % 3) * 0.042;
      sheet.position.set(Math.cos(a) * rad, 0.185 + Math.floor(p / 3) * 0.055, Math.sin(a) * rad);
      sheet.rotation.set(p * 0.8, p * 1.4, p * 0.5);
      g.add(sheet);
    }

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.01, 10, 24), rimMat);
    rim.rotation.x = Math.PI / 2; rim.position.y = 0.405; g.add(rim);
    c16Shadow(g, 0, 0.002, 0, 0.42, 0.42, 0.42);
    g.position.set(...pos);
    return g;
  }

  // Upgradable Suitcase for Case 2 (centered at x=1.18, y=0.430, z=-0.40):
  // Left pocket (local x=-0.16) holds confidential docs cleanly clear of right EVA tray (local x=+0.01..+0.23) holding hdd2 (world x=1.26 -> local x=+0.08)!
  function makeUpgradedSuitcase() {
    const group = new THREE.Group();
    const leatherTex = c16CanvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#291d14';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 1600; i++) {
        ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.09)';
        ctx.fillRect((i * 73) % w, (i * 137) % h, 2, 2);
      }
    });
    const leatherNorm = c16NormalTex(128, 128, (x, y) => Math.sin(x * 0.6) * Math.cos(y * 0.6) * 0.25, 1.8);
    const leatherMat = new THREE.MeshStandardMaterial({ map: leatherTex, normalMap: leatherNorm, roughness: 0.55, metalness: 0.12 });
    const liningMat = new THREE.MeshStandardMaterial({ color: 0x3b332c, roughness: 0.88 });
    const foamMat = new THREE.MeshStandardMaterial({ color: 0x181e29, roughness: 0.92 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.9, roughness: 0.2 });

    // Bottom shell y: 0..0.06 (62cm wide for zero internal overlap)
    const bottomShell = new THREE.Mesh(c16BevelBox(0.62, 0.06, 0.42, 0.02, 0.005), leatherMat);
    bottomShell.castShadow = true; bottomShell.receiveShadow = true;
    group.add(bottomShell);

    const innerLining = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.015, 0.38), liningMat);
    innerLining.position.set(0, 0.052, 0);
    group.add(innerLining);

    // Center stitched fabric divider wall at local x = -0.02 (world x = 1.16)
    const divider = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.026, 0.36), leatherMat);
    divider.position.set(-0.02, 0.068, 0);
    group.add(divider);

    // Right-compartment EVA foam tray (local x = +0.01 .. +0.25, top EXACTLY y = 0.075 -> world 0.505)
    // hdd2 is at world [1.26, 0.52, -0.40] = local x +0.08, width 0.088 -> completely inside right compartment!
    const foamTray = new THREE.Mesh(c16BevelBox(0.24, 0.023, 0.34, 0.012, 0.003), foamMat);
    foamTray.position.set(0.13, 0.052, 0);
    group.add(foamTray);

    // Open lid hinged at back edge
    const lidGroup = new THREE.Group();
    lidGroup.position.set(0, 0.06, -0.205);
    const lidShell = new THREE.Mesh(c16BevelBox(0.62, 0.04, 0.42, 0.02, 0.005), leatherMat);
    lidShell.position.set(0, 0, 0.205);
    lidShell.castShadow = true;
    lidGroup.add(lidShell);
    const lidLining = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.012, 0.38), liningMat);
    lidLining.position.set(0, 0.004, 0.205);
    lidGroup.add(lidLining);
    lidGroup.rotation.x = -Math.PI / 2 - 0.10;
    group.add(lidGroup);

    [-0.17, 0.17].forEach(lx => {
      const lock = new THREE.Mesh(c16BevelBox(0.040, 0.014, 0.014, 0.003, 0.002), brassMat);
      lock.position.set(lx, 0.042, 0.213);
      group.add(lock);
    });
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.009, 8, 16, Math.PI), leatherMat);
    handle.position.set(0, 0.026, 0.215);
    group.add(handle);

    // Left-compartment confidential docs at local x = -0.16 (local x -0.26..-0.06 -> 8cm+ clear of hdd2!)
    const docTex = c16CanvasTex(256, 320, ctx => {
      ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, 0, 256, 320);
      ctx.fillStyle = '#b91c1c'; ctx.fillRect(14, 14, 228, 8);
      ctx.fillStyle = '#dc2626'; ctx.font = 'bold 16px sans-serif'; ctx.fillText('CONFIDENTIAL', 18, 46);
      ctx.fillStyle = '#334155'; ctx.font = 'bold 11px sans-serif'; ctx.fillText('TITAN OFFSHORE NDA', 18, 66);
      for (let i = 0; i < 12; i++) {
        ctx.fillStyle = i % 3 === 0 ? '#334155' : '#94a3b8';
        ctx.fillRect(18, 88 + i * 16, 200 - (i % 3) * 32, 4);
      }
      ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 3; ctx.strokeRect(130, 240, 96, 34);
      ctx.fillStyle = '#dc2626'; ctx.font = 'bold 13px sans-serif'; ctx.fillText('TOP SECRET', 138, 262);
    });
    const docBase = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.008, 0.25), new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.8 }));
    docBase.position.set(-0.165, 0.063, 0.01);
    docBase.rotation.y = 0.08;
    group.add(docBase);
    const docSheet = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.004, 0.225), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 }));
    docSheet.position.set(-0.16, 0.069, -0.005);
    docSheet.rotation.y = -0.05;
    docSheet.add(c16TopDecal(0.158, 0.215, docTex, 0.005));
    group.add(docSheet);

    return group;
  }

  // ===========================================================================
  // CASES 1-3 ROOM ARCHITECTURE
  // ===========================================================================
  function buildCases1to3Room(cid) {
    if (cid === 1) {
      // CASE 1: CORPORATE INSIDER OFFICE — High-contrast oak/slate corporate space
      const oakTex = makeWoodTex('#4d301c', '#2e1a0c', 8);
      const oakNorm = makeWoodNormal(8);
      const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(6.2, 6.2),
        new THREE.MeshStandardMaterial({ map: oakTex, normalMap: oakNorm, roughness: 0.56, metalness: 0.05 })
      );
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      scene.add(floor);

      const wallTex = c16CanvasTex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#1f293b'; ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 600; i++) {
          ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.018)' : 'rgba(0,0,0,0.03)';
          ctx.fillRect((i * 53) % w, (i * 97) % h, 2, 2);
        }
      }, 4, 2);
      const wallNorm = c16NormalTex(128, 128, (x, y) => Math.sin(x * 0.4) * Math.cos(y * 0.4) * 0.1, 1.0, 4, 2);
      const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, normalMap: wallNorm, roughness: 0.85 });
      const backWall = new THREE.Mesh(new THREE.BoxGeometry(6.2, 3.6, 0.12), wallMat);
      backWall.position.set(0, 1.8, -2.56); backWall.receiveShadow = true; scene.add(backWall);

      const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.6, 6.2), wallMat);
      leftWall.position.set(-2.56, 1.8, 0); leftWall.receiveShadow = true; scene.add(leftWall);

      const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.6, 6.2), wallMat);
      rightWall.position.set(2.56, 1.8, 0); rightWall.receiveShadow = true; scene.add(rightWall);

      // Baseboards
      const baseMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });
      const bBack = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.10, 0.03), baseMat);
      bBack.position.set(0, 0.05, -2.49); scene.add(bBack);
      const bRight = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.10, 6.0), baseMat);
      bRight.position.set(2.49, 0.05, 0); scene.add(bRight);

      if (typeof createWindowWallMesh === 'function') {
        const ww = createWindowWallMesh();
        ww.position.set(0, 1.55, -2.49);
        scene.add(ww);
      }

      // Main Executive Desk (Top EXACTLY at y = 0.750)
      const walnutTex = makeWoodTex('#452714', '#261408', 5);
      const walnutNorm = makeWoodNormal(5);
      const deskMat = new THREE.MeshStandardMaterial({ map: walnutTex, normalMap: walnutNorm, roughness: 0.42, metalness: 0.06 });
      const steelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.75, roughness: 0.35 });
      const deskTop = new THREE.Mesh(c16BevelBox(2.60, 0.045, 1.40, 0.02, 0.004), deskMat);
      deskTop.position.set(0, 0.705, 0); deskTop.castShadow = true; deskTop.receiveShadow = true; scene.add(deskTop);
      addDeskLegs(scene, -1.20, 1.20, -0.60, 0.60, 0.705, steelMat);

      // Modesty panel & under-desk cable grommet
      const modesty = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.34, 0.025), deskMat);
      modesty.position.set(0, 0.52, -0.58); modesty.castShadow = true; scene.add(modesty);

      // Printer Side Table (Top EXACTLY at y = 0.740)
      const pTop = new THREE.Mesh(c16BevelBox(0.92, 0.04, 1.00, 0.015, 0.004), deskMat);
      pTop.position.set(-1.80, 0.70, -0.50); pTop.castShadow = true; pTop.receiveShadow = true; scene.add(pTop);
      addDeskLegs(scene, -2.20, -1.40, -0.94, -0.06, 0.70, steelMat);

      function registerNonForensicProp(rootObj, propName) {
        if (!rootObj) return rootObj;
        rootObj.userData = Object.assign({}, rootObj.userData, { isEvidence: false, name: propName });
        rootObj.traverse(child => {
          if (child.isMesh) {
            if (child.userData && (child.userData.isSteam || child.userData.isContactShadow)) return;
            child.userData = Object.assign({}, child.userData, { isEvidence: false, name: propName });
            if (child.material) {
              child.material = child.material.clone();
              if (child.material.color) child.userData.origHex = child.material.color.getHex();
            }
            if (typeof clickableObjects !== 'undefined' && Array.isArray(clickableObjects)) {
              clickableObjects.push(child);
            }
          }
        });
        return rootObj;
      }

      // Multi-part LaserJet MFP Printer shifted cleanly back to z=-0.68 so front stops at z=-0.38, clear of invoice at [-1.8, 0.745, -0.2]
      const printer = makeRealisticPrinterMesh();
      printer.position.set(-1.80, 0.74, -0.68);
      c16Shadow(scene, -1.80, 0.742, -0.68, 0.58, 0.46, 0.34);
      registerNonForensicProp(printer, 'LaserJet Office Printer');
      scene.add(printer);

      // Ergonomic Chair
      const officeChair1 = makeUpgradedChair(0x1e293b, [0.1, 0, 0.95], Math.PI);
      registerNonForensicProp(officeChair1, 'Office Swivel Chair');
      scene.add(officeChair1);

      // Filing Cabinet (Top cap extended cleanly to y = 1.230 so router at [2.0, 1.23, -1.2] rests dead flush!)
      const cabMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.55, roughness: 0.42 });
      const chromeMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.9, roughness: 0.2 });
      const cabBody = new THREE.Mesh(c16BevelBox(0.56, 1.205, 0.64, 0.012, 0.004), cabMat);
      cabBody.position.set(2.0, 0, -1.20); cabBody.castShadow = true; cabBody.receiveShadow = true; scene.add(cabBody);
      const cabCap = new THREE.Mesh(c16BevelBox(0.58, 0.025, 0.66, 0.012, 0.003), deskMat);
      cabCap.position.set(2.0, 1.205, -1.20); cabCap.castShadow = true; cabCap.receiveShadow = true; scene.add(cabCap);
      c16Shadow(scene, 2.0, 0.002, -1.20, 0.72, 0.80, 0.45);
      for (let d = 0; d < 4; d++) {
        const drw = new THREE.Mesh(c16BevelBox(0.50, 0.26, 0.02, 0.005, 0.003), cabMat);
        drw.position.set(2.0, 0.04 + d * 0.285, -0.875); scene.add(drw);
        const pull = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.016, 0.018), chromeMat);
        pull.position.set(2.0, 0.19 + d * 0.285, -0.86); scene.add(pull);
      }

      // Realistic Botanical Plant (static soil & veined leaves) & Filled Wire Waste Bin
      const plant = makeRealisticPlantMesh();
      plant.position.set(2.0, 0, 1.2);
      c16Shadow(scene, 2.0, 0.002, 1.2, 0.48, 0.48, 0.42);
      registerNonForensicProp(plant, 'Potted Office Plant');
      scene.add(plant);
      scene.add(makeUpgradedTrashBin([-1.8, 0, 0.8]));

      // Desk Organizer & Magnetic Paperclip Tray at [-0.7, 0.750, 0.2] (grounded flush!)
      const clipGroup = new THREE.Group();
      const clipMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 });
      const clipBox = new THREE.Mesh(c16BevelBox(0.10, 0.03, 0.10, 0.01, 0.003), clipMat);
      clipBox.position.set(-0.7, 0.750, 0.2); clipBox.castShadow = true; clipGroup.add(clipBox);
      c16Shadow(scene, -0.7, 0.751, 0.2, 0.13, 0.13, 0.26);
      const silverClip = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 });
      for (let c = 0; c < 4; c++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.002, 6, 12), silverClip);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(-0.7 + (c % 2 - 0.5) * 0.03, 0.781, 0.2 + (Math.floor(c / 2) - 0.5) * 0.03);
        clipGroup.add(ring);
      }
      registerNonForensicProp(clipGroup, 'Magnetic Paperclip Tray');
      scene.add(clipGroup);

      // Corporate Whiteboard on Left Wall
      const wbTex = c16CanvasTex(512, 280, ctx => {
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, 0, 512, 280);
        ctx.fillStyle = '#1e293b'; ctx.font = 'bold 20px sans-serif'; ctx.fillText('Q4 PROJECT TITAN — EXFIL AUDIT', 22, 38);
        ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 3;
        ctx.strokeRect(24, 60, 210, 82);
        ctx.fillStyle = '#dc2626'; ctx.font = 'bold 15px monospace';
        ctx.fillText('SERVER: 185.220.101.5', 34, 92);
        ctx.fillText('PORT: 443 / C2 TUNNEL', 34, 118);
        ctx.fillStyle = '#0284c7'; ctx.font = '15px sans-serif';
        ctx.fillText('Access Revoked: 02:14 AM', 268, 92);
        ctx.fillText('Badge #4401 Disabled', 268, 122);
      });
      const wbFrame = new THREE.Mesh(c16BevelBox(1.85, 1.05, 0.03, 0.01, 0.004), chromeMat);
      wbFrame.rotation.y = Math.PI / 2;
      wbFrame.position.set(-2.48, 1.15, -0.35);
      scene.add(wbFrame);
      const wbPlane = c16FrontDecal(1.78, 0.98, wbTex, 0.018);
      wbPlane.rotation.y = Math.PI / 2;
      wbPlane.position.set(-2.46, 1.675, -0.35);
      scene.add(wbPlane);
    } else if (cid === 2) {
      // CASE 2: EXECUTIVE HOTEL SUITE — Warm luxury herringbone parquet + velvet headboard + grounded nightstand
      const parquetTex = makeWoodTex('#5c3921', '#38200f', 10);
      const parquetNorm = makeWoodNormal(10);
      const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(6.2, 6.2),
        new THREE.MeshStandardMaterial({ map: parquetTex, normalMap: parquetNorm, roughness: 0.48, metalness: 0.06 })
      );
      floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

      const rugTex = c16CanvasTex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#242b3d'; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#9ca3af'; ctx.lineWidth = 4; ctx.strokeRect(14, 14, w - 28, h - 28);
        ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.5; ctx.strokeRect(24, 24, w - 48, h - 48);
      });
      const rugNorm = c16NormalTex(128, 128, (x, y) => ((x % 3) + (y % 3)) * 0.08, 1.2);
      const rug = new THREE.Mesh(c16BevelBox(2.90, 0.012, 2.30, 0.02, 0.003),
        new THREE.MeshStandardMaterial({ map: rugTex, normalMap: rugNorm, roughness: 0.94 }));
      rug.position.set(-0.20, 0, -0.60); rug.receiveShadow = true; scene.add(rug);

      const wallpaperTex = c16CanvasTex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#1d2436'; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = 'rgba(255,255,255,0.03)';
        for (let x = 0; x < w; x += 24) ctx.fillRect(x, 0, 2, h);
      }, 6, 2);
      const wallMat = new THREE.MeshStandardMaterial({ map: wallpaperTex, roughness: 0.85 });
      const backWall = new THREE.Mesh(new THREE.BoxGeometry(6.2, 3.6, 0.12), wallMat);
      backWall.position.set(0, 1.8, -2.56); backWall.receiveShadow = true; scene.add(backWall);
      const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.6, 6.2), wallMat);
      leftWall.position.set(-2.56, 1.8, 0); leftWall.receiveShadow = true; scene.add(leftWall);
      const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.6, 6.2), wallMat);
      rightWall.position.set(2.56, 1.8, 0); rightWall.receiveShadow = true; scene.add(rightWall);

      // Bed frame & mattress & Duvet top cleanly at y = 0.518 so envelope [0.25, 0.53, -0.70] and notebook2 [-0.35, 0.53, -1.20] rest dead flush!
      const walTex = makeWoodTex('#3e2313', '#231107', 4);
      const walMat = new THREE.MeshStandardMaterial({ map: walTex, normalMap: makeWoodNormal(4), roughness: 0.45 });
      const bedBase = new THREE.Mesh(c16BevelBox(1.56, 0.28, 2.02, 0.03, 0.008), walMat);
      bedBase.position.set(0, 0, -1.46); bedBase.castShadow = true; bedBase.receiveShadow = true; scene.add(bedBase);
      c16Shadow(scene, 0, 0.013, -1.46, 1.72, 2.16, 0.46);

      const mattressMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.82 });
      const mattress = new THREE.Mesh(c16BevelBox(1.48, 0.18, 1.94, 0.04, 0.01), mattressMat);
      mattress.position.set(0, 0.28, -1.46); mattress.castShadow = true; mattress.receiveShadow = true; scene.add(mattress);

      const duvetTex = c16CanvasTex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#334155'; ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 900; i++) {
          ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.020)' : 'rgba(15,23,42,0.045)';
          ctx.fillRect((i * 53) % w, (i * 89) % h, 2, 2);
        }
      });
      const sheetNorm = c16NormalTex(128, 128, (x, y) => (Math.sin(x * 1.9) * Math.sin(y * 1.9)) * 0.035, 1.0);
      const duvetMat = new THREE.MeshStandardMaterial({ map: duvetTex, normalMap: sheetNorm, roughness: 0.90 });
      const duvet = new THREE.Mesh(c16BevelBox(1.46, 0.058, 1.38, 0.04, 0.012), duvetMat);
      // Positioned from y=0.460 to y=0.518, covering z = -1.78 .. -0.40 (supports envelope, notebook2, AND tv_remote flush!)
      duvet.position.set(0, 0.460, -1.09); duvet.castShadow = true; duvet.receiveShadow = true; scene.add(duvet);

      // Draped duvet side overhangs wrapping mattress edges + folded cream top sheet cuff
      const sheetMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, normalMap: sheetNorm, roughness: 0.88 });
      [-0.735, 0.735].forEach(dx => {
        const drape = new THREE.Mesh(c16BevelBox(0.035, 0.16, 1.36, 0.015, 0.008), duvetMat);
        drape.position.set(dx, 0.34, -1.09); scene.add(drape);
      });
      const sheetCuff = new THREE.Mesh(c16BevelBox(1.48, 0.022, 0.16, 0.02, 0.008), sheetMat);
      sheetCuff.position.set(0, 0.502, -1.72); sheetCuff.receiveShadow = true; scene.add(sheetCuff);

      // Padded Tufted Headboard & realistic layered pillows
      const hbMat = new THREE.MeshStandardMaterial({ color: 0x2a1810, roughness: 0.78 });
      const hb = new THREE.Mesh(c16BevelBox(1.66, 1.18, 0.12, 0.03, 0.01), hbMat);
      hb.position.set(0, 0, -2.44); hb.castShadow = true; scene.add(hb);

      const makeRealisticPillow = (w, h, d, col, pipingCol) => {
        const pg = new THREE.Group();
        const pMat = new THREE.MeshStandardMaterial({ color: col, normalMap: sheetNorm, roughness: 0.82 });
        const pipeMat = new THREE.MeshStandardMaterial({ color: pipingCol, roughness: 0.65 });
        const body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 22, 14), pMat);
        body.scale.set(w, h, d);
        pg.add(body);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.018, 8, 28), pipeMat);
        rim.rotation.x = Math.PI / 2;
        rim.scale.set(w, d, 0.45);
        pg.add(rim);
        return pg;
      };
      const sham1 = makeRealisticPillow(0.56, 0.15, 0.34, 0x334155, 0x94a3b8);
      sham1.position.set(-0.37, 0.56, -2.20); sham1.rotation.x = 0.55; scene.add(sham1);
      const sham2 = makeRealisticPillow(0.56, 0.15, 0.34, 0x334155, 0x94a3b8);
      sham2.position.set(0.37, 0.56, -2.20); sham2.rotation.x = 0.55; scene.add(sham2);
      const pil1 = makeRealisticPillow(0.52, 0.14, 0.32, 0xf8fafc, 0xcbd5e1);
      pil1.position.set(-0.37, 0.53, -1.96); pil1.rotation.x = 0.18; pil1.rotation.y = 0.04; scene.add(pil1);
      const pil2 = makeRealisticPillow(0.52, 0.14, 0.32, 0xf8fafc, 0xcbd5e1);
      pil2.position.set(0.37, 0.53, -1.96); pil2.rotation.x = 0.18; pil2.rotation.y = -0.04; scene.add(pil2);

      // Enlarged Marble-Top Walnut Nightstand (x: 0.80..1.36, z: -1.66..-1.18, top EXACTLY at y = 0.490)
      const nsMat = walMat;
      const marbleTex = makeConcreteTex('#d1d5db', false);
      const nsBody = new THREE.Mesh(c16BevelBox(0.54, 0.465, 0.46, 0.015, 0.005), nsMat);
      nsBody.position.set(1.08, 0, -1.42); nsBody.castShadow = true; nsBody.receiveShadow = true; scene.add(nsBody);
      const nsTop = new THREE.Mesh(c16BevelBox(0.56, 0.025, 0.48, 0.015, 0.004),
        new THREE.MeshStandardMaterial({ map: marbleTex, roughness: 0.22, metalness: 0.05 }));
      nsTop.position.set(1.08, 0.465, -1.42); nsTop.castShadow = true; nsTop.receiveShadow = true; scene.add(nsTop);
      c16Shadow(scene, 1.08, 0.013, -1.42, 0.64, 0.56, 0.4);
      const brassPull = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.9, roughness: 0.2 });
      const npull = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.014, 0.016), brassPull);
      npull.position.set(1.08, 0.34, -1.185); scene.add(npull);

      // Bedside Lamp on Nightstand (safely tucked at back right corner (1.28, 0.490, -1.58) clear of badge2/burnerphone/hotel_keys!)
      const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.072, 0.03, 16), brassPull);
      lampBase.position.set(1.28, 0.505, -1.58); scene.add(lampBase);
      const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.24, 12), brassPull);
      lampStem.position.set(1.28, 0.64, -1.58); scene.add(lampStem);
      const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.13, 0.16, 18),
        new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfbbf24, emissiveIntensity: 0.42, roughness: 0.7 }));
      lampShade.position.set(1.28, 0.80, -1.58); scene.add(lampShade);
      const lpt = new THREE.PointLight(0xffd599, 0.55, 3.8);
      lpt.position.set(1.28, 0.82, -1.58); scene.add(lpt);

      // Hotel Writing Desk (x: -2.35..-0.75, z: 0.05..0.95, top EXACTLY at y = 0.760)
      const steelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.35 });
      const hDesk = new THREE.Mesh(c16BevelBox(1.62, 0.045, 0.92, 0.02, 0.005), walMat);
      hDesk.position.set(-1.55, 0.715, 0.50); hDesk.castShadow = true; hDesk.receiveShadow = true; scene.add(hDesk);
      addDeskLegs(scene, -2.28, -0.82, 0.10, 0.90, 0.715, steelMat);
      scene.add(makeUpgradedChair(0x475569, [-1.50, 0, 1.32], Math.PI));

      // Plastic Water Bottle near Glass of Water ([-2.05, 0.76, 0.75])
      const waterBottle = makePlasticWaterBottle();
      waterBottle.position.set(-2.22, 0.760, 0.62);
      scene.add(waterBottle);

      // Folding Hotel Luggage Rack Table supporting open suitcase (no overlap between docs & hdd2!)
      const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.88, roughness: 0.18 });
      const strapMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.82 });
      const rackGrp = new THREE.Group();
      rackGrp.position.set(1.18, 0, -0.40);
      [[-0.31, -0.19], [0.31, -0.19], [-0.31, 0.19], [0.31, 0.19]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.422, 10), chromeMat);
        leg.position.set(lx, 0.211, lz); leg.castShadow = true; rackGrp.add(leg);
      });
      // X-cross brace bars & top rails at y = 0.422..0.430
      [-0.31, 0.31].forEach(rx => {
        const topRail = new THREE.Mesh(c16BevelBox(0.024, 0.016, 0.44, 0.006, 0.002), walMat);
        topRail.position.set(rx, 0.414, 0); rackGrp.add(topRail);
        const cross1 = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.50, 8), chromeMat);
        cross1.rotation.x = 0.78; cross1.position.set(rx, 0.22, 0); rackGrp.add(cross1);
        const cross2 = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.50, 8), chromeMat);
        cross2.rotation.x = -0.78; cross2.position.set(rx, 0.22, 0); rackGrp.add(cross2);
      });
      [-0.14, -0.05, 0.05, 0.14].forEach(sz => {
        const strap = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.006, 0.042), strapMat);
        strap.position.set(0, 0.427, sz); rackGrp.add(strap);
      });
      c16Shadow(rackGrp, 0, 0.002, 0, 0.72, 0.52, 0.38);
      scene.add(rackGrp);

      const sc = makeUpgradedSuitcase();
      sc.position.set(1.18, 0.430, -0.40);
      scene.add(sc);

      // Wall TV & Sleek Curved Split AC & Artwork & Wire Bin
      const tvFrame = new THREE.Mesh(c16BevelBox(1.42, 0.80, 0.04, 0.01, 0.004), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 }));
      tvFrame.rotation.y = -Math.PI / 2; tvFrame.position.set(2.47, 1.25, -0.2); scene.add(tvFrame);
      const tvScrTex = c16CanvasTex(256, 144, ctx => {
        ctx.fillStyle = '#090e1a'; ctx.fillRect(0, 0, 256, 144);
        ctx.fillStyle = '#fbbf24'; ctx.font = 'bold 15px sans-serif'; ctx.fillText('GRAND EXECUTIVE SUITE 304', 20, 42);
        ctx.fillStyle = '#38bdf8'; ctx.font = '12px monospace'; ctx.fillText('HOTEL WI-FI: OPEN // VPN ACTIVE', 20, 74);
        ctx.fillStyle = '#94a3b8'; ctx.fillText('CHECKOUT: 11:00 AM', 20, 100);
      });
      const tvScr = c16FrontDecal(1.34, 0.72, tvScrTex, 0.023, 0, 0xffffff, 0.25);
      tvScr.rotation.y = -Math.PI / 2; tvScr.position.set(2.445, 1.65, -0.2); scene.add(tvScr);

      const ac = makeUpgradedSplitAC(); ac.position.set(0, 2.52, -2.50); scene.add(ac);
      if (typeof createPictureFrameMesh === 'function') {
        const wp = createPictureFrameMesh(); wp.position.set(0, 1.65, -2.49); scene.add(wp);
      }
      scene.add(makeUpgradedTrashBin([-2.0, 0, 1.2]));
    } else {
      // CASE 3: RANSOMWARE — ORIGINAL SOC SERVER ROOM (10 open racks, trunking, smoke detector, toolcase, RGB keyboard & mouse)
      const floor3Tex = (typeof createRaisedServerFloorTexture === 'function')
        ? createRaisedServerFloorTexture()
        : c16CanvasTex(512, 512, (ctx, w, h) => {
            ctx.fillStyle = '#1e2430'; ctx.fillRect(0, 0, w, h);
            ctx.strokeStyle = '#0f131c'; ctx.lineWidth = 6;
            ctx.strokeRect(0, 0, w, h); ctx.strokeRect(256, 0, 256, 512); ctx.strokeRect(0, 256, 512, 256);
            ctx.fillStyle = '#0b0f17';
            for (let gx = 32; gx < 224; gx += 16) for (let gy = 32; gy < 224; gy += 16) ctx.fillRect(gx, gy, 8, 8);
          }, 8, 8);
      const floor3 = new THREE.Mesh(
        new THREE.PlaneGeometry(12, 12),
        new THREE.MeshStandardMaterial({ map: floor3Tex, metalness: 0.3, roughness: 0.4 })
      );
      floor3.rotation.x = -Math.PI / 2; floor3.receiveShadow = true; scene.add(floor3);

      // Dark acoustic server room walls
      const wm3 = new THREE.MeshStandardMaterial({ color: 0x0a0d14, roughness: 0.85 });
      const bw3 = new THREE.Mesh(new THREE.PlaneGeometry(12, 6), wm3);
      bw3.position.set(0, 3, -4.0); scene.add(bw3);
      const lw3 = new THREE.Mesh(new THREE.PlaneGeometry(12, 6), wm3);
      lw3.rotation.y = Math.PI / 2; lw3.position.set(-4.0, 3, 0); scene.add(lw3);
      const rw3 = new THREE.Mesh(new THREE.PlaneGeometry(12, 6), wm3);
      rw3.rotation.y = -Math.PI / 2; rw3.position.set(4.0, 3, 0); scene.add(rw3);

      // Wall Smoke & Dust Detector
      if (typeof createSmokeDetectorMesh === 'function') {
        const smokeDet = createSmokeDetectorMesh();
        smokeDet.position.set(0, 2.85, -3.95); scene.add(smokeDet);
      }

      // Floor cable trunking (-0.94 clears Spare Cable Coils at [-0.68, 0.01, 0.35]!)
      const trMat = new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.8 });
      [-2.2, -0.94, 0.8, 2.2].forEach(tx => {
        const tr = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 8), trMat);
        tr.position.set(tx, 0.01, 0); scene.add(tr);
      });

      // 10 Open-Frame Server Racks (4 Back Wall, 3 Left Wall, 3 Right Wall)
      const rPostMat = new THREE.MeshStandardMaterial({ color: 0x1e222b, metalness: 0.85, roughness: 0.15 });
      const rShelfMat = new THREE.MeshStandardMaterial({ color: 0x141820, metalness: 0.6, roughness: 0.3 });
      const bladeMat3 = new THREE.MeshStandardMaterial({ color: 0x11151c, metalness: 0.5, roughness: 0.4 });
      const rW = 0.56, rD = 0.52, rH = 2.0;
      const stdShelves = [0.30, 0.70, 1.10, 1.50];

      function buildOpenRack(rx, rz, rotY, shelfList) {
        const rackGroup = new THREE.Group();
        [[-rW / 2, -rD / 2], [rW / 2, -rD / 2], [-rW / 2, rD / 2], [rW / 2, rD / 2]].forEach(([cx, cz]) => {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.04, rH, 0.04), rPostMat);
          post.position.set(cx, rH / 2, cz); post.castShadow = true; rackGroup.add(post);
        });
        const topP = new THREE.Mesh(new THREE.BoxGeometry(rW, 0.025, rD), rPostMat);
        topP.position.set(0, rH - 0.0125, 0); rackGroup.add(topP);
        const botP = new THREE.Mesh(new THREE.BoxGeometry(rW, 0.025, rD), rPostMat);
        botP.position.set(0, 0.0125, 0); rackGroup.add(botP);
        shelfList.forEach(sy => {
          const shelf = new THREE.Mesh(new THREE.BoxGeometry(rW - 0.06, 0.025, rD - 0.06), rShelfMat);
          shelf.position.set(0, sy, 0); shelf.receiveShadow = true; rackGroup.add(shelf);
        });
        rackGroup.position.set(rx, 0, rz);
        rackGroup.rotation.y = rotY;
        scene.add(rackGroup);
      }

      const racksData = [
        { x: -2.7, z: -2.50, rot: 0 },
        { x: -0.9, z: -2.50, rot: 0 }, // Rack 2 (Switch, NAS, Firewall, USB)
        { x:  0.9, z: -2.50, rot: 0 }, // Rack 3 (Backup Drive, Tape Case)
        { x:  2.7, z: -2.50, rot: 0 },
        { x: -3.5, z: -1.80, rot: Math.PI / 2 },
        { x: -3.5, z: -0.60, rot: Math.PI / 2 },
        { x: -3.5, z:  0.60, rot: Math.PI / 2 },
        { x:  3.5, z: -1.80, rot: -Math.PI / 2 },
        { x:  3.5, z: -0.60, rot: -Math.PI / 2 },
        { x:  3.5, z:  0.60, rot: -Math.PI / 2 }
      ];

      racksData.forEach((r, rIdx) => {
        const sList = stdShelves;
        buildOpenRack(r.x, r.z, r.rot, sList);
        sList.forEach((sy, sIdx) => {
          if ((rIdx === 1 && (sIdx === 0 || sIdx === 1 || sIdx === 2)) || (rIdx === 2 && (sIdx === 0 || sIdx === 2))) return;
          const db = new THREE.Mesh(new THREE.BoxGeometry(rW - 0.10, 0.16, rD - 0.10), bladeMat3);
          db.position.set(r.x, sy + 0.0125 + 0.08, r.z);
          db.rotation.y = r.rot; db.castShadow = true; scene.add(db);
          const ledCols3 = [0x50fa7b, 0x50fa7b, 0xffa500, 0x38bdf8, 0xff4444];
          for (let li = 0; li < 5; li++) {
            const lc = ledCols3[(li + rIdx) % ledCols3.length];
            const ll = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8),
              new THREE.MeshStandardMaterial({ color: lc, emissive: lc, emissiveIntensity: 1.5, roughness: 0.2 }));
            const lx = -0.16 + li * 0.08;
            const lz = (rD - 0.10) / 2 + 0.008;
            const worldX = r.x + lx * Math.cos(r.rot) + lz * Math.sin(r.rot);
            const worldZ = r.z - lx * Math.sin(r.rot) + lz * Math.cos(r.rot);
            ll.position.set(worldX, sy + 0.0125 + 0.10, worldZ);
            ll.userData = { isServerLed: true, ledPhase: li * 130 + rIdx * 95, ledSpeed: 130 + (li % 3) * 65, onColor: lc, offColor: 0x051008 };
            scene.add(ll);
          }
        });
      });

      // Orange Tool Box tucked neatly against base of Rack 2
      if (typeof createToolCaseMesh === 'function') {
        const toolCase = createToolCaseMesh();
        toolCase.position.set(-1.45, 0, -2.35); scene.add(toolCase);
      }

      // SOC ANALYST DESK (left side, top EXACTLY at y = 0.755 for phish/btc/crypto/malware/lockedpc/coffee_mug)
      const socDkMat = new THREE.MeshStandardMaterial({ color: 0x1e2230, roughness: 0.48 });
      const socLgMat = new THREE.MeshStandardMaterial({ color: 0x555555, metalness: 0.72 });
      const socDesk = new THREE.Mesh(new THREE.BoxGeometry(1.80, 0.04, 0.74), socDkMat);
      socDesk.position.set(-1.60, 0.735, 0.25);
      socDesk.castShadow = true; socDesk.receiveShadow = true; scene.add(socDesk);
      [[-2.45, 0.59], [-0.75, 0.59], [-2.45, -0.09], [-0.75, -0.09]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.715, 0.05), socLgMat);
        leg.position.set(lx, 0.3575, lz); scene.add(leg);
      });

      if (typeof createMechanicalKeyboardMesh === 'function') {
        const socKb = createMechanicalKeyboardMesh();
        socKb.position.set(-1.55, 0.755, 0.38); scene.add(socKb);
      }
      if (typeof createErgonomicMouseMesh === 'function') {
        const socMs = createErgonomicMouseMesh();
        socMs.scale.set(0.75, 1, 0.85);
        socMs.position.set(-0.83, 0.755, 0.38); scene.add(socMs);
      }
      scene.add(makeUpgradedChair(0x0f172a, [-1.55, 0, 0.90], Math.PI));

      // Lighting (including dedicated front key light for Rack 2 hardware)
      const redL = new THREE.PointLight(0xff1100, 0.5, 6.0);
      redL.position.set(0, 2.8, -1.0); scene.add(redL);
      const blueL = new THREE.PointLight(0x0022ff, 0.3, 8.0);
      blueL.position.set(0.6, 2.0, -1.8); scene.add(blueL);
      const deskL = new THREE.PointLight(0x8888ff, 0.7, 4.0);
      deskL.position.set(-1.6, 1.8, 0.25); scene.add(deskL);
      const rackL = new THREE.PointLight(0xe0f2fe, 1.25, 3.8);
      rackL.position.set(-0.90, 1.35, -1.65); scene.add(rackL);
    }
    if (cid === 1 || cid === 2) {
      if (typeof createHangingCeilingLampMesh === 'function') {
        const cl = createHangingCeilingLampMesh();
        scene.add(cl);
      }
    }
  }

  // ===========================================================================
  // CASES 1-3 EVIDENCE OBJECTS (Grounded flush + zero overlaps!)
  // ===========================================================================
  function buildCases1to3Evidence(evidenceItems) {
    evidenceItems.forEach(ev => {
      const group = new THREE.Group();
      group.userData = { isEvidence: true, id: ev.id, name: ev.name, desc: ev.desc };

      if (ev.id === 'usb' || ev.id === 'redusb') {
        const isRed = ev.id === 'redusb';
        const yOff = isRed ? -0.0175 : -0.010;
        const bodyMat = new THREE.MeshStandardMaterial({
          color: isRed ? 0xb91c1c : 0x1e293b,
          roughness: 0.35,
          metalness: isRed ? 0.35 : 0.25
        });
        const plugMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.9, roughness: 0.2 });
        const body = new THREE.Mesh(c16BevelBox(0.022, 0.012, 0.056, 0.004, 0.002), bodyMat);
        body.position.set(0, yOff, -0.008);
        group.add(body);
        const plug = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.007, 0.020), plugMat);
        plug.position.set(0, yOff + 0.006, 0.028);
        group.add(plug);
        const lbl = c16CanvasTex(128, 64, ctx => {
          ctx.fillStyle = isRed ? '#7f1d1d' : '#0f172a'; ctx.fillRect(0, 0, 128, 64);
          ctx.fillStyle = isRed ? '#fca5a5' : '#38bdf8'; ctx.font = 'bold 16px monospace';
          ctx.fillText(isRed ? 'PAYLOAD' : 'REV_SH', 14, 38);
        });
        const usbDecal = c16TopDecal(0.018, 0.044, lbl, yOff + 0.014);
        usbDecal.position.z = -0.008;
        group.add(usbDecal);
        const led = c16Led(0.003, isRed ? 0xff4444 : 0x38bdf8);
        led.position.set(0, yOff + 0.014, -0.032);
        led.userData.isBlinkLed = true;
        group.add(led);
      } else if (ev.id === 'sticky' || ev.id === 'stickyhotel') {
        const isHot = ev.id === 'stickyhotel';
        const padMat = new THREE.MeshStandardMaterial({ color: isHot ? 0xfbbf24 : 0xfef08a, roughness: 0.9 });
        const noteTex = c16CanvasTex(192, 192, ctx => {
          ctx.fillStyle = isHot ? '#fde047' : '#fef08a'; ctx.fillRect(0, 0, 192, 192);
          ctx.fillStyle = 'rgba(0,0,0,0.08)'; ctx.fillRect(0, 0, 192, 22);
          ctx.fillStyle = '#0f172a'; ctx.font = 'bold 18px monospace';
          if (isHot) {
            ctx.fillText('OFFSHORE IP:', 14, 58);
            ctx.fillStyle = '#b91c1c'; ctx.fillText('185.220.101.5', 14, 90);
            ctx.fillStyle = '#0f172a'; ctx.fillText('KEY: Titan#99', 14, 126);
          } else {
            ctx.fillText('ADMIN LOGIN:', 14, 58);
            ctx.fillStyle = '#b91c1c'; ctx.fillText('usr: j.vance', 14, 92);
            ctx.fillStyle = '#0f172a'; ctx.fillText('pw: Hunter26!', 14, 128);
          }
        });
        const stack = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.006, 0.11), padMat);
        stack.position.y = 0.002;
        group.add(stack);
        group.add(c16TopDecal(0.106, 0.106, noteTex, 0.0055));
      } else if (ev.id === 'phone' || ev.id === 'burnerphone') {
        const isBurn = ev.id === 'burnerphone';
        const baseOffset = isBurn ? 0.0 : -0.006; // rests flush on 0.490 nightstand or 0.750 desk
        const chassis = new THREE.Mesh(
          c16BevelBox(0.076, 0.010, 0.152, 0.012, 0.002),
          new THREE.MeshStandardMaterial({ color: isBurn ? 0x1e293b : 0x334155, metalness: 0.75, roughness: 0.25 })
        );
        chassis.position.y = baseOffset;
        group.add(chassis);
        const scrTex = c16CanvasTex(192, 360, ctx => {
          ctx.fillStyle = '#020617'; ctx.fillRect(0, 0, 192, 360);
          ctx.fillStyle = isBurn ? '#1d4ed8' : '#0f172a'; ctx.fillRect(10, 18, 172, 48);
          ctx.fillStyle = '#ffffff'; ctx.font = 'bold 26px sans-serif'; ctx.fillText('02:14', 52, 54);
          ctx.fillStyle = '#1e293b'; ctx.fillRect(12, 92, 168, 108);
          ctx.fillStyle = isBurn ? '#38bdf8' : '#f87171'; ctx.font = 'bold 14px sans-serif';
          ctx.fillText(isBurn ? 'SIGNAL [1 MISSED]' : 'WHATSAPP ALERT', 20, 118);
          ctx.fillStyle = '#e2e8f0'; ctx.font = '13px monospace';
          ctx.fillText(isBurn ? 'Wire confirmed.' : 'Dump ready. Run', 20, 148);
          ctx.fillText(isBurn ? 'Leave drive.' : 'exfil script now.', 20, 170);
        });
        group.add(c16TopDecal(0.068, 0.140, scrTex, baseOffset + 0.011, 0xffffff, 0.48));
      } else if (ev.id === 'envelope') {
        // Sculpted Manila Cash Envelope with open flap + visible fanned $100 bills sticking out
        const yOff = -0.012; // rests flush on duvet y=0.518
        const kraftTex = c16CanvasTex(256, 160, (ctx, cw, ch) => {
          ctx.fillStyle = '#d6b482'; ctx.fillRect(0, 0, cw, ch);
          for (let i = 0; i < 600; i++) {
            ctx.fillStyle = i % 2 ? 'rgba(90,55,20,0.06)' : 'rgba(255,255,255,0.05)';
            ctx.fillRect((i * 53) % cw, (i * 97) % ch, 2, 2);
          }
          ctx.strokeStyle = '#92400e'; ctx.lineWidth = 3; ctx.strokeRect(10, 10, cw - 20, ch - 20);
          ctx.fillStyle = '#b91c1c'; ctx.font = 'bold 20px sans-serif'; ctx.fillText('CONFIDENTIAL', 22, 48);
          ctx.fillStyle = '#166534'; ctx.font = 'bold 24px monospace'; ctx.fillText('$15,000', 22, 88);
          ctx.fillStyle = '#451a03'; ctx.font = 'bold 13px monospace'; ctx.fillText('CASH PAYOFF // SECURE', 22, 118);
        });
        const kraftNorm = c16NormalTex(128, 128, (x, y) => Math.sin(x * 0.5) * 0.15, 1.4);
        const kraftMat = new THREE.MeshStandardMaterial({ color: 0xcba672, normalMap: kraftNorm, roughness: 0.85 });
        const envBody = new THREE.Mesh(c16BevelBox(0.21, 0.014, 0.125, 0.004, 0.002), kraftMat);
        envBody.position.set(-0.015, yOff, 0);
        group.add(envBody);
        const envTop = c16TopDecal(0.20, 0.118, kraftTex, yOff + 0.017);
        envTop.position.x = -0.015;
        group.add(envTop);

        // Open right triangular tuck flap + dark slit
        const slit = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.008, 0.106), new THREE.MeshStandardMaterial({ color: 0x3b2412 }));
        slit.position.set(0.088, yOff + 0.011, 0);
        group.add(slit);
        const flapShape = new THREE.Shape();
        flapShape.moveTo(0, -0.056); flapShape.lineTo(0.048, 0); flapShape.lineTo(0, 0.056); flapShape.closePath();
        const flapGeo = new THREE.ExtrudeGeometry(flapShape, { depth: 0.003, bevelEnabled: false });
        flapGeo.rotateX(-Math.PI / 2);
        const flap = new THREE.Mesh(flapGeo, kraftMat);
        flap.position.set(0.090, yOff + 0.015, 0); flap.rotation.z = -0.22;
        group.add(flap);

        // Fan of 4 crisp green $100 bills sticking visibly out from envelope opening
        const billTex = c16CanvasTex(192, 96, ctx => {
          ctx.fillStyle = '#d9f0d8'; ctx.fillRect(0, 0, 192, 96);
          ctx.strokeStyle = '#166534'; ctx.lineWidth = 4; ctx.strokeRect(5, 5, 182, 86);
          ctx.fillStyle = '#15803d'; ctx.beginPath(); ctx.arc(96, 48, 22, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#dcfce7'; ctx.font = 'bold 20px monospace'; ctx.fillText('$100', 14, 30);
          ctx.fillText('100', 140, 78);
        });
        for (let b = 0; b < 4; b++) {
          const bill = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.0022, 0.068),
            new THREE.MeshStandardMaterial({ map: billTex, roughness: 0.65 }));
          bill.position.set(0.072 + b * 0.008, yOff + 0.007 + b * 0.0028, -0.012 + b * 0.009);
          bill.rotation.y = -0.14 + b * 0.09;
          group.add(bill);
        }
      } else if (ev.id === 'invoice' || ev.id === 'phish' || ev.id === 'btc') {
        const isPhish = ev.id === 'phish';
        const isBtc = ev.id === 'btc';
        const yOff = -0.005;
        const w = 0.18, d = 0.24;
        const tex = c16CanvasTex(256, 320, (ctx, cw, ch) => {
          ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, 0, cw, ch);
          if (isPhish) {
            ctx.fillStyle = '#1d4ed8'; ctx.fillRect(14, 14, cw - 28, 12);
            ctx.fillStyle = '#0f172a'; ctx.font = 'bold 16px sans-serif'; ctx.fillText('CONFIDENTIAL EMAIL', 16, 48);
            ctx.fillStyle = '#dc2626'; ctx.font = 'bold 13px monospace'; ctx.fillText('FROM: ceo@corp-spoof.co', 16, 76);
            for (let l = 0; l < 11; l++) { ctx.fillStyle = '#64748b'; ctx.fillRect(16, 98 + l * 18, 210 - (l % 3) * 28, 5); }
          } else if (isBtc) {
            ctx.fillStyle = '#b91c1c'; ctx.fillRect(14, 14, cw - 28, 22);
            ctx.fillStyle = '#ffffff'; ctx.font = 'bold 14px monospace'; ctx.fillText('LOCKBIT 3.0 RANSOM', 24, 30);
            ctx.fillStyle = '#0f172a'; ctx.font = 'bold 14px monospace'; ctx.fillText('PAY 4.5 BTC NOW', 24, 62);
            ctx.fillStyle = '#111827';
            for (let qx = 0; qx < 6; qx++) for (let qy = 0; qy < 6; qy++) {
              if ((qx + qy) % 2 === 0 || qx === 0) ctx.fillRect(68 + qx * 16, 94 + qy * 16, 14, 14);
            }
          } else {
            ctx.fillStyle = '#0f172a'; ctx.fillRect(14, 14, cw - 28, 14);
            ctx.fillStyle = '#1e293b'; ctx.font = 'bold 18px sans-serif'; ctx.fillText('INVOICE #8842', 18, 54);
            ctx.fillStyle = '#334155'; ctx.font = 'bold 15px monospace'; ctx.fillText('AMT: $48,500.00', 18, 86);
            ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 3; ctx.strokeRect(110, 236, 118, 38);
            ctx.fillStyle = '#dc2626'; ctx.font = 'bold 16px sans-serif'; ctx.fillText('FORGED PO', 120, 260);
          }
        });
        const stack = new THREE.Mesh(new THREE.BoxGeometry(w, 0.008, d),
          new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.9 }));
        stack.position.y = yOff + 0.004;
        group.add(stack);
        group.add(c16TopDecal(w - 0.006, d - 0.006, tex, yOff + 0.009));
      } else if (ev.id === 'hdd' || ev.id === 'hdd2' || ev.id === 'backup') {
        const isBackup = ev.id === 'backup';
        const yOff = isBackup ? -0.0075 : -0.015; // hdd(0.765->0.750), hdd2(0.520->0.505 suitcase tray), backup(0.320->0.3125 shelf)
        const metalNorm = c16NormalTex(128, 128, (x, y) => Math.sin(x * 0.45) * 0.12, 1.5);
        const body = new THREE.Mesh(
          c16BevelBox(0.088, 0.022, 0.126, 0.008, 0.003),
          new THREE.MeshStandardMaterial({ color: isBackup ? 0x1e293b : 0x0f172a, normalMap: metalNorm, metalness: 0.65, roughness: 0.35 })
        );
        body.position.y = yOff;
        group.add(body);
        if (isBackup) {
          const bumper = new THREE.Mesh(c16BevelBox(0.094, 0.010, 0.132, 0.008, 0.002),
            new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.7 }));
          bumper.position.y = yOff + 0.006;
          group.add(bumper);
        }
        const lblTex = c16CanvasTex(128, 160, ctx => {
          ctx.fillStyle = isBackup ? '#0284c7' : '#334155'; ctx.fillRect(0, 0, 128, 160);
          ctx.fillStyle = '#ffffff'; ctx.font = 'bold 16px sans-serif';
          ctx.fillText(isBackup ? 'BACKUP SSD' : '2TB VAULT', 12, 48);
          ctx.fillStyle = '#cbd5e1'; ctx.font = '12px monospace';
          ctx.fillText('AES-256 XTS', 12, 82);
        });
        group.add(c16TopDecal(0.068, 0.092, lblTex, yOff + 0.023));
        const led = c16Led(0.003, 0x38bdf8);
        led.position.set(0.028, yOff + 0.023, 0.048);
        led.userData.isBlinkLed = true;
        group.add(led);
      } else if (ev.id === 'router' || ev.id === 'vpnrouter') {
        const isVpn = ev.id === 'vpnrouter';
        const chassis = new THREE.Mesh(
          c16BevelBox(isVpn ? 0.12 : 0.28, isVpn ? 0.032 : 0.046, isVpn ? 0.09 : 0.18, 0.01, 0.004),
          new THREE.MeshStandardMaterial({ color: isVpn ? 0x0f766e : 0x111827, roughness: 0.4, metalness: 0.35 })
        );
        group.add(chassis);
        const antCount = isVpn ? [-0.045, 0.045] : [-0.11, -0.04, 0.04, 0.11];
        antCount.forEach(ax => {
          const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.006, isVpn ? 0.11 : 0.18, 8),
            new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 }));
          ant.position.set(ax, isVpn ? 0.08 : 0.12, isVpn ? -0.04 : -0.08);
          ant.rotation.x = -0.15;
          group.add(ant);
        });
        for (let i = 0; i < (isVpn ? 3 : 5); i++) {
          const l = c16Led(0.0035, i === 0 ? 0x22c55e : 0x38bdf8);
          l.position.set(-0.04 + i * 0.022, isVpn ? 0.018 : 0.026, isVpn ? 0.046 : 0.092);
          l.userData.isBlinkLed = true;
          group.add(l);
        }
      } else if (ev.id === 'laptop' || ev.id === 'laptop2') {
        const yOff = ev.id === 'laptop' ? -0.01 : 0.0;
        const aluMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25 });
        const keyMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.65 });
        const base = new THREE.Mesh(c16BevelBox(0.36, 0.014, 0.24, 0.01, 0.003), aluMat);
        base.position.y = yOff;
        group.add(base);
        const kbTex = c16CanvasTex(256, 128, ctx => {
          ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, 256, 128);
          ctx.fillStyle = '#334155';
          for (let r = 0; r < 5; r++) for (let c = 0; c < 13; c++) ctx.fillRect(8 + c * 18.5, 8 + r * 22, 15, 17);
        });
        const kbDecal = c16TopDecal(0.31, 0.12, kbTex, yOff + 0.015);
        kbDecal.position.z = -0.035;
        group.add(kbDecal);
        const lidGroup = new THREE.Group();
        // Keep tilted lid lower bevel cleanly above desk surface (yOff + 0.015)
        lidGroup.position.set(0, yOff + 0.016, -0.115);
        lidGroup.rotation.x = -0.22;
        const lid = new THREE.Mesh(c16BevelBox(0.36, 0.23, 0.008, 0.01, 0.002), aluMat);
        lid.position.y = 0.006;
        lidGroup.add(lid);
        const scrTex = c16CanvasTex(320, 200, ctx => {
          ctx.fillStyle = '#060c18'; ctx.fillRect(0, 0, 320, 200);
          ctx.fillStyle = '#1e293b'; ctx.fillRect(0, 0, 320, 24);
          ctx.fillStyle = '#38bdf8'; ctx.font = 'bold 12px monospace';
          ctx.fillText(ev.id === 'laptop2' ? 'scp_offshore.sh' : 'exfil_source_v2.sh', 10, 16);
          ctx.fillStyle = '#4ade80'; ctx.font = '11px monospace';
          ctx.fillText('[+] Target: 185.220.101.5:443', 10, 50);
          ctx.fillText('[+] Uploading corp_core_src.zip', 10, 74);
          ctx.fillText('[=====================>] 98%', 10, 98);
          ctx.fillStyle = '#f87171'; ctx.fillText('! WIPE AUDIT LOGS QUEUED !', 10, 132);
        });
        lidGroup.add(c16FrontDecal(0.33, 0.195, scrTex, 0.007, 0.121, 0xffffff, 0.45));
        group.add(lidGroup);
        group.add(new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.002, 0.07), keyMat).translateY(yOff + 0.0145).translateZ(0.065));
      } else if (ev.id === 'cctv') {
        const mtMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.3 });
        const bPlate = new THREE.Mesh(c16BevelBox(0.10, 0.12, 0.015, 0.01, 0.003), mtMat);
        bPlate.position.set(0, -0.04, -0.045); group.add(bPlate);
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.14, 10), mtMat);
        arm.rotation.x = Math.PI / 2; arm.position.set(0, 0, 0.02); group.add(arm);
        const camBody = new THREE.Mesh(c16BevelBox(0.085, 0.075, 0.15, 0.01, 0.004), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3 }));
        camBody.position.set(0, -0.035, 0.09); camBody.rotation.x = 0.35; group.add(camBody);
        const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.02, 16), new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.2 }));
        lens.rotation.x = Math.PI / 2; lens.position.set(0, -0.03, 0.165); lens.rotation.z = 0; group.add(lens);
        // Black electrical tape covering lens
        const tape = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.026, 0.006), new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.7 }));
        tape.position.set(0, -0.03, 0.177); tape.rotation.z = 0.24; group.add(tape);
        const led = c16Led(0.005, 0xff2222); led.position.set(0.022, -0.01, 0.166); led.userData.isBlinkLed = true; group.add(led);
      } else if (ev.id === 'crumpled' || ev.id === 'shredded') {
        const paperMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.92 });
        if (ev.id === 'crumpled') {
          // Creased faceted crumpled printed sheets nested cleanly at top of the full waste bin
          [[0.0, 0.010, 0.005, 1.25], [-0.076, 0.002, -0.025, 0.98], [0.076, 0.008, 0.025, 1.05]].forEach(([cx, cy, cz, sc], idx) => {
            const wad = makeCrumpledPaperMesh(sc, true);
            wad.position.set(cx, cy, cz);
            wad.rotation.set(idx * 0.9, idx * 1.6, idx * 0.5);
            group.add(wad);
          });
        } else {
          // Spilled shredded paper strips cleanly in front/beside the bin (clear of 0.185 bin radius!) + visible top mound inside rim
          for (let s = 0; s < 14; s++) {
            const strip = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.002, 0.135), paperMat);
            if (s < 9) {
              const ang = -0.5 + (s / 9) * 2.2;
              const rad = 0.23 + (s % 3) * 0.045;
              strip.position.set(Math.sin(ang) * rad, -0.008 + (s % 3) * 0.002, Math.cos(ang) * rad);
              strip.rotation.y = ang + (s % 2) * 0.55;
            } else {
              const k = s - 9;
              strip.position.set((k - 2) * 0.032, 0.36 + (k % 2) * 0.025, (k % 3 - 1) * 0.03);
              strip.rotation.set(0.25, k * 0.7, 0.15);
            }
            group.add(strip);
          }
          c16Shadow(group, 0.10, -0.009, 0.24, 0.32, 0.22, 0.22);
        }
      } else if (ev.id === 'coffee') {
        // Organic freeform dark espresso spill puddle on desk (world y=0.7505) + hollow ceramic LatheGeometry mug + rising vapor
        const spillShape = new THREE.Shape();
        spillShape.moveTo(-0.04, -0.06);
        spillShape.bezierCurveTo(0.04, -0.09, 0.12, -0.05, 0.10, 0.02);
        spillShape.bezierCurveTo(0.11, 0.08, 0.03, 0.09, -0.03, 0.07);
        spillShape.bezierCurveTo(-0.09, 0.06, -0.09, -0.03, -0.04, -0.06);
        const spillGeo = new THREE.ExtrudeGeometry(spillShape, { depth: 0.0015, bevelEnabled: false });
        spillGeo.rotateX(-Math.PI / 2);
        const spillMat = new THREE.MeshStandardMaterial({ color: 0x261206, roughness: 0.05, metalness: 0.12 });
        const spill = new THREE.Mesh(spillGeo, spillMat);
        spill.position.set(0.02, -0.0005, 0.0);
        group.add(spill);

        // Hollow ceramic LatheGeometry mug (tipped cleanly onto desk at min.y=0.750 with dark coffee inside)
        const mugPts = [
          new THREE.Vector2(0, 0), new THREE.Vector2(0.034, 0),
          new THREE.Vector2(0.038, 0.016), new THREE.Vector2(0.039, 0.088),
          new THREE.Vector2(0.035, 0.090), new THREE.Vector2(0.032, 0.016),
          new THREE.Vector2(0, 0.016)
        ];
        const mugMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.24 });
        const mugHolder = new THREE.Group();
        const mugMesh = new THREE.Mesh(new THREE.LatheGeometry(mugPts, 20), mugMat);
        mugHolder.add(mugMesh);
        const mugHandle = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0055, 8, 14, Math.PI), mugMat);
        mugHandle.rotation.z = -Math.PI / 2;
        mugHandle.position.set(0.038, 0.048, 0);
        mugHolder.add(mugHandle);
        const residue = new THREE.Mesh(new THREE.CircleGeometry(0.031, 16), spillMat);
        residue.rotation.x = -Math.PI / 2; residue.position.y = 0.046;
        mugHolder.add(residue);
        mugHolder.rotation.set(Math.PI, 0, -Math.PI / 2);
        mugHolder.position.set(-0.088, 0.039, 0.01);
        group.add(mugHolder);

        // Animated rising hot steam vapors over BOTH the hot spill & tipped mug
        addHotSteamPlume(group, 0.03, 0.005, 0.01, 4);
        addHotSteamPlume(group, -0.05, 0.040, 0.01, 3);
      } else if (ev.id === 'sdcard2') {
        // Seated cleanly on slim acrylic adapter tray on desk y=0.760
        const tray = new THREE.Mesh(c16BevelBox(0.068, 0.006, 0.086, 0.006, 0.002),
          new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.4 }));
        group.add(tray);
        const cardTex = c16CanvasTex(128, 160, ctx => {
          ctx.fillStyle = '#09090b'; ctx.fillRect(0, 0, 128, 160);
          ctx.fillStyle = '#dc2626'; ctx.fillRect(0, 0, 128, 52);
          ctx.fillStyle = '#ffffff'; ctx.font = 'bold 26px sans-serif'; ctx.fillText('64GB', 24, 38);
          ctx.fillStyle = '#facc15'; ctx.font = 'bold 16px monospace'; ctx.fillText('XC II U3', 20, 96);
        });
        const card = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.003, 0.048),
          new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.4 }));
        card.position.y = 0.008;
        group.add(card);
        group.add(c16TopDecal(0.034, 0.046, cardTex, 0.010));
      } else if (ev.id === 'badge2') {
        const strapMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.78 });
        const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.9, roughness: 0.2 });
        const sleeveMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.56, roughness: 0.22 });
        const lanyard = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.0075, 8, 24, Math.PI * 1.48), strapMat);
        lanyard.rotation.x = Math.PI / 2; lanyard.scale.set(0.86, 1.05, 0.45);
        lanyard.position.set(0, 0.004, -0.056); group.add(lanyard);
        // Silver swivel ring & alligator clip attaching lanyard to enlarged badge slot
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.010, 0.0024, 6, 12), chromeMat);
        ring.rotation.x = Math.PI / 2; ring.position.set(0, 0.006, -0.018); group.add(ring);
        const clip = new THREE.Mesh(c16BevelBox(0.024, 0.009, 0.018, 0.003, 0.0015), chromeMat);
        clip.position.set(0, 0.001, -0.004); group.add(clip);
        // Larger frosted polycarbonate badge sleeve + crisp PVC RFID ID card inside
        const sleeve = new THREE.Mesh(c16BevelBox(0.098, 0.007, 0.145, 0.006, 0.002), sleeveMat);
        sleeve.position.set(0, 0.0, 0.062); group.add(sleeve);
        const card = new THREE.Mesh(new THREE.BoxGeometry(0.086, 0.004, 0.130),
          new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.32 }));
        card.position.set(0, 0.0045, 0.062); group.add(card);
        const bTex = c16CanvasTex(192, 288, ctx => {
          ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, 0, 192, 288);
          ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, 192, 52);
          ctx.fillStyle = '#facc15'; ctx.font = 'bold 18px sans-serif'; ctx.fillText('NEXUS CORP ID', 18, 33);
          ctx.fillStyle = '#cbd5e1'; ctx.fillRect(18, 68, 68, 82);
          ctx.fillStyle = '#475569'; ctx.beginPath(); ctx.arc(52, 96, 17, 0, Math.PI * 2); ctx.fill();
          ctx.fillRect(30, 118, 44, 26);
          ctx.fillStyle = '#eab308'; ctx.fillRect(110, 82, 54, 40); // RFID contact chip
          ctx.strokeStyle = '#92400e'; ctx.lineWidth = 2.5; ctx.strokeRect(110, 82, 54, 40);
          ctx.fillStyle = '#0f172a';
          for (let bx = 20; bx < 172; bx += 7) ctx.fillRect(bx, 172, (bx % 14 === 0 ? 5 : 2), 32);
          ctx.fillStyle = '#dc2626'; ctx.fillRect(16, 220, 160, 44);
          ctx.fillStyle = '#ffffff'; ctx.font = 'bold 18px monospace'; ctx.fillText('CLONED RFID', 30, 249);
        });
        const badgeDecal = c16TopDecal(0.082, 0.126, bTex, 0.010);
        badgeDecal.position.z = 0.062;
        group.add(badgeDecal);
      } else if (ev.id === 'notebook2') {
        // Resting flush on duvet y=0.518 (-0.012 offset from 0.530); decal well above page top (no Z-fighting!)
        const cover = new THREE.Mesh(c16BevelBox(0.184, 0.010, 0.244, 0.006, 0.002),
          new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.6 }));
        cover.position.y = -0.012; group.add(cover);
        const page = new THREE.Mesh(new THREE.BoxGeometry(0.162, 0.008, 0.224),
          new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.92 }));
        page.position.set(0.006, -0.001, 0); group.add(page);
        const coilMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.2 });
        for (let r = -0.095; r <= 0.095; r += 0.022) {
          const coil = new THREE.Mesh(new THREE.TorusGeometry(0.011, 0.0018, 6, 12), coilMat);
          coil.position.set(-0.086, -0.001, r); group.add(coil);
        }
        const nTex = c16CanvasTex(192, 256, ctx => {
          ctx.fillStyle = '#fefce8'; ctx.fillRect(0, 0, 192, 256);
          ctx.fillStyle = '#fca5a5'; ctx.fillRect(24, 0, 2, 256);
          ctx.strokeStyle = '#93c5fd'; ctx.lineWidth = 1;
          for (let y = 26; y < 245; y += 22) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(192, y); ctx.stroke(); }
          ctx.fillStyle = '#1e293b'; ctx.font = 'bold 14px monospace';
          ctx.fillText('DROP: CAYMAN #9', 30, 44);
          ctx.fillText('KEY: 0x99FA..21', 30, 66);
          ctx.fillStyle = '#dc2626'; ctx.fillText('CHECKOUT 04:00', 30, 90);
          ctx.fillStyle = '#334155'; ctx.font = '12px monospace';
          ctx.fillText('SWIFT // TR-88412', 30, 134);
        });
        const nbDecal = c16TopDecal(0.156, 0.216, nTex, 0.0075);
        nbDecal.position.x = 0.006;
        group.add(nbDecal);
        // Ballpoint pen resting neatly along notebook top page
        const penBody = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.14, 10),
          new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.5, roughness: 0.3 }));
        penBody.rotation.x = Math.PI / 2; penBody.rotation.z = 0.22;
        penBody.position.set(0.048, 0.009, 0.02); group.add(penBody);
      } else if (ev.id === 'switch' || ev.id === 'fw' || ev.id === 'nas') {
        const isNas = ev.id === 'nas', isFw = ev.id === 'fw';
        const chassisMat = new THREE.MeshStandardMaterial({ color: isFw ? 0x475569 : 0x64748b, metalness: 0.72, roughness: 0.28 });
        const faceMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35 });
        const trimSteel = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.22 });
        if (isNas) {
          // Larger 4-Bay RAID NAS flush with Rack 2 front (y: 0.7125..0.9525)
          const body = new THREE.Mesh(c16BevelBox(0.38, 0.24, 0.42, 0.012, 0.004), chassisMat);
          body.position.set(0, -0.1125, 0.01); group.add(body);
          const nasBar = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.036, 0.010),
            new THREE.MeshStandardMaterial({ color: 0x0284c7, emissive: 0x0369a1, emissiveIntensity: 0.35, roughness: 0.3 }));
          nasBar.position.set(0, 0.095, 0.222); group.add(nasBar);
          const nasTex = c16CanvasTex(256, 64, ctx => {
            ctx.fillStyle = '#07111e'; ctx.fillRect(0, 0, 256, 64);
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3; ctx.strokeRect(3, 3, 250, 58);
            ctx.fillStyle = '#38bdf8'; ctx.font = 'bold 20px monospace'; ctx.fillText('RAID-5 NAS // 4-BAY', 14, 30);
            ctx.fillStyle = '#4ade80'; ctx.font = 'bold 14px monospace'; ctx.fillText('VOL1..4 ONLINE 24TB', 14, 52);
          });
          group.add(c16FrontDecal(0.30, 0.052, nasTex, 0.229, 0.095, 0xffffff, 0.75));
          for (let b = 0; b < 4; b++) {
            const bx = -0.12 + b * 0.08;
            const bay = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.165, 0.014), faceMat);
            bay.position.set(bx, -0.012, 0.222); group.add(bay);
            const latch = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.018, 0.018), trimSteel);
            latch.position.set(bx, -0.072, 0.225); group.add(latch);
            const led = c16Led(0.0085, 0x22c55e, 1.4); led.position.set(bx, 0.056, 0.232);
            led.userData.isBlinkLed = true; group.add(led);
          }
        } else if (isFw) {
          // Larger 2U Firewall Alert Console flush with Rack 2 front (y: 1.1125..1.2725)
          const body = new THREE.Mesh(c16BevelBox(0.45, 0.16, 0.44, 0.010, 0.003), chassisMat);
          body.position.set(0, -0.0275, 0.01); group.add(body);
          const alertStrip = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.022, 0.010),
            new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0xef4444, emissiveIntensity: 0.65 }));
          alertStrip.position.set(0, 0.118, 0.232); group.add(alertStrip);
          const oledTex = c16CanvasTex(256, 96, ctx => {
            ctx.fillStyle = '#140507'; ctx.fillRect(0, 0, 256, 96);
            ctx.fillStyle = '#dc2626'; ctx.fillRect(0, 0, 256, 26);
            ctx.fillStyle = '#ffffff'; ctx.font = 'bold 16px monospace'; ctx.fillText('FIREWALL ALERT', 10, 19);
            ctx.fillStyle = '#facc15'; ctx.font = 'bold 18px monospace'; ctx.fillText('10,420 C2 OUT', 10, 54);
            ctx.fillStyle = '#fca5a5'; ctx.font = 'bold 13px monospace'; ctx.fillText('91.214.124.88:443', 10, 80);
          });
          const fwDecal = c16FrontDecal(0.24, 0.095, oledTex, 0.236, 0.052, 0xffffff, 0.85);
          fwDecal.position.x = 0.085; group.add(fwDecal);
          for (let p = 0; p < 6; p++) {
            const px = -0.185 + p * 0.026;
            const port = new THREE.Mesh(new THREE.BoxGeometry(0.019, 0.020, 0.010), faceMat);
            port.position.set(px, 0.036, 0.232); group.add(port);
            const led = c16Led(0.0065, p % 2 === 0 ? 0xef4444 : 0xfacc15, 1.4);
            led.position.set(px, 0.068, 0.238);
            led.userData.isBlinkLed = true; group.add(led);
          }
        } else {
          // Larger 2U Core Network Switch brought flush to front (zShift=+0.02 -> z=-2.28), clear of redusb!
          const body = new THREE.Mesh(c16BevelBox(0.39, 0.125, 0.40, 0.008, 0.003), chassisMat);
          body.position.set(0, -0.0175, 0.02); group.add(body);
          const swFaceTex = c16CanvasTex(256, 64, ctx => {
            ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, 256, 64);
            ctx.fillStyle = '#0ea5e9'; ctx.fillRect(0, 0, 256, 20);
            ctx.fillStyle = '#ffffff'; ctx.font = 'bold 14px monospace'; ctx.fillText('CORE-SW24 // GIGABIT', 10, 15);
            ctx.fillStyle = '#38bdf8';
            for (let p = 0; p < 12; p++) ctx.fillRect(10 + p * 20, 30, 14, 22);
          });
          group.add(c16FrontDecal(0.36, 0.095, swFaceTex, 0.224, 0.044, 0xffffff, 0.55));
          for (let p = 0; p < 10; p++) {
            const px = -0.155 + p * 0.034;
            const led = c16Led(0.0065, p % 3 === 0 ? 0xf59e0b : 0x22c55e, 1.4);
            led.position.set(px, 0.088, 0.228);
            led.userData.isBlinkLed = true; group.add(led);
          }
        }
      } else if (ev.id === 'crypto') {
        const yOff = -0.005;
        const steel = new THREE.Mesh(c16BevelBox(0.024, 0.010, 0.072, 0.004, 0.002),
          new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.9, roughness: 0.2 }));
        steel.position.y = yOff; group.add(steel);
        const core = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.012, 0.058),
          new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 }));
        core.position.y = yOff + 0.005; group.add(core);
        const oledTex = c16CanvasTex(128, 64, ctx => {
          ctx.fillStyle = '#020617'; ctx.fillRect(0, 0, 128, 64);
          ctx.fillStyle = '#38bdf8'; ctx.font = 'bold 18px monospace'; ctx.fillText('BTC 4.50', 12, 40);
        });
        group.add(c16TopDecal(0.016, 0.034, oledTex, yOff + 0.012, 0x38bdf8, 0.7));
      } else if (ev.id === 'lockedpc') {
        const yOff = -0.005;
        const standMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.3 });
        const foot = new THREE.Mesh(c16BevelBox(0.24, 0.010, 0.16, 0.01, 0.002), standMat);
        foot.position.y = yOff; group.add(foot);
        const neck = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.025), standMat);
        neck.position.set(0, yOff + 0.07, -0.04); group.add(neck);
        const bezel = new THREE.Mesh(c16BevelBox(0.56, 0.34, 0.020, 0.01, 0.003), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 }));
        bezel.position.set(0, yOff + 0.11, -0.02); group.add(bezel);
        const lockTex = c16CanvasTex(320, 192, ctx => {
          ctx.fillStyle = '#450a0a'; ctx.fillRect(0, 0, 320, 192);
          ctx.fillStyle = '#ef4444'; ctx.fillRect(0, 0, 320, 30);
          ctx.fillStyle = '#ffffff'; ctx.font = 'bold 16px monospace'; ctx.fillText('LOCKBIT 3.0 // ENCRYPTED', 22, 21);
          ctx.fillStyle = '#fef08a'; ctx.font = 'bold 28px monospace'; ctx.fillText('47:59:12', 82, 92);
          ctx.fillStyle = '#fca5a5'; ctx.font = '13px monospace'; ctx.fillText('ALL DRIVES LOCKED — PAY RANSOM', 28, 138);
        });
        group.add(c16FrontDecal(0.52, 0.30, lockTex, 0.001, yOff + 0.28, 0xffffff, 0.52));
      } else if (ev.id === 'malware') {
        const yOff = -0.005;
        const shell = new THREE.Mesh(c16BevelBox(0.094, 0.005, 0.098, 0.004, 0.001),
          new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45 }));
        shell.position.y = yOff; group.add(shell);
        const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.050, 0.006, 0.032),
          new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.9, roughness: 0.2 }));
        shutter.position.set(0.008, yOff + 0.003, -0.032); group.add(shutter);
        const lblTex = c16CanvasTex(128, 96, ctx => {
          ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, 0, 128, 96);
          ctx.fillStyle = '#dc2626'; ctx.fillRect(0, 0, 128, 22);
          ctx.fillStyle = '#0f172a'; ctx.font = 'bold 14px monospace'; ctx.fillText('PAYLOAD.BIN', 12, 54);
        });
        const floppyDecal = c16TopDecal(0.064, 0.044, lblTex, yOff + 0.006);
        floppyDecal.position.z = 0.018;
        group.add(floppyDecal);
      }

      group.position.set(...ev.pos);
      group.traverse(child => {
        if (child.isMesh) {
          if (child.userData && child.userData.isSteam) return;
          child.castShadow = true;
          child.receiveShadow = true;
          child.userData = Object.assign({}, child.userData, group.userData);
          if (child.material) child.material = child.material.clone();
          clickableObjects.push(child);
        }
      });
      scene.add(group);
    });
  }

  // ===========================================================================
  // CASES 1-3 DISTRACTORS (Grounded flush, clear spacing)
  // ===========================================================================
  function buildCases1to3Distractors(cid) {
    let list = [];
    if (cid === 1) {
      list = [
        { id: 'desk_bottle_1', name: 'Stainless Water Bottle', pos: [0.86, 0.75, 0.32] },
        { id: 'desk_pencup_1', name: 'Ceramic Pen Cup', pos: [0.92, 0.75, -0.26] }
      ];
    } else if (cid === 2) {
      list = [
        { id: 'hotel_keys', name: 'Hotel Key Card', pos: [1.25, 0.49, -1.45] },
        { id: 'water_glass', name: 'Glass of Water', pos: [-2.05, 0.76, 0.75] },
        { id: 'tv_remote', name: 'TV Remote Control', pos: [0.45, 0.53, -1.40] },
        { id: 'shoe', name: 'Dress Shoe', pos: [1.80, 0.01, 0.20] }
      ];
    } else if (cid === 3) {
      list = [
        { id: 'cables', name: 'Spare Cable Coils', pos: [-0.68, 0.01, 0.35] },
        { id: 'tapes', name: 'Backup Tape Case', pos: [0.90, 1.12, -2.50] },
        { id: 'coffee_mug', name: 'Hot Coffee Mug', pos: [-2.30, 0.76, 0.52] }
      ];
    }
    list.forEach(d => {
      let group;
      if (d.id === 'desk_bottle_1') {
        group = new THREE.Group();
        const steelM = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.6, roughness: 0.25 });
        const capM = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 });
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.038, 0.19, 18), steelM);
        body.position.y = 0.095; group.add(body);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.032, 16), capM);
        cap.position.y = 0.205; group.add(cap);
        c16Shadow(group, 0, 0.002, 0, 0.12, 0.12, 0.28);
      } else if (d.id === 'desk_pencup_1') {
        group = new THREE.Group();
        const cupM = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45 });
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 0.10, 18), cupM);
        cup.position.y = 0.05; group.add(cup);
        const penCols = [0xef4444, 0x3b82f6, 0xfacc15];
        penCols.forEach((pc, pi) => {
          const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.135, 8), new THREE.MeshStandardMaterial({ color: pc, roughness: 0.4 }));
          pen.position.set((pi - 1) * 0.015, 0.085, (pi % 2 === 0 ? 0.01 : -0.01));
          pen.rotation.z = (pi - 1) * 0.16;
          group.add(pen);
        });
        c16Shadow(group, 0, 0.002, 0, 0.12, 0.12, 0.28);
      } else if (d.id === 'shoe') {
        group = makeUpgradedShoe();
      } else if (d.id === 'water_glass' && typeof createWaterGlassMesh === 'function') {
        group = createWaterGlassMesh();
      } else if (d.id === 'tv_remote' && typeof createTvRemoteMesh === 'function') {
        group = createTvRemoteMesh();
        group.children.forEach(c => c.position.y -= 0.012); // seat on duvet y=0.518
      } else if (d.id === 'hotel_keys' && typeof createHotelKeyCardMesh === 'function') {
        group = createHotelKeyCardMesh();
        group.children.forEach(c => c.position.y += 0.002);
      } else if (d.id === 'cables') {
        group = makeUpgradedCableCoils();
      } else if (d.id === 'coffee_mug') {
        group = new THREE.Group();
        const mugMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35 });
        const pts = [new THREE.Vector2(0, -0.005), new THREE.Vector2(0.035, -0.005), new THREE.Vector2(0.040, 0.095), new THREE.Vector2(0.036, 0.095), new THREE.Vector2(0.033, 0.078), new THREE.Vector2(0, 0.078)];
        group.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 20), mugMat));
        const handle = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.006, 8, 14, Math.PI), mugMat);
        handle.rotation.z = Math.PI / 2; handle.position.set(-0.040, 0.048, 0); group.add(handle); // handle on -X side away from btc!
        const liq = new THREE.Mesh(new THREE.CircleGeometry(0.032, 16), new THREE.MeshStandardMaterial({ color: 0x261206, roughness: 0.1 }));
        liq.rotation.x = -Math.PI / 2; liq.position.y = 0.080; group.add(liq);
        addHotSteamPlume(group, 0, 0.085, 0, 3);
      } else if (d.id === 'tapes' && typeof createBackupTapeCaseMesh === 'function') {
        group = createBackupTapeCaseMesh();
        group.children.forEach(c => c.position.y -= 0.015);
      } else {
        group = new THREE.Group();
        group.add(new THREE.Mesh(c16BevelBox(0.08, 0.04, 0.08, 0.005, 0.002), new THREE.MeshStandardMaterial({ color: 0x475569 })));
      }
      group.userData = { isEvidence: false, name: d.name };
      group.position.set(...d.pos);
      group.traverse(child => {
        if (child.isMesh) {
          if (child.userData && child.userData.isSteam) return;
          child.castShadow = true; child.receiveShadow = true;
          child.userData = Object.assign({}, child.userData, group.userData);
          if (child.material) {
            child.material = child.material.clone();
            child.userData.origHex = child.material.color.getHex();
          }
          clickableObjects.push(child);
        }
      });
      scene.add(group);
    });
  }

  // ===========================================================================
  // CASES 4-6 ROOM ARCHITECTURE (Full PBR + Normal Maps + Physics Fixed)
  // ===========================================================================
  function buildCases456Room(cid) {
    if (cid === 4) {
      // CASE 4: ATM SKIMMING HARDWARE WORKSHOP — Concrete normal maps, detailed pegboard tools, shelf bins/boxes, magnifier lamp, detailed broken Bank ATM
      const concTex = makeConcreteTex('#363d48', true);
      const concNorm = makeConcreteNormal();
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 6.4),
        new THREE.MeshStandardMaterial({ map: concTex, normalMap: concNorm, roughness: 0.78 }));
      floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

      const wallMat = new THREE.MeshStandardMaterial({ map: makeConcreteTex('#1e2634', false), normalMap: concNorm, roughness: 0.85 });
      const bWall = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.6, 0.12), wallMat); bWall.position.set(0.1, 1.8, -2.56); scene.add(bWall);
      const lWall = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.6, 6.4), wallMat); lWall.position.set(-2.56, 1.8, 0); scene.add(lWall);
      const rWall = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.6, 6.4), wallMat); rWall.position.set(2.96, 1.8, 0); scene.add(rWall);

      // Workbench top EXACTLY at y = 0.780 (maple butcher-block wood normalMap, x = -1.96..+1.54 clear of ATM)
      const benchTex = makeWoodTex('#946234', '#5c3818', 6);
      const benchNorm = makeWoodNormal(6);
      const benchTop = new THREE.Mesh(c16BevelBox(3.50, 0.055, 1.24, 0.015, 0.004),
        new THREE.MeshStandardMaterial({ map: benchTex, normalMap: benchNorm, roughness: 0.55 }));
      benchTop.position.set(-0.21, 0.725, 0.05); benchTop.castShadow = true; benchTop.receiveShadow = true; scene.add(benchTop);
      const benchLegMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.4 });
      addDeskLegs(scene, -1.85, 1.44, -0.48, 0.58, 0.725, benchLegMat);

      // Self-healing green ESD cutting mat sitting cleanly at y = 0.781
      const matTex = c16CanvasTex(512, 256, (ctx, w, h) => {
        ctx.fillStyle = '#0f5c3a'; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = 'rgba(209,250,229,0.35)'; ctx.lineWidth = 1;
        for (let x = 16; x < w; x += 24) { ctx.beginPath(); ctx.moveTo(x, 12); ctx.lineTo(x, h - 12); ctx.stroke(); }
        for (let y = 16; y < h; y += 24) { ctx.beginPath(); ctx.moveTo(12, y); ctx.lineTo(w - 12, y); ctx.stroke(); }
        ctx.strokeStyle = '#a7f3d0'; ctx.lineWidth = 2; ctx.strokeRect(12, 12, w - 24, h - 24);
      });
      const cutMat = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.68),
        new THREE.MeshStandardMaterial({ map: matTex, roughness: 0.78 }));
      cutMat.rotation.x = -Math.PI / 2; cutMat.position.set(-0.12, 0.781, 0.06); cutMat.receiveShadow = true; scene.add(cutMat);

      // Articulated Swing-Arm Magnifier Table Lamp on back-left of workbench (-1.80, 0.780, -0.44, clear of microscope!)
      const lampSteel = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.3 });
      const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.024, 16), lampSteel);
      lampBase.position.set(-1.80, 0.792, -0.44); scene.add(lampBase);
      const lampArm1 = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.38, 8), lampSteel);
      lampArm1.position.set(-1.76, 0.97, -0.40); lampArm1.rotation.z = -0.22; lampArm1.rotation.x = 0.18; scene.add(lampArm1);
      const lampArm2 = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.30, 8), lampSteel);
      lampArm2.position.set(-1.68, 1.20, -0.32); lampArm2.rotation.z = -0.78; lampArm2.rotation.x = 0.34; scene.add(lampArm2);
      const lampHead = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.125, 0.028, 22), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 }));
      lampHead.position.set(-1.62, 1.29, -0.26); lampHead.rotation.x = 0.36; lampHead.castShadow = true; scene.add(lampHead);
      const lampRing = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.012, 8, 24),
        new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0xbae6fd, emissiveIntensity: 0.95 }));
      lampRing.position.set(-1.62, 1.276, -0.254); lampRing.rotation.x = Math.PI / 2 + 0.36; scene.add(lampRing);
      const lampSpot = new THREE.PointLight(0xe0f7fa, 0.72, 3.2);
      lampSpot.position.set(-1.62, 1.22, -0.20); scene.add(lampSpot);

      // Workshop Steel Shelf on back wall (top EXACTLY at y = 1.365 supporting raspi [1.38, 1.365, -2.18]) + textured organizer boxes & tools
      const sFrameMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.4 });
      [[0.92, -2.35], [1.84, -2.35], [0.92, -2.02], [1.84, -2.02]].forEach(([px, pz]) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.85, 0.04), sFrameMat);
        post.position.set(px, 0.925, pz); post.castShadow = true; scene.add(post);
      });
      [0.45, 0.92, 1.365, 1.80].forEach(sy => {
        const board = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.025, 0.38),
          new THREE.MeshStandardMaterial({ map: benchTex, roughness: 0.65 }));
        board.position.set(1.38, sy - 0.0125, -2.185); board.castShadow = true; board.receiveShadow = true; scene.add(board);
      });
      c16Shadow(scene, 1.38, 0.002, -2.185, 1.1, 0.52, 0.4);

      const makeShelfLabelTex = (bg, accent, line1, line2) => c16CanvasTex(192, 128, (ctx, w, h) => {
        ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y += 8) {
          ctx.fillStyle = y % 16 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.08)';
          ctx.fillRect(0, y, w, 4);
        }
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(16, 22, w - 32, h - 44);
        ctx.fillStyle = accent; ctx.fillRect(16, 22, w - 32, 22);
        ctx.fillStyle = '#0f172a'; ctx.font = 'bold 16px monospace'; ctx.fillText(line1, 24, 68);
        ctx.fillStyle = '#475569'; ctx.font = 'bold 12px monospace'; ctx.fillText(line2, 24, 92);
      });
      const corrugatedNorm = c16NormalTex(128, 128, (x, y) => Math.sin(x * 0.45) * 0.25, 1.6);
      const binNorm = c16NormalTex(128, 128, (x, y) => ((x % 24 < 4) ? 0.35 : 0), 1.6);
      const makeBoxBodyMat = (hex, norm, rough, metal) => new THREE.MeshStandardMaterial({
        color: hex, normalMap: norm, roughness: rough !== undefined ? rough : 0.6, metalness: metal || 0.05
      });
      const cardTex = makeShelfLabelTex('#9a6324', '#b91c1c', 'FRAGILE // IC', 'LOT #402-ATM');
      const sCardBox = new THREE.Mesh(c16BevelBox(0.32, 0.20, 0.26, 0.006, 0.002),
        makeBoxBodyMat(0x9a6324, corrugatedNorm, 0.86, 0.02));
      sCardBox.position.set(1.16, 0.45, -2.18); scene.add(sCardBox);
      const dCardBox = c16FrontDecal(0.26, 0.145, cardTex, -2.042, 0.55);
      dCardBox.position.x = 1.16; scene.add(dCardBox);
      const sTape = new THREE.Mesh(new THREE.BoxGeometry(0.324, 0.003, 0.045), new THREE.MeshStandardMaterial({ color: 0xd6b57c }));
      sTape.position.set(1.16, 0.652, -2.18); scene.add(sTape);

      const bin1Tex = makeShelfLabelTex('#1d4ed8', '#0f172a', 'EMV CHIPS', 'SLE4442 / T2');
      const sBin1 = new THREE.Mesh(c16BevelBox(0.24, 0.14, 0.26, 0.008, 0.003),
        makeBoxBodyMat(0x1d4ed8, binNorm, 0.45, 0.08));
      sBin1.position.set(1.58, 0.45, -2.18); scene.add(sBin1);
      const dBin1 = c16FrontDecal(0.19, 0.105, bin1Tex, -2.041, 0.52);
      dBin1.position.x = 1.58; scene.add(dBin1);

      const caseTex = makeShelfLabelTex('#b91c1c', '#0f172a', 'SNAP-PRO KIT', 'TORX + PROBES');
      const sCase = new THREE.Mesh(c16BevelBox(0.34, 0.11, 0.24, 0.01, 0.003),
        makeBoxBodyMat(0xb91c1c, binNorm, 0.38, 0.35));
      sCase.position.set(1.18, 0.92, -2.18); scene.add(sCase);
      const dCase = c16FrontDecal(0.28, 0.082, caseTex, -2.051, 0.975);
      dCase.position.x = 1.18; scene.add(dCase);

      const bin2Tex = makeShelfLabelTex('#d97706', '#0f172a', 'SPI HARNESS', 'DUPONT 2.54mm');
      const sBin2 = new THREE.Mesh(c16BevelBox(0.22, 0.13, 0.24, 0.008, 0.003),
        makeBoxBodyMat(0xd97706, binNorm, 0.48, 0.08));
      sBin2.position.set(1.58, 0.92, -2.18); scene.add(sBin2);
      const dBin2 = c16FrontDecal(0.175, 0.095, bin2Tex, -2.051, 0.985);
      dBin2.position.x = 1.58; scene.add(dBin2);

      const sTray = new THREE.Mesh(c16BevelBox(0.22, 0.045, 0.22, 0.006, 0.002),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, normalMap: binNorm, roughness: 0.5 }));
      sTray.position.set(1.08, 1.365, -2.18); scene.add(sTray);

      const tote1Tex = makeShelfLabelTex('#334155', '#38bdf8', 'READER HEADS', 'MAG + RFID');
      const sTopBox1 = new THREE.Mesh(c16BevelBox(0.34, 0.18, 0.26, 0.008, 0.002),
        makeBoxBodyMat(0x334155, binNorm, 0.55, 0.12));
      sTopBox1.position.set(1.18, 1.80, -2.18); scene.add(sTopBox1);
      const dTopBox1 = c16FrontDecal(0.28, 0.135, tote1Tex, -2.042, 1.89);
      dTopBox1.position.x = 1.18; scene.add(dTopBox1);

      const tote2Tex = makeShelfLabelTex('#0f766e', '#facc15', 'ATM BEZELS', 'SPARE MOUNTS');
      const sTopBox2 = new THREE.Mesh(c16BevelBox(0.28, 0.14, 0.24, 0.008, 0.002),
        makeBoxBodyMat(0x0f766e, binNorm, 0.50, 0.10));
      sTopBox2.position.set(1.58, 1.80, -2.18); scene.add(sTopBox2);
      const dTopBox2 = c16FrontDecal(0.23, 0.105, tote2Tex, -2.052, 1.87);
      dTopBox2.position.x = 1.58; scene.add(dTopBox2);

      // Detailed Pegboard Tool Wall (-0.38, 1.15, -2.47) with steel frame & 6 sculpted realistic hanging tools
      const pegTex = c16CanvasTex(320, 192, (ctx, w, h) => {
        ctx.fillStyle = '#3d2817'; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#1f1208'; ctx.lineWidth = 6; ctx.strokeRect(3, 3, w - 6, h - 6);
        ctx.fillStyle = '#160d05';
        for (let x = 14; x < w - 10; x += 14) for (let y = 14; y < h - 10; y += 14) {
          ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill();
        }
        ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 1.5;
        for (let s = 30; s < w - 30; s += 52) ctx.strokeRect(s - 10, 32, 20, 118);
      });
      const pegFrame = new THREE.Mesh(c16BevelBox(1.94, 1.04, 0.025, 0.006, 0.003),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.4 }));
      pegFrame.position.set(-0.38, 1.08, -2.49); scene.add(pegFrame);
      const peg = new THREE.Mesh(c16BevelBox(1.86, 0.96, 0.022, 0.004, 0.002),
        new THREE.MeshStandardMaterial({ map: pegTex, roughness: 0.78 }));
      peg.position.set(-0.38, 1.12, -2.468); scene.add(peg);

      const tMetal = new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.88, roughness: 0.22 });
      const redGrip = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55 });
      const blueGrip = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.55 });
      const yellowGrip = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 });
      [-1.08, -0.82].forEach((wx, wi) => {
        const wg = new THREE.Group();
        const beamLen = wi === 0 ? 0.34 : 0.28;
        const beam = new THREE.Mesh(new THREE.BoxGeometry(0.024, beamLen, 0.009), tMetal);
        wg.add(beam);
        [beamLen / 2, -beamLen / 2].forEach(wy => {
          const head = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.008, 8, 14, Math.PI * 1.45), tMetal);
          head.rotation.z = wy > 0 ? 0.5 : -2.6; head.position.y = wy; wg.add(head);
        });
        const hook = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.006, 0.03), sFrameMat);
        hook.position.set(0, beamLen / 2 + 0.015, -0.012); wg.add(hook);
        wg.position.set(wx, 1.66, -2.435); scene.add(wg);
      });
      const pg = new THREE.Group();
      [-0.014, 0.014].forEach((px, pi) => {
        const jaw = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.008, 0.10, 8), tMetal);
        jaw.rotation.z = pi ? -0.14 : 0.14; jaw.position.set(px * 0.5, 0.055, 0); pg.add(jaw);
        const hnd = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.007, 0.14, 10), redGrip);
        hnd.rotation.z = pi ? 0.18 : -0.18; hnd.position.set(px * 1.6, -0.065, 0); pg.add(hnd);
      });
      pg.position.set(-0.54, 1.65, -2.435); scene.add(pg);
      [[-0.28, redGrip, 0.22], [-0.08, blueGrip, 0.18], [0.12, yellowGrip, 0.20]].forEach(([sx, gMat, sLen]) => {
        const sg = new THREE.Group();
        const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.012, 0.11, 10), gMat);
        handle.position.y = 0.05; sg.add(handle);
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, sLen, 8), tMetal);
        shaft.position.y = -sLen / 2; sg.add(shaft);
        sg.position.set(sx, 1.70, -2.435); scene.add(sg);
      });
      const rV = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.36, 0.006), tMetal);
      rV.position.set(0.36, 1.64, -2.435); scene.add(rV);
      const rH = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.032, 0.006), tMetal);
      rH.position.set(0.434, 1.804, -2.435); scene.add(rH);

      // Realistic Detailed Broken Bank ATM Kiosk on the right side (2.22, 0, -0.58) with brushed steel textures & panel decals
      const atm = new THREE.Group();
      const atmNorm = c16NormalTex(128, 128, (x, y) => Math.sin(x * 0.5) * 0.15 + ((y % 32 < 2) ? -0.35 : 0), 1.6);
      const atmCoatTex = c16CanvasTex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#1e293b'; ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 1200; i++) {
          ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.07)';
          ctx.fillRect((i * 53) % w, (i * 97) % h, 3, 2);
        }
        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4; ctx.strokeRect(10, 10, w - 20, h - 20);
        ctx.fillStyle = '#334155'; for (let v = 32; v < 88; v += 10) ctx.fillRect(30, v, 80, 4);
      });
      const atmNavyTex = c16CanvasTex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#0f2744'; ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 900; i++) {
          ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.028)' : 'rgba(0,0,0,0.08)';
          ctx.fillRect((i * 41) % w, (i * 83) % h, 2, 2);
        }
        ctx.fillStyle = '#facc15'; ctx.fillRect(0, 212, w, 12);
        ctx.fillStyle = '#1d4ed8'; ctx.fillRect(0, 224, w, 32);
      });
      const atmShell = new THREE.MeshStandardMaterial({ map: atmCoatTex, normalMap: atmNorm, metalness: 0.55, roughness: 0.36 });
      const atmNavy = new THREE.MeshStandardMaterial({ map: atmNavyTex, normalMap: atmNorm, metalness: 0.45, roughness: 0.40 });
      const brushedAlum = new THREE.MeshStandardMaterial({ color: 0x94a3b8, normalMap: atmNorm, metalness: 0.85, roughness: 0.25 });
      const lowerPed = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.84, 0.60), atmShell);
      lowerPed.position.set(0, 0.42, 0); lowerPed.castShadow = true; atm.add(lowerPed);
      const vaultCavity = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.64, 0.06), new THREE.MeshStandardMaterial({ color: 0x05070a }));
      vaultCavity.position.set(0, 0.42, 0.28); atm.add(vaultCavity);
      [0.24, 0.44, 0.62].forEach((cy, ci) => {
        const casTex = c16CanvasTex(160, 48, ctx => {
          ctx.fillStyle = '#1e293b'; ctx.fillRect(0, 0, 160, 48);
          ctx.fillStyle = '#facc15'; ctx.fillRect(10, 12, 42, 24);
          ctx.fillStyle = '#0f172a'; ctx.font = 'bold 14px monospace'; ctx.fillText('$' + (ci + 1) * 20, 14, 29);
          ctx.fillStyle = '#94a3b8'; ctx.fillText('CASH TRAY ' + (ci + 1), 62, 29);
        });
        const cassette = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.13, 0.14), new THREE.MeshStandardMaterial({ map: casTex, roughness: 0.4 }));
        cassette.position.set(0.02, cy, 0.27); atm.add(cassette);
      });
      const vaultDoor = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.68, 0.04), atmNavy);
      vaultDoor.position.set(-0.35, 0.42, 0.37); vaultDoor.rotation.y = -0.95; atm.add(vaultDoor);
      const upperBack = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.92, 0.46), atmNavy);
      upperBack.position.set(0, 1.30, -0.08); upperBack.castShadow = true; atm.add(upperBack);
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.16, 0.66), atmNavy);
      canopy.position.set(0, 1.78, 0.03); atm.add(canopy);
      const signTex = c16CanvasTex(256, 48, (ctx, w, h) => {
        ctx.fillStyle = '#0f3b70'; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#facc15'; ctx.font = 'bold 20px sans-serif'; ctx.fillText('METRO BANK  24H ATM', 18, 31);
      });
      const headerSign = c16FrontDecal(0.68, 0.10, signTex, 0.368, 1.78, 0xffffff, 0.45);
      atm.add(headerSign);
      const screenFrame = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.38, 0.04), brushedAlum);
      screenFrame.position.set(-0.04, 1.44, 0.16); atm.add(screenFrame);
      const atmScrTex = c16CanvasTex(256, 176, (ctx, w, h) => {
        ctx.fillStyle = '#070b14'; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#b91c1c'; ctx.fillRect(0, 0, w, 34);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 14px monospace'; ctx.fillText('ERR 0x4F: TAMPER TRIPPED', 14, 22);
        ctx.fillStyle = '#f87171'; ctx.font = '11px monospace';
        ctx.fillText('> CARD READER: NO SIGNAL', 14, 66);
        ctx.fillText('> KEYPAD BUS: VOLTAGE DROP', 14, 88);
        ctx.fillText('> SAFE INTERLOCK: OPEN', 14, 110);
        ctx.strokeStyle = 'rgba(203,213,225,0.55)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(30, 12); ctx.lineTo(148, 158); ctx.lineTo(220, 100); ctx.stroke();
      });
      const atmScreenDecal = c16FrontDecal(0.42, 0.30, atmScrTex, 0.188, 1.44, 0xffffff, 0.38);
      atmScreenDecal.position.x = -0.04; atm.add(atmScreenDecal);
      [-0.275, 0.195].forEach(bx => {
        for (let bi = 0; bi < 4; bi++) {
          const sBtn = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.020, 0.02), brushedAlum);
          sBtn.position.set(bx, 1.34 + bi * 0.065, 0.184); atm.add(sBtn);
        }
      });
      const keypadShelf = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.08, 0.28), brushedAlum);
      keypadShelf.position.set(0, 1.04, 0.24); keypadShelf.rotation.x = 0.25; atm.add(keypadShelf);
      const padTex = c16CanvasTex(128, 96, (ctx, w, h) => {
        ctx.fillStyle = '#cbd5e1'; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#334155';
        for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) ctx.fillRect(10 + c * 22, 10 + r * 19, 16, 14);
        ctx.fillStyle = '#ef4444'; ctx.fillRect(84, 10, 32, 18);
        ctx.fillStyle = '#facc15'; ctx.fillRect(84, 34, 32, 18);
        ctx.fillStyle = '#22c55e'; ctx.fillRect(84, 58, 32, 18);
      });
      const keypad = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.015, 0.18), new THREE.MeshStandardMaterial({ map: padTex }));
      keypad.position.set(-0.08, 1.088, 0.24); keypad.rotation.x = 0.25; atm.add(keypad);
      // Missing Card Throat Socket + dangling severed tamper wires!
      const readerHole = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.075, 0.05), new THREE.MeshStandardMaterial({ color: 0x030508 }));
      readerHole.position.set(0.20, 1.13, 0.23); atm.add(readerHole);
      [0xef4444, 0xfacc15, 0x38bdf8].forEach((wCol, wi) => {
        const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.11, 6), new THREE.MeshStandardMaterial({ color: wCol }));
        wire.position.set(0.18 + wi * 0.02, 1.07, 0.26); wire.rotation.x = 0.45; wire.rotation.z = (wi - 1) * 0.22; atm.add(wire);
      });
      c16Shadow(atm, 0, 0.002, 0, 0.92, 0.78, 0.5);
      atm.position.set(2.22, 0, -0.58); atm.rotation.y = -0.46; scene.add(atm);

      // Workshop Steel Stool at (-0.46, 0, 0.96)
      const stool = new THREE.Group();
      const sPad = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.055, 20), new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.6 }));
      sPad.position.y = 0.54; stool.add(sPad);
      addDeskLegs(stool, -0.15, 0.15, -0.15, 0.15, 0.52, benchLegMat);
      stool.position.set(-0.46, 0, 0.96);
      scene.add(stool);
    } else if (cid === 5) {
      // CASE 5: NIGHT CORPORATE ROOFTOP — Spacious 8.35m x 5.85m terrace atop multi-story building exterior + 4-way parapet + stairwell entrance
      const roofTex = makeConcreteTex('#2b323d', true);
      const roofNorm = makeConcreteNormal();
      const pMat = new THREE.MeshStandardMaterial({ map: makeConcreteTex('#3c4452', false), normalMap: roofNorm, roughness: 0.84 });
      const capMat = new THREE.MeshStandardMaterial({ color: 0x525b6c, normalMap: roofNorm, roughness: 0.68 });
      const railSteel = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.82, roughness: 0.25 });

      // Spacious rooftop slab (-0.1, 0, 0.50, 8.35 x 5.85) sitting on multi-story building block dropping below!
      const deck = new THREE.Mesh(new THREE.PlaneGeometry(8.35, 5.85),
        new THREE.MeshStandardMaterial({ map: roofTex, normalMap: roofNorm, roughness: 0.92 }));
      deck.rotation.x = -Math.PI / 2; deck.position.set(-0.1, 0, 0.50); deck.receiveShadow = true; scene.add(deck);
      const ring = new THREE.Mesh(new THREE.RingGeometry(1.12, 1.20, 36),
        new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.95, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2; ring.position.set(-0.95, 0.005, 0.38); scene.add(ring);

      // Exterior skyscraper facade extending downward (y = -3.4 .. 0.0) so rooftop visibly rests atop a building
      const facadeTex = c16CanvasTex(256, 128, (ctx, w, h) => {
        ctx.fillStyle = '#18202c'; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#0f1622'; ctx.fillRect(0, 0, w, 18);
        for (let wy = 32; wy < h - 18; wy += 44) {
          for (let wx = 12; wx < w - 12; wx += 26) {
            ctx.fillStyle = ((wx + wy) % 3 === 0) ? '#3b4a62' : '#0b101b';
            ctx.fillRect(wx, wy, 18, 28);
          }
        }
      }, 4, 2);
      const buildingBase = new THREE.Mesh(new THREE.BoxGeometry(8.55, 3.40, 6.05),
        new THREE.MeshStandardMaterial({ map: facadeTex, roughness: 0.85 }));
      buildingBase.position.set(-0.1, -1.705, 0.50);
      scene.add(buildingBase);

      // 4-Way Concrete Parapet Walls with Pilasters, Metal Coping Cap & Guardrail (back parapet cap top EXACTLY y = 1.058 under tampertag [0.25, 1.06, -2.22]!)
      function addParapet(x, z, len, depth, height, rotY) {
        const g = new THREE.Group();
        const wall = new THREE.Mesh(new THREE.BoxGeometry(len, height, depth), pMat);
        wall.position.y = height / 2; wall.castShadow = true; wall.receiveShadow = true; g.add(wall);
        const cap = new THREE.Mesh(c16BevelBox(len + 0.06, 0.058, depth + 0.06, 0.008, 0.003), capMat);
        cap.position.y = height; cap.castShadow = true; cap.receiveShadow = true; g.add(cap);
        const count = Math.max(2, Math.floor(len / 2.2));
        for (let i = 0; i <= count; i++) {
          const px = -len / 2 + (i * len) / count;
          const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.24, height + 0.04, depth + 0.08), pMat);
          pilaster.position.set(px, height / 2 + 0.02, 0); g.add(pilaster);
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.22, 8), railSteel);
          post.position.set(px, height + 0.14, 0); g.add(post);
        }
        const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, len, 8), railSteel);
        rail.rotation.z = Math.PI / 2; rail.position.y = height + 0.25; g.add(rail);
        g.position.set(x, 0, z); g.rotation.y = rotY;
        scene.add(g);
      }
      addParapet(-0.1, -2.35, 8.5, 0.34, 1.00, 0);           // Back parapet (z: -2.52..-2.18 -> supports tampertag at z=-2.22, y=1.06)
      addParapet(-4.2,  0.50, 6.0, 0.34, 1.00, Math.PI / 2); // Left parapet
      addParapet( 4.0,  0.50, 6.0, 0.34, 1.00, Math.PI / 2); // Right parapet
      addParapet(-0.1,  3.35, 8.5, 0.30, 0.26, 0);           // Low front curb + safety rail

      const conduit = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 7.6, 10), railSteel);
      conduit.rotation.z = Math.PI / 2; conduit.position.set(0, 0.35, -2.14); scene.add(conduit);

      // Stairwell Access Bulkhead on back-left (-3.18, 0, -1.55) with textured fire-door, step, porthole, crash-bar & EXIT sign
      const bulkhead = new THREE.Mesh(c16BevelBox(1.36, 2.05, 1.32, 0.02, 0.005), pMat);
      bulkhead.position.set(-3.18, 0, -1.55); bulkhead.castShadow = true; bulkhead.receiveShadow = true; scene.add(bulkhead);
      const bulkCap = new THREE.Mesh(c16BevelBox(1.48, 0.10, 1.44, 0.02, 0.004), capMat);
      bulkCap.position.set(-3.18, 2.04, -1.55); scene.add(bulkCap);
      const doorStep = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.10, 0.34), pMat);
      doorStep.position.set(-3.18, 0.05, -0.74); doorStep.receiveShadow = true; scene.add(doorStep);
      const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.94, 1.78, 0.06), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.45 }));
      doorFrame.position.set(-3.18, 0.96, -0.89); scene.add(doorFrame);
      const doorTex = c16CanvasTex(256, 512, (ctx, w, h) => {
        ctx.fillStyle = '#334155'; ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 1200; i++) {
          ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.08)';
          ctx.fillRect((i * 53) % w, (i * 97) % h, 3, 2);
        }
        ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 6; ctx.strokeRect(18, 24, w - 36, h - 48);
        ctx.strokeRect(30, 190, w - 60, 180);
        // Hazard yellow/black safety stripe along lower door & warning placard
        for (let sx = 0; sx < w; sx += 28) {
          ctx.fillStyle = (sx / 28) % 2 === 0 ? '#eab308' : '#0f172a';
          ctx.fillRect(sx, h - 92, 28, 18);
        }
        ctx.fillStyle = '#facc15'; ctx.fillRect(36, 200, w - 72, 46);
        ctx.fillStyle = '#0f172a'; ctx.font = 'bold 16px sans-serif'; ctx.fillText('ROOF ACCESS', 66, 222);
        ctx.font = 'bold 12px monospace'; ctx.fillText('AUTHORIZED ONLY', 62, 238);
      });
      const doorNorm = c16NormalTex(128, 256, (x, y) => ((x < 8 || x > 120 || y % 64 < 3) ? -0.45 : 0.05), 1.6);
      const accessDoor = new THREE.Mesh(new THREE.BoxGeometry(0.82, 1.68, 0.045),
        new THREE.MeshStandardMaterial({ map: doorTex, normalMap: doorNorm, metalness: 0.52, roughness: 0.44 }));
      accessDoor.position.set(-3.18, 0.95, -0.87); scene.add(accessDoor);
      const doorWindow = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.32, 0.052), new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfde047, emissiveIntensity: 0.55 }));
      doorWindow.position.set(-3.18, 1.38, -0.865); scene.add(doorWindow);
      const crashBar = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.045, 0.06), railSteel);
      crashBar.position.set(-3.18, 0.92, -0.835); scene.add(crashBar);
      const kickPlate = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.22, 0.05), railSteel);
      kickPlate.position.set(-3.18, 0.22, -0.865); scene.add(kickPlate);
      const exitTex = c16CanvasTex(128, 48, ctx => {
        ctx.fillStyle = '#064e3b'; ctx.fillRect(0, 0, 128, 48);
        ctx.strokeStyle = '#34d399'; ctx.lineWidth = 3; ctx.strokeRect(3, 3, 122, 42);
        ctx.fillStyle = '#6ee7b7'; ctx.font = 'bold 22px monospace'; ctx.fillText('EXIT', 36, 32);
      });
      const exitSign = c16FrontDecal(0.32, 0.12, exitTex, -0.85, 1.88, 0x34d399, 0.85);
      exitSign.position.x = -3.18; scene.add(exitSign);
      const doorLight = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.07, 0.08),
        new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 0.95 }));
      doorLight.position.set(-3.18, 2.02, -0.85); scene.add(doorLight);

      // Rugged Hard-Shell Drone Transport Suitcase resting on terrace near stairwell door (-2.42, 0, -0.58)
      const dCaseG = new THREE.Group();
      const dCaseNorm = c16NormalTex(128, 128, (x, y) => ((x % 24 < 6) ? 0.35 : 0), 1.8);
      const dCaseMat = new THREE.MeshStandardMaterial({ color: 0x1e242e, normalMap: dCaseNorm, roughness: 0.52, metalness: 0.22 });
      const dCaseBody = new THREE.Mesh(c16BevelBox(0.62, 0.21, 0.44, 0.025, 0.008), dCaseMat);
      dCaseG.add(dCaseBody);
      [-0.18, 0.18].forEach(lx => {
        const latch = new THREE.Mesh(c16BevelBox(0.055, 0.068, 0.020, 0.004, 0.002), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 }));
        latch.position.set(lx, 0.11, 0.224); dCaseG.add(latch);
      });
      const dHandle = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.012, 8, 16, Math.PI), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
      dHandle.rotation.x = Math.PI / 2; dHandle.position.set(0, 0.105, 0.225); dCaseG.add(dHandle);
      const dStencil = c16CanvasTex(256, 160, ctx => {
        ctx.fillStyle = '#181e28'; ctx.fillRect(0, 0, 256, 160);
        ctx.strokeStyle = '#eab308'; ctx.lineWidth = 4; ctx.strokeRect(12, 12, 232, 136);
        ctx.fillStyle = '#facc15'; ctx.font = 'bold 22px sans-serif'; ctx.fillText('DRONE FLIGHT CASE', 22, 62);
        ctx.fillStyle = '#cbd5e1'; ctx.font = 'bold 14px monospace'; ctx.fillText('UAV RECON // WATERPROOF', 26, 102);
      });
      dCaseG.add(c16TopDecal(0.46, 0.30, dStencil, 0.212));
      c16Shadow(dCaseG, 0, 0.002, 0, 0.72, 0.54, 0.44);
      dCaseG.position.set(-2.42, 0, -0.58); dCaseG.rotation.y = 0.22; scene.add(dCaseG);

      // HVAC Chiller unit on back-left clear of bulkhead & field table
      const hvac = new THREE.Mesh(c16BevelBox(1.30, 1.10, 0.92, 0.02, 0.004), new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.45, roughness: 0.55 }));
      hvac.position.set(-1.92, 0, -1.52); hvac.castShadow = true; hvac.receiveShadow = true; scene.add(hvac);
      const fanGrill = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.30, 0.04, 18), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
      fanGrill.position.set(-1.92, 1.12, -1.52); scene.add(fanGrill);

      // Night Skyline (Varied towers, yellow windows ONLY, cratered crescent moon, stars, blinking red aviation beacons)
      const starGeo = new THREE.BufferGeometry();
      const starPos = [];
      for (let i = 0; i < 240; i++) {
        starPos.push((Math.sin(i * 71) * 28), 7 + Math.abs(Math.cos(i * 43)) * 18, -14 - Math.abs(Math.sin(i * 19)) * 18);
      }
      starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
      scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xe2e8f0, size: 0.12 })));

      const moonTex = c16CanvasTex(128, 128, ctx => {
        ctx.clearRect(0, 0, 128, 128);
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath(); ctx.arc(64, 64, 44, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(217, 179, 108, 0.35)';
        ctx.beginPath(); ctx.arc(46, 58, 7, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(54, 82, 5, 0, Math.PI * 2); ctx.fill();
        ctx.globalCompositeOperation = 'destination-out';
        ctx.beginPath(); ctx.arc(82, 54, 38, 0, Math.PI * 2); ctx.fill();
      });
      const moon = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6),
        new THREE.MeshBasicMaterial({ map: moonTex, transparent: true }));
      moon.position.set(5.4, 4.8, -15.5); moon.lookAt(0, 2.0, 3.0); scene.add(moon);

      const towers = [
        [-8.5, -11, 2.6, 6.4, '#172033'], [-5.2, -13, 3.0, 7.6, '#131a29'],
        [-1.0, -14, 3.4, 6.0, '#1b2436'], [2.9, -12, 2.6, 6.6, '#141c2b'],
        [8.0, -11, 3.0, 5.8, '#1a2334'], [10.6, -9, 2.4, 5.2, '#151d2d']
      ];
      towers.forEach(([tx, tz, tw, th, col], ti) => {
        const winTex = c16CanvasTex(128, 256, ctx => {
          ctx.fillStyle = col; ctx.fillRect(0, 0, 128, 256);
          for (let wy = 16; wy < 240; wy += 18) for (let wx = 12; wx < 114; wx += 18) {
            ctx.fillStyle = ((wx + wy + ti * 7) % 5 !== 0) ? '#facc15' : '#0b101b';
            ctx.fillRect(wx, wy, 10, 10);
          }
        });
        const b = new THREE.Mesh(new THREE.BoxGeometry(tw, th, tw),
          new THREE.MeshStandardMaterial({ map: winTex, emissiveMap: winTex, emissive: 0x332908, emissiveIntensity: 0.45, roughness: 0.7 }));
        b.position.set(tx, th / 2 - 2.4, tz); scene.add(b);
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.1, 8), new THREE.MeshStandardMaterial({ color: 0x64748b }));
        mast.position.set(tx, th - 1.85, tz); scene.add(mast);
        const beacon = c16Led(0.09, 0xef4444, 1.2);
        beacon.position.set(tx, th - 1.30, tz); beacon.userData.isBlinkLed = true; scene.add(beacon);
      });

      // Folding RF Field Table (top EXACTLY at y = 0.756; left legs inset cleanly clear of crashed drone at [-0.95, 0.01, 0.38])
      const tblMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55 });
      const legMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.3 });
      const fTop = new THREE.Mesh(c16BevelBox(2.05, 0.035, 0.82, 0.015, 0.004), tblMat);
      fTop.position.set(-0.08, 0.721, 0.10); fTop.castShadow = true; fTop.receiveShadow = true; scene.add(fTop);
      addDeskLegs(scene, -0.66, 0.84, -0.22, 0.40, 0.721, legMat);

      // Olive Rugged Pelican Equipment Crate (top EXACTLY at y = 0.440 supporting lipopack, faraday & foam tray!)
      const crateMat = new THREE.MeshStandardMaterial({ color: 0x3f4a3c, normalMap: roofNorm, roughness: 0.72 });
      const crate = new THREE.Mesh(c16BevelBox(1.06, 0.440, 0.68, 0.02, 0.006), crateMat);
      crate.position.set(1.42, 0, -1.10); crate.castShadow = true; crate.receiveShadow = true; scene.add(crate);
      [-0.32, 0.32].forEach(lx => {
        const latch = new THREE.Mesh(c16BevelBox(0.06, 0.075, 0.024, 0.004, 0.002), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 }));
        latch.position.set(1.42 + lx, 0.35, -0.755); scene.add(latch);
      });
      c16Shadow(scene, 1.42, 0.002, -1.10, 1.18, 0.80, 0.45);
    } else {
      // CASE 6: AI DEEPFAKE STUDIO — Hardwood plank floor, 3 pyramid acoustic foam walls, floor-to-ceiling cyan/pink LED strips, side green screen, rich pinboard photos
      const studioWoodTex = makeWoodTex('#5b3821', '#351e0e', 9);
      const studioWoodNorm = makeWoodNormal(9);
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 6.2),
        new THREE.MeshStandardMaterial({ map: studioWoodTex, normalMap: studioWoodNorm, roughness: 0.44, metalness: 0.05 }));
      floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

      // Studio rug under chair/rig
      const rug = new THREE.Mesh(c16BevelBox(2.2, 0.01, 1.5, 0.02, 0.003),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.95 }));
      rug.position.set(0, 0, 0.25); rug.receiveShadow = true; scene.add(rug);

      // 3 Acoustic Foam Soundproof Walls with pyramid wedge normal map
      const foamNorm = c16NormalTex(128, 128, (x, y) => {
        const fx = Math.abs(((x % 16) / 8) - 1), fy = Math.abs(((y % 16) / 8) - 1);
        return Math.min(fx, fy) * 0.9;
      }, 2.4, 8, 5);
      const foamMat = new THREE.MeshStandardMaterial({ color: 0x181c24, normalMap: foamNorm, roughness: 0.92 });
      const bWall = new THREE.Mesh(new THREE.BoxGeometry(6.2, 3.6, 0.12), foamMat); bWall.position.set(0, 1.8, -2.56); scene.add(bWall);
      const lWall = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.6, 6.2), foamMat); lWall.position.set(-2.56, 1.8, 0); scene.add(lWall);
      const rWall = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.6, 6.2), foamMat); rWall.position.set(2.56, 1.8, 0); scene.add(rWall);

      // Full-height floor-to-ceiling Neon Pink & Cyan Strip Lights (y = 0 to 3.60!)
      const lStrip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 3.60, 0.04),
        new THREE.MeshStandardMaterial({ color: 0xec4899, emissive: 0xec4899, emissiveIntensity: 1.0 }));
      lStrip.position.set(-2.46, 1.80, -2.46); scene.add(lStrip);
      const rStrip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 3.60, 0.04),
        new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x06b6d4, emissiveIntensity: 1.0 }));
      rStrip.position.set(2.46, 1.80, -2.46); scene.add(rStrip);

      // Chroma-Key Green Screen on Right Side Wall (behind ringlight)
      const gScreen = new THREE.Mesh(c16BevelBox(0.04, 2.25, 1.95, 0.01, 0.004),
        new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.78 }));
      gScreen.position.set(2.45, 0, -0.35); scene.add(gScreen);

      // Investigation Cork Pin Wall Board on Left Wall with crisp pinned photos, face mesh & red yarn
      const pinTex = c16CanvasTex(512, 320, ctx => {
        ctx.fillStyle = '#b48a5a'; ctx.fillRect(0, 0, 512, 320);
        for (let i = 0; i < 1200; i++) {
          ctx.fillStyle = i % 2 ? 'rgba(60,30,10,0.08)' : 'rgba(255,255,255,0.06)';
          ctx.fillRect((i * 71) % 512, (i * 113) % 320, 2, 2);
        }
        // Photo 1: CFO Headshot w/ green deepfake landmark dots
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(24, 24, 130, 140);
        ctx.fillStyle = '#1e293b'; ctx.fillRect(34, 34, 110, 96);
        ctx.fillStyle = '#eab308'; ctx.beginPath(); ctx.arc(89, 76, 22, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#334155'; ctx.fillRect(58, 102, 62, 28);
        ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 2; ctx.strokeRect(64, 52, 50, 50);
        ctx.fillStyle = '#0f172a'; ctx.font = 'bold 12px monospace'; ctx.fillText('TARGET: CFO MESH', 30, 152);
        // Photo 2: Voice Spectrogram Plot
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(190, 28, 150, 116);
        ctx.fillStyle = '#090d16'; ctx.fillRect(200, 38, 130, 74);
        ctx.fillStyle = '#ec4899';
        for (let b = 0; b < 14; b++) ctx.fillRect(206 + b * 8, 96 - ((b * 19) % 48), 5, (b * 19) % 48);
        ctx.fillStyle = '#0f172a'; ctx.font = 'bold 11px monospace'; ctx.fillText('VOICE CLONE 99%', 202, 134);
        // Photo 3: Wire Transfer Evidence Sheet
        ctx.fillStyle = '#fefce8'; ctx.fillRect(365, 34, 124, 140);
        ctx.fillStyle = '#dc2626'; ctx.font = 'bold 14px monospace'; ctx.fillText('$2.4M WIRE', 378, 66);
        ctx.fillStyle = '#334155'; ctx.font = '11px monospace'; ctx.fillText('KYC BYPASS CAM', 376, 94);
        ctx.fillText('SIP: +1-555-019', 376, 116);
        // Photo 4: Studio Cam Calibration Photo
        ctx.fillStyle = '#f8fafc'; ctx.fillRect(110, 184, 148, 108);
        ctx.fillStyle = '#0f172a'; ctx.fillRect(120, 194, 128, 72);
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2; ctx.strokeRect(142, 206, 84, 48);
        ctx.fillStyle = '#0f172a'; ctx.font = 'bold 11px monospace'; ctx.fillText('GAN EPOCH #480', 124, 282);
        // Red Investigation Yarn connecting cards + Red Pushpins
        ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(89, 36); ctx.lineTo(265, 42); ctx.lineTo(426, 48); ctx.moveTo(89, 36); ctx.lineTo(184, 196); ctx.stroke();
        [[89, 36], [265, 42], [426, 48], [184, 196]].forEach(([px, py]) => {
          ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(px, py, 6, 0, Math.PI * 2); ctx.fill();
        });
      });
      const pinBoard = new THREE.Mesh(c16BevelBox(0.04, 0.86, 1.38, 0.01, 0.004),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 }));
      pinBoard.position.set(-2.46, 1.05, -0.60); scene.add(pinBoard);
      const pinDecal = c16FrontDecal(1.30, 0.78, pinTex, 0.025);
      pinDecal.rotation.y = Math.PI / 2; pinDecal.position.set(-2.435, 1.48, -0.60); scene.add(pinDecal);

      // Studio Desk (top EXACTLY at y = 0.760)
      const deskMat = new THREE.MeshStandardMaterial({ map: studioWoodTex, normalMap: studioWoodNorm, roughness: 0.45 });
      const legMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.75, roughness: 0.35 });
      const stDesk = new THREE.Mesh(c16BevelBox(2.46, 0.045, 0.94, 0.02, 0.004), deskMat);
      stDesk.position.set(0.04, 0.715, 0); stDesk.castShadow = true; stDesk.receiveShadow = true; scene.add(stDesk);
      addDeskLegs(scene, -1.10, 1.18, -0.40, 0.40, 0.715, legMat);

      // Softbox Lights grounded with 3 outward-splayed tripod feet + center collar
      [[-2.10, -1.75, 0.55], [2.10, -1.75, -0.55]].forEach(([sx, sz, ry]) => {
        const sb = new THREE.Group();
        const sbMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.3 });
        addTripodLegs(sb, 0.24, 0.44, 0.012, sbMat);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 1.38, 10), sbMat);
        pole.position.y = 1.12; sb.add(pole);
        const box = new THREE.Mesh(c16BevelBox(0.46, 0.36, 0.24, 0.01, 0.003), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 }));
        box.position.set(0, 1.66, 0); sb.add(box);
        const diff = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.32),
          new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff7ed, emissiveIntensity: 0.95 }));
        diff.position.set(0, 1.84, 0.125); sb.add(diff);
        c16Shadow(sb, 0, 0.002, 0, 0.56, 0.56, 0.38);
        sb.position.set(sx, 0, sz); sb.rotation.y = ry; scene.add(sb);
      });
    }
    if (cid === 4) {
      const benchL = new THREE.PointLight(0xfffbeb, 0.75, 5.5);
      benchL.position.set(0, 2.1, 0.1); scene.add(benchL);
    } else if (cid === 5) {
      const moonL = new THREE.PointLight(0x93c5fd, 0.55, 10.0);
      moonL.position.set(2.5, 4.5, -3.0); scene.add(moonL);
      const tableL = new THREE.PointLight(0xfef08a, 0.50, 4.5);
      tableL.position.set(-1.4, 1.2, 0.8); scene.add(tableL);
    } else {
      const pinkL = new THREE.PointLight(0xec4899, 0.55, 5.0);
      pinkL.position.set(-2.0, 2.0, -1.6); scene.add(pinkL);
      const cyanL = new THREE.PointLight(0x06b6d4, 0.55, 5.0);
      cyanL.position.set(2.0, 2.0, -1.6); scene.add(cyanL);
      const keyL = new THREE.PointLight(0xfff7ed, 0.65, 5.5);
      keyL.position.set(0, 2.3, 0.9); scene.add(keyL);
    }
  }

  // ===========================================================================
  // CASES 4-6 EVIDENCE OBJECTS (All floating/crude props upgraded!)
  // ===========================================================================
  function buildCases456Evidence(evidenceItems) {
    evidenceItems.forEach(ev => {
      const group = new THREE.Group();
      group.userData = { isEvidence: true, id: ev.id, name: ev.name, desc: ev.desc };

      if (ev.id === 'skimmer' || ev.id === 'pinhole' || ev.id === 'msr' || ev.id === 'gsmmodule') {
        const isSkim = ev.id === 'skimmer', isPin = ev.id === 'pinhole', isMsr = ev.id === 'msr';
        if (ev.id === 'gsmmodule') {
          const pcbTex = c16CanvasTex(192, 160, ctx => {
            ctx.fillStyle = '#064e3b'; ctx.fillRect(0, 0, 192, 160);
            ctx.strokeStyle = '#34d399'; ctx.lineWidth = 2;
            for (let t = 16; t < 176; t += 18) { ctx.beginPath(); ctx.moveTo(12, t); ctx.lineTo(180, t); ctx.stroke(); }
            ctx.fillStyle = '#facc15'; ctx.font = 'bold 14px monospace'; ctx.fillText('SIM800L GSM', 14, 28);
            ctx.fillStyle = '#a7f3d0'; ctx.font = '11px monospace'; ctx.fillText('EXFIL TX // 900MHz', 14, 144);
          });
          const body = new THREE.Mesh(c16BevelBox(0.125, 0.016, 0.10, 0.005, 0.002),
            new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.42 }));
          body.position.y = 0.0; group.add(body);
          group.add(c16TopDecal(0.118, 0.092, pcbTex, 0.017));
          // Metal RF shield can + SIM holder + brass SMA connector + knurled whip antenna
          const can = new THREE.Mesh(c16BevelBox(0.044, 0.014, 0.044, 0.003, 0.001),
            new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.88, roughness: 0.22 }));
          can.position.set(-0.018, 0.016, -0.012); group.add(can);
          const simTray = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.005, 0.032),
            new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.2 }));
          simTray.position.set(-0.025, 0.017, 0.026); group.add(simTray);
          const sma = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.016, 8),
            new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.9, roughness: 0.2 }));
          sma.position.set(0.044, 0.022, -0.032); group.add(sma);
          const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0055, 0.105, 10),
            new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 }));
          ant.position.set(0.044, 0.080, -0.032); group.add(ant);
          const led = c16Led(0.004, 0x22c55e); led.position.set(0.044, 0.018, 0.032); led.userData.isBlinkLed = true; group.add(led);
        } else {
          if (isSkim) {
            // Smoked translucent Metro-Bank cobalt blue shroud contrasting sharply against green ESD mat!
            const shroudMat = new THREE.MeshStandardMaterial({
              color: 0x2563eb, roughness: 0.22, transparent: true, opacity: 0.78, metalness: 0.25
            });
            const innerPcbMat = new THREE.MeshStandardMaterial({ color: 0x064e3b, roughness: 0.5 });
            const copperMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.9, roughness: 0.22 });
            const metalTrim = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.88, roughness: 0.2 });
            const body = new THREE.Mesh(c16BevelBox(0.135, 0.042, 0.115, 0.010, 0.004), shroudMat);
            body.position.y = -0.002; group.add(body);
            // Concealed micro-PCB, copper read coil, and brushed throat bezel visible inside translucent shroud
            const hiddenPcb = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.006, 0.068), innerPcbMat);
            hiddenPcb.position.set(0, 0.014, 0); group.add(hiddenPcb);
            const magCoil = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.004, 8, 16), copperMat);
            magCoil.rotation.x = Math.PI / 2; magCoil.position.set(-0.018, 0.022, 0.010); group.add(magCoil);
            const cardThroat = new THREE.Mesh(c16BevelBox(0.082, 0.014, 0.022, 0.003, 0.002), metalTrim);
            cardThroat.position.set(0, 0.018, 0.052); group.add(cardThroat);
            const led = c16Led(0.0045, 0x38bdf8); led.position.set(0.042, 0.022, 0.025); led.userData.isBlinkLed = true; group.add(led);
          } else {
            const col = isPin ? 0x1e293b : 0x0f172a;
            const body = new THREE.Mesh(
              c16BevelBox(isMsr ? 0.22 : 0.12, isMsr ? 0.05 : 0.036, isMsr ? 0.085 : 0.10, 0.006, 0.003),
              new THREE.MeshStandardMaterial({ color: col, roughness: 0.45, metalness: isMsr ? 0.35 : 0.15 })
            );
            body.position.y = -0.003; group.add(body);
            if (isPin) {
              const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.014, 14),
                new THREE.MeshStandardMaterial({ color: 0x020617, metalness: 0.9, roughness: 0.1 }));
              lens.position.set(0.02, 0.036, 0); group.add(lens);
            }
            const led = c16Led(0.004, 0x22c55e); led.position.set(0.04, 0.036, 0.03); led.userData.isBlinkLed = true; group.add(led);
          }
        }
      } else if (ev.id === 'blankcards' || ev.id === 'schematic' || ev.id === 'receipt' || ev.id === 'rfmap' || ev.id === 'cuesheet') {
        const isCards = ev.id === 'blankcards', isRoll = ev.id === 'receipt';
        if (isRoll) {
          const paperMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.82 });
          const coreMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
          const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.070, 20), paperMat);
          roll.rotation.z = Math.PI / 2; roll.position.set(0, 0.028, -0.04); group.add(roll);
          const core = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.072, 12), coreMat);
          core.rotation.z = Math.PI / 2; core.position.set(0, 0.028, -0.04); group.add(core);
          const strip = new THREE.Mesh(new THREE.BoxGeometry(0.070, 0.0025, 0.145), paperMat);
          strip.position.set(0, 0.0015, 0.045); group.add(strip);
          const rcptTex = c16CanvasTex(160, 280, ctx => {
            ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, 0, 160, 280);
            ctx.fillStyle = '#0f172a'; ctx.font = 'bold 14px monospace'; ctx.fillText('METRO BANK ATM', 16, 28);
            ctx.font = '11px monospace';
            ctx.fillText('ATM #402 // TEST', 16, 52);
            ctx.fillText('CARD: **** 9914', 16, 76);
            ctx.fillText('PIN: BYPASS OK', 16, 100);
            ctx.fillStyle = '#b91c1c'; ctx.font = 'bold 13px monospace'; ctx.fillText('AMT: $800.00', 16, 134);
            ctx.fillStyle = '#0f172a';
            for (let bx = 18; bx < 142; bx += 6) ctx.fillRect(bx, 180, (bx % 12 === 0 ? 4 : 2), 42);
          });
          const rcptDecal = c16TopDecal(0.066, 0.140, rcptTex, 0.0035);
          rcptDecal.position.z = 0.045; group.add(rcptDecal);
        } else if (isCards) {
          const cardTex = c16CanvasTex(256, 384, ctx => {
            ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, 0, 256, 384);
            ctx.fillStyle = '#0f172a'; ctx.fillRect(16, 0, 42, 384); // magnetic stripe
            ctx.fillStyle = '#1d4ed8'; ctx.fillRect(74, 24, 164, 58);
            ctx.fillStyle = '#ffffff'; ctx.font = 'bold 22px sans-serif'; ctx.fillText('EMV CLONE', 90, 62);
            // Large crisp gold 6-contact EMV chip grid
            ctx.fillStyle = '#eab308'; ctx.fillRect(142, 114, 72, 54);
            ctx.strokeStyle = '#713f12'; ctx.lineWidth = 3;
            ctx.strokeRect(142, 114, 72, 54);
            ctx.beginPath(); ctx.moveTo(142, 141); ctx.lineTo(214, 141); ctx.moveTo(166, 114); ctx.lineTo(166, 168); ctx.moveTo(190, 114); ctx.lineTo(190, 168); ctx.stroke();
            ctx.fillStyle = '#dc2626'; ctx.font = 'bold 20px monospace'; ctx.fillText('4532 **** 9914', 74, 252);
            ctx.fillStyle = '#475569'; ctx.font = 'bold 16px monospace'; ctx.fillText('EXP 12/29  TEST', 74, 290);
          });
          for (let i = 0; i < 5; i++) {
            const cy = i * 0.0042 + 0.001;
            const c = new THREE.Mesh(c16BevelBox(0.088, 0.0030, 0.136, 0.005, 0.0005),
              new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28, metalness: 0.08 }));
            c.position.set((i - 2) * 0.006, cy, (i % 2) * 0.005);
            c.rotation.y = (i - 2) * 0.11;
            group.add(c);
            if (i === 4) {
              // 4mm clean clearance above card top (cy + 0.004 -> cy + 0.008) eliminates flicker 100%!
              const cd = c16TopDecal(0.084, 0.130, cardTex, cy + 0.008);
              cd.position.x = (i - 2) * 0.006; cd.position.z = (i % 2) * 0.005; cd.rotation.z = (i - 2) * 0.11;
              group.add(cd);
            }
          }
        } else {
          const docTex = c16CanvasTex(256, 192, ctx => {
            ctx.fillStyle = ev.id === 'schematic' ? '#0f172a' : '#fefce8'; ctx.fillRect(0, 0, 256, 192);
            ctx.strokeStyle = ev.id === 'schematic' ? '#38bdf8' : '#0f172a'; ctx.lineWidth = 2; ctx.strokeRect(12, 12, 232, 168);
            ctx.fillStyle = ev.id === 'schematic' ? '#38bdf8' : '#dc2626';
            ctx.font = 'bold 16px monospace';
            ctx.fillText(ev.id === 'schematic' ? 'ATM PINOUT REV-B' : ev.id === 'rfmap' ? 'SSID / AZIMUTH MAP' : 'EXTORTION SCRIPT', 22, 44);
            ctx.fillStyle = ev.id === 'schematic' ? '#a5f3fc' : '#334155'; ctx.font = '12px monospace';
            ctx.fillText('LINE 1: SPI MOSI -> TAP', 22, 84);
            ctx.fillText('WIRE REF: $2.4M URGENT', 22, 114);
          });
          const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.004, 0.18), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 }));
          sheet.position.y = 0.002; group.add(sheet);
          group.add(c16TopDecal(0.23, 0.17, docTex, 0.005));
        }
      } else if (ev.id === 'solderpcb' || ev.id === 'jtag' || ev.id === 'raspi' || ev.id === 'flightctrl') {
        const isSolder = ev.id === 'solderpcb', isPi = ev.id === 'raspi';
        const pcbMat = new THREE.MeshStandardMaterial({ color: isPi ? 0x15803d : 0x065f46, roughness: 0.42 });
        const pw = isSolder ? 0.165 : 0.11, pd = isSolder ? 0.125 : 0.085;
        const pcbY = isSolder ? 0.015 : 0.0; // elevate PCB cleanly onto heavy microscope stage plate!
        const pcb = new THREE.Mesh(c16BevelBox(pw, 0.007, pd, 0.004, 0.001), pcbMat);
        pcb.position.y = pcbY; group.add(pcb);
        const chip = new THREE.Mesh(new THREE.BoxGeometry(isSolder ? 0.036 : 0.026, 0.009, isSolder ? 0.036 : 0.026),
          new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35 }));
        chip.position.set(0, pcbY + 0.009, 0); group.add(chip);
        if (isSolder) {
          const silkTex = c16CanvasTex(256, 192, ctx => {
            ctx.fillStyle = '#065f46'; ctx.fillRect(0, 0, 256, 192);
            ctx.strokeStyle = '#6ee7b7'; ctx.lineWidth = 2;
            for (let gx = 16; gx < 240; gx += 26) { ctx.beginPath(); ctx.moveTo(gx, 14); ctx.lineTo(gx + 16, 178); ctx.stroke(); }
            ctx.fillStyle = '#fde047'; ctx.font = 'bold 14px monospace'; ctx.fillText('MOD-ATM-READER v3', 18, 28);
            ctx.fillStyle = '#f8fafc'; ctx.font = '11px monospace'; ctx.fillText('SPI_TAP  SDA  SCK', 18, 172);
          });
          group.add(c16TopDecal(0.156, 0.116, silkTex, pcbY + 0.009));
          for (let hp = 0; hp < 6; hp++) {
            const pin = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.014, 0.004),
              new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.9, roughness: 0.2 }));
            pin.position.set(-0.05 + hp * 0.02, pcbY + 0.012, -0.048); group.add(pin);
          }
          [0xef4444, 0x38bdf8, 0xfacc15].forEach((wc, wi) => {
            const jWire = new THREE.Mesh(new THREE.TorusGeometry(0.032 + wi * 0.008, 0.0022, 6, 16, Math.PI),
              new THREE.MeshStandardMaterial({ color: wc, roughness: 0.45 }));
            jWire.rotation.y = wi * 0.4; jWire.position.set(0.015, pcbY + 0.009, 0.015 - wi * 0.01); group.add(jWire);
          });

          // BIG Benchtop Digital / Stereo PCB Inspection Microscope directly over MODIFIED READER PCB!
          const mBaseMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35, metalness: 0.15 });
          const mDarkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.38, metalness: 0.55 });
          const mChromeMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.88, roughness: 0.2 });
          // Heavy white die-cast microscope base stage cleanly holding PCB (z = -0.13..+0.09 -> clear of d_soda!)
          const stageBase = new THREE.Mesh(c16BevelBox(0.21, 0.015, 0.22, 0.012, 0.003), mBaseMat);
          stageBase.position.set(0, 0, -0.02); group.add(stageBase);
          [-0.088, 0.088].forEach(cx => {
            const clip = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.004, 0.045), mChromeMat);
            clip.position.set(cx, 0.020, 0); group.add(clip);
          });
          // Tall vertical chrome stand column + focus block + rotary focus knobs
          const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.38, 14), mChromeMat);
          pillar.position.set(0, 0.20, -0.105); group.add(pillar);
          const armCollar = new THREE.Mesh(c16BevelBox(0.056, 0.068, 0.070, 0.008, 0.003), mDarkMat);
          armCollar.position.set(0, 0.22, -0.095); group.add(armCollar);
          [-0.042, 0.042].forEach(kx => {
            const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.024, 14), mChromeMat);
            knob.rotation.z = Math.PI / 2; knob.position.set(kx, 0.25, -0.095); group.add(knob);
          });
          // Horizontal optical boom + binocular stereo head + objective lens cone + LED ring over PCB + 7-inch LCD screen!
          const boomArm = new THREE.Mesh(c16BevelBox(0.052, 0.042, 0.13, 0.006, 0.002), mDarkMat);
          boomArm.position.set(0, 0.24, -0.045); group.add(boomArm);
          const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.022, 0.075, 16), mDarkMat);
          turret.position.set(0, 0.205, 0.0); group.add(turret);
          const ledHalo = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.005, 8, 20),
            new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0xbae6fd, emissiveIntensity: 0.95 }));
          ledHalo.rotation.x = Math.PI / 2; ledHalo.position.set(0, 0.165, 0.0); group.add(ledHalo);
          // Dual angled stereo eyepieces
          [-0.022, 0.022].forEach(ex => {
            const ep = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.013, 0.085, 12), mDarkMat);
            ep.rotation.x = 0.58; ep.position.set(ex, 0.305, 0.025); group.add(ep);
          });
          // Top-mounted 7-inch digital LCD inspection display showing magnified SPI solder pads!
          const lcdBez = new THREE.Mesh(c16BevelBox(0.16, 0.105, 0.018, 0.006, 0.002), mDarkMat);
          lcdBez.position.set(0, 0.285, -0.045); lcdBez.rotation.x = -0.22; group.add(lcdBez);
          const lcdTex = c16CanvasTex(256, 160, ctx => {
            ctx.fillStyle = '#04120b'; ctx.fillRect(0, 0, 256, 160);
            ctx.strokeStyle = '#22c55e'; ctx.lineWidth = 3;
            ctx.strokeRect(8, 8, 240, 144);
            ctx.fillStyle = '#facc15'; ctx.font = 'bold 14px monospace'; ctx.fillText('SPI PINOUT ZOOM 40X', 20, 30);
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4;
            for (let p = 0; p < 5; p++) { ctx.strokeRect(32 + p * 42, 62, 22, 46); }
            ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(128, 84, 14, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#4ade80'; ctx.font = '12px monospace'; ctx.fillText('SOLDER BRIDGE LOCKED', 20, 140);
          });
          const lcdScr = c16FrontDecal(0.145, 0.088, lcdTex, -0.032, 0.335, 0xffffff, 0.55);
          lcdScr.rotation.x = -0.22; group.add(lcdScr);

          // Grounded soldering iron cradle stand & brass sponge tray to the left (neutral charcoal/brass)
          const cradleBase = new THREE.Mesh(c16BevelBox(0.085, 0.016, 0.12, 0.006, 0.002), mDarkMat);
          cradleBase.position.set(-0.175, 0, 0.06); group.add(cradleBase);
          const sponge = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.008, 0.045), new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.9 }));
          sponge.position.set(-0.175, 0.018, 0.08); group.add(sponge);
          const springCage = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.026, 0.09, 10, 1, true), mChromeMat);
          springCage.rotation.x = 0.55; springCage.position.set(-0.175, 0.062, 0.035); group.add(springCage);
          const iron = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.009, 0.16, 12), mDarkMat);
          iron.rotation.x = 0.55; iron.position.set(-0.175, 0.086, 0.022); group.add(iron);
        }
        const led = c16Led(0.0035, isPi ? 0x22c55e : 0xf59e0b); led.position.set(pw * 0.35, pcbY + 0.010, pd * 0.35); led.userData.isBlinkLed = true; group.add(led);
      } else if (ev.id === 'drone') {
        const carbonTex = c16CanvasTex(128, 128, (ctx, w, h) => {
          ctx.fillStyle = '#111827'; ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#1f2937';
          for (let y = 0; y < h; y += 8) for (let x = (y % 16 ? 4 : 0); x < w; x += 8) ctx.fillRect(x, y, 4, 4);
        });
        const carbonMat = new THREE.MeshStandardMaterial({ map: carbonTex, roughness: 0.36, metalness: 0.55 });
        const trimMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.82, roughness: 0.25 });
        const skidMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.65 });
        // Landing skids cleanly resting on rooftop floor y = 0.000
        [-0.085, 0.085].forEach(sx => {
          const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.24, 8), skidMat);
          skid.rotation.x = Math.PI / 2; skid.position.set(sx, 0.000, 0); group.add(skid);
          [-0.06, 0.06].forEach(sz => {
            const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.055, 8), skidMat);
            strut.position.set(sx * 0.85, 0.025, sz); strut.rotation.z = sx > 0 ? 0.28 : -0.28; group.add(strut);
          });
        });
        // Sculpted carbon fuselage canopy + camera nose + status decal
        const lowerFrame = new THREE.Mesh(c16BevelBox(0.16, 0.032, 0.22, 0.025, 0.004), carbonMat);
        lowerFrame.position.y = 0.044; group.add(lowerFrame);
        const canopy = new THREE.Mesh(c16BevelBox(0.135, 0.030, 0.175, 0.035, 0.008),
          new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3, metalness: 0.45 }));
        canopy.position.set(0, 0.070, -0.008); group.add(canopy);
        const dTex = c16CanvasTex(128, 128, ctx => {
          ctx.fillStyle = '#1e293b'; ctx.fillRect(0, 0, 128, 128);
          ctx.fillStyle = '#ef4444'; ctx.fillRect(10, 16, 108, 14);
          ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 16px monospace'; ctx.fillText('DRONE-04', 20, 62);
          ctx.fillStyle = '#38bdf8'; ctx.font = '12px monospace'; ctx.fillText('5.8GHz RX', 24, 92);
        });
        group.add(c16TopDecal(0.10, 0.12, dTex, 0.102));
        const noseCam = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 12), new THREE.MeshStandardMaterial({ color: 0x020617, metalness: 0.9, roughness: 0.1 }));
        noseCam.position.set(0, 0.056, 0.115); group.add(noseCam);
        [[-0.21, -0.21], [0.21, -0.21], [-0.21, 0.21], [0.21, 0.21]].forEach(([ax, az], idx) => {
          const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.012, 0.28, 10), carbonMat);
          arm.rotation.x = Math.PI / 2;
          arm.rotation.z = (idx === 0 || idx === 3) ? -Math.PI / 4 : Math.PI / 4;
          arm.position.set(ax * 0.54, 0.062, az * 0.54);
          group.add(arm);
          const motorPod = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.020, 0.026, 14), trimMat);
          motorPod.position.set(ax, 0.062, az); group.add(motorPod);
          const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.018, 14),
            new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.78, roughness: 0.25 }));
          bell.position.set(ax, 0.080, az); group.add(bell);
          const propLen = idx === 2 ? 0.075 : 0.21;
          const blade = new THREE.Mesh(c16BevelBox(propLen, 0.003, 0.022, 0.006, 0.001), carbonMat);
          blade.position.set(ax, 0.092, az); blade.rotation.y = idx * 0.95; group.add(blade);
        });
        c16Shadow(group, 0, 0.001, 0, 0.56, 0.56, 0.44);
      } else if (ev.id === 'pineapple' || ev.id === 'yagi' || ev.id === 'fieldtablet' || ev.id === 'lipopack' || ev.id === 'gimbal' || ev.id === 'faraday' || ev.id === 'tampertag') {
        if (ev.id === 'yagi') {
          const metalMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.25 });
          const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });
          addTripodLegs(group, 0.075, 0.11, 0.005, darkMat);
          const head = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.032, 10), darkMat);
          head.position.y = 0.122; group.add(head);
          const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.42, 10), metalMat);
          boom.rotation.x = Math.PI / 2; boom.position.set(0, 0.135, 0); group.add(boom);
          [-0.16, -0.07, 0.02, 0.10, 0.17].forEach((ez, ei) => {
            const el = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.24 - ei * 0.025, 8), metalMat);
            el.rotation.z = Math.PI / 2; el.position.set(0, 0.135, ez); group.add(el);
          });
        } else if (ev.id === 'fieldtablet') {
          const tab = new THREE.Mesh(c16BevelBox(0.24, 0.016, 0.16, 0.01, 0.003), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 }));
          group.add(tab);
          const wfTex = c16CanvasTex(256, 160, ctx => {
            ctx.fillStyle = '#040a16'; ctx.fillRect(0, 0, 256, 160);
            ctx.fillStyle = '#38bdf8'; ctx.font = 'bold 14px monospace'; ctx.fillText('KISMET 5GHz // WATERFALL', 14, 24);
            ctx.fillStyle = '#22c55e';
            for (let b = 0; b < 18; b++) ctx.fillRect(14 + b * 13, 140 - ((b * 37) % 85), 9, (b * 37) % 85);
          });
          group.add(c16TopDecal(0.21, 0.135, wfTex, 0.017, 0xffffff, 0.4));
        } else if (ev.id === 'lipopack') {
          const packNorm = c16NormalTex(128, 128, (x, y) => Math.sin(x * 0.35) * 0.12, 1.2);
          const pack = new THREE.Mesh(c16BevelBox(0.18, 0.075, 0.11, 0.01, 0.003),
            new THREE.MeshStandardMaterial({ color: 0x1d4ed8, normalMap: packNorm, roughness: 0.42 }));
          group.add(pack);
          const lblTex = c16CanvasTex(192, 112, ctx => {
            ctx.fillStyle = '#1e3a8a'; ctx.fillRect(0, 0, 192, 112);
            ctx.fillStyle = '#facc15'; ctx.fillRect(8, 8, 176, 28);
            ctx.fillStyle = '#0f172a'; ctx.font = 'bold 18px sans-serif'; ctx.fillText('6S 22.2V LIPO', 18, 28);
            ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 15px monospace'; ctx.fillText('22000mAh 30C', 18, 66);
            ctx.fillStyle = '#fca5a5'; ctx.font = 'bold 12px monospace'; ctx.fillText('HIGH DISCHARGE', 18, 92);
          });
          group.add(c16TopDecal(0.155, 0.088, lblTex, 0.076));
          // Red & black silicone leads + yellow XT60 connector + white balance plug
          [[-0.014, 0xdc2626], [0.014, 0x0f172a]].forEach(([wz, wcol]) => {
            const lead = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.08, 8), new THREE.MeshStandardMaterial({ color: wcol }));
            lead.rotation.z = Math.PI / 2; lead.position.set(0.125, 0.036, wz); group.add(lead);
          });
          const xt60 = new THREE.Mesh(c16BevelBox(0.022, 0.014, 0.032, 0.003, 0.001), new THREE.MeshStandardMaterial({ color: 0xeab308 }));
          xt60.position.set(0.17, 0.028, 0); group.add(xt60);
          const jst = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.010, 0.022), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
          jst.position.set(0.105, 0.020, 0.036); group.add(jst);
        } else if (ev.id === 'faraday') {
          const rfNorm = c16NormalTex(128, 128, (x, y) => ((Math.floor(x / 8) + Math.floor(y / 8)) % 2) * 0.25, 1.8);
          const pouchTex = c16CanvasTex(192, 240, ctx => {
            ctx.fillStyle = '#475569'; ctx.fillRect(0, 0, 192, 240);
            ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2;
            for (let g = 0; g < 240; g += 16) { ctx.beginPath(); ctx.moveTo(0, g); ctx.lineTo(192, g); ctx.stroke(); }
            ctx.fillStyle = '#0f172a'; ctx.fillRect(24, 92, 144, 62);
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3; ctx.strokeRect(24, 92, 144, 62);
            ctx.fillStyle = '#facc15'; ctx.font = 'bold 16px monospace'; ctx.fillText('RF SHIELDING', 34, 118);
            ctx.fillStyle = '#ef4444'; ctx.font = 'bold 13px monospace'; ctx.fillText('FARADAY -110dB', 32, 140);
          });
          const bag = new THREE.Mesh(c16BevelBox(0.22, 0.022, 0.27, 0.014, 0.004),
            new THREE.MeshStandardMaterial({ color: 0x475569, normalMap: rfNorm, metalness: 0.45, roughness: 0.5 }));
          group.add(bag);
          group.add(c16TopDecal(0.20, 0.25, pouchTex, 0.024));
          const velcroFlap = new THREE.Mesh(c16BevelBox(0.21, 0.008, 0.068, 0.006, 0.002),
            new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 }));
          velcroFlap.position.set(0, 0.023, -0.095); group.add(velcroFlap);
        } else if (ev.id === 'tampertag') {
          // Larger, unmistakable bright safety-yellow tamper seal tag + cut cable splayed cleanly on back parapet coping (y = 1.058, offset -0.002)
          const tagTex = c16CanvasTex(256, 160, ctx => {
            ctx.fillStyle = '#facc15'; ctx.fillRect(0, 0, 256, 160);
            ctx.fillStyle = '#0f172a'; ctx.fillRect(8, 8, 240, 34);
            ctx.fillStyle = '#facc15'; ctx.font = 'bold 18px monospace'; ctx.fillText('SECURITY SEAL // CUT', 18, 31);
            ctx.fillStyle = '#b91c1c'; ctx.font = 'bold 26px monospace'; ctx.fillText('#88412-BRK', 26, 86);
            ctx.fillStyle = '#0f172a';
            for (let bx = 24; bx < 232; bx += 9) ctx.fillRect(bx, 108, (bx % 18 === 0 ? 5 : 3), 36);
          });
          const tag = new THREE.Mesh(c16BevelBox(0.185, 0.024, 0.110, 0.008, 0.003),
            new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0x422006, emissiveIntensity: 0.25, roughness: 0.38 }));
          tag.position.y = -0.002; group.add(tag);
          group.add(c16TopDecal(0.174, 0.100, tagTex, 0.024));
          const wireMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.22 });
          const wire1 = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.005, 8, 18, Math.PI * 0.98), wireMat);
          wire1.rotation.x = Math.PI / 2; wire1.position.set(0.118, 0.008, -0.014); group.add(wire1);
          const wire2 = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.095, 8), wireMat);
          wire2.rotation.z = Math.PI / 2; wire2.rotation.y = 0.42; wire2.position.set(0.115, 0.008, 0.042); group.add(wire2);
        } else if (ev.id === 'gimbal') {
          // Detailed 3-axis Drone Gimbal Camera Payload (min.y = 0 -> grounded cleanly)
          const aluMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.88, roughness: 0.24 });
          const camMat = new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.55, roughness: 0.35 });
          const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.9, roughness: 0.2 });
          // Quick-release vibration damping base plate + 4 black damper balls
          const basePlate = new THREE.Mesh(c16BevelBox(0.086, 0.008, 0.086, 0.008, 0.002), aluMat);
          basePlate.position.y = 0.0; group.add(basePlate);
          [[-0.028, -0.028], [0.028, -0.028], [-0.028, 0.028], [0.028, 0.028]].forEach(([dx, dz]) => {
            const damp = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 8), camMat);
            damp.position.set(dx, 0.012, dz); group.add(damp);
          });
          const upperPlate = new THREE.Mesh(c16BevelBox(0.072, 0.007, 0.072, 0.006, 0.002), camMat);
          upperPlate.position.y = 0.018; group.add(upperPlate);
          // Yaw motor drum + L-shaped CNC aluminum pitch/roll yoke arm
          const yawMotor = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.018, 16), aluMat);
          yawMotor.position.y = 0.033; group.add(yawMotor);
          const armV = new THREE.Mesh(c16BevelBox(0.014, 0.068, 0.022, 0.004, 0.001), aluMat);
          armV.position.set(-0.040, 0.030, -0.005); group.add(armV);
          const pitchMotor = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.014, 14), camMat);
          pitchMotor.rotation.z = Math.PI / 2; pitchMotor.position.set(-0.046, 0.076, 0); group.add(pitchMotor);
          // Matte-black rectangular 4K cinema camera body + gold lens collar + stepped prime optics + status LED
          const camBody = new THREE.Mesh(c16BevelBox(0.062, 0.052, 0.056, 0.008, 0.003), camMat);
          camBody.position.set(0.002, 0.050, 0); group.add(camBody);
          const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.038, 20), camMat);
          barrel.rotation.x = Math.PI / 2; barrel.position.set(0.002, 0.076, 0.042); group.add(barrel);
          const goldRing = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.005, 20), goldMat);
          goldRing.rotation.x = Math.PI / 2; goldRing.position.set(0.002, 0.076, 0.056); group.add(goldRing);
          const lensGlass = new THREE.Mesh(new THREE.SphereGeometry(0.022, 14, 10),
            new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.92, roughness: 0.05 }));
          lensGlass.scale.set(1, 1, 0.25); lensGlass.position.set(0.002, 0.076, 0.061); group.add(lensGlass);
          const recLed = c16Led(0.004, 0xef4444); recLed.position.set(0.024, 0.092, 0.029); recLed.userData.isBlinkLed = true; group.add(recLed);
        } else {
          // pineapple
          const p = new THREE.Mesh(c16BevelBox(0.14, 0.036, 0.09, 0.006, 0.003), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45 }));
          group.add(p);
          [-0.05, 0.05].forEach(ax => {
            const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.005, 0.14, 8), new THREE.MeshStandardMaterial({ color: 0x111827 }));
            ant.position.set(ax, 0.10, -0.04); group.add(ant);
          });
          const led = c16Led(0.004, 0x38bdf8); led.position.set(0, 0.038, 0.03); led.userData.isBlinkLed = true; group.add(led);
        }
      } else if (ev.id === 'ganmonitor' || ev.id === 'audioiface' || ev.id === 'voipbox' || ev.id === 'capturecard' || ev.id === 'nvme') {
        if (ev.id === 'ganmonitor') {
          const standMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.25 });
          group.add(new THREE.Mesh(c16BevelBox(0.28, 0.012, 0.18, 0.01, 0.002), standMat));
          const neck = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.16, 0.025), standMat);
          neck.position.set(0, 0.09, -0.04); group.add(neck);
          const bez = new THREE.Mesh(c16BevelBox(0.72, 0.42, 0.022, 0.012, 0.003), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 }));
          bez.position.set(0, 0.14, -0.01); group.add(bez);
          const gTex = c16CanvasTex(512, 288, ctx => {
            ctx.fillStyle = '#070b14'; ctx.fillRect(0, 0, 512, 288);
            // Header bar
            ctx.fillStyle = '#111827'; ctx.fillRect(0, 0, 512, 34);
            ctx.fillStyle = '#ec4899'; ctx.font = 'bold 15px monospace'; ctx.fillText('NEURAL-SYNC STUDIO // EPOCH 4,820', 14, 22);
            ctx.fillStyle = '#22c55e'; ctx.font = 'bold 13px monospace'; ctx.fillText('[LIVE VOICE-SWAP]', 368, 22);
            // Left: Wireframe Face Landmark Mesh Panel
            ctx.fillStyle = '#0f172a'; ctx.fillRect(14, 44, 152, 126);
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.5; ctx.strokeRect(14, 44, 152, 126);
            ctx.strokeStyle = '#22d3ee'; ctx.beginPath(); ctx.ellipse(90, 102, 34, 46, 0, 0, Math.PI * 2); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(56, 98); ctx.lineTo(124, 98); ctx.moveTo(90, 56); ctx.lineTo(90, 148); ctx.stroke();
            ctx.fillStyle = '#4ade80';
            [[76,88],[104,88],[90,108],[76,126],[104,126],[90,130]].forEach(([px,py]) => { ctx.fillRect(px-2,py-2,4,4); });
            ctx.fillStyle = '#94a3b8'; ctx.font = '11px monospace'; ctx.fillText('68-PT LANDMARKS', 34, 164);
            // Center: Loss Convergence Curve Chart
            ctx.fillStyle = '#0f172a'; ctx.fillRect(178, 44, 174, 126);
            ctx.strokeStyle = '#334155'; ctx.lineWidth = 1;
            for (let gx = 198; gx < 350; gx += 28) { ctx.beginPath(); ctx.moveTo(gx, 48); ctx.lineTo(gx, 164); ctx.stroke(); }
            for (let gy = 64; gy < 166; gy += 24) { ctx.beginPath(); ctx.moveTo(182, gy); ctx.lineTo(348, gy); ctx.stroke(); }
            ctx.strokeStyle = '#ec4899'; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.moveTo(184, 62); ctx.lineTo(220, 88); ctx.lineTo(260, 118); ctx.lineTo(305, 136); ctx.lineTo(344, 146); ctx.stroke();
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(184, 78); ctx.lineTo(225, 108); ctx.lineTo(268, 126); ctx.lineTo(310, 142); ctx.lineTo(344, 152); ctx.stroke();
            ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 11px monospace'; ctx.fillText('LOSS: 0.014  99.2%', 188, 60);
            // Right: Lip-Sync Audio Meter & Target Frame Status
            ctx.fillStyle = '#0f172a'; ctx.fillRect(364, 44, 134, 126);
            ctx.fillStyle = '#facc15'; ctx.font = 'bold 12px monospace'; ctx.fillText('CFO VOICE MATCH', 374, 64);
            for (let b = 0; b < 8; b++) {
              ctx.fillStyle = b > 5 ? '#ef4444' : '#22c55e';
              ctx.fillRect(376 + b * 14, 144 - ((b * 13 + 24) % 58), 9, (b * 13 + 24) % 58);
            }
            // Bottom NLE Multi-Track Audio + Mask Timeline + Playhead
            ctx.fillStyle = '#111827'; ctx.fillRect(14, 182, 484, 92);
            ctx.fillStyle = '#2563eb'; ctx.fillRect(62, 190, 424, 20);
            ctx.fillStyle = '#a855f7'; ctx.fillRect(62, 216, 424, 20);
            ctx.fillStyle = '#059669'; ctx.fillRect(62, 242, 424, 22);
            ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 11px monospace';
            ctx.fillText('V1', 24, 204); ctx.fillText('M1', 24, 230); ctx.fillText('A1', 24, 257);
            ctx.fillStyle = '#facc15'; ctx.fillRect(284, 182, 3, 92); // Playhead cursor
          });
          group.add(c16FrontDecal(0.68, 0.38, gTex, 0.011, 0.35, 0xffffff, 0.48));
        } else if (ev.id === 'audioiface') {
          const redAlu = new THREE.MeshStandardMaterial({ color: 0x991b1b, metalness: 0.72, roughness: 0.28 });
          const faceDark = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35 });
          const knobAlu = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.22 });
          group.add(new THREE.Mesh(c16BevelBox(0.18, 0.044, 0.115, 0.008, 0.003), redAlu));
          const panel = new THREE.Mesh(new THREE.BoxGeometry(0.168, 0.036, 0.006), faceDark);
          panel.position.set(0, 0.022, 0.056); group.add(panel);
          // 2 Combo XLR jacks + 3 aluminum gain knobs + VU meter strip
          [-0.058, -0.026].forEach(jx => {
            const xlr = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.008, 14), knobAlu);
            xlr.rotation.x = Math.PI / 2; xlr.position.set(jx, 0.022, 0.060); group.add(xlr);
          });
          [0.014, 0.042, 0.068].forEach(kx => {
            const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.009, 0.014, 12), knobAlu);
            knob.rotation.x = Math.PI / 2; knob.position.set(kx, 0.022, 0.063); group.add(knob);
          });
          const lTex = c16CanvasTex(192, 96, ctx => {
            ctx.fillStyle = '#7f1d1d'; ctx.fillRect(0, 0, 192, 96);
            ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 18px sans-serif'; ctx.fillText('SCARLETT PRO', 18, 38);
            ctx.fillStyle = '#fca5a5'; ctx.font = 'bold 13px monospace'; ctx.fillText('AI VOICE CLONE DAC', 18, 66);
          });
          group.add(c16TopDecal(0.15, 0.085, lTex, 0.045));
          const led = c16Led(0.0035, 0x22c55e); led.position.set(-0.005, 0.032, 0.061); led.userData.isBlinkLed = true; group.add(led);
        } else if (ev.id === 'voipbox') {
          const slateMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.35 });
          group.add(new THREE.Mesh(c16BevelBox(0.17, 0.040, 0.12, 0.008, 0.003), slateMat));
          const oled = c16FrontDecal(0.082, 0.024, c16CanvasTex(160, 48, ctx => {
            ctx.fillStyle = '#020617'; ctx.fillRect(0, 0, 160, 48);
            ctx.fillStyle = '#38bdf8'; ctx.font = 'bold 16px monospace'; ctx.fillText('SIP: +1-SPOOF', 10, 30);
          }), 0.062, 0.020, 0xffffff, 0.6);
          oled.position.x = -0.025; group.add(oled);
          [0.035, 0.062].forEach(rx => {
            const rj = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.014, 0.006), new THREE.MeshStandardMaterial({ color: 0x05080f }));
            rj.position.set(rx, 0.018, 0.060); group.add(rj);
          });
          const vTex = c16CanvasTex(192, 112, ctx => {
            ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, 192, 112);
            ctx.fillStyle = '#38bdf8'; ctx.font = 'bold 16px monospace'; ctx.fillText('ASTERISK VOIP GW', 12, 36);
            ctx.fillStyle = '#facc15'; ctx.font = '12px monospace'; ctx.fillText('CALLER ID SPOOFER', 12, 68);
          });
          group.add(c16TopDecal(0.15, 0.095, vTex, 0.041));
        } else if (ev.id === 'capturecard') {
          const capMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.55, roughness: 0.35 });
          const trimMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.85, roughness: 0.25 });
          group.add(new THREE.Mesh(c16BevelBox(0.155, 0.030, 0.105, 0.008, 0.003), capMat));
          [-0.04, 0.0, 0.04].forEach(px => {
            const port = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.007, 0.006), trimMat);
            port.position.set(px, 0.015, 0.054); group.add(port);
          });
          const cTex = c16CanvasTex(192, 112, ctx => {
            ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, 192, 112);
            ctx.fillStyle = '#ec4899'; ctx.fillRect(0, 48, 192, 6);
            ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 16px sans-serif'; ctx.fillText('VIRT-CAM 4K60', 18, 36);
            ctx.fillStyle = '#38bdf8'; ctx.font = '12px monospace'; ctx.fillText('HDMI LOOP // INJECT', 18, 82);
          });
          group.add(c16TopDecal(0.14, 0.09, cTex, 0.031));
          const recLed = c16Led(0.004, 0xef4444); recLed.position.set(0.058, 0.032, 0.038); recLed.userData.isBlinkLed = true; group.add(recLed);
        } else {
          // nvme: Ribbed CNC aluminum heatsink + USB-C cable tail
          const aluMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.88, roughness: 0.24 });
          group.add(new THREE.Mesh(c16BevelBox(0.052, 0.022, 0.118, 0.006, 0.002), aluMat));
          for (let fx = -0.018; fx <= 0.018; fx += 0.009) {
            const fin = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.006, 0.106), aluMat);
            fin.position.set(fx, 0.024, 0); group.add(fin);
          }
          const nTex = c16CanvasTex(128, 192, ctx => {
            ctx.fillStyle = '#1e293b'; ctx.fillRect(0, 0, 128, 192);
            ctx.fillStyle = '#38bdf8'; ctx.fillRect(10, 14, 108, 10);
            ctx.fillStyle = '#ffffff'; ctx.font = 'bold 20px monospace'; ctx.fillText('4TB', 36, 74);
            ctx.fillStyle = '#facc15'; ctx.font = 'bold 14px monospace'; ctx.fillText('NVME GEN4', 18, 112);
          });
          group.add(c16TopDecal(0.038, 0.088, nTex, 0.028));
          const usbCord = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.065, 8), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
          usbCord.rotation.x = Math.PI / 2; usbCord.position.set(0, 0.010, 0.09); group.add(usbCord);
        }
      } else if (ev.id === 'gputower' || ev.id === 'mirrorless' || ev.id === 'ringlight' || ev.id === 'boommic') {
        const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.6, roughness: 0.35 });
        const aluMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25 });
        if (ev.id === 'gputower') {
          const chassis = new THREE.Mesh(c16BevelBox(0.24, 0.50, 0.48, 0.015, 0.004), darkMat);
          group.add(chassis);
          // Internal dark mobo + CPU tower cooler + Dual glowing RTX 4090 GPUs visible inside tempered glass window!
          const mobo = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.38, 0.36), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
          mobo.position.set(0.04, 0.26, 0); group.add(mobo);
          const cpuCooler = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.10, 0.09), aluMat);
          cpuCooler.position.set(-0.01, 0.38, -0.04); group.add(cpuCooler);
          [0.24, 0.15].forEach((gy, gi) => {
            const gpu = new THREE.Mesh(c16BevelBox(0.095, 0.042, 0.29, 0.005, 0.002),
              new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.25 }));
            gpu.position.set(-0.02, gy, 0.02); group.add(gpu);
            const rtxLogo = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.014, 0.16),
              new THREE.MeshStandardMaterial({ color: gi === 0 ? 0x06b6d4 : 0xec4899, emissive: gi === 0 ? 0x06b6d4 : 0xec4899, emissiveIntensity: 0.9 }));
            rtxLogo.position.set(-0.070, gy + 0.021, 0.02); group.add(rtxLogo);
          });
          // 3 Front RGB Intake Fans behind mesh grille
          [0.12, 0.25, 0.38].forEach((fy, fi) => {
            const fanRing = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.007, 8, 20),
              new THREE.MeshStandardMaterial({ color: fi % 2 ? 0x06b6d4 : 0xec4899, emissive: fi % 2 ? 0x06b6d4 : 0xec4899, emissiveIntensity: 0.9 }));
            fanRing.position.set(0, fy, 0.242); group.add(fanRing);
          });
          const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42),
            new THREE.MeshStandardMaterial({ color: 0x0891b2, transparent: true, opacity: 0.24, roughness: 0.1, metalness: 0.2 }));
          glass.rotation.y = -Math.PI / 2; glass.position.set(-0.123, 0.25, 0); group.add(glass);
          c16Shadow(group, 0, 0.002, 0, 0.34, 0.58, 0.42);
        } else if (ev.id === 'boommic') {
          const base = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.065, 0.015, 16), darkMat);
          base.position.y = 0.0075; group.add(base);
          const arm1 = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.34, 8), darkMat);
          arm1.position.set(0, 0.17, -0.04); arm1.rotation.x = -0.25; group.add(arm1);
          const mic = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.022, 0.14, 14), aluMat);
          mic.position.set(0, 0.30, 0.03); group.add(mic);
          const pop = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.006, 16), new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.8 }));
          pop.rotation.x = Math.PI / 2; pop.position.set(0, 0.30, 0.09); group.add(pop);
        } else {
          // Tripod grounded cleanly with 3 outward-splayed legs for mirrorless & ringlight
          addTripodLegs(group, 0.25, 0.44, 0.010, darkMat);
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, ev.id === 'ringlight' ? 1.12 : 0.72, 10), aluMat);
          pole.position.y = ev.id === 'ringlight' ? 0.98 : 0.78; group.add(pole);
          if (ev.id === 'ringlight') {
            const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.022, 12, 32),
              new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfffbeb, emissiveIntensity: 0.9 }));
            ring.position.y = 1.62; group.add(ring);
          } else {
            // Sculpted Cinema Mirrorless Camera: tripod quick-plate, magnesium body, textured right grip, EVF prism hump, mode dial, stepped prime lens w/ red ring & sapphire glass
            const plate = new THREE.Mesh(c16BevelBox(0.068, 0.014, 0.062, 0.004, 0.002), aluMat);
            plate.position.set(0, 1.132, 0); group.add(plate);
            const camBody = new THREE.Mesh(c16BevelBox(0.145, 0.088, 0.064, 0.010, 0.003), darkMat);
            camBody.position.set(0, 1.146, 0); group.add(camBody);
            const gripMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, normalMap: makeConcreteNormal(), roughness: 0.85 });
            const grip = new THREE.Mesh(c16BevelBox(0.036, 0.084, 0.072, 0.012, 0.004), gripMat);
            grip.position.set(-0.058, 1.148, 0.012); group.add(grip);
            const evf = new THREE.Mesh(c16BevelBox(0.054, 0.032, 0.058, 0.008, 0.003), darkMat);
            evf.position.set(0.005, 1.230, -0.002); group.add(evf);
            const hotShoe = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.006, 0.024), aluMat);
            hotShoe.position.set(0.005, 1.263, 0.0); group.add(hotShoe);
            const modeDial = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.010, 14), aluMat);
            modeDial.position.set(0.048, 1.238, 0); group.add(modeDial);
            const shutter = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.008, 12),
              new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.6 }));
            shutter.position.set(-0.056, 1.236, 0.016); group.add(shutter);
            // Multi-stage stepped prime lens + crimson cinema ring + glossy sapphire glass
            const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.016, 20), aluMat);
            mount.rotation.x = Math.PI / 2; mount.position.set(0, 1.188, 0.038); group.add(mount);
            const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.036, 0.068, 22), darkMat);
            barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 1.188, 0.072); group.add(barrel);
            const redRing = new THREE.Mesh(new THREE.CylinderGeometry(0.041, 0.041, 0.006, 22),
              new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3 }));
            redRing.rotation.x = Math.PI / 2; redRing.position.set(0, 1.188, 0.096); group.add(redRing);
            const glassFront = new THREE.Mesh(new THREE.SphereGeometry(0.034, 16, 12),
              new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.9, roughness: 0.05 }));
            glassFront.scale.set(1, 1, 0.25); glassFront.position.set(0, 1.188, 0.104); group.add(glassFront);
            const recLed = c16Led(0.004, 0xef4444); recLed.position.set(-0.045, 1.215, 0.035); recLed.userData.isBlinkLed = true; group.add(recLed);
          }
          c16Shadow(group, 0, 0.002, 0, 0.48, 0.48, 0.4);
        }
      }

      group.position.set(...ev.pos);
      group.traverse(child => {
        if (child.isMesh) {
          child.castShadow = true; child.receiveShadow = true;
          child.userData = Object.assign({}, child.userData, group.userData);
          if (child.material) child.material = child.material.clone();
        }
      });
      scene.add(group);
      group.children.forEach(c => clickableObjects.push(c));
    });
  }

  // ===========================================================================
  // CASES 4-6 DISTRACTORS (All textured, beveled, and grounded!)
  // ===========================================================================
  function buildCases456Distractors(cid) {
    let list = [];
    if (cid === 4) {
      list = [
        { id: 'd_multi', name: 'Digital Multimeter', pos: [-0.85, 0.78, -0.34] },
        { id: 'd_spool', name: 'Copper Wire Spool', pos: [1.34, 0.78, 0.25] },
        { id: 'd_goggles', name: 'Safety Goggles', pos: [0.05, 0.78, 0.42] },
        { id: 'd_soda', name: 'Soda Can', pos: [-1.42, 0.78, -0.36] },
        { id: 'd_tape', name: 'Electrical Tape Roll', pos: [-0.15, 0.78, -0.38] },
        { id: 'd_torch', name: 'Workshop Flashlight', pos: [1.10, 0.78, 0.35] },
        { id: 'd_screw', name: 'Insulated Screwdriver', pos: [-0.62, 0.78, 0.38] },
        { id: 'd_box', name: 'Cardboard Parts Box', pos: [0.25, 0.0, 0.92] }
      ];
    } else if (cid === 5) {
      list = [
        { id: 'd_thermos', name: 'Insulated Thermos', pos: [-0.95, 0.756, -0.08] },
        { id: 'd_bottle', name: 'Plastic Water Bottle', pos: [-0.62, 0.756, 0.26] },
        { id: 'd_anemo', name: 'Weather Anemometer', pos: [0.26, 0.756, -0.18] },
        { id: 'd_backpack', name: 'Tactical Backpack', pos: [1.75, 0.0, 0.45] },
        { id: 'd_foam', name: 'Empty Foam Tray', pos: [1.12, 0.44, -0.94] },
        { id: 'd_flood', name: 'Portable LED Floodlight', pos: [-1.95, 0.0, 1.35] }
      ];
    } else {
      list = [
        { id: 'd_keyboard', name: 'Mechanical Keyboard', pos: [-0.02, 0.76, 0.14] },
        { id: 'd_headphones', name: 'Studio Headphones', pos: [-1.02, 0.76, -0.14] },
        { id: 'd_chair', name: 'Ergonomic Studio Chair', pos: [0.02, 0.0, 0.96] },
        { id: 'd_energy', name: 'Energy Drink Can', pos: [0.92, 0.76, 0.26] },
        { id: 'd_foam', name: 'Loose Acoustic Wedge', pos: [-1.32, 0.0, 0.96] }
      ];
    }

    list.forEach(d => {
      let g = new THREE.Group();
      if (d.id === 'd_chair') {
        g = makeUpgradedChair(0x1e293b, [0, 0, 0], Math.PI);
      } else if (d.id === 'd_multi') {
        g.add(new THREE.Mesh(c16BevelBox(0.08, 0.032, 0.14, 0.008, 0.003), new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.45 })));
        g.add(c16TopDecal(0.055, 0.04, c16CanvasTex(96, 64, ctx => {
          ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, 96, 64);
          ctx.fillStyle = '#4ade80'; ctx.font = 'bold 20px monospace'; ctx.fillText('05.0V', 14, 42);
        }), 0.033));
        const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.020, 0.008, 12), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
        dial.position.set(0, 0.035, 0.018); g.add(dial);
      } else if (d.id === 'd_goggles') {
        // Contoured wraparound safety goggles: curved clear visor + black rubber gasket + side vents + elastic head strap
        const frameMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.72 });
        const visorMat = new THREE.MeshStandardMaterial({
          color: 0x7dd3fc, transparent: true, opacity: 0.56, roughness: 0.08, metalness: 0.15, side: THREE.DoubleSide
        });
        const strapMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });
        const visor = new THREE.Mesh(
          new THREE.CylinderGeometry(0.072, 0.072, 0.042, 20, 1, true, -0.78, 1.56),
          visorMat
        );
        visor.position.set(0, 0.021, -0.036); g.add(visor);
        // Contoured black top & bottom rubber seal rims + nose bridge
        [0.042, 0.004].forEach(ry => {
          const rim = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.0045, 8, 20, 1.62), frameMat);
          rim.rotation.x = Math.PI / 2; rim.rotation.z = -0.81 + Math.PI / 2;
          rim.position.set(0, ry, -0.036); g.add(rim);
        });
        [-0.056, 0.056].forEach(tx => {
          const temple = new THREE.Mesh(c16BevelBox(0.014, 0.034, 0.068, 0.003, 0.001), frameMat);
          temple.position.set(tx, 0.004, -0.018); g.add(temple);
        });
        const strap = new THREE.Mesh(new THREE.TorusGeometry(0.070, 0.005, 6, 20, Math.PI * 1.1), strapMat);
        strap.rotation.x = Math.PI / 2; strap.rotation.z = Math.PI;
        strap.position.set(0, 0.018, -0.048); g.add(strap);
      } else if (d.id === 'd_screw') {
        const hnd = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.011, 0.10, 10), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 }));
        hnd.rotation.x = Math.PI / 2; hnd.position.set(0, 0.014, -0.04); g.add(hnd);
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.11, 8), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.9 }));
        shaft.rotation.x = Math.PI / 2; shaft.position.set(0, 0.014, 0.06); g.add(shaft);
      } else if (d.id === 'd_anemo') {
        const b = new THREE.Mesh(c16BevelBox(0.058, 0.024, 0.13, 0.006, 0.002), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45 }));
        g.add(b);
        const anemoDecal = c16TopDecal(0.042, 0.042, c16CanvasTex(96, 96, ctx => {
          ctx.fillStyle = '#064e3b'; ctx.fillRect(0, 0, 96, 96);
          ctx.fillStyle = '#4ade80'; ctx.font = 'bold 20px monospace'; ctx.fillText('14KT', 16, 56);
        }), 0.025);
        anemoDecal.position.z = 0.02;
        g.add(anemoDecal);
        const rotor = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.008, 12), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
        rotor.position.set(0, 0.028, -0.036); g.add(rotor);
      } else if (d.id === 'd_spool' || d.id === 'd_tape') {
        if (d.id === 'd_tape') {
          const tape = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.022, 18),
            new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 }));
          tape.position.y = 0.011; g.add(tape);
        } else {
          const flangeMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 });
          const wireNorm = c16NormalTex(128, 128, (x, y) => Math.sin(y * 1.4) * 0.45, 2.2);
          const copperTex = c16CanvasTex(128, 128, ctx => {
            ctx.fillStyle = '#b45309'; ctx.fillRect(0, 0, 128, 128);
            for (let y = 0; y < 128; y += 5) {
              ctx.fillStyle = y % 10 === 0 ? '#d97706' : '#78350f';
              ctx.fillRect(0, y, 128, 2.5);
            }
          });
          const copperMat = new THREE.MeshStandardMaterial({ map: copperTex, normalMap: wireNorm, metalness: 0.85, roughness: 0.25 });
          const botFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.006, 20), flangeMat);
          botFlange.position.y = 0.003; g.add(botFlange);
          const topFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.006, 20), flangeMat);
          topFlange.position.y = 0.068; g.add(topFlange);
          const core = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.060, 20), copperMat);
          core.position.y = 0.036; g.add(core);
          const leadTail = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.075, 8), copperMat);
          leadTail.rotation.z = Math.PI / 2; leadTail.rotation.y = 0.35;
          leadTail.position.set(0.058, 0.015, 0.03); g.add(leadTail);
        }
      } else if (d.id === 'd_soda' || d.id === 'd_energy' || d.id === 'd_thermos' || d.id === 'd_bottle') {
        const isBig = d.id === 'd_thermos';
        const h = isBig ? 0.22 : d.id === 'd_bottle' ? 0.19 : 0.12;
        const r = isBig ? 0.040 : 0.031;
        const tex = c16CanvasTex(128, 128, ctx => {
          ctx.fillStyle = d.id === 'd_soda' ? '#b91c1c' : d.id === 'd_energy' ? '#0f172a' : isBig ? '#334155' : '#bae6fd';
          ctx.fillRect(0, 0, 128, 128);
          ctx.fillStyle = d.id === 'd_energy' ? '#06b6d4' : '#f8fafc';
          ctx.fillRect(0, 44, 128, 36);
          ctx.fillStyle = '#0f172a'; ctx.font = 'bold 16px sans-serif';
          ctx.fillText(d.id === 'd_energy' ? 'VOLT' : d.id === 'd_soda' ? 'COLA' : isBig ? 'STEEL' : 'H2O', 36, 68);
        });
        const can = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 16),
          new THREE.MeshStandardMaterial({ map: tex, metalness: 0.55, roughness: 0.28, transparent: d.id === 'd_bottle', opacity: d.id === 'd_bottle' ? 0.72 : 1 }));
        can.position.y = h / 2; g.add(can);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.85, r * 0.9, 0.014, 14),
          new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.8, roughness: 0.25 }));
        cap.position.y = h + 0.004; g.add(cap);
      } else if (d.id === 'd_torch') {
        const knurlNorm = c16NormalTex(128, 128, (x, y) => ((Math.floor(x / 4) + Math.floor(y / 4)) % 2) * 0.4, 2.0);
        const barrelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, normalMap: knurlNorm, metalness: 0.78, roughness: 0.32 });
        const trimMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.88, roughness: 0.2 });
        const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.016, 0.13, 16), barrelMat);
        grip.rotation.x = Math.PI / 2; grip.position.set(0, 0.025, -0.02); g.add(grip);
        const tailCap = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.016, 16), trimMat);
        tailCap.rotation.x = Math.PI / 2; tailCap.position.set(0, 0.025, -0.092); g.add(tailCap);
        const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.006, 12), new THREE.MeshStandardMaterial({ color: 0xdc2626 }));
        btn.rotation.x = Math.PI / 2; btn.position.set(0, 0.025, -0.102); g.add(btn);
        const bezelHead = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.018, 0.052, 18), barrelMat);
        bezelHead.rotation.x = Math.PI / 2; bezelHead.position.set(0, 0.025, 0.068); g.add(bezelHead);
        const bezelRing = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.003, 8, 18), trimMat);
        bezelRing.position.set(0, 0.025, 0.095); g.add(bezelRing);
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.022, 16),
          new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0xfef08a, emissiveIntensity: 0.35, roughness: 0.1 }));
        lens.position.set(0, 0.025, 0.096); g.add(lens);
      } else if (d.id === 'd_box') {
        const box = new THREE.Mesh(c16BevelBox(0.36, 0.24, 0.28, 0.008, 0.003),
          new THREE.MeshStandardMaterial({ color: 0xa16207, normalMap: makeWoodNormal(4), roughness: 0.88 }));
        g.add(box);
        const tape = new THREE.Mesh(new THREE.BoxGeometry(0.364, 0.002, 0.055), new THREE.MeshStandardMaterial({ color: 0xd6b57c, roughness: 0.5 }));
        tape.position.y = 0.241; g.add(tape);
        g.add(c16FrontDecal(0.14, 0.09, c16CanvasTex(128, 96, ctx => {
          ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, 0, 128, 96);
          ctx.fillStyle = '#0f172a'; ctx.font = 'bold 14px monospace'; ctx.fillText('SPARE PARTS', 12, 34);
          ctx.fillStyle = '#334155'; ctx.fillRect(14, 52, 98, 24);
        }), 0.142, 0.12));
        c16Shadow(g, 0, 0.002, 0, 0.44, 0.36, 0.38);
      } else if (d.id === 'd_backpack') {
        const nylonNorm = c16NormalTex(128, 128, (x, y) => ((x % 6 < 2) || (y % 6 < 2)) ? 0.3 : -0.1, 1.8);
        const corduraTex = c16CanvasTex(128, 128, ctx => {
          ctx.fillStyle = '#262d38'; ctx.fillRect(0, 0, 128, 128);
          for (let y = 0; y < 128; y += 8) for (let x = 0; x < 128; x += 8) {
            ctx.fillStyle = ((x + y) % 16 === 0) ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.08)';
            ctx.fillRect(x, y, 4, 4);
          }
        });
        const packMat = new THREE.MeshStandardMaterial({ map: corduraTex, normalMap: nylonNorm, roughness: 0.86 });
        const trimMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.78 });
        const buckleMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25 });
        const mainBag = new THREE.Mesh(c16BevelBox(0.32, 0.42, 0.19, 0.055, 0.015), packMat);
        g.add(mainBag);
        const frontPocket = new THREE.Mesh(c16BevelBox(0.25, 0.22, 0.075, 0.03, 0.008), packMat);
        frontPocket.position.set(0, 0.03, 0.11); g.add(frontPocket);
        // MOLLE horizontal webbing bands + aluminum zipper pulls + top grab loop + twin shoulder straps
        [0.08, 0.13, 0.18].forEach(wy => {
          const strap = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.016, 0.008), trimMat);
          strap.position.set(0, wy, 0.151); g.add(strap);
        });
        const zipPull = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.022, 0.010), buckleMat);
        zipPull.position.set(0.04, 0.24, 0.145); g.add(zipPull);
        const topHandle = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.009, 8, 14, Math.PI), trimMat);
        topHandle.position.set(0, 0.42, -0.02); g.add(topHandle);
        [-0.085, 0.085].forEach(sx => {
          const sStrap = new THREE.Mesh(c16BevelBox(0.055, 0.34, 0.024, 0.01, 0.004), trimMat);
          sStrap.position.set(sx, 0.06, -0.105); g.add(sStrap);
        });
        c16Shadow(g, 0, 0.002, 0, 0.42, 0.32, 0.4);
      } else if (d.id === 'd_foam') {
        const foamNorm = c16NormalTex(128, 128, (x, y) => ((x % 12 < 2) || (y % 12 < 2)) ? -0.45 : 0.1, 1.8);
        const fMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, normalMap: foamNorm, roughness: 0.94 });
        if (cid === 5) {
          const trayTex = c16CanvasTex(256, 192, ctx => {
            ctx.fillStyle = '#1f2937'; ctx.fillRect(0, 0, 256, 192);
            // CNC pick-and-pluck cell grid
            ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 1;
            for (let x = 8; x < 248; x += 12) { ctx.beginPath(); ctx.moveTo(x, 8); ctx.lineTo(x, 184); ctx.stroke(); }
            for (let y = 8; y < 184; y += 12) { ctx.beginPath(); ctx.moveTo(8, y); ctx.lineTo(248, y); ctx.stroke(); }
            // Dark recessed cutout silhouettes (controller pocket + 2 spare battery slots)
            ctx.fillStyle = '#090d16'; ctx.fillRect(26, 28, 124, 134);
            ctx.fillRect(172, 28, 56, 60); ctx.fillRect(172, 102, 56, 60);
            ctx.strokeStyle = '#475569'; ctx.lineWidth = 2;
            ctx.strokeRect(26, 28, 124, 134); ctx.strokeRect(172, 28, 56, 60); ctx.strokeRect(172, 102, 56, 60);
          });
          g.add(new THREE.Mesh(c16BevelBox(0.28, 0.036, 0.21, 0.008, 0.003), fMat));
          g.add(c16TopDecal(0.268, 0.198, trayTex, 0.037));
        } else {
          g.add(new THREE.Mesh(c16BevelBox(0.24, 0.022, 0.24, 0.006, 0.003), fMat));
          for (let px = -1; px <= 1; px++) for (let pz = -1; pz <= 1; pz++) {
            const pyr = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.048, 4), fMat);
            pyr.rotation.y = Math.PI / 4;
            pyr.position.set(px * 0.072, 0.046, pz * 0.072);
            g.add(pyr);
          }
          c16Shadow(g, 0, 0.002, 0, 0.30, 0.30, 0.35);
        }
      } else if (d.id === 'd_flood') {
        const fMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.45 });
        const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b });
        addTripodLegs(g, 0.19, 0.34, 0.010, darkMat);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.16, 8), darkMat);
        pole.position.y = 0.40; g.add(pole);
        const lamp = new THREE.Mesh(c16BevelBox(0.24, 0.18, 0.06, 0.01, 0.003), fMat);
        lamp.position.y = 0.46; g.add(lamp);
        const face = c16FrontDecal(0.20, 0.14, c16CanvasTex(64, 48, ctx => {
          ctx.fillStyle = '#fef9c3'; ctx.fillRect(0, 0, 64, 48);
        }), 0.032, 0.55, 0xfef08a, 0.85);
        g.add(face);
        c16Shadow(g, 0, 0.002, 0, 0.42, 0.42, 0.38);
      } else if (d.id === 'd_keyboard') {
        const kb = new THREE.Mesh(c16BevelBox(0.42, 0.022, 0.15, 0.008, 0.003), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 }));
        g.add(kb);
        const keyTex = c16CanvasTex(256, 96, ctx => {
          ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, 256, 96);
          ctx.fillStyle = '#475569';
          for (let r = 0; r < 5; r++) for (let c = 0; c < 15; c++) ctx.fillRect(8 + c * 16, 8 + r * 16, 13, 12);
        });
        g.add(c16TopDecal(0.39, 0.13, keyTex, 0.023));
        const mouse = new THREE.Mesh(c16BevelBox(0.062, 0.024, 0.105, 0.02, 0.004), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 }));
        mouse.position.set(0.29, 0, 0.01); g.add(mouse);
      } else if (d.id === 'd_headphones') {
        const hpMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });
        const padMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });
        const arc = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.010, 8, 20, Math.PI), hpMat);
        arc.rotation.x = Math.PI / 2; arc.position.set(0, 0.012, -0.02); g.add(arc);
        [-0.082, 0.082].forEach(ex => {
          const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.024, 14), hpMat);
          cup.rotation.z = Math.PI / 2; cup.position.set(ex, 0.036, 0.01); g.add(cup);
          const pad = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.009, 8, 16), padMat);
          pad.rotation.y = Math.PI / 2; pad.position.set(ex * 0.84, 0.036, 0.01); g.add(pad);
        });
      }

      g.userData = { isEvidence: false, name: d.name };
      g.position.set(...d.pos);
      g.traverse(child => {
        if (child.isMesh) {
          child.castShadow = true; child.receiveShadow = true;
          child.userData = Object.assign({}, child.userData, g.userData);
          if (child.material) {
            child.material = child.material.clone();
            child.userData.origHex = child.material.color.getHex();
          }
        }
      });
      scene.add(g);
      g.children.forEach(c => clickableObjects.push(c));
    });
  }

  window.buildCases1to3Room = buildCases1to3Room;
  window.buildCases1to3Evidence = buildCases1to3Evidence;
  window.buildCases1to3Distractors = buildCases1to3Distractors;
  window.buildCases456Room = buildCases456Room;
  window.buildCases456Evidence = buildCases456Evidence;
  window.buildCases456Distractors = buildCases456Distractors;
  window.buildCases456RoomUpgraded = buildCases456Room;
  window.buildCases456EvidenceUpgraded = buildCases456Evidence;
  window.buildCases456DistractorsUpgraded = buildCases456Distractors;
})();
