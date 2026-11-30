import { randomBytes } from "crypto";

export function publicToken(bytes = 18) {
  return randomBytes(bytes).toString("base64url");
}
