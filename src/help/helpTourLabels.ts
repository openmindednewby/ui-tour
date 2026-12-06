/** Every string a step tour, welcome dialog or page help shows; the app passes translated values. */
export interface HelpTourLabels {
  progress: string;
  next: string;
  nextHint: string;
  back: string;
  backHint: string;
  skip: string;
  skipHint: string;
  done: string;
  doneHint: string;
}

export const defaultHelpTourLabels: HelpTourLabels = {
  progress: '{{p1}} of {{p2}}',
  next: 'Next',
  nextHint: 'Shows the next step',
  back: 'Back',
  backHint: 'Shows the previous step',
  skip: 'Skip',
  skipHint: 'Closes the tour',
  done: 'Done',
  doneHint: 'Finishes the tour',
};

/** Strings of the page help button and its popover. */
export interface PageHelpLabels {
  button: string;
  buttonHint: string;
  open: string;
  openHint: string;
  close: string;
  closeHint: string;
}

export const defaultPageHelpLabels: PageHelpLabels = {
  button: 'Help for this page',
  buttonHint: 'Shows what this page is for',
  open: 'Open the guide',
  openHint: 'Opens the full article',
  close: 'Close',
  closeHint: 'Closes the page help',
};
