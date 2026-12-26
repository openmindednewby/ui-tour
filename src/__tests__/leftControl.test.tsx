import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import type { ReactElement } from 'react';
import { StepAction } from '../enums/StepAction';
import { TourMode } from '../enums/TourMode';
import type { TourStep } from '../types';
import { renderTour } from './harness';
import type { Harness } from './harness';

jest.mock('../dom/isPersonEvent', () => ({ isPersonEvent: (event: Event) => (event.target as Element).closest('[data-tour-test-script]') === null }));

const FILE_URL = 'https://files.example.test/a.png';
const lookStep: TourStep = { target: 'qty', text: 'Look', action: StepAction.None };
let log: string[] = [];

function OrderDialog(): ReactElement {
  const [open, setOpen] = useState(true);
  const [draft, setDraft] = useState('1');
  const [quantity, setQuantity] = useState('1');
  if (!open) return <p>Closed</p>;
  return (
    <div role="dialog" aria-modal="true" aria-label="Order" onBlur={(event) => setOpen(event.currentTarget.contains(event.relatedTarget))}>
      <input data-testid="qty" aria-label="Quantity" value={draft} onChange={(event) => setDraft(event.target.value)} onBlur={() => setQuantity(draft)} />
      <button type="button" data-testid="check" onClick={() => log.push(`checked ${quantity}`)}>Check</button>
      <select data-testid="size" aria-label="Size" onChange={() => log.push(`picked with ${quantity}`)}><option value="a">A</option><option value="b">B</option></select>
      <input data-testid="note" aria-label="Note" onInput={() => log.push(`typed with ${quantity}`)} onBlur={() => log.push('note left')} />
      <input type="file" data-testid="file" aria-label="File" onInput={() => log.push(`file with ${quantity}`)} />
    </div>
  );
}

async function openOrder(...steps: TourStep[]): Promise<Harness> {
  const tours = [{ id: 't', title: 'Tour', category: 'Orders', steps: [lookStep, ...steps] }];
  const harness = renderTour({ tours, page: <OrderDialog />, features: { pauseButtonEnabled: true }, timing: { autoMs: 60000 } });
  act(() => harness.tour().start('t', TourMode.Auto));
  await screen.findByTestId('tour-ring');
  return harness;
}

function focusOn(testID: string): void {
  act(() => screen.getByTestId(testID).focus());
}

function changeQuantityTo12(): void {
  focusOn('qty');
  fireEvent.change(screen.getByTestId('qty'), { target: { value: '12' } });
}

beforeEach(() => {
  log = [];
  sessionStorage.clear();
  localStorage.clear();
  Object.defineProperty(window, 'fetch', { configurable: true, value: () => Promise.resolve({ ok: true, blob: () => Promise.resolve(new Blob(['x'])) }) });
});

describe('a dialog field that saves when it is left, after the person went to the caption', () => {
  it.each<{ step: TourStep; first: string }>([
    { step: { target: 'check', text: 'Press', action: StepAction.Click }, first: 'checked 12' },
    { step: { target: 'size', text: 'Pick', action: StepAction.Select, value: 'b', readSafe: true }, first: 'picked with 12' },
    { step: { target: 'note', text: 'Type', action: StepAction.Type, value: 'x' }, first: 'typed with 12' },
    { step: { target: 'file', text: 'File', action: StepAction.Upload, value: FILE_URL }, first: 'file with 12' },
  ])('before the tour does a $step.action, has saved', async ({ step, first }) => {
    const harness = await openOrder(step);
    changeQuantityTo12();
    focusOn('tour-next');

    act(() => harness.tour().next());

    await waitFor(() => expect(log[0]).toBe(first));
    expect(screen.queryByText('Closed')).toBeNull();
  });

  it('before the person presses a button that takes no focus, has saved', async () => {
    await openOrder();
    changeQuantityTo12();
    focusOn('tour-pause');

    fireEvent.pointerDown(screen.getByTestId('check'));
    fireEvent.click(screen.getByTestId('check'));

    expect(log).toEqual(['checked 12']);
    expect(screen.queryByText('Closed')).toBeNull();
  });

  it('when the caption button turns itself off and loses the focus, still saves before the next act', async () => {
    const harness = await openOrder({ target: 'check', text: 'Press', action: StepAction.Click });
    changeQuantityTo12();
    focusOn('tour-next');
    act(() => screen.getByTestId('tour-next').blur());

    act(() => harness.tour().next());

    await waitFor(() => expect(log).toEqual(['checked 12']));
  });

  it('with a mouse press on the caption that takes no focus, keeps the dialog open and saves before the next act', async () => {
    const harness = await openOrder({ target: 'check', text: 'Press', action: StepAction.Click });
    changeQuantityTo12();

    fireEvent.pointerDown(screen.getByTestId('tour-next'));
    act(() => screen.getByTestId('qty').blur());
    fireEvent.pointerUp(screen.getByTestId('tour-next'));
    act(() => harness.tour().next());

    await waitFor(() => expect(log).toEqual(['checked 12']));
    expect(screen.queryByText('Closed')).toBeNull();
  });
});

describe('the control the person left for the caption', () => {
  it.each([
    { why: 'the tour ends', comeBack: (harness: Harness) => act(() => harness.tour().end()) },
    { why: 'the person comes back to it', comeBack: () => focusOn('qty') },
  ])('when $why, hears blur before it hears focus again', async ({ comeBack }) => {
    const harness = await openOrder();
    const heard: string[] = [];
    ['focus', 'blur'].forEach((type) => screen.getByTestId('qty').addEventListener(type, () => heard.push(type)));
    focusOn('qty');
    focusOn('tour-end');

    comeBack(harness);

    expect(heard).toEqual(['focus', 'blur', 'focus']);
    expect(screen.getByTestId('qty')).toHaveFocus();
  });
});

describe('a person with the keyboard on the caption', () => {
  it('when the tour types into a field, keeps the focus, and the field still hears that it was left', async () => {
    const harness = await openOrder({ target: 'note', text: 'Type', action: StepAction.Type, value: 'x' });
    focusOn('tour-pause');

    act(() => harness.tour().next());

    await waitFor(() => expect(log).toEqual(['typed with 1', 'typed with 1', 'note left']));
    expect(screen.getByTestId('note')).toHaveValue('x');
    expect(screen.getByTestId('tour-pause')).toHaveFocus();
  });

  it.each([
    { on: 'tour-pause', shown: false },
    { on: 'check', shown: false },
    { on: null, shown: true },
  ])('with the focus on $on, sees "Space pauses": $shown', async ({ on, shown }) => {
    await openOrder();
    if (on !== null) focusOn(on);

    await waitFor(() => {
      const hint = screen.getByText('Auto-play: Space pauses');
      expect(window.getComputedStyle(hint).visibility).toBe(shown ? 'visible' : 'hidden');
    });
  });
});

describe('Escape in a dialog', () => {
  it.each([
    { why: 'inert, so the caption takes no focus', inert: true, ends: true },
    { why: 'usable', inert: false, ends: false },
  ])('when the caption is $why, ends the tour: $ends', async ({ inert, ends }) => {
    const harness = await openOrder();
    if (inert) screen.getByTestId('tour-overlay').setAttribute('inert', '');
    focusOn('check');

    act(() => void fireEvent.keyDown(screen.getByTestId('check'), { key: 'Escape' }));

    expect(harness.tour().active === null).toBe(ends);
  });
});
