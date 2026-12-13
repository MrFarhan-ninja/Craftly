import { serve } from "inngest/next";
import { inngest } from "@/features/inngest/client";
import { codeAgentFunction } from "@/features/inngest/function";

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [codeAgentFunction],
});