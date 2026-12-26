import type { ReactElement } from 'react';
import { useTour } from '../context/TourContext';
import { StepPhase } from '../enums/StepPhase';
import { TourMode } from '../enums/TourMode';
import { TourButton } from './TourButton';

/** Pause/Continue on the Auto caption; hidden on a step that could not play. */
export function PauseButton(): ReactElement | null {
  const { active, features, view, paused, togglePause, theme, labels } = useTour();
  const stopped = view.phase === StepPhase.Missing || view.phase === StepPhase.Refused;
  if (!features.pauseButtonEnabled || active?.mode !== TourMode.Auto || stopped) return null;
  return <TourButton label={paused ? labels.resume : labels.pause} onPress={togglePause} theme={theme} testID="tour-pause" />;
}
