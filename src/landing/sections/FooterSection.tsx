"use client";

import { Container } from "@/src/landing/primitives/Container";
import type { LandingPageSchema, ResolvedLandingTheme } from "@/src/landing/engine/types";

export function FooterSection({
  schema,
  theme,
}: {
  schema: LandingPageSchema;
  theme: ResolvedLandingTheme;
}) {
  return (
    <footer id="footer" className="pb-12 pt-16">
      <Container theme={theme}>
        <div
          className="flex flex-col gap-6 border-t pt-6 md:flex-row md:items-end md:justify-between"
          style={{ borderColor: "var(--landing-border)" }}
        >
          <div>
            <p
              className="uppercase tracking-[0.32em]"
              style={{
                color: "var(--landing-accent)",
                fontFamily: theme.typography.labelFamily,
                fontSize: theme.typography.labelSize,
              }}
            >
              {schema.company.name}
            </p>
            <p
              className="mt-3 max-w-xl"
              style={{
                color: "var(--landing-ink-muted)",
                fontFamily: theme.typography.bodyFamily,
              }}
            >
              Schema-driven landing page rendering with theme-controlled design and motion.
            </p>
          </div>
          <div
            className="flex flex-col gap-2 text-sm md:text-right"
            style={{
              color: "var(--landing-ink-muted)",
              fontFamily: theme.typography.bodyFamily,
            }}
          >
            {schema.footer?.contact?.address ? <span>{schema.footer.contact.address}</span> : null}
            {schema.footer?.contact?.phone ? <span>{schema.footer.contact.phone}</span> : null}
          </div>
        </div>
      </Container>
    </footer>
  );
}
