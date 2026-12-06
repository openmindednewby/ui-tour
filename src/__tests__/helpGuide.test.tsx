import { fireEvent, render, screen } from '@testing-library/react';

import { HelpBanner } from '../help/HelpBanner';
import { HelpGuide } from '../help/HelpGuide';
import { articleIdForPage, searchHelp } from '../help/searchHelp';

import type { HelpArticle } from '../help/helpTypes';
import type { TourTheme } from '../types';

const THEME: TourTheme = { accent: 'blue', onAccent: 'white', surface: 'white', onSurface: 'black', muted: 'gray', scrim: 'black', divider: 'gray', radius: 8, fontFamily: 'serif' };

const article = (id: string, title: string, summary: string, keywords: readonly string[], pages: readonly string[] = []): HelpArticle => ({
  id,
  categoryId: 'work',
  title,
  summary,
  keywords,
  sections: [{ heading: 'Steps', body: `Body of ${title}` }],
  related: [],
  pages,
});

const ARTICLES: readonly HelpArticle[] = [
  article('cases', 'Cases', 'Review and decide a case.', ['verdict'], ['/cases']),
  article('lists', 'Lists', 'Upload a sanctions list.', ['csv', 'xml'], ['/lists']),
  article('audit', 'Audit log', 'See who did what.', ['history']),
];

describe('searchHelp', () => {
  it('with a title word, ranks that article first', () => {
    const results = searchHelp(ARTICLES, 'cases');

    expect(results[0]?.article.id).toBe('cases');
  });

  it('with a keyword only, finds the article', () => {
    const ids = searchHelp(ARTICLES, 'csv').map((result) => result.article.id);

    expect(ids).toEqual(['lists']);
  });

  it('with a blank query, returns no results', () => {
    const results = searchHelp(ARTICLES, '   ');

    expect(results).toEqual([]);
  });

  it('with no matching word, returns no results', () => {
    const results = searchHelp(ARTICLES, 'zzzz');

    expect(results).toEqual([]);
  });
});

describe('articleIdForPage', () => {
  it('with a page an article lists, returns that article id', () => {
    const id = articleIdForPage(ARTICLES, '/lists');

    expect(id).toBe('lists');
  });

  it('with an unknown page, returns undefined', () => {
    const id = articleIdForPage(ARTICLES, '/nowhere');

    expect(id).toBeUndefined();
  });
});

describe('HelpGuide', () => {
  const renderGuide = (query: string, selectedId?: string): { onOpen: jest.Mock; onBack: jest.Mock; onQueryChange: jest.Mock } => {
    const handlers = { onOpen: jest.fn(), onBack: jest.fn(), onQueryChange: jest.fn() };
    render(<HelpGuide articles={ARTICLES} categories={[{ id: 'work', label: 'Work' }]} query={query} selectedId={selectedId} theme={THEME} {...handlers} />);
    return handlers;
  };

  it('when a row is pressed, opens that article id', () => {
    const { onOpen } = renderGuide('');

    fireEvent.click(screen.getByTestId('help-guide-row-lists'));

    expect(onOpen).toHaveBeenCalledWith('lists');
  });

  it('when the search text changes, reports the new query', () => {
    const { onQueryChange } = renderGuide('');

    fireEvent.change(screen.getByTestId('help-guide-search'), { target: { value: 'audit' } });

    expect(onQueryChange).toHaveBeenCalledWith('audit');
  });

  it('with a query that matches nothing, shows the empty message with the query', () => {
    renderGuide('zzzz');

    const empty = screen.getByTestId('help-guide-empty');

    expect(empty).toHaveTextContent('No articles match "zzzz"');
  });

  it('with an open article, back returns to the list', () => {
    const { onBack } = renderGuide('', 'cases');

    fireEvent.click(screen.getByTestId('help-guide-back'));

    expect(onBack).toHaveBeenCalledTimes(1);
  });
});

describe('HelpBanner', () => {
  it('when the action or dismiss is pressed, calls the matching handler', () => {
    const onAction = jest.fn();
    const onDismiss = jest.fn();
    render(<HelpBanner actionHint="h" actionLabel="Take the tour" dismissHint="h" dismissLabel="Dismiss" message="New here?" theme={THEME} onAction={onAction} onDismiss={onDismiss} />);

    fireEvent.click(screen.getByTestId('help-banner-action'));
    fireEvent.click(screen.getByTestId('help-banner-dismiss'));

    expect([onAction.mock.calls.length, onDismiss.mock.calls.length]).toEqual([1, 1]);
  });
});
