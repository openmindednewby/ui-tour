import { StyleSheet } from 'react-native';

import { MIN_HIT } from './helpStyles';

const GAP_XS = 4;
const GAP_S = 8;
const GAP_M = 12;
const GAP_L = 16;
const FONT_S = 13;
const FONT_M = 14;
const FONT_L = 17;
const LINE_M = 21;
const BORDER = 1;
const RING = 3;
const RING_PAD = 4;
const SCRIM_OPACITY = 0.45;
const CARD_MAX = 420;
const MENU_MIN = 220;
const MENU_TOP = 56;
const MENU_SIDE = 12;
const CHECK = 22;

export { RING_PAD };

export const onboardingStyles = StyleSheet.create({
  fill: { bottom: 0, left: 0, position: 'absolute', right: 0, top: 0 },
  scrim: { opacity: SCRIM_OPACITY },
  ring: { borderRadius: GAP_S, borderWidth: RING, position: 'absolute' },
  dock: { alignItems: 'center', bottom: GAP_L, left: GAP_L, position: 'absolute', right: GAP_L },
  center: { alignItems: 'center', flex: 1, justifyContent: 'center', padding: GAP_L },
  card: { borderWidth: BORDER, gap: GAP_M, maxWidth: CARD_MAX, padding: GAP_L, width: '100%' },
  title: { fontSize: FONT_L, fontWeight: '700' },
  body: { fontSize: FONT_M, lineHeight: LINE_M },
  progress: { fontSize: FONT_S, fontWeight: '600' },
  navRow: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: GAP_S, justifyContent: 'flex-end' },
  spacer: { flexGrow: 1 },
  button: { alignItems: 'center', borderRadius: GAP_S, justifyContent: 'center', minHeight: MIN_HIT, minWidth: MIN_HIT, paddingHorizontal: GAP_M },
  label: { fontSize: FONT_M, fontWeight: '600' },
  menu: { borderWidth: BORDER, minWidth: MENU_MIN, paddingVertical: GAP_XS, position: 'absolute', right: MENU_SIDE, top: MENU_TOP },
  menuItem: { justifyContent: 'center', minHeight: MIN_HIT, paddingHorizontal: GAP_L },
  trigger: { alignItems: 'center', flexDirection: 'row', gap: GAP_XS, justifyContent: 'center', minHeight: MIN_HIT, minWidth: MIN_HIT, paddingHorizontal: GAP_S },
  checkRow: { alignItems: 'center', flexDirection: 'row', gap: GAP_M, minHeight: MIN_HIT },
  check: { alignItems: 'center', borderRadius: CHECK / 2, borderWidth: BORDER, height: CHECK, justifyContent: 'center', width: CHECK },
  iconButton: { alignItems: 'center', borderRadius: MIN_HIT / 2, borderWidth: BORDER, height: MIN_HIT, justifyContent: 'center', width: MIN_HIT },
});
