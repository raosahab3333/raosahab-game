(function (global) {
  "use strict";

  const ApexSim = (global.ApexSim = global.ApexSim || {});
  const M = ApexSim.Math;

  const SAMPLE_ASSET_MANIFEST = [
    { key: "eng_1169", url: "assets/audio/eng_1169.wav", group: "eng", rpm: 1169 },
    { key: "eng_2080", url: "assets/audio/eng_2080.wav", group: "eng", rpm: 2080 },
    { key: "eng_3169", url: "assets/audio/eng_3169.wav", group: "eng", rpm: 3169 },
    { key: "eng_4403", url: "assets/audio/eng_4403.wav", group: "eng", rpm: 4403 },
    { key: "eng_5768", url: "assets/audio/eng_5768.wav", group: "eng", rpm: 5768 },
    { key: "exh_1144", url: "assets/audio/exh_1144.wav", group: "exh", rpm: 1144 },
    { key: "exh_2258", url: "assets/audio/exh_2258.wav", group: "exh", rpm: 2258 },
    { key: "exh_3848", url: "assets/audio/exh_3848.wav", group: "exh", rpm: 3848 },
    { key: "exh_5443", url: "assets/audio/exh_5443.wav", group: "exh", rpm: 5443 },
    { key: "intake_open", url: "assets/audio/intake_open.wav", group: "intake", rpm: 3200 },
    { key: "exh_burble", url: "assets/audio/exh_burble.ogg", group: "burble", rpm: 2600 },
    { key: "diesel_idle", url: "assets/audio/diesel_idle.mp3", group: "diesel", rpm: 780 },
    { key: "diesel_tdi", url: "assets/audio/diesel_tdi.mp3", group: "diesel", rpm: 1850 },
    { key: "diesel_field", url: "assets/audio/diesel_field.mp3", group: "suv_diesel", rpm: 780 },
    { key: "bullet_350_idle", url: "assets/audio/bullet_350_idle.wav", group: "bullet", rpm: 1250 },
    { key: "bullet_350_rev", url: "assets/audio/bullet_350_rev.wav", group: "bullet", rpm: 3200 },
    { key: "s11_police_siren", url: "assets/audio/s11_police_siren.wav", group: "siren", rpm: 0 },
  ];

  function computeBandWeights(effRpm, bands) {
    const n = bands.length;
    const weights = new Float32Array(n);
    if (effRpm <= bands[0].rpm) {
      weights[0] = 1;
      return weights;
    }
    if (effRpm >= bands[n - 1].rpm) {
      weights[n - 1] = 1;
      return weights;
    }
    for (let i = 0; i < n - 1; i++) {
      const a = bands[i].rpm;
      const b = bands[i + 1].rpm;
      if (effRpm >= a && effRpm <= b) {
        const t = M.clamp((effRpm - a) / Math.max(1, b - a), 0, 1);
        // Equal-power crossfade preserves acoustic energy across RPM transitions
        weights[i] = Math.cos(t * Math.PI * 0.5);
        weights[i + 1] = Math.sin(t * Math.PI * 0.5);
        break;
      }
    }
    return weights;
  }

  function createAudioEngine() {
    const engine = {
      ctx: null,
      enabled: false,
      muted: false,
      masterGain: null,
      // Acoustic routing bus: Cabin muffled acoustic glass vs exterior open presence + distance gain
      worldBus: null,
      sfxBus: null,
      masterVol: 1.0,
      engineVol: 1.0,
      sfxVol: 1.0,
      cabinFilter: null,
      extDistGain: null,
      // Real sampled engine/exhaust/diesel audio graph
      samplesLoading: false,
      samplesReady: false,
      decodedCount: 0,
      sampleMasterGain: null,
      sampleToneFilter: null,
      sampleSubFilter: null,
      sampleResEQ: null,
      sampleV8SubGain: null,
      sampleV8SubSrc: null,
      // Dedicated V8 cross-plane pulse & I6 diesel compression voices (independent of Scorpio-N mHawk)
      v8PulseOscA: null,
      v8PulseOscB: null,
      v8PulseFilter: null,
      v8PulseGain: null,
      sampleIntakeGain: null,
      sampleIntakeSrc: null,
      sampleBurbleGain: null,
      sampleBurbleSrc: null,
      sampleEngBands: [],
      sampleExhBands: [],
      sampleDieselIdle: null,
      sampleDieselLoad: null,
      scorpioPreset: "off",
      scorpioMasterGain: null,
      scorpioToneFilter: null,
      scorpioOptBuffers: {},
      scorpioOptSrc: null,
      suvDieselBuf: null,
      suvShotSrc: null,
      suvStartTime: -1,
      bulletMasterGain: null,
      bulletToneFilter: null,
      bulletIdle: null,
      bulletRev: null,
      splendorLoading: false,
      splendorReady: false,
      splendorMasterGain: null,
      splendorToneFilter: null,
      splendorBank: null,
      // Swaraj 855 3-cylinder diesel tractor audio (lazy-loaded only when Swaraj 855 is selected)
      tractorLoading: false,
      tractorReady: false,
      tractorMasterGain: null,
      tractorToneFilter: null,
      tractorBank: null,
      tractorIdle: null,
      tractorDrive: null,
      tractorPulseOsc: null,
      tractorPulseFilter: null,
      tractorPulseGain: null,
      hasBooted: false,
      // Fallback oscillator layers (auto-fades to 0 once real samples decode)
      idleOsc: null,
      idleFilter: null,
      idleGain: null,
      oscSub: null,
      oscFund: null,
      oscDieselHarm: null,
      dieselClatterFilter: null,
      dieselClatterGain: null,
      engWarmEQ: null,
      engFilter: null,
      engGain: null,
      // Starter crank & shutdown
      starterOsc: null,
      starterGain: null,
      // Turbo air induction / supercharger whine
      turboVgtOsc: null,
      turboVgtGain: null,
      turboAirFilter: null,
      turboAirGain: null,
      // Road rolling hum, tire screech, offroad gravel & wind
      roadRumbleFilter: null,
      roadRumbleGain: null,
      tireFilter: null,
      tireGain: null,
      gravelFilter: null,
      gravelGain: null,
      windFilter: null,
      windGain: null,
      // Horn
      hornOsc1: null,
      hornOsc2: null,
      hornGain: null,
      // Police Siren (Scorpio S11 exclusive)
      sirenSampleBuf: null,
      sirenSampleSrc: null,
      sirenSampleGain: null,
      // One-shot & transition state trackers
      lastGear: 1,
      lastIndicatorOn: false,
      lastImpactTime: 0,
      wasEngineRunning: true,
      lastBovTime: 0,
      lastProfileId: "",
    };

    function loadSampleLoops(ctx) {
      if (engine.samplesLoading || engine.samplesReady || typeof fetch !== "function") return;
      engine.samplesLoading = true;

      const sampleMasterGain = ctx.createGain();
      sampleMasterGain.gain.value = 0;

      const sampleToneFilter = ctx.createBiquadFilter();
      sampleToneFilter.type = "lowpass";
      sampleToneFilter.frequency.value = 2600;
      sampleToneFilter.Q.value = 0.65;

      const sampleResEQ = ctx.createBiquadFilter();
      sampleResEQ.type = "peaking";
      sampleResEQ.frequency.value = 180;
      sampleResEQ.Q.value = 1.0;
      sampleResEQ.gain.value = 0;

      sampleToneFilter.connect(sampleResEQ).connect(sampleMasterGain).connect(engine.worldBus);

      const sampleSubFilter = ctx.createBiquadFilter();
      sampleSubFilter.type = "lowpass";
      sampleSubFilter.frequency.value = 175;
      sampleSubFilter.Q.value = 1.25;
      const sampleV8SubGain = ctx.createGain();
      sampleV8SubGain.gain.value = 0;
      sampleSubFilter.connect(sampleV8SubGain).connect(sampleMasterGain);

      engine.sampleMasterGain = sampleMasterGain;
      engine.sampleToneFilter = sampleToneFilter;
      engine.sampleResEQ = sampleResEQ;
      engine.sampleSubFilter = sampleSubFilter;
      engine.sampleV8SubGain = sampleV8SubGain;

      const scorpioMasterGain = ctx.createGain();
      scorpioMasterGain.gain.value = 0;
      const scorpioToneFilter = ctx.createBiquadFilter();
      scorpioToneFilter.type = "lowpass";
      scorpioToneFilter.frequency.value = 2400;
      scorpioToneFilter.Q.value = 0.65;
      scorpioToneFilter.connect(scorpioMasterGain).connect(engine.worldBus);
      engine.scorpioMasterGain = scorpioMasterGain;
      engine.scorpioToneFilter = scorpioToneFilter;

      const bulletMasterGain = ctx.createGain();
      bulletMasterGain.gain.value = 0;
      const bulletToneFilter = ctx.createBiquadFilter();
      bulletToneFilter.type = "lowpass";
      bulletToneFilter.frequency.value = 1100;
      bulletToneFilter.Q.value = 0.70;
      bulletToneFilter.connect(bulletMasterGain).connect(engine.worldBus);
      engine.bulletMasterGain = bulletMasterGain;
      engine.bulletToneFilter = bulletToneFilter;

      const decoded = {};
      Promise.all(
        SAMPLE_ASSET_MANIFEST.map(async (item) => {
          try {
            const resp = await fetch(item.url);
            if (!resp.ok) return;
            const arr = await resp.arrayBuffer();
            const buf = await ctx.decodeAudioData(arr);
            decoded[item.key] = { item, buf };
          } catch (_) {
            // Silently tolerate offline/test stub contexts
          }
        })
      ).then(() => {
        const keys = Object.keys(decoded);
        engine.decodedCount = keys.length;
        if (!keys.length || !engine.ctx) return;

        const spawnLoop = (buf, dest) => {
          const src = ctx.createBufferSource();
          src.buffer = buf;
          src.loop = true;
          const g = ctx.createGain();
          g.gain.value = 0;
          src.connect(g).connect(dest);
          src.start();
          return { src, gain: g };
        };

        const engBands = [];
        const exhBands = [];
        for (const entry of SAMPLE_ASSET_MANIFEST) {
          const d = decoded[entry.key];
          if (!d) continue;
          if (entry.group === "eng") {
            const node = spawnLoop(d.buf, sampleToneFilter);
            engBands.push({ key: entry.key, rpm: entry.rpm, src: node.src, gain: node.gain });
          } else if (entry.group === "exh") {
            const node = spawnLoop(d.buf, sampleToneFilter);
            exhBands.push({ key: entry.key, rpm: entry.rpm, src: node.src, gain: node.gain });
          } else if (entry.group === "suv_diesel") {
            engine.suvDieselBuf = d.buf;
            if (engine.scorpioOptSrc) {
              try { engine.scorpioOptSrc.stop(); engine.scorpioOptSrc.disconnect(); } catch (_) {}
            }
            const src = ctx.createBufferSource();
            src.buffer = d.buf;
            src.loop = true;
            // Start & loop strictly inside the steady diesel running segment (skipping 0-2.5s self-start and 20s+ shutoff)
            src.loopStart = 10.2;
            src.loopEnd = Math.min(18.5, d.buf.duration || 18.5);
            src.connect(scorpioToneFilter);
            src.start(0, 10.2);
            engine.scorpioOptSrc = src;
          } else if (entry.key === "intake_open") {
            const node = spawnLoop(d.buf, sampleToneFilter);
            engine.sampleIntakeSrc = node.src;
            engine.sampleIntakeGain = node.gain;
          } else if (entry.key === "exh_burble") {
            const node = spawnLoop(d.buf, sampleToneFilter);
            engine.sampleBurbleSrc = node.src;
            engine.sampleBurbleGain = node.gain;
          } else if (entry.key === "diesel_idle") {
            const node = spawnLoop(d.buf, sampleToneFilter);
            engine.sampleDieselIdle = { rpm: entry.rpm, src: node.src, gain: node.gain };
          } else if (entry.key === "diesel_tdi") {
            const node = spawnLoop(d.buf, sampleToneFilter);
            engine.sampleDieselLoad = { rpm: entry.rpm, src: node.src, gain: node.gain };
          } else if (entry.key === "bullet_350_idle") {
            if (engine.bulletIdle && engine.bulletIdle.src) {
              try { engine.bulletIdle.src.stop(); engine.bulletIdle.src.disconnect(); } catch (_) {}
            }
            const node = spawnLoop(d.buf, bulletToneFilter);
            engine.bulletIdle = { rpm: entry.rpm, src: node.src, gain: node.gain };
          } else if (entry.key === "bullet_350_rev") {
            if (engine.bulletRev && engine.bulletRev.src) {
              try { engine.bulletRev.src.stop(); engine.bulletRev.src.disconnect(); } catch (_) {}
            }
            const node = spawnLoop(d.buf, bulletToneFilter);
            engine.bulletRev = { rpm: entry.rpm, src: node.src, gain: node.gain };
          } else if (entry.group === "siren") {
            engine.sirenSampleBuf = d.buf;
          }
        }

        // Dedicated octave-lower exhaust chest-rumble loop (adds unmistakable V8 & SUV diesel low-end weight)
        const subRef = decoded.exh_2258 || decoded.exh_1144 || decoded.eng_2080;
        if (subRef) {
          const v8src = ctx.createBufferSource();
          v8src.buffer = subRef.buf;
          v8src.loop = true;
          v8src.connect(sampleSubFilter);
          v8src.start();
          engine.sampleV8SubSrc = v8src;
        }

        engine.sampleEngBands = engBands.sort((a, b) => a.rpm - b.rpm);
        engine.sampleExhBands = exhBands.sort((a, b) => a.rpm - b.rpm);
        engine.samplesReady = engine.sampleEngBands.length > 0 || !!engine.sampleDieselIdle || !!engine.scorpioOptSrc || !!engine.bulletIdle;
      });
    }

    function init() {
      if (engine.ctx) {
        if (engine.ctx.state === "suspended") engine.ctx.resume();
        engine.enabled = true;
        loadSampleLoops(engine.ctx);
        return;
      }
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return;

      const ctx = new AudioCtx();
      engine.ctx = ctx;

      const master = ctx.createGain();
      master.gain.value = engine.muted ? 0 : 0.36 * engine.masterVol;
      master.connect(ctx.destination);
      engine.masterGain = master;
      const sfxBus = ctx.createGain();
      sfxBus.gain.value = engine.sfxVol;
      sfxBus.connect(master);
      engine.sfxBus = sfxBus;
      if (ctx.createAnalyser) {
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 1024;
        master.connect(analyser);
        engine.analyser = analyser;
        engine.analyserBuf = new Float32Array(analyser.fftSize);
      }

      // Cabin vs Exterior Acoustic Bus (lowpass acoustic windshield damping in cockpit + distance attenuation outside)
      const worldBus = ctx.createGain();
      worldBus.gain.value = engine.engineVol;
      const cabinFilter = ctx.createBiquadFilter();
      cabinFilter.type = "lowpass";
      cabinFilter.frequency.value = 14000;
      cabinFilter.Q.value = 0.7;
      const extDistGain = ctx.createGain();
      extDistGain.gain.value = 1.0;
      worldBus.connect(cabinFilter).connect(extDistGain).connect(master);
      engine.worldBus = worldBus;
      engine.cabinFilter = cabinFilter;
      engine.extDistGain = extDistGain;

      // Fallback oscillator layers while real WAV/MP3 loops stream & decode (~100ms)
      const idleFilter = ctx.createBiquadFilter();
      idleFilter.type = "lowpass";
      idleFilter.frequency.value = 175;
      idleFilter.Q.value = 1.2;
      const idleGain = ctx.createGain();
      idleGain.gain.value = 0.05;
      const idleOsc = ctx.createOscillator();
      idleOsc.type = "sawtooth";
      idleOsc.frequency.value = 50;
      idleOsc.connect(idleFilter).connect(idleGain).connect(worldBus);
      idleOsc.start();
      engine.idleOsc = idleOsc;
      engine.idleFilter = idleFilter;
      engine.idleGain = idleGain;

      // Cross-plane V8 low-frequency growl & burble reinforcement (strictly active ONLY for Defender OCTA V8)
      const v8Shaper = ctx.createWaveShaper();
      const v8Curve = new Float32Array(256);
      for (let i = 0; i < 256; i++) {
        const x = (i * 2) / 255 - 1;
        v8Curve[i] = Math.tanh(2.1 * x);
      }
      v8Shaper.curve = v8Curve;
      const v8PulseFilter = ctx.createBiquadFilter();
      v8PulseFilter.type = "bandpass";
      v8PulseFilter.frequency.value = 115;
      v8PulseFilter.Q.value = 0.85;
      const v8PulseGain = ctx.createGain();
      v8PulseGain.gain.value = 0;
      const v8PulseOscA = ctx.createOscillator();
      v8PulseOscA.type = "sawtooth";
      v8PulseOscA.frequency.value = 46;
      const v8PulseOscB = ctx.createOscillator();
      v8PulseOscB.type = "triangle";
      v8PulseOscB.frequency.value = 23;
      const v8MixA = ctx.createGain(); v8MixA.gain.value = 0.65;
      const v8MixB = ctx.createGain(); v8MixB.gain.value = 0.70;
      v8PulseOscA.connect(v8MixA).connect(v8Shaper);
      v8PulseOscB.connect(v8MixB).connect(v8Shaper);
      v8Shaper.connect(v8PulseFilter).connect(v8PulseGain).connect(worldBus);
      v8PulseOscA.start();
      v8PulseOscB.start();
      engine.v8PulseOscA = v8PulseOscA;
      engine.v8PulseOscB = v8PulseOscB;
      engine.v8PulseFilter = v8PulseFilter;
      engine.v8PulseGain = v8PulseGain;

      const shaper = ctx.createWaveShaper();
      const curve = new Float32Array(256);
      for (let i = 0; i < 256; i++) {
        const x = (i * 2) / 255 - 1;
        curve[i] = Math.tanh(1.55 * x);
      }
      shaper.curve = curve;

      const engWarmEQ = ctx.createBiquadFilter();
      engWarmEQ.type = "peaking";
      engWarmEQ.frequency.value = 115;
      engWarmEQ.Q.value = 1.1;
      engWarmEQ.gain.value = 4.0;

      const engFilter = ctx.createBiquadFilter();
      engFilter.type = "lowpass";
      engFilter.frequency.value = 230;
      engFilter.Q.value = 1.1;

      const engGain = ctx.createGain();
      engGain.gain.value = 0.06;
      shaper.connect(engWarmEQ).connect(engFilter).connect(engGain).connect(worldBus);

      const oscSub = ctx.createOscillator();
      oscSub.type = "sine";
      const oscFund = ctx.createOscillator();
      oscFund.type = "sawtooth";
      const oscDieselHarm = ctx.createOscillator();
      oscDieselHarm.type = "triangle";

      const gSub = ctx.createGain(); gSub.gain.value = 0.64;
      const gFund = ctx.createGain(); gFund.gain.value = 0.30;
      const gHarm = ctx.createGain(); gHarm.gain.value = 0.22;

      oscSub.connect(gSub).connect(shaper);
      oscFund.connect(gFund).connect(shaper);
      oscDieselHarm.connect(gHarm).connect(shaper);
      oscSub.start();
      oscFund.start();
      oscDieselHarm.start();

      engine.oscSub = oscSub;
      engine.oscFund = oscFund;
      engine.oscDieselHarm = oscDieselHarm;
      engine.engWarmEQ = engWarmEQ;
      engine.engFilter = engFilter;
      engine.engGain = engGain;

      // Starter cranking pulse
      const starterOsc = ctx.createOscillator();
      starterOsc.type = "sawtooth";
      starterOsc.frequency.value = 96;
      const starterFilter = ctx.createBiquadFilter();
      starterFilter.type = "lowpass";
      starterFilter.frequency.value = 320;
      const starterGain = ctx.createGain();
      starterGain.gain.value = 0;
      starterOsc.connect(starterFilter).connect(starterGain).connect(worldBus);
      starterOsc.start();
      engine.starterOsc = starterOsc;
      engine.starterGain = starterGain;

      // Noise buffer for fallback combustion texture, turbo air rush, road rumble, tire screech, gravel & wind
      const bufSize = ctx.sampleRate * 2;
      const noiseBuf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;

      const dieselNoise = ctx.createBufferSource();
      dieselNoise.buffer = noiseBuf;
      dieselNoise.loop = true;
      const dieselClatterFilter = ctx.createBiquadFilter();
      dieselClatterFilter.type = "bandpass";
      dieselClatterFilter.frequency.value = 300;
      dieselClatterFilter.Q.value = 1.4;
      const dieselClatterGain = ctx.createGain();
      dieselClatterGain.gain.value = 0;
      dieselNoise.connect(dieselClatterFilter).connect(dieselClatterGain).connect(worldBus);
      dieselNoise.start();
      engine.dieselClatterFilter = dieselClatterFilter;
      engine.dieselClatterGain = dieselClatterGain;

      // Supercharger / subtle boost induction (kept gentle to eliminate synthetic whistle)
      const turboVgtOsc = ctx.createOscillator();
      turboVgtOsc.type = "sine";
      const turboVgtFilter = ctx.createBiquadFilter();
      turboVgtFilter.type = "bandpass";
      turboVgtFilter.frequency.value = 1500;
      turboVgtFilter.Q.value = 1.4;
      const turboVgtGain = ctx.createGain();
      turboVgtGain.gain.value = 0;
      turboVgtOsc.connect(turboVgtFilter).connect(turboVgtGain).connect(worldBus);
      turboVgtOsc.start();
      engine.turboVgtOsc = turboVgtOsc;
      engine.turboVgtGain = turboVgtGain;

      const turboAirNoise = ctx.createBufferSource();
      turboAirNoise.buffer = noiseBuf;
      turboAirNoise.loop = true;
      const turboAirFilter = ctx.createBiquadFilter();
      turboAirFilter.type = "bandpass";
      turboAirFilter.frequency.value = 640;
      turboAirFilter.Q.value = 0.85;
      const turboAirGain = ctx.createGain();
      turboAirGain.gain.value = 0;
      turboAirNoise.connect(turboAirFilter).connect(turboAirGain).connect(worldBus);
      turboAirNoise.start();
      engine.turboAirFilter = turboAirFilter;
      engine.turboAirGain = turboAirGain;

      // Road rolling rumble
      const roadNoise = ctx.createBufferSource();
      roadNoise.buffer = noiseBuf;
      roadNoise.loop = true;
      const roadRumbleFilter = ctx.createBiquadFilter();
      roadRumbleFilter.type = "lowpass";
      roadRumbleFilter.frequency.value = 140;
      const roadRumbleGain = ctx.createGain();
      roadRumbleGain.gain.value = 0;
      roadNoise.connect(roadRumbleFilter).connect(roadRumbleGain).connect(sfxBus);
      roadNoise.start();
      engine.roadRumbleFilter = roadRumbleFilter;
      engine.roadRumbleGain = roadRumbleGain;

      const tireNoise = ctx.createBufferSource();
      tireNoise.buffer = noiseBuf;
      tireNoise.loop = true;
      const tireFilter = ctx.createBiquadFilter();
      tireFilter.type = "bandpass";
      tireFilter.frequency.value = 1050;
      tireFilter.Q.value = 1.6;
      const tireGain = ctx.createGain();
      tireGain.gain.value = 0;
      tireNoise.connect(tireFilter).connect(tireGain).connect(sfxBus);
      tireNoise.start();
      engine.tireFilter = tireFilter;
      engine.tireGain = tireGain;

      const gravelNoise = ctx.createBufferSource();
      gravelNoise.buffer = noiseBuf;
      gravelNoise.loop = true;
      const gravelFilter = ctx.createBiquadFilter();
      gravelFilter.type = "bandpass";
      gravelFilter.frequency.value = 420;
      gravelFilter.Q.value = 1.6;
      const gravelGain = ctx.createGain();
      gravelGain.gain.value = 0;
      gravelNoise.connect(gravelFilter).connect(gravelGain).connect(sfxBus);
      gravelNoise.start();
      engine.gravelFilter = gravelFilter;
      engine.gravelGain = gravelGain;

      const windNoise = ctx.createBufferSource();
      windNoise.buffer = noiseBuf;
      windNoise.loop = true;
      const windFilter = ctx.createBiquadFilter();
      windFilter.type = "lowpass";
      windFilter.frequency.value = 320;
      const windGain = ctx.createGain();
      windGain.gain.value = 0;
      windNoise.connect(windFilter).connect(windGain).connect(sfxBus);
      windNoise.start();
      engine.windFilter = windFilter;
      engine.windGain = windGain;

      // Dual-tone SUV Horn (F#4 + A#4)
      const hornOsc1 = ctx.createOscillator();
      hornOsc1.type = "sawtooth";
      hornOsc1.frequency.value = 370;
      const hornOsc2 = ctx.createOscillator();
      hornOsc2.type = "sawtooth";
      hornOsc2.frequency.value = 466;
      const hornFilter = ctx.createBiquadFilter();
      hornFilter.type = "lowpass";
      hornFilter.frequency.value = 1400;
      const hornGain = ctx.createGain();
      hornGain.gain.value = 0;
      hornOsc1.connect(hornFilter);
      hornOsc2.connect(hornFilter);
      hornFilter.connect(hornGain).connect(sfxBus);
      hornOsc1.start();
      hornOsc2.start();
      engine.hornOsc1 = hornOsc1;
      engine.hornOsc2 = hornOsc2;
      engine.hornGain = hornGain;

      engine.enabled = true;
      loadSampleLoops(ctx);
    }

    function playClick(freq = 1200, dur = 0.018, vol = 0.08) {
      if (!engine.enabled || !engine.ctx || engine.muted) return;
      const now = engine.ctx.currentTime;
      const osc = engine.ctx.createOscillator();
      const g = engine.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(vol, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(g).connect(engine.sfxBus || engine.masterGain);
      osc.start(now);
      osc.stop(now + dur + 0.005);
    }

    function playThud(strength = 0.5) {
      if (!engine.enabled || !engine.ctx || engine.muted) return;
      const now = engine.ctx.currentTime;
      const osc = engine.ctx.createOscillator();
      const flt = engine.ctx.createBiquadFilter();
      const g = engine.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(58 + strength * 16, now);
      osc.frequency.exponentialRampToValueAtTime(26, now + 0.11);
      flt.type = "lowpass";
      flt.frequency.setValueAtTime(115, now);
      g.gain.setValueAtTime(M.clamp(strength * 0.16, 0.02, 0.22), now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.connect(flt).connect(g).connect(engine.sfxBus || engine.masterGain);
      osc.start(now);
      osc.stop(now + 0.14);
    }

    function playSuvDieselShot(offsetSec, durationSec, vol = 0.72) {
      if (!engine.enabled || !engine.ctx || engine.muted || !engine.suvDieselBuf) return;
      if (engine.suvShotSrc) {
        try { engine.suvShotSrc.stop(); engine.suvShotSrc.disconnect(); } catch (_) {}
        engine.suvShotSrc = null;
      }
      const now = engine.ctx.currentTime;
      const src = engine.ctx.createBufferSource();
      src.buffer = engine.suvDieselBuf;
      const g = engine.ctx.createGain();
      g.gain.setValueAtTime(vol, now);
      src.connect(g).connect(engine.worldBus);
      src.onended = () => {
        try { src.disconnect(); g.disconnect(); } catch (_) {}
        if (engine.suvShotSrc === src) engine.suvShotSrc = null;
      };
      src.start(now, offsetSec, durationSec);
      engine.suvShotSrc = src;
    }

    // Distinct acoustic startup, shutdown, and gear-change transients per Defender powertrain
    function playDefenderEvent(profileId, kind, isUp = true, inCabin = false) {
      if (!engine.enabled || !engine.ctx || engine.muted) return;
      const now = engine.ctx.currentTime;
      const osc = engine.ctx.createOscillator();
      const flt = engine.ctx.createBiquadFilter();
      const g = engine.ctx.createGain();
      const cabScale = inCabin ? 0.62 : 1.0;

      if (profileId === "defender_octa_tt_v8") {
        if (kind === "start") {
          osc.type = "sawtooth";
          osc.frequency.setValueAtTime(52, now);
          osc.frequency.exponentialRampToValueAtTime(98, now + 0.14);
          osc.frequency.exponentialRampToValueAtTime(58, now + 0.42);
          flt.type = "lowpass";
          flt.frequency.setValueAtTime(420, now);
          g.gain.setValueAtTime(0.24 * cabScale, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
          osc.connect(flt).connect(g).connect(engine.worldBus);
          osc.start(now);
          osc.stop(now + 0.46);
        } else if (kind === "stop") {
          osc.type = "triangle";
          osc.frequency.setValueAtTime(64, now);
          osc.frequency.exponentialRampToValueAtTime(28, now + 0.28);
          flt.type = "lowpass";
          flt.frequency.setValueAtTime(220, now);
          g.gain.setValueAtTime(0.16 * cabScale, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.30);
          osc.connect(flt).connect(g).connect(engine.worldBus);
          osc.start(now);
          osc.stop(now + 0.32);
        } else if (kind === "shift") {
          osc.type = "sawtooth";
          osc.frequency.setValueAtTime(isUp ? 112 : 148, now);
          osc.frequency.exponentialRampToValueAtTime(isUp ? 58 : 92, now + 0.11);
          flt.type = "lowpass";
          flt.frequency.setValueAtTime(isUp ? 360 : 520, now);
          g.gain.setValueAtTime(0.14 * cabScale, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
          osc.connect(flt).connect(g).connect(engine.worldBus);
          osc.start(now);
          osc.stop(now + 0.14);
        }
      } else if (profileId === "defender_i6_diesel" || profileId === "scorpio_mhawk_diesel" || profileId === "fortuner_1gd_diesel") {
        const isFort = profileId === "fortuner_1gd_diesel";
        if (kind === "start") {
          osc.type = "triangle";
          osc.frequency.setValueAtTime(isFort ? 56 : 64, now);
          osc.frequency.exponentialRampToValueAtTime(isFort ? 98 : 112, now + 0.14);
          osc.frequency.exponentialRampToValueAtTime(isFort ? 52 : 60, now + 0.38);
          flt.type = "bandpass";
          flt.frequency.setValueAtTime(isFort ? 195 : 230, now);
          g.gain.setValueAtTime(0.18 * cabScale, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.40);
          osc.connect(flt).connect(g).connect(engine.worldBus);
          osc.start(now);
          osc.stop(now + 0.42);
        } else if (kind === "stop") {
          osc.type = "sine";
          osc.frequency.setValueAtTime(isFort ? 64 : 74, now);
          osc.frequency.exponentialRampToValueAtTime(26, now + 0.24);
          flt.type = "lowpass";
          flt.frequency.setValueAtTime(isFort ? 150 : 175, now);
          g.gain.setValueAtTime(0.16 * cabScale, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
          osc.connect(flt).connect(g).connect(engine.worldBus);
          osc.start(now);
          osc.stop(now + 0.28);
        } else if (kind === "shift") {
          osc.type = "sine";
          osc.frequency.setValueAtTime(isFort ? 72 : 82, now);
          osc.frequency.exponentialRampToValueAtTime(34, now + 0.08);
          flt.type = "lowpass";
          flt.frequency.setValueAtTime(isFort ? 190 : 220, now);
          g.gain.setValueAtTime(0.10 * cabScale, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
          osc.connect(flt).connect(g).connect(engine.worldBus);
          osc.start(now);
          osc.stop(now + 0.11);
        }
      }
    }

    function setMuted(muted) {
      engine.muted = !!muted;
      if (engine.masterGain && engine.ctx) {
        engine.masterGain.gain.setTargetAtTime(engine.muted ? 0 : 0.36 * engine.masterVol, engine.ctx.currentTime, 0.04);
      }
    }

    function setVolumes(vols = {}) {
      if (vols.master !== undefined) engine.masterVol = M.clamp(Number(vols.master), 0, 1);
      if (vols.engine !== undefined) engine.engineVol = M.clamp(Number(vols.engine), 0, 1);
      if (vols.sfx !== undefined) engine.sfxVol = M.clamp(Number(vols.sfx), 0, 1);
      if (engine.ctx) {
        const now = engine.ctx.currentTime;
        if (engine.masterGain) engine.masterGain.gain.setTargetAtTime(engine.muted ? 0 : 0.36 * engine.masterVol, now, 0.03);
        if (engine.worldBus) engine.worldBus.gain.setTargetAtTime(engine.engineVol, now, 0.03);
        if (engine.sfxBus) engine.sfxBus.gain.setTargetAtTime(engine.sfxVol, now, 0.03);
      }
    }

    function getVolumes() {
      return { master: engine.masterVol, engine: engine.engineVol, sfx: engine.sfxVol };
    }

    function update(sim, camModeId = "chase", camDist = 6.4) {
      if (!engine.enabled || !engine.ctx || engine.muted) return;
      const now = engine.ctx.currentTime;
      const drv = sim.drivetrain;
      const spec = sim.spec;
      const cyl = spec.engine.cylinders || 4;
      const rpm = Math.max(90, drv.rpm);
      const isDiesel = spec.engine.fuelType === "diesel";
      const isV8 = cyl === 8;
      const isI6 = cyl === 6;

      // Profile classification (used for real sample voicing + debug reporting)
      const isFortuner = (spec.modelId === "fortuner_2021") || (spec.id && spec.id.includes("fortuner"));
      const isCreta = (spec.modelId === "hyundai_creta") || (spec.id && spec.id.includes("creta"));
      const isSwift = (spec.modelId === "maruti_swift") || (spec.id && spec.id.includes("swift"));
      const isBmwM4 = (spec.modelId === "bmw_m4") || (spec.id === "bmw_m4");
      const isTractor = (spec.modelId === "swaraj_855") || (spec.id === "swaraj_855");
      const profileId = isV8
        ? "defender_octa_tt_v8"
        : isBmwM4
          ? "bmw_m4_s58"
        : isTractor
          ? "swaraj_855_diesel"
        : isCreta
          ? "creta_15_tgdi"
          : isSwift
            ? "swift_12_k12"
            : isDiesel
              ? (isI6 ? "defender_i6_diesel" : isFortuner ? "fortuner_1gd_diesel" : "scorpio_mhawk_diesel")
              : "petrol_generic";
      const isOcta = profileId === "defender_octa_tt_v8";
      const isBmwSport = isBmwM4 && sim.controls && sim.controls.ecoSportMode === "sport";
      const isDefDiesel = profileId === "defender_i6_diesel";
      const isScorpioDiesel = profileId === "scorpio_mhawk_diesel";
      const isFortDiesel = profileId === "fortuner_1gd_diesel";
      const isSuv4Diesel = isScorpioDiesel || isFortDiesel;
      engine.lastProfileId = profileId;

      // Camera Acoustic Space: realistic laminated cabin acoustic damping vs exterior open exhaust + orbit distance attenuation
      const inCabin = camModeId === "cockpit";
      const cabCut = isOcta ? 880 : isCreta ? 840 : isFortDiesel ? 580 : isScorpioDiesel ? 640 : isDefDiesel ? 680 : 760;
      engine.cabinFilter.frequency.setTargetAtTime(inCabin ? cabCut : 14500, now, 0.06);
      const distAtten = camModeId === "orbit" ? 1 / (1 + 0.04 * Math.max(0, camDist - 5)) : inCabin ? 0.78 : 1.0;
      engine.extDistGain.gain.setTargetAtTime(distAtten, now, 0.06);

      // Startup combustion catch / shutdown detection
      const running = drv.engineRunning && !drv.stalled && drv.fuelLiters > 0;
      if (!engine.hasBooted) {
        engine.hasBooted = true;
        engine.wasEngineRunning = running;
      } else if (running && !engine.wasEngineRunning) {
        if (isSuv4Diesel) {
          engine.suvStartTime = now;
          playSuvDieselShot(0.45, 2.35, inCabin ? 0.56 : 0.78);
        } else if (isOcta || isDefDiesel) {
          playDefenderEvent(profileId, "start", true, inCabin);
        } else {
          playThud(0.45);
        }
      } else if (!running && engine.wasEngineRunning) {
        if (isSuv4Diesel) {
          engine.suvStartTime = -1;
          playSuvDieselShot(18.8, 2.2, inCabin ? 0.45 : 0.65);
        } else if (isOcta || isDefDiesel) {
          playDefenderEvent(profileId, "stop", false, inCabin);
        } else {
          playThud(0.24);
        }
      }
      engine.wasEngineRunning = running;

      const spinAudible = running || rpm > 180;
      const isSplendor = !!spec && (spec.id === "hero_splendor" || spec.modelId === "hero_splendor");
      const isMoto = !!spec.isMotorcycle;
      const isBullet = isMoto && !isSplendor;
      const isDecel = running && drv.throttleEffective < 0.06 && rpm > 1350;
      const load = running ? (isDecel ? 0.22 : 0.26 + 0.74 * drv.throttleEffective) : 0.14;
      const rpmNorm = M.clamp(rpm / (spec.engine.redlineRpm || 4500), 0, 1);
      const speedNorm = M.clamp(sim.speedKmh / 180, 0, 1);
      const idleBlend = 1 - M.smoothstep(900, 1750, rpm);
      const limiterMod = drv.limiterActive ? 0.42 : 1.0;
      // Cruise refinement factor: calm steady highway resonance at low throttle (< 0.30)
      const cruiseFactor = running && !isDecel && drv.throttleEffective < 0.32 && rpm > 1500 ? 0.78 : 1.0;

      // Default Diesel Engine Field sound for both Scorpio-N and Fortuner
      const useSuvDieselField = isSuv4Diesel && !!engine.scorpioOptSrc && !!engine.scorpioMasterGain;
      if (useSuvDieselField) {
        const rpmSpan = M.clamp((rpm - 750) / 3750, 0, 1);
        const pitchMultSuv = isFortDiesel ? 0.92 : 1.0;
        // True RPM-proportional cadence & pitch progression (0.58x idle -> 2.35x redline)
        const rate = (0.58 + 1.77 * Math.pow(rpmSpan, 0.92)) * pitchMultSuv;
        engine.scorpioOptSrc.playbackRate.setTargetAtTime(rate, now, 0.022);
        const toneFreq = (1600 + rpmNorm * 4800 * (0.45 + 0.55 * load)) * (isDecel ? 0.80 : 1.0) * cruiseFactor;
        engine.scorpioToneFilter.frequency.setTargetAtTime(toneFreq, now, 0.03);
        const bodyGain = M.lerp(0.56, 0.86 + 0.36 * load, 1 - idleBlend);
        const sinceStart = engine.suvStartTime >= 0 ? (now - engine.suvStartTime) : 99;
        const startFade = sinceStart < 1.85 ? 0.0 : M.clamp((sinceStart - 1.85) / 0.45, 0, 1);
        const masterOut = running ? bodyGain * startFade * cruiseFactor * limiterMod : 0;
        engine.scorpioMasterGain.gain.setTargetAtTime(masterOut, now, 0.025);
      } else if (engine.scorpioMasterGain) {
        engine.scorpioMasterGain.gain.setTargetAtTime(0, now, 0.03);
      }
      if ((isSuv4Diesel || isMoto || isTractor) && engine.sampleMasterGain) {
        engine.sampleMasterGain.gain.setTargetAtTime(0, now, 0.03);
      }

      // Lazy-load & play Swaraj 855 3-cylinder diesel tractor audio (isolated to Swaraj 855 only)
      if (isTractor && !engine.tractorLoading && !engine.tractorReady && typeof fetch === "function") {
        engine.tractorLoading = true;
        const ctx = engine.ctx;
        const tractorMasterGain = ctx.createGain();
        tractorMasterGain.gain.value = 0;
        const tractorToneFilter = ctx.createBiquadFilter();
        tractorToneFilter.type = "lowpass";
        tractorToneFilter.frequency.value = 5200;
        tractorToneFilter.Q.value = 0.65;
        tractorToneFilter.connect(tractorMasterGain).connect(engine.worldBus);
        engine.tractorMasterGain = tractorMasterGain;
        engine.tractorToneFilter = tractorToneFilter;

        const swarajRpms = [680, 980, 1280, 1580, 1880, 2200];
        const fetchDecode = (url) => fetch(url).then((r) => r.ok ? r.arrayBuffer() : null).then((ab) => ab ? ctx.decodeAudioData(ab).catch(() => null) : null).catch(() => null);
        Promise.all(swarajRpms.map((r) => fetchDecode(`assets/audio/swaraj_${r}.ogg?v=358`))).then((bufs) => {
          const bank = [];
          for (let i = 0; i < swarajRpms.length; i++) {
            const buf = bufs[i];
            if (!buf) continue;
            const s = ctx.createBufferSource();
            const g = ctx.createGain();
            s.buffer = buf;
            s.loop = true;
            g.gain.value = 0;
            s.connect(g).connect(tractorToneFilter);
            s.start();
            bank.push({ rpm: swarajRpms[i], src: s, gain: g });
          }
          engine.tractorBank = bank;
          engine.tractorReady = bank.length > 0;
        });
      }

      const useTractorAudio = isTractor && engine.tractorReady && !!engine.tractorMasterGain && Array.isArray(engine.tractorBank) && engine.tractorBank.length > 0;
      if (useTractorAudio) {
        const bank = engine.tractorBank;
        const effRpm = M.clamp(rpm, bank[0].rpm, 2320);
        const rpmSpan = M.clamp((effRpm - 680) / 1520, 0, 1);

        // Find enclosing anchor pair for continuous equal-power crossfade (no gear-change restarts)
        let loIdx = 0;
        for (let i = 0; i < bank.length - 1; i++) {
          if (effRpm >= bank[i].rpm) loIdx = i;
        }
        const hiIdx = Math.min(bank.length - 1, loIdx + 1);
        const rLo = bank[loIdx].rpm;
        const rHi = bank[hiIdx].rpm;
        const t = (hiIdx > loIdx && rHi > rLo) ? M.clamp((effRpm - rLo) / (rHi - rLo), 0, 1) : 0;
        const wLo = running ? Math.cos(t * Math.PI * 0.5) : 0;
        const wHi = (running && hiIdx > loIdx) ? Math.sin(t * Math.PI * 0.5) : 0;

        for (let i = 0; i < bank.length; i++) {
          const voice = bank[i];
          const w = (i === loIdx) ? wLo : ((i === hiIdx) ? wHi : 0);
          const rate = M.clamp(1.0 + 0.38 * ((effRpm - voice.rpm) / Math.max(680, voice.rpm)), 0.88, 1.15);
          voice.src.playbackRate.setTargetAtTime(rate, now, 0.035);
          voice.gain.gain.setTargetAtTime(w, now, 0.04);
        }

        const tCut = (2600 + rpmSpan * 5200 * (0.55 + 0.45 * load)) * (inCabin ? 0.78 : 1.0) * (isDecel ? 0.82 : 1.0);
        engine.tractorToneFilter.frequency.setTargetAtTime(tCut, now, 0.04);
        const tMaster = (running && !sim.paused) ? (0.70 + 0.38 * load) * (inCabin ? 0.86 : 1.0) * limiterMod : 0;
        engine.tractorMasterGain.gain.setTargetAtTime(tMaster, now, 0.035);
      } else if (engine.tractorMasterGain) {
        engine.tractorMasterGain.gain.setTargetAtTime(0, now, 0.03);
      }

      // Lazy-load & play dedicated Hero Splendor 97.2cc single-cylinder audio (completely independent of Bullet)
      if (isSplendor && !engine.splendorLoading && !engine.splendorReady && typeof fetch === "function") {
        engine.splendorLoading = true;
        const ctx = engine.ctx;
        const spMaster = ctx.createGain();
        spMaster.gain.value = 0;
        const spFilter = ctx.createBiquadFilter();
        spFilter.type = "lowpass";
        spFilter.frequency.value = 3200;
        spFilter.Q.value = 0.65;
        spFilter.connect(spMaster).connect(engine.worldBus);
        engine.splendorMasterGain = spMaster;
        engine.splendorToneFilter = spFilter;

        const spRpms = [1200, 2800, 5000, 7500];
        const fetchDecode = (url) => fetch(url).then((r) => r.ok ? r.arrayBuffer() : null).then((ab) => ab ? ctx.decodeAudioData(ab).catch(() => null) : null).catch(() => null);
        Promise.all(spRpms.map((r) => fetchDecode(`assets/audio/splendor_${r}.ogg?v=366`))).then((bufs) => {
          const bank = [];
          for (let i = 0; i < spRpms.length; i++) {
            const buf = bufs[i];
            if (!buf) continue;
            const s = ctx.createBufferSource();
            const g = ctx.createGain();
            s.buffer = buf;
            s.loop = true;
            g.gain.value = 0;
            s.connect(g).connect(spFilter);
            s.start();
            bank.push({ rpm: spRpms[i], src: s, gain: g });
          }
          engine.splendorBank = bank;
          engine.splendorReady = bank.length > 0;
        });
      }

      const useSplendorAudio = isSplendor && engine.splendorReady && !!engine.splendorMasterGain && Array.isArray(engine.splendorBank) && engine.splendorBank.length > 0;
      if (useSplendorAudio) {
        const bank = engine.splendorBank;
        const effRpm = M.clamp(rpm, bank[0].rpm, 8000);
        const rpmSpan = M.clamp((effRpm - 1200) / 6300, 0, 1);

        let loIdx = 0;
        for (let i = 0; i < bank.length - 1; i++) {
          if (effRpm >= bank[i].rpm) loIdx = i;
        }
        const hiIdx = Math.min(bank.length - 1, loIdx + 1);
        const rLo = bank[loIdx].rpm;
        const rHi = bank[hiIdx].rpm;
        const t = (hiIdx > loIdx && rHi > rLo) ? M.clamp((effRpm - rLo) / (rHi - rLo), 0, 1) : 0;
        const wLo = running ? Math.cos(t * Math.PI * 0.5) : 0;
        const wHi = (running && hiIdx > loIdx) ? Math.sin(t * Math.PI * 0.5) : 0;

        for (let i = 0; i < bank.length; i++) {
          const voice = bank[i];
          const w = (i === loIdx) ? wLo : ((i === hiIdx) ? wHi : 0);
          const rate = M.clamp(1.0 + 0.52 * ((effRpm - voice.rpm) / Math.max(1200, voice.rpm)), 0.80, 1.32);
          voice.src.playbackRate.setTargetAtTime(rate, now, 0.035);
          voice.gain.gain.setTargetAtTime(w, now, 0.04);
        }

        const spCut = (1800 + rpmSpan * 3600 * (0.50 + 0.50 * load)) * (inCabin ? 0.78 : 1.0) * (isDecel ? 0.75 : 1.0);
        engine.splendorToneFilter.frequency.setTargetAtTime(spCut, now, 0.035);
        const spMaster = (running && !sim.paused) ? (0.56 + 0.34 * load) * (inCabin ? 0.76 : 1.0) * limiterMod : 0;
        engine.splendorMasterGain.gain.setTargetAtTime(spMaster, now, 0.03);
      } else if (engine.splendorMasterGain) {
        engine.splendorMasterGain.gain.setTargetAtTime(0, now, 0.03);
      }

      // Dedicated Royal Enfield Bullet 350 exhaust/thump audio (Bullet 350 only; zero effect on cars or Splendor)
      const useBulletAudio = isBullet && !!engine.bulletIdle && !!engine.bulletRev && !!engine.bulletMasterGain;
      if (useBulletAudio) {
        const rpmSpan = M.clamp((rpm - 1150) / 4800, 0, 1);
        const idleRate = M.clamp(0.92 + 0.62 * Math.pow(rpmSpan, 0.85), 0.82, 1.55);
        const revRate = M.clamp(0.76 + 0.78 * Math.pow(rpmSpan, 0.88), 0.70, 1.55);
        engine.bulletIdle.src.playbackRate.setTargetAtTime(idleRate, now, 0.035);
        engine.bulletRev.src.playbackRate.setTargetAtTime(revRate, now, 0.035);

        // Clean single-voice equal-power crossfade (idle below 2100 RPM, rev above 2700 RPM -> zero double-thump overlap)
        const xfade = M.smoothstep(2100, 2700, rpm);
        const idleG = running ? Math.sqrt(Math.max(0, 1 - xfade)) : 0;
        const revG = running ? Math.sqrt(xfade) * (0.65 + 0.35 * load) : 0;
        engine.bulletIdle.gain.gain.setTargetAtTime(idleG, now, 0.04);
        engine.bulletRev.gain.gain.setTargetAtTime(revG, now, 0.04);

        const motoCut = (780 + rpmSpan * 1850 * (0.50 + 0.50 * load)) * (isDecel ? 0.75 : 1.0);
        engine.bulletToneFilter.frequency.setTargetAtTime(motoCut, now, 0.035);

        const bulletMaster = (running && !sim.paused)
          ? (0.50 + 0.36 * load) * (inCabin ? 0.68 : 1.0) * limiterMod
          : 0;
        engine.bulletMasterGain.gain.setTargetAtTime(bulletMaster, now, 0.03);
      } else if (engine.bulletMasterGain) {
        engine.bulletMasterGain.gain.setTargetAtTime(0, now, 0.03);
      }

      // Real Sampled Multi-RPM Engine + Exhaust + Diesel Playback (Defender, Generic)
      if (!isSuv4Diesel && !isMoto && !isTractor && engine.samplesReady && engine.sampleMasterGain) {
        const pitchMult = isOcta
          ? 0.76
          : isBmwM4
            ? 0.86
          : isDefDiesel
            ? 0.85
            : isDiesel
              ? 0.76
              : 0.98;
        const sampleRpm = rpm * pitchMult;

        // Equal-power crossfade across recorded engine block RPM bands
        // For Scorpio 2.2L mHawk & Fortuner 2.8L 1GD-FTV: mute petrol eng_* bands so pure diesel character shines without clashing!
        if (engine.sampleEngBands.length > 0) {
          const wEng = computeBandWeights(sampleRpm, engine.sampleEngBands);
          const engMix = isOcta
            ? (0.64 + 0.50 * load) * cruiseFactor
            : isBmwM4
              ? (isBmwSport ? (0.66 + 0.50 * load) : (0.52 + 0.44 * load)) * cruiseFactor
            : isDefDiesel
              ? (isDecel ? 0.46 : 0.40 + 0.42 * load) * (1 - 0.30 * idleBlend)
              : isSuv4Diesel
                ? 0
                : isCreta
                  ? (isDecel ? 0.42 : 0.52 + 0.46 * load) * (1 - 0.18 * idleBlend)
                  : isSwift
                    ? (isDecel ? 0.40 : 0.48 + 0.46 * load) * (1 - 0.16 * idleBlend)
                    : (0.58 + 0.48 * load);
          for (let i = 0; i < engine.sampleEngBands.length; i++) {
            const band = engine.sampleEngBands[i];
            const rate = M.clamp(sampleRpm / band.rpm, 0.42, 2.20);
            band.src.playbackRate.setTargetAtTime(rate, now, 0.03);
            band.gain.gain.setTargetAtTime(spinAudible ? wEng[i] * engMix : 0, now, 0.035);
          }
        }

        // Equal-power crossfade across recorded exhaust RPM bands (muted on 4-cyl SUV diesels so no petrol exhaust leaks in)
        if (engine.sampleExhBands.length > 0) {
          const exhEffRpm = sampleRpm * (isOcta ? 0.74 : isBmwM4 ? 0.94 : isDefDiesel ? 0.88 : isCreta ? 1.14 : 1.04);
          const wExh = computeBandWeights(exhEffRpm, engine.sampleExhBands);
          const exhWeight = isOcta ? 1.05 : isBmwM4 ? (isBmwSport ? (isDecel ? 0.92 : 1.08) : (isDecel ? 0.56 : 0.70)) : isDefDiesel ? (isDecel ? 0.62 : 0.48) : isSuv4Diesel ? 0 : isCreta ? (isDecel ? 0.45 : 0.56) : isSwift ? (isDecel ? 0.38 : 0.48) : 0.68;
          const exhMix = exhWeight * (0.40 + 0.80 * load) * cruiseFactor * (inCabin ? 0.68 : 1.0);
          for (let i = 0; i < engine.sampleExhBands.length; i++) {
            const band = engine.sampleExhBands[i];
            const rate = M.clamp(exhEffRpm / band.rpm, 0.40, 2.15);
            band.src.playbackRate.setTargetAtTime(rate, now, 0.03);
            band.gain.gain.setTargetAtTime(spinAudible ? wExh[i] * exhMix : 0, now, 0.035);
          }
        }

        // Real Diesel Idle & Load Combustion Clatter (Scorpio 2.2L mHawk vs Fortuner 2.8L 1GD-FTV vs Defender I6)
        if (engine.sampleDieselIdle && engine.sampleDieselLoad) {
          const dIdleMult = isDefDiesel ? 0.84 : isFortDiesel ? 0.85 : isScorpioDiesel ? 0.96 : 0.98;
          const dLoadMult = isDefDiesel ? 0.86 : isFortDiesel ? 0.84 : isScorpioDiesel ? 0.95 : 0.96;
          const idleRate = M.clamp((rpm / engine.sampleDieselIdle.rpm) * dIdleMult, 0.50, 2.0);
          const loadRate = M.clamp((rpm / engine.sampleDieselLoad.rpm) * dLoadMult, 0.45, 2.1);
          engine.sampleDieselIdle.src.playbackRate.setTargetAtTime(idleRate, now, 0.03);
          engine.sampleDieselLoad.src.playbackRate.setTargetAtTime(loadRate, now, 0.03);

          const dieselScale = isDefDiesel ? 0.86 : isFortDiesel ? 1.18 : isScorpioDiesel ? 1.12 : isDiesel ? 1.05 : 0;
          const clatterCut = (isDefDiesel || isSuv4Diesel) && isDecel ? 0.28 : 1.0; // Real common-rail injector knock fades on overrun
          const idleLayerG = spinAudible ? dieselScale * idleBlend * (inCabin ? 0.62 : 1.0) : 0;
          const loadLayerG = spinAudible ? dieselScale * clatterCut * (1 - idleBlend * 0.55) * (0.38 + 0.62 * load) * (inCabin ? 0.68 : 1.0) : 0;
          engine.sampleDieselIdle.gain.gain.setTargetAtTime(idleLayerG, now, 0.04);
          engine.sampleDieselLoad.gain.gain.setTargetAtTime(loadLayerG, now, 0.04);
        }

        // Induction roar: intake_open.wav is only 0.1s long (looping it causes a 10Hz buzz on diesels!), so gate off on SUV 4-cyl diesels and Swift
        if (engine.sampleIntakeSrc && engine.sampleIntakeGain) {
          const intakeRate = M.clamp((rpm / 3200) * pitchMult, 0.42, 1.95);
          const intakeAmt = (running && !isSuv4Diesel && !isSwift) ? M.smoothstep(0.30, 0.95, drv.throttleEffective) * (isOcta ? 0.48 : isDefDiesel ? 0.22 : 0.34) : 0;
          engine.sampleIntakeSrc.playbackRate.setTargetAtTime(intakeRate, now, 0.035);
          engine.sampleIntakeGain.gain.setTargetAtTime(intakeAmt, now, 0.04);
        }

        // Overrun exhaust burble: suppressed on all diesels and stock Swift (no throttle-lift crackle/pop)
        if (engine.sampleBurbleSrc && engine.sampleBurbleGain) {
          const burbleScale = isBmwM4 ? (isBmwSport ? 0.34 : 0) : isOcta ? 0.07 : (isDiesel || isSwift) ? 0 : 0.24;
          const burbleOn = running && isDecel && rpm > 2500 ? burbleScale * (inCabin ? 0.30 : 1.0) : 0;
          engine.sampleBurbleSrc.playbackRate.setTargetAtTime(M.clamp(rpm / 2900, 0.58, 1.25), now, 0.05);
          engine.sampleBurbleGain.gain.setTargetAtTime(burbleOn, now, 0.06);
        }

        // Deep Chest Sub-Bass Rumble (2.8L Fortuner deeper & heavier than 2.2L Scorpio)
        if (engine.sampleV8SubSrc && engine.sampleV8SubGain) {
          const subRate = M.clamp((rpm / 2258) * (isOcta ? 0.43 : isFortDiesel ? 0.44 : isScorpioDiesel ? 0.52 : isDefDiesel ? 0.50 : 0.56), 0.32, 1.35);
          const subAmt = spinAudible ? (isOcta ? (0.64 + 0.44 * load) * cruiseFactor : isFortDiesel ? 0.52 + 0.36 * load : isScorpioDiesel ? 0.42 + 0.30 * load : isDefDiesel ? 0.36 + 0.30 * load : 0.18 + 0.20 * load) : 0;
          engine.sampleSubFilter.frequency.setTargetAtTime(isOcta ? 145 : isFortDiesel ? 140 : isScorpioDiesel ? 160 : isDefDiesel ? 165 : 175, now, 0.04);
          engine.sampleV8SubSrc.playbackRate.setTargetAtTime(subRate, now, 0.035);
          engine.sampleV8SubGain.gain.setTargetAtTime(subAmt, now, 0.04);
        }

        if (engine.sampleResEQ) {
          engine.sampleResEQ.frequency.setTargetAtTime(isOcta ? 165 : isFortDiesel ? 135 : isScorpioDiesel ? 210 : isDefDiesel ? 290 : 180, now, 0.04);
          engine.sampleResEQ.gain.setTargetAtTime(isOcta ? 4.2 : isFortDiesel ? 3.5 : isScorpioDiesel ? 2.6 : isDefDiesel ? (isDecel ? 3.5 : 2.2) : 0, now, 0.04);
        }

        const toneMax = isOcta ? 3900 : isBmwM4 ? (isBmwSport ? 4300 : 3200) : isDefDiesel ? 1950 : isFortDiesel ? 1450 : isScorpioDiesel ? 1680 : 3400;
        const toneBase = isOcta ? 420 : isBmwM4 ? (isBmwSport ? 520 : 440) : isFortDiesel ? 380 : isScorpioDiesel ? 440 : isDefDiesel ? 460 : 520;
        const decelWarm = (isOcta || isSuv4Diesel || isSwift || (isBmwM4 && !isBmwSport)) && isDecel ? 0.76 : 1.0;
        engine.sampleToneFilter.frequency.setTargetAtTime((toneBase + rpmNorm * toneMax * (0.42 + 0.58 * load) * cruiseFactor) * decelWarm, now, 0.045);
        engine.sampleMasterGain.gain.setTargetAtTime(spinAudible ? (isOcta ? 0.68 : isBmwM4 ? (isBmwSport ? 0.74 : 0.62) : 0.64) * limiterMod : 0, now, 0.04);
      }

      // Cross-Plane 4.4L Twin-Turbo V8 Pulsation Layer (adds unmistakable V8 burble & growl to OCTA!)
      if (engine.v8PulseOscA && engine.v8PulseOscB && engine.v8PulseGain) {
        const v8FundHz = (rpm / 60) * 4; // 8-cyl 4-stroke primary firing frequency
        engine.v8PulseOscA.frequency.setTargetAtTime(v8FundHz * 0.5, now, 0.025);
        engine.v8PulseOscB.frequency.setTargetAtTime(v8FundHz * 0.25, now, 0.025);
        engine.v8PulseFilter.frequency.setTargetAtTime(95 + rpmNorm * 280 * (0.5 + 0.5 * load), now, 0.03);
        const v8PulseAmt = (isOcta || (isBullet && !useBulletAudio)) && spinAudible ? ((isBullet ? 0.095 : 0.042) + (isBullet ? 0.095 : 0.068) * load) * (inCabin ? 0.65 : 1.0) * cruiseFactor * limiterMod : 0;
        engine.v8PulseGain.gain.setTargetAtTime(v8PulseAmt, now, 0.035);
      }

      // Legacy synth fallback (muted cleanly to 0 once sample loops finish decoding, and always 0 for Scorpio-N & Fortuner)
      const synthGate = isSplendor ? (useSplendorAudio ? 0 : 0.85) : isMoto ? (useBulletAudio ? 0 : 1.35) : isTractor ? (useTractorAudio ? 0 : 1.10) : (engine.samplesReady || isSuv4Diesel) ? 0 : 1;
      const fireHz = (rpm / 60) * (cyl * 0.5);
      engine.idleOsc.frequency.setTargetAtTime(isV8 ? fireHz * 0.75 : fireHz * 2.0, now, 0.025);
      engine.oscSub.frequency.setTargetAtTime(isV8 ? fireHz * 0.5 : fireHz, now, 0.025);
      engine.oscFund.frequency.setTargetAtTime(fireHz * (isV8 ? 1.5 : 2.0), now, 0.025);
      engine.oscDieselHarm.frequency.setTargetAtTime(fireHz * (isV8 ? 1.0 : 1.5), now, 0.025);

      const maxFilter = isDiesel ? (isI6 ? 720 : 640) : isV8 ? 1550 : 1280;
      engine.idleFilter.frequency.setTargetAtTime(isDiesel ? 145 + rpmNorm * 110 : 175 + rpmNorm * 140, now, 0.03);
      engine.idleGain.gain.setTargetAtTime(synthGate * (spinAudible ? (isV8 ? 0.08 : 0.065) * idleBlend : 0), now, 0.06);
      engine.engFilter.frequency.setTargetAtTime(175 + rpmNorm * maxFilter * (0.40 + 0.60 * load), now, 0.03);
      engine.engGain.gain.setTargetAtTime(synthGate * (spinAudible ? (0.06 + 0.16 * load) * limiterMod : 0), now, 0.06);
      engine.dieselClatterGain.gain.setTargetAtTime(0, now, 0.04);

      // Starter cranking pulse (rhythmic compression cadence)
      if (!isSuv4Diesel && drv.cranking) {
        const crankMod = 0.45 + 0.55 * Math.sin(now * 34);
        engine.starterGain.gain.setTargetAtTime(0.11 * crankMod, now, 0.015);
      } else {
        engine.starterGain.gain.setTargetAtTime(0, now, 0.02);
      }

      // Forced induction: twin-turbo spool air rush (suppressed on Scorpio-N & Fortuner)
      if (!isSuv4Diesel && running && spec.engine.turbo && spec.engine.turbo.enabled && drv.boostBar > 0.18) {
        const boostNorm = M.clamp((drv.boostBar - 0.18) / Math.max(0.4, spec.engine.turbo.maxBoostBar - 0.18), 0, 1.0);
        const spoolAud = boostNorm * M.smoothstep(0.15, 0.55, drv.throttleEffective);
        const pitchBase = isDefDiesel ? (1250 + boostNorm * 950) : isOcta ? (920 + boostNorm * 680) : (1050 + boostNorm * 620);
        const maxWhineGain = isDefDiesel ? 0.0032 : isOcta ? 0.0014 : (isScorpioDiesel && drv.boostBar > 0.45) ? 0.0009 : 0;
        engine.turboVgtOsc.frequency.setTargetAtTime(pitchBase, now, 0.04);
        engine.turboVgtGain.gain.setTargetAtTime(spoolAud * (inCabin ? maxWhineGain * 0.42 : maxWhineGain), now, 0.04);
        engine.turboAirFilter.frequency.setTargetAtTime((isOcta ? 580 : 480) + boostNorm * 480, now, 0.04);
        engine.turboAirGain.gain.setTargetAtTime(boostNorm * (isOcta ? 0.018 : isDefDiesel ? 0.015 : 0.016) * (inCabin ? 0.48 : 1.0), now, 0.04);
      } else {
        engine.turboVgtGain.gain.setTargetAtTime(0, now, 0.05);
        engine.turboAirGain.gain.setTargetAtTime(0, now, 0.05);
      }

      // Subtle wastegate/BOV flutter (suppressed on OCTA & common-rail diesels so throttle lift stays clean)
      if (!isOcta && !isSuv4Diesel && drv.bovTrigger > 0.35 && now - engine.lastBovTime > 0.45) {
        playClick(640, 0.042, inCabin ? 0.016 : 0.032);
        engine.lastBovTime = now;
      }

      // BMW M4 Sport-only condition-driven exhaust pops & bangs (throttle lift-off & downshifts)
      if (isBmwM4 && running && isBmwSport) {
        if ((engine.bmwPrevThrottle || 0) >= 0.35 && drv.throttleEffective < 0.08 && rpm > 3100 && now - (engine.lastBmwPopTime || 0) > 0.38) {
          engine.lastBmwPopTime = now;
          playThud(inCabin ? 0.24 : 0.44);
          setTimeout(() => { try { playThud(inCabin ? 0.18 : 0.34); } catch (_) {} }, 110);
          setTimeout(() => { try { playThud(inCabin ? 0.14 : 0.26); } catch (_) {} }, 230);
        }
      }
      engine.bmwPrevThrottle = drv.throttleEffective;

      // Gear shift acoustic transition (SUV 4-cyl diesels rely on natural RPM drop without synthetic shift boop)
      if (drv.gear !== engine.lastGear) {
        const isUp = drv.gear > engine.lastGear;
        if (isOcta || isDefDiesel || isBmwM4) playDefenderEvent(profileId, "shift", isUp, inCabin);
        else if (!isSuv4Diesel) playThud(0.28);
        if (isBmwSport && !isUp && rpm > 2900 && now - (engine.lastBmwPopTime || 0) > 0.30) {
          engine.lastBmwPopTime = now;
          playThud(inCabin ? 0.22 : 0.42);
        }
        engine.lastGear = drv.gear;
      }

      // Suspension bump / pothole / speed-breaker impact thud
      let maxPulse = 0;
      let totalSlipW = 0;
      let offroadAmt = 0;
      let wetAmt = 0;
      for (let i = 0; i < 4; i++) {
        const w = sim.wheels[i];
        maxPulse = Math.max(maxPulse, w.impactPulse || 0);
        totalSlipW += w.tire.slipPowerW;
        if (w.surfaceType === "dirt" || w.surfaceType === "gravel" || w.surfaceType === "mud" || w.surfaceType === "grass") {
          offroadAmt += 0.25;
        } else if (w.surfaceType === "wet_asphalt") {
          wetAmt += 0.25;
        }
      }
      if (maxPulse > 0.48 && now - engine.lastImpactTime > 0.18) {
        playThud(M.clamp(maxPulse * 0.7, 0.12, 0.75));
        engine.lastImpactTime = now;
      }
      if (sim.lastImpactImpulse > 3.2 && now - engine.lastImpactTime > 0.18) {
        playThud(0.8);
        engine.lastImpactTime = now;
      }

      // Cabin & Exterior Road/Tyre Rolling Hum + Wet spray (muted on Bullet 350 so pure exhaust thump stands out cleanly)
      engine.roadRumbleFilter.frequency.setTargetAtTime(95 + speedNorm * (wetAmt > 0 ? 220 : 120), now, 0.05);
      engine.roadRumbleGain.gain.setTargetAtTime(isMoto ? 0 : (inCabin ? 0.062 : 0.030) * M.clamp(sim.speedKmh / 90, 0, 1) * (1 + wetAmt * 0.65), now, 0.05);

      // Tire scrub on asphalt/concrete (gated below 0.24 slip and kept subtle below engine volume)
      const rawSlip = M.clamp(Math.sqrt(totalSlipW / 28000), 0, 1);
      const slipInt = rawSlip > 0.24 ? (rawSlip - 0.24) / 0.76 : 0;
      const brakeSqueal = sim.controls.brake > 0.5 && sim.speedMps > 4.0 ? 0.005 : 0;
      engine.tireFilter.frequency.setTargetAtTime(M.lerp(820, 1240, slipInt), now, 0.03);
      engine.tireGain.gain.setTargetAtTime(isMoto ? 0 : (slipInt * (1 - 0.7 * offroadAmt) * (1 - 0.35 * wetAmt) * 0.032 + brakeSqueal), now, 0.03);

      engine.gravelFilter.frequency.setTargetAtTime(320 + speedNorm * 580, now, 0.04);
      engine.gravelGain.gain.setTargetAtTime(isMoto ? 0 : ((offroadAmt + wetAmt * 0.45) * M.clamp(sim.speedKmh / 65, 0, 1) * 0.09), now, 0.04);

      // Wind
      engine.windFilter.frequency.setTargetAtTime((inCabin ? 180 : 220) + speedNorm * (inCabin ? 520 : 1100), now, 0.05);
      engine.windGain.gain.setTargetAtTime(isMoto ? 0 : (speedNorm * speedNorm * (inCabin ? 0.085 : 0.145)), now, 0.05);

      // Horn
      engine.hornGain.gain.setTargetAtTime(sim.controls.horn ? 0.18 : 0, now, 0.015);

      // Police Siren (Scorpio S11, Bolero, Endeavour, Creta, Baleno, Thar 2 Door)
      const sirenOn = !!(sim.spec && !sim.spec.isMotorcycle && sim.lighting && sim.lighting.policeSiren);
      if (sirenOn && engine.sirenSampleBuf && engine.masterGain) {
        if (!engine.sirenSampleSrc) {
          const sg = engine.ctx.createGain();
          sg.gain.setValueAtTime(0.01, now);
          sg.gain.setTargetAtTime(0.75, now, 0.03);
          const src = engine.ctx.createBufferSource();
          src.buffer = engine.sirenSampleBuf;
          src.loop = true;
          src.connect(sg).connect(engine.sfxBus || engine.masterGain);
          src.start(0);
          engine.sirenSampleSrc = src;
          engine.sirenSampleGain = sg;
        }
      } else if (engine.sirenSampleSrc) {
        try { engine.sirenSampleSrc.stop(); engine.sirenSampleSrc.disconnect(); } catch (_) {}
        try { if (engine.sirenSampleGain) engine.sirenSampleGain.disconnect(); } catch (_) {}
        engine.sirenSampleSrc = null;
        engine.sirenSampleGain = null;
      }

      // Indicator / Hazard relay click
      const indActive = sim.lighting.leftIndicator || sim.lighting.rightIndicator || sim.lighting.hazards;
      const indOn = indActive && sim.lighting.indicatorPhase < 0.5;
      if (indOn !== engine.lastIndicatorOn) {
        if (indActive) playClick(indOn ? 1400 : 950, 0.015, 0.06);
        engine.lastIndicatorOn = indOn;
      }
    }

    return {
      init,
      setMuted,
      setVolumes,
      getVolumes,
      update,
      isMuted: () => engine.muted,
      isEnabled: () => engine.enabled,
      getDebugState: () => ({
        samplesReady: engine.samplesReady,
        decodedCount: engine.decodedCount,
        sampleFilesCount: SAMPLE_ASSET_MANIFEST.length,
        activeProfile: engine.lastProfileId,
        cabinCutoffHz: engine.cabinFilter ? Math.round(engine.cabinFilter.frequency.value) : 0,
        v8PulseGain: engine.v8PulseGain ? Number(engine.v8PulseGain.gain.value.toFixed(4)) : 0,
        v8SubGain: engine.sampleV8SubGain ? Number(engine.sampleV8SubGain.gain.value.toFixed(4)) : 0,
        dieselIdleGain: engine.sampleDieselIdle ? Number(engine.sampleDieselIdle.gain.gain.value.toFixed(4)) : 0,
        dieselLoadGain: engine.sampleDieselLoad ? Number(engine.sampleDieselLoad.gain.gain.value.toFixed(4)) : 0,
        burbleGain: engine.sampleBurbleGain ? Number(engine.sampleBurbleGain.gain.value.toFixed(4)) : 0,
        turboWhineGain: engine.turboVgtGain ? Number(engine.turboVgtGain.gain.value.toFixed(5)) : 0,
        sampleMasterGain: engine.sampleMasterGain ? Number(engine.sampleMasterGain.gain.value.toFixed(4)) : 0,
        scorpioPreset: "diesel_field",
        scorpioMasterGain: engine.scorpioMasterGain ? Number(engine.scorpioMasterGain.gain.value.toFixed(4)) : 0,
        scorpioHasPrimary: !!engine.scorpioOptSrc,
        bulletHasSamples: !!(engine.bulletIdle && engine.bulletRev),
        bulletMasterGain: engine.bulletMasterGain ? Number(engine.bulletMasterGain.gain.value.toFixed(4)) : 0,
        bulletIdleGain: engine.bulletIdle ? Number(engine.bulletIdle.gain.gain.value.toFixed(4)) : 0,
        bulletRevGain: engine.bulletRev ? Number(engine.bulletRev.gain.gain.value.toFixed(4)) : 0,
        outputRms: (() => {
          if (!engine.analyser || !engine.analyserBuf) return 0;
          engine.analyser.getFloatTimeDomainData(engine.analyserBuf);
          let s = 0;
          for (let i = 0; i < engine.analyserBuf.length; i++) s += engine.analyserBuf[i] * engine.analyserBuf[i];
          return Number(Math.sqrt(s / engine.analyserBuf.length).toFixed(4));
        })(),
      }),
    };
  }

  ApexSim.Audio = {
    createAudioEngine,
  };
})(window);
