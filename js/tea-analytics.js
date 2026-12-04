// A public Umami Website ID, not an API key. Leave blank until the owner connects their dashboard.
const WEBSITE_ID = "";

const HOST = "felix23378.github.io";
const COLLECTOR = "https://gateway.umami.is/api/send";
const ID = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const SLUG = /^[a-z0-9][a-z0-9_-]{0,59}$/;
const EVENTS = new Set(["tea_qr_open", "tea_done_clicked", "file_click", "website_click"]);

export function teaAnalytics({
  websiteId = WEBSITE_ID,
  location = globalThis.location,
  navigator = globalThis.navigator,
  fetch = globalThis.fetch?.bind(globalThis)
} = {}) {
  let resource = "";
  const sent = new Set();
  const enabled =
    ID.test(websiteId) &&
    location?.origin === `https://${HOST}` &&
    /^\/laphat-yay(?:\/(?:index\.html)?)?$/.test(location.pathname) &&
    navigator?.doNotTrack !== "1" &&
    globalThis.doNotTrack !== "1" &&
    navigator?.globalPrivacyControl !== true &&
    typeof fetch === "function";

  function send(name) {
    if (!enabled || !resource || sent.has(name)) return;
    sent.add(name);
    // Only an approved catalog key or a generic label, never the visitor URL,
    // encoded payload, referrer, resource destination, or payment information.
    const payload = {
      website: websiteId,
      hostname: HOST,
      url: `/laphat-yay/resource/${resource}`,
      title: "Tea Link"
    };
    if (name) {
      payload.name = name;
      payload.data = { resource };
    }
    try {
      Promise.resolve(fetch(COLLECTOR, {
        method: "POST",
        credentials: "omit",
        referrerPolicy: "no-referrer",
        keepalive: true,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "event", payload })
      })).catch(() => {});
    } catch {
      // Analytics must not interrupt the existing download or payment flow.
    }
  }

  return {
    start(route) {
      if (!enabled || resource || route?.mode !== "resource") return false;
      const key = route.analyticsKey;
      if (typeof key !== "string" || !SLUG.test(key)) return false;
      resource = key;
      send("");
      return true;
    },
    track(name) {
      if (EVENTS.has(name)) send(name);
    }
  };
}
