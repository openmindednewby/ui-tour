import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { useEffect, useRef, useState } from 'react';
import type { FocusEvent as ReactFocusEvent, ReactElement, ReactNode } from 'react';
import { Modal } from 'react-native';
import { StepAction } from '../enums/StepAction';
import { TourMode } from '../enums/TourMode';
import type { TourStep } from '../types';
import { pause, renderTour } from './harness';
import type { Harness } from './harness';

jest.mock('../dom/isPersonEvent', () => ({ isPersonEvent: () => true }));

interface DialogProps {
  onBlurTo?: (to: EventTarget | null) => void;
  onEscape?: () => void;
}

const lookStep: TourStep = { target: 'middle', text: 'Look', action: StepAction.None };

function Controls({ onBlurTo }: DialogProps): ReactElement {
  return (
    <>
      <button type="button" data-testid="first" onBlur={(event) => onBlurTo?.(event.relatedTarget)}>Cancel</button>
      <input data-testid="middle" aria-label="Note" />
      <button type="button" data-testid="last" onBlur={(event) => onBlurTo?.(event.relatedTarget)}>Send</button>
    </>
  );
}

function NativeModal({ onEscape, ...props }: DialogProps): ReactElement {
  return <Modal visible transparent onRequestClose={onEscape}><Controls {...props} /></Modal>;
}

function TrapFrame({ children }: { children: ReactNode }): ReactElement {
  const [open, setOpen] = useState(true);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const pullBack = (event: FocusEvent): void => {
      if (ref.current?.contains(event.target as Node) === false) ref.current.querySelector('button')?.focus();
    };
    document.addEventListener('focusin', pullBack, true);
    return () => document.removeEventListener('focusin', pullBack, true);
  }, []);
  const closeWhenLeft = (event: ReactFocusEvent): void => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  };
  return open ? <div ref={ref} role="dialog" aria-modal="true" aria-label="Order" onBlur={closeWhenLeft}>{children}</div> : <p>Closed</p>;
}

function PlainTrap(props: DialogProps): ReactElement {
  return <TrapFrame><Controls {...props} /></TrapFrame>;
}

const dialogs = [{ kind: 'a React Native web Modal', Dialog: NativeModal }, { kind: 'a plain focus trap that closes when left', Dialog: PlainTrap }];

async function open(page: ReactElement, steps: TourStep[] = [lookStep]): Promise<Harness> {
  const harness = renderTour({ page, tours: [{ id: 't', title: 'Tour', category: 'Orders', steps }], features: { pauseButtonEnabled: true }, timing: { autoMs: 60000 } });
  act(() => harness.tour().start('t', TourMode.Auto));
  await waitFor(() => expect(screen.getByTestId('tour-ring')).toBeInTheDocument());
  return harness;
}

function focusOn(testID: string): void {
  act(() => screen.getByTestId(testID).focus());
}

function press(key: string, shiftKey = false): boolean {
  let leftToPage = true;
  act(() => {
    leftToPage = fireEvent.keyDown(document.activeElement ?? document.body, { key, shiftKey });
  });
  return leftToPage;
}

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
});

describe.each(dialogs)('Tab with $kind open during a tour', ({ Dialog }) => {
  it.each([
    { from: 'last', back: false, to: 'tour-back' },
    { from: 'first', back: true, to: 'tour-end' },
    { from: 'tour-end', back: false, to: 'first' },
    { from: 'tour-back', back: true, to: 'last' },
  ])('from $from with Shift $back, goes to $to and stays there', async ({ from, back, to }) => {
    await open(<Dialog />);
    focusOn(from);

    press('Tab', back);

    expect(screen.getByTestId(to)).toHaveFocus();
    expect(screen.getByTestId('first')).toBeInTheDocument();
  });

  it('between two controls of the dialog, is left to the browser', async () => {
    await open(<Dialog />);
    focusOn('first');

    const leftToPage = press('Tab');

    expect(leftToPage).toBe(true);
    expect(screen.getByTestId('first')).toHaveFocus();
  });

  it('after the tour ended from the caption, has the focus back in the dialog', async () => {
    const harness = await open(<Dialog />);
    focusOn('last');
    press('Tab');

    act(() => harness.tour().end());

    expect(screen.getByTestId('last')).toHaveFocus();
  });
});

describe('the dialog control the person left for the caption', () => {
  it('hears of the blur only when the focus is back in the dialog, and once', async () => {
    const onBlurTo = jest.fn();
    await open(<PlainTrap onBlurTo={onBlurTo} />);
    focusOn('last');
    press('Tab');
    const callsInCaption = onBlurTo.mock.calls.length;

    focusOn('first');

    expect(callsInCaption).toBe(0);
    expect(onBlurTo.mock.calls).toEqual([[screen.getByTestId('first')]]);
  });
});

describe('Tab without a tour', () => {
  it('at the end of a dialog, is left to the page', async () => {
    const harness = await open(<NativeModal />);
    act(() => harness.tour().end());
    focusOn('last');

    const leftToPage = press('Tab');

    expect(leftToPage).toBe(true);
    expect(screen.getByTestId('last')).toHaveFocus();
  });
});

describe('keys with a dialog open during a tour', () => {
  it('with Space on a dialog button, leaves the key to the button', async () => {
    const harness = await open(<NativeModal />);
    focusOn('first');

    const leftToPage = press(' ');

    expect(leftToPage).toBe(true);
    expect(harness.tour().paused).toBe(false);
  });

  it('with Escape in the dialog, closes the dialog and keeps the tour', async () => {
    const onEscape = jest.fn();
    const harness = await open(<NativeModal onEscape={onEscape} />);
    focusOn('first');

    press('Escape');
    fireEvent.keyUp(screen.getByTestId('first'), { key: 'Escape' });

    expect(onEscape).toHaveBeenCalledTimes(1);
    expect(harness.tour().active).not.toBeNull();
  });

  it('with Escape on the caption, ends the tour and keeps the dialog', async () => {
    const onEscape = jest.fn();
    const harness = await open(<NativeModal onEscape={onEscape} />);
    focusOn('last');
    press('Tab');

    press('Escape');
    fireEvent.keyUp(document.activeElement ?? document.body, { key: 'Escape' });

    expect(harness.tour().active).toBeNull();
    expect(onEscape).not.toHaveBeenCalled();
  });
});

describe('a waiting step inside a dialog', () => {
  it('when the person only tabs to the caption and back, still waits', async () => {
    const harness = await open(<PlainTrap />, [{ ...lookStep, target: 'last', action: StepAction.Click, waitForUser: true }, lookStep]);
    focusOn('last');
    press('Tab');
    const nextIsOff = screen.getByTestId<HTMLButtonElement>('tour-next').disabled;

    focusOn('last');
    await act(() => pause(50));

    expect(nextIsOff).toBe(true);
    expect(harness.tour().waitingForUser).toBe(true);
  });

  it('when the person typed and tabs on to the caption, counts the field as left', async () => {
    const page = <TrapFrame><button type="button">Cancel</button><input data-testid="field" /></TrapFrame>;
    const harness = await open(page, [{ target: 'field', text: 'Type', action: StepAction.Type, waitForUser: true }, { ...lookStep, target: 'field' }]);
    focusOn('field');
    fireEvent.input(screen.getByTestId('field'), { target: { value: 'Ring twice' } });

    press('Tab');

    await waitFor(() => expect(harness.tour().active?.step).toBe(1));
  });
});
