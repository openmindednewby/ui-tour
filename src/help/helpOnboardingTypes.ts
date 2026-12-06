/** One entry of a help menu. */
export interface HelpMenuItem {
  readonly id: string;
  readonly label: string;
  readonly hint: string;
  readonly onPress: () => void;
}

/** One stop of a first-run tour; targetTestId names the element to ring, when present on screen. */
export interface HelpStep {
  readonly id: string;
  readonly title: string;
  readonly body: string;
  readonly targetTestId?: string;
}

/** One row of a welcome checklist. */
export interface HelpChecklistItem {
  readonly id: string;
  readonly label: string;
  readonly hint: string;
  readonly done: boolean;
}

/** The screen box of a ringed element. */
export interface HelpRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}
