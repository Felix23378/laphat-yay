/**
 * UTF-8 safe Base64URL encoder/decoder for Myanmar Unicode resource links (?d=...)
 * and strict URL safety validation.
 */

export function isSafeHttpUrl(rawUrl) {
  if (typeof rawUrl !== "string") return false;
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function encodeResourcePayload(payload) {
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeResourcePayload(encoded) {
  if (typeof encoded !== "string" || !encoded.trim()) return null;
  try {
    let base64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
    while (base64.length % 4 !== 0) {
      base64 += "=";
    }
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const data = JSON.parse(json);

    if (!data || typeof data !== "object") return null;
    if (!isSafeHttpUrl(data.u)) return null;

    return {
      creatorId: "owner",
      titleMy: String(data.tm || data.te || "").trim(),
      titleEn: String(data.te || data.tm || "").trim(),
      descMy: String(data.dm || "").trim(),
      descEn: String(data.de || data.dm || "").trim(),
      fileBadge: String(data.b || "").trim(),
      downloadUrl: data.u.trim(),
      pageName: String(data.pn || "").trim(),
      pageUrl: isSafeHttpUrl(data.pu) ? data.pu.trim() : "",
      accessMode: "donation",
    };
  } catch {
    return null;
  }
}
