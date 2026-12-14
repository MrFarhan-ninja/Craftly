"use client";
// update by Alpha: use the existing brand mark and Base UI compatible links.

import Link from "next/link";
import { ChevronDownIcon, ChevronLeftIcon, SunMoonIcon } from "lucide-react";
import { useTheme } from "next-themes";
import { CraftlyMark } from "@/components/brand/craftly-logo";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Spinner } from "@/components/ui/spinner";
import { useGetProjectById } from "@/features/projects/hooks/projects";

/**
 * Turn a kebab-case project slug into a human-friendly, spaced name.
 *
 * @param name - The raw project name (e.g. `"sunny-otter"`).
 * @returns The same name with hyphens replaced by spaces.
 */
function formatProjectName(name: string) {
  return name.replace(/-/g, " ");
}

/**
 * Header bar for the project workspace.
 *
 * Shows the project name (loading spinner while fetching) inside a dropdown that
 * offers navigation back to the dashboard and a light/dark/system theme picker.
 *
 * @param projectId - The project whose name/menu is rendered.
 */
export default function ProjectHeader({ projectId }: { projectId: string }) {
  const { data: project, isPending } = useGetProjectById(projectId);
  const { setTheme, theme } = useTheme();

  return (
    <header className="flex items-center justify-between border-b p-2">
      <div className="flex min-w-0 items-center gap-1">
        <Link
          href="/dashboard"
          className="inline-flex h-8 shrink-0 items-center gap-1 rounded-4xl border border-transparent px-2 text-sm text-muted-foreground transition-colors hover:border-border hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          aria-label="Back to dashboard"
          title="Back to dashboard"
        >
          <ChevronLeftIcon className="size-4" />
          <span className="hidden sm:inline">Home</span>
        </Link>

        <DropdownMenu>
          <DropdownMenuTrigger className="inline-flex h-8 min-w-0 items-center gap-1 rounded-4xl px-2 text-sm transition-opacity hover:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50">
            <CraftlyMark className="h-7 w-auto shrink-0" />
            <span className="truncate text-sm font-medium capitalize">
              {isPending ? (
                <Spinner />
              ) : (
                formatProjectName(project?.name || "Untitled Project")
              )}
            </span>
            <ChevronDownIcon className="ml-2 size-4" />
          </DropdownMenuTrigger>

          <DropdownMenuContent side="bottom" align="start">
            <DropdownMenuItem>
              <Link href="/dashboard" className="flex items-center gap-2">
                <ChevronLeftIcon className="size-4" />
                <span>Go to Dashboard</span>
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuSub>
              <DropdownMenuSubTrigger className="gap-2">
                <SunMoonIcon className="size-4 text-muted-foreground" />
                <span>Appearance</span>
              </DropdownMenuSubTrigger>
              <DropdownMenuPortal>
                <DropdownMenuSubContent sideOffset={5}>
                  <DropdownMenuRadioGroup value={theme} onValueChange={setTheme}>
                    <DropdownMenuRadioItem value="light">Light</DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="dark">Dark</DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="system">System</DropdownMenuRadioItem>
                  </DropdownMenuRadioGroup>
                </DropdownMenuSubContent>
              </DropdownMenuPortal>
            </DropdownMenuSub>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
