// import "dotenv/config";
// import { prisma } from "@/lib/db";
// import { analyzeCode } from "@/lib/ast";
// import { inngest } from "./client";
// import { Sandbox } from "@e2b/code-interpreter";
// import { MessageRole, MessageType } from "@/generated/prisma/enums";

// import {
//   createAgent,
//   createNetwork,
//   createState,
//   createTool,
//   openai,
//   gemini,
// } from "@inngest/agent-kit";
// import { FRAGMENT_TITLE_PROMPT, PROMPT, RESPONSE_PROMPT } from "@/lib/prompts";
// import z from "zod";
// import {
//   agentOutputText,
//   connectSandbox,
//   lastAssistantTextMessageContent,
// } from "./utlis";
// // update by Alpha: use the high-volume free model and retry incomplete provider responses.

// export interface CodeAgentState {
//   sandboxId: string;
//   summary: string;
//   files: Record<string, string>;
// }

// // export const processTask = inngest.createFunction(
// //   { id: "process-task", triggers: { event: "app/task.created" } },
// //   async ({ event, step }) => {
// //     const result = await step.run("handle-task", async () => {
// //       return { processed: true, id: event.data.id };
// //     });

// //     await step.sleep("pause", "1s");

// //     return { message: `Task ${event.data.id} complete`, result };
// //   }
// // );

// export const codeAgentFunction = inngest.createFunction(
//   {
//     id: "code-agent",
//     triggers: { event: "code-agent/run" },
//     retries: 3,
//     concurrency: 1,
//     onFailure: async ({ event, error }) => {
//       const projectId = event.data.event.data.projectId;
//       console.error("❌ Code generation failed after retries:", error);

//       if (!projectId) return;

//       await prisma.message.create({
//         data: {
//           projectId,
//           content:
//             "The model is busy or rate-limited. Please try again in a few minutes.",
//           role: MessageRole.ASSISTANT,
//           type: MessageType.ERROR,
//         },
//       });
//     },
//   },
//   async ({ event, step }) => {
//     const sandboxId = await step.run("get-sandbox-id", async () => {
//       const sandbox = await Sandbox.create({
//         template: "tov77sz3npgkmku0qdgj",
//         // update by Alpha: browser previews cannot send E2B's private traffic token.
//         network: { allowPublicTraffic: true },
//       });

//       return sandbox.sandboxId;
//     });

//     // const previousMessages = await step.run("get-previous-messages", async () => {
//     //   const messages = await prisma.message.findMany({
//     //     where: {
//     //       projectId: event.data.projectId
//     //     },
//     //     orderBy: {
//     //       createdAt: "asc"
//     //     }
//     //   });

//     //   return messages.map((message) => ({
//     //     type: "text" as const,
//     //     role:
//     //       message.role === MessageRole.ASSISTANT
//     //         ? ("assistant" as const)
//     //         : ("user" as const),
//     //     content: message.content,
//     //   }))
//     // });

//     const conversationContext = await step.run(
//       "get-conversation-context",
//       async () => {
//         const project = await prisma.project.findUnique({
//           where: {
//             id: event.data.projectId,
//           },
//           select: {
//             conversationSummary: true,
//           },
//         });

//         const messages = await prisma.message.findMany({
//           where: {
//             projectId: event.data.projectId,
//              type: { not: MessageType.ERROR },
//           },
//           orderBy: {
//             createdAt: "desc",
//           },
//           take: 6,
//         });

//         // Restore chronological order.
//         messages.reverse();

//         // Current user message is already in DB and will be
//         // passed separately through event.data.value.
//         const previousMessages = messages.slice(0, -1);

//         return {
//           conversationSummary: project?.conversationSummary ?? "",
//           previousMessages: previousMessages.map((message) => ({
//             type: "text" as const,
//             role:
//               message.role === MessageRole.ASSISTANT
//                 ? ("assistant" as const)
//                 : ("user" as const),
//             content: message.content,
//           })),
//         };
//       },
//     );

