(function (global) {
  "use strict";

  const ApexSim = (global.ApexSim = global.ApexSim || {});
  const M = ApexSim.Math;

  let _readyPromise = Promise.resolve();
  let _cachedGlbScene = null;
  let _activeModelId = "scorpio_n";
  const _cachedGlbScenes = {};
  const _readyPromises = {};
  let _defenderGlbLoadPromise = null;
  let _buildGeneration = 0;

  // Rotating Hinglish facts for the compact loading overlay (lightweight, independent)
  const LOADING_FACTS = [
    // CAR FACT
    { c: "CAR FACT", t: "Duniya ki pehli seatbelt 1959 mein Volvo ne banayi aur patent sabke liye free kar diya." },
    { c: "CAR FACT", t: "Car tyres black isliye hote hain kyunki rubber mein carbon black milane se grip aur life dono badhti hain." },
    { c: "CAR FACT", t: "Engine ka 'Horsepower' shabd James Watt ne ghodon ki taqat se compare karne ke liye banaya tha." },
    { c: "CAR FACT", t: "ABS brakes tyre ko lock hone se bachate hain taaki emergency braking mein bhi steering kaam kare." },
    { c: "CAR FACT", t: "Diesel engine mein spark plug nahi hota; fuel sirf high compression aur garmi se jal jaata hai." },
    { c: "CAR FACT", t: "Turbocharger exhaust gas ki bachi hui energy use karke engine mein zyada hawa bhejta hai." },
    { c: "CAR FACT", t: "Modern car mein lagbhag 30,000 se zyada chhote-bade parts milkar kaam karte hain." },
    { c: "CAR FACT", t: "Disc brakes drum brakes se jaldi thande hote hain, isliye high-speed cars mein front par disc milte hain." },
    { c: "CAR FACT", t: "Manual gear box mein Reverse gear ko chhodkar aage ke gears helical hote hain taaki awaz kam aaye." },
    { c: "CAR FACT", t: "Airbag sirf lagbhag 30 se 50 milliseconds mein khul jaata hai — palkein jhapakne se bhi tez." },
    { c: "CAR FACT", t: "AWD system chaaron tyres ko power bhejta hai, jo baarish aur off-road mein behtar grip deta hai." },
    { c: "CAR FACT", t: "Har car windshield laminated glass se banti hai taaki takraane par kaanch tukdon mein na bikhre." },
    // BIKE FACT
    { c: "BIKE FACT", t: "Hero Splendor duniya ki sabse zyada bikne wali motorcycle lineups mein se ek hai." },
    { c: "BIKE FACT", t: "Royal Enfield duniya ka sabse purana motorcycle brand hai jo aaj tak lagataar bikes bana raha hai." },
    { c: "BIKE FACT", t: "Motorcycle ki aage wali brake total stopping power ka lagbhag 70% kaam karti hai." },
    { c: "BIKE FACT", t: "Tubeless tyre puncture hone par ekdum se hawa nahi chhodta, isliye control bana rehta hai." },
    { c: "BIKE FACT", t: "Counter-steering se bikes high speed par smoothly turn leti hain — halka push jis side mudna ho." },
    { c: "BIKE FACT", t: "Engine oil sirf lubrication nahi, air-cooled bike engines ko thanda rakhne mein bhi madad karta hai." },
    { c: "BIKE FACT", t: "Bike ka kill switch sirf ignition circuit kaatta hai taaki emergency mein engine turant band ho sake." },
    { c: "BIKE FACT", t: "Slipper clutch hard downshift par rear wheel ko lock ya hop hone se bachata hai." },
    { c: "BIKE FACT", t: "Disc brake ke holes heat nikalne aur baarish mein paani hatane ke kaam aate hain." },
    { c: "BIKE FACT", t: "Tyre ke tread grooves road ka paani bahar nikalte hain taaki bike fisal na jaaye." },
    { c: "BIKE FACT", t: "Bike ki chain ko har 500 se 700 km par clean aur lube karna smooth ride aur life ke liye zaroori hai." },
    { c: "BIKE FACT", t: "Aaj ki zyadatar commuter bikes mein 4-stroke engine hota hai jo 2-stroke se kam pollution karta hai." },
    // INDIA FACT
    { c: "INDIA FACT", t: "India mein left-hand side driving British colonial rule ke dauran shuru hui thi aur aaj bhi chalti hai." },
    { c: "INDIA FACT", t: "India duniya ka sabse bada two-wheeler market hai." },
    { c: "INDIA FACT", t: "Hindustan Ambassador 1957 se 2014 tak lagbhag 57 saal Bharat mein banti rahi." },
    { c: "INDIA FACT", t: "Maruti 800 ne 1983 mein Indian middle-class ke liye car khareedna aasan banaya tha." },
    { c: "INDIA FACT", t: "India mein 2-letter state code number plates (jaise DL, MH, UP, HR) RTO registration batate hain." },
    { c: "INDIA FACT", t: "Green number plate electric vehicles (EV) ke liye hoti hai; private EV par white letters hote hain." },
    { c: "INDIA FACT", t: "Yellow number plate commercial gaadiyon jaise taxi, bus aur truck ki pehchaan hai." },
    { c: "INDIA FACT", t: "India mein National Highways ke milestone par upar yellow aur white rang hota hai." },
    { c: "INDIA FACT", t: "State Highways ke milestones par green aur white rang dikhta hai." },
    { c: "INDIA FACT", t: "Leh-Manali Highway duniya ke sabse oonche motorable roads mein gina jaata hai." },
    { c: "INDIA FACT", t: "FASTag RFID technology use karta hai jisse toll plaza par gaadi roke bina payment ho jaati hai." },
    { c: "INDIA FACT", t: "Bharat Stage VI (BS6) emission norms se gaadiyon ka sulphur aur particulate pollution kaafi kam hua hai." },
    // DRIVING TIP
    { c: "DRIVING TIP", t: "Downhill chalate waqt engine braking (chhota gear) use karo taaki brakes overheat na hon." },
    { c: "DRIVING TIP", t: "Baarish mein apni following distance dugni rakho kyunki geeli road par braking distance badh jaata hai." },
    { c: "DRIVING TIP", t: "Tyre pressure hamesha thande tyres par check karo — chalne ke baad hawa garam hokar reading badhati hai." },
    { c: "DRIVING TIP", t: "Lane badalne se kam se kam 3 second pehle indicator dena baaki drivers ko alert karta hai." },
    { c: "DRIVING TIP", t: "Clutch par pair rakhkar (riding the clutch) chalane se clutch plate jaldi ghis jaati hai." },
    { c: "DRIVING TIP", t: "Night driving mein saamne se gaadi aaye toh high beam se low beam par switch karna zaroori hai." },
    { c: "DRIVING TIP", t: "Blind spot check karne ke liye mirror ke saath ek baar halka shoulder check bhi zaroor karo." },
    { c: "DRIVING TIP", t: "Low fuel par baar-baar chalane se fuel pump zyada garam ho sakta hai." },
    { c: "DRIVING TIP", t: "Turn se pehle speed kam karo; mod ke beech mein hard braking se grip kam hoti hai." },
    { c: "DRIVING TIP", t: "Cruise ya steady speed par gaadi chalane se sabse achha mileage milta hai." },
    { c: "DRIVING TIP", t: "Cold start ke baad 20-30 second idle chhodne se oil poore engine mein achhe se ghoom jaata hai." },
    { c: "DRIVING TIP", t: "Long highway trips par har 2 ghante mein chhota break lena focus aur reaction time sharp rakhta hai." },
    // ROAD SAFETY
    { c: "ROAD SAFETY", t: "Triangle road sign warning deta hai, circle sign order (rule) aur rectangle sign information deta hai." },
    { c: "ROAD SAFETY", t: "Road par solid yellow ya white line ka matlab hai us jagah overtake karna mana hai." },
    { c: "ROAD SAFETY", t: "Zebra crossing par hamesha pedestrians ko pehle rasta dena chahiye." },
    { c: "ROAD SAFETY", t: "Driving ke dauran sirf ek second ke liye phone dekhna bhi 60 km/h par 16 meter blind driving hai." },
    { c: "ROAD SAFETY", t: "ISI mark wala helmet hi asli impact protection ke liye test kiya jaata hai." },
    { c: "ROAD SAFETY", t: "Tyre tread ki depth kam se kam 1.6 mm honi chahiye; ghis gaye tyres geeli road par khatarnaak hote hain." },
    // BHARAT
    { c: "BHARAT", t: "Real-world Indian roads se inspired highway par apne favourites drive karo." },
    { c: "BHARAT", t: "Har gaadi ke apne asli cockpit meters, lights aur handling physics tune kiye gaye hain." },
    { c: "BHARAT", t: "First-person camera mein steering aur asli instrument cluster ka live feel lo." },
    { c: "BHARAT", t: "Gearbox ko MANUAL mode par lagao aur asli torque aur RPM curve feel karo." },
    { c: "BHARAT", t: "Hazard lights, indicators aur horn use karke highway etiquette follow karo." },
    { c: "BHARAT", t: "Baarish aur raat ke waqt headlights aur wipers dono traffic mein visibility badhate hain." },
  ];
  let _lastFactIdx = -1;
  let _factTimer = null;
  let _factFadeTimer = null;

  function pickNextFactIdx() {
    if (LOADING_FACTS.length <= 1) return 0;
    let idx = Math.floor(Math.random() * LOADING_FACTS.length);
    if (idx === _lastFactIdx) idx = (idx + 1 + Math.floor(Math.random() * (LOADING_FACTS.length - 1))) % LOADING_FACTS.length;
    _lastFactIdx = idx;
    return idx;
  }

  function renderLoadingFact(animate) {
    const wrap = document.getElementById("model-loading-fact");
    const catEl = document.getElementById("model-loading-fact-cat");
    const textEl = document.getElementById("model-loading-fact-text");
    if (!wrap || !catEl || !textEl) return;
    const fact = LOADING_FACTS[pickNextFactIdx()];
    if (!animate) {
      catEl.textContent = fact.c;
      textEl.textContent = fact.t;
      wrap.classList.remove("is-fading");
      return;
    }
    wrap.classList.add("is-fading");
    clearTimeout(_factFadeTimer);
    _factFadeTimer = setTimeout(() => {
      catEl.textContent = fact.c;
      textEl.textContent = fact.t;
      wrap.classList.remove("is-fading");
    }, 280);
  }

  function startLoadingFacts() {
    if (_factTimer) return;
    renderLoadingFact(false);
    _factTimer = setInterval(() => renderLoadingFact(true), 4200);
  }

  function stopLoadingFacts() {
    if (_factTimer) {
      clearInterval(_factTimer);
      _factTimer = null;
    }
    if (_factFadeTimer) {
      clearTimeout(_factFadeTimer);
      _factFadeTimer = null;
    }
  }

  function setModelLoadStatus(text, pct) {
    if (typeof document === "undefined") return;
    // Keep technical loading diagnostics strictly inside Developer Studio
    const diagEl = document.getElementById("dev-load-diag");
    if (diagEl) {
      diagEl.textContent = text ? `Load: ${text}` : "Load: Ready";
    }
    if (text && text.includes("Sheru")) return;
    const el = document.getElementById("model-loading-pill");
    if (!el) return;
    const barEl = document.getElementById("model-loading-bar");
    const statusEl = document.getElementById("model-loading-status");
    if (!text) {
      stopLoadingFacts();
      // Prewarm player vehicle + active scene shaders right before hiding the loading screen
      try {
        const rApp = ApexSim.app && ApexSim.app.getRenderer ? ApexSim.app.getRenderer() : null;
        if (rApp && typeof rApp.prewarmScene === "function") rApp.prewarmScene();
      } catch (_) {}
      if (barEl) barEl.style.width = "100%";
      el.classList.add("hidden");
      return;
    }
    el.classList.remove("hidden");
    if (statusEl) {
      statusEl.textContent = /^\s*loading\b/i.test(text) ? "Loading Vehicle..." : "Preparing Your Drive...";
    }
    startLoadingFacts();
    if (barEl) barEl.style.width = `${Math.max(4, Math.min(100, pct || 0))}%`;
  }

  function makeGlbProgressHandler(label, expectedBytes = 0, callGen = null) {
    return (xhr) => {
      if (callGen !== null && callGen !== _buildGeneration) return;
      if (!xhr || !xhr.loaded) return;
      const total = Math.max(xhr.total || 0, expectedBytes || 0);
      const mbLoaded = (xhr.loaded / (1024 * 1024)).toFixed(1);
      if (total > 0) {
        const rawPct = Math.round((xhr.loaded / total) * 100);
        const pct = Math.min(99, Math.max(1, rawPct));
        const mbTotal = (total / (1024 * 1024)).toFixed(1);
        if (rawPct >= 99) {
          setModelLoadStatus(`Parsing ${label} 3D model... (${mbLoaded} MB)`, 99);
        } else {
          setModelLoadStatus(`Loading ${label} 3D model: ${pct}% (${mbLoaded} / ${mbTotal} MB)`, pct);
        }
      } else {
        setModelLoadStatus(`Loading ${label} 3D model: ${mbLoaded} MB...`, 50);
      }
    };
  }

  /**
   * Downloads a GLB (preferring lossless .glb.gz via 4 parallel Range streams + DecompressionStream)
   * with Cache API lookup, stall recovery, and Range resume, then parses via GLTFLoader.
   */
  async function loadGlbResilient(loader, url, label, expectedBytes, onLoad, onError) {
    const callGen = _buildGeneration;
    const onProgress = makeGlbProgressHandler(label, expectedBytes, callGen);
    const basePath = url.substring(0, url.lastIndexOf("/") + 1);
    const parseBuffer = (buf) => {
      if (callGen === _buildGeneration) setModelLoadStatus(`Parsing ${label} 3D model...`, 99);
      setTimeout(() => {
        try {
          loader.parse(buf, basePath, onLoad, onError);
        } catch (err) {
          if (typeof onError === "function") onError(err);
        }
      }, 16);
    };

    const cacheKey = url.includes("scorpio_s11.glb")
      ? `${url}?v=95`
      : url.includes("swaraj_855.glb")
        ? `${url}?v=357`
        : url.includes("businessman_rigged_restored.glb")
          ? `${url}?v=380`
          : url;

    try {
      // 1. Check Cache API first for instant offline/repeat load
      if (typeof caches !== "undefined") {
        try {
          const cache = await caches.open("bharatdrive-glb-v2");
          const cached = await cache.match(cacheKey);
          if (cached) {
            const buf = await cached.arrayBuffer();
            if (!expectedBytes || buf.byteLength >= expectedBytes * 0.9) {
              parseBuffer(buf);
              return;
            }
          }
        } catch (_) {}
      }

      if (typeof fetch !== "function" || typeof ReadableStream === "undefined") {
        loader.load(url, onLoad, onProgress, onError);
        return;
      }

      // Prefer .glb.gz when DecompressionStream('gzip') is supported (~50% smaller download!)
      const useGz = typeof DecompressionStream !== "undefined";
      const verSuffix = url.includes("scorpio_s11.glb")
        ? "?v=95"
        : url.includes("swaraj_855.glb")
          ? "?v=357"
          : url.includes("businessman_rigged_restored.glb")
            ? "?v=380"
            : "";
      const targetUrl = (useGz ? `${url}.gz` : url) + verSuffix;
      const dlExpected = useGz ? Math.round((expectedBytes || 0) * 0.54) : (expectedBytes || 0);
      const progressFn = makeGlbProgressHandler(label, dlExpected, callGen);
      const r2Base = (ApexSim.AssetConfig && ApexSim.AssetConfig.R2_BASE) ? ApexSim.AssetConfig.R2_BASE.replace(/\/+$/, "") : "";
      const cdnBase = r2Base ? `${r2Base}/` : "https://cdn.jsdelivr.net/gh/raosahab3333/raosahab-game@main/";

      const downloadStream = async (fetchUrl, startByte, endByte, onChunkBytes) => {
        const chunks = [];
        let received = 0;
        const expectedLen = endByte != null ? (endByte - startByte + 1) : 0;
        const maxAttempts = 5;

        for (let attempt = 0; attempt < maxAttempts; attempt++) {
          const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
          let stallTimer = null;
          const resetStall = () => {
            if (stallTimer) clearTimeout(stallTimer);
            if (ctrl) stallTimer = setTimeout(() => ctrl.abort(), 25000);
          };
          try {
            const curStart = startByte + received;
            const headers = (endByte != null || curStart > 0)
              ? { Range: `bytes=${curStart}-${endByte != null ? endByte : ""}` }
              : {};
            resetStall();
            const resp = await fetch(fetchUrl, { headers, signal: ctrl ? ctrl.signal : undefined });
            if (!resp.ok && resp.status !== 206) throw new Error(`HTTP ${resp.status}`);
            if (curStart > 0 && resp.status === 200) {
              // Server ignored Range — reset this chunk
              onChunkBytes(-received);
              chunks.length = 0;
              received = 0;
            }
            const reader = resp.body && resp.body.getReader ? resp.body.getReader() : null;
            if (!reader) {
              const ab = await resp.arrayBuffer();
              if (stallTimer) clearTimeout(stallTimer);
              onChunkBytes(ab.byteLength - received);
              return new Uint8Array(ab);
            }
            while (true) {
              resetStall();
              const { done, value } = await reader.read();
              if (done) break;
              if (value && value.byteLength) {
                chunks.push(value);
                received += value.byteLength;
                onChunkBytes(value.byteLength);
              }
            }
            if (stallTimer) clearTimeout(stallTimer);
            if (!expectedLen || received >= expectedLen) break;
          } catch (err) {
            if (stallTimer) clearTimeout(stallTimer);
            if (attempt === maxAttempts - 1) throw err;
            await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
          }
        }
        const out = new Uint8Array(received);
        let off = 0;
        for (const c of chunks) { out.set(c, off); off += c.byteLength; }
        return out;
      };

      let downloadedBytes;
      const isSplitScorpio = useGz && url.includes("scorpio_n.glb");
      const isSplitFortuner = useGz && url.includes("toyota_fortuner_2021.glb");
      const isSplitAsset = isSplitScorpio || isSplitFortuner;
      if ((r2Base || isSplitAsset) && !url.startsWith("http")) {
        // Try R2 (if configured), fast multi-CDN jsDelivr for Scorpio, or same-origin split parts for Fortuner
        try {
          let totalLoaded = 0;
          const onDelta = (delta) => {
            totalLoaded = Math.max(0, totalLoaded + delta);
            progressFn({ loaded: totalLoaded, total: dlExpected });
          };
          if (isSplitAsset && !r2Base) {
            const splitBase = isSplitFortuner ? "" : cdnBase;
            const [p0, p1] = await Promise.all([
              downloadStream(`${splitBase}${targetUrl}.p0`, 0, null, onDelta),
              downloadStream(`${splitBase}${targetUrl}.p1`, 0, null, onDelta),
            ]);
            downloadedBytes = new Uint8Array(p0.byteLength + p1.byteLength);
            downloadedBytes.set(p0, 0);
            downloadedBytes.set(p1, p0.byteLength);
          } else {
            downloadedBytes = await downloadStream(`${cdnBase}${targetUrl}`, 0, null, onDelta);
          }
        } catch (_) {
          downloadedBytes = null;
        }
      }

      if (!downloadedBytes) {
        let totalLoaded = 0;
        downloadedBytes = await downloadStream(targetUrl, 0, null, (delta) => {
          totalLoaded = Math.max(0, totalLoaded + delta);
          progressFn({ loaded: totalLoaded, total: dlExpected || totalLoaded });
        });
      }

      let finalBuf;
      if (useGz) {
        setModelLoadStatus(`Decompressing ${label} 3D model...`, 98);
        const ds = new DecompressionStream("gzip");
        finalBuf = await new Response(new Blob([downloadedBytes]).stream().pipeThrough(ds)).arrayBuffer();
      } else {
        finalBuf = downloadedBytes.buffer;
      }

      if (typeof caches !== "undefined") {
        caches.open("bharatdrive-glb-v2").then((cache) =>
          cache.put(cacheKey, new Response(finalBuf, { headers: { "Content-Type": "model/gltf-binary" } }))
        ).catch(() => {});
      }

      parseBuffer(finalBuf);
    } catch (err) {
      if (typeof onError === "function") onError(err);
    }
  }

  /**
   * Builds modular 3D exterior, armour, and auxiliary lighting attachments shared by both
   * the live driving vehicle and the Workshop 3D preview.
   */
  function createAttachmentGroup(cgH = 0) {
    const grp = new THREE.Group();
    grp.position.set(0, -cgH, 0);

    const matteSteel = new THREE.MeshStandardMaterial({ color: 0x1c1f24, metalness: 0.55, roughness: 0.48 });
    const darkRubber = new THREE.MeshStandardMaterial({ color: 0x20232a, metalness: 0.05, roughness: 0.82 });
    const hookRed = new THREE.MeshStandardMaterial({ color: 0xea580c, metalness: 0.4, roughness: 0.35 });
    const ledEmit = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: new THREE.Color(0xeef6ff),
      emissiveIntensity: 0.2,
      roughness: 0.15,
    });
    const cageMat = new THREE.MeshStandardMaterial({ color: 0xea580c, metalness: 0.45, roughness: 0.35 });

    // Bull bar (nudge & heavy winch bumper)
    const bullBarGrp = new THREE.Group();
    const bbBase = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.16, 0.22), matteSteel);
    bbBase.position.set(0, 0.50, -2.18);
    const bbLoop = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.028, 8, 20, Math.PI), matteSteel);
    bbLoop.position.set(0, 0.58, -2.26);
    const bbBarL = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.36, 8), matteSteel);
    bbBarL.position.set(-0.32, 0.66, -2.26);
    const bbBarR = bbBarL.clone();
    bbBarR.position.x = 0.32;
    const winchDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.34, 12), hookRed);
    winchDrum.rotation.z = Math.PI / 2;
    winchDrum.position.set(0, 0.50, -2.27);
    const hookL = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.014, 6, 12), hookRed);
    hookL.position.set(-0.46, 0.43, -2.24);
    const hookR = hookL.clone();
    hookR.position.x = 0.46;
    bullBarGrp.add(bbBase, bbLoop, bbBarL, bbBarR, winchDrum, hookL, hookR);
    bullBarGrp.visible = false;
    grp.add(bullBarGrp);

    // Heavy Rear Bumper
    const rearBumperGrp = new THREE.Group();
    const rbBeam = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.14, 0.18), matteSteel);
    rbBeam.position.set(0, 0.48, 2.40);
    const rHookL = hookL.clone();
    rHookL.position.set(-0.48, 0.43, 2.46);
    const rHookR = hookL.clone();
    rHookR.position.set(0.48, 0.43, 2.46);
    rearBumperGrp.add(rbBeam, rHookL, rHookR);
    rearBumperGrp.visible = false;
    grp.add(rearBumperGrp);

    // Rock Sliders
    const slidersGrp = new THREE.Group();
    for (const sx of [-0.94, 0.94]) {
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.85, 8), matteSteel);
      tube.rotation.x = Math.PI / 2;
      tube.position.set(sx, 0.28, 0.08);
      slidersGrp.add(tube);
    }
    slidersGrp.visible = false;
    grp.add(slidersGrp);

    // Roof Expedition Rack
    const roofRackGrp = new THREE.Group();
    for (const sx of [-0.56, 0.56]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.055, 1.65), matteSteel);
      rail.position.set(sx, 1.88, 0.32);
      roofRackGrp.add(rail);
    }
    for (let z = -0.42; z <= 1.06; z += 0.37) {
      const cross = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.03, 0.05), matteSteel);
      cross.position.set(0, 1.86, z);
      roofRackGrp.add(cross);
    }
    roofRackGrp.visible = false;
    grp.add(roofRackGrp);

    // Roof LED Light Bar
    const roofBarGrp = new THREE.Group();
    const barCase = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.065, 0.09), matteSteel);
    barCase.position.set(0, 1.88, -0.52);
    const barLens = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.038, 0.02), ledEmit);
    barLens.position.set(0, 1.88, -0.57);
    roofBarGrp.add(barCase, barLens);
    roofBarGrp.visible = false;
    grp.add(roofBarGrp);

    // Aux Front Bumper LED Pods
    const auxLedsGrp = new THREE.Group();
    for (const sx of [-0.26, 0.26]) {
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 14), matteSteel);
      pod.rotation.x = Math.PI / 2;
      pod.position.set(sx, 0.72, -2.22);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.064, 14), ledEmit);
      lens.rotation.y = Math.PI;
      lens.position.set(sx, 0.72, -2.255);
      auxLedsGrp.add(pod, lens);
    }
    auxLedsGrp.visible = false;
    grp.add(auxLedsGrp);

    // Raised A-Pillar Snorkel (RHS passenger side)
    const snorkelGrp = new THREE.Group();
    const sPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.046, 0.82, 10), darkRubber);
    sPipe.rotation.x = -0.42;
    sPipe.position.set(0.92, 1.38, -0.78);
    const sLower = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 0.44), darkRubber);
    sLower.position.set(0.92, 1.04, -1.12);
    const sHead = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.14), darkRubber);
    sHead.position.set(0.92, 1.78, -0.58);
    snorkelGrp.add(sPipe, sLower, sHead);
    snorkelGrp.visible = false;
    grp.add(snorkelGrp);

    // Rear Tailgate Spare Wheel Carrier
    const spareGrp = new THREE.Group();
    const sTire = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.23, 22), darkRubber);
    sTire.rotation.x = Math.PI / 2;
    sTire.position.set(0, 0.94, 2.40);
    const sRim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.24, 16), matteSteel);
    sRim.rotation.x = Math.PI / 2;
    sRim.position.set(0, 0.94, 2.40);
    spareGrp.add(sTire, sRim);
    spareGrp.visible = false;
    grp.add(spareGrp);

    // Interior Roll Cage
    const cageGrp = new THREE.Group();
    const mainHoop = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.024, 6, 18, Math.PI), cageMat);
    mainHoop.position.set(0, 1.05, 0.32);
    cageGrp.add(mainHoop);
    cageGrp.visible = false;
    grp.add(cageGrp);

    return {
      group: grp,
      bullBarGrp,
      winchDrum,
      rearBumperGrp,
      slidersGrp,
      roofRackGrp,
      roofBarGrp,
      auxLedsGrp,
      snorkelGrp,
      spareGrp,
      cageGrp,
      ledEmit,
    };
  }

  const NON_WINDOW_GLASS_RE = /headlight|head_light|headlamp|taillight|tail_light|taillamp|brakelight|brake_light|reversinglight|reverse|indicator|blinker|turn|drl|fog|lamp|extralight|mirror|orvm|irvm|scorpion_screen|infotainment|cluster|dial|speedo|logo|badge|emblem|hl_glass|tl_glass|fglass|gls|android_glass|braklightglass/i;
  function isNonWindowGlassTarget(obj, pName, nName) {
    if (pName && NON_WINDOW_GLASS_RE.test(pName)) return true;
    if (nName && NON_WINDOW_GLASS_RE.test(nName)) return true;
    let cur = obj;
    for (let d = 0; d < 6 && cur; d++) {
      if (cur.name && NON_WINDOW_GLASS_RE.test(cur.name)) return true;
      cur = cur.parent;
    }
    return false;
  }

  function applyCustomizationToParts(parts, setup, sim) {
    if (!parts || !parts.custom || !setup) return;
    const c = parts.custom;
    if (c.stealthMat && setup.paintColor) {
      c.stealthMat.color.set(setup.paintColor);
      if (c.stealthMat.userData && c.stealthMat.userData.scorpioS11DeepGlossBlack) {
        const col = c.stealthMat.color;
        const lum = 0.2126 * col.r + 0.7152 * col.g + 0.0722 * col.b;
        if (lum < 0.10) {
          // Deep obsidian metallic black with crisp clearcoat reflections on rear & side panels
          col.setHex(0x0a0b0f);
          c.stealthMat.metalness = 0.56;
          c.stealthMat.roughness = 0.16;
          c.stealthMat.clearcoat = 1.0;
          c.stealthMat.clearcoatRoughness = 0.045;
          c.stealthMat.envMapIntensity = 1.48;
        } else {
          c.stealthMat.metalness = setup.metallic !== undefined ? Math.min(setup.metallic, 0.24) : 0.20;
          c.stealthMat.roughness = setup.gloss !== undefined ? M.clamp(1 - setup.gloss * 0.85, 0.06, 0.65) : 0.16;
          c.stealthMat.clearcoat = setup.gloss !== undefined ? setup.gloss : 0.96;
          c.stealthMat.clearcoatRoughness = setup.gloss !== undefined ? M.clamp(0.45 - setup.gloss * 0.38, 0.04, 0.45) : 0.06;
          c.stealthMat.envMapIntensity = 1.25;
        }
      } else if (c.stealthMat.userData && c.stealthMat.userData.scorpioS11BlackTuning) {
        const col = c.stealthMat.color;
        const lum = 0.2126 * col.r + 0.7152 * col.g + 0.0722 * col.b;
        if (lum < 0.08) {
          // Deep neutral automotive metallic black with controlled clearcoat & readable contours
          col.setHex(0x0c0c0d);
          c.stealthMat.metalness = 0.48;
          c.stealthMat.roughness = 0.22;
          c.stealthMat.clearcoat = 0.96;
          c.stealthMat.clearcoatRoughness = 0.07;
          c.stealthMat.envMapIntensity = 1.18;
        } else if (lum > 0.55) {
          c.stealthMat.metalness = setup.metallic !== undefined ? Math.min(setup.metallic, 0.24) : 0.20;
          c.stealthMat.roughness = setup.gloss !== undefined ? M.clamp(1 - setup.gloss * 0.85, 0.06, 0.65) : 0.16;
          c.stealthMat.clearcoat = setup.gloss !== undefined ? setup.gloss : 0.96;
          c.stealthMat.clearcoatRoughness = setup.gloss !== undefined ? M.clamp(0.45 - setup.gloss * 0.38, 0.04, 0.45) : 0.06;
          c.stealthMat.envMapIntensity = 1.25;
        } else {
          c.stealthMat.metalness = setup.metallic !== undefined ? setup.metallic : 0.62;
          c.stealthMat.roughness = setup.gloss !== undefined ? M.clamp(1 - setup.gloss * 0.85, 0.06, 0.65) : 0.18;
          c.stealthMat.clearcoat = setup.gloss !== undefined ? setup.gloss : 0.92;
          c.stealthMat.clearcoatRoughness = setup.gloss !== undefined ? M.clamp(0.45 - setup.gloss * 0.38, 0.04, 0.45) : 0.09;
          c.stealthMat.envMapIntensity = 1.25;
        }
      } else if (c.stealthMat.userData && c.stealthMat.userData.richBlackBoost) {
        const col = c.stealthMat.color;
        const lum = 0.2126 * col.r + 0.7152 * col.g + 0.0722 * col.b;
        if (lum < 0.12) {
          col.setHex(0x222732);
          c.stealthMat.metalness = 0.36;
          c.stealthMat.roughness = 0.24;
          c.stealthMat.clearcoat = 0.95;
          c.stealthMat.clearcoatRoughness = 0.08;
          c.stealthMat.envMapIntensity = 1.55;
        } else {
          c.stealthMat.metalness = setup.metallic !== undefined ? setup.metallic : 0.62;
          c.stealthMat.roughness = setup.gloss !== undefined ? M.clamp(1 - setup.gloss * 0.85, 0.06, 0.65) : 0.18;
          c.stealthMat.clearcoat = setup.gloss !== undefined ? setup.gloss : 0.92;
          c.stealthMat.clearcoatRoughness = setup.gloss !== undefined ? M.clamp(0.45 - setup.gloss * 0.38, 0.04, 0.45) : 0.09;
          c.stealthMat.envMapIntensity = 1.25;
        }
      } else {
        c.stealthMat.metalness = setup.metallic !== undefined ? setup.metallic : 0.62;
        c.stealthMat.roughness = setup.gloss !== undefined ? M.clamp(1 - setup.gloss * 0.85, 0.06, 0.65) : 0.18;
        c.stealthMat.clearcoat = setup.gloss !== undefined ? setup.gloss : 0.92;
        c.stealthMat.clearcoatRoughness = setup.gloss !== undefined ? M.clamp(0.45 - setup.gloss * 0.38, 0.04, 0.45) : 0.09;
      }
      c.stealthMat.needsUpdate = true;
    }
    const glassList = c.glassMats && c.glassMats.length
      ? c.glassMats
      : (c.clearGlassMat ? [c.clearGlassMat] : []);
    if (glassList.length && (setup.windowTint !== undefined || setup.windowTintPreset)) {
      const presetMap = {
        clear:  { op: 0.16, hex: 0xe2e8f0 },
        light:  { op: 0.34, hex: 0x1e293b },
        medium: { op: 0.54, hex: 0x111827 },
        dark:   { op: 0.76, hex: 0x090d14 },
        limo:   { op: 0.92, hex: 0x05070b },
      };
      const pInfo = setup.windowTintPreset ? presetMap[setup.windowTintPreset] : null;
      for (const gm of glassList) {
        if (!gm) continue;
        let op;
        if (pInfo) {
          op = pInfo.op;
          gm.color.setHex(pInfo.hex);
          gm.userData.exteriorTintHex = pInfo.hex;
          gm.userData.userTintActive = true;
        } else {
          op = gm.userData.forceExteriorOpacity !== undefined
            ? gm.userData.forceExteriorOpacity
            : M.lerp(0.18, 0.88, M.clamp(setup.windowTint, 0, 1));
        }
        gm.opacity = op;
        gm.transparent = true;
        gm.userData.userTintOpacity = op;
        gm.needsUpdate = true;
        if (parts.glassMeshes) {
          for (const gmMesh of parts.glassMeshes) {
            const matches = gmMesh.material === gm || (Array.isArray(gmMesh.material) && gmMesh.material.indexOf(gm) !== -1);
            if (matches) gmMesh.userData.baseGlassOpacity = op;
          }
        }
      }
    }
    if (c.chromeTrimMat && setup.grilleStyle) {
      const gMap = {
        chrome: { col: 0xe2e8f0, met: 0.78, rgh: 0.20 },
        blackout: { col: 0x161920, met: 0.48, rgh: 0.25 },
        matte: { col: 0x4b5563, met: 0.25, rgh: 0.62 },
      };
      const gm = gMap[setup.grilleStyle] || gMap.chrome;
      c.chromeTrimMat.color.setHex(gm.col);
      c.chromeTrimMat.metalness = gm.met;
      c.chromeTrimMat.roughness = gm.rgh;
    }
    if (c.alloyRimMat && !parts.lockWheelConfig) {
      if (setup.wheelColor) c.alloyRimMat.color.set(setup.wheelColor);
      const styleMap = {
        z8l_diamond: { met: 0.36, rgh: 0.22 },
        offroad_matte: { met: 0.18, rgh: 0.62 },
        steel_beadlock: { met: 0.35, rgh: 0.48 },
        multi_spoke: { met: 0.52, rgh: 0.20 },
      };
      const ws = styleMap[setup.wheelStyle] || styleMap.z8l_diamond;
      c.alloyRimMat.metalness = ws.met;
      c.alloyRimMat.roughness = ws.rgh;
    }
    if (setup.seatMaterial) {
      const seatTint = {
        leather_tan: 0xb6957c,
        leather_black: 0x262930,
        alcantara: 0x3b4252,
        canvas: 0x6b6756,
      }[setup.seatMaterial] || 0xb6957c;
      if (c.interiorMats && c.interiorMats.length > 0) {
        for (const im of c.interiorMats) {
          if (im.name && im.name.includes("seats")) {
            im.color.setHex(seatTint);
          }
        }
      }
      if (c.chaseSeatMat) c.chaseSeatMat.color.setHex(seatTint);
    }
    if (parts.attachments) {
      const a = parts.attachments;
      a.bullBarGrp.visible = setup.bullBar === "nudge" || setup.bullBar === "winch_bumper";
      a.winchDrum.visible = setup.bullBar === "winch_bumper";
      a.rearBumperGrp.visible = setup.rearBumper === "heavy";
      a.slidersGrp.visible = !!setup.rockSliders;
      a.roofRackGrp.visible = setup.roofRack === "expedition";
      a.roofBarGrp.visible = !!setup.roofLightBar;
      a.auxLedsGrp.visible = !!setup.auxFrontLeds;
      a.snorkelGrp.visible = !!setup.snorkel;
      a.spareGrp.visible = !!setup.spareCarrier;
      a.cageGrp.visible = !!setup.rollCage;
      const barActive = sim ? !!sim.lighting.auxLightBar || (sim.lighting.headlights === 2 && !!setup.roofLightBar) : !!setup.roofLightBar;
      a.ledEmit.emissiveIntensity = barActive ? 3.2 : 0.25;
    }
    // Scale wheels visually when tyre width, diameter, or spacers change
    if (parts.corners && !parts.skipSetupWheelScale && !parts.lockWheelConfig) {
      const rimIn = setup.wheelDiameterIn || 18;
      const widMm = setup.tireWidthMm || 255;
      const wallPct = setup.sidewallPct || 60;
      const targetR = (rimIn * 0.0254 * 0.5) + (widMm * 0.001 * (wallPct / 100));
      const baseR = parts.baseWheelRadius || 0.382;
      const radScale = targetR / baseR;
      const widScale = widMm / (parts.specWidthMm || 255);
      const offM = (setup.wheelOffsetMm || 0) * 0.001;
      for (let i = 0; i < parts.corners.length; i++) {
        const cn = parts.corners[i];
        const side = i % 2 === 0 ? 1 : -1;
        if (cn.spinGroup) {
          cn.spinGroup.scale.set(widScale, radScale, radScale);
          cn.spinGroup.position.x = -side * offM;
        }
      }
    }
  }

  function createClusterCanvas() {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 192;
    const tex = new THREE.CanvasTexture(c);
    return { canvas: c, ctx: c.getContext("2d"), tex };
  }

  function createInfotainmentCanvas() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 192;
    const tex = new THREE.CanvasTexture(c);
    return { canvas: c, ctx: c.getContext("2d"), tex };
  }

  function updateInnovaMid(mid, sim) {
    if (!mid || !mid.ctx || !mid.tex) return;
    const ctx = mid.ctx;
    const w = mid.w, h = mid.h;
    const drv = (sim && sim.drivetrain) || {};
    const engOn = !!drv.engineRunning;
    const spd = Math.round(Math.abs((sim && sim.speedKmh) || 0));
    const odo = ((sim && sim.odometerKm) || 0).toFixed(1);
    const isMan = sim && sim.controls && sim.controls.gearboxMode === "manual";
    const gTxt = !engOn ? "P" : drv.gear === -1 ? "R" : drv.gear === 0 ? "N" : (isMan ? `M${drv.gear}` : `D${drv.gear}`);
    const ecoOn = engOn && spd > 15 && spd < 105 && (drv.rpm || 0) < 2300;

    ctx.fillStyle = "#040812";
    ctx.fillRect(0, 0, w, h);

    if (!engOn) {
      ctx.fillStyle = "#38bdf8";
      ctx.font = "bold 20px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("INNOVA CRYSTA", w * 0.5, h * 0.48);
      ctx.fillStyle = "#64748b";
      ctx.font = "14px sans-serif";
      ctx.fillText("IGNITION OFF", w * 0.5, h * 0.68);
      mid.tex.needsUpdate = true;
      return;
    }

    // Top bar: Outside temp + ECO badge
    ctx.fillStyle = "#94a3b8";
    ctx.font = "bold 15px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("29°C", 14, 24);
    if (ecoOn) {
      ctx.fillStyle = "#10b981";
      ctx.fillRect(w - 64, 9, 52, 20);
      ctx.fillStyle = "#022c22";
      ctx.font = "bold 13px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("ECO", w - 38, 24);
    }

    // Center digital speed
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 52px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(String(spd), w * 0.5, h * 0.58);
    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 14px sans-serif";
    ctx.fillText("km/h", w * 0.5, h * 0.72);

    // Bottom bar: Gear + ODO
    ctx.fillStyle = "#0ea5e9";
    ctx.fillRect(12, h - 34, 38, 24);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 16px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(gTxt, 31, h - 16);

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "14px sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(`ODO ${odo} km`, w - 12, h - 16);

    mid.tex.needsUpdate = true;
  }

  function updateInteriorScreens(parts, sim) {
    if (parts.custom && parts.custom.innovaMid) {
      updateInnovaMid(parts.custom.innovaMid, sim);
      return;
    }
    if (!parts.cluster || !parts.infotainment) return;
    if (parts.custom && parts.custom.isScorpioDisplay && ApexSim.ScorpioDisplays) {
      ApexSim.ScorpioDisplays.renderCluster(parts, sim);
      ApexSim.ScorpioDisplays.renderInfotainment(parts, sim);
      return;
    }
    if (parts.custom && parts.custom.isScorpioS11Cluster && ApexSim.ScorpioDisplays) {
      ApexSim.ScorpioDisplays.renderCluster(parts, sim);
      return;
    }
    const cl = parts.cluster;
    const ctx = cl.ctx;
    const caps = ApexSim.Physics.getElectronicsCapabilities(sim);
    // Color & shift theme support
    const themeColors = {
      adrenox: { bg: "#090d16", accent: "#38bdf8", gear: "#facc15" },
      trailhead: { bg: "#0c0e11", accent: "#f97316", gear: "#f97316" },
      ice: { bg: "#06111c", accent: "#7dd3fc", gear: "#e0f2fe" },
    };
    const th = themeColors[(sim.setup && sim.setup.clusterTheme) || "adrenox"] || themeColors.adrenox;
    ctx.fillStyle = th.bg;
    ctx.fillRect(0, 0, 512, 192);

    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 2;
    ctx.strokeRect(4, 4, 504, 184);

    // Left dial: Speedometer
    ctx.strokeStyle = th.accent;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(106, 94, 66, Math.PI * 0.75, Math.PI * 2.25);
    ctx.stroke();
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 42px monospace";
    ctx.textAlign = "center";
    ctx.fillText(String(Math.round(sim.speedKmh)), 106, 100);
    ctx.font = "13px sans-serif";
    ctx.fillStyle = "#94a3b8";
    ctx.fillText("KM/H", 106, 124);

    // Center MID: Gear, 4WD, Terrain Mode, Fuel, Temp + ABS/TCS Warning Telltales
    ctx.fillStyle = th.gear;
    ctx.font = "bold 34px sans-serif";
    const gearPfx = sim.controls.gearboxMode === "manual" ? "M" : "D";
    const gStr = sim.drivetrain.gear === -1 ? "R" : sim.drivetrain.gear === 0 ? "N" : `${gearPfx}${sim.drivetrain.gear}`;
    ctx.fillText(gStr, 256, 52);
    if (sim.drivetrain.shiftAdvice === "UP") {
      ctx.fillStyle = "#f97316";
      ctx.font = "bold 12px monospace";
      ctx.fillText("▲ SHIFT", 256, 20);
    }

    ctx.fillStyle = th.accent;
    ctx.font = "bold 17px monospace";
    ctx.fillText(`${sim.drivetrain.transferMode} · ${sim.drivetrain.terrainMode.toUpperCase()}`, 256, 82);

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "13px monospace";
    const fuelPct = Math.round((sim.drivetrain.fuelLiters / sim.spec.engine.fuelTankLiters) * 100);
    ctx.fillText(`FUEL ${fuelPct}% · ${Math.round(sim.drivetrain.coolantTempC)}°C`, 256, 108);

    const drawTellTale = (x, y, w, label, color, bg) => {
      ctx.fillStyle = bg;
      ctx.fillRect(x - w * 0.5, y - 13, w, 20);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x - w * 0.5, y - 13, w, 20);
      ctx.fillStyle = color;
      ctx.font = "bold 11px monospace";
      ctx.fillText(label, x, y + 1);
    };
    const absCol = !caps.absEnabled ? "#f59e0b" : sim.absActive ? "#38bdf8" : "#22c55e";
    const absBg = !caps.absEnabled ? "rgba(245,158,11,0.20)" : "rgba(15,23,42,0.9)";
    drawTellTale(214, 152, 72, caps.absEnabled ? (sim.absActive ? "ABS!" : "ABS ON") : "ABS OFF", absCol, absBg);

    const tcsLabel = !caps.tcsSupported ? "TCS N/A" : caps.tcsEnabled ? (sim.tcsActive ? "TCS!" : "TCS ON") : "TCS OFF";
    const tcsCol = !caps.tcsSupported ? "#64748b" : !caps.tcsEnabled ? "#f59e0b" : sim.tcsActive ? "#38bdf8" : "#22c55e";
    const tcsBg = !caps.tcsSupported ? "rgba(30,41,59,0.6)" : !caps.tcsEnabled ? "rgba(245,158,11,0.20)" : "rgba(15,23,42,0.9)";
    drawTellTale(298, 152, 76, tcsLabel, tcsCol, tcsBg);

    if (sim.lighting.leftIndicator && sim.lighting.indicatorPhase < 0.5) {
      ctx.fillStyle = "#22c55e";
      ctx.font = "bold 20px sans-serif";
      ctx.fillText("◀", 184, 34);
    }
    if (sim.lighting.rightIndicator && sim.lighting.indicatorPhase < 0.5) {
      ctx.fillStyle = "#22c55e";
      ctx.font = "bold 20px sans-serif";
      ctx.fillText("▶", 328, 34);
    }

    // Right dial: Diesel RPM
    const rpmNorm = M.clamp(sim.drivetrain.rpm / 5000, 0, 1);
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(406, 94, 62, Math.PI * 0.75, Math.PI * 2.25);
    ctx.stroke();
    ctx.strokeStyle = sim.drivetrain.rpm > 4100 ? "#ef4444" : "#22c55e";
    ctx.beginPath();
    ctx.arc(406, 94, 62, Math.PI * 0.75, Math.PI * 0.75 + rpmNorm * Math.PI * 1.5);
    ctx.stroke();
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 24px monospace";
    ctx.fillText(String(Math.round(sim.drivetrain.rpm)), 406, 100);
    ctx.font = "12px sans-serif";
    ctx.fillStyle = "#94a3b8";
    ctx.fillText("RPM", 406, 122);
    cl.tex.needsUpdate = true;

    // Update Infotainment Screen
    const inf = parts.infotainment;
    const ictx = inf.ctx;
    ictx.textAlign = "left";
    ictx.fillStyle = "#0b1220";
    ictx.fillRect(0, 0, 256, 192);

    ictx.fillStyle = "#162238";
    ictx.fillRect(0, 0, 256, 26);
    ictx.fillStyle = "#38bdf8";
    ictx.font = "bold 10px sans-serif";
    ictx.fillText(sim.infotainmentPage === "settings" ? "ADRENOX · VEHICLE SETTINGS [U]" : "ADRENOX · NAV & TELEMETRY [U]", 8, 17);

    if (sim.infotainmentPage === "settings") {
      const drawRow = (ry, label, value, color) => {
        ictx.fillStyle = "#131e31";
        ictx.fillRect(10, ry, 236, 32);
        ictx.strokeStyle = color;
        ictx.lineWidth = 1.5;
        ictx.strokeRect(10, ry, 236, 32);
        ictx.fillStyle = "#e2e8f0";
        ictx.font = "bold 10px sans-serif";
        ictx.fillText(label, 16, ry + 20);
        ictx.fillStyle = color;
        ictx.textAlign = "right";
        ictx.fillText(value, 240, ry + 20);
        ictx.textAlign = "left";
      };
      drawRow(34, "ABS ANTI-LOCK [J]", caps.absEnabled ? "ON" : "OFF · LOCK", caps.absEnabled ? "#22c55e" : "#f59e0b");
      drawRow(74, "TRACTION [K]", !caps.tcsSupported ? caps.tcsReason.toUpperCase() : caps.tcsEnabled ? `ON · L${caps.tcsLevel}` : "OFF", !caps.tcsSupported ? "#94a3b8" : caps.tcsEnabled ? "#22c55e" : "#f59e0b");
      drawRow(114, "4XPLOR [1/2/3]", `${sim.drivetrain.transferMode} · ${sim.drivetrain.terrainMode.toUpperCase()}`, "#38bdf8");
      ictx.fillStyle = "#94a3b8";
      ictx.font = "10px monospace";
      ictx.fillText(`ESC: ${sim.spec.electronics.escMode.toUpperCase()} · ${sim.currentZoneName}`, 10, 174);
    } else {
      const B = ApexSim.Track.WORLD_BOUNDS;
      const mapX = (ix) => 12 + ((ix - B.minX) / (B.maxX - B.minX)) * 232;
      const mapY = (iy) => 176 - ((iy - B.minY) / (B.maxY - B.minY)) * 138;
      ictx.strokeStyle = "#475569";
      ictx.lineWidth = 2.2;
      for (const seg of ApexSim.Track.ROAD_SEGMENTS) {
        ictx.beginPath();
        ictx.moveTo(mapX(seg.ax), mapY(seg.ay));
        ictx.lineTo(mapX(seg.bx), mapY(seg.by));
        ictx.stroke();
      }
      ictx.strokeStyle = "#38bdf8";
      ictx.lineWidth = 2.8;
      ictx.beginPath();
      const expPts = ApexSim.Track.EXPRESSWAY_PTS;
      for (let i = 0; i < expPts.length; i += 12) {
        const pt = expPts[i];
        if (i === 0) ictx.moveTo(mapX(pt.x), mapY(pt.y));
        else ictx.lineTo(mapX(pt.x), mapY(pt.y));
      }
      if (expPts.length) {
        const last = expPts[expPts.length - 1];
        ictx.lineTo(mapX(last.x), mapY(last.y));
      }
      ictx.stroke();
      const px = mapX(sim.pos.x);
      const py = mapY(sim.pos.y);
      ictx.fillStyle = "#facc15";
      ictx.beginPath();
      ictx.arc(px, py, 4.5, 0, Math.PI * 2);
      ictx.fill();
      ictx.fillStyle = "#cbd5e1";
      ictx.font = "10px monospace";
      ictx.fillText(`${sim.currentZoneName} · ABS:${caps.absEnabled ? "ON" : "OFF"} TCS:${caps.tcsEnabled ? "ON" : caps.tcsSupported ? "OFF" : "N/A"}`, 8, 186);
    }
    inf.tex.needsUpdate = true;
  }

  /**
   * Builds the Mahindra Scorpio-N Z8L model using the verified GLB asset (assets/vehicles/scorpio_n.glb)
   * with separate physics-linked wheels, stationary calipers, animated RHD steering wheel, PBR Stealth Black
   * clearcoat, glass, rubber, chrome, active emissive lights, and live cockpit screens.
   */
  let _sharedPlateAssets = null;
  function getIndPlateAssets() {
    if (_sharedPlateAssets) return _sharedPlateAssets;
    if (typeof document === "undefined") return null;
    const pCan = document.createElement("canvas");
    pCan.width = 512;
    pCan.height = 128;
    const pCtx = pCan.getContext("2d");
    pCtx.fillStyle = "#f1f5f9";
    pCtx.fillRect(0, 0, 512, 128);
    pCtx.strokeStyle = "#0f172a";
    pCtx.lineWidth = 8;
    pCtx.strokeRect(4, 4, 504, 120);
    pCtx.fillStyle = "#1d4ed8";
    pCtx.fillRect(8, 8, 52, 112);
    pCtx.strokeStyle = "#cbd5e1";
    pCtx.lineWidth = 2;
    pCtx.beginPath();
    pCtx.arc(34, 42, 11, 0, Math.PI * 2);
    pCtx.stroke();
    pCtx.fillStyle = "#ffffff";
    pCtx.font = "bold 20px Arial, sans-serif";
    pCtx.textAlign = "center";
    pCtx.fillText("IND", 34, 96);
    pCtx.fillStyle = "#0f172a";
    pCtx.font = "900 72px Arial, sans-serif";
    pCtx.textBaseline = "middle";
    pCtx.fillText("RAO 0001", 286, 67);
    const plateTex = new THREE.CanvasTexture(pCan);
    plateTex.anisotropy = 4;
    const plateFaceMat = new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.32, metalness: 0.12 });
    const plateBackMat = new THREE.MeshStandardMaterial({ color: 0x0b0e14, roughness: 0.7 });
    const plateMats = [plateBackMat, plateBackMat, plateBackMat, plateBackMat, plateFaceMat, plateBackMat];
    const plateGeo = new THREE.BoxGeometry(0.50, 0.115, 0.014);
    _sharedPlateAssets = { plateGeo, plateMats };
    return _sharedPlateAssets;
  }

  function mountIndNumberPlates(carRoot, rayTarget, cgH, opts = {}) {
    const assets = getIndPlateAssets();
    if (!assets || !rayTarget) return;
    carRoot.updateMatrixWorld(true);
    const invCar = new THREE.Matrix4().copy(carRoot.matrixWorld).invert();
    const rc = new THREE.Raycaster();
    const castPlate = (xOff, baseY, startZ, dirZ) => {
      const dir = new THREE.Vector3(0, 0, dirZ).transformDirection(carRoot.matrixWorld).normalize();
      for (const dy of [0, -0.10, 0.10, -0.20, 0.20]) {
        const y = baseY + dy;
        const origin = carRoot.localToWorld(new THREE.Vector3(xOff, y - cgH, startZ));
        rc.set(origin, dir);
        const hits = Array.isArray(rayTarget) ? rc.intersectObjects(rayTarget, true) : rc.intersectObject(rayTarget, true);
        if (hits.length) {
          const lp = hits[0].point.clone().applyMatrix4(invCar);
          return { x: xOff, y: y - cgH, z: lp.z };
        }
      }
      return null;
    };

    const frontY = opts.frontY !== undefined ? opts.frontY : 0.50;
    const rearY = opts.rearY !== undefined ? opts.rearY : 0.88;
    const frontX = opts.frontX !== undefined ? opts.frontX : 0;
    const rearX = opts.rearX !== undefined ? opts.rearX : 0;

    const fPos = castPlate(frontX, frontY, -4.2, 1);
    if (fPos || opts.fallbackFrontZ !== undefined) {
      const fp = new THREE.Mesh(assets.plateGeo, assets.plateMats);
      fp.position.set(fPos ? fPos.x : frontX, fPos ? fPos.y : (frontY - cgH), (fPos ? fPos.z : opts.fallbackFrontZ) - 0.009);
      fp.rotation.y = Math.PI;
      carRoot.add(fp);
    }

    const rPos = castPlate(rearX, rearY, 4.2, -1);
    if (rPos || opts.fallbackRearZ !== undefined) {
      const rp = new THREE.Mesh(assets.plateGeo, assets.plateMats);
      rp.position.set(rPos ? rPos.x : rearX, rPos ? rPos.y : (rearY - cgH), (rPos ? rPos.z : opts.fallbackRearZ) + 0.009);
      carRoot.add(rp);
    }
  }

  function buildScorpioNModel(carRoot, spec, assets, onReady) {
    const buildGen = _buildGeneration;
    const st = spec.style;
    const cgH = spec.chassis.cgHeight;
    const len = st.length;
    const wid = st.width;
    const L = spec.chassis.wheelbase;
    const wf = spec.chassis.frontWeightBias;
    const a = L * (1 - wf);
    const b = L * wf;

    const shellMeshes = [];
    const glassMeshes = [];
    const interiorMeshes = [];
    const wireOverlay = new THREE.Group();
    carRoot.add(wireOverlay);

    // Lightweight ~140-triangle real-time directional shadow proxy (replaces casting 733k GLB triangles into shadow map)
    const shadowProxyGrp = new THREE.Group();
    const proxyMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    const proxyHull = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.72, 4.35), proxyMat);
    proxyHull.position.set(0, 0.68 - cgH, 0.02);
    proxyHull.castShadow = true;
    const proxyCabin = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.68, 2.55), proxyMat);
    proxyCabin.position.set(0, 1.32 - cgH, 0.28);
    proxyCabin.castShadow = true;
    shadowProxyGrp.add(proxyHull, proxyCabin);
    const proxyWheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.25, 10);
    proxyWheelGeo.rotateZ(Math.PI / 2);
    carRoot.add(shadowProxyGrp);

    // Under-car soft ambient occlusion plane
    const aoShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(wid * 1.28, len * 1.15),
      new THREE.MeshBasicMaterial({ map: assets.aoBlobTex, transparent: true, opacity: 0.65, depthWrite: false })
    );
    aoShadow.rotation.x = -Math.PI / 2;
    aoShadow.position.set(0, 0.03 - cgH, 0);
    aoShadow.visible = false;
    carRoot.add(aoShadow);

    // Internal Physics X-Ray Frame + Suspension Arms (revealed only when [X] X-Ray is enabled)
    const mechFrameGroup = new THREE.Group();
    mechFrameGroup.visible = false;
    carRoot.add(mechFrameGroup);

    const frameMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.75, roughness: 0.3 });
    const engineMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.28 });
    const exhaustMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.8, roughness: 0.3 });

    for (const sx of [-0.36, 0.36]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.14, L * 1.38), frameMat);
      rail.position.set(sx, 0.36 - cgH, 0);
      mechFrameGroup.add(rail);
    }
    const engBlock = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.46, 0.68), engineMat);
    engBlock.position.set(0, 0.62 - cgH, -1.15);
    mechFrameGroup.add(engBlock);

    const exhaustPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, len * 0.72, 10), exhaustMat);
    exhaustPipe.rotation.x = Math.PI / 2;
    exhaustPipe.position.set(0.24, 0.32 - cgH, len * 0.12);
    mechFrameGroup.add(exhaustPipe);

    // Four Physics Suspension Corners (FL, FR, RL, RR)
    const corners = [];
    const armMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.65, roughness: 0.28 });
    const shockMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.5, roughness: 0.3 });

    for (let i = 0; i < 4; i++) {
      const isFront = i < 2;
      const side = i % 2 === 0 ? 1 : -1;
      const wheelSpec = isFront ? spec.tires.front : spec.tires.rear;
      const trackHalf = (isFront ? spec.chassis.trackFront : spec.chassis.trackRear) * 0.5;
      const mountIsoX = isFront ? a : -b;

      const inboardX = -side * (trackHalf * 0.40);
      const hubBaseZ = -mountIsoX;
      const baseHubY = wheelSpec.radiusM - cgH;

      const armGeo = new THREE.CylinderGeometry(0.016, 0.016, 1, 8);
      const shockGeo = new THREE.CylinderGeometry(0.026, 0.026, 1, 10);
      const lowerArmF = new THREE.Mesh(armGeo, armMat);
      const lowerArmR = new THREE.Mesh(armGeo, armMat);
      const upperArmF = new THREE.Mesh(armGeo, armMat);
      const upperArmR = new THREE.Mesh(armGeo, armMat);
      const coilover = new THREE.Mesh(shockGeo, shockMat);
      mechFrameGroup.add(lowerArmF, lowerArmR, upperArmF, upperArmR, coilover);

      const hubGroup = new THREE.Group();
      carRoot.add(hubGroup);
      const knuckleYaw = new THREE.Group();
      hubGroup.add(knuckleYaw);
      const knuckleCamber = new THREE.Group();
      knuckleYaw.add(knuckleCamber);
      const spinGroup = new THREE.Group();
      knuckleCamber.add(spinGroup);

      const rotorMat = new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        metalness: 0.85,
        roughness: 0.24,
        emissive: 0x000000,
        emissiveIntensity: 0,
      });

      corners.push({
        hubGroup,
        knuckleYaw,
        knuckleCamber,
        spinGroup,
        rotorMat,
        lowerArmF,
        lowerArmR,
        upperArmF,
        upperArmR,
        coilover,
        inboardLowerF: { x: inboardX, y: baseHubY - 0.04, z: hubBaseZ - 0.18 },
        inboardLowerR: { x: inboardX, y: baseHubY - 0.04, z: hubBaseZ + 0.18 },
        inboardUpperF: { x: inboardX * 1.15, y: baseHubY + 0.14, z: hubBaseZ - 0.14 },
        inboardUpperR: { x: inboardX * 1.15, y: baseHubY + 0.14, z: hubBaseZ + 0.14 },
        shockTower: { x: inboardX * 1.08, y: baseHubY + 0.32, z: hubBaseZ },
      });
    }

    // Live Cockpit Digital Instrument Cluster & Infotainment Canvases
    const useScorpioDisplays = Boolean(ApexSim.ScorpioDisplays);
    const cluster = useScorpioDisplays ? ApexSim.ScorpioDisplays.createClusterDisplay() : createClusterCanvas();
    const infotainment = useScorpioDisplays ? ApexSim.ScorpioDisplays.createInfotainmentDisplay() : createInfotainmentCanvas();

    // Emissive material lists controlled by Renderer every frame
    const headMats = [];
    const drlMats = [];
    const brakeMats = [];
    const tailMats = [];
    const revMats = [];
    const indLeftMats = [];
    const indRightMats = [];

    const attachments = createAttachmentGroup(cgH);
    carRoot.add(attachments.group);

    const parts = {
      shellMeshes,
      glassMeshes,
      interiorMeshes,
      chaseInteriorGroup: null,
      shadowProxyGrp,
      wireOverlay,
      mechFrameGroup,
      headMat: headMats,
      drlMat: drlMats,
      brakeLightMat: brakeMats,
      tailLightMat: tailMats,
      reverseLightMat: revMats,
      indLeftMat: indLeftMats,
      indRightMat: indRightMats,
      steeringWheel: null,
      steeringAxis: "y",
      steeringDir: -1,
      gearStickGroup: null,
      cluster,
      infotainment,
      clusterPlane: null,
      infoPlane: null,
      corners,
      baseWheelRadius: spec.tires.front.radiusM || 0.3816,
      specWidthMm: Math.round((spec.tires.front.widthM || 0.255) * 1000),
      attachments,
      custom: { isScorpioDisplay: useScorpioDisplays },
    };

    // Align GLB (-Z=front, +Y=up, +X=right, front axle at z=-1.5647, ground at y=0) to carRoot CG origin
    const dZ = -a - (-1.5647); // +0.2722 m
    const glbContainer = new THREE.Group();
    glbContainer.position.set(0, -cgH, dZ);
    carRoot.add(glbContainer);

    const clusterMat = new THREE.MeshStandardMaterial({
      map: cluster.tex,
      emissive: 0xffffff,
      emissiveMap: cluster.tex,
      emissiveIntensity: 0.94,
      roughness: 0.16,
      metalness: 0.04,
    });
    const clusterPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.290, 0.088),
      clusterMat
    );
    clusterPlane.position.set(0.390, 1.200 - cgH, -0.491);
    clusterPlane.rotation.x = -0.14;
    // Matte-black binnacle mask behind clusterPlane hides the GLB's recessed static gauge artwork cleanly
    const clusterMask = new THREE.Mesh(
      new THREE.PlaneGeometry(0.318, 0.116),
      new THREE.MeshBasicMaterial({ color: 0x05070b })
    );
    clusterMask.position.set(0, 0.008, -0.012);
    clusterPlane.add(clusterMask);
    carRoot.add(clusterPlane);
    parts.clusterPlane = clusterPlane;

    const infoMat = new THREE.MeshStandardMaterial({
      map: infotainment.tex,
      emissive: 0xffffff,
      emissiveMap: infotainment.tex,
      emissiveIntensity: 0.94,
      roughness: 0.15,
      metalness: 0.05,
    });
    const infoPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.214, 0.136),
      infoMat
    );
    infoPlane.position.set(0.004, 1.196 - cgH, -0.362);
    infoPlane.rotation.x = -0.10;
    carRoot.add(infoPlane);
    parts.infoPlane = infoPlane;

    // 4 lightweight wheel shadow proxies aligned with physics wheel corners
    for (let i = 0; i < 4; i++) {
      const isF = i < 2;
      const side = i % 2 === 0 ? 1 : -1;
      const th = (isF ? spec.chassis.trackFront : spec.chassis.trackRear) * 0.5;
      const pw = new THREE.Mesh(proxyWheelGeo, proxyMat);
      pw.position.set(-side * th, (isF ? spec.tires.front.radiusM : spec.tires.rear.radiusM) - cgH, isF ? -a : b);
      pw.castShadow = true;
      shadowProxyGrp.add(pw);
    }

    const loader = new THREE.GLTFLoader();
    setModelLoadStatus("Loading Scorpio-N 3D model: 0%", 2);
    _readyPromise = new Promise((resolve, reject) => {
      loadGlbResilient(
        loader,
        "assets/vehicles/scorpio_n.glb",
        "Scorpio-N",
        57813844,
        (gltf) => {
          setModelLoadStatus(null);
          if (buildGen !== _buildGeneration) {
            resolve(parts);
            return;
          }
          const glbScene = gltf.scene;
          // Clone an untouched copy for the Workshop 3D preview BEFORE mergeBucketInto / wheelMap remove meshes from glbScene
          _cachedGlbScene = glbScene.clone(true);
          _cachedGlbScenes.scorpio_n = _cachedGlbScene;
          glbContainer.add(glbScene);
          carRoot.updateMatrixWorld(true);

          // Mount front & rear IND "RAO 0001" number plates flush on Scorpio-N bumpers
          mountIndNumberPlates(carRoot, glbScene, cgH, {
            frontY: 0.50,
            rearY: 0.88,
            fallbackFrontZ: -2.205 + dZ,
            fallbackRearZ: 2.28 + dZ,
          });

          // 1. Shared PBR Materials (selective envMap prevents expensive IBL on non-reflective scenery)
          const envTex = assets && assets.envTex ? assets.envTex : null;
          const stealthMat = new THREE.MeshPhysicalMaterial({
            color: new THREE.Color(spec.color || "#12151c"),
            metalness: 0.62,
            roughness: 0.18,
            clearcoat: 0.92,
            clearcoatRoughness: 0.09,
            envMap: envTex,
            envMapIntensity: 1.25,
          });
          const clearGlassMat = new THREE.MeshPhysicalMaterial({
            color: new THREE.Color(0x101c26),
            transparent: true,
            opacity: 0.34,
            metalness: 0.08,
            roughness: 0.06,
            clearcoat: 1.0,
            envMap: envTex,
            envMapIntensity: 1.35,
            depthWrite: false,
          });
          const screenGlassMat = new THREE.MeshPhysicalMaterial({
            color: new THREE.Color(0x0b1218),
            transparent: true,
            opacity: 0.03,
            metalness: 0.04,
            roughness: 0.06,
            clearcoat: 0.65,
            depthWrite: false,
          });
          const tailLensMat = new THREE.MeshPhysicalMaterial({
            color: new THREE.Color(0xb91c1c),
            transparent: true,
            opacity: 0.45,
            metalness: 0.05,
            roughness: 0.08,
            clearcoat: 1.0,
            envMap: envTex,
            depthWrite: false,
          });
          const alloyRimMat = new THREE.MeshStandardMaterial({
            color: 0xf1f5f9,
            metalness: 0.68,
            roughness: 0.20,
            emissive: 0x1e2430,
            emissiveIntensity: 0.14,
            envMap: envTex,
            envMapIntensity: 1.55,
            side: THREE.DoubleSide,
          });
          const rimInnerMat = new THREE.MeshStandardMaterial({
            color: 0x1c2028,
            metalness: 0.42,
            roughness: 0.36,
            side: THREE.DoubleSide,
          });
          const tireRubberMat = new THREE.MeshStandardMaterial({
            color: 0x111317,
            metalness: 0.02,
            roughness: 0.86,
            side: THREE.DoubleSide,
          });
          const rotorSteelMat = new THREE.MeshStandardMaterial({
            color: 0x565e69,
            metalness: 0.76,
            roughness: 0.34,
            envMap: envTex,
            envMapIntensity: 1.15,
            side: THREE.DoubleSide,
          });
          const caliperRedMat = new THREE.MeshStandardMaterial({
            color: 0xdc2626,
            metalness: 0.38,
            roughness: 0.32,
            side: THREE.DoubleSide,
          });
          const chromeTrimMat = new THREE.MeshStandardMaterial({
            color: 0xe2e8f0,
            metalness: 0.68,
            roughness: 0.22,
            envMap: envTex,
            envMapIntensity: 1.35,
          });
          const chaseSeatMat = new THREE.MeshStandardMaterial({ color: 0xb6957c, roughness: 0.78, metalness: 0.04 });
          const chaseDashMat = new THREE.MeshStandardMaterial({ color: 0x1e222a, roughness: 0.72, metalness: 0.08 });

          // Lightweight 2-draw-call sculpted cabin visible in 3rd-person Chase / Orbit views
          const chaseInteriorGroup = new THREE.Group();
          const mergeSimplePieces = (pieces, mat) => {
            let vTot = 0, iTot = 0;
            for (const p of pieces) {
              vTot += p.geo.attributes.position.count;
              iTot += p.geo.index ? p.geo.index.count : p.geo.attributes.position.count;
            }
            const pos = new Float32Array(vTot * 3), norm = new Float32Array(vTot * 3);
            const idx = new Uint16Array(iTot);
            const v3 = new THREE.Vector3(), nMat = new THREE.Matrix3();
            let vo = 0, io = 0;
            for (const p of pieces) {
              p.obj.updateMatrix();
              const m = p.obj.matrix;
              nMat.getNormalMatrix(m);
              const pa = p.geo.attributes.position, na = p.geo.attributes.normal, gi = p.geo.index;
              for (let k = 0; k < pa.count; k++) {
                v3.fromBufferAttribute(pa, k).applyMatrix4(m);
                pos[(vo + k) * 3] = v3.x; pos[(vo + k) * 3 + 1] = v3.y; pos[(vo + k) * 3 + 2] = v3.z;
                v3.fromBufferAttribute(na, k).applyMatrix3(nMat).normalize();
                norm[(vo + k) * 3] = v3.x; norm[(vo + k) * 3 + 1] = v3.y; norm[(vo + k) * 3 + 2] = v3.z;
              }
              if (gi) { for (let k = 0; k < gi.count; k++) idx[io++] = vo + gi.getX(k); }
              else { for (let k = 0; k < pa.count; k++) idx[io++] = vo + k; }
              vo += pa.count;
            }
            const g = new THREE.BufferGeometry();
            g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
            g.setAttribute("normal", new THREE.BufferAttribute(norm, 3));
            g.setIndex(new THREE.BufferAttribute(idx, 1));
            return new THREE.Mesh(g, mat);
          };
          const seatPieces = [], dashPieces = [];
          const addBoxPiece = (list, sx, sy, sz, x, y, z, rx = 0) => {
            const o = new THREE.Object3D();
            o.position.set(x, y, z); o.rotation.set(rx, 0, 0); o.scale.set(sx, sy, sz);
            list.push({ geo: new THREE.BoxGeometry(1, 1, 1), obj: o });
          };
          // Front seats + bolsters + headrests (RHD + LHD)
          for (const sx of [-0.37, 0.37]) {
            addBoxPiece(seatPieces, 0.46, 0.14, 0.46, sx, 0.78 - cgH, 0.22);
            addBoxPiece(seatPieces, 0.44, 0.62, 0.14, sx, 1.08 - cgH, 0.43, 0.18);
            addBoxPiece(seatPieces, 0.24, 0.19, 0.11, sx, 1.46 - cgH, 0.49, 0.08);
          }
          // 2nd row bench + 3 sculpted headrests clearly visible through rear & quarter windows
          addBoxPiece(seatPieces, 1.28, 0.14, 0.44, 0, 0.80 - cgH, 1.00);
          addBoxPiece(seatPieces, 1.26, 0.56, 0.14, 0, 1.08 - cgH, 1.22, 0.14);
          for (const hx of [-0.42, 0, 0.42]) {
            addBoxPiece(seatPieces, 0.24, 0.18, 0.10, hx, 1.44 - cgH, 1.28, 0.08);
          }
          // 3rd row seatback & dual headrests inside rear cargo window
          addBoxPiece(seatPieces, 1.06, 0.36, 0.13, 0, 0.94 - cgH, 1.76, 0.12);
          for (const hx of [-0.30, 0.30]) {
            addBoxPiece(seatPieces, 0.22, 0.15, 0.09, hx, 1.20 - cgH, 1.80, 0.06);
          }
          // Upper dashboard, gauge hood, center console armrest & RHD steering wheel
          addBoxPiece(dashPieces, 1.44, 0.26, 0.44, 0, 1.12 - cgH, -0.58);
          addBoxPiece(dashPieces, 0.38, 0.10, 0.22, 0.38, 1.25 - cgH, -0.52);
          addBoxPiece(dashPieces, 0.22, 0.26, 0.72, 0, 0.86 - cgH, 0.05);
          const steerO = new THREE.Object3D();
          steerO.position.set(0.38, 1.14 - cgH, -0.32);
          steerO.rotation.set(-0.34, 0, 0);
          dashPieces.push({ geo: new THREE.TorusGeometry(0.165, 0.022, 6, 16), obj: steerO });
          chaseInteriorGroup.add(mergeSimplePieces(seatPieces, chaseSeatMat), mergeSimplePieces(dashPieces, chaseDashMat));
          carRoot.add(chaseInteriorGroup);
          parts.chaseInteriorGroup = chaseInteriorGroup;

          const wheelMap = [
            { idx: 0, name: "wheel_rf003" }, // FL
            { idx: 1, name: "wheel_rf" },    // FR
            { idx: 2, name: "wheel_rf002" }, // RL
            { idx: 3, name: "wheel_rf001" }, // RR
          ];

          // Wire steering wheel animation (movsteer_10)
          const steerNode = glbScene.getObjectByName("movsteer_10");
          if (steerNode) {
            parts.steeringWheel = steerNode;
            parts.steeringAxis = "y";
            parts.steeringDir = -1;
          }

          const envReflectiveMats = [stealthMat, clearGlassMat, tailLensMat, alloyRimMat, rotorSteelMat, chromeTrimMat];
          const interiorMats = [];
          parts.custom = {
            stealthMat,
            clearGlassMat,
            tailLensMat,
            alloyRimMat,
            tireRubberMat,
            rotorSteelMat,
            caliperRedMat,
            chromeTrimMat,
            chaseSeatMat,
            interiorMats,
            envReflectiveMats,
            isScorpioDisplay: useScorpioDisplays,
            clusterMat,
            infoMat,
          };

          // Traverse ALL GLB meshes BEFORE detaching wheels so wheels ALSO receive alloyRimMat / tireRubberMat!
          const interiorRegex = /(^int_|_int_|movsteer|seats|seat_reck|dashboard|console|sidewall|stich)/;
          const mergeBuckets = { stealth: [], rubber: [], chrome: [] };

          glbScene.traverse((obj) => {
            if (!obj.isMesh || !obj.material) return;
            const nm = obj.name || "";
            const matName = obj.material.name || "";
            let isEmissiveLight = false;

            if (matName === "primary") {
              obj.material = stealthMat;
            } else if (matName === "scorpio_n_ext_chassis.3") {
              obj.material.color.setHex(0x1f242c);
              obj.material.metalness = 0.35;
              obj.material.roughness = 0.45;
            } else if (matName === "glass" || matName === "glass.001" || matName === "glass.002") {
              if (nm.includes("scorpion_screen_glass")) {
                obj.material = screenGlassMat;
              } else if (isNonWindowGlassTarget(obj, nm, nm)) {
                const lm = obj.material.clone(); lm.transparent = true; lm.depthWrite = false; obj.material = lm;
              } else {
                obj.material = clearGlassMat;
              }
              obj.userData.baseGlassOpacity = obj.material.opacity;
              obj.castShadow = false;
              glassMeshes.push(obj);
              return;
            } else if (matName === "glass.003" || matName === "glass.004") {
              obj.material = tailLensMat;
              obj.userData.baseGlassOpacity = obj.material.opacity;
              obj.castShadow = false;
              glassMeshes.push(obj);
              return;
            } else if (nm.startsWith("wheel_rf")) {
              if (matName === "wheel_rf.1") {
                // Hidden — replaced by sculpted 5-twin-spoke Z8L alloy rim meshes inside each physics spinGroup
                obj.visible = false;
              } else if (matName === "wheel_rf.2") {
                obj.material = tireRubberMat;
                // Keep only outer tyre rubber (r >= 0.244m) so rim lip (0.246m), spokes, rotors & calipers render cleanly
                const pa = obj.geometry && obj.geometry.attributes && obj.geometry.attributes.position;
                const gi = obj.geometry && obj.geometry.index;
                if (pa && gi && !obj.geometry.userData._tireFiltered) {
                  obj.geometry.userData._tireFiltered = true;
                  const kept = [];
                  for (let k = 0; k < gi.count; k += 3) {
                    const i0 = gi.getX(k), i1 = gi.getX(k + 1), i2 = gi.getX(k + 2);
                    const rMax = Math.max(
                      Math.hypot(pa.getY(i0), pa.getZ(i0)),
                      Math.hypot(pa.getY(i1), pa.getZ(i1)),
                      Math.hypot(pa.getY(i2), pa.getZ(i2))
                    );
                    if (rMax >= 0.244) kept.push(i0, i1, i2);
                  }
                  if (kept.length > 0 && kept.length < gi.count) {
                    obj.geometry.setIndex(kept);
                  }
                }
              }
              else if (matName === "wheel_rf.0") obj.material = rotorSteelMat;
              else if (matName === "wheel_rf.3") obj.material = caliperRedMat;
            } else if (matName === "wheel_rf.1" || nm.includes("_chrome") || matName === "Cromados") {
              obj.material = chromeTrimMat;
            } else if (matName === "wheel_rf.2") {
              obj.material = tireRubberMat;
            } else if (matName === "wheel_rf.0") {
              obj.material.metalness = 0.85;
              obj.material.roughness = 0.28;
            } else if (matName === "wheel_rf.3") {
              obj.material.metalness = 0.45;
              obj.material.roughness = 0.35;
            } else if (matName.startsWith("scorpio_n_int") || matName.startsWith("movsteer")) {
              obj.material.roughness = 0.65;
              obj.material.metalness = 0.05;
              if (!interiorMats.includes(obj.material)) interiorMats.push(obj.material);
            }

            // Dynamic Exterior Emissive Lighting (cloning shared materials so textures remain intact)
            const makeLightClone = (hex) => {
              isEmissiveLight = true;
              const cm = obj.material.clone();
              cm.emissive = new THREE.Color(hex);
              cm.emissiveMap = cm.map || null;
              cm.emissiveIntensity = 0;
              cm.roughness = 0.2;
              obj.material = cm;
              return cm;
            };

            if (nm.startsWith("headlight_led") || nm.startsWith("headlight_f_headlight_f3")) {
              headMats.push(makeLightClone(0xeef6ff));
            } else if (nm.startsWith("foglight_l") || nm.startsWith("foglight_r")) {
              drlMats.push(makeLightClone(0xf8fafc));
            } else if (nm.startsWith("breaklight_l") || nm.startsWith("breaklight_r") || nm.startsWith("breaklight_ml")) {
              brakeMats.push(makeLightClone(0xff1e1e));
            } else if (nm.startsWith("taillight_led")) {
              tailMats.push(makeLightClone(0xff1c1c));
            } else if (nm.startsWith("reverselight_l") || nm.startsWith("reverselight_r")) {
              revMats.push(makeLightClone(0xffffff));
            } else if (nm.startsWith("indicator_lf") || nm.startsWith("indicator_lr") || nm.startsWith("indicator_lm")) {
              indLeftMats.push(makeLightClone(0xf59e0b));
            } else if (nm.startsWith("indicator_rf") || nm.startsWith("indicator_rr") || nm.startsWith("indicator_rm")) {
              indRightMats.push(makeLightClone(0xf59e0b));
            } else if (nm.startsWith("speedo_lights")) {
              // Hide baked GLB speedo screenshot so custom high-res Z8L clusterPlane renders without double gauges
              obj.visible = false;
            }

            const isInt = interiorRegex.test(nm) || matName.startsWith("scorpio_n_int") || matName.startsWith("movsteer");
            obj.castShadow = false;
            obj.receiveShadow = true;
            obj.userData.baseCastShadow = false;

            if (isInt) {
              interiorMeshes.push(obj);
            } else if (!nm.startsWith("wheel_rf") && !isEmissiveLight) {
              if (obj.material === stealthMat) mergeBuckets.stealth.push(obj);
              else if (obj.material === tireRubberMat) mergeBuckets.rubber.push(obj);
              else if (obj.material === chromeTrimMat) mergeBuckets.chrome.push(obj);
              else shellMeshes.push(obj);
            }
          });

          // Merge static exterior meshes sharing identical material into 3 draw calls total (~45 draw calls saved!)
          carRoot.updateMatrixWorld(true);
          const invCarRoot = new THREE.Matrix4().copy(carRoot.matrixWorld).invert();
          const relM = new THREE.Matrix4(), nMatM = new THREE.Matrix3(), tv = new THREE.Vector3();
          const mergeBucketInto = (list, mat) => {
            if (!list.length) return;
            let totV = 0, totI = 0;
            for (const m of list) {
              const g = m.geometry;
              totV += g.attributes.position.count;
              totI += g.index ? g.index.count : g.attributes.position.count;
            }
            const pos = new Float32Array(totV * 3), norm = new Float32Array(totV * 3), uv = new Float32Array(totV * 2);
            const idx = new (totV > 65535 ? Uint32Array : Uint16Array)(totI);
            let vo = 0, io = 0;
            for (const m of list) {
              const g = m.geometry;
              relM.multiplyMatrices(invCarRoot, m.matrixWorld);
              nMatM.getNormalMatrix(relM);
              const flip = relM.determinant() < 0;
              const pa = g.attributes.position, na = g.attributes.normal, ua = g.attributes.uv, gi = g.index;
              for (let v = 0; v < pa.count; v++) {
                tv.fromBufferAttribute(pa, v).applyMatrix4(relM);
                pos[(vo + v) * 3] = tv.x; pos[(vo + v) * 3 + 1] = tv.y; pos[(vo + v) * 3 + 2] = tv.z;
                if (na) {
                  tv.fromBufferAttribute(na, v).applyMatrix3(nMatM).normalize();
                  norm[(vo + v) * 3] = tv.x; norm[(vo + v) * 3 + 1] = tv.y; norm[(vo + v) * 3 + 2] = tv.z;
                }
                if (ua) { uv[(vo + v) * 2] = ua.getX(v); uv[(vo + v) * 2 + 1] = ua.getY(v); }
              }
              const cnt = gi ? gi.count : pa.count;
              for (let k = 0; k < cnt; k += 3) {
                const a0 = gi ? gi.getX(k) : k;
                const a1 = gi ? gi.getX(k + 1) : k + 1;
                const a2 = gi ? gi.getX(k + 2) : k + 2;
                idx[io++] = vo + a0;
                idx[io++] = vo + (flip ? a2 : a1);
                idx[io++] = vo + (flip ? a1 : a2);
              }
              vo += pa.count;
              if (m.parent) m.parent.remove(m);
            }
            const mg = new THREE.BufferGeometry();
            mg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
            mg.setAttribute("normal", new THREE.BufferAttribute(norm, 3));
            mg.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
            mg.setIndex(new THREE.BufferAttribute(idx, 1));
            const mm = new THREE.Mesh(mg, mat);
            mm.castShadow = false;
            mm.receiveShadow = true;
            mm.userData.baseCastShadow = false;
            carRoot.add(mm);
            shellMeshes.push(mm);
          };
          mergeBucketInto(mergeBuckets.stealth, stealthMat);
          mergeBucketInto(mergeBuckets.rubber, tireRubberMat);
          mergeBucketInto(mergeBuckets.chrome, chromeTrimMat);

          // Now detach the 4 real wheels + stationary brake calipers (with materials already applied!) into physics corners
          for (const wm of wheelMap) {
            const wNode = glbScene.getObjectByName(wm.name);
            if (!wNode) continue;
            const c = corners[wm.idx];

            const spinMount = new THREE.Group();
            const caliperMount = new THREE.Group();
            const wQuat = new THREE.Quaternion();
            const wScale = new THREE.Vector3();
            wNode.getWorldQuaternion(wQuat);
            wNode.getWorldScale(wScale);

            const mirrorX = wScale.x < 0;
            spinMount.quaternion.copy(wQuat);
            spinMount.scale.set(Math.abs(wScale.x), Math.abs(wScale.y), Math.abs(wScale.z));
            caliperMount.quaternion.copy(wQuat);
            caliperMount.scale.set(Math.abs(wScale.x), Math.abs(wScale.y), Math.abs(wScale.z));

            c.spinGroup.add(spinMount);
            c.knuckleCamber.add(caliperMount);

            const children = wNode.children.slice();
            for (const ch of children) {
              if (ch.name.includes("wheel_rf1")) continue;
              if (mirrorX && ch.isMesh && ch.geometry) {
                const mg = ch.geometry.clone();
                const pa = mg.attributes.position, na = mg.attributes.normal, gi = mg.index;
                if (pa) { for (let vi = 0; vi < pa.count; vi++) pa.setX(vi, -pa.getX(vi)); pa.needsUpdate = true; }
                if (na) { for (let vi = 0; vi < na.count; vi++) na.setX(vi, -na.getX(vi)); na.needsUpdate = true; }
                if (gi) {
                  for (let k = 0; k < gi.count; k += 3) {
                    const b = gi.getX(k + 1), c2 = gi.getX(k + 2);
                    gi.setX(k + 1, c2); gi.setX(k + 2, b);
                  }
                  gi.needsUpdate = true;
                }
                ch.geometry = mg;
              }
              if (ch.name.includes("wheel_rf3")) {
                caliperMount.add(ch);
              } else {
                spinMount.add(ch);
              }
            }
            if (wNode.parent) wNode.parent.remove(wNode);

            // Attach sculpted Z8L 5-twin-spoke diamond-cut alloy wheel aligned with spinGroup
            const outSign = (wm.idx % 2 === 0) ? -1 : 1; // Left (0,2) = -X outward; Right (1,3) = +X outward
            const silverPieces = [];
            const darkPieces = [];

            const flangeObj = new THREE.Object3D();
            flangeObj.position.set(outSign * 0.112, 0, 0);
            flangeObj.rotation.set(0, Math.PI / 2, 0);
            silverPieces.push({ geo: new THREE.TorusGeometry(0.238, 0.012, 8, 32), obj: flangeObj });

            const barrelObj = new THREE.Object3D();
            barrelObj.position.set(outSign * 0.01, 0, 0);
            barrelObj.rotation.set(0, 0, Math.PI / 2);
            darkPieces.push({ geo: new THREE.CylinderGeometry(0.242, 0.242, 0.20, 28, 1, true), obj: barrelObj });

            const hubCupObj = new THREE.Object3D();
            hubCupObj.position.set(outSign * 0.094, 0, 0);
            hubCupObj.rotation.set(0, 0, Math.PI / 2);
            darkPieces.push({ geo: new THREE.CylinderGeometry(0.064, 0.056, 0.024, 18), obj: hubCupObj });

            const badgeObj = new THREE.Object3D();
            badgeObj.position.set(outSign * 0.107, 0, 0);
            badgeObj.rotation.set(0, 0, Math.PI / 2);
            silverPieces.push({ geo: new THREE.CylinderGeometry(0.025, 0.025, 0.008, 16), obj: badgeObj });

            const spokeGeo = new THREE.BoxGeometry(0.018, 0.184, 0.023);
            const lugGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.016, 8);
            for (let si = 0; si < 5; si++) {
              const aBase = (si / 5) * Math.PI * 2;
              const lugObj = new THREE.Object3D();
              lugObj.position.set(outSign * 0.104, Math.cos(aBase) * 0.044, Math.sin(aBase) * 0.044);
              lugObj.rotation.set(0, 0, Math.PI / 2);
              silverPieces.push({ geo: lugGeo, obj: lugObj });

              for (const split of [-1, 1]) {
                const aSpoke = aBase + split * 0.22;
                const spObj = new THREE.Object3D();
                spObj.position.set(outSign * 0.107, Math.cos(aSpoke) * 0.146, Math.sin(aSpoke) * 0.146);
                spObj.rotation.set(aSpoke - split * 0.16, 0, outSign * -0.05);
                silverPieces.push({ geo: spokeGeo, obj: spObj });
              }
            }
            const alloySilverMesh = mergeSimplePieces(silverPieces, alloyRimMat);
            const alloyDarkMesh = mergeSimplePieces(darkPieces, rimInnerMat);
            c.spinGroup.add(alloySilverMesh, alloyDarkMesh);
          }

          if (typeof onReady === "function") onReady(parts);
          resolve(parts);
        },
        (err) => {
          setModelLoadStatus("Failed to load Scorpio-N 3D model — please refresh", 100);
          console.error("Failed to load scorpio_n.glb:", err);
          reject(err);
        }
      );
    });
    _readyPromises.scorpio_n = _readyPromise;

    return parts;
  }

  /**
   * Builds the Land Rover Defender 110 (L663) 3D Vehicle with split rotating corner wheels,
   * working lighting, customizable body/roof/wheels, and full sculpted RHD interior cockpit.
   */
  function buildDefenderModel(carRoot, spec, assets, onReady) {
    const buildGen = _buildGeneration;
    const L = spec.chassis.wheelbase;
    const wf = spec.chassis.frontWeightBias;
    const a = L * (1 - wf);
    const b = L * wf;
    const cgH = spec.chassis.cgHeight;
    const len = spec.style.length;

    const shellMeshes = [];
    const glassMeshes = [];
    const interiorMeshes = [];

    const wireOverlay = new THREE.Group();
    wireOverlay.visible = false;
    carRoot.add(wireOverlay);
    const frameBody = new THREE.Mesh(
      new THREE.BoxGeometry(spec.style.width * 0.92, 0.72, len * 0.94),
      new THREE.MeshBasicMaterial({ color: 0xf97316, wireframe: true, transparent: true, opacity: 0.45 })
    );
    frameBody.position.set(0, 1.05 - cgH, 0);
    wireOverlay.add(frameBody);

    const mechFrameGroup = new THREE.Group();
    mechFrameGroup.visible = false;
    carRoot.add(mechFrameGroup);

    const frameMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.75, roughness: 0.3 });
    const engineMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.28 });
    const exhaustMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.8, roughness: 0.3 });
    for (const sx of [-0.40, 0.40]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.15, L * 1.38), frameMat);
      rail.position.set(sx, 0.38 - cgH, 0);
      mechFrameGroup.add(rail);
    }
    const engBlock = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.48, 0.72), engineMat);
    engBlock.position.set(0, 0.66 - cgH, -1.35);
    mechFrameGroup.add(engBlock);
    const exhaustPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, len * 0.70, 10), exhaustMat);
    exhaustPipe.rotation.x = Math.PI / 2;
    exhaustPipe.position.set(0.26, 0.34 - cgH, len * 0.10);
    mechFrameGroup.add(exhaustPipe);

    const corners = [];
    const armMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.65, roughness: 0.28 });
    const shockMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.5, roughness: 0.3 });
    for (let i = 0; i < 4; i++) {
      const isFront = i < 2;
      const side = i % 2 === 0 ? 1 : -1;
      const wheelSpec = isFront ? spec.tires.front : spec.tires.rear;
      const trackHalf = (isFront ? spec.chassis.trackFront : spec.chassis.trackRear) * 0.5;
      const mountIsoX = isFront ? a : -b;
      const inboardX = -side * (trackHalf * 0.40);
      const hubBaseZ = -mountIsoX;
      const baseHubY = wheelSpec.radiusM - cgH;

      const armGeo = new THREE.CylinderGeometry(0.017, 0.017, 1, 8);
      const shockGeo = new THREE.CylinderGeometry(0.028, 0.028, 1, 10);
      const lowerArmF = new THREE.Mesh(armGeo, armMat);
      const lowerArmR = new THREE.Mesh(armGeo, armMat);
      const upperArmF = new THREE.Mesh(armGeo, armMat);
      const upperArmR = new THREE.Mesh(armGeo, armMat);
      const coilover = new THREE.Mesh(shockGeo, shockMat);
      mechFrameGroup.add(lowerArmF, lowerArmR, upperArmF, upperArmR, coilover);

      const hubGroup = new THREE.Group();
      carRoot.add(hubGroup);
      const knuckleYaw = new THREE.Group();
      hubGroup.add(knuckleYaw);
      const knuckleCamber = new THREE.Group();
      knuckleYaw.add(knuckleCamber);
      const spinGroup = new THREE.Group();
      knuckleCamber.add(spinGroup);

      const rotorMat = new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        metalness: 0.85,
        roughness: 0.24,
        emissive: 0x000000,
        emissiveIntensity: 0,
      });

      corners.push({
        hubGroup,
        knuckleYaw,
        knuckleCamber,
        spinGroup,
        rotorMat,
        lowerArmF,
        lowerArmR,
        upperArmF,
        upperArmR,
        coilover,
        inboardLowerF: { x: inboardX, y: baseHubY - 0.04, z: hubBaseZ - 0.18 },
        inboardLowerR: { x: inboardX, y: baseHubY - 0.04, z: hubBaseZ + 0.18 },
        inboardUpperF: { x: inboardX * 1.15, y: baseHubY + 0.15, z: hubBaseZ - 0.14 },
        inboardUpperR: { x: inboardX * 1.15, y: baseHubY + 0.15, z: hubBaseZ + 0.14 },
        shockTower: { x: inboardX * 1.08, y: baseHubY + 0.34, z: hubBaseZ },
      });
    }

    const isOcta = spec.engine.cylinders === 8;
    const useDefDisplays = !!ApexSim.DefenderDisplays;
    const cluster = useDefDisplays ? ApexSim.DefenderDisplays.createClusterDisplay(isOcta) : createClusterCanvas();
    const infotainment = useDefDisplays ? ApexSim.DefenderDisplays.createInfotainmentDisplay(isOcta) : createInfotainmentCanvas();
    const headMats = [];
    const drlMats = [];
    const brakeMats = [];
    const tailMats = [];
    const revMats = [];
    const indLeftMats = [];
    const indRightMats = [];
    const attachments = createAttachmentGroup(cgH);
    carRoot.add(attachments.group);

    // Offset so normalized GLB front axle (z=-1.654) aligns with physics front axle (z=-a)
    const dZ = -a - (-1.654); // ~ +0.207m
    const envTex = assets && assets.envTex ? assets.envTex : null;

    const isDarkContrastRoof = spec.id === "defender_110_octa" || spec.id === "defender_110_p525";
    const stealthMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(spec.color || "#14161b"),
      metalness: 0.68,
      roughness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      envMap: envTex,
      envMapIntensity: 1.48,
    });
    const roofWhiteMat = new THREE.MeshPhysicalMaterial({
      color: isDarkContrastRoof ? 0x111419 : 0xf4f6f9,
      metalness: isDarkContrastRoof ? 0.46 : 0.22,
      roughness: isDarkContrastRoof ? 0.16 : 0.16,
      clearcoat: 0.92,
      clearcoatRoughness: 0.08,
      envMap: envTex,
      envMapIntensity: 1.25,
    });
    const clearGlassMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(0x0d1822),
      transparent: true,
      opacity: 0.32,
      metalness: 0.08,
      roughness: 0.05,
      clearcoat: 1.0,
      envMap: envTex,
      envMapIntensity: 1.35,
      depthWrite: false,
    });
    const tailLensMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(0xc81e1e),
      emissive: new THREE.Color(0xdc2626),
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 0.72,
      roughness: 0.14,
      depthWrite: false,
    });
    const alloyRimMat = new THREE.MeshStandardMaterial({
      color: spec.id === "defender_110_octa" ? 0x9ca3af : 0xcdd5e0,
      metalness: 0.84,
      roughness: 0.18,
      envMap: envTex,
      envMapIntensity: 1.35,
    });
    const rimPocketMat = new THREE.MeshStandardMaterial({
      color: 0x20252e,
      metalness: 0.55,
      roughness: 0.34,
      envMap: envTex,
      envMapIntensity: 1.0,
    });
    const chromeTrimMat = new THREE.MeshStandardMaterial({
      color: 0xdbe3ee,
      metalness: 0.86,
      roughness: 0.16,
      envMap: envTex,
      envMapIntensity: 1.30,
    });
    const tireRubberMat = new THREE.MeshStandardMaterial({
      color: 0x15181e,
      metalness: 0.05,
      roughness: 0.76,
    });
    const claddingMat = new THREE.MeshStandardMaterial({
      color: 0x171a20,
      metalness: 0.14,
      roughness: 0.58,
    });
    const glossTrimMat = new THREE.MeshStandardMaterial({
      color: 0x0e1116,
      metalness: 0.48,
      roughness: 0.16,
      envMap: envTex,
      envMapIntensity: 1.20,
    });
    const caliperRedMat = new THREE.MeshStandardMaterial({
      color: spec.engine.cylinders === 8 ? 0x2563eb : 0xdc2626,
      metalness: 0.50,
      roughness: 0.26,
    });

    // Transplanted RHD 2024 Land Rover Defender Interior (loaded from defender_110_interior.glb)
    const interiorGroup = new THREE.Group();
    carRoot.add(interiorGroup);
    const defSeatMat = new THREE.MeshStandardMaterial({
      color: spec.engine.cylinders === 8 ? 0x241f1b : 0x6e523b,
      roughness: 0.78,
      metalness: 0.04,
    });
    defSeatMat.name = "defender_seats_leather";
    const defDashMat = new THREE.MeshLambertMaterial({ color: 0x161a21 });
    const defTrimMat = new THREE.MeshLambertMaterial({ color: 0x101318 });
    const interiorMats = [defSeatMat];

    // Live 12.3" Interactive Driver Display + 11.4" Pivi Pro Infotainment Screen (aligned flush to donor bezels)
    const clusterMat = new THREE.MeshStandardMaterial({
      map: cluster.tex,
      emissive: 0xffffff,
      emissiveMap: cluster.tex,
      emissiveIntensity: 0.92,
      roughness: 0.16,
      metalness: 0.04,
    });
    const clusterPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.320, 0.132),
      clusterMat
    );
    clusterPlane.position.set(0.456, 1.196 - cgH, -0.752 + dZ);
    clusterPlane.rotation.x = -0.22;
    carRoot.add(clusterPlane);

    const infoMat = new THREE.MeshStandardMaterial({
      map: infotainment.tex,
      emissive: 0xffffff,
      emissiveMap: infotainment.tex,
      emissiveIntensity: 0.92,
      roughness: 0.15,
      metalness: 0.05,
    });
    const infoPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.246, 0.142),
      infoMat
    );
    infoPlane.position.set(0.0, 1.188 - cgH, -0.632 + dZ);
    infoPlane.rotation.set(-0.284, 0.0, 0);
    carRoot.add(infoPlane);

    const gearStickGroup = new THREE.Group();
    const steerColPivot = new THREE.Group();
    steerColPivot.position.set(0.4546, 1.1873 - cgH, -0.5167 + dZ);
    steerColPivot.rotation.x = -0.5957; // Exact -34.13-deg steering column shaft tilt (+Z points to driver)
    const steerWheel = new THREE.Group();
    steerColPivot.add(steerWheel);
    interiorGroup.add(steerColPivot);

    if (!global._defenderIntGlbPromise) {
      global._defenderIntGlbPromise = new Promise((resInt, rejInt) => {
        new THREE.GLTFLoader().load("assets/vehicles/defender_110_interior.glb?v=2", (g) => resInt(g.scene), undefined, rejInt);
      });
    }
    global._defenderIntGlbPromise.then((tplScene) => {
      if (buildGen !== _buildGeneration) return;
      const intScene = tplScene.clone(true);
      intScene.position.set(0, -cgH, dZ + 0.19);
      intScene.traverse((obj) => {
        if (!obj.isMesh) return;
        obj.castShadow = false;
        obj.receiveShadow = false;
        const isFrontSeats = (obj.name || "") === "DEF_FRONT_SEATS";
        if (obj.material) {
          const m = obj.material.clone();
          m.side = THREE.FrontSide;
          m.metalness = 0.08;
          m.roughness = 0.65;
          if (isOcta && isFrontSeats) {
            m.color.setHex(0xd8a888); // Burnt Sienna / Ebony OCTA performance seat finish
          }
          if (envTex) { m.envMap = envTex; m.envMapIntensity = 0.85; }
          m.emissive = new THREE.Color(0x0f131a);
          m.emissiveIntensity = 0.45;
          obj.material = m;
          if (!interiorMats.includes(m)) interiorMats.push(m);
        }
        if (isFrontSeats) {
          obj.name = "int_seats_donor";
        }
        interiorMeshes.push(obj);
      });

      const donorSteer = intScene.getObjectByName("DEF_STEER_WHEEL");
      if (donorSteer && donorSteer.parent) {
        steerColPivot.position.set(
          donorSteer.position.x,
          donorSteer.position.y - cgH,
          donorSteer.position.z + dZ + 0.19
        );
        donorSteer.position.set(0, 0, 0);
        donorSteer.rotation.set(0, 0, 0);
        steerWheel.add(donorSteer);
      }
      interiorGroup.add(intScene);
    }).catch(() => {});

    // Realistic 3rd-person sculpted cabin seats + headrests visible through all exterior windows
    const chaseInteriorGroup = new THREE.Group();
    const chaseSeatFrontMat = defSeatMat;
    for (const sx of [-0.41, 0.41]) {
      const fBack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.50, 0.12), chaseSeatFrontMat);
      fBack.position.set(sx, 0.99 - cgH, 0.16 + dZ);
      fBack.rotation.x = 0.16;
      const fHead = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.10), chaseSeatFrontMat);
      fHead.position.set(sx, 1.32 - cgH, 0.22 + dZ);
      chaseInteriorGroup.add(fBack, fHead);
    }
    const chaseRearSeat = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.42, 0.36), chaseSeatFrontMat);
    chaseRearSeat.position.set(0, 1.02 - cgH, 0.98 + dZ);
    const chaseDashArc = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.018, 6, 18), defDashMat);
    chaseDashArc.position.set(0.41, 1.135 - cgH, -0.455 + dZ);
    chaseDashArc.rotation.x = 0.30;
    chaseInteriorGroup.add(chaseRearSeat, chaseDashArc);
    carRoot.add(chaseInteriorGroup);

    // Lightweight invisible-color real-time shadow proxy (matches Scorpio-N shadow pipeline cleanly)
    const shadowProxyGrp = new THREE.Group();
    carRoot.add(shadowProxyGrp);
    const proxyMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    const proxyHull = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.56, 4.05), proxyMat);
    proxyHull.position.set(0, 0.66 - cgH, 0.12);
    proxyHull.castShadow = true;
    const proxyCabin = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.54, 2.36), proxyMat);
    proxyCabin.position.set(0, 1.32 - cgH, 0.36);
    proxyCabin.castShadow = true;
    const proxyWheelGeo = new THREE.CylinderGeometry(0.37, 0.37, 0.24, 10);
    proxyWheelGeo.rotateZ(Math.PI / 2);
    for (const [wx, wz] of [[-0.81, -a], [0.81, -a], [-0.81, b], [0.81, b]]) {
      const pw = new THREE.Mesh(proxyWheelGeo, proxyMat);
      pw.position.set(wx, 0.41 - cgH, wz);
      pw.castShadow = true;
      shadowProxyGrp.add(pw);
    }
    shadowProxyGrp.add(proxyHull, proxyCabin);

    const parts = {
      baseWheelRadius: spec.tires.front.radiusM || 0.409,
      specWidthMm: Math.round((spec.tires.front.widthM || 0.255) * 1000),
      shellMeshes,
      glassMeshes,
      interiorMeshes,
      chaseInteriorGroup,
      shadowProxyGrp,
      wireOverlay,
      mechFrameGroup,
      headMat: headMats,
      drlMat: drlMats,
      brakeLightMat: brakeMats,
      tailLightMat: tailMats,
      reverseLightMat: revMats,
      indLeftMat: indLeftMats,
      indRightMat: indRightMats,
      steeringWheel: steerWheel,
      steeringAxis: "z",
      steeringDir: 1,
      gearStickGroup,
      cluster,
      infotainment,
      clusterPlane,
      infoPlane,
      corners,
      attachments,
      custom: {
        isDefenderDisplay: useDefDisplays,
        clusterMat,
        infoMat,
        stealthMat,
        clearGlassMat,
        tailLensMat,
        alloyRimMat,
        tireRubberMat,
        rotorSteelMat: chromeTrimMat,
        caliperRedMat,
        chromeTrimMat,
        chaseSeatMat: defSeatMat,
        interiorMats,
        envReflectiveMats: [stealthMat, roofWhiteMat, clearGlassMat, alloyRimMat, chromeTrimMat],
      },
    };

    const splitIntoQuadrants = (geo, worldMat, mat, targetBucket, isCaliper = false) => {
      const pa = geo.attributes.position, na = geo.attributes.normal, ua = geo.attributes.uv, gi = geo.index;
      if (!pa) return;
      const cnt = gi ? gi.count : pa.count;
      const buckets = { 0: [], 1: [], 2: [], 3: [], static: [] };
      const v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
      const nMat = new THREE.Matrix3().getNormalMatrix(worldMat);
      const flip = worldMat.determinant() < 0;

      for (let k = 0; k < cnt; k += 3) {
        const i0 = gi ? gi.getX(k) : k;
        const i1 = gi ? gi.getX(k + 1) : k + 1;
        const i2 = gi ? gi.getX(k + 2) : k + 2;
        v0.fromBufferAttribute(pa, i0).applyMatrix4(worldMat);
        v1.fromBufferAttribute(pa, i1).applyMatrix4(worldMat);
        v2.fromBufferAttribute(pa, i2).applyMatrix4(worldMat);
        const cx = (v0.x + v1.x + v2.x) / 3;
        const cy = (v0.y + v1.y + v2.y) / 3;
        const cz = (v0.z + v1.z + v2.z) / 3;

        let key = "static";
        if (cz < 1.92 && cy < 0.88 && Math.abs(cx) > 0.50) {
          if (cz < -0.4) key = cx < 0 ? 0 : 1;
          else if (cz > 0.4) key = cx < 0 ? 2 : 3;
        }
        buckets[key].push([i0, i1, i2]);
      }

      const cornerCenters = [
        { x: -0.838, y: 0.409, z: -1.654 },
        { x: 0.838, y: 0.409, z: -1.654 },
        { x: -0.838, y: 0.410, z: 1.360 },
        { x: 0.838, y: 0.410, z: 1.361 },
      ];

      for (const key of Object.keys(buckets)) {
        const tris = buckets[key];
        if (!tris.length) continue;
        const nv = tris.length * 3;
        const pos = new Float32Array(nv * 3);
        const norm = new Float32Array(nv * 3);
        const uv = new Float32Array(nv * 2);
        const off = key === "static" ? { x: 0, y: cgH, z: -dZ } : cornerCenters[Number(key)];
        const tv = new THREE.Vector3();
        let vo = 0;

        for (const t of tris) {
          const ord = flip ? [t[0], t[2], t[1]] : t;
          for (const vi of ord) {
            tv.fromBufferAttribute(pa, vi).applyMatrix4(worldMat);
            pos[vo * 3] = tv.x - off.x;
            pos[vo * 3 + 1] = tv.y - off.y;
            pos[vo * 3 + 2] = tv.z - off.z;
            if (na) {
              tv.fromBufferAttribute(na, vi).applyMatrix3(nMat).normalize();
              norm[vo * 3] = tv.x; norm[vo * 3 + 1] = tv.y; norm[vo * 3 + 2] = tv.z;
            }
            if (ua) { uv[vo * 2] = ua.getX(vi); uv[vo * 2 + 1] = ua.getY(vi); }
            vo++;
          }
        }
        const bg = new THREE.BufferGeometry();
        bg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        bg.setAttribute("normal", new THREE.BufferAttribute(norm, 3));
        bg.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
        const mesh = new THREE.Mesh(bg, mat);
        mesh.receiveShadow = true;
        if (key === "static") {
          carRoot.add(mesh);
          shellMeshes.push(mesh);
          if (targetBucket) targetBucket.push(mesh);
        } else {
          const c = corners[Number(key)];
          (isCaliper ? c.knuckleCamber : c.spinGroup).add(mesh);
        }
      }
    };

    if (!_defenderGlbLoadPromise) {
      _defenderGlbLoadPromise = new Promise((resolveLoad, rejectLoad) => {
        const loader = new THREE.GLTFLoader();
        setModelLoadStatus("Loading Defender 110 3D model: 0%", 2);
        loadGlbResilient(
          loader,
          "assets/vehicles/defender_110.glb",
          "Defender 110",
          23758140,
          (gltf) => {
            setModelLoadStatus(null);
            const rawScene = gltf.scene;
            rawScene.updateMatrixWorld(true);
            const boxRaw = new THREE.Box3().setFromObject(rawScene);
            const sizeRaw = new THREE.Vector3(); boxRaw.getSize(sizeRaw);
            const centerRaw = new THREE.Vector3(); boxRaw.getCenter(centerRaw);
            const scale = 5.018 / Math.max(sizeRaw.x, sizeRaw.z);

            const pivot = new THREE.Group();
            pivot.rotation.y = Math.PI;
            pivot.add(rawScene);
            rawScene.scale.setScalar(scale);
            rawScene.position.set(-centerRaw.x * scale, -boxRaw.min.y * scale, -centerRaw.z * scale);
            pivot.updateMatrixWorld(true);
            resolveLoad({ rawScene, pivot });
          },
          (err) => {
            setModelLoadStatus("Failed to load Defender 110 3D model — please refresh", 100);
            _defenderGlbLoadPromise = null;
            rejectLoad(err);
          }
        );
      });
    }

    const prom = new Promise((resolve, reject) => {
      _defenderGlbLoadPromise.then(
        ({ rawScene, pivot }) => {
          if (buildGen !== _buildGeneration) {
            resolve(parts);
            return;
          }
          // Store clean normalized copy for Workshop 3D preview!
          if (!_cachedGlbScenes.defender_110) _cachedGlbScenes.defender_110 = pivot.clone(true);
          if (_activeModelId === "defender_110") _cachedGlbScene = _cachedGlbScenes.defender_110;

          const makeLightClone = (colorHex, emissiveHex, baseInt = 0.08) => {
            const lm = new THREE.MeshStandardMaterial({
              color: colorHex,
              emissive: new THREE.Color(emissiveHex),
              emissiveIntensity: baseInt,
              roughness: 0.16,
              metalness: 0.15,
            });
            return lm;
          };
          const headMat = makeLightClone(0xeef6ff, 0xeef6ff, 0.25); headMats.push(headMat);
          const drlMat = makeLightClone(0xf8fafc, 0xf8fafc, 1.4); drlMats.push(drlMat);
          const brakeMat = makeLightClone(0xdc2626, 0xff1e1e, 0.6); brakeMats.push(brakeMat);
          const tailMat = makeLightClone(0xb91c1c, 0xff1c1c, 0.7); tailMats.push(tailMat);
          const revMat = makeLightClone(0xe2e8f0, 0xffffff, 0.05); revMats.push(revMat);

          rawScene.traverse((obj) => {
            if (!obj.isMesh || !obj.geometry || !obj.material) return;
            const mName = (obj.material.name || "").replace("2021_Land_Rover_Defender_110_Land_Rover_Defender_110_", "");

            if (mName === "2020tire_mat1") {
              splitIntoQuadrants(obj.geometry, obj.matrixWorld, tireRubberMat, null, false);
              return;
            }
            if (mName === "2020rims_bump" || mName === "2020chrome_wheel_logo") {
              splitIntoQuadrants(obj.geometry, obj.matrixWorld, alloyRimMat, null, false);
              return;
            }
            if (mName === "2020silver_d") {
              splitIntoQuadrants(obj.geometry, obj.matrixWorld, rimPocketMat, null, false);
              return;
            }
            if (mName === "2020brakes1") {
              splitIntoQuadrants(obj.geometry, obj.matrixWorld, caliperRedMat, null, true);
              return;
            }

            const cloned = new THREE.Mesh(obj.geometry, obj.material);
            cloned.applyMatrix4(obj.matrixWorld);
            cloned.position.y -= cgH;
            cloned.position.z += dZ;
            cloned.castShadow = false;
            cloned.receiveShadow = true;

            if (mName === "2020body_1") {
              cloned.material = stealthMat;
            } else if (mName === "2020body_2") {
              cloned.material = roofWhiteMat;
            } else if (mName === "2020black_matt" || mName === "2020black") {
              cloned.material = claddingMat;
            } else if (mName === "2020black_shiny") {
              cloned.material = glossTrimMat;
            } else if (mName === "2020chrome" || mName === "2020chrome_bump" || mName === "2020silver") {
              cloned.material = chromeTrimMat;
            } else if (mName === "2020glass" || mName === "2020d_glass") {
              if (isNonWindowGlassTarget(obj, obj.name, mName)) {
                const lm = obj.material.clone(); lm.transparent = true; lm.depthWrite = false; cloned.material = lm;
                carRoot.add(cloned);
                return;
              }
              cloned.material = clearGlassMat;
              cloned.userData.baseGlassOpacity = clearGlassMat.opacity;
              glassMeshes.push(cloned);
              carRoot.add(cloned);
              return;
            } else if (mName === "2020r_glass" || mName === "2020red" || mName === "2020red_bump") {
              cloned.material = mName === "2020red_bump" ? brakeMat : tailMat;
            } else if (mName === "2020glass_bump") {
              cloned.material = drlMat;
            } else if (mName === "2020r_glass_bump") {
              cloned.material = revMat;
            } else if (mName === "2020interior") {
              cloned.material = defTrimMat;
            }

            carRoot.add(cloned);
            shellMeshes.push(cloned);
          });

          if (typeof onReady === "function") onReady(parts);
          resolve(parts);
        },
        (err) => {
          console.error("Failed to load defender_110.glb:", err);
          reject(err);
        }
      );
    });
    _readyPromise = prom;
    _readyPromises.defender_110 = prom;
    return parts;
  }

  /**
   * Builds the Toyota Fortuner 2021 (AN160) 3D Vehicle from the optimized GLB asset,
   * preserving the full interior, RHD steering wheel, 4 rotating/steering wheels, and lighting.
   */
  function buildFortunerModel(carRoot, spec, assets, onReady) {
    const buildGen = _buildGeneration;
    const L = spec.chassis.wheelbase;
    const wf = spec.chassis.frontWeightBias;
    const a = L * (1 - wf);
    const b = L * wf;
    const cgH = spec.chassis.cgHeight;
    const len = spec.style.length;

    const shellMeshes = [];
    const glassMeshes = [];
    const interiorMeshes = [];
    const headMats = [];
    const drlMats = [];
    const brakeMats = [];
    const tailMats = [];
    const revMats = [];
    const indLeftMats = [];
    const indRightMats = [];

    const corners = [0, 1, 2, 3].map(() => ({
      hubGroup: new THREE.Group(),
      knuckleYaw: new THREE.Group(),
      knuckleCamber: new THREE.Group(),
      spinGroup: new THREE.Group(),
      rotorMat: new THREE.MeshStandardMaterial({ color: 0x565e69 }),
    }));
    const tf = spec.chassis.trackFront * 0.5;
    const tr = spec.chassis.trackRear * 0.5;
    const cornerPos = [
      { x: -tf, y: spec.tires.front.radiusM - cgH, z: -a },
      { x: tf, y: spec.tires.front.radiusM - cgH, z: -a },
      { x: -tr, y: spec.tires.rear.radiusM - cgH, z: b },
      { x: tr, y: spec.tires.rear.radiusM - cgH, z: b },
    ];
    for (let i = 0; i < 4; i++) {
      corners[i].hubGroup.position.set(cornerPos[i].x, cornerPos[i].y, cornerPos[i].z);
      corners[i].hubGroup.add(corners[i].knuckleYaw);
      corners[i].knuckleYaw.add(corners[i].knuckleCamber);
      corners[i].knuckleCamber.add(corners[i].spinGroup);
      carRoot.add(corners[i].hubGroup);
    }

    const attachments = createAttachmentGroup(cgH);
    carRoot.add(attachments.group);

    // Lightweight invisible-color real-time shadow proxy (inset cleanly inside body so it never self-shadows doors)
    const shadowProxyGrp = new THREE.Group();
    const shadowProxyMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    const proxyHull = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.58, len * 0.82), shadowProxyMat);
    proxyHull.position.set(0, 0.76 - cgH, 0.06);
    proxyHull.castShadow = true;
    const proxyCabin = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.54, len * 0.48), shadowProxyMat);
    proxyCabin.position.set(0, 1.38 - cgH, 0.40);
    proxyCabin.castShadow = true;
    shadowProxyGrp.add(proxyHull, proxyCabin);
    carRoot.add(shadowProxyGrp);

    const aoShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.38, len + 0.55),
      new THREE.MeshBasicMaterial({ map: assets && assets.aoBlobTex ? assets.aoBlobTex : null, transparent: true, opacity: 0.78, depthWrite: false })
    );
    aoShadow.rotation.x = -Math.PI / 2;
    aoShadow.position.set(0, 0.025 - cgH, 0.05);
    aoShadow.visible = false;
    carRoot.add(aoShadow);

    const mechFrameGroup = new THREE.Group();
    mechFrameGroup.visible = false;
    carRoot.add(mechFrameGroup);

    const wireOverlay = new THREE.Group();
    wireOverlay.visible = false;
    carRoot.add(wireOverlay);

    const useFortDisplays = !!ApexSim.FortunerDisplays;
    const cluster = useFortDisplays ? ApexSim.FortunerDisplays.createMidDisplay() : createClusterCanvas();
    const infotainment = useFortDisplays ? ApexSim.FortunerDisplays.createInfotainmentDisplay() : createInfotainmentCanvas();

    const parts = {
      corners,
      baseWheelRadius: 0.385,
      specWidthMm: Math.round((spec.tires.front.widthM || 0.265) * 1000),
      shellMeshes,
      glassMeshes,
      interiorMeshes,
      shadowProxyGrp,
      aoShadow,
      mechFrameGroup,
      wireOverlay,
      attachments,
      headMats,
      drlMats,
      brakeMats,
      tailMats,
      revMats,
      indLeftMats,
      indRightMats,
      steeringWheel: null,
      steeringAxis: "z",
      steeringDir: -1,
      gearStickGroup: new THREE.Group(),
      cluster,
      infotainment,
      clusterPlane: null,
      infoPlane: null,
      forceVectorArrows: null,
      custom: {},
    };

    const loader = new THREE.GLTFLoader();
    setModelLoadStatus("Loading Toyota Fortuner 2021 3D model: 0%", 2);
    _readyPromise = new Promise((resolve, reject) => {
      loadGlbResilient(
        loader,
        "assets/vehicles/toyota_fortuner_2021.glb",
        "Toyota Fortuner 2021",
        42570000,
        (gltf) => {
          setModelLoadStatus(null);
          if (buildGen !== _buildGeneration) {
            resolve(parts);
            return;
          }
          const rawScene = gltf.scene;
          rawScene.updateMatrixWorld(true);

          // Align nose to -Z using WHEEL_LF vs WHEEL_LR
          const wLF = rawScene.getObjectByName("WHEEL_LF");
          const wRF = rawScene.getObjectByName("WHEEL_RF");
          const wLR = rawScene.getObjectByName("WHEEL_LR");
          const wRR = rawScene.getObjectByName("WHEEL_RR");
          const pLF = new THREE.Vector3(), pRF = new THREE.Vector3(), pLR = new THREE.Vector3();
          if (wLF) wLF.getWorldPosition(pLF);
          if (wLR) wLR.getWorldPosition(pLR);
          let rotY = 0;
          if (wLF && wLR) {
            const dx = pLF.x - pLR.x;
            const dz = pLF.z - pLR.z;
            rotY = Math.PI - Math.atan2(dx, dz);
          }

          const rotWrap = new THREE.Group();
          rotWrap.rotation.y = rotY;
          rotWrap.add(rawScene);
          rotWrap.updateMatrixWorld(true);

          const boxRaw = new THREE.Box3().setFromObject(rotWrap);
          const sizeRaw = new THREE.Vector3(); boxRaw.getSize(sizeRaw);
          // Match Scorpio-N visible roof height (1.8422 m) uniformly without body distortion
          const scale = 1.8422 / Math.max(0.1, sizeRaw.y);
          rotWrap.scale.setScalar(scale);
          rotWrap.updateMatrixWorld(true);

          const boxScaled = new THREE.Box3().setFromObject(rotWrap);
          if (wLF) wLF.getWorldPosition(pLF);
          if (wRF) wRF.getWorldPosition(pRF);
          const centerX = (wLF && wRF) ? (pLF.x + pRF.x) * 0.5 : (boxScaled.min.x + boxScaled.max.x) * 0.5;
          const fAxleZ = wLF ? pLF.z : (boxScaled.min.z + 0.9);
          const dZ = -a - fAxleZ;

          const pivot = new THREE.Group();
          pivot.add(rotWrap);
          pivot.position.set(-centerX, -boxScaled.min.y - cgH, dZ);
          carRoot.add(pivot);
          carRoot.updateMatrixWorld(true);

          const envTex = assets && assets.envTex ? assets.envTex : null;
          const stealthMat = new THREE.MeshPhysicalMaterial({
            color: new THREE.Color("#12151c"),
            metalness: 0.62,
            roughness: 0.18,
            clearcoat: 0.92,
            clearcoatRoughness: 0.09,
            envMap: envTex,
            envMapIntensity: 1.25,
            side: THREE.FrontSide,
          });
          const clearGlassMat = new THREE.MeshPhysicalMaterial({
            color: new THREE.Color(0x0f1a24),
            transparent: true,
            opacity: 0.34,
            metalness: 0.08,
            roughness: 0.06,
            clearcoat: 1.0,
            envMap: envTex,
            envMapIntensity: 1.35,
            depthWrite: false,
            side: THREE.FrontSide,
          });
          const chromeMat = new THREE.MeshStandardMaterial({
            color: 0xe2e8f0,
            metalness: 0.78,
            roughness: 0.18,
            envMap: envTex,
            envMapIntensity: 1.45,
            side: THREE.FrontSide,
          });
          const trimDarkMat = new THREE.MeshStandardMaterial({
            color: 0x1e242e,
            metalness: 0.25,
            roughness: 0.48,
            envMap: envTex,
            envMapIntensity: 0.85,
            side: THREE.FrontSide,
          });
          const interiorMats = [];
          parts.custom = { stealthMat, clearGlassMat, envReflectiveMats: [stealthMat, clearGlassMat, chromeMat, trimDarkMat], interiorMats };

          const makeLightClone = (mat, hex) => {
            const cm = mat.clone();
            cm.emissive = new THREE.Color(hex);
            cm.emissiveIntensity = 0;
            cm.side = THREE.FrontSide;
            return cm;
          };

          // Material mapping, exterior/interior classification & draw-call merge buckets
          const interiorRegex = /(_int\b|\bin_|interior|seat|leather|steer|arrow|panel_console|console|floor|column|stitch|plastic_egg|plastic_1|decal_int|acnt_int|seatbelt|pedals|roof|knobs|mirror|fl_door|rf_door|rl_door|rr_door|dash)/i;
          const staticBuckets = new Map();

          rawScene.traverse((obj) => {
            if (!obj.isMesh || !obj.material) return;
            const nm = obj.name || "";
            const mName = (obj.material.name || "").toLowerCase();
            const oName = (obj.name || "").toLowerCase();
            if (mName === "v10_symbols" || oName === "geometrynode_451" || oName === "geometrynode_667") {
              obj.visible = false;
              return;
            }
            obj.castShadow = false;
            obj.receiveShadow = false;

            let isDynamicLight = false;
            if (mName === "carpaint") {
              obj.material = stealthMat;
            } else if (mName === "windows_glass" || mName === "glass_decal") {
              obj.material = clearGlassMat;
              obj.userData.baseGlassOpacity = clearGlassMat.opacity;
              glassMeshes.push(obj);
              return;
            } else if (mName === "chrome" || mName === "chrome_only" || mName === "chrome_int") {
              obj.material = chromeMat;
            } else if (mName === "black" || mName === "black_matt" || mName === "material_4" || mName === "material_28") {
              obj.material = trimDarkMat;
            } else if (mName === "r_tailight" || mName === "r_glass") {
              isDynamicLight = true;
              const lm = makeLightClone(obj.material, 0xff1c1c);
              obj.material = lm;
              tailMats.push(lm);
              brakeMats.push(lm);
            } else if (mName === "ind_tailighjt" || mName === "indicator_signal") {
              isDynamicLight = true;
              const lm = makeLightClone(obj.material, 0xf59e0b);
              obj.material = lm;
              if (nm.includes("_L_")) indLeftMats.push(lm);
              else if (nm.includes("_R_")) indRightMats.push(lm);
            } else if (nm.toLowerCase().includes("headlight")) {
              isDynamicLight = true;
              const lm = makeLightClone(obj.material, 0xeef6ff);
              obj.material = lm;
              headMats.push(lm);
            } else {
              obj.material.side = THREE.FrontSide;
              if (obj.material.color && obj.material.color.r < 0.04 && obj.material.color.g < 0.04 && obj.material.color.b < 0.04) {
                obj.material.color.setHex(0x232934);
              }
              if (envTex && obj.material.metalness > 0.25) {
                obj.material.envMap = envTex;
                obj.material.envMapIntensity = 1.0;
              }
            }

            let isWheelChild = false;
            let isSteerChild = false;
            let isNeedleChild = false;
            for (let anc = obj; anc; anc = anc.parent) {
              const an = anc.name || "";
              if (an.startsWith("WHEEL_")) { isWheelChild = true; break; }
              if (an === "STEER_HR") { isSteerChild = true; break; }
              if (an === "ARROW_RPM" || an === "ARROW_SPEED") { isNeedleChild = true; break; }
            }
            const isInt = !isWheelChild && mName !== "carpaint" && (isSteerChild || isNeedleChild || interiorRegex.test(nm) || interiorRegex.test(mName));
            if (isInt) {
              interiorMeshes.push(obj);
              if (!interiorMats.includes(obj.material)) interiorMats.push(obj.material);
            } else if (!isWheelChild && !isDynamicLight && mName !== "carpaint") {
              let bList = staticBuckets.get(obj.material);
              if (!bList) { bList = []; staticBuckets.set(obj.material, bList); }
              bList.push(obj);
            } else {
              shellMeshes.push(obj);
            }
          });

          // Merge static exterior meshes sharing identical material into minimal draw calls for Intel UHD 60 FPS
          carRoot.updateMatrixWorld(true);
          const invCarRoot = new THREE.Matrix4().copy(carRoot.matrixWorld).invert();
          const relM = new THREE.Matrix4(), nMatM = new THREE.Matrix3(), tv = new THREE.Vector3();
          for (const [mat, list] of staticBuckets.entries()) {
            if (list.length < 2) {
              if (list[0]) shellMeshes.push(list[0]);
              continue;
            }
            let totV = 0, totI = 0, hasUv = true;
            for (const m of list) {
              const g = m.geometry;
              if (!g || !g.attributes || !g.attributes.position) continue;
              if (!g.attributes.uv) hasUv = false;
              totV += g.attributes.position.count;
              totI += g.index ? g.index.count : g.attributes.position.count;
            }
            if (totV === 0) continue;
            const pos = new Float32Array(totV * 3);
            const norm = new Float32Array(totV * 3);
            const uv = hasUv ? new Float32Array(totV * 2) : null;
            const idx = new (totV > 65535 ? Uint32Array : Uint16Array)(totI);
            let vo = 0, io = 0;
            for (const m of list) {
              const g = m.geometry;
              if (!g || !g.attributes || !g.attributes.position) continue;
              relM.multiplyMatrices(invCarRoot, m.matrixWorld);
              nMatM.getNormalMatrix(relM);
              const flip = relM.determinant() < 0;
              const pa = g.attributes.position, na = g.attributes.normal, ua = g.attributes.uv, gi = g.index;
              for (let v = 0; v < pa.count; v++) {
                tv.fromBufferAttribute(pa, v).applyMatrix4(relM);
                pos[(vo + v) * 3] = tv.x; pos[(vo + v) * 3 + 1] = tv.y; pos[(vo + v) * 3 + 2] = tv.z;
                if (na) {
                  tv.fromBufferAttribute(na, v).applyMatrix3(nMatM).normalize();
                  norm[(vo + v) * 3] = tv.x; norm[(vo + v) * 3 + 1] = tv.y; norm[(vo + v) * 3 + 2] = tv.z;
                }
                if (uv && ua) { uv[(vo + v) * 2] = ua.getX(v); uv[(vo + v) * 2 + 1] = ua.getY(v); }
              }
              const cnt = gi ? gi.count : pa.count;
              for (let k = 0; k < cnt; k += 3) {
                const a0 = gi ? gi.getX(k) : k;
                const a1 = gi ? gi.getX(k + 1) : k + 1;
                const a2 = gi ? gi.getX(k + 2) : k + 2;
                idx[io++] = vo + a0;
                idx[io++] = vo + (flip ? a2 : a1);
                idx[io++] = vo + (flip ? a1 : a2);
              }
              vo += pa.count;
              if (m.parent) m.parent.remove(m);
            }
            const mg = new THREE.BufferGeometry();
            mg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
            mg.setAttribute("normal", new THREE.BufferAttribute(norm, 3));
            if (uv) mg.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
            mg.setIndex(new THREE.BufferAttribute(idx, 1));
            const mm = new THREE.Mesh(mg, mat);
            mm.castShadow = false;
            mm.receiveShadow = false;
            carRoot.add(mm);
            shellMeshes.push(mm);
          }

          // Detach all 4 named wheels into physics corners centered on true tire Box3 center
          const wheelDefs = [
            { idx: 0, name: "WHEEL_LF" },
            { idx: 1, name: "WHEEL_RF" },
            { idx: 2, name: "WHEEL_LR" },
            { idx: 3, name: "WHEEL_RR" },
          ];
          carRoot.updateMatrixWorld(true);
          for (const wd of wheelDefs) {
            const wNode = rawScene.getObjectByName(wd.name);
            if (!wNode) continue;
            const c = corners[wd.idx];
            const wQuat = new THREE.Quaternion();
            const wScale = new THREE.Vector3();
            wNode.getWorldQuaternion(wQuat);
            wNode.getWorldScale(wScale);

            const mount = new THREE.Group();
            mount.quaternion.copy(wQuat);
            mount.scale.copy(wScale);
            c.spinGroup.add(mount);

            const caliperMount = new THREE.Group();
            caliperMount.quaternion.copy(wQuat);
            caliperMount.scale.copy(wScale);
            c.knuckleCamber.add(caliperMount);

            const chList = wNode.children.slice();
            for (const ch of chList) mount.add(ch);
            if (wNode.parent) wNode.parent.remove(wNode);

            // Center wheel geometry at (0,0,0) of spinGroup so it never wobbles
            c.spinGroup.updateMatrixWorld(true);
            const mBox = new THREE.Box3().setFromObject(mount);
            const mCenterW = mBox.getCenter(new THREE.Vector3());
            const spinPosW = c.spinGroup.getWorldPosition(new THREE.Vector3());
            const offL = c.spinGroup.worldToLocal(spinPosW.clone()).sub(c.spinGroup.worldToLocal(mCenterW.clone()));
            mount.position.add(offL);
            caliperMount.position.copy(mount.position);

            // Keep inner brake caliper clips stationary on knuckleCamber
            const toCaliper = [];
            mount.traverse((sub) => {
              if (sub.isMesh && (sub.name || "").includes("Material #4")) toCaliper.push(sub);
            });
            for (const cal of toCaliper) {
              cal.updateMatrixWorld(true);
              caliperMount.attach(cal);
            }
          }

          // Wire RHD steering wheel (STEER_HR) aligned to its tilted 23.7-deg shaft axis
          const steerNode = rawScene.getObjectByName("STEER_HR");
          if (steerNode && steerNode.parent) {
            const sParent = steerNode.parent;
            // Keep static steering column on sParent so only the steering wheel turns
            const colMeshes = [];
            steerNode.traverse((sub) => {
              if (sub.isMesh && (sub.name || "").toLowerCase().includes("steering_column")) colMeshes.push(sub);
            });
            for (const cm of colMeshes) {
              cm.updateMatrixWorld(true);
              sParent.attach(cm);
            }

            steerNode.updateMatrixWorld(true);
            const sBox = new THREE.Box3().setFromObject(steerNode);
            const sCenterW = sBox.getCenter(new THREE.Vector3());
            const sQuatW = steerNode.getWorldQuaternion(new THREE.Quaternion());
            const sParentQuatW = sParent.getWorldQuaternion(new THREE.Quaternion());

            const steerPivot = new THREE.Group();
            steerPivot.position.copy(sParent.worldToLocal(sCenterW.clone()));
            steerPivot.quaternion.copy(sParentQuatW.invert().multiply(sQuatW));
            sParent.add(steerPivot);
            steerPivot.attach(steerNode);
            parts.steeringWheel = steerPivot;
            parts.steeringAxis = "z";
            parts.steeringDir = -1;
          }

          // Wire original 3D Fortuner speedometer (ARROW_SPEED) and tachometer (ARROW_RPM) needles
          // Use each ARROW_* node's own origin (exact dial center) + the dial plane normal (rotation.z)
          const makeFortunerNeedlePivot = (arrowName) => {
            const arrow = rawScene.getObjectByName(arrowName);
            if (!arrow || !arrow.parent) return null;
            const nParent = arrow.parent;
            nParent.updateMatrixWorld(true);
            const aPosW = arrow.getWorldPosition(new THREE.Vector3());
            const carQuatW = carRoot.getWorldQuaternion(new THREE.Quaternion());
            const pQuatW = nParent.getWorldQuaternion(new THREE.Quaternion());
            const nWorld = new THREE.Vector3(0, 0.3513, 0.9312).normalize().applyQuaternion(carQuatW);
            const nLocal = nWorld.clone().applyQuaternion(pQuatW.clone().invert()).normalize();
            const piv = new THREE.Group();
            piv.position.copy(nParent.worldToLocal(aPosW.clone()));
            piv.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), nLocal);
            nParent.add(piv);
            piv.attach(arrow);
            return piv;
          };
          const fortunerRpmPivot = makeFortunerNeedlePivot("ARROW_RPM");
          const fortunerSpeedPivot = makeFortunerNeedlePivot("ARROW_SPEED");
          if (fortunerRpmPivot || fortunerSpeedPivot) {
            parts.custom.fortunerNeedles = {
              rpmPivot: fortunerRpmPivot,
              speedPivot: fortunerSpeedPivot,
              rpmSmooth: 0,
              spdSmooth: 0,
            };
          }

          // Central TFT MID (between analogue gauges) + 8-inch Infotainment touchscreen aligned to rawScene housings
          const midNrm = new THREE.Vector3(-0.0383, 0.3513, -0.9312).normalize();
          const midMat = new THREE.MeshStandardMaterial({
            map: cluster.tex,
            emissive: 0xffffff,
            emissiveMap: cluster.tex,
            emissiveIntensity: 0.92,
            roughness: 0.16,
            metalness: 0.04,
          });
          const midPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.048, 0.080), midMat);
          midPlane.position.set(-0.3674, 1.1892, 0.4917).addScaledVector(midNrm, 0.004);
          midPlane.up.set(0, 1, 0);
          midPlane.lookAt(midPlane.position.clone().add(midNrm));
          midPlane.visible = false;
          rawScene.add(midPlane);
          parts.clusterPlane = midPlane;

          const infoNrm = new THREE.Vector3(0.0, 0.326, -0.945).normalize();
          const infoMat = new THREE.MeshStandardMaterial({
            map: infotainment.tex,
            emissive: 0xffffff,
            emissiveMap: infotainment.tex,
            emissiveIntensity: 0.92,
            roughness: 0.15,
            metalness: 0.05,
          });
          const infoPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.182, 0.122), infoMat);
          infoPlane.position.set(0.0196, 1.178, 0.328).addScaledVector(infoNrm, 0.005);
          infoPlane.up.set(0, 1, 0);
          infoPlane.lookAt(infoPlane.position.clone().add(infoNrm));
          infoPlane.visible = false;
          rawScene.add(infoPlane);
          parts.infoPlane = infoPlane;
          parts.custom.isFortunerDisplay = useFortDisplays;
          parts.custom.clusterMat = midMat;
          parts.custom.infoMat = infoMat;

          if (typeof onReady === "function") onReady(parts);
          resolve(parts);
        },
        (err) => {
          setModelLoadStatus("Failed to load Toyota Fortuner 2021 — please refresh", 100);
          console.error("Failed to load toyota_fortuner_2021.glb:", err);
          reject(err);
        }
      );
    });
    _readyPromises.fortuner_2021 = _readyPromise;
    return parts;
  }

  /**
   * Builds a shared, lightweight RHD Indian SUV cockpit (dashboard, firewall, digital cluster,
   * center infotainment screen, chrome AC vents, grab handle, and optional 3-spoke steering wheel)
   * added to `interiorMeshes` so it only renders in cockpit/close views.
   */
  function buildModernIndianCockpit(carRoot, parts, interiorMeshes, cfg) {
    const grp = new THREE.Group();
    const dashMat = new THREE.MeshStandardMaterial({ color: cfg.dashColor || 0x1b1e24, roughness: 0.72, metalness: 0.08 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x262b34, roughness: 0.55, metalness: 0.18 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.22, metalness: 0.82 });

    const addBox = (w, h, d, x, y, z, mat) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      grp.add(m);
      interiorMeshes.push(m);
      return m;
    };

    const dZ = cfg.dashZ;
    const dY = cfg.dashY;
    const drvX = cfg.driverX;

    // Main dashboard body + lower firewall + center console tunnel (-Z = front, +Z = rear)
    addBox(1.96, 0.28, 0.44, 0, dY - 0.02, dZ - 0.12, dashMat);
    addBox(2.05, 1.00, 0.12, 0, dY - 0.44, dZ - 0.28, dashMat);
    addBox(1.96, 0.06, 1.00, 0, dY - 0.86, dZ + 0.15, dashMat);
    addBox(0.28, 0.28, 0.68, 0, dY - 0.34, dZ + 0.18, trimMat);
    // Cluster binnacle hood
    addBox(0.42, 0.14, 0.20, drvX, dY + 0.10, dZ - 0.02, dashMat);
    // Passenger grab handle (signature Thar ROXX / Bolero SUV bar)
    addBox(0.36, 0.028, 0.032, -drvX * 0.95, dY + 0.01, dZ + 0.13, chromeMat);
    addBox(0.03, 0.03, 0.06, -drvX * 0.95 - 0.16, dY + 0.01, dZ + 0.10, trimMat);
    addBox(0.03, 0.03, 0.06, -drvX * 0.95 + 0.16, dY + 0.01, dZ + 0.10, trimMat);

    // 4 Circular chrome-ringed AC vents
    const ventGeo = new THREE.CylinderGeometry(0.042, 0.042, 0.025, 16);
    const ventInnerGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.028, 16);
    for (const vx of [-0.56, -0.15, 0.15, 0.58]) {
      const vr = new THREE.Mesh(ventGeo, chromeMat);
      vr.rotation.x = Math.PI / 2;
      vr.position.set(vx, dY - 0.01, dZ + 0.11);
      grp.add(vr);
      interiorMeshes.push(vr);
      const vi = new THREE.Mesh(ventInnerGeo, dashMat);
      vi.rotation.x = Math.PI / 2;
      vi.position.set(vx, dY - 0.01, dZ + 0.112);
      grp.add(vi);
      interiorMeshes.push(vi);
    }

    // Digital Instrument Cluster Canvas
    const cCvs = document.createElement("canvas");
    cCvs.width = 512; cCvs.height = 220;
    const cCtx = cCvs.getContext("2d");
    cCtx.fillStyle = "#090d14";
    cCtx.fillRect(0, 0, 512, 220);
    cCtx.strokeStyle = "#38bdf8"; cCtx.lineWidth = 4;
    cCtx.beginPath(); cCtx.arc(125, 118, 76, 0.75 * Math.PI, 2.25 * Math.PI); cCtx.stroke();
    cCtx.strokeStyle = "#f97316";
    cCtx.beginPath(); cCtx.arc(387, 118, 76, 0.75 * Math.PI, 2.25 * Math.PI); cCtx.stroke();
    cCtx.fillStyle = "#f8fafc"; cCtx.font = "bold 42px sans-serif"; cCtx.textAlign = "center";
    cCtx.fillText("0", 125, 130); cCtx.fillText("0.8", 387, 130);
    cCtx.fillStyle = "#94a3b8"; cCtx.font = "18px sans-serif";
    cCtx.fillText("KM/H", 125, 158); cCtx.fillText("x1000 RPM", 387, 158);
    cCtx.fillStyle = "#38bdf8"; cCtx.font = "bold 24px sans-serif";
    cCtx.fillText(cfg.clusterTitle || "MAHINDRA", 256, 70);
    cCtx.fillStyle = "#22c55e"; cCtx.font = "bold 32px sans-serif";
    cCtx.fillText("D1", 256, 128);
    cCtx.fillStyle = "#cbd5e1"; cCtx.font = "16px sans-serif";
    cCtx.fillText("FUEL 100%   TEMP 88C", 256, 178);
    const cTex = new THREE.CanvasTexture(cCvs);
    const clusterMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.32, 0.135),
      new THREE.MeshBasicMaterial({ map: cTex })
    );
    clusterMesh.position.set(drvX, dY + 0.085, dZ + 0.085);
    grp.add(clusterMesh);
    interiorMeshes.push(clusterMesh);

    // Center Infotainment Touchscreen Canvas
    const iCvs = document.createElement("canvas");
    iCvs.width = 512; iCvs.height = 256;
    const iCtx = iCvs.getContext("2d");
    iCtx.fillStyle = "#0b1220";
    iCtx.fillRect(0, 0, 512, 256);
    iCtx.fillStyle = "#1e293b";
    iCtx.fillRect(14, 14, 484, 44);
    iCtx.fillStyle = "#f8fafc"; iCtx.font = "bold 22px sans-serif"; iCtx.textAlign = "left";
    iCtx.fillText(cfg.infoTitle || "ADRENOX INFOTAINMENT", 28, 43);
    iCtx.fillStyle = "#38bdf8"; iCtx.font = "bold 20px sans-serif"; iCtx.textAlign = "right";
    iCtx.fillText("4G · BT", 482, 43);
    iCtx.fillStyle = "#162032";
    iCtx.fillRect(18, 74, 228, 162);
    iCtx.fillRect(262, 74, 232, 162);
    iCtx.fillStyle = "#f59e0b"; iCtx.font = "bold 20px sans-serif"; iCtx.textAlign = "left";
    iCtx.fillText("NAVIGATION", 34, 108);
    iCtx.fillStyle = "#cbd5e1"; iCtx.font = "18px sans-serif";
    iCtx.fillText("BHARAT EXPRESSWAY", 34, 144);
    iCtx.fillText("SPEED LIMIT 120", 34, 174);
    iCtx.fillStyle = "#22c55e"; iCtx.font = "bold 20px sans-serif";
    iCtx.fillText("VEHICLE TELEMETRY", 278, 108);
    iCtx.fillStyle = "#cbd5e1"; iCtx.font = "18px sans-serif";
    iCtx.fillText("DRIVE: NORMAL", 278, 144);
    iCtx.fillText("TYRES: 32 PSI", 278, 174);
    const iTex = new THREE.CanvasTexture(iCvs);
    addBox(0.28, 0.155, 0.024, 0, dY + 0.075, dZ + 0.105, dashMat);
    const infoMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.26, 0.138),
      new THREE.MeshBasicMaterial({ map: iTex })
    );
    infoMesh.position.set(0, dY + 0.075, dZ + 0.119);
    grp.add(infoMesh);
    interiorMeshes.push(infoMesh);

    // Optional 3-spoke steering wheel (for vehicles lacking an interior steering mesh like Thar ROXX)
    if (cfg.buildSteeringWheel) {
      const colMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.20, 12), dashMat);
      colMesh.rotation.x = Math.PI / 2 + 0.34;
      colMesh.position.set(drvX, dY + 0.01, dZ + 0.14);
      grp.add(colMesh);
      interiorMeshes.push(colMesh);

      const swPivot = new THREE.Group();
      swPivot.position.set(drvX, dY + 0.03, dZ + 0.24);
      swPivot.rotation.x = 0.34;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.019, 12, 28), dashMat);
      swPivot.add(rim);
      interiorMeshes.push(rim);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.058, 0.032, 16), trimMat);
      hub.rotation.x = Math.PI / 2;
      swPivot.add(hub);
      interiorMeshes.push(hub);
      const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.036, 12), chromeMat);
      badge.rotation.x = Math.PI / 2;
      swPivot.add(badge);
      interiorMeshes.push(badge);
      for (const [sx, sy, rot] of [[-0.095, 0, 0], [0.095, 0, 0], [0, -0.095, Math.PI / 2]]) {
        const sp = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.028, 0.018), trimMat);
        sp.position.set(sx, sy, 0);
        sp.rotation.z = rot;
        swPivot.add(sp);
        interiorMeshes.push(sp);
      }
      grp.add(swPivot);
      parts.steeringWheel = swPivot;
      parts.steeringAxis = "z";
      parts.steeringDir = -1;
    }

    carRoot.add(grp);
    return grp;
  }

  function buildBoleroModel(carRoot, spec, assets, onReady) {
    const buildGen = _buildGeneration;
    const cgH = spec.chassis ? spec.chassis.cgHeight : 0.72;
    const wb = spec.chassis ? spec.chassis.wheelbase : 2.68;
    const fBias = spec.chassis ? spec.chassis.frontWeightBias : 0.53;
    const a = wb * (1 - fBias);
    const b = wb * fBias;

    const corners = [0, 1, 2, 3].map(() => ({
      hubGroup: new THREE.Group(),
      knuckleYaw: new THREE.Group(),
      knuckleCamber: new THREE.Group(),
      spinGroup: new THREE.Group(),
      rotorMat: new THREE.MeshStandardMaterial({ color: 0x565e69 }),
    }));
    const tf = (spec.chassis ? spec.chassis.trackFront : 1.485) * 0.5;
    const tr = (spec.chassis ? spec.chassis.trackRear : 1.485) * 0.5;
    const fRad = spec.tires ? spec.tires.front.radiusM : 0.352;
    const rRad = spec.tires ? spec.tires.rear.radiusM : 0.352;
    const cornerPos = [
      { x: -tf, y: fRad - cgH, z: -a },
      { x: tf, y: fRad - cgH, z: -a },
      { x: -tr, y: rRad - cgH, z: b },
      { x: tr, y: rRad - cgH, z: b },
    ];
    for (let i = 0; i < 4; i++) {
      corners[i].hubGroup.position.set(cornerPos[i].x, cornerPos[i].y, cornerPos[i].z);
      corners[i].hubGroup.add(corners[i].knuckleYaw);
      corners[i].knuckleYaw.add(corners[i].knuckleCamber);
      corners[i].knuckleCamber.add(corners[i].spinGroup);
      carRoot.add(corners[i].hubGroup);
    }
    const mechFrameGroup = new THREE.Group();
    mechFrameGroup.visible = false;
    carRoot.add(mechFrameGroup);

    const headMats = [];
    const drlMats = [];
    const brakeMats = [];
    const tailMats = [];
    const reverseMats = [];
    const indLeftMats = [];
    const indRightMats = [];
    const shellMeshes = [];
    const interiorMeshes = [];
    const glassMeshes = [];

    const cluster = createClusterCanvas();
    const infotainment = createInfotainmentCanvas();
    const attachments = createAttachmentGroup(cgH);
    carRoot.add(attachments.group);

    const aoShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(spec.style.width * 1.15, spec.style.length * 1.1),
      new THREE.MeshBasicMaterial({ map: assets ? assets.aoBlobTex : null, transparent: true, opacity: 0.78, depthWrite: false })
    );
    aoShadow.rotation.x = -Math.PI / 2;
    aoShadow.position.y = -cgH + 0.015;
    aoShadow.visible = false;
    carRoot.add(aoShadow);

    const parts = {
      corners,
      mechFrameGroup,
      aoShadow,
      attachments,
      shellMeshes,
      glassMeshes,
      interiorMeshes,
      wireOverlay: null,
      bodyPaintMat: null,
      accentTrimMat: null,
      headMat: headMats,
      drlMat: drlMats,
      brakeLightMat: brakeMats,
      tailLightMat: tailMats,
      reverseLightMat: reverseMats,
      indLeftMat: indLeftMats,
      indRightMat: indRightMats,
      steeringWheel: null,
      steeringAxis: "z",
      steeringDir: -1,
      gearStickGroup: new THREE.Group(),
      cluster,
      infotainment,
      clusterPlane: null,
      infoPlane: null,
      forceVectorArrows: null,
      custom: {},
    };

    const splitMeshByCarX = (srcMesh, invCar, keepPositive) => {
      srcMesh.updateMatrixWorld(true);
      const g = srcMesh.geometry;
      if (!g || !g.attributes.position) return null;
      const pos = g.attributes.position;
      const norm = g.attributes.normal;
      const uv = g.attributes.uv;
      const idxAttr = g.index;
      const triCount = idxAttr ? idxAttr.count / 3 : pos.count / 3;
      const relCar = new THREE.Matrix4().multiplyMatrices(invCar, srcMesh.matrixWorld);
      const tmpV = new THREE.Vector3();
      const keptTris = [];
      for (let t = 0; t < triCount; t++) {
        const i0 = idxAttr ? idxAttr.getX(t * 3) : t * 3;
        const i1 = idxAttr ? idxAttr.getX(t * 3 + 1) : t * 3 + 1;
        const i2 = idxAttr ? idxAttr.getX(t * 3 + 2) : t * 3 + 2;
        tmpV.fromBufferAttribute(pos, i0).applyMatrix4(relCar);
        if ((keepPositive && tmpV.x >= 0) || (!keepPositive && tmpV.x < 0)) {
          keptTris.push(i0, i1, i2);
        }
      }
      if (!keptTris.length) return null;
      // Build compact BufferGeometry with ONLY kept vertices so Box3 is exact for this single wheel
      const remap = new Map();
      const newPos = [];
      const newNorm = norm ? [] : null;
      const newUv = uv ? [] : null;
      const newIdx = new (keptTris.length > 65535 ? Uint32Array : Uint16Array)(keptTris.length);
      let nextV = 0;
      for (let k = 0; k < keptTris.length; k++) {
        const oldI = keptTris[k];
        let ni = remap.get(oldI);
        if (ni === undefined) {
          ni = nextV++;
          remap.set(oldI, ni);
          newPos.push(pos.getX(oldI), pos.getY(oldI), pos.getZ(oldI));
          if (newNorm) newNorm.push(norm.getX(oldI), norm.getY(oldI), norm.getZ(oldI));
          if (newUv) newUv.push(uv.getX(oldI), uv.getY(oldI));
        }
        newIdx[k] = ni;
      }
      const ng = new THREE.BufferGeometry();
      ng.setAttribute("position", new THREE.Float32BufferAttribute(newPos, 3));
      if (newNorm) ng.setAttribute("normal", new THREE.Float32BufferAttribute(newNorm, 3));
      if (newUv) ng.setAttribute("uv", new THREE.Float32BufferAttribute(newUv, 2));
      ng.setIndex(new THREE.BufferAttribute(newIdx, 1));
      ng.computeBoundingBox();
      ng.computeBoundingSphere();
      return new THREE.Mesh(ng, srcMesh.material);
    };

    const loader = new THREE.GLTFLoader();
    setModelLoadStatus("Loading Mahindra Bolero 3D model: 0%", 2);
    _readyPromise = new Promise((resolve, reject) => {
      loadGlbResilient(
        loader,
        "assets/vehicles/mahindra_bolero.glb",
        "Mahindra Bolero",
        44800000,
        (gltf) => {
          setModelLoadStatus(null);
          if (buildGen !== _buildGeneration) {
            resolve(parts);
            return;
          }
          const rawScene = gltf.scene;
          rawScene.updateMatrixWorld(true);

          const findNodeLike = (rootObj, sub) => {
            let found = null;
            const cleanSub = sub.replace(/\./g, "").toLowerCase();
            rootObj.traverse((o) => {
              if (!found && (o.name || "").replace(/\./g, "").toLowerCase().includes(cleanSub)) found = o;
            });
            return found;
          };

          // Remove any stray Mixamo human armature if present
          const strayArm = findNodeLike(rawScene, "Armature_196");
          if (strayArm && strayArm.parent) strayArm.parent.remove(strayArm);

          const wLF = findNodeLike(rawScene, "DEF-Wheel.Ft.L");
          const wRF = findNodeLike(rawScene, "DEF-Wheel.Ft.R");
          const wBk = findNodeLike(rawScene, "DEF-Wheel.Bk.L");

          // Raw Bolero GLB faces +Z with Left at +X; rotate Math.PI around Y so nose faces -Z
          const rotWrap = new THREE.Group();
          rotWrap.rotation.y = Math.PI;
          rotWrap.add(rawScene);
          rotWrap.updateMatrixWorld(true);

          const boxRaw = new THREE.Box3().setFromObject(rotWrap);
          const preFL = wLF ? new THREE.Box3().setFromObject(wLF).getCenter(new THREE.Vector3()) : null;
          const preBk = wBk ? new THREE.Box3().setFromObject(wBk).getCenter(new THREE.Vector3()) : null;
          const rawAxleSpan = (preFL && preBk) ? Math.abs(preFL.z - preBk.z) : 0;
          const sizeRaw = new THREE.Vector3(); boxRaw.getSize(sizeRaw);
          const targetH = (spec.style && spec.style.height) || 1.88;
          const scale = rawAxleSpan > 0.5 ? (wb / rawAxleSpan) : (targetH / Math.max(0.1, sizeRaw.y));
          rotWrap.scale.setScalar(scale);
          rotWrap.updateMatrixWorld(true);

          const boxScaled = new THREE.Box3().setFromObject(rotWrap);
          const pLF = wLF ? new THREE.Box3().setFromObject(wLF).getCenter(new THREE.Vector3()) : new THREE.Vector3();
          const pRF = wRF ? new THREE.Box3().setFromObject(wRF).getCenter(new THREE.Vector3()) : new THREE.Vector3();
          const centerX = (wLF && wRF) ? (pLF.x + pRF.x) * 0.5 : (boxScaled.min.x + boxScaled.max.x) * 0.5;
          const fAxleZ = wLF ? pLF.z : (boxScaled.min.z + 0.85);
          const dZ = -a - fAxleZ;

          const pivot = new THREE.Group();
          pivot.add(rotWrap);
          pivot.position.set(-centerX, -boxScaled.min.y - cgH + 0.02, dZ);
          carRoot.add(pivot);
          carRoot.updateMatrixWorld(true);

          const envTex = assets && assets.envTex ? assets.envTex : null;
          const stealthMat = new THREE.MeshPhysicalMaterial({
            color: new THREE.Color(spec.color || "#f4f6f8"),
            metalness: 0.42,
            roughness: 0.22,
            clearcoat: 0.88,
            clearcoatRoughness: 0.12,
            envMap: envTex,
            envMapIntensity: 1.15,
            side: THREE.FrontSide,
          });
          const clearGlassMat = new THREE.MeshPhysicalMaterial({
            color: new THREE.Color(0x0f1a24),
            transparent: true,
            opacity: 0.34,
            metalness: 0.08,
            roughness: 0.06,
            clearcoat: 1.0,
            envMap: envTex,
            envMapIntensity: 1.35,
            depthWrite: false,
            side: THREE.FrontSide,
          });
          const tireBlackMat = new THREE.MeshStandardMaterial({
            color: 0x15171b,
            roughness: 0.86,
            metalness: 0.04,
            side: THREE.FrontSide,
          });
          const rimBlackMat = new THREE.MeshStandardMaterial({
            color: 0x101216,
            roughness: 0.32,
            metalness: 0.68,
            envMap: envTex,
            envMapIntensity: 1.1,
            side: THREE.FrontSide,
          });
          parts.bodyPaintMat = stealthMat;
          parts.custom = { stealthMat, clearGlassMat, envReflectiveMats: [stealthMat, clearGlassMat, rimBlackMat], interiorMats: [] };

          const makeLightClone = (mat, hex) => {
            const cm = mat.clone();
            cm.emissive = new THREE.Color(hex);
            cm.emissiveIntensity = 0;
            cm.side = THREE.FrontSide;
            return cm;
          };

          const wheelSet = new Set();
          for (const wn of [wLF, wRF, wBk]) {
            if (wn) wn.traverse((o) => wheelSet.add(o));
          }
          const steerNode = findNodeLike(rawScene, "Volante_001_365");
          const steerSet = new Set();
          if (steerNode) steerNode.traverse((o) => steerSet.add(o));

          const staticBuckets = new Map();
          rawScene.traverse((obj) => {
            if (!obj.isMesh || !obj.material) return;
            obj.castShadow = false;
            obj.receiveShadow = false;
            const mName = (obj.material.name || "").toLowerCase();
            const oName = (obj.name || "").toLowerCase();
            if (mName === "v10_symbols" || oName === "geometrynode_451" || oName === "geometrynode_667") {
              obj.visible = false;
              return;
            }

            if (mName === "body") {
              obj.material = stealthMat;
            } else if (mName === "tir" || mName.startsWith("tir.")) {
              obj.material = tireBlackMat;
            } else if (mName === "rim" || mName.startsWith("rim.")) {
              obj.material = rimBlackMat;
            } else if (mName.startsWith("glass")) {
              if (isNonWindowGlassTarget(obj, obj.name, mName)) {
                const lm = obj.material.clone(); lm.transparent = true; lm.depthWrite = false; obj.material = lm;
                return;
              }
              obj.material = clearGlassMat;
              obj.userData.baseGlassOpacity = clearGlassMat.opacity;
              glassMeshes.push(obj);
              return;
            } else if (mName === "had  light  glass" || mName === "light" || mName === "body light.001") {
              const lm = makeLightClone(obj.material, 0xfff6e8);
              obj.material = lm;
              headMats.push(lm);
              if (mName === "had  light  glass") drlMats.push(lm);
              return;
            } else if (mName === "back light" || mName.startsWith("brak2")) {
              const lm = makeLightClone(obj.material, 0xff1c1c);
              obj.material = lm;
              tailMats.push(lm);
              brakeMats.push(lm);
              return;
            } else if (mName === "sid light") {
              const lm = makeLightClone(obj.material, 0xf59e0b);
              obj.material = lm;
              indLeftMats.push(lm);
              indRightMats.push(lm);
              return;
            }

            if (wheelSet.has(obj) || steerSet.has(obj)) return;
            if (mName.startsWith("dbl_volante")) {
              interiorMeshes.push(obj);
              obj.material = obj.material.clone();
              obj.material.color.setHex(0x232730);
              obj.material.roughness = 0.72;
            } else if (obj.material.color && obj.material.color.r > 0.65 && obj.material.color.g > 0.65 && obj.material.color.b > 0.65 && !mName.includes("body") && !mName.includes("miror")) {
              // Tone down bright untextured white interior plastic on Bolero dash/A-pillar trim
              obj.material = obj.material.clone();
              obj.material.color.setHex(0x252932);
              obj.material.roughness = 0.75;
            }
            const mat = obj.material;
            let list = staticBuckets.get(mat);
            if (!list) { list = []; staticBuckets.set(mat, list); }
            list.push(obj);
          });

          // Batch static body meshes by material to keep draw calls low
          const invCarRoot = carRoot.matrixWorld.clone().invert();
          const relM = new THREE.Matrix4();
          const nMatM = new THREE.Matrix3();
          const tv = new THREE.Vector3();
          for (const [mat, list] of staticBuckets.entries()) {
            if (list.length < 2) {
              if (list[0]) shellMeshes.push(list[0]);
              continue;
            }
            let totV = 0, totI = 0, hasUv = true;
            for (const m of list) {
              const g = m.geometry;
              if (!g || !g.attributes || !g.attributes.position) continue;
              if (!g.attributes.uv) hasUv = false;
              totV += g.attributes.position.count;
              totI += g.index ? g.index.count : g.attributes.position.count;
            }
            if (totV === 0) continue;
            const pos = new Float32Array(totV * 3);
            const norm = new Float32Array(totV * 3);
            const uv = hasUv ? new Float32Array(totV * 2) : null;
            const idx = new (totV > 65535 ? Uint32Array : Uint16Array)(totI);
            let vo = 0, io = 0;
            for (const m of list) {
              const g = m.geometry;
              if (!g || !g.attributes || !g.attributes.position) continue;
              relM.multiplyMatrices(invCarRoot, m.matrixWorld);
              nMatM.getNormalMatrix(relM);
              const flip = relM.determinant() < 0;
              const pa = g.attributes.position, na = g.attributes.normal, ua = g.attributes.uv, gi = g.index;
              for (let v = 0; v < pa.count; v++) {
                tv.fromBufferAttribute(pa, v).applyMatrix4(relM);
                pos[(vo + v) * 3] = tv.x; pos[(vo + v) * 3 + 1] = tv.y; pos[(vo + v) * 3 + 2] = tv.z;
                if (na) {
                  tv.fromBufferAttribute(na, v).applyMatrix3(nMatM).normalize();
                  norm[(vo + v) * 3] = tv.x; norm[(vo + v) * 3 + 1] = tv.y; norm[(vo + v) * 3 + 2] = tv.z;
                }
                if (uv && ua) { uv[(vo + v) * 2] = ua.getX(v); uv[(vo + v) * 2 + 1] = ua.getY(v); }
              }
              const cnt = gi ? gi.count : pa.count;
              for (let k = 0; k < cnt; k += 3) {
                const a0 = gi ? gi.getX(k) : k;
                const a1 = gi ? gi.getX(k + 1) : k + 1;
                const a2 = gi ? gi.getX(k + 2) : k + 2;
                idx[io++] = vo + a0;
                idx[io++] = vo + (flip ? a2 : a1);
                idx[io++] = vo + (flip ? a1 : a2);
              }
              vo += pa.count;
              if (m.parent) m.parent.remove(m);
            }
            const mg = new THREE.BufferGeometry();
            mg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
            mg.setAttribute("normal", new THREE.BufferAttribute(norm, 3));
            if (uv) mg.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
            mg.setIndex(new THREE.BufferAttribute(idx, 1));
            const mm = new THREE.Mesh(mg, mat);
            mm.castShadow = false;
            mm.receiveShadow = false;
            carRoot.add(mm);
            shellMeshes.push(mm);
          }

          // Mount Front Left & Front Right wheels (1.16x rugged off-road stance, centered 100% at spinGroup 0,0,0)
          const invCar = new THREE.Matrix4().copy(carRoot.matrixWorld).invert();
          const TYRE_BOOST = 1.08;
          let frontVisDiam = 0;
          const mountWheelGroup = (wNode, cornerIdx) => {
            if (!wNode) return;
            const c = corners[cornerIdx];
            const mount = new THREE.Group();
            c.spinGroup.add(mount);
            wNode.updateMatrixWorld(true);
            const wQuat = new THREE.Quaternion();
            const wScale = new THREE.Vector3();
            wNode.getWorldQuaternion(wQuat);
            wNode.getWorldScale(wScale);
            mount.quaternion.copy(wQuat);
            mount.scale.copy(wScale).multiplyScalar(TYRE_BOOST);
            const chList = wNode.children.slice();
            for (const ch of chList) mount.add(ch);
            if (wNode.parent) wNode.parent.remove(wNode);
            c.spinGroup.updateMatrixWorld(true);
            const mBox = new THREE.Box3().setFromObject(mount);
            if (!frontVisDiam && !mBox.isEmpty()) frontVisDiam = mBox.max.y - mBox.min.y;
            const mCenterW = mBox.getCenter(new THREE.Vector3());
            const spinPosW = c.spinGroup.getWorldPosition(new THREE.Vector3());
            const offL = c.spinGroup.worldToLocal(spinPosW.clone()).sub(c.spinGroup.worldToLocal(mCenterW.clone()));
            mount.position.add(offL);
          };

          carRoot.updateMatrixWorld(true);
          mountWheelGroup(wLF, 0);
          mountWheelGroup(wRF, 1);

          // Split combined Rear Axle wheel node (DEF-Wheel.Bk.L_372) cleanly in spinGroup local space and center 100% at (0,0,0)
          if (wBk) {
            wBk.updateMatrixWorld(true);
            const buildRearHalf = (cornerIdx, keepPosCarX) => {
              const c = corners[cornerIdx];
              c.spinGroup.updateMatrixWorld(true);
              const invSpin = new THREE.Matrix4().copy(c.spinGroup.matrixWorld).invert();
              const grp = new THREE.Group();
              grp.scale.setScalar(TYRE_BOOST);
              c.spinGroup.add(grp);
              wBk.traverse((sub) => {
                if (!sub.isMesh) return;
                const split = splitMeshByCarX(sub, invCar, keepPosCarX);
                if (!split) return;
                const relMat = new THREE.Matrix4().multiplyMatrices(invSpin, sub.matrixWorld);
                split.applyMatrix4(relMat);
                grp.add(split);
              });
              c.spinGroup.updateMatrixWorld(true);
              let mBox = new THREE.Box3().setFromObject(grp);
              if (!mBox.isEmpty()) {
                const rearVisDiam = mBox.max.y - mBox.min.y;
                if (frontVisDiam > 0.2 && rearVisDiam > 0.2) {
                  grp.scale.multiplyScalar(frontVisDiam / rearVisDiam);
                  c.spinGroup.updateMatrixWorld(true);
                  mBox = new THREE.Box3().setFromObject(grp);
                }
                const mCenterW = mBox.getCenter(new THREE.Vector3());
                const spinPosW = c.spinGroup.getWorldPosition(new THREE.Vector3());
                const offL = c.spinGroup.worldToLocal(spinPosW.clone()).sub(c.spinGroup.worldToLocal(mCenterW.clone()));
                grp.position.add(offL);
              }
            };
            buildRearHalf(2, false); // Rear Left (-X in carRoot space)
            buildRearHalf(3, true);  // Rear Right (+X in carRoot space)
            if (wBk.parent) wBk.parent.remove(wBk);
          }

          // Wire Steering Wheel (Volante_001_365)
          if (steerNode && steerNode.parent) {
            const sParent = steerNode.parent;
            sParent.updateMatrixWorld(true);
            const sBox = new THREE.Box3().setFromObject(steerNode);
            const sCenterW = sBox.getCenter(new THREE.Vector3());
            const steerPivot = new THREE.Group();
            steerPivot.position.copy(sParent.worldToLocal(sCenterW.clone()));
            sParent.add(steerPivot);
            steerPivot.attach(steerNode);
            parts.steeringWheel = steerPivot;
            parts.steeringAxis = "z";
            parts.steeringDir = -1;
            const swLocal = carRoot.worldToLocal(sCenterW.clone());
            // Mount crisp digital cluster & center infotainment onto Bolero's dashboard
            const bCvs = document.createElement("canvas");
            bCvs.width = 512; bCvs.height = 220;
            const bCtx = bCvs.getContext("2d");
            bCtx.fillStyle = "#090d14"; bCtx.fillRect(0, 0, 512, 220);
            bCtx.strokeStyle = "#38bdf8"; bCtx.lineWidth = 4;
            bCtx.beginPath(); bCtx.arc(125, 118, 74, 0.75 * Math.PI, 2.25 * Math.PI); bCtx.stroke();
            bCtx.strokeStyle = "#f97316";
            bCtx.beginPath(); bCtx.arc(387, 118, 74, 0.75 * Math.PI, 2.25 * Math.PI); bCtx.stroke();
            bCtx.fillStyle = "#f8fafc"; bCtx.font = "bold 36px sans-serif"; bCtx.textAlign = "center";
            bCtx.fillText("0", 125, 130); bCtx.fillText("0.8", 387, 130);
            bCtx.fillStyle = "#38bdf8"; bCtx.font = "bold 22px sans-serif";
            bCtx.fillText("BOLERO mHAWK", 256, 72);
            bCtx.fillStyle = "#22c55e"; bCtx.font = "bold 30px sans-serif";
            bCtx.fillText("D1", 256, 130);
            const bCluster = new THREE.Mesh(
              new THREE.PlaneGeometry(0.28, 0.115),
              new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(bCvs) })
            );
            bCluster.position.set(swLocal.x, swLocal.y + 0.065, swLocal.z + 0.23);
            bCluster.rotation.y = Math.PI;
            carRoot.add(bCluster);
            interiorMeshes.push(bCluster);
          }

          // Wire the original Bolero grille red/blue LEDs (GeometryNode_1499 / GeometryNode_1482) to flasher
          let origBlueMat = null;
          let origRedMat = null;
          rawScene.traverse((o) => {
            if (!o.isMesh || !o.material) return;
            const onm = (o.name || "");
            const mats = Array.isArray(o.material) ? o.material : [o.material];
            for (let mi = 0; mi < mats.length; mi++) {
              const mm = mats[mi];
              const mnm = (mm && mm.name || "").toLowerCase();
              if (onm === "GeometryNode_1482" || mnm === "dbl_fire extinguisher_001") {
                const cloned = mm.clone();
                cloned.color.setHex(0x0a1c42);
                cloned.emissive = new THREE.Color(0x1a75ff);
                cloned.emissiveIntensity = 0;
                if (Array.isArray(o.material)) o.material[mi] = cloned;
                else o.material = cloned;
                origBlueMat = cloned;
              } else if (onm === "GeometryNode_1499" || mnm === "dbl_component#38_002") {
                const cloned = mm.clone();
                cloned.color.setHex(0x420a0a);
                cloned.emissive = new THREE.Color(0xff1111);
                cloned.emissiveIntensity = 0;
                if (Array.isArray(o.material)) o.material[mi] = cloned;
                else o.material = cloned;
                origRedMat = cloned;
              }
            }
          });
          const bStrobeGrp = new THREE.Group();
          const bRedLedMat = origRedMat || new THREE.MeshStandardMaterial({ color: 0x3b0808, emissive: 0xff1111, emissiveIntensity: 0 });
          const bBlueLedMat = origBlueMat || new THREE.MeshStandardMaterial({ color: 0x08193b, emissive: 0x1a75ff, emissiveIntensity: 0 });
          const bGlowCvs = document.createElement("canvas");
          bGlowCvs.width = 64; bGlowCvs.height = 64;
          const bgCtx = bGlowCvs.getContext("2d");
          const bGrad = bgCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
          bGrad.addColorStop(0, "rgba(255,255,255,0.95)");
          bGrad.addColorStop(0.35, "rgba(255,255,255,0.45)");
          bGrad.addColorStop(1, "rgba(255,255,255,0)");
          bgCtx.fillStyle = bGrad; bgCtx.fillRect(0, 0, 64, 64);
          const bGlowTex = new THREE.CanvasTexture(bGlowCvs);
          const bRedGlowMat = new THREE.MeshBasicMaterial({ map: bGlowTex, color: 0xff2222, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
          const bBlueGlowMat = new THREE.MeshBasicMaterial({ map: bGlowTex, color: 0x2288ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
          const bGlowGeo = new THREE.PlaneGeometry(0.32, 0.20);
          const bGlowBlue = new THREE.Mesh(bGlowGeo, bBlueGlowMat);
          bGlowBlue.position.set(0.074, 0.011, -1.78);
          bGlowBlue.rotation.y = Math.PI;
          const bGlowRed = new THREE.Mesh(bGlowGeo, bRedGlowMat);
          bGlowRed.position.set(-0.067, 0.011, -1.78);
          bGlowRed.rotation.y = Math.PI;
          const bStrobeLight = new THREE.PointLight(0xff1a1a, 0, 8.5, 1.8);
          bStrobeLight.position.set(0, 0.02, -2.05);
          bStrobeGrp.add(bGlowBlue, bGlowRed, bStrobeLight);
          carRoot.add(bStrobeGrp);
          parts.custom.policeStrobe = {
            redMat: bRedLedMat,
            blueMat: bBlueLedMat,
            redGlow: bRedGlowMat,
            blueGlow: bBlueGlowMat,
            pointLight: bStrobeLight,
          };

          if (typeof onReady === "function") onReady(parts);
          resolve(parts);
        },
        (err) => {
          setModelLoadStatus("Failed to load Mahindra Bolero — please refresh", 100);
          console.error("Failed to load mahindra_bolero.glb:", err);
          reject(err);
        }
      );
    });
    return parts;
  }

  function buildTharRoxxModel(carRoot, spec, assets, onReady) {
    const buildGen = _buildGeneration;
    const cgH = spec.chassis ? spec.chassis.cgHeight : 0.92;
    const wb = spec.chassis ? spec.chassis.wheelbase : 2.850;
    const fBias = spec.chassis ? spec.chassis.frontWeightBias : 0.5038;
    const a = wb * (1 - fBias);
    const b = wb * fBias;

    const corners = [0, 1, 2, 3].map(() => ({
      hubGroup: new THREE.Group(),
      knuckleYaw: new THREE.Group(),
      knuckleCamber: new THREE.Group(),
      spinGroup: new THREE.Group(),
      rotorMat: new THREE.MeshStandardMaterial({ color: 0x565e69 }),
    }));
    const tf = (spec.chassis ? spec.chassis.trackFront : 1.852) * 0.5;
    const tr = (spec.chassis ? spec.chassis.trackRear : 1.852) * 0.5;
    const fRad = spec.tires ? spec.tires.front.radiusM : 0.460;
    const rRad = spec.tires ? spec.tires.rear.radiusM : 0.460;
    const cornerPos = [
      { x: -tf, y: fRad - cgH, z: -a },
      { x: tf, y: fRad - cgH, z: -a },
      { x: -tr, y: rRad - cgH, z: b },
      { x: tr, y: rRad - cgH, z: b },
    ];
    for (let i = 0; i < 4; i++) {
      corners[i].hubGroup.position.set(cornerPos[i].x, cornerPos[i].y, cornerPos[i].z);
      corners[i].hubGroup.add(corners[i].knuckleYaw);
      corners[i].knuckleYaw.add(corners[i].knuckleCamber);
      corners[i].knuckleCamber.add(corners[i].spinGroup);
      carRoot.add(corners[i].hubGroup);
    }
    const mechFrameGroup = new THREE.Group();
    mechFrameGroup.visible = false;
    carRoot.add(mechFrameGroup);

    const headMats = [];
    const drlMats = [];
    const brakeMats = [];
    const tailMats = [];
    const reverseMats = [];
    const indLeftMats = [];
    const indRightMats = [];
    const shellMeshes = [];
    const interiorMeshes = [];
    const glassMeshes = [];

    const cluster = createClusterCanvas();
    const infotainment = createInfotainmentCanvas();
    const attachments = createAttachmentGroup(cgH);
    carRoot.add(attachments.group);

    const aoShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(spec.style.width * 1.12, spec.style.length * 1.15),
      new THREE.MeshBasicMaterial({ map: assets ? assets.aoBlobTex : null, transparent: true, opacity: 0.80, depthWrite: false })
    );
    aoShadow.rotation.x = -Math.PI / 2;
    aoShadow.position.y = -cgH + 0.015;
    aoShadow.visible = false;
    carRoot.add(aoShadow);

    const parts = {
      corners,
      mechFrameGroup,
      aoShadow,
      attachments,
      shellMeshes,
      glassMeshes,
      interiorMeshes,
      wireOverlay: null,
      bodyPaintMat: null,
      accentTrimMat: null,
      headMat: headMats,
      drlMat: drlMats,
      brakeLightMat: brakeMats,
      tailLightMat: tailMats,
      reverseLightMat: reverseMats,
      indLeftMat: indLeftMats,
      indRightMat: indRightMats,
      steeringWheel: null,
      steeringAxis: "z",
      steeringDir: -1,
      gearStickGroup: new THREE.Group(),
      cluster,
      infotainment,
      clusterPlane: null,
      infoPlane: null,
      forceVectorArrows: null,
      custom: {},
    };

    const splitMeshByCarX = (srcMesh, invCar, keepPositive) => {
      srcMesh.updateMatrixWorld(true);
      const g = srcMesh.geometry;
      if (!g || !g.attributes.position) return null;
      const pos = g.attributes.position;
      const norm = g.attributes.normal;
      const uv = g.attributes.uv;
      const idxAttr = g.index;
      const triCount = idxAttr ? idxAttr.count / 3 : pos.count / 3;
      const relCar = new THREE.Matrix4().multiplyMatrices(invCar, srcMesh.matrixWorld);
      const tmpV = new THREE.Vector3();
      const keptTris = [];
      for (let t = 0; t < triCount; t++) {
        const i0 = idxAttr ? idxAttr.getX(t * 3) : t * 3;
        const i1 = idxAttr ? idxAttr.getX(t * 3 + 1) : t * 3 + 1;
        const i2 = idxAttr ? idxAttr.getX(t * 3 + 2) : t * 3 + 2;
        tmpV.fromBufferAttribute(pos, i0).applyMatrix4(relCar);
        if ((keepPositive && tmpV.x >= 0) || (!keepPositive && tmpV.x < 0)) {
          keptTris.push(i0, i1, i2);
        }
      }
      if (!keptTris.length) return null;
      const remap = new Map();
      const newPos = [];
      const newNorm = norm ? [] : null;
      const newUv = uv ? [] : null;
      const newIdx = new (keptTris.length > 65535 ? Uint32Array : Uint16Array)(keptTris.length);
      let nextV = 0;
      for (let k = 0; k < keptTris.length; k++) {
        const oldI = keptTris[k];
        let ni = remap.get(oldI);
        if (ni === undefined) {
          ni = nextV++;
          remap.set(oldI, ni);
          newPos.push(pos.getX(oldI), pos.getY(oldI), pos.getZ(oldI));
          if (newNorm) newNorm.push(norm.getX(oldI), norm.getY(oldI), norm.getZ(oldI));
          if (newUv) newUv.push(uv.getX(oldI), uv.getY(oldI));
        }
        newIdx[k] = ni;
      }
      const ng = new THREE.BufferGeometry();
      ng.setAttribute("position", new THREE.Float32BufferAttribute(newPos, 3));
      if (newNorm) ng.setAttribute("normal", new THREE.Float32BufferAttribute(newNorm, 3));
      if (newUv) ng.setAttribute("uv", new THREE.Float32BufferAttribute(newUv, 2));
      ng.setIndex(new THREE.BufferAttribute(newIdx, 1));
      ng.computeBoundingBox();
      ng.computeBoundingSphere();
      return new THREE.Mesh(ng, srcMesh.material);
    };

    const loader = new THREE.GLTFLoader();
    setModelLoadStatus("Loading Mahindra Thar ROXX 3D model: 0%", 2);
    _readyPromise = new Promise((resolve, reject) => {
      loadGlbResilient(
        loader,
        "assets/vehicles/thar_roxx.glb",
        "Mahindra Thar ROXX 4x4 Modified",
        49300000,
        (gltf) => {
          setModelLoadStatus(null);
          if (buildGen !== _buildGeneration) {
            resolve(parts);
            return;
          }
          const rawScene = gltf.scene;
          rawScene.updateMatrixWorld(true);

          const frontWheelMeshes = [];
          const rearWheelMeshes = [];
          const wheelSet = new Set();
          rawScene.traverse((o) => {
            if (!o.isMesh) return;
            const n = (o.name || "").toLowerCase();
            if (n.includes("wingcustom_offroad__slod001")) {
              frontWheelMeshes.push(o);
              wheelSet.add(o);
            } else if (n.includes("wingcustom_offroad__slod002")) {
              rearWheelMeshes.push(o);
              wheelSet.add(o);
            }
          });

          // Raw Thar ROXX GLB faces +Z; rotate Math.PI around Y so nose faces -Z
          const rotWrap = new THREE.Group();
          rotWrap.rotation.y = Math.PI;
          rotWrap.add(rawScene);
          rotWrap.updateMatrixWorld(true);

          const fBoxRaw = new THREE.Box3();
          const rBoxRaw = new THREE.Box3();
          for (const m of frontWheelMeshes) fBoxRaw.union(new THREE.Box3().setFromObject(m));
          for (const m of rearWheelMeshes) rBoxRaw.union(new THREE.Box3().setFromObject(m));

          const rawFrontZ = fBoxRaw.isEmpty() ? -2.7207 : fBoxRaw.getCenter(new THREE.Vector3()).z;
          const rawRearZ = rBoxRaw.isEmpty() ? 2.6794 : rBoxRaw.getCenter(new THREE.Vector3()).z;
          const rawAxleSpan = Math.abs(rawRearZ - rawFrontZ);
          const scale = rawAxleSpan > 0.5 ? (wb / rawAxleSpan) : 0.527768;
          rotWrap.scale.setScalar(scale);
          rotWrap.updateMatrixWorld(true);

          const fBoxScaled = new THREE.Box3();
          for (const m of frontWheelMeshes) fBoxScaled.union(new THREE.Box3().setFromObject(m));
          const minWheelY = !fBoxScaled.isEmpty() ? fBoxScaled.min.y : (-0.0471 * scale);
          const fAxleZ = !fBoxScaled.isEmpty() ? fBoxScaled.getCenter(new THREE.Vector3()).z : (rawFrontZ * scale);
          const dZ = -a - fAxleZ;

          const pivot = new THREE.Group();
          pivot.add(rotWrap);
          pivot.position.set(0, -minWheelY - cgH, dZ);
          carRoot.add(pivot);
          carRoot.updateMatrixWorld(true);

          const envTex = assets && assets.envTex ? assets.envTex : null;
          const stealthMat = new THREE.MeshPhysicalMaterial({
            color: new THREE.Color(spec.color || "#f4f6f8"),
            metalness: 0.62,
            roughness: 0.18,
            clearcoat: 0.92,
            clearcoatRoughness: 0.09,
            envMap: envTex,
            envMapIntensity: 1.25,
            side: THREE.FrontSide,
          });
          const tireBlackMat = new THREE.MeshStandardMaterial({
            color: 0x16181c,
            roughness: 0.86,
            metalness: 0.05,
            side: THREE.FrontSide,
          });
          const rimBlackMat = new THREE.MeshStandardMaterial({
            color: 0x111318,
            roughness: 0.28,
            metalness: 0.72,
            envMap: envTex,
            envMapIntensity: 1.1,
            side: THREE.FrontSide,
          });
          const zBlackGlassMat = new THREE.MeshStandardMaterial({
            color: 0x020204,
            transparent: true,
            opacity: 0.98,
            metalness: 0.12,
            roughness: 0.06,
            envMap: envTex,
            envMapIntensity: 0.65,
            depthWrite: true,
            side: THREE.DoubleSide,
          });
          zBlackGlassMat.userData.exteriorTintHex = 0x020204;
          zBlackGlassMat.userData.forceExteriorOpacity = 0.98;
          const hlLensMat = new THREE.MeshStandardMaterial({
            color: 0xdbeafe,
            transparent: true,
            opacity: 0.24,
            metalness: 0.12,
            roughness: 0.06,
            envMap: envTex,
            envMapIntensity: 1.25,
            depthWrite: false,
            side: THREE.DoubleSide,
          });
          parts.bodyPaintMat = stealthMat;
          parts.custom = { stealthMat, zBlackGlassMat, clearGlassMat: zBlackGlassMat, envReflectiveMats: [stealthMat, rimBlackMat, zBlackGlassMat, hlLensMat], interiorMats: [] };

          // Restore missing alpha-BLEND automotive glass panes (Z-black tinted windows + clear headlight lenses)
          const glassGroup = new THREE.Group();
          const addGlassQuad = (pts, mat, baseOp) => {
            const geom = new THREE.BufferGeometry();
            const v = new Float32Array([
              pts[0][0], pts[0][1], pts[0][2],
              pts[1][0], pts[1][1], pts[1][2],
              pts[2][0], pts[2][1], pts[2][2],
              pts[0][0], pts[0][1], pts[0][2],
              pts[2][0], pts[2][1], pts[2][2],
              pts[3][0], pts[3][1], pts[3][2],
            ]);
            geom.setAttribute("position", new THREE.BufferAttribute(v, 3));
            geom.computeVertexNormals();
            const m = new THREE.Mesh(geom, mat);
            m.renderOrder = 3;
            m.userData.baseGlassOpacity = baseOp;
            glassGroup.add(m);
            glassMeshes.push(m);
          };
          // 1. Front Windshield (Z-black tinted, tucked behind A-pillars & header/cowl)
          addGlassQuad([
            [-1.51, 2.62, 1.16],
            [ 1.51, 2.62, 1.16],
            [ 1.48, 3.58, 0.68],
            [-1.48, 3.58, 0.68],
          ], zBlackGlassMat, 0.98);
          // 2. Front Door Windows (L & R, tucked behind A/B-pillars & door beltline)
          for (const sx of [-1, 1]) {
            const x = sx * 1.56;
            addGlassQuad([
              [x, 2.48, -0.74],
              [x, 2.48,  0.92],
              [x, 3.52,  0.62],
              [x, 3.52, -0.74],
            ], zBlackGlassMat, 0.98);
          }
          // 3. Rear Door Windows (L & R, tucked behind B/C-pillars)
          for (const sx of [-1, 1]) {
            const x = sx * 1.55;
            addGlassQuad([
              [x, 2.50, -2.40],
              [x, 2.50, -0.96],
              [x, 3.52, -0.96],
              [x, 3.52, -2.40],
            ], zBlackGlassMat, 0.98);
          }
          // 4. Rear Quarter Hardtop Windows (L & R, tucked behind C/D-pillars)
          for (const sx of [-1, 1]) {
            const x = sx * 1.54;
            addGlassQuad([
              [x, 2.54, -3.98],
              [x, 2.54, -2.46],
              [x, 3.54, -2.46],
              [x, 3.54, -3.98],
            ], zBlackGlassMat, 0.98);
          }
          // 5. Rear Tailgate Window (full edge-to-edge coverage behind spare wheel)
          addGlassQuad([
            [-1.44, 2.38, -3.98],
            [ 1.44, 2.38, -3.98],
            [ 1.44, 3.58, -3.98],
            [-1.44, 3.58, -3.98],
          ], zBlackGlassMat, 0.98);
          // 6. Headlight Glass Lenses (L & R)
          const hlGeom = new THREE.CircleGeometry(0.18, 24);
          for (const sx of [-1, 1]) {
            const hl = new THREE.Mesh(hlGeom, hlLensMat);
            hl.position.set(sx * 0.96, 1.96, 3.63);
            hl.renderOrder = 3;
            hl.userData.baseGlassOpacity = 0.24;
            glassGroup.add(hl);
            glassMeshes.push(hl);
          }
          // Procedural Thar ROXX C-shaped LED taillight texture (replaces missing Sketchfab texture)
          const tailCan = document.createElement("canvas");
          tailCan.width = 256; tailCan.height = 384;
          const tctx = tailCan.getContext("2d");
          tctx.fillStyle = "#090a0d";
          tctx.fillRect(0, 0, 256, 384);
          // Inner smoked reflector housing
          tctx.fillStyle = "#14161b";
          tctx.fillRect(14, 14, 228, 356);
          // Outer C-shaped LED signature (bright crimson)
          tctx.strokeStyle = "#ff1f2d";
          tctx.lineWidth = 22;
          tctx.lineJoin = "round";
          tctx.strokeRect(32, 32, 192, 320);
          // Inner LED brake blocks
          tctx.fillStyle = "#c8101c";
          tctx.fillRect(58, 56, 140, 74);
          tctx.fillRect(58, 254, 140, 74);
          // Amber turn indicator bar
          tctx.fillStyle = "#f59e0b";
          tctx.fillRect(58, 148, 140, 36);
          // White reverse LED bar
          tctx.fillStyle = "#e5e7eb";
          tctx.fillRect(58, 198, 140, 38);
          const tailTex = new THREE.CanvasTexture(tailCan);
          tailTex.encoding = THREE.sRGBEncoding;
          const tharTailLedMat = new THREE.MeshStandardMaterial({
            map: tailTex,
            emissiveMap: tailTex,
            emissive: new THREE.Color(0xff2a2a),
            emissiveIntensity: 0.45,
            roughness: 0.16,
            metalness: 0.2,
            envMap: envTex,
            envMapIntensity: 0.9,
            polygonOffset: true,
            polygonOffsetFactor: -2,
          });
          tailMats.push(tharTailLedMat);
          brakeMats.push(tharTailLedMat);
          const tlGeom = new THREE.PlaneGeometry(0.31, 0.47);
          for (const sx of [-1, 1]) {
            const tl = new THREE.Mesh(tlGeom, tharTailLedMat);
            tl.position.set(sx * 1.545, 1.965, -4.156);
            tl.rotation.y = Math.PI; // face -Z (rear)
            glassGroup.add(tl);
          }

          rawScene.add(glassGroup);

          const makeLightClone = (mat, hex) => {
            const cm = mat.clone();
            cm.emissive = new THREE.Color(hex);
            cm.emissiveIntensity = 0;
            cm.side = THREE.FrontSide;
            return cm;
          };

          const staticBuckets = new Map();
          rawScene.traverse((obj) => {
            if (!obj.isMesh || !obj.material) return;
            obj.castShadow = false;
            obj.receiveShadow = false;
            const mat = obj.material;
            if (mat === zBlackGlassMat || mat === hlLensMat || mat === tharTailLedMat) return;
            const mName = (mat.name || "").toLowerCase();
            const oName = (obj.name || "").toLowerCase();
            if (oName.includes("plane001_35_28") || oName.includes("plane.001_35_28")) {
              obj.visible = false;
              return;
            }
            let chosenMat = mat;

            if (mName === "body") {
              chosenMat = stealthMat;
            } else if (oName.includes("text002") || oName.includes("text.002")) {
              chosenMat = new THREE.MeshStandardMaterial({
                color: 0xf1f5f9,
                emissive: new THREE.Color(0x28303d),
                emissiveIntensity: 0.22,
                metalness: 0.96,
                roughness: 0.12,
                envMap: envTex,
                envMapIntensity: 1.85,
                side: THREE.FrontSide,
              });
            } else if (mName === "tir") {
              chosenMat = tireBlackMat;
            } else if (mName === "rim") {
              chosenMat = rimBlackMat;
            } else if (mName.includes("body light")) {
              chosenMat = makeLightClone(mat, 0xfff0dd);
              headMats.push(chosenMat);
            } else if (mName.includes("bk light")) {
              chosenMat = new THREE.MeshStandardMaterial({
                color: 0x0b0c10,
                roughness: 0.15,
                metalness: 0.25,
                envMap: envTex,
                envMapIntensity: 0.9,
                side: THREE.FrontSide,
              });
            } else if (mName.includes("glass_-_red") && oName.includes("016_24_24")) {
              chosenMat = makeLightClone(mat, 0xff1a1a);
              tailMats.push(chosenMat);
              brakeMats.push(chosenMat);
            } else {
              mat.side = THREE.FrontSide;
              if (envTex && mat.isMeshStandardMaterial) {
                mat.envMap = envTex;
                mat.envMapIntensity = 0.75;
              }
            }

            obj.material = chosenMat;
            if (wheelSet.has(obj) || chosenMat === zBlackGlassMat || chosenMat === hlLensMat) return;

            if (!staticBuckets.has(chosenMat)) staticBuckets.set(chosenMat, []);
            staticBuckets.get(chosenMat).push(obj);
          });

          // Merge static non-wheel meshes by material for smooth integrated-GPU & mobile FPS
          const invCarRoot = new THREE.Matrix4().copy(carRoot.matrixWorld).invert();
          const relM = new THREE.Matrix4();
          const nMatM = new THREE.Matrix3();
          const tv = new THREE.Vector3();
          for (const [mat, list] of staticBuckets.entries()) {
            if (list.length < 2) {
              if (list[0]) shellMeshes.push(list[0]);
              continue;
            }
            let totV = 0, totI = 0, hasUv = true;
            for (const m of list) {
              const g = m.geometry;
              if (!g || !g.attributes || !g.attributes.position) continue;
              if (!g.attributes.uv) hasUv = false;
              totV += g.attributes.position.count;
              totI += g.index ? g.index.count : g.attributes.position.count;
            }
            if (totV === 0) continue;
            const pos = new Float32Array(totV * 3);
            const norm = new Float32Array(totV * 3);
            const uv = hasUv ? new Float32Array(totV * 2) : null;
            const idx = new (totV > 65535 ? Uint32Array : Uint16Array)(totI);
            let vo = 0, io = 0;
            for (const m of list) {
              const g = m.geometry;
              if (!g || !g.attributes || !g.attributes.position) continue;
              m.updateMatrixWorld(true);
              relM.multiplyMatrices(invCarRoot, m.matrixWorld);
              nMatM.getNormalMatrix(relM);
              const flip = relM.determinant() < 0;
              const pa = g.attributes.position, na = g.attributes.normal, ua = g.attributes.uv, gi = g.index;
              for (let v = 0; v < pa.count; v++) {
                tv.fromBufferAttribute(pa, v).applyMatrix4(relM);
                pos[(vo + v) * 3] = tv.x; pos[(vo + v) * 3 + 1] = tv.y; pos[(vo + v) * 3 + 2] = tv.z;
                if (na) {
                  tv.fromBufferAttribute(na, v).applyMatrix3(nMatM).normalize();
                  norm[(vo + v) * 3] = tv.x; norm[(vo + v) * 3 + 1] = tv.y; norm[(vo + v) * 3 + 2] = tv.z;
                }
                if (uv && ua) { uv[(vo + v) * 2] = ua.getX(v); uv[(vo + v) * 2 + 1] = ua.getY(v); }
              }
              const cnt = gi ? gi.count : pa.count;
              for (let k = 0; k < cnt; k += 3) {
                const a0 = gi ? gi.getX(k) : k;
                const a1 = gi ? gi.getX(k + 1) : k + 1;
                const a2 = gi ? gi.getX(k + 2) : k + 2;
                idx[io++] = vo + a0;
                idx[io++] = vo + (flip ? a2 : a1);
                idx[io++] = vo + (flip ? a1 : a2);
              }
              vo += pa.count;
              if (m.parent) m.parent.remove(m);
            }
            const mg = new THREE.BufferGeometry();
            mg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
            mg.setAttribute("normal", new THREE.BufferAttribute(norm, 3));
            if (uv) mg.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
            mg.setIndex(new THREE.BufferAttribute(idx, 1));
            const mm = new THREE.Mesh(mg, mat);
            mm.castShadow = false;
            mm.receiveShadow = false;
            carRoot.add(mm);
            shellMeshes.push(mm);
          }

          // Split & center all 4 wheels cleanly at (0,0,0) of each corner's spinGroup
          const invCar = new THREE.Matrix4().copy(carRoot.matrixWorld).invert();
          const buildAxleHalf = (meshList, cornerIdx, keepPosCarX) => {
            const c = corners[cornerIdx];
            c.spinGroup.updateMatrixWorld(true);
            const invSpin = new THREE.Matrix4().copy(c.spinGroup.matrixWorld).invert();
            const grp = new THREE.Group();
            c.spinGroup.add(grp);
            for (const sub of meshList) {
              const split = splitMeshByCarX(sub, invCar, keepPosCarX);
              if (!split) continue;
              const relMat = new THREE.Matrix4().multiplyMatrices(invSpin, sub.matrixWorld);
              split.applyMatrix4(relMat);
              grp.add(split);
            }
            c.spinGroup.updateMatrixWorld(true);
            const mBox = new THREE.Box3().setFromObject(grp);
            if (!mBox.isEmpty()) {
              const mCenterW = mBox.getCenter(new THREE.Vector3());
              const spinPosW = c.spinGroup.getWorldPosition(new THREE.Vector3());
              const offL = c.spinGroup.worldToLocal(spinPosW.clone()).sub(c.spinGroup.worldToLocal(mCenterW.clone()));
              grp.position.add(offL);
            }
          };

          carRoot.updateMatrixWorld(true);
          buildAxleHalf(frontWheelMeshes, 0, false); // Front Left (-X)
          buildAxleHalf(frontWheelMeshes, 1, true);  // Front Right (+X)
          buildAxleHalf(rearWheelMeshes, 2, false);  // Rear Left (-X)
          buildAxleHalf(rearWheelMeshes, 3, true);   // Rear Right (+X)
          for (const m of frontWheelMeshes) { if (m.parent) m.parent.remove(m); }
          for (const m of rearWheelMeshes) { if (m.parent) m.parent.remove(m); }

          // Load extracted donor Thar ROXX interior (seats, dash, steering wheel, center console, door cards)
          loader.load(
            "assets/vehicles/thar_roxx_interior.glb",
            (intGltf) => {
              if (buildGen !== _buildGeneration) return;
              const intScene = intGltf.scene;
              const intScale = wb / 2.99; // 2.85 / 2.99 ≈ 0.9532
              intScene.scale.setScalar(intScale);
              intScene.position.set(0, -0.075, 0);
              carRoot.add(intScene);
              intScene.updateMatrixWorld(true);

              let steerNode = null;
              let dialsDone = false;
              const envMapTex = envTex || (assets && assets.envTex) || null;

              if (typeof ApexSim !== "undefined" && ApexSim.ScorpioDisplays) {
                parts.cluster = ApexSim.ScorpioDisplays.createClusterDisplay();
                parts.infotainment = ApexSim.ScorpioDisplays.createInfotainmentDisplay();
                parts.custom.isScorpioDisplay = true;
              }

              intScene.traverse((o) => {
                if (o.name === "steeringwheel" && !steerNode) steerNode = o;
                const oName = (o.name || "").toLowerCase();
                const pName = (o.parent && o.parent.name ? o.parent.name : "").toLowerCase();
                if (oName === "dials" && !dialsDone) {
                  dialsDone = true;
                  o.visible = false;
                  o.updateMatrixWorld(true);
                  const dBox = new THREE.Box3().setFromObject(o);
                  const dCtr = dBox.getCenter(new THREE.Vector3());
                  const dSz = dBox.getSize(new THREE.Vector3());
                  const clusterPlane = new THREE.Mesh(
                    new THREE.PlaneGeometry(Math.max(0.245, dSz.x * 1.08), Math.max(0.084, dSz.y * 1.06)),
                    new THREE.MeshBasicMaterial({ map: parts.cluster.tex })
                  );
                  carRoot.updateMatrixWorld(true);
                  clusterPlane.position.copy(carRoot.worldToLocal(dCtr.clone()));
                  clusterPlane.position.z += 0.015;
                  clusterPlane.rotation.x = -0.10;
                  carRoot.add(clusterPlane);
                  interiorMeshes.push(clusterPlane);
                  parts.clusterPlane = clusterPlane;
                  return;
                }
                if (pName === "dials" || oName.startsWith("dials_")) {
                  o.visible = false;
                  return;
                }
                if (!o.isMesh) return;
                o.castShadow = false;
                o.receiveShadow = false;

                const mat = o.material;
                if (mat) {
                  const mn = (mat.name || "").toLowerCase();
                  if (mn === "spec") {
                    mat.metalness = 0.88;
                    mat.roughness = 0.15;
                  } else if (mn === "vehicle_dash_emissive") {
                    if (mat.map) mat.emissiveMap = mat.map;
                    mat.color.setHex(0x94a3b8);
                    mat.emissive = new THREE.Color(0x334155);
                    mat.emissiveIntensity = 0.35;
                  } else {
                    // Rich satin-black interior finish with legible contours, vents & buttons
                    mat.roughness = 0.34;
                    mat.metalness = 0.22;
                    if (mat.color && mat.color.r < 0.16 && mat.color.g < 0.16 && mat.color.b < 0.16) {
                      mat.color.setHex(0x282d36);
                    }
                    if (!mat.emissiveMap) {
                      mat.emissive = new THREE.Color(0x0b0e13);
                      mat.emissiveIntensity = 0.25;
                    }
                  }
                  if (envMapTex) {
                    mat.envMap = envMapTex;
                    mat.envMapIntensity = mn === "spec" ? 1.45 : 0.95;
                  }
                  mat.side = THREE.DoubleSide;
                  mat.needsUpdate = true;
                }
                interiorMeshes.push(o);
              });

              // Mount Scorpio-N infotainment screen precisely inside Thar ROXX center bezel (after traverse)
              const infoPlane = new THREE.Mesh(
                new THREE.PlaneGeometry(0.272, 0.176),
                new THREE.MeshBasicMaterial({ map: parts.infotainment.tex })
              );
              infoPlane.position.set(0.0, 0.5825, -0.407);
              infoPlane.rotation.x = -0.118;
              intScene.add(infoPlane);
              interiorMeshes.push(infoPlane);
              parts.infoPlane = infoPlane;

              if (steerNode && steerNode.parent) {
                const sParent = steerNode.parent;
                sParent.updateMatrixWorld(true);
                const sBox = new THREE.Box3().setFromObject(steerNode);
                const sCenterW = sBox.getCenter(new THREE.Vector3());
                const steerPivot = new THREE.Group();
                steerPivot.position.copy(sParent.worldToLocal(sCenterW.clone()));
                steerPivot.rotation.x = -0.46;
                sParent.add(steerPivot);
                steerPivot.attach(steerNode);
                parts.steeringWheel = steerPivot;
                parts.steeringAxis = "z";
                parts.steeringDir = 1;
              }
            },
            undefined,
            (err) => {
              console.warn("Failed to load thar_roxx_interior.glb:", err);
            }
          );

          if (typeof onReady === "function") onReady(parts);
          resolve(parts);
        },
        (err) => {
          setModelLoadStatus("Failed to load Mahindra Thar ROXX — please refresh", 100);
          console.error("Failed to load thar_roxx.glb:", err);
          reject(err);
        }
      );
    });
    return parts;
  }

  function buildScorpioS11Model(carRoot, spec, assets, onReady) {
    const buildGen = _buildGeneration;
    const cgH = spec.chassis ? spec.chassis.cgHeight : 0.788;
    const wb = spec.chassis ? spec.chassis.wheelbase : 2.934;
    const fBias = spec.chassis ? spec.chassis.frontWeightBias : 0.4656;
    const a = wb * (1 - fBias);
    const b = wb * fBias;

    const corners = [0, 1, 2, 3].map(() => ({
      hubGroup: new THREE.Group(),
      knuckleYaw: new THREE.Group(),
      knuckleCamber: new THREE.Group(),
      spinGroup: new THREE.Group(),
      rotorMat: new THREE.MeshStandardMaterial({ color: 0x565e69 }),
    }));
    const tf = (spec.chassis ? spec.chassis.trackFront : 1.641) * 0.5;
    const tr = (spec.chassis ? spec.chassis.trackRear : 1.558) * 0.5;
    const fRad = spec.tires ? spec.tires.front.radiusM : 0.410;
    const rRad = spec.tires ? spec.tires.rear.radiusM : 0.410;
    const cornerPos = [
      { x: -tf, y: fRad - cgH, z: -a },
      { x: tf, y: fRad - cgH, z: -a },
      { x: -tr, y: rRad - cgH, z: b },
      { x: tr, y: rRad - cgH, z: b },
    ];
    for (let i = 0; i < 4; i++) {
      corners[i].hubGroup.position.set(cornerPos[i].x, cornerPos[i].y, cornerPos[i].z);
      corners[i].hubGroup.add(corners[i].knuckleYaw);
      corners[i].knuckleYaw.add(corners[i].knuckleCamber);
      corners[i].knuckleCamber.add(corners[i].spinGroup);
      carRoot.add(corners[i].hubGroup);
    }
    const mechFrameGroup = new THREE.Group();
    mechFrameGroup.visible = false;
    carRoot.add(mechFrameGroup);

    const headMats = [];
    const drlMats = [];
    const brakeMats = [];
    const tailMats = [];
    const reverseMats = [];
    const indLeftMats = [];
    const indRightMats = [];
    const shellMeshes = [];
    const interiorMeshes = [];
    const glassMeshes = [];

    const cluster = createClusterCanvas();
    const useScorpioInfo = Boolean(ApexSim.ScorpioDisplays && ApexSim.ScorpioDisplays.createInfotainmentDisplay);
    const infotainment = useScorpioInfo ? ApexSim.ScorpioDisplays.createInfotainmentDisplay() : createInfotainmentCanvas();
    const attachments = createAttachmentGroup(cgH);
    carRoot.add(attachments.group);

    const aoShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(spec.style.width * 1.12, spec.style.length * 1.1),
      new THREE.MeshBasicMaterial({ map: assets ? assets.aoBlobTex : null, transparent: true, opacity: 0.78, depthWrite: false })
    );
    aoShadow.rotation.x = -Math.PI / 2;
    aoShadow.position.y = -cgH + 0.015;
    aoShadow.visible = false;
    carRoot.add(aoShadow);

    const parts = {
      corners,
      mechFrameGroup,
      aoShadow,
      attachments,
      shellMeshes,
      glassMeshes,
      interiorMeshes,
      wireOverlay: null,
      bodyPaintMat: null,
      accentTrimMat: null,
      headMat: headMats,
      drlMat: drlMats,
      brakeLightMat: brakeMats,
      tailLightMat: tailMats,
      reverseLightMat: reverseMats,
      indLeftMat: indLeftMats,
      indRightMat: indRightMats,
      steeringWheel: null,
      steeringAxis: "z",
      steeringDir: 1,
      gearStickGroup: new THREE.Group(),
      cluster: (typeof ApexSim !== "undefined" && ApexSim.ScorpioDisplays)
        ? ApexSim.ScorpioDisplays.createClusterDisplay()
        : cluster,
      infotainment,
      clusterPlane: null,
      infoPlane: null,
      forceVectorArrows: null,
      custom: { isScorpioS11Cluster: true },
      baseWheelRadius: 0.422,
      specWidthMm: 315,
    };

    const loader = new THREE.GLTFLoader();
    setModelLoadStatus("Loading Mahindra Scorpio S11 3D model: 0%", 2);
    _readyPromise = new Promise((resolve, reject) => {
      loadGlbResilient(
        loader,
        "assets/vehicles/scorpio_s11.glb",
        "Mahindra Scorpio S11",
        34410000,
        (gltf) => {
          setModelLoadStatus(null);
          if (buildGen !== _buildGeneration) {
            resolve(parts);
            return;
          }
          const rawScene = gltf.scene;
          carRoot.add(rawScene);
          carRoot.updateMatrixWorld(true);

          const findExact = (name) => {
            let found = null;
            rawScene.traverse((o) => {
              if (!found && (o.name || "").toLowerCase() === name.toLowerCase()) found = o;
            });
            return found;
          };

          const wLF = findExact("wheel_lf_wheel");
          const wRF = findExact("wheel_rf_wheel");
          const wLR = findExact("wheel_lr_wheel");
          const wRR = findExact("wheel_rr_wheel");
          const steerNode = findExact("steeringwheel");

          const wheelSet = new Set();
          for (const wn of [wLF, wRF, wLR, wRR]) {
            if (wn) wn.traverse((o) => wheelSet.add(o));
          }
          const steerSet = new Set();
          if (steerNode) steerNode.traverse((o) => steerSet.add(o));

          const envTex = assets && assets.envTex ? assets.envTex : null;
          const stealthMat = new THREE.MeshPhysicalMaterial({
            color: new THREE.Color(spec.color || "#f4f6f8"),
            metalness: 0.62,
            roughness: 0.18,
            clearcoat: 0.92,
            clearcoatRoughness: 0.09,
            envMap: envTex,
            envMapIntensity: 1.25,
            side: THREE.FrontSide,
          });
          stealthMat.userData.scorpioS11DeepGlossBlack = true;
          const clearGlassMat = new THREE.MeshPhysicalMaterial({
            color: 0x020305,
            transparent: true,
            opacity: 0.99,
            metalness: 0.12,
            roughness: 0.04,
            clearcoat: 1.0,
            clearcoatRoughness: 0.04,
            envMap: envTex,
            envMapIntensity: 1.35,
            depthWrite: false,
            side: THREE.DoubleSide,
          });
          clearGlassMat.userData.exteriorTintHex = 0x020305;
          clearGlassMat.userData.forceExteriorOpacity = 0.99;
          parts.bodyPaintMat = stealthMat;
          parts.custom = { stealthMat, clearGlassMat, envReflectiveMats: [stealthMat, clearGlassMat], interiorMats: [], isScorpioS11Cluster: true };

          const chromeBadgeTexMap = new Map();
          const getChromeBadgeTex = (tex) => {
            if (!tex || !tex.image) return tex;
            if (chromeBadgeTexMap.has(tex.uuid)) return chromeBadgeTexMap.get(tex.uuid);
            try {
              const img = tex.image;
              const w = img.width || img.naturalWidth || 0;
              const h = img.height || img.naturalHeight || 0;
              if (!w || !h) return tex;
              const cvs = document.createElement("canvas");
              cvs.width = w;
              cvs.height = h;
              const ctx = cvs.getContext("2d");
              ctx.drawImage(img, 0, 0, w, h);
              const imgData = ctx.getImageData(0, 0, w, h);
              const d = imgData.data;
              let transpCount = 0;
              for (let i = 3; i < d.length; i += 4) {
                if (d[i] <= 16) transpCount++;
              }
              if (transpCount < (d.length / 4) * 0.1) {
                chromeBadgeTexMap.set(tex.uuid, tex);
                return tex;
              }
              for (let i = 0; i < d.length; i += 4) {
                if (d[i + 3] <= 16) continue;
                const r = d[i], g = d[i + 1], b = d[i + 2];
                const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
                if (r < 110 && g < 110 && b < 110 && (mx - mn) < 32) {
                  d[i] = 236;
                  d[i + 1] = 240;
                  d[i + 2] = 246;
                }
              }
              ctx.putImageData(imgData, 0, 0);
              const cTex = new THREE.CanvasTexture(cvs);
              cTex.colorSpace = tex.colorSpace;
              cTex.flipY = tex.flipY;
              cTex.wrapS = tex.wrapS;
              cTex.wrapT = tex.wrapT;
              cTex.needsUpdate = true;
              chromeBadgeTexMap.set(tex.uuid, cTex);
              return cTex;
            } catch (_) {
              return tex;
            }
          };

          const makeLightClone = (mat, hex) => {
            const cm = mat.clone();
            if (cm.map) cm.emissiveMap = cm.map;
            cm.emissive = new THREE.Color(hex);
            cm.emissiveIntensity = 0;
            cm.side = THREE.FrontSide;
            return cm;
          };

          const lightMatsByNode = new Map();
          const getLightMat = (key, origMat, hex) => {
            const cacheKey = key + "_" + origMat.uuid;
            if (!lightMatsByNode.has(cacheKey)) {
              lightMatsByNode.set(cacheKey, makeLightClone(origMat, hex));
            }
            return lightMatsByNode.get(cacheKey);
          };

          rawScene.traverse((obj) => {
            if (!obj.isMesh || !obj.material) return;
            obj.castShadow = false;
            obj.receiveShadow = false;

            const nName = (obj.name || "").toLowerCase();
            let pName = nName;
            let cur = obj;
            while (cur && cur !== rawScene) {
              const cn = (cur.name || "").toLowerCase();
              if (
                cn.startsWith("headlight") || cn.startsWith("taillight") || cn.startsWith("brakelight") ||
                cn.startsWith("reversinglight") || cn.startsWith("indicator") || cn === "drl" ||
                cn.startsWith("extra_1") || cn.startsWith("extra_2") || cn === "dials"
              ) {
                pName = cn;
                break;
              }
              cur = cur.parent;
            }

            // Hide blank license plate meshes per vehicle rule
            if (pName.startsWith("extra_1") || pName.startsWith("extra_2")) {
              obj.visible = false;
              return;
            }

            const origMat = obj.material;
            const mName = (origMat.name || "").toLowerCase();

            if (wheelSet.has(obj)) {
              // Mirrored right-side wheels use scale [-1,1,1]; DoubleSide ensures solid outer faces
              origMat.side = THREE.DoubleSide;
              return;
            }

            if (pName === "extra_2" && mName === "vehicle_decal") {
              return bodyPaintMat;
            }
            if (mName === "vehicle_paint1") {
              obj.material = stealthMat;
              shellMeshes.push(obj);
              return;
            }
            if (mName === "vehicle_badges") {
              const newTex = origMat.map ? getChromeBadgeTex(origMat.map) : null;
              if (newTex && newTex !== origMat.map) {
                origMat.map = newTex;
                origMat.emissiveMap = newTex;
                origMat.emissive = new THREE.Color(0xffffff);
                origMat.emissiveIntensity = 0.55;
              }
              origMat.vertexColors = false;
              origMat.alphaTest = 0.15;
              origMat.transparent = true;
              origMat.metalness = 0.15;
              origMat.roughness = 0.28;
              if (envTex) { origMat.envMap = envTex; origMat.envMapIntensity = 1.05; }
              origMat.side = THREE.DoubleSide;
              origMat.needsUpdate = true;
              shellMeshes.push(obj);
              return;
            }
            if (mName === "spec") {
              origMat.metalness = 0.88;
              origMat.roughness = 0.18;
              if (envTex) { origMat.envMap = envTex; origMat.envMapIntensity = 1.35; }
              shellMeshes.push(obj);
              return;
            }
            if (steerSet.has(obj) && mName === "vehicle_mesh") {
              obj.material = new THREE.MeshStandardMaterial({
                color: 0xe6ecf4,
                metalness: 0.94,
                roughness: 0.14,
                emissive: new THREE.Color(0x334155),
                emissiveIntensity: 0.14,
                envMap: envTex,
                envMapIntensity: 1.85,
                side: THREE.DoubleSide,
              });
              parts.custom.envReflectiveMats.push(obj.material);
              shellMeshes.push(obj);
              return;
            }
            if (mName === "vehicle_mesh") {
              origMat.roughness = 0.42;
              origMat.metalness = 0.28;
              if (envTex) { origMat.envMap = envTex; origMat.envMapIntensity = 0.85; }
              shellMeshes.push(obj);
              return;
            }
            if (mName === "vehicle_interior2") {
              origMat.roughness = 0.48;
              origMat.metalness = 0.14;
              if (envTex) { origMat.envMap = envTex; origMat.envMapIntensity = 0.65; }
            }
            if (mName === "vehicle_vehglass") {
              const samplerDiff = origMat.userData && origMat.userData.samplers && origMat.userData.samplers.DiffuseSampler;
              if (samplerDiff === "glass_red") {
                origMat.transparent = true;
                origMat.opacity = 0.78;
                origMat.roughness = 0.08;
                origMat.depthWrite = false;
                if (envTex) { origMat.envMap = envTex; origMat.envMapIntensity = 1.1; }
                shellMeshes.push(obj);
                return;
              }
              const posAttr = obj.geometry && obj.geometry.attributes && obj.geometry.attributes.position;
              const idxAttr = obj.geometry && obj.geometry.index;
              if (posAttr && idxAttr && obj.geometry.boundingBox == null) obj.geometry.computeBoundingBox();
              if (posAttr && idxAttr && obj.geometry.boundingBox && obj.geometry.boundingBox.min.z < -1.65 && obj.geometry.boundingBox.max.z > -1.0) {
                const winIdx = [];
                const lensIdx = [];
                for (let k = 0; k < idxAttr.count; k += 3) {
                  const a = idxAttr.getX(k), b = idxAttr.getX(k + 1), c = idxAttr.getX(k + 2);
                  const avgZ = (posAttr.getZ(a) + posAttr.getZ(b) + posAttr.getZ(c)) / 3;
                  if (avgZ < -1.65) lensIdx.push(a, b, c);
                  else winIdx.push(a, b, c);
                }
                if (lensIdx.length > 0 && winIdx.length > 0) {
                  const lensGeo = obj.geometry.clone();
                  lensGeo.setIndex(lensIdx);
                  const headLensMat = new THREE.MeshPhysicalMaterial({
                    color: 0x0d1117,
                    transparent: true,
                    opacity: 0.16,
                    metalness: 0.15,
                    roughness: 0.02,
                    clearcoat: 1.0,
                    clearcoatRoughness: 0.02,
                    envMap: envTex,
                    envMapIntensity: 1.85,
                    depthWrite: false,
                    side: THREE.DoubleSide,
                  });
                  const lensMesh = new THREE.Mesh(lensGeo, headLensMat);
                  lensMesh.name = (obj.name || "glass") + "_headlens";
                  lensMesh.renderOrder = 3;
                  obj.parent.add(lensMesh);
                  shellMeshes.push(lensMesh);

                  obj.geometry.setIndex(winIdx);
                }
              }
              obj.material = clearGlassMat;
              obj.userData.baseGlassOpacity = 0.99;
              obj.renderOrder = 3;
              glassMeshes.push(obj);
              return;
            }
            if (mName === "vehicle_dash_emissive" || pName === "dials") {
              if (pName === "dials") {
                obj.visible = false;
                obj.updateMatrixWorld(true);
                const dBox = new THREE.Box3().setFromObject(obj);
                const dCtr = dBox.getCenter(new THREE.Vector3());
                const dSz = dBox.getSize(new THREE.Vector3());
                const clusterPlane = new THREE.Mesh(
                  new THREE.PlaneGeometry(Math.max(0.298, dSz.x * 1.12), Math.max(0.098, dSz.y * 1.22)),
                  new THREE.MeshBasicMaterial({ map: parts.cluster.tex })
                );
                carRoot.updateMatrixWorld(true);
                clusterPlane.position.copy(carRoot.worldToLocal(dCtr.clone()));
                clusterPlane.position.y += 0.002;
                clusterPlane.position.z += 0.036;
                clusterPlane.rotation.x = -0.06;
                carRoot.add(clusterPlane);
                interiorMeshes.push(clusterPlane);
                parts.clusterPlane = clusterPlane;
                return;
              }
              if (origMat.map) origMat.emissiveMap = origMat.map;
              origMat.color.setHex(0xe2e8f0);
              origMat.emissive = new THREE.Color(0xcbd5e1);
              origMat.emissiveIntensity = 0.65;
              shellMeshes.push(obj);
              return;
            }
            if (mName === "vehicle_lightsemissive") {
              if (pName.startsWith("headlight")) {
                const lm = getLightMat("head", origMat, 0xfff0dd);
                obj.material = lm;
                if (!headMats.includes(lm)) headMats.push(lm);
              } else if (pName === "drl") {
                const lm = getLightMat("drl", origMat, 0xeef6ff);
                obj.material = lm;
                if (!drlMats.includes(lm)) drlMats.push(lm);
              } else if (pName.startsWith("taillight")) {
                const lm = getLightMat("tail", origMat, 0xff1e1e);
                obj.material = lm;
                if (!tailMats.includes(lm)) tailMats.push(lm);
                if (!brakeMats.includes(lm)) brakeMats.push(lm);
              } else if (pName.startsWith("brakelight")) {
                const lm = getLightMat("brake", origMat, 0xff1a1a);
                obj.material = lm;
                if (!brakeMats.includes(lm)) brakeMats.push(lm);
              } else if (pName.startsWith("reversinglight")) {
                const lm = getLightMat("rev", origMat, 0xffffff);
                obj.material = lm;
                if (!reverseMats.includes(lm)) reverseMats.push(lm);
              } else if (pName.startsWith("indicator_l")) {
                const lm = getLightMat("indL", origMat, 0xf59e0b);
                obj.material = lm;
                if (!indLeftMats.includes(lm)) indLeftMats.push(lm);
              } else if (pName.startsWith("indicator_r")) {
                const lm = getLightMat("indR", origMat, 0xf59e0b);
                obj.material = lm;
                if (!indRightMats.includes(lm)) indRightMats.push(lm);
              }
              shellMeshes.push(obj);
              return;
            }

            shellMeshes.push(obj);
          });

          // Mount Scorpio-N central infotainment/radio touchscreen inside S11 center dashboard bezel
          {
            const infoMat = new THREE.MeshStandardMaterial({
              map: parts.infotainment.tex,
              emissive: 0xffffff,
              emissiveMap: parts.infotainment.tex,
              emissiveIntensity: 0.94,
              roughness: 0.15,
              metalness: 0.05,
            });
            const infoPlane = new THREE.Mesh(
              new THREE.PlaneGeometry(0.236, 0.125),
              infoMat
            );
            infoPlane.position.set(-0.02588, 0.34123, -0.5536);
            infoPlane.rotation.x = -0.0420;
            infoPlane.renderOrder = 1;
            rawScene.add(infoPlane);
            interiorMeshes.push(infoPlane);
            parts.infoPlane = infoPlane;
            parts.custom.infoMat = infoMat;
            parts.custom.isScorpioDisplay = true;
          }

          // Mount all 4 wheels cleanly at (0,0,0) of each corner's spinGroup
          const wheelMounts = [null, null, null, null];
          const mountWheel = (wNode, cornerIdx) => {
            if (!wNode) return;
            const c = corners[cornerIdx];
            c.spinGroup.updateMatrixWorld(true);
            wNode.updateMatrixWorld(true);
            const wQuat = new THREE.Quaternion();
            const wScale = new THREE.Vector3();
            wNode.getWorldQuaternion(wQuat);
            wNode.getWorldScale(wScale);
            const mount = new THREE.Group();
            mount.quaternion.copy(wQuat);
            mount.scale.copy(wScale);
            c.spinGroup.add(mount);
            const chList = wNode.children.slice();
            for (const ch of chList) {
              // Keep only the outer tyre mesh (diameter ~0.82m); discard original rim/brake meshes
              if (ch.isMesh && ch.geometry) {
                ch.geometry.computeBoundingBox();
                const bb = ch.geometry.boundingBox;
                const rY = bb ? (bb.max.y - bb.min.y) * 0.5 : 0;
                const rZ = bb ? (bb.max.z - bb.min.z) * 0.5 : 0;
                const diam = Math.max(rY, rZ) * 2;
                if (diam < 0.65) continue;
                // Normalize any slight ovality, widen tyre for muscular stance, and remap inner bead for low-profile 23" alloy
                if (rY > 0 && rZ > 0) {
                  const rAvg = (rY + rZ) * 0.5;
                  const cY = (bb.max.y + bb.min.y) * 0.5;
                  const cZ = (bb.max.z + bb.min.z) * 0.5;
                  const sy = rAvg / rY;
                  const sz = rAvg / rZ;
                  ch.scale.set(ch.scale.x * 1.18, ch.scale.y * sy, ch.scale.z * sz);
                  ch.position.y -= cY * sy;
                  ch.position.z -= cZ * sz;
                  const posAttr = ch.geometry.attributes && ch.geometry.attributes.position;
                  const normAttr = ch.geometry.attributes && ch.geometry.attributes.normal;
                  if (posAttr && !ch.geometry.userData._s11LowProf2) {
                    ch.geometry.userData._s11LowProf2 = true;
                    // 1. De-tilt any baked-in toe/camber in (x vs y,z) so tyre spins with zero lateral wobble
                    let sumY = 0, sumZ = 0, sumX = 0, sumYY = 0, sumZZ = 0, sumYZ = 0, sumXY = 0, sumXZ = 0, nFit = 0;
                    for (let vi = 0; vi < posAttr.count; vi++) {
                      const vy = (posAttr.getY(vi) - cY) * sy;
                      const vz = (posAttr.getZ(vi) - cZ) * sz;
                      const rr = Math.hypot(vy, vz);
                      if (rr > 0.36) {
                        const vx = posAttr.getX(vi);
                        sumX += vx; sumY += vy; sumZ += vz;
                        sumYY += vy * vy; sumZZ += vz * vz; sumYZ += vy * vz;
                        sumXY += vx * vy; sumXZ += vx * vz;
                        nFit++;
                      }
                    }
                    if (nFit > 16) {
                      const mY = sumY / nFit, mZ = sumZ / nFit, mX = sumX / nFit;
                      const sYY = sumYY - nFit * mY * mY;
                      const sZZ = sumZZ - nFit * mZ * mZ;
                      const sYZ = sumYZ - nFit * mY * mZ;
                      const sXY = sumXY - nFit * mX * mY;
                      const sXZ = sumXZ - nFit * mX * mZ;
                      const det = sYY * sZZ - sYZ * sYZ;
                      if (Math.abs(det) > 1e-9) {
                        const slopeY = (sXY * sZZ - sXZ * sYZ) / det;
                        const slopeZ = (sXZ * sYY - sXY * sYZ) / det;
                        const deTiltEuler = new THREE.Euler(0, -Math.atan(slopeZ), Math.atan(slopeY), "XYZ");
                        const deTiltQ = new THREE.Quaternion().setFromEuler(deTiltEuler);
                        const tmpV = new THREE.Vector3();
                        for (let vi = 0; vi < posAttr.count; vi++) {
                          tmpV.set(posAttr.getX(vi), (posAttr.getY(vi) - cY) * sy, (posAttr.getZ(vi) - cZ) * sz);
                          tmpV.applyQuaternion(deTiltQ);
                          posAttr.setXYZ(vi, tmpV.x, cY + tmpV.y / sy, cZ + tmpV.z / sz);
                          if (normAttr) {
                            tmpV.set(normAttr.getX(vi), normAttr.getY(vi), normAttr.getZ(vi)).applyQuaternion(deTiltQ).normalize();
                            normAttr.setXYZ(vi, tmpV.x, tmpV.y, tmpV.z);
                          }
                        }
                        if (normAttr) normAttr.needsUpdate = true;
                      }
                    }
                    // 2. Remap inner bead to fit 23" chrome alloy cleanly & make outer profile concentric
                    let rMin = Infinity, rMax = 0;
                    for (let vi = 0; vi < posAttr.count; vi++) {
                      const dy = (posAttr.getY(vi) - cY) * sy;
                      const dz = (posAttr.getZ(vi) - cZ) * sz;
                      const rr = Math.hypot(dy, dz);
                      if (rr < rMin) rMin = rr;
                      if (rr > rMax) rMax = rr;
                    }
                    const targetBeadR = 0.308 / Math.max(0.5, wScale.y || 1);
                    if (rMin > 0.05 && rMin < targetBeadR && rMax > targetBeadR + 0.05) {
                      for (let vi = 0; vi < posAttr.count; vi++) {
                        const dy = (posAttr.getY(vi) - cY) * sy;
                        const dz = (posAttr.getZ(vi) - cZ) * sz;
                        const rr = Math.hypot(dy, dz);
                        if (rr > 0.001 && rr < rMax - 0.002) {
                          const t = (rr - rMin) / (rMax - rMin);
                          const newR = targetBeadR + t * (rMax - targetBeadR);
                          const f = newR / rr;
                          posAttr.setY(vi, cY + (dy * f) / sy);
                          posAttr.setZ(vi, cZ + (dz * f) / sz);
                        }
                      }
                    }
                    posAttr.needsUpdate = true;
                    ch.geometry.computeBoundingBox();
                    ch.geometry.computeBoundingSphere();
                  }
                }
              }
              mount.add(ch);
            }
            if (wNode.geometry && !wNode.children.length) {
              const wm = new THREE.Mesh(wNode.geometry, wNode.material);
              mount.add(wm);
              wNode.visible = false;
            }
            if (wNode.parent) wNode.parent.remove(wNode);
            c.spinGroup.updateMatrixWorld(true);
            const mBox = new THREE.Box3().setFromObject(mount);
            if (!mBox.isEmpty()) {
              const mCenterW = mBox.getCenter(new THREE.Vector3());
              const spinPosW = c.spinGroup.getWorldPosition(new THREE.Vector3());
              const offL = c.spinGroup.worldToLocal(spinPosW.clone()).sub(c.spinGroup.worldToLocal(mCenterW.clone()));
              mount.position.add(offL);
            }
            wheelMounts[cornerIdx] = mount;
          };

          mountWheel(wLF, 0);
          mountWheel(wRF, 1);
          mountWheel(wLR, 2);
          mountWheel(wRR, 3);

          // Load chrome 5-spoke alloy rim GLB ONCE and share geometry/materials across all 4 wheels
          loadGlbResilient(
            loader,
            "assets/vehicles/s11_alloy_5spoke.glb",
            "Scorpio S11 5-Spoke Chrome Alloy",
            4988280,
            (alloyGltf) => {
              setModelLoadStatus(null);
              const alloyScene = alloyGltf.scene;
              alloyScene.updateMatrixWorld(true);
              const invAlloy = new THREE.Matrix4().copy(alloyScene.matrixWorld).invert();
              const relM = new THREE.Matrix4(), nMatM = new THREE.Matrix3(), tv = new THREE.Vector3();
              const byMat = new Map();
              alloyScene.traverse((o) => {
                if (!o.isMesh || !o.material || !o.geometry) return;
                const m = o.material;
                if (!byMat.has(m.uuid)) {
                  const chromeMat = new THREE.MeshPhysicalMaterial({
                    color: 0xe6ecf5,
                    metalness: 0.88,
                    roughness: 0.08,
                    clearcoat: 1.0,
                    clearcoatRoughness: 0.04,
                    envMap: envTex || null,
                    envMapIntensity: 3.2,
                    emissive: new THREE.Color(0x94a3b8),
                    emissiveIntensity: 0.06,
                    side: THREE.DoubleSide,
                  });

                  byMat.set(m.uuid, { mat: chromeMat, list: [] });
                }
                byMat.get(m.uuid).list.push(o);
              });
              const mergedGroup = new THREE.Group();
              byMat.forEach(({ mat, list }) => {
                let totV = 0, totI = 0;
                for (const m of list) {
                  const g = m.geometry;
                  totV += g.attributes.position.count;
                  totI += g.index ? g.index.count : g.attributes.position.count;
                }
                const pos = new Float32Array(totV * 3), norm = new Float32Array(totV * 3), uv = new Float32Array(totV * 2);
                const idx = new (totV > 65535 ? Uint32Array : Uint16Array)(totI);
                let vo = 0, io = 0;
                for (const m of list) {
                  const g = m.geometry;
                  relM.multiplyMatrices(invAlloy, m.matrixWorld);
                  nMatM.getNormalMatrix(relM);
                  const flip = relM.determinant() < 0;
                  const pa = g.attributes.position, na = g.attributes.normal, ua = g.attributes.uv, gi = g.index;
                  for (let v = 0; v < pa.count; v++) {
                    tv.fromBufferAttribute(pa, v).applyMatrix4(relM);
                    pos[(vo + v) * 3] = tv.x; pos[(vo + v) * 3 + 1] = tv.y; pos[(vo + v) * 3 + 2] = tv.z;
                    if (na) {
                      tv.fromBufferAttribute(na, v).applyMatrix3(nMatM).normalize();
                      norm[(vo + v) * 3] = tv.x; norm[(vo + v) * 3 + 1] = tv.y; norm[(vo + v) * 3 + 2] = tv.z;
                    }
                    if (ua) { uv[(vo + v) * 2] = ua.getX(v); uv[(vo + v) * 2 + 1] = ua.getY(v); }
                  }
                  const cnt = gi ? gi.count : pa.count;
                  for (let k = 0; k < cnt; k += 3) {
                    const a0 = gi ? gi.getX(k) : k;
                    const a1 = gi ? gi.getX(k + 1) : k + 1;
                    const a2 = gi ? gi.getX(k + 2) : k + 2;
                    idx[io++] = vo + a0;
                    idx[io++] = vo + (flip ? a2 : a1);
                    idx[io++] = vo + (flip ? a1 : a2);
                  }
                  vo += pa.count;
                }
                const mg = new THREE.BufferGeometry();
                mg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
                mg.setAttribute("normal", new THREE.BufferAttribute(norm, 3));
                mg.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
                mg.setIndex(new THREE.BufferAttribute(idx, 1));
                const mm = new THREE.Mesh(mg, mat);
                mm.castShadow = false;
                mm.receiveShadow = false;
                mergedGroup.add(mm);
              });
              const aBox = new THREE.Box3().setFromObject(mergedGroup);
              const aCtr = aBox.getCenter(new THREE.Vector3());
              const aSz = aBox.getSize(new THREE.Vector3());
              const alloyUnit = new THREE.Group();
              mergedGroup.position.set(-aCtr.x, -aCtr.y, -aCtr.z);
              alloyUnit.add(mergedGroup);
              const radScale = aSz.y > 0 ? (0.668 / aSz.y) : 0.673;
              const widthScale = aSz.x > 0 ? (0.312 / aSz.x) : 0.625;
              alloyUnit.scale.set(widthScale, radScale, radScale);
              // 5spokebest.glb has outer spoke face on -X; orient -X outward on left (-X) and right (+X)
              for (let i = 0; i < 4; i++) {
                if (corners[i] && corners[i].spinGroup) {
                  const rimClone = alloyUnit.clone(true);
                  rimClone.rotation.y = (i % 2 === 0) ? 0 : Math.PI;
                  corners[i].spinGroup.add(rimClone);
                }
              }
            },
            (err) => {
              console.warn("Failed to load s11_alloy_5spoke.glb:", err);
            }
          );

          // Wire Steering Wheel pivot (tilted -26.7° around X to match Scorpio S11 column axis)
          if (steerNode && steerNode.parent) {
            const sParent = steerNode.parent;
            sParent.updateMatrixWorld(true);
            const sBox = new THREE.Box3().setFromObject(steerNode);
            const sCenterW = sBox.getCenter(new THREE.Vector3());
            const steerPivot = new THREE.Group();
            steerPivot.position.copy(sParent.worldToLocal(sCenterW.clone()));
            steerPivot.rotation.x = -0.466;
            sParent.add(steerPivot);
            steerPivot.attach(steerNode);
            parts.steeringWheel = steerPivot;
            parts.steeringAxis = "z";
            parts.steeringDir = 1;
          }

          // Compact Red & Blue Police Grille LED Strobe Modules (Scorpio S11 exclusive)
          const strobeGroup = new THREE.Group();
          const housingMat = new THREE.MeshStandardMaterial({ color: 0x111418, roughness: 0.45, metalness: 0.35 });
          const redLedMat = new THREE.MeshStandardMaterial({ color: 0x3b0808, emissive: 0xff1111, emissiveIntensity: 0, roughness: 0.2, metalness: 0.1 });
          const blueLedMat = new THREE.MeshStandardMaterial({ color: 0x08193b, emissive: 0x1a75ff, emissiveIntensity: 0, roughness: 0.2, metalness: 0.1 });
          const glowCanvas = document.createElement("canvas");
          glowCanvas.width = 64;
          glowCanvas.height = 64;
          const gCtx = glowCanvas.getContext("2d");
          const grad = gCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
          grad.addColorStop(0, "rgba(255,255,255,0.95)");
          grad.addColorStop(0.35, "rgba(255,255,255,0.45)");
          grad.addColorStop(1, "rgba(255,255,255,0)");
          gCtx.fillStyle = grad;
          gCtx.fillRect(0, 0, 64, 64);
          const glowTex = new THREE.CanvasTexture(glowCanvas);
          const redGlowMat = new THREE.MeshBasicMaterial({ map: glowTex, color: 0xff2222, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
          const blueGlowMat = new THREE.MeshBasicMaterial({ map: glowTex, color: 0x2288ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
          const podGeo = new THREE.BoxGeometry(0.18, 0.042, 0.036);
          const ledGeo = new THREE.BoxGeometry(0.156, 0.028, 0.014);
          const glowGeo = new THREE.PlaneGeometry(0.42, 0.24);

          const makeStrobePod = (xPos, ledMat, glowMat) => {
            const pod = new THREE.Group();
            pod.position.set(xPos, 0.185, -2.29);
            const housing = new THREE.Mesh(podGeo, housingMat);
            const led = new THREE.Mesh(ledGeo, ledMat);
            led.position.z = -0.016;
            const glow = new THREE.Mesh(glowGeo, glowMat);
            glow.position.z = -0.028;
            glow.rotation.y = Math.PI;
            pod.add(housing, led, glow);
            strobeGroup.add(pod);
          };
          makeStrobePod(-0.24, redLedMat, redGlowMat);
          makeStrobePod(0.24, blueLedMat, blueGlowMat);

          const strobeLight = new THREE.PointLight(0xff1a1a, 0, 8.5, 1.8);
          strobeLight.position.set(0, 0.185, -2.50);
          strobeGroup.add(strobeLight);
          carRoot.add(strobeGroup);
          parts.custom.policeStrobe = {
            redMat: redLedMat,
            blueMat: blueLedMat,
            redGlow: redGlowMat,
            blueGlow: blueGlowMat,
            pointLight: strobeLight,
          };

          if (typeof onReady === "function") onReady(parts);
          resolve(parts);
        },
        (err) => {
          setModelLoadStatus("Failed to load Mahindra Scorpio S11 — please refresh", 100);
          console.error("Failed to load scorpio_s11.glb:", err);
          reject(err);
        }
      );
    });
    return parts;
  }

  /**
   * Build the Mahindra XUV 7XO from assets/vehicles/xuv_7xo.glb (.gz)
   * Preserves original materials, interior, panoramic display, steering wheel, and 4 centered wheels.
   */
  function buildXuv7xoModel(carRoot, spec, assets, onReady) {
    const buildGen = _buildGeneration;
    const bodyRoot = new THREE.Group();
    bodyRoot.position.y = spec.chassis.cgHeight;
    carRoot.add(bodyRoot);

    const chassisPivot = new THREE.Group();
    chassisPivot.position.y = -spec.chassis.cgHeight;
    bodyRoot.add(chassisPivot);

    const mechFrameGroup = new THREE.Group();
    mechFrameGroup.visible = false;
    bodyRoot.add(mechFrameGroup);

    const bodyTiltGroup = new THREE.Group();
    chassisPivot.add(bodyTiltGroup);

    const wb = spec.chassis.wheelbase;
    const frontX = wb * spec.chassis.frontWeightBias;
    const rearX = -(wb - frontX);
    const halfF = spec.chassis.trackFront * 0.5;
    const halfR = spec.chassis.trackRear * 0.5;

    const cornerCoords = [
      { name: "FL", x: frontX, y: halfF, r: spec.tires.front.radiusM },
      { name: "FR", x: frontX, y: -halfF, r: spec.tires.front.radiusM },
      { name: "RL", x: rearX, y: halfR, r: spec.tires.rear.radiusM },
      { name: "RR", x: rearX, y: -halfR, r: spec.tires.rear.radiusM },
    ];

    const corners = cornerCoords.map((cc) => {
      const hubGroup = new THREE.Group();
      hubGroup.position.set(-cc.y, cc.r, -cc.x);
      carRoot.add(hubGroup);
      const knuckleYaw = new THREE.Group();
      hubGroup.add(knuckleYaw);
      const knuckleCamber = new THREE.Group();
      knuckleYaw.add(knuckleCamber);
      const spinGroup = new THREE.Group();
      knuckleCamber.add(spinGroup);
      const rotorMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, metalness: 0.78, roughness: 0.35 });
      return {
        hubGroup, knuckleYaw, knuckleCamber, spinGroup, rotorMat,
        inboardLowerF: { x: 0, y: 0, z: 0 }, inboardLowerR: { x: 0, y: 0, z: 0 },
        inboardUpperF: { x: 0, y: 0, z: 0 }, inboardUpperR: { x: 0, y: 0, z: 0 },
        shockTower: { x: 0, y: 0, z: 0 },
        lowerArmF: new THREE.Object3D(), lowerArmR: new THREE.Object3D(),
        upperArmF: new THREE.Object3D(), upperArmR: new THREE.Object3D(),
        coilover: new THREE.Object3D(),
      };
    });

    const headMats = [];
    const drlMats = [];
    const brakeMats = [];
    const tailMats = [];
    const reverseMats = [];
    const indLeftMats = [];
    const indRightMats = [];
    const glassMeshes = [];
    const shellMeshes = [];
    const clusterCanvas = document.createElement("canvas");
    clusterCanvas.width = 1024;
    clusterCanvas.height = 400;
    const clusterCtx = clusterCanvas.getContext("2d");
    const clusterTex = new THREE.CanvasTexture(clusterCanvas);
    clusterTex.encoding = THREE.sRGBEncoding;
    clusterTex.anisotropy = 4;
    const cluster = { canvas: clusterCanvas, ctx: clusterCtx, tex: clusterTex, bgImg: null };

    const renderXuv7xoCluster = (p, sim) => {
      const c = p.cluster;
      if (!c || !c.ctx || !c.tex || !sim) return;
      const ctx = c.ctx;
      const W = c.canvas.width;
      const H = c.canvas.height;
      const drv = sim.drivetrain || {};

      if (c.bgImg) {
        // Crop original XUV 7XO cluster artwork from embedded w616_interior_speaker_display texture
        const iw = c.bgImg.naturalWidth || c.bgImg.width;
        const ih = c.bgImg.naturalHeight || c.bgImg.height;
        ctx.drawImage(c.bgImg, iw * 0.453, ih * 0.193, iw * 0.436, ih * 0.194, 0, 0, W, H);
      } else {
        ctx.fillStyle = "#06080c";
        ctx.fillRect(0, 0, W, H);
      }

      // Left Speedometer Dial (center ~194, 214)
      const spCx = 194, spCy = 214, spR = 118;
      ctx.fillStyle = "#050608";
      ctx.beginPath();
      ctx.arc(spCx, spCy, 66, 0, Math.PI * 2);
      ctx.fill();

      const spd = Math.max(0, Math.round(sim.speedKmh || 0));
      const spdFrac = M.clamp(spd / 220, 0, 1);
      const spAng = (135 + spdFrac * 270) * (Math.PI / 180);
      ctx.save();
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(spCx + Math.cos(spAng) * 70, spCy + Math.sin(spAng) * 70);
      ctx.lineTo(spCx + Math.cos(spAng) * (spR - 14), spCy + Math.sin(spAng) * (spR - 14));
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = "#f8fafc";
      ctx.font = "600 64px 'Segoe UI', Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(spd), spCx, spCy - 6);
      ctx.fillStyle = "#94a3b8";
      ctx.font = "500 18px 'Segoe UI', Arial, sans-serif";
      ctx.fillText("km/h", spCx, spCy + 36);

      // Right Tachometer Dial (center ~832, 214)
      const rpmCx = 832, rpmCy = 214, rpmR = 118;
      ctx.fillStyle = "#050608";
      ctx.beginPath();
      ctx.arc(rpmCx, rpmCy, 66, 0, Math.PI * 2);
      ctx.fill();

      const rpm = drv.rpm || 770;
      const rpmFrac = M.clamp(rpm / 7000, 0, 1);
      const rpmAng = (135 + rpmFrac * 270) * (Math.PI / 180);
      ctx.save();
      ctx.strokeStyle = rpm > 4200 ? "#ef4444" : "#f59e0b";
      ctx.lineWidth = 5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(rpmCx + Math.cos(rpmAng) * 70, rpmCy + Math.sin(rpmAng) * 70);
      ctx.lineTo(rpmCx + Math.cos(rpmAng) * (rpmR - 14), rpmCy + Math.sin(rpmAng) * (rpmR - 14));
      ctx.stroke();
      ctx.restore();

      const gearTxt = drv.gear === -1 ? "R" : drv.gear === 0 ? "N" : (sim.controls && sim.controls.gearboxMode === "manual" ? `M${drv.gear}` : `D${drv.gear}`);
      ctx.fillStyle = "#f8fafc";
      ctx.font = "600 58px 'Segoe UI', Arial, sans-serif";
      ctx.fillText(gearTxt, rpmCx, rpmCy - 4);
      ctx.fillStyle = "#94a3b8";
      ctx.font = "500 17px 'Segoe UI', Arial, sans-serif";
      ctx.fillText(`${Math.round(rpm)} RPM`, rpmCx, rpmCy + 38);

      // Center MID live telemetry strip
      ctx.fillStyle = "rgba(8, 11, 18, 0.92)";
      ctx.fillRect(365, 118, 296, 178);
      ctx.fillStyle = "#cbd5e1";
      ctx.font = "600 17px 'Segoe UI', Arial, sans-serif";
      ctx.fillText(`MODE: ${(drv.driveMode || "normal").toUpperCase()}`, 513, 148);
      ctx.fillStyle = "#f59e0b";
      ctx.font = "500 16px 'Segoe UI', Arial, sans-serif";
      ctx.fillText(`TRANSFER: ${drv.transferMode === "4H" ? "AWD" : (drv.transferMode || "AWD")}`, 513, 182);
      ctx.fillStyle = "#e2e8f0";
      ctx.fillText(`BOOST: ${(drv.boostBar || 0).toFixed(2)} bar · ${Math.round(drv.coolantTempC || 86)}°C`, 513, 218);
      ctx.fillStyle = "#94a3b8";
      ctx.font = "500 15px 'Segoe UI', Arial, sans-serif";
      ctx.fillText(`ODO ${(drv.odometerKm || 0).toFixed(1)} km`, 513, 256);

      c.tex.needsUpdate = true;
    };

    const infotainment = (typeof ApexSim !== "undefined" && ApexSim.ScorpioDisplays)
      ? ApexSim.ScorpioDisplays.createInfotainmentDisplay()
      : null;

    let _readyPromise = null;
    const parts = {
      bodyRoot,
      chassisPivot,
      bodyTiltGroup,
      mechFrameGroup,
      ready: () => _readyPromise || Promise.resolve(parts),
      bodyPaintMat: null,
      paintMat: null,
      corners,
      shellMeshes,
      glassMeshes,
      headLightMat: headMats,
      drlMat: drlMats,
      brakeLightMat: brakeMats,
      tailLightMat: tailMats,
      reverseLightMat: reverseMats,
      indLeftMat: indLeftMats,
      indRightMat: indRightMats,
      steeringWheel: null,
      steeringAxis: "z",
      steeringDir: 1,
      gearStickGroup: new THREE.Group(),
      cluster,
      infotainment,
      clusterPlane: null,
      infoPlane: null,
      forceVectorArrows: null,
      custom: { isScorpioDisplay: true },
    };

    const loader = new THREE.GLTFLoader();
    setModelLoadStatus("Loading Mahindra XUV 7XO 3D model: 0%", 2);
    const loadOne = (url, label, approxBytes) => new Promise((res, rej) => {
      loadGlbResilient(loader, url, label, approxBytes, res, rej);
    });
    _readyPromise = Promise.all([
      loadOne("assets/vehicles/xuv_7xo.glb", "Mahindra XUV 7XO", 30715000),
      loadOne("assets/vehicles/xuv_7xo_arch_1b.glb", "XUV 7XO Exterior Trim", 12251000).catch((e) => { console.warn("arch_1b load failed:", e); return null; }),
      loadOne("assets/vehicles/xuv_7xo_arch_1e.glb", "XUV 7XO Interior & Roof", 23016000).catch((e) => { console.warn("arch_1e load failed:", e); return null; }),
    ]).then(([gltf, arch1b, arch1e]) => {
      setModelLoadStatus(null);
      if (buildGen !== _buildGeneration) {
        return parts;
      }
      const rawScene = gltf.scene;
      bodyTiltGroup.add(rawScene);
      if (arch1b && arch1b.scene) bodyTiltGroup.add(arch1b.scene);
      if (arch1e && arch1e.scene) bodyTiltGroup.add(arch1e.scene);
      bodyTiltGroup.position.set(0, -0.05, 0.045);
      carRoot.updateMatrixWorld(true);

          const findExact = (name) => {
            let found = null;
            rawScene.traverse((o) => {
              if (!found && (o.name || "").toLowerCase() === name.toLowerCase()) found = o;
            });
            return found;
          };

          const wLF = findExact("wheel_lf_wheel");
          const wRF = findExact("wheel_rf_wheel");
          const wLR = findExact("wheel_lr_wheel");
          const wRR = findExact("wheel_rr_wheel");
          const steerNode = findExact("steeringwheel");

          const wheelSet = new Set();
          for (const wn of [wLF, wRF, wLR, wRR]) {
            if (wn) wn.traverse((o) => wheelSet.add(o));
          }
          const steerSet = new Set();
          if (steerNode) steerNode.traverse((o) => steerSet.add(o));

          const envTex = assets && assets.envTex ? assets.envTex : null;
          const stealthMat = new THREE.MeshPhysicalMaterial({
            color: new THREE.Color(spec.color || "#f4f6f8"),
            metalness: 0.20,
            roughness: 0.16,
            clearcoat: 0.96,
            clearcoatRoughness: 0.06,
            envMap: envTex,
            envMapIntensity: 1.25,
            side: THREE.FrontSide,
          });
          stealthMat.userData.scorpioS11BlackTuning = true;

          const clearGlassMat = new THREE.MeshPhysicalMaterial({
            color: 0x0b1118,
            transparent: true,
            opacity: 0.34,
            metalness: 0.12,
            roughness: 0.03,
            clearcoat: 1.0,
            clearcoatRoughness: 0.03,
            envMap: envTex,
            envMapIntensity: 1.50,
            depthWrite: false,
            side: THREE.DoubleSide,
          });
          clearGlassMat.userData.exteriorTintHex = 0x0b1118;
          clearGlassMat.userData.forceExteriorOpacity = 0.34;

          const lensGlassMat = new THREE.MeshPhysicalMaterial({
            color: 0x0d1117,
            transparent: true,
            opacity: 0.16,
            metalness: 0.15,
            roughness: 0.02,
            clearcoat: 1.0,
            clearcoatRoughness: 0.02,
            envMap: envTex,
            envMapIntensity: 1.85,
            depthWrite: false,
            side: THREE.DoubleSide,
          });

          const trimBlackMat = new THREE.MeshStandardMaterial({
            color: 0x14161a,
            metalness: 0.18,
            roughness: 0.42,
            envMap: envTex,
            envMapIntensity: 0.85,
            side: THREE.FrontSide,
          });

          const chromeMat = new THREE.MeshStandardMaterial({
            color: 0xd8dee6,
            metalness: 0.82,
            roughness: 0.18,
            envMap: envTex,
            envMapIntensity: 1.35,
            side: THREE.FrontSide,
          });

          parts.bodyPaintMat = stealthMat;
          parts.custom = { stealthMat, clearGlassMat, envReflectiveMats: [stealthMat, clearGlassMat, lensGlassMat, trimBlackMat, chromeMat], interiorMats: [], isScorpioDisplay: true, renderClusterFn: renderXuv7xoCluster };

          const makeLightClone = (origMat, hex) => {
            const cm = origMat.clone();
            if (cm.map) cm.emissiveMap = cm.map;
            cm.emissive = new THREE.Color(hex);
            cm.emissiveIntensity = 0;
            cm.side = THREE.FrontSide;
            return cm;
          };
          const lightMatsByNode = new Map();
          const getLightMat = (key, origMat, hex) => {
            const cacheKey = key + "_" + origMat.uuid;
            if (!lightMatsByNode.has(cacheKey)) {
              lightMatsByNode.set(cacheKey, makeLightClone(origMat, hex));
            }
            return lightMatsByNode.get(cacheKey);
          };

          const handleSingleMat = (obj, origMat, pName, nName) => {
            const mName = (origMat.name || "").toLowerCase();
            const samplerDiff = (origMat.userData && origMat.userData.samplers && origMat.userData.samplers.DiffuseSampler || "").toLowerCase();
            if (pName === "android" && samplerDiff === "w616_interior_speaker_display" && origMat.map && origMat.map.image && !cluster.bgImg) {
              cluster.bgImg = origMat.map.image;
            }

            if (pName === "extra_2" && mName === "vehicle_decal") {
              return bodyPaintMat;
            }
            if (mName === "vehicle_paint1") {
              return stealthMat;
            }
            if (mName === "vehicle_vehglass") {
              if (nName === "drl-glass" || nName === "braklightglass" || nName.startsWith("android_glass") || nName === "fglass" || pName.startsWith("headlight") || isNonWindowGlassTarget(obj, pName, nName)) {
                return lensGlassMat;
              }
              return clearGlassMat;
            }
            if (mName === "vehicle_lightsemissive") {
              if (pName.startsWith("headlight") || pName.startsWith("extralight")) {
                const lm = getLightMat("head", origMat, 0xfff4d6);
                lm.color.setHex(0x1f242d);
                lm.roughness = 0.20;
                lm.metalness = 0.55;
                if (!headMats.includes(lm)) headMats.push(lm);
                return lm;
              }
              if (pName === "drl") {
                const lm = getLightMat("drl", origMat, 0xf8fbff);
                lm.color.setHex(0xe2e8f0);
                lm.emissiveIntensity = 0.95;
                if (!drlMats.includes(lm)) drlMats.push(lm);
                return lm;
              }
              if (pName.startsWith("taillight") || pName === "tallight") {
                const lm = getLightMat("tail", origMat, 0xff1e1e);
                if (!tailMats.includes(lm)) tailMats.push(lm);
                return lm;
              }
              if (pName.startsWith("brakelig")) {
                const lm = getLightMat("brake", origMat, 0xff1a1a);
                if (!brakeMats.includes(lm)) brakeMats.push(lm);
                return lm;
              }
              if (pName.startsWith("indicator_l")) {
                const lm = getLightMat("indL", origMat, 0xff9800);
                if (!indLeftMats.includes(lm)) indLeftMats.push(lm);
                return lm;
              }
              if (pName.startsWith("indicator_r")) {
                const lm = getLightMat("indR", origMat, 0xff9800);
                if (!indRightMats.includes(lm)) indRightMats.push(lm);
                return lm;
              }
              if (pName === "indi" || pName === "ind") {
                const wp = new THREE.Vector3();
                obj.getWorldPosition(wp);
                const isLeft = wp.x < 0;
                const lm = getLightMat(isLeft ? "indL" : "indR", origMat, 0xff9800);
                if (isLeft && !indLeftMats.includes(lm)) indLeftMats.push(lm);
                if (!isLeft && !indRightMats.includes(lm)) indRightMats.push(lm);
                return lm;
              }
            }

            if (samplerDiff === "acx (1)") {
              return trimBlackMat;
            }
            // Repair missing embedded-sampler fallback grey ([0.8, 0.8, 0.8]) on unmapped spec/trim materials
            if (!origMat.map) {
              if (samplerDiff === "black") {
                return trimBlackMat;
              }
              if (samplerDiff === "grey" || (mName === "spec" && samplerDiff === "")) {
                return chromeMat;
              }
              if (samplerDiff === "vehicle_generic_smallspecmap" && (mName === "vehicle_mesh" || mName === "vehicle_detail2")) {
                return chromeMat;
              }
            }

            // Preserve original embedded textures (BROWN, beige, dinghyblack, d10black, ext_texture_w616, ACX (1), red, etc.)
            if (origMat.roughness !== undefined) {
              if (mName === "spec") {
                origMat.metalness = 0.65;
                origMat.roughness = 0.24;
                if (envTex) { origMat.envMap = envTex; origMat.envMapIntensity = 1.15; }
              } else if (mName === "vehicle_interior2" || mName === "vehicle_mesh") {
                origMat.roughness = Math.max(origMat.roughness || 0.55, 0.48);
                origMat.metalness = Math.min(origMat.metalness || 0.12, 0.15);
                if (envTex) { origMat.envMap = envTex; origMat.envMapIntensity = 0.65; }
                if (!parts.custom.interiorMats.includes(origMat)) parts.custom.interiorMats.push(origMat);
              }
              origMat.needsUpdate = true;
            }
            return origMat;
          };

          const processScene = (targetScene) => {
            if (!targetScene) return;
            targetScene.traverse((obj) => {
              if (!obj.isMesh || !obj.material) return;
              obj.castShadow = false;
              obj.receiveShadow = false;

              const nName = (obj.name || "").toLowerCase();
              let pName = nName;
              let cur = obj;
              while (cur && cur !== targetScene) {
                const cn = (cur.name || "").toLowerCase();
                if (
                  cn.startsWith("headlight") || cn.startsWith("taillight") || cn === "tallight" ||
                  cn.startsWith("brakelig") || cn.startsWith("indicator") || cn === "drl" ||
                  cn === "indi" || cn === "ind" || cn.startsWith("extralight") ||
                  cn.startsWith("extra_1") || cn === "android" || cn === "android_glass"
                ) {
                  pName = cn;
                  break;
                }
                cur = cur.parent;
              }

              if (pName.startsWith("extra_1")) {
                obj.visible = false;
                return;
              }

              // Raise ONLY the RHD driver's seat vertically by +3 cm (0.03 m)
              if (nName === "seats" && obj.geometry && obj.geometry.attributes && obj.geometry.attributes.position) {
                const pos = obj.geometry.attributes.position;
                let raised = false;
                for (let vi = 0; vi < pos.count; vi++) {
                  const vx = pos.getX(vi);
                  const vz = pos.getZ(vi);
                  if (vx > 0.12 && vz < 0.45) {
                    pos.setY(vi, pos.getY(vi) + 0.03);
                    raised = true;
                  }
                }
                if (raised) {
                  pos.needsUpdate = true;
                  obj.geometry.computeBoundingBox();
                  obj.geometry.computeBoundingSphere();
                }
              }

              if (wheelSet.has(obj)) {
                const matsArr = Array.isArray(obj.material) ? obj.material : [obj.material];
                for (const m of matsArr) {
                  if (m) {
                    m.side = THREE.DoubleSide;
                    m.needsUpdate = true;
                  }
                }
                return;
              }

              if (Array.isArray(obj.material)) {
                obj.material = obj.material.map((m) => handleSingleMat(obj, m, pName, nName));
              } else {
                obj.material = handleSingleMat(obj, obj.material, pName, nName);
              }

              if (obj.material === clearGlassMat) {
                obj.userData.baseGlassOpacity = 0.28;
                obj.renderOrder = 3;
                glassMeshes.push(obj);
              } else if (obj.material === lensGlassMat) {
                obj.renderOrder = 3;
                shellMeshes.push(obj);
              } else if (!steerSet.has(obj) && !nName.includes("_int") && nName !== "seats" && nName !== "carpet") {
                shellMeshes.push(obj);
              }
            });
          };
          processScene(rawScene);
          if (arch1b && arch1b.scene) processScene(arch1b.scene);
          if (arch1e && arch1e.scene) processScene(arch1e.scene);

          // Mount Scorpio-N style IND "RAO 0001" number plates flush on XUV 7XO front & rear recesses
          const plateAssets = getIndPlateAssets();
          if (plateAssets) {
            const frontPlate = new THREE.Mesh(plateAssets.plateGeo, plateAssets.plateMats);
            frontPlate.position.set(-0.022, -0.166, -2.346);
            frontPlate.rotation.y = Math.PI;
            frontPlate.scale.set(0.96, 0.96, 1.0);
            rawScene.add(frontPlate);

            const rearPlate = new THREE.Mesh(plateAssets.plateGeo, plateAssets.plateMats);
            rearPlate.position.set(-0.021, 0.329, 2.275);
            rearPlate.rotation.x = -0.16;
            rearPlate.scale.set(1.02, 1.08, 1.0);
            rawScene.add(rearPlate);
          }

          // Mount all 4 wheels cleanly at (0,0,0) of each corner's spinGroup (zero wobble)
          const mountWheel = (wNode, cornerIdx) => {
            if (!wNode) return;
            const c = corners[cornerIdx];
            c.spinGroup.updateMatrixWorld(true);
            wNode.updateMatrixWorld(true);
            const wQuat = new THREE.Quaternion();
            const wScale = new THREE.Vector3();
            wNode.getWorldQuaternion(wQuat);
            wNode.getWorldScale(wScale);
            const mount = new THREE.Group();
            mount.quaternion.copy(wQuat);
            mount.scale.copy(wScale).multiplyScalar(0.95);
            if (wNode.geometry) {
              const wm = new THREE.Mesh(wNode.geometry, wNode.material);
              wm.castShadow = false;
              wm.receiveShadow = false;
              mount.add(wm);
            }
            for (const ch of wNode.children.slice()) {
              mount.add(ch);
            }
            if (wNode.parent) wNode.parent.remove(wNode);
            c.spinGroup.add(mount);
          };

          mountWheel(wLF, 0);
          mountWheel(wRF, 1);
          mountWheel(wLR, 2);
          mountWheel(wRR, 3);

          // Wire Steering Wheel pivot (tilted -26.7° around X)
          if (steerNode && steerNode.parent) {
            const sParent = steerNode.parent;
            sParent.updateMatrixWorld(true);
            const sBox = new THREE.Box3().setFromObject(steerNode);
            const sCenterW = sBox.getCenter(new THREE.Vector3());
            const steerPivot = new THREE.Group();
            steerPivot.position.copy(sParent.worldToLocal(sCenterW.clone()));
            steerPivot.rotation.x = -0.466;
            sParent.add(steerPivot);
            steerPivot.attach(steerNode);
            parts.steeringWheel = steerPivot;
            parts.steeringAxis = "z";
            parts.steeringDir = 1;
          }

          // Mount live Instrument Cluster + Infotainment on XUV 7XO's panoramic `android` display
          const androidNode = findExact("android") || bodyTiltGroup;
          if (cluster && cluster.tex) {
            const clusterMat = new THREE.MeshStandardMaterial({
              map: cluster.tex,
              emissiveMap: cluster.tex,
              emissive: new THREE.Color(0xffffff),
              emissiveIntensity: 0.96,
              roughness: 0.25,
              metalness: 0.05,
            });
            const cPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.122), clusterMat);
            cPlane.position.set(0.345, 0.471, -0.668);
            cPlane.rotation.x = -0.21;
            androidNode.add(cPlane);
            parts.clusterPlane = cPlane;
            parts.custom.clusterMat = clusterMat;
          }
          if (infotainment && infotainment.tex) {
            const infoMat = new THREE.MeshStandardMaterial({
              map: infotainment.tex,
              emissiveMap: infotainment.tex,
              emissive: new THREE.Color(0xffffff),
              emissiveIntensity: 0.94,
              roughness: 0.24,
              metalness: 0.05,
            });
            const iPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.122), infoMat);
            iPlane.position.set(-0.025, 0.471, -0.668);
            iPlane.rotation.x = -0.21;
            androidNode.add(iPlane);
            parts.infoPlane = iPlane;
            parts.custom.infoMat = infoMat;
          }

          if (typeof onReady === "function") onReady(parts);
          return parts;
    }).catch((err) => {
      setModelLoadStatus("Failed to load Mahindra XUV 7XO — please refresh", 100);
      console.error("Failed to load xuv_7xo:", err);
      throw err;
    });
    return parts;
  }

  /**
   * Build the Hyundai Creta (1.5L Turbo-GDi) from assets/vehicles/hyundai_creta.glb (.gz)
   * Preserves Atlas White paint, panoramic sunroof, black alloys, red accents, original interior,
   * hrdash digital instrument cluster with live telemetry, and 4 centered wheels.
   */
  function buildCretaModel(carRoot, spec, assets, onReady) {
    const buildGen = _buildGeneration;
    const bodyRoot = new THREE.Group();
    bodyRoot.position.y = spec.chassis.cgHeight;
    carRoot.add(bodyRoot);

    const chassisPivot = new THREE.Group();
    chassisPivot.position.y = -spec.chassis.cgHeight;
    bodyRoot.add(chassisPivot);

    const mechFrameGroup = new THREE.Group();
    mechFrameGroup.visible = false;
    bodyRoot.add(mechFrameGroup);

    const bodyTiltGroup = new THREE.Group();
    chassisPivot.add(bodyTiltGroup);

    const wb = spec.chassis.wheelbase;
    const frontX = wb * spec.chassis.frontWeightBias;
    const rearX = -(wb - frontX);
    const halfF = spec.chassis.trackFront * 0.5;
    const halfR = spec.chassis.trackRear * 0.5;

    const cornerCoords = [
      { name: "FL", x: frontX, y: halfF, r: spec.tires.front.radiusM },
      { name: "FR", x: frontX, y: -halfF, r: spec.tires.front.radiusM },
      { name: "RL", x: rearX, y: halfR, r: spec.tires.rear.radiusM },
      { name: "RR", x: rearX, y: -halfR, r: spec.tires.rear.radiusM },
    ];

    const corners = cornerCoords.map((cc) => {
      const hubGroup = new THREE.Group();
      hubGroup.position.set(-cc.y, cc.r, -cc.x);
      carRoot.add(hubGroup);
      const knuckleYaw = new THREE.Group();
      hubGroup.add(knuckleYaw);
      const knuckleCamber = new THREE.Group();
      knuckleYaw.add(knuckleCamber);
      const spinGroup = new THREE.Group();
      knuckleCamber.add(spinGroup);
      const rotorMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, metalness: 0.78, roughness: 0.35 });
      return {
        hubGroup, knuckleYaw, knuckleCamber, spinGroup, rotorMat,
        inboardLowerF: { x: 0, y: 0, z: 0 }, inboardLowerR: { x: 0, y: 0, z: 0 },
        inboardUpperF: { x: 0, y: 0, z: 0 }, inboardUpperR: { x: 0, y: 0, z: 0 },
        shockTower: { x: 0, y: 0, z: 0 },
        lowerArmF: new THREE.Object3D(), lowerArmR: new THREE.Object3D(),
        upperArmF: new THREE.Object3D(), upperArmR: new THREE.Object3D(),
        coilover: new THREE.Object3D(),
      };
    });

    const headMats = [];
    const drlMats = [];
    const brakeMats = [];
    const tailMats = [];
    const reverseMats = [];
    const indLeftMats = [];
    const indRightMats = [];
    const glassMeshes = [];
    const shellMeshes = [];

    const clusterCanvas = document.createElement("canvas");
    clusterCanvas.width = 1024;
    clusterCanvas.height = 400;
    const clusterCtx = clusterCanvas.getContext("2d");
    const clusterTex = new THREE.CanvasTexture(clusterCanvas);
    clusterTex.encoding = THREE.sRGBEncoding;
    clusterTex.anisotropy = 4;
    const cluster = { canvas: clusterCanvas, ctx: clusterCtx, tex: clusterTex, bgImg: null };

    const renderCretaCluster = (p, sim) => {
      const c = p.cluster;
      if (!c || !c.ctx || !c.tex || !sim) return;
      const ctx = c.ctx;
      const W = c.canvas.width;
      const H = c.canvas.height;
      const drv = sim.drivetrain || {};

      if (c.bgImg) {
        ctx.drawImage(c.bgImg, 0, 0, W, H);
      } else {
        ctx.fillStyle = "#060910";
        ctx.fillRect(0, 0, W, H);
      }

      // Left Speedometer readout & blue-cyan sweep
      const spCx = 205, spCy = 215;
      ctx.fillStyle = "#040812";
      ctx.beginPath();
      ctx.arc(spCx, spCy, 74, 0, Math.PI * 2);
      ctx.fill();

      const spd = Math.max(0, Math.round(sim.speedKmh || 0));
      const spdFrac = M.clamp(spd / 220, 0, 1);
      const spAng = (135 + spdFrac * 270) * (Math.PI / 180);
      ctx.save();
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(spCx, spCy, 92, 135 * Math.PI / 180, spAng);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = "#f8fafc";
      ctx.font = "600 66px 'Segoe UI', Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(spd), spCx, spCy - 6);
      ctx.fillStyle = "#94a3b8";
      ctx.font = "500 18px 'Segoe UI', Arial, sans-serif";
      ctx.fillText("km/h", spCx, spCy + 38);

      // Right Tachometer readout & gear
      const rpmCx = 815, rpmCy = 215;
      ctx.fillStyle = "#040812";
      ctx.beginPath();
      ctx.arc(rpmCx, rpmCy, 74, 0, Math.PI * 2);
      ctx.fill();

      const rpm = drv.rpm || 750;
      const rpmFrac = M.clamp(rpm / 7000, 0, 1);
      const rpmAng = (135 + rpmFrac * 270) * (Math.PI / 180);
      ctx.save();
      ctx.strokeStyle = rpm > 6000 ? "#ef4444" : "#38bdf8";
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(rpmCx, rpmCy, 92, 135 * Math.PI / 180, rpmAng);
      ctx.stroke();
      ctx.restore();

      const gearTxt = drv.gear === -1 ? "R" : drv.gear === 0 ? "N" : (sim.controls && sim.controls.gearboxMode === "manual" ? `M${drv.gear}` : `D${drv.gear}`);
      ctx.fillStyle = "#f8fafc";
      ctx.font = "600 58px 'Segoe UI', Arial, sans-serif";
      ctx.fillText(gearTxt, rpmCx, rpmCy - 6);
      ctx.fillStyle = "#94a3b8";
      ctx.font = "500 17px 'Segoe UI', Arial, sans-serif";
      ctx.fillText(`${Math.round(rpm)} RPM`, rpmCx, rpmCy + 38);

      // Center MID live info
      ctx.fillStyle = "rgba(4, 8, 16, 0.90)";
      ctx.fillRect(365, 118, 294, 190);
      ctx.fillStyle = "#38bdf8";
      ctx.font = "600 18px 'Segoe UI', Arial, sans-serif";
      ctx.fillText(`CRETA · ${(drv.driveMode || "normal").toUpperCase()}`, 512, 152);
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "500 16px 'Segoe UI', Arial, sans-serif";
      ctx.fillText(`BOOST ${(drv.boostBar || 0).toFixed(2)} bar · ${Math.round(drv.coolantTempC || 86)}°C`, 512, 192);
      ctx.fillStyle = "#94a3b8";
      ctx.fillText(`ODO ${(drv.odometerKm || 0).toFixed(1)} km`, 512, 234);

      c.tex.needsUpdate = true;
    };

    const infotainment = (typeof ApexSim !== "undefined" && ApexSim.ScorpioDisplays)
      ? ApexSim.ScorpioDisplays.createInfotainmentDisplay()
      : null;

    let _readyPromise = null;
    const parts = {
      bodyRoot,
      chassisPivot,
      bodyTiltGroup,
      mechFrameGroup,
      ready: () => _readyPromise || Promise.resolve(parts),
      bodyPaintMat: null,
      paintMat: null,
      corners,
      shellMeshes,
      glassMeshes,
      headLightMat: headMats,
      drlMat: drlMats,
      brakeLightMat: brakeMats,
      tailLightMat: tailMats,
      reverseLightMat: reverseMats,
      indLeftMat: indLeftMats,
      indRightMat: indRightMats,
      steeringWheel: null,
      steeringAxis: "z",
      steeringDir: 1,
      gearStickGroup: new THREE.Group(),
      cluster,
      infotainment,
      clusterPlane: null,
      infoPlane: null,
      forceVectorArrows: null,
      custom: { isScorpioDisplay: true, renderClusterFn: renderCretaCluster },
    };

    const loader = new THREE.GLTFLoader();
    setModelLoadStatus("Loading Hyundai Creta 3D model: 0%", 2);
    _readyPromise = new Promise((resolve, reject) => {
      loadGlbResilient(
        loader,
        "assets/vehicles/hyundai_creta.glb",
        "Hyundai Creta",
        34580000,
        (gltf) => {
          setModelLoadStatus(null);
          if (buildGen !== _buildGeneration) {
            resolve(parts);
            return;
          }
          const rawScene = gltf.scene;
          bodyTiltGroup.add(rawScene);
          bodyTiltGroup.position.set(0, 0.222, 0.0);
          carRoot.updateMatrixWorld(true);

          const findExact = (name) => {
            let found = null;
            rawScene.traverse((o) => {
              if (!found && (o.name || "").toLowerCase() === name.toLowerCase()) found = o;
            });
            return found;
          };

          const wLF = findExact("wheel_lf_wheel");
          const wRF = findExact("wheel_rf_wheel");
          const wLR = findExact("wheel_lr_wheel");
          const wRR = findExact("wheel_rr_wheel");
          const steerNode = findExact("steeringwheel");

          const wheelSet = new Set();
          for (const wn of [wLF, wRF, wLR, wRR]) {
            if (wn) wn.traverse((o) => wheelSet.add(o));
          }
          const steerSet = new Set();
          if (steerNode) steerNode.traverse((o) => steerSet.add(o));

          const envTex = assets && assets.envTex ? assets.envTex : null;
          const stealthMat = new THREE.MeshPhysicalMaterial({
            color: new THREE.Color(spec.color || "#f4f6f8"),
            metalness: 0.16,
            roughness: 0.14,
            clearcoat: 0.98,
            clearcoatRoughness: 0.05,
            envMap: envTex,
            envMapIntensity: 1.35,
            side: THREE.FrontSide,
          });
          stealthMat.userData.scorpioS11BlackTuning = true;

          const clearGlassMat = new THREE.MeshPhysicalMaterial({
            color: 0x0b1118,
            transparent: true,
            opacity: 0.30,
            metalness: 0.12,
            roughness: 0.03,
            clearcoat: 1.0,
            clearcoatRoughness: 0.03,
            envMap: envTex,
            envMapIntensity: 1.55,
            depthWrite: false,
            side: THREE.DoubleSide,
          });
          clearGlassMat.userData.exteriorTintHex = 0x0b1118;
          clearGlassMat.userData.forceExteriorOpacity = 0.30;

          const lensGlassMat = new THREE.MeshPhysicalMaterial({
            color: 0x0d1117,
            transparent: true,
            opacity: 0.14,
            metalness: 0.16,
            roughness: 0.02,
            clearcoat: 1.0,
            clearcoatRoughness: 0.02,
            envMap: envTex,
            envMapIntensity: 1.90,
            depthWrite: false,
            side: THREE.DoubleSide,
          });

          const trimBlackMat = new THREE.MeshStandardMaterial({
            color: 0x161920,
            metalness: 0.20,
            roughness: 0.38,
            envMap: envTex,
            envMapIntensity: 0.95,
            side: THREE.FrontSide,
          });

          const rubberBlackMat = new THREE.MeshStandardMaterial({
            color: 0x22262e,
            metalness: 0.08,
            roughness: 0.72,
            envMap: envTex,
            envMapIntensity: 0.65,
            side: THREE.DoubleSide,
          });

          parts.bodyPaintMat = stealthMat;
          parts.custom = { stealthMat, clearGlassMat, envReflectiveMats: [stealthMat, clearGlassMat, lensGlassMat, trimBlackMat], interiorMats: [], cockpitEmissiveHex: 0x2a303c, cockpitEmissiveIntensity: 0.38, isScorpioDisplay: true, renderClusterFn: renderCretaCluster };

          const makeLightClone = (origMat, hex) => {
            const cm = origMat.clone();
            if (cm.map) cm.emissiveMap = cm.map;
            cm.emissive = new THREE.Color(hex);
            cm.emissiveIntensity = 0;
            cm.side = THREE.FrontSide;
            return cm;
          };
          const lightMatsByNode = new Map();
          const getLightMat = (key, origMat, hex) => {
            const cacheKey = key + "_" + origMat.uuid;
            if (!lightMatsByNode.has(cacheKey)) {
              lightMatsByNode.set(cacheKey, makeLightClone(origMat, hex));
            }
            return lightMatsByNode.get(cacheKey);
          };

          const handleSingleMat = (obj, origMat, pName, nName) => {
            const mName = (origMat.name || "").toLowerCase();
            const samplerDiff = (origMat.userData && origMat.userData.samplers && origMat.userData.samplers.DiffuseSampler || "").toLowerCase();

            if (samplerDiff === "hrdash" && origMat.map && origMat.map.image && !cluster.bgImg) {
              cluster.bgImg = origMat.map.image;
            }
            if (pName === "extra_2" && mName === "vehicle_decal") {
              return bodyPaintMat;
            }
            if (mName === "vehicle_paint1") {
              return stealthMat;
            }
            if (mName === "vehicle_paint2") {
              origMat.color.setHex(0x14161a);
              origMat.metalness = 0.35;
              origMat.roughness = 0.22;
              if (envTex) { origMat.envMap = envTex; origMat.envMapIntensity = 1.15; }
              origMat.needsUpdate = true;
              return origMat;
            }
            if (mName === "vehicle_vehglass") {
              if (nName === "gls" || isNonWindowGlassTarget(obj, pName, nName)) {
                return lensGlassMat;
              }
              return clearGlassMat;
            }
            if (mName === "vehicle_licenseplate" || nName === "plate") {
              return trimBlackMat;
            }
            if (mName === "vehicle_lightsemissive") {
              if (pName.startsWith("headlight")) {
                const lm = getLightMat("head", origMat, 0xfff4d6);
                if (!headMats.includes(lm)) headMats.push(lm);
                return lm;
              }
              if (pName.startsWith("taillight")) {
                const lm = getLightMat("tail", origMat, 0xff1e1e);
                if (!tailMats.includes(lm)) tailMats.push(lm);
                return lm;
              }
              if (pName.startsWith("brakelight")) {
                const lm = getLightMat("brake", origMat, 0xff1a1a);
                if (!brakeMats.includes(lm)) brakeMats.push(lm);
                return lm;
              }
              if (pName.startsWith("reversinglight")) {
                const lm = getLightMat("rev", origMat, 0xf8fafc);
                if (!reverseMats.includes(lm)) reverseMats.push(lm);
                return lm;
              }
              if (pName.startsWith("indicator_l")) {
                const lm = getLightMat("indL", origMat, 0xff9800);
                if (!indLeftMats.includes(lm)) indLeftMats.push(lm);
                return lm;
              }
              if (pName.startsWith("indicator_r")) {
                const lm = getLightMat("indR", origMat, 0xff9800);
                if (!indRightMats.includes(lm)) indRightMats.push(lm);
                return lm;
              }
            }

            if (!origMat.map) {
              if (samplerDiff === "vehicle_generic_tyrewallblack") {
                return rubberBlackMat;
              }
              if (samplerDiff === "boot_fabric_d" || mName === "vehicle_paint9") {
                return trimBlackMat;
              }
            }

            if (origMat.roughness !== undefined) {
              if (mName === "vehicle_interior2" || mName === "vehicle_mesh" || mName === "vehicle_detail2") {
                if (samplerDiff === "redhr") {
                  origMat.roughness = 0.28;
                  origMat.metalness = 0.15;
                  if (envTex) { origMat.envMap = envTex; origMat.envMapIntensity = 1.25; }
                } else {
                  origMat.roughness = 0.38;
                  origMat.metalness = 0.18;
                  if (envTex) { origMat.envMap = envTex; origMat.envMapIntensity = 1.45; }
                  // Balanced cabin visibility lift under shaded roof without washing out black leather/trim
                  if (samplerDiff === "mtbhrc" || samplerDiff === "black" || samplerDiff === "blck13hr") {
                    origMat.emissive = new THREE.Color(0x2a303c);
                    origMat.emissiveIntensity = 0.38;
                    if (origMat.map) origMat.emissiveMap = origMat.map;
                  } else if (!origMat.emissive || origMat.emissive.getHex() === 0) {
                    origMat.emissive = new THREE.Color(0x1b2028);
                    origMat.emissiveIntensity = 0.22;
                  }
                }
                if (!parts.custom.interiorMats.includes(origMat)) parts.custom.interiorMats.push(origMat);
              }
              origMat.needsUpdate = true;
            }
            return origMat;
          };

          rawScene.traverse((obj) => {
            if (!obj.isMesh || !obj.material) return;
            obj.castShadow = false;
            obj.receiveShadow = false;

            const nName = (obj.name || "").toLowerCase();
            if (nName.includes("hr&custo") || nName === "pxs&designs" || nName === "pipes&welds") {
              obj.visible = false;
              return;
            }

            let pName = nName;
            let cur = obj;
            while (cur && cur !== rawScene) {
              const cn = (cur.name || "").toLowerCase();
              if (
                cn.startsWith("headlight") || cn.startsWith("taillight") || cn.startsWith("brakelight") ||
                cn.startsWith("reversinglight") || cn.startsWith("indicator") || cn === "dials" || cn === "plate"
              ) {
                pName = cn;
                break;
              }
              cur = cur.parent;
            }

            // Raise ONLY the RHD driver's seat (seat1) vertically by +23 cm total (+16 cm above previous +7 cm)
            if (nName === "seat1" && obj.geometry && obj.geometry.attributes && obj.geometry.attributes.position) {
              const pos = obj.geometry.attributes.position;
              let raised = false;
              for (let vi = 0; vi < pos.count; vi++) {
                const vx = pos.getX(vi);
                const vz = pos.getZ(vi);
                if (vx > 0.12 && vz < 0.45) {
                  pos.setY(vi, pos.getY(vi) + 0.23);
                  raised = true;
                }
              }
              if (raised) {
                pos.needsUpdate = true;
                obj.geometry.computeBoundingBox();
                obj.geometry.computeBoundingSphere();
              }
            }

            if (wheelSet.has(obj)) {
              const matsArr = Array.isArray(obj.material) ? obj.material : [obj.material];
              const mapped = matsArr.map((m) => {
                if (!m) return m;
                const sd = (m.userData && m.userData.samplers && m.userData.samplers.DiffuseSampler || "").toLowerCase();
                if (!m.map && sd === "vehicle_generic_tyrewallblack") return rubberBlackMat;
                if (sd === "tirepzero_diff") {
                  m.color.setHex(0x3a3f4a);
                  m.roughness = 0.70;
                  m.metalness = 0.08;
                  if (envTex) { m.envMap = envTex; m.envMapIntensity = 0.70; }
                } else if (sd === "black") {
                  m.map = null;
                  m.color.setHex(0x4b5361);
                  m.roughness = 0.28;
                  m.metalness = 0.58;
                  m.emissive = new THREE.Color(0x181c24);
                  m.emissiveIntensity = 0.16;
                  if (envTex) { m.envMap = envTex; m.envMapIntensity = 1.70; }
                } else if (sd === "gta_chrome" || sd === "brake_disk") {
                  m.color.setHex(0xdce2ea);
                  m.roughness = 0.20;
                  m.metalness = 0.80;
                  if (envTex) { m.envMap = envTex; m.envMapIntensity = 1.75; }
                } else if (sd === "redhr") {
                  m.roughness = 0.28;
                  m.metalness = 0.20;
                  if (envTex) { m.envMap = envTex; m.envMapIntensity = 1.15; }
                }
                m.side = THREE.DoubleSide;
                m.needsUpdate = true;
                return m;
              });
              obj.material = Array.isArray(obj.material) ? mapped : mapped[0];
              return;
            }

            if (Array.isArray(obj.material)) {
              obj.material = obj.material.map((m) => handleSingleMat(obj, m, pName, nName));
            } else {
              obj.material = handleSingleMat(obj, obj.material, pName, nName);
            }

            if (obj.material === clearGlassMat) {
              obj.userData.baseGlassOpacity = 0.34;
              obj.renderOrder = 3;
              glassMeshes.push(obj);
            } else if (obj.material === lensGlassMat) {
              obj.renderOrder = 3;
              shellMeshes.push(obj);
            } else if (!steerSet.has(obj) && nName !== "seat" && nName !== "seat1") {
              shellMeshes.push(obj);
            }
          });

          // Mount all 4 wheels cleanly at (0,0,0) of each corner's spinGroup
          const mountWheel = (wNode, cornerIdx) => {
            if (!wNode) return;
            const c = corners[cornerIdx];
            c.spinGroup.updateMatrixWorld(true);
            wNode.updateMatrixWorld(true);
            const wQuat = new THREE.Quaternion();
            const wScale = new THREE.Vector3();
            wNode.getWorldQuaternion(wQuat);
            wNode.getWorldScale(wScale);
            const mount = new THREE.Group();
            mount.quaternion.copy(wQuat);
            mount.scale.copy(wScale).multiplyScalar(1.036);
            if (wNode.geometry) {
              const wm = new THREE.Mesh(wNode.geometry, wNode.material);
              wm.castShadow = false;
              wm.receiveShadow = false;
              mount.add(wm);
            }
            for (const ch of wNode.children.slice()) {
              mount.add(ch);
            }
            if (wNode.parent) wNode.parent.remove(wNode);
            c.spinGroup.add(mount);
          };

          mountWheel(wLF, 0);
          mountWheel(wRF, 1);
          mountWheel(wLR, 2);
          mountWheel(wRR, 3);

          // Wire Steering Wheel pivot
          if (steerNode && steerNode.parent) {
            const sParent = steerNode.parent;
            sParent.updateMatrixWorld(true);
            const sBox = new THREE.Box3().setFromObject(steerNode);
            const sCenterW = sBox.getCenter(new THREE.Vector3());
            const steerPivot = new THREE.Group();
            steerPivot.position.copy(sParent.worldToLocal(sCenterW.clone()));
            steerPivot.rotation.x = -0.466;
            sParent.add(steerPivot);
            steerPivot.attach(steerNode);
            parts.steeringWheel = steerPivot;
            parts.steeringAxis = "z";
            parts.steeringDir = 1;
          }

          // Mount Creta Instrument Cluster (hrdash live telemetry) & Infotainment
          if (cluster && cluster.tex) {
            const clusterMat = new THREE.MeshStandardMaterial({
              map: cluster.tex,
              emissiveMap: cluster.tex,
              emissive: new THREE.Color(0xffffff),
              emissiveIntensity: 0.96,
              roughness: 0.25,
              metalness: 0.05,
            });
            const cPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.11), clusterMat);
            cPlane.position.set(0.37, 0.315, -0.685);
            cPlane.rotation.x = -0.18;
            rawScene.add(cPlane);
            parts.clusterPlane = cPlane;
            parts.custom.clusterMat = clusterMat;
          }
          if (infotainment && infotainment.tex) {
            const infoMat = new THREE.MeshStandardMaterial({
              map: infotainment.tex,
              emissiveMap: infotainment.tex,
              emissive: new THREE.Color(0xffffff),
              emissiveIntensity: 0.94,
              roughness: 0.24,
              metalness: 0.05,
            });
            const iPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.29, 0.11), infoMat);
            iPlane.position.set(0.03, 0.315, -0.685);
            iPlane.rotation.x = -0.18;
            rawScene.add(iPlane);
            parts.infoPlane = iPlane;
            parts.custom.infoMat = infoMat;
          }

          // Mount IND "RAO 0001" plates front & rear
          const plateAssets = getIndPlateAssets();
          if (plateAssets) {
            const frontPlate = new THREE.Mesh(plateAssets.plateGeo, plateAssets.plateMats);
            frontPlate.position.set(0.0, -0.26, -2.33);
            frontPlate.rotation.y = Math.PI;
            frontPlate.scale.set(0.92, 0.92, 1.0);
            rawScene.add(frontPlate);

            const rearPlate = new THREE.Mesh(plateAssets.plateGeo, plateAssets.plateMats);
            rearPlate.position.set(0.0, 0.095, 2.25);
            rearPlate.rotation.x = -0.10;
            rearPlate.scale.set(0.96, 1.0, 1.0);
            rawScene.add(rearPlate);
          }

          // Reuse Scorpio Classic (S11) Red & Blue Police Grille LED Strobe Modules adapted to Creta's front grille
          {
            const strobeGroup = new THREE.Group();
            const housingMat = new THREE.MeshStandardMaterial({ color: 0x111418, roughness: 0.45, metalness: 0.35 });
            const redLedMat = new THREE.MeshStandardMaterial({ color: 0x3b0808, emissive: 0xff1111, emissiveIntensity: 0, roughness: 0.2, metalness: 0.1 });
            const blueLedMat = new THREE.MeshStandardMaterial({ color: 0x08193b, emissive: 0x1a75ff, emissiveIntensity: 0, roughness: 0.2, metalness: 0.1 });
            const glowCanvas = document.createElement("canvas");
            glowCanvas.width = 64;
            glowCanvas.height = 64;
            const gCtx = glowCanvas.getContext("2d");
            const grad = gCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
            grad.addColorStop(0, "rgba(255,255,255,0.95)");
            grad.addColorStop(0.35, "rgba(255,255,255,0.45)");
            grad.addColorStop(1, "rgba(255,255,255,0)");
            gCtx.fillStyle = grad;
            gCtx.fillRect(0, 0, 64, 64);
            const glowTex = new THREE.CanvasTexture(glowCanvas);
            const redGlowMat = new THREE.MeshBasicMaterial({ map: glowTex, color: 0xff2222, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
            const blueGlowMat = new THREE.MeshBasicMaterial({ map: glowTex, color: 0x2288ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
            const podGeo = new THREE.BoxGeometry(0.16, 0.038, 0.034);
            const ledGeo = new THREE.BoxGeometry(0.138, 0.025, 0.014);
            const glowGeo = new THREE.PlaneGeometry(0.38, 0.22);

            const makeStrobePod = (xPos, ledMat, glowMat) => {
              const pod = new THREE.Group();
              pod.position.set(xPos, -0.02, -2.32);
              const housing = new THREE.Mesh(podGeo, housingMat);
              const led = new THREE.Mesh(ledGeo, ledMat);
              led.position.z = -0.015;
              const glow = new THREE.Mesh(glowGeo, glowMat);
              glow.position.z = -0.026;
              glow.rotation.y = Math.PI;
              pod.add(housing, led, glow);
              strobeGroup.add(pod);
            };
            makeStrobePod(-0.22, redLedMat, redGlowMat);
            makeStrobePod(0.22, blueLedMat, blueGlowMat);

            const strobeLight = new THREE.PointLight(0xff1a1a, 0, 8.5, 1.8);
            strobeLight.position.set(0, -0.02, -2.52);
            strobeGroup.add(strobeLight);
            rawScene.add(strobeGroup);
            parts.custom.policeStrobe = {
              redMat: redLedMat,
              blueMat: blueLedMat,
              redGlow: redGlowMat,
              blueGlow: blueGlowMat,
              pointLight: strobeLight,
            };
          }

          if (typeof onReady === "function") onReady(parts);
          resolve(parts);
        },
        (err) => {
          setModelLoadStatus("Failed to load Hyundai Creta — please refresh", 100);
          console.error("Failed to load hyundai_creta.glb:", err);
          reject(err);
        }
      );
    });
    return parts;
  }

  /**
   * Build the Maruti Suzuki Swift (1.2L K12N) from assets/vehicles/maruti_swift.glb (.gz)
   */
  function buildSwiftModel(carRoot, spec, assets, onReady) {
    const buildGen = _buildGeneration;
    const bodyRoot = new THREE.Group();
    bodyRoot.position.y = spec.chassis.cgHeight;
    carRoot.add(bodyRoot);

    const chassisPivot = new THREE.Group();
    chassisPivot.position.y = -spec.chassis.cgHeight;
    bodyRoot.add(chassisPivot);

    const mechFrameGroup = new THREE.Group();
    mechFrameGroup.visible = false;
    bodyRoot.add(mechFrameGroup);

    const bodyTiltGroup = new THREE.Group();
    chassisPivot.add(bodyTiltGroup);

    const wb = spec.chassis.wheelbase;
    const frontX = wb * spec.chassis.frontWeightBias;
    const rearX = -(wb - frontX);
    const halfF = spec.chassis.trackFront * 0.5;
    const halfR = spec.chassis.trackRear * 0.5;

    const cornerCoords = [
      { name: "FL", x: frontX, y: halfF, r: spec.tires.front.radiusM },
      { name: "FR", x: frontX, y: -halfF, r: spec.tires.front.radiusM },
      { name: "RL", x: rearX, y: halfR, r: spec.tires.rear.radiusM },
      { name: "RR", x: rearX, y: -halfR, r: spec.tires.rear.radiusM },
    ];

    const corners = cornerCoords.map((cc) => {
      const hubGroup = new THREE.Group();
      hubGroup.position.set(-cc.y, cc.r, -cc.x);
      carRoot.add(hubGroup);
      const knuckleYaw = new THREE.Group();
      hubGroup.add(knuckleYaw);
      const knuckleCamber = new THREE.Group();
      knuckleYaw.add(knuckleCamber);
      const spinGroup = new THREE.Group();
      knuckleCamber.add(spinGroup);
      const rotorMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, metalness: 0.78, roughness: 0.35 });
      return {
        hubGroup, knuckleYaw, knuckleCamber, spinGroup, rotorMat,
        inboardLowerF: { x: 0, y: 0, z: 0 }, inboardLowerR: { x: 0, y: 0, z: 0 },
        inboardUpperF: { x: 0, y: 0, z: 0 }, inboardUpperR: { x: 0, y: 0, z: 0 },
        shockTower: { x: 0, y: 0, z: 0 },
        lowerArmF: new THREE.Object3D(), lowerArmR: new THREE.Object3D(),
        upperArmF: new THREE.Object3D(), upperArmR: new THREE.Object3D(),
        coilover: new THREE.Object3D(),
      };
    });

    const headMats = [];
    const drlMats = [];
    const brakeMats = [];
    const tailMats = [];
    const reverseMats = [];
    const indLeftMats = [];
    const indRightMats = [];
    const glassMeshes = [];
    const shellMeshes = [];

    const clusterCanvas = document.createElement("canvas");
    clusterCanvas.width = 512;
    clusterCanvas.height = 180;
    const clusterCtx = clusterCanvas.getContext("2d");
    const clusterTex = new THREE.CanvasTexture(clusterCanvas);
    clusterTex.encoding = THREE.sRGBEncoding;
    clusterTex.anisotropy = 4;
    const cluster = { canvas: clusterCanvas, ctx: clusterCtx, tex: clusterTex, bgImg: null };

    const renderSwiftCluster = (p, sim) => {
      const c = p.cluster;
      if (!c || !c.ctx || !c.tex || !sim) return;
      const ctx = c.ctx;
      const W = c.canvas.width;
      const H = c.canvas.height;
      const drv = sim.drivetrain || {};

      ctx.fillStyle = "#06080f";
      ctx.fillRect(0, 0, W, H);

      const drawDial = (cx, cy, frac, mainTxt, subTxt, col) => {
        ctx.strokeStyle = "#1e293b";
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(cx, cy, 56, 0.75 * Math.PI, 2.25 * Math.PI);
        ctx.stroke();
        ctx.strokeStyle = col;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(cx, cy, 56, 0.75 * Math.PI, (0.75 + 1.5 * frac) * Math.PI);
        ctx.stroke();
        ctx.fillStyle = "#f8fafc";
        ctx.font = "bold 32px 'Segoe UI', Arial, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(mainTxt, cx, cy - 4);
        ctx.fillStyle = "#94a3b8";
        ctx.font = "12px 'Segoe UI', Arial, sans-serif";
        ctx.fillText(subTxt, cx, cy + 26);
      };

      const rpm = drv.rpm || 750;
      const spd = Math.max(0, Math.round(sim.speedKmh || 0));
      drawDial(105, 92, M.clamp(rpm / 7000, 0, 1), String(Math.round(rpm)), "RPM", rpm > 5800 ? "#ef4444" : "#38bdf8");
      drawDial(407, 92, M.clamp(spd / 200, 0, 1), String(spd), "km/h", "#38bdf8");

      const gearTxt = drv.gear === -1 ? "R" : drv.gear === 0 ? "N" : (sim.controls && sim.controls.gearboxMode === "manual" ? `M${drv.gear}` : `D${drv.gear}`);
      ctx.fillStyle = "#38bdf8";
      ctx.font = "bold 14px 'Segoe UI', Arial, sans-serif";
      ctx.fillText("SWIFT", 256, 46);
      ctx.fillStyle = "#facc15";
      ctx.font = "bold 34px 'Segoe UI', Arial, sans-serif";
      ctx.fillText(gearTxt, 256, 92);
      ctx.fillStyle = "#cbd5e1";
      ctx.font = "12px monospace";
      ctx.fillText(`ODO ${(drv.odometerKm || 0).toFixed(1)} km`, 256, 138);

      c.tex.needsUpdate = true;
    };

    const infotainment = (typeof ApexSim !== "undefined" && ApexSim.ScorpioDisplays)
      ? ApexSim.ScorpioDisplays.createInfotainmentDisplay()
      : null;

    let _readyPromise = null;
    const parts = {
      bodyRoot,
      chassisPivot,
      bodyTiltGroup,
      mechFrameGroup,
      ready: () => _readyPromise || Promise.resolve(parts),
      bodyPaintMat: null,
      paintMat: null,
      corners,
      shellMeshes,
      glassMeshes,
      headLightMat: headMats,
      drlMat: drlMats,
      brakeLightMat: brakeMats,
      tailLightMat: tailMats,
      reverseLightMat: reverseMats,
      indLeftMat: indLeftMats,
      indRightMat: indRightMats,
      steeringWheel: null,
      steeringAxis: "z",
      steeringDir: 1,
      gearStickGroup: new THREE.Group(),
      cluster,
      infotainment,
      clusterPlane: null,
      infoPlane: null,
      forceVectorArrows: null,
      baseWheelRadius: 0.349,
      specWidthMm: 205,
      custom: {},
    };

    const loader = new THREE.GLTFLoader();
    setModelLoadStatus("Loading Maruti Suzuki Swift 3D model: 0%", 2);
    _readyPromise = new Promise((resolve, reject) => {
      loadGlbResilient(
        loader,
        "assets/vehicles/maruti_swift.glb",
        "Maruti Suzuki Swift",
        29272028,
        (gltf) => {
          setModelLoadStatus(null);
          if (buildGen !== _buildGeneration) {
            resolve(parts);
            return;
          }
          const rawScene = gltf.scene;
          bodyTiltGroup.add(rawScene);
          bodyTiltGroup.position.set(0, 0.349, 0.0);
          carRoot.updateMatrixWorld(true);

          const findExact = (name) => {
            let found = null;
            rawScene.traverse((o) => {
              if (!found && (o.name || "").toLowerCase() === name.toLowerCase()) found = o;
            });
            return found;
          };

          const wLF = findExact("wheel_lf_wheel");
          const wRF = findExact("wheel_rf_wheel");
          const wLR = findExact("wheel_lr_wheel");
          const wRR = findExact("wheel_rr_wheel");
          const steerNode = findExact("steeringwheel");

          const wheelSet = new Set();
          for (const wn of [wLF, wRF, wLR, wRR]) {
            if (wn) wn.traverse((o) => wheelSet.add(o));
          }
          const steerSet = new Set();
          if (steerNode) steerNode.traverse((o) => steerSet.add(o));

          const envTex = assets && assets.envTex ? assets.envTex : null;
          const stealthMat = new THREE.MeshPhysicalMaterial({
            color: new THREE.Color(spec.color || "#f8fafc"),
            metalness: 0.16,
            roughness: 0.14,
            clearcoat: 0.98,
            clearcoatRoughness: 0.05,
            envMap: envTex,
            envMapIntensity: 1.35,
            side: THREE.FrontSide,
          });
          stealthMat.userData.scorpioS11BlackTuning = true;

          const clearGlassMat = new THREE.MeshPhysicalMaterial({
            color: 0x0b1118,
            transparent: true,
            opacity: 0.30,
            metalness: 0.12,
            roughness: 0.03,
            clearcoat: 1.0,
            clearcoatRoughness: 0.03,
            envMap: envTex,
            envMapIntensity: 1.55,
            depthWrite: false,
            side: THREE.DoubleSide,
          });
          clearGlassMat.userData.exteriorTintHex = 0x0b1118;
          clearGlassMat.userData.forceExteriorOpacity = 0.30;

          const lensGlassMat = new THREE.MeshPhysicalMaterial({
            color: 0x990c12,
            emissive: new THREE.Color(0x3a0305),
            emissiveIntensity: 0.28,
            transparent: true,
            opacity: 0.90,
            metalness: 0.18,
            roughness: 0.06,
            clearcoat: 1.0,
            clearcoatRoughness: 0.04,
            envMap: envTex,
            envMapIntensity: 1.80,
            depthWrite: true,
            side: THREE.DoubleSide,
          });

          const trimBlackMat = new THREE.MeshStandardMaterial({
            color: 0x161920,
            metalness: 0.20,
            roughness: 0.40,
            envMap: envTex,
            envMapIntensity: 0.95,
            side: THREE.FrontSide,
          });

          const makeLightClone = (origMat, hex, baseHex) => {
            const cm = origMat.clone();
            cm.vertexColors = false;
            const sd = (origMat.userData && origMat.userData.samplers && origMat.userData.samplers.DiffuseSampler || "").toLowerCase();
            if (sd === "blank_normal") {
              cm.map = null;
              cm.emissiveMap = null;
            } else if (cm.map) {
              cm.emissiveMap = cm.map;
            }
            if (baseHex !== undefined) cm.color.setHex(baseHex);
            cm.emissive = new THREE.Color(hex);
            cm.emissiveIntensity = 0;
            cm.roughness = 0.16;
            cm.metalness = 0.22;
            cm.side = THREE.DoubleSide;
            return cm;
          };
          const lightMatsByNode = new Map();
          const getLightMat = (key, origMat, hex, baseHex) => {
            const cacheKey = key + "_" + origMat.uuid;
            if (!lightMatsByNode.has(cacheKey)) {
              lightMatsByNode.set(cacheKey, makeLightClone(origMat, hex, baseHex));
            }
            return lightMatsByNode.get(cacheKey);
          };

          const handleSingleMat = (obj, origMat, pName, nName) => {
            const mName = (origMat.name || "").toLowerCase();
            const samplerDiff = (origMat.userData && origMat.userData.samplers && origMat.userData.samplers.DiffuseSampler || "").toLowerCase();

            if (mName === "vehicle_paint1") return stealthMat;
            if (mName === "vehicle_paint2") {
              origMat.color.setHex(0x14161a);
              origMat.metalness = 0.35;
              origMat.roughness = 0.24;
              if (envTex) { origMat.envMap = envTex; origMat.envMapIntensity = 1.15; }
              origMat.needsUpdate = true;
              return origMat;
            }
            if (mName === "vehicle_vehglass") {
              const isWin = !isNonWindowGlassTarget(obj, pName, nName) && (pName.startsWith("windscreen") || nName.startsWith("windscreen") || pName.startsWith("window") || nName.startsWith("window") || pName.startsWith("door_") || pName === "misc_glass" || pName === "boot");
              if (isWin) return clearGlassMat;
              if (samplerDiff === "red") return lensGlassMat;
              if (isNonWindowGlassTarget(obj, pName, nName)) {
                const cm = origMat.clone(); cm.color.setHex(0xdbeafe); cm.transparent = true; cm.opacity = 0.24; cm.depthWrite = false; return cm;
              }
              return clearGlassMat;
            }
            if (mName === "vehicle_licenseplate") return trimBlackMat;
            if (mName === "vehicle_lightsemissive") {
              if (pName.startsWith("headlight")) {
                const lm = getLightMat("head", origMat, 0xfff4d6);
                if (!headMats.includes(lm)) headMats.push(lm);
                return lm;
              }
              if (pName.startsWith("daylight")) {
                const lm = getLightMat("drl", origMat, 0xf8fafc);
                if (!drlMats.includes(lm)) drlMats.push(lm);
                return lm;
              }
              if (pName.startsWith("taillight")) {
                const lm = getLightMat("tail", origMat, 0xe60000, 0x990c12);
                if (!tailMats.includes(lm)) tailMats.push(lm);
                return lm;
              }
              if (pName.startsWith("brakelight")) {
                const lm = getLightMat("brake", origMat, 0xe60000, 0xa80d14);
                if (!brakeMats.includes(lm)) brakeMats.push(lm);
                return lm;
              }
              if (pName.startsWith("reversinglight")) {
                const lm = getLightMat("rev", origMat, 0xf8fafc, 0xe2e8f0);
                if (!reverseMats.includes(lm)) reverseMats.push(lm);
                return lm;
              }
              if (pName.startsWith("indicator_l")) {
                const lm = getLightMat("indL", origMat, 0xff9800, 0xb45309);
                if (!indLeftMats.includes(lm)) indLeftMats.push(lm);
                return lm;
              }
              if (pName.startsWith("indicator_r")) {
                const lm = getLightMat("indR", origMat, 0xff9800, 0xb45309);
                if (!indRightMats.includes(lm)) indRightMats.push(lm);
                return lm;
              }
            }

            if (origMat.roughness !== undefined && (mName === "vehicle_interior2" || mName === "vehicle_mesh" || mName === "vehicle_detail2")) {
              origMat.roughness = 0.42;
              origMat.metalness = 0.16;
              if (envTex) { origMat.envMap = envTex; origMat.envMapIntensity = 1.25; }
              if (origMat.map) origMat.emissiveMap = origMat.map;
              origMat.emissive = new THREE.Color(0x1c212b);
              origMat.emissiveIntensity = 0.28;
              origMat.needsUpdate = true;
            }
            if (mName === "vehicle_dash_emissive_opaque" || mName === "vehicle_dash_emissive") {
              origMat.color.setHex(0xffffff);
              origMat.vertexColors = false;
              if (origMat.map) {
                if (!origMat.map.userData.swiftSharpened && origMat.map.image && origMat.map.image.width) {
                  try {
                    const srcImg = origMat.map.image;
                    const w = srcImg.width * 2;
                    const h = srcImg.height * 2;
                    const c = document.createElement("canvas");
                    c.width = w;
                    c.height = h;
                    const ctx = c.getContext("2d");
                    ctx.imageSmoothingEnabled = true;
                    ctx.imageSmoothingQuality = "high";
                    ctx.drawImage(srcImg, 0, 0, w, h);
                    const id = ctx.getImageData(0, 0, w, h);
                    const d = id.data;
                    const copy = new Uint8ClampedArray(d);
                    const amt = 0.35;
                    for (let y = 1; y < h - 1; y++) {
                      for (let x = 1; x < w - 1; x++) {
                        const i = (y * w + x) * 4;
                        for (let ch = 0; ch < 3; ch++) {
                          const blur = (copy[i - 4 + ch] + copy[i + 4 + ch] + copy[i - w * 4 + ch] + copy[i + w * 4 + ch]) * 0.25;
                          d[i + ch] = Math.max(0, Math.min(255, copy[i + ch] + (copy[i + ch] - blur) * amt));
                        }
                      }
                    }
                    ctx.putImageData(id, 0, 0);
                    const sharpTex = new THREE.CanvasTexture(c);
                    sharpTex.encoding = origMat.map.encoding || THREE.sRGBEncoding;
                    sharpTex.flipY = origMat.map.flipY;
                    sharpTex.wrapS = origMat.map.wrapS;
                    sharpTex.wrapT = origMat.map.wrapT;
                    sharpTex.anisotropy = 8;
                    sharpTex.minFilter = THREE.LinearMipmapLinearFilter;
                    sharpTex.magFilter = THREE.LinearFilter;
                    sharpTex.generateMipmaps = true;
                    sharpTex.needsUpdate = true;
                    sharpTex.userData.swiftSharpened = true;
                    origMat.map = sharpTex;
                  } catch (e) {
                    origMat.map.anisotropy = 8;
                    origMat.map.minFilter = THREE.LinearMipmapLinearFilter;
                    origMat.map.magFilter = THREE.LinearFilter;
                    origMat.map.needsUpdate = true;
                  }
                }
                origMat.emissiveMap = origMat.map;
              }
              origMat.emissive = new THREE.Color(0xffffff);
              origMat.emissiveIntensity = mName === "vehicle_dash_emissive_opaque" ? 0.78 : 0.45;
              origMat.roughness = 0.35;
              origMat.metalness = 0.05;
              origMat.needsUpdate = true;
              if (parts.custom && parts.custom.swiftBacklightMats && !parts.custom.swiftBacklightMats.includes(origMat)) {
                parts.custom.swiftBacklightMats.push(origMat);
              }
            }
            return origMat;
          };

          parts.bodyPaintMat = stealthMat;
          parts.custom = { stealthMat, clearGlassMat, envReflectiveMats: [stealthMat, clearGlassMat, lensGlassMat, trimBlackMat], interiorMats: [], swiftBacklightMats: [] };

          rawScene.traverse((obj) => {
            if (!obj.isMesh || !obj.material) return;
            obj.castShadow = false;
            obj.receiveShadow = false;

            const nName = (obj.name || "").toLowerCase();
            if (nName === "dashboard_9" || nName === "computer_2") {
              if (obj.geometry && obj.geometry.attributes && obj.geometry.attributes.color) {
                obj.geometry.deleteAttribute("color");
              }
            }
            if (nName === "dials" || nName.includes("lowlod") || nName.includes("slipstream") || nName.includes("neon_") || nName === "overheat" || nName === "overheat_2") {
              obj.visible = false;
              return;
            }
            if (nName.startsWith("bumper_r") && !Array.isArray(obj.material) && (obj.material.name || "").toLowerCase() === "vehicle_licenseplate") {
              obj.visible = false;
              return;
            }

            let pName = nName;
            let cur = obj;
            while (cur && cur !== rawScene) {
              const cn = (cur.name || "").toLowerCase();
              if (
                cn.startsWith("headlight") || cn.startsWith("daylight") || cn.startsWith("taillight") ||
                cn.startsWith("brakelight") || cn.startsWith("reversinglight") || cn.startsWith("indicator_") || cn === "dials"
              ) {
                pName = cn;
                break;
              }
              cur = cur.parent;
            }

            if (wheelSet.has(obj)) {
              const matsArr = Array.isArray(obj.material) ? obj.material : [obj.material];
              const mapped = matsArr.map((m) => {
                if (!m) return m;
                const sd = (m.userData && m.userData.samplers && m.userData.samplers.DiffuseSampler || "").toLowerCase();
                if (sd === "tired" || sd === "tired_d") {
                  m.color.setHex(0x363b45);
                  m.roughness = 0.72;
                  m.metalness = 0.08;
                  if (envTex) { m.envMap = envTex; m.envMapIntensity = 0.65; }
                } else {
                  m.roughness = 0.24;
                  m.metalness = 0.68;
                  if (envTex) { m.envMap = envTex; m.envMapIntensity = 1.45; }
                }
                m.side = THREE.DoubleSide;
                m.needsUpdate = true;
                return m;
              });
              obj.material = Array.isArray(obj.material) ? mapped : mapped[0];
              return;
            }

            if (Array.isArray(obj.material)) {
              obj.material = obj.material.map((m) => handleSingleMat(obj, m, pName, nName));
            } else {
              obj.material = handleSingleMat(obj, obj.material, pName, nName);
            }

            if (obj.material === clearGlassMat) {
              obj.userData.baseGlassOpacity = 0.30;
              obj.renderOrder = 3;
              glassMeshes.push(obj);
            } else if (obj.material === lensGlassMat) {
              obj.renderOrder = 3;
              shellMeshes.push(obj);
            } else if (!steerSet.has(obj)) {
              shellMeshes.push(obj);
            }
          });

          const mountWheel = (wNode, cornerIdx) => {
            if (!wNode) return;
            const c = corners[cornerIdx];
            c.spinGroup.updateMatrixWorld(true);
            wNode.updateMatrixWorld(true);
            const wQuat = new THREE.Quaternion();
            const wScale = new THREE.Vector3();
            wNode.getWorldQuaternion(wQuat);
            wNode.getWorldScale(wScale);
            const mount = new THREE.Group();
            mount.quaternion.copy(wQuat);
            mount.scale.copy(wScale);
            if (wNode.geometry) {
              const wm = new THREE.Mesh(wNode.geometry, wNode.material);
              wm.castShadow = false;
              wm.receiveShadow = false;
              mount.add(wm);
            }
            for (const ch of wNode.children.slice()) {
              mount.add(ch);
            }
            if (wNode.parent) wNode.parent.remove(wNode);
            c.spinGroup.add(mount);
          };

          mountWheel(wLF, 0);
          mountWheel(wRF, 1);
          mountWheel(wLR, 2);
          mountWheel(wRR, 3);

          if (steerNode && steerNode.parent) {
            const sParent = steerNode.parent;
            sParent.updateMatrixWorld(true);
            const sBox = new THREE.Box3().setFromObject(steerNode);
            const sCenterW = sBox.getCenter(new THREE.Vector3());
            const steerPivot = new THREE.Group();
            steerPivot.position.copy(sParent.worldToLocal(sCenterW.clone()));
            steerPivot.rotation.x = -0.466;
            sParent.add(steerPivot);
            steerPivot.attach(steerNode);
            parts.steeringWheel = steerPivot;
            parts.steeringAxis = "z";
            parts.steeringDir = 1;
          }

          // Original-style 3D Swift ZC83S instrument cluster needles (RPM 0..8 left, Speedo 0..220 right)
          const swiftNeedleBladeMat = new THREE.MeshStandardMaterial({
            color: 0xff3b1f,
            emissive: new THREE.Color(0xff3b1f),
            emissiveIntensity: 0.95,
            roughness: 0.25,
            metalness: 0.1,
          });
          const swiftNeedleTipMat = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            emissive: new THREE.Color(0xffffff),
            emissiveIntensity: 0.85,
            roughness: 0.2,
            metalness: 0.1,
          });
          const swiftCapMat = new THREE.MeshStandardMaterial({
            color: 0x111318,
            roughness: 0.35,
            metalness: 0.45,
          });
          const swiftRingMat = new THREE.MeshStandardMaterial({
            color: 0xb8bec8,
            roughness: 0.22,
            metalness: 0.82,
          });
          const makeSwiftNeedle = (cx, cy, cz) => {
            const holder = new THREE.Group();
            holder.position.set(cx, cy, cz);
            holder.rotation.x = -0.2851;
            const pivot = new THREE.Group();
            pivot.rotation.z = Math.PI;
            const bladeShape = new THREE.Shape();
            bladeShape.moveTo(-0.0017, -0.0075);
            bladeShape.lineTo(0.0017, -0.0075);
            bladeShape.lineTo(0.00055, 0.0425);
            bladeShape.lineTo(-0.00055, 0.0425);
            bladeShape.closePath();
            const bladeGeo = new THREE.ShapeGeometry(bladeShape);
            const blade = new THREE.Mesh(bladeGeo, swiftNeedleBladeMat);
            blade.position.z = 0.0012;
            pivot.add(blade);
            const spineGeo = new THREE.PlaneGeometry(0.0007, 0.033);
            const spine = new THREE.Mesh(spineGeo, swiftNeedleTipMat);
            spine.position.set(0, 0.025, 0.0016);
            pivot.add(spine);
            const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.0068, 0.0074, 0.0026, 24), swiftCapMat);
            cap.rotation.x = Math.PI / 2;
            cap.position.z = 0.0018;
            pivot.add(cap);
            const ring = new THREE.Mesh(new THREE.RingGeometry(0.0068, 0.0080, 24), swiftRingMat);
            ring.position.z = 0.0022;
            pivot.add(ring);
            holder.add(pivot);
            rawScene.add(holder);
            return pivot;
          };
          const swiftRpmPivot = makeSwiftNeedle(-0.45165, 0.15826, -0.66252);
          const swiftSpeedPivot = makeSwiftNeedle(-0.25740, 0.15858, -0.66145);
          parts.custom.swiftNeedles = {
            rpmPivot: swiftRpmPivot,
            speedPivot: swiftSpeedPivot,
            bladeMat: swiftNeedleBladeMat,
            tipMat: swiftNeedleTipMat,
            rpmSmooth: 0,
            spdSmooth: 0,
          };

          const plateAssets = getIndPlateAssets();
          if (plateAssets) {
            const frontPlate = new THREE.Mesh(plateAssets.plateGeo, plateAssets.plateMats);
            frontPlate.position.set(0.0, -0.40, -2.11);
            frontPlate.rotation.y = Math.PI;
            frontPlate.scale.set(0.92, 0.92, 1.0);
            rawScene.add(frontPlate);

            const rearPlate = new THREE.Mesh(plateAssets.plateGeo, plateAssets.plateMats);
            rearPlate.position.set(0.0, -0.352, 2.014);
            rearPlate.rotation.x = -0.18;
            rearPlate.scale.set(0.92, 0.92, 1.0);
            rawScene.add(rearPlate);
          }

          if (typeof onReady === "function") onReady(parts);
          resolve(parts);
        },
        (err) => {
          setModelLoadStatus("Failed to load Maruti Suzuki Swift — please refresh", 100);
          console.error("Failed to load maruti_swift.glb:", err);
          reject(err);
        }
      );
    });
    return parts;
  }

  /**
   * Build the Maruti Suzuki Baleno (1.2L K12N) from assets/vehicles/maruti_baleno.glb (.gz)
   */
  function buildBalenoModel(carRoot, spec, assets, onReady) {
    const buildGen = _buildGeneration;
    const bodyRoot = new THREE.Group();
    bodyRoot.position.y = spec.chassis.cgHeight;
    carRoot.add(bodyRoot);

    const chassisPivot = new THREE.Group();
    chassisPivot.position.y = -spec.chassis.cgHeight;
    bodyRoot.add(chassisPivot);

    const mechFrameGroup = new THREE.Group();
    mechFrameGroup.visible = false;
    bodyRoot.add(mechFrameGroup);

    const bodyTiltGroup = new THREE.Group();
    chassisPivot.add(bodyTiltGroup);

    const wb = spec.chassis.wheelbase;
    const frontX = wb * spec.chassis.frontWeightBias;
    const rearX = -(wb - frontX);
    const halfF = spec.chassis.trackFront * 0.5;
    const halfR = spec.chassis.trackRear * 0.5;

    const cornerCoords = [
      { name: "FL", x: frontX, y: halfF, r: spec.tires.front.radiusM },
      { name: "FR", x: frontX, y: -halfF, r: spec.tires.front.radiusM },
      { name: "RL", x: rearX, y: halfR, r: spec.tires.rear.radiusM },
      { name: "RR", x: rearX, y: -halfR, r: spec.tires.rear.radiusM },
    ];

    const corners = cornerCoords.map((cc) => {
      const hubGroup = new THREE.Group();
      hubGroup.position.set(-cc.y, cc.r, -cc.x);
      carRoot.add(hubGroup);
      const knuckleYaw = new THREE.Group();
      hubGroup.add(knuckleYaw);
      const knuckleCamber = new THREE.Group();
      knuckleYaw.add(knuckleCamber);
      const spinGroup = new THREE.Group();
      knuckleCamber.add(spinGroup);
      const rotorMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, metalness: 0.78, roughness: 0.35 });
      return {
        hubGroup, knuckleYaw, knuckleCamber, spinGroup, rotorMat,
        inboardLowerF: { x: 0, y: 0, z: 0 }, inboardLowerR: { x: 0, y: 0, z: 0 },
        inboardUpperF: { x: 0, y: 0, z: 0 }, inboardUpperR: { x: 0, y: 0, z: 0 },
        shockTower: { x: 0, y: 0, z: 0 },
        lowerArmF: new THREE.Object3D(), lowerArmR: new THREE.Object3D(),
        upperArmF: new THREE.Object3D(), upperArmR: new THREE.Object3D(),
        coilover: new THREE.Object3D(),
      };
    });

    const headMats = [];
    const drlMats = [];
    const tailMats = [];
    const brakeMats = [];
    const reverseMats = [];
    const indLeftMats = [];
    const indRightMats = [];
    const glassMeshes = [];
    const shellMeshes = [];

    let _readyPromise = null;
    const parts = {
      bodyRoot,
      chassisPivot,
      bodyTiltGroup,
      mechFrameGroup,
      corners,
      headLightMat: headMats,
      drlMat: drlMats,
      tailLightMat: tailMats,
      brakeLightMat: brakeMats,
      reverseLightMat: reverseMats,
      indLeftMat: indLeftMats,
      indRightMat: indRightMats,
      glassMeshes,
      shellMeshes,
      interiorMeshes: [],
      chaseInteriorGroup: null,
      steeringWheel: null,
      steeringAxis: "z",
      steeringDir: 1,
      attachments: null,
      bodyPaintMat: null,
      skipSetupWheelScale: true,
      lockWheelConfig: true,
      readyPromise: () => _readyPromise,
      baseWheelRadius: 0.327,
      specWidthMm: 236,
      custom: {},
    };

    const loader = new THREE.GLTFLoader();
    setModelLoadStatus("Loading Maruti Suzuki Baleno 3D model: 0%", 2);
    _readyPromise = new Promise((resolve, reject) => {
      loadGlbResilient(
        loader,
        "assets/vehicles/maruti_baleno.glb",
        "Maruti Suzuki Baleno",
        29196284,
        (gltf) => {
          setModelLoadStatus(null);
          if (buildGen !== _buildGeneration) {
            resolve(parts);
            return;
          }
          const rawScene = gltf.scene;
          bodyTiltGroup.add(rawScene);
          bodyTiltGroup.position.set(0, 0.418, -0.180);
          carRoot.updateMatrixWorld(true);

          const findExact = (name) => {
            let found = null;
            rawScene.traverse((o) => {
              if (!found && (o.name || "").toLowerCase() === name.toLowerCase()) found = o;
            });
            return found;
          };

          const wLF = findExact("wheel_lf_wheel");
          const wRF = findExact("wheel_rf_wheel");
          const wLR = findExact("wheel_lr_wheel");
          const wRR = findExact("wheel_rr_wheel");
          const steerNode = findExact("steeringwheel");

          const wheelSet = new Set();
          for (const wn of [wLF, wRF, wLR, wRR]) {
            if (wn) wn.traverse((o) => wheelSet.add(o));
          }
          const steerSet = new Set();
          if (steerNode) steerNode.traverse((o) => steerSet.add(o));

          const envTex = assets && assets.envTex ? assets.envTex : null;
          const stealthMat = new THREE.MeshPhysicalMaterial({
            color: new THREE.Color(spec.color || "#1e3a8a"),
            metalness: 0.24,
            roughness: 0.14,
            clearcoat: 0.98,
            clearcoatRoughness: 0.05,
            envMap: envTex,
            envMapIntensity: 1.35,
            side: THREE.FrontSide,
          });
          stealthMat.userData.scorpioS11BlackTuning = true;

          const clearGlassMat = new THREE.MeshPhysicalMaterial({
            color: 0x0b1118,
            transparent: true,
            opacity: 0.30,
            metalness: 0.12,
            roughness: 0.03,
            clearcoat: 1.0,
            clearcoatRoughness: 0.03,
            envMap: envTex,
            envMapIntensity: 1.55,
            depthWrite: false,
            side: THREE.DoubleSide,
          });
          clearGlassMat.userData.exteriorTintHex = 0x0b1118;
          clearGlassMat.userData.forceExteriorOpacity = 0.30;

          const lensGlassMat = new THREE.MeshPhysicalMaterial({
            color: 0x990c12,
            emissive: new THREE.Color(0x3a0305),
            emissiveIntensity: 0.25,
            transparent: true,
            opacity: 0.88,
            metalness: 0.18,
            roughness: 0.06,
            clearcoat: 1.0,
            clearcoatRoughness: 0.04,
            envMap: envTex,
            envMapIntensity: 1.80,
            depthWrite: true,
            side: THREE.DoubleSide,
          });

          const trimBlackMat = new THREE.MeshStandardMaterial({
            color: 0x161920,
            metalness: 0.20,
            roughness: 0.40,
            envMap: envTex,
            envMapIntensity: 0.95,
            side: THREE.FrontSide,
          });

          const makeLightClone = (origMat, hex, baseHex) => {
            const cm = origMat.clone();
            cm.vertexColors = false;
            const sd = (origMat.userData && origMat.userData.samplers && origMat.userData.samplers.DiffuseSampler || "").toLowerCase();
            if (sd === "blank_normal") {
              cm.map = null;
              cm.emissiveMap = null;
            } else if (cm.map) {
              cm.emissiveMap = cm.map;
            }
            if (baseHex !== undefined) cm.color.setHex(baseHex);
            cm.emissive = new THREE.Color(hex);
            cm.emissiveIntensity = 0;
            cm.roughness = 0.16;
            cm.metalness = 0.22;
            cm.side = THREE.DoubleSide;
            return cm;
          };
          const lightMatsByNode = new Map();
          const getLightMat = (key, origMat, hex, baseHex) => {
            const cacheKey = key + "_" + origMat.uuid;
            if (!lightMatsByNode.has(cacheKey)) {
              lightMatsByNode.set(cacheKey, makeLightClone(origMat, hex, baseHex));
            }
            return lightMatsByNode.get(cacheKey);
          };

          const handleSingleMat = (obj, origMat, pName, nName) => {
            const mName = (origMat.name || "").toLowerCase();
            const samplerDiff = (origMat.userData && origMat.userData.samplers && origMat.userData.samplers.DiffuseSampler || "").toLowerCase();

            if (mName === "vehicle_paint1") return stealthMat;
            if (mName === "vehicle_paint2") {
              origMat.color.setHex(0x14161a);
              origMat.metalness = 0.35;
              origMat.roughness = 0.24;
              if (envTex) { origMat.envMap = envTex; origMat.envMapIntensity = 1.15; }
              origMat.needsUpdate = true;
              return origMat;
            }
            if (mName === "vehicle_vehglass") {
              const isWin = !isNonWindowGlassTarget(obj, pName, nName) && (pName.startsWith("windscreen") || nName.startsWith("windscreen") || pName.startsWith("window") || nName.startsWith("window") || pName.startsWith("door_") || pName === "boot" || pName === "misc_a" || pName === "misc_b");
              if (isWin) return clearGlassMat;
              if (samplerDiff === "darkredglass" || samplerDiff === "red") return lensGlassMat;
              if (isNonWindowGlassTarget(obj, pName, nName)) {
                const cm = origMat.clone(); cm.color.setHex(0xdbeafe); cm.transparent = true; cm.opacity = 0.24; cm.depthWrite = false; return cm;
              }
              return clearGlassMat;
            }
            if (mName === "vehicle_licenseplate") return trimBlackMat;
            if (mName === "vehicle_lightsemissive") {
              if (pName.startsWith("headlight")) {
                const lm = getLightMat("head", origMat, 0xfff4d6);
                if (!headMats.includes(lm)) headMats.push(lm);
                return lm;
              }
              if (pName.startsWith("daylight") || pName.startsWith("extralight")) {
                const lm = getLightMat("drl", origMat, 0xf8fafc);
                if (!drlMats.includes(lm)) drlMats.push(lm);
                return lm;
              }
              if (pName.startsWith("taillight")) {
                const lm = getLightMat("tail", origMat, 0xe60000, 0x990c12);
                if (!tailMats.includes(lm)) tailMats.push(lm);
                return lm;
              }
              if (pName.startsWith("brakelight")) {
                const lm = getLightMat("brake", origMat, 0xff1111, 0x5c080c);
                if (!brakeMats.includes(lm)) brakeMats.push(lm);
                return lm;
              }
              if (pName.startsWith("reversinglight")) {
                const lm = getLightMat("rev", origMat, 0xf8fafc, 0xe2e8f0);
                if (!reverseMats.includes(lm)) reverseMats.push(lm);
                return lm;
              }
              if (pName.startsWith("indicator_l")) {
                const lm = getLightMat("indL", origMat, 0xff9800, 0xb45309);
                if (!indLeftMats.includes(lm)) indLeftMats.push(lm);
                return lm;
              }
              if (pName.startsWith("indicator_r")) {
                const lm = getLightMat("indR", origMat, 0xff9800, 0xb45309);
                if (!indRightMats.includes(lm)) indRightMats.push(lm);
                return lm;
              }
            }

            if (origMat.roughness !== undefined && (mName === "vehicle_interior2" || mName === "vehicle_mesh" || mName === "vehicle_detail2")) {
              if (samplerDiff === "black" || samplerDiff === "dinghyblack") {
                origMat.color.setHex(0x161920);
                origMat.roughness = 0.48;
                origMat.metalness = 0.12;
              } else if (samplerDiff === "chrome") {
                if (steerSet.has(obj)) {
                  const scMat = origMat.clone();
                  scMat.map = null;
                  scMat.color.setHex(0xf8fafc);
                  scMat.roughness = 0.14;
                  scMat.metalness = 0.82;
                  if (envTex) { scMat.envMap = envTex; scMat.envMapIntensity = 2.8; }
                  scMat.emissive = new THREE.Color(0xcbd5e1);
                  scMat.emissiveIntensity = 0.24;
                  scMat.needsUpdate = true;
                  return scMat;
                }
                origMat.color.setHex(0xd8dde4);
                origMat.roughness = 0.16;
                origMat.metalness = 0.85;
              } else {
                origMat.roughness = 0.44;
                origMat.metalness = 0.16;
              }
              if (envTex) { origMat.envMap = envTex; origMat.envMapIntensity = samplerDiff === "chrome" ? 1.55 : 1.1; }
              origMat.needsUpdate = true;
            }
            if (mName === "vehicle_dash_emissive_opaque" || mName === "vehicle_dash_emissive") {
              origMat.color.setHex(0xffffff);
              origMat.vertexColors = false;
              if (origMat.map) {
                origMat.map.anisotropy = 8;
                origMat.emissiveMap = origMat.map;
              }
              origMat.emissive = new THREE.Color(0xffffff);
              origMat.emissiveIntensity = 0.72;
              origMat.roughness = 0.35;
              origMat.metalness = 0.05;
              origMat.needsUpdate = true;
              if (parts.custom && parts.custom.balenoBacklightMats && !parts.custom.balenoBacklightMats.includes(origMat)) {
                parts.custom.balenoBacklightMats.push(origMat);
              }
            }
            return origMat;
          };

          parts.bodyPaintMat = stealthMat;
          parts.custom = { stealthMat, clearGlassMat, envReflectiveMats: [stealthMat, clearGlassMat, lensGlassMat, trimBlackMat], interiorMats: [], balenoBacklightMats: [], brakeOffEmissive: 0 };

          rawScene.traverse((obj) => {
            const nName = (obj.name || "").toLowerCase();
            if (nName === "dials" || nName === "extra_1" || nName.startsWith("extra_2") || nName.startsWith("extra_3") || nName.includes("lowlod") || nName.includes("slipstream") || nName.includes("neon_") || nName === "overheat" || nName === "overheat_2") {
              obj.visible = false;
              return;
            }
            if (!obj.isMesh || !obj.material) return;
            obj.castShadow = false;
            obj.receiveShadow = false;
            if ((nName.startsWith("bumper_r") || nName.startsWith("bumper_f")) && !Array.isArray(obj.material) && (obj.material.name || "").toLowerCase() === "vehicle_licenseplate") {
              obj.visible = false;
              return;
            }
            if (nName === "speedometer" || nName.startsWith("steeringwheel")) {
              if (obj.geometry && obj.geometry.attributes && obj.geometry.attributes.color) {
                obj.geometry.deleteAttribute("color");
              }
            }

            let pName = nName;
            let cur = obj;
            while (cur && cur !== rawScene) {
              const cn = (cur.name || "").toLowerCase();
              if (
                cn.startsWith("headlight") || cn.startsWith("daylight") || cn.startsWith("extralight") ||
                cn.startsWith("taillight") || cn.startsWith("brakelight") || cn.startsWith("reversinglight") ||
                cn.startsWith("indicator_")
              ) {
                pName = cn;
                break;
              }
              cur = cur.parent;
            }

            if (wheelSet.has(obj)) {
              const matsArr = Array.isArray(obj.material) ? obj.material : [obj.material];
              let keepWheelPart = false;
              const mapped = matsArr.map((m) => {
                if (!m) return m;
                const mn = (m.name || "").toLowerCase();
                const sd = (m.userData && m.userData.samplers && m.userData.samplers.DiffuseSampler || "").toLowerCase();
                if (sd === "disc_d") {
                  keepWheelPart = true;
                  m.color.setHex(0x94a3b8);
                  m.roughness = 0.30;
                  m.metalness = 0.75;
                  if (envTex) { m.envMap = envTex; m.envMapIntensity = 1.2; }
                } else if (sd === "vehicle_generic_tyrewallblack") {
                  keepWheelPart = true;
                  m.color.setHex(0x1e2228);
                  m.roughness = 0.72;
                  m.metalness = 0.08;
                  if (envTex) { m.envMap = envTex; m.envMapIntensity = 0.55; }
                  // Remap inner bead radius (0.2114..0.3295 -> 0.270..0.3295) for wider low-profile tyre sidewall
                  if (obj.geometry && !obj.geometry.userData._balenoLowProf && obj.geometry.attributes && obj.geometry.attributes.position) {
                    const posAttr = obj.geometry.attributes.position;
                    const rIn = 0.2114, rOut = 0.3295, rNewIn = 0.270;
                    for (let vi = 0; vi < posAttr.count; vi++) {
                      const vy = posAttr.getY(vi), vz = posAttr.getZ(vi);
                      const rr = Math.hypot(vy, vz);
                      if (rr > 0.05 && rr < rOut) {
                        const t = Math.max(0, Math.min(1, (rr - rIn) / (rOut - rIn)));
                        const rTarget = rNewIn + t * (rOut - rNewIn);
                        const s = rTarget / rr;
                        posAttr.setY(vi, vy * s);
                        posAttr.setZ(vi, vz * s);
                      }
                    }
                    posAttr.needsUpdate = true;
                    obj.geometry.computeVertexNormals();
                    obj.geometry.userData._balenoLowProf = true;
                  }
                }
                m.side = THREE.DoubleSide;
                m.needsUpdate = true;
                return m;
              });
              // Hide original Baleno rim/spokes; keep only outer tyre + brake disc so Scorpio S11 5-spoke chrome alloy fits cleanly
              obj.visible = keepWheelPart;
              obj.material = Array.isArray(obj.material) ? mapped : mapped[0];
              return;
            }

            if (Array.isArray(obj.material)) {
              obj.material = obj.material.map((m) => handleSingleMat(obj, m, pName, nName));
            } else {
              obj.material = handleSingleMat(obj, obj.material, pName, nName);
            }

            if (obj.material === clearGlassMat) {
              obj.userData.baseGlassOpacity = 0.30;
              obj.renderOrder = 3;
              glassMeshes.push(obj);
            } else if (obj.material === lensGlassMat) {
              obj.renderOrder = 3;
              shellMeshes.push(obj);
            } else if (!steerSet.has(obj)) {
              shellMeshes.push(obj);
            }
          });

          const mountWheel = (wNode, cornerIdx) => {
            if (!wNode) return;
            const c = corners[cornerIdx];
            c.spinGroup.updateMatrixWorld(true);
            wNode.updateMatrixWorld(true);
            const wQuat = new THREE.Quaternion();
            const wScale = new THREE.Vector3();
            wNode.getWorldQuaternion(wQuat);
            wNode.getWorldScale(wScale);
            const mount = new THREE.Group();
            mount.quaternion.copy(wQuat);
            mount.scale.set(wScale.x * 1.10, wScale.y * 0.95, wScale.z * 0.95);
            const balenoBlackTyreMat = new THREE.MeshStandardMaterial({
              color: 0x111214,
              roughness: 0.88,
              metalness: 0.04,
              envMap: envTex || null,
              envMapIntensity: 0.25,
              side: THREE.DoubleSide,
            });
            if (wNode.geometry) {
              const wm = new THREE.Mesh(wNode.geometry, wNode.material);
              wm.castShadow = false;
              wm.receiveShadow = false;
              mount.add(wm);
            }
            for (const ch of wNode.children.slice()) {
              mount.add(ch);
            }
            mount.traverse((o) => {
              if (!o.isMesh || !o.material) return;
              const swapTyre = (m) => {
                const mn = (m && m.name ? m.name : "").toLowerCase();
                if (mn.includes("tire") || mn.includes("tyre") || mn.includes("rubber") || !mn.includes("chrome")) {
                  return balenoBlackTyreMat;
                }
                return m;
              };
              o.material = Array.isArray(o.material) ? o.material.map(swapTyre) : swapTyre(o.material);
              o.castShadow = false;
              o.receiveShadow = false;
            });
            if (wNode.parent) wNode.parent.remove(wNode);
            c.spinGroup.add(mount);
          };

          mountWheel(wLF, 0);
          mountWheel(wRF, 1);
          mountWheel(wLR, 2);
          mountWheel(wRR, 3);

          if (steerNode && steerNode.parent) {
            const sParent = steerNode.parent;
            sParent.updateMatrixWorld(true);
            const sBox = new THREE.Box3().setFromObject(steerNode);
            const sCenterW = sBox.getCenter(new THREE.Vector3());
            const steerPivot = new THREE.Group();
            steerPivot.position.copy(sParent.worldToLocal(sCenterW.clone()));
            steerPivot.rotation.x = -0.466;
            sParent.add(steerPivot);
            steerPivot.attach(steerNode);
            parts.steeringWheel = steerPivot;
            parts.steeringAxis = "z";
            parts.steeringDir = 1;
          }

          // Original-style 3D Baleno instrument cluster needles (RPM 0..8 left, Speedo 0..220 right)
          {
            const bBladeMat = new THREE.MeshStandardMaterial({
              color: 0xff3b1f,
              emissive: new THREE.Color(0xff3b1f),
              emissiveIntensity: 0.95,
              roughness: 0.25,
              metalness: 0.1,
            });
            const bTipMat = new THREE.MeshStandardMaterial({
              color: 0xffffff,
              emissive: new THREE.Color(0xffffff),
              emissiveIntensity: 0.90,
              roughness: 0.2,
              metalness: 0.1,
            });
            const bCapMat = new THREE.MeshStandardMaterial({
              color: 0x111318,
              roughness: 0.35,
              metalness: 0.45,
            });
            const bRingMat = new THREE.MeshStandardMaterial({
              color: 0xcbd5e1,
              roughness: 0.20,
              metalness: 0.85,
            });
            const rpmStartAng = (120 * Math.PI) / 180;
            const rpmSweepRad = (233 * Math.PI) / 180;
            const spdStartAng = (110.5 * Math.PI) / 180;
            const spdSweepRad = (219 * Math.PI) / 180;
            const makeBalenoNeedle = (cx, cy, cz, zeroAng) => {
              const holder = new THREE.Group();
              // Seated directly on speedometer dial face (+0.0015m along dial normal), underneath cluster glass (z ~ -0.575)
              holder.position.set(cx, cy, cz);
              holder.rotation.x = -0.320;
              const pivot = new THREE.Group();
              pivot.rotation.z = zeroAng;
              const bladeShape = new THREE.Shape();
              bladeShape.moveTo(-0.0018, -0.0080);
              bladeShape.lineTo(0.0018, -0.0080);
              bladeShape.lineTo(0.00060, 0.0435);
              bladeShape.lineTo(-0.00060, 0.0435);
              bladeShape.closePath();
              const blade = new THREE.Mesh(new THREE.ShapeGeometry(bladeShape), bBladeMat);
              blade.position.z = 0.0005;
              blade.renderOrder = 1;
              pivot.add(blade);
              const spine = new THREE.Mesh(new THREE.PlaneGeometry(0.00075, 0.034), bTipMat);
              spine.position.set(0, 0.0245, 0.0008);
              spine.renderOrder = 1;
              pivot.add(spine);
              const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.0074, 0.0080, 0.0022, 24), bCapMat);
              cap.rotation.x = Math.PI / 2;
              cap.position.z = 0.0011;
              cap.renderOrder = 1;
              pivot.add(cap);
              const ring = new THREE.Mesh(new THREE.RingGeometry(0.0074, 0.0088, 24), bRingMat);
              ring.position.z = 0.0014;
              ring.renderOrder = 1;
              pivot.add(ring);
              holder.add(pivot);
              rawScene.add(holder);
              return pivot;
            };
            const balenoRpmPivot = makeBalenoNeedle(0.23950, 0.05150, -0.59735, rpmStartAng);
            const balenoSpeedPivot = makeBalenoNeedle(0.41450, 0.05200, -0.59752, spdStartAng);
            parts.custom.balenoNeedles = {
              rpmPivot: balenoRpmPivot,
              speedPivot: balenoSpeedPivot,
              rpmHolder: balenoRpmPivot.parent,
              speedHolder: balenoSpeedPivot.parent,
              bladeMat: bBladeMat,
              tipMat: bTipMat,
              rpmStartAng,
              rpmSweepRad,
              spdStartAng,
              spdSweepRad,
              rpmSmooth: 0,
              spdSmooth: 0,
            };
          }

          const plateAssets = getIndPlateAssets();
          if (plateAssets) {
            const frontPlate = new THREE.Mesh(plateAssets.plateGeo, plateAssets.plateMats);
            frontPlate.position.set(0.0, -0.430, -1.955);
            frontPlate.rotation.y = Math.PI;
            frontPlate.scale.set(0.92, 0.92, 1.0);
            rawScene.add(frontPlate);

            const rearPlate = new THREE.Mesh(plateAssets.plateGeo, plateAssets.plateMats);
            rearPlate.position.set(0.0, -0.328, 1.982);
            rearPlate.rotation.x = -0.10;
            rearPlate.scale.set(0.92, 0.92, 1.0);
            rawScene.add(rearPlate);
          }

          // Reuse Scorpio Classic (S11) Red & Blue Police Grille LED Strobe Modules adapted to Baleno's front grille
          {
            const strobeGroup = new THREE.Group();
            const housingMat = new THREE.MeshStandardMaterial({ color: 0x111418, roughness: 0.45, metalness: 0.35 });
            const redLedMat = new THREE.MeshStandardMaterial({ color: 0x3b0808, emissive: 0xff1111, emissiveIntensity: 0, roughness: 0.2, metalness: 0.1 });
            const blueLedMat = new THREE.MeshStandardMaterial({ color: 0x08193b, emissive: 0x1a75ff, emissiveIntensity: 0, roughness: 0.2, metalness: 0.1 });
            const glowCanvas = document.createElement("canvas");
            glowCanvas.width = 64;
            glowCanvas.height = 64;
            const gCtx = glowCanvas.getContext("2d");
            const grad = gCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
            grad.addColorStop(0, "rgba(255,255,255,0.95)");
            grad.addColorStop(0.35, "rgba(255,255,255,0.45)");
            grad.addColorStop(1, "rgba(255,255,255,0)");
            gCtx.fillStyle = grad;
            gCtx.fillRect(0, 0, 64, 64);
            const glowTex = new THREE.CanvasTexture(glowCanvas);
            const redGlowMat = new THREE.MeshBasicMaterial({ map: glowTex, color: 0xff2222, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
            const blueGlowMat = new THREE.MeshBasicMaterial({ map: glowTex, color: 0x2288ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
            const podGeo = new THREE.BoxGeometry(0.15, 0.036, 0.032);
            const ledGeo = new THREE.BoxGeometry(0.13, 0.024, 0.013);
            const glowGeo = new THREE.PlaneGeometry(0.36, 0.20);

            const makeStrobePod = (xPos, ledMat, glowMat) => {
              const pod = new THREE.Group();
              pod.position.set(xPos, -0.21, -1.94);
              const housing = new THREE.Mesh(podGeo, housingMat);
              const led = new THREE.Mesh(ledGeo, ledMat);
              led.position.z = -0.014;
              const glow = new THREE.Mesh(glowGeo, glowMat);
              glow.position.z = -0.025;
              glow.rotation.y = Math.PI;
              pod.add(housing, led, glow);
              strobeGroup.add(pod);
            };
            makeStrobePod(-0.20, redLedMat, redGlowMat);
            makeStrobePod(0.20, blueLedMat, blueGlowMat);

            const strobeLight = new THREE.PointLight(0xff1a1a, 0, 8.5, 1.8);
            strobeLight.position.set(0, -0.21, -2.14);
            strobeGroup.add(strobeLight);
            rawScene.add(strobeGroup);
            parts.custom.policeStrobe = {
              redMat: redLedMat,
              blueMat: blueLedMat,
              redGlow: redGlowMat,
              blueGlow: blueGlowMat,
              pointLight: strobeLight,
            };
          }

          // Fit exact Scorpio S11 5-spoke chrome alloy wheels (assets/vehicles/s11_alloy_5spoke.glb) to Baleno
          loadGlbResilient(
            loader,
            "assets/vehicles/s11_alloy_5spoke.glb",
            "Scorpio S11 5-Spoke Chrome Alloy",
            4988280,
            (alloyGltf) => {
              setModelLoadStatus(null);
              if (buildGen !== _buildGeneration) return;
              const alloyScene = alloyGltf.scene;
              alloyScene.updateMatrixWorld(true);
              const invAlloy = new THREE.Matrix4().copy(alloyScene.matrixWorld).invert();
              const relM = new THREE.Matrix4(), nMatM = new THREE.Matrix3(), tv = new THREE.Vector3();
              const byMat = new Map();
              alloyScene.traverse((o) => {
                if (!o.isMesh || !o.material || !o.geometry) return;
                const m = o.material;
                if (!byMat.has(m.uuid)) {
                  const chromeMat = new THREE.MeshPhysicalMaterial({
                    color: 0xffffff,
                    metalness: 0.96,
                    roughness: 0.04,
                    clearcoat: 1.0,
                    clearcoatRoughness: 0.02,
                    envMap: envTex || null,
                    envMapIntensity: 3.6,
                    emissive: new THREE.Color(0x334155),
                    emissiveIntensity: 0.05,
                    side: THREE.DoubleSide,
                  });
                  byMat.set(m.uuid, { mat: chromeMat, list: [] });
                }
                byMat.get(m.uuid).list.push(o);
              });
              const mergedGroup = new THREE.Group();
              byMat.forEach(({ mat, list }) => {
                let totV = 0, totI = 0;
                for (const m of list) {
                  const g = m.geometry;
                  totV += g.attributes.position.count;
                  totI += g.index ? g.index.count : g.attributes.position.count;
                }
                const pos = new Float32Array(totV * 3), norm = new Float32Array(totV * 3), uv = new Float32Array(totV * 2);
                const idx = new (totV > 65535 ? Uint32Array : Uint16Array)(totI);
                let vo = 0, io = 0;
                for (const m of list) {
                  const g = m.geometry;
                  relM.multiplyMatrices(invAlloy, m.matrixWorld);
                  nMatM.getNormalMatrix(relM);
                  const flip = relM.determinant() < 0;
                  const pa = g.attributes.position, na = g.attributes.normal, ua = g.attributes.uv, gi = g.index;
                  for (let v = 0; v < pa.count; v++) {
                    tv.fromBufferAttribute(pa, v).applyMatrix4(relM);
                    pos[(vo + v) * 3] = tv.x; pos[(vo + v) * 3 + 1] = tv.y; pos[(vo + v) * 3 + 2] = tv.z;
                    if (na) {
                      tv.fromBufferAttribute(na, v).applyMatrix3(nMatM).normalize();
                      norm[(vo + v) * 3] = tv.x; norm[(vo + v) * 3 + 1] = tv.y; norm[(vo + v) * 3 + 2] = tv.z;
                    }
                    if (ua) { uv[(vo + v) * 2] = ua.getX(v); uv[(vo + v) * 2 + 1] = ua.getY(v); }
                  }
                  const cnt = gi ? gi.count : pa.count;
                  for (let k = 0; k < cnt; k += 3) {
                    const a0 = gi ? gi.getX(k) : k;
                    const a1 = gi ? gi.getX(k + 1) : k + 1;
                    const a2 = gi ? gi.getX(k + 2) : k + 2;
                    idx[io++] = vo + a0;
                    idx[io++] = vo + (flip ? a2 : a1);
                    idx[io++] = vo + (flip ? a1 : a2);
                  }
                  vo += pa.count;
                }
                const mg = new THREE.BufferGeometry();
                mg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
                mg.setAttribute("normal", new THREE.BufferAttribute(norm, 3));
                mg.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
                mg.setIndex(new THREE.BufferAttribute(idx, 1));
                const mm = new THREE.Mesh(mg, mat);
                mm.castShadow = false;
                mm.receiveShadow = false;
                mergedGroup.add(mm);
              });
              const aBox = new THREE.Box3().setFromObject(mergedGroup);
              const aCtr = aBox.getCenter(new THREE.Vector3());
              const aSz = aBox.getSize(new THREE.Vector3());
              const alloyUnit = new THREE.Group();
              mergedGroup.position.set(-aCtr.x, -aCtr.y, -aCtr.z);
              alloyUnit.add(mergedGroup);
              const radScale = aSz.y > 0 ? (0.526 / aSz.y) : 0.528;
              const widthScale = aSz.x > 0 ? (0.220 / aSz.x) : 0.440;
              alloyUnit.scale.set(widthScale, radScale, radScale);
              for (let i = 0; i < 4; i++) {
                if (corners[i] && corners[i].spinGroup) {
                  const rimClone = alloyUnit.clone(true);
                  rimClone.rotation.y = (i % 2 === 0) ? 0 : Math.PI;
                  corners[i].spinGroup.add(rimClone);
                }
              }
            },
            (err) => {
              setModelLoadStatus(null);
              console.warn("Failed to load s11_alloy_5spoke.glb for Baleno:", err);
            }
          );

          if (typeof onReady === "function") onReady(parts);
          resolve(parts);
        },
        (err) => {
          setModelLoadStatus("Failed to load Maruti Suzuki Baleno — please refresh", 100);
          console.error("Failed to load maruti_baleno.glb:", err);
          reject(err);
        }
      );
    });
    return parts;
  }

  /**
   * Build the Toyota Innova (2.4L 2GD-FTV) from assets/vehicles/toyota_innova.glb (.gz)
   */
  function buildInnovaModel(carRoot, spec, assets, onReady) {
    const buildGen = _buildGeneration;
    const bodyRoot = new THREE.Group();
    bodyRoot.position.y = spec.chassis.cgHeight;
    carRoot.add(bodyRoot);

    const chassisPivot = new THREE.Group();
    chassisPivot.position.y = -spec.chassis.cgHeight;
    bodyRoot.add(chassisPivot);

    const mechFrameGroup = new THREE.Group();
    mechFrameGroup.visible = false;
    bodyRoot.add(mechFrameGroup);

    const bodyTiltGroup = new THREE.Group();
    chassisPivot.add(bodyTiltGroup);

    const wb = spec.chassis.wheelbase;
    const frontX = wb * spec.chassis.frontWeightBias;
    const rearX = -(wb - frontX);
    const halfF = spec.chassis.trackFront * 0.5;
    const halfR = spec.chassis.trackRear * 0.5;

    const cornerCoords = [
      { name: "FL", x: frontX, y: halfF, r: spec.tires.front.radiusM },
      { name: "FR", x: frontX, y: -halfF, r: spec.tires.front.radiusM },
      { name: "RL", x: rearX, y: halfR, r: spec.tires.rear.radiusM },
      { name: "RR", x: rearX, y: -halfR, r: spec.tires.rear.radiusM },
    ];

    const corners = cornerCoords.map((cc) => {
      const hubGroup = new THREE.Group();
      hubGroup.position.set(-cc.y, cc.r, -cc.x);
      carRoot.add(hubGroup);
      const knuckleYaw = new THREE.Group();
      hubGroup.add(knuckleYaw);
      const knuckleCamber = new THREE.Group();
      knuckleYaw.add(knuckleCamber);
      const spinGroup = new THREE.Group();
      knuckleCamber.add(spinGroup);
      const rotorMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, metalness: 0.78, roughness: 0.35 });
      return {
        hubGroup, knuckleYaw, knuckleCamber, spinGroup, rotorMat,
        inboardLowerF: { x: 0, y: 0, z: 0 }, inboardLowerR: { x: 0, y: 0, z: 0 },
        inboardUpperF: { x: 0, y: 0, z: 0 }, inboardUpperR: { x: 0, y: 0, z: 0 },
        shockTower: { x: 0, y: 0, z: 0 },
        lowerArmF: new THREE.Object3D(), lowerArmR: new THREE.Object3D(),
        upperArmF: new THREE.Object3D(), upperArmR: new THREE.Object3D(),
        coilover: new THREE.Object3D(),
      };
    });

    const headMats = [];
    const drlMats = [];
    const tailMats = [];
    const brakeMats = [];
    const reverseMats = [];
    const indLeftMats = [];
    const indRightMats = [];
    const glassMeshes = [];
    const shellMeshes = [];

    let _readyPromise = null;
    const parts = {
      bodyRoot,
      chassisPivot,
      bodyTiltGroup,
      mechFrameGroup,
      corners,
      headLightMat: headMats,
      drlMat: drlMats,
      tailLightMat: tailMats,
      brakeLightMat: brakeMats,
      reverseLightMat: reverseMats,
      indLeftMat: indLeftMats,
      indRightMat: indRightMats,
      glassMeshes,
      shellMeshes,
      interiorMeshes: [],
      chaseInteriorGroup: null,
      steeringWheel: null,
      steeringAxis: "z",
      steeringDir: 1,
      attachments: null,
      bodyPaintMat: null,
      skipSetupWheelScale: true,
      lockWheelConfig: true,
      readyPromise: () => _readyPromise,
      baseWheelRadius: spec.tires.front.radiusM,
      specWidthMm: 256,
      custom: {},
    };

    const loader = new THREE.GLTFLoader();
    setModelLoadStatus("Loading Toyota Innova 3D model: 0%", 2);
    _readyPromise = new Promise((resolve, reject) => {
      loadGlbResilient(
        loader,
        "assets/vehicles/toyota_innova.glb",
        "Toyota Innova",
        25280568,
        (gltf) => {
          setModelLoadStatus(null);
          if (buildGen !== _buildGeneration) {
            resolve(parts);
            return;
          }
          const rawScene = gltf.scene;
          bodyTiltGroup.add(rawScene);
          // Ground tire bottom (-1.059 -> 0 world, i.e. 1.059 - cgHeight(0.660) = 0.399) and align axles
          bodyTiltGroup.position.set(0, 0.457, 0.394);
          carRoot.updateMatrixWorld(true);

          const findExact = (name) => {
            let found = null;
            rawScene.traverse((o) => {
              if (!found && (o.name || "").toLowerCase() === name.toLowerCase()) found = o;
            });
            return found;
          };

          const wLF = findExact("wheel_lf_wheel");
          const wRF = findExact("wheel_rf_wheel");
          const wLR = findExact("wheel_lr_wheel");
          const wRR = findExact("wheel_rr_wheel");
          const steerNode = findExact("steeringwheel");

          const wheelSet = new Set();
          for (const wn of [wLF, wRF, wLR, wRR]) {
            if (wn) wn.traverse((o) => wheelSet.add(o));
          }
          const steerSet = new Set();
          if (steerNode) steerNode.traverse((o) => steerSet.add(o));

          const envTex = assets && assets.envTex ? assets.envTex : null;
          const stealthMat = new THREE.MeshPhysicalMaterial({
            color: new THREE.Color(spec.color || "#e2e8f0"),
            metalness: 0.22,
            roughness: 0.14,
            clearcoat: 0.96,
            clearcoatRoughness: 0.05,
            envMap: envTex,
            envMapIntensity: 1.35,
            side: THREE.DoubleSide,
          });
          stealthMat.userData.scorpioS11BlackTuning = true;

          const clearGlassMat = new THREE.MeshPhysicalMaterial({
            color: 0x0b1118,
            transparent: true,
            opacity: 0.30,
            metalness: 0.12,
            roughness: 0.03,
            clearcoat: 1.0,
            clearcoatRoughness: 0.03,
            envMap: envTex,
            envMapIntensity: 1.55,
            depthWrite: false,
            side: THREE.DoubleSide,
          });
          clearGlassMat.userData.exteriorTintHex = 0x0b1118;
          clearGlassMat.userData.forceExteriorOpacity = 0.30;

          const lensGlassMat = new THREE.MeshPhysicalMaterial({
            color: 0x990c12,
            emissive: new THREE.Color(0x3a0305),
            emissiveIntensity: 0.25,
            transparent: true,
            opacity: 0.88,
            metalness: 0.18,
            roughness: 0.06,
            clearcoat: 1.0,
            clearcoatRoughness: 0.04,
            envMap: envTex,
            envMapIntensity: 1.80,
            depthWrite: true,
            side: THREE.DoubleSide,
          });

          const makeLightClone = (origMat, hex, baseHex) => {
            const cm = origMat.clone();
            cm.vertexColors = false;
            const sd = (origMat.userData && origMat.userData.samplers && origMat.userData.samplers.DiffuseSampler || "").toLowerCase();
            if (sd === "blank_normal") {
              cm.map = null;
              cm.emissiveMap = null;
            } else if (cm.map) {
              cm.emissiveMap = cm.map;
            }
            if (baseHex !== undefined) cm.color.setHex(baseHex);
            cm.emissive = new THREE.Color(hex);
            cm.emissiveIntensity = 0;
            cm.roughness = 0.16;
            cm.metalness = 0.22;
            cm.side = THREE.DoubleSide;
            return cm;
          };
          const lightMatsByNode = new Map();
          const getLightMat = (key, origMat, hex, baseHex) => {
            const cacheKey = key + "_" + origMat.uuid;
            if (!lightMatsByNode.has(cacheKey)) {
              lightMatsByNode.set(cacheKey, makeLightClone(origMat, hex, baseHex));
            }
            return lightMatsByNode.get(cacheKey);
          };

          const handleSingleMat = (obj, origMat, pName, parentDoorName) => {
            const mName = (origMat.name || "").toLowerCase();
            const samplerDiff = (origMat.userData && origMat.userData.samplers && origMat.userData.samplers.DiffuseSampler || "").toLowerCase();

            if (mName === "vehicle_paint1") return stealthMat;
            if (mName === "vehicle_vehglass") {
              const isWin = !isNonWindowGlassTarget(obj, pName, parentDoorName) && (pName.startsWith("windscreen") || pName.startsWith("window") || pName.startsWith("door_") || pName === "boot" || pName === "gla");
              if (isWin) return clearGlassMat;
              if (samplerDiff === "glass_red" || samplerDiff === "darkredglass" || samplerDiff === "red") return lensGlassMat;
              if (isNonWindowGlassTarget(obj, pName, parentDoorName)) {
                const cm = origMat.clone(); cm.color.setHex(0xdbeafe); cm.transparent = true; cm.opacity = 0.24; cm.depthWrite = false; return cm;
              }
              return clearGlassMat;
            }
            if (mName === "vehicle_lightsemissive") {
              if (pName.startsWith("headlig")) {
                const lm = getLightMat("head", origMat, 0xfff4d6);
                if (!headMats.includes(lm)) headMats.push(lm);
                return lm;
              }
              if (pName.startsWith("taillight")) {
                const lm = getLightMat("tail", origMat, 0xe60000, 0x990c12);
                if (!tailMats.includes(lm)) tailMats.push(lm);
                return lm;
              }
              if (pName.startsWith("brakelig")) {
                const lm = getLightMat("brake", origMat, 0xe60000, 0xa80d14);
                if (!brakeMats.includes(lm)) brakeMats.push(lm);
                return lm;
              }
              if (pName.startsWith("reversinglight")) {
                const lm = getLightMat("rev", origMat, 0xf8fafc, 0xe2e8f0);
                if (!reverseMats.includes(lm)) reverseMats.push(lm);
                return lm;
              }
              if (pName.startsWith("indicator_l") || (pName === "indi" && parentDoorName === "door_dside_f")) {
                const lm = getLightMat("indL", origMat, 0xff9800, 0xb45309);
                if (!indLeftMats.includes(lm)) indLeftMats.push(lm);
                return lm;
              }
              if (pName.startsWith("indicator_r") || (pName === "indi" && parentDoorName === "door_pside_f")) {
                const lm = getLightMat("indR", origMat, 0xff9800, 0xb45309);
                if (!indRightMats.includes(lm)) indRightMats.push(lm);
                return lm;
              }
            }

            if (mName === "vehicle_licenseplate") return new THREE.MeshBasicMaterial({ visible: false });
            if (mName === "vehicle_dash_emissive") {
              return origMat;
            }

            if (steerSet.has(obj) && mName === "vehicle_mesh") {
              // Polished chrome Toyota steering-wheel emblem (preserving exact 3D logo mesh)
              const logoMat = new THREE.MeshStandardMaterial({
                color: 0xf8fafc,
                metalness: 0.96,
                roughness: 0.08,
                envMap: envTex,
                envMapIntensity: 2.35,
                side: THREE.DoubleSide,
              });
              return logoMat;
            }

            if (origMat.roughness !== undefined && (mName === "vehicle_interior2" || mName === "vehicle_mesh" || mName === "vehicle_detail2" || mName === "decal")) {
              if (samplerDiff === "innova_sticker") {
                if (origMat.map) { origMat.map.anisotropy = 8; origMat.emissiveMap = origMat.map; }
                origMat.emissive = new THREE.Color(0xffffff);
                origMat.emissiveIntensity = 0.42;
                origMat.roughness = 0.28;
                origMat.metalness = 0.05;
              } else if (samplerDiff === "innova_decals") {
                if (origMat.map) { origMat.map.anisotropy = 8; origMat.emissiveMap = origMat.map; }
                origMat.emissive = new THREE.Color(0xe0f2fe);
                origMat.emissiveIntensity = 0.45;
                origMat.roughness = 0.35;
                origMat.metalness = 0.08;
              } else if (samplerDiff === "wood") {
                origMat.roughness = 0.24;
                origMat.metalness = 0.06;
                if (envTex) { origMat.envMap = envTex; origMat.envMapIntensity = 1.25; }
              } else if (samplerDiff === "black" || samplerDiff === "blaak") {
                origMat.color.setHex(0x1a1e26);
                origMat.roughness = 0.54;
                origMat.metalness = 0.08;
                if (envTex) { origMat.envMap = envTex; origMat.envMapIntensity = 0.85; }
              } else if (samplerDiff === "graze" || samplerDiff === "sliver4" || samplerDiff === "chrome") {
                origMat.color.setHex(0xd1d5db);
                origMat.roughness = 0.28;
                origMat.metalness = 0.65;
                if (envTex) { origMat.envMap = envTex; origMat.envMapIntensity = 1.35; }
              } else {
                origMat.roughness = 0.50;
                origMat.metalness = 0.10;
                if (envTex) { origMat.envMap = envTex; origMat.envMapIntensity = 1.00; }
              }
              origMat.needsUpdate = true;
            }
            return origMat;
          };

          parts.bodyPaintMat = stealthMat;
          parts.custom = { stealthMat, clearGlassMat, envReflectiveMats: [stealthMat, clearGlassMat, lensGlassMat], interiorMats: [] };

          let innovaTyreMat = null;
          const innovaSpokeMat = new THREE.MeshStandardMaterial({
            color: 0xe2e8f0,
            roughness: 0.16,
            metalness: 0.88,
            envMap: envTex,
            envMapIntensity: 1.85,
            side: THREE.DoubleSide,
          });
          const innovaBarrelMat = new THREE.MeshStandardMaterial({
            color: 0x4b5563,
            roughness: 0.28,
            metalness: 0.78,
            envMap: envTex,
            envMapIntensity: 1.40,
            side: THREE.DoubleSide,
          });

          rawScene.traverse((obj) => {
            const nName = (obj.name || "").toLowerCase();
            if (nName === "dials" || nName === "extra_1" || nName.startsWith("extra_2") || nName.startsWith("extra_3") || nName.includes("lowlod") || nName.includes("slipstream") || nName.includes("neon_") || nName === "overheat" || nName === "overheat_2") {
              obj.visible = false;
              return;
            }
            if (!obj.isMesh || !obj.material) return;
            obj.castShadow = false;
            obj.receiveShadow = false;
            if (nName.startsWith("steeringwheel")) {
              if (obj.geometry && obj.geometry.attributes && obj.geometry.attributes.color) {
                obj.geometry.deleteAttribute("color");
              }
            }

            if (wheelSet.has(obj)) {
              if (obj.geometry && !obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
              const bb = obj.geometry && obj.geometry.boundingBox;
              const radius = bb ? Math.max(Math.abs(bb.max.y), Math.abs(bb.min.y), Math.abs(bb.max.z), Math.abs(bb.min.z)) : 0.35;
              const thickX = bb ? (bb.max.x - bb.min.x) : 0.25;
              const isTyre = radius > 0.28;
              const isOuterMachinedAlloy = !isTyre && thickX < 0.11;
              const pickWheelMat = (origM) => {
                if (isTyre) {
                  if (!innovaTyreMat) {
                    innovaTyreMat = origM.clone();
                    innovaTyreMat.vertexColors = false;
                    innovaTyreMat.color.setHex(0x1e2228);
                    innovaTyreMat.roughness = 0.72;
                    innovaTyreMat.metalness = 0.08;
                    if (envTex) { innovaTyreMat.envMap = envTex; innovaTyreMat.envMapIntensity = 0.45; }
                    innovaTyreMat.side = THREE.DoubleSide;
                    innovaTyreMat.needsUpdate = true;
                  }
                  return innovaTyreMat;
                }
                return isOuterMachinedAlloy ? innovaSpokeMat : innovaBarrelMat;
              };
              if (Array.isArray(obj.material)) {
                obj.material = obj.material.map((m) => (m ? pickWheelMat(m) : m));
              } else if (obj.material) {
                obj.material = pickWheelMat(obj.material);
              }
              return;
            }

            let pName = nName;
            let parentDoorName = obj.parent ? (obj.parent.name || "").toLowerCase() : "";
            let cur = obj;
            while (cur && cur !== rawScene) {
              const cn = (cur.name || "").toLowerCase();
              if (
                cn.startsWith("headlig") || cn.startsWith("taillight") || cn.startsWith("brakelig") ||
                cn.startsWith("reversinglight") || cn.startsWith("indicator_") || cn === "indi"
              ) {
                pName = cn;
                parentDoorName = cur.parent ? (cur.parent.name || "").toLowerCase() : "";
                break;
              }
              cur = cur.parent;
            }

            if (Array.isArray(obj.material)) {
              obj.material = obj.material.map((m) => handleSingleMat(obj, m, pName, parentDoorName));
            } else {
              obj.material = handleSingleMat(obj, obj.material, pName, parentDoorName);
            }

            if (obj.material === clearGlassMat) {
              obj.userData.baseGlassOpacity = 0.30;
              obj.renderOrder = 3;
              glassMeshes.push(obj);
            } else if (obj.material === lensGlassMat) {
              obj.renderOrder = 3;
              shellMeshes.push(obj);
            } else if (!steerSet.has(obj)) {
              shellMeshes.push(obj);
            }
          });

          const mountWheel = (wNode, cornerIdx) => {
            if (!wNode) return;
            const c = corners[cornerIdx];
            c.spinGroup.updateMatrixWorld(true);
            wNode.updateMatrixWorld(true);
            const wQuat = new THREE.Quaternion();
            const wScale = new THREE.Vector3();
            wNode.getWorldQuaternion(wQuat);
            wNode.getWorldScale(wScale);
            const mount = new THREE.Group();
            mount.quaternion.copy(wQuat);
            mount.scale.copy(wScale);
            if (wNode.geometry) {
              const wm = new THREE.Mesh(wNode.geometry, wNode.material);
              wm.castShadow = false;
              wm.receiveShadow = false;
              mount.add(wm);
            }
            for (const ch of wNode.children.slice()) {
              mount.add(ch);
            }
            if (wNode.parent) wNode.parent.remove(wNode);
            c.spinGroup.add(mount);
          };

          mountWheel(wLF, 0);
          mountWheel(wRF, 1);
          mountWheel(wLR, 2);
          mountWheel(wRR, 3);

          if (steerNode && steerNode.parent) {
            const sParent = steerNode.parent;
            sParent.updateMatrixWorld(true);
            const sBox = new THREE.Box3().setFromObject(steerNode);
            const sCenterW = sBox.getCenter(new THREE.Vector3());
            const steerPivot = new THREE.Group();
            steerPivot.position.copy(sParent.worldToLocal(sCenterW.clone()));
            steerPivot.rotation.x = -0.44;
            sParent.add(steerPivot);
            steerPivot.attach(steerNode);
            parts.steeringWheel = steerPivot;
            parts.steeringAxis = "z";
            parts.steeringDir = 1;
          }

          // 2016-2020 Toyota Innova Crysta Optitron Cluster (Left Tachometer 0..6, Central 4.2" TFT MID, Right Speedometer 0..200 km/h)
          {
            const makeOptitronDialTex = (kind) => {
              const sz = 512;
              const c = document.createElement("canvas");
              c.width = sz;
              c.height = sz;
              const ctx = c.getContext("2d");
              const cx = sz / 2, cy = sz / 2;

              // Deep Optitron dark background
              const bgGrad = ctx.createRadialGradient(cx, cy, 40, cx, cy, 248);
              bgGrad.addColorStop(0, "#050914");
              bgGrad.addColorStop(0.75, "#070d1c");
              bgGrad.addColorStop(1, "#03060e");
              ctx.fillStyle = bgGrad;
              ctx.beginPath();
              ctx.arc(cx, cy, 250, 0, Math.PI * 2);
              ctx.fill();

              // Iconic Innova Crysta blue illuminated Optitron outer ring
              ctx.save();
              ctx.strokeStyle = "#0ea5e9";
              ctx.lineWidth = 10;
              ctx.shadowColor = "#38bdf8";
              ctx.shadowBlur = 16;
              ctx.beginPath();
              ctx.arc(cx, cy, 232, 0, Math.PI * 2);
              ctx.stroke();
              ctx.strokeStyle = "#7dd3fc";
              ctx.lineWidth = 2.5;
              ctx.shadowBlur = 0;
              ctx.beginPath();
              ctx.arc(cx, cy, 224, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();

              // Calibrated 270 deg sweep (-225 deg to +45 deg in canvas 0-right coords, i.e. 7:30 to 4:30)
              const startA = (135 * Math.PI) / 180;
              const sweepA = (270 * Math.PI) / 180;

              if (kind === "rpm") {
                const maxVal = 6;
                for (let i = 0; i <= 24; i++) {
                  const f = i / 24;
                  const a = startA + f * sweepA;
                  const val = f * maxVal;
                  const isMajor = i % 4 === 0;
                  const isRed = val >= 4.5;
                  const rOut = 212;
                  const rIn = isMajor ? 186 : 198;
                  ctx.strokeStyle = isRed ? "#ef4444" : "#f8fafc";
                  ctx.lineWidth = isMajor ? 4.5 : 2;
                  ctx.beginPath();
                  ctx.moveTo(cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn);
                  ctx.lineTo(cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut);
                  ctx.stroke();
                  if (isMajor) {
                    const rTxt = 158;
                    ctx.fillStyle = isRed ? "#f87171" : "#f8fafc";
                    ctx.font = "bold 34px sans-serif";
                    ctx.textAlign = "center";
                    ctx.textBaseline = "middle";
                    ctx.fillText(String(Math.round(val)), cx + Math.cos(a) * rTxt, cy + Math.sin(a) * rTxt);
                  }
                }
                ctx.fillStyle = "#94a3b8";
                ctx.font = "bold 18px sans-serif";
                ctx.textAlign = "center";
                ctx.fillText("x1000 r/min", cx, cy + 78);
              } else {
                const maxVal = 200;
                for (let i = 0; i <= 40; i++) {
                  const f = i / 40;
                  const a = startA + f * sweepA;
                  const val = f * maxVal;
                  const isMajor = i % 4 === 0;
                  const isHalf = i % 2 === 0;
                  const rOut = 212;
                  const rIn = isMajor ? 186 : isHalf ? 195 : 202;
                  ctx.strokeStyle = "#f8fafc";
                  ctx.lineWidth = isMajor ? 4.5 : 2;
                  ctx.beginPath();
                  ctx.moveTo(cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn);
                  ctx.lineTo(cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut);
                  ctx.stroke();
                  if (isMajor) {
                    const rTxt = 154;
                    ctx.fillStyle = "#f8fafc";
                    ctx.font = "bold 28px sans-serif";
                    ctx.textAlign = "center";
                    ctx.textBaseline = "middle";
                    ctx.fillText(String(Math.round(val)), cx + Math.cos(a) * rTxt, cy + Math.sin(a) * rTxt);
                  }
                }
                ctx.fillStyle = "#38bdf8";
                ctx.font = "bold 20px sans-serif";
                ctx.textAlign = "center";
                ctx.fillText("km/h", cx, cy + 78);
              }

              const tex = new THREE.CanvasTexture(c);
              tex.anisotropy = 8;
              return tex;
            };

            const rpmDialTex = makeOptitronDialTex("rpm");
            const spdDialTex = makeOptitronDialTex("speed");
            const rpmDialMat = new THREE.MeshStandardMaterial({
              map: rpmDialTex,
              emissiveMap: rpmDialTex,
              emissive: new THREE.Color(0xffffff),
              emissiveIntensity: 0.90,
              roughness: 0.35,
              metalness: 0.05,
            });
            const spdDialMat = new THREE.MeshStandardMaterial({
              map: spdDialTex,
              emissiveMap: spdDialTex,
              emissive: new THREE.Color(0xffffff),
              emissiveIntensity: 0.90,
              roughness: 0.35,
              metalness: 0.05,
            });
            const dialGeo = new THREE.CircleGeometry(0.049, 48);
            const rpmDialMesh = new THREE.Mesh(dialGeo, rpmDialMat);
            rpmDialMesh.position.set(0.29225, 0.05455, -1.0534);
            rpmDialMesh.rotation.x = -0.48;
            rawScene.add(rpmDialMesh);

            const spdDialMesh = new THREE.Mesh(dialGeo, spdDialMat);
            spdDialMesh.position.set(0.48475, 0.05425, -1.0539);
            spdDialMesh.rotation.x = -0.48;
            rawScene.add(spdDialMesh);

            // Calibrated 3D Optitron Needles (Three.js rotation.z: +135 deg = 0, sweeping -270 deg clockwise)
            const needleMat = new THREE.MeshStandardMaterial({
              color: 0xff2e1f,
              emissive: new THREE.Color(0xff2e1f),
              emissiveIntensity: 1.15,
              roughness: 0.20,
              metalness: 0.10,
            });
            const capMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.30, metalness: 0.55 });
            const ringMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.16, metalness: 0.88 });
            const startAng = (135 * Math.PI) / 180;
            const sweepRad = (270 * Math.PI) / 180;
            const makeCrystalNeedle = (cx, cy, cz) => {
              const holder = new THREE.Group();
              holder.position.set(cx, cy, cz);
              holder.rotation.x = -0.48;
              const pivot = new THREE.Group();
              pivot.rotation.z = startAng;
              const bShape = new THREE.Shape();
              bShape.moveTo(-0.0017, -0.0085);
              bShape.lineTo(0.0017, -0.0085);
              bShape.lineTo(0.00055, 0.0410);
              bShape.lineTo(-0.00055, 0.0410);
              bShape.closePath();
              const blade = new THREE.Mesh(new THREE.ShapeGeometry(bShape), needleMat);
              blade.position.z = 0.0005;
              blade.renderOrder = 2;
              pivot.add(blade);
              const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.0068, 0.0074, 0.0022, 24), capMat);
              cap.rotation.x = Math.PI / 2;
              cap.position.z = 0.0011;
              cap.renderOrder = 2;
              pivot.add(cap);
              const ring = new THREE.Mesh(new THREE.RingGeometry(0.0068, 0.0082, 24), ringMat);
              ring.position.z = 0.0014;
              ring.renderOrder = 2;
              pivot.add(ring);
              holder.add(pivot);
              rawScene.add(holder);
              return pivot;
            };
            const rpmPivot = makeCrystalNeedle(0.29225, 0.05455, -1.0510);
            const speedPivot = makeCrystalNeedle(0.48475, 0.05425, -1.0510);
            parts.custom.innovaCluster = {
              rpmPivot,
              speedPivot,
              rpmStartAng: startAng,
              rpmSweepRad: sweepRad,
              spdStartAng: startAng,
              spdSweepRad: sweepRad,
              needleMat,
              dialMat: spdDialMat,
              rpmSmooth: 0,
              spdSmooth: 0,
            };

            // Central 4.2" TFT Multi-Information Display (MID)
            const midCanvas = document.createElement("canvas");
            midCanvas.width = 256;
            midCanvas.height = 160;
            const midTex = new THREE.CanvasTexture(midCanvas);
            midTex.anisotropy = 8;
            const midMat = new THREE.MeshStandardMaterial({
              map: midTex,
              emissiveMap: midTex,
              emissive: new THREE.Color(0xffffff),
              emissiveIntensity: 0.92,
              roughness: 0.30,
              metalness: 0.05,
            });
            const midMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.058, 0.036), midMat);
            midMesh.position.set(0.3883, 0.0410, -1.0528);
            midMesh.rotation.x = -0.48;
            midMesh.renderOrder = 2;
            rawScene.add(midMesh);
            parts.custom.innovaMid = { w: 256, h: 160, ctx: midCanvas.getContext("2d"), tex: midTex };
            updateInnovaMid(parts.custom.innovaMid, spec ? { drivetrain: { engineRunning: false, rpm: 0 }, speedKmh: 0 } : null);
          }

          // Reuse Scorpio-N rear IND number plate fitted into Innova's rear holder
          const plateAssets = getIndPlateAssets();
          if (plateAssets) {
            const rearPlate = new THREE.Mesh(plateAssets.plateGeo, plateAssets.plateMats);
            rearPlate.position.set(-0.005, -0.081, 2.126);
            rearPlate.rotation.x = -0.08;
            rearPlate.scale.set(0.76, 0.88, 1.0);
            rawScene.add(rearPlate);
          }

          // Reuse Scorpio Classic (S11) Red & Blue Police Grille LED Strobe Modules adapted to Innova's front grille
          {
            const strobeGroup = new THREE.Group();
            const housingMat = new THREE.MeshStandardMaterial({ color: 0x111418, roughness: 0.45, metalness: 0.35 });
            const redLedMat = new THREE.MeshStandardMaterial({ color: 0x3b0808, emissive: 0xff1111, emissiveIntensity: 0, roughness: 0.2, metalness: 0.1 });
            const blueLedMat = new THREE.MeshStandardMaterial({ color: 0x08193b, emissive: 0x1a75ff, emissiveIntensity: 0, roughness: 0.2, metalness: 0.1 });
            const glowCanvas = document.createElement("canvas");
            glowCanvas.width = 64;
            glowCanvas.height = 64;
            const gCtx = glowCanvas.getContext("2d");
            const grad = gCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
            grad.addColorStop(0, "rgba(255,255,255,0.95)");
            grad.addColorStop(0.35, "rgba(255,255,255,0.45)");
            grad.addColorStop(1, "rgba(255,255,255,0)");
            gCtx.fillStyle = grad;
            gCtx.fillRect(0, 0, 64, 64);
            const glowTex = new THREE.CanvasTexture(glowCanvas);
            const redGlowMat = new THREE.MeshBasicMaterial({ map: glowTex, color: 0xff2222, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
            const blueGlowMat = new THREE.MeshBasicMaterial({ map: glowTex, color: 0x2288ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
            const podGeo = new THREE.BoxGeometry(0.16, 0.038, 0.034);
            const ledGeo = new THREE.BoxGeometry(0.138, 0.024, 0.014);
            const glowGeo = new THREE.PlaneGeometry(0.38, 0.22);

            const makeStrobePod = (xPos, ledMat, glowMat) => {
              const pod = new THREE.Group();
              pod.position.set(xPos, -0.14, -2.605);
              const housing = new THREE.Mesh(podGeo, housingMat);
              const led = new THREE.Mesh(ledGeo, ledMat);
              led.position.z = -0.016;
              const glow = new THREE.Mesh(glowGeo, glowMat);
              glow.position.z = -0.028;
              glow.rotation.y = Math.PI;
              pod.add(housing, led, glow);
              strobeGroup.add(pod);
            };
            makeStrobePod(-0.22, redLedMat, redGlowMat);
            makeStrobePod(0.22, blueLedMat, blueGlowMat);

            const strobeLight = new THREE.PointLight(0xff1a1a, 0, 8.5, 1.8);
            strobeLight.position.set(0, -0.14, -2.80);
            strobeGroup.add(strobeLight);
            rawScene.add(strobeGroup);
            parts.custom.policeStrobe = {
              redMat: redLedMat,
              blueMat: blueLedMat,
              redGlow: redGlowMat,
              blueGlow: blueGlowMat,
              pointLight: strobeLight,
            };
          }

          // Lightweight 1-draw-call shadow proxy for crisp ground shadow under Innova
          const spMat = new THREE.MeshBasicMaterial({ color: 0x000000, colorWrite: false, depthWrite: false });
          const spMesh = new THREE.Mesh(new THREE.BoxGeometry(1.72, 1.38, 4.45), spMat);
          spMesh.position.set(0, 0.96, -0.05);
          spMesh.castShadow = true;
          spMesh.receiveShadow = false;
          const spGrp = new THREE.Group();
          spGrp.add(spMesh);
          bodyTiltGroup.add(spGrp);
          parts.shadowProxyGrp = spGrp;

          if (typeof onReady === "function") onReady(parts);
          resolve(parts);
        },
        (err) => {
          setModelLoadStatus("Failed to load Toyota Innova — please refresh", 100);
          console.error("Failed to load toyota_innova.glb:", err);
          reject(err);
        }
      );
    });
    return parts;
  }

  // Shared cached asset for rigged & optimized Businessman Rider (24 Mixamo bones + walk/run animations)
  let _sharedRiderAssetPromise = null;
  function loadSharedRiderAsset(loader, envTex) {
    if (_sharedRiderAssetPromise) return _sharedRiderAssetPromise;
    _sharedRiderAssetPromise = new Promise((resolve, reject) => {
      loadGlbResilient(
        loader,
        "assets/characters/businessman_rigged_restored.glb",
        "Businessman Rider",
        12498476,
        (gltf) => {
          let srcSkinned = null;
          gltf.scene.traverse((o) => {
            if (!srcSkinned && o.isSkinnedMesh) srcSkinned = o;
            if (o.isMesh && o.material) {
              const mats = Array.isArray(o.material) ? o.material : [o.material];
              for (const mat of mats) {
                if (!mat) continue;
                if (envTex) { mat.envMap = envTex; mat.envMapIntensity = 0.55; }
                mat.transparent = false;
                mat.opacity = 1.0;
                mat.alphaTest = 0;
                mat.depthWrite = true;
                mat.depthTest = true;
                mat.side = THREE.DoubleSide;
                mat.needsUpdate = true;
              }
            }
          });
          if (!srcSkinned || !srcSkinned.skeleton) {
            reject(new Error("No SkinnedMesh in rigged businessman_rider.glb"));
            return;
          }
          resolve({
            scene: gltf.scene,
            animations: gltf.animations || [],
            boneInverses: srcSkinned.skeleton.boneInverses,
          });
        },
        (err) => { _sharedRiderAssetPromise = null; reject(err); }
      );
    });
    return _sharedRiderAssetPromise;
  }

  function cloneRiggedRider(asset) {
    const root = asset.scene.clone(true);
    const boneByName = {};
    let skinned = null;
    root.traverse((o) => {
      if (o.isBone) boneByName[o.name] = o;
      if (!skinned && o.isSkinnedMesh) skinned = o;
    });
    const orderedBones = [];
    // Match exact bone order from original skeleton via boneInverses length
    // Find original skeleton order by traversing source scene once
    let srcSkinned = null;
    asset.scene.traverse((o) => { if (!srcSkinned && o.isSkinnedMesh) srcSkinned = o; });
    for (const sb of srcSkinned.skeleton.bones) {
      orderedBones.push(boneByName[sb.name]);
    }
    skinned.castShadow = false;
    skinned.receiveShadow = false;
    skinned.frustumCulled = false;
    skinned.bind(new THREE.Skeleton(orderedBones, asset.boneInverses), skinned.bindMatrix);
    return { root, skinned, bones: orderedBones, boneByName };
  }

  /**
   * Attach rigged Businessman Rider to any motorcycle using its real 24-bone humanoid skeleton,
   * analytic 2-bone arm/leg IK, palm-down handlebar grip, level-foot ankle lock, and bike-specific ergonomics.
   */
  function attachMotorcycleRider(cfg) {
    const {
      loader, envTex, buildGen, rawScene, parts,
      gripLMarker, gripRMarker, pegLMarker, pegRMarker, groundLMarker, groundRMarker,
      baseY, anchorX = 0, anchorZ, riderScale, torsoLeanX, steerLeanFactor, kneeOut, storageKey,
      gripPitch = 0.24, palmOutBias = 0.18, isTractor = false,
    } = cfg;

    loadSharedRiderAsset(loader, envTex).then((asset) => {
      if (buildGen !== _buildGeneration) return;

      const { root, skinned, bones, boneByName } = cloneRiggedRider(asset);
      const bHips = boneByName.Hips;
      const bSpine2 = boneByName.Spine02;
      const bSpine1 = boneByName.Spine01;
      const bSpine = boneByName.Spine;
      const bNeck = boneByName.neck;
      const bHead = boneByName.Head;
      const bArmL = boneByName.LeftArm, bForeL = boneByName.LeftForeArm, bHandL = boneByName.LeftHand;
      const bArmR = boneByName.RightArm, bForeR = boneByName.RightForeArm, bHandR = boneByName.RightHand;
      const bUpLegL = boneByName.LeftUpLeg, bLegL = boneByName.LeftLeg, bFootL = boneByName.LeftFoot;
      const bUpLegR = boneByName.RightUpLeg, bLegR = boneByName.RightLeg, bFootR = boneByName.RightFoot;

      const sessionMap = (typeof window !== "undefined")
        ? (window.__bharatRiderSession = window.__bharatRiderSession || {})
        : {};
      const sessionKey = storageKey || (isTractor ? "tractor_default" : "moto_default");
      const RIDER_CALIB_DEFAULT = isTractor
        ? { riderY: 0, riderZ: 0, handTwistDeg: 0, handHeight: 0, handGripPct: 0 }
        : { riderY: 0.014, riderZ: 0.034, handTwistDeg: 1, handHeight: 0.056, handGripPct: 0 };
      const sessionState = (sessionMap[sessionKey] = sessionMap[sessionKey] || {
        riderZ: RIDER_CALIB_DEFAULT.riderZ,
        handTwistDeg: RIDER_CALIB_DEFAULT.handTwistDeg,
        handHeight: RIDER_CALIB_DEFAULT.handHeight,
        handGripPct: RIDER_CALIB_DEFAULT.handGripPct,
      });
      let handTwistDeg = Number.isFinite(sessionState.handTwistDeg) ? sessionState.handTwistDeg : RIDER_CALIB_DEFAULT.handTwistDeg;
      let handHeightOffset = Number.isFinite(sessionState.handHeight) ? sessionState.handHeight : RIDER_CALIB_DEFAULT.handHeight;
      let handGripPct = Number.isFinite(sessionState.handGripPct) ? sessionState.handGripPct : RIDER_CALIB_DEFAULT.handGripPct;

      // Non-destructive per-instance hand curl buffer (0% = exact original open hand, 100% = closed grip)
      skinned.geometry = skinned.geometry.clone();
      const posAttr = skinned.geometry.attributes.position;
      const skinIdxAttr = skinned.geometry.attributes.skinIndex;
      const skinWtAttr = skinned.geometry.attributes.skinWeight;
      const origHandPos = new Float32Array(posAttr.array);
      const gripHandDelta = new Float32Array(posAttr.array.length);
      if (posAttr && skinIdxAttr && skinWtAttr) {
        const lhIdx = bones.indexOf(bHandL);
        const rhIdx = bones.indexOf(bHandR);
        const smooth = (a, b, x) => {
          const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
          return t * t * (3 - 2 * t);
        };
        const buildHandCurl = (ji, isLeft) => {
          if (ji < 0) return;
          const invM = skinned.skeleton.boneInverses[ji];
          const wPos = new THREE.Vector3();
          if (invM) {
            const m = new THREE.Matrix4().copy(invM).invert();
            wPos.setFromMatrixPosition(m);
          }
          const verts = [];
          const mean = new THREE.Vector3();
          for (let i = 0; i < posAttr.count; i++) {
            let w = 0;
            for (let k = 0; k < 4; k++) {
              if (skinIdxAttr.array[i * 4 + k] === ji) w += skinWtAttr.array[i * 4 + k];
            }
            if (w > 0.25) {
              const x = origHandPos[i * 3], y = origHandPos[i * 3 + 1], z = origHandPos[i * 3 + 2];
              if (w > 0.5) { mean.x += x; mean.y += y; mean.z += z; verts.push([i, w, x, y, z]); }
              else verts.push([i, w, x, y, z]);
            }
          }
          const meanCount = verts.filter((v) => v[1] > 0.5).length;
          if (!meanCount) return;
          mean.divideScalar(meanCount);
          const uFin = mean.clone().sub(wPos).normalize();
          const nPalm = new THREE.Vector3(0, -0.25, 1.0).normalize();
          nPalm.addScaledVector(uFin, -nPalm.dot(uFin)).normalize();
          const nThumb = new THREE.Vector3(isLeft ? 1 : -1, 0, 0);
          nThumb.addScaledVector(uFin, -nThumb.dot(uFin));
          nThumb.addScaledVector(nPalm, -nThumb.dot(nPalm)).normalize();
          const d = new THREE.Vector3();
          for (const [i, w, x, y, z] of verts) {
            d.set(x - wPos.x, y - wPos.y, z - wPos.z);
            const s = d.dot(uFin);
            const p = d.dot(nPalm);
            const lat = d.dot(nThumb);
            let ds = 0, dp = 0, dlat = 0;
            const finMask = smooth(0.088, 0.185, s) * smooth(0.036, 0.012, lat);
            if (finMask > 0.001) {
              const theta = finMask * 2.15;
              const rS = s - 0.088;
              const rP = p + 0.016;
              const c = Math.cos(theta), sn = Math.sin(theta);
              ds += (0.088 + rS * c - rP * sn) - s;
              dp += (-0.016 + rS * sn + rP * c) - p;
            }
            const thMask = smooth(0.042, 0.130, s) * smooth(0.016, 0.038, lat);
            if (thMask > 0.001) {
              dp += 0.032 * thMask;
              dlat -= 0.028 * thMask;
              ds -= 0.010 * thMask;
            }
            const scaleW = Math.min(1, w);
            gripHandDelta[i * 3]     += (ds * uFin.x + dp * nPalm.x + dlat * nThumb.x) * scaleW;
            gripHandDelta[i * 3 + 1] += (ds * uFin.y + dp * nPalm.y + dlat * nThumb.y) * scaleW;
            gripHandDelta[i * 3 + 2] += (ds * uFin.z + dp * nPalm.z + dlat * nThumb.z) * scaleW;
          }
        };
        buildHandCurl(lhIdx, true);
        buildHandCurl(rhIdx, false);
      }
      const applyHandGripPose = () => {
        const t = Math.max(0, Math.min(1, handGripPct / 100));
        const arr = posAttr.array;
        for (let i = 0; i < arr.length; i++) {
          arr[i] = origHandPos[i] + t * gripHandDelta[i];
        }
        posAttr.needsUpdate = true;
      };
      if (handGripPct > 0) applyHandGripPose();

      let savedRiderY = RIDER_CALIB_DEFAULT.riderY;
      if (storageKey) {
        try {
          const rawSaved = localStorage.getItem(storageKey);
          if (rawSaved !== null && rawSaved !== "" && Number.isFinite(Number(rawSaved))) {
            savedRiderY = Math.round(Math.max(-0.25, Math.min(0.25, Number(rawSaved))) * 1000) / 1000;
          }
        } catch (_) {}
      }

      const riderAnchor = new THREE.Group();
      riderAnchor.position.set(anchorX, baseY + savedRiderY, anchorZ + (Number.isFinite(sessionState.riderZ) ? sessionState.riderZ : RIDER_CALIB_DEFAULT.riderZ));
      rawScene.add(riderAnchor);

      const riderMount = new THREE.Group();
      riderMount.rotation.y = Math.PI;
      riderMount.scale.setScalar(riderScale);
      riderMount.add(root);
      riderAnchor.add(riderMount);

      // Capture exact bind-pose quaternions and world orientations in riderMount space
      riderMount.updateMatrixWorld(true);
      const bindQ = {};
      const bindWorldQ = {};
      const bindMountQ = {};
      const _initMountInv = riderMount.getWorldQuaternion(new THREE.Quaternion()).invert();
      for (const b of bones) {
        bindQ[b.name] = b.quaternion.clone();
        bindWorldQ[b.name] = b.getWorldQuaternion(new THREE.Quaternion());
        bindMountQ[b.name] = _initMountInv.clone().multiply(bindWorldQ[b.name]);
      }
      // Measure exact bind-pose bone lengths & rest directions in parent space
      const measureChain = (b1, b2, b3) => {
        const p1 = new THREE.Vector3(), p2 = new THREE.Vector3(), p3 = new THREE.Vector3();
        b1.getWorldPosition(p1); b2.getWorldPosition(p2); b3.getWorldPosition(p3);
        const L1 = p1.distanceTo(p2);
        const L2 = p2.distanceTo(p3);
        return { L1, L2 };
      };
      const armLenL = measureChain(bArmL, bForeL, bHandL);
      const armLenR = measureChain(bArmR, bForeR, bHandR);
      const legLenL = measureChain(bUpLegL, bLegL, bFootL);
      const legLenR = measureChain(bUpLegR, bLegR, bFootR);

      // Reusable scratch vectors/quaternions (zero per-frame GC)
      const _pA = new THREE.Vector3(), _pB = new THREE.Vector3(), _pC = new THREE.Vector3();
      const _tgtW = new THREE.Vector3(), _tgtPeg = new THREE.Vector3();
      const _dir = new THREE.Vector3(), _uDir = new THREE.Vector3();
      const _u1 = new THREE.Vector3(), _u2 = new THREE.Vector3(), _hint = new THREE.Vector3(), _perp = new THREE.Vector3();
      const _vTmp = new THREE.Vector3(), _vTmp2 = new THREE.Vector3();
      const _qPar = new THREE.Quaternion(), _qInv = new THREE.Quaternion(), _qDelta = new THREE.Quaternion();
      const _qHandW = new THREE.Quaternion(), _qHandBindInv = new THREE.Quaternion();
      const _curBack = new THREE.Vector3(), _tgtBack = new THREE.Vector3(), _crossB = new THREE.Vector3();
      const _foreW = new THREE.Vector3(), _palmAxisW = new THREE.Vector3();
      const _mountQuat = new THREE.Quaternion(), _mountInv = new THREE.Quaternion();
      let rideBlend = 0;

      // Generic 2-bone world-space IK for any rigged Mixamo chain (b1 -> b2 -> b3)
      const solveRig2Bone = (b1, b2, b3, L1, L2, targetW, poleMount) => {
        b1.quaternion.copy(bindQ[b1.name]);
        b2.quaternion.copy(bindQ[b2.name]);
        b1.parent.updateMatrixWorld(true);

        b1.getWorldPosition(_pA);
        b2.getWorldPosition(_pB);
        b3.getWorldPosition(_pC);

        // Convert pole hint from riderMount space into world space
        riderMount.getWorldQuaternion(_mountQuat);
        _hint.copy(poleMount).applyQuaternion(_mountQuat).normalize();

        _dir.subVectors(targetW, _pA);
        const d = Math.max(0.12, Math.min(L1 + L2 - 0.008, _dir.length()));
        _uDir.copy(_dir).normalize();
        const cosA = Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)));
        const ang1 = Math.acos(cosA);

        _perp.copy(_hint).addScaledVector(_uDir, -_hint.dot(_uDir));
        if (_perp.lengthSq() < 1e-6) _perp.set(0, 1, 0);
        _perp.normalize();
        _u1.copy(_uDir).multiplyScalar(Math.cos(ang1)).addScaledVector(_perp, Math.sin(ang1)).normalize();

        // Rotate b1 so (pB - pA) aligns with _u1
        _vTmp.subVectors(_pB, _pA).normalize();
        _qDelta.setFromUnitVectors(_vTmp, _u1);
        b1.parent.getWorldQuaternion(_qPar);
        _qInv.copy(_qPar).invert();
        // World delta -> local left-multiply: qPar^-1 * qDelta * qPar * bindQ
        _qDelta.premultiply(_qInv).multiply(_qPar);
        b1.quaternion.copy(_qDelta).multiply(bindQ[b1.name]);
        b1.updateMatrixWorld(true);

        // Now align (pC - pB) with target direction from new pB to targetW
        b2.getWorldPosition(_pB);
        b3.getWorldPosition(_pC);
        _u2.subVectors(targetW, _pB);
        if (_u2.lengthSq() < 1e-6) _u2.copy(_u1);
        _u2.normalize();
        _vTmp.subVectors(_pC, _pB).normalize();
        _qDelta.setFromUnitVectors(_vTmp, _u2);
        b2.parent.getWorldQuaternion(_qPar);
        _qInv.copy(_qPar).invert();
        _qDelta.premultiply(_qInv).multiply(_qPar);
        b2.quaternion.copy(_qDelta).multiply(bindQ[b2.name]);
        b2.updateMatrixWorld(true);
      };

      const orientHandPalmDown = (bFore, bHand, isLeft) => {
        bHand.quaternion.copy(bindQ[bHand.name]);
        bFore.updateMatrixWorld(true);
        // Forearm axis in world space
        bFore.getWorldPosition(_pB);
        bHand.getWorldPosition(_pC);
        _foreW.subVectors(_pC, _pB).normalize();

        // In Grab3D businessman A-pose, palms face forward (+Z) and backs of hands face backward (-Z)
        _vTmp.set(0, 0.25, -1.0).normalize();
        riderMount.getWorldQuaternion(_mountQuat);

        // Transform bind-pose back-of-hand from riderMount space -> bone local space -> current world space
        bHand.getWorldQuaternion(_qHandW);
        _qHandBindInv.copy(bindMountQ[bHand.name]).invert();
        _qDelta.copy(_qHandW).multiply(_qHandBindInv);
        _curBack.copy(_vTmp).applyQuaternion(_qDelta);
        _curBack.addScaledVector(_foreW, -_curBack.dot(_foreW)).normalize();

        // Desired back-of-hand in riderMount space: UP (+Y), slightly outward, slightly back (-Z)
        _tgtBack.set(isLeft ? palmOutBias : -palmOutBias, 1.0, -0.20).normalize().applyQuaternion(_mountQuat);
        _tgtBack.addScaledVector(_foreW, -_tgtBack.dot(_foreW)).normalize();

        const cosT = Math.max(-1, Math.min(1, _curBack.dot(_tgtBack)));
        _crossB.crossVectors(_curBack, _tgtBack);
        const handTwistRad = (handTwistDeg * Math.PI) / 180;
        const twistAng = Math.atan2(_foreW.dot(_crossB), cosT) + (isLeft ? handTwistRad : -handTwistRad);

        // Apply twist around _foreW + downward pitch over grip for BOTH hands (axis = foreW x tgtBack points RIGHT)
        _qDelta.setFromAxisAngle(_foreW, twistAng);
        _palmAxisW.crossVectors(_foreW, _tgtBack).normalize();
        _qInv.setFromAxisAngle(_palmAxisW, -gripPitch);
        _qDelta.premultiply(_qInv);

        bHand.parent.getWorldQuaternion(_qPar);
        _qInv.copy(_qPar).invert();
        _qDelta.premultiply(_qInv).multiply(_qPar);
        bHand.quaternion.copy(_qDelta).multiply(bindQ[bHand.name]);
      };

      const orientFootLevel = (bFoot) => {
        bFoot.quaternion.copy(bindQ[bFoot.name]);
        bFoot.parent.updateMatrixWorld(true);
        // Keep foot pointing forward (+Z in riderMount) and sole level (-Y)
        riderMount.getWorldQuaternion(_mountQuat);
        _vTmp.set(0, 1, 0).applyQuaternion(_mountQuat); // desired UP
        bFoot.getWorldQuaternion(_qHandW);
        // Current foot up in bind pose is world +Y; just pitch around riderMount X so foot stays horizontal
        _qHandBindInv.copy(bindWorldQ[bFoot.name]).invert();
        _qDelta.copy(_qHandW).multiply(_qHandBindInv);
        _vTmp2.set(0, 0, 1).applyQuaternion(_mountQuat).applyQuaternion(_qDelta);
        _tgtBack.set(0, 0, 1).applyQuaternion(_mountQuat);
        _qDelta.setFromUnitVectors(_vTmp2.normalize(), _tgtBack.normalize());
        bFoot.parent.getWorldQuaternion(_qPar);
        _qInv.copy(_qPar).invert();
        _qDelta.premultiply(_qInv).multiply(_qPar);
        bFoot.quaternion.copy(_qDelta).multiply(bindQ[bFoot.name]);
      };

      let lastSteerA = 0, lastSpeedK = 0;
      const updateRiderRig = (steerAngle, speedKmh, dt) => {
        lastSteerA = steerAngle || 0;
        lastSpeedK = speedKmh || 0;
        const targetRide = Math.abs(lastSpeedK) >= 2.0 ? 1.0 : 0.0;
        const alpha = Math.min(1, Math.max(0.016, dt || 0.016) * 5.0);
        rideBlend = rideBlend + (targetRide - rideBlend) * alpha;

        const heightBias = Math.max(-0.10, Math.min(0.10, (riderAnchor.position.y - baseY) * 0.45));
        const leanX = torsoLeanX + heightBias;
        const rollZ = Math.max(-0.08, Math.min(0.08, lastSteerA * (steerLeanFactor || 0.14)));

        // Reset spine & head from bindQ, then apply natural forward torso lean & head counter-pitch
        bSpine2.quaternion.copy(bindQ[bSpine2.name]);
        bSpine1.quaternion.copy(bindQ[bSpine1.name]);
        bSpine.quaternion.copy(bindQ[bSpine.name]);
        bNeck.quaternion.copy(bindQ[bNeck.name]);
        bHead.quaternion.copy(bindQ[bHead.name]);

        _qDelta.setFromEuler(new THREE.Euler(leanX * 0.45, 0, rollZ * 0.5));
        bSpine2.quaternion.multiply(_qDelta);
        _qDelta.setFromEuler(new THREE.Euler(leanX * 0.55, 0, rollZ * 0.5));
        bSpine.quaternion.multiply(_qDelta);
        _qDelta.setFromEuler(new THREE.Euler(-leanX * 0.80, Math.max(-0.14, Math.min(0.14, -lastSteerA * 0.20)), -rollZ * 0.65));
        bHead.quaternion.multiply(_qDelta);

        rawScene.updateMatrixWorld(true);

        // Solve Left & Right Legs (stationary ground -> moving footpegs)
        groundLMarker.getWorldPosition(_tgtW);
        pegLMarker.getWorldPosition(_tgtPeg);
        _tgtW.lerp(_tgtPeg, rideBlend);
        solveRig2Bone(bUpLegL, bLegL, bFootL, legLenL.L1, legLenL.L2, _tgtW, _vTmp.set(kneeOut, -0.05, 0.42));
        orientFootLevel(bFootL);

        groundRMarker.getWorldPosition(_tgtW);
        pegRMarker.getWorldPosition(_tgtPeg);
        _tgtW.lerp(_tgtPeg, rideBlend);
        solveRig2Bone(bUpLegR, bLegR, bFootR, legLenR.L1, legLenR.L2, _tgtW, _vTmp.set(-kneeOut, -0.05, 0.42));
        orientFootLevel(bFootR);

        // Solve Left & Right Arms so palms rest naturally on handlebar grips / steering wheel rim
        riderMount.getWorldQuaternion(_mountQuat);
        _vTmp2.set(0, handHeightOffset, 0).applyQuaternion(_mountQuat);

        const wOffY = isTractor ? 0.010 : 0.022;
        const wOffZ = isTractor ? 0.035 : 0.055;
        // Solve 2-bone arm IK directly against the exact live handlebar grip world positions
        // (zero world-space lag or snapping during acceleration/high-speed riding)
        if (gripLMarker.updateWorldMatrix) gripLMarker.updateWorldMatrix(true, false);
        if (gripRMarker.updateWorldMatrix) gripRMarker.updateWorldMatrix(true, false);

        _tgtW.set(0, wOffY, wOffZ);
        gripLMarker.localToWorld(_tgtW);
        _tgtW.add(_vTmp2);
        solveRig2Bone(bArmL, bForeL, bHandL, armLenL.L1, armLenL.L2, _tgtW, _vTmp.set(isTractor ? 0.34 : 0.28, isTractor ? -0.32 : -0.36, isTractor ? -0.18 : -0.22));
        orientHandPalmDown(bForeL, bHandL, true);

        _tgtW.set(0, wOffY, wOffZ);
        gripRMarker.localToWorld(_tgtW);
        _tgtW.add(_vTmp2);
        solveRig2Bone(bArmR, bForeR, bHandR, armLenR.L1, armLenR.L2, _tgtW, _vTmp.set(isTractor ? -0.34 : -0.28, isTractor ? -0.32 : -0.36, isTractor ? -0.18 : -0.22));
        orientHandPalmDown(bForeR, bHandR, false);
      };

      const getRiderHeightOffset = () => Number((riderAnchor.position.y - baseY).toFixed(3));
      const setRiderHeightOffset = (offsetM) => {
        const clamped = Math.round(Math.max(-0.25, Math.min(0.25, Number(offsetM) || 0)) * 1000) / 1000;
        riderAnchor.position.y = baseY + clamped;
        const actual = getRiderHeightOffset();
        if (storageKey) {
          try { localStorage.setItem(storageKey, actual.toFixed(3)); } catch (_) {}
        }
        updateRiderRig(lastSteerA, lastSpeedK, 0.016);
        return actual;
      };

      const getRiderZOffset = () => Number((riderAnchor.position.z - anchorZ).toFixed(3));
      const setRiderZOffset = (offsetM) => {
        const clamped = Math.round(Math.max(-0.30, Math.min(0.30, Number(offsetM) || 0)) * 1000) / 1000;
        riderAnchor.position.z = anchorZ + clamped;
        const actual = getRiderZOffset();
        sessionState.riderZ = actual;
        updateRiderRig(lastSteerA, lastSpeedK, 0.016);
        return actual;
      };

      const getHandTwistDeg = () => Math.round(handTwistDeg);
      const setHandTwistDeg = (deg) => {
        handTwistDeg = Math.round(Math.max(-180, Math.min(180, Number(deg) || 0)));
        sessionState.handTwistDeg = handTwistDeg;
        updateRiderRig(lastSteerA, lastSpeedK, 0.016);
        return handTwistDeg;
      };

      const getHandHeightOffset = () => Number(handHeightOffset.toFixed(3));
      const setHandHeightOffset = (offsetM) => {
        handHeightOffset = Math.round(Math.max(-0.15, Math.min(0.15, Number(offsetM) || 0)) * 1000) / 1000;
        sessionState.handHeight = handHeightOffset;
        updateRiderRig(lastSteerA, lastSpeedK, 0.016);
        return handHeightOffset;
      };

      const getHandGripPct = () => Math.round(handGripPct);
      const setHandGripPct = (pct) => {
        handGripPct = Math.round(Math.max(0, Math.min(100, Number(pct) || 0)));
        sessionState.handGripPct = handGripPct;
        applyHandGripPose();
        return handGripPct;
      };

      updateRiderRig(0, 0, 0.016);
      parts.custom.sheruRig = { update: updateRiderRig, mesh: skinned, bones, root, animations: asset.animations };
      parts.custom.sheruAnchor = riderAnchor;
      parts.custom.sheruMount = riderMount;
      parts.custom.sheruBaseY = baseY;
      parts.custom.getRiderHeightOffset = getRiderHeightOffset;
      parts.custom.setRiderHeightOffset = setRiderHeightOffset;
      parts.custom.getRiderZOffset = getRiderZOffset;
      parts.custom.setRiderZOffset = setRiderZOffset;
      parts.custom.getHandTwistDeg = getHandTwistDeg;
      parts.custom.setHandTwistDeg = setHandTwistDeg;
      parts.custom.getHandHeightOffset = getHandHeightOffset;
      parts.custom.setHandHeightOffset = setHandHeightOffset;
      parts.custom.getHandGripPct = getHandGripPct;
      parts.custom.setHandGripPct = setHandGripPct;
      setModelLoadStatus("", 100);
      if (!isTractor && typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("bharatdrive:rider-ready"));
      }
    }).catch((err) => {
      console.warn("Businessman rider load skipped:", err);
    });
  }

  /**
   * Build the Royal Enfield Bullet 350 motorcycle from assets/vehicles/bullet_350.glb (.gz)
   * Preserves original alloy wheels, repairs front/rear tyre geometry & alignment, adds handlebar steering & lean.
   */
  function buildBullet350Model(carRoot, spec, assets, onReady) {
    const buildGen = _buildGeneration;
    const motoLeanGroup = new THREE.Group();
    carRoot.add(motoLeanGroup);

    const bodyRoot = new THREE.Group();
    bodyRoot.position.y = spec.chassis.cgHeight;
    motoLeanGroup.add(bodyRoot);

    const chassisPivot = new THREE.Group();
    chassisPivot.position.y = -spec.chassis.cgHeight;
    bodyRoot.add(chassisPivot);

    const mechFrameGroup = new THREE.Group();
    mechFrameGroup.visible = false;
    bodyRoot.add(mechFrameGroup);

    const bodyTiltGroup = new THREE.Group();
    chassisPivot.add(bodyTiltGroup);

    const wb = spec.chassis.wheelbase;
    const frontX = wb * spec.chassis.frontWeightBias;
    const rearX = -(wb - frontX);

    const cornerCoords = [
      { name: "FL", x: frontX, y: 0, r: spec.tires.front.radiusM },
      { name: "FR", x: frontX, y: 0, r: spec.tires.front.radiusM },
      { name: "RL", x: rearX, y: 0, r: spec.tires.rear.radiusM },
      { name: "RR", x: rearX, y: 0, r: spec.tires.rear.radiusM },
    ];

    const corners = cornerCoords.map((cc, idx) => {
      const hubGroup = new THREE.Group();
      hubGroup.position.set(0, cc.r, -cc.x);
      hubGroup.visible = (idx === 0 || idx === 2);
      motoLeanGroup.add(hubGroup);
      const knuckleYaw = new THREE.Group();
      hubGroup.add(knuckleYaw);
      const knuckleCamber = new THREE.Group();
      knuckleYaw.add(knuckleCamber);
      const spinGroup = new THREE.Group();
      knuckleCamber.add(spinGroup);
      const rotorMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.78, roughness: 0.30 });
      return {
        hubGroup, knuckleYaw, knuckleCamber, spinGroup, rotorMat,
        inboardLowerF: { x: 0, y: 0, z: 0 }, inboardLowerR: { x: 0, y: 0, z: 0 },
        inboardUpperF: { x: 0, y: 0, z: 0 }, inboardUpperR: { x: 0, y: 0, z: 0 },
        shockTower: { x: 0, y: 0, z: 0 },
        lowerArmF: new THREE.Object3D(), lowerArmR: new THREE.Object3D(),
        upperArmF: new THREE.Object3D(), upperArmR: new THREE.Object3D(),
        coilover: new THREE.Object3D(),
      };
    });

    const headMats = [];
    const drlMats = [];
    const tailMats = [];
    const brakeMats = [];
    const reverseMats = [];
    const indLeftMats = [];
    const indRightMats = [];
    const glassMeshes = [];
    const shellMeshes = [];

    let _readyPromise = null;
    const parts = {
      motoLeanGroup,
      bodyRoot,
      chassisPivot,
      bodyTiltGroup,
      mechFrameGroup,
      corners,
      headLightMat: headMats,
      drlMat: drlMats,
      tailLightMat: tailMats,
      brakeLightMat: brakeMats,
      reverseLightMat: reverseMats,
      indLeftMat: indLeftMats,
      indRightMat: indRightMats,
      glassMeshes,
      shellMeshes,
      interiorMeshes: [],
      chaseInteriorGroup: null,
      steeringWheel: null,
      steeringAxis: "y",
      steeringDir: 1,
      attachments: null,
      bodyPaintMat: null,
      skipSetupWheelScale: true,
      lockWheelConfig: true,
      readyPromise: () => _readyPromise,
      baseWheelRadius: spec.tires.front.radiusM,
      specWidthMm: 126,
      custom: {},
    };

    // Symmetrical rounded motorcycle tyre profile (100/90-19 front, 120/80-18 rear proportions around original alloy)
    const makeMotoTyreTexture = () => {
      const c = document.createElement("canvas");
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext("2d");
      // Deep charcoal matte rubber base (no white/grey washout)
      ctx.fillStyle = "#16181c";
      ctx.fillRect(0, 0, 256, 256);
      // Subtle matte sidewall grain & rim-protector rib (v in [0..0.28] and [0.72..1.0])
      ctx.fillStyle = "#121417";
      ctx.fillRect(0, 26, 256, 4);
      ctx.fillRect(0, 226, 256, 4);
      // Center tread band (v in [0.28..0.72]) with subtle angled motorcycle sipes
      ctx.fillStyle = "#14161a";
      ctx.fillRect(0, 72, 256, 112);
      ctx.strokeStyle = "#0b0c0f";
      ctx.lineWidth = 4;
      for (let x = -32; x < 288; x += 28) {
        ctx.beginPath();
        ctx.moveTo(x, 128);
        ctx.lineTo(x + 14, 82);
        ctx.moveTo(x, 128);
        ctx.lineTo(x + 14, 174);
        ctx.stroke();
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.repeat.set(14, 1);
      tex.anisotropy = 4;
      return tex;
    };

    const makeMotoTyreGeo = (rOuter, rRim, halfW) => {
      const pts = [];
      const steps = 22;
      // Inner bead lip gripping the actual alloy rim flange (0.2484m front / 0.2511m rear) with zero gap
      pts.push(new THREE.Vector2(rRim - 0.016, -halfW * 0.86));
      pts.push(new THREE.Vector2(rRim, -halfW * 0.96));
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const t = (u - 0.5) * 2; // -1 .. +1 across tyre width
        const x = t * halfW;
        // Smooth rounded motorcycle sidewall + crowned tread
        const crown = Math.pow(Math.max(0, 1 - t * t), 0.44);
        const r = rRim + (rOuter - rRim) * crown;
        pts.push(new THREE.Vector2(r, x));
      }
      pts.push(new THREE.Vector2(rRim, halfW * 0.96));
      pts.push(new THREE.Vector2(rRim - 0.016, halfW * 0.86));
      const geo = new THREE.LatheGeometry(pts, 48);
      geo.rotateZ(Math.PI / 2);
      geo.computeVertexNormals();
      return geo;
    };

    const loader = new THREE.GLTFLoader();
    setModelLoadStatus("Loading Royal Enfield Bullet 350 3D model: 0%", 2);
    _readyPromise = new Promise((resolve, reject) => {
      loadGlbResilient(
        loader,
        "assets/vehicles/bullet_350.glb",
        "Royal Enfield Bullet 350",
        22892540,
        (gltf) => {
          setModelLoadStatus(null);
          if (buildGen !== _buildGeneration) {
            resolve(parts);
            return;
          }
          const rawScene = gltf.scene;
          bodyTiltGroup.add(rawScene);
          // Tuned Studio alignment: Y=0.028, Z=0.124 with wheelbase=1.423 (front=-0.724, rear=+0.699)
          bodyTiltGroup.position.set(0, 0.028, 0.124);
          carRoot.updateMatrixWorld(true);

          const findExact = (name) => {
            let found = null;
            rawScene.traverse((o) => {
              if (!found && (o.name || "").toLowerCase() === name.toLowerCase()) found = o;
            });
            return found;
          };

          const wLF = findExact("wheel_lf_wheel");
          const wLR = findExact("wheel_lr_wheel");
          const forksU = findExact("forks_u");
          const handlebars = findExact("handlebars");

          const wheelSet = new Set();
          for (const wn of [wLF, wLR]) {
            if (wn) wn.traverse((o) => wheelSet.add(o));
          }

          const envTex = assets && assets.envTex ? assets.envTex : null;
          const stealthMat = new THREE.MeshPhysicalMaterial({
            color: new THREE.Color(spec.color || "#111827"),
            metalness: 0.30,
            roughness: 0.16,
            clearcoat: 0.96,
            clearcoatRoughness: 0.06,
            envMap: envTex,
            envMapIntensity: 1.45,
            side: THREE.DoubleSide,
          });
          stealthMat.userData.scorpioS11BlackTuning = true;

          const motoChromeMat = new THREE.MeshStandardMaterial({
            color: 0xe5e7eb,
            metalness: 0.92,
            roughness: 0.12,
            envMap: envTex,
            envMapIntensity: 1.95,
            side: THREE.DoubleSide,
          });

          const motoAlloyMat = new THREE.MeshStandardMaterial({
            color: 0x94a3b8,
            metalness: 0.84,
            roughness: 0.26,
            envMap: envTex,
            envMapIntensity: 1.35,
            side: THREE.DoubleSide,
          });

          // 2023+ Royal Enfield Bullet 350 analogue+digital instrument cluster mapped to exact GLB dials UVs (flipY=false)
          const dialCanvas = document.createElement("canvas");
          dialCanvas.width = 512;
          dialCanvas.height = 512;
          const dCtx = dialCanvas.getContext("2d");
          const dialTex = new THREE.CanvasTexture(dialCanvas);
          dialTex.flipY = false;
          dialTex.anisotropy = 8;

          let lastSpdDrawn = -999, lastGearDrawn = -999, lastModeDrawn = "";
          const drawBulletDial = (speedKmh, gear, gearboxMode, odoKm) => {
            const spd = Math.max(0, Math.min(160, Math.abs(speedKmh || 0)));
            const spdKey = Math.round(spd * 4);
            const gKey = gear | 0;
            const mKey = gearboxMode || "auto";
            if (spdKey === lastSpdDrawn && gKey === lastGearDrawn && mKey === lastModeDrawn) return;
            lastSpdDrawn = spdKey;
            lastGearDrawn = gKey;
            lastModeDrawn = mKey;

            const cx = 0.2108 * 512; // 107.9
            const cy = 0.3648 * 512; // 186.8
            const R = 0.179 * 512;   // 91.6

            dCtx.fillStyle = "#090b0f";
            dCtx.fillRect(0, 0, 512, 512);

            // Outer dark metallic bezel
            dCtx.beginPath();
            dCtx.arc(cx, cy, R, 0, Math.PI * 2);
            dCtx.fillStyle = "#0b0d12";
            dCtx.fill();
            dCtx.lineWidth = 4;
            dCtx.strokeStyle = "#94a3b8";
            dCtx.stroke();

            // White km/h ticks & numerals (0..160 over 135 deg -> 405 deg)
            const startAng = Math.PI * 0.75;
            const spanAng = Math.PI * 1.5;
            dCtx.save();
            for (let v = 0; v <= 160; v += 5) {
              const frac = v / 160;
              const ang = startAng + frac * spanAng;
              const cos = Math.cos(ang), sin = Math.sin(ang);
              const major = (v % 20 === 0);
              const rIn = major ? R - 13 : R - 8;
              const rOut = R - 4;
              dCtx.beginPath();
              dCtx.moveTo(cx + cos * rIn, cy + sin * rIn);
              dCtx.lineTo(cx + cos * rOut, cy + sin * rOut);
              dCtx.lineWidth = major ? 2.2 : 1.1;
              dCtx.strokeStyle = "#f8fafc";
              dCtx.stroke();
              if (major) {
                const rTxt = R - 23;
                dCtx.fillStyle = "#f8fafc";
                dCtx.font = "bold 9px sans-serif";
                dCtx.textAlign = "center";
                dCtx.textBaseline = "middle";
                dCtx.fillText(String(v), cx + cos * rTxt, cy + sin * rTxt);
              }
            }
            dCtx.restore();

            // Royal Enfield upper label
            dCtx.fillStyle = "#e2e8f0";
            dCtx.font = "bold 7px serif";
            dCtx.textAlign = "center";
            dCtx.fillText("ROYAL ENFIELD", cx, cy - 26);
            dCtx.fillStyle = "#94a3b8";
            dCtx.font = "6px sans-serif";
            dCtx.fillText("km/h", cx, cy - 16);

            // Small lower LCD digital display (ODO + Gear + Speed)
            const lcdW = 54, lcdH = 22;
            const lcdX = cx - lcdW * 0.5, lcdY = cy + 20;
            dCtx.fillStyle = "#111c19";
            dCtx.fillRect(lcdX, lcdY, lcdW, lcdH);
            dCtx.strokeStyle = "#334155";
            dCtx.lineWidth = 1;
            dCtx.strokeRect(lcdX, lcdY, lcdW, lcdH);
            const gLabel = gKey === 0 ? "N" : gKey === -1 ? "R" : (mKey === "manual" ? "M" : "A") + gKey;
            dCtx.fillStyle = "#99f6e4";
            dCtx.font = "bold 8px monospace";
            dCtx.textAlign = "left";
            dCtx.fillText(gLabel, lcdX + 4, lcdY + 9);
            dCtx.textAlign = "right";
            dCtx.fillText(String(Math.round(spd)), lcdX + lcdW - 4, lcdY + 9);
            dCtx.fillStyle = "#5eead4";
            dCtx.font = "6px monospace";
            dCtx.textAlign = "center";
            dCtx.fillText("ODO " + (odoKm || 0).toFixed(1), cx, lcdY + 18);

            // Red analogue speed needle driven 1:1 by real vehicle speed
            const nAng = startAng + (spd / 160) * spanAng;
            const nc = Math.cos(nAng), ns = Math.sin(nAng);
            dCtx.beginPath();
            dCtx.moveTo(cx - nc * 10, cy - ns * 10);
            dCtx.lineTo(cx + nc * (R - 10), cy + ns * (R - 10));
            dCtx.lineWidth = 2.6;
            dCtx.strokeStyle = "#ef4444";
            dCtx.stroke();

            // Center needle cap
            dCtx.beginPath();
            dCtx.arc(cx, cy, 6.5, 0, Math.PI * 2);
            dCtx.fillStyle = "#111827";
            dCtx.fill();
            dCtx.lineWidth = 1.5;
            dCtx.strokeStyle = "#64748b";
            dCtx.stroke();

            dialTex.needsUpdate = true;
          };
          drawBulletDial(0, 1, "auto", 0);
          const motoDialMat = new THREE.MeshStandardMaterial({
            map: dialTex,
            emissiveMap: dialTex,
            color: 0xffffff,
            emissive: new THREE.Color(0xffffff),
            emissiveIntensity: 0.22,
            roughness: 0.30,
            metalness: 0.10,
            side: THREE.DoubleSide,
          });

          const motoTyreMat = new THREE.MeshStandardMaterial({
            map: makeMotoTyreTexture(),
            color: 0xffffff,
            roughness: 0.90,
            metalness: 0.02,
            envMap: envTex,
            envMapIntensity: 0.12,
            side: THREE.DoubleSide,
          });

          const makeLightClone = (origMat, hex, baseHex) => {
            const cm = origMat.clone();
            cm.vertexColors = false;
            if (cm.map) cm.emissiveMap = cm.map;
            if (baseHex !== undefined) cm.color.setHex(baseHex);
            cm.emissive = new THREE.Color(hex);
            cm.emissiveIntensity = 0;
            cm.roughness = 0.18;
            cm.metalness = 0.20;
            cm.side = THREE.DoubleSide;
            return cm;
          };

          const handleSingleMat = (obj, origMat, pName) => {
            const mName = (origMat.name || "").toLowerCase();
            const sd = (origMat.userData && origMat.userData.samplers && origMat.userData.samplers.DiffuseSampler || "").toLowerCase();

            if (mName === "vehicle_paint1") return stealthMat;
            if (mName === "vehicle_lightsemissive") {
              if (pName.startsWith("headlight")) {
                const lm = makeLightClone(origMat, 0xfff4d6);
                headMats.push(lm);
                return lm;
              }
              if (pName.startsWith("brakelight")) {
                const lm = makeLightClone(origMat, 0xe60000, 0x990c12);
                tailMats.push(lm);
                brakeMats.push(lm);
                return lm;
              }
              if (pName.startsWith("indicator_l")) {
                const lm = makeLightClone(origMat, 0xff9800, 0xb45309);
                indLeftMats.push(lm);
                return lm;
              }
              if (pName.startsWith("indicator_r")) {
                const lm = makeLightClone(origMat, 0xff9800, 0xb45309);
                indRightMats.push(lm);
                return lm;
              }
            }
            if (mName === "vehicle_licenseplate") return new THREE.MeshBasicMaterial({ visible: false });
            if (mName === "vehicle_dash_emissive") {
              return motoDialMat;
            }
            if (origMat.roughness !== undefined) {
              origMat.vertexColors = false;
              if (sd === "env" || pName.startsWith("exaust") || pName.startsWith("forks")) {
                return motoChromeMat;
              }
              if (sd === "black" || sd === "dinghyblack") {
                origMat.color.setHex(0x181b20);
                origMat.roughness = 0.45;
                origMat.metalness = 0.25;
              } else {
                origMat.roughness = 0.42;
                origMat.metalness = 0.28;
              }
              if (envTex) { origMat.envMap = envTex; origMat.envMapIntensity = 1.15; }
              origMat.side = THREE.DoubleSide;
              origMat.needsUpdate = true;
            }
            return origMat;
          };

          parts.bodyPaintMat = stealthMat;
          parts.custom = {
            stealthMat,
            envReflectiveMats: [stealthMat, motoChromeMat, motoAlloyMat],
            interiorMats: [],
            bulletDial: { update: drawBulletDial },
          };

          rawScene.traverse((obj) => {
            if (wheelSet.has(obj)) {
              if (!obj.isMesh || !obj.material) return;
              obj.castShadow = false;
              obj.receiveShadow = false;
              if (obj.geometry && !obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
              const bb = obj.geometry && obj.geometry.boundingBox;
              const radius = bb ? Math.max(Math.abs(bb.max.y), Math.abs(bb.min.y), Math.abs(bb.max.z), Math.abs(bb.min.z)) : 0.34;
              // Strip outer tyre (R>0.268 in prim 1) and detached floating ring (R>0.268 in prim 0)
              // while keeping ALL inner hub, brake rotor, spoke & rim alloy triangles (R<=0.268)
              if (obj.geometry && obj.geometry.index && obj.geometry.attributes && obj.geometry.attributes.position) {
                const pos = obj.geometry.attributes.position;
                const idxAttr = obj.geometry.index;
                const kept = [];
                for (let i = 0; i < idxAttr.count; i += 3) {
                  const a = idxAttr.getX(i), b = idxAttr.getX(i + 1), c = idxAttr.getX(i + 2);
                  const ra = Math.hypot(pos.getY(a), pos.getZ(a));
                  const rb = Math.hypot(pos.getY(b), pos.getZ(b));
                  const rc = Math.hypot(pos.getY(c), pos.getZ(c));
                  if (ra <= 0.268 && rb <= 0.268 && rc <= 0.268) {
                    kept.push(a, b, c);
                  }
                }
                if (kept.length > 0 && kept.length < idxAttr.count) {
                  obj.geometry = obj.geometry.clone();
                  obj.geometry.setIndex(kept);
                  obj.geometry.computeBoundingBox();
                  obj.geometry.computeBoundingSphere();
                }
              }
              obj.visible = true;
              obj.material = motoAlloyMat;
              return;
            }
            const nName = (obj.name || "").toLowerCase();
            if (nName.startsWith("phys_wheel") || nName.includes("lowlod") || nName.includes("slipstream") || nName.includes("neon_") || nName === "overheat" || nName === "overheat_2") {
              obj.visible = false;
              return;
            }
            if (!obj.isMesh || !obj.material) return;
            obj.castShadow = false;
            obj.receiveShadow = false;

            let pName = nName;
            let cur = obj;
            while (cur && cur !== rawScene) {
              const cn = (cur.name || "").toLowerCase();
              if (
                cn.startsWith("headlight") || cn.startsWith("brakelight") || cn.startsWith("indicator_") ||
                cn.startsWith("exaust") || cn.startsWith("forks")
              ) {
                pName = cn;
                break;
              }
              cur = cur.parent;
            }
            if (Array.isArray(obj.material)) {
              obj.material = obj.material.map((m) => handleSingleMat(obj, m, pName));
            } else {
              obj.material = handleSingleMat(obj, obj.material, pName);
            }
            shellMeshes.push(obj);
          });

          // Mount repaired wheels (exact centered original alloy + complete hub + tight-seated tyre) at tuned positions
          const mountMotoWheel = (wNode, cornerIdx, rOuter, rRim, halfW, yOff, scaleVal) => {
            const c = corners[cornerIdx];
            const mount = new THREE.Group();
            if (wNode) {
              if (wNode.parent) wNode.parent.remove(wNode);
              wNode.position.set(0, 0, 0);
              wNode.rotation.set(0, 0, 0);
              wNode.scale.set(1, 1, 1);
              let minX = 1e9, maxX = -1e9;
              wNode.traverse((o) => {
                if (o.isMesh && o.visible && o.geometry) {
                  if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
                  if (o.geometry.boundingBox) {
                    minX = Math.min(minX, o.geometry.boundingBox.min.x);
                    maxX = Math.max(maxX, o.geometry.boundingBox.max.x);
                  }
                }
              });
              if (minX < maxX) wNode.position.x = -((minX + maxX) * 0.5);
              mount.add(wNode);
            }
            const tyreMesh = new THREE.Mesh(makeMotoTyreGeo(rOuter, rRim, halfW), motoTyreMat);
            mount.add(tyreMesh);
            if (yOff) c.knuckleCamber.position.y = yOff;
            if (scaleVal && scaleVal !== 1) mount.scale.setScalar(scaleVal);
            c.spinGroup.add(mount);
          };

          mountMotoWheel(wLF, 0, spec.tires.front.radiusM, 0.2465, spec.tires.front.widthM * 0.5, 0.0, 1.0195);
          mountMotoWheel(wLR, 2, spec.tires.rear.radiusM, 0.2495, spec.tires.rear.widthM * 0.5, 0.0, 1.0343);

          // Bring rear mudguard (bodyshell / bodyshellg) down slightly for realistic factory Bullet 350 tyre clearance
          // while preserving full rear suspension compression travel
          for (const fName of ["bodyshell", "bodyshellg"]) {
            const fender = findExact(fName);
            if (fender) {
              fender.position.y -= 0.048;
              fender.position.z -= 0.025;
            }
          }

          // Group forks + mudguard + dials + headlamp + handlebars around the true 25-deg steering head stem
          if (forksU && forksU.parent) {
            const sParent = forksU.parent;
            const steerHead = new THREE.Group();
            steerHead.position.set(0, 0.548, -0.366);
            steerHead.rotation.x = 0.436; // 25 deg Bullet 350 fork rake
            sParent.add(steerHead);
            const steerPivot = new THREE.Group();
            steerHead.add(steerPivot);
            steerPivot.attach(forksU);
            if (handlebars) steerPivot.attach(handlebars);
            // Anchor at exact front wheel axle inside steerPivot so corners[0] tracks X/Z & steer 1:1
            const frontWheelAnchor = new THREE.Object3D();
            steerPivot.add(frontWheelAnchor);
            carRoot.updateMatrixWorld(true);
            const axleWorld = carRoot.localToWorld(new THREE.Vector3(0, spec.tires.front.radiusM, -0.697));
            frontWheelAnchor.position.copy(steerPivot.worldToLocal(axleWorld));
            parts.frontWheelAnchor = frontWheelAnchor;
            parts.steeringWheel = steerPivot;
            parts.steeringAxis = "y";
            parts.steeringDir = 1;
          }

          // Attach Sheru Bhai rider (skinned in-place with 10-bone skeleton, analytic handlebar grip IK, & stationary/riding leg transitions)
          const gripLMarker = new THREE.Object3D();
          const gripRMarker = new THREE.Object3D();
          gripLMarker.position.set(-0.340, 0.550, -0.301);
          gripRMarker.position.set(0.340, 0.550, -0.301);
          if (handlebars) {
            handlebars.add(gripLMarker);
            handlebars.add(gripRMarker);
          } else {
            rawScene.add(gripLMarker);
            rawScene.add(gripRMarker);
          }
          // Exact Bullet 350 black footpeg (c: X=+-0.212, Y=-0.217, Z=-0.099) & stationary ground targets
          const pegLMarker = new THREE.Object3D();
          const pegRMarker = new THREE.Object3D();
          const groundLMarker = new THREE.Object3D();
          const groundRMarker = new THREE.Object3D();
          pegLMarker.position.set(-0.220, -0.175, -0.095);
          pegRMarker.position.set(0.220, -0.175, -0.095);
          groundLMarker.position.set(-0.270, -0.345, 0.200);
          groundRMarker.position.set(0.270, -0.345, 0.200);
          rawScene.add(pegLMarker, pegRMarker, groundLMarker, groundRMarker);

          // Attach optimized Businessman Rider seated naturally on Royal Enfield Bullet 350
          attachMotorcycleRider({
            loader, envTex, buildGen, rawScene, parts,
            gripLMarker, gripRMarker, pegLMarker, pegRMarker, groundLMarker, groundRMarker,
            baseY: -0.466,
            anchorZ: 0.08,
            riderScale: 0.94,
            torsoLeanX: 0.30,
            steerLeanFactor: 0.14,
            kneeOut: 0.22,
            gripPitch: 0.28,
            palmOutBias: 0.16,
            storageKey: "bharatdrive_bullet_rider_y_v2",
          });

          // Lightweight 1-draw-call ground shadow proxy
          const spMat = new THREE.MeshBasicMaterial({ color: 0x000000, colorWrite: false, depthWrite: false });
          const spMesh = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.92, 1.82), spMat);
          spMesh.position.set(0, 0.55, -0.05);
          spMesh.castShadow = true;
          const spGrp = new THREE.Group();
          spGrp.add(spMesh);
          bodyTiltGroup.add(spGrp);
          parts.shadowProxyGrp = spGrp;

          if (typeof onReady === "function") onReady(parts);
          resolve(parts);
        },
        (err) => {
          setModelLoadStatus("Failed to load Royal Enfield Bullet 350 — please refresh", 100);
          console.error("Failed to load bullet_350.glb:", err);
          reject(err);
        }
      );
    });
    return parts;
  }

  /**
   * Build the Hero Splendor Modified motorcycle from assets/vehicles/hero_splendor.glb (.gz)
   * Preserves original modified black/red bodywork, black sporty alloys, wide tyres,
   * independent square white DRL + headlamp, front fork steering, and Sheru rider.
   */
  function buildHeroSplendorModel(carRoot, spec, assets, onReady) {
    const buildGen = _buildGeneration;
    const motoLeanGroup = new THREE.Group();
    carRoot.add(motoLeanGroup);

    const bodyRoot = new THREE.Group();
    bodyRoot.position.y = spec.chassis.cgHeight;
    motoLeanGroup.add(bodyRoot);

    const chassisPivot = new THREE.Group();
    chassisPivot.position.y = -spec.chassis.cgHeight;
    bodyRoot.add(chassisPivot);

    const mechFrameGroup = new THREE.Group();
    mechFrameGroup.visible = false;
    bodyRoot.add(mechFrameGroup);

    const bodyTiltGroup = new THREE.Group();
    chassisPivot.add(bodyTiltGroup);

    const wb = spec.chassis.wheelbase;
    const frontX = wb * spec.chassis.frontWeightBias;
    const rearX = -(wb - frontX);

    const cornerCoords = [
      { name: "FL", x: frontX, y: 0, r: spec.tires.front.radiusM },
      { name: "FR", x: frontX, y: 0, r: spec.tires.front.radiusM },
      { name: "RL", x: rearX, y: 0, r: spec.tires.rear.radiusM },
      { name: "RR", x: rearX, y: 0, r: spec.tires.rear.radiusM },
    ];

    const corners = cornerCoords.map((cc, idx) => {
      const hubGroup = new THREE.Group();
      hubGroup.position.set(0, cc.r, -cc.x);
      hubGroup.visible = (idx === 0 || idx === 2);
      motoLeanGroup.add(hubGroup);
      const knuckleYaw = new THREE.Group();
      hubGroup.add(knuckleYaw);
      const knuckleCamber = new THREE.Group();
      knuckleYaw.add(knuckleCamber);
      const spinGroup = new THREE.Group();
      knuckleCamber.add(spinGroup);
      const rotorMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.78, roughness: 0.30 });
      return {
        hubGroup, knuckleYaw, knuckleCamber, spinGroup, rotorMat,
        inboardLowerF: { x: 0, y: 0, z: 0 }, inboardLowerR: { x: 0, y: 0, z: 0 },
        inboardUpperF: { x: 0, y: 0, z: 0 }, inboardUpperR: { x: 0, y: 0, z: 0 },
        shockTower: { x: 0, y: 0, z: 0 },
        lowerArmF: new THREE.Object3D(), lowerArmR: new THREE.Object3D(),
        upperArmF: new THREE.Object3D(), upperArmR: new THREE.Object3D(),
        coilover: new THREE.Object3D(),
      };
    });

    const headMats = [];
    const drlMats = [];
    const tailMats = [];
    const brakeMats = [];
    const reverseMats = [];
    const indLeftMats = [];
    const indRightMats = [];
    const glassMeshes = [];
    const shellMeshes = [];

    let _readyPromise = null;
    const parts = {
      motoLeanGroup,
      bodyRoot,
      chassisPivot,
      bodyTiltGroup,
      mechFrameGroup,
      corners,
      headLightMat: headMats,
      drlMat: drlMats,
      tailLightMat: tailMats,
      brakeLightMat: brakeMats,
      reverseLightMat: reverseMats,
      indLeftMat: indLeftMats,
      indRightMat: indRightMats,
      glassMeshes,
      shellMeshes,
      interiorMeshes: [],
      chaseInteriorGroup: null,
      steeringWheel: null,
      steeringAxis: "y",
      steeringDir: 1,
      attachments: null,
      bodyPaintMat: null,
      skipSetupWheelScale: true,
      lockWheelConfig: true,
      readyPromise: () => _readyPromise,
      baseWheelRadius: spec.tires.front.radiusM,
      specWidthMm: spec.tires.front.widthM * 1000,
      custom: {},
    };

    const loader = new THREE.GLTFLoader();
    setModelLoadStatus("Loading Hero Splendor Modified 3D model: 0%", 2);
    _readyPromise = new Promise((resolve, reject) => {
      loadGlbResilient(
        loader,
        "assets/vehicles/hero_splendor.glb",
        "Hero Splendor Modified",
        12305408,
        (gltf) => {
          setModelLoadStatus(null);
          if (buildGen !== _buildGeneration) {
            resolve(parts);
            return;
          }
          const rawScene = gltf.scene;
          bodyTiltGroup.add(rawScene);
          // Calibrated Studio alignment: Y=0.085, Z=-0.033
          bodyTiltGroup.position.set(0, 0.085, -0.033);
          carRoot.updateMatrixWorld(true);

          const findExact = (name) => {
            let found = null;
            rawScene.traverse((o) => {
              if (!found && (o.name || "").toLowerCase() === name.toLowerCase()) found = o;
            });
            return found;
          };

          const wLF = findExact("wheel_lf_wheel");
          const wLR = findExact("wheel_lr_wheel");
          const forksU = findExact("forks_u");
          const handlebars = findExact("handlebars");

          const wheelSet = new Set();
          for (const wn of [wLF, wLR]) {
            if (wn) wn.traverse((o) => wheelSet.add(o));
          }

          const envTex = assets && assets.envTex ? assets.envTex : null;
          const motoBlackMat = new THREE.MeshPhysicalMaterial({
            color: new THREE.Color(spec.color || "#111318"),
            metalness: 0.25,
            roughness: 0.20,
            clearcoat: 0.90,
            clearcoatRoughness: 0.12,
            envMap: envTex,
            envMapIntensity: 1.25,
            side: THREE.DoubleSide,
          });
          const motoAlloyMat = new THREE.MeshStandardMaterial({
            color: 0x181a20,
            metalness: 0.65,
            roughness: 0.32,
            envMap: envTex,
            envMapIntensity: 1.15,
            side: THREE.DoubleSide,
          });
          const makeSplendorTyreTexture = () => {
            const c = document.createElement("canvas");
            c.width = 256;
            c.height = 256;
            const ctx = c.getContext("2d");
            ctx.fillStyle = "#262930";
            ctx.fillRect(0, 0, 256, 256);
            // Subtle sidewall ribs
            ctx.fillStyle = "#1d2026";
            ctx.fillRect(0, 22, 256, 5);
            ctx.fillRect(0, 229, 256, 5);
            // Directional sporty V-tread grooves matching reference screenshots
            ctx.strokeStyle = "#101216";
            ctx.lineWidth = 6;
            ctx.lineCap = "round";
            for (let x = -32; x < 288; x += 30) {
              ctx.beginPath();
              ctx.moveTo(x, 128);
              ctx.lineTo(x + 18, 72);
              ctx.moveTo(x, 128);
              ctx.lineTo(x + 18, 184);
              ctx.stroke();
            }
            const tex = new THREE.CanvasTexture(c);
            tex.wrapS = THREE.RepeatWrapping;
            tex.wrapT = THREE.ClampToEdgeWrapping;
            tex.repeat.set(14, 1);
            tex.anisotropy = 4;
            return tex;
          };
          const makeSplendorTyreGeo = (rOuter, rRim, halfW) => {
            const pts = [];
            const steps = 24;
            // Bead overlaps inside 0.2604m rim lip so ZERO gap on both sides
            pts.push(new THREE.Vector2(rRim - 0.018, -halfW * 0.84));
            pts.push(new THREE.Vector2(rRim, -halfW * 0.96));
            for (let i = 0; i <= steps; i++) {
              const t = (i / steps - 0.5) * 2;
              const x = t * halfW;
              const crown = Math.pow(Math.max(0, 1 - t * t), 0.42);
              pts.push(new THREE.Vector2(rRim + (rOuter - rRim) * crown, x));
            }
            pts.push(new THREE.Vector2(rRim, halfW * 0.96));
            pts.push(new THREE.Vector2(rRim - 0.018, halfW * 0.84));
            const geo = new THREE.LatheGeometry(pts, 56);
            geo.rotateZ(Math.PI / 2);
            geo.computeVertexNormals();
            return geo;
          };
          const motoChromeMat = new THREE.MeshStandardMaterial({
            color: 0xefe3ce,
            metalness: 0.92,
            roughness: 0.15,
            envMap: envTex,
            envMapIntensity: 1.70,
            side: THREE.DoubleSide,
          });
          const motoDarkMat = new THREE.MeshStandardMaterial({
            color: 0x16181d,
            roughness: 0.76,
            metalness: 0.08,
            envMap: envTex,
            envMapIntensity: 0.45,
            side: THREE.DoubleSide,
          });
          const motoTyreMat = new THREE.MeshStandardMaterial({
            map: makeSplendorTyreTexture(),
            color: 0xffffff,
            roughness: 0.82,
            metalness: 0.04,
            envMap: envTex,
            envMapIntensity: 0.24,
            side: THREE.DoubleSide,
          });

          const makeLightClone = (origMat, hex, baseHex, initIntensity) => {
            const cm = origMat.clone();
            cm.vertexColors = false;
            if (cm.map) cm.emissiveMap = cm.map;
            if (baseHex !== undefined) cm.color.setHex(baseHex);
            cm.emissive = new THREE.Color(hex);
            cm.emissiveIntensity = initIntensity || 0;
            cm.roughness = 0.16;
            cm.metalness = 0.18;
            cm.side = THREE.DoubleSide;
            return cm;
          };

          const handleSingleMat = (obj, origMat, pName) => {
            const mName = (origMat.name || "").toLowerCase();
            if (mName === "vehicle_lightsemissive") {
              if (pName === "misc_a" || pName.startsWith("misc_a")) {
                const dm = makeLightClone(origMat, 0xffffff, 0xf8fafc, 2.2);
                drlMats.push(dm);
                return dm;
              }
              if (pName.startsWith("headlight")) {
                const hm = makeLightClone(origMat, 0xfff6dc, 0xe2e8f0, 0);
                headMats.push(hm);
                return hm;
              }
              if (pName.startsWith("brakelight")) {
                const tm = makeLightClone(origMat, 0xe60000, 0x990c12, 0.35);
                tailMats.push(tm);
                brakeMats.push(tm);
                return tm;
              }
            }
            if (mName === "vehicle_vehglass") {
              const gm = origMat.clone();
              gm.transparent = true;
              gm.opacity = 0.22;
              gm.roughness = 0.08;
              gm.metalness = 0.12;
              gm.depthWrite = false;
              gm.side = THREE.DoubleSide;
              glassMeshes.push(obj);
              return gm;
            }
            if (mName === "vehicle_dash_emissive") {
              const dm = origMat.clone();
              dm.emissive = new THREE.Color(0xdbeafe);
              dm.emissiveIntensity = 0.45;
              dm.roughness = 0.30;
              return dm;
            }
            if (mName === "vehicle_decal") {
              // Deep glossy black bodywork with sharp white/light-gold lightning graphics
              const bm = new THREE.MeshPhysicalMaterial({
                map: origMat.map || null,
                color: 0xffffff,
                transparent: false,
                alphaTest: 0.05,
                roughness: 0.16,
                metalness: 0.18,
                clearcoat: 0.94,
                clearcoatRoughness: 0.10,
                envMap: envTex,
                envMapIntensity: 1.45,
                side: THREE.DoubleSide,
              });
              return bm;
            }
            // Preserve textured details (horn5911, sidhu plate, splador_handil, spec)
            if (origMat.map) {
              const tm = origMat.clone();
              tm.vertexColors = false;
              tm.color.setHex(0xffffff);
              const imgN = (origMat.map.name || "").toLowerCase();
              const isPlate = imgN.includes("sidhu");
              if (isPlate) {
                return new THREE.MeshBasicMaterial({ visible: false, transparent: true, opacity: 0, depthWrite: false });
              }
              tm.metalness = mName === "spec" ? 0.85 : 0.65;
              tm.roughness = mName === "spec" ? 0.18 : 0.28;
              if (envTex) { tm.envMap = envTex; tm.envMapIntensity = 1.50; }
              tm.side = THREE.DoubleSide;
              tm.needsUpdate = true;
              return tm;
            }
            // Warm polished champagne-chrome for forks, exhaust, chain cover, engine casing & handlebars
            if (
              mName === "spec" || pName.startsWith("forks_l") || pName.startsWith("exaust") ||
              pName === "msc3" || pName === "msc2" || pName === "misc" || pName === "handlebars"
            ) {
              return motoChromeMat;
            }
            return motoDarkMat;
          };

          parts.bodyPaintMat = motoBlackMat;
          parts.custom = {
            motoBlackMat,
            envReflectiveMats: [motoBlackMat, motoChromeMat, motoAlloyMat],
            interiorMats: [],
          };

          rawScene.traverse((obj) => {
            if (wheelSet.has(obj)) {
              if (!obj.isMesh || !obj.material) return;
              obj.castShadow = false;
              obj.receiveShadow = false;
              if (obj.geometry && !obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
              const bb = obj.geometry && obj.geometry.boundingBox;
              const maxR = bb ? Math.max(Math.abs(bb.max.y), Math.abs(bb.min.y), Math.abs(bb.max.z), Math.abs(bb.min.z)) : 0.38;
              // Hide gapped original tyre rings (maxR > 0.28); we mount a tight-fitting directional-tread tyre below
              if (maxR > 0.28) {
                obj.visible = false;
                return;
              }
              // Center the inner hub (maxR < 0.12) on Y/Z so it rotates as a true circle with zero wobble
              if (maxR < 0.12 && bb && obj.geometry) {
                const cy = (bb.min.y + bb.max.y) * 0.5;
                const cz = (bb.min.z + bb.max.z) * 0.5;
                if (Math.abs(cy) > 0.0005 || Math.abs(cz) > 0.0005) {
                  obj.geometry = obj.geometry.clone();
                  obj.geometry.translate(0, -cy, -cz);
                  obj.geometry.computeBoundingBox();
                  obj.geometry.computeBoundingSphere();
                }
              }
              const applyWheelMat = (m) => {
                const mn = (m && m.name ? m.name : "").toLowerCase();
                if (mn === "vehicle_mesh") return motoAlloyMat;
                if (m && m.map) {
                  const am = m.clone();
                  am.color.setHex(0xd8cfc2);
                  am.metalness = 0.78;
                  am.roughness = 0.24;
                  if (envTex) { am.envMap = envTex; am.envMapIntensity = 1.55; }
                  am.side = THREE.DoubleSide;
                  am.needsUpdate = true;
                  return am;
                }
                return motoAlloyMat;
              };
              if (Array.isArray(obj.material)) {
                obj.material = obj.material.map(applyWheelMat);
              } else {
                obj.material = applyWheelMat(obj.material);
              }
              obj.visible = true;
              return;
            }
            const nName = (obj.name || "").toLowerCase();
            // Completely remove the stray extra plate (misc_b anywhere under forks_u) so it never moves with steering
            let isStrayForkPlate = false;
            if (nName === "misc_b" && forksU) {
              let pChk = obj;
              while (pChk) {
                if (pChk === forksU) { isStrayForkPlate = true; break; }
                pChk = pChk.parent;
              }
            }
            if (isStrayForkPlate) {
              obj.visible = false;
              obj.scale.set(0, 0, 0);
              return;
            }
            if (nName.startsWith("phys_wheel") || nName.includes("lowlod") || nName.includes("slipstream") || nName.includes("neon_") || nName === "overheat" || nName === "overheat_2") {
              obj.visible = false;
              return;
            }
            if (!obj.isMesh || !obj.material) return;
            obj.castShadow = false;
            obj.receiveShadow = false;

            let pName = nName;
            let cur = obj;
            while (cur && cur !== rawScene) {
              const cn = (cur.name || "").toLowerCase();
              if (
                cn.startsWith("headlight") || cn.startsWith("brakelight") || cn === "misc_a" ||
                cn.startsWith("forks_l") || cn.startsWith("exaust")
              ) {
                pName = cn;
                break;
              }
              cur = cur.parent;
            }
            if (Array.isArray(obj.material)) {
              obj.material = obj.material.map((m) => handleSingleMat(obj, m, pName));
            } else {
              obj.material = handleSingleMat(obj, obj.material, pName);
            }
            shellMeshes.push(obj);
          });

          // Mount original front & rear wheel assemblies centered on corners[0] and corners[2]
          const mountSplendorWheel = (wNode, cornerIdx) => {
            const c = corners[cornerIdx];
            const mount = new THREE.Group();
            if (wNode) {
              if (wNode.parent) wNode.parent.remove(wNode);
              wNode.position.set(0, 0, 0);
              wNode.rotation.set(0, 0, 0);
              wNode.scale.set(1, 1, 1);
              let minX = 1e9, maxX = -1e9;
              wNode.traverse((o) => {
                if (o.isMesh && o.visible && o.geometry) {
                  if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
                  if (o.geometry.boundingBox) {
                    minX = Math.min(minX, o.geometry.boundingBox.min.x);
                    maxX = Math.max(maxX, o.geometry.boundingBox.max.x);
                  }
                }
              });
              if (minX < maxX) wNode.position.x = -((minX + maxX) * 0.5);
              mount.add(wNode);
            }
            // Mount tight-fitting wide sporty directional-tread tyre (rRim=0.246 overlaps 0.2604 alloy rim -> zero gap)
            const rOuter = cornerIdx < 2 ? spec.tires.front.radiusM : spec.tires.rear.radiusM;
            const halfW = (cornerIdx < 2 ? spec.tires.front.widthM : spec.tires.rear.widthM) * 0.5;
            const tyreMesh = new THREE.Mesh(makeSplendorTyreGeo(rOuter, 0.246, halfW), motoTyreMat);
            mount.add(tyreMesh);
            c.spinGroup.add(mount);
          };

          mountSplendorWheel(wLF, 0);
          mountSplendorWheel(wLR, 2);

          // Group forks_u (with DRL, headlamp, dials, forks_l) + handlebars around 25-deg steering head stem
          if (forksU && forksU.parent) {
            const sParent = forksU.parent;
            const steerHead = new THREE.Group();
            steerHead.position.set(0, 0.52, -0.39);
            steerHead.rotation.x = 0.436;
            sParent.add(steerHead);
            const steerPivot = new THREE.Group();
            steerHead.add(steerPivot);
            steerPivot.attach(forksU);
            if (handlebars) steerPivot.attach(handlebars);
            const frontWheelAnchor = new THREE.Object3D();
            steerPivot.add(frontWheelAnchor);
            carRoot.updateMatrixWorld(true);
            const axleWorld = carRoot.localToWorld(new THREE.Vector3(0, spec.tires.front.radiusM, -frontX));
            frontWheelAnchor.position.copy(steerPivot.worldToLocal(axleWorld));
            parts.frontWheelAnchor = frontWheelAnchor;
            parts.steeringWheel = steerPivot;
            parts.steeringAxis = "y";
            parts.steeringDir = 1;
          }

          // Hero Splendor+ authentic twin circular 3D instrument cluster:
          // LEFT DIAL  = 0–140 km/h Speedometer (only speedometer; no RPM meter) + live odometer + Splendor+ badge
          // RIGHT DIAL = Fuel gauge (E..F + pump icon + Hero branding) + green N neutral + blue high-beam lenses
          // LOWER BRIDGE = Left & right green turn indicator arrows
          if (forksU) {
            const oldDials = findExact("dials");
            if (oldDials) oldDials.visible = false;

            const podR = 0.0388;
            const podNormalTilt = -0.9240; // exact surface normal [0, 0.7991, 0.6034]
            const spdStartAng = (135 * Math.PI) / 180; // 0 km/h at bottom-left (~7:30)
            const spdSweepRad = (270 * Math.PI) / 180; // clockwise 270 deg to 140 km/h at bottom-right (~4:30)
            // Fuel arc spans upper half from E (10:00, +58 deg) to F (2:00, -58 deg) -> 116 deg clockwise
            const fuelStartAng = (58 * Math.PI) / 180;
            const fuelSweepRad = (116 * Math.PI) / 180;
            // Canvas-matching clockwise polar helper: f=0 is 7:30 (0.75*PI), f=0.5 is 12:00 (1.5*PI), f=1 is 4:30 (2.25*PI)
            const polarFrac = (cx, cy, r, f) => {
              const a = Math.PI * 0.75 + f * Math.PI * 1.5;
              return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
            };

            const drawSpdFace = (odoText) => {
              const can = document.createElement("canvas");
              can.width = 512; can.height = 512;
              const ctx = can.getContext("2d");
              const cx = 256, cy = 256;
              ctx.fillStyle = "#16191f";
              ctx.beginPath(); ctx.arc(cx, cy, 256, 0, Math.PI * 2); ctx.fill();
              const drawArc = (f0, f1, r, lw, col) => {
                ctx.beginPath();
                ctx.strokeStyle = col;
                ctx.lineWidth = lw;
                ctx.arc(cx, cy, r, Math.PI * 0.75 + f0 * Math.PI * 1.5, Math.PI * 0.75 + f1 * Math.PI * 1.5, false);
                ctx.stroke();
              };
              drawArc(0, 0.78, 198, 18, "#2995c9");      // iconic Splendor+ blue band
              drawArc(0.214, 0.357, 218, 10, "#2da84e"); // green ECONOMY band (30-50)
              drawArc(0.85, 1.0, 198, 18, "#c9302c");    // red top-end zone (120-140)
              // Crisp white inner circle
              ctx.fillStyle = "#f2f8fb";
              ctx.beginPath(); ctx.arc(cx, cy, 134, 0, Math.PI * 2); ctx.fill();
              // Inner blue gear reference arc + 1/2/3/4 markings
              drawArc(0.08, 0.70, 114, 5, "#2995c9");
              ctx.textAlign = "center"; ctx.textBaseline = "middle";
              ctx.fillStyle = "#2995c9"; ctx.font = "700 20px Arial, sans-serif";
              for (const [gf, gl] of [[0.14, "1"], [0.30, "2"], [0.46, "3"], [0.62, "4"]]) {
                const [gx, gy] = polarFrac(cx, cy, 98, gf);
                ctx.fillText(gl, gx, gy);
              }
              // Ticks & numbers 0..140 km/h
              for (let s = 0; s <= 140; s += 5) {
                const f = s / 140;
                const isMajor = (s % 20 === 0);
                const isTen = (s % 10 === 0);
                const [x0, y0] = polarFrac(cx, cy, isMajor ? 186 : (isTen ? 193 : 202), f);
                const [x1, y1] = polarFrac(cx, cy, 219, f);
                ctx.strokeStyle = (s >= 120) ? "#ff5a5f" : "#f8fafc";
                ctx.lineWidth = isMajor ? 6 : (isTen ? 4 : 2);
                ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
                if (isTen) {
                  const [tx, ty] = polarFrac(cx, cy, 158, f);
                  ctx.fillStyle = (s >= 120) ? "#ff6b6b" : "#f8fafc";
                  ctx.font = "700 25px Arial, sans-serif";
                  ctx.fillText(String(s), tx, ty);
                }
              }
              // Odometer window (000005 style)
              ctx.fillStyle = "#0b0e14";
              ctx.beginPath(); ctx.roundRect(cx - 72, cy - 66, 144, 34, 5); ctx.fill();
              const digits = String(odoText || "000000").padStart(6, "0").slice(-6);
              for (let i = 0; i < 6; i++) {
                ctx.fillStyle = (i === 5) ? "#e2e8f0" : "#1f2937";
                ctx.fillRect(cx - 66 + i * 22, cy - 61, 19, 24);
                ctx.fillStyle = (i === 5) ? "#0f172a" : "#f8fafc";
                ctx.font = "700 20px monospace";
                ctx.fillText(digits[i], cx - 56.5 + i * 22, cy - 49);
              }
              ctx.fillStyle = "#1e293b";
              ctx.font = "700 26px Arial, sans-serif";
              ctx.fillText("km/h", cx, cy + 72);
              // Red-script Splendor+ badge at bottom
              ctx.fillStyle = "#f1f5f9";
              ctx.beginPath(); ctx.roundRect(cx - 84, cy + 128, 168, 42, 21); ctx.fill();
              ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth = 3; ctx.stroke();
              ctx.fillStyle = "#b91c1c";
              ctx.font = "italic 800 26px Georgia, serif";
              ctx.fillText("Splendor+", cx, cy + 150);
              // Mounting screw dots
              ctx.fillStyle = "#1f2937";
              ctx.beginPath(); ctx.arc(cx - 62, cy + 6, 9, 0, Math.PI * 2); ctx.arc(cx + 62, cy + 6, 9, 0, Math.PI * 2); ctx.fill();
              // Outer metallic bezel
              ctx.strokeStyle = "#4b5563"; ctx.lineWidth = 14;
              ctx.beginPath(); ctx.arc(cx, cy, 246, 0, Math.PI * 2); ctx.stroke();
              return can;
            };

            const drawFuelFace = (neutralOn, hiBeamOn) => {
              const can = document.createElement("canvas");
              can.width = 512; can.height = 512;
              const ctx = can.getContext("2d");
              const cx = 256, cy = 256;
              ctx.fillStyle = "#16191f";
              ctx.beginPath(); ctx.arc(cx, cy, 256, 0, Math.PI * 2); ctx.fill();
              // Soft sky-blue-to-white upper fuel band (matching authentic Hero Splendor+ reference)
              const fGrad = ctx.createLinearGradient(60, 120, 452, 120);
              fGrad.addColorStop(0, "#6fb1cf");
              fGrad.addColorStop(0.5, "#e6f3f8");
              fGrad.addColorStop(1, "#6fb1cf");
              ctx.fillStyle = fGrad;
              ctx.beginPath();
              ctx.moveTo(cx, cy - 10);
              ctx.arc(cx, cy - 10, 212, Math.PI * 1.02, Math.PI * 1.98, false);
              ctx.closePath();
              ctx.fill();
              // Fuel arc gauge (E red block -> segmented F arc)
              ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 22;
              ctx.beginPath(); ctx.arc(cx, cy + 28, 178, Math.PI * 1.18, Math.PI * 1.82, false); ctx.stroke();
              ctx.strokeStyle = "#b91c1c"; ctx.lineWidth = 16;
              ctx.beginPath(); ctx.arc(cx, cy + 28, 178, Math.PI * 1.18, Math.PI * 1.32, false); ctx.stroke();
              ctx.strokeStyle = "#f1f5f9"; ctx.lineWidth = 16;
              ctx.beginPath(); ctx.arc(cx, cy + 28, 178, Math.PI * 1.34, Math.PI * 1.82, false); ctx.stroke();
              // Segment ticks on fuel arc
              for (const frac of [0.25, 0.5, 0.75]) {
                const a = Math.PI * 1.18 + frac * (Math.PI * 0.64);
                ctx.strokeStyle = "#16191f"; ctx.lineWidth = 4;
                ctx.beginPath();
                ctx.moveTo(cx + Math.cos(a) * 168, cy + 28 + Math.sin(a) * 168);
                ctx.lineTo(cx + Math.cos(a) * 188, cy + 28 + Math.sin(a) * 188);
                ctx.stroke();
              }
              // E & F letters
              ctx.textAlign = "center"; ctx.textBaseline = "middle";
              ctx.fillStyle = "#0f172a"; ctx.font = "800 32px Arial, sans-serif";
              ctx.fillText("E", cx - 122, cy - 58);
              ctx.fillText("F", cx + 122, cy - 58);
              // Crisp fuel pump icon
              ctx.fillStyle = "#0f172a";
              ctx.fillRect(cx - 18, cy - 118, 30, 38);
              ctx.fillStyle = "#e6f3f8";
              ctx.fillRect(cx - 12, cy - 112, 18, 14);
              ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 5;
              ctx.beginPath();
              ctx.moveTo(cx + 12, cy - 102); ctx.lineTo(cx + 24, cy - 92); ctx.lineTo(cx + 24, cy - 82);
              ctx.stroke();
              // Dark lower half holding Hero logo + N + High-Beam indicators
              ctx.fillStyle = "#16191f";
              ctx.fillRect(0, cy - 12, 512, 268);
              // Simple Hero H-emblem + wordmark
              ctx.fillStyle = "#f8fafc";
              ctx.beginPath(); ctx.moveTo(cx - 96, cy + 16); ctx.lineTo(cx - 84, cy + 16); ctx.lineTo(cx - 84, cy + 58); ctx.lineTo(cx - 96, cy + 52); ctx.closePath(); ctx.fill();
              ctx.beginPath(); ctx.moveTo(cx - 78, cy + 26); ctx.lineTo(cx - 66, cy + 16); ctx.lineTo(cx - 66, cy + 52); ctx.lineTo(cx - 78, cy + 60); ctx.closePath(); ctx.fill();
              ctx.font = "800 44px Arial, sans-serif";
              ctx.fillStyle = "#f8fafc";
              ctx.fillText("Hero", cx + 22, cy + 39);
              // Green N (Neutral) lens
              ctx.fillStyle = neutralOn ? "#22c55e" : "#14432a";
              ctx.beginPath(); ctx.roundRect(cx - 116, cy + 114, 96, 62, 12); ctx.fill();
              ctx.strokeStyle = neutralOn ? "#86efac" : "#1f2937"; ctx.lineWidth = 4; ctx.stroke();
              ctx.fillStyle = neutralOn ? "#ffffff" : "#4ade80";
              ctx.font = "800 42px Arial, sans-serif";
              ctx.fillText("N", cx - 68, cy + 146);
              // Blue High-Beam lens
              ctx.fillStyle = hiBeamOn ? "#3b82f6" : "#172c58";
              ctx.beginPath(); ctx.roundRect(cx + 20, cy + 114, 96, 62, 12); ctx.fill();
              ctx.strokeStyle = hiBeamOn ? "#93c5fd" : "#1f2937"; ctx.lineWidth = 4; ctx.stroke();
              ctx.fillStyle = hiBeamOn ? "#ffffff" : "#60a5fa";
              ctx.font = "700 34px Arial, sans-serif";
              ctx.fillText("≡D", cx + 68, cy + 146);
              // Outer metallic bezel
              ctx.strokeStyle = "#4b5563"; ctx.lineWidth = 14;
              ctx.beginPath(); ctx.arc(cx, cy, 246, 0, Math.PI * 2); ctx.stroke();
              return can;
            };

            const spdCan = drawSpdFace("000000");
            const spdTex = new THREE.CanvasTexture(spdCan);
            spdTex.colorSpace = THREE.SRGBColorSpace;
            spdTex.anisotropy = 4;
            const fuelCan = drawFuelFace(true, false);
            const fuelTex = new THREE.CanvasTexture(fuelCan);
            fuelTex.colorSpace = THREE.SRGBColorSpace;
            fuelTex.anisotropy = 4;

            const makeFaceMat = (tex) => new THREE.MeshStandardMaterial({
              color: 0x000000,
              emissive: new THREE.Color(0xffffff),
              emissiveMap: tex,
              emissiveIntensity: 1.0,
              roughness: 1.0,
              metalness: 0.0,
              envMap: null,
              envMapIntensity: 0.0,
              side: THREE.DoubleSide,
            });
            const glassMat = new THREE.MeshPhysicalMaterial({
              color: 0xffffff,
              transparent: true,
              opacity: 0.14,
              roughness: 0.08,
              metalness: 0.05,
              depthWrite: false,
            });
            const needleMat = new THREE.MeshStandardMaterial({
              color: 0xff5a1f,
              emissive: new THREE.Color(0xff5a1f),
              emissiveIntensity: 0.90,
              roughness: 0.25,
              metalness: 0.05,
            });
            const hubCapMat = new THREE.MeshStandardMaterial({
              color: 0x111827,
              roughness: 0.35,
              metalness: 0.40,
            });
            const hubRingMat = new THREE.MeshStandardMaterial({
              color: 0x9ca3af,
              roughness: 0.22,
              metalness: 0.85,
            });

            const buildPod = (cx, cy, cz, faceTex, name, needleLen, zeroAng, pivotOffY) => {
              const pod = new THREE.Group();
              pod.name = name;
              pod.position.set(cx, cy, cz);
              pod.rotation.x = podNormalTilt;

              const face = new THREE.Mesh(new THREE.CircleGeometry(podR, 40), makeFaceMat(faceTex));
              face.position.z = 0.0020;
              face.renderOrder = 2;
              pod.add(face);

              const pivot = new THREE.Group();
              pivot.position.set(0, pivotOffY || 0, 0.0038);
              pivot.rotation.z = zeroAng;
              const ns = new THREE.Shape();
              ns.moveTo(-0.0014, -0.0055);
              ns.lineTo(0.0014, -0.0055);
              ns.lineTo(0.00055, needleLen);
              ns.lineTo(-0.00055, needleLen);
              ns.closePath();
              const blade = new THREE.Mesh(new THREE.ShapeGeometry(ns), needleMat);
              blade.renderOrder = 3;
              const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0048, 0.0020, 20), hubCapMat);
              cap.rotation.x = Math.PI / 2;
              cap.position.z = 0.0009;
              cap.renderOrder = 4;
              const ring = new THREE.Mesh(new THREE.RingGeometry(0.0042, 0.0051, 20), hubRingMat);
              ring.position.z = 0.0018;
              ring.renderOrder = 4;
              pivot.add(blade, cap, ring);
              pod.add(pivot);

              const glass = new THREE.Mesh(new THREE.CircleGeometry(podR * 0.99, 32), glassMat);
              glass.position.z = 0.0060;
              glass.renderOrder = 5;
              pod.add(glass);

              forksU.add(pod);
              return pivot;
            };

            const spdPivot = buildPod(-0.05665, 0.5815, -0.5105, spdTex, "splendor_spd_pod", podR * 0.80, spdStartAng, 0);
            const fuelBase = { x: 0.03820, y: 0.5815, z: -0.5105, s: 1.04 };
            const fuelPivot = buildPod(fuelBase.x, fuelBase.y, fuelBase.z, fuelTex, "splendor_fuel_pod", podR * 0.62, fuelStartAng, -podR * 0.08);
            const fuelPod = fuelPivot.parent;
            fuelPod.scale.setScalar(fuelBase.s);
            const FUEL_CALIB_KEY = "bharatdrive_splendor_fuel_meter_v2";
            const fuelCalib = { x: 0, y: 0, z: 0, s: fuelBase.s };
            const applyFuelCalib = () => {
              fuelPod.position.set(fuelBase.x + fuelCalib.x, fuelBase.y + fuelCalib.y, fuelBase.z + fuelCalib.z);
              fuelPod.scale.setScalar(fuelCalib.s);
            };
            try {
              const saved = JSON.parse(localStorage.getItem(FUEL_CALIB_KEY) || "null");
              if (saved && typeof saved === "object") {
                if (Number.isFinite(Number(saved.x))) fuelCalib.x = Math.max(-0.06, Math.min(0.06, Number(saved.x)));
                if (Number.isFinite(Number(saved.y))) fuelCalib.y = Math.max(-0.06, Math.min(0.06, Number(saved.y)));
                if (Number.isFinite(Number(saved.z))) fuelCalib.z = Math.max(-0.06, Math.min(0.06, Number(saved.z)));
                if (Number.isFinite(Number(saved.s))) fuelCalib.s = Math.max(0.60, Math.min(1.50, Number(saved.s)));
                applyFuelCalib();
              }
            } catch (_) {}
            parts.custom.splendorFuelCalib = {
              get: () => ({ x: fuelCalib.x, y: fuelCalib.y, z: fuelCalib.z, s: fuelCalib.s, base: { ...fuelBase } }),
              set: (patch) => {
                if (patch && Number.isFinite(Number(patch.x))) fuelCalib.x = Math.round(Math.max(-0.06, Math.min(0.06, Number(patch.x))) * 1000) / 1000;
                if (patch && Number.isFinite(Number(patch.y))) fuelCalib.y = Math.round(Math.max(-0.06, Math.min(0.06, Number(patch.y))) * 1000) / 1000;
                if (patch && Number.isFinite(Number(patch.z))) fuelCalib.z = Math.round(Math.max(-0.06, Math.min(0.06, Number(patch.z))) * 1000) / 1000;
                if (patch && Number.isFinite(Number(patch.s))) fuelCalib.s = Math.round(Math.max(0.60, Math.min(1.50, Number(patch.s))) * 100) / 100;
                applyFuelCalib();
                return { x: fuelCalib.x, y: fuelCalib.y, z: fuelCalib.z, s: fuelCalib.s };
              },
              save: () => {
                try { localStorage.setItem(FUEL_CALIB_KEY, JSON.stringify({ x: fuelCalib.x, y: fuelCalib.y, z: fuelCalib.z, s: fuelCalib.s })); return true; } catch (_) { return false; }
              },
              reset: () => {
                fuelCalib.x = 0; fuelCalib.y = 0; fuelCalib.z = 0; fuelCalib.s = fuelBase.s;
                applyFuelCalib();
                try { localStorage.removeItem(FUEL_CALIB_KEY); } catch (_) {}
                return { x: 0, y: 0, z: 0, s: fuelBase.s };
              },
            };

            // Lower bridge left & right green turn indicator arrows (synced with actual indicators)
            const makeTurnInd = (x, isRight) => {
              const s = new THREE.Shape();
              if (isRight) {
                s.moveTo(-0.006, -0.005); s.lineTo(0.006, 0); s.lineTo(-0.006, 0.005); s.closePath();
              } else {
                s.moveTo(0.006, -0.005); s.lineTo(-0.006, 0); s.lineTo(0.006, 0.005); s.closePath();
              }
              const mat = new THREE.MeshStandardMaterial({
                color: 0x14532d,
                emissive: new THREE.Color(0x22c55e),
                emissiveIntensity: 0.0,
                roughness: 0.3,
                side: THREE.DoubleSide,
              });
              const m = new THREE.Mesh(new THREE.ShapeGeometry(s), mat);
              m.position.set(x, 0.5415, -0.4910);
              m.rotation.x = podNormalTilt;
              m.renderOrder = 5;
              forksU.add(m);
              return mat;
            };
            const indLMat = makeTurnInd(-0.036, false);
            const indRMat = makeTurnInd(0.042, true);

            let smSpd = 0, smFuel = 1.0, lastOdoKey = "", lastFuelKey = "";
            parts.custom.splendorCluster = {
              update: (speedKmh, fuelFrac, gear, highBeam, indLeftOn, indRightOn, odoKm, dt) => {
                const d = Math.max(0.001, Math.min(0.1, dt || 0.016));
                const k = 1 - Math.exp(-12 * d);
                const tgtSpd = Math.max(0, Math.min(140, speedKmh || 0));
                const tgtFuel = Math.max(0, Math.min(1, Number.isFinite(fuelFrac) ? fuelFrac : 1));
                smSpd += (tgtSpd - smSpd) * k;
                smFuel += (tgtFuel - smFuel) * k;
                // Strictly [0..140 km/h] -> [spdStartAng .. spdStartAng - spdSweepRad]
                spdPivot.rotation.z = spdStartAng - (smSpd / 140) * spdSweepRad;
                // Fuel [0=E .. 1=F] -> [fuelStartAng .. fuelStartAng - fuelSweepRad]
                fuelPivot.rotation.z = fuelStartAng - smFuel * fuelSweepRad;

                // Sync lower bridge turn indicators
                indLMat.emissiveIntensity = indLeftOn ? 2.4 : 0.0;
                indLMat.color.setHex(indLeftOn ? 0x22c55e : 0x14532d);
                indRMat.emissiveIntensity = indRightOn ? 2.4 : 0.0;
                indRMat.color.setHex(indRightOn ? 0x22c55e : 0x14532d);

                const odoStr = String(Math.floor(Math.max(0, odoKm || 0) * 10)).padStart(6, "0").slice(-6);
                if (odoStr !== lastOdoKey) {
                  lastOdoKey = odoStr;
                  spdTex.image = drawSpdFace(odoStr);
                  spdTex.needsUpdate = true;
                }
                const isN = (gear === 0);
                const isHi = !!highBeam;
                const fKey = `${isN ? 1 : 0}|${isHi ? 1 : 0}`;
                if (fKey !== lastFuelKey) {
                  lastFuelKey = fKey;
                  fuelTex.image = drawFuelFace(isN, isHi);
                  fuelTex.needsUpdate = true;
                }
              },
            };
          }

          // Attach Sheru Bhai rider seated naturally on Hero Splendor Modified
          const gripLMarker = new THREE.Object3D();
          const gripRMarker = new THREE.Object3D();
          gripLMarker.position.set(-0.340, 0.592, -0.408);
          gripRMarker.position.set(0.340, 0.592, -0.408);
          if (handlebars) {
            handlebars.add(gripLMarker);
            handlebars.add(gripRMarker);
          } else {
            rawScene.add(gripLMarker, gripRMarker);
          }
          const pegLMarker = new THREE.Object3D();
          const pegRMarker = new THREE.Object3D();
          const groundLMarker = new THREE.Object3D();
          const groundRMarker = new THREE.Object3D();
          pegLMarker.position.set(-0.19, -0.14, 0.04);
          pegRMarker.position.set(0.19, -0.14, 0.04);
          groundLMarker.position.set(-0.25, -0.31, 0.16);
          groundRMarker.position.set(0.25, -0.31, 0.16);
          rawScene.add(pegLMarker, pegRMarker, groundLMarker, groundRMarker);

          // Attach optimized Businessman Rider seated naturally on Hero Splendor Modified
          attachMotorcycleRider({
            loader, envTex, buildGen, rawScene, parts,
            gripLMarker, gripRMarker, pegLMarker, pegRMarker, groundLMarker, groundRMarker,
            baseY: -0.443,
            anchorZ: -0.02,
            riderScale: 0.92,
            torsoLeanX: 0.36,
            steerLeanFactor: 0.14,
            kneeOut: 0.18,
            gripPitch: 0.30,
            palmOutBias: 0.14,
          });

          const spMat = new THREE.MeshBasicMaterial({ color: 0x000000, colorWrite: false, depthWrite: false });
          const spMesh = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.88, 1.65), spMat);
          spMesh.position.set(0, 0.52, -0.04);
          spMesh.castShadow = true;
          const spGrp = new THREE.Group();
          spGrp.add(spMesh);
          bodyTiltGroup.add(spGrp);
          parts.shadowProxyGrp = spGrp;

          if (typeof onReady === "function") onReady(parts);
          resolve(parts);
        },
        (err) => {
          setModelLoadStatus("Failed to load Hero Splendor Modified — please refresh", 100);
          console.error("Failed to load hero_splendor.glb:", err);
          reject(err);
        }
      );
    });
    return parts;
  }

  function buildFordEndeavourModel(carRoot, spec, assets, onReady) {
    const buildGen = _buildGeneration;
    const L = spec.chassis.wheelbase;
    const wf = spec.chassis.frontWeightBias;
    const a = L * (1 - wf);
    const b = L * wf;
    const cgH = spec.chassis.cgHeight;
    const len = spec.style.length;

    const bodyTiltGroup = new THREE.Group();
    bodyTiltGroup.position.set(0, -0.096, 0.195);
    carRoot.add(bodyTiltGroup);

    const corners = [0, 1, 2, 3].map(() => ({
      hubGroup: new THREE.Group(),
      knuckleYaw: new THREE.Group(),
      knuckleCamber: new THREE.Group(),
      spinGroup: new THREE.Group(),
      rotorMat: new THREE.MeshStandardMaterial({ color: 0x565e69 }),
    }));
    const tf = spec.chassis.trackFront * 0.5;
    const tr = spec.chassis.trackRear * 0.5;
    const cornerPos = [
      { x: -tf, y: spec.tires.front.radiusM - cgH, z: -b },
      { x: tf, y: spec.tires.front.radiusM - cgH, z: -b },
      { x: -tr, y: spec.tires.rear.radiusM - cgH, z: a },
      { x: tr, y: spec.tires.rear.radiusM - cgH, z: a },
    ];
    for (let i = 0; i < 4; i++) {
      corners[i].hubGroup.position.set(cornerPos[i].x, cornerPos[i].y, cornerPos[i].z);
      corners[i].hubGroup.add(corners[i].knuckleYaw);
      corners[i].knuckleYaw.add(corners[i].knuckleCamber);
      corners[i].knuckleCamber.add(corners[i].spinGroup);
      carRoot.add(corners[i].hubGroup);
    }

    const attachments = createAttachmentGroup(cgH);
    carRoot.add(attachments.group);

    const shadowProxyGrp = new THREE.Group();
    const shadowProxyMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    const proxyHull = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.58, len * 0.84), shadowProxyMat);
    proxyHull.position.set(0, 0.78 - cgH, 0.04);
    proxyHull.castShadow = true;
    const proxyCabin = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.54, len * 0.48), shadowProxyMat);
    proxyCabin.position.set(0, 1.40 - cgH, 0.36);
    proxyCabin.castShadow = true;
    shadowProxyGrp.add(proxyHull, proxyCabin);
    carRoot.add(shadowProxyGrp);

    const aoShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.42, len + 0.55),
      new THREE.MeshBasicMaterial({ map: assets && assets.aoBlobTex ? assets.aoBlobTex : null, transparent: true, opacity: 0.78, depthWrite: false })
    );
    aoShadow.rotation.x = -Math.PI / 2;
    aoShadow.position.set(0, 0.025 - cgH, 0.04);
    aoShadow.visible = false;
    carRoot.add(aoShadow);

    const mechFrameGroup = new THREE.Group();
    mechFrameGroup.visible = false;
    carRoot.add(mechFrameGroup);

    const wireOverlay = new THREE.Group();
    wireOverlay.visible = false;
    carRoot.add(wireOverlay);

    const shellMeshes = [], glassMeshes = [], interiorMeshes = [];
    const headMats = [], drlMats = [], brakeMats = [], tailMats = [], revMats = [], indLeftMats = [], indRightMats = [];

    let _readyPromise = null;
    const parts = {
      bodyTiltGroup,
      corners,
      baseWheelRadius: spec.tires.front.radiusM,
      specWidthMm: Math.round((spec.tires.front.widthM || 0.282) * 1000),
      shellMeshes,
      glassMeshes,
      interiorMeshes,
      shadowProxyGrp,
      aoShadow,
      mechFrameGroup,
      wireOverlay,
      attachments,
      headLightMat: headMats,
      drlMat: drlMats,
      brakeLightMat: brakeMats,
      tailLightMat: tailMats,
      reverseLightMat: revMats,
      indLeftMat: indLeftMats,
      indRightMat: indRightMats,
      steeringWheel: null,
      steeringAxis: "z",
      steeringDir: -1,
      gearStickGroup: new THREE.Group(),
      bodyPaintMat: null,
      skipSetupWheelScale: true,
      lockWheelConfig: true,
      readyPromise: () => _readyPromise,
      custom: {},
    };

    const loader = new THREE.GLTFLoader();
    carRoot.visible = false;
    setModelLoadStatus("Loading Ford Endeavour 3D model: 0%", 2);
    _readyPromise = new Promise((resolve, reject) => {
      loadGlbResilient(
        loader,
        "assets/vehicles/ford_endeavour.glb",
        "Ford Endeavour",
        10877120,
        (gltf) => {
          setModelLoadStatus("Installing Endeavour chrome alloys...", 94);
          if (buildGen !== _buildGeneration) { resolve(parts); return; }
          const rawScene = gltf.scene;
          bodyTiltGroup.add(rawScene);
          carRoot.updateMatrixWorld(true);

          const findExact = (name) => {
            let found = null;
            rawScene.traverse((o) => {
              if (!found && (o.name || "").toLowerCase() === name.toLowerCase()) found = o;
            });
            return found;
          };

          const wLF = findExact("wheel_lf_wheel");
          const wRF = findExact("wheel_rf_wheel");
          const wLR = findExact("wheel_lr_wheel");
          const wRR = findExact("wheel_rr_wheel");
          const wheelSet = new Set();
          for (const wn of [wLF, wRF, wLR, wRR]) {
            if (wn) wn.traverse((o) => wheelSet.add(o));
          }

          const envTex = assets && assets.envTex ? assets.envTex : null;
          const bodyPaintMat = new THREE.MeshPhysicalMaterial({
            color: new THREE.Color(spec.color || "#121419"),
            metalness: 0.56,
            roughness: 0.16,
            clearcoat: 1.0,
            clearcoatRoughness: 0.045,
            envMap: envTex,
            envMapIntensity: 1.48,
            side: THREE.DoubleSide,
          });
          bodyPaintMat.userData = { scorpioS11DeepGlossBlack: true };
          const glassExtMat = new THREE.MeshPhysicalMaterial({
            color: 0x0e1722, metalness: 0.08, roughness: 0.06,
            transparent: true, opacity: 0.42, envMap: envTex, envMapIntensity: 1.5, side: THREE.DoubleSide,
          });
          const glassFrontMat = new THREE.MeshPhysicalMaterial({
            color: 0x162230, metalness: 0.05, roughness: 0.05,
            transparent: true, opacity: 0.24, envMap: envTex, envMapIntensity: 1.3, side: THREE.DoubleSide,
          });
          const makeLightClone = (origMat, hex, baseHex) => {
            const cm = origMat.clone();
            cm.vertexColors = false;
            if (cm.map) cm.emissiveMap = cm.map;
            if (baseHex !== undefined) cm.color.setHex(baseHex);
            cm.emissive = new THREE.Color(hex);
            cm.emissiveIntensity = 0;
            cm.roughness = 0.18;
            cm.metalness = 0.20;
            cm.side = THREE.DoubleSide;
            return cm;
          };

          const handleMat = (obj, m, pName) => {
            const mName = (m.name || "").toLowerCase();
            if (mName === "vehicle_paint1" && pName !== "steeringwheel") return bodyPaintMat;
            if (mName === "vehicle_vehglass" || mName === "vehicle_vehglass_inner") {
              const isWin = !isNonWindowGlassTarget(obj, pName, obj.name) && (pName.startsWith("windscreen") || pName.startsWith("window_") || pName.startsWith("door_") || pName === "boot" || pName === "tailgate");
              const g = isWin ? glassFrontMat : glassExtMat;
              glassMeshes.push(obj);
              return g;
            }
            if (mName === "vehicle_lightsemissive") {
              if (pName.startsWith("headlight")) { const lm = makeLightClone(m, 0xfff4d6); headMats.push(lm); return lm; }
              if (pName.startsWith("brakelight")) { const lm = makeLightClone(m, 0xe60000, 0x990c12); brakeMats.push(lm); return lm; }
              if (pName.startsWith("taillight")) { const lm = makeLightClone(m, 0xe60000, 0x990c12); tailMats.push(lm); brakeMats.push(lm); return lm; }
              if (pName.startsWith("reversinglight")) { const lm = makeLightClone(m, 0xffffff, 0xcbd5e1); revMats.push(lm); return lm; }
              if (pName.startsWith("indicator_l")) { const lm = makeLightClone(m, 0xff9800, 0xb45309); indLeftMats.push(lm); return lm; }
              if (pName.startsWith("indicator_r")) { const lm = makeLightClone(m, 0xff9800, 0xb45309); indRightMats.push(lm); return lm; }
            }
            if (mName === "vehicle_licenseplate") return new THREE.MeshBasicMaterial({ visible: false });
            if (mName === "vehicle_dash_emissive") {
              m.color.setHex(0x111827);
              m.emissive = new THREE.Color(0x000000);
              m.emissiveIntensity = 0;
              return m;
            }
            if (!m.map) {
              if (mName === "vehicle_detail2") {
                const dm = new THREE.MeshPhysicalMaterial({
                  color: 0x111419, metalness: 0.45, roughness: 0.18, clearcoat: 0.90, clearcoatRoughness: 0.06,
                  envMap: envTex, envMapIntensity: 1.35, side: THREE.DoubleSide,
                });
                return dm;
              }
              if (mName === "vehicle_mesh") {
                m.color.setHex(0x1a1e26);
                m.metalness = 0.35;
                m.roughness = 0.55;
              } else if (mName === "vehicle_interior2") {
                m.color.setHex(0x181c24);
                m.metalness = 0.08;
                m.roughness = 0.72;
              }
            }
            if (m.roughness !== undefined) {
              m.vertexColors = false;
              if (envTex) { m.envMap = envTex; m.envMapIntensity = 1.05; }
              m.side = THREE.DoubleSide;
              m.needsUpdate = true;
            }
            return m;
          };

          const clusterCanvas = document.createElement("canvas");
          clusterCanvas.width = 256;
          clusterCanvas.height = 256;
          const clusterCtx = clusterCanvas.getContext("2d");
          const bgCanvas = document.createElement("canvas");
          bgCanvas.width = 256;
          bgCanvas.height = 256;
          const bgCtx = bgCanvas.getContext("2d");
          let bgEng = null, bgHl = null;
          const renderBg = (engOn, hlOn) => {
            if (bgEng === engOn && bgHl === hlOn) return;
            bgEng = engOn;
            bgHl = hlOn;
            const W = 256, H = 256, cx = 128, cy = 128, rOuter = 118;
            bgCtx.clearRect(0, 0, W, H);
            bgCtx.fillStyle = "#080d18";
            bgCtx.fillRect(0, 0, W, H);
            bgCtx.beginPath();
            bgCtx.arc(cx, cy, rOuter, 0, Math.PI * 2);
            bgCtx.fillStyle = "#0b1220";
            bgCtx.fill();
            bgCtx.lineWidth = 7;
            bgCtx.strokeStyle = engOn ? (hlOn ? "#60a5fa" : "#38bdf8") : "#334155";
            bgCtx.stroke();
            bgCtx.beginPath();
            bgCtx.arc(cx, cy, rOuter - 8, 0, Math.PI * 2);
            bgCtx.lineWidth = 1.5;
            bgCtx.strokeStyle = engOn ? "#bae6fd" : "#475569";
            bgCtx.stroke();
            const startAng = Math.PI * 0.75, sweepAng = Math.PI * 1.5, maxSpd = 200;
            for (let s = 0; s <= maxSpd; s += 5) {
              const ang = startAng + (s / maxSpd) * sweepAng;
              const isMajor = (s % 20 === 0), isMid = (s % 10 === 0);
              const r1 = rOuter - 10;
              const r2 = isMajor ? rOuter - 26 : (isMid ? rOuter - 20 : rOuter - 15);
              bgCtx.beginPath();
              bgCtx.moveTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
              bgCtx.lineTo(cx + Math.cos(ang) * r2, cy + Math.sin(ang) * r2);
              bgCtx.lineWidth = isMajor ? 3.5 : (isMid ? 2 : 1.2);
              bgCtx.strokeStyle = engOn ? (isMajor ? "#ffffff" : "#e2e8f0") : "#475569";
              bgCtx.stroke();
              if (isMajor) {
                const rt = rOuter - 41;
                bgCtx.font = "900 16px system-ui, -apple-system, sans-serif";
                bgCtx.fillStyle = engOn ? "#ffffff" : "#64748b";
                bgCtx.textAlign = "center";
                bgCtx.textBaseline = "middle";
                bgCtx.fillText(String(s), cx + Math.cos(ang) * rt, cy + Math.sin(ang) * rt);
              }
            }
            bgCtx.font = "bold 10px system-ui, sans-serif";
            bgCtx.fillStyle = engOn ? "#7dd3fc" : "#475569";
            bgCtx.textAlign = "center";
            bgCtx.fillText("KM/H", cx, cy - 26);
            bgCtx.fillStyle = "#0f172a";
            bgCtx.strokeStyle = engOn ? "#38bdf8" : "#334155";
            bgCtx.lineWidth = 1.5;
            bgCtx.beginPath();
            bgCtx.roundRect(cx - 46, cy + 34, 92, 36, 5);
            bgCtx.fill();
            bgCtx.stroke();
          };
          const clusterTex = new THREE.CanvasTexture(clusterCanvas);
          clusterTex.encoding = THREE.sRGBEncoding;
          clusterTex.generateMipmaps = false;
          clusterTex.minFilter = THREE.LinearFilter;
          clusterTex.magFilter = THREE.LinearFilter;
          const clusterMat = new THREE.MeshStandardMaterial({
            map: clusterTex,
            emissive: 0xffffff,
            emissiveMap: clusterTex,
            emissiveIntensity: 2.4,
            roughness: 0.16,
            metalness: 0.04,
            toneMapped: false,
            side: THREE.DoubleSide,
          });
          let spdSmooth = 0;
          let rpmSmooth = 0;
          let lastDrawSpd = -1;
          let lastDrawRpm = -1;
          let lastDrawGear = "";
          let lastDrawEng = null;
          let lastDrawHl = null;
          let accumDt = 0;
          const drawEndeavourCluster = (spdKmh, rpmVal, gearStr, engOn, hlOn) => {
            renderBg(engOn, hlOn);
            const ctx = clusterCtx;
            const cx = 128, cy = 128, rOuter = 118;
            ctx.drawImage(bgCanvas, 0, 0);
            if (engOn) {
              ctx.textAlign = "center";
              ctx.textBaseline = "middle";
              ctx.font = "900 16px monospace";
              ctx.fillStyle = "#ffffff";
              ctx.fillText(`${Math.round(spdKmh)}`, cx - 17, cy + 47);
              ctx.fillStyle = "#38bdf8";
              ctx.fillText(gearStr, cx + 22, cy + 47);
              ctx.font = "bold 9px monospace";
              ctx.fillStyle = "#93c5fd";
              ctx.fillText(`${Math.round(rpmVal)} RPM`, cx, cy + 62);
            }
            const startAng = Math.PI * 0.75, sweepAng = Math.PI * 1.5, maxSpd = 200;
            const clamped = Math.max(0, Math.min(maxSpd, engOn ? spdKmh : 0));
            const nAng = startAng + (clamped / maxSpd) * sweepAng;
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(nAng);
            ctx.beginPath();
            ctx.moveTo(-15, -4.5);
            ctx.lineTo(rOuter - 14, -1.5);
            ctx.lineTo(rOuter - 14, 1.5);
            ctx.lineTo(-15, 4.5);
            ctx.closePath();
            ctx.fillStyle = engOn ? "#ff2e2e" : "#7f1d1d";
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(5, -1.2);
            ctx.lineTo(rOuter - 16, -0.5);
            ctx.lineTo(rOuter - 16, 0.5);
            ctx.lineTo(5, 1.2);
            ctx.closePath();
            ctx.fillStyle = engOn ? "#fecaca" : "#991b1b";
            ctx.fill();
            ctx.restore();
            ctx.beginPath();
            ctx.arc(cx, cy, 13, 0, Math.PI * 2);
            ctx.fillStyle = "#1e293b";
            ctx.fill();
            ctx.lineWidth = 2;
            ctx.strokeStyle = "#94a3b8";
            ctx.stroke();
            clusterTex.needsUpdate = true;
          };
          drawEndeavourCluster(0, 720, "D1", true, false);

          parts.bodyPaintMat = bodyPaintMat;
          parts.custom = {
            paintMat: bodyPaintMat,
            stealthMat: bodyPaintMat,
            clearGlassMat: glassFrontMat,
            glassMats: [glassFrontMat],
            envReflectiveMats: [bodyPaintMat, glassExtMat, glassFrontMat],
            interiorMats: [],
            clusterMat,
            renderEndeavourCluster: (_p, sim, dt) => {
              const engOn = !!(sim && sim.drivetrain && sim.drivetrain.engineRunning);
              const hlOn = !!(sim && sim.lighting && sim.lighting.headlights > 0);
              const tgt = Math.abs(sim && sim.speedKmh || 0);
              const tgtRpm = engOn && sim.drivetrain ? (sim.drivetrain.rpm || 0) : 0;
              const alpha = 1 - Math.exp(-16 * Math.min(0.05, dt || 0.016));
              spdSmooth += (tgt - spdSmooth) * alpha;
              rpmSmooth += (tgtRpm - rpmSmooth) * alpha;
              const g = sim && sim.drivetrain ? sim.drivetrain.gear : 1;
              const gMode = sim && sim.drivetrain && sim.drivetrain.mode === "manual" ? "M" : "D";
              const gearStr = g === 0 ? "N" : (g < 0 ? "R" : `${gMode}${g}`);
              clusterMat.emissiveIntensity = engOn ? (hlOn ? 2.6 : 2.2) : 0.15;
              accumDt += (dt || 0.016);
              if (accumDt >= 0.045 && (Math.abs(spdSmooth - lastDrawSpd) >= 0.35 || Math.abs(rpmSmooth - lastDrawRpm) >= 40 || gearStr !== lastDrawGear || engOn !== lastDrawEng || hlOn !== lastDrawHl)) {
                accumDt = 0;
                lastDrawSpd = spdSmooth;
                lastDrawRpm = rpmSmooth;
                lastDrawGear = gearStr;
                lastDrawEng = engOn;
                lastDrawHl = hlOn;
                drawEndeavourCluster(spdSmooth, rpmSmooth, gearStr, engOn, hlOn);
              }
            },
          };

          rawScene.traverse((obj) => {
            if (wheelSet.has(obj)) {
              if (!obj.isMesh || !obj.material) return;
              obj.castShadow = false;
              obj.receiveShadow = false;
              if (Array.isArray(obj.material)) obj.material = obj.material.map((m) => handleMat(obj, m, "wheel"));
              else obj.material = handleMat(obj, obj.material, "wheel");
              return;
            }
            const nm = (obj.name || "").toLowerCase();
            if (nm.startsWith("phys_wheel") || nm.includes("lowlod") || nm.includes("slipstream") || nm.includes("neon_") || nm === "overheat" || nm === "overheat_2") {
              obj.visible = false;
              return;
            }
            if (!obj.isMesh || !obj.material) return;
            obj.castShadow = false;
            obj.receiveShadow = false;
            let pName = nm, cur = obj;
            while (cur && cur !== rawScene) {
              const cn = (cur.name || "").toLowerCase();
              if (
                cn.startsWith("headlight") || cn.startsWith("brakelight") || cn.startsWith("taillight") ||
                cn.startsWith("reversinglight") || cn.startsWith("indicator_") || cn === "windscreen" || cn.startsWith("window_")
              ) { pName = cn; break; }
              cur = cur.parent;
            }
            if (nm === "dials" && obj.geometry) {
              if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
              const bb = obj.geometry.boundingBox;
              if (bb && (bb.max.x - bb.min.x) > 0.05) {
                if (obj.geometry.attributes.color) obj.geometry.deleteAttribute("color");
                const posAttr = obj.geometry.attributes.position;
                const uvAttr = obj.geometry.attributes.uv;
                if (posAttr && uvAttr) {
                  const dx = bb.max.x - bb.min.x || 1;
                  const dy = bb.max.y - bb.min.y || 1;
                  for (let vi = 0; vi < posAttr.count; vi++) {
                    const u = (posAttr.getX(vi) - bb.min.x) / dx;
                    const v = (posAttr.getY(vi) - bb.min.y) / dy;
                    uvAttr.setXY(vi, u, v);
                  }
                  uvAttr.needsUpdate = true;
                }
                obj.position.z += 0.005;
                obj.renderOrder = 2;
                obj.material = clusterMat;
                shellMeshes.push(obj);
                return;
              }
            }
            if (Array.isArray(obj.material)) obj.material = obj.material.map((m) => handleMat(obj, m, pName));
            else obj.material = handleMat(obj, obj.material, pName);
            shellMeshes.push(obj);
          });

          const mountWheel = (wNode, idx) => {
            if (!wNode) return;
            const origSignX = wNode.scale.x < 0 ? -1 : 1;
            const wScale = idx < 2 ? 1.030125 : 1.03525;
            if (wNode.parent) wNode.parent.remove(wNode);
            wNode.position.set(0, 0, 0);
            wNode.rotation.set(0, 0, 0);
            wNode.scale.set(origSignX * wScale, wScale, wScale);
            if (idx < 2) corners[idx].spinGroup.position.y = -0.012;
            let minX = 1e9, maxX = -1e9;
            wNode.traverse((o) => {
              if (o.isMesh && o.geometry) {
                if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
                if (o.geometry.boundingBox) {
                  minX = Math.min(minX, o.geometry.boundingBox.min.x);
                  maxX = Math.max(maxX, o.geometry.boundingBox.max.x);
                }
              }
            });
            if (minX < maxX) wNode.position.x = -((minX + maxX) * 0.5) * (origSignX * wScale);
            corners[idx].spinGroup.add(wNode);
          };
          mountWheel(wLF, 0);
          mountWheel(wRF, 1);
          mountWheel(wLR, 2);
          mountWheel(wRR, 3);

          const plateAssets = getIndPlateAssets();
          const fp = new THREE.Mesh(plateAssets.plateGeo, plateAssets.plateMats);
          fp.position.set(-0.0018, 0.007, -2.435);
          fp.rotation.y = Math.PI;
          fp.scale.set(0.66, 0.96, 1);
          rawScene.add(fp);
          const rp = new THREE.Mesh(plateAssets.plateGeo, plateAssets.plateMats);
          rp.position.set(0, 0.3487, 2.388);
          rp.rotation.x = -0.32;
          rp.scale.set(0.64, 0.96, 1);
          rawScene.add(rp);

          // Scorpio Classic (S11) Red & Blue Police Grille LED Strobe Modules adapted to Endeavour grille
          const strobeGroup = new THREE.Group();
          const housingMat = new THREE.MeshStandardMaterial({ color: 0x111418, roughness: 0.45, metalness: 0.35 });
          const redLedMat = new THREE.MeshStandardMaterial({ color: 0x3b0808, emissive: 0xff1111, emissiveIntensity: 0, roughness: 0.2, metalness: 0.1 });
          const blueLedMat = new THREE.MeshStandardMaterial({ color: 0x08193b, emissive: 0x1a75ff, emissiveIntensity: 0, roughness: 0.2, metalness: 0.1 });
          const glowCanvas = document.createElement("canvas");
          glowCanvas.width = 64;
          glowCanvas.height = 64;
          const gCtx = glowCanvas.getContext("2d");
          const grad = gCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
          grad.addColorStop(0, "rgba(255,255,255,0.95)");
          grad.addColorStop(0.35, "rgba(255,255,255,0.45)");
          grad.addColorStop(1, "rgba(255,255,255,0)");
          gCtx.fillStyle = grad;
          gCtx.fillRect(0, 0, 64, 64);
          const glowTex = new THREE.CanvasTexture(glowCanvas);
          const redGlowMat = new THREE.MeshBasicMaterial({ map: glowTex, color: 0xff2222, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
          const blueGlowMat = new THREE.MeshBasicMaterial({ map: glowTex, color: 0x2288ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
          const podGeo = new THREE.BoxGeometry(0.18, 0.042, 0.036);
          const ledGeo = new THREE.BoxGeometry(0.156, 0.028, 0.014);
          const glowGeo = new THREE.PlaneGeometry(0.42, 0.24);
          const makeStrobePod = (xPos, ledMat, glowMat) => {
            const pod = new THREE.Group();
            pod.position.set(xPos, 0.34, -2.32);
            const housing = new THREE.Mesh(podGeo, housingMat);
            const led = new THREE.Mesh(ledGeo, ledMat);
            led.position.z = -0.016;
            const glow = new THREE.Mesh(glowGeo, glowMat);
            glow.position.z = -0.028;
            glow.rotation.y = Math.PI;
            pod.add(housing, led, glow);
            strobeGroup.add(pod);
          };
          makeStrobePod(-0.22, redLedMat, redGlowMat);
          makeStrobePod(0.22, blueLedMat, blueGlowMat);
          const strobeLight = new THREE.PointLight(0xff1a1a, 0, 8.5, 1.8);
          strobeLight.position.set(0, 0.34, -2.52);
          strobeGroup.add(strobeLight);
          bodyTiltGroup.add(strobeGroup);
          parts.custom.policeStrobe = {
            redMat: redLedMat,
            blueMat: blueLedMat,
            redGlow: redGlowMat,
            blueGlow: blueGlowMat,
            pointLight: strobeLight,
          };

          const sw = findExact("steeringwheel");
          if (sw && sw.parent) {
            const sParent = sw.parent;
            const swTilt = new THREE.Group();
            swTilt.position.set(-0.4245, 0.4675, -0.517);
            swTilt.rotation.x = -0.3332;
            const swSpin = new THREE.Group();
            swTilt.add(swSpin);
            sParent.add(swTilt);
            swSpin.attach(sw);
            parts.steeringWheel = swSpin;
            parts.steeringAxis = "z";
            parts.steeringDir = 1;
          }

          // Strip old factory alloy meshes immediately so they can never render, then install chrome alloys before revealing carRoot
          for (const wn of [wLF, wRF, wLR, wRR]) {
            if (!wn) continue;
            const oldMeshes = [];
            wn.traverse((o) => { if (o.isMesh) oldMeshes.push(o); });
            for (const om of oldMeshes) { if (om.parent) om.parent.remove(om); }
          }

          const installChromeAlloys = () => new Promise((resAlloy) => {
            const applyAlloyGltf = (alloyGltf) => {
              if (buildGen !== _buildGeneration) { resAlloy(); return; }
                // High-contrast neutral studio chrome equirectangular envMap (silver-grey & white bands, zero colour cast)
                const cEnvCan = document.createElement("canvas");
                cEnvCan.width = 256;
                cEnvCan.height = 128;
                const ce = cEnvCan.getContext("2d");
                const skyG = ce.createLinearGradient(0, 0, 0, 66);
                skyG.addColorStop(0, "#5c6470");
                skyG.addColorStop(0.35, "#8c96a2");
                skyG.addColorStop(0.72, "#dde3ea");
                skyG.addColorStop(1, "#ffffff");
                ce.fillStyle = skyG;
                ce.fillRect(0, 0, 256, 66);
                // Crisp studio overhead softbox bands for mirror-chrome spoke highlights
                ce.fillStyle = "#ffffff";
                ce.fillRect(18, 12, 64, 16);
                ce.fillRect(142, 10, 78, 18);
                ce.fillStyle = "#363c46";
                ce.fillRect(96, 18, 34, 14);
                const gndG = ce.createLinearGradient(0, 66, 0, 128);
                gndG.addColorStop(0, "#464d57");
                gndG.addColorStop(0.35, "#343a42");
                gndG.addColorStop(1, "#2a2f36");
                ce.fillStyle = gndG;
                ce.fillRect(0, 66, 256, 62);
                const chromeEnvTex = new THREE.CanvasTexture(cEnvCan);
                chromeEnvTex.mapping = THREE.EquirectangularReflectionMapping;
                chromeEnvTex.colorSpace = THREE.SRGBColorSpace;

                const chromeAlloyMat = new THREE.MeshPhysicalMaterial({
                  color: 0xd4dbe3,
                  metalness: 0.96,
                  roughness: 0.09,
                  clearcoat: 0.85,
                  clearcoatRoughness: 0.05,
                  envMap: chromeEnvTex,
                  envMapIntensity: 1.5,
                  side: THREE.DoubleSide,
                });
                const innerBarrelMat = new THREE.MeshStandardMaterial({
                  color: 0x323842,
                  metalness: 0.85,
                  roughness: 0.25,
                  envMap: chromeEnvTex,
                  envMapIntensity: 1.0,
                  side: THREE.DoubleSide,
                });

                const alloyTemplate = new THREE.Group();
                const tmpBox = new THREE.Box3();
                const tmpSize = new THREE.Vector3();
                const alloyMeshes = [];
                alloyGltf.scene.traverse((o) => {
                  if (o.isMesh && o.geometry) alloyMeshes.push(o);
                });
                for (let mi = 0; mi < alloyMeshes.length; mi++) {
                  const m = alloyMeshes[mi];
                  m.geometry.computeBoundingBox();
                  tmpBox.copy(m.geometry.boundingBox);
                  tmpBox.getSize(tmpSize);
                  const maxDim = Math.max(tmpSize.y, tmpSize.z);
                  const cloneM = m.clone();
                  cloneM.castShadow = false;
                  cloneM.receiveShadow = false;
                  if (maxDim > 0.90) {
                    // Matched low-profile Michelin tyre from endeavor.glb (thinner, sportier sidewall)
                    if (cloneM.material && cloneM.material.clone) {
                      const tm = cloneM.material.clone();
                      tm.color.setHex(0xe2e6ec);
                      tm.metalness = 0.03;
                      tm.roughness = 0.78;
                      if (envTex) { tm.envMap = envTex; tm.envMapIntensity = 0.35; }
                      tm.side = THREE.DoubleSide;
                      cloneM.material = tm;
                    }
                  } else if (mi === 0) {
                    // Drilled brake disc
                    if (cloneM.material && cloneM.material.clone) {
                      const bm = cloneM.material.clone();
                      bm.metalness = 0.75;
                      bm.roughness = 0.28;
                      bm.envMap = chromeEnvTex;
                      bm.envMapIntensity = 1.15;
                      bm.side = THREE.DoubleSide;
                      cloneM.material = bm;
                    }
                  } else if (mi === 2) {
                    // Inner wheel barrel behind spokes (preserves wheel depth & spoke openings)
                    cloneM.material = innerBarrelMat;
                  } else {
                    // Uniform polished silver chrome across ALL visible spokes, curved edges, rim lip & centre cap
                    cloneM.material = chromeAlloyMat;
                  }
                  alloyTemplate.add(cloneM);
                }
                // Match exact original Endeavour outer tyre diameter (1.0168 * 0.7777 = 0.7908m) and width (0.4383 * 0.66 = 0.289m)
                alloyTemplate.scale.set(0.66, 0.7777, 0.7777);
                alloyTemplate.position.set(0, 0, 0);

                for (const wn of [wLF, wRF, wLR, wRR]) {
                  if (!wn) continue;
                  wn.add(alloyTemplate.clone(true));
                }
                resAlloy();
            };
            if (ApexSim._cachedEndeavourAlloyGltf) {
              applyAlloyGltf(ApexSim._cachedEndeavourAlloyGltf);
              return;
            }
            loader.load(
              "assets/vehicles/endeavour_chrome_alloy.glb",
              (alloyGltf) => {
                ApexSim._cachedEndeavourAlloyGltf = alloyGltf;
                applyAlloyGltf(alloyGltf);
              },
              undefined,
              (err) => {
                console.warn("Endeavour chrome alloy load fallback:", err);
                resAlloy();
              }
            );
          });

          installChromeAlloys().then(() => {
            setModelLoadStatus(null);
            if (buildGen !== _buildGeneration) { resolve(parts); return; }
            carRoot.visible = true;
            if (typeof onReady === "function") onReady(parts);
            resolve(parts);
          });
        },
        (err) => {
          setModelLoadStatus("Failed to load Ford Endeavour 3D model — please refresh", 100);
          console.error("Failed to load ford_endeavour.glb:", err);
          reject(err);
        }
      );
    });
    return parts;
  }

  function buildFortunerLegenderModel(carRoot, spec, assets, onReady) {
    const buildGen = _buildGeneration;
    const L = spec.chassis.wheelbase;
    const wf = spec.chassis.frontWeightBias;
    const a = L * (1 - wf);
    const b = L * wf;
    const cgH = spec.chassis.cgHeight;
    const len = spec.style.length;

    const bodyTiltGroup = new THREE.Group();
    bodyTiltGroup.position.set(0, 0.223, 0.120);
    carRoot.add(bodyTiltGroup);

    const corners = [0, 1, 2, 3].map(() => ({
      hubGroup: new THREE.Group(),
      knuckleYaw: new THREE.Group(),
      knuckleCamber: new THREE.Group(),
      spinGroup: new THREE.Group(),
      rotorMat: new THREE.MeshStandardMaterial({ color: 0x565e69 }),
    }));
    const tf = spec.chassis.trackFront * 0.5;
    const tr = spec.chassis.trackRear * 0.5;
    const cornerPos = [
      { x: -tf, y: spec.tires.front.radiusM - cgH, z: -b },
      { x: tf, y: spec.tires.front.radiusM - cgH, z: -b },
      { x: -tr, y: spec.tires.rear.radiusM - cgH, z: a },
      { x: tr, y: spec.tires.rear.radiusM - cgH, z: a },
    ];
    for (let i = 0; i < 4; i++) {
      corners[i].hubGroup.position.set(cornerPos[i].x, cornerPos[i].y, cornerPos[i].z);
      corners[i].hubGroup.add(corners[i].knuckleYaw);
      corners[i].knuckleYaw.add(corners[i].knuckleCamber);
      corners[i].knuckleCamber.add(corners[i].spinGroup);
      carRoot.add(corners[i].hubGroup);
    }

    const attachments = createAttachmentGroup(cgH);
    carRoot.add(attachments.group);

    const shadowProxyGrp = new THREE.Group();
    const shadowProxyMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    const proxyHull = new THREE.Mesh(new THREE.BoxGeometry(1.50, 0.58, len * 0.84), shadowProxyMat);
    proxyHull.position.set(0, 0.76 - cgH, 0.04);
    proxyHull.castShadow = true;
    const proxyCabin = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.52, len * 0.48), shadowProxyMat);
    proxyCabin.position.set(0, 1.38 - cgH, 0.36);
    proxyCabin.castShadow = true;
    shadowProxyGrp.add(proxyHull, proxyCabin);
    carRoot.add(shadowProxyGrp);

    const aoShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.40, len + 0.55),
      new THREE.MeshBasicMaterial({ map: assets && assets.aoBlobTex ? assets.aoBlobTex : null, transparent: true, opacity: 0.78, depthWrite: false })
    );
    aoShadow.rotation.x = -Math.PI / 2;
    aoShadow.position.set(0, 0.025 - cgH, 0.04);
    aoShadow.visible = false;
    carRoot.add(aoShadow);

    const mechFrameGroup = new THREE.Group();
    mechFrameGroup.visible = false;
    carRoot.add(mechFrameGroup);

    const wireOverlay = new THREE.Group();
    wireOverlay.visible = false;
    carRoot.add(wireOverlay);

    const shellMeshes = [], glassMeshes = [], interiorMeshes = [];
    const headMats = [], drlMats = [], brakeMats = [], tailMats = [], revMats = [], indLeftMats = [], indRightMats = [];

    const useFortDisplays = !!(ApexSim.FortunerDisplays && ApexSim.FortunerDisplays.createClusterCanvas);
    const cluster = useFortDisplays ? ApexSim.FortunerDisplays.createClusterCanvas() : null;
    const infotainment = useFortDisplays ? ApexSim.FortunerDisplays.createInfotainmentCanvas() : null;

    let _readyPromise = null;
    const parts = {
      bodyTiltGroup,
      corners,
      baseWheelRadius: spec.tires.front.radiusM,
      specWidthMm: Math.round((spec.tires.front.widthM || 0.258) * 1000),
      shellMeshes,
      glassMeshes,
      interiorMeshes,
      shadowProxyGrp,
      aoShadow,
      mechFrameGroup,
      wireOverlay,
      attachments,
      headLightMat: headMats,
      drlMat: drlMats,
      brakeLightMat: brakeMats,
      tailLightMat: tailMats,
      reverseLightMat: revMats,
      indLeftMat: indLeftMats,
      indRightMat: indRightMats,
      steeringWheel: null,
      steeringAxis: "z",
      steeringDir: -1,
      gearStickGroup: new THREE.Group(),
      cluster,
      infotainment,
      clusterPlane: null,
      infoPlane: null,
      bodyPaintMat: null,
      skipSetupWheelScale: true,
      lockWheelConfig: true,
      readyPromise: () => _readyPromise,
      custom: {},
    };

    const loader = new THREE.GLTFLoader();
    setModelLoadStatus("Loading Fortuner Legender 3D model: 0%", 2);
    const loadGlbPromise = (url, label, bytes) => new Promise((res, rej) => {
      loadGlbResilient(loader, url, label, bytes, res, rej);
    });
    _readyPromise = Promise.all([
      loadGlbPromise("assets/vehicles/fortuner_legender.glb", "Fortuner Legender", 28160056),
      loadGlbPromise("assets/vehicles/toyota_fortuner_2021.glb", "Fortuner Interior", 42570000),
    ]).then(([gltf, fortGltf]) => {
      setModelLoadStatus(null);
      if (buildGen !== _buildGeneration) return parts;
      const rawScene = gltf.scene;
      bodyTiltGroup.add(rawScene);
      carRoot.updateMatrixWorld(true);

      const findExact = (name) => {
        let found = null;
        rawScene.traverse((o) => {
          if (!found && (o.name || "").toLowerCase() === name.toLowerCase()) found = o;
        });
        return found;
      };

      const wLF = findExact("wheel_lf_wheel");
      const wRF = findExact("wheel_rf_wheel");
      const wLR = findExact("wheel_lr_wheel");
      const wRR = findExact("wheel_rr_wheel");
      const wheelSet = new Set();
      for (const wn of [wLF, wRF, wLR, wRR]) {
        if (wn) wn.traverse((o) => wheelSet.add(o));
      }

      const envTex = assets && assets.envTex ? assets.envTex : null;
      const bodyPaintMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(spec.color || "#121419"),
        metalness: 0.56,
        roughness: 0.16,
        clearcoat: 1.0,
        clearcoatRoughness: 0.045,
        envMap: envTex,
        envMapIntensity: 1.48,
        side: THREE.DoubleSide,
      });
      bodyPaintMat.userData = { scorpioS11DeepGlossBlack: true };
      const glassExtMat = new THREE.MeshPhysicalMaterial({
        color: 0x0e1722, metalness: 0.04, roughness: 0.08,
        transparent: true, opacity: 0.36, depthWrite: false,
        polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
        envMap: envTex, envMapIntensity: 0.75, side: THREE.FrontSide,
      });
      const glassFrontMat = new THREE.MeshPhysicalMaterial({
        color: 0x162230, metalness: 0.04, roughness: 0.08,
        transparent: true, opacity: 0.22, depthWrite: false,
        polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
        envMap: envTex, envMapIntensity: 0.60, side: THREE.FrontSide,
      });
      const makeLightClone = (origMat, hex, baseHex) => {
        const cm = origMat.clone();
        cm.vertexColors = false;
        if (cm.map) cm.emissiveMap = cm.map;
        if (baseHex !== undefined) cm.color.setHex(baseHex);
        cm.emissive = new THREE.Color(hex);
        cm.emissiveIntensity = 0;
        cm.roughness = 0.18;
        cm.metalness = 0.20;
        cm.side = THREE.DoubleSide;
        return cm;
      };

      const hideMat = new THREE.MeshBasicMaterial({ visible: false });
      const interiorMatFallback = new THREE.MeshStandardMaterial({
        color: 0x1a1e26, metalness: 0.08, roughness: 0.72, envMap: envTex, envMapIntensity: 0.35, side: THREE.DoubleSide,
      });
      const handleMat = (obj, m, pName) => {
        const mName = (m.name || "").toLowerCase();
        if (mName === "vehicle_paint1") return bodyPaintMat;
        if (mName === "vehicle_licenseplate" || mName === "vehicle_dash_emissive") return hideMat;
        if (mName === "vehicle_interior2") {
          if (m.map) {
            m.vertexColors = false;
            if (envTex) { m.envMap = envTex; m.envMapIntensity = 0.35; }
            m.roughness = Math.max(m.roughness || 0.65, 0.55);
            m.metalness = Math.min(m.metalness || 0.1, 0.15);
            m.side = THREE.DoubleSide;
            m.needsUpdate = true;
            return m;
          }
          return interiorMatFallback;
        }
        if (mName === "vehicle_vehglass" || mName === "vehicle_vehglass_inner") {
          // Deduplicate overlapping passenger-side front window glass (door_pside_f[9] vs [10])
          if (pName === "door_pside_f" && obj.geometry) {
            if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
            const gb = obj.geometry.boundingBox;
            if (gb && gb.min.x > 0.608 && gb.max.z < 0.125) return hideMat;
          }
          const isWin = !isNonWindowGlassTarget(obj, pName, obj.name) && (pName.startsWith("windscreen") || pName.startsWith("window_") || pName.startsWith("door_") || pName === "boot" || pName === "tailgate");
          const g = isWin ? glassFrontMat : glassExtMat;
          obj.renderOrder = 4;
          glassMeshes.push(obj);
          return g;
        }
        if (mName === "vehicle_lightsemissive") {
          if (pName.startsWith("headlight")) { const lm = makeLightClone(m, 0xfff4d6); headMats.push(lm); return lm; }
          if (pName.startsWith("brakelight")) { const lm = makeLightClone(m, 0xe60000, 0x990c12); brakeMats.push(lm); return lm; }
          if (pName.startsWith("taillight")) { const lm = makeLightClone(m, 0xe60000, 0x990c12); tailMats.push(lm); brakeMats.push(lm); return lm; }
          if (pName.startsWith("reversinglight")) { const lm = makeLightClone(m, 0xffffff, 0xcbd5e1); revMats.push(lm); return lm; }
          if (pName.startsWith("indicator_l")) { const lm = makeLightClone(m, 0xff9800, 0xb45309); indLeftMats.push(lm); return lm; }
          if (pName.startsWith("indicator_r")) { const lm = makeLightClone(m, 0xff9800, 0xb45309); indRightMats.push(lm); return lm; }
        }
        if (!m.map) {
          if (mName === "vehicle_detail2") {
            return new THREE.MeshPhysicalMaterial({
              color: 0x111419, metalness: 0.45, roughness: 0.18, clearcoat: 0.90, clearcoatRoughness: 0.06,
              envMap: envTex, envMapIntensity: 1.35, side: THREE.DoubleSide,
            });
          }
          if (mName === "vehicle_mesh") { m.color.setHex(0x1a1e26); m.metalness = 0.35; m.roughness = 0.55; }
        }
        if (m.roughness !== undefined) {
          m.vertexColors = false;
          if (envTex) { m.envMap = envTex; m.envMapIntensity = 1.05; }
          m.side = THREE.DoubleSide;
          m.needsUpdate = true;
        }
        return m;
      };

      const interiorMats = [];
      parts.bodyPaintMat = bodyPaintMat;
      parts.custom = {
        paintMat: bodyPaintMat,
        stealthMat: bodyPaintMat,
        clearGlassMat: glassFrontMat,
        glassMats: [glassFrontMat],
        envReflectiveMats: [bodyPaintMat, glassExtMat, glassFrontMat],
        interiorMats,
      };

      rawScene.traverse((obj) => {
        if (wheelSet.has(obj)) {
          if (!obj.isMesh || !obj.material) return;
          obj.castShadow = false;
          obj.receiveShadow = false;
          if (Array.isArray(obj.material)) obj.material = obj.material.map((m) => handleMat(obj, m, "wheel"));
          else obj.material = handleMat(obj, obj.material, "wheel");
          return;
        }
        const nm = (obj.name || "").toLowerCase();
        if (
          nm.startsWith("phys_wheel") || nm.includes("lowlod") || nm.includes("slipstream") ||
          nm.includes("neon_") || nm === "overheat" || nm === "overheat_2" ||
          nm === "dials" || nm === "steeringwheel" ||
          nm === "extra_1" || nm === "extra_2" || nm === "extra_3"
        ) {
          obj.visible = false;
          return;
        }
        // Hide any Legender cluster sub-mesh inside the dials opening (e.g., mic_p cluster ring/backlight)
        if (obj.isMesh && obj.geometry) {
          let isMicP = nm.startsWith("mic_p") || nm.includes("dials");
          if (!isMicP) {
            for (let anc = obj.parent; anc && anc !== rawScene; anc = anc.parent) {
              if ((anc.name || "").toLowerCase() === "mic_p") { isMicP = true; break; }
            }
          }
          if (isMicP) {
            if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
            const gb = obj.geometry.boundingBox;
            if (gb) {
              const gc = gb.getCenter(new THREE.Vector3());
              const gs = gb.getSize(new THREE.Vector3());
              if (gc.x >= -0.50 && gc.x <= -0.20 && gc.y >= 0.40 && gc.y <= 0.52 && gc.z >= -0.90 && gc.z <= -0.82 && gs.x < 0.35 && gs.y < 0.16) {
                obj.visible = false;
                return;
              }
            }
          }
        }
        if (!obj.isMesh || !obj.material) return;
        obj.castShadow = false;
        obj.receiveShadow = false;
        let pName = nm, cur = obj;
        while (cur && cur !== rawScene) {
          const cn = (cur.name || "").toLowerCase();
          if (
            cn.startsWith("headlight") || cn.startsWith("brakelight") || cn.startsWith("taillight") ||
            cn.startsWith("reversinglight") || cn.startsWith("indicator_") || cn === "windscreen" ||
            cn.startsWith("window_") || cn.startsWith("door_")
          ) { pName = cn; break; }
          cur = cur.parent;
        }
        if (Array.isArray(obj.material)) obj.material = obj.material.map((m) => handleMat(obj, m, pName));
        else obj.material = handleMat(obj, obj.material, pName);
        shellMeshes.push(obj);
      });

      const mountWheel = (wNode, idx) => {
        if (!wNode) return;
        const origSignX = wNode.scale.x < 0 ? -1 : 1;
        const wScale = 1.000;
        if (wNode.parent) wNode.parent.remove(wNode);
        wNode.position.set(0, 0, 0);
        wNode.rotation.set(0, 0, 0);
        wNode.scale.set(origSignX * wScale, wScale, wScale);
        corners[idx].spinGroup.position.y = 0.098;
        let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9, minZ = 1e9, maxZ = -1e9;
        wNode.traverse((o) => {
          if (o.isMesh && o.geometry) {
            if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
            const bb = o.geometry.boundingBox;
            if (bb) {
              minX = Math.min(minX, bb.min.x); maxX = Math.max(maxX, bb.max.x);
              minY = Math.min(minY, bb.min.y); maxY = Math.max(maxY, bb.max.y);
              minZ = Math.min(minZ, bb.min.z); maxZ = Math.max(maxZ, bb.max.z);
            }
          }
        });
        if (minX < maxX) {
          wNode.position.set(
            -((minX + maxX) * 0.5) * (origSignX * wScale),
            -((minY + maxY) * 0.5) * wScale,
            -((minZ + maxZ) * 0.5) * wScale
          );
        }
        corners[idx].spinGroup.add(wNode);
      };
      mountWheel(wLF, 0);
      mountWheel(wRF, 1);
      mountWheel(wLR, 2);
      mountWheel(wRR, 3);

      const plateAssets = getIndPlateAssets();
      const fp = new THREE.Mesh(plateAssets.plateGeo, plateAssets.plateMats);
      fp.position.set(0.0063, -0.1874, -2.592);
      fp.rotation.y = Math.PI;
      fp.scale.set(0.64, 0.84, 1);
      rawScene.add(fp);
      const rp = new THREE.Mesh(plateAssets.plateGeo, plateAssets.plateMats);
      rp.position.set(-0.001, 0.3129, 2.389);
      rp.scale.set(0.64, 0.96, 1);
      rawScene.add(rp);

      // Mount ONLY the working Fortuner 2021 instrument cluster & steering wheel inside Legender cockpit
      const fScene = fortGltf.scene;
      fScene.updateMatrixWorld(true);
      const fWLF = fScene.getObjectByName("WHEEL_LF");
      const fWLR = fScene.getObjectByName("WHEEL_LR");
      const fpLF = new THREE.Vector3(), fpLR = new THREE.Vector3();
      if (fWLF) fWLF.getWorldPosition(fpLF);
      if (fWLR) fWLR.getWorldPosition(fpLR);
      let fRotY = 0;
      if (fWLF && fWLR) fRotY = Math.PI - Math.atan2(fpLF.x - fpLR.x, fpLF.z - fpLR.z);

      const fRotWrap = new THREE.Group();
      fRotWrap.rotation.y = fRotY;
      fRotWrap.add(fScene);
      fRotWrap.updateMatrixWorld(true);
      const fBoxRaw = new THREE.Box3().setFromObject(fRotWrap);
      const fSizeRaw = new THREE.Vector3();
      fBoxRaw.getSize(fSizeRaw);
      const fScale = 1.8422 / Math.max(0.1, fSizeRaw.y);
      fRotWrap.scale.setScalar(fScale);
      fRotWrap.updateMatrixWorld(true);

      // Replace Legender steeringwheel with complete original Fortuner STEER_HR (hub, logo, spokes, buttons)
      const legSteer = findExact("steeringwheel");
      const legSteerBox = new THREE.Box3();
      if (legSteer) {
        const prevSteerVis = legSteer.visible;
        legSteer.visible = true;
        rawScene.updateMatrixWorld(true);
        legSteerBox.setFromObject(legSteer);
        legSteer.visible = prevSteerVis;
      } else {
        legSteerBox.set(new THREE.Vector3(-0.511, 0.270, -0.658), new THREE.Vector3(-0.197, 0.604, -0.515));
      }
      const fortSteer = fScene.getObjectByName("STEER_HR");
      if (fortSteer) {
        const fortChromeMat = new THREE.MeshStandardMaterial({
          color: 0xe2e8f0, metalness: 0.78, roughness: 0.18, envMap: envTex, envMapIntensity: 1.45, side: THREE.DoubleSide,
        });
        const fortTrimDarkMat = new THREE.MeshStandardMaterial({
          color: 0x1e242e, metalness: 0.25, roughness: 0.48, envMap: envTex, envMapIntensity: 0.85, side: THREE.FrontSide,
        });
        const colMeshes = [];
        fortSteer.traverse((sub) => {
          if (sub.isMesh) {
            if ((sub.name || "").toLowerCase().includes("steering_column")) {
              colMeshes.push(sub);
              return;
            }
            sub.castShadow = false;
            sub.receiveShadow = false;
            const fm = sub.material;
            if (fm) {
              const fmName = (fm.name || "").toLowerCase();
              if (fmName === "chrome" || fmName === "chrome_only" || fmName === "chrome_int") {
                sub.material = fortChromeMat;
              } else if (fmName === "black" || fmName === "black_matt" || fmName === "material_4" || fmName === "material_28") {
                sub.material = fortTrimDarkMat;
              } else {
                fm.side = THREE.FrontSide;
                if (fm.color && fm.color.r < 0.04 && fm.color.g < 0.04 && fm.color.b < 0.04) {
                  fm.color.setHex(0x232934);
                }
                if (envTex && fm.metalness > 0.25) {
                  fm.envMap = envTex;
                  fm.envMapIntensity = 1.0;
                }
              }
            }
            interiorMeshes.push(sub);
          }
        });
        for (const cm of colMeshes) {
          if (cm.parent) cm.parent.remove(cm);
        }
        fortSteer.updateMatrixWorld(true);
        const fSteerBox = new THREE.Box3().setFromObject(fortSteer);
        const fSteerCenterW = fSteerBox.getCenter(new THREE.Vector3());
        const fSteerSize = fSteerBox.getSize(new THREE.Vector3());
        const lSteerCenterW = legSteerBox.getCenter(new THREE.Vector3());
        const lSteerSize = legSteerBox.getSize(new THREE.Vector3());
        const steerFitScale = Math.min(
          lSteerSize.x / Math.max(0.05, fSteerSize.x),
          lSteerSize.y / Math.max(0.05, fSteerSize.y)
        );
        const sQuatW = fortSteer.getWorldQuaternion(new THREE.Quaternion());
        const rawQuatW = rawScene.getWorldQuaternion(new THREE.Quaternion());
        const steerPivot = new THREE.Group();
        rawScene.updateMatrixWorld(true);
        steerPivot.position.copy(rawScene.worldToLocal(lSteerCenterW.clone()));
        steerPivot.quaternion.copy(rawQuatW.clone().invert().multiply(sQuatW));
        rawScene.add(steerPivot);
        steerPivot.updateMatrixWorld(true);
        const steerHolder = new THREE.Group();
        steerHolder.scale.setScalar(steerFitScale);
        steerPivot.add(steerHolder);
        steerHolder.updateMatrixWorld(true);
        steerHolder.attach(fortSteer);
        const fSteerCenterLocal = steerHolder.worldToLocal(fSteerCenterW.clone());
        fortSteer.position.sub(fSteerCenterLocal);
        steerHolder.rotation.z = Math.PI;
        parts.steeringWheel = steerPivot;
        parts.steeringAxis = "z";
        parts.steeringDir = -1;
      }

      let midPlane = null;
      if (useFortDisplays) {
        const midNrm = new THREE.Vector3(-0.0383, 0.3513, -0.9312).normalize();
        const midMat = new THREE.MeshStandardMaterial({
          map: cluster.tex, emissive: 0xffffff, emissiveMap: cluster.tex, emissiveIntensity: 0.95, roughness: 0.16, metalness: 0.04,
        });
        midPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.048, 0.080), midMat);
        midPlane.position.set(-0.3674, 1.1892, 0.4917).addScaledVector(midNrm, 0.004);
        midPlane.up.set(0, 1, 0);
        midPlane.lookAt(midPlane.position.clone().add(midNrm));
        midPlane.visible = false;
        fScene.add(midPlane);
        parts.clusterPlane = midPlane;
        parts.custom.isFortunerDisplay = true;
        parts.custom.clusterMat = midMat;
      }

      // Isolate ONLY the exact red-outlined Fortuner cluster assembly (bezel, dials, all original needles, MID)
      // inside fRotWrap without detaching nodes so original transforms, pivots, and materials stay 100% intact.
      fRotWrap.updateMatrixWorld(true);
      const midRefPos = midPlane
        ? midPlane.getWorldPosition(new THREE.Vector3())
        : new THREE.Vector3(-0.3674, 1.1892, 0.4917).applyMatrix4(fScene.matrixWorld);

      const fortClusterChromeMat = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0, metalness: 0.78, roughness: 0.18, envMap: envTex, envMapIntensity: 1.45, side: THREE.FrontSide,
      });
      const fortClusterDarkMat = new THREE.MeshStandardMaterial({
        color: 0x1e242e, metalness: 0.25, roughness: 0.48, envMap: envTex, envMapIntensity: 0.85, side: THREE.FrontSide,
      });

      const clusterBox = new THREE.Box3();
      const tmpB = new THREE.Box3(), tmpC = new THREE.Vector3(), tmpS = new THREE.Vector3();
      fScene.traverse((obj) => {
        if (!obj.isMesh || !obj.material) return;
        if (obj === midPlane) return;
        let isNeedle = false;
        for (let anc = obj; anc; anc = anc.parent) {
          const an = anc.name || "";
          if (an === "ARROW_RPM" || an === "ARROW_SPEED" || an === "ARROW_FUEL" || an === "Object283") {
            isNeedle = true;
            break;
          }
        }
        tmpB.setFromObject(obj);
        tmpB.getCenter(tmpC);
        tmpB.getSize(tmpS);
        const inCluster =
          Math.abs(tmpC.x - midRefPos.x) <= 0.165 &&
          Math.abs(tmpC.y - midRefPos.y) <= 0.085 &&
          Math.abs(tmpC.z - midRefPos.z) <= 0.075 &&
          tmpS.x < 0.36 && tmpS.y < 0.22;
        if (!inCluster && !isNeedle) {
          obj.visible = false;
          return;
        }
        obj.castShadow = false;
        obj.receiveShadow = false;
        const mName = (obj.material.name || "").toLowerCase();
        if (mName === "chrome" || mName === "chrome_only" || mName === "chrome_int") {
          obj.material = fortClusterChromeMat;
        } else if (mName === "black" || mName === "black_matt" || mName === "material_4" || mName === "material_28") {
          obj.material = fortClusterDarkMat;
        } else {
          obj.material.side = THREE.FrontSide;
          if (envTex && obj.material.metalness > 0.25) {
            obj.material.envMap = envTex;
            obj.material.envMapIntensity = 1.0;
          }
        }
        interiorMeshes.push(obj);
        clusterBox.expandByObject(obj);
      });
      if (midPlane) clusterBox.expandByObject(midPlane);

      const dialsNode = findExact("dials");
      const dBox = new THREE.Box3();
      if (dialsNode) {
        const prevVis = dialsNode.visible;
        dialsNode.visible = true;
        rawScene.updateMatrixWorld(true);
        dBox.setFromObject(dialsNode);
        dialsNode.visible = prevVis;
      } else {
        dBox.set(new THREE.Vector3(-0.493, 0.416, -0.879), new THREE.Vector3(-0.206, 0.509, -0.827));
      }
      const dCenterW = dBox.getCenter(new THREE.Vector3());
      const dSize = dBox.getSize(new THREE.Vector3());

      // Anchor directly on midRefPos (exact center between Fortuner dials) and scale to fill Legender binnacle
      const fitScale = (dSize.x / 0.275) * 1.02;

      const clusterPivot = new THREE.Group();
      rawScene.updateMatrixWorld(true);
      clusterPivot.position.copy(rawScene.worldToLocal(dCenterW.clone()));
      clusterPivot.position.y += 0.002;
      clusterPivot.position.z += 0.012;
      clusterPivot.scale.setScalar(fitScale);
      fRotWrap.position.copy(midRefPos).multiplyScalar(-1);
      clusterPivot.add(fRotWrap);
      rawScene.add(clusterPivot);
      carRoot.updateMatrixWorld(true);

      const makeFortunerNeedlePivot = (arrowName) => {
        const arrow = fScene.getObjectByName(arrowName);
        if (!arrow || !arrow.parent) return null;
        const nParent = arrow.parent;
        nParent.updateMatrixWorld(true);
        const aPosW = arrow.getWorldPosition(new THREE.Vector3());
        const carQuatW = carRoot.getWorldQuaternion(new THREE.Quaternion());
        const pQuatW = nParent.getWorldQuaternion(new THREE.Quaternion());
        const nWorld = new THREE.Vector3(0, 0.3513, 0.9312).normalize().applyQuaternion(carQuatW);
        const nLocal = nWorld.clone().applyQuaternion(pQuatW.clone().invert()).normalize();
        const piv = new THREE.Group();
        piv.position.copy(nParent.worldToLocal(aPosW.clone()));
        piv.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), nLocal);
        nParent.add(piv);
        piv.attach(arrow);
        return piv;
      };
      const fortunerRpmPivot = makeFortunerNeedlePivot("ARROW_RPM");
      const fortunerSpeedPivot = makeFortunerNeedlePivot("ARROW_SPEED");
      if (fortunerRpmPivot || fortunerSpeedPivot) {
        parts.custom.fortunerNeedles = { rpmPivot: fortunerRpmPivot, speedPivot: fortunerSpeedPivot, rpmSmooth: 0, spdSmooth: 0 };
      }

      if (typeof onReady === "function") onReady(parts);
      return parts;
    }).catch((err) => {
      setModelLoadStatus("Failed to load Fortuner Legender 3D model — please refresh", 100);
      console.error("Failed to load fortuner_legender:", err);
      throw err;
    });
    return parts;
  }

  /**
   * Safely batches static meshes sharing identical material references into one indexed Mesh per material.
   * Preserves exact world-relative transforms, normals, UVs, and material assignments while reducing draw calls.
   */
  function mergeMeshesByMaterial(meshList, targetParent, outArr) {
    if (!meshList || !meshList.length || !targetParent) return;
    targetParent.updateMatrixWorld(true);
    const parentInv = new THREE.Matrix4().copy(targetParent.matrixWorld).invert();
    const groups = new Map();
    for (let i = 0; i < meshList.length; i++) {
      const m = meshList[i];
      if (!m || !m.isMesh || !m.geometry || !m.material || Array.isArray(m.material)) continue;
      if (m.material.visible === false) continue;
      if (m.children && m.children.length > 0) { if (outArr) outArr.push(m); continue; }
      let arr = groups.get(m.material);
      if (!arr) { arr = []; groups.set(m.material, arr); }
      arr.push(m);
    }
    const relMat = new THREE.Matrix4();
    const normMat = new THREE.Matrix3();
    const tmpPos = new THREE.Vector3();
    const tmpNorm = new THREE.Vector3();
    groups.forEach((list, mat) => {
      if (list.length < 2) {
        if (outArr) outArr.push(list[0]);
        return;
      }
      let totalVerts = 0;
      let totalIdx = 0;
      for (let i = 0; i < list.length; i++) {
        const g = list[i].geometry;
        const p = g.attributes && g.attributes.position;
        if (!p || !p.count) continue;
        totalVerts += p.count;
        totalIdx += g.index ? g.index.count : p.count;
      }
      if (!totalVerts || !totalIdx) return;
      const posArr = new Float32Array(totalVerts * 3);
      const normArr = new Float32Array(totalVerts * 3);
      const uvArr = new Float32Array(totalVerts * 2);
      const idxArr = totalVerts > 65535 ? new Uint32Array(totalIdx) : new Uint16Array(totalIdx);
      let vOff = 0, iOff = 0;
      for (let i = 0; i < list.length; i++) {
        const m = list[i];
        const g = m.geometry;
        const p = g.attributes && g.attributes.position;
        if (!p || !p.count) continue;
        if (!g.attributes.normal) g.computeVertexNormals();
        const n = g.attributes.normal;
        const uv = g.attributes.uv;
        m.updateMatrixWorld(true);
        relMat.multiplyMatrices(parentInv, m.matrixWorld);
        normMat.getNormalMatrix(relMat);
        for (let v = 0; v < p.count; v++) {
          tmpPos.fromBufferAttribute(p, v).applyMatrix4(relMat);
          const vo = (vOff + v) * 3;
          posArr[vo] = tmpPos.x; posArr[vo + 1] = tmpPos.y; posArr[vo + 2] = tmpPos.z;
          if (n) {
            tmpNorm.fromBufferAttribute(n, v).applyMatrix3(normMat).normalize();
            normArr[vo] = tmpNorm.x; normArr[vo + 1] = tmpNorm.y; normArr[vo + 2] = tmpNorm.z;
          }
          if (uv) {
            const uo = (vOff + v) * 2;
            uvArr[uo] = uv.getX(v); uvArr[uo + 1] = uv.getY(v);
          }
        }
        if (g.index) {
          const idx = g.index;
          for (let k = 0; k < idx.count; k++) idxArr[iOff + k] = idx.getX(k) + vOff;
          iOff += idx.count;
        } else {
          for (let k = 0; k < p.count; k++) idxArr[iOff + k] = vOff + k;
          iOff += p.count;
        }
        vOff += p.count;
      }
      const mergedGeo = new THREE.BufferGeometry();
      mergedGeo.setAttribute("position", new THREE.BufferAttribute(posArr, 3));
      mergedGeo.setAttribute("normal", new THREE.BufferAttribute(normArr, 3));
      mergedGeo.setAttribute("uv", new THREE.BufferAttribute(uvArr, 2));
      mergedGeo.setIndex(new THREE.BufferAttribute(idxArr, 1));
      mergedGeo.computeBoundingBox();
      mergedGeo.computeBoundingSphere();
      const mergedMesh = new THREE.Mesh(mergedGeo, mat);
      mergedMesh.castShadow = list[0].castShadow;
      mergedMesh.receiveShadow = list[0].receiveShadow;
      mergedMesh.renderOrder = list[0].renderOrder;
      targetParent.add(mergedMesh);
      if (outArr) outArr.push(mergedMesh);
      for (let i = 0; i < list.length; i++) {
        const old = list[i];
        if (old.parent) old.parent.remove(old);
        if (old.geometry) old.geometry.dispose();
      }
    });
  }

  function buildThar2DoorModel(carRoot, spec, assets, onReady) {
    const buildGen = _buildGeneration;
    const L = spec.chassis.wheelbase;
    const wf = spec.chassis.frontWeightBias;
    const a = L * (1 - wf);
    const b = L * wf;
    const cgH = spec.chassis.cgHeight;
    const len = spec.style.length;

    const bodyTiltGroup = new THREE.Group();
    bodyTiltGroup.position.set(0, 0.152, 0.230);
    carRoot.add(bodyTiltGroup);

    const corners = [0, 1, 2, 3].map(() => ({
      hubGroup: new THREE.Group(),
      knuckleYaw: new THREE.Group(),
      knuckleCamber: new THREE.Group(),
      spinGroup: new THREE.Group(),
      rotorMat: new THREE.MeshStandardMaterial({ color: 0x565e69 }),
    }));
    const tf = spec.chassis.trackFront * 0.5;
    const tr = spec.chassis.trackRear * 0.5;
    const cornerPos = [
      { x: -tf, y: spec.tires.front.radiusM - cgH, z: -b },
      { x: tf, y: spec.tires.front.radiusM - cgH, z: -b },
      { x: -tr, y: spec.tires.rear.radiusM - cgH, z: a },
      { x: tr, y: spec.tires.rear.radiusM - cgH, z: a },
    ];
    for (let i = 0; i < 4; i++) {
      corners[i].hubGroup.position.set(cornerPos[i].x, cornerPos[i].y, cornerPos[i].z);
      corners[i].hubGroup.add(corners[i].knuckleYaw);
      corners[i].knuckleYaw.add(corners[i].knuckleCamber);
      corners[i].knuckleCamber.add(corners[i].spinGroup);
      carRoot.add(corners[i].hubGroup);
    }

    const attachments = createAttachmentGroup(cgH);
    carRoot.add(attachments.group);

    const shadowProxyGrp = new THREE.Group();
    const shadowProxyMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    const proxyHull = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.62, len * 0.84), shadowProxyMat);
    proxyHull.position.set(0, 0.82 - cgH, 0.0);
    proxyHull.castShadow = true;
    const proxyCabin = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.58, len * 0.50), shadowProxyMat);
    proxyCabin.position.set(0, 1.48 - cgH, 0.25);
    proxyCabin.castShadow = true;
    shadowProxyGrp.add(proxyHull, proxyCabin);
    carRoot.add(shadowProxyGrp);

    const aoShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.45, len + 0.55),
      new THREE.MeshBasicMaterial({ map: assets && assets.aoBlobTex ? assets.aoBlobTex : null, transparent: true, opacity: 0.78, depthWrite: false })
    );
    aoShadow.rotation.x = -Math.PI / 2;
    aoShadow.position.set(0, 0.025 - cgH, 0.0);
    aoShadow.visible = false;
    carRoot.add(aoShadow);

    const mechFrameGroup = new THREE.Group();
    mechFrameGroup.visible = false;
    carRoot.add(mechFrameGroup);

    const wireOverlay = new THREE.Group();
    wireOverlay.visible = false;
    carRoot.add(wireOverlay);

    const shellMeshes = [], glassMeshes = [], interiorMeshes = [];
    const headMats = [], drlMats = [], brakeMats = [], tailMats = [], revMats = [], indLeftMats = [], indRightMats = [];

    let _readyPromise = null;
    const parts = {
      bodyTiltGroup,
      corners,
      baseWheelRadius: spec.tires.front.radiusM,
      specWidthMm: Math.round((spec.tires.front.widthM || 0.468) * 1000),
      shellMeshes,
      glassMeshes,
      interiorMeshes,
      shadowProxyGrp,
      aoShadow,
      mechFrameGroup,
      wireOverlay,
      attachments,
      headLightMat: headMats,
      drlMat: drlMats,
      brakeLightMat: brakeMats,
      tailLightMat: tailMats,
      reverseLightMat: revMats,
      indLeftMat: indLeftMats,
      indRightMat: indRightMats,
      steeringWheel: null,
      steeringAxis: "z",
      steeringDir: -1,
      gearStickGroup: new THREE.Group(),
      bodyPaintMat: null,
      skipSetupWheelScale: true,
      lockWheelConfig: true,
      readyPromise: () => _readyPromise,
      custom: {},
    };

    const loader = new THREE.GLTFLoader();
    setModelLoadStatus("Loading Thar 2 Door 3D model: 0%", 2);
    _readyPromise = new Promise((resolve, reject) => {
      loadGlbResilient(
        loader,
        "assets/vehicles/mahindra_thar_2door.glb",
        "Thar 2 Door",
        33902368,
        (gltf) => {
          setModelLoadStatus(null);
          if (buildGen !== _buildGeneration) { resolve(parts); return; }
          const rawScene = gltf.scene;
          bodyTiltGroup.add(rawScene);
          carRoot.updateMatrixWorld(true);

          const findExact = (name) => {
            let found = null;
            rawScene.traverse((o) => {
              if (!found && (o.name || "").toLowerCase() === name.toLowerCase()) found = o;
            });
            return found;
          };

          const wLF = findExact("wheel_lf_wheel");
          const wRF = findExact("wheel_rf_wheel");
          const wLR = findExact("wheel_lr_wheel");
          const wRR = findExact("wheel_rr_wheel");
          const wheelSet = new Set();
          for (const wn of [wLF, wRF, wLR, wRR]) {
            if (wn) wn.traverse((o) => wheelSet.add(o));
          }

          const envTex = assets && assets.envTex ? assets.envTex : null;
          const bodyPaintMat = new THREE.MeshPhysicalMaterial({
            color: new THREE.Color(spec.color || "#f1f5f9"),
            metalness: 0.35,
            roughness: 0.18,
            clearcoat: 1.0,
            clearcoatRoughness: 0.05,
            envMap: envTex,
            envMapIntensity: 1.35,
            side: THREE.DoubleSide,
          });
          bodyPaintMat.userData = { scorpioS11DeepGlossBlack: true };
          const trimMat = new THREE.MeshStandardMaterial({
            color: 0x161a20, metalness: 0.18, roughness: 0.58, envMap: envTex, envMapIntensity: 0.6, side: THREE.DoubleSide,
          });
          const glassExtMat = new THREE.MeshPhysicalMaterial({
            color: 0x0e1722, metalness: 0.04, roughness: 0.08,
            transparent: true, opacity: 0.36, depthWrite: false,
            polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
            envMap: envTex, envMapIntensity: 0.70, side: THREE.FrontSide,
          });
          const glassFrontMat = new THREE.MeshPhysicalMaterial({
            color: 0x162230, metalness: 0.04, roughness: 0.08,
            transparent: true, opacity: 0.22, depthWrite: false,
            polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
            envMap: envTex, envMapIntensity: 0.55, side: THREE.FrontSide,
          });
          const makeLightClone = (origMat, hex, baseHex) => {
            const cm = origMat.clone();
            cm.vertexColors = false;
            if (cm.map) cm.emissiveMap = cm.map;
            if (baseHex !== undefined) cm.color.setHex(baseHex);
            cm.emissive = new THREE.Color(hex);
            cm.emissiveIntensity = 0;
            cm.roughness = 0.18;
            cm.metalness = 0.20;
            cm.side = THREE.DoubleSide;
            return cm;
          };
          const hideMat = new THREE.MeshBasicMaterial({ visible: false });

          const handleMat = (obj, m, pName) => {
            const mName = (m.name || "").toLowerCase();
            if (mName === "vehicle_paint1" && pName !== "steeringwheel") return bodyPaintMat;
            if (mName === "vehicle_paint2") return trimMat;
            if (mName === "vehicle_licenseplate") return hideMat;
            if (mName === "vehicle_dash_emissive") {
              const dm = m.clone();
              dm.vertexColors = false;
              dm.color.setHex(0xffffff);
              dm.emissive = new THREE.Color(0xffffff);
              if (dm.map) dm.emissiveMap = dm.map;
              dm.emissiveIntensity = 0.42;
              dm.roughness = 0.45;
              dm.metalness = 0.05;
              dm.side = THREE.DoubleSide;
              dm.needsUpdate = true;
              return dm;
            }
            if (mName === "vehicle_vehglass" || mName === "vehicle_vehglass_inner") {
              const isWin = !isNonWindowGlassTarget(obj, pName, obj.name) && (pName.startsWith("windscreen") || pName.startsWith("window_") || pName.startsWith("door_") || pName === "boot" || pName === "tailgate");
          const g = isWin ? glassFrontMat : glassExtMat;
              obj.renderOrder = 4;
              glassMeshes.push(obj);
              return g;
            }
            if (mName === "vehicle_lightsemissive") {
              if (pName.startsWith("headlight") || pName === "lamp_bulb" || pName === "extralight_1") {
                const lm = makeLightClone(m, 0xfff4d6); headMats.push(lm); return lm;
              }
              if (pName === "drl") {
                const lm = makeLightClone(m, 0xffffff, 0xe2e8f0); drlMats.push(lm); return lm;
              }
              if (pName.startsWith("brakelight")) {
                const lm = makeLightClone(m, 0xe60000, 0x990c12); brakeMats.push(lm); return lm;
              }
              if (pName.startsWith("taillight")) {
                const lm = makeLightClone(m, 0xe60000, 0x990c12); tailMats.push(lm); brakeMats.push(lm); return lm;
              }
              if (pName.startsWith("reversinglight")) {
                const lm = makeLightClone(m, 0xffffff, 0xcbd5e1); revMats.push(lm); return lm;
              }
              if (pName.startsWith("indicator_l")) {
                const lm = makeLightClone(m, 0xff9800, 0xb45309); indLeftMats.push(lm); return lm;
              }
              if (pName.startsWith("indicator_r")) {
                const lm = makeLightClone(m, 0xff9800, 0xb45309); indRightMats.push(lm); return lm;
              }
            }
            if (m.roughness !== undefined) {
              const isInteriorPart =
                pName === "int" || pName === "steeringwheel" || pName === "dials" || pName.startsWith("sil_");
              if (isInteriorPart) {
                const cm = m.clone();
                cm.vertexColors = false;
                if (!cm.map && mName === "vehicle_mesh") {
                  cm.color.setHex(0x2c333d);
                  cm.metalness = 0.22;
                  cm.roughness = 0.48;
                } else {
                  // Lift crushed near-black charcoal interior textures so dashboard, steering wheel, vents, and seats remain legible
                  cm.color.setRGB(1.55, 1.55, 1.55);
                  cm.roughness = 0.46;
                  cm.metalness = 0.08;
                  cm.emissive = new THREE.Color(0x1b202a);
                  if (cm.map) cm.emissiveMap = cm.map;
                  cm.emissiveIntensity = 0.24;
                }
                if (envTex) { cm.envMap = envTex; cm.envMapIntensity = 1.25; }
                cm.side = THREE.DoubleSide;
                cm.needsUpdate = true;
                return cm;
              }
              // Exterior materials: exact v269 handling (LOCKED)
              m.vertexColors = false;
              if (!m.map && mName === "vehicle_mesh") { m.color.setHex(0x1b2028); m.metalness = 0.25; m.roughness = 0.55; }
              if (envTex) { m.envMap = envTex; m.envMapIntensity = mName === "vehicle_interior2" ? 0.35 : 0.85; }
              m.side = THREE.DoubleSide;
              m.needsUpdate = true;
            }
            return m;
          };

          const interiorMats = [];
          parts.bodyPaintMat = bodyPaintMat;
          parts.custom = {
            paintMat: bodyPaintMat,
            stealthMat: bodyPaintMat,
            clearGlassMat: glassFrontMat,
            glassMats: [glassFrontMat],
            envReflectiveMats: [bodyPaintMat, glassExtMat, glassFrontMat],
            interiorMats,
          };

          const extBatchCandidates = [];
          const intBatchCandidates = [];
          rawScene.traverse((obj) => {
            if (wheelSet.has(obj)) {
              if (!obj.isMesh || !obj.material) return;
              obj.castShadow = false;
              obj.receiveShadow = false;
              if (Array.isArray(obj.material)) obj.material = obj.material.map((m) => handleMat(obj, m, "wheel"));
              else obj.material = handleMat(obj, obj.material, "wheel");
              return;
            }
            const nm = (obj.name || "").toLowerCase();
            if (
              nm.startsWith("phys_wheel") || nm.includes("lowlod") || nm === "chassis_dummy" ||
              nm === "siren7" || nm === "siren8" || nm === "aryan" || nm === "extra_3" || nm === "cargodoor" || nm === "dials"
            ) {
              obj.visible = false;
              return;
            }
            if (!obj.isMesh || !obj.material) return;
            obj.castShadow = false;
            obj.receiveShadow = false;
            let pName = nm, cur = obj;
            while (cur && cur !== rawScene) {
              const cn = (cur.name || "").toLowerCase();
              if (
                cn.startsWith("headlight") || cn.startsWith("brakelight") || cn.startsWith("taillight") ||
                cn.startsWith("reversinglight") || cn.startsWith("indicator_") || cn === "drl" ||
                cn === "lamp_bulb" || cn === "extralight_1" || cn === "windscreen" ||
                cn.startsWith("window_") || cn.startsWith("door_") ||
                cn === "dials" || cn === "steeringwheel" || cn === "int" || cn.startsWith("sil_")
              ) { pName = cn; break; }
              cur = cur.parent;
            }
            if (Array.isArray(obj.material)) obj.material = obj.material.map((m) => handleMat(obj, m, pName));
            else obj.material = handleMat(obj, obj.material, pName);
            const isInt = pName === "int" || pName.startsWith("sil_");
            const isGlass = glassMeshes.indexOf(obj) !== -1;
            if (isInt && !isGlass && pName !== "steeringwheel") {
              intBatchCandidates.push(obj);
            } else if (!isGlass && pName !== "steeringwheel") {
              extBatchCandidates.push(obj);
            } else {
              shellMeshes.push(obj);
            }
          });
          rawScene.updateMatrixWorld(true);
          mergeMeshesByMaterial(extBatchCandidates, rawScene, shellMeshes);
          mergeMeshesByMaterial(intBatchCandidates, rawScene, interiorMeshes);

          const mountWheel = (wNode, idx) => {
            if (!wNode) return;
            const origSignX = wNode.scale.x < 0 ? -1 : 1;
            if (wNode.parent) wNode.parent.remove(wNode);
            wNode.position.set(0, 0, 0);
            wNode.rotation.set(0, 0, 0);
            wNode.scale.set(origSignX, 1, 1);
            let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9, minZ = 1e9, maxZ = -1e9;
            wNode.traverse((o) => {
              if (o.isMesh && o.geometry) {
                if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
                const bb = o.geometry.boundingBox;
                if (bb) {
                  minX = Math.min(minX, bb.min.x); maxX = Math.max(maxX, bb.max.x);
                  minY = Math.min(minY, bb.min.y); maxY = Math.max(maxY, bb.max.y);
                  minZ = Math.min(minZ, bb.min.z); maxZ = Math.max(maxZ, bb.max.z);
                }
              }
            });
            if (minX < maxX) {
              wNode.position.set(
                -((minX + maxX) * 0.5) * origSignX,
                -((minY + maxY) * 0.5),
                -((minZ + maxZ) * 0.5)
              );
            }
            corners[idx].spinGroup.add(wNode);
            const wMeshes = [];
            wNode.traverse((o) => { if (o.isMesh) wMeshes.push(o); });
            mergeMeshesByMaterial(wMeshes, wNode, null);
          };
          mountWheel(wLF, 0);
          mountWheel(wRF, 1);
          mountWheel(wLR, 2);
          mountWheel(wRR, 3);
          for (let i = 0; i < 2; i++) {
            corners[i].spinGroup.position.y = 0.096;
            corners[i].spinGroup.scale.set(1.170, 1.170, 1.170);
          }
          for (let i = 2; i < 4; i++) {
            corners[i].spinGroup.position.y = 0.102;
            corners[i].spinGroup.scale.set(1.170, 1.170, 1.170);
          }

          // Replace Thar 2 Door steering wheel with authentic Thar Roxx steering wheel (interior-only)
          const steerNode = findExact("steeringwheel");
          let steerAnchor = new THREE.Vector3(0.415, 0.675, -0.055);
          if (steerNode && steerNode.parent) {
            steerNode.updateMatrixWorld(true);
            const sBox = new THREE.Box3().setFromObject(steerNode);
            const sCtr = rawScene.worldToLocal(sBox.getCenter(new THREE.Vector3()));
            steerAnchor.set(sCtr.x, sCtr.y + 0.015, sCtr.z);
            steerNode.visible = false;
          }
          loader.load(
            "assets/vehicles/thar_roxx_interior.glb",
            (intGltf) => {
              if (buildGen !== _buildGeneration) return;
              let roxxSteer = null;
              intGltf.scene.traverse((o) => {
                if (!roxxSteer && (o.name || "").toLowerCase() === "steeringwheel") roxxSteer = o;
              });
              if (!roxxSteer) return;
              roxxSteer.traverse((o) => {
                if (!o.isMesh) return;
                o.castShadow = false;
                o.receiveShadow = false;
                const mat = o.material;
                if (mat) {
                  const mn = (mat.name || "").toLowerCase();
                  if (mn === "spec") {
                    mat.metalness = 0.88;
                    mat.roughness = 0.15;
                  } else if (mn === "vehicle_dash_emissive") {
                    if (mat.map) mat.emissiveMap = mat.map;
                    mat.color.setHex(0x94a3b8);
                    mat.emissive = new THREE.Color(0x334155);
                    mat.emissiveIntensity = 0.35;
                  } else {
                    mat.roughness = 0.34;
                    mat.metalness = 0.22;
                    if (mat.color && mat.color.r < 0.16 && mat.color.g < 0.16 && mat.color.b < 0.16) {
                      mat.color.setHex(0x282d36);
                    }
                    if (!mat.emissiveMap) {
                      mat.emissive = new THREE.Color(0x0b0e13);
                      mat.emissiveIntensity = 0.25;
                    }
                  }
                  if (envTex) {
                    mat.envMap = envTex;
                    mat.envMapIntensity = mn === "spec" ? 1.45 : 0.95;
                  }
                  mat.side = THREE.DoubleSide;
                  mat.needsUpdate = true;
                }
                interiorMeshes.push(o);
              });
              roxxSteer.updateMatrixWorld(true);
              const rBox = new THREE.Box3().setFromObject(roxxSteer);
              const rCtr = rBox.getCenter(new THREE.Vector3());
              const steerHolder = new THREE.Group();
              steerHolder.position.copy(steerAnchor);
              steerHolder.scale.setScalar(0.95);
              steerHolder.rotation.x = -0.46;
              const steerPivot = new THREE.Group();
              steerHolder.add(steerPivot);
              roxxSteer.position.set(-rCtr.x, -rCtr.y, -rCtr.z);
              const steerTiltFix = new THREE.Group();
              steerTiltFix.rotation.x = 0.46;
              steerTiltFix.add(roxxSteer);
              steerPivot.add(steerTiltFix);
              rawScene.add(steerHolder);
              parts.steeringWheel = steerPivot;
              parts.steeringAxis = "z";
              parts.steeringDir = 1;

              // Dispose unused geometries/materials/textures from intGltf.scene to prevent GPU memory leak
              const keepSteer = new Set();
              roxxSteer.traverse((o) => keepSteer.add(o));
              intGltf.scene.traverse((o) => {
                if (keepSteer.has(o) || !o.isMesh) return;
                if (o.geometry) o.geometry.dispose();
                const mats = Array.isArray(o.material) ? o.material : [o.material];
                for (const m of mats) {
                  if (!m) continue;
                  for (const k of ["map", "emissiveMap", "normalMap", "roughnessMap", "metalnessMap", "aoMap"]) {
                    if (m[k] && typeof m[k].dispose === "function") m[k].dispose();
                  }
                  m.dispose();
                }
              });
            },
            undefined,
            () => {}
          );

          // Install Thar Roxx digital instrument cluster (ScorpioDisplays) inside Thar 2 Door cluster recess
          if (typeof ApexSim !== "undefined" && ApexSim.ScorpioDisplays) {
            parts.cluster = ApexSim.ScorpioDisplays.createClusterDisplay();
            parts.custom.isScorpioDisplay = true;

            const bezelMat = new THREE.MeshStandardMaterial({ color: 0x0b0e14, roughness: 0.45, metalness: 0.25, side: THREE.DoubleSide });
            const clusterBezel = new THREE.Mesh(new THREE.PlaneGeometry(0.315, 0.116), bezelMat);
            clusterBezel.position.set(0.418, 0.746, -0.269);
            clusterBezel.rotation.x = -0.22;
            rawScene.add(clusterBezel);
            interiorMeshes.push(clusterBezel);

            const clusterMat = new THREE.MeshBasicMaterial({ map: parts.cluster.tex });
            const clusterPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.292, 0.100), clusterMat);
            clusterPlane.position.set(0.418, 0.746, -0.267);
            clusterPlane.rotation.x = -0.22;
            rawScene.add(clusterPlane);
            interiorMeshes.push(clusterPlane);
            parts.clusterPlane = clusterPlane;
          }

          // Mount IND "RAO 0001" plates front & rear
          const plateAssets = getIndPlateAssets();
          if (plateAssets) {
            const fp = new THREE.Mesh(plateAssets.plateGeo, plateAssets.plateMats);
            fp.position.set(0.0, 0.025, -2.315);
            fp.rotation.y = Math.PI;
            fp.scale.set(0.82, 0.90, 1.0);
            rawScene.add(fp);

            const rp = new THREE.Mesh(plateAssets.plateGeo, plateAssets.plateMats);
            rp.position.set(-0.007, -0.055, 2.062);
            rp.scale.set(0.78, 0.92, 1.0);
            rawScene.add(rp);
          }

          // Scorpio Classic Red & Blue Police Grille LED Strobe Modules
          {
            const strobeGroup = new THREE.Group();
            const housingMat = new THREE.MeshStandardMaterial({ color: 0x111418, roughness: 0.45, metalness: 0.35 });
            const redLedMat = new THREE.MeshStandardMaterial({ color: 0x3b0808, emissive: 0xff1111, emissiveIntensity: 0, roughness: 0.2, metalness: 0.1 });
            const blueLedMat = new THREE.MeshStandardMaterial({ color: 0x08193b, emissive: 0x1a75ff, emissiveIntensity: 0, roughness: 0.2, metalness: 0.1 });
            const glowCanvas = document.createElement("canvas");
            glowCanvas.width = 64; glowCanvas.height = 64;
            const gCtx = glowCanvas.getContext("2d");
            const grad = gCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
            grad.addColorStop(0, "rgba(255,255,255,0.95)");
            grad.addColorStop(0.35, "rgba(255,255,255,0.45)");
            grad.addColorStop(1, "rgba(255,255,255,0)");
            gCtx.fillStyle = grad; gCtx.fillRect(0, 0, 64, 64);
            const glowTex = new THREE.CanvasTexture(glowCanvas);
            const redGlowMat = new THREE.MeshBasicMaterial({ map: glowTex, color: 0xff2222, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
            const blueGlowMat = new THREE.MeshBasicMaterial({ map: glowTex, color: 0x2288ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
            const podGeo = new THREE.BoxGeometry(0.15, 0.038, 0.034);
            const ledGeo = new THREE.BoxGeometry(0.13, 0.024, 0.014);
            const glowGeo = new THREE.PlaneGeometry(0.38, 0.22);

            const makeStrobePod = (xPos, ledMat, glowMat) => {
              const pod = new THREE.Group();
              pod.position.set(xPos, 0.33, -2.02);
              const housing = new THREE.Mesh(podGeo, housingMat);
              const led = new THREE.Mesh(ledGeo, ledMat);
              led.position.z = -0.015;
              const glow = new THREE.Mesh(glowGeo, glowMat);
              glow.position.z = -0.026;
              glow.rotation.y = Math.PI;
              pod.add(housing, led, glow);
              strobeGroup.add(pod);
            };
            makeStrobePod(-0.18, redLedMat, redGlowMat);
            makeStrobePod(0.18, blueLedMat, blueGlowMat);

            const strobeLight = new THREE.PointLight(0xff1a1a, 0, 8.5, 1.8);
            strobeLight.position.set(0, 0.33, -2.22);
            strobeGroup.add(strobeLight);
            rawScene.add(strobeGroup);
            parts.custom.policeStrobe = {
              redMat: redLedMat,
              blueMat: blueLedMat,
              redGlow: redGlowMat,
              blueGlow: blueGlowMat,
              pointLight: strobeLight,
            };
          }

          if (typeof onReady === "function") onReady(parts);
          resolve(parts);
        },
        (err) => {
          setModelLoadStatus("Failed to load Thar 2 Door — please refresh", 100);
          console.error("Failed to load mahindra_thar_2door:", err);
          reject(err);
        }
      );
    });
    return parts;
  }

  function buildBmwM4Model(carRoot, spec, assets, onReady) {
    const buildGen = _buildGeneration;
    const L = spec.chassis.wheelbase;
    const wf = spec.chassis.frontWeightBias;
    const a = L * (1 - wf);
    const b = L * wf;
    const cgH = spec.chassis.cgHeight;
    const len = spec.style.length;

    const bodyTiltGroup = new THREE.Group();
    bodyTiltGroup.position.set(0, 0.052, 0.123);
    carRoot.add(bodyTiltGroup);

    const corners = [0, 1, 2, 3].map(() => ({
      hubGroup: new THREE.Group(),
      knuckleYaw: new THREE.Group(),
      knuckleCamber: new THREE.Group(),
      spinGroup: new THREE.Group(),
      rotorMat: new THREE.MeshStandardMaterial({ color: 0x565e69 }),
    }));
    const tf = spec.chassis.trackFront * 0.5;
    const tr = spec.chassis.trackRear * 0.5;
    const cornerPos = [
      { x: -tf, y: spec.tires.front.radiusM - cgH, z: -b },
      { x:  tf, y: spec.tires.front.radiusM - cgH, z: -b },
      { x: -tr, y: spec.tires.rear.radiusM - cgH,  z:  a },
      { x:  tr, y: spec.tires.rear.radiusM - cgH,  z:  a },
    ];
    for (let i = 0; i < 4; i++) {
      corners[i].hubGroup.position.set(cornerPos[i].x, cornerPos[i].y, cornerPos[i].z);
      corners[i].hubGroup.add(corners[i].knuckleYaw);
      corners[i].knuckleYaw.add(corners[i].knuckleCamber);
      corners[i].knuckleCamber.add(corners[i].spinGroup);
      carRoot.add(corners[i].hubGroup);
    }

    const attachments = createAttachmentGroup(cgH);
    carRoot.add(attachments.group);

    const shadowProxyGrp = new THREE.Group();
    const shadowProxyMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    const proxyHull = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.52, len * 0.86), shadowProxyMat);
    proxyHull.position.set(0, 0.62 - cgH, 0.0);
    proxyHull.castShadow = true;
    shadowProxyGrp.add(proxyHull);
    carRoot.add(shadowProxyGrp);

    const aoShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.35, len + 0.55),
      new THREE.MeshBasicMaterial({ map: assets && assets.aoBlobTex ? assets.aoBlobTex : null, transparent: true, opacity: 0.78, depthWrite: false })
    );
    aoShadow.rotation.x = -Math.PI / 2;
    aoShadow.position.set(0, 0.025 - cgH, 0.0);
    aoShadow.visible = false;
    carRoot.add(aoShadow);

    const mechFrameGroup = new THREE.Group();
    mechFrameGroup.visible = false;
    carRoot.add(mechFrameGroup);

    const wireOverlay = new THREE.Group();
    wireOverlay.visible = false;
    carRoot.add(wireOverlay);

    const shellMeshes = [], glassMeshes = [], interiorMeshes = [];
    const headMats = [], drlMats = [], brakeMats = [], tailMats = [], revMats = [], indLeftMats = [], indRightMats = [];

    let _readyPromise = null;
    const parts = {
      bodyTiltGroup,
      corners,
      baseWheelRadius: spec.tires.front.radiusM,
      specWidthMm: Math.round((spec.tires.front.widthM || 0.275) * 1000),
      shellMeshes,
      glassMeshes,
      interiorMeshes,
      shadowProxyGrp,
      aoShadow,
      mechFrameGroup,
      wireOverlay,
      attachments,
      headLightMat: headMats,
      drlMat: drlMats,
      brakeLightMat: brakeMats,
      tailLightMat: tailMats,
      reverseLightMat: revMats,
      indLeftMat: indLeftMats,
      indRightMat: indRightMats,
      steeringWheel: null,
      steeringAxis: "z",
      steeringDir: -1,
      gearStickGroup: new THREE.Group(),
      bodyPaintMat: null,
      skipSetupWheelScale: true,
      lockWheelConfig: true,
      readyPromise: () => _readyPromise,
      custom: {},
    };

    const loader = new THREE.GLTFLoader();
    setModelLoadStatus("Loading BMW M4 CSL 3D model: 0%", 2);
    _readyPromise = new Promise((resolve, reject) => {
      loadGlbResilient(
        loader,
        "assets/vehicles/bmw_m4.glb",
        "BMW M4 CSL",
        22177240,
        (gltf) => {
          setModelLoadStatus(null);
          if (buildGen !== _buildGeneration) { resolve(parts); return; }
          const rawScene = gltf.scene;
          bodyTiltGroup.add(rawScene);
          carRoot.updateMatrixWorld(true);

          const findExact = (name) => {
            let found = null;
            rawScene.traverse((o) => {
              if (!found && (o.name || "").toLowerCase() === name.toLowerCase()) found = o;
            });
            return found;
          };

          const wLF = findExact("wheel_lf_wheel");
          const wRF = findExact("wheel_rf_wheel");
          const wLR = findExact("wheel_lr_wheel");
          const wRR = findExact("wheel_rr_wheel");
          const steerNode = findExact("steeringwheel");

          const wheelSet = new Set();
          for (const wn of [wLF, wRF, wLR, wRR]) {
            if (wn) wn.traverse((o) => wheelSet.add(o));
          }

          const envTex = assets && assets.envTex ? assets.envTex : null;
          const bodyPaintMat = new THREE.MeshPhysicalMaterial({
            color: new THREE.Color(spec.color || "#f8fafc"),
            metalness: 0.24,
            roughness: 0.14,
            clearcoat: 1.0,
            clearcoatRoughness: 0.04,
            envMap: envTex,
            envMapIntensity: 1.45,
            side: THREE.DoubleSide,
          });
          bodyPaintMat.userData = { scorpioS11DeepGlossBlack: true };

          const glassFrontMat = new THREE.MeshPhysicalMaterial({
            color: 0x162230,
            metalness: 0.04,
            roughness: 0.06,
            clearcoat: 1.0,
            clearcoatRoughness: 0.04,
            transparent: true,
            opacity: 0.34,
            depthWrite: false,
            envMap: envTex,
            envMapIntensity: 1.35,
            side: THREE.DoubleSide,
          });
          const glassExtMat = new THREE.MeshPhysicalMaterial({
            color: 0xdbeafe,
            metalness: 0.06,
            roughness: 0.04,
            clearcoat: 1.0,
            transparent: true,
            opacity: 0.22,
            depthWrite: false,
            envMap: envTex,
            envMapIntensity: 1.5,
            side: THREE.FrontSide,
          });
          const tailGlassMat = new THREE.MeshPhysicalMaterial({
            color: 0x7f1d1d,
            metalness: 0.10,
            roughness: 0.08,
            clearcoat: 1.0,
            transparent: true,
            opacity: 0.52,
            depthWrite: false,
            envMap: envTex,
            envMapIntensity: 1.5,
            side: THREE.FrontSide,
          });
          const drlLedMat = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            emissive: new THREE.Color(0xf8fafc),
            emissiveIntensity: 2.8,
            roughness: 0.14,
            metalness: 0.05,
            toneMapped: false,
            side: THREE.DoubleSide,
          });
          const hideMat = new THREE.MeshBasicMaterial({ visible: false });

          const makeLightClone = (origMat, hex, baseHex) => {
            const cm = origMat.clone();
            cm.vertexColors = false;
            if (cm.map) cm.emissiveMap = cm.map;
            if (baseHex !== undefined) cm.color.setHex(baseHex);
            cm.emissive = new THREE.Color(hex);
            cm.emissiveIntensity = 0;
            cm.roughness = 0.16;
            cm.metalness = 0.20;
            cm.side = THREE.DoubleSide;
            return cm;
          };

          const handleMat = (obj, m, pName) => {
            const mName = (m.name || "").toLowerCase();
            const sd = (m.userData && m.userData.samplers && m.userData.samplers.DiffuseSampler || "").toLowerCase();
            if (mName === "vehicle_paint1" && pName !== "steeringwheel") return bodyPaintMat;
            if (mName === "vehicle_licenseplate") return hideMat;
            if (mName === "vehicle_dash_emissive") {
              if (sd === "script_rt_dials_race" && !m.map) {
                const nm = (obj.name || "").toLowerCase();
                if (nm === "dials_1") {
                  const dm = m.clone();
                  dm.vertexColors = false;
                  dm.color.setHex(0x000000);
                  dm.emissive = new THREE.Color(0xffffff);
                  dm.emissiveIntensity = 1.35;
                  dm.transparent = true;
                  dm.depthWrite = false;
                  dm.roughness = 0.25;
                  dm.metalness = 0.0;
                  dm.side = THREE.DoubleSide;
                  dm.needsUpdate = true;
                  parts.custom._bmwDials1Obj = obj;
                  parts.custom._bmwDials1Mat = dm;
                  return dm;
                }
                return hideMat;
              }
              const dm = m.clone();
              dm.vertexColors = false;
              dm.color.setHex(0xffffff);
              dm.emissive = new THREE.Color(0xffffff);
              if (dm.map) dm.emissiveMap = dm.map;
              dm.emissiveIntensity = 0.85;
              dm.roughness = 0.35;
              dm.metalness = 0.05;
              dm.side = THREE.DoubleSide;
              dm.needsUpdate = true;
              if (sd === "dash" && dm.map && !parts.custom._bmwDashMat) {
                parts.custom._bmwDashMat = dm;
              }
              return dm;
            }
            if (mName === "vehicle_vehglass" || mName === "vehicle_vehglass_inner") {
              const isWindow = pName === "windscreen" || pName === "windscreen_r" || pName.startsWith("window_");
              if (isWindow) {
                obj.renderOrder = 4;
                parts.glassMeshes.push(obj);
                return glassFrontMat;
              }
              obj.renderOrder = 4;
              return sd === "bwglssr" ? tailGlassMat : glassExtMat;
            }
            if (mName === "vehicle_lightsemissive") {
              if (pName === "extralight_1" || pName === "extralight_2") {
                if (!drlMats.includes(drlLedMat)) drlMats.push(drlLedMat);
                return drlLedMat;
              }
              if (pName === "glass" && obj.geometry) {
                if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
                const bb = obj.geometry.boundingBox;
                if (bb && bb.max.z < -1.8 && sd === "light_d") {
                  if (!drlMats.includes(drlLedMat)) drlMats.push(drlLedMat);
                  return drlLedMat;
                }
              }
              if (pName.startsWith("headlight")) {
                const lm = makeLightClone(m, 0xfff4d6); headMats.push(lm); return lm;
              }
              if (pName.startsWith("brakelight")) {
                const lm = makeLightClone(m, 0xe60000, 0x990c12); brakeMats.push(lm); return lm;
              }
              if (pName.startsWith("taillight")) {
                const lm = makeLightClone(m, 0xe60000, 0x990c12); tailMats.push(lm); brakeMats.push(lm); return lm;
              }
              if (pName.startsWith("reversinglight")) {
                const lm = makeLightClone(m, 0xffffff, 0xcbd5e1); revMats.push(lm); return lm;
              }
              if (pName.startsWith("indicator_l")) {
                const lm = makeLightClone(m, 0xff9800, 0xb45309); indLeftMats.push(lm); return lm;
              }
              if (pName.startsWith("indicator_r")) {
                const lm = makeLightClone(m, 0xff9800, 0xb45309); indRightMats.push(lm); return lm;
              }
            }
            if (m.roughness !== undefined) {
              m.vertexColors = false;
              if (pName === "steeringwheel" && !m.map && m.color) {
                m.color.setHex(0x1b1d22);
              }
              if (envTex) { m.envMap = envTex; m.envMapIntensity = 0.85; }
              m.side = THREE.DoubleSide;
              m.needsUpdate = true;
            }
            return m;
          };

          parts.bodyPaintMat = bodyPaintMat;
          parts.custom = {
            paintMat: bodyPaintMat,
            stealthMat: bodyPaintMat,
            clearGlassMat: glassFrontMat,
            glassMats: [glassFrontMat],
            envReflectiveMats: [bodyPaintMat, glassFrontMat, glassExtMat],
            interiorMats: [],
          };

          rawScene.traverse((obj) => {
            if (wheelSet.has(obj)) {
              if (!obj.isMesh || !obj.material) return;
              obj.castShadow = false;
              obj.receiveShadow = false;
              if (Array.isArray(obj.material)) obj.material = obj.material.map((m) => handleMat(obj, m, "wheel"));
              else obj.material = handleMat(obj, obj.material, "wheel");
              return;
            }
            const nm = (obj.name || "").toLowerCase();
            if (nm.startsWith("phys_wheel") || nm.includes("lowlod") || nm === "chassis_dummy") {
              obj.visible = false;
              return;
            }
            if (!obj.isMesh || !obj.material) return;
            obj.castShadow = false;
            obj.receiveShadow = false;
            let pName = nm, cur = obj;
            while (cur && cur !== rawScene) {
              const cn = (cur.name || "").toLowerCase();
              if (
                cn.startsWith("headlight") || cn.startsWith("brakelight") || cn.startsWith("taillight") ||
                cn.startsWith("reversinglight") || cn.startsWith("indicator_") || cn === "extralight_1" ||
                cn === "extralight_2" || cn === "windscreen" || cn === "windscreen_r" ||
                cn.startsWith("window_") || cn === "glass" || cn === "steeringwheel" || cn === "dials"
              ) { pName = cn; break; }
              cur = cur.parent;
            }
            if (Array.isArray(obj.material)) obj.material = obj.material.map((m) => handleMat(obj, m, pName));
            else obj.material = handleMat(obj, obj.material, pName);
            if (pName === "interior" || pName === "steeringwheel" || pName === "dials") parts.interiorMeshes.push(obj);
            else if (parts.glassMeshes.indexOf(obj) === -1) parts.shellMeshes.push(obj);
          });

          const mountWheel = (wNode, idx, targetRadius) => {
            if (!wNode) return;
            const origSignX = wNode.scale.x < 0 ? -1 : 1;
            if (wNode.parent) wNode.parent.remove(wNode);
            wNode.position.set(0, 0, 0);
            wNode.rotation.set(0, 0, 0);
            wNode.scale.set(origSignX, 1, 1);
            let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9, minZ = 1e9, maxZ = -1e9;
            wNode.traverse((o) => {
              if (o.isMesh && o.geometry) {
                if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
                const bb = o.geometry.boundingBox;
                if (bb) {
                  minX = Math.min(minX, bb.min.x); maxX = Math.max(maxX, bb.max.x);
                  minY = Math.min(minY, bb.min.y); maxY = Math.max(maxY, bb.max.y);
                  minZ = Math.min(minZ, bb.min.z); maxZ = Math.max(maxZ, bb.max.z);
                }
              }
            });
            const cx = isFinite(minX) ? (minX + maxX) * 0.5 : 0;
            const cy = isFinite(minY) ? (minY + maxY) * 0.5 : 0;
            const cz = isFinite(minZ) ? (minZ + maxZ) * 0.5 : 0;
            const rawR = isFinite(minY) ? Math.max(maxY - minY, maxZ - minZ) * 0.5 : targetRadius;
            const s = rawR > 0.05 ? (targetRadius / rawR) : 1.0;
            wNode.scale.set(origSignX * s, s, s);
            wNode.position.set(-cx * origSignX * s, -cy * s, -cz * s);
            const c = parts.corners[idx];
            if (c && c.spinGroup) c.spinGroup.add(wNode);
          };
          mountWheel(wLF, 0, spec.tires.front.radiusM);
          mountWheel(wRF, 1, spec.tires.front.radiusM);
          mountWheel(wLR, 2, spec.tires.rear.radiusM);
          mountWheel(wRR, 3, spec.tires.rear.radiusM);

          if (steerNode && steerNode.parent) {
            const swTilt = new THREE.Group();
            swTilt.position.set(-0.3945, 0.4560, -0.3002);
            swTilt.rotation.x = -0.441;
            const swSpin = new THREE.Group();
            swTilt.add(swSpin);
            steerNode.parent.add(swTilt);
            swSpin.attach(steerNode);
            parts.steeringWheel = swSpin;
            parts.steeringAxis = "z";
            parts.steeringDir = 1;
          }

          // Connect original BMW M4 dials_1 (speed/gear) & original dash texture curved RPM tracks to live telemetry
          let updateBmwRpmBars = null;
          if (parts.custom._bmwDashMat && parts.custom._bmwDashMat.map && parts.custom._bmwDashMat.map.image) {
            const dashMat = parts.custom._bmwDashMat;
            const origImg = dashMat.map.image;
            const dw = origImg.width || 1024;
            const dh = origImg.height || 1024;
            const dCan = document.createElement("canvas");
            dCan.width = dw; dCan.height = dh;
            const dCtx = dCan.getContext("2d", { willReadFrequently: true });
            dCtx.drawImage(origImg, 0, 0, dw, dh);

            const sx = dw / 1024, sy = dh / 1024;
            const lPts = [[106,353,363],[115,345,355],[140,324,335],[180,295,307],[220,283,296],[260,293,306],[300,308,322],[338,326,351],[346,331,357]];
            const rPts = [[106,650,660],[115,658,668],[140,678,689],[180,706,718],[220,717,730],[260,707,720],[300,691,705],[338,662,687],[346,656,682]];
            const lx0 = Math.floor(278 * sx), lw = Math.ceil(92 * sx);
            const rx0 = Math.floor(646 * sx), rw = Math.ceil(92 * sx);
            const yMinP = Math.floor(104 * sy), yMaxP = Math.ceil(348 * sy), yh = yMaxP - yMinP;
            const lOrig = dCtx.getImageData(lx0, yMinP, lw, yh);
            const rOrig = dCtx.getImageData(rx0, yMinP, rw, yh);
            const lWork = dCtx.createImageData(lw, yh);
            const rWork = dCtx.createImageData(rw, yh);

            const dashTex = new THREE.CanvasTexture(dCan);
            dashTex.colorSpace = THREE.SRGBColorSpace;
            dashTex.flipY = dashMat.map.flipY;
            dashTex.anisotropy = 8;
            dashMat.map = dashTex;
            dashMat.emissiveMap = dashTex;
            dashMat.needsUpdate = true;

            const interpX = (pts, y1024) => {
              for (let i = 0; i < pts.length - 1; i++) {
                const p0 = pts[i], p1 = pts[i + 1];
                if (y1024 >= p0[0] && y1024 <= p1[0]) {
                  const t = (y1024 - p0[0]) / (p1[0] - p0[0]);
                  return [Math.round((p0[1] + (p1[1] - p0[1]) * t) * sx), Math.round((p0[2] + (p1[2] - p0[2]) * t) * sx)];
                }
              }
              const last = pts[pts.length - 1];
              return [Math.round(last[1] * sx), Math.round(last[2] * sx)];
            };

            let lFrac = -1, lEng = null;
            updateBmwRpmBars = (rpmVal, engOn) => {
              const frac = engOn ? Math.max(0, Math.min(1, rpmVal / 8000)) : 0;
              if (Math.abs(frac - lFrac) < 0.005 && engOn === lEng) return;
              lFrac = frac; lEng = engOn;
              lWork.data.set(lOrig.data);
              rWork.data.set(rOrig.data);
              if (engOn && frac > 0.005) {
                const yStartP = Math.max(yMinP, Math.round((346 - frac * (346 - 106)) * sy));
                for (let py = yStartP; py < yMaxP; py++) {
                  const y1024 = py / sy;
                  const [la, lb] = interpX(lPts, y1024);
                  const [ra, rb] = interpX(rPts, y1024);
                  const rowOff = (py - yMinP);
                  for (let px = la + 1; px < lb; px++) {
                    const idx = (rowOff * lw + (px - lx0)) * 4;
                    if (idx >= 0 && idx + 3 < lWork.data.length) {
                      if (lWork.data[idx] + lWork.data[idx + 1] + lWork.data[idx + 2] < 245) {
                        lWork.data[idx] = 238; lWork.data[idx + 1] = 24; lWork.data[idx + 2] = 24; lWork.data[idx + 3] = 255;
                      }
                    }
                  }
                  for (let px = ra + 1; px < rb; px++) {
                    const idx = (rowOff * rw + (px - rx0)) * 4;
                    if (idx >= 0 && idx + 3 < rWork.data.length) {
                      if (rWork.data[idx] + rWork.data[idx + 1] + rWork.data[idx + 2] < 245) {
                        rWork.data[idx] = 238; rWork.data[idx + 1] = 24; rWork.data[idx + 2] = 24; rWork.data[idx + 3] = 255;
                      }
                    }
                  }
                }
              }
              dCtx.putImageData(lWork, lx0, yMinP);
              dCtx.putImageData(rWork, rx0, yMinP);
              dashTex.needsUpdate = true;
            };
            updateBmwRpmBars(780, true);
          }

          if (parts.custom._bmwDials1Obj && parts.custom._bmwDials1Mat) {
            const dObj = parts.custom._bmwDials1Obj;
            const dMat = parts.custom._bmwDials1Mat;
            const geo = dObj.geometry;
            if (geo && geo.attributes && geo.attributes.position) {
              if (!geo.boundingBox) geo.computeBoundingBox();
              const bb = geo.boundingBox;
              const pos = geo.attributes.position;
              const uvs = new Float32Array(pos.count * 2);
              const dx = Math.max(1e-4, bb.max.x - bb.min.x);
              const dy = Math.max(1e-4, bb.max.y - bb.min.y);
              for (let i = 0; i < pos.count; i++) {
                uvs[i * 2] = (pos.getX(i) - bb.min.x) / dx;
                uvs[i * 2 + 1] = (pos.getY(i) - bb.min.y) / dy;
              }
              geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
            }
            const dCanvas = document.createElement("canvas");
            dCanvas.width = 192; dCanvas.height = 96;
            const dCtx = dCanvas.getContext("2d");
            const dTex = new THREE.CanvasTexture(dCanvas);
            dTex.colorSpace = THREE.SRGBColorSpace;
            dMat.map = dTex;
            dMat.emissiveMap = dTex;
            dMat.needsUpdate = true;

            let spdS = 0, rpmS = 780, acc = 0, tSec = 0, lSpd = -1, lGear = "";
            const drawReadout = (spd, gear, engOn) => {
              dCtx.clearRect(0, 0, 192, 96);
              if (!engOn) { dTex.needsUpdate = true; return; }
              dCtx.fillStyle = "rgba(8, 12, 20, 0.88)";
              dCtx.fillRect(0, 0, 192, 96);
              dCtx.fillStyle = "#ffffff";
              dCtx.font = "bold 50px system-ui, sans-serif";
              dCtx.textAlign = "center";
              dCtx.textBaseline = "middle";
              dCtx.fillText(String(Math.round(spd)), 96, 38);
              dCtx.fillStyle = "#94a3b8";
              dCtx.font = "bold 18px system-ui, sans-serif";
              dCtx.fillText(`km/h  ${gear}`, 96, 76);
              dTex.needsUpdate = true;
            };
            drawReadout(0, "D1", true);
            parts.custom.renderEndeavourCluster = (_p, sim, dt) => {
              const engOn = !!(sim && sim.drivetrain && sim.drivetrain.engineRunning);
              const hlOn = !!(sim && sim.lighting && sim.lighting.headlights > 0);
              const stepDt = Math.min(0.05, dt || 0.016);
              tSec += stepDt;
              const alpha = 1 - Math.exp(-18 * stepDt);
              spdS += (Math.abs(sim && sim.speedKmh || 0) - spdS) * alpha;
              rpmS += ((engOn && sim.drivetrain ? sim.drivetrain.rpm : 0) - rpmS) * alpha;
              if (updateBmwRpmBars) updateBmwRpmBars(rpmS, engOn, tSec);
              const g = sim && sim.drivetrain ? sim.drivetrain.gear : 1;
              const gearStr = g === 0 ? "N" : (g < 0 ? "R" : `D${g}`);
              dMat.emissiveIntensity = engOn ? (hlOn ? 1.55 : 1.25) : 0.08;
              acc += stepDt;
              if (acc >= 0.04 && (Math.abs(spdS - lSpd) >= 0.4 || gearStr !== lGear)) {
                acc = 0; lSpd = spdS; lGear = gearStr;
                drawReadout(spdS, gearStr, engOn);
              }
            };
          }

          // Scorpio Classic-style red/blue emergency flasher pods behind kidney grille
          {
            const strobeGroup = new THREE.Group();
            const podGeo = new THREE.BoxGeometry(0.11, 0.042, 0.04);
            const ledGeo = new THREE.BoxGeometry(0.088, 0.024, 0.012);
            const housingMat = new THREE.MeshStandardMaterial({ color: 0x090b10, roughness: 0.5, metalness: 0.4 });
            const redLedMat = new THREE.MeshStandardMaterial({ color: 0x3a0505, emissive: new THREE.Color(0xff1414), emissiveIntensity: 0, roughness: 0.15 });
            const blueLedMat = new THREE.MeshStandardMaterial({ color: 0x05153a, emissive: new THREE.Color(0x1e7bff), emissiveIntensity: 0, roughness: 0.15 });
            const glowCanvas = document.createElement("canvas");
            glowCanvas.width = 64; glowCanvas.height = 64;
            const gCtx = glowCanvas.getContext("2d");
            const grad = gCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
            grad.addColorStop(0, "rgba(255,255,255,0.95)");
            grad.addColorStop(0.45, "rgba(255,255,255,0.42)");
            grad.addColorStop(1, "rgba(255,255,255,0)");
            gCtx.fillStyle = grad; gCtx.fillRect(0, 0, 64, 64);
            const glowTex = new THREE.CanvasTexture(glowCanvas);
            const redGlowMat = new THREE.MeshBasicMaterial({ map: glowTex, color: 0xff2222, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
            const blueGlowMat = new THREE.MeshBasicMaterial({ map: glowTex, color: 0x2288ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
            const glowGeo = new THREE.PlaneGeometry(0.38, 0.22);
            const makeStrobePod = (xPos, ledMat, glowMat) => {
              const pod = new THREE.Group();
              pod.position.set(xPos, 0.18, -2.18);
              const housing = new THREE.Mesh(podGeo, housingMat);
              const led = new THREE.Mesh(ledGeo, ledMat);
              led.position.z = -0.015;
              const glow = new THREE.Mesh(glowGeo, glowMat);
              glow.position.z = -0.026; glow.rotation.y = Math.PI;
              pod.add(housing, led, glow);
              strobeGroup.add(pod);
            };
            makeStrobePod(-0.18, redLedMat, redGlowMat);
            makeStrobePod(0.18, blueLedMat, blueGlowMat);
            const strobeLight = new THREE.PointLight(0xff1a1a, 0, 8.5, 1.8);
            strobeLight.position.set(0, 0.18, -2.35);
            strobeGroup.add(strobeLight);
            rawScene.add(strobeGroup);
            parts.custom.policeStrobe = { redMat: redLedMat, blueMat: blueLedMat, redGlow: redGlowMat, blueGlow: blueGlowMat, pointLight: strobeLight };
          }

          if (typeof onReady === "function") onReady(parts);
          resolve(parts);
        },
        (err) => {
          setModelLoadStatus("Failed to load BMW M4 — please refresh", 100);
          console.error("Failed to load bmw_m4:", err);
          reject(err);
        }
      );
    });
    return parts;
  }

  function buildMarutiBrezzaModel(carRoot, spec, assets, onReady) {
    const buildGen = _buildGeneration;
    const L = spec.chassis.wheelbase;
    const wf = spec.chassis.frontWeightBias;
    const a = L * (1 - wf);
    const b = L * wf;
    const cgH = spec.chassis.cgHeight;
    const len = spec.style.length;

    const bodyTiltGroup = new THREE.Group();
    bodyTiltGroup.position.set(0, 0.064, -0.055);
    carRoot.add(bodyTiltGroup);

    const corners = [0, 1, 2, 3].map(() => ({
      hubGroup: new THREE.Group(),
      knuckleYaw: new THREE.Group(),
      knuckleCamber: new THREE.Group(),
      spinGroup: new THREE.Group(),
      rotorMat: new THREE.MeshStandardMaterial({ color: 0x565e69 }),
    }));
    const tf = spec.chassis.trackFront * 0.5;
    const tr = spec.chassis.trackRear * 0.5;
    const cornerPos = [
      { x: -tf, y: spec.tires.front.radiusM - cgH, z: -b },
      { x:  tf, y: spec.tires.front.radiusM - cgH, z: -b },
      { x: -tr, y: spec.tires.rear.radiusM - cgH,  z:  a },
      { x:  tr, y: spec.tires.rear.radiusM - cgH,  z:  a },
    ];
    for (let i = 0; i < 4; i++) {
      corners[i].hubGroup.position.set(cornerPos[i].x, cornerPos[i].y, cornerPos[i].z);
      corners[i].spinGroup.position.y = 0.052;
      corners[i].spinGroup.scale.set(1.140, 1.140, 1.140);
      corners[i].hubGroup.add(corners[i].knuckleYaw);
      corners[i].knuckleYaw.add(corners[i].knuckleCamber);
      corners[i].knuckleCamber.add(corners[i].spinGroup);
      carRoot.add(corners[i].hubGroup);
    }

    const attachments = createAttachmentGroup(cgH);
    carRoot.add(attachments.group);

    const shadowProxyGrp = new THREE.Group();
    const shadowProxyMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    const proxyHull = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.60, len * 0.86), shadowProxyMat);
    proxyHull.position.set(0, 0.68 - cgH, 0.0);
    proxyHull.castShadow = true;
    shadowProxyGrp.add(proxyHull);
    carRoot.add(shadowProxyGrp);

    const aoShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.25, len + 0.55),
      new THREE.MeshBasicMaterial({ map: assets && assets.aoBlobTex ? assets.aoBlobTex : null, transparent: true, opacity: 0.78, depthWrite: false })
    );
    aoShadow.rotation.x = -Math.PI / 2;
    aoShadow.position.set(0, 0.025 - cgH, 0.0);
    aoShadow.visible = false;
    carRoot.add(aoShadow);

    const mechFrameGroup = new THREE.Group();
    mechFrameGroup.visible = false;
    carRoot.add(mechFrameGroup);

    const wireOverlay = new THREE.Group();
    wireOverlay.visible = false;
    carRoot.add(wireOverlay);

    const shellMeshes = [], glassMeshes = [], interiorMeshes = [];
    const headMats = [], drlMats = [], brakeMats = [], tailMats = [], revMats = [], indLeftMats = [], indRightMats = [];

    let _readyPromise = null;
    const parts = {
      bodyTiltGroup,
      corners,
      baseWheelRadius: spec.tires.front.radiusM,
      specWidthMm: Math.round((spec.tires.front.widthM || 0.215) * 1000),
      shellMeshes,
      glassMeshes,
      interiorMeshes,
      shadowProxyGrp,
      aoShadow,
      mechFrameGroup,
      wireOverlay,
      attachments,
      headLightMat: headMats,
      drlMat: drlMats,
      brakeLightMat: brakeMats,
      tailLightMat: tailMats,
      reverseLightMat: revMats,
      indLeftMat: indLeftMats,
      indRightMat: indRightMats,
      steeringWheel: null,
      steeringAxis: "z",
      steeringDir: -1,
      gearStickGroup: new THREE.Group(),
      bodyPaintMat: null,
      skipSetupWheelScale: true,
      lockWheelConfig: true,
      readyPromise: () => _readyPromise,
      custom: {},
    };

    const loader = new THREE.GLTFLoader();
    carRoot.visible = false;
    setModelLoadStatus("Loading MARUTI BREZZA 3D model: 0%", 2);
    _readyPromise = new Promise((resolve, reject) => {
      loadGlbResilient(
        loader,
        "assets/vehicles/maruti_brezza.glb",
        "MARUTI BREZZA",
        33758136,
        (gltf) => {
          setModelLoadStatus("Installing Brezza Vossen alloys...", 94);
          if (buildGen !== _buildGeneration) { resolve(parts); return; }
          const rawScene = gltf.scene;
          bodyTiltGroup.add(rawScene);
          carRoot.updateMatrixWorld(true);

          const findExact = (name) => {
            let found = null;
            rawScene.traverse((o) => {
              if (!found && (o.name || "").toLowerCase() === name.toLowerCase()) found = o;
            });
            return found;
          };

          const wLF = findExact("wheel_lf_wheel");
          const wRF = findExact("wheel_rf_wheel");
          const wLR = findExact("wheel_lr_wheel");
          const wRR = findExact("wheel_rr_wheel");
          const steerNode = findExact("steeringwheel");

          const wheelSet = new Set();
          for (const wn of [wLF, wRF, wLR, wRR]) {
            if (wn) wn.traverse((o) => wheelSet.add(o));
          }

          const envTex = assets && assets.envTex ? assets.envTex : null;
          const bodyPaintMat = new THREE.MeshPhysicalMaterial({
            color: new THREE.Color(spec.color || "#f8fafc"),
            metalness: 0.22,
            roughness: 0.14,
            clearcoat: 1.0,
            clearcoatRoughness: 0.05,
            envMap: envTex,
            envMapIntensity: 1.40,
            side: THREE.DoubleSide,
          });
          bodyPaintMat.userData = { scorpioS11DeepGlossBlack: true };

          const glassFrontMat = new THREE.MeshPhysicalMaterial({
            color: 0x162230,
            metalness: 0.04,
            roughness: 0.06,
            clearcoat: 1.0,
            clearcoatRoughness: 0.04,
            transparent: true,
            opacity: 0.34,
            depthWrite: false,
            envMap: envTex,
            envMapIntensity: 1.35,
            side: THREE.DoubleSide,
          });
          const glassExtMat = new THREE.MeshPhysicalMaterial({
            color: 0xdbeafe,
            metalness: 0.06,
            roughness: 0.04,
            clearcoat: 1.0,
            transparent: true,
            opacity: 0.22,
            depthWrite: false,
            envMap: envTex,
            envMapIntensity: 1.5,
            side: THREE.FrontSide,
          });
          const tailGlassMat = new THREE.MeshPhysicalMaterial({
            color: 0x7f1d1d,
            metalness: 0.10,
            roughness: 0.08,
            clearcoat: 1.0,
            transparent: true,
            opacity: 0.50,
            depthWrite: false,
            envMap: envTex,
            envMapIntensity: 1.5,
            side: THREE.FrontSide,
          });
          const drlLedMat = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            emissive: new THREE.Color(0xf8fafc),
            emissiveIntensity: 2.2,
            roughness: 0.14,
            metalness: 0.05,
            toneMapped: false,
            side: THREE.DoubleSide,
          });
          const hideMat = new THREE.MeshBasicMaterial({ visible: false });

          const makeLightClone = (origMat, hex, baseHex) => {
            const cm = origMat.clone();
            cm.vertexColors = false;
            if (cm.map) cm.emissiveMap = cm.map;
            if (baseHex !== undefined) cm.color.setHex(baseHex);
            cm.emissive = new THREE.Color(hex);
            cm.emissiveIntensity = 0;
            cm.roughness = 0.16;
            cm.metalness = 0.20;
            cm.side = THREE.DoubleSide;
            return cm;
          };

          const handleMat = (obj, m, pName) => {
            const mName = (m.name || "").toLowerCase();
            const sd = (m.userData && m.userData.samplers && m.userData.samplers.DiffuseSampler || "").toLowerCase();
            if (mName === "vehicle_paint1" && pName !== "steeringwheel") return bodyPaintMat;
            if (mName === "vehicle_licenseplate") return hideMat;
            if (sd === "script_rt_dials_race" || sd === "digialpha") return hideMat;
            if (mName === "vehicle_dash_emissive") {
              const dm = m.clone();
              dm.vertexColors = false;
              dm.color.setHex(0xffffff);
              dm.emissive = new THREE.Color(0xffffff);
              if (dm.map) dm.emissiveMap = dm.map;
              dm.emissiveIntensity = 0.60;
              dm.roughness = 0.35;
              dm.metalness = 0.05;
              dm.side = THREE.DoubleSide;
              dm.needsUpdate = true;
              return dm;
            }
            if (mName === "vehicle_vehglass" || mName === "vehicle_vehglass_inner") {
              const isWindow = pName === "windscreen" || pName === "glass1" || pName === "glass2" || pName === "glass4" || pName === "bootglass";
              if (isWindow) {
                obj.renderOrder = 4;
                parts.glassMeshes.push(obj);
                return glassFrontMat;
              }
              obj.renderOrder = 4;
              const isRearLens = pName.startsWith("glassrear") || pName === "bootglass1" || pName === "bootglass2";
              return isRearLens ? tailGlassMat : glassExtMat;
            }
            if (mName === "vehicle_lightsemissive") {
              if (pName === "extralight_1" || pName === "extralight_2") {
                if (!drlMats.includes(drlLedMat)) drlMats.push(drlLedMat);
                return drlLedMat;
              }
              if (pName.startsWith("headlight")) {
                const lm = makeLightClone(m, 0xfff4d6); headMats.push(lm); return lm;
              }
              if (pName.startsWith("brakelight")) {
                const lm = makeLightClone(m, 0xe60000, 0x990c12); brakeMats.push(lm); return lm;
              }
              if (pName === "bootlights") {
                const lm = makeLightClone(m, 0xe60000, 0x990c12); tailMats.push(lm); brakeMats.push(lm); return lm;
              }
              if (pName.startsWith("reversinglight")) {
                const lm = makeLightClone(m, 0xffffff, 0xcbd5e1); revMats.push(lm); return lm;
              }
              if (pName === "indicator_lf" || pName === "indicator_lr") {
                const lm = makeLightClone(m, 0xff9800, 0xb45309); indLeftMats.push(lm); return lm;
              }
              if (pName === "indicator_rf" || pName === "indicator_rr") {
                const lm = makeLightClone(m, 0xff9800, 0xb45309); indRightMats.push(lm); return lm;
              }
            }
            if (m.roughness !== undefined) {
              m.vertexColors = false;
              if (pName === "steeringwheel" && !m.map && m.color) {
                m.color.setHex(0x1b1d22);
              }
              if (envTex) { m.envMap = envTex; m.envMapIntensity = 0.85; }
              m.side = THREE.DoubleSide;
              m.needsUpdate = true;
            }
            return m;
          };

          parts.bodyPaintMat = bodyPaintMat;
          parts.custom = {
            paintMat: bodyPaintMat,
            stealthMat: bodyPaintMat,
            clearGlassMat: glassFrontMat,
            glassMats: [glassFrontMat],
            envReflectiveMats: [bodyPaintMat, glassFrontMat, glassExtMat],
            interiorMats: [],
          };

          rawScene.traverse((obj) => {
            if (wheelSet.has(obj)) {
              if (!obj.isMesh || !obj.material) return;
              obj.castShadow = false;
              obj.receiveShadow = false;
              if (Array.isArray(obj.material)) obj.material = obj.material.map((m) => handleMat(obj, m, "wheel"));
              else obj.material = handleMat(obj, obj.material, "wheel");
              return;
            }
            const nm = (obj.name || "").toLowerCase();
            if (nm.startsWith("phys_wheel") || nm.includes("lowlod") || nm === "chassis_dummy") {
              obj.visible = false;
              return;
            }
            if (!obj.isMesh || !obj.material) return;
            obj.castShadow = false;
            obj.receiveShadow = false;
            let pName = nm, cur = obj;
            while (cur && cur !== rawScene) {
              const cn = (cur.name || "").toLowerCase();
              if (
                cn.startsWith("headlight") || cn.startsWith("brakelight") || cn === "bootlights" ||
                cn.startsWith("reversinglight") || cn.startsWith("indicator_") || cn === "extralight_1" ||
                cn === "extralight_2" || cn === "windscreen" || cn === "glass1" || cn === "glass2" ||
                cn === "glass4" || cn.startsWith("bootglass") || cn.startsWith("glassrear") ||
                cn === "lightsglass" || cn === "fogglass" || cn === "steeringwheel" || cn === "dials"
              ) { pName = cn; break; }
              cur = cur.parent;
            }
            if (Array.isArray(obj.material)) obj.material = obj.material.map((m) => handleMat(obj, m, pName));
            else obj.material = handleMat(obj, obj.material, pName);
            if (pName.startsWith("interior") || pName === "steeringwheel" || pName === "dials" || pName.startsWith("seat")) {
              parts.interiorMeshes.push(obj);
            } else if (parts.glassMeshes.indexOf(obj) === -1) {
              parts.shellMeshes.push(obj);
            }
          });

          const mountWheel = (wNode, idx, targetRadius) => {
            if (!wNode) return;
            const origSignX = wNode.scale.x < 0 ? -1 : 1;
            if (wNode.parent) wNode.parent.remove(wNode);
            wNode.position.set(0, 0, 0);
            wNode.rotation.set(0, 0, 0);
            wNode.scale.set(origSignX, 1, 1);
            let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9, minZ = 1e9, maxZ = -1e9;
            wNode.traverse((o) => {
              if (o.isMesh && o.geometry) {
                if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
                const bb = o.geometry.boundingBox;
                if (bb) {
                  minX = Math.min(minX, bb.min.x); maxX = Math.max(maxX, bb.max.x);
                  minY = Math.min(minY, bb.min.y); maxY = Math.max(maxY, bb.max.y);
                  minZ = Math.min(minZ, bb.min.z); maxZ = Math.max(maxZ, bb.max.z);
                }
              }
            });
            const cx = isFinite(minX) ? (minX + maxX) * 0.5 : 0;
            const cy = isFinite(minY) ? (minY + maxY) * 0.5 : 0;
            const cz = isFinite(minZ) ? (minZ + maxZ) * 0.5 : 0;
            const rawR = isFinite(minY) ? Math.max(maxY - minY, maxZ - minZ) * 0.5 : targetRadius;
            const s = rawR > 0.05 ? (targetRadius / rawR) : 1.0;
            wNode.scale.set(origSignX * s, s, s);
            wNode.position.set(-cx * origSignX * s, -cy * s, -cz * s);
            const c = parts.corners[idx];
            if (c && c.spinGroup) c.spinGroup.add(wNode);
          };
          mountWheel(wLF, 0, spec.tires.front.radiusM);
          mountWheel(wRF, 1, spec.tires.front.radiusM);
          mountWheel(wLR, 2, spec.tires.rear.radiusM);
          mountWheel(wRR, 3, spec.tires.rear.radiusM);

          if (steerNode && steerNode.parent) {
            // Exact rim center & column normal from maruti_brezza.glb node[82] prim[6]
            const swTilt = new THREE.Group();
            swTilt.position.set(0.3547, 0.4921, -0.3181);
            swTilt.rotation.x = -0.4662;
            const swSpin = new THREE.Group();
            swTilt.add(swSpin);
            steerNode.parent.add(swTilt);
            swSpin.attach(steerNode);
            parts.steeringWheel = swSpin;
            parts.steeringAxis = "z";
            parts.steeringDir = 1;
          }

          // 2020-2022 Maruti Vitara Brezza Petrol ZXi+ Instrument Cluster + Physical 3D Needles
          {
            const dialTilt = -0.3956;
            const bCan = document.createElement("canvas");
            bCan.width = 1024; bCan.height = 384;
            const bCtx = bCan.getContext("2d");
            const bTex = new THREE.CanvasTexture(bCan);
            bTex.colorSpace = THREE.SRGBColorSpace;
            bTex.anisotropy = 8;
            const bMat = new THREE.MeshStandardMaterial({
              map: bTex,
              emissiveMap: bTex,
              emissive: new THREE.Color(0xffffff),
              emissiveIntensity: 1.35,
              roughness: 0.28,
              metalness: 0.05,
              toneMapped: false,
            });
            const bPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.295, 0.106), bMat);
            bPlane.position.set(0.3513, 0.4805, -0.6485);
            bPlane.rotation.x = dialTilt;
            rawScene.add(bPlane);
            parts.interiorMeshes.push(bPlane);

            const drawBrezzaFace = (gearStr, spdVal, engOn) => {
              bCtx.fillStyle = "#070a10";
              bCtx.fillRect(0, 0, 1024, 384);

              const drawGauge = (cx, cy, rx, ry, maxVal, majorStep, minorDivs, unitLbl, isRpm) => {
                const sqPt = (rScale, ang) => {
                  const ca = Math.cos(ang), sa = Math.sin(ang);
                  const n = 3.4;
                  const denom = Math.pow(Math.pow(Math.abs(ca), n) + Math.pow(Math.abs(sa), n), 1 / n) || 1;
                  return [cx + (rx * rScale * ca) / denom, cy + (ry * rScale * sa) / denom];
                };
                const traceSquircle = (rScale, a0 = 0, a1 = Math.PI * 2, steps = 96) => {
                  bCtx.beginPath();
                  for (let i = 0; i <= steps; i++) {
                    const a = a0 + (a1 - a0) * (i / steps);
                    const [px, py] = sqPt(rScale, a);
                    if (i === 0) bCtx.moveTo(px, py);
                    else bCtx.lineTo(px, py);
                  }
                  if (Math.abs(a1 - a0 - Math.PI * 2) < 0.01) bCtx.closePath();
                };

                // Squircle dial face (2020-2022 Vitara Brezza ZXi+ factory shape)
                const bgGrad = bCtx.createRadialGradient(cx, cy, rx * 0.1, cx, cy, rx * 1.1);
                bgGrad.addColorStop(0, "#101622");
                bgGrad.addColorStop(0.75, "#090d14");
                bgGrad.addColorStop(1, "#05070b");
                traceSquircle(1.02);
                bCtx.fillStyle = bgGrad;
                bCtx.fill();

                // Outer metallic chrome squircle bezel + subtle Suzuki ambient blue ring
                traceSquircle(1.03);
                bCtx.strokeStyle = "#cbd5e1";
                bCtx.lineWidth = 4;
                bCtx.stroke();

                traceSquircle(0.96);
                bCtx.strokeStyle = engOn ? "rgba(56, 189, 248, 0.32)" : "rgba(30, 41, 59, 0.15)";
                bCtx.lineWidth = 2.5;
                bCtx.stroke();

                const startA = Math.PI * 0.75, sweepA = Math.PI * 1.5;
                const majors = Math.round(maxVal / majorStep);
                const totalTicks = majors * minorDivs;
                bCtx.font = "bold 22px system-ui, sans-serif";
                bCtx.textAlign = "center";
                bCtx.textBaseline = "middle";

                if (isRpm) {
                  const redStart = startA + sweepA * 0.775;
                  traceSquircle(0.91, redStart, startA + sweepA, 28);
                  bCtx.strokeStyle = "#ef4444";
                  bCtx.lineWidth = 5;
                  bCtx.stroke();
                }

                for (let t = 0; t <= totalTicks; t++) {
                  const frac = t / totalTicks;
                  const a = startA + sweepA * frac;
                  const isMaj = (t % minorDivs) === 0;
                  const inRed = isRpm && frac >= 0.775; // 6.2k - 8k redline
                  const [x1, y1] = sqPt(isMaj ? 0.80 : 0.86, a);
                  const [x2, y2] = sqPt(0.94, a);
                  bCtx.strokeStyle = inRed ? "#ef4444" : (engOn ? "#f8fafc" : "#64748b");
                  bCtx.lineWidth = isMaj ? 3.8 : 1.8;
                  bCtx.beginPath();
                  bCtx.moveTo(x1, y1);
                  bCtx.lineTo(x2, y2);
                  bCtx.stroke();

                  if (isMaj) {
                    const num = Math.round(frac * maxVal);
                    const [tx, ty] = sqPt(0.65, a);
                    bCtx.fillStyle = inRed ? "#ef4444" : (engOn ? "#f8fafc" : "#64748b");
                    bCtx.fillText(String(num), tx, ty);
                  }
                }
                bCtx.fillStyle = "#94a3b8";
                bCtx.font = "bold 15px system-ui, sans-serif";
                bCtx.fillText(unitLbl, cx, cy + ry * 0.56);
              };

              // Left: 0-8 x1000 RPM (x = 0.2734 -> canvas cx = 242), Right: 0-220 km/h (x = 0.4292 -> canvas cx = 782)
              drawGauge(242, 192, 166, 148, 8, 1, 5, "x1000 RPM", true);
              drawGauge(782, 192, 166, 148, 220, 20, 2, "km/h", false);

              // Center MID display
              bCtx.fillStyle = "#0b1220";
              bCtx.fillRect(436, 56, 152, 272);
              bCtx.strokeStyle = engOn ? "#334155" : "#1e293b";
              bCtx.lineWidth = 2;
              bCtx.strokeRect(436, 56, 152, 272);
              if (engOn) {
                bCtx.fillStyle = "#38bdf8";
                bCtx.font = "bold 40px system-ui, sans-serif";
                bCtx.textAlign = "center";
                bCtx.fillText(gearStr, 512, 122);
                bCtx.fillStyle = "#f8fafc";
                bCtx.font = "bold 48px system-ui, sans-serif";
                bCtx.fillText(String(Math.round(spdVal)), 512, 202);
                bCtx.fillStyle = "#94a3b8";
                bCtx.font = "bold 16px system-ui, sans-serif";
                bCtx.fillText("km/h", 512, 236);
                // Fuel & Temp bars
                bCtx.fillStyle = "#22c55e"; bCtx.fillRect(454, 286, 50, 8);
                bCtx.fillStyle = "#38bdf8"; bCtx.fillRect(520, 286, 50, 8);
                bCtx.fillStyle = "#94a3b8"; bCtx.font = "bold 12px system-ui, sans-serif";
                bCtx.fillText("FUEL", 479, 310);
                bCtx.fillText("TEMP", 545, 310);
              }
              bTex.needsUpdate = true;
            };
            drawBrezzaFace("D1", 0, true);

            // Physical 3D Needles (tapered red blade + white spine + dark cap + silver ring)
            const needleBladeMat = new THREE.MeshStandardMaterial({
              color: 0xff2e1f,
              emissive: new THREE.Color(0xff2e1f),
              emissiveIntensity: 1.15,
              roughness: 0.24,
              metalness: 0.1,
            });
            const needleTipMat = new THREE.MeshStandardMaterial({
              color: 0xffffff,
              emissive: new THREE.Color(0xffffff),
              emissiveIntensity: 0.95,
              roughness: 0.2,
              metalness: 0.1,
            });
            const capMat = new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.35, metalness: 0.45 });
            const ringMat = new THREE.MeshStandardMaterial({ color: 0xb8bec8, roughness: 0.22, metalness: 0.82 });

            const startAng = (135 * Math.PI) / 180;
            const sweepAng = (270 * Math.PI) / 180;
            const makeBrezzaNeedle = (cx, cy, cz) => {
              const holder = new THREE.Group();
              holder.position.set(cx, cy, cz);
              holder.rotation.x = dialTilt;
              const pivot = new THREE.Group();
              pivot.rotation.z = startAng;
              const bladeShape = new THREE.Shape();
              bladeShape.moveTo(-0.0015, -0.0065);
              bladeShape.lineTo(0.0015, -0.0065);
              bladeShape.lineTo(0.00045, 0.0365);
              bladeShape.lineTo(-0.00045, 0.0365);
              bladeShape.closePath();
              const blade = new THREE.Mesh(new THREE.ShapeGeometry(bladeShape), needleBladeMat);
              blade.position.z = 0.0014;
              pivot.add(blade);
              const spine = new THREE.Mesh(new THREE.PlaneGeometry(0.0006, 0.028), needleTipMat);
              spine.position.set(0, 0.021, 0.0018);
              pivot.add(spine);
              const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.0058, 0.0064, 0.0024, 24), capMat);
              cap.rotation.x = Math.PI / 2;
              cap.position.z = 0.0020;
              pivot.add(cap);
              const ring = new THREE.Mesh(new THREE.RingGeometry(0.0058, 0.0070, 24), ringMat);
              ring.position.z = 0.0024;
              pivot.add(ring);
              holder.add(pivot);
              rawScene.add(holder);
              parts.interiorMeshes.push(blade, spine, cap, ring);
              return pivot;
            };

            const rpmPivot = makeBrezzaNeedle(0.2734, 0.4805, -0.6462);
            const speedPivot = makeBrezzaNeedle(0.4292, 0.4805, -0.6462);

            let rpmS = 0, spdS = 0, acc = 0, lSpd = -1, lGear = "", lEng = null;
            parts.custom.renderEndeavourCluster = (_p, sim, dt) => {
              const engOn = !!(sim && sim.drivetrain && sim.drivetrain.engineRunning);
              const hlOn = !!(sim && sim.lighting && sim.lighting.headlights > 0);
              const stepDt = Math.min(0.05, dt || 0.016);
              const alpha = 1 - Math.exp(-16 * stepDt);
              const tgtRpm = engOn && sim.drivetrain ? Math.max(0, Math.min(1, (sim.drivetrain.rpm || 0) / 8000)) : 0;
              const tgtSpd = Math.max(0, Math.min(1, Math.abs(sim && sim.speedKmh || 0) / 220));
              rpmS += (tgtRpm - rpmS) * alpha;
              spdS += (tgtSpd - spdS) * alpha;

              rpmPivot.rotation.z = startAng - rpmS * sweepAng;
              speedPivot.rotation.z = startAng - spdS * sweepAng;
              needleBladeMat.emissiveIntensity = engOn ? (hlOn ? 1.40 : 1.15) : 0.10;
              needleTipMat.emissiveIntensity = engOn ? (hlOn ? 1.25 : 0.95) : 0.08;
              bMat.emissiveIntensity = engOn ? (hlOn ? 1.60 : 1.30) : 0.12;

              const g = sim && sim.drivetrain ? sim.drivetrain.gear : 1;
              const gearStr = g === 0 ? "N" : (g < 0 ? "R" : `D${g}`);
              const spdDisp = Math.round(Math.abs(sim && sim.speedKmh || 0));
              acc += stepDt;
              if (acc >= 0.06 && (Math.abs(spdDisp - lSpd) >= 1 || gearStr !== lGear || engOn !== lEng)) {
                acc = 0; lSpd = spdDisp; lGear = gearStr; lEng = engOn;
                drawBrezzaFace(gearStr, spdDisp, engOn);
              }
            };
          }

          // Brezza central black front grille red/blue LED flasher modules (4-pod symmetrical)
          {
            const strobeGroup = new THREE.Group();
            const podGeo = new THREE.BoxGeometry(0.105, 0.028, 0.020);
            const ledCellGeo = new THREE.BoxGeometry(0.018, 0.014, 0.008);
            const lensGeo = new THREE.BoxGeometry(0.096, 0.020, 0.004);
            const housingMat = new THREE.MeshStandardMaterial({ color: 0x090b10, roughness: 0.45, metalness: 0.45 });
            const lensMat = new THREE.MeshStandardMaterial({
              color: 0xdbeafe,
              roughness: 0.12,
              metalness: 0.10,
              transparent: true,
              opacity: 0.28,
              depthWrite: false,
            });
            const redLedMat = new THREE.MeshStandardMaterial({ color: 0x3a0505, emissive: new THREE.Color(0xff1414), emissiveIntensity: 0, roughness: 0.15, toneMapped: false });
            const blueLedMat = new THREE.MeshStandardMaterial({ color: 0x05153a, emissive: new THREE.Color(0x1e7bff), emissiveIntensity: 0, roughness: 0.15, toneMapped: false });
            const glowCanvas = document.createElement("canvas");
            glowCanvas.width = 64; glowCanvas.height = 64;
            const gCtx = glowCanvas.getContext("2d");
            const grad = gCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
            grad.addColorStop(0, "rgba(255,255,255,0.95)");
            grad.addColorStop(0.45, "rgba(255,255,255,0.38)");
            grad.addColorStop(1, "rgba(255,255,255,0)");
            gCtx.fillStyle = grad; gCtx.fillRect(0, 0, 64, 64);
            const glowTex = new THREE.CanvasTexture(glowCanvas);
            const redGlowMat = new THREE.MeshBasicMaterial({ map: glowTex, color: 0xff2222, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
            const blueGlowMat = new THREE.MeshBasicMaterial({ map: glowTex, color: 0x2288ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
            const glowGeo = new THREE.PlaneGeometry(0.22, 0.12);
            const ledOffsets = [-0.032, -0.011, 0.011, 0.032];
            const makeStrobePod = (xPos, zPos, ledMat, glowMat) => {
              const pod = new THREE.Group();
              pod.position.set(xPos, 0.295, zPos);
              const housing = new THREE.Mesh(podGeo, housingMat);
              pod.add(housing);
              for (let li = 0; li < ledOffsets.length; li++) {
                const cell = new THREE.Mesh(ledCellGeo, ledMat);
                cell.position.set(ledOffsets[li], 0, -0.009);
                pod.add(cell);
              }
              const lens = new THREE.Mesh(lensGeo, lensMat);
              lens.position.z = -0.013;
              pod.add(lens);
              const glow = new THREE.Mesh(glowGeo, glowMat);
              glow.position.z = -0.017; glow.rotation.y = Math.PI;
              pod.add(glow);
              strobeGroup.add(pod);
            };
            makeStrobePod(-0.29, -1.988, redLedMat, redGlowMat);
            makeStrobePod(-0.12, -2.002, redLedMat, redGlowMat);
            makeStrobePod(0.12, -2.002, blueLedMat, blueGlowMat);
            makeStrobePod(0.29, -1.988, blueLedMat, blueGlowMat);
            const strobeLight = new THREE.PointLight(0xff1a1a, 0, 5.5, 1.8);
            strobeLight.position.set(0, 0.295, -2.08);
            strobeGroup.add(strobeLight);
            rawScene.add(strobeGroup);
            parts.custom.policeStrobe = { redMat: redLedMat, blueMat: blueLedMat, redGlow: redGlowMat, blueGlow: blueGlowMat, pointLight: strobeLight };
          }

          // Replace Brezza wheels with bright polished silver Vossen alloys + matched low-profile tyre
          for (const wn of [wLF, wRF, wLR, wRR]) {
            if (!wn) continue;
            const oldMeshes = [];
            wn.traverse((o) => { if (o.isMesh) oldMeshes.push(o); });
            for (const om of oldMeshes) { if (om.parent) om.parent.remove(om); }
          }

          const installBrezzaVossen = () => new Promise((resAlloy) => {
            const applyVossen = (vGltf) => {
              if (buildGen !== _buildGeneration) { resAlloy(); return; }
              // Neutral studio chrome equirectangular envMap for bright polished silver Vossen spokes
              const cEnvCan = document.createElement("canvas");
              cEnvCan.width = 256;
              cEnvCan.height = 128;
              const ce = cEnvCan.getContext("2d");
              const skyG = ce.createLinearGradient(0, 0, 0, 66);
              skyG.addColorStop(0, "#747e8a");
              skyG.addColorStop(0.4, "#aeb8c4");
              skyG.addColorStop(0.78, "#e6ecf2");
              skyG.addColorStop(1, "#ffffff");
              ce.fillStyle = skyG;
              ce.fillRect(0, 0, 256, 66);
              ce.fillStyle = "#ffffff";
              ce.fillRect(18, 12, 68, 16);
              ce.fillRect(142, 10, 80, 18);
              ce.fillStyle = "#48505c";
              ce.fillRect(96, 18, 34, 14);
              const gndG = ce.createLinearGradient(0, 66, 0, 128);
              gndG.addColorStop(0, "#5c6470");
              gndG.addColorStop(0.45, "#424954");
              gndG.addColorStop(1, "#323842");
              ce.fillStyle = gndG;
              ce.fillRect(0, 66, 256, 62);
              const vossenEnvTex = new THREE.CanvasTexture(cEnvCan);
              vossenEnvTex.mapping = THREE.EquirectangularReflectionMapping;
              vossenEnvTex.colorSpace = THREE.SRGBColorSpace;

              const vossenSilverMat = new THREE.MeshPhysicalMaterial({
                color: 0xe6ebf2,
                metalness: 0.92,
                roughness: 0.14,
                clearcoat: 0.75,
                clearcoatRoughness: 0.06,
                envMap: vossenEnvTex,
                envMapIntensity: 1.5,
                side: THREE.DoubleSide,
              });

              const alloyTemplate = new THREE.Group();
              const vBox = new THREE.Box3();
              const vSize = new THREE.Vector3();
              const vMeshes = [];
              vGltf.scene.traverse((o) => {
                if (o.isMesh && o.geometry) vMeshes.push(o);
              });
              for (let mi = 0; mi < vMeshes.length; mi++) {
                const m = vMeshes[mi];
                m.geometry.computeBoundingBox();
                vBox.copy(m.geometry.boundingBox);
                vBox.getSize(vSize);
                const maxDim = Math.max(vSize.y, vSize.z);
                const cloneM = m.clone();
                cloneM.castShadow = false;
                cloneM.receiveShadow = false;
                if (maxDim > 0.90) {
                  // Matched low-profile tyre from wheel_spor_vossen2.glb (thinner sporty sidewall)
                  if (cloneM.material && cloneM.material.clone) {
                    const tm = cloneM.material.clone();
                    tm.vertexColors = false;
                    tm.color.setHex(0xe0e4ea);
                    tm.metalness = 0.03;
                    tm.roughness = 0.78;
                    if (envTex) { tm.envMap = envTex; tm.envMapIntensity = 0.32; }
                    tm.side = THREE.DoubleSide;
                    tm.needsUpdate = true;
                    cloneM.material = tm;
                  }
                } else if (mi === 0) {
                  // Drilled brake disc
                  if (cloneM.material && cloneM.material.clone) {
                    const bm = cloneM.material.clone();
                    bm.vertexColors = false;
                    bm.metalness = 0.75;
                    bm.roughness = 0.28;
                    bm.envMap = vossenEnvTex;
                    bm.envMapIntensity = 1.15;
                    bm.side = THREE.DoubleSide;
                    bm.needsUpdate = true;
                    cloneM.material = bm;
                  }
                } else if (mi === 1) {
                  // Vossen center cap emblem
                  if (cloneM.material && cloneM.material.clone) {
                    const cm = cloneM.material.clone();
                    cm.vertexColors = false;
                    cm.color.setHex(0xffffff);
                    cm.metalness = 0.45;
                    cm.roughness = 0.25;
                    cm.side = THREE.DoubleSide;
                    cm.needsUpdate = true;
                    cloneM.material = cm;
                  }
                } else {
                  // Bright polished silver across ALL Vossen spokes, barrel, lip & lug bolts (overrides zc_black)
                  cloneM.material = vossenSilverMat;
                }
                alloyTemplate.add(cloneM);
              }
              // Match exact original Brezza outer diameter (1.0194 * 0.7985 = 0.814m) & width (0.500 * 0.715 = 0.3575m)
              alloyTemplate.scale.set(0.715, 0.7985, 0.7985);
              alloyTemplate.position.set(-0.010, 0, 0);

              for (const wn of [wLF, wRF, wLR, wRR]) {
                if (!wn) continue;
                wn.add(alloyTemplate.clone(true));
              }
              resAlloy();
            };

            if (ApexSim._cachedBrezzaAlloyGltf) {
              applyVossen(ApexSim._cachedBrezzaAlloyGltf);
              return;
            }
            loader.load(
              "assets/vehicles/brezza_vossen_alloy.glb",
              (vGltf) => {
                ApexSim._cachedBrezzaAlloyGltf = vGltf;
                applyVossen(vGltf);
              },
              undefined,
              (err) => {
                console.warn("Brezza Vossen alloy load fallback:", err);
                resAlloy();
              }
            );
          });

          installBrezzaVossen().then(() => {
            setModelLoadStatus(null);
            if (buildGen !== _buildGeneration) { resolve(parts); return; }
            carRoot.visible = true;
            if (typeof onReady === "function") onReady(parts);
            resolve(parts);
          });
        },
        (err) => {
          setModelLoadStatus("Failed to load MARUTI BREZZA — please refresh", 100);
          console.error("Failed to load maruti_brezza:", err);
          reject(err);
        }
      );
    });
    return parts;
  }

  function buildSwaraj855Model(carRoot, spec, assets, onReady) {
    const buildGen = _buildGeneration;
    const L = spec.chassis.wheelbase;
    const wf = spec.chassis.frontWeightBias;
    const a = L * (1 - wf);
    const b = L * wf;
    const cgH = spec.chassis.cgHeight;
    const len = spec.style.length;

    const bodyTiltGroup = new THREE.Group();
    bodyTiltGroup.position.set(0, 0.790, -0.460);
    carRoot.add(bodyTiltGroup);

    const corners = [0, 1, 2, 3].map(() => ({
      hubGroup: new THREE.Group(),
      knuckleYaw: new THREE.Group(),
      knuckleCamber: new THREE.Group(),
      spinGroup: new THREE.Group(),
      rotorMat: new THREE.MeshStandardMaterial({ color: 0x3b3f46 }),
    }));
    const tf = spec.chassis.trackFront * 0.5;
    const tr = spec.chassis.trackRear * 0.5;
    const cornerPos = [
      { x: -tf, y: spec.tires.front.radiusM - cgH, z: -b },
      { x:  tf, y: spec.tires.front.radiusM - cgH, z: -b },
      { x: -tr, y: spec.tires.rear.radiusM - cgH,  z:  a },
      { x:  tr, y: spec.tires.rear.radiusM - cgH,  z:  a },
    ];
    for (let i = 0; i < 4; i++) {
      corners[i].hubGroup.position.set(cornerPos[i].x, cornerPos[i].y, cornerPos[i].z);
      corners[i].hubGroup.add(corners[i].knuckleYaw);
      corners[i].knuckleYaw.add(corners[i].knuckleCamber);
      corners[i].knuckleCamber.add(corners[i].spinGroup);
      carRoot.add(corners[i].hubGroup);
    }

    const attachments = createAttachmentGroup(cgH);
    carRoot.add(attachments.group);

    const shadowProxyGrp = new THREE.Group();
    const shadowProxyMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    const proxyHull = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.85, len * 0.82), shadowProxyMat);
    proxyHull.position.set(0, 0.92 - cgH, 0.15);
    proxyHull.castShadow = true;
    shadowProxyGrp.add(proxyHull);
    carRoot.add(shadowProxyGrp);

    const aoShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.30, len + 0.55),
      new THREE.MeshBasicMaterial({ map: assets && assets.aoBlobTex ? assets.aoBlobTex : null, transparent: true, opacity: 0.80, depthWrite: false })
    );
    aoShadow.rotation.x = -Math.PI / 2;
    aoShadow.position.set(0, 0.025 - cgH, 0.15);
    aoShadow.visible = false;
    carRoot.add(aoShadow);

    const mechFrameGroup = new THREE.Group();
    mechFrameGroup.visible = false;
    carRoot.add(mechFrameGroup);

    const wireOverlay = new THREE.Group();
    wireOverlay.visible = false;
    carRoot.add(wireOverlay);

    const shellMeshes = [], glassMeshes = [], interiorMeshes = [];
    const headMats = [], drlMats = [], brakeMats = [], tailMats = [], revMats = [], indLeftMats = [], indRightMats = [];

    let _readyPromise = null;
    const parts = {
      bodyTiltGroup,
      corners,
      skipSetupWheelScale: true,
      baseWheelRadius: spec.tires.rear.radiusM,
      specWidthMm: Math.round((spec.tires.rear.widthM || 0.46) * 1000),
      shellMeshes,
      glassMeshes,
      interiorMeshes,
      shadowProxyGrp,
      aoShadow,
      mechFrameGroup,
      wireOverlay,
      attachments,
      headLightMat: headMats,
      drlMat: drlMats,
      brakeLightMat: brakeMats,
      tailLightMat: tailMats,
      reverseLightMat: revMats,
      indLeftMat: indLeftMats,
      indRightMat: indRightMats,
      steeringWheel: null,
      steeringAxis: "z",
      steeringDir: -1,
      gearStickGroup: new THREE.Group(),
      bodyPaintMat: null,
      skipSetupWheelScale: true,
      lockWheelConfig: true,
      readyPromise: () => _readyPromise,
      custom: {},
    };

    const loader = new THREE.GLTFLoader();
    carRoot.visible = false;
    setModelLoadStatus("Loading SWARAJ 855 3D model: 0%", 2);
    _readyPromise = new Promise((resolve, reject) => {
      loadGlbResilient(
        loader,
        "assets/vehicles/swaraj_855.glb",
        "SWARAJ 855",
        21237812,
        (gltf) => {
          setModelLoadStatus("Preparing SWARAJ 855...", 94);
          if (buildGen !== _buildGeneration) { resolve(parts); return; }
          const rawScene = gltf.scene;
          const glbScale = 0.9212;
          rawScene.scale.set(glbScale, glbScale, glbScale);
          rawScene.position.set(0.1115 * glbScale, 0, 0.3448);
          bodyTiltGroup.add(rawScene);
          carRoot.updateMatrixWorld(true);

          const findExact = (name) => {
            let found = null;
            rawScene.traverse((o) => {
              if (!found && (o.name || "").toLowerCase() === name.toLowerCase()) found = o;
            });
            return found;
          };

          const wLF = findExact("wheel_lf");
          const wRF = findExact("wheel_rf");
          const wLR = findExact("wheel_lr");
          const wRR = findExact("wheel_rr");
          const steerNode = findExact("steeringwheel");

          const wheelSet = new Set();
          for (const wn of [wLF, wRF, wLR, wRR]) {
            if (wn) wn.traverse((o) => wheelSet.add(o));
          }

          const envTex = assets && assets.envTex ? assets.envTex : null;
          const bodyPaintMat = new THREE.MeshPhysicalMaterial({
            color: new THREE.Color(spec.color || "#b91c1c"),
            metalness: 0.12,
            roughness: 0.36,
            clearcoat: 0.32,
            clearcoatRoughness: 0.24,
            envMap: envTex,
            envMapIntensity: 0.85,
            side: THREE.DoubleSide,
          });
          const creamMat = new THREE.MeshPhysicalMaterial({
            color: 0xefe9d8,
            metalness: 0.08,
            roughness: 0.40,
            clearcoat: 0.22,
            clearcoatRoughness: 0.28,
            envMap: envTex,
            envMapIntensity: 0.75,
            side: THREE.DoubleSide,
          });
          const rimCreamMat = new THREE.MeshPhysicalMaterial({
            color: 0xefe9d8,
            metalness: 0.14,
            roughness: 0.38,
            clearcoat: 0.20,
            envMap: envTex,
            envMapIntensity: 0.75,
            side: THREE.DoubleSide,
          });
          const tyreMat = new THREE.MeshStandardMaterial({
            color: 0x181a1d,
            metalness: 0.02,
            roughness: 0.88,
            side: THREE.DoubleSide,
          });
          const darkSteelMat = new THREE.MeshStandardMaterial({
            color: 0x1c1f24,
            metalness: 0.38,
            roughness: 0.62,
            side: THREE.DoubleSide,
          });

          const makeLightClone = (origMat, hex, baseHex) => {
            const cm = origMat.clone();
            cm.vertexColors = false;
            if (cm.map) cm.emissiveMap = cm.map;
            if (baseHex !== undefined) cm.color.setHex(baseHex);
            cm.emissive = new THREE.Color(hex);
            cm.emissiveIntensity = 0;
            cm.roughness = 0.20;
            cm.metalness = 0.15;
            cm.side = THREE.DoubleSide;
            return cm;
          };

          const handleMat = (obj, m, pName) => {
            if (!m) return m;
            const mName = (m.name || "").toLowerCase();
            if (pName === "chass4" || pName === "extra_4") return darkSteelMat;
            if (pName === "as" || pName === "pk") {
              const hl = makeLightClone(m, 0xfff1c9, 0xfff6dc);
              headMats.push(hl);
              drlMats.push(hl);
              return hl;
            }
            if (pName === "indicator_lf" || pName === "indicator_lr") {
              const il = makeLightClone(m, 0xff9800, 0x7c4400);
              indLeftMats.push(il);
              return il;
            }
            if (pName === "indicator_rf" || pName === "indicator_rr") {
              const ir = makeLightClone(m, 0xff9800, 0x7c4400);
              indRightMats.push(ir);
              return ir;
            }
            if (pName === "brakelight_l" || pName === "brakelight_r") {
              const bm = makeLightClone(m, 0xff1e1e, 0x550606);
              brakeMats.push(bm);
              tailMats.push(bm);
              return bm;
            }
            if (pName === "reversinglight_l" || pName === "reversinglight_r") {
              const rm = makeLightClone(m, 0xffffff, 0x9ca3af);
              revMats.push(rm);
              return rm;
            }
            if (pName === "extra_2" && mName === "vehicle_decal") {
              return bodyPaintMat;
            }
            if (mName === "vehicle_paint1") {
              if (pName === "sw body" && obj.geometry) {
                if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
                const bb = obj.geometry.boundingBox;
                if (bb && bb.max.z < -1.45) return creamMat;
              }
              return bodyPaintMat;
            }
            const nm = m.clone();
            nm.vertexColors = false;
            nm.side = THREE.DoubleSide;
            if (nm.roughness > 0.7) nm.roughness = 0.65;
            if (envTex) { nm.envMap = envTex; nm.envMapIntensity = 0.55; }
            return nm;
          };

          parts.bodyPaintMat = bodyPaintMat;

          rawScene.traverse((obj) => {
            const rawName = (obj.name || "").toLowerCase();
            if (rawName === "ak 47" || rawName === "mirror") {
              obj.visible = false;
              return;
            }
            if (!obj.isMesh) return;
            obj.castShadow = false;
            obj.receiveShadow = true;
            if (wheelSet.has(obj)) return;
            let pName = (obj.name || "").toLowerCase();
            let cur = obj;
            while (cur && cur !== rawScene) {
              const cn = (cur.name || "").toLowerCase();
              if (
                cn === "as" || cn === "pk" || cn.startsWith("indicator_") ||
                cn.startsWith("brakelight_") || cn.startsWith("reversinglight_") ||
                cn === "chass4" || cn === "extra_4" || cn === "sw body" ||
                cn === "steeringwheel" || cn === "ak 47"
              ) { pName = cn; break; }
              cur = cur.parent;
            }
            if (pName === "ak 47") { obj.visible = false; return; }
            if (Array.isArray(obj.material)) obj.material = obj.material.map((m) => handleMat(obj, m, pName));
            else obj.material = handleMat(obj, obj.material, pName);
            parts.shellMeshes.push(obj);
          });

          // Remove original GLB wheels completely — rebuild independent agricultural wheel assemblies
          for (const wn of [wLF, wRF, wLR, wRR]) {
            if (wn && wn.parent) wn.parent.remove(wn);
          }

          // Procedural rubber grain + sidewall ring texture (zero external texture dependency)
          const makeRubberBumpTex = () => {
            const c = document.createElement("canvas");
            c.width = 256;
            c.height = 256;
            const ctx = c.getContext("2d");
            ctx.fillStyle = "#808080";
            ctx.fillRect(0, 0, 256, 256);
            const img = ctx.getImageData(0, 0, 256, 256);
            const d = img.data;
            let seed = 1337;
            for (let i = 0; i < d.length; i += 4) {
              seed = (seed * 16807) % 2147483647;
              const n = 116 + (seed % 25);
              d[i] = d[i + 1] = d[i + 2] = n;
              d[i + 3] = 255;
            }
            ctx.putImageData(img, 0, 0);
            ctx.strokeStyle = "rgba(45,45,45,0.45)";
            ctx.lineWidth = 2;
            for (let y = 16; y < 256; y += 24) {
              ctx.beginPath();
              ctx.moveTo(0, y);
              ctx.lineTo(256, y);
              ctx.stroke();
            }
            const tex = new THREE.CanvasTexture(c);
            tex.wrapS = THREE.RepeatWrapping;
            tex.wrapT = THREE.RepeatWrapping;
            tex.repeat.set(4, 2);
            return tex;
          };
          const rubberBumpTex = makeRubberBumpTex();
          const swarajTyreMat = new THREE.MeshStandardMaterial({
            color: 0x17191c,
            metalness: 0.02,
            roughness: 0.90,
            bumpMap: rubberBumpTex,
            bumpScale: 0.006,
            roughnessMap: rubberBumpTex,
          });

          // Lightweight self-contained BufferGeometry merger (no external BufferGeometryUtils needed)
          const mergeGeos = (geos) => {
            const nonIdx = geos.map((g) => (g.index ? g.toNonIndexed() : g));
            let totalVerts = 0;
            for (const g of nonIdx) totalVerts += g.attributes.position.count;
            const posArr = new Float32Array(totalVerts * 3);
            const normArr = new Float32Array(totalVerts * 3);
            const uvArr = new Float32Array(totalVerts * 2);
            let offset = 0;
            for (const g of nonIdx) {
              if (!g.attributes.normal) g.computeVertexNormals();
              const p = g.attributes.position;
              const n = g.attributes.normal;
              const u = g.attributes.uv;
              posArr.set(p.array, offset * 3);
              if (n) normArr.set(n.array, offset * 3);
              if (u) uvArr.set(u.array, offset * 2);
              offset += p.count;
            }
            const merged = new THREE.BufferGeometry();
            merged.setAttribute("position", new THREE.BufferAttribute(posArr, 3));
            merged.setAttribute("normal", new THREE.BufferAttribute(normArr, 3));
            merged.setAttribute("uv", new THREE.BufferAttribute(uvArr, 2));
            for (const g of nonIdx) g.dispose();
            return merged;
          };

          // Shared cached geometries (built once per vehicle load: 1 rear tyre, 1 front tyre)
          const buildRearTyreGeo = () => {
            const R = spec.tires.rear.radiusM;      // 1.178 m
            const rBase = R - 0.046;               // 1.132 m tread base
            const rRim = 0.615;                    // 28-inch rim bead (1.185x)
            const hw = spec.tires.rear.widthM * 0.5; // 0.511 m
            // Carcass profile (Lathe revolved around Y, then rotated to X-axis)
            const prof = [
              new THREE.Vector2(rRim - 0.01, -hw * 0.78),
              new THREE.Vector2(rRim + 0.03, -hw * 0.88),
              new THREE.Vector2(rRim + 0.14, -hw * 1.02),
              new THREE.Vector2(rBase - 0.09, -hw * 1.00),
              new THREE.Vector2(rBase - 0.015, -hw * 0.90),
              new THREE.Vector2(rBase, -hw * 0.78),
              new THREE.Vector2(rBase,  hw * 0.78),
              new THREE.Vector2(rBase - 0.015, hw * 0.90),
              new THREE.Vector2(rBase - 0.09,  hw * 1.00),
              new THREE.Vector2(rRim + 0.14,  hw * 1.02),
              new THREE.Vector2(rRim + 0.03,  hw * 0.88),
              new THREE.Vector2(rRim - 0.01,  hw * 0.78),
            ];
            const carcass = new THREE.LatheGeometry(prof, 36);
            carcass.rotateZ(Math.PI / 2);

            const geos = [carcass];
            const numPairs = 20;
            const lugHeight = 0.040;
            const lugThick = 0.056;
            const lugSpan = hw * 0.86;
            const skewAngle = 0.68; // ~39 deg diagonal chevron
            const rMid = rBase + lugHeight * 0.45;

            for (let i = 0; i < numPairs; i++) {
              const baseTheta = (i / numPairs) * Math.PI * 2;
              for (let side = -1; side <= 1; side += 2) {
                const theta = baseTheta + (side > 0 ? (Math.PI / numPairs) : 0);
                const lug = new THREE.BoxGeometry(lugSpan, lugHeight, lugThick);
                // Tapered chevron angle in (X, tangent) plane + radial alignment around X
                const mYaw = new THREE.Matrix4().makeRotationY(side * skewAngle);
                const mTrans = new THREE.Matrix4().makeTranslation(side * (hw * 0.50), rMid, 0);
                const mSpin = new THREE.Matrix4().makeRotationX(theta);
                const mat = new THREE.Matrix4().multiplyMatrices(mSpin, mTrans).multiply(mYaw);
                lug.applyMatrix4(mat);
                geos.push(lug);

                // Shoulder wrap block for realistic side-profile lug teeth
                const sh = new THREE.BoxGeometry(0.048, 0.034, lugThick * 0.92);
                const shTheta = theta + side * 0.095;
                const shSpin = new THREE.Matrix4().makeRotationX(shTheta);
                const shTilt = new THREE.Matrix4().makeRotationZ(-side * 0.36);
                const shTrans = new THREE.Matrix4().makeTranslation(side * (hw * 0.91), rBase - 0.008, 0);
                sh.applyMatrix4(new THREE.Matrix4().multiplyMatrices(shSpin, shTrans).multiply(shTilt));
                geos.push(sh);
              }
            }
            return mergeGeos(geos);
          };

          const buildFrontTyreGeo = () => {
            const R = spec.tires.front.radiusM;      // 0.780 m
            const rBase = R - 0.029;                 // 0.751 m
            const rRim = 0.410;                      // 16-inch proportional rim bead (0.975x)
            const hw = spec.tires.front.widthM * 0.5; // 0.284 m
            // 3-rib agricultural steering tyre profile
            const prof = [
              new THREE.Vector2(rRim - 0.008, -hw * 0.78),
              new THREE.Vector2(rRim + 0.025, -hw * 0.88),
              new THREE.Vector2(rRim + 0.095, -hw * 1.02),
              new THREE.Vector2(rBase - 0.035, -hw * 0.98),
              new THREE.Vector2(rBase, -hw * 0.82),
              new THREE.Vector2(R - 0.003, -hw * 0.58),
              new THREE.Vector2(rBase - 0.002, -hw * 0.42),
              new THREE.Vector2(rBase - 0.002, -hw * 0.22),
              new THREE.Vector2(R, -hw * 0.12),
              new THREE.Vector2(R,  hw * 0.12),
              new THREE.Vector2(rBase - 0.002,  hw * 0.22),
              new THREE.Vector2(rBase - 0.002,  hw * 0.42),
              new THREE.Vector2(R - 0.003,  hw * 0.58),
              new THREE.Vector2(rBase,  hw * 0.82),
              new THREE.Vector2(rBase - 0.035,  hw * 0.98),
              new THREE.Vector2(rRim + 0.095,  hw * 1.02),
              new THREE.Vector2(rRim + 0.025,  hw * 0.88),
              new THREE.Vector2(rRim - 0.008,  hw * 0.78),
            ];
            const carcass = new THREE.LatheGeometry(prof, 32);
            carcass.rotateZ(Math.PI / 2);

            const geos = [carcass];
            const numLugs = 22;
            const rMid = rBase + 0.006;
            for (let i = 0; i < numLugs; i++) {
              const theta = (i / numLugs) * Math.PI * 2;
              for (let side = -1; side <= 1; side += 2) {
                const lug = new THREE.BoxGeometry(hw * 0.30, 0.020, 0.032);
                const mYaw = new THREE.Matrix4().makeRotationY(side * 0.42);
                const mTrans = new THREE.Matrix4().makeTranslation(side * (hw * 0.84), rMid, 0);
                const mSpin = new THREE.Matrix4().makeRotationX(theta);
                lug.applyMatrix4(new THREE.Matrix4().multiplyMatrices(mSpin, mTrans).multiply(mYaw));
                geos.push(lug);
              }
            }
            return mergeGeos(geos);
          };

          const buildRimGroup = (isRear, sideSign) => {
            const grp = new THREE.Group();
            const rRim = isRear ? 0.627 : 0.417;
            const hw = isRear ? 0.393 : 0.217;
            // Deep-dish agricultural rim barrel + outer dish
            const dishDir = sideSign; // +1 on right (+X), -1 on left (-X)
            const rimProf = [
              new THREE.Vector2(rRim + 0.014, -dishDir * hw),
              new THREE.Vector2(rRim - 0.015, -dishDir * (hw * 0.88)),
              new THREE.Vector2(rRim - 0.030, -dishDir * (hw * 0.15)),
              new THREE.Vector2(rRim * 0.56,  -dishDir * (hw * 0.05)),
              new THREE.Vector2(rRim * 0.32,   dishDir * (hw * 0.28)),
              new THREE.Vector2(rRim * 0.16,   dishDir * (hw * 0.30)),
              new THREE.Vector2(rRim * 0.16,   dishDir * (hw * 0.18)),
              new THREE.Vector2(rRim * 0.34,   dishDir * (hw * 0.16)),
              new THREE.Vector2(rRim * 0.58,  -dishDir * (hw * 0.16)),
              new THREE.Vector2(rRim - 0.035,  dishDir * (hw * 0.72)),
              new THREE.Vector2(rRim + 0.014,  dishDir * hw),
            ];
            const rimGeo = new THREE.LatheGeometry(rimProf, 28);
            rimGeo.rotateZ(Math.PI / 2);
            const rimMesh = new THREE.Mesh(rimGeo, rimCreamMat);
            rimMesh.castShadow = false;
            rimMesh.receiveShadow = true;
            grp.add(rimMesh);

            // Center axle hub & lug bolts
            const hubGeo = new THREE.CylinderGeometry(rRim * 0.17, rRim * 0.19, hw * 0.55, 16);
            hubGeo.rotateZ(Math.PI / 2);
            const hubMesh = new THREE.Mesh(hubGeo, darkSteelMat);
            hubMesh.position.x = dishDir * (hw * 0.28);
            grp.add(hubMesh);

            const numBolts = isRear ? 8 : 6;
            const boltR = rRim * 0.26;
            const boltGeo = new THREE.CylinderGeometry(isRear ? 0.016 : 0.011, isRear ? 0.016 : 0.011, 0.028, 6);
            boltGeo.rotateZ(Math.PI / 2);
            for (let b = 0; b < numBolts; b++) {
              const ang = (b / numBolts) * Math.PI * 2;
              const bolt = new THREE.Mesh(boltGeo, darkSteelMat);
              bolt.position.set(dishDir * (hw * 0.25), Math.sin(ang) * boltR, Math.cos(ang) * boltR);
              grp.add(bolt);
            }
            return grp;
          };

          const rearTyreGeo = buildRearTyreGeo();
          const frontTyreGeo = buildFrontTyreGeo();

          for (let i = 0; i < 4; i++) {
            const isRear = i >= 2;
            const sideSign = (i % 2 === 0) ? -1 : 1; // 0:FL(-), 1:FR(+), 2:RL(-), 3:RR(+)
            const wheelGrp = new THREE.Group();
            const tyreMesh = new THREE.Mesh(isRear ? rearTyreGeo : frontTyreGeo, swarajTyreMat);
            tyreMesh.castShadow = false;
            tyreMesh.receiveShadow = true;
            wheelGrp.add(tyreMesh);
            wheelGrp.add(buildRimGroup(isRear, sideSign));
            const c = parts.corners[i];
            if (c && c.spinGroup) {
              c.spinGroup.position.y = isRear ? 0.112 : -0.016;
              c.spinGroup.add(wheelGrp);
            }
          }

          if (steerNode && steerNode.parent) {
            const swTilt = new THREE.Group();
            swTilt.position.set(-0.0929, 0.8302, 0.3170);
            swTilt.rotation.x = -0.9996;
            const swSpin = new THREE.Group();
            swTilt.add(swSpin);
            steerNode.parent.add(swTilt);
            swSpin.attach(steerNode);
            parts.steeringWheel = swSpin;
            parts.steeringAxis = "z";
            parts.steeringDir = 1;

            // Attach restored Businessman character on Swaraj 855 driver seat (isolated tractor calibration)
            const swGripL = new THREE.Object3D();
            const swGripR = new THREE.Object3D();
            swGripL.position.set(-0.165, 0.0, 0.0);
            swGripR.position.set(0.165, 0.0, 0.0);
            swSpin.add(swGripL, swGripR);

            const swPegL = new THREE.Object3D();
            const swPegR = new THREE.Object3D();
            swPegL.position.set(-0.32, 0.14, 0.42);
            swPegR.position.set(0.14, 0.14, 0.42);
            rawScene.add(swPegL, swPegR);

            attachMotorcycleRider({
              loader, envTex, buildGen, rawScene, parts,
              gripLMarker: swGripL,
              gripRMarker: swGripR,
              pegLMarker: swPegL,
              pegRMarker: swPegR,
              groundLMarker: swPegL,
              groundRMarker: swPegR,
              baseY: -0.265,
              anchorX: -0.0929,
              anchorZ: 0.88,
              riderScale: 0.96,
              torsoLeanX: 0.18,
              steerLeanFactor: 0.04,
              kneeOut: 0.24,
              gripPitch: 0.22,
              palmOutBias: 0.12,
              isTractor: true,
              storageKey: "bharatdrive_swaraj_driver_v1",
            });
          }

          setModelLoadStatus(null);
          carRoot.visible = true;
          if (typeof onReady === "function") onReady(parts);
          resolve(parts);
        },
        (err) => {
          setModelLoadStatus("Failed to load SWARAJ 855 — please refresh", 100);
          console.error("Failed to load swaraj_855:", err);
          reject(err);
        }
      );
    });
    return parts;
  }

  /**
   * Build the Maruti Suzuki Fronx (1.0L Boosterjet Turbo AT) from assets/vehicles/maruti_fronx.glb (.gz)
   */
  function buildMarutiFronxModel(carRoot, spec, assets, onReady) {
    const buildGen = _buildGeneration;
    const L = spec.chassis.wheelbase;
    const wf = spec.chassis.frontWeightBias;
    const a = L * (1 - wf);
    const b = L * wf;
    const cgH = spec.chassis.cgHeight;
    const len = spec.style.length;

    const bodyTiltGroup = new THREE.Group();
    // Exact Fronx GLB wheel-arch alignment: front arch t.y = -0.6106, radius = 0.3086 -> +0.3992 above ground
    bodyTiltGroup.position.set(0, 0.6106 + 0.3086 - cgH, 0.010);
    carRoot.add(bodyTiltGroup);

    const corners = [0, 1, 2, 3].map(() => ({
      hubGroup: new THREE.Group(),
      knuckleYaw: new THREE.Group(),
      knuckleCamber: new THREE.Group(),
      spinGroup: new THREE.Group(),
      rotorMat: new THREE.MeshStandardMaterial({ color: 0x565e69 }),
    }));
    const tf = spec.chassis.trackFront * 0.5;
    const tr = spec.chassis.trackRear * 0.5;
    const cornerPos = [
      { x: -tf, y: spec.tires.front.radiusM - cgH, z: -b },
      { x:  tf, y: spec.tires.front.radiusM - cgH, z: -b },
      { x: -tr, y: spec.tires.rear.radiusM - cgH,  z:  a },
      { x:  tr, y: spec.tires.rear.radiusM - cgH,  z:  a },
    ];
    for (let i = 0; i < 4; i++) {
      corners[i].hubGroup.position.set(cornerPos[i].x, cornerPos[i].y, cornerPos[i].z);
      // Match rear arch height delta in GLB (-0.5573 - -0.6106 = +0.0533 m) so all 4 wheels sit dead-center in arches
      if (i >= 2) corners[i].spinGroup.position.y = 0.053;
      corners[i].hubGroup.add(corners[i].knuckleYaw);
      corners[i].knuckleYaw.add(corners[i].knuckleCamber);
      corners[i].knuckleCamber.add(corners[i].spinGroup);
      carRoot.add(corners[i].hubGroup);
    }

    const attachments = createAttachmentGroup(cgH);
    carRoot.add(attachments.group);

    // Lightweight 1-draw-call ground shadow proxy (avoids casting 572k tris into shadow map)
    const shadowProxyGrp = new THREE.Group();
    const shadowProxyMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    const proxyHull = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.62, len * 0.86), shadowProxyMat);
    proxyHull.position.set(0, 0.64 - cgH, 0.0);
    proxyHull.castShadow = true;
    shadowProxyGrp.add(proxyHull);
    carRoot.add(shadowProxyGrp);

    const aoShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.20, len + 0.50),
      new THREE.MeshBasicMaterial({ map: assets && assets.aoBlobTex ? assets.aoBlobTex : null, transparent: true, opacity: 0.78, depthWrite: false })
    );
    aoShadow.rotation.x = -Math.PI / 2;
    aoShadow.position.set(0, 0.025 - cgH, 0.0);
    aoShadow.visible = false;
    carRoot.add(aoShadow);

    const mechFrameGroup = new THREE.Group();
    mechFrameGroup.visible = false;
    carRoot.add(mechFrameGroup);

    const wireOverlay = new THREE.Group();
    wireOverlay.visible = false;
    carRoot.add(wireOverlay);

    const shellMeshes = [], glassMeshes = [], interiorMeshes = [];
    const headMats = [], drlMats = [], brakeMats = [], tailMats = [], revMats = [], indLeftMats = [], indRightMats = [];

    let _readyPromise = null;
    const parts = {
      bodyTiltGroup,
      corners,
      baseWheelRadius: spec.tires.front.radiusM,
      specWidthMm: Math.round((spec.tires.front.widthM || 0.195) * 1000),
      shellMeshes,
      glassMeshes,
      interiorMeshes,
      shadowProxyGrp,
      aoShadow,
      mechFrameGroup,
      wireOverlay,
      attachments,
      headLightMat: headMats,
      drlMat: drlMats,
      brakeLightMat: brakeMats,
      tailLightMat: tailMats,
      reverseLightMat: revMats,
      indLeftMat: indLeftMats,
      indRightMat: indRightMats,
      steeringWheel: null,
      steeringAxis: "z",
      steeringDir: 1,
      gearStickGroup: new THREE.Group(),
      bodyPaintMat: null,
      skipSetupWheelScale: true,
      readyPromise: () => _readyPromise,
      custom: { glassMats: [] },
    };

    const loader = new THREE.GLTFLoader();
    carRoot.visible = false;
    setModelLoadStatus("Loading Maruti Suzuki Fronx: 0%", 2);
    _readyPromise = new Promise((resolve, reject) => {
      loadGlbResilient(
        loader,
        "assets/vehicles/maruti_fronx.glb",
        "Maruti Suzuki Fronx",
        29641360,
        (gltf) => {
          setModelLoadStatus("Preparing Maruti Suzuki Fronx...", 92);
          if (buildGen !== _buildGeneration) { resolve(parts); return; }
          const rawScene = gltf.scene;
          const envTex = assets && assets.envTex ? assets.envTex : null;

          // Align GLB body so front & rear wheels sit dead-center inside original Fronx arches
          bodyTiltGroup.position.set(0, 0.6106 + 0.3086 - cgH, 0.010);
          bodyTiltGroup.add(rawScene);
          carRoot.updateMatrixWorld(true);

          const findExact = (name) => {
            let found = null;
            rawScene.traverse((o) => {
              if (!found && (o.name || "").toLowerCase() === name.toLowerCase()) found = o;
            });
            return found;
          };

          // Hide unused GTA leftover/LOD placeholder nodes to eliminate redundant draw calls
          for (const unusedName of [
            "overheat", "overheat_2", "slipstream_l", "slipstream_r",
            "neon_l", "neon_r", "neon_f", "neon_b",
            "phys_wheel_lf", "wheelmesh_lf_l1", "wheelmesh_lf_l2", "wheelmesh_lf_ng",
          ]) {
            const un = findExact(unusedName);
            if (un) un.visible = false;
          }

          const wNodes = [
            findExact("wheel_lf_wheel"),
            findExact("wheel_rf_wheel"),
            findExact("wheel_lr_wheel"),
            findExact("wheel_rr_wheel"),
          ];
          const wheelSet = new Set();
          for (const wn of wNodes) {
            if (wn) wn.traverse((o) => wheelSet.add(o));
          }

          // Enhance PBR materials while preserving original high-resolution Fronx textures
          const seenMats = new Set();
          rawScene.traverse((o) => {
            if (!o.isMesh || !o.material) return;
            o.castShadow = false;
            o.receiveShadow = !wheelSet.has(o);
            const mats = Array.isArray(o.material) ? o.material : [o.material];
            let isGlass = false;
            for (const m of mats) {
              if (!m) continue;
              const mn = (m.name || "").toLowerCase();
              if (mn.includes("vehglass")) isGlass = true;
              if (seenMats.has(m)) continue;
              seenMats.add(m);
              if (envTex) m.envMap = envTex;
              if (mn.includes("paint1")) {
                m.metalness = 0.45;
                m.roughness = 0.24;
                m.envMapIntensity = 1.25;
                if (!parts.bodyPaintMat) {
                  parts.bodyPaintMat = m;
                  parts.custom.stealthMat = m;
                }
              } else if (mn.includes("vehglass")) {
                m.transparent = true;
                m.opacity = 0.36;
                m.roughness = 0.08;
                m.metalness = 0.1;
                m.envMapIntensity = 1.35;
                m.depthWrite = false;
                if (parts.custom.glassMats.indexOf(m) === -1) parts.custom.glassMats.push(m);
              } else if (mn.includes("tire")) {
                m.roughness = 0.82;
                m.metalness = 0.05;
              } else if (mn.includes("dash_emissive")) {
                // Disable GTA V magenta COLOR_0 vertex tint [252,12,252] and illuminate original dial texture cleanly
                m.vertexColors = false;
                m.color.setHex(0xffffff);
                m.emissive.setHex(0xffffff);
                if (m.map) m.emissiveMap = m.map;
                m.emissiveIntensity = 0.88;
                m.roughness = 0.35;
                m.metalness = 0.04;
                m.side = THREE.DoubleSide;
              } else if (mn.includes("vehicle_interior2") || mn.includes("vehicle_mesh")) {
                m.side = THREE.DoubleSide;
                m.roughness = 0.56;
                m.metalness = 0.08;
                m.envMapIntensity = 1.05;
              } else if (mn.includes("vehicle_badges")) {
                m.side = THREE.DoubleSide;
                m.transparent = true;
                m.alphaTest = 0.08;
                m.depthWrite = false;
                m.metalness = 0.72;
                m.roughness = 0.20;
                m.envMapIntensity = 1.8;
                m.polygonOffset = true;
                m.polygonOffsetFactor = -1;
              }
              m.needsUpdate = true;
            }
            if (isGlass) glassMeshes.push(o);
            else if (!wheelSet.has(o)) shellMeshes.push(o);
          });

          // Hide old Fronx wheel meshes (both tyre & alloy); replaced cleanly by Brezza's Vossen alloy + matched low-profile tyre
          for (let i = 0; i < 4; i++) {
            const wn = wNodes[i];
            if (wn) wn.visible = false;
          }

          // Fit exact Brezza custom Vossen alloys + matched low-profile tyres (assets/vehicles/brezza_vossen_alloy.glb)
          const installBrezzaVossenOnFronx = (vGltf) => {
            if (buildGen !== _buildGeneration) return;
            const cEnvCan = document.createElement("canvas");
            cEnvCan.width = 256;
            cEnvCan.height = 128;
            const ce = cEnvCan.getContext("2d");
            const skyG = ce.createLinearGradient(0, 0, 0, 66);
            skyG.addColorStop(0, "#747e8a");
            skyG.addColorStop(0.4, "#aeb8c4");
            skyG.addColorStop(0.78, "#e6ecf2");
            skyG.addColorStop(1, "#ffffff");
            ce.fillStyle = skyG;
            ce.fillRect(0, 0, 256, 66);
            ce.fillStyle = "#ffffff";
            ce.fillRect(18, 12, 68, 16);
            ce.fillRect(142, 10, 80, 18);
            ce.fillStyle = "#48505c";
            ce.fillRect(96, 18, 34, 14);
            const gndG = ce.createLinearGradient(0, 66, 0, 128);
            gndG.addColorStop(0, "#5c6470");
            gndG.addColorStop(0.45, "#424954");
            gndG.addColorStop(1, "#323842");
            ce.fillStyle = gndG;
            ce.fillRect(0, 66, 256, 62);
            const vossenEnvTex = new THREE.CanvasTexture(cEnvCan);
            vossenEnvTex.mapping = THREE.EquirectangularReflectionMapping;
            vossenEnvTex.colorSpace = THREE.SRGBColorSpace;

            const vossenSilverMat = new THREE.MeshPhysicalMaterial({
              color: 0xe6ebf2,
              metalness: 0.92,
              roughness: 0.14,
              clearcoat: 0.75,
              clearcoatRoughness: 0.06,
              envMap: vossenEnvTex,
              envMapIntensity: 1.5,
              side: THREE.DoubleSide,
            });

            const alloyInner = new THREE.Group();
            const vBox = new THREE.Box3();
            const vSize = new THREE.Vector3();
            const vMeshes = [];
            vGltf.scene.traverse((o) => {
              if (o.isMesh && o.geometry) vMeshes.push(o);
            });
            for (let mi = 0; mi < vMeshes.length; mi++) {
              const m = vMeshes[mi];
              m.geometry.computeBoundingBox();
              vBox.copy(m.geometry.boundingBox);
              vBox.getSize(vSize);
              const maxDim = Math.max(vSize.y, vSize.z);
              const cloneM = m.clone();
              cloneM.castShadow = false;
              cloneM.receiveShadow = false;
              if (maxDim > 0.90) {
                // Exact matched low-profile tyre (zero gap between alloy rim and tyre bead)
                if (cloneM.material && cloneM.material.clone) {
                  const tm = cloneM.material.clone();
                  tm.vertexColors = false;
                  tm.color.setHex(0xe0e4ea);
                  tm.metalness = 0.03;
                  tm.roughness = 0.78;
                  if (envTex) { tm.envMap = envTex; tm.envMapIntensity = 0.32; }
                  tm.side = THREE.DoubleSide;
                  tm.needsUpdate = true;
                  cloneM.material = tm;
                }
              } else if (mi === 0) {
                // Drilled brake disc
                if (cloneM.material && cloneM.material.clone) {
                  const bm = cloneM.material.clone();
                  bm.vertexColors = false;
                  bm.metalness = 0.75;
                  bm.roughness = 0.28;
                  bm.envMap = vossenEnvTex;
                  bm.envMapIntensity = 1.15;
                  bm.side = THREE.DoubleSide;
                  bm.needsUpdate = true;
                  cloneM.material = bm;
                }
              } else if (mi === 1) {
                // Vossen center cap emblem
                if (cloneM.material && cloneM.material.clone) {
                  const cm = cloneM.material.clone();
                  cm.vertexColors = false;
                  cm.color.setHex(0xffffff);
                  cm.metalness = 0.45;
                  cm.roughness = 0.25;
                  cm.side = THREE.DoubleSide;
                  cm.needsUpdate = true;
                  cloneM.material = cm;
                }
              } else {
                // Bright polished silver across ALL Vossen spokes, barrel, lip & lug bolts
                cloneM.material = vossenSilverMat;
              }
              alloyInner.add(cloneM);
            }

            // Center concentrically at (0, 0, 0) for zero wobble
            const aBox = new THREE.Box3().setFromObject(alloyInner);
            const aCtr = aBox.getCenter(new THREE.Vector3());
            alloyInner.position.set(-aCtr.x, -aCtr.y, -aCtr.z);

            const alloyUnit = new THREE.Group();
            alloyUnit.add(alloyInner);
            // Match exact Fronx outer diameter (1.0194 * 0.6062 = 0.618m) & width (0.500 * 0.490 = 0.245m)
            alloyUnit.scale.set(0.490, 0.6062, 0.6062);

            for (let i = 0; i < 4; i++) {
              const c = parts.corners[i];
              if (!c || !c.spinGroup) continue;
              const isRight = (i === 1 || i === 3);
              const rimClone = alloyUnit.clone(true);
              rimClone.name = `fronx_vossen_alloy_${i}`;
              rimClone.rotation.y = isRight ? Math.PI : 0;
              c.spinGroup.add(rimClone);
            }
          };

          // Subtle cabin fill light so authentic black interior details, dashboard & Suzuki logo stay readable in FPP
          const cabinLight = new THREE.PointLight(0xfff4e6, 0.95, 3.2, 1.5);
          cabinLight.position.set(0.0, 0.25, -0.15);
          rawScene.add(cabinLight);

          // Hide faulty Fronx purple/pink dial mesh completely (replaced by real Baleno instrument cluster)
          const oldFronxDials = findExact("dials");
          if (oldFronxDials) oldFronxDials.visible = false;

          // Apply polished metallic chrome specifically to the 3D Suzuki S emblem triangles in steeringwheel hub
          const swLogoNode = findExact("steeringwheel");
          if (swLogoNode) {
            const lcCan = document.createElement("canvas");
            lcCan.width = 256; lcCan.height = 128;
            const lc = lcCan.getContext("2d");
            const lsG = lc.createLinearGradient(0, 0, 0, 64);
            lsG.addColorStop(0, "#64748b");
            lsG.addColorStop(0.45, "#cbd5e1");
            lsG.addColorStop(0.85, "#f8fafc");
            lsG.addColorStop(1, "#ffffff");
            lc.fillStyle = lsG; lc.fillRect(0, 0, 256, 64);
            lc.fillStyle = "#ffffff"; lc.fillRect(24, 12, 72, 18); lc.fillRect(150, 10, 82, 20);
            lc.fillStyle = "#1e293b"; lc.fillRect(102, 18, 36, 16);
            const lgG = lc.createLinearGradient(0, 64, 0, 128);
            lgG.addColorStop(0, "#475569"); lgG.addColorStop(0.5, "#1e293b"); lgG.addColorStop(1, "#0f172a");
            lc.fillStyle = lgG; lc.fillRect(0, 64, 256, 64);
            const logoChromeEnv = new THREE.CanvasTexture(lcCan);
            logoChromeEnv.mapping = THREE.EquirectangularReflectionMapping;
            logoChromeEnv.colorSpace = THREE.SRGBColorSpace;

            const chromeLogoMat = new THREE.MeshPhysicalMaterial({
              color: 0xf4f7fb,
              metalness: 0.98,
              roughness: 0.06,
              clearcoat: 1.0,
              clearcoatRoughness: 0.03,
              envMap: logoChromeEnv,
              envMapIntensity: 2.6,
              side: THREE.DoubleSide,
            });

            const swMeshes = [];
            swLogoNode.traverse((o) => { if (o.isMesh && o.geometry) swMeshes.push(o); });
            for (const o of swMeshes) {
              const mats = Array.isArray(o.material) ? o.material : [o.material];
              const mName = ((mats[0] && mats[0].name) || "").toLowerCase();
              const g = o.geometry;
              g.computeBoundingBox();
              const bb = g.boundingBox;
              if (mName.includes("vehicle_mesh") && bb && (bb.max.x - bb.min.x) > 0.20) {
                // Split center Suzuki S emblem triangles (|x - 0.322| < 0.055) from side bezels
                const pos = g.attributes.position;
                const idx = g.index;
                const triCount = idx ? Math.floor(idx.count / 3) : Math.floor(pos.count / 3);
                const centerIdx = [], outerIdx = [];
                for (let t = 0; t < triCount; t++) {
                  const i0 = idx ? idx.getX(t * 3) : t * 3;
                  const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
                  const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
                  const cx = (pos.getX(i0) + pos.getX(i1) + pos.getX(i2)) / 3;
                  const cz = (pos.getZ(i0) + pos.getZ(i1) + pos.getZ(i2)) / 3;
                  if (Math.abs(cx - 0.322) < 0.055 && cz > -0.475) {
                    centerIdx.push(i0, i1, i2);
                  } else {
                    outerIdx.push(i0, i1, i2);
                  }
                }
                if (centerIdx.length > 0 && outerIdx.length > 0) {
                  const gCenter = g.clone();
                  gCenter.setIndex(centerIdx);
                  gCenter.deleteAttribute("color");
                  const logoMesh = new THREE.Mesh(gCenter, chromeLogoMat);
                  logoMesh.name = "fronx_suzuki_chrome_logo";
                  logoMesh.castShadow = false;
                  logoMesh.receiveShadow = false;
                  o.parent.add(logoMesh);

                  const gOuter = g.clone();
                  gOuter.setIndex(outerIdx);
                  o.geometry = gOuter;
                }
              } else if (mName.includes("lightsemissive")) {
                for (const m of mats) {
                  if (m) { m.vertexColors = false; m.side = THREE.DoubleSide; m.needsUpdate = true; }
                }
              }
            }
          }

          // Steering wheel pivot aligned to real gicfronx_hi.glb steeringwheel center
          const steerNode = findExact("steeringwheel");
          if (steerNode && steerNode.parent) {
            const swTilt = new THREE.Group();
            swTilt.position.set(0.3215, 0.0530, -0.4680);
            swTilt.rotation.x = -0.58;
            const swSpin = new THREE.Group();
            swTilt.add(swSpin);
            steerNode.parent.add(swTilt);
            swSpin.attach(steerNode);
            parts.steeringWheel = swSpin;
            parts.steeringAxis = "z";
            parts.steeringDir = 1;
          }

          // Wire original light meshes into Bharat lighting system (shared material per light group)
          const pushLightMat = (nodeNames, targetArr, emissiveHex) => {
            let sharedMat = null;
            for (const nodeName of nodeNames) {
              const node = findExact(nodeName);
              if (!node) continue;
              node.traverse((o) => {
                if (!o.isMesh || !o.material) return;
                if (!sharedMat) {
                  sharedMat = o.material.clone();
                  sharedMat.emissive = new THREE.Color(emissiveHex);
                  sharedMat.emissiveIntensity = 0;
                  targetArr.push(sharedMat);
                }
                o.material = sharedMat;
              });
            }
          };
          pushLightMat(["headlight_l", "headlight_r"], headMats, 0xf8fbff);
          pushLightMat(["drl"], drlMats, 0xe0f2fe);
          pushLightMat(["taillight_l", "taillight_r"], tailMats, 0xff1e1e);
          pushLightMat(["brakelight_m"], brakeMats, 0xff1111);
          pushLightMat(["reversinglight_l", "reversinglight_r"], revMats, 0xf8fafc);
          pushLightMat(["indicator_lf", "indicator_lr"], indLeftMats, 0xff8c00);
          pushLightMat(["indicator_rf", "indicator_rr"], indRightMats, 0xff8c00);

          // Standard red/blue emergency grille flashers (independent GRID HORN)
          const strobeGrp = new THREE.Group();
          const redLedMat = new THREE.MeshStandardMaterial({ color: 0x330000, emissive: 0xff1111, emissiveIntensity: 0, roughness: 0.25, metalness: 0.1 });
          const blueLedMat = new THREE.MeshStandardMaterial({ color: 0x001133, emissive: 0x1177ff, emissiveIntensity: 0, roughness: 0.25, metalness: 0.1 });
          const redGlowMat = new THREE.MeshBasicMaterial({ color: 0xff2222, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
          const blueGlowMat = new THREE.MeshBasicMaterial({ color: 0x2288ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
          const ledGeo = new THREE.BoxGeometry(0.085, 0.022, 0.018);
          const glowGeo = new THREE.PlaneGeometry(0.16, 0.075);
          for (const [x, isRed] of [[-0.22, true], [-0.08, false], [0.08, true], [0.22, false]]) {
            const led = new THREE.Mesh(ledGeo, isRed ? redLedMat : blueLedMat);
            led.position.set(x, -0.24, -1.995);
            const glow = new THREE.Mesh(glowGeo, isRed ? redGlowMat : blueGlowMat);
            glow.position.set(x, -0.24, -2.012);
            glow.rotation.y = Math.PI;
            strobeGrp.add(led, glow);
          }
          const strobeLight = new THREE.PointLight(0xffffff, 0, 5.5, 2);
          strobeLight.position.set(0, -0.24, -2.25);
          strobeGrp.add(strobeLight);
          rawScene.add(strobeGrp);
          parts.custom.policeStrobe = { redMat: redLedMat, blueMat: blueLedMat, redGlow: redGlowMat, blueGlow: blueGlowMat, pointLight: strobeLight };

          // Replace yellow placeholder number plates (extra_2 front, extra_1 rear) with existing Bharat custom plates
          for (const plateNodeName of ["extra_1", "extra_2"]) {
            const pn = findExact(plateNodeName);
            if (pn) pn.visible = false;
          }
          rawScene.traverse((o) => {
            if (!o.isMesh || !o.material) return;
            const mats = Array.isArray(o.material) ? o.material : [o.material];
            if (mats.every((m) => m && (m.name || "").toLowerCase() === "vehicle_licenseplate")) {
              o.visible = false;
            }
          });
          const indPlateAssets = getIndPlateAssets();
          if (indPlateAssets) {
            const frontPlate = new THREE.Mesh(indPlateAssets.plateGeo, indPlateAssets.plateMats);
            frontPlate.name = "fronx_plate_front";
            frontPlate.position.set(0.0, -0.4805, -2.054);
            frontPlate.rotation.set(0, Math.PI, 0);
            frontPlate.scale.set(0.92, 0.92, 1.0);
            frontPlate.castShadow = false;
            frontPlate.receiveShadow = false;
            rawScene.add(frontPlate);

            const rearPlate = new THREE.Mesh(indPlateAssets.plateGeo, indPlateAssets.plateMats);
            rearPlate.name = "fronx_plate_rear";
            rearPlate.position.set(-0.0025, 0.0385, 1.726);
            rearPlate.rotation.set(0, 0, 0);
            rearPlate.scale.set(0.92, 0.92, 1.0);
            rearPlate.castShadow = false;
            rearPlate.receiveShadow = false;
            rawScene.add(rearPlate);
          }

          const finishFronxReady = () => {
            if (buildGen !== _buildGeneration) { resolve(parts); return; }
            setModelLoadStatus(null);
            carRoot.visible = true;
            if (typeof onReady === "function") onReady(parts);
            resolve(parts);
          };

          // Install exact original Baleno instrument cluster assembly (speedometer + RPM + digital MID + live 3D needles)
          const installBalenoClusterOnFronx = (bGltf) => {
            if (buildGen !== _buildGeneration) return;
            let srcCluster = null;
            bGltf.scene.traverse((o) => {
              if (!srcCluster && (o.name || "").toLowerCase() === "speedometer") srcCluster = o;
            });
            if (!srcCluster) return;

            const clusterGroup = new THREE.Group();
            clusterGroup.name = "fronx_baleno_cluster";
            const bCx = 0.3275, bCy = 0.0590, bCz = -0.6010;

            const clusterClone = srcCluster.clone(true);
            clusterClone.position.set(-bCx, -bCy, -bCz);
            clusterClone.rotation.set(0, 0, 0);
            clusterClone.scale.set(1, 1, 1);
            clusterClone.traverse((o) => {
              if (!o.isMesh || !o.material) return;
              o.castShadow = false;
              o.receiveShadow = false;
              const srcM = Array.isArray(o.material) ? o.material[0] : o.material;
              const cm = srcM.clone();
              cm.vertexColors = false;
              // Pure self-lit matte dial face: zero specular/PointLight glare on left RPM side, deep black background
              cm.color.setHex(0x000000);
              cm.emissive.setHex(0xffffff);
              if (cm.map) cm.emissiveMap = cm.map;
              cm.emissiveIntensity = 1.0;
              cm.roughness = 1.0;
              cm.metalness = 0.0;
              cm.envMap = null;
              cm.envMapIntensity = 0.0;
              cm.side = THREE.DoubleSide;
              cm.needsUpdate = true;
              o.material = cm;
            });
            clusterGroup.add(clusterClone);

            // Dark matte housing backplate to eliminate whitish/grey left-edge bleed into Fronx binnacle
            const clusterBack = new THREE.Mesh(
              new THREE.PlaneGeometry(0.38, 0.16),
              new THREE.MeshStandardMaterial({ color: 0x0a0d12, roughness: 0.92, metalness: 0.04, side: THREE.DoubleSide })
            );
            clusterBack.position.set(0, 0, -0.022);
            clusterBack.rotation.x = -0.320;
            clusterGroup.add(clusterBack);

            // Live 3D Baleno needles (driven by Fronx speed & RPM via parts.custom.balenoNeedles in renderer.js)
            const bBladeMat = new THREE.MeshStandardMaterial({ color: 0xff3b1f, emissive: new THREE.Color(0xff3b1f), emissiveIntensity: 0.95, roughness: 0.25, metalness: 0.1 });
            const bTipMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: new THREE.Color(0xffffff), emissiveIntensity: 0.90, roughness: 0.2, metalness: 0.1 });
            const bCapMat = new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.35, metalness: 0.45 });
            const bRingMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.20, metalness: 0.85 });
            const rpmStartAng = (120 * Math.PI) / 180;
            const rpmSweepRad = (233 * Math.PI) / 180;
            const spdStartAng = (110.5 * Math.PI) / 180;
            const spdSweepRad = (219 * Math.PI) / 180;
            const makeNeedle = (cx, cy, cz, zeroAng) => {
              const holder = new THREE.Group();
              holder.position.set(cx - bCx, cy - bCy, cz - bCz);
              holder.rotation.x = -0.320;
              const pivot = new THREE.Group();
              pivot.rotation.z = zeroAng;
              const bs = new THREE.Shape();
              bs.moveTo(-0.0018, -0.0080); bs.lineTo(0.0018, -0.0080);
              bs.lineTo(0.00060, 0.0435); bs.lineTo(-0.00060, 0.0435);
              bs.closePath();
              const blade = new THREE.Mesh(new THREE.ShapeGeometry(bs), bBladeMat);
              blade.position.z = 0.0005; blade.renderOrder = 1;
              const spine = new THREE.Mesh(new THREE.PlaneGeometry(0.00075, 0.034), bTipMat);
              spine.position.set(0, 0.0245, 0.0008); spine.renderOrder = 1;
              const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.0074, 0.0080, 0.0022, 24), bCapMat);
              cap.rotation.x = Math.PI / 2; cap.position.z = 0.0011; cap.renderOrder = 1;
              const ring = new THREE.Mesh(new THREE.RingGeometry(0.0074, 0.0088, 24), bRingMat);
              ring.position.z = 0.0014; ring.renderOrder = 1;
              pivot.add(blade, spine, cap, ring);
              holder.add(pivot);
              clusterGroup.add(holder);
              return pivot;
            };
            const rpmPivot = makeNeedle(0.23950, 0.05150, -0.59735, rpmStartAng);
            const speedPivot = makeNeedle(0.41450, 0.05200, -0.59752, spdStartAng);

            // Scaled larger (0.900) and centered cleanly in Fronx cluster housing to eliminate left whitish edge
            clusterGroup.scale.setScalar(0.900);
            clusterGroup.position.set(0.318, 0.044, -0.735);
            rawScene.add(clusterGroup);

            parts.custom.balenoNeedles = {
              rpmPivot,
              speedPivot,
              rpmHolder: rpmPivot.parent,
              speedHolder: speedPivot.parent,
              bladeMat: bBladeMat,
              tipMat: bTipMat,
              rpmStartAng,
              rpmSweepRad,
              spdStartAng,
              spdSweepRad,
              rpmSmooth: 0,
              spdSmooth: 0,
            };
          };

          const pAlloys = new Promise((resA) => {
            if (ApexSim._cachedBrezzaAlloyGltf) {
              installBrezzaVossenOnFronx(ApexSim._cachedBrezzaAlloyGltf);
              resA();
            } else {
              loader.load(
                "assets/vehicles/brezza_vossen_alloy.glb",
                (vGltf) => { ApexSim._cachedBrezzaAlloyGltf = vGltf; installBrezzaVossenOnFronx(vGltf); resA(); },
                undefined,
                () => resA()
              );
            }
          });
          const pCluster = new Promise((resC) => {
            loadGlbResilient(
              loader,
              "assets/vehicles/maruti_baleno.glb",
              "Baleno Cluster",
              13847287,
              (bGltf) => { installBalenoClusterOnFronx(bGltf); resC(); },
              () => resC()
            );
          });
          setModelLoadStatus("Installing Brezza alloys & Baleno cluster...", 96);
          Promise.all([pAlloys, pCluster]).then(() => finishFronxReady());
        },
        (err) => {
          setModelLoadStatus("Failed to load Maruti Suzuki Fronx — please refresh", 100);
          console.error("Failed to load maruti_fronx.glb:", err);
          reject(err);
        }
      );
    });
    return parts;
  }

  /**
   * Build the Maruti Suzuki Alto (0.8L F8D Petrol RHD) from assets/vehicles/maruti_alto.glb (.gz)
   */
  function buildMarutiAltoModel(carRoot, spec, assets, onReady) {
    const buildGen = _buildGeneration;
    const L = spec.chassis.wheelbase;
    const wf = spec.chassis.frontWeightBias;
    const a = L * (1 - wf);
    const b = L * wf;
    const cgH = spec.chassis.cgHeight;
    const len = spec.style.length;
    const ALTO_SCALE = 0.7936; // Raw wheelbase 2.9737 -> real Alto 2.360m

    // Wheel lowest raw Y=-1.0985 -> scaled -0.8718m; wheelbase mid-Z raw=-0.17085 -> scaled -0.1356m
    const bodyTiltGroup = new THREE.Group();
    bodyTiltGroup.position.set(0, 0.8718 - cgH, 0.1356);
    carRoot.add(bodyTiltGroup);

    const corners = [0, 1, 2, 3].map(() => ({
      hubGroup: new THREE.Group(),
      knuckleYaw: new THREE.Group(),
      knuckleCamber: new THREE.Group(),
      spinGroup: new THREE.Group(),
      rotorMat: new THREE.MeshStandardMaterial({ color: 0x565e69 }),
    }));
    const tf = spec.chassis.trackFront * 0.5;
    const tr = spec.chassis.trackRear * 0.5;
    const cornerPos = [
      { x: -tf, y: spec.tires.front.radiusM - cgH, z: -b },
      { x:  tf, y: spec.tires.front.radiusM - cgH, z: -b },
      { x: -tr, y: spec.tires.rear.radiusM - cgH,  z:  a },
      { x:  tr, y: spec.tires.rear.radiusM - cgH,  z:  a },
    ];
    for (let i = 0; i < 4; i++) {
      corners[i].hubGroup.position.set(cornerPos[i].x, cornerPos[i].y, cornerPos[i].z);
      corners[i].hubGroup.add(corners[i].knuckleYaw);
      corners[i].knuckleYaw.add(corners[i].knuckleCamber);
      corners[i].knuckleCamber.add(corners[i].spinGroup);
      carRoot.add(corners[i].hubGroup);
    }

    const attachments = createAttachmentGroup(cgH);
    carRoot.add(attachments.group);

    const shadowProxyGrp = new THREE.Group();
    const shadowProxyMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    const proxyHull = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.78, len * 0.86), shadowProxyMat);
    proxyHull.position.set(0, 0.80 - cgH, 0.0);
    proxyHull.castShadow = true;
    shadowProxyGrp.add(proxyHull);
    carRoot.add(shadowProxyGrp);

    const aoShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.95, len + 0.45),
      new THREE.MeshBasicMaterial({ map: assets && assets.aoBlobTex ? assets.aoBlobTex : null, transparent: true, opacity: 0.78, depthWrite: false })
    );
    aoShadow.rotation.x = -Math.PI / 2;
    aoShadow.position.set(0, 0.025 - cgH, 0.0);
    aoShadow.visible = false;
    carRoot.add(aoShadow);

    const mechFrameGroup = new THREE.Group();
    mechFrameGroup.visible = false;
    carRoot.add(mechFrameGroup);

    const wireOverlay = new THREE.Group();
    wireOverlay.visible = false;
    carRoot.add(wireOverlay);

    const headMats = [], drlMats = [], tailMats = [], brakeMats = [], revMats = [], indLeftMats = [], indRightMats = [];
    const shellMeshes = [], glassMeshes = [], interiorMeshes = [];
    const envTex = assets && assets.envTex ? assets.envTex : null;

    const parts = {
      bodyTiltGroup,
      chassisGroup: bodyTiltGroup,
      bodyPaintMat: null,
      headLightMat: headMats, drlMat: drlMats, tailLightMat: tailMats, brakeLightMat: brakeMats, revLightMat: revMats,
      indLeftMat: indLeftMats, indRightMat: indRightMats,
      headMats, drlMats, tailMats, brakeMats, revMats, indLeftMats, indRightMats,
      shellMeshes, glassMeshes, interiorMeshes,
      shadowProxyGrp, aoShadow, mechFrameGroup, wireOverlay, attachments,
      baseWheelRadius: spec.tires.front.radiusM,
      specWidthMm: Math.round((spec.tires.front.widthM || 0.145) * 1000),
      corners,
      steeringWheel: null,
      steeringAxis: "z",
      steeringDir: 1,
      headBeamGroup: new THREE.Group(),
      brakeBeamGroup: new THREE.Group(),
      custom: {
        glassMats: [],
        stealthMat: null,
        chromeTrimMat: null,
      },
    };

    const beamY = 0.62 - cgH;
    const beamL = new THREE.PointLight(0xfff6e0, 0, 14, 1.8);
    beamL.position.set(-0.50, beamY, -len * 0.50);
    const beamR = new THREE.PointLight(0xfff6e0, 0, 14, 1.8);
    beamR.position.set(0.50, beamY, -len * 0.50);
    parts.headBeamGroup.add(beamL, beamR);
    bodyTiltGroup.add(parts.headBeamGroup);
    parts.headBeamGroup.visible = false;

    const brakeGlow = new THREE.PointLight(0xff1e1e, 0, 6, 2.0);
    brakeGlow.position.set(0, 0.72 - cgH, len * 0.52);
    parts.brakeBeamGroup.add(brakeGlow);
    bodyTiltGroup.add(parts.brakeBeamGroup);
    parts.brakeBeamGroup.visible = false;

    const loader = new THREE.GLTFLoader();
    setModelLoadStatus("Loading Maruti Suzuki Alto...", 10);

    new Promise((resolve, reject) => {
      loadGlbResilient(
        loader,
        "assets/vehicles/maruti_alto.glb",
        "Maruti Suzuki Alto",
        11321408,
        (gltf) => {
          if (buildGen !== _buildGeneration) { resolve(parts); return; }
          const rawScene = gltf.scene;
          rawScene.scale.setScalar(ALTO_SCALE);
          bodyTiltGroup.add(rawScene);
          rawScene.updateMatrixWorld(true);

          const findAll = (name) => {
            const list = [], target = name.toLowerCase();
            rawScene.traverse((o) => { if ((o.name || "").toLowerCase() === target) list.push(o); });
            return list;
          };
          const findExact = (name) => findAll(name)[0] || null;

          // Hide unused GTA placeholders and raw plate node (extra_1)
          for (const unusedName of [
            "phys_wheel_lf", "wheelmesh_lf", "wheelmesh_lf_l1", "wheelmesh_lf_l2", "wheelmesh_lf_ng",
            "chassis_lowlod", "chassis_dummy", "interiorlight", "dashglow",
            "neon_l", "neon_r", "neon_f", "neon_b", "slipstream_r", "slipstream_l", "overheat", "overheat_2",
            "extra_1",
          ]) {
            const un = findExact(unusedName);
            if (un) un.visible = false;
          }

          const wheelNodeNames = ["wheel_lf_wheel", "wheel_rf_wheel", "wheel_lr_wheel", "wheel_rr_wheel"];
          const wNodes = wheelNodeNames.map((n) => findExact(n));
          const wheelSet = new Set();
          for (const wn of wNodes) { if (wn) wn.traverse((o) => wheelSet.add(o)); }

          // Light buckets with lossless per-bucket material clone cache (Seltos 5be56cd pattern)
          const lightBuckets = [
            { names: ["headlight_l", "headlight_r"], target: headMats, color: 0xfff8ea },
            { names: ["taillight_l", "taillight_r"], target: tailMats, color: 0xcc1818 },
            { names: ["brakelight_m"], target: brakeMats, color: 0xff1e1e },
            { names: ["reversinglight_l", "reversinglight_r"], target: revMats, color: 0xffffff },
            { names: ["indicator_lf", "indicator_lr"], target: indLeftMats, color: 0xff9500 },
            { names: ["indicator_rf", "indicator_rr"], target: indRightMats, color: 0xff9500 },
          ];
          for (const bkt of lightBuckets) {
            const lightCloneCache = new Map();
            for (const nm of bkt.names) {
              for (const nd of findAll(nm)) {
                nd.traverse((o) => {
                  if (!o.isMesh || !o.material) return;
                  const cloneLightMat = (m) => {
                    const mn = (m.name || "").toLowerCase();
                    if (!mn.includes("light") && !mn.includes("emissive")) return m;
                    const cached = lightCloneCache.get(m.uuid);
                    if (cached) return cached;
                    const cm = m.clone();
                    cm.vertexColors = false;
                    cm.emissive = new THREE.Color(bkt.color);
                    cm.emissiveIntensity = 0;
                    lightCloneCache.set(m.uuid, cm);
                    bkt.target.push(cm);
                    return cm;
                  };
                  o.material = Array.isArray(o.material) ? o.material.map(cloneLightMat) : cloneLightMat(o.material);
                });
              }
            }
          }

          // Per-sampler glass classification from Task 1 (NO flattening all vehglass to one opacity):
          //   glass_red -> clear red taillight lens (excluded from glassMats)
          //   glass on light nodes -> clear lens (excluded from glassMats)
          //   glass on window nodes -> unified dark FrontSide tint (auto-clears to 0.06 in cockpit via glassMats)
          const seenMats = new Set();
          let altoWindowTintMat = null;
          const isLightLensNode = (nm) => /(headlight|taillight|brakelight|reversinglight|indicator)/.test(nm);
          const isWindowNode = (nm) => /(windscreen|window_|glass|gls|glc|glas)/.test(nm);

          rawScene.traverse((o) => {
            if (!o.isMesh || !o.material) return;
            o.castShadow = false;
            o.receiveShadow = !wheelSet.has(o);
            const nodeNm = ((o.name || "") + " " + ((o.parent && o.parent.name) || "")).toLowerCase();
            const mats = Array.isArray(o.material) ? o.material : [o.material];
            let isGlass = false;
            for (let mi = 0; mi < mats.length; mi++) {
              const m = mats[mi];
              if (!m) continue;
              const mn = (m.name || "").toLowerCase();
              const ud = m.userData || {};
              const diffName = (ud.samplers && ud.samplers.DiffuseSampler) ? String(ud.samplers.DiffuseSampler).toLowerCase() : "";
              if (mn.includes("vehglass") && diffName === "glass" && isWindowNode(nodeNm) && !isLightLensNode(nodeNm)) {
                isGlass = true;
                if (!altoWindowTintMat) {
                  altoWindowTintMat = m.clone();
                  if (envTex) altoWindowTintMat.envMap = envTex;
                  altoWindowTintMat.map = null;
                  altoWindowTintMat.side = THREE.FrontSide;
                  altoWindowTintMat.color.setHex(0x1a1e24);
                  altoWindowTintMat.transparent = true;
                  altoWindowTintMat.opacity = 0.80;
                  altoWindowTintMat.roughness = 0.06;
                  altoWindowTintMat.metalness = 0.16;
                  altoWindowTintMat.envMapIntensity = 1.32;
                  altoWindowTintMat.depthWrite = true;
                  altoWindowTintMat.userData = Object.assign({}, m.userData, {
                    exteriorTintHex: 0x1a1e24,
                    userTintOpacity: 0.80,
                    forceExteriorOpacity: 0.80,
                    userTintActive: true,
                  });
                  altoWindowTintMat.needsUpdate = true;
                  parts.custom.glassMats.push(altoWindowTintMat);
                }
                if (Array.isArray(o.material)) o.material[mi] = altoWindowTintMat;
                else o.material = altoWindowTintMat;
                o.userData.baseGlassOpacity = 0.80;
                continue;
              }
              if (seenMats.has(m)) continue;
              seenMats.add(m);
              if (envTex) m.envMap = envTex;
              if (mn.includes("paint1")) {
                m.metalness = 0.36;
                m.roughness = 0.24;
                m.envMapIntensity = 1.2;
                m.color.set(spec.color || "#f8fafc");
                if (!parts.bodyPaintMat) {
                  parts.bodyPaintMat = m;
                  parts.custom.stealthMat = m;
                }
              } else if (mn.includes("vehglass")) {
                // Red taillight lenses & clear headlight lenses stay translucent and untouched by tint
                m.transparent = true;
                m.opacity = 0.34;
                m.roughness = 0.08;
                m.metalness = 0.12;
                m.envMapIntensity = 1.25;
                m.depthWrite = false;
              } else if (mn.includes("tire")) {
                m.roughness = 0.86;
                m.metalness = 0.04;
              } else if (mn.includes("dash_emissive")) {
                m.vertexColors = false;
                if (m.map) {
                  m.color.setHex(0xffffff);
                  m.emissive.setHex(0xffffff);
                  m.emissiveMap = m.map;
                }
                m.emissiveIntensity = m.map ? 0.38 : 0.12;
                m.roughness = 0.45;
                m.metalness = 0.05;
                m.side = THREE.DoubleSide;
              } else if (mn.includes("vehicle_mesh")) {
                m.side = THREE.DoubleSide;
                m.roughness = 0.56;
                m.metalness = 0.08;
                m.envMapIntensity = 0.95;
              }
              m.needsUpdate = true;
            }
            if (isGlass) glassMeshes.push(o);
            else if (!wheelSet.has(o)) shellMeshes.push(o);
          });

          // Attach all 4 original wheel hubs centered on each hub for spin + steer
          const tmpBox = new THREE.Box3();
          const tmpCtr = new THREE.Vector3();
          carRoot.updateMatrixWorld(true);
          for (let i = 0; i < 4; i++) {
            const wn = wNodes[i];
            if (!wn) continue;
            wn.updateMatrixWorld(true);
            tmpBox.setFromObject(wn);
            tmpBox.getCenter(tmpCtr);
            const localHub = tmpCtr.clone();
            carRoot.worldToLocal(localHub);
            localHub.y = (i < 2 ? spec.tires.front.radiusM : spec.tires.rear.radiusM) - cgH;
            corners[i].hubGroup.position.copy(localHub);
            corners[i].hubGroup.updateMatrixWorld(true);
            corners[i].spinGroup.attach(wn);
            wn.visible = false;
          }

          const installBrezzaVossenOnAlto = (vGltf) => {
            if (buildGen !== _buildGeneration) return;
            const cEnvCan = document.createElement("canvas");
            cEnvCan.width = 256; cEnvCan.height = 128;
            const ce = cEnvCan.getContext("2d");
            const skyG = ce.createLinearGradient(0, 0, 0, 66);
            skyG.addColorStop(0, "#747e8a"); skyG.addColorStop(0.4, "#aeb8c4");
            skyG.addColorStop(0.78, "#e6ecf2"); skyG.addColorStop(1, "#ffffff");
            ce.fillStyle = skyG; ce.fillRect(0, 0, 256, 66);
            const gndG = ce.createLinearGradient(0, 66, 0, 128);
            gndG.addColorStop(0, "#5c6470"); gndG.addColorStop(1, "#323842");
            ce.fillStyle = gndG; ce.fillRect(0, 66, 256, 62);
            const vossenEnvTex = new THREE.CanvasTexture(cEnvCan);
            vossenEnvTex.mapping = THREE.EquirectangularReflectionMapping;
            vossenEnvTex.colorSpace = THREE.SRGBColorSpace;

            const vossenSilverMat = new THREE.MeshPhysicalMaterial({
              color: 0xe6ebf2, metalness: 0.92, roughness: 0.14,
              clearcoat: 0.75, clearcoatRoughness: 0.06,
              envMap: vossenEnvTex, envMapIntensity: 1.5, side: THREE.DoubleSide,
            });
            const alloyInner = new THREE.Group();
            const vBox = new THREE.Box3(), vSize = new THREE.Vector3(), vMeshes = [];
            vGltf.scene.traverse((o) => { if (o.isMesh && o.geometry) vMeshes.push(o); });
            for (let mi = 0; mi < vMeshes.length; mi++) {
              const m = vMeshes[mi];
              m.geometry.computeBoundingBox();
              vBox.copy(m.geometry.boundingBox); vBox.getSize(vSize);
              const maxDim = Math.max(vSize.y, vSize.z);
              const cloneM = m.clone();
              cloneM.castShadow = false; cloneM.receiveShadow = false;
              if (maxDim > 0.90) {
                if (cloneM.material && cloneM.material.clone) {
                  const tm = cloneM.material.clone();
                  tm.vertexColors = false; tm.color.setHex(0xe0e4ea);
                  tm.metalness = 0.03; tm.roughness = 0.78;
                  if (envTex) { tm.envMap = envTex; tm.envMapIntensity = 0.32; }
                  tm.side = THREE.DoubleSide; tm.needsUpdate = true;
                  cloneM.material = tm;
                }
              } else if (mi === 0) {
                if (cloneM.material && cloneM.material.clone) {
                  const bm = cloneM.material.clone();
                  bm.vertexColors = false; bm.metalness = 0.75; bm.roughness = 0.28;
                  bm.envMap = vossenEnvTex; bm.envMapIntensity = 1.15;
                  bm.side = THREE.DoubleSide; bm.needsUpdate = true;
                  cloneM.material = bm;
                }
              } else if (mi === 1) {
                if (cloneM.material && cloneM.material.clone) {
                  const cm = cloneM.material.clone();
                  cm.vertexColors = false; cm.color.setHex(0xffffff);
                  cm.metalness = 0.45; cm.roughness = 0.25;
                  cm.side = THREE.DoubleSide; cm.needsUpdate = true;
                  cloneM.material = cm;
                }
              } else {
                cloneM.material = vossenSilverMat;
              }
              alloyInner.add(cloneM);
            }
            const aBox = new THREE.Box3().setFromObject(alloyInner);
            const aCtr = aBox.getCenter(new THREE.Vector3());
            alloyInner.position.set(-aCtr.x, -aCtr.y, -aCtr.z);
            const alloyUnit = new THREE.Group();
            alloyUnit.add(alloyInner);
            // Exact Alto scaled diameter (0.7436 * 0.7936 = 0.5901m) & width (0.3195 * 0.7936 = 0.2536m)
            alloyUnit.scale.set(0.5072, 0.5789, 0.5789);
            for (let i = 0; i < 4; i++) {
              const c = parts.corners[i];
              if (!c || !c.spinGroup) continue;
              const isRight = (i === 1 || i === 3);
              const rimClone = alloyUnit.clone(true);
              rimClone.name = `alto_vossen_alloy_${i}`;
              rimClone.rotation.y = isRight ? Math.PI : 0;
              c.spinGroup.add(rimClone);
            }
          };

          // Center original RHD steeringwheel (node[6], mesh=5) on exact PCA column axis (26.01 deg tilt)
          const swNode = findExact("steeringwheel");
          if (swNode) {
            swNode.updateMatrixWorld(true);
            tmpBox.setFromObject(swNode);
            tmpBox.getCenter(tmpCtr);
            const colAxis = new THREE.Vector3(0.01412, 0.43833, 0.89870).normalize();
            const swTilt = new THREE.Group();
            swNode.parent.add(swTilt);
            const pCtr = tmpCtr.clone();
            swNode.parent.worldToLocal(pCtr);
            swTilt.position.copy(pCtr);
            swTilt.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), colAxis);
            swTilt.updateMatrixWorld(true);
            const swSpin = new THREE.Group();
            swTilt.add(swSpin);
            swSpin.updateMatrixWorld(true);
            swSpin.attach(swNode);
            parts.steeringWheel = swSpin;
            parts.steeringAxis = "z";
            parts.steeringDir = 1;
          }

          // Mount OG Indian rear plate where extra_1 sat
          const indPlateAssets = getIndPlateAssets();
          if (indPlateAssets) {
            const rearPlate = new THREE.Mesh(indPlateAssets.plateGeo, indPlateAssets.plateMats);
            rearPlate.name = "alto_plate_rear";
            rearPlate.position.set(0.0028, -0.5557, 1.882);
            rearPlate.rotation.set(0, 0, 0);
            rearPlate.scale.set(0.92, 0.92, 1.0);
            rearPlate.castShadow = false;
            rearPlate.receiveShadow = false;
            rawScene.add(rearPlate);
          }

          const finishAltoReady = () => {
            if (buildGen !== _buildGeneration) { resolve(parts); return; }
            carRoot.visible = true;
            setModelLoadStatus("", 100);
            if (typeof onReady === "function") onReady(parts);
            resolve(parts);
          };
          if (ApexSim._cachedBrezzaAlloyGltf) {
            installBrezzaVossenOnAlto(ApexSim._cachedBrezzaAlloyGltf);
            finishAltoReady();
          } else {
            setModelLoadStatus("Fitting Brezza Vossen alloys...", 96);
            loader.load(
              "assets/vehicles/brezza_vossen_alloy.glb",
              (vGltf) => {
                ApexSim._cachedBrezzaAlloyGltf = vGltf;
                installBrezzaVossenOnAlto(vGltf);
                finishAltoReady();
              },
              undefined,
              () => {
                for (let i = 0; i < 4; i++) { if (wNodes[i]) wNodes[i].visible = true; }
                finishAltoReady();
              }
            );
          }
        },
        (err) => {
          setModelLoadStatus("Failed to load Maruti Alto — please refresh", 100);
          console.error("Failed to load maruti_alto.glb:", err);
          reject(err);
        }
      );
    });
    return parts;
  }

  /**
   * Build the Kia Seltos 1.5L T-GDi DCT from assets/vehicles/kia_seltos.glb (.gz)
   */
  function buildKiaSeltosModel(carRoot, spec, assets, onReady) {
    const buildGen = _buildGeneration;
    const L = spec.chassis.wheelbase;
    const wf = spec.chassis.frontWeightBias;
    const a = L * (1 - wf);
    const b = L * wf;
    const cgH = spec.chassis.cgHeight;
    const len = spec.style.length;

    // Exact measured GLB ground contact: wheel center y=-0.52253, radius=0.3588 -> lowest point -0.8813
    // Wheelbase center Z = (-1.544 + 1.086) / 2 = -0.229 -> shift +0.229 to center wheelbase at z=0
    const bodyTiltGroup = new THREE.Group();
    bodyTiltGroup.position.set(0, 0.8813 - cgH, 0.229);
    carRoot.add(bodyTiltGroup);

    const corners = [0, 1, 2, 3].map(() => ({
      hubGroup: new THREE.Group(),
      knuckleYaw: new THREE.Group(),
      knuckleCamber: new THREE.Group(),
      spinGroup: new THREE.Group(),
      rotorMat: new THREE.MeshStandardMaterial({ color: 0x565e69 }),
    }));
    const tf = spec.chassis.trackFront * 0.5;
    const tr = spec.chassis.trackRear * 0.5;
    const cornerPos = [
      { x: -tf, y: spec.tires.front.radiusM - cgH, z: -b },
      { x:  tf, y: spec.tires.front.radiusM - cgH, z: -b },
      { x: -tr, y: spec.tires.rear.radiusM - cgH,  z:  a },
      { x:  tr, y: spec.tires.rear.radiusM - cgH,  z:  a },
    ];
    for (let i = 0; i < 4; i++) {
      corners[i].hubGroup.position.set(cornerPos[i].x, cornerPos[i].y, cornerPos[i].z);
      corners[i].hubGroup.add(corners[i].knuckleYaw);
      corners[i].knuckleYaw.add(corners[i].knuckleCamber);
      corners[i].knuckleCamber.add(corners[i].spinGroup);
      carRoot.add(corners[i].hubGroup);
    }

    const attachments = createAttachmentGroup(cgH);
    carRoot.add(attachments.group);

    // Lightweight 1-draw-call shadow proxy
    const shadowProxyGrp = new THREE.Group();
    const shadowProxyMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    const proxyHull = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.86, len * 0.86), shadowProxyMat);
    proxyHull.position.set(0, 0.88 - cgH, 0.0);
    proxyHull.castShadow = true;
    shadowProxyGrp.add(proxyHull);
    carRoot.add(shadowProxyGrp);

    const aoShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.35, len + 0.5),
      new THREE.MeshBasicMaterial({ map: assets && assets.aoBlobTex ? assets.aoBlobTex : null, transparent: true, opacity: 0.78, depthWrite: false })
    );
    aoShadow.rotation.x = -Math.PI / 2;
    aoShadow.position.set(0, 0.025 - cgH, 0.0);
    aoShadow.visible = false;
    carRoot.add(aoShadow);

    const mechFrameGroup = new THREE.Group();
    mechFrameGroup.visible = false;
    carRoot.add(mechFrameGroup);

    const wireOverlay = new THREE.Group();
    wireOverlay.visible = false;
    carRoot.add(wireOverlay);

    const shellMeshes = [], glassMeshes = [], interiorMeshes = [];
    const headMats = [], drlMats = [], brakeMats = [], tailMats = [], revMats = [], indLeftMats = [], indRightMats = [];

    let _readyPromise = null;
    const parts = {
      bodyTiltGroup,
      corners,
      baseWheelRadius: spec.tires.front.radiusM,
      specWidthMm: Math.round((spec.tires.front.widthM || 0.287) * 1000),
      shellMeshes,
      glassMeshes,
      interiorMeshes,
      shadowProxyGrp,
      aoShadow,
      mechFrameGroup,
      wireOverlay,
      attachments,
      headLightMat: headMats,
      drlMat: drlMats,
      brakeLightMat: brakeMats,
      tailLightMat: tailMats,
      reverseLightMat: revMats,
      indLeftMat: indLeftMats,
      indRightMat: indRightMats,
      steeringWheel: null,
      steeringAxis: "z",
      steeringDir: 1,
      gearStickGroup: new THREE.Group(),
      bodyPaintMat: null,
      skipSetupWheelScale: true,
      lockWheelConfig: true,
      readyPromise: () => _readyPromise,
      custom: { glassMats: [] },
    };

    const loader = new THREE.GLTFLoader();
    carRoot.visible = false;
    setModelLoadStatus("Loading Kia Seltos: 0%", 2);
    _readyPromise = new Promise((resolve, reject) => {
      loadGlbResilient(
        loader,
        "assets/vehicles/kia_seltos.glb",
        "Kia Seltos",
        13315630,
        (gltf) => {
          setModelLoadStatus("Preparing Kia Seltos...", 92);
          if (buildGen !== _buildGeneration) { resolve(parts); return; }
          const rawScene = gltf.scene;
          const envTex = assets && assets.envTex ? assets.envTex : null;

          bodyTiltGroup.add(rawScene);
          carRoot.updateMatrixWorld(true);

          const findAll = (name) => {
            const list = [];
            const target = name.toLowerCase();
            rawScene.traverse((o) => {
              if ((o.name || "").toLowerCase() === target) list.push(o);
            });
            return list;
          };
          const findExact = (name) => findAll(name)[0] || null;

          // Hide unused GTA leftover/placeholder nodes + blank white 'dials' overlay covering KiaIC
          for (const unusedName of [
            "phys_wheel_lf", "wheelmesh_lf", "wheelmesh_lf_l1", "wheelmesh_lf_l2", "wheelmesh_lf_ng",
            "chassis_lowlod", "chassis_dummy", "interiorlight", "dashglow", "dials",
          ]) {
            const un = findExact(unusedName);
            if (un) un.visible = false;
          }

          // Collect original 4 wheels so their materials aren't treated as shell
          const wheelNodeNames = ["wheel_lf_wheel", "wheel_rf_wheel", "wheel_lr_wheel", "wheel_rr_wheel"];
          const wNodes = wheelNodeNames.map((n) => findExact(n));
          const wheelSet = new Set();
          for (const wn of wNodes) {
            if (wn) wn.traverse((o) => wheelSet.add(o));
          }

          // Wire independent light-emitter materials (both chassis & boot taillight pairs)
          const lightBuckets = [
            { names: ["headlight_l", "headlight_r", "fara"], target: headMats, color: 0xfff8ea },
            { names: ["extralight_1", "extralight_2", "drl"], target: drlMats, color: 0xf8fbff },
            { names: ["taillight_l", "taillight_r"], target: tailMats, color: 0xcc1818 },
            { names: ["brakelight_l", "brakelight_r", "brakelight_m"], target: brakeMats, color: 0xff1e1e },
            { names: ["reversinglight_l", "reversinglight_r"], target: revMats, color: 0xffffff },
            { names: ["indicator_lf", "indicator_lr", "indicator_lm"], target: indLeftMats, color: 0xff9500 },
            { names: ["indicator_rf", "indicator_rr", "indicator_rm"], target: indRightMats, color: 0xff9500 },
          ];
          for (const bkt of lightBuckets) {
            const lightCloneCache = new Map();
            for (const nm of bkt.names) {
              for (const nd of findAll(nm)) {
                nd.traverse((o) => {
                  if (!o.isMesh || !o.material) return;
                  const cloneLightMat = (m) => {
                    const mn = (m.name || "").toLowerCase();
                    if (!mn.includes("light") && !mn.includes("emissive")) return m;
                    const cached = lightCloneCache.get(m.uuid);
                    if (cached) return cached;
                    const cm = m.clone();
                    cm.vertexColors = false;
                    cm.emissive = new THREE.Color(bkt.color);
                    cm.emissiveIntensity = 0;
                    lightCloneCache.set(m.uuid, cm);
                    bkt.target.push(cm);
                    return cm;
                  };
                  o.material = Array.isArray(o.material) ? o.material.map(cloneLightMat) : cloneLightMat(o.material);
                });
              }
            }
          }

          // Tune PBR response while preserving all original high-res Seltos textures (KiaIC, KiaLCD2, KiaLCD, fabrics)
          const seenMats = new Set();
          let seltosFrontTintMat = null;
          let seltosRearGlassMap = null;
          // Grab the real factory dark rear-glass texture (mat=35 "window_black_rear") so front & rear match pixel-for-pixel
          rawScene.traverse((o) => {
            if (seltosRearGlassMap || !o.isMesh || !o.material) return;
            const mats = Array.isArray(o.material) ? o.material : [o.material];
            for (const m of mats) {
              const ud = (m && m.userData) || {};
              const ds = (ud.samplers && ud.samplers.DiffuseSampler) ? String(ud.samplers.DiffuseSampler).toLowerCase() : "";
              if (ds === "window_black_rear" && m.map) { seltosRearGlassMap = m.map; break; }
            }
          });
          rawScene.traverse((o) => {
            if (!o.isMesh || !o.material) return;
            o.castShadow = false;
            o.receiveShadow = !wheelSet.has(o);
            const nodeNm = ((o.name || "") + " " + ((o.parent && o.parent.name) || "")).toLowerCase();
            const isFrontWindowNode = /\b(windscreen|window_lf|window_rf)\b/.test(nodeNm) && !nodeNm.includes("windscreen_r");
            const mats = Array.isArray(o.material) ? o.material : [o.material];
            let isGlass = false;
            for (let mi = 0; mi < mats.length; mi++) {
              const m = mats[mi];
              if (!m) continue;
              const mn = (m.name || "").toLowerCase();
              const ud = m.userData || {};
              const diffName = (ud.samplers && ud.samplers.DiffuseSampler) ? String(ud.samplers.DiffuseSampler).toLowerCase() : "";
              const isOpaqueBlackTrim = mn.includes("vehglass") && !m.map && (diffName === "black" || !m.transparent);
              if (mn.includes("vehglass") && !isOpaqueBlackTrim) isGlass = true;
              if (isFrontWindowNode && mn.includes("vehglass") && !isOpaqueBlackTrim) {
                if (!seltosFrontTintMat) {
                  seltosFrontTintMat = m.clone();
                  if (envTex) seltosFrontTintMat.envMap = envTex;
                  // Reuse window_black_rear map (or null) instead of low-alpha glass_clear so front matches rear darkness
                  seltosFrontTintMat.map = seltosRearGlassMap || null;
                  seltosFrontTintMat.side = THREE.FrontSide;
                  seltosFrontTintMat.color.setHex(0x1a1e24);
                  seltosFrontTintMat.transparent = true;
                  seltosFrontTintMat.opacity = 0.88;
                  seltosFrontTintMat.roughness = 0.06;
                  seltosFrontTintMat.metalness = 0.18;
                  seltosFrontTintMat.envMapIntensity = 1.35;
                  seltosFrontTintMat.depthWrite = true;
                  seltosFrontTintMat.userData = Object.assign({}, m.userData, {
                    exteriorTintHex: 0x1a1e24,
                    userTintOpacity: 0.88,
                    forceExteriorOpacity: 0.88,
                    userTintActive: true,
                  });
                  seltosFrontTintMat.needsUpdate = true;
                  if (parts.custom.glassMats.indexOf(seltosFrontTintMat) === -1) parts.custom.glassMats.push(seltosFrontTintMat);
                }
                if (Array.isArray(o.material)) o.material[mi] = seltosFrontTintMat;
                else o.material = seltosFrontTintMat;
                o.userData.baseGlassOpacity = 0.88;
                continue;
              }
              if (seenMats.has(m)) continue;
              seenMats.add(m);
              if (envTex) m.envMap = envTex;
              if (mn.includes("paint1")) {
                m.metalness = 0.40;
                m.roughness = 0.22;
                m.envMapIntensity = 1.25;
                m.color.set(spec.color || "#e2e8f0");
                if (!parts.bodyPaintMat) {
                  parts.bodyPaintMat = m;
                  parts.custom.stealthMat = m;
                }
              } else if (isOpaqueBlackTrim) {
                // mat=23: solid gloss-black roof/pillar/boot/door surround trim (GLB alphaMode=OPAQUE, DiffuseSampler="black")
                m.color.setHex(0x111318);
                m.transparent = false;
                m.opacity = 1.0;
                m.depthWrite = true;
                m.roughness = 0.14;
                m.metalness = 0.22;
                m.envMapIntensity = 1.25;
              } else if (mn.includes("vehglass") && diffName === "window_black_rear") {
                // mat=35: factory dark-tinted rear windshield & rear quarter/door glass (GLB DiffuseSampler="window_black_rear")
                m.side = THREE.FrontSide;
                m.color.setHex(0x1a1e24);
                m.transparent = true;
                m.opacity = 0.88;
                m.roughness = 0.06;
                m.metalness = 0.18;
                m.envMapIntensity = 1.35;
                m.depthWrite = true;
                m.userData.exteriorTintHex = 0x1a1e24;
                m.userData.userTintOpacity = 0.88;
                m.userData.forceExteriorOpacity = 0.88;
                m.userData.userTintActive = true;
                o.userData.baseGlassOpacity = 0.88;
                if (parts.custom.glassMats.indexOf(m) === -1) parts.custom.glassMats.push(m);
              } else if (mn.includes("vehglass")) {
                // Clear light lenses (headlights/taillights/DRLs/indicators) — keep crystal clear, not tinted
                m.transparent = true;
                m.opacity = 0.34;
                m.roughness = 0.08;
                m.metalness = 0.12;
                m.envMapIntensity = 1.30;
                m.depthWrite = false;
              } else if (mn.includes("tire")) {
                m.roughness = 0.85;
                m.metalness = 0.04;
              } else if (mn.includes("dash_emissive")) {
                m.vertexColors = false;
                if (m.map) {
                  m.color.setHex(0xffffff);
                  m.emissive.setHex(0xffffff);
                  m.emissiveMap = m.map;
                }
                // Keep KiaIC cluster dials legible in daylight (no white blowout) while LCD stays crisp
                const imgW = (m.map && m.map.image) ? (m.map.image.width || 0) : 0;
                const imgH = (m.map && m.map.image) ? (m.map.image.height || 0) : 0;
                const isKiaIC = (imgW === 620 && imgH === 276);
                m.emissiveIntensity = isKiaIC ? 0.35 : (m.map ? 0.55 : 0.12);
                m.roughness = isKiaIC ? 0.48 : 0.36;
                m.metalness = 0.05;
                m.side = THREE.DoubleSide;
                if (isKiaIC && m.map && m.map.image) {
                  const W = 620, H = 276;
                  const baseC = document.createElement("canvas");
                  baseC.width = W; baseC.height = H;
                  const bCtx = baseC.getContext("2d");
                  bCtx.drawImage(m.map.image, 0, 0, W, H);

                  // Measured KiaIC dial bezels (verified via kia_ic_check.png):
                  // Left Tacho: (112, 155, r=84) | Right Speedo: (508, 152, r=84) | MID untouched (x:200..420)
                  const START_ANG = (145 * Math.PI) / 180;
                  const SWEEP_ANG = (250 * Math.PI) / 180;

                  const paintDialBase = (cx, cy, r, maxVal, stepMaj, stepMin, label, redFrom) => {
                    bCtx.save();
                    const g = bCtx.createRadialGradient(cx, cy, 4, cx, cy, r);
                    g.addColorStop(0, "#10141c");
                    g.addColorStop(0.86, "#06080c");
                    g.addColorStop(1, "#1e2633");
                    bCtx.fillStyle = g;
                    bCtx.beginPath();
                    bCtx.arc(cx, cy, r - 2, 0, Math.PI * 2);
                    bCtx.fill();
                    // Subtle metallic ring
                    bCtx.strokeStyle = "rgba(180,196,220,0.45)";
                    bCtx.lineWidth = 2;
                    bCtx.beginPath();
                    bCtx.arc(cx, cy, r - 2, 0, Math.PI * 2);
                    bCtx.stroke();
                    // Redline arc on tacho
                    if (redFrom !== null) {
                      const a0 = START_ANG + (redFrom / maxVal) * SWEEP_ANG;
                      const a1 = START_ANG + SWEEP_ANG;
                      bCtx.strokeStyle = "#ef4444";
                      bCtx.lineWidth = 4;
                      bCtx.beginPath();
                      bCtx.arc(cx, cy, r - 10, a0, a1);
                      bCtx.stroke();
                    }
                    // Minor & major ticks
                    for (let v = 0; v <= maxVal; v += stepMin) {
                      const isMaj = (v % stepMaj) === 0;
                      const a = START_ANG + (v / maxVal) * SWEEP_ANG;
                      const rOut = r - 7;
                      const rIn = isMaj ? r - 18 : r - 12;
                      bCtx.strokeStyle = (redFrom !== null && v >= redFrom) ? "#f87171" : (isMaj ? "#f8fafc" : "rgba(226,232,240,0.55)");
                      bCtx.lineWidth = isMaj ? 2.4 : 1.1;
                      bCtx.beginPath();
                      bCtx.moveTo(cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn);
                      bCtx.lineTo(cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut);
                      bCtx.stroke();
                    }
                    // Crisp numerals
                    bCtx.fillStyle = "#f8fafc";
                    bCtx.font = "700 13px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
                    bCtx.textAlign = "center";
                    bCtx.textBaseline = "middle";
                    for (let v = 0; v <= maxVal; v += stepMaj) {
                      const a = START_ANG + (v / maxVal) * SWEEP_ANG;
                      const rTxt = r - 31;
                      bCtx.fillStyle = (redFrom !== null && v >= redFrom) ? "#f87171" : "#f8fafc";
                      bCtx.fillText(String(v), cx + Math.cos(a) * rTxt, cy + Math.sin(a) * rTxt);
                    }
                    // Unit label
                    bCtx.fillStyle = "rgba(148,163,184,0.92)";
                    bCtx.font = "700 10px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
                    bCtx.fillText(label, cx, cy - 26);
                    bCtx.restore();
                  };

                  paintDialBase(112, 155, 84, 8, 1, 0.25, "x1000 RPM", 6);
                  paintDialBase(508, 152, 84, 200, 20, 10, "km/h", null);

                  const dCanvas = document.createElement("canvas");
                  dCanvas.width = W; dCanvas.height = H;
                  const dCtx = dCanvas.getContext("2d");
                  dCtx.drawImage(baseC, 0, 0);

                  const dTex = new THREE.CanvasTexture(dCanvas);
                  dTex.flipY = m.map.flipY;
                  dTex.colorSpace = m.map.colorSpace;
                  dTex.minFilter = THREE.LinearFilter;
                  dTex.magFilter = THREE.LinearFilter;
                  dTex.generateMipmaps = false;

                  m.map = dTex;
                  m.emissiveMap = dTex;

                  const drawNeedle = (cx, cy, r, frac) => {
                    const f = Math.max(0, Math.min(1, frac));
                    const a = START_ANG + f * SWEEP_ANG;
                    dCtx.save();
                    dCtx.strokeStyle = "#ff2e2e";
                    dCtx.lineWidth = 3.2;
                    dCtx.lineCap = "round";
                    dCtx.shadowColor = "rgba(255,46,46,0.75)";
                    dCtx.shadowBlur = 5;
                    dCtx.beginPath();
                    dCtx.moveTo(cx - Math.cos(a) * 12, cy - Math.sin(a) * 12);
                    dCtx.lineTo(cx + Math.cos(a) * (r - 14), cy + Math.sin(a) * (r - 14));
                    dCtx.stroke();
                    dCtx.shadowBlur = 0;
                    dCtx.fillStyle = "#1e293b";
                    dCtx.strokeStyle = "#e2e8f0";
                    dCtx.lineWidth = 1.8;
                    dCtx.beginPath();
                    dCtx.arc(cx, cy, 8, 0, Math.PI * 2);
                    dCtx.fill();
                    dCtx.stroke();
                    dCtx.restore();
                  };

                  let lastSig = "";
                  let smRpm = 0, smSpd = 0;
                  const drawSeltosDials = (sim) => {
                    const engOn = !!(sim && sim.drivetrain && sim.drivetrain.engineRunning);
                    const rawRpm = engOn ? Math.max(0, Math.min(8000, (sim.drivetrain.rpm || 0))) : 0;
                    const rawSpd = Math.max(0, Math.min(200, Math.abs((sim && sim.speedKmh) || 0)));
                    smRpm += (rawRpm - smRpm) * 0.45;
                    smSpd += (rawSpd - smSpd) * 0.45;
                    const drv = sim && sim.drivetrain;
                    const gear = !drv ? "P" : drv.gear < 0 ? "R" : drv.gear === 0 ? "N" : (`D${drv.gear}`);
                    const sig = `${Math.round(smRpm / 25)}_${Math.round(smSpd)}_${gear}`;
                    if (sig === lastSig) return;
                    lastSig = sig;
                    dCtx.drawImage(baseC, 0, 0);
                    // Digital speed & gear pill inside bottom of right speedo
                    dCtx.fillStyle = "#ffffff";
                    dCtx.font = "800 18px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
                    dCtx.textAlign = "center";
                    dCtx.textBaseline = "middle";
                    dCtx.fillText(String(Math.round(smSpd)), 508, 194);
                    dCtx.fillStyle = "#fbbf24";
                    dCtx.font = "800 12px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
                    dCtx.fillText(gear, 112, 198);
                    drawNeedle(112, 155, 84, smRpm / 8000);
                    drawNeedle(508, 152, 84, smSpd / 200);
                    dTex.needsUpdate = true;
                  };
                  drawSeltosDials(null);
                  parts.custom.seltosCluster = { update: drawSeltosDials };
                }
              } else if (mn.includes("vehicle_mesh")) {
                m.side = THREE.DoubleSide;
                m.roughness = 0.56;
                m.metalness = 0.10;
                m.envMapIntensity = 1.0;
              }
              m.needsUpdate = true;
            }
            if (isGlass) glassMeshes.push(o);
            else if (!wheelSet.has(o)) shellMeshes.push(o);
          });

          // Attach all 4 original wheel hubs for exact center positions, then fit Brezza Vossen alloys
          const tmpBox = new THREE.Box3();
          const tmpCtr = new THREE.Vector3();
          carRoot.updateMatrixWorld(true);
          for (let i = 0; i < 4; i++) {
            const wn = wNodes[i];
            if (!wn) continue;
            wn.updateMatrixWorld(true);
            tmpBox.setFromObject(wn);
            tmpBox.getCenter(tmpCtr);
            const localHub = tmpCtr.clone();
            carRoot.worldToLocal(localHub);
            corners[i].hubGroup.position.copy(localHub);
            corners[i].hubGroup.updateMatrixWorld(true);
            corners[i].spinGroup.attach(wn);
            wn.visible = false;
          }

          const installBrezzaVossenOnSeltos = (vGltf) => {
            if (buildGen !== _buildGeneration) return;
            const cEnvCan = document.createElement("canvas");
            cEnvCan.width = 256; cEnvCan.height = 128;
            const ce = cEnvCan.getContext("2d");
            const skyG = ce.createLinearGradient(0, 0, 0, 66);
            skyG.addColorStop(0, "#747e8a"); skyG.addColorStop(0.4, "#aeb8c4");
            skyG.addColorStop(0.78, "#e6ecf2"); skyG.addColorStop(1, "#ffffff");
            ce.fillStyle = skyG; ce.fillRect(0, 0, 256, 66);
            const gndG = ce.createLinearGradient(0, 66, 0, 128);
            gndG.addColorStop(0, "#5c6470"); gndG.addColorStop(1, "#323842");
            ce.fillStyle = gndG; ce.fillRect(0, 66, 256, 62);
            const vossenEnvTex = new THREE.CanvasTexture(cEnvCan);
            vossenEnvTex.mapping = THREE.EquirectangularReflectionMapping;
            vossenEnvTex.colorSpace = THREE.SRGBColorSpace;

            const vossenSilverMat = new THREE.MeshPhysicalMaterial({
              color: 0xe6ebf2, metalness: 0.92, roughness: 0.14,
              clearcoat: 0.75, clearcoatRoughness: 0.06,
              envMap: vossenEnvTex, envMapIntensity: 1.5, side: THREE.DoubleSide,
            });
            const alloyInner = new THREE.Group();
            const vBox = new THREE.Box3(), vSize = new THREE.Vector3(), vMeshes = [];
            vGltf.scene.traverse((o) => { if (o.isMesh && o.geometry) vMeshes.push(o); });
            for (let mi = 0; mi < vMeshes.length; mi++) {
              const m = vMeshes[mi];
              m.geometry.computeBoundingBox();
              vBox.copy(m.geometry.boundingBox); vBox.getSize(vSize);
              const maxDim = Math.max(vSize.y, vSize.z);
              const cloneM = m.clone();
              cloneM.castShadow = false; cloneM.receiveShadow = false;
              if (maxDim > 0.90) {
                if (cloneM.material && cloneM.material.clone) {
                  const tm = cloneM.material.clone();
                  tm.vertexColors = false; tm.color.setHex(0xe0e4ea);
                  tm.metalness = 0.03; tm.roughness = 0.78;
                  if (envTex) { tm.envMap = envTex; tm.envMapIntensity = 0.32; }
                  tm.side = THREE.DoubleSide; tm.needsUpdate = true;
                  cloneM.material = tm;
                }
              } else if (mi === 0) {
                if (cloneM.material && cloneM.material.clone) {
                  const bm = cloneM.material.clone();
                  bm.vertexColors = false; bm.metalness = 0.75; bm.roughness = 0.28;
                  bm.envMap = vossenEnvTex; bm.envMapIntensity = 1.15;
                  bm.side = THREE.DoubleSide; bm.needsUpdate = true;
                  cloneM.material = bm;
                }
              } else if (mi === 1) {
                if (cloneM.material && cloneM.material.clone) {
                  const cm = cloneM.material.clone();
                  cm.vertexColors = false; cm.color.setHex(0xffffff);
                  cm.metalness = 0.45; cm.roughness = 0.25;
                  cm.side = THREE.DoubleSide; cm.needsUpdate = true;
                  cloneM.material = cm;
                }
              } else {
                cloneM.material = vossenSilverMat;
              }
              alloyInner.add(cloneM);
            }
            const aBox = new THREE.Box3().setFromObject(alloyInner);
            const aCtr = aBox.getCenter(new THREE.Vector3());
            alloyInner.position.set(-aCtr.x, -aCtr.y, -aCtr.z);
            const alloyUnit = new THREE.Group();
            alloyUnit.add(alloyInner);
            // Match exact Seltos outer diameter (1.0194 * 0.7038 = 0.7175m) & width (0.500 * 0.5736 = 0.2868m)
            alloyUnit.scale.set(0.5736, 0.7038, 0.7038);
            for (let i = 0; i < 4; i++) {
              const c = parts.corners[i];
              if (!c || !c.spinGroup) continue;
              const isRight = (i === 1 || i === 3);
              const rimClone = alloyUnit.clone(true);
              rimClone.name = `seltos_vossen_alloy_${i}`;
              rimClone.rotation.y = isRight ? Math.PI : 0;
              c.spinGroup.add(rimClone);
            }
          };

          // Center original steeringwheel (node[25], mesh=16) on exact PCA column axis (18.47 deg tilt baked in vertices)
          const swNode = findExact("steeringwheel");
          if (swNode) {
            swNode.updateMatrixWorld(true);
            tmpBox.setFromObject(swNode);
            tmpBox.getCenter(tmpCtr);
            const colAxis = new THREE.Vector3(0.00110, 0.31688, 0.94847).normalize();
            const swTilt = new THREE.Group();
            swNode.parent.add(swTilt);
            const pCtr = tmpCtr.clone();
            swNode.parent.worldToLocal(pCtr);
            swTilt.position.copy(pCtr);
            swTilt.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), colAxis);
            swTilt.updateMatrixWorld(true);
            const swSpin = new THREE.Group();
            swTilt.add(swSpin);
            swSpin.updateMatrixWorld(true);
            swSpin.attach(swNode);
            parts.steeringWheel = swSpin;
            parts.steeringAxis = "z";
            parts.steeringDir = 1;
          }

          // Remove yellow GTA plates (FrontPlate, RearPlate, vehicle_licenseplate) and mount OG Indian plates
          for (const plateNodeName of ["frontplate", "rearplate"]) {
            const pn = findExact(plateNodeName);
            if (pn) pn.visible = false;
          }
          rawScene.traverse((o) => {
            if (!o.isMesh || !o.material) return;
            const mats = Array.isArray(o.material) ? o.material : [o.material];
            if (mats.every((m) => m && (m.name || "").toLowerCase() === "vehicle_licenseplate")) {
              o.visible = false;
            }
          });
          const indPlateAssets = getIndPlateAssets();
          if (indPlateAssets) {
            const frontPlate = new THREE.Mesh(indPlateAssets.plateGeo, indPlateAssets.plateMats);
            frontPlate.name = "seltos_plate_front";
            frontPlate.position.set(0.001, -0.4082, -2.388);
            frontPlate.rotation.set(0, Math.PI, 0);
            frontPlate.scale.set(0.92, 0.92, 1.0);
            frontPlate.castShadow = false;
            frontPlate.receiveShadow = false;
            rawScene.add(frontPlate);

            const rearPlate = new THREE.Mesh(indPlateAssets.plateGeo, indPlateAssets.plateMats);
            rearPlate.name = "seltos_plate_rear";
            rearPlate.position.set(-0.0012, 0.0884, 1.930);
            rearPlate.rotation.set(-0.15, 0, 0);
            rearPlate.scale.set(0.92, 0.92, 1.0);
            rearPlate.castShadow = false;
            rearPlate.receiveShadow = false;
            rawScene.add(rearPlate);
          }

          // Brezza-style central front grille red/blue LED flasher modules (4-pod symmetrical)
          {
            const strobeGroup = new THREE.Group();
            const podGeo = new THREE.BoxGeometry(0.105, 0.028, 0.020);
            const ledCellGeo = new THREE.BoxGeometry(0.018, 0.014, 0.008);
            const lensGeo = new THREE.BoxGeometry(0.096, 0.020, 0.004);
            const housingMat = new THREE.MeshStandardMaterial({ color: 0x090b10, roughness: 0.45, metalness: 0.45 });
            const lensMat = new THREE.MeshStandardMaterial({
              color: 0xdbeafe,
              roughness: 0.12,
              metalness: 0.10,
              transparent: true,
              opacity: 0.28,
              depthWrite: false,
            });
            const redLedMat = new THREE.MeshStandardMaterial({ color: 0x3a0505, emissive: new THREE.Color(0xff1414), emissiveIntensity: 0, roughness: 0.15, toneMapped: false });
            const blueLedMat = new THREE.MeshStandardMaterial({ color: 0x05153a, emissive: new THREE.Color(0x1e7bff), emissiveIntensity: 0, roughness: 0.15, toneMapped: false });
            const glowCanvas = document.createElement("canvas");
            glowCanvas.width = 64; glowCanvas.height = 64;
            const gCtx = glowCanvas.getContext("2d");
            const grad = gCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
            grad.addColorStop(0, "rgba(255,255,255,0.95)");
            grad.addColorStop(0.45, "rgba(255,255,255,0.38)");
            grad.addColorStop(1, "rgba(255,255,255,0)");
            gCtx.fillStyle = grad; gCtx.fillRect(0, 0, 64, 64);
            const glowTex = new THREE.CanvasTexture(glowCanvas);
            const redGlowMat = new THREE.MeshBasicMaterial({ map: glowTex, color: 0xff2222, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
            const blueGlowMat = new THREE.MeshBasicMaterial({ map: glowTex, color: 0x2288ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
            const glowGeo = new THREE.PlaneGeometry(0.22, 0.12);
            const ledOffsets = [-0.032, -0.011, 0.011, 0.032];
            const makeStrobePod = (xPos, zPos, ledMat, glowMat) => {
              const pod = new THREE.Group();
              pod.position.set(xPos, -0.09, zPos);
              const housing = new THREE.Mesh(podGeo, housingMat);
              pod.add(housing);
              for (let li = 0; li < ledOffsets.length; li++) {
                const cell = new THREE.Mesh(ledCellGeo, ledMat);
                cell.position.set(ledOffsets[li], 0, -0.009);
                pod.add(cell);
              }
              const lens = new THREE.Mesh(lensGeo, lensMat);
              lens.position.z = -0.013;
              pod.add(lens);
              const glow = new THREE.Mesh(glowGeo, glowMat);
              glow.position.z = -0.017; glow.rotation.y = Math.PI;
              pod.add(glow);
              strobeGroup.add(pod);
            };
            makeStrobePod(-0.27, -2.292, redLedMat, redGlowMat);
            makeStrobePod(-0.11, -2.306, redLedMat, redGlowMat);
            makeStrobePod(0.11, -2.306, blueLedMat, blueGlowMat);
            makeStrobePod(0.27, -2.292, blueLedMat, blueGlowMat);
            const strobeLight = new THREE.PointLight(0xff1a1a, 0, 5.5, 1.8);
            strobeLight.position.set(0, -0.09, -2.37);
            strobeGroup.add(strobeLight);
            rawScene.add(strobeGroup);
            parts.custom.policeStrobe = { redMat: redLedMat, blueMat: blueLedMat, redGlow: redGlowMat, blueGlow: blueGlowMat, pointLight: strobeLight };
          }

          const finishSeltosReady = () => {
            if (buildGen !== _buildGeneration) { resolve(parts); return; }
            carRoot.visible = true;
            setModelLoadStatus("", 100);
            if (typeof onReady === "function") onReady(parts);
            resolve(parts);
          };
          if (ApexSim._cachedBrezzaAlloyGltf) {
            installBrezzaVossenOnSeltos(ApexSim._cachedBrezzaAlloyGltf);
            finishSeltosReady();
          } else {
            setModelLoadStatus("Fitting Brezza Vossen alloys...", 96);
            loader.load(
              "assets/vehicles/brezza_vossen_alloy.glb",
              (vGltf) => {
                ApexSim._cachedBrezzaAlloyGltf = vGltf;
                installBrezzaVossenOnSeltos(vGltf);
                finishSeltosReady();
              },
              undefined,
              () => {
                for (let i = 0; i < 4; i++) { if (wNodes[i]) wNodes[i].visible = true; }
                finishSeltosReady();
              }
            );
          }
        },
        (err) => {
          setModelLoadStatus("Failed to load Kia Seltos — please refresh", 100);
          console.error("Failed to load kia_seltos.glb:", err);
          reject(err);
        }
      );
    });
    return parts;
  }

  /**
   * Build the Toyota Hilux 2.8L GD-6 4x4 from assets/vehicles/toyota_hilux.glb (original uncompressed textures & geometry)
   */
  function buildToyotaHiluxModel(carRoot, spec, assets, onReady) {
    const buildGen = _buildGeneration;
    const L = spec.chassis.wheelbase;
    const wf = spec.chassis.frontWeightBias;
    const a = L * (1 - wf);
    const b = L * wf;
    const cgH = spec.chassis.cgHeight;
    const len = spec.style.length;

    const bodyTiltGroup = new THREE.Group();
    // Exact Hilux GLB ground contact: wheel center y=-0.026, radius=0.4134 -> lowest point -0.4394
    bodyTiltGroup.position.set(0, 0.4394 - cgH, 0.0165);
    carRoot.add(bodyTiltGroup);

    const corners = [0, 1, 2, 3].map(() => ({
      hubGroup: new THREE.Group(),
      knuckleYaw: new THREE.Group(),
      knuckleCamber: new THREE.Group(),
      spinGroup: new THREE.Group(),
      rotorMat: new THREE.MeshStandardMaterial({ color: 0x565e69 }),
    }));
    const tf = spec.chassis.trackFront * 0.5;
    const tr = spec.chassis.trackRear * 0.5;
    const cornerPos = [
      { x: -tf, y: spec.tires.front.radiusM - cgH, z: -b },
      { x:  tf, y: spec.tires.front.radiusM - cgH, z: -b },
      { x: -tr, y: spec.tires.rear.radiusM - cgH,  z:  a },
      { x:  tr, y: spec.tires.rear.radiusM - cgH,  z:  a },
    ];
    for (let i = 0; i < 4; i++) {
      corners[i].hubGroup.position.set(cornerPos[i].x, cornerPos[i].y, cornerPos[i].z);
      corners[i].hubGroup.add(corners[i].knuckleYaw);
      corners[i].knuckleYaw.add(corners[i].knuckleCamber);
      corners[i].knuckleCamber.add(corners[i].spinGroup);
      carRoot.add(corners[i].hubGroup);
    }

    const attachments = createAttachmentGroup(cgH);
    carRoot.add(attachments.group);

    // Lightweight 1-draw-call shadow proxy
    const shadowProxyGrp = new THREE.Group();
    const shadowProxyMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    const proxyHull = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.92, len * 0.88), shadowProxyMat);
    proxyHull.position.set(0, 0.96 - cgH, 0.0);
    proxyHull.castShadow = true;
    shadowProxyGrp.add(proxyHull);
    carRoot.add(shadowProxyGrp);

    const aoShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.38, len + 0.55),
      new THREE.MeshBasicMaterial({ map: assets && assets.aoBlobTex ? assets.aoBlobTex : null, transparent: true, opacity: 0.78, depthWrite: false })
    );
    aoShadow.rotation.x = -Math.PI / 2;
    aoShadow.position.set(0, 0.025 - cgH, 0.0);
    aoShadow.visible = false;
    carRoot.add(aoShadow);

    const mechFrameGroup = new THREE.Group();
    mechFrameGroup.visible = false;
    carRoot.add(mechFrameGroup);

    const wireOverlay = new THREE.Group();
    wireOverlay.visible = false;
    carRoot.add(wireOverlay);

    const shellMeshes = [], glassMeshes = [], interiorMeshes = [];
    const headMats = [], drlMats = [], brakeMats = [], tailMats = [], revMats = [], indLeftMats = [], indRightMats = [];

    let _readyPromise = null;
    const parts = {
      bodyTiltGroup,
      corners,
      baseWheelRadius: spec.tires.front.radiusM,
      specWidthMm: Math.round((spec.tires.front.widthM || 0.257) * 1000),
      shellMeshes,
      glassMeshes,
      interiorMeshes,
      shadowProxyGrp,
      aoShadow,
      mechFrameGroup,
      wireOverlay,
      attachments,
      headLightMat: headMats,
      drlMat: drlMats,
      brakeLightMat: brakeMats,
      tailLightMat: tailMats,
      reverseLightMat: revMats,
      indLeftMat: indLeftMats,
      indRightMat: indRightMats,
      steeringWheel: null,
      steeringAxis: "z",
      steeringDir: 1,
      gearStickGroup: new THREE.Group(),
      bodyPaintMat: null,
      skipSetupWheelScale: true,
      lockWheelConfig: true,
      readyPromise: () => _readyPromise,
      custom: { glassMats: [] },
    };

    const loader = new THREE.GLTFLoader();
    carRoot.visible = false;
    setModelLoadStatus("Loading Toyota Hilux: 0%", 2);
    _readyPromise = new Promise((resolve, reject) => {
      loadGlbResilient(
        loader,
        "assets/vehicles/toyota_hilux.glb",
        "Toyota Hilux",
        31790164,
        (gltf) => {
          setModelLoadStatus("Preparing Toyota Hilux...", 92);
          if (buildGen !== _buildGeneration) { resolve(parts); return; }
          const rawScene = gltf.scene;
          const envTex = assets && assets.envTex ? assets.envTex : null;

          bodyTiltGroup.add(rawScene);
          carRoot.updateMatrixWorld(true);

          const findExact = (name) => {
            let found = null;
            rawScene.traverse((o) => {
              if (!found && (o.name || "").toLowerCase() === name.toLowerCase()) found = o;
            });
            return found;
          };

          // Hide unused GTA leftover/LOD placeholder nodes
          for (const unusedName of [
            "overheat", "overheat_2", "neon_l", "neon_r", "neon_f", "neon_b",
            "phys_wheel_lf", "wheelmesh_lf", "wheelmesh_lf_l1", "wheelmesh_lf_l2", "wheelmesh_lf_ng",
          ]) {
            const un = findExact(unusedName);
            if (un) un.visible = false;
          }

          // Identify original 4 wheel nodes
          const wheelNodeNames = ["wheel_lf_wheel", "wheel_rf_wheel", "wheel_lr_wheel", "wheel_rr_wheel"];
          const wNodes = wheelNodeNames.map((n) => findExact(n));
          const wheelSet = new Set();
          for (const wn of wNodes) {
            if (wn) wn.traverse((o) => wheelSet.add(o));
          }

          // Clone light-emitter materials by node name so lights toggle independently without affecting other meshes
          const lightBuckets = [
            { names: ["headlight_l", "headlight_r"], target: headMats, color: 0xfff8ea },
            { names: ["extralight_1", "extralight_2"], target: drlMats, color: 0xf8fbff },
            { names: ["taillight_l", "taillight_r"], target: tailMats, color: 0xcc1818 },
            { names: ["brakelight_l", "brakelight_r", "brakelight_m"], target: brakeMats, color: 0xff1e1e },
            { names: ["reversinglight_l", "reversinglight_r"], target: revMats, color: 0xffffff },
            { names: ["indicator_lf", "indicator_lr"], target: indLeftMats, color: 0xff9500 },
            { names: ["indicator_rf", "indicator_rr"], target: indRightMats, color: 0xff9500 },
          ];
          for (const bkt of lightBuckets) {
            for (const nm of bkt.names) {
              const nd = findExact(nm);
              if (!nd) continue;
              nd.traverse((o) => {
                if (!o.isMesh || !o.material) return;
                const cloneLightMat = (m) => {
                  const mn = (m.name || "").toLowerCase();
                  if (!mn.includes("light") && !mn.includes("emissive")) return m;
                  const cm = m.clone();
                  cm.vertexColors = false;
                  cm.emissive = new THREE.Color(bkt.color);
                  cm.emissiveIntensity = 0;
                  bkt.target.push(cm);
                  return cm;
                };
                o.material = Array.isArray(o.material) ? o.material.map(cloneLightMat) : cloneLightMat(o.material);
              });
            }
          }

          // Preserve all original high-resolution Hilux textures & geometry while tuning PBR response
          const seenMats = new Set();
          rawScene.traverse((o) => {
            if (!o.isMesh || !o.material) return;
            o.castShadow = false;
            o.receiveShadow = !wheelSet.has(o);
            const mats = Array.isArray(o.material) ? o.material : [o.material];
            let isGlass = false;
            for (const m of mats) {
              if (!m) continue;
              const mn = (m.name || "").toLowerCase();
              if (mn.includes("vehglass")) isGlass = true;
              if (seenMats.has(m)) continue;
              seenMats.add(m);
              if (envTex) m.envMap = envTex;
              if (mn.includes("paint1")) {
                m.metalness = 0.38;
                m.roughness = 0.24;
                m.envMapIntensity = 1.25;
                m.color.set(spec.color || "#e2e8f0");
                if (!parts.bodyPaintMat) {
                  parts.bodyPaintMat = m;
                  parts.custom.stealthMat = m;
                }
              } else if (mn.includes("vehglass")) {
                m.transparent = true;
                m.opacity = 0.36;
                m.roughness = 0.08;
                m.metalness = 0.12;
                m.envMapIntensity = 1.35;
                m.depthWrite = false;
                if (parts.custom.glassMats.indexOf(m) === -1) parts.custom.glassMats.push(m);
              } else if (mn.includes("tire")) {
                m.roughness = 0.84;
                m.metalness = 0.04;
              } else if (mn.includes("dash_emissive")) {
                m.vertexColors = false;
                m.color.setHex(0xffffff);
                m.emissive.setHex(0xffffff);
                if (m.map) m.emissiveMap = m.map;
                m.emissiveIntensity = 0.85;
                m.roughness = 0.35;
                m.metalness = 0.05;
                m.side = THREE.DoubleSide;
              } else if (mn.includes("vehicle_badges")) {
                m.side = THREE.DoubleSide;
                m.transparent = true;
                m.alphaTest = 0.08;
                m.depthWrite = false;
                m.metalness = 0.65;
                m.roughness = 0.22;
                m.envMapIntensity = 1.5;
              } else if (mn.includes("vehicle_mesh")) {
                m.side = THREE.DoubleSide;
                m.roughness = 0.56;
                m.metalness = 0.10;
                m.envMapIntensity = 1.0;
              }
              m.needsUpdate = true;
            }
            if (isGlass) glassMeshes.push(o);
            else if (!wheelSet.has(o)) shellMeshes.push(o);
          });

          // Hide original Hilux wheel nodes & measure exact hub positions/dimensions for Thar Roxx custom alloy fitment
          const tmpBox = new THREE.Box3();
          const tmpCtr = new THREE.Vector3();
          const tmpSize = new THREE.Vector3();
          const wheelMetrics = [];
          carRoot.updateMatrixWorld(true);
          for (let i = 0; i < 4; i++) {
            const wn = wNodes[i];
            if (!wn) continue;
            wn.updateMatrixWorld(true);
            tmpBox.setFromObject(wn);
            tmpBox.getCenter(tmpCtr);
            tmpBox.getSize(tmpSize);
            const localHub = tmpCtr.clone();
            carRoot.worldToLocal(localHub);
            corners[i].hubGroup.position.copy(localHub);
            corners[i].hubGroup.updateMatrixWorld(true);
            wheelMetrics[i] = {
              dia: Math.max(0.5, Math.max(tmpSize.y, tmpSize.z)),
              width: Math.max(0.18, tmpSize.x),
            };
            wn.visible = false;
          }

          // Center the original steering wheel on its exact rim hub & tilted column axis
          // (NODE 60 'steeringwheel' has empty transform; 16.4 deg column tilt is baked into vertices)
          const swNode = findExact("steeringwheel");
          if (swNode) {
            swNode.updateMatrixWorld(true);
            tmpBox.setFromObject(swNode);
            tmpBox.getCenter(tmpCtr);
            const colAxis = new THREE.Vector3(-0.00844, 0.28235, 0.95928).normalize();
            const swTilt = new THREE.Group();
            swNode.parent.add(swTilt);
            const pCtr = tmpCtr.clone();
            swNode.parent.worldToLocal(pCtr);
            swTilt.position.copy(pCtr);
            swTilt.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), colAxis);
            swTilt.updateMatrixWorld(true);
            const swSpin = new THREE.Group();
            swTilt.add(swSpin);
            swSpin.updateMatrixWorld(true);
            swSpin.attach(swNode);
            parts.steeringWheel = swSpin;
            parts.steeringAxis = "z";
            parts.steeringDir = 1;
          }

          // Hide the tiny sub-widget dials mesh (node[74]) so nothing sits inside the full-size cluster
          const dialsNode = findExact("dials");
          if (dialsNode) dialsNode.visible = false;

          // Replace the ENTIRE baked cluster screen inside misc_f prim[0] (interiordfs UV: x:325..660, y:3..120)
          // while preserving every other interior button/trim pixel on the 1024x1024 interiordfs texture.
          const miscFNode = findExact("misc_f");
          if (miscFNode) {
            let clusterMat = null;
            miscFNode.traverse((o) => {
              if (!o.isMesh || !o.material) return;
              const ms = Array.isArray(o.material) ? o.material : [o.material];
              for (let k = 0; k < ms.length; k++) {
                const m = ms[k];
                if (m && (m.name || "").toLowerCase().includes("dash_emissive")) {
                  clusterMat = m;
                  break;
                }
              }
            });
            if (clusterMat && clusterMat.map && clusterMat.map.image) {
              const srcImg = clusterMat.map.image;
              const W = 1024, H = 1024;
              const dCanvas = document.createElement("canvas");
              dCanvas.width = W;
              dCanvas.height = H;
              const dCtx = dCanvas.getContext("2d");
              dCtx.drawImage(srcImg, 0, 0, W, H);

              const dTex = new THREE.CanvasTexture(dCanvas);
              dTex.flipY = false;
              dTex.colorSpace = THREE.SRGBColorSpace;
              dTex.minFilter = THREE.LinearFilter;
              dTex.magFilter = THREE.LinearFilter;
              dTex.generateMipmaps = false;

              clusterMat.vertexColors = false;
              clusterMat.color.setHex(0xffffff);
              clusterMat.map = dTex;
              clusterMat.emissive.setHex(0xffffff);
              clusterMat.emissiveMap = dTex;
              clusterMat.emissiveIntensity = 1.02;
              clusterMat.roughness = 0.28;
              clusterMat.metalness = 0.05;
              clusterMat.side = THREE.DoubleSide;
              clusterMat.needsUpdate = true;

              let lastSig = "";
              let smoothSpd = 0;
              let smoothRpm = 0;

              const drawHiluxDials = (sim, dt) => {
                const engOn = !!(sim && sim.drivetrain && sim.drivetrain.engineRunning);
                const rawSpd = Math.max(0, Math.min(220, Math.abs((sim && sim.speedKmh) || 0)));
                const rawRpm = engOn ? Math.max(0, Math.min(6000, (sim && sim.drivetrain && sim.drivetrain.rpm) || 0)) : 0;
                const alpha = 1 - Math.exp(-14 * Math.min(0.05, dt || 0.016));
                smoothSpd += (rawSpd - smoothSpd) * alpha;
                smoothRpm += (rawRpm - smoothRpm) * alpha;

                const spdInt = Math.round(smoothSpd);
                const rpmQ = Math.round(smoothRpm / 60);
                const gearRaw = (sim && sim.drivetrain) ? sim.drivetrain.gear : 0;
                const gearTxt = gearRaw === -1 ? "R" : gearRaw === 0 ? "N" : `D${gearRaw}`;
                const fuelMax = (sim && sim.spec && sim.spec.engine && sim.spec.engine.fuelTankLiters) ? sim.spec.engine.fuelTankLiters : 80;
                const fuelL = (sim && sim.drivetrain && typeof sim.drivetrain.fuelLiters === "number" && isFinite(sim.drivetrain.fuelLiters))
                  ? Math.max(0, sim.drivetrain.fuelLiters)
                  : null;
                const fuelFrac = fuelL !== null ? Math.max(0, Math.min(1, fuelL / fuelMax)) : null;
                const tempC = (sim && sim.drivetrain && typeof sim.drivetrain.engineTempC === "number" && isFinite(sim.drivetrain.engineTempC))
                  ? sim.drivetrain.engineTempC
                  : null;
                const hlOn = !!(sim && sim.lighting && sim.lighting.headlights >= 2);
                const blinkNow = !!(sim && sim.lighting && sim.lighting.indicatorPhase < 0.5);
                const indL = !!(sim && sim.lighting && (sim.lighting.leftIndicator || sim.lighting.hazards) && blinkNow);
                const indR = !!(sim && sim.lighting && (sim.lighting.rightIndicator || sim.lighting.hazards) && blinkNow);
                const hbOn = !!(sim && sim.controls && sim.controls.handbrake > 0.2);
                const tcsOn = !!(sim && sim.electronics && sim.electronics.tcsActive);
                const absOn = !!(sim && sim.electronics && sim.electronics.absActive);
                const odoKm = (sim && sim.drivetrain && typeof sim.drivetrain.odometerKm === "number" && isFinite(sim.drivetrain.odometerKm))
                  ? Math.floor(sim.drivetrain.odometerKm)
                  : null;
                const rangeKm = (fuelL !== null) ? Math.round(fuelL * 9.5) : null;
                const nowDate = new Date();
                const clockTxt = `${nowDate.getHours()}:${String(nowDate.getMinutes()).padStart(2, "0")}`;

                const fuelQ = fuelFrac === null ? "n" : Math.round(fuelFrac * 12);
                const tempQ = tempC === null ? "n" : Math.round(tempC / 5);
                const sig = `${engOn?1:0}|${spdInt}|${rpmQ}|${gearTxt}|${fuelQ}|${tempQ}|${hlOn?1:0}|${indL?1:0}|${indR?1:0}|${hbOn?1:0}|${tcsOn?1:0}|${absOn?1:0}|${odoKm}|${clockTxt}`;
                if (sig === lastSig) return;
                lastSig = sig;

                // Full green-marked Toyota Hilux cluster UV region inside interiordfs (1024x1024)
                const mx = 324, my = 2, mw = 338, mh = 120;
                const cx = mx + mw * 0.5;
                const cy = my + 69;
                const rOuter = 50;
                const rInner = 42;

                // Completely cover old baked meter with dark charcoal background
                dCtx.fillStyle = "#080b10";
                dCtx.fillRect(mx, my, mw, mh);

                // Subtle center blue radial illumination
                const bgGlow = dCtx.createRadialGradient(cx, cy - 6, 8, cx, cy, 88);
                bgGlow.addColorStop(0, "rgba(37, 99, 235, 0.24)");
                bgGlow.addColorStop(0.65, "rgba(15, 23, 42, 0.14)");
                bgGlow.addColorStop(1, "rgba(8, 11, 16, 0)");
                dCtx.fillStyle = bgGlow;
                dCtx.fillRect(mx, my, mw, mh);

                // Subtle blue curved wave accents inside the RPM dial
                dCtx.save();
                dCtx.beginPath();
                dCtx.moveTo(cx - 40, cy - 2);
                dCtx.bezierCurveTo(cx - 16, cy - 28, cx + 14, cy + 8, cx + 40, cy - 16);
                dCtx.strokeStyle = "rgba(96, 165, 250, 0.26)";
                dCtx.lineWidth = 2.4;
                dCtx.stroke();
                dCtx.beginPath();
                dCtx.moveTo(cx - 38, cy - 12);
                dCtx.bezierCurveTo(cx - 8, cy + 4, cx + 18, cy - 26, cx + 40, cy - 6);
                dCtx.strokeStyle = "rgba(56, 189, 248, 0.20)";
                dCtx.lineWidth = 1.6;
                dCtx.stroke();
                dCtx.restore();

                // Semi-circular RPM scale (0..6, representing x1000 r/min)
                const aStart = (140 * Math.PI) / 180;
                const aEnd = (400 * Math.PI) / 180;
                const aSweep = aEnd - aStart;
                const aRed = aStart + aSweep * (4.5 / 6);

                dCtx.beginPath();
                dCtx.arc(cx, cy, rOuter, aStart, aEnd);
                dCtx.strokeStyle = "rgba(226, 232, 240, 0.28)";
                dCtx.lineWidth = 2.4;
                dCtx.stroke();

                // Redline arc (4.5..6)
                dCtx.beginPath();
                dCtx.arc(cx, cy, rOuter, aRed, aEnd);
                dCtx.strokeStyle = "#ef4444";
                dCtx.lineWidth = 3.2;
                dCtx.stroke();

                // Major/minor ticks & numerals 0..6
                dCtx.textAlign = "center";
                dCtx.textBaseline = "middle";
                for (let n = 0; n <= 12; n++) {
                  const f = n / 12;
                  const ang = aStart + aSweep * f;
                  const isMajor = (n % 2 === 0);
                  const r0 = isMajor ? rOuter - 5.5 : rOuter - 3.0;
                  dCtx.beginPath();
                  dCtx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
                  dCtx.lineTo(cx + Math.cos(ang) * rOuter, cy + Math.sin(ang) * rOuter);
                  dCtx.strokeStyle = (f >= 4.5 / 6) ? "#ef4444" : "#f8fafc";
                  dCtx.lineWidth = isMajor ? 1.8 : 1.0;
                  dCtx.stroke();
                  if (isMajor) {
                    const num = n / 2;
                    const rn = rInner - 4.5;
                    dCtx.fillStyle = num >= 5 ? "#fca5a5" : "#f8fafc";
                    dCtx.font = "700 8.5px sans-serif";
                    dCtx.fillText(String(num), cx + Math.cos(ang) * rn, cy + Math.sin(ang) * rn);
                  }
                }

                // Animated RPM needle
                const rpmNorm = Math.max(0, Math.min(1, smoothRpm / 6000));
                const aNeedle = aStart + aSweep * rpmNorm;
                dCtx.beginPath();
                dCtx.moveTo(cx + Math.cos(aNeedle) * (rInner - 2), cy + Math.sin(aNeedle) * (rInner - 2));
                dCtx.lineTo(cx + Math.cos(aNeedle) * (rOuter + 1.5), cy + Math.sin(aNeedle) * (rOuter + 1.5));
                dCtx.strokeStyle = rpmNorm >= 0.75 ? "#ef4444" : "#f8fafc";
                dCtx.lineWidth = 2.6;
                dCtx.stroke();

                // Large central digital speed + km/h + gear indicator
                dCtx.fillStyle = "#f8fafc";
                dCtx.textAlign = "center";
                dCtx.textBaseline = "middle";
                dCtx.font = "800 30px sans-serif";
                dCtx.fillText(String(spdInt), cx, cy - 11);
                dCtx.fillStyle = "#cbd5e1";
                dCtx.font = "600 8px sans-serif";
                dCtx.fillText("— km/h —", cx, cy + 8);
                dCtx.fillStyle = gearRaw === -1 ? "#f87171" : "#f8fafc";
                dCtx.font = "700 13px sans-serif";
                dCtx.fillText(gearTxt, cx, cy + 23);

                // Small x1000 r/min label
                dCtx.fillStyle = "#94a3b8";
                dCtx.font = "600 5.5px sans-serif";
                dCtx.textAlign = "left";
                dCtx.fillText("×1000", cx + 36, my + mh - 14);
                dCtx.fillText("r/min", cx + 36, my + mh - 8);

                // Turn signal arrows flanking top of RPM dial
                dCtx.fillStyle = indL ? "#22c55e" : "#112118";
                dCtx.beginPath();
                dCtx.moveTo(cx - 60, my + 16);
                dCtx.lineTo(cx - 52, my + 11);
                dCtx.lineTo(cx - 52, my + 21);
                dCtx.closePath();
                dCtx.fill();

                dCtx.fillStyle = indR ? "#22c55e" : "#112118";
                dCtx.beginPath();
                dCtx.moveTo(cx + 60, my + 16);
                dCtx.lineTo(cx + 52, my + 11);
                dCtx.lineTo(cx + 52, my + 21);
                dCtx.closePath();
                dCtx.fill();

                // Top-left: Outside temp (--°C neutral) & Top-right: Live clock
                dCtx.fillStyle = "#e2e8f0";
                dCtx.font = "600 9.5px sans-serif";
                dCtx.textAlign = "left";
                dCtx.fillText("--°C", mx + 52, my + 15);
                dCtx.textAlign = "right";
                dCtx.fillText(clockTxt, mx + mw - 52, my + 15);

                // Warning / lighting indicators
                if (hlOn) {
                  dCtx.fillStyle = "#38bdf8";
                  dCtx.font = "700 8px sans-serif";
                  dCtx.textAlign = "left";
                  dCtx.fillText("HI", mx + 52, my + 28);
                }
                if (tcsOn) {
                  dCtx.fillStyle = "#f59e0b";
                  dCtx.font = "700 7px sans-serif";
                  dCtx.textAlign = "left";
                  dCtx.fillText("TRC", mx + mw - 72, my + 48);
                }
                if (absOn) {
                  dCtx.fillStyle = "#f59e0b";
                  dCtx.font = "700 7px sans-serif";
                  dCtx.textAlign = "left";
                  dCtx.fillText("ABS", mx + mw - 72, my + 60);
                }
                if (hbOn) {
                  dCtx.fillStyle = "#ef4444";
                  dCtx.font = "800 8px sans-serif";
                  dCtx.textAlign = "right";
                  dCtx.fillText("(P)", mx + mw - 14, my + mh - 11);
                }

                // LEFT vertical engine-temperature gauge (C-H) with segmented bars & coolant symbol
                const tx = mx + 26, ty = my + 28, th = 62;
                dCtx.fillStyle = "#cbd5e1";
                dCtx.font = "700 8px sans-serif";
                dCtx.textAlign = "right";
                dCtx.fillText("H", tx - 3, ty + 3);
                dCtx.fillText("C", tx - 3, ty + th - 2);
                dCtx.fillStyle = "rgba(226, 232, 240, 0.35)";
                dCtx.fillRect(tx, ty, 1.5, th);
                const tSegs = 6;
                const tLit = tempC === null ? 0 : Math.max(1, Math.min(tSegs, Math.round(((tempC - 50) / 70) * tSegs)));
                for (let s = 0; s < tSegs; s++) {
                  const sy = ty + th - 8 - s * 10;
                  dCtx.fillStyle = s < tLit ? (s >= 5 ? "#ef4444" : "#f8fafc") : "rgba(226, 232, 240, 0.14)";
                  dCtx.fillRect(tx + 4, sy, 8, 6);
                }
                dCtx.fillStyle = "#94a3b8";
                dCtx.fillRect(tx + 17, ty + th * 0.5 - 6, 2, 10);
                dCtx.beginPath();
                dCtx.arc(tx + 18, ty + th * 0.5 + 5, 3, 0, Math.PI * 2);
                dCtx.fill();

                // RIGHT vertical fuel gauge (E-F) with segmented bars & fuel-pump symbol
                const fx = mx + mw - 28, fy = my + 28, fh = 62;
                dCtx.fillStyle = "#cbd5e1";
                dCtx.font = "700 8px sans-serif";
                dCtx.textAlign = "left";
                dCtx.fillText("F", fx + 4, fy + 3);
                dCtx.fillText("E", fx + 4, fy + fh - 2);
                dCtx.fillStyle = "rgba(226, 232, 240, 0.35)";
                dCtx.fillRect(fx, fy, 1.5, fh);
                const fSegs = 6;
                const fLit = fuelFrac === null ? 0 : Math.max(0, Math.min(fSegs, Math.round(fuelFrac * fSegs)));
                for (let s = 0; s < fSegs; s++) {
                  const sy = fy + fh - 8 - s * 10;
                  dCtx.fillStyle = s < fLit ? (fLit <= 1 ? "#ef4444" : "#f8fafc") : "rgba(226, 232, 240, 0.14)";
                  dCtx.fillRect(fx - 12, sy, 8, 6);
                }
                dCtx.fillStyle = (fuelFrac !== null && fuelFrac < 0.15) ? "#ef4444" : "#e2e8f0";
                dCtx.fillRect(fx - 22, fy + fh * 0.5 - 5, 6, 9);
                dCtx.fillStyle = "#080b10";
                dCtx.fillRect(fx - 21, fy + fh * 0.5 - 3, 4, 3);

                // Bottom-left: Odometer & Bottom-right: Fuel range
                dCtx.fillStyle = "#e2e8f0";
                dCtx.font = "600 8.5px sans-serif";
                dCtx.textAlign = "left";
                dCtx.fillText(odoKm !== null ? `${odoKm} km` : "-- km", mx + 52, my + mh - 10);
                dCtx.textAlign = "right";
                dCtx.fillText(rangeKm !== null ? `${rangeKm} km` : "-- km", mx + mw - 52, my + mh - 10);

                clusterMat.emissiveIntensity = hlOn ? 1.15 : 0.96;
                dTex.needsUpdate = true;
              };

              drawHiluxDials(null, 0.016);
              parts.custom.hiluxCluster = { update: drawHiluxDials };
            }
          }

          // Install exact Thar Roxx custom alloy + tyre assembly (assets/vehicles/thar_roxx_alloy_wheel.glb)
          const finishHiluxReady = () => {
            if (buildGen !== _buildGeneration) { resolve(parts); return; }
            carRoot.visible = true;
            setModelLoadStatus(null);
            if (typeof onReady === "function") onReady(parts);
            resolve(parts);
          };

          const roxxTireMat = new THREE.MeshStandardMaterial({
            color: 0x16181c,
            roughness: 0.86,
            metalness: 0.05,
            side: THREE.FrontSide,
          });
          const roxxRimMat = new THREE.MeshStandardMaterial({
            color: 0x111318,
            roughness: 0.28,
            metalness: 0.72,
            envMap: envTex,
            envMapIntensity: 1.1,
            side: THREE.FrontSide,
          });

          setModelLoadStatus("Fitting Thar Roxx alloys on Hilux...", 96);
          loadGlbResilient(
            loader,
            "assets/vehicles/thar_roxx_alloy_wheel.glb",
            "Thar Roxx Alloy Wheel",
            1202400,
            (wGltf) => {
              if (buildGen !== _buildGeneration) { resolve(parts); return; }
              const wBase = wGltf.scene;
              wBase.traverse((o) => {
                if (!o.isMesh || !o.material) return;
                o.castShadow = false;
                o.receiveShadow = true;
                const mn = (o.material.name || "").toLowerCase();
                if (mn === "tir") {
                  o.material = roxxTireMat;
                } else if (mn === "rim") {
                  o.material = roxxRimMat;
                } else if (envTex) {
                  o.material.envMap = envTex;
                  o.material.envMapIntensity = 1.15;
                  o.material.side = THREE.FrontSide;
                }
                o.material.needsUpdate = true;
              });
              wBase.updateMatrixWorld(true);
              const bBox = new THREE.Box3().setFromObject(wBase);
              const bSize = bBox.getSize(new THREE.Vector3());
              const bCtr = bBox.getCenter(new THREE.Vector3());
              const rawDia = Math.max(0.1, Math.max(bSize.y, bSize.z));
              const rawWid = Math.max(0.1, bSize.x);

              for (let i = 0; i < 4; i++) {
                const wm = wheelMetrics[i];
                if (!wm) continue;
                const isRight = (i === 1 || i === 3);
                const radScale = wm.dia / rawDia;
                const widScale = wm.width / rawWid;
                const wClone = wBase.clone(true);
                // Re-center strictly on (0,0,0) inside spinGroup (wrap.scale applies scaling automatically)
                wClone.position.set(-bCtr.x, -bCtr.y, -bCtr.z);
                const wrap = new THREE.Group();
                wrap.scale.set(widScale, radScale, radScale);
                wrap.add(wClone);
                // Outer alloy face of extracted wheel is -X; rotate Y by PI on right side so normals stay outward
                const orient = new THREE.Group();
                orient.rotation.y = isRight ? Math.PI : 0;
                orient.add(wrap);
                corners[i].spinGroup.add(orient);
              }
              finishHiluxReady();
            },
            (wErr) => {
              console.warn("Thar Roxx alloy load failed, falling back to Hilux original wheels:", wErr);
              for (let i = 0; i < 4; i++) {
                const wn = wNodes[i];
                if (!wn) continue;
                wn.visible = true;
                corners[i].spinGroup.attach(wn);
                tmpBox.setFromObject(wn);
                tmpBox.getCenter(tmpCtr);
                wn.position.sub(corners[i].spinGroup.worldToLocal(tmpCtr.clone()));
              }
              finishHiluxReady();
            }
          );
        },
        (err) => {
          setModelLoadStatus("Failed to load Toyota Hilux — please refresh", 100);
          console.error("Failed to load toyota_hilux.glb:", err);
          reject(err);
        }
      );
    });
    return parts;
  }

  /**
   * Build the Tata Safari Kryotec 2.0L from assets/vehicles/tata_safari.glb (.gz)
   */
  function buildTataSafariModel(carRoot, spec, assets, onReady) {
    const buildGen = _buildGeneration;
    const L = spec.chassis.wheelbase;
    const wf = spec.chassis.frontWeightBias;
    const a = L * (1 - wf);
    const b = L * wf;
    const cgH = spec.chassis.cgHeight;
    const len = spec.style.length;

    const bodyTiltGroup = new THREE.Group();
    bodyTiltGroup.position.set(0, 0.512 - cgH, 0.1135);
    carRoot.add(bodyTiltGroup);

    const corners = [0, 1, 2, 3].map(() => ({
      hubGroup: new THREE.Group(),
      knuckleYaw: new THREE.Group(),
      knuckleCamber: new THREE.Group(),
      spinGroup: new THREE.Group(),
      rotorMat: new THREE.MeshStandardMaterial({ color: 0x565e69 }),
    }));
    const tf = spec.chassis.trackFront * 0.5;
    const tr = spec.chassis.trackRear * 0.5;
    const cornerPos = [
      { x: -tf, y: spec.tires.front.radiusM - cgH, z: -b },
      { x:  tf, y: spec.tires.front.radiusM - cgH, z: -b },
      { x: -tr, y: spec.tires.rear.radiusM - cgH,  z:  a },
      { x:  tr, y: spec.tires.rear.radiusM - cgH,  z:  a },
    ];
    for (let i = 0; i < 4; i++) {
      corners[i].hubGroup.position.set(cornerPos[i].x, cornerPos[i].y, cornerPos[i].z);
      corners[i].hubGroup.add(corners[i].knuckleYaw);
      corners[i].knuckleYaw.add(corners[i].knuckleCamber);
      corners[i].knuckleCamber.add(corners[i].spinGroup);
      carRoot.add(corners[i].hubGroup);
    }

    const attachments = createAttachmentGroup(cgH);
    carRoot.add(attachments.group);

    const shadowProxyGrp = new THREE.Group();
    const shadowProxyMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    const proxyHull = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.90, len * 0.88), shadowProxyMat);
    proxyHull.position.set(0, 0.90 - cgH, 0.0);
    proxyHull.castShadow = true;
    shadowProxyGrp.add(proxyHull);
    carRoot.add(shadowProxyGrp);

    const aoShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.34, len + 0.50),
      new THREE.MeshBasicMaterial({ map: assets && assets.aoBlobTex ? assets.aoBlobTex : null, transparent: true, opacity: 0.78, depthWrite: false })
    );
    aoShadow.rotation.x = -Math.PI / 2;
    aoShadow.position.set(0, 0.025 - cgH, 0.0);
    aoShadow.visible = false;
    carRoot.add(aoShadow);

    const mechFrameGroup = new THREE.Group();
    mechFrameGroup.visible = false;
    carRoot.add(mechFrameGroup);

    const wireOverlay = new THREE.Group();
    wireOverlay.visible = false;
    carRoot.add(wireOverlay);

    const shellMeshes = [], glassMeshes = [], interiorMeshes = [];
    const headMats = [], drlMats = [], brakeMats = [], tailMats = [], revMats = [], indLeftMats = [], indRightMats = [];

    let _readyPromise = null;
    const parts = {
      bodyTiltGroup,
      corners,
      baseWheelRadius: spec.tires.front.radiusM,
      specWidthMm: Math.round((spec.tires.front.widthM || 0.257) * 1000),
      shellMeshes,
      glassMeshes,
      interiorMeshes,
      shadowProxyGrp,
      aoShadow,
      mechFrameGroup,
      wireOverlay,
      attachments,
      headLightMat: headMats,
      drlMat: drlMats,
      brakeLightMat: brakeMats,
      tailLightMat: tailMats,
      reverseLightMat: revMats,
      indLeftMat: indLeftMats,
      indRightMat: indRightMats,
      steeringWheel: null,
      steeringAxis: "z",
      steeringDir: 1,
      gearStickGroup: new THREE.Group(),
      bodyPaintMat: null,
      skipSetupWheelScale: true,
      readyPromise: () => _readyPromise,
      custom: { glassMats: [] },
    };

    const loader = new THREE.GLTFLoader();
    carRoot.visible = false;
    setModelLoadStatus("Loading Tata Safari: 0%", 2);
    _readyPromise = new Promise((resolve, reject) => {
      loadGlbResilient(
        loader,
        "assets/vehicles/tata_safari.glb",
        "Tata Safari",
        31812368,
        (gltf) => {
          setModelLoadStatus("Preparing Tata Safari...", 92);
          if (buildGen !== _buildGeneration) { resolve(parts); return; }
          const rawScene = gltf.scene;
          const envTex = assets && assets.envTex ? assets.envTex : null;

          bodyTiltGroup.add(rawScene);
          carRoot.updateMatrixWorld(true);

          const findExact = (name) => {
            let found = null;
            rawScene.traverse((o) => {
              if (!found && (o.name || "").toLowerCase() === name.toLowerCase()) found = o;
            });
            return found;
          };

          for (const unusedName of [
            "phys_wheel_lf", "wheelmesh_lf", "wheelmesh_lf_l1", "wheelmesh_lf_l2", "wheelmesh_lf_ng",
          ]) {
            const un = findExact(unusedName);
            if (un) un.visible = false;
          }

          const wheelNodeNames = ["wheel_lf_wheel", "wheel_rf_wheel", "wheel_lr_wheel", "wheel_rr_wheel"];
          const wNodes = wheelNodeNames.map((n) => findExact(n));
          const wheelSet = new Set();
          for (const wn of wNodes) {
            if (wn) wn.traverse((o) => wheelSet.add(o));
          }

          const lightBuckets = [
            { names: ["headlight_l", "headlight_r"], target: headMats, color: 0xfff8ea },
            { names: ["taillight_l", "taillight_r"], target: tailMats, color: 0xcc1818 },
            { names: ["brakelight_l", "brakelight_r", "brakelight_m"], target: brakeMats, color: 0xff1e1e },
            { names: ["reversinglight_l", "reversinglight_r"], target: revMats, color: 0xffffff },
            { names: ["indicator_lf"], target: indLeftMats, color: 0xff9500 },
            { names: ["indicator_rf"], target: indRightMats, color: 0xff9500 },
          ];
          for (const bkt of lightBuckets) {
            for (const nm of bkt.names) {
              const nd = findExact(nm);
              if (!nd) continue;
              nd.traverse((o) => {
                if (!o.isMesh || !o.material) return;
                const cloneLightMat = (m) => {
                  const mn = (m.name || "").toLowerCase();
                  if (!mn.includes("light") && !mn.includes("emissive")) return m;
                  const cm = m.clone();
                  cm.vertexColors = false;
                  cm.emissive = new THREE.Color(bkt.color);
                  cm.emissiveIntensity = 0;
                  bkt.target.push(cm);
                  return cm;
                };
                o.material = Array.isArray(o.material) ? o.material.map(cloneLightMat) : cloneLightMat(o.material);
              });
            }
          }

          const seenMats = new Set();
          rawScene.traverse((o) => {
            if (!o.isMesh || !o.material) return;
            o.castShadow = false;
            o.receiveShadow = false;
            const mats = Array.isArray(o.material) ? o.material : [o.material];
            let isGlass = false;
            for (const m of mats) {
              if (!m) continue;
              const mn = (m.name || "").toLowerCase();
              if (mn.includes("vehglass")) isGlass = true;
              if (seenMats.has(m)) continue;
              seenMats.add(m);
              m.vertexColors = false;
              if (envTex) m.envMap = envTex;
              if (mn.includes("paint1")) {
                m.map = null;
                m.aoMap = null;
                m.metalness = 0.44;
                m.roughness = 0.22;
                m.envMapIntensity = 1.32;
                m.side = THREE.DoubleSide;
                // Pull paint layer cleanly in front of coplanar vehicle_detail2 (black) backing to eliminate Z-fighting
                m.polygonOffset = true;
                m.polygonOffsetFactor = -2;
                m.polygonOffsetUnits = -2;
                m.color.set(spec.color || "#d4a359");
                if (!parts.bodyPaintMat) {
                  parts.bodyPaintMat = m;
                  parts.custom.stealthMat = m;
                }
              } else if (mn.includes("vehglass")) {
                m.transparent = true;
                m.opacity = 0.36;
                m.roughness = 0.08;
                m.metalness = 0.12;
                m.envMapIntensity = 1.35;
                m.depthWrite = false;
                if (parts.custom.glassMats.indexOf(m) === -1) parts.custom.glassMats.push(m);
              } else if (mn.includes("tire")) {
                m.roughness = 0.84;
                m.metalness = 0.04;
              } else if (mn.includes("vehicle_interior2") || mn.includes("vehicle_mesh") || mn.includes("vehicle_detail2")) {
                m.side = THREE.DoubleSide;
                m.roughness = 0.56;
                m.metalness = 0.10;
                m.envMapIntensity = 1.0;
                if (mn.includes("vehicle_detail2")) {
                  m.polygonOffset = true;
                  m.polygonOffsetFactor = 1;
                  m.polygonOffsetUnits = 1;
                }
              }
              m.needsUpdate = true;
            }
            if (isGlass) glassMeshes.push(o);
            else if (!wheelSet.has(o)) shellMeshes.push(o);
          });

          const tmpBox = new THREE.Box3();
          const tmpCtr = new THREE.Vector3();
          const tmpSize = new THREE.Vector3();
          const wheelMetrics = [];
          carRoot.updateMatrixWorld(true);
          for (let i = 0; i < 4; i++) {
            const wn = wNodes[i];
            if (!wn) continue;
            wn.updateMatrixWorld(true);
            tmpBox.setFromObject(wn);
            tmpBox.getCenter(tmpCtr);
            tmpBox.getSize(tmpSize);
            wheelMetrics[i] = {
              dia: Math.max(0.55, Math.max(tmpSize.y, tmpSize.z)),
              width: Math.max(0.18, tmpSize.x),
            };
            const localHub = tmpCtr.clone();
            carRoot.worldToLocal(localHub);
            corners[i].hubGroup.position.copy(localHub);
            corners[i].hubGroup.updateMatrixWorld(true);
            wn.visible = false;
          }

          const swNode = findExact("steeringwheel");
          if (swNode) {
            swNode.updateMatrixWorld(true);
            tmpBox.setFromObject(swNode);
            tmpBox.getCenter(tmpCtr);
            const swPivot = new THREE.Group();
            swNode.parent.add(swPivot);
            const pCtr = tmpCtr.clone();
            swNode.parent.worldToLocal(pCtr);
            swPivot.position.copy(pCtr);
            swPivot.updateMatrixWorld(true);
            swPivot.attach(swNode);
            parts.steeringWheel = swPivot;
            parts.steeringAxis = "z";
            parts.steeringDir = 1;
          }

          const finishSafariReady = () => {
            if (buildGen !== _buildGeneration) { resolve(parts); return; }
            carRoot.visible = true;
            setModelLoadStatus(null);
            if (typeof onReady === "function") onReady(parts);
            resolve(parts);
          };

          const roxxTireMat = new THREE.MeshStandardMaterial({
            color: 0x16181c,
            roughness: 0.86,
            metalness: 0.05,
            side: THREE.FrontSide,
          });
          const roxxRimMat = new THREE.MeshStandardMaterial({
            color: 0x111318,
            roughness: 0.28,
            metalness: 0.72,
            envMap: envTex,
            envMapIntensity: 1.1,
            side: THREE.FrontSide,
          });

          setModelLoadStatus("Fitting Thar Roxx wheels on Safari...", 96);
          loadGlbResilient(
            loader,
            "assets/vehicles/thar_roxx_alloy_wheel.glb",
            "Thar Roxx Alloy Wheel",
            1202400,
            (wGltf) => {
              if (buildGen !== _buildGeneration) { resolve(parts); return; }
              const wBase = wGltf.scene;
              wBase.traverse((o) => {
                if (!o.isMesh || !o.material) return;
                o.castShadow = false;
                o.receiveShadow = false;
                const mn = (o.material.name || "").toLowerCase();
                if (mn === "tir") o.material = roxxTireMat;
                else if (mn === "rim") o.material = roxxRimMat;
                else if (envTex) {
                  o.material.envMap = envTex;
                  o.material.envMapIntensity = 1.15;
                  o.material.side = THREE.FrontSide;
                }
                o.material.needsUpdate = true;
              });
              wBase.updateMatrixWorld(true);
              const bBox = new THREE.Box3().setFromObject(wBase);
              const bSize = bBox.getSize(new THREE.Vector3());
              const bCtr = bBox.getCenter(new THREE.Vector3());
              const rawDia = Math.max(0.1, Math.max(bSize.y, bSize.z));
              const rawWid = Math.max(0.1, bSize.x);
              for (let i = 0; i < 4; i++) {
                const wm = wheelMetrics[i];
                if (!wm) continue;
                const isRight = (i === 1 || i === 3);
                const radScale = wm.dia / rawDia;
                const widScale = wm.width / rawWid;
                const wClone = wBase.clone(true);
                wClone.position.set(-bCtr.x, -bCtr.y, -bCtr.z);
                const wrap = new THREE.Group();
                wrap.scale.set(widScale, radScale, radScale);
                wrap.add(wClone);
                const orient = new THREE.Group();
                orient.rotation.y = isRight ? Math.PI : 0;
                orient.add(wrap);
                corners[i].spinGroup.add(orient);
              }
              finishSafariReady();
            },
            () => {
              // Fallback: restore original Safari wheels if alloy archive fails to load
              for (let i = 0; i < 4; i++) {
                const wn = wNodes[i];
                if (!wn) continue;
                wn.visible = true;
                corners[i].spinGroup.attach(wn);
              }
              finishSafariReady();
            }
          );
        },
        (err) => {
          setModelLoadStatus("Failed to load Tata Safari — please refresh", 100);
          console.error("Failed to load tata_safari.glb:", err);
          reject(err);
        }
      );
    });
    return parts;
  }

  const REGISTRY = {
    scorpio_n: buildScorpioNModel,
    defender_110: buildDefenderModel,
    fortuner_2021: buildFortunerModel,
    mahindra_bolero: buildBoleroModel,
    mahindra_thar_roxx: buildTharRoxxModel,
    mahindra_thar_2door: buildThar2DoorModel,
    mahindra_scorpio_s11: buildScorpioS11Model,
    mahindra_xuv_7xo: buildXuv7xoModel,
    hyundai_creta: buildCretaModel,
    kia_seltos: buildKiaSeltosModel,
    maruti_alto: buildMarutiAltoModel,
    maruti_swift: buildSwiftModel,
    maruti_baleno: buildBalenoModel,
    toyota_innova: buildInnovaModel,
    re_bullet_350: buildBullet350Model,
    hero_splendor: buildHeroSplendorModel,
    ford_endeavour: buildFordEndeavourModel,
    fortuner_legender: buildFortunerLegenderModel,
    bmw_m4: buildBmwM4Model,
    maruti_brezza: buildMarutiBrezzaModel,
    swaraj_855: buildSwaraj855Model,
    maruti_fronx: buildMarutiFronxModel,
    toyota_hilux: buildToyotaHiluxModel,
    tata_safari: buildTataSafariModel,
  };

  function buildVehicleModel(carRoot, spec, assets, onReady) {
    _buildGeneration++;
    _activeModelId = (spec && spec.modelId) || "scorpio_n";
    const builder = REGISTRY[_activeModelId] || buildScorpioNModel;
    return builder(carRoot, spec, assets, onReady);
  }

  /**
   * Lightweight Interactive Workshop 3D Live Preview Renderer.
   * Reuses the already-parsed Scorpio-N geometry from _cachedGlbScene so there is zero reload cost.
   */
  function createWorkshopPreview(canvas) {
    let glRenderer = null;
    let scene = null;
    let camera = null;
    let root = null;
    let bodyGroup = null;
    let attachments = null;
    let wheelMounts = [];
    let customMats = {};
    let yaw = 0.68;
    let pitch = 0.22;
    let dist = 5.6;
    let animId = null;
    let builtModelId = null;
    let autoSpin = true;
    let pendingSetup = null;

    function initPreview() {
      if (glRenderer || !canvas) return;
      glRenderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
      glRenderer.toneMapping = THREE.ACESFilmicToneMapping;
      glRenderer.toneMappingExposure = 1.18;
      glRenderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 2));

      scene = new THREE.Scene();
      scene.background = new THREE.Color(0x161c26);

      camera = new THREE.PerspectiveCamera(42, (canvas.clientWidth || 380) / (canvas.clientHeight || 240), 0.1, 100);
      const hemi = new THREE.HemisphereLight(0xeef6ff, 0x262d38, 1.15);
      const key = new THREE.DirectionalLight(0xfff7ed, 2.1);
      key.position.set(4.5, 6.5, 5.5);
      const fill = new THREE.DirectionalLight(0xcbd5e1, 0.95);
      fill.position.set(-4.5, 3.2, 4.0);
      const rimL = new THREE.DirectionalLight(0xf97316, 0.65);
      rimL.position.set(-5, 3, -4);
      scene.add(hemi, key, fill, rimL);

      const floor = new THREE.Mesh(
        new THREE.CircleGeometry(4.2, 48),
        new THREE.MeshStandardMaterial({ color: 0x14181f, roughness: 0.72, metalness: 0.25 })
      );
      floor.rotation.x = -Math.PI / 2;
      scene.add(floor);

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(2.6, 2.66, 64),
        new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.005;
      scene.add(ring);

      root = new THREE.Group();
      scene.add(root);

      let dragging = false, lx = 0, ly = 0;
      canvas.addEventListener("mousedown", (e) => { dragging = true; autoSpin = false; lx = e.clientX; ly = e.clientY; });
      global.addEventListener("mouseup", () => { dragging = false; });
      global.addEventListener("mousemove", (e) => {
        if (!dragging) return;
        yaw -= (e.clientX - lx) * 0.01;
        pitch = M.clamp(pitch + (e.clientY - ly) * 0.007, 0.05, 1.15);
        lx = e.clientX;
        ly = e.clientY;
      });
      canvas.addEventListener("wheel", (e) => {
        dist = M.clamp(dist + e.deltaY * 0.003, 3.2, 8.5);
        e.preventDefault();
      }, { passive: false });

      const activeProm = _readyPromises[_activeModelId] || _readyPromise;
      activeProm.then(buildFromCache).catch(() => {});
    }

    function buildFromCache() {
      const targetId = _activeModelId || "scorpio_n";
      const cachedScene = _cachedGlbScenes[targetId] || _cachedGlbScene;
      if (!root || !cachedScene) return;
      if (builtModelId === targetId) return;
      builtModelId = targetId;
      while (root.children.length > 0) root.remove(root.children[0]);

      bodyGroup = new THREE.Group();
      root.add(bodyGroup);

      const pMat = new THREE.MeshPhysicalMaterial({ color: 0x1a202c, metalness: 0.58, roughness: 0.20, clearcoat: 0.92, clearcoatRoughness: 0.10 });
      const roofMat = new THREE.MeshPhysicalMaterial({ color: 0xf1f5f9, metalness: 0.25, roughness: 0.22, clearcoat: 0.85 });
      const gMat = new THREE.MeshPhysicalMaterial({ color: 0x101c26, transparent: true, opacity: 0.36, metalness: 0.08, roughness: 0.06, depthWrite: false });
      const tailMat = new THREE.MeshPhysicalMaterial({ color: 0xb91c1c, transparent: true, opacity: 0.52, metalness: 0.06, roughness: 0.10, depthWrite: false });
      const cMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.80, roughness: 0.20 });
      const rMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.72, roughness: 0.20 });
      const rDarkMat = new THREE.MeshStandardMaterial({ color: 0x1e2430, metalness: 0.38, roughness: 0.38 });
      const tMat = new THREE.MeshStandardMaterial({ color: 0x1a1e26, metalness: 0.05, roughness: 0.78 });
      const chassisDarkMat = new THREE.MeshStandardMaterial({ color: 0x222832, metalness: 0.35, roughness: 0.48 });
      customMats = { stealthMat: pMat, clearGlassMat: gMat, tailLensMat: tailMat, chromeTrimMat: cMat, alloyRimMat: rMat, tireRubberMat: tMat, interiorMats: [] };

      const isDefender = targetId === "defender_110";
      const cloneGroup = new THREE.Group();
      cloneGroup.position.set(0, 0, isDefender ? 0.207 : 0.2722);
      bodyGroup.add(cloneGroup);

      cachedScene.updateWorldMatrix(true, true);
      const invRoot = new THREE.Matrix4().copy(cachedScene.matrixWorld).invert();
      const relMat = new THREE.Matrix4();
      const interiorSkipRegex = /(^int_|_int_|seats|seat_reck|dashboard|console|movsteer|sidewall|stich|speedo)/;

      cachedScene.traverse((obj) => {
        if (!obj.isMesh || !obj.material) return;
        const nm = obj.name || "";
        const matName = obj.material.name || "";
        if (!isDefender) {
          if (nm.startsWith("wheel_rf") || interiorSkipRegex.test(nm) || matName.startsWith("scorpio_n_int") || matName.startsWith("movsteer")) return;
        }
        const m = new THREE.Mesh(obj.geometry, obj.material);
        relMat.multiplyMatrices(invRoot, obj.matrixWorld);
        m.applyMatrix4(relMat);
        if (isDefender) {
          const dm = matName.replace("2021_Land_Rover_Defender_110_Land_Rover_Defender_110_", "");
          if (dm === "2020body_1") m.material = pMat;
          else if (dm === "2020body_2") m.material = roofMat;
          else if (dm === "2020black_matt" || dm === "2020black") m.material = chassisDarkMat;
          else if (dm === "2020glass" || dm === "2020d_glass") m.material = gMat;
          else if (dm === "2020r_glass" || dm === "2020red" || dm === "2020red_bump") m.material = tailMat;
          else if (dm === "2020chrome" || dm === "2020silver" || dm === "2020chrome_bump") m.material = cMat;
          else if (dm === "2020rims_bump" || dm === "2020silver_d") m.material = rMat;
          else if (dm === "2020tire_mat1") m.material = tMat;
          cloneGroup.add(m);
          return;
        }
        if (matName === "primary" || (obj.material.clearcoat > 0.5 && !obj.material.transparent && !nm.includes("light"))) {
          m.material = pMat;
        } else if (matName === "wheel_rf.2") {
          m.material = tMat;
        } else if (matName === "scorpio_n_ext_chassis.3") {
          m.material = chassisDarkMat;
        } else if (matName === "glass.003" || matName === "glass.004") {
          m.material = tailMat;
        } else if (matName.startsWith("glass") && !nm.includes("screen")) {
          m.material = gMat;
        } else if (nm.includes("_chrome") || matName === "Cromados" || matName === "wheel_rf.1") {
          m.material = cMat;
        }
        cloneGroup.add(m);
      });

      wheelMounts = [];
      if (!isDefender) {
        const wheelPositions = [
          { x: -0.805, z: -1.2925, side: 1 },
          { x: 0.805, z: -1.2925, side: -1 },
          { x: -0.805, z: 1.4575, side: 1 },
          { x: 0.805, z: 1.4575, side: -1 },
        ];
        const tireGeo = new THREE.CylinderGeometry(0.382, 0.382, 0.245, 28);
        tireGeo.rotateZ(Math.PI / 2);
        const barrelGeo = new THREE.CylinderGeometry(0.244, 0.244, 0.232, 24);
        barrelGeo.rotateZ(Math.PI / 2);
        const lipGeo = new THREE.TorusGeometry(0.244, 0.015, 8, 28);
        lipGeo.rotateY(Math.PI / 2);
        const hubGeo = new THREE.CylinderGeometry(0.062, 0.068, 0.036, 16);
        hubGeo.rotateZ(Math.PI / 2);
        const spokeGeo = new THREE.BoxGeometry(0.020, 0.168, 0.017);
        for (const wp of wheelPositions) {
          const wg = new THREE.Group();
          const outSign = -wp.side;
          wg.position.set(wp.x, 0.382, wp.z);
          wg.add(new THREE.Mesh(tireGeo, tMat), new THREE.Mesh(barrelGeo, rDarkMat));
          const lip = new THREE.Mesh(lipGeo, rMat);
          lip.position.x = outSign * 0.106;
          const hub = new THREE.Mesh(hubGeo, rDarkMat);
          hub.position.x = outSign * 0.102;
          wg.add(lip, hub);
          for (let si = 0; si < 5; si++) {
            const aBase = (si / 5) * Math.PI * 2;
            for (const split of [-1, 1]) {
              const aSp = aBase + split * 0.22;
              const sp = new THREE.Mesh(spokeGeo, rMat);
              sp.position.set(outSign * 0.111, Math.cos(aSp) * 0.146, Math.sin(aSp) * 0.146);
              sp.rotation.set(aSp - split * 0.16, 0, outSign * -0.05);
              wg.add(sp);
            }
          }
          wg.userData.baseX = wp.x;
          wg.userData.side = wp.side;
          root.add(wg);
          wheelMounts.push(wg);
        }
      }

      attachments = createAttachmentGroup(0);
      bodyGroup.add(attachments.group);

      if (pendingSetup) syncSetup(pendingSetup);
    }

    function syncSetup(setup) {
      pendingSetup = setup;
      const targetId = _activeModelId || "scorpio_n";
      if (builtModelId !== targetId) {
        const prom = _readyPromises[targetId] || _readyPromise;
        prom.then(buildFromCache).catch(() => {});
        return;
      }
      applyCustomizationToParts({ custom: customMats, attachments }, setup, null);
      if (bodyGroup) {
        const liftM = ((setup.rideHeightFrontMm || 0) + (setup.rideHeightRearMm || 0)) * 0.5 * 0.001;
        bodyGroup.position.y = liftM;
      }
      const rimIn = setup.wheelDiameterIn || 18;
      const widMm = setup.tireWidthMm || 255;
      const wallPct = setup.sidewallPct || 60;
      const targetR = (rimIn * 0.0254 * 0.5) + (widMm * 0.001 * (wallPct / 100));
      const radS = targetR / 0.382;
      const widS = widMm / 255;
      const offM = (setup.wheelOffsetMm || 0) * 0.001;
      for (const wg of wheelMounts) {
        wg.scale.set(widS, radS, radS);
        wg.position.y = targetR;
        wg.position.x = wg.userData.baseX - wg.userData.side * offM;
      }
    }

    function renderFrame() {
      if (!glRenderer || !scene || !camera) return;
      const w = canvas.clientWidth || 380;
      const h = canvas.clientHeight || 240;
      if (canvas.width !== w || canvas.height !== h) {
        glRenderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      }
      if (autoSpin) yaw += 0.004;
      camera.position.set(
        dist * Math.cos(pitch) * Math.sin(yaw),
        0.95 + dist * Math.sin(pitch),
        dist * Math.cos(pitch) * Math.cos(yaw)
      );
      camera.lookAt(0, 0.85, 0);
      glRenderer.render(scene, camera);
      animId = global.requestAnimationFrame(renderFrame);
    }

    function start() {
      initPreview();
      if (!animId) animId = global.requestAnimationFrame(renderFrame);
    }

    function stop() {
      if (animId) {
        global.cancelAnimationFrame(animId);
        animId = null;
      }
    }

    return { start, stop, syncSetup };
  }

  ApexSim.VehicleModels = {
    REGISTRY,
    buildVehicleModel,
    applyCustomizationToParts,
    createWorkshopPreview,
    updateInteriorScreens,
    getGlbReadyPromise: (modelId) => _readyPromises[modelId || _activeModelId] || _readyPromise,
  };
})(window);
