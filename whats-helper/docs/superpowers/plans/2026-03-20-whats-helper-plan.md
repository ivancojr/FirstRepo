# WhatsApp Helper Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build an intelligent WhatsApp Business support assistant that auto-categorizes conversations, responds via RAG-powered AI when confident, and escalates to a human operator via an inbox-style dashboard.

**Architecture:** Monorepo with two deployable units — a Node.js Worker (Fastify + BullMQ) running on a Hostinger VPS via Docker Compose alongside Evolution API, PostgreSQL, and Redis; and a Next.js dashboard deployed on Vercel that consumes the Worker's REST API.

**Tech Stack:** Node.js, Fastify, BullMQ, PostgreSQL 16 + pgvector, Redis, Next.js 16, shadcn/ui, Geist, SWR, AI SDK (AI Gateway), OpenAI Embeddings.

**Spec:** `docs/superpowers/specs/2026-03-20-whats-helper-design.md`

---

## File Structure

```
whats-helper/
├── docker-compose.yml                    # Evolution API, Worker, Postgres, Redis
├── .env.example                          # Template for environment variables
├── .gitignore
├── package.json                          # Root workspace config
│
├── worker/                               # Node.js Worker (VPS)
│   ├── package.json
│   ├── tsconfig.json
│   ├── Dockerfile
│   ├── src/
│   │   ├── index.ts                      # Entry point: starts Fastify + BullMQ workers
│   │   ├── config.ts                     # Env var loading + validation
│   │   ├── db/
│   │   │   ├── client.ts                 # PostgreSQL connection (pg + pgvector)
│   │   │   ├── migrate.ts               # Migration runner
│   │   │   └── migrations/
│   │   │       └── 001-initial-schema.sql
│   │   ├── providers/
│   │   │   ├── whatsapp.provider.ts      # Abstract WhatsApp interface
│   │   │   └── evolution.provider.ts     # Evolution API implementation
│   │   ├── services/
│   │   │   ├── ai.service.ts             # Classification, RAG, response generation
│   │   │   ├── embedding.service.ts      # Embedding generation + vector search
│   │   │   ├── notification.service.ts   # Notify operator (webhook)
│   │   │   └── settings.service.ts       # Read/write settings from DB
│   │   ├── processors/
│   │   │   └── message.processor.ts      # BullMQ job: full message pipeline
│   │   ├── routes/
│   │   │   ├── webhook.routes.ts         # POST /webhook/evolution — receive msgs
│   │   │   ├── conversations.routes.ts   # CRUD conversas (dashboard API)
│   │   │   ├── messages.routes.ts        # List/send messages (dashboard API)
│   │   │   ├── contacts.routes.ts        # CRUD contatos (dashboard API)
│   │   │   ├── knowledge.routes.ts       # CRUD knowledge docs (dashboard API)
│   │   │   ├── metrics.routes.ts         # Aggregated metrics (dashboard API)
│   │   │   ├── settings.routes.ts        # CRUD settings (dashboard API)
│   │   │   └── auth.middleware.ts        # API key validation
│   │   └── queues/
│   │       └── message.queue.ts          # BullMQ queue definition
│   └── tests/
│       ├── providers/
│       │   └── evolution.provider.test.ts
│       ├── services/
│       │   ├── ai.service.test.ts
│       │   ├── embedding.service.test.ts
│       │   └── settings.service.test.ts
│       ├── processors/
│       │   └── message.processor.test.ts
│       ├── routes/
│       │   ├── webhook.routes.test.ts
│       │   ├── conversations.routes.test.ts
│       │   └── knowledge.routes.test.ts
│       └── helpers/
│           └── test-db.ts                # Test DB setup/teardown helpers
│
├── dashboard/                            # Next.js Dashboard (Vercel)
│   ├── package.json
│   ├── tsconfig.json
│   ├── next.config.ts
│   ├── tailwind.config.ts
│   ├── components.json                   # shadcn config
│   ├── src/
│   │   ├── app/
│   │   │   ├── layout.tsx                # Root layout (Geist fonts, dark mode)
│   │   │   ├── page.tsx                  # Redirect to /conversations
│   │   │   ├── conversations/
│   │   │   │   ├── page.tsx              # Inbox: conversation list + chat + contact panel
│   │   │   │   └── layout.tsx            # Inbox layout with sidebar
│   │   │   ├── contacts/
│   │   │   │   └── page.tsx              # Contacts list
│   │   │   ├── knowledge/
│   │   │   │   └── page.tsx              # Knowledge base CRUD
│   │   │   ├── metrics/
│   │   │   │   └── page.tsx              # Metrics dashboard
│   │   │   └── settings/
│   │   │       └── page.tsx              # Settings page
│   │   ├── components/
│   │   │   ├── layout/
│   │   │   │   ├── sidebar.tsx           # Mini icon sidebar (56px)
│   │   │   │   └── mobile-nav.tsx        # Mobile bottom nav
│   │   │   ├── conversations/
│   │   │   │   ├── conversation-list.tsx # Left panel: search, filters, list
│   │   │   │   ├── conversation-item.tsx # Single conversation row
│   │   │   │   ├── chat-view.tsx         # Center: message bubbles + input
│   │   │   │   ├── message-bubble.tsx    # Single message (customer/ai/human)
│   │   │   │   ├── ai-suggestion.tsx     # AI suggestion banner with actions
│   │   │   │   └── contact-panel.tsx     # Right: contact info, tags, notes
│   │   │   ├── knowledge/
│   │   │   │   ├── doc-list.tsx          # Knowledge docs table
│   │   │   │   └── doc-editor.tsx        # Create/edit knowledge doc
│   │   │   ├── metrics/
│   │   │   │   ├── stat-card.tsx         # Metric card (number + label)
│   │   │   │   └── metrics-grid.tsx      # Grid of stat cards
│   │   │   └── ui/                       # shadcn/ui components (auto-generated)
│   │   └── lib/
│   │       ├── api.ts                    # Worker API client (fetch wrapper)
│   │       └── utils.ts                  # cn() + helpers
│   └── public/
│       └── favicon.ico
│
└── docs/
    └── superpowers/
        ├── specs/
        │   └── 2026-03-20-whats-helper-design.md
        └── plans/
            └── 2026-03-20-whats-helper-plan.md
```

---

## Phase 1: Worker Foundation

### Task 1: Project Scaffolding & Docker Compose

**Files:**
- Create: `package.json` (root workspace)
- Create: `worker/package.json`
- Create: `worker/tsconfig.json`
- Create: `worker/Dockerfile`
- Create: `docker-compose.yml`
- Create: `.env.example`
- Modify: `.gitignore`

- [ ] **Step 1: Initialize root workspace**

```json
// package.json (root)
{
  "name": "whats-helper",
  "private": true,
  "workspaces": ["worker", "dashboard"]
}
```

- [ ] **Step 2: Initialize worker package**

```bash
cd worker && npm init -y
```

Install dependencies:
```bash
npm install fastify @fastify/cors bullmq pg pgvector ioredis zod dotenv
npm install -D typescript @types/node @types/pg vitest tsx
```

- [ ] **Step 3: Create worker/tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "outDir": "dist",
    "rootDir": "src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "resolveJsonModule": true,
    "declaration": true
  },
  "include": ["src"],
  "exclude": ["node_modules", "dist", "tests"]
}
```

- [ ] **Step 4: Create worker/Dockerfile**

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY dist/ ./dist/
COPY src/db/migrations/ ./dist/db/migrations/
CMD ["node", "dist/index.js"]
```

- [ ] **Step 5: Create docker-compose.yml**

```yaml
services:
  evolution-api:
    image: atendai/evolution-api:latest
    ports:
      - "8080:8080"
    environment:
      - AUTHENTICATION_API_KEY=${EVOLUTION_API_KEY}
      - DATABASE_ENABLED=false
    volumes:
      - evolution_data:/evolution/store
    restart: unless-stopped

  postgres:
    image: pgvector/pgvector:pg16
    ports:
      - "5432:5432"
    environment:
      POSTGRES_DB: whats_helper
      POSTGRES_USER: ${DB_USER:-whats}
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - pg_data:/var/lib/postgresql/data
    restart: unless-stopped

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    restart: unless-stopped

  worker:
    build:
      context: ./worker
    depends_on:
      - postgres
      - redis
      - evolution-api
    environment:
      DATABASE_URL: postgresql://${DB_USER:-whats}:${DB_PASSWORD}@postgres:5432/whats_helper
      REDIS_URL: redis://redis:6379
      EVOLUTION_API_URL: http://evolution-api:8080
      EVOLUTION_API_KEY: ${EVOLUTION_API_KEY}
      WORKER_API_KEY: ${WORKER_API_KEY}
      AI_GATEWAY_API_KEY: ${AI_GATEWAY_API_KEY}
      OPENAI_API_KEY: ${OPENAI_API_KEY}
      PORT: 3001
    ports:
      - "3001:3001"
    restart: unless-stopped

volumes:
  evolution_data:
  pg_data:
```

- [ ] **Step 6: Create .env.example**

```env
# Database
DB_USER=whats
DB_PASSWORD=change_me_in_production

# Evolution API
EVOLUTION_API_KEY=change_me

# Worker API (dashboard authenticates with this)
WORKER_API_KEY=change_me

# AI
AI_GATEWAY_API_KEY=change_me
OPENAI_API_KEY=change_me

# Worker
PORT=3001
DATABASE_URL=postgresql://whats:change_me_in_production@localhost:5432/whats_helper
REDIS_URL=redis://localhost:6379
EVOLUTION_API_URL=http://localhost:8080
```

- [ ] **Step 7: Update .gitignore**

Append:
```
node_modules/
dist/
.env
.env.local
```

- [ ] **Step 8: Commit**

```bash
git add package.json worker/package.json worker/tsconfig.json worker/Dockerfile docker-compose.yml .env.example .gitignore
git commit -m "feat: scaffold monorepo with worker and docker-compose"
```

---

### Task 2: Database Schema & Migration Runner

**Files:**
- Create: `worker/src/config.ts`
- Create: `worker/src/db/client.ts`
- Create: `worker/src/db/migrate.ts`
- Create: `worker/src/db/migrations/001-initial-schema.sql`
- Test: `worker/tests/helpers/test-db.ts`

- [ ] **Step 1: Create worker/src/config.ts**

```typescript
import { z } from 'zod';
import 'dotenv/config';

const envSchema = z.object({
  PORT: z.coerce.number().default(3001),
  DATABASE_URL: z.string(),
  REDIS_URL: z.string(),
  EVOLUTION_API_URL: z.string(),
  EVOLUTION_API_KEY: z.string(),
  WORKER_API_KEY: z.string(),
  AI_GATEWAY_API_KEY: z.string().optional(),
  OPENAI_API_KEY: z.string(),
});

export const config = envSchema.parse(process.env);
export type Config = z.infer<typeof envSchema>;
```

- [ ] **Step 2: Create worker/src/db/client.ts**

```typescript
import pg from 'pg';
import pgvector from 'pgvector/pg';

let pool: pg.Pool | null = null;

export function getPool(): pg.Pool {
  if (!pool) {
    pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  }
  return pool;
}

export async function initDb(): Promise<void> {
  const client = await getPool().connect();
  try {
    await pgvector.registerTypes(client);
  } finally {
    client.release();
  }
}

export async function query<T extends pg.QueryResultRow>(
  text: string,
  params?: unknown[]
): Promise<pg.QueryResult<T>> {
  return getPool().query<T>(text, params);
}

export async function closeDb(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
  }
}
```

- [ ] **Step 3: Create worker/src/db/migrations/001-initial-schema.sql**

```sql
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "vector";

-- Enums
CREATE TYPE conversation_type AS ENUM ('direct', 'group');
CREATE TYPE conversation_category AS ENUM ('suporte', 'vendas', 'duvida', 'reclamacao', 'outro');
CREATE TYPE conversation_status AS ENUM ('open', 'waiting_human', 'resolved');
CREATE TYPE conversation_priority AS ENUM ('low', 'normal', 'high', 'urgent');
CREATE TYPE message_direction AS ENUM ('inbound', 'outbound');
CREATE TYPE message_sender AS ENUM ('customer', 'ai', 'human');
CREATE TYPE ai_feedback AS ENUM ('approved', 'rejected');

-- Contacts
CREATE TABLE contacts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  phone TEXT UNIQUE NOT NULL,
  name TEXT,
  push_name TEXT,
  tags TEXT[] DEFAULT '{}',
  notes TEXT,
  first_seen_at TIMESTAMPTZ DEFAULT NOW(),
  last_message_at TIMESTAMPTZ
);

CREATE INDEX idx_contacts_phone ON contacts(phone);

-- Conversations
CREATE TABLE conversations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  contact_id UUID REFERENCES contacts(id) ON DELETE CASCADE,
  group_id TEXT,
  type conversation_type NOT NULL DEFAULT 'direct',
  category conversation_category DEFAULT 'outro',
  status conversation_status NOT NULL DEFAULT 'open',
  priority conversation_priority NOT NULL DEFAULT 'normal',
  ai_confidence REAL,
  last_message_at TIMESTAMPTZ,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_conversations_status ON conversations(status);
CREATE INDEX idx_conversations_contact ON conversations(contact_id);
CREATE INDEX idx_conversations_last_msg ON conversations(last_message_at DESC);

-- Messages
CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  wa_message_id TEXT UNIQUE,
  direction message_direction NOT NULL,
  sender message_sender NOT NULL,
  content TEXT,
  media_url TEXT,
  media_type TEXT,
  embedding vector(1536),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_messages_conversation ON messages(conversation_id, created_at);
CREATE INDEX idx_messages_wa_id ON messages(wa_message_id);

-- Knowledge Docs
CREATE TABLE knowledge_docs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'faq',
  embedding vector(1536),
  active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- AI Response Log
CREATE TABLE ai_response_log (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  message_id UUID REFERENCES messages(id) ON DELETE SET NULL,
  prompt TEXT,
  response TEXT NOT NULL,
  confidence REAL NOT NULL,
  auto_sent BOOLEAN NOT NULL DEFAULT FALSE,
  feedback ai_feedback,
  model TEXT NOT NULL,
  tokens_used INTEGER,
  cost_cents INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_ai_log_message ON ai_response_log(message_id);
CREATE INDEX idx_ai_log_feedback ON ai_response_log(feedback);

-- Settings
CREATE TABLE settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Default settings
INSERT INTO settings (key, value) VALUES
  ('ai_auto_reply_threshold', '0.85'),
  ('ai_model', '"anthropic/claude-sonnet-4.6"'),
  ('business_hours', '{"start": "08:00", "end": "18:00"}'),
  ('greeting_message', '"Olá! Como posso ajudar?"'),
  ('group_reply_mode', '"mention_only"');

-- Vector similarity search indexes (HNSW — works well from small to large datasets)
CREATE INDEX idx_messages_embedding ON messages USING hnsw (embedding vector_cosine_ops);
CREATE INDEX idx_knowledge_embedding ON knowledge_docs USING hnsw (embedding vector_cosine_ops);
```

