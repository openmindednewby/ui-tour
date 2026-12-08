export const enum OfferCorner {
  BottomRight = 'bottom-right',
  BottomLeft = 'bottom-left',
  TopRight = 'top-right',
  TopLeft = 'top-left',
}

export function isLeftCorner(corner: OfferCorner): boolean {
  return corner === OfferCorner.BottomLeft || corner === OfferCorner.TopLeft;
}

export function isTopCorner(corner: OfferCorner): boolean {
  return corner === OfferCorner.TopRight || corner === OfferCorner.TopLeft;
}
