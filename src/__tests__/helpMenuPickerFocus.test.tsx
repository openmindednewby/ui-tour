import { act, fireEvent, screen } from '@testing-library/react';
import type { ReactElement } from 'react';

import { useTour } from '../context/TourContext';
import { HelpMenu } from '../help/HelpMenu';
import { renderTour, testTheme } from './harness';

function HelpPage(): ReactElement {
  const { openPicker } = useTour();
  return <HelpMenu hint="Opens help" items={[{ id: 'tours', label: 'Take a tour', hint: 'Opens the tours', onPress: openPicker }]} label="Help" theme={testTheme} />;
}

describe('HelpMenu', () => {
  it('when its item opens the tour picker, leaves focus on the picker search, not on the trigger', () => {
    renderTour({ withPicker: true, page: <HelpPage /> });
    const trigger = screen.getByTestId('help-menu-trigger');
    act(() => trigger.focus());
    fireEvent.click(trigger);

    fireEvent.click(screen.getByTestId('help-menu-item-tours'));

    expect(document.activeElement).toBe(screen.getByTestId('tour-picker-search'));
  });
});
