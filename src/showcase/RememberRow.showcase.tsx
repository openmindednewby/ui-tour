import { useState } from 'react';
import type { CSSProperties, ReactElement } from 'react';

import { TourPicker } from '../components/TourPicker';
import { TourProvider } from '../components/TourProvider';
import { useTour } from '../context/TourContext';
import { StepAction } from '../enums/StepAction';
import { TargetRole } from '../enums/TargetRole';
import { TourMode } from '../enums/TourMode';
import type { Tour, TourTheme } from '../types';

const MIN_CONTROL = 44;
const MODES = [TourMode.Auto, TourMode.Guide] as const;
const SHARED_ROWS = ['Order 1041', 'Order 1040'];
const TOURS: Tour[] = [{
  id: 'showcase-remember',
  title: 'Open the order you made',
  category: 'Orders',
  allowSave: true,
  steps: [
    { target: 'showcase-remember-made', text: 'The tour keeps the number of the order you made.', action: StepAction.Remember, value: 'data-order', remember: 'order' },
    { target: { role: TargetRole.Button, name: /\S/, testId: 'showcase-remember-row', within: '[data-order="{order}"]' }, text: 'It opens that order, even when other orders sit above it.', action: StepAction.Click },
    { target: 'showcase-remember-opened', text: 'This is the order the tour made.', action: StepAction.None },
  ],
}];

function rowStyle(theme: TourTheme): CSSProperties {
  return { minHeight: MIN_CONTROL, padding: '10px 14px', border: `1px solid ${theme.divider}`, borderRadius: theme.radius, background: theme.surface, color: theme.onSurface, font: 'inherit', textAlign: 'left', boxSizing: 'border-box', width: '100%' };
}

function OrderList({ theme }: { theme: TourTheme }): ReactElement {
  const { openPicker } = useTour();
  const [opened, setOpened] = useState('None yet');
  const made = 'Order 1039';
  const row = rowStyle(theme);
  return (
    <main data-testid="showcase-remember-tour" style={{ maxWidth: 560, margin: '0 auto', padding: 16, display: 'grid', gap: 12, fontFamily: theme.fontFamily }}>
      <button type="button" data-testid="showcase-remember-open" style={row} onClick={openPicker}>Guided tours</button>
      <p data-testid="showcase-remember-made" data-order={made} style={{ margin: 0 }}>You made {made}</p>
      {[...SHARED_ROWS, made].map((name) => (
        <div key={name} data-order={name}>
          <button type="button" data-testid="showcase-remember-row" style={row} onClick={() => setOpened(name)}>{name}</button>
        </div>
      ))}
      <p data-testid="showcase-remember-opened" role="status" style={{ margin: 0 }}>Opened: {opened}</p>
    </main>
  );
}

/** Showcase story: a tour keeps a value it made and opens the list row that carries it, not the first row. */
export const RememberRowShowcase = ({ theme }: { theme: TourTheme }): ReactElement => (
  <TourProvider navigate={() => undefined} theme={theme} tours={TOURS} modes={MODES}>
    <OrderList theme={theme} />
    <TourPicker />
  </TourProvider>
);
