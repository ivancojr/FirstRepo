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
  const expected = `<div class="brand">MARFIN</div>\n<span>#0A0A0A is a hex</span>`;
  assert.equal(invertPalette(input), expected);
});
