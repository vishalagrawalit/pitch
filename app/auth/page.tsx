"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Button, Card, CardBody, Input, Tab, Tabs } from "@heroui/react";
import { toast } from "sonner";

import { SetupWarning } from "@/components/setup-warning";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type AuthMode = "signin" | "signup";

export default function AuthPage() {
  const router = useRouter();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [mode, setMode] = useState<AuthMode>("signin");
  const [isPending, startTransition] = useTransition();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  function handleSubmit() {
    if (!supabase) {
      toast.error("add your Supabase env values first.");
      return;
    }

    const client = supabase!;

    startTransition(async () => {
      if (mode === "signin") {
        const { error } = await client.auth.signInWithPassword({ email, password });
        if (error) {
          toast.error(error.message);
          return;
        }

        toast.success("you’re in.");
        router.push("/dashboard");
        return;
      }

      const { data, error } = await client.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
          },
        },
      });

      if (error) {
        toast.error(error.message);
        return;
      }

      if (data.user) {
        await client.from("profiles").upsert({
          user_id: data.user.id,
          full_name: fullName,
        } as never);
      }

      toast.success("account created. check your inbox if email confirmation is on.");
      router.push("/dashboard");
    });
  }

  return (
    <main className="grid min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(124,58,237,0.18),_transparent_20%),linear-gradient(135deg,_#fff8ef,_#f4ede4)] md:grid-cols-[1fr_0.9fr]">
      <section className="hero-mesh noise-overlay hidden p-10 text-white md:flex md:flex-col md:justify-between">
        <div>
          <p className="text-sm uppercase tracking-[0.35em] text-white/60">pitch</p>
          <h1 className="mt-6 max-w-xl font-[family-name:var(--font-bricolage)] text-6xl leading-[0.92]">
            turn any website into a winning proposal
          </h1>
          <p className="mt-6 max-w-lg text-lg text-white/72">
            agencies use Pitch to scan live sites, rebuild the story with ai, and share a preview
            link that sells the redesign before the kickoff call.
          </p>
        </div>
        <div className="glass-panel max-w-md rounded-[32px] p-6 text-white">
          <p className="text-sm text-white/70">why teams switch</p>
          <p className="mt-3 text-2xl font-semibold">
            the proposal becomes the product teaser, not an attachment nobody reads.
          </p>
        </div>
      </section>

      <section className="flex items-center justify-center px-4 py-10 md:px-10">
        <Card className="glass-panel w-full max-w-xl rounded-[32px] border-white/60">
          <CardBody className="gap-6 p-6 md:p-8">
            <div>
              <p className="text-xs uppercase tracking-[0.35em] text-foreground-500">auth</p>
              <h2 className="mt-3 font-[family-name:var(--font-space-grotesk)] text-3xl font-semibold">
                {mode === "signin" ? "welcome back" : "create your workspace"}
              </h2>
            </div>

            <SetupWarning title="Supabase auth is required for sign in and sign up." />

            <Tabs
              selectedKey={mode}
              onSelectionChange={(key) => setMode(key as AuthMode)}
              radius="full"
              color="primary"
              variant="solid"
              fullWidth
            >
              <Tab key="signin" title="Sign In" />
              <Tab key="signup" title="Sign Up" />
            </Tabs>

            <AnimatePresence mode="wait">
              <motion.div
                key={mode}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                className="space-y-4"
              >
                {mode === "signup" ? (
                  <Input
                    label="full name"
                    value={fullName}
                    onValueChange={setFullName}
                    variant="bordered"
                    radius="lg"
                  />
                ) : null}
                <Input
                  type="email"
                  label="email"
                  value={email}
                  onValueChange={setEmail}
                  variant="bordered"
                  radius="lg"
                />
                <Input
                  type="password"
                  label="password"
                  value={password}
                  onValueChange={setPassword}
                  variant="bordered"
                  radius="lg"
                />
              </motion.div>
            </AnimatePresence>

            <Button
              color="primary"
              radius="full"
              size="lg"
              isLoading={isPending}
              onPress={handleSubmit}
            >
              {mode === "signin" ? "sign in" : "create account"}
            </Button>
          </CardBody>
        </Card>
      </section>
    </main>
  );
}
