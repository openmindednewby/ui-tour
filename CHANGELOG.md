# Changelog

## 1.32.0

Four caption spots (TOUR-PLACE-1):

- The caption takes the first of top, bottom, left and right of the target that holds it inside the window, in every mode; when none does it is made shorter; it never covers the target.
- The caption is placed once per step; it moves again only when the window or the caption itself resizes, or the engine asks it off the target it must press (the ask now carries that target). Target moves and page scrolls no longer make it jump.
- In Auto mode a step whose own click was done goes to the next step at once instead of waiting the reading time.

## 1.31.0

Real input only (TOUR-REAL-INPUT-1) and no click through the tour's own layer (TOUR-OCCLUDE-1):

- Every act waits for the cursor to arrive on the target; a click, a key or a typed letter sent before it arrives is refused (`cursorGate`).
- Typing is key presses the browser inserts (`keydown`, `insertText`, `keyup`); the tour no longer sets a field value. A menu select opens by a click and its option is clicked after the cursor moves to it.
- A native `<select>` step is refused: no click can pick in the browser's own list, and the tour never sets its value or fires a made-up change. Use a menu select (`aria-haspopup` + options) for pickers a tour must drive.
- In Auto mode the caption keeps clear of the target. When the caption or another tour layer still lies on the click point, the tour asks the caption to move off and clicks only once the point shows the target; else the step is refused.
- Guard: a source scan fails on any value set or made-up input/change event outside the file upload, and on any page event sent outside the click, type and key senders.

## 1.30.2

- Host vars are kept apart from remembered values (`hostVars` on the step context), so `route` and upload addresses always get the URI-encoded remembered value; 1.30.1 still let the raw value through the run.

## 1.30.1

Safety of remembered values (security review of 1.30.0):

- A variable filled into `within` is CSS-escaped, so a value can never close the quote or add a selector; the template stays as written.
- A Text target honours `testId` in findTarget too, so findTarget and everyTarget agree.
- A remembered value is URI-encoded in `route` and upload addresses, `.` and `..` are never remembered, and a host var of the same name always wins.

## 1.30.0

Tours that run side by side open their own record:

- `StepAction.Remember` keeps a value for later steps of the same run: `remember` names the variable, `value` names an attribute of the target or the nearest element around it (empty: the accessible name), `pattern` keeps the first group of a regular expression.
- Later steps use the value as `{name}` in `route`, `value`, a role target `name`, `within` and a testID target; `within` and testID targets are now filled in too.
- A role target takes `testId`: the element must also carry that testID, so `{ role, name, testId, within: '[data-key="{ref}"]' }` opens one row of a list.
- `validateTours` checks the variable name and the pattern, and refuses `remember` or `pattern` on other steps.

## 1.29.0

Links that open a tour, for every app (README, "Links that open a tour"):

- `noteTourLink(storageKey)` (also from the small entry `@dloizides/ui-tour/link`): keeps the tour of `?tour=<id>[&mode=<mode>]` in the tab, for 15 minutes and for one use, so it outlives a sign-in, and takes both parameters out of the address without a history entry.
- `TourDeepLink` / `useTourDeepLink` take options: `storageKey`, `keepMs`, `ready`, `defaultMode`, `mayAutoStart`, `isAvailable`, `onRefused`. Without options they work as before.
- `AppTours` takes `link` with the same options and also clears the parameters the router holds.
- `showInPicker(tourId, mode?)` opens the tour list at one tour, with the focus on its start button.
- `tellInPicker(notice)` opens the tour list with a sentence above the tours; a refused link uses it for the text `onRefused` returns.
- `buildTourLink(address, tourId, mode?)` and `listTourLinks(tours)` for a page or file with links.
- A step route and the address count as the same page when only a slash at the end differs (`/help` and `/help/`). A server that adds the slash no longer makes the tour open the page again.

## 1.28.3

- A link starts a saving tour in Auto when the app says `testTenant`; elsewhere it still starts as Guide me.

## 1.28.2

- A help menu item that opens a dialog leaves the focus in that dialog.

## 1.28.1

- A link never starts a tour that may write in Auto.

## 1.28.0

- `TourDeepLink` / `useTourDeepLink`: `?tour=<id>[&mode=<mode>]` starts that tour after sign-in.
- The tour list has a search field; Enter starts the first match. New optional labels `searchLabel` and `noMatch`.

