"use client";
// update by Alpha: point chat data imports at their actual module locations.

import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Spinner } from "@/components/ui/spinner";
import { CraftlyMark } from "@/components/brand/craftly-logo";
import {
  parseFragmentFiles,
  type ProjectFragment,
} from "@/features/projects/fragment-types";
import {
  prefetchMessages,
  useGetMessages,
} from "@/features/messages/hooks/message";
import { MessageRole } from "@/generated/prisma/enums";
import MessageCard from "./message-card";
import MessageForm from "./message-form";
import MessageLoading from "./message-loader";

/**
 * Scrollable list of a project's messages plus the composer.
 *
 * Loads (and polls) messages, prefetches them on mount, auto-selects the latest
 * assistant fragment, auto-scrolls to the newest message, and shows a loading
 * indicator while the assistant is responding to the last user message. Handles
 * loading, error, and empty states.
 *
 * @param projectId - The project whose conversation is shown.
 * @param activeFragment - The currently selected fragment (for preview/code).
 * @param setActiveFragment - Setter to change the active fragment.
 */
export default function MessageContainer({
  projectId,
  activeFragment,
  setActiveFragment,
  onGenerationChange,
}: {
  projectId: string;
  activeFragment: ProjectFragment | null;
  setActiveFragment: (fragment: ProjectFragment | null) => void;
  onGenerationChange: (isGenerating: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const bottomRef = useRef<HTMLDivElement>(null);
  const lastAssistantMessageIdRef = useRef<string | null>(null);

  const {
    data: messages,
    isPending,
    isError,
    error,
  } = useGetMessages(projectId);
  const lastMessage = messages?.[messages.length - 1];
  const isGenerating = Boolean(
    !isPending && !isError && lastMessage?.role === MessageRole.USER,
  );

  // update by Alpha: let the preview pane react to the active assistant turn.
  useEffect(() => {
    onGenerationChange(isGenerating);
  }, [isGenerating, onGenerationChange]);

  useEffect(() => {
    if (projectId) {
      void prefetchMessages(queryClient, projectId);
    }
  }, [projectId, queryClient]);

  useEffect(() => {
    const lastAssistantMessage = messages?.findLast(
      (message) => message.role === MessageRole.ASSISTANT
    );

    if (
      lastAssistantMessage?.fragments &&
      lastAssistantMessage.id !== lastAssistantMessageIdRef.current
    ) {
      setActiveFragment({
        ...lastAssistantMessage.fragments,
        files: parseFragmentFiles(lastAssistantMessage.fragments.files),
      });
      lastAssistantMessageIdRef.current = lastAssistantMessage.id;
    }
  }, [messages, setActiveFragment]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages?.length]);

  if (isPending) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center">
        <Spinner className="text-primary" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center px-6 text-center text-sm text-destructive">
        <p role="alert">Couldn’t load this conversation: {error?.message || "Please try again."}</p>
      </div>
    );
  }

  if (!messages || messages.length === 0) {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        {/* update by Alpha: provide a ChatGPT-style welcome state above a pinned composer. */}
        <div className="flex min-h-0 flex-1 items-center justify-center px-6 text-center">
          <div className="max-w-xs">
            <div className="mx-auto mb-4 flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <CraftlyMark className="h-6 w-auto" />
            </div>
            <h2 className="text-base font-semibold tracking-tight">What are we building?</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Describe the outcome you want. Craftly will build it and show the live preview alongside this chat.
            </p>
          </div>
        </div>
        <div className="border-t bg-background/90 px-3 pb-3 pt-3 shadow-[0_-8px_24px_-24px_var(--foreground)] backdrop-blur">
          <MessageForm projectId={projectId} />
        </div>
      </div>
    );
  }

  const isLastMessageUser = lastMessage?.role === MessageRole.USER;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain scroll-smooth">
        {messages.map((message) => (
          <MessageCard
            key={message.id}
            content={message.content}
            role={message.role}
            fragment={message.fragments}
            createdAt={message.createdAt}
            isActiveFragment={activeFragment?.id === message.fragments?.id}
            onFragmentClick={setActiveFragment}
            type={message.type}
          />
        ))}
        {isLastMessageUser && <MessageLoading />}
        <div ref={bottomRef} />
      </div>

      <div className="border-t bg-background/90 px-3 pb-3 pt-3 shadow-[0_-8px_24px_-24px_var(--foreground)] backdrop-blur">
        <MessageForm projectId={projectId} />
      </div>
    </div>
  );
}
