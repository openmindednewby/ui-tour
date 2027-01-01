import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { FormEvent, ReactElement } from 'react';
import { createPortal } from 'react-dom';
import { useTour } from '../context/TourContext';
import { formatLabel } from '../labels';
import { filterTours } from './filterTours';
import { backdropStyle, mutedStyle, noticeStyle, panelStyle, searchInputStyle, titleStyle } from './panelStyles';
import { groupTours, PickerGroup } from './PickerGroup';
import { TourButton } from './TourButton';

function toggled(set: ReadonlySet<string>, key: string): Set<string> {
  const next = new Set(set);
  if (next.has(key)) next.delete(key);
  else next.add(key);
  return next;
}

/** Tour list grouped by category with a search field; opens from `openPicker()` or F2 with the focus on the search, or from `showInPicker(tourId)` at that tour. */
export function TourPicker(): ReactElement | null {
  const { pickerOpen, pickerTour, pickerNotice, closePicker, tours, theme, labels, modes, start } = useTour();
  const [query, setQuery] = useState('');
  const matches = useMemo(() => filterTours(tours, query), [tours, query]);
  const groups = useMemo(() => groupTours(matches), [matches]);
  const searching = query.trim() !== '';
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => new Set(groupTours(tours).slice(0, 1).map((group) => group.category)));
  const noticeId = useId();
  const searchRef = useRef<HTMLInputElement>(null);
  const shownCategory = tours.find((tour) => tour.id === pickerTour?.tourId)?.category;
  useEffect(() => {
    if (!pickerOpen) setQuery('');
    else if (shownCategory === undefined) searchRef.current?.focus();
    else setExpanded((current) => new Set(current).add(shownCategory));
  }, [pickerOpen, pickerTour, shownCategory]);
  if (!pickerOpen || typeof document === 'undefined') return null;
  const startFirstMatch = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const first = matches[0];
    const firstMode = modes[0];
    if (first !== undefined && firstMode !== undefined) start(first.id, firstMode);
  };
  return createPortal(
    <div
      data-tour-overlay=""
      data-testid="tour-picker-backdrop"
      style={backdropStyle(theme)}
      onClick={(event) => {
        if (event.target === event.currentTarget) closePicker();
      }}
    >
      <div role="dialog" aria-modal="true" aria-label={labels.pickerTitle} aria-describedby={pickerNotice === '' ? undefined : noticeId} data-testid="tour-picker" style={panelStyle(theme)}>
        <h2 style={titleStyle(theme)}>{labels.pickerTitle}</h2>
        {pickerNotice === '' ? null : <p id={noticeId} role="status" data-testid="tour-picker-notice" style={noticeStyle(theme)}>{pickerNotice}</p>}
        <p style={mutedStyle(theme)}>{labels.pickerIntro}</p>
        <form role="search" onSubmit={startFirstMatch}>
          <input
            ref={searchRef}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label={labels.searchLabel}
            placeholder={labels.searchLabel}
            data-testid="tour-picker-search"
            style={searchInputStyle(theme)}
          />
        </form>
        {groups.length === 0 ? (
          <p role="status" data-testid="tour-picker-empty" style={{ ...mutedStyle(theme), marginTop: 12 }}>{formatLabel(labels.noMatch, query.trim())}</p>
        ) : null}
        {groups.map((group) => (
          <PickerGroup key={group.category} group={group} expanded={searching || expanded.has(group.category)} onToggle={() => setExpanded(toggled(expanded, group.category))} />
        ))}
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12 }}>
          <TourButton label={labels.close} onPress={closePicker} theme={theme} testID="tour-picker-close" />
        </div>
      </div>
    </div>,
    document.body,
  );
}
