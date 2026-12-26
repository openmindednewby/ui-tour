import type { ReactElement } from 'react';
import { substitute } from '../dom/text';
import { tourOf } from '../engine/stepEffects';
import { waitsForUser } from '../engine/waitsForUser';
import { runStateAttribute } from '../engine/tourRun';
import { StepAction } from '../enums/StepAction';
import { StepPhase } from '../enums/StepPhase';
import { TourMode } from '../enums/TourMode';
import { TourRunState } from '../enums/TourRunState';
import { useTour } from '../context/TourContext';
import type { TourContextValue } from '../context/TourContext';
import { formatLabel } from '../labels';
import type { TourLabels } from '../labels';
import type { TourStep } from '../types';
import { captionStyle, metaStyle, noteStyle, rowStyle } from './styles';
import { PauseButton } from './PauseButton';
import { TourButton } from './TourButton';
import { useSpaceIsFree } from '../hooks/useSpaceIsFree';
import { useCaptionPosition } from './useCaptionPosition';

function modeName(tour: TourContextValue, mode: TourMode): string {
  if (mode === TourMode.Auto) return tour.labels.modeAuto;
  return mode === TourMode.Show ? tour.labels.modeShow : tour.labels.modeGuide;
}

function hintFor(tour: TourContextValue, mode: TourMode, step: TourStep, last: boolean): string {
  if (mode === TourMode.Auto && tour.run.state === TourRunState.Failed) return tour.labels.autoStopped;
  if (mode === TourMode.Auto && tour.paused) return tour.labels.paused;
  if (tour.waitingForUser) return tour.labels.waitingForUser;
  if (mode === TourMode.Auto) return tour.labels.autoPlaying;
  if (last && tour.view.phase === StepPhase.Refused) return '';
  return mode === TourMode.Guide && step.action === StepAction.Click ? tour.labels.guideHint : tour.labels.continueHint;
}

function namesSpace(tour: TourContextValue, hint: string): boolean {
  return hint === tour.labels.autoPlaying || (hint === tour.labels.paused && tour.features.pauseButtonEnabled);
}

function noteFor(tour: TourContextValue): string {
  if (tour.view.phase === StepPhase.Missing) return tour.labels.unavailable;
  return tour.view.phase === StepPhase.Refused ? formatLabel(tour.labels.refused, tour.view.refusedName) : '';
}

function forwardLabel(labels: TourLabels, missing: boolean, last: boolean): string {
  if (missing) return labels.skip;
  return last ? labels.done : labels.next;
}

export function TourCaption(): ReactElement | null {
  const tour = useTour();
  const { active, view, theme, labels } = tour;
  const spaceIsFree = useSpaceIsFree(tour.features.fieldKeysEnabled);
  const stepIndex = active?.step ?? -1;
  const current = tourOf(tour.tours, active);
  const step = current?.steps[stepIndex];
  const clear = waitsForUser(step) || (active?.mode === TourMode.Auto && tour.features.markBeforePressEnabled);
  const { ref, position } = useCaptionPosition(view.rect ?? view.captionRect ?? null, stepIndex, clear);
  if (active === null || current === null || step === undefined) return null;
  const last = stepIndex === current.steps.length - 1;
  const missing = view.phase === StepPhase.Missing;
  const note = noteFor(tour);
  const hint = hintFor(tour, active.mode, step, last);
  return (
    <div ref={ref} role="dialog" aria-live="polite" aria-label={current.title} data-testid="tour-caption" data-tour-id={current.id} data-tour-step={stepIndex + 1} data-tour-steps={current.steps.length} data-tour-skipped={tour.skipped} data-tour-run-state={runStateAttribute(tour.run)} data-tour-waiting={tour.waitingForUser ? 'true' : undefined} style={captionStyle(theme, position)}>
      <div style={metaStyle(theme)}>{formatLabel(labels.captionMeta, current.title, stepIndex + 1, current.steps.length, modeName(tour, active.mode))}</div>
      <div data-testid="tour-text">{substitute(step.text, tour.vars)}</div>
      {note !== '' ? <div data-testid="tour-note" style={noteStyle(theme)}>{note}</div> : null}
      <div style={rowStyle(theme)}>
        <TourButton label={labels.back} onPress={tour.back} theme={theme} testID="tour-back" />
        <TourButton label={forwardLabel(labels, missing, last)} onPress={tour.next} theme={theme} testID={missing ? 'tour-skip' : 'tour-next'} disabled={tour.awaitingAction} primary />
        <PauseButton />
        <TourButton label={labels.end} onPress={tour.end} theme={theme} testID="tour-end" />
        <span style={{ visibility: spaceIsFree || !namesSpace(tour, hint) ? 'visible' : 'hidden' }}>{hint}</span>
      </div>
    </div>
  );
}
