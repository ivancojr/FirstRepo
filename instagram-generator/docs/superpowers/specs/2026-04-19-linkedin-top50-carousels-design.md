# Design Spec — LinkedIn Top 50 → Carrosséis Instagram

**Data:** 2026-04-19
**Projeto:** instagram-generator
**Objetivo:** Transformar os 50 melhores posts do dataset de 1000+ posts do LinkedIn em carrosséis para Instagram, reutilizando o pipeline existente de geração.

## Contexto

O projeto `instagram-generator` já possui um pipeline funcional para gerar carrosséis:

- `generate-carousel.js` lê um `carousels.json` (batch mode) e produz slides PNG via Puppeteer.
- Cada entry do batch tem formato: `{ date, theme, linkedin_post, product_cta? }`.
- Templates em `templates/carousel_{dark,light}_{hook,content,cta}.html`.
- O `split-post.js` divide o texto do post em hook + slides de conteúdo + CTA.

O dataset `/Users/Ivan/Downloads/dataset_linkedin-profile-posts_2026-03-20_13-38-01-945_IVAN.json` (~4.5 MB) contém 1000+ posts do perfil LinkedIn do Ivan, incluindo métricas de engajamento (`likes`, `comments`, `shares`), texto (`content`), datas e metadados.

Falta um script de curadoria que selecione os 50 melhores posts e emita o `carousels.json` no formato que o pipeline já entende.

## Decisões de design

Todas as decisões abaixo foram validadas com o usuário no brainstorming:

1. **Critério de seleção:** engajamento ponderado — `likes + 2*comments + 3*shares`.
2. **Filtros de qualidade:** mínimo 400 caracteres de texto, conteúdo próprio (não repost), deduplicação por similaridade de texto.
3. **Tema:** alternância 50/50 dark/light por ordem de rank (25 dark + 25 light intercalados).
4. **Templates light:** criar novas templates `carousel_light_*` como cópia das dark com paleta invertida; preservar as light atuais como variante `colorful` em `templates/variants/`.
5. **Product CTAs:** não auto-preencher; emitir campo auxiliar `mentioned_products: [...]` pro usuário decidir manualmente caso a caso.
6. **Escopo de entrega:** três artefatos — `carousels.json`, `top50-report.md`, novas templates light. A execução do Puppeteer fica a cargo do usuário após revisão.

## Arquitetura

Um único script Node.js novo (`curate-posts.js`) na raiz do projeto.

```
                ┌─────────────────────────────────────┐
                │  dataset_linkedin-profile-posts.json│
                │  (1000+ posts brutos)               │
                └─────────────┬───────────────────────┘
                              │
                              ▼
                     ┌────────────────┐
                     │ curate-posts.js│
                     └────────┬───────┘
                              │
          ┌───────────────────┼───────────────────┐
          ▼                   ▼                   ▼
  carousels.json         top50-report.md      (no generation run)
  (input do batch)       (revisão humana)     usuário executa depois
```

O script **não modifica** o pipeline de geração. Produz apenas o input (`carousels.json`) no formato já suportado, mais um relatório em markdown para revisão humana. O usuário executa a geração quando quiser:

```bash
cd /Users/Ivan/instagram-generator
pnpm run carousel -- --batch carousels.json --output output/top50
```

## Pipeline de curadoria

Dentro de `curate-posts.js`:

```
load JSON → normalize → filter → score → dedup → rank → top 50 → detect products → emit
```

### 1. Normalize

Para cada post do array raiz do dataset, extrair:

```js
{
  id: post.id,
  content: post.content,
  likes: post.engagement?.likes ?? 0,
  comments: post.engagement?.comments ?? 0,
  shares: post.engagement?.shares ?? 0,
  postedAt: post.postedAt?.date,         // ISO string
  linkedinUrl: post.linkedinUrl,
  authorId: post.author?.publicIdentifier,
  hasImages: (post.postImages?.length ?? 0) > 0,
}
```

### 2. Filter

Descarta o post se qualquer condição falhar:

- `content` existe e não-vazio
- `content.length >= 400` (garante material para ~4-6 slides de conteúdo)
- `authorId === "ivancordeirojunior"` (evita reposts e conteúdo de terceiros que possam aparecer)
- `content` não começa com marcadores de repost óbvios (ex: prefixos tipo `"repost:"` ou `"reposted"`)

