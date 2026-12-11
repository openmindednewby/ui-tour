import { TourEventType } from '../enums/TourEventType';
import { TourFailReason } from '../enums/TourFailReason';
import { TourMode } from '../enums/TourMode';
import { TourRunState } from '../enums/TourRunState';
import type { TourRun } from '../types';
import { failedRun, IDLE_RUN, runAfterEvent, runStateAttribute } from './tourRun';

const failed: TourRun = { state: TourRunState.Failed, tourId: 'payees', mode: TourMode.Auto, step: 3, reason: TourFailReason.Missing };

describe('runAfterEvent', () => {
  it('with a finish after a failure, keeps the failure', () => {
    const event = { type: TourEventType.Finish, tourId: 'payees', mode: TourMode.Auto };

    const run = runAfterEvent(failed, event);

    expect(run).toBe(failed);
  });

  it('with a start event, begins a running run for that tour', () => {
    const event = { type: TourEventType.Start, tourId: 'payees', mode: TourMode.Show };

    const run = runAfterEvent(failed, event);

    expect(run).toEqual({ state: TourRunState.Running, tourId: 'payees', mode: TourMode.Show, step: 0, reason: null });
  });
});

describe('failedRun', () => {
  it('with a run that already failed, keeps the first failure', () => {
    const active = { tourId: 'payees', step: 4, mode: TourMode.Auto };

    const run = failedRun(failed, active, TourFailReason.Refused);

    expect(run).toBe(failed);
  });
});

describe('runStateAttribute', () => {
  it('with a failed run, names the 1-based failed step', () => {
    const attribute = runStateAttribute(failed);

    expect(attribute).toBe('failed:3');
  });

  it('with no run, returns idle', () => {
    const attribute = runStateAttribute(IDLE_RUN);

    expect(attribute).toBe('idle');
  });
});