## 1.27.0

- A `within` target looks in every matching container and takes the first usable match.

## 1.26.0

- `StepAction.Press` with `value` `PressKey.Escape`, `Enter` or `Tab` (new export `PressKey`): sends the key to the focused element inside the target, else to the target, so a tour can close a menu or dialog without a Cancel button. Enter in a single-line form field submits the form unless the keydown was prevented.
- Escape and Tab are read-safe. Enter is a write: with no write policy it needs `readSafe: true`; a forbidden-write name on the target is refused.
- A key the tour sends never triggers its own shortcuts: an Escape step does not end the tour.
- `validateTours` reports a `Press` step whose value is not Escape, Enter or Tab.

## 1.25.0

- `StepAction.PickText`: opens the target menu, or reads the target list, and clicks the item whose trimmed text equals `value`; `ignoreCase: true` on the step ignores letter case. No matching item fails the step as a missing target.
- `StepAction.Toggle` with `value` `ToggleState.On` or `Off` (new export `ToggleState`): clicks a checkbox, switch or pressed-state button only when it is not yet in that state.
- Both keep the write rules: with no write policy they need `readSafe: true`; a forbidden-write name on the control, the item text or the switch is refused.
- `validateTours` reports a `PickText` step without text, a `Toggle` value other than on or off, and `ignoreCase` on any other action.

## 1.23.1

- The mark on the target and the help spotlight follow a layout change that comes without a scroll or resize, such as a web font that loads late.
- After a dialog field has saved because the tour goes on, the tour checks again for a pause and for something over its target, such as a "Saved" toast, before it clicks, types, picks or uploads.
- When the target is replaced while the cursor moves, the tour waits for the new one the same way: it never presses during a pause, waits for something over it, and a pause does not use up the wait of the step.
- A text field the tour clicks while a person has the keyboard on the caption hears `blur` after the click.
- A field the tour types into while a person has the keyboard on the caption hears `focus` before the first letter, and hears `blur` also when the step is left in the middle of typing. The person stays on the caption.

## 1.23.0

Keyboard use during a tour, in every app and without a flag (README, "Keyboard"):

- While the app has a modal dialog open, Tab and Shift+Tab include the caption: dialog, caption, dialog. Before, the dialog's focus trap kept a person with only a keyboard away from Pause, Next and End. The trap still guards the rest of the page, and the dialog does not close itself when the focus goes to the caption.
- Space goes to the focused control. Before, Space on a focused button, checkbox or link paused an Auto tour and the control did nothing. This also holds for the caption's own buttons and the tour list.
- The left and right arrows go to a focused field, slider, radio button, tab, list or menu instead of stepping the tour, and Escape goes to an open modal dialog or menu instead of ending the tour. On the caption, Escape still ends the tour, and no longer closes a React Native web `Modal` as well.
- A text field the person went to keeps Space and the arrows without `fieldKeysEnabled`. In a field the tour itself typed into, Space still pauses until the person clicks or types there.
- The dialog control a person leaves for the caption hears its `blur` late: when the focus is back in the dialog, or right before the next click, pick, typing or upload of the tour or the next press of the person. A field that saves on blur has saved by then. The `blur` names the control used next, so the dialog does not take it as being left.
- While a person has the keyboard on a caption button, the tour types into a field without moving the focus there; the field gets a `blur` when the typing is done.
- "Space pauses" on the caption is hidden while a control that uses Space has the focus.
- When the page keeps the focus away from the caption (`inert`, or a `<dialog>` opened with `showModal()`), Escape ends the tour from anywhere.
- Waiting steps are unchanged: moving the focus to the caption is not an act on the target, except that a person's typed text counts as finished when they leave the field, as before.
- Story `AutoTourDialog.showcase.tsx`.

## 1.22.0

New parts are opt-in. The rules listed under "Changed for every app" apply without any flag.

- `features` on `TourProvider` / `AppTours` (`Partial<TourFeatures>`, all off by default):
  - `pauseButtonEnabled`: a Pause/Continue button on the Auto caption (`tour-pause`; labels `pause`, `resume`). While paused, a press or typing that has not started yet waits too, and Space on a caption button presses that button.
  - `fieldKeysEnabled`: Space, the arrow keys and Escape stay with a text field or editable element that has the focus. F2 still opens the list.
  - `markBeforePressEnabled`: Auto rings the target before it presses (for `timing.cursorMs`), and the caption stands beside the target, or gets shorter, instead of covering it, also right after the press.
  - With `pauseButtonEnabled` or `markBeforePressEnabled`, Next stays disabled in Auto until a click, pick or upload is done. It stays enabled on a typing step: pressing it there moves on and stops the typing.
