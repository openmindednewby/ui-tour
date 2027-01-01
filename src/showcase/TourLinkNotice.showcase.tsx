import { useEffect } from 'react';
import type { ReactElement } from 'react';

import { TourPicker } from '../components/TourPicker';
import { TourProvider } from '../components/TourProvider';
import { useTour } from '../context/TourContext';
import { StepAction } from '../enums/StepAction';
import type { Tour, TourTheme } from '../types';

const TOURS: Tour[] = [{ id: 'queue', title: 'showcase.tourLink.tour', category: 'showcase.tourLink.category', steps: [{ target: 'showcase-tour-link', text: 'showcase.tourLink.step', action: StepAction.None }] }];

function RefusedLink(): null {
  const { tellInPicker } = useTour();
  useEffect(() => tellInPicker('showcase.tourLink.notice'), [tellInPicker]);
  return null;
}

/** Showcase story: the tour list after a link to a tour this user may not play, with the reason above the tours. */
export const TourLinkNoticeShowcase = ({ theme }: { theme: TourTheme }): ReactElement => (
  <TourProvider navigate={() => undefined} theme={theme} tours={TOURS}>
    <div data-testid="showcase-tour-link" />
    <RefusedLink />
    <TourPicker />
  </TourProvider>
);
