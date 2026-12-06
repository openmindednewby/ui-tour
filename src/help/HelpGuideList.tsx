import React from 'react';

import { Text, TextInput, View } from 'react-native';

import { HelpArticleRow } from './HelpArticleRow';
import { helpStyles } from './helpStyles';
import { formatLabel } from '../labels';

import type { HelpGuideLabels } from './helpLabels';
import type { HelpArticle, HelpCategory, HelpSearchResult } from './helpTypes';
import type { TourTheme } from '../types';

export interface HelpGuideListProps {
  articles: readonly HelpArticle[];
  categories: readonly HelpCategory[];
  results: readonly HelpSearchResult[];
  query: string;
  onQueryChange: (next: string) => void;
  onOpen: (id: string) => void;
  labels: HelpGuideLabels;
  theme: TourTheme;
  testID: string;
}

/** The guide's search box over its browse list or search results. */
export const HelpGuideList = ({ articles, categories, results, query, onQueryChange, onOpen, labels, theme, testID }: HelpGuideListProps): React.ReactElement => {
  const font = { fontFamily: theme.fontFamily };
  const trimmed = query.trim();
  const rowOf = (article: HelpArticle): React.ReactElement => (
    <HelpArticleRow key={article.id} article={article} hint={labels.rowHint} testIdPrefix={testID} theme={theme} onOpen={onOpen} />
  );
  const body = (): React.ReactElement => {
    if (trimmed !== '' && results.length === 0)
      return <Text style={[helpStyles.empty, font, { color: theme.muted }]} testID={`${testID}-empty`}>{formatLabel(labels.emptyResults, trimmed)}</Text>;
    if (trimmed !== '') return <View style={helpStyles.rows} testID={`${testID}-results`}>{results.map((result) => rowOf(result.article))}</View>;
    return (
      <View style={helpStyles.browse} testID={`${testID}-browse`}>
        {categories.map((category) => (
          <View key={category.id} testID={`${testID}-category-${category.id}`}>
            <Text accessibilityRole="header" style={[helpStyles.heading, font, { color: theme.muted }]}>{category.label}</Text>
            <View style={helpStyles.rows}>{articles.filter((article) => article.categoryId === category.id).map(rowOf)}</View>
          </View>
        ))}
      </View>
    );
  };
  return (
    <View style={helpStyles.listPane}>
      <TextInput
        autoFocus
        accessibilityHint={labels.searchHint}
        accessibilityLabel={labels.searchLabel}
        placeholder={labels.searchPlaceholder}
        placeholderTextColor={theme.muted}
        style={[helpStyles.search, font, { borderColor: theme.divider, color: theme.onSurface }]}
        testID={`${testID}-search`}
        value={query}
        onChangeText={onQueryChange}
      />
      {body()}
    </View>
  );
};
