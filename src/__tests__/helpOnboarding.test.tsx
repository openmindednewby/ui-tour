import { fireEvent, render, screen } from '@testing-library/react';

import { HelpChecklist } from '../help/HelpChecklist';
import { HelpGuide } from '../help/HelpGuide';
import { HelpMenu } from '../help/HelpMenu';
import { HelpSpotlight } from '../help/HelpSpotlight';
import { HelpWelcomeDialog } from '../help/HelpWelcomeDialog';
import { PageHelpButton } from '../help/PageHelpButton';

import type { HelpStep } from '../help/helpOnboardingTypes';
import type { HelpArticle } from '../help/helpTypes';
import type { TourTheme } from '../types';

const THEME: TourTheme = { accent: 'blue', onAccent: 'white', surface: 'white', onSurface: 'black', muted: 'gray', scrim: 'black', divider: 'gray', radius: 8, fontFamily: 'serif' };
const noop = (): void => undefined;
const STEPS: readonly HelpStep[] = [
  { id: 'one', title: 'First', body: 'Body one', targetTestId: 'absent' },
  { id: 'two', title: 'Second', body: 'Body two' },
];
const ARTICLE: HelpArticle = { id: 'cases', categoryId: 'work', title: 'Cases', summary: 'Review a case.', keywords: [], sections: [], related: [] };

describe('HelpMenu', () => {
  it('when an item is chosen, runs it and closes the menu', () => {
    const chosen = jest.fn();
    render(<HelpMenu hint="Opens help" items={[{ id: 'guide', label: 'Guide', hint: 'Opens the guide', onPress: chosen }]} label="Help" theme={THEME} />);
    fireEvent.click(screen.getByTestId('help-menu-trigger'));

    fireEvent.click(screen.getByTestId('help-menu-item-guide'));

    expect({ calls: chosen.mock.calls.length, open: screen.queryByTestId('help-menu') !== null }).toEqual({ calls: 1, open: false });
  });
});

describe('HelpSpotlight', () => {
  it('on Next from the first stop, asks for the second stop', () => {
    const onIndexChange = jest.fn();
    render(<HelpSpotlight index={0} steps={STEPS} theme={THEME} onClose={noop} onIndexChange={onIndexChange} />);

    fireEvent.click(screen.getByTestId('help-spotlight-next'));

    expect(onIndexChange).toHaveBeenCalledWith(1);
  });

  it('with a target missing from the page, shows the card without a ring', () => {
    render(<HelpSpotlight index={0} steps={STEPS} theme={THEME} onClose={noop} onIndexChange={noop} />);

    const ring = screen.queryByTestId('help-spotlight-ring');

    expect(ring).toBeNull();
  });
});

describe('HelpWelcomeDialog', () => {
  it('on the last slide, Done closes the dialog', () => {
    const onClose = jest.fn();
    render(<HelpWelcomeDialog index={1} slides={STEPS} theme={THEME} onClose={onClose} onIndexChange={noop} />);

    fireEvent.click(screen.getByTestId('help-welcome-done'));

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('HelpChecklist', () => {
  it('when a row is pressed, reports its id', () => {
    const onItem = jest.fn();
    render(<HelpChecklist dismissHint="Hides" dismissLabel="Dismiss" items={[{ id: 'case', label: 'Open a case', hint: 'Opens cases', done: false }]} progress="0 of 1" theme={THEME} title="Get started" onDismiss={noop} onItem={onItem} />);

    fireEvent.click(screen.getByTestId('help-checklist-item-case'));

    expect(onItem).toHaveBeenCalledWith('case');
  });
});

describe('PageHelpButton', () => {
  it('on Open the guide, opens the article and closes the popover', () => {
    const onOpen = jest.fn();
    render(<PageHelpButton summary="Review a case." theme={THEME} title="Cases" onOpen={onOpen} />);
    fireEvent.click(screen.getByTestId('page-help-button'));

    fireEvent.click(screen.getByTestId('page-help-open'));

    expect({ calls: onOpen.mock.calls.length, open: screen.queryByTestId('page-help') !== null }).toEqual({ calls: 1, open: false });
  });
});

describe('HelpGuide twoColumn', () => {
  it('with an article selected, keeps the list beside the article', () => {
    render(<HelpGuide twoColumn articles={[ARTICLE]} categories={[{ id: 'work', label: 'Work' }]} query="" selectedId="cases" theme={THEME} onBack={noop} onOpen={noop} onQueryChange={noop} />);

    const panes = [screen.queryByTestId('help-guide-search'), screen.queryByTestId('help-guide-main')].map((node) => node !== null);

    expect(panes).toEqual([true, true]);
  });

  it('with nothing selected, shows the choose prompt in the main column', () => {
    render(<HelpGuide twoColumn articles={[ARTICLE]} categories={[{ id: 'work', label: 'Work' }]} query="" theme={THEME} onBack={noop} onOpen={noop} onQueryChange={noop} />);

    const prompt = screen.queryByTestId('help-guide-prompt');

    expect(prompt).not.toBeNull();
  });
});
