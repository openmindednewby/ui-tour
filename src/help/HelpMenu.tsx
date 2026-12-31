import React, { useRef, useState } from 'react';

import { Modal, Pressable, Text, View, useWindowDimensions } from 'react-native';

import { MENU_MIN, onboardingStyles as s } from './helpOnboardingStyles';
import { menuAnchor, type MenuAnchor } from './menuAnchor';
import { revealStyle } from './menuReveal';
import { useAfterDismiss } from './useAfterDismiss';
import { useFocusOnShow } from './useFocusOnShow';

import type { HelpMenuItem } from './helpOnboardingTypes';
import type { TourTheme } from '../types';

export interface HelpMenuProps {
  label: string;
  hint: string;
  items: readonly HelpMenuItem[];
  theme: TourTheme;
  triggerColor?: string;
  testID?: string;
}

/** A Help button that opens a short menu of links; choosing one or Esc or a tap outside closes it. */
export const HelpMenu = ({ label, hint, items, theme, triggerColor, testID = 'help-menu' }: HelpMenuProps): React.ReactElement => {
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState<MenuAnchor | null>(null);
  const trigger = useRef<View | null>(null);
  const { width } = useWindowDimensions();
  const font = { fontFamily: theme.fontFamily };
  const close = (): void => {
    setOpen(false);
    setAnchor(null);
  };
  const first = useFocusOnShow(open);
  const afterDismiss = useAfterDismiss();
  const hidden = revealStyle(anchor !== null);
  const openMenu = (): void => {
    setOpen(true);
    const node = trigger.current as (View & { getBoundingClientRect?: () => DOMRect }) | null;
    const place = (x: number, y: number, w: number, h: number): void => setAnchor(w > 0 ? menuAnchor({ x, y, width: w, height: h }, width, MENU_MIN) : null);
    if (node?.getBoundingClientRect !== undefined) {
      const box = node.getBoundingClientRect();
      place(box.left, box.top, box.width, box.height);
    } else node?.measureInWindow(place);
  };
  return (
    <>
      <Pressable accessibilityHint={hint} accessibilityLabel={label} accessibilityRole="button" aria-expanded={open} aria-haspopup="menu" ref={trigger} style={s.trigger} testID={`${testID}-trigger`} onPress={openMenu}>
        <Text style={[s.label, font, { color: triggerColor ?? theme.onSurface }]}>{label}</Text>
      </Pressable>
      <Modal transparent animationType="none" visible={open} onDismiss={afterDismiss.onDismiss} onRequestClose={close}>
        <Pressable accessibilityHint={hint} accessibilityLabel={label} style={s.fill} testID={`${testID}-outside`} onPress={close} />
        <View accessibilityRole="menu" pointerEvents={hidden === null ? 'auto' : 'none'} style={[s.menu, anchor, { backgroundColor: theme.surface, borderColor: theme.divider, borderRadius: theme.radius }, hidden]} testID={testID}>
          {items.map((item, at) => (
            <Pressable
              key={item.id}
              ref={at === 0 ? first : undefined}
              accessibilityHint={item.hint}
              accessibilityLabel={item.label}
              accessibilityRole="menuitem"
              style={s.menuItem}
              testID={`${testID}-item-${item.id}`}
              onPress={(): void => {
                afterDismiss.schedule(item.onPress);
                close();
              }}
            >
              <Text style={[s.label, font, { color: theme.onSurface }]}>{item.label}</Text>
            </Pressable>
          ))}
        </View>
      </Modal>
    </>
  );
};
