import { APP_CONFIG } from "../config/appConfig.js";

let cachedClient = null;
let cachedSignature = null;

/**
 * Resolves active Supabase credentials from static config or localStorage overrides.
 * @returns {{ url: string, key: string }}
 */
export function resolveSupabaseCredentials() {
  const url = APP_CONFIG.supabase.url || localStorage.getItem("sb_url") || "";
  const key = APP_CONFIG.supabase.anonKey || localStorage.getItem("sb_key") || "";
  return { url: url.trim(), key: key.trim() };
}

/**
 * Returns a singleton Supabase client instance.
 * @throws {Error} When the Supabase SDK is not loaded or credentials are missing.
 */
export function getSupabaseClient() {
  if (!window.supabase || typeof window.supabase.createClient !== "function") {
    throw new Error("Supabase SDK gagal dimuat. Periksa koneksi internet Anda.");
  }

  const { url, key } = resolveSupabaseCredentials();
  if (!url || !key) {
    throw new Error("Konfigurasi Supabase belum tersedia.");
  }

  const signature = `${url}::${key}`;
  if (!cachedClient || cachedSignature !== signature) {
    cachedClient = window.supabase.createClient(url, key);
    cachedSignature = signature;
  }

  return cachedClient;
}

/**
 * Resets cached client (useful when credentials change during setup).
 */
export function resetSupabaseClient() {
  cachedClient = null;
  cachedSignature = null;
}