- `waitForUser: true` on a step: the tour never clicks, types, picks or uploads there, in any mode and whatever `allowSave`, `allowWrites` or `testTenant` say. It goes on once the person has acted on the target; a key press on a React Native web `Pressable` counts too, events sent by the tour or by a script do not. Space, the arrow keys and Escape on the target stay with the target. Next stays disabled until then. The caption shows the new label `waitingForUser` and carries `data-tour-waiting="true"`; `useTour().waitingForUser` holds the same state. `validateTours` rejects the flag on a step without an action, and any value other than true or false.
- `expectAllToursPlay` / `playAllToursInAuto` take `onWaiting(page, { tourId, step })` to do the person's part; without it a waiting step fails as `waiting for the person`, not as `stuck`.
- `waitsForUser(step)` is exported. The three new labels are optional in `TourLabels`; `useTour().labels` always has them.
- A step that hangs is started again after five waits (`timing.waitMs`) in a tour with a `waitForUser` step or one of `features` on, since it may also wait for a toast. In every other tour it stays at two waits, as in 1.21.
- Story `AutoTour.showcase.tsx`, with an Auto-only list and its own button label (`modes={[TourMode.Auto]}` and `labels.auto`, both already there).

Changed for every app (README, "Forbidden actions"):

- The rules are checked again on the live element right before every click, pick, typing and upload, with the app's current `allowWrites` / `testTenant`. Refused means nothing is sent. In a tour with new flags, a click or a menu pick first waits up to `timing.waitMs` for a toast over the target to go away.
- A click is refused when the browser would hit another control inside the target, a focusable part or a part with its own hand cursor. Before, that control was pressed. The target's own single checkbox, radio, switch or menu trigger still works.
- A row whose switch ignores the pointer (`FormSwitch`) gets one click on the row; before, the switch and the row both fired.
- A click, typing, pick or upload is refused when a control around the target is a forbidden write or a button or link without a name.
- Signs and icon glyphs before the first letter or digit of a name no longer hide a write verb: "→ Send order" is refused.
- The default `refused` label no longer ends with "Press Next to continue." The caption's hint says it where it is true: not in Auto, and not on the last step. An app with its own `refused` text should drop that sentence too.
- Names are read in full: `aria-labelledby`, image `alt` and `title` count too, and words in separate elements are read with a space between them. A write verb found there is refused, and so is a button or link without any name.
- A `<select>` is no longer named by its options, so one that lists "Delete all" first can be picked with `readSafe`.
- A target that is replaced by another element while the cursor moves is refused when its name differs. On the same element a changed name is refused only when the new one is a forbidden write; tours with a `waitForUser` step or one of `features` on are stricter.
- An option found by its test id or value is refused when its label is a forbidden write.
- Typing and an upload that are running stop as soon as the step is left or the tour ends; before, they wrote on during the next step.
- When the target has moved away from the point the cursor went to, the click carries the target's new centre.
- A regular expression with the `g` or `y` flag in a target name gives the same answer every time.
- `validateTours` is stricter: it reports unknown keys on a step, and an acting step (click, type, select, upload) with the same target as a `waitForUser` step.

## 1.21.0

- The caption keeps its place when the text reflows (caption position hook and placement fix).

## 1.20.0

- Show me: Next stays disabled while a click, upload or pick step is still finding its target and moving the cursor, so a Next press can no longer cancel the click and leave the next screen unopened. `awaitingAction` is now also true in that window.

## 1.19.0

- The main tour button takes a hover and a pressed fill: `TourTheme.accentHover` / `accentPressed`, which `AppTours` reads from the app theme's `buttonStates.primary`. A theme without them keeps the accent, as before. Story `FirstRunOfferNarrow.showcase.tsx`.

## Unreleased

