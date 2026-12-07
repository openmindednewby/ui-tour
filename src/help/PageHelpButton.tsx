import React, { useState } from 'react';

import { Modal, Pressable, Text, View } from 'react-native';

import { MODAL_OVERLAY_COLOR } from '@dloizides/ui-feedback';

import { onboardingStyles as s } from './helpOnboardingStyles';
import { defaultPageHelpLabels, type PageHelpLabels } from './helpTourLabels';
import { useFocusOnShow } from './useFocusOnShow';

import type { TourTheme } from '../types';

const GLYPH = '?';

export interface PageHelpButtonProps {
  title: string;
  summary: string;
  onOpen: () => void;
  theme: TourTheme;
  labels?: PageHelpLabels;
  testID?: string;
}

/** A round help button for one page; its popover says what the page is for and links to the full article. */
export const PageHelpButton = ({ title, summary, onOpen, theme, labels = defaultPageHelpLabels, testID = 'page-help' }: PageHelpButtonProps): React.ReactElement => {
  const [open, setOpen] = useState(false);
  const font = { fontFamily: theme.fontFamily };
  const close = (): void => setOpen(false);
  const primary = useFocusOnShow(open);
  return (
    <>
      <Pressable accessibilityHint={labels.buttonHint} accessibilityLabel={labels.button} accessibilityRole="button" style={[s.iconButton, { borderColor: theme.divider }]} testID={`${testID}-button`} onPress={(): void => setOpen(true)}>
        <Text style={[s.label, font, { color: theme.accentText ?? theme.accent }]}>{GLYPH}</Text>
      </Pressable>
      <Modal transparent animationType="none" visible={open} onRequestClose={close}>
        <Pressable accessibilityHint={labels.closeHint} accessibilityLabel={labels.close} style={[s.fill, { backgroundColor: MODAL_OVERLAY_COLOR }]} testID={`${testID}-scrim`} onPress={close} />
        <View pointerEvents="box-none" style={s.center}>
          <View accessibilityRole="summary" style={[s.card, { backgroundColor: theme.surface, borderColor: theme.divider, borderRadius: theme.radius }]} testID={testID}>
            <Text accessibilityRole="header" style={[s.title, font, { color: theme.onSurface }]}>{title}</Text>
            <Text style={[s.body, font, { color: theme.onSurface }]}>{summary}</Text>
            <View style={s.navRow}>
              <Pressable accessibilityHint={labels.closeHint} accessibilityLabel={labels.close} accessibilityRole="button" style={s.button} testID={`${testID}-close`} onPress={close}>
                <Text style={[s.label, font, { color: theme.muted }]}>{labels.close}</Text>
              </Pressable>
              <Pressable
                ref={primary}
                accessibilityHint={labels.openHint}
                accessibilityLabel={labels.open}
                accessibilityRole="button"
                style={[s.button, { backgroundColor: theme.accent }]}
                testID={`${testID}-open`}
                onPress={(): void => {
                  close();
                  onOpen();
                }}
              >
                <Text style={[s.label, font, { color: theme.onAccent }]}>{labels.open}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
};
