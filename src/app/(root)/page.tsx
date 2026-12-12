import { GlassNavbar } from "@/components/home/glass-navbar";
import { HomeBackground } from "@/components/home/home-background";
//import { ProjectGrid } from "@/components/home/project-grid";
// update by Alpha: compose the new product-oriented hero into the home page.
import { HeroHeading } from "@/components/home/hero-heading";
import { PromptInput } from "@/components/home/prompt-input";
import { ProjectGrid } from "@/features/projects/components/project-grid";


/**
 * Home (dashboard) page.
 *
 * Renders the decorative background, the glass navbar, the main prompt input for
 * starting a new build, and the grid of the user's existing projects.
 */
export default function Home() {

  return (
    <div className="relative flex min-h-full flex-1 flex-col overflow-hidden">
      <HomeBackground />
      <GlassNavbar />
      <main className="flex flex-1 flex-col items-center px-4 pb-16 pt-28">
        <div className="flex w-full max-w-4xl flex-col items-center gap-7 text-center">
          <HeroHeading />
          <PromptInput />
        </div>

        <div className="mt-20 w-full max-w-6xl border-t border-border/50 pt-12 sm:mt-24 sm:pt-14">
          <ProjectGrid />
        </div>
      </main>
    </div>
  );
}
