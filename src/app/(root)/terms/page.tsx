import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { GlassNavbar } from "@/components/home/glass-navbar";
import { HomeBackground } from "@/components/home/home-background";

export default function TermsPage() {
  return (
    <div className="relative min-h-screen overflow-hidden">
      <HomeBackground />
      <GlassNavbar />
      <main className="relative mx-auto w-full max-w-3xl px-5 pb-16 pt-28 sm:px-8 sm:pt-36">
        <Link
          href="/pricing"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Back to pricing
        </Link>
        <article className="mt-8 rounded-3xl border border-border/70 bg-card/75 p-6 shadow-sm backdrop-blur-xl sm:p-10">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Craftly legal</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight">Terms and Conditions</h1>
          <p className="mt-3 text-sm text-muted-foreground">Last updated: December 14, 2026</p>

          <div className="mt-8 space-y-7 text-sm leading-7 text-muted-foreground">
            <section>
              <h2 className="text-base font-semibold text-foreground">1. Using Craftly</h2>
              <p className="mt-2">Craftly helps you turn natural-language ideas into applications. You are responsible for the prompts, code, content, and projects created in your account.</p>
            </section>
            <section>
              <h2 className="text-base font-semibold text-foreground">2. Your account</h2>
              <p className="mt-2">Keep your account credentials secure and use Craftly only for lawful purposes. You may not abuse, disrupt, or attempt to gain unauthorized access to the service.</p>
            </section>
            <section>
              <h2 className="text-base font-semibold text-foreground">3. Plans and billing</h2>
              <p className="mt-2">Free and paid plans may include different usage limits and features. Pricing, billing intervals, and plan features are shown on the pricing page before a paid checkout is completed.</p>
            </section>
            <section>
              <h2 className="text-base font-semibold text-foreground">4. Generated content</h2>
              <p className="mt-2">Review generated code and content before using it in production. You are responsible for testing your applications and ensuring that your use of generated output complies with applicable law and third-party terms.</p>
            </section>
            <section>
              <h2 className="text-base font-semibold text-foreground">5. Changes</h2>
              <p className="mt-2">We may update these terms as Craftly evolves. If a material change affects your use of the service, we will provide notice through the product or your account contact details.</p>
            </section>
          </div>

          <div className="mt-10 border-t border-border/60 pt-6 text-sm text-muted-foreground">
            Questions about these terms? Contact the Craftly team through your account support channel.
          </div>
        </article>
      </main>
    </div>
  );
}
