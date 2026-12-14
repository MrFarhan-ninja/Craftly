"use client";

import { UserButton, useAuth } from "@clerk/nextjs";
import Link from "next/link";
import { ModeToggle } from "@/components/ui/mode-toggle";


export function GlassNavbar() {
  const { isLoaded, isSignedIn } = useAuth();

  return (
    <header className="pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-center px-4">
      <nav className="pointer-events-auto flex h-12 w-full max-w-3xl items-center justify-between rounded-full border border-border/50 bg-background/70 px-4 shadow-sm backdrop-blur-xl supports-backdrop-filter:bg-background/50">
        <Link href="/" className="flex items-center">
          <span className="text-lg font-semibold tracking-tight">Craftly</span>
        </Link>
        <div className="flex items-center gap-2">
          {/* update by Alpha: make light, dark, and system appearance available on public and app pages. */}
          <ModeToggle />
          {isLoaded &&
            (isSignedIn ? (
              <div className="flex items-center gap-3">
                <Link
                  href="/dashboard"
                  className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
                >
                  Dashboard
                </Link>
                <UserButton />
              </div>
            ) : (
              <div className="flex items-center gap-3 text-sm font-medium">
                <Link href="/sign-in" className="text-muted-foreground hover:text-foreground">
                  Log in
                </Link>
                <Link
                  href="/sign-up"
                  className="rounded-full bg-primary px-4 py-2 text-primary-foreground hover:bg-primary/90"
                >
                  Sign up
                </Link>
              </div>
            ))}
        </div>
      </nav>
    </header>
  );
}
