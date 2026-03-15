"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Button, Card, CardBody, Chip } from "@heroui/react";
import { ArrowRight, CheckCircle2, Globe, Layers3, Sparkles } from "lucide-react";

import { SiteNavbar } from "@/components/site-navbar";
import { landingFeatures } from "@/lib/pitch-data";

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (delay = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, delay },
  }),
};

export default function HomePage() {
  return (
    <div className="pb-16">
      <SiteNavbar />

      <section className="mx-auto mt-6 max-w-6xl px-4 md:px-6">
        <div className="hero-mesh noise-overlay overflow-hidden rounded-[40px] px-6 py-16 text-white md:px-12 md:py-24">
          <motion.div initial="hidden" animate="visible" className="relative z-10 max-w-3xl space-y-6">
            <motion.div custom={0.05} variants={fadeUp}>
              <Chip className="bg-white/10 text-white" variant="flat">
                turn any website into a winning proposal
              </Chip>
            </motion.div>
            <motion.h1
              custom={0.12}
              variants={fadeUp}
              className="font-[family-name:var(--font-bricolage)] text-5xl leading-[0.95] md:text-7xl"
            >
              website redesign proposals that actually make people say yes
            </motion.h1>
            <motion.p custom={0.2} variants={fadeUp} className="max-w-2xl text-lg text-white/74 md:text-xl">
              scan any prospect site, let ai rebuild the story with their brand, choose a premium
              template, and send a link that feels like you already did the work.
            </motion.p>
            <motion.div custom={0.28} variants={fadeUp} className="flex flex-wrap gap-4">
              <Button as={Link} href="/auth" color="secondary" radius="full" size="lg">
                start free
              </Button>
              <Button
                as={Link}
                href="/dashboard/new"
                radius="full"
                size="lg"
                variant="bordered"
                className="border-white/60 text-white"
                endContent={<ArrowRight className="h-4 w-4" />}
              >
                build your first pitch
              </Button>
            </motion.div>
          </motion.div>
        </div>
      </section>

      <section id="how-it-works" className="mx-auto mt-16 max-w-6xl px-4 md:px-6">
        <div className="mb-8 flex items-end justify-between gap-6">
          <div>
            <p className="text-xs uppercase tracking-[0.35em] text-foreground-500">how it works</p>
            <h2 className="font-[family-name:var(--font-space-grotesk)] text-3xl font-semibold md:text-5xl">
              three moves from cold lead to polished proposal
            </h2>
          </div>
          <p className="max-w-xl text-sm text-foreground-600 md:text-base">
            made for freelancers, studios, and agencies who want their pitch process to feel as
            premium as the work itself.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {[
            {
              step: "01",
              title: "scan",
              copy: "drop in a prospect url and pull the structure, copy, links, and brand cues.",
              icon: Globe,
            },
            {
              step: "02",
              title: "ai rebuilds",
              copy: "content gets reorganized into a sharper story with better hierarchy and momentum.",
              icon: Sparkles,
            },
            {
              step: "03",
              title: "share & close",
              copy: "send a live preview link, collect feedback, and track who is actually looking.",
              icon: Layers3,
            },
          ].map((item, index) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.step}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.4 }}
                custom={index * 0.08}
                variants={fadeUp}
              >
                <Card className="glass-panel h-full rounded-[30px] border-white/60">
                  <CardBody className="gap-4 p-6">
                    <div className="flex items-center justify-between">
                      <p className="text-sm uppercase tracking-[0.35em] text-foreground-400">{item.step}</p>
                      <div className="rounded-2xl bg-primary/10 p-3 text-primary">
                        <Icon className="h-5 w-5" />
                      </div>
                    </div>
                    <h3 className="font-[family-name:var(--font-space-grotesk)] text-2xl font-semibold">
                      {item.title}
                    </h3>
                    <p className="text-foreground-600">{item.copy}</p>
                  </CardBody>
                </Card>
              </motion.div>
            );
          })}
        </div>
      </section>

      <section id="features" className="mx-auto mt-16 max-w-6xl px-4 md:px-6">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {landingFeatures.map((feature, index) => (
            <motion.div
              key={feature}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.4 }}
              custom={index * 0.05}
              variants={fadeUp}
            >
              <Card className="glass-panel min-h-[170px] rounded-[28px] border-white/50">
                <CardBody className="gap-4 p-6">
                  <CheckCircle2 className="h-5 w-5 text-secondary" />
                  <p className="text-lg leading-relaxed text-foreground-700">{feature}</p>
                </CardBody>
              </Card>
            </motion.div>
          ))}
        </div>
      </section>

      <section id="testimonials" className="mx-auto mt-16 max-w-6xl px-4 md:px-6">
        <div className="overflow-hidden rounded-[36px] bg-[linear-gradient(135deg,_#4c1d95_0%,_#7c3aed_45%,_#c084fc_100%)] px-6 py-12 text-white md:px-10">
          <p className="text-xs uppercase tracking-[0.35em] text-white/70">proof</p>
          <div className="mt-5 grid gap-6 md:grid-cols-[1.1fr_0.9fr]">
            <div>
              <h2 className="font-[family-name:var(--font-instrument-serif)] text-4xl md:text-6xl">
                “it felt like we skipped straight to the reveal instead of sending another boring
                deck.”
              </h2>
            </div>
            <div className="space-y-4 text-white/78">
              <p>
                agencies use Pitch to turn cold outreach into something visual, fast, and hard to
                ignore. no pdf maze. no giant proposal lag.
              </p>
              <p className="font-semibold text-white">studio lumen, redesign sprint lead</p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto mt-16 max-w-6xl px-4 md:px-6">
        <div className="glass-panel rounded-[36px] px-6 py-10 md:px-10 md:py-14">
          <p className="text-xs uppercase tracking-[0.35em] text-foreground-500">cta</p>
          <div className="mt-4 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <h2 className="font-[family-name:var(--font-space-grotesk)] text-3xl font-semibold md:text-5xl">
                the next pitch you send can feel like the project already started
              </h2>
              <p className="mt-3 text-foreground-600">
                connect Supabase, wire your keys, and start sending proposal previews instead of
                static docs.
              </p>
            </div>
            <Button as={Link} href="/auth" color="primary" radius="full" size="lg">
              open the app
            </Button>
          </div>
        </div>
      </section>

      <footer className="mx-auto mt-10 flex max-w-6xl flex-col gap-4 px-4 pb-10 text-sm text-foreground-500 md:flex-row md:items-center md:justify-between md:px-6">
        <p>Pitch</p>
        <div className="flex gap-6">
          <Link href="/auth">auth</Link>
          <Link href="/dashboard">dashboard</Link>
          <Link href="/dashboard/settings">settings</Link>
        </div>
      </footer>
    </div>
  );
}
