import { forwardRef } from 'react';
import { useTour } from '../context/TourContext';
import type { DockSpot } from '../engine/offerDock';
import { OfferDockMode } from '../enums/OfferDockMode';
import { OFFER_MODE_ATTR } from '../hooks/useOfferDock';
import { offerChipStyle } from './panelStyles';
import { TourButton } from './TourButton';

export interface OfferChipProps {
  spot: DockSpot | null;
  onOpen: () => void;
  onDismiss: () => void;
}

/** The compact first-run offer: open the full card or dismiss, sized to fit where the card would cover page controls. */
export const OfferChip = forwardRef<HTMLDivElement, OfferChipProps>(function OfferChip({ spot, onOpen, onDismiss }, ref) {
  const { theme, labels } = useTour();
  return (
    <div ref={ref} role="region" aria-label={labels.offerTitle} data-tour-overlay="" data-testid="tour-offer" {...{ [OFFER_MODE_ATTR]: OfferDockMode.Chip }} style={offerChipStyle(spot)}>
      <TourButton label={labels.offerTitle} onPress={onOpen} theme={theme} testID="tour-offer-open" primary />
      <TourButton label={labels.offerDismiss} onPress={onDismiss} theme={theme} testID="tour-offer-dismiss" />
    </div>
  );
});
