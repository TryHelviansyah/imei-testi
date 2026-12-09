import { APP_CONFIG } from "../config/appConfig.js";
import { getSupabaseClient } from "./supabaseClient.js";

const { bucketName, tableName } = APP_CONFIG.supabase;

/**
 * Extracts the storage path from a Supabase public object URL.
 * @param {string} url
 * @returns {string | null}
 */
export function extractStoragePath(url) {
  try {
    return url.split(`/public/${bucketName}/`)[1] || null;
  } catch {
    return null;
  }
}

/**
 * Fetches all testimonial records ordered newest-first.
 * @returns {Promise<Array>}
 */
export async function fetchAllTestimonials() {
  const client = getSupabaseClient();
  const { data, error } = await client
    .from(tableName)
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data || [];
}

/**
 * Fetches latest verified testimonials for landing page live proof showcase.
 * @param {number} limit
 * @returns {Promise<{ items: Array, totalVerifiedCount: number }>}
 */
export async function fetchRecentVerifiedProofs(limit = 6) {
  const client = getSupabaseClient();

  const [itemsRes, countRes] = await Promise.all([
    client
      .from(tableName)
      .select("id, year, status, image_url, created_at")
      .eq("status", "TESTIMONIAL")
      .order("created_at", { ascending: false })
      .limit(limit),
    client
      .from(tableName)
      .select("id", { count: "exact", head: true })
      .eq("status", "TESTIMONIAL"),
  ]);

  if (itemsRes.error) throw itemsRes.error;

  return {
    items: itemsRes.data || [],
    totalVerifiedCount: typeof countRes.count === "number" ? countRes.count : (itemsRes.data?.length || 0),
  };
}

/**
 * Uploads a single validated PNG testimonial to storage and inserts its metadata row.
 * @param {{ file: File, year: number, status: string, userId: string }} payload
 */
export async function uploadTestimonialRecord({ file, year, status, userId }) {
  const client = getSupabaseClient();
  const cleanName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
  const path = `${year}/${status.toLowerCase()}/${crypto.randomUUID()}-${cleanName}`;

  const { error: uploadError } = await client.storage
    .from(bucketName)
    .upload(path, file, { cacheControl: "3600", upsert: false });

  if (uploadError) throw uploadError;

  const {
    data: { publicUrl },
  } = client.storage.from(bucketName).getPublicUrl(path);

  const { error: dbError } = await client.from(tableName).insert([
    {
      year: parseInt(year, 10),
      status,
      image_url: publicUrl,
      file_name: file.name,
      file_size: file.size,
      user_id: userId,
    },
  ]);

  if (dbError) {
    // Rollback orphaned file on DB failure
    await client.storage.from(bucketName).remove([path]).catch(() => {});
    throw dbError;
  }

  return publicUrl;
}

/**
 * Moves a testimonial image across year/status folders and updates the database record.
 */
export async function updateTestimonialRecord({ id, year, status, oldUrl }) {
  const client = getSupabaseClient();
  const oldPath = extractStoragePath(oldUrl);
  if (!oldPath) {
    throw new Error("Path penyimpanan gambar lama tidak valid.");
  }

  const filenamePart = oldPath.split("/").pop();
  const newPath = `${year}/${status.toLowerCase()}/${filenamePart}`;

  const { error: moveError } = await client.storage.from(bucketName).move(oldPath, newPath);
  if (moveError) throw moveError;

  const {
    data: { publicUrl },
  } = client.storage.from(bucketName).getPublicUrl(newPath);

  const { error: dbError } = await client
    .from(tableName)
    .update({ year: parseInt(year, 10), status, image_url: publicUrl })
    .eq("id", id);

  if (dbError) throw dbError;
}

/**
 * Deletes both the storage object and database row for a testimonial.
 */
export async function deleteTestimonialRecord({ id, imageUrl }) {
  const client = getSupabaseClient();
  const path = extractStoragePath(imageUrl);
  if (path) {
    await client.storage.from(bucketName).remove([path]);
  }
  const { error } = await client.from(tableName).delete().eq("id", id);
  if (error) throw error;
}
