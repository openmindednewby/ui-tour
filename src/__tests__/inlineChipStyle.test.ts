import { inlineChipStyle } from '../components/panelStyles';

describe('inlineChipStyle', () => {
  it('in a page slot under a title, keeps the chip on the title left edge with no side margin', () => {
    const style = inlineChipStyle();

    expect([style.margin, style.marginLeft, style.marginRight]).toEqual([undefined, undefined, undefined]);
  });
});
