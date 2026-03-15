"use client";

import { Button, Card, CardBody, Chip } from "@heroui/react";

type PreviewData = {
  client_name: string;
  original_url: string;
  processed_schema: Record<string, unknown> | null;
  brand_colors: string[] | null;
};

type ProfileData = {
  full_name: string | null;
  business_name: string | null;
  tagline: string | null;
  public_email: string | null;
  website_url: string | null;
  instagram_url: string | null;
  show_branding: boolean;
};

function sectionCopy(preview: PreviewData) {
  const schema = preview.processed_schema ?? {};

  return {
    headline:
      (schema.hero_headline as string | undefined) ??
      `A sharper website story for ${preview.client_name}`,
    subheadline:
      (schema.hero_subheadline as string | undefined) ??
      "we rebuilt the original site into a premium proposal that makes the value obvious in seconds.",
    services:
      (schema.services as { title: string; description: string }[] | undefined) ?? [],
    testimonials:
      (schema.testimonials as { quote: string; author: string }[] | undefined) ?? [],
  };
}

export function PublicPreviewRenderer({
  preview,
  profile,
  onFeedbackPress,
}: {
  preview: PreviewData;
  profile: ProfileData | null;
  onFeedbackPress: () => void;
}) {
  const colors = preview.brand_colors ?? ["#7c3aed", "#f97316"];
  const copy = sectionCopy(preview);

  return (
    <div className="space-y-8">
      <section
        className="noise-overlay overflow-hidden rounded-[36px] px-8 py-14 text-white"
        style={{
          background: `linear-gradient(135deg, ${colors[0]} 0%, ${colors[1] ?? colors[0]} 100%)`,
        }}
      >
        <div className="relative z-10 max-w-3xl space-y-5">
          <Chip className="bg-white/15 text-white" variant="flat">
            redesign proposal
          </Chip>
          <h1 className="font-[family-name:var(--font-space-grotesk)] text-4xl font-semibold md:text-6xl">
            {copy.headline}
          </h1>
          <p className="max-w-2xl text-lg text-white/80">{copy.subheadline}</p>
          <div className="flex flex-wrap gap-3">
            <Button radius="full" color="default" className="bg-white text-black">
              book the walkthrough
            </Button>
            <Button radius="full" variant="bordered" className="border-white text-white">
              compare with current site
            </Button>
          </div>
        </div>
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <Card className="glass-panel">
          <CardBody className="gap-3 p-6">
            <p className="text-xs uppercase tracking-[0.3em] text-foreground-500">about</p>
            <h2 className="font-[family-name:var(--font-space-grotesk)] text-3xl font-semibold">
              rebuilt to win trust faster
            </h2>
            <p className="text-foreground-600">
              this proposal reorganizes the current website around clarity, proof, and clear next
              steps so prospects understand the value before a sales call even starts.
            </p>
          </CardBody>
        </Card>
        <Card className="glass-panel">
          <CardBody className="gap-3 p-6">
            <p className="text-xs uppercase tracking-[0.3em] text-foreground-500">contact</p>
            <h2 className="font-[family-name:var(--font-space-grotesk)] text-3xl font-semibold">
              ready to make this real?
            </h2>
            <p className="text-foreground-600">
              original site: {preview.original_url}
              <br />
              creator email: {profile?.public_email || "set your creator email in settings"}
            </p>
          </CardBody>
        </Card>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {(copy.services.length
          ? copy.services
          : [
              {
                title: "clear positioning",
                description: "lead with the strongest promise and trust-building proof",
              },
              {
                title: "modern layout",
                description: "make the offer feel premium on desktop and mobile",
              },
              {
                title: "conversion path",
                description: "guide visitors from curiosity to booked call with less friction",
              },
            ]
        ).map((service) => (
          <Card key={service.title} className="glass-panel">
            <CardBody className="gap-3 p-6">
              <h3 className="font-[family-name:var(--font-space-grotesk)] text-xl font-semibold">
                {service.title}
              </h3>
              <p className="text-sm text-foreground-600">{service.description}</p>
            </CardBody>
          </Card>
        ))}
      </section>

      <section className="grid gap-6 md:grid-cols-[1.2fr_0.8fr]">
        <Card className="glass-panel">
          <CardBody className="gap-3 p-6">
            <p className="text-xs uppercase tracking-[0.3em] text-foreground-500">gallery</p>
            <div className="grid gap-3 md:grid-cols-3">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="aspect-[4/5] rounded-[24px] bg-[linear-gradient(160deg,_rgba(124,58,237,0.8),_rgba(249,115,22,0.65))]"
                />
              ))}
            </div>
          </CardBody>
        </Card>
        <Card className="glass-panel">
          <CardBody className="gap-4 p-6">
            <p className="text-xs uppercase tracking-[0.3em] text-foreground-500">
              testimonials
            </p>
            {(copy.testimonials.length
              ? copy.testimonials
              : [
                  {
                    quote:
                      "this finally feels like a premium version of our brand instead of a brochure.",
                    author: "sample client voice",
                  },
                ]
            ).map((entry) => (
              <div key={entry.author} className="rounded-3xl bg-white/70 p-4">
                <p className="text-foreground-700">“{entry.quote}”</p>
                <p className="mt-3 text-sm uppercase tracking-[0.25em] text-foreground-400">
                  {entry.author}
                </p>
              </div>
            ))}
          </CardBody>
        </Card>
      </section>

      {profile?.show_branding ? (
        <section className="glass-panel rounded-[28px] p-6">
          <p className="text-xs uppercase tracking-[0.3em] text-foreground-500">creator</p>
          <h2 className="mt-3 font-[family-name:var(--font-space-grotesk)] text-2xl font-semibold">
            {profile.business_name || profile.full_name || "Your studio"}
          </h2>
          <p className="mt-2 text-foreground-600">
            {profile.tagline || "turn any website into a winning proposal"}
          </p>
        </section>
      ) : null}

      <Button
        color="primary"
        radius="full"
        className="fixed bottom-6 right-6 z-30 shadow-xl shadow-primary/30"
        onPress={onFeedbackPress}
      >
        leave feedback
      </Button>
    </div>
  );
}
