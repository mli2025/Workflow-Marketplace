import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { cache } from "react";

const JWT_SECRET_STR = process.env.JWT_SECRET || "fallback-secret";
const secret = new TextEncoder().encode(JWT_SECRET_STR);
const TOKEN_NAME = "token";

export interface JwtPayload {
  userId: string;
  username: string;
  role: string;
}

// --- Password hashing using Web Crypto (PBKDF2) ---

const ITERATIONS = 100_000;
const SALT_LEN = 16;
const KEY_LEN = 32;

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_LEN));
  const key = await deriveKey(password, salt);
  const hashBuf = await crypto.subtle.exportKey("raw", key);
  const hashArr = new Uint8Array(hashBuf);
  const combined = new Uint8Array(SALT_LEN + KEY_LEN);
  combined.set(salt, 0);
  combined.set(hashArr, SALT_LEN);
  return Buffer.from(combined).toString("base64");
}

export async function verifyPassword(
  password: string,
  stored: string
): Promise<boolean> {
  const combined = Buffer.from(stored, "base64");
  const salt = combined.subarray(0, SALT_LEN);
  const storedHash = combined.subarray(SALT_LEN);
  const key = await deriveKey(password, salt);
  const hashBuf = await crypto.subtle.exportKey("raw", key);
  const hashArr = new Uint8Array(hashBuf);
  if (hashArr.length !== storedHash.length) return false;
  let diff = 0;
  for (let i = 0; i < hashArr.length; i++) {
    diff |= hashArr[i] ^ storedHash[i];
  }
  return diff === 0;
}

async function deriveKey(password: string, salt: Uint8Array) {
  const baseKey = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveKey"]
  );
  const saltBuf = salt.buffer.slice(salt.byteOffset, salt.byteOffset + salt.byteLength) as ArrayBuffer;
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: saltBuf, iterations: ITERATIONS, hash: "SHA-256" },
    baseKey,
    { name: "AES-GCM", length: KEY_LEN * 8 },
    true,
    ["encrypt"]
  );
}

// --- JWT ---

export async function signToken(payload: JwtPayload): Promise<string> {
  return new SignJWT(payload as unknown as Record<string, unknown>)
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("7d")
    .setIssuedAt()
    .sign(secret);
}

export async function verifyToken(token: string): Promise<JwtPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secret);
    return payload as unknown as JwtPayload;
  } catch {
    return null;
  }
}

// --- Session helpers ---

export const getSessionUser = cache(async (): Promise<JwtPayload | null> => {
  const cookieStore = await cookies();
  const token = cookieStore.get(TOKEN_NAME)?.value;
  if (!token) return null;
  return verifyToken(token);
});

export function tokenCookieOptions() {
  return {
    name: TOKEN_NAME,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  };
}

export async function requireAuth(): Promise<JwtPayload> {
  const { redirect } = await import("next/navigation");
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user as JwtPayload;
}

export async function requireAdmin(): Promise<JwtPayload> {
  const { redirect } = await import("next/navigation");
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const u = user as JwtPayload;
  if (u.role !== "ADMIN") redirect("/");
  return u;
}