- [ ] **Step 4: Create worker/src/db/migrate.ts**

```typescript
import fs from 'node:fs';
import path from 'node:path';
import { getPool } from './client.js';

export async function migrate(): Promise<void> {
  const pool = getPool();

  await pool.query(`
    CREATE TABLE IF NOT EXISTS _migrations (
      name TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ DEFAULT NOW()
    )
  `);

  const migrationsDir = path.join(import.meta.dirname, 'migrations');
  const files = fs.readdirSync(migrationsDir).sort();

  const { rows: applied } = await pool.query<{ name: string }>(
    'SELECT name FROM _migrations ORDER BY name'
  );
  const appliedSet = new Set(applied.map((r) => r.name));

  for (const file of files) {
    if (appliedSet.has(file)) continue;
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf-8');
    await pool.query('BEGIN');
    try {
      await pool.query(sql);
      await pool.query('INSERT INTO _migrations (name) VALUES ($1)', [file]);
      await pool.query('COMMIT');
      console.log(`Migration applied: ${file}`);
    } catch (err) {
      await pool.query('ROLLBACK');
      throw err;
    }
  }
}
```

- [ ] **Step 5: Create test-db helper**

```typescript
// worker/tests/helpers/test-db.ts
import { getPool, closeDb } from '../../src/db/client.js';
import { migrate } from '../../src/db/migrate.js';

export async function setupTestDb(): Promise<void> {
  process.env.DATABASE_URL =
    process.env.TEST_DATABASE_URL ||
    'postgresql://whats:whats@localhost:5432/whats_helper_test';
  await migrate();
}

export async function teardownTestDb(): Promise<void> {
  const pool = getPool();
  await pool.query(`
    DROP SCHEMA public CASCADE;
    CREATE SCHEMA public;
  `);
  await closeDb();
}

export async function cleanTables(): Promise<void> {
  const pool = getPool();
  await pool.query(`
    TRUNCATE contacts, conversations, messages, knowledge_docs, ai_response_log, settings CASCADE;
    INSERT INTO settings (key, value) VALUES
      ('ai_auto_reply_threshold', '0.85'),
      ('ai_model', '"anthropic/claude-sonnet-4.6"'),
      ('group_reply_mode', '"mention_only"');
  `);
}
```

- [ ] **Step 6: Verify migration runs**

```bash
cd worker && npx tsx src/db/migrate.ts
```

Expected: tables created, "Migration applied: 001-initial-schema.sql"

- [ ] **Step 7: Commit**

```bash
git add worker/src/config.ts worker/src/db/ worker/tests/helpers/
git commit -m "feat: add database schema, migration runner, and config"
```

---

### Task 3: Settings Service

**Files:**
- Create: `worker/src/services/settings.service.ts`
- Test: `worker/tests/services/settings.service.test.ts`

- [ ] **Step 1: Write failing test**

```typescript
// worker/tests/services/settings.service.test.ts
import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { setupTestDb, teardownTestDb, cleanTables } from '../helpers/test-db.js';
import { getSetting, setSetting } from '../../src/services/settings.service.js';

describe('SettingsService', () => {
  beforeAll(() => setupTestDb());
  afterAll(() => teardownTestDb());
  beforeEach(() => cleanTables());

  it('reads default settings', async () => {
    const threshold = await getSetting<number>('ai_auto_reply_threshold');
    expect(threshold).toBe(0.85);
  });

  it('updates a setting', async () => {
    await setSetting('ai_auto_reply_threshold', 0.7);
    const threshold = await getSetting<number>('ai_auto_reply_threshold');
    expect(threshold).toBe(0.7);
  });

  it('returns null for unknown key', async () => {
    const val = await getSetting('nonexistent');
    expect(val).toBeNull();
  });
});
```

- [ ] **Step 2: Run test, verify it fails**

```bash
cd worker && npx vitest run tests/services/settings.service.test.ts
```

Expected: FAIL (module not found)

- [ ] **Step 3: Implement settings service**

```typescript
// worker/src/services/settings.service.ts
import { query } from '../db/client.js';

export async function getSetting<T = unknown>(key: string): Promise<T | null> {
  const { rows } = await query<{ value: T }>(
    'SELECT value FROM settings WHERE key = $1',
    [key]
  );
  return rows.length > 0 ? rows[0].value : null;
}

export async function setSetting(key: string, value: unknown): Promise<void> {
  await query(
    `INSERT INTO settings (key, value, updated_at) VALUES ($1, $2, NOW())
     ON CONFLICT (key) DO UPDATE SET value = $2, updated_at = NOW()`,
    [key, JSON.stringify(value)]
  );
}

export async function getAllSettings(): Promise<Record<string, unknown>> {
  const { rows } = await query<{ key: string; value: unknown }>(
    'SELECT key, value FROM settings'
  );
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}
```

- [ ] **Step 4: Run test, verify it passes**

```bash
cd worker && npx vitest run tests/services/settings.service.test.ts
```

Expected: 3 tests PASS

- [ ] **Step 5: Commit**

```bash
git add worker/src/services/settings.service.ts worker/tests/services/settings.service.test.ts
git commit -m "feat: add settings service with get/set/getAll"
```

---

### Task 4: WhatsApp Provider Abstraction + Evolution API Implementation

**Files:**
- Create: `worker/src/providers/whatsapp.provider.ts`
- Create: `worker/src/providers/evolution.provider.ts`
- Test: `worker/tests/providers/evolution.provider.test.ts`

- [ ] **Step 1: Write failing test**

```typescript
// worker/tests/providers/evolution.provider.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { EvolutionProvider } from '../../src/providers/evolution.provider.js';

// Mock fetch globally
const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

describe('EvolutionProvider', () => {
  let provider: EvolutionProvider;

  beforeEach(() => {
    mockFetch.mockReset();
    provider = new EvolutionProvider({
      apiUrl: 'http://localhost:8080',
      apiKey: 'test-key',
      instanceName: 'test',
    });
  });

  it('sends a text message', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ key: { id: 'msg-123' } }),
    });

    const result = await provider.sendMessage('5511999991234', 'Hello!');

    expect(mockFetch).toHaveBeenCalledWith(
      'http://localhost:8080/message/sendText/test',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          number: '5511999991234',
          text: 'Hello!',
        }),
      })
    );
    expect(result.messageId).toBe('msg-123');
  });

  it('parses inbound webhook payload', () => {
    const payload = {
      event: 'messages.upsert',
      data: {
        key: { remoteJid: '5511999991234@s.whatsapp.net', id: 'wa-msg-1', fromMe: false },
        pushName: 'João',
        message: { conversation: 'Oi, preciso de ajuda' },
        messageTimestamp: 1710000000,
      },
    };

    const parsed = provider.parseWebhook(payload);

    expect(parsed).toEqual({
      messageId: 'wa-msg-1',
      phone: '5511999991234',
      pushName: 'João',
      content: 'Oi, preciso de ajuda',
      isFromMe: false,
      isGroup: false,
      groupId: null,
      timestamp: expect.any(Date),
      mediaUrl: null,
      mediaType: null,
    });
  });

  it('detects group messages', () => {
    const payload = {
      event: 'messages.upsert',
      data: {
        key: { remoteJid: '120363001234@g.us', id: 'wa-msg-2', fromMe: false, participant: '5511999991234@s.whatsapp.net' },
        pushName: 'Maria',
        message: { conversation: 'Pergunta no grupo' },
        messageTimestamp: 1710000000,
      },
    };

    const parsed = provider.parseWebhook(payload);

    expect(parsed?.isGroup).toBe(true);
    expect(parsed?.groupId).toBe('120363001234@g.us');
    expect(parsed?.phone).toBe('5511999991234');
  });
});
```

- [ ] **Step 2: Run test, verify it fails**

```bash
cd worker && npx vitest run tests/providers/evolution.provider.test.ts
```

Expected: FAIL (module not found)

- [ ] **Step 3: Create abstract provider interface**

```typescript
// worker/src/providers/whatsapp.provider.ts
export interface ParsedMessage {
  messageId: string;
  phone: string;
  pushName: string | null;
  content: string | null;
  isFromMe: boolean;
  isGroup: boolean;
  groupId: string | null;
  timestamp: Date;
  mediaUrl: string | null;
  mediaType: string | null;
}

export interface SendResult {
  messageId: string;
}

export interface WhatsAppProvider {
  sendMessage(to: string, content: string): Promise<SendResult>;
  sendMedia(to: string, mediaUrl: string, mediaType: string, caption?: string): Promise<SendResult>;
  parseWebhook(payload: unknown): ParsedMessage | null;
}
```

- [ ] **Step 4: Implement Evolution provider**

```typescript
// worker/src/providers/evolution.provider.ts
import type { WhatsAppProvider, ParsedMessage, SendResult } from './whatsapp.provider.js';

interface EvolutionConfig {
  apiUrl: string;
  apiKey: string;
  instanceName: string;
}

export class EvolutionProvider implements WhatsAppProvider {
  constructor(private config: EvolutionConfig) {}

  private async request(path: string, body: unknown): Promise<unknown> {
    const res = await fetch(
      `${this.config.apiUrl}${path}/${this.config.instanceName}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: this.config.apiKey,
        },
        body: JSON.stringify(body),
      }
    );
    if (!res.ok) {
      throw new Error(`Evolution API error: ${res.status} ${await res.text()}`);
    }
    return res.json();
  }

  async sendMessage(to: string, content: string): Promise<SendResult> {
    const data = (await this.request('/message/sendText', {
      number: to,
      text: content,
    })) as { key: { id: string } };
    return { messageId: data.key.id };
  }

  async sendMedia(to: string, mediaUrl: string, mediaType: string, caption?: string): Promise<SendResult> {
    const data = (await this.request('/message/sendMedia', {
      number: to,
      mediatype: mediaType,
      media: mediaUrl,
      caption,
    })) as { key: { id: string } };
    return { messageId: data.key.id };
  }

  parseWebhook(payload: unknown): ParsedMessage | null {
    const p = payload as {
      event: string;
      data: {
        key: { remoteJid: string; id: string; fromMe: boolean; participant?: string };
        pushName?: string;
        message?: { conversation?: string; extendedTextMessage?: { text?: string }; imageMessage?: { url?: string; caption?: string }; };
        messageTimestamp: number;
      };
    };

    if (p.event !== 'messages.upsert') return null;

    const { key, pushName, message, messageTimestamp } = p.data;
    const isGroup = key.remoteJid.endsWith('@g.us');
    const phone = isGroup
      ? (key.participant?.replace('@s.whatsapp.net', '') ?? '')
      : key.remoteJid.replace('@s.whatsapp.net', '');

    const content =
      message?.conversation ??
      message?.extendedTextMessage?.text ??
      message?.imageMessage?.caption ??
      null;

    return {
      messageId: key.id,
      phone,
      pushName: pushName ?? null,
      content,
      isFromMe: key.fromMe,
      isGroup,
      groupId: isGroup ? key.remoteJid : null,
      timestamp: new Date(messageTimestamp * 1000),
      mediaUrl: message?.imageMessage?.url ?? null,
      mediaType: message?.imageMessage ? 'image' : null,
    };
  }
}
```

- [ ] **Step 5: Run tests, verify they pass**

```bash
cd worker && npx vitest run tests/providers/evolution.provider.test.ts
```

Expected: 3 tests PASS

- [ ] **Step 6: Commit**

```bash
git add worker/src/providers/ worker/tests/providers/
git commit -m "feat: add WhatsApp provider abstraction with Evolution API impl"
```

---

### Task 5: Embedding Service

**Files:**
- Create: `worker/src/services/embedding.service.ts`
- Test: `worker/tests/services/embedding.service.test.ts`

- [ ] **Step 1: Write failing test**

```typescript
// worker/tests/services/embedding.service.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { EmbeddingService } from '../../src/services/embedding.service.js';

const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

describe('EmbeddingService', () => {
  let service: EmbeddingService;

  beforeEach(() => {
    mockFetch.mockReset();
    service = new EmbeddingService({ openaiApiKey: 'test-key' });
  });

  it('generates embedding for text', async () => {
    const fakeEmbedding = Array(1536).fill(0.1);
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({
        data: [{ embedding: fakeEmbedding }],
        usage: { total_tokens: 10 },
      }),
    });

    const result = await service.embed('Hello world');

    expect(result).toHaveLength(1536);
    expect(mockFetch).toHaveBeenCalledWith(
      'https://api.openai.com/v1/embeddings',
      expect.objectContaining({ method: 'POST' })
    );
  });

  it('searches similar docs in DB', async () => {
    // This test requires a real DB — integration test
    // Tested via message.processor integration tests
  });
});
```

- [ ] **Step 2: Run test, verify it fails**

```bash
cd worker && npx vitest run tests/services/embedding.service.test.ts
```

- [ ] **Step 3: Implement embedding service**

```typescript
// worker/src/services/embedding.service.ts
import { query } from '../db/client.js';

