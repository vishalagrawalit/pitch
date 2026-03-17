"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { getEmailOAuthRedirectUri } from "@/lib/oauthRedirect";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { invokeWithAuth, readFunctionError } from "@/lib/supabase/invoke";
import type { Database } from "@/types/database";

type EmailConnectionRow = Database["public"]["Tables"]["email_connections"]["Row"];

export function useEmailConnections() {
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [connections, setConnections] = useState<EmailConnectionRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isConnecting, setIsConnecting] = useState(false);

  const fetchConnections = useCallback(async () => {
    if (!supabase) {
      setConnections([]);
      setIsLoading(false);
      return;
    }

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setConnections([]);
        return;
      }

      const { data, error } = await supabase
        .from("email_connections")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) {
        throw error;
      }

      setConnections(data ?? []);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load email connections.");
    } finally {
      setIsLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    void fetchConnections();
  }, [fetchConnections]);

  const getActiveConnection = useCallback(
    () => connections.find((connection) => connection.is_active),
    [connections],
  );

  const getGoogleOAuthUrl = useCallback(async () => {
    if (!supabase) {
      toast.error("add your Supabase env values first.");
      return null;
    }

    try {
      setIsConnecting(true);
      const response = await invokeWithAuth<{ url: string }>(supabase, "get-oauth-url", {
        provider: "gmail",
        redirect_uri: getEmailOAuthRedirectUri("gmail"),
      });

      if (response.error || !response.data?.url) {
        throw new Error(response.error?.message || "Failed to get OAuth URL.");
      }

      return response.data.url;
    } catch (error) {
      const message = await readFunctionError(error);
      toast.error(message);
      return null;
    } finally {
      setIsConnecting(false);
    }
  }, [supabase]);

  const handleOAuthCallback = useCallback(
    async (provider: "gmail" | "outlook", code: string) => {
      if (!supabase) {
        toast.error("add your Supabase env values first.");
        return false;
      }

      try {
        setIsConnecting(true);
        const response = await invokeWithAuth<{ success: boolean }>(supabase, "oauth-callback", {
          provider,
          code,
          redirect_uri: getEmailOAuthRedirectUri(provider),
        });

        if (response.error) {
          throw response.error;
        }

        await fetchConnections();
        toast.success("gmail connected successfully.");
        return true;
      } catch (error) {
        const message = await readFunctionError(error);
        toast.error(message);
        return false;
      } finally {
        setIsConnecting(false);
      }
    },
    [fetchConnections, supabase],
  );

  const disconnectEmail = useCallback(
    async (connectionId: string) => {
      if (!supabase) {
        toast.error("add your Supabase env values first.");
        return false;
      }

      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          throw new Error("No active session found.");
        }

        const { error } = await supabase
          .from("email_connections")
          .delete()
          .eq("id", connectionId)
          .eq("user_id", user.id);

        if (error) {
          throw error;
        }

        await fetchConnections();
        toast.success("gmail disconnected.");
        return true;
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Failed to disconnect email.");
        return false;
      }
    },
    [fetchConnections, supabase],
  );

  const sendTestEmail = useCallback(
    async (connectionId: string) => {
      if (!supabase) {
        toast.error("add your Supabase env values first.");
        return false;
      }

      const connection = connections.find((item) => item.id === connectionId);
      if (!connection) {
        toast.error("Couldn’t find that email connection.");
        return false;
      }

      try {
        const response = await invokeWithAuth<{
          success: boolean;
          remaining_today: number;
        }>(supabase, "send-email", {
          to: connection.email_address,
          toName: "test",
          subject: "test email connection",
          bodyHtml: "<h2>your gmail connection is live.</h2><p>this test came from pitch.</p>",
          previewId: "00000000-0000-0000-0000-000000000000",
        });

        if (response.error) {
          throw response.error;
        }

        toast.success(
          `test email sent. ${response.data?.remaining_today ?? 0} sends left for today.`,
        );
        await fetchConnections();
        return true;
      } catch (error) {
        const message = await readFunctionError(error);
        toast.error(message);
        return false;
      }
    },
    [connections, fetchConnections, supabase],
  );

  return {
    connections,
    isLoading,
    isConnecting,
    getActiveConnection,
    getGoogleOAuthUrl,
    handleOAuthCallback,
    disconnectEmail,
    sendTestEmail,
    refetch: fetchConnections,
  };
}
