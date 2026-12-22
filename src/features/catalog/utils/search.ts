/**
 * In-memory product search used while the catalog is mock data.
 * Stand-in for the planned `search_products` RPC (Postgres FTS + pg_trgm):
 * same contract — every query token must match, results carry a relevance score.
 */

const CJK = /[\u3040-\u30ff\u3400-\u9fff]/;

/** NFKC (full-width → half-width), lower case, 台 ≡ 臺, strip spaces and decorative punctuation. */
export function normalizeText(input: string): string {
  return input
    .normalize("NFKC")
    .toLowerCase()
    .replace(/台/g, "臺")
    .replace(/[\s・·、，,。．.／/（）()「」『』!！?？:：;；'"`~～\-_|]+/g, "");
}

export function tokenize(query: string): string[] {
  return query
    .normalize("NFKC")
    .split(/\s+/)
    .map(normalizeText)
    .filter(Boolean);
}

function bigrams(s: string): string[] {
  const out: string[] = [];
  for (let i = 0; i < s.length - 1; i++) out.push(s.slice(i, i + 2));
  return out;
}

/**
 * 0 = no match, 1 = fuzzy (most CJK bigrams present, e.g. 「兔兔娃娃」→「麻糬兔兔絨毛娃娃」),
 * 2 = exact substring.
 */
function tokenScore(token: string, text: string): 0 | 1 | 2 {
  if (text.includes(token)) return 2;
  if (token.length >= 3 && CJK.test(token)) {
    const grams = bigrams(token);
    const hits = grams.filter((g) => text.includes(g)).length;
    if (hits / grams.length >= 0.66) return 1;
  }
  return 0;
}

export interface SearchDocument {
  /** Product name — matches here rank highest */
  title: string;
  /** Category, description, features, specs, variant names… */
  body: string[];
}

/** Relevance score; 0 means the document does not match every token. */
export function scoreDocument(tokens: readonly string[], doc: SearchDocument): number {
  if (tokens.length === 0) return 1;
  const title = normalizeText(doc.title);
  const body = normalizeText(doc.body.join(" "));

  let score = 0;
  for (const token of tokens) {
    const inTitle = tokenScore(token, title);
    const inBody = inTitle === 2 ? 0 : tokenScore(token, body);
    if (inTitle === 0 && inBody === 0) return 0;
    score += inTitle * 3 + inBody;
  }
  return score;
}