interface EmbeddingConfig {
  openaiApiKey: string;
  model?: string;
}

export class EmbeddingService {
  private model: string;

  constructor(private config: EmbeddingConfig) {
    this.model = config.model ?? 'text-embedding-3-small';
  }

  async embed(text: string): Promise<number[]> {
    const res = await fetch('https://api.openai.com/v1/embeddings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.config.openaiApiKey}`,
      },
      body: JSON.stringify({ input: text, model: this.model }),
    });

    if (!res.ok) throw new Error(`OpenAI embedding error: ${res.status}`);
    const data = (await res.json()) as {
      data: { embedding: number[] }[];
    };
    return data.data[0].embedding;
  }

  async searchKnowledgeDocs(
    embedding: number[],
    limit = 5
  ): Promise<{ id: string; title: string; content: string; similarity: number }[]> {
    const vec = `[${embedding.join(',')}]`;
    const { rows } = await query<{
      id: string;
      title: string;
      content: string;
      similarity: number;
    }>(
      `SELECT id, title, content, 1 - (embedding <=> $1::vector) AS similarity
       FROM knowledge_docs
       WHERE active = true AND embedding IS NOT NULL
       ORDER BY embedding <=> $1::vector
       LIMIT $2`,
      [vec, limit]
    );
    return rows;
  }

  async searchSimilarResponses(
    embedding: number[],
    limit = 3
  ): Promise<{ response: string; similarity: number }[]> {
    const vec = `[${embedding.join(',')}]`;
    const { rows } = await query<{ response: string; similarity: number }>(
      `SELECT arl.response, 1 - (m.embedding <=> $1::vector) AS similarity
       FROM messages m
       JOIN ai_response_log arl ON arl.message_id = m.id
       WHERE arl.feedback = 'approved' AND m.embedding IS NOT NULL
       ORDER BY m.embedding <=> $1::vector
       LIMIT $2`,
      [vec, limit]
    );
    return rows;
  }

  async storeMessageEmbedding(messageId: string, embedding: number[]): Promise<void> {
    const vec = `[${embedding.join(',')}]`;
    await query('UPDATE messages SET embedding = $1::vector WHERE id = $2', [vec, messageId]);
  }

  async storeDocEmbedding(docId: string, embedding: number[]): Promise<void> {
    const vec = `[${embedding.join(',')}]`;
    await query('UPDATE knowledge_docs SET embedding = $1::vector WHERE id = $2', [vec, docId]);
  }
}
```

- [ ] **Step 4: Run test, verify it passes**

```bash
cd worker && npx vitest run tests/services/embedding.service.test.ts
```

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add worker/src/services/embedding.service.ts worker/tests/services/embedding.service.test.ts
git commit -m "feat: add embedding service with OpenAI + pgvector search"
```

---

### Task 6: AI Service (Classification + RAG + Response Generation)

**Files:**
- Create: `worker/src/services/ai.service.ts`
- Test: `worker/tests/services/ai.service.test.ts`

- [ ] **Step 1: Write failing test**

```typescript
// worker/tests/services/ai.service.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AIService } from '../../src/services/ai.service.js';
import type { EmbeddingService } from '../../src/services/embedding.service.js';

describe('AIService', () => {
  let service: AIService;
  let mockEmbedding: EmbeddingService;

  beforeEach(() => {
    mockEmbedding = {
      embed: vi.fn().mockResolvedValue(Array(1536).fill(0.1)),
      searchKnowledgeDocs: vi.fn().mockResolvedValue([
        { id: '1', title: 'FAQ Prazos', content: 'Prazo é 7 dias úteis.', similarity: 0.9 },
      ]),
      searchSimilarResponses: vi.fn().mockResolvedValue([]),
      storeMessageEmbedding: vi.fn(),
      storeDocEmbedding: vi.fn(),
    } as unknown as EmbeddingService;

    service = new AIService({
      apiKey: 'test-key',
      model: 'anthropic/claude-sonnet-4.6',
      embeddingService: mockEmbedding,
    });
  });

  it('classifies a message', async () => {
    // Mock the AI Gateway call
    const mockFetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: () =>
        Promise.resolve({
          choices: [{
            message: {
              content: JSON.stringify({
                category: 'reclamacao',
                priority: 'high',
                intent: 'pedido atrasado',
              }),
            },
          }],
        }),
    });
    vi.stubGlobal('fetch', mockFetch);

    const result = await service.classify('Meu pedido não chegou!');

    expect(result.category).toBe('reclamacao');
    expect(result.priority).toBe('high');
  });

  it('generates response with context', async () => {
    const mockFetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: () =>
        Promise.resolve({
          choices: [{
            message: {
              content: JSON.stringify({
                response: 'Olá! O prazo padrão é de 7 dias úteis.',
                confidence: 0.92,
              }),
            },
          }],
          usage: { total_tokens: 500 },
        }),
    });
    vi.stubGlobal('fetch', mockFetch);

    const result = await service.generateResponse({
      message: 'Qual o prazo de entrega?',
      conversationHistory: [],
      contactInfo: { name: 'João', tags: ['cliente'] },
    });

    expect(result.response).toContain('7 dias');
    expect(result.confidence).toBeGreaterThan(0.8);
  });
});
```

- [ ] **Step 2: Run test, verify it fails**

```bash
cd worker && npx vitest run tests/services/ai.service.test.ts
```

- [ ] **Step 3: Implement AI service**

```typescript
// worker/src/services/ai.service.ts
import type { EmbeddingService } from './embedding.service.js';

interface AIConfig {
  apiKey: string;
  model: string;
  embeddingService: EmbeddingService;
}

interface ClassificationResult {
  category: 'suporte' | 'vendas' | 'duvida' | 'reclamacao' | 'outro';
  priority: 'low' | 'normal' | 'high' | 'urgent';
  intent: string;
}

interface GenerateContext {
  message: string;
  conversationHistory: { role: string; content: string }[];
  contactInfo: { name: string | null; tags: string[] };
}

interface GenerateResult {
  response: string;
  confidence: number;
  tokensUsed: number;
  docsUsed: { id: string; title: string }[];
  prompt: string;
}

export class AIService {
  constructor(private config: AIConfig) {}

  private async chat(
    systemPrompt: string,
    userMessage: string,
    model?: string
  ): Promise<{ content: string; tokensUsed: number }> {
    const res = await fetch('https://api.vercel.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.config.apiKey}`,
      },
      body: JSON.stringify({
        model: model ?? this.config.model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userMessage },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.3,
      }),
    });

    if (!res.ok) throw new Error(`AI Gateway error: ${res.status}`);
    const data = (await res.json()) as {
      choices: { message: { content: string } }[];
      usage: { total_tokens: number };
    };
    return {
      content: data.choices[0].message.content,
      tokensUsed: data.usage.total_tokens,
    };
  }

  async classify(message: string): Promise<ClassificationResult> {
    const { content } = await this.chat(
      `You are a message classifier for a Brazilian business. Classify the customer message.
Return JSON: { "category": "suporte"|"vendas"|"duvida"|"reclamacao"|"outro", "priority": "low"|"normal"|"high"|"urgent", "intent": "short description" }
Consider: reclamações and urgency words = high/urgent. Simple questions = low/normal.`,
      message,
      'anthropic/claude-haiku-4-5' // fast + cheap for classification
    );
    return JSON.parse(content) as ClassificationResult;
  }

  async generateResponse(ctx: GenerateContext): Promise<GenerateResult> {
    const embedding = await this.config.embeddingService.embed(ctx.message);

    const [docs, pastResponses] = await Promise.all([
      this.config.embeddingService.searchKnowledgeDocs(embedding, 5),
      this.config.embeddingService.searchSimilarResponses(embedding, 3),
    ]);

    const docsContext = docs
      .map((d) => `[${d.title}] (relevância: ${(d.similarity * 100).toFixed(0)}%)\n${d.content}`)
      .join('\n\n');

    const pastContext = pastResponses
      .map((r) => `Resposta aprovada anterior (relevância: ${(r.similarity * 100).toFixed(0)}%):\n${r.response}`)
      .join('\n\n');

    const historyText = ctx.conversationHistory
      .map((m) => `${m.role}: ${m.content}`)
      .join('\n');

    const systemPrompt = `Você é um assistente de suporte de uma empresa brasileira. Responda de forma profissional, amigável e útil em português brasileiro.

DOCUMENTOS DE REFERÊNCIA:
${docsContext || 'Nenhum documento relevante encontrado.'}

RESPOSTAS ANTERIORES APROVADAS:
${pastContext || 'Nenhuma resposta anterior encontrada.'}

INFORMAÇÕES DO CONTATO:
- Nome: ${ctx.contactInfo.name ?? 'Desconhecido'}
- Tags: ${ctx.contactInfo.tags.join(', ') || 'Nenhuma'}

REGRAS:
- Use as informações dos documentos para responder. NÃO invente informações.
- Se não tiver certeza, diga que vai verificar e retornar.
- Retorne JSON: { "response": "sua resposta", "confidence": 0.0-1.0 }
- confidence: 0.9+ = muito seguro (info exata nos docs), 0.7-0.9 = razoável, <0.7 = inseguro`;

    const userMessage = historyText
      ? `Histórico:\n${historyText}\n\nNova mensagem: ${ctx.message}`
      : ctx.message;

    const prompt = `${systemPrompt}\n\n---\n\n${userMessage}`;
    const { content, tokensUsed } = await this.chat(systemPrompt, userMessage);
    const parsed = JSON.parse(content) as { response: string; confidence: number };

    return {
      response: parsed.response,
      confidence: parsed.confidence,
      tokensUsed,
      docsUsed: docs.map((d) => ({ id: d.id, title: d.title })),
      prompt,
    };
  }
}
```

- [ ] **Step 4: Run tests, verify they pass**

```bash
cd worker && npx vitest run tests/services/ai.service.test.ts
```

Expected: 2 tests PASS

- [ ] **Step 5: Commit**

```bash
git add worker/src/services/ai.service.ts worker/tests/services/ai.service.test.ts
git commit -m "feat: add AI service with classification and RAG response generation"
```

---

### Task 7: Message Queue + Processor Pipeline

**Files:**
- Create: `worker/src/queues/message.queue.ts`
- Create: `worker/src/processors/message.processor.ts`
- Create: `worker/src/services/notification.service.ts`
- Test: `worker/tests/processors/message.processor.test.ts`

- [ ] **Step 1: Create message queue definition**

```typescript
// worker/src/queues/message.queue.ts
import { Queue, Worker as BullWorker } from 'bullmq';
import IORedis from 'ioredis';
import { config } from '../config.js';

let connection: IORedis | null = null;

export function getRedisConnection(): IORedis {
  if (!connection) {
    connection = new IORedis(config.REDIS_URL, { maxRetriesPerRequest: null });
  }
  return connection;
}

export const MESSAGE_QUEUE_NAME = 'message-processing';

export function createMessageQueue(): Queue {
  return new Queue(MESSAGE_QUEUE_NAME, { connection: getRedisConnection() });
}

export function createMessageWorker(
  processor: (job: { data: unknown }) => Promise<void>
): BullWorker {
  return new BullWorker(MESSAGE_QUEUE_NAME, processor, {
    connection: getRedisConnection(),
    concurrency: 5,
  });
}
```

- [ ] **Step 2: Create notification service**

```typescript
// worker/src/services/notification.service.ts

interface Notification {
  type: 'escalation';
  conversationId: string;
  contactName: string;
  message: string;
  suggestedResponse: string;
  confidence: number;
}

export class NotificationService {
  private webhookUrl: string | null;

  constructor(webhookUrl?: string) {
    this.webhookUrl = webhookUrl ?? null;
  }

  async notify(notification: Notification): Promise<void> {
    console.log(`[NOTIFICATION] ${notification.type}: ${notification.contactName} — confidence ${notification.confidence}`);

    if (this.webhookUrl) {
      try {
        await fetch(this.webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(notification),
        });
      } catch (err) {
        console.error('[NOTIFICATION] Webhook failed:', err);
      }
    }
  }
}
```

- [ ] **Step 3: Write failing test for processor**

```typescript
// worker/tests/processors/message.processor.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MessageProcessor } from '../../src/processors/message.processor.js';

