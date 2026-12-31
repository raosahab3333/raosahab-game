(function (global) {
  "use strict";

  const ApexSim = (global.ApexSim = global.ApexSim || {});
  const M = ApexSim.Math;
  const _tmpTrafficPt = {};
  const _tmpTrafficPtAhead = {};

  // Streaming & LOD distances (metres)
  const MAX_VISIBLE_DIST = 620;
  const SPAWN_MIN_AHEAD = 460;
  const SPAWN_MAX_AHEAD = 610;
  const DESPAWN_AHEAD = 660;
  const DESPAWN_BEHIND = 260;
  const LOD2_ENTER_DIST = 175;
  const LOD2_EXIT_DIST = 195;
  const LOD3_ENTER_DIST = 82;
  const LOD3_EXIT_DIST = 94;
  const SPATIAL_CELL_M = 40;

  // Road-type traffic profiles (Expressway active now; Village/Narrow ready for future maps)
  const ROAD_PROFILES = {
    expressway: {
      lanesPerDir: 4,
      medianHalfW: 1.75,
      laneWidth: 3.45,
      speedMult: 1.0,
      allowOvertake: true,
      maxVehicles: 26,
      // Weighted categories for realistic Indian expressway mix
      weights: { suv: 20, sedan: 20, hatchback: 22, truck: 14, bus: 8, motorbike: 10, ev: 4, emergency: 2 },
    },
    village: {
      lanesPerDir: 1,
      medianHalfW: 0.0,
      laneWidth: 3.1,
      speedMult: 0.52,
      allowOvertake: false,
      maxVehicles: 12,
      weights: { hatchback: 24, motorbike: 34, rickshaw: 24, truck: 10, suv: 8 },
    },
    narrow: {
      lanesPerDir: 1,
      medianHalfW: 0.0,
      laneWidth: 2.7,
      speedMult: 0.42,
      allowOvertake: false,
      maxVehicles: 8,
      weights: { motorbike: 45, rickshaw: 35, hatchback: 20 },
    },
  };

  // Base cruising speeds (km/h), acceleration/braking rates & preferred lanes (0 = fastest right, 3 = slowest left)
  const CATEGORY_SPECS = {
    suv:       { minKmh: 84, maxKmh: 114, accel: 3.1, decel: 8.2, minLane: 0, maxLane: 2, canOvertake: true,  mass: 2100 },
    sedan:     { minKmh: 80, maxKmh: 108, accel: 3.0, decel: 8.0, minLane: 0, maxLane: 2, canOvertake: true,  mass: 1550 },
    ev:        { minKmh: 78, maxKmh: 104, accel: 3.4, decel: 8.2, minLane: 0, maxLane: 2, canOvertake: true,  mass: 1750 },
    emergency: { minKmh: 88, maxKmh: 118, accel: 3.3, decel: 8.4, minLane: 0, maxLane: 1, canOvertake: true,  mass: 2300 },
    hatchback: { minKmh: 68, maxKmh: 94,  accel: 2.6, decel: 7.4, minLane: 1, maxLane: 3, canOvertake: true,  mass: 1100 },
    motorbike: { minKmh: 58, maxKmh: 84,  accel: 3.2, decel: 7.8, minLane: 2, maxLane: 3, canOvertake: true,  mass: 220  },
    bus:       { minKmh: 56, maxKmh: 74,  accel: 1.5, decel: 5.5, minLane: 2, maxLane: 3, canOvertake: false, mass: 9500 },
    truck:     { minKmh: 48, maxKmh: 66,  accel: 1.2, decel: 5.0, minLane: 2, maxLane: 3, canOvertake: false, mass: 12000 },
    rickshaw:  { minKmh: 38, maxKmh: 52,  accel: 1.9, decel: 6.2, minLane: 3, maxLane: 3, canOvertake: false, mass: 480  },
  };

  function classifyNode(name) {
    const n = (name || "").toLowerCase();
    if (n.includes("hatchback")) return "hatchback";
    if (n.includes("luxury")) return "sedan";
    if (n.includes("suv")) return "suv";
    if (n.includes("truck") || n.includes("tractor")) return "truck";
    if (n.includes("bus")) return "bus";
    if (n.includes("rickshaw")) return "rickshaw";
    if (n.includes("motorbike")) return "motorbike";
    if (n.includes("emergency")) return "emergency";
    if (n.includes("ev_")) return "ev";
    return null;
  }

  const PERSONALITIES = {
    cautious:   { speedMult: 0.88, gapMult: 1.35, accelMult: 0.85, overtakeChance: 0.25 },
    normal:     { speedMult: 1.00, gapMult: 1.00, accelMult: 1.00, overtakeChance: 0.65 },
    aggressive: { speedMult: 1.12, gapMult: 0.78, accelMult: 1.20, overtakeChance: 0.95 },
  };

  function pickPersonality(cat) {
    if (cat === "truck" || cat === "bus" || cat === "rickshaw") {
      return Math.random() < 0.45 ? "cautious" : "normal";
    }
    const r = Math.random();
    return r < 0.25 ? "cautious" : r < 0.80 ? "normal" : "aggressive";
  }

  function laneCenterOffset(laneIdx, dir, profile) {
    const dAbs = profile.medianHalfW + (laneIdx + 0.5) * profile.laneWidth;
    return dir * dAbs;
  }

  /**
   * Builds a lightweight 24-triangle LOD 1 silhouette mesh matching the vehicle's exact dimensions and colour.
   */
  let _sharedLod1Box = null;
  let _sharedLod1GlassMat = null;
  function createLod1Silhouette(length, width, height, colorHex, cat) {
    if (!_sharedLod1Box) _sharedLod1Box = new THREE.BoxGeometry(1, 1, 1);
    if (!_sharedLod1GlassMat) _sharedLod1GlassMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
    const grp = new THREE.Group();
    const bodyMat = new THREE.MeshLambertMaterial({ color: colorHex });
    const glassMat = _sharedLod1GlassMat;

    const isTall = cat === "bus" || cat === "truck";
    const lowerH = isTall ? height * 0.72 : height * 0.52;
    const lowerMesh = new THREE.Mesh(_sharedLod1Box, bodyMat);
    lowerMesh.scale.set(width * 0.94, lowerH, length * 0.96);
    lowerMesh.position.y = lowerH * 0.5 + 0.12;
    grp.add(lowerMesh);

    if (cat !== "motorbike") {
      const cabH = height - lowerH - 0.12;
      if (cabH > 0.12) {
        const cabLen = isTall ? length * 0.88 : length * 0.52;
        const cabMesh = new THREE.Mesh(_sharedLod1Box, isTall ? bodyMat : glassMat);
        cabMesh.scale.set(width * 0.84, cabH, cabLen);
        cabMesh.position.y = lowerH + cabH * 0.5 + 0.10;
        cabMesh.position.z = isTall ? 0 : length * 0.05;
        grp.add(cabMesh);
      }
    }
    return grp;
  }

  /**
   * Loads india_traffic.glb once, extracts all 31 individual vehicle templates,
   * and manages a pooled 3-LOD Indian highway traffic system.
   */
  function createTrafficSystem(scene) {
    const root = new THREE.Group();
    root.name = "TrafficRoot";
    scene.add(root);

    const state = {
      ready: false,
      loading: false,
      enabled: true,
      profileName: "expressway",
      maxActive: 26,
      prototypes: [],
      byCategory: {},
      pool: [],
      spatialCells: new Map(),
      lastSpawnCheck: 1.0,
      initialized: false,
      nightMode: false,
      simTime: 0,
      frameCounter: 0,
      plazaGateTimers: {}, // plazaId_laneIdx -> remaining open seconds for AI-only toll passes
    };

    function extractFleetFromGltf(gltf) {
      const glbScene = gltf.scene;
      glbScene.updateMatrixWorld(true);

      const container = glbScene.getObjectByName("IN_TRAFFIC_CARS") || glbScene;
      const candidates = container.children.slice();

      for (const node of candidates) {
        const cat = classifyNode(node.name);
        if (!cat) continue;

        const worldScale = new THREE.Vector3();
        node.getWorldScale(worldScale);
        let unitScale = Math.abs(worldScale.x) > 1e-4 ? Math.abs(worldScale.x) : 1.0;

        const clone = node.clone(true);
        const wrap = new THREE.Group();
        wrap.scale.setScalar(unitScale);
        wrap.add(clone);
        wrap.updateMatrixWorld(true);

        let wBox = new THREE.Box3().setFromObject(wrap);
        let wSize = new THREE.Vector3();
        wBox.getSize(wSize);
        if (Math.max(wSize.x, wSize.y, wSize.z) > 25) {
          unitScale *= 0.01;
          wrap.scale.setScalar(unitScale);
          wrap.updateMatrixWorld(true);
          wBox = new THREE.Box3().setFromObject(wrap);
        }
        const wCenter = new THREE.Vector3();
        wBox.getCenter(wCenter);
        clone.position.set(-wCenter.x / unitScale, -wBox.min.y / unitScale, -wCenter.z / unitScale);
        wrap.updateMatrixWorld(true);

        const wheels = { all: [] };
        let frontSumZ = 0, frontCnt = 0, rearSumZ = 0, rearCnt = 0;
        let frontSumX = 0, rearSumX = 0;
        let dominantColor = new THREE.Color(0x475569);
        let foundBodyColor = false;
        const tmpB = new THREE.Box3();
        const tmpC = new THREE.Vector3();

        wrap.traverse((obj) => {
          const nm = (obj.name || "").toLowerCase();
          if (obj.isMesh) {
            obj.castShadow = false;
            obj.receiveShadow = false;
            if (obj.material) {
              const mName = (obj.material.name || "").toLowerCase();
              if (!foundBodyColor && !mName.includes("wheel") && !mName.includes("light") && !mName.includes("glass")) {
                if (obj.material.color) {
                  dominantColor = obj.material.color.clone();
                  foundBodyColor = true;
                }
              }
            }
          }
          if (obj.parent === clone && (nm.includes("wheel") || nm.includes("front") || nm.includes("rear") || nm.includes("back"))) {
            tmpB.setFromObject(obj);
            tmpB.getCenter(tmpC);
            wheels.all.push({
              node: obj,
              isFront: nm.includes("front"),
              radius: Math.max(0.18, (tmpB.max.y - tmpB.min.y) * 0.5),
            });
            if (nm.includes("front")) {
              frontSumZ += tmpC.z; frontSumX += tmpC.x; frontCnt++;
            } else if (nm.includes("rear") || nm.includes("back")) {
              rearSumZ += tmpC.z; rearSumX += tmpC.x; rearCnt++;
            }
          }
        });

        let alignRotY = 0;
        if (frontCnt > 0 && rearCnt > 0) {
          const dz = (frontSumZ / frontCnt) - (rearSumZ / rearCnt);
          const dx = (frontSumX / frontCnt) - (rearSumX / rearCnt);
          alignRotY = Math.PI - Math.atan2(dx, dz);
        }

        const protoRoot = new THREE.Group();
        const aligned = new THREE.Group();
        aligned.rotation.y = alignRotY;
        aligned.add(wrap);
        protoRoot.add(aligned);
        protoRoot.updateMatrixWorld(true);

        const preBox = new THREE.Box3().setFromObject(protoRoot);
        const preCenter = new THREE.Vector3();
        preBox.getCenter(preCenter);
        aligned.position.set(-preCenter.x, -preBox.min.y, -preCenter.z);
        protoRoot.updateMatrixWorld(true);

        const finalBox = new THREE.Box3().setFromObject(protoRoot);
        const finalSize = new THREE.Vector3();
        finalBox.getSize(finalSize);

        const avgWheelR = wheels.all.length
          ? wheels.all.reduce((s, w) => s + w.radius, 0) / wheels.all.length
          : 0.34;

        const length = Math.max(1.8, finalSize.z);
        const width = Math.max(0.7, finalSize.x);
        const height = Math.max(1.0, finalSize.y);
        const lod1Proto = createLod1Silhouette(length, width, height, dominantColor.getHex(), cat);

        // Convert traffic prototype materials to shared MeshLambertMaterial (cuts PBR shader cost & compile spikes; player cars untouched)
        const _lambertCache = new Map();
        protoRoot.traverse((obj) => {
          if (!obj.isMesh || !obj.material) return;
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          const outMats = mats.map((m) => {
            if (!m || m.isMeshLambertMaterial || m.isMeshBasicMaterial) return m;
            const key = m.uuid;
            let lm = _lambertCache.get(key);
            if (!lm) {
              lm = new THREE.MeshLambertMaterial({
                name: m.name || "",
                color: m.color ? m.color.clone() : new THREE.Color(0xffffff),
                map: m.map || null,
                transparent: !!m.transparent,
                opacity: m.opacity !== undefined ? m.opacity : 1,
                side: m.side,
                emissive: m.emissive ? m.emissive.clone() : new THREE.Color(0x000000),
                emissiveIntensity: m.emissiveIntensity || 0,
                vertexColors: !!m.vertexColors,
              });
              _lambertCache.set(key, lm);
            }
            return lm;
          });
          obj.material = Array.isArray(obj.material) ? outMats : outMats[0];
          obj.castShadow = false;
          obj.receiveShadow = false;
        });

        const proto = {
          id: node.name,
          category: cat,
          protoRoot,
          lod1Proto,
          length,
          width,
          height,
          wheelRadius: avgWheelR,
          hasWheels: wheels.all.length > 0,
        };
        state.prototypes.push(proto);
        if (!state.byCategory[cat]) state.byCategory[cat] = [];
        state.byCategory[cat].push(proto);
      }

      state.ready = state.prototypes.length > 0;
      if (state.ready) {
        buildPool();
      }
    }

    function createPooledInstance(proto) {
      const group = new THREE.Group();
      const detailMesh = proto.protoRoot.clone(true);
      const lod1Mesh = proto.lod1Proto.clone(false);
      lod1Mesh.visible = false;
      detailMesh.visible = false;
      group.add(detailMesh, lod1Mesh);
      group.visible = false;
      root.add(group);

      const spinWheels = [];
      const frontWheels = [];
      const lightMats = [];
      detailMesh.traverse((obj) => {
        const nm = (obj.name || "").toLowerCase();
        if (obj.isMesh && obj.material) {
          const mName = (obj.material.name || "").toLowerCase();
          if (mName.includes("light")) {
            // Clone once per pooled vehicle so brake lights glow independently at LOD 3
            const cm = obj.material.clone();
            cm.emissive = new THREE.Color(0xff2222);
            cm.emissiveIntensity = 0;
            obj.material = cm;
            lightMats.push(cm);
          }
        }
        if (obj.children && obj.children.length > 0 &&
            (nm.includes("wheel") || nm.endsWith("_front") || nm.endsWith("_rear"))) {
          spinWheels.push(obj);
          if (nm.includes("front")) frontWheels.push(obj);
        }
      });

      const steerPivots = [];
      for (const fw of frontWheels) {
        if (fw.parent) {
          const piv = new THREE.Group();
          fw.parent.add(piv);
          piv.add(fw);
          steerPivots.push(piv);
        }
      }

      return {
        proto,
        group,
        detailMesh,
        lod1Mesh,
        lightMats,
        spinWheels,
        steerPivots,
        lodLevel: 0, // 0 = hidden, 1 = distant silhouette, 2 = medium, 3 = near full
        active: false,
        _placed: false,
        s: 0,
        d: 0,
        dir: 1,
        laneIdx: 2,
        targetLaneIdx: 2,
        speedMps: 0,
        desiredSpeedMps: 20,
        braking: false,
        wasBraking: false,
        wheelSpin: 0,
        steerAngle: 0,
        overtakeCooldown: 0,
        tollWaitTimer: 0,
        assignedTollLane: -1,
        speedPhase: Math.random() * Math.PI * 2,
        personality: "normal",
        indicatorDir: 0,
        crashStopTimer: 0,
        worldPos: { x: 0, y: 0, z: 0 },
        yaw: 0,
      };
    }

    function pickWeightedCategory(profile) {
      const weights = profile.weights || ROAD_PROFILES.expressway.weights;
      let total = 0;
      const entries = [];
      for (const cat of Object.keys(weights)) {
        if (state.byCategory[cat] && state.byCategory[cat].length) {
          total += weights[cat];
          entries.push([cat, total]);
        }
      }
      if (!entries.length) {
        const cats = Object.keys(state.byCategory);
        return cats[Math.floor(Math.random() * cats.length)];
      }
      const r = Math.random() * total;
      for (let i = 0; i < entries.length; i++) {
        if (r <= entries[i][1]) return entries[i][0];
      }
      return entries[entries.length - 1][0];
    }

    function ensurePoolSize(targetCount) {
      const profile = ROAD_PROFILES[state.profileName] || ROAD_PROFILES.expressway;
      if (!Object.keys(state.byCategory).length) return;
      while (state.pool.length < targetCount) {
        const cat = pickWeightedCategory(profile);
        const list = state.byCategory[cat];
        const proto = list[Math.floor(Math.random() * list.length)];
        state.pool.push(createPooledInstance(proto));
      }
    }

    function buildPool() {
      ensurePoolSize(Math.max(28, state.maxActive));
    }

    async function loadTrafficPack() {
      if (state.loading || state.ready) return;
      state.loading = true;
      const url = "assets/vehicles/india_traffic.glb";
      const loader = new THREE.GLTFLoader();

      const parseBuf = (buf) => {
        const basePath = url.substring(0, url.lastIndexOf("/") + 1);
        loader.parse(buf, basePath, (gltf) => {
          extractFleetFromGltf(gltf);
          state.loading = false;
          // Prewarm ALL traffic prototype shaders immediately after load (avoids mid-drive spawn freezes)
          try {
            const rApp = ApexSim.app && ApexSim.app.getRenderer ? ApexSim.app.getRenderer() : null;
            if (rApp && typeof rApp.prewarmTraffic === "function") {
              rApp.prewarmTraffic(state.prototypes, state.pool);
            }
          } catch (_) {}
        }, (err) => {
          console.warn("Traffic GLB parse failed:", err);
          state.loading = false;
        });
      };

      try {
        if (typeof caches !== "undefined") {
          try {
            const cache = await caches.open("bharatdrive-glb-v2");
            const cached = await cache.match(url);
            if (cached) {
              const buf = await cached.arrayBuffer();
              if (buf.byteLength > 1000000) {
                parseBuf(buf);
                return;
              }
            }
          } catch (_) {}
        }

        const useGz = typeof DecompressionStream !== "undefined";
        const r2Url = (ApexSim.AssetConfig && ApexSim.AssetConfig.R2_BASE)
          ? `${ApexSim.AssetConfig.resolve(url, true)}${useGz ? ".gz" : ""}`
          : null;
        const cdnUrl = r2Url || `https://cdn.jsdelivr.net/gh/raosahab3333/raosahab-game@ee6459a/${url}${useGz ? ".gz" : ""}`;
        let resp = null;
        try {
          resp = await fetch(cdnUrl);
          if (!resp.ok) resp = null;
        } catch (_) { resp = null; }

        if (!resp) resp = await fetch(useGz ? `${url}.gz` : url);
        if (!resp.ok) resp = await fetch(url);
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);

        let finalBuf;
        if (resp.url.endsWith(".gz") && typeof DecompressionStream !== "undefined") {
          const ds = new DecompressionStream("gzip");
          finalBuf = await new Response(resp.body.pipeThrough(ds)).arrayBuffer();
        } else {
          finalBuf = await resp.arrayBuffer();
        }

        if (typeof caches !== "undefined") {
          caches.open("bharatdrive-glb-v2").then((cache) =>
            cache.put(url, new Response(finalBuf, { headers: { "Content-Type": "model/gltf-binary" } }))
          ).catch(() => {});
        }
        parseBuf(finalBuf);
      } catch (err) {
        console.warn("Traffic GLB load skipped:", err);
        state.loading = false;
      }
    }

    function pickDesiredSpeed(cat, profile) {
      const sp = CATEGORY_SPECS[cat] || CATEGORY_SPECS.hatchback;
      const kmh = sp.minKmh + Math.random() * (sp.maxKmh - sp.minKmh);
      return (kmh / 3.6) * profile.speedMult;
    }

    function rebuildSpatialGrid() {
      for (const arr of state.spatialCells.values()) arr.length = 0;
      for (let i = 0; i < state.pool.length; i++) {
        const v = state.pool[i];
        if (!v.active) continue;
        const cell = Math.floor(v.s / SPATIAL_CELL_M);
        let bucket = state.spatialCells.get(cell);
        if (!bucket) {
          bucket = [];
          state.spatialCells.set(cell, bucket);
        }
        bucket.push(v);
      }
    }

    function isLaneClear(sCheck, dCheck, dirCheck, minBack, minAhead, ignoreVeh, playerS, playerD, playerOk) {
      const baseCell = Math.floor(sCheck / SPATIAL_CELL_M);
      const cellSpan = Math.ceil(Math.max(minBack, minAhead) / SPATIAL_CELL_M) + 1;
      for (let c = baseCell - cellSpan; c <= baseCell + cellSpan; c++) {
        const bucket = state.spatialCells.get(c);
        if (!bucket) continue;
        for (let k = 0; k < bucket.length; k++) {
          const o = bucket[k];
          if (o === ignoreVeh) continue;
          if (Math.abs(o.d - dCheck) > 2.3) continue;
          const ds = (o.s - sCheck) * dirCheck;
          if (ds > -minBack && ds < minAhead) return false;
        }
      }
      if (playerOk && Math.abs(playerD - dCheck) < 2.5) {
        const dsP = (playerS - sCheck) * dirCheck;
        if (dsP > -minBack && dsP < minAhead) return false;
      }
      return true;
    }

    function activateVehicleAt(v, s, laneIdx, dir, profile, leaderSpeedOpt) {
      v.active = true;
      v._placed = false;
      v.dir = dir;
      v.laneIdx = laneIdx;
      v.targetLaneIdx = laneIdx;
      v.d = laneCenterOffset(laneIdx, dir, profile);
      v.s = s;
      v.personality = pickPersonality(v.proto.category);
      const pSpec = PERSONALITIES[v.personality] || PERSONALITIES.normal;
      v.desiredSpeedMps = pickDesiredSpeed(v.proto.category, profile) * pSpec.speedMult;
      v.speedMps = leaderSpeedOpt != null ? Math.min(v.desiredSpeedMps, leaderSpeedOpt) : v.desiredSpeedMps;
      v.braking = false;
      v.wasBraking = false;
      v.indicatorDir = 0;
      v.crashStopTimer = 0;
      v.steerAngle = 0;
      v.overtakeCooldown = 3.5 + Math.random() * 5.0;
      v.tollWaitTimer = 0;
      v.assignedTollLane = -1;
      v.lodLevel = 0;
      v.group.visible = false;
    }

    function spawnAroundPlayer(playerS, playerD, playerOk) {
      const profile = ROAD_PROFILES[state.profileName] || ROAD_PROFILES.expressway;
      const maxLen = ApexSim.Track.EXPRESSWAY_LENGTH_M;
      let activeCount = 0;
      for (let i = 0; i < state.pool.length; i++) {
        if (state.pool[i].active) activeCount++;
      }
      if (activeCount >= state.maxActive) return;

      // Initial load (or full repopulation if returning to Home): populate 16m..740m in BOTH directions
      if (!state.initialized || activeCount < Math.floor(state.maxActive * 0.45)) {
        state.initialized = true;
        let cursorFwd = playerS < 120 ? 18 : Math.max(18, playerS - 240);
        let cursorRev = playerS < 120 ? 32 : Math.max(28, playerS + 45);
        let placed = 0;
        for (let i = 0; i < state.pool.length && activeCount < state.maxActive; i++) {
          const v = state.pool[i];
          if (v.active) continue;
          const dir = (placed % 2 === 0) ? 1 : -1;
          const sp = CATEGORY_SPECS[v.proto.category] || CATEGORY_SPECS.hatchback;
          const laneIdx = Math.min(profile.lanesPerDir - 1, sp.minLane + Math.floor(Math.random() * (sp.maxLane - sp.minLane + 1)));
          const sPos = dir === 1 ? cursorFwd : cursorRev;
          if (sPos > maxLen - 200 || sPos > playerS + 740) {
            placed++;
            continue;
          }
          // Skip inside toll plaza gate boxes
          if (Math.abs(sPos - 18000) < 40 || Math.abs(sPos - 38000) < 40) {
            if (dir === 1) cursorFwd += 80; else cursorRev += 80;
            continue;
          }
          const dTarget = laneCenterOffset(laneIdx, dir, profile);
          if (isLaneClear(sPos, dTarget, dir, 24, 30, null, playerS, playerD, playerOk)) {
            activateVehicleAt(v, sPos, laneIdx, dir, profile, null);
            activeCount++;
            placed++;
            // Realistic Indian highway platoons: denser near Home/foreground, wider gaps further out
            const nearWindow = sPos < playerS + 260;
            const step = nearWindow
              ? (24 + Math.random() * 24)
              : ((Math.random() < 0.60) ? (28 + Math.random() * 22) : (70 + Math.random() * 60));
            if (dir === 1) cursorFwd += step; else cursorRev += step;
          } else {
            if (dir === 1) cursorFwd += 26; else cursorRev += 26;
          }
        }
        return;
      }

      // Continuous bidirectional streaming:
      // - dir = -1 (oncoming) spawns beyond LOD1 horizon ahead (530..750m)
      // - dir = +1 (same carriageway) spawns behind (-290..-150m, or 16..55m near Home) AND ahead (530..750m)
      for (let i = 0; i < state.pool.length && activeCount < state.maxActive; i++) {
        const v = state.pool[i];
        if (v.active) continue;

        const dir = (Math.random() < 0.52) ? 1 : -1;
        const sp = CATEGORY_SPECS[v.proto.category] || CATEGORY_SPECS.hatchback;
        const laneIdx = Math.min(profile.lanesPerDir - 1, sp.minLane + Math.floor(Math.random() * (sp.maxLane - sp.minLane + 1)));
        const dTarget = laneCenterOffset(laneIdx, dir, profile);

        let spawnS;
        if (dir === 1 && Math.random() < 0.55) {
          spawnS = playerS < 180
            ? (16 + Math.random() * 44)
            : (playerS - 290 + Math.random() * 140);
        } else {
          spawnS = playerS + SPAWN_MIN_AHEAD + Math.random() * (SPAWN_MAX_AHEAD - SPAWN_MIN_AHEAD);
        }
        if (spawnS < 14 || spawnS > maxLen - 180) continue;
        if (Math.abs(spawnS - 18000) < 110 || Math.abs(spawnS - 38000) < 110) continue;
        if (!isLaneClear(spawnS, dTarget, dir, 32, 38, null, playerS, playerD, playerOk)) continue;

        activateVehicleAt(v, spawnS, laneIdx, dir, profile, null);
        activeCount++;
      }
    }

    function getNearestPlazaInfo(s) {
      const plazas = ApexSim.Track && ApexSim.Track.TOLL_PLAZAS;
      if (!plazas) return null;
      for (let i = 0; i < plazas.length; i++) {
        if (Math.abs(s - plazas[i].sCenter) < 165) return plazas[i];
      }
      return null;
    }

    const _tmpCamFwd = new THREE.Vector3();
    const _tmpUnitX = { x: 1, y: 0, z: 0 };
    const _tmpPFwd = { x: 1, y: 0, z: 0 };
    function update(dt, sim, camPos3, camObj) {
      if (!state.enabled || !state.ready || !sim || sim.paused) return;
      const clampedDt = Math.min(dt, 0.05);
      state.simTime += clampedDt;
      state.frameCounter++;
      const profile = ROAD_PROFILES[state.profileName] || ROAD_PROFILES.expressway;
      const maxLen = ApexSim.Track.EXPRESSWAY_LENGTH_M;

      // Update AI-only toll gate timers
      for (const k in state.plazaGateTimers) {
        state.plazaGateTimers[k] -= clampedDt;
        if (state.plazaGateTimers[k] <= 0) delete state.plazaGateTimers[k];
      }

      const exp = ApexSim.Track.sampleExpressway ? ApexSim.Track.sampleExpressway(sim.pos.x, sim.pos.y) : null;
      const near = exp || (ApexSim.Track.getSurfaceInfo ? ApexSim.Track.getSurfaceInfo(sim.pos.x, sim.pos.y) : null);
      const onExp = !!(near && typeof near.sDist === "number" && typeof near.signedLat === "number" &&
        (near.roadType === "expressway" || near.roadType === "shoulder" || near.roadType === "median"));
      const playerS = onExp ? near.sDist : Math.max(0, sim.pos.x);
      const playerD = onExp ? near.signedLat : 0;
      const playerOk = onExp;

      // Despawn vehicles well beyond the visible streaming horizon
      for (let i = 0; i < state.pool.length; i++) {
        const v = state.pool[i];
        if (!v.active) continue;
        const relS = v.s - playerS;
        if (relS > DESPAWN_AHEAD || relS < -DESPAWN_BEHIND || v.s < 8 || v.s > maxLen - 140) {
          v.active = false;
          v.lodLevel = 0;
          v.group.visible = false;
        }
      }

      if ((state.frameCounter & 3) === 0) rebuildSpatialGrid();

      state.lastSpawnCheck += clampedDt;
      if (state.lastSpawnCheck > 0.45) {
        state.lastSpawnCheck = 0;
        spawnAroundPlayer(playerS, playerD, playerOk);
      }

      const camX = camPos3 ? camPos3.x : 0;
      const camZ = camPos3 ? camPos3.z : 0;
      let hasCamFwd = false;
      let camFwdX = 0;
      let camFwdZ = -1;
      if (camObj && typeof camObj.getWorldDirection === "function") {
        camObj.getWorldDirection(_tmpCamFwd);
        const hLen = Math.hypot(_tmpCamFwd.x, _tmpCamFwd.z);
        if (hLen > 1e-4) {
          camFwdX = _tmpCamFwd.x / hLen;
          camFwdZ = _tmpCamFwd.z / hLen;
          hasCamFwd = true;
        }
      }
      const pFwdOnce = playerOk ? M.quatRotateVec(sim.quat, _tmpUnitX, _tmpPFwd) : null;
      const pHalfLatOnce = pFwdOnce ? (1.15 + Math.abs(pFwdOnce.y) * 1.4) : 1.15;
      const lodScale = Math.max(0.45, Math.min(1.0, Number(ApexSim._trafficLodScale) || 1.0));
      const l2Enter = LOD2_ENTER_DIST * lodScale;
      const l2Exit = LOD2_EXIT_DIST * lodScale;
      const l3Enter = LOD3_ENTER_DIST * lodScale;
      const l3Exit = LOD3_EXIT_DIST * lodScale;
      const gfxPreset = String(ApexSim._gfxPreset || "medium");
      const minW = Math.min(global.screen ? global.screen.width : 1280, global.innerWidth || 1280);
      const isMobTraffic = !!(document.body && document.body.classList.contains("mobile-mode")) ||
        (typeof navigator !== "undefined" && navigator.maxTouchPoints > 0 && minW <= 900);
      const maxDetailCars = gfxPreset === "low" ? 4 : (isMobTraffic ? 6 : 10);
      let detailCarsShown = 0;

      for (let i = 0; i < state.pool.length; i++) {
        const v = state.pool[i];
        if (!v.active) continue;

        if (v.overtakeCooldown > 0) v.overtakeCooldown -= clampedDt;
        const catSpec = CATEGORY_SPECS[v.proto.category] || CATEGORY_SPECS.hatchback;
        const pSpec = PERSONALITIES[v.personality] || PERSONALITIES.normal;

        // Throttle AI neighbor checks for far LOD 1 vehicles (update every 4th frame)
        const isFarLod = v.lodLevel === 1;
        const runAi = !isFarLod || ((i + state.frameCounter) & 3) === 0;

        let minGap = 999;
        let leaderSpeed = v.desiredSpeedMps;
        const myCell = Math.floor(v.s / SPATIAL_CELL_M);

        if (runAi) {
          for (let c = myCell - 2; c <= myCell + 2; c++) {
            const bucket = state.spatialCells.get(c);
            if (!bucket) continue;
            for (let k = 0; k < bucket.length; k++) {
              const o = bucket[k];
              if (o === v) continue;
              if (Math.abs(o.d - v.d) > 2.2) continue;
              const ds = (o.s - v.s) * v.dir;
              if (ds > 0) {
                const gap = ds - (v.proto.length + o.proto.length) * 0.5;
                if (gap < minGap) {
                  minGap = gap;
                  leaderSpeed = o.speedMps;
                }
              }
            }
          }

          v._cachedMinGap = minGap;
          v._cachedLeaderSpeed = leaderSpeed;
        } else {
          minGap = v._cachedMinGap !== undefined ? v._cachedMinGap : 999;
          leaderSpeed = v._cachedLeaderSpeed !== undefined ? v._cachedLeaderSpeed : v.desiredSpeedMps;
        }

        // Always check player obstacle every frame within 110m so AI never misses a crashed/stopped player
        if (playerOk && Math.abs(playerS - v.s) < 115) {
          if (Math.abs(playerD - v.d) < v.proto.width * 0.5 + pHalfLatOnce + 0.35) {
            const dsP = (playerS - v.s) * v.dir;
            if (dsP > 0 && dsP < 110) {
              const gapP = dsP - (v.proto.length + 4.8) * 0.5;
              if (gapP < minGap) {
                minGap = gapP;
                const pAlong = (sim.vel ? sim.vel.x * v.dir : 0);
                leaderSpeed = (sim.rollover || sim.speedMps < 1.5 || pAlong < 0.5) ? 0 : Math.max(0, sim.speedMps);
              }
            }
          }
        }

        // Toll plaza approach, lane queueing & barrier clearance
        // NOTE: In track.js TOLL_PLAZAS, "east" lanes are latCenter < 0 (-d, v.dir === -1)
        // and "west" lanes are latCenter > 0 (+d, v.dir === +1).
        const plaza = getNearestPlazaInfo(v.s);
        let targetD = laneCenterOffset(v.targetLaneIdx, v.dir, profile);
        let tollCapSpeed = 999;
        if (plaza) {
          const dirStr = v.dir === 1 ? "west" : "east";
          if (v.assignedTollLane < 0 || !plaza.lanes[v.assignedTollLane] || plaza.lanes[v.assignedTollLane].dir !== dirStr) {
            // Pick closest matching toll lane on THIS vehicle's own carriageway
            let bestLi = -1, bestDist = 999;
            for (let li = 0; li < plaza.lanes.length; li++) {
              const ln = plaza.lanes[li];
              if (ln.dir !== dirStr) continue;
              const distL = Math.abs(v.d - ln.latCenter) + (sim.toll && sim.toll.activeLaneIdx === li ? 6.0 : 0);
              if (distL < bestDist) { bestDist = distL; bestLi = li; }
            }
            v.assignedTollLane = bestLi;
          }
          if (v.assignedTollLane >= 0) {
            const ln = plaza.lanes[v.assignedTollLane];
            targetD = ln.latCenter;
            const barrierS = plaza.sCenter + (v.dir === 1 ? -2.5 : 2.5);
            const distToBarrier = (barrierS - v.s) * v.dir - v.proto.length * 0.5;
            if (distToBarrier > -1.5 && distToBarrier < 120) {
              tollCapSpeed = distToBarrier < 22 ? 6.0 : 12.0;
              const tKey = plaza.id + "_" + v.assignedTollLane;
              const tState = sim.toll && sim.toll.plazas ? sim.toll.plazas[plaza.id] : null;
              const playerOpen = tState && tState.laneOpenFrac && tState.laneOpenFrac[v.assignedTollLane] >= 0.65;
              const isBroken = !!(tState && tState.broken && tState.broken[v.assignedTollLane]);
              const aiOpen = (state.plazaGateTimers[tKey] || 0) > 0;

              if (distToBarrier < 4.8 && !playerOpen && !aiOpen && !isBroken) {
                tollCapSpeed = 0;
                v.tollWaitTimer += clampedDt;
                if (v.tollWaitTimer > 1.8) {
                  state.plazaGateTimers[tKey] = 2.4;
                  v.tollWaitTimer = 0;
                }
              }
            }
          }
        } else {
          v.assignedTollLane = -1;
          v.tollWaitTimer = 0;

          // Indian highway overtaking: overtake on RIGHT (smaller laneIdx), return LEFT when clear
          if (runAi && profile.allowOvertake && v.targetLaneIdx === v.laneIdx && v.overtakeCooldown <= 0) {
            const safeDist = (14 + v.speedMps * 1.25) * pSpec.gapMult;
            if (minGap > 18 && minGap < safeDist + 14 && leaderSpeed < v.desiredSpeedMps - 3.5 &&
                catSpec.canOvertake && v.laneIdx > 0 && Math.random() < pSpec.overtakeChance) {
              const rightLane = v.laneIdx - 1;
              const dRight = laneCenterOffset(rightLane, v.dir, profile);
              if (isLaneClear(v.s, dRight, v.dir, 32, 45, v, playerS, playerD, playerOk)) {
                v.targetLaneIdx = rightLane;
                v.indicatorDir = -1;
                v.overtakeCooldown = 6.5;
              }
            } else if (v.laneIdx < catSpec.maxLane && minGap > 52) {
              const leftLane = v.laneIdx + 1;
              const dLeft = laneCenterOffset(leftLane, v.dir, profile);
              if (isLaneClear(v.s, dLeft, v.dir, 34, 42, v, playerS, playerD, playerOk)) {
                v.targetLaneIdx = leftLane;
                v.indicatorDir = 1;
                v.overtakeCooldown = 6.5;
              }
            }
          }
          targetD = laneCenterOffset(v.targetLaneIdx, v.dir, profile);
        }

        // Smooth gradual lateral glide + hard median guardrail clamp near toll plazas
        const dErr = targetD - v.d;
        if (Math.abs(dErr) > 0.04) {
          const latStep = Math.sign(dErr) * Math.min(Math.abs(dErr), 0.90 * clampedDt);
          v.d += latStep;
          v.steerAngle = M.clamp(dErr * 0.045 * v.dir, -0.14, 0.14);
          if (!plaza && Math.abs(targetD - v.d) <= 0.05) {
            v.d = targetD;
            v.laneIdx = v.targetLaneIdx;
            v.indicatorDir = 0;
          }
        } else {
          v.steerAngle = M.lerp(v.steerAngle, 0, Math.min(1, clampedDt * 6));
          v.indicatorDir = 0;
        }
        if (plaza) {
          // Never allow oncoming/same-side cars to drift across the central divider at toll plazas
          if (v.dir === 1 && v.d < 3.6) v.d = 3.6;
          else if (v.dir === -1 && v.d > -3.6) v.d = -3.6;
        }

        // Natural speed micro-variation & smooth accel/braking
        const wave = Math.sin(state.simTime * 0.45 + v.speedPhase) * 0.55;
        let targetSpeed = Math.min(tollCapSpeed, Math.max(4.0, v.desiredSpeedMps + wave));
        if (tollCapSpeed === 0) targetSpeed = 0;

        const safeGap = (7.5 + v.speedMps * 1.15) * pSpec.gapMult;
        v.braking = false;
        if (v.crashStopTimer > 0) {
          v.crashStopTimer -= clampedDt;
          targetSpeed = 0;
          v.speedMps = 0;
          v.braking = true;
        } else if (minGap < 5.0 || tollCapSpeed === 0) {
          targetSpeed = 0;
          v.speedMps = Math.max(0, v.speedMps - (catSpec.decel * 1.6) * clampedDt);
          v.braking = true;
        } else if (minGap < safeGap) {
          targetSpeed = Math.min(targetSpeed, Math.max(0, leaderSpeed * 0.94));
          v.braking = v.speedMps > targetSpeed + 0.8;
        }

        if (v.speedMps < targetSpeed) {
          v.speedMps = Math.min(targetSpeed, v.speedMps + (catSpec.accel * pSpec.accelMult) * clampedDt);
        } else if (v.speedMps > targetSpeed) {
          const rate = v.braking ? catSpec.decel : catSpec.decel * 0.55;
          v.speedMps = Math.max(targetSpeed, v.speedMps - rate * clampedDt);
        }

        v.s += v.dir * v.speedMps * clampedDt;

        // Place vehicle on road surface (zero per-frame object allocations)
        const pt = ApexSim.Track.getPointAtS(v.s, _tmpTrafficPt);
        const wx = pt.x + pt.nx * v.d;
        const wy = pt.y + pt.ny * v.d;
        const wz = pt.z;
        v.worldPos.x = wx;
        v.worldPos.y = wy;
        v.worldPos.z = wz;
        v._placed = true;
        v.yaw = v.dir === 1 ? pt.yaw : pt.yaw + Math.PI;

        const p3x = -wy, p3y = wz, p3z = -wx;
        const dx3 = p3x - camX;
        const dz3 = p3z - camZ;
        const distSq = dx3 * dx3 + dz3 * dz3;

        if (distSq > MAX_VISIBLE_DIST * MAX_VISIBLE_DIST || (hasCamFwd && distSq > 400 && (dx3 * camFwdX + dz3 * camFwdZ) < -22)) {
          if (v.group.visible) v.group.visible = false;
          v.lodLevel = 0;
          continue;
        }
        v.group.position.set(p3x, p3y, p3z);
        v.group.visible = true;

        // 3-Tier LOD selection with hysteresis + preset detail cap (zero popping/flickering)
        let nextLod = v.lodLevel || 1;
        if (nextLod === 0) {
          nextLod = distSq <= l3Enter * l3Enter ? 3 : distSq <= l2Enter * l2Enter ? 2 : 1;
        } else if (nextLod === 1) {
          if (distSq <= l2Enter * l2Enter) nextLod = distSq <= l3Enter * l3Enter ? 3 : 2;
        } else if (nextLod === 2) {
          if (distSq > l2Exit * l2Exit) nextLod = 1;
          else if (distSq <= l3Enter * l3Enter) nextLod = 3;
        } else if (nextLod === 3) {
          if (distSq > l3Exit * l3Exit) nextLod = distSq > l2Exit * l2Exit ? 1 : 2;
        }
        if (nextLod >= 2) {
          if (detailCarsShown >= maxDetailCars) {
            nextLod = 1;
          } else {
            detailCarsShown++;
          }
        }
        // Always enforce visibility against cap every frame (not only on LOD transitions)
        const wantLod1 = nextLod === 1;
        const wantDetail = nextLod >= 2;
        if (nextLod !== v.lodLevel || v.lod1Mesh.visible !== wantLod1 || v.detailMesh.visible !== wantDetail) {
          v.lodLevel = nextLod;
          v.lod1Mesh.visible = wantLod1;
          v.detailMesh.visible = wantDetail;
        }

        if (nextLod !== 1 || ((i + state.frameCounter) & 7) === 0) {
          const ptAhead = ApexSim.Track.getPointAtS(v.s + v.dir * 2.0, _tmpTrafficPtAhead);
          const slopePitch = Math.atan2(ptAhead.z - pt.z, 2.0);
          const hy = v.yaw * 0.5, hp = -slopePitch * 0.5;
          const cy = Math.cos(hy), sy = Math.sin(hy);
          const cp = Math.cos(hp), sp = Math.sin(hp);
          // qYaw(Z) * qPitch(Y) -> isoQuatToThree(-qy, qz, -qx, qw)
          v.group.quaternion.set(-cy * sp, sy * cp, sy * sp, cy * cp);
        }

        // LOD 2/3 wheel spin, LOD 3 steering & brake lights (skip redundant writes when idle)
        if (nextLod >= 2 && v.spinWheels.length && v.speedMps > 0.05) {
          v.wheelSpin += (v.speedMps / Math.max(0.2, v.proto.wheelRadius)) * clampedDt;
          if (nextLod === 3 || (state.frameCounter & 1) === 0) {
            for (let w = 0; w < v.spinWheels.length; w++) v.spinWheels[w].rotation.x = -v.wheelSpin;
          }
          if (nextLod === 3 && Math.abs(v.steerAngle - (v._lastSteerAngle || 0)) > 0.002) {
            v._lastSteerAngle = v.steerAngle;
            for (let sIdx = 0; sIdx < v.steerPivots.length; sIdx++) v.steerPivots[sIdx].rotation.y = v.steerAngle;
          }
        }
        if (nextLod === 3 && v.lightMats.length) {
          const indBlink = v.indicatorDir !== 0 && ((Math.floor(state.simTime * 3.5) & 1) === 0);
          const wantEm = v.braking ? 1.8 : (indBlink ? 1.1 : 0.0);
          if (wantEm !== v._lastEm) {
            v._lastEm = wantEm;
            const col = v.braking ? 0xff2222 : 0xf59e0b;
            for (let lm = 0; lm < v.lightMats.length; lm++) {
              v.lightMats[lm].emissive.setHex(col);
              v.lightMats[lm].emissiveIntensity = wantEm;
            }
          }
        }
      }
    }

    function resolvePlayerCollisions(sim) {
      if (!state.enabled || !state.ready) return;
      const hw = sim.spec.chassis.width ? sim.spec.chassis.width * 0.5 : sim.spec.style.width * 0.48;
      const hl = sim.spec.style.length * 0.48;
      const rCar = Math.max(hw, 1.0);
      const fwd = M.quatRotateVec(sim.quat, { x: 1, y: 0, z: 0 });
      const sampleOffsets = [-hl * 0.6, 0, hl * 0.6];

      for (let i = 0; i < state.pool.length; i++) {
        const v = state.pool[i];
        if (!v.active || !v._placed || v.lodLevel < 2) continue;
        const dx0 = sim.pos.x - v.worldPos.x;
        const dy0 = sim.pos.y - v.worldPos.y;
        if (dx0 * dx0 + dy0 * dy0 > 85) continue;

        const rAi = Math.max(0.55, v.proto.width * 0.5);
        const hlAi = v.proto.length * 0.44;
        const aiFwdX = Math.cos(v.yaw);
        const aiFwdY = Math.sin(v.yaw);
        const minSum = rCar + rAi;
        let hitThisVehicle = false;

        for (let a = 0; a < sampleOffsets.length; a++) {
          const px = sim.pos.x + fwd.x * sampleOffsets[a];
          const py = sim.pos.y + fwd.y * sampleOffsets[a];
          const relX = px - v.worldPos.x;
          const relY = py - v.worldPos.y;
          const proj = M.clamp(relX * aiFwdX + relY * aiFwdY, -hlAi, hlAi);
          const cx = v.worldPos.x + aiFwdX * proj;
          const cy = v.worldPos.y + aiFwdY * proj;
          const dx = px - cx;
          const dy = py - cy;
          const dist = Math.hypot(dx, dy);
          if (dist < minSum) {
            hitThisVehicle = true;
            const nx = dist > 1e-4 ? dx / dist : (dx0 >= 0 ? 1 : -1);
            const ny = dist > 1e-4 ? dy / dist : (dy0 >= 0 ? 1 : -1);
            const pen = Math.min(0.65, minSum - dist);
            sim.pos.x += nx * pen * 0.78;
            sim.pos.y += ny * pen * 0.78;

            const aiVx = aiFwdX * v.speedMps;
            const aiVy = aiFwdY * v.speedMps;
            const relVn = (sim.vel.x - aiVx) * nx + (sim.vel.y - aiVy) * ny;
            if (relVn < 0) {
              const impulse = -relVn * 1.15;
              sim.vel.x -= relVn * 1.1 * nx;
              sim.vel.y -= relVn * 1.1 * ny;
              sim.vel.x *= 0.90;
              sim.vel.y *= 0.90;
              v.speedMps = 0;
              v.crashStopTimer = 2.0;
              v.braking = true;
              if (impulse > 2.2) {
                sim.lastImpactImpulse = Math.max(sim.lastImpactImpulse || 0, impulse);
                sim.damagePct = M.clamp(sim.damagePct + (impulse - 2.2) * 0.75, 0, 100);
              }
            }
            break;
          }
        }

        // Safe close-overtake coin reward (+10 coins, 15s per-vehicle cooldown)
        if (hitThisVehicle) {
          v._otBehind = false;
        } else if (Math.abs(sim.speedKmh || 0) >= 30 && ApexSim.VehicleShop && ApexSim.VehicleShop.awardCoins) {
          const along = dx0 * aiFwdX + dy0 * aiFwdY;
          const lat = Math.abs(dx0 * (-aiFwdY) + dy0 * aiFwdX);
          if (along <= -hlAi * 0.6 && lat <= rCar + rAi + 2.6) {
            v._otBehind = true;
          } else if (v._otBehind && along >= hlAi + 0.6 && along <= hlAi + 6.5) {
            v._otBehind = false;
            const nowMs = performance.now ? performance.now() : Date.now();
            if (lat >= rCar + rAi * 0.55 && lat <= rCar + rAi + 2.5 && nowMs - (v._otLastMs || 0) >= 15000) {
              v._otLastMs = nowMs;
              ApexSim.VehicleShop.awardCoins(ApexSim.VehicleShop.CLOSE_OVERTAKE_REWARD || 5, "");
            }
          }
        }
      }
    }

    function getStatus() {
      let active = 0, lod1 = 0, lod2 = 0, lod3 = 0;
      for (let i = 0; i < state.pool.length; i++) {
        const v = state.pool[i];
        if (!v.active) continue;
        active++;
        if (v.lodLevel === 1) lod1++;
        else if (v.lodLevel === 2) lod2++;
        else if (v.lodLevel === 3) lod3++;
      }
      return {
        ready: state.ready,
        loading: state.loading,
        prototypeCount: state.prototypes.length,
        activeCount: active,
        lod1Count: lod1,
        lod2Count: lod2,
        lod3Count: lod3,
        maxVisibleDistM: MAX_VISIBLE_DIST,
        maxActive: state.maxActive,
        categories: Object.keys(state.byCategory),
      };
    }

    return {
      load: loadTrafficPack,
      update,
      resolvePlayerCollisions,
      setProfile: (name) => { if (ROAD_PROFILES[name]) state.profileName = name; },
      setMaxActive: (n) => {
        state.maxActive = M.clamp(Math.round(n), 0, 64);
        if (state.ready && state.maxActive > state.pool.length) {
          ensurePoolSize(state.maxActive);
        }
        let kept = 0;
        for (let i = 0; i < state.pool.length; i++) {
          const v = state.pool[i];
          if (v.active) {
            kept++;
            if (kept > state.maxActive) {
              v.active = false;
              v._placed = false;
              v.lodLevel = 0;
              v.group.visible = false;
            }
          }
        }
      },
      setEnabled: (on) => {
        state.enabled = !!on;
        if (!state.enabled) {
          for (const v of state.pool) { v.active = false; v.lodLevel = 0; v.group.visible = false; }
        }
      },
      getStatus,
      getPool: () => state.pool,
      getPrototypes: () => state.prototypes,
    };
  }

  let _activeSystem = null;
  ApexSim.Traffic = {
    ROAD_PROFILES,
    CATEGORY_SPECS,
    createTrafficSystem: (scene) => {
      _activeSystem = createTrafficSystem(scene);
      return _activeSystem;
    },
    getActiveSystem: () => _activeSystem,
  };
})(window);
