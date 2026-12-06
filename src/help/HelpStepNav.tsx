import React from 'react';

import { Pressable, Text, View } from 'react-native';

import { onboardingStyles as s } from './helpOnboardingStyles';
import { useFocusOnShow } from './useFocusOnShow';
import { formatLabel } from '../labels';

import type { HelpTourLabels } from './helpTourLabels';
import type { TourTheme } from '../types';

export interface HelpStepNavProps {
  index: number;
  count: number;
  labels: HelpTourLabels;
  theme: TourTheme;
  onIndexChange: (next: number) => void;
  onClose: () => void;
  testID: string;
}

/** Progress plus Back, Skip and Next (Done on the last step) for a step tour or welcome dialog. */
export const HelpStepNav = ({ index, count, labels, theme, onIndexChange, onClose, testID }: HelpStepNavProps): React.ReactElement => {
  const font = { fontFamily: theme.fontFamily };
  const last = index >= count - 1;
  const primary = useFocusOnShow(true, index);
  const link = [s.label, font, { color: theme.accentText ?? theme.accent }];
  return (
    <View style={s.navRow}>
      <Text style={[s.progress, font, { color: theme.muted }]} testID={`${testID}-progress`}>{formatLabel(labels.progress, String(index + 1), String(count))}</Text>
      <View style={s.spacer} />
      {last ? null : (
        <Pressable accessibilityHint={labels.skipHint} accessibilityLabel={labels.skip} accessibilityRole="button" style={s.button} testID={`${testID}-skip`} onPress={onClose}>
          <Text style={[s.label, font, { color: theme.muted }]}>{labels.skip}</Text>
        </Pressable>
      )}
      {index > 0 ? (
        <Pressable accessibilityHint={labels.backHint} accessibilityLabel={labels.back} accessibilityRole="button" style={s.button} testID={`${testID}-back`} onPress={(): void => onIndexChange(index - 1)}>
          <Text style={link}>{labels.back}</Text>
        </Pressable>
      ) : null}
      <Pressable
        ref={primary}
        accessibilityHint={last ? labels.doneHint : labels.nextHint}
        accessibilityLabel={last ? labels.done : labels.next}
        accessibilityRole="button"
        style={[s.button, { backgroundColor: theme.accent }]}
        testID={`${testID}-${last ? 'done' : 'next'}`}
        onPress={(): void => (last ? onClose() : onIndexChange(index + 1))}
      >
        <Text style={[s.label, font, { color: theme.onAccent }]}>{last ? labels.done : labels.next}</Text>
      </Pressable>
    </View>
  );
};