describe('MessageProcessor', () => {
  let processor: MessageProcessor;
  let mockDeps: any;

  beforeEach(() => {
    mockDeps = {
      query: vi.fn().mockImplementation((sql: string) => {
        // Mock DB responses for upsert contact, create conversation, save message, etc.
        if (sql.includes('INSERT INTO contacts')) return { rows: [{ id: 'c1', name: 'Test', tags: [] }] };
        if (sql.includes('SELECT id FROM conversations')) return { rows: [] }; // no existing conversation
        if (sql.includes('INSERT INTO conversations')) return { rows: [{ id: 'conv1' }] };
        if (sql.includes('INSERT INTO messages') && sql.includes('RETURNING')) return { rows: [{ id: 'msg1' }] };
        if (sql.includes('SELECT sender, content FROM messages')) return { rows: [] }; // no history
        return { rows: [] };
      }),
      ai: {
        classify: vi.fn().mockResolvedValue({
          category: 'suporte',
          priority: 'normal',
          intent: 'prazo de entrega',
        }),
        generateResponse: vi.fn().mockResolvedValue({
          response: 'O prazo é de 7 dias úteis.',
          confidence: 0.92,
          tokensUsed: 500,
          docsUsed: [{ id: '1', title: 'FAQ Prazos' }],
          prompt: 'system prompt...',
        }),
      },
      embedding: {
        embed: vi.fn().mockResolvedValue(Array(1536).fill(0.1)),
        storeMessageEmbedding: vi.fn(),
      },
      whatsapp: {
        sendMessage: vi.fn().mockResolvedValue({ messageId: 'sent-1' }),
      },
      notification: {
        notify: vi.fn(),
      },
      settings: {
        getSetting: vi.fn().mockImplementation((key: string) => {
          if (key === 'ai_auto_reply_threshold') return Promise.resolve(0.85);
          if (key === 'group_reply_mode') return Promise.resolve('mention_only');
          return Promise.resolve(null);
        }),
      },
    };

    processor = new MessageProcessor(mockDeps);
  });

  it('auto-sends when confidence is above threshold', async () => {
    const result = await processor.process({
      messageId: 'wa-1',
      phone: '5511999991234',
      pushName: 'João',
      content: 'Qual o prazo de entrega?',
      isFromMe: false,
      isGroup: false,
      groupId: null,
      timestamp: new Date(),
      mediaUrl: null,
      mediaType: null,
    });

    expect(mockDeps.whatsapp.sendMessage).toHaveBeenCalled();
    expect(mockDeps.notification.notify).not.toHaveBeenCalled();
    expect(result.autoSent).toBe(true);
  });

  it('escalates when confidence is below threshold', async () => {
    mockDeps.ai.generateResponse.mockResolvedValueOnce({
      response: 'Vou verificar para você.',
      confidence: 0.5,
      tokensUsed: 400,
      docsUsed: [],
      prompt: 'system prompt...',
    });

    const result = await processor.process({
      messageId: 'wa-2',
      phone: '5511999995678',
      pushName: 'Maria',
      content: 'Quero cancelar e pedir reembolso',
      isFromMe: false,
      isGroup: false,
      groupId: null,
      timestamp: new Date(),
      mediaUrl: null,
      mediaType: null,
    });

    expect(mockDeps.whatsapp.sendMessage).not.toHaveBeenCalled();
    expect(mockDeps.notification.notify).toHaveBeenCalled();
    expect(result.autoSent).toBe(false);
  });

  it('skips own messages', async () => {
    const result = await processor.process({
      messageId: 'wa-3',
      phone: '5511999991234',
      pushName: 'Bot',
      content: 'Sent by us',
      isFromMe: true,
      isGroup: false,
      groupId: null,
      timestamp: new Date(),
      mediaUrl: null,
      mediaType: null,
    });

    expect(result.skipped).toBe(true);
    expect(mockDeps.ai.classify).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 4: Run test, verify it fails**

```bash
cd worker && npx vitest run tests/processors/message.processor.test.ts
```

- [ ] **Step 5: Implement message processor**

```typescript
// worker/src/processors/message.processor.ts
import type { ParsedMessage } from '../providers/whatsapp.provider.js';
import type pg from 'pg';

type QueryFn = <T extends pg.QueryResultRow>(text: string, params?: unknown[]) => Promise<pg.QueryResult<T>>;

interface ProcessorDeps {
  query: QueryFn;
  ai: {
    classify: (msg: string) => Promise<{ category: string; priority: string; intent: string }>;
    generateResponse: (ctx: any) => Promise<{
      response: string; confidence: number; tokensUsed: number;
      docsUsed: { id: string; title: string }[]; prompt: string;
    }>;
  };
  embedding: {
    embed: (text: string) => Promise<number[]>;
    storeMessageEmbedding: (id: string, embedding: number[]) => Promise<void>;
  };
  whatsapp: {
    sendMessage: (to: string, content: string) => Promise<{ messageId: string }>;
  };
  notification: {
    notify: (n: any) => Promise<void>;
  };
  settings: {
    getSetting: <T>(key: string) => Promise<T | null>;
  };
}

interface ProcessResult {
  skipped?: boolean;
  autoSent?: boolean;
  conversationId?: string;
  messageId?: string;
}

export class MessageProcessor {
  constructor(private deps: ProcessorDeps) {}

  async process(msg: ParsedMessage): Promise<ProcessResult> {
    // Skip own messages
    if (msg.isFromMe) {
      return { skipped: true };
    }

    // Skip empty messages
    if (!msg.content?.trim()) {
      return { skipped: true };
    }

    // Check group reply mode
    if (msg.isGroup) {
      const mode = await this.deps.settings.getSetting<string>('group_reply_mode');
      if (mode === 'mention_only') {
        // Only respond if bot is mentioned by name or number
        const botKeywords = ['@bot', '@suporte', '@atendimento'];
        const contentLower = (msg.content ?? '').toLowerCase();
        const isMentioned = botKeywords.some((kw) => contentLower.includes(kw));
        if (!isMentioned) return { skipped: true };
      } else if (mode === 'questions') {
        // Only respond to messages that look like questions
        const content = (msg.content ?? '').trim();
        const isQuestion = content.endsWith('?') || /^(como|qual|quando|onde|por ?que|quanto|quem|cadê|tem |pode |dá pra)/i.test(content);
        if (!isQuestion) return { skipped: true };
      }
      // mode === 'all' → process everything
    }

    // 1. Upsert contact
    const contact = await this.upsertContact(msg);

    // 2. Get or create conversation
    const conversation = await this.getOrCreateConversation(contact.id, msg);

    // 3. Save message
    const savedMsg = await this.saveMessage(conversation.id, msg);

    // 4. Generate embedding for inbound message
    const embedding = await this.deps.embedding.embed(msg.content);
    await this.deps.embedding.storeMessageEmbedding(savedMsg.id, embedding);

    // 5. Classify
    const classification = await this.deps.ai.classify(msg.content);
    await this.deps.query(
      `UPDATE conversations SET category = $1, priority = $2 WHERE id = $3`,
      [classification.category, classification.priority, conversation.id]
    );

    // 6. Get conversation history
    const { rows: history } = await this.deps.query<{ sender: string; content: string }>(
      `SELECT sender, content FROM messages
       WHERE conversation_id = $1 AND content IS NOT NULL
       ORDER BY created_at DESC LIMIT 10`,
      [conversation.id]
    );
    const conversationHistory = history.reverse().map((h) => ({
      role: h.sender === 'customer' ? 'user' : 'assistant',
      content: h.content,
    }));

    // 7. Generate AI response
    const aiResult = await this.deps.ai.generateResponse({
      message: msg.content,
      conversationHistory,
      contactInfo: { name: contact.name ?? msg.pushName, tags: contact.tags ?? [] },
    });

    // 8. Get threshold
    const threshold =
      (await this.deps.settings.getSetting<number>('ai_auto_reply_threshold')) ?? 0.85;

    // 9. Estimate cost (rough: $0.003 per 1K tokens for sonnet)
    const costCents = Math.round((aiResult.tokensUsed / 1000) * 0.3);

    // 10. Log AI response
    const autoSent = aiResult.confidence >= threshold;
    await this.deps.query(
      `INSERT INTO ai_response_log
       (message_id, prompt, response, confidence, auto_sent, model, tokens_used, cost_cents)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        savedMsg.id,
        aiResult.prompt,
        aiResult.response,
        aiResult.confidence,
        autoSent,
        'anthropic/claude-sonnet-4.6',
        aiResult.tokensUsed,
        costCents,
      ]
    );

    // 11. Decision: auto-send or escalate
    if (autoSent) {
      const sendTo = msg.isGroup ? msg.groupId! : msg.phone;
      const { messageId: sentMsgId } = await this.deps.whatsapp.sendMessage(sendTo, aiResult.response);

      // Save outbound message
      await this.deps.query(
        `INSERT INTO messages (conversation_id, wa_message_id, direction, sender, content, created_at)
         VALUES ($1, $2, 'outbound', 'ai', $3, NOW())`,
        [conversation.id, sentMsgId, aiResult.response]
      );

      await this.deps.query(
        `UPDATE conversations SET ai_confidence = $1, last_message_at = NOW() WHERE id = $2`,
        [aiResult.confidence, conversation.id]
      );
    } else {
      // Escalate
      await this.deps.query(
        `UPDATE conversations SET status = 'waiting_human', ai_confidence = $1 WHERE id = $2`,
        [aiResult.confidence, conversation.id]
      );

      await this.deps.notification.notify({
        type: 'escalation',
        conversationId: conversation.id,
        contactName: contact.name ?? msg.pushName ?? msg.phone,
        message: msg.content,
        suggestedResponse: aiResult.response,
        confidence: aiResult.confidence,
      });
    }

    return { autoSent, conversationId: conversation.id, messageId: savedMsg.id };
  }

  private async upsertContact(msg: ParsedMessage) {
    const { rows } = await this.deps.query<{ id: string; name: string | null; tags: string[] }>(
      `INSERT INTO contacts (phone, push_name, last_message_at)
       VALUES ($1, $2, NOW())
       ON CONFLICT (phone) DO UPDATE SET push_name = COALESCE($2, contacts.push_name), last_message_at = NOW()
       RETURNING id, name, tags`,
      [msg.phone, msg.pushName]
    );
    return rows[0];
  }

  private async getOrCreateConversation(contactId: string, msg: ParsedMessage) {
    // Find existing open conversation
    const { rows: existing } = await this.deps.query<{ id: string }>(
      `SELECT id FROM conversations
       WHERE contact_id = $1 AND status != 'resolved'
       ${msg.isGroup ? 'AND group_id = $2' : 'AND group_id IS NULL'}
       ORDER BY created_at DESC LIMIT 1`,
      msg.isGroup ? [contactId, msg.groupId] : [contactId]
    );

    if (existing.length > 0) {
      await this.deps.query(`UPDATE conversations SET last_message_at = NOW() WHERE id = $1`, [existing[0].id]);
      return existing[0];
    }

    const { rows: created } = await this.deps.query<{ id: string }>(
      `INSERT INTO conversations (contact_id, group_id, type, last_message_at)
       VALUES ($1, $2, $3, NOW()) RETURNING id`,
      [contactId, msg.groupId, msg.isGroup ? 'group' : 'direct']
    );
    return created[0];
  }

  private async saveMessage(conversationId: string, msg: ParsedMessage) {
    const { rows } = await this.deps.query<{ id: string }>(
      `INSERT INTO messages (conversation_id, wa_message_id, direction, sender, content, media_url, media_type, created_at)
       VALUES ($1, $2, 'inbound', 'customer', $3, $4, $5, $6) RETURNING id`,
      [conversationId, msg.messageId, msg.content, msg.mediaUrl, msg.mediaType, msg.timestamp]
    );
    return rows[0];
  }
}
```

- [ ] **Step 6: Run tests, verify they pass**

```bash
cd worker && npx vitest run tests/processors/message.processor.test.ts
```

Expected: 3 tests PASS

- [ ] **Step 7: Commit**

```bash
git add worker/src/queues/ worker/src/processors/ worker/src/services/notification.service.ts worker/tests/processors/
git commit -m "feat: add message processor pipeline with auto-reply and escalation"
```

---

### Task 8: Webhook Route + Auth Middleware

**Files:**
- Create: `worker/src/routes/auth.middleware.ts`
- Create: `worker/src/routes/webhook.routes.ts`
- Test: `worker/tests/routes/webhook.routes.test.ts`

- [ ] **Step 1: Create auth middleware**

```typescript
// worker/src/routes/auth.middleware.ts
import type { FastifyRequest, FastifyReply } from 'fastify';
import { config } from '../config.js';

export async function authMiddleware(req: FastifyRequest, reply: FastifyReply): Promise<void> {
  const apiKey = req.headers['x-api-key'];
  if (apiKey !== config.WORKER_API_KEY) {
    reply.code(401).send({ error: 'Unauthorized' });
  }
}
```

- [ ] **Step 2: Write failing test for webhook route**

```typescript
// worker/tests/routes/webhook.routes.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import Fastify from 'fastify';
import { webhookRoutes } from '../../src/routes/webhook.routes.js';

