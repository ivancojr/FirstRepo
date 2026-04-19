const { test } = require('node:test');
const assert = require('node:assert/strict');
const { tokenize } = require('../curate-lib.js');

test('tokenize lowercases, removes punctuation and stopwords', () => {
  const input = `Eu tenho 87.517.417 impressões no Linkedin. O novo WordzAI me deu essas informações.`;
  const tokens = tokenize(input);
  assert.ok(tokens.has('tenho'));
  assert.ok(tokens.has('impressões'));
  assert.ok(tokens.has('linkedin'));
  assert.ok(tokens.has('wordzai'));
  assert.ok(tokens.has('informações'));
  assert.ok(!tokens.has('eu'));
  assert.ok(!tokens.has('no'));
  assert.ok(!tokens.has('o'));
  assert.ok(!tokens.has('me'));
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
  assert.ok(!tokens.has('sem')); // 'sem' is a stopword
  assert.ok(tokens.has('tem'));
  assert.ok(tokens.has('produto'));
});

test('tokenize handles empty and null inputs safely', () => {
  assert.deepEqual(tokenize(''), new Set());
  assert.deepEqual(tokenize(null), new Set());
  assert.deepEqual(tokenize(undefined), new Set());
});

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

test('jaccard returns 1/3 for sets sharing 1 of 3 union elements', () => {
  const a = new Set(['x', 'y']);
  const b = new Set(['y', 'z']);
  const result = jaccard(a, b);
  assert.ok(Math.abs(result - (1 / 3)) < 1e-9, `got ${result}`);
});

test('jaccard returns 0 for two empty sets (avoid NaN)', () => {
  assert.equal(jaccard(new Set(), new Set()), 0);
});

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
  const ids = result.map((p) => p.id).sort();
  assert.deepEqual(ids, ['1', '3']);
});

test('dedupeByJaccard respects threshold (lower threshold drops more)', () => {
  const posts = [
    { id: '1', content: 'growth marketing linkedin estratégia conteúdo viral' },
    { id: '2', content: 'linkedin estratégia conteúdo marketing diferente cenário' },
  ];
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
  assert.deepEqual(result.map((p) => p.id), ['a', 'b']);
});

const { detectProducts } = require('../curate-lib.js');

test('detectProducts returns empty array when no product mentioned', () => {
  assert.deepEqual(detectProducts('Post sobre liderança e time sem menção a produtos.'), []);
});

test('detectProducts picks up WordzAI case-insensitively', () => {
  assert.deepEqual(detectProducts('o novo wordzai me deu os dados do linkedin'), ['WordzAI']);
});

test('detectProducts does not double-count WordzAI and Wordz on same token', () => {
  assert.deepEqual(detectProducts('WordzAI é top'), ['WordzAI']);
});

test('detectProducts finds multiple distinct products in order of first appearance', () => {
  const text = 'No Rankz eu vejo SEO, no Postz agendo posts, e o Wordz escreve tudo.';
  assert.deepEqual(detectProducts(text), ['Rankz', 'Postz', 'Wordz']);
});

test('detectProducts matches word boundaries (not substrings inside other words)', () => {
  assert.deepEqual(detectProducts('fui para WordzCity ontem'), []);
});

test('detectProducts returns Marfin and handles multi-word "Design as a Service"', () => {
  const text = 'A Marfin tem nosso Design as a Service desde 2020.';
  const result = detectProducts(text);
  assert.ok(result.includes('Marfin'));
  assert.ok(result.includes('Design as a Service'));
});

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

const { buildReport } = require('../curate-lib.js');

test('buildReport produces markdown with stats header and one entry per post', () => {
  const entries = [
    {
      rank: 1, theme: 'dark', dateISO: '2026-03-14', engagementScore: 65,
      likes: 47, comments: 9, shares: 0,
      content: 'Conteúdo do primeiro post. '.repeat(20),
      mentionedProducts: ['Marfin'],
      linkedinUrl: 'https://ln/1',
    },
    {
      rank: 2, theme: 'light', dateISO: '2026-03-20', engagementScore: 33,
      likes: 9, comments: 1, shares: 0,
      content: 'Segundo post aqui. '.repeat(15),
      mentionedProducts: [],
      linkedinUrl: 'https://ln/2',
    },
  ];
  const stats = {
    datasetFile: 'mini.json',
    generatedAt: '2026-04-19',
    totalRaw: 100, afterFilter: 60, afterDedup: 40, selected: 2,
    darkCount: 1, lightCount: 1,
    productCounts: { Marfin: 1 },
  };
  const md = buildReport(entries, stats);
  assert.ok(md.startsWith('# Top 50 Posts'));
  assert.ok(md.includes('Total no dataset: 100'));
  assert.ok(md.includes('Após filtros'));
  assert.ok(md.includes('Após dedup'));
  assert.ok(md.includes('Selecionados: 2'));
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
    rank: 1, theme: 'dark', dateISO: '2026-03-14', engagementScore: 10,
    likes: 10, comments: 0, shares: 0,
    content: longContent, mentionedProducts: [], linkedinUrl: '',
  }];
  const stats = {
    datasetFile: 'x', generatedAt: 'y',
    totalRaw: 1, afterFilter: 1, afterDedup: 1, selected: 1,
    darkCount: 1, lightCount: 0, productCounts: {},
  };
  const md = buildReport(entries, stats);
  const match = md.match(/> (a+)/);
  assert.ok(match, 'should include quoted body');
  assert.ok(match[1].length <= 410, `expected <=410, got ${match[1].length}`);
});
