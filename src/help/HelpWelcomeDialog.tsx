import React from 'react';

import { Modal, Text, View } from 'react-native';

import { onboardingStyles as s } from './helpOnboardingStyles';
import { HelpStepNav } from './HelpStepNav';
import { defaultHelpTourLabels, type HelpTourLabels } from './helpTourLabels';

import type { HelpStep } from './helpOnboardingTypes';
import type { TourTheme } from '../types';

export interface HelpWelcomeDialogProps {
  slides: readonly HelpStep[];
  index: number;
  onIndexChange: (next: number) => void;
  onClose: () => void;
  theme: TourTheme;
  labels?: HelpTourLabels;
  testID?: string;
}

/** A centred welcome dialog of a few slides with Back, Skip and Next; Esc closes. */
export const HelpWelcomeDialog = ({ slides, index, onIndexChange, onClose, theme, labels = defaultHelpTourLabels, testID = 'help-welcome' }: HelpWelcomeDialogProps): React.ReactElement | null => {
  const slide = slides[index];
  if (slide === undefined) return null;
  const font = { fontFamily: theme.fontFamily };
  return (
    <Modal transparent visible animationType="none" onRequestClose={onClose}>
      <View style={[s.fill, s.scrim, { backgroundColor: theme.scrim }]} />
      <View style={s.center}>
        <View accessibilityRole="alert" style={[s.card, { backgroundColor: theme.surface, borderColor: theme.divider, borderRadius: theme.radius }]} testID={testID}>
          <Text accessibilityRole="header" style={[s.title, font, { color: theme.onSurface }]} testID={`${testID}-title`}>{slide.title}</Text>
          <Text style={[s.body, font, { color: theme.onSurface }]}>{slide.body}</Text>
          <HelpStepNav count={slides.length} index={index} labels={labels} testID={testID} theme={theme} onClose={onClose} onIndexChange={onIndexChange} />
        </View>
      </View>
    </Modal>
  );
};
