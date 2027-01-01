import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import type { ReactElement } from 'react';
import { Modal } from 'react-native';
import { StepAction } from '../enums/StepAction';
import { TourMode } from '../enums/TourMode';
import type { TourStep } from '../types';
import { pause, renderTour } from './harness';
import type { Harness } from './harness';

const lookStep: TourStep = { target: 'first', text: 'Look', action: StepAction.None };
const typeStep: TourStep = { target: 'note', text: 'Type', action: StepAction.Type, value: 'abcdefgh' };

function Fields(): ReactElement {
  return <><input data-testid="first" aria-label="Quantity" /><input data-testid="note" aria-label="Note" /></>;
}

const pages = [{ where: 'on the page', page: <main><Fields /></main> }, { where: 'in a React Native web Modal', page: <Modal visible transparent><Fields /></Modal> }];

async function typeFromCaption(page: ReactElement, typeMs: number): Promise<{ harness: Harness; heard: string[] }> {
  const tours = [{ id: 't', title: 'Tour', category: 'Orders', steps: [lookStep, typeStep, lookStep] }];
  const harness = renderTour({ tours, page, features: { pauseButtonEnabled: true }, timing: { autoMs: 60000, typeMs } });
  act(() => harness.tour().start('t', TourMode.Auto));
  await screen.findByTestId('tour-ring');
  const heard: string[] = [];
  const note = screen.getByTestId('note');
  ['focus', 'focusin', 'blur', 'focusout'].forEach((type) => note.addEventListener(type, () => heard.push(type)));
  note.addEventListener('input', () => {
    if (heard[heard.length - 1] !== 'input') heard.push('input');
  });
  act(() => screen.getByTestId('tour-pause').focus());
  act(() => harness.tour().next());
  return { harness, heard };
}

describe.each(pages)('a field $where the tour types into while the person has the keyboard on the caption', ({ page }) => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
  });

  it('hears focus before the letters and blur after them, and the person stays on the caption', async () => {
    const { heard } = await typeFromCaption(page, 0);

    await waitFor(() => expect(heard).toContain('blur'));

    expect(heard).toEqual(['focus', 'focusin', 'input', 'blur', 'focusout']);
    expect(screen.getByTestId('note')).toHaveValue('abcdefgh');
    expect(screen.getByTestId('tour-pause')).toHaveFocus();
  });

  it('when the step is left in the middle, still hears blur', async () => {
    const { harness, heard } = await typeFromCaption(page, 30);
    await waitFor(() => expect(heard).toContain('input'));

    act(() => harness.tour().next());

    await waitFor(() => expect(heard).toEqual(['focus', 'focusin', 'input', 'blur', 'focusout']));
    expect(screen.getByTestId<HTMLInputElement>('note').value.length).toBeLessThan(8);
  });

  it('when the person goes into the field in the middle, hears no blur while they are in it', async () => {
    const { harness, heard } = await typeFromCaption(page, 30);
    await waitFor(() => expect(heard).toContain('input'));
    act(() => {
      fireEvent.mouseDown(screen.getByTestId('note'));
      screen.getByTestId('note').focus();
    });

    act(() => harness.tour().next());
    await act(() => pause(120));

    expect(screen.getByTestId('note')).toHaveFocus();
    expect(heard).not.toContain('blur');
  });
});
