import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { TourMode } from '../enums/TourMode';
import { renderTour } from './harness';
import type { Harness } from './harness';

const features = { fieldKeysEnabled: true };
const slow = { autoMs: 5000 };

function startOnSecondStep(harness: Harness): void {
  act(() => harness.tour().start('payees', TourMode.Auto));
  act(() => harness.tour().next());
}

describe('tour keys inside a text field', () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
  });

  it.each([' ', 'ArrowLeft', 'ArrowRight', 'Escape'])('with the feature, leaves "%s" to the field', (key) => {
    const harness = renderTour({ features, timing: slow });
    startOnSecondStep(harness);

    const notPrevented = fireEvent.keyDown(screen.getByLabelText('Payee name'), { key });

    expect(notPrevented).toBe(true);
    expect(harness.tour().active?.step).toBe(1);
    expect(harness.tour().paused).toBe(false);
  });

  it('with the feature, still ends the tour on Escape outside a field', () => {
    const harness = renderTour({ features, timing: slow });
    startOnSecondStep(harness);

    fireEvent.keyDown(screen.getByTestId('open-payees'), { key: 'Escape' });

    expect(harness.tour().active).toBeNull();
  });

  it('with the feature, leaves Space to an editable element', () => {
    const harness = renderTour({ features, timing: slow });
    startOnSecondStep(harness);
    const editor = document.createElement('div');
    editor.setAttribute('contenteditable', 'true');
    document.body.append(editor);

    const notPrevented = fireEvent.keyDown(editor, { key: ' ' });

    editor.remove();
    expect(notPrevented).toBe(true);
  });

  it('without the feature, leaves Space to a field the person went to', () => {
    const harness = renderTour({ timing: slow });
    startOnSecondStep(harness);
    act(() => screen.getByLabelText('Payee name').focus());

    fireEvent.keyDown(screen.getByLabelText('Payee name'), { key: ' ' });

    expect(harness.tour().paused).toBe(false);
  });

  it.each([
    { why: 'only the tour typed into it', typed: null, paused: true },
    { why: 'the person types on in it', typed: 'x', paused: false },
  ])('without the feature on a field, when $why, answers Space with paused $paused', async ({ typed, paused }) => {
    const harness = renderTour({ timing: slow });
    startOnSecondStep(harness);
    act(() => harness.tour().next());
    const field = screen.getByLabelText('Payee name');
    await waitFor(() => expect(field).toHaveValue('Demo Payee'));
    if (typed !== null) fireEvent.keyDown(field, { key: typed });

    fireEvent.keyDown(field, { key: ' ' });

    expect(harness.tour().paused).toBe(paused);
  });

  it('without any feature, leaves Space to a focused button of the page and of the caption', () => {
    const harness = renderTour({ timing: slow });
    startOnSecondStep(harness);

    const kept = ['open-payees', 'tour-end'].map((id) => fireEvent.keyDown(screen.getByTestId(id), { key: ' ' }));

    expect(kept).toEqual([true, true]);
    expect(harness.tour().paused).toBe(false);
  });

  it('with Enter on a focused button, never takes the key', () => {
    const harness = renderTour({ timing: slow });
    startOnSecondStep(harness);

    const notPrevented = fireEvent.keyDown(screen.getByTestId('open-payees'), { key: 'Enter' });

    expect(notPrevented).toBe(true);
  });
});
