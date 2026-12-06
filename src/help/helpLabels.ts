/** Every string the help guide shows; the app passes translated values. */
export interface HelpGuideLabels {
  searchLabel: string;
  searchHint: string;
  searchPlaceholder: string;
  emptyResults: string;
  rowHint: string;
  back: string;
  backHint: string;
  related: string;
  selectPrompt?: string;
}

export const defaultHelpGuideLabels: HelpGuideLabels = {
  searchLabel: 'Search the guide',
  searchHint: 'Type a word to filter the articles',
  searchPlaceholder: 'Search the guide',
  emptyResults: 'No articles match "{{p1}}"',
  rowHint: 'Opens the article',
  back: 'All articles',
  backHint: 'Goes back to the article list',
  related: 'Related',
  selectPrompt: 'Choose an article to read it here',
};
