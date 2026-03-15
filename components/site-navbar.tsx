"use client";

import Link from "next/link";
import { Button, Navbar, NavbarBrand, NavbarContent, NavbarItem } from "@heroui/react";

export function SiteNavbar() {
  return (
    <Navbar
      maxWidth="xl"
      className="glass-panel sticky top-4 z-40 mx-auto mt-4 max-w-6xl rounded-full border border-white/50"
    >
      <NavbarBrand>
        <Link href="/" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-white shadow-lg shadow-primary/30">
            P
          </div>
          <div>
            <p className="font-[family-name:var(--font-space-grotesk)] text-lg font-semibold">
              Pitch
            </p>
            <p className="text-xs text-foreground-500">winning proposal engine</p>
          </div>
        </Link>
      </NavbarBrand>
      <NavbarContent justify="center" className="hidden gap-6 md:flex">
        <NavbarItem>
          <Link href="#how-it-works">How it works</Link>
        </NavbarItem>
        <NavbarItem>
          <Link href="#features">Features</Link>
        </NavbarItem>
        <NavbarItem>
          <Link href="#testimonials">Proof</Link>
        </NavbarItem>
      </NavbarContent>
      <NavbarContent justify="end">
        <NavbarItem className="hidden sm:flex">
          <Button as={Link} href="/auth" variant="light" radius="full">
            sign in
          </Button>
        </NavbarItem>
        <NavbarItem>
          <Button as={Link} href="/auth" color="primary" radius="full">
            start pitching
          </Button>
        </NavbarItem>
      </NavbarContent>
    </Navbar>
  );
}
