import type { ReactElement } from 'react';

import { FirstRunOffer } from '../components/FirstRunOffer';
import { TourProvider } from '../components/TourProvider';
import { StepAction } from '../enums/StepAction';
import type { Tour, TourTheme } from '../types';

const ROWS = ['one', 'two', 'three', 'four', 'five', 'six'] as const;
const TOURS: Tour[] = [{ id: 'queue', title: 'showcase.offerNarrow.tour', category: 'showcase.offerNarrow.category', steps: [{ target: 'showcase-offer-row-one', text: 'showcase.offerNarrow.step', action: StepAction.None }] }];

/** Showcase story: the first-run offer over a list; a chip below 768 px, the full card from 768 px up. Its main button takes `accentHover` and `accentPressed` when the theme has them. */
export const FirstRunOfferNarrowShowcase = ({ theme }: { theme: TourTheme }): ReactElement => (
  <TourProvider navigate={() => undefined} theme={theme} tours={TOURS} user={{ id: 'showcase-offer-narrow' }}>
    <ul data-testid="showcase-offer-narrow" style={{ listStyle: 'none', margin: 0, padding: 12 }}>
      {ROWS.map((row) => (
        <li key={row} data-testid={`showcase-offer-row-${row}`} style={{ border: `1px solid ${theme.divider}`, borderRadius: theme.radius, marginBottom: 8, padding: 16 }}>{`showcase.offerNarrow.${row}`}</li>
      ))}
    </ul>
    <FirstRunOffer />
  </TourProvider>
);
