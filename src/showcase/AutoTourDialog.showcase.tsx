import { useState } from 'react';
import type { CSSProperties, ReactElement } from 'react';
import { Modal } from 'react-native';

import { TourProvider } from '../components/TourProvider';
import { useTour } from '../context/TourContext';
import { StepAction } from '../enums/StepAction';
import { TourMode } from '../enums/TourMode';
import type { Tour, TourFeatures, TourTheme, TourTiming } from '../types';

const TOUR_ID = 'showcase-dialog';
const FEATURES: TourFeatures = { pauseButtonEnabled: true, fieldKeysEnabled: true, markBeforePressEnabled: true };
const TIMING: Partial<TourTiming> = { autoMs: 4000 };
const TOURS: Tour[] = [{
  id: TOUR_ID,
  title: 'Send an order',
  category: 'Orders',
  steps: [
    { target: 'showcase-dialog-open', text: 'The tour opens the dialog.', action: StepAction.Click },
    { target: 'showcase-dialog-send', text: 'Now you: Tab goes round the dialog and these buttons. Press Send with Space or Enter.', action: StepAction.Click, waitForUser: true },
    { target: 'showcase-dialog-status', text: 'The order is sent. That was the tour.', action: StepAction.None },
  ],
}];

function controlStyle(theme: TourTheme): CSSProperties {
  return { minHeight: 44, padding: '8px 14px', border: `1px solid ${theme.divider}`, borderRadius: theme.radius, background: theme.surface, color: theme.onSurface, font: 'inherit', boxSizing: 'border-box' };
}

function panelStyle(theme: TourTheme): CSSProperties {
  return { width: '100%', maxWidth: 420, margin: '16px auto', padding: 16, display: 'grid', gap: 12, boxSizing: 'border-box', background: theme.surface, color: theme.onSurface, border: `1px solid ${theme.divider}`, borderRadius: theme.radius, fontFamily: theme.fontFamily };
}

function OrderDialog({ theme, onClose }: { theme: TourTheme; onClose: (status: string) => void }): ReactElement {
  const control = controlStyle(theme);
  return (
    <Modal visible transparent onRequestClose={() => onClose('Cancelled')}>
      <div data-testid="showcase-dialog-panel" style={panelStyle(theme)}>
        <h2 style={{ margin: 0, fontSize: 18 }}>Send the order?</h2>
        <label style={{ display: 'grid', gap: 6 }}>
          Note
          <input data-testid="showcase-dialog-note" style={control} />
        </label>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          <button type="button" data-testid="showcase-dialog-cancel" style={control} onClick={() => onClose('Cancelled')}>Cancel</button>
          <button type="button" data-testid="showcase-dialog-send" style={control} onClick={() => onClose('Sent')}>Send</button>
        </div>
      </div>
    </Modal>
  );
}

function DialogPage({ theme }: { theme: TourTheme }): ReactElement {
  const { start } = useTour();
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState('Not sent yet');
  const control = controlStyle(theme);
  const close = (result: string): void => {
    setOpen(false);
    setStatus(result);
  };
  return (
    <main style={{ maxWidth: 560, margin: '0 auto', padding: 16, display: 'grid', gap: 16, fontFamily: theme.fontFamily }}>
      <button type="button" data-testid="showcase-dialog-start" style={control} onClick={() => start(TOUR_ID, TourMode.Auto)}>Start tour</button>
      <button type="button" data-testid="showcase-dialog-open" style={control} onClick={() => setOpen(true)}>Review order</button>
      <p data-testid="showcase-dialog-status" role="status" style={{ margin: 0 }}>{status}</p>
      {open ? <OrderDialog theme={theme} onClose={close} /> : null}
    </main>
  );
}

/** Showcase story: an Auto tour while a modal dialog is open; Tab reaches the caption and Space presses the focused button. */
export const AutoTourDialogShowcase = ({ theme }: { theme: TourTheme }): ReactElement => (
  <TourProvider navigate={() => undefined} theme={theme} tours={TOURS} modes={[TourMode.Auto]} features={FEATURES} timing={TIMING}>
    <DialogPage theme={theme} />
  </TourProvider>
);
