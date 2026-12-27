import { act, screen, waitFor } from '@testing-library/react';
import { StepAction } from '../enums/StepAction';
import { TourMode } from '../enums/TourMode';
import { renderTour } from './harness';

describe('a text field the tour clicks while the person has the keyboard on the caption', () => {
  it('hears focus before the click and blur after it, and the person stays on the caption', async () => {
    sessionStorage.clear();
    const heard: string[] = [];
    const page = <main><p data-testid="intro">Orders</p><input data-testid="note" aria-label="Note" onFocus={() => heard.push('focus')} onClick={() => heard.push('click')} onBlur={() => heard.push('blur')} /></main>;
    const steps = [{ target: 'intro', text: 'Look', action: StepAction.None }, { target: 'note', text: 'Open', action: StepAction.Click }];
    const harness = renderTour({ tours: [{ id: 't', title: 'Tour', category: 'Orders', steps }], page, features: { pauseButtonEnabled: true }, timing: { autoMs: 60000 } });
    act(() => harness.tour().start('t', TourMode.Auto));
    await screen.findByTestId('tour-ring');
    act(() => screen.getByTestId('tour-pause').focus());

    act(() => harness.tour().next());

    await waitFor(() => expect(heard).toContain('click'));
    expect(heard).toEqual(['focus', 'click', 'blur']);
    expect(screen.getByTestId('tour-pause')).toHaveFocus();
  });
});
