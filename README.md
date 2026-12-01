# လက်ဖက်ရည်တစ်ခွက် — Buy Me a Laphat Yay ☕

Myanmar-first personal donation & free resource download website designed for creators sharing free files on Facebook Pages.

- **Zero backend, zero build step** — loads fast even inside Facebook's mobile in-app browser over Myanmar mobile data/VPN.
- **Myanmar Unicode primary UI** (`Padauk` / `Noto Sans Myanmar`) with an optional `မြန်မာ | EN` toggle.
- **Responsive on all screen sizes** (320px small phones, tablets, laptops, desktops).
- **Simple Yes / No Flow**:
  - **Yes (`တိုက်မယ် ☕`)** → Pick tea cup preset (`1,000 / 2,000 / 3,000 Ks / စေတနာရှိသလောက်`) → Scan or Save KPay QR → Pure 1-tap **Done (`လွှဲပြီးပါပြီ`)** → Download Link.
  - **No (`အခမဲ့ရယူမည်`)** → Direct Free Download Link (zero guilt, zero friction).

---

## 1. Quick Setup (သင့် KPay QR နှင့် Page အချက်အလက် ပြင်ဆင်နည်း)

1. Save your real **KBZPay QR image** inside the `assets/` folder (for example: `assets/kpay-qr.png`).
2. Open `data/config.js` and update `creator`:
   - `nameMy` / `nameEn`: Your Facebook Page name
   - `fbPageUrl`: Your Facebook Page link
   - `kpay.accountName`: Your KPay account name
   - `kpay.phone`: Your KPay phone number (or `""` to hide the copy-number button)
   - `kpay.qrImage`: Change to `"./assets/kpay-qr.png"`
3. Optional: If you want the site to be **100% Myanmar-only** without the `EN` toggle button, set `enableLangToggle: false` in `data/config.js`.

---

## 2. How to Create Links for Your Facebook Posts

You have **two easy ways** to share a resource on Facebook:

### Method A: Instant No-Code Link Builder (Recommended for daily FB posts)
1. Open `/builder.html` on your phone or computer.
2. Enter your **Resource Title (Myanmar)**, optional short description, file badge (e.g., `PDF • Google Drive`), and your **Download URL**.
3. Tap **Facebook တင်ရန် လင့်ခ်ထုတ်မည်** and copy the generated link (`https://yoursite.com/?d=...`).
4. Paste that link into your Facebook post or first comment!

### Method B: Short Clean Slugs in `data/config.js`
Add an entry inside `SITE_CONFIG.resources` in `data/config.js` (e.g., `"excel-budget"`), then share:
```text
https://yoursite.com/?r=excel-budget
```

---

## 3. Free Hosting (2-Minute Deployment)

Because this is a pure static site, you can host it **100% free** on any of these platforms:
- **Cloudflare Pages** (fast in Myanmar, free custom domain & SSL) — drag & drop this project folder.
- **Netlify Drop** (`app.netlify.com/drop`) — drag & drop this project folder.
- **GitHub Pages** — push to a GitHub repo and enable Pages on the `main` branch.

---

## 4. Future Expansion Roadmap

The data model in `data/config.js` (`creator.id` and `resource.accessMode: "donation" | "paid"`) is structured for your two future phases:

1. **Phase 2 — Multi-Creator Platform (Commission Model)**:
   - Move `creator` and `resources` into a backend database (e.g., Supabase / PostgreSQL) with creator routes (`/:creatorSlug/:resourceSlug`).
   - Route payments through a platform settlement account or creator subscription/commission ledger with click & conversion analytics.
2. **Phase 3 — Paid Digital Products (`accessMode: "paid"`)**:
   - Hide the `No (Free)` button when `accessMode === "paid"`.
   - Keep download URLs server-side behind signed expiring links, unlocked only after KPay payment verification (official KBZPay Merchant API webhook or automated receipt review).
