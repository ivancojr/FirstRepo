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

module.exports = { tokenize, jaccard, dedupeByJaccard };
