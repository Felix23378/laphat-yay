import { SITE_CONFIG } from "../data/config.js";
import { TRANSLATIONS } from "./i18n.js?v=page-name";
import { decodeResourcePayload, isSafeHttpUrl } from "./codec.js";
import { teaAnalytics } from "./tea-analytics.js?v=1";

const analytics = teaAnalytics();

const state = {
  lang: loadInitialLang(),
  step: "landing", // "landing" | "kpay" | "download" | "error"
  downloadOrigin: "free", // "supporter" | "free"
  selectedPresetId: SITE_CONFIG.teaPresets[0]?.id || "cup-1",
  resource: null,
};

let toastTimer = null;

function loadInitialLang() {
  const params = new URLSearchParams(window.location.search);
  const urlLang = params.get("lang");
  if (urlLang === "my" || urlLang === "en") return urlLang;

  try {
    const saved = localStorage.getItem("laphat_yay_lang");
    if (saved === "my" || saved === "en") return saved;
  } catch {
    // Ignore storage errors in restricted webviews
  }
  return SITE_CONFIG.defaultLang || "my";
}

function isWebsiteResource(resource) {
  if (!resource) return false;
  if (resource.resourceType === "website") return true;
  if (resource.resourceType === "file") return false;
  const badge = resource.fileBadge || "";
  if (/\b(?:website|web\s*app|online\s*tool)\b/i.test(badge)) return true;
  if (/\b(?:pdf|docx?|xlsx?|pptx?|csv|zip|epub|mp3|wav|mp4|png|jpe?g|webp)\b/i.test(badge)) return false;
  const url = new URL(resource.downloadUrl);
  if (["drive.google.com", "docs.google.com"].includes(url.hostname)) return false;
  return !/\.(?:pdf|docx?|xlsx?|pptx?|csv|zip|epub|mp3|wav|mp4|png|jpe?g|webp|txt)$/i.test(url.pathname);
}

function getPageName() {
  const { nameMy, nameEn } = SITE_CONFIG.creator;
  return state.resource?.pageName?.trim() ||
    (state.lang === "en" ? nameEn || nameMy : nameMy || nameEn) ||
    "Vibe Prompt";
}

function t(key) {
  const copy = TRANSLATIONS[state.lang] ?? TRANSLATIONS.my;
  const websiteCopy = isWebsiteResource(state.resource) ? copy.website?.[key] : undefined;
  const resourceCopy = key === "footerNote" && state.resource ? copy.resourceFooterNote : undefined;
  const value = websiteCopy ?? resourceCopy ?? copy[key] ?? TRANSLATIONS.my[key] ?? key;
  return value.includes("{pageName}") ? value.split("{pageName}").join(getPageName()) : value;
}

async function fetchJsonResources() {
  try {
    const res = await fetch("./data/resources.json", { cache: "no-cache" });
    if (!res.ok) return {};
    const data = await res.json();
    return data && typeof data === "object" ? data : {};
  } catch {
    return {};
  }
}

async function resolveRoute() {
  const params = new URLSearchParams(window.location.search);
  const hasEncoded = params.has("d");
  const hasSlug = params.has("r");

  if (hasEncoded) {
    const decoded = decodeResourcePayload(params.get("d"));
    return decoded
      ? { mode: "resource", resource: decoded, analyticsKey: "generated-links" }
      : { mode: "invalid", resource: null };
  }

  if (hasSlug) {
    const slug = (params.get("r") || "").trim();
    if (!slug) return { mode: "invalid", resource: null };

    const jsonCatalog = await fetchJsonResources();
    const match = Object.prototype.hasOwnProperty.call(jsonCatalog, slug)
      ? jsonCatalog[slug]
      : Object.prototype.hasOwnProperty.call(SITE_CONFIG.resources, slug) ? SITE_CONFIG.resources[slug] : null;
    if (match && isSafeHttpUrl(match.downloadUrl)) {
      return {
        mode: "resource",
        analyticsKey: slug,
        resource: {
          ...match,
          pageUrl: isSafeHttpUrl(match.pageUrl) ? match.pageUrl.trim() : "",
        },
      };
    }
    return { mode: "invalid", resource: null };
  }

  // Bare root URL (no generated ?d= or ?r= link): show Myanmar Creators Coming Soon homepage
  return { mode: "comingSoon", resource: null };
}

function showToast(message) {
  const toastEl = document.getElementById("toast");
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.remove("is-visible");
  }, 2800);
}

