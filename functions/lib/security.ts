const encoder = new TextEncoder();

export interface SessionClaims {
  sub: string;
  role: "admin" | "user";
  tgId?: string;
  deviceId?: string;
  exp: number;
}

let runtimeFallbackSecret: string | null = null;
const KV_SIGNING_SECRET_KEY = "qson_signing_secret_v1";

async function getSigningSecret(env: PagesEnv): Promise<string> {
  if (env.AUTH_SECRET && env.AUTH_SECRET.length >= 16) {
    return env.AUTH_SECRET;
  }
  if (env.TG_BOT_TOKEN && env.ADMIN_PASSWORD) {
    return `${env.TG_BOT_TOKEN}:${env.ADMIN_PASSWORD}:qson`;
  }
  if (runtimeFallbackSecret) {
    return runtimeFallbackSecret;
  }
  if (env.QSON_KV) {
    const existing = await env.QSON_KV.get(KV_SIGNING_SECRET_KEY, "text");
    if (existing && existing.length >= 32) {
      runtimeFallbackSecret = existing;
      return existing;
    }
  }
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  const generated = Array.from(bytes, (b) =>
    b.toString(16).padStart(2, "0")
  ).join("");
  runtimeFallbackSecret = generated;
  if (env.QSON_KV) {
    await env.QSON_KV.put(KV_SIGNING_SECRET_KEY, generated);
  }
  return generated;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str: string): Uint8Array<ArrayBuffer> | null {
  try {
    const padded = str.replace(/-/g, "+").replace(/_/g, "/");
    const padLen = (4 - (padded.length % 4)) % 4;
    const binary = atob(padded + "=".repeat(padLen));
    const buf = new ArrayBuffer(binary.length);
    const out = new Uint8Array(buf);
    for (let i = 0; i < binary.length; i++) {
      out[i] = binary.charCodeAt(i);
    }
    return out;
  } catch {
    return null;
  }
}

export function timingSafeEqualStr(a: string, b: string): boolean {
  const bytesA = encoder.encode(a);
  const bytesB = encoder.encode(b);
  if (bytesA.length !== bytesB.length) return false;
  let diff = 0;
  for (let i = 0; i < bytesA.length; i++) {
    diff |= bytesA[i] ^ bytesB[i];
  }
  return diff === 0;
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

export async function signSessionToken(
  claims: Omit<SessionClaims, "exp">,
  env: PagesEnv,
  ttlSeconds = 60 * 60 * 24 * 7
): Promise<string> {
  const payloadObj: SessionClaims = {
    ...claims,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const payloadB64 = toBase64Url(encoder.encode(JSON.stringify(payloadObj)));
  const key = await importHmacKey(await getSigningSecret(env));
  const sigBuf = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(payloadB64)
  );
  const sigB64 = toBase64Url(new Uint8Array(sigBuf));
  return `${payloadB64}.${sigB64}`;
}

export async function verifySessionToken(
  token: string,
  env: PagesEnv
): Promise<SessionClaims | null> {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  const sigBytes = fromBase64Url(sigB64);
  if (!sigBytes) return null;

  const key = await importHmacKey(await getSigningSecret(env));
  const valid = await crypto.subtle.verify(
    "HMAC",
    key,
    sigBytes,
    encoder.encode(payloadB64)
  );
  if (!valid) return null;

  const payloadBytes = fromBase64Url(payloadB64);
  if (!payloadBytes) return null;
  try {
    const claims = JSON.parse(
      new TextDecoder().decode(payloadBytes)
    ) as SessionClaims;
    if (!claims.exp || claims.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return claims;
  } catch {
    return null;
  }
}

export async function hashPassword(password: string): Promise<string> {
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt,
      iterations: 100_000,
      hash: "SHA-256",
    },
    keyMaterial,
    256
  );
  return `${toBase64Url(salt)}.${toBase64Url(new Uint8Array(derived))}`;
}

export async function verifyPassword(
  password: string,
  stored: string
): Promise<boolean> {
  const parts = stored.split(".");
  if (parts.length !== 2) return false;
  const salt = fromBase64Url(parts[0]);
  const expected = parts[1];
  if (!salt) return false;

  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt,
      iterations: 100_000,
      hash: "SHA-256",
    },
    keyMaterial,
    256
  );
  const actual = toBase64Url(new Uint8Array(derived));
  return timingSafeEqualStr(actual, expected);
}

export function extractBearerToken(request: Request): string | null {
  const auth = request.headers.get("Authorization") || "";
  if (!auth.startsWith("Bearer ")) return null;
  const token = auth.slice(7).trim();
  return token || null;
}

export async function authenticateRequest(
  request: Request,
  env: PagesEnv
): Promise<SessionClaims | null> {
  const token = extractBearerToken(request);
  if (!token) return null;
  return verifySessionToken(token, env);
}
