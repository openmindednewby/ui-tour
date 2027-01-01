import { useEffect, useRef } from 'react';
import type { ReactElement } from 'react';
import { useTour } from '../context/TourContext';
import { TourMode } from '../enums/TourMode';
import { formatLabel } from '../labels';
import type { TourLabels } from '../labels';
import type { Tour } from '../types';
import { groupButtonStyle, mutedStyle, tourRowStyle } from './panelStyles';
import { TourButton } from './TourButton';

export interface TourGroup {
  category: string;
  tours: Tour[];
}

export function groupTours(tours: readonly Tour[]): TourGroup[] {
  const groups: TourGroup[] = [];
  for (const tour of tours) {
    const group = groups.find((candidate) => candidate.category === tour.category);
    if (group !== undefined) group.tours.push(tour);
    else groups.push({ category: tour.category, tours: [tour] });
  }
  return groups;
}

function modeLabel(labels: TourLabels, mode: TourMode): string {
  if (mode === TourMode.Guide) return labels.guideMe;
  return mode === TourMode.Show ? labels.showMe : labels.auto;
}

interface PickerRowProps {
  tour: Tour;
}

function PickerRow({ tour }: PickerRowProps): ReactElement {
  const { theme, labels, modes, start, pickerTour } = useTour();
  const shownButton = useRef<HTMLButtonElement>(null);
  const isShown = pickerTour?.tourId === tour.id;
  const shownMode = pickerTour?.mode ?? modes[0];
  useEffect(() => {
    if (!isShown) return;
    shownButton.current?.scrollIntoView?.({ block: 'center' });
    shownButton.current?.focus();
  }, [isShown]);
  return (
    <div data-testid={`tour-row-${tour.id}`} style={tourRowStyle(theme)}>
      <span style={{ flex: '1 1 160px' }}>
        <strong>{tour.title}</strong>
        <br />
        <small style={mutedStyle(theme)}>{formatLabel(labels.stepCount, tour.steps.length)}</small>
      </span>
      {modes.map((mode, index) => (
        <TourButton key={mode} label={modeLabel(labels, mode)} onPress={() => start(tour.id, mode)} theme={theme} testID={`tour-start-${tour.id}-${mode}`} primary={index === 0} buttonRef={isShown && mode === shownMode ? shownButton : undefined} />
      ))}
    </div>
  );
}

export interface PickerGroupProps {
  group: TourGroup;
  expanded: boolean;
  onToggle: () => void;
}

export function PickerGroup({ group, expanded, onToggle }: PickerGroupProps): ReactElement {
  const { theme, labels } = useTour();
  return (
    <section>
      <button type="button" aria-expanded={expanded} data-testid={`tour-group-${group.category}`} style={groupButtonStyle(theme)} onClick={onToggle}>
        {formatLabel(labels.groupTitle, group.category, group.tours.length)}
      </button>
      {expanded ? group.tours.map((tour) => <PickerRow key={tour.id} tour={tour} />) : null}
    </section>
  );
}
