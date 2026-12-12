// src/inngest/client.ts
import { Inngest } from "inngest";

// update by Alpha: pin local event delivery to the visible Inngest Dev Server.
export const inngest = new Inngest({
  id: "craft-0",
  isDev: process.env.NODE_ENV !== "production",
  baseUrl:
    process.env.INNGEST_BASE_URL ??
    (process.env.NODE_ENV !== "production" ? "http://127.0.0.1:8288" : undefined),
});
