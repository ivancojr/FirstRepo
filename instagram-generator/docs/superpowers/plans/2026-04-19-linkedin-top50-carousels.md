# LinkedIn Top 50 → Carrosséis — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Curate the 50 best posts from a LinkedIn dataset (~1000 posts) into the batch format consumed by `generate-carousel.js`, plus invert the dark Instagram templates to produce a matching light theme.

**Architecture:** Pure-function library (`curate-lib.js`) holds all curation logic (tokenize, jaccard, dedupe, product detection, scoring). Thin CLI (`curate-posts.js`) parses argv, loads the dataset, orchestrates the pipeline, writes `carousels.json` + `top50-report.md`. Separate one-shot `build-light-templates.js` regenerates the 3 light HTML templates by inverting the dark palette. Node's built-in test runner (`node --test`) handles unit + integration tests.

**Tech Stack:** Node.js 23 (CommonJS), `node:test` runner, `node:assert/strict`, `fs`, `path`. No new runtime dependencies.

**Reference spec:** `docs/superpowers/specs/2026-04-19-linkedin-top50-carousels-design.md`.

---

## File Structure

| Path | Role | Status |
|---|---|---|
| `package.json` | Add scripts: `test`, `curate`, `build-light` | modify |
| `curate-lib.js` | Pure functions: tokenize, jaccard, dedupeByJaccard, detectProducts, scoreEngagement, normalizePost, filterPosts, assignThemes, buildReport | new |
| `curate-posts.js` | CLI orchestrator: argv, load dataset, pipeline, write outputs | new |
| `build-light-templates.js` | One-shot: read dark templates, apply color inversion, write light templates | new |
| `test/curate-lib.test.js` | Unit tests for all curate-lib exports | new |
| `test/build-light-templates.test.js` | Unit test for `invertPalette` color substitution | new |
| `test/curate-posts.integration.test.js` | E2E test using fixture dataset | new |
| `test/fixtures/mini-dataset.json` | Hand-crafted 10-post fixture for integration test | new |
| `templates/variants/carousel_light_hook_colorful.html` | Renamed from `templates/carousel_light_hook.html` | moved |
| `templates/variants/carousel_light_content_colorful.html` | Renamed from `templates/carousel_light_content.html` | moved |
| `templates/variants/carousel_light_cta_colorful.html` | Renamed from `templates/carousel_light_cta.html` | moved |
| `templates/carousel_light_hook.html` | Color-inverted copy of `carousel_dark_hook.html` | new |
| `templates/carousel_light_content.html` | Color-inverted copy of `carousel_dark_content.html` | new |
| `templates/carousel_light_cta.html` | Color-inverted copy of `carousel_dark_cta.html` | new |
| `carousels.example.json` | Backup of current `carousels.json` (2 sample entries) | new |
| `carousels.json` | Regenerated with 50 curated posts | overwrite |
| `top50-report.md` | Human-readable report of selected posts | new |

### Complete color inversion map (verified against the 3 dark templates)

| Dark value | Light value | Notes |
|---|---|---|
| `#0A0A0A` | `#FAFAFA` | background |
| `#FFFFFF` | `#0A0A0A` | primary text |
| `#D4D4D4` | `#2B2B2B` | body color (strict inversion 255-0xD4) |
| `#555555` | `#AAAAAA` | muted small text (strict inversion) |
| `#666666` | `#999999` | handle/site color (strict inversion) |
| `#888888` | `#777777` | cta-handle (strict inversion) |
| `rgba(255, 255, 255, 0.15)` | `rgba(0, 0, 0, 0.15)` | progress track |
| `rgba(255, 255, 255, 0.2)` | `rgba(0, 0, 0, 0.2)` | product-cta border |

All hex substitutions are case-insensitive (templates may use `#ffffff` in some places). RGBA substitution targets only `rgba(255, 255, 255, …)`; no RGB variants appear in the dark templates.

---

## Task 1: Setup test scaffolding

**Files:**
- Modify: `/Users/Ivan/instagram-generator/package.json`
- Create: `/Users/Ivan/instagram-generator/test/` (directory)

- [ ] **Step 1: Add scripts to package.json**

Edit `package.json` — replace the `scripts` block:

```json
{
  "name": "instagram-generator",
  "version": "1.0.0",
  "description": "Gerador de peças visuais para Instagram - estilo minimalista @thealanhong",
  "scripts": {
    "generate": "node generate.js",
    "batch": "node batch.js",
    "carousel": "node generate-carousel.js",
    "editor": "node editor/server.js",
    "curate": "node curate-posts.js",
    "build-light": "node build-light-templates.js",
    "test": "node --test test/"
  },
  "dependencies": {
    "express": "^4.22.1",
    "puppeteer": "^24.0.0",
    "sharp": "^0.33.0"
  }
}
```

- [ ] **Step 2: Create test directory and fixtures subdir**

```bash
cd /Users/Ivan/instagram-generator
mkdir -p test/fixtures
```

- [ ] **Step 3: Verify Node test runner works**

Run from repo root:
```bash
cd /Users/Ivan/instagram-generator && node --test test/ 2>&1 | tail -5
```

Expected: something like `tests 0` / `pass 0` / `# duration_ms` (runner works, no tests yet).

- [ ] **Step 4: Commit**

```bash
cd /Users/Ivan
git add instagram-generator/package.json
git commit -m "chore(instagram-generator): add test runner and curate/build-light scripts"
```

---

## Task 2: Move existing light templates to variants (rename)

**Files:**
- Move: `templates/carousel_light_hook.html` → `templates/variants/carousel_light_hook_colorful.html`
- Move: `templates/carousel_light_content.html` → `templates/variants/carousel_light_content_colorful.html`
- Move: `templates/carousel_light_cta.html` → `templates/variants/carousel_light_cta_colorful.html`

- [ ] **Step 1: Verify nothing else in the codebase references the existing light templates by path**

Run:
```bash
cd /Users/Ivan/instagram-generator
grep -rn "carousel_light" --include='*.js' --include='*.html' --exclude-dir=node_modules .
```

Expected: only mentions inside `generate-carousel.js` (which uses `theme` variable, not a hardcoded path) and inside templates referencing themselves. No script hardcodes `carousel_light_hook.html` etc.

- [ ] **Step 2: Move the three files**

```bash
cd /Users/Ivan/instagram-generator
git mv templates/carousel_light_hook.html    templates/variants/carousel_light_hook_colorful.html
git mv templates/carousel_light_content.html templates/variants/carousel_light_content_colorful.html
git mv templates/carousel_light_cta.html     templates/variants/carousel_light_cta_colorful.html
```

- [ ] **Step 3: Verify the variant resolver will find them**

The resolver in `generate-carousel.js` builds `${VARIANTS_DIR}/${templateName}_${variantId}.html`. With `templateName="carousel_light_hook"` and `variantId="colorful"`, the resolved path is `templates/variants/carousel_light_hook_colorful.html`. ✅ Matches.

```bash
cd /Users/Ivan/instagram-generator
ls templates/variants/ | grep colorful
```

Expected: 3 files listed.

- [ ] **Step 4: Commit**

```bash
cd /Users/Ivan
git add -A instagram-generator/templates/
git commit -m "refactor(instagram-generator): move existing light templates to variants/*_colorful"
```

---

## Task 3: Build-light-templates — invertPalette function (TDD)

**Files:**
- Create: `test/build-light-templates.test.js`
- Create: `build-light-templates.js`

