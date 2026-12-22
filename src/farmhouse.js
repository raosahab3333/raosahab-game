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

  // Merge static meshes sharing the same material into single draw calls (massive FPP/mansion FPS boost)
  function mergeStaticByMaterial(srcGroup, outGroup, receiveShadow = false) {
    srcGroup.updateMatrixWorld(true);
    const buckets = new Map();
    const keepUnmerged = [];

    srcGroup.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.visible) return;
      if (Array.isArray(o.material)) {
        keepUnmerged.push(o);
        return;
      }
      const m = o.material;
      if (!m) return;
      let b = buckets.get(m.uuid);
      if (!b) {
        b = { mat: m, geos: [] };
        buckets.set(m.uuid, b);
      }
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      g.applyMatrix4(o.matrixWorld);
      if (!g.attributes.normal) g.computeVertexNormals();
      b.geos.push(g);
    });

    for (const o of keepUnmerged) {
      o.matrixWorld.decompose(o.position, o.quaternion, o.scale);
      o.castShadow = false;
      o.receiveShadow = receiveShadow;
      o.updateMatrix();
      o.matrixAutoUpdate = false;
      outGroup.add(o);
    }

    buckets.forEach(({ mat, geos }) => {
      let totalVerts = 0;
      for (let i = 0; i < geos.length; i++) {
        totalVerts += geos[i].attributes.position.count;
      }
      if (!totalVerts) return;
      const posArr = new Float32Array(totalVerts * 3);
      const normArr = new Float32Array(totalVerts * 3);
      const uvArr = new Float32Array(totalVerts * 2);
      let off3 = 0, off2 = 0;
      for (let i = 0; i < geos.length; i++) {
        const g = geos[i];
        const p = g.attributes.position;
        const n = g.attributes.normal;
        const uv = g.attributes.uv;
        const cnt = p.count;
        posArr.set(p.array.subarray(0, cnt * 3), off3);
        if (n) normArr.set(n.array.subarray(0, cnt * 3), off3);
        if (uv) uvArr.set(uv.array.subarray(0, cnt * 2), off2);
        off3 += cnt * 3;
        off2 += cnt * 2;
        g.dispose();
      }
      const merged = new THREE.BufferGeometry();
      merged.setAttribute("position", new THREE.BufferAttribute(posArr, 3));
      merged.setAttribute("normal", new THREE.BufferAttribute(normArr, 3));
      merged.setAttribute("uv", new THREE.BufferAttribute(uvArr, 2));
      const mesh = new THREE.Mesh(merged, mat);
      mesh.castShadow = false;
      mesh.receiveShadow = receiveShadow;
      mesh.updateMatrix();
      mesh.matrixAutoUpdate = false;
      outGroup.add(mesh);
    });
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
    root.updateMatrix();
    root.matrixAutoUpdate = false;
    root.updateMatrixWorld(true);
    scene.add(root);

    // Precomputed world-space bounding spheres for zero-cost frustum culling
    const estateSphere = new THREE.Sphere(
      new THREE.Vector3(0, 10, -93).applyMatrix4(root.matrixWorld),
      125
    );
    const paddockSphere = new THREE.Sphere(
      new THREE.Vector3(-47.5, 1.8, -58).applyMatrix4(root.matrixWorld),
      28
    );

    const staticBuild = new THREE.Group();
    const addBox = (parent, w, h, d, mat, u, y, v, ry = 0) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(u, y, -v);
      if (ry) m.rotation.y = ry;
      parent.add(m);
      return m;
    };

    // ==================== ARCHITECTURAL TEXTURES & LIGHTWEIGHT MATERIALS ====================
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
    // Lightweight StandardMaterials instead of heavy MeshPhysicalMaterial clearcoat/transmission for smooth FPP
    const windowGlassMat = new THREE.MeshStandardMaterial({
      color: 0x1e3246, roughness: 0.12, metalness: 0.55,
      emissive: new THREE.Color(0x3a2a14), emissiveIntensity: 0.32,
    });
    const balustradeGlassMat = new THREE.MeshStandardMaterial({
      color: 0x1a2c3d, roughness: 0.14, metalness: 0.35, transparent: true, opacity: 0.58, depthWrite: false,
    });
    const cobbleMat = new THREE.MeshStandardMaterial({ map: cobbleTex, roughness: 0.82, metalness: 0.04 });
    const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.86, metalness: 0.05 });
    const lawnMat = new THREE.MeshStandardMaterial({ map: lawnTex, roughness: 0.92, metalness: 0.0 });
    const paddockGroundMat = new THREE.MeshStandardMaterial({ color: 0x4b6b33, roughness: 0.94, metalness: 0.0 });
    const waterMat = new THREE.MeshStandardMaterial({ map: waterTex, color: 0x38bdf8, roughness: 0.18, metalness: 0.12, emissive: new THREE.Color(0x0369a1), emissiveIntensity: 0.35 });
    const warmGlowMat = new THREE.MeshStandardMaterial({ color: 0xfff3d1, emissive: new THREE.Color(0xffb84d), emissiveIntensity: 1.85, roughness: 0.25 });
    const terracottaMat = new THREE.MeshStandardMaterial({ color: 0x9a462c, roughness: 0.78, metalness: 0.05 });
    const hayMat = new THREE.MeshStandardMaterial({ color: 0xd4a64a, roughness: 0.92, metalness: 0.0 });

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
      staticBuild.add(wg);
    };

    // ==================== 1. ESTATE GROUND, LAWNS, DRIVEWAY & COURTYARD ====================
    const lawnBase = new THREE.Mesh(new THREE.PlaneGeometry(152, 132), lawnMat);
    lawnBase.rotation.x = -Math.PI * 0.5;
    lawnBase.position.set(0, 0.02, -93);
    lawnBase.receiveShadow = false;
    lawnBase.updateMatrix();
    lawnBase.matrixAutoUpdate = false;
    root.add(lawnBase);

    const entryApron = new THREE.Mesh(new THREE.PlaneGeometry(22, 12.2), asphaltMat);
    entryApron.rotation.x = -Math.PI * 0.5;
    entryApron.position.set(0, 0.03, -22.2);
    entryApron.receiveShadow = false;
    entryApron.updateMatrix();
    entryApron.matrixAutoUpdate = false;
    root.add(entryApron);

    const mainDrive = new THREE.Mesh(new THREE.PlaneGeometry(18, 25), cobbleMat);
    mainDrive.rotation.x = -Math.PI * 0.5;
    mainDrive.position.set(0, 0.04, -40);
    mainDrive.receiveShadow = false;
    mainDrive.updateMatrix();
    mainDrive.matrixAutoUpdate = false;
    root.add(mainDrive);

    const courtyard = new THREE.Mesh(new THREE.PlaneGeometry(92, 55), cobbleMat);
    courtyard.rotation.x = -Math.PI * 0.5;
    courtyard.position.set(0, 0.04, -79.5);
    courtyard.receiveShadow = false;
    courtyard.updateMatrix();
    courtyard.matrixAutoUpdate = false;
    root.add(courtyard);

    // ==================== 2. GRAND WELCOME GATE ("BHARAT FARMHOUSE") ====================
    for (const side of [-1, 1]) {
      const pu = side * 8.8;
      addBox(staticBuild, 3.8, 1.1, 3.8, darkSlateMat, pu, 0.55, 28);
      addBox(staticBuild, 3.3, 6.0, 3.3, sandstoneMat, pu, 4.1, 28);
      addBox(staticBuild, 2.5, 5.2, 3.45, marbleMat, pu, 4.1, 28);
      addBox(staticBuild, 3.7, 0.65, 3.7, darkSlateMat, pu, 7.35, 28);
      addBox(staticBuild, 1.5, 0.95, 1.5, goldMat, pu, 8.15, 28);
      addBox(staticBuild, 0.18, 4.8, 0.18, warmGlowMat, pu - side * 1.65, 4.1, 26.35);
      addBox(staticBuild, 0.18, 4.8, 0.18, warmGlowMat, pu - side * 1.65, 4.1, 29.65);
    }
    addBox(staticBuild, 22.0, 2.0, 2.8, sandstoneMat, 0, 8.5, 28);
    addBox(staticBuild, 20.6, 0.42, 3.2, darkSlateMat, 0, 9.7, 28);
    addBox(staticBuild, 16.4, 0.20, 0.20, warmGlowMat, 0, 7.45, 26.6);

    const gateSignTex = makeSignTex("BHARAT FARMHOUSE", "PRIVATE LUXURY ESTATE · EST. 2026", "#161922", "#d4af37", "#f8e29b");
    const gateSignMat = new THREE.MeshStandardMaterial({
      map: gateSignTex, emissiveMap: gateSignTex, emissive: new THREE.Color(0xffffff), emissiveIntensity: 0.78, roughness: 0.35,
    });
    const signFront = new THREE.Mesh(new THREE.PlaneGeometry(12.2, 1.75), gateSignMat);
    signFront.position.set(0, 8.5, -26.56);
    staticBuild.add(signFront);
    const signBack = new THREE.Mesh(new THREE.PlaneGeometry(12.2, 1.75), gateSignMat);
    signBack.position.set(0, 8.5, -29.44);
    signBack.rotation.y = Math.PI;
    staticBuild.add(signBack);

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
      staticBuild.add(gateLeaf);
    }

    addBox(staticBuild, 4.8, 3.1, 4.4, ivoryMat, -12.5, 1.55, 32.5);
    addBox(staticBuild, 5.6, 0.38, 5.2, darkSlateMat, -12.5, 3.25, 32.5);
    addBox(staticBuild, 2.4, 1.3, 0.14, windowGlassMat, -10.12, 1.9, 32.5, Math.PI * 0.5);
    addBox(staticBuild, 2.4, 1.3, 0.14, windowGlassMat, -12.5, 1.9, 30.28);
    addBox(staticBuild, 0.9, 0.14, 0.14, warmGlowMat, -12.5, 3.05, 30.0);

    addBox(staticBuild, 64.5, 2.4, 0.7, ivoryMat, -42.75, 1.2, 28);
    addBox(staticBuild, 64.5, 2.4, 0.7, ivoryMat, 42.75, 1.2, 28);
    addBox(staticBuild, 0.7, 2.4, 130, ivoryMat, -75, 1.2, 93);
    addBox(staticBuild, 0.7, 2.4, 130, ivoryMat, 75, 1.2, 93);
    addBox(staticBuild, 150, 2.4, 0.7, ivoryMat, 0, 1.2, 158);
    for (let u = -75; u <= 75; u += 15) {
      if (Math.abs(u) < 12) continue;
      addBox(staticBuild, 1.15, 2.95, 1.15, sandstoneMat, u, 1.48, 28);
      addBox(staticBuild, 0.45, 0.35, 0.45, warmGlowMat, u, 3.12, 28);
    }

    // ==================== 3. CENTRAL TIERED FOUNTAIN (u=+8.0, v=68) ====================
    const fGroup = new THREE.Group();
    fGroup.position.set(8.0, 0, -68);
    const fBase = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 6.7, 0.8, 24), sandstoneMat);
    fBase.position.y = 0.4;
    const fRim = new THREE.Mesh(new THREE.TorusGeometry(6.3, 0.25, 8, 28), marbleMat);
    fRim.rotation.x = Math.PI * 0.5;
    fRim.position.y = 0.8;
    const fWater = new THREE.Mesh(new THREE.CylinderGeometry(5.95, 5.95, 0.65, 24), waterMat);
    fWater.position.y = 0.48;
    const fCol = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.35, 2.6, 16), marbleMat);
    fCol.position.y = 1.6;
    const fBowl1 = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 1.15, 0.75, 20), sandstoneMat);
    fBowl1.position.y = 2.6;
    const fBowl2 = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 0.7, 0.55, 18), marbleMat);
    fBowl2.position.y = 3.85;
    const fFinial = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), goldMat);
    fFinial.position.y = 4.35;
    const fJet = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.36, 1.8, 10), waterMat);
    fJet.position.y = 5.1;
    const fRingGlow = new THREE.Mesh(new THREE.TorusGeometry(6.0, 0.07, 6, 28), warmGlowMat);
    fRingGlow.rotation.x = Math.PI * 0.5;
    fRingGlow.position.y = 0.82;
    fGroup.add(fBase, fRim, fWater, fCol, fBowl1, fBowl2, fFinial, fJet, fRingGlow);
    staticBuild.add(fGroup);

    // ==================== 4. COVERED LUXURY CARPORT (u=-33, v=95) ====================
    addBox(staticBuild, 24.5, 0.35, 14.5, darkSlateMat, -33, 3.85, 95);
    addBox(staticBuild, 23.2, 0.25, 13.2, teakWoodMat, -33, 3.65, 95);
    for (const pu of [-44.8, -21.2]) {
      for (const pv of [88.2, 101.2]) {
        addBox(staticBuild, 0.6, 3.7, 0.6, sandstoneMat, pu, 1.85, pv);
      }
    }
    for (let u = -41; u <= -25; u += 4) {
      addBox(staticBuild, 0.6, 0.08, 0.6, warmGlowMat, u, 3.5, 95);
    }

    // ==================== 5. MASSIVE FOUR-STOREY LUXURY INDIAN MANSION (u=0, v=121) ====================
    addBox(staticBuild, 50, 0.9, 28, darkSlateMat, 0, 0.45, 121);
    for (let st = 0; st < 3; st++) {
      addBox(staticBuild, 16 - st * 0.8, 0.28, 3.2 - st * 0.9, sandstoneMat, 0, 0.14 + st * 0.28, 106.5 + st * 0.45);
    }

    // FLOOR 1 (GROUND FLOOR)
    addBox(staticBuild, 46, 4.8, 24, sandstoneMat, 0, 3.3, 121);
    addBox(staticBuild, 17, 4.8, 25.5, marbleMat, 0, 3.3, 120.5);
    addBox(staticBuild, 16.4, 0.55, 9.0, darkSlateMat, 0, 5.65, 103.8);
    addBox(staticBuild, 14.8, 0.25, 7.8, teakWoodMat, 0, 5.3, 103.8);
    for (const side of [-1, 1]) {
      addBox(staticBuild, 1.35, 0.7, 1.35, darkSlateMat, side * 7.1, 0.75, 100.8);
      addBox(staticBuild, 1.05, 4.6, 1.05, marbleMat, side * 7.1, 3.4, 100.8);
      addBox(staticBuild, 0.20, 4.0, 0.20, warmGlowMat, side * 6.52, 3.3, 100.8);
    }
    addBox(staticBuild, 4.8, 4.3, 0.45, teakWoodMat, 0, 3.05, 108.0);
    addBox(staticBuild, 0.18, 4.3, 0.50, goldMat, 0, 3.05, 107.92);
    for (const side of [-1, 1]) {
      addFramedWindow(side * 12.2, 3.3, 108.9, 4.4, 3.4);
      addFramedWindow(side * 18.6, 3.3, 108.9, 4.0, 3.4);
      addBox(staticBuild, 0.28, 0.6, 0.22, warmGlowMat, side * 15.4, 3.8, 108.9);
      addFramedWindow(side * 23.1, 3.3, 121, 7.5, 3.4, Math.PI * 0.5);
    }

    // FLOOR 2 (FIRST FLOOR)
    addBox(staticBuild, 48.5, 0.48, 27.5, darkSlateMat, 0, 5.9, 119.5);
    addBox(staticBuild, 44, 4.1, 22, marbleMat, 0, 8.15, 121);
    addBox(staticBuild, 16, 4.1, 23.5, ivoryMat, 0, 8.15, 120.5);
    addBox(staticBuild, 48.2, 1.15, 0.14, balustradeGlassMat, 0, 6.72, 105.9);
    addBox(staticBuild, 48.2, 0.10, 0.20, darkSlateMat, 0, 7.32, 105.9);
    for (const side of [-1, 1]) {
      addBox(staticBuild, 1.6, 4.1, 0.55, teakWoodMat, side * 20.5, 8.15, 109.9);
      addFramedWindow(side * 12.2, 8.15, 109.9, 4.6, 3.1);
      addFramedWindow(side * 16.8, 8.15, 109.9, 3.4, 3.1);
      addBox(staticBuild, 0.26, 0.55, 0.22, warmGlowMat, side * 8.6, 8.5, 108.6);
      addFramedWindow(side * 22.1, 8.15, 121, 7.0, 3.1, Math.PI * 0.5);
    }
    addFramedWindow(0, 8.15, 108.7, 6.6, 3.2);

    // FLOOR 3 (SECOND FLOOR)
    addBox(staticBuild, 45.5, 0.48, 24.5, darkSlateMat, 0, 10.35, 120.2);
    addBox(staticBuild, 36, 3.9, 19.5, ivoryMat, 0, 12.5, 121.5);
    addBox(staticBuild, 14.5, 3.9, 21, sandstoneMat, 0, 12.5, 121.0);
    addBox(staticBuild, 45.0, 1.1, 0.14, balustradeGlassMat, 0, 11.15, 108.1);
    addBox(staticBuild, 45.0, 0.10, 0.20, darkSlateMat, 0, 11.72, 108.1);
    for (const side of [-1, 1]) {
      addBox(staticBuild, 0.9, 4.0, 1.2, darkSlateMat, side * 17.5, 12.5, 111.5);
      addBox(staticBuild, 1.4, 3.9, 0.5, teakWoodMat, side * 10.2, 12.5, 111.6);
      addFramedWindow(side * 13.8, 12.5, 111.7, 3.8, 2.8);
      addFramedWindow(side * 3.8, 12.5, 110.5, 4.2, 2.9);
      addBox(staticBuild, 0.24, 0.5, 0.20, warmGlowMat, side * 7.6, 12.9, 110.4);
      addFramedWindow(side * 18.1, 12.5, 121.5, 6.0, 2.8, Math.PI * 0.5);
    }

    // FLOOR 4 (THIRD FLOOR / PENTHOUSE PAVILION)
    addBox(staticBuild, 38.5, 0.48, 21.5, darkSlateMat, 0, 14.65, 121.0);
    addBox(staticBuild, 27, 3.6, 16.5, marbleMat, 0, 16.65, 122.0);
    addBox(staticBuild, 38.0, 1.1, 0.14, balustradeGlassMat, 0, 15.42, 110.4);
    addBox(staticBuild, 38.0, 0.10, 0.20, darkSlateMat, 0, 15.98, 110.4);
    addFramedWindow(0, 16.65, 113.7, 7.6, 2.7);
    for (const side of [-1, 1]) {
      addBox(staticBuild, 1.2, 3.6, 0.6, teakWoodMat, side * 12.6, 16.65, 113.7);
      addFramedWindow(side * 7.8, 16.65, 113.7, 3.8, 2.7);
      addBox(staticBuild, 0.24, 0.5, 0.20, warmGlowMat, side * 10.4, 17.0, 113.5);
    }

    // ROOFTOP CROWN & SKY PERGOLA
    addBox(staticBuild, 30.5, 0.58, 19.0, darkSlateMat, 0, 18.65, 122.0);
    addBox(staticBuild, 28.5, 0.14, 17.5, warmGlowMat, 0, 18.28, 122.0);
    addBox(staticBuild, 29.8, 0.65, 0.45, sandstoneMat, 0, 19.2, 112.7);
    for (const pu of [-7.5, 7.5]) {
      for (const pv of [116, 123]) {
        addBox(staticBuild, 0.42, 2.2, 0.42, darkSlateMat, pu, 20.0, pv);
      }
    }
    for (let u = -8; u <= 8; u += 2) {
      addBox(staticBuild, 0.28, 0.24, 8.2, teakWoodMat, u, 21.15, 119.5);
    }

    // ==================== 6. SWIMMING POOL & OUTDOOR LOUNGE ====================
    addBox(staticBuild, 36, 0.16, 34, marbleMat, 44, 0.08, 121);
    addBox(staticBuild, 24, 0.22, 12, waterMat, 43, 0.12, 118);
    addBox(staticBuild, 25.2, 0.28, 0.6, sandstoneMat, 43, 0.15, 111.7);
    addBox(staticBuild, 25.2, 0.28, 0.6, sandstoneMat, 43, 0.15, 124.3);
    addBox(staticBuild, 0.6, 0.28, 13.2, sandstoneMat, 30.7, 0.15, 118);
    addBox(staticBuild, 0.6, 0.28, 13.2, sandstoneMat, 55.3, 0.15, 118);
    const cushionMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.75 });
    for (let i = 0; i < 4; i++) {
      const lu = 34 + i * 5.2;
      addBox(staticBuild, 1.1, 0.32, 2.2, teakWoodMat, lu, 0.28, 108.5);
      addBox(staticBuild, 0.95, 0.14, 2.0, cushionMat, lu, 0.48, 108.5);
    }
    addBox(staticBuild, 12, 0.25, 6, teakWoodMat, 44, 4.1, 133);
    for (const pu of [38.5, 49.5]) {
      for (const pv of [130.5, 135.5]) {
        addBox(staticBuild, 0.4, 4.0, 0.4, darkSlateMat, pu, 2.0, pv);
      }
    }
    addBox(staticBuild, 7.5, 0.75, 1.4, cushionMat, 44, 0.55, 134);
    addBox(staticBuild, 2.8, 0.45, 1.4, teakWoodMat, 44, 0.35, 131.8);
    addBox(staticBuild, 8.0, 0.10, 0.10, warmGlowMat, 44, 3.92, 131);

    // ==================== 7. BOLLARDS, STABLE & PADDOCK FENCE ====================
    for (let v = 35; v <= 60; v += 8) {
      for (const side of [-1, 1]) {
        addBox(staticBuild, 0.24, 0.9, 0.24, darkSlateMat, side * 10.2, 0.45, v);
        addBox(staticBuild, 0.20, 0.22, 0.20, warmGlowMat, side * 10.2, 0.98, v);
      }
    }

    const padFloor = new THREE.Mesh(new THREE.PlaneGeometry(39, 36), paddockGroundMat);
    padFloor.rotation.x = -Math.PI * 0.5;
    padFloor.position.set(-47.5, 0.035, -60);
    padFloor.updateMatrix();
    padFloor.matrixAutoUpdate = false;
    root.add(padFloor);

    addBox(staticBuild, 18, 3.8, 7.5, teakWoodMat, -54, 1.9, 73);
    addBox(staticBuild, 19.6, 0.85, 9.2, terracottaMat, -54, 4.15, 72.5);
    for (let s = 0; s < 3; s++) {
      const su = -60 + s * 6;
      addBox(staticBuild, 3.4, 2.5, 0.25, darkSlateMat, su, 1.25, 69.2);
      addBox(staticBuild, 1.1, 0.75, 0.9, hayMat, su + 1.8, 0.38, 67.5);
      addBox(staticBuild, 0.5, 0.22, 0.3, warmGlowMat, su, 3.35, 69.0);
    }

    for (let u = -67; u <= -28; u += 4.875) {
      addBox(staticBuild, 0.22, 1.5, 0.22, whiteFenceMat, u, 0.75, 42);
      addBox(staticBuild, 0.22, 1.5, 0.22, whiteFenceMat, u, 0.75, 78);
    }
    for (let v = 42; v <= 78; v += 4.5) {
      addBox(staticBuild, 0.22, 1.5, 0.22, whiteFenceMat, -67, 0.75, v);
      addBox(staticBuild, 0.22, 1.5, 0.22, whiteFenceMat, -28, 0.75, v);
    }
    for (const ry of [0.55, 0.95, 1.35]) {
      addBox(staticBuild, 39, 0.1, 0.08, whiteFenceMat, -47.5, ry, 42);
      addBox(staticBuild, 39, 0.1, 0.08, whiteFenceMat, -47.5, ry, 78);
      addBox(staticBuild, 0.08, 0.1, 36, whiteFenceMat, -67, ry, 60);
      addBox(staticBuild, 0.08, 0.1, 36, whiteFenceMat, -28, ry, 60);
    }

    // Merge all ~180 architectural meshes into ~14 batched static draw calls!
    const mergedArchGroup = new THREE.Group();
    mergeStaticByMaterial(staticBuild, mergedArchGroup, false);
    root.add(mergedArchGroup);

    // Royal palms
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
        p.updateMatrix();
        p.matrixAutoUpdate = false;
        p.traverse((o) => {
          if (o !== p) { o.updateMatrix(); o.matrixAutoUpdate = false; }
        });
        root.add(p);
      }
    });

    // ==================== 8. FIVE CALM MOVABLE HORSES INSIDE PADDOCK ====================
    const horses = [];
    new THREE.GLTFLoader().load("assets/env/farmhouse_horse.glb", (gltf) => {
      const clip = gltf.animations && gltf.animations[0];
      const configs = [
        { u: -61.0, v: 49.0, uMin: -64, uMax: -57, vMin: 44.5, vMax: 56, ry: Math.PI + 0.3, color: 0x4a2c1a },
        { u: -54.0, v: 46.5, uMin: -56.5, uMax: -50.5, vMin: 44.5, vMax: 56, ry: Math.PI - 0.2, color: 0x7c3f1d },
        { u: -47.0, v: 50.0, uMin: -50, uMax: -44, vMin: 44.5, vMax: 57, ry: Math.PI + 0.15, color: 0xdcd6cc },
        { u: -40.0, v: 46.5, uMin: -43.5, uMax: -37.5, vMin: 44.5, vMax: 56, ry: Math.PI - 0.4, color: 0x2c1b12 },
        { u: -33.0, v: 49.0, uMin: -37, uMax: -30.5, vMin: 44.5, vMax: 56, ry: Math.PI + 0.45, color: 0x8b5a2b },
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
              color: cfg.color, roughness: 0.65, metalness: 0.04, morphTargets: true,
            });
          }
        });
        hNode.position.set(cfg.u, 0.04, -cfg.v);
        hNode.rotation.y = cfg.ry;
        root.add(hNode);
        let mixer = null, action = null;
        if (clip) {
          mixer = new THREE.AnimationMixer(hNode);
          action = mixer.clipAction(clip);
          action.play();
          mixer.setTime(0);
        }
        horses.push({
          node: hNode, mixer, action,
          u: cfg.u, v: cfg.v, ry: cfg.ry,
          uMin: cfg.uMin, uMax: cfg.uMax, vMin: cfg.vMin, vMax: cfg.vMax,
          state: i % 2 === 0 ? "idle" : "walk",
          timer: 2.0 + i * 1.1,
          tu: cfg.u, tv: cfg.v + 2.5,
        });
      }
    });

    // ==================== 9. TWO PERMANENT STATIC DISPLAY VEHICLES (SCORPIO CLASSIC & FORTUNER ONLY) ====================
    let displayCarsStarted = false;
    const displayCarWraps = [];

    async function fetchGlbParsed(relUrl) {
      const useGz = typeof DecompressionStream !== "undefined";
      const url = relUrl + (useGz ? ".gz" : "");
      const resp = await fetch(url);
      if (!resp.ok) throw new Error("HTTP " + resp.status + " for " + url);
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
      // Disabled to eliminate heavy duplicate GLB downloads, texture decode spikes,
      // and extra draw calls at the farmhouse while keeping all playable vehicles intact.
      displayCarsStarted = true;
      return;
      const V = ApexSim.VEHICLES || {};
      const slots = [
        { url: "assets/env/fh_display_scorpio_s11.glb", color: (V.mahindra_scorpio_s11 && V.mahindra_scorpio_s11.color) || "#14161a", u: -13.0, v: 96.5, ry: Math.PI - 0.14, isFortuner: false },
        { url: "assets/env/fh_display_fortuner.glb", color: (V.fortuner_2021_4x4 && V.fortuner_2021_4x4.color) || "#f1f5f9", u: 13.0, v: 96.5, ry: Math.PI + 0.14, isFortuner: true },
      ];

      const sharedGlassMat = new THREE.MeshStandardMaterial({
        color: 0x0f1722, roughness: 0.14, metalness: 0.35, transparent: true, opacity: 0.72, side: THREE.DoubleSide,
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
            envMap: scene.environment || null, envMapIntensity: 1.0, side: THREE.DoubleSide,
          });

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
                if (scene.environment) { m.envMap = scene.environment; m.envMapIntensity = 0.8; }
              }
              return m;
            };
            o.material = Array.isArray(o.material) ? o.material.map(mapMat) : mapMat(o.material);
          });

          const carPre = new THREE.Group();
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
            carPre.add(rotWrap);
          } else {
            carPre.add(rawScene);
          }

          // Merge static display car meshes by material (collapses 310+ Fortuner draw calls -> ~12!)
          const carWrap = new THREE.Group();
          mergeStaticByMaterial(carPre, carWrap, false);
          carWrap.updateMatrixWorld(true);
          tmpBox.setFromObject(carWrap);
          const yOff = isFinite(tmpBox.min.y) ? (0.04 - tmpBox.min.y) : 0.04;
          carWrap.position.set(sl.u, yOff, -sl.v);
          carWrap.rotation.y = sl.ry;
          carWrap.updateMatrix();
          carWrap.matrixAutoUpdate = false;
          root.add(carWrap);
          displayCarWraps.push(carWrap);
          await new Promise((r) => setTimeout(r, 80));
        } catch (err) {
          console.warn("Farmhouse display car error:", sl.url, err);
        }
      }
    }

    // ==================== 10. NIGHT-ONLY ARCHITECTURAL LIGHTS (OFF IN DAYLIGHT FOR MAX FPS) ====================
    const gateLight = new THREE.PointLight(0xffb84d, 2.2, 42, 1.6);
    gateLight.position.set(0, 7.0, -28);
    gateLight.visible = false;
    const mansionLight = new THREE.PointLight(0xffc978, 2.5, 62, 1.4);
    mansionLight.position.set(0, 9.5, -102);
    mansionLight.visible = false;
    root.add(gateLight, mansionLight);

    let lastClockMs = performance.now();
    let horseTickAccum = 0;
    function update(camPos3, drawDist, camFrustum) {
      if (!camPos3) return;
      const dist = Math.hypot(camPos3.x - origin3.x, camPos3.z - origin3.z);
      const maxD = Math.max(850, drawDist || 1200);
      const inRange = dist <= maxD;
      const inView = inRange && (!camFrustum || camFrustum.intersectsSphere(estateSphere));
      if (root.visible !== inView) root.visible = inView;
      if (!inView) return;

      if (!displayCarsStarted && dist < 500) {
        loadDisplayVehicles();
      }
      const showCars = dist < 240;
      for (let ci = 0; ci < displayCarWraps.length; ci++) {
        if (displayCarWraps[ci].visible !== showCars) displayCarWraps[ci].visible = showCars;
      }

      // Enable night PointLights only when scene background is dark (sunset/night)
      const isDark = scene.background && scene.background.isColor && (scene.background.r + scene.background.g + scene.background.b) < 0.75;
      const lightsOn = isDark && dist < 240;
      if (gateLight.visible !== lightsOn) gateLight.visible = lightsOn;
      if (mansionLight.visible !== lightsOn) mansionLight.visible = lightsOn;

      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastClockMs) * 0.001));
      lastClockMs = now;

      if (dist < 160) {
        waterTex.offset.x = (waterTex.offset.x + dt * 0.04) % 1;
        waterTex.offset.y = (waterTex.offset.y + dt * 0.025) % 1;
      }

      const updateHorses = dist < 145 && (!camFrustum || camFrustum.intersectsSphere(paddockSphere));
      if (updateHorses) {
        horseTickAccum += dt;
        const doMixerStep = dist < 45 || horseTickAccum >= 0.032;
        const stepDt = doMixerStep ? horseTickAccum : 0;
        if (doMixerStep) horseTickAccum = 0;

        for (let i = 0; i < horses.length; i++) {
          const h = horses[i];
          h.timer -= dt;
          if (h.state === "idle") {
            if (h.timer <= 0) {
              h.state = "walk";
              h.tu = h.uMin + Math.random() * (h.uMax - h.uMin);
              h.tv = h.vMin + Math.random() * (h.vMax - h.vMin);
              h.timer = 4.0 + Math.random() * 4.0;
            }
          } else {
            const dx = h.tu - h.u, dz = h.tv - h.v;
            const d = Math.hypot(dx, dz);
            if (d < 0.35 || h.timer <= 0) {
              h.state = "idle";
              h.timer = 3.5 + Math.random() * 4.5;
              if (h.mixer) h.mixer.setTime(0);
            } else {
              const spd = 0.65;
              const vx = (dx / d) * spd, vz = (dz / d) * spd;
              h.u += vx * dt;
              h.v += vz * dt;
              const targetRy = Math.atan2(vx, -vz);
              let diff = targetRy - h.ry;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              h.ry += diff * Math.min(1, dt * 3.0);
              h.node.position.set(h.u, 0.04, -h.v);
              h.node.rotation.y = h.ry;
              if (h.mixer && doMixerStep) h.mixer.update(stepDt * 0.28);
            }
          }
        }
      }
    }

    return { root, update };
  }

  ApexSim.Farmhouse = { buildFarmhouseWorld };
})(window);
