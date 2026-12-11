import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactElement } from 'react';
import { createPortal } from 'react-dom';
import { useTour } from '../context/TourContext';
import { hasSeenOffer, markOfferSeen } from '../engine/firstRunStore';
import type { OfferDock } from '../engine/offerDock';
import { OfferDockMode } from '../enums/OfferDockMode';
import { TourMode } from '../enums/TourMode';
import { anchorBelow, anchoredOfferStyle, inlineOfferStyle, offerStyle } from './panelStyles';
import type { OfferAnchor } from './panelStyles';
import type { TourTheme } from '../types';
import { OfferChip } from './OfferChip';
import { TourButton } from './TourButton';
import { OFFER_MODE_ATTR, useOfferDock } from '../hooks/useOfferDock';
import { isChipSlot, useOfferSlot } from '../hooks/useOfferSlot';

interface CardPlace {
  theme: TourTheme;
  bottomInset: number;
  dock: OfferDock | null;
  anchor: OfferAnchor | null;
}

function cardStyle({ theme, bottomInset, dock, anchor }: CardPlace): CSSProperties {
  if (anchor !== null) return anchoredOfferStyle(theme, anchor);
  return offerStyle(theme, bottomInset, dock);
}

export interface FirstRunOfferProps {
  tourId?: string;
  mode?: TourMode;
  bottomInset?: number;
}

/** Dismissible "take a tour" offer, once per user: in flow in a `data-tour-offer-slot` host (a compact chip when it is `chip`), else docked off page controls. */
export function FirstRunOffer({ tourId, mode, bottomInset = 0 }: FirstRunOfferProps): ReactElement | null {
  const { user, active, start, openPicker, theme, labels, modes } = useTour();
  const [dismissed, setDismissed] = useState(false);
  const hidden = typeof document === 'undefined' || user === null || active !== null || dismissed || hasSeenOffer(user.id);
  const slot = useOfferSlot(!hidden);
  const [element, setElement] = useState<HTMLDivElement | null>(null);
  const [opened, setOpened] = useState(false);
  const [anchor, setAnchor] = useState<OfferAnchor | null>(null);
  const startRef = useRef<HTMLButtonElement | null>(null);
  const chipSlot = isChipSlot(slot);
  const cardSlot = chipSlot ? null : slot;
  const docked = cardSlot === null && !opened && !chipSlot;
  const dock = useOfferDock(docked ? element : null, bottomInset);
  useEffect(() => {
    if (opened) startRef.current?.focus();
  }, [opened, element]);
  if (hidden) return null;
  const close = (): void => {
    markOfferSeen(user.id);
    setDismissed(true);
  };
  const take = (): void => {
    close();
    if (tourId !== undefined) start(tourId, mode ?? modes[0] ?? TourMode.Show);
    else openPicker();
  };
  if (chipSlot && !opened && slot !== null) {
    const openAtChip = (): void => {
      setAnchor(anchorBelow(element));
      setOpened(true);
    };
    return createPortal(<OfferChip ref={setElement} inline spot={null} onOpen={openAtChip} onDismiss={close} />, slot);
  }
  if (docked && dock.mode === OfferDockMode.Chip) {
    return createPortal(<OfferChip ref={setElement} spot={dock.spot} onOpen={() => setOpened(true)} onDismiss={close} />, document.body);
  }
  return createPortal(
    <div ref={setElement} {...{ [OFFER_MODE_ATTR]: OfferDockMode.Card }} role="region" aria-label={labels.offerTitle} data-tour-overlay="" data-testid="tour-offer" style={cardSlot === null ? cardStyle({ theme, bottomInset, dock: docked ? dock : null, anchor }) : inlineOfferStyle(theme)}>
      <strong>{labels.offerTitle}</strong>
      <p style={{ margin: '6px 0 12px', color: theme.muted }}>{labels.offerBody}</p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <TourButton label={labels.offerStart} onPress={take} theme={theme} testID="tour-offer-start" primary buttonRef={startRef} />
        <TourButton label={labels.offerDismiss} onPress={close} theme={theme} testID="tour-offer-dismiss" />
      </div>
    </div>,
    cardSlot ?? document.body,
  );
}
