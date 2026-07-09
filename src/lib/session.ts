import { db } from "./db";
import { getAccessToken, getRefreshToken, rotateRefreshToken, setAuthCookies, verifyAccessToken } from "./auth";
import type { User } from "@prisma/client";

export type SessionUser = Pick<User, "id" | "email" | "name" | "role" | "emailVerified" | "avatarUrl">;

export async function getCurrentUser(): Promise<SessionUser | null> {
  const accessToken = await getAccessToken();
  if (accessToken) {
    const payload = verifyAccessToken(accessToken);
    if (payload) {
      const user = await db.user.findUnique({
        where: { id: payload.sub },
        select: { id: true, email: true, name: true, role: true, emailVerified: true, avatarUrl: true, isActive: true },
      });
      if (user && user.isActive) {
        const { isActive: _isActive, ...rest } = user;
        return rest;
      }
    }
  }
  // Try refresh rotation
  const refreshToken = await getRefreshToken();
  if (refreshToken) {
    const rotated = await rotateRefreshToken(refreshToken);
    if (rotated) {
      const payload = verifyAccessToken(rotated.token) ?? null;
      // need fresh access token — sign a new one from the refresh sub
      const { signAccessToken } = await import("./auth");
      const sub = (await import("jsonwebtoken")).verify(refreshToken, process.env.JWT_REFRESH_SECRET!, { audience: "obsidian:refresh", issuer: "obsidian" } as any) as any;
      if (sub?.sub) {
        const user = await db.user.findUnique({
          where: { id: sub.sub },
          select: { id: true, email: true, name: true, role: true, emailVerified: true, avatarUrl: true },
        });
        if (user) {
          const newAccess = signAccessToken({ sub: user.id, email: user.email, role: user.role });
          await setAuthCookies(newAccess, rotated.token);
          return user;
        }
      }
    }
  }
  return null;
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw new Error("UNAUTHORIZED");
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "ADMIN") throw new Error("FORBIDDEN");
  return user;
}
