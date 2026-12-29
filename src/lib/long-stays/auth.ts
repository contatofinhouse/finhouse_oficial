import crypto from "crypto";

export const LONG_STAYS_COOKIE_NAME = "fh_ls_session";

function getSigningSecret(): string {
  return (
    process.env.LONG_STAYS_SESSION_SECRET ||
    crypto
      .createHash("sha256")
      .update(process.env.LONG_STAYS_ADMIN_PASSWORD || "unconfigured")
      .digest("hex")
  );
}

export function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf-8");
  const bufB = Buffer.from(b, "utf-8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function createSessionToken(username: string): string {
  const exp = Date.now() + 7 * 24 * 60 * 60 * 1000; // 7 dias
  const payload = Buffer.from(JSON.stringify({ u: username, exp })).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySessionToken(
  token: string | undefined | null
): { valid: boolean; user?: string } {
  if (!token || !token.includes(".")) return { valid: false };
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return { valid: false };

  const expected = crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("base64url");

  if (!safeEqual(sig, expected)) return { valid: false };

  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf-8"));
    if (!parsed?.u || typeof parsed.exp !== "number" || parsed.exp < Date.now()) {
      return { valid: false };
    }
    return { valid: true, user: String(parsed.u) };
  } catch {
    return { valid: false };
  }
}

export function readCookieFromRequest(req: Request, name: string): string | null {
  const header = req.headers.get("cookie") || "";
  const match = header
    .split(";")
    .map((p) => p.trim())
    .find((p) => p.startsWith(`${name}=`));
  if (!match) return null;
  return decodeURIComponent(match.slice(name.length + 1));
}
