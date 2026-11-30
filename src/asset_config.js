// Single Asset-Base Configuration for Cloudflare R2, Cloudflare Pages, and GitHub Pages
(function (global) {
  "use strict";

  const ApexSim = (global.ApexSim = global.ApexSim || {});

  // Set R2_BASE to your public R2 custom domain or r2.dev URL (no trailing slash), e.g.:
  //   "https://assets.yourdomain.com" or "https://pub-xxxxxxxx.r2.dev"
  // Leave empty ("") to load assets from relative origin / jsDelivr fallback.
  const R2_BASE = "";

  function cleanRel(path) {
    return String(path || "").replace(/^\/+/, "");
  }

  function resolve(relPath, useR2) {
    const clean = cleanRel(relPath);
    if (useR2 && R2_BASE) {
      return `${R2_BASE.replace(/\/+$/, "")}/${clean}`;
    }
    return clean;
  }

  ApexSim.AssetConfig = {
    R2_BASE,
    resolve,
  };
})(window);
