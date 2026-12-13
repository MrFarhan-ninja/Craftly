"use client";

import { useQuery } from "@tanstack/react-query";
import { getModelAccess } from "../actions/model-access";

// update by Alpha: share the account's Gemini key and shared-request status across both composers.
export function useModelAccess(enabled: boolean) {
  return useQuery({
    queryKey: ["model-access"],
    queryFn: getModelAccess,
    enabled,
    staleTime: 5_000,
  });
}
