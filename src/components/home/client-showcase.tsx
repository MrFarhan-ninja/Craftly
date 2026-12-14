"use client";

import { useUser } from "@clerk/nextjs";
import { ArrowUpRight, Check, Sparkles, Users } from "lucide-react";

const clientSignals = ["Plan", "Create", "Launch"];
const demoClients = [
  { name: "Maya Chen", role: "Product designer", project: "FocusFlow dashboard", tone: "from-violet-500 to-fuchsia-500" },
  { name: "Alex Rivera", role: "Indie founder", project: "Marketly storefront", tone: "from-sky-500 to-cyan-500" },
  { name: "Priya Shah", role: "Operations lead", project: "Team pulse workspace", tone: "from-emerald-500 to-teal-500" },
];

export function ClientShowcase({ showDemos = false }: { showDemos?: boolean }) {
  const { isLoaded, user } = useUser();
  const clientName = user?.fullName || user?.firstName || user?.username || "our latest client";
  const initials = clientName
    .split(" ")
    .map((part) => part.charAt(0))
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <section
      aria-labelledby="client-showcase-heading"
      className="group relative w-full overflow-hidden rounded-3xl border border-primary/15 bg-gradient-to-br from-primary/[0.08] via-background/80 to-background/60 px-5 py-6 text-left shadow-sm transition-all duration-500 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5 sm:px-7 sm:py-7"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -top-24 size-64 rounded-full bg-primary/10 blur-3xl transition-transform duration-700 group-hover:scale-125"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 left-1/3 size-56 rounded-full bg-sky-400/10 blur-3xl motion-safe:animate-pulse"
      />

      <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-xl">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/15 bg-background/70 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary shadow-sm">
            <Users className="size-3.5" />
            Used by our clients
          </div>
          <h2 id="client-showcase-heading" className="text-xl font-semibold tracking-tight sm:text-2xl">
            {showDemos
              ? "Creators are turning bold ideas into real products."
              : `Your next big idea starts here, ${isLoaded ? clientName : "builder"}.`}
          </h2>
          <p className="mt-2 max-w-lg text-sm leading-6 text-muted-foreground">
            Join creators and teams using Craftly to turn a clear direction into a polished product they can share.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            {clientSignals.map((signal, index) => (
              <div
                key={signal}
                className="flex items-center gap-2 rounded-full border border-border/60 bg-background/70 px-3 py-1.5 text-xs font-medium text-muted-foreground transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/25 hover:text-foreground"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <span className="flex size-4 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Check className="size-2.5" />
                </span>
                {signal}
              </div>
            ))}
          </div>
        </div>

        <div className="relative w-fit max-w-full shrink-0 self-center lg:self-auto lg:pr-3">
          <div className="absolute inset-[-18px] rounded-[2rem] border border-dashed border-primary/20 motion-safe:animate-[spin_18s_linear_infinite]" />
          <div className="relative flex w-[min(100%,360px)] min-w-0 items-center gap-3 rounded-2xl border border-border/60 bg-background/85 p-3 shadow-xl shadow-primary/5 backdrop-blur-md transition-transform duration-500 group-hover:-translate-y-1 group-hover:rotate-1">
            <div className="relative flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20">
              {initials || "C"}
              <span className="absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full border-2 border-background bg-emerald-500 text-white">
                <Sparkles className="size-2.5" />
              </span>
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{isLoaded ? clientName : "Craftly client"}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">Building with Craftly AI</p>
            </div>
            <ArrowUpRight className="ml-auto size-4 shrink-0 text-primary transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </div>
        </div>
      </div>

      {showDemos && (
        <div className="relative mt-7 overflow-hidden border-t border-border/50 pt-5" aria-label="Craftly client demos">
          <div className="animate-client-marquee flex w-max gap-3 motion-reduce:animate-none">
            {[...demoClients, ...demoClients].map(({ name, role, project, tone }, index) => {
            const demoInitials = name
              .split(" ")
              .map((part) => part.charAt(0))
              .join("")
              .toUpperCase();

            return (
              <article
                key={`${name}-${index}`}
                className="group/demo w-[min(78vw,280px)] shrink-0 rounded-2xl border border-border/60 bg-background/65 p-3.5 transition-all duration-300 hover:-translate-y-1 hover:border-primary/25 hover:bg-background/90 hover:shadow-md sm:w-[280px]"
              >
                <div className="flex items-center gap-3">
                  <div className={`flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${tone} text-xs font-semibold text-white shadow-sm transition-transform duration-300 group-hover/demo:rotate-3 group-hover/demo:scale-105`}>
                    {demoInitials}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{name}</p>
                    <p className="truncate text-xs text-muted-foreground">{role}</p>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-muted/60 px-3 py-2 text-xs">
                  <span className="truncate text-muted-foreground">{project}</span>
                  <ArrowUpRight className="size-3.5 shrink-0 text-primary transition-transform duration-300 group-hover/demo:-translate-y-0.5 group-hover/demo:translate-x-0.5" />
                </div>
              </article>
            );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
