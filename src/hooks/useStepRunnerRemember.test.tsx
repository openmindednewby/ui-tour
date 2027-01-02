import { act, renderHook, waitFor } from '@testing-library/react';

import { DEFAULT_TIMING, NO_FEATURES } from '../constants';
import { StepAction } from '../enums/StepAction';
import { TourMode } from '../enums/TourMode';
import { useStepRunner } from './useStepRunner';
import type { StepRunnerOptions } from './useStepRunner';
import type { ActiveTour, Tour } from '../types';

const TOUR: Tour = {
  id: 'made',
  title: 'Made',
  category: 'c',
  steps: [
    { target: 'made', text: 'Keep', action: StepAction.Remember, value: 'href', pattern: '/items/(.+)$', remember: 'ref' },
    { route: '/go/{ref}', target: 'made', text: 'Go', action: StepAction.None },
    { target: 'file', text: 'File', action: StepAction.Upload, value: '/files/{ref}' },
  ],
};

const settle = (): Promise<void> => act(() => new Promise<void>((resolve) => { setTimeout(resolve, 100); }));

describe('useStepRunner with a remembered value', () => {
  it('with a value holding slashes, dots and a query, gives navigate and fetchFile the URI-encoded value', async () => {
    document.body.innerHTML = '<a data-testid="made" href="/items/a/../b?x">made</a><input type="file" data-testid="file" />';
    const navigate = jest.fn();
    const fetchSpy = jest.fn().mockResolvedValue({ ok: true, blob: () => Promise.resolve(new Blob(['x'])) });
    Object.assign(globalThis, { fetch: fetchSpy });
    const base: Omit<StepRunnerOptions, 'active'> = {
      tours: [TOUR], navigate, getPathname: () => '/', vars: {}, timing: { ...DEFAULT_TIMING, waitMs: 40, cursorMs: 0, typeMs: 0 },
      allowWrites: false, testTenant: false, held: false, isCurrent: () => true, features: NO_FEATURES, onSkip: jest.fn(),
    };
    const at = (step: number): ActiveTour => ({ tourId: 'made', step, mode: TourMode.Auto });
    const view = renderHook((props: { active: ActiveTour }) => useStepRunner({ ...base, active: props.active }), { initialProps: { active: at(0) } });
    await settle();
    view.rerender({ active: at(1) });
    await settle();
    view.rerender({ active: at(2) });

    await waitFor(() => { expect(fetchSpy).toHaveBeenCalled(); });

    expect({ route: navigate.mock.calls[0]?.[0], file: fetchSpy.mock.calls[0]?.[0] }).toEqual({ route: '/go/a%2F..%2Fb%3Fx', file: '/files/a%2F..%2Fb%3Fx' });
  });
});
