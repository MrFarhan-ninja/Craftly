"use client";
// update by Alpha: give project cards a polished layout with owner-scoped actions.

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useAuth } from "@clerk/nextjs";
import Link from "next/link";
import {
  ArrowUpRight,
  FolderKanban,
  FolderSearch,
  MoreHorizontal,
  Pencil,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useDeleteProject,
  useGetProjects,
  useRenameProject,
} from "@/features/projects/hooks/projects";

type ProjectSummary = {
  id: string;
  name: string;
  updatedAt: Date | string;
};

const projectCoverStyles = [
  {
    name: "Aurora",
    background: "bg-gradient-to-br from-indigo-200 via-violet-100 to-sky-100",
    accent: "bg-indigo-600",
    accentSoft: "bg-indigo-200/80",
    glow: "bg-white/60",
    windowPosition: "left-[11%]",
    detail: "from-indigo-400/30",
  },
  {
    name: "Sunrise",
    background: "bg-gradient-to-br from-amber-100 via-orange-100 to-rose-200",
    accent: "bg-orange-600",
    accentSoft: "bg-orange-200/80",
    glow: "bg-white/55",
    windowPosition: "left-[16%]",
    detail: "from-orange-400/30",
  },
  {
    name: "Coastline",
    background: "bg-gradient-to-br from-cyan-100 via-teal-100 to-emerald-200",
    accent: "bg-teal-700",
    accentSoft: "bg-teal-200/80",
    glow: "bg-white/60",
    windowPosition: "left-[13%]",
    detail: "from-teal-400/30",
  },
  {
    name: "After hours",
    background: "bg-gradient-to-br from-slate-800 via-indigo-900 to-violet-900",
    accent: "bg-violet-400",
    accentSoft: "bg-white/15",
    glow: "bg-violet-400/20",
    windowPosition: "left-[15%]",
    detail: "from-violet-300/30",
  },
  {
    name: "Bloom",
    background: "bg-gradient-to-br from-pink-200 via-fuchsia-100 to-purple-200",
    accent: "bg-fuchsia-600",
    accentSoft: "bg-fuchsia-200/80",
    glow: "bg-white/60",
    windowPosition: "left-[12%]",
    detail: "from-fuchsia-400/30",
  },
];

function getInitialCoverIndex(projectId: string) {
  return Array.from(projectId).reduce((total, character) => total + character.charCodeAt(0), 0) % projectCoverStyles.length;
}

function ProjectCover({ projectId, projectName }: { projectId: string; projectName: string }) {
  const [coverIndex, setCoverIndex] = useState(() => getInitialCoverIndex(projectId));
  const cover = projectCoverStyles[coverIndex];

  useEffect(() => {
    try {
      const savedCover = window.localStorage.getItem(`craftly:project-cover:${projectId}`);
      if (savedCover === null) return;

      const savedIndex = Number(savedCover);
      if (Number.isInteger(savedIndex) && savedIndex >= 0 && savedIndex < projectCoverStyles.length) {
        window.setTimeout(() => setCoverIndex(savedIndex), 0);
      }
    } catch {
      // The deterministic project cover still works when browser storage is unavailable.
    }
  }, [projectId]);

  function changeCover() {
    const nextIndex = (coverIndex + 1) % projectCoverStyles.length;
    setCoverIndex(nextIndex);

    try {
      window.localStorage.setItem(`craftly:project-cover:${projectId}`, String(nextIndex));
    } catch {
      // Keep the cover change for the current page even when browser storage is unavailable.
    }
  }

  return (
    <div
      className="relative aspect-[16/9] overflow-hidden"
    >
      <div aria-hidden="true" className={`absolute inset-0 ${cover.background}`}>
        <div className={`absolute -right-8 -top-12 size-44 rounded-full blur-2xl ${cover.glow}`} />
        <div className={`absolute -bottom-20 left-1/2 size-48 -translate-x-1/2 rounded-full bg-gradient-to-t ${cover.detail} to-transparent blur-xl`} />

        <div className={`absolute ${cover.windowPosition} top-[15%] w-[74%] max-w-[360px] rounded-xl border border-white/60 bg-white/75 p-3 shadow-xl shadow-black/10 backdrop-blur-md transition-transform duration-500 group-hover:translate-y-[-3px] sm:p-4`}>
          <div className="flex items-center gap-1.5 border-b border-slate-900/10 pb-2">
            <span className="size-1.5 rounded-full bg-slate-400/70" />
            <span className="size-1.5 rounded-full bg-slate-400/50" />
            <span className="size-1.5 rounded-full bg-slate-400/30" />
            <span className="ml-auto max-w-[45%] truncate text-[8px] font-medium text-slate-500 sm:text-[9px]">
              {cover.name} / {projectName}
            </span>
          </div>

          <div className="flex items-center gap-2.5 py-3 sm:py-4">
            <div className={`flex size-7 shrink-0 items-center justify-center rounded-lg ${cover.accent} text-white shadow-sm sm:size-9`}>
              <Sparkles className="size-3.5 sm:size-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="h-2 w-2/3 rounded-full bg-slate-800/65" />
              <div className="mt-1.5 h-1.5 w-1/2 rounded-full bg-slate-400/45" />
            </div>
            <div className={`size-5 rounded-full ${cover.accentSoft} sm:size-6`} />
          </div>

          <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
            <div className={`h-7 rounded-md ${cover.accentSoft} sm:h-9`} />
            <div className="h-7 rounded-md bg-slate-900/5 sm:h-9" />
            <div className="h-7 rounded-md bg-slate-900/5 sm:h-9" />
          </div>
        </div>
      </div>

      <Button
        type="button"
        variant="secondary"
        size="icon-sm"
        aria-label={`Change cover for ${projectName}`}
        title="Change cover"
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          changeCover();
        }}
        className="absolute left-3 top-3 z-20 border border-white/40 bg-background/85 shadow-sm backdrop-blur-md hover:bg-background"
      >
        <RefreshCw className="size-4" />
      </Button>
    </div>
  );
}

