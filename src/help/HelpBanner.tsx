import React from 'react';

import { Pressable, Text, View } from 'react-native';

import { helpStyles } from './helpStyles';

import type { TourTheme } from '../types';

export interface HelpBannerProps {
  message: string;
  actionLabel: string;
  actionHint: string;
  onAction: () => void;
  dismissLabel: string;
  dismissHint: string;
  onDismiss: () => void;
  theme: TourTheme;
  testID?: string;
}

/** A quiet one-line banner with one action and a dismiss; nothing opens on its own. */
export const HelpBanner = ({ message, actionLabel, actionHint, onAction, dismissLabel, dismissHint, onDismiss, theme, testID = 'help-banner' }: HelpBannerProps): React.ReactElement => {
  const font = { fontFamily: theme.fontFamily };
  return (
    <View accessibilityRole="summary" style={[helpStyles.banner, { backgroundColor: theme.surface, borderColor: theme.divider }]} testID={testID}>
      <Text style={[helpStyles.bannerText, font, { color: theme.onSurface }]}>{message}</Text>
      <Pressable accessibilityHint={actionHint} accessibilityLabel={actionLabel} accessibilityRole="button" style={helpStyles.bannerButton} testID={`${testID}-action`} onPress={onAction}>
        <Text style={[helpStyles.link, font, { color: theme.accentText ?? theme.accent }]}>{actionLabel}</Text>
      </Pressable>
      <Pressable accessibilityHint={dismissHint} accessibilityLabel={dismissLabel} accessibilityRole="button" style={helpStyles.bannerButton} testID={`${testID}-dismiss`} onPress={onDismiss}>
        <Text style={[helpStyles.link, font, { color: theme.muted }]}>{dismissLabel}</Text>
      </Pressable>
    </View>
  );
};
