(function (global) {
  "use strict";

  const ApexSim = (global.ApexSim = global.ApexSim || {});
  const STORAGE_KEY = "bharatdrive_bgm_v1";
  const TRACK_URL = "assets/audio/bgm_sohne_lagde.mp3";

  let state = { enabled: true, volume: 0.5 };
  try {
    const raw = global.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        if (parsed.enabled !== undefined) state.enabled = !!parsed.enabled;
        if (parsed.volume !== undefined && isFinite(Number(parsed.volume))) {
          state.volume = Math.max(0, Math.min(1, Number(parsed.volume)));
        }
      }
    }
  } catch (_) {}

  function saveState() {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  let audioEl = null;
  let inMenuContext = true;
  let fadeRaf = null;
  let targetFadeVol = state.volume;
  let loadFailed = false;

  function ensureAudio() {
    if (audioEl) return audioEl;
    if (typeof Audio === "undefined") return null;
    try {
      audioEl = new Audio(TRACK_URL);
      audioEl.loop = true;
      audioEl.preload = "auto";
      audioEl.volume = 0;
      audioEl.addEventListener("error", () => {
        loadFailed = true;
      }, { once: true });
    } catch (_) {
      audioEl = null;
    }
    return audioEl;
  }

  function cancelFade() {
    if (fadeRaf !== null) {
      cancelAnimationFrame(fadeRaf);
      fadeRaf = null;
    }
  }

  function fadeTo(targetVol, durationMs, pauseAfter) {
    const el = ensureAudio();
    if (!el) return;
    cancelFade();
    targetFadeVol = Math.max(0, Math.min(1, targetVol));
    const startVol = el.volume;
    if (durationMs <= 0 || Math.abs(startVol - targetFadeVol) < 0.005) {
      el.volume = targetFadeVol;
      if (pauseAfter && !el.paused) el.pause();
      return;
    }
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / durationMs);
      const eased = 1 - Math.pow(1 - p, 2);
      el.volume = Math.max(0, Math.min(1, startVol + (targetFadeVol - startVol) * eased));
      if (p < 1) {
        fadeRaf = requestAnimationFrame(step);
      } else {
        fadeRaf = null;
        el.volume = targetFadeVol;
        if (pauseAfter && !el.paused) el.pause();
      }
    };
    fadeRaf = requestAnimationFrame(step);
  }

  function enterMenuContext() {
    inMenuContext = true;
    if (!state.enabled || loadFailed) return;
    const el = ensureAudio();
    if (!el) return;
    if (!el.paused) {
      fadeTo(state.volume, 350, false);
      return;
    }
    el.volume = 0;
    try {
      const p = el.play();
      if (p && typeof p.then === "function") {
        p.then(() => {
          if (inMenuContext && state.enabled) {
            fadeTo(state.volume, 500, false);
          } else {
            el.pause();
          }
        }).catch(() => {});
      } else {
        fadeTo(state.volume, 500, false);
      }
    } catch (_) {}
  }

  function unlockAutoplay() {
    if (inMenuContext && state.enabled) {
      enterMenuContext();
    }
  }

  function enterDrivingGameplay() {
    inMenuContext = false;
    const el = ensureAudio();
    if (!el || el.paused) return;
    fadeTo(0, 480, true);
  }

  function setEnabled(enabled) {
    state.enabled = !!enabled;
    saveState();
    const el = ensureAudio();
    if (!state.enabled) {
      if (el && !el.paused) fadeTo(0, 300, true);
    } else if (inMenuContext) {
      enterMenuContext();
    }
  }

  function setVolume(vol) {
    const v = Math.max(0, Math.min(1, Number(vol) || 0));
    state.volume = v;
    saveState();
    const el = ensureAudio();
    if (el && state.enabled && inMenuContext && !el.paused) {
      fadeTo(v, 140, false);
    }
  }

  function getState() {
    return {
      enabled: state.enabled,
      volume: state.volume,
      inMenuContext,
      paused: audioEl ? audioEl.paused : true,
      currentTime: audioEl ? audioEl.currentTime : 0,
      loadFailed,
    };
  }

  // Attempt autoplay immediately on open, and unlock on first user gesture if blocked
  const onFirstGesture = () => {
    unlockAutoplay();
  };
  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", enterMenuContext, { once: true });
    } else {
      enterMenuContext();
    }
    document.addEventListener("pointerdown", onFirstGesture, { once: true, passive: true });
    document.addEventListener("keydown", onFirstGesture, { once: true, passive: true });
  }

  ApexSim.BGM = {
    enterMenuContext,
    unlockAutoplay,
    enterDrivingGameplay,
    setEnabled,
    setVolume,
    getState,
  };
})(window);
