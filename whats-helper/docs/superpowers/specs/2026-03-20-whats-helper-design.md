# WhatsApp Helper — Design Spec

## Overview

Auxiliar de suporte inteligente para WhatsApp Business que lê mensagens (1:1 e grupos), organiza conversas por categoria/prioridade, e responde automaticamente usando IA com RAG quando tem confiança suficiente. Escala para humano quando não sabe.

**Usuário:** operador solo (Ivan) gerenciando atendimento, vendas e suporte via WhatsApp Business, incluindo grupos de clientes e comunidades.

**Volume:** ~50-200 conversas/dia, 5-20 grupos ativos.

## Arquitetura

Dois componentes principais:

### 1. Worker (VPS — Hostinger, Docker Compose)

Cérebro do sistema. Roda no mesmo servidor da Evolution API.

**Serviços Docker Compose:**
- **Evolution API** — conexão com WhatsApp (mesmo número atual), recebe/envia mensagens via webhook
- **Worker Node.js** — Fastify HTTP server + BullMQ job processor
- **PostgreSQL 16** com pgvector — banco relacional + embeddings vetoriais
- **Redis** — filas BullMQ + cache

**Módulos do Worker:**
- **WebhookHandler** — recebe webhooks da Evolution API, valida, enfileira no BullMQ
- **MessageProcessor** — consome fila, orquestra o pipeline de processamento
- **AIService** — classificação, RAG (busca semântica pgvector), geração de resposta. Abstrai provedor de IA
- **WhatsAppProvider** — interface abstrata para envio/recebimento. Implementação: Evolution API. Permite trocar para Twilio/Unipile sem reescrever
- **NotificationService** — notifica o operador quando precisa intervir (push/email/webhook)

**REST API exposta pelo Worker:**
- Autenticação por API key
- Endpoints para o Dashboard consumir: conversas, mensagens, contatos, métricas, knowledge base, settings, ações (enviar msg, resolver conversa, etc.)

### 2. Dashboard (Vercel)

Interface web responsiva (desktop + mobile).

**Stack:**
- Next.js 16 (App Router, Server Components)
- shadcn/ui + Geist (componentes, tipografia)
- SWR (data fetching com polling para tempo real)
- Dark mode padrão

**Comunica com o Worker** via REST API autenticada.

## Pipeline de Processamento de Mensagens

Quando chega uma mensagem no WhatsApp:

1. **Webhook** — Evolution API envia JSON para o Worker
2. **Normalizar & Persistir** — upsert contato, criar/atualizar conversa, salvar mensagem
3. **Classificar** — IA classifica: categoria (suporte/vendas/dúvida/reclamação), prioridade (low/normal/high/urgent), intenção
4. **Busca RAG** — gera embedding da pergunta → busca documentos similares no pgvector → busca respostas passadas similares
5. **Gerar Resposta** — monta prompt com: contexto da conversa + docs encontrados + histórico do contato + regras do negócio → IA gera resposta com score de confiança
6. **Decisão:**
   - Confiança ≥ threshold (configurável, padrão 0.85) → envia automaticamente, loga como auto_sent
   - Confiança < threshold → conversa vai para status `waiting_human`, sugestão aparece no dashboard, operador é notificado

## Modelo de Dados

### contacts
| Campo | Tipo | Descrição |
|-------|------|-----------|
| id | uuid PK | |
| phone | text UNIQUE | Número do contato |
| name | text | Nome do contato |
| push_name | text | Nome exibido no WhatsApp |
| tags | text[] | Ex: ["cliente", "vip"] |
| notes | text | Anotações livres |
| first_seen_at | timestamp | Primeiro contato |
| last_message_at | timestamp | Última mensagem |

### conversations
| Campo | Tipo | Descrição |
|-------|------|-----------|
| id | uuid PK | |
| contact_id | FK → contacts | |
| group_id | text (nullable) | ID do grupo WhatsApp |
| type | enum: direct, group | |
| category | enum: suporte, vendas, dúvida, reclamação, outro | Classificada pela IA |
| status | enum: open, waiting_human, resolved | |
| priority | enum: low, normal, high, urgent | Classificada pela IA |
| ai_confidence | float | Última confiança da IA |
| last_message_at | timestamp | |
| resolved_at | timestamp | |

### messages
| Campo | Tipo | Descrição |
|-------|------|-----------|
| id | uuid PK | |
| conversation_id | FK → conversations | |
| wa_message_id | text UNIQUE | ID do WhatsApp |
| direction | enum: inbound, outbound | |
| sender | enum: customer, ai, human | Quem enviou |
| content | text | Texto da mensagem |
| media_url | text (nullable) | URL de mídia |
| media_type | text (nullable) | Tipo da mídia |
| embedding | vector(1536) (nullable) | Para busca semântica — gerado apenas para msgs inbound |
| created_at | timestamp | |

### knowledge_docs
| Campo | Tipo | Descrição |
|-------|------|-----------|
| id | uuid PK | |
| title | text | Título do documento |
| content | text | Conteúdo completo |
| source | text | Ex: "faq", "manual", "catálogo" |
| embedding | vector(1536) | Para busca semântica |
| active | boolean | Se está ativo |
| updated_at | timestamp | |