- [ ] **Step 1: Write failing unit test for `invertPalette`**

Create `/Users/Ivan/instagram-generator/test/build-light-templates.test.js`:

```javascript
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { invertPalette } = require('../build-light-templates.js');

test('invertPalette swaps background and primary text', () => {
  const input = `body { background: #0A0A0A; color: #FFFFFF; }`;
  const expected = `body { background: #FAFAFA; color: #0A0A0A; }`;
  assert.equal(invertPalette(input), expected);
});

test('invertPalette handles lowercase hex without double-replacing', () => {
  const input = `.x { color: #ffffff; background: #0a0a0a; }`;
  const expected = `.x { color: #0A0A0A; background: #FAFAFA; }`;
  assert.equal(invertPalette(input), expected);
});

test('invertPalette inverts mid-gray tones (strict 255-n)', () => {
  const input = `a { color: #555555; } b { color: #666666; } c { color: #888888; } d { color: #D4D4D4; }`;
  const expected = `a { color: #AAAAAA; } b { color: #999999; } c { color: #777777; } d { color: #2B2B2B; }`;
  assert.equal(invertPalette(input), expected);
});

test('invertPalette converts rgba white to rgba black preserving alpha', () => {
  const input = `div { border: 1px solid rgba(255, 255, 255, 0.2); background: rgba(255, 255, 255, 0.15); }`;
  const expected = `div { border: 1px solid rgba(0, 0, 0, 0.2); background: rgba(0, 0, 0, 0.15); }`;
  assert.equal(invertPalette(input), expected);
});

test('invertPalette leaves unrelated colors untouched', () => {
  const input = `.brand { color: #E94560; } .ok { color: #10B981; }`;
  assert.equal(invertPalette(input), input);
});

test('invertPalette preserves non-CSS content (HTML markup)', () => {
  const input = `<div class="brand">MARFIN</div>\n<span>#FFFFFF is a hex</span>`;
  // #FFFFFF inside text also gets swapped — that's intentional, templates have no such literal text
  const expected = `<div class="brand">MARFIN</div>\n<span>#0A0A0A is a hex</span>`;
  assert.equal(invertPalette(input), expected);
});
```

- [ ] **Step 2: Run the test and confirm it fails**

```bash
cd /Users/Ivan/instagram-generator
node --test test/build-light-templates.test.js 2>&1 | tail -20
```

Expected: test file errors on `Cannot find module '../build-light-templates.js'` (the module doesn't exist yet).

- [ ] **Step 3: Implement `invertPalette` in build-light-templates.js**

Create `/Users/Ivan/instagram-generator/build-light-templates.js`:

```javascript
const fs = require('fs');
const path = require('path');

const TEMPLATES_DIR = path.join(__dirname, 'templates');

