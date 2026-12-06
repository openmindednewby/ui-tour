import type { HelpArticle, HelpSearchResult } from './helpTypes';

const TITLE_WEIGHT = 3;
const KEYWORD_WEIGHT = 2.5;
const SUMMARY_WEIGHT = 1.5;
const BODY_WEIGHT = 1;

function tokensOf(query: string): string[] {
  return query.toLowerCase().split(/\s+/).filter((token) => token !== '');
}

function bodyOf(article: HelpArticle): string {
  return article.sections.map((section) => `${section.heading} ${section.body}`).join(' ').toLowerCase();
}

function scoreOf(article: HelpArticle, tokens: readonly string[]): number {
  const title = article.title.toLowerCase();
  const keywords = article.keywords.join(' ').toLowerCase();
  const summary = article.summary.toLowerCase();
  const body = bodyOf(article);
  return tokens.reduce((total, token) => {
    const weight =
      (title.includes(token) ? TITLE_WEIGHT : 0) +
      (keywords.includes(token) ? KEYWORD_WEIGHT : 0) +
      (summary.includes(token) ? SUMMARY_WEIGHT : 0) +
      (body.includes(token) ? BODY_WEIGHT : 0);
    return total + weight;
  }, 0);
}

/** Ranks articles against a free-text query; empty query or no match returns []. */
export function searchHelp(articles: readonly HelpArticle[], query: string): HelpSearchResult[] {
  const tokens = tokensOf(query);
  if (tokens.length === 0) return [];
  return articles
    .map((article) => ({ article, score: scoreOf(article, tokens) }))
    .filter((result) => result.score > 0)
    .sort((left, right) => right.score - left.score);
}

/** The id of the first article that lists the given page path. */
export function articleIdForPage(articles: readonly HelpArticle[], page: string): string | undefined {
  return articles.find((article) => (article.pages ?? []).includes(page))?.id;
}
