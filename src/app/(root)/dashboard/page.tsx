import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { GlassNavbar } from "@/components/home/glass-navbar";
import { HomeBackground } from "@/components/home/home-background";
import { HeroHeading } from "@/components/home/hero-heading";
import { PromptInput } from "@/components/home/prompt-input";
import { ClientShowcase } from "@/components/home/client-showcase";
import { DashboardProjectLibrary } from "@/components/home/dashboard-project-library";
import { onBoardUser } from "@/features/auth/actions";

// update by Alpha: move the authenticated app builder from `/` to `/dashboard`.
export const instant = false;

export default async function DashboardPage() {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in?redirect_url=/dashboard");

  await onBoardUser();

  return (
    <div className="relative flex min-h-full flex-1 flex-col overflow-hidden">
      <HomeBackground />
      <GlassNavbar />
      <main className="flex flex-1 flex-col items-center px-4 pb-16 pt-28">
        <div className="flex w-full max-w-4xl flex-col items-center gap-7 text-center">
          <HeroHeading />
          <PromptInput />
        </div>

        <div className="mt-14 w-full max-w-6xl sm:mt-16">
          <ClientShowcase />
        </div>

        <div className="mt-16 w-full max-w-6xl border-t border-border/50 pt-12 sm:mt-20 sm:pt-14">
          <DashboardProjectLibrary />
        </div>
      </main>
    </div>
  );
}
