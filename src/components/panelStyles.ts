import { fontStack } from '../fontStack';
import type { CSSProperties } from 'react';
import { LAYER_Z, MIN_HIT, OFFER_EDGE } from '../constants';
import type { DockSpot, OfferDock } from '../engine/offerDock';
import { OfferDockMode } from '../enums/OfferDockMode';
import type { TourTheme } from '../types';

export function backdropStyle(theme: TourTheme): CSSProperties {
  return { position: 'fixed', inset: 0, zIndex: LAYER_Z + 6, background: theme.scrim, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 12 };
}

export function panelStyle(theme: TourTheme): CSSProperties {
  return {
    background: theme.surface,
    color: theme.onSurface,
    border: `1px solid ${theme.accent}`,
    borderRadius: theme.radius,
    padding: '20px 22px',
    width: 'min(560px, 100%)',
    boxSizing: 'border-box',
    maxHeight: '90vh',
    overflow: 'auto',
    fontFamily: fontStack(theme.fontFamily),
    fontSize: 15,
    lineHeight: 1.4,
  };
}

export function titleStyle(theme: TourTheme): CSSProperties {
  return { margin: '0 0 4px', fontSize: 20, fontWeight: 700, color: theme.onSurface };
}

export function noticeStyle(theme: TourTheme): CSSProperties {
  return { margin: '8px 0 12px', padding: '10px 12px', border: `1px solid ${theme.accent}`, borderRadius: theme.radius, color: theme.onSurface, fontWeight: 600 };
}

export function mutedStyle(theme: TourTheme): CSSProperties {
  return { margin: 0, color: theme.muted, fontSize: 13 };
}

export function groupButtonStyle(theme: TourTheme): CSSProperties {
  return {
    display: 'block',
    width: '100%',
    minHeight: MIN_HIT,
    textAlign: 'left',
    background: 'transparent',
    border: 'none',
    borderTop: `1px solid ${theme.divider}`,
    marginTop: 8,
    padding: '12px 0',
    color: theme.accentText ?? theme.accent,
    fontFamily: fontStack(theme.fontFamily),
    fontSize: 16,
    fontWeight: 700,
    cursor: 'pointer',
  };
}

export function searchInputStyle(theme: TourTheme): CSSProperties {
  return {
    display: 'block',
    width: '100%',
    minHeight: MIN_HIT,
    boxSizing: 'border-box',
    marginTop: 12,
    padding: '8px 12px',
    background: theme.surface,
    color: theme.onSurface,
    border: `1px solid ${theme.divider}`,
    borderRadius: theme.radius,
    fontFamily: fontStack(theme.fontFamily),
    fontSize: 16,
  };
}

export function tourRowStyle(theme: TourTheme): CSSProperties {
  return { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, padding: '10px 0', borderTop: `1px solid ${theme.divider}` };
}

function offerCardStyle(theme: TourTheme): CSSProperties {
  return {
    boxSizing: 'border-box',
    background: theme.surface,
    color: theme.onSurface,
    border: `1px solid ${theme.accent}`,
    borderRadius: theme.radius,
    padding: 16,
    fontFamily: fontStack(theme.fontFamily),
    fontSize: 15,
    lineHeight: 1.4,
  };
}

export function offerStyle(theme: TourTheme, bottomInset = 0, dock: OfferDock | null = null): CSSProperties {
  return {
    ...offerCardStyle(theme),
    position: 'fixed',
    right: dock?.spot?.right ?? OFFER_EDGE,
    bottom: dock?.spot?.bottom ?? OFFER_EDGE + bottomInset,
    zIndex: LAYER_Z - 1,
    width: OFFER_WIDTH,
    visibility: dock?.mode === OfferDockMode.Hidden ? 'hidden' : 'visible',
  };
}

export interface OfferAnchor {
  top: number;
  left: number;
}

const OFFER_MAX_WIDTH = 360;
const OFFER_WIDTH = `min(${OFFER_MAX_WIDTH}px, calc(100vw - ${2 * OFFER_EDGE}px))`;

/** The full card fixed just under the chip it opened from, kept inside the viewport. */
export function anchoredOfferStyle(theme: TourTheme, anchor: OfferAnchor): CSSProperties {
  return {
    ...offerCardStyle(theme),
    position: 'fixed',
    top: anchor.top,
    left: anchor.left,
    zIndex: LAYER_Z - 1,
    width: OFFER_WIDTH,
  };
}

/** Where the card opens from a chip: just under the chip's box; null when the chip is not mounted. */
export function anchorBelow(chip: HTMLElement | null): OfferAnchor | null {
  if (chip === null) return null;
  const rect = chip.getBoundingClientRect();
  const cardWidth = Math.min(OFFER_MAX_WIDTH, window.innerWidth - 2 * OFFER_EDGE);
  return { top: rect.bottom + OFFER_EDGE, left: Math.max(OFFER_EDGE, Math.min(rect.left, window.innerWidth - cardWidth - OFFER_EDGE)) };
}

export function offerChipStyle(spot: DockSpot | null): CSSProperties {
  return { position: 'fixed', right: spot?.right ?? OFFER_EDGE, bottom: spot?.bottom ?? OFFER_EDGE, zIndex: LAYER_Z - 1, display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8, maxWidth: `calc(100vw - ${2 * OFFER_EDGE}px)` };
}

export function inlineChipStyle(): CSSProperties {
  return { display: 'flex', flexWrap: 'wrap', whiteSpace: 'nowrap', alignItems: 'center', gap: 8, minHeight: MIN_HIT };
}

export function inlineOfferStyle(theme: TourTheme): CSSProperties {
  return { ...offerCardStyle(theme), position: 'relative', margin: OFFER_EDGE };
}
