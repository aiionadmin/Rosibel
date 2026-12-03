import { createHmac, randomBytes, timingSafeEqual } from "crypto";

/** Base32 (RFC 4648) sem padding — segredo TOTP. */
const ALPH = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function generateTotpSecret(bytes = 20): string {
  const buf = randomBytes(bytes);
  let bits = 0;
  let value = 0;
  let out = "";
  for (const b of buf) {
    value = (value << 8) | b;
    bits += 8;
    while (bits >= 5) {
      out += ALPH[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += ALPH[(value << (5 - bits)) & 31];
  return out;
}

export function decodeBase32(secret: string): Buffer {
  const clean = secret.replace(/=+$/, "").toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (const ch of clean) {
    const idx = ALPH.indexOf(ch);
    if (idx < 0) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

function hotp(secret: Buffer, counter: number, digits = 6): string {
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(counter));
  const hmac = createHmac("sha1", secret).update(buf).digest();
  const offset = hmac[hmac.length - 1] & 0xf;
  const code =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  const str = String(code % 10 ** digits);
  return str.padStart(digits, "0");
}

/** TOTP padrão (30s, 6 dígitos, SHA1). */
export function generateTotp(secretBase32: string, at = Date.now(), step = 30): string {
  const counter = Math.floor(at / 1000 / step);
  return hotp(decodeBase32(secretBase32), counter);
}

export function verifyTotp(
  secretBase32: string,
  token: string,
  opts?: { window?: number; step?: number; at?: number },
): boolean {
  const window = opts?.window ?? 1;
  const step = opts?.step ?? 30;
  const at = opts?.at ?? Date.now();
  const expected = String(token || "").replace(/\s/g, "");
  if (!/^\d{6}$/.test(expected)) return false;
  const counter = Math.floor(at / 1000 / step);
  const secret = decodeBase32(secretBase32);
  for (let w = -window; w <= window; w++) {
    const code = hotp(secret, counter + w);
    const a = Buffer.from(code);
    const b = Buffer.from(expected);
    if (a.length === b.length && timingSafeEqual(a, b)) return true;
  }
  return false;
}

export function otpauthUri(opts: {
  secret: string;
  account: string;
  issuer?: string;
}): string {
  const issuer = opts.issuer || "Rosibel ERP";
  const label = encodeURIComponent(`${issuer}:${opts.account}`);
  const params = new URLSearchParams({
    secret: opts.secret,
    issuer,
    algorithm: "SHA1",
    digits: "6",
    period: "30",
  });
  return `otpauth://totp/${label}?${params.toString()}`;
}