//     const state = createState<CodeAgentState>(
//       { sandboxId, summary: "", files: {} },
//       { messages: conversationContext.previousMessages },
//     );

//     const model = gemini({
//       model:"gemini-3.8-flash",
//       //baseUrl: "https://api.groq.com/openai/v1",

//       apiKey: process.env.GEMINI_API_Key!,
//       //apiKey: process.env.GROQ_API_KEY!,
//       step,
//       defaultParameters: {
//         generationConfig: {
//           temperature: 0,
//           maxOutputTokens:16984,
//           thinkingConfig: { thinkingLevel: "LOW" },
//         }
//       }
//     } as Parameters<typeof gemini>[0]);

//     const summarizerModel = openai({
//       model: "openai/gpt-oss-120b",
//       baseUrl: "https://api.groq.com/openai/v1",
//       apiKey: process.env.GROQ_API_KEY!,
//       step,
//     } as Parameters<typeof openai>[0]);



//     console.log("Groq Configuration:", {
//       apiKeyExists: !!process.env.GROQ_API_KEY,
//       apiKeyPrefix: process.env.GROQ_API_KEY?.slice(0, 4),
//       baseUrl: "https://api.groq.com/openai/v1",
//     });

//     // console.log("Groq API Key:", {
//     //   exists: !!process.env.GROQ_API_KEY,
//     //   prefix: process.env.GROQ_API_KEY?.slice(0, 4),
//     // });

//     //const codeAgent = createAgent({
//     // name: "code-agent",
//     // description: "An expert coding agent",
//     // system: PROMPT,
//     // // model: geminiModel,
//     // model: model,

//     const codeAgent = createAgent({
//       name: "code-agent",
//       description: "An expert coding agent",

//       system: `${PROMPT}

// <conversation_memory>
// ${conversationContext.conversationSummary || "No previous conversation summary available."}
// </conversation_memory>

// Use this conversation memory as background context.
// Continue the user's project consistently. Treat the latest user message as the current instruction.
// `,

//       model: model,

//       tools: [
//         // 1. Terminal
//         createTool({
//           name: "terminal",
//           description: "Use the terminal to run commands",
//           parameters: z.object({
//             command: z.string(),
//           }),
//           handler: async ({ command }, { step }) => {
//             return await step?.run("terminal", async () => {
//               const buffers = { stdout: "", stderr: "" };

//               try {
//                 const sandbox = await Sandbox.connect(sandboxId);

//                 const result = await sandbox.commands.run(command, {
//                   onStdout: (data) => {
//                     buffers.stdout += data;
//                   },

//                   onStderr: (data) => {
//                     buffers.stderr += data;
//                   },
//                 });

//                 return result.stdout;
//               } catch (error) {
//                 // console.log(
//                 //   `Command failed: ${error} \n stdout: ${buffers.stdout}\n stderr: ${buffers.stderr}`
//                 // );

//                 return `Command failed: ${error} \n stdout: ${buffers.stdout}\n stderr: ${buffers.stderr}`;
//               }
//             });
//           },
//         }),

//         // 2. createOrUpdateFiles
//         createTool({
//           name: "createOrUpdateFiles",
//           description: "Create or update files in the sanbox",
//           parameters: z.object({
//             files: z.array(
//               z.object({
//                 path: z.string(),
//                 content: z.string(),
//               }),
//             ),
//           }),


// handler: async ({ files }, { step, network }) => {
//   const result = await step?.run("createOrUpdateFiles", async () => {
//     try {
//       const updatedFiles = network?.state?.data.files || {};
//       const sandbox = await Sandbox.connect(sandboxId);

//       for (const file of files) {
//         await sandbox.files.write(file.path, file.content);
//         updatedFiles[file.path] = file.content;
//       }
//       return { ok: true as const, files: updatedFiles };
//     } catch (error) {
//       return { ok: false as const, error: String(error) };
//     }
//   });

//   if (!result) return "Error: step not available";
//   if (!result.ok) return `Error writing files: ${result.error}`;

