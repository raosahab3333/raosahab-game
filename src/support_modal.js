(function (global) {
  "use strict";

  const ApexSim = (global.ApexSim = global.ApexSim || {});
  const UPI_ID = "rao000@slc";
  const QR_SRC = "assets/ui/upi_qr.png";

  function buildModal() {
    let overlay = document.getElementById("support-modal-overlay");
    if (overlay) return overlay;

    overlay = document.createElement("div");
    overlay.id = "support-modal-overlay";
    overlay.className = "support-modal-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-labelledby", "support-modal-title");
    overlay.setAttribute("aria-hidden", "true");

    overlay.innerHTML = [
      '<div class="support-modal-card" role="document">',
      '  <div id="support-modal-title" class="support-modal-title"><span class="support-heart">&#9829;</span> SUPPORT DEVELOPMENT</div>',
      '  <p class="support-modal-desc">Enjoying the game? Your support helps me improve and build more features. Every contribution is appreciated!</p>',
      '  <div class="support-qr-wrap">',
      `    <img src="${QR_SRC}" alt="UPI QR Code (${UPI_ID})" class="support-qr-img" decoding="async" />`,
      '  </div>',
      '  <div class="support-upi-row">',
      '    <span class="support-upi-label">UPI ID:</span>',
      `    <code id="support-upi-id" class="support-upi-value">${UPI_ID}</code>`,
      '  </div>',
      '  <div class="support-modal-actions">',
      '    <button id="btn-support-copy" class="support-copy-btn" type="button">COPY UPI ID</button>',
      '    <button id="btn-support-close" class="support-close-btn" type="button">Maybe Later</button>',
      '  </div>',
      '</div>',
    ].join("\n");

    document.body.appendChild(overlay);
    return overlay;
  }

  function copyText(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      return navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
    }
    return fallbackCopy(text);
  }

  function fallbackCopy(text) {
    return new Promise((resolve) => {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      ta.style.pointerEvents = "none";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); } catch (_) {}
      document.body.removeChild(ta);
      resolve();
    });
  }

  function initSupportModal() {
    const overlay = buildModal();
    const copyBtn = document.getElementById("btn-support-copy");
    const closeBtn = document.getElementById("btn-support-close");
    let copyTimer = null;

    function openModal() {
      overlay.classList.add("is-open");
      overlay.setAttribute("aria-hidden", "false");
    }

    function closeModal() {
      overlay.classList.remove("is-open");
      overlay.setAttribute("aria-hidden", "true");
    }

    if (copyBtn) {
      copyBtn.addEventListener("click", () => {
        copyText(UPI_ID).then(() => {
          copyBtn.textContent = "COPIED!";
          copyBtn.classList.add("is-copied");
          if (copyTimer) clearTimeout(copyTimer);
          copyTimer = setTimeout(() => {
            copyBtn.textContent = "COPY UPI ID";
            copyBtn.classList.remove("is-copied");
          }, 1800);
        });
      });
    }

    if (closeBtn) {
      closeBtn.addEventListener("click", closeModal);
    }

    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) closeModal();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && overlay.classList.contains("is-open")) {
        e.preventDefault();
        e.stopPropagation();
        closeModal();
      }
    });

    ["btn-support-start", "btn-support-veh", "btn-support-pause"].forEach((id) => {
      const btn = document.getElementById(id);
      if (btn) btn.addEventListener("click", openModal);
    });

    ApexSim.SupportModal = { open: openModal, close: closeModal, upiId: UPI_ID };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initSupportModal);
  } else {
    initSupportModal();
  }
})(window);
