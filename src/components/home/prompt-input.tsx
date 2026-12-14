"use client";
// update by Alpha: await project creation before navigating to its workspace.

import { useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { ArrowUpRight, RefreshCw, Sparkles, WandSparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupText,
  InputGroupTextarea,
} from "@/components/ui/input-group";
import { Spinner } from "@/components/ui/spinner";

import {
  getRandomPromptTemplate,
  promptTemplateCategories,
  type PromptTemplate,
} from "@/components/home/prompt-templates";
import { useCreateProject } from "@/features/projects/hooks/projects";
import { useModelAccess } from "@/features/messages/hooks/model-access";
import { GeminiApiKeyDialog } from "@/components/settings/gemini-api-key-dialog";

const placeholderExamples = [
  "Build a polished SaaS landing page with pricing...",
  "Create a dashboard to manage projects and tasks...",
  "Design a portfolio that makes my work stand out...",
  "Make a booking app with a live calendar...",
];

function shuffleTemplates(templates: PromptTemplate[]) {
  return [...templates].sort(() => Math.random() - 0.5);
}

export function PromptInput() {
  const [prompt, setPrompt] = useState("");
  const router = useRouter();
  const [activeCategory, setActiveCategory] = useState(0);
  const [visibleTemplates, setVisibleTemplates] = useState<PromptTemplate[]>(
    () => promptTemplateCategories[0]?.templates ?? [],
  );
  const [ideasRevision, setIdeasRevision] = useState(0);
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [placeholderLength, setPlaceholderLength] = useState(0);
  const [isDeletingPlaceholder, setIsDeletingPlaceholder] = useState(false);
  const { mutateAsync: createProject, isPending } = useCreateProject();
  const { isLoaded, isSignedIn } = useAuth();
  const { data: modelAccess, isPending: isCheckingAccess } = useModelAccess(
    Boolean(isLoaded && isSignedIn),
  );
  // update by Alpha: prevent unsigned users and exhausted accounts from dispatching model jobs.
  const canUseModel = Boolean(
    isLoaded &&
      isSignedIn &&
      modelAccess &&
      (modelAccess.hasGeminiApiKey || modelAccess.sharedRequestsRemaining > 0),
  );
  const activeTemplates = visibleTemplates;
  const animatedPlaceholder = placeholderExamples[placeholderIndex] ?? placeholderExamples[0];

  // update by Alpha: cycle through typed prompt ideas while the composer is empty.
  useEffect(() => {
    if (prompt || isPending) return;

    const isPhraseComplete = placeholderLength === animatedPlaceholder.length;
    const delay = isDeletingPlaceholder
      ? 28
      : isPhraseComplete
        ? 1400
        : 48;

    const timeout = window.setTimeout(() => {
      if (!isDeletingPlaceholder && !isPhraseComplete) {
        setPlaceholderLength((length) => length + 1);
      } else if (!isDeletingPlaceholder && isPhraseComplete) {
        setIsDeletingPlaceholder(true);
      } else if (placeholderLength > 0) {
        setPlaceholderLength((length) => length - 1);
      } else {
        setIsDeletingPlaceholder(false);
        setPlaceholderIndex((index) => (index + 1) % placeholderExamples.length);
      }
    }, delay);

    return () => window.clearTimeout(timeout);
  }, [animatedPlaceholder.length, isDeletingPlaceholder, isPending, placeholderLength, prompt]);

  async function handleSubmit() {
    const value = prompt.trim();
    if (!value || isPending) return;
    if (!isLoaded || !isSignedIn) {
      toast.error("Sign in to use Craftly AI. You’ll get 2 shared-model requests.");
      return;
    }
    if (!canUseModel) {
      toast.error(
        modelAccess?.sharedRequestsRemaining === 0
          ? "Add your Gemini API key to continue building."
          : "Checking your AI access. Please try again in a moment.",
      );
      return;
    }

    try {
      const project = await createProject(value);
      // update by Alpha: force the newly created workspace route after the action resolves.
      router.push(`/project/${project.id}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to create project");
    }
  }

  /**
   * Replace the textarea contents with a chosen template prompt.
   *
   * @param nextPrompt - The template prompt text to load into the input.
   */
  function applySuggestion(nextPrompt: string) {
    setPrompt(nextPrompt);
  }

  /**
   * Replace the starter cards with the next category and a fresh card order,
   * then load the first fresh idea into the composer.
   */
  function shuffleSuggestions() {
    const nextCategory = (activeCategory + 1) % promptTemplateCategories.length;
    const nextTemplates = shuffleTemplates(
      promptTemplateCategories[nextCategory]?.templates ?? [getRandomPromptTemplate()],
    );
    const nextTemplate = nextTemplates[0];

    if (nextCategory >= 0) {
      setActiveCategory(nextCategory);
      setVisibleTemplates(nextTemplates);
      setIdeasRevision((revision) => revision + 1);
    }
    setPrompt(nextTemplate.prompt);
  }

  function selectCategory(index: number) {
    setActiveCategory(index);
    setVisibleTemplates(promptTemplateCategories[index]?.templates ?? []);
    setIdeasRevision((revision) => revision + 1);
  }

  return (
    <div className="flex w-full flex-col gap-6">
      <InputGroup className="h-auto min-h-32 flex-col rounded-2xl border-border/60 bg-card/50 shadow-sm backdrop-blur-sm has-[>textarea]:h-auto">
        <InputGroupTextarea
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          placeholder={prompt ? "" : animatedPlaceholder.slice(0, placeholderLength)}
          rows={4}
          // disabled={isPending}
          className="min-h-24 px-4 pt-4 text-sm"
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              handleSubmit();
            }
          }}
        />
        <InputGroupAddon
          align="block-end"
          className="w-full justify-between border-t border-border/50 px-3 py-2"
        >
          {/* update by Alpha: replace the old model selector with Craftly's own AI identity. */}
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <div className="flex h-8 items-center gap-2 rounded-full border border-primary/15 bg-primary/5 px-3 text-xs font-medium text-foreground">
              <Sparkles className="size-3.5 text-primary" />
              <InputGroupText className="text-xs font-medium text-foreground">Craftly AI</InputGroupText>
            </div>
            {isLoaded && isSignedIn ? (
              <>
                <span className="text-xs text-muted-foreground" aria-live="polite">
                  {isCheckingAccess
                    ? "Checking AI access…"
                    : modelAccess?.hasGeminiApiKey
                      ? "Using your Gemini key"
                      : modelAccess?.sharedRequestsRemaining === 0
                        ? "2 shared requests used"
                        : `${modelAccess?.sharedRequestsRemaining ?? 2} shared requests left`}
                </span>
                <GeminiApiKeyDialog hasApiKey={Boolean(modelAccess?.hasGeminiApiKey)} />
              </>
            ) : isLoaded ? (
              <Link href="/sign-in" className="text-xs font-medium text-primary hover:underline">
                Sign in for 2 shared requests
              </Link>
            ) : null}
          </div>
          <InputGroupButton
            size="icon-sm"
            variant="default"
            onClick={handleSubmit}
            disabled={!prompt.trim() || isPending || !canUseModel}
            aria-label="Submit prompt"
            title="Generate with Craftly AI"
          >
            {isPending ? <Spinner className="size-4" /> : <WandSparkles />}
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>

      <section className="w-full rounded-2xl border border-border/50 bg-card/45 p-4 text-left shadow-sm backdrop-blur-sm sm:p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold tracking-tight">Start with an idea</h2>
            <p className="mt-1 text-xs text-muted-foreground">Pick a direction or describe your own.</p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="rounded-full text-muted-foreground hover:text-foreground"
            disabled={isPending}
            onClick={shuffleSuggestions}
          >
            <RefreshCw />
            Surprise me
          </Button>
        </div>

        {/* update by Alpha: make starter ideas switch by category instead of listing every preset together. */}
        <div className="mb-4 flex flex-wrap gap-2 pb-1">
          {promptTemplateCategories.map((category, index) => (
            <Button
              key={category.name}
              type="button"
              size="sm"
              variant={activeCategory === index ? "secondary" : "ghost"}
              className={`shrink-0 rounded-full transition-all duration-300 ease-out hover:-translate-y-0.5 hover:bg-primary/8 hover:text-primary active:scale-95 ${activeCategory === index ? "scale-[1.03] bg-primary/10 text-primary shadow-sm hover:bg-primary/15" : "text-muted-foreground"}`}
              aria-pressed={activeCategory === index}
              onClick={() => selectCategory(index)}
            >
              {category.name}
            </Button>
          ))}
        </div>

        <div
          key={`${promptTemplateCategories[activeCategory]?.name}-${ideasRevision}`}
          className="grid gap-2 motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-[0.98] motion-safe:slide-in-from-bottom-2 duration-500 ease-out sm:grid-cols-2"
        >
          {activeTemplates.map(({ label, icon: Icon, prompt: templatePrompt }, index) => (
            <button
              key={label}
              type="button"
              disabled={isPending}
              onClick={() => applySuggestion(templatePrompt)}
              style={{ animationDelay: `${index * 70}ms` }}
              className="group flex min-w-0 items-center gap-3 rounded-xl border border-border/55 bg-background/60 p-3 text-left transition-all duration-300 ease-out hover:-translate-y-1 hover:border-primary/35 hover:bg-primary/[0.045] hover:shadow-md focus-visible:-translate-y-0.5 focus-visible:border-primary/45 focus-visible:ring-2 focus-visible:ring-primary/25 disabled:pointer-events-none disabled:opacity-50"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground transition-all duration-300 group-hover:rotate-3 group-hover:bg-primary/10 group-hover:text-primary">
                <Icon className="size-4 transition-transform duration-300 group-hover:scale-110" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{label}</span>
                <span className="mt-0.5 block truncate text-xs text-muted-foreground">{templatePrompt}</span>
              </span>
              <ArrowUpRight className="size-4 shrink-0 text-muted-foreground/50 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary" />
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
