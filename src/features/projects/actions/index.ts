"use server";
import { getCurrentUser } from "@/features/auth/actions/index";
import { inngest } from "@/features/inngest/client";
import { MessageRole, MessageType } from "@/generated/prisma/client";
import { generateSlug } from "random-word-slugs";
import { prisma } from "@/lib/db";
import { releaseSharedModelRequest, reserveModelRequest } from "@/features/messages/model-access";

// update by Alpha: derive a readable project title from the user's initial build request.
function projectNameFromPrompt(prompt: string) {
    const subject = prompt
        .trim()
        .replace(/^(?:please\s+)?(?:build|create|design|make|develop|generate)\s+/i, "")
        .replace(/^(?:me\s+)?(?:a|an|the)\s+/i, "")
        .split(/\s+(?:with|including|featuring|that|where|which|so that)\s+/i)[0]
        .replace(/[\s,.;:!?]+$/, "")
        .trim();

    if (!subject) return "";

    return subject
        .split(/\s+/)
        .slice(0, 6)
        .map((word) => `${word.charAt(0).toLocaleUpperCase()}${word.slice(1)}`)
        .join(" ")
        .slice(0, 60)
        .trim();
}


export const createProject = async (value: string) => {
    const user = await getCurrentUser();

    if (!user) {
        return {
            error: "Unauthorized",
        }
    }

    // update by Alpha: reserve the shared-model allowance before creating a project or dispatching a job.
    const reservation = await reserveModelRequest(user);
    if (!reservation.allowed) return { error: reservation.error };

    try {
        const project = await prisma.project.create({
            data: {
                name: projectNameFromPrompt(value) || generateSlug(2, { format: "kebab" }),
                userId: user.id,
                messages: {
                    create: {
                        content: value,
                        role: MessageRole.USER,
                        type: MessageType.RESULT,
                    }
                }
            }
        });

       await inngest.send({
        name:"code-agent/run",
        data:{
            value,
            projectId:project.id,
            clerkId: user.clerkId,
            useOwnGeminiKey: reservation.useOwnGeminiKey,
        }
       })

        return project;

    } catch (error) {
        if (!reservation.useOwnGeminiKey) {
            try {
                await releaseSharedModelRequest(user);
            } catch (releaseError) {
                console.error("Failed to release a shared-model request:", releaseError);
            }
        }
        console.error("❌ Error creating project:", error);
        return {
            error: "Failed to create project",
        }
    }
}

export const getProjects = async () => {
    const user = await getCurrentUser();

    if (!user) {
        return {
            error: "Unauthorized",
        }
    }

    try {
        const projects = await prisma.project.findMany({
            where: {
                userId: user.id,
            },
            orderBy: {
                createdAt: "desc",
            },
        });

        return projects;
    } catch (error) {
        console.error("❌ Error getting projects:", error);
        return {
            error: "Failed to get projects",
        }
    }
}

export const getProjectById = async (id: string) => {
    const user = await getCurrentUser();

    if (!user) {
        return {
            error: "Unauthorized",
        }
    }

    try {
        const project = await prisma.project.findUnique({
            where: {
                id,
                userId: user.id,
            },
            include: {
                messages: true,
            },
        });

        if (!project) {
            return {
                error: "Project not found",
            }
        }

        // update by Alpha: display the original idea as the title for older randomly named projects.
        const firstUserPrompt = project.messages.find(
            (message) => message.role === MessageRole.USER,
        )?.content;
        if (/^[a-z]+-[a-z]+$/i.test(project.name) && firstUserPrompt) {
            return {
                ...project,
                name: projectNameFromPrompt(firstUserPrompt) || project.name,
            };
        }

        return project;
    } catch (error) {
        console.error("❌ Error getting project by id:", error);
        return {
            error: "Failed to get project by id",
        }
    }
}

// update by Alpha: project mutations are scoped to the authenticated owner.
export const renameProject = async (projectId: string, name: string) => {
    const user = await getCurrentUser();

    if (!user) return { error: "Unauthorized" };

    const normalizedName = name.trim();
    if (!normalizedName) return { error: "Project name is required" };
    if (normalizedName.length > 80) {
        return { error: "Project name must be 80 characters or fewer" };
    }

    try {
        const result = await prisma.project.updateMany({
            where: { id: projectId, userId: user.id },
            data: { name: normalizedName },
        });

        if (result.count === 0) return { error: "Project not found" };
        return { success: true };
    } catch (error) {
        console.error("❌ Error renaming project:", error);
        return { error: "Failed to rename project" };
    }
};

// update by Alpha: remove a project and its messages only after confirming ownership.
export const deleteProject = async (projectId: string) => {
    const user = await getCurrentUser();

    if (!user) return { error: "Unauthorized" };

    try {
        return await prisma.$transaction(async (tx) => {
            const project = await tx.project.findFirst({
                where: { id: projectId, userId: user.id },
                select: { id: true },
            });

            if (!project) return { error: "Project not found" };

            await tx.message.deleteMany({ where: { projectId: project.id } });
            await tx.project.deleteMany({
                where: { id: project.id, userId: user.id },
            });

            return { success: true };
        });
    } catch (error) {
        console.error("❌ Error deleting project:", error);
        return { error: "Failed to delete project" };
    }
};
