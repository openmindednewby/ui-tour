# @dloizides/ui-tour

In-app guided tours for React Native Web apps. Three modes:

- **Guide me**: the page is dimmed, the target is ringed, the user clicks it (or presses Next / Right arrow).
- **Show me**: a themed cursor moves to the target and clicks or types by itself, then waits for Next.
- **Auto**: like Show me, and advances on its own every 2 s; Space pauses when no control has the focus, and so does a button with `features.pauseButtonEnabled`.

Write controls (Save, Submit, Approve, Reject, Delete, Reset, Pay, Send, Publish) are never clicked. Only a tour flagged `allowSave`, in an app that passes `allowWrites`, may press a plain "Save"; only a `recipe` tour with `allowWrites` may press Save, Submit, Send and Publish.

Web only. On native (`Platform.OS !== 'web'`) the provider renders its children and the tour API does nothing.

## Install

```bash
npm install @dloizides/ui-tour
```

Peers: `react`, `react-dom`, `react-native` (with `react-native-web`).

## Quick start

```tsx
import { FirstRunOffer, StepAction, TargetRole, TourPicker, TourProvider, validateTours } from '@dloizides/ui-tour';
import type { Tour } from '@dloizides/ui-tour';

const tours: Tour[] = [
  {
    id: 'payees',
    title: 'Add a payee',
    category: 'Payments',
    steps: [
      { route: '/payees', target: 'payees-add-button', text: 'Open the new payee form', action: StepAction.Click },
      { target: { role: TargetRole.Field, name: 'Name' }, text: 'Type the payee name', action: StepAction.Type, value: 'Demo Payee' },
    ],
  },
];

validateTours(tours);

<TourProvider tours={tours} navigate={router.push} theme={tourTheme} user={user} onEvent={trackTourEvent} labels={tourLabels}>
  <App />
  <TourPicker />
  <FirstRunOffer />
</TourProvider>;
```

Open the picker from a Help menu with `useTour().openPicker()`; F2 opens it anywhere.

## API

| Export | What it is |
|---|---|
| `TourProvider` | `tours`, `navigate`, `theme`, `onEvent?`, `user?`, `labels?`, `allowWrites?`, `vars?`, `timing?`, `getPathname?`, `modes?`, `features?`, `children` |
| `useTour()` | `start(tourId, mode)`, `next`, `back`, `end`, `togglePause`, `openPicker`, `closePicker`, `active`, `pickerOpen`, `tours` |
| `TourPicker` | Tours grouped by category, collapsible, step count, one start button per mode in `modes` (default Guide me / Show me / Auto) per tour; focus starts on the first tour's first mode |
| `FirstRunOffer` | `tourId?`, `mode?`: a dismissible card shown once per user; dismissing or finishing a tour hides it for good. Put an element with a `data-tour-offer-slot` attribute on the page and the card renders in flow inside it, so it never covers page controls; with no slot it stays a fixed card, or a compact chip that opens the card on pages narrower than 768 px |
| `validateTours(tours)` | `{ valid, errors[] }`: every step needs a target and text; type steps need a value; ids are unique |
| `findTarget`, `isForbiddenClick` | The element finder and the write-control rule used by the engine |
| `defaultTourLabels`, `formatLabel` | English defaults; pass translated `labels` (placeholders `{{p1}}`, `{{p2}}`) |

A step target is a testID string (`data-testid`) or `{ role, name, nth?, exact?, within? }` with role `button`, `heading`, `group`, `field` or `text`. `{name}` placeholders in a step's `text`, `value` and `route` are filled from `vars`.

### Auto for people who only watch

```tsx
<TourProvider
  modes={[TourMode.Auto]}
  labels={{ auto: 'Start tour', pause: 'Pause', resume: 'Continue', waitingForUser: 'Waiting for you' }}
  features={{ pauseButtonEnabled: true, fieldKeysEnabled: true, markBeforePressEnabled: true }}
  ...
>
```

