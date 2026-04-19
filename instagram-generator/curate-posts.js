#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const {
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

  // Rank before dedup so that, when two similar posts exist, the higher-engagement one wins.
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

  const withExtras = top.map((p, i) => ({
    ...p,
    rank: i + 1,
    mentionedProducts: detectProducts(p.content),
  }));

  const themed = assignThemes(withExtras);
  const darkCount = themed.filter((p) => p.theme === 'dark').length;
  const lightCount = themed.filter((p) => p.theme === 'light').length;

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

  const today = new Date().toISOString().substring(0, 10);
  const stats = {
    datasetFile: path.basename(input),
    generatedAt: today,
    totalRaw, afterFilter, afterDedup,
    selected: themed.length,
    darkCount, lightCount,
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
