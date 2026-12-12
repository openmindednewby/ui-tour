import { render } from '@testing-library/react';
import { TourProvider } from '@dloizides/ui-tour';
import { AppTours } from './AppTours';
import type { AppThemeSource } from './toTourTheme';

jest.mock('@dloizides/ui-tour', () => {
  const actual = jest.requireActual<Record<string, unknown>>('@dloizides/ui-tour');
  return { ...actual, TourProvider: jest.fn(actual.TourProvider as () => unknown) };
});

const theme: AppThemeSource = {
  colors: { background: 'ivory', surface: 'white', text: 'black', textSecondary: 'gray', border: 'silver' },
  palette: { primary: { '600': 'blue' } },
};
const translate = (key: string): string => key;

function providerTiming(): unknown {
  const calls = (TourProvider as unknown as jest.Mock).mock.calls as Array<[{ timing?: unknown }]>;
  return calls[calls.length - 1][0].timing;
}

describe('AppTours timing', () => {
  it('with a timing prop, forwards it to the tour provider', () => {
    const timing = { autoMs: 300, cursorMs: 100 };

    render(<AppTours tours={[]} translate={translate} theme={theme} timing={timing} />);

    expect(providerTiming()).toEqual(timing);
  });

  it('without a timing prop, leaves the provider on its default timing', () => {
    render(<AppTours tours={[]} translate={translate} theme={theme} />);

    expect(providerTiming()).toBeUndefined();
  });
});
