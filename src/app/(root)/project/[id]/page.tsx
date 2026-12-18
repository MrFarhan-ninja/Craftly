import { ProjectView } from '@/components/projects/project-view';
import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import { onBoardUser } from '@/features/auth/actions';
import React from 'react'


export const instant = false;

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { userId } = await auth();
  if (!userId) redirect(`/sign-in?redirect_url=${encodeURIComponent(`/project/${id}`)}`);

  await onBoardUser();

  return <ProjectView projectId={id} />;
}
