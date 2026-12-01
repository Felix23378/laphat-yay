/**
 * Buy Me a Laphat Yay (လက်ဖက်ရည်တစ်ခွက်) — Site Configuration
 *
 * Edit this file to customize your Facebook Page details, KPay QR image,
 * suggested tea amounts, and named short-link resources (?r=slug).
 *
 * Future-ready structure:
 * - `creator.id` prepares for multi-creator profiles & platform commissions (Phase 2).
 * - `accessMode: "donation" | "paid"` prepares for locked paid resources (Phase 3).
 */
export const SITE_CONFIG = {
  siteNameMy: "လက်ဖက်ရည်တိုက်ပါ",
  siteNameEn: "Buy Me a Laphat Yay",
  defaultLang: "my", // "my" (Myanmar Unicode) | "en" (English)
  enableLangToggle: true,

  // Your personal creator profile (Phase 2: array/DB of creators)
  creator: {
    id: "owner",
    nameMy: "ဖန်တီးသူ Page အမည်",
    nameEn: "Creator Page Name",
    taglineMy: "Facebook Page မှာ အခမဲ့ မျှဝေပေးနေတဲ့ အသုံးဝင်ဖိုင်များ",
    taglineEn: "Free valuable resources shared from our Facebook Page",
    fbPageUrl: "https://www.facebook.com/",
    avatarEmoji: "🍵",
    kpay: {
      accountName: "U / Daw Your Name",
      // Leave "" if you prefer QR-only without showing a copyable phone number
      phone: "09 123 456 789",
      // Replace this path with your actual KPay QR PNG/JPG in ./assets/
      qrImage: "./assets/kpay-qr-placeholder.svg",
      qrDownloadFilename: "kpay-laphat-yay-qr.png",
    },
  },

  // Preset Laphat Yay cup amounts shown on the KPay screen
  teaPresets: [
    {
      id: "cup-1",
      cups: 1,
      icon: "☕",
      amount: 15000,
      labelMy: "၁ ခွက်",
      labelEn: "1 Cup",
      amountMy: "၁၅,၀၀၀ ကျပ်",
      amountEn: "15,000 MMK",
    },
    {
      id: "cup-2",
      cups: 2,
      icon: "☕☕",
      amount: 30000,
      labelMy: "၂ ခွက်",
      labelEn: "2 Cups",
      amountMy: "၃၀,၀၀၀ ကျပ်",
      amountEn: "30,000 MMK",
    },
    {
      id: "cup-3",
      cups: 3,
      icon: "🫖",
      amount: 45000,
      labelMy: "၃ ခွက်",
      labelEn: "3 Cups",
      amountMy: "၄၅,၀၀၀ ကျပ်",
      amountEn: "45,000 MMK",
    },
    {
      id: "custom",
      cups: null,
      icon: "💛",
      amount: null,
      labelMy: "စေတနာရှိသလောက်",
      labelEn: "Any Amount",
      amountMy: "နှစ်သက်သလောက်",
      amountEn: "Your choice",
    },
  ],

  // Default resource slug when visiting the site root without ?r= or ?d=
  defaultResourceSlug: "sample-resource",

  // Named resource catalog (supports ANY link: Drive, Notion, Video, Template, ZIP, PDF, Telegram, etc.)
  resources: {
    "sample-resource": {
      creatorId: "owner",
      titleMy: "Facebook Page မှ အခမဲ့ မျှဝေထားသော အသုံးဝင်ဖိုင်",
      titleEn: "Free Valuable Resource Pack",
      descMy:
        "Facebook Page မှ စေတနာဖြင့် မျှဝေပေးထားသော အသုံးဝင်ဖိုင် / လင့်ခ်ဖြစ်ပါသည်။",
      descEn:
        "A helpful free resource shared from our Facebook page.",
      fileBadge: "အခမဲ့ဖိုင် • Resource",
      downloadUrl: "https://drive.google.com/",
      accessMode: "donation", // Future-ready: "donation" | "paid"
    },
    "excel-budget": {
      creatorId: "owner",
      titleMy: "လစဉ် ဝင်ငွေ/ထွက်ငွေ မှတ်တမ်း Excel Template",
      titleEn: "Monthly Income & Expense Excel Template",
      descMy:
        "ဖုန်းနှင့် ကွန်ပျူတာ နှစ်မျိုးလုံးတွင် အလွယ်တကူ အသုံးပြုနိုင်သော မြန်မာကျပ်ငွေ စာရင်းဇယား။",
      descEn:
        "Ready-to-use MMK monthly budget sheet compatible with mobile and desktop.",
      fileBadge: "XLSX • Template",
      downloadUrl: "https://drive.google.com/",
      accessMode: "donation",
    },
  },
};
