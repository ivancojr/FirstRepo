const express = require('express');
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');
const puppeteer = require('puppeteer');
const { splitPost } = require('../split-post.js');

const ROOT = path.join(__dirname, '..');
const TEMPLATES_DIR = path.join(ROOT, 'templates');
const VARIANTS_DIR = path.join(TEMPLATES_DIR, 'variants');
const CAROUSELS_JSON = path.join(ROOT, 'carousels.json');
const OUTPUT_DIR = path.join(ROOT, 'output');
const EDITABLE_TEMPLATES = [
  'carousel_dark_hook',
  'carousel_dark_content',
  'carousel_dark_cta',
];

const app = express();
app.use(express.json({ limit: '10mb' }));
app.use(express.static(__dirname));
app.use('/output', express.static(OUTPUT_DIR));

function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function readTemplate(name) {
  const file = path.join(TEMPLATES_DIR, `${name}.html`);
  if (!fs.existsSync(file)) throw new Error(`Template ${name} não encontrado`);
  return fs.readFileSync(file, 'utf-8');
}

function readCarousels() {
  if (!fs.existsSync(CAROUSELS_JSON)) return [];
  return JSON.parse(fs.readFileSync(CAROUSELS_JSON, 'utf-8'));
}

function writeCarousels(entries) {
  fs.writeFileSync(CAROUSELS_JSON, JSON.stringify(entries, null, 2) + '\n');
}

function enrichEntry(entry, index, batchDir) {
  const folder = `carousel-${entry.date}`;
  const absDir = path.join(OUTPUT_DIR, batchDir, folder);
  const relDir = `/output/${batchDir}/${folder}`;
  const slides = [];
  let previewUrl = null;
  if (fs.existsSync(absDir)) {
    const files = fs.readdirSync(absDir).sort();
    for (const f of files) {
      if (f === 'preview.png') previewUrl = `${relDir}/${f}`;
      else if (f.startsWith('slide-') && f.endsWith('.png')) slides.push(`${relDir}/${f}`);
    }
  }
  return { ...entry, index, previewUrl, slides };
}

app.get('/api/templates', (_req, res) => {
  res.json(EDITABLE_TEMPLATES);
});

app.get('/api/template/:name', (req, res) => {
  try {
    const html = readTemplate(req.params.name);
    res.json({ name: req.params.name, html });
  } catch (err) {
    res.status(404).json({ error: err.message });
  }
});

app.get('/api/variants/:name', (req, res) => {
  ensureDir(VARIANTS_DIR);
  const prefix = `${req.params.name}_`;
  const variants = fs
    .readdirSync(VARIANTS_DIR)
    .filter((f) => f.startsWith(prefix) && f.endsWith('.html'))
    .map((f) => f.slice(prefix.length, -5));
  res.json(variants);
});

app.get('/api/variant/:name/:variantId', (req, res) => {
  const file = path.join(VARIANTS_DIR, `${req.params.name}_${req.params.variantId}.html`);
  if (!fs.existsSync(file)) return res.status(404).json({ error: 'Variante não encontrada' });
  res.json({ html: fs.readFileSync(file, 'utf-8') });
});

app.post('/api/save-variant', (req, res) => {
  const { templateName, variantId, html } = req.body;
  if (!templateName || !variantId || !html) {
    return res.status(400).json({ error: 'templateName, variantId e html são obrigatórios' });
  }
  if (!/^[a-zA-Z0-9_-]+$/.test(variantId)) {
    return res.status(400).json({ error: 'variantId deve ser alfanumérico (a-zA-Z0-9_-)' });
  }
  if (!EDITABLE_TEMPLATES.includes(templateName)) {
    return res.status(400).json({ error: `Template ${templateName} não é editável` });
  }
  ensureDir(VARIANTS_DIR);
  const file = path.join(VARIANTS_DIR, `${templateName}_${variantId}.html`);
  fs.writeFileSync(file, html, 'utf-8');
  res.json({ path: path.relative(ROOT, file) });
});

app.post('/api/export-png', async (req, res) => {
  const { html, mockData = {} } = req.body;
  if (!html) return res.status(400).json({ error: 'html obrigatório' });

  let rendered = html;
  for (const [key, value] of Object.entries(mockData)) {
    rendered = rendered.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), String(value ?? ''));
  }

  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1080, height: 1350, deviceScaleFactor: 2 });
    await page.setContent(rendered, { waitUntil: 'networkidle0' });
    await page.evaluate(() => document.fonts.ready);
    const buffer = await page.screenshot({
      type: 'png',
      clip: { x: 0, y: 0, width: 1080, height: 1350 },
    });
    res.set('Content-Type', 'image/png');
    res.send(buffer);
  } catch (err) {
    res.status(500).json({ error: err.message });
  } finally {
    await browser.close();
  }
});

