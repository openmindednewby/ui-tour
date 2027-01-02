import type { StepAction } from './enums/StepAction';
import type { StepPhase } from './enums/StepPhase';
import type { TargetRole } from './enums/TargetRole';
import type { TourEventType } from './enums/TourEventType';
import type { TourFailReason } from './enums/TourFailReason';
import type { TourMode } from './enums/TourMode';
import type { TourRunState } from './enums/TourRunState';

export interface RoleTarget {
  role: TargetRole;
  name: string | RegExp;
  nth?: number;
  exact?: boolean;
  within?: string;
  /** Opt-in: the element must also carry this testID; `{name}` variables are filled in. */
  testId?: string;
}

export type StepTarget = string | RoleTarget;

export interface TourStep {
  route?: string;
  target: StepTarget;
  text: string;
  action: StepAction;
  value?: string;
  optional?: boolean;
  wait?: number;
  creates?: boolean;
  cleanup?: boolean;
  /** Opt-in: this select, pick, toggle or Enter press changes no data, so it may run in a tour that writes nothing. */
  readSafe?: boolean;
  /** Only on a `PickText` step: match the item text without regard to letter case. */
  ignoreCase?: boolean;
  /** Opt-in: only the person acts on this step, in every mode and whatever the write flags say. */
  waitForUser?: boolean;
  /** Only on a `Remember` step: the variable that keeps the read value for later steps as `{name}`. */
  remember?: string;
  /** Only on a `Remember` step: a regular expression; its first group (or whole match) is kept. */
  pattern?: string;
}

export interface Tour {
  id: string;
  title: string;
  category: string;
  persona?: string;
  allowSave?: boolean;
  recipe?: boolean;
  allowWrites?: boolean;
  steps: TourStep[];
}

export interface TourEvent {
  type: TourEventType;
  tourId: string;
  mode: TourMode;
  skipped?: number;
}

export interface TourRun {
  state: TourRunState;
  tourId: string;
  mode: TourMode | null;
  step: number;
  reason: TourFailReason | null;
}

export interface TourUser {
  id: string;
}

export type TourVars = Record<string, string | undefined>;

export interface TourTheme {
  accent: string;
  onAccent: string;
  accentText?: string;
  /** Fill of the main tour button under the pointer; omitted keeps `accent`. */
  accentHover?: string;
  /** Fill of the main tour button while pressed; omitted keeps the hover fill. */
  accentPressed?: string;
  surface: string;
  onSurface: string;
  muted: string;
  scrim: string;
  divider: string;
  radius: number;
  fontFamily: string;
}

export interface TourTiming {
  autoMs: number;
  waitMs: number;
  cursorMs: number;
  typeMs: number;
  guideAdvanceMs: number;
}

export interface ActiveTour {
  tourId: string;
  step: number;
  mode: TourMode;
}

export interface Point {
  x: number;
  y: number;
}

export interface TargetRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface StepView {
  phase: StepPhase;
  rect: TargetRect | null;
  refusedName: string;
  captionRect?: TargetRect | null;
  acted?: boolean;
}

/** Opt-in tour behaviour; every feature is off by default. */
export interface TourFeatures {
  /** Pause/Continue button on the Auto caption; pausing also holds a press that is still to come. */
  pauseButtonEnabled: boolean;
  /** Escape stays with a focused text field, and so do all keys in a field the tour itself typed into. */
  fieldKeysEnabled: boolean;
  /** Auto rings the target before it presses, and the caption stays off the target. */
  markBeforePressEnabled: boolean;
}
