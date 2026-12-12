"use client";

// update by Alpha: give the homepage an animated, outcome-focused hero.

import { useEffect, useState } from "react";
import { ArrowRight, Sparkles } from "lucide-react";

const outcomes = [
  "launch-ready apps.",
  "products people love.",
  "ideas you can ship.",
  "your next big thing.",
];

export function HeroHeading() {
  const [outcomeIndex, setOutcomeIndex] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const interval = window.setInterval(() => {
      setOutcomeIndex((index) => (index + 1) % outcomes.length);
    }, 3200);

    return () => window.clearInterval(interval);
  }, []);

  return (
    <section className="w-full" aria-labelledby="home-hero-heading">
      <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/15 bg-background/70 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary shadow-sm backdrop-blur">
        <Sparkles className="size-3.5" aria-hidden="true" />
        Your AI product studio
      </div>

      <h1
        id="home-hero-heading"
        aria-label="Turn bold ideas into launch-ready apps."
        className="text-balance text-4xl font-semibold leading-[1.08] tracking-[-0.045em] sm:text-5xl lg:text-6xl"
      >
        Turn bold ideas into
        <span
          key={outcomeIndex}
          aria-hidden="true"
          className="mt-1 block text-primary motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-500"
        >
          {outcomes[outcomeIndex]}
        </span>
      </h1>

      <p className="mx-auto mt-5 max-w-2xl text-pretty text-sm leading-6 text-muted-foreground sm:text-base sm:leading-7">
        Describe what you want to ship. Craftly turns your direction into a working app you can preview and refine.
      </p>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-xs font-medium text-muted-foreground">
        <span><span className="mr-1.5 text-primary">01</span>Describe</span>
        <ArrowRight className="size-3.5 opacity-50" aria-hidden="true" />
        <span><span className="mr-1.5 text-primary">02</span>Generate</span>
        <ArrowRight className="size-3.5 opacity-50" aria-hidden="true" />
        <span><span className="mr-1.5 text-primary">03</span>Refine</span>
      </div>
    </section>
  );
}
