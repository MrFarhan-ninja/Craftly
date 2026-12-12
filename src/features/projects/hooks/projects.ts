import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
    createProject,
    deleteProject,
    getProjects,
    getProjectById,
    renameProject,
} from "../actions";


export type ActionError = {
    error: string;
};

function isActionError(value: unknown): value is ActionError {
    return (
        typeof value === "object" &&
        value !== null &&
        "error" in value &&
        typeof (value as ActionError).error === "string"
    );
}

async function unwrapActionResult<T>(result: T | { error: string }): Promise<T> {
    if (isActionError(result)) {
        throw new Error(result.error);
    }

    return result;
}

export const useCreateProject = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (value: string) =>
            unwrapActionResult(await createProject(value)),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["projects"] });
        }
    })
}

// update by Alpha: don't call the projects action before Clerk has a signed-in session.
export const useGetProjects = (enabled = true) => {
    return useQuery({
        queryKey: ["projects"],
        queryFn: async () => unwrapActionResult(await getProjects()),
        enabled,
    })
}

export const useGetProjectById = (id: string) => {
    return useQuery({
        queryKey: ["project", id],
        queryFn: async () => unwrapActionResult(await getProjectById(id)),
    })
}

// update by Alpha: refresh the user's project list after rename or delete.
export const useRenameProject = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ projectId, name }: { projectId: string; name: string }) =>
            unwrapActionResult(renameProject(projectId, name)),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ["projects"] }),
    });
};

export const useDeleteProject = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (projectId: string) => unwrapActionResult(deleteProject(projectId)),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ["projects"] }),
    });
};
