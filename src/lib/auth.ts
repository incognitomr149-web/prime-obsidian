import bcrypt from "bcryptjs";
import jwt, { JwtPayload } from "jsonwebtoken";
import { cookies } from "next/headers";
import { env } from "./env";
import { db } from "./db";
import { nanoid } from "nanoid";

export const ACCESS_TOKEN_NAME = "obsidian_access";
export const REFRESH_TOKEN_NAME = "obsidian_refresh";

const ACCESS_AUDIENCE = "obsidian:access";
const REFRESH_AUDIENCE = "obsidian:refresh";

export interface AccessPayload extends JwtPayload {
  sub: string;
  email: string;
  role: string;
  type: "access";
}

export interface RefreshPayload extends JwtPayload {
  sub: string;
  jti: string;
  type: "refresh";
}

// ── Password ─────────────────────────────────────────────────
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, env.BCRYPT_SALT_ROUNDS);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

// ── Access token ─────────────────────────────────────────────
export function signAccessToken(payload: { sub: string; email: string; role: string }): string {
  return jwt.sign(
    { ...payload, type: "access" },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN, audience: ACCESS_AUDIENCE, issuer: "obsidian" } as jwt.SignOptions,
  );
}

export function verifyAccessToken(token: string): AccessPayload | null {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET, {
      audience: ACCESS_AUDIENCE,
      issuer: "obsidian",
    }) as AccessPayload;
    if (decoded.type !== "access") return null;
    return decoded;
  } catch {
    return null;
  }
}

// ── Refresh token (rotating, stored in DB) ───────────────────
export function signRefreshToken(sub: string): { token: string; jti: string; expiresAt: Date } {
  const jti = nanoid(32);
  const token = jwt.sign({ sub, jti, type: "refresh" }, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN,
    audience: REFRESH_AUDIENCE,
    issuer: "obsidian",
  } as jwt.SignOptions);
  const expiresAt = new Date(Date.now() + ms(env.JWT_REFRESH_EXPIRES_IN));
  return { token, jti, expiresAt };
}

export function verifyRefreshToken(token: string): RefreshPayload | null {
  try {
    const decoded = jwt.verify(token, env.JWT_REFRESH_SECRET, {
      audience: REFRESH_AUDIENCE,
      issuer: "obsidian",
    }) as RefreshPayload;
    if (decoded.type !== "refresh") return null;
    return decoded;
  } catch {
    return null;
  }
}

export async function rotateRefreshToken(oldToken: string) {
  const payload = verifyRefreshToken(oldToken);
  if (!payload) return null;
  const stored = await db.refreshToken.findUnique({ where: { token: oldToken } });
  if (!stored || stored.revoked || stored.expiresAt < new Date()) return null;
  // Revoke old, issue new (rotation)
  await db.refreshToken.update({ where: { id: stored.id }, data: { revoked: true } });
  const fresh = signRefreshToken(payload.sub);
  await db.refreshToken.create({
    data: { token: fresh.token, userId: payload.sub, expiresAt: fresh.expiresAt },
  });
  return fresh;
}

export async function persistRefreshToken(userId: string, token: string, expiresAt: Date) {
  await db.refreshToken.create({ data: { token, userId, expiresAt } });
}

export async function revokeAllUserRefreshTokens(userId: string) {
  await db.refreshToken.updateMany({ where: { userId, revoked: false }, data: { revoked: true } });
}

// ── Cookies ──────────────────────────────────────────────────
export async function setAuthCookies(accessToken: string, refreshToken: string) {
  const store = await cookies();
  const secure = env.COOKIE_SECURE;
  store.set(ACCESS_TOKEN_NAME, accessToken, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: ms(env.JWT_EXPIRES_IN) / 1000,
    domain: env.COOKIE_DOMAIN === "localhost" ? undefined : env.COOKIE_DOMAIN,
  });
  store.set(REFRESH_TOKEN_NAME, refreshToken, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: ms(env.JWT_REFRESH_EXPIRES_IN) / 1000,
    domain: env.COOKIE_DOMAIN === "localhost" ? undefined : env.COOKIE_DOMAIN,
  });
}

export async function clearAuthCookies() {
  const store = await cookies();
  store.delete(ACCESS_TOKEN_NAME);
  store.delete(REFRESH_TOKEN_NAME);
}

export async function getAccessToken(): Promise<string | undefined> {
  const store = await cookies();
  return store.get(ACCESS_TOKEN_NAME)?.value;
}

export async function getRefreshToken(): Promise<string | undefined> {
  const store = await cookies();
  return store.get(REFRESH_TOKEN_NAME)?.value;
}

// ── Helpers ──────────────────────────────────────────────────
function ms(duration: string): number {
  const match = /^(\d+)([smhd])$/.exec(duration.trim());
  if (!match) return 15 * 60 * 1000;
  const num = parseInt(match[1], 10);
  const unit = match[2];
  const mult: Record<string, number> = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 };
  return num * mult[unit];
}

export function generateToken(length = 48): string {
  return nanoid(length);
}