- Waits for a step target and for a menu option use a monotonic clock, so a wall-clock jump no longer ends the wait early.
- `readSafe: true` on a `Select` step (opt-in): the author states that the control changes no data (a filter, a sort), so Show and Auto may run that step in a tour that writes nothing. Without the flag such a select is still refused. The flag has no effect on clicks, and a select whose control name or option value starts with a write verb (Save, Delete, ...) is refused even with it. `allowSave` is unchanged.
- Target lookup: a target whose own box collapses below 1 px counts as shown when its content still has a box, and a target clipped by an `overflow: hidden` ancestor that can scroll is scrolled into view before it is judged. A node hidden by style, a collapsed node with collapsed content and a clip that cannot scroll are still rejected.
- Click steps: when the target re-renders while the cursor moves to it (a list replaced after an upload), the click goes to the live node found again by the step target, not the detached one; none found within the wait reports missing.
- `FirstRunOffer` / `AppTours`: on a page narrower than 768 px the fixed offer is the compact chip (open or dismiss) instead of the full card, so it no longer covers the screen's content; pressing the chip opens the full card. From 768 px up and in a `data-tour-offer-slot` host nothing changes. An automated run that presses `tour-offer-start` at a narrow width presses `tour-offer-open` first. Story `FirstRunOfferNarrow.showcase.tsx`.
- `AppTours` takes `timing` (`Partial<TourTiming>`) and forwards it to `TourProvider`, so an app can shorten the Auto dwell (`autoMs`, `cursorMs`) for automated runs.

## 1.18.0

- Auto stops on a broken step (D-MC-1123): a non-optional step whose target is missing or whose write is refused no longer advances; the caption stays on it with the note and "Auto-play stopped". Optional steps still skip, refused optional writes included. Guide and Show are unchanged.
- Run state: `TourProvider` renders a hidden `[data-testid="tour-run-state"]` with `data-tour-run-state` = `idle` | `running` | `passed` | `quit` | `failed:<step>` (1-based), `data-tour-run-tour` and `data-tour-run-reason` (`missing` | `refused`); the caption carries `data-tour-run-state` too. `onRunResult(run: TourRun)` fires once when a run passes, fails or is quit; `useTour().run` holds the current `TourRun`. New exports: `TourRun`, `TourRunState`, `TourFailReason`, `runStateAttribute`.
- `expectAllToursPlay` / `playAllToursInAuto` read the run state and fail a tour at once with `target missing` or `write refused`.
- New label `autoStopped`.

## 1.17.4

- `HelpMenu`: the menu stays invisible and click-through until the trigger is measured, and forgets its spot on close, so it never paints at a provisional spot and then jumps (POPOVER-JUMP-1).

## 1.17.0

- Chip offer slot: a host element with `data-tour-offer-slot="chip"` holds `FirstRunOffer` as a compact dismissible chip in the page flow, at every width; pressing the chip opens the full offer card. Without a chip slot nothing changes.

## 1.16.0

- `modes` on `TourProvider` / `AppTours`: the start buttons the picker offers per tour, in order (`[TourMode.Show]` gives Show me only). The first mode is primary, takes picker focus and is the `FirstRunOffer` default when no `mode` is passed. Default `ALL_TOUR_MODES` keeps Guide me / Show me / Auto, so apps that pass nothing are unchanged.

## 1.13.0

- `StepAction.Select` picks an option (by value or label) in a native `<select>` the target is or wraps, firing input + change. It is a write: refused without a write policy; Guide me waits for the user's pick.
- With `allowSave`, a save-search button ("Save this search", "Save view", "Save the filter") may be pressed like a plain Save; "Save changes" stays refused.
- `validateTours` reports a select step without a value.

## 1.10.0

- `testTenant` on `TourProvider` / `AppTours`: with `allowWrites`, an `allowSave` tour may also press decision and status actions (approve, reject, submit, send); delete, remove, reset, pay, refund and publish stay refused. Without `testTenant` nothing changes.
- Guide me disables Next (and ArrowRight) on a click or upload step until the user does it; `useTour().awaitingAction` reports it.
- `findTourProblems` / `expectValidTours` judge an `allowSave` tour at the test-tenant policy: approve, reject and submit clicks pass; delete, pay and the rest are still reported.

## 1.9.0

- The caption's forward button reads `done` (default "Done", key `tours.labels.done` in `AppTours`) on the last step instead of Next.

## 1.8.0

- `FirstRunOffer` renders in flow inside an element marked `data-tour-offer-slot` when the page has one, so the card cannot cover page controls at 360 px; with no slot it stays the fixed card.

