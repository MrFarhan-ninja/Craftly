# Craftly

**Craftly is an AI app builder (a V0-style clone).** Describe an app in plain English, and an AI coding agent writes a full Next.js project inside a secure cloud sandbox and gives you a live, interactive preview. Follow-up prompts ("add a filter", "fix the footer") edit the same project instead of starting over.



Live demo: ``

## Features

- **Prompt to working app:** generates a multi-file Next.js + Tailwind + shadcn/ui project and shows it in a live preview.
- **Code and Demo tabs:** switch between the running app and the generated source files.
- **Iterative editing:** follow-up prompts restore the previous project files into a fresh sandbox and modify them.
- **Agent with real tools:** the model runs terminal commands, writes files and reads files inside the sandbox, so it can install packages and fix its own mistakes.
- **Conversation memory:** older messages are summarized in the background and fed back as project context.
- **Bring your own Gemini key:** users can save their own API key and use it instead of the shared one.
- **Auth and projects:** sign in with Clerk, and every project keeps its message history and generated fragments.

## Tech stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16 (App Router, Turbopack), React, TypeScript |
| Styling | Tailwind CSS, shadcn/ui (in generated apps) |
| Auth | Clerk |
| Database | PostgreSQL on Neon, accessed with Prisma 7 |
| Background jobs and agents | Inngest and Inngest AgentKit |
| Code sandboxes | E2B (custom template: Bun, Next.js, shadcn/ui) |
| Models | Google Gemini (code agent), Groq (titles, replies, summaries) |
| Validation | Zod |

## How it works

```mermaid
flowchart LR
  U[User] --> W[Next.js app + Clerk]
  W -->|save message| DB[(Neon Postgres via Prisma)]
  W -->|code-agent/run event| I[Inngest]
  I --> F[code-agent function]
  F --> S[E2B sandbox with Next.js template]
  F <-->|tools: terminal, createOrUpdateFiles, readFiles| G[Gemini agent]
  F --> Q[Groq: title and reply]
  F -->|files + preview URL| DB
  DB --> W
```

1. The user sends a prompt. The app stores it and sends a `code-agent/run` event to Inngest.
2. The Inngest function creates an E2B sandbox and restores the files from the previous result (if any).
3. A Gemini-powered agent loops with three tools (`terminal`, `createOrUpdateFiles`, `readFiles`) until it finishes with a task summary.
4. A verification step installs any imported packages that are missing in the sandbox.
5. Small Groq agents write the project title and the friendly reply.
6. The files and the sandbox preview URL are saved to the database and shown in the UI.

### Engineering notes

- **Durable execution:** every stage is an Inngest step, so a failure resumes from the last completed step instead of restarting everything.
- **Rate-limit aware:** the agent is prompted to batch several files per tool call, tool outputs are trimmed, and deterministic failures are marked non-retriable so retries do not burn quota.
- **Provider quirks handled:** conversation history is passed as text because Gemini rejects requests whose last turn is a model turn, and text-only replies stop the loop cleanly.
- **Self-healing previews:** missing npm packages are detected from the generated imports and installed before the preview is saved.

## Getting started

### Prerequisites

- Node.js 20 or newer
- A [Neon](https://neon.tech) Postgres database
- Accounts and API keys for [Clerk](https://clerk.com), [E2B](https://e2b.dev), [Google AI Studio](https://aistudio.google.com) and [Groq](https://console.groq.com)

### 1. Install

```bash
git clone https://github.com/<your-username>/craftly.git
cd craftly
npm install
```

### 2. Environment variables

Create a `.env` file in the project root:

```dotenv
# Database
DATABASE_URL="postgresql://user:password@host:5432/dbname"

# Clerk
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="pk_..."
CLERK_SECRET_KEY="sk_..."

# E2B (code sandboxes)
E2B_API_KEY="e2b_..."

# Models
GEMINI_API_KEY="..."
GROQ_API_KEY="..."
```

Never commit `.env`. It is already listed in `.gitignore`.

### 3. Set up the database

```bash
npx prisma migrate dev
```

### 4. Build the E2B sandbox template (once)

The sandbox image is defined with the E2B SDK in `template.ts` and built by `build.ts`. It installs Next.js, shadcn/ui and the common dependencies the agent expects.

```bash
npx tsx build.ts
```

Put the resulting template ID (or name) into the `Sandbox.create({ template: ... })` call in `src/features/inngest/function.ts`.

### 5. Run locally

Start the app and the Inngest Dev Server in two terminals:

```bash
npm run dev
```

```bash
npx inngest-cli@latest dev
```

Open [http://localhost:3000](http://localhost:3000) and the Inngest dashboard at [http://localhost:8288](http://localhost:8288) to watch every agent step.

## Project structure

```
prisma/                  Database schema
src/
  app/                   Next.js routes (dashboard, project, auth, /api/inngest)
  features/
    inngest/             Inngest client, the code-agent function, helpers
    messages/            Message handling and Gemini key access
  lib/                   Prisma client, AST helpers, agent prompts
  generated/prisma/      Generated Prisma client (not committed)
```

## Deployment

1. Push the repo to GitHub and import it into [Vercel](https://vercel.com).
2. Add the environment variables above in the Vercel project settings.
3. Install the Inngest integration from the Vercel marketplace. It sets `INNGEST_EVENT_KEY` and `INNGEST_SIGNING_KEY` and syncs the app on every deploy. Otherwise sync `https://<your-app>/api/inngest` manually from the Inngest dashboard.
4. Make `/api/inngest` a public route in the Clerk middleware (`proxy.ts`), so Inngest can reach it.
5. Do not set `INNGEST_DEV` or `INNGEST_BASE_URL` in production. The client already switches to Inngest Cloud when `NODE_ENV` is `production`.

The build command is `npm run build`, which runs `prisma generate` before `next build`.

## Known limitations

- Sandboxes are temporary, so old previews stop working after the sandbox timeout. Files stay in the database and are restored into a new sandbox on the next prompt.
- Generated code can still contain mistakes, so the preview is the real test of whether an app works.
- Free-tier model quotas limit how many generations you can run per day.

## Roadmap

- Re-create an expired preview from the saved files with one click.
- Automatic lint and type-check pass on generated code before saving.
- Stream agent progress to the UI while the build is running.