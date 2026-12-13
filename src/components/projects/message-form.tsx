"use client";
// update by Alpha: use the existing message mutation hook module.

// update by Alpha: give the project chat a compact ChatGPT-style composer.

import { useState } from "react";
import TextareaAutosize from "react-textarea-autosize";
import { ArrowUpIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useCreateMessage } from "@/features/messages/hooks/message";
import { cn } from "@/lib/utils";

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
  const { mutateAsync, isPending } = useCreateMessage(projectId);

  /**
   * Validate and send the current message, then reset the input on success.
   */
  async function onSubmit() {
    const trimmed = content.trim();

    if (!trimmed) return;

    if (trimmed.length > MAX_LENGTH) {
      toast.error("Description is too long");
      return;
    }

    try {
      await mutateAsync(trimmed);
      setContent("");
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

      <div className="flex items-center justify-between gap-3 pt-1">
        <div className="flex min-w-0 items-center gap-2 text-[11px] text-muted-foreground">
          <span className="hidden sm:inline">Enter to send · Shift+Enter for a new line</span>
          <span className="sm:hidden">Shift+Enter for a new line</span>
          {content.length > 800 && (
            <span className="shrink-0 tabular-nums">{content.length}/{MAX_LENGTH}</span>
          )}
        </div>
        <Button
          aria-label={isPending ? "Sending message" : "Send message"}
          title="Send message"
          className={cn("size-9 shrink-0 rounded-full", isPending && "border bg-muted-foreground")}
          disabled={isPending || !content.trim()}
          type="submit"
        >
          {isPending ? <Spinner /> : <ArrowUpIcon className="size-4" />}
        </Button>
      </div>
    </form>
  );
}
