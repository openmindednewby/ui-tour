import { StyleSheet } from 'react-native';

export const MIN_HIT = 44;
const GAP_XS = 4;
const GAP_S = 8;
const GAP_M = 12;
const GAP_L = 20;
const GAP_XL = 24;
const FONT_XS = 12;
const FONT_S = 13;
const FONT_M = 14;
const FONT_L = 15;
const FONT_XL = 22;
const LINE_M = 21;
const LINE_S = 18;
const LETTER = 0.6;
const BORDER = 1;
export const PRESSED_OPACITY = 0.6;

export const helpStyles = StyleSheet.create({
  root: { gap: GAP_L, maxWidth: 760, width: '100%' },
  listPane: { gap: GAP_L },
  twoColumn: { alignItems: 'flex-start', flexDirection: 'row', gap: GAP_XL * 2, maxWidth: 1200, width: '100%' },
  sideColumn: { flexBasis: 340, flexGrow: 0, flexShrink: 0 },
  mainColumn: { flexBasis: 0, flexGrow: 1, maxWidth: 760 },
  search: { borderRadius: GAP_S, borderWidth: BORDER, fontSize: FONT_L, minHeight: MIN_HIT, paddingHorizontal: GAP_M },
  browse: { gap: GAP_XL },
  heading: { fontSize: FONT_S, fontWeight: '700', letterSpacing: LETTER, marginBottom: GAP_S, textTransform: 'uppercase' },
  rows: { gap: GAP_XS },
  row: { borderRadius: GAP_S, gap: GAP_XS, justifyContent: 'center', minHeight: MIN_HIT, paddingHorizontal: GAP_M, paddingVertical: GAP_S },
  rowTitle: { fontSize: FONT_L, fontWeight: '600' },
  snippet: { fontSize: FONT_S, lineHeight: LINE_S },
  empty: { fontSize: FONT_M, padding: GAP_XL, textAlign: 'center' },
  article: { gap: GAP_L },
  back: { alignSelf: 'flex-start', justifyContent: 'center', minHeight: MIN_HIT, minWidth: MIN_HIT },
  link: { fontSize: FONT_M, fontWeight: '600' },
  title: { fontSize: FONT_XL, fontWeight: '700' },
  summary: { fontSize: FONT_L, lineHeight: LINE_M },
  section: { gap: GAP_S },
  subheading: { fontSize: FONT_XS, fontWeight: '700', letterSpacing: LETTER, textTransform: 'uppercase' },
  body: { fontSize: FONT_M, lineHeight: LINE_M },
  pressed: { opacity: PRESSED_OPACITY },
  banner: { alignItems: 'center', borderRadius: GAP_S, borderWidth: BORDER, flexDirection: 'row', flexWrap: 'wrap', gap: GAP_S, paddingHorizontal: GAP_M, paddingVertical: GAP_XS },
  bannerText: { flexGrow: 1, flexShrink: 1, fontSize: FONT_M },
  bannerButton: { alignItems: 'center', justifyContent: 'center', minHeight: MIN_HIT, minWidth: MIN_HIT, paddingHorizontal: GAP_S },
});
