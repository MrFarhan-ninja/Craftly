"use client";
// update by Alpha: use the brand mark that exists in this project.

import { CraftlyMark } from "@/components/brand/craftly-logo";
import { useEffect, useState } from "react";

// update by Alpha: align the pending response with the new assistant message layout.

const loadingMessages = [
  "Thinking...",
  "Loading...",
  "Generating...",
  "Processing...",
  "Analyzing your prompt...",
  "Generating response...",
  "Adding final touches...",
  "Almost there...",
];

/**
 * Cycles through playful status phrases with a shimmer animation.
 *
 * Advances to the next message every 2 seconds, looping back to the start.
 */
function ShimmerMessages() {
  const [currentMessageIndex, setCurrentMessageIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentMessageIndex((prevIndex) => (prevIndex + 1) % loadingMessages.length);
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  return (
    <span className="animate-pulse text-base text-muted-foreground">
      {loadingMessages[currentMessageIndex]}
    </span>
  );
}

/**
 * Placeholder assistant message shown while a response is being generated.
 *
 * Mirrors the assistant message layout (chai0 mark + content) but renders
 * rotating {@link ShimmerMessages} instead of real content.
 */
export default function MessageLoading() {
  return (
    <div className="group mx-auto flex w-full max-w-3xl items-start gap-3 px-4 py-5 sm:gap-4 sm:px-6">
      <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <CraftlyMark className="h-5 w-auto" />
      </div>
      <div className="min-w-0 flex-1 pt-1">
        <p className="mb-2 text-sm font-semibold">Craftly</p>
        <ShimmerMessages />
      </div>
    </div>
  );
}
