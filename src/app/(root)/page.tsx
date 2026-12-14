import Link from "next/link";
import { ArrowRight, Check, Code2, Layers3, Sparkles, WandSparkles } from "lucide-react";
import { GlassNavbar } from "@/components/home/glass-navbar";
import { HomeBackground } from "@/components/home/home-background";
import { ClientShowcase } from "@/components/home/client-showcase";

// update by Alpha: make the root route a public landing page before sign-in.
const steps = [
  {
    icon: WandSparkles,
    title: "Describe your idea",
    description: "Tell Craftly what you want to build in plain language.",
  },
  {
    icon: Code2,
    title: "Get a working app",
    description: "Your AI agent writes the code and prepares a live preview.",
  },
  {
    icon: Layers3,
    title: "Keep refining",
    description: "Ask for changes, edit files, and see updates in your workspace.",
  },
];

export default function Home() {
  return (
    <div className="relative min-h-screen overflow-hidden">
      <HomeBackground />
      <GlassNavbar />

      <main className="relative mx-auto flex w-full max-w-6xl flex-col px-5 pb-20 pt-32 sm:px-8 sm:pt-40">
        <section className="mx-auto flex max-w-4xl flex-col items-center text-center">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/15 bg-background/75 px-3.5 py-2 text-xs font-medium text-primary shadow-sm backdrop-blur">
            <Sparkles className="size-3.5" aria-hidden="true" />
            Your idea to a working app
          </div>

          <h1 className="text-balance text-4xl font-semibold tracking-tight sm:text-6xl lg:text-7xl">
            Build what you imagine.
            <span className="mt-2 block bg-gradient-to-r from-primary via-violet-500 to-sky-500 bg-clip-text text-transparent">
              Just describe it.
            </span>
          </h1>
          <p className="mt-6 max-w-2xl text-pretty text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
            Craftly turns your prompts into real web apps. Start with an idea,
            watch it come together, then keep shaping it in your live workspace.
          </p>

          <div className="mt-8 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
            <Link
              href="/sign-up"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition hover:-translate-y-0.5 hover:bg-primary/90"
            >
              Start building free
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link
              href="/sign-in"
              className="inline-flex h-12 items-center justify-center rounded-full border border-border bg-background/70 px-6 text-sm font-semibold transition hover:bg-accent"
            >
              Log in
            </Link>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
            {["Live app previews", "Prompt-based edits", "Code you can inspect"].map((item) => (
              <span key={item} className="inline-flex items-center gap-1.5">
                <Check className="size-3.5 text-primary" aria-hidden="true" />
                {item}
              </span>
            ))}
          </div>

          <div className="mt-14 w-full rounded-3xl border border-border/70 bg-background/65 p-2 shadow-2xl shadow-primary/10 backdrop-blur-xl sm:mt-16 sm:p-3">
            <div className="overflow-hidden rounded-[1.25rem] border border-border/60 bg-card text-left">
              <div className="flex items-center gap-2 border-b border-border/60 px-4 py-3">
                <span className="size-2.5 rounded-full bg-rose-400" />
                <span className="size-2.5 rounded-full bg-amber-400" />
                <span className="size-2.5 rounded-full bg-emerald-400" />
                <span className="ml-2 truncate rounded-full bg-muted px-3 py-1 text-[11px] text-muted-foreground">
                  craftly.app / your-workspace
                </span>
              </div>
              <div className="grid min-h-64 md:grid-cols-[0.8fr_1.2fr]">
                <div className="border-b border-border/60 p-5 md:border-b-0 md:border-r sm:p-7">
                  <div className="mb-5 flex items-center gap-2 text-sm font-semibold">
                    <span className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Sparkles className="size-4" aria-hidden="true" />
                    </span>
                    Craftly workspace
                  </div>
                  <div className="ml-3 border-l border-border pl-4">
                    <p className="rounded-2xl rounded-tl-sm bg-muted px-4 py-3 text-sm leading-6 text-foreground">
                      Build a simple project dashboard with task cards and a
                      weekly progress chart.
                    </p>
                    <p className="mt-5 text-sm leading-6 text-muted-foreground">
                      I’m putting together your dashboard and preparing its
                      interactive preview...
                    </p>
                  </div>
                  <div className="mt-7 rounded-xl border border-border/70 bg-background px-4 py-3 text-xs text-muted-foreground">
                    Describe an update for your app…
                  </div>
                </div>

                <div className="flex flex-col bg-muted/25 p-5 sm:p-7">
                  <div className="mb-5 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold">Weekly overview</p>
                      <p className="mt-1 text-xs text-muted-foreground">Project progress at a glance</p>
                    </div>
                    <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">Live preview</span>
                  </div>
                  <div className="grid flex-1 grid-cols-3 gap-3">
                    {[
                      ["In progress", "08", "bg-primary/15"],
                      ["Completed", "24", "bg-emerald-500/15"],
                      ["On track", "92%", "bg-sky-500/15"],
                    ].map(([label, value, color]) => (
                      <div key={label} className="rounded-xl border border-border/60 bg-background p-3 sm:p-4">
                        <span className={`mb-4 block h-1.5 w-8 rounded-full ${color}`} />
                        <p className="text-xl font-semibold tracking-tight sm:text-2xl">{value}</p>
                        <p className="mt-1 text-[11px] text-muted-foreground sm:text-xs">{label}</p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 flex h-20 items-end gap-2 rounded-xl border border-border/60 bg-background px-4 pt-4 sm:h-24">
                    {[34, 51, 42, 72, 59, 86, 68, 96, 75, 100, 82, 91].map((height, index) => (
                      <span
                        key={index}
                        className="flex-1 rounded-t-sm bg-gradient-to-t from-primary/70 to-primary/25"
                        style={{ height: `${height}%` }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto mt-20 w-full max-w-5xl sm:mt-28">
          <div className="mx-auto mb-8 max-w-xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">From idea to iteration</p>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">A simple way to bring apps to life</h2>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {steps.map(({ icon: Icon, title, description }, index) => (
              <article key={title} className="rounded-2xl border border-border/60 bg-card/65 p-5 shadow-sm backdrop-blur sm:p-6">
                <div className="mb-5 flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="size-5" aria-hidden="true" />
                </div>
                <p className="text-xs font-medium text-muted-foreground">0{index + 1}</p>
                <h3 className="mt-2 font-semibold tracking-tight">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
              </article>
            ))}
          </div>
        </section>

        <div className="mt-16 w-full sm:mt-20">
          <ClientShowcase showDemos />
        </div>

        <section className="mt-16 flex flex-col items-center justify-between gap-5 rounded-3xl border border-primary/15 bg-primary/[0.04] px-6 py-8 text-center sm:mt-20 sm:flex-row sm:px-10 sm:py-9 sm:text-left">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">Ready to build your first app?</h2>
            <p className="mt-2 text-sm text-muted-foreground">Create an account and start with an idea.</p>
          </div>
          <Link
            href="/sign-up"
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
          >
            Get started
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </section>
      </main>
    </div>
  );
}
