import type { SupabaseClient } from "@supabase/supabase-js";

import {
  buildAuthSnapshotFromAccessToken,
  buildAuthSnapshotFromSession,
} from "@/lib/auth/shared";
import type { Database } from "@/types/database";

export type BrowserAuthUser = {
  email?: string;
  id: string;
  user_metadata?: {
    full_name?: string;
  };
};

export async function getBrowserSessionSnapshot(client: SupabaseClient<Database>) {
  const {
    data: { session },
  } = await client.auth.getSession();

  return buildAuthSnapshotFromSession(session);
}

export async function getBrowserSessionUser(client: SupabaseClient<Database>): Promise<BrowserAuthUser | null> {
  const {
    data: { session },
  } = await client.auth.getSession();

  const snapshot = buildAuthSnapshotFromAccessToken(session?.access_token);
  if (!snapshot.userId) {
    return null;
  }

  return {
    id: snapshot.userId,
    email: snapshot.email ?? undefined,
    user_metadata: snapshot.fullName
      ? {
          full_name: snapshot.fullName,
        }
      : undefined,
  };
}
