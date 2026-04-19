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
