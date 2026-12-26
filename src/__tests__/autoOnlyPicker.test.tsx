import { act, fireEvent, screen } from '@testing-library/react';
import { TourMode } from '../enums/TourMode';
import { renderTour } from './harness';

describe('TourPicker with auto as the only mode', () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
  });

  it('with its own button label, lists one button a tour and starts it in auto mode', () => {
    const harness = renderTour({ withPicker: true, modes: [TourMode.Auto], labels: { auto: 'Start tour' } });
    act(() => harness.tour().openPicker());
    const row = screen.getByTestId('tour-row-payees');
    const names = Array.from(row.querySelectorAll('button')).map((button) => button.textContent);

    fireEvent.click(screen.getByTestId('tour-start-payees-auto'));

    expect(names).toEqual(['Start tour']);
    expect(harness.tour().active?.mode).toBe(TourMode.Auto);
  });
});
