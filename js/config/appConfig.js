/**
 * Centralized application configuration for KoneksiVibe.
 * Frozen to prevent accidental runtime mutation across modules.
 */
export const APP_CONFIG = Object.freeze({
  brand: Object.freeze({
    name: "KoneksiVibe",
    tagline: "Solusi Jaringan & IMEI Perangkat Anda",
    whatsappNumber: "6285838553220",
    instagramUrl: "https://www.instagram.com/koneksivibe/",
    sinceYear: 2021,
  }),
  supabase: Object.freeze({
    url: "https://mtcihfoojiitoefrhicr.supabase.co",
    anonKey: "sb_publishable_S9EDGNXda9XfmJvX-FWqOw_Mpja2xZz",
    bucketName: "imei-testimonials",
    tableName: "testimonials",
    aiFunctionName: "swift-responder",
  }),
  upload: Object.freeze({
    maxFileSizeBytes: 1 * 1024 * 1024, // 1MB
    allowedMimeTypes: Object.freeze(["image/png"]),
  }),
  ai: Object.freeze({
    requestTimeoutMs: 25000,
    maxHistoryMessages: 12,
  }),
});