//   network.state.data.files = result.files;
//   // Model ko confirmation milta hai, toh wo same call repeat nahi karta
//   return `Files written successfully: ${files.map((f) => f.path).join(", ")}`;
// },


//           // handler: async ({ files }, { step, network }) => {
//           //   const newFiles = await step?.run(
//           //     "createOrUpdateFiles",
//           //     async () => {
//           //       try {
//           //         const updatedFiles = network?.state?.data.files || {};

//           //         const sanbox = await Sandbox.connect(sandboxId);

//           //         for (const file of files) {
//           //           await sanbox.files.write(file.path, file.content);
//           //           updatedFiles[file.path] = file.content;
//           //         }

//           //         return updatedFiles;
//           //       } catch (error) {
//           //         return "Error" + error;
//           //       }
//           //     },
//           //   );

//           //   if (typeof newFiles === "object") {
//           //     network.state.data.files = newFiles;
//           //   }
//           // },
//         }),
//         // 3. readFiles
//         // createTool({
//         //   name: "readFiles",
//         //   description: "Read files in the sandbox",

//         //   parameters: z.object({
//         //     files: z.array(z.string()),
//         //   }),
//         //   handler: async ({ files }, { step }) => {
//         //     return await step?.run("readFiles", async () => {
//         //       try {
//         //         const sanbox = await Sandbox.connect(sandboxId);

//         //         const contents: { path: string; content: string }[] = [];
//         //         //console.log(contents)

//         //         for (const file of files) {
//         //           const content = await sanbox.files.read(file);
//         //           contents.push({ path: file, content });
//         //         }
//         //         return JSON.stringify(contents);
//         //       } catch (error) {
//         //         return "Error" + error;
//         //       }
//         //     });
//         //   },
//         // }),

//         createTool({
//           name: "readFiles",
//           description:
//             "Read files from the sandbox. Can read complete files or selectively extract specific functions using AST.",

//           parameters: z.object({
//             files: z.array(z.string()),

//             functionNames: z.array(z.string()).default([]), // Optional: List of function names to extract from the files
//           }),

//           handler: async ({ files, functionNames }, { step }) => {
//             return await step?.run("readFiles", async () => {
//               try {
//                 const sandbox = await Sandbox.connect(sandboxId);

//                 const contents = [];

//                 for (const file of files) {
//                   const content = await sandbox.files.read(file);

//                   // Full file reading
//                   if (!functionNames || functionNames.length === 0) {
//                     contents.push({
//                       path: file,
//                       content,
//                       mode: "full",
//                     });

//                     continue;
//                   }

//                   // AST-based selective reading
//                   const functions = analyzeCode(content, functionNames);

//                   contents.push({
//                     path: file,
//                     mode: "selective",
//                     functions,
//                   });
//                 }

//                 return JSON.stringify(contents);
//               } catch (error) {
//                 return `Error reading files: ${error}`;
//               }
//             });
//           },
//         }),
//       ],

//       lifecycle: {
//         onResponse: async ({ result, network }) => {
//           //console.log(result);
//           const lastAssistantMessageText =
//             lastAssistantTextMessageContent(result);

//           if (lastAssistantMessageText && network) {
//             if (lastAssistantMessageText.includes("<task_summary>")) {
//               network.state.data.summary = lastAssistantMessageText;
//             }
//           }

//           return result;
//         },
//       },
//     });

//     const conversationSummarizer = createAgent({
//       name: "conversation-summarizer",

//       description: "Summarizes coding project conversations",

//       model: summarizerModel,

//       system: `
// You are a conversation memory manager for a coding AI agent.

// Your job is to maintain a compact, useful summary of the project's conversation.

// You will receive:
// 1. An existing conversation summary.
// 2. New conversation messages.

// Create an updated summary that preserves:

// - Project goals and purpose.
// - Technology stack and architecture.
// - Important implementation decisions.
// - Files and features discussed.
// - Bugs, errors and their solutions.
// - Current development progress.
// - Pending tasks and unresolved issues.
// - Important user preferences and instructions.

