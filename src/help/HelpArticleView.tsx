import React from 'react';

import { Pressable, Text, View } from 'react-native';

import { helpStyles } from './helpStyles';

import type { HelpGuideLabels } from './helpLabels';
import type { HelpArticle } from './helpTypes';
import type { TourTheme } from '../types';

export interface HelpArticleViewProps {
  article: HelpArticle;
  theme: TourTheme;
  labels: HelpGuideLabels;
  testIdPrefix: string;
  onOpen: (id: string) => void;
  onBack: () => void;
}

/** One article: back link, title, summary, headed sections and related links. */
export const HelpArticleView = ({ article, theme, labels, testIdPrefix, onOpen, onBack }: HelpArticleViewProps): React.ReactElement => {
  const font = { fontFamily: theme.fontFamily };
  return (
    <View style={helpStyles.article} testID={`${testIdPrefix}-article`}>
      <Pressable accessibilityHint={labels.backHint} accessibilityLabel={labels.back} accessibilityRole="button" style={helpStyles.back} testID={`${testIdPrefix}-back`} onPress={onBack}>
        <Text style={[helpStyles.link, font, { color: theme.accentText ?? theme.accent }]}>{labels.back}</Text>
      </Pressable>
      <Text accessibilityRole="header" style={[helpStyles.title, font, { color: theme.onSurface }]}>{article.title}</Text>
      <Text style={[helpStyles.summary, font, { color: theme.muted }]}>{article.summary}</Text>
      {article.sections.map((section) => (
        <View key={section.heading} style={helpStyles.section}>
          <Text accessibilityRole="header" style={[helpStyles.subheading, font, { color: theme.muted }]}>{section.heading}</Text>
          <Text style={[helpStyles.body, font, { color: theme.onSurface }]}>{section.body}</Text>
        </View>
      ))}
      {article.related.length > 0 && (
        <View style={helpStyles.section}>
          <Text style={[helpStyles.subheading, font, { color: theme.muted }]}>{labels.related}</Text>
          {article.related.map((link) => (
            <Pressable key={link.id} accessibilityHint={labels.rowHint} accessibilityLabel={link.label} accessibilityRole="link" style={helpStyles.back} testID={`${testIdPrefix}-related-${link.id}`} onPress={(): void => onOpen(link.id)}>
              <Text style={[helpStyles.link, font, { color: theme.accentText ?? theme.accent }]}>{link.label}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
};
