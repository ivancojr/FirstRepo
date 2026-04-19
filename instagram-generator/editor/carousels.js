// Gallery + editor for top 50 carousels.

const state = {
  entries: [],
  selected: new Set(),
  currentIndex: null,
};

const els = {
  grid: document.getElementById('grid'),
  stats: document.getElementById('stats'),
  selectAll: document.getElementById('select-all'),
  selectNone: document.getElementById('select-none'),
  exportBtn: document.getElementById('export-btn'),
  modal: document.getElementById('detail-modal'),
  closeModal: document.getElementById('close-modal'),
  detailTitle: document.getElementById('detail-title'),
  detailSubtitle: document.getElementById('detail-subtitle'),
  slidesPreview: document.getElementById('slides-preview'),
  editPost: document.getElementById('edit-post'),
  editTheme: document.getElementById('edit-theme'),
  editDate: document.getElementById('edit-date'),
  ctaName: document.getElementById('cta-name'),
  ctaUrl: document.getElementById('cta-url'),
  clearCta: document.getElementById('clear-cta'),
  metaScore: document.getElementById('meta-score'),
  metaEngagement: document.getElementById('meta-engagement'),
  metaProducts: document.getElementById('meta-products'),
  metaUrl: document.getElementById('meta-url'),
  saveEdit: document.getElementById('save-edit'),
  regenBtn: document.getElementById('regen-btn'),
  modalStatus: document.getElementById('modal-status'),
};

async function api(path, options = {}) {
  const res = await fetch(path, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(err.error || res.statusText);
  }
  return res.json();
}

function snippet(text, max = 160) {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  return clean.length > max ? clean.substring(0, max) + '…' : clean;
}

function clearChildren(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
}

function renderStats() {
  const total = state.entries.length;
  const sel = state.selected.size;
  const withCta = state.entries.filter((e) => e.product_cta).length;
  els.stats.textContent = `${total} carrosséis · ${sel} selecionados · ${withCta} com CTA`;
}

function renderGrid() {
  clearChildren(els.grid);
  for (const entry of state.entries) {
    const card = document.createElement('div');
    card.className = 'card' + (state.selected.has(entry.index) ? ' selected' : '');
    card.dataset.index = entry.index;

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'card-checkbox';
    checkbox.checked = state.selected.has(entry.index);
    checkbox.addEventListener('click', (e) => e.stopPropagation());
    checkbox.addEventListener('change', (e) => {
      if (e.target.checked) state.selected.add(entry.index);
      else state.selected.delete(entry.index);
      card.classList.toggle('selected', e.target.checked);
      renderStats();
    });
    card.appendChild(checkbox);

    if (entry.product_cta) {
      const tag = document.createElement('div');
      tag.className = 'card-cta-tag';
      tag.textContent = 'CTA';
      card.appendChild(tag);
    }

    if (entry.previewUrl) {
      const img = document.createElement('img');
      img.className = 'card-preview';
      img.src = entry.previewUrl;
      img.alt = `Carousel ${entry.index + 1}`;
      img.loading = 'lazy';
      card.appendChild(img);
    } else {
      const missing = document.createElement('div');
      missing.className = 'card-preview missing';
      missing.textContent = 'sem preview';
      card.appendChild(missing);
    }

    const body = document.createElement('div');
    body.className = 'card-body';

    const header = document.createElement('div');
    header.className = 'card-header';
    const rank = document.createElement('span');
    rank.className = 'card-rank';
    rank.textContent = `#${entry.index + 1}`;
    header.appendChild(rank);
    const theme = document.createElement('span');
    theme.className = `card-theme ${entry.theme}`;
    theme.textContent = entry.theme;
    header.appendChild(theme);
    body.appendChild(header);

    const snip = document.createElement('div');
    snip.className = 'card-snippet';
    snip.textContent = snippet(entry.linkedin_post);
    body.appendChild(snip);

    const products = document.createElement('div');
    products.className = 'card-products';
    for (const p of entry.mentioned_products || []) {
      const tag = document.createElement('span');
      tag.className = 'card-product';
      tag.textContent = p;
      products.appendChild(tag);
    }
    body.appendChild(products);

    const meta = document.createElement('div');
    meta.className = 'card-meta';
    const score = document.createElement('span');
    score.className = 'card-score';
    score.textContent = (entry.engagement_score || 0).toLocaleString('pt-BR');
    meta.appendChild(score);
    const date = document.createElement('span');
    date.className = 'card-date';
    date.textContent = entry.date;
    meta.appendChild(date);
    body.appendChild(meta);

    card.appendChild(body);

    card.addEventListener('click', () => openDetail(entry.index));
    els.grid.appendChild(card);
  }
  renderStats();
}

