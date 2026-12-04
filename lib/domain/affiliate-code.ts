const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function generateAffiliateCode(length = 6, prefix = "MP"): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = prefix;
  for (const b of bytes) out += ALPHABET[b % ALPHABET.length];
  return out;
}

export function normalizeAffiliateCode(input: string): string | null {
  const code = input.trim().toUpperCase();
  return /^[A-Z0-9]{4,16}$/.test(code) ? code : null;
}
