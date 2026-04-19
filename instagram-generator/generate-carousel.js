const puppeteer = require('puppeteer');
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');
const { splitPost } = require('./split-post');

const TEMPLATES_DIR = path.join(__dirname, 'templates');
const VARIANTS_DIR = path.join(TEMPLATES_DIR, 'variants');
const OUTPUT_DIR = path.join(__dirname, 'output');

function resolveTemplatePath(templateName, variantId) {
  if (variantId) {
    const variantFile = path.join(VARIANTS_DIR, `${templateName}_${variantId}.html`);
    if (fs.existsSync(variantFile)) return variantFile;
    console.warn(`  [aviso] variante "${variantId}" não encontrada para ${templateName}, usando original`);
  }
  return path.join(TEMPLATES_DIR, `${templateName}.html`);
}
const WIDTH = 1080;
const HEIGHT = 1350;
const SCALE = 2;
const THUMB_W = 360;
const THUMB_H = 450;

function buildContentBlock(slide) {
  let html = '';
  if (slide.title) {
    html += `<div class="content-title">${slide.title}</div>`;
    const bodyHtml = slide.body.replace(/\n/g, '<br>');
    html += `<div class="content-body">${bodyHtml}</div>`;
  } else {
    const bodyHtml = slide.body.replace(/\n/g, '<br>');
    html += `<div class="content-body-notitle">${bodyHtml}</div>`;
  }
  return html;
}

function buildProductBlock(product) {
  if (!product) return '';
  return `<div class="product-cta">${product.name} <span class="arrow">→</span> ${product.url}</div>`;
}

function renderTemplate(templatePath, replacements) {
  let html = fs.readFileSync(templatePath, 'utf-8');
  for (const [key, value] of Object.entries(replacements)) {
    html = html.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), value);
  }
  return html;
}

