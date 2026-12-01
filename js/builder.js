import { SITE_CONFIG } from "../data/config.js";
import { TRANSLATIONS } from "./i18n.js";
import { encodeResourcePayload, isSafeHttpUrl } from "./codec.js";

let currentLang = loadLang();
let lastGeneratedUrl = "";
let lastSnippet = "";
let toastTimer = null;

function loadLang() {
  try {
    const saved = localStorage.getItem("laphat_yay_lang");
    if (saved === "my" || saved === "en") return saved;
  } catch {
    // Ignore storage issues
  }
  return SITE_CONFIG.defaultLang || "my";
}

function t(key) {
  return TRANSLATIONS[currentLang]?.[key] ?? TRANSLATIONS.my[key] ?? key;
}

function showToast(msg) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("is-visible"), 2800);
}

function showError(msg) {
  const errEl = document.getElementById("formError");
  if (!errEl) return;
  if (!msg) {
    errEl.textContent = "";
    errEl.classList.remove("is-visible");
  } else {
    errEl.textContent = msg;
    errEl.classList.add("is-visible");
  }
}

async function copyText(text, successMsg) {
  if (!text) return;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    showToast(successMsg);
  } catch {
    showToast(text);
  }
}

function makeSlug(str) {
  const ascii = str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return ascii || `resource-${Date.now().toString(36).slice(-4)}`;
}

function applyTranslations() {
  document.documentElement.lang = currentLang;
  document.title = t("builderPageTitle");

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    el.textContent = t(key);
  });

  const placeholders = {
    inputTitleMy: "fieldTitleMyPlaceholder",
    inputTitleEn: "fieldTitleEnPlaceholder",
    inputDescMy: "fieldDescMyPlaceholder",
    inputBadge: "fieldBadgePlaceholder",
    inputUrl: "fieldUrlPlaceholder",
    inputPageName: "fieldPageNamePlaceholder",
    inputPageUrl: "fieldPageUrlPlaceholder",
  };

  Object.entries(placeholders).forEach(([id, key]) => {
    const input = document.getElementById(id);
    if (input) input.placeholder = t(key);
  });

  const brandName = document.getElementById("builderBrandName");
  if (brandName) {
    brandName.textContent =
      currentLang === "en"
        ? SITE_CONFIG.siteNameEn
        : SITE_CONFIG.siteNameMy;
  }

  document.querySelectorAll(".lang-btn").forEach((btn) => {
    const active = btn.dataset.lang === currentLang;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-pressed", String(active));
  });
}

function handleGenerate(event) {
  event.preventDefault();
  showError("");

  const titleMy = document.getElementById("inputTitleMy").value.trim();
  const titleEn = document.getElementById("inputTitleEn").value.trim();
  const descMy = document.getElementById("inputDescMy").value.trim();
  const fileBadge = document.getElementById("inputBadge").value.trim();
  const downloadUrl = document.getElementById("inputUrl").value.trim();
  const pageName = document.getElementById("inputPageName").value.trim();
  const pageUrl = document.getElementById("inputPageUrl").value.trim();

  if (!titleMy && !titleEn) {
    showError(t("titleErrorMsg"));
    return;
  }

  if (!isSafeHttpUrl(downloadUrl)) {
    showError(t("urlErrorMsg"));
    return;
  }

  if (pageUrl && !isSafeHttpUrl(pageUrl)) {
    showError(t("pageUrlErrorMsg"));
    return;
  }

  // Remember Page Name & URL locally so creator doesn't have to retype every post
  try {
    localStorage.setItem("laphat_yay_page_name", pageName);
    localStorage.setItem("laphat_yay_page_url", pageUrl);
  } catch {
    // Ignore storage issues
  }

  const payload = {
    tm: titleMy || titleEn,
    ...(titleEn ? { te: titleEn } : {}),
    ...(descMy ? { dm: descMy } : {}),
    ...(fileBadge ? { b: fileBadge } : {}),
    ...(pageName ? { pn: pageName } : {}),
    ...(pageUrl ? { pu: pageUrl } : {}),
    u: downloadUrl,
  };

  const encoded = encodeResourcePayload(payload);
  const baseUrl = new URL("./index.html", window.location.href);
  // Keep URL tidy if hosted on root domain where index.html is default
  const cleanBase = baseUrl.href.replace(/\/index\.html$/, "/");
  lastGeneratedUrl = `${cleanBase}?d=${encoded}`;

  const slug = makeSlug(titleEn || titleMy);
  const configEntry = {
    creatorId: SITE_CONFIG.creator.id,
    titleMy: titleMy || titleEn,
    titleEn: titleEn || titleMy,
    descMy,
    descEn: descMy,
    fileBadge,
    downloadUrl,
    ...(pageName ? { pageName } : {}),
    ...(pageUrl ? { pageUrl } : {}),
    accessMode: "donation",
  };
  lastSnippet = `"${slug}": ${JSON.stringify(configEntry, null, 2)},`;

  document.getElementById("generatedUrlText").textContent = lastGeneratedUrl;
  document.getElementById("btnPreviewGenerated").href = `./index.html?d=${encoded}`;
  document.getElementById("configSnippetCode").textContent = lastSnippet;
  document.getElementById("resultCard").classList.add("is-visible");
}

function restoreSavedPageInfo() {
  const pageNameInput = document.getElementById("inputPageName");
  const pageUrlInput = document.getElementById("inputPageUrl");
  try {
    const savedName = localStorage.getItem("laphat_yay_page_name");
    const savedUrl = localStorage.getItem("laphat_yay_page_url");
    if (pageNameInput && savedName) pageNameInput.value = savedName;
    if (pageUrlInput && savedUrl) pageUrlInput.value = savedUrl;
  } catch {
    // Ignore storage errors
  }
}

function init() {
  applyTranslations();
  restoreSavedPageInfo();

  document.querySelectorAll(".lang-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = btn.dataset.lang;
      if (next !== "my" && next !== "en") return;
      currentLang = next;
      try {
        localStorage.setItem("laphat_yay_lang", next);
      } catch {
        // Ignore storage errors
      }
      applyTranslations();
    });
  });

  document
    .getElementById("builderForm")
    ?.addEventListener("submit", handleGenerate);

  document.getElementById("btnCopyGenerated")?.addEventListener("click", () => {
    copyText(lastGeneratedUrl, t("copiedLinkToast"));
  });

  document.getElementById("btnCopySnippet")?.addEventListener("click", () => {
    copyText(lastSnippet, t("copiedSnippetToast"));
  });
}

init();
