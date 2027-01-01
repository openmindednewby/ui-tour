import { useCallback, useEffect, useRef, useState } from 'react';
import { markOfferSeen } from '../engine/firstRunStore';
import { loadSession, saveSession } from '../engine/tourSession';
import { TourEventType } from '../enums/TourEventType';
import type { TourMode } from '../enums/TourMode';
import type { ActiveTour, Tour, TourEvent, TourUser } from '../types';

export interface ControlsOptions {
  tours: readonly Tour[];
  onEvent?: (event: TourEvent) => void;
  user: TourUser | null;
}

export interface PickerTour {
  tourId: string;
  mode?: TourMode;
}

export interface TourControls {
  active: ActiveTour | null;
  paused: boolean;
  pickerOpen: boolean;
  pickerTour: PickerTour | null;
  pickerNotice: string;
  skipped: number;
  start: (tourId: string, mode: TourMode) => void;
  next: () => void;
  skipOptional: () => void;
  back: () => void;
  end: () => void;
  togglePause: () => void;
  openPicker: () => void;
  /** Opens the tour list with this tour in view and the focus on its start button. */
  showInPicker: (tourId: string, mode?: TourMode) => void;
  /** Opens the tour list with a sentence above the tours, such as why a link did not start. */
  tellInPicker: (notice: string) => void;
  closePicker: () => void;
}

export interface TrackedControls {
  controls: TourControls;
  isCurrent: (candidate: ActiveTour) => boolean;
}

export function useTourControls(options: ControlsOptions): TrackedControls {
  const [active, setActiveState] = useState<ActiveTour | null>(() => loadSession(options.tours));
  const [paused, setPaused] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerTour, setPickerTour] = useState<PickerTour | null>(null);
  const [pickerNotice, setPickerNotice] = useState('');
  const [skipped, setSkipped] = useState(0);
  const skippedSteps = useRef(new Set<number>());
  const activeRef = useRef(active);
  const optionsRef = useRef(options);
  optionsRef.current = options;

  useEffect(() => {
    if (activeRef.current !== null) return;
    const saved = loadSession(options.tours);
    if (saved === null) return;
    activeRef.current = saved;
    setActiveState(saved);
  }, [options.tours]);

  const setActive = useCallback((next: ActiveTour | null) => {
    activeRef.current = next;
    saveSession(next);
    setActiveState(next);
  }, []);

  const close = useCallback((type: TourEventType) => {
    const current = activeRef.current;
    if (current === null) return;
    const { onEvent, user } = optionsRef.current;
    const event = { type, tourId: current.tourId, mode: current.mode };
    onEvent?.(type === TourEventType.Finish ? { ...event, skipped: skippedSteps.current.size } : event);
    if (type === TourEventType.Finish && user !== null) markOfferSeen(user.id);
    setPaused(false);
    setActive(null);
  }, [setActive]);

  const start = useCallback((tourId: string, mode: TourMode) => {
    if (!optionsRef.current.tours.some((tour) => tour.id === tourId)) return;
    setPickerOpen(false);
    setPaused(false);
    skippedSteps.current = new Set();
    setSkipped(0);
    setActive({ tourId, step: 0, mode });
    optionsRef.current.onEvent?.({ type: TourEventType.Start, tourId, mode });
  }, [setActive]);

  const next = useCallback(() => {
    const current = activeRef.current;
    if (current === null) return;
    const tour = optionsRef.current.tours.find((candidate) => candidate.id === current.tourId);
    if (tour === undefined || current.step + 1 >= tour.steps.length) close(TourEventType.Finish);
    else setActive({ ...current, step: current.step + 1 });
  }, [close, setActive]);

  const skipOptional = useCallback(() => {
    const current = activeRef.current;
    if (current === null) return;
    skippedSteps.current.add(current.step);
    setSkipped(skippedSteps.current.size);
    next();
  }, [next]);

  const back = useCallback(() => {
    const current = activeRef.current;
    if (current !== null && current.step > 0) setActive({ ...current, step: current.step - 1 });
  }, [setActive]);

  const end = useCallback(() => close(TourEventType.Quit), [close]);
  const togglePause = useCallback(() => setPaused((value) => !value), []);
  const open = useCallback((tour: PickerTour | null, notice: string) => {
    setPickerTour(tour);
    setPickerNotice(notice);
    setPickerOpen(true);
  }, []);
  const openPicker = useCallback(() => open(null, ''), [open]);
  const showInPicker = useCallback((tourId: string, mode?: TourMode) => open({ tourId, mode }, ''), [open]);
  const tellInPicker = useCallback((notice: string) => open(null, notice), [open]);
  const closePicker = useCallback(() => setPickerOpen(false), []);

  const isCurrent = useCallback((candidate: ActiveTour) => activeRef.current === candidate, []);

  return { controls: { active, paused, pickerOpen, pickerTour, pickerNotice, skipped, start, next, skipOptional, back, end, togglePause, openPicker, showInPicker, tellInPicker, closePicker }, isCurrent };
}