async function renderSlide(browser, html, outputPath) {
  const page = await browser.newPage();
  await page.setViewport({ width: WIDTH, height: HEIGHT, deviceScaleFactor: SCALE });
  await page.setContent(html, { waitUntil: 'networkidle0' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(
    () => document.fonts.check('800 60px "Plus Jakarta Sans"') || document.fonts.check('500 36px "Plus Jakarta Sans"'),
    { timeout: 10000 }
  );

  const buffer = await page.screenshot({ type: 'png', clip: { x: 0, y: 0, width: WIDTH, height: HEIGHT } });
  await page.close();

  await sharp(buffer)
    .resize(WIDTH, HEIGHT, { fit: 'fill' })
    .png({ quality: 100, compressionLevel: 6 })
    .toFile(outputPath);

  return outputPath;
}

async function generatePreviewGrid(slidePaths, outputPath) {
  const cols = 3;
  const rows = Math.ceil(slidePaths.length / cols);
  const gap = 4;
  const gridW = cols * THUMB_W + (cols - 1) * gap;
  const gridH = rows * THUMB_H + (rows - 1) * gap;

  const composites = [];
  for (let i = 0; i < slidePaths.length; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const thumb = await sharp(slidePaths[i]).resize(THUMB_W, THUMB_H, { fit: 'cover' }).toBuffer();
    composites.push({
      input: thumb,
      left: col * (THUMB_W + gap),
      top: row * (THUMB_H + gap),
    });
  }

  await sharp({
    create: { width: gridW, height: gridH, channels: 3, background: { r: 20, g: 20, b: 20 } },
  })
    .composite(composites)
    .png()
    .toFile(outputPath);

  return outputPath;
}

async function generateCarousel({ splitData, theme, outputDir, productCta, variant }) {
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const totalSlides = 1 + splitData.slides.length + 1; // hook + content + cta
  const themePrefix = `carousel_${theme}`;
  const slidePaths = [];
  if (variant) console.log(`  Variante: ${variant}`);

  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  // Slide 1: Hook
  const hookProgress = Math.round((1 / totalSlides) * 100);
  const hookHtml = renderTemplate(resolveTemplatePath(`${themePrefix}_hook`, variant), {
    CATEGORY: splitData.category,
    TEXT: splitData.hook,
    PROGRESS_PERCENT: String(hookProgress),
  });
  const hookPath = path.join(outputDir, 'slide-01.png');
  await renderSlide(browser, hookHtml, hookPath);
  slidePaths.push(hookPath);
  console.log(`  [1/${totalSlides}] Hook: "${splitData.hook.substring(0, 50)}..."`);

  // Slides 2 to N-1: Content
  for (let i = 0; i < splitData.slides.length; i++) {
    const slide = splitData.slides[i];
    const slideNum = i + 2;
    const progress = Math.round((slideNum / totalSlides) * 100);
    const contentBlock = buildContentBlock(slide);

    const contentHtml = renderTemplate(resolveTemplatePath(`${themePrefix}_content`, variant), {
      CONTENT_BLOCK: contentBlock,
      PROGRESS_PERCENT: String(progress),
    });

    const slidePath = path.join(outputDir, `slide-${String(slideNum).padStart(2, '0')}.png`);
    await renderSlide(browser, contentHtml, slidePath);
    slidePaths.push(slidePath);

    const preview = slide.body.substring(0, 50);
    console.log(`  [${slideNum}/${totalSlides}] Slide ${slide.num}: "${preview}..."`);
  }

  // Final Slide: CTA
  const ctaText = splitData.cta?.text || 'Salva pra depois.';
  const handle = splitData.cta?.handle || '@ivandamarfin';
  const product = productCta || splitData.cta?.product;
  const productBlock = buildProductBlock(product);

  const ctaHtml = renderTemplate(resolveTemplatePath(`${themePrefix}_cta`, variant), {
    CTA_TEXT: ctaText,
    HANDLE: handle,
    PRODUCT_BLOCK: productBlock,
  });

  const ctaPath = path.join(outputDir, `slide-${String(totalSlides).padStart(2, '0')}.png`);
  await renderSlide(browser, ctaHtml, ctaPath);
  slidePaths.push(ctaPath);
  console.log(`  [${totalSlides}/${totalSlides}] CTA: "${ctaText}"`);

  await browser.close();

  // Generate preview grid
  const previewPath = path.join(outputDir, 'preview.png');
  await generatePreviewGrid(slidePaths, previewPath);
  console.log(`  Preview grid: ${previewPath}`);

  return { slidePaths, previewPath, totalSlides };
}

async function main() {
  const args = process.argv.slice(2);
  const params = {};

  for (let i = 0; i < args.length; i++) {
    if (args[i].startsWith('--')) {
      const key = args[i].replace('--', '');
      params[key] = args[i + 1];
      i++;
    }
  }

  // Batch mode
  if (params.batch) {
    const batchFile = params.batch;
    if (!fs.existsSync(batchFile)) {
      console.error(`Arquivo não encontrado: ${batchFile}`);
      process.exit(1);
    }

    const carousels = JSON.parse(fs.readFileSync(batchFile, 'utf-8'));
    console.log(`Gerando ${carousels.length} carrosséis...\n`);

    for (let i = 0; i < carousels.length; i++) {
      const c = carousels[i];
      const dirName = `carousel-${c.date || String(i + 1).padStart(2, '0')}`;
      const outDir = path.join(params.output || OUTPUT_DIR, dirName);
      const theme = c.theme || 'dark';
      const variant = c.variant || params.variant || null;

      console.log(`\n[Carrossel ${i + 1}/${carousels.length}] ${theme} → ${dirName}`);

      const splitData = c.splitData || splitPost(c.linkedin_post, 9);
      const productCta = c.product_cta || null;

      const result = await generateCarousel({ splitData, theme, outputDir: outDir, productCta, variant });
      console.log(`  Total: ${result.totalSlides} slides\n`);
    }

    console.log('Todos os carrosséis gerados!');
    return;
  }

  // Single mode from pre-split JSON
  if (params.input) {
    const inputFile = params.input;
    if (!fs.existsSync(inputFile)) {
      console.error(`Arquivo não encontrado: ${inputFile}`);
      process.exit(1);
    }
    const splitData = JSON.parse(fs.readFileSync(inputFile, 'utf-8'));
    const theme = params.theme || 'dark';
    const variant = params.variant || null;
    const outDir = params.output || path.join(OUTPUT_DIR, `carousel-${Date.now()}`);

    console.log(`Gerando carrossel (${theme})...`);
    await generateCarousel({ splitData, theme, outputDir: outDir, variant });
    return;
  }

  // Single mode from raw post text
  if (params.post) {
    const theme = params.theme || 'dark';
    const variant = params.variant || null;
    const outDir = params.output || path.join(OUTPUT_DIR, `carousel-${Date.now()}`);

    console.log(`Gerando carrossel (${theme})...`);
    const splitData = splitPost(params.post, 9);
    console.log(`  Categoria: ${splitData.category}`);
    console.log(`  Hook: "${splitData.hook}"`);
    console.log(`  Slides: ${splitData.slides.length} conteúdo + hook + CTA\n`);

    await generateCarousel({ splitData, theme, outputDir: outDir, variant });
    return;
  }

  console.error('Uso:');
  console.error('  node generate-carousel.js --post "texto do linkedin" --theme dark --variant v2 --output output/carousel/');
  console.error('  node generate-carousel.js --input split.json --theme dark --variant v2 --output output/carousel/');
  console.error('  node generate-carousel.js --batch carousels.json --variant v2 --output output/');
  process.exit(1);
}

main().catch((err) => {
  console.error('Erro:', err.message);
  process.exit(1);
});
