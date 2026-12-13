"use client";
// update by Alpha: restore the typed file tree helper used by this explorer.

import { Fragment, useCallback, useMemo, useState } from "react";
import { CopyCheckIcon, CopyIcon, PencilIcon, SaveIcon, XIcon } from "lucide-react";
import { toast } from "sonner";
import {
  Breadcrumb,
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Hint } from "@/components/ui/hint";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { convertFilesToTreeItems } from "@/lib/utils";
import { CodeView } from "./code-view";
import { TreeView } from "./tree-view";
import { saveFragmentFile } from "@/features/messages/actions";

/**
 * Breadcrumb trail for the currently selected file path.
 *
 * Renders each path segment when the path is short; for deep paths it collapses
 * the middle with an ellipsis, keeping the first and last segments.
 *
 * @param filePath - The selected file's full path (slash-separated).
 */
function FileBreadcrumb({ filePath }: { filePath: string }) {
  const pathSegments = filePath.split("/");
  const maxSegments = 4;

  if (pathSegments.length <= maxSegments) {
    return (
      <Breadcrumb>
        <BreadcrumbList>
          {pathSegments.map((segment, index) => {
            const isLast = index === pathSegments.length - 1;

            return (
              <Fragment key={`${segment}-${index}`}>
                <BreadcrumbItem>
                  {isLast ? (
                    <BreadcrumbPage>{segment}</BreadcrumbPage>
                  ) : (
                    <span className="text-muted-foreground">{segment}</span>
                  )}
                </BreadcrumbItem>
                {!isLast && <BreadcrumbSeparator />}
              </Fragment>
            );
          })}
        </BreadcrumbList>
      </Breadcrumb>
    );
  }

  const firstSegment = pathSegments[0];
  const lastSegment = pathSegments[pathSegments.length - 1];

  return (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          <span className="text-muted-foreground">{firstSegment}</span>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbEllipsis />
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem className="font-medium">{lastSegment}</BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );
}

/**
 * Map a filename's extension to a Prism language id for highlighting.
 *
 * @param filename - The file name or path to inspect.
 * @returns A Prism language id, or `"text"` when the extension is unknown.
 */
function getLanguageFromExtension(filename: string) {
  const extension = filename.split(".").pop()?.toLowerCase();

  const languageMap: Record<string, string> = {
    js: "javascript",
    jsx: "jsx",
    ts: "typescript",
    tsx: "tsx",
    py: "python",
    html: "html",
    css: "css",
    json: "json",
    md: "markdown",
  };

  return languageMap[extension || ""] || "text";
}

/**
 * Two-pane file explorer for a generated fragment.
 *
 * The left resizable pane shows a {@link TreeView} of files; the right pane
 * shows the selected file with copy and edit controls. Saves edits to the
 * active sandbox and returns to the refreshed preview.
 *
 * @param files - Map of file path to file contents to browse.
 */
// update by Alpha: provide a saveable source editor so code changes reach the live preview.
export function FileExplorer({
  files,
  fragmentId,
  onSaved,
}: {
  files: Record<string, string>;
  fragmentId: string;
  onSaved: (filePath: string, content: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [draft, setDraft] = useState("");
  const [selectedFile, setSelectedFile] = useState<string | null>(() => {
    const fileKeys = Object.keys(files);
    return fileKeys.length > 0 ? fileKeys[0] : null;
  });

  const treeData = useMemo(() => convertFilesToTreeItems(files), [files]);

  const handleFileSelect = useCallback(
    (filePath: string) => {
      if (files[filePath]) {
        setSelectedFile(filePath);
        setDraft(files[filePath]);
        setIsEditing(false);
      }
    },
    [files]
  );

  const handleSave = useCallback(async () => {
    if (!selectedFile || isSaving) return;

    setIsSaving(true);
    try {
      const result = await saveFragmentFile(fragmentId, selectedFile, draft);
      if ("error" in result) {
        toast.error(result.error);
        return;
      }

      onSaved(selectedFile, draft);
      setIsEditing(false);
      toast.success("Saved and refreshed the preview");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save this file");
    } finally {
      setIsSaving(false);
    }
  }, [draft, fragmentId, isSaving, onSaved, selectedFile]);

  const handleCopy = useCallback(() => {
    if (selectedFile && files[selectedFile]) {
      navigator.clipboard
        .writeText(files[selectedFile])
        .then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        })
        .catch((copyError) => {
          console.error("Failed to copy:", copyError);
        });
    }
  }, [selectedFile, files]);

  return (
    <ResizablePanelGroup orientation="horizontal" className="h-full min-h-0">
      <ResizablePanel
        defaultSize={22}
       
        className="min-w-[220px] bg-sidebar"
      >
        <TreeView
          data={treeData}
          value={selectedFile}
          onSelect={handleFileSelect}
        />
      </ResizablePanel>
      <ResizableHandle className="w-px bg-border transition-colors hover:bg-primary/40" />

      <ResizablePanel defaultSize={78} minSize={55} className="min-w-0">
        {selectedFile && files[selectedFile] ? (
          <div className="flex h-full min-h-0 w-full flex-col">
            <div className="flex shrink-0 items-center justify-between gap-x-2 border-b bg-sidebar/50 px-4 py-2">
              <FileBreadcrumb filePath={selectedFile} />
              <div className="flex items-center gap-1">
                {isEditing ? (
                  <>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={isSaving}
                      onClick={() => {
                        setDraft(files[selectedFile]);
                        setIsEditing(false);
                      }}
                    >
                      <XIcon className="mr-1 size-4" /> Cancel
                    </Button>
                    <Button size="sm" disabled={isSaving || draft === files[selectedFile]} onClick={() => void handleSave()}>
                      {isSaving ? <CopyCheckIcon className="mr-1 size-4 animate-pulse" /> : <SaveIcon className="mr-1 size-4" />}
                      {isSaving ? "Saving…" : "Save"}
                    </Button>
                  </>
                ) : (
                  <>
                    <Hint text="Copy to clipboard" side="bottom">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Copy file contents"
                        className="h-8 w-8 hover:bg-background/80"
                        onClick={handleCopy}
                      >
                        {copied ? (
                          <CopyCheckIcon className="h-4 w-4 text-green-500" />
                        ) : (
                          <CopyIcon className="h-4 w-4" />
                        )}
                      </Button>
                    </Hint>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setDraft(files[selectedFile]);
                        setIsEditing(true);
                      }}
                    >
                      <PencilIcon className="mr-1 size-4" /> Edit
                    </Button>
                  </>
                )}
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-auto">
              {isEditing ? (
                <textarea
                  aria-label={`Edit ${selectedFile}`}
                  spellCheck={false}
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  className="h-full min-h-full w-full resize-none bg-background p-4 font-mono text-sm leading-7 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
                />
              ) : (
                <CodeView
                  code={files[selectedFile]}
                  lang={getLanguageFromExtension(selectedFile)}
                />
              )}
            </div>
          </div>
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            <p className="text-sm">Select a file to view its content</p>
          </div>
        )}
      </ResizablePanel>
    </ResizablePanelGroup>
  );
}