function openDetail(index) {
  const entry = state.entries.find((e) => e.index === index);
  if (!entry) return;
  state.currentIndex = index;

  els.detailTitle.textContent = `#${index + 1} · Score ${(entry.engagement_score || 0).toLocaleString('pt-BR')} · ${entry.theme}`;
  els.detailSubtitle.textContent = entry.date;

  clearChildren(els.slidesPreview);
  for (const url of entry.slides || []) {
    const img = document.createElement('img');
    img.src = url;
    img.alt = 'slide';
    els.slidesPreview.appendChild(img);
  }

  els.editPost.value = entry.linkedin_post || '';
  els.editTheme.value = entry.theme || 'dark';
  els.editDate.value = entry.date || '';

  if (entry.product_cta) {
    els.ctaName.value = entry.product_cta.name || '';
    els.ctaUrl.value = entry.product_cta.url || '';
  } else {
    els.ctaName.value = '';
    els.ctaUrl.value = '';
  }

  els.metaScore.textContent = (entry.engagement_score || 0).toLocaleString('pt-BR');
  els.metaProducts.textContent = (entry.mentioned_products || []).join(', ') || '—';
  if (entry.linkedin_url) {
    els.metaUrl.href = entry.linkedin_url;
    els.metaUrl.textContent = entry.linkedin_url;
  } else {
    els.metaUrl.href = '#';
    els.metaUrl.textContent = '—';
  }

  els.modalStatus.textContent = '';
  els.modal.classList.remove('hidden');
}

function closeDetail() {
  state.currentIndex = null;
  els.modal.classList.add('hidden');
}

function buildPayload() {
  const name = els.ctaName.value.trim();
  const url = els.ctaUrl.value.trim();
  const product_cta = (name && url) ? { name, url } : null;
  return {
    linkedin_post: els.editPost.value,
    theme: els.editTheme.value,
    date: els.editDate.value.trim(),
    product_cta,
  };
}

async function saveCurrent() {
  if (state.currentIndex == null) return null;
  const payload = buildPayload();
  els.modalStatus.textContent = 'salvando...';
  try {
    const result = await api(`/api/carousels/${state.currentIndex}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    const idx = state.entries.findIndex((e) => e.index === state.currentIndex);
    if (idx >= 0) {
      state.entries[idx] = { ...state.entries[idx], ...result.entry };
    }
    els.modalStatus.textContent = 'salvo';
    renderGrid();
    return result;
  } catch (err) {
    els.modalStatus.textContent = `erro: ${err.message}`;
    throw err;
  }
}

async function regenerateCurrent() {
  if (state.currentIndex == null) return;
  els.modalStatus.textContent = 'salvando...';
  try {
    await saveCurrent();
    els.modalStatus.textContent = 'regenerando... (pode levar 20-40s)';
    const result = await api(`/api/carousels/${state.currentIndex}/regenerate`, {
      method: 'POST',
      body: JSON.stringify({}),
    });
    const idx = state.entries.findIndex((e) => e.index === state.currentIndex);
    if (idx >= 0) state.entries[idx] = result.entry;
    els.modalStatus.textContent = 'regenerado';
    const bust = `?t=${Date.now()}`;
    els.slidesPreview.querySelectorAll('img').forEach((img) => {
      const base = img.src.split('?')[0];
      img.src = base + bust;
    });
    renderGrid();
    const card = els.grid.querySelector(`[data-index="${state.currentIndex}"] img.card-preview`);
    if (card && card.src) card.src = card.src.split('?')[0] + bust;
  } catch (err) {
    els.modalStatus.textContent = `erro: ${err.message}`;
  }
}

async function load() {
  try {
    const data = await api('/api/carousels');
    state.entries = data.entries;
    state.selected.clear();
    renderGrid();
  } catch (err) {
    clearChildren(els.grid);
    const div = document.createElement('div');
    div.className = 'loading';
    div.style.color = '#E94560';
    div.textContent = `Erro: ${err.message}`;
    els.grid.appendChild(div);
  }
}

els.selectAll.addEventListener('click', () => {
  for (const e of state.entries) state.selected.add(e.index);
  renderGrid();
});

els.selectNone.addEventListener('click', () => {
  state.selected.clear();
  renderGrid();
});

els.exportBtn.addEventListener('click', async () => {
  if (state.selected.size === 0) {
    alert('Nenhum carrossel selecionado');
    return;
  }
  const indices = [...state.selected].sort((a, b) => a - b);
  try {
    const res = await fetch('/api/carousels/export', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ indices }),
    });
    if (!res.ok) throw new Error('Export failed');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'carousels-approved.json';
    a.click();
    URL.revokeObjectURL(url);
  } catch (err) {
    alert('Erro ao exportar: ' + err.message);
  }
});

els.closeModal.addEventListener('click', closeDetail);
els.modal.addEventListener('click', (e) => {
  if (e.target === els.modal) closeDetail();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !els.modal.classList.contains('hidden')) closeDetail();
});

els.clearCta.addEventListener('click', () => {
  els.ctaName.value = '';
  els.ctaUrl.value = '';
});

els.saveEdit.addEventListener('click', () => {
  saveCurrent().catch(() => {});
});

els.regenBtn.addEventListener('click', () => {
  regenerateCurrent();
});

load();