function ProjectCardSkeleton() {
  return (
    <Card className="overflow-hidden rounded-3xl border-border/60 bg-card/70 p-0 shadow-sm">
      <Skeleton className="aspect-[16/9] w-full rounded-none" />
      <div className="space-y-2 p-4">
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="h-3 w-1/3" />
      </div>
    </Card>
  );
}

function displayName(name: string) {
  return name.replace(/-/g, " ");
}

function formatUpdatedAt(value: Date | string) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(value));
}

export function ProjectGrid() {
  const { isLoaded, isSignedIn } = useAuth();
  const { data: projects, isLoading, isError, refetch, isRefetching } = useGetProjects(
    isLoaded && isSignedIn === true,
  );
  const renameMutation = useRenameProject();
  const deleteMutation = useDeleteProject();
  const [editingProject, setEditingProject] = useState<ProjectSummary | null>(null);
  const [deletingProject, setDeletingProject] = useState<ProjectSummary | null>(null);
  const [projectName, setProjectName] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState("recent");
  const visibleProjects = useMemo(() => {
    if (!projects) return [];

    const normalizedQuery = searchQuery.trim().toLowerCase();

    return [...projects]
      .filter((project) => project.name.replace(/-/g, " ").toLowerCase().includes(normalizedQuery))
      .sort((first, second) => {
        if (sortOrder === "name") return first.name.localeCompare(second.name);
        if (sortOrder === "oldest") {
          return new Date(first.updatedAt).getTime() - new Date(second.updatedAt).getTime();
        }
        return new Date(second.updatedAt).getTime() - new Date(first.updatedAt).getTime();
      });
  }, [projects, searchQuery, sortOrder]);

  if (!isLoaded || !isSignedIn) return null;

  async function onRename(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingProject) return;

    try {
      setActionError(null);
      await renameMutation.mutateAsync({
        projectId: editingProject.id,
        name: projectName,
      });
      setEditingProject(null);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not rename project");
    }
  }

  async function onDelete() {
    if (!deletingProject) return;

    try {
      setActionError(null);
      await deleteMutation.mutateAsync(deletingProject.id);
      setDeletingProject(null);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not delete project");
    }
  }

  return (
    <section className="w-full" aria-labelledby="your-projects-heading">
      {/* update by Alpha: add practical project discovery controls and clarify the workspace section. */}
      <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-1 flex items-center gap-2">
            <div className="flex size-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <FolderKanban className="size-4" aria-hidden="true" />
            </div>
            <h2 id="your-projects-heading" className="text-lg font-semibold tracking-tight">
              Project library
            </h2>
            {!isLoading && projects && (
              <span
                className="rounded-full border border-border/70 bg-background/70 px-2.5 py-1 text-xs font-medium text-muted-foreground"
                aria-label={`${projects.length} projects`}
              >
                {projects.length}
              </span>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            Continue building, find a project, or manage your workspace.
          </p>
        </div>

        {!isLoading && !isError && !!projects?.length && (
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <label className="relative min-w-0 flex-1 sm:w-64 sm:flex-none">
              <span className="sr-only">Search projects</span>
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search projects"
                className="h-9 rounded-xl bg-background/70 pl-9"
              />
            </label>
            <Select value={sortOrder} onValueChange={(value) => value && setSortOrder(value)}>
              <SelectTrigger
                aria-label="Sort projects"
                className="w-full rounded-xl bg-background/70 sm:w-44"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent align="end">
                <SelectItem value="recent">Recently updated</SelectItem>
                <SelectItem value="oldest">Least recent</SelectItem>
                <SelectItem value="name">Name A to Z</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      {actionError && (
        <p role="alert" className="mb-4 rounded-2xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {actionError}
        </p>
      )}

      {isError ? (
        <div className="flex flex-col items-start gap-3 rounded-2xl border border-destructive/20 bg-destructive/5 px-5 py-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">Projects couldn’t be loaded. Try again in a moment.</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-full"
            disabled={isRefetching}
            onClick={() => void refetch()}
          >
            <RefreshCw className={isRefetching ? "animate-spin" : ""} />
            {isRefetching ? "Retrying…" : "Try again"}
          </Button>
        </div>
      ) : isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }, (_, index) => (
            <ProjectCardSkeleton key={index} />
          ))}
        </div>
      ) : projects?.length ? visibleProjects.length ? (
        <>
          <p className="mb-3 text-xs text-muted-foreground" aria-live="polite">
            Showing {visibleProjects.length} of {projects.length} projects
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleProjects.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                onEdit={() => {
                  setProjectName(project.name);
                  setEditingProject(project);
                }}
                onDelete={() => setDeletingProject(project)}
              />
            ))}
          </div>
        </>
      ) : (
        <div className="flex flex-col items-center rounded-3xl border border-dashed border-border/80 bg-card/30 px-6 py-10 text-center">
          <div className="mb-3 flex size-11 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
            <FolderSearch className="size-5" aria-hidden="true" />
          </div>
          <h3 className="font-medium">No projects match that search</h3>
          <p className="mt-1 text-sm text-muted-foreground">Try another name or clear your search.</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-4 rounded-full"
            onClick={() => setSearchQuery("")}
          >
            Clear search
          </Button>
        </div>
      ) : (
        <div className="flex flex-col items-center rounded-3xl border border-dashed border-border/80 bg-card/30 px-6 py-12 text-center">
          <div className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <FolderKanban className="size-5" aria-hidden="true" />
          </div>
          <h3 className="font-medium">Your workspace is ready</h3>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            Describe an app above and your generated projects will appear here.
          </p>
        </div>
      )}

      <Dialog
        open={!!editingProject}
        onOpenChange={(open) => {
          if (!open && !renameMutation.isPending) setEditingProject(null);
        }}
      >
        <DialogContent>
          <form onSubmit={onRename}>
            <DialogHeader>
              <DialogTitle>Rename project</DialogTitle>
              <DialogDescription>
                Choose a name that makes this project easy to find.
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <label htmlFor="project-name" className="mb-2 block text-sm font-medium">
                Project name
              </label>
              <Input
                id="project-name"
                value={projectName}
                onChange={(event) => setProjectName(event.target.value)}
                maxLength={80}
                autoFocus
                required
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingProject(null)}
                disabled={renameMutation.isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={renameMutation.isPending || !projectName.trim()}>
                {renameMutation.isPending ? "Saving…" : "Save changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={!!deletingProject}
        onOpenChange={(open) => {
          if (!open && !deleteMutation.isPending) setDeletingProject(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this project?</AlertDialogTitle>
            <AlertDialogDescription>
              “{deletingProject ? displayName(deletingProject.name) : ""}” and its conversation will be permanently deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteMutation.isPending}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => void onDelete()}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? "Deleting…" : "Delete project"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}

function ProjectCard({
  project,
  onEdit,
  onDelete,
}: {
  project: ProjectSummary;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <Card className="group relative overflow-hidden rounded-3xl border-border/60 bg-card/70 p-0 shadow-sm backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:bg-card hover:shadow-lg hover:shadow-primary/5">
      <Link
        href={`/project/${project.id}`}
        className="absolute inset-0 z-10 rounded-3xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
        aria-label={`Open ${displayName(project.name)}`}
      />
      <div className="relative overflow-hidden">
        {/* update by Alpha: give every project its own changeable, locally remembered cover design. */}
        <ProjectCover projectId={project.id} projectName={displayName(project.name)} />
        <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent" />
        <span className="absolute bottom-3 left-3 rounded-full border border-white/20 bg-black/30 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-md">
          App project
        </span>
        <div className="absolute right-3 top-3 z-20">
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="secondary"
                  size="icon-sm"
                  aria-label={`Options for ${displayName(project.name)}`}
                  className="border border-white/25 bg-background/85 shadow-sm backdrop-blur-md hover:bg-background"
                />
              }
            >
              <MoreHorizontal className="size-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              <DropdownMenuItem onClick={onEdit}>
                <Pencil />
                Rename
              </DropdownMenuItem>
              <DropdownMenuItem render={<Link href={`/project/${project.id}`} />}>
                <ArrowUpRight />
                Open project
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onClick={onDelete}>
                <Trash2 />
                Delete project
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      <div className="relative flex items-start justify-between gap-3 p-4">
        <div className="min-w-0">
          <CardTitle className="truncate text-base capitalize">
            {displayName(project.name)}
          </CardTitle>
          <CardDescription className="mt-1 text-xs">
            Updated {formatUpdatedAt(project.updatedAt)}
          </CardDescription>
        </div>
        <ArrowUpRight
          className="mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground"
          aria-hidden="true"
        />
      </div>
    </Card>
  );
}
