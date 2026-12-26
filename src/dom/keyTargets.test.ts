import { usesKey } from './keyTargets';

function targetOf(html: string): Element {
  document.body.innerHTML = html;
  const target = document.body.querySelector('[data-focus]');
  if (target === null) throw new Error('no focused element in the test page');
  return target;
}

describe('usesKey', () => {
  it.each([
    { what: 'a button', html: '<button data-focus>Cancel</button>' },
    { what: 'a link', html: '<a href="#x" data-focus>Open</a>' },
    { what: 'a checkbox', html: '<input type="checkbox" data-focus>' },
    { what: 'a switch', html: '<div role="switch" tabindex="0" data-focus></div>' },
    { what: 'a pressable without a role', html: '<div tabindex="0" data-focus>Card</div>' },
    { what: 'a focusable table row', html: '<div role="row" tabindex="0" data-focus>Order 7</div>' },
    { what: 'a tab outside the Tab order', html: '<div role="tab" tabindex="-1" data-focus>Paid</div>' },
    { what: 'a text field', html: '<input data-focus>' },
    { what: 'a select', html: '<select data-focus></select>' },
    { what: 'a disclosure', html: '<details><summary data-focus>More</summary></details>' },
  ])('with Space on $what, says yes', ({ html }) => {
    const target = targetOf(html);

    const uses = usesKey(target, ' ');

    expect(uses).toBe(true);
  });

  it.each([
    { what: 'the page itself', html: '<main data-focus></main>' },
    { what: 'a heading that got the focus from a script', html: '<h1 tabindex="-1" data-focus>Orders</h1>' },
    { what: 'a focusable tab panel', html: '<div role="tabpanel" tabindex="0" data-focus></div>' },
    { what: 'a dialog frame', html: '<div role="dialog" tabindex="0" data-focus></div>' },
  ])('with Space on $what, says no', ({ html }) => {
    const target = targetOf(html);

    const uses = usesKey(target, ' ');

    expect(uses).toBe(false);
  });

  it.each([
    { what: 'a radio button', html: '<input type="radio" data-focus>', uses: true },
    { what: 'a slider', html: '<div role="slider" tabindex="0" data-focus></div>', uses: true },
    { what: 'a text field', html: '<textarea data-focus></textarea>', uses: true },
    { what: 'a button', html: '<button data-focus>Next</button>', uses: false },
    { what: 'a checkbox', html: '<input type="checkbox" data-focus>', uses: false },
  ])('with the right arrow on $what, says $uses', ({ html, uses: expected }) => {
    const target = targetOf(html);

    const uses = usesKey(target, 'ArrowRight');

    expect(uses).toBe(expected);
  });

  it.each([
    { what: 'a button in a modal dialog', html: '<div role="dialog" aria-modal="true"><button data-focus>Cancel</button></div>', uses: true },
    { what: 'an open menu', html: '<div role="menu"><div role="menuitem" tabindex="-1" data-focus>Edit</div></div>', uses: true },
    { what: 'a button of the tour itself', html: '<div data-tour-overlay><button data-focus>End</button></div>', uses: false },
    { what: 'a button on the page', html: '<button data-focus>Open</button>', uses: false },
    { what: 'a text field on the page', html: '<input data-focus>', uses: false },
  ])('with Escape on $what, says $uses', ({ html, uses: expected }) => {
    const target = targetOf(html);

    const uses = usesKey(target, 'Escape');

    expect(uses).toBe(expected);
  });
});
