"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { KeyRound, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import {
  removeGeminiApiKey,
  saveGeminiApiKey,
} from "@/features/messages/actions/model-access";

// update by Alpha: animate the Gemini key prompt briefly and let signed-in users manage their own key.
export function GeminiApiKeyDialog({
  hasApiKey,
  compact = false,
}: {
  hasApiKey: boolean;
  compact?: boolean;
}) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [apiKey, setApiKey] = useState("");
  const [isPending, setIsPending] = useState(false);

  async function onSave() {
    setIsPending(true);
    try {
      const result = await saveGeminiApiKey(apiKey);
      if ("error" in result) throw new Error(result.error);
      setApiKey("");
      await queryClient.invalidateQueries({ queryKey: ["model-access"] });
      setOpen(false);
      toast.success("Gemini API key saved");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the API key");
    } finally {
      setIsPending(false);
    }
  }

  async function onRemove() {
    setIsPending(true);
    try {
      const result = await removeGeminiApiKey();
      if ("error" in result) throw new Error(result.error);
      await queryClient.invalidateQueries({ queryKey: ["model-access"] });
      setOpen(false);
      toast.success("Gemini API key removed");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not remove the API key");
    } finally {
      setIsPending(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        variant={hasApiKey ? "ghost" : "outline"}
        size="sm"
        className={`h-7 rounded-full px-2.5 text-xs transition-all hover:shadow-sm ${
          hasApiKey
            ? ""
            : "border-primary/30 bg-primary/5 text-primary motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95 duration-500"
        }`}
        onClick={() => setOpen(true)}
      >
        <KeyRound className="size-3.5" />
        {hasApiKey ? (compact ? "Key settings" : "Manage API key") : compact ? "API key" : "Add Gemini key"}
        {!hasApiKey && !compact && <Sparkles className="size-3 text-primary" />}
      </Button>
      <Dialog open={open} onOpenChange={(nextOpen) => !isPending && setOpen(nextOpen)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{hasApiKey ? "Update Gemini API key" : "Add your Gemini API key"}</DialogTitle>
            <DialogDescription>
              Use your own Gemini account quota to keep building after the 2 shared requests. Your key stays in private account metadata and is never sent in the model job event. It doesn’t change the Gemini model Craftly uses or guarantee different answers.
            </DialogDescription>
          </DialogHeader>
          <Input
            type="password"
            autoComplete="new-password"
            value={apiKey}
            onChange={(event) => setApiKey(event.target.value)}
            placeholder={hasApiKey ? "Enter a replacement key" : "Paste your Gemini API key"}
            aria-label="Gemini API key"
            disabled={isPending}
          />
          <a
            href="https://aistudio.google.com/app/apikey"
            target="_blank"
            rel="noreferrer"
            className="text-xs text-primary underline underline-offset-4"
          >
            Get a Gemini API key
          </a>
          <DialogFooter className="gap-2 sm:gap-2">
            {hasApiKey && (
              <Button type="button" variant="outline" onClick={onRemove} disabled={isPending}>
                Remove key
              </Button>
            )}
            <Button type="button" onClick={onSave} disabled={isPending || !apiKey.trim()}>
              {isPending && <Spinner />}
              Save key
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
