"use server";
import { getCurrentUser } from "@/features/auth/actions/index";
import { inngest } from "@/features/inngest/client";
import { MessageRole, MessageType } from "@/generated/prisma/client";
import { generateSlug } from "random-word-slugs";
import { prisma } from "@/lib/db";


export const createProject = async (value: string) => {
    const user = await getCurrentUser();

    if (!user) {
        return {
            error: "Unauthorized",
        }
    }

    try {
        const project = await prisma.project.create({
            data: {
                name: generateSlug(2, { format: "kebab" }),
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
            projectId:project.id
        }
       })

        return project;

    } catch (error) {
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
