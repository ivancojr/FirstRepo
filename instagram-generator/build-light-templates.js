const fs = require('fs');
const path = require('path');

const TEMPLATES_DIR = path.join(__dirname, 'templates');

// Ordered replacement pairs: use placeholders to avoid double-replace.
// Patterns are case-insensitive via regex; finalValues use uppercase hex.
const COLOR_PAIRS = [
  [/#FFFFFF/gi, '__LIGHT_TEXT__', '#0A0A0A'],
  [/#0A0A0A/gi, '__LIGHT_BG__', '#FAFAFA'],
  [/#555555/gi, '__GRAY_55__', '#AAAAAA'],
  [/#666666/gi, '__GRAY_66__', '#999999'],
  [/#888888/gi, '__GRAY_88__', '#777777'],
  [/#D4D4D4/gi, '__GRAY_D4__', '#2B2B2B'],
  [/rgba\(\s*255\s*,\s*255\s*,\s*255\s*,\s*([\d.]+)\s*\)/gi, '__RGBA_BLACK__($1)', null],
];

function invertPalette(css) {
  let out = css;
  for (const [pattern, placeholder] of COLOR_PAIRS) {
    if (placeholder === '__RGBA_BLACK__($1)') {
      out = out.replace(pattern, (_match, alpha) => `__RGBA_BLACK_${alpha}__`);
    } else {
      out = out.replace(pattern, placeholder);
    }
  }
  for (const [, placeholder, finalValue] of COLOR_PAIRS) {
    if (finalValue === null) continue;
    out = out.split(placeholder).join(finalValue);
  }
  out = out.replace(/__RGBA_BLACK_([\d.]+)__/g, (_m, alpha) => `rgba(0, 0, 0, ${alpha})`);
  return out;
}

function buildLightTemplates() {
  const pairs = [
    ['carousel_dark_hook.html', 'carousel_light_hook.html'],
    ['carousel_dark_content.html', 'carousel_light_content.html'],
    ['carousel_dark_cta.html', 'carousel_light_cta.html'],
    ['variants/carousel_dark_hook_v2.html', 'variants/carousel_light_hook_v2.html'],
    ['variants/carousel_dark_content_v2.html', 'variants/carousel_light_content_v2.html'],
    ['variants/carousel_dark_cta_v2.html', 'variants/carousel_light_cta_v2.html'],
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
