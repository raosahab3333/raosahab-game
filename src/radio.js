(function (global) {
  "use strict";

  const ApexSim = (global.ApexSim = global.ApexSim || {});

  const STORAGE_STATION_KEY = "bharatdrive_radio_station_v1";
  const STORAGE_VOLUME_KEY = "bharatdrive_radio_volume_v1";
  const STORAGE_MUTED_KEY = "bharatdrive_radio_muted_v1";
  const STREAM_TIMEOUT_MS = 12000;

  // Curated genuine Indian radio streams verified via browser <audio> playback
  const RADIO_STATIONS = [
    {
      id: "hindi_gold",
      name: "Hindi Gold Radio",
      genre: "Hindi Classics",
      url: "https://azuracast.vibesounds.in:8010/radio.mp3",
    },
    {
      id: "bollywood_gaane_purane",
      name: "Bollywood Gaane Purane",
      genre: "Hindi Classics",
      url: "https://stream.zeno.fm/6n6ewddtad0uv",
    },
    {
      id: "nostalgic_90s",
      name: "Nostalgic Bollywood 90s",
      genre: "90s Bollywood",
      url: "https://www.desizoneradio.com/relay3",
    },
    {
      id: "mixify_90s",
      name: "Mixify 90's Hits",
      genre: "90s Bollywood",
      url: "https://server.mixify.in/listen/listen/radio.mp3",
    },
    {
      id: "retro_90s",
      name: "Radio Retro 90s",
      genre: "90s Bollywood",
      url: "https://stream-143.zeno.fm/fdgs82xkzhhvv",
    },
    {
      id: "kishore_kumar",
      name: "Kishore Kumar Radio",
      genre: "Kishore Kumar",
      url: "https://stream.zeno.fm/0ghtfp8ztm0uv",
    },
    {
      id: "mohammed_rafi",
      name: "Mohammed Rafi Radio",
      genre: "Mohammed Rafi",
      url: "https://stream.zeno.fm/6yqvumgfxtzuv",
    },
    {
      id: "lata_mangeshkar",
      name: "Lata Mangeshkar Radio",
      genre: "Lata Mangeshkar",
      url: "https://stream.zeno.fm/87xam8pf7tzuv",
    },
    {
      id: "gazal_radio",
      name: "Gazal Radio",
      genre: "Ghazals",
      url: "https://streaming.webhostnepal.com/8018/stream",
    },
    {
      id: "goldy_evergreen",
      name: "Goldy Evergreen",
      genre: "Old Hindi Songs",
      url: "https://stream.zeno.fm/n2fd0edh9k8uv",
    },
    {
      id: "mixify_evergreen",
      name: "Mixify Evergreen",
      genre: "Old Hindi Songs",
      url: "https://server.mixify.in/listen/evergreen/radio.mp3",
    },
    {
      id: "mirchi_top20",
      name: "Mirchi Top 20",
      genre: "Modern Indian",
      url: "https://drive.uber.radio/uber/bollywoodnow/icecast.audio",
    },
    {
      id: "mixify_modern",
      name: "Mixify Hindi Hits",
      genre: "Modern Indian",
      url: "https://server.mixify.in/listen/new_hits/radio.mp3",
    },
    {
      id: "bollywood_2010s",
      name: "Bollywood 2010's",
      genre: "Modern Indian",
      url: "https://drive.uber.radio/uber/bollywood2010s/icecast.audio",
    },
    {
      id: "punjabi_haryanvi_dj",
      name: "Punjabi Haryanvi DJ",
      genre: "Haryanvi & Punjabi",
      url: "https://stream.zeno.fm/ryektectsf9uv",
    },
    {
      id: "sidhu_moose_wala",
      name: "Sidhu Moose Wala Radio",
      genre: "Punjabi Hip-Hop",
      url: "https://stream.zeno.fm/e5hahqs7twzuv",
    },
    {
      id: "punjabi_virsa",
      name: "Radio Punjabi Virsa",
      genre: "Punjabi",
      url: "https://node-15.zeno.fm/vpak30btzwzuv",
    },
    {
      id: "risham_punjabi",
      name: "Radio Risham Punjabi",
      genre: "Punjabi",
      url: "https://stream.zeno.fm/4pd041xv1a0uv",
    },
    {
      id: "bol_punjabi",
      name: "Bol Punjabi Radio",
      genre: "Punjabi",
      url: "https://bolpunjabi-ekamsoftware.radioca.st/stream",
    },
    {
      id: "dreamzz_punjabi",
      name: "Dreamzz Punjabi Radio",
      genre: "Punjabi",
      url: "https://c7.radioboss.fm/stream/52",
    },
    {
      id: "old_punjabi_songs",
      name: "Old Punjabi Songs",
      genre: "Old Punjabi",
      url: "https://stream.zeno.fm/1hv8up0ww8quv",
    },
  ];

  function loadStoredStationIndex() {
    try {
      const savedId = global.localStorage.getItem(STORAGE_STATION_KEY);
      if (savedId) {
        const idx = RADIO_STATIONS.findIndex((s) => s.id === savedId);
        if (idx >= 0) return idx;
      }
    } catch (_) {}
    return 0;
  }

  function loadStoredVolume() {
    try {
      const raw = global.localStorage.getItem(STORAGE_VOLUME_KEY);
      if (raw !== null) {
        const n = Number(raw);
        if (Number.isFinite(n)) return Math.min(1, Math.max(0, n));
      }
    } catch (_) {}
    return 0.7;
  }

  function loadStoredMuted() {
    try {
      return global.localStorage.getItem(STORAGE_MUTED_KEY) === "1";
    } catch (_) {}
    return false;
  }

  function saveStationId(id) {
    try {
      global.localStorage.setItem(STORAGE_STATION_KEY, id);
    } catch (_) {}
  }

  function saveVolume(vol) {
    try {
      global.localStorage.setItem(STORAGE_VOLUME_KEY, String(vol));
    } catch (_) {}
  }

  function saveMuted(muted) {
    try {
      global.localStorage.setItem(STORAGE_MUTED_KEY, muted ? "1" : "0");
    } catch (_) {}
  }

  function createRadioEngine() {
    const audioEl = new Audio();
    audioEl.preload = "none";

    let stationIndex = loadStoredStationIndex();
    let volume = loadStoredVolume();
    let muted = loadStoredMuted();
    let status = "off"; // "off" | "buffering" | "live" | "error" | "blocked"
    let statusText = "OFF";
    let errorMessage = "";
    let wantPlaying = false;
    let requestSeq = 0;
    let connectTimer = null;
    let customTestUrl = null;
    const listeners = new Set();

    audioEl.volume = volume;
    audioEl.muted = muted;

    function clearConnectTimer() {
      if (connectTimer !== null) {
        global.clearTimeout(connectTimer);
        connectTimer = null;
      }
    }

    function currentStation() {
      return RADIO_STATIONS[stationIndex] || RADIO_STATIONS[0];
    }

    function getState() {
      const st = currentStation();
      return {
        stations: RADIO_STATIONS,
        stationIndex,
        station: st,
        status,
        statusText,
        errorMessage,
        playing: status === "live",
        wantPlaying,
        volume,
        muted,
        audioPaused: audioEl.paused,
        currentSrc: audioEl.currentSrc || audioEl.src || "",
      };
    }

    function notify() {
      const snap = getState();
      listeners.forEach((fn) => {
        try {
          fn(snap);
        } catch (_) {}
      });
    }

    function setStatus(nextStatus, nextText, errMsg) {
      status = nextStatus;
      statusText = nextText;
      errorMessage = errMsg || "";
      notify();
    }

    function abortCurrentStream() {
      clearConnectTimer();
      try {
        audioEl.pause();
        audioEl.removeAttribute("src");
        audioEl.load();
      } catch (_) {}
    }

    function startCurrentStream() {
      const seq = ++requestSeq;
      const st = currentStation();
      const targetUrl = customTestUrl || st.url;
      wantPlaying = true;
      clearConnectTimer();
      setStatus("buffering", "BUFFERING", "");

      connectTimer = global.setTimeout(() => {
        if (seq !== requestSeq || !wantPlaying) return;
        if (status === "buffering") {
          wantPlaying = false;
          abortCurrentStream();
          setStatus("error", "UNAVAILABLE", "Stream timed out");
        }
      }, STREAM_TIMEOUT_MS);

      try {
        audioEl.pause();
        audioEl.src = targetUrl;
        audioEl.volume = volume;
        audioEl.muted = muted;
        audioEl.load();
        const playPromise = audioEl.play();
        if (playPromise && typeof playPromise.catch === "function") {
          playPromise.catch((err) => {
            if (seq !== requestSeq) return;
            clearConnectTimer();
            if (err && err.name === "NotAllowedError") {
              wantPlaying = false;
              setStatus("blocked", "TAP PLAY", "Browser blocked autoplay");
            } else if (err && err.name === "AbortError") {
              // Replaced cleanly by another play/stop request
            } else if (wantPlaying) {
              wantPlaying = false;
              setStatus("error", "UNAVAILABLE", (err && err.message) || "Stream unavailable");
            }
          });
        }
      } catch (err) {
        if (seq === requestSeq) {
          clearConnectTimer();
          wantPlaying = false;
          setStatus("error", "UNAVAILABLE", (err && err.message) || "Stream failed to start");
        }
      }
    }

    audioEl.addEventListener("waiting", () => {
      if (wantPlaying && status !== "error") {
        setStatus("buffering", "BUFFERING", "");
      }
    });

    audioEl.addEventListener("playing", () => {
      clearConnectTimer();
      if (wantPlaying) {
        setStatus("live", "LIVE", "");
      }
    });

    audioEl.addEventListener("canplay", () => {
      if (wantPlaying && !audioEl.paused) {
        clearConnectTimer();
        setStatus("live", "LIVE", "");
      }
    });

    audioEl.addEventListener("timeupdate", () => {
      if (wantPlaying && status === "buffering" && !audioEl.paused && audioEl.readyState >= 3) {
        clearConnectTimer();
        setStatus("live", "LIVE", "");
      }
    });

    audioEl.addEventListener("pause", () => {
      clearConnectTimer();
      if (!wantPlaying && status !== "error" && status !== "blocked") {
        setStatus("off", "OFF", "");
      }
    });

    audioEl.addEventListener("ended", () => {
      clearConnectTimer();
      if (wantPlaying) {
        wantPlaying = false;
        setStatus("error", "UNAVAILABLE", "Stream ended");
      }
    });

    audioEl.addEventListener("error", () => {
      clearConnectTimer();
      if (!audioEl.getAttribute("src")) return;
      wantPlaying = false;
      const code = audioEl.error ? audioEl.error.code : 0;
      setStatus("error", "UNAVAILABLE", `Stream error (${code || "network"})`);
    });

    function play() {
      startCurrentStream();
    }

    function pause() {
      ++requestSeq;
      wantPlaying = false;
      abortCurrentStream();
      setStatus("off", "OFF", "");
    }

    function togglePlay() {
      if (wantPlaying || status === "live" || status === "buffering") {
        pause();
      } else {
        play();
      }
    }

    function selectStationByIndex(idx, autoPlayIfActive) {
      const len = RADIO_STATIONS.length;
      if (!len) return;
      stationIndex = ((idx % len) + len) % len;
      customTestUrl = null;
      saveStationId(currentStation().id);
      const shouldStart = autoPlayIfActive !== undefined ? !!autoPlayIfActive : (wantPlaying || status === "live" || status === "buffering");
      if (shouldStart) {
        startCurrentStream();
      } else {
        ++requestSeq;
        wantPlaying = false;
        abortCurrentStream();
        setStatus("off", "OFF", "");
      }
    }

    function selectStation(idOrIndex, autoPlayIfActive) {
      if (typeof idOrIndex === "number") {
        selectStationByIndex(idOrIndex, autoPlayIfActive);
        return;
      }
      const idx = RADIO_STATIONS.findIndex((s) => s.id === idOrIndex);
      if (idx >= 0) selectStationByIndex(idx, autoPlayIfActive);
    }

    function nextStation() {
      selectStationByIndex(stationIndex + 1, wantPlaying || status === "live" || status === "buffering" || status === "error");
    }

    function prevStation() {
      selectStationByIndex(stationIndex - 1, wantPlaying || status === "live" || status === "buffering" || status === "error");
    }

    function setVolume(vol) {
      const v = Math.min(1, Math.max(0, Number(vol)));
      if (!Number.isFinite(v)) return;
      volume = v;
      if (v > 0 && muted) {
        muted = false;
        audioEl.muted = false;
        saveMuted(false);
      }
      audioEl.volume = volume;
      saveVolume(volume);
      notify();
    }

    function setMuted(m) {
      muted = !!m;
      audioEl.muted = muted;
      saveMuted(muted);
      notify();
    }

    function toggleMute() {
      setMuted(!muted);
    }

    // Allows automated verification of error handling without modifying station catalog
    function _setTestStreamUrl(url) {
      customTestUrl = url || null;
    }

    function subscribe(fn) {
      if (typeof fn !== "function") return () => {};
      listeners.add(fn);
      fn(getState());
      return () => listeners.delete(fn);
    }

    return {
      getStations: () => RADIO_STATIONS,
      getState,
      play,
      pause,
      togglePlay,
      selectStation,
      nextStation,
      prevStation,
      setVolume,
      setMuted,
      toggleMute,
      subscribe,
      _setTestStreamUrl,
    };
  }

  ApexSim.Radio = {
    RADIO_STATIONS,
    createRadioEngine,
  };
})(window);
