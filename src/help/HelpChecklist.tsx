import React from 'react';

import { Pressable, Text, View } from 'react-native';

import { onboardingStyles as s } from './helpOnboardingStyles';

import type { HelpChecklistItem } from './helpOnboardingTypes';
import type { TourTheme } from '../types';

export interface HelpChecklistProps {
  title: string;
  progress: string;
  items: readonly HelpChecklistItem[];
  onItem: (id: string) => void;
  dismissLabel: string;
  dismissHint: string;
  onDismiss: () => void;
  theme: TourTheme;
  testID?: string;
}

/** A welcome checklist card: each row opens its first step, done rows are ticked; nothing opens on its own. */
export const HelpChecklist = ({ title, progress, items, onItem, dismissLabel, dismissHint, onDismiss, theme, testID = 'help-checklist' }: HelpChecklistProps): React.ReactElement => {
  const font = { fontFamily: theme.fontFamily };
  return (
    <View accessibilityRole="summary" style={[s.card, { backgroundColor: theme.surface, borderColor: theme.divider, borderRadius: theme.radius }]} testID={testID}>
      <View style={s.navRow}>
        <Text accessibilityRole="header" style={[s.title, font, { color: theme.onSurface }]}>{title}</Text>
        <View style={s.spacer} />
        <Text style={[s.progress, font, { color: theme.muted }]} testID={`${testID}-progress`}>{progress}</Text>
      </View>
      {items.map((item) => (
        <Pressable
          key={item.id}
          accessibilityHint={item.hint}
          accessibilityLabel={item.label}
          accessibilityRole="button"
          accessibilityState={{ checked: item.done }}
          style={s.checkRow}
          testID={`${testID}-item-${item.id}`}
          onPress={(): void => onItem(item.id)}
        >
          <View style={[s.check, { backgroundColor: item.done ? theme.accent : theme.surface, borderColor: item.done ? theme.accent : theme.divider }]} />
          <Text style={[s.body, font, { color: item.done ? theme.muted : theme.onSurface }]}>{item.label}</Text>
        </Pressable>
      ))}
      <Pressable accessibilityHint={dismissHint} accessibilityLabel={dismissLabel} accessibilityRole="button" style={[s.button, { alignSelf: 'flex-end' }]} testID={`${testID}-dismiss`} onPress={onDismiss}>
        <Text style={[s.label, font, { color: theme.muted }]}>{dismissLabel}</Text>
      </Pressable>
    </View>
  );
};