### 3. Score

```js
engagement = likes + 2 * comments + 3 * shares
```

### 4. Dedup (Jaccard similarity)

Dois posts são considerados duplicados se a similaridade de Jaccard entre seus sets de tokens significativos for `>= 0.55`.

Tokenização:
- lowercase
- remover pontuação e caracteres especiais
- split por whitespace
- descartar stopwords PT-BR básicas (lista curta embutida: `de`, `a`, `o`, `que`, `e`, `do`, `da`, `em`, `um`, `para`, `com`, `não`, `uma`, `os`, `no`, `se`, `na`, `por`, `mais`, `as`, `dos`, `como`, `mas`, `ao`, `ele`, `das`, `à`, `seu`, `sua`, `ou`, `quando`, `muito`, `nos`, `já`, `eu`, `também`, `só`, `pelo`, `pela`, `até`, `isso`, `ela`, `entre`, `depois`, `sem`, `mesmo`, `aos`, `seus`, `quem`, `nas`, `me`, `esse`, `eles`, `você`, `essa`, `num`, `nem`, `suas`, `meu`, `às`, `minha`, `numa`, `pelos`, `elas`, `qual`, `nós`, `lhe`, `deles`, `essas`, `esses`, `pelas`, `este`, `dele`, `tu`, `te`, `vocês`, `vos`, `lhes`, `meus`, `minhas`, `teu`, `tua`, `teus`, `tuas`, `nosso`, `nossa`, `nossos`, `nossas`)
- filtrar tokens com length < 3

Jaccard:
```js
jaccard(A, B) = |A ∩ B| / |A ∪ B|
```

Algoritmo de dedup:
1. Ordenar posts por engagement desc (posts de maior engagement são "canônicos").
2. Para cada post na ordem, comparar contra todos os já aceitos. Se Jaccard >= 0.55 com algum aceito, descartar. Senão, aceitar.
3. Complexidade: O(n²) — aceitável para n ≤ 1500.

Threshold 0.55 escolhido empiricamente: captura anúncios repetidos do mesmo lançamento sem confundir dois posts sobre o mesmo tema com argumentação diferente. Ajustável se o resultado vier com duplicatas ou com posts válidos sendo removidos.

### 5. Rank

Ordenar os posts aceitos por `engagement` desc.

### 6. Top 50

Slice(0, 50). Se após filtros/dedup sobrarem menos de 50, emitir aviso e usar todos os disponíveis.

### 7. Detectar produtos mencionados

Lista fixa de produtos Marfin:

```js
const PRODUCTS = [
  "WordzAI", "Wordz", "Rankz", "Postz", "Statz",
  "Emily", "Marfin", "Design as a Service"
];
```

Para cada post, regex word-boundary case-insensitive por produto. Resultado: array de nomes detectados, sem duplicatas. Ordem preservada (primeira ocorrência no texto).

Nota: `Marfin` aparece com altíssima frequência (é a marca mãe). Considerar se remover ou manter — manter por enquanto, o usuário filtra visualmente no relatório.

### 8. Assign theme

Iterar sobre o top 50 por ordem de rank:
- índice par (0, 2, 4, ...) → `theme: "dark"` (25 posts)
- índice ímpar (1, 3, 5, ...) → `theme: "light"` (25 posts)

Resultado: temas intercalados na ordem de engajamento.

## Templates light (inversão de cor)

### Estado atual

- `templates/carousel_dark_{hook,content,cta}.html` — templates principais, design usado hoje.
- `templates/carousel_light_{hook,content,cta}.html` — templates com **layout completamente diferente** (badge vermelho `#E94560`, avatar "IC", swipe hint, progress bar). **Não** são inversões de cor.

### Mudanças

1. **Preservar light atuais como variante:**
   - `templates/carousel_light_hook.html` → `templates/variants/carousel_light_hook_colorful.html`
   - `templates/carousel_light_content.html` → `templates/variants/carousel_light_content_colorful.html`
   - `templates/carousel_light_cta.html` → `templates/variants/carousel_light_cta_colorful.html`
   - Invocáveis via `--variant colorful` quando desejado.

