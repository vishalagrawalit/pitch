"use client";

import type { FunctionsHttpError, SupabaseClient } from "@supabase/supabase-js";

import { appEnv } from "@/lib/env";
import type { Database } from "@/types/database";

export async function invokeWithAuth<TData>(
  client: SupabaseClient<Database>,
  functionName: string,
  body:
    | string
    | Record<string, unknown>
    | Blob
    | ArrayBuffer
    | FormData
    | ReadableStream<Uint8Array>
    | null,
) {
  const {
    data: { session },
  } = await client.auth.getSession();

  if (!session?.access_token) {
    throw new Error("No active Supabase session found. Sign in again and retry.");
  }

  return client.functions.invoke<TData>(functionName, {
    body: body ?? undefined,
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      apikey: appEnv.supabasePublishableKey,
    },
  });
}

export async function readFunctionError(error: unknown) {
  if (error && typeof error === "object" && "context" in error) {
    const context = (error as FunctionsHttpError & { context?: Response }).context;
    if (context) {
      try {
        const payload = await context.json();
        return JSON.stringify(payload, null, 2);
      } catch {
        try {
          return await context.text();
        } catch {
          return String(error);
        }
      }
    }
  }

  return error instanceof Error ? error.message : "unknown function error";
}
