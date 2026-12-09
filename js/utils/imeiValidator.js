/**
 * Pure IMEI validation & GSMA structure analyzer.
 * Runs 100% client-side; IMEI inputs are never persisted unless explicitly shared by the user.
 */

const REPORTING_BODIES = Object.freeze({
  "00": "Test / Experimental TAC",
  "01": "PTCRB / CTIA (Amerika Utara)",
  "10": "DECT Forum",
  "30": "BABT (Global / Inggris)",
  "33": "BABT (Global / Inggris)",
  "35": "BABT (Global — Umum pada iPhone, Samsung, Pixel)",
  "44": "BABT (Global)",
  "45": "BABT (Jepang / Global)",
  "49": "BABT (Jerman / Global)",
  "50": "BABT (Global)",
  "51": "Cetecom ICT (Eropa)",
  "52": "Cetecom (Eropa)",
  "53": "TUV Rheinland (Global)",
  "54": "TUV (Global)",
  "86": "TAF (Tiongkok — Umum pada Xiaomi, OPPO, vivo, Realme)",
  "91": "MSAI (India)",
  "98": "BABT (Multi-mode / Global)",
  "99": "GHA / Multi-mode (CDMA & Global)",
});

/**
 * Removes all non-digit characters from an IMEI string.
 * @param {string} raw
 * @returns {string}
 */
export function sanitizeImeiInput(raw) {
  return String(raw || "").replace(/\D/g, "").slice(0, 15);
}

/**
 * Calculates the expected 15th Luhn check digit from the first 14 digits.
 * @param {string} first14Digits
 * @returns {number}
 */
export function computeLuhnCheckDigit(first14Digits) {
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    let digit = Number(first14Digits[i]);
    if (i % 2 === 1) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  return (10 - (sum % 10)) % 10;
}

/**
 * Validates a 15-digit IMEI using the standard Luhn algorithm and extracts GSMA segments.
 * @param {string} rawImei
 * @returns {{
 *   cleaned: string,
 *   length: number,
 *   isComplete: boolean,
 *   isValid: boolean,
 *   expectedCheckDigit: number | null,
 *   actualCheckDigit: number | null,
 *   rbi: string,
 *   reportingBody: string,
 *   tac: string,
 *   snr: string,
 *   formatted: string,
 *   message: string
 * }}
 */
export function analyzeImei(rawImei) {
  const cleaned = sanitizeImeiInput(rawImei);
  const length = cleaned.length;

  if (length === 0) {
    return {
      cleaned,
      length,
      isComplete: false,
      isValid: false,
      expectedCheckDigit: null,
      actualCheckDigit: null,
      rbi: "",
      reportingBody: "",
      tac: "",
      snr: "",
      formatted: "",
      message: "Masukkan 15 digit nomor IMEI (ketik *#06# pada dialer HP Anda).",
    };
  }

  if (length < 15) {
    return {
      cleaned,
      length,
      isComplete: false,
      isValid: false,
      expectedCheckDigit: null,
      actualCheckDigit: null,
      rbi: cleaned.slice(0, 2),
      reportingBody: REPORTING_BODIES[cleaned.slice(0, 2)] || "Kode Badan Registrasi Standar GSMA",
      tac: cleaned.slice(0, 8),
      snr: cleaned.slice(8, 14),
      formatted: formatImeiGroups(cleaned),
      message: `Butuh ${15 - length} digit lagi untuk validasi Luhn lengkap.`,
    };
  }

  const first14 = cleaned.slice(0, 14);
  const actualCheckDigit = Number(cleaned[14]);
  const expectedCheckDigit = computeLuhnCheckDigit(first14);
  const isAllSameDigits = /^(\d)\1{14}$/.test(cleaned);
  const isValid = !isAllSameDigits && actualCheckDigit === expectedCheckDigit;

  const rbi = cleaned.slice(0, 2);
  const tac = cleaned.slice(0, 8);
  const snr = cleaned.slice(8, 14);
  const reportingBody = REPORTING_BODIES[rbi] || "Standar Alokasi GSMA Internasional";

  let message = "Format IMEI valid sesuai standar Luhn GSMA.";
  if (isAllSameDigits) {
    message = "Pola angka berulang tidak valid sebagai IMEI resmi.";
  } else if (!isValid) {
    message = `Checksum tidak cocok. Digit terakhir seharusnya ${expectedCheckDigit}, bukan ${actualCheckDigit}.`;
  }

  return {
    cleaned,
    length,
    isComplete: true,
    isValid,
    expectedCheckDigit,
    actualCheckDigit,
    rbi,
    reportingBody,
    tac,
    snr,
    formatted: formatImeiGroups(cleaned),
    message,
  };
}

/**
 * Formats an IMEI string as "XX XXXXXX XXXXXX X".
 * @param {string} digits
 * @returns {string}
 */
export function formatImeiGroups(digits) {
  const clean = sanitizeImeiInput(digits);
  const parts = [clean.slice(0, 2), clean.slice(2, 8), clean.slice(8, 14), clean.slice(14, 15)].filter(Boolean);
  return parts.join(" ");
}
