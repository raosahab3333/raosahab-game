// Bharat by Vishal Yadav — Limited Unlock All Vehicles Offer (₹199) + Redeem Code UI
// Zero plaintext redeem codes live in frontend code; verification is 100% server-side (/api/redeem + D1).
(function (global) {
  "use strict";

  const ApexSim = (global.ApexSim = global.ApexSim || {});
  const UPI_ID = "rao000@slc";
  const QR_SRC = "assets/ui/unlock_all_qr.jpg?v=470";
  const INSTAGRAM_HANDLE = "@bharatsimulatorbyrao";
  const INSTAGRAM_DM_URL = "https://ig.me/m/bharatsimulatorbyrao";

  let _allVehiclesUnlocked = false;
  let _checkedServer = false;
  let _offerUi = null;
  let _qrModal = null;
  let _redeemModal = null;

  function hasAllVehicles() {
    return _allVehiclesUnlocked === true;
  }

  function applyUnlockedState() {
    if (_offerUi && _offerUi.wrap) {
      _offerUi.wrap.style.display = _allVehiclesUnlocked ? "none" : "flex";
    }
    if (ApexSim.VehicleShop && ApexSim.VehicleShop.updateGarageActionButton) {
      ApexSim.VehicleShop.updateGarageActionButton();
    }
  }

  async function syncEntitlement() {
    if (typeof location !== "undefined" && (location.hostname === "127.0.0.1" || location.hostname === "localhost")) {
      _checkedServer = true;
      return _allVehiclesUnlocked;
    }
    try {
      const res = await fetch("/api/redeem", { cache: "no-store" });
      if (res && res.ok) {
        const data = await res.json();
        _checkedServer = true;
        if (data && data.ok && data.allVehiclesUnlocked === true) {
          _allVehiclesUnlocked = true;
          applyUnlockedState();
        }
      }
    } catch (_) {}
    return _allVehiclesUnlocked;
  }

  function copyText(text) {
    if (global.navigator && global.navigator.clipboard && global.navigator.clipboard.writeText) {
      return global.navigator.clipboard.writeText(text).then(() => true).catch(() => fallbackCopy(text));
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function fallbackCopy(text) {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;left:-9999px;top:-9999px;opacity:0;";
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, text.length);
      const ok = !!(document.execCommand && document.execCommand("copy"));
      document.body.removeChild(ta);
      return ok;
    } catch (_) {
      return false;
    }
  }

  function injectStyles() {
    if (document.getElementById("bharat-offer-styles")) return;
    const st = document.createElement("style");
    st.id = "bharat-offer-styles";
    st.textContent = `
      @keyframes bharatGoldGlow{0%,100%{box-shadow:0 0 12px rgba(245,158,11,.28),inset 0 0 10px rgba(251,191,36,.08);}50%{box-shadow:0 0 22px rgba(251,191,36,.52),inset 0 0 14px rgba(251,191,36,.16);}}
      @keyframes bharatOfferShine{0%{transform:translateX(-120%) skewX(-20deg);}100%{transform:translateX(220%) skewX(-20deg);}}
      @keyframes bharatOfferIn{from{opacity:0;transform:translateY(-6px) scale(.97);}to{opacity:1;transform:translateY(0) scale(1);}}
      #bharat-offer-wrap{display:flex;flex-direction:column;gap:5px;margin-top:8px;max-width:210px;pointer-events:auto;position:relative;z-index:30;animation:bharatOfferIn .35s ease-out;}
      #bharat-offer-card{position:relative;overflow:hidden;border:1px solid rgba(251,191,36,.6);border-radius:10px;padding:7px 10px;background:linear-gradient(135deg,rgba(24,20,12,.92),rgba(12,15,24,.94));color:#fef3c7;text-align:left;cursor:pointer;pointer-events:auto;touch-action:manipulation;animation:bharatGoldGlow 2.8s ease-in-out infinite;}
      #bharat-offer-card::after{content:"";position:absolute;top:0;bottom:0;left:0;width:45%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.16),transparent);animation:bharatOfferShine 3.6s ease-in-out infinite;pointer-events:none;}
      .bof-badge{display:inline-block;font:800 8px/1 -apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;letter-spacing:.08em;padding:2px 5px;border-radius:4px;background:rgba(245,158,11,.24);color:#fbbf24;border:1px solid rgba(251,191,36,.45);margin-bottom:3px;}
      .bof-title{font:800 11px/1.15 -apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;letter-spacing:.04em;color:#fff;}
      .bof-price{display:flex;align-items:baseline;gap:6px;margin-top:3px;}
      .bof-old{font:600 10px/1 sans-serif;color:#94a3b8;text-decoration:line-through;}
      .bof-new{font:800 14px/1 sans-serif;color:#fbbf24;}
      .bof-sub{font:500 9px/1.2 sans-serif;color:#cbd5e1;margin-top:2px;opacity:.9;}
      #btn-open-redeem{padding:5px 9px;border-radius:8px;border:1px solid rgba(251,191,36,.38);background:rgba(15,23,42,.82);color:#fde68a;font:700 10px/1 -apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;letter-spacing:.06em;cursor:pointer;pointer-events:auto;touch-action:manipulation;text-align:center;}
      .bof-modal-ov{position:fixed;inset:0;z-index:14500;background:rgba(4,7,14,.78);backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px);display:none;align-items:center;justify-content:center;padding:16px;pointer-events:auto;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;}
      .bof-modal-ov.is-open{display:flex;}
      .bof-modal-card{width:100%;max-width:350px;max-height:90vh;overflow-y:auto;background:linear-gradient(180deg,rgba(20,24,36,.98),rgba(10,13,22,.98));border:1px solid rgba(251,191,36,.42);border-radius:16px;padding:18px;color:#f8fafc;box-shadow:0 24px 60px rgba(0,0,0,.6);text-align:center;}
      .bof-qr-img{width:176px;height:176px;object-fit:contain;border-radius:12px;background:#fff;padding:8px;margin:10px auto;display:block;}
      .bof-steps{margin:10px 0 0;padding:12px 12px 12px 28px;border-radius:10px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);text-align:left;font-size:12px;line-height:1.55;color:#cbd5e1;}
      .bof-input{width:100%;box-sizing:border-box;padding:11px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.22);background:rgba(2,6,23,.85);color:#fff;font:700 13px/1 ui-monospace,SFMono-Regular,Consolas,monospace;letter-spacing:.08em;text-align:center;text-transform:uppercase;margin:12px 0;}
      .bof-btn-gold{padding:11px 14px;border-radius:10px;border:none;background:linear-gradient(135deg,#f59e0b,#d97706);color:#0f172a;font:800 12px/1 sans-serif;letter-spacing:.05em;cursor:pointer;touch-action:manipulation;}
      .bof-btn-sec{padding:10px 14px;border-radius:10px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08);color:#e2e8f0;font:700 12px/1 sans-serif;cursor:pointer;touch-action:manipulation;}
    `;
    document.head.appendChild(st);
  }

  function openQrModal() {
    injectStyles();
    if (!_qrModal) {
      const ov = document.createElement("div");
      ov.id = "bharat-offer-qr-modal";
      ov.className = "bof-modal-ov";
      ov.innerHTML = `
        <div class="bof-modal-card">
          <div class="bof-badge">LIMITED OFFER &bull; ONLY 10 REDEEM CODES</div>
          <h2 style="margin:4px 0 4px;font-size:18px;font-weight:800;color:#fff;">Unlock All Vehicles</h2>
          <div style="display:flex;align-items:baseline;justify-content:center;gap:8px;margin-bottom:6px;">
            <span style="font-size:14px;color:#94a3b8;text-decoration:line-through;">&#8377;499</span>
            <span style="font-size:24px;font-weight:900;color:#fbbf24;">&#8377;199</span>
          </div>
          <img src="${QR_SRC}" alt="UPI QR Code (${UPI_ID})" class="bof-qr-img" decoding="async" />
          <div style="display:flex;align-items:center;justify-content:center;gap:8px;margin-top:6px;">
            <code style="padding:5px 10px;border-radius:8px;background:rgba(255,255,255,.08);color:#fde68a;font:700 13px/1 ui-monospace,monospace;">${UPI_ID}</code>
            <button type="button" id="bof-copy-upi" class="bof-btn-sec" style="padding:6px 10px;font-size:10px;">COPY UPI ID</button>
          </div>
          <ol class="bof-steps">
            <li>Scan the QR code.</li>
            <li>Pay &#8377;199.</li>
            <li>Take a screenshot of successful payment.</li>
            <li>Send the payment screenshot to our Instagram account (<strong>${INSTAGRAM_HANDLE}</strong>).</li>
            <li>After manual payment verification, receive a redeem code.</li>
            <li>Enter the redeem code in the game to unlock all vehicles.</li>
          </ol>
          <p style="font-size:11px;color:#fbbf24;margin:10px 0 12px;line-height:1.4;">Payment does not automatically unlock vehicles. Unlocking happens after entering a valid redeem code.</p>
          <a id="bof-dm-insta" href="${INSTAGRAM_DM_URL}" target="_blank" rel="noopener noreferrer" style="display:block;width:100%;box-sizing:border-box;padding:11px 14px;border-radius:10px;background:linear-gradient(135deg,#e1306c,#f56040,#fcaf45);color:#fff;font:800 12px/1 sans-serif;letter-spacing:.05em;text-decoration:none;text-align:center;margin-bottom:8px;touch-action:manipulation;">DM ON INSTAGRAM (${INSTAGRAM_HANDLE})</a>
          <div style="display:flex;gap:8px;">
            <button type="button" id="bof-qr-redeem" class="bof-btn-gold" style="flex:1;">ENTER REDEEM CODE</button>
            <button type="button" id="bof-qr-close" class="bof-btn-sec">CLOSE</button>
          </div>
        </div>
      `;
      document.body.appendChild(ov);
      ov.querySelector("#bof-qr-close").addEventListener("click", () => ov.classList.remove("is-open"));
      ov.addEventListener("click", (e) => { if (e.target === ov) ov.classList.remove("is-open"); });
      ov.querySelector("#bof-qr-redeem").addEventListener("click", () => {
        ov.classList.remove("is-open");
        openRedeemModal();
      });
      const copyBtn = ov.querySelector("#bof-copy-upi");
      copyBtn.addEventListener("click", () => {
        copyText(UPI_ID).then((ok) => {
          copyBtn.textContent = ok ? "COPIED" : "FAILED";
          setTimeout(() => { copyBtn.textContent = "COPY UPI ID"; }, 1800);
        });
      });
      _qrModal = ov;
    }
    _qrModal.classList.add("is-open");
  }

  function openRedeemModal() {
    injectStyles();
    if (!_redeemModal) {
      const ov = document.createElement("div");
      ov.id = "bharat-redeem-modal";
      ov.className = "bof-modal-ov";
      ov.innerHTML = `
        <div class="bof-modal-card">
          <div class="bof-badge">UNLOCK ALL VEHICLES</div>
          <h2 style="margin:6px 0 4px;font-size:18px;font-weight:800;color:#fff;">REDEEM YOUR CODE</h2>
          <p style="font-size:12px;color:#94a3b8;margin:0;">Enter your one-time redeem code below.</p>
          <input id="bof-redeem-input" class="bof-input" type="text" placeholder="BHARAT-XXXX-XXXX-XXXX" maxlength="21" autocomplete="off" spellcheck="false" />
          <div id="bof-redeem-msg" style="min-height:18px;font-size:12px;margin-bottom:10px;line-height:1.4;"></div>
          <div style="display:flex;gap:8px;">
            <button type="button" id="bof-redeem-submit" class="bof-btn-gold" style="flex:1;">REDEEM</button>
            <button type="button" id="bof-redeem-close" class="bof-btn-sec">CLOSE</button>
          </div>
        </div>
      `;
      document.body.appendChild(ov);
      const input = ov.querySelector("#bof-redeem-input");
      const msg = ov.querySelector("#bof-redeem-msg");
      const submitBtn = ov.querySelector("#bof-redeem-submit");
      ov.querySelector("#bof-redeem-close").addEventListener("click", () => ov.classList.remove("is-open"));
      ov.addEventListener("click", (e) => { if (e.target === ov) ov.classList.remove("is-open"); });
      submitBtn.addEventListener("click", async () => {
        const code = (input.value || "").trim().toUpperCase();
        if (!code) {
          msg.style.color = "#f87171";
          msg.textContent = "Invalid redeem code.";
          return;
        }
        submitBtn.disabled = true;
        submitBtn.textContent = "CHECKING...";
        msg.style.color = "#93c5fd";
        msg.textContent = "Verifying code...";
        try {
          const res = await fetch("/api/redeem", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ code }),
          });
          const data = await res.json().catch(() => ({}));
          if (res.ok && data && data.ok && data.allVehiclesUnlocked) {
            _allVehiclesUnlocked = true;
            msg.style.color = "#4ade80";
            msg.textContent = "Congratulations! All vehicles have been unlocked permanently.";
            applyUnlockedState();
          } else {
            msg.style.color = "#f87171";
            msg.textContent = (data && data.error) || "Unable to verify code. Please try again.";
          }
        } catch (_) {
          msg.style.color = "#f87171";
          msg.textContent = "Unable to verify code. Please try again.";
        } finally {
          submitBtn.disabled = false;
          submitBtn.textContent = "REDEEM";
        }
      });
      _redeemModal = ov;
    }
    _redeemModal.classList.add("is-open");
  }

  function mountGarageOffer() {
    if (document.getElementById("bharat-offer-wrap")) return;
    const anchor = document.getElementById("lux-veh-specs");
    if (!anchor || !anchor.parentNode) return;
    injectStyles();
    const wrap = document.createElement("div");
    wrap.id = "bharat-offer-wrap";
    wrap.innerHTML = `
      <button type="button" id="bharat-offer-card">
        <div class="bof-badge">LIMITED OFFER &bull; 10 CODES</div>
        <div class="bof-title">UNLOCK ALL VEHICLES</div>
        <div class="bof-price"><span class="bof-old">&#8377;499</span><span class="bof-new">&#8377;199</span></div>
        <div class="bof-sub">Unlock every vehicle with one purchase</div>
      </button>
      <button type="button" id="btn-open-redeem">REDEEM CODE</button>
    `;
    anchor.parentNode.appendChild(wrap);
    wrap.querySelector("#bharat-offer-card").addEventListener("click", openQrModal);
    wrap.querySelector("#btn-open-redeem").addEventListener("click", openRedeemModal);
    _offerUi = { wrap };
    if (_allVehiclesUnlocked) applyUnlockedState();
  }

  function init() {
    mountGarageOffer();
    syncEntitlement();
  }

  if (global.document) {
    if (global.document.readyState === "loading") {
      global.document.addEventListener("DOMContentLoaded", init, { once: true });
    } else {
      init();
    }
  }

  ApexSim.UnlockOffer = {
    hasAllVehicles,
    isChecked: () => _checkedServer,
    syncEntitlement,
    openQrModal,
    openRedeemModal,
  };
})(window);
