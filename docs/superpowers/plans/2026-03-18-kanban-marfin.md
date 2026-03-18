# kanban-marfin Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax for tracking.

**Goal:** Build a minimalist local Kanban app for Marfin project backlog management with SQLite, GitHub integration, and a Claude-readable REST API.

**Architecture:** Next.js 16 App Router with SQLite via better-sqlite3 for local persistence. Single-page board UI with shadcn/ui dark theme. REST API endpoints for CRUD operations. GitHub API integration for repo listing and issue creation.

**Tech Stack:** Next.js 16, TypeScript, better-sqlite3, shadcn/ui, Tailwind CSS, GitHub REST API

---

## File Structure

```
kanban-marfin/
├── app/
│   ├── layout.tsx                    # Root layout, dark theme, logo
│   ├── page.tsx                      # Board page (server component shell)
│   ├── globals.css                   # Tailwind + dark theme tokens
│   └── api/
│       ├── tasks/
│       │   ├── route.ts             # GET (list) + POST (create)
│       │   └── [id]/
│       │       └── route.ts         # GET + PATCH + DELETE
│       └── repos/
│           └── route.ts             # GET (list GitHub repos)
├── components/
│   ├── board.tsx                     # Kanban board with 4 columns
│   ├── column.tsx                    # Single column with droppable area
│   ├── task-card.tsx                 # Draggable task card
│   ├── new-task-dialog.tsx           # Modal for creating tasks
│   └── header.tsx                    # Logo + new task button
├── lib/
│   ├── db.ts                        # SQLite connection + schema init
│   ├── github.ts                    # GitHub API client
│   └── types.ts                     # Shared TypeScript types
├── public/
│   └── logo-malabs-white.png        # Marfin LABS logo
├── .env.local                        # GITHUB_TOKEN
├── next.config.ts
├── package.json
└── tsconfig.json
```

---

### Task 1: Scaffold Next.js project and install dependencies

**Files:**
- Create: `kanban-marfin/` (full scaffold)

- [ ] Step 1: Create Next.js app

Run: `npx create-next-app@latest kanban-marfin --ts --tailwind --eslint --app --no-src-dir --turbopack` from `/Users/Ivan`

- [ ] Step 2: Install dependencies

Run from `kanban-marfin/`:
```
npm install better-sqlite3 uuid
npm install -D @types/better-sqlite3 @types/uuid
```

- [ ] Step 3: Initialize shadcn/ui

Run: `npx shadcn@latest init --defaults`

- [ ] Step 4: Install shadcn components

Run: `npx shadcn@latest add button dialog input textarea label badge scroll-area`

- [ ] Step 5: Copy Marfin LABS logo

Copy `/Users/Ivan/WordzExtension/wordz-app/public/logo-malabs-white.png` to `kanban-marfin/public/logo-malabs-white.png`

- [ ] Step 6: Create `.env.local` with `GITHUB_TOKEN` placeholder

- [ ] Step 7: Update `next.config.ts` to add `serverExternalPackages: ["better-sqlite3"]`

- [ ] Step 8: Add `kanban.db`, `kanban.db-wal`, `kanban.db-shm` to `.gitignore`

- [ ] Step 9: Verify dev server starts

Run: `npm run dev` — expected: starts on localhost:3000

- [ ] Step 10: Commit

```
git add -A && git commit -m "feat: scaffold kanban-marfin with Next.js, SQLite, and shadcn/ui"
```

---

### Task 2: Database layer and types

**Files:**
- Create: `lib/types.ts`
- Create: `lib/db.ts`

- [ ] Step 1: Create `lib/types.ts` with types

```ts
export type TaskStatus = "backlog" | "in_progress" | "review" | "done";

export interface Task {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  github_repo: string | null;
  github_issue_number: number | null;
  github_issue_url: string | null;
  priority: number;
  created_at: string;
  updated_at: string;
}

export interface CreateTaskInput {
  title: string;
  description?: string;
  github_repo?: string;
}

export interface UpdateTaskInput {
  title?: string;
  description?: string;
  status?: TaskStatus;
  priority?: number;
}

export interface GitHubRepo {
  name: string;
  full_name: string;
  description: string | null;
  html_url: string;
}
```

- [ ] Step 2: Create `lib/db.ts` with SQLite connection, schema init, and CRUD functions

Functions to implement:
- `getDb()` — singleton connection to `kanban.db` in project root, WAL mode
- `initSchema()` — CREATE TABLE IF NOT EXISTS for tasks table with all columns from spec, plus indexes on status and created_at
- `getAllTasks(status?: string)` — SELECT all or filtered by status, ordered by priority DESC, created_at ASC
- `getTaskById(id: string)` — SELECT by id
- `createTask(id, title, description, github_repo, github_issue_number, github_issue_url)` — INSERT and return created task
- `updateTask(id, fields)` — dynamic UPDATE of provided fields, always sets updated_at
- `deleteTask(id)` — DELETE and return boolean

- [ ] Step 3: Verify TypeScript compiles

Run: `npx tsc --noEmit`

- [ ] Step 4: Commit

```
git add lib/ && git commit -m "feat: add SQLite database layer with task CRUD"
```

---

### Task 3: GitHub API client

**Files:**
- Create: `lib/github.ts`

- [ ] Step 1: Create `lib/github.ts`

Functions to implement:
- `getHeaders()` — reads `GITHUB_TOKEN` from env, returns auth headers with Bearer token
- `listRepos()` — GET `/user/repos?sort=updated&per_page=100&type=all`, returns `GitHubRepo[]`
- `createIssue(repoFullName, title, body)` — POST to `/repos/{owner}/{repo}/issues`, returns `{ number, html_url }`

Both functions throw on non-OK responses with descriptive error messages.

