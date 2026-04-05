import { cache } from "react";

import { buildAuthSnapshotFromSession, EMPTY_AUTH_SNAPSHOT } from "@/lib/auth/shared";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const getServerAuthSnapshot = cache(async () => {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return EMPTY_AUTH_SNAPSHOT;
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();

  return buildAuthSnapshotFromSession(session);
});