2. **Criar novas light por inversão de cor das dark:** copiar os 3 arquivos `carousel_dark_*.html` e aplicar substituições de cor na seção `:root` e em qualquer cor hardcoded do CSS.

### Mapa de substituição de cores (dark → light)

| Role | Dark | Light |
|---|---|---|
| Background principal | `#0A0A0A` | `#FAFAFA` |
| Texto principal (brand, hook, name) | `#FFFFFF` | `#0A0A0A` |
| Texto secundário (category, handle, site) | `#555555` / `#666666` | `#999999` / `#888888` |
| Outras cores hardcoded (`#FFFFFF`) | `#FFFFFF` | `#0A0A0A` |

Processo de implementação:
1. Ler `carousel_dark_hook.html`, `carousel_dark_content.html`, `carousel_dark_cta.html` na íntegra.
2. Para cada arquivo, aplicar substituições de cor usando **placeholders temporários** para evitar double-replace (ex: se `#FFFFFF` virar `#0A0A0A` numa passada, a próxima passada transformaria tudo em `#FAFAFA`). Ordem exata:
   - Passo 1: `#FFFFFF` → `__LIGHT_FG__`
   - Passo 2: `#0A0A0A` → `__LIGHT_BG__`
   - Passo 3: `#555555` → `#999999`
   - Passo 4: `#666666` → `#888888`
   - Passo 5: `__LIGHT_FG__` → `#0A0A0A`
   - Passo 6: `__LIGHT_BG__` → `#FAFAFA`
   - Substituições case-insensitive (dataset CSS pode usar `#ffffff` ou `#FFFFFF`).
3. Inspecionar elementos que usam borda ou linha (se houver): bordas dark tipo `#222` viram `#E5E5E5`. Mapear 1-a-1 durante implementação revisando o diff visual após conversão automática.
4. Gravar como `templates/carousel_light_{hook,content,cta}.html`.

### Fora de escopo nesta iteração

- Variantes `carousel_light_*_v2` (espelhar `carousel_dark_*_v2`) — deferido; apenas principal agora.

## Formatos de output

### 1. `carousels.json`

Array de entries. Formato compatível com o batch mode atual, com campos extras anotativos:

```json
[
  {
    "date": "2026-03-14",
    "theme": "dark",
    "linkedin_post": "Eu fiz 7 novas contratações para a Marfin...",
    "product_cta": null,
    "mentioned_products": ["Marfin"],
    "engagement_score": 65,
    "linkedin_url": "https://www.linkedin.com/posts/..."
  }
]
```

Campos:
- `date` — `YYYY-MM-DD` extraído de `postedAt.date`.
- `theme` — `"dark"` ou `"light"`, conforme alternância.
- `linkedin_post` — texto integral do post (`content`), sem modificação.
- `product_cta` — sempre `null`. Usuário preenche manualmente quando fizer sentido.
- `mentioned_products` — array de strings, pode ser vazio. **Ignorado** pelo `generate-carousel.js` atual.
- `engagement_score` — número inteiro. **Ignorado** pelo gerador; serve pra referência humana.
- `linkedin_url` — URL original. **Ignorado** pelo gerador.

Nota de compatibilidade: `generate-carousel.js` lê apenas `date`, `theme`, `linkedin_post`, `product_cta` (e opcionalmente `variant`). Campos adicionais são ignorados sem erro (comportamento padrão de `JSON.parse` + acesso por chave).

### 2. `top50-report.md`

Relatório em markdown pra revisão humana antes de rodar a geração:

```markdown
# Top 50 Posts — Carrosséis

**Gerado em:** 2026-04-19
**Dataset:** dataset_linkedin-profile-posts_2026-03-20_13-38-01-945_IVAN.json

## Estatísticas

- Total no dataset: 1247
- Após filtros (min 400 chars, autor, content ok): 483
- Após dedup (Jaccard >= 0.55): 312
- Selecionados (top 50 por engagement): 50
- Distribuição de tema: 25 dark, 25 light
- Produtos mais mencionados: Marfin (18), WordzAI (12), Rankz (7), Postz (4)

---

### #1 · Score 847 · dark · 2026-03-14

**Engagement:** 312 likes · 87 comments · 12 shares
**Produtos mencionados:** Marfin
**URL:** https://www.linkedin.com/posts/...

> Eu fiz 7 novas contratações para a Marfin nesse mês.
>
> Mas eles são meio burros.
>
> Precisam de muita instrução, muito contexto...
> *(primeiros ~400 chars)*

---

### #2 · Score 721 · light · 2026-03-27

...
```

