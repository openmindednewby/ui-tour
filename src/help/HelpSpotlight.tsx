import React from 'react';

import { Modal, Text, View } from 'react-native';

import { MODAL_OVERLAY_COLOR } from '@dloizides/ui-feedback';

import { onboardingStyles as s, RING_PAD } from './helpOnboardingStyles';
import { HelpStepNav } from './HelpStepNav';
import { defaultHelpTourLabels, type HelpTourLabels } from './helpTourLabels';
import { useTargetRect } from './useTargetRect';

import type { HelpStep } from './helpOnboardingTypes';
import type { TourTheme } from '../types';

export interface HelpSpotlightProps {
  steps: readonly HelpStep[];
  index: number;
  onIndexChange: (next: number) => void;
  onClose: () => void;
  theme: TourTheme;
  labels?: HelpTourLabels;
  testID?: string;
}

/** A first-run tour: one stop at a time, a ring round the stop's element and a docked card; Esc closes. */
export const HelpSpotlight = ({ steps, index, onIndexChange, onClose, theme, labels = defaultHelpTourLabels, testID = 'help-spotlight' }: HelpSpotlightProps): React.ReactElement | null => {
  const step = steps[index];
  const rect = useTargetRect(step?.targetTestId);
  if (step === undefined) return null;
  const font = { fontFamily: theme.fontFamily };
  return (
    <Modal transparent visible animationType="none" onRequestClose={onClose}>
      <View style={[s.fill, { backgroundColor: MODAL_OVERLAY_COLOR }]} testID={`${testID}-scrim`} />
      {rect === null ? null : (
        <View
          pointerEvents="none"
          style={[s.ring, { borderColor: theme.accent, height: rect.height + RING_PAD * 2, left: rect.x - RING_PAD, top: rect.y - RING_PAD, width: rect.width + RING_PAD * 2 }]}
          testID={`${testID}-ring`}
        />
      )}
      <View style={s.dock}>
        <View accessibilityRole="summary" style={[s.card, { backgroundColor: theme.surface, borderColor: theme.divider, borderRadius: theme.radius }]} testID={testID}>
          <Text accessibilityRole="header" style={[s.title, font, { color: theme.onSurface }]} testID={`${testID}-title`}>{step.title}</Text>
          <Text style={[s.body, font, { color: theme.onSurface }]}>{step.body}</Text>
          <HelpStepNav count={steps.length} index={index} labels={labels} testID={testID} theme={theme} onClose={onClose} onIndexChange={onIndexChange} />
        </View>
      </View>
    </Modal>
  );
};
