import React, { useCallback } from 'react';

import { Pressable, Text } from 'react-native';

import { helpStyles } from './helpStyles';

import type { HelpArticle } from './helpTypes';
import type { TourTheme } from '../types';

export interface HelpArticleRowProps {
  article: HelpArticle;
  theme: TourTheme;
  hint: string;
  testIdPrefix: string;
  onOpen: (id: string) => void;
}

/** One pressable article row: title and a two-line summary. */
export const HelpArticleRow = ({ article, theme, hint, testIdPrefix, onOpen }: HelpArticleRowProps): React.ReactElement => {
  const handlePress = useCallback((): void => onOpen(article.id), [onOpen, article.id]);
  return (
    <Pressable
      accessibilityHint={hint}
      accessibilityLabel={article.title}
      accessibilityRole="button"
      style={({ pressed }): object[] => [helpStyles.row, { backgroundColor: theme.surface }, pressed ? helpStyles.pressed : {}]}
      testID={`${testIdPrefix}-row-${article.id}`}
      onPress={handlePress}
    >
      <Text style={[helpStyles.rowTitle, { color: theme.onSurface, fontFamily: theme.fontFamily }]}>{article.title}</Text>
      <Text numberOfLines={2} style={[helpStyles.snippet, { color: theme.muted, fontFamily: theme.fontFamily }]}>
        {article.summary}
      </Text>
    </Pressable>
  );
};
