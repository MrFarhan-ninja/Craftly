"use client";

import dynamic from "next/dynamic";
import { FolderKanban } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

const ProjectGrid = dynamic(
  () => import("@/features/projects/components/project-grid").then((module) => module.ProjectGrid),
  {
    loading: () => <ProjectLibrarySkeleton />,
  },
);

function ProjectLibrarySkeleton() {
  return (
    <section aria-label="Loading project library" className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <FolderKanban className="size-5 text-primary/60" />
            <Skeleton className="h-6 w-36" />
          </div>
          <Skeleton className="mt-2 h-4 w-64 max-w-full" />
        </div>
        <Skeleton className="h-9 w-24 rounded-full" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {["one", "two", "three"].map((key) => (
          <div key={key} className="overflow-hidden rounded-2xl border border-border/60 bg-card/60">
            <Skeleton className="aspect-[16/9] w-full rounded-none" />
            <div className="space-y-2 p-4">
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-3 w-1/3" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function DashboardProjectLibrary() {
  return <ProjectGrid />;
}
