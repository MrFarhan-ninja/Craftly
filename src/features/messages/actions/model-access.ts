"use server";

import { clerkClient } from "@clerk/nextjs/server";
import { getCurrentUser } from "@/features/auth/actions";
import { getModelAccessInfo, SHARED_MODEL_REQUEST_LIMIT } from "../model-access";

// update by Alpha: expose quota status and Gemini key management without returning the key to clients.
export async function getModelAccess() {
  const user = await getCurrentUser();
  if (!user) {
    return {
      signedIn: false,
      hasGeminiApiKey: false,
      sharedRequestsUsed: 0,
      sharedRequestsRemaining: SHARED_MODEL_REQUEST_LIMIT,
    };
  }

  return { signedIn: true, ...(await getModelAccessInfo(user.clerkId)) };
}

// update by Alpha: store the user's Gemini key in Clerk private metadata, never in a browser-readable field.
export async function saveGeminiApiKey(value: string) {
  const user = await getCurrentUser();
  if (!user) return { error: "Sign in before adding a Gemini API key." };

  const apiKey = value.trim();
  if (apiKey.length < 20 || apiKey.length > 512) {
    return { error: "Enter a valid Gemini API key." };
  }

  const client = await clerkClient();
  await client.users.updateUserMetadata(user.clerkId, {
    privateMetadata: { craftlyGeminiApiKey: apiKey },
  });

  return { success: true as const };
}

// update by Alpha: remove the saved Gemini key while preserving the account's shared-request usage.
export async function removeGeminiApiKey() {
  const user = await getCurrentUser();
  if (!user) return { error: "Sign in before changing API key settings." };

  const client = await clerkClient();
  await client.users.updateUserMetadata(user.clerkId, {
    privateMetadata: { craftlyGeminiApiKey: "" },
  });

  return { success: true as const };
}
