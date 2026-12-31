(function (global) {
  "use strict";

  const ApexSim = (global.ApexSim = global.ApexSim || {});
  const M = ApexSim.Math;

  function makeAsphaltTexture(isDark) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext("2d");
    // Natural medium-dark charcoal dry asphalt base (balanced, never pure black)
    ctx.fillStyle = isDark ? "#383d45" : "#484e58";
    ctx.fillRect(0, 0, 512, 512);
    // Subtle seamless longitudinal roller & tyre-wear bands
    for (let s = 0; s < 24; s++) {
      const yBand = (s / 24) * 512;
      ctx.fillStyle = s % 2 === 0 ? "rgba(255,255,255,0.018)" : "rgba(0,0,0,0.025)";
      ctx.fillRect(0, yBand, 512, 10 + (s % 4));
    }
    // Soft tyre-track polish gradients
    for (const tx of [96, 176, 336, 416]) {
      const g = ctx.createLinearGradient(tx - 28, 0, tx + 28, 0);
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(0.5, "rgba(24,27,32,0.11)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(tx - 28, 0, 56, 512);
    }
    // Fine asphalt grain & mineral stone aggregate flecks (seamless across edges)
    for (let i = 0; i < 30000; i++) {
      const v = (isDark ? 38 : 54) + Math.floor(Math.random() * 52);
      const isSpark = i % 29 === 0;
      const sz = i % 11 === 0 ? 2 : 1;
      const colV = isSpark ? Math.min(116, v + 22) : v;
      ctx.fillStyle = `rgb(${colV},${colV + 1},${colV + 3})`;
      ctx.fillRect(Math.random() * 512, Math.random() * 512, sz, sz);
    }
    // Subtle hairline bitumen cracks
    ctx.strokeStyle = "rgba(18,20,25,0.18)";
    ctx.lineWidth = 1.0;
    for (let k = 0; k < 10; k++) {
      ctx.beginPath();
      let x = Math.random() * 512;
      let y = Math.random() * 512;
      ctx.moveTo(x, y);
      for (let seg = 0; seg < 4; seg++) {
        x += (Math.random() - 0.5) * 44;
        y += 14 + Math.random() * 22;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(7, 7);
    tex.anisotropy = 4;
    return tex;
  }

  function makeTerrainTexture(repX = 18, repY = 18) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#7d8b66";
    ctx.fillRect(0, 0, 512, 512);
    // Cultivated Western UP field plough furrows & crop tone bands
    for (let f = 0; f < 64; f++) {
      ctx.fillStyle = f % 2 === 0 ? "rgba(62,78,42,0.12)" : "rgba(148,136,84,0.10)";
      ctx.fillRect(0, f * 8, 512, 4);
    }
    // Soft soil, mustard-ochre & grass patches
    for (let i = 0; i < 160; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const r = 18 + Math.random() * 46;
      const g = ctx.createRadialGradient(x, y, 2, x, y, r);
      const warm = i % 3 === 0;
      g.addColorStop(0, warm ? "rgba(142,124,78,0.26)" : "rgba(66,94,48,0.24)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Fine grass blades & dry soil grain
    for (let i = 0; i < 15000; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const v = 96 + Math.floor(Math.random() * 68);
      ctx.fillStyle = i % 4 === 0 ? `rgba(${v + 16},${v + 2},${v - 28},0.36)` : `rgba(${v - 16},${v + 10},${v - 30},0.36)`;
      ctx.fillRect(x, y, 2, 4);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repX, repY);
    tex.anisotropy = 2;
    return tex;
  }

  function makeShoulderTexture() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#a39782";
    ctx.fillRect(0, 0, 256, 256);
    // Longitudinal dirt wheel ruts & dusty gravel bands
    for (const rx of [68, 184]) {
      const g = ctx.createLinearGradient(rx - 28, 0, rx + 28, 0);
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(0.5, "rgba(74,64,50,0.26)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(rx - 28, 0, 56, 256);
    }
    // Loose stones & gravel flecks
    for (let i = 0; i < 9000; i++) {
      const v = 96 + Math.floor(Math.random() * 102);
      ctx.fillStyle = `rgb(${v},${v - 6},${v - 16})`;
      ctx.fillRect(Math.random() * 256, Math.random() * 256, i % 4 === 0 ? 4 : 2, i % 5 === 0 ? 3 : 2);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 2;
    return tex;
  }

  function makeBarkTexture() {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 256;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#513b2c";
    ctx.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 280; i++) {
      const v = 38 + Math.floor(Math.random() * 52);
      ctx.fillStyle = i % 5 === 0 ? `rgb(${v + 12},${v + 14},${v})` : `rgb(${v + 16},${v + 4},${v - 4})`;
      ctx.fillRect(Math.random() * 128, Math.random() * 256, 2 + (i % 3), 16 + (i % 26));
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function makeFoliageTexture() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#35682e";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 3200; i++) {
      const g = 66 + Math.floor(Math.random() * 72);
      const r = Math.floor(g * (i % 7 === 0 ? 0.72 : 0.56));
      const b = Math.floor(g * 0.40);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.beginPath();
      ctx.arc(Math.random() * 256, Math.random() * 256, 2 + (i % 4), 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function makePlasterTexture() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#efeae0";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 3500; i++) {
      const v = 210 + Math.floor(Math.random() * 35);
      ctx.fillStyle = `rgb(${v},${v - 2},${v - 6})`;
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
    }
    const g = ctx.createLinearGradient(0, 195, 0, 256);
    g.addColorStop(0, "rgba(80,68,52,0)");
    g.addColorStop(1, "rgba(70,58,44,0.28)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 195, 256, 61);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function makeSignTexture(title, subtitle, bg = "#1e3a8a", fg = "#ffffff") {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 160;
    const ctx = c.getContext("2d");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 160);
    ctx.strokeStyle = fg;
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 496, 144);
    ctx.fillStyle = fg;
    ctx.font = "bold 36px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(title, 256, 74, 464);
    if (subtitle) {
      ctx.font = "bold 22px sans-serif";
      ctx.fillStyle = "#fde047";
      ctx.fillText(subtitle, 256, 122, 464);
    }
    return new THREE.CanvasTexture(c);
  }

  // Merge static positioned/scaled BufferGeometries sharing a material into one draw call
  function mergeEntries(entries, withVertexColor = false) {
    if (!entries || entries.length === 0) return null;
    let totalVerts = 0;
    let totalIdx = 0;
    for (let i = 0; i < entries.length; i++) {
      const g = entries[i].geo;
      totalVerts += g.attributes.position.count;
      totalIdx += g.index ? g.index.count : g.attributes.position.count;
    }

    const pos = new Float32Array(totalVerts * 3);
    const norm = new Float32Array(totalVerts * 3);
    const uv = new Float32Array(totalVerts * 2);
    const col = withVertexColor ? new Float32Array(totalVerts * 3) : null;
    const idx = new (totalVerts > 65535 ? Uint32Array : Uint16Array)(totalIdx);

    const v3 = new THREE.Vector3();
    const nMat = new THREE.Matrix3();
    let vOff = 0;
    let iOff = 0;

    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      const g = e.geo;
      const m = e.matrix;
      nMat.getNormalMatrix(m);
      const pAttr = g.attributes.position;
      const nAttr = g.attributes.normal;
      const uAttr = g.attributes.uv;
      const cAttr = g.attributes.color;
      const vCount = pAttr.count;
      const cr = e.color ? e.color.r : 1;
      const cg = e.color ? e.color.g : 1;
      const cb = e.color ? e.color.b : 1;

      for (let v = 0; v < vCount; v++) {
        const vo = (vOff + v) * 3;
        v3.fromBufferAttribute(pAttr, v).applyMatrix4(m);
        pos[vo] = v3.x;
        pos[vo + 1] = v3.y;
        pos[vo + 2] = v3.z;

        if (nAttr) {
          v3.fromBufferAttribute(nAttr, v).applyMatrix3(nMat).normalize();
          norm[vo] = v3.x;
          norm[vo + 1] = v3.y;
          norm[vo + 2] = v3.z;
        } else {
          norm[vo] = 0;
          norm[vo + 1] = 1;
          norm[vo + 2] = 0;
        }

        if (uAttr) {
          const uo = (vOff + v) * 2;
          uv[uo] = uAttr.getX(v);
          uv[uo + 1] = uAttr.getY(v);
        }

        if (col) {
          if (cAttr) {
            col[vo] = cAttr.getX(v) * cr;
            col[vo + 1] = cAttr.getY(v) * cg;
            col[vo + 2] = cAttr.getZ(v) * cb;
          } else {
            col[vo] = cr;
            col[vo + 1] = cg;
            col[vo + 2] = cb;
          }
        }
      }

      if (g.index) {
        const gi = g.index;
        for (let k = 0; k < gi.count; k++) idx[iOff + k] = gi.getX(k) + vOff;
        iOff += gi.count;
      } else {
        for (let k = 0; k < vCount; k++) idx[iOff + k] = k + vOff;
        iOff += vCount;
      }
      vOff += vCount;
    }

    const out = new THREE.BufferGeometry();
    out.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    out.setAttribute("normal", new THREE.BufferAttribute(norm, 3));
    out.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    if (col) out.setAttribute("color", new THREE.BufferAttribute(col, 3));
    out.setIndex(new THREE.BufferAttribute(idx, 1));
    out.computeBoundingSphere();
    return out;
  }

  let _sharedSignPoleGeo = null;
  let _sharedSignPoleMat = null;
  let _sharedUnitBoxGeo = null;

  function getSharedUnitBox() {
    if (!_sharedUnitBoxGeo) _sharedUnitBoxGeo = new THREE.BoxGeometry(1, 1, 1);
    return _sharedUnitBoxGeo;
  }

  function createSignboard(title, subtitle, bg, fg, w = 5.5, h = 1.8) {
    if (!_sharedSignPoleGeo) {
      _sharedSignPoleGeo = new THREE.CylinderGeometry(0.08, 0.08, 4.2, 6);
      _sharedSignPoleMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.65, roughness: 0.4 });
    }
    const g = new THREE.Group();
    const p1 = new THREE.Mesh(_sharedSignPoleGeo, _sharedSignPoleMat);
    p1.position.set(-w * 0.36, 2.1, 0);
    const p2 = new THREE.Mesh(_sharedSignPoleGeo, _sharedSignPoleMat);
    p2.position.set(w * 0.36, 2.1, 0);
    const board = new THREE.Mesh(
      getSharedUnitBox(),
      new THREE.MeshStandardMaterial({ map: makeSignTexture(title, subtitle, bg, fg), roughness: 0.5 })
    );
    board.scale.set(w, h, 0.14);
    board.position.set(0, 3.6, 0);
    g.add(p1, p2, board);
    return g;
  }

  function buildWorld(scene) {
    const asphaltTex = makeAsphaltTexture(false);
    const darkAsphaltTex = makeAsphaltTexture(true);
    const plasterTex = makePlasterTexture();
    const terrainTex = makeTerrainTexture(1, 1);
    const farTerrainTex = makeTerrainTexture(95, 95);
    const shoulderTex = makeShoulderTexture();
    const barkTex = makeBarkTexture();
    const foliageTex = makeFoliageTexture();

    const vegInstancedMeshes = [];
    const shadowCasterGroups = [];
    const reflectiveMaterials = [];
    const distanceZones = [];
    const detailGroups = [];

    // 1. Home Residence & Km 0 Ground Terrain (smoothly hands off to streaming expressway terrain at s >= 240m)
    const minX = -260, maxX = 280, minY = -260, maxY = 260;
    const gx = 64, gy = 64;
    const tPos = new Float32Array((gx + 1) * (gy + 1) * 3);
    const tCol = new Float32Array((gx + 1) * (gy + 1) * 3);
    const tUv = new Float32Array((gx + 1) * (gy + 1) * 2);
    const tNorm = new Float32Array((gx + 1) * (gy + 1) * 3);
    const tIdx = new Uint16Array(gx * gy * 6);
    const tRow = gy + 1;

    for (let ix = 0; ix <= gx; ix++) {
      const isoX = M.lerp(minX, maxX, ix / gx);
      for (let iy = 0; iy <= gy; iy++) {
        const isoY = M.lerp(minY, maxY, iy / gy);
        const s = ApexSim.Track.sampleHeightAndSurface(isoX, isoY, 0);
        const isRoadOrYard = s.roadType !== "field";
        const drop = isRoadOrYard ? -0.20 : 0;
        const p3 = M.isoVecToThree({ x: isoX, y: isoY, z: s.z + drop });
        const o = (ix * tRow + iy) * 3;
        const uo = (ix * tRow + iy) * 2;
        tPos[o] = p3.x;
        tPos[o + 1] = p3.y;
        tPos[o + 2] = p3.z;
        tUv[uo] = isoX * 0.045;
        tUv[uo + 1] = isoY * 0.045;
        tNorm[o] = 0; tNorm[o + 1] = 1; tNorm[o + 2] = 0;

        // Multi-crop agricultural palette surrounding the compound
        const fieldCell = Math.sin(isoX * 0.032) * Math.cos(isoY * 0.032);
        const isMustard = fieldCell > 0.35;
        const patch = 0.03 * Math.sin(isoX * 0.045 + isoY * 0.025);
        tCol[o] = (isMustard ? 0.42 : 0.25) + patch;
        tCol[o + 1] = (isMustard ? 0.48 : 0.41) + patch;
        tCol[o + 2] = isMustard ? 0.17 : 0.19;
      }
    }
    let ip = 0;
    for (let ix = 0; ix < gx; ix++) {
      for (let iy = 0; iy < gy; iy++) {
        const a = ix * tRow + iy, b = (ix + 1) * tRow + iy, c = (ix + 1) * tRow + iy + 1, d = ix * tRow + iy + 1;
        tIdx[ip++] = a; tIdx[ip++] = b; tIdx[ip++] = d;
        tIdx[ip++] = b; tIdx[ip++] = c; tIdx[ip++] = d;
      }
    }
    const hubTerrainGeo = new THREE.BufferGeometry();
    hubTerrainGeo.setAttribute("position", new THREE.BufferAttribute(tPos, 3));
    hubTerrainGeo.setAttribute("color", new THREE.BufferAttribute(tCol, 3));
    hubTerrainGeo.setAttribute("uv", new THREE.BufferAttribute(tUv, 2));
    hubTerrainGeo.setAttribute("normal", new THREE.BufferAttribute(tNorm, 3));
    hubTerrainGeo.setIndex(new THREE.BufferAttribute(tIdx, 1));
    hubTerrainGeo.computeVertexNormals();
    const hubTerrainMesh = new THREE.Mesh(hubTerrainGeo, new THREE.MeshLambertMaterial({ map: terrainTex, vertexColors: true }));
    hubTerrainMesh.receiveShadow = true;
    scene.add(hubTerrainMesh);

    // Moving far countryside horizon ground skirt & hills silhouette following camera along all 55 km
    // Kept safely below deepest road valley (-3.31m) & drainage toe (-3.70m) so horizon plane never cuts road
    const farGround = new THREE.Mesh(
      new THREE.PlaneGeometry(7800, 7800),
      new THREE.MeshLambertMaterial({ map: farTerrainTex, color: 0x5c7349 })
    );
    farGround.rotation.x = -Math.PI / 2;
    farGround.position.y = -6.5;
    farGround.receiveShadow = false;
    scene.add(farGround);

    const ridgeN = 72;
    const rPos = [], rCol = [], rIdx = [];
    for (let i = 0; i <= ridgeN; i++) {
      const a = (i / ridgeN) * Math.PI * 2;
      const rad = 2900;
      const h = 42 + 24 * Math.sin(a * 5) + 12 * Math.cos(a * 11);
      rPos.push(Math.cos(a) * rad, -14, Math.sin(a) * rad);
      rCol.push(0.46, 0.54, 0.48);
      rPos.push(Math.cos(a) * rad, h, Math.sin(a) * rad);
      rCol.push(0.58, 0.70, 0.80);
    }
    for (let i = 0; i < ridgeN; i++) {
      const b0 = i * 2, t0 = b0 + 1, b1 = b0 + 2, t1 = b0 + 3;
      rIdx.push(b0, t0, b1, t0, t1, b1);
    }
    const ridgeGeo = new THREE.BufferGeometry();
    ridgeGeo.setAttribute("position", new THREE.Float32BufferAttribute(rPos, 3));
    ridgeGeo.setAttribute("color", new THREE.Float32BufferAttribute(rCol, 3));
    ridgeGeo.setIndex(rIdx);
    ridgeGeo.computeVertexNormals();
    const horizonRidge = new THREE.Mesh(ridgeGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    // Keep hidden so high View Distance (>= 2900m) never reveals a pale cyan band along the horizon
    horizonRidge.visible = false;
    scene.add(horizonRidge);

    // 2. Build Starting House Compound & Private Access Driveway -> Km 0 Taper
    buildHouseCompound(scene, plasterTex, darkAsphaltTex, {
      vegInstancedMeshes,
      shadowCasterGroups,
      reflectiveMaterials,
      distanceZones,
      detailGroups,
    });

    // 3. Build Km 25 Flyover Underpass/Ramps & Km 50 Service Road Interchange
    buildInterchangeRoads(scene, darkAsphaltTex, { distanceZones });

    // 4. Build Streaming 55.04 km 8-Lane Divided Expressway with Separated Carriageways & Physical Median
    const expStreamer = createExpresswayStreamer(scene, darkAsphaltTex, asphaltTex, plasterTex, {
      vegInstancedMeshes,
      reflectiveMaterials,
      shadowCasterGroups,
      terrainTex,
      shoulderTex,
      barkTex,
      foliageTex,
    });
    const madhwaCtrl = ApexSim.MadhwaMafi ? ApexSim.MadhwaMafi.buildMadhwaMafiWorld(scene) : null;
    const farmhouseCtrl = ApexSim.Farmhouse ? ApexSim.Farmhouse.buildFarmhouseWorld(scene) : null;

    let lastCullTick = 999;
    let currentVegMult = 1.0;
    let currentDetailLevel = "high";

    function setVegetationDensity(level) {
      currentVegMult = level === "low" ? 0.35 : level === "medium" ? 0.65 : 1.0;
      for (let i = 0; i < vegInstancedMeshes.length; i++) {
        const entry = vegInstancedMeshes[i];
        if (!entry.mesh) continue;
        entry.mesh.count = Math.max(0, Math.round(entry.baseCount * currentVegMult));
      }
      if (expStreamer) expStreamer.setVegMult(currentVegMult);
    }

    function applySettings(gs, envTex) {
      if (!gs) return;
      setVegetationDensity(gs.vegetationDensity || "high");
      currentDetailLevel = gs.envDetail || "high";
      const allowCast = gs.shadowQuality !== "off" && gs.shadows !== false;
      for (let i = 0; i < shadowCasterGroups.length; i++) {
        shadowCasterGroups[i].castShadow = allowCast;
      }
      const useEnv = gs.preset !== "low" && envTex;
      for (let i = 0; i < reflectiveMaterials.length; i++) {
        const rm = reflectiveMaterials[i];
        if (rm.envMap !== (useEnv ? envTex : null)) {
          rm.envMap = useEnv ? envTex : null;
          rm.needsUpdate = true;
        }
      }
      lastCullTick = 999;
    }

    for (let i = 0; i < distanceZones.length; i++) {
      distanceZones[i].group.traverse((o) => {
        if ((o.isMesh || o.isInstancedMesh) && !o.userData?.dynamic) {
          o.updateMatrix();
          o.matrixAutoUpdate = false;
        }
      });
    }

    function update(camPos3, gs, force = false, sim = null, camFrustum = null) {
      if (!camPos3) return;
      if (Math.abs(camPos3.x - farGround.position.x) > 4 || Math.abs(camPos3.z - farGround.position.z) > 4) {
        farGround.position.x = camPos3.x;
        farGround.position.z = camPos3.z;
        horizonRidge.position.x = camPos3.x;
        horizonRidge.position.z = camPos3.z;
      }

      if (expStreamer) {
        expStreamer.update(camPos3, gs, currentDetailLevel, sim, camFrustum);
      }
      if (farmhouseCtrl) {
        farmhouseCtrl.update(camPos3, gs ? gs.drawDistance : 1200, camFrustum);
      }

      lastCullTick++;
      if (!force && lastCullTick < 5) return;
      lastCullTick = 0;

      const drawDist = (gs && gs.drawDistance) || 1200;
      const detailMult = currentDetailLevel === "low" ? 0.55 : currentDetailLevel === "medium" ? 0.85 : 1.3;

      for (let i = 0; i < distanceZones.length; i++) {
        const z = distanceZones[i];
        const dx = camPos3.x - z.center3.x;
        const dz = camPos3.z - z.center3.z;
        const r = drawDist + z.radius;
        z.group.visible = (dx * dx + dz * dz) <= r * r;
      }

      for (let i = 0; i < detailGroups.length; i++) {
        const d = detailGroups[i];
        if (currentDetailLevel === "low") {
          d.group.visible = false;
        } else {
          const dx = camPos3.x - d.center3.x;
          const dz = camPos3.z - d.center3.z;
          const maxD = d.baseDist * detailMult;
          d.group.visible = (dx * dx + dz * dz) <= maxD * maxD;
        }
      }
      if (madhwaCtrl) madhwaCtrl.update(camPos3, gs ? gs.drawDistance : 1200);
    }

    return {
      update,
      applySettings,
      setVegetationDensity,
    };
  }

  // ==================== 1. MODERN INDIAN HOUSE COMPOUND & DRIVEWAY LINK ====================
  function buildHouseCompound(scene, plasterTex, darkAsphaltTex, reg) {
    const T = ApexSim.Track;
    const hc = T.HOUSE_COMPOUND;
    const grp = new THREE.Group();
    const detailGrp = new THREE.Group();
    grp.add(detailGrp);
    scene.add(grp);

    const center3 = M.isoVecToThree({ x: hc.centerX, y: hc.centerY, z: 0 });
    reg.distanceZones.push({ group: grp, center3, radius: 380 });
    reg.detailGroups.push({ group: detailGrp, center3, baseDist: 320 });

    const unitBox = getSharedUnitBox();
    const dummy = new THREE.Object3D();
    const plasterBuckets = [];
    const stoneBuckets = [];
    const slateBuckets = [];
    const glassBuckets = [];
    const woodBuckets = [];
    const ironBuckets = [];
    const brassBuckets = [];
    const curtainBuckets = [];
    const glowBuckets = [];

    const pushBox = (list, isoX, isoY, isoZ, sxIso, syIso, hZ, rotZ = 0, col = null) => {
      const p3 = M.isoVecToThree({ x: isoX, y: isoY, z: isoZ });
      dummy.position.set(p3.x, p3.y, p3.z);
      dummy.rotation.set(0, rotZ, 0);
      dummy.scale.set(syIso, hZ, sxIso);
      dummy.updateMatrix();
      list.push({ geo: unitBox, matrix: dummy.matrix.clone(), color: col });
    };

    // Helper: Framed Aluminium Window with Sills, Lintels, Mullions, Recessed Glass & Curtains
    const addFramedWindow = (cx, cy, cz, spanW, hgt, facingAxis, withCurtain = true) => {
      // facingAxis: "Y" (front/rear walls along X) or "X" (side walls along Y)
      const isY = facingAxis === "Y";
      const sx = isY ? spanW : 0.14;
      const sy = isY ? 0.14 : spanW;
      // Outer charcoal aluminium frame (top, bottom, left, right, center mullion)
      pushBox(slateBuckets, cx, cy, cz + hgt * 0.5 - 0.04, sx, sy, 0.08);
      pushBox(slateBuckets, cx, cy, cz - hgt * 0.5 + 0.04, sx, sy, 0.08);
      if (isY) {
        pushBox(slateBuckets, cx - spanW * 0.5 + 0.04, cy, cz, 0.08, 0.14, hgt);
        pushBox(slateBuckets, cx + spanW * 0.5 - 0.04, cy, cz, 0.08, 0.14, hgt);
        pushBox(slateBuckets, cx, cy, cz, 0.06, 0.12, hgt - 0.08);
        // Projecting travertine sill & charcoal lintel
        pushBox(stoneBuckets, cx, cy - 0.06, cz - hgt * 0.5 - 0.04, spanW + 0.24, 0.24, 0.08);
        pushBox(slateBuckets, cx, cy - 0.04, cz + hgt * 0.5 + 0.04, spanW + 0.20, 0.20, 0.08);
        pushBox(glassBuckets, cx, cy + 0.02, cz, spanW - 0.14, 0.04, hgt - 0.14);
        if (withCurtain) {
          pushBox(curtainBuckets, cx - spanW * 0.34, cy + 0.10, cz, spanW * 0.24, 0.04, hgt - 0.16);
          pushBox(curtainBuckets, cx + spanW * 0.34, cy + 0.10, cz, spanW * 0.24, 0.04, hgt - 0.16);
        }
      } else {
        pushBox(slateBuckets, cx, cy - spanW * 0.5 + 0.04, cz, 0.14, 0.08, hgt);
        pushBox(slateBuckets, cx, cy + spanW * 0.5 - 0.04, cz, 0.14, 0.08, hgt);
        pushBox(slateBuckets, cx, cy, cz, 0.12, 0.06, hgt - 0.08);
        pushBox(stoneBuckets, cx, cy, cz - hgt * 0.5 - 0.04, 0.24, spanW + 0.24, 0.08);
        pushBox(slateBuckets, cx, cy, cz + hgt * 0.5 + 0.04, 0.20, spanW + 0.20, 0.08);
        pushBox(glassBuckets, cx, cy, cz, 0.04, spanW - 0.14, hgt - 0.14);
      }
    };

    // Procedural PBR Canvas Textures (256x256, zero external image requests)
    const mkCanvasTex = (drawFn, repX, repY) => {
      const c = document.createElement("canvas");
      c.width = 256; c.height = 256;
      drawFn(c.getContext("2d"));
      const t = new THREE.CanvasTexture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(repX, repY);
      t.anisotropy = 4;
      return t;
    };

    const marbleTex = mkCanvasTex((ctx) => {
      ctx.fillStyle = "#d2cab9";
      ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 48; i++) {
        ctx.fillStyle = i % 2 === 0 ? "rgba(255,252,245,0.08)" : "rgba(110,98,84,0.06)";
        ctx.fillRect((i * 53) % 256, (i * 37) % 256, 42, 42);
        ctx.strokeStyle = i % 2 === 0 ? "rgba(255,252,244,0.20)" : "rgba(120,108,92,0.12)";
        ctx.lineWidth = 1 + (i % 2);
        ctx.beginPath();
        const y0 = (i * 19) % 256;
        ctx.moveTo(0, y0);
        ctx.bezierCurveTo(85, y0 + ((i % 5) - 2) * 8, 170, y0 - ((i % 4) - 1) * 7, 256, (y0 + 14) % 256);
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(68,62,56,0.34)";
      ctx.lineWidth = 2;
      for (let g = 0; g <= 256; g += 64) {
        ctx.beginPath(); ctx.moveTo(g, 0); ctx.lineTo(g, 256); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, g); ctx.lineTo(256, g); ctx.stroke();
      }
    }, 16, 28);

    const stoneTex = mkCanvasTex((ctx) => {
      ctx.fillStyle = "#d8c9b4";
      ctx.fillRect(0, 0, 256, 256);
      for (let row = 0; row < 8; row++) {
        const y = row * 32;
        for (let col = 0; col < 4; col++) {
          const x = (col * 64 + (row % 2) * 32) % 256;
          const shade = 205 + ((row * 7 + col * 11) % 22);
          ctx.fillStyle = `rgb(${shade + 8}, ${shade - 4}, ${shade - 22})`;
          ctx.fillRect(x, y, 62, 30);
        }
        ctx.fillStyle = "rgba(95,84,70,0.28)";
        ctx.fillRect(0, y + 30, 256, 2);
      }
    }, 4, 4);

    const woodTex = mkCanvasTex((ctx) => {
      ctx.fillStyle = "#7a4926";
      ctx.fillRect(0, 0, 256, 256);
      for (let p = 0; p < 16; p++) {
        const y = p * 16;
        ctx.fillStyle = p % 2 === 0 ? "rgba(55,28,12,0.16)" : "rgba(155,102,62,0.14)";
        ctx.fillRect(0, y, 256, 15);
        ctx.fillStyle = "rgba(40,20,8,0.32)";
        ctx.fillRect(0, y + 15, 256, 1);
      }
    }, 2, 2);

    const lawnTex = mkCanvasTex((ctx) => {
      ctx.fillStyle = "#356e28";
      ctx.fillRect(0, 0, 256, 256);
      for (let s = 0; s < 8; s++) {
        ctx.fillStyle = s % 2 === 0 ? "rgba(72,138,52,0.22)" : "rgba(38,84,28,0.20)";
        ctx.fillRect(s * 32, 0, 32, 256);
      }
      for (let i = 0; i < 180; i++) {
        ctx.fillStyle = i % 2 === 0 ? "rgba(110,168,72,0.16)" : "rgba(25,58,20,0.16)";
        ctx.fillRect((i * 37) % 256, (i * 61) % 256, 3, 5);
      }
    }, 10, 10);

    // 1. Spacious Marble / Travertine SUV Showcase Courtyard
    const yb = hc.yardBounds;
    const yardW = yb.maxY - yb.minY;
    const yardD = yb.maxX - yb.minX;
    const yardPos = M.isoVecToThree({ x: (yb.minX + yb.maxX) * 0.5, y: (yb.minY + yb.maxY) * 0.5, z: 0.016 });
    const yardMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(yardW, yardD),
      new THREE.MeshStandardMaterial({ map: marbleTex, roughness: 0.50, metalness: 0.06 })
    );
    yardMesh.rotation.x = -Math.PI / 2;
    yardMesh.position.set(yardPos.x, yardPos.y, yardPos.z);
    yardMesh.receiveShadow = true;
    grp.add(yardMesh);

    // Subtle Charcoal & Travertine Showcase Bay Borders (4 open bays + 1 VIP covered porch bay)
    for (const bx of [-79, -66, -53, -40]) {
      pushBox(slateBuckets, bx, -13.4, 0.022, 5.6, 0.12, 0.02);
      pushBox(slateBuckets, bx - 2.8, -10.6, 0.022, 0.12, 5.6, 0.02);
      pushBox(slateBuckets, bx + 2.8, -10.6, 0.022, 0.12, 5.6, 0.02);
    }
    pushBox(stoneBuckets, -86, 1.4, 0.022, 6.2, 0.14, 0.02);
    pushBox(stoneBuckets, -89.1, 3.9, 0.022, 0.14, 5.0, 0.02);
    pushBox(stoneBuckets, -82.9, 3.9, 0.022, 0.14, 5.0, 0.02);

    // Sculpted Private Access Road flaring cleanly from Gate (-32, 0) into Km 0 Expressway (0, 0)
    const nTap = 12;
    const drPos = [], drCol = [], drUv = [], drIdx = [];
    for (let i = 0; i <= nTap; i++) {
      const t = i / nTap;
      const ix = M.lerp(-34, 4, t);
      const halfW = M.lerp(4.9, 15.55, M.smoothstep(-32, 2, ix));
      const stops = [-halfW - 1.5, -halfW, 0, halfW, halfW + 1.5];
      for (let j = 0; j < stops.length; j++) {
        const iy = stops[j];
        const p3 = M.isoVecToThree({ x: ix, y: iy, z: (j === 0 || j === 4) ? 0.01 : 0.022 });
        drPos.push(p3.x, p3.y, p3.z);
        drUv.push(ix * 0.14, iy * 0.14);
        if (j === 0 || j === 4) drCol.push(0.52, 0.48, 0.41);
        else drCol.push(0.41, 0.43, 0.47);
      }
    }
    for (let i = 0; i < nTap; i++) {
      for (let j = 0; j < 4; j++) {
        const a = i * 5 + j, b = (i + 1) * 5 + j, c = (i + 1) * 5 + j + 1, d = i * 5 + j + 1;
        drIdx.push(a, b, d, b, c, d);
      }
    }
    const drGeo = new THREE.BufferGeometry();
    drGeo.setAttribute("position", new THREE.Float32BufferAttribute(drPos, 3));
    drGeo.setAttribute("color", new THREE.Float32BufferAttribute(drCol, 3));
    drGeo.setAttribute("uv", new THREE.Float32BufferAttribute(drUv, 2));
    drGeo.setIndex(drIdx);
    drGeo.computeVertexNormals();
    const drMesh = new THREE.Mesh(drGeo, new THREE.MeshStandardMaterial({ map: darkAsphaltTex, vertexColors: true, roughness: 0.86, metalness: 0.02 }));
    drMesh.receiveShadow = true;
    grp.add(drMesh);

    const edgeMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    for (const ey of [-4.6, 4.6]) {
      const ep = M.isoVecToThree({ x: -18, y: ey, z: 0.032 });
      const em = new THREE.Mesh(unitBox, edgeMat);
      em.scale.set(0.16, 0.02, 26);
      em.position.set(ep.x, ep.y, ep.z);
      grp.add(em);
    }

    // 2. Manicured Lawns, Travertine Pathways & Reflection Fountain
    const lawnMat = new THREE.MeshStandardMaterial({ map: lawnTex, roughness: 0.92 });
    for (const [lx, ly, lw, ld] of [
      [-65.5, -19.6, 7.6, 65],
      [-53.0, 17.8, 19.6, 40],
    ]) {
      const lp = M.isoVecToThree({ x: lx, y: ly, z: 0.04 });
      const lm = new THREE.Mesh(unitBox, lawnMat);
      lm.scale.set(lw, 0.06, ld);
      lm.position.set(lp.x, lp.y, lp.z);
      lm.receiveShadow = true;
      grp.add(lm);
    }
    // Stone stepping-stone garden pathway leading from Kothi front to North-East Water Feature
    for (let px = -72; px <= -44; px += 2.1) {
      pushBox(stoneBuckets, px, 11.2, 0.06, 1.35, 1.65, 0.06);
    }
    // Modern Reflection Fountain / Water Feature on North-East Lawn (-56, 17.5)
    pushBox(slateBuckets, -56, 17.5, 0.22, 6.8, 4.6, 0.44);
    pushBox(stoneBuckets, -56, 17.5, 0.46, 7.0, 4.8, 0.08);
    pushBox(stoneBuckets, -56, 17.5, 0.85, 1.5, 1.5, 1.05);
    pushBox(stoneBuckets, -56, 17.5, 1.48, 0.85, 0.85, 0.42);
    pushBox(glowBuckets, -56, 17.5, 0.45, 5.4, 3.2, 0.02);
    const poolWater = new THREE.Mesh(
      unitBox,
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0369a1, emissiveIntensity: 0.35, roughness: 0.12, metalness: 0.58, transparent: true, opacity: 0.86 })
    );
    const pw3 = M.isoVecToThree({ x: -56, y: 17.5, z: 0.44 });
    poolWater.scale.set(3.9, 0.06, 6.1);
    poolWater.position.set(pw3.x, pw3.y, pw3.z);
    grp.add(poolWater);

    // 3. Photorealistic Double-Storey Luxury Indian Kothi at (-86, +15.5)
    const hb = hc.houseBox;
    const cream = new THREE.Color("#f3ede1");
    const pureWhite = new THREE.Color("#f7f6f2");
    const warmTaupe = new THREE.Color("#e6dccb");
    const frontY = hb.cy - hb.w * 0.5; // 6.5
    const rearY  = hb.cy + hb.w * 0.5; // 24.5

    // Stepped Natural Stone Plinth Base (0..0.95m)
    pushBox(stoneBuckets, hb.cx, hb.cy, 0.48, hb.d + 0.5, hb.w + 0.5, 0.96);
    pushBox(slateBuckets, hb.cx, hb.cy, 0.98, hb.d + 0.56, hb.w + 0.56, 0.06);

    // Solid Ground Floor Core + Stone Cladding Feature Bays (no open hollow interior)
    pushBox(plasterBuckets, hb.cx, hb.cy, 2.55, hb.d, hb.w, 3.2, 0, cream);
    // Natural stone cladding feature wall & piers framing the grand entrance
    pushBox(stoneBuckets, hb.cx, frontY - 0.04, 2.55, 7.6, 0.24, 3.2);
    pushBox(stoneBuckets, hb.cx - 4.4, frontY - 0.12, 4.35, 1.4, 0.45, 7.8);
    pushBox(stoneBuckets, hb.cx + 4.4, frontY - 0.12, 4.35, 1.4, 0.45, 7.8);

    // Grand Entrance Steps, Landing & Luxury Double-Leaf Teak Main Door with Sidelights & Sconces
    pushBox(stoneBuckets, hb.cx, frontY - 0.50, 0.10, 5.2, 1.3, 0.20);
    pushBox(stoneBuckets, hb.cx, frontY - 0.28, 0.28, 4.5, 0.9, 0.18);
    // Charcoal architectural portal frame bars (separate perimeter bars, zero overlapping box behind door)
    pushBox(slateBuckets, hb.cx, frontY - 0.24, 3.34, 4.10, 0.20, 0.22); // Top lintel bar
    pushBox(slateBuckets, hb.cx - 1.96, frontY - 0.24, 1.82, 0.18, 0.20, 2.86); // Left jamb
    pushBox(slateBuckets, hb.cx + 1.96, frontY - 0.24, 1.82, 0.18, 0.20, 2.86); // Right jamb
    pushBox(glowBuckets, hb.cx, frontY - 0.36, 3.34, 3.70, 0.04, 0.06);
    // Double-leaf teakwood entrance door (18 cm proud of stone wall, zero coplanar overlap)
    pushBox(woodBuckets, hb.cx - 0.66, frontY - 0.26, 1.82, 1.24, 0.16, 2.84);
    pushBox(woodBuckets, hb.cx + 0.66, frontY - 0.26, 1.82, 1.24, 0.16, 2.84);
    pushBox(brassBuckets, hb.cx - 0.14, frontY - 0.38, 1.68, 0.06, 0.06, 1.05);
    pushBox(brassBuckets, hb.cx + 0.14, frontY - 0.38, 1.68, 0.06, 0.06, 1.05);
    // Flanking tinted sidelight glass panels + warm exterior wall sconces
    for (const sx of [-1.60, 1.60]) {
      pushBox(glassBuckets, hb.cx + sx, frontY - 0.26, 1.82, 0.48, 0.10, 2.82);
    }
    for (const wx of [-2.45, 2.45]) {
      pushBox(slateBuckets, hb.cx + wx, frontY - 0.20, 2.15, 0.18, 0.14, 0.44);
      pushBox(glowBuckets, hb.cx + wx, frontY - 0.24, 2.15, 0.12, 0.10, 0.32);
    }

    // Upper Storey Cantilevered Volumes (solid core behind upper foyer glass)
    pushBox(plasterBuckets, hb.cx, hb.cy + 0.6, 6.25, hb.d - 1.4, hb.w - 1.2, 3.7, 0, pureWhite);
    // Floating 1st-floor & Roof Slabs with Charcoal Drip-Edge Trims
    pushBox(plasterBuckets, hb.cx, hb.cy - 0.6, 4.28, hb.d + 1.9, hb.w + 2.1, 0.34, 0, pureWhite);
    pushBox(slateBuckets, hb.cx, hb.cy - 0.6, 4.10, hb.d + 1.94, hb.w + 2.14, 0.06);
    pushBox(plasterBuckets, hb.cx, hb.cy + 0.2, 8.25, hb.d + 1.5, hb.w + 0.9, 0.36, 0, pureWhite);
    pushBox(slateBuckets, hb.cx, hb.cy + 0.2, 8.48, hb.d + 1.56, hb.w + 0.96, 0.12);
    // Vertical Architectural Fins + Subtle Warm Wall-Washer Cove Lights
    for (const fx of [hb.cx - 10.6, hb.cx + 10.6]) {
      pushBox(slateBuckets, fx, frontY - 0.25, 4.25, 0.55, 0.75, 8.3);
      pushBox(glowBuckets, fx, frontY - 0.64, 4.25, 0.08, 0.06, 7.2);
    }
    // Rooftop Parapet Walls, Concealed Drainage Scuppers & Rainwater Downpipes
    for (const sx of [-1, 1]) pushBox(plasterBuckets, hb.cx + sx * (hb.d * 0.5 + 0.4), hb.cy + 0.2, 8.85, 0.28, hb.w + 0.4, 0.78, 0, pureWhite);
    for (const sy of [-1, 1]) pushBox(plasterBuckets, hb.cx, hb.cy + 0.2 + sy * (hb.w * 0.5 + 0.2), 8.85, hb.d + 0.8, 0.28, 0.78, 0, pureWhite);
    for (const dx of [hb.cx - 10.8, hb.cx + 10.8]) {
      pushBox(slateBuckets, dx, rearY + 0.18, 4.2, 0.12, 0.12, 8.2); // Rear corner rainwater downpipes
    }
    // Rooftop Pergola Louver Terrace
    pushBox(slateBuckets, hb.cx, hb.cy - 1.5, 9.65, 11.2, 5.2, 0.18);
    for (const px of [hb.cx - 5.2, hb.cx + 5.2]) {
      pushBox(slateBuckets, px, hb.cy - 3.8, 9.0, 0.32, 0.32, 1.3);
      pushBox(slateBuckets, px, hb.cy + 0.8, 9.0, 0.32, 0.32, 1.3);
    }
    for (let li = -4; li <= 4; li++) {
      pushBox(woodBuckets, hb.cx + li * 1.15, hb.cy - 1.5, 9.78, 0.16, 4.8, 0.10);
    }

    // Grand Covered Showcase Porch / Porte-Cochere with Detailed Columns & Coffered Downlights
    const porchY = frontY - 2.6; // 3.9
    pushBox(plasterBuckets, hb.cx, porchY, 4.28, 12.8, 5.2, 0.32, 0, pureWhite);
    pushBox(slateBuckets, hb.cx, porchY, 4.46, 12.86, 5.26, 0.08);
    pushBox(woodBuckets, hb.cx, porchY, 4.08, 12.2, 4.6, 0.10);
    for (const lx of [hb.cx - 4.2, hb.cx - 1.4, hb.cx + 1.4, hb.cx + 4.2]) {
      pushBox(glowBuckets, lx, porchY, 4.01, 0.32, 0.32, 0.04); // 4 recessed porch ceiling downlights
    }
    for (const px of [hb.cx - 6.1, hb.cx + 6.1]) {
      pushBox(slateBuckets, px, 1.5, 0.25, 0.86, 0.86, 0.50);   // Stepped column plinth base
      pushBox(stoneBuckets, px, 1.5, 2.25, 0.66, 0.66, 3.55);   // Travertine column shaft
      pushBox(slateBuckets, px, 1.5, 4.02, 0.82, 0.82, 0.18);   // Charcoal column capital
    }

    // Framed Windows & Balcony Sliding Doors on ALL Elevations (Front, Left, Right, Rear)
    // Front double-height foyer mullioned curtain-wall
    addFramedWindow(hb.cx, frontY + 0.04, 5.35, 7.2, 3.3, "Y", true);
    // Front wing windows (ground + upper balcony sliding doors)
    for (const wx of [hb.cx - 7.5, hb.cx + 7.5]) {
      addFramedWindow(wx, frontY - 0.02, 2.35, 4.0, 2.2, "Y", true);
      addFramedWindow(wx, frontY - 0.02, 6.20, 4.4, 2.4, "Y", true);
    }
    // Left (West) & Right (East) side windows
    for (const sx of [hb.cx - hb.d * 0.5 - 0.02, hb.cx + hb.d * 0.5 + 0.02]) {
      addFramedWindow(sx, hb.cy - 3.0, 2.35, 3.2, 1.9, "X", false);
      addFramedWindow(sx, hb.cy + 3.5, 2.35, 3.2, 1.9, "X", false);
      addFramedWindow(sx, hb.cy - 2.5, 6.20, 3.4, 2.0, "X", false);
      addFramedWindow(sx, hb.cy + 3.8, 6.20, 3.4, 2.0, "X", false);
    }
    // Rear (North) windows
    for (const rx of [hb.cx - 6.5, hb.cx, hb.cx + 6.5]) {
      addFramedWindow(rx, rearY + 0.02, 2.35, 3.2, 1.9, "Y", false);
      addFramedWindow(rx, rearY + 0.02, 6.20, 3.2, 1.9, "Y", false);
    }

    // Upper Balcony Glass Balustrade, Stainless Handrail, Posts & Balcony Drainage Scuppers
    pushBox(glassBuckets, hb.cx, frontY - 1.25, 4.92, 21.2, 0.06, 0.92);
    pushBox(slateBuckets, hb.cx, frontY - 1.25, 5.40, 21.3, 0.12, 0.08);
    for (let bx = hb.cx - 10.4; bx <= hb.cx + 10.4; bx += 2.6) {
      pushBox(slateBuckets, bx, frontY - 1.25, 4.92, 0.06, 0.08, 0.94);
    }
    for (const sx of [hb.cx - 9.0, hb.cx + 9.0]) {
      pushBox(slateBuckets, sx, frontY - 1.52, 4.22, 0.14, 0.22, 0.08); // Balcony drainage scuppers
    }

    // Emissive porch lamp glow replaces global PointLight (removes per-pixel point-light loop across all 55 km)

    // 4. Architectural Boundary Walls, Stone Pilasters & Automatic-Style Sliding Gate
    const wb = hc.wallBounds;
    const wCol = new THREE.Color("#efe8da");
    pushBox(plasterBuckets, wb.minX, (wb.minY + wb.maxY) * 0.5, 1.15, 0.42, wb.maxY - wb.minY, 2.3, 0, wCol);
    pushBox(plasterBuckets, (wb.minX + wb.maxX) * 0.5, wb.maxY, 1.15, wb.maxX - wb.minX, 0.42, 2.3, 0, wCol);
    pushBox(plasterBuckets, (wb.minX + wb.maxX) * 0.5, wb.minY, 1.15, wb.maxX - wb.minX, 0.42, 2.3, 0, wCol);
    const gh = hc.gateHalfWidth;
    pushBox(plasterBuckets, wb.maxX, (gh + wb.maxY) * 0.5, 1.15, 0.46, wb.maxY - gh, 2.3, 0, wCol);
    pushBox(plasterBuckets, wb.maxX, (wb.minY - gh) * 0.5, 1.15, 0.46, wb.maxY - gh, 2.3, 0, wCol);
    pushBox(slateBuckets, wb.maxX, (gh + wb.maxY) * 0.5, 2.34, 0.58, wb.maxY - gh, 0.12);
    pushBox(slateBuckets, wb.maxX, (wb.minY - gh) * 0.5, 2.34, 0.58, wb.maxY - gh, 0.12);
    // Stone-clad boundary pilasters & warm recessed wall lights along front wall
    for (const py of [-18, -11.5, 11.5, 19.5]) {
      pushBox(stoneBuckets, wb.maxX + 0.08, py, 1.22, 0.62, 0.90, 2.44);
      pushBox(slateBuckets, wb.maxX + 0.08, py, 2.48, 0.72, 1.00, 0.10);
      pushBox(glowBuckets, wb.maxX + 0.40, py, 1.65, 0.04, 0.22, 0.22);
    }

    // Grand Stone & Charcoal Gate Pillars + Integrated LED Strips + Automatic Sliding Gate Leaf
    for (const gy of [-gh - 0.4, gh + 0.4]) {
      pushBox(stoneBuckets, wb.maxX, gy, 1.65, 1.18, 1.18, 3.3);
      pushBox(slateBuckets, wb.maxX, gy, 3.36, 1.32, 1.32, 0.18);
      pushBox(glowBuckets, wb.maxX + 0.60, gy, 1.75, 0.05, 0.12, 2.5);
      pushBox(glowBuckets, wb.maxX, gy, 3.58, 0.46, 0.46, 0.26);
    }
    pushBox(ironBuckets, wb.maxX, 0, 0.03, 0.16, 11.4, 0.04);
    pushBox(ironBuckets, wb.maxX - 0.38, gh + 5.3, 1.10, 0.14, 9.6, 2.05);
    for (let sl = 0; sl < 5; sl++) {
      pushBox(woodBuckets, wb.maxX - 0.38, gh + 5.3, 0.45 + sl * 0.34, 0.16, 9.2, 0.14);
    }

    // Tasteful Illuminated Architectural Nameplate: "RAOSAHAB RESIDENCE"
    const nameSign = createSignboard("RAOSAHAB RESIDENCE", "PRIVATE KOTHI", "#1f242d", "#f5d076", 3.6, 0.95);
    const ns3 = M.isoVecToThree({ x: wb.maxX + 0.36, y: 8.6, z: 1.45 });
    nameSign.position.set(ns3.x, ns3.y, ns3.z);
    nameSign.rotation.y = Math.PI * 0.5;
    detailGrp.add(nameSign);

    // Kothi PBR Materials
    const solarMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, metalness: 0.72, roughness: 0.18 });
    const plasterMat = new THREE.MeshStandardMaterial({ map: plasterTex, vertexColors: true, roughness: 0.86, metalness: 0.02 });
    const stoneMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.74, metalness: 0.04 });
    const slateMat = new THREE.MeshStandardMaterial({ color: 0x262b34, roughness: 0.44, metalness: 0.42 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x67a9d8, roughness: 0.08, metalness: 0.82, transparent: true, opacity: 0.42 });
    const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.68, metalness: 0.04 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x1b2028, metalness: 0.72, roughness: 0.36 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.85, roughness: 0.25 });
    const curtainMat = new THREE.MeshStandardMaterial({ color: 0xf4ece0, roughness: 0.92 });
    const glowMat = new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffcf70, emissiveIntensity: 1.05, roughness: 0.25 });
    reg.reflectiveMaterials.push(glassMat, solarMat);

    const addBatched = (parent, entries, mat, withCol, castShadow) => {
      if (!entries.length) return;
      const geo = mergeEntries(entries, withCol);
      const m = new THREE.Mesh(geo, mat);
      m.receiveShadow = true;
      if (castShadow) {
        m.castShadow = true;
        reg.shadowCasterGroups.push(m);
      }
      parent.add(m);
    };
    addBatched(grp, plasterBuckets, plasterMat, true, true);
    addBatched(grp, stoneBuckets, stoneMat, false, true);
    addBatched(grp, slateBuckets, slateMat, false, true);
    addBatched(grp, glassBuckets, glassMat, false, false);
    addBatched(grp, woodBuckets, woodMat, false, false);
    addBatched(grp, ironBuckets, ironMat, false, false);
    addBatched(grp, brassBuckets, brassMat, false, false);
    addBatched(grp, curtainBuckets, curtainMat, false, false);
    addBatched(grp, glowBuckets, glowMat, false, false);

    // Concealed Rooftop Solar Array
    const solarMesh = new THREE.Mesh(unitBox, solarMat);
    const sp3 = M.isoVecToThree({ x: hb.cx + 1.5, y: hb.cy + 4.5, z: 8.55 });
    solarMesh.scale.set(3.2, 0.08, 4.4);
    solarMesh.position.set(sp3.x, sp3.y, sp3.z);
    solarMesh.rotation.z = 0.22;
    detailGrp.add(solarMesh);

    // 5. Realistic Instanced Palm Trees (GLB InstancedMesh = 2 draw calls total, zero perf impact)
    const palmSpots = [
      [-98, -20, 1.15], [-76, -21, 1.08], [-52, -21, 1.18], [-36, -19, 1.05],
      [-36, 12, 1.12], [-36, 23, 1.22], [-66, 24, 1.14], [-98, 24, 1.20],
      [-22, -13, 1.04], [-22, 13, 1.06],
    ];
    if (THREE.GLTFLoader) {
      new THREE.GLTFLoader().load("assets/env/residence_palm.glb", (gltf) => {
        const root = gltf.scene;
        root.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(root);
        const baseScale = 6.8 / Math.max(0.1, box.max.y - box.min.y);
        const baseY = -box.min.y * baseScale;
        const mList = [];
        root.traverse((o) => { if (o.isMesh && o.geometry) mList.push(o); });
        for (const src of mList) {
          const g = src.geometry.clone();
          g.applyMatrix4(src.matrixWorld);
          const srcMat = src.material;
          let mat = srcMat;
          if (srcMat && srcMat.isMeshPhysicalMaterial) {
            mat = new THREE.MeshStandardMaterial({
              color: srcMat.color ? srcMat.color.clone() : 0xffffff,
              map: srcMat.map || null,
              normalMap: srcMat.normalMap || null,
              roughnessMap: srcMat.roughnessMap || null,
              alphaMap: srcMat.alphaMap || null,
              roughness: srcMat.roughness !== undefined ? srcMat.roughness : 0.86,
              metalness: srcMat.metalness !== undefined ? srcMat.metalness : 0.0,
              alphaTest: srcMat.transparent ? 0.42 : (srcMat.alphaTest || 0),
              transparent: false,
              depthWrite: true,
              side: THREE.DoubleSide,
            });
            srcMat.dispose();
          } else if (mat && mat.transparent) {
            mat.alphaTest = 0.42;
            mat.transparent = false;
            mat.depthWrite = true;
            mat.side = THREE.DoubleSide;
          }
          const im = new THREE.InstancedMesh(g, mat, palmSpots.length);
          im.castShadow = false;
          im.receiveShadow = false;
          for (let i = 0; i < palmSpots.length; i++) {
            const [px, py, sc] = palmSpots[i];
            const p3 = M.isoVecToThree({ x: px, y: py, z: 0 });
            const s = baseScale * sc;
            dummy.position.set(p3.x, baseY * sc, p3.z);
            dummy.rotation.set(0.02 * ((i % 3) - 1), i * 1.1, 0);
            dummy.scale.set(s, s, s);
            dummy.updateMatrix();
            im.setMatrixAt(i, dummy.matrix);
          }
          im.instanceMatrix.needsUpdate = true;
          grp.add(im);
          reg.vegInstancedMeshes.push({ mesh: im, baseCount: palmSpots.length });
          reg.detailGroups.push({
            group: im,
            center3: M.isoVecToThree({ x: -60, y: 0, z: 0 }),
            baseDist: 320,
          });
        }
      });
    }

    // Multi-cluster Organic Ornamental Shrubs & Hedges (replaces plain spheres)
    const shrubClusterEntries = [];
    for (const [ox, oy, oz, sc] of [
      [0, 0, 0, 0.42], [0.28, 0.16, 0.12, 0.34], [-0.26, 0.14, -0.14, 0.36], [0.06, 0.24, -0.22, 0.32],
    ]) {
      dummy.position.set(ox, oz + 0.35, oy);
      dummy.rotation.set(ox, oy, 0);
      dummy.scale.set(sc * 1.2, sc * 0.85, sc * 1.2);
      dummy.updateMatrix();
      shrubClusterEntries.push({ geo: unitBox, matrix: dummy.matrix.clone() });
    }
    const shrubGeo = mergeEntries(shrubClusterEntries, false);
    const bushSpots = [
      [-34, -8.5, 1.1], [-34, -12.0, 0.95], [-34, 8.5, 1.1], [-34, 12.0, 0.95],
      [-46, -16.8, 1.05], [-58, -16.8, 1.15], [-70, -16.8, 1.0], [-82, -16.8, 1.1],
      [-68, 8.2, 1.0], [-58, 8.2, 1.1], [-48, 8.2, 0.95], [-75, 1.5, 0.9], [-96, 1.5, 0.9],
    ];
    const bushInst = new THREE.InstancedMesh(shrubGeo, new THREE.MeshStandardMaterial({ color: 0x266c2b, roughness: 0.86 }), bushSpots.length);
    for (let i = 0; i < bushSpots.length; i++) {
      const [bx, by, sc] = bushSpots[i];
      const p3 = M.isoVecToThree({ x: bx, y: by, z: 0.05 });
      dummy.position.set(p3.x, p3.y, p3.z); dummy.rotation.set(0, i * 0.9, 0); dummy.scale.set(sc, sc, sc); dummy.updateMatrix();
      bushInst.setMatrixAt(i, dummy.matrix);
    }
    grp.add(bushInst);

    // Modern Garden Bollard Lights (Instanced) along Driveway & Lawn Edges
    const bollardSpots = [
      [-36, -6.2], [-48, -6.2], [-60, -6.2], [-72, -6.2],
      [-36, 6.2], [-48, 6.2], [-60, 6.2], [-72, 6.2],
      [-26, -5.8], [-16, -5.8], [-26, 5.8], [-16, 5.8],
    ];
    const bPost = new THREE.InstancedMesh(unitBox, slateMat, bollardSpots.length);
    const bCap = new THREE.InstancedMesh(unitBox, glowMat, bollardSpots.length);
    for (let i = 0; i < bollardSpots.length; i++) {
      const p3 = M.isoVecToThree({ x: bollardSpots[i][0], y: bollardSpots[i][1], z: 0.35 });
      dummy.position.set(p3.x, p3.y, p3.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(0.14, 0.70, 0.14); dummy.updateMatrix();
      bPost.setMatrixAt(i, dummy.matrix);
      dummy.position.set(p3.x, p3.y + 0.38, p3.z); dummy.scale.set(0.15, 0.10, 0.15); dummy.updateMatrix();
      bCap.setMatrixAt(i, dummy.matrix);
    }
    detailGrp.add(bPost, bCap);
  }

  // ==================== 2. KM 25 UNDERPASS/RAMPS & KM 50 SERVICE INTERCHANGE ====================
  function buildInterchangeRoads(scene, darkAsphaltTex, reg) {
    const segs = ApexSim.Track.ROAD_SEGMENTS.filter((s) => s.id !== "house_driveway");
    const identityMat = new THREE.Matrix4();
    const km25List = [];
    const km50List = [];

    for (const seg of segs) {
      const dx = seg.bx - seg.ax;
      const dy = seg.by - seg.ay;
      const len = Math.hypot(dx, dy);
      const steps = Math.max(4, Math.ceil(len / 8));
      const latStops = [-seg.halfW - seg.shoulderW, -seg.halfW, 0, seg.halfW, seg.halfW + seg.shoulderW];
      const rowW = latStops.length;
      const pos = [], col = [], uvs = [], idx = [];
      const nx = -dy / len, ny = dx / len;

      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const cx = M.lerp(seg.ax, seg.bx, t);
        const cy = M.lerp(seg.ay, seg.by, t);
        for (let j = 0; j < rowW; j++) {
          const lat = latStops[j];
          const ix = cx + nx * lat;
          const iy = cy + ny * lat;
          const p3 = M.isoVecToThree({ x: ix, y: iy, z: 0.02 });
          pos.push(p3.x, p3.y, p3.z);
          uvs.push((t * len) * 0.18, lat * 0.18);
          const isShoulder = j === 0 || j === rowW - 1;
          if (isShoulder) col.push(0.52, 0.48, 0.41);
          else col.push(0.41, 0.43, 0.47);
        }
      }
      for (let i = 0; i < steps; i++) {
        for (let j = 0; j < rowW - 1; j++) {
          const a = i * rowW + j, b = (i + 1) * rowW + j, c = (i + 1) * rowW + j + 1, d = i * rowW + j + 1;
          idx.push(a, b, d, b, c, d);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
      geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      (seg.id.startsWith("exp_km25") ? km25List : km50List).push({ geo, matrix: identityMat });
    }

    const matDark = new THREE.MeshStandardMaterial({ map: darkAsphaltTex, vertexColors: true, roughness: 0.86, metalness: 0.02 });
    for (const [list, sRef] of [[km25List, 25000], [km50List, 50000]]) {
      if (!list.length) continue;
      const g = new THREE.Group();
      const mesh = new THREE.Mesh(mergeEntries(list, true), matDark);
      mesh.receiveShadow = true;
      g.add(mesh);
      scene.add(g);
      reg.distanceZones.push({ group: g, center3: M.isoVecToThree(ApexSim.Track.getPointAtS(sRef)), radius: 520 });
    }
  }

  // ==================== 3. STREAMING 55.04 KM 8-LANE EXPRESSWAY BUILDER ====================
  function createExpresswayStreamer(scene, darkAsphaltTex, asphaltTex, plasterTex, reg) {
    const T = ApexSim.Track;
    const totalLen = T.EXPRESSWAY_LENGTH_M;
    const CHUNK_LEN = 500;
    const numChunks = Math.ceil(totalLen / CHUNK_LEN);

    const rootGrp = new THREE.Group();
    scene.add(rootGrp);

    // Shared GPU Materials & Unit Geometries (zero per-chunk shader churn!)
    const expMat = new THREE.MeshStandardMaterial({ map: darkAsphaltTex, vertexColors: true, roughness: 0.72, metalness: 0.08 });
    const shoulderMat = new THREE.MeshLambertMaterial({ map: reg.shoulderTex || null, vertexColors: true });
    const turnMat = new THREE.MeshLambertMaterial({ map: darkAsphaltTex, color: 0x6e737c });
    const skirtMat = new THREE.MeshLambertMaterial({ map: reg.terrainTex || null, vertexColors: true });

    const dashGeo = new THREE.BoxGeometry(0.18, 0.025, 3.2);
    const dashMat = new THREE.MeshBasicMaterial({ color: 0xe8edf2 });
    const lineWhiteGeo = new THREE.BoxGeometry(0.18, 0.022, 1.03);
    const lineYellowGeo = new THREE.BoxGeometry(0.16, 0.022, 1.03);
    const lineYellowMat = new THREE.MeshBasicMaterial({ color: 0xeab308 });
    const studGeo = new THREE.BoxGeometry(0.14, 0.03, 0.14);
    const studMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 1.1 });

    const medianCurbGeo = new THREE.BoxGeometry(3.60, 0.24, 1.03);
    const medianCurbMat = new THREE.MeshLambertMaterial({ color: 0x4b5c43 });
    const medianWallGeo = new THREE.BoxGeometry(0.42, 0.78, 1.03);
    const medianWallMat = new THREE.MeshLambertMaterial({ map: plasterTex, color: 0xcbd5e1 });

    const barrierGeo = new THREE.BoxGeometry(0.18, 0.38, 1.03);
    const barrierMat = new THREE.MeshStandardMaterial({ color: 0xc4ccd6, metalness: 0.56, roughness: 0.40 });
    const barrierPostGeo = new THREE.BoxGeometry(0.12, 0.88, 0.14);
    const barrierPostMat = new THREE.MeshStandardMaterial({ color: 0x525b66, metalness: 0.58, roughness: 0.40 });
    const barrierRefGeo = new THREE.BoxGeometry(0.22, 0.09, 0.16);
    const barrierRefMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.48, roughness: 0.35 });
    const delineatorGeo = mergeEntries([
      { geo: new THREE.BoxGeometry(0.10, 0.92, 0.06), matrix: new THREE.Matrix4().makeTranslation(0, 0.46, 0) },
      { geo: new THREE.BoxGeometry(0.105, 0.16, 0.07), matrix: new THREE.Matrix4().makeTranslation(0, 0.80, 0) },
    ], true);
    // Color upper reflector cap red and post white via vertex colors
    if (delineatorGeo.attributes.color && delineatorGeo.attributes.position) {
      const dp = delineatorGeo.attributes.position;
      const dc = delineatorGeo.attributes.color;
      for (let vi = 0; vi < dp.count; vi++) {
        if (dp.getY(vi) > 0.71) { dc.setXYZ(vi, 0.92, 0.22, 0.22); }
        else { dc.setXYZ(vi, 0.88, 0.91, 0.94); }
      }
      dc.needsUpdate = true;
    }
    const delineatorMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42 });

    const shrubGeo = new THREE.IcosahedronGeometry(0.62, 0);
    const shrubMat = new THREE.MeshLambertMaterial({ map: reg.foliageTex || null, color: 0xdde8d2 });
    const poleMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.68, roughness: 0.32 });
    const poleGeo = new THREE.CylinderGeometry(0.11, 0.16, 8.5, 6);
    const armGeo = new THREE.BoxGeometry(4.6, 0.14, 0.16);
    const fencePostGeo = new THREE.BoxGeometry(0.12, 1.45, 0.12);
    const fenceRailGeo = new THREE.BoxGeometry(0.06, 0.08, 12.0);
    const fenceMat = new THREE.MeshLambertMaterial({ color: 0x64748b });
    const treeTrunkGeo = mergeEntries([
      { geo: new THREE.CylinderGeometry(0.19, 0.38, 3.2, 6), matrix: new THREE.Matrix4().makeTranslation(0, 0, 0) },
      { geo: new THREE.CylinderGeometry(0.08, 0.15, 1.6, 5), matrix: new THREE.Matrix4().makeTranslation(-0.42, 1.45, 0.15).multiply(new THREE.Matrix4().makeRotationZ(0.48)) },
      { geo: new THREE.CylinderGeometry(0.08, 0.14, 1.5, 5), matrix: new THREE.Matrix4().makeTranslation(0.38, 1.38, -0.22).multiply(new THREE.Matrix4().makeRotationZ(-0.44)) },
    ], false);
    const treeTrunkMat = new THREE.MeshLambertMaterial({ map: reg.barkTex || null, color: 0x8b735b });
    const treeCrownGeo = mergeEntries([
      { geo: new THREE.IcosahedronGeometry(2.15, 0), matrix: new THREE.Matrix4().makeTranslation(0, 0.45, 0) },
      { geo: new THREE.IcosahedronGeometry(1.70, 0), matrix: new THREE.Matrix4().makeTranslation(-1.25, -0.20, 0.60) },
      { geo: new THREE.IcosahedronGeometry(1.60, 0), matrix: new THREE.Matrix4().makeTranslation(1.15, -0.15, -0.65) },
      { geo: new THREE.IcosahedronGeometry(1.40, 0), matrix: new THREE.Matrix4().makeTranslation(0.55, 0.25, 1.15) },
      { geo: new THREE.IcosahedronGeometry(1.35, 0), matrix: new THREE.Matrix4().makeTranslation(-0.65, 0.15, -1.05) },
    ], false);
    // Natural Indian Neem/Kikar canopy silhouette (fuller, layered crown)
    const acaciaCrownGeo = mergeEntries([
      { geo: new THREE.IcosahedronGeometry(2.3, 0), matrix: new THREE.Matrix4().makeTranslation(0, 0.35, 0).multiply(new THREE.Matrix4().makeScale(1.22, 0.68, 1.18)) },
      { geo: new THREE.IcosahedronGeometry(1.75, 0), matrix: new THREE.Matrix4().makeTranslation(-1.35, -0.1, 0.65).multiply(new THREE.Matrix4().makeScale(1.15, 0.62, 1.12)) },
      { geo: new THREE.IcosahedronGeometry(1.65, 0), matrix: new THREE.Matrix4().makeTranslation(1.25, -0.05, -0.55).multiply(new THREE.Matrix4().makeScale(1.12, 0.62, 1.10)) },
    ], false);
    const treeCrownMat = new THREE.MeshLambertMaterial({ map: reg.foliageTex || null, color: 0xdde8d2 });
    const pylonBodyGeo = new THREE.CylinderGeometry(0.35, 1.6, 26, 4);
    const pylonArmGeo = new THREE.BoxGeometry(10.5, 0.45, 0.6);
    const pylonMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.65, roughness: 0.42 });

    const islandMat = new THREE.MeshLambertMaterial({ color: 0xcbd5e1 });
    const boothGlassMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.18, metalness: 0.65 });
    const boothWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.55 });
    const boothDarkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.50, metalness: 0.45 });
    const canopyGreenMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.48 });
    const canopyOrangeMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.45, metalness: 0.25 });
    const canopyRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.42 });
    const bollardYellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 });
    const armBarMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x7f1d1d, emissiveIntensity: 0.4, roughness: 0.4 });
    const fastagMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
    const manualMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    const cableMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.8, roughness: 0.25 });
    const concreteDeckMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.8 });

    // --- LEFT-SIDE COMMERCIAL BUILDINGS & HIGHWAY INFRASTRUCTURE ---
    const commConcreteMat = new THREE.MeshStandardMaterial({ color: 0xd6d3cd, roughness: 0.88 });
    const commAsphaltMat = new THREE.MeshStandardMaterial({ color: 0x33373d, roughness: 0.92 });
    const commGlassMat = new THREE.MeshStandardMaterial({ color: 0x1e3a4c, roughness: 0.16, metalness: 0.45, emissive: 0x1a3040, emissiveIntensity: 0.28 });
    const commDarkMetalMat = new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.45, metalness: 0.65 });
    const commWallMat = new THREE.MeshStandardMaterial({ color: 0xb8b2a6, roughness: 0.9 });
    const commWarmInteriorMat = new THREE.MeshStandardMaterial({ color: 0xffe4b5, roughness: 0.5, emissive: 0xffb347, emissiveIntensity: 0.42 });
    const commEvGreenMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.4, metalness: 0.2, emissive: 0x15803d, emissiveIntensity: 0.25 });

    const poleConcreteMat = new THREE.MeshStandardMaterial({ color: 0xa1a1aa, roughness: 0.88 });
    const poleCrossArmMat = new THREE.MeshStandardMaterial({ color: 0x52525b, roughness: 0.5, metalness: 0.7 });
    const poleWireMat = new THREE.MeshBasicMaterial({ color: 0x18181b });
    const poleColGeo = new THREE.CylinderGeometry(0.11, 0.15, 7.2, 4);
    poleColGeo.translate(0, 3.6, 0);
    const poleArmGeo = new THREE.BoxGeometry(0.1, 0.1, 1.5);
    const poleWireGeo = new THREE.BoxGeometry(0.03, 0.03, 75);

    function makeBrandTex(title, sub, bgHex, fgHex, accentHex, badgeTxt) {
      const c = document.createElement("canvas");
      c.width = 512; c.height = 192;
      const ctx = c.getContext("2d");
      ctx.fillStyle = bgHex;
      ctx.fillRect(0, 0, 512, 192);
      ctx.fillStyle = accentHex;
      ctx.fillRect(0, 0, 512, 18);
      ctx.fillRect(0, 174, 512, 18);
      if (badgeTxt) {
        ctx.fillStyle = accentHex;
        ctx.fillRect(22, 40, 96, 112);
        ctx.fillStyle = bgHex;
        ctx.font = "900 54px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(badgeTxt, 70, 98);
      }
      ctx.fillStyle = fgHex;
      ctx.textAlign = badgeTxt ? "left" : "center";
      ctx.textBaseline = "middle";
      const tx = badgeTxt ? 138 : 256;
      ctx.font = "900 52px sans-serif";
      ctx.fillText(title, tx, sub ? 78 : 96, badgeTxt ? 350 : 472);
      if (sub) {
        ctx.font = "700 24px sans-serif";
        ctx.fillStyle = accentHex;
        ctx.fillText(sub, tx, 134, badgeTxt ? 350 : 472);
      }
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      return tex;
    }

    const brandCatalog = {
      mcdonalds: { kind: "restaurant", body: 0x3b261d, accent: 0xda291c, trim: 0xffc72c, w: 18, d: 13, h: 5.2, tex: makeBrandTex("McDonald's", "DRIVE-THRU • McCAFE", "#da291c", "#ffffff", "#ffc72c", "M") },
      burgerking: { kind: "restaurant", body: 0x5c3a21, accent: 0xd62300, trim: 0xff8732, w: 17, d: 12, h: 5.0, tex: makeBrandTex("BURGER KING", "HOME OF THE WHOPPER", "#502314", "#f5ebdc", "#ff8732", "BK") },
      kfc: { kind: "restaurant", body: 0xf4f4f5, accent: 0xe4002b, trim: 0x18181b, w: 17, d: 12, h: 5.1, tex: makeBrandTex("KFC", "FINGER LICKIN' GOOD", "#e4002b", "#ffffff", "#18181b", "KFC") },
      dominos: { kind: "restaurant", body: 0xe5e7eb, accent: 0x006491, trim: 0xe31837, w: 15, d: 11, h: 4.6, tex: makeBrandTex("Domino's", "PIZZA • TAKEAWAY", "#006491", "#ffffff", "#e31837", "D") },
      subway: { kind: "restaurant", body: 0x1f2937, accent: 0x008c15, trim: 0xffc600, w: 14, d: 10, h: 4.4, tex: makeBrandTex("SUBWAY", "EAT FRESH", "#008c15", "#ffffff", "#ffc600", "S") },
      dhaba: { kind: "dhaba", body: 0xd97706, accent: 0xb91c1c, trim: 0xfef3c7, w: 22, d: 14, h: 4.5, tex: makeBrandTex("SHER-E-PUNJAB DHABA", "24x7 TANDOOR • CHAI • PARATHA", "#9a3412", "#fef3c7", "#f59e0b", "") },
      indianoil: { kind: "fuel", canopy: 0xf37021, fascia: 0x00338d, pillar: 0xf8fafc, w: 24, d: 16, ev: true, tex: makeBrandTex("IndianOil", "XP95 • DIESEL • EV", "#00338d", "#ffffff", "#f37021", "IO") },
      bpcl: { kind: "fuel", canopy: 0x00529b, fascia: 0xffd100, pillar: 0xf8fafc, w: 24, d: 16, ev: true, tex: makeBrandTex("Bharat Petroleum", "PURE FOR SURE • SPEED", "#00529b", "#ffffff", "#ffd100", "BP") },
      hpcl: { kind: "fuel", canopy: 0x002f6c, fascia: 0xe31837, pillar: 0xf8fafc, w: 24, d: 16, ev: false, tex: makeBrandTex("HP", "HP PETROL • POWER", "#002f6c", "#ffffff", "#e31837", "HP") },
      jiobp: { kind: "fuel", canopy: 0x008542, fascia: 0xffd100, pillar: 0xf1f5f9, w: 25, d: 17, ev: true, tex: makeBrandTex("Jio-bp", "ACTIVE FUEL • PULSE EV", "#008542", "#ffffff", "#ffd100", "Jio") },
      reliance: { kind: "fuel", canopy: 0x0f4c81, fascia: 0xd92b2b, pillar: 0xf8fafc, w: 24, d: 16, ev: false, tex: makeBrandTex("Reliance", "PETROLEUM • HIGHWAY", "#0f4c81", "#ffffff", "#d92b2b", "R") },
      cng: { kind: "fuel", canopy: 0x15803d, fascia: 0x86efac, pillar: 0xf1f5f9, w: 20, d: 14, ev: false, tex: makeBrandTex("IGL CNG", "GREEN FUEL STATION", "#14532d", "#ffffff", "#4ade80", "CNG") },
      jio: { kind: "retail", body: 0xf1f5f9, accent: 0x1d4ed8, trim: 0xef4444, w: 14, d: 10, h: 4.5, tex: makeBrandTex("JioDigitalLife", "SMARTPHONES • FIBER", "#1e3a8a", "#ffffff", "#ef4444", "Jio") },
      reliancesmart: { kind: "retail", body: 0xe2e8f0, accent: 0xb91c1c, trim: 0x1e3a8a, w: 22, d: 15, h: 5.6, tex: makeBrandTex("Reliance SMART", "SUPERMARKET • FOOD", "#b91c1c", "#ffffff", "#fbbf24", "R") },
      tyre: { kind: "service", body: 0x475569, accent: 0xeab308, trim: 0x18181b, w: 18, d: 12, h: 5.0, tex: makeBrandTex("MRF TYRES & SERVICE", "ALIGNMENT • PUNCTURE • OIL", "#18181b", "#facc15", "#dc2626", "MRF") },
      motel: { kind: "motel", body: 0xe7e5e4, accent: 0x0f766e, trim: 0x78350f, w: 24, d: 14, h: 7.4, tex: makeBrandTex("HIGHWAY INN MOTEL", "AC ROOMS • FAMILY DINING", "#0f766e", "#ffffff", "#fbbf24", "") },
      agri: { kind: "warehouse", body: 0x9ca3af, accent: 0x166534, trim: 0x4b5563, w: 26, d: 16, h: 6.8, tex: makeBrandTex("KISAN AGRO WAREHOUSE", "GRAIN STORAGE • LOGISTICS", "#166534", "#ffffff", "#a3e635", "") },
      truckrest: { kind: "truckrest", body: 0x78716c, accent: 0x0369a1, trim: 0xfbbf24, w: 28, d: 18, h: 4.4, tex: makeBrandTex("UP EXPRESSWAY TRUCK PLAZA", "PARKING • TEA • BATH", "#0369a1", "#ffffff", "#fbbf24", "") },
      haldiram: { kind: "restaurant", body: 0xfef3c7, accent: 0xb91c1c, trim: 0xd97706, w: 20, d: 13, h: 5.4, tex: makeBrandTex("Haldiram's", "INDIAN SWEETS • THALI • SNACKS", "#b91c1c", "#ffffff", "#fbbf24", "H") },
      bikanervala: { kind: "restaurant", body: 0xfde68a, accent: 0x991b1b, trim: 0x78350f, w: 20, d: 13, h: 5.2, tex: makeBrandTex("BIKANERVALA", "PURE VEG • CHOLE BHATURE", "#991b1b", "#fef3c7", "#f59e0b", "BV") },
      chaayos: { kind: "restaurant", body: 0xe7e5e4, accent: 0x15803d, trim: 0x78350f, w: 14, d: 10, h: 4.5, tex: makeBrandTex("CHAAYOS", "KULHAD CHAI • BUN MASKA", "#15803d", "#ffffff", "#fbbf24", "C") },
      tatamotors: { kind: "retail", body: 0xe2e8f0, accent: 0x1d4ed8, trim: 0x0f172a, w: 24, d: 15, h: 6.2, tex: makeBrandTex("TATA MOTORS", "SAFARI • HARRIER • SERVICE", "#1e3a8a", "#ffffff", "#38bdf8", "T") },
      mahindra: { kind: "retail", body: 0xf1f5f9, accent: 0xb91c1c, trim: 0x18181b, w: 24, d: 15, h: 6.2, tex: makeBrandTex("MAHINDRA", "SCORPIO • THAR • SERVICE", "#991b1b", "#ffffff", "#e2e8f0", "M") },
      apollo: { kind: "retail", body: 0xf8fafc, accent: 0x0f766e, trim: 0x0369a1, w: 15, d: 10, h: 4.6, tex: makeBrandTex("Apollo Pharmacy", "24x7 MEDICINES • FIRST AID", "#0f766e", "#ffffff", "#fbbf24", "+") },
      amul: { kind: "retail", body: 0xfef2f2, accent: 0xdc2626, trim: 0x1d4ed8, w: 14, d: 10, h: 4.4, tex: makeBrandTex("Amul Parlour", "ICE CREAM • LASSI • MILK", "#dc2626", "#ffffff", "#fef08a", "A") },
      dmart: { kind: "retail", body: 0xf1f5f9, accent: 0x15803d, trim: 0x1e40af, w: 24, d: 16, h: 6.0, tex: makeBrandTex("DMart", "DAILY NEEDS • SUPERMARKET", "#15803d", "#ffffff", "#fbbf24", "D") },
    };

    const brandMatCache = {};
    function getBrandMats(id) {
      if (brandMatCache[id]) return brandMatCache[id];
      const spec = brandCatalog[id];
      const signMat = new THREE.MeshStandardMaterial({
        map: spec.tex,
        roughness: 0.35,
        metalness: 0.1,
        emissiveMap: spec.tex,
        emissive: 0xffffff,
        emissiveIntensity: 0.36,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2
      });
      const res = { signMat };
      if (spec.kind === "fuel") {
        res.canopyMat = new THREE.MeshStandardMaterial({ color: spec.canopy, roughness: 0.4, metalness: 0.25 });
        res.fasciaMat = new THREE.MeshStandardMaterial({ color: spec.fascia, roughness: 0.38, metalness: 0.2 });
        res.pillarMat = new THREE.MeshStandardMaterial({ color: spec.pillar, roughness: 0.5, metalness: 0.15 });
      } else {
        res.bodyMat = new THREE.MeshStandardMaterial({ color: spec.body, roughness: 0.78 });
        res.accentMat = new THREE.MeshStandardMaterial({ color: spec.accent, roughness: 0.45, metalness: 0.18 });
        res.trimMat = new THREE.MeshStandardMaterial({ color: spec.trim, roughness: 0.55, metalness: 0.25 });
      }
      brandMatCache[id] = res;
      return res;
    }

    const LEFT_COMMERCIAL_PLOTS = T.LEFT_COMMERCIAL_PLOTS;
    const isLeftCommercialOpen = T.isLeftCommercialOpen;

    function buildLeftCommercialPlot(grp, disposables, plot, sp, prof, gz) {
      const spec = brandCatalog[plot.id];
      const mats = getBrandMats(plot.id);
      if (!spec || !mats) return;

      const lat = prof.leftShoulder + plot.latOff;
      const gx = sp.x + sp.nx * lat;
      const gy = sp.y + sp.ny * lat;
      const center3 = M.isoVecToThree({ x: gx, y: gy, z: gz });

      const root = new THREE.Group();
      root.position.copy(center3);
      // Local +Z faces highway (toward -sp.nx, -sp.ny); +X runs along +s
      const fwd3 = new THREE.Vector3(-sp.ty, 0, -sp.tx).normalize();
      const toRoad3 = new THREE.Vector3(sp.ny, 0, sp.nx).normalize();
      const rotM = new THREE.Matrix4().makeBasis(fwd3, new THREE.Vector3(0, 1, 0), toRoad3);
      root.quaternion.setFromRotationMatrix(rotM);

      const uBox = getSharedUnitBox();
      const buckets = new Map();
      const pushBox = (mat, sx, sy, sz, px, py, pz) => {
        let arr = buckets.get(mat);
        if (!arr) { arr = []; buckets.set(mat, arr); }
        const m = new THREE.Matrix4().compose(
          new THREE.Vector3(px, py, pz),
          new THREE.Quaternion(),
          new THREE.Vector3(sx, sy, sz)
        );
        arr.push({ geo: uBox, matrix: m });
      };

      const pw = spec.w + 28;
      const roadReach = Math.max(12, lat - (prof.leftRoad + 0.15));
      const backZ = -(spec.d * 0.5 + 4.5);
      const apronDepth = roadReach - backZ;
      const apronCenterZ = (roadReach + backZ) * 0.5;
      // Solid sub-base + paved forecourt flush-connected to expressway edge (extends -0.75m deep so zero hollow gaps on sides)
      pushBox(commAsphaltMat, pw, 0.84, apronDepth, 0, -0.34, apronCenterZ);
      // Raised concrete kerbs & developed side shoulders along both sides of the connecting road
      pushBox(commConcreteMat, 0.65, 0.92, apronDepth, -pw * 0.5 + 0.32, -0.32, apronCenterZ);
      pushBox(commConcreteMat, 0.65, 0.92, apronDepth, pw * 0.5 - 0.32, -0.32, apronCenterZ);
      // Subtle parking bay sidewalk & concrete apron in front of building
      pushBox(commConcreteMat, pw - 2, 0.24, 2.6, 0, 0.08, spec.d * 0.5 - 0.3);
      // White painted entry/exit lane dividers on connector road (cleanly above asphalt top +0.08)
      pushBox(commConcreteMat, 0.22, 0.04, Math.max(4, roadReach - spec.d * 0.5 - 1.5), 0, 0.11, (roadReach + spec.d * 0.5 + 1.5) * 0.5);
      // Low perimeter boundary wall on back & rear sides only (front completely open to expressway)
      pushBox(commWallMat, pw, 1.35, 0.4, 0, 0.66, backZ);
      pushBox(commWallMat, 0.4, 1.35, spec.d + 6, -pw * 0.5 + 0.2, 0.66, backZ + (spec.d + 6) * 0.5);
      pushBox(commWallMat, 0.4, 1.35, spec.d + 6, pw * 0.5 - 0.2, 0.66, backZ + (spec.d + 6) * 0.5);

      if (spec.kind === "fuel") {
        // Canopy + fascia + 4 columns (non-overlapping vertical/depth separation to prevent Z-fighting)
        const cw = spec.w * 0.78, cd = spec.d * 0.62, ch = 5.6;
        pushBox(mats.canopyMat, cw, 0.60, cd, 0, ch, 2.2);
        pushBox(mats.fasciaMat, cw + 0.3, 0.52, cd + 0.3, 0, ch + 0.58, 2.2);
        for (const cx of [-cw * 0.36, cw * 0.36]) {
          for (const cz of [2.2 - cd * 0.32, 2.2 + cd * 0.32]) {
            pushBox(mats.pillarMat, 0.55, ch, 0.55, cx, ch * 0.5, cz);
          }
        }
        // Fuel islands & dispensers
        for (const ix of [-cw * 0.24, 0, cw * 0.24]) {
          pushBox(commConcreteMat, 2.2, 0.22, 4.4, ix, 0.18, 2.2);
          pushBox(mats.fasciaMat, 0.95, 1.85, 0.65, ix, 1.12, 1.2);
          pushBox(mats.canopyMat, 0.95, 1.85, 0.65, ix, 1.12, 3.2);
        }
        // Convenience store at back
        pushBox(commConcreteMat, 11.5, 4.0, 6.2, -3.5, 2.0, -spec.d * 0.5 - 0.8);
        pushBox(commGlassMat, 7.6, 2.7, 0.22, -3.5, 1.45, -spec.d * 0.5 + 2.46);
        pushBox(mats.canopyMat, 11.9, 0.45, 6.6, -3.5, 4.25, -spec.d * 0.5 - 0.8);
        // Tall price totem near open forecourt entrance
        pushBox(commDarkMetalMat, 0.45, 7.2, 0.45, pw * 0.38, 3.6, spec.d * 0.5 + 3.5);
        pushBox(mats.fasciaMat, 2.6, 3.6, 0.45, pw * 0.38, 5.4, spec.d * 0.5 + 3.5);
        // Optional EV fast chargers
        if (spec.ev) {
          pushBox(commEvGreenMat, 0.85, 1.9, 0.6, cw * 0.52, 0.95, -1.5);
          pushBox(commEvGreenMat, 0.85, 1.9, 0.6, cw * 0.52 + 1.8, 0.95, -1.5);
        }
      } else {
        // Main commercial building (separated layers to eliminate Z-fighting at long distances)
        const bw = spec.w, bd = spec.d, bh = spec.h;
        pushBox(commConcreteMat, bw + 2.4, 0.25, bd + 2.2, 0, 0.14, -1.0);
        pushBox(mats.bodyMat, bw, bh, bd, 0, bh * 0.5 + 0.25, -1.4);
        pushBox(mats.accentMat, bw + 0.4, 0.7, bd + 0.4, 0, bh + 0.62, -1.4);
        pushBox(mats.trimMat, bw + 0.6, 0.25, 2.4, 0, 3.1, bd * 0.5 - 0.3);
        // Glass storefront + warm interior backing (zero overlap)
        pushBox(commWarmInteriorMat, bw * 0.68, 2.5, 0.28, 0, 1.55, bd * 0.5 - 1.68);
        pushBox(commGlassMat, bw * 0.7, 2.65, 0.14, 0, 1.6, bd * 0.5 - 1.24);
        // Roadside pylon sign
        pushBox(commDarkMetalMat, 0.35, 6.4, 0.35, -pw * 0.38, 3.2, spec.d * 0.5 + 3.0);
      }

      for (const [mat, list] of buckets.entries()) {
        const merged = mergeEntries(list, false);
        const mesh = new THREE.Mesh(merged, mat);
        mesh.receiveShadow = (mat === commAsphaltMat || mat === commConcreteMat);
        mesh.castShadow = false;
        root.add(mesh);
        disposables.push(merged);
      }

      // Branded fascia signboard facing highway (+Z, cleanly separated from fascia/accent)
      const signW = spec.kind === "fuel" ? 9.5 : Math.min(11.5, spec.w * 0.72);
      const signH = signW * 0.36;
      const signGeo = new THREE.PlaneGeometry(signW, signH);
      const signMesh = new THREE.Mesh(signGeo, mats.signMat);
      if (spec.kind === "fuel") {
        signMesh.position.set(0, 6.18, 2.2 + spec.d * 0.31 + 0.34);
      } else {
        signMesh.position.set(0, spec.h + 0.62, spec.d * 0.5 - 1.02);
      }
      root.add(signMesh);
      disposables.push(signGeo);

      grp.add(root);
    }

    const arrCan = document.createElement("canvas");
    arrCan.width = 64; arrCan.height = 128;
    const actx = arrCan.getContext("2d");
    actx.fillStyle = "#f8fafc";
    actx.beginPath();
    actx.moveTo(32, 6); actx.lineTo(58, 52); actx.lineTo(42, 52);
    actx.lineTo(42, 122); actx.lineTo(22, 122); actx.lineTo(22, 52); actx.lineTo(6, 52);
    actx.closePath(); actx.fill();
    const arrowGeo = new THREE.PlaneGeometry(1.05, 2.6);
    const arrowMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(arrCan), transparent: true, depthWrite: false });

    const signCache = new Map();
    function getCachedSignMat(title, sub, bg, fg) {
      const k = `${title}|${sub}|${bg}|${fg}`;
      let m = signCache.get(k);
      if (!m) {
        m = new THREE.MeshStandardMaterial({ map: makeSignTexture(title, sub, bg, fg), roughness: 0.5 });
        signCache.set(k, m);
      }
      return m;
    }

    function makeSignMesh(title, sub, bg, fg, w = 5.2, h = 1.65) {
      const g = new THREE.Group();
      if (!_sharedSignPoleGeo) {
        _sharedSignPoleGeo = new THREE.CylinderGeometry(0.08, 0.08, 4.2, 6);
        _sharedSignPoleMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.65, roughness: 0.4 });
      }
      const p1 = new THREE.Mesh(_sharedSignPoleGeo, _sharedSignPoleMat);
      p1.position.set(-w * 0.36, 2.1, 0);
      const p2 = new THREE.Mesh(_sharedSignPoleGeo, _sharedSignPoleMat);
      p2.position.set(w * 0.36, 2.1, 0);
      const board = new THREE.Mesh(getSharedUnitBox(), getCachedSignMat(title, sub, bg, fg));
      board.scale.set(w, h, 0.14);
      board.position.set(0, 3.6, 0);
      g.add(p1, p2, board);
      return g;
    }

    function makeGantryMesh(s, title, sub, bg, widthSpan = 34.8) {
      const pt = T.getPointAtS(s);
      const p3 = M.isoVecToThree(pt);
      const gg = new THREE.Group();
      gg.position.set(p3.x, p3.y, p3.z);
      gg.rotation.y = pt.yaw;
      const half = widthSpan * 0.5;
      for (const lx of [-half, half]) {
        const leg = new THREE.Mesh(getSharedUnitBox(), poleMat);
        leg.scale.set(0.45, 7.6, 0.45);
        leg.position.set(lx, 3.8, 0);
        gg.add(leg);
      }
      const truss = new THREE.Mesh(getSharedUnitBox(), poleMat);
      truss.scale.set(widthSpan + 0.8, 0.5, 0.5);
      truss.position.set(0, 7.2, 0);
      const board = new THREE.Mesh(getSharedUnitBox(), getCachedSignMat(title, sub, bg, "#ffffff"));
      board.scale.set(17.5, 2.3, 0.20);
      board.position.set(0, 6.2, 0);
      gg.add(truss, board);
      return gg;
    }

    let _adBillboardShared = null;
    function getAdBillboardShared() {
      if (_adBillboardShared) return _adBillboardShared;
      const can = document.createElement("canvas");
      can.width = 2048;
      can.height = 820;
      const ctx = can.getContext("2d");

      const grad = ctx.createLinearGradient(0, 0, 2048, 820);
      grad.addColorStop(0, "#0a0f1d");
      grad.addColorStop(0.55, "#111b30");
      grad.addColorStop(1, "#0b1222");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 2048, 820);

      ctx.fillStyle = "rgba(255,255,255,0.03)";
      ctx.beginPath();
      ctx.moveTo(1180, 0);
      ctx.lineTo(1560, 0);
      ctx.lineTo(1120, 820);
      ctx.lineTo(740, 820);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 30;
      ctx.strokeRect(24, 24, 2000, 772);
      ctx.strokeStyle = "rgba(255,255,255,0.18)";
      ctx.lineWidth = 5;
      ctx.strokeRect(58, 58, 1932, 704);

      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(674, 92, 700, 74);
      ctx.fillStyle = "#0a0f1d";
      ctx.font = "800 38px -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("PRIME HIGHWAY SPACE", 1024, 130);

      ctx.shadowColor = "rgba(0,0,0,0.45)";
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 6;
      ctx.fillStyle = "#fde68a";
      ctx.font = "900 184px -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif";
      ctx.fillText("PLACE YOUR", 1024, 336);
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 202px -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif";
      ctx.fillText("AD HERE", 1024, 536);
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;

      ctx.fillStyle = "rgba(245,158,11,0.55)";
      ctx.fillRect(512, 646, 1024, 4);
      ctx.fillStyle = "#fde68a";
      ctx.font = "700 46px -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif";
      ctx.fillText("DM  @bharatsimulatorbyrao", 1024, 708);

      const tex = new THREE.CanvasTexture(can);
      if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;

      _adBillboardShared = {
        steelMat: new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.78, roughness: 0.34 }),
        steelDarkMat: new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.72, roughness: 0.42 }),
        baseMat: new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.9 }),
        frameMat: new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.62, roughness: 0.42 }),
        trimGoldMat: new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.45, roughness: 0.38 }),
        lampMat: new THREE.MeshBasicMaterial({ color: 0xfef9c3 }),
        faceMat: new THREE.MeshStandardMaterial({
          map: tex,
          emissive: 0xffffff,
          emissiveMap: tex,
          emissiveIntensity: 0.24,
          roughness: 0.52,
        }),
        faceGeo: new THREE.PlaneGeometry(24.0, 9.6),
      };
      return _adBillboardShared;
    }

    function makeHighwayAdBillboard(s) {
      const pt = T.getPointAtS(s);
      const prof = T.getExpresswayProfileAtS(s);
      // Player drives on the left carriageway (India LHT): positive normal offset places it
      // cleanly outside the player's outer left guardrail/shoulder.
      const leftOuter = Number.isFinite(prof.leftShoulder) ? prof.leftShoulder : prof.rightShoulder;
      const latOffset = leftOuter + 7.2;
      const p3 = M.isoVecToThree({
        x: pt.x + pt.nx * latOffset,
        y: pt.y + pt.ny * latOffset,
        z: pt.z,
      });

      const grp = new THREE.Group();
      grp.position.set(p3.x, p3.y, p3.z);
      // Angle the front face slightly further toward the highway and approaching traffic
      grp.rotation.y = pt.yaw + 0.24;

      const unitBox = getSharedUnitBox();
      const sh = getAdBillboardShared();
      const boardW = 24.0;
      const boardH = 9.6;
      const boardY = 10.6;

      // Twin heavy-duty highway pillars with stepped concrete plinth footings (stop cleanly under frame)
      for (const lx of [-7.6, 7.6]) {
        const plinth = new THREE.Mesh(unitBox, sh.baseMat);
        plinth.scale.set(2.4, 0.85, 2.4);
        plinth.position.set(lx, 0.425, 0);
        const collar = new THREE.Mesh(unitBox, sh.steelDarkMat);
        collar.scale.set(1.5, 0.35, 1.5);
        collar.position.set(lx, 1.0, 0);
        const pillar = new THREE.Mesh(unitBox, sh.steelMat);
        pillar.scale.set(0.95, 5.4, 0.95);
        pillar.position.set(lx, 2.7, 0);
        grp.add(plinth, collar, pillar);
      }

      // Sturdy beveled outer steel frame + subtle metallic gold trim lip
      const frame = new THREE.Mesh(unitBox, sh.frameMat);
      frame.scale.set(boardW + 1.0, boardH + 1.0, 0.56);
      frame.position.set(0, boardY, 0);
      grp.add(frame);

      const trimTop = new THREE.Mesh(unitBox, sh.trimGoldMat);
      trimTop.scale.set(boardW + 1.15, 0.24, 0.64);
      trimTop.position.set(0, boardY + boardH * 0.5 + 0.48, 0);
      const trimBot = new THREE.Mesh(unitBox, sh.trimGoldMat);
      trimBot.scale.set(boardW + 1.15, 0.24, 0.64);
      trimBot.position.set(0, boardY - boardH * 0.5 - 0.48, 0);
      grp.add(trimTop, trimBot);

      // Realistic maintenance catwalk ledge below the front face
      const catwalk = new THREE.Mesh(unitBox, sh.steelDarkMat);
      catwalk.scale.set(boardW + 0.4, 0.14, 0.85);
      catwalk.position.set(0, boardY - boardH * 0.5 - 0.62, 0.62);
      grp.add(catwalk);

      // 5 highway floodlight arms mounted along the top edge
      for (const lx of [-9.2, -4.6, 0.0, 4.6, 9.2]) {
        const arm = new THREE.Mesh(unitBox, sh.steelMat);
        arm.scale.set(0.16, 0.16, 1.9);
        arm.position.set(lx, boardY + boardH * 0.5 + 0.62, 0.92);
        const lamp = new THREE.Mesh(unitBox, sh.lampMat);
        lamp.scale.set(0.7, 0.18, 0.3);
        lamp.position.set(lx, boardY + boardH * 0.5 + 0.54, 1.82);
        grp.add(arm, lamp);
      }

      const boardFace = new THREE.Mesh(sh.faceGeo, sh.faceMat);
      boardFace.position.set(0, boardY, 0.30);
      const boardBack = new THREE.Mesh(sh.faceGeo, sh.faceMat);
      boardBack.position.set(0, boardY, -0.30);
      boardBack.rotation.y = Math.PI;
      grp.add(boardFace, boardBack);

      return grp;
    }

    let _hanumanLandmarkLoaded = false;
    function addHanumanJiLandmark(parentGrp) {
      if (_hanumanLandmarkLoaded || !THREE.GLTFLoader) return;
      _hanumanLandmarkLoaded = true;

      const sPos = 37500; // Exactly 500 m before Toll Plaza 2 (s = 38000 m)
      const pt = T.getPointAtS(sPos);
      const prof = T.getExpresswayProfileAtS(sPos);
      const leftOuter = Number.isFinite(prof.leftShoulder) ? prof.leftShoulder : prof.rightShoulder;
      const latOffset = leftOuter + 44.0; // Clear roadside setback on same side as billboards
      const p3 = M.isoVecToThree({
        x: pt.x + pt.nx * latOffset,
        y: pt.y + pt.ny * latOffset,
        z: pt.z,
      });

      const landmark = new THREE.Group();
      landmark.name = "hanuman_ji_landmark";
      landmark.position.set(p3.x, p3.y, p3.z);
      landmark.rotation.y = pt.yaw + 0.18; // Same roadside orientation convention as billboards, facing approaching traffic

      // Dignified stepped stone pedestal (scaled to 60%: 4.8 m tall total) cleanly grounded at y = 0
      const unitBox = getSharedUnitBox();
      const baseStoneMat = new THREE.MeshStandardMaterial({ color: 0x9c8c7e, roughness: 0.85, metalness: 0.05 });
      const midStoneMat = new THREE.MeshStandardMaterial({ color: 0xc98a12, roughness: 0.65, metalness: 0.20 });
      const topStoneMat = new THREE.MeshStandardMaterial({ color: 0xb92b2b, roughness: 0.72, metalness: 0.08 });

      const step1 = new THREE.Mesh(unitBox, baseStoneMat);
      step1.scale.set(39.6, 1.8, 26.4);
      step1.position.set(0, 0.9, 0);
      const step2 = new THREE.Mesh(unitBox, topStoneMat);
      step2.scale.set(34.8, 1.8, 22.8);
      step2.position.set(0, 2.7, 0);
      const step3 = new THREE.Mesh(unitBox, midStoneMat);
      step3.scale.set(31.2, 1.2, 20.4);
      step3.position.set(0, 4.2, 0);
      landmark.add(step1, step2, step3);
      parentGrp.add(landmark);

      // Load the actual downloaded Hanuman Ji GLB once — exactly 60% of 122 m = 73.2 m tall
      const targetHeightM = 122.0 * 0.6;
      const pedestalTopY = 8.0 * 0.6;

      const sstep = (e0, e1, x) => {
        const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0 || 1e-6)));
        return t * t * (3 - 2 * t);
      };
      const mixRGB = (out, r, g, b, w) => {
        if (w <= 0) return;
        out[0] += (r - out[0]) * w;
        out[1] += (g - out[1]) * w;
        out[2] += (b - out[2]) * w;
      };

      const onHanumanLoaded = (gltf) => {
        const root = gltf.scene || (gltf.scenes && gltf.scenes[0]);
        if (!root) return;

        root.updateMatrixWorld(true);
        const rawBox = new THREE.Box3().setFromObject(root);
        const rawSize = new THREE.Vector3();
        const rawCenter = new THREE.Vector3();
        rawBox.getSize(rawSize);
        rawBox.getCenter(rawCenter);

        const yMin = rawBox.min.y;
        const ySpan = Math.max(0.001, rawSize.y);
        const xSpan = Math.max(0.001, rawSize.x);
        const zSpan = Math.max(0.001, rawSize.z);
        const matCache = new Map();

        root.traverse((obj) => {
          if (!obj.isMesh || !obj.geometry || !obj.geometry.attributes || !obj.geometry.attributes.position) return;
          const geo = obj.geometry;
          const pos = geo.attributes.position;
          const count = pos.count;
          const colors = new Float32Array(count * 3);
          const v = new THREE.Vector3();
          const rgb = [0, 0, 0];

          for (let i = 0; i < count; i++) {
            v.fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld);
            const ny = (v.y - yMin) / ySpan; // 0 = base/feet, 1 = crown tip
            const nx = (v.x - rawCenter.x) / xSpan; // -0.5 .. +0.5
            const ax = Math.abs(nx);
            const nz = (v.z - rawCenter.z) / zSpan; // + front, - back

            // Base: Vibrant, bright traditional Sindoori vermilion-orange (clearly visible in daylight)
            const tone = 0.96 + 0.08 * sstep(0.15, 0.78, ny);
            rgb[0] = Math.min(1, 1.0 * tone);
            rgb[1] = Math.min(1, 0.44 * tone);
            rgb[2] = Math.min(1, 0.15 * tone);

            // Rock / feet base warm sandstone grounding
            const baseW = 1 - sstep(0.025, 0.065, ny);
            mixRGB(rgb, 0.80, 0.65, 0.49, baseW);

            // Dhoti / lower clothing: richer, clearly visible crimson-red traditional fabric
            const dhotiY = sstep(0.17, 0.21, ny) * (1 - sstep(0.46, 0.50, ny));
            const dhotiX = 1 - sstep(0.19, 0.28, ax);
            mixRGB(rgb, 0.82, 0.12, 0.14, dhotiY * dhotiX * 0.92);

            // Bright golden borders on dhoti hem and waist belt (kamarbandh)
            const hemGold = sstep(0.175, 0.19, ny) * (1 - sstep(0.205, 0.225, ny)) * dhotiX;
            const waistGold = sstep(0.455, 0.475, ny) * (1 - sstep(0.50, 0.525, ny)) * (1 - sstep(0.18, 0.27, ax));
            mixRGB(rgb, 1.0, 0.80, 0.24, Math.min(1, (hemGold + waistGold) * 0.96));

            // Anklets / Payal bright gold accents
            const ankleGold = sstep(0.065, 0.08, ny) * (1 - sstep(0.095, 0.11, ny)) * (1 - sstep(0.18, 0.26, ax));
            mixRGB(rgb, 0.98, 0.78, 0.22, ankleGold * 0.90);

            // Necklaces / chest ornaments / mala in bright temple gold
            const neckGold = sstep(0.68, 0.715, ny) * (1 - sstep(0.745, 0.775, ny)) * (1 - sstep(0.15, 0.24, ax));
            mixRGB(rgb, 1.0, 0.84, 0.26, neckGold * 0.95);

            // Armlets & bracelets bright gold highlights
            const armletGold = sstep(0.615, 0.635, ny) * (1 - sstep(0.65, 0.67, ny)) * sstep(0.13, 0.18, ax) * (1 - sstep(0.30, 0.36, ax));
            mixRGB(rgb, 1.0, 0.82, 0.24, armletGold * 0.90);

            // Outer Gada (mace) bright antique bronze-gold finish
            const gadaSide = sstep(0.27, 0.34, ax) * (1 - sstep(0.08, 0.14, ny)) * (1 - sstep(0.68, 0.76, ny));
            mixRGB(rgb, 0.96, 0.74, 0.22, gadaSide * 0.92);

            // Face: brighter warm reddish-vermilion + clear traditional forehead tilak
            const faceY = sstep(0.765, 0.795, ny) * (1 - sstep(0.865, 0.888, ny));
            const faceX = 1 - sstep(0.09, 0.135, ax);
            const faceFront = sstep(-0.05, 0.12, nz);
            mixRGB(rgb, 1.0, 0.36, 0.13, faceY * faceX * faceFront * 0.72);

            const tilakY = sstep(0.835, 0.848, ny) * (1 - sstep(0.868, 0.88, ny));
            const tilakX = 1 - sstep(0.012, 0.024, ax);
            const tilakFront = sstep(0.08, 0.22, nz);
            mixRGB(rgb, 0.78, 0.06, 0.06, tilakY * tilakX * tilakFront * 0.92);

            // Crown: bright gleaming traditional temple gold
            const crownY = sstep(0.875, 0.905, ny);
            const crownX = 1 - sstep(0.15, 0.23, ax);
            mixRGB(rgb, 1.0, 0.86, 0.26, crownY * crownX * 1.0);

            colors[i * 3] = rgb[0];
            colors[i * 3 + 1] = rgb[1];
            colors[i * 3 + 2] = rgb[2];
          }

          geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

          const srcMat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
          let mat = matCache.get(srcMat);
          if (!mat) {
            mat = new THREE.MeshStandardMaterial({
              map: (srcMat && srcMat.map) || null,
              vertexColors: true,
              roughness: 0.50,
              metalness: 0.14,
              emissive: new THREE.Color(0x6e2a0c),
              emissiveIntensity: 0.34,
              color: 0xffffff,
            });
            matCache.set(srcMat, mat);
          }
          obj.material = mat;
          obj.castShadow = false; // Avoid heavy mobile shadow-map cost on 411k-vertex landmark
          obj.receiveShadow = false;
        });

        // Scale to monumental 122 m height, center horizontally, and seat flush on pedestal top
        const scale = targetHeightM / ySpan;
        root.scale.setScalar(scale);
        root.position.set(
          -rawCenter.x * scale,
          pedestalTopY - rawBox.min.y * scale,
          -rawCenter.z * scale
        );
        landmark.add(root);
      };

      // Fetch split chunks (<25 MB each for Cloudflare Pages) in parallel and parse losslessly
      const loader = new THREE.GLTFLoader();
      Promise.all([
        fetch("assets/env/lord_hanuman.glb.p0").then((r) => { if (!r.ok) throw new Error("p0"); return r.arrayBuffer(); }),
        fetch("assets/env/lord_hanuman.glb.p1").then((r) => { if (!r.ok) throw new Error("p1"); return r.arrayBuffer(); }),
      ]).then(([b0, b1]) => {
        const combined = new Uint8Array(b0.byteLength + b1.byteLength);
        combined.set(new Uint8Array(b0), 0);
        combined.set(new Uint8Array(b1), b0.byteLength);
        loader.parse(combined.buffer, "", onHanumanLoaded, () => {});
      }).catch(() => {});
    }

    const activeBarrierGroups = Object.create(null);

    function buildPlazaGeometry(plaza, disposables) {
      const grp = new THREE.Group();
      const p3 = M.isoVecToThree(plaza.pt);
      grp.position.set(p3.x, p3.y, p3.z);
      grp.rotation.y = plaza.pt.yaw;

      const unitBox = getSharedUnitBox();
      const islandEntries = [], cabinWhiteEntries = [], cabinDarkEntries = [], glassEntries = [], bollardEntries = [];
      const dummy = new THREE.Object3D();
      const pushBox = (list, px, py, pz, sx, sy, sz, rx = 0, ry = 0, rz = 0) => {
        dummy.position.set(px, py, pz);
        dummy.rotation.set(rx, ry, rz);
        dummy.scale.set(sx, sy, sz);
        dummy.updateMatrix();
        list.push({ geo: unitBox, matrix: dummy.matrix.clone() });
      };

      const isArch = plaza.style === "modern_cable_arch";
      const totalSpan = 72;

      if (!isArch) {
        pushBox(cabinWhiteEntries, 0, 6.3, 0, totalSpan, 1.0, 14.5);
        const greenTrim = new THREE.Mesh(unitBox, canopyGreenMat);
        greenTrim.scale.set(totalSpan + 0.5, 0.55, 15.0);
        greenTrim.position.set(0, 6.95, 0);
        grp.add(greenTrim);
        for (const px of [-32, -20, -8, 0, 8, 20, 32]) {
          pushBox(islandEntries, px, 3.0, -4.0, 0.6, 5.8, 0.7, 0.14, 0, 0);
          pushBox(islandEntries, px, 3.0, 4.0, 0.6, 5.8, 0.7, -0.14, 0, 0);
        }
        pushBox(cabinWhiteEntries, 42, 2.6, 0, 9.0, 5.2, 16.0);
        pushBox(glassEntries, 37.4, 2.8, 0, 0.15, 2.2, 10.5);
        const adminRoof = new THREE.Mesh(unitBox, canopyGreenMat);
        adminRoof.scale.set(10.2, 0.5, 17.2);
        adminRoof.position.set(42, 5.4, 0);
        grp.add(adminRoof);
      } else {
        pushBox(cabinDarkEntries, 0, 6.1, 0, totalSpan, 0.85, 13.0);
        const orangeFascia = new THREE.Mesh(unitBox, canopyOrangeMat);
        orangeFascia.scale.set(totalSpan + 0.6, 0.5, 13.5);
        orangeFascia.position.set(0, 6.65, 0);
        grp.add(orangeFascia);
        const archPts = 14;
        for (const az of [-3.8, 3.8]) {
          for (let ai = 0; ai < archPts; ai++) {
            const u0 = -1 + (2 * ai) / archPts;
            const u1 = -1 + (2 * (ai + 1)) / archPts;
            const x0 = u0 * 35, x1 = u1 * 35;
            const y0 = 1.0 + 13.0 * (1 - u0 * u0);
            const y1 = 1.0 + 13.0 * (1 - u1 * u1);
            const dx = x1 - x0, dy = y1 - y0;
            pushBox(cabinDarkEntries, (x0 + x1) * 0.5, (y0 + y1) * 0.5, az, Math.hypot(dx, dy) + 0.15, 0.65, 0.65, 0, 0, Math.atan2(dy, dx));
          }
        }
        for (const cx of [-26, -16, -6, 6, 16, 26]) {
          const u = cx / 35;
          const archY = 1.0 + 13.0 * (1 - u * u);
          for (const az of [-3.8, 3.8]) {
            const cLen = Math.max(0.5, archY - 6.4);
            const cable = new THREE.Mesh(unitBox, cableMat);
            cable.scale.set(0.08, cLen, 0.08);
            cable.position.set(cx, 6.4 + cLen * 0.5, az);
            grp.add(cable);
          }
        }
        pushBox(cabinDarkEntries, 0, 8.2, 0, 14.0, 3.0, 5.2);
        pushBox(glassEntries, 0, 8.3, 0, 11.5, 1.4, 5.35);
      }

      const headerMat = getCachedSignMat(
        plaza.id === "plaza_1" ? "KM 18 TOLL PLAZA · GANGA GATE" : "KM 38 TOLL PLAZA · YAMUNA ARCH",
        "FASTag AUTOMATIC LANES  |  MANUAL CASH OUTER LANES",
        plaza.id === "plaza_1" ? "#065f46" : "#9a3412",
        "#ffffff"
      );
      for (const fz of [-7.35, 7.35]) {
        const hb = new THREE.Mesh(unitBox, headerMat);
        hb.scale.set(34, 1.45, 0.18);
        hb.position.set(0, 7.8, fz);
        if (fz > 0) hb.rotation.y = Math.PI;
        grp.add(hb);
      }

      for (let k = 0; k < plaza.islands.length; k++) {
        const isl = plaza.islands[k];
        const ix = -isl.latCenter;
        pushBox(islandEntries, ix, 0.14, 0, isl.halfLat * 2, 0.28, isl.halfS * 2);
        pushBox(isArch ? cabinDarkEntries : cabinWhiteEntries, ix, 1.65, 0, isl.halfLat * 1.45, 2.75, 4.4);
        pushBox(glassEntries, ix, 1.95, 0, isl.halfLat * 1.52, 1.05, 2.6);
        for (const bz of [-isl.halfS + 0.35, isl.halfS - 0.35]) {
          pushBox(bollardEntries, ix, 0.62, bz, 0.35, 0.95, 0.35);
        }
      }

      const fastagLedE = [], manualLedE = [], fastagBoardE = [], manualBoardE = [], pedestalE = [];
      const barriers = new Array(plaza.lanes.length);
      for (let li = 0; li < plaza.lanes.length; li++) {
        const lane = plaza.lanes[li];
        const lx = -lane.latCenter;
        const isFastag = lane.kind === "fastag";
        const bZ = lane.dir === "east" ? -2.5 : 2.5;
        const signFaceZ = lane.dir === "east" ? 6.6 : -6.6;
        const faceRotY = lane.dir === "east" ? 0 : Math.PI;

        pushBox(isFastag ? fastagLedE : manualLedE, lx, 5.25, signFaceZ, 3.6, 0.62, 0.18);
        pushBox(isFastag ? fastagBoardE : manualBoardE, lx, 4.35, signFaceZ, 3.4, 0.95, 0.16, 0, faceRotY, 0);
        // Overhead RFID scanner & CCTV mast box
        pushBox(cabinDarkEntries, lx, 5.45, lane.dir === "east" ? 3.2 : -3.2, 0.55, 0.32, 0.75);
        pushBox(pedestalE, lx + 1.95, 0.60, bZ, 0.36, 1.05, 0.42);

        const pivot = new THREE.Group();
        pivot.position.set(lx + 1.95, 1.05, bZ);
        pivot.userData.basePos = { x: lx + 1.95, y: 1.05, z: bZ };
        const arm = new THREE.Mesh(unitBox, armBarMat);
        arm.scale.set(3.9, 0.11, 0.10);
        arm.position.set(-1.95, 0, 0);
        pivot.add(arm);
        grp.add(pivot);
        barriers[li] = pivot;
      }

      const fastagSignMat = getCachedSignMat("FASTag", "AUTO RFID", "#15803d", "#ffffff");
      const manualSignMat = getCachedSignMat("CASH / MANUAL", "STOP TO PAY", "#b45309", "#ffffff");

      const mergeAndAdd = (entries, mat) => {
        if (!entries.length) return;
        const geo = mergeEntries(entries, false);
        disposables.push(geo);
        const m = new THREE.Mesh(geo, mat);
        m.receiveShadow = true;
        grp.add(m);
      };
      mergeAndAdd(islandEntries, islandMat);
      mergeAndAdd(cabinWhiteEntries, boothWhiteMat);
      mergeAndAdd(cabinDarkEntries, boothDarkMat);
      mergeAndAdd(glassEntries, boothGlassMat);
      mergeAndAdd(bollardEntries, bollardYellowMat);
      mergeAndAdd(fastagLedE, fastagMat);
      mergeAndAdd(manualLedE, manualMat);
      mergeAndAdd(fastagBoardE, fastagSignMat);
      mergeAndAdd(manualBoardE, manualSignMat);
      mergeAndAdd(pedestalE, isArch ? canopyOrangeMat : canopyGreenMat);

      for (let bi = 0; bi < barriers.length; bi++) {
        barriers[bi].userData.dynamic = true;
        barriers[bi].traverse(ch => { ch.userData.dynamic = true; });
      }
      activeBarrierGroups[plaza.id] = barriers;
      return grp;
    }

    function buildRestAreaMesh(disposables) {
      const ra = T.REST_AREA;
      const grp = new THREE.Group();
      const p3 = M.isoVecToThree(ra.pt);
      grp.position.set(p3.x, p3.y, p3.z);
      grp.rotation.y = ra.pt.yaw;

      const unitBox = getSharedUnitBox();
      const dummy = new THREE.Object3D();
      const whiteBld = [], darkBld = [], pumpRed = [], stripeWhite = [], wallCream = [];
      const push = (list, px, py, pz, sx, sy, sz) => {
        dummy.position.set(px, py, pz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(sx, sy, sz);
        dummy.updateMatrix();
        list.push({ geo: unitBox, matrix: dummy.matrix.clone() });
      };

      push(whiteBld, 43.5, 5.4, 18.0, 14.0, 0.65, 28.0);
      const canopyTrim = new THREE.Mesh(unitBox, canopyRedMat);
      canopyTrim.scale.set(14.5, 0.45, 28.5);
      canopyTrim.position.set(43.5, 5.85, 18.0);
      grp.add(canopyTrim);
      for (const cz of [8, 28]) {
        for (const cx of [38, 49]) push(whiteBld, cx, 2.7, cz, 0.45, 5.4, 0.45);
      }
      for (const pz of [30, 6]) {
        push(whiteBld, 43.5, 0.16, pz, 5.0, 0.32, 3.6);
        for (const px of [42.0, 45.0]) push(pumpRed, px, 1.15, pz, 0.72, 1.75, 0.55);
      }

      const totem = makeSignMesh("HIGHWAY FUEL", "DIESEL ₹92 / L · STOP TO REFUEL", "#b91c1c", "#ffffff", 4.6, 2.0);
      totem.position.set(27.0, 0, 26.0);
      grp.add(totem);

      push(wallCream, 51.0, 2.4, -50.0, 14.0, 4.8, 36.0);
      push(darkBld, 51.0, 4.95, -50.0, 15.2, 0.45, 37.2);
      push(whiteBld, 43.9, 2.2, -50.0, 0.15, 2.4, 24.0);
      const dhabaSign = new THREE.Mesh(unitBox, getCachedSignMat("HIGHWAY OASIS DHABA", "HOT FOOD · TEA · COFFEE · 24x7", "#78350f", "#fde047"));
      dhabaSign.scale.set(0.25, 1.8, 18.0);
      dhabaSign.position.set(43.4, 4.6, -50.0);
      grp.add(dhabaSign);

      push(whiteBld, 52.5, 1.9, 63.5, 11.0, 3.8, 23.0);
      const wcSign = new THREE.Mesh(unitBox, getCachedSignMat("TOILETS / WASHROOMS", "REST AREA UTILITIES", "#0369a1", "#ffffff"));
      wcSign.scale.set(0.22, 1.4, 12.0);
      wcSign.position.set(46.8, 3.4, 63.5);
      grp.add(wcSign);

      for (let z = -36; z <= 36; z += 4.5) {
        push(stripeWhite, 27.5, 0.04, z, 5.4, 0.02, 0.16);
      }

      push(whiteBld, -36.5, 4.9, 0, 8.0, 0.55, 12.0);
      for (const pz of [-5, 5]) {
        push(whiteBld, -39.5, 2.45, pz, 0.4, 4.9, 0.4);
        push(whiteBld, -33.5, 2.45, pz, 0.4, 4.9, 0.4);
      }
      push(whiteBld, -36.5, 0.16, 0, 4.8, 0.32, 6.0);
      push(pumpRed, -36.5, 1.15, -1.6, 0.72, 1.75, 0.55);
      push(pumpRed, -36.5, 1.15, 1.6, 0.72, 1.75, 0.55);

      const mAdd = (entries, mat) => {
        if (!entries.length) return;
        const geo = mergeEntries(entries, false);
        disposables.push(geo);
        grp.add(new THREE.Mesh(geo, mat));
      };
      mAdd(whiteBld, boothWhiteMat);
      mAdd(darkBld, boothDarkMat);
      mAdd(pumpRed, canopyRedMat);
      mAdd(stripeWhite, dashMat);
      mAdd(wallCream, new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.85 }));

      const entSign = makeSignMesh("REST AREA & FUEL", "KM 30 OASIS · PARKING · FOOD · TOILETS", "#1e3a8a", "#ffffff", 6.2, 1.9);
      entSign.position.set(22.0, 0, 115);
      grp.add(entSign);
      return grp;
    }

    function buildChunk(chunkIdx) {
      const s0 = chunkIdx * CHUNK_LEN;
      const s1 = Math.min(totalLen, (chunkIdx + 1) * CHUNK_LEN);
      const grp = new THREE.Group();
      const disposables = [];
      const localVeg = [];

      const hasComplexGeom =
        (s1 > 11850 && s0 < 12150) ||
        (s1 > 17750 && s0 < 18250) ||
        (s1 > 24600 && s0 < 25400) ||
        (s1 > 29700 && s0 < 30300) ||
        (s1 > 37750 && s0 < 38250) ||
        s1 > totalLen - 220;
      const step = hasComplexGeom ? 7.5 : 15.0;
      const nSteps = Math.max(4, Math.ceil((s1 - s0) / step));

      const ringPts = [];
      for (let i = 0; i <= nSteps; i++) {
        const s = M.lerp(s0, s1, i / nSteps);
        ringPts.push({ s, pt: T.getPointAtS(s), prof: T.getExpresswayProfileAtS(s) });
      }

      // Helper to build an independent, crisp carriageway mesh strip cleanly (zero shared sloped vertices with median!)
      const buildCarriagewayStrip = (isLeft) => {
        const cCols = 7;
        const pos = new Float32Array((nSteps + 1) * cCols * 3);
        const col = new Float32Array((nSteps + 1) * cCols * 3);
        const uv = new Float32Array((nSteps + 1) * cCols * 2);
        const norm = new Float32Array((nSteps + 1) * cCols * 3);
        const idx = new Uint16Array(nSteps * (cCols - 1) * 6);

        for (let i = 0; i <= nSteps; i++) {
          const { s, pt, prof } = ringPts[i];
          const edge = isLeft ? prof.leftRoad : prof.rightRoad;
          const innerEdge = Math.max(14.5, edge * 0.94);
          const lats = isLeft
            ? [1.75, 3.45, 6.90, 10.35, 13.80, innerEdge, edge]
            : [-edge, -innerEdge, -13.80, -10.35, -6.90, -3.45, -1.75];
          for (let j = 0; j < cCols; j++) {
            const lat = lats[j];
            const p3 = M.isoVecToThree({ x: pt.x + pt.nx * lat, y: pt.y + pt.ny * lat, z: pt.z + 0.025 });
            const vo = (i * cCols + j) * 3;
            pos[vo] = p3.x; pos[vo + 1] = p3.y; pos[vo + 2] = p3.z;
            norm[vo + 1] = 1;
            uv[(i * cCols + j) * 2] = s * 0.14;
            uv[(i * cCols + j) * 2 + 1] = lat * 0.2;
            // Subtle darker wheel-path tone along primary cruising lanes
            const inLanes = isLeft ? (j >= 1 && j <= 4) : (j >= 2 && j <= 5);
            const wear = inLanes ? -0.025 : 0;
            col[vo] = 0.42 + wear;
            col[vo + 1] = 0.44 + wear;
            col[vo + 2] = 0.48 + wear;
          }
        }
        let pi = 0;
        for (let i = 0; i < nSteps; i++) {
          for (let j = 0; j < cCols - 1; j++) {
            const a = i * cCols + j, b = (i + 1) * cCols + j, c = (i + 1) * cCols + j + 1, d = i * cCols + j + 1;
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
        disposables.push(geo);
        const mesh = new THREE.Mesh(geo, expMat);
        mesh.receiveShadow = true;
        return mesh;
      };
      grp.add(buildCarriagewayStrip(false), buildCarriagewayStrip(true));

      // Separated Paved Gravel Shoulders + Engineered Sloped Roadside Drainage Embankment
      const shRowW = 6; // Right 3 stops + Left 3 stops (2 disjoint strips)
      const shPos = new Float32Array((nSteps + 1) * shRowW * 3);
      const shCol = new Float32Array((nSteps + 1) * shRowW * 3);
      const shUv = new Float32Array((nSteps + 1) * shRowW * 2);
      const shNorm = new Float32Array((nSteps + 1) * shRowW * 3);
      const shIdx = new Uint16Array(nSteps * 4 * 6);

      // Extended Undulating Agricultural Countryside Skirts (8 stops: [-620, -195, -62, -drainToe] + [+drainToe, +62, +195, +620])
      const skRowW = 8;
      const skPos = new Float32Array((nSteps + 1) * skRowW * 3);
      const skCol = new Float32Array((nSteps + 1) * skRowW * 3);
      const skUv = new Float32Array((nSteps + 1) * skRowW * 2);
      const skNorm = new Float32Array((nSteps + 1) * skRowW * 3);
      const skIdx = new Uint16Array(nSteps * 6 * 6);

      const computeSkirtZ = (s, pt, prof, lat) => {
        if (s >= 1860 && s <= 2320 && lat > prof.leftShoulder + 2.0) return -1.60;
        if (s >= 1955 && s <= 2045 && lat > prof.leftRoad) return pt.z - 0.85;
        const absLat = Math.abs(lat);
        const shEdge = (lat < 0 ? prof.rightShoulder : prof.leftShoulder) + 2.5;
        const zDrain = pt.z - 0.14;
        if (absLat <= shEdge + 0.25) {
          if (lat > 0 && isLeftCommercialOpen(s, 36)) return pt.z - 0.02;
          return zDrain;
        }
        const undulate =
          2.1 * Math.sin(s * 0.0014 + lat * 0.016) +
          1.0 * Math.cos(s * 0.0031) +
          0.7 * Math.sin(s * 0.0049 - lat * 0.022);
        let midZ = Math.min(pt.z * 0.35, -0.25) + undulate;
        // Keep ground skirts safely beneath Km 2 Milak Madhwa Left Exit & Temple off-road
        if (s >= 1860 && s <= 2320 && lat > prof.leftShoulder) {
          midZ = Math.min(midZ, -1.2);
        }
        // Keep ground skirts safely beneath Km 25 & Km 50 interchange/service roads (at z = 0.02)
        if (Math.abs(s - 25000) < 340 || Math.abs(s - 50000) < 260) {
          midZ = Math.min(midZ, -0.28);
        }
        // Keep ground skirts safely beneath left-side commercial forecourts
        if (lat > prof.leftRoad && isLeftCommercialOpen(s, 38)) {
          midZ = Math.min(midZ, pt.z - 0.35);
        }
        let zVal;
        if (absLat <= 62) {
          // Gentle grassy embankment berm before rolling agricultural fields
          const berm = 0.45 * Math.sin(s * 0.0028 + (lat > 0 ? 1.1 : -0.7));
          zVal = M.lerp(zDrain, midZ * 0.55 + berm, M.smoothstep(shEdge, 62, absLat));
        } else if (absLat <= 195) {
          zVal = M.lerp(midZ * 0.55, midZ, M.smoothstep(62, 195, absLat));
        } else {
          zVal = M.lerp(midZ, -6.75, M.smoothstep(195, 620, absLat));
        }
        if (s < 265) zVal = M.lerp(zDrain, zVal, M.smoothstep(230, 265, s));
        return zVal;
      };

      for (let i = 0; i <= nSteps; i++) {
        const { s, pt, prof } = ringPts[i];
        const shStops = [
          -prof.rightShoulder - 2.8, -prof.rightShoulder, -prof.rightRoad,
          prof.leftRoad, prof.leftShoulder, prof.leftShoulder + 2.8,
        ];
        const shZOff = [-0.14, 0.004, 0.012, 0.012, 0.004, -0.14];
        for (let k = 0; k < shRowW; k++) {
          const lat = shStops[k];
          const isCommOpen = k >= 3 && isLeftCommercialOpen(s, 36);
          const isDrain = (k === 0 || k === 5) && !isCommOpen;
          const isLeftExitCut = s >= 1960 && s <= 2040 && k >= 3;
          const zVal = isLeftExitCut ? (pt.z - 0.85) : (isDrain ? pt.z - 0.14 : (isCommOpen && k === 5 ? pt.z + 0.01 : pt.z + shZOff[k]));
          const p3 = M.isoVecToThree({ x: pt.x + pt.nx * lat, y: pt.y + pt.ny * lat, z: zVal });
          const vo = (i * shRowW + k) * 3;
          const uo = (i * shRowW + k) * 2;
          shPos[vo] = p3.x; shPos[vo + 1] = p3.y; shPos[vo + 2] = p3.z;
          shUv[uo] = lat * 0.18; shUv[uo + 1] = s * 0.18;
          shNorm[vo + 1] = 1;
          if (isDrain) {
            shCol[vo] = 0.27; shCol[vo + 1] = 0.36; shCol[vo + 2] = 0.21;
          } else if (k === 2 || k === 3) {
            // Paved asphalt-concrete road edge transition
            shCol[vo] = 0.44; shCol[vo + 1] = 0.43; shCol[vo + 2] = 0.41;
          } else {
            // Compacted sandy-gravel shoulder
            shCol[vo] = 0.56; shCol[vo + 1] = 0.52; shCol[vo + 2] = 0.43;
          }
        }

        const skStops = [
          -620, -195, -62, -prof.rightShoulder - 2.6,
          prof.leftShoulder + 2.6, 62, 195, 620,
        ];
        const cropBand = Math.sin(s * 0.0022);
        const soilBand = Math.cos(s * 0.0039);
        for (let k = 0; k < skRowW; k++) {
          const lat = skStops[k];
          const zSkirt = computeSkirtZ(s, pt, prof, lat);
          const p3 = M.isoVecToThree({ x: pt.x + pt.nx * lat, y: pt.y + pt.ny * lat, z: zSkirt });
          const vo = (i * skRowW + k) * 3;
          const uo = (i * skRowW + k) * 2;
          skPos[vo] = p3.x; skPos[vo + 1] = p3.y; skPos[vo + 2] = p3.z;
          skUv[uo] = lat * 0.038; skUv[uo + 1] = s * 0.038;
          skNorm[vo + 1] = 1;
          const isBerm = k === 3 || k === 4;
          const altField = (k < 4 ? cropBand : -cropBand) > 0.22;
          const dryPatch = (k < 4 ? soilBand : -soilBand) > 0.55;
          if (ApexSim.ENABLE_ROADSIDE_NATURE) {
            if (isBerm) {
              skCol[vo] = 0.28; skCol[vo + 1] = 0.48; skCol[vo + 2] = 0.17;
            } else if (dryPatch) {
              skCol[vo] = 0.39; skCol[vo + 1] = 0.58; skCol[vo + 2] = 0.21;
            } else {
              skCol[vo] = altField ? 0.36 : 0.26;
              skCol[vo + 1] = altField ? 0.56 : 0.45;
              skCol[vo + 2] = altField ? 0.20 : 0.16;
            }
          } else if (isBerm) {
            skCol[vo] = 0.29; skCol[vo + 1] = 0.41; skCol[vo + 2] = 0.20;
          } else if (dryPatch) {
            skCol[vo] = 0.41; skCol[vo + 1] = 0.39; skCol[vo + 2] = 0.25;
          } else {
            skCol[vo] = altField ? 0.44 : 0.25;
            skCol[vo + 1] = altField ? 0.49 : 0.42;
            skCol[vo + 2] = altField ? 0.18 : 0.19;
          }
        }
      }

      let spIdx = 0;
      for (let i = 0; i < nSteps; i++) {
        for (const [c0, c1] of [[0, 1], [1, 2], [3, 4], [4, 5]]) {
          const a = i * shRowW + c0, b = (i + 1) * shRowW + c0, c = (i + 1) * shRowW + c1, d = i * shRowW + c1;
          shIdx[spIdx++] = a; shIdx[spIdx++] = b; shIdx[spIdx++] = d;
          shIdx[spIdx++] = b; shIdx[spIdx++] = c; shIdx[spIdx++] = d;
        }
      }
      const shGeo = new THREE.BufferGeometry();
      shGeo.setAttribute("position", new THREE.BufferAttribute(shPos, 3));
      shGeo.setAttribute("color", new THREE.BufferAttribute(shCol, 3));
      shGeo.setAttribute("uv", new THREE.BufferAttribute(shUv, 2));
      shGeo.setAttribute("normal", new THREE.BufferAttribute(shNorm, 3));
      shGeo.setIndex(new THREE.BufferAttribute(shIdx, 1));
      shGeo.computeVertexNormals();
      disposables.push(shGeo);
      const shMesh = new THREE.Mesh(shGeo, shoulderMat);
      shMesh.receiveShadow = true;
      grp.add(shMesh);

      if (s1 > 240) {
        let kpIdx = 0;
        for (let i = 0; i < nSteps; i++) {
          for (const [c0, c1] of [[0, 1], [1, 2], [2, 3], [4, 5], [5, 6], [6, 7]]) {
            const a = i * skRowW + c0, b = (i + 1) * skRowW + c0, c = (i + 1) * skRowW + c1, d = i * skRowW + c1;
            skIdx[kpIdx++] = a; skIdx[kpIdx++] = b; skIdx[kpIdx++] = d;
            skIdx[kpIdx++] = b; skIdx[kpIdx++] = c; skIdx[kpIdx++] = d;
          }
        }
        const skGeo = new THREE.BufferGeometry();
        skGeo.setAttribute("position", new THREE.BufferAttribute(skPos, 3));
        skGeo.setAttribute("color", new THREE.BufferAttribute(skCol, 3));
        skGeo.setAttribute("uv", new THREE.BufferAttribute(skUv, 2));
        skGeo.setAttribute("normal", new THREE.BufferAttribute(skNorm, 3));
        skGeo.setIndex(new THREE.BufferAttribute(skIdx, 1));
        skGeo.computeVertexNormals();
        disposables.push(skGeo);
        const skMesh = new THREE.Mesh(skGeo, skirtMat);
        skMesh.receiveShadow = true;
        grp.add(skMesh);
      }

      const dummy = new THREE.Object3D();
      const dashM = [], whiteLineM = [], yellowLineM = [], studM = [];
      const medCurbM = [], medWallM = [], barM = [], barPostM = [], barRefM = [], delPostM = [], delRefM = [];
      const shrubM = [], poleM = [], armM = [], arrM = [], fencePM = [], fenceRM = [];
      const trunkM = [], crownM = [], acaciaM = [], pylonBM = [], pylonAM = [];

      const pushStretchedChord = (list, pA3, pB3, yOffset) => {
        const dx3 = pB3.x - pA3.x, dy3 = pB3.y - pA3.y, dz3 = pB3.z - pA3.z;
        const chordLen = Math.hypot(dx3, dy3, dz3);
        if (chordLen < 0.35) return;
        dummy.position.set((pA3.x + pB3.x) * 0.5, (pA3.y + pB3.y) * 0.5 + yOffset, (pA3.z + pB3.z) * 0.5);
        dummy.lookAt(pB3.x, pB3.y + yOffset, pB3.z);
        dummy.scale.set(1, 1, chordLen);
        dummy.updateMatrix();
        list.push(dummy.matrix.clone());
      };

      const pushRailSegment = (pA3, pB3, withEndPost, withRef) => {
        const dx3 = pB3.x - pA3.x, dy3 = pB3.y - pA3.y, dz3 = pB3.z - pA3.z;
        const chordLen = Math.hypot(dx3, dy3, dz3);
        if (chordLen < 0.4) return;
        dummy.position.set((pA3.x + pB3.x) * 0.5, (pA3.y + pB3.y) * 0.5 + 0.58, (pA3.z + pB3.z) * 0.5);
        dummy.lookAt(pB3.x, pB3.y + 0.58, pB3.z);
        dummy.scale.set(1, 1, chordLen);
        dummy.updateMatrix();
        barM.push(dummy.matrix.clone());

        dummy.rotation.set(0, dummy.rotation.y, 0);
        dummy.scale.set(1, 1, 1);
        dummy.position.set(pA3.x, pA3.y + 0.44, pA3.z);
        dummy.updateMatrix();
        barPostM.push(dummy.matrix.clone());
        if (chordLen > 8.5) {
          dummy.position.set((pA3.x + pB3.x) * 0.5, (pA3.y + pB3.y) * 0.5 + 0.44, (pA3.z + pB3.z) * 0.5);
          dummy.updateMatrix();
          barPostM.push(dummy.matrix.clone());
        }
        if (withEndPost) {
          dummy.position.set(pB3.x, pB3.y + 0.44, pB3.z);
          dummy.updateMatrix();
          barPostM.push(dummy.matrix.clone());
        }
        if (withRef) {
          dummy.position.set(pA3.x, pA3.y + 0.80, pA3.z);
          dummy.updateMatrix();
          barRefM.push(dummy.matrix.clone());
        }
      };

      for (let i = 0; i < ringPts.length - 1; i++) {
        const rA = ringPts[i], rB = ringPts[i + 1];
        const s = rA.s, pt = rA.pt, prof = rA.prof;
        const sSegMid = (s + rB.s) * 0.5;
        const inFlare = prof.extraTag !== null;
        const medOpen = T.isMedianOpenAtS(sSegMid);
        const nearRamp = Math.abs(s - 25000) < 310 || Math.abs(s - 50000) < 190;

        // 1. 4 Lanes Per Direction: 3 Dashed Dividers Each Side + Road Studs
        if (!inFlare) {
          for (const lat of [-12.10, -8.65, -5.20, 5.20, 8.65, 12.10]) {
            const pA3 = M.isoVecToThree({ x: pt.x + pt.nx * lat, y: pt.y + pt.ny * lat, z: pt.z + 0.048 });
            const pB3 = M.isoVecToThree({ x: rB.pt.x + rB.pt.nx * lat, y: rB.pt.y + rB.pt.ny * lat, z: rB.pt.z + 0.048 });
            dummy.position.set(pA3.x, pA3.y, pA3.z);
            dummy.lookAt(pB3.x, pB3.y, pB3.z);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            dashM.push(dummy.matrix.clone());
          }
        }
        if (!inFlare && i % 2 === 0) {
          for (const lat of [-15.35, -5.20, 5.20, 15.35]) {
            const p3 = M.isoVecToThree({ x: pt.x + pt.nx * lat, y: pt.y + pt.ny * lat, z: pt.z + 0.046 });
            dummy.position.set(p3.x, p3.y, p3.z);
            dummy.rotation.set(0, pt.yaw, 0);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            studM.push(dummy.matrix.clone());
          }
        }

        // 2. Crisp Continuous Solid White Shoulder Edge Stripes & Yellow Median Stripes
        for (const sideSign of [-1, 1]) {
          if (!inFlare && !T.isExpresswayRailOpen(sSegMid, sideSign)) {
            const wLatA = sideSign * ((sideSign > 0 ? prof.leftRoad : prof.rightRoad) - 0.14);
            const wLatB = sideSign * ((sideSign > 0 ? rB.prof.leftRoad : rB.prof.rightRoad) - 0.14);
            pushStretchedChord(
              whiteLineM,
              M.isoVecToThree({ x: pt.x + pt.nx * wLatA, y: pt.y + pt.ny * wLatA, z: pt.z }),
              M.isoVecToThree({ x: rB.pt.x + rB.pt.nx * wLatB, y: rB.pt.y + rB.pt.ny * wLatB, z: rB.pt.z }),
              0.038
            );
          }
          if (!medOpen) {
            const yLat = sideSign * 1.92;
            pushStretchedChord(
              yellowLineM,
              M.isoVecToThree({ x: pt.x + pt.nx * yLat, y: pt.y + pt.ny * yLat, z: pt.z }),
              M.isoVecToThree({ x: rB.pt.x + rB.pt.nx * yLat, y: rB.pt.y + rB.pt.ny * yLat, z: rB.pt.z }),
              0.038
            );
          }
        }

        // 3. True 3D Physical Central Median Curb + Concrete New-Jersey Divider Wall + Shrubs
        if (!medOpen) {
          const mcA = M.isoVecToThree({ x: pt.x, y: pt.y, z: pt.z });
          const mcB = M.isoVecToThree({ x: rB.pt.x, y: rB.pt.ny * 0 + rB.pt.y, z: rB.pt.z });
          pushStretchedChord(medCurbM, mcA, mcB, 0.12);
          pushStretchedChord(medWallM, mcA, mcB, 0.42);
          if (i % 2 === 0 && Math.abs(s - 18000) > 35 && Math.abs(s - 38000) > 35) {
            for (const sOffSide of [-0.55, 0.55]) {
              const pm = M.isoVecToThree({ x: pt.x + pt.nx * sOffSide, y: pt.y + pt.ny * sOffSide, z: pt.z + 0.50 });
              dummy.position.set(pm.x, pm.y, pm.z);
              dummy.rotation.set(0, (i * 1.3) % 6.28, 0);
              dummy.scale.set(0.62, 0.72 + (i % 3) * 0.1, 0.62);
              dummy.updateMatrix();
              shrubM.push(dummy.matrix.clone());
            }
          }
        }

        // 4. Continuous Steel W-Beam Outer Guardrails + Posts + Amber Reflectors
        const taRef = T.TURNAROUND;
        for (const sideSign of [-1, 1]) {
          if (T.isExpresswayRailOpen(sSegMid, sideSign)) continue;
          if (sideSign > 0 && isLeftCommercialOpen(sSegMid, 30)) continue;
          const latA = sideSign * ((sideSign > 0 ? prof.leftRoad : prof.rightRoad) + 0.9);
          const latB = sideSign * ((sideSign > 0 ? rB.prof.leftRoad : rB.prof.rightRoad) + 0.9);
          const wxA = pt.x + pt.nx * latA, wyA = pt.y + pt.ny * latA;
          const wxB = rB.pt.x + rB.pt.nx * latB, wyB = rB.pt.y + rB.pt.ny * latB;
          if (sSegMid > totalLen - 60 && Math.hypot((wxA + wxB) * 0.5 - taRef.cx, (wyA + wyB) * 0.5 - taRef.cy) < taRef.radius + 0.2) continue;
          pushRailSegment(
            M.isoVecToThree({ x: wxA, y: wyA, z: pt.z }),
            M.isoVecToThree({ x: wxB, y: wyB, z: rB.pt.z }),
            i === ringPts.length - 2,
            i % 2 === 0
          );
        }

        // 5. Light Poles along Central Median (~60m spacing, outside plaza canopies)
        if (!medOpen && Math.abs(s - 18000) > 45 && Math.abs(s - 38000) > 45 && i % 4 === 2) {
          const p3 = M.isoVecToThree({ x: pt.x, y: pt.y, z: pt.z });
          dummy.position.set(p3.x, p3.y + 4.25, p3.z);
          dummy.rotation.set(0, pt.yaw, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          poleM.push(dummy.matrix.clone());
          dummy.position.set(p3.x, p3.y + 8.3, p3.z);
          dummy.updateMatrix();
          armM.push(dummy.matrix.clone());
        }

        // 6. Directional Lane Arrows every ~180m
        if (!inFlare && i % 12 === 5) {
          for (const [lat, dirOff] of [[-10.35, 0], [-6.9, 0], [6.9, Math.PI], [10.35, Math.PI]]) {
            const p3 = M.isoVecToThree({ x: pt.x + pt.nx * lat, y: pt.y + pt.ny * lat, z: pt.z + 0.045 });
            dummy.position.set(p3.x, p3.y, p3.z);
            dummy.rotation.set(-Math.PI / 2, 0, pt.yaw + Math.PI * 0.5 + dirOff);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            arrM.push(dummy.matrix.clone());
          }
        }

        // 7. Km 5-8 Agricultural Stretch Perimeter Fencing + Roadside Treelines + High-Voltage Pylons
        if (s >= 5000 && s <= 8000 && i % 2 === 0) {
          const zFA = computeSkirtZ(s, pt, prof, 23.5);
          const zFB = computeSkirtZ(rB.s, rB.pt, rB.prof, 23.5);
          for (const lat of [-23.5, 23.5]) {
            if (lat > 0 && isLeftCommercialOpen(s, 34)) continue;
            const pfA = M.isoVecToThree({ x: pt.x + pt.nx * lat, y: pt.y + pt.ny * lat, z: zFA + 0.72 });
            const nIdx = Math.min(ringPts.length - 1, i + 2);
            const rNext = ringPts[nIdx];
            const zFN = computeSkirtZ(rNext.s, rNext.pt, rNext.prof, 23.5);
            const pfNext = M.isoVecToThree({ x: rNext.pt.x + rNext.pt.nx * lat, y: rNext.pt.y + rNext.pt.ny * lat, z: zFN + 0.72 });
            dummy.position.set(pfA.x, pfA.y, pfA.z);
            dummy.rotation.set(0, pt.yaw, 0);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            fencePM.push(dummy.matrix.clone());

            const span = Math.hypot(pfNext.x - pfA.x, pfNext.y - pfA.y, pfNext.z - pfA.z);
            if (span > 0.5) {
              dummy.position.set((pfA.x + pfNext.x) * 0.5, (pfA.y + pfNext.y) * 0.5 + 0.28, (pfA.z + pfNext.z) * 0.5);
              dummy.lookAt(pfNext.x, pfNext.y + 0.28, pfNext.z);
              dummy.scale.set(1, 1, span / 12.0);
              dummy.updateMatrix();
              fenceRM.push(dummy.matrix.clone());
            }
          }
        }
        if (s > 300 && !inFlare && !nearRamp) {
          // 0) Roadside reflective delineator posts along shoulder edge (~30m spacing)
          if (i % 2 === 0) {
            for (const side of [-1, 1]) {
              if (T.isExpresswayRailOpen(sSegMid, side)) continue;
              if (side > 0 && (isLeftCommercialOpen(s, 36) || (s >= 3845 && s <= 4025))) continue;
              const latD = side * ((side > 0 ? prof.leftShoulder : prof.rightShoulder) + 0.35);
              const dp = M.isoVecToThree({ x: pt.x + pt.nx * latD, y: pt.y + pt.ny * latD, z: pt.z });
              dummy.position.set(dp.x, dp.y, dp.z);
              dummy.rotation.set(0, pt.yaw, 0);
              dummy.scale.set(1, 1, 1);
              dummy.updateMatrix();
              delPostM.push(dummy.matrix.clone());
            }
          }
          // 1) Roadside embankment bushes & wide grass tufts (varied natural clusters)
          if (i % 2 === 0 || ((chunkIdx * 7 + i) % 5 === 0)) {
            for (const side of [-1, 1]) {
              if (side > 0 && (isLeftCommercialOpen(s, 36) || (s >= 3845 && s <= 4025))) continue;
              const h = (chunkIdx * 31 + i * 17 + (side > 0 ? 13 : 5)) & 255;
              if ((h % 7) === 0) continue; // organic gaps
              const latB = side * (20.4 + (h % 11));
              const bushZ = computeSkirtZ(s, pt, prof, latB);
              const bp = M.isoVecToThree({ x: pt.x + pt.nx * latB, y: pt.y + pt.ny * latB, z: bushZ });
              const bsc = 0.65 + (h % 6) * 0.16;
              const isGrassTuft = (h % 3) === 0;
              dummy.position.set(bp.x, bp.y + (isGrassTuft ? 0.20 : 0.36) * bsc, bp.z);
              dummy.rotation.set(0, (h * 0.37) % 6.28, 0);
              dummy.scale.set(bsc * (isGrassTuft ? 1.65 : 1.25), bsc * (isGrassTuft ? 0.48 : 0.88), bsc * (isGrassTuft ? 1.65 : 1.20));
              dummy.updateMatrix();
              shrubM.push(dummy.matrix.clone());
            }
          }
          // 2) Natural Indian tree clusters (Neem/Banyan + flat-topped Acacia + distant silhouettes)
          const clusterSeed = (chunkIdx * 19 + i * 11) % 7;
          if (clusterSeed === 1 || clusterSeed === 2 || clusterSeed === 4) {
            for (const side of [-1, 1]) {
              if (side > 0 && (isLeftCommercialOpen(s, 38) || (s >= 3845 && s <= 4025))) continue;
              const th = (chunkIdx * 43 + i * 29 + (side > 0 ? 19 : 3)) & 255;
              const isAcacia = (th % 3) === 0;
              const isNear = clusterSeed === 2;
              const latT = side * (isNear ? (26.5 + (th % 12)) : (42 + (th % 68)));
              const treeZ = computeSkirtZ(s, pt, prof, latT);
              const tp = M.isoVecToThree({ x: pt.x + pt.nx * latT, y: pt.y + pt.ny * latT, z: treeZ });
              const sc = (isNear ? 0.88 : 0.95) + (th % 5) * 0.15;
              dummy.position.set(tp.x, tp.y + 1.55 * sc, tp.z);
              dummy.rotation.set(0, (th * 0.71) % 6.28, 0);
              dummy.scale.set(sc, sc, sc);
              dummy.updateMatrix();
              trunkM.push(dummy.matrix.clone());

              dummy.position.set(tp.x, tp.y + (isAcacia ? 3.85 : 4.15) * sc, tp.z);
              dummy.scale.set(sc * (1.1 + (th % 3) * 0.12), sc * (isAcacia ? 0.95 : 0.88), sc * (1.1 + ((th >> 2) % 3) * 0.12));
              dummy.updateMatrix();
              (isAcacia ? acaciaM : crownM).push(dummy.matrix.clone());
            }
          }
          // 3) Distant treeline silhouettes (125m-220m, crown-only for zero trunk triangle cost)
          if (i % 4 === 1) {
            const dSide = ((chunkIdx + i) % 2 === 0) ? -1 : 1;
            if (!(dSide > 0 && isLeftCommercialOpen(s, 45))) {
              const dh = (chunkIdx * 53 + i * 23) & 255;
              const latD = dSide * (128 + (dh % 85));
              const distZ = computeSkirtZ(s, pt, prof, latD);
              const dp = M.isoVecToThree({ x: pt.x + pt.nx * latD, y: pt.y + pt.ny * latD, z: distZ });
              const dsc = 1.65 + (dh % 4) * 0.35;
              dummy.position.set(dp.x, dp.y + 1.25 * dsc, dp.z);
              dummy.rotation.set(0, (dh * 0.5) % 6.28, 0);
              dummy.scale.set(dsc * 1.35, dsc * 0.85, dsc * 1.35);
              dummy.updateMatrix();
              ((dh & 1) ? acaciaM : crownM).push(dummy.matrix.clone());
            }
          }
        }
        // Distant Electrical Transmission Pylons (~1 per chunk at alternating sides)
        if (i === Math.floor(nSteps * 0.5) && s > 600) {
          const pSide = chunkIdx % 2 === 0 ? -1 : 1;
          const pylonLat = pSide * 135;
          const pylonZ = computeSkirtZ(s, pt, prof, pylonLat);
          const pp = M.isoVecToThree({ x: pt.x + pt.nx * pylonLat, y: pt.y + pt.ny * pylonLat, z: pylonZ });
          dummy.position.set(pp.x, pp.y + 13.0, pp.z);
          dummy.rotation.set(0, pt.yaw, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          pylonBM.push(dummy.matrix.clone());
          dummy.position.set(pp.x, pp.y + 21.5, pp.z);
          dummy.updateMatrix();
          pylonAM.push(dummy.matrix.clone());
        }
      }

      // Km 0 Entrance, Km 1..55 KM Markers, Km 10 Destination, Km 45 Cruise & Advance Signage
      const kmStart = Math.ceil(s0 / 1000);
      const kmEnd = Math.floor((s1 - 1) / 1000);
      for (let km = kmStart; km <= kmEnd; km++) {
        const sMark = km * 1000 + 25;
        if (sMark > totalLen - 20) continue;
        const sp = T.getPointAtS(sMark);
        const prof = T.getExpresswayProfileAtS(sMark);
        const p3 = M.isoVecToThree({ x: sp.x + sp.nx * (-(prof.rightShoulder + 1.2)), y: sp.y + sp.ny * (-(prof.rightShoulder + 1.2)), z: sp.z });
        const kmBoard = makeSignMesh(`KM ${km}`, `BHARAT EXPRESSWAY`, "#065f46", "#ffffff", 2.8, 1.2);
        kmBoard.position.set(p3.x, p3.y, p3.z);
        kmBoard.rotation.y = sp.yaw;
        grp.add(kmBoard);

        if (km >= 1 && km <= 52 && (km - 1) % 3 === 0 && km !== 37) {
          grp.add(makeHighwayAdBillboard(km * 1000));
        }
        if (km === 37) {
          addHanumanJiLandmark(grp);
        }
        if (km === 0) {
          grp.add(makeGantryMesh(65, "BHARAT EXPRESSWAY · 55 KM", "4+4 LANES · MAX 120 KM/H · FASTag MANDATORY", "#15803d", 35.0));
        } else if (km === 5) {
          const sa = T.getPointAtS(5050);
          const pa = M.isoVecToThree({ x: sa.x + sa.nx * (-20.0), y: sa.y + sa.ny * (-20.0), z: sa.z });
          const sb = makeSignMesh("AGRICULTURAL CORRIDOR", "FENCED GREENFIELD EXPRESSWAY", "#1e3a8a", "#ffffff", 5.2, 1.6);
          sb.position.set(pa.x, pa.y, pa.z); sb.rotation.y = sa.yaw; grp.add(sb);
        } else if (km === 10) {
          grp.add(makeGantryMesh(10020, "KM 10 · JAIPUR 240 KM · AGRA 110 KM", "BHARAT EXPRESSWAY · CRUISE AT 120 KM/H", "#15803d", 35.0));
        } else if (km === 16 || km === 17 || km === 36 || km === 37) {
          const targetPlaza = km < 25 ? "TOLL PLAZA 1 (KM 18)" : "TOLL PLAZA 2 (KM 38)";
          const remKm = km < 25 ? (18 - km) : (38 - km);
          const sa = T.getPointAtS(km * 1000 + 80);
          const pa = M.isoVecToThree({ x: sa.x + sa.nx * (-20.0), y: sa.y + sa.ny * (-20.0), z: sa.z });
          const sb = makeSignMesh(`${targetPlaza}`, `AHEAD IN ${remKm} KM · REDUCE SPEED · FASTag / CASH`, "#1e3a8a", "#ffffff", 6.2, 1.8);
          sb.position.set(pa.x, pa.y, pa.z); sb.rotation.y = sa.yaw; grp.add(sb);
        } else if (km === 24) {
          const sa = T.getPointAtS(24450);
          const pa = M.isoVecToThree({ x: sa.x + sa.nx * (-20.0), y: sa.y + sa.ny * (-20.0), z: sa.z });
          const sb = makeSignMesh("KM 25 OVERPASS AHEAD", "GRADE-SEPARATED FLYOVER & INTERCHANGE", "#15803d", "#ffffff", 6.0, 1.75);
          sb.position.set(pa.x, pa.y, pa.z); sb.rotation.y = sa.yaw; grp.add(sb);
        } else if (km === 28 || km === 29) {
          const sa = T.getPointAtS(km * 1000 + 80);
          const pa = M.isoVecToThree({ x: sa.x + sa.nx * (-20.0), y: sa.y + sa.ny * (-20.0), z: sa.z });
          const sb = makeSignMesh(`REST AREA & FUEL ${30 - km} KM`, `HIGHWAY OASIS · FOOD · TOILETS · DIESEL`, "#0369a1", "#ffffff", 6.0, 1.75);
          sb.position.set(pa.x, pa.y, pa.z); sb.rotation.y = sa.yaw; grp.add(sb);
        } else if (km === 45) {
          grp.add(makeGantryMesh(45000, "KM 45 · HIGH-SPEED CRUISE CORRIDOR", "STRAIGHT SECTION · MAX 120 KM/H · KEEP IN LANE", "#1e3a8a", 35.0));
        } else if (km === 49) {
          grp.add(makeGantryMesh(49550, "EXIT KM 50 AHEAD · 450 M", "SERVICE ROAD & LINK ROAD KEEP LEFT", "#15803d", 35.0));
        } else if (km % 4 === 2) {
          const sa = T.getPointAtS(km * 1000 + 180);
          const pa = M.isoVecToThree({ x: sa.x + sa.nx * (-19.6), y: sa.y + sa.ny * (-19.6), z: sa.z });
          const sb = makeSignMesh("MAX 120 KM/H", "CAR/SUV 120 · TRUCK 80 · HELPLINE 1033", "#1e293b", "#fde047", 4.8, 1.5);
          sb.position.set(pa.x, pa.y, pa.z); sb.rotation.y = sa.yaw; grp.add(sb);
        }
      }

      // Left-side commercial developments (strictly on driver's LEFT: +sp.nx, +sp.ny)
      for (let pi = 0; pi < LEFT_COMMERCIAL_PLOTS.length; pi++) {
        const plot = LEFT_COMMERCIAL_PLOTS[pi];
        if (plot.s >= s0 && plot.s < s1) {
          const spPlot = T.getPointAtS(plot.s);
          const profPlot = T.getExpresswayProfileAtS(plot.s);
          buildLeftCommercialPlot(grp, disposables, plot, spPlot, profPlot, spPlot.z);
        }
      }

      // Roadside electric utility poles & wires along left shoulder (every 75 m, skip open forecourts)
      const poleColM = [], poleArmM = [], poleWireM = [];
      for (let ps = s0 + 25; ps < s1; ps += 75) {
        if (isLeftCommercialOpen(ps, 28)) continue;
        const spP = T.getPointAtS(ps);
        const profP = T.getExpresswayProfileAtS(ps);
        const pLat = profP.leftShoulder + 6.5;
        const pz = computeSkirtZ(ps, spP, profP, pLat);
        const p3 = M.isoVecToThree({ x: spP.x + spP.nx * pLat, y: spP.y + spP.ny * pLat, z: pz });
        const qP = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), spP.yaw);
        poleColM.push(new THREE.Matrix4().compose(p3, qP, new THREE.Vector3(1, 1, 1)));
        poleArmM.push(new THREE.Matrix4().compose(new THREE.Vector3(p3.x, p3.y + 6.85, p3.z), qP, new THREE.Vector3(1, 1, 1)));
        poleWireM.push(new THREE.Matrix4().compose(new THREE.Vector3(p3.x, p3.y + 6.95, p3.z), qP, new THREE.Vector3(1, 1, 1)));
      }

      // Km 12 Emergency Bay Props & SOS Box
      if (s0 <= 12000 && s1 >= 12000) {
        const sp12 = T.getPointAtS(12000);
        const p3e = M.isoVecToThree({ x: sp12.x + sp12.nx * (-23.2), y: sp12.y + sp12.ny * (-23.2), z: sp12.z });
        const ebSign = makeSignMesh("EMERGENCY BAY · KM 12", "BREAKDOWN STOP ONLY · SOS 1033", "#1d4ed8", "#ffffff", 5.2, 1.65);
        ebSign.position.set(p3e.x, p3e.y, p3e.z); ebSign.rotation.y = sp12.yaw;
        grp.add(ebSign);
        const sosPillar = new THREE.Mesh(getSharedUnitBox(), canopyOrangeMat);
        sosPillar.scale.set(0.45, 2.1, 0.45);
        sosPillar.position.set(p3e.x, p3e.y + 1.05, p3e.z - 5);
        grp.add(sosPillar);
        for (let hz = -45; hz <= 45; hz += 12) {
          const hp = M.isoVecToThree({ x: sp12.x + sp12.tx * hz + sp12.nx * (-19.2), y: sp12.y + sp12.ty * hz + sp12.ny * (-19.2), z: sp12.z + 0.04 });
          const hm = new THREE.Mesh(getSharedUnitBox(), bollardYellowMat);
          hm.scale.set(0.25, 0.03, 5.5);
          hm.position.set(hp.x, hp.y, hp.z);
          hm.rotation.y = sp12.yaw + 0.55;
          grp.add(hm);
        }
      }

      // Km 18 Toll Plaza 1 & Km 38 Toll Plaza 2 (strict < s1 so boundary chunks never duplicate a plaza)
      for (const pl of T.TOLL_PLAZAS) {
        if (pl.sCenter >= s0 && pl.sCenter < s1) {
          grp.add(buildPlazaGeometry(pl, disposables));
        }
      }

      // Km 25 Flyover Piers, Bridge Deck Beams & Side Concrete Parapets
      if (s0 <= 25080 && s1 >= 24920) {
        const sp25 = T.getPointAtS(25000);
        const flGrp = new THREE.Group();
        const p3 = M.isoVecToThree({ x: sp25.x, y: sp25.y, z: 0 });
        flGrp.position.set(p3.x, 0, p3.z);
        flGrp.rotation.y = sp25.yaw;
        for (const pz of [-28, -10, 10, 28]) {
          for (const px of [-13.8, 0, 13.8]) {
            const pier = new THREE.Mesh(getSharedUnitBox(), concreteDeckMat);
            pier.scale.set(1.45, 8.0, 1.45);
            pier.position.set(px, 4.0, pz);
            flGrp.add(pier);
          }
        }
        for (const px of [-16.0, 16.0]) {
          const par = new THREE.Mesh(getSharedUnitBox(), concreteDeckMat);
          par.scale.set(0.48, 1.0, 130);
          par.position.set(px, 8.65, 0);
          flGrp.add(par);
        }
        grp.add(flGrp);
      }

      // Km 30 Rest Area & Functional Fuel Station
      if (s0 <= 30000 && s1 >= 30000) {
        grp.add(buildRestAreaMesh(disposables));
      }

      // Km 50 Exit Interchange Gantry
      if (s0 <= 50020 && s1 >= 49900) {
        grp.add(makeGantryMesh(49980, "EXIT KM 50 · SERVICE ROAD / TOWN", "EXIT RIGHT LANE · CONTINUE STRAIGHT FOR KM 55 U-TURN", "#15803d", 35.0));
      }

      // Km 55 Turnaround Loop Apron & Outer Guardrail Ring
      if (chunkIdx === numChunks - 1) {
        const ta = T.TURNAROUND;
        const pt55End = T.getPointAtS(totalLen);
        const p3t = M.isoVecToThree({ x: ta.cx, y: ta.cy, z: ta.z });
        const turnDiskGeo = new THREE.CylinderGeometry(ta.radius, ta.radius, 0.08, 36);
        disposables.push(turnDiskGeo);
        const turnDisk = new THREE.Mesh(turnDiskGeo, turnMat);
        turnDisk.position.set(p3t.x, p3t.y + 0.01, p3t.z);
        turnDisk.receiveShadow = true;
        const centerIslGeo = new THREE.CylinderGeometry(ta.islandRadius, ta.islandRadius + 0.3, 0.45, 24);
        disposables.push(centerIslGeo);
        const centerIsl = new THREE.Mesh(centerIslGeo, islandMat);
        centerIsl.position.set(p3t.x, p3t.y + 0.24, p3t.z);
        grp.add(turnDisk, centerIsl);
        grp.add(makeGantryMesh(totalLen - 85, "KM 55 · EXPRESSWAY END · U-TURN LOOP", "TURN AROUND FOR RETURN WESTBOUND EXPRESSWAY", "#1e3a8a", 38.0));

        const nArc = 36;
        const railR = ta.radius + 0.45;
        for (let ai = 0; ai < nArc; ai++) {
          const a0 = (ai / nArc) * Math.PI * 2;
          const a1 = ((ai + 1) / nArc) * Math.PI * 2;
          const am = (a0 + a1) * 0.5;
          const mx = ta.cx + Math.cos(am) * railR;
          const my = ta.cy + Math.sin(am) * railR;
          const fwdEnd = (mx - pt55End.x) * pt55End.tx + (my - pt55End.y) * pt55End.ty;
          const absLatEnd = Math.abs((mx - pt55End.x) * pt55End.nx + (my - pt55End.y) * pt55End.ny);
          if (fwdEnd < -9.5 && absLatEnd < 29.2) continue;
          pushRailSegment(
            M.isoVecToThree({ x: ta.cx + Math.cos(a0) * railR, y: ta.cy + Math.sin(a0) * railR, z: ta.z }),
            M.isoVecToThree({ x: ta.cx + Math.cos(a1) * railR, y: ta.cy + Math.sin(a1) * railR, z: ta.z }),
            false,
            ai % 2 === 0
          );
        }
      }

      // Note: keep im.frustumCulled = false so child InstancedMesh never culls against (0,0,0) geometry origin;
      // the parent chunk group itself is frustum-culled by exact chunk sphere in update().
      const vegPalette = [
        new THREE.Color(0x3a7034),
        new THREE.Color(0x467e3b),
        new THREE.Color(0x2f632b),
        new THREE.Color(0x56873d),
        new THREE.Color(0x4d7738),
        new THREE.Color(0x637d3a),
        new THREE.Color(0x295926),
      ];
      const detailMeshes = [];
      const pendingInst = [];
      const _attachInst = (g, m, list, isVeg, varyColor, isDetail) => {
        if (!list.length) return;
        const im = new THREE.InstancedMesh(g, m, list.length);
        for (let k = 0; k < list.length; k++) {
          im.setMatrixAt(k, list[k]);
          if (varyColor) im.setColorAt(k, vegPalette[(k + chunkIdx) % vegPalette.length]);
        }
        if (varyColor && im.instanceColor) im.instanceColor.needsUpdate = true;
        im.frustumCulled = false;
        im.updateMatrix();
        im.matrixAutoUpdate = false;
        grp.add(im);
        if (isVeg) {
          im.count = Math.max(0, Math.round(list.length * curVegMult));
          localVeg.push({ mesh: im, baseCount: list.length });
        }
        if (isDetail) {
          im.visible = true;
          detailMeshes.push(im);
        }
      };
      const addInst = (g, m, list, isVeg = false, varyColor = false, isDetail = false) => {
        if (!list.length) return;
        // Core road markings/medians/barriers attach immediately; detail & foliage queue incrementally
        if (chunkIdx === 0 || (!isVeg && !isDetail)) {
          _attachInst(g, m, list, isVeg, varyColor, isDetail);
        } else {
          pendingInst.push([g, m, list, isVeg, varyColor, isDetail]);
        }
      };
      addInst(dashGeo, dashMat, dashM);
      addInst(lineWhiteGeo, dashMat, whiteLineM);
      addInst(lineYellowGeo, lineYellowMat, yellowLineM);
      addInst(studGeo, studMat, studM, false, false, true);
      addInst(medianCurbGeo, medianCurbMat, medCurbM);
      addInst(medianWallGeo, medianWallMat, medWallM);
      addInst(barrierGeo, barrierMat, barM);
      addInst(barrierPostGeo, barrierPostMat, barPostM, false, false, true);
      addInst(barrierRefGeo, barrierRefMat, barRefM, false, false, true);
      addInst(delineatorGeo, delineatorMat, delPostM, false, false, true);
      addInst(shrubGeo, shrubMat, shrubM, true, true);
      addInst(poleGeo, poleMat, poleM);
      addInst(armGeo, poleMat, armM);
      addInst(arrowGeo, arrowMat, arrM, false, false, true);
      addInst(fencePostGeo, fenceMat, fencePM, false, false, true);
      addInst(fenceRailGeo, fenceMat, fenceRM, false, false, true);
      if (ApexSim.ENABLE_ROADSIDE_NATURE && ApexSim.RoadsideNature) {
        ApexSim.RoadsideNature.populateChunk({ s0, s1, prof: ringPts[0].prof, ptAtS: T.getPointAtS, computeSkirtZ, M, addInst, isLeftCommercialOpen });
      } else {
        addInst(treeTrunkGeo, treeTrunkMat, trunkM, true, false, true);
        addInst(treeCrownGeo, treeCrownMat, crownM, true, true);
        addInst(acaciaCrownGeo, treeCrownMat, acaciaM, true, true);
      }
      addInst(pylonBodyGeo, pylonMat, pylonBM);
      addInst(pylonArmGeo, pylonMat, pylonAM);
      addInst(poleColGeo, poleConcreteMat, poleColM);
      addInst(poleArmGeo, poleCrossArmMat, poleArmM, false, false, true);
      addInst(poleWireGeo, poleWireMat, poleWireM, false, false, true);

      rootGrp.add(grp);
      return { chunkIdx, group: grp, center3: M.isoVecToThree(T.getPointAtS((s0 + s1) * 0.5)), disposables, localVeg, detailMeshes, pendingInst, _attachInst, detailVis: true, lastUsed: 0 };
    }

    const chunkMeta = [];
    for (let ci = 0; ci < numChunks; ci++) {
      const midPt = T.getPointAtS(Math.min(totalLen, (ci + 0.5) * CHUNK_LEN));
      const c3 = M.isoVecToThree(midPt);
      chunkMeta.push({ chunkIdx: ci, center3: c3, sphere: new THREE.Sphere(c3, 680) });
    }
    const loadedChunks = new Map();
    const MAX_CACHED_CHUNKS = 18;
    let frameSeq = 0;
    let curVegMult = 1.0;

    function disposeChunk(chunkObj) {
      rootGrp.remove(chunkObj.group);
      for (const g of chunkObj.disposables) g.dispose();
      for (const pl of T.TOLL_PLAZAS) {
        if (Math.floor(pl.sCenter / CHUNK_LEN) === chunkObj.chunkIdx) {
          delete activeBarrierGroups[pl.id];
        }
      }
      loadedChunks.delete(chunkObj.chunkIdx);
    }

    function applyChunkVeg(chunkObj) {
      for (const v of chunkObj.localVeg) {
        v.mesh.count = Math.max(0, Math.round(v.baseCount * curVegMult));
      }
    }

    function setVegMult(mult) {
      curVegMult = mult;
      for (const c of loadedChunks.values()) applyChunkVeg(c);
    }

    const initChunk = buildChunk(0);
    loadedChunks.set(0, initChunk);

    let cullStep = 0;
    let lastStreamX = 1e9;
    let lastStreamZ = 1e9;
    let lastCullX = 1e9;
    let lastCullZ = 1e9;
    let lastCullNx = 0;
    let lastCullNz = 0;
    function update(camPos3, gs, detailLevel, sim, camFrustum) {
      frameSeq++;
      // Animate toll boom barriers every frame smoothly
      if (sim && sim.toll && sim.toll.plazas) {
        for (const pl of T.TOLL_PLAZAS) {
          const pivots = activeBarrierGroups[pl.id];
          const pState = sim.toll.plazas[pl.id];
          if (!pivots || !pState) continue;
          for (let li = 0; li < pivots.length; li++) {
            const pv = pivots[li];
            const bp = pv.userData && pv.userData.basePos;
            const brk = pState.broken && pState.broken[li];
            if (brk && brk.active && bp) {
              pv.position.set(bp.x + brk.x, bp.y + brk.y, bp.z + brk.z);
              pv.rotation.set(brk.rx, brk.ry, brk.rz);
            } else {
              if (bp && (pv.position.x !== bp.x || pv.position.y !== bp.y || pv.position.z !== bp.z)) {
                pv.position.set(bp.x, bp.y, bp.z);
              }
              const frac = pState.laneOpenFrac[li] || 0;
              pv.rotation.set(0, 0, -frac * 1.32);
            }
          }
        }
      }

      // Drain queued non-critical instanced layers incrementally (strict 4 ms/frame budget)
      const CHUNK_INST_BUDGET_MS = 4.0;
      const drainStartMs = (typeof performance !== "undefined" && performance.now) ? performance.now() : 0;
      for (const obj of loadedChunks.values()) {
        if (!obj.pendingInst || !obj.pendingInst.length) continue;
        while (obj.pendingInst.length > 0) {
          const item = obj.pendingInst.shift();
          obj._attachInst(item[0], item[1], item[2], item[3], item[4], item[5]);
          if (drainStartMs > 0 && performance.now() - drainStartMs >= CHUNK_INST_BUDGET_MS) break;
        }
        if (drainStartMs > 0 && performance.now() - drainStartMs >= CHUNK_INST_BUDGET_MS) break;
      }

      // Per-frame exact camera frustum culling on already-loaded chunks (0.005ms, eliminates behind-camera draw calls safely)
      const movedFast = Math.hypot(camPos3.x - lastStreamX, camPos3.z - lastStreamZ) > 160;
      cullStep = (cullStep + 1) % 4;
      const doStream = movedFast || cullStep === 1 || frameSeq <= 4;

      if (!doStream) {
        if (camFrustum) {
          const camMoved = Math.abs(camPos3.x - (lastCullX || 1e9)) + Math.abs(camPos3.z - (lastCullZ || 1e9));
          const camRotDelta = Math.abs((camFrustum.planes[0] ? camFrustum.planes[0].normal.x : 0) - lastCullNx) +
                              Math.abs((camFrustum.planes[0] ? camFrustum.planes[0].normal.z : 0) - lastCullNz);
          if (camMoved > 1.2 || camRotDelta > 0.01 || frameSeq <= 8) {
            lastCullX = camPos3.x;
            lastCullZ = camPos3.z;
            lastCullNx = camFrustum.planes[0] ? camFrustum.planes[0].normal.x : 0;
            lastCullNz = camFrustum.planes[0] ? camFrustum.planes[0].normal.z : 0;
            for (const obj of loadedChunks.values()) {
              const meta = chunkMeta[obj.chunkIdx];
              const vis = obj._inRange && camFrustum.intersectsSphere(meta.sphere);
              obj.group.visible = vis;
              if (vis && obj.detailMeshes) {
                const dx = camPos3.x - meta.center3.x, dz = camPos3.z - meta.center3.z;
                const wantDetail = (dx * dx + dz * dz) <= 302500; // <= 550m
                if (obj.detailVis !== wantDetail) {
                  obj.detailVis = wantDetail;
                  for (let di = 0; di < obj.detailMeshes.length; di++) obj.detailMeshes[di].visible = wantDetail;
                }
              }
            }
          }
        }
        return;
      }

      lastStreamX = camPos3.x;
      lastStreamZ = camPos3.z;
      const drawDist = (gs && gs.drawDistance) || 1200;
      const activeR = Math.min(Math.max(drawDist + 140, 1000), 1220);
      const activeR2 = activeR * activeR;
      const maxBuildPerFrame = 1;
      let builtThisFrame = 0;

      for (let ci = 0; ci < numChunks; ci++) {
        const meta = chunkMeta[ci];
        const dx = camPos3.x - meta.center3.x;
        const dz = camPos3.z - meta.center3.z;
        const inRange = (dx * dx + dz * dz) <= activeR2;
        let obj = loadedChunks.get(ci);

        if (inRange) {
          if (!obj) {
            if (builtThisFrame >= maxBuildPerFrame && frameSeq > 4) continue;
            obj = buildChunk(ci);
            obj.group.traverse((o) => {
              if ((o.isMesh || o.isInstancedMesh) && !o.userData?.dynamic) {
                o.updateMatrix();
                o.matrixAutoUpdate = false;
              }
            });
            applyChunkVeg(obj);
            loadedChunks.set(ci, obj);
            builtThisFrame++;
          }
          obj.lastUsed = frameSeq;
          obj._inRange = true;
          const vis = !camFrustum || camFrustum.intersectsSphere(meta.sphere);
          obj.group.visible = vis;
          if (vis && obj.detailMeshes) {
            const wantDetail = (dx * dx + dz * dz) <= 302500;
            if (obj.detailVis !== wantDetail) {
              obj.detailVis = wantDetail;
              for (let di = 0; di < obj.detailMeshes.length; di++) obj.detailMeshes[di].visible = wantDetail;
            }
          }
        } else if (obj) {
          obj._inRange = false;
          obj.group.visible = false;
        }
      }

      if (loadedChunks.size > MAX_CACHED_CHUNKS) {
        const evictList = [];
        for (const c of loadedChunks.values()) {
          if (!c._inRange) evictList.push(c);
        }
        evictList.sort((a, b) => a.lastUsed - b.lastUsed);
        while (loadedChunks.size > MAX_CACHED_CHUNKS && evictList.length > 0) {
          disposeChunk(evictList.shift());
        }
      }
      void detailLevel;
      void plasterTex;
      void asphaltTex;
    }

    return { update, setVegMult };
  }

  ApexSim.WorldBuilder = {
    buildWorld,
  };
})(window);
