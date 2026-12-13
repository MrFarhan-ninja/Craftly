"use server";

import { getCurrentUser } from "@/features/auth/actions";
import { inngest } from "@/features/inngest/client";
import { prisma } from "@/lib/db";
import { MessageRole, MessageType } from "@/generated/prisma/client";
import { Sandbox } from "@e2b/code-interpreter";
import { releaseSharedModelRequest, reserveModelRequest } from "../model-access";

/**
 * Create a new user message in a project and kick off an agent run.
 *
 * Verifies the caller owns the target project, stores the message, then sends a
 * `code-agent/run` event so the coding agent generates a response.
 *
 * @param value - The message content typed by the user.
 * @param projectId - The project the message belongs to.
 * @returns The newly created message record.
 * @throws If the user is unauthorized or the project is not found.
 */
export const createMessage = async (value: string, projectId: string) => {
  const user = await getCurrentUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  const project = await prisma.project.findUnique({
    where: {
      id: projectId,
      userId: user.id,
    },
  });

  if (!project) {
    throw new Error("Project not found");
  }

  // update by Alpha: reserve a signed-in user's shared-model request before enqueueing generation.
  const reservation = await reserveModelRequest(user);
  if (!reservation.allowed) throw new Error(reservation.error);

  try {
    const newMessage = await prisma.message.create({
      data: {
        projectId,
        content: value,
        role: MessageRole.USER,
        type: MessageType.RESULT,
      },
    });

    await inngest.send({
      name: "code-agent/run",
      data: {
        value,
        projectId,
        clerkId: user.clerkId,
        useOwnGeminiKey: reservation.useOwnGeminiKey,
      },
    });

    return newMessage;
  } catch (error) {
    if (!reservation.useOwnGeminiKey) {
      try {
        await releaseSharedModelRequest(user);
      } catch (releaseError) {
        console.error("Failed to release a shared-model request:", releaseError);
      }
    }
    throw error;
  }
};

/**
 * List all messages for a project, oldest first, including their fragments.
 *
 * Ensures the signed-in user owns the project before returning anything.
 *
 * @param projectId - The project whose messages should be returned.
 * @returns The project's messages (with related fragments) ordered by `updatedAt`.
 * @throws If the user is unauthorized or the project is not found.
 */
export const getMessages = async (projectId: string) => {
  const user = await getCurrentUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  const project = await prisma.project.findUnique({
    where: {
      id: projectId,
      userId: user.id,
    },
  });

  if (!project) {
    throw new Error("Project not found or unauthorized");
  }

  return prisma.message.findMany({
    where: {
      projectId,
    },
    orderBy: {
      updatedAt: "asc",
    },
    include: {
      fragments: true,
    },
  });
};

// update by Alpha: persist Code-tab edits to the owned E2B sandbox and fragment.
export const saveFragmentFile = async (
  fragmentId: string,
  filePath: string,
  content: string,
) => {
  const user = await getCurrentUser();
  if (!user) return { error: "You must be signed in to save code." };
  if (!fragmentId || !filePath || typeof content !== "string") {
    return { error: "The file change is invalid." };
  }
  if (content.length > 500_000) {
    return { error: "This file is too large to save from the editor." };
  }
  if (filePath.startsWith("/") || filePath.includes("\\") || filePath.split("/").includes("..")) {
    return { error: "The file path is invalid." };
  }

  const fragment = await prisma.fragment.findUnique({
    where: { id: fragmentId },
    include: { message: { select: { projectId: true } } },
  });
  if (!fragment) return { error: "This generated version no longer exists." };

  const project = await prisma.project.findFirst({
    where: { id: fragment.message.projectId, userId: user.id },
    select: { id: true },
  });
  if (!project) return { error: "You do not have access to this project." };

  const files =
    fragment.files && typeof fragment.files === "object" && !Array.isArray(fragment.files)
      ? (fragment.files as Record<string, string>)
      : {};
  if (!(filePath in files)) return { error: "Only files in this generated version can be edited." };

  let sandboxId: string;
  try {
    const preview = new URL(fragment.sandboxUrl);
    const match = preview.hostname.match(/^3000-([a-z0-9]+)\.e2b\.app$/i);
    if (preview.protocol !== "https:" || !match) {
      return { error: "This preview does not support direct code editing." };
    }
    sandboxId = match[1];
  } catch {
    return { error: "The preview address is invalid." };
  }

  try {
    const sandbox = await Sandbox.connect(sandboxId);
    await sandbox.files.write(filePath, content);

    const updatedFiles = { ...files, [filePath]: content };
    await prisma.fragment.update({
      where: { id: fragment.id },
      data: { files: updatedFiles },
    });

    return { success: true as const };
  } catch (error) {
    console.error("Failed to save generated file:", error);
    return {
      error: "Could not save this file. The preview sandbox may have expired; try generating a new version.",
    };
  }
};
