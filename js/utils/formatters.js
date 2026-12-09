import { APP_CONFIG } from "../config/appConfig.js";

/**
 * Converts a byte count into a human-readable string.
 * @param {number} bytes
 * @returns {string}
 */
export function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

/**
 * Formats an ISO date string into a readable short date.
 * @param {string} dateInput
 * @returns {string}
 */
export function formatDate(dateInput) {
  if (!dateInput) return "-";
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

/**
 * Escapes HTML special characters to prevent XSS in template strings.
 * @param {string} value
 * @returns {string}
 */
export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Builds a pre-filled WhatsApp consultation link.
 * @param {string} message
 * @returns {string}
 */
export function buildWhatsAppUrl(message) {
  const defaultMsg = "Halo Admin KoneksiVibe, saya mau konsultasi masalah jaringan/IMEI perangkat.";
  const text = encodeURIComponent(message || defaultMsg);
  return `https://wa.me/${APP_CONFIG.brand.whatsappNumber}?text=${text}`;
}
