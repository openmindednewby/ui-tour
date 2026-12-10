import { fireEvent, render, screen } from '@testing-library/react';

import { HelpMenu } from '../help/HelpMenu';
import { PageHelpButton } from '../help/PageHelpButton';

import type { TourTheme } from '../types';

const THEME: TourTheme = { accent: 'blue', onAccent: 'white', surface: 'white', onSurface: 'black', muted: 'gray', scrim: 'black', divider: 'gray', radius: 8, fontFamily: 'serif' };
const ITEMS = [{ id: 'guide', label: 'Guide', hint: 'Opens the guide', onPress: (): void => undefined }];

describe('HelpMenu trigger', () => {
  it('when closed then pressed, reports aria-expanded false then true', () => {
    render(<HelpMenu hint="Opens help" items={ITEMS} label="Help" theme={THEME} />);
    const before = screen.getByTestId('help-menu-trigger').getAttribute('aria-expanded');

    fireEvent.click(screen.getByTestId('help-menu-trigger'));

    expect({ before, after: screen.getByTestId('help-menu-trigger').getAttribute('aria-expanded') }).toEqual({ before: 'false', after: 'true' });
  });
});

describe('PageHelpButton trigger', () => {
  it('when closed then pressed, reports aria-expanded false then true', () => {
    render(<PageHelpButton summary="Review a case." theme={THEME} title="Cases" onOpen={(): void => undefined} />);
    const before = screen.getByTestId('page-help-button').getAttribute('aria-expanded');

    fireEvent.click(screen.getByTestId('page-help-button'));

    expect({ before, after: screen.getByTestId('page-help-button').getAttribute('aria-expanded') }).toEqual({ before: 'false', after: 'true' });
  });
});
