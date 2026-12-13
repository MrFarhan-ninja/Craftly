"use client";
// update by Alpha: use the existing message mutation hook module.

// update by Alpha: give the project chat a compact ChatGPT-style composer.

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@clerk/nextjs";
import TextareaAutosize from "react-textarea-autosize";
import { ArrowUpIcon } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useCreateMessage } from "@/features/messages/hooks/message";
import { cn } from "@/lib/utils";
import { useModelAccess } from "@/features/messages/hooks/model-access";
import { GeminiApiKeyDialog } from "@/components/settings/gemini-api-key-dialog";

/** Maximum allowed length for a single message. */
const MAX_LENGTH = 1000;

/**
 * Auto-growing composer for sending a new message to a project.
 *
 * Validates that the message is non-empty and within {@link MAX_LENGTH},
 * sends it, clears the field on success, and reports outcomes via toasts.
 * Enter sends; Shift+Enter inserts a new line.
 *
 * @param projectId - The project the message is sent to.
 */
export default function MessageForm({ projectId }: { projectId: string }) {
  const [content, setContent] = useState("");
  const queryClient = useQueryClient();
  const { mutateAsync, isPending } = useCreateMessage(projectId);
  const { isLoaded, isSignedIn } = useAuth();
  const { data: modelAccess, isPending: isCheckingAccess } = useModelAccess(
    Boolean(isLoaded && isSignedIn),
  );
  // update by Alpha: keep the composer disabled until authentication and model access are confirmed.
  const canUseModel = Boolean(
    isLoaded &&
      isSignedIn &&
      modelAccess &&
      (modelAccess.hasGeminiApiKey || modelAccess.sharedRequestsRemaining > 0),
  );

  /**
   * Validate and send the current message, then reset the input on success.
   */
  async function onSubmit() {
    const trimmed = content.trim();

    if (!trimmed) return;

    if (!isLoaded || !isSignedIn) {
      toast.error("Sign in to send a request to Craftly AI.");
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

    if (trimmed.length > MAX_LENGTH) {
      toast.error("Description is too long");
      return;
    }

    try {
      await mutateAsync(trimmed);
      setContent("");
      await queryClient.invalidateQueries({ queryKey: ["model-access"] });
      toast.success("Message sent successfully");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to send message");
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void onSubmit();
      }}
      className={cn(
        "mx-auto w-full max-w-3xl rounded-3xl border border-border/70 bg-card px-3 py-2 shadow-sm transition focus-within:border-primary/40 focus-within:shadow-md focus-within:ring-4 focus-within:ring-primary/10 sm:px-4"
      )}
    >
      <label htmlFor={`message-${projectId}`} className="sr-only">
        Message Craftly
      </label>
      <TextareaAutosize
        id={`message-${projectId}`}
        value={content}
        onChange={(event) => setContent(event.target.value)}
        disabled={isPending}
        placeholder="Message Craftly…"
        maxLength={MAX_LENGTH}
        minRows={1}
        maxRows={6}
        className={cn(
          "max-h-40 w-full resize-none border-none bg-transparent px-1 py-2 text-sm leading-6 outline-none placeholder:text-muted-foreground/80",
          isPending && "opacity-50"
        )}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            void onSubmit();
          }
        }}
      />

      {/* update by Alpha: let the composer footer wrap cleanly in narrow workspace panes. */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 pt-2">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted-foreground">
          <span className="hidden xl:inline">Enter to send · Shift+Enter for a new line</span>
          <span className="hidden sm:inline xl:hidden">Enter to send</span>
          <span className="sm:hidden">Shift+Enter newline</span>
          {content.length > 800 && (
            <span className="shrink-0 tabular-nums">{content.length}/{MAX_LENGTH}</span>
          )}
          {isLoaded && isSignedIn ? (
            <>
              <span className="shrink-0 border-l pl-2" aria-live="polite">
                {isCheckingAccess
                  ? "Checking AI access…"
                  : modelAccess?.hasGeminiApiKey
                    ? "Gemini key connected"
                    : `${modelAccess?.sharedRequestsRemaining ?? 2} ${modelAccess?.sharedRequestsRemaining === 1 ? "shared request" : "shared requests"} left`}
              </span>
              <GeminiApiKeyDialog compact hasApiKey={Boolean(modelAccess?.hasGeminiApiKey)} />
            </>
          ) : isLoaded ? (
            <Link href="/sign-in" className="font-medium text-primary hover:underline">
              Sign in to use Craftly AI
            </Link>
          ) : null}
        </div>
        <Button
          aria-label={isPending ? "Sending message" : "Send message"}
          title="Send message"
          className={cn("size-9 shrink-0 rounded-full", isPending && "border bg-muted-foreground")}
          disabled={isPending || !content.trim() || !canUseModel}
          type="submit"
        >
          {isPending ? <Spinner /> : <ArrowUpIcon className="size-4" />}
        </Button>
      </div>
    </form>
  );
}
