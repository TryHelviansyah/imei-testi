import { APP_CONFIG } from "../config/appConfig.js";
import { getSupabaseClient } from "./supabaseClient.js";

/**
 * Sends conversation history to the KoneksiBot Supabase Edge Function with a timeout guard.
 * @param {Array<{ role: string, text: string, isSystemError?: boolean }>} messages
 * @returns {Promise<string>}
 */
export async function sendAiChatMessage(messages) {
  const client = getSupabaseClient();

  const sanitizedHistory = messages
    .slice(1) // Skip initial greeting prompt
    .filter((msg) => !msg.isSystemError && msg.text && msg.text.trim())
    .slice(-APP_CONFIG.ai.maxHistoryMessages)
    .map((msg) => ({
      role: msg.role === "model" ? "model" : "user",
      parts: [{ text: msg.text }],
    }));

  const timeoutPromise = new Promise((_, reject) => {
    setTimeout(() => {
      reject(new Error("Waktu respons AI habis. Silakan coba lagi atau konsultasi via WhatsApp."));
    }, APP_CONFIG.ai.requestTimeoutMs);
  });

  const invokePromise = client.functions.invoke(APP_CONFIG.supabase.aiFunctionName, {
    body: { contents: sanitizedHistory },
  });

  const { data, error } = await Promise.race([invokePromise, timeoutPromise]);

  if (error) {
    throw new Error(error.message || "Edge Function mengalami kendala.");
  }
  if (!data || !data.reply) {
    throw new Error("Respons dari KoneksiBot tidak valid.");
  }

  return data.reply;
}
