(function (global) {
  "use strict";

  const ApexSim = (global.ApexSim = global.ApexSim || {});
  const M = ApexSim.Math;
  const _smokeDummy = new THREE.Object3D();
  const _smokeColor = new THREE.Color();
  const _tmpMotoAxleW = new THREE.Vector3();

  const CAMERA_MODES = [
    { id: "orbit", label: "Free Camera" },
    { id: "cockpit", label: "Cockpit (RHD)" },
    { id: "cinematic", label: "Cinematic" },
    { id: "cinematic_shoot", label: "Cinematic Shoot" },
  ];

  const GRAPHICS_PRESETS = {
    low: {
      fpsCap: 60,
      pixelRatioScale: 0.72,
      shadowQuality: "off",
      shadowDistance: 40,
      shadows: false,
      shadowRes: 512,
      drawDist: 820,
      vegetationDensity: "low",
      envDetail: "low",
      envMap: false,
      postProcessing: false,
      fogDensity: 0.00088,
      antialias: false,
      anisotropyCap: 4,
    },
    medium: {
      fpsCap: 90,
      pixelRatioScale: 0.88,
      shadowQuality: "medium",
      shadowDistance: 58,
      shadows: true,
      shadowRes: 1024,
      drawDist: 1050,
      vegetationDensity: "medium",
      envDetail: "medium",
      envMap: true,
      postProcessing: true,
      fogDensity: 0.00062,
      antialias: true,
    },
    high: {
      fpsCap: 120,
      pixelRatioScale: 1.25,
      shadowQuality: "high",
      shadowDistance: 120,
      shadows: true,
      shadowRes: 2048,
      drawDist: 2000,
      vegetationDensity: "high",
      envDetail: "high",
      envMap: true,
      postProcessing: true,
      fogDensity: 0.00042,
      antialias: true,
    },
    ultra: {
      fpsCap: 120,
      pixelRatioScale: 1.15,
      shadowQuality: "high",
      shadowDistance: 150,
      shadows: true,
      shadowRes: 2048,
      drawDist: 2600,
      vegetationDensity: "high",
      envDetail: "high",
      envMap: true,
      fogDensity: 0.00032,
      antialias: true,
    },
  };

  const _upAxis = new THREE.Vector3(0, 1, 0);
  const _tmpArmDir = new THREE.Vector3();
  const _tmpOrbitPos = new THREE.Vector3();
  const _tmpDesiredPos = new THREE.Vector3();
  const _tmpDesiredLook = new THREE.Vector3();
  const _frustum = new THREE.Frustum();
  const _projScreenMatrix = new THREE.Matrix4();
  const _tmpHubThree = { x: 0, y: 0, z: 0 };
  const _tmpUpperF = { x: 0, y: 0, z: 0 };
  const _tmpUpperR = { x: 0, y: 0, z: 0 };
  const _tmpCoil = { x: 0, y: 0, z: 0 };

  function makeSkyEnvTexture() {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 512;
    const ctx = c.getContext("2d");

    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0.0, "#4c95e3");
    grad.addColorStop(0.28, "#5ea6ea");
    grad.addColorStop(0.42, "#6fb6ef");
    grad.addColorStop(0.50, "#78bef2");
    grad.addColorStop(0.54, "#5d7252");
    grad.addColorStop(1.0, "#334234");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 512);

    // Soft natural white clouds higher in the sky so they never form a white horizon band
    for (let i = 0; i < 24; i++) {
      const cx = (i * 137 + 41) % 1024;
      const cy = 128 + ((i * 29) % 68);
      const puffs = 3 + (i % 3);
      for (let p = 0; p < puffs; p++) {
        const px = cx + (p - 1) * (18 + (i % 4) * 6);
        const py = cy + ((p % 2 === 0) ? -4 : 3);
        const rx = 28 + ((i + p) % 5) * 12;
        const ry = 9 + ((i + p) % 4) * 4;
        const cg = ctx.createRadialGradient(px, py - ry * 0.25, 2, px, py, rx);
        cg.addColorStop(0, "rgba(255,255,255,0.42)");
        cg.addColorStop(0.5, "rgba(242,249,255,0.20)");
        cg.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = cg;
        ctx.save();
        ctx.translate(px, py);
        ctx.scale(1, ry / rx);
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    const sunGrad = ctx.createRadialGradient(680, 168, 3, 680, 168, 72);
    sunGrad.addColorStop(0, "rgba(255,255,252,0.92)");
    sunGrad.addColorStop(0.28, "rgba(255,255,248,0.40)");
    sunGrad.addColorStop(1, "rgba(255,255,255,0.0)");
    ctx.fillStyle = sunGrad;
    ctx.fillRect(600, 88, 160, 160);

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.mapping = THREE.EquirectangularReflectionMapping;
    return tex;
  }

  function makeTireTreadTexture() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#191b1f";
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = "#111216";
    ctx.fillRect(0, 0, 38, 256);
    ctx.fillRect(218, 0, 38, 256);
    ctx.fillStyle = "#0b0c0f";
    for (let y = 0; y < 256; y += 16) {
      ctx.fillRect(54, y, 12, 10);
      ctx.fillRect(190, y + 6, 12, 10);
      ctx.fillRect(102, y + 2, 10, 11);
      ctx.fillRect(144, y + 2, 10, 11);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function makeRotorTexture() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#9ca3af";
    ctx.fillRect(0, 0, 256, 256);
    for (let r = 40; r < 126; r += 4) {
      ctx.strokeStyle = r % 8 === 0 ? "rgba(60,65,75,0.35)" : "rgba(220,225,235,0.22)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(128, 128, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = "#1f2937";
    for (let a = 0; a < 16; a++) {
      const ang = (a / 16) * Math.PI * 2;
      for (let k = 0; k < 3; k++) {
        const rad = 64 + k * 20;
        ctx.beginPath();
        ctx.arc(128 + Math.cos(ang + k * 0.14) * rad, 128 + Math.sin(ang + k * 0.14) * rad, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return new THREE.CanvasTexture(c);
  }

  function makeShadowBlobTexture() {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(64, 64, 14, 64, 64, 62);
    g.addColorStop(0, "rgba(0,0,0,0.72)");
    g.addColorStop(0.55, "rgba(0,0,0,0.40)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }

  function readInitialAA() {
    const isMobHw = (typeof navigator !== "undefined" && navigator.maxTouchPoints > 0 && Math.min(global.screen ? global.screen.width : 1280, global.screen ? global.screen.height : 720) <= 900);
    const mem = Number((typeof navigator !== "undefined" && navigator.deviceMemory) || 0);
    const cores = Number((typeof navigator !== "undefined" && navigator.hardwareConcurrency) || 0);
    try {
      const raw = global.localStorage.getItem("bharatdrive_gfx_v2") || global.localStorage.getItem("bharatdrive_gfx");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (typeof parsed.antialias === "boolean") return parsed.antialias;
        if (parsed.preset === "low") return false;
        if (isMobHw && parsed.preset !== "high" && parsed.preset !== "ultra") return false;
      }
    } catch (_) {}
    // Default antialias OFF on low/mid mobile devices to eliminate MSAA fill-rate cost
    if (isMobHw || (mem > 0 && mem <= 4) || (cores > 0 && cores <= 4)) return false;
    return true;
  }

  function setEmissive(matOrList, val) {
    if (!matOrList) return;
    if (Array.isArray(matOrList)) {
      for (let k = 0; k < matOrList.length; k++) {
        if (matOrList[k].emissiveIntensity !== val) matOrList[k].emissiveIntensity = val;
      }
    } else if (matOrList.emissiveIntensity !== val) {
      matOrList.emissiveIntensity = val;
    }
  }

  function createRenderer(canvas) {
    const initialAA = readInitialAA();
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: initialAA,
      powerPreference: "high-performance",
    });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    // Cap texture anisotropy at 4 on mobile / low-tier hardware
    const _initMobHw = (typeof navigator !== "undefined" && navigator.maxTouchPoints > 0 && Math.min(global.screen ? global.screen.width : 1280, global.screen ? global.screen.height : 720) <= 900);
    ApexSim._maxAnisotropy = _initMobHw ? Math.min(4, renderer.capabilities.getMaxAnisotropy()) : Math.min(8, renderer.capabilities.getMaxAnisotropy());
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;

    const scene = new THREE.Scene();
    const skyTex = makeSkyEnvTexture();
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const envRT = pmrem.fromEquirectangular(skyTex);
    pmrem.dispose();
    // Global scene.environment disabled so matte terrain/roads/buildings avoid PMREM sampling cost;
    // reflective materials receive envRT.texture selectively.
    scene.environment = null;
    scene.background = skyTex;
    scene.fog = new THREE.FogExp2(0x78bef2, 0.00055);

    const camera = new THREE.PerspectiveCamera(56, (canvas.clientWidth || 1280) / (canvas.clientHeight || 720), 0.35, 1200);

    const hemi = new THREE.HemisphereLight(0xf6f9ff, 0xa8b0a4, 1.32);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff9ee, 1.22);
    sun.position.set(6, 82, 6);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 1024;
    sun.shadow.mapSize.height = 1024;
    sun.shadow.camera.near = 4;
    sun.shadow.camera.far = 160;
    const dShadow = 22;
    sun.shadow.camera.left = -dShadow;
    sun.shadow.camera.right = dShadow;
    sun.shadow.camera.top = dShadow;
    sun.shadow.camera.bottom = -dShadow;
    sun.shadow.bias = -0.0005;
    scene.add(sun);
    scene.add(sun.target);

    // Minimal Black Studio elements (only visible during Vehicle Selection showroom)
    const studioBg = new THREE.Color(0x040507);
    const studioFloor = new THREE.Mesh(
      new THREE.CircleGeometry(14, 48),
      new THREE.MeshStandardMaterial({ color: 0x07080b, roughness: 0.44, metalness: 0.22 })
    );
    studioFloor.rotation.x = -Math.PI / 2;
    studioFloor.receiveShadow = true;
    studioFloor.visible = false;
    scene.add(studioFloor);

    const studioRimLight = new THREE.DirectionalLight(0xe4eeff, 0.85);
    studioRimLight.castShadow = false;
    studioRimLight.visible = false;
    scene.add(studioRimLight);
    scene.add(studioRimLight.target);

    // Build complete Indian Open-World Map with spatial chunking & LOD controller
    const worldCtrl = ApexSim.WorldBuilder.buildWorld(scene);

    const assets = {
      treadTex: makeTireTreadTexture(),
      rotorTex: makeRotorTexture(),
      aoBlobTex: makeShadowBlobTexture(),
      envTex: envRT.texture,
    };

    const carRoot = new THREE.Group();
    scene.add(carRoot);

    // Single combined forward Headlight SpotLight (halves light-shader cost vs 2 SpotLights; left/right lenses stay emissive)
    const headSpot = new THREE.SpotLight(0xfff6e8, 0, 80, 0.56, 0.50, 1.35);
    headSpot.visible = false;
    const headTarget = new THREE.Object3D();
    headTarget.position.set(0, -0.4, -32);
    carRoot.add(headTarget);
    headSpot.position.set(0, 0.34, -2.25);
    headSpot.target = headTarget;
    carRoot.add(headSpot);

    const DEFAULT_SEAT = {
      foreAftCm: 0,
      heightCm: 0,
      eyeHeightCm: 0,
      tiltDeg: 0,
      fovDeg: 68,
      shakePct: 35,
      shakeEnabled: true,
    };
    const SEAT_STORAGE = "bharatdrive_seat_v1";
    function loadAllSeatPrefs() {
      try {
        const raw = global.localStorage.getItem(SEAT_STORAGE);
        return raw ? JSON.parse(raw) : {};
      } catch (_) {
        return {};
      }
    }
    const seatPrefsMap = loadAllSeatPrefs();
    let activeSeatVehicleId = "scorpio_n_z8l_4wd";
    let activeDefaultSeat = { ...DEFAULT_SEAT };
    const seatState = { ...activeDefaultSeat, ...(seatPrefsMap[activeSeatVehicleId] || {}) };

    const state = {
      renderer,
      scene,
      camera,
      sun,
      worldCtrl,
      envTexture: envRT.texture,
      carRoot,
      carParts: null,
      assets,
      headSpot,
      headTarget,
      hemiLight: hemi,
      seatState,
      seatMotion: {
        heave: 0,
        heaveVel: 0,
        surge: 0,
        lat: 0,
        roll: 0,
        shakePhase: 0,
      },
      lastCamMode: null,
      lastCockpitVisibility: null,
      cockpitYaw: 0,
      cockpitPitch: 0,
      cockpitZoomOffset: 0,
      graphicsSettings: {
        preset: "medium",
        renderScale: 1.0,
        shadowQuality: "medium",
        drawDistance: 1200,
        vegetationDensity: "medium",
        envDetail: "medium",
        antialias: initialAA,
      },
      xRayMode: false,
      showForceVectors: false,
      camIdx: 0,
      camPosSmooth: new THREE.Vector3(0, 3, 8),
      camLookSmooth: new THREE.Vector3(0, 1, 0),
      orbitYaw: 0.72,
      orbitPitch: 0.24,
      orbitDist: 6.4,
      showroomMode: false,
      skidPool: createSkidPool(scene),
      smokePool: createSmokePool(scene),
      lastSkidPos: [null, null, null, null],
      forceLines: createForceVectorVisuals(scene),
      cinematic: ApexSim.CinematicCamera.create(),
      cinematicShoot: ApexSim.CinematicCamera.createShoot(),
      cinematicPrevCamIdx: 0,
      winchLine: (() => {
        const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
        const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xf97316, linewidth: 2 }));
        line.visible = false;
        line.frustumCulled = false;
        scene.add(line);
        return line;
      })(),
      screenFrameCounter: 0,
      lastSetupSnap: null,
      lastInteriorShown: null,
    };

    function applyGraphicsSettings(patch) {
      if (patch && patch.preset && GRAPHICS_PRESETS[patch.preset]) {
        const pr = GRAPHICS_PRESETS[patch.preset];
        _adaptiveScale = 1.0;
        Object.assign(state.graphicsSettings, {
          fpsCap: pr.fpsCap,
          renderScale: pr.pixelRatioScale,
          shadowQuality: pr.shadowQuality,
          shadowDistance: pr.shadowDistance,
          drawDistance: pr.drawDist,
          vegetationDensity: pr.vegetationDensity,
          envDetail: pr.envDetail,
          postProcessing: pr.postProcessing !== false,
          antialias: pr.antialias !== false,
        }, patch);
      } else {
        Object.assign(state.graphicsSettings, patch);
      }
      const gs = state.graphicsSettings;
      ApexSim._gfxPreset = gs.preset || "medium";
      const preset = GRAPHICS_PRESETS[gs.preset] || GRAPHICS_PRESETS.medium;
      const scale = gs.renderScale || preset.pixelRatioScale;
      const dist = gs.drawDistance || preset.drawDist;
      const shQual = gs.shadowQuality || preset.shadowQuality;
      const shDist = gs.shadowDistance || preset.shadowDistance || 75;
      const shEnabled = shQual !== "off";
      const isMobHwSh = (typeof navigator !== "undefined" && navigator.maxTouchPoints > 0 && Math.min(global.screen ? global.screen.width : 1280, global.screen ? global.screen.height : 720) <= 900);
      const maxShRes = isMobHwSh ? 512 : 1024;
      const shRes = Math.min(maxShRes, shQual === "low" ? 512 : shQual === "high" ? 1024 : (isMobHwSh ? 512 : 1024));
      const useEnv = gs.envMap !== false && gs.postProcessing !== false && gs.preset !== "low" && !(isMobHwSh && gs.preset === "medium") && (gs.envDetail || preset.envDetail) !== "low";

      const cw = canvas.clientWidth || global.innerWidth;
      const ch = canvas.clientHeight || global.innerHeight;
      if (cw > 0 && ch > 0) renderer.setSize(cw, ch, false);
      renderer.setPixelRatio(computeEffectivePixelRatio());
      renderer.shadowMap.enabled = shEnabled;
      renderer.shadowMap.autoUpdate = false;
      sun.castShadow = shEnabled;
      sun.shadow.autoUpdate = false;
      if (shEnabled) {
        if (sun.shadow.mapSize.width !== shRes) {
          sun.shadow.mapSize.width = shRes;
          sun.shadow.mapSize.height = shRes;
          if (sun.shadow.map) {
            sun.shadow.map.dispose();
            sun.shadow.map = null;
          }
        }
        if (sun.shadow.camera.right !== shDist) {
          sun.shadow.camera.left = -shDist;
          sun.shadow.camera.right = shDist;
          sun.shadow.camera.top = shDist;
          sun.shadow.camera.bottom = -shDist;
          sun.shadow.camera.updateProjectionMatrix();
        }
      }

      if (state.carParts && state.carParts.custom && state.carParts.custom.envReflectiveMats) {
        const targetEnv = useEnv ? state.envTexture : null;
        for (const rm of state.carParts.custom.envReflectiveMats) {
          if (rm.envMap !== targetEnv) {
            rm.envMap = targetEnv;
            rm.needsUpdate = true;
          }
        }
      }
      if (state.worldCtrl) {
        state.worldCtrl.applySettings(gs, state.envTexture);
        state.worldCtrl.update(camera.position, gs, true);
      }
      // Mobile/low preset: raise hemisphere fill slightly so dark paint doesn't crush without envMap
      // and enable lightweight baked contact-shadow blob under player vehicle (zero real-time shadow cost).
      if (!state.lowMode) {
        hemi.intensity = (gs.preset === "low") ? 1.78 : 1.32;
        if (gs.preset === "low") hemi.groundColor.setHex(0xb8c0b4);
        else hemi.groundColor.setHex(0xa8b0a4);
      }
      if (!state._lowContactShadow && state.aoBlobTex) {
        const csGeo = new THREE.PlaneGeometry(2.65, 5.45);
        const csMat = new THREE.MeshBasicMaterial({
          map: state.aoBlobTex,
          transparent: true,
          opacity: 0.58,
          depthWrite: false,
        });
        const csMesh = new THREE.Mesh(csGeo, csMat);
        csMesh.rotation.x = -Math.PI / 2;
        csMesh.visible = false;
        csMesh.renderOrder = 1;
        scene.add(csMesh);
        state._lowContactShadow = csMesh;
      }
      if (state._lowContactShadow) {
        state._lowContactShadow.visible = !shEnabled;
      }

      if (scene.fog) scene.fog.density = preset.fogDensity;
      else if (state._savedFog) state._savedFog.density = preset.fogDensity;
      camera.far = dist;
      camera.updateProjectionMatrix();
      resize();
    }

    const TEX_KEYS = ["map", "emissiveMap", "normalMap", "roughnessMap", "metalnessMap", "alphaMap", "aoMap"];
    function disposeCarNode(root) {
      const seenGeo = new Set();
      const seenMat = new Set();
      const seenTex = new Set();
      root.traverse((obj) => {
        if (obj.geometry && !obj.geometry.userData?.sharedAsset && !seenGeo.has(obj.geometry)) {
          seenGeo.add(obj.geometry);
          obj.geometry.dispose();
        }
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (let i = 0; i < mats.length; i++) {
            const m = mats[i];
            if (!m || m.userData?.sharedAsset || seenMat.has(m)) continue;
            seenMat.add(m);
            for (let k = 0; k < TEX_KEYS.length; k++) {
              const tx = m[TEX_KEYS[k]];
              if (tx && tx !== state.envTexture && !tx.userData?.sharedAsset && !seenTex.has(tx)) {
                seenTex.add(tx);
                tx.dispose();
              }
            }
            m.dispose();
          }
        }
      });
    }

    function rebuildCar(spec, sim) {
      // Preserve attached headlight/target on carRoot and dispose previous vehicle GPU resources
      const keep = [headSpot, headTarget];
      for (let i = carRoot.children.length - 1; i >= 0; i--) {
        const ch = carRoot.children[i];
        if (!keep.includes(ch)) {
          carRoot.remove(ch);
          disposeCarNode(ch);
        }
      }
      if (spec && spec.id) {
        activeSeatVehicleId = spec.id;
        activeDefaultSeat = (spec.defaultSeat) ? { ...DEFAULT_SEAT, ...spec.defaultSeat } : { ...DEFAULT_SEAT };
        Object.assign(seatState, activeDefaultSeat, seatPrefsMap[activeSeatVehicleId] || {});
      }
      state.lastInteriorShown = null;
      state.carParts = ApexSim.VehicleModels.buildVehicleModel(carRoot, spec, assets, () => {
        state.lastInteriorShown = null;
        applyXRayState();
        applyGraphicsSettings({});
        if (state.lastSetupSnap) {
          ApexSim.VehicleModels.applyCustomizationToParts(state.carParts, state.lastSetupSnap, sim);
        }
      });
      applyXRayState();
    }

    function applyCustomization(setup, sim) {
      state.lastSetupSnap = setup;
      if (state.carParts) {
        ApexSim.VehicleModels.applyCustomizationToParts(state.carParts, setup, sim);
      }
    }

    function applyXRayState() {
      if (!state.carParts) return;
      const xray = state.xRayMode;
      const seenShellMats = new Set();
      for (const m of state.carParts.shellMeshes) {
        if (!m.material) continue;
        if (m.userData.baseCastShadow !== undefined) {
          m.castShadow = !xray && !!m.userData.baseCastShadow;
        }
        if (seenShellMats.has(m.material)) continue;
        seenShellMats.add(m.material);
        if (m.material.userData.baseOpacity === undefined) {
          m.material.userData.baseTransparent = !!m.material.transparent;
          m.material.userData.baseOpacity = m.material.opacity !== undefined ? m.material.opacity : 1.0;
          m.material.userData.baseDepthWrite = m.material.depthWrite !== undefined ? m.material.depthWrite : true;
        }
        m.material.transparent = xray ? true : m.material.userData.baseTransparent;
        m.material.opacity = xray ? 0.16 : m.material.userData.baseOpacity;
        m.material.depthWrite = xray ? false : m.material.userData.baseDepthWrite;
        m.material.needsUpdate = true;
      }
      const seenGlassMats = new Set();
      for (const m of state.carParts.glassMeshes) {
        if (!m.material || seenGlassMats.has(m.material)) continue;
        seenGlassMats.add(m.material);
        const baseOp = m.userData.baseGlassOpacity !== undefined ? m.userData.baseGlassOpacity : 0.34;
        m.material.opacity = xray ? 0.08 : baseOp;
      }
      if (state.carParts.wireOverlay) state.carParts.wireOverlay.visible = xray;
      state.carParts.mechFrameGroup.visible = xray;
      state.forceLines.group.visible = xray || state.showForceVectors;
    }

    function setXRay(enabled) {
      state.xRayMode = !!enabled;
      applyXRayState();
    }

    function setForceVectors(enabled) {
      state.showForceVectors = !!enabled;
      applyXRayState();
    }

    function syncCinematicMode(prevIdx) {
      const prevId = CAMERA_MODES[prevIdx] ? CAMERA_MODES[prevIdx].id : "orbit";
      const nextId = CAMERA_MODES[state.camIdx].id;
      if (prevId !== "cinematic" && prevId !== "cinematic_shoot") {
        state.cinematicPrevCamIdx = prevIdx;
      }
      if (nextId === "cinematic") {
        state.cinematicShoot.disable();
        state.cinematic.enable(state.camera, carRoot.position.clone());
      } else if (nextId === "cinematic_shoot") {
        state.cinematic.disable();
        state.cinematicShoot.enable(state.camera, carRoot.position.clone());
      } else {
        state.cinematic.disable();
        state.cinematicShoot.disable();
        state.camera.up.set(0, 1, 0);
      }
    }

    function cycleCamera() {
      const prevIdx = state.camIdx;
      const curId = CAMERA_MODES[prevIdx] ? CAMERA_MODES[prevIdx].id : "orbit";
      // Cycle the 3 main camera modes: Free Camera (0) -> Cockpit (1) -> Cinematic (2) -> Free Camera (0)
      if (curId === "orbit") state.camIdx = 1;
      else if (curId === "cockpit") state.camIdx = 2;
      else state.camIdx = 0;
      syncCinematicMode(prevIdx);
      return CAMERA_MODES[state.camIdx];
    }

    function setCameraIndex(idx) {
      const prevIdx = state.camIdx;
      state.camIdx = ((idx % CAMERA_MODES.length) + CAMERA_MODES.length) % CAMERA_MODES.length;
      syncCinematicMode(prevIdx);
      return CAMERA_MODES[state.camIdx];
    }

    function updateOrbit(dx, dy, wheelDelta) {
      const camId = CAMERA_MODES[state.camIdx].id;
      if (camId === "cockpit") {
        if (dx || dy) {
          state.cockpitYaw = M.clamp(state.cockpitYaw - dx * 0.0045, -1.9, 1.9);
          state.cockpitPitch = M.clamp(state.cockpitPitch - dy * 0.0038, -0.75, 0.75);
        }
        if (wheelDelta) {
          state.cockpitZoomOffset = M.clamp(state.cockpitZoomOffset + wheelDelta * 0.035, -30, 18);
        }
        return;
      }
      if (dx || dy) {
        state.orbitYaw -= dx * 0.0065;
        state.orbitPitch = M.clamp(state.orbitPitch + dy * 0.0055, 0.04, 1.35);
      }
      if (wheelDelta) {
        state.orbitDist = M.clamp(state.orbitDist * (1 + wheelDelta * 0.001), 2.3, 24);
      }
    }

    function setOrbit(yaw, pitch, dist) {
      if (yaw !== undefined) state.orbitYaw = yaw;
      if (pitch !== undefined) state.orbitPitch = M.clamp(pitch, 0.04, 1.35);
      if (dist !== undefined) state.orbitDist = M.clamp(dist, 2.3, 24);
    }

    let _adaptiveScale = 1.0;
    let _adaptiveAccumMs = 0;
    let _adaptiveSamples = 0;
    let _adaptiveLowStreak = 0;
    let _adaptiveHighStreak = 0;
    let _lastHudUpdateMs = 0;

    function computeEffectivePixelRatio() {
      const gs = state.graphicsSettings || {};
      const preset = GRAPHICS_PRESETS[gs.preset] || GRAPHICS_PRESETS.medium;
      const scale = gs.renderScale || preset.pixelRatioScale || 1.0;
      const isMobHw = (typeof navigator !== "undefined" && navigator.maxTouchPoints > 0 && Math.min(global.screen ? global.screen.width : 1280, global.screen ? global.screen.height : 720) <= 900);
      const isMob = isMobHw || !!(document.body && document.body.classList.contains("mobile-mode"));
      const maxDpr = gs.preset === "ultra"
        ? 2.0
        : gs.preset === "high"
        ? (isMob ? 1.35 : 1.50)
        : gs.preset === "low"
        ? 1.0
        : (isMob ? 1.25 : 1.50);
      const baseDpr = Math.min(global.devicePixelRatio || 1, maxDpr);
      return Math.max(0.5, baseDpr * scale * _adaptiveScale);
    }

    function detectDeviceProfile() {
      let gpuStr = "";
      try {
        const gl = renderer.getContext();
        const dbg = gl && gl.getExtension("WEBGL_debug_renderer_info");
        if (dbg) gpuStr = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || "").toLowerCase();
      } catch (_) {}
      const mem = Number(navigator.deviceMemory || 0);
      const cores = Number(navigator.hardwareConcurrency || 0);
      const isMobHw = (typeof navigator !== "undefined" && navigator.maxTouchPoints > 0 && Math.min(global.screen ? global.screen.width : 1280, global.screen ? global.screen.height : 720) <= 900);

      if (gpuStr.includes("swiftshader") || gpuStr.includes("mali-g31") || gpuStr.includes("mali-g52") || gpuStr.includes("adreno (tm) 5") || gpuStr.includes("adreno (tm) 61") || (mem > 0 && mem <= 3) || (cores > 0 && cores <= 4 && isMobHw)) {
        return "low";
      }
      if (!isMobHw && (gpuStr.includes("rtx") || gpuStr.includes("radeon rx") || gpuStr.includes("apple m") || gpuStr.includes("gtx 16") || gpuStr.includes("gtx 20") || (mem >= 8 && cores >= 8))) {
        return "high";
      }
      if (isMobHw && (gpuStr.includes("adreno (tm) 7") || gpuStr.includes("apple gpu") || gpuStr.includes("immortalis"))) {
        return "high";
      }
      return isMobHw ? "medium" : "medium";
    }

    // Stepped adaptive quality ladder: 0=full, 1=lower DPR, 2=shadows off, 3=envMap off, 4=reduced traffic detail dist
    let _qualityStep = 0;
    let _lastLadderChangeMs = 0;
    const LADDER_COOLDOWN_MS = 2800;
    ApexSim._trafficLodScale = 1.0;

    function applyQualityLadderStep(step) {
      _qualityStep = Math.max(0, Math.min(4, step));
      // Step 0: full | Step 1: reduced DPR (no abrupt resize flicker — applied smoothly on cooldown)
      const targetScale = _qualityStep >= 1 ? 0.78 : 1.0;
      if (Math.abs(_adaptiveScale - targetScale) > 0.01) {
        _adaptiveScale = targetScale;
        renderer.setPixelRatio(computeEffectivePixelRatio());
      }
      // Step 2: shadows off
      const gs = state.graphicsSettings || {};
      const baseSh = (gs.shadowQuality || (GRAPHICS_PRESETS[gs.preset] || GRAPHICS_PRESETS.medium).shadowQuality) !== "off";
      const wantSh = baseSh && _qualityStep < 2;
      if (renderer.shadowMap.enabled !== wantSh) {
        renderer.shadowMap.enabled = wantSh;
        sun.castShadow = wantSh;
        if (wantSh) renderer.shadowMap.needsUpdate = true;
      }
      // Step 3: envMap off on reflective car materials
      const isMobHwEnv = (typeof navigator !== "undefined" && navigator.maxTouchPoints > 0 && Math.min(global.screen ? global.screen.width : 1280, global.screen ? global.screen.height : 720) <= 900);
      const baseEnv = gs.envMap !== false && gs.postProcessing !== false && gs.preset !== "low" && !(isMobHwEnv && gs.preset === "medium");
      const wantEnv = baseEnv && _qualityStep < 3;
      if (state.carParts && state.carParts.custom && state.carParts.custom.envReflectiveMats) {
        const targetEnv = wantEnv ? state.envTexture : null;
        for (const rm of state.carParts.custom.envReflectiveMats) {
          if (rm.envMap !== targetEnv) {
            rm.envMap = targetEnv;
            rm.needsUpdate = true;
          }
        }
      }
      // Step 4: tighter traffic high-detail distance
      ApexSim._trafficLodScale = _qualityStep >= 4 ? 0.52 : (_qualityStep >= 2 ? 0.76 : 1.0);
    }

    function updateAdaptiveScaler(frameMs) {
      if (state.showroomMode || document.hidden) return;
      if (state.graphicsSettings && state.graphicsSettings.preset === "custom") return;
      _adaptiveAccumMs += Math.min(100, Math.max(1, frameMs));
      _adaptiveSamples++;
      // Sustained window (~1.2 s) before evaluating ladder transition
      if (_adaptiveSamples < 36 || _adaptiveAccumMs < 1200) return;

      const avgMs = _adaptiveAccumMs / _adaptiveSamples;
      _adaptiveAccumMs = 0;
      _adaptiveSamples = 0;

      const nowMs = performance.now();
      if (nowMs - _lastLadderChangeMs < LADDER_COOLDOWN_MS) return;

      if (avgMs > 22.5) {
        _adaptiveHighStreak = 0;
        _adaptiveLowStreak++;
        if (_adaptiveLowStreak >= 2 && _qualityStep < 4) {
          applyQualityLadderStep(_qualityStep + 1);
          _lastLadderChangeMs = nowMs;
          _adaptiveLowStreak = 0;
        }
      } else if (avgMs < 14.5) {
        _adaptiveLowStreak = 0;
        _adaptiveHighStreak++;
        if (_adaptiveHighStreak >= 3 && _qualityStep > 0) {
          applyQualityLadderStep(_qualityStep - 1);
          _lastLadderChangeMs = nowMs;
          _adaptiveHighStreak = 0;
        }
      } else {
        _adaptiveLowStreak = 0;
        _adaptiveHighStreak = 0;
      }
    }

    function resize() {
      const w = canvas.clientWidth || global.innerWidth;
      const h = canvas.clientHeight || global.innerHeight;
      if (w <= 0 || h <= 0) return;
      renderer.setPixelRatio(computeEffectivePixelRatio());
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }

    function update(sim, frameDt) {
      if (!state.carParts) rebuildCar(sim.spec);

      // Keep camera aspect ratio & canvas size synced after orientation / fullscreen transitions
      const cw = canvas.clientWidth || global.innerWidth;
      const ch = canvas.clientHeight || global.innerHeight;
      if (cw > 0 && ch > 0 && Math.abs(camera.aspect - cw / ch) > 0.005) {
        resize();
      }

      // Use visually interpolated pose between 120 Hz physics steps (zero per-frame object allocations)
      const posePos = sim.renderPos || sim.pos;
      const poseQuat = sim.renderQuat || sim.quat;
      const px3 = -posePos.y, py3 = posePos.z, pz3 = -posePos.x;
      carRoot.position.set(px3, py3, pz3);
      carRoot.quaternion.set(-poseQuat.y, poseQuat.z, -poseQuat.x, poseQuat.w);

      if (state.showroomMode) {
        if (!state._showroomKeep) {
          state._showroomKeep = new Set([carRoot, sun, sun.target, hemi, headSpot, studioFloor, studioRimLight, studioRimLight.target]);
        }
        for (let i = 0; i < scene.children.length; i++) {
          const ch = scene.children[i];
          if (!state._showroomKeep.has(ch) && ch.visible) {
            if (!state._hiddenForShowroom) state._hiddenForShowroom = [];
            state._hiddenForShowroom.push(ch);
            ch.visible = false;
          }
        }
        carRoot.rotation.set(0, carRoot.rotation.y, 0);
        studioFloor.position.set(px3, py3 - (sim.derived ? sim.derived.cgH : 0.92) + 0.015, pz3);
        sun.position.set(px3 + 2, py3 + 16, pz3 + 2);
        sun.target.position.set(px3, py3, pz3);
        studioRimLight.position.set(px3 - 6, py3 + 4.5, pz3 - 6);
        studioRimLight.target.position.set(px3, py3, pz3);
      } else if (!state._sunInit || Math.abs(px3 - state._lastSunX) > 1.0 || Math.abs(pz3 - state._lastSunZ) > 1.0) {
        state._sunInit = true;
        state._lastSunX = px3;
        state._lastSunZ = pz3;
        sun.position.set(px3 + 6, py3 + 82, pz3 + 6);
        sun.target.position.set(px3, py3, pz3);
      }

      const parts = state.carParts;
      const braking = sim.controls.brake > 0.05 || sim.controls.handbrake > 0.1 || sim.escActive;
      const brakeOffEm = (parts.custom && parts.custom.brakeOffEmissive !== undefined) ? parts.custom.brakeOffEmissive : 0.6;
      setEmissive(parts.brakeLightMat, braking ? 3.8 : brakeOffEm);
      setEmissive(parts.tailLightMat, 0.75);
      setEmissive(parts.reverseLightMat, sim.drivetrain.gear === -1 ? 2.8 : 0.04);

      // Headlights (0 = off, 1 = low beam, 2 = high beam), DRL & Fog Lamps
      const hlMode = sim.lighting.headlights;
      const drlOn = sim.lighting.drl !== false;
      const fogOn = !!sim.lighting.fog;
      const auxBar = !!sim.lighting.auxLightBar;
      const hlHex = sim.setup && sim.setup.headlightStyle === "ice_led" ? 0xdbeafe : sim.setup && sim.setup.headlightStyle === "warm_rally" ? 0xfef3c7 : 0xfff6e8;
      setEmissive(parts.headMat, hlMode === 2 ? 3.8 : hlMode === 1 ? 2.1 : 0.12);
      setEmissive(parts.drlMat, fogOn ? 3.2 : (drlOn ? (hlMode > 0 ? 2.2 : 1.5) : 0.05));
      const spotInt = (hlMode === 2 ? 5.2 : hlMode === 1 ? 2.6 : 0) + (fogOn ? 1.2 : 0) + (auxBar && sim.setup && sim.setup.roofLightBar ? 2.8 : 0);
      headSpot.visible = spotInt > 0;
      if (headSpot.visible && (state._lastHlHex !== hlHex || state._lastSpotInt !== spotInt || state._lastHlMode !== hlMode || state._lastAuxBar !== auxBar)) {
        state._lastHlHex = hlHex;
        state._lastSpotInt = spotInt;
        state._lastHlMode = hlMode;
        state._lastAuxBar = auxBar;
        headSpot.color.setHex(hlHex);
        headSpot.intensity = spotInt;
        headSpot.distance = hlMode === 2 || auxBar ? 130 : 80;
      }
      if (parts.attachments && parts.attachments.ledEmit) {
        parts.attachments.ledEmit.emissiveIntensity = (auxBar || hlMode === 2) ? 3.2 : 0.25;
      }

      // Blinking Left / Right Turn Indicators & Hazards
      const blinkOn = sim.lighting.indicatorPhase < 0.5;
      const leftOn = sim.lighting.leftIndicator || sim.lighting.hazards;
      const rightOn = sim.lighting.rightIndicator || sim.lighting.hazards;
      setEmissive(parts.indLeftMat, (leftOn && blinkOn) ? 3.4 : 0.0);
      setEmissive(parts.indRightMat, (rightOn && blinkOn) ? 3.4 : 0.0);

      // Scorpio S11 Red/Blue Police Grille Strobe Flasher
      if (parts.custom && parts.custom.policeStrobe) {
        const ps = parts.custom.policeStrobe;
        if (sim.lighting && sim.lighting.policeStrobe) {
          const cyc = (performance.now() * 0.0032) % 1.0;
          const rOn = (cyc < 0.12) || (cyc >= 0.18 && cyc < 0.30);
          const bOn = (cyc >= 0.50 && cyc < 0.62) || (cyc >= 0.68 && cyc < 0.80);
          ps.redMat.emissiveIntensity = rOn ? 6.5 : 0.0;
          ps.blueMat.emissiveIntensity = bOn ? 6.5 : 0.0;
          ps.redGlow.opacity = rOn ? 0.65 : 0.0;
          ps.blueGlow.opacity = bOn ? 0.65 : 0.0;
          if (ps.pointLight) {
            if (rOn) {
              ps.pointLight.visible = true;
              ps.pointLight.color.setHex(0xff1a1a);
              ps.pointLight.intensity = 4.5;
            } else if (bOn) {
              ps.pointLight.visible = true;
              ps.pointLight.color.setHex(0x1a75ff);
              ps.pointLight.intensity = 4.5;
            } else {
              ps.pointLight.visible = false;
              ps.pointLight.intensity = 0;
            }
          }
        } else {
          ps.redMat.emissiveIntensity = 0;
          ps.blueMat.emissiveIntensity = 0;
          ps.redGlow.opacity = 0;
          ps.blueGlow.opacity = 0;
          if (ps.pointLight) {
            ps.pointLight.visible = false;
            ps.pointLight.intensity = 0;
          }
        }
      }

      // 3D Winch Cable Visualization
      if (sim.winch && sim.winch.active && sim.winch.anchorWorld) {
        const bIso = M.vec3Add(posePos, M.quatRotateVec(poseQuat, { x: sim.spec.style.length * 0.48, y: 0, z: -0.15 }));
        const b3 = M.isoVecToThree(bIso);
        const a3 = M.isoVecToThree(sim.winch.anchorWorld);
        setLineSeg(state.winchLine, b3.x, b3.y, b3.z, a3.x, a3.y, a3.z);
        state.winchLine.visible = true;
      } else {
        state.winchLine.visible = false;
      }

      // Toggle high-poly interior + cockpit screens ONLY when camera is inside/close; show 2-draw-call sculpted cabin in 3rd-person
      const camModeId = CAMERA_MODES[state.camIdx].id;
      const isCockpit = camModeId === "cockpit";
      const showInt = state.xRayMode || isCockpit || camModeId === "hood" || (camModeId === "orbit" && state.orbitDist < 5.2);
      if (parts.chaseInteriorGroup) {
        parts.chaseInteriorGroup.visible = !showInt && !state.xRayMode;
      }
      // Zero-cost cockpit brightness lift (replaces PointLight so Intel UHD keeps clean single-light shader path)
      state.hemiLight.intensity = isCockpit ? 1.12 : 0.84;

      if (parts.interiorMeshes && (state.lastInteriorShown !== showInt || state.lastCockpitVisibility !== isCockpit)) {
        state.lastInteriorShown = showInt;
        state.lastCockpitVisibility = isCockpit;
        const im = parts.interiorMeshes;
        const cockpitHideSeatRegex = /(seats|seat_reck|stich)/i;
        for (let k = 0; k < im.length; k++) {
          const m = im[k];
          // Prevent seat cushion/headrest from blocking/clipping camera when sliding driver seat back in first-person
          m.visible = showInt && !(isCockpit && cockpitHideSeatRegex.test(m.name || ""));
        }
        if (parts.custom && parts.custom.interiorMats) {
          const imats = parts.custom.interiorMats;
          for (let k = 0; k < imats.length; k++) {
            const mat = imats[k];
            if (isCockpit) {
              mat.emissive = mat.emissive || new THREE.Color(0x1e222a);
              mat.emissive.setHex(0x1a1f28);
              mat.emissiveIntensity = 0.28;
            } else {
              mat.emissiveIntensity = 0;
            }
          }
        }
        if (parts.clusterPlane) parts.clusterPlane.visible = showInt;
        if (parts.infoPlane) parts.infoPlane.visible = showInt;
        if (parts.custom && (parts.custom.clearGlassMat || parts.custom.glassMats) && !state.xRayMode) {
          const gMats = parts.custom.glassMats && parts.custom.glassMats.length
            ? parts.custom.glassMats
            : [parts.custom.clearGlassMat];
          for (const gm of gMats) {
            if (!gm) continue;
            const matchMesh = parts.glassMeshes && parts.glassMeshes.find((m) => m.material === gm || (Array.isArray(m.material) && m.material.indexOf(gm) !== -1));
            const baseGlass = (gm.userData && gm.userData.userTintOpacity !== undefined)
              ? gm.userData.userTintOpacity
              : (matchMesh && matchMesh.userData.baseGlassOpacity !== undefined
                ? matchMesh.userData.baseGlassOpacity
                : (parts.glassMeshes && parts.glassMeshes[0] && parts.glassMeshes[0].userData.baseGlassOpacity !== undefined
                  ? parts.glassMeshes[0].userData.baseGlassOpacity
                  : 0.34));
            if (isCockpit) {
              // Crystal-clear windscreen inside cockpit: remove muddy blue-black tint & disable redundant clearcoat overdraw
              gm.opacity = 0.06;
              gm.color.setHex(0xe8f3fc);
              gm.clearcoat = 0.0;
              gm.envMapIntensity = 0.18;
            } else {
              gm.opacity = (showInt || gm.userData.userTintActive) ? baseGlass : Math.max(baseGlass, 0.42);
              gm.color.setHex(gm.userData && gm.userData.exteriorTintHex !== undefined ? gm.userData.exteriorTintHex : 0x101c26);
              gm.clearcoat = 1.0;
              gm.envMapIntensity = 1.35;
            }
          }
        }
      }
      if (parts.shadowProxyGrp) {
        parts.shadowProxyGrp.visible = sun.castShadow && !state.xRayMode && !isCockpit;
      }

      // Steering wheel & screens update only when interior visible (or rider rig present)
      if (showInt || (sim.spec && sim.spec.isMotorcycle) || (parts.custom && parts.custom.sheruRig)) {
        if (parts.steeringWheel) {
          const axis = parts.steeringAxis || "z";
          if (sim.spec && sim.spec.isMotorcycle) {
            const motoSteer = state.showroomMode ? 0 : (sim.wheels[0].renderSteerAngle !== undefined ? sim.wheels[0].renderSteerAngle : sim.wheels[0].steerAngle);
            parts.steeringWheel.rotation[axis] = motoSteer;
            if (state._lastMotoSteer !== motoSteer) {
              state._lastMotoSteer = motoSteer;
              parts.steeringWheel.updateMatrixWorld(true);
            }
          } else {
            const targetSteerVis = state.showroomMode ? 0 : (parts.steeringDir || 1) * sim.rackAngleRad;
            if (state._lastSteerWheelObj !== parts.steeringWheel) {
              state._lastSteerWheelObj = parts.steeringWheel;
              state._smoothSteerWheelAngle = targetSteerVis;
            }
            const swAlpha = 1 - Math.exp(-8.5 * Math.min(0.05, frameDt || 0.016));
            state._smoothSteerWheelAngle += (targetSteerVis - state._smoothSteerWheelAngle) * swAlpha;
            parts.steeringWheel.rotation[axis] = state._smoothSteerWheelAngle;
          }
        }
        if (parts.custom && parts.custom.bulletDial) {
          parts.custom.bulletDial.update(
            state.showroomMode ? 0 : (sim.speedKmh || 0),
            sim.drivetrain ? sim.drivetrain.gear : 1,
            sim.controls ? sim.controls.gearboxMode : "auto",
            sim.drivetrain ? sim.drivetrain.odometerKm : 0
          );
        }
        if (parts.custom && parts.custom.hiluxCluster) {
          parts.custom.hiluxCluster.update(sim, frameDt);
        }
        if (parts.custom && parts.custom.splendorCluster) {
          const fuelMax = (sim.spec && sim.spec.engine && sim.spec.engine.fuelTankLiters) ? sim.spec.engine.fuelTankLiters : 11;
          const fuelFrac = sim.drivetrain ? Math.max(0, Math.min(1, (sim.drivetrain.fuelLiters || 0) / fuelMax)) : 1;
          const blinkNow = sim.lighting ? (sim.lighting.indicatorPhase < 0.5) : false;
          const indLOn = !!(sim.lighting && (sim.lighting.leftIndicator || sim.lighting.hazards) && blinkNow);
          const indROn = !!(sim.lighting && (sim.lighting.rightIndicator || sim.lighting.hazards) && blinkNow);
          parts.custom.splendorCluster.update(
            state.showroomMode ? 0 : Math.max(0, sim.speedKmh || 0),
            fuelFrac,
            sim.drivetrain ? sim.drivetrain.gear : 0,
            !!(sim.lighting && sim.lighting.headlights >= 2),
            indLOn,
            indROn,
            sim.drivetrain ? sim.drivetrain.odometerKm : 0,
            frameDt
          );
        }
        if (parts.custom && parts.custom.sheruRig) {
          const stA = state.showroomMode ? 0 : (sim.wheels[0].renderSteerAngle !== undefined ? sim.wheels[0].renderSteerAngle : sim.wheels[0].steerAngle);
          const spdK = state.showroomMode ? 0 : (sim.speedKmh || 0);
          if (carRoot && carRoot.updateMatrixWorld) carRoot.updateMatrixWorld(true);
          parts.custom.sheruRig.update(stA, spdK, frameDt);
        }
        if (parts.gearStickGroup) {
          parts.gearStickGroup.rotation.x = sim.drivetrain.gear === -1 ? -0.22 : sim.drivetrain.gear === 0 ? 0.0 : 0.22;
        }
        if (parts.custom && parts.custom.fortunerNeedles) {
          const fn = parts.custom.fortunerNeedles;
          const tgtRpm = Math.max(0, Math.min(1, (sim.drivetrain.rpm || 0) / 6000));
          const tgtSpd = Math.max(0, Math.min(1, Math.abs(sim.speedKmh || 0) / 200));
          fn.rpmSmooth += (tgtRpm - fn.rpmSmooth) * 0.35;
          fn.spdSmooth += (tgtSpd - fn.spdSmooth) * 0.35;
          const sweepRad = (210 * Math.PI) / 180;
          if (fn.rpmPivot) fn.rpmPivot.rotation.z = -fn.rpmSmooth * sweepRad;
          if (fn.speedPivot) fn.speedPivot.rotation.z = -fn.spdSmooth * sweepRad;
        }
        if (parts.custom && parts.custom.swiftNeedles) {
          const sn = parts.custom.swiftNeedles;
          const engOn = !!(sim.drivetrain && sim.drivetrain.engineRunning);
          const hlOn = !!(sim.lighting && sim.lighting.headlights > 0);
          const drlOn = !!(sim.lighting && sim.lighting.drl !== false);
          const tgtRpm = engOn ? Math.max(0, Math.min(1, (sim.drivetrain.rpm || 0) / 8000)) : 0;
          const tgtSpd = engOn ? Math.max(0, Math.min(1, Math.abs(sim.speedKmh || 0) / 220)) : 0;
          sn.rpmSmooth += (tgtRpm - sn.rpmSmooth) * 0.35;
          sn.spdSmooth += (tgtSpd - sn.spdSmooth) * 0.35;
          const sweepRad = (290 * Math.PI) / 180;
          if (sn.rpmPivot) sn.rpmPivot.rotation.z = Math.PI - sn.rpmSmooth * sweepRad;
          if (sn.speedPivot) sn.speedPivot.rotation.z = Math.PI - sn.spdSmooth * sweepRad;
          const bladeEm = hlOn ? (engOn ? 1.30 : 0.90) : (engOn ? 0.85 : 0.08);
          const tipEm = hlOn ? (engOn ? 1.15 : 0.80) : (engOn ? 0.78 : 0.08);
          if (sn.bladeMat) sn.bladeMat.emissiveIntensity = bladeEm;
          if (sn.tipMat) sn.tipMat.emissiveIntensity = tipEm;
          if (parts.custom.swiftBacklightMats) {
            const opaqueEm = hlOn ? (engOn ? 1.05 : 0.72) : (engOn ? 0.58 : 0.04);
            const transEm = hlOn ? (engOn ? 0.68 : 0.48) : (engOn ? 0.38 : 0.04);
            for (const bm of parts.custom.swiftBacklightMats) {
              const isOpaque = (bm.name || "").toLowerCase() === "vehicle_dash_emissive_opaque";
              bm.emissiveIntensity = isOpaque ? opaqueEm : transEm;
            }
          }
        }
        if (parts.custom && parts.custom.balenoNeedles) {
          const bn = parts.custom.balenoNeedles;
          const engOn = !!(sim.drivetrain && sim.drivetrain.engineRunning);
          const hlOn = !!(sim.lighting && sim.lighting.headlights > 0);
          const tgtRpm = engOn ? Math.max(0, Math.min(1, (sim.drivetrain.rpm || 0) / 8000)) : 0;
          const tgtSpd = engOn ? Math.max(0, Math.min(1, Math.abs(sim.speedKmh || 0) / 220)) : 0;
          bn.rpmSmooth += (tgtRpm - bn.rpmSmooth) * 0.35;
          bn.spdSmooth += (tgtSpd - bn.spdSmooth) * 0.35;
          if (bn.rpmPivot) bn.rpmPivot.rotation.z = bn.rpmStartAng - bn.rpmSmooth * bn.rpmSweepRad;
          if (bn.speedPivot) bn.speedPivot.rotation.z = bn.spdStartAng - bn.spdSmooth * bn.spdSweepRad;
          if (bn.bladeMat) bn.bladeMat.emissiveIntensity = hlOn ? (engOn ? 1.25 : 0.85) : (engOn ? 0.85 : 0.08);
          if (bn.tipMat) bn.tipMat.emissiveIntensity = hlOn ? (engOn ? 1.15 : 0.80) : (engOn ? 0.80 : 0.08);
          if (parts.custom.balenoBacklightMats) {
            const em = hlOn ? (engOn ? 0.95 : 0.65) : (engOn ? 0.62 : 0.05);
            for (const bm of parts.custom.balenoBacklightMats) bm.emissiveIntensity = em;
          }
        }
        if (parts.custom && parts.custom.innovaCluster) {
          const ic = parts.custom.innovaCluster;
          const engOn = !!(sim.drivetrain && sim.drivetrain.engineRunning);
          const hlOn = !!(sim.lighting && sim.lighting.headlights > 0);
          const tgtRpm = engOn ? Math.max(0, Math.min(1, (sim.drivetrain.rpm || 0) / 6000)) : 0;
          const tgtSpd = Math.max(0, Math.min(1, Math.abs(sim.speedKmh || 0) / 200));
          const alpha = 1 - Math.exp(-16 * Math.min(0.05, frameDt || 0.016));
          ic.rpmSmooth += (tgtRpm - ic.rpmSmooth) * alpha;
          ic.spdSmooth += (tgtSpd - ic.spdSmooth) * alpha;
          if (ic.rpmPivot) ic.rpmPivot.rotation.z = ic.rpmStartAng - ic.rpmSmooth * ic.rpmSweepRad;
          if (ic.speedPivot) ic.speedPivot.rotation.z = ic.spdStartAng - ic.spdSmooth * ic.spdSweepRad;
          if (ic.needleMat) ic.needleMat.emissiveIntensity = engOn ? (hlOn ? 1.45 : 1.10) : 0.08;
          if (ic.dialMat) ic.dialMat.emissiveIntensity = engOn ? (hlOn ? 1.05 : 0.85) : 0.12;
        }
        state.screenFrameCounter++;
        const nowDispMs = (typeof performance !== "undefined" && performance.now) ? performance.now() : 0;
        const wantCluster = nowDispMs > 0
          ? (nowDispMs - (state._lastClusterDispMs || 0) >= (isCockpit ? 62 : 500))
          : (state.screenFrameCounter % (isCockpit ? 8 : 30) === 0);
        const wantInfo = nowDispMs > 0
          ? (nowDispMs - (state._lastInfoDispMs || 0) >= (isCockpit ? 260 : 1000))
          : (state.screenFrameCounter % (isCockpit ? 24 : 60) === 3);
        if (wantCluster) state._lastClusterDispMs = nowDispMs;
        if (wantInfo) state._lastInfoDispMs = nowDispMs;
        if (parts.custom && parts.custom.isScorpioDisplay && ApexSim.ScorpioDisplays) {
          const hlOn = sim.lighting && sim.lighting.headlights > 0;
          if (parts.custom.clusterMat) parts.custom.clusterMat.emissiveIntensity = hlOn ? 1.05 : 0.92;
          if (parts.custom.infoMat) parts.custom.infoMat.emissiveIntensity = hlOn ? 1.02 : 0.92;
          if (wantCluster) {
            if (typeof parts.custom.renderClusterFn === "function") {
              parts.custom.renderClusterFn(parts, sim);
            } else {
              ApexSim.ScorpioDisplays.renderCluster(parts, sim);
            }
          }
          if (wantInfo) {
            ApexSim.ScorpioDisplays.renderInfotainment(parts, sim);
          }
        } else if (parts.custom && parts.custom.isDefenderDisplay && ApexSim.DefenderDisplays) {
          const hlOn = sim.lighting && sim.lighting.headlights > 0;
          if (parts.custom.clusterMat) parts.custom.clusterMat.emissiveIntensity = hlOn ? 1.05 : 0.92;
          if (parts.custom.infoMat) parts.custom.infoMat.emissiveIntensity = hlOn ? 1.02 : 0.92;
          if (wantCluster) {
            ApexSim.DefenderDisplays.renderCluster(parts, sim);
          }
          if (wantInfo) {
            ApexSim.DefenderDisplays.renderInfotainment(parts, sim);
          }
        } else if (parts.custom && parts.custom.seltosCluster && typeof parts.custom.seltosCluster.update === "function") {
          if (wantCluster) parts.custom.seltosCluster.update(sim);
        } else if (parts.custom && typeof parts.custom.renderEndeavourCluster === "function") {
          if (wantCluster) parts.custom.renderEndeavourCluster(parts, sim, frameDt);
        } else if (parts.custom && parts.custom.isFortunerDisplay && ApexSim.FortunerDisplays) {
          if (wantCluster) {
            ApexSim.FortunerDisplays.renderMid(parts, sim);
          }
          if (wantInfo) {
            ApexSim.FortunerDisplays.renderInfotainment(parts, sim);
          }
        } else if (wantCluster) {
          ApexSim.VehicleModels.updateInteriorScreens(parts, sim);
        }
      }

      const baseFov = state.cinematic.isActive()
        ? M.lerp(46, 56, M.clamp(Math.abs(sim.speedKmh) / 140, 0, 1))
        : isCockpit
        ? M.clamp(((sim.spec && sim.spec.cameraConfig && sim.spec.cameraConfig.cockpitFovDeg) || seatState.fovDeg || 68) + (state.cockpitZoomOffset || 0), 34, 88)
        : M.lerp(54, 65, M.clamp(sim.speedKmh / 180, 0, 1));
      const portraitBoost = camera.aspect < 1 ? M.clamp((1 - camera.aspect) * 28, 0, 20) : 0;
      const ultrawideTrim = camera.aspect > 1.9 ? M.clamp((camera.aspect - 1.9) * 10, 0, 6) : 0;
      const targetFov = M.clamp(baseFov + portraitBoost - ultrawideTrim, 34, 96);
      const desiredNear = isCockpit ? 0.12 : 0.38;
      if (Math.abs(camera.fov - targetFov) > 0.08 || Math.abs(camera.near - desiredNear) > 0.02) {
        camera.fov = M.lerp(camera.fov, targetFov, Math.min(1, frameDt * 8));
        camera.near = desiredNear;
        camera.updateProjectionMatrix();
      }

      if (parts.motoLeanGroup) {
        parts.motoLeanGroup.rotation.z = state.showroomMode ? 0 : (sim.motoLeanRad || 0);
      }
      const showArms = parts.mechFrameGroup.visible;
      for (let i = 0; i < 4; i++) {
        const w = sim.wheels[i];
        const cp = parts.corners[i];
        const uVis = state.showroomMode ? 0 : (w.renderU !== undefined ? w.renderU : w.u);
        let hubIsoZ = w.zFreeBody + uVis;
        if (sim.spec && sim.spec.isMotorcycle) {
          const rW = (w.isFront ? sim.spec.tires.front.radiusM : sim.spec.tires.rear.radiusM) || 0.343;
          hubIsoZ = Math.max(-sim.spec.chassis.cgHeight + rW, hubIsoZ);
        }
        _tmpHubThree.x = (sim.spec && sim.spec.isMotorcycle) ? (w.latOffsetM || 0) : -w.mountY;
        _tmpHubThree.y = hubIsoZ;
        _tmpHubThree.z = -w.mountX;
        const steerA = state.showroomMode ? 0 : (w.renderSteerAngle !== undefined ? w.renderSteerAngle : w.steerAngle);
        if (i === 0 && sim.spec && sim.spec.isMotorcycle && parts.frontWheelAnchor && parts.motoLeanGroup) {
          // Always sync world matrices before converting frontWheelAnchor into motoLeanGroup local space
          // (prevents wheel displacement right after map teleportation or spawn)
          carRoot.updateMatrixWorld(true);
          parts.frontWheelAnchor.getWorldPosition(_tmpMotoAxleW);
          parts.motoLeanGroup.worldToLocal(_tmpMotoAxleW);
          _tmpHubThree.x = _tmpMotoAxleW.x + (w.latOffsetM || 0);
          const motoFzDelta = (w.baseMountX !== undefined) ? (-w.mountX - (-w.baseMountX)) : 0;
          _tmpHubThree.z = _tmpMotoAxleW.z + motoFzDelta;
        }

        cp.hubGroup.position.set(_tmpHubThree.x, _tmpHubThree.y, _tmpHubThree.z);
        cp.knuckleYaw.rotation.y = (i === 0 && sim.spec && sim.spec.isMotorcycle && parts.frontWheelAnchor) ? steerA * 0.906 : steerA;
        cp.knuckleCamber.rotation.z = state.showroomMode ? 0 : w.camberBodyRad;
        cp.spinGroup.rotation.x = state.showroomMode ? 0 : -(w.renderSpinAngle !== undefined ? w.renderSpinAngle : w.spinAngle);

        if (w.rotorTempC > 280) {
          const heatNorm = M.clamp((w.rotorTempC - 280) / 560, 0, 1);
          cp.rotorMat.emissive.setRGB(1.0 * heatNorm, 0.28 * heatNorm * heatNorm, 0.02 * heatNorm);
          cp.rotorMat.emissiveIntensity = heatNorm * 3.8;
        } else if (cp.rotorMat.emissiveIntensity !== 0) {
          cp.rotorMat.emissiveIntensity = 0;
        }

        if (showArms) {
          _tmpUpperF.x = _tmpHubThree.x; _tmpUpperF.y = _tmpHubThree.y + 0.13; _tmpUpperF.z = _tmpHubThree.z;
          _tmpUpperR.x = _tmpHubThree.x; _tmpUpperR.y = _tmpHubThree.y + 0.13; _tmpUpperR.z = _tmpHubThree.z;
          _tmpCoil.x = _tmpHubThree.x + w.side * 0.06; _tmpCoil.y = _tmpHubThree.y + 0.02; _tmpCoil.z = _tmpHubThree.z;
          updateArmMesh(cp.lowerArmF, cp.inboardLowerF, _tmpHubThree);
          updateArmMesh(cp.lowerArmR, cp.inboardLowerR, _tmpHubThree);
          updateArmMesh(cp.upperArmF, cp.inboardUpperF, _tmpUpperF);
          updateArmMesh(cp.upperArmR, cp.inboardUpperR, _tmpUpperR);
          updateArmMesh(cp.coilover, cp.shockTower, _tmpCoil);
        }
      }

      if (state.forceLines.group.visible) {
        updateForceVectorVisuals(state.forceLines, sim);
      }

      if (!state.showroomMode) updateSkidAndSmoke(state, sim, frameDt);
      updateCamera(state, sim, frameDt);
      if (state.worldCtrl && !state.showroomMode) {
        camera.updateMatrixWorld();
        _projScreenMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        _frustum.setFromProjectionMatrix(_projScreenMatrix);
        state.worldCtrl.update(camera.position, state.graphicsSettings, false, sim, _frustum);
      }

      const nowHudMs = performance.now();
      if (_lastHudUpdateMs > 0) updateAdaptiveScaler(nowHudMs - _lastHudUpdateMs);
      _lastHudUpdateMs = nowHudMs;

      if (renderer.shadowMap.enabled) {
        state._shadowSkip = (state._shadowSkip || 0) + 1;
        const moving = Math.abs(sim.speedKmh) > 0.4 || state.showroomMode;
        const lastSX = state._lastShadowX !== undefined ? state._lastShadowX : 1e9;
        const lastSY = state._lastShadowY !== undefined ? state._lastShadowY : 1e9;
        const movedSh = Math.hypot(sim.pos.x - lastSX, sim.pos.y - lastSY);
        const shInterval = isCockpit
          ? (_adaptiveScale < 0.86 ? 48 : 36)
          : (_adaptiveScale < 0.86 ? 40 : 28);
        if (state.showroomMode || !state._shadowInitDone || (moving && (movedSh > 12 || (state._shadowSkip % shInterval === 0 && movedSh > 1.8)))) {
          renderer.shadowMap.needsUpdate = true;
          state._shadowInitDone = true;
          state._lastShadowX = sim.pos.x;
          state._lastShadowY = sim.pos.y;
        }
      }
      if (state._lowContactShadow && state._lowContactShadow.visible && sim && sim.pos) {
        const cgH = (sim.spec && sim.spec.chassis && sim.spec.chassis.cgHeight) ? sim.spec.chassis.cgHeight : 0.72;
        state._lowContactShadow.position.set(carRoot.position.x, carRoot.position.y - cgH + 0.04, carRoot.position.z);
        state._lowContactShadow.rotation.y = (sim.yaw || 0) + Math.PI * 0.5;
      }
      renderer.render(scene, camera);
    }

    applyGraphicsSettings({
      preset: "medium",
      renderScale: 1.0,
      shadowQuality: "medium",
      drawDistance: 1200,
      vegetationDensity: "medium",
      envDetail: "medium",
    });

    function getSeatPrefs() {
      return { ...seatState, vehicleId: activeSeatVehicleId };
    }

    function setSeatPrefs(patch) {
      if (!patch) return getSeatPrefs();
      if (patch.foreAftCm !== undefined) seatState.foreAftCm = M.clamp(Number(patch.foreAftCm), -18, 18);
      if (patch.heightCm !== undefined) seatState.heightCm = M.clamp(Number(patch.heightCm), -10, 12);
      if (patch.eyeHeightCm !== undefined) seatState.eyeHeightCm = M.clamp(Number(patch.eyeHeightCm), -8, 10);
      if (patch.tiltDeg !== undefined) seatState.tiltDeg = M.clamp(Number(patch.tiltDeg), -15, 15);
      if (patch.fovDeg !== undefined) seatState.fovDeg = M.clamp(Number(patch.fovDeg), 50, 88);
      if (patch.shakePct !== undefined) seatState.shakePct = M.clamp(Number(patch.shakePct), 0, 100);
      if (patch.shakeEnabled !== undefined) seatState.shakeEnabled = !!patch.shakeEnabled;
      return getSeatPrefs();
    }

    function saveSeatPrefs() {
      seatPrefsMap[activeSeatVehicleId] = { ...seatState };
      try {
        global.localStorage.setItem(SEAT_STORAGE, JSON.stringify(seatPrefsMap));
      } catch (_) {}
      return getSeatPrefs();
    }

    function resetSeatPrefs() {
      Object.assign(seatState, activeDefaultSeat);
      delete seatPrefsMap[activeSeatVehicleId];
      try {
        global.localStorage.setItem(SEAT_STORAGE, JSON.stringify(seatPrefsMap));
      } catch (_) {}
      return getSeatPrefs();
    }

    const screenRaycaster = new THREE.Raycaster();
    const screenPointer = new THREE.Vector2();
    function pickInfotainmentClick(clientX, clientY, sim) {
      const parts = state.carParts;
      if (!parts || !parts.infoPlane || !parts.infoPlane.visible) return false;
      const disp = (parts.custom && parts.custom.isDefenderDisplay && ApexSim.DefenderDisplays)
        ? ApexSim.DefenderDisplays
        : (parts.custom && parts.custom.isFortunerDisplay && ApexSim.FortunerDisplays)
          ? ApexSim.FortunerDisplays
          : (parts.custom && parts.custom.isScorpioDisplay && ApexSim.ScorpioDisplays)
            ? ApexSim.ScorpioDisplays
            : null;
      if (!disp) return false;
      if (CAMERA_MODES[state.camIdx].id !== "cockpit") return false;
      const rect = renderer.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return false;
      screenPointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      screenPointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      screenRaycaster.setFromCamera(screenPointer, state.camera);
      if (parts.custom && parts.custom.isFortunerDisplay && parts.clusterPlane && parts.clusterPlane.visible) {
        const midHits = screenRaycaster.intersectObject(parts.clusterPlane, false);
        if (midHits.length) {
          ApexSim.FortunerDisplays.cycleMidPage(parts, sim);
          return true;
        }
      }
      const hits = screenRaycaster.intersectObject(parts.infoPlane, false);
      if (!hits.length || !hits[0].uv) return false;
      const cx = hits[0].uv.x * disp.INFO_W;
      const cy = (1 - hits[0].uv.y) * disp.INFO_H;
      return disp.handleTouch(parts, sim, cx, cy);
    }

    function prewarmTraffic(prototypes, pool) {
      if (!prototypes || !prototypes.length) return 0;
      const t0 = (typeof performance !== "undefined" && performance.now) ? performance.now() : 0;
      const progsBefore = (renderer.info && renderer.info.programs) ? renderer.info.programs.length : 0;
      const texBefore = (renderer.info && renderer.info.memory) ? renderer.info.memory.textures : 0;
      const seen = new Set();
      const restored = [];
      const src = pool && pool.length ? pool : [];
      for (let i = 0; i < src.length; i++) {
        const v = src[i];
        if (!v || !v.proto || seen.has(v.proto.id)) continue;
        seen.add(v.proto.id);
        restored.push([v, v.group.visible, v.detailMesh.visible, v.lod1Mesh.visible]);
        v.group.visible = true;
        v.detailMesh.visible = true;
        v.lod1Mesh.visible = true;
      }
      try {
        renderer.compile(scene, camera);
      } catch (_) {}
      finally {
        for (let i = 0; i < restored.length; i++) {
          const [v, gv, dv, lv] = restored[i];
          v.group.visible = gv;
          v.detailMesh.visible = dv;
          v.lod1Mesh.visible = lv;
        }
      }
      const progsAfter = (renderer.info && renderer.info.programs) ? renderer.info.programs.length : 0;
      const texAfter = (renderer.info && renderer.info.memory) ? renderer.info.memory.textures : 0;
      const ms = t0 > 0 ? +(performance.now() - t0).toFixed(1) : 0;
      ApexSim._trafficPrewarmMs = ms;
      ApexSim._prewarmProof = ApexSim._prewarmProof || {};
      ApexSim._prewarmProof.traffic = { ms, progsBefore, progsAfter, texBefore, texAfter, protosCompiled: seen.size };
      return ms;
    }

    function prewarmScene() {
      const t0 = (typeof performance !== "undefined" && performance.now) ? performance.now() : 0;
      const progsBefore = (renderer.info && renderer.info.programs) ? renderer.info.programs.length : 0;
      const texBefore = (renderer.info && renderer.info.memory) ? renderer.info.memory.textures : 0;
      try { renderer.compile(scene, camera); } catch (_) {}
      const progsAfter = (renderer.info && renderer.info.programs) ? renderer.info.programs.length : 0;
      const texAfter = (renderer.info && renderer.info.memory) ? renderer.info.memory.textures : 0;
      const ms = t0 > 0 ? +(performance.now() - t0).toFixed(1) : 0;
      ApexSim._scenePrewarmMs = ms;
      ApexSim._prewarmProof = ApexSim._prewarmProof || {};
      ApexSim._prewarmProof.player = { ms, progsBefore, progsAfter, texBefore, texAfter };
      return ms;
    }

    return {
      prewarmScene,
      prewarmTraffic,
      rebuildCar,
      applyCustomization,
      getScene: () => state.scene,
      getCamera: () => state.camera,
      update,
      resize,
      applyGraphicsSettings,
      detectDeviceProfile,
      getGraphicsSettings: () => ({ ...state.graphicsSettings }),
      getPerfStats: () => ({
        calls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        geometries: renderer.info.memory.geometries,
        textures: renderer.info.memory.textures,
      }),
      getSeatPrefs,
      setSeatPrefs,
      saveSeatPrefs,
      resetSeatPrefs,
      setXRay,
      setForceVectors,
      cycleCamera,
      setCameraIndex,
      updateOrbit,
      setOrbit,
      getCameraMode: () => CAMERA_MODES[state.camIdx],
      getOrbitDist: () => state.orbitDist,
      getCarRoot: () => state.carRoot,
      getCarParts: () => state.carParts,
      getCamera: () => state.camera,
      pickInfotainmentClick,
      setCinematic(enabled) {
        const cineIdx = CAMERA_MODES.findIndex((m) => m.id === "cinematic");
        const orbitIdx = CAMERA_MODES.findIndex((m) => m.id === "orbit");
        const curId = CAMERA_MODES[state.camIdx].id;
        if (enabled && curId !== "cinematic") {
          setCameraIndex(cineIdx >= 0 ? cineIdx : 0);
        } else if (!enabled) {
          if (curId === "cinematic" || curId === "cinematic_shoot") {
            setCameraIndex(orbitIdx >= 0 ? orbitIdx : 0);
          } else {
            state.cinematic.disable();
            state.cinematicShoot.disable();
            state.camera.up.set(0, 1, 0);
          }
        }
      },
      isCinematic: () => CAMERA_MODES[state.camIdx].id === "cinematic",
      isCinematicShoot: () => CAMERA_MODES[state.camIdx].id === "cinematic_shoot",
      setCinematicShoot(enabled) {
        const shootIdx = CAMERA_MODES.findIndex((m) => m.id === "cinematic_shoot");
        if (enabled && shootIdx >= 0) setCameraIndex(shootIdx);
        else if (!enabled) this.setCinematic(false);
      },
      getCinematicLabel: () => state.cinematic.getShotLabel(),
      getCinematicShootLabel: () => state.cinematicShoot.getShotLabel(),
      nextCinematicShot: () => state.cinematic.nextShot(),
      isShowroomMode: () => !!state.showroomMode,
      setShowroomMode(enabled) {
        const next = !!enabled;
        if (state.showroomMode === next) return;
        state.showroomMode = next;
        if (next) {
          state._savedBg = scene.background;
          state._savedFog = scene.fog;
          state._savedSunCol = sun.color.getHex();
          state._savedSunInt = sun.intensity;
          state._savedHemiSky = hemi.color.getHex();
          state._savedHemiGnd = hemi.groundColor.getHex();
          state._savedHemiInt = hemi.intensity;
          scene.background = studioBg;
          scene.fog = null;
          sun.color.setHex(0xfffcf8);
          sun.intensity = 1.65;
          hemi.color.setHex(0xf1f5ff);
          hemi.groundColor.setHex(0x090b0f);
          hemi.intensity = 0.88;
          const keep = new Set([carRoot, sun, sun.target, hemi, headSpot, studioFloor, studioRimLight, studioRimLight.target]);
          state._hiddenForShowroom = [];
          for (let i = 0; i < scene.children.length; i++) {
            const ch = scene.children[i];
            if (!keep.has(ch) && ch.visible) {
              state._hiddenForShowroom.push(ch);
              ch.visible = false;
            }
          }
          studioFloor.visible = true;
          studioRimLight.visible = true;
          state.orbitYaw = 2.48;
          state.orbitPitch = 0.20;
          state.orbitDist = 6.2;
        } else {
          if (state._savedBg !== undefined) scene.background = state._savedBg;
          if (state._savedFog !== undefined) scene.fog = state._savedFog;
          if (state._savedSunCol !== undefined) sun.color.setHex(state._savedSunCol);
          if (state._savedSunInt !== undefined) sun.intensity = state._savedSunInt;
          if (state._savedHemiSky !== undefined) hemi.color.setHex(state._savedHemiSky);
          if (state._savedHemiGnd !== undefined) hemi.groundColor.setHex(state._savedHemiGnd);
          if (state._savedHemiInt !== undefined) hemi.intensity = state._savedHemiInt;
          if (state._hiddenForShowroom) {
            for (let i = 0; i < state._hiddenForShowroom.length; i++) {
              state._hiddenForShowroom[i].visible = true;
            }
            state._hiddenForShowroom = null;
          }
          studioFloor.visible = false;
          studioRimLight.visible = false;
          state.orbitYaw = 0.72;
          state.orbitPitch = 0.24;
          state.orbitDist = 6.4;
        }
      },
    };
  }

  function updateArmMesh(mesh, pA, pB) {
    const dx = pB.x - pA.x;
    const dy = pB.y - pA.y;
    const dz = pB.z - pA.z;
    const len = Math.hypot(dx, dy, dz) || 0.001;
    mesh.position.set((pA.x + pB.x) * 0.5, (pA.y + pB.y) * 0.5, (pA.z + pB.z) * 0.5);
    mesh.scale.set(1, len, 1);
    _tmpArmDir.set(dx / len, dy / len, dz / len);
    mesh.quaternion.setFromUnitVectors(_upAxis, _tmpArmDir);
  }

  function createForceVectorVisuals(scene) {
    const group = new THREE.Group();
    group.visible = false;
    scene.add(group);
    const corners = [];
    for (let i = 0; i < 4; i++) {
      const mkLine = (color) => {
        const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 1, 0)]);
        const mat = new THREE.LineBasicMaterial({ color, depthTest: false });
        const line = new THREE.Line(geo, mat);
        line.renderOrder = 999;
        group.add(line);
        return line;
      };
      corners.push({
        fzLine: mkLine(0xfacc15),
        fxLine: mkLine(0x22c55e),
        fyLine: mkLine(0x38bdf8),
      });
    }
    return { group, corners };
  }

  function setLineSeg(line, ax, ay, az, bx, by, bz) {
    const attr = line.geometry.attributes.position;
    attr.setXYZ(0, ax, ay, az);
    attr.setXYZ(1, bx, by, bz);
    attr.needsUpdate = true;
  }

  function updateForceVectorVisuals(vis, sim) {
    const scale = 0.00022;
    for (let i = 0; i < 4; i++) {
      const w = sim.wheels[i];
      const cp = M.isoVecToThree(w.worldContactPos);
      const vc = vis.corners[i];

      const fzLen = w.tire.fz * scale;
      setLineSeg(vc.fzLine, cp.x, cp.y + 0.03, cp.z, cp.x, cp.y + 0.03 + fzLen, cp.z);

      const bodyFwd3 = M.isoVecToThree(M.quatRotateVec(sim.quat, { x: Math.cos(w.steerAngle), y: Math.sin(w.steerAngle), z: 0 }));
      const bodyLeft3 = M.isoVecToThree(M.quatRotateVec(sim.quat, { x: -Math.sin(w.steerAngle), y: Math.cos(w.steerAngle), z: 0 }));

      const fxScale = w.tire.fx * scale;
      const fyScale = w.tire.fy * scale;
      setLineSeg(vc.fxLine, cp.x, cp.y + 0.06, cp.z, cp.x + bodyFwd3.x * fxScale, cp.y + 0.06 + bodyFwd3.y * fxScale, cp.z + bodyFwd3.z * fxScale);
      setLineSeg(vc.fyLine, cp.x, cp.y + 0.06, cp.z, cp.x + bodyLeft3.x * fyScale, cp.y + 0.06 + bodyLeft3.y * fyScale, cp.z + bodyLeft3.z * fyScale);
    }
  }

  function createSkidPool(scene) {
    const maxSegs = 900;
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(maxSegs * 6 * 3);
    const colors = new Float32Array(maxSegs * 6 * 3);
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    const mat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    scene.add(mesh);
    return { maxSegs, cursor: 0, mesh, positions, colors };
  }

  function emitSkidQuad(pool, p0, p1, rightVec, width, shade) {
    const idx = pool.cursor * 18;
    const hw = width * 0.45;
    const rx = rightVec.x * hw, rz = rightVec.z * hw;
    const ax = p0.x - rx, ay = p0.y + 0.032, az = p0.z - rz;
    const bx = p0.x + rx, by = p0.y + 0.032, bz = p0.z + rz;
    const cx = p1.x + rx, cy = p1.y + 0.032, cz = p1.z + rz;
    const dx = p1.x - rx, dy = p1.y + 0.032, dz = p1.z - rz;
    const pos = pool.positions;
    const col = pool.colors;

    pos[idx] = ax; pos[idx + 1] = ay; pos[idx + 2] = az;
    pos[idx + 3] = bx; pos[idx + 4] = by; pos[idx + 5] = bz;
    pos[idx + 6] = cx; pos[idx + 7] = cy; pos[idx + 8] = cz;
    pos[idx + 9] = ax; pos[idx + 10] = ay; pos[idx + 11] = az;
    pos[idx + 12] = cx; pos[idx + 13] = cy; pos[idx + 14] = cz;
    pos[idx + 15] = dx; pos[idx + 16] = dy; pos[idx + 17] = dz;
    for (let k = 0; k < 18; k++) col[idx + k] = shade;

    pool.cursor = (pool.cursor + 1) % pool.maxSegs;
    pool.mesh.geometry.attributes.position.needsUpdate = true;
    pool.mesh.geometry.attributes.color.needsUpdate = true;
  }

  function createSmokePool(scene) {
    const maxP = 90;
    const geo = new THREE.DodecahedronGeometry(0.30, 0);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.22, depthWrite: false });
    const mesh = new THREE.InstancedMesh(geo, mat, maxP);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.count = 0;
    mesh.visible = false;
    _smokeColor.setHex(0xe2e8f0);
    for (let i = 0; i < maxP; i++) mesh.setColorAt(i, _smokeColor);
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    scene.add(mesh);
    const particles = [];
    for (let i = 0; i < maxP; i++) {
      particles.push({ life: 0, maxLife: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, colorHex: 0xe2e8f0 });
    }
    return { mesh, particles, cursor: 0, activeCount: 0 };
  }

  function updateSkidAndSmoke(state, sim, dt) {
    if (sim.spec && sim.spec.isMotorcycle && sim.spec.id !== "hero_splendor") {
      state.lastSkidPos[0] = state.lastSkidPos[1] = state.lastSkidPos[2] = state.lastSkidPos[3] = null;
    } else {
    const isSplendorMoto = !!(sim.spec && sim.spec.id === "hero_splendor");
    const moving = Math.abs(sim.speedMps) >= 0.25;
    if (moving || isSplendorMoto || state.lastSkidPos[0] || state.lastSkidPos[1] || state.lastSkidPos[2] || state.lastSkidPos[3]) {
      const rightIso = M.quatRotateVec(sim.quat, { x: 0, y: -1, z: 0 });
      const right3 = M.isoVecToThree(rightIso);

      for (let i = 0; i < 4; i++) {
        if (isSplendorMoto && i !== 2) continue;
        const w = sim.wheels[i];
        const wheelSpec = w.isFront ? sim.spec.tires.front : sim.spec.tires.rear;
        const wc = w.worldContactPos;
        const cpx = -wc.y, cpy = wc.z, cpz = -wc.x;
        const offroad = w.surfaceType === "dirt" || w.surfaceType === "gravel" || w.surfaceType === "mud" || w.surfaceType === "grass";
        const slipping = moving && w.tire.fz > 100 && (w.tire.slipPowerW > 3200 || (offroad && sim.speedMps > 4.5));

        if (slipping && state.lastSkidPos[i]) {
          const prev = state.lastSkidPos[i];
          const dist = Math.hypot(cpx - prev.x, cpz - prev.z);
          if (dist > 0.16 && dist < 4.0) {
            const shade = offroad ? 0.22 : 0.06;
            const cur = { x: cpx, y: cpy, z: cpz };
            emitSkidQuad(state.skidPool, prev, cur, right3, wheelSpec.widthM, shade);
            state.lastSkidPos[i] = cur;

            if ((w.tire.slipPowerW > 6500 || (offroad && sim.speedMps > 6.5)) && Math.random() < 0.42) {
              const p = state.smokePool.particles[state.smokePool.cursor];
              state.smokePool.cursor = (state.smokePool.cursor + 1) % state.smokePool.particles.length;
              if (p.life <= 0) state.smokePool.activeCount = (state.smokePool.activeCount || 0) + 1;
              p.life = 0.01;
              p.maxLife = 0.75 + Math.random() * 0.45;
              p.x = cpx;
              p.y = cpy + 0.18;
              p.z = cpz;
              p.vx = (Math.random() - 0.5) * 1.2;
              p.vy = 0.6 + Math.random() * 0.8;
              p.vz = (Math.random() - 0.5) * 1.2;
              p.colorHex = offroad ? 0xb89668 : 0xe2e8f0;
            }
          }
        } else if (slipping) {
          state.lastSkidPos[i] = { x: cpx, y: cpy, z: cpz };
        } else {
          state.lastSkidPos[i] = null;
        }
      }
    }
    }

    const pool = state.smokePool;
    if ((pool.activeCount || 0) > 0) {
      let writeIdx = 0;
      const plist = pool.particles;
      for (let i = 0; i < plist.length; i++) {
        const p = plist[i];
        if (p.life <= 0) continue;
        p.life += dt;
        if (p.life >= p.maxLife) {
          p.life = 0;
          pool.activeCount = Math.max(0, pool.activeCount - 1);
          continue;
        }
        const u = p.life / p.maxLife;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        const fade = u < 0.65 ? 1.0 : Math.max(0, 1 - (u - 0.65) / 0.35);
        const sc = (0.65 + u * 2.8) * fade;
        _smokeDummy.position.set(p.x, p.y, p.z);
        _smokeDummy.scale.setScalar(sc);
        _smokeDummy.updateMatrix();
        pool.mesh.setMatrixAt(writeIdx, _smokeDummy.matrix);
        _smokeColor.setHex(p.colorHex);
        pool.mesh.setColorAt(writeIdx, _smokeColor);
        writeIdx++;
      }
      pool.mesh.count = writeIdx;
      pool.mesh.visible = writeIdx > 0;
      if (writeIdx > 0) {
        pool.mesh.instanceMatrix.needsUpdate = true;
        if (pool.mesh.instanceColor) pool.mesh.instanceColor.needsUpdate = true;
      }
    } else if (pool.mesh.visible) {
      pool.mesh.count = 0;
      pool.mesh.visible = false;
    }
  }

  function avoidCameraCollisions(camPosThree, carPosThree) {
    // Ground clearance
    const camIso = M.threeVecToIso(camPosThree);
    const camG = ApexSim.Track.sampleHeightAndSurface(camIso.x, camIso.y);
    if (camPosThree.y < camG.z + 0.75) {
      camPosThree.y = camG.z + 0.75;
    }

    // Push camera slightly up/inward if inside a village building collider
    for (const box of ApexSim.Track.COLLIDERS) {
      if (camIso.x >= box.minX - 0.6 && camIso.x <= box.maxX + 0.6 &&
          camIso.y >= box.minY - 0.6 && camIso.y <= box.maxY + 0.6 &&
          camIso.z < box.maxZ + 0.8) {
        camPosThree.lerp(carPosThree, 0.45);
        camPosThree.y = Math.max(camPosThree.y, box.maxZ + 0.8);
      }
    }
  }

  function updateCamera(state, sim, dt) {
    const mode = CAMERA_MODES[state.camIdx].id;
    const posePos = sim.renderPos || sim.pos;
    const poseQuat = sim.renderQuat || sim.quat;
    const camCfg = sim.spec.cameraConfig || {};

    const carPos3 = M.isoVecToThree(posePos);
    const fwdWorldIso = M.quatRotateVec(poseQuat, { x: 1, y: 0, z: 0 });
    const upWorldIso = M.quatRotateVec(poseQuat, { x: 0, y: 0, z: 1 });
    const fwd3 = M.isoVecToThree(fwdWorldIso);
    const up3 = M.isoVecToThree(upWorldIso);

    if (state.showroomMode || document.body.classList.contains("showroom-active")) {
      state.orbitYaw += dt * 0.22;
      const dist = state.orbitDist || 6.4;
      const r = state.camera.aspect < 1 ? dist * 1.48 : dist;
      const cx = carPos3.x + r * Math.cos(state.orbitPitch) * Math.sin(state.orbitYaw);
      const cy = carPos3.y + r * Math.sin(state.orbitPitch);
      const cz = carPos3.z + r * Math.cos(state.orbitPitch) * Math.cos(state.orbitYaw);
      state.camera.position.set(cx, Math.max(0.45, cy), cz);
      state.camera.up.set(0, 1, 0);
      state.camera.lookAt(carPos3.x, carPos3.y + 0.15, carPos3.z);
      return;
    }

    /* ── Cinematic Shoot autonomous director override ──────── */
    if (state.cinematicShoot && state.cinematicShoot.isActive()) {
      state.cinematicShoot.update(
        state.camera, carPos3, fwd3,
        sim.spec ? sim.spec.style : null, dt,
        state.camera.aspect
      );
      avoidCameraCollisions(state.camera.position, carPos3);
      state.camPosSmooth.copy(state.camera.position);
      state.camLookSmooth.set(carPos3.x, carPos3.y + 0.5, carPos3.z);
      return;
    }

    /* ── Cinematic camera override ─────────────────────────── */
    if (state.cinematic.isActive()) {
      state.cinematic.update(
        state.camera, carPos3, fwd3,
        sim.speedKmh, sim.controls.steer || 0, dt,
        state.camera.aspect
      );
      avoidCameraCollisions(state.camera.position, carPos3);
      state.camPosSmooth.copy(state.camera.position);
      state.camLookSmooth.set(carPos3.x, carPos3.y + 0.5, carPos3.z);
      return;
    }

    if (mode === "hood" || mode === "cockpit") {
      const baseOff = mode === "hood"
        ? (camCfg.hoodOffset || { x: 0.68, y: 0, z: 0.56 })
        : (camCfg.cockpitOffset || { x: -0.22, y: -0.385, z: 0.745 });
      let localX = baseOff.x;
      let localY = baseOff.y;
      let localZ = baseOff.z;
      let lookZ = -0.4;

      if (mode === "cockpit") {
        const seat = state.seatState;
        const m = state.seatMotion;
        const shakeScale = seat.shakeEnabled ? M.clamp((seat.shakePct || 0) / 100, 0, 1) : 0;

        // Smooth suspension heave, accel/brake surge & lateral cornering head compliance
        const avgSuspDot = (sim.wheels[0].uDot + sim.wheels[1].uDot + sim.wheels[2].uDot + sim.wheels[3].uDot) * 0.25;
        const targetHeave = M.clamp(-(sim.gForceVert - 1.0) * 0.018 - avgSuspDot * 0.012, -0.026, 0.026);
        const springAcc = (targetHeave - m.heave) * 95 - m.heaveVel * 14;
        m.heaveVel += springAcc * dt;
        m.heave = M.clamp(m.heave + m.heaveVel * dt, -0.028, 0.028);

        const targetSurge = M.clamp(-sim.gForceLong * 0.024, -0.026, 0.026);
        const targetLat = M.clamp(-sim.gForceLat * 0.020, -0.022, 0.022);
        const targetRoll = M.clamp(-sim.rollDeg * 0.0028, -0.022, 0.022);
        const headLerp = Math.min(1, dt * 9.5);
        m.surge = M.lerp(m.surge, targetSurge, headLerp);
        m.lat = M.lerp(m.lat, targetLat, headLerp);
        m.roll = M.lerp(m.roll, targetRoll, headLerp);

        m.shakePhase += dt * (18 + sim.speedMps * 1.4);
        const vibAmp = shakeScale * (0.0014 * M.clamp(sim.speedKmh / 100, 0, 1.2));
        const vibZ = vibAmp * Math.sin(m.shakePhase);
        const vibY = vibAmp * 0.6 * Math.cos(m.shakePhase * 1.37);

        localX += (seat.foreAftCm || 0) * 0.01 + m.surge * (0.35 + 0.65 * shakeScale);
        localY += m.lat * (0.35 + 0.65 * shakeScale) + vibY;
        localZ += ((seat.heightCm || 0) + (seat.eyeHeightCm || 0)) * 0.01 + m.heave * (0.35 + 0.65 * shakeScale) + vibZ;
        lookZ = -0.95 - (seat.heightCm || 0) * 0.008 + Math.tan((seat.tiltDeg || 0) * M.DEG2RAD) * 26;
      }

      const eyeIso = M.vec3Add(posePos, M.quatRotateVec(poseQuat, { x: localX, y: localY, z: localZ }));
      let lookLocal;
      if (mode === "cockpit") {
        const dist = 26;
        const cosY = Math.cos(state.cockpitYaw || 0), sinY = Math.sin(state.cockpitYaw || 0);
        const pitchVal = (state.cockpitPitch || 0) + (camCfg.cockpitPitchOffset || 0);
        const cosP = Math.cos(pitchVal), sinP = Math.sin(pitchVal);
        lookLocal = { x: dist * cosP * cosY, y: dist * cosP * sinY, z: lookZ + dist * sinP };
      } else {
        lookLocal = { x: 18, y: 0, z: -0.4 };
      }
      const lookIso = M.vec3Add(eyeIso, M.quatRotateVec(poseQuat, lookLocal));
      const e3 = M.isoVecToThree(eyeIso);
      const l3 = M.isoVecToThree(lookIso);
      state.camera.position.set(e3.x, e3.y, e3.z);
      if (mode === "cockpit") {
        const upIsoRoll = M.quatRotateVec(poseQuat, { x: 0, y: state.seatMotion.roll * 2.5, z: 1 });
        const upRoll3 = M.isoVecToThree(M.vec3Normalize(upIsoRoll));
        state.camera.up.set(upRoll3.x, upRoll3.y, upRoll3.z);
      } else {
        state.camera.up.set(up3.x, up3.y, up3.z);
      }
      state.camera.lookAt(l3.x, l3.y, l3.z);
      state.camPosSmooth.set(e3.x, e3.y, e3.z);
      state.camLookSmooth.set(l3.x, l3.y, l3.z);
      return;
    }

    if (mode === "orbit") {
      const r = state.orbitDist;
      const cx = carPos3.x + r * Math.cos(state.orbitPitch) * Math.sin(state.orbitYaw);
      const cy = carPos3.y + r * Math.sin(state.orbitPitch);
      const cz = carPos3.z + r * Math.cos(state.orbitPitch) * Math.cos(state.orbitYaw);
      _tmpOrbitPos.set(cx, Math.max(0.4, cy), cz);
      avoidCameraCollisions(_tmpOrbitPos, carPos3);
      state.camera.position.copy(_tmpOrbitPos);
      state.camera.up.set(0, 1, 0);
      state.camera.lookAt(carPos3.x, carPos3.y + 0.35, carPos3.z);
      return;
    }

    const distBack = mode === "tight" ? (camCfg.tightDist || 4.8) : (camCfg.chaseDist || 6.4);
    const heightUp = mode === "tight" ? (camCfg.tightHeight || 1.78) : (camCfg.chaseHeight || 2.35);

    let chaseDirX = fwd3.x, chaseDirZ = fwd3.z;
    if (sim.speedMps > 5) {
      const v3 = M.isoVecToThree(sim.vel);
      const vLen = Math.hypot(v3.x, v3.z) || 1;
      const vxN = v3.x / vLen, vzN = v3.z / vLen;
      const dotFwd = vxN * fwd3.x + vzN * fwd3.z;
      if (dotFwd > 0.2) {
        chaseDirX = M.lerp(fwd3.x, vxN, 0.38);
        chaseDirZ = M.lerp(fwd3.z, vzN, 0.38);
        const n = Math.hypot(chaseDirX, chaseDirZ) || 1;
        chaseDirX /= n;
        chaseDirZ /= n;
      }
    }

    _tmpDesiredPos.set(
      carPos3.x - chaseDirX * distBack,
      carPos3.y + heightUp,
      carPos3.z - chaseDirZ * distBack
    );
    _tmpDesiredLook.set(
      carPos3.x + fwd3.x * 2.4,
      carPos3.y + 0.45,
      carPos3.z + fwd3.z * 2.4
    );
    if (state.camPosSmooth.distanceTo(_tmpDesiredPos) > 25) {
      state.camPosSmooth.copy(_tmpDesiredPos);
      state.camLookSmooth.copy(_tmpDesiredLook);
    } else {
      const alphaPos = 1 - Math.exp(-9 * dt);
      const alphaLook = 1 - Math.exp(-13 * dt);
      state.camPosSmooth.lerp(_tmpDesiredPos, alphaPos);
      state.camLookSmooth.lerp(_tmpDesiredLook, alphaLook);
    }

    avoidCameraCollisions(state.camPosSmooth, carPos3);
    state.camera.position.copy(state.camPosSmooth);
    state.camera.up.set(0, 1, 0);
    state.camera.lookAt(state.camLookSmooth);
  }

  ApexSim.Renderer = {
    CAMERA_MODES,
    GRAPHICS_PRESETS,
    createRenderer,
  };
})(window);
