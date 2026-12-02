(function (global) {
  "use strict";

  const ApexSim = (global.ApexSim = global.ApexSim || {});
  const M = ApexSim.Math;

  function makeHindiSignTex(title, subtitle, bg, fg, wPx = 512, hPx = 160) {
    const c = document.createElement("canvas");
    c.width = wPx;
    c.height = hPx;
    const ctx = c.getContext("2d");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, wPx, hPx);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 6;
    ctx.strokeRect(5, 5, wPx - 10, hPx - 10);
    ctx.fillStyle = fg;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = subtitle ? "bold 36px system-ui, 'Noto Sans Devanagari', sans-serif" : "bold 44px system-ui, 'Noto Sans Devanagari', sans-serif";
    ctx.fillText(title, wPx / 2, subtitle ? hPx * 0.38 : hPx * 0.5);
    if (subtitle) {
      ctx.font = "600 22px system-ui, 'Noto Sans Devanagari', sans-serif";
      ctx.fillStyle = "rgba(255,255,255,0.92)";
      ctx.fillText(subtitle, wPx / 2, hPx * 0.72);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 2;
    return tex;
  }

  function makePakkaRoadTexture() {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#484d55";
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 12000; i++) {
      const v = 50 + Math.floor(Math.random() * 64);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 4})`;
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }
    ctx.fillStyle = "rgba(248,250,252,0.88)";
    ctx.fillRect(14, 0, 10, 512);
    ctx.fillRect(488, 0, 10, 512);
    for (let y = 0; y < 512; y += 128) {
      ctx.fillRect(252, y + 12, 8, 72);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 2;
    return tex;
  }

  function makeGrillTexture() {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, 128, 128);
    ctx.fillStyle = "#111827";
    for (let x = 8; x < 128; x += 20) ctx.fillRect(x, 0, 4, 128);
    for (let y = 8; y < 128; y += 28) ctx.fillRect(0, y, 128, 4);
    const tex = new THREE.CanvasTexture(c);
    return tex;
  }

  function buildActualMadhwaTemple(pose) {
    const grp = new THREE.Group();
    const p3 = M.isoVecToThree({ x: pose.x, y: pose.y, z: pose.z });
    grp.position.set(p3.x, p3.y, p3.z);
    const dir3 = M.isoVecToThree({ x: pose.nx, y: pose.ny, z: 0 });
    grp.rotation.y = Math.atan2(dir3.x, dir3.z);

    const mOrange = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.78 });
    const mTurq = new THREE.MeshStandardMaterial({ color: 0x14b8a6, roughness: 0.52 });
    const mWhite = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.65 });
    const mGrill = new THREE.MeshBasicMaterial({ map: makeGrillTexture(), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide });
    const mDark = new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.7, roughness: 0.4 });
    const mGold = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.75, roughness: 0.28 });
    const mCourtyard = new THREE.MeshStandardMaterial({ color: 0xd6cfc2, roughness: 0.92 });

    const box = new THREE.BoxGeometry(1, 1, 1);
    const addBox = (mat, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) => {
      const m = new THREE.Mesh(box, mat);
      m.scale.set(w, h, d);
      m.position.set(x, y, z);
      if (rx || ry || rz) m.rotation.set(rx, ry, rz);
      grp.add(m);
      return m;
    };

    // 1. Courtyard & Curved Turquoise-Edged Platform + Steps
    addBox(mCourtyard, 19, 0.08, 17, 0, 0.04, 1.5);
    addBox(mOrange, 11.4, 0.30, 9.8, 0, 0.19, -1.0);
    addBox(mTurq, 11.55, 0.08, 9.95, 0, 0.36, -1.0);
    const step1 = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.6, 0.20, 16, 1, false, -Math.PI * 0.5, Math.PI), mOrange);
    step1.position.set(0, 0.14, 3.8);
    grp.add(step1);
    const step1Edge = new THREE.Mesh(new THREE.CylinderGeometry(3.54, 3.54, 0.06, 16, 1, false, -Math.PI * 0.5, Math.PI), mTurq);
    step1Edge.position.set(0, 0.25, 3.8);
    grp.add(step1Edge);

    // 2. Main Orange Sanctuary Hall + Left Side 2 Grill Windows (Photo 1)
    addBox(mOrange, 10.4, 4.4, 0.45, 0, 2.58, -5.2);
    addBox(mOrange, 0.45, 4.4, 8.8, 5.0, 2.58, -0.8);
    addBox(mOrange, 0.45, 1.1, 8.8, -5.0, 0.93, -0.8);
    addBox(mOrange, 0.45, 1.05, 8.8, -5.0, 4.25, -0.8);
    addBox(mOrange, 0.45, 2.3, 1.35, -5.0, 2.6, -4.5);
    addBox(mOrange, 0.45, 2.3, 0.85, -5.0, 2.6, -0.9);
    addBox(mOrange, 0.45, 2.3, 1.35, -5.0, 2.6, 2.9);
    for (const wz of [-2.6, 1.05]) {
      const g = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.2), mGrill);
      g.rotation.y = Math.PI * 0.5;
      g.position.set(-5.0, 2.6, wz);
      grp.add(g);
    }
    addBox(mDark, 1.15, 0.95, 1.15, -5.6, 0.55, 3.2);

    // 3. Front Facade (Photo 2): Central & Side Arches + Grills + Turquoise Pillars
    addBox(mOrange, 1.1, 4.35, 0.48, -4.65, 2.55, 3.6);
    addBox(mOrange, 1.1, 4.35, 0.48, 4.65, 2.55, 3.6);
    addBox(mOrange, 0.95, 4.35, 0.48, -2.15, 2.55, 3.6);
    addBox(mOrange, 0.95, 4.35, 0.48, 2.15, 2.55, 3.6);
    addBox(mOrange, 10.4, 1.15, 0.48, 0, 4.2, 3.6);

    const buildArchRing = (cx, cy, r, wTube) => {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(r, wTube, 6, 14, Math.PI), mTurq);
      arch.position.set(cx, cy, 3.85);
      grp.add(arch);
    };
    buildArchRing(0, 2.75, 1.72, 0.14);
    buildArchRing(-3.4, 2.55, 0.95, 0.10);
    buildArchRing(3.4, 2.55, 0.95, 0.10);

    addBox(mGold, 0.14, 2.9, 0.16, -1.62, 1.85, 3.72);
    addBox(mGold, 0.14, 2.9, 0.16, 1.62, 1.85, 3.72);
    const cg = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 2.8), mGrill);
    cg.position.set(0, 1.8, 3.62);
    grp.add(cg);
    for (const sx of [-3.4, 3.4]) {
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.65, 2.6), mGrill);
      sg.position.set(sx, 1.7, 3.62);
      grp.add(sg);
    }

    for (const px of [-2.05, 2.05]) {
      addBox(mTurq, 0.42, 2.85, 0.42, px, 1.82, 3.85);
      const miniCone = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.75, 4), mTurq);
      miniCone.rotation.y = Math.PI * 0.25;
      miniCone.position.set(px, 3.78, 3.85);
      grp.add(miniCone);
    }
    addBox(mTurq, 0.65, 0.55, 0.25, 0, 4.48, 3.88);
    addBox(mWhite, 11.2, 0.16, 10.6, 0, 4.82, -0.3);
    addBox(mTurq, 11.35, 0.16, 10.75, 0, 4.96, -0.3);

    // 4. Tall Tapered Orange Shikhara Tower
    addBox(mOrange, 4.3, 2.4, 4.3, 0, 6.22, -0.9);
    for (const [cx, cz] of [[-2.05, -2.95], [2.05, -2.95], [-2.05, 1.15], [2.05, 1.15]]) {
      addBox(mWhite, 0.42, 2.45, 0.42, cx, 6.22, cz);
    }
    addBox(mTurq, 4.65, 0.42, 4.65, 0, 7.55, -0.9);

    const shikhara = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 2.75, 4.8, 4), mOrange);
    shikhara.rotation.y = Math.PI * 0.25;
    shikhara.position.set(0, 10.15, -0.9);
    grp.add(shikhara);

    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const rib = new THREE.Mesh(box, mWhite);
      rib.scale.set(0.28, 4.95, 0.28);
      rib.position.set(sx * 1.18, 10.15, -0.9 + sz * 1.18);
      rib.rotation.z = sx * 0.27;
      rib.rotation.x = -sz * 0.27;
      grp.add(rib);
    }
    addBox(mGold, 0.08, 1.4, 0.08, 0, 13.7, -0.9);
    addBox(mGold, 0.52, 0.08, 0.08, 0, 14.0, -0.9);

    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 7.6, 6), mWhite);
    mast.position.set(-5.7, 3.8, 4.4);
    grp.add(mast);

    return grp;
  }

  function buildVillageGateway(pose) {
    const grp = new THREE.Group();
    const p3 = M.isoVecToThree({ x: pose.x, y: pose.y, z: pose.z });
    grp.position.set(p3.x, p3.y, p3.z);
    const fwd3 = M.isoVecToThree({ x: Math.cos(pose.yaw), y: Math.sin(pose.yaw), z: 0 });
    grp.rotation.y = Math.atan2(fwd3.x, fwd3.z);

    const mSaffron = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.8 });
    const mCream = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.75 });
    const mBrick = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.85 });
    const box = new THREE.BoxGeometry(1, 1, 1);

    const addB = (mat, w, h, d, x, y, z) => {
      const m = new THREE.Mesh(box, mat);
      m.scale.set(w, h, d);
      m.position.set(x, y, z);
      grp.add(m);
    };
    for (const px of [-4.8, 4.8]) {
      addB(mBrick, 1.3, 1.0, 1.3, px, 0.5, 0);
      addB(mCream, 1.05, 4.6, 1.05, px, 3.3, 0);
      addB(mSaffron, 1.25, 0.35, 1.25, px, 5.75, 0);
    }
    addB(mCream, 10.8, 1.25, 0.85, 0, 5.65, 0);
    addB(mSaffron, 11.2, 0.28, 1.05, 0, 6.38, 0);

    const signMat = new THREE.MeshStandardMaterial({
      map: makeHindiSignTex("आपका स्वागत है — मिलक माधवा", "MILAK MADHWA", "#9a3412", "#fef08a", 512, 128),
      roughness: 0.5,
    });
    for (const sz of [-0.46, 0.46]) {
      const sb = new THREE.Mesh(box, signMat);
      sb.scale.set(8.6, 1.45, 0.08);
      sb.position.set(0, 5.65, sz);
      if (sz < 0) sb.rotation.y = Math.PI;
      grp.add(sb);
    }
    return grp;
  }

  function buildMadhwaMafiWorld(scene) {
    const T = ApexSim.Track;
    const MD = T.MADHWA_DATA;
    if (!MD) return { update: () => {} };

    const exitGrp = new THREE.Group();
    const milakGrp = new THREE.Group();
    scene.add(exitGrp, milakGrp);

    const pakkaTex = makePakkaRoadTexture();
    const pakkaMat = new THREE.MeshStandardMaterial({ map: pakkaTex, roughness: 0.86, metalness: 0.02 });
    const shoulderMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0 });
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.65, roughness: 0.4 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0xd1d7e0, metalness: 0.44, roughness: 0.38 });
    const postMat = new THREE.MeshStandardMaterial({ color: 0x7c8591, metalness: 0.55, roughness: 0.42 });

    // 1. GREEN EXPRESSWAY SIGNBOARD ("← MILAK MADHWA") at s = 1860m (Left side)
    {
      const spSign = T.getPointAtS(1860);
      const p3s = M.isoVecToThree({ x: spSign.x + spSign.nx * 18.2, y: spSign.y + spSign.ny * 18.2, z: spSign.z });
      const signGrp = new THREE.Group();
      signGrp.position.set(p3s.x, p3s.y, p3s.z);
      signGrp.rotation.y = spSign.yaw;
      const poleGeo = new THREE.CylinderGeometry(0.11, 0.12, 5.4, 6);
      for (const px of [-2.2, 2.2]) {
        const p = new THREE.Mesh(poleGeo, poleMat);
        p.position.set(px, 2.7, 0);
        signGrp.add(p);
      }
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(6.2, 2.0, 0.16),
        new THREE.MeshStandardMaterial({
          map: makeHindiSignTex("MILAK MADHWA →", "EXIT AHEAD · 140 M", "#15803d", "#ffffff", 512, 160),
          roughness: 0.34,
          metalness: 0.22,
        })
      );
      board.position.set(0, 4.4, 0);
      signGrp.add(board);
      exitGrp.add(signGrp);

      const spExit = T.getPointAtS(2005);
      const p3c = M.isoVecToThree({ x: spExit.x, y: spExit.y, z: spExit.z + 0.015 });
      const crossPad = new THREE.Mesh(
        new THREE.BoxGeometry(4.2, 0.04, 28),
        new THREE.MeshStandardMaterial({ color: 0x484d55, roughness: 0.86 })
      );
      crossPad.position.set(p3c.x, p3c.y, p3c.z);
      crossPad.rotation.y = spExit.yaw;
      exitGrp.add(crossPad);
    }

    // 2. 520M MINIMAL PAKKA ASPHALT ROAD + GRAVEL SHOULDERS + FIELDS
    {
      const step = 10;
      const n = Math.round(MD.TOTAL_D / step);

      const aPos = new Float32Array((n + 1) * 2 * 3);
      const aUv = new Float32Array((n + 1) * 2 * 2);
      const aNorm = new Float32Array((n + 1) * 2 * 3);
      const aIdx = new Uint16Array(n * 6);
      for (let i = 0; i <= n; i++) {
        const d = i * step;
        const pt = MD.getPointAtD(d);
        const hw = d < 40 ? M.lerp(11.5, 4.4, d / 40) : 4.4;
        for (let k = 0; k < 2; k++) {
          const lat = k === 0 ? -hw : hw;
          const p3 = M.isoVecToThree({ x: pt.x + pt.nx * lat, y: pt.y + pt.ny * lat, z: pt.z + 0.025 });
          const vo = (i * 2 + k) * 3;
          const uo = (i * 2 + k) * 2;
          aPos[vo] = p3.x; aPos[vo + 1] = p3.y; aPos[vo + 2] = p3.z;
          aUv[uo] = k;
          aUv[uo + 1] = d * 0.08;
          aNorm[vo + 1] = 1;
        }
      }
      for (let i = 0; i < n; i++) {
        const a = i * 2, b = a + 2, c = a + 3, d = a + 1;
        aIdx[i * 6] = a; aIdx[i * 6 + 1] = b; aIdx[i * 6 + 2] = d;
        aIdx[i * 6 + 3] = b; aIdx[i * 6 + 4] = c; aIdx[i * 6 + 5] = d;
      }
      const aGeo = new THREE.BufferGeometry();
      aGeo.setAttribute("position", new THREE.BufferAttribute(aPos, 3));
      aGeo.setAttribute("uv", new THREE.BufferAttribute(aUv, 2));
      aGeo.setAttribute("normal", new THREE.BufferAttribute(aNorm, 3));
      aGeo.setIndex(new THREE.BufferAttribute(aIdx, 1));
      aGeo.computeVertexNormals();
      const aMesh = new THREE.Mesh(aGeo, pakkaMat);
      aMesh.receiveShadow = true;
      milakGrp.add(aMesh);

      const cols = 6;
      const pos = new Float32Array((n + 1) * cols * 3);
      const col = new Float32Array((n + 1) * cols * 3);
      const norm = new Float32Array((n + 1) * cols * 3);
      const idx = new Uint16Array(n * 4 * 6);
      for (let i = 0; i <= n; i++) {
        const d = i * step;
        const pt = MD.getPointAtD(d);
        const hw = d < 40 ? M.lerp(11.5, 4.4, d / 40) : 4.4;
        const stops = [-14, -(hw + 1.8), -hw, hw, hw + 1.8, 14];
        for (let k = 0; k < cols; k++) {
          const lat = stops[k];
          let z = pt.z;
          if (Math.abs(lat) > hw + 1.5) z -= 0.22;
          const p3 = M.isoVecToThree({ x: pt.x + pt.nx * lat, y: pt.y + pt.ny * lat, z: z + 0.015 });
          const vo = (i * cols + k) * 3;
          pos[vo] = p3.x; pos[vo + 1] = p3.y; pos[vo + 2] = p3.z;
          norm[vo + 1] = 1;
          if (Math.abs(lat) > hw + 1.2) {
            col[vo] = 0.25; col[vo + 1] = 0.42; col[vo + 2] = 0.18;
          } else {
            col[vo] = 0.52; col[vo + 1] = 0.48; col[vo + 2] = 0.41;
          }
        }
      }
      let pi = 0;
      for (let i = 0; i < n; i++) {
        for (const [c0, c1] of [[0, 1], [1, 2], [3, 4], [4, 5]]) {
          const a = i * cols + c0, b = (i + 1) * cols + c0, c = (i + 1) * cols + c1, d = i * cols + c1;
          idx[pi++] = a; idx[pi++] = b; idx[pi++] = d;
          idx[pi++] = b; idx[pi++] = c; idx[pi++] = d;
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
      geo.setAttribute("normal", new THREE.BufferAttribute(norm, 3));
      geo.setIndex(new THREE.BufferAttribute(idx, 1));
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, shoulderMat);
      mesh.receiveShadow = true;
      milakGrp.add(mesh);
    }

    // 3. ROADSIDE GUARDRAILS (d = 40..490m, leaving temple courtyard open on right at d=85..115m)
    const dummy = new THREE.Object3D();
    const addInst = (parent, geo, mat, mats) => {
      if (!mats.length) return;
      const im = new THREE.InstancedMesh(geo, mat, mats.length);
      for (let i = 0; i < mats.length; i++) im.setMatrixAt(i, mats[i]);
      im.frustumCulled = false;
      parent.add(im);
    };

    const railM = [], postM = [];
    for (let d = 40; d < 490; d += 10) {
      const pA = MD.getPointAtD(d);
      const pB = MD.getPointAtD(d + 10);
      for (const side of [-1, 1]) {
        if (side < 0 && d >= 80 && d <= 120) continue; // Open for Milak Madhwa Temple courtyard
        const lat = side * 5.2;
        const a3 = M.isoVecToThree({ x: pA.x + pA.nx * lat, y: pA.y + pA.ny * lat, z: pA.z });
        const b3 = M.isoVecToThree({ x: pB.x + pB.nx * lat, y: pB.y + pB.ny * lat, z: pB.z });
        const span = Math.hypot(b3.x - a3.x, b3.y - a3.y, b3.z - a3.z);
        dummy.position.set((a3.x + b3.x) * 0.5, (a3.y + b3.y) * 0.5 + 0.52, (a3.z + b3.z) * 0.5);
        dummy.lookAt(b3.x, b3.y + 0.52, b3.z);
        dummy.scale.set(1, 1, span);
        dummy.updateMatrix();
        railM.push(dummy.matrix.clone());

        dummy.position.set(a3.x, a3.y + 0.4, a3.z);
        dummy.rotation.set(0, pA.yaw, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        postM.push(dummy.matrix.clone());
      }
    }
    addInst(milakGrp, new THREE.BoxGeometry(0.16, 0.34, 1.04), railMat, railM);
    addInst(milakGrp, new THREE.BoxGeometry(0.12, 0.84, 0.14), postMat, postM);

    // 4. ACTUAL MILAK MADHWA TEMPLE (d = 100m, RIGHT side)
    milakGrp.add(buildActualMadhwaTemple(MD.templePose));

    // 5. VILLAGE GATEWAY ("आपका स्वागत है — मिलक माधवा") at d = 400m
    milakGrp.add(buildVillageGateway(MD.gatewayPose));

    // 6. ONLY 2 SIMPLE VILLAGE HOUSES (d = 445m left, d = 475m right) + SPARSE TREES
    const boxGeo = new THREE.BoxGeometry(1, 1, 1);
    const plasterMat = new THREE.MeshStandardMaterial({ color: 0xf1e9da, roughness: 0.85 });
    const brickMat = new THREE.MeshStandardMaterial({ color: 0x9a4a35, roughness: 0.88 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 });
    const doorMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.85 });

    const addSimpleHouse = (d, side, w, h, dep, wallMat) => {
      const sp = MD.getPointAtD(d);
      const wx = sp.x + sp.nx * (side * 12.5);
      const wy = sp.y + sp.ny * (side * 12.5);
      const p3 = M.isoVecToThree({ x: wx, y: wy, z: sp.z });
      const hg = new THREE.Group();
      hg.position.set(p3.x, p3.y, p3.z);
      hg.rotation.y = sp.yaw + (side > 0 ? Math.PI : 0);
      const body = new THREE.Mesh(boxGeo, wallMat);
      body.scale.set(w, h, dep);
      body.position.set(0, h * 0.5, 0);
      hg.add(body);
      const para = new THREE.Mesh(boxGeo, trimMat);
      para.scale.set(w + 0.3, 0.3, dep + 0.3);
      para.position.set(0, h + 0.15, 0);
      hg.add(para);
      const door = new THREE.Mesh(boxGeo, doorMat);
      door.scale.set(1.2, 2.1, 0.12);
      door.position.set(0, 1.05, dep * 0.5 + 0.04);
      hg.add(door);
      milakGrp.add(hg);
      MD.colliders.push({ x: wx, y: wy, rx: w * 0.52, ry: dep * 0.52 });
    };

    addSimpleHouse(445, -1, 8.2, 3.8, 6.2, plasterMat);
    addSimpleHouse(475, 1, 7.8, 3.9, 6.0, brickMat);

    // Sparse roadside trees (just 8 trees total)
    const trM = [], crM = [];
    for (let d = 160; d <= 380; d += 70) {
      const pt = MD.getPointAtD(d);
      for (const side of [-1, 1]) {
        const p3 = M.isoVecToThree({ x: pt.x + pt.nx * (side * 11), y: pt.y + pt.ny * (side * 11), z: pt.z });
        dummy.position.set(p3.x, p3.y + 1.5, p3.z);
        dummy.rotation.set(0, d * 0.4, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        trM.push(dummy.matrix.clone());
        dummy.position.set(p3.x, p3.y + 4.0, p3.z);
        dummy.scale.set(1.15, 0.9, 1.15);
        dummy.updateMatrix();
        crM.push(dummy.matrix.clone());
      }
    }
    addInst(milakGrp, new THREE.CylinderGeometry(0.20, 0.36, 3.2, 6), new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.95 }), trM);
    addInst(milakGrp, new THREE.IcosahedronGeometry(2.2, 0), new THREE.MeshStandardMaterial({ color: 0x3f7a38, roughness: 0.88 }), crM);

    const cExit = M.isoVecToThree(T.getPointAtS(1950));
    const cMilak = M.isoVecToThree(MD.getPointAtD(250));

    function update(camPos3, drawDist = 1200) {
      const r = Math.max(900, drawDist + 450);
      exitGrp.visible = camPos3.distanceTo(cExit) < r;
      milakGrp.visible = camPos3.distanceTo(cMilak) < r + 350;
    }

    return { update };
  }

  ApexSim.MadhwaMafi = {
    buildMadhwaMafiWorld,
  };
})(window);
