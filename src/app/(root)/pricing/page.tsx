import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, Crown, Sparkles } from "lucide-react";
import { GlassNavbar } from "@/components/home/glass-navbar";
import { HomeBackground } from "@/components/home/home-background";

const plans = [
  {
    name: "Free",
    description: "Explore Craftly and ship your first ideas.",
    price: "$0",
    cadence: "forever",
    features: ["2 shared AI requests", "Live app previews", "Prompt-based edits", "Code you can inspect"],
    action: "Back to dashboard",
    href: "/dashboard",
    featured: false,
  },
  {
    name: "Pro",
    description: "More room to build, iterate, and launch.",
    price: "$20",
    cadence: "per month",
    features: ["Unlimited personal projects", "Priority AI generation", "Faster preview builds", "Version history and exports"],
    action: "Start with Pro",
    href: "/sign-up?plan=pro",
    featured: true,
  },
  {
    name: "Team",
    description: "A shared workspace for teams building together.",
    price: "$49",
    cadence: "per month",
    features: ["Everything in Pro", "Shared team workspace", "Collaborator permissions", "Priority support"],
    action: "Choose Team",
    href: "/sign-up?plan=team",
    featured: false,
  },
];

export default function PricingPage() {
  return (
    <div className="relative min-h-screen overflow-hidden">
      <HomeBackground />
      <GlassNavbar />

      <main className="relative mx-auto w-full max-w-6xl px-5 pb-16 pt-28 sm:px-8 sm:pt-36">
        <div className="mx-auto max-w-3xl text-center">
          <Link
            href="/dashboard"
            className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            Back to workspace
          </Link>
          <div className="mx-auto mb-5 flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Crown className="size-6" />
          </div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Simple, transparent pricing</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-6xl">Choose the room you need to build.</h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
            Start free, upgrade when your ideas need more momentum, and keep full ownership of the apps you create.
          </p>
        </div>

        <section className="mt-12 grid gap-5 lg:grid-cols-3" aria-label="Craftly pricing plans">
          {plans.map((plan) => (
            <article
              key={plan.name}
              className={`relative flex flex-col rounded-3xl border p-6 shadow-sm backdrop-blur-xl sm:p-7 ${
                plan.featured
                  ? "border-primary/50 bg-primary/[0.07] shadow-xl shadow-primary/10"
                  : "border-border/70 bg-card/70"
              }`}
            >
              {plan.featured && (
                <div className="absolute -top-3 left-6 inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground shadow-sm">
                  <Sparkles className="size-3.5" />
                  Most popular
                </div>
              )}
              <h2 className="text-xl font-semibold tracking-tight">{plan.name}</h2>
              <p className="mt-2 min-h-12 text-sm leading-6 text-muted-foreground">{plan.description}</p>
              <div className="mt-6 flex items-end gap-2">
                <span className="text-4xl font-semibold tracking-tight">{plan.price}</span>
                <span className="pb-1 text-sm text-muted-foreground">{plan.cadence}</span>
              </div>
              <ul className="mt-7 space-y-3 border-t border-border/60 pt-6 text-sm">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
              <Link
                href={plan.href}
                className={`mt-8 inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition ${
                  plan.featured
                    ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20 hover:bg-primary/90"
                    : "border border-border bg-background/70 hover:bg-accent"
                }`}
              >
                {plan.action}
                <ArrowRight className="size-4" />
              </Link>
            </article>
          ))}
        </section>

        <section className="mx-auto mt-10 max-w-3xl rounded-2xl border border-border/60 bg-card/55 p-5 text-center text-sm leading-6 text-muted-foreground backdrop-blur sm:p-6">
          <p>
            Plans are billed monthly and can be changed at any time. Paid checkout is being finalized, so selecting a paid plan currently starts the onboarding flow.
          </p>
          <p className="mt-2">
            By continuing, you agree to our{" "}
            <Link href="/terms" className="font-medium text-foreground underline underline-offset-4 hover:text-primary">
              Terms and Conditions
            </Link>{" "}
            and acknowledge our privacy practices.
          </p>
        </section>
      </main>
    </div>
  );
}