// ===== Carousels gallery endpoints =====

app.get('/api/carousels', (req, res) => {
  try {
    const batchDir = req.query.batch || 'top50';
    const entries = readCarousels();
    const enriched = entries.map((e, i) => enrichEntry(e, i, batchDir));
    res.json({ batchDir, entries: enriched });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/carousels/:index', (req, res) => {
  try {
    const idx = parseInt(req.params.index, 10);
    const entries = readCarousels();
    if (idx < 0 || idx >= entries.length) {
      return res.status(404).json({ error: 'Index out of range' });
    }
    const allowed = ['linkedin_post', 'theme', 'product_cta', 'date'];
    for (const key of allowed) {
      if (key in req.body) entries[idx][key] = req.body[key];
    }
    writeCarousels(entries);
    res.json({ index: idx, entry: entries[idx] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/carousels/:index/regenerate', (req, res) => {
  try {
    const idx = parseInt(req.params.index, 10);
    const batchDir = req.body.batch || 'top50';
    const variant = req.body.variant || 'v2';
    const entries = readCarousels();
    if (idx < 0 || idx >= entries.length) {
      return res.status(404).json({ error: 'Index out of range' });
    }
    const entry = entries[idx];
    const tmpFile = path.join(ROOT, '.tmp-regen.json');
    fs.writeFileSync(tmpFile, JSON.stringify([entry]));

    const result = spawnSync(
      'node',
      ['generate-carousel.js', '--batch', tmpFile, '--variant', variant, '--output', `output/${batchDir}`],
      { cwd: ROOT, encoding: 'utf-8' }
    );
    fs.unlinkSync(tmpFile);
    if (result.status !== 0) {
      return res.status(500).json({ error: result.stderr || result.stdout || 'regenerate failed' });
    }
    const enriched = enrichEntry(entry, idx, batchDir);
    res.json({ index: idx, entry: enriched, log: result.stdout });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/carousels/:index/split', (req, res) => {
  try {
    const idx = parseInt(req.params.index, 10);
    const entries = readCarousels();
    if (idx < 0 || idx >= entries.length) {
      return res.status(404).json({ error: 'Index out of range' });
    }
    const entry = entries[idx];
    const splitData = entry.splitData || splitPost(entry.linkedin_post, 9);
    res.json({ index: idx, splitData, fromSaved: !!entry.splitData });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/carousels/:index/split', (req, res) => {
  try {
    const idx = parseInt(req.params.index, 10);
    const { splitData } = req.body;
    if (!splitData || typeof splitData !== 'object') {
      return res.status(400).json({ error: 'splitData object required' });
    }
    const entries = readCarousels();
    if (idx < 0 || idx >= entries.length) {
      return res.status(404).json({ error: 'Index out of range' });
    }
    entries[idx].splitData = splitData;
    writeCarousels(entries);
    res.json({ index: idx, entry: entries[idx] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/carousels/:index/split', (req, res) => {
  try {
    const idx = parseInt(req.params.index, 10);
    const entries = readCarousels();
    if (idx < 0 || idx >= entries.length) {
      return res.status(404).json({ error: 'Index out of range' });
    }
    delete entries[idx].splitData;
    writeCarousels(entries);
    const splitData = splitPost(entries[idx].linkedin_post, 9);
    res.json({ index: idx, splitData, fromSaved: false });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/carousels/export', (req, res) => {
  try {
    const { indices } = req.body;
    if (!Array.isArray(indices)) {
      return res.status(400).json({ error: 'indices must be an array' });
    }
    const entries = readCarousels();
    const selected = indices
      .map((i) => entries[i])
      .filter(Boolean);
    res.set('Content-Type', 'application/json');
    res.set('Content-Disposition', 'attachment; filename="carousels-approved.json"');
    res.send(JSON.stringify(selected, null, 2) + '\n');
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.EDITOR_PORT || 4321;
app.listen(PORT, () => {
  console.log(`Editor rodando em http://localhost:${PORT}`);
  console.log(`Gallery em      http://localhost:${PORT}/carousels.html`);
});
