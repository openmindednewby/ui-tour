import { act, fireEvent, screen } from '@testing-library/react';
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

  it('without the feature, keeps taking Space from the field', () => {
    const harness = renderTour({ timing: slow });
    startOnSecondStep(harness);

    fireEvent.keyDown(screen.getByLabelText('Payee name'), { key: ' ' });

    expect(harness.tour().paused).toBe(true);
  });
});
