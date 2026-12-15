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

    // Coordinate helper: local estate (u along road, v inward left, y height) -> Three.js local (u, y, -v)
    const addBox = (parent, w, h, d, mat, u, y, v, ry = 0) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(u, y, -v);
      if (ry) m.rotation.y = ry;
      m.castShadow = false;
      m.receiveShadow = true;
      parent.add(m);
      return m;
    };

    // ==================== PROCEDURAL TEXTURES & MATERIALS ====================
    const stoneTex = makeTileTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = "#d9cfc1";
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 64) {
        for (let x = 0; x < w; x += 64) {
          const v = 205 + (((x * 13 + y * 29) & 31) - 15);
          ctx.fillStyle = `rgb(${v},${v - 9},${v - 20})`;
          ctx.fillRect(x + 2, y + 2, 60, 60);
        }
      }
    }, 18, 18);

    const cobbleTex = makeTileTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = "#7b746a";
      ctx.fillRect(0, 0, w, h);
      for (let r = 0; r < 8; r++) {
        const off = (r % 2) * 16;
        for (let c = -1; c < 8; c++) {
          const shade = 148 + (((r * 19 + c * 37) & 31) - 16);
          ctx.fillStyle = `rgb(${shade + 8},${shade},${shade - 10})`;
          ctx.fillRect(c * 32 + off + 2, r * 32 + 2, 28, 28);
        }
      }
    }, 16, 16);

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

    const travertineMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.72, metalness: 0.05 });
    const sandstoneMat = new THREE.MeshStandardMaterial({ color: 0xc8a97e, roughness: 0.78, metalness: 0.04 });
    const creamStuccoMat = new THREE.MeshStandardMaterial({ color: 0xf0e9de, roughness: 0.68, metalness: 0.03 });
    const darkStoneMat = new THREE.MeshStandardMaterial({ color: 0x383c44, roughness: 0.62, metalness: 0.14 });
    const teakWoodMat = new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.58, metalness: 0.06 });
    const whiteFenceMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.52, metalness: 0.06 });
    const wroughtIronMat = new THREE.MeshStandardMaterial({ color: 0x1e2229, roughness: 0.36, metalness: 0.82 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.28, metalness: 0.88 });
    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x1a2c3d, roughness: 0.08, metalness: 0.15, clearcoat: 1.0, transparent: true, opacity: 0.72 });
    const cobbleMat = new THREE.MeshStandardMaterial({ map: cobbleTex, roughness: 0.82, metalness: 0.04 });
    const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.86, metalness: 0.05 });
    const lawnMat = new THREE.MeshStandardMaterial({ map: lawnTex, roughness: 0.92, metalness: 0.0 });
    const paddockGroundMat = new THREE.MeshStandardMaterial({ color: 0x4b6b33, roughness: 0.94, metalness: 0.0 });
    const waterMat = new THREE.MeshStandardMaterial({ map: waterTex, color: 0x38bdf8, roughness: 0.18, metalness: 0.12, emissive: new THREE.Color(0x0369a1), emissiveIntensity: 0.35 });
    const warmGlowMat = new THREE.MeshStandardMaterial({ color: 0xfff3d1, emissive: new THREE.Color(0xffb84d), emissiveIntensity: 1.85, roughness: 0.25 });
    const terracottaMat = new THREE.MeshStandardMaterial({ color: 0x9a462c, roughness: 0.78, metalness: 0.05 });
    const hayMat = new THREE.MeshStandardMaterial({ color: 0xd4a64a, roughness: 0.92, metalness: 0.0 });

    // ==================== 1. ESTATE GROUND, LAWNS, DRIVEWAY & PARKING COURTYARD ====================
    // Full estate lawn base (150m x 130m)
    const lawnBase = new THREE.Mesh(new THREE.PlaneGeometry(152, 132), lawnMat);
    lawnBase.rotation.x = -Math.PI * 0.5;
    lawnBase.position.set(0, 0.02, -93);
    lawnBase.receiveShadow = true;
    root.add(lawnBase);

    // Smooth entrance asphalt apron connecting expressway shoulder (v=16.5) to Welcome Gate (v=28)
    const entryApron = new THREE.Mesh(new THREE.PlaneGeometry(22, 12.2), asphaltMat);
    entryApron.rotation.x = -Math.PI * 0.5;
    entryApron.position.set(0, 0.03, -22.2);
    root.add(entryApron);

    // Main Royal Boulevard (v=28..52) + Huge Paved Courtyard (u=-46..46, v=52..107)
    const mainDrive = new THREE.Mesh(new THREE.PlaneGeometry(18, 25), cobbleMat);
    mainDrive.rotation.x = -Math.PI * 0.5;
    mainDrive.position.set(0, 0.04, -40);
    root.add(mainDrive);

    const courtyard = new THREE.Mesh(new THREE.PlaneGeometry(92, 55), cobbleMat);
    courtyard.rotation.x = -Math.PI * 0.5;
    courtyard.position.set(0, 0.04, -79.5);
    root.add(courtyard);

    // Parking bay stone borders (5 Carport bays West + 5 VIP bays East + 4 Mansion front bays)
    const bayLineMat = new THREE.MeshStandardMaterial({ color: 0xe2d9c8, roughness: 0.7 });
    for (let i = 0; i <= 5; i++) {
      addBox(root, 0.18, 0.03, 7.5, bayLineMat, -44 + i * 4.5, 0.055, 95);
      addBox(root, 0.18, 0.03, 7.5, bayLineMat, 21.5 + i * 4.5, 0.055, 95);
    }

    // ==================== 2. GRAND WELCOME GATE ("BHARAT FARMHOUSE") ====================
    // Twin monumental pillars (u = ±8.8, v = 28)
    for (const side of [-1, 1]) {
      const pu = side * 8.8;
      addBox(root, 3.4, 1.2, 3.4, sandstoneMat, pu, 0.6, 28);
      addBox(root, 2.8, 5.8, 2.8, travertineMat, pu, 4.1, 28);
      addBox(root, 3.3, 0.65, 3.3, sandstoneMat, pu, 7.3, 28);
      addBox(root, 1.4, 0.9, 1.4, goldMat, pu, 8.05, 28);
      // Warm vertical architectural light strips
      addBox(root, 0.16, 4.8, 0.16, warmGlowMat, pu - side * 1.42, 4.0, 26.6);
      addBox(root, 0.16, 4.8, 0.16, warmGlowMat, pu - side * 1.42, 4.0, 29.4);
    }
    // Grand overhead architrave & illuminated "BHARAT FARMHOUSE" sign
    addBox(root, 21.4, 1.85, 2.5, sandstoneMat, 0, 8.4, 28);
    addBox(root, 19.6, 0.35, 2.8, darkStoneMat, 0, 9.45, 28);
    addBox(root, 16.0, 0.18, 0.18, warmGlowMat, 0, 7.42, 26.8);

    const gateSignTex = makeSignTex("BHARAT FARMHOUSE", "PRIVATE LUXURY ESTATE · EST. 2026", "#161922", "#d4af37", "#f8e29b");
    const gateSignMat = new THREE.MeshStandardMaterial({
      map: gateSignTex, emissiveMap: gateSignTex, emissive: new THREE.Color(0xffffff), emissiveIntensity: 0.72, roughness: 0.35,
    });
    const signFront = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 1.65), gateSignMat);
    signFront.position.set(0, 8.4, -26.72);
    root.add(signFront);
    const signBack = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 1.65), gateSignMat);
    signBack.position.set(0, 8.4, -29.28);
    signBack.rotation.y = Math.PI;
    root.add(signBack);

    // Ornate double iron gates swung wide open (+84 deg inward)
    for (const side of [-1, 1]) {
      const gateLeaf = new THREE.Group();
      gateLeaf.position.set(side * 7.2, 0, -28.0);
      gateLeaf.rotation.y = side * 1.42;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.14, 0.14), wroughtIronMat);
      frame.position.set(-side * 3.2, 2.9, 0);
      const botFrame = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.18, 0.14), wroughtIronMat);
      botFrame.position.set(-side * 3.2, 0.35, 0);
      gateLeaf.add(frame, botFrame);
      for (let b = 0; b < 9; b++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.7, 0.08), wroughtIronMat);
        bar.position.set(-side * (0.4 + b * 0.7), 1.65, 0);
        gateLeaf.add(bar);
      }
      const crest = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 12), goldMat);
      crest.rotation.x = Math.PI * 0.5;
      crest.position.set(-side * 3.2, 1.75, 0);
      gateLeaf.add(crest);
      root.add(gateLeaf);
    }

    // Security Guard Cabin (u=-12.5, v=32.5)
    addBox(root, 4.6, 3.0, 4.2, creamStuccoMat, -12.5, 1.5, 32.5);
    addBox(root, 5.4, 0.35, 5.0, darkStoneMat, -12.5, 3.15, 32.5);
    addBox(root, 2.4, 1.3, 0.14, glassMat, -10.22, 1.85, 32.5, Math.PI * 0.5);
    addBox(root, 2.4, 1.3, 0.14, glassMat, -12.5, 1.85, 30.38);
    addBox(root, 0.9, 0.14, 0.14, warmGlowMat, -12.5, 2.95, 30.1);

    // Estate Boundary Walls + Pillar Lamps
    addBox(root, 64.5, 2.4, 0.7, creamStuccoMat, -42.75, 1.2, 28);
    addBox(root, 64.5, 2.4, 0.7, creamStuccoMat, 42.75, 1.2, 28);
    addBox(root, 0.7, 2.4, 130, creamStuccoMat, -75, 1.2, 93);
    addBox(root, 0.7, 2.4, 130, creamStuccoMat, 75, 1.2, 93);
    addBox(root, 150, 2.4, 0.7, creamStuccoMat, 0, 1.2, 158);
    for (let u = -75; u <= 75; u += 15) {
      if (Math.abs(u) < 12) continue;
      addBox(root, 1.1, 2.9, 1.1, sandstoneMat, u, 1.45, 28);
      addBox(root, 0.45, 0.35, 0.45, warmGlowMat, u, 3.08, 28);
    }

    // ==================== 3. CENTRAL CIRCULAR FOUNTAIN (u=0, v=68) ====================
    const fGroup = new THREE.Group();
    fGroup.position.set(0, 0, -68);
    const fBase = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 6.7, 0.75, 32), sandstoneMat);
    fBase.position.y = 0.38;
    const fWater = new THREE.Mesh(new THREE.CylinderGeometry(5.9, 5.9, 0.62, 32), waterMat);
    fWater.position.y = 0.45;
    const fCol = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.25, 2.4, 20), travertineMat);
    fCol.position.y = 1.5;
    const fBowl1 = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 1.1, 0.75, 24), travertineMat);
    fBowl1.position.y = 2.5;
    const fBowl2 = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 0.65, 0.55, 24), travertineMat);
    fBowl2.position.y = 3.7;
    const fJet = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.38, 1.6, 12), waterMat);
    fJet.position.y = 4.6;
    const fRingGlow = new THREE.Mesh(new THREE.TorusGeometry(6.1, 0.08, 8, 40), warmGlowMat);
    fRingGlow.rotation.x = Math.PI * 0.5;
    fRingGlow.position.y = 0.78;
    fGroup.add(fBase, fWater, fCol, fBowl1, fBowl2, fJet, fRingGlow);
    root.add(fGroup);

    // ==================== 4. COVERED LUXURY CARPORT (u=-33, v=95) ====================
    addBox(root, 24.5, 0.35, 14.5, darkStoneMat, -33, 3.85, 95);
    addBox(root, 23.2, 0.25, 13.2, teakWoodMat, -33, 3.65, 95);
    for (const pu of [-44.8, -21.2]) {
      for (const pv of [88.2, 101.2]) {
        addBox(root, 0.55, 3.7, 0.55, darkStoneMat, pu, 1.85, pv);
      }
    }
    for (let u = -41; u <= -25; u += 4) {
      addBox(root, 0.6, 0.08, 0.6, warmGlowMat, u, 3.5, 95);
    }

    // ==================== 5. MASSIVE TWO-STOREY LUXURY INDIAN MANSION (u=0, v=120) ====================
    // Plinth & grand steps
    addBox(root, 48, 0.7, 26, sandstoneMat, 0, 0.35, 120);
    // Ground floor & First floor main volumes
    addBox(root, 45, 5.0, 23, creamStuccoMat, 0, 3.2, 120);
    addBox(root, 41, 4.4, 21, creamStuccoMat, 0, 8.2, 120);
    // Overhanging Indian-modernist flat roof slabs & parapets
    addBox(root, 47, 0.55, 25, darkStoneMat, 0, 5.85, 120);
    addBox(root, 44, 0.65, 24, darkStoneMat, 0, 10.65, 120);
    addBox(root, 42, 0.14, 22, warmGlowMat, 0, 10.28, 120);
    // Upper wrap-around balcony railing (glass + steel)
    addBox(root, 44, 1.05, 0.12, glassMat, 0, 6.65, 107.8);
    addBox(root, 44, 0.10, 0.16, darkStoneMat, 0, 7.2, 107.8);
    // Grand Porte-Cochere (covered car drop-off at v=100..108, clearance 5.2m)
    addBox(root, 15.6, 0.55, 8.5, darkStoneMat, 0, 5.6, 104);
    addBox(root, 14.2, 0.25, 7.5, teakWoodMat, 0, 5.25, 104);
    addBox(root, 1.1, 5.2, 1.1, sandstoneMat, -6.7, 2.6, 101.2);
    addBox(root, 1.1, 5.2, 1.1, sandstoneMat, 6.7, 2.6, 101.2);
    addBox(root, 0.25, 4.2, 0.25, warmGlowMat, -6.1, 2.8, 101.2);
    addBox(root, 0.25, 4.2, 0.25, warmGlowMat, 6.1, 2.8, 101.2);
    // Grand carved teak double entrance doors + warm arch lights
    addBox(root, 4.6, 4.2, 0.4, teakWoodMat, 0, 2.8, 108.4);
    addBox(root, 0.14, 4.2, 0.45, goldMat, 0, 2.8, 108.35);
    // Architectural teak louvers & floor-to-ceiling tinted glass windows (front & sides)
    for (const side of [-1, 1]) {
      for (const wu of [11.5, 17.5]) {
        addBox(root, 4.2, 3.8, 0.25, glassMat, side * wu, 3.2, 108.45);
        addBox(root, 4.2, 3.2, 0.25, glassMat, side * wu, 8.2, 109.45);
      }
      addBox(root, 1.8, 9.6, 0.6, teakWoodMat, side * 21.5, 5.4, 108.4);
      addBox(root, 0.2, 3.8, 8.5, glassMat, side * 22.55, 3.2, 120);
      addBox(root, 0.2, 3.2, 8.5, glassMat, side * 20.55, 8.2, 120);
    }

    // ==================== 6. SWIMMING POOL & OUTDOOR LOUNGE (u=31..55, v=112..124) ====================
    // Travertine sundeck
    addBox(root, 36, 0.16, 34, travertineMat, 44, 0.08, 121);
    // Pool water & coping rim
    addBox(root, 24, 0.22, 12, waterMat, 43, 0.12, 118);
    addBox(root, 25.2, 0.28, 0.6, sandstoneMat, 43, 0.15, 111.7);
    addBox(root, 25.2, 0.28, 0.6, sandstoneMat, 43, 0.15, 124.3);
    addBox(root, 0.6, 0.28, 13.2, sandstoneMat, 30.7, 0.15, 118);
    addBox(root, 0.6, 0.28, 13.2, sandstoneMat, 55.3, 0.15, 118);
    // 4 Sun loungers + 2 umbrellas
    const cushionMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.75 });
    for (let i = 0; i < 4; i++) {
      const lu = 34 + i * 5.2;
      addBox(root, 1.1, 0.32, 2.2, teakWoodMat, lu, 0.28, 108.5);
      addBox(root, 0.95, 0.14, 2.0, cushionMat, lu, 0.48, 108.5);
    }
    // Poolside Cabana Lounge (u=44, v=133)
    addBox(root, 12, 0.25, 6, teakWoodMat, 44, 4.1, 133);
    for (const pu of [38.5, 49.5]) {
      for (const pv of [130.5, 135.5]) {
        addBox(root, 0.4, 4.0, 0.4, darkStoneMat, pu, 2.0, pv);
      }
    }
    addBox(root, 7.5, 0.75, 1.4, cushionMat, 44, 0.55, 134);
    addBox(root, 2.8, 0.45, 1.4, teakWoodMat, 44, 0.35, 131.8);
    addBox(root, 8.0, 0.10, 0.10, warmGlowMat, 44, 3.92, 131);

    // ==================== 7. LANDSCAPED GARDENS & ROYAL PALMS ====================
    // Garden bollard lights along driveway
    for (let v = 35; v <= 60; v += 8) {
      for (const side of [-1, 1]) {
        addBox(root, 0.24, 0.9, 0.24, darkStoneMat, side * 10.2, 0.45, v);
        addBox(root, 0.20, 0.22, 0.20, warmGlowMat, side * 10.2, 0.98, v);
      }
    }
    // Flower beds (marigold & bougainvillea accents)
    const flowerMat1 = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.85 });
    const flowerMat2 = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.85 });
    for (let i = 0; i < 6; i++) {
      addBox(root, 3.2, 0.42, 1.6, i % 2 === 0 ? flowerMat1 : flowerMat2, -16 + i * 6.4, 0.22, 106);
    }

    // Reuse existing residence_palm.glb cleanly for entrance & garden palms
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

    // ==================== 8. HORSE STABLE, FENCED PADDOCK & 3 ANIMATED HORSES ====================
    // Natural paddock earth/grass pad (u=-67..-28, v=42..78)
    const padFloor = new THREE.Mesh(new THREE.PlaneGeometry(39, 36), paddockGroundMat);
    padFloor.rotation.x = -Math.PI * 0.5;
    padFloor.position.set(-47.5, 0.035, -60);
    root.add(padFloor);

    // 3-Stall Timber & Stone Stable (u=-54, v=72)
    addBox(root, 18, 3.8, 7.5, teakWoodMat, -54, 1.9, 73);
    addBox(root, 19.6, 0.85, 9.2, terracottaMat, -54, 4.15, 72.5);
    for (let s = 0; s < 3; s++) {
      const su = -60 + s * 6;
      addBox(root, 3.4, 2.5, 0.25, darkStoneMat, su, 1.25, 69.2);
      addBox(root, 1.1, 0.75, 0.9, hayMat, su + 1.8, 0.38, 67.5);
      addBox(root, 0.5, 0.22, 0.3, warmGlowMat, su, 3.35, 69.0);
    }

    // White 3-Rail Paddock Fence around (u=-67..-28, v=42..78)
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

    // Load Three.js Horse.glb (MIT) — 3 animated horses inside paddock
    const horses = [];
    new THREE.GLTFLoader().load("assets/env/farmhouse_horse.glb", (gltf) => {
      const clip = gltf.animations && gltf.animations[0];
      const configs = [
        { u: -40, v: 50, color: 0x4a2c1a, rx: 6.5, rz: 4.5, speed: 0.26, phase: 0.0 },
        { u: -54, v: 56, color: 0x7c3f1d, rx: 5.5, rz: 4.0, speed: 0.22, phase: 2.1 },
        { u: -44, v: 63, color: 0xdcd6cc, rx: 4.5, rz: 3.5, speed: 0.19, phase: 4.2 },
      ];
      for (let i = 0; i < configs.length; i++) {
        const cfg = configs[i];
        const hNode = i === 0 ? gltf.scene : gltf.scene.clone(true);
        hNode.scale.setScalar(0.0092); // ~1.67m realistic horse height
        hNode.traverse((o) => {
          if (o.isMesh) {
            o.castShadow = false;
            o.receiveShadow = false;
            o.material = new THREE.MeshStandardMaterial({
              color: cfg.color,
              roughness: 0.65,
              metalness: 0.04,
              morphTargets: true,
            });
          }
        });
        hNode.position.set(cfg.u, 0.04, -cfg.v);
        root.add(hNode);
        let mixer = null;
        if (clip) {
          mixer = new THREE.AnimationMixer(hNode);
          const act = mixer.clipAction(clip);
          act.timeScale = 0.42;
          act.play();
        }
        horses.push({ node: hNode, mixer, ...cfg });
      }
    });

    // ==================== 9. NIGHT ARCHITECTURAL WARM POINT LIGHTS (ACTIVATED NEARBY) ====================
    const gateLight = new THREE.PointLight(0xffb84d, 2.2, 42, 1.6);
    gateLight.position.set(0, 7.0, -28);
    const mansionLight = new THREE.PointLight(0xffc978, 2.4, 58, 1.5);
    mansionLight.position.set(0, 6.5, -103);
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

      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastClockMs) * 0.001));
      lastClockMs = now;

      if (dist < 280) {
        // Gentle fountain & pool water shimmer
        waterTex.offset.x = (waterTex.offset.x + dt * 0.05) % 1;
        waterTex.offset.y = (waterTex.offset.y + dt * 0.03) % 1;
        const tSec = now * 0.001;
        for (let i = 0; i < horses.length; i++) {
          const h = horses[i];
          if (h.mixer) h.mixer.update(dt);
          const ang = tSec * h.speed + h.phase;
          const nu = h.u + Math.cos(ang) * h.rx;
          const nv = h.v + Math.sin(ang) * h.rz;
          const du = -Math.sin(ang) * h.rx * h.speed;
          const dv = Math.cos(ang) * h.rz * h.speed;
          h.node.position.set(nu, 0.04, -nv);
          h.node.rotation.y = Math.atan2(du, -dv);
        }
      }
    }

    return { root, update };
  }

  ApexSim.Farmhouse = { buildFarmhouseWorld };
})(window);
