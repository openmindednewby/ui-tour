import { act, fireEvent, screen } from '@testing-library/react';
import { TourEventType } from '../enums/TourEventType';
import { TourMode } from '../enums/TourMode';
import { renderTour } from './harness';

function openPicker(onEvent?: jest.Mock): void {
  const harness = renderTour({ withPicker: true, onEvent });
  act(() => harness.tour().openPicker());
}

function search(text: string): void {
  fireEvent.change(screen.getByTestId('tour-picker-search'), { target: { value: text } });
}

describe('TourPicker search', () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
  });

  it('when the picker opens, focuses the search field', () => {
    renderTour({ withPicker: true });

    fireEvent.keyDown(window, { key: 'F2' });

    expect(document.activeElement).toBe(screen.getByTestId('tour-picker-search'));
  });

  it('with a title word typed, shows only the tours whose title matches', () => {
    openPicker();

    search('DANGER');

    expect(screen.getByTestId('tour-row-danger')).toBeInTheDocument();
    expect(screen.queryByTestId('tour-row-payees')).toBeNull();
    expect(screen.queryByTestId('tour-row-missing')).toBeNull();
  });

  it('with a section name typed, shows the tours of that section even when it starts collapsed', () => {
    openPicker();

    search('reports');

    expect(screen.getByTestId('tour-row-missing')).toBeInTheDocument();
    expect(screen.queryByTestId('tour-row-danger')).toBeNull();
  });

  it('with no tour matching, shows the empty state naming the search', () => {
    openPicker();

    search('zebra');

    expect(screen.getByTestId('tour-picker-empty')).toHaveTextContent('zebra');
    expect(screen.queryByTestId('tour-group-Payments')).toBeNull();
  });

  it('when Enter is pressed in the search, starts the first match in the first mode and closes the picker', () => {
    const onEvent = jest.fn();
    openPicker(onEvent);
    search('tour');

    fireEvent.submit(screen.getByTestId('tour-picker-search'));

    expect(onEvent).toHaveBeenCalledWith({ type: TourEventType.Start, tourId: 'payees', mode: TourMode.Guide });
    expect(screen.queryByTestId('tour-picker')).toBeNull();
  });

  it('when Enter is pressed with no match, starts nothing and keeps the picker open', () => {
    const onEvent = jest.fn();
    openPicker(onEvent);
    search('zebra');

    fireEvent.submit(screen.getByTestId('tour-picker-search'));

    expect(onEvent).not.toHaveBeenCalledWith(expect.objectContaining({ type: TourEventType.Start }));
    expect(screen.getByTestId('tour-picker')).toBeInTheDocument();
  });
});

describe('TourPicker search keys', () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
  });

  it('with an auto tour running, arrow and space keys in the search stay with the field', () => {
    const harness = renderTour({ withPicker: true, timing: { autoMs: 60000 } });
    act(() => harness.tour().start('payees', TourMode.Auto));
    act(() => harness.tour().openPicker());
    const field = screen.getByTestId('tour-picker-search');

    const kept = ['ArrowRight', 'ArrowLeft', ' '].map((key) => fireEvent.keyDown(field, { key }));

    expect(kept).toEqual([true, true, true]);
    expect(harness.tour().paused).toBe(false);
  });
});