// Ordered replacement pairs: use placeholders to avoid double-replace.
// Each entry is [pattern, placeholder, finalValue]. Pass 1 replaces pattern->placeholder, pass 2 replaces placeholder->finalValue.
// Patterns are case-insensitive via regex; finalValues use uppercase hex.
const COLOR_PAIRS = [
  // Primary text white -> dark
  [/#FFFFFF/gi, '__LIGHT_TEXT__', '#0A0A0A'],
  // Background dark -> light
  [/#0A0A0A/gi, '__LIGHT_BG__', '#FAFAFA'],
  // Mid grays (strict 255-n inversion)
  [/#555555/gi, '__GRAY_55__', '#AAAAAA'],
  [/#666666/gi, '__GRAY_66__', '#999999'],
  [/#888888/gi, '__GRAY_88__', '#777777'],
  [/#D4D4D4/gi, '__GRAY_D4__', '#2B2B2B'],
  // rgba white -> rgba black (capture and preserve whatever alpha is given)
  [/rgba\(\s*255\s*,\s*255\s*,\s*255\s*,\s*([\d.]+)\s*\)/gi, '__RGBA_BLACK__($1)', null],
];

function invertPalette(css) {
  let out = css;
  // Pass 1: pattern -> placeholder
  for (const [pattern, placeholder] of COLOR_PAIRS) {
    if (placeholder === '__RGBA_BLACK__($1)') {
      out = out.replace(pattern, (_match, alpha) => `__RGBA_BLACK_${alpha}__`);
    } else {
      out = out.replace(pattern, placeholder);
    }
  }
  // Pass 2: placeholder -> final value
  for (const [, placeholder, finalValue] of COLOR_PAIRS) {
    if (finalValue === null) continue;
    out = out.split(placeholder).join(finalValue);
  }
  // rgba black placeholders (alpha inlined)
  out = out.replace(/__RGBA_BLACK_([\d.]+)__/g, (_m, alpha) => `rgba(0, 0, 0, ${alpha})`);
  return out;
}

function buildLightTemplates() {
  const pairs = [
    ['carousel_dark_hook.html', 'carousel_light_hook.html'],
    ['carousel_dark_content.html', 'carousel_light_content.html'],
    ['carousel_dark_cta.html', 'carousel_light_cta.html'],
  ];

  for (const [src, dst] of pairs) {
    const srcPath = path.join(TEMPLATES_DIR, src);
    const dstPath = path.join(TEMPLATES_DIR, dst);
    const dark = fs.readFileSync(srcPath, 'utf-8');
    const light = invertPalette(dark);
    fs.writeFileSync(dstPath, light);
    console.log(`  ${src} -> ${dst}`);
  }
}

if (require.main === module) {
  console.log('Building light templates from dark originals...');
  buildLightTemplates();
  console.log('Done.');
}

module.exports = { invertPalette, buildLightTemplates };
```

- [ ] **Step 4: Run the test again and confirm it passes**

```bash
cd /Users/Ivan/instagram-generator
node --test test/build-light-templates.test.js 2>&1 | tail -20
```

Expected: `tests 6` / `pass 6` / `fail 0`.

- [ ] **Step 5: Commit**

```bash
cd /Users/Ivan
git add instagram-generator/build-light-templates.js instagram-generator/test/build-light-templates.test.js
git commit -m "feat(instagram-generator): add invertPalette helper with unit tests"
```

---

## Task 4: Generate the 3 new light templates

**Files:**
- Create: `templates/carousel_light_hook.html`
- Create: `templates/carousel_light_content.html`
- Create: `templates/carousel_light_cta.html`

- [ ] **Step 1: Run the build script**

```bash
cd /Users/Ivan/instagram-generator
node build-light-templates.js
```

Expected stdout:
```
Building light templates from dark originals...
  carousel_dark_hook.html -> carousel_light_hook.html
  carousel_dark_content.html -> carousel_light_content.html
  carousel_dark_cta.html -> carousel_light_cta.html
Done.
```

- [ ] **Step 2: Verify the three files exist and contain the expected colors**

```bash
cd /Users/Ivan/instagram-generator
ls -la templates/carousel_light_*.html
grep -l '#FAFAFA' templates/carousel_light_*.html | wc -l
grep -L '#0A0A0A' templates/carousel_light_*.html
```

Expected: 3 files listed; all 3 contain `#FAFAFA`; all 3 contain `#0A0A0A` (as text color) — so the `grep -L` (files without match) output should be empty.

- [ ] **Step 3: Smoke render one light slide via the existing pipeline**

Pick any short post text and run:

```bash
cd /Users/Ivan/instagram-generator
node generate-carousel.js --post "Post de teste para validar o tema light do carrossel. Esse é um parágrafo curto pra servir de conteúdo. Nada importante aqui, só teste visual." --theme light --output output/smoke-light-test
```

Expected: command succeeds; `output/smoke-light-test/` contains `slide-01.png`, `slide-02.png`, etc., all with light background. Open one manually to confirm legibility.

If text is illegible (contrast too low), adjust the mapping in `build-light-templates.js` and re-run Task 4 step 1-2.

- [ ] **Step 4: Commit**

```bash
cd /Users/Ivan
git add instagram-generator/templates/carousel_light_hook.html \
        instagram-generator/templates/carousel_light_content.html \
        instagram-generator/templates/carousel_light_cta.html
git commit -m "feat(instagram-generator): add color-inverted light templates"
```

Do **not** commit `output/smoke-light-test/` (it's in `output/` which should be ignored; if not, add to `.gitignore` in a separate tiny commit).

---

## Task 5: Backup existing carousels.json

**Files:**
- Create: `carousels.example.json` (copy of current `carousels.json`)

- [ ] **Step 1: Copy carousels.json to carousels.example.json**

```bash
cd /Users/Ivan/instagram-generator
cp carousels.json carousels.example.json
```

- [ ] **Step 2: Verify both files exist with same content**

```bash
cd /Users/Ivan/instagram-generator
diff carousels.json carousels.example.json
```

Expected: no output (files identical).

- [ ] **Step 3: Commit**

```bash
cd /Users/Ivan
git add instagram-generator/carousels.example.json
git commit -m "chore(instagram-generator): backup current carousels.json as example"
```

---

## Task 6: curate-lib — tokenize (TDD)

**Files:**
- Create: `curate-lib.js` (or append if exists)
- Create: `test/curate-lib.test.js`

- [ ] **Step 1: Write the failing test**

Create `/Users/Ivan/instagram-generator/test/curate-lib.test.js`:

```javascript
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { tokenize } = require('../curate-lib.js');

test('tokenize lowercases, removes punctuation and stopwords', () => {
  const input = `Eu tenho 87.517.417 impressões no Linkedin. O novo WordzAI me deu essas informações.`;
  const tokens = tokenize(input);
  assert.ok(tokens.includes('tenho'));
  assert.ok(tokens.includes('impressões'));
  assert.ok(tokens.includes('linkedin'));
  assert.ok(tokens.includes('wordzai'));
  assert.ok(tokens.includes('informações'));
  // stopwords excluded
  assert.ok(!tokens.includes('eu'));
  assert.ok(!tokens.includes('no'));
  assert.ok(!tokens.includes('o'));
  assert.ok(!tokens.includes('me'));
});

test('tokenize returns a Set (no duplicates)', () => {
  const input = 'palavra palavra palavra outra';
  const tokens = tokenize(input);
  assert.ok(tokens instanceof Set);
  assert.equal(tokens.size, 2);
});

test('tokenize drops tokens shorter than 3 chars', () => {
  const input = 'ok vi sem tem produto';
  const tokens = tokenize(input);
  assert.ok(!tokens.has('ok'));
  assert.ok(!tokens.has('vi'));
  assert.ok(tokens.has('sem') === false); // actually 'sem' is a stopword too
  assert.ok(tokens.has('tem'));
  assert.ok(tokens.has('produto'));
});

test('tokenize handles empty and null inputs safely', () => {
  assert.deepEqual(tokenize(''), new Set());
  assert.deepEqual(tokenize(null), new Set());
  assert.deepEqual(tokenize(undefined), new Set());
});
```

- [ ] **Step 2: Run the test and confirm it fails**

```bash
cd /Users/Ivan/instagram-generator
node --test test/curate-lib.test.js 2>&1 | tail -10
```

Expected: `Cannot find module '../curate-lib.js'`.

- [ ] **Step 3: Implement `tokenize` in curate-lib.js**

Create `/Users/Ivan/instagram-generator/curate-lib.js`. The stopwords list is restricted to pure grammatical function words: articles, prepositions, pronouns, conjunctions. Verbs like `tem`, `ter`, `ser`, `está` are **excluded** from stopwords because Ivan's posts often hinge on them semantically (`tem 20 produtos`, `ter foco`) and including them would cause false dedup matches.

```javascript
const STOPWORDS_PT = new Set([
  'de', 'a', 'o', 'que', 'e', 'do', 'da', 'em', 'um', 'para', 'com', 'não',
  'uma', 'os', 'no', 'se', 'na', 'por', 'mais', 'as', 'dos', 'como', 'mas',
  'ao', 'ele', 'das', 'à', 'seu', 'sua', 'ou', 'quando', 'muito', 'nos',
  'já', 'eu', 'também', 'só', 'pelo', 'pela', 'até', 'isso', 'ela', 'entre',
  'depois', 'sem', 'mesmo', 'aos', 'seus', 'quem', 'nas', 'me', 'esse',
  'eles', 'você', 'essa', 'num', 'nem', 'suas', 'meu', 'às', 'minha',
  'numa', 'pelos', 'elas', 'qual', 'nós', 'lhe', 'deles', 'essas', 'esses',
  'pelas', 'este', 'dele', 'tu', 'te', 'vocês', 'vos', 'lhes', 'meus',
  'minhas', 'teu', 'tua', 'teus', 'tuas', 'nosso', 'nossa', 'nossos',
  'nossas', 'isto', 'esta',
]);

function tokenize(text) {
  if (!text || typeof text !== 'string') return new Set();
  const cleaned = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 3 && !STOPWORDS_PT.has(t));
  return new Set(cleaned);
}

module.exports = { tokenize };
```

- [ ] **Step 4: Run the test and confirm all 4 cases pass**

```bash
cd /Users/Ivan/instagram-generator
node --test test/curate-lib.test.js 2>&1 | tail -10
```

Expected: 4 tests pass.

- [ ] **Step 5: Commit**

```bash
cd /Users/Ivan
git add instagram-generator/curate-lib.js instagram-generator/test/curate-lib.test.js
git commit -m "feat(instagram-generator): add tokenize (PT stopwords, unicode-aware)"
```

---

## Task 7: curate-lib — jaccard similarity (TDD)

**Files:**
- Modify: `curate-lib.js` (append `jaccard` export)
- Modify: `test/curate-lib.test.js` (append jaccard tests)

- [ ] **Step 1: Append failing tests**

Add to `/Users/Ivan/instagram-generator/test/curate-lib.test.js`:

```javascript
const { jaccard } = require('../curate-lib.js');

test('jaccard returns 1.0 for identical sets', () => {
  const a = new Set(['x', 'y', 'z']);
  const b = new Set(['x', 'y', 'z']);
  assert.equal(jaccard(a, b), 1);
});

test('jaccard returns 0 for disjoint sets', () => {
  const a = new Set(['x', 'y']);
  const b = new Set(['w', 'z']);
  assert.equal(jaccard(a, b), 0);
});

test('jaccard returns 0.5 for sets sharing half the union', () => {
  const a = new Set(['x', 'y']);
  const b = new Set(['y', 'z']);
  // intersection = {y} (1), union = {x,y,z} (3) -> 1/3 ≈ 0.333
  const result = jaccard(a, b);
  assert.ok(Math.abs(result - (1 / 3)) < 1e-9, `got ${result}`);
});

test('jaccard returns 0 for two empty sets (avoid NaN)', () => {
  assert.equal(jaccard(new Set(), new Set()), 0);
});
```

- [ ] **Step 2: Run the test, confirm jaccard tests fail**

```bash
cd /Users/Ivan/instagram-generator
node --test test/curate-lib.test.js 2>&1 | tail -20
```

Expected: tokenize tests pass, jaccard tests fail on `jaccard is not a function` or similar.

- [ ] **Step 3: Implement jaccard**

Append to `/Users/Ivan/instagram-generator/curate-lib.js` (before the `module.exports` line):

```javascript
function jaccard(setA, setB) {
  if (setA.size === 0 && setB.size === 0) return 0;
  let intersection = 0;
  for (const x of setA) if (setB.has(x)) intersection++;
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}
```

Update the exports line to: `module.exports = { tokenize, jaccard };`

- [ ] **Step 4: Run the test and confirm all pass**

```bash
cd /Users/Ivan/instagram-generator
node --test test/curate-lib.test.js 2>&1 | tail -10
```

Expected: all 8 tests pass.

- [ ] **Step 5: Commit**

```bash
cd /Users/Ivan
git add instagram-generator/curate-lib.js instagram-generator/test/curate-lib.test.js
git commit -m "feat(instagram-generator): add jaccard similarity"
```

---

## Task 8: curate-lib — dedupeByJaccard (TDD)

**Files:**
- Modify: `curate-lib.js` (append `dedupeByJaccard`)
- Modify: `test/curate-lib.test.js` (append tests)

- [ ] **Step 1: Append failing tests**

Add to `test/curate-lib.test.js`:

```javascript
const { dedupeByJaccard } = require('../curate-lib.js');

test('dedupeByJaccard keeps unique posts', () => {
  const posts = [
    { id: '1', content: 'growth marketing linkedin estratégia' },
    { id: '2', content: 'contratação demissão gestão time' },
    { id: '3', content: 'produto startup venture builder' },
  ];
  const result = dedupeByJaccard(posts, 0.55);
  assert.equal(result.length, 3);
  assert.deepEqual(result.map((p) => p.id), ['1', '2', '3']);
});

test('dedupeByJaccard drops near-duplicates, keeping first encountered', () => {
  const posts = [
    { id: '1', content: 'lançamos o WordzAI novo hub de conteúdo para linkedin com ia generativa' },
    { id: '2', content: 'o novo WordzAI é um hub de conteúdo para linkedin com ia' },
    { id: '3', content: 'totalmente diferente sobre finanças pessoais e planejamento' },
  ];
  const result = dedupeByJaccard(posts, 0.55);
  // posts 1 and 2 have high overlap -> keep only the first (as passed in order)
  const ids = result.map((p) => p.id).sort();
  assert.deepEqual(ids, ['1', '3']);
});

test('dedupeByJaccard respects threshold (lower threshold drops more)', () => {
  const posts = [
    { id: '1', content: 'growth marketing linkedin estratégia conteúdo viral' },
    { id: '2', content: 'linkedin estratégia conteúdo marketing diferente cenário' },
  ];
  // At threshold 0.1 they are considered dupes; at 0.9 they are not.
  assert.equal(dedupeByJaccard(posts, 0.1).length, 1);
  assert.equal(dedupeByJaccard(posts, 0.9).length, 2);
});

test('dedupeByJaccard preserves input order for survivors', () => {
  const posts = [
    { id: 'a', content: 'growth linkedin estratégia' },
    { id: 'b', content: 'produto startup venture' },
    { id: 'c', content: 'growth linkedin estratégia conteúdo viral mesma pegada' },
  ];
  const result = dedupeByJaccard(posts, 0.5);
  // 'a' and 'c' overlap; 'a' is earlier so kept. Output: [a, b]
  assert.deepEqual(result.map((p) => p.id), ['a', 'b']);
});
```

- [ ] **Step 2: Run and confirm the 4 new tests fail**

```bash
cd /Users/Ivan/instagram-generator
node --test test/curate-lib.test.js 2>&1 | tail -15
```

- [ ] **Step 3: Implement dedupeByJaccard**

Append to `curate-lib.js` (before `module.exports`):

```javascript
function dedupeByJaccard(posts, threshold = 0.55) {
  const accepted = [];
  const acceptedTokens = [];
  for (const post of posts) {
    const tokens = tokenize(post.content);
    let isDup = false;
    for (const tks of acceptedTokens) {
      if (jaccard(tokens, tks) >= threshold) {
        isDup = true;
        break;
      }
    }
    if (!isDup) {
      accepted.push(post);
      acceptedTokens.push(tokens);
    }
  }
  return accepted;
}
```

Update exports: `module.exports = { tokenize, jaccard, dedupeByJaccard };`

- [ ] **Step 4: Run tests**

```bash
cd /Users/Ivan/instagram-generator
node --test test/curate-lib.test.js 2>&1 | tail -10
```

Expected: all 12 tests pass.

- [ ] **Step 5: Commit**

```bash
cd /Users/Ivan
git add instagram-generator/curate-lib.js instagram-generator/test/curate-lib.test.js
git commit -m "feat(instagram-generator): add Jaccard-based post deduplication"
```

---

## Task 9: curate-lib — detectProducts (TDD)

**Files:**
- Modify: `curate-lib.js`
- Modify: `test/curate-lib.test.js`

- [ ] **Step 1: Append failing tests**

Add to `test/curate-lib.test.js`:

```javascript
const { detectProducts } = require('../curate-lib.js');

test('detectProducts returns empty array when no product mentioned', () => {
  assert.deepEqual(detectProducts('Post sobre liderança e time sem menção a produtos.'), []);
});

test('detectProducts picks up WordzAI case-insensitively', () => {
  assert.deepEqual(detectProducts('o novo wordzai me deu os dados do linkedin'), ['WordzAI']);
});

test('detectProducts does not confuse Wordz and WordzAI (prefers WordzAI when both patterns match the same token)', () => {
  // "WordzAI" contains "Wordz"; both patterns match the string. Expected: WordzAI wins for this token.
  assert.deepEqual(detectProducts('WordzAI é top'), ['WordzAI']);
});

test('detectProducts finds multiple distinct products in order of first appearance', () => {
  const text = 'No Rankz eu vejo SEO, no Postz agendo posts, e o Wordz escreve tudo.';
  assert.deepEqual(detectProducts(text), ['Rankz', 'Postz', 'Wordz']);
});

test('detectProducts matches word boundaries (not substrings inside other words)', () => {
  // "WordzCity" should NOT trigger Wordz
  assert.deepEqual(detectProducts('fui para WordzCity ontem'), []);
});

test('detectProducts returns Marfin and handles multi-word "Design as a Service"', () => {
  const text = 'A Marfin tem nosso Design as a Service desde 2020.';
  const result = detectProducts(text);
  assert.ok(result.includes('Marfin'));
  assert.ok(result.includes('Design as a Service'));
});
```

- [ ] **Step 2: Run tests, confirm new ones fail**

```bash
cd /Users/Ivan/instagram-generator
node --test test/curate-lib.test.js 2>&1 | tail -10
```

- [ ] **Step 3: Implement detectProducts**

Append to `curate-lib.js`:

```javascript
// Longer names first so Wordz does not shadow WordzAI, etc.
const PRODUCTS = [
  'WordzAI',
  'Design as a Service',
  'Wordz',
  'Rankz',
  'Postz',
  'Statz',
  'Emily',
  'Marfin',
];

function detectProducts(text) {
  if (!text || typeof text !== 'string') return [];
  const found = new Map(); // name -> first-match index
  for (const name of PRODUCTS) {
    // Word-boundary, case-insensitive, escape for multi-word names.
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
    const re = new RegExp(`\\b${escaped}\\b`, 'i');
    const match = text.match(re);
    if (match) {
      // Check that this match isn't already covered by a longer name we already accepted
      // at the same position. Since PRODUCTS is ordered longest-first, if we've already
      // captured WordzAI, don't capture Wordz at the same index.
      const idx = match.index;
      let overlaps = false;
      for (const [otherName, otherIdx] of found.entries()) {
        if (otherIdx === idx && otherName.toLowerCase().includes(name.toLowerCase())) {
          overlaps = true;
          break;
        }
        // Also: if the existing match range contains this one
        const otherEnd = otherIdx + otherName.length;
        if (idx >= otherIdx && idx < otherEnd) {
          overlaps = true;
          break;
        }
      }
      if (!overlaps) found.set(name, idx);
    }
  }
  return [...found.entries()]
    .sort((a, b) => a[1] - b[1])
    .map(([name]) => name);
}
```

Update exports: `module.exports = { tokenize, jaccard, dedupeByJaccard, detectProducts };`

- [ ] **Step 4: Run tests**

```bash
cd /Users/Ivan/instagram-generator
node --test test/curate-lib.test.js 2>&1 | tail -10
```

Expected: all 18 tests pass.

- [ ] **Step 5: Commit**

```bash
cd /Users/Ivan
git add instagram-generator/curate-lib.js instagram-generator/test/curate-lib.test.js
git commit -m "feat(instagram-generator): add detectProducts with word-boundary matching"
```

---

## Task 10: curate-lib — normalizePost, filterPost, scoreEngagement, assignThemes (TDD)

**Files:**
- Modify: `curate-lib.js`
- Modify: `test/curate-lib.test.js`

- [ ] **Step 1: Append failing tests**

Add to `test/curate-lib.test.js`:

```javascript
const {
  normalizePost,
  filterPost,
  scoreEngagement,
  assignThemes,
} = require('../curate-lib.js');

test('normalizePost extracts fields with sensible defaults', () => {
  const raw = {
    id: '123',
    content: 'texto',
    linkedinUrl: 'https://ln/1',
    author: { publicIdentifier: 'ivancordeirojunior' },
    engagement: { likes: 10, comments: 3, shares: 1 },
    postedAt: { date: '2026-03-14T14:20:20.536Z' },
    postImages: [{}, {}],
  };
  const norm = normalizePost(raw);
  assert.equal(norm.id, '123');
  assert.equal(norm.content, 'texto');
  assert.equal(norm.likes, 10);
  assert.equal(norm.comments, 3);
  assert.equal(norm.shares, 1);
  assert.equal(norm.postedAt, '2026-03-14T14:20:20.536Z');
  assert.equal(norm.dateISO, '2026-03-14');
  assert.equal(norm.authorId, 'ivancordeirojunior');
  assert.equal(norm.hasImages, true);
  assert.equal(norm.linkedinUrl, 'https://ln/1');
});

test('normalizePost fills missing engagement with zeros', () => {
  const norm = normalizePost({ id: 'x', content: 't', author: {}, postedAt: {} });
  assert.equal(norm.likes, 0);
  assert.equal(norm.comments, 0);
  assert.equal(norm.shares, 0);
  assert.equal(norm.hasImages, false);
  assert.equal(norm.dateISO, null);
});

test('filterPost rejects short content', () => {
  const short = normalizePost({ id: 'x', content: 'oi', author: { publicIdentifier: 'ivancordeirojunior' }, postedAt: {} });
  assert.equal(filterPost(short, { minChars: 400 }), false);
});

test('filterPost rejects posts from other authors', () => {
  const long = 'a'.repeat(500);
  const post = normalizePost({ id: 'x', content: long, author: { publicIdentifier: 'alguemoutro' }, postedAt: {} });
  assert.equal(filterPost(post, { minChars: 400 }), false);
});

test('filterPost accepts well-formed long posts from the author', () => {
  const long = 'a'.repeat(500);
  const post = normalizePost({ id: 'x', content: long, author: { publicIdentifier: 'ivancordeirojunior' }, postedAt: {} });
  assert.equal(filterPost(post, { minChars: 400 }), true);
});

test('filterPost rejects reposts by textual prefix', () => {
  const content = 'repost: ' + 'a'.repeat(500);
  const post = normalizePost({ id: 'x', content, author: { publicIdentifier: 'ivancordeirojunior' }, postedAt: {} });
  assert.equal(filterPost(post, { minChars: 400 }), false);
});

test('scoreEngagement applies weights 1/2/3', () => {
  assert.equal(scoreEngagement({ likes: 10, comments: 3, shares: 1 }), 10 + 6 + 3);
  assert.equal(scoreEngagement({ likes: 0, comments: 0, shares: 0 }), 0);
});

test('assignThemes alternates dark (index 0,2,...) and light (1,3,...)', () => {
  const input = [{ id: '1' }, { id: '2' }, { id: '3' }, { id: '4' }];
  const out = assignThemes(input);
  assert.deepEqual(out.map((p) => p.theme), ['dark', 'light', 'dark', 'light']);
});
```

- [ ] **Step 2: Run and confirm failures**

- [ ] **Step 3: Implement the four functions**

Append to `curate-lib.js`:

```javascript
function normalizePost(raw) {
  const postedAt = raw.postedAt?.date ?? null;
  const dateISO = postedAt ? postedAt.substring(0, 10) : null;
  return {
    id: raw.id,
    content: raw.content ?? '',
    likes: raw.engagement?.likes ?? 0,
    comments: raw.engagement?.comments ?? 0,
    shares: raw.engagement?.shares ?? 0,
    postedAt,
    dateISO,
    linkedinUrl: raw.linkedinUrl ?? null,
    authorId: raw.author?.publicIdentifier ?? null,
    hasImages: Array.isArray(raw.postImages) && raw.postImages.length > 0,
  };
}

const REPOST_PREFIXES = [/^repost:\s/i, /^reposted\b/i];

function filterPost(post, { minChars = 400, authorId = 'ivancordeirojunior' } = {}) {
  if (!post.content || typeof post.content !== 'string') return false;
  if (post.content.length < minChars) return false;
  if (post.authorId !== authorId) return false;
  for (const re of REPOST_PREFIXES) {
    if (re.test(post.content)) return false;
  }
  return true;
}

function scoreEngagement({ likes = 0, comments = 0, shares = 0 }) {
  return likes + 2 * comments + 3 * shares;
}

function assignThemes(posts) {
  return posts.map((p, i) => ({ ...p, theme: i % 2 === 0 ? 'dark' : 'light' }));
}
```

Update exports:
```javascript
module.exports = {
  tokenize,
  jaccard,
  dedupeByJaccard,
  detectProducts,
  normalizePost,
  filterPost,
  scoreEngagement,
  assignThemes,
};
```

- [ ] **Step 4: Run tests**

```bash
cd /Users/Ivan/instagram-generator
node --test test/curate-lib.test.js 2>&1 | tail -10
```

Expected: all 26 tests pass.

- [ ] **Step 5: Commit**

```bash
cd /Users/Ivan
git add instagram-generator/curate-lib.js instagram-generator/test/curate-lib.test.js
git commit -m "feat(instagram-generator): add normalize/filter/score/assignThemes helpers"
```

---

## Task 11: curate-lib — buildReport (TDD)

**Files:**
- Modify: `curate-lib.js`
- Modify: `test/curate-lib.test.js`

- [ ] **Step 1: Append failing tests**

Add to `test/curate-lib.test.js`:

```javascript
const { buildReport } = require('../curate-lib.js');

test('buildReport produces markdown with stats header and one entry per post', () => {
  const entries = [
    {
      rank: 1,
      theme: 'dark',
      dateISO: '2026-03-14',
      engagementScore: 65,
      likes: 47,
      comments: 9,
      shares: 0,
      content: 'Conteúdo do primeiro post. '.repeat(20),
      mentionedProducts: ['Marfin'],
      linkedinUrl: 'https://ln/1',
    },
    {
      rank: 2,
      theme: 'light',
      dateISO: '2026-03-20',
      engagementScore: 33,
      likes: 9,
      comments: 1,
      shares: 0,
      content: 'Segundo post aqui. '.repeat(15),
      mentionedProducts: [],
      linkedinUrl: 'https://ln/2',
    },
  ];
  const stats = {
    datasetFile: 'mini.json',
    generatedAt: '2026-04-19',
    totalRaw: 100,
    afterFilter: 60,
    afterDedup: 40,
    selected: 2,
    darkCount: 1,
    lightCount: 1,
    productCounts: { Marfin: 1 },
  };
  const md = buildReport(entries, stats);
  assert.ok(md.startsWith('# Top 50 Posts'));
  assert.ok(md.includes('Total no dataset: 100'));
  assert.ok(md.includes('Após filtros'));
  assert.ok(md.includes('Após dedup'));
  assert.ok(md.includes('Selecionados: 2'));
  assert.ok(md.includes('25 dark') === false); // ensure counts aren't hardcoded
  assert.ok(md.includes('1 dark · 1 light'));
  assert.ok(md.includes('### #1 · Score 65 · dark · 2026-03-14'));
  assert.ok(md.includes('### #2 · Score 33 · light · 2026-03-20'));
  assert.ok(md.includes('**Produtos mencionados:** Marfin'));
  assert.ok(md.includes('**Produtos mencionados:** _nenhum_'));
  assert.ok(md.includes('https://ln/1'));
});

test('buildReport truncates long post content to ~400 chars with ellipsis', () => {
  const longContent = 'a'.repeat(1000);
  const entries = [{
    rank: 1,
    theme: 'dark',
    dateISO: '2026-03-14',
    engagementScore: 10,
    likes: 10, comments: 0, shares: 0,
    content: longContent,
    mentionedProducts: [],
    linkedinUrl: '',
  }];
  const stats = {
    datasetFile: 'x', generatedAt: 'y',
    totalRaw: 1, afterFilter: 1, afterDedup: 1, selected: 1,
    darkCount: 1, lightCount: 0, productCounts: {},
  };
  const md = buildReport(entries, stats);
  // Truncated: 400 chars + "...(truncado)" or similar. Just check that it's not 1000 chars long.
  const match = md.match(/> (a+)/);
  assert.ok(match, 'should include quoted body');
  assert.ok(match[1].length <= 410, `expected <=410, got ${match[1].length}`);
});
```

- [ ] **Step 2: Run tests, confirm failures**

- [ ] **Step 3: Implement buildReport**

Append to `curate-lib.js`:

```javascript
function truncatePreview(text, maxChars = 400) {
  if (text.length <= maxChars) return text;
  return text.substring(0, maxChars) + '...';
}

function buildReport(entries, stats) {
  const lines = [];
  lines.push('# Top 50 Posts — Carrosséis', '');
  lines.push(`**Gerado em:** ${stats.generatedAt}`);
  lines.push(`**Dataset:** ${stats.datasetFile}`, '');
  lines.push('## Estatísticas', '');
  lines.push(`- Total no dataset: ${stats.totalRaw}`);
  lines.push(`- Após filtros: ${stats.afterFilter}`);
  lines.push(`- Após dedup: ${stats.afterDedup}`);
  lines.push(`- Selecionados: ${stats.selected}`);
  lines.push(`- Distribuição de tema: ${stats.darkCount} dark · ${stats.lightCount} light`);
  const productList = Object.entries(stats.productCounts)
    .sort((a, b) => b[1] - a[1])
    .map(([name, n]) => `${name} (${n})`)
    .join(', ');
  lines.push(`- Produtos mencionados: ${productList || '_nenhum_'}`, '');
  lines.push('---', '');

  for (const e of entries) {
    lines.push(`### #${e.rank} · Score ${e.engagementScore} · ${e.theme} · ${e.dateISO}`, '');
    lines.push(`**Engagement:** ${e.likes} likes · ${e.comments} comments · ${e.shares} shares`);
    const prods = e.mentionedProducts.length > 0 ? e.mentionedProducts.join(', ') : '_nenhum_';
    lines.push(`**Produtos mencionados:** ${prods}`);
    lines.push(`**URL:** ${e.linkedinUrl}`, '');
    const preview = truncatePreview(e.content);
    for (const line of preview.split('\n')) {
      lines.push(`> ${line}`);
    }
    lines.push('', '---', '');
  }

  return lines.join('\n');
}
```

Export: add `buildReport` to `module.exports`.

- [ ] **Step 4: Run tests**

```bash
cd /Users/Ivan/instagram-generator
node --test test/curate-lib.test.js 2>&1 | tail -10
```

Expected: all 28 tests pass.

- [ ] **Step 5: Commit**

```bash
cd /Users/Ivan
git add instagram-generator/curate-lib.js instagram-generator/test/curate-lib.test.js
git commit -m "feat(instagram-generator): add buildReport markdown generator"
```

---

## Task 12: Integration — curate-posts.js orchestrator + fixture test

**Files:**
- Create: `test/fixtures/mini-dataset.json`
- Create: `test/curate-posts.integration.test.js`
- Create: `curate-posts.js`

- [ ] **Step 1: Create the fixture dataset**

Create `/Users/Ivan/instagram-generator/test/fixtures/mini-dataset.json` with 6 posts (enough to test filtering, dedup, ranking, theme alternation). Use this exact content:

```json
[
  {
    "id": "p1",
    "content": "Growth marketing no LinkedIn exige consistência e foco. Escolha um canal e domine por 90 dias antes de expandir. A maioria falha por tentar fazer tudo ao mesmo tempo. Aqui vai minha lista de aprendizados dos últimos cinco anos construindo audiência orgânica. Primeiro: ninguém liga pra sua empresa, só pra resultado. Segundo: post viral não paga boleto. Terceiro: consistência bate genialidade toda vez.",
    "linkedinUrl": "https://ln/p1",
    "author": { "publicIdentifier": "ivancordeirojunior" },
    "engagement": { "likes": 300, "comments": 50, "shares": 20 },
    "postedAt": { "date": "2026-03-01T10:00:00.000Z" },
    "postImages": []
  },
  {
    "id": "p2",
    "content": "Growth marketing no Linkedin exige muita consistência. Escolha UM canal e foque por 90 dias antes de expandir pra outros. A maioria das pessoas falha por tentar fazer tudo ao mesmo tempo. Esse é meu aprendizado dos ultimos anos construindo audiência organica. Primeiro: ninguém se importa com sua empresa, só com o resultado que ela entrega. Segundo: post viral não paga a conta. Terceiro: consistência vence genialidade sempre.",
    "linkedinUrl": "https://ln/p2",
    "author": { "publicIdentifier": "ivancordeirojunior" },
    "engagement": { "likes": 200, "comments": 30, "shares": 5 },
    "postedAt": { "date": "2026-03-02T10:00:00.000Z" },
    "postImages": []
  },
  {
    "id": "p3",
    "content": "Contratei 7 agentes de IA esse mês e são meio burros. Precisam de muita supervisão e erram o tempo todo. Mas quando entendem o escopo, são absurdamente rápidos e baratos. Tanto que agora o gargalo virou o controle de qualidade, não mais a execução. O mundo do trabalho está virando uma maluquice. A Marfin está no meio dessa transformação desde 2020.",
    "linkedinUrl": "https://ln/p3",
    "author": { "publicIdentifier": "ivancordeirojunior" },
    "engagement": { "likes": 400, "comments": 80, "shares": 15 },
    "postedAt": { "date": "2026-03-03T10:00:00.000Z" },
    "postImages": []
  },
  {
    "id": "p4_short",
    "content": "Lançamento em breve 🚀",
    "linkedinUrl": "https://ln/p4",
    "author": { "publicIdentifier": "ivancordeirojunior" },
    "engagement": { "likes": 50, "comments": 5, "shares": 0 },
    "postedAt": { "date": "2026-03-04T10:00:00.000Z" },
    "postImages": []
  },
  {
    "id": "p5_otheruser",
    "content": "Esse é um post longo o suficiente para passar o filtro de tamanho mínimo de quatrocentos caracteres mas foi escrito por outro usuário e portanto deveria ser descartado pelo filtro de autor. A ideia aqui é garantir que a curadoria não pegue posts que não são do Ivan mesmo que apareçam no dataset por qualquer motivo estranho. Isso pode acontecer em raros casos onde o scraping pegou engajamento cruzado.",
    "linkedinUrl": "https://ln/p5",
    "author": { "publicIdentifier": "outroperfil" },
    "engagement": { "likes": 1000, "comments": 200, "shares": 50 },
    "postedAt": { "date": "2026-03-05T10:00:00.000Z" },
    "postImages": []
  },
  {
    "id": "p6",
    "content": "Produtividade real vem de remover fricção, não de adicionar ferramentas. A cada trimestre eu reviso meu stack e deleto metade. Últimos cortes: dois apps de task management, um CRM, três Chrome extensions. Menos opções = mais foco. O WordzAI substituiu minha agência de copy em janeiro. Isso já pagou o ano inteiro de assinatura.",
    "linkedinUrl": "https://ln/p6",
    "author": { "publicIdentifier": "ivancordeirojunior" },
    "engagement": { "likes": 150, "comments": 20, "shares": 8 },
    "postedAt": { "date": "2026-03-06T10:00:00.000Z" },
    "postImages": []
  }
]
```

Expected behavior on this fixture:
- Raw: 6 posts
- After filter (minChars=400, author=ivancordeirojunior): p1, p2, p3, p5 rejected (wrong author), p6. Wait, p5 is rejected. p4 rejected (too short). Remaining: p1, p2, p3, p6.
- After dedup (threshold=0.55): p1 and p2 are near-duplicates (same theme, high overlap). p1 has higher engagement, so p2 dropped. Remaining: p1, p3, p6.
- Ranked by score desc: p3 (score=400+160+45=605), p1 (300+100+60=460), p6 (150+40+24=214).
- Themes assigned: p3→dark, p1→light, p6→dark.

- [ ] **Step 2: Write the failing integration test**

Create `/Users/Ivan/instagram-generator/test/curate-posts.integration.test.js`:

```javascript
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');

const PROJECT_ROOT = path.join(__dirname, '..');
const FIXTURE = path.join(__dirname, 'fixtures', 'mini-dataset.json');

test('curate-posts.js processes mini fixture end-to-end', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'curate-test-'));
  const outJson = path.join(tmp, 'carousels.json');
  const outMd = path.join(tmp, 'report.md');

  execFileSync('node', [
    path.join(PROJECT_ROOT, 'curate-posts.js'),
    '--input', FIXTURE,
    '--limit', '10',
    '--min-chars', '400',
    '--dedup-threshold', '0.55',
    '--output-json', outJson,
    '--output-report', outMd,
  ], { stdio: 'pipe' });

  assert.ok(fs.existsSync(outJson), 'carousels.json created');
  assert.ok(fs.existsSync(outMd), 'report.md created');

  const entries = JSON.parse(fs.readFileSync(outJson, 'utf-8'));
  assert.equal(entries.length, 3, 'expected 3 entries after filter+dedup (p3, p1, p6)');

  const ids = entries.map((e) => e.linkedin_url);
  assert.deepEqual(ids, ['https://ln/p3', 'https://ln/p1', 'https://ln/p6']);

  // Themes alternate dark/light/dark
  assert.deepEqual(entries.map((e) => e.theme), ['dark', 'light', 'dark']);

  // Each entry has required fields for the existing generate-carousel.js
  for (const e of entries) {
    assert.ok(typeof e.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(e.date));
    assert.ok(['dark', 'light'].includes(e.theme));
    assert.ok(typeof e.linkedin_post === 'string' && e.linkedin_post.length >= 400);
    assert.equal(e.product_cta, null);
    assert.ok(Array.isArray(e.mentioned_products));
    assert.ok(typeof e.engagement_score === 'number');
    assert.ok(typeof e.linkedin_url === 'string');
  }

  // Product detection spot-check
  const p3 = entries.find((e) => e.linkedin_url === 'https://ln/p3');
  assert.ok(p3.mentioned_products.includes('Marfin'));
  const p6 = entries.find((e) => e.linkedin_url === 'https://ln/p6');
  assert.ok(p6.mentioned_products.includes('WordzAI'));

  // Report contains funnel stats
  const report = fs.readFileSync(outMd, 'utf-8');
  assert.ok(report.includes('Total no dataset: 6'));
  assert.ok(report.includes('Após filtros: 4'));
  assert.ok(report.includes('Após dedup: 3'));
  assert.ok(report.includes('Selecionados: 3'));
});
```

- [ ] **Step 3: Run and confirm failure**

```bash
cd /Users/Ivan/instagram-generator
node --test test/curate-posts.integration.test.js 2>&1 | tail -10
```

Expected: error about missing `curate-posts.js`.

- [ ] **Step 4: Implement curate-posts.js**

Create `/Users/Ivan/instagram-generator/curate-posts.js`:

```javascript
#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const {
  tokenize,
  jaccard,
  dedupeByJaccard,
  detectProducts,
  normalizePost,
  filterPost,
  scoreEngagement,
  assignThemes,
  buildReport,
} = require('./curate-lib.js');

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) {
      out[argv[i].replace(/^--/, '')] = argv[i + 1];
      i++;
    }
  }
  return out;
}