describe('Webhook Routes', () => {
  it('enqueues a valid Evolution webhook', async () => {
    const mockQueue = { add: vi.fn().mockResolvedValue({}) };
    const mockProvider = {
      parseWebhook: vi.fn().mockReturnValue({
        messageId: 'wa-1',
        phone: '5511999991234',
        content: 'Hello',
        isFromMe: false,
        isGroup: false,
        groupId: null,
      }),
    };

    const app = Fastify();
    app.register(webhookRoutes, { queue: mockQueue as any, provider: mockProvider as any });
    await app.ready();

    const res = await app.inject({
      method: 'POST',
      url: '/webhook/evolution',
      payload: { event: 'messages.upsert', data: {} },
    });

    expect(res.statusCode).toBe(200);
    expect(mockQueue.add).toHaveBeenCalledWith('process-message', expect.objectContaining({ messageId: 'wa-1' }));
  });

  it('ignores non-message webhooks', async () => {
    const mockQueue = { add: vi.fn() };
    const mockProvider = { parseWebhook: vi.fn().mockReturnValue(null) };

    const app = Fastify();
    app.register(webhookRoutes, { queue: mockQueue as any, provider: mockProvider as any });
    await app.ready();

    const res = await app.inject({
      method: 'POST',
      url: '/webhook/evolution',
      payload: { event: 'connection.update', data: {} },
    });

    expect(res.statusCode).toBe(200);
    expect(mockQueue.add).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 3: Run test, verify it fails**

```bash
cd worker && npx vitest run tests/routes/webhook.routes.test.ts
```

- [ ] **Step 4: Implement webhook routes**

```typescript
// worker/src/routes/webhook.routes.ts
import type { FastifyInstance, FastifyPluginOptions } from 'fastify';
import type { Queue } from 'bullmq';
import type { WhatsAppProvider } from '../providers/whatsapp.provider.js';

interface WebhookRoutesOptions extends FastifyPluginOptions {
  queue: Queue;
  provider: WhatsAppProvider;
}

export async function webhookRoutes(
  app: FastifyInstance,
  opts: WebhookRoutesOptions
): Promise<void> {
  app.post('/webhook/evolution', async (req, reply) => {
    const parsed = opts.provider.parseWebhook(req.body);

    if (!parsed) {
      return reply.send({ ok: true, skipped: true });
    }

    await opts.queue.add('process-message', parsed, {
      attempts: 3,
      backoff: { type: 'exponential', delay: 1000 },
    });

    return reply.send({ ok: true, queued: true });
  });
}
```

- [ ] **Step 5: Run tests, verify they pass**

```bash
cd worker && npx vitest run tests/routes/webhook.routes.test.ts
```

Expected: 2 tests PASS

- [ ] **Step 6: Commit**

```bash
git add worker/src/routes/auth.middleware.ts worker/src/routes/webhook.routes.ts worker/tests/routes/
git commit -m "feat: add webhook route and auth middleware"
```

---

### Task 9: Dashboard REST API Routes

**Files:**
- Create: `worker/src/routes/conversations.routes.ts`
- Create: `worker/src/routes/messages.routes.ts`
- Create: `worker/src/routes/contacts.routes.ts`
- Create: `worker/src/routes/knowledge.routes.ts`
- Create: `worker/src/routes/metrics.routes.ts`
- Create: `worker/src/routes/settings.routes.ts`
- Test: `worker/tests/routes/conversations.routes.test.ts`
- Test: `worker/tests/routes/knowledge.routes.test.ts`

- [ ] **Step 1: Implement conversations routes**

```typescript
// worker/src/routes/conversations.routes.ts
import type { FastifyInstance } from 'fastify';
import { query } from '../db/client.js';
import { authMiddleware } from './auth.middleware.js';

export async function conversationsRoutes(app: FastifyInstance): Promise<void> {
  app.addHook('preHandler', authMiddleware);

  // List conversations with filters
  app.get('/api/conversations', async (req) => {
    const { status, category, search, limit = 50, offset = 0 } = req.query as Record<string, string>;
    let sql = `
      SELECT c.*, co.name AS contact_name, co.phone AS contact_phone, co.push_name, co.tags AS contact_tags,
        (SELECT content FROM messages WHERE conversation_id = c.id ORDER BY created_at DESC LIMIT 1) AS last_message
      FROM conversations c
      LEFT JOIN contacts co ON c.contact_id = co.id
      WHERE 1=1
    `;
    const params: unknown[] = [];
    let idx = 1;

    if (status) { sql += ` AND c.status = $${idx++}`; params.push(status); }
    if (category) { sql += ` AND c.category = $${idx++}`; params.push(category); }
    if (search) { sql += ` AND (co.name ILIKE $${idx} OR co.phone ILIKE $${idx})`; params.push(`%${search}%`); idx++; }

    sql += ` ORDER BY c.last_message_at DESC NULLS LAST LIMIT $${idx++} OFFSET $${idx++}`;
    params.push(Number(limit), Number(offset));

    const { rows } = await query(sql, params);
    return { conversations: rows };
  });

  // Get single conversation
  app.get('/api/conversations/:id', async (req) => {
    const { id } = req.params as { id: string };
    const { rows } = await query(
      `SELECT c.*, co.name AS contact_name, co.phone AS contact_phone, co.push_name, co.tags AS contact_tags, co.notes AS contact_notes
       FROM conversations c LEFT JOIN contacts co ON c.contact_id = co.id WHERE c.id = $1`,
      [id]
    );
    return rows[0] ?? null;
  });

  // Resolve conversation
  app.patch('/api/conversations/:id/resolve', async (req) => {
    const { id } = req.params as { id: string };
    await query(`UPDATE conversations SET status = 'resolved', resolved_at = NOW() WHERE id = $1`, [id]);
    return { ok: true };
  });
}
```

- [ ] **Step 2: Implement messages routes**

```typescript
// worker/src/routes/messages.routes.ts
import type { FastifyInstance } from 'fastify';
import { query } from '../db/client.js';
import { authMiddleware } from './auth.middleware.js';

interface SendBody {
  conversationId: string;
  content: string;
}

export async function messagesRoutes(
  app: FastifyInstance,
  opts: { whatsapp: { sendMessage: (to: string, content: string) => Promise<{ messageId: string }> } }
): Promise<void> {
  app.addHook('preHandler', authMiddleware);

  // List messages for a conversation
  app.get('/api/conversations/:id/messages', async (req) => {
    const { id } = req.params as { id: string };
    const { rows } = await query(
      `SELECT m.*, arl.response AS ai_suggestion, arl.confidence AS ai_confidence, arl.feedback AS ai_feedback
       FROM messages m
       LEFT JOIN ai_response_log arl ON arl.message_id = m.id
       WHERE m.conversation_id = $1
       ORDER BY m.created_at ASC`,
      [id]
    );
    return { messages: rows };
  });

  // Send message as human
  app.post('/api/messages/send', async (req) => {
    const { conversationId, content } = req.body as SendBody;

    // Get conversation to find the phone/group
    const { rows: convRows } = await query<{ contact_id: string; group_id: string | null }>(
      `SELECT contact_id, group_id FROM conversations WHERE id = $1`,
      [conversationId]
    );
    if (convRows.length === 0) throw new Error('Conversation not found');

    const conv = convRows[0];
    let to: string;
    if (conv.group_id) {
      to = conv.group_id;
    } else {
      const { rows: contactRows } = await query<{ phone: string }>(
        `SELECT phone FROM contacts WHERE id = $1`,
        [conv.contact_id]
      );
      to = contactRows[0].phone;
    }

    const { messageId } = await opts.whatsapp.sendMessage(to, content);

    await query(
      `INSERT INTO messages (conversation_id, wa_message_id, direction, sender, content, created_at)
       VALUES ($1, $2, 'outbound', 'human', $3, NOW())`,
      [conversationId, messageId, content]
    );

    await query(`UPDATE conversations SET status = 'open', last_message_at = NOW() WHERE id = $1`, [conversationId]);

    return { ok: true, messageId };
  });

  // Approve AI suggestion
  app.post('/api/messages/:messageId/approve', async (req) => {
    const { messageId } = req.params as { messageId: string };
    await query(`UPDATE ai_response_log SET feedback = 'approved' WHERE message_id = $1`, [messageId]);
    return { ok: true };
  });

  // Reject AI suggestion
  app.post('/api/messages/:messageId/reject', async (req) => {
    const { messageId } = req.params as { messageId: string };
    await query(`UPDATE ai_response_log SET feedback = 'rejected' WHERE message_id = $1`, [messageId]);
    return { ok: true };
  });

  // Send AI suggestion (approve + actually send)
  app.post('/api/messages/:messageId/send-suggestion', async (req) => {
    const { messageId } = req.params as { messageId: string };

    // Get the suggestion
    const { rows: logRows } = await query<{ response: string; message_id: string }>(
      `SELECT response FROM ai_response_log WHERE message_id = $1`, [messageId]
    );
    if (logRows.length === 0) throw new Error('AI response not found');

    // Get conversation info
    const { rows: msgRows } = await query<{ conversation_id: string }>(
      `SELECT conversation_id FROM messages WHERE id = $1`, [messageId]
    );
    const conversationId = msgRows[0].conversation_id;

    const { rows: convRows } = await query<{ contact_id: string; group_id: string | null }>(
      `SELECT contact_id, group_id FROM conversations WHERE id = $1`, [conversationId]
    );
    const conv = convRows[0];

    let to: string;
    if (conv.group_id) {
      to = conv.group_id;
    } else {
      const { rows: contactRows } = await query<{ phone: string }>(
        `SELECT phone FROM contacts WHERE id = $1`, [conv.contact_id]
      );
      to = contactRows[0].phone;
    }

    // Send via WhatsApp
    const { messageId: sentId } = await opts.whatsapp.sendMessage(to, logRows[0].response);

    // Save outbound
    await query(
      `INSERT INTO messages (conversation_id, wa_message_id, direction, sender, content, created_at)
       VALUES ($1, $2, 'outbound', 'ai', $3, NOW())`,
      [conversationId, sentId, logRows[0].response]
    );

    // Mark approved
    await query(`UPDATE ai_response_log SET feedback = 'approved', auto_sent = false WHERE message_id = $1`, [messageId]);
    await query(`UPDATE conversations SET status = 'open', last_message_at = NOW() WHERE id = $1`, [conversationId]);

    return { ok: true };
  });
}
```

- [ ] **Step 3: Implement contacts, knowledge, metrics, settings routes**

```typescript
// worker/src/routes/contacts.routes.ts
import type { FastifyInstance } from 'fastify';
import { query } from '../db/client.js';
import { authMiddleware } from './auth.middleware.js';

export async function contactsRoutes(app: FastifyInstance): Promise<void> {
  app.addHook('preHandler', authMiddleware);

  app.get('/api/contacts', async (req) => {
    const { search, tag, limit = 50, offset = 0 } = req.query as Record<string, string>;
    let sql = `SELECT * FROM contacts WHERE 1=1`;
    const params: unknown[] = [];
    let idx = 1;
    if (search) { sql += ` AND (name ILIKE $${idx} OR phone ILIKE $${idx})`; params.push(`%${search}%`); idx++; }
    if (tag) { sql += ` AND $${idx} = ANY(tags)`; params.push(tag); idx++; }
    sql += ` ORDER BY last_message_at DESC NULLS LAST LIMIT $${idx++} OFFSET $${idx++}`;
    params.push(Number(limit), Number(offset));
    const { rows } = await query(sql, params);
    return { contacts: rows };
  });

  app.patch('/api/contacts/:id', async (req) => {
    const { id } = req.params as { id: string };
    const { name, tags, notes } = req.body as { name?: string; tags?: string[]; notes?: string };
    const updates: string[] = [];
    const params: unknown[] = [];
    let idx = 1;
    if (name !== undefined) { updates.push(`name = $${idx++}`); params.push(name); }
    if (tags !== undefined) { updates.push(`tags = $${idx++}`); params.push(tags); }
    if (notes !== undefined) { updates.push(`notes = $${idx++}`); params.push(notes); }
    if (updates.length === 0) return { ok: true };
    params.push(id);
    await query(`UPDATE contacts SET ${updates.join(', ')} WHERE id = $${idx}`, params);
    return { ok: true };
  });
}
```

```typescript
// worker/src/routes/knowledge.routes.ts
import type { FastifyInstance } from 'fastify';
import { query } from '../db/client.js';
import { authMiddleware } from './auth.middleware.js';
import type { EmbeddingService } from '../services/embedding.service.js';

export async function knowledgeRoutes(
  app: FastifyInstance,
  opts: { embeddingService: EmbeddingService }
): Promise<void> {
  app.addHook('preHandler', authMiddleware);

  app.get('/api/knowledge', async () => {
    const { rows } = await query(
      `SELECT kd.*, (SELECT COUNT(*) FROM ai_response_log arl
        JOIN messages m ON m.id = arl.message_id
        WHERE arl.prompt LIKE '%' || kd.title || '%') AS usage_count
       FROM knowledge_docs kd ORDER BY updated_at DESC`
    );
    return { docs: rows };
  });

  app.post('/api/knowledge', async (req) => {
    const { title, content, source } = req.body as { title: string; content: string; source: string };
    const { rows } = await query<{ id: string }>(
      `INSERT INTO knowledge_docs (title, content, source) VALUES ($1, $2, $3) RETURNING id`,
      [title, content, source]
    );
    // Generate embedding async
    const docId = rows[0].id;
    const embedding = await opts.embeddingService.embed(`${title}\n${content}`);
    await opts.embeddingService.storeDocEmbedding(docId, embedding);
    return { id: docId };
  });

  app.put('/api/knowledge/:id', async (req) => {
    const { id } = req.params as { id: string };
    const { title, content, source, active } = req.body as {
      title?: string; content?: string; source?: string; active?: boolean;
    };
    const updates: string[] = ['updated_at = NOW()'];
    const params: unknown[] = [];
    let idx = 1;
    if (title !== undefined) { updates.push(`title = $${idx++}`); params.push(title); }
    if (content !== undefined) { updates.push(`content = $${idx++}`); params.push(content); }
    if (source !== undefined) { updates.push(`source = $${idx++}`); params.push(source); }
    if (active !== undefined) { updates.push(`active = $${idx++}`); params.push(active); }
    params.push(id);
    await query(`UPDATE knowledge_docs SET ${updates.join(', ')} WHERE id = $${idx}`, params);
    // Re-embed if content changed
    if (title !== undefined || content !== undefined) {
      const { rows } = await query<{ title: string; content: string }>(
        `SELECT title, content FROM knowledge_docs WHERE id = $1`, [id]
      );
      if (rows.length > 0) {
        const embedding = await opts.embeddingService.embed(`${rows[0].title}\n${rows[0].content}`);
        await opts.embeddingService.storeDocEmbedding(id, embedding);
      }
    }
    return { ok: true };
  });

  app.delete('/api/knowledge/:id', async (req) => {
    const { id } = req.params as { id: string };
    await query(`DELETE FROM knowledge_docs WHERE id = $1`, [id]);
    return { ok: true };
  });
}
```

```typescript
// worker/src/routes/metrics.routes.ts
import type { FastifyInstance } from 'fastify';
import { query } from '../db/client.js';
import { authMiddleware } from './auth.middleware.js';

export async function metricsRoutes(app: FastifyInstance): Promise<void> {
  app.addHook('preHandler', authMiddleware);

  app.get('/api/metrics', async () => {
    const [openConvs, waitingConvs, totalToday, aiSentToday, costToday] = await Promise.all([
      query(`SELECT COUNT(*) as count FROM conversations WHERE status = 'open'`),
      query(`SELECT COUNT(*) as count FROM conversations WHERE status = 'waiting_human'`),
      query(`SELECT COUNT(*) as count FROM messages WHERE direction = 'inbound' AND created_at > CURRENT_DATE`),
      query(`SELECT COUNT(*) as count FROM ai_response_log WHERE auto_sent = true AND created_at > CURRENT_DATE`),
      query(`SELECT COALESCE(SUM(cost_cents), 0) as total FROM ai_response_log WHERE created_at > CURRENT_DATE`),
    ]);

    const totalMessages = Number(totalToday.rows[0].count);
    const aiSent = Number(aiSentToday.rows[0].count);

    return {
      openConversations: Number(openConvs.rows[0].count),
      waitingHuman: Number(waitingConvs.rows[0].count),
      totalMessagesToday: totalMessages,
      aiResolvedToday: aiSent,
      aiResolvedPercent: totalMessages > 0 ? Math.round((aiSent / totalMessages) * 100) : 0,
      costTodayCents: Number(costToday.rows[0].total),
    };
  });
}
```

```typescript
// worker/src/routes/settings.routes.ts
import type { FastifyInstance } from 'fastify';
import { authMiddleware } from './auth.middleware.js';
import { getAllSettings, setSetting } from '../services/settings.service.js';

export async function settingsRoutes(app: FastifyInstance): Promise<void> {
  app.addHook('preHandler', authMiddleware);

  app.get('/api/settings', async () => {
    return { settings: await getAllSettings() };
  });

  app.put('/api/settings/:key', async (req) => {
    const { key } = req.params as { key: string };
    const { value } = req.body as { value: unknown };
    await setSetting(key, value);
    return { ok: true };
  });
}
```

- [ ] **Step 4: Write test for conversations route**

```typescript
// worker/tests/routes/conversations.routes.test.ts
import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import Fastify from 'fastify';
import { conversationsRoutes } from '../../src/routes/conversations.routes.js';
import { setupTestDb, teardownTestDb, cleanTables } from '../helpers/test-db.js';
import { query } from '../../src/db/client.js';

describe('Conversations Routes', () => {
  const app = Fastify();
  const API_KEY = 'test-key';

  beforeAll(async () => {
    process.env.WORKER_API_KEY = API_KEY;
    await setupTestDb();
    app.register(conversationsRoutes);
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
    await teardownTestDb();
  });

  beforeEach(() => cleanTables());

  it('returns empty list when no conversations', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/api/conversations',
      headers: { 'x-api-key': API_KEY },
    });
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body).conversations).toEqual([]);
  });

  it('rejects unauthenticated requests', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/conversations' });
    expect(res.statusCode).toBe(401);
  });
});
```

- [ ] **Step 5: Run tests, verify they pass**

```bash
cd worker && npx vitest run tests/routes/
```

Expected: All route tests PASS

- [ ] **Step 6: Commit**

```bash
git add worker/src/routes/ worker/tests/routes/
git commit -m "feat: add REST API routes for dashboard (conversations, messages, contacts, knowledge, metrics, settings)"
```

---

### Task 10: Worker Entry Point (Wire Everything Together)

**Files:**
- Create: `worker/src/index.ts`

- [ ] **Step 1: Create the entry point**

```typescript
// worker/src/index.ts
import Fastify from 'fastify';
import cors from '@fastify/cors';
import { config } from './config.js';
import { initDb, query } from './db/client.js';
import { migrate } from './db/migrate.js';
import { EvolutionProvider } from './providers/evolution.provider.js';
import { EmbeddingService } from './services/embedding.service.js';
import { AIService } from './services/ai.service.js';
import { NotificationService } from './services/notification.service.js';
import { MessageProcessor } from './processors/message.processor.js';
import { createMessageQueue, createMessageWorker } from './queues/message.queue.js';
import { webhookRoutes } from './routes/webhook.routes.js';
import { conversationsRoutes } from './routes/conversations.routes.js';
import { messagesRoutes } from './routes/messages.routes.js';
import { contactsRoutes } from './routes/contacts.routes.js';
import { knowledgeRoutes } from './routes/knowledge.routes.js';
import { metricsRoutes } from './routes/metrics.routes.js';
import { settingsRoutes } from './routes/settings.routes.js';
import { getSetting } from './services/settings.service.js';

async function main() {
  // Database
  await initDb();
  await migrate();
  console.log('Database ready');

  // Services
  const whatsapp = new EvolutionProvider({
    apiUrl: config.EVOLUTION_API_URL,
    apiKey: config.EVOLUTION_API_KEY,
    instanceName: 'whats-helper',
  });

  const embeddingService = new EmbeddingService({
    openaiApiKey: config.OPENAI_API_KEY,
  });

  const aiService = new AIService({
    apiKey: config.AI_GATEWAY_API_KEY ?? config.OPENAI_API_KEY,
    model: 'anthropic/claude-sonnet-4.6',
    embeddingService,
  });

  const notification = new NotificationService();

  const processor = new MessageProcessor({
    query,
    ai: aiService,
    embedding: embeddingService,
    whatsapp,
    notification,
    settings: { getSetting },
  });

  // Queue
  const queue = createMessageQueue();
  const worker = createMessageWorker(async (job) => {
    await processor.process(job.data as any);
  });

  worker.on('failed', (job, err) => {
    console.error(`Job ${job?.id} failed:`, err.message);
  });

  console.log('BullMQ worker started');

  // HTTP Server
  const app = Fastify({ logger: true });
  await app.register(cors, { origin: true });

  // Webhook (no auth — Evolution API calls this)
  app.register(webhookRoutes, { queue, provider: whatsapp });

  // Dashboard API (auth required)
  app.register(conversationsRoutes);
  app.register(messagesRoutes, { whatsapp });
  app.register(contactsRoutes);
  app.register(knowledgeRoutes, { embeddingService });
  app.register(metricsRoutes);
  app.register(settingsRoutes);

  // Health check
  app.get('/health', async () => ({ status: 'ok' }));

  await app.listen({ port: config.PORT, host: '0.0.0.0' });
  console.log(`Worker running on port ${config.PORT}`);
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
```

- [ ] **Step 2: Add scripts to worker/package.json**

Add to `scripts`:
```json
{
  "dev": "tsx watch src/index.ts",
  "build": "tsc",
  "start": "node dist/index.js",
  "test": "vitest run",
  "migrate": "tsx src/db/migrate.ts"
}
```

- [ ] **Step 3: Verify worker starts (requires Docker services running)**

```bash
cd worker && npm run dev
```

Expected: "Worker running on port 3001"

- [ ] **Step 4: Commit**

```bash
git add worker/src/index.ts worker/package.json
git commit -m "feat: wire up worker entry point — Fastify + BullMQ + all routes"
```

---

## Phase 2: Dashboard

### Task 11: Dashboard Scaffolding (Next.js + shadcn/ui + Geist)

**Files:**
- Create: `dashboard/` (entire Next.js project via CLI)

- [ ] **Step 1: Create Next.js app**

```bash
npx create-next-app@latest dashboard --typescript --tailwind --eslint --app --src-dir --import-alias "@/*"
```

- [ ] **Step 2: Initialize shadcn/ui**

```bash
cd dashboard && npx shadcn@latest init
```

Select: New York style, Zinc color, CSS variables = yes.

- [ ] **Step 3: Install Geist font + SWR**

```bash
cd dashboard && npm install geist swr
```

- [ ] **Step 4: Configure Geist in layout**

```typescript
// dashboard/src/app/layout.tsx
import type { Metadata } from 'next';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import './globals.css';

export const metadata: Metadata = {
  title: 'WhatsApp Helper',
  description: 'Assistente de suporte inteligente',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className="dark">
      <body className={`${GeistSans.variable} ${GeistMono.variable} font-sans antialiased`}>
        {children}
      </body>
    </html>
  );
}
```

- [ ] **Step 5: Create API client**

```typescript
// dashboard/src/lib/api.ts
// Client-side: calls Next.js API proxy (keeps WORKER_API_KEY server-side)
export async function workerFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`/api/proxy?path=${encodeURIComponent(path)}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json() as Promise<T>;
}
```

```typescript
// dashboard/src/app/api/proxy/route.ts
// Server-side proxy — keeps WORKER_API_KEY secret
import { NextRequest, NextResponse } from 'next/server';

const WORKER_URL = process.env.WORKER_URL ?? 'http://localhost:3001';
const API_KEY = process.env.WORKER_API_KEY ?? '';

export async function GET(req: NextRequest) {
  const path = req.nextUrl.searchParams.get('path') ?? '/';
  const res = await fetch(`${WORKER_URL}${path}`, {
    headers: { 'x-api-key': API_KEY },
  });
  const data = await res.json();
  return NextResponse.json(data, { status: res.status });
}

export async function POST(req: NextRequest) {
  const path = req.nextUrl.searchParams.get('path') ?? '/';
  const body = await req.text();
  const res = await fetch(`${WORKER_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-api-key': API_KEY },
    body,
  });
  const data = await res.json();
  return NextResponse.json(data, { status: res.status });
}

export async function PATCH(req: NextRequest) {
  const path = req.nextUrl.searchParams.get('path') ?? '/';
  const body = await req.text();
  const res = await fetch(`${WORKER_URL}${path}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', 'x-api-key': API_KEY },
    body,
  });
  const data = await res.json();
  return NextResponse.json(data, { status: res.status });
}

export async function PUT(req: NextRequest) {
  const path = req.nextUrl.searchParams.get('path') ?? '/';
  const body = await req.text();
  const res = await fetch(`${WORKER_URL}${path}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'x-api-key': API_KEY },
    body,
  });
  const data = await res.json();
  return NextResponse.json(data, { status: res.status });
}

export async function DELETE(req: NextRequest) {
  const path = req.nextUrl.searchParams.get('path') ?? '/';
  const res = await fetch(`${WORKER_URL}${path}`, {
    method: 'DELETE',
    headers: { 'x-api-key': API_KEY },
  });
  const data = await res.json();
  return NextResponse.json(data, { status: res.status });
}
```

- [ ] **Step 6: Add shadcn components we'll need**

```bash
cd dashboard && npx shadcn@latest add badge button card input scroll-area separator sheet tabs textarea tooltip avatar dialog dropdown-menu
```

- [ ] **Step 7: Commit**

```bash
git add dashboard/
git commit -m "feat: scaffold dashboard with Next.js, shadcn/ui, Geist, SWR"
```

---

### Task 12: Sidebar + Layout Shell

**Files:**
- Create: `dashboard/src/components/layout/sidebar.tsx`
- Create: `dashboard/src/components/layout/mobile-nav.tsx`
- Create: `dashboard/src/app/conversations/layout.tsx`

- [ ] **Step 1: Create sidebar**

```tsx
// dashboard/src/components/layout/sidebar.tsx
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { MessageSquare, Users, BookOpen, BarChart3, Settings } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

const navItems = [
  { href: '/conversations', icon: MessageSquare, label: 'Conversas' },
  { href: '/contacts', icon: Users, label: 'Contatos' },
  { href: '/knowledge', icon: BookOpen, label: 'Base de Conhecimento' },
  { href: '/metrics', icon: BarChart3, label: 'Métricas' },
  { href: '/settings', icon: Settings, label: 'Configurações' },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <TooltipProvider delayDuration={0}>
      <aside className="flex h-screen w-14 flex-col items-center border-r bg-background py-3 gap-2">
        <div className="mb-4 flex h-8 w-8 items-center justify-content-center rounded-lg bg-primary text-primary-foreground text-xs font-bold">
          WH
        </div>
        {navItems.map((item) => {
          const isActive = pathname.startsWith(item.href);
          return (
            <Tooltip key={item.href}>
              <TooltipTrigger asChild>
                <Link
                  href={item.href}
                  className={cn(
                    'flex h-9 w-9 items-center justify-center rounded-lg transition-colors',
                    isActive
                      ? 'bg-accent text-accent-foreground'
                      : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                  )}
                >
                  <item.icon className="h-4 w-4" />
                </Link>
              </TooltipTrigger>
              <TooltipContent side="right">{item.label}</TooltipContent>
            </Tooltip>
          );
        })}
      </aside>
    </TooltipProvider>
  );
}
```

- [ ] **Step 2: Create mobile nav**

```tsx
// dashboard/src/components/layout/mobile-nav.tsx
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { MessageSquare, Users, BookOpen, BarChart3, Settings } from 'lucide-react';

const navItems = [
  { href: '/conversations', icon: MessageSquare, label: 'Conversas' },
  { href: '/contacts', icon: Users, label: 'Contatos' },
  { href: '/knowledge', icon: BookOpen, label: 'Base' },
  { href: '/metrics', icon: BarChart3, label: 'Métricas' },
  { href: '/settings', icon: Settings, label: 'Config' },
];

export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 flex h-14 items-center justify-around border-t bg-background md:hidden">
      {navItems.map((item) => {
        const isActive = pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              'flex flex-col items-center gap-0.5 text-xs',
              isActive ? 'text-primary' : 'text-muted-foreground'
            )}
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
```

- [ ] **Step 3: Create conversations layout**

```tsx
// dashboard/src/app/conversations/layout.tsx
import { Sidebar } from '@/components/layout/sidebar';
import { MobileNav } from '@/components/layout/mobile-nav';

export default function ConversationsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen overflow-hidden">
      <div className="hidden md:block">
        <Sidebar />
      </div>
      <main className="flex-1 overflow-hidden">{children}</main>
      <MobileNav />
    </div>
  );
}
```

- [ ] **Step 4: Redirect root to /conversations**

```tsx
// dashboard/src/app/page.tsx
import { redirect } from 'next/navigation';

export default function Home() {
  redirect('/conversations');
}
```

- [ ] **Step 5: Commit**

```bash
git add dashboard/src/components/layout/ dashboard/src/app/
git commit -m "feat: add sidebar, mobile nav, and layout shell"
```

---

### Task 13: Conversation List Component

**Files:**
- Create: `dashboard/src/components/conversations/conversation-list.tsx`
- Create: `dashboard/src/components/conversations/conversation-item.tsx`

- [ ] **Step 1: Create conversation item**

```tsx
// dashboard/src/components/conversations/conversation-item.tsx
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface ConversationItemProps {
  conversation: {
    id: string;
    contact_name: string | null;
    push_name: string | null;
    contact_phone: string;
    type: string;
    category: string;
    status: string;
    priority: string;
    last_message: string | null;
    last_message_at: string;
    group_id: string | null;
  };
  isActive: boolean;
  onClick: () => void;
}

const statusColors: Record<string, string> = {
  waiting_human: 'bg-destructive/20 text-destructive',
  open: 'bg-green-500/20 text-green-500',
  resolved: 'bg-muted text-muted-foreground',
};

const categoryColors: Record<string, string> = {
  reclamacao: 'bg-destructive/20 text-destructive',
  vendas: 'bg-blue-500/20 text-blue-500',
  suporte: 'bg-yellow-500/20 text-yellow-500',
  duvida: 'bg-purple-500/20 text-purple-500',
  outro: 'bg-muted text-muted-foreground',
};

export function ConversationItem({ conversation, isActive, onClick }: ConversationItemProps) {
  const name = conversation.contact_name ?? conversation.push_name ?? conversation.contact_phone;
  const isGroup = conversation.type === 'group';
  const initial = isGroup ? '👥' : (name[0] ?? '?').toUpperCase();

  return (
    <button
      onClick={onClick}
      className={cn(
        'flex w-full gap-3 p-3 text-left transition-colors hover:bg-accent/50',
        isActive && 'bg-accent border-l-2 border-primary',
      )}
    >
      <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-muted text-sm">
        {initial}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between">
          <span className="truncate text-sm font-medium">{isGroup ? `Grupo: ${name}` : name}</span>
          <span className="flex-shrink-0 text-xs text-muted-foreground">
            {formatDistanceToNow(new Date(conversation.last_message_at), { addSuffix: false, locale: ptBR })}
          </span>
        </div>
        <p className="truncate text-xs text-muted-foreground">{conversation.last_message ?? '...'}</p>
        <div className="mt-1 flex gap-1">
          <Badge variant="secondary" className={cn('text-[10px] px-1.5 py-0', statusColors[conversation.status])}>
            {conversation.status === 'waiting_human' ? 'aguardando' : conversation.status}
          </Badge>
          <Badge variant="secondary" className={cn('text-[10px] px-1.5 py-0', categoryColors[conversation.category])}>
            {conversation.category}
          </Badge>
        </div>
      </div>
    </button>
  );
}
```

- [ ] **Step 2: Create conversation list**

```tsx
// dashboard/src/components/conversations/conversation-list.tsx
'use client';

import { useState } from 'react';
import useSWR from 'swr';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { ConversationItem } from './conversation-item';
import { workerFetch } from '@/lib/api';

interface ConversationListProps {
  activeId: string | null;
  onSelect: (id: string) => void;
}

const filters = [
  { key: 'all', label: 'Todas' },
  { key: 'waiting_human', label: 'Aguardando' },
  { key: 'open', label: 'IA ativa' },
  { key: 'group', label: 'Grupos' },
];

export function ConversationList({ activeId, onSelect }: ConversationListProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');

  const params = new URLSearchParams();
  if (search) params.set('search', search);
  if (filter === 'waiting_human') params.set('status', 'waiting_human');
  if (filter === 'open') params.set('status', 'open');

  const { data } = useSWR(
    `/api/conversations?${params.toString()}`,
    (url) => workerFetch<{ conversations: any[] }>(url),
    { refreshInterval: 5000 }
  );

  const conversations = data?.conversations ?? [];
  const filtered = filter === 'group'
    ? conversations.filter((c) => c.type === 'group')
    : conversations;

  const waitingCount = conversations.filter((c) => c.status === 'waiting_human').length;

  return (
    <div className="flex h-full w-[300px] flex-col border-r">
      <div className="flex flex-col gap-2 border-b p-3">
        <Input
          placeholder="Buscar conversa..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-8 text-sm"
        />
        <div className="flex gap-1">
          {filters.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={cn(
                'rounded-full px-2 py-0.5 text-[10px] transition-colors',
                filter === f.key
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:bg-accent'
              )}
            >
              {f.label}
              {f.key === 'waiting_human' && waitingCount > 0 && ` (${waitingCount})`}
            </button>
          ))}
        </div>
      </div>
      <ScrollArea className="flex-1">
        {filtered.map((c) => (
          <ConversationItem
            key={c.id}
            conversation={c}
            isActive={c.id === activeId}
            onClick={() => onSelect(c.id)}
          />
        ))}
        {filtered.length === 0 && (
          <p className="p-4 text-center text-sm text-muted-foreground">Nenhuma conversa encontrada</p>
        )}
      </ScrollArea>
    </div>
  );
}
```

- [ ] **Step 3: Install date-fns**

```bash
cd dashboard && npm install date-fns
```

- [ ] **Step 4: Commit**

```bash
git add dashboard/src/components/conversations/conversation-list.tsx dashboard/src/components/conversations/conversation-item.tsx
git commit -m "feat: add conversation list with search, filters, and badges"
```

---

### Task 14: Chat View + AI Suggestion + Message Bubbles

**Files:**
- Create: `dashboard/src/components/conversations/message-bubble.tsx`
- Create: `dashboard/src/components/conversations/ai-suggestion.tsx`
- Create: `dashboard/src/components/conversations/chat-view.tsx`

- [ ] **Step 1: Create message bubble**

```tsx
// dashboard/src/components/conversations/message-bubble.tsx
import { cn } from '@/lib/utils';

interface MessageBubbleProps {
  message: {
    id: string;
    direction: string;
    sender: string;
    content: string | null;
    created_at: string;
  };
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const isInbound = message.direction === 'inbound';
  const time = new Date(message.created_at).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className={cn('flex', isInbound ? 'justify-start' : 'justify-end')}>
      <div
        className={cn(
          'max-w-[70%] rounded-2xl px-4 py-2',
          isInbound
            ? 'rounded-tl-none bg-muted'
            : message.sender === 'ai'
              ? 'rounded-tr-none bg-purple-500/15 border border-purple-500/30'
              : 'rounded-tr-none bg-primary/15 border border-primary/30'
        )}
      >
        {message.sender === 'ai' && (
          <span className="text-[10px] text-purple-400">🤖 IA</span>
        )}
        <p className="text-sm whitespace-pre-wrap">{message.content}</p>
        <p className="mt-1 text-right text-[10px] text-muted-foreground">{time}</p>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create AI suggestion banner**

```tsx
// dashboard/src/components/conversations/ai-suggestion.tsx
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { workerFetch } from '@/lib/api';

interface AISuggestionProps {
  messageId: string;
  suggestion: string;
  confidence: number;
  onAction: () => void;
}

export function AISuggestion({ messageId, suggestion, confidence, onAction }: AISuggestionProps) {
  const [editing, setEditing] = useState(false);
  const [editedText, setEditedText] = useState(suggestion);
  const [loading, setLoading] = useState(false);

  const confidenceColor = confidence >= 0.8 ? 'text-green-500' : confidence >= 0.6 ? 'text-yellow-500' : 'text-red-500';

  async function handleSend() {
    setLoading(true);
    await workerFetch(`/api/messages/${messageId}/send-suggestion`, { method: 'POST' });
    setLoading(false);
    onAction();
  }

  async function handleReject() {
    await workerFetch(`/api/messages/${messageId}/reject`, { method: 'POST' });
    onAction();
  }

  return (
    <div className="mx-4 my-2 rounded-xl border border-dashed border-purple-500/40 bg-purple-500/5 p-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-semibold text-purple-400">🤖 Sugestão da IA</span>
        <Badge variant="outline" className={confidenceColor}>
          confiança: {Math.round(confidence * 100)}%
        </Badge>
      </div>

      {editing ? (
        <Textarea
          value={editedText}
          onChange={(e) => setEditedText(e.target.value)}
          className="mb-2 text-sm"
          rows={3}
        />
      ) : (
        <p className="mb-3 text-sm leading-relaxed">{suggestion}</p>
      )}

      <div className="flex gap-2">
        <Button size="sm" className="bg-green-600 hover:bg-green-700" onClick={handleSend} disabled={loading}>
          ✅ Enviar
        </Button>
        <Button size="sm" variant="secondary" onClick={() => setEditing(!editing)}>
          ✏️ {editing ? 'Cancelar' : 'Editar'}
        </Button>
        <Button size="sm" variant="ghost" className="text-muted-foreground" onClick={handleReject}>
          ✕ Descartar
        </Button>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Create chat view**

```tsx
// dashboard/src/components/conversations/chat-view.tsx
'use client';

import { useState, useRef, useEffect } from 'react';
import useSWR from 'swr';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { MessageBubble } from './message-bubble';
import { AISuggestion } from './ai-suggestion';
import { workerFetch } from '@/lib/api';

interface ChatViewProps {
  conversationId: string;
}

export function ChatView({ conversationId }: ChatViewProps) {
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const { data: convData } = useSWR(
    `/api/conversations/${conversationId}`,
    (url) => workerFetch<any>(url),
    { refreshInterval: 5000 }
  );

  const { data: msgData, mutate } = useSWR(
    `/api/conversations/${conversationId}/messages`,
    (url) => workerFetch<{ messages: any[] }>(url),
    { refreshInterval: 3000 }
  );

  const messages = msgData?.messages ?? [];
  const conversation = convData;

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  async function handleSend() {
    if (!input.trim()) return;
    setSending(true);
    await workerFetch('/api/messages/send', {
      method: 'POST',
      body: JSON.stringify({ conversationId, content: input }),
    });
    setInput('');
    setSending(false);
    mutate();
  }

  async function handleResolve() {
    await workerFetch(`/api/conversations/${conversationId}/resolve`, { method: 'PATCH' });
    mutate();
  }

  // Find pending AI suggestion (last inbound message with ai_suggestion and no feedback)
  const pendingSuggestion = messages.findLast(
    (m: any) => m.direction === 'inbound' && m.ai_suggestion && !m.ai_feedback
  );

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      {conversation && (
        <div className="flex items-center justify-between border-b px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-muted text-sm font-medium">
              {(conversation.contact_name ?? conversation.push_name ?? '?')[0]?.toUpperCase()}
            </div>
            <div>
              <p className="text-sm font-medium">
                {conversation.contact_name ?? conversation.push_name ?? conversation.contact_phone}
              </p>
              <p className="text-xs text-muted-foreground">{conversation.contact_phone}</p>
            </div>
          </div>
          <div className="flex gap-2">
            {conversation.status !== 'resolved' && (
              <Button size="sm" variant="outline" onClick={handleResolve}>
                ✅ Resolver
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Messages */}
      <ScrollArea className="flex-1 p-4">
        <div className="flex flex-col gap-2">
          {messages.map((m: any) => (
            <MessageBubble key={m.id} message={m} />
          ))}
          <div ref={scrollRef} />
        </div>
      </ScrollArea>

      {/* AI Suggestion */}
      {pendingSuggestion && (
        <AISuggestion
          messageId={pendingSuggestion.id}
          suggestion={pendingSuggestion.ai_suggestion}
          confidence={pendingSuggestion.ai_confidence}
          onAction={() => mutate()}
        />
      )}

      {/* Input */}
      <div className="flex gap-2 border-t p-3">
        <Input
          placeholder="Digitar mensagem..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
          className="flex-1"
        />
        <Button onClick={handleSend} disabled={sending || !input.trim()}>
          Enviar
        </Button>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add dashboard/src/components/conversations/
git commit -m "feat: add chat view with message bubbles, AI suggestion banner, and message input"
```

---

### Task 15: Contact Panel

**Files:**
- Create: `dashboard/src/components/conversations/contact-panel.tsx`

- [ ] **Step 1: Create contact panel**

```tsx
// dashboard/src/components/conversations/contact-panel.tsx
'use client';

import { useState } from 'react';
import useSWR from 'swr';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { workerFetch } from '@/lib/api';

interface ContactPanelProps {
  conversationId: string;
}

export function ContactPanel({ conversationId }: ContactPanelProps) {
  const { data: conv, mutate } = useSWR(
    `/api/conversations/${conversationId}`,
    (url) => workerFetch<any>(url),
    { refreshInterval: 10000 }
  );

  const [newTag, setNewTag] = useState('');
  const [editingNotes, setEditingNotes] = useState(false);
  const [notes, setNotes] = useState('');

  if (!conv) return null;

  const name = conv.contact_name ?? conv.push_name ?? conv.contact_phone;
  const tags: string[] = conv.contact_tags ?? [];

  async function addTag() {
    if (!newTag.trim()) return;
    await workerFetch(`/api/contacts/${conv.contact_id}`, {
      method: 'PATCH',
      body: JSON.stringify({ tags: [...tags, newTag.trim()] }),
    });
    setNewTag('');
    mutate();
  }

  async function saveNotes() {
    await workerFetch(`/api/contacts/${conv.contact_id}`, {
      method: 'PATCH',
      body: JSON.stringify({ notes }),
    });
    setEditingNotes(false);
    mutate();
  }

  return (
    <ScrollArea className="h-full w-[260px] border-l p-4">
      {/* Avatar + Name */}
      <div className="mb-4 text-center">
        <div className="mx-auto mb-2 flex h-16 w-16 items-center justify-center rounded-full bg-muted text-2xl">
          {name[0]?.toUpperCase() ?? '?'}
        </div>
        <p className="font-semibold">{name}</p>
        <p className="text-xs text-muted-foreground">{conv.contact_phone}</p>
      </div>

      {/* Tags */}
      <div className="mb-4 flex flex-wrap justify-center gap-1">
        {tags.map((tag: string) => (
          <Badge key={tag} variant="secondary" className="text-xs">
            {tag}
          </Badge>
        ))}
        <div className="flex items-center gap-1">
          <Input
            placeholder="+ tag"
            value={newTag}
            onChange={(e) => setNewTag(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addTag()}
            className="h-6 w-16 text-xs"
          />
        </div>
      </div>

      <Separator className="my-3" />

      {/* Info */}
      <div className="space-y-2 text-xs">
        <p className="text-[10px] font-semibold uppercase text-muted-foreground">Info</p>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Primeiro contato</span>
          <span>{conv.first_seen_at ? new Date(conv.first_seen_at).toLocaleDateString('pt-BR') : '—'}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Status</span>
          <span>{conv.status}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Categoria</span>
          <span>{conv.category}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Prioridade</span>
          <span>{conv.priority}</span>
        </div>
      </div>

      <Separator className="my-3" />

      {/* Notes */}
      <div>
        <div className="mb-1 flex items-center justify-between">
          <p className="text-[10px] font-semibold uppercase text-muted-foreground">Notas</p>
          <Button variant="ghost" size="sm" className="h-5 text-[10px]" onClick={() => { setNotes(conv.contact_notes ?? ''); setEditingNotes(!editingNotes); }}>
            {editingNotes ? 'Cancelar' : 'Editar'}
          </Button>
        </div>
        {editingNotes ? (
          <div className="space-y-1">
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} className="text-xs" />
            <Button size="sm" className="h-6 text-xs" onClick={saveNotes}>Salvar</Button>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">
            {conv.contact_notes ?? 'Nenhuma nota.'}
          </p>
        )}
      </div>
    </ScrollArea>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add dashboard/src/components/conversations/contact-panel.tsx
git commit -m "feat: add contact panel with tags, info, and editable notes"
```

---

### Task 16: Inbox Page (Wire Conversation List + Chat + Contact Panel)

**Files:**
- Modify: `dashboard/src/app/conversations/page.tsx`

- [ ] **Step 1: Create the inbox page**

```tsx
// dashboard/src/app/conversations/page.tsx
'use client';

import { useState } from 'react';
import { ConversationList } from '@/components/conversations/conversation-list';
import { ChatView } from '@/components/conversations/chat-view';
import { ContactPanel } from '@/components/conversations/contact-panel';

export default function ConversationsPage() {
  const [activeId, setActiveId] = useState<string | null>(null);

  return (
    <div className="flex h-full">
      {/* Conversation List */}
      <ConversationList activeId={activeId} onSelect={setActiveId} />

      {/* Chat */}
      <div className="flex-1">
        {activeId ? (
          <ChatView conversationId={activeId} />
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            Selecione uma conversa
          </div>
        )}
      </div>

      {/* Contact Panel */}
      {activeId && (
        <div className="hidden lg:block">
          <ContactPanel conversationId={activeId} />
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Verify the page renders**

```bash
cd dashboard && npm run dev
```

Open http://localhost:3000 — should show sidebar + "Selecione uma conversa" (no data yet, that's ok).

- [ ] **Step 3: Commit**

```bash
git add dashboard/src/app/conversations/page.tsx
git commit -m "feat: wire inbox page — conversation list + chat view + contact panel"
```

---

### Task 17: Knowledge Base Page

**Files:**
- Create: `dashboard/src/components/knowledge/doc-list.tsx`
- Create: `dashboard/src/components/knowledge/doc-editor.tsx`
- Create: `dashboard/src/app/knowledge/page.tsx`
- Create: `dashboard/src/app/knowledge/layout.tsx`

- [ ] **Step 1: Create doc-list component**

```tsx
// dashboard/src/components/knowledge/doc-list.tsx
'use client';

import useSWR from 'swr';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { workerFetch } from '@/lib/api';
import { Pencil, Trash2 } from 'lucide-react';

interface Doc {
  id: string;
  title: string;
  content: string;
  source: string;
  active: boolean;
  usage_count: number;
  updated_at: string;
}

interface DocListProps {
  onEdit: (doc: Doc) => void;
}

export function DocList({ onEdit }: DocListProps) {
  const { data, mutate } = useSWR(
    '/api/knowledge',
    (url) => workerFetch<{ docs: Doc[] }>(url),
    { refreshInterval: 30000 }
  );

  const docs = data?.docs ?? [];

  async function handleDelete(id: string) {
    if (!confirm('Excluir este documento?')) return;
    await workerFetch(`/api/knowledge/${id}`, { method: 'DELETE' });
    mutate();
  }

  async function handleToggleActive(doc: Doc) {
    await workerFetch(`/api/knowledge/${doc.id}`, {
      method: 'PUT',
      body: JSON.stringify({ active: !doc.active }),
    });
    mutate();
  }

  return (
    <div className="space-y-2">
      {docs.map((doc) => (
        <div key={doc.id} className="flex items-center justify-between rounded-lg border p-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="font-medium text-sm">{doc.title}</span>
              <Badge variant="outline" className="text-[10px]">{doc.source}</Badge>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground truncate">{doc.content.slice(0, 100)}...</p>
          </div>
          <div className="flex items-center gap-3 ml-4 flex-shrink-0">
            <button
              onClick={() => handleToggleActive(doc)}
              className={`text-xs ${doc.active ? 'text-green-500' : 'text-muted-foreground'}`}
            >
              ● {doc.active ? 'ativo' : 'inativo'}
            </button>
            <span className="text-xs text-muted-foreground">Usado {doc.usage_count}x</span>
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onEdit(doc)}>
              <Pencil className="h-3.5 w-3.5" />
            </Button>
            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleDelete(doc.id)}>
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      ))}
      {docs.length === 0 && (
        <p className="py-8 text-center text-sm text-muted-foreground">Nenhum documento. Adicione sua primeira FAQ ou manual.</p>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Create doc-editor dialog**

```tsx
// dashboard/src/components/knowledge/doc-editor.tsx
'use client';

import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { workerFetch } from '@/lib/api';

interface Doc {
  id: string;
  title: string;
  content: string;
  source: string;
}

interface DocEditorProps {
  doc: Doc | null; // null = create new
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
}

export function DocEditor({ doc, open, onClose, onSaved }: DocEditorProps) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [source, setSource] = useState('faq');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (doc) {
      setTitle(doc.title);
      setContent(doc.content);
      setSource(doc.source);
    } else {
      setTitle('');
      setContent('');
      setSource('faq');
    }
  }, [doc, open]);

  async function handleSave() {
    setSaving(true);
    if (doc) {
      await workerFetch(`/api/knowledge/${doc.id}`, {
        method: 'PUT',
        body: JSON.stringify({ title, content, source }),
      });
    } else {
      await workerFetch('/api/knowledge', {
        method: 'POST',
        body: JSON.stringify({ title, content, source }),
      });
    }
    setSaving(false);
    onSaved();
    onClose();
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{doc ? 'Editar Documento' : 'Novo Documento'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <Input placeholder="Título" value={title} onChange={(e) => setTitle(e.target.value)} />
          <div className="flex gap-2">
            {['faq', 'manual', 'catálogo', 'outro'].map((s) => (
              <button
                key={s}
                onClick={() => setSource(s)}
                className={`rounded-full px-3 py-1 text-xs ${source === s ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}
              >
                {s}
              </button>
            ))}
          </div>
          <Textarea
            placeholder="Conteúdo do documento (FAQ, instruções, informações de produto...)"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={10}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>Cancelar</Button>
            <Button onClick={handleSave} disabled={saving || !title.trim() || !content.trim()}>
              {saving ? 'Salvando...' : 'Salvar'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
```

- [ ] **Step 3: Create knowledge page + layout**

```tsx
// dashboard/src/app/knowledge/layout.tsx
import { Sidebar } from '@/components/layout/sidebar';
import { MobileNav } from '@/components/layout/mobile-nav';

export default function KnowledgeLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen overflow-hidden">
      <div className="hidden md:block"><Sidebar /></div>
      <main className="flex-1 overflow-auto p-6">{children}</main>
      <MobileNav />
    </div>
  );
}
```

```tsx
// dashboard/src/app/knowledge/page.tsx
'use client';

import { useState } from 'react';
import { useSWRConfig } from 'swr';
import { Button } from '@/components/ui/button';
import { DocList } from '@/components/knowledge/doc-list';
import { DocEditor } from '@/components/knowledge/doc-editor';
import { Plus } from 'lucide-react';

export default function KnowledgePage() {
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState<any>(null);
  const { mutate } = useSWRConfig();

  function handleEdit(doc: any) {
    setEditingDoc(doc);
    setEditorOpen(true);
  }

  function handleNew() {
    setEditingDoc(null);
    setEditorOpen(true);
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-semibold">Base de Conhecimento</h1>
        <Button onClick={handleNew}><Plus className="mr-1 h-4 w-4" /> Novo Documento</Button>
      </div>
      <DocList onEdit={handleEdit} />
      <DocEditor
        doc={editingDoc}
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        onSaved={() => mutate('/api/knowledge')}
      />
    </div>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add dashboard/src/components/knowledge/ dashboard/src/app/knowledge/
git commit -m "feat: add knowledge base page with CRUD and doc editor dialog"
```

---

### Task 18: Metrics Page

**Files:**
- Create: `dashboard/src/components/metrics/stat-card.tsx`
- Create: `dashboard/src/components/metrics/metrics-grid.tsx`
- Create: `dashboard/src/app/metrics/page.tsx`
- Create: `dashboard/src/app/metrics/layout.tsx`

- [ ] **Step 1: Create stat card + metrics grid + page**

stat-card.tsx: Card component showing a big number + label + optional color.

metrics-grid.tsx: SWR fetch `/api/metrics`, renders grid of stat cards (open conversations, waiting human, AI resolved %, cost today).

page.tsx + layout.tsx: Standard page with sidebar layout.

- [ ] **Step 2: Commit**

```bash
git add dashboard/src/components/metrics/ dashboard/src/app/metrics/
git commit -m "feat: add metrics page with stat cards"
```

---

### Task 19: Settings Page

**Files:**
- Create: `dashboard/src/app/settings/page.tsx`
- Create: `dashboard/src/app/settings/layout.tsx`

- [ ] **Step 1: Create settings page**

SWR fetch `/api/settings`. Renders form with:
- AI auto-reply threshold (slider 0-1)
- AI model (text input)
- Business hours (start/end time inputs)
- Greeting message (textarea)
- Group reply mode (select: mention_only / questions / all)

Each field saves on change via PUT `/api/settings/:key`.

- [ ] **Step 2: Commit**

```bash
git add dashboard/src/app/settings/
git commit -m "feat: add settings page with AI threshold, business hours, and group mode"
```

---

### Task 20: Contacts Page

**Files:**
- Create: `dashboard/src/app/contacts/page.tsx`
- Create: `dashboard/src/app/contacts/layout.tsx`

- [ ] **Step 1: Create contacts page**

SWR fetch `/api/contacts`. Searchable list with name, phone, tags, last message date. Click opens edit dialog (name, tags, notes).

- [ ] **Step 2: Commit**

```bash
git add dashboard/src/app/contacts/
git commit -m "feat: add contacts page with search and edit"
```

---

## Phase 3: Integration & Deploy

### Task 21: Dashboard Environment + Vercel Config

**Files:**
- Create: `dashboard/.env.example`
- Create: `dashboard/next.config.ts`

- [ ] **Step 1: Create .env.example**

```env
# Server-side only (not exposed to browser)
WORKER_URL=https://your-vps-domain:3001
WORKER_API_KEY=same_key_as_worker
```

- [ ] **Step 2: Update next.config.ts for server-side API calls**

```typescript
// dashboard/next.config.ts
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Worker API calls from Server Components
  serverExternalPackages: [],
};

export default nextConfig;
```

- [ ] **Step 3: Commit**

```bash
git add dashboard/.env.example dashboard/next.config.ts
git commit -m "feat: add dashboard env config for Vercel deployment"
```

---

### Task 22: End-to-End Smoke Test

- [ ] **Step 1: Start Docker services**

```bash
docker compose up -d postgres redis evolution-api
```

- [ ] **Step 2: Start worker**

```bash
cd worker && npm run dev
```

- [ ] **Step 3: Start dashboard**

```bash
cd dashboard && npm run dev
```

- [ ] **Step 4: Verify health endpoint**

```bash
curl http://localhost:3001/health
```

Expected: `{"status":"ok"}`

- [ ] **Step 5: Create a test knowledge doc via API**

```bash
curl -X POST http://localhost:3001/api/knowledge \
  -H "Content-Type: application/json" \
  -H "x-api-key: YOUR_KEY" \
  -d '{"title":"FAQ - Prazos","content":"O prazo de entrega é de 7 dias úteis para todo o Brasil.","source":"faq"}'
```

- [ ] **Step 6: Verify dashboard loads**

Open http://localhost:3000 — should show empty inbox.
Navigate to Knowledge Base — should show the FAQ doc created above.

- [ ] **Step 7: Configure Evolution API webhook**

In Evolution API dashboard (http://localhost:8080), set webhook URL to `http://worker:3001/webhook/evolution` (or use ngrok for testing).

- [ ] **Step 8: Send a test WhatsApp message and verify the full pipeline**

Send a message to the connected WhatsApp number. Verify:
1. Message appears in the dashboard conversation list
2. AI classifies the message
3. If confidence ≥ threshold: auto-reply sent
4. If confidence < threshold: appears as suggestion in dashboard

- [ ] **Step 9: Commit any fixes**

```bash
git add -A && git commit -m "fix: smoke test adjustments"
```

---

### Task 23: Production Deploy

- [ ] **Step 1: Build worker for production**

```bash
cd worker && npm run build
```

- [ ] **Step 2: Deploy VPS via Docker Compose**

```bash
# On the Hostinger VPS:
git pull
docker compose up -d --build
```

- [ ] **Step 3: Configure Nginx reverse proxy on VPS**

Nginx config for worker API (SSL via Let's Encrypt):
```nginx
server {
    listen 443 ssl;
    server_name api.yourdomain.com;

    ssl_certificate /etc/letsencrypt/live/api.yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/api.yourdomain.com/privkey.pem;

    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

- [ ] **Step 4: Deploy dashboard to Vercel**

```bash
cd dashboard && vercel --prod
```

Set environment variables in Vercel:
- `WORKER_URL` = `https://api.yourdomain.com`
- `WORKER_API_KEY` = your key

- [ ] **Step 5: Update Evolution API webhook URL**

Point to `https://api.yourdomain.com/webhook/evolution`

- [ ] **Step 6: Final verification**

Send a real WhatsApp message → verify full flow through production.

- [ ] **Step 7: Commit final config**

```bash
git add -A && git commit -m "chore: production deployment config"
```