function getResourceTitle(res) {
  if (!res) return "";
  return state.lang === "en"
    ? res.titleEn || res.titleMy
    : res.titleMy || res.titleEn;
}

function getResourceDesc(res) {
  if (!res) return "";
  return state.lang === "en"
    ? res.descEn || res.descMy
    : res.descMy || res.descEn;
}

function renderBrandAndKpayMeta() {
  const { creator } = SITE_CONFIG;
  const isEn = state.lang === "en";

  const brandLink = document.getElementById("creatorBrandLink");
  const avatarEl = document.getElementById("creatorAvatar");
  const siteBrandTitleEl = document.getElementById("siteBrandTitle");
  const creatorNameEl = document.getElementById("creatorName");
  const followFbEl = document.getElementById("btnFollowFb");

  const isComingSoon = !state.resource && state.step === "comingSoon";
  const activePageName = isComingSoon
    ? t("csBrandSub")
    : getPageName();
  const activeFbUrl = isComingSoon
    ? ""
    : state.resource?.pageUrl || creator.fbPageUrl;

  if (avatarEl) avatarEl.textContent = creator.avatarEmoji || "🍵";
  if (siteBrandTitleEl) {
    siteBrandTitleEl.textContent = isEn
      ? SITE_CONFIG.siteNameEn
      : SITE_CONFIG.siteNameMy;
  }
  if (creatorNameEl) {
    creatorNameEl.textContent = activePageName;
  }

  const homeFbEl = document.getElementById("btnHomeFb");
  const hasFb = isSafeHttpUrl(activeFbUrl);
  if (brandLink) {
    brandLink.href = hasFb ? activeFbUrl : "#";
    brandLink.style.pointerEvents = hasFb ? "auto" : "none";
    if (!hasFb) brandLink.removeAttribute("target");
  }
  [followFbEl, homeFbEl].forEach((fbBtn) => {
    if (!fbBtn) return;
    if (hasFb) {
      fbBtn.href = activeFbUrl;
      fbBtn.style.display = "inline-flex";
    } else {
      fbBtn.style.display = "none";
    }
  });

  // KPay QR & Account Details
  const qrImg = document.getElementById("kpayQrImage");
  const saveQrBtn = document.getElementById("btnSaveQr");
  const accMetaEl = document.getElementById("kpayAccountMeta");
  const accNameEl = document.getElementById("kpayAccountName");
  const accPhoneEl = document.getElementById("kpayAccountPhone");
  const copyPhoneBtn = document.getElementById("btnCopyPhone");

  if (qrImg) qrImg.src = creator.kpay.qrImage;
  if (saveQrBtn) {
    saveQrBtn.href = creator.kpay.qrImage;
    saveQrBtn.setAttribute(
      "download",
      creator.kpay.qrDownloadFilename || "kpay-qr.jpg"
    );
  }

  const accName = (creator.kpay.accountName || "").trim();
  const phone = (creator.kpay.phone || "").trim();

  if (accMetaEl) {
    accMetaEl.style.display = accName || phone ? "block" : "none";
  }
  if (accNameEl) {
    accNameEl.textContent = accName;
    accNameEl.style.display = accName ? "block" : "none";
  }
  if (accPhoneEl && copyPhoneBtn) {
    if (phone) {
      accPhoneEl.textContent = phone;
      accPhoneEl.style.display = "block";
      copyPhoneBtn.style.display = "inline-flex";
    } else {
      accPhoneEl.style.display = "none";
      copyPhoneBtn.style.display = "none";
    }
  }
}

