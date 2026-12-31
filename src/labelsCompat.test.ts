import { defaultTourLabels } from './labels';
import type { TourLabels } from './labels';

const labelsOf121: TourLabels = {
  pickerTitle: '', pickerIntro: '', groupTitle: '', close: '', guideMe: '', showMe: '', auto: '', stepCount: '', captionMeta: '',
  modeGuide: '', modeShow: '', modeAuto: '', back: '', next: '', done: '', skip: '', end: '', unavailable: '', refused: '',
  paused: '', autoPlaying: '', autoStopped: '', guideHint: '', continueHint: '', offerTitle: '', offerBody: '', offerStart: '', offerDismiss: '',
};

describe('TourLabels', () => {
  it('with a full object written for 1.21, takes only the new labels from the defaults', () => {
    const labels = { ...defaultTourLabels, ...labelsOf121 };

    const filled = Object.entries(labels).filter(([, value]) => value !== '');

    expect(Object.fromEntries(filled)).toEqual({ pause: 'Pause', resume: 'Continue', waitingForUser: 'Waiting for you', searchLabel: 'Search tours', noMatch: 'No tour matches "{{p1}}"' });
  });
});
