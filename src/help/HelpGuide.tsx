import React, { useMemo } from 'react';

import { Text, TextInput, View } from 'react-native';

import { HelpArticleRow } from './HelpArticleRow';
import { HelpArticleView } from './HelpArticleView';
import { defaultHelpGuideLabels, type HelpGuideLabels } from './helpLabels';
import { helpStyles } from './helpStyles';
import { searchHelp } from './searchHelp';
import { formatLabel } from '../labels';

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
  testID?: string;
}

/** Searchable in-app guide: browse by category, search results, or one article. */
export const HelpGuide = ({ articles, categories, theme, query, onQueryChange, selectedId, onOpen, onBack, labels = defaultHelpGuideLabels, testID = 'help-guide' }: HelpGuideProps): React.ReactElement => {
  const results = useMemo(() => searchHelp(articles, query), [articles, query]);
  const selected = articles.find((article) => article.id === selectedId);
  const font = { fontFamily: theme.fontFamily };
  const rowOf = (article: HelpArticle): React.ReactElement => (
    <HelpArticleRow key={article.id} article={article} hint={labels.rowHint} testIdPrefix={testID} theme={theme} onOpen={onOpen} />
  );
  const body = (): React.ReactElement => {
    if (selected !== undefined) return <HelpArticleView article={selected} labels={labels} testIdPrefix={testID} theme={theme} onBack={onBack} onOpen={onOpen} />;
    if (query.trim() !== '' && results.length === 0)
      return <Text style={[helpStyles.empty, font, { color: theme.muted }]} testID={`${testID}-empty`}>{formatLabel(labels.emptyResults, query.trim())}</Text>;
    if (query.trim() !== '') return <View style={helpStyles.rows} testID={`${testID}-results`}>{results.map((result) => rowOf(result.article))}</View>;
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
    <View style={helpStyles.root} testID={testID}>
      {selected === undefined && (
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
      )}
      {body()}
    </View>
  );
};
