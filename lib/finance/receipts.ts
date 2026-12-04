import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";

/** Private Supabase Storage bucket for payout transfer receipts. Read only via short signed URLs. */
const BUCKET = "payout-receipts";
export const RECEIPT_MAX_BYTES = 5 * 1024 * 1024;
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf" };

export function receiptProblem(file: File): string | null {
  if (!TYPES[file.type]) return "الإيصال لازم يكون صورة (JPG/PNG/WEBP) أو PDF.";
  if (file.size > RECEIPT_MAX_BYTES) return "حجم الإيصال أكبر من 5 ميجا.";
  return null;
}

async function ensureBucket(): Promise<void> {
  const admin = supabaseAdmin();
  const { data } = await admin.storage.getBucket(BUCKET);
  if (data) return;
  const { error } = await admin.storage.createBucket(BUCKET, {
    public: false,
    fileSizeLimit: RECEIPT_MAX_BYTES,
    allowedMimeTypes: Object.keys(TYPES),
  });
  if (error && !/already exists/i.test(error.message)) throw new Error(`createBucket: ${error.message}`);
}

/** Uploads and returns the storage path (stored on payout_requests.receipt_path). */
export async function uploadReceipt(payoutId: string, file: File): Promise<string> {
  await ensureBucket();
  const path = `${payoutId}/${Date.now()}.${TYPES[file.type]}`;
  const { error } = await supabaseAdmin()
    .storage.from(BUCKET)
    .upload(path, new Uint8Array(await file.arrayBuffer()), { contentType: file.type, upsert: false });
  if (error) throw new Error(`upload: ${error.message}`);
  return path;
}

/** 5-minute signed URL. Callers must check that the viewer may see this payout first. */
export async function signedReceiptUrl(path: string): Promise<string | null> {
  const { data } = await supabaseAdmin().storage.from(BUCKET).createSignedUrl(path, 300);
  return data?.signedUrl ?? null;
}
