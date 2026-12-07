import { fireEvent, render, screen } from '@testing-library/react';

import { HelpSpotlight } from '../help/HelpSpotlight';
import { HelpWelcomeDialog } from '../help/HelpWelcomeDialog';
import { PageHelpButton } from '../help/PageHelpButton';

import type { HelpStep } from '../help/helpOnboardingTypes';
import type { TourTheme } from '../types';

const LIGHT_SURFACE_SCRIM = 'rgb(244, 246, 250)';
const DARK_OVERLAY = 'rgba(0, 0, 0, 0.5)';
const THEME: TourTheme = { accent: 'blue', onAccent: 'white', surface: 'white', onSurface: 'black', muted: 'gray', scrim: LIGHT_SURFACE_SCRIM, divider: 'gray', radius: 8, fontFamily: 'serif' };
const STEPS: readonly HelpStep[] = [{ id: 'one', title: 'First', body: 'Body one' }];
const noop = (): void => undefined;

function backdropPaint(testId: string): { color: string; opacity: string } {
  const node = screen.getByTestId(testId);
  return { color: node.style.backgroundColor, opacity: window.getComputedStyle(node).opacity };
}

describe('help backdrops', () => {
  it('HelpSpotlight with a light theme scrim, dims with the dark modal overlay', () => {
    render(<HelpSpotlight index={0} steps={STEPS} theme={THEME} onClose={noop} onIndexChange={noop} />);

    const paint = backdropPaint('help-spotlight-scrim');

    expect(paint).toEqual({ color: DARK_OVERLAY, opacity: expect.not.stringMatching('0.45') });
  });

  it('HelpWelcomeDialog with a light theme scrim, dims with the dark modal overlay', () => {
    render(<HelpWelcomeDialog index={0} slides={STEPS} theme={THEME} onClose={noop} onIndexChange={noop} />);

    const paint = backdropPaint('help-welcome-scrim');

    expect(paint).toEqual({ color: DARK_OVERLAY, opacity: expect.not.stringMatching('0.45') });
  });

  it('PageHelpButton opened with a light theme scrim, dims with the dark modal overlay', () => {
    render(<PageHelpButton summary="Review a case." theme={THEME} title="Cases" onOpen={noop} />);
    fireEvent.click(screen.getByTestId('page-help-button'));

    const paint = backdropPaint('page-help-scrim');

    expect(paint).toEqual({ color: DARK_OVERLAY, opacity: expect.not.stringMatching('0.45') });
  });
});
