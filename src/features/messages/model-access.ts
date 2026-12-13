import "server-only";

import { clerkClient } from "@clerk/nextjs/server";
import { prisma } from "@/lib/db";

// update by Alpha: keep the shared-model quota and Gemini key in backend-only Clerk metadata.
export const SHARED_MODEL_REQUEST_LIMIT = 2;

const SHARED_REQUESTS_FIELD = "craftlySharedModelRequests";
const GEMINI_KEY_FIELD = "craftlyGeminiApiKey";

type AccountUser = {
  id: string;
  clerkId: string;
};

export type ModelAccessInfo = {
  hasGeminiApiKey: boolean;
  sharedRequestsUsed: number;
  sharedRequestsRemaining: number;
};

type ModelRequestReservation =
  | { allowed: true; useOwnGeminiKey: boolean }
  | { allowed: false; error: string };

function readPrivateMetadata(metadata: Record<string, unknown>) {
  const rawCount = metadata[SHARED_REQUESTS_FIELD];
  const sharedRequestsUsed =
    typeof rawCount === "number" && Number.isFinite(rawCount)
      ? Math.max(0, Math.floor(rawCount))
      : 0;
  const geminiApiKey =
    typeof metadata[GEMINI_KEY_FIELD] === "string"
      ? metadata[GEMINI_KEY_FIELD].trim()
      : "";

  return { sharedRequestsUsed, geminiApiKey };
}

export async function getModelAccessInfo(clerkId: string): Promise<ModelAccessInfo> {
  const client = await clerkClient();
  const clerkUser = await client.users.getUser(clerkId);
  const { sharedRequestsUsed, geminiApiKey } = readPrivateMetadata(
    clerkUser.privateMetadata as Record<string, unknown>,
  );

  return {
    hasGeminiApiKey: Boolean(geminiApiKey),
    sharedRequestsUsed,
    sharedRequestsRemaining: Math.max(
      0,
      SHARED_MODEL_REQUEST_LIMIT - sharedRequestsUsed,
    ),
  };
}

// update by Alpha: serialize per-account reservations so parallel requests cannot exceed the two-call allowance.
export async function reserveModelRequest(
  user: AccountUser,
): Promise<ModelRequestReservation> {
  const client = await clerkClient();

  return prisma.$transaction(
    async (tx) => {
      const lockedUsers = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT "id" FROM "users" WHERE "id" = ${user.id} FOR UPDATE
      `;

      if (lockedUsers.length === 0) {
        return { allowed: false, error: "Your account is not ready yet. Refresh and try again." };
      }

      const clerkUser = await client.users.getUser(user.clerkId);
      const { sharedRequestsUsed, geminiApiKey } = readPrivateMetadata(
        clerkUser.privateMetadata as Record<string, unknown>,
      );

      if (geminiApiKey) {
        return { allowed: true, useOwnGeminiKey: true };
      }

      if (!process.env.GEMINI_API_KEY) {
        return {
          allowed: false,
          error: "Shared AI is not configured. Add your Gemini API key to continue.",
        };
      }

      if (sharedRequestsUsed >= SHARED_MODEL_REQUEST_LIMIT) {
        return {
          allowed: false,
          error: "You’ve used your 2 shared AI requests. Add your Gemini API key to keep building with Craftly.",
        };
      }

      await client.users.updateUserMetadata(user.clerkId, {
        privateMetadata: {
          [SHARED_REQUESTS_FIELD]: sharedRequestsUsed + 1,
        },
      });

      return { allowed: true, useOwnGeminiKey: false };
    },
    { maxWait: 10_000, timeout: 20_000 },
  );
}

// update by Alpha: return a shared request reservation when event publishing fails.
export async function releaseSharedModelRequest(user: AccountUser) {
  const client = await clerkClient();

  await prisma.$transaction(
    async (tx) => {
      const lockedUsers = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT "id" FROM "users" WHERE "id" = ${user.id} FOR UPDATE
      `;
      if (lockedUsers.length === 0) return;

      const clerkUser = await client.users.getUser(user.clerkId);
      const { sharedRequestsUsed } = readPrivateMetadata(
        clerkUser.privateMetadata as Record<string, unknown>,
      );
      if (sharedRequestsUsed === 0) return;

      await client.users.updateUserMetadata(user.clerkId, {
        privateMetadata: {
          [SHARED_REQUESTS_FIELD]: sharedRequestsUsed - 1,
        },
      });
    },
    { maxWait: 10_000, timeout: 20_000 },
  );
}

// update by Alpha: resolve a saved key inside the worker without putting it in Inngest event data.
export async function getGeminiApiKeyForUser(clerkId: string) {
  const client = await clerkClient();
  const clerkUser = await client.users.getUser(clerkId);
  const { geminiApiKey } = readPrivateMetadata(
    clerkUser.privateMetadata as Record<string, unknown>,
  );
  return geminiApiKey || null;
}