- [ ] Step 2: Verify TypeScript compiles

Run: `npx tsc --noEmit`

- [ ] Step 3: Commit

```
git add lib/github.ts && git commit -m "feat: add GitHub API client for repos and issues"
```

---

### Task 4: REST API routes

**Files:**
- Create: `app/api/tasks/route.ts`
- Create: `app/api/tasks/[id]/route.ts`
- Create: `app/api/repos/route.ts`

- [ ] Step 1: Create `app/api/tasks/route.ts`

- `GET` — reads optional `?status=` query param, calls `getAllTasks()`, returns `{ tasks }`
- `POST` — reads `{ title, description?, github_repo? }` from body. Validates title required. If github_repo provided, calls `createIssue()` first. Creates task with `uuid` id. Returns `{ task }` with 201 status. Returns 502 if GitHub issue creation fails.

- [ ] Step 2: Create `app/api/tasks/[id]/route.ts`

Type for route context: `{ params: Promise<{ id: string }> }` (Next.js 16 async params)

- `GET` — returns `{ task }` or 404
- `PATCH` — reads body, allows only `title`, `description`, `status`, `priority` fields. Validates status is one of the 4 valid values. Returns updated `{ task }` or 404.
- `DELETE` — returns `{ ok: true }` or 404

- [ ] Step 3: Create `app/api/repos/route.ts`

- `GET` — calls `listRepos()`, returns `{ repos }`. Returns 502 on error.

- [ ] Step 4: Test API with curl

Start dev server, then:
- POST a task without github_repo
- GET all tasks
- GET tasks filtered by status=backlog
- PATCH task status to in_progress
- DELETE the task

- [ ] Step 5: Commit

```
git add app/api/ && git commit -m "feat: add REST API routes for tasks and repos"
```

---

### Task 5: Dark theme and layout

**Files:**
- Modify: `app/globals.css`
- Modify: `app/layout.tsx`

- [ ] Step 1: Update `globals.css`

Set dark-only CSS variables: background `zinc-950` (#09090b), card `zinc-900` (#18181b), border `zinc-800` (#27272a). Remove light theme variables.

- [ ] Step 2: Update `app/layout.tsx`

- Force dark: `<html lang="pt-BR" className="dark">`
- Metadata: `title: "Kanban | Marfin LABS"`, `description: "Backlog management for Marfin projects"`
- Body classes: `bg-zinc-950 text-zinc-100`

- [ ] Step 3: Verify dark theme renders

Run dev server, check `localhost:3000` shows dark background.

- [ ] Step 4: Commit

```
git add app/globals.css app/layout.tsx && git commit -m "feat: dark-only theme with zinc tokens"
```

---

### Task 6: UI components — Header, TaskCard, Column

**Files:**
- Create: `components/header.tsx`
- Create: `components/task-card.tsx`
- Create: `components/column.tsx`

- [ ] Step 1: Create `components/header.tsx`

Client component. Props: `{ onNewTask: () => void }`. Shows Marfin LABS logo (next/image, 120x32) on the left, "New Task" button with Plus icon on the right. Border-bottom `zinc-800`.

- [ ] Step 2: Create `components/task-card.tsx`

Client component. Props: `{ task: Task, onDragStart }`. Draggable div with `zinc-900` bg, `zinc-800` border, hover `zinc-700`. Shows title, truncated description (line-clamp-2), and repo badge if linked.

- [ ] Step 3: Create `components/column.tsx`

Client component. Props: `{ title, status, tasks, onDragStart, onDrop }`. Column header with title + count. ScrollArea containing TaskCards. Handles `onDragOver` (preventDefault) and `onDrop`.

- [ ] Step 4: Commit

```
git add components/header.tsx components/task-card.tsx components/column.tsx
git commit -m "feat: add header, task card, and column components"
```

---

### Task 7: New Task dialog

**Files:**
- Create: `components/new-task-dialog.tsx`

- [ ] Step 1: Create `components/new-task-dialog.tsx`

Client component using shadcn Dialog. Props: `{ open, onClose, onCreated }`.

Fields:
- Title (Input, required)
- Description (Textarea, optional)
- GitHub Repo (native select styled with zinc tokens, fetches from `/api/repos` on open)

On submit: POST to `/api/tasks`, reset form, call onCreated + onClose.
Loading state disables button, shows "Creating...".

- [ ] Step 2: Commit

```
git add components/new-task-dialog.tsx
git commit -m "feat: add new task dialog with GitHub repo selection"
```

---

### Task 8: Board component and main page

**Files:**
- Create: `components/board.tsx`
- Modify: `app/page.tsx`

- [ ] Step 1: Create `components/board.tsx`

Client component. Manages state:
- `tasks: Task[]` — fetched from `/api/tasks`
- `dialogOpen: boolean`

Defines COLUMNS array: `[{ title: "Backlog", status: "backlog" }, { title: "In Progress", status: "in_progress" }, { title: "Review", status: "review" }, { title: "Done", status: "done" }]`

Functions:
- `fetchTasks()` — GET `/api/tasks`, updates state
- `handleDragStart(e, taskId)` — sets dataTransfer text
- `handleDrop(e, status)` — reads taskId from dataTransfer, PATCH status, refetch

Renders: Header + 4 Columns in a flex row + NewTaskDialog

- [ ] Step 2: Update `app/page.tsx`

Replace with simple server component that renders `<Board />`.

- [ ] Step 3: Test full flow

1. Page loads with dark theme and logo
2. "New Task" opens dialog
3. Create task → appears in Backlog
4. Drag between columns → status updates
5. API returns correct JSON via curl

- [ ] Step 4: Commit

```
git add components/board.tsx app/page.tsx
git commit -m "feat: add kanban board with drag-and-drop"
```