| Feature (all off by default) | What it does |
|---|---|
| `pauseButtonEnabled` | Pause/Continue on the Auto caption, so a phone can pause. A press or typing that has not started waits as well; typing that has started runs on while paused, and stops when the step is left |
| `fieldKeysEnabled` | Escape stays with a focused text field, and a field the tour itself typed into keeps all its keys, so Space no longer pauses there: turn on the Pause button too |
| `markBeforePressEnabled` | Auto rings the target for `timing.cursorMs` before it presses, and the caption never covers the target unless the target fills the window |

### Keyboard

These rules hold in every app, without a flag.

- **A key belongs to the focused control first.** Space and Enter always go to it: a button, link, checkbox, menu entry or field of the page, or a button of the caption. The left and right arrows go to a field, slider, radio button, tab, list or menu, and Escape goes to an open modal dialog or menu. The tour's shortcuts (Space pauses, the arrows step, Escape ends) work when the focus is on nothing that uses the key. The one exception is a text field the tour itself typed into: until the person clicks or types in it, Space still pauses there, unless `fieldKeysEnabled` is on. F2 opens the list from everywhere.
- **Tab reaches the caption while a modal dialog is open** (`role="dialog"` or `alertdialog` with `aria-modal="true"`). After the last control of the dialog comes the caption, then the first control again; Shift+Tab goes the other way. The rest of the page stays out of reach, as the dialog wants it. When the tour ends from the caption, the focus returns to the dialog control the person came from.
- **The dialog does not notice.** While the focus is on the caption, the dialog hears no `focus` or `blur`, so its focus trap does not pull back and it does not close itself. The control the person left gets its `blur` late: when the focus is back in the dialog, or right before the tour or the person uses another control, so a field that saves on blur has saved by then. The `blur` names that next control, never the caption.
- **The tour leaves a keyboard user on the caption.** While someone has the keyboard on a caption button, the tour types into a field without taking the focus, so an Enter meant for Pause does not land in the field.
- **Limits.** A `<dialog>` opened with `showModal()`, or a dialog library that sets `inert` on the rest of the page, blocks the caption for keyboard and pointer alike. Escape then ends the tour, also from inside the dialog. A library that cancels every click outside its dialog also cancels a press on the caption.

### A step only the person can do

`waitForUser: true` on a step stops the tour there in every mode. Point `waitForUser` at the control that sends, not at text inside it. The tour never clicks, types, picks or uploads on it, whatever `allowSave`, `allowWrites` or `testTenant` say. It goes on `timing.guideAdvanceMs` after the person's own act: a click on the target, or the key that presses it (`Click`), text typed and then Enter or leaving the field (`Type`), or a change of the browser's own control (`Upload`, `Select`; a menu drawn by the app sends no change event, so use `Click` there). Events from a script do not count. Space, the arrow keys and Escape on the target stay with the target. Next and the right arrow do nothing until the person has acted; Back and End work, and the app can call `useTour().next()`, which only moves on. In a paused tour it goes on after Continue. In `expectAllToursPlay` pass `onWaiting: (page, { tourId, step }) => ...` to do the person's part with real input; without it the tour fails as `waiting for the person`.

### Links that open a tour

`https://app.example.com/?tour=<tour id>&mode=auto` opens the app and starts that tour; `mode` is `auto`, `show` or `guide`.

```tsx
import { noteTourLink } from '@dloizides/ui-tour/link';

noteTourLink('my-tour-link');
```

Call it once where the app starts, before the sign-in, and give the same key to `AppTours`:

```tsx
<AppTours {...tourProps} link={{ storageKey: 'my-tour-link', onRefused: () => FM('tours.notHere') }} />
```

Without Expo Router, mount `<TourDeepLink storageKey="my-tour-link" />` inside `TourProvider`.

| Option | What it does |
|---|---|
| `storageKey` | Keeps the link in `sessionStorage` through a sign-in. Pick a key that your code does not clear when the app starts signed out. Without it the link is read from the address once a user is there |
| `keepMs` | How long it is kept, default 15 minutes; it is used once |
| `ready` | `false` while the app does not know yet which tours this user may play |
| `defaultMode` | The mode of a link without one, default the first of `modes` |
| `mayAutoStart(tour)` | `false`: the link starts nothing, it opens the tour list at that tour |
| `isAvailable(tour)` | `false`: the tour is refused |
| `onRefused(tourId, reason)` | Returns the sentence the tour list shows when it opens instead of the tour. `reason` is `unknown` (not in `tours`) or `unavailable`. `tourId` is text from the link: never use it as HTML or as an address |

