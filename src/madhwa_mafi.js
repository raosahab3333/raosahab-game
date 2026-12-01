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

  function makeOffroadTexture() {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#b8a68e";
    ctx.fillRect(0, 0, 512, 512);
    // Longitudinal wheel-rut darkening strips
    for (const rx of [190, 322]) {
      const g = ctx.createLinearGradient(rx - 36, 0, rx + 36, 0);
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(0.5, "rgba(48,32,18,0.34)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(rx - 36, 0, 72, 512);
    }
    // Loose stones, gravel & soil grain
    for (let i = 0; i < 16000; i++) {
      const v = 90 + Math.floor(Math.random() * 105);
      const sz = i % 7 === 0 ? 4 : 2;
      ctx.fillStyle = `rgb(${v + 12},${v},${v - 16})`;
      ctx.fillRect(Math.random() * 512, Math.random() * 512, sz, sz);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 2;
    return tex;
  }

  function makeBrickTex() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#b8a99a";
    ctx.fillRect(0, 0, 256, 256);
    const rows = 16, cols = 8;
    const bh = 256 / rows, bw = 256 / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (bw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const shade = 135 + ((r * 13 + col * 29) % 45);
        ctx.fillStyle = `rgb(${shade + 24},${Math.floor(shade * 0.58)},${Math.floor(shade * 0.44)})`;
        ctx.fillRect(col * bw + off + 1.5, r * bh + 1.5, bw - 3, bh - 3);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    return tex;
  }

  function buildActualMadhwaTemple(pose) {
    const grp = new THREE.Group();
    const p3 = M.isoVecToThree({ x: pose.x, y: pose.y, z: pose.z });
    grp.position.set(p3.x, p3.y, p3.z);
    const dir3 = M.isoVecToThree({ x: pose.nx, y: pose.ny, z: 0 });
    grp.rotation.y = Math.atan2(dir3.x, dir3.z);

    // Exact colors from both uploaded temple photographs
    const mOrange = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.78 });
    const mTurq = new THREE.MeshStandardMaterial({ color: 0x14b8a6, roughness: 0.52 });
    const mWhite = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.65 });
    const mGrill = new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.75, roughness: 0.35 });
    const mGold = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.75, roughness: 0.28 });
    const mCourtyard = new THREE.MeshStandardMaterial({ color: 0xd6cfc2, roughness: 0.92 });
    const mGranite = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.45 });

    const box = new THREE.BoxGeometry(1, 1, 1);
    const cyl = new THREE.CylinderGeometry(1, 1, 1, 12);

    const addBox = (mat, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) => {
      const m = new THREE.Mesh(box, mat);
      m.scale.set(w, h, d);
      m.position.set(x, y, z);
      if (rx || ry || rz) m.rotation.set(rx, ry, rz);
      m.castShadow = true;
      m.receiveShadow = true;
      grp.add(m);
      return m;
    };

    // 1. Open Courtyard & Raised Semi-Circular Entrance Platform + Steps (Photo 2)
    addBox(mCourtyard, 19, 0.08, 17, 0, 0.04, 1.5);
    addBox(mOrange, 11.4, 0.30, 9.8, 0, 0.19, -1.0);
    addBox(mTurq, 11.55, 0.08, 9.95, 0, 0.36, -1.0);

    const step1 = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.6, 0.20, 24, 1, false, -Math.PI * 0.5, Math.PI), mOrange);
    step1.position.set(0, 0.14, 3.8);
    grp.add(step1);
    const step1Edge = new THREE.Mesh(new THREE.CylinderGeometry(3.54, 3.54, 0.06, 24, 1, false, -Math.PI * 0.5, Math.PI), mTurq);
    step1Edge.position.set(0, 0.25, 3.8);
    grp.add(step1Edge);

    const step2 = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.6, 0.22, 24, 1, false, -Math.PI * 0.5, Math.PI), mCourtyard);
    step2.position.set(0, 0.34, 3.8);
    grp.add(step2);
    const step2Edge = new THREE.Mesh(new THREE.CylinderGeometry(2.58, 2.58, 0.06, 24, 1, false, -Math.PI * 0.5, Math.PI), mTurq);
    step2Edge.position.set(0, 0.46, 3.8);
    grp.add(step2Edge);

    // 2. Main Orange Sanctuary Hall
    addBox(mOrange, 10.4, 4.4, 0.45, 0, 2.58, -5.2);
    addBox(mOrange, 0.45, 4.4, 8.8, 5.0, 2.58, -0.8);
    addBox(new THREE.MeshStandardMaterial({ color: 0x29150b, roughness: 0.9 }), 5.2, 3.6, 0.3, 0, 2.2, -4.6);
    addBox(mGold, 1.1, 1.2, 0.8, 0, 1.0, -4.2);

    // Left Side Wall (Photo 1): Orange wall with TWO large black decorative metal grill windows
    addBox(mOrange, 0.45, 1.1, 8.8, -5.0, 0.93, -0.8);
    addBox(mOrange, 0.45, 1.05, 8.8, -5.0, 4.25, -0.8);
    addBox(mOrange, 0.45, 2.3, 1.35, -5.0, 2.6, -4.5);
    addBox(mOrange, 0.45, 2.3, 0.85, -5.0, 2.6, -0.9);
    addBox(mOrange, 0.45, 2.3, 1.35, -5.0, 2.6, 2.9);
    for (const wz of [-2.6, 1.05]) {
      addBox(mGrill, 0.08, 2.25, 2.65, -4.98, 2.6, wz);
      for (let bz = -1.1; bz <= 1.1; bz += 0.36) addBox(mGrill, 0.05, 2.2, 0.04, -5.0, 2.6, wz + bz);
      for (let by = -0.85; by <= 0.85; by += 0.34) addBox(mGrill, 0.05, 0.04, 2.6, -5.0, 2.6 + by, wz);
    }
    addBox(mGranite, 1.15, 0.95, 1.15, -5.6, 0.55, 3.2);

    // 3. Front Facade (Photo 2): Central wide arch + 2 narrower side arches
    addBox(mOrange, 1.1, 4.35, 0.48, -4.65, 2.55, 3.6);
    addBox(mOrange, 1.1, 4.35, 0.48, 4.65, 2.55, 3.6);
    addBox(mOrange, 0.95, 4.35, 0.48, -2.15, 2.55, 3.6);
    addBox(mOrange, 0.95, 4.35, 0.48, 2.15, 2.55, 3.6);
    addBox(mOrange, 10.4, 1.15, 0.48, 0, 4.2, 3.6);

    const buildArchRing = (cx, cy, r, wTube) => {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(r, wTube, 8, 20, Math.PI), mTurq);
      arch.position.set(cx, cy, 3.85);
      grp.add(arch);
      const archIn = new THREE.Mesh(new THREE.TorusGeometry(r - 0.14, wTube * 0.7, 8, 20, Math.PI), mWhite);
      archIn.position.set(cx, cy, 3.72);
      grp.add(archIn);
    };
    buildArchRing(0, 2.75, 1.72, 0.14);
    buildArchRing(-3.4, 2.55, 0.95, 0.10);
    buildArchRing(3.4, 2.55, 0.95, 0.10);

    addBox(mGold, 0.14, 2.9, 0.16, -1.62, 1.85, 3.72);
    addBox(mGold, 0.14, 2.9, 0.16, 1.62, 1.85, 3.72);
    for (let gx = -1.35; gx <= 1.35; gx += 0.34) addBox(mGrill, 0.04, 2.8, 0.04, gx, 1.8, 3.62);
    for (let gy = 0.75; gy <= 2.95; gy += 0.55) addBox(mGrill, 3.1, 0.04, 0.04, 0, gy, 3.62);
    for (const sx of [-3.4, 3.4]) {
      for (let gx = -0.7; gx <= 0.7; gx += 0.28) addBox(mGrill, 0.035, 2.6, 0.035, sx + gx, 1.7, 3.62);
      for (let gy = 0.75; gy <= 2.65; gy += 0.48) addBox(mGrill, 1.65, 0.035, 0.035, sx, gy, 3.62);
    }

    for (const px of [-2.05, 2.05]) {
      addBox(mTurq, 0.42, 2.85, 0.42, px, 1.82, 3.85);
      addBox(mOrange, 0.54, 0.22, 0.54, px, 3.30, 3.85);
      const miniCone = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.75, 4), mTurq);
      miniCone.rotation.y = Math.PI * 0.25;
      miniCone.position.set(px, 3.78, 3.85);
      grp.add(miniCone);
    }
    addBox(mTurq, 0.65, 0.55, 0.25, 0, 4.48, 3.88);
    const crestCone = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.55, 4), mOrange);
    crestCone.rotation.y = Math.PI * 0.25;
    crestCone.position.set(0, 4.98, 3.88);
    grp.add(crestCone);

    // Overhanging Porch Roof Slab with White Soffit & Turquoise Fascia Trim
    addBox(mWhite, 11.2, 0.16, 10.6, 0, 4.82, -0.3);
    addBox(mTurq, 11.35, 0.16, 10.75, 0, 4.96, -0.3);

    // 4. Tall Tapered Orange Shikhara Tower
    addBox(mOrange, 4.3, 2.4, 4.3, 0, 6.22, -0.9);
    for (const [cx, cz] of [[-2.05, -2.95], [2.05, -2.95], [-2.05, 1.15], [2.05, 1.15]]) {
      addBox(mWhite, 0.42, 2.45, 0.42, cx, 6.22, cz);
    }
    addBox(mWhite, 0.95, 0.95, 0.12, 0, 6.1, 1.28);
    addBox(mWhite, 0.12, 0.95, 0.95, -2.18, 6.1, -0.9);
    addBox(mOrange, 1.25, 0.14, 0.35, 0, 6.7, 1.34);
    addBox(mOrange, 0.35, 0.14, 1.25, -2.24, 6.7, -0.9);
    addBox(mTurq, 4.65, 0.42, 4.65, 0, 7.55, -0.9);

    const shikhara = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 2.75, 4.8, 4), mOrange);
    shikhara.rotation.y = Math.PI * 0.25;
    shikhara.position.set(0, 10.15, -0.9);
    shikhara.castShadow = true;
    grp.add(shikhara);

    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const rib = new THREE.Mesh(box, mWhite);
      rib.scale.set(0.28, 4.95, 0.28);
      rib.position.set(sx * 1.18, 10.15, -0.9 + sz * 1.18);
      rib.rotation.z = sx * 0.27;
      rib.rotation.x = -sz * 0.27;
      grp.add(rib);
    }

    for (let ly = 8.1; ly <= 12.1; ly += 0.42) {
      const t = (ly - 7.75) / 4.8;
      const xOff = -M.lerp(1.98, 0.56, t);
      addBox(mGrill, 0.14, 0.05, 0.55, xOff, ly, -0.9);
    }

    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.48, 10), mWhite);
    horn.rotation.z = Math.PI * 0.48;
    horn.position.set(-0.75, 12.6, -0.9);
    grp.add(horn);

    const lotus = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.38, 0.35, 8), mGold);
    lotus.position.set(0, 12.75, -0.9);
    grp.add(lotus);
    const kalash = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), mGold);
    kalash.position.set(0, 13.15, -0.9);
    grp.add(kalash);
    addBox(mGold, 0.07, 1.35, 0.07, 0, 14.0, -0.9);
    addBox(mGold, 0.52, 0.07, 0.07, 0, 14.25, -0.9);
    addBox(mGold, 0.06, 0.45, 0.06, -0.24, 14.48, -0.9);
    addBox(mGold, 0.06, 0.45, 0.06, 0.24, 14.48, -0.9);

    const mast = new THREE.Mesh(cyl, mWhite);
    mast.scale.set(0.08, 7.6, 0.08);
    mast.position.set(-5.7, 3.8, 4.4);
    grp.add(mast);
    addBox(mGrill, 0.9, 0.08, 0.25, -5.7, 7.65, 4.4);
    for (const fx of [-0.35, 0, 0.35]) {
      addBox(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, emissive: 0xfef08a, emissiveIntensity: 0.5 }), 0.24, 0.18, 0.12, -5.7 + fx, 7.75, 4.48);
    }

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
      m.castShadow = true;
      m.receiveShadow = true;
      grp.add(m);
    };
    for (const px of [-4.8, 4.8]) {
      addB(mBrick, 1.3, 1.0, 1.3, px, 0.5, 0);
      addB(mCream, 1.05, 4.6, 1.05, px, 3.3, 0);
      addB(mSaffron, 1.25, 0.35, 1.25, px, 5.75, 0);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), mSaffron);
      dome.position.set(px, 6.2, 0);
      grp.add(dome);
    }
    addB(mCream, 10.8, 1.25, 0.85, 0, 5.65, 0);
    addB(mSaffron, 11.2, 0.28, 1.05, 0, 6.38, 0);

    const signMat = new THREE.MeshStandardMaterial({
      map: makeHindiSignTex("आपका स्वागत है — मिलक माधवा", "MILAK MADHWA · WESTERN UTTAR PRADESH", "#9a3412", "#fef08a", 640, 144),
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
    const offroadGrp1 = new THREE.Group();
    const offroadGrp2 = new THREE.Group();
    const villageGrp = new THREE.Group();

    scene.add(exitGrp, offroadGrp1, offroadGrp2, villageGrp);

    const brickTex = makeBrickTex();
    const offroadTex = makeOffroadTexture();
    const dirtMat = new THREE.MeshStandardMaterial({ map: offroadTex, vertexColors: true, roughness: 0.96, metalness: 0 });
    const waterMat = new THREE.MeshStandardMaterial({ color: 0x3b4d3b, roughness: 0.12, metalness: 0.55 });
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.92 });
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 });
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.65, roughness: 0.4 });

    // 1. GREEN EXPRESSWAY SIGNBOARD ("← MILAK MADHWA") at s = 1860m (Left side) + Median Crossover & Left Exit Apron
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
          map: makeHindiSignTex("← MILAK MADHWA", "LEFT EXIT · 140 M AHEAD", "#15803d", "#ffffff", 512, 160),
          roughness: 0.45,
        })
      );
      board.position.set(0, 4.4, 0);
      signGrp.add(board);
      exitGrp.add(signGrp);

      const spExit = T.getPointAtS(2005);
      const p3e = M.isoVecToThree({ x: spExit.x + spExit.nx * 22.5, y: spExit.y + spExit.ny * 22.5, z: spExit.z });
      const exSign = new THREE.Mesh(
        new THREE.BoxGeometry(3.8, 1.3, 0.14),
        new THREE.MeshStandardMaterial({
          map: makeHindiSignTex("← MILAK MADHWA", "OFF-ROAD 2 KM", "#15803d", "#ffffff", 512, 160),
          roughness: 0.45,
        })
      );
      exSign.position.set(p3e.x, p3e.y + 3.2, p3e.z);
      exSign.rotation.y = spExit.yaw - 0.55;
      exitGrp.add(exSign);

      // Asphalt crossover pad across median at s = 2000m + left exit apron connecting smoothly to d = 0
      const p3c = M.isoVecToThree({ x: spExit.x, y: spExit.y, z: spExit.z + 0.02 });
      const crossPad = new THREE.Mesh(
        new THREE.BoxGeometry(4.2, 0.06, 28),
        new THREE.MeshStandardMaterial({ color: 0x4b515a, roughness: 0.88 })
      );
      crossPad.position.set(p3c.x, p3c.y, p3c.z);
      crossPad.rotation.y = spExit.yaw;
      exitGrp.add(crossPad);

      const p3ap = M.isoVecToThree({ x: spExit.x + spExit.nx * 19.5, y: spExit.y + spExit.ny * 19.5, z: spExit.z + 0.025 });
      const exitApron = new THREE.Mesh(
        new THREE.BoxGeometry(10.0, 0.06, 22),
        new THREE.MeshStandardMaterial({ color: 0x6b6458, roughness: 0.94 })
      );
      exitApron.position.set(p3ap.x, p3ap.y, p3ap.z);
      exitApron.rotation.y = spExit.yaw;
      exitGrp.add(exitApron);
    }

    // 2. 2 KM OFF-ROAD APPROACH + VILLAGE MAIN STREET RIBBON GEOMETRY
    const buildRoadStrip = (dStart, dEnd, targetGrp, isVillage) => {
      const step = 10;
      const n = Math.round((dEnd - dStart) / step);
      const stops = isVillage ? [-14, -6.2, -3.6, 0, 3.6, 6.2, 14] : [-12, -4.6, -2.8, 0, 2.8, 4.6, 12];
      const cols = stops.length;
      const pos = new Float32Array((n + 1) * cols * 3);
      const col = new Float32Array((n + 1) * cols * 3);
      const uv = new Float32Array((n + 1) * cols * 2);
      const norm = new Float32Array((n + 1) * cols * 3);
      const idx = new Uint16Array(n * (cols - 1) * 6);

      for (let i = 0; i <= n; i++) {
        const d = dStart + i * step;
        const pt = MD.getPointAtD(d);
        for (let k = 0; k < cols; k++) {
          const lat = stops[k];
          let z = pt.z;
          if (!isVillage && Math.abs(lat) > 2.8) z -= 0.16;
          if (Math.abs(lat) > 6.5) z -= 0.28;
          const p3 = M.isoVecToThree({ x: pt.x + pt.nx * lat, y: pt.y + pt.ny * lat, z: z + 0.04 });
          const vo = (i * cols + k) * 3;
          const uo = (i * cols + k) * 2;
          pos[vo] = p3.x; pos[vo + 1] = p3.y; pos[vo + 2] = p3.z;
          uv[uo] = (lat + 12) / 10;
          uv[uo + 1] = d * 0.09;
          norm[vo + 1] = 1;

          if (Math.abs(lat) > (isVillage ? 6.0 : 4.4)) {
            const mustard = Math.sin(d * 0.015 + (lat > 0 ? 1 : -1)) > 0.35;
            col[vo] = mustard ? 0.56 : 0.25;
            col[vo + 1] = mustard ? 0.52 : 0.42;
            col[vo + 2] = mustard ? 0.16 : 0.18;
          } else if (isVillage) {
            col[vo] = 0.44; col[vo + 1] = 0.42; col[vo + 2] = 0.39;
          } else if (d >= 740 && d <= 1220) {
            col[vo] = 0.30; col[vo + 1] = 0.23; col[vo + 2] = 0.16;
          } else if (d >= 1220 && d <= 1650) {
            col[vo] = 0.48; col[vo + 1] = 0.43; col[vo + 2] = 0.36;
          } else {
            col[vo] = 0.52; col[vo + 1] = 0.41; col[vo + 2] = 0.28;
          }
        }
      }
      let pi = 0;
      for (let i = 0; i < n; i++) {
        for (let k = 0; k < cols - 1; k++) {
          const a = i * cols + k, b = (i + 1) * cols + k, c = (i + 1) * cols + k + 1, d = i * cols + k + 1;
          idx[pi++] = a; idx[pi++] = b; idx[pi++] = d;
          idx[pi++] = b; idx[pi++] = c; idx[pi++] = d;
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
      geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
      geo.setAttribute("normal", new THREE.BufferAttribute(norm, 3));
      geo.setIndex(new THREE.BufferAttribute(idx, 1));
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, dirtMat);
      mesh.receiveShadow = true;
      targetGrp.add(mesh);
    };

    buildRoadStrip(0, 1000, offroadGrp1, false);
    buildRoadStrip(1000, 2000, offroadGrp2, false);
    buildRoadStrip(1990, 2440, villageGrp, true);

    const puddleGeo = new THREE.CircleGeometry(1, 10);
    puddleGeo.rotateX(-Math.PI / 2);
    const wetList1 = [], wetList2 = [], stoneList1 = [], stoneList2 = [];
    const dummy = new THREE.Object3D();
    for (let i = 0; i < MD.potholes.length; i++) {
      const ph = MD.potholes[i];
      const p3 = M.isoVecToThree({ x: ph.x, y: ph.y, z: ph.z - ph.depth * 0.45 });
      dummy.position.set(p3.x, p3.y + 0.02, p3.z);
      dummy.rotation.set(0, i * 0.7, 0);
      dummy.scale.set(ph.rad * 0.85, 1, ph.rad * 0.72);
      dummy.updateMatrix();
      if (ph.wet) (ph.d < 1000 ? wetList1 : wetList2).push(dummy.matrix.clone());
      else (ph.d < 1000 ? stoneList1 : stoneList2).push(dummy.matrix.clone());
    }
    const addInst = (parent, geo, mat, mats) => {
      if (!mats.length) return;
      const im = new THREE.InstancedMesh(geo, mat, mats.length);
      for (let i = 0; i < mats.length; i++) im.setMatrixAt(i, mats[i]);
      im.frustumCulled = false;
      parent.add(im);
    };
    addInst(offroadGrp1, puddleGeo, waterMat, wetList1);
    addInst(offroadGrp2, puddleGeo, waterMat, wetList2);
    const stoneGeo = new THREE.DodecahedronGeometry(0.32, 0);
    addInst(offroadGrp1, stoneGeo, stoneMat, stoneList1);
    addInst(offroadGrp2, stoneGeo, stoneMat, stoneList2);

    for (const [cd, tg] of [[640, offroadGrp1], [1360, offroadGrp2]]) {
      const cp = MD.getPointAtD(cd);
      const cp3 = M.isoVecToThree({ x: cp.x, y: cp.y, z: cp.z + 0.05 });
      const cul = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.25, 3.2), concreteMat);
      cul.position.set(cp3.x, cp3.y, cp3.z);
      cul.rotation.y = cp.yaw + Math.PI * 0.5;
      tg.add(cul);
    }

    const tTrunkGeo = new THREE.CylinderGeometry(0.20, 0.36, 3.2, 6);
    const tCrownGeo = new THREE.IcosahedronGeometry(2.3, 0);
    const tTrunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.95 });
    const tCrownMat = new THREE.MeshStandardMaterial({ color: 0x3f7a38, roughness: 0.88 });
    const tr1 = [], cr1 = [], tr2 = [], cr2 = [];
    for (let d = 55; d <= 1950; d += 38) {
      if (Math.abs(d - 100) < 28) continue;
      const pt = MD.getPointAtD(d);
      for (const side of [-1, 1]) {
        const lat = side * (9.5 + ((d * 13) % 14));
        const p3 = M.isoVecToThree({ x: pt.x + pt.nx * lat, y: pt.y + pt.ny * lat, z: pt.z });
        const sc = 0.85 + ((d + side) % 4) * 0.14;
        dummy.position.set(p3.x, p3.y + 1.5 * sc, p3.z);
        dummy.rotation.set(0, d * 0.3, 0);
        dummy.scale.set(sc, sc, sc);
        dummy.updateMatrix();
        (d < 1000 ? tr1 : tr2).push(dummy.matrix.clone());
        dummy.position.set(p3.x, p3.y + 4.0 * sc, p3.z);
        dummy.scale.set(sc * 1.15, sc * 0.9, sc * 1.15);
        dummy.updateMatrix();
        (d < 1000 ? cr1 : cr2).push(dummy.matrix.clone());
      }
    }
    addInst(offroadGrp1, tTrunkGeo, tTrunkMat, tr1);
    addInst(offroadGrp1, tCrownGeo, tCrownMat, cr1);
    addInst(offroadGrp2, tTrunkGeo, tTrunkMat, tr2);
    addInst(offroadGrp2, tCrownGeo, tCrownMat, cr2);

    // 3. MY ACTUAL MADHWA MAFI TEMPLE (d = 100m, RIGHT side)
    offroadGrp1.add(buildActualMadhwaTemple(MD.templePose));

    // 4. VILLAGE GATEWAY ("आपका स्वागत है — माधवा माफी") at d = 2000m
    villageGrp.add(buildVillageGateway(MD.gatewayPose));

    // 5. MADHWA MAFI VILLAGE
    const plasterMat = new THREE.MeshStandardMaterial({ color: 0xf1e9da, roughness: 0.82 });
    const brickMat = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.88 });
    const pastelBlueMat = new THREE.MeshStandardMaterial({ color: 0xbfdbfe, roughness: 0.8 });
    const pastelGreenMat = new THREE.MeshStandardMaterial({ color: 0xbbf7d0, roughness: 0.82 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 });
    const tankBlueMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45 });
    const boxGeo = new THREE.BoxGeometry(1, 1, 1);

    const laneMat = new THREE.MeshStandardMaterial({ color: 0x8d765c, roughness: 0.95 });
    for (let li = 0; li < MD.lanes.length; li++) {
      const ln = MD.lanes[li];
      const len = Math.hypot(ln.bx - ln.ax, ln.by - ln.ay);
      const mid3 = M.isoVecToThree({ x: (ln.ax + ln.bx) * 0.5, y: (ln.ay + ln.by) * 0.5, z: ln.z + 0.01 });
      const lm = new THREE.Mesh(new THREE.BoxGeometry(ln.halfW * 2, 0.04, len), laneMat);
      lm.position.set(mid3.x, mid3.y, mid3.z);
      const dir3 = M.isoVecToThree({ x: ln.bx - ln.ax, y: ln.by - ln.ay, z: 0 });
      lm.rotation.y = Math.atan2(dir3.x, dir3.z);
      lm.receiveShadow = true;
      villageGrp.add(lm);
    }

    const addBuilding = (wx, wy, wz, w, h, d, yaw, wallMat, signTitle = "", signBg = "#1e3a8a", twoStorey = false) => {
      const p3 = M.isoVecToThree({ x: wx, y: wy, z: wz });
      const bg = new THREE.Group();
      bg.position.set(p3.x, p3.y, p3.z);
      bg.rotation.y = yaw;
      const body = new THREE.Mesh(boxGeo, wallMat);
      body.scale.set(w, h, d);
      body.position.set(0, h * 0.5, 0);
      body.castShadow = true;
      body.receiveShadow = true;
      bg.add(body);
      const para = new THREE.Mesh(boxGeo, trimMat);
      para.scale.set(w + 0.3, 0.35, d + 0.3);
      para.position.set(0, h + 0.15, 0);
      bg.add(para);
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.95, 8), tankBlueMat);
      tank.position.set(w * 0.25, h + 0.78, -d * 0.2);
      bg.add(tank);
      const door = new THREE.Mesh(boxGeo, new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.8 }));
      door.scale.set(1.2, 2.1, 0.12);
      door.position.set(0, 1.05, d * 0.5 + 0.04);
      bg.add(door);
      if (twoStorey) {
        const bal = new THREE.Mesh(boxGeo, plasterMat);
        bal.scale.set(w * 0.75, 0.85, 1.1);
        bal.position.set(0, h * 0.55, d * 0.5 + 0.5);
        bg.add(bal);
      }
      if (signTitle) {
        const sm = new THREE.Mesh(
          boxGeo,
          new THREE.MeshStandardMaterial({ map: makeHindiSignTex(signTitle, "", signBg, "#ffffff", 384, 96), roughness: 0.5 })
        );
        sm.scale.set(Math.min(w * 0.85, 4.2), 0.85, 0.1);
        sm.position.set(0, 2.75, d * 0.5 + 0.12);
        bg.add(sm);
      }
      villageGrp.add(bg);
      MD.colliders.push({ x: wx, y: wy, rx: w * 0.52, ry: d * 0.52 });
    };

    const marketShops = [
      { d: 2050, side: -1, title: "किराना स्टोर · KIRANA", bg: "#b45309", mat: plasterMat },
      { d: 2075, side: 1, title: "चाय स्टॉल · CHAI", bg: "#065f46", mat: brickMat },
      { d: 2100, side: -1, title: "जनरल स्टोर · GENERAL", bg: "#1d4ed8", mat: pastelBlueMat },
      { d: 2125, side: 1, title: "मेडिकल स्टोर · MEDICAL", bg: "#dc2626", mat: plasterMat },
      { d: 2150, side: -1, title: "हेयर सैलून · BARBER", bg: "#7c3aed", mat: pastelGreenMat },
      { d: 2175, side: 1, title: "पंचर व गैराज · GARAGE", bg: "#334155", mat: brickMat },
    ];
    for (const sh of marketShops) {
      const sp = MD.getPointAtD(sh.d);
      const lat = sh.side * 12.5;
      addBuilding(sp.x + sp.nx * lat, sp.y + sp.ny * lat, sp.z, 6.8, 3.6, 5.4, sp.yaw + (sh.side > 0 ? Math.PI : 0), sh.mat, sh.title, sh.bg, false);
    }

    // Panchayat Bhawan + Village Water Tank + Hand Pump + Chabutra + Tractor
    {
      const vp = MD.getPointAtD(2220);
      addBuilding(vp.x + vp.nx * (-16), vp.y + vp.ny * (-16), vp.z, 11.5, 4.4, 7.5, vp.yaw, plasterMat, "ग्राम पंचायत भवन · MILAK MADHWA", "#9a3412", true);

      const wt3 = M.isoVecToThree({ x: vp.x + vp.nx * 18, y: vp.y + vp.ny * 18, z: vp.z });
      const wtGrp = new THREE.Group();
      wtGrp.position.set(wt3.x, wt3.y, wt3.z);
      for (const [lx, lz] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 11, 6), concreteMat);
        leg.position.set(lx, 5.5, lz);
        wtGrp.add(leg);
      }
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 2.4, 3.6, 14), pastelBlueMat);
      bowl.position.set(0, 12.6, 0);
      wtGrp.add(bowl);
      villageGrp.add(wtGrp);
      MD.colliders.push({ x: vp.x + vp.nx * 18, y: vp.y + vp.ny * 18, rx: 2.5, ry: 2.5 });

      // Hand pump + Community Chabutra platform + Tractor
      const hp3 = M.isoVecToThree({ x: vp.x + vp.nx * 7.8, y: vp.y + vp.ny * 7.8, z: vp.z });
      const pump = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.14, 1.15, 8), new THREE.MeshStandardMaterial({ color: 0x15803d, metalness: 0.6, roughness: 0.4 }));
      pump.position.set(hp3.x, hp3.y + 0.58, hp3.z);
      villageGrp.add(pump);

      const tr3 = M.isoVecToThree({ x: vp.x + vp.nx * (-7.5), y: vp.y + vp.ny * (-7.5), z: vp.z });
      const tractor = new THREE.Group();
      tractor.position.set(tr3.x, tr3.y, tr3.z);
      tractor.rotation.y = vp.yaw;
      const trBody = new THREE.Mesh(boxGeo, new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 }));
      trBody.scale.set(1.5, 1.1, 2.8);
      trBody.position.set(0, 0.9, 0);
      tractor.add(trBody);
      villageGrp.add(tractor);
    }

    const resHouses = [
      { d: 2260, lat: -14, w: 8.2, h: 3.8, dep: 6.4, mat: brickMat, two: false },
      { d: 2295, lat: 14, w: 7.4, h: 6.4, dep: 6.2, mat: pastelBlueMat, two: true },
      { d: 2330, lat: -15, w: 9.0, h: 6.6, dep: 7.0, mat: plasterMat, two: true },
      { d: 2365, lat: 15, w: 7.8, h: 3.9, dep: 6.0, mat: brickMat, two: false },
      { d: 2110, lat: 36, w: 7.2, h: 3.7, dep: 5.8, mat: pastelGreenMat, two: false },
      { d: 2180, lat: 38, w: 8.5, h: 6.2, dep: 6.5, mat: brickMat, two: true },
      { d: 2230, lat: -38, w: 7.8, h: 3.8, dep: 6.0, mat: plasterMat, two: false },
      { d: 2290, lat: -40, w: 8.6, h: 6.5, dep: 6.8, mat: brickMat, two: true },
    ];
    for (const rh of resHouses) {
      const rp = MD.getPointAtD(rh.d);
      addBuilding(rp.x + rp.nx * rh.lat, rp.y + rp.ny * rh.lat, rp.z, rh.w, rh.h, rh.dep, rp.yaw + (rh.lat > 0 ? Math.PI : 0), rh.mat, "", "#1e3a8a", rh.two);
    }

    // Irrigation Canal parallel to Village Entry (d = 1880..2360m, right side)
    {
      const cp = MD.getPointAtD(2120);
      const cp3 = M.isoVecToThree({ x: cp.x + cp.nx * (-72), y: cp.y + cp.ny * (-72), z: cp.z - 0.12 });
      const canal = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.12, 420), new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.15, metalness: 0.45 }));
      canal.position.set(cp3.x, cp3.y, cp3.z);
      const f3 = M.isoVecToThree({ x: Math.cos(cp.yaw), y: Math.sin(cp.yaw), z: 0 });
      canal.rotation.y = Math.atan2(f3.x, f3.z);
      villageGrp.add(canal);
    }

    const vTr = [], vCr = [], vPoles = [];
    for (let d = 2020; d <= 2420; d += 28) {
      const vp = MD.getPointAtD(d);
      for (const side of [-1, 1]) {
        const p3 = M.isoVecToThree({ x: vp.x + vp.nx * (side * 6.8), y: vp.y + vp.ny * (side * 6.8), z: vp.z });
        dummy.position.set(p3.x, p3.y + 3.2, p3.z);
        dummy.rotation.set(0, vp.yaw, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        vPoles.push(dummy.matrix.clone());

        if (d % 56 === 0) {
          const tp3 = M.isoVecToThree({ x: vp.x + vp.nx * (side * 24), y: vp.y + vp.ny * (side * 24), z: vp.z });
          dummy.position.set(tp3.x, tp3.y + 1.6, tp3.z);
          dummy.scale.set(1.1, 1.1, 1.1);
          dummy.updateMatrix();
          vTr.push(dummy.matrix.clone());
          dummy.position.set(tp3.x, tp3.y + 4.4, tp3.z);
          dummy.scale.set(1.35, 1.0, 1.35);
          dummy.updateMatrix();
          vCr.push(dummy.matrix.clone());
        }
      }
    }
    addInst(villageGrp, new THREE.CylinderGeometry(0.08, 0.11, 6.4, 6), poleMat, vPoles);
    addInst(villageGrp, tTrunkGeo, tTrunkMat, vTr);
    addInst(villageGrp, tCrownGeo, tCrownMat, vCr);

    const cExit = M.isoVecToThree(T.getPointAtS(1950));
    const cOff1 = M.isoVecToThree(MD.getPointAtD(500));
    const cOff2 = M.isoVecToThree(MD.getPointAtD(1500));
    const cVil = M.isoVecToThree(MD.getPointAtD(2200));

    function update(camPos3, drawDist = 1200) {
      const r = Math.max(900, drawDist + 450);
      exitGrp.visible = camPos3.distanceTo(cExit) < r;
      offroadGrp1.visible = camPos3.distanceTo(cOff1) < r + 400;
      offroadGrp2.visible = camPos3.distanceTo(cOff2) < r + 400;
      villageGrp.visible = camPos3.distanceTo(cVil) < r + 450;
    }

    return { update };
  }

  ApexSim.MadhwaMafi = {
    buildMadhwaMafiWorld,
  };
})(window);