### ai_response_log
| Campo | Tipo | Descrição |
|-------|------|-----------|
| id | uuid PK | |
| message_id | FK → messages | Mensagem que gerou a resposta |
| prompt | text | Prompt enviado à IA |
| response | text | Resposta gerada |
| confidence | float | Score de confiança |
| auto_sent | boolean | Se foi enviada automaticamente |
| feedback | enum: null, approved, rejected | Feedback do operador |
| model | text | Modelo usado |
| tokens_used | int | Tokens consumidos |
| cost_cents | int | Custo em centavos USD |
| created_at | timestamp | |

### settings
| Campo | Tipo | Descrição |
|-------|------|-----------|
| key | text PK | Chave da configuração |
| value | jsonb | Valor da configuração |

Exemplos de settings:
- `ai_auto_reply_threshold`: 0.85
- `ai_model`: "anthropic/claude-sonnet-4.6"
- `business_hours`: { start: "08:00", end: "18:00" }
- `greeting_message`: "Olá! Como posso ajudar?"

## Dashboard — Layout

Estilo inbox (tipo Umbler Talk / WhatsApp Web com CRM):

**4 colunas:**
1. **Mini sidebar** (56px, ícones) — navegação: conversas, contatos, base de conhecimento, métricas, configurações
2. **Lista de conversas** (300px) — busca, filtros (todas/aguardando/IA ativa/grupos), preview da última msg, badges de status e categoria, ordenada por última mensagem
3. **Chat central** (flex) — visual tipo WhatsApp (bolhas), sugestão da IA em banner com ações (enviar/editar/descartar), input com anexo e áudio
4. **Painel do contato** (260px) — avatar, tags editáveis, info do contato, notas, docs usados pela IA

**Telas secundárias** (acessíveis pela mini sidebar):
- **Contatos** — lista com busca, filtro por tags
- **Base de Conhecimento** — CRUD de documentos, status ativo/inativo, contador de uso
- **Métricas** — conversas abertas, aguardando humano, % IA resolveu, custo IA, gráficos temporais
- **Configurações** — threshold IA, modelo, horário comercial, mensagem de boas-vindas

**Responsivo:** no mobile, lista de conversas ocupa tela cheia → toque abre chat → painel do contato via swipe ou botão.

## IA

**Provedor:** AI Gateway (Vercel) — roteia para Claude Sonnet como padrão. Abstração permite trocar modelo sem mudar código.

**Embeddings:** OpenAI text-embedding-3-small (1536 dims) — barato, bom para português. Gerados apenas para mensagens inbound do cliente (não para todas as mensagens).

**Comportamento em grupos:**
- Bot responde apenas quando mencionado/tagueado OU quando detecta uma pergunta direta endereçada ao negócio
- Não responde a conversas entre membros do grupo
- Configurável via settings: `group_reply_mode`: "mention_only" | "questions" | "all"

**RAG Pipeline:**
1. Gera embedding da mensagem do cliente
2. Busca top-5 documentos similares em knowledge_docs (cosine similarity via pgvector)
3. Busca top-3 respostas passadas aprovadas em mensagens similares
4. Monta prompt com: system instructions + docs encontrados + histórico da conversa (últimas 10 msgs) + info do contato
5. Gera resposta com instrução para retornar confidence score

**Aprendizado com feedback:**
- Operador aprova resposta da IA → feedback = "approved" → essa resposta entra no pool de respostas passadas para RAG futuro
- Operador rejeita → feedback = "rejected" → IA aprende a não usar esse padrão

## Infraestrutura

**VPS (Hostinger — Docker existente):**
- Docker Compose com: Evolution API, Worker, PostgreSQL, Redis
- Nginx como reverse proxy (SSL via Let's Encrypt)
- Custo: já incluso no plano existente

**Vercel (free tier):**
- Dashboard Next.js
- Suficiente para operação solo

**Custo estimado de IA:**
- Classificação: ~$0.001/msg (prompt curto, modelo rápido)
- RAG + geração: ~$0.01-0.03/msg (prompt longo com contexto)
- Embeddings: ~$0.0001/msg
- Para 150 msgs/dia: ~$2-5/dia → ~$60-150/mês

## Abstração de Provedores

**WhatsAppProvider (interface):**
```
- sendMessage(to, content)
- sendMedia(to, mediaUrl, type)
- getContacts()
- onMessage(callback)
```
Implementações: EvolutionProvider (padrão), TwilioProvider, UnipileProvider.

**AIProvider (interface):**
```
- classify(message) → { category, priority, intent }
- generateResponse(context) → { response, confidence }
- generateEmbedding(text) → vector
```
Implementação via AI Gateway — trocar modelo é só mudar a string "provider/model" em settings.

## Fora de Escopo (v1)

- Multi-operador / controle de acesso
- Chatbot com fluxos visuais (tipo ManyChat)
- Integração com CRM externo
- Pagamentos pelo WhatsApp
- Campanhas de marketing / envio em massa
- App mobile nativo (web responsivo é suficiente)