A link only starts a tour whose id is in `tours`, never opens an address, and starts a tour that may write in Auto only on a `testTenant`: elsewhere that one starts as Guide me.

`buildTourLink('https://app.example.com/', tour.id, TourMode.Show)` makes a link; `listTourLinks(tours)` gives `{ id, title, group }` for each tour. `useTour().showInPicker(tourId)` opens the list at one tour.

### Theme

Every colour comes from the `theme` prop; map it from your design tokens or tenant theme:

`accent`, `onAccent`, `accentText` (optional; accent-coloured text on the caption, defaults to `accent`), `accentHover` and `accentPressed` (optional; fills of the main button, taken by `toTourTheme` from the app theme's `buttonStates.primary`), `surface`, `onSurface`, `muted`, `scrim`, `divider`, `radius`, `fontFamily`. The font always falls back to `sans-serif` (`fontStack`). `toTourTheme` (`/expo`) measures contrast instead of trusting tokens: `onAccent` is white or the background, whichever contrasts more with the accent; `accentText` is the first primary shade reaching 4.5:1 on the caption (lighter first in dark), else the text colour.

### Events

`onEvent({ type, tourId, mode })` with `type` one of `tour_start`, `tour_finish`, `tour_quit`. No personal data is sent.

### Routes and reload

Steps with a `route` call your `navigate` (never a full page load). The tour state lives in `sessionStorage`, so a reload resumes the same step. A missing target is awaited for 8 s; an `optional` step is then skipped, a required one shows "This step isn't available here" with Skip and End.

## Open the record the tour made

Tours that run at the same time share one list, so "click the first row" can open another tour's record. Remember what the tour made and open the row that carries it:

```ts
{ target: 'made-link', action: StepAction.Remember, value: 'href', pattern: '/items/([^/?]+)', remember: 'ref', text: 'Keep the new item' },
{ target: { role: TargetRole.Button, name: /\S/, testId: 'row-link', within: '[data-key="{ref}"]' }, action: StepAction.Click, text: 'Open it' },
```

The value lives for one run of the tour; starting the tour again forgets it. Story: `src/showcase/RememberRow.showcase.tsx`.

## Adopt tours in an Expo Router app (`@dloizides/ui-tour/expo`)

One provider line in the root layout. Router navigation, theme (light/dark), translated labels, Umami events, the picker, F2 and the first-run card come from the kit.

```tsx
import { AppTours, TourButton } from '@dloizides/ui-tour/expo';
import { TOURS } from '../tours';

<AppTours tours={TOURS} translate={FM} theme={theme} user={user} vars={vars}>
  <Stack />
</AppTours>;

<TourButton />
```

| Prop | What it is |
|---|---|
| `modes` | Which start buttons the picker shows, in order, e.g. `[TourMode.Show]`; the first is primary, focused, and the first-run offer's default; default `ALL_TOUR_MODES` |
| `features` | Pause button, field keys and mark before a press, as on `TourProvider` |
| `tours` | Key-based tours: `title`, `category` and each step `text` are translation keys |
| `translate` | The app translate function (`FM`); a missing key keeps the English default |
| `theme` | The app theme (`colors`, `palette.primary`, `mode?`, `typography?`); `dark?` overrides the mode |
| `user`, `vars`, `allowWrites`, `onEvent` | As on `TourProvider`; events also go to Umami (`window.umami.track`, tour id and mode only) |
| `navigate` | Overrides `useRouter().push` |
| `labelPrefix` | Label keys root, default `tours.labels` (`tours.labels.next`, `tours.labels.takeTour`, ...) |

`TourButton` is the "Take a tour" button for the shell help slot (44 px hit box, `tours.labels.takeTour` / `takeTourHint`).

### Add a tour in 3 steps

1. Add the tour to `src/tours/`: an `id`, a `title` key, a `category` key and its steps.
2. Add every text key to `src/localization/locales/en.json`.
3. Run the jest check and the Auto E2E spec below.

### Step fields

| Field | Meaning |
|---|---|
| `target` | A testID (`open-payees`) or `{ role, name, nth?, exact?, within? }` |
| `text` | Translation key of the caption text; `{name}` placeholders come from `vars` |
| `action` | `StepAction.Click`, `Type` (needs `value`), `Upload` (needs a URL `value`, `{var}` filled), `Select`, `PickText` (needs the item text as `value`), `Toggle` (needs `value` `ToggleState.On` or `Off`), `Press` (needs `value` `PressKey.Escape`, `Enter` or `Tab`) or `None` |
| `ignoreCase?` | Only on a `PickText` step: the item text matches without regard to letter case |
| `route?` | Navigates there first; `{name}` placeholders come from `vars` (`/t/{tenantSlug}/register`) |
| `waitForUser?` | The tour never acts here; it waits for the person (see above) |
| `optional?` | Skipped when the target is absent |
| `wait?` | Extra wait in ms before the step |
| `readSafe?` | Only on a `Select`, `PickText`, `Toggle` or `Press` Enter step: states that the control changes no data (a filter, a sort), so Show and Auto may run it in a tour that writes nothing. Without it such a select is refused; a control name or option value that starts with a write verb stays refused |

### Pick by text and toggle

- `PickText`: when the target is or holds a menu trigger (`aria-haspopup`), the tour opens it and clicks the menu item (`option`, `menuitem`, `menuitemradio`, `menuitemcheckbox`) whose text, with spaces trimmed and runs of spaces made one, equals `value`. Otherwise the target is a list and the tour clicks the innermost item in it (`li`, `button`, a link, `listitem`, `tab`, `option`, `menuitem`) that shows that text. `ignoreCase: true` ignores letter case. When no item matches within the wait, the step fails as a missing target.
- `Toggle`: the target is, or holds, a checkbox, radio, `role="switch"` / `checkbox` with `aria-checked`, or a button with `aria-pressed`. The tour clicks it only when it is not yet in the state `value` names, so a second run changes nothing. A target that shows no on/off state fails as a missing target.
- `Press`: sends keydown and keyup of the key in `value` to the focused element when it is inside the target, else to the target, so a tour can close a menu or dialog that has no Cancel button. The tour's own shortcuts ignore a key it sent, so Escape does not end the tour. Enter in a single-line field of a form then submits the form, unless a handler prevented the keydown. Escape and Tab change no data and run in any tour; Enter counts as a write, so without a write policy it needs `readSafe: true`, and a forbidden-write name on the target is refused. A sent Tab does not move the focus; only the page's own Tab handlers see it.
- Both change data: in a tour that writes nothing they run only with `readSafe: true`, and a control, item text or switch named as a forbidden write is refused under every write policy.

### Forbidden actions

These rules hold for click, type, select, pick-text, toggle and upload. They are checked on the live element when the target is found and again right before the action, with the `allowWrites` and `testTenant` the app passes then; typing checks them before every letter. When a rule does not hold, the step is refused and the tour looks for no other place to press.

- **Waiting steps win.** The tour never acts on an element that is, holds or sits inside the target of any `waitForUser` step of the tour, however each step names it (test id, role and name, text). A `<label>` and its control count as one element. `nth` and visibility are ignored here, so every element of that name is kept free, also when the person goes Back. `validateTours` rejects an acting step with the same target as a waiting step; two different keys for one element are only found while the tour runs.
- **Only the running tour counts.** The waiting rule looks at the steps of the tour that is running, in its own `TourProvider`. It does not know the `waitForUser` steps of another tour, or of a second provider on the page. Every tour that shows such a button needs its own waiting step for it, or must not click it.
- **What the click lands on.** The browser must hit the target itself or a plain part of it. Another control inside the target, a focusable part or a part with its own hand cursor is refused. The only exception is the target's own single checkbox, radio, switch or menu trigger. The tour's own caption never counts as covering the target. When something else covers it, such as a toast, a tour with new flags waits up to `timing.waitMs` (or the step's `wait`) until it is clear and then refuses; a tour without them clicks the target itself, as before.
- **Controls around the target.** None of them, up to the page root, may be a forbidden write or a button or link without a name. A named, harmless one is fine, and so is a clickable backdrop around a dialog. A focusable row, group or panel is judged by its own label only.
- **Write verbs.** Signs, icon glyphs and spaces before the first letter or digit are ignored: "→ Send order" is a write.
- **Names.** The name is `aria-labelledby`, `aria-label`, the value or label of an input, the text with image `alt`, then `title`. A button or link without any of these is refused. The options of a `<select>` are never part of its name.
- **A name that changes.** Tours with new flags (a `waitForUser` step or any of `features` on): the name must stay the same between the first look and the action. On the same element a count in brackets may change ("Orders" to "Orders (3)"), and on a tab or menu entry also a bare number of up to three digits. Tours without new flags: on the same element the name may change, unless the new one is a forbidden write. When the element was replaced by another one, the name must be exactly the same in every tour.
- **Options.** An option found by its test id or value is refused when its label is a forbidden write. An option the step names by its label follows the rule for the step.
- **Not visible to the tour: portals.** React passes a click up its own component tree. A dialog or menu that a component draws through a portal from inside a Send button lies elsewhere in the page, so the tour cannot see that button, but a click in the dialog still runs its `onClick`. Draw the portal beside the button, or stop the event in the dialog.

A click step whose target name starts with Save, Submit, Approve, Reject, Delete, Reset, Pay, Send or Publish is never performed. A plain "Save" is allowed only with `allowSave: true` on the tour and `allowWrites` on the provider. A tour with `recipe: true` and `allowWrites: true` (it builds data from scratch on a throwaway tenant) may also press a control named exactly Save, Save changes, Save draft, Submit, Send or Publish when the provider passes `allowWrites` (a name such as "Save and delete" is refused); Delete, Reset, Reject, Approve and Pay stay blocked. `allowWrites` on a tour without `recipe` is a validation error.

### Upload steps

In Show and Auto modes an `Upload` step fetches its `value` URL and puts the file in the target's file input (the target itself, one inside it, or one beside it), then fires `input` and `change` so the app's own upload flow runs. A failed fetch or no file input marks the step unavailable. In Guide mode the user picks the file and presses Next. Switches, checkboxes and radios are settings, not writes.

### How to test

```ts
import { expectValidTours } from '@dloizides/ui-tour/testing';
import en from '../localization/locales/en.json';

it('every tour is valid', () => expectValidTours(TOURS, en));
```

It fails on a missing text key, a malformed target, a repeated id, a tour without steps, a click on a write control or a route placeholder that `vars` does not fill. Pass the vars your routes use: `expectValidTours(TOURS, en, { tenantSlug: 'demo' })`.

```ts
import { expectAllToursPlay } from '@dloizides/ui-tour/playwright';

test('every tour plays to the end in Auto', async ({ page }) => expectAllToursPlay(page));
```

It plays every tour in the picker in Auto and fails with `tour <id> step <n>/<m>: <reason>` (target missing, stuck, closed early, never started). The caption carries `data-tour-id`, `data-tour-step`, `data-tour-steps` and `data-tour-skipped` (optional steps the engine skipped this run) for runners; `tour_finish` events carry the same `skipped` count. A tour that skipped more than `maxSkippedRatio` x its steps (default 0.25) fails: `expectAllToursPlay(page, { maxSkippedRatio: 0.5 })`. `expo-router` and `@playwright/test` are optional peers.

In Auto a non-optional step whose target is missing or whose write is refused stops the run on that step. A hidden `[data-testid="tour-run-state"]` element carries `data-tour-run-state` (`idle`, `running`, `passed`, `quit` or `failed:<step>`), `data-tour-run-tour` and `data-tour-run-reason` (`missing` or `refused`), so a spec can assert one tour played to the end: `await expect(page.getByTestId('tour-run-state')).toHaveAttribute('data-tour-run-state', 'passed')`. `TourProvider`'s `onRunResult` gets the same `TourRun` once per finished, failed or quit run.

## License

MIT
