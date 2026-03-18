# kanban-marfin — Design Spec

## Overview

Minimalist local Kanban app for managing Marfin project backlogs. Dark theme, Marfin LABS branding, GitHub integration for issue creation, and a REST API designed for Claude to consume and act on tasks via scheduling.

## Stack

- **Next.js 16** (App Router, TypeScript)
- **SQLite** via `better-sqlite3` (local file-based storage)
- **shadcn/ui** + Tailwind CSS (dark mode only)
- **GitHub REST API** (list repos, create issues)
- **Logo**: `logo-malabs-white.png` (Marfin LABS, white on transparent)

## Kanban Columns

| Column | Status Key | Description |
|--------|-----------|-------------|
| Backlog | `backlog` | New tasks waiting to be picked up |
| In Progress | `in_progress` | Currently being worked on |
| Review | `review` | Completed work awaiting review |
| Done | `done` | Finished tasks |

## Database Schema (SQLite)

Single table `tasks`:

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | TEXT | PRIMARY KEY | UUID v4 |
| title | TEXT | NOT NULL | Task title |
| description | TEXT | | Full task description |
| status | TEXT | DEFAULT 'backlog' | One of: backlog, in_progress, review, done |
| github_repo | TEXT | | Format: owner/repo |
| github_issue_number | INTEGER | | GitHub issue number created |
| github_issue_url | TEXT | | Direct link to the GitHub issue |
| priority | INTEGER | DEFAULT 0 | Sort order within column (higher = top) |
| created_at | TEXT | DEFAULT CURRENT_TIMESTAMP | ISO 8601 |
| updated_at | TEXT | DEFAULT CURRENT_TIMESTAMP | ISO 8601 |

Indexes: `status`, `created_at`.

## UI Design

Single-page app with one route (`/`).

### Layout

- **Header**: Marfin LABS logo (left), "New Task" button (right)
- **Board**: 4 columns side by side, each with column header showing count
- **Cards**: Title, repo badge (if linked), truncated description preview
- **Drag & drop**: Cards draggable between columns to update status

### New Task Modal

Fields:
- Title (text input, required)
- Description (textarea)
- GitHub Repo (dropdown, fetched from `/api/repos`)
- Create button

On submit: creates task in SQLite + creates issue on selected GitHub repo.

### Visual Design

- Dark only: `zinc-950` background, `zinc-900` cards, `zinc-800` borders
- Accent: single color for interactive elements
- Typography: system font stack (or Geist if available)
- Minimal: no gradients, no glassmorphism, clean borders

## REST API

All responses are JSON. Designed for machine readability (Claude consumption).

### Endpoints

| Method | Path | Request Body | Response | Description |
|--------|------|-------------|----------|-------------|
| GET | `/api/tasks` | — | `{ tasks: Task[] }` | List all tasks. Optional `?status=backlog` filter |
| GET | `/api/tasks/[id]` | — | `{ task: Task }` | Get single task by ID |
| POST | `/api/tasks` | `{ title, description?, github_repo? }` | `{ task: Task }` | Create task + GitHub issue |
| PATCH | `/api/tasks/[id]` | `{ status?, title?, description?, priority? }` | `{ task: Task }` | Update task fields |
| DELETE | `/api/tasks/[id]` | — | `{ ok: true }` | Delete task |
| GET | `/api/repos` | — | `{ repos: Repo[] }` | List user's GitHub repos |

### Task Response Shape

```json
{
  "id": "uuid-v4",
  "title": "Task title",
  "description": "Full description with context",
  "status": "backlog",
  "github_repo": "owner/repo",
  "github_issue_number": 42,
  "github_issue_url": "https://github.com/owner/repo/issues/42",
  "priority": 0,
  "created_at": "2026-03-18T10:00:00.000Z",
  "updated_at": "2026-03-18T10:00:00.000Z"
}
```

### Repo Response Shape

```json
{
  "name": "repo-name",
  "full_name": "owner/repo-name",
  "description": "Repo description",
  "html_url": "https://github.com/owner/repo-name"
}
```

## GitHub Integration

- **Auth**: Personal Access Token stored in `.env.local` as `GITHUB_TOKEN`
- **List repos**: `GET https://api.github.com/user/repos?sort=updated&per_page=100`
- **Create issue**: `POST https://api.github.com/repos/{owner}/{repo}/issues` with `{ title, body }`
- Issue body includes task description
- After creation, `github_issue_number` and `github_issue_url` are saved to the task record

## Claude Integration Pattern

Claude reads the backlog via:
```bash
curl http://localhost:3000/api/tasks?status=backlog
```

Claude updates task status via:
```bash
curl -X PATCH http://localhost:3000/api/tasks/{id} \
  -H "Content-Type: application/json" \
  -d '{"status": "in_progress"}'
```

The API is intentionally simple and flat — no auth, no pagination complexity — optimized for local machine-to-machine communication.

## Out of Scope

- Authentication/authorization (local app, single user)
- Real-time updates / WebSocket
- GitHub issue sync (bidirectional)
- Multiple boards/projects
- User management
- Cloud deployment
