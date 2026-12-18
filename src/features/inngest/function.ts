import { builtinModules } from "node:module";
import "dotenv/config";
import { NonRetriableError } from "inngest";
import { prisma } from "@/lib/db";
import { analyzeCode } from "@/lib/ast";
import { inngest } from "./client";
import { Sandbox } from "@e2b/code-interpreter";
import { MessageRole, MessageType } from "@/generated/prisma/enums";

import {
  createAgent,
  createNetwork,
  createState,
  createTool,
  openai,
  gemini,
} from "@inngest/agent-kit";
import { FRAGMENT_TITLE_PROMPT, PROMPT, RESPONSE_PROMPT } from "@/lib/prompts";
import { getGeminiApiKeyForUser } from "@/features/messages/model-access";
import z from "zod";
import {
  agentOutputText,
  connectSandbox,
  lastAssistantTextMessageContent,
} from "./utlis";

export interface CodeAgentState {
  sandboxId: string;
  summary: string;
  files: Record<string, string>;
}

export const codeAgentFunction = inngest.createFunction(
  {
    id: "code-agent",
    triggers: { event: "code-agent/run" },
    retries: 1,
    concurrency: 1,
    onFailure: async ({ event, error }) => {
      const projectId = event.data.event.data.projectId;
      const usedOwnGeminiKey = event.data.event.data.useOwnGeminiKey === true;
      console.error("❌ Code generation failed after retries:", error);

      if (!projectId) return;

      await prisma.message.create({
        data: {
          projectId,
          // Neutral message: yeh sirf key ki problem nahi hoti (400, no file changes, etc.)
          content: usedOwnGeminiKey
            ? "Code generation failed. If this keeps happening, check your Gemini API key in AI settings and try again."
            : "The shared model is busy or rate-limited. Please try again in a few minutes.",
          role: MessageRole.ASSISTANT,
          type: MessageType.ERROR,
        },
      });
    },
  },
  async ({ event, step }) => {
    const sandboxId = await step.run("get-sandbox-id", async () => {
      const sandbox = await Sandbox.create({
        template: "tov77sz3npgkmku0qdgj",
        timeoutMs: 30 * 60 * 1000,
        // browser previews cannot send E2B's private traffic token.
        network: { allowPublicTraffic: true },
      });

      return sandbox.sandboxId;
    });

    const previousFiles = await step.run("load-previous-files", async () => {
      const last = await prisma.message.findFirst({
        where: {
          projectId: event.data.projectId,
          role: MessageRole.ASSISTANT,
          type: MessageType.RESULT,
        },
        orderBy: { createdAt: "desc" },
        include: { fragments: true },
      });

      const fragment = Array.isArray(last?.fragments)
        ? last?.fragments[0]
        : last?.fragments;

      const files = fragment?.files;
      return files && typeof files === "object"
        ? (files as Record<string, string>)
        : {};
    });

    const previousFilesSnapshot = JSON.stringify(previousFiles);

    await step.run("restore-previous-files", async () => {
      if (Object.keys(previousFiles).length === 0) return;
      const sandbox = await Sandbox.connect(sandboxId);
      for (const [path, content] of Object.entries(previousFiles)) {
        await sandbox.files.write(path, content);
      }
    });

    const conversationContext = await step.run(
      "get-conversation-context",
      async () => {
        const project = await prisma.project.findUnique({
          where: { id: event.data.projectId },
          select: { conversationSummary: true },
        });

        // ERROR messages ("model is busy...") ko context se bahar rakho.
        const messages = await prisma.message.findMany({
          where: {
            projectId: event.data.projectId,
            type: { not: MessageType.ERROR },
          },
          orderBy: { createdAt: "desc" },
          take: 6,
        });

        // Restore chronological order.
        messages.reverse();

        // Current user message is already in DB and will be
        // passed separately through event.data.value.
        const previousMessages = messages.slice(0, -1);

        return {
          conversationSummary: project?.conversationSummary ?? "",
          previousMessages: previousMessages.map((message) => ({
            type: "text" as const,
            role:
              message.role === MessageRole.ASSISTANT
                ? ("assistant" as const)
                : ("user" as const),
            content: message.content,
          })),
        };
      },
    );

    // History state mein nahi jaati (Gemini ka last turn user ka hona chahiye),
    // balki neeche userInput ke text mein jaati hai.
    const state = createState<CodeAgentState>({
      sandboxId,
      summary: "",
      files: { ...previousFiles },
    });

    // update by Alpha: resolve a user's private Gemini key only inside the worker, never from the event payload.
    const geminiApiKey = event.data.useOwnGeminiKey
      ? event.data.clerkId
        ? await getGeminiApiKeyForUser(event.data.clerkId)
        : null
      : process.env.GEMINI_API_KEY;

    if (!geminiApiKey) {
      throw new NonRetriableError(
        event.data.useOwnGeminiKey
          ? "No Gemini API key is saved for this account."
          : "GEMINI_API_KEY is not configured for the shared model.",
      );
    }

    const model = gemini({
      model: "gemini-3.5-flash-lite",
      apiKey: geminiApiKey,
      step,
      defaultParameters: {
        generationConfig: {
          temperature: 0,
          maxOutputTokens: 16384,
          thinkingConfig: { thinkingLevel: "LOW" },
        },
      },
    } as Parameters<typeof gemini>[0]);

    const summarizerModel = openai({
      model: "openai/gpt-oss-120b",
      baseUrl: "https://api.groq.com/openai/v1",
      apiKey: process.env.GROQ_API_KEY!,
      step,
    } as Parameters<typeof openai>[0]);

    const codeAgent = createAgent({
      name: "code-agent",
      description: "An expert coding agent",

      system: PROMPT,

      model: model,

      tools: [
        // 1. Terminal
        // FIX: result kabhi khaali nahi jaana chahiye (Gemini 400 se bachne ke liye)
        createTool({
          name: "terminal",
          description: "Use the terminal to run commands",
          parameters: z.object({
            command: z.string(),
          }),
          handler: async ({ command }, { step }) => {
            const output = await step?.run("terminal", async () => {
              const buffers = { stdout: "", stderr: "" };

              try {
                const sandbox = await Sandbox.connect(sandboxId);

                const result = await sandbox.commands.run(command, {
                  onStdout: (data) => {
                    buffers.stdout += data;
                  },
                  onStderr: (data) => {
                    buffers.stderr += data;
                  },
                });

                const text = `${result.stdout || ""}${
                  result.stderr ? `\n${result.stderr}` : ""
                }`.trim();

                // Aakhri 4000 characters hi, taaki install logs tokens na khayein.
                return (
                  text.slice(-4000) ||
                  "Command completed successfully with no output."
                );
              } catch (error) {
                return `Command failed: ${error} \n stdout: ${buffers.stdout.slice(-2000)}\n stderr: ${buffers.stderr.slice(-2000)}`;
              }
            });

            return output ?? "Terminal step was not available.";
          },
        }),

        // 2. createOrUpdateFiles
        createTool({
          name: "createOrUpdateFiles",
          description: "Create or update files in the sandbox",
          parameters: z.object({
            files: z.array(
              z.object({
                path: z.string(),
                content: z.string(),
              }),
            ),
          }),

          handler: async ({ files }, { step, network }) => {
            const result = await step?.run("createOrUpdateFiles", async () => {
              try {
                const updatedFiles = network?.state?.data.files || {};
                const sandbox = await Sandbox.connect(sandboxId);

                for (const file of files) {
                  await sandbox.files.write(file.path, file.content);
                  updatedFiles[file.path] = file.content;
                }

                return { ok: true as const, files: updatedFiles };
              } catch (error) {
                return { ok: false as const, error: String(error) };
              }
            });

            if (!result) return "Error: step is not available";
            if (!result.ok) return `Error writing files: ${result.error}`;

            network.state.data.files = result.files;

            return `Files written successfully: ${files
              .map((f) => f.path)
              .join(", ")}`;
          },
        }),

        // 3. readFiles (full file ya AST se selective functions)
        createTool({
          name: "readFiles",
          description:
            "Read files from the sandbox. Can read complete files or selectively extract specific functions using AST.",

          parameters: z.object({
            files: z.array(z.string()),
            // Optional: List of function names to extract from the files
            functionNames: z.array(z.string()).default([]),
          }),

          handler: async ({ files, functionNames }, { step }) => {
            const output = await step?.run("readFiles", async () => {
              try {
                const sandbox = await Sandbox.connect(sandboxId);

                const contents = [];

                for (const file of files) {
                  const content = await sandbox.files.read(file);

                  // Full file reading
                  if (!functionNames || functionNames.length === 0) {
                    contents.push({
                      path: file,
                      content,
                      mode: "full",
                    });

                    continue;
                  }

                  // AST-based selective reading
                  const functions = analyzeCode(content, functionNames);

                  contents.push({
                    path: file,
                    mode: "selective",
                    functions,
                  });
                }

                return JSON.stringify(contents);
              } catch (error) {
                return `Error reading files: ${error}`;
              }
            });

            return output ?? "readFiles step was not available.";
          },
        }),
      ],

      lifecycle: {
        onResponse: async ({ result, network }) => {
          const lastAssistantMessageText =
            lastAssistantTextMessageContent(result);
          const hasToolCall = result.output.some(
            (m) => m.type === "tool_call",
          );

          // Debug log. Problem solve hone ke baad hata dena.
          try {
            console.log("[code-agent] iteration", {
              outputMessages: result.output.length,
              hasToolCall,
              textPreview: lastAssistantMessageText?.slice(0, 120),
              raw: JSON.stringify(result.raw)?.slice(0, 300),
            });
          } catch {
            // logging kabhi function ko fail na kare
          }

          if (lastAssistantMessageText && network) {
            if (lastAssistantMessageText.includes("<task_summary>")) {
              network.state.data.summary = lastAssistantMessageText;
            } else if (!hasToolCall) {
              // Text-only reply: yahin ruk jao. Agar router aur ek call karega
              // toh history model ke turn pe khatam hogi aur Gemini 400 dega.
              network.state.data.summary = `<task_summary>${lastAssistantMessageText}</task_summary>`;
            }
          }

          return result;
        },
      },
    });

    const conversationSummarizer = createAgent({
      name: "conversation-summarizer",

      description: "Summarizes coding project conversations",

      model: summarizerModel,

      system: `
You are a conversation memory manager for a coding AI agent.

Your job is to maintain a compact, useful summary of the project's conversation.

You will receive:
1. An existing conversation summary.
2. New conversation messages.

Create an updated summary that preserves:

- Project goals and purpose.
- Technology stack and architecture.
- Important implementation decisions.
- Files and features discussed.
- Bugs, errors and their solutions.
- Current development progress.
- Pending tasks and unresolved issues.
- Important user preferences and instructions.

Rules:
- Preserve important technical details.
- Remove repetitive information and unnecessary discussion.
- Never invent information.
- Keep the summary concise and structured.
- Return only the updated summary.
`,
    });

    const network = createNetwork({
      name: "code-agent-network",
      agents: [codeAgent],
      maxIter: 15,
      router: async ({ network }) => {
        const summary = network.state.data.summary;

        if (summary) {
          return;
        }

        return codeAgent;
      },
    });

    const memoryText = conversationContext.conversationSummary
      ? `<project_memory>\n${conversationContext.conversationSummary}\n</project_memory>\n\n`
      : "";

    const historyText = conversationContext.previousMessages
      .map((m) => `${m.role}: ${m.content}`)
      .join("\n");
    const fileList = Object.keys(previousFiles).join("\n");

    const userInput = `${memoryText}${
      historyText
        ? `<recent_conversation>\n${historyText}\n</recent_conversation>\n\n`
        : ""
    }${
      fileList
        ? `<existing_project_files>\n${fileList}\n</existing_project_files>\nThese files already exist in the sandbox. Read a file with readFiles before editing it. Packages installed in earlier sessions may be missing, so install any extra packages the code imports.\n\n`
        : ""
    }Current request: ${event.data.value}`;

    const result = await network.run(userInput, { state });

    const files = result.state.data.files;
    let summary = result.state.data.summary;

    // Deterministic failures: retry karne se sirf quota jalta hai.
    if (!files || Object.keys(files).length === 0) {
      throw new NonRetriableError("Agent finished without creating any files");
    }

    if (JSON.stringify(files) === previousFilesSnapshot) {
  console.log(
    "[code-agent] no file changes (terminal-only fix). Continuing so the new sandbox is saved.",
  );
}

    if (!summary) {
      summary = `<task_summary>Generated ${Object.keys(files).length} files: ${Object.keys(files).join(", ")}</task_summary>`;
    }

    await step.run("ensure-dependencies", async () => {
      const sandbox = await Sandbox.connect(sandboxId);
      const root = "/home/user";

      // clsx + tailwind-merge: lib/utils.ts (shadcn cn helper) inhe chahiye.
      const wanted = new Set<string>(["clsx", "tailwind-merge"]);
      const importRe = /(?:from|import)\s*["']([^"']+)["']/g;

      for (const [path, content] of Object.entries(
        files as Record<string, string>,
      )) {
        if (!/\.(tsx?|jsx?|mjs)$/.test(path)) continue;
        for (const match of content.matchAll(importRe)) {
          const spec = match[1];
          if (/^(\.|\/|@\/|~|node:)/.test(spec)) continue;
          const parts = spec.split("/");
          const name = spec.startsWith("@")
            ? parts.slice(0, 2).join("/")
            : parts[0];
          if (!builtinModules.includes(name)) wanted.add(name);
        }
      }

      // Jo node_modules mein nahi hain, unko dhundo
      const missing: string[] = [];
      for (const name of wanted) {
        try {
          await sandbox.commands.run(`test -d ${root}/node_modules/${name}`);
        } catch {
          missing.push(name);
        }
      }

      if (missing.length === 0) return "all dependencies present";

      try {
        await sandbox.commands.run(`bun add ${missing.join(" ")}`, {
          cwd: root,
          timeoutMs: 180_000,
        });
        return `installed: ${missing.join(", ")}`;
      } catch (error) {
        // Non-critical: result phir bhi save hona chahiye
        return `install failed for ${missing.join(", ")}: ${error}`;
      }
    });

    // update by Alpha: allow only this sandbox's own E2B hostname to load Next dev assets and HMR.
    await step.run("allow-preview-origin", async () => {
      const sandbox = await Sandbox.connect(sandboxId);
      const previewHost = sandbox
        .getHost(3000)
        .replace(/^https?:\/\//, "")
        .replace(/\/.*$/, "");
      const candidates = [
        "next.config.ts",
        "next.config.mts",
        "next.config.js",
        "next.config.mjs",
      ];
      let configPath = candidates[0];
      let config = "";

      for (const candidate of candidates) {
        try {
          config = await sandbox.files.read(`/home/user/${candidate}`);
          configPath = candidate;
          break;
        } catch {
          // Try the next supported Next.js config extension.
        }
      }

      if (!config) {
        config = `import type { NextConfig } from "next";\n\nconst nextConfig: NextConfig = {};\n\nexport default nextConfig;\n`;
      }

      const allowedOrigins = config.match(
        /allowedDevOrigins\s*:\s*\[([\s\S]*?)\]/,
      );
      if (allowedOrigins) {
        const values = allowedOrigins[1];
        if (!values.includes(JSON.stringify(previewHost))) {
          const closingBracket =
            allowedOrigins.index! + allowedOrigins[0].lastIndexOf("]");
          config = `${config.slice(0, closingBracket)}, ${JSON.stringify(previewHost)}${config.slice(closingBracket)}`;
        }
        if (
          !config.includes(
            "update by Alpha: allow only this sandbox's own E2B hostname",
          )
        ) {
          const propertyStart =
            config.lastIndexOf("\n", allowedOrigins.index!) + 1;
          config = `${config.slice(0, propertyStart)}  // update by Alpha: allow only this sandbox's own E2B hostname.\n${config.slice(propertyStart)}`;
        }
      } else if (/allowedDevOrigins\s*:/.test(config)) {
        throw new NonRetriableError(
          "Next config has an unsupported allowedDevOrigins value",
        );
      } else {
        const configObject =
          /(\b(?:const|let)\s+nextConfig\s*(?::[^=]+)?=\s*\{)/i;
        if (!configObject.test(config)) {
          throw new NonRetriableError(
            "Could not find the Next config object to allow the preview host",
          );
        }
        config = config.replace(
          configObject,
          `$1\n  // update by Alpha: allow only this sandbox's own E2B hostname.\n  allowedDevOrigins: [${JSON.stringify(previewHost)}],`,
        );
      }

      await sandbox.files.write(`/home/user/${configPath}`, config);
      return `Allowed Next.js dev assets from ${previewHost}`;
    });

    // title/response ke liye chhote prompts hain, Groq kaafi hai.
    const makeTextAgent = (name: string, system: string) =>
      createAgent({ name, system, model: summarizerModel });

    const fragmentTitleGenerator = makeTextAgent(
      "fragment-title-generator",
      FRAGMENT_TITLE_PROMPT,
    );
    const responseGenerator = makeTextAgent(
      "response-generator",
      RESPONSE_PROMPT,
    );

    const [{ output: fragmentTitleOutput }, { output: responseOutput }] =
      await Promise.all([
        fragmentTitleGenerator.run(summary, { step }),
        responseGenerator.run(summary, { step }),
      ]);

    const fragmentTitle = agentOutputText(fragmentTitleOutput, "Untitled");
    const responseText = agentOutputText(responseOutput, "Here you go");

    const sandboxUrl = await step.run("get-sandbox-url", async () => {
      const sandbox = await connectSandbox(sandboxId);
      return `https://${sandbox.getHost(3000)}`;
    });

    await step.run("save-result", async () => {
      return prisma.message.create({
        data: {
          projectId: event.data.projectId,
          content: responseText,
          role: MessageRole.ASSISTANT,
          type: MessageType.RESULT,
          fragments: {
            create: {
              sandboxUrl,
              title: fragmentTitle,
              files,
            },
          },
        },
      });
    });

    // Summarizer step.run ke BAHAR chalta hai (nested step nahi),
    // aur fail ho toh user ko ERROR message nahi jaata.
    const summaryInput = await step.run(
      "prepare-conversation-summary",
      async () => {
        const project = await prisma.project.findUnique({
          where: { id: event.data.projectId },
          select: {
            conversationSummary: true,
            conversationSummaryThrough: true,
          },
        });

        if (!project) return null;

        const unsummarized = await prisma.message.findMany({
          where: {
            projectId: event.data.projectId,
            type: { not: MessageType.ERROR },
            ...(project.conversationSummaryThrough
              ? { createdAt: { gt: project.conversationSummaryThrough } }
              : {}),
          },
          orderBy: { createdAt: "asc" },
        });

        // Preserve the latest 5 messages.
        if (unsummarized.length <= 5) return null;

        const toSummarize = unsummarized.slice(0, -5);

        return {
          existingSummary: project.conversationSummary ?? "",
          conversationText: toSummarize
            .map((m) => `${m.role}: ${m.content}`)
            .join("\n\n"),
          // Date step se string ban ke aati hai, isliye ISO string rakhi hai.
          throughIso: toSummarize[toSummarize.length - 1].createdAt.toISOString(),
        };
      },
    );

    if (summaryInput) {
      try {
        const { output } = await conversationSummarizer.run(
          `
Existing Summary:
${summaryInput.existingSummary || "No previous summary."}

New Messages:
${summaryInput.conversationText}

Create the updated conversation summary.
`,
          { step },
        );

        const updatedSummary = agentOutputText(
          output,
          summaryInput.existingSummary,
        );

        await step.run("save-conversation-summary", async () => {
          await prisma.project.update({
            where: { id: event.data.projectId },
            data: {
              conversationSummary: updatedSummary,
              conversationSummaryThrough: new Date(summaryInput.throughIso),
            },
          });
        });
      } catch (error) {
        // Non-critical: result already saved.
        console.error("Conversation summary failed:", error);
      }
    }

    return {
      url: sandboxUrl,
      title: fragmentTitle,
      files,
      summary,
    };
  },
);