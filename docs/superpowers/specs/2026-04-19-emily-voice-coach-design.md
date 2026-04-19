# Emily — Voice Coach App — Design Doc

**Data:** 2026-04-19
**Autor:** Ivan
**Status:** Proposto

## Objetivo

Construir um app de coaching de inglês conversacional onde a aluna interage por voz com a **Emily**, uma coach virtual baseada no xAI Realtime Voice API (voz `Eve`). O app é entregue como **PWA + iOS** (via Capacitor) e tem como proposta única substituir aulas particulares de prática conversacional, oferecendo uma parceira sempre disponível que adapta o nível, corrige erros em tempo real e mantém continuidade entre sessões.

A primeira versão (MVP) cobre o fluxo essencial: onboarding com avaliação de nível, biblioteca curada de cenários de prática, sessão de voz ao vivo com correção inline, memória persistente do aluno (perfil estruturado + resumos por sessão) e tela de pós-sessão com highlights.

## Não-objetivos (V1)

- WhatsApp / canais externos (xAI Realtime exige conexão ao vivo; integração com WhatsApp Calling API entra em V2 quando a Meta aprovar acesso)
- Streak / gamificação / push notifications (entram em V1.1 junto com retenção)
- Paywall / Stripe / IAP (validação de engajamento primeiro)
- Multi-idioma da coach (Emily só fala inglês — UI é PT-BR, conversa é EN)
- Sessões em background no iOS (encerra ao perder foreground; VOIP background mode pra V1.1)
- Cenários gerados sob demanda pelo aluno (V1.1)
- Áudio bruto persistido (só transcript — privacidade + custo)
- Compartilhamento social, multi-aluno, perfis de família

## Decisões de alto nível

| Área | Decisão |
|---|---|
| Stack frontend | **Vite + React + TypeScript + Tailwind + shadcn-ui** (mesmo padrão de `focus-room`) |
| Empacotamento iOS | **Capacitor** com bundle `co.marfin.emily` |
| Hosting PWA | **Vercel** em `emily.marfin.co` |
| Backend / dados | **Supabase** (Postgres + Auth + Edge Functions + RLS) |
| Voice API | **xAI Realtime** (`wss://api.x.ai/v1/realtime`), voz `Eve`, modelo padrão da playground config do Ivan |
| Auth | Supabase Auth com **Apple** (obrigatório App Store) + **Google** + email/senha |
| Token xAI | **Edge Function `mint-xai-token`** valida JWT, chama `client_secrets`, devolve token efêmero (300s) + `instructions` montado |
| Memória | **Híbrida** — perfil estruturado (`student_profile`) atualizado via tools + resumos por sessão (`session_summaries`) gerados por Grok REST |
| Cenários | **Curados no Supabase** (tabela `scenarios`, leitura pública autenticada, escrita via Studio) |
| Onboarding | **Híbrido** — autodeclaração de nível + sessão de calibração de 90s com Emily (tool `set_level`) |
| Áudio bruto | **Não persistido**. Só transcript via `input_audio_transcription` + `response.output_audio_transcript.delta` |
| Limite por sessão | **25 minutos** (encerra automaticamente; evita custo descontrolado e cansaço) |

## Arquitetura

```
┌─────────────────────────────────────────────────────────────┐
│  CLIENTE (Vite + React + shadcn)                            │
│  - PWA          emily.marfin.co (Vercel)                    │
│  - iOS          co.marfin.emily (App Store via Capacitor)   │
│                                                             │
│  Hook useEmilySession()                                     │
│  ├─ AudioWorklet (mic capture, 24kHz PCM mono)              │
│  ├─ AudioContext (playback gapless + interrupção)           │
│  └─ WebSocket → xAI Realtime                                │
└────────────┬───────────────────────────┬────────────────────┘
             │                           │
             │ 1. fetch token            │ 2. WS audio bidi
             ▼                           ▼
   ┌──────────────────────┐    ┌──────────────────────────┐
   │  Supabase Edge Fn    │    │  xAI Realtime API        │
   │  /mint-xai-token     │    │  wss://api.x.ai/v1/      │
   │  (Deno)              │    │   realtime               │
   │                      │    │                          │
   │  - Auth check (JWT)  │    │  voice=Eve               │
   │  - Lê perfil + 3     │    │  tools=[set_level,       │
   │    últimos resumos   │    │         update_profile,  │
   │  - Monta instructions│    │         pick_scenario]   │
   │  - POST /v1/realtime │    │  audio=PCM 24kHz         │
   │    /client_secrets   │    └──────────────────────────┘
   │  - Devolve {token,   │
   │    instructions,     │
   │    voice, tools,     │
   │    expires_at}       │
   └─────────┬────────────┘
             │
             ▼
   ┌────────────────────────────────────────────┐
   │  Supabase do app                           │
   │  - auth.users (Apple/Google/email)         │
   │  - student_profile                         │
   │  - sessions                                │
   │  - session_summaries                       │
   │  - scenarios (curados)                     │
   │                                            │
   │  Edge Functions:                           │
   │  - mint-xai-token   (mint do token+config) │
   │  - summarize-session (Grok REST,           │
   │    fire-and-forget pós-sessão)             │
   │  - cron-retry-summaries (diário, retry     │
   │    de sessions sem summary)                │
   └────────────────────────────────────────────┘
```

## Schema do banco

```sql
-- Perfil do aluno (1-1 com auth.users)
create table student_profile (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  level text check (level in ('A1','A2','B1','B2','C1','C2')) default 'A2',
  declared_level text,                    -- self-declared no onboarding
  goals text[] default '{}',              -- ["work", "travel", "small_talk", "study"]
  recurring_errors jsonb default '[]',    -- [{"error": "past_tense_irregular", "count": 4, "last_seen": "..."}]
  vocabulary_learned text[] default '{}', -- expressões/palavras marcadas via tool
  topics_covered text[] default '{}',     -- scenario slugs já praticados
  total_speaking_seconds int default 0,
  onboarded_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Cada sessão de conversa
create table sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  scenario_id uuid references scenarios(id),  -- null = conversa livre
  started_at timestamptz default now(),
  ended_at timestamptz,
  duration_seconds int,
  transcript jsonb default '[]',          -- [{role: "user"|"assistant", text, ts}]
  errors_corrected jsonb default '[]',    -- snapshot do que update_profile registrou nesta sessão
  vocabulary_introduced text[] default '{}',
  was_onboarding boolean default false
);

-- Resumos rolantes (memória de longo prazo)
create table session_summaries (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  summary text not null,                  -- 3-4 frases geradas por Grok REST
  highlights text[] default '{}',         -- 2-3 bullets pra UI da SessionSummary
  created_at timestamptz default now()
);

-- Cenários curados (read-only pelo cliente, gerenciado no Studio)
create table scenarios (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,              -- "cafe-restaurant", "job-interview"
  title_pt text not null,
  title_en text not null,
  description_pt text,
  difficulty text check (difficulty in ('A1','A2','B1','B2','C1','C2')),
  category text,                          -- "daily" | "work" | "travel" | "social"
  emoji text,
  system_prompt_addon text not null,      -- injetado no instructions
  intro_message text,                     -- frase que Emily fala ao iniciar
  active boolean default true,
  display_order int default 0
);

create index sessions_user_started_idx on sessions(user_id, started_at desc);
create index session_summaries_user_created_idx on session_summaries(user_id, created_at desc);
create index scenarios_active_order_idx on scenarios(active, display_order) where active = true;
```

**RLS:**
- `student_profile`, `sessions`, `session_summaries` → cada usuário só vê o próprio (`auth.uid() = user_id`)
- `scenarios` → SELECT permitido pra qualquer usuário autenticado; INSERT/UPDATE/DELETE só via service role
- `student_profile` é criado automaticamente via **trigger** `handle_new_user` em `auth.users` AFTER INSERT, com `display_name` derivado de `raw_user_meta_data->>'full_name'` (Apple/Google) ou `'Student'` como fallback. Aluno pode editar em `/profile`.

## Fluxo de sessão de voz

### Lifecycle

```
[tap "Start" no /home ou em scenario card]
   │
   ├─► AudioContext + getUserMedia em paralelo (Safari warmup obrigatório
   │   dentro do click handler, ANTES de qualquer await)
   │
   ├─► fetch /functions/v1/mint-xai-token
   │     Body: { scenario_id?: uuid, is_onboarding?: boolean }
   │     Returns: { token, instructions, voice, tools, expires_at }
   │
   └─► WebSocket(wss://api.x.ai/v1/realtime, [`xai-client-secret.${token}`])
        │
        ├─ session.update { voice, instructions, tools, audio (PCM 24kHz),
        │                   turn_detection: server_vad,
        │                   input_audio_transcription: { model: "grok-2-audio" } }
        │
        ├─ aguarda session.updated → flush mic buffer
        │   (mic buffer começa a encher no momento do tap; cap de ~10s)
        │
        ├─ Emily fala primeiro (intro do cenário, ou greeting de calibração)
        │
        ├─ loop de eventos:
        │   ← input_audio_buffer.speech_started
        │     → interrupt playback (stop all queued sources, reset timeline)
        │     → ws.send({type: "response.cancel"})
        │     → marca última msg da Emily como interrupted (opacity-50)
        │   ← conversation.item.input_audio_transcription.completed
        │     → push user message no transcript local
        │   ← response.output_audio.delta
        │     → decode base64 → Float32 → schedule no AudioContext
        │   ← response.output_audio_transcript.delta
        │     → append em assistant message (tracked por response.id ref)
        │   ← response.function_call_arguments.done
        │     → executa tool (ver abaixo) → function_call_output → response.create
        │   ← response.done
        │     → finaliza turn, libera response ref
        │
        └─ [tap "Stop" OU 25min OU app foi pra background OU mic desconectou]
            ├─ ws.close()
            ├─ POST sessions (id, transcript, duration, scenario_id, was_onboarding)
            ├─ POST /functions/v1/summarize-session  (keepalive: true, fire-and-forget)
            ├─ navega pra /session/summary
            └─ stop mic tracks + close AudioContext
```

### Tools (function calling)

```typescript
const tools = [
  {
    type: 'function',
    name: 'set_level',
    description: 'Set or update student CEFR level. Use during onboarding calibration or when level clearly changes.',
    parameters: {
      type: 'object',
      properties: {
        level: { type: 'string', enum: ['A1','A2','B1','B2','C1','C2'] },
        reasoning: { type: 'string', description: '1 sentence why' },
      },
      required: ['level', 'reasoning'],
    },
  },
  {
    type: 'function',
    name: 'update_profile',
    description: 'Register a recurring grammar error, new vocabulary, or topic milestone. Call inline.',
    parameters: {
      type: 'object',
      properties: {
        error: { type: 'string', description: 'snake_case key, e.g. "past_tense_irregular"' },
        vocabulary: { type: 'array', items: { type: 'string' } },
        note: { type: 'string' },
      },
    },
  },
  {
    type: 'function',
    name: 'pick_scenario',
    description: 'Switch active scenario mid-session if student requests a different topic.',
    parameters: {
      type: 'object',
      properties: { scenario_slug: { type: 'string' } },
      required: ['scenario_slug'],
    },
  },
];
```

**Tratamento client-side de cada tool call:**

| Tool | Ação | Output devolvido |
|---|---|---|
| `set_level` | PATCH `student_profile.level` (e `updated_at`) | `{"ok": true}` |
| `update_profile` | PATCH com merge: incrementa `count` em `recurring_errors`, append em `vocabulary_learned`, registra `last_seen` | `{"ok": true}` |
| `pick_scenario` | SELECT scenario by slug; cliente envia novo `session.update` com `instructions` atualizado (incorpora novo `system_prompt_addon`); **não fecha o WebSocket** | `{"ok": true, "scenario": "<slug>"}` |

Após cada `function_call_output`, cliente envia `response.create` pra Emily continuar. Em `pick_scenario`, o `session.update` precisa chegar antes do `response.create`.

### Instructions montado pela Edge Function

`BASE_EMILY_PROMPT` é a constante exportada de `supabase/functions/mint-xai-token/prompt.ts` — corresponde ao bloco `instructions` da playground config do Ivan (a versão completa da Emily como coach: tom, comportamento de correção, escalation, safety boundaries). É a fonte única de verdade do "personagem" da Emily.

```typescript
const instructions = `
${BASE_EMILY_PROMPT}

STUDENT PROFILE:
- Name: ${profile.display_name}
- Level: ${profile.level}
- Goals: ${profile.goals.join(', ') || 'not specified'}
- Recurring errors to watch: ${profile.recurring_errors.map(e => `${e.error}(${e.count}x)`).join(', ') || 'none yet'}
- Vocabulary recently introduced: ${profile.vocabulary_learned.slice(-20).join(', ') || 'none yet'}

LAST SESSIONS (most recent first):
${lastSummaries.map(s => `- ${s.summary}`).join('\n') || 'This is the first session.'}

${scenario ? `CURRENT SCENARIO: ${scenario.system_prompt_addon}\nIntro line: "${scenario.intro_message}"` : 'CURRENT SCENARIO: Free conversation. Ask the student what they want to talk about.'}

${isOnboarding ? 'ONBOARDING MODE: This is a 90-second calibration. Ask 2 short questions adapted to the student\\'s declared level. At the end, call set_level with your assessment and reasoning.' : ''}
`;
```

### Resumo pós-sessão

`summarize-session` (Edge Function):

1. Lê `transcript` da sessão
2. POST `https://api.x.ai/v1/chat/completions` (Grok REST, não Realtime) com prompt:
   > "Summarize this English coaching session in 3-4 sentences for memory continuity. Focus on: topic discussed, errors corrected, vocabulary introduced, student emotional state. Then list 2-3 highlights as JSON bullets. Output strictly: `{summary: string, highlights: string[]}`"
3. Parse JSON, INSERT em `session_summaries`
4. UPDATE `student_profile.total_speaking_seconds += duration_seconds`
5. Se `was_onboarding`, marca `student_profile.onboarded_at = now()`

`cron-retry-summaries` roda 1×/dia, pega sessões sem summary há mais de 1h e tenta de novo.

## Telas e navegação

```
/auth                  - Sign in with Apple / Google / email
/onboarding/welcome    - "Hi, I'm Emily 👋" + input opcional "Como posso te chamar?" (preenche display_name se OAuth não trouxe) + banner de privacidade ("seu áudio não é gravado")
/onboarding/level      - "Como você descreveria seu inglês?" 3 cards (Iniciante/Intermediário/Avançado)
/onboarding/goals      - Multi-select: Trabalho, Viagem, Small talk, Estudo
/onboarding/session    - Sessão de calibração 90s com Emily (set_level via tool)
/onboarding/done       - "Pronto! Seu nível é B1. Vamos começar?"

/home                  - Header (nome, nível) + Hero "Continue conversation" + Lista de cenários
/session/active        - Avatar pulsando + visualizer (RMS) + transcript + Mic/Stop + text fallback
/session/summary       - Duração + highlights (3 bullets) + erros corrigidos + vocab novo + CTAs
/history               - Lista de sessões passadas (data, cenário, duração, 1 highlight)
/profile               - Perfil + nível + goals + sign out
```

**Boot flow:** Splash → sessão Supabase válida? → não: `/auth` / sim: `onboarded_at`? → não: `/onboarding/welcome` / sim: `/home`.

## Estrutura do projeto

```
emily/
├── ios/                    # Capacitor iOS project (gerado)
├── public/
│   └── pcm-processor-worklet.js   # OBRIGATÓRIO — AudioWorklet processor
├── src/
│   ├── lib/
│   │   ├── supabase.ts
│   │   ├── audio/
│   │   │   ├── worklet.ts        # registra pcm-processor
│   │   │   ├── playback.ts       # gapless scheduler + interrupt
│   │   │   ├── capture.ts        # mic + buffer
│   │   │   └── encode.ts         # base64 chunked
│   │   ├── xai/
│   │   │   ├── session.ts        # WebSocket lifecycle
│   │   │   ├── events.ts         # type-safe event handlers
│   │   │   └── tools.ts          # client-side tool dispatcher
│   │   └── memory/
│   │       └── persist.ts        # transcript, sessions, summaries
│   ├── hooks/
│   │   ├── useAuth.ts
│   │   ├── useEmilySession.ts    # principal: connect/disconnect/messages/level
│   │   ├── useScenarios.ts
│   │   └── useStudentProfile.ts
│   ├── components/
│   │   ├── MicVisualizer.tsx     # orb pulsante (RMS)
│   │   ├── TranscriptStream.tsx  # mensagens com role badges
│   │   ├── ScenarioCard.tsx
│   │   └── ui/                   # shadcn
│   ├── pages/
│   │   ├── Auth.tsx
│   │   ├── onboarding/
│   │   ├── Home.tsx
│   │   ├── SessionActive.tsx
│   │   ├── SessionSummary.tsx
│   │   ├── History.tsx
│   │   └── Profile.tsx
│   ├── App.tsx
│   └── main.tsx
├── supabase/
│   ├── migrations/
│   │   └── 0001_initial.sql
│   ├── seed/
│   │   └── scenarios.sql         # 20 cenários iniciais
│   └── functions/
│       ├── mint-xai-token/
│       ├── summarize-session/
│       └── cron-retry-summaries/
├── capacitor.config.ts
├── vite.config.ts
└── package.json
```

## Capacitor / iOS specifics

**Plugins:**
- `@capacitor/core` + `@capacitor/ios`
- `@capacitor/preferences` (token cache local opcional)
- `@capacitor-community/sign-in-with-apple` (obrigatório App Store quando há login social)
- `@capacitor/google-auth`
- `@capacitor/network` (detecta offline; bloqueia botão Start sem conexão)

**Microfone:**
- `Info.plist`: `NSMicrophoneUsageDescription` = "Emily precisa do microfone para ouvir sua conversa em inglês."
- WKWebView usa `getUserMedia` nativo desde iOS 14.3.
- AVAudioSession: configurar categoria `playAndRecord` com modo `voiceChat` via plugin Swift custom (~10 linhas) pra ativar echo cancellation nativo do iOS.

**AudioWorklet:** funciona no WKWebView desde iOS 14.5. Worklet servido em `public/pcm-processor-worklet.js`.

**Background:** sessão encerra ao perder foreground. Sem background mode no V1.

**App Store:**
- Sign in with Apple obrigatório
- Privacy Policy: `marfin.co/privacy` declarando que áudio não é armazenado, transcript fica salvo
- Bundle: `co.marfin.emily`
- Display Name: "Emily — English Coach"
- Categoria: Education

## Erros e edge cases

| Erro | Tratamento |
|---|---|
| Token expira durante sessão | Edge Function devolve `expires_at`; cliente agenda refetch 5s antes; reconecta mantendo mic buffer |
| WebSocket cai mid-session | Reconecta 1× automaticamente; flush do buffer; se cair de novo, encerra com toast "Conexão instável, sessão salva" |
| Mic negado | Tela de erro com instrução por OS (iOS Settings vs browser permissions) |
| Mic desconectado mid-session | Listener `track.ended` → encerra sessão graciosamente |
| Sessão > 25min | Encerra automaticamente, salva, mostra "Aula finalizada — 25min é o limite por sessão" |
| App vai pra background (iOS) | Encerra sessão (`visibilitychange` + Capacitor `App.addListener('appStateChange')`) |
| Offline ao tocar Start | Botão desabilitado com "Sem conexão" |
| Falha do `summarize-session` | `cron-retry-summaries` pega no dia seguinte |
| Mic permitido mas xAI fora do ar | Toast "Emily está indisponível agora" |

## Segurança e privacidade

- **Nenhuma chave xAI no cliente** — só token efêmero via subprotocolo WebSocket
- **JWT do Supabase obrigatório** em todas as chamadas das Edge Functions (`mint-xai-token`, `summarize-session`)
- **RLS** em todas as tabelas com dados de aluno
- **Áudio bruto** nunca persistido; transcript salvo no banco do aluno (acessível só por ele via RLS)
- **Privacy Policy + ToS** publicados em `marfin.co/privacy` e `marfin.co/terms` antes do submit pra App Store
- LGPD: aluno pode deletar conta via `/profile` → cascade delete remove perfil, sessões, summaries

## Variáveis de ambiente

| Var | Onde | Uso |
|---|---|---|
| `XAI_API_KEY` | Supabase secret | Server-side: mint token + Grok REST |
| `SUPABASE_URL` | `.env` cliente + Edge Fn | URL do projeto |
| `SUPABASE_ANON_KEY` | `.env` cliente | Auth + queries |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase secret | Edge Fns (resumos, retry) |
| `VITE_PUBLIC_APP_URL` | `.env` cliente | redirects de OAuth |

## Plano de testes

**Manual / smoke:**
- Onboarding completo (auth → declaração → goals → calibração → set_level salvo)
- Sessão livre: conversa de 2min, interromper Emily falando junto (deve cortar)
- Sessão com cenário: Emily começa com `intro_message`, tools são chamadas
- Pós-sessão: summary aparece em <30s, perfil atualizado, history mostra entrada
- Reconexão: mata WiFi por 5s no meio da sessão
- Limite 25min: avança relógio, verifica encerramento automático
- Mic negado: revoga permissão, tenta de novo, vê mensagem clara
- iOS específico: TestFlight build, mic funciona, Sign in with Apple OK, audio sem eco

**Automatizado:**
- Unit tests dos handlers de tools (`tools.ts`)
- Unit tests do encoder base64 (chunked, sem stack overflow em buffer de 1MB)
- Unit tests do schedule de playback (gapless, interrupção limpa)
- Edge Function tests: `mint-xai-token` rejeita JWT inválido, monta `instructions` correto
- E2E (Playwright PWA): login mock + smoke da Home

## Riscos e mitigações

| Risco | Mitigação |
|---|---|
| Latência do xAI Realtime ruim no Brasil (datacenter `us-east-1`) | Medir P50/P95 em São Paulo; se >800ms first audio, considerar Pipecat ou LiveKit edge |
| Custo xAI escala com uso | Limite hard de 25min/sessão + cap de N sessões/dia/usuário (configurável); alertas de billing |
| App Store rejeitar (sem clear value vs Duolingo) | Posicionar como **conversation practice** (gap claro vs Duolingo); demo video focando em correção em tempo real |
| AudioWorklet edge cases no Capacitor WebView | Testar cedo no TestFlight (não confiar só em Safari desktop) |
| Aluno frustrado no onboarding | Calibração de 90s tem fallback de pular ("usar declared_level") se Emily não chamar set_level |
| Privacy concerns com gravação | Nunca persistir áudio; banner claro no /onboarding/welcome explicando |

## Fora do escopo / V1.1+

- **WhatsApp** (Calling API quando Meta liberar)
- **Streak / push notifications / gamificação**
- **Paywall** (Stripe ou IAP)
- **Cenários gerados sob demanda** ("quero praticar entrevista pra Google")
- **Background mode iOS** (VOIP capability)
- **Análise de pronúncia detalhada** (heatmap de fonemas)
- **Multi-aluno / família**
- **Versão Android** (Capacitor já permite, mas foco em iOS+PWA primeiro)
