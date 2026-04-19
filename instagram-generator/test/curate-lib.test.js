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