function countProducts(entries) {
  const counts = {};
  for (const e of entries) {
    for (const p of e.mentionedProducts) {
      counts[p] = (counts[p] || 0) + 1;
    }
  }
  return counts;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const input = args.input || '/Users/Ivan/Downloads/dataset_linkedin-profile-posts_2026-03-20_13-38-01-945_IVAN.json';
  const limit = parseInt(args.limit ?? '50', 10);
  const minChars = parseInt(args['min-chars'] ?? '400', 10);
  const threshold = parseFloat(args['dedup-threshold'] ?? '0.55');
  const outJson = args['output-json'] || path.join(process.cwd(), 'carousels.json');
  const outReport = args['output-report'] || path.join(process.cwd(), 'top50-report.md');

  if (!fs.existsSync(input)) {
    console.error(`Dataset not found: ${input}`);
    process.exit(1);
  }

  const raw = JSON.parse(fs.readFileSync(input, 'utf-8'));
  if (!Array.isArray(raw)) {
    console.error('Dataset root must be an array of posts.');
    process.exit(1);
  }

  const totalRaw = raw.length;

  const normalized = raw.map(normalizePost);
  const filtered = normalized.filter((p) => filterPost(p, { minChars }));
  const afterFilter = filtered.length;

  // Rank before dedup so that, when two similar posts exist, the higher-engagement one wins
  const ranked = filtered
    .map((p) => ({ ...p, engagementScore: scoreEngagement(p) }))
    .sort((a, b) => b.engagementScore - a.engagementScore);

  const deduped = dedupeByJaccard(ranked, threshold);
  const afterDedup = deduped.length;

  if (afterDedup === 0) {
    console.error('No posts survived filtering/dedup. Aborting.');
    process.exit(1);
  }

  const top = deduped.slice(0, limit);
  if (top.length < limit) {
    console.warn(`Only ${top.length} posts available after filter+dedup (requested ${limit}).`);
  }

  // Attach mentioned products and final rank
  const withExtras = top.map((p, i) => ({
    ...p,
    rank: i + 1,
    mentionedProducts: detectProducts(p.content),
  }));

  // Assign themes by alternation
  const themed = assignThemes(withExtras);
  const darkCount = themed.filter((p) => p.theme === 'dark').length;
  const lightCount = themed.filter((p) => p.theme === 'light').length;

  // Emit carousels.json
  const jsonEntries = themed.map((p) => ({
    date: p.dateISO,
    theme: p.theme,
    linkedin_post: p.content,
    product_cta: null,
    mentioned_products: p.mentionedProducts,
    engagement_score: p.engagementScore,
    linkedin_url: p.linkedinUrl,
  }));
  fs.writeFileSync(outJson, JSON.stringify(jsonEntries, null, 2) + '\n');

  // Emit report.md
  const today = new Date().toISOString().substring(0, 10);
  const stats = {
    datasetFile: path.basename(input),
    generatedAt: today,
    totalRaw,
    afterFilter,
    afterDedup,
    selected: themed.length,
    darkCount,
    lightCount,
    productCounts: countProducts(themed),
  };
  const report = buildReport(themed, stats);
  fs.writeFileSync(outReport, report);

  console.log(`\nDone.`);
  console.log(`  JSON  : ${outJson} (${themed.length} entries)`);
  console.log(`  Report: ${outReport}`);
  console.log(`  Stats : raw=${totalRaw} filtered=${afterFilter} deduped=${afterDedup} selected=${themed.length}`);
}

