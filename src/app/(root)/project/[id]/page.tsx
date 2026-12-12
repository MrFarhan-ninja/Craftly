import { ProjectView } from '@/components/projects/project-view';
import React from 'react'

// update by Alpha: project IDs are resolved at request time for this workspace route.
export const instant = false;

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <ProjectView projectId={id} />;
}
