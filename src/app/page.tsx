import { GlassNavbar } from "@/components/ui/home/glass-navbar";
import { HomeBackground } from "@/components/ui/home/home-background";
import { PromptInput } from "@/components/ui/home/prompt-input";

export default function Home() {
  return (
    <div className="relative flex min-h-full flex-1 flex-col overflow-hidden">
      <HomeBackground />
      <GlassNavbar />
      <main className="flex flex-1 flex-col items-center px-4 pb-16 pt-28">
        <div className="flex w-full max-w-3xl flex-col items-center gap-8 text-center">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            What do you want to create?
          </h1>
          <PromptInput />
        </div>
      </main>
    </div>
  );
}