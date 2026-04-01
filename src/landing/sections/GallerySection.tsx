"use client";

import { Image } from "@heroui/react";

import { Container } from "@/src/landing/primitives/Container";
import { SectionHeading } from "@/src/landing/primitives/SectionHeading";
import { SectionReveal } from "@/src/landing/primitives/SectionReveal";
import { Card } from "@/src/landing/primitives/Card";
import type { GallerySection as GallerySectionType, ResolvedLandingTheme } from "@/src/landing/engine/types";

export function GallerySection({
  section,
  theme,
}: {
  section: GallerySectionType;
  theme: ResolvedLandingTheme;
}) {
  const images =
    section.images.length > 0
      ? section.images
      : [
          { alt: "Imagery placeholder one", caption: "Images coming soon" },
          { alt: "Imagery placeholder two", caption: "Pulled from schema fallback" },
          { alt: "Imagery placeholder three", caption: "No crash, no empty hole" },
        ];

  return (
    <section id={section.id}>
      <Container theme={theme}>
        <SectionReveal theme={theme}>
          <SectionHeading
            theme={theme}
            eyebrow={section.eyebrow}
            title={section.headline || "See the atmosphere"}
            body={section.body}
          />
        </SectionReveal>
        <div className="mt-8 grid gap-4 md:grid-cols-3" style={{ gap: theme.spacing.sectionGap }}>
          {images.map((image, index) => (
            <SectionReveal
              key={`${image.alt}-${index}`}
              theme={theme}
              delay={index * theme.motion.revealStagger}
            >
              <Card theme={theme} className="overflow-hidden">
                {image.src ? (
                  <Image
                    removeWrapper
                    src={image.src}
                    alt={image.alt}
                    className="h-64 w-full rounded-[1.15rem] object-cover"
                  />
                ) : (
                  <div
                    className="h-64 rounded-[1.15rem]"
                    style={{
                      background:
                        "linear-gradient(140deg, var(--landing-accent-soft) 0%, color-mix(in srgb, var(--landing-canvas-alt) 68%, var(--landing-accent) 18%) 100%)",
                    }}
                  />
                )}
                <div>
                  <p
                    style={{
                      color: "var(--landing-ink)",
                      fontFamily: theme.typography.headingFamily,
                      fontSize: "1.1rem",
                    }}
                  >
                    {image.alt}
                  </p>
                  {image.caption ? (
                    <p
                      className="mt-2"
                      style={{
                        color: "var(--landing-ink-muted)",
                        fontFamily: theme.typography.bodyFamily,
                      }}
                    >
                      {image.caption}
                    </p>
                  ) : null}
                </div>
              </Card>
            </SectionReveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
