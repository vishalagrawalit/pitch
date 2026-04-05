import type { Session } from "@supabase/supabase-js";

export type AuthSnapshot = {
  accessToken: string | null;
  email: string | null;
  fullName: string | null;
  isAuthenticated: boolean;
  userId: string | null;
};

export const EMPTY_AUTH_SNAPSHOT: AuthSnapshot = {
  accessToken: null,
  email: null,
  fullName: null,
  isAuthenticated: false,
  userId: null,
};

type JwtPayload = {
  email?: string;
  sub?: string;
  user_metadata?: {
    full_name?: string;
  };
};

function decodeJwtPayload(accessToken: string) {
  const payload = accessToken.split(".")[1];
  if (!payload) return null;

  try {
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
    const decoded = Buffer.from(padded, "base64").toString("utf8");
    return JSON.parse(decoded) as JwtPayload;
  } catch {
    return null;
  }
}

export function buildAuthSnapshotFromAccessToken(accessToken: string | null | undefined): AuthSnapshot {
  if (!accessToken) {
    return EMPTY_AUTH_SNAPSHOT;
  }

  const payload = decodeJwtPayload(accessToken);
  if (!payload?.sub) {
    return EMPTY_AUTH_SNAPSHOT;
  }

  return {
    accessToken,
    email: payload.email ?? null,
    fullName: payload.user_metadata?.full_name ?? null,
    isAuthenticated: true,
    userId: payload.sub,
  };
}

export function buildAuthSnapshotFromSession(session: Session | null | undefined): AuthSnapshot {
  return buildAuthSnapshotFromAccessToken(session?.access_token);
}