// Rules:
// - Preserve important technical details.
// - Remove repetitive information and unnecessary discussion.
// - Never invent information.
// - Keep the summary concise and structured.
// - Return only the updated summary.
// `,
//     });


//     const network = createNetwork({
//       name: "code-agent-network",
//       agents: [codeAgent],
//       maxIter: 15,
//       router: async ({ network }) => {
//         const summary = network.state.data.summary;

//         if (summary) {
//           return;
//         }

//         return codeAgent;
//       },
//     });

//     const result = await network.run(event.data.value, { state });
//     // console.log(result)
//     const { summary, files } = result.state.data;

//     if (!summary || Object.keys(files || {}).length === 0) {
//       throw new Error("Gemini returned no completed files or task summary");
//     }

//     const makeTextAgent = (name: string, system: string) =>
//       createAgent({ name, system, model: model });

//     const fragmentTitleGenerator = makeTextAgent(
//       "fragment-title-generator",
//       FRAGMENT_TITLE_PROMPT,
//     );
//     const responseGenerator = makeTextAgent(
//       "response-generator",
//       RESPONSE_PROMPT,
//     );

//     const [{ output: fragmentTitleOutput }, { output: responseOutput }] =
//       await Promise.all([
//         fragmentTitleGenerator.run(summary, { step }),
//         responseGenerator.run(summary, { step }),
//       ]);

//     const fragmentTitle = agentOutputText(fragmentTitleOutput, "Untitled");
//     const responseText = agentOutputText(responseOutput, "Here you go");

//     //  console.log(files)

//     const sandboxUrl = await step.run("get-sandbox-url", async () => {
//       const sandbox = await connectSandbox(sandboxId);
//       return `https://${sandbox.getHost(3000)}`;
//     });

//     await step.run("save-result", async () => {
//       return prisma.message.create({
//         data: {
//           projectId: event.data.projectId,
//           content: responseText,
//           role: MessageRole.ASSISTANT,
//           type: MessageType.RESULT,
//           fragments: {
//             create: {
//               sandboxUrl,
//               title: fragmentTitle,
//               files,
//             },
//           },
//         },
//       });
//     });
//     await step.run("update-conversation-summary", async () => {
//       const project = await prisma.project.findUnique({
//         where: {
//           id: event.data.projectId,
//         },
//         select: {
//           conversationSummary: true,
//           conversationSummaryThrough: true,
//         },
//       });

//       if (!project) {
//         throw new Error("Project not found");
//       }

//       const unsummarizedMessages = await prisma.message.findMany({
//         where: {
//           projectId: event.data.projectId,

//           ...(project.conversationSummaryThrough
//             ? {
//                 createdAt: {
//                   gt: project.conversationSummaryThrough,
//                 },
//               }
//             : {}),
//         },

//         orderBy: {
//           createdAt: "asc",
//         },
//       });

//       // Preserve the latest 5 messages.
//       if (unsummarizedMessages.length <= 5) {
//         return;
//       }

//       const messagesToSummarize = unsummarizedMessages.slice(0, -5);

//       const lastMessage = messagesToSummarize[messagesToSummarize.length - 1];

//       const conversationText = messagesToSummarize
//         .map((message) => {
//           return `${message.role}: ${message.content}`;
//         })
//         .join("\n\n");

//       const { output } = await conversationSummarizer.run(
//         `
// Existing Summary:
// ${project.conversationSummary || "No previous summary."}

// New Messages:
// ${conversationText}

// Create the updated conversation summary.
// `,
//         { step },
//       );

//       const updatedSummary = agentOutputText(
//         output,
//         project.conversationSummary || "",
//       );

//       await prisma.project.update({
//         where: {
//           id: event.data.projectId,
//         },

//         data: {
//           conversationSummary: updatedSummary,
//           conversationSummaryThrough: lastMessage.createdAt,
//         },
//       });
//     });
//     return {
//       url: sandboxUrl,
//       title: fragmentTitle,
//       files,
//       summary,
//     };
//   },
// );