if (require.main === module) main();

module.exports = { parseArgs, countProducts, main };
```

- [ ] **Step 5: Run the integration test**

```bash
cd /Users/Ivan/instagram-generator
node --test test/curate-posts.integration.test.js 2>&1 | tail -15
```

Expected: integration test passes.

- [ ] **Step 6: Run the full test suite**

```bash
cd /Users/Ivan/instagram-generator
node --test test/ 2>&1 | tail -10
```

Expected: all tests pass (28 unit + 1 integration = 29).

- [ ] **Step 7: Commit**

```bash
cd /Users/Ivan
git add instagram-generator/curate-posts.js \
        instagram-generator/test/curate-posts.integration.test.js \
        instagram-generator/test/fixtures/mini-dataset.json
git commit -m "feat(instagram-generator): add curate-posts.js CLI orchestrator with e2e fixture test"
```

---

## Task 13: Run against the real dataset + smoke test

**Files:**
- Overwrite: `carousels.json`
- Create: `top50-report.md`

- [ ] **Step 1: Confirm the dataset exists at the default path**

```bash
ls -la /Users/Ivan/Downloads/dataset_linkedin-profile-posts_2026-03-20_13-38-01-945_IVAN.json
```

Expected: file listed with size ~4.5MB.

- [ ] **Step 2: Run curate-posts.js against the real dataset**

```bash
cd /Users/Ivan/instagram-generator
pnpm run curate
```

(Equivalent to `node curate-posts.js` which picks up all defaults.)

Expected stdout ends with:
```
Done.
  JSON  : /Users/Ivan/instagram-generator/carousels.json (50 entries)
  Report: /Users/Ivan/instagram-generator/top50-report.md
  Stats : raw=<N> filtered=<F> deduped=<D> selected=50
