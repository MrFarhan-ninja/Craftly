"use client";
// update by Alpha: use a standard Next link styled as the action button.

import { useCallback, useState } from "react";
import Link from "next/link";
import {
  Code,
  CrownIcon,
  EyeIcon,
  LoaderCircle,
  PanelRightClose,
  PanelRightOpen,
  Sparkles,
} from "lucide-react";
import { usePanelRef } from "react-resizable-panels";
import { Button } from "@/components/ui/button";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { ProjectFragment } from "@/features/projects/fragment-types";
import FragmentWeb from "./fragment-web";
import { FileExplorer } from "./file-explorer";
import MessageContainer from "./message-container";
import ProjectHeader from "./project-header";

/**
 * Top-level split-pane layout for a project workspace.
 *
 * Left pane: the project header and message conversation. Right pane: tabs to
 * switch between a live "Demo" preview ({@link FragmentWeb}) and the generated
 * "Code" ({@link FileExplorer}). Owns the selected fragment and active tab.
 *
 * @param projectId - The project to display.
 */
export function ProjectView({ projectId }: { projectId: string }) {
  const [activeFragment, setActiveFragment] = useState<ProjectFragment | null>(
    null
  );
  const [tabState, setTabState] = useState<"preview" | "code">("preview");
  const [previewRefreshKey, setPreviewRefreshKey] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isWorkspaceMinimized, setIsWorkspaceMinimized] = useState(false);
  const workspacePanelRef = usePanelRef();

  // update by Alpha: selecting a generated app always opens its Demo and restores the workspace pane.
  const handleSelectFragment = useCallback((fragment: ProjectFragment | null) => {
    if (!fragment) {
      setActiveFragment(null);
      return;
    }

    setActiveFragment(fragment);
    setTabState("preview");
    setIsWorkspaceMinimized(false);
    workspacePanelRef.current?.expand();
  }, [workspacePanelRef]);

  const minimizeWorkspace = () => {
    workspacePanelRef.current?.collapse();
    setIsWorkspaceMinimized(true);
  };

  const restoreWorkspace = () => {
    workspacePanelRef.current?.expand();
    setIsWorkspaceMinimized(false);
  };

  // update by Alpha: refresh the visible app immediately after saving an edited source file.
  const handleFileSaved = (filePath: string, content: string) => {
    setActiveFragment((current) =>
      current
        ? {
            ...current,
            files: {
              ...(current.files as Record<string, string>),
              [filePath]: content,
            },
          }
        : current,
    );
    setPreviewRefreshKey((current) => current + 1);
    setTabState("preview");
  };

  return (
    <div className="relative h-dvh min-h-0 overflow-hidden">
      <ResizablePanelGroup orientation="horizontal" className="h-full min-h-0">
        <ResizablePanel
          defaultSize={36}
          minSize={30}
          className="flex min-h-0 min-w-0 flex-col"
        >
          <ProjectHeader projectId={projectId} />
          <MessageContainer
            projectId={projectId}
            activeFragment={activeFragment}
            setActiveFragment={handleSelectFragment}
            onGenerationChange={setIsGenerating}
          />
        </ResizablePanel>

        <ResizableHandle withHandle />

        <ResizablePanel
          panelRef={workspacePanelRef}
          collapsible
          collapsedSize={0}
          defaultSize={64}
          minSize={40}
          className="min-h-0 min-w-0"
        >
          {/* update by Alpha: reveal the Demo and Code workspace after a generated fragment is available. */}
          {activeFragment ? (
            <Tabs
              className="flex h-full flex-col"
              defaultValue="preview"
              value={tabState}
              onValueChange={(value) => setTabState(value as "preview" | "code")}
            >
              <div className="flex w-full items-center gap-x-2 border-b p-2">
                <TabsList className="h-8 rounded-md border p-0">
                  <TabsTrigger
                    value="preview"
                    className="flex items-center gap-x-2 rounded-md px-3"
                  >
                    <EyeIcon className="size-4" />
                    <span>Demo</span>
                  </TabsTrigger>
                  <TabsTrigger
                    value="code"
                    className="flex items-center gap-x-2 rounded-md px-3"
                  >
                    <Code className="size-4" />
                    <span>Code</span>
                  </TabsTrigger>
                </TabsList>

                <div className="ml-auto flex items-center gap-x-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={minimizeWorkspace}
                    aria-label="Minimize preview pane"
                    title="Minimize preview pane"
                  >
                    <PanelRightClose className="size-4" />
                  </Button>
                  <Link
                    href="/pricing"
                    className="inline-flex h-8 items-center justify-center gap-1.5 rounded-4xl border border-border bg-input/30 px-3 text-sm font-medium whitespace-nowrap transition-colors hover:bg-input/50 hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    <CrownIcon className="mr-2 size-4" />
                    Upgrade
                  </Link>
                </div>
              </div>

              <TabsContent
                value="preview"
                className="mt-0 min-h-0 flex-1 overflow-hidden data-[state=inactive]:hidden"
              >
                <FragmentWeb key={`${activeFragment.id}-${previewRefreshKey}`} data={activeFragment} />
              </TabsContent>

              <TabsContent
                value="code"
                className="mt-0 min-h-0 flex-1 overflow-hidden data-[state=inactive]:hidden"
              >
                {activeFragment.files && Object.keys(activeFragment.files).length > 0 ? (
                  <FileExplorer
                    files={activeFragment.files}
                    fragmentId={activeFragment.id}
                    onSaved={handleFileSaved}
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-muted-foreground">
                    No generated files yet
                  </div>
                )}
              </TabsContent>
            </Tabs>
          ) : (
            <div className="flex h-full min-h-0 flex-col">
              <div className="flex min-h-0 flex-1 items-center justify-center bg-muted/20 px-6 py-10 text-center">
                {isGenerating ? (
                  <div className="w-full max-w-md" role="status" aria-live="polite">
                    {/* update by Alpha: animate a live build state while the first output is being generated. */}
                    <div className="relative mx-auto mb-7 flex size-20 items-center justify-center">
                      <div className="absolute inset-0 rounded-full bg-primary/10 motion-safe:animate-ping motion-reduce:animate-none" />
                      <div className="absolute inset-2 rounded-full border border-dashed border-primary/30 motion-safe:animate-[spin_12s_linear_infinite] motion-reduce:animate-none" />
                      <div className="relative flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/20">
                        <Sparkles className="size-5 motion-safe:animate-pulse motion-reduce:animate-none" aria-hidden="true" />
                      </div>
                    </div>
                    <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-primary/15 bg-background/75 px-3 py-1.5 text-xs font-medium text-primary shadow-sm">
                      <LoaderCircle className="size-3.5 motion-safe:animate-spin motion-reduce:animate-none" aria-hidden="true" />
                      Craftly is building your app
                      <span className="flex gap-0.5" aria-hidden="true">
                        <span className="motion-safe:animate-bounce motion-reduce:animate-none">.</span>
                        <span className="motion-safe:animate-bounce motion-reduce:animate-none [animation-delay:120ms]">.</span>
                        <span className="motion-safe:animate-bounce motion-reduce:animate-none [animation-delay:240ms]">.</span>
                      </span>
                    </div>
                    <h2 className="mt-2 text-xl font-semibold tracking-tight">
                      Your preview is taking shape
                    </h2>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">
                      We’re turning your prompt into a working app. The live Demo and Code views will appear as soon as the first build is ready.
                    </p>

                    <div className="mt-7 overflow-hidden rounded-2xl border border-border/60 bg-background/80 p-4 text-left shadow-xl shadow-primary/5">
                      <div className="flex items-center gap-1.5 border-b border-border/60 pb-3">
                        <span className="size-2 rounded-full bg-muted-foreground/25" />
                        <span className="size-2 rounded-full bg-muted-foreground/25" />
                        <span className="size-2 rounded-full bg-muted-foreground/25" />
                        <div className="ml-auto h-2 w-20 rounded-full bg-muted motion-safe:animate-pulse motion-reduce:animate-none" />
                      </div>
                      <div className="mt-5 h-3 w-2/5 rounded-full bg-primary/15 motion-safe:animate-pulse motion-reduce:animate-none" />
                      <div className="mt-3 h-2 w-3/5 rounded-full bg-muted motion-safe:animate-pulse motion-reduce:animate-none" />
                      <div className="mt-5 grid grid-cols-3 gap-2">
                        <div className="h-12 rounded-lg bg-primary/10 motion-safe:animate-pulse motion-reduce:animate-none" />
                        <div className="h-12 rounded-lg bg-muted motion-safe:animate-pulse motion-reduce:animate-none [animation-delay:150ms]" />
                        <div className="h-12 rounded-lg bg-muted motion-safe:animate-pulse motion-reduce:animate-none [animation-delay:300ms]" />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="max-w-md">
                    <div className="mx-auto mb-5 flex size-14 items-center justify-center rounded-2xl border border-primary/15 bg-primary/10 text-primary shadow-sm">
                      <Sparkles className="size-6" aria-hidden="true" />
                    </div>
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
                      Live workspace
                    </p>
                    <h2 className="mt-2 text-xl font-semibold tracking-tight">
                      Your app preview will appear here
                    </h2>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">
                      Send a prompt or follow up in the chat. When Craftly finishes building, your Demo and Code views will show up here.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </ResizablePanel>
      </ResizablePanelGroup>
      {isWorkspaceMinimized && (
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="absolute right-3 top-3 z-20 shadow-sm"
          onClick={restoreWorkspace}
          aria-label="Restore preview pane"
          title="Restore preview pane"
        >
          <PanelRightOpen className="size-4" />
          <span>Show preview</span>
        </Button>
      )}
    </div>
  );
}
