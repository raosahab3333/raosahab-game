(function (global) {
  "use strict";

  const ApexSim = (global.ApexSim = global.ApexSim || {});
  const M = ApexSim.Math;

  // Road-type traffic profiles (Expressway active now; Village/Narrow ready for future map)
  const ROAD_PROFILES = {
    expressway: {
      lanesPerDir: 4,
      medianHalfW: 1.75,
      laneWidth: 3.45,
      speedMult: 1.0,
      allowOvertake: true,
      maxVehicles: 10,
      categories: ["hatchback", "sedan", "suv", "truck", "bus", "rickshaw", "motorbike", "ev", "emergency"],
    },
    village: {
      lanesPerDir: 1,
      medianHalfW: 0.0,
      laneWidth: 3.1,
      speedMult: 0.52,
      allowOvertake: false,
      maxVehicles: 5,
      categories: ["hatchback", "rickshaw", "motorbike", "truck"],
    },
    narrow: {
      lanesPerDir: 1,
      medianHalfW: 0.0,
      laneWidth: 2.7,
      speedMult: 0.42,
      allowOvertake: false,
      maxVehicles: 3,
      categories: ["motorbike", "rickshaw", "hatchback"],
    },
  };

  // Base cruising speeds (m/s) & preferred lanes (0 = fastest right lane, 3 = slowest outer-left lane)
  const CATEGORY_SPECS = {
    suv:       { minKmh: 82, maxKmh: 112, minLane: 0, maxLane: 2, canOvertake: true,  mass: 2100 },
    sedan:     { minKmh: 78, maxKmh: 106, minLane: 0, maxLane: 2, canOvertake: true,  mass: 1550 },
    ev:        { minKmh: 76, maxKmh: 102, minLane: 0, maxLane: 2, canOvertake: true,  mass: 1750 },
    emergency: { minKmh: 86, maxKmh: 115, minLane: 0, maxLane: 1, canOvertake: true,  mass: 2300 },
    hatchback: { minKmh: 68, maxKmh: 94,  minLane: 1, maxLane: 3, canOvertake: true,  mass: 1100 },
    motorbike: { minKmh: 58, maxKmh: 84,  minLane: 2, maxLane: 3, canOvertake: true,  mass: 220  },
    bus:       { minKmh: 56, maxKmh: 74,  minLane: 2, maxLane: 3, canOvertake: false, mass: 9500 },
    truck:     { minKmh: 50, maxKmh: 68,  minLane: 2, maxLane: 3, canOvertake: false, mass: 12000 },
    rickshaw:  { minKmh: 40, maxKmh: 54,  minLane: 3, maxLane: 3, canOvertake: false, mass: 480  },
  };

  function classifyNode(name) {
    const n = (name || "").toLowerCase();
    if (n.includes("hatchback")) return "hatchback";
    if (n.includes("luxury")) return "sedan";
    if (n.includes("suv")) return "suv";
    if (n.includes("truck")) return "truck";
    if (n.includes("bus")) return "bus";
    if (n.includes("rickshaw")) return "rickshaw";
    if (n.includes("motorbike")) return "motorbike";
    if (n.includes("emergency")) return "emergency";
    if (n.includes("ev_")) return "ev";
    return null;
  }

  function laneCenterOffset(laneIdx, dir, profile) {
    // dir = +1 -> Left Carriageway (d > 0, moving +s); dir = -1 -> Right Carriageway (d < 0, moving -s)
    // laneIdx 0 = fastest/rightmost (nearest median), laneIdx 3 = slowest/outer-left
    const distFromMedian = profile.medianHalfW + (profile.lanesPerDir - 1 - laneIdx + 0.5) * profile.laneWidth;
    // Wait: laneIdx 3 should be OUTERMOST (largest |d|), laneIdx 0 INNERMOST (smallest |d|):
    const dAbs = profile.medianHalfW + (laneIdx + 0.5) * profile.laneWidth;
    return dir * dAbs;
  }

  /**
   * Loads india_traffic.glb (preferring .glb.gz via jsDelivr multi-CDN with local fallback),
   * extracts all 31 individual vehicles + wheel hierarchies, and builds pooled AI traffic.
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
      maxActive: 10,
      prototypes: [],      // extracted vehicle templates
      byCategory: {},      // category -> prototype[]
      pool: [],            // active + inactive pooled traffic vehicles
      lastSpawnCheck: 0,
      initialized: false,
      nightMode: false,
    };

    function extractFleetFromGltf(gltf) {
      const glbScene = gltf.scene;
      glbScene.updateMatrixWorld(true);

      // Find IN_TRAFFIC_CARS container or traverse top vehicle nodes
      const container = glbScene.getObjectByName("IN_TRAFFIC_CARS") || glbScene;
      const candidates = container.children.slice();

      for (const node of candidates) {
        const cat = classifyNode(node.name);
        if (!cat) continue;

        // Preserve ancestor world scale (e.g. Sketchfab_model 0.01 cm->m) when detaching node!
        const worldScale = new THREE.Vector3();
        node.getWorldScale(worldScale);
        let unitScale = Math.abs(worldScale.x) > 1e-4 ? Math.abs(worldScale.x) : 1.0;

        // Clone node cleanly so original gltf scene stays intact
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

        // Offset clone so bottom is y=0 and center is x=0, z=0
        clone.position.set(-wCenter.x / unitScale, -wBox.min.y / unitScale, -wCenter.z / unitScale);
        wrap.updateMatrixWorld(true);

        // Identify wheels & light materials
        const wheels = { fl: null, fr: null, rl: null, rr: null, all: [] };
        let frontSumZ = 0, frontCnt = 0, rearSumZ = 0, rearCnt = 0;
        let frontSumX = 0, rearSumX = 0;
        const lightMats = [];
        const tmpB = new THREE.Box3();
        const tmpC = new THREE.Vector3();
        wrap.traverse((obj) => {
          const nm = (obj.name || "").toLowerCase();
          if (obj.isMesh) {
            obj.castShadow = false;
            obj.receiveShadow = true;
            if (obj.material) {
              const mName = (obj.material.name || "").toLowerCase();
              if (mName.includes("light")) {
                // Keep shared per-prototype light material so we can subtly glow at night
                if (!lightMats.includes(obj.material)) lightMats.push(obj.material);
              }
            }
          }
          // Wheel parent nodes (direct children of vehicle node, e.g. Traffic_SUV_01_Wheel_Front_L)
          if (obj.parent === clone && (nm.includes("wheel") || nm.includes("front") || nm.includes("rear") || nm.includes("back"))) {
            tmpB.setFromObject(obj);
            tmpB.getCenter(tmpC);
            wheels.all.push({ node: obj, isFront: nm.includes("front"), center: tmpC.clone(), radius: Math.max(0.18, (tmpB.max.y - tmpB.min.y) * 0.5) });
            if (nm.includes("front")) {
              frontSumZ += tmpC.z; frontSumX += tmpC.x; frontCnt++;
              if (nm.includes("_l")) wheels.fl = obj; else wheels.fr = obj;
            } else if (nm.includes("rear") || nm.includes("back")) {
              rearSumZ += tmpC.z; rearSumX += tmpC.x; rearCnt++;
              if (nm.includes("_l")) wheels.rl = obj; else wheels.rr = obj;
            }
          }
        });

        // Determine forward axis in Three.js space so we align vehicle nose to +X_iso (= -Z or +X? Let's check M.isoYawToThree!)
        // In Three.js (M.isoVecToThree: x_3 = y_iso? Wait: let's match Renderer's carRoot orientation!)
        // In Renderer: forward is ISO +X, Three.js carRoot rotation is M.isoYawToThree(yaw) where yaw=0 -> Three.js -Z or +X!
        // Let's measure front vs rear wheel delta to align vehicle nose with Three.js -Z (same as Scorpio-N & Defender GLBs!)
        let alignRotY = 0;
        if (frontCnt > 0 && rearCnt > 0) {
          const dz = (frontSumZ / frontCnt) - (rearSumZ / rearCnt);
          const dx = (frontSumX / frontCnt) - (rearSumX / rearCnt);
          // We want nose pointing toward Three.js -Z (angle = PI from +Z, or atan2(-dx, -dz))
          const curAngle = Math.atan2(dx, dz); // 0 if pointing +Z, PI if pointing -Z, +PI/2 if +X
          alignRotY = Math.PI - curAngle;
        }

        const protoRoot = new THREE.Group();
        const aligned = new THREE.Group();
        aligned.rotation.y = alignRotY;
        aligned.add(wrap);
        protoRoot.add(aligned);
        protoRoot.updateMatrixWorld(true);

        // Center aligned group at exact (0, 0, 0) with ground at y = 0 in protoRoot space
        const preBox = new THREE.Box3().setFromObject(protoRoot);
        const preCenter = new THREE.Vector3();
        preBox.getCenter(preCenter);
        aligned.position.set(-preCenter.x, -preBox.min.y, -preCenter.z);
        protoRoot.updateMatrixWorld(true);

        const finalBox = new THREE.Box3().setFromObject(protoRoot);
        const finalSize = new THREE.Vector3();
        finalBox.getSize(finalSize);

        // Estimate wheel radius
        const avgWheelR = wheels.all.length
          ? wheels.all.reduce((s, w) => s + w.radius, 0) / wheels.all.length
          : 0.34;

        const proto = {
          id: node.name,
          category: cat,
          protoRoot,
          length: Math.max(1.8, finalSize.z),
          width: Math.max(0.7, finalSize.x),
          height: Math.max(1.0, finalSize.y),
          wheelRadius: avgWheelR,
          hasWheels: wheels.all.length > 0,
          lightMats,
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
      const mesh = proto.protoRoot.clone(true);
      group.add(mesh);
      group.visible = false;
      root.add(group);

      // Collect rotatable wheel nodes on this clone first (never mutate parent during traverse)
      const spinWheels = [];
      const frontWheels = [];
      mesh.traverse((obj) => {
        const nm = (obj.name || "").toLowerCase();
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
        spinWheels,
        steerPivots,
        active: false,
        s: 0,
        d: 0,
        dir: 1,
        laneIdx: 2,
        targetLaneIdx: 2,
        speedMps: 0,
        desiredSpeedMps: 20,
        braking: false,
        wheelSpin: 0,
        steerAngle: 0,
        overtakeCooldown: 0,
        laneChangeTimer: 0,
        worldPos: { x: 0, y: 0, z: 0 },
        yaw: 0,
      };
    }

    function ensurePoolSize(targetCount) {
      const cats = Object.keys(state.byCategory);
      if (!cats.length) return;
      while (state.pool.length < targetCount) {
        const i = state.pool.length;
        const cat = cats[i % cats.length];
        const list = state.byCategory[cat];
        const proto = list[Math.floor(i / cats.length) % list.length];
        state.pool.push(createPooledInstance(proto));
      }
    }

    function buildPool() {
      ensurePoolSize(Math.max(14, state.maxActive));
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
        }, (err) => {
          console.warn("Traffic GLB parse failed:", err);
          state.loading = false;
        });
      };

      try {
        // 1. Check Cache API first
        if (typeof caches !== "undefined") {
          try {
            const cache = await caches.open("bharatdrive-glb-v1");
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

        // 2. Prefer .glb.gz via jsDelivr multi-CDN, fallback to local .glb.gz / .glb
        const useGz = typeof DecompressionStream !== "undefined";
        const cdnUrl = `https://cdn.jsdelivr.net/gh/raosahab3333/raosahab-game@ee6459a/${url}${useGz ? ".gz" : ""}`;
        let resp = null;
        try {
          resp = await fetch(cdnUrl);
          if (!resp.ok) resp = null;
        } catch (_) { resp = null; }

        if (!resp) {
          resp = await fetch(useGz ? `${url}.gz` : url);
        }
        if (!resp.ok) {
          resp = await fetch(url);
        }
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);

        let finalBuf;
        if (resp.url.endsWith(".gz") && typeof DecompressionStream !== "undefined") {
          const ds = new DecompressionStream("gzip");
          finalBuf = await new Response(resp.body.pipeThrough(ds)).arrayBuffer();
        } else {
          finalBuf = await resp.arrayBuffer();
        }

        if (typeof caches !== "undefined") {
          caches.open("bharatdrive-glb-v1").then((cache) =>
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

    function isLaneClear(sCheck, dCheck, dirCheck, minBack, minAhead, ignoreVeh, playerS, playerD, playerOk) {
      for (let i = 0; i < state.pool.length; i++) {
        const o = state.pool[i];
        if (!o.active || o === ignoreVeh) continue;
        if (Math.abs(o.d - dCheck) > 2.3) continue;
        const ds = (o.s - sCheck) * dirCheck;
        if (ds > -minBack && ds < minAhead) return false;
      }
      if (playerOk && Math.abs(playerD - dCheck) < 2.5) {
        const dsP = (playerS - sCheck) * dirCheck;
        if (dsP > -minBack && dsP < minAhead) return false;
      }
      return true;
    }

    function spawnAroundPlayer(playerS, playerD, playerOk) {
      const profile = ROAD_PROFILES[state.profileName] || ROAD_PROFILES.expressway;
      const maxLen = ApexSim.Track.EXPRESSWAY_LENGTH_M;
      let activeCount = 0;
      for (let i = 0; i < state.pool.length; i++) {
        if (state.pool[i].active) activeCount++;
      }
      if (activeCount >= state.maxActive) return;

      for (let i = 0; i < state.pool.length && activeCount < state.maxActive; i++) {
        const v = state.pool[i];
        if (v.active) continue;

        // Alternate directions (+1 same as Km0->55, -1 oncoming Km55->0)
        const dir = (i % 2 === 0) ? 1 : -1;
        const sp = CATEGORY_SPECS[v.proto.category] || CATEGORY_SPECS.hatchback;
        const laneIdx = sp.minLane + Math.floor(Math.random() * (sp.maxLane - sp.minLane + 1));
        const dTarget = laneCenterOffset(laneIdx, dir, profile);

        // Initial load: pre-populate evenly along expressway ahead; later: spawn at horizon (260-390m)
        let spawnS;
        if (!state.initialized) {
          const slot = activeCount;
          spawnS = Math.max(85, playerS + 80 + slot * 32 + Math.random() * 18);
        } else if (dir === 1) {
          spawnS = playerS + 250 + Math.random() * 130;
        } else {
          spawnS = playerS + 270 + Math.random() * 130;
        }
        if (spawnS < 75 || spawnS > maxLen - 180) continue;
        if (Math.abs(spawnS - 18000) < 100 || Math.abs(spawnS - 38000) < 100) continue;

        if (!isLaneClear(spawnS, dTarget, dir, 38, 44, null, playerS, playerD, playerOk)) continue;

        v.active = true;
        v._placed = false;
        v.dir = dir;
        v.laneIdx = laneIdx;
        v.targetLaneIdx = laneIdx;
        v.d = dTarget;
        v.s = spawnS;
        v.desiredSpeedMps = pickDesiredSpeed(v.proto.category, profile);
        v.speedMps = v.desiredSpeedMps;
        v.braking = false;
        v.steerAngle = 0;
        v.overtakeCooldown = 4.5 + Math.random() * 4.0;
        v.group.visible = true;
        activeCount++;
      }
      if (activeCount > 0) state.initialized = true;
    }

    function update(dt, sim, camPos3) {
      if (!state.enabled || !state.ready || !sim || sim.paused) return;
      const clampedDt = Math.min(dt, 0.05);
      const profile = ROAD_PROFILES[state.profileName] || ROAD_PROFILES.expressway;
      const maxLen = ApexSim.Track.EXPRESSWAY_LENGTH_M;

      // Approximate player s & d on expressway
      const near = ApexSim.Track.getSurfaceInfo ? ApexSim.Track.getSurfaceInfo(sim.pos.x, sim.pos.y) : null;
      const playerS = near && near.onExpressway ? near.s : Math.max(0, sim.pos.x);
      const playerD = near && near.onExpressway ? near.lateral : 0;
      const playerOk = !!(near && near.onExpressway);

      // Despawn vehicles outside active 340m window
      for (let i = 0; i < state.pool.length; i++) {
        const v = state.pool[i];
        if (!v.active) continue;
        if (Math.abs(v.s - playerS) > 350 || v.s < 35 || v.s > maxLen - 140) {
          v.active = false;
          v.group.visible = false;
        }
      }

      // Periodically top up traffic pool
      state.lastSpawnCheck += clampedDt;
      if (state.lastSpawnCheck > 0.35) {
        state.lastSpawnCheck = 0;
        spawnAroundPlayer(playerS, playerD, playerOk);
      }

      // Update each active AI vehicle
      for (let i = 0; i < state.pool.length; i++) {
        const v = state.pool[i];
        if (!v.active) continue;

        if (v.overtakeCooldown > 0) v.overtakeCooldown -= clampedDt;
        const catSpec = CATEGORY_SPECS[v.proto.category] || CATEGORY_SPECS.hatchback;

        // 1. Detect closest leader ahead in same lane (other AI + player)
        let minGap = 999;
        let leaderSpeed = v.desiredSpeedMps;
        for (let j = 0; j < state.pool.length; j++) {
          if (i === j) continue;
          const o = state.pool[j];
          if (!o.active) continue;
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
        // Check if player blocks this AI vehicle's path
        if (playerOk && Math.abs(playerD - v.d) < (v.proto.width + 2.1) * 0.55) {
          const dsP = (playerS - v.s) * v.dir;
          if (dsP > 0 && dsP < 90) {
            const gapP = dsP - (v.proto.length + 4.7) * 0.5;
            if (gapP < minGap) {
              minGap = gapP;
              leaderSpeed = Math.max(0, sim.speedMps * (v.dir === 1 ? 1 : -1));
            }
          }
        }

        // 2. Overtaking on the RIGHT (smaller laneIdx) or returning LEFT after pass
        if (profile.allowOvertake && v.targetLaneIdx === v.laneIdx && v.overtakeCooldown <= 0) {
          const safeDist = 14 + v.speedMps * 1.25;
          if (minGap < safeDist + 14 && leaderSpeed < v.desiredSpeedMps - 4.0 &&
              catSpec.canOvertake && v.laneIdx > 0) {
            const rightLane = v.laneIdx - 1;
            const dRight = laneCenterOffset(rightLane, v.dir, profile);
            if (isLaneClear(v.s, dRight, v.dir, 30, 42, v, playerS, playerD, playerOk)) {
              v.targetLaneIdx = rightLane;
              v.overtakeCooldown = 6.5;
            }
          } else if (v.laneIdx < catSpec.maxLane && minGap > 50) {
            const leftLane = v.laneIdx + 1;
            const dLeft = laneCenterOffset(leftLane, v.dir, profile);
            if (isLaneClear(v.s, dLeft, v.dir, 32, 40, v, playerS, playerD, playerOk)) {
              v.targetLaneIdx = leftLane;
              v.overtakeCooldown = 6.5;
            }
          }
        }

        // 3. Smooth gradual lane-change lateral glide (~4s per lane, never sudden)
        const targetD = laneCenterOffset(v.targetLaneIdx, v.dir, profile);
        const dErr = targetD - v.d;
        if (Math.abs(dErr) > 0.04) {
          const latStep = Math.sign(dErr) * Math.min(Math.abs(dErr), 0.85 * clampedDt);
          v.d += latStep;
          v.steerAngle = M.clamp(dErr * 0.045 * v.dir, -0.14, 0.14);
          if (Math.abs(targetD - v.d) <= 0.05) {
            v.d = targetD;
            v.laneIdx = v.targetLaneIdx;
          }
        } else {
          v.steerAngle = M.lerp(v.steerAngle, 0, Math.min(1, clampedDt * 6));
        }

        // 4. Longitudinal speed control (gradual accel & smooth braking)
        const safeGap = 8 + v.speedMps * 1.15;
        let targetSpeed = v.desiredSpeedMps;
        // Slow down near toll plazas
        if (Math.abs(v.s - 18000) < 95 || Math.abs(v.s - 38000) < 95) {
          targetSpeed = Math.min(targetSpeed, 11.0);
        }

        v.braking = false;
        if (minGap < 4.5) {
          targetSpeed = 0;
          v.speedMps = Math.max(0, v.speedMps - 11.0 * clampedDt);
          v.braking = true;
        } else if (minGap < safeGap) {
          targetSpeed = Math.min(targetSpeed, Math.max(0, leaderSpeed * 0.94));
          v.braking = v.speedMps > targetSpeed + 0.8;
        }

        if (v.speedMps < targetSpeed) {
          v.speedMps = Math.min(targetSpeed, v.speedMps + 2.8 * clampedDt);
        } else if (!v.braking && v.speedMps > targetSpeed) {
          v.speedMps = Math.max(targetSpeed, v.speedMps - 4.8 * clampedDt);
        } else if (v.braking && v.speedMps > targetSpeed) {
          v.speedMps = Math.max(targetSpeed, v.speedMps - 7.5 * clampedDt);
        }

        v.s += v.dir * v.speedMps * clampedDt;

        // 5. Place mesh on expressway surface + slope
        const pt = ApexSim.Track.getPointAtS(v.s);
        const ptAhead = ApexSim.Track.getPointAtS(v.s + v.dir * 2.0);
        const wx = pt.x + pt.nx * v.d;
        const wy = pt.y + pt.ny * v.d;
        const wz = pt.z;
        v.worldPos.x = wx;
        v.worldPos.y = wy;
        v.worldPos.z = wz;
        v._placed = true;
        v.yaw = v.dir === 1 ? pt.yaw : pt.yaw + Math.PI;

        const p3 = M.isoVecToThree({ x: wx, y: wy, z: wz });
        v.group.position.set(p3.x, p3.y, p3.z);
        const dx3 = p3.x - (camPos3 ? camPos3.x : 0);
        const dz3 = p3.z - (camPos3 ? camPos3.z : 0);
        const distSq = dx3 * dx3 + dz3 * dz3;

        // Distance-based LOD culling (> 420m hidden)
        if (distSq > 420 * 420) {
          v.group.visible = false;
          continue;
        }
        v.group.visible = true;

        const slopePitch = Math.atan2(ptAhead.z - pt.z, 2.0);
        const qYaw = M.quatFromAxisAngle(0, 0, 1, v.yaw);
        const qPitch = M.quatFromAxisAngle(0, 1, 0, -slopePitch);
        const q3 = M.isoQuatToThree(M.quatMul(qYaw, qPitch));
        v.group.quaternion.set(q3.x, q3.y, q3.z, q3.w);

        // 6. Spin wheels & steer front wheels when within 180m
        if (distSq < 180 * 180 && v.spinWheels.length) {
          v.wheelSpin += (v.speedMps / Math.max(0.2, v.proto.wheelRadius)) * clampedDt;
          for (let w = 0; w < v.spinWheels.length; w++) {
            v.spinWheels[w].rotation.x = -v.wheelSpin;
          }
          for (let sIdx = 0; sIdx < v.steerPivots.length; sIdx++) {
            v.steerPivots[sIdx].rotation.y = v.steerAngle;
          }
        }
      }
    }

    /**
     * Resolves player-vs-traffic collisions with realistic impulse, push-out & damage.
     */
    function resolvePlayerCollisions(sim) {
      if (!state.enabled || !state.ready) return;
      const hw = sim.spec.chassis.width ? sim.spec.chassis.width * 0.5 : sim.spec.style.width * 0.48;
      const hl = sim.spec.style.length * 0.48;
      const rCar = Math.max(hw, 1.0);
      const fwd = M.quatRotateVec(sim.quat, { x: 1, y: 0, z: 0 });
      const sampleOffsets = [-hl * 0.6, 0, hl * 0.6];

      for (let i = 0; i < state.pool.length; i++) {
        const v = state.pool[i];
        if (!v.active || !v._placed) continue;
        const dx0 = sim.pos.x - v.worldPos.x;
        const dy0 = sim.pos.y - v.worldPos.y;
        if (dx0 * dx0 + dy0 * dy0 > 85) continue;

        const rAi = Math.max(0.55, v.proto.width * 0.5);
        const hlAi = v.proto.length * 0.44;
        const aiFwdX = Math.cos(v.yaw);
        const aiFwdY = Math.sin(v.yaw);
        const minSum = rCar + rAi;

        for (let a = 0; a < sampleOffsets.length; a++) {
          const px = sim.pos.x + fwd.x * sampleOffsets[a];
          const py = sim.pos.y + fwd.y * sampleOffsets[a];
          // Project onto AI longitudinal axis
          const relX = px - v.worldPos.x;
          const relY = py - v.worldPos.y;
          const proj = M.clamp(relX * aiFwdX + relY * aiFwdY, -hlAi, hlAi);
          const cx = v.worldPos.x + aiFwdX * proj;
          const cy = v.worldPos.y + aiFwdY * proj;
          const dx = px - cx;
          const dy = py - cy;
          const dist = Math.hypot(dx, dy);
          if (dist < minSum) {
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
              v.speedMps = Math.max(0, v.speedMps * 0.6);
              v.braking = true;
              if (impulse > 2.2) {
                sim.lastImpactImpulse = Math.max(sim.lastImpactImpulse || 0, impulse);
                sim.damagePct = M.clamp(sim.damagePct + (impulse - 2.2) * 0.75, 0, 100);
              }
            }
            break;
          }
        }
      }
    }

    function getStatus() {
      let active = 0;
      for (let i = 0; i < state.pool.length; i++) if (state.pool[i].active) active++;
      return {
        ready: state.ready,
        loading: state.loading,
        prototypeCount: state.prototypes.length,
        activeCount: active,
        maxActive: state.maxActive,
        categories: Object.keys(state.byCategory),
      };
    }

    return {
      load: loadTrafficPack,
      update,
      resolvePlayerCollisions,
      setMaxActive: (n) => {
        state.maxActive = M.clamp(Math.round(n), 0, 28);
        if (state.ready && state.maxActive > state.pool.length) {
          ensurePoolSize(state.maxActive);
        }
        // Trim excess active vehicles if density lowered
        let kept = 0;
        for (let i = 0; i < state.pool.length; i++) {
          const v = state.pool[i];
          if (v.active) {
            kept++;
            if (kept > state.maxActive) {
              v.active = false;
              v._placed = false;
              v.group.visible = false;
            }
          }
        }
      },
      setEnabled: (on) => {
        state.enabled = !!on;
        if (!state.enabled) {
          for (const v of state.pool) { v.active = false; v.group.visible = false; }
        }
      },
      getStatus,
      getPool: () => state.pool,
      getPrototypes: () => state.prototypes,
    };
  }

  ApexSim.Traffic = {
    ROAD_PROFILES,
    CATEGORY_SPECS,
    createTrafficSystem,
  };
})(window);
