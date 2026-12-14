# Craftly Code Wiki

Craftly is an AI-powered application builder that transforms natural language prompts into live, interactive web applications. It uses a sophisticated agentic workflow to generate code, manage dependencies, and host previews in secure sandboxes.

---

## **Architecture Overview**

The application follows a modern full-stack architecture using the **Next.js 16 App Router**. The lifecycle of a project involves several decoupled systems working in tandem:

1.  **Frontend (Next.js/React 19):** Handles project creation, chat interactions, and real-time previewing of generated apps.
2.  **Authentication (Clerk):** Manages user identity and stores backend-only AI quota/metadata.
3.  **Persistence (Prisma/PostgreSQL):** Stores project metadata, message history, and snapshots of generated file structures.
4.  **Orchestration (Inngest):** Handles long-running agentic workflows asynchronously to ensure a responsive UI.
5.  **Execution (E2B):** Provides sandboxed environments to run generated code, install dependencies, and serve live previews.
6.  **AI Layer (Inngest Agent Kit):** Uses specialized agents (Gemini 1.5 Flash/Thinking) to plan, code, and summarize conversations.

---

## **Major Modules**

### **1. App Layer (`src/app`)**
Defines the routing and layout structure.
- **`(root)`**: Contains the main dashboard ([page.tsx](file:///f:/craftly/src/app/(root)/page.tsx)) and the project workspace ([project/[id]/page.tsx](file:///f:/craftly/src/app/(root)/project/[id]/page.tsx)).
- **`(auth)`**: Handles sign-in and sign-up flows using Clerk components.
- **`api/inngest`**: The single API endpoint ([route.ts](file:///f:/craftly/src/app/api/inngest/route.ts)) that registers the background agent worker.

### **2. Features Layer (`src/features`)**
Encapsulates domain-specific logic, server actions, and hooks.
- **`inngest`**: Contains the core AI logic ([function.ts](file:///f:/craftly/src/features/inngest/function.ts)). This is where the agent plans and executes code changes.
- **`projects`**: Manages project CRUD operations ([actions/index.ts](file:///f:/craftly/src/features/projects/actions/index.ts)).
- **`messages`**: Handles conversation history and model access/quota management ([model-access.ts](file:///f:/craftly/src/features/messages/model-access.ts)).
- **`auth`**: Manages user onboarding and session synchronization ([actions/index.ts](file:///f:/craftly/src/features/auth/actions/index.ts)).

### **3. Components Layer (`src/components`)**
Reusable UI elements built with **Shadcn UI** and **Tailwind CSS**.
- **`home`**: Components for the landing page and prompt composer ([prompt-input.tsx](file:///f:/craftly/src/components/home/prompt-input.tsx)).
- **`projects`**: Workspace-specific UI, including the multi-pane layout ([project-view.tsx](file:///f:/craftly/src/components/projects/project-view.tsx)), [file-explorer.tsx](file:///f:/craftly/src/components/projects/file-explorer.tsx), and [fragment-web.tsx](file:///f:/craftly/src/components/projects/fragment-web.tsx) (E2B preview).

### **4. Library Layer (`src/lib`)**
Shared utilities and infrastructure setup.
- **`db.ts`**: Configures the Prisma client with Neon-compatible SSL settings.
- **`prompts.ts`**: Contains the system instructions that define the agent's behavior.
- **`ast.ts`**: Uses Babel to analyze generated code for selective reading.

---

## **Key Data Models**

Defined in [schema.prisma](file:///f:/craftly/prisma/schema.prisma):

| Model | Responsibility |
| :--- | :--- |
| **`User`** | Tracks authenticated users synced from Clerk. |
| **`Project`** | Represents a user's app build, including its conversation summary. |
| **`Message`** | Individual turns in a conversation (USER or ASSISTANT). |
| **`Fragment`** | A versioned snapshot of the generated code, including its E2B `sandboxUrl` and `files`. |

---

## **Core Functions & Logic**

### **AI Generation Workflow**
- **`codeAgentFunction`**: The primary background job in [function.ts](file:///f:/craftly/src/features/inngest/function.ts). It:
    1.  Connects to/Creates an E2B sandbox.
    2.  Restores previous file snapshots.
    3.  Runs the AI agent to plan and execute code changes.
    4.  Patches the sandbox to allow public traffic for previews.
    5.  Saves the result back to Prisma.

### **Authorization & Quotas**
- **`reserveModelRequest`**: Found in [model-access.ts](file:///f:/craftly/src/features/messages/model-access.ts), it uses a Prisma transaction and Clerk metadata to enforce a 2-request limit for the shared model.
- **`getCurrentUser`**: A shared helper in [auth/actions/index.ts](file:///f:/craftly/src/features/auth/actions/index.ts) that resolves the authenticated Clerk user to the local Prisma record.

### **Workspace Synchronization**
- **`saveFragmentFile`**: In [messages/actions/index.ts](file:///f:/craftly/src/features/messages/actions/index.ts), allows users to edit generated files in the UI. It writes changes directly to the live E2B sandbox and mirrors them into the database.

---

## **Dependency Relationships**

- **Frontend:** Next.js (Framework) -> React Query (Data Fetching) -> Clerk (Auth) -> Lucide (Icons).
- **Backend:** Next.js Server Actions -> Prisma (ORM) -> PostgreSQL (DB).
- **Worker:** Inngest (Runner) -> Inngest Agent Kit (AI logic) -> E2B (Sandbox) -> Gemini (LLM).

---

## **Instructions for Running the Project**

### **1. Prerequisites**
- Node.js (v18+)
- A PostgreSQL database (Neon recommended)
- A Clerk account (for Auth)
- An Inngest account (for background jobs)
- An E2B account (for previews)
- A Gemini API Key

### **2. Environment Variables**
Create a `.env` file with:
```bash
DATABASE_URL=...
DATABASE_URL_UNPOOLED=...
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=...
CLERK_SECRET_KEY=...
INNGEST_EVENT_KEY=...
INNGEST_SIGNING_KEY=...
E2B_API_KEY=...
GEMINI_API_KEY=...
GROQ_API_KEY=... # Used for summarization
```

### **3. Setup Commands**
```bash
# Install dependencies
npm install

# Generate Prisma client
npx prisma generate

# Push schema to DB
npx prisma db push

# Start the development server
npm run dev

# Start the Inngest Dev Server (separate terminal)
npm run inngest
```

---
*Generated by Craftly Code Assistant - 2026-12-14*
