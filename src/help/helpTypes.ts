/** A link from one article to a related one. */
export interface HelpRelatedLink {
  readonly id: string;
  readonly label: string;
}

/** One headed block of an article. */
export interface HelpSection {
  readonly heading: string;
  readonly body: string;
}

/** A resolved, display-ready guide article. */
export interface HelpArticle {
  readonly id: string;
  readonly categoryId: string;
  readonly title: string;
  readonly summary: string;
  readonly keywords: readonly string[];
  readonly sections: readonly HelpSection[];
  readonly related: readonly HelpRelatedLink[];
  readonly pages?: readonly string[];
}

/** A browse group of articles. */
export interface HelpCategory {
  readonly id: string;
  readonly label: string;
}

/** One ranked search hit; a higher score is a better match. */
export interface HelpSearchResult {
  readonly article: HelpArticle;
  readonly score: number;
}
