(function (global) {
  "use strict";

  const ApexSim = (global.ApexSim = global.ApexSim || {});
  const M = ApexSim.Math;

  function tempColor(c, optC = 55) {
    if (c < optC - 30) return "#38bdf8";
    if (c < optC - 10) return "#60a5fa";
    if (c <= optC + 20) return "#22c55e";
    if (c <= optC + 40) return "#facc15";
    return "#ef4444";
  }

  function formatKeyLabel(code) {
    if (!code) return "---";
    if (code.startsWith("Key")) return code.slice(3);
    if (code.startsWith("Digit")) return code.slice(5);
    if (code === "Space") return "SPACE";
    if (code === "ArrowUp") return "↑";
    if (code === "ArrowDown") return "↓";
    if (code === "ArrowLeft") return "←";
    if (code === "ArrowRight") return "→";
    return code.toUpperCase();
  }

  function createUI(callbacks) {
    const els = {
      fpsCounter: document.getElementById("fps-counter"),
      perfMonitor: document.getElementById("perf-monitor"),
      pmFps: document.getElementById("pm-fps"),
      pmMs: document.getElementById("pm-ms"),
      pmCalls: document.getElementById("pm-calls"),
      pmTris: document.getElementById("pm-tris"),
      zoneBadge: document.getElementById("zone-badge"),
      vehCamPill: document.getElementById("veh-cam-pill"),
      zoneSelect: document.getElementById("zone-select"),
      vehStatusCard: document.getElementById("vehicle-status-card"),
      vehFuelRange: document.getElementById("veh-fuel-range"),
      vehTireSummary: document.getElementById("veh-tire-summary"),
      btnMenu: document.getElementById("btn-menu"),
      btnMap: document.getElementById("btn-map"),
      btnDriveMode: document.getElementById("btn-drive-mode"),
      lblDriveMode: document.getElementById("lbl-drive-mode"),
      btnCruise: document.getElementById("btn-cruise"),
      lblCruise: document.getElementById("lbl-cruise"),
      btnDriverZone: document.getElementById("btn-driver-zone"),
      btnCamera: document.getElementById("btn-camera"),
      btnXray: document.getElementById("btn-xray"),
      btnTelemetry: document.getElementById("btn-telemetry"),
      btnSetup: document.getElementById("btn-setup"),
      btnDashSettings: document.getElementById("btn-dash-settings"),
      dashSettingsPanel: document.getElementById("dash-settings-panel"),
      btnCloseDash: document.getElementById("btn-close-dash"),
      btnInfoScreen: document.getElementById("btn-info-screen"),
      btnRecoverTile: document.getElementById("btn-recover-tile"),
      btnTcsTile: document.getElementById("btn-tcs-tile"),
      btnEscTile: document.getElementById("btn-esc-tile"),
      btnSteerTile: document.getElementById("btn-steer-tile"),
      dashAbsNote: document.getElementById("dash-abs-note"),
      dashTcsNote: document.getElementById("dash-tcs-note"),
      dashEscNote: document.getElementById("dash-esc-note"),
      dashSteerNote: document.getElementById("dash-steer-note"),
      btnTxAuto: document.getElementById("btn-tx-auto"),
      btnTxManual: document.getElementById("btn-tx-manual"),
      btnDiffFront: document.getElementById("btn-diff-front"),
      btnDiffRear: document.getElementById("btn-diff-rear"),
      btnDiffCenter: document.getElementById("btn-diff-center"),
      lblDiffFront: document.getElementById("lbl-diff-front"),
      lblDiffRear: document.getElementById("lbl-diff-rear"),
      lblDiffCenter: document.getElementById("lbl-diff-center"),
      btnEngineStart: document.getElementById("btn-engine-start"),
      lblEngineStart: document.getElementById("lbl-engine-start"),
      btnEcoSportMode: document.getElementById("btn-eco-sport-mode"),
      lblEcoSportMode: document.getElementById("lbl-eco-sport-mode"),
      btnLightsCycle: document.getElementById("btn-lights-cycle"),
      lblHeadlights: document.getElementById("lbl-headlights"),
      btnDrl: document.getElementById("btn-drl"),
      lblDrl: document.getElementById("lbl-drl"),
      btnFog: document.getElementById("btn-fog"),
      lblFog: document.getElementById("lbl-fog"),
      btnIndL: document.getElementById("btn-ind-l"),
      btnIndR: document.getElementById("btn-ind-r"),
      btnHazard: document.getElementById("btn-hazard"),
      btnGrilleFlasher: document.getElementById("btn-grille-flasher"),
      lblGrilleFlasher: document.getElementById("lbl-grille-flasher"),
      psiWarn: document.getElementById("psi-warn"),
      btnAllLockers: document.getElementById("btn-all-lockers"),
      btnWinch: document.getElementById("btn-winch"),
      btnWinchIn: document.getElementById("btn-winch-in"),
      btnWinchOut: document.getElementById("btn-winch-out"),
      btnRecover: document.getElementById("btn-recover"),
      btnBoards: document.getElementById("btn-boards"),
      btnHorn: document.getElementById("btn-horn"),
      btnRoadWet: document.getElementById("btn-road-wet"),
      offroadStatus: document.getElementById("offroad-status"),
      seatForeAft: document.getElementById("seat-fore-aft"),
      seatHeight: document.getElementById("seat-height"),
      setSeatHeight: document.getElementById("set-seat-height"),
      setSeatHeightVal: document.getElementById("set-seat-height-val"),
      setSteerMode: document.getElementById("set-steer-mode"),
      setWheelSens: document.getElementById("set-wheel-sens"),
      setWheelSensVal: document.getElementById("set-wheel-sens-val"),
      seatEye: document.getElementById("seat-eye"),
      seatTilt: document.getElementById("seat-tilt"),
      seatFov: document.getElementById("seat-fov"),
      seatShake: document.getElementById("seat-shake"),
      btnSeatShake: document.getElementById("btn-seat-shake"),
      btnSeatReset: document.getElementById("btn-seat-reset"),
      btnSeatSave: document.getElementById("btn-seat-save"),
      seatValFore: document.getElementById("seat-val-fore"),
      seatValHeight: document.getElementById("seat-val-height"),
      seatValEye: document.getElementById("seat-val-eye"),
      seatValTilt: document.getElementById("seat-val-tilt"),
      seatValFov: document.getElementById("seat-val-fov"),
      seatValShake: document.getElementById("seat-val-shake"),
      seatStatus: document.getElementById("seat-status"),
      btnPause: document.getElementById("btn-pause"),
      btnReset: document.getElementById("btn-reset"),
      btnResetTiming: document.getElementById("btn-reset-timing"),
      setupDrawer: document.getElementById("setup-drawer"),
      telemetryPanel: document.getElementById("telemetry-panel"),
      // Menu & Map Modals
      mainMenu: document.getElementById("main-menu"),
      menuActiveVehName: document.getElementById("menu-active-veh-name"),
      menuActiveVehSub: document.getElementById("menu-active-veh-sub"),
      btnStartDriving: document.getElementById("btn-start-driving"),
      btnMenuSwitchVeh: document.getElementById("btn-menu-switch-veh"),
      btnMenuOpenMap: document.getElementById("btn-menu-open-map"),
      mapOverlay: document.getElementById("map-overlay"),
      btnCloseMap: document.getElementById("btn-close-map"),
      fullMapCanvas: document.getElementById("fullmap-canvas"),
      mapZoneButtons: document.getElementById("map-zone-buttons"),
      vehicleCatalog: document.getElementById("vehicle-catalog"),
      pauseBanner: document.getElementById("pause-banner"),
      // Settings & Keybinds
      gfxPreset: document.getElementById("gfx-preset"),
      gfxScale: document.getElementById("gfx-scale"),
      gfxScaleVal: document.getElementById("gfx-scale-val"),
      gfxShadows: document.getElementById("gfx-shadows"),
      gfxDist: document.getElementById("gfx-dist"),
      gfxDistVal: document.getElementById("gfx-dist-val"),
      gfxVeg: document.getElementById("gfx-veg"),
      gfxDetail: document.getElementById("gfx-detail"),
      gfxAA: document.getElementById("gfx-aa"),
      setPerfMon: document.getElementById("set-perf-mon"),
      setAudio: document.getElementById("set-audio"),
      setKbFilter: document.getElementById("set-kb-filter"),
      setMobileOverlay: document.getElementById("set-mobile-overlay"),
      mobileOverlay: document.getElementById("mobile-overlay"),
      keybindGrid: document.getElementById("keybind-grid"),
      btnResetKeys: document.getElementById("btn-reset-keys"),
      // Canvases & Perf
      minimapCanvas: document.getElementById("minimap-canvas"),
      tachCanvas: document.getElementById("tach-canvas"),
      torqueCanvas: document.getElementById("torque-canvas"),
      ggCanvas: document.getElementById("gg-canvas"),
      traceCanvas: document.getElementById("trace-canvas"),
      perf060: document.getElementById("perf-060"),
      perf0100: document.getElementById("perf-0100"),
      perf100m: document.getElementById("perf-100m"),
      perf200m: document.getElementById("perf-200m"),
      perf400m: document.getElementById("perf-400m"),
      perfTrap: document.getElementById("perf-trap"),
      perfBrake: document.getElementById("perf-brake"),
      perfVmax: document.getElementById("perf-vmax"),
      perfRoll: document.getElementById("perf-roll"),
      // Cluster
      speedVal: document.getElementById("speed-val"),
      gearVal: document.getElementById("gear-val"),
      txModePill: document.getElementById("tx-mode-pill"),
      awdPill: document.getElementById("awd-pill"),
      shiftHint: document.getElementById("shift-hint"),
      torqueVal: document.getElementById("torque-val"),
      rpmVal: document.getElementById("rpm-val"),
      boostVal: document.getElementById("boost-val"),
      odoVal: document.getElementById("odo-val"),
      engineInfo: document.getElementById("engine-info"),
      barBrake: document.getElementById("bar-brake"),
      barThrottle: document.getElementById("bar-throttle"),
      barHandbrake: document.getElementById("bar-handbrake"),
      barSteer: document.getElementById("bar-steer"),
      badgeEng: document.getElementById("badge-eng"),
      badgeLights: document.getElementById("badge-lights"),
      badgeIndL: document.getElementById("badge-ind-l"),
      badgeIndR: document.getElementById("badge-ind-r"),
      badgeAbs: document.getElementById("badge-abs"),
      badgeTcs: document.getElementById("badge-tcs"),
      badgeEsc: document.getElementById("badge-esc"),
      btnGearDown: document.getElementById("btn-gear-down"),
      btnGearN: document.getElementById("btn-gear-n"),
      btnGearUp: document.getElementById("btn-gear-up"),
      btnHPattern: document.getElementById("btn-hpattern"),
      hpatternGate: document.getElementById("hpattern-gate"),
      gearWarning: document.getElementById("gear-warning"),
      cornersGrid: document.getElementById("corners-grid"),
      // Workshop
      wsVehicleName: document.getElementById("ws-vehicle-name"),
      wsEngineBar: document.getElementById("ws-engine-bar"),
      wsPresets: document.getElementById("ws-presets"),
      wsTabs: document.getElementById("ws-tabs"),
      wsTabDesc: document.getElementById("ws-tab-desc"),
      setupForm: document.getElementById("setup-form"),
      wsEstRows: document.getElementById("ws-est-rows"),
      wsMeasuredRow: document.getElementById("ws-measured-row"),
      wsSavedSelect: document.getElementById("ws-saved-select"),
      btnWsSave: document.getElementById("btn-ws-save"),
      btnWsDelete: document.getElementById("btn-ws-delete"),
      btnWsResetTab: document.getElementById("btn-ws-reset-tab"),
      btnWsApply: document.getElementById("btn-ws-apply"),
      btnSetupReset: document.getElementById("btn-setup-reset"),
      btnSetupClose: document.getElementById("btn-setup-close"),
      wsPreviewCanvas: document.getElementById("workshop-preview-canvas"),
      // Radio Widget
      radioWidget: document.getElementById("radio-widget"),
      radioStationName: document.getElementById("radio-station-name"),
      radioLiveBadge: document.getElementById("radio-live-badge"),
      radioStatusText: document.getElementById("radio-status-text"),
      radioPrev: document.getElementById("radio-prev"),
      radioPlay: document.getElementById("radio-play"),
      radioPlayIco: document.getElementById("radio-play-ico"),
      radioNext: document.getElementById("radio-next"),
      radioSelect: document.getElementById("radio-station-select"),
      radioMute: document.getElementById("radio-mute"),
      radioVolIco: document.getElementById("radio-vol-ico"),
      radioVolume: document.getElementById("radio-volume"),
      // Journey HUD & Toll Modal
      journeyHud: document.getElementById("journey-hud"),
      jhTotalKm: document.getElementById("jh-total-km"),
      jhWallet: document.getElementById("jh-wallet"),
      btnTollMode: document.getElementById("btn-toll-mode"),
      btnTollModal: document.getElementById("btn-toll-modal"),
      jhProgBar: document.getElementById("jh-prog-bar"),
      jhDist: document.getElementById("jh-dist"),
      jhRem: document.getElementById("jh-rem"),
      jhSpd: document.getElementById("jh-spd"),
      jhNextToll: document.getElementById("jh-next-toll"),
      jhLastToll: document.getElementById("jh-last-toll"),
      jhAlert: document.getElementById("jh-alert"),
      jhAlertTitle: document.getElementById("jh-alert-title"),
      jhAlertSub: document.getElementById("jh-alert-sub"),
      btnPayCash: document.getElementById("btn-pay-cash"),
      btnTopupQuick: document.getElementById("btn-topup-quick"),
      btnRefuelQuick: document.getElementById("btn-refuel-quick"),
      tollModal: document.getElementById("toll-modal"),
      btnCloseToll: document.getElementById("btn-close-toll"),
      tmVehCat: document.getElementById("tm-veh-cat"),
      tmWalletVal: document.getElementById("tm-wallet-val"),
      btnTmTopup500: document.getElementById("btn-tm-topup-500"),
      btnTmTopup1000: document.getElementById("btn-tm-topup-1000"),
      tmRatesTable: document.getElementById("tm-rates-table"),
      tmReceiptsList: document.getElementById("tm-receipts-list"),
    };

    let activeWorkshopTab = "engine";
    let activeSimRef = null;
    let uiFrameTick = 2;
    const wsPreview = ApexSim.VehicleModels && els.wsPreviewCanvas
      ? ApexSim.VehicleModels.createWorkshopPreview(els.wsPreviewCanvas)
      : null;

    // Populate Zone Dropdown & Map Teleport Buttons
    for (const key of Object.keys(ApexSim.Track.SPAWN_ZONES)) {
      const z = ApexSim.Track.SPAWN_ZONES[key];
      const opt = document.createElement("option");
      opt.value = z.id;
      opt.textContent = z.name;
      els.zoneSelect.appendChild(opt);

      const mBtn = document.createElement("button");
      mBtn.textContent = z.name;
      mBtn.title = z.description;
      mBtn.addEventListener("click", () => {
        callbacks.onZoneChange(z.id);
        toggleMap(false);
        toggleMenu(false);
      });
      els.mapZoneButtons.appendChild(mBtn);
    }

    // Populate Vehicle Catalog dynamically (grouped by model family so Defender shows all 7 factory engines cleanly)
    let currentCatalogVehicleId = "scorpio_n_z8l_4wd";
    const luxVehName = document.getElementById("lux-veh-name");
    const luxVehSpecs = document.getElementById("lux-veh-specs");
    const luxVehPills = document.getElementById("lux-veh-pills");

    function enableHorizontalDragScroll(el) {
      if (!el || el.dataset.hscrollBound) return;
      el.dataset.hscrollBound = "1";
      el.addEventListener("wheel", (e) => {
        if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
          el.scrollLeft += e.deltaY;
          e.preventDefault();
        }
      }, { passive: false });
      let isDown = false, startX = 0, startLeft = 0, dragged = false;
      el.addEventListener("pointerdown", (e) => {
        if (e.pointerType === "touch") return; // native touch pan-x is smoother
        isDown = true;
        dragged = false;
        startX = e.clientX;
        startLeft = el.scrollLeft;
      });
      window.addEventListener("pointermove", (e) => {
        if (!isDown) return;
        const dx = e.clientX - startX;
        if (Math.abs(dx) > 6) {
          dragged = true;
          el.classList.add("is-dragging");
        }
        if (dragged) el.scrollLeft = startLeft - dx;
      });
      window.addEventListener("pointerup", () => {
        if (!isDown) return;
        isDown = false;
        el.classList.remove("is-dragging");
        if (dragged) {
          el.dataset.justDragged = "1";
          setTimeout(() => { delete el.dataset.justDragged; }, 80);
        }
      });
    }

    function suvThumbSvg(accent) {
      const c = accent || "#e2e8f0";
      return `<svg class="veh-thumb-svg" viewBox="0 0 64 28" fill="none" aria-hidden="true">
        <path d="M8 18 L10 11 L21 7 L43 7 L54 12 L57 18 Z" fill="rgba(255,255,255,0.12)" stroke="${c}" stroke-width="1.5" stroke-linejoin="round"/>
        <path d="M22 9 L32 9 L32 13 L18 13 Z M34 9 L42 9 L48 13 L34 13 Z" fill="rgba(255,255,255,0.16)"/>
        <circle cx="17" cy="20" r="4.5" fill="#0b0e14" stroke="${c}" stroke-width="1.6"/>
        <circle cx="47" cy="20" r="4.5" fill="#0b0e14" stroke="${c}" stroke-width="1.6"/>
      </svg>`;
    }

    function tractorThumbSvg(accent) {
      const c = accent || "#ef4444";
      return `<svg class="veh-thumb-svg" viewBox="0 0 64 28" fill="none" aria-hidden="true">
        <path d="M12 16 L15 9 L29 9 L31 15 L47 15 L49 18 L12 18 Z" fill="rgba(255,255,255,0.12)" stroke="${c}" stroke-width="1.5" stroke-linejoin="round"/>
        <path d="M36 9 L36 15" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/>
        <circle cx="19" cy="19" r="6.5" fill="#0b0e14" stroke="${c}" stroke-width="1.8"/>
        <circle cx="47" cy="21" r="4.2" fill="#0b0e14" stroke="${c}" stroke-width="1.6"/>
      </svg>`;
    }

    function renderVehicleCatalog(activeVehicleId) {
      if (activeVehicleId) currentCatalogVehicleId = activeVehicleId;
      const activeSpec = ApexSim.VEHICLES[currentCatalogVehicleId] || ApexSim.VEHICLES.scorpio_n_z8l_4wd;
      if (els.menuActiveVehName && activeSpec) els.menuActiveVehName.textContent = `Active Vehicle: ${activeSpec.name}`;
      if (els.menuActiveVehSub && activeSpec) els.menuActiveVehSub.textContent = activeSpec.subtitle;
      if (luxVehName && activeSpec) luxVehName.textContent = activeSpec.shortName.toUpperCase();
      if (activeSpec) {
        // Real-world grounded 0-100 visual bar ratings (presentation only; zero numbers shown)
        // [power, topSpeed, stability]
        const REAL_BAR_STATS = {
          hero_splendor:        [12, 28, 36], // 8 HP, ~90 km/h, commuter bike
          re_bullet_350:        [18, 36, 42], // 20 HP, ~110 km/h, cruiser bike
          swaraj_855:           [26, 16, 40], // 48 HP, ~35 km/h, tractor
          mahindra_bolero:      [30, 46, 52], // 76 HP, ~125 km/h, tall ladder-frame utility SUV
          maruti_alto:          [24, 44, 72], // 48 PS, ~140 km/h, nimble entry hatchback
          maruti_swift:         [34, 56, 78], // 90 HP, ~165 km/h, light low hatchback
          maruti_baleno:        [35, 58, 80], // 90 HP, ~170 km/h, wider low hatchback
          maruti_fronx:         [38, 60, 77], // 100 HP, ~175 km/h, compact crossover
          maruti_brezza:        [40, 58, 70], // 105 HP, ~170 km/h, compact SUV
          mahindra_thar_2door:  [46, 52, 50], // 132 HP, ~155 km/h, short-wheelbase off-roader
          mahindra_scorpio_s11: [46, 55, 54], // 132 HP, ~165 km/h, tall ladder-frame SUV
          toyota_innova:        [50, 58, 68], // 150 HP, ~170 km/h, long-wheelbase MPV
          hyundai_creta:        [54, 65, 76], // 160 HP, ~190 km/h, monocoque crossover
          kia_seltos:           [55, 65, 77], // 160 HP, ~192 km/h, monocoque DCT crossover
          tata_safari:          [56, 62, 66], // 170 HP, ~175 km/h, heavy 7-seat SUV
          scorpio_n_z8l_4wd:    [58, 64, 62], // 175 HP, ~180 km/h, ladder-frame 4WD SUV
          mahindra_thar_roxx:   [59, 60, 58], // 177 HP, ~170 km/h, 5-door off-road SUV
          mahindra_xuv_7xo:     [62, 68, 75], // 185 HP, ~200 km/h, monocoque AWD SUV
          ford_endeavour:       [66, 64, 63], // 200 HP, ~180 km/h, heavy body-on-frame SUV
          fortuner_2021_4x4:    [68, 64, 60], // 204 HP, ~180 km/h, tall body-on-frame 4x4
          fortuner_legender:    [68, 64, 61], // 204 HP, ~180 km/h, body-on-frame 4x4
          toyota_hilux:         [68, 62, 58], // 204 HP, ~175 km/h, long pickup 4x4
          defender_110_d300:    [78, 70, 66], // 300 HP, ~191 km/h, air-susp L663 diesel
          defender_110_octa:    [96, 86, 72], // 635 HP, ~250 km/h, twin-turbo V8 6D Dynamics
          bmw_m4:               [92, 97, 96], // 550 HP, ~307 km/h, low wide track coupe
        };
        const st = REAL_BAR_STATS[activeSpec.id] || [50, 55, 62];
        const pBar = document.getElementById("lux-stat-power-bar");
        const sBar = document.getElementById("lux-stat-speed-bar");
        const stBar = document.getElementById("lux-stat-stab-bar");
        if (pBar) pBar.style.width = `${st[0]}%`;
        if (sBar) sBar.style.width = `${st[1]}%`;
        if (stBar) stBar.style.width = `${st[2]}%`;
      }
      if (luxVehPills) {
        enableHorizontalDragScroll(luxVehPills);
        luxVehPills.innerHTML = "";
        const allIds = ApexSim.getVehicleIds();
        const defId = ApexSim.VEHICLES.defender_110_octa ? "defender_110_octa" : (allIds.find((id) => id.startsWith("defender_110_")) || "defender_110_d300");
        const fortId = ApexSim.VEHICLES.fortuner_2021 ? "fortuner_2021" : (allIds.find((id) => id.includes("fortuner")) || "");
        const choices = [
          { id: "scorpio_n_z8l_4wd", label: "SCORPIO-N", tag: "4WD · 175 PS" },
          ...(fortId ? [{ id: fortId, label: "FORTUNER", tag: "4x4 · 204 PS" }] : []),
          ...(ApexSim.VEHICLES[defId] ? [{ id: defId, label: "DEFENDER OCTA", tag: "V8 · 635 PS" }] : []),
          ...(ApexSim.VEHICLES.mahindra_bolero ? [{ id: "mahindra_bolero", label: "MAHINDRA BOLERO", tag: "RWD · 76 PS" }] : []),
          ...(ApexSim.VEHICLES.mahindra_thar_roxx ? [{ id: "mahindra_thar_roxx", label: "THAR ROXX 4x4", tag: "4X4 MOD · 177 PS" }] : []),
          ...(ApexSim.VEHICLES.mahindra_scorpio_s11 ? [{ id: "mahindra_scorpio_s11", label: "SCORPIO S11", tag: "RWD · 132 PS" }] : []),
          ...(ApexSim.VEHICLES.mahindra_xuv_7xo ? [{ id: "mahindra_xuv_7xo", label: "XUV 7XO", tag: "AWD · 185 PS" }] : []),
          ...(ApexSim.VEHICLES.hyundai_creta ? [{ id: "hyundai_creta", label: "CRETA", tag: "TURBO · 160 PS" }] : []),
          ...(ApexSim.VEHICLES.kia_seltos ? [{ id: "kia_seltos", label: "KIA SELTOS", tag: "1.5T DCT · 160 PS", isNew: true }] : []),
          ...(ApexSim.VEHICLES.maruti_alto ? [{ id: "maruti_alto", label: "MARUTI ALTO", tag: "0.8L · 48 PS", isNew: true }] : []),
          ...(ApexSim.VEHICLES.maruti_swift ? [{ id: "maruti_swift", label: "SWIFT", tag: "1.2L · 90 PS" }] : []),
          ...(ApexSim.VEHICLES.maruti_baleno ? [{ id: "maruti_baleno", label: "BALENO", tag: "1.2L · 90 PS" }] : []),
          ...(ApexSim.VEHICLES.toyota_innova ? [{ id: "toyota_innova", label: "INNOVA", tag: "2.4L · 150 PS" }] : []),
          ...(ApexSim.VEHICLES.re_bullet_350 ? [{ id: "re_bullet_350", label: "BULLET 350", tag: "349cc · 20.2 PS" }] : []),
          ...(ApexSim.VEHICLES.ford_endeavour ? [{ id: "ford_endeavour", label: "ENDEAVOUR", tag: "4x4 · 200 PS" }] : []),
          ...(ApexSim.VEHICLES.fortuner_legender ? [{ id: "fortuner_legender", label: "LEGENDER", tag: "4x4 · 204 PS" }] : []),
          ...(ApexSim.VEHICLES.mahindra_thar_2door ? [{ id: "mahindra_thar_2door", label: "THAR 2 DOOR", tag: "4x4 · 132 PS" }] : []),
          ...(ApexSim.VEHICLES.bmw_m4 ? [{ id: "bmw_m4", label: "BMW M4", tag: "I6 · 550 PS" }] : []),
          ...(ApexSim.VEHICLES.maruti_brezza ? [{ id: "maruti_brezza", label: "MARUTI BREZZA", tag: "1.5L · 105 PS" }] : []),
          ...(ApexSim.VEHICLES.swaraj_855 ? [{ id: "swaraj_855", label: "SWARAJ 855", tag: "3.5L · 48 HP" }] : []),
          ...(ApexSim.VEHICLES.hero_splendor ? [{ id: "hero_splendor", label: "SPLENDOR MOD", tag: "97cc · MODIFIED" }] : []),
          ...(ApexSim.VEHICLES.maruti_fronx ? [{ id: "maruti_fronx", label: "MARUTI FRONX", tag: "1.0T · 100 PS" }] : []),
          ...(ApexSim.VEHICLES.toyota_hilux ? [{ id: "toyota_hilux", label: "TOYOTA HILUX", tag: "2.8D · 204 PS" }] : []),
          ...(ApexSim.VEHICLES.tata_safari ? [{ id: "tata_safari", label: "TATA SAFARI", tag: "2.0D · 170 PS" }] : []),
        ];
        // Sort garage vehicle cards dynamically by ascending catalogue price (stable order for ties)
        if (ApexSim.VehicleShop && typeof ApexSim.VehicleShop.getCatalogue === "function") {
          const catMap = new Map(ApexSim.VehicleShop.getCatalogue().map((c, idx) => [c.id, { price: Number(c.price) || 0, order: c.order !== undefined ? c.order : idx }]));
          choices.sort((a, b) => {
            const ca = catMap.get(a.id) || { price: 999999, order: 999 };
            const cb = catMap.get(b.id) || { price: 999999, order: 999 };
            if (ca.price !== cb.price) return ca.price - cb.price;
            return ca.order - cb.order;
          });
        }
        for (const ch of choices) {
          const vSpec = ApexSim.VEHICLES[ch.id];
          if (!vSpec) continue;
          const btn = document.createElement("button");
          btn.type = "button";
          const isCur = currentCatalogVehicleId === ch.id || (ch.label === "DEFENDER OCTA" && currentCatalogVehicleId.startsWith("defender_110_"));
          btn.className = `lux-veh-pill ${isCur ? "active" : ""}`;
          const thumbFn = ch.id === "swaraj_855" ? tractorThumbSvg : suvThumbSvg;
          const newBadge = ch.isNew ? '<span style="display:inline-block;margin-left:5px;padding:1.5px 4.5px;border-radius:4px;background:linear-gradient(90deg,#ef4444,#f59e0b);color:#fff;font:900 8px/1 sans-serif;letter-spacing:.06em;vertical-align:middle;">NEW</span>' : "";
          btn.innerHTML = `${thumbFn(isCur ? (vSpec.accentColor || "#ffffff") : "rgba(255,255,255,0.65)")}<span class="lux-pill-text"><span class="lux-pill-name">${ch.label}${newBadge}</span><span class="lux-pill-tag">${ch.tag}</span></span>`;
          btn.addEventListener("click", () => {
            if (luxVehPills.dataset.justDragged) return;
            if (callbacks.onSelectVehicle) callbacks.onSelectVehicle(ch.id);
          });
          luxVehPills.appendChild(btn);
          if (isCur) {
            requestAnimationFrame(() => btn.scrollIntoView({ inline: "nearest", block: "nearest", behavior: "smooth" }));
          }
        }
      }
      if (!els.vehicleCatalog) return;
      enableHorizontalDragScroll(els.vehicleCatalog);

      els.vehicleCatalog.innerHTML = "";
      const allIds = ApexSim.getVehicleIds();
      const scorpio = ApexSim.VEHICLES.scorpio_n_z8l_4wd;
      const defenderIds = allIds.filter((id) => id.startsWith("defender_110_"));

      // 1. Scorpio-N Card
      if (scorpio) {
        const isActive = currentCatalogVehicleId === scorpio.id;
        const card = document.createElement("div");
        card.className = `veh-card ${isActive ? "active" : ""}`;
        card.innerHTML = `
          <div class="veh-card-head">
            <strong>${scorpio.name}</strong>
            <button class="veh-eng-btn ${isActive ? "active" : ""}" data-vid="${scorpio.id}">${isActive ? "ACTIVE" : "SELECT & DRIVE"}</button>
          </div>
          <div class="veh-card-sub">${scorpio.subtitle}</div>
          <div class="veh-card-meta">Length ${scorpio.dimensions.lengthMm} mm · Wheelbase ${scorpio.dimensions.wheelbaseMm} mm · Mass ~${scorpio.chassis.massKg} kg · 6-Spd AT · RHD Cockpit</div>
        `;
        card.querySelector("button").addEventListener("click", () => {
          if (callbacks.onSelectVehicle) callbacks.onSelectVehicle(scorpio.id);
        });
        els.vehicleCatalog.appendChild(card);
      }

      // 2. Land Rover Defender 110 Card (OCTA 4.4L TT V8 + 3.0L I6 Diesel)
      if (defenderIds.length > 0) {
        const isDefActive = currentCatalogVehicleId.startsWith("defender_110_");
        const shownDef = isDefActive ? ApexSim.VEHICLES[currentCatalogVehicleId] : (ApexSim.VEHICLES.defender_110_octa || ApexSim.VEHICLES[defenderIds[0]]);
        const card = document.createElement("div");
        card.className = `veh-card ${isDefActive ? "active" : ""}`;
        card.innerHTML = `
          <div class="veh-card-head">
            <strong>Land Rover Defender 110 (L663) — ${shownDef.engineOptionLabel || "OCTA"}</strong>
            <button class="veh-eng-btn ${isDefActive ? "active" : ""}" id="btn-drive-defender">${isDefActive ? "ACTIVE" : "SELECT & DRIVE"}</button>
          </div>
          <div class="veh-card-sub">${shownDef.subtitle}</div>
          <div class="veh-card-meta">Length ${shownDef.dimensions.lengthMm} mm · Wheelbase ${shownDef.dimensions.wheelbaseMm} mm · Mass ${shownDef.chassis.massKg} kg · 8-Spd ZF AT · RHD Working Cockpit</div>
          <div class="veh-eng-grid"></div>
        `;
        const grid = card.querySelector(".veh-eng-grid");
        for (const did of defenderIds) {
          const dSpec = ApexSim.VEHICLES[did];
          const b = document.createElement("button");
          b.className = `veh-eng-btn ${currentCatalogVehicleId === did ? "active" : ""}`;
          b.dataset.vid = did;
          b.textContent = dSpec.engineOptionLabel || dSpec.shortName;
          b.title = dSpec.subtitle;
          b.addEventListener("click", () => {
            if (callbacks.onSelectVehicle) callbacks.onSelectVehicle(did);
          });
          grid.appendChild(b);
        }
        card.querySelector("#btn-drive-defender").addEventListener("click", () => {
          if (callbacks.onSelectVehicle) callbacks.onSelectVehicle(shownDef.id);
        });
        els.vehicleCatalog.appendChild(card);
      }

      // 3. Toyota Fortuner 2021 Card
      const fortuner = ApexSim.VEHICLES.fortuner_2021_4x4;
      if (fortuner) {
        const isActive = currentCatalogVehicleId === fortuner.id;
        const card = document.createElement("div");
        card.className = `veh-card ${isActive ? "active" : ""}`;
        card.innerHTML = `
          <div class="veh-card-head">
            <strong>${fortuner.name}</strong>
            <button class="veh-eng-btn ${isActive ? "active" : ""}" data-vid="${fortuner.id}">${isActive ? "ACTIVE" : "SELECT & DRIVE"}</button>
          </div>
          <div class="veh-card-sub">${fortuner.subtitle}</div>
          <div class="veh-card-meta">Length ${fortuner.dimensions.lengthMm} mm · Wheelbase ${fortuner.dimensions.wheelbaseMm} mm · Mass ${fortuner.chassis.massKg} kg · 6-Spd AT · RHD Cockpit</div>
        `;
        card.querySelector("button").addEventListener("click", () => {
          if (callbacks.onSelectVehicle) callbacks.onSelectVehicle(fortuner.id);
        });
        els.vehicleCatalog.appendChild(card);
      }

      // Toyota Fortuner Legender Card
      const legender = ApexSim.VEHICLES.fortuner_legender;
      if (legender) {
        const isActive = currentCatalogVehicleId === legender.id;
        const card = document.createElement("div");
        card.className = `veh-card ${isActive ? "active" : ""}`;
        card.innerHTML = `
          <div class="veh-card-head">
            <strong>${legender.name}</strong>
            <button class="veh-eng-btn ${isActive ? "active" : ""}" data-vid="${legender.id}">${isActive ? "ACTIVE" : "SELECT & DRIVE"}</button>
          </div>
          <div class="veh-card-sub">${legender.subtitle}</div>
          <div class="veh-card-meta">Length ${legender.dimensions.lengthMm} mm · Wheelbase ${legender.dimensions.wheelbaseMm} mm · Mass ${legender.chassis.massKg} kg · 6-Spd AT · 4WD</div>
        `;
        card.querySelector("button").addEventListener("click", () => {
          if (callbacks.onSelectVehicle) callbacks.onSelectVehicle(legender.id);
        });
        els.vehicleCatalog.appendChild(card);
      }

      // Ford Endeavour Card
      const endeavour = ApexSim.VEHICLES.ford_endeavour;
      if (endeavour) {
        const isActive = currentCatalogVehicleId === endeavour.id;
        const card = document.createElement("div");
        card.className = `veh-card ${isActive ? "active" : ""}`;
        card.innerHTML = `
          <div class="veh-card-head">
            <strong>${endeavour.name}</strong>
            <button class="veh-eng-btn ${isActive ? "active" : ""}" data-vid="${endeavour.id}">${isActive ? "ACTIVE" : "SELECT & DRIVE"}</button>
          </div>
          <div class="veh-card-sub">${endeavour.subtitle}</div>
          <div class="veh-card-meta">Length ${endeavour.dimensions.lengthMm} mm · Wheelbase ${endeavour.dimensions.wheelbaseMm} mm · Mass ${endeavour.chassis.massKg} kg · 6-Spd AT · 4WD</div>
        `;
        card.querySelector("button").addEventListener("click", () => {
          if (callbacks.onSelectVehicle) callbacks.onSelectVehicle(endeavour.id);
        });
        els.vehicleCatalog.appendChild(card);
      }
      const bolero = ApexSim.VEHICLES.mahindra_bolero;
      if (bolero) {
        const isActive = currentCatalogVehicleId === bolero.id;
        const card = document.createElement("div");
        card.className = `veh-card ${isActive ? "active" : ""}`;
        card.innerHTML = `
          <div class="veh-card-head">
            <strong>${bolero.name}</strong>
            <button class="veh-eng-btn ${isActive ? "active" : ""}" data-vid="${bolero.id}">${isActive ? "ACTIVE" : "SELECT & DRIVE"}</button>
          </div>
          <div class="veh-card-sub">${bolero.subtitle}</div>
          <div class="veh-card-meta">Length ${bolero.dimensions.lengthMm} mm · Wheelbase ${bolero.dimensions.wheelbaseMm} mm · Mass ${bolero.chassis.massKg} kg · 5-Spd MT · RHD Cockpit</div>
        `;
        card.querySelector("button").addEventListener("click", () => {
          if (callbacks.onSelectVehicle) callbacks.onSelectVehicle(bolero.id);
        });
        els.vehicleCatalog.appendChild(card);
      }

      // 5. Mahindra Thar 2 Door Card
      const thar2Door = ApexSim.VEHICLES.mahindra_thar_2door;
      if (thar2Door) {
        const isActive = currentCatalogVehicleId === thar2Door.id;
        const card = document.createElement("div");
        card.className = `veh-card ${isActive ? "active" : ""}`;
        card.innerHTML = `
          <div class="veh-card-head">
            <span class="veh-card-title-wrap">${suvThumbSvg(thar2Door.accentColor)}<strong>${thar2Door.name}</strong></span>
            <button class="veh-eng-btn ${isActive ? "active" : ""}" data-vid="${thar2Door.id}">${isActive ? "ACTIVE" : "SELECT & DRIVE"}</button>
          </div>
          <div class="veh-card-sub">${thar2Door.subtitle}</div>
          <div class="veh-card-meta">Length ${thar2Door.dimensions.lengthMm} mm · Wheelbase ${thar2Door.dimensions.wheelbaseMm} mm · Mass ${thar2Door.chassis.massKg} kg · 6-Spd AT · 4XPLOR 4x4</div>
        `;
        card.querySelector("button").addEventListener("click", () => {
          if (els.vehicleCatalog.dataset.justDragged) return;
          if (callbacks.onSelectVehicle) callbacks.onSelectVehicle(thar2Door.id);
        });
        els.vehicleCatalog.appendChild(card);
      }

      // SWARAJ 855 Tractor Card
      const swaraj = ApexSim.VEHICLES.swaraj_855;
      if (swaraj) {
        const isActive = currentCatalogVehicleId === swaraj.id;
        const card = document.createElement("div");
        card.className = `veh-card ${isActive ? "active" : ""}`;
        card.innerHTML = `
          <div class="veh-card-head">
            <span class="veh-card-title-wrap">${tractorThumbSvg(swaraj.accentColor)}<strong>${swaraj.name}</strong></span>
            <button class="veh-eng-btn ${isActive ? "active" : ""}" data-vid="${swaraj.id}">${isActive ? "ACTIVE" : "SELECT & DRIVE"}</button>
          </div>
          <div class="veh-card-sub">${swaraj.subtitle}</div>
          <div class="veh-card-meta">Length ${swaraj.dimensions.lengthMm} mm · Wheelbase ${swaraj.dimensions.wheelbaseMm} mm · Mass ${swaraj.chassis.massKg} kg · 8F+2R · RWD</div>
        `;
        card.querySelector("button").addEventListener("click", () => {
          if (els.vehicleCatalog.dataset.justDragged) return;
          if (callbacks.onSelectVehicle) callbacks.onSelectVehicle(swaraj.id);
        });
        els.vehicleCatalog.appendChild(card);
      }

      // MARUTI BREZZA Card
      const brezza = ApexSim.VEHICLES.maruti_brezza;
      if (brezza) {
        const isActive = currentCatalogVehicleId === brezza.id;
        const card = document.createElement("div");
        card.className = `veh-card ${isActive ? "active" : ""}`;
        card.innerHTML = `
          <div class="veh-card-head">
            <span class="veh-card-title-wrap">${suvThumbSvg(brezza.accentColor)}<strong>${brezza.name}</strong></span>
            <button class="veh-eng-btn ${isActive ? "active" : ""}" data-vid="${brezza.id}">${isActive ? "ACTIVE" : "SELECT & DRIVE"}</button>
          </div>
          <div class="veh-card-sub">${brezza.subtitle}</div>
          <div class="veh-card-meta">Length ${brezza.dimensions.lengthMm} mm · Wheelbase ${brezza.dimensions.wheelbaseMm} mm · Mass ${brezza.chassis.massKg} kg · Automatic · FWD</div>
        `;
        card.querySelector("button").addEventListener("click", () => {
          if (els.vehicleCatalog.dataset.justDragged) return;
          if (callbacks.onSelectVehicle) callbacks.onSelectVehicle(brezza.id);
        });
        els.vehicleCatalog.appendChild(card);
      }

      // BMW M4 CSL Card
      const bmwM4 = ApexSim.VEHICLES.bmw_m4;
      if (bmwM4) {
        const isActive = currentCatalogVehicleId === bmwM4.id;
        const card = document.createElement("div");
        card.className = `veh-card ${isActive ? "active" : ""}`;
        card.innerHTML = `
          <div class="veh-card-head">
            <span class="veh-card-title-wrap">${suvThumbSvg(bmwM4.accentColor)}<strong>${bmwM4.name}</strong></span>
            <button class="veh-eng-btn ${isActive ? "active" : ""}" data-vid="${bmwM4.id}">${isActive ? "ACTIVE" : "SELECT & DRIVE"}</button>
          </div>
          <div class="veh-card-sub">${bmwM4.subtitle}</div>
          <div class="veh-card-meta">Length ${bmwM4.dimensions.lengthMm} mm · Wheelbase ${bmwM4.dimensions.wheelbaseMm} mm · Mass ${bmwM4.chassis.massKg} kg · 8-Spd M Steptronic · RWD</div>
        `;
        card.querySelector("button").addEventListener("click", () => {
          if (els.vehicleCatalog.dataset.justDragged) return;
          if (callbacks.onSelectVehicle) callbacks.onSelectVehicle(bmwM4.id);
        });
        els.vehicleCatalog.appendChild(card);
      }

      // 5. Mahindra Thar ROXX 4x4 Modified Card
      const tharRoxx = ApexSim.VEHICLES.mahindra_thar_roxx;
      if (tharRoxx) {
        const isActive = currentCatalogVehicleId === tharRoxx.id;
        const card = document.createElement("div");
        card.className = `veh-card ${isActive ? "active" : ""}`;
        card.innerHTML = `
          <div class="veh-card-head">
            <span class="veh-card-title-wrap">${suvThumbSvg(tharRoxx.accentColor)}<strong>${tharRoxx.name}</strong></span>
            <button class="veh-eng-btn ${isActive ? "active" : ""}" data-vid="${tharRoxx.id}">${isActive ? "ACTIVE" : "SELECT & DRIVE"}</button>
          </div>
          <div class="veh-card-sub">${tharRoxx.subtitle}</div>
          <div class="veh-card-meta">Length ${tharRoxx.dimensions.lengthMm} mm · Wheelbase ${tharRoxx.dimensions.wheelbaseMm} mm · Mass ${tharRoxx.chassis.massKg} kg · 6-Spd AT · 4XPLOR 4x4</div>
        `;
        card.querySelector("button").addEventListener("click", () => {
          if (els.vehicleCatalog.dataset.justDragged) return;
          if (callbacks.onSelectVehicle) callbacks.onSelectVehicle(tharRoxx.id);
        });
        els.vehicleCatalog.appendChild(card);
      }

      // 6. Mahindra Scorpio S11 Card
      const scorpioS11 = ApexSim.VEHICLES.mahindra_scorpio_s11;
      if (scorpioS11) {
        const isActive = currentCatalogVehicleId === scorpioS11.id;
        const card = document.createElement("div");
        card.className = `veh-card ${isActive ? "active" : ""}`;
        card.innerHTML = `
          <div class="veh-card-head">
            <span class="veh-card-title-wrap">${suvThumbSvg(scorpioS11.accentColor)}<strong>${scorpioS11.name}</strong></span>
            <button class="veh-eng-btn ${isActive ? "active" : ""}" data-vid="${scorpioS11.id}">${isActive ? "ACTIVE" : "SELECT & DRIVE"}</button>
          </div>
          <div class="veh-card-sub">${scorpioS11.subtitle}</div>
          <div class="veh-card-meta">Length ${scorpioS11.dimensions.lengthMm} mm · Wheelbase ${scorpioS11.dimensions.wheelbaseMm} mm · Mass ${scorpioS11.chassis.massKg} kg · 6-Spd · RHD Cockpit</div>
        `;
        card.querySelector("button").addEventListener("click", () => {
          if (els.vehicleCatalog.dataset.justDragged) return;
          if (callbacks.onSelectVehicle) callbacks.onSelectVehicle(scorpioS11.id);
        });
        els.vehicleCatalog.appendChild(card);
      }

      // 7. Mahindra XUV 7XO Card
      const xuv7xo = ApexSim.VEHICLES.mahindra_xuv_7xo;
      if (xuv7xo) {
        const isActive = currentCatalogVehicleId === xuv7xo.id;
        const card = document.createElement("div");
        card.className = `veh-card ${isActive ? "active" : ""}`;
        card.innerHTML = `
          <div class="veh-card-head">
            <span class="veh-card-title-wrap">${suvThumbSvg(xuv7xo.accentColor)}<strong>${xuv7xo.name}</strong></span>
            <button class="veh-eng-btn ${isActive ? "active" : ""}" data-vid="${xuv7xo.id}">${isActive ? "ACTIVE" : "SELECT & DRIVE"}</button>
          </div>
          <div class="veh-card-sub">${xuv7xo.subtitle}</div>
          <div class="veh-card-meta">Length ${xuv7xo.dimensions.lengthMm} mm · Wheelbase ${xuv7xo.dimensions.wheelbaseMm} mm · Mass ${xuv7xo.chassis.massKg} kg · 6-Spd AT · RHD Cockpit</div>
        `;
        card.querySelector("button").addEventListener("click", () => {
          if (els.vehicleCatalog.dataset.justDragged) return;
          if (callbacks.onSelectVehicle) callbacks.onSelectVehicle(xuv7xo.id);
        });
        els.vehicleCatalog.appendChild(card);
      }

      // 8. Hyundai Creta Card
      const creta = ApexSim.VEHICLES.hyundai_creta;
      if (creta) {
        const isActive = currentCatalogVehicleId === creta.id;
        const card = document.createElement("div");
        card.className = `veh-card ${isActive ? "active" : ""}`;
        card.innerHTML = `
          <div class="veh-card-head">
            <span class="veh-card-title-wrap">${suvThumbSvg(creta.accentColor)}<strong>${creta.name}</strong></span>
            <button class="veh-eng-btn ${isActive ? "active" : ""}" data-vid="${creta.id}">${isActive ? "ACTIVE" : "SELECT & DRIVE"}</button>
          </div>
          <div class="veh-card-sub">${creta.subtitle}</div>
          <div class="veh-card-meta">Length ${creta.dimensions.lengthMm} mm · Wheelbase ${creta.dimensions.wheelbaseMm} mm · Mass ${creta.chassis.massKg} kg · 7-Spd DCT · RHD Cockpit</div>
        `;
        card.querySelector("button").addEventListener("click", () => {
          if (els.vehicleCatalog.dataset.justDragged) return;
          if (callbacks.onSelectVehicle) callbacks.onSelectVehicle(creta.id);
        });
        els.vehicleCatalog.appendChild(card);
      }

      // 9. Maruti Suzuki Swift Card
      const swift = ApexSim.VEHICLES.maruti_swift;
      if (swift) {
        const isActive = currentCatalogVehicleId === swift.id;
        const card = document.createElement("div");
        card.className = `veh-card ${isActive ? "active" : ""}`;
        card.innerHTML = `
          <div class="veh-card-head">
            <span class="veh-card-title-wrap">${suvThumbSvg(swift.accentColor)}<strong>${swift.name}</strong></span>
            <button class="veh-eng-btn ${isActive ? "active" : ""}" data-vid="${swift.id}">${isActive ? "ACTIVE" : "SELECT & DRIVE"}</button>
          </div>
          <div class="veh-card-sub">${swift.subtitle}</div>
          <div class="veh-card-meta">Length ${swift.dimensions.lengthMm} mm · Wheelbase ${swift.dimensions.wheelbaseMm} mm · Mass ${swift.chassis.massKg} kg · 5-Spd AMT · LHD Cockpit</div>
        `;
        card.querySelector("button").addEventListener("click", () => {
          if (els.vehicleCatalog.dataset.justDragged) return;
          if (callbacks.onSelectVehicle) callbacks.onSelectVehicle(swift.id);
        });
        els.vehicleCatalog.appendChild(card);
      }

      // 10. Maruti Suzuki Baleno Card
      const baleno = ApexSim.VEHICLES.maruti_baleno;
      if (baleno) {
        const isActive = currentCatalogVehicleId === baleno.id;
        const card = document.createElement("div");
        card.className = `veh-card ${isActive ? "active" : ""}`;
        card.innerHTML = `
          <div class="veh-card-head">
            <span class="veh-card-title-wrap">${suvThumbSvg(baleno.accentColor)}<strong>${baleno.name}</strong></span>
            <button class="veh-eng-btn ${isActive ? "active" : ""}" data-vid="${baleno.id}">${isActive ? "ACTIVE" : "SELECT & DRIVE"}</button>
          </div>
          <div class="veh-card-sub">${baleno.subtitle}</div>
          <div class="veh-card-meta">Length ${baleno.dimensions.lengthMm} mm · Wheelbase ${baleno.dimensions.wheelbaseMm} mm · Mass ${baleno.chassis.massKg} kg · 5-Spd AMT · RHD Cockpit</div>
        `;
        card.querySelector("button").addEventListener("click", () => {
          if (els.vehicleCatalog.dataset.justDragged) return;
          if (callbacks.onSelectVehicle) callbacks.onSelectVehicle(baleno.id);
        });
        els.vehicleCatalog.appendChild(card);
      }

      // 11. Toyota Innova Card
      const innova = ApexSim.VEHICLES.toyota_innova;
      if (innova) {
        const isActive = currentCatalogVehicleId === innova.id;
        const card = document.createElement("div");
        card.className = `veh-card ${isActive ? "active" : ""}`;
        card.innerHTML = `
          <div class="veh-card-head">
            <span class="veh-card-title-wrap">${suvThumbSvg(innova.accentColor)}<strong>${innova.name}</strong></span>
            <button class="veh-eng-btn ${isActive ? "active" : ""}" data-vid="${innova.id}">${isActive ? "ACTIVE" : "SELECT & DRIVE"}</button>
          </div>
          <div class="veh-card-sub">${innova.subtitle}</div>
          <div class="veh-card-meta">Length ${innova.dimensions.lengthMm} mm · Wheelbase ${innova.dimensions.wheelbaseMm} mm · Mass ${innova.chassis.massKg} kg · 6-Spd AT · RHD Cockpit</div>
        `;
        card.querySelector("button").addEventListener("click", () => {
          if (els.vehicleCatalog.dataset.justDragged) return;
          if (callbacks.onSelectVehicle) callbacks.onSelectVehicle(innova.id);
        });
        els.vehicleCatalog.appendChild(card);
      }

      // 12. Royal Enfield Bullet 350 Card
      const bullet = ApexSim.VEHICLES.re_bullet_350;
      if (bullet) {
        const isActive = currentCatalogVehicleId === bullet.id;
        const card = document.createElement("div");
        card.className = `veh-card ${isActive ? "active" : ""}`;
        card.innerHTML = `
          <div class="veh-card-head">
            <span class="veh-card-title-wrap">${suvThumbSvg(bullet.accentColor)}<strong>${bullet.name}</strong></span>
            <button class="veh-eng-btn ${isActive ? "active" : ""}" data-vid="${bullet.id}">${isActive ? "ACTIVE" : "SELECT & RIDE"}</button>
          </div>
          <div class="veh-card-sub">${bullet.subtitle}</div>
          <div class="veh-card-meta">Length ${bullet.dimensions.lengthMm} mm · Wheelbase ${bullet.dimensions.wheelbaseMm} mm · Mass ${bullet.chassis.massKg} kg · 5-Spd Manual · Motorcycle</div>
        `;
        card.querySelector("button").addEventListener("click", () => {
          if (els.vehicleCatalog.dataset.justDragged) return;
          if (callbacks.onSelectVehicle) callbacks.onSelectVehicle(bullet.id);
        });
        els.vehicleCatalog.appendChild(card);
      }

      // 13. Hero Splendor Modified Card
      const splendor = ApexSim.VEHICLES.hero_splendor;
      if (splendor) {
        const isActive = currentCatalogVehicleId === splendor.id;
        const card = document.createElement("div");
        card.className = `veh-card ${isActive ? "active" : ""}`;
        card.innerHTML = `
          <div class="veh-card-head">
            <span class="veh-card-title-wrap">${suvThumbSvg(splendor.accentColor)}<strong>${splendor.name}</strong></span>
            <button class="veh-eng-btn ${isActive ? "active" : ""}" data-vid="${splendor.id}">${isActive ? "ACTIVE" : "SELECT & RIDE"}</button>
          </div>
          <div class="veh-card-sub">${splendor.subtitle}</div>
          <div class="veh-card-meta">Length ${splendor.dimensions.lengthMm} mm · Wheelbase ${splendor.dimensions.wheelbaseMm} mm · Mass ${splendor.chassis.massKg} kg · Modified Motorcycle</div>
        `;
        card.querySelector("button").addEventListener("click", () => {
          if (els.vehicleCatalog.dataset.justDragged) return;
          if (callbacks.onSelectVehicle) callbacks.onSelectVehicle(splendor.id);
        });
        els.vehicleCatalog.appendChild(card);
      }
    }
    renderVehicleCatalog(currentCatalogVehicleId);

    // Menu Tabs
    document.querySelectorAll(".menu-tab").forEach((tabBtn) => {
      tabBtn.addEventListener("click", () => {
        document.querySelectorAll(".menu-tab").forEach((b) => b.classList.remove("active"));
        document.querySelectorAll(".menu-body").forEach((b) => b.classList.add("hidden"));
        tabBtn.classList.add("active");
        const target = document.getElementById(`tab-${tabBtn.dataset.tab}`);
        if (target) target.classList.remove("hidden");
        if (els.mainMenu) {
          const isMob = document.body.classList.contains("mobile-mode");
          els.mainMenu.classList.toggle("is-mob-settings", isMob && tabBtn.dataset.tab === "settings");
          if (tabBtn.dataset.tab !== "settings") els.mainMenu.classList.remove("is-adjusting-seat");
        }
        if (tabBtn.dataset.tab === "settings" && typeof syncMobileSettingsUI === "function") {
          syncMobileSettingsUI();
        }
      });
    });

    // Deck panel sub-filter tabs & individual secondary panel launchers (hidden by default!)
    let activeSecondaryTab = null;

    function openSecondaryPanel(panelId, forceOpen) {
      const wantOpen = forceOpen !== undefined ? forceOpen : (els.dashSettingsPanel.classList.contains("hidden") || activeSecondaryTab !== panelId);
      activeSecondaryTab = wantOpen ? panelId : null;

      els.dashSettingsPanel.classList.toggle("hidden", !wantOpen);
      els.dashSettingsPanel.classList.toggle("single-mode", wantOpen && panelId !== "all");
      els.btnDashSettings.classList.toggle("active", wantOpen && panelId === "all");

      document.querySelectorAll(".panel-chip").forEach((chip) => {
        chip.classList.toggle("active", wantOpen && chip.dataset.openPanel === panelId);
      });
      document.querySelectorAll(".deck-tab").forEach((tb) => {
        tb.classList.toggle("active", wantOpen && tb.dataset.dtab === panelId);
      });
      document.querySelectorAll("#dash-settings-panel .ctrl-group").forEach((panel) => {
        panel.classList.toggle("hidden", !wantOpen || (panelId !== "all" && panel.dataset.panel !== panelId));
      });
      if (wantOpen && panelId === "seat") {
        if (callbacks.onEnsureCockpitView) callbacks.onEnsureCockpitView();
        syncSeatControls();
      }
    }

    function syncSeatControls(customMsg) {
      if (!callbacks.onGetSeatPrefs || !els.seatForeAft) return;
      const p = callbacks.onGetSeatPrefs();
      els.seatForeAft.value = p.foreAftCm;
      els.seatHeight.value = p.heightCm;
      els.seatEye.value = p.eyeHeightCm;
      if (els.seatTilt) els.seatTilt.value = p.tiltDeg || 0;
      els.seatFov.value = p.fovDeg;
      els.seatShake.value = p.shakePct;
      if (els.seatValFore) els.seatValFore.textContent = `${Number(p.foreAftCm).toFixed(1)} cm`;
      if (els.seatValHeight) els.seatValHeight.textContent = `${Number(p.heightCm).toFixed(1)} cm`;
      if (els.setSeatHeight) els.setSeatHeight.value = p.heightCm;
      if (els.setSeatHeightVal) els.setSeatHeightVal.textContent = `${Number(p.heightCm).toFixed(1)} cm`;
      const mobSeat = document.getElementById("mob-seat-height");
      const mobSeatVal = document.getElementById("mob-seat-height-val");
      if (mobSeat) mobSeat.value = p.heightCm;
      if (mobSeatVal) mobSeatVal.textContent = `${Number(p.heightCm).toFixed(1)} cm`;
      if (els.seatValEye) els.seatValEye.textContent = `${Number(p.eyeHeightCm).toFixed(1)} cm`;
      if (els.seatValTilt) els.seatValTilt.textContent = `${Number(p.tiltDeg || 0).toFixed(1)}°`;
      if (els.seatValFov) els.seatValFov.textContent = `${Math.round(p.fovDeg)}°`;
      if (els.seatValShake) els.seatValShake.textContent = p.shakeEnabled ? `${Math.round(p.shakePct)}%` : "OFF";
      if (els.btnSeatShake) {
        els.btnSeatShake.classList.toggle("active", !!p.shakeEnabled);
        els.btnSeatShake.textContent = p.shakeEnabled ? "ON" : "OFF";
      }
      if (els.seatStatus && customMsg) els.seatStatus.textContent = customMsg;
    }

    document.querySelectorAll(".panel-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        openSecondaryPanel(chip.dataset.openPanel);
      });
    });

    document.querySelectorAll(".deck-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        openSecondaryPanel(btn.dataset.dtab, true);
      });
    });

    // 4-Corner Telemetry Cards
    const cornerEls = [];
    for (let i = 0; i < 4; i++) {
      const card = document.createElement("div");
      card.className = "corner-card";
      card.innerHTML = `
        <div class="corner-head">
          <span class="c-name">${ApexSim.Physics.WHEEL_NAMES[i]}</span>
          <span class="c-surf">ASPHALT</span>
        </div>
        <div class="c-row"><span>Whl</span><span class="c-wspd">0 km/h</span></div>
        <div class="c-row"><span>Fz</span><span class="c-fz">0 N</span></div>
        <div class="c-row"><span>Susp</span><span class="c-susp">0 mm</span></div>
        <div class="c-susp-bar-bg"><div class="c-susp-bar"></div></div>
        <div class="c-row"><span>Slip</span><span class="c-slip">0%/0°</span></div>
        <div class="c-temps"><span class="t-i">30</span><span class="t-m">30</span><span class="t-o">30</span></div>
      `;
      els.cornersGrid.appendChild(card);
      cornerEls.push({
        surf: card.querySelector(".c-surf"),
        wspd: card.querySelector(".c-wspd"),
        fz: card.querySelector(".c-fz"),
        susp: card.querySelector(".c-susp"),
        suspBar: card.querySelector(".c-susp-bar"),
        slip: card.querySelector(".c-slip"),
        tI: card.querySelector(".t-i"),
        tM: card.querySelector(".t-m"),
        tO: card.querySelector(".t-o"),
      });
    }

    // Wire Primary HUD Buttons
    els.zoneSelect.addEventListener("change", (e) => callbacks.onZoneChange(e.target.value));
    const ingameGlassMenu = document.getElementById("ingame-glass-menu");
    const btnIgmResume = document.getElementById("btn-igm-resume");
    const btnIgmSettings = document.getElementById("btn-igm-settings");
    const btnIgmHome = document.getElementById("btn-igm-home");
    const toggleIngameMenu = (force) => {
      if (!ingameGlassMenu) { toggleMenu(force); return; }
      const open = force !== undefined ? force : ingameGlassMenu.classList.contains("hidden");
      ingameGlassMenu.classList.toggle("hidden", !open);
    };
    els.btnMenu.addEventListener("click", () => toggleIngameMenu());
    if (btnIgmResume) btnIgmResume.addEventListener("click", () => toggleIngameMenu(false));
    if (btnIgmSettings) {
      btnIgmSettings.addEventListener("click", () => {
        toggleIngameMenu(false);
        toggleMenu(true);
        const setTab = document.querySelector(".menu-tab[data-tab='settings']");
        if (setTab) setTab.click();
      });
    }
    if (btnIgmHome) {
      btnIgmHome.addEventListener("click", () => {
        toggleIngameMenu(false);
        toggleMenu(false);
        if (luxShowroomUi) luxShowroomUi.classList.remove("hidden");
        if (luxMainMenu) luxMainMenu.classList.add("hidden");
        if (luxVehSelect) luxVehSelect.classList.remove("hidden");
        if (callbacks.onReturnHome) callbacks.onReturnHome();
      });
    }
    const luxShowroomUi = document.getElementById("luxury-showroom-ui");
    const luxMainMenu = document.getElementById("lux-main-menu");
    const luxVehSelect = document.getElementById("lux-veh-select");
    const btnLuxPlay = document.getElementById("btn-lux-play");
    const btnLuxGarage = document.getElementById("btn-lux-garage");
    const btnLuxSettings = document.getElementById("btn-lux-settings");
    const btnLuxSettingsMain = document.getElementById("btn-lux-settings-main");
    const btnLuxPc = document.getElementById("btn-lux-pc");
    const btnLuxMob = document.getElementById("btn-lux-mobile");
    const btnCloseMainMenu = document.getElementById("btn-close-main-menu");
    const btnMenuResume = document.getElementById("btn-menu-resume");

    const bharatStartScreen = document.getElementById("bharat-start-screen");
    const bharatLoadingScreen = document.getElementById("bharat-loading-screen");
    const btnBharatStart = document.getElementById("btn-bharat-start");
    const bharatLoadBar = document.getElementById("bharat-load-bar");
    const bharatLoadPct = document.getElementById("bharat-load-pct");
    const bharatLoadStage = document.getElementById("bharat-load-stage");
    const bharatLoadErr = document.getElementById("bharat-load-error");
    const btnBharatRetry = document.getElementById("btn-bharat-retry");

    if (bharatStartScreen && !bharatStartScreen.classList.contains("hidden")) {
      document.body.classList.add("launch-active");
    }

    const requestLandscapeSafe = () => {
      if (global._isIosDevice && global._isIosDevice()) return;
      try {
        const ori = global.screen && global.screen.orientation;
        if (ori && typeof ori.lock === "function") {
          const p = ori.lock("landscape");
          if (p && typeof p.catch === "function") p.catch(() => {});
        }
      } catch (_) {}
    };

    if (btnBharatRetry) {
      btnBharatRetry.addEventListener("click", () => {
        try { global.location.reload(); } catch (_) {}
      });
    }

    let _launchStarted = false;
    if (btnBharatStart && bharatStartScreen && bharatLoadingScreen) {
      btnBharatStart.addEventListener("click", () => {
        if (btnBharatStart.disabled || _launchStarted) return;
        _launchStarted = true;
        btnBharatStart.disabled = true;

        // 1. Request Fullscreen & Landscape immediately on user gesture (fail gracefully; skip on iOS)
        if (!(global._isIosDevice && global._isIosDevice())) {
          tryRequestFullscreen();
          requestLandscapeSafe();
        }
        if (ApexSim.BGM) ApexSim.BGM.unlockAutoplay();

        // 2. Smoothly transition Start Screen -> Loading Screen
        bharatStartScreen.classList.add("is-leaving");
        bharatLoadingScreen.classList.remove("hidden");
        setTimeout(() => {
          bharatStartScreen.classList.add("hidden");
          bharatStartScreen.classList.remove("is-leaving");
        }, 420);

        // 3. Real initialization + asset progress (zero artificial delay; waits only for real glbDone)
        const MIN_LOAD_MS = 0;
        const MAX_LOAD_MS = 60000;
        const startMs = performance.now();
        let glbDone = false;
        try {
          const pGlb = ApexSim.VehicleModels && ApexSim.VehicleModels.getGlbReadyPromise
            ? ApexSim.VehicleModels.getGlbReadyPromise()
            : Promise.resolve();
          Promise.resolve(pGlb).then(() => { glbDone = true; }).catch(() => { glbDone = true; });
        } catch (_) {
          glbDone = true;
        }

        let displayPct = 0;
        let lastFrameMs = startMs;
        if (bharatLoadBar) bharatLoadBar.style.width = "0%";
        if (bharatLoadPct) bharatLoadPct.textContent = "0%";
        const tickLoad = () => {
          const nowMs = performance.now();
          const elapsed = nowMs - startMs;
          const dtSec = Math.min(0.05, Math.max(0.004, (nowMs - lastFrameMs) / 1000));
          lastFrameMs = nowMs;

          const appReady = !!(ApexSim && ApexSim.app && ApexSim.app.getRenderer);
          let texReady = false;
          if (appReady) {
            try {
              const st = ApexSim.app.getRenderer().getPerfStats();
              texReady = !!(st && st.textures > 0);
            } catch (_) {}
          }
          const pill = document.getElementById("model-loading-pill");
          const modelReady = glbDone || (pill && pill.classList.contains("hidden") && texReady);
          const essentialReady = appReady && texReady;
          const allReady = essentialReady && (modelReady || elapsed >= 6500);

          // Continuous time curve (0 -> 99% over MIN_LOAD_MS) capped by real readiness milestones
          const timeFrac = Math.min(1, elapsed / MIN_LOAD_MS);
          const readinessCap = !appReady ? 35 : !texReady ? 65 : !allReady ? 92 : 99.5;
          const targetPct = (allReady && elapsed >= MIN_LOAD_MS)
            ? 100
            : Math.min(readinessCap, timeFrac * 99);

          const smoothAlpha = 1 - Math.exp(-8 * dtSec);
          displayPct = Math.max(displayPct, displayPct + (targetPct - displayPct) * smoothAlpha);
          if (allReady && elapsed >= MIN_LOAD_MS && displayPct >= 99.2) displayPct = 100;

          if (bharatLoadBar) bharatLoadBar.style.width = `${displayPct.toFixed(1)}%`;
          if (bharatLoadPct) bharatLoadPct.textContent = `${Math.round(displayPct)}%`;
          if (bharatLoadStage) {
            bharatLoadStage.textContent = !appReady
              ? "INITIALIZING ENGINE"
              : !modelReady
              ? "LOADING SHOWROOM ASSETS"
              : elapsed < MIN_LOAD_MS
              ? "PREPARING GARAGE"
              : "READY";
          }

          if (allReady && elapsed >= MIN_LOAD_MS && displayPct >= 100) {
            if (luxShowroomUi) luxShowroomUi.classList.remove("hidden");
            if (luxMainMenu) luxMainMenu.classList.add("hidden");
            if (luxVehSelect) luxVehSelect.classList.remove("hidden");
            if (callbacks.onEnterGarage) callbacks.onEnterGarage();

            bharatLoadingScreen.classList.add("is-leaving");
            setTimeout(() => {
              bharatLoadingScreen.classList.add("hidden");
              bharatLoadingScreen.classList.remove("is-leaving");
              document.body.classList.remove("launch-active");
            }, 460);
            return;
          }

          if (elapsed > MAX_LOAD_MS && !allReady) {
            if (bharatLoadErr) bharatLoadErr.classList.remove("hidden");
            if (bharatLoadStage) bharatLoadStage.textContent = "LOAD TIMEOUT";
            return;
          }

          requestAnimationFrame(tickLoad);
        };
        requestAnimationFrame(tickLoad);
      });
    }

    if (btnLuxPlay) {
      btnLuxPlay.addEventListener("click", () => {
        tryRequestFullscreen();
        if (luxMainMenu) luxMainMenu.classList.add("hidden");
        if (luxVehSelect) luxVehSelect.classList.remove("hidden");
        if (callbacks.onEnterGarage) callbacks.onEnterGarage();
      });
    }
    // Auto-enter fullscreen on first user tap anywhere on the page (browser requires 1st gesture)
    document.addEventListener("pointerdown", () => {
      if (!isFullscreen()) tryRequestFullscreen();
    }, { once: true, passive: true });
    const openShowroomSettings = () => {
      toggleMenu(true);
      const setTab = document.querySelector(".menu-tab[data-tab='settings']");
      if (setTab) setTab.click();
    };
    if (btnLuxSettings) btnLuxSettings.addEventListener("click", openShowroomSettings);
    if (btnLuxSettingsMain) btnLuxSettingsMain.addEventListener("click", openShowroomSettings);
    if (btnCloseMainMenu) btnCloseMainMenu.addEventListener("click", () => toggleMenu(false));
    if (btnMenuResume) btnMenuResume.addEventListener("click", () => {
      if (luxShowroomUi) luxShowroomUi.classList.add("hidden");
      callbacks.onStartDriving();
      toggleMenu(false);
    });
    const BC_SWATCHES = [
      { name: "Obsidian Black", hex: "#0b0b0d" },
      { name: "Summit White", hex: "#dfe5ed" },
      { name: "Forest Green", hex: "#1e3226" },
      { name: "Crimson Red", hex: "#6d1a1a" },
      { name: "Desert Sand", hex: "#9e8560" },
      { name: "Midnight Blue", hex: "#2f3d52" },
      { name: "Flame Orange", hex: "#ea580c" },
      { name: "Sterling Silver", hex: "#94a3b8" },
    ];
    const bcModal = document.getElementById("bharat-customise-modal");
    const bcCloseBtn = document.getElementById("btn-bc-close");
    const bcSwatchGrid = document.getElementById("bc-swatch-grid");
    const syncCustomiseSwatches = () => {
      if (!bcSwatchGrid) return;
      const cur = ((latestSimRef && latestSimRef.setup && latestSimRef.setup.paintColor) || (latestSimRef && latestSimRef.spec && latestSimRef.spec.color) || "#0b0b0d").toLowerCase();
      if (!bcSwatchGrid.dataset.wired) {
        bcSwatchGrid.dataset.wired = "1";
        bcSwatchGrid.querySelectorAll(".bc-circle-btn[data-bc-color]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const hex = btn.dataset.bcColor;
            if (!hex) return;
            if (callbacks.onSetupChange) callbacks.onSetupChange({ paintColor: hex });
            syncCustomiseSwatches();
          });
        });
        const openWheelBtn = document.getElementById("btn-bc-open-wheel");
        if (openWheelBtn) {
          openWheelBtn.addEventListener("click", () => {
            let ov = document.getElementById("bharat-wheel-overlay");
            if (!ov) {
              ov = document.createElement("div");
              ov.id = "bharat-wheel-overlay";
              ov.className = "bharat-wheel-overlay";
              ov.innerHTML = `
                <div class="bharat-wheel-ring" id="bharat-wheel-ring" role="slider" aria-label="Custom Body Colour Hue" aria-valuemin="0" aria-valuemax="360" aria-valuenow="210">
                  <div class="bharat-wheel-thumb" id="bharat-wheel-thumb"></div>
                  <div class="bharat-wheel-center" id="bharat-wheel-center" role="slider" aria-label="Colour Brightness" aria-valuemin="14" aria-valuemax="88" aria-valuenow="50">
                    <div class="bharat-bright-thumb" id="bharat-bright-thumb"></div>
                  </div>
                </div>
                <button type="button" class="bharat-wheel-done" id="bharat-wheel-done">Done</button>
              `;
              document.body.appendChild(ov);
              const ring = document.getElementById("bharat-wheel-ring");
              const thumb = document.getElementById("bharat-wheel-thumb");
              const center = document.getElementById("bharat-wheel-center");
              const bThumb = document.getElementById("bharat-bright-thumb");
              const doneBtn = document.getElementById("bharat-wheel-done");
              const hsvToHex = (h, s, v) => {
                const c = v * s;
                const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
                const m = v - c;
                let r = 0, g = 0, b = 0;
                if (h < 60) { r = c; g = x; }
                else if (h < 120) { r = x; g = c; }
                else if (h < 180) { g = c; b = x; }
                else if (h < 240) { g = x; b = c; }
                else if (h < 300) { r = x; b = c; }
                else { r = c; b = x; }
                const toHex = (n) => Math.round((n + m) * 255).toString(16).padStart(2, "0");
                return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
              };
              let curHue = 210;
              let curSat = 0.80;
              let curVal = 0.88;
              let draggingHue = false;
              let draggingLight = false;
              const renderColour = (notify) => {
                const rad = ((curHue - 90) * Math.PI) / 180;
                const r = 86;
                const cx = 105 + Math.cos(rad) * r;
                const cy = 105 + Math.sin(rad) * r;
                const pureHex = hsvToHex(curHue, 1, 1);
                const hex = hsvToHex(curHue, curSat, curVal);
                thumb.style.left = `${cx}px`;
                thumb.style.top = `${cy}px`;
                thumb.style.background = pureHex;
                center.style.background = `linear-gradient(to top, #000000, transparent), linear-gradient(to right, #ffffff, ${pureHex})`;
                const tx = curSat * 104;
                const ty = (1 - curVal) * 104;
                bThumb.style.left = `${Math.max(8, Math.min(96, tx))}px`;
                bThumb.style.top = `${Math.max(8, Math.min(96, ty))}px`;
                bThumb.style.background = hex;
                ring.setAttribute("aria-valuenow", String(Math.round(curHue)));
                center.setAttribute("aria-valuenow", String(Math.round(curVal * 100)));
                if (notify && callbacks.onSetupChange) callbacks.onSetupChange({ paintColor: hex });
              };
              const handleHuePointer = (ev) => {
                const rect = ring.getBoundingClientRect();
                const mx = rect.left + rect.width * 0.5;
                const my = rect.top + rect.height * 0.5;
                curHue = ((((Math.atan2(ev.clientY - my, ev.clientX - mx) * 180) / Math.PI + 90) % 360) + 360) % 360;
                renderColour(true);
              };
              const handleLightPointer = (ev) => {
                const rect = center.getBoundingClientRect();
                const half = Math.max(1, rect.width * 0.5);
                let dx = ev.clientX - (rect.left + half);
                let dy = ev.clientY - (rect.top + half);
                const dist = Math.hypot(dx, dy);
                if (dist > half) {
                  dx = (dx / dist) * half;
                  dy = (dy / dist) * half;
                }
                curSat = Math.max(0, Math.min(1, (dx + half) / (half * 2)));
                curVal = Math.max(0, Math.min(1, 1 - (dy + half) / (half * 2)));
                renderColour(true);
              };
              ring.addEventListener("pointerdown", (ev) => {
                if (ev.target === center || center.contains(ev.target)) return;
                draggingHue = true;
                try { ring.setPointerCapture(ev.pointerId); } catch (_) {}
                handleHuePointer(ev);
              });
              ring.addEventListener("pointermove", (ev) => {
                if (!draggingHue) return;
                handleHuePointer(ev);
              });
              center.addEventListener("pointerdown", (ev) => {
                ev.stopPropagation();
                draggingLight = true;
                try { center.setPointerCapture(ev.pointerId); } catch (_) {}
                handleLightPointer(ev);
              });
              center.addEventListener("pointermove", (ev) => {
                if (!draggingLight) return;
                ev.stopPropagation();
                handleLightPointer(ev);
              });
              const stopDrag = () => { draggingHue = false; draggingLight = false; };
              ring.addEventListener("pointerup", stopDrag);
              ring.addEventListener("pointercancel", stopDrag);
              center.addEventListener("pointerup", stopDrag);
              center.addEventListener("pointercancel", stopDrag);
              doneBtn.addEventListener("click", (ev) => {
                ev.stopPropagation();
                stopDrag();
                ov.classList.remove("is-open");
                document.body.classList.remove("colour-wheel-active");
                if (bcModal) bcModal.classList.remove("hidden");
                syncCustomiseSwatches();
              });
              renderColour(false);
            }
            if (bcModal) bcModal.classList.add("hidden");
            document.body.classList.add("colour-wheel-active");
            ov.classList.add("is-open");
          });
        }
      }
      bcSwatchGrid.querySelectorAll(".bc-circle-btn[data-bc-color]").forEach((btn) => {
        btn.classList.toggle("active", (btn.dataset.bcColor || "").toLowerCase() === cur);
      });
    };
    const BC_TINTS = { clear: 0.0, light: 0.28, medium: 0.52, dark: 0.76, limo: 0.96 };
    const syncCustomiseTints = () => {
      if (!bcModal) return;
      const isMoto = !!(latestSimRef && latestSimRef.spec && latestSimRef.spec.isMotorcycle);
      const statusEl = document.getElementById("bc-tint-status");
      if (statusEl) statusEl.classList.toggle("hidden", !isMoto);
      const curPreset = (latestSimRef && latestSimRef.setup && latestSimRef.setup.windowTintPreset) || "light";
      bcModal.querySelectorAll(".bc-tint-chip").forEach((chip) => {
        chip.disabled = isMoto;
        chip.style.opacity = isMoto ? "0.42" : "";
        chip.classList.toggle("active", !isMoto && chip.dataset.tint === curPreset);
      });
    };
    const openCustomiseModal = () => {
      if (!bcModal) return;
      syncCustomiseSwatches();
      syncCustomiseTints();
      bcModal.classList.remove("hidden");
    };
    const closeCustomiseModal = () => {
      if (bcModal) bcModal.classList.add("hidden");
    };
    if (bcCloseBtn) bcCloseBtn.addEventListener("click", closeCustomiseModal);
    if (bcModal) {
      bcModal.addEventListener("click", (e) => {
        if (e.target === bcModal) closeCustomiseModal();
      });
      bcModal.querySelectorAll(".bc-tab").forEach((tab) => {
        tab.addEventListener("click", () => {
          const target = tab.dataset.bcTab;
          bcModal.querySelectorAll(".bc-tab").forEach((t) => {
            const active = t.dataset.bcTab === target;
            t.classList.toggle("active", active);
            t.setAttribute("aria-selected", active ? "true" : "false");
          });
          ["colours", "tints", "tuning"].forEach((k) => {
            const pane = document.getElementById("bc-pane-" + k);
            if (pane) pane.classList.toggle("hidden", k !== target);
          });
        });
      });
      bcModal.querySelectorAll(".bc-tint-chip").forEach((chip) => {
        chip.addEventListener("click", () => {
          if (latestSimRef && latestSimRef.spec && latestSimRef.spec.isMotorcycle) return;
          const key = chip.dataset.tint;
          if (!key || BC_TINTS[key] === undefined) return;
          if (callbacks.onSetupChange) callbacks.onSetupChange({ windowTintPreset: key, windowTint: BC_TINTS[key] });
          syncCustomiseTints();
        });
      });
    }
    if (btnLuxGarage) {
      btnLuxGarage.addEventListener("click", openCustomiseModal);
    }
    if (btnLuxPc && btnLuxMob) {
      const syncLuxMode = (isMob) => {
        btnLuxPc.classList.toggle("active", !isMob);
        btnLuxMob.classList.toggle("active", isMob);
      };
      btnLuxPc.addEventListener("click", () => {
        const pcBtn = document.getElementById("btn-mode-pc");
        if (pcBtn) pcBtn.click();
        syncLuxMode(false);
      });
      btnLuxMob.addEventListener("click", () => {
        const mobBtn = document.getElementById("btn-mode-mobile");
        if (mobBtn) mobBtn.click();
        syncLuxMode(true);
      });
    }

    els.btnStartDriving.addEventListener("click", async () => {
      const vid = activeSimRef && activeSimRef.spec ? activeSimRef.spec.id : null;
      if (vid && ApexSim.VehicleShop && !ApexSim.VehicleShop.isOwnedForDriving(vid)) {
        const res = await ApexSim.VehicleShop.purchaseVehicle(vid);
        if (!res || !res.ok) return;
        ApexSim.VehicleShop.updateGarageActionButton(vid);
        return;
      }
      tryRequestFullscreen();
      if (luxShowroomUi) luxShowroomUi.classList.add("hidden");
      callbacks.onStartDriving();
      toggleMenu(false);
    });
    if (els.btnMenuSwitchVeh) {
      els.btnMenuSwitchVeh.addEventListener("click", () => {
        const vehTab = document.querySelector(".menu-tab[data-tab='vehicle']");
        if (vehTab) vehTab.click();
      });
    }
    els.btnMenuOpenMap.addEventListener("click", () => {
      toggleMenu(false);
      toggleMap(true);
    });
    document.querySelector(".radar-wrap").addEventListener("click", () => toggleMap());
    els.vehStatusCard.addEventListener("click", () => toggleTelemetry());
    els.btnMap.addEventListener("click", () => toggleMap());
    els.btnCloseMap.addEventListener("click", () => toggleMap(false));
    els.btnDriverZone.addEventListener("click", () => toggleMap(true));
    els.btnDriveMode.addEventListener("click", () => callbacks.onCycleTerrainMode());
    els.btnCruise.addEventListener("click", () => callbacks.onToggleCruise());
    els.btnCamera.addEventListener("click", () => callbacks.onCycleCamera());
    els.btnXray.addEventListener("click", () => callbacks.onToggleXRay());
    els.btnTelemetry.addEventListener("click", () => toggleTelemetry());
    els.btnSetup.addEventListener("click", () => toggleSetupDrawer());
    els.btnDashSettings.addEventListener("click", () => toggleDashSettings());
    els.btnCloseDash.addEventListener("click", () => toggleDashSettings(false));
    els.btnInfoScreen.addEventListener("click", () => callbacks.onToggleInfoScreen());
    els.btnPause.addEventListener("click", () => callbacks.onTogglePause());
    els.btnReset.addEventListener("click", () => callbacks.onReset());
    els.btnResetTiming.addEventListener("click", () => callbacks.onResetTiming());

    // Stability Single-Click Tiles
    if (els.btnRecoverTile) els.btnRecoverTile.addEventListener("click", () => callbacks.onRecover());
    els.btnTcsTile.addEventListener("click", () => callbacks.onToggleTcs());
    els.btnEscTile.addEventListener("click", () => callbacks.onToggleEsc());
    els.btnSteerTile.addEventListener("click", () => callbacks.onToggleSteerAssist());
    els.badgeAbs.addEventListener("click", () => callbacks.onToggleAbs());
    els.badgeTcs.addEventListener("click", () => callbacks.onToggleTcs());
    els.badgeEsc.addEventListener("click", () => callbacks.onToggleEsc());
    els.badgeEng.addEventListener("click", () => callbacks.onToggleEngine());
    els.badgeLights.addEventListener("click", () => callbacks.onCycleLights());

    // Drivetrain & Diff Locks
    document.querySelectorAll(".mode-btn").forEach((btn) => {
      btn.addEventListener("click", () => callbacks.onTransferMode(btn.dataset["4wd"]));
    });
    els.btnTxAuto.addEventListener("click", () => callbacks.onGearboxMode("auto"));
    els.btnTxManual.addEventListener("click", () => callbacks.onGearboxMode("manual"));
    els.btnDiffFront.addEventListener("click", () => callbacks.onToggleDiff("front"));
    els.btnDiffRear.addEventListener("click", () => callbacks.onToggleDiff("rear"));
    els.btnDiffCenter.addEventListener("click", () => callbacks.onToggleDiff("center"));
    if (els.btnEngineStart) {
      els.btnEngineStart.addEventListener("click", () => {
        els.btnEngineStart.blur();
        callbacks.onToggleEngine();
      });
    }
    if (els.btnEcoSportMode) {
      els.btnEcoSportMode.addEventListener("click", () => {
        els.btnEcoSportMode.blur();
        if (callbacks.onCycleEcoSportMode) callbacks.onCycleEcoSportMode();
      });
    }

    // Lighting & Ride
    els.btnLightsCycle.addEventListener("click", () => callbacks.onCycleLights());
    els.btnDrl.addEventListener("click", () => callbacks.onToggleDrl());
    els.btnFog.addEventListener("click", () => callbacks.onToggleFog());
    els.btnIndL.addEventListener("click", () => callbacks.onToggleInd("left"));
    els.btnIndR.addEventListener("click", () => callbacks.onToggleInd("right"));
    els.btnHazard.addEventListener("click", () => callbacks.onToggleHazard());
    if (els.btnGrilleFlasher) els.btnGrilleFlasher.addEventListener("click", () => callbacks.onToggleGrilleFlasher && callbacks.onToggleGrilleFlasher());
    document.querySelectorAll(".rh-btn").forEach((btn) => {
      btn.addEventListener("click", () => callbacks.onSetRideHeight(Number(btn.dataset.rh)));
    });
    document.querySelectorAll(".sm-btn").forEach((btn) => {
      btn.addEventListener("click", () => callbacks.onSetSuspMode(btn.dataset.sm));
    });

    // 4-Corner Tyre Pressure buttons
    document.querySelectorAll(".psi-box").forEach((box) => {
      const idx = Number(box.dataset.w);
      box.querySelectorAll("button").forEach((btn) => {
        btn.addEventListener("click", () => callbacks.onAdjustCornerPsi(idx, Number(btn.dataset.dp)));
      });
    });

    // Off-road Controls
    els.btnAllLockers.addEventListener("click", () => callbacks.onToggleAllLockers());
    els.btnWinch.addEventListener("click", () => callbacks.onToggleWinch());
    els.btnWinchIn.addEventListener("mousedown", () => callbacks.onWinchReel(1));
    els.btnWinchIn.addEventListener("mouseup", () => callbacks.onWinchReel(0));
    els.btnWinchIn.addEventListener("mouseleave", () => callbacks.onWinchReel(0));
    els.btnWinchOut.addEventListener("mousedown", () => callbacks.onWinchReel(-1));
    els.btnWinchOut.addEventListener("mouseup", () => callbacks.onWinchReel(0));
    els.btnWinchOut.addEventListener("mouseleave", () => callbacks.onWinchReel(0));
    els.btnRecover.addEventListener("click", () => callbacks.onRecover());
    els.btnBoards.addEventListener("click", () => callbacks.onDeployBoards());
    els.btnHorn.addEventListener("mousedown", () => callbacks.onHornHold(true));
    els.btnHorn.addEventListener("mouseup", () => callbacks.onHornHold(false));
    els.btnHorn.addEventListener("mouseleave", () => callbacks.onHornHold(false));
    if (els.btnRoadWet) {
      els.btnRoadWet.addEventListener("click", () => callbacks.onToggleRoadWet && callbacks.onToggleRoadWet());
    }

    // Seat & Cockpit Camera Adjustment Controls
    const bindSeatRange = (el, key) => {
      if (!el) return;
      el.addEventListener("input", (e) => {
        if (callbacks.onSetSeatPrefs) callbacks.onSetSeatPrefs({ [key]: Number(e.target.value) });
        syncSeatControls("Live adjustment");
      });
    };
    bindSeatRange(els.seatForeAft, "foreAftCm");
    bindSeatRange(els.seatHeight, "heightCm");
    if (els.setSeatHeight) {
      els.setSeatHeight.addEventListener("input", (e) => {
        if (callbacks.onSetSeatPrefs) callbacks.onSetSeatPrefs({ heightCm: Number(e.target.value) });
        if (callbacks.onSaveSeatPrefs) callbacks.onSaveSeatPrefs();
        syncSeatControls("Saved");
      });
    }
    bindSeatRange(els.seatEye, "eyeHeightCm");
    bindSeatRange(els.seatTilt, "tiltDeg");
    bindSeatRange(els.seatFov, "fovDeg");
    bindSeatRange(els.seatShake, "shakePct");
    document.querySelectorAll(".seat-step").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!callbacks.onGetSeatPrefs || !callbacks.onSetSeatPrefs) return;
        const cur = callbacks.onGetSeatPrefs();
        const k = btn.dataset.skey;
        const step = Number(btn.dataset.sstep);
        callbacks.onSetSeatPrefs({ [k]: (cur[k] || 0) + step });
        syncSeatControls("Live adjustment");
      });
    });
    if (els.btnSeatShake) {
      els.btnSeatShake.addEventListener("click", () => {
        if (!callbacks.onGetSeatPrefs || !callbacks.onSetSeatPrefs) return;
        const cur = callbacks.onGetSeatPrefs();
        callbacks.onSetSeatPrefs({ shakeEnabled: !cur.shakeEnabled });
        syncSeatControls();
      });
    }
    if (els.btnSeatReset) {
      els.btnSeatReset.addEventListener("click", () => {
        if (callbacks.onResetSeatPrefs) callbacks.onResetSeatPrefs();
        syncSeatControls("Reset to factory position");
      });
    }
    if (els.btnSeatSave) {
      els.btnSeatSave.addEventListener("click", () => {
        if (callbacks.onSaveSeatPrefs) callbacks.onSaveSeatPrefs();
        const veh = activeSimRef ? activeSimRef.spec.shortName : "Vehicle";
        syncSeatControls(`Saved for ${veh}`);
      });
    }

    // Manual Shifter & H-Pattern Gate
    els.btnGearUp.addEventListener("click", () => callbacks.onShiftUp());
    els.btnGearDown.addEventListener("click", () => callbacks.onShiftDown());
    els.btnGearN.addEventListener("click", () => callbacks.onShiftNeutral());
    els.btnHPattern.addEventListener("click", () => els.hpatternGate.classList.toggle("hidden"));
    els.hpatternGate.querySelectorAll("button").forEach((btn) => {
      btn.addEventListener("click", () => callbacks.onSelectGear(Number(btn.dataset.g)));
    });

    // Mobile Mode, Device Detection & Touch Driving Controls
    const DEVICE_MODE_STORAGE = "bharatdrive_device_mode_v1";
    const rotateBanner = document.getElementById("rotate-suggestion");
    const btnDismissRotate = document.getElementById("btn-dismiss-rotate");
    const detectBanner = document.getElementById("mobile-detect-banner");
    const btnAcceptMobile = document.getElementById("btn-accept-mobile");
    const btnKeepPc = document.getElementById("btn-keep-pc");
    const modeButtons = Array.from(document.querySelectorAll("[data-devmode]"));
    let rotateDismissed = false;
    let currentDeviceMode = "pc";
    let preferredOrient = "landscape";

    // ── Fullscreen helpers ──────────────────────────────────────────────
    function lockPreferredOrientation() {
      if (currentDeviceMode === "mobile" && screen.orientation && screen.orientation.lock) {
        screen.orientation.lock(preferredOrient).catch(() => {});
      }
    }
    function tryRequestFullscreen() {
      if (global._isIosDevice && global._isIosDevice()) return;
      const el = document.documentElement;
      const req = el.requestFullscreen || el.webkitRequestFullscreen || el.mozRequestFullScreen;
      if (!req) {
        lockPreferredOrientation();
        return;
      }
      try {
        Promise.resolve(req.call(el)).then(() => {
          lockPreferredOrientation();
        }).catch(() => {});
      } catch (_) {}
    }
    function tryExitFullscreen() {
      const ex = document.exitFullscreen || document.webkitExitFullscreen || document.mozCancelFullScreen;
      if (ex && (document.fullscreenElement || document.webkitFullscreenElement)) ex.call(document).catch(() => {});
    }
    function isFullscreen() {
      return !!(document.fullscreenElement || document.webkitFullscreenElement);
    }
    // Auto-fullscreen in landscape mobile mode
    function checkAutoFullscreen() {
      if (global._isIosDevice && global._isIosDevice()) return;
      if (currentDeviceMode !== "mobile") return;
      const isLandscape = global.innerWidth > global.innerHeight;
      if (isLandscape && !isFullscreen()) tryRequestFullscreen();
    }
    // Manual fullscreen toggle button
    const btnMobFs = document.getElementById("mob-fullscreen");
    if (btnMobFs) {
      btnMobFs.addEventListener("click", () => {
        if (isFullscreen()) tryExitFullscreen();
        else tryRequestFullscreen();
      });
      // Update icon
      const updateFsIcon = () => { btnMobFs.textContent = isFullscreen() ? "✕FS" : "⛶"; };
      document.addEventListener("fullscreenchange", updateFsIcon);
      document.addEventListener("webkitfullscreenchange", updateFsIcon);
    }

    // Portrait / Landscape orientation toggle button (mobile fullscreen)
    const btnMobOrient = document.getElementById("mob-orient");
    if (btnMobOrient) {
      const syncOrientBtn = () => {
        const isPort = preferredOrient === "portrait";
        btnMobOrient.title = isPort ? "Switch to Landscape" : "Switch to Portrait";
        btnMobOrient.classList.toggle("active", isPort);
      };
      btnMobOrient.addEventListener("click", () => {
        preferredOrient = preferredOrient === "portrait" ? "landscape" : "portrait";
        syncOrientBtn();
        if (preferredOrient === "portrait" && rotateBanner) {
          rotateDismissed = true;
          rotateBanner.classList.add("hidden");
        }
        if (isFullscreen()) lockPreferredOrientation();
        else tryRequestFullscreen();
      });
      syncOrientBtn();
    }

    function updateRotateSuggestion() {
      if (!rotateBanner) return;
      const isPortrait = global.innerHeight > global.innerWidth;
      const shouldShow = currentDeviceMode === "mobile" && isPortrait && !rotateDismissed && preferredOrient !== "portrait";
      rotateBanner.classList.toggle("hidden", !shouldShow);
      checkAutoFullscreen();
    }

    function setDeviceMode(mode, persist = true) {
      const next = mode === "mobile" ? "mobile" : "pc";
      currentDeviceMode = next;
      const isMob = next === "mobile";
      document.body.classList.toggle("mobile-mode", isMob);
      for (const btn of modeButtons) {
        btn.classList.toggle("active", btn.dataset.devmode === next);
      }
      if (els.setMobileOverlay) {
        els.setMobileOverlay.checked = isMob;
      }
      if (els.mobileOverlay) {
        els.mobileOverlay.classList.toggle("hidden", !isMob);
      }
      if (!isMob && callbacks.onClearTouchInputs) {
        callbacks.onClearTouchInputs();
      }
      if (persist) {
        try { global.localStorage.setItem(DEVICE_MODE_STORAGE, next); } catch (_) {}
      }
      updateRotateSuggestion();
      if (callbacks.onDeviceModeChange) callbacks.onDeviceModeChange(next);
      // Auto-enter fullscreen when switching to mobile mode in landscape
      if (isMob) checkAutoFullscreen();
    }

    for (const btn of modeButtons) {
      btn.addEventListener("click", () => {
        if (detectBanner) detectBanner.classList.add("hidden");
        setDeviceMode(btn.dataset.devmode, true);
      });
    }

    if (btnDismissRotate) {
      btnDismissRotate.addEventListener("click", () => {
        rotateDismissed = true;
        updateRotateSuggestion();
      });
    }
    global.addEventListener("resize", updateRotateSuggestion);
    global.addEventListener("orientationchange", updateRotateSuggestion);

    // First-visit mobile detection (never forces mobile mode if user prefers PC)
    let savedMode = null;
    try { savedMode = global.localStorage.getItem(DEVICE_MODE_STORAGE); } catch (_) {}
    if (savedMode === "mobile" || savedMode === "pc") {
      setDeviceMode(savedMode, false);
    } else {
      const isTouchDevice =
        (global.matchMedia && global.matchMedia("(pointer: coarse)").matches) ||
        /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || "") ||
        global.innerWidth <= 900;
      if (isTouchDevice && detectBanner) {
        detectBanner.classList.remove("hidden");
      }
      setDeviceMode(isTouchDevice ? "mobile" : "pc", false);
    }
    if (btnAcceptMobile) {
      btnAcceptMobile.addEventListener("click", () => {
        if (detectBanner) detectBanner.classList.add("hidden");
        setDeviceMode("mobile", true);
      });
    }
    if (btnKeepPc) {
      btnKeepPc.addEventListener("click", () => {
        if (detectBanner) detectBanner.classList.add("hidden");
        setDeviceMode("pc", true);
      });
    }

    // Multi-touch-safe Pointer Events for Pedals, Steering & Handbrake
    const activeHoldButtons = new Set();
    const bindHold = (id, keyName) => {
      const b = document.getElementById(id);
      if (!b) return;
      const activePointers = new Set();
      const setPressed = (isDown) => {
        b.classList.toggle("pressed", isDown);
        callbacks.onTouchInput(keyName, isDown);
      };
      activeHoldButtons.add(() => {
        activePointers.clear();
        setPressed(false);
      });

      if (global.PointerEvent) {
        b.addEventListener("pointerdown", (e) => {
          e.preventDefault();
          activePointers.add(e.pointerId);
          try { b.setPointerCapture(e.pointerId); } catch (_) {}
          setPressed(true);
        });
        const releasePointer = (e) => {
          activePointers.delete(e.pointerId);
          if (activePointers.size === 0) setPressed(false);
        };
        b.addEventListener("pointerup", releasePointer);
        b.addEventListener("pointercancel", releasePointer);
        b.addEventListener("lostpointercapture", releasePointer);
      } else {
        const down = (e) => { e.preventDefault(); setPressed(true); };
        const up = (e) => { e.preventDefault(); setPressed(false); };
        b.addEventListener("mousedown", down);
        b.addEventListener("mouseup", up);
        b.addEventListener("mouseleave", up);
        b.addEventListener("touchstart", down, { passive: false });
        b.addEventListener("touchend", up);
        b.addEventListener("touchcancel", up);
      }
    };

    const releaseAllTouchInputs = () => {
      for (const resetFn of activeHoldButtons) resetFn();
      if (callbacks.onClearTouchInputs) callbacks.onClearTouchInputs();
    };
    global.addEventListener("blur", releaseAllTouchInputs);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) releaseAllTouchInputs();
    });

    bindHold("mob-left", "left");
    bindHold("mob-right", "right");
    bindHold("mob-throttle", "throttle");
    bindHold("mob-brake", "brake");
    bindHold("mob-handbrake", "handbrake");
    bindHold("mob-act-horn", "horn");
    bindHold("mob-wheel-horn", "wheelHorn");

    // 2D Virtual Steering Wheel (multi-touch drag + smooth spring-back + Settings mode)
    const mobSteerBtns = document.getElementById("mob-steer-btns");
    const wheelWrap = document.getElementById("mob-steer-wheel-wrap");
    const wheelSvg = document.getElementById("mob-steer-wheel-svg");
    const wheelHornBtn = document.getElementById("mob-wheel-horn");
    const STEER_MODE_KEY = "bharatdrive_mob_steer_mode_v1";
    const WHEEL_SENS_KEY = "bharatdrive_mob_wheel_sens_v1";
    let steerMode = "buttons";
    let wheelSens = 1.0;
    try {
      const sm = global.localStorage.getItem(STEER_MODE_KEY);
      if (sm === "wheel" || sm === "buttons") steerMode = sm;
      const ws = Number(global.localStorage.getItem(WHEEL_SENS_KEY));
      if (Number.isFinite(ws) && ws >= 0.5 && ws <= 2.0) wheelSens = ws;
    } catch (_) {}

    let wheelDeg = 0;
    let wheelDragging = false;
    let wheelTouchId = null;
    let wheelPrevRad = 0;
    let wheelReturnRaf = 0;
    let wheelLastTs = 0;

    const updateWheelOutput = () => {
      if (wheelSvg) wheelSvg.style.transform = `rotate(${wheelDeg.toFixed(2)}deg)`;
      const norm = Math.max(-1, Math.min(1, (-wheelDeg / 180) * wheelSens));
      if (callbacks.onTouchSteerAnalog) callbacks.onTouchSteerAnalog(norm);
    };

    const runSpringReturn = (ts) => {
      if (wheelDragging) { wheelReturnRaf = 0; return; }
      const dt = wheelLastTs ? Math.min(0.05, (ts - wheelLastTs) / 1000) : 0.016;
      wheelLastTs = ts;
      wheelDeg *= Math.exp(-12 * dt);
      if (Math.abs(wheelDeg) < 0.4) {
        wheelDeg = 0;
        updateWheelOutput();
        wheelReturnRaf = 0;
        return;
      }
      updateWheelOutput();
      wheelReturnRaf = requestAnimationFrame(runSpringReturn);
    };

    const startSpringReturn = () => {
      if (wheelReturnRaf) cancelAnimationFrame(wheelReturnRaf);
      wheelLastTs = 0;
      wheelReturnRaf = requestAnimationFrame(runSpringReturn);
    };

    const applyMobileSteerMode = (mode) => {
      steerMode = mode === "wheel" ? "wheel" : "buttons";
      if (mobSteerBtns) mobSteerBtns.classList.toggle("hidden", steerMode === "wheel");
      if (wheelWrap) wheelWrap.classList.toggle("hidden", steerMode !== "wheel");
      if (els.setSteerMode) els.setSteerMode.value = steerMode;
      document.querySelectorAll(".mob-layout-card[data-mob-steer]").forEach((c) => {
        c.classList.toggle("active", c.dataset.mobSteer === steerMode);
      });
      wheelDragging = false;
      wheelTouchId = null;
      wheelDeg = 0;
      updateWheelOutput();
    };

    const applyWheelSens = (v) => {
      wheelSens = Math.max(0.5, Math.min(2.0, Number(v) || 1.0));
      if (els.setWheelSens) els.setWheelSens.value = wheelSens.toFixed(1);
      if (els.setWheelSensVal) els.setWheelSensVal.textContent = `${wheelSens.toFixed(1)}x`;
      const mobSens = document.getElementById("mob-wheel-sens");
      const mobSensVal = document.getElementById("mob-wheel-sens-val");
      if (mobSens) mobSens.value = wheelSens.toFixed(1);
      if (mobSensVal) mobSensVal.textContent = `${wheelSens.toFixed(1)}x`;
    };

    applyMobileSteerMode(steerMode);
    applyWheelSens(wheelSens);

    if (els.setSteerMode) {
      els.setSteerMode.addEventListener("change", (e) => {
        const m = e.target.value;
        applyMobileSteerMode(m);
        try { global.localStorage.setItem(STEER_MODE_KEY, steerMode); } catch (_) {}
      });
    }
    if (els.setWheelSens) {
      els.setWheelSens.addEventListener("input", (e) => {
        applyWheelSens(e.target.value);
        try { global.localStorage.setItem(WHEEL_SENS_KEY, wheelSens.toFixed(1)); } catch (_) {}
      });
    }

    if (wheelHornBtn) {
      wheelHornBtn.addEventListener("touchstart", (e) => { e.stopPropagation(); }, { passive: true });
      wheelHornBtn.addEventListener("mousedown", (e) => { e.stopPropagation(); });
    }

    if (wheelWrap) {
      const pointerAngle = (clientX, clientY) => {
        const r = wheelWrap.getBoundingClientRect();
        return Math.atan2(clientY - (r.top + r.height * 0.5), clientX - (r.left + r.width * 0.5));
      };
      const stepWheelAngle = (clientX, clientY) => {
        const cur = pointerAngle(clientX, clientY);
        let d = cur - wheelPrevRad;
        if (d > Math.PI) d -= Math.PI * 2;
        if (d < -Math.PI) d += Math.PI * 2;
        wheelPrevRad = cur;
        wheelDeg = Math.max(-180, Math.min(180, wheelDeg + (d * 180) / Math.PI));
        updateWheelOutput();
      };
      wheelWrap.addEventListener("touchstart", (e) => {
        if (e.target && e.target.closest("#mob-wheel-horn")) return;
        e.preventDefault();
        if (wheelTouchId !== null) return;
        const t = e.changedTouches[0];
        if (!t) return;
        wheelTouchId = t.identifier;
        wheelDragging = true;
        if (wheelReturnRaf) { cancelAnimationFrame(wheelReturnRaf); wheelReturnRaf = 0; }
        wheelPrevRad = pointerAngle(t.clientX, t.clientY);
      }, { passive: false });
      global.addEventListener("touchmove", (e) => {
        if (!wheelDragging || wheelTouchId === null) return;
        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          if (t.identifier === wheelTouchId) {
            e.preventDefault();
            stepWheelAngle(t.clientX, t.clientY);
            break;
          }
        }
      }, { passive: false });
      const endWheelTouch = (e) => {
        if (wheelTouchId === null) return;
        for (let i = 0; i < e.changedTouches.length; i++) {
          if (e.changedTouches[i].identifier === wheelTouchId) {
            wheelTouchId = null;
            wheelDragging = false;
            startSpringReturn();
            break;
          }
        }
      };
      global.addEventListener("touchend", endWheelTouch, { passive: true });
      global.addEventListener("touchcancel", endWheelTouch, { passive: true });

      let mouseDrag = false;
      wheelWrap.addEventListener("mousedown", (e) => {
        if (e.target && e.target.closest("#mob-wheel-horn")) return;
        e.preventDefault();
        mouseDrag = true;
        wheelDragging = true;
        if (wheelReturnRaf) { cancelAnimationFrame(wheelReturnRaf); wheelReturnRaf = 0; }
        wheelPrevRad = pointerAngle(e.clientX, e.clientY);
      });
      global.addEventListener("mousemove", (e) => {
        if (!mouseDrag) return;
        stepWheelAngle(e.clientX, e.clientY);
      });
      global.addEventListener("mouseup", () => {
        if (!mouseDrag) return;
        mouseDrag = false;
        wheelDragging = false;
        startSpringReturn();
      });
    }

    const mobEls = {
      fuelVal: document.getElementById("mob-fuel-val"),
      rangeVal: document.getElementById("mob-range-val"),
      condVal: document.getElementById("mob-cond-val"),
      vehName: document.getElementById("mob-veh-name"),
      driveMode: document.getElementById("mob-drive-mode"),
      driveModeLbl: document.getElementById("mob-drive-mode-lbl"),
      engine: document.getElementById("mob-engine"),
      actTcs: document.getElementById("mob-act-tcs"),
      actTcsSt: document.getElementById("mob-act-tcs-st"),
      actAbs: document.getElementById("mob-act-abs"),
      actAbsSt: document.getElementById("mob-act-abs-st"),
      act4wd: document.getElementById("mob-act-4wd"),
      act4wdSt: document.getElementById("mob-act-4wd-st"),
      actLights: document.getElementById("mob-act-lights"),
      actLightsSt: document.getElementById("mob-act-lights-st"),
      actCam: document.getElementById("mob-act-cam"),
      actCamSt: document.getElementById("mob-act-cam-st"),
      actEsp: document.getElementById("mob-act-esp"),
      actEspSt: document.getElementById("mob-act-esp-st"),
      actGearbox: document.getElementById("mob-act-gearbox"),
      actGearboxSt: document.getElementById("mob-act-gearbox-st"),
      roadRan: document.getElementById("mob-road-ran"),
      roadLeft: document.getElementById("mob-road-left"),
      roadToll: document.getElementById("mob-road-toll"),
      radioLive: document.getElementById("mob-radio-live"),
      radioLiveTxt: document.getElementById("mob-radio-live-txt"),
      radioName: document.getElementById("mob-radio-name"),
      radioPlay: document.getElementById("mob-radio-play"),
      cluster: document.getElementById("mob-cluster"),
      speed: document.getElementById("mob-speed"),
      rpmArc: document.getElementById("mob-rpm-arc"),
      gear: document.getElementById("mob-gear"),
      rpmVal: document.getElementById("mob-rpm-val"),
      torqueVal: document.getElementById("mob-torque-val"),
      barThr: document.getElementById("mob-bar-thr"),
      barBrk: document.getElementById("mob-bar-brk"),
    };
    let latestSimRef = null;

    const bindTap = (id, fn) => {
      const b = document.getElementById(id);
      if (!b) return;
      b.addEventListener("click", (e) => {
        e.preventDefault();
        b.blur();
        fn();
      });
    };
    bindTap("mob-gear-up", () => callbacks.onShiftUp());
    bindTap("mob-gear-down", () => callbacks.onShiftDown());
    bindTap("mob-tx-auto", () => callbacks.onGearboxMode("auto"));
    bindTap("mob-tx-manual", () => callbacks.onGearboxMode("manual"));
    bindTap("mob-paint-btn", openCustomiseModal);
    bindTap("mob-engine", () => callbacks.onToggleEngine());
    bindTap("mob-drive-mode", () => { if (callbacks.onCycleEcoSportMode) callbacks.onCycleEcoSportMode(); });
    bindTap("mob-act-tcs", () => callbacks.onToggleTcs());
    bindTap("mob-act-reset", () => callbacks.onRecover());
    bindTap("mob-act-4wd", () => {
      const cur = latestSimRef ? latestSimRef.drivetrain.transferMode : "4H";
      const next = cur === "2H" ? "4H" : "2H";
      callbacks.onTransferMode(next);
    });
    bindTap("mob-act-lights", () => callbacks.onCycleLights());
    bindTap("mob-act-cam", () => callbacks.onCycleCamera());
    bindTap("mob-act-esp", () => callbacks.onToggleEsc());
    bindTap("mob-act-gearbox", () => {
      const isMan = latestSimRef && latestSimRef.controls.gearboxMode === "manual";
      callbacks.onGearboxMode(isMan ? "auto" : "manual");
    });
    bindTap("mob-radio-prev", () => { if (callbacks.onRadioPrev) callbacks.onRadioPrev(); });
    bindTap("mob-radio-play", () => { if (callbacks.onRadioToggle) callbacks.onRadioToggle(); });
    bindTap("mob-radio-next", () => { if (callbacks.onRadioNext) callbacks.onRadioNext(); });
    bindTap("mob-radio-add", () => {
      const inp = document.getElementById("radio-file-input");
      if (inp) inp.click();
    });
    bindTap("mob-menu", () => {
      releaseAllTouchInputs();
      toggleIngameMenu(true);
    });

    els.setMobileOverlay.addEventListener("change", (e) => {
      const show = e.target.checked;
      els.mobileOverlay.classList.toggle("hidden", !show);
      if (!show) releaseAllTouchInputs();
    });

    // Graphics & Audio Settings
    const gfxFpsCap = document.getElementById("gfx-fps-cap");
    const gfxShadowDist = document.getElementById("gfx-shadow-dist");
    const gfxShadowDistVal = document.getElementById("gfx-shadow-dist-val");
    const gfxPost = document.getElementById("gfx-post");

    function updateSettingsPerfBadge(fpsVal) {
      if (!ApexSim.app || !ApexSim.app.getPerfInfo) return;
      const info = ApexSim.app.getPerfInfo();
      const f = fpsVal ? Math.max(1, Math.round(fpsVal)) : (info.fps || 0);
      const capLabel = info.fpsCap === "UNLIMITED" ? "MAX" : info.fpsCap;
      const dEl = document.getElementById("desk-perf-text");
      if (dEl) setText(dEl, `${f || "--"} FPS · ${info.profile} · ${capLabel} CAP`);
      const mEl = document.getElementById("mob-perf-pill");
      if (mEl) setText(mEl, `${f || "--"} FPS · ${info.profile.slice(0, 3)} · ${capLabel}`);
    }

    const markDeskCustom = (patch) => {
      if (els.gfxPreset) els.gfxPreset.value = "custom";
      callbacks.onGraphicsChange({ preset: "custom", ...patch });
      updateSettingsPerfBadge();
    };

    els.gfxPreset.addEventListener("change", (e) => {
      const p = e.target.value;
      const preset = ApexSim.Renderer.GRAPHICS_PRESETS[p];
      if (preset) {
        if (gfxFpsCap && preset.fpsCap !== undefined) gfxFpsCap.value = String(preset.fpsCap);
        els.gfxScale.value = preset.pixelRatioScale;
        els.gfxScaleVal.textContent = `${preset.pixelRatioScale.toFixed(2)}x`;
        els.gfxDist.value = preset.drawDist;
        els.gfxDistVal.textContent = `${preset.drawDist} m`;
        if (els.gfxShadows) els.gfxShadows.value = preset.shadowQuality;
        if (gfxShadowDist && preset.shadowDistance) {
          gfxShadowDist.value = String(preset.shadowDistance);
          if (gfxShadowDistVal) gfxShadowDistVal.textContent = `${preset.shadowDistance} m`;
        }
        if (els.gfxVeg) els.gfxVeg.value = preset.vegetationDensity;
        if (els.gfxDetail) els.gfxDetail.value = preset.envDetail;
        if (gfxPost) gfxPost.checked = preset.postProcessing !== false;
        if (els.gfxAA) els.gfxAA.checked = preset.antialias !== false;
      }
      callbacks.onGraphicsChange({
        preset: p,
        fpsCap: gfxFpsCap ? Number(gfxFpsCap.value) : undefined,
        renderScale: Number(els.gfxScale.value),
        shadowQuality: els.gfxShadows ? els.gfxShadows.value : undefined,
        shadowDistance: gfxShadowDist ? Number(gfxShadowDist.value) : undefined,
        drawDistance: Number(els.gfxDist.value),
        vegetationDensity: els.gfxVeg ? els.gfxVeg.value : undefined,
        envDetail: els.gfxDetail ? els.gfxDetail.value : undefined,
        postProcessing: gfxPost ? gfxPost.checked : undefined,
        antialias: els.gfxAA ? els.gfxAA.checked : undefined,
      });
      updateSettingsPerfBadge();
    });
    if (gfxFpsCap) {
      gfxFpsCap.addEventListener("change", (e) => markDeskCustom({ fpsCap: Number(e.target.value) }));
    }
    if (gfxShadowDist) {
      gfxShadowDist.addEventListener("input", (e) => {
        const v = Number(e.target.value);
        if (gfxShadowDistVal) gfxShadowDistVal.textContent = `${v} m`;
        markDeskCustom({ shadowDistance: v });
      });
    }
    if (gfxPost) {
      gfxPost.addEventListener("change", (e) => markDeskCustom({ postProcessing: !!e.target.checked }));
    }
    const gfxResPreset = document.getElementById("gfx-res-preset");
    if (gfxResPreset) {
      gfxResPreset.addEventListener("change", (e) => {
        const v = Number(e.target.value);
        if (els.gfxScale) {
          els.gfxScale.value = v;
          els.gfxScaleVal.textContent = `${v.toFixed(2)}x`;
        }
        callbacks.onGraphicsChange({ renderScale: v });
      });
    }
    els.gfxScale.addEventListener("input", (e) => {
      const v = Number(e.target.value);
      els.gfxScaleVal.textContent = `${v.toFixed(2)}x`;
      callbacks.onGraphicsChange({ renderScale: v });
    });
    if (els.gfxShadows) {
      els.gfxShadows.addEventListener("change", (e) => callbacks.onGraphicsChange({ shadowQuality: e.target.value }));
    }
    els.gfxDist.addEventListener("input", (e) => {
      const v = Number(e.target.value);
      els.gfxDistVal.textContent = `${v} m`;
      callbacks.onGraphicsChange({ drawDistance: v });
    });
    if (els.gfxVeg) {
      els.gfxVeg.addEventListener("change", (e) => callbacks.onGraphicsChange({ vegetationDensity: e.target.value }));
    }
    const setTrafficDensity = document.getElementById("set-traffic-density");
    if (setTrafficDensity) {
      let savedDens = "low";
      try { savedDens = global.localStorage.getItem("bharatdrive_traffic_density_v1") || "low"; } catch (_) {}
      if (savedDens === "medium") savedDens = "normal";
      if (!savedDens || savedDens === "off" || savedDens === "none" || savedDens === "0") {
        savedDens = "low";
        try { global.localStorage.setItem("bharatdrive_traffic_density_v1", "low"); } catch (_) {}
      }
      setTrafficDensity.value = savedDens;
      if (callbacks.onTrafficDensityChange) callbacks.onTrafficDensityChange(savedDens);
      setTrafficDensity.addEventListener("change", (e) => {
        let val = e.target.value;
        if (!val || val === "off" || val === "none" || val === "0") val = "low";
        setTrafficDensity.value = val;
        try { global.localStorage.setItem("bharatdrive_traffic_density_v1", val); } catch (_) {}
        if (callbacks.onTrafficDensityChange) callbacks.onTrafficDensityChange(val);
      });
    }
    if (els.gfxDetail) {
      els.gfxDetail.addEventListener("change", (e) => callbacks.onGraphicsChange({ envDetail: e.target.value }));
    }
    if (els.gfxAA) {
      els.gfxAA.addEventListener("change", (e) => callbacks.onGraphicsChange({ antialias: e.target.checked }));
    }
    if (els.setPerfMon && els.perfMonitor) {
      els.setPerfMon.addEventListener("change", (e) => {
        const show = e.target.checked;
        els.perfMonitor.classList.toggle("hidden", !show);
        if (callbacks.onTogglePerfMonitor) callbacks.onTogglePerfMonitor(show);
      });
    }
    els.setAudio.addEventListener("change", (e) => callbacks.onSetAudio(e.target.checked));
    els.setKbFilter.addEventListener("change", (e) => callbacks.onSetKbFilter(e.target.checked));
    els.btnResetKeys.addEventListener("click", () => callbacks.onResetKeys());

    // Background Music Settings Sync (Desktop + Mobile)
    const setBgmEn = document.getElementById("set-bgm-enabled");
    const setBgmVol = document.getElementById("set-bgm-vol");
    const setBgmVolVal = document.getElementById("set-bgm-vol-val");
    const mobBgmEn = document.getElementById("mob-bgm-enabled");
    const mobBgmVol = document.getElementById("mob-bgm-vol");
    const mobBgmVolVal = document.getElementById("mob-bgm-vol-val");

    function syncBgmSettingsUI() {
      if (!ApexSim.BGM) return;
      const st = ApexSim.BGM.getState();
      const pct = Math.round((st.volume ?? 0.5) * 100);
      if (setBgmEn) setBgmEn.checked = !!st.enabled;
      if (mobBgmEn) mobBgmEn.checked = !!st.enabled;
      if (setBgmVol) setBgmVol.value = String(pct);
      if (mobBgmVol) mobBgmVol.value = String(pct);
      if (setBgmVolVal) setBgmVolVal.textContent = `${pct}%`;
      if (mobBgmVolVal) mobBgmVolVal.textContent = `${pct}%`;
    }
    if (setBgmEn) {
      setBgmEn.addEventListener("change", (e) => {
        if (ApexSim.BGM) ApexSim.BGM.setEnabled(e.target.checked);
        syncBgmSettingsUI();
      });
    }
    if (mobBgmEn) {
      mobBgmEn.addEventListener("change", (e) => {
        if (ApexSim.BGM) ApexSim.BGM.setEnabled(e.target.checked);
        syncBgmSettingsUI();
      });
    }
    if (setBgmVol) {
      setBgmVol.addEventListener("input", (e) => {
        const pct = Math.max(0, Math.min(100, Number(e.target.value) || 0));
        if (ApexSim.BGM) ApexSim.BGM.setVolume(pct / 100);
        syncBgmSettingsUI();
      });
    }
    if (mobBgmVol) {
      mobBgmVol.addEventListener("input", (e) => {
        const pct = Math.max(0, Math.min(100, Number(e.target.value) || 0));
        if (ApexSim.BGM) ApexSim.BGM.setVolume(pct / 100);
        syncBgmSettingsUI();
      });
    }
    syncBgmSettingsUI();

    // Mobile-Only Redesigned Settings UI Wiring
    const TRAFFIC_LEVELS = ["off", "low", "normal", "high", "very_high"];
    const TRAFFIC_LABELS = {
      off: "Off · 0",
      low: "Low · 14",
      normal: "Normal · 26",
      high: "High · 42",
      very_high: "Very High · 64",
    };

    function setMobCustomState(isCustom, activePreset) {
      const badge = document.getElementById("mob-gfx-custom-badge");
      if (badge) badge.classList.toggle("hidden", !isCustom);
      document.querySelectorAll(".mob-preset-card[data-mob-preset]").forEach((card) => {
        card.classList.toggle("active", !isCustom && card.dataset.mobPreset === activePreset);
      });
    }

    function setMobSegActive(segName, val) {
      const wrap = document.querySelector(`.mob-seg-ctrl[data-mob-seg="${segName}"]`);
      if (!wrap) return;
      wrap.querySelectorAll(".mob-seg-btn").forEach((b) => {
        b.classList.toggle("active", b.dataset.val === val);
      });
    }

    function syncMobileSettingsUI() {
      // Control layout & sensitivity
      document.querySelectorAll(".mob-layout-card[data-mob-steer]").forEach((c) => {
        c.classList.toggle("active", c.dataset.mobSteer === steerMode);
      });
      const mobSens = document.getElementById("mob-wheel-sens");
      const mobSensVal = document.getElementById("mob-wheel-sens-val");
      if (mobSens) mobSens.value = wheelSens.toFixed(1);
      if (mobSensVal) mobSensVal.textContent = `${wheelSens.toFixed(1)}x`;

      // Seat height
      syncSeatControls();

      // Audio volumes
      syncBgmSettingsUI();
      if (callbacks.onGetAudioVolumes) {
        const vols = callbacks.onGetAudioVolumes();
        const syncVol = (id, v) => {
          const sl = document.getElementById(id);
          const lb = document.getElementById(`${id}-val`);
          const pct = Math.round(Math.max(0, Math.min(1, Number(v ?? 1))) * 100);
          if (sl) sl.value = String(pct);
          if (lb) lb.textContent = `${pct}%`;
        };
        syncVol("mob-vol-engine", vols.engine);
        syncVol("mob-vol-sfx", vols.sfx);
        syncVol("mob-vol-radio", vols.radio);
        syncVol("mob-vol-master", vols.master);
      }

      // Graphics
      const curPreset = els.gfxPreset ? els.gfxPreset.value : "medium";
      const pr = ApexSim.Renderer && ApexSim.Renderer.GRAPHICS_PRESETS ? ApexSim.Renderer.GRAPHICS_PRESETS[curPreset] : null;
      const curScale = els.gfxScale ? Number(els.gfxScale.value) : 1.0;
      const curDist = els.gfxDist ? Number(els.gfxDist.value) : 1200;
      const curVeg = els.gfxVeg ? els.gfxVeg.value : "medium";
      const curDetail = els.gfxDetail ? els.gfxDetail.value : "medium";
      const curAA = els.gfxAA ? !!els.gfxAA.checked : true;

      const mobScale = document.getElementById("mob-gfx-scale");
      const mobScaleVal = document.getElementById("mob-gfx-scale-val");
      if (mobScale) mobScale.value = curScale.toFixed(2);
      if (mobScaleVal) mobScaleVal.textContent = `${curScale.toFixed(2)}x`;

      const mobDist = document.getElementById("mob-gfx-dist");
      const mobDistVal = document.getElementById("mob-gfx-dist-val");
      if (mobDist) mobDist.value = String(curDist);
      if (mobDistVal) mobDistVal.textContent = `${curDist} m`;

      setMobSegActive("detail", curDetail);
      setMobSegActive("veg", curVeg);

      const mobAA = document.getElementById("mob-gfx-aa");
      if (mobAA) mobAA.checked = curAA;

      const mobFps = document.getElementById("mob-gfx-fps");
      if (mobFps && gfxFpsCap) mobFps.value = gfxFpsCap.value;

      const mobPost = document.getElementById("mob-gfx-post");
      if (mobPost && gfxPost) mobPost.checked = !!gfxPost.checked;

      const isCustom = curPreset === "custom" || !pr ||
        (gfxFpsCap && Number(gfxFpsCap.value) !== pr.fpsCap) ||
        (gfxPost && !!gfxPost.checked !== (pr.postProcessing !== false)) ||
        Math.abs(curScale - pr.pixelRatioScale) > 0.02 ||
        Math.abs(curDist - pr.drawDist) > 10 ||
        curVeg !== pr.vegetationDensity ||
        curDetail !== pr.envDetail ||
        curAA !== (pr.antialias !== false);
      setMobCustomState(isCustom, curPreset);
      updateSettingsPerfBadge();

      // Traffic density
      const tdSel = document.getElementById("set-traffic-density");
      const tdVal = tdSel ? tdSel.value : "low";
      const tdIdx = Math.max(0, TRAFFIC_LEVELS.indexOf(tdVal));
      const mobTd = document.getElementById("mob-traffic-density");
      const mobTdVal = document.getElementById("mob-traffic-val");
      if (mobTd) mobTd.value = String(tdIdx);
      if (mobTdVal) mobTdVal.textContent = TRAFFIC_LABELS[TRAFFIC_LEVELS[tdIdx]] || "Low · 14";
    }

    // Section switcher (CONTROLS / GRAPHICS)
    document.querySelectorAll(".mob-set-nav-btn[data-mob-sec]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sec = btn.dataset.mobSec;
        document.querySelectorAll(".mob-set-nav-btn[data-mob-sec]").forEach((b) => {
          const on = b.dataset.mobSec === sec;
          b.classList.toggle("active", on);
          b.setAttribute("aria-selected", on ? "true" : "false");
        });
        document.querySelectorAll(".mob-set-section").forEach((s) => {
          s.classList.toggle("active", s.id === `mob-sec-${sec}`);
        });
      });
    });

    // Control layout cards
    document.querySelectorAll(".mob-layout-card[data-mob-steer]").forEach((card) => {
      card.addEventListener("click", () => {
        const mode = card.dataset.mobSteer;
        applyMobileSteerMode(mode);
        try { global.localStorage.setItem(STEER_MODE_KEY, steerMode); } catch (_) {}
      });
    });

    // Steering sensitivity
    const mobWheelSens = document.getElementById("mob-wheel-sens");
    if (mobWheelSens) {
      mobWheelSens.addEventListener("input", (e) => {
        applyWheelSens(e.target.value);
        try { global.localStorage.setItem(WHEEL_SENS_KEY, wheelSens.toFixed(1)); } catch (_) {}
      });
    }

    // TPP Speedometer / Centre Console visibility toggle
    const TPP_SPEEDO_KEY = "bharat_tpp_speedo_v1";
    const mobTppOn = document.getElementById("mob-tpp-speedo-on");
    const mobTppOff = document.getElementById("mob-tpp-speedo-off");
    const deskTppSel = document.getElementById("set-tpp-speedo");
    const applyTppSpeedoPref = (val) => {
      const show = val !== "off";
      if (document.body) {
        document.body.classList.toggle("hide-tpp-speedo", !show);
      }
      if (mobTppOn) mobTppOn.classList.toggle("active", show);
      if (mobTppOff) mobTppOff.classList.toggle("active", !show);
      if (deskTppSel) deskTppSel.value = show ? "on" : "off";
      try { global.localStorage.setItem(TPP_SPEEDO_KEY, show ? "on" : "off"); } catch (_) {}
    };
    let savedTppSpeedo = "on";
    try {
      const raw = global.localStorage.getItem(TPP_SPEEDO_KEY);
      if (raw === "off" || raw === "on") savedTppSpeedo = raw;
    } catch (_) {}
    applyTppSpeedoPref(savedTppSpeedo);
    if (mobTppOn) mobTppOn.addEventListener("click", () => applyTppSpeedoPref("on"));
    if (mobTppOff) mobTppOff.addEventListener("click", () => applyTppSpeedoPref("off"));
    if (deskTppSel) deskTppSel.addEventListener("change", (e) => applyTppSpeedoPref(e.target.value));

    // Live Driver Seat Height
    const mobSeatHeight = document.getElementById("mob-seat-height");
    const mobSeatReset = document.getElementById("mob-seat-reset");
    if (mobSeatHeight) {
      const startSeatPreview = () => {
        if (els.mainMenu) els.mainMenu.classList.add("is-adjusting-seat");
        if (callbacks.onEnsureCockpitView) callbacks.onEnsureCockpitView();
      };
      const endSeatPreview = () => {
        if (els.mainMenu) els.mainMenu.classList.remove("is-adjusting-seat");
      };
      mobSeatHeight.addEventListener("pointerdown", (e) => {
        if (e.pointerType !== "touch") startSeatPreview();
      });
      mobSeatHeight.addEventListener("input", (e) => {
        startSeatPreview();
        if (callbacks.onSetSeatPrefs) callbacks.onSetSeatPrefs({ heightCm: Number(e.target.value) });
        if (callbacks.onSaveSeatPrefs) callbacks.onSaveSeatPrefs();
        syncSeatControls("Saved");
      });
      mobSeatHeight.addEventListener("pointerup", endSeatPreview);
      mobSeatHeight.addEventListener("pointercancel", endSeatPreview);
      mobSeatHeight.addEventListener("touchend", endSeatPreview);
      mobSeatHeight.addEventListener("change", endSeatPreview);
    }
    if (mobSeatReset) {
      mobSeatReset.addEventListener("click", () => {
        if (callbacks.onResetSeatPrefs) callbacks.onResetSeatPrefs();
        syncSeatControls("Reset");
      });
    }

    // Audio Volume sliders
    [
      ["mob-vol-engine", "engine"],
      ["mob-vol-sfx", "sfx"],
      ["mob-vol-radio", "radio"],
      ["mob-vol-master", "master"],
    ].forEach(([elId, key]) => {
      const sl = document.getElementById(elId);
      const lb = document.getElementById(`${elId}-val`);
      if (!sl) return;
      sl.addEventListener("input", (e) => {
        const pct = Math.max(0, Math.min(100, Number(e.target.value) || 0));
        if (lb) lb.textContent = `${Math.round(pct)}%`;
        if (callbacks.onSetAudioVolumes) callbacks.onSetAudioVolumes({ [key]: pct / 100 });
      });
    });

    // Graphics Presets (LOW / MEDIUM / HIGH)
    document.querySelectorAll(".mob-preset-card[data-mob-preset]").forEach((card) => {
      card.addEventListener("click", () => {
        const p = card.dataset.mobPreset;
        if (els.gfxPreset) {
          els.gfxPreset.value = p;
          els.gfxPreset.dispatchEvent(new Event("change"));
        }
        syncMobileSettingsUI();
      });
    });

    // Manual Graphics Controls (update preset indicator to CUSTOM)
    const applyMobGfxManual = (patch) => {
      if (els.gfxPreset) els.gfxPreset.value = "custom";
      callbacks.onGraphicsChange({ preset: "custom", ...patch });
      setMobCustomState(true, null);
      updateSettingsPerfBadge();
    };
    const mobGfxFps = document.getElementById("mob-gfx-fps");
    if (mobGfxFps) {
      mobGfxFps.addEventListener("change", (e) => {
        if (gfxFpsCap) gfxFpsCap.value = e.target.value;
        applyMobGfxManual({ fpsCap: Number(e.target.value) });
      });
    }
    const mobGfxPost = document.getElementById("mob-gfx-post");
    if (mobGfxPost) {
      mobGfxPost.addEventListener("change", (e) => {
        const checked = !!e.target.checked;
        if (gfxPost) gfxPost.checked = checked;
        applyMobGfxManual({ postProcessing: checked });
      });
    }
    const mobGfxScale = document.getElementById("mob-gfx-scale");
    const mobGfxScaleVal = document.getElementById("mob-gfx-scale-val");
    if (mobGfxScale) {
      mobGfxScale.addEventListener("input", (e) => {
        const v = Number(e.target.value);
        if (mobGfxScaleVal) mobGfxScaleVal.textContent = `${v.toFixed(2)}x`;
        if (els.gfxScale) els.gfxScale.value = v;
        if (els.gfxScaleVal) els.gfxScaleVal.textContent = `${v.toFixed(2)}x`;
        applyMobGfxManual({ renderScale: v });
      });
    }
    const mobGfxDist = document.getElementById("mob-gfx-dist");
    const mobGfxDistVal = document.getElementById("mob-gfx-dist-val");
    if (mobGfxDist) {
      mobGfxDist.addEventListener("input", (e) => {
        const v = Number(e.target.value);
        if (mobGfxDistVal) mobGfxDistVal.textContent = `${v} m`;
        if (els.gfxDist) els.gfxDist.value = v;
        if (els.gfxDistVal) els.gfxDistVal.textContent = `${v} m`;
        applyMobGfxManual({ drawDistance: v });
      });
    }
    document.querySelectorAll('.mob-seg-ctrl[data-mob-seg="detail"] .mob-seg-btn').forEach((btn) => {
      btn.addEventListener("click", () => {
        const val = btn.dataset.val;
        setMobSegActive("detail", val);
        if (els.gfxDetail) els.gfxDetail.value = val;
        applyMobGfxManual({ envDetail: val });
      });
    });
    document.querySelectorAll('.mob-seg-ctrl[data-mob-seg="veg"] .mob-seg-btn').forEach((btn) => {
      btn.addEventListener("click", () => {
        const val = btn.dataset.val;
        setMobSegActive("veg", val);
        if (els.gfxVeg) els.gfxVeg.value = val;
        applyMobGfxManual({ vegetationDensity: val });
      });
    });
    const mobGfxAA = document.getElementById("mob-gfx-aa");
    if (mobGfxAA) {
      mobGfxAA.addEventListener("change", (e) => {
        const checked = !!e.target.checked;
        if (els.gfxAA) els.gfxAA.checked = checked;
        applyMobGfxManual({ antialias: checked });
      });
    }

    // Traffic Density slider (0..4)
    const mobTraffic = document.getElementById("mob-traffic-density");
    const mobTrafficVal = document.getElementById("mob-traffic-val");
    if (mobTraffic) {
      const onMobTraffic = (e) => {
        const idx = Math.max(1, Math.min(4, Math.round(Number(e.target.value) || 1)));
        const val = TRAFFIC_LEVELS[idx] || "low";
        if (mobTrafficVal) mobTrafficVal.textContent = TRAFFIC_LABELS[val];
        const tdSel = document.getElementById("set-traffic-density");
        if (tdSel) tdSel.value = val;
        try { global.localStorage.setItem("bharatdrive_traffic_density_v1", val); } catch (_) {}
        if (callbacks.onTrafficDensityChange) callbacks.onTrafficDensityChange(val);
      };
      mobTraffic.addEventListener("input", onMobTraffic);
      mobTraffic.addEventListener("change", onMobTraffic);
    }

    // Reset Graphics Defaults
    const mobGfxReset = document.getElementById("mob-gfx-reset");
    if (mobGfxReset) {
      mobGfxReset.addEventListener("click", () => {
        if (els.gfxPreset) {
          els.gfxPreset.value = "medium";
          els.gfxPreset.dispatchEvent(new Event("change"));
        }
        const tdSel = document.getElementById("set-traffic-density");
        if (tdSel) tdSel.value = "low";
        try { global.localStorage.setItem("bharatdrive_traffic_density_v1", "low"); } catch (_) {}
        if (callbacks.onTrafficDensityChange) callbacks.onTrafficDensityChange("low");
        syncMobileSettingsUI();
      });
    }

    syncMobileSettingsUI();

    // Separate vertical touch scrolling from deliberate horizontal slider dragging (white thumb only)
    document.querySelectorAll("#mobile-settings-ui .mob-range").forEach((sl) => {
      const getThumbX = () => {
        const rect = sl.getBoundingClientRect();
        const min = Number(sl.min || 0);
        const max = Number(sl.max || 100);
        const ratio = max > min ? Math.max(0, Math.min(1, (Number(sl.value) - min) / (max - min))) : 0;
        const thumbR = 9;
        return rect.left + thumbR + ratio * Math.max(1, rect.width - thumbR * 2);
      };

      sl.addEventListener("input", (e) => {
        if (sl._mobTouchActive && sl._mobLock !== "drag") {
          e.stopImmediatePropagation();
          if (sl._mobStartVal !== undefined) sl.value = sl._mobStartVal;
        }
      }, true);

      sl.addEventListener("pointerdown", (e) => {
        if (e.pointerType === "touch") return;
        if (Math.abs(e.clientX - getThumbX()) > 16) {
          e.preventDefault();
        }
      });

      sl.addEventListener("touchstart", (e) => {
        if (!e.touches || !e.touches.length) return;
        const t = e.touches[0];
        const nearThumb = Math.abs(t.clientX - getThumbX()) <= 22;
        sl._mobTouchActive = true;
        sl._mobTouchId = t.identifier;
        sl._mobStartX = t.clientX;
        sl._mobStartY = t.clientY;
        sl._mobStartVal = sl.value;
        sl._mobFromThumb = nearThumb;
        sl._mobLock = nearThumb ? null : "scroll";
      }, { passive: true });

      const findTouch = (list) => {
        if (!list) return null;
        for (let i = 0; i < list.length; i++) {
          if (list[i].identifier === sl._mobTouchId) return list[i];
        }
        return list[0] || null;
      };

      sl.addEventListener("touchmove", (e) => {
        if (!sl._mobTouchActive || sl._mobLock === "scroll") return;
        const t = findTouch(e.touches);
        if (!t) return;
        const dx = Math.abs(t.clientX - sl._mobStartX);
        const dy = Math.abs(t.clientY - sl._mobStartY);

        if (sl._mobLock === null) {
          if (dy > 6 && dy >= dx) {
            sl._mobLock = "scroll";
            sl.value = sl._mobStartVal;
            return;
          }
          if (dx > 7 && dx > dy * 1.2) {
            sl._mobLock = "drag";
          } else {
            return;
          }
        }

        if (sl._mobLock === "drag") {
          if (e.cancelable) e.preventDefault();
          e.stopPropagation();
          const rect = sl.getBoundingClientRect();
          if (rect.width > 0) {
            const min = Number(sl.min || 0);
            const max = Number(sl.max || 100);
            const step = Number(sl.step || 1);
            const ratio = Math.max(0, Math.min(1, (t.clientX - rect.left) / rect.width));
            const raw = min + ratio * (max - min);
            const snapped = Math.max(min, Math.min(max, Math.round((raw - min) / step) * step + min));
            const decimals = (String(step).split(".")[1] || "").length;
            const nextStr = snapped.toFixed(decimals);
            if (sl.value !== nextStr) {
              sl.value = nextStr;
              sl.dispatchEvent(new Event("input", { bubbles: true }));
            }
          }
        }
      }, { passive: false });

      const finishTouch = () => {
        if (!sl._mobTouchActive) return;
        const wasDrag = sl._mobLock === "drag";
        if (!wasDrag && sl._mobStartVal !== undefined) {
          sl.value = sl._mobStartVal;
        }
        sl._mobTouchActive = false;
        sl._mobLock = null;
        if (wasDrag) {
          sl.dispatchEvent(new Event("change", { bubbles: true }));
        }
      };
      sl.addEventListener("touchend", finishTouch, { passive: true });
      sl.addEventListener("touchcancel", finishTouch, { passive: true });
    });

    // Radio Widget controls
    if (els.radioPrev) {
      els.radioPrev.addEventListener("click", () => {
        els.radioPrev.blur();
        if (callbacks.onRadioPrev) callbacks.onRadioPrev();
      });
    }
    if (els.radioPlay) {
      els.radioPlay.addEventListener("click", () => {
        els.radioPlay.blur();
        if (callbacks.onRadioToggle) callbacks.onRadioToggle();
      });
    }
    if (els.radioNext) {
      els.radioNext.addEventListener("click", () => {
        els.radioNext.blur();
        if (callbacks.onRadioNext) callbacks.onRadioNext();
      });
    }
    if (els.radioSelect) {
      els.radioSelect.addEventListener("change", (e) => {
        const val = e.target.value;
        els.radioSelect.blur();
        if (callbacks.onRadioSelect) callbacks.onRadioSelect(val);
      });
    }
    const radioAddBtn = document.getElementById("radio-add-song");
    const radioFileInput = document.getElementById("radio-file-input");
    if (radioAddBtn && radioFileInput) {
      radioAddBtn.addEventListener("click", () => {
        radioAddBtn.blur();
        radioFileInput.click();
      });
    }
    if (radioFileInput) {
      radioFileInput.addEventListener("change", (e) => {
        const files = e.target.files;
        if (files && files.length > 0 && callbacks.onRadioAddFiles) {
          callbacks.onRadioAddFiles(files);
        }
        radioFileInput.value = "";
      });
    }
    if (els.radioMute) {
      els.radioMute.addEventListener("click", () => {
        els.radioMute.blur();
        if (callbacks.onRadioMute) callbacks.onRadioMute();
      });
    }
    if (els.radioVolume) {
      els.radioVolume.addEventListener("input", (e) => {
        const vol = Number(e.target.value) / 100;
        if (callbacks.onRadioVolume) callbacks.onRadioVolume(vol);
      });
    }

    function updateRadio(state) {
      if (!state || !els.radioWidget) return;
      if (els.radioSelect && els.radioSelect.options.length !== state.stations.length) {
        els.radioSelect.innerHTML = "";
        for (const st of state.stations) {
          const opt = document.createElement("option");
          opt.value = st.id;
          opt.textContent = `${st.name} (${st.genre})`;
          els.radioSelect.appendChild(opt);
        }
      }
      if (els.radioSelect && els.radioSelect.value !== state.station.id) {
        els.radioSelect.value = state.station.id;
      }
      if (els.radioStationName) {
        els.radioStationName.textContent = state.station.name;
        els.radioStationName.title = state.errorMessage
          ? `${state.station.name} (${state.station.genre}) — ${state.errorMessage}`
          : `${state.station.name} — ${state.station.genre}`;
      }
      if (els.radioLiveBadge) {
        els.radioLiveBadge.className = `radio-status ${state.status}`;
        els.radioLiveBadge.title = state.errorMessage || state.statusText;
      }
      if (els.radioStatusText) {
        els.radioStatusText.textContent = state.statusText;
      }
      const active = state.wantPlaying || state.status === "live" || state.status === "buffering";
      const eqPlaying = state.status === "live" && !state.muted;
      const pcEq = document.getElementById("radio-eq");
      if (pcEq) pcEq.classList.toggle("is-playing", eqPlaying);
      const mobEq = document.getElementById("mob-radio-eq");
      if (mobEq) mobEq.classList.toggle("is-playing", eqPlaying);
      if (els.radioPlay) {
        els.radioPlay.classList.toggle("active", active);
        els.radioPlay.title = active ? "Pause radio" : "Play radio";
      }
      if (els.radioPlayIco) {
        els.radioPlayIco.innerHTML = active
          ? '<rect x="6" y="5" width="4" height="14"/><rect x="14" y="5" width="4" height="14"/>'
          : '<polygon points="6 4 20 12 6 20 6 4"/>';
      }
      if (els.radioVolume && document.activeElement !== els.radioVolume) {
        els.radioVolume.value = String(Math.round(state.volume * 100));
      }
      if (els.radioMute) {
        const isMuted = state.muted || state.volume === 0;
        els.radioMute.classList.toggle("muted", isMuted);
        els.radioMute.title = isMuted ? "Unmute radio" : "Mute radio";
        if (els.radioVolIco) {
          els.radioVolIco.innerHTML = isMuted
            ? '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/>'
            : '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/>';
        }
      }
      // Sync compact mobile radio strip
      if (mobEls.radioName) mobEls.radioName.textContent = state.station.name;
      if (mobEls.radioLive) mobEls.radioLive.className = `mob-radio-live ${state.status}`;
      if (mobEls.radioLiveTxt) mobEls.radioLiveTxt.textContent = state.status === "live" ? "LIVE" : state.status === "buffering" ? "WAIT" : "OFF";
      if (mobEls.radioPlay) {
        mobEls.radioPlay.classList.toggle("active", active);
        mobEls.radioPlay.textContent = active ? "⏸" : "▶";
      }
    }

    // Journey HUD & Toll Modal controls
    function renderTollModal(sim) {
      if (!sim || !sim.toll || !els.tollModal) return;
      const t = sim.toll;
      const catInfo = t.rates[t.vehicleCategory] || t.rates.car_suv;
      if (els.tmVehCat) els.tmVehCat.textContent = `${catInfo.label} (${sim.spec.shortName})`;
      if (els.tmWalletVal) els.tmWalletVal.textContent = `₹${t.walletInr}`;

      if (els.tmRatesTable) {
        els.tmRatesTable.innerHTML = `<div class="tm-hdr">VEHICLE CATEGORY</div><div class="tm-hdr">PLAZA 1 (KM 18)</div><div class="tm-hdr">PLAZA 2 (KM 38)</div>`;
        for (const [catKey, r] of Object.entries(t.rates)) {
          const nmEl = document.createElement("div");
          nmEl.textContent = r.label + (catKey === t.vehicleCategory ? " ★" : "");
          if (catKey === t.vehicleCategory) nmEl.style.color = "#4ade80";
          const in1 = document.createElement("input");
          in1.type = "number"; in1.min = "0"; in1.max = "2000"; in1.step = "5"; in1.value = r.plaza_1;
          in1.addEventListener("change", () => callbacks.onSetTollRate(catKey, "plaza_1", in1.value));
          const in2 = document.createElement("input");
          in2.type = "number"; in2.min = "0"; in2.max = "2000"; in2.step = "5"; in2.value = r.plaza_2;
          in2.addEventListener("change", () => callbacks.onSetTollRate(catKey, "plaza_2", in2.value));
          els.tmRatesTable.appendChild(nmEl);
          els.tmRatesTable.appendChild(in1);
          els.tmRatesTable.appendChild(in2);
        }
      }

      if (els.tmReceiptsList) {
        if (!t.receipts.length) {
          els.tmReceiptsList.innerHTML = `<div class="tm-empty">No toll crossings recorded yet. Drive through Km 18 or Km 38 Plaza.</div>`;
        } else {
          els.tmReceiptsList.innerHTML = t.receipts.slice(0, 10).map((rc) =>
            `<div class="tm-rec-item"><strong>${rc.id}</strong> · ${rc.plazaName} [${rc.laneLabel}] · ${rc.mode} <strong>-₹${rc.feeInr}</strong> · Bal ₹${rc.balanceAfter} (ODO ${rc.odometerKm} km)</div>`
          ).join("");
        }
      }
    }

    function toggleTollModal(force) {
      if (!els.tollModal) return;
      const open = force !== undefined ? force : els.tollModal.classList.contains("hidden");
      els.tollModal.classList.toggle("hidden", !open);
      if (open && activeSimRef) renderTollModal(activeSimRef);
    }

    if (els.btnTollMode) els.btnTollMode.addEventListener("click", () => callbacks.onToggleTollMode());
    if (els.btnTollModal) els.btnTollModal.addEventListener("click", () => toggleTollModal());
    if (els.btnCloseToll) els.btnCloseToll.addEventListener("click", () => toggleTollModal(false));
    if (els.btnPayCash) els.btnPayCash.addEventListener("click", () => callbacks.onPayManualToll());
    if (els.btnTopupQuick) els.btnTopupQuick.addEventListener("click", () => callbacks.onTopUpWallet(500));
    if (els.btnRefuelQuick) els.btnRefuelQuick.addEventListener("click", () => callbacks.onRefuel());
    if (els.btnTmTopup500) els.btnTmTopup500.addEventListener("click", () => { callbacks.onTopUpWallet(500); renderTollModal(activeSimRef); });
    if (els.btnTmTopup1000) els.btnTmTopup1000.addEventListener("click", () => { callbacks.onTopUpWallet(1000); renderTollModal(activeSimRef); });

    // Workshop Actions
    els.btnSetupClose.addEventListener("click", () => toggleSetupDrawer(false));
    els.btnSetupReset.addEventListener("click", () => callbacks.onResetSetup());
    els.btnWsApply.addEventListener("click", () => {
      if (activeSimRef) callbacks.onSetupChange(activeSimRef.setup);
    });
    els.btnWsResetTab.addEventListener("click", () => {
      if (!activeSimRef) return;
      const tab = ApexSim.Workshop.WORKSHOP_TABS.find((t) => t.id === activeWorkshopTab);
      const stock = ApexSim.Physics.extractSetupFromSpec(activeSimRef.baseSpec || activeSimRef.spec);
      const patch = { presetId: "custom" };
      if (tab) {
        for (const f of tab.fields) patch[f.key] = stock[f.key];
      }
      callbacks.onSetupChange(patch);
      buildSetupControls(activeSimRef);
    });
    els.btnWsSave.addEventListener("click", () => {
      if (!activeSimRef) return;
      const count = Object.keys(ApexSim.Workshop.loadSavedConfigs()).length + 1;
      const defaultName = `Build ${count} (${activeSimRef.setup.presetId || "custom"})`;
      let name = defaultName;
      if (typeof global.prompt === "function" && !global.navigator.webdriver) {
        const entered = global.prompt("Save configuration name:", defaultName);
        if (!entered) return;
        name = entered;
      }
      ApexSim.Workshop.saveConfig(name, activeSimRef.setup);
      refreshSavedSelect(name);
    });
    els.btnWsDelete.addEventListener("click", () => {
      const sel = els.wsSavedSelect.value;
      if (!sel) return;
      ApexSim.Workshop.deleteConfig(sel);
      refreshSavedSelect();
    });
    els.wsSavedSelect.addEventListener("change", (e) => {
      const name = e.target.value;
      if (!name || !activeSimRef) return;
      const all = ApexSim.Workshop.loadSavedConfigs();
      if (all[name]) {
        callbacks.onSetupChange({ ...all[name], presetId: "custom" });
        buildSetupControls(activeSimRef);
      }
    });

    function refreshSavedSelect(selectedName) {
      const all = ApexSim.Workshop.loadSavedConfigs();
      const names = Object.keys(all);
      els.wsSavedSelect.innerHTML = `<option value="">Saved Builds (${names.length})</option>`;
      for (const n of names) {
        const o = document.createElement("option");
        o.value = n;
        o.textContent = n;
        if (n === selectedName) o.selected = true;
        els.wsSavedSelect.appendChild(o);
      }
    }

    // Full Map click-to-teleport
    els.fullMapCanvas.addEventListener("click", (e) => {
      const rect = els.fullMapCanvas.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width;
      const ny = (e.clientY - rect.top) / rect.height;
      const B = ApexSim.Track.WORLD_BOUNDS;
      const isoX = M.lerp(B.minX, B.maxX, nx);
      const isoY = M.lerp(B.maxY, B.minY, ny);
      let bestZone = null;
      let bestD = 120;
      for (const z of Object.values(ApexSim.Track.SPAWN_ZONES)) {
        if (z.id !== "house" && z.id !== "madhwa_temple" && z.id !== "madhwa_village") continue;
        const d = Math.hypot(isoX - z.x, isoY - z.y);
        if (d < bestD) { bestD = d; bestZone = z.id; }
      }
      if (bestZone) callbacks.onZoneChange(bestZone);
      else callbacks.onTeleportPoint(isoX, isoY);
      toggleMap(false);
    });

    function toggleMenu(force) {
      const open = force !== undefined ? force : els.mainMenu.classList.contains("hidden");
      els.mainMenu.classList.toggle("hidden", !open);
      if (els.mainMenu) {
        if (!open) {
          els.mainMenu.classList.remove("is-adjusting-seat");
          els.mainMenu.classList.remove("is-mob-settings");
        } else {
          const isMob = document.body.classList.contains("mobile-mode");
          const setBody = document.getElementById("tab-settings");
          const isSettingsActive = setBody && !setBody.classList.contains("hidden");
          els.mainMenu.classList.toggle("is-mob-settings", !!(isMob && isSettingsActive));
          if (isMob && isSettingsActive && typeof syncMobileSettingsUI === "function") {
            syncMobileSettingsUI();
          }
        }
      }
    }

    function toggleMap(force) {
      const isSplendor = activeSimRef && activeSimRef.spec && activeSimRef.spec.id === "hero_splendor";
      if (isSplendor && force !== false) {
        if (els.mapOverlay) els.mapOverlay.classList.add("hidden");
        return;
      }
      const open = force !== undefined ? force : els.mapOverlay.classList.contains("hidden");
      els.mapOverlay.classList.toggle("hidden", !open);
    }

    function toggleSetupDrawer(force) {
      const open = force !== undefined ? force : els.setupDrawer.classList.contains("hidden");
      els.setupDrawer.classList.toggle("hidden", !open);
      els.btnSetup.classList.toggle("active", open);
      if (open && activeSimRef) {
        buildSetupControls(activeSimRef);
      }
      if (wsPreview) {
        if (open) {
          wsPreview.start();
          if (activeSimRef) wsPreview.syncSetup(activeSimRef.setup);
        } else {
          wsPreview.stop();
        }
      }
    }

    function toggleDashSettings(force) {
      const currentlyHidden = els.dashSettingsPanel.classList.contains("hidden");
      const open = force !== undefined ? force : currentlyHidden;
      if (open) {
        openSecondaryPanel(activeSecondaryTab || "all", true);
      } else {
        openSecondaryPanel(null, false);
      }
    }

    function toggleTelemetry(force) {
      const show = force !== undefined ? force : els.telemetryPanel.classList.contains("hidden");
      els.telemetryPanel.classList.toggle("hidden", !show);
      els.btnTelemetry.classList.toggle("active", show);
    }

    function updateWorkshopEstimates(sim) {
      if (!sim || !ApexSim.Workshop) return;
      const stockSpec = sim.baseSpec || ApexSim.cloneVehicleSpec(sim.spec.id);
      const stockSetup = ApexSim.Physics.extractSetupFromSpec(stockSpec);
      const stockEst = ApexSim.Workshop.computeEstimates(stockSpec, stockSetup);
      const nowEst = ApexSim.Workshop.computeEstimates(sim.spec, sim.setup);

      const metrics = [
        ["0–60 km/h", `${stockEst.t0to60} s`, `${nowEst.t0to60} s`, nowEst.t0to60 < stockEst.t0to60, nowEst.t0to60 > stockEst.t0to60],
        ["0–100 km/h", `${stockEst.t0to100} s`, `${nowEst.t0to100} s`, nowEst.t0to100 < stockEst.t0to100, nowEst.t0to100 > stockEst.t0to100],
        ["Top speed", `${stockEst.topSpeedKmh}`, `${nowEst.topSpeedKmh} km/h`, nowEst.topSpeedKmh > stockEst.topSpeedKmh, nowEst.topSpeedKmh < stockEst.topSpeedKmh],
        ["Max climb", `${stockEst.maxClimbPct}%`, `${nowEst.maxClimbPct}%`, nowEst.maxClimbPct > stockEst.maxClimbPct, nowEst.maxClimbPct < stockEst.maxClimbPct],
        ["Wading", `${stockEst.wadingM}`, `${nowEst.wadingM} m`, nowEst.wadingM > stockEst.wadingM, nowEst.wadingM < stockEst.wadingM],
        ["Clearance", `${stockEst.clearanceCm}`, `${nowEst.clearanceCm} cm`, nowEst.clearanceCm > stockEst.clearanceCm, nowEst.clearanceCm < stockEst.clearanceCm],
        ["Power", `${stockEst.horsepowerPs}`, `${nowEst.horsepowerPs} PS`, nowEst.horsepowerPs > stockEst.horsepowerPs, nowEst.horsepowerPs < stockEst.horsepowerPs],
        ["Torque", `${stockEst.torqueNm}`, `${nowEst.torqueNm} Nm`, nowEst.torqueNm > stockEst.torqueNm, nowEst.torqueNm < stockEst.torqueNm],
        ["Weight", `${stockEst.weightKg}`, `${nowEst.weightKg} kg`, nowEst.weightKg < stockEst.weightKg, nowEst.weightKg > stockEst.weightKg],
        ["Tyre pressure", `${stockEst.avgPsi}`, `${nowEst.avgPsi} PSI`, false, false],
        ["Susp. travel", `${stockEst.travelMm}`, `${nowEst.travelMm} mm`, nowEst.travelMm > stockEst.travelMm, nowEst.travelMm < stockEst.travelMm],
      ];

      els.wsEstRows.innerHTML = metrics.map(([lbl, sVal, nVal, better, worse]) => {
        const cls = better ? "est-better" : worse ? "est-worse" : "";
        return `<div class="ws-est-row"><span>${lbl}</span><span>${sVal}</span><span class="${cls}">${nVal}</span></div>`;
      }).join("");

      const t = sim.timing;
      const m60 = t.time0to60Kmh ? `${t.time0to60Kmh.toFixed(2)}s` : "--";
      const m100 = t.time0to100Kmh ? `${t.time0to100Kmh.toFixed(2)}s` : "--";
      const mvmax = t.peakSpeedKmh > 1 ? `${t.peakSpeedKmh.toFixed(0)} km/h` : "--";
      els.wsMeasuredRow.textContent = `MEASURED BEST RUN: 0–60 ${m60} · 0–100 ${m100} · PEAK ${mvmax}`;
      if (wsPreview) wsPreview.syncSetup(sim.setup);
    }

    function buildSetupControls(sim) {
      activeSimRef = sim;
      if (els.btnMap) {
        const isSplendor = !!(sim && sim.spec && sim.spec.id === "hero_splendor");
        els.btnMap.classList.toggle("hidden", isSplendor);
        els.btnMap.disabled = isSplendor;
        if (isSplendor && els.mapOverlay) els.mapOverlay.classList.add("hidden");
      }
      if (els.setupDrawer.classList.contains("hidden") && els.wsTabs.childElementCount > 0) {
        return;
      }
      if (els.wsVehicleName) els.wsVehicleName.textContent = sim.spec.name.toUpperCase();
      if (els.wsEngineBar) {
        const isDef = sim.spec.familyId === "defender_110";
        els.wsEngineBar.classList.toggle("hidden", !isDef);
        if (isDef) {
          els.wsEngineBar.innerHTML = `<span class="ws-engine-lbl">FACTORY ENGINE:</span>`;
          for (const vid of ApexSim.getVehicleIds()) {
            if (!vid.startsWith("defender_110_")) continue;
            const vs = ApexSim.VEHICLES[vid];
            const eb = document.createElement("button");
            eb.className = `veh-eng-btn ${sim.spec.id === vid ? "active" : ""}`;
            eb.textContent = vs.engineOptionLabel || vs.shortName;
            eb.addEventListener("click", () => {
              if (callbacks.onSelectVehicle) callbacks.onSelectVehicle(vid);
            });
            els.wsEngineBar.appendChild(eb);
          }
        }
      }
      refreshSavedSelect();

      // Render 10 Presets
      els.wsPresets.innerHTML = "";
      for (const preset of ApexSim.Workshop.WORKSHOP_PRESETS) {
        const b = document.createElement("button");
        b.className = `ws-preset-btn ${sim.setup.presetId === preset.id ? "active" : ""}`;
        b.dataset.preset = preset.id;
        b.textContent = preset.label;
        b.addEventListener("click", () => {
          if (preset.id === "stock") {
            callbacks.onResetSetup();
          } else if (preset.patch) {
            const stock = ApexSim.Physics.extractSetupFromSpec(sim.baseSpec || sim.spec);
            callbacks.onSetupChange({ ...stock, ...preset.patch, presetId: preset.id });
            buildSetupControls(sim);
          }
        });
        els.wsPresets.appendChild(b);
      }

      // Render 12 Category Tabs
      els.wsTabs.innerHTML = "";
      for (const tab of ApexSim.Workshop.WORKSHOP_TABS) {
        const b = document.createElement("button");
        b.className = `ws-tab-btn ${activeWorkshopTab === tab.id ? "active" : ""}`;
        b.dataset.wtab = tab.id;
        b.textContent = tab.label;
        b.addEventListener("click", () => {
          activeWorkshopTab = tab.id;
          buildSetupControls(sim);
        });
        els.wsTabs.appendChild(b);
      }

      // Render Active Tab Fields
      const tabDef = ApexSim.Workshop.WORKSHOP_TABS.find((t) => t.id === activeWorkshopTab) || ApexSim.Workshop.WORKSHOP_TABS[0];
      els.wsTabDesc.textContent = tabDef.desc;
      els.setupForm.innerHTML = "";
      const st = sim.setup;
      const forwardGearCount = sim.spec.drivetrain.gearRatios.length - 1;

      for (const f of tabDef.fields) {
        // Hide unused gear ratio sliders if a future vehicle has fewer gears
        const gMatch = /^gear(\d+)Ratio$/.exec(f.key);
        if (gMatch && Number(gMatch[1]) > forwardGearCount) continue;

        const row = document.createElement("div");
        row.className = "setup-row";
        const emitChange = (val) => {
          callbacks.onSetupChange({ [f.key]: val, presetId: "custom" });
          els.wsPresets.querySelectorAll("button").forEach((pb) => {
            pb.classList.toggle("active", pb.dataset.preset === "custom");
          });
          updateWorkshopEstimates(sim);
        };

        if (f.type === "select") {
          const opts = f.options.map((o) =>
            `<option value="${o.value}" ${String(st[f.key]) === String(o.value) ? "selected" : ""}>${o.label}</option>`
          ).join("");
          row.innerHTML = `<label>${f.label}</label><select data-ws-key="${f.key}">${opts}</select>`;
          row.querySelector("select").addEventListener("change", (e) => {
            const val = f.key === "tcsLevel" ? Number(e.target.value) : e.target.value;
            emitChange(val);
          });
        } else if (f.type === "check") {
          row.innerHTML = `<label class="setup-check"><span>${f.label}</span><input type="checkbox" data-ws-key="${f.key}" ${st[f.key] ? "checked" : ""}></label>`;
          row.querySelector("input").addEventListener("change", (e) => emitChange(e.target.checked));
        } else if (f.type === "color") {
          const swHtml = (f.swatches || []).map((hex) =>
            `<button type="button" class="swatch-btn ${String(st[f.key]).toLowerCase() === hex.toLowerCase() ? "active" : ""}" style="background:${hex}" data-hex="${hex}"></button>`
          ).join("");
          row.innerHTML = `
            <div class="setup-row-head"><label>${f.label}</label><input type="color" data-ws-key="${f.key}" value="${st[f.key] || "#121419"}"></div>
            <div class="swatch-row">${swHtml}</div>
          `;
          const picker = row.querySelector("input[type='color']");
          picker.addEventListener("input", (e) => {
            row.querySelectorAll(".swatch-btn").forEach((s) => s.classList.remove("active"));
            emitChange(e.target.value);
          });
          row.querySelectorAll(".swatch-btn").forEach((sb) => {
            sb.addEventListener("click", () => {
              picker.value = sb.dataset.hex;
              row.querySelectorAll(".swatch-btn").forEach((s) => s.classList.toggle("active", s === sb));
              emitChange(sb.dataset.hex);
            });
          });
        } else {
          const curVal = st[f.key] !== undefined ? st[f.key] : f.min;
          row.innerHTML = `
            <div class="setup-row-head"><label>${f.label}</label><span class="setup-val">${curVal} ${f.unit}</span></div>
            <input type="range" data-ws-key="${f.key}" min="${f.min}" max="${f.max}" step="${f.step}" value="${curVal}">
          `;
          const valSpan = row.querySelector(".setup-val");
          row.querySelector("input").addEventListener("input", (e) => {
            const num = Number(e.target.value);
            valSpan.textContent = `${num} ${f.unit}`;
            emitChange(num);
          });
        }
        els.setupForm.appendChild(row);
      }

      updateWorkshopEstimates(sim);
    }

    function renderKeybinds(bindings, listeningAction, onStartRebind) {
      const labels = {
        throttle: "Accelerate",
        brake: "Brake / Reverse",
        steerLeft: "Steer Left",
        steerRight: "Steer Right",
        handbrake: "Handbrake",
        shiftUp: "Manual Shift Up",
        shiftDown: "Manual Shift Down",
        neutral: "Neutral Gear",
        reverse: "Engage Reverse",
        camera: "Cycle Camera",
        lights: "Cycle Headlights",
        indLeft: "Left Indicator",
        indRight: "Right Indicator",
        hazard: "Hazard Lights",
        horn: "Horn",
        engine: "Engine Start / Stop",
        xray: "X-Ray Chassis",
        controlsPanel: "Vehicle Controls",
        workshop: "Open Workshop",
        map: "Navigation Map",
        pause: "Pause",
        reset: "Reset Vehicle",
      };
      els.keybindGrid.innerHTML = "";
      for (const [action, label] of Object.entries(labels)) {
        const div = document.createElement("div");
        div.className = "kb-row";
        const isListening = listeningAction === action;
        div.innerHTML = `<span>${label}</span><button type="button" class="kb-btn ${isListening ? "listening" : ""}">${isListening ? "PRESS..." : formatKeyLabel(bindings[action])}</button>`;
        div.querySelector("button").addEventListener("click", () => onStartRebind(action));
        els.keybindGrid.appendChild(div);
      }
    }

    function drawWorldMap(canvas, sim, isMini) {
      const ctx = canvas.getContext("2d");
      const w = canvas.width, h = canvas.height;
      ctx.fillStyle = "#0e1014";
      ctx.fillRect(0, 0, w, h);

      let minX, maxX, minY, maxY;
      if (isMini) {
        const halfSpanX = 360;
        const halfSpanY = halfSpanX * (h / w);
        minX = sim.pos.x - halfSpanX;
        maxX = sim.pos.x + halfSpanX;
        minY = sim.pos.y - halfSpanY;
        maxY = sim.pos.y + halfSpanY;
      } else {
        const B = ApexSim.Track.WORLD_BOUNDS;
        minX = B.minX; maxX = B.maxX; minY = B.minY; maxY = B.maxY;
      }
      const mapX = (ix) => ((ix - minX) / (maxX - minX)) * w;
      const mapY = (iy) => ((maxY - iy) / (maxY - minY)) * h;

      ctx.strokeStyle = isMini ? "#525866" : "#64748b";
      ctx.lineWidth = isMini ? 2.6 : 4.2;
      for (const seg of ApexSim.Track.ROAD_SEGMENTS) {
        ctx.beginPath();
        ctx.moveTo(mapX(seg.ax), mapY(seg.ay));
        ctx.lineTo(mapX(seg.bx), mapY(seg.by));
        ctx.stroke();
      }

      ctx.strokeStyle = isMini ? "#9ca3af" : "#f97316";
      ctx.lineWidth = isMini ? 3.2 : 5.6;
      ctx.beginPath();
      const expPts = ApexSim.Track.EXPRESSWAY_PTS;
      const step = isMini ? 1 : 8;
      for (let i = 0; i < expPts.length; i += step) {
        const pt = expPts[i];
        if (i === 0) ctx.moveTo(mapX(pt.x), mapY(pt.y));
        else ctx.lineTo(mapX(pt.x), mapY(pt.y));
      }
      if (expPts.length) {
        const lastPt = expPts[expPts.length - 1];
        ctx.lineTo(mapX(lastPt.x), mapY(lastPt.y));
      }
      ctx.stroke();

      ctx.fillStyle = isMini ? "#475569" : "#cbd5e1";
      const hb = ApexSim.Track.HOUSE_COMPOUND && ApexSim.Track.HOUSE_COMPOUND.houseBox;
      if (hb) {
        const bx = mapX(hb.cx - hb.d * 0.5);
        const by = mapY(hb.cy + hb.w * 0.5);
        const bw = Math.max(3, mapX(hb.cx + hb.d * 0.5) - bx);
        const bh = Math.max(3, mapY(hb.cy - hb.w * 0.5) - by);
        ctx.fillRect(bx, by, bw, bh);
      }

      if (!isMini) {
        ctx.font = "bold 12px sans-serif";
        ctx.fillStyle = "#fde047";
        for (const z of Object.values(ApexSim.Track.SPAWN_ZONES)) {
          const zx = mapX(z.x), zy = mapY(z.y);
          ctx.beginPath();
          ctx.arc(zx, zy, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillText(z.name, zx + 8, zy + 4);
        }
      }

      const px = mapX(sim.pos.x);
      const py = mapY(sim.pos.y);
      const fwd = M.quatRotateVec(sim.quat, { x: 1, y: 0, z: 0 });
      const ang = Math.atan2(-fwd.y, fwd.x);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(ang);
      ctx.fillStyle = "#f97316";
      ctx.beginPath();
      ctx.moveTo(isMini ? 7 : 10, 0);
      ctx.lineTo(isMini ? -5 : -7, isMini ? -4.5 : -6);
      ctx.lineTo(isMini ? -5 : -7, isMini ? 4.5 : 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    let tachBgCanvas = null;
    let tachBgMaxRpm = 0;
    let lastTachRpmDrawn = -999;
    let lastTachRedDrawn = null;

    function getTachBackground(w, h, redline, maxRpm) {
      if (tachBgCanvas && tachBgMaxRpm === maxRpm && tachBgCanvas.width === w && tachBgCanvas.height === h) {
        return tachBgCanvas;
      }
      tachBgCanvas = document.createElement("canvas");
      tachBgCanvas.width = w;
      tachBgCanvas.height = h;
      tachBgMaxRpm = maxRpm;
      const bctx = tachBgCanvas.getContext("2d");
      const cx = w * 0.5, cy = h * 0.5, r = w * 0.43;
      const startA = Math.PI * 0.75, endA = Math.PI * 2.25;
      const redNorm = M.clamp(redline / maxRpm, 0, 1);

      bctx.lineWidth = 6;
      bctx.strokeStyle = "rgba(255,255,255,0.08)";
      bctx.beginPath();
      bctx.arc(cx, cy, r, startA, endA);
      bctx.stroke();

      const steps = maxRpm / 250;
      bctx.font = "9px monospace";
      bctx.textAlign = "center";
      bctx.textBaseline = "middle";
      for (let s = 0; s <= steps; s++) {
        const frac = s / steps;
        const a = M.lerp(startA, endA, frac);
        const major = s % 4 === 0;
        const isRed = frac >= redNorm;
        bctx.strokeStyle = isRed ? "#ef4444" : major ? "#e5e7eb" : "rgba(255,255,255,0.28)";
        bctx.lineWidth = major ? 1.8 : 1;
        const rIn = major ? r - 12 : r - 7;
        bctx.beginPath();
        bctx.moveTo(cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn);
        bctx.lineTo(cx + Math.cos(a) * (r - 2), cy + Math.sin(a) * (r - 2));
        bctx.stroke();
        if (major) {
          bctx.fillStyle = isRed ? "#ef4444" : "#9ca3af";
          bctx.fillText(String(Math.round(s / 4)), cx + Math.cos(a) * (r - 18), cy + Math.sin(a) * (r - 18));
        }
      }
      return tachBgCanvas;
    }

    function drawTachometer(sim) {
      const c = els.tachCanvas;
      const w = c.width, h = c.height;
      const redline = sim.spec.engine.redlineRpm;
      const maxRpm = Math.ceil((redline + 600) / 1000) * 1000;
      const isRedZone = sim.drivetrain.rpm >= redline * 0.92;
      if (Math.abs(sim.drivetrain.rpm - lastTachRpmDrawn) < 6 && lastTachRedDrawn === isRedZone && tachBgMaxRpm === maxRpm) {
        return;
      }
      lastTachRpmDrawn = sim.drivetrain.rpm;
      lastTachRedDrawn = isRedZone;

      const ctx = c.getContext("2d");
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(getTachBackground(w, h, redline, maxRpm), 0, 0);

      const cx = w * 0.5, cy = h * 0.5, r = w * 0.43;
      const startA = Math.PI * 0.75, endA = Math.PI * 2.25;
      const rpmNorm = M.clamp(sim.drivetrain.rpm / maxRpm, 0, 1);
      const na = M.lerp(startA, endA, rpmNorm);

      ctx.lineWidth = 6;
      ctx.strokeStyle = isRedZone ? "#ef4444" : "#f97316";
      ctx.beginPath();
      ctx.arc(cx, cy, r, startA, na);
      ctx.stroke();

      ctx.strokeStyle = "#f97316";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(na) * (r * 0.48), cy + Math.sin(na) * (r * 0.48));
      ctx.lineTo(cx + Math.cos(na) * (r - 4), cy + Math.sin(na) * (r - 4));
      ctx.stroke();
    }

    let lastTqDrawn = -9999;
    function drawTorqueDial(sim) {
      const c = els.torqueCanvas;
      if (!c) return;
      const tq = Math.round(sim.drivetrain.engineTorqueNm);
      if (Math.abs(tq - lastTqDrawn) < 2) return;
      lastTqDrawn = tq;

      const ctx = c.getContext("2d");
      const w = c.width, h = c.height;
      ctx.clearRect(0, 0, w, h);
      const cx = w * 0.5, cy = h * 0.5, r = w * 0.41;
      const startA = Math.PI * 0.78, endA = Math.PI * 2.22;
      const tNorm = M.clamp(Math.abs(tq) / 480, 0, 1);

      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(255,255,255,0.09)";
      ctx.beginPath(); ctx.arc(cx, cy, r, startA, endA); ctx.stroke();

      ctx.strokeStyle = tq < 0 ? "#60a5fa" : "#f3f1ea";
      ctx.beginPath(); ctx.arc(cx, cy, r, startA, M.lerp(startA, endA, tNorm)); ctx.stroke();
    }

    function drawGGDiagram(sim) {
      const c = els.ggCanvas;
      const ctx = c.getContext("2d");
      const w = c.width, h = c.height;
      ctx.clearRect(0, 0, w, h);
      const cx = w * 0.5, cy = h * 0.5, rMax = w * 0.42, gScale = rMax / 1.5;

      ctx.strokeStyle = "#262b35";
      ctx.lineWidth = 1;
      for (const gRing of [0.5, 1.0, 1.5]) {
        ctx.beginPath(); ctx.arc(cx, cy, gRing * gScale, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(cx - rMax, cy); ctx.lineTo(cx + rMax, cy);
      ctx.moveTo(cx, cy - rMax); ctx.lineTo(cx, cy + rMax);
      ctx.stroke();

      const gx = cx - M.clamp(sim.gForceLat, -1.6, 1.6) * gScale;
      const gy = cy - M.clamp(sim.gForceLong, -1.6, 1.6) * gScale;
      ctx.fillStyle = "#f97316";
      ctx.beginPath(); ctx.arc(gx, gy, 4, 0, Math.PI * 2); ctx.fill();
    }

    function drawTelemetryTrace(sim) {
      const c = els.traceCanvas;
      const ctx = c.getContext("2d");
      const w = c.width, h = c.height;
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = "#262b35";
      ctx.beginPath(); ctx.moveTo(0, h * 0.5); ctx.lineTo(w, h * 0.5); ctx.stroke();

      const buf = sim.traceBuffer;
      if (buf.length < 2) return;
      const plot = (getter, color) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        for (let i = 0; i < buf.length; i++) {
          const x = (i / 179) * w;
          const norm = M.clamp((getter(buf[i]) + 90) / 180, 0, 1);
          const y = h - norm * (h - 6) - 3;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      };
      plot((d) => d.suspFL, "#38bdf8");
      plot((d) => d.suspFR, "#22c55e");
      plot((d) => d.suspRL, "#facc15");
      plot((d) => d.suspRR, "#f97316");
    }

    const setText = (el, txt) => {
      if (el && el._pText !== txt) { el._pText = txt; el.textContent = txt; }
    };
    const setClass = (el, cls) => {
      if (el && el._pCls !== cls) { el._pCls = cls; el.className = cls; }
    };
    const setWidth = (el, w) => {
      if (el && el._pW !== w) { el._pW = w; el.style.width = w; }
    };
    const setToggle = (el, cls, on) => {
      const b = !!on;
      const k = "_t_" + cls;
      if (el && el[k] !== b) { el[k] = b; el.classList.toggle(cls, b); }
    };
    const setDisabled = (el, dis) => {
      const b = !!dis;
      if (el && el._pDis !== b) { el._pDis = b; el.disabled = b; }
    };
    const modeBtns = Array.from(document.querySelectorAll(".mode-btn"));
    const rhBtns = Array.from(document.querySelectorAll(".rh-btn"));
    const smBtns = Array.from(document.querySelectorAll(".sm-btn"));
    const hpatBtns = Array.from(els.hpatternGate.querySelectorAll("button"));
    const psiBoxes = [0, 1, 2, 3].map((i) => document.getElementById(`psi-${i}`));

    let lastFpsShown = -1;
    let lastTransferModeShown = "";
    let pmTick = 0;
    function updateHUD(sim, camMode, fpsVal, perfData) {
      activeSimRef = sim;
      if (els.btnMap) {
        const isSplendor = !!(sim && sim.spec && sim.spec.id === "hero_splendor");
        els.btnMap.classList.toggle("hidden", isSplendor);
        els.btnMap.disabled = isSplendor;
        if (isSplendor && els.mapOverlay) els.mapOverlay.classList.add("hidden");
      }
      const drv = sim.drivetrain;
      const t = sim.timing;
      const caps = ApexSim.Physics.getElectronicsCapabilities(sim);

      if (els.fpsCounter && fpsVal !== undefined) {
        const roundedFps = Math.max(1, Math.round(fpsVal));
        if (roundedFps !== lastFpsShown) {
          lastFpsShown = roundedFps;
          setText(els.fpsCounter, `${roundedFps} FPS`);
          setClass(els.fpsCounter, roundedFps >= 45 ? "" : roundedFps >= 25 ? "mid" : "low");
        }
      }

      if (els.perfMonitor && !els.perfMonitor.classList.contains("hidden") && perfData) {
        pmTick = (pmTick + 1) % 6;
        if (pmTick === 1) {
          const rf = Math.max(1, Math.round(fpsVal || 0));
          setText(els.pmFps, `${rf} FPS`);
          setText(els.pmMs, `${perfData.frameMs.toFixed(1)} ms`);
          setText(els.pmCalls, `${perfData.calls} calls`);
          setText(els.pmTris, `${(perfData.triangles / 1000).toFixed(0)}k tris`);
        }
      }

      // Primary fast-changing driving telemetry (dirty-checked DOM writes)
      setText(els.speedVal, String(Math.round(sim.speedKmh)));
      const isMan = sim.controls.gearboxMode === "manual";
      const gPrefix = isMan ? "M" : "D";
      const hasTwoRev = !!(sim.spec && sim.spec.drivetrain && sim.spec.drivetrain.reverseRatios && sim.spec.drivetrain.reverseRatios.length > 1);
      const revLabel = drv.gear === -2 ? "R2" : (hasTwoRev ? "R1" : "R");
      setText(els.gearVal, drv.shiftTimer > 0 ? "-" : drv.gear < 0 ? revLabel : drv.gear === 0 ? "N" : `${gPrefix}${drv.gear}`);
      setToggle(els.gearVal, "flash", drv.shiftFlashTimer > 0);
      setText(els.txModePill, isMan ? "MAN" : "AUTO");
      setToggle(els.txModePill, "orange", isMan);
      setText(els.awdPill, drv.transferMode === "4H" ? "AWD" : drv.transferMode);
      setToggle(els.shiftHint, "hidden", drv.shiftAdvice !== "UP");
      if (drv.gearWarning) {
        setText(els.gearWarning, drv.gearWarning);
        setToggle(els.gearWarning, "hidden", false);
      } else {
        setToggle(els.gearWarning, "hidden", true);
      }

      setText(els.torqueVal, String(Math.round(drv.engineTorqueNm)));
      setText(els.rpmVal, `${Math.round(drv.rpm)} RPM`);
      setText(els.boostVal, `${drv.boostBar >= 0 ? "+" : ""}${drv.boostBar.toFixed(2)} bar`);
      setWidth(els.barThrottle, `${Math.round(drv.throttleEffective * 100)}%`);
      setWidth(els.barBrake, `${Math.round(sim.controls.brake * 100)}%`);
      setWidth(els.barHandbrake, `${Math.round(sim.controls.handbrake * 100)}%`);
      const steerPct = M.clamp(sim.bodySteerRad * 50, -50, 50);
      const sLeft = steerPct >= 0 ? "50%" : `${(50 + steerPct).toFixed(1)}%`;
      const sW = `${Math.abs(steerPct).toFixed(1)}%`;
      if (els.barSteer._pL !== sLeft) { els.barSteer._pL = sLeft; els.barSteer.style.left = sLeft; }
      setWidth(els.barSteer, sW);

      // Indicators & Stability Lamps
      const hl = sim.lighting.headlights;
      const blink = sim.lighting.indicatorPhase < 0.5;
      const lOn = sim.lighting.leftIndicator || sim.lighting.hazards;
      const rOn = sim.lighting.rightIndicator || sim.lighting.hazards;
      setClass(els.badgeIndL, `aid-badge ${lOn && blink ? "ind-on" : "off"}`);
      setClass(els.badgeIndR, `aid-badge ${rOn && blink ? "ind-on" : "off"}`);
      setClass(els.badgeEng, `aid-badge ${drv.engineRunning ? "ind-on" : "stall"}`);
      setText(els.badgeEng, drv.cranking ? "CRK" : drv.engineRunning ? "ENG" : "OFF");
      setClass(els.badgeLights, `aid-badge ${hl === 2 ? "active" : hl === 1 ? "armed" : "off"}`);
      setText(els.badgeLights, hl === 2 ? "HIGH" : hl === 1 ? "LOW" : "OFF");

      setClass(els.badgeAbs, `aid-badge clickable ${!caps.absEnabled ? "warn" : sim.absActive ? "active" : "armed"}`);
      setText(els.badgeAbs, caps.absEnabled ? (sim.absActive ? "ABS!" : "ABS ON") : "ABS OFF");
      if (!caps.tcsSupported) {
        setClass(els.badgeTcs, "aid-badge clickable na");
        setText(els.badgeTcs, "TCS N/A");
      } else {
        setClass(els.badgeTcs, `aid-badge clickable ${!caps.tcsEnabled ? "warn" : sim.tcsActive ? "active" : "armed"}`);
        setText(els.badgeTcs, caps.tcsEnabled ? (sim.tcsActive ? "TCS!" : "TCS ON") : "TCS OFF");
      }
      setClass(els.badgeEsc, `aid-badge clickable ${!caps.escEnabled ? "warn" : sim.escActive ? "active" : "armed"}`);
      setText(els.badgeEsc, caps.escEnabled ? (sim.escActive ? "ESC!" : "ESC ON") : "ESC OFF");

      // Always-Visible Stability & Drivetrain Bar
      if (els.btnAbsTile) {
        els.btnAbsTile.disabled = !caps.absSupported;
        setClass(els.btnAbsTile, `th-toggle-tile ${caps.absEnabled ? "active" : "warn-on"}`);
        setText(els.dashAbsNote, caps.absEnabled ? "ON" : "OFF");
      }

      els.btnTcsTile.disabled = !caps.tcsSupported;
      if (!caps.tcsSupported) {
        setClass(els.btnTcsTile, "th-toggle-tile");
        setText(els.dashTcsNote, caps.tcsReason);
      } else {
        setClass(els.btnTcsTile, `th-toggle-tile ${caps.tcsEnabled ? "active" : "warn-on"}`);
        setText(els.dashTcsNote, caps.tcsEnabled ? "ON" : "OFF");
      }
      setClass(els.btnEscTile, `th-toggle-tile ${caps.escEnabled ? "active" : "warn-on"}`);
      setText(els.dashEscNote, caps.escEnabled ? "ON" : "OFF");
      setClass(els.btnSteerTile, `th-toggle-tile ${caps.steerAssist ? "active" : "warn-on"}`);
      setText(els.dashSteerNote, caps.steerAssist ? "ON" : "OFF");

      if (drv.transferMode !== lastTransferModeShown) {
        lastTransferModeShown = drv.transferMode;
        for (let i = 0; i < modeBtns.length; i++) {
          setToggle(modeBtns[i], "active", modeBtns[i].dataset["4wd"] === drv.transferMode);
        }
      }
      setToggle(els.btnTxAuto, "active", !isMan);
      if (els.btnTxAuto) {
        const isTractor = !!(sim.spec && sim.spec.id === "swaraj_855");
        els.btnTxAuto.disabled = isTractor;
        els.btnTxAuto.style.opacity = isTractor ? "0.35" : "";
      }
      setToggle(els.btnTxManual, "active", isMan);

      setDisabled(els.btnDiffFront, !caps.frontDiffSupported);
      setToggle(els.btnDiffFront, "locked", drv.diffLockFront);
      setText(els.lblDiffFront, !caps.frontDiffSupported ? "2H N/A" : drv.diffLockFront ? "LOCKED" : "OPEN");

      setToggle(els.btnDiffRear, "locked", drv.diffLockRear);
      setText(els.lblDiffRear, drv.diffLockRear ? "LOCKED" : "MLD LSD");

      setDisabled(els.btnDiffCenter, !caps.centerDiffSupported);
      setToggle(els.btnDiffCenter, "locked", drv.diffLockCenter);
      setText(els.lblDiffCenter, !caps.centerDiffSupported ? "2H RWD" : drv.diffLockCenter ? "LOCKED" : "AUTO");

      if (els.btnEngineStart) {
        setClass(els.btnEngineStart, `drv-key-btn ${drv.engineRunning ? "running" : "stopped"}`);
        setText(els.lblEngineStart, drv.cranking ? "CRANK" : drv.engineRunning ? "ON" : "START");
      }
      if (els.btnEcoSportMode) {
        const dm = drv.driveMode || "normal";
        setClass(els.btnEcoSportMode, `drv-mode-btn mode-${dm}`);
        setText(els.lblEcoSportMode, dm.toUpperCase());
      }

      setToggle(els.btnPause, "active", sim.paused);
      setToggle(els.pauseBanner, "hidden", !sim.paused);

      setText(els.vehCamPill, `${sim.spec.shortName.toUpperCase()} · ${camMode.label.toUpperCase()}`);
      if (mobEls.paintDot === undefined) mobEls.paintDot = document.getElementById("mob-paint-dot") || null;
      if (mobEls.paintDot) {
        const pCol = (sim.setup && sim.setup.paintColor) || sim.spec.color || "#121419";
        if (mobEls.paintDot._pBg !== pCol) {
          mobEls.paintDot._pBg = pCol;
          mobEls.paintDot.style.background = pCol;
        }
      }

      // Slow-changing / Secondary panel updates (throttled every 3 ticks + dirty-checked)
      uiFrameTick = (uiFrameTick + 1) % 3;
      if (uiFrameTick === 0 || !els.hpatternGate.classList.contains("hidden")) {
        const fuelPct = Math.round((drv.fuelLiters / sim.spec.engine.fuelTankLiters) * 100);
        const estRangeKm = Math.round((drv.fuelLiters / sim.spec.engine.fuelTankLiters) * 680);
        setText(els.zoneBadge, sim.currentZoneName.toUpperCase());
        setText(els.vehFuelRange, `${drv.fuelLiters.toFixed(0)} L · ~${estRangeKm} km`);
        const avgPsi = Math.round((sim.wheels[0].coldPsi + sim.wheels[1].coldPsi + sim.wheels[2].coldPsi + sim.wheels[3].coldPsi) * 0.25);
        setText(els.vehTireSummary, `${avgPsi} PSI · ${Math.round(drv.coolantTempC)}°C · ${Math.round(sim.damagePct)}% DMG`);
        setText(els.odoVal, `ODO ${drv.odometerKm.toFixed(1)} km`);
        setText(els.engineInfo, `Fuel ${fuelPct}% · ${Math.round(drv.coolantTempC)}°C · ${sim.rollDeg.toFixed(1)}°`);

        setText(els.lblDriveMode, drv.terrainMode.toUpperCase());
        els.btnDriveMode.classList.toggle("active", drv.terrainMode !== "normal");
        els.btnCruise.classList.toggle("active", sim.cruiseControl.enabled);
        setText(els.lblCruise, sim.cruiseControl.enabled ? `${sim.cruiseControl.targetKmh}` : "CRUISE");

        const maxF = sim.spec.drivetrain.gearRatios.length - 1;
        const revCount = (sim.spec.drivetrain.reverseRatios && sim.spec.drivetrain.reverseRatios.length) || 1;
        for (let i = 0; i < hpatBtns.length; i++) {
          const gNum = Number(hpatBtns[i].dataset.g);
          const hideG = gNum < 0 ? (-gNum > revCount) : (gNum > maxF);
          hpatBtns[i].classList.toggle("hidden", hideG);
          if (gNum === -1) hpatBtns[i].textContent = revCount > 1 ? "R1" : "R";
          hpatBtns[i].classList.toggle("active", drv.gear === gNum);
        }

        if (els.btnGrilleFlasher) {
          const isBrezza = !!(sim.spec && (sim.spec.id === "maruti_brezza" || sim.spec.id === "kia_seltos"));
          els.btnGrilleFlasher.classList.toggle("hidden", !isBrezza);
          if (isBrezza) {
            const flOn = !!sim.lighting.policeStrobe;
            setText(els.lblGrilleFlasher, flOn ? "ON" : "OFF");
            els.btnGrilleFlasher.classList.toggle("active", flOn);
          }
        }

        if (!els.dashSettingsPanel.classList.contains("hidden")) {
          setText(els.lblHeadlights, hl === 2 ? "HIGH" : hl === 1 ? "LOW" : "OFF");
          els.btnLightsCycle.classList.toggle("active", hl > 0);
          setText(els.lblDrl, sim.lighting.drl !== false ? "ON" : "OFF");
          els.btnDrl.classList.toggle("active", sim.lighting.drl !== false);
          setText(els.lblFog, sim.lighting.fog ? "ON" : "OFF");
          els.btnFog.classList.toggle("active", !!sim.lighting.fog);
          els.btnIndL.classList.toggle("active", !!sim.lighting.leftIndicator);
          els.btnIndR.classList.toggle("active", !!sim.lighting.rightIndicator);
          els.btnHazard.classList.toggle("active", !!sim.lighting.hazards);

          const curRh = Math.round(sim.setup.rideHeightOffsetMm || 0);
          for (let i = 0; i < rhBtns.length; i++) {
            const val = Number(rhBtns[i].dataset.rh);
            rhBtns[i].classList.toggle("active", (val < 0 && curRh < -8) || (val > 0 && curRh > 15) || (val === 0 && curRh >= -8 && curRh <= 15));
          }
          for (let i = 0; i < smBtns.length; i++) {
            smBtns[i].classList.toggle("active", smBtns[i].dataset.sm === (sim.setup.suspMode || "normal"));
          }

          let lowHighPsi = false;
          for (let i = 0; i < 4; i++) {
            const p = Math.round(sim.wheels[i].coldPsi || 33);
            const pel = psiBoxes[i];
            if (pel) {
              setText(pel, String(p));
              const warn = p < 24 || p > 40;
              if (warn) lowHighPsi = true;
              pel.parentElement.classList.toggle("warn", warn);
            }
          }
          setText(els.psiWarn, lowHighPsi ? "ALERT: Check off-nominal PSI" : "All pressures nominal (33 PSI rec)");
          els.btnAllLockers.classList.toggle("active", drv.diffLockRear && (drv.diffLockFront || drv.transferMode === "2H"));
          els.btnWinch.classList.toggle("active", sim.winch.active);
          els.btnBoards.classList.toggle("active", sim.tractionBoards.active);
          if (els.btnRoadWet) {
            const isWet = sim.roadCondition === "wet";
            els.btnRoadWet.classList.toggle("active", isWet);
            setText(els.btnRoadWet, isWet ? "WET ROAD" : "DRY ROAD");
          }
          setText(els.offroadStatus, sim.winch.active
            ? `Winch anchored · Cable ${sim.winch.cableLengthM.toFixed(1)} m · ${Math.round(sim.winch.tensionN)} N`
            : sim.tractionBoards.active
            ? `Traction boards active (${sim.tractionBoards.timerSec.toFixed(1)}s)`
            : sim.cruiseControl.enabled
            ? `Cruise Control set @ ${sim.cruiseControl.targetKmh} km/h`
            : "Ready · All hardware functional");
          setText(els.btnInfoScreen, sim.infotainmentPage === "settings" ? "SCREEN: SETTINGS" : "SCREEN: MAP");
        }
      }

      if (!els.telemetryPanel.classList.contains("hidden")) {
        setText(els.perf060, t.time0to60Kmh !== null ? `${t.time0to60Kmh.toFixed(2)}s` : "--");
        setText(els.perf0100, t.time0to100Kmh !== null ? `${t.time0to100Kmh.toFixed(2)}s` : "--");
        setText(els.perf100m, t.time100m !== null ? `${t.time100m.toFixed(2)}s` : "--");
        setText(els.perf200m, t.time200m !== null ? `${t.time200m.toFixed(2)}s` : "--");
        setText(els.perf400m, t.time400m !== null ? `${t.time400m.toFixed(2)}s` : "--");
        setText(els.perfTrap, t.trapSpeedKmh !== null ? `${t.trapSpeedKmh.toFixed(1)} km/h` : "--");
        setText(els.perfBrake, t.brakeDist100to0M !== null ? `${t.brakeDist100to0M.toFixed(1)} m` : "--");
        setText(els.perfVmax, `${t.peakSpeedKmh.toFixed(0)} km/h`);
        setText(els.perfRoll, `${sim.rollDeg.toFixed(1)}°${sim.rollover ? " !" : ""}`);

        const comp = ApexSim.TIRE_COMPOUNDS[sim.spec.tires.compound];
        for (let i = 0; i < 4; i++) {
          const w = sim.wheels[i];
          const ce = cornerEls[i];
          const wKmh = w.omega * w.loadedRadius * 3.6;
          const travelDeltaMm = (w.u - w.staticSpringDefl) * 1000;
          const travelFrac = M.clamp(w.u / Math.max(0.02, w.uMax), 0, 1);
          setText(ce.surf, w.surfaceType.toUpperCase().replace("_", " "));
          setText(ce.wspd, `${Math.round(wKmh)} km/h`);
          setText(ce.fz, `${Math.round(w.tire.fz)} N`);
          setText(ce.susp, `${travelDeltaMm >= 0 ? "+" : ""}${travelDeltaMm.toFixed(0)} mm`);
          setWidth(ce.suspBar, `${Math.round(travelFrac * 100)}%`);
          setText(ce.tI, String(Math.round(w.tire.tempI)));
          setText(ce.tM, String(Math.round(w.tire.tempM)));
          setText(ce.tO, String(Math.round(w.tire.tempO)));
          ce.tI.style.background = tempColor(w.tire.tempI, comp.optTempC);
          ce.tM.style.background = tempColor(w.tire.tempM, comp.optTempC);
          ce.tO.style.background = tempColor(w.tire.tempO, comp.optTempC);
          setText(ce.slip, `${(w.tire.kappa * 100).toFixed(0)}%/${(w.tire.alpha * M.RAD2DEG).toFixed(0)}°`);
        }
        drawGGDiagram(sim);
        drawTelemetryTrace(sim);
      }

      // Compact Bottom-Left Journey & Toll HUD
      if (els.journeyHud && sim.toll && sim.toll.journey) {
        const tl = sim.toll;
        const jr = tl.journey;
        const shownDist = jr.onExpressway ? jr.corridorKm : drv.odometerKm;
        const remDist = jr.onExpressway ? jr.remainingKm : Math.max(0, jr.totalKm - drv.odometerKm);
        const pct = M.clamp((shownDist / Math.max(1, jr.totalKm)) * 100, 0, 100);
        setText(els.jhTotalKm, `${jr.totalKm.toFixed(1)} KM`);
        setText(els.jhWallet, `₹${tl.walletInr}`);
        if (els.jhWallet) {
          els.jhWallet.style.color = tl.walletInr < 120 ? "#f87171" : "#4ade80";
        }
        setText(els.btnTollMode, tl.paymentMethod === "fastag" ? "FASTag" : "CASH");
        if (els.btnTollMode) els.btnTollMode.classList.toggle("active", tl.paymentMethod === "fastag");
        setWidth(els.jhProgBar, `${pct.toFixed(1)}%`);
        setText(els.jhDist, `${shownDist.toFixed(2)} km`);
        setText(els.jhRem, `${remDist.toFixed(2)} km`);
        setText(els.jhSpd, `${Math.round(sim.speedKmh)} km/h`);
        setText(els.jhNextToll, `${jr.nextTollName} (${jr.nextTollDistKm.toFixed(1)} km)`);
        setText(els.jhLastToll, tl.lastReceipt
          ? `${tl.lastReceipt.plazaId === "plaza_1" ? "Plaza 1" : "Plaza 2"} · ₹${tl.lastReceipt.feeInr} ${tl.lastReceipt.mode}`
          : "None");

        const pend = tl.pendingManual;
        const ntc = tl.notice;
        const atFuel = tl.atFuelStation;
        const showBanner = Boolean(pend || ntc || atFuel);
        els.jhAlert.classList.toggle("hidden", !showBanner);
        if (showBanner) {
          if (ntc) {
            setClass(els.jhAlert, `jh-alert ${ntc.type || ""}`);
            setText(els.jhAlertTitle, ntc.title);
            setText(els.jhAlertSub, ntc.detail);
          } else if (pend) {
            setClass(els.jhAlert, "jh-alert");
            setText(els.jhAlertTitle, `${pend.plazaName} · ${pend.laneLabel}`);
            setText(els.jhAlertSub, `${pend.reason} · Toll Fee ₹${pend.fee} (Press Enter or Pay Cash)`);
          } else if (atFuel) {
            setClass(els.jhAlert, "jh-alert ok");
            setText(els.jhAlertTitle, "KM 30 FUEL STATION");
            setText(els.jhAlertSub, `Tank ${drv.fuelLiters.toFixed(1)}/${sim.spec.engine.fuelTankLiters} L · Click REFUEL or Enter`);
          }
          els.btnPayCash.classList.toggle("hidden", !pend);
          if (pend) setText(els.btnPayCash, `PAY ₹${pend.fee} CASH`);
          const needLowTopUp = Boolean((ntc && ntc.type === "warn") || (pend && tl.walletInr < pend.fee) || tl.walletInr < 120);
          els.btnTopupQuick.classList.toggle("hidden", !needLowTopUp);
          els.btnRefuelQuick.classList.toggle("hidden", !atFuel);
        }
      }

      const isMobMode = !!(els.mobileOverlay && !els.mobileOverlay.classList.contains("hidden"));
      const isCineHidden = camMode.id === "cinematic" || camMode.id === "cinematic_shoot";
      const isSwiftHidden = sim.spec.id === "maruti_swift" && camMode.id === "cockpit";
      if (!isMobMode && !isCineHidden) {
        if (!isSwiftHidden) drawTachometer(sim);
        drawTorqueDial(sim);
      }
      latestSimRef = sim;

      // Sync Mobile HUD when active
      document.body.classList.toggle("is-fpp-view", camMode.id === "cockpit");
      if (isMobMode) {
        const isManMob = sim.controls.gearboxMode === "manual";
        const hideMobCluster = isCineHidden;
        if (mobEls.cluster) {
          mobEls.cluster.classList.toggle("hidden", hideMobCluster);
        }
        const txAutoBtn = document.getElementById("mob-tx-auto");
        const txManBtn = document.getElementById("mob-tx-manual");
        const gUpBtn = document.getElementById("mob-gear-up");
        const gDnBtn = document.getElementById("mob-gear-down");
        if (txAutoBtn) txAutoBtn.classList.toggle("active", !isManMob);
        if (txManBtn) txManBtn.classList.toggle("active", isManMob);
        if (gUpBtn) { gUpBtn.classList.toggle("hidden", !isManMob); gUpBtn.disabled = !isManMob; }
        if (gDnBtn) { gDnBtn.classList.toggle("hidden", !isManMob); gDnBtn.disabled = !isManMob; }
        if (!hideMobCluster) {
          const gPrefMob = isManMob ? "M" : "D";
          const hasTwoRevMob = !!(sim.spec && sim.spec.drivetrain && sim.spec.drivetrain.reverseRatios && sim.spec.drivetrain.reverseRatios.length > 1);
          const revLabelMob = drv.gear === -2 ? "R2" : (hasTwoRevMob ? "R1" : "R");
          const gearText = drv.shiftTimer > 0 ? "-" : drv.gear < 0 ? revLabelMob : drv.gear === 0 ? "N" : `${gPrefMob}${drv.gear}`;
          setText(mobEls.gear, gearText);
          if (camMode.id !== "cockpit") {
            setText(mobEls.speed, String(Math.round(sim.speedKmh)));
            setText(mobEls.rpmVal, `${Math.round(drv.rpm)} RPM`);
            setText(mobEls.torqueVal, `${Math.round(drv.engineTorqueNm)} Nm`);
            setWidth(mobEls.barThr, `${Math.round(drv.throttleEffective * 100)}%`);
            setWidth(mobEls.barBrk, `${Math.round(sim.controls.brake * 100)}%`);
            if (mobEls.rpmArc) {
              const redline = sim.spec.engine.redlineRpm || 5000;
              const frac = M.clamp(drv.rpm / redline, 0, 1);
              const dashOff = (126 - 126 * frac).toFixed(1);
              if (mobEls.rpmArc._pOff !== dashOff) {
                mobEls.rpmArc._pOff = dashOff;
                mobEls.rpmArc.style.strokeDashoffset = dashOff;
              }
            }
          }
        }

        const dm = drv.driveMode || "normal";
        setClass(mobEls.driveMode, `mob-panel mob-drive-mode mode-${dm}`);
        setText(mobEls.driveModeLbl, dm.toUpperCase());
        if (mobEls.engine) mobEls.engine.classList.toggle("active", !!drv.engineRunning);

        if (mobEls.actTcs) {
          mobEls.actTcs.disabled = !caps.tcsSupported;
          mobEls.actTcs.classList.toggle("active", caps.tcsSupported && caps.tcsEnabled);
          setText(mobEls.actTcsSt, !caps.tcsSupported ? "N/A" : caps.tcsEnabled ? "ON" : "OFF");
        }
        if (mobEls.actAbs) {
          mobEls.actAbs.disabled = !caps.absSupported;
        }
        if (mobEls.act4wd) {
          const is4wd = drv.transferMode !== "2H";
          mobEls.act4wd.classList.toggle("active", is4wd);
          setText(mobEls.act4wdSt, drv.transferMode === "4H" ? "4WD" : drv.transferMode === "4L" ? "4L" : "2WD");
        }
        if (mobEls.actLights) {
          mobEls.actLights.classList.toggle("active", hl > 0);
          setText(mobEls.actLightsSt, hl === 2 ? "HIGH" : hl === 1 ? "LOW" : "OFF");
        }
        if (mobEls.actCamSt) {
          setText(mobEls.actCamSt, camMode.label.toUpperCase());
        }
        if (mobEls.actEsp) {
          mobEls.actEsp.classList.toggle("active", !!caps.escEnabled);
          setText(mobEls.actEspSt, caps.escEnabled ? "ON" : "OFF");
        }
        if (mobEls.actGearbox) {
          mobEls.actGearbox.classList.toggle("active", isManMob);
          setText(mobEls.actGearboxSt, isManMob ? "MANUAL" : "AUTO");
        }

        if (uiFrameTick === 0) {
          const estRangeKm = Math.round((drv.fuelLiters / sim.spec.engine.fuelTankLiters) * 680);
          setText(mobEls.fuelVal, `${drv.fuelLiters.toFixed(0)} L`);
          setText(mobEls.rangeVal, `~${estRangeKm} km`);
          setText(mobEls.condVal, `${drv.transferMode} · ${Math.round(sim.damagePct)}% DMG`);
          setText(mobEls.vehName, sim.spec.shortName.toUpperCase());
          if (sim.toll && sim.toll.journey) {
            const jrMob = sim.toll.journey;
            const ranKm = jrMob.onExpressway ? jrMob.corridorKm : drv.odometerKm;
            const leftKm = jrMob.onExpressway ? jrMob.remainingKm : Math.max(0, jrMob.totalKm - drv.odometerKm);
            setText(mobEls.roadRan, `${ranKm.toFixed(1)} km`);
            setText(mobEls.roadLeft, `${leftKm.toFixed(1)} km`);
            setText(mobEls.roadToll, `Next: ${jrMob.nextTollName} (${jrMob.nextTollDistKm.toFixed(1)} km)`);
          }
        }
      }
      if (uiFrameTick === 0) {
        this._hudFrame = (this._hudFrame || 0) + 1;
      if ((this._hudFrame % 15 === 0) && els.mainMenu && !els.mainMenu.classList.contains("hidden")) {
        updateSettingsPerfBadge(fpsVal);
      }
      if (!isMobMode && !isCineHidden && (this._hudFrame % 3 === 0)) drawWorldMap(els.minimapCanvas, sim, true);
        if (!els.mapOverlay.classList.contains("hidden")) {
          drawWorldMap(els.fullMapCanvas, sim, false);
        }
        if (!els.setupDrawer.classList.contains("hidden")) {
          const mt = sim.timing;
          const m60 = mt.time0to60Kmh ? `${mt.time0to60Kmh.toFixed(2)}s` : "--";
          const m100 = mt.time0to100Kmh ? `${mt.time0to100Kmh.toFixed(2)}s` : "--";
          const mvmax = mt.peakSpeedKmh > 1 ? `${mt.peakSpeedKmh.toFixed(0)} km/h` : "--";
          setText(els.wsMeasuredRow, `MEASURED BEST RUN: 0–60 ${m60} · 0–100 ${m100} · PEAK ${mvmax}`);
        }
      }
    }

    return {
      els,
      buildSetupControls,
      renderVehicleCatalog,
      syncSeatControls,
      updateWorkshopEstimates,
      renderKeybinds,
      updateHUD,
      openSecondaryPanel,
      isPerfMonitorOpen: () => Boolean(els.perfMonitor && !els.perfMonitor.classList.contains("hidden")),
      togglePerfMonitor: (show) => {
        if (!els.perfMonitor) return;
        const next = show !== undefined ? !!show : els.perfMonitor.classList.contains("hidden");
        els.perfMonitor.classList.toggle("hidden", !next);
        if (els.setPerfMon) els.setPerfMon.checked = next;
      },
      toggleMenu,
      toggleMap,
      toggleTollModal,
      renderTollModal,
      toggleSetupDrawer,
      toggleDashSettings,
      toggleTelemetry,
      updateRadio,
    };
  }

  ApexSim.UI = {
    createUI,
  };
})(window);
