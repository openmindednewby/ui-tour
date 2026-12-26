import { useState } from 'react';
import type { CSSProperties, ReactElement } from 'react';

import { TourPicker } from '../components/TourPicker';
import { TourProvider } from '../components/TourProvider';
import { useTour } from '../context/TourContext';
import { StepAction } from '../enums/StepAction';
import { TourMode } from '../enums/TourMode';
import type { TourLabels } from '../labels';
import type { Tour, TourFeatures, TourTheme, TourTiming } from '../types';

const MIN_CONTROL = 44;
const MODES = [TourMode.Auto] as const;
const FEATURES: TourFeatures = { pauseButtonEnabled: true, fieldKeysEnabled: true, markBeforePressEnabled: true };
const TIMING: Partial<TourTiming> = { autoMs: 4000, cursorMs: 2500 };
const LABELS: Partial<TourLabels> = {
  auto: 'Start tour',
  pickerIntro: 'The tour runs by itself. You can pause it at any time.',
  autoPlaying: 'Space pauses',
  paused: 'Paused',
};
const TOURS: Tour[] = [{
  id: 'showcase-order',
  title: 'Take an order',
  category: 'Orders',
  steps: [
    { target: 'showcase-auto-note', text: 'The tour types a note for the driver.', action: StepAction.Type, value: 'Ring the bell' },
    { target: 'showcase-auto-check', text: 'The tour presses Check stock. The button is marked first.', action: StepAction.Click },
    { target: 'showcase-auto-place', text: 'Now you: press Place order. The tour never presses it for you.', action: StepAction.Click, waitForUser: true },
    { target: 'showcase-auto-status', text: 'The order is placed. That was the tour.', action: StepAction.None },
  ],
}];

function controlStyle(theme: TourTheme): CSSProperties {
  return { minHeight: MIN_CONTROL, padding: '8px 14px', border: `1px solid ${theme.divider}`, borderRadius: theme.radius, background: theme.surface, color: theme.onSurface, font: 'inherit', boxSizing: 'border-box' };
}

function OrderForm({ theme }: { theme: TourTheme }): ReactElement {
  const { openPicker } = useTour();
  const [status, setStatus] = useState('Not checked yet');
  const control = controlStyle(theme);
  return (
    <main data-testid="showcase-auto-tour" style={{ maxWidth: 560, margin: '0 auto', padding: 16, display: 'grid', gap: 16, fontFamily: theme.fontFamily }}>
      <button type="button" data-testid="showcase-auto-open" style={control} onClick={openPicker}>Guided tours</button>
      <label style={{ display: 'grid', gap: 6 }}>
        Note
        <input data-testid="showcase-auto-note" style={control} />
      </label>
      <p data-testid="showcase-auto-status" role="status" style={{ margin: 0 }}>{status}</p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
        <button type="button" data-testid="showcase-auto-check" style={control} onClick={() => setStatus('In stock')}>Check stock</button>
        <button type="button" data-testid="showcase-auto-place" style={control} onClick={() => setStatus('Order placed')}>Place order</button>
      </div>
    </main>
  );
}

/** Showcase story: an Auto-only tour with a Pause button, a mark before each press and a step for the person. */
export const AutoTourShowcase = ({ theme }: { theme: TourTheme }): ReactElement => (
  <TourProvider navigate={() => undefined} theme={theme} tours={TOURS} modes={MODES} features={FEATURES} timing={TIMING} labels={LABELS}>
    <OrderForm theme={theme} />
    <TourPicker />
  </TourProvider>
);
