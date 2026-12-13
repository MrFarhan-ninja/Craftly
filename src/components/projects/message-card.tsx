"use client";
// update by Alpha: align generated Prisma and brand imports with existing files.
// update by Alpha: present user and assistant turns in a focused chat layout.

import { Response } from "@/components/ai-elements/response";
import {
  parseFragmentFiles,
  type ProjectFragment,
} from "@/features/projects/fragment-types";
import { cn } from "@/lib/utils";
import type { Fragment } from "@/generated/prisma/client";
import { MessageRole, MessageType } from "@/generated/prisma/enums";
import { format } from "date-fns";
import { ChevronRightIcon, Code2Icon } from "lucide-react";
import { CraftlyMark } from "@/components/brand/craftly-logo";

/**
 * Clickable card representing a generated fragment inside an assistant message.
 *
 * Highlights itself when it is the active fragment and notifies the parent (with
 * the fragment's files parsed) when clicked.
 *
 * @param fragment - The fragment record to display.
 * @param isActiveFragment - Whether this fragment is currently selected.
 * @param onFragmentClick - Called with the parsed fragment when clicked.
 */
function FragmentCard({
  fragment,
  isActiveFragment,
  onFragmentClick,
}: {
  fragment: Fragment;
  isActiveFragment: boolean;
  onFragmentClick: (fragment: ProjectFragment) => void;
}) {
  return (
    <button
      type="button"
      className={cn(
        "flex w-fit items-start gap-2 rounded-lg border bg-muted p-2 text-start transition-colors hover:bg-secondary",
        isActiveFragment &&
          "border-primary bg-primary text-primary-foreground hover:bg-primary"
      )}
      onClick={() =>
        onFragmentClick({
          ...fragment,
          files: parseFragmentFiles(fragment.files),
        })
      }
    >
      <Code2Icon className="mt-0.5 size-4" />
      <div className="flex flex-1 flex-col">
        <span className="line-clamp-1 text-sm font-medium">{fragment.title}</span>
        <span className="text-sm">Preview</span>
      </div>
      <ChevronRightIcon className="mt-0.5 size-4" />
    </button>
  );
}

/**
 * A message bubble for content authored by the user (right-aligned).
 *
 * @param content - The user's message text.
 */
function UserMessage({ content }: { content: string }) {
  return (
    <div className="mx-auto flex w-full max-w-3xl justify-end px-4 py-3 sm:px-6">
      <div className="max-w-[88%] whitespace-pre-wrap break-words rounded-3xl bg-muted px-4 py-3 text-sm leading-6 shadow-sm sm:max-w-[82%]">
        {content}
      </div>
    </div>
  );
}

/**
 * A message rendered by the assistant.
 *
 * Shows the chai0 mark, a hover-revealed timestamp, the markdown response, and —
 * for successful results — a {@link FragmentCard} linking to the generated app.
 * Error-type messages are styled in red.
 *
 * @param content - The assistant's message text (markdown).
 * @param fragment - Associated fragment, or `null` if none.
 * @param createdAt - When the message was created.
 * @param isActiveFragment - Whether this message's fragment is selected.
 * @param onFragmentClick - Called when the fragment card is clicked.
 * @param type - The message type (e.g. RESULT or ERROR).
 */
function AssistantMessage({
  content,
  fragment,
  createdAt,
  isActiveFragment,
  onFragmentClick,
  type,
}: {
  content: string;
  fragment: Fragment | null;
  createdAt: Date;
  isActiveFragment: boolean;
  onFragmentClick: (fragment: ProjectFragment) => void;
  type: MessageType;
}) {
  return (
    <div
      className={cn(
        "group mx-auto flex w-full max-w-3xl items-start gap-3 px-4 py-5 sm:gap-4 sm:px-6",
        type === MessageType.ERROR && "text-red-700 dark:text-red-500"
      )}
    >
      <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <CraftlyMark className="h-5 w-auto" />
      </div>

      <div className="min-w-0 flex-1">
        <div className="mb-2 flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="text-sm font-semibold">Craftly</span>
          <time className="text-[11px] text-muted-foreground">
            {format(new Date(createdAt), "HH:mm '·' MMM dd")}
          </time>
        </div>
        <Response className="text-sm leading-7 [&_p]:my-2 [&_li]:my-1">{content}</Response>
        {fragment && type === MessageType.RESULT && (
          <FragmentCard
            fragment={fragment}
            isActiveFragment={isActiveFragment}
            onFragmentClick={onFragmentClick}
          />
        )}
      </div>
    </div>
  );
}

/**
 * Renders a single chat message, dispatching to the assistant or user variant
 * based on `role`.
 *
 * @param content - The message text.
 * @param role - Who authored the message (USER or ASSISTANT).
 * @param fragment - Associated fragment, or `null`.
 * @param createdAt - When the message was created.
 * @param isActiveFragment - Whether this message's fragment is selected.
 * @param onFragmentClick - Called when the fragment card is clicked.
 * @param type - The message type (e.g. RESULT or ERROR).
 */
export default function MessageCard({
  content,
  role,
  fragment,
  createdAt,
  isActiveFragment,
  onFragmentClick,
  type,
}: {
  content: string;
  role: MessageRole;
  fragment: Fragment | null;
  createdAt: Date;
  isActiveFragment: boolean;
  onFragmentClick: (fragment: ProjectFragment) => void;
  type: MessageType;
}) {
  if (role === MessageRole.ASSISTANT) {
    return (
      <AssistantMessage
        content={content}
        fragment={fragment}
        createdAt={createdAt}
        isActiveFragment={isActiveFragment}
        onFragmentClick={onFragmentClick}
        type={type}
      />
    );
  }

  return (
    <div className="mt-5">
      <UserMessage content={content} />
    </div>
  );
}
