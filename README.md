# NexusRAG — AI Streaming Workspace

A **frontend-first** Next.js 15 & TypeScript workspace demonstrating how to build a resilient, accessible, high-FPS AI chat and RAG inspection UI — architected with clean **service adapters and typed API contracts** so a backend service (FastAPI, Node.js, LangGraph, etc.) can be plugged in later with zero UI rewrites.

## Frontend Engineering Highlights

- **Streaming Chat UX & Resilience (`@ai-sdk/react` + SSE)**
  - Real token-by-token streaming with throttled renders (`experimental_throttle: 45ms`), abort/stop controls, and live `tokens/sec` telemetry.
  - Built-in **mid-stream network drop simulator** (Workspace Settings) demonstrating partial token preservation and inline retry recovery.
  - Smart auto-scroll that yields immediately when the user scrolls up, revealing a floating *Resume live scroll* control.
- **Performance & Virtualization (`@tanstack/react-virtual`)**
  - Virtualized message list with dynamic row measurement (`measureElement`) so long threads stay smooth at 60 FPS.
  - Memoized Markdown, PrismJS code blocks, and Generative UI widgets to minimize re-renders during live token deltas.
- **Clean State Separation (`Zustand` + `TanStack Query`)**
  - **Zustand** manages ephemeral UI layout state (resizable panels, active tabs, highlighted citations, command palette, theme) and client preferences.
  - **TanStack Query** manages async server-state fetching (`src/services/corpus.service.ts`) with loading skeletons and cache configuration.
  - **IndexedDB with LocalStorage fallback** (`src/lib/storage.ts`) provides offline persistence behind a clean `session.service.ts` seam.
- **Generative UI System (Discriminated Union Rendering)**
  - Renders structured JSON tool payloads streamed mid-conversation into interactive components:
    - Multi-series SVG Financial Telemetry Chart (hover/focus tooltips + KPI strip)
    - Sortable, filterable, CSV-exportable Data Table
    - Before/After Pipeline Comparison Split-Slider
    - Syntax-highlighted Code Preview (`prismjs`) with local JS/TS runner & remote Python execution stub
- **Bidirectional Citation & Execution Tracing**
  - Clicking any inline `[n]` citation badge opens the right inspector, highlights the matching chunk card, and scrolls it into view.
  - Real-time tool execution timeline (`mock_api_router` → `search_database` → `parse_json` → `render_*`) with expandable JSON argument/output inspectors.
- **Accessibility & Power-User UX (WCAG 2.2 AA)**
  - Keyboard shortcuts (`Ctrl/Cmd+K` command palette, `Ctrl+B` sidebar, `Ctrl+I` inspector, `Esc` dismiss).
  - ARIA live regions for streaming status announcements, focus-visible rings, and light/dark high-contrast tokens.
  - Slash commands (`/rag`, `/tool`, `/clear`), drag-and-drop file attachments (previewed locally), prompt templates, and Markdown/JSON thread export.
- **Security-Minded Frontend Design**
  - Zero third-party LLM API keys are requested, stored in `localStorage`, or transmitted from the browser. Authentication and provider secrets are explicitly scoped to the backend.

## Project Structure

```text
src/
├── app/
│   ├── api/chat/route.ts        # Mock SSE streaming stub (Vercel AI SDK protocol)
│   ├── globals.css              # Design tokens & WCAG AA PrismJS theme
│   ├── layout.tsx               # App metadata & root layout
│   └── page.tsx                 # Entry route rendering WorkspaceShell
├── components/
│   ├── chat/                    # ChatPanel, ChatInput, MessageItem, Markdown, CodeBlock
│   ├── generative-ui/           # Chart, DataTable, CodePreview, Comparison widgets
│   ├── inspector/               # RagContextPanel & AgentExecutionGraph
│   ├── modals/                  # CommandPalette (Ctrl+K) & SettingsModal
│   ├── sidebar/                 # LeftSidebar (sessions, model slots, theme)
│   ├── ui/                      # Radix UI primitives styled with Tailwind + CVA
│   └── workspace/               # Resizable split-pane shell & keyboard shortcuts
├── lib/
│   ├── agentic-mock-model.ts    # Mock LanguageModelV1 for deterministic streaming
│   ├── mock-vector-store.ts     # Sample docs & keyword scoring fixture
│   ├── seed-sessions.ts         # Pre-seeded demo conversations
│   ├── constants.ts             # Pipeline options, templates, slash commands
│   ├── storage.ts               # IndexedDB / LocalStorage persistence helper
│   └── utils.ts                 # Formatting, token estimation, MD/JSON export
├── services/                    # Typed Frontend ↔ Backend adapter layer
│   ├── api-client.ts            # Endpoint registry, env flags, typed fetch wrapper
│   ├── corpus.service.ts        # Corpus catalog & file upload stubs
│   ├── sandbox.service.ts       # Remote Python/SQL execution stub
│   └── session.service.ts       # Session persistence adapter
├── store/
│   └── workspace-store.ts       # Zustand store (UI state + session coordination)
└── types/
    └── workspace.ts             # UI models & Backend Integration DTO contracts
docs/
└── BACKEND_INTEGRATION.md       # REST + SSE contract & backend handoff guide
```

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). No `.env` file or API keys are required — the app boots straight into Mock API Mode with seeded conversations, live streaming, and interactive widgets.

### Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start local development server |
| `npm run typecheck` | Run strict TypeScript type checking |
| `npm run lint` | Run ESLint checks |
| `npm run build` | Build production bundle |

### Connecting a Real Backend Later

Copy `.env.example` to `.env.local` and update:

```env
NEXT_PUBLIC_API_BASE_URL=https://api.domain.com
NEXT_PUBLIC_USE_MOCK_API=false
# Optional override if chat endpoint uses a different path/host
NEXT_PUBLIC_CHAT_STREAM_URL=https://api.domain.com/v1/chat/stream
```

---

## Tech Stack

- **Framework:** Next.js 15 (App Router), React 19, TypeScript 5
- **Styling & UI:** Tailwind CSS, Radix UI primitives, `lucide-react`, `react-resizable-panels`, `prismjs`
- **Streaming:** Vercel AI SDK (`@ai-sdk/react` `useChat` + Data Stream Protocol)
- **State & Data:** Zustand, TanStack Query, TanStack Virtual, IndexedDB / LocalStorage
- **Validation:** Zod
