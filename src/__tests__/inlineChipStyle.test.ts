import { inlineChipStyle } from '../components/panelStyles';
import { MIN_HIT } from '../constants';

describe('inlineChipStyle', () => {
  it('in a page slot under a title, keeps the chip on the title left edge with no side margin', () => {
    const style = inlineChipStyle();

    expect([style.margin, style.marginLeft, style.marginRight]).toEqual([undefined, undefined, undefined]);
  });

  it('in a page slot at 360 px, takes one 44 px line with no vertical margin', () => {
    const style = inlineChipStyle();

    expect({ height: style.height, marginTop: style.marginTop, marginBottom: style.marginBottom, flexWrap: style.flexWrap, whiteSpace: style.whiteSpace }).toEqual({ height: MIN_HIT, marginTop: undefined, marginBottom: undefined, flexWrap: 'nowrap', whiteSpace: 'nowrap' });
  });
});