Uso do relatório: identificar rapidamente o que foi selecionado, decidir se quer trocar tema de algum, marcar quais merecem `product_cta`, remover entries que não ficaram bons.

### 3. Backup

Antes de sobrescrever `carousels.json`:
- Se existir e não for o arquivo recém-gerado, salvar cópia como `carousels.example.json`.
- Idempotente: se `carousels.example.json` já existir, não sobrescrever.

## Estrutura de arquivos resultante

```
instagram-generator/
├── curate-posts.js            (novo)
├── carousels.json             (reescrito com os 50 posts)
├── carousels.example.json     (backup dos 2 exemplos atuais)
├── top50-report.md            (novo)
├── generate-carousel.js       (sem mudanças)
├── batch.js                   (sem mudanças)
├── split-post.js              (sem mudanças)
├── templates/
│   ├── carousel_dark_*.html         (sem mudanças)
│   ├── carousel_light_hook.html     (novo — inversão da dark)
│   ├── carousel_light_content.html  (novo — inversão da dark)
│   ├── carousel_light_cta.html      (novo — inversão da dark)
│   └── variants/
│       ├── carousel_dark_*_v2.html                  (sem mudanças)
│       ├── carousel_light_hook_colorful.html        (movido da raiz templates/)
│       ├── carousel_light_content_colorful.html     (movido da raiz templates/)
│       └── carousel_light_cta_colorful.html         (movido da raiz templates/)
└── docs/superpowers/specs/
    └── 2026-04-19-linkedin-top50-carousels-design.md   (este spec)
```

## CLI e configuração

`curate-posts.js` aceita flags:

```bash
node curate-posts.js \
  --input /caminho/para/dataset.json \
  --limit 50 \
  --min-chars 400 \
  --dedup-threshold 0.55 \
  --output-json carousels.json \
  --output-report top50-report.md
```

Todos opcionais, com defaults:
- `--input`: `/Users/Ivan/Downloads/dataset_linkedin-profile-posts_2026-03-20_13-38-01-945_IVAN.json`
- `--limit`: `50`
- `--min-chars`: `400`
- `--dedup-threshold`: `0.55`
- `--output-json`: `carousels.json` (relativo ao cwd)
- `--output-report`: `top50-report.md` (relativo ao cwd)

## Tratamento de erros

- Se o dataset não existir → erro claro com o path esperado, `exit 1`.
- Se o JSON não for parseável → erro de parse, `exit 1`.
- Se após filtros houver menos de `limit` posts → avisar no stdout e usar todos disponíveis.
- Se não houver nenhum post após filtros → erro, `exit 1`.

## Critérios de sucesso

1. `node curate-posts.js` roda sem erros e produz `carousels.json` e `top50-report.md` no diretório atual.
2. `carousels.json` contém exatamente 50 entries, alternando dark/light.
3. Cada entry tem `date`, `theme`, `linkedin_post` não-vazio, `product_cta: null`, `mentioned_products` (array), `engagement_score` (número), `linkedin_url`.
4. `top50-report.md` contém estatísticas de funil (total → filtrado → deduplicado → selecionado) e uma entry por post.
5. `pnpm run carousel -- --batch carousels.json --output output/top50` roda sem erro (smoke test — não precisa gerar os 50, basta confirmar que lê o formato).
6. Rodar a geração de **um** carrossel com `theme: "light"` produz slides com background claro e texto escuro, layout idêntico ao dark exceto pela paleta.

## Fora de escopo

- Execução do Puppeteer para os 50 carrosséis (usuário roda quando quiser).
- Variantes `_v2` light.
- Upload automático dos carrosséis pro Postz/Instagram.
- Seleção manual/editorial dos 50 (abordagem é puramente algorítmica).
- Detecção de produtos fora da lista fixa.
- Análise semântica profunda de dedup (LLM/embeddings) — Jaccard é suficiente.
