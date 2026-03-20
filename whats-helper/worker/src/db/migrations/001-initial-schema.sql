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
