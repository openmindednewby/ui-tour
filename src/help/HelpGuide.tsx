import React, { useMemo } from 'react';

import { Text, View } from 'react-native';

import { HelpArticleView } from './HelpArticleView';
import { HelpGuideList } from './HelpGuideList';
import { defaultHelpGuideLabels, type HelpGuideLabels } from './helpLabels';
import { helpStyles } from './helpStyles';
import { searchHelp } from './searchHelp';

import type { HelpArticle, HelpCategory } from './helpTypes';
import type { TourTheme } from '../types';

export interface HelpGuideProps {
  articles: readonly HelpArticle[];
  categories: readonly HelpCategory[];
  theme: TourTheme;
  query: string;
  onQueryChange: (next: string) => void;
  selectedId?: string;
  onOpen: (id: string) => void;
  onBack: () => void;
  labels?: HelpGuideLabels;
  twoColumn?: boolean;
  testID?: string;
}

/** Searchable in-app guide: browse by category, search results, or one article; twoColumn keeps the list beside the article. */
export const HelpGuide = ({ articles, categories, theme, query, onQueryChange, selectedId, onOpen, onBack, labels = defaultHelpGuideLabels, twoColumn = false, testID = 'help-guide' }: HelpGuideProps): React.ReactElement => {
  const results = useMemo(() => searchHelp(articles, query), [articles, query]);
  const selected = articles.find((article) => article.id === selectedId);
  const list = <HelpGuideList articles={articles} categories={categories} labels={labels} query={query} results={results} testID={testID} theme={theme} onOpen={onOpen} onQueryChange={onQueryChange} />;
  const view = selected === undefined ? null : <HelpArticleView article={selected} labels={labels} testIdPrefix={testID} theme={theme} onBack={onBack} onOpen={onOpen} />;
  if (!twoColumn) return <View style={helpStyles.root} testID={testID}>{view ?? list}</View>;
  const prompt = labels.selectPrompt ?? defaultHelpGuideLabels.selectPrompt;
  return (
    <View style={helpStyles.twoColumn} testID={testID}>
      <View style={helpStyles.sideColumn} testID={`${testID}-side`}>{list}</View>
      <View style={helpStyles.mainColumn} testID={`${testID}-main`}>
        {view ?? <Text style={[helpStyles.empty, { color: theme.muted, fontFamily: theme.fontFamily }]} testID={`${testID}-prompt`}>{prompt}</Text>}
      </View>
    </View>
  );
};
