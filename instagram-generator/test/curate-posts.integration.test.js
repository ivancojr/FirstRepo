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

  assert.deepEqual(entries.map((e) => e.theme), ['dark', 'light', 'dark']);

  for (const e of entries) {
    assert.ok(typeof e.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(e.date));
    assert.ok(['dark', 'light'].includes(e.theme));
    assert.ok(typeof e.linkedin_post === 'string' && e.linkedin_post.length >= 400);
    assert.equal(e.product_cta, null);
    assert.ok(Array.isArray(e.mentioned_products));
    assert.ok(typeof e.engagement_score === 'number');
    assert.ok(typeof e.linkedin_url === 'string');
  }

  const p3 = entries.find((e) => e.linkedin_url === 'https://ln/p3');
  assert.ok(p3.mentioned_products.includes('Marfin'));
  const p6 = entries.find((e) => e.linkedin_url === 'https://ln/p6');
  assert.ok(p6.mentioned_products.includes('WordzAI'));

  const report = fs.readFileSync(outMd, 'utf-8');
  assert.ok(report.includes('Total no dataset: 6'));
  assert.ok(report.includes('Após filtros: 4'));
  assert.ok(report.includes('Após dedup: 3'));
  assert.ok(report.includes('Selecionados: 3'));
});
