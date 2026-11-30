import { generateTotp, generateTotpSecret, otpauthUri, verifyTotp } from "./totp";

function assert(cond: unknown, msg: string) {
  if (!cond) throw new Error(msg);
}

const secret = generateTotpSecret(20);
assert(secret.length >= 16, "secret length");
const code = generateTotp(secret);
assert(/^\d{6}$/.test(code), "6 digits");
assert(verifyTotp(secret, code), "verify current");
const flipped = code.slice(0, 5) + String((Number(code[5]) + 1) % 10);
assert(!verifyTotp(secret, flipped), "reject flipped");
assert(!verifyTotp(secret, "abcdef"), "reject non-digit");
const uri = otpauthUri({ secret, account: "admin@rosibel.local", issuer: "Rosibel ERP" });
assert(uri.startsWith("otpauth://totp/"), "uri");
assert(uri.includes("secret=" + secret), "uri secret");

console.log("ok totp");