## 1.5.0

- `FirstRunOffer` takes `bottomInset` (px, default 0) and `AppTours` takes `offerBottomInset`: the offer card sits that far above its 12px edge gap, so it clears a fixed bottom bar (a 56px phone section bar).

## 1.4.0

- `StepAction.Upload`: in Show and Auto modes the step fetches its `value` URL (`{var}` filled) and lands the file in the target's file input, then fires `input` and `change`. `validateTours` requires a URL value.
- Recipe tours: `recipe: true` with `allowWrites: true` may click a control named exactly Save, Save changes, Save draft, Submit, Send or Publish (when the provider passes `allowWrites`); a name holding delete, remove, reset, pay, approve, reject or refund is refused; Delete, Reset, Reject, Approve and Pay stay blocked. `allowWrites` without `recipe` is a `validateTours` / `expectValidTours` error.
- Publish is now a write control: no tour except a recipe tour clicks it.
- New exports: `WritePolicy`, `isForbiddenWrite`, `writePolicyOf`; `isForbiddenClick` keeps its signature.

## 1.2.3

- `toTourTheme` dark accent is the first of primary 300, 400, 500, base that exists, then the text colour. Fixes kefi dark (toUiTheme primary has only 100/500/700) showing a cream Next button and ring instead of coral.

## 1.2.2

- `toTourTheme` treats a theme as dark when its `mode` is `dark` or its background luminance is below 0.2 (design-tokens `toUiTheme` sets no `mode`), and the scrim dims with the darker of text and background. Fixes the light-grey dimmed page behind a tour in kefi dark.

## 1.2.1

- `toTourTheme` no longer trusts tokens to be contrast-safe: `onAccent` is white or the background, whichever contrasts more with the accent fill; the new optional `accentText` slot (step label, note, picker item) is the first primary shade reaching 4.5:1 on the caption surface (lighter first in dark, darker first in light), else the text colour. Fixes kefi dark (Next 3.05:1, label 2.75:1).

## 1.2.0

- `vars` placeholders are filled in a step's `route` too (`/t/{tenantSlug}/register`). `expectValidTours(tours, translations, vars)` reports a route placeholder that `vars` does not fill.
- The engine counts the optional steps it skipped in a run: the caption carries `data-tour-skipped`, and `tour_finish` carries `skipped` (a number, no PII).
- `playAllToursInAuto` reads that count into `TourRunResult.skipped`; `expectAllToursPlay` fails a tour that skipped more than `maxSkippedRatio` x steps (default 0.25).

## 1.1.2

- `expectAllToursPlay` fails when the picker lists no tours (app not mounted before F2) and when `ids` names a tour the picker does not list.

## 1.1.0

- `@dloizides/ui-tour/expo`: `AppTours` (one-line setup: expo-router navigate, theme adapter `toTourTheme`, translated labels, Umami events, picker, first-run card) and `TourButton` ("Take a tour").
- `@dloizides/ui-tour/testing`: `expectValidTours` / `findTourProblems` (missing text keys, malformed targets, repeated ids, write-control clicks).
- `@dloizides/ui-tour/playwright`: `playAllToursInAuto` / `expectAllToursPlay`, failures reported as `tour <id> step <n>/<m>: <reason>`.
- Caption font falls back to `sans-serif` (`fontStack`); the caption carries `data-tour-id`, `data-tour-step`, `data-tour-steps`.
- `expo-router` and `@playwright/test` are optional peers; the core entry stays React DOM only.

## 1.0.2

- A switch, checkbox or radio is a setting, so the write-control rule no longer refuses it: "Pay in a different currency" toggles, a "Pay" button is still never clicked.

## 1.0.1

- Show me and Auto clicks reach the control a real pointer would hit: a React Native Web switch or checkbox wrapper now toggles its input instead of swallowing the click.

## 1.0.0

- First release: `TourProvider`, `useTour`, `TourPicker`, `FirstRunOffer`, `validateTours`, `findTarget`, `isForbiddenClick`.
- Guide me, Show me and Auto modes; write controls (Save, Submit, Approve, Reject, Delete, Reset, Pay, Send) are never clicked.
- Route changes through the app's `navigate`; a reload resumes the same step from sessionStorage.
- All colours, radius and font come from the `theme` prop; all text from the `labels` prop.