function renderResourceContent() {
  const res = state.resource;
  const kpayMini = document.getElementById("kpayResourceMini");
  const switchFreeWrap = document.getElementById("switchToFreeWrap");
  const doneLabel = document.getElementById("btnDoneLabel");
  const dlWrap = document.getElementById("downloadResourceWrap");

  if (!res) {
    if (kpayMini) kpayMini.style.display = "none";
    if (switchFreeWrap) switchFreeWrap.style.display = "none";
    if (doneLabel) doneLabel.textContent = t("btnDoneTipOnly");
    if (dlWrap) dlWrap.style.display = "none";
    return;
  }

  if (kpayMini) kpayMini.style.display = "flex";
  if (switchFreeWrap) switchFreeWrap.style.display = "block";
  if (doneLabel) doneLabel.textContent = t("btnDone");
  if (dlWrap) dlWrap.style.display = "block";

  const title = getResourceTitle(res);
  const desc = getResourceDesc(res);

  const titleEl = document.getElementById("resourceTitle");
  const descEl = document.getElementById("resourceDesc");
  const badgeEl = document.getElementById("resourceBadge");
  const kpayResTitle = document.getElementById("kpayResourceTitle");
  const dlResTitle = document.getElementById("downloadResourceTitle");
  const dlBtn = document.getElementById("btnDownloadLink");

  if (titleEl) titleEl.textContent = title;
  if (descEl) {
    descEl.textContent = desc;
    descEl.style.display = desc ? "block" : "none";
  }
  if (badgeEl) {
    if (res.fileBadge) {
      badgeEl.textContent = res.fileBadge;
      badgeEl.style.display = "inline-flex";
    } else {
      badgeEl.style.display = "none";
    }
  }
  if (kpayResTitle) kpayResTitle.textContent = title;
  if (dlResTitle) dlResTitle.textContent = title;
  if (dlBtn) {
    dlBtn.href = res.downloadUrl;
    const icon = dlBtn.querySelector('[aria-hidden="true"]');
    if (icon) icon.textContent = isWebsiteResource(res) ? "↗" : "📥";
  }
}

function renderTeaPresets() {
  const grid = document.getElementById("presetGrid");
  const summaryVal = document.getElementById("selectedAmountDisplay");
  if (!grid) return;

  grid.innerHTML = "";
  const isEn = state.lang === "en";

  SITE_CONFIG.teaPresets.forEach((preset) => {
    const isSelected = preset.id === state.selectedPresetId;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `preset-card${isSelected ? " is-selected" : ""}`;
    btn.setAttribute("role", "radio");
    btn.setAttribute("aria-checked", String(isSelected));
    btn.dataset.presetId = preset.id;

    btn.innerHTML = `
      <span class="preset-icon" aria-hidden="true">${preset.icon}</span>
      <span class="preset-title">${isEn ? preset.labelEn : preset.labelMy}</span>
      <span class="preset-amount">${isEn ? preset.amountEn : preset.amountMy}</span>
    `;

    btn.addEventListener("click", () => {
      state.selectedPresetId = preset.id;
      renderTeaPresets();
    });

    grid.appendChild(btn);

    if (isSelected && summaryVal) {
      summaryVal.textContent = preset.amount
        ? isEn
          ? preset.amountEn
          : preset.amountMy
        : t("anyAmountHint");
    }
  });
}

function renderDownloadCopy() {
  const circle = document.getElementById("downloadStatusCircle");
  const heading = document.getElementById("downloadHeading");
  const body = document.getElementById("downloadBody");
  const treatLaterBtn = document.getElementById("btnTreatLater");

  const hasResource = Boolean(state.resource);
  const isSupporter = state.downloadOrigin === "supporter" || !hasResource;
  if (circle) {
    circle.textContent = isSupporter ? "☕" : isWebsiteResource(state.resource) ? "↗" : "📥";
    circle.className = `status-circle ${isSupporter ? "is-supporter" : "is-free"}`;
  }
  if (heading) {
    heading.textContent = isSupporter
      ? t("thankYouSupporterTitle")
      : t("thankYouFreeTitle");
  }
  if (body) {
    if (!hasResource) {
      body.textContent = t("thankYouTipOnlyBody");
    } else {
      body.textContent = isSupporter
        ? t("thankYouSupporterBody")
        : t("thankYouFreeBody");
    }
  }
  if (treatLaterBtn) {
    treatLaterBtn.style.display = isSupporter ? "none" : "inline-block";
  }
}

function applyTranslations() {
  document.documentElement.lang = state.lang;
  document.title = t("pageTitle");

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    el.textContent = t(key);
  });

  // Update language toggle active state
  const toggleWrap = document.getElementById("langToggleWrap");
  if (toggleWrap) {
    toggleWrap.style.display = SITE_CONFIG.enableLangToggle
      ? "inline-flex"
      : "none";
  }
  document.querySelectorAll(".lang-btn").forEach((btn) => {
    const active = btn.dataset.lang === state.lang;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-pressed", String(active));
  });

  renderBrandAndKpayMeta();
  renderResourceContent();
  renderTeaPresets();
  renderDownloadCopy();
}

