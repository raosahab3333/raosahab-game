(function (global) {
  "use strict";

  const ApexSim = (global.ApexSim = global.ApexSim || {});
  ApexSim.ENABLE_ROADSIDE_NATURE = false;

  let _shared = null;

  function seededRand(seed) {
    let x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  }

  function makeBarkTexture() {
    const cv = document.createElement("canvas");
    cv.width = 128; cv.height = 128;
    const ctx = cv.getContext("2d");
    ctx.fillStyle = "#3f3328";
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 180; i++) {
      const x = seededRand(i * 3.1) * 128;
      const y = seededRand(i * 5.7) * 128;
      const w = 1.5 + seededRand(i * 7.3) * 3.2;
      const h = 14 + seededRand(i * 2.9) * 34;
      ctx.fillStyle = seededRand(i * 11.1) > 0.45 ? "rgba(32,24,18,0.55)" : "rgba(88,73,56,0.38)";
      ctx.fillRect(x, y, w, h);
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 3);
    return tex;
  }

  function makeLeafClusterTexture() {
    const cv = document.createElement("canvas");
    cv.width = 256; cv.height = 256;
    const ctx = cv.getContext("2d");
    ctx.clearRect(0, 0, 256, 256);
    // Draw dense organic overlapping leaf clusters (alpha-tested foliage cards)
    for (let i = 0; i < 240; i++) {
      const ang = seededRand(i * 1.7) * Math.PI * 2;
      const dist = Math.pow(seededRand(i * 2.3), 0.68) * 108;
      const cx = 128 + Math.cos(ang) * dist;
      const cy = 128 + Math.sin(ang) * dist * 0.92;
      const r = 8 + seededRand(i * 4.1) * 14;
      const rot = seededRand(i * 6.3) * Math.PI;
      const shade = seededRand(i * 8.9);
      let col = "#3f6f21";
      if (shade > 0.72) col = "#6fa337";
      else if (shade > 0.40) col = "#4e8328";
      else if (shade < 0.18) col = "#294b15";
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.15, r * 0.68, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.needsUpdate = true;
    return tex;
  }

  function makeGrassTuftTexture(withFlowers) {
    const cv = document.createElement("canvas");
    cv.width = 128; cv.height = 128;
    const ctx = cv.getContext("2d");
    ctx.clearRect(0, 0, 128, 128);
    // Dense curved roadside grass blades
    for (let i = 0; i < 42; i++) {
      const bx = 16 + seededRand(i * 3.7) * 96;
      const tipX = bx + (seededRand(i * 5.1) - 0.5) * 34;
      const tipY = 12 + seededRand(i * 7.9) * 58;
      const ctrlX = (bx + tipX) * 0.5 + (seededRand(i * 9.3) - 0.5) * 14;
      const ctrlY = (128 + tipY) * 0.5;
      const grad = ctx.createLinearGradient(bx, 128, tipX, tipY);
      grad.addColorStop(0, "#2f5217");
      grad.addColorStop(0.55, "#528828");
      grad.addColorStop(1, "#82b440");
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2.2 + seededRand(i * 2.1) * 2.4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(bx, 127);
      ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
      ctx.stroke();
    }
    if (withFlowers) {
      for (let f = 0; f < 9; f++) {
        const fx = 22 + seededRand(f * 13.7 + 9) * 84;
        const fy = 26 + seededRand(f * 17.3 + 4) * 52;
        const isYellow = seededRand(f * 21.1) > 0.48;
        ctx.fillStyle = isYellow ? "#fde047" : "#f8fafc";
        for (let p = 0; p < 5; p++) {
          const pa = (p / 5) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(fx + Math.cos(pa) * 3.4, fy + Math.sin(pa) * 3.4, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = isYellow ? "#ca8a04" : "#facc15";
        ctx.beginPath();
        ctx.arc(fx, fy, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.needsUpdate = true;
    return tex;
  }

  function makeStoneWallTexture() {
    const cv = document.createElement("canvas");
    cv.width = 256; cv.height = 128;
    const ctx = cv.getContext("2d");
    ctx.fillStyle = "#3f4139";
    ctx.fillRect(0, 0, 256, 128);
    // Dry-stone masonry courses with subtle moss tint
    const rows = 5;
    const rh = 128 / rows;
    for (let r = 0; r < rows; r++) {
      let x = (r % 2) * -18;
      while (x < 256) {
        const sw = 24 + seededRand(r * 41 + x) * 28;
        const sh = rh - 3;
        const shade = 78 + Math.floor(seededRand(r * 19 + x * 0.7) * 38);
        const moss = seededRand(r * 23 + x * 1.3) > 0.65 ? 14 : 0;
        ctx.fillStyle = `rgb(${shade},${shade + moss},${shade - 8})`;
        ctx.fillRect(x + 2, r * rh + 1.5, sw - 3, sh);
        x += sw;
      }
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 1);
    return tex;
  }

  function mergeGeos(geos) {
    let totalV = 0, totalI = 0;
    for (const g of geos) {
      totalV += g.attributes.position.count;
      totalI += g.index ? g.index.count : g.attributes.position.count;
    }
    const pos = new Float32Array(totalV * 3);
    const norm = new Float32Array(totalV * 3);
    const uv = new Float32Array(totalV * 2);
    const idx = totalV > 65535 ? new Uint32Array(totalI) : new Uint16Array(totalI);
    let vo = 0, io = 0;
    for (const g of geos) {
      const p = g.attributes.position;
      if (!g.attributes.normal) g.computeVertexNormals();
      const n = g.attributes.normal;
      const u = g.attributes.uv;
      for (let i = 0; i < p.count; i++) {
        pos[(vo + i) * 3] = p.getX(i);
        pos[(vo + i) * 3 + 1] = p.getY(i);
        pos[(vo + i) * 3 + 2] = p.getZ(i);
        norm[(vo + i) * 3] = n.getX(i);
        norm[(vo + i) * 3 + 1] = n.getY(i);
        norm[(vo + i) * 3 + 2] = n.getZ(i);
        if (u) { uv[(vo + i) * 2] = u.getX(i); uv[(vo + i) * 2 + 1] = u.getY(i); }
      }
      if (g.index) {
        for (let k = 0; k < g.index.count; k++) idx[io + k] = g.index.getX(k) + vo;
        io += g.index.count;
      } else {
        for (let k = 0; k < p.count; k++) idx[io + k] = vo + k;
        io += p.count;
      }
      vo += p.count;
      g.dispose();
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    out.setAttribute("normal", new THREE.BufferAttribute(norm, 3));
    out.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    out.setIndex(new THREE.BufferAttribute(idx, 1));
    out.computeBoundingSphere();
    return out;
  }

  function buildBranchingTrunkGeo() {
    const parts = [];
    // Main slightly curved trunk
    const mainT = new THREE.CylinderGeometry(0.18, 0.34, 4.4, 7);
    mainT.translate(0, 2.2, 0);
    parts.push(mainT);
    // 4 irregular spreading branches
    const branches = [
      { rx: 0.48, rz: 0.55, ry: 0.2, len: 3.1, y: 3.3, rTop: 0.06, rBot: 0.14 },
      { rx: -0.45, rz: -0.52, ry: 1.4, len: 3.0, y: 3.5, rTop: 0.06, rBot: 0.13 },
      { rx: 0.40, rz: -0.48, ry: 2.6, len: 2.8, y: 3.7, rTop: 0.05, rBot: 0.12 },
      { rx: -0.38, rz: 0.44, ry: 4.1, len: 2.7, y: 3.8, rTop: 0.05, rBot: 0.11 },
    ];
    for (const b of branches) {
      const bg = new THREE.CylinderGeometry(b.rTop, b.rBot, b.len, 5);
      bg.translate(0, b.len * 0.5, 0);
      bg.rotateX(b.rx);
      bg.rotateZ(b.rz);
      bg.rotateY(b.ry);
      bg.translate(0, b.y, 0);
      parts.push(bg);
    }
    return mergeGeos(parts);
  }

  function buildCanopyGeo(isBroad) {
    const parts = [];
    const blobs = isBroad
      ? [
          [0, 5.9, 0, 4.6, 3.6],
          [-1.8, 5.1, 1.3, 3.8, 3.1],
          [1.9, 5.2, -1.2, 3.9, 3.1],
          [-1.3, 5.4, -1.6, 3.5, 2.9],
          [1.4, 5.3, 1.6, 3.6, 2.9],
          [0, 6.9, 0.2, 3.4, 2.8],
        ]
      : [
          [0, 5.2, 0, 3.2, 3.6],
          [0, 7.0, 0, 2.8, 3.4],
          [-1.0, 4.7, 0.9, 2.7, 2.8],
          [1.0, 5.0, -0.8, 2.6, 2.7],
        ];
    for (let bi = 0; bi < blobs.length; bi++) {
      const [bx, by, bz, w, h] = blobs[bi];
      // 3 intersecting angled leaf-cluster planes per canopy lobe for 360-degree volumetric depth
      for (let p = 0; p < 3; p++) {
        const pl = new THREE.PlaneGeometry(w, h);
        pl.rotateX((seededRand(bi * 7 + p) - 0.5) * 0.45);
        pl.rotateY((p / 3) * Math.PI + seededRand(bi * 11 + p) * 0.4);
        pl.translate(bx, by, bz);
        parts.push(pl);
      }
    }
    return mergeGeos(parts);
  }

  function buildCrossedTuftGeo(w, h) {
    const p1 = new THREE.PlaneGeometry(w, h);
    p1.translate(0, h * 0.5, 0);
    const p2 = new THREE.PlaneGeometry(w, h);
    p2.rotateY(Math.PI * 0.5);
    p2.translate(0, h * 0.5, 0);
    return mergeGeos([p1, p2]);
  }

  function getShared() {
    if (_shared) return _shared;
    const barkTex = makeBarkTexture();
    const leafTex = makeLeafClusterTexture();
    const grassTex = makeGrassTuftTexture(false);
    const flowerTex = makeGrassTuftTexture(true);
    const stoneTex = makeStoneWallTexture();

    const trunkGeo = buildBranchingTrunkGeo();
    const canopyBroadGeo = buildCanopyGeo(true);
    const canopyTallGeo = buildCanopyGeo(false);
    const grassGeo = buildCrossedTuftGeo(1.75, 0.90);
    const flowerGeo = buildCrossedTuftGeo(1.65, 0.95);
    const wallGeo = new THREE.BoxGeometry(0.56, 1.05, 8.2);
    wallGeo.translate(0, 0.48, 0);

    const trunkMat = new THREE.MeshLambertMaterial({ map: barkTex, color: 0x9b8672 });
    const canopyMat = new THREE.MeshLambertMaterial({
      map: leafTex,
      alphaTest: 0.44,
      side: THREE.DoubleSide,
      color: 0xffffff,
    });
    const grassMat = new THREE.MeshLambertMaterial({
      map: grassTex,
      alphaTest: 0.38,
      side: THREE.DoubleSide,
      color: 0xffffff,
    });
    const flowerMat = new THREE.MeshLambertMaterial({
      map: flowerTex,
      alphaTest: 0.38,
      side: THREE.DoubleSide,
      color: 0xffffff,
    });
    const wallMat = new THREE.MeshLambertMaterial({ map: stoneTex, color: 0xcbc7ba });

    _shared = {
      trunkGeo, canopyBroadGeo, canopyTallGeo, grassGeo, flowerGeo, wallGeo,
      trunkMat, canopyMat, grassMat, flowerMat, wallMat,
    };
    return _shared;
  }

  function populateChunk(opts) {
    if (!ApexSim.ENABLE_ROADSIDE_NATURE) return;
    const { s0, s1, prof, ptAtS, computeSkirtZ, M, addInst, isLeftCommercialOpen } = opts;
    const sh = getShared();
    const trunkM = [];
    const broadM = [];
    const tallM = [];
    const grassM = [];
    const flowerM = [];
    const wallM = [];

    const dummy = new THREE.Object3D();
    const colTmp = new THREE.Color();
    const T = ApexSim.Track;
    const isBlocked = (s, side, wx, wy) => {
      if (side > 0 && isLeftCommercialOpen && isLeftCommercialOpen(s, 55)) return true;
      if (side > 0 && s >= 1830 && s <= 2380) return true;
      if (T && T.getSurfaceInfo) {
        const si = T.getSurfaceInfo(wx, wy);
        if (si && si.roadType && si.roadType !== "offroad" && si.roadType !== "grass") return true;
      }
      return false;
    };

    // 1. Dense roadside grass tufts & occasional wildflowers along both verges (every ~2.0m)
    const grassStep = 2.0;
    for (let s = Math.max(195, s0); s < s1; s += grassStep) {
      const pt = ptAtS(s);
      const yaw = Math.atan2(-pt.ny, pt.nx);
      for (const side of [-1, 1]) {
        const baseLat = side < 0 ? -prof.rightShoulder : prof.leftShoulder;
        // 2 grass rows per side: verge edge + outer berm
        for (let r = 0; r < 2; r++) {
          const jSeed = s * 0.37 + side * 19 + r * 7.1;
          const offLat = baseLat + side * (0.7 + r * 1.7 + seededRand(jSeed) * 1.2);
          const jS = s + (seededRand(jSeed + 2.3) - 0.5) * 1.6;
          const pJ = ptAtS(jS);
          const wx = pJ.x + pJ.nx * offLat, wy = pJ.y + pJ.ny * offLat;
          if (isBlocked(jS, side, wx, wy)) continue;
          const zG = computeSkirtZ(jS, pJ, prof, offLat);
          const pos3 = M.isoVecToThree({ x: wx, y: wy, z: zG });
          const sc = 0.85 + seededRand(jSeed + 4.7) * 0.65;
          dummy.position.set(pos3.x, pos3.y - 0.04, pos3.z);
          dummy.rotation.set(0, yaw + seededRand(jSeed + 6.1) * Math.PI, 0);
          dummy.scale.set(sc * (0.9 + seededRand(jSeed + 8.3) * 0.3), sc, sc);
          dummy.updateMatrix();
          const matCopy = dummy.matrix.clone();
          if (r === 0 && seededRand(jSeed + 11.9) > 0.82) {
            flowerM.push(matCopy);
          } else {
            grassM.push(matCopy);
          }
        }
      }
    }

    // 2. Natural dry-stone boundary walls along scenic countryside stretches
    for (let s = Math.max(220, s0); s < s1; s += 8.0) {
      const zoneHash = Math.sin(s * 0.0085);
      if (zoneHash < -0.45) continue; // Natural openings between stone-walled fields
      const pt = ptAtS(s);
      const yaw = Math.atan2(-pt.nx, pt.ny);
      for (const side of [-1, 1]) {
        if (side > 0 && Math.cos(s * 0.0062) < -0.45) continue;
        const baseLat = side < 0 ? -prof.rightShoulder : prof.leftShoulder;
        const wallLat = baseLat + side * 4.4;
        const wx = pt.x + pt.nx * wallLat, wy = pt.y + pt.ny * wallLat;
        if (isBlocked(s, side, wx, wy)) continue;
        const zW = computeSkirtZ(s, pt, prof, wallLat);
        const pos3 = M.isoVecToThree({ x: wx, y: wy, z: zW });
        dummy.position.set(pos3.x, pos3.y - 0.06, pos3.z);
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.set(1, 0.92 + seededRand(s + side * 3) * 0.22, 1);
        dummy.updateMatrix();
        wallM.push(dummy.matrix.clone());
      }
    }

    // 3. Mature countryside trees (roadside line + mid field + distant horizon grove, zero floating)
    const treeColors = [];
    for (let s = Math.max(210, s0); s < s1; s += 15) {
      for (const side of [-1, 1]) {
        const baseLat = side < 0 ? -prof.rightShoulder : prof.leftShoulder;
        for (let k = 0; k < 3; k++) {
          const seed = s * 0.71 + side * 53 + k * 17.3;
          const skipProb = k === 0 ? 0.20 : (k === 1 ? 0.35 : 0.48);
          if (seededRand(seed) < skipProb) continue;
          const tS = s + (seededRand(seed + 1.4) - 0.5) * 12;
          const pt = ptAtS(tS);
          const latDist = k === 0
            ? (6.5 + seededRand(seed + 2.8) * 9.0)
            : (k === 1 ? (18.0 + seededRand(seed + 3.9) * 28.0) : (52.0 + seededRand(seed + 4.4) * 58.0));
          const tLat = baseLat + side * latDist;
          const wx = pt.x + pt.nx * tLat, wy = pt.y + pt.ny * tLat;
          if (isBlocked(tS, side, wx, wy)) continue;
          const zT = computeSkirtZ(tS, pt, prof, tLat);
          const pos3 = M.isoVecToThree({ x: wx, y: wy, z: zT });
          const sc = (k === 0 ? 0.92 : (k === 1 ? 1.05 : 1.15)) + seededRand(seed + 5.2) * 0.55;
          const rotY = seededRand(seed + 6.7) * Math.PI * 2;
          dummy.position.set(pos3.x, pos3.y - 0.18, pos3.z);
          dummy.rotation.set(0, rotY, 0);
          dummy.scale.set(sc, sc * (0.92 + seededRand(seed + 8.1) * 0.26), sc);
          dummy.updateMatrix();
          const mClone = dummy.matrix.clone();
          trunkM.push(mClone);
          if (seededRand(seed + 9.4) > 0.38) {
            broadM.push(mClone);
          } else {
            tallM.push(mClone);
          }
          const gShift = seededRand(seed + 12.1);
          colTmp.setRGB(0.86 + gShift * 0.24, 0.92 + gShift * 0.16, 0.78 + gShift * 0.14);
          treeColors.push(colTmp.clone());
        }
      }
    }

    // Add batched InstancedMeshes (detail=true for close grass/flowers, false shadows for zero shadow pass cost)
    addInst(sh.grassGeo, sh.grassMat, grassM, true, false, false);
    addInst(sh.flowerGeo, sh.flowerMat, flowerM, true, false, false);
    addInst(sh.wallGeo, sh.wallMat, wallM, true, false, false);
    addInst(sh.trunkGeo, sh.trunkMat, trunkM, false, false, false);
    addInst(sh.canopyBroadGeo, sh.canopyMat, broadM, false, false, false);
    addInst(sh.canopyTallGeo, sh.canopyMat, tallM, false, false, false);
  }

  ApexSim.RoadsideNature = {
    populateChunk,
  };
})(window);
