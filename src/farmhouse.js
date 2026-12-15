(function (global) {
  "use strict";
  const ApexSim = global.ApexSim = global.ApexSim || {};
  const M = ApexSim.Math;

  function makeTileTex(w, h, drawFn, repeatX = 1, repeatY = 1) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    drawFn(ctx, w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeatX, repeatY);
    t.anisotropy = 4;
    return t;
  }

  function makeSignTex(title, subtitle, bgHex, borderHex, textHex) {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 256;
    const ctx = c.getContext("2d");
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 1024, 256);
    ctx.strokeStyle = borderHex;
    ctx.lineWidth = 10;
    ctx.strokeRect(14, 14, 996, 228);
    ctx.strokeStyle = "rgba(245, 208, 118, 0.35)";
    ctx.lineWidth = 3;
    ctx.strokeRect(28, 28, 968, 200);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = textHex;
    ctx.font = "900 78px 'Segoe UI', Georgia, serif";
    ctx.fillText(title, 512, 108);
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "600 28px 'Segoe UI', Arial, sans-serif";
    ctx.fillText(subtitle, 512, 184);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }

  function buildFarmhouseWorld(scene) {
    const T = ApexSim.Track;
    const F = T && T.FARMHOUSE_DATA;
    if (!F) return null;

    const root = new THREE.Group();
    root.name = "BharatFarmhouseEstate";
    const origin3 = M.isoVecToThree(F.pt);
    const u3 = M.isoVecToThree({ x: F.pt.tx, y: F.pt.ty, z: 0 });
    const v3 = M.isoVecToThree({ x: F.pt.nx, y: F.pt.ny, z: 0 });
    const basisMat = new THREE.Matrix4().makeBasis(
      new THREE.Vector3(u3.x, 0, u3.z).normalize(),
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(-v3.x, 0, -v3.z).normalize()
    );
    root.position.set(origin3.x, origin3.y, origin3.z);
    root.quaternion.setFromRotationMatrix(basisMat);
    scene.add(root);

    const addBox = (parent, w, h, d, mat, u, y, v, ry = 0) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(u, y, -v);
      if (ry) m.rotation.y = ry;
      m.castShadow = false;
      m.receiveShadow = true;
      parent.add(m);
      return m;
    };

    // ==================== ARCHITECTURAL TEXTURES & MATERIALS ====================
    const ashlarTex = makeTileTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = "#cbbba3";
      ctx.fillRect(0, 0, w, h);
      for (let r = 0; r < 8; r++) {
        const off = (r % 2) * 32;
        for (let c = -1; c < 4; c++) {
          const v = 198 + (((r * 17 + c * 31) & 15) - 7);
          ctx.fillStyle = `rgb(${v + 12},${v + 2},${v - 14})`;
          ctx.fillRect(c * 64 + off + 2, r * 32 + 2, 60, 28);
        }
      }
    }, 6, 4);

    const marbleTex = makeTileTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = "#efe9df";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(180, 165, 145, 0.28)";
      ctx.lineWidth = 2;
      for (let i = 0; i < 14; i++) {
        ctx.beginPath();
        ctx.moveTo((i * 37) % w, 0);
        ctx.bezierCurveTo((i * 53) % w, 85, (i * 89) % w, 170, (i * 19) % w, h);
        ctx.stroke();
      }
    }, 4, 3);

    const teakTex = makeTileTex(128, 128, (ctx, w, h) => {
      ctx.fillStyle = "#6b4226";
      ctx.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 8) {
        ctx.fillStyle = (x % 16 === 0) ? "#59341c" : "#784b2c";
        ctx.fillRect(x, 0, 6, h);
      }
    }, 3, 2);

    const cobbleTex = makeTileTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = "#6f685f";
      ctx.fillRect(0, 0, w, h);
      for (let r = 0; r < 8; r++) {
        const off = (r % 2) * 16;
        for (let c = -1; c < 8; c++) {
          const shade = 148 + (((r * 19 + c * 37) & 31) - 16);
          ctx.fillStyle = `rgb(${shade + 8},${shade},${shade - 10})`;
          ctx.fillRect(c * 32 + off + 2, r * 32 + 2, 28, 28);
        }
      }
    }, 18, 18);

    const lawnTex = makeTileTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = "#2f6b29";
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 650; i++) {
        const x = (i * 73) % w, y = (i * 137) % h;
        ctx.fillStyle = (i % 2 === 0) ? "#3a7d32" : "#255720";
        ctx.fillRect(x, y, 4, 4);
      }
    }, 24, 24);

    const waterTex = makeTileTex(256, 256, (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "#0ea5e9");
      g.addColorStop(0.5, "#22d3ee");
      g.addColorStop(1, "#0284c7");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(255,255,255,0.22)";
      ctx.lineWidth = 3;
      for (let i = 0; i < 18; i++) {
        ctx.beginPath();
        ctx.arc((i * 47) % w, (i * 83) % h, 14 + (i % 12), 0, Math.PI * 2);
        ctx.stroke();
      }
    }, 4, 2);

    const sandstoneMat = new THREE.MeshStandardMaterial({ map: ashlarTex, roughness: 0.76, metalness: 0.05 });
    const marbleMat = new THREE.MeshStandardMaterial({ map: marbleTex, roughness: 0.54, metalness: 0.08 });
    const ivoryMat = new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.66, metalness: 0.04 });
    const darkSlateMat = new THREE.MeshStandardMaterial({ color: 0x2a2e36, roughness: 0.56, metalness: 0.22 });
    const teakWoodMat = new THREE.MeshStandardMaterial({ map: teakTex, roughness: 0.58, metalness: 0.06 });
    const whiteFenceMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.52, metalness: 0.06 });
    const wroughtIronMat = new THREE.MeshStandardMaterial({ color: 0x1b1f26, roughness: 0.34, metalness: 0.85 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.26, metalness: 0.9 });
    const windowGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0x1e3246, roughness: 0.08, metalness: 0.18, clearcoat: 1.0,
      emissive: new THREE.Color(0x3a2a14), emissiveIntensity: 0.35,
    });
    const balustradeGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0x1a2c3d, roughness: 0.08, metalness: 0.15, clearcoat: 1.0, transparent: true, opacity: 0.62,
    });
    const cobbleMat = new THREE.MeshStandardMaterial({ map: cobbleTex, roughness: 0.82, metalness: 0.04 });
    const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.86, metalness: 0.05 });
    const lawnMat = new THREE.MeshStandardMaterial({ map: lawnTex, roughness: 0.92, metalness: 0.0 });
    const paddockGroundMat = new THREE.MeshStandardMaterial({ color: 0x4b6b33, roughness: 0.94, metalness: 0.0 });
    const waterMat = new THREE.MeshStandardMaterial({ map: waterTex, color: 0x38bdf8, roughness: 0.18, metalness: 0.12, emissive: new THREE.Color(0x0369a1), emissiveIntensity: 0.35 });
    const warmGlowMat = new THREE.MeshStandardMaterial({ color: 0xfff3d1, emissive: new THREE.Color(0xffb84d), emissiveIntensity: 1.85, roughness: 0.25 });
    const terracottaMat = new THREE.MeshStandardMaterial({ color: 0x9a462c, roughness: 0.78, metalness: 0.05 });
    const hayMat = new THREE.MeshStandardMaterial({ color: 0xd4a64a, roughness: 0.92, metalness: 0.0 });

    // Helper for detailed framed architectural window
    const addFramedWindow = (u, y, v, w, h, ry = 0) => {
      const wg = new THREE.Group();
      wg.position.set(u, y, -v);
      wg.rotation.y = ry;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.35, h + 0.35, 0.24), darkSlateMat);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.28), windowGlassMat);
      const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.10, h, 0.32), darkSlateMat);
      const mullionH = new THREE.Mesh(new THREE.BoxGeometry(w, 0.10, 0.32), darkSlateMat);
      mullionH.position.y = h * 0.18;
      const sill = new THREE.Mesh(new THREE.BoxGeometry(w + 0.55, 0.16, 0.42), sandstoneMat);
      sill.position.y = -h * 0.5 - 0.14;
      wg.add(frame, pane, mullionV, mullionH, sill);
      root.add(wg);
    };

    // ==================== 1. ESTATE GROUND, LAWNS, DRIVEWAY & COURTYARD ====================
    const lawnBase = new THREE.Mesh(new THREE.PlaneGeometry(152, 132), lawnMat);
    lawnBase.rotation.x = -Math.PI * 0.5;
    lawnBase.position.set(0, 0.02, -93);
    lawnBase.receiveShadow = true;
    root.add(lawnBase);

    const entryApron = new THREE.Mesh(new THREE.PlaneGeometry(22, 12.2), asphaltMat);
    entryApron.rotation.x = -Math.PI * 0.5;
    entryApron.position.set(0, 0.03, -22.2);
    root.add(entryApron);

    const mainDrive = new THREE.Mesh(new THREE.PlaneGeometry(18, 25), cobbleMat);
    mainDrive.rotation.x = -Math.PI * 0.5;
    mainDrive.position.set(0, 0.04, -40);
    root.add(mainDrive);

    const courtyard = new THREE.Mesh(new THREE.PlaneGeometry(92, 55), cobbleMat);
    courtyard.rotation.x = -Math.PI * 0.5;
    courtyard.position.set(0, 0.04, -79.5);
    root.add(courtyard);

    // ==================== 2. UPGRADED GRAND WELCOME GATE ("BHARAT FARMHOUSE") ====================
    for (const side of [-1, 1]) {
      const pu = side * 8.8;
      addBox(root, 3.8, 1.1, 3.8, darkSlateMat, pu, 0.55, 28);
      addBox(root, 3.3, 6.0, 3.3, sandstoneMat, pu, 4.1, 28);
      addBox(root, 2.5, 5.2, 3.45, marbleMat, pu, 4.1, 28);
      addBox(root, 3.7, 0.65, 3.7, darkSlateMat, pu, 7.35, 28);
      addBox(root, 1.5, 0.95, 1.5, goldMat, pu, 8.15, 28);
      addBox(root, 0.18, 4.8, 0.18, warmGlowMat, pu - side * 1.65, 4.1, 26.35);
      addBox(root, 0.18, 4.8, 0.18, warmGlowMat, pu - side * 1.65, 4.1, 29.65);
    }
    addBox(root, 22.0, 2.0, 2.8, sandstoneMat, 0, 8.5, 28);
    addBox(root, 20.6, 0.42, 3.2, darkSlateMat, 0, 9.7, 28);
    addBox(root, 16.4, 0.20, 0.20, warmGlowMat, 0, 7.45, 26.6);

    const gateSignTex = makeSignTex("BHARAT FARMHOUSE", "PRIVATE LUXURY ESTATE · EST. 2026", "#161922", "#d4af37", "#f8e29b");
    const gateSignMat = new THREE.MeshStandardMaterial({
      map: gateSignTex, emissiveMap: gateSignTex, emissive: new THREE.Color(0xffffff), emissiveIntensity: 0.78, roughness: 0.35,
    });
    const signFront = new THREE.Mesh(new THREE.PlaneGeometry(12.2, 1.75), gateSignMat);
    signFront.position.set(0, 8.5, -26.56);
    root.add(signFront);
    const signBack = new THREE.Mesh(new THREE.PlaneGeometry(12.2, 1.75), gateSignMat);
    signBack.position.set(0, 8.5, -29.44);
    signBack.rotation.y = Math.PI;
    root.add(signBack);

    for (const side of [-1, 1]) {
      const gateLeaf = new THREE.Group();
      gateLeaf.position.set(side * 7.2, 0, -28.0);
      gateLeaf.rotation.y = side * 1.42;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.16, 0.16), wroughtIronMat);
      frame.position.set(-side * 3.2, 3.0, 0);
      const botFrame = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.20, 0.16), wroughtIronMat);
      botFrame.position.set(-side * 3.2, 0.35, 0);
      gateLeaf.add(frame, botFrame);
      for (let b = 0; b < 9; b++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.8, 0.08), wroughtIronMat);
        bar.position.set(-side * (0.4 + b * 0.7), 1.68, 0);
        gateLeaf.add(bar);
      }
      const crest = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.12, 12), goldMat);
      crest.rotation.x = Math.PI * 0.5;
      crest.position.set(-side * 3.2, 1.8, 0);
      gateLeaf.add(crest);
      root.add(gateLeaf);
    }

    // Security Guard Cabin
    addBox(root, 4.8, 3.1, 4.4, ivoryMat, -12.5, 1.55, 32.5);
    addBox(root, 5.6, 0.38, 5.2, darkSlateMat, -12.5, 3.25, 32.5);
    addBox(root, 2.4, 1.3, 0.14, windowGlassMat, -10.12, 1.9, 32.5, Math.PI * 0.5);
    addBox(root, 2.4, 1.3, 0.14, windowGlassMat, -12.5, 1.9, 30.28);
    addBox(root, 0.9, 0.14, 0.14, warmGlowMat, -12.5, 3.05, 30.0);

    // Estate Boundary Walls + Pillar Lamps
    addBox(root, 64.5, 2.4, 0.7, ivoryMat, -42.75, 1.2, 28);
    addBox(root, 64.5, 2.4, 0.7, ivoryMat, 42.75, 1.2, 28);
    addBox(root, 0.7, 2.4, 130, ivoryMat, -75, 1.2, 93);
    addBox(root, 0.7, 2.4, 130, ivoryMat, 75, 1.2, 93);
    addBox(root, 150, 2.4, 0.7, ivoryMat, 0, 1.2, 158);
    for (let u = -75; u <= 75; u += 15) {
      if (Math.abs(u) < 12) continue;
      addBox(root, 1.15, 2.95, 1.15, sandstoneMat, u, 1.48, 28);
      addBox(root, 0.45, 0.35, 0.45, warmGlowMat, u, 3.12, 28);
    }

    // ==================== 3. CENTRAL TIERED FOUNTAIN (u=+8.0, v=68 — shifted right from entrance) ====================
    const fGroup = new THREE.Group();
    fGroup.position.set(8.0, 0, -68);
    const fBase = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 6.7, 0.8, 32), sandstoneMat);
    fBase.position.y = 0.4;
    const fRim = new THREE.Mesh(new THREE.TorusGeometry(6.3, 0.25, 10, 36), marbleMat);
    fRim.rotation.x = Math.PI * 0.5;
    fRim.position.y = 0.8;
    const fWater = new THREE.Mesh(new THREE.CylinderGeometry(5.95, 5.95, 0.65, 32), waterMat);
    fWater.position.y = 0.48;
    const fCol = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.35, 2.6, 20), marbleMat);
    fCol.position.y = 1.6;
    const fBowl1 = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 1.15, 0.75, 24), sandstoneMat);
    fBowl1.position.y = 2.6;
    const fBowl2 = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 0.7, 0.55, 24), marbleMat);
    fBowl2.position.y = 3.85;
    const fFinial = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), goldMat);
    fFinial.position.y = 4.35;
    const fJet = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.36, 1.8, 12), waterMat);
    fJet.position.y = 5.1;
    const fRingGlow = new THREE.Mesh(new THREE.TorusGeometry(6.0, 0.07, 8, 40), warmGlowMat);
    fRingGlow.rotation.x = Math.PI * 0.5;
    fRingGlow.position.y = 0.82;
    fGroup.add(fBase, fRim, fWater, fCol, fBowl1, fBowl2, fFinial, fJet, fRingGlow);
    root.add(fGroup);

    // ==================== 4. COVERED LUXURY CARPORT (u=-33, v=95) ====================
    addBox(root, 24.5, 0.35, 14.5, darkSlateMat, -33, 3.85, 95);
    addBox(root, 23.2, 0.25, 13.2, teakWoodMat, -33, 3.65, 95);
    for (const pu of [-44.8, -21.2]) {
      for (const pv of [88.2, 101.2]) {
        addBox(root, 0.6, 3.7, 0.6, sandstoneMat, pu, 1.85, pv);
      }
    }
    for (let u = -41; u <= -25; u += 4) {
      addBox(root, 0.6, 0.08, 0.6, warmGlowMat, u, 3.5, 95);
    }

    // ==================== 5. MASSIVE FOUR-STOREY LUXURY INDIAN MANSION (u=0, v=121) ====================
    // Grand granite plinth + wide entrance steps
    addBox(root, 50, 0.9, 28, darkSlateMat, 0, 0.45, 121);
    for (let st = 0; st < 3; st++) {
      addBox(root, 16 - st * 0.8, 0.28, 3.2 - st * 0.9, sandstoneMat, 0, 0.14 + st * 0.28, 106.5 + st * 0.45);
    }

    // --- FLOOR 1 (GROUND FLOOR): y = 0.9 .. 5.7 (4.8m tall) ---
    addBox(root, 46, 4.8, 24, sandstoneMat, 0, 3.3, 121);
    // Projected central lobby & recessed wings
    addBox(root, 17, 4.8, 25.5, marbleMat, 0, 3.3, 120.5);
    // Double-height Porte-Cochere (u=-7.2..+7.2, v=100..108, 5.4m clearance)
    addBox(root, 16.4, 0.55, 9.0, darkSlateMat, 0, 5.65, 103.8);
    addBox(root, 14.8, 0.25, 7.8, teakWoodMat, 0, 5.3, 103.8);
    for (const side of [-1, 1]) {
      addBox(root, 1.35, 0.7, 1.35, darkSlateMat, side * 7.1, 0.75, 100.8);
      addBox(root, 1.05, 4.6, 1.05, marbleMat, side * 7.1, 3.4, 100.8);
      addBox(root, 0.20, 4.0, 0.20, warmGlowMat, side * 6.52, 3.3, 100.8);
    }
    // Grand carved teak entrance doors + warm arch lighting
    addBox(root, 4.8, 4.3, 0.45, teakWoodMat, 0, 3.05, 108.0);
    addBox(root, 0.18, 4.3, 0.50, goldMat, 0, 3.05, 107.92);
    for (const side of [-1, 1]) {
      addFramedWindow(side * 12.2, 3.3, 108.9, 4.4, 3.4);
      addFramedWindow(side * 18.6, 3.3, 108.9, 4.0, 3.4);
      addBox(root, 0.28, 0.6, 0.22, warmGlowMat, side * 15.4, 3.8, 108.9);
      addFramedWindow(side * 23.1, 3.3, 121, 7.5, 3.4, Math.PI * 0.5);
    }

    // --- FLOOR 2 (FIRST FLOOR): y = 5.7 .. 10.1 (4.4m tall) ---
    // Overhanging floor slab + wrap-around balcony
    addBox(root, 48.5, 0.48, 27.5, darkSlateMat, 0, 5.9, 119.5);
    addBox(root, 44, 4.1, 22, marbleMat, 0, 8.15, 121);
    addBox(root, 16, 4.1, 23.5, ivoryMat, 0, 8.15, 120.5);
    // Full-width glass balcony balustrade
    addBox(root, 48.2, 1.15, 0.14, balustradeGlassMat, 0, 6.72, 105.9);
    addBox(root, 48.2, 0.10, 0.20, darkSlateMat, 0, 7.32, 105.9);
    for (const side of [-1, 1]) {
      addBox(root, 1.6, 4.1, 0.55, teakWoodMat, side * 20.5, 8.15, 109.9);
      addFramedWindow(side * 12.2, 8.15, 109.9, 4.6, 3.1);
      addFramedWindow(side * 16.8, 8.15, 109.9, 3.4, 3.1);
      addBox(root, 0.26, 0.55, 0.22, warmGlowMat, side * 8.6, 8.5, 108.6);
      addFramedWindow(side * 22.1, 8.15, 121, 7.0, 3.1, Math.PI * 0.5);
    }
    addFramedWindow(0, 8.15, 108.7, 6.6, 3.2);

    // --- FLOOR 3 (SECOND FLOOR): y = 10.1 .. 14.3 (4.2m tall) ---
    addBox(root, 45.5, 0.48, 24.5, darkSlateMat, 0, 10.35, 120.2);
    // Stepped setback creating left & right sky terraces!
    addBox(root, 36, 3.9, 19.5, ivoryMat, 0, 12.5, 121.5);
    addBox(root, 14.5, 3.9, 21, sandstoneMat, 0, 12.5, 121.0);
    // Second-floor front balcony + side sky-terrace glass railings
    addBox(root, 45.0, 1.1, 0.14, balustradeGlassMat, 0, 11.15, 108.1);
    addBox(root, 45.0, 0.10, 0.20, darkSlateMat, 0, 11.72, 108.1);
    for (const side of [-1, 1]) {
      addBox(root, 0.9, 4.0, 1.2, darkSlateMat, side * 17.5, 12.5, 111.5);
      addBox(root, 1.4, 3.9, 0.5, teakWoodMat, side * 10.2, 12.5, 111.6);
      addFramedWindow(side * 13.8, 12.5, 111.7, 3.8, 2.8);
      addFramedWindow(side * 3.8, 12.5, 110.5, 4.2, 2.9);
      addBox(root, 0.24, 0.5, 0.20, warmGlowMat, side * 7.6, 12.9, 110.4);
      addFramedWindow(side * 18.1, 12.5, 121.5, 6.0, 2.8, Math.PI * 0.5);
    }

    // --- FLOOR 4 (THIRD FLOOR / PENTHOUSE PAVILION): y = 14.3 .. 18.2 (3.9m tall) ---
    addBox(root, 38.5, 0.48, 21.5, darkSlateMat, 0, 14.65, 121.0);
    addBox(root, 27, 3.6, 16.5, marbleMat, 0, 16.65, 122.0);
    // Penthouse panoramic terrace balustrade
    addBox(root, 38.0, 1.1, 0.14, balustradeGlassMat, 0, 15.42, 110.4);
    addBox(root, 38.0, 0.10, 0.20, darkSlateMat, 0, 15.98, 110.4);
    addFramedWindow(0, 16.65, 113.7, 7.6, 2.7);
    for (const side of [-1, 1]) {
      addBox(root, 1.2, 3.6, 0.6, teakWoodMat, side * 12.6, 16.65, 113.7);
      addFramedWindow(side * 7.8, 16.65, 113.7, 3.8, 2.7);
      addBox(root, 0.24, 0.5, 0.20, warmGlowMat, side * 10.4, 17.0, 113.5);
    }

    // --- ROOFTOP CROWN & SKY PERGOLA: y = 18.2 .. 21.2 ---
    addBox(root, 30.5, 0.58, 19.0, darkSlateMat, 0, 18.65, 122.0);
    addBox(root, 28.5, 0.14, 17.5, warmGlowMat, 0, 18.28, 122.0);
    addBox(root, 29.8, 0.65, 0.45, sandstoneMat, 0, 19.2, 112.7);
    // Rooftop teak-and-steel pergola crown
    for (const pu of [-7.5, 7.5]) {
      for (const pv of [116, 123]) {
        addBox(root, 0.42, 2.2, 0.42, darkSlateMat, pu, 20.0, pv);
      }
    }
    for (let u = -8; u <= 8; u += 2) {
      addBox(root, 0.28, 0.24, 8.2, teakWoodMat, u, 21.15, 119.5);
    }

    // ==================== 6. SWIMMING POOL & OUTDOOR LOUNGE (u=31..55, v=112..124) ====================
    addBox(root, 36, 0.16, 34, marbleMat, 44, 0.08, 121);
    addBox(root, 24, 0.22, 12, waterMat, 43, 0.12, 118);
    addBox(root, 25.2, 0.28, 0.6, sandstoneMat, 43, 0.15, 111.7);
    addBox(root, 25.2, 0.28, 0.6, sandstoneMat, 43, 0.15, 124.3);
    addBox(root, 0.6, 0.28, 13.2, sandstoneMat, 30.7, 0.15, 118);
    addBox(root, 0.6, 0.28, 13.2, sandstoneMat, 55.3, 0.15, 118);
    const cushionMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.75 });
    for (let i = 0; i < 4; i++) {
      const lu = 34 + i * 5.2;
      addBox(root, 1.1, 0.32, 2.2, teakWoodMat, lu, 0.28, 108.5);
      addBox(root, 0.95, 0.14, 2.0, cushionMat, lu, 0.48, 108.5);
    }
    addBox(root, 12, 0.25, 6, teakWoodMat, 44, 4.1, 133);
    for (const pu of [38.5, 49.5]) {
      for (const pv of [130.5, 135.5]) {
        addBox(root, 0.4, 4.0, 0.4, darkSlateMat, pu, 2.0, pv);
      }
    }
    addBox(root, 7.5, 0.75, 1.4, cushionMat, 44, 0.55, 134);
    addBox(root, 2.8, 0.45, 1.4, teakWoodMat, 44, 0.35, 131.8);
    addBox(root, 8.0, 0.10, 0.10, warmGlowMat, 44, 3.92, 131);

    // ==================== 7. LANDSCAPED GARDENS & ROYAL PALMS ====================
    for (let v = 35; v <= 60; v += 8) {
      for (const side of [-1, 1]) {
        addBox(root, 0.24, 0.9, 0.24, darkSlateMat, side * 10.2, 0.45, v);
        addBox(root, 0.20, 0.22, 0.20, warmGlowMat, side * 10.2, 0.98, v);
      }
    }

    new THREE.GLTFLoader().load("assets/env/residence_palm.glb", (gltf) => {
      const palmBase = gltf.scene;
      palmBase.traverse((o) => {
        if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; }
      });
      const palmSpots = [
        [-14, 24, 1.15], [14, 24, 1.15],
        [-22, 34, 1.05], [22, 34, 1.05],
        [60, 110, 1.1], [60, 126, 1.1],
        [-52, 118, 1.15], [52, 92, 1.0],
      ];
      for (let i = 0; i < palmSpots.length; i++) {
        const [pu, pv, sc] = palmSpots[i];
        const p = palmBase.clone();
        p.position.set(pu, 0, -pv);
        p.rotation.y = i * 1.1;
        p.scale.setScalar(sc);
        root.add(p);
      }
    });

    // ==================== 8. HORSE STABLE, FENCED PADDOCK & 3 STATIONARY HORSES ====================
    const padFloor = new THREE.Mesh(new THREE.PlaneGeometry(39, 36), paddockGroundMat);
    padFloor.rotation.x = -Math.PI * 0.5;
    padFloor.position.set(-47.5, 0.035, -60);
    root.add(padFloor);

    addBox(root, 18, 3.8, 7.5, teakWoodMat, -54, 1.9, 73);
    addBox(root, 19.6, 0.85, 9.2, terracottaMat, -54, 4.15, 72.5);
    for (let s = 0; s < 3; s++) {
      const su = -60 + s * 6;
      addBox(root, 3.4, 2.5, 0.25, darkSlateMat, su, 1.25, 69.2);
      addBox(root, 1.1, 0.75, 0.9, hayMat, su + 1.8, 0.38, 67.5);
      addBox(root, 0.5, 0.22, 0.3, warmGlowMat, su, 3.35, 69.0);
    }

    for (let u = -67; u <= -28; u += 4.875) {
      addBox(root, 0.22, 1.5, 0.22, whiteFenceMat, u, 0.75, 42);
      addBox(root, 0.22, 1.5, 0.22, whiteFenceMat, u, 0.75, 78);
    }
    for (let v = 42; v <= 78; v += 4.5) {
      addBox(root, 0.22, 1.5, 0.22, whiteFenceMat, -67, 0.75, v);
      addBox(root, 0.22, 1.5, 0.22, whiteFenceMat, -28, 0.75, v);
    }
    for (const ry of [0.55, 0.95, 1.35]) {
      addBox(root, 39, 0.1, 0.08, whiteFenceMat, -47.5, ry, 42);
      addBox(root, 39, 0.1, 0.08, whiteFenceMat, -47.5, ry, 78);
      addBox(root, 0.08, 0.1, 36, whiteFenceMat, -67, ry, 60);
      addBox(root, 0.08, 0.1, 36, whiteFenceMat, -28, ry, 60);
    }

    // Exactly 5 Calm Stationary Horses along the front paddock fence (no running animation, no walking/roaming)
    new THREE.GLTFLoader().load("assets/env/farmhouse_horse.glb", (gltf) => {
      const configs = [
        { u: -61.0, v: 47.0, ry: Math.PI + 0.35, color: 0x4a2c1a }, // Dark Bay
        { u: -54.0, v: 45.5, ry: Math.PI - 0.20, color: 0x7c3f1d }, // Chestnut
        { u: -47.0, v: 48.0, ry: Math.PI + 0.15, color: 0xdcd6cc }, // Dapple Grey
        { u: -40.0, v: 45.5, ry: Math.PI - 0.45, color: 0x2c1b12 }, // Dark Brown
        { u: -33.0, v: 47.5, ry: Math.PI + 0.50, color: 0x8b5a2b }, // Bay
      ];
      for (let i = 0; i < configs.length; i++) {
        const cfg = configs[i];
        const hNode = i === 0 ? gltf.scene : gltf.scene.clone(true);
        hNode.scale.setScalar(0.0092);
        hNode.traverse((o) => {
          if (o.isMesh) {
            o.castShadow = false;
            o.receiveShadow = false;
            o.material = new THREE.MeshStandardMaterial({
              color: cfg.color,
              roughness: 0.65,
              metalness: 0.04,
            });
          }
        });
        hNode.position.set(cfg.u, 0.04, -cfg.v);
        hNode.rotation.y = cfg.ry;
        hNode.updateMatrix();
        hNode.matrixAutoUpdate = false;
        root.add(hNode);
      }
    });

    // ==================== 9. FOUR PERMANENT STATIC DISPLAY VEHICLES (ISOLATED EXTERIOR-ONLY) ====================
    let displayCarsStarted = false;
    const displayCarWraps = [];
    const STRIP_RE = /interior|seat|steering|steer_|dial|dash|engine|lowlod|phys_wheel|wheelmesh_|chassis_dummy|slipstream|neon_|overheat|toyota_fortuner_in_|toyota_in_dash/i;

    async function fetchGlbParsed(relUrl) {
      const useGz = typeof DecompressionStream !== "undefined";
      const resolveUrl = (ApexSim.AssetConfig && typeof ApexSim.AssetConfig.getAssetUrl === "function")
        ? ApexSim.AssetConfig.getAssetUrl(relUrl + (useGz ? ".gz" : ""))
        : (relUrl + (useGz ? ".gz" : ""));
      const resp = await fetch(resolveUrl);
      if (!resp.ok) throw new Error("HTTP " + resp.status);
      let buf;
      if (useGz && resp.body && typeof DecompressionStream !== "undefined") {
        const ds = new DecompressionStream("gzip");
        buf = await new Response(resp.body.pipeThrough(ds)).arrayBuffer();
      } else {
        buf = await resp.arrayBuffer();
      }
      return new Promise((res, rej) => {
        new THREE.GLTFLoader().parse(buf, "", res, rej);
      });
    }

    async function loadDisplayVehicles() {
      if (displayCarsStarted) return;
      displayCarsStarted = true;
      const V = ApexSim.VEHICLES || {};
      const slots = [
        { url: "assets/vehicles/maruti_baleno.glb", color: (V.maruti_baleno && V.maruti_baleno.color) || "#1d4ed8", u: -21.5, v: 96.5, ry: Math.PI - 0.20, isFortuner: false },
        { url: "assets/vehicles/scorpio_s11.glb", color: (V.mahindra_scorpio_s11 && V.mahindra_scorpio_s11.color) || "#14161a", u: -13.0, v: 96.5, ry: Math.PI - 0.10, isFortuner: false },
        { url: "assets/vehicles/toyota_fortuner_2021.glb", color: (V.fortuner_2021_4x4 && V.fortuner_2021_4x4.color) || "#f1f5f9", u: 13.0, v: 96.5, ry: Math.PI + 0.10, isFortuner: true },
        { url: "assets/vehicles/maruti_swift.glb", color: (V.maruti_swift && V.maruti_swift.color) || "#dc2626", u: 21.5, v: 96.5, ry: Math.PI + 0.20, isFortuner: false },
      ];

      const sharedGlassMat = new THREE.MeshStandardMaterial({
        color: 0x0f1722, roughness: 0.12, metalness: 0.25, transparent: true, opacity: 0.72, side: THREE.DoubleSide,
      });
      const tmpBox = new THREE.Box3();
      const tmpSize = new THREE.Vector3();

      for (let i = 0; i < slots.length; i++) {
        const sl = slots[i];
        try {
          const gltf = await fetchGlbParsed(sl.url);
          const rawScene = gltf.scene;
          const paintMat = new THREE.MeshStandardMaterial({
            color: new THREE.Color(sl.color), roughness: 0.24, metalness: 0.45,
            envMap: scene.environment || null, envMapIntensity: 1.1, side: THREE.DoubleSide,
          });

          // Strip non-exterior nodes (interiors, seats, dashboards, engines, lowlod, phys_wheel)
          const toStrip = [];
          rawScene.traverse((o) => {
            const nm = o.name || "";
            if (STRIP_RE.test(nm) && !/wheel_(lf|rf|lr|rr)_wheel/i.test(nm)) {
              toStrip.push(o);
            }
          });
          for (let si = 0; si < toStrip.length; si++) {
            const o = toStrip[si];
            if (o.parent) o.parent.remove(o);
            o.traverse((ch) => {
              if (ch.geometry) ch.geometry.dispose();
            });
          }

          // Lightweight static exterior materials (preserving native wheel/body hierarchy)
          rawScene.traverse((o) => {
            if (!o.isMesh || !o.material) return;
            o.castShadow = false;
            o.receiveShadow = false;
            const nm = (o.name || "").toLowerCase();
            const mapMat = (m) => {
              const mn = (m.name || "").toLowerCase();
              if (mn === "vehicle_licenseplate") { o.visible = false; return m; }
              if (mn === "vehicle_paint1" || (sl.isFortuner && mn.includes("paint"))) return paintMat;
              if (mn.includes("vehglass") || mn.includes("glass") || nm.includes("windscreen") || nm.includes("window_")) return sharedGlassMat;
              if (m.roughness !== undefined) {
                m.vertexColors = false;
                if (scene.environment) { m.envMap = scene.environment; m.envMapIntensity = 0.85; }
                m.side = THREE.DoubleSide;
              }
              return m;
            };
            o.material = Array.isArray(o.material) ? o.material.map(mapMat) : mapMat(o.material);
          });

          const carWrap = new THREE.Group();
          if (sl.isFortuner) {
            rawScene.updateMatrixWorld(true);
            const wLF = rawScene.getObjectByName("WHEEL_LF");
            const wLR = rawScene.getObjectByName("WHEEL_LR");
            let rotY = 0;
            if (wLF && wLR) {
              const pLF = new THREE.Vector3(), pLR = new THREE.Vector3();
              wLF.getWorldPosition(pLF);
              wLR.getWorldPosition(pLR);
              rotY = Math.PI - Math.atan2(pLF.x - pLR.x, pLF.z - pLR.z);
            }
            const rotWrap = new THREE.Group();
            rotWrap.rotation.y = rotY;
            rotWrap.add(rawScene);
            rotWrap.updateMatrixWorld(true);
            tmpBox.setFromObject(rotWrap);
            tmpBox.getSize(tmpSize);
            rotWrap.scale.setScalar(1.8422 / Math.max(0.1, tmpSize.y));
            carWrap.add(rotWrap);
          } else {
            carWrap.add(rawScene);
          }

          carWrap.updateMatrixWorld(true);
          tmpBox.setFromObject(carWrap);
          const yOff = isFinite(tmpBox.min.y) ? (0.04 - tmpBox.min.y) : 0.04;
          carWrap.position.set(sl.u, yOff, -sl.v);
          carWrap.rotation.y = sl.ry;
          carWrap.traverse((o) => {
            if (o.isMesh || o.isGroup) {
              o.updateMatrix();
              o.matrixAutoUpdate = false;
            }
          });
          root.add(carWrap);
          displayCarWraps.push(carWrap);
          // Yield briefly between vehicles so loading never hitches frame times
          await new Promise((r) => setTimeout(r, 120));
        } catch (err) {
          console.warn("Farmhouse static display car skipped:", sl.url, err);
        }
      }
    }

    // ==================== 10. NIGHT ARCHITECTURAL WARM LIGHTING ====================
    const gateLight = new THREE.PointLight(0xffb84d, 2.2, 42, 1.6);
    gateLight.position.set(0, 7.0, -28);
    const mansionLight = new THREE.PointLight(0xffc978, 2.6, 65, 1.4);
    mansionLight.position.set(0, 9.5, -102);
    const poolLight = new THREE.PointLight(0x38bdf8, 1.8, 36, 1.6);
    poolLight.position.set(43, 3.2, -118);
    root.add(gateLight, mansionLight, poolLight);

    let lastClockMs = performance.now();
    function update(camPos3, drawDist) {
      if (!camPos3) return;
      const dist = Math.hypot(camPos3.x - origin3.x, camPos3.z - origin3.z);
      const maxD = Math.max(850, drawDist || 1200);
      root.visible = dist <= maxD;
      if (!root.visible) return;

      if (!displayCarsStarted && dist < 450) {
        loadDisplayVehicles();
      }
      const showCars = dist < 340;
      for (let ci = 0; ci < displayCarWraps.length; ci++) {
        if (displayCarWraps[ci].visible !== showCars) displayCarWraps[ci].visible = showCars;
      }

      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastClockMs) * 0.001));
      lastClockMs = now;

      if (dist < 280) {
        waterTex.offset.x = (waterTex.offset.x + dt * 0.04) % 1;
        waterTex.offset.y = (waterTex.offset.y + dt * 0.025) % 1;
      }
    }

    return { root, update };
  }

  ApexSim.Farmhouse = { buildFarmhouseWorld };
})(window);
