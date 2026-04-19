const STOPWORDS_PT = new Set([
  'de', 'a', 'o', 'que', 'e', 'do', 'da', 'em', 'um', 'para', 'com', 'não',
  'uma', 'os', 'no', 'se', 'na', 'por', 'mais', 'as', 'dos', 'como', 'mas',
  'ao', 'ele', 'das', 'à', 'seu', 'sua', 'ou', 'quando', 'muito', 'nos',
  'já', 'eu', 'também', 'só', 'pelo', 'pela', 'até', 'isso', 'ela', 'entre',
  'depois', 'sem', 'mesmo', 'mesma', 'aos', 'seus', 'quem', 'nas', 'me', 'esse',
  'eles', 'você', 'essa', 'num', 'nem', 'suas', 'meu', 'às', 'minha',
  'numa', 'pelos', 'elas', 'qual', 'nós', 'lhe', 'deles', 'essas', 'esses',
  'pelas', 'este', 'dele', 'tu', 'te', 'vocês', 'vos', 'lhes', 'meus',
  'minhas', 'teu', 'tua', 'teus', 'tuas', 'nosso', 'nossa', 'nossos',
  'nossas', 'isto', 'esta',
]);

function tokenize(text) {
  if (!text || typeof text !== 'string') return new Set();
  const cleaned = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 3 && !STOPWORDS_PT.has(t));
  return new Set(cleaned);
}

function jaccard(setA, setB) {
  if (setA.size === 0 && setB.size === 0) return 0;
  let intersection = 0;
  for (const x of setA) if (setB.has(x)) intersection++;
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

function dedupeByJaccard(posts, threshold = 0.55) {
  const accepted = [];
  const acceptedTokens = [];
  for (const post of posts) {
    const tokens = tokenize(post.content);
    let isDup = false;
    for (const tks of acceptedTokens) {
      if (jaccard(tokens, tks) >= threshold) {
        isDup = true;
        break;
      }
    }
    if (!isDup) {
      accepted.push(post);
      acceptedTokens.push(tokens);
    }
  }
  return accepted;
}

// Longer names first so Wordz does not shadow WordzAI.
const PRODUCTS = [
  'WordzAI',
  'Design as a Service',
  'Wordz',
  'Rankz',
  'Postz',
  'Statz',
  'Emily',
  'Marfin',
];

function detectProducts(text) {
  if (!text || typeof text !== 'string') return [];
  const found = new Map(); // name -> first-match index
  for (const name of PRODUCTS) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
    const re = new RegExp(`\\b${escaped}\\b`, 'i');
    const match = text.match(re);
    if (match) {
      const idx = match.index;
      let overlaps = false;
      for (const [otherName, otherIdx] of found.entries()) {
        if (otherIdx === idx && otherName.toLowerCase().includes(name.toLowerCase())) {
          overlaps = true;
          break;
        }
        const otherEnd = otherIdx + otherName.length;
        if (idx >= otherIdx && idx < otherEnd) {
          overlaps = true;
          break;
        }
      }
      if (!overlaps) found.set(name, idx);
    }
  }
  return [...found.entries()]
    .sort((a, b) => a[1] - b[1])
    .map(([name]) => name);
}

function normalizePost(raw) {
  const postedAt = raw.postedAt?.date ?? null;
  const dateISO = postedAt ? postedAt.substring(0, 10) : null;
  return {
    id: raw.id,
    content: raw.content ?? '',
    likes: raw.engagement?.likes ?? 0,
    comments: raw.engagement?.comments ?? 0,
    shares: raw.engagement?.shares ?? 0,
    postedAt,
    dateISO,
    linkedinUrl: raw.linkedinUrl ?? null,
    authorId: raw.author?.publicIdentifier ?? null,
    hasImages: Array.isArray(raw.postImages) && raw.postImages.length > 0,
  };
}

const REPOST_PREFIXES = [/^repost:\s/i, /^reposted\b/i];

function filterPost(post, { minChars = 400, authorId = 'ivancordeirojunior' } = {}) {
  if (!post.content || typeof post.content !== 'string') return false;
  if (post.content.length < minChars) return false;
  if (post.authorId !== authorId) return false;
  for (const re of REPOST_PREFIXES) {
    if (re.test(post.content)) return false;
  }
  return true;
}

function scoreEngagement({ likes = 0, comments = 0, shares = 0 }) {
  return likes + 2 * comments + 3 * shares;
}

function assignThemes(posts) {
  return posts.map((p, i) => ({ ...p, theme: i % 2 === 0 ? 'dark' : 'light' }));
}

module.exports = {
  tokenize,
  jaccard,
  dedupeByJaccard,
  detectProducts,
  normalizePost,
  filterPost,
  scoreEngagement,
  assignThemes,
};