```

If selected count < 50, the warning is printed — that is acceptable; review the report to decide if thresholds need tuning.

- [ ] **Step 3: Sanity-check the outputs**

```bash
cd /Users/Ivan/instagram-generator
node -e "const a=JSON.parse(require('fs').readFileSync('carousels.json','utf-8')); console.log('entries:', a.length); console.log('themes:', a.map(e=>e.theme).join(',').slice(0,40)); console.log('first date:', a[0].date);"
```

Expected: `entries: 50` (or less if dataset was thinner than 50 after filters), themes alternating, first date is a valid YYYY-MM-DD.

- [ ] **Step 4: Smoke test — generate one single carousel from the new batch**

Pick the first entry and run just it:

```bash
cd /Users/Ivan/instagram-generator
node -e "const a=JSON.parse(require('fs').readFileSync('carousels.json','utf-8'));require('fs').writeFileSync('/tmp/one.json', JSON.stringify([a[0]]));"
pnpm run carousel -- --batch /tmp/one.json --output output/smoke-real-test
```

Expected: one carousel folder created with `slide-01.png` through `slide-NN.png` and `preview.png`. Open `preview.png` to eyeball quality.

- [ ] **Step 5: Review the report**

```bash
cd /Users/Ivan/instagram-generator
head -60 top50-report.md
```

Expected: funnel stats at top, entry #1 with high engagement score, readable preview.

- [ ] **Step 6: Commit the generated outputs**

```bash
cd /Users/Ivan
git add instagram-generator/carousels.json instagram-generator/top50-report.md
git commit -m "data(instagram-generator): curate top 50 LinkedIn posts into carousels batch"
```

Do **not** commit `/tmp/one.json` or `output/smoke-real-test/`.

- [ ] **Step 7: Final verification — full test suite still green**

```bash
cd /Users/Ivan/instagram-generator
node --test test/ 2>&1 | tail -5
```

Expected: all 29 tests still pass.

---

## Done criteria (matches spec's "Critérios de sucesso")

1. ✅ `node curate-posts.js` runs without errors and produces `carousels.json` + `top50-report.md`.
2. ✅ `carousels.json` contains up to 50 entries with alternating `dark`/`light` themes.
3. ✅ Each entry has: `date` (YYYY-MM-DD), `theme`, non-empty `linkedin_post`, `product_cta: null`, `mentioned_products` array, numeric `engagement_score`, `linkedin_url`.
4. ✅ `top50-report.md` has funnel stats and one entry per post.
5. ✅ `pnpm run carousel -- --batch carousels.json` reads the format without error (smoke test with one entry, Task 13 Step 4).
6. ✅ Generating a carousel with `theme: "light"` yields light-background slides with the dark template's layout.

## Out of scope (deferred per spec)

- Puppeteer rendering of all 50 carousels (user runs when ready).
- `carousel_light_*_v2` variant templates.
- Auto-fill of `product_cta` from detected products.
- Upload to Postz/Instagram.