function goToStep(stepName) {
  state.step = stepName;
  const sections = {
    comingSoon: document.getElementById("stepComingSoon"),
    landing: document.getElementById("stepLanding"),
    kpay: document.getElementById("stepKpay"),
    download: document.getElementById("stepDownload"),
    error: document.getElementById("stepError"),
  };

  Object.entries(sections).forEach(([key, el]) => {
    if (!el) return;
    el.classList.toggle("is-active", key === stepName);
  });

  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function copyPhoneNumber() {
  const rawPhone = (SITE_CONFIG.creator.kpay.phone || "").replace(/\s+/g, "");
  if (!rawPhone) return;

  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(rawPhone);
    } else {
      const temp = document.createElement("textarea");
      temp.value = rawPhone;
      temp.style.position = "fixed";
      temp.style.opacity = "0";
      document.body.appendChild(temp);
      temp.select();
      document.execCommand("copy");
      document.body.removeChild(temp);
    }
    showToast(t("copiedToast"));
  } catch {
    showToast(rawPhone);
  }
}

function bindEvents() {
  // Language switcher
  document.querySelectorAll(".lang-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const nextLang = btn.dataset.lang;
      if (nextLang !== "my" && nextLang !== "en") return;
      state.lang = nextLang;
      try {
        localStorage.setItem("laphat_yay_lang", nextLang);
      } catch {
        // Ignore storage errors
      }
      applyTranslations();
    });
  });

  // Home (bare URL) -> Direct Tip via KPay
  document.getElementById("btnDirectTip")?.addEventListener("click", () => {
    goToStep("kpay");
  });

  // Step 1 -> Yes (Show KPay QR)
  document.getElementById("btnYesTea")?.addEventListener("click", () => {
    analytics.track("tea_qr_open");
    goToStep("kpay");
  });

  // Step 1 -> No (Direct Free Download)
  document.getElementById("btnNoFree")?.addEventListener("click", () => {
    state.downloadOrigin = "free";
    renderDownloadCopy();
    goToStep("download");
  });

  // Step 2 -> Back to Landing (or Home if no resource)
  document.getElementById("btnBackToLanding")?.addEventListener("click", () => {
    goToStep(state.resource ? "landing" : "home");
  });

  // Step 2 -> Save QR toast hint
  document.getElementById("btnSaveQr")?.addEventListener("click", () => {
    showToast(t("savedQrToast"));
  });

  // Step 2 -> Copy KPay Phone Number
  document
    .getElementById("btnCopyPhone")
    ?.addEventListener("click", copyPhoneNumber);

  // Step 2 -> Pure 1-Tap Done Button -> Supporter Download Screen
  document.getElementById("btnDoneKpay")?.addEventListener("click", () => {
    if (state.step === "kpay") analytics.track("tea_done_clicked");
    state.downloadOrigin = "supporter";
    renderDownloadCopy();
    goToStep("download");
  });

  // Step 2 -> Switch to Free Download
  document.getElementById("btnSwitchToFree")?.addEventListener("click", () => {
    state.downloadOrigin = "free";
    renderDownloadCopy();
    goToStep("download");
  });

  // Step 3 -> Changed mind after choosing Free
  document.getElementById("btnTreatLater")?.addEventListener("click", () => {
    analytics.track("tea_qr_open");
    goToStep("kpay");
  });

  const trackResourceClick = (e) => {
    if (e.defaultPrevented || (e.type === "auxclick" && e.button !== 1)) return;
    if (state.step !== "download" || !state.resource) return;
    analytics.track(isWebsiteResource(state.resource) ? "website_click" : "file_click");
  };
  const resourceLink = document.getElementById("btnDownloadLink");
  resourceLink?.addEventListener("click", trackResourceClick);
  resourceLink?.addEventListener("auxclick", trackResourceClick);
}

async function init() {
  bindEvents();
  const route = await resolveRoute();
  state.resource = route.resource;
  state.step = route.mode === "resource" ? "landing" : route.mode === "comingSoon" ? "comingSoon" : "error";
  applyTranslations();

  const brandPill = document.getElementById("creatorBrandLink");
  if (route.mode === "resource") {
    if (brandPill) brandPill.style.visibility = "visible";
    goToStep("landing");
    if (analytics.start(route)) {
      const notice = document.getElementById("analyticsNotice");
      if (notice) notice.hidden = false;
    }
  } else if (route.mode === "comingSoon") {
    if (brandPill) brandPill.style.visibility = "visible";
    goToStep("comingSoon");
  } else {
    if (brandPill) brandPill.style.visibility = "hidden";
    goToStep("error");
  }
}

init();
