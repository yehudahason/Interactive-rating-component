# Rating component tests

Run the automated checks with Node.js 24 or newer:

1. `npm install`
2. `npm test`

The tests load the real HTML, CSS and JavaScript with JSDOM. They check every rating, changing a rating, submitting with no selection, native radio controls and their accessible group and names, error announcement and focus recovery, confirmation focus and accessible description, decorative images, selected-rating text contrast, and axe-core WCAG A/AA rules for the initial, invalid, and confirmation states. A failing test describes a behavior to investigate.

JSDOM does not render a page like Chrome or emulate real keyboard navigation or a screen reader. The optional browser suite checks real Chromium keyboard behavior, responsive geometry, forced-colors mode, and rendered axe-core contrast checks.

### Optional browser tests

Install Playwright locally (kept optional so the DOM tests can be installed and run without downloading browsers):

1. `npm install --no-save playwright`
2. `npx playwright install chromium`
3. `npm run test:browser`

The browser tests open the local `index.html` file without requiring a server. They have not been executed in the restricted editing environment. Run the manual screen-reader checks below before publishing; neither automated suite is a claim of full WCAG conformance.

## Visual checks (compare with supplied Figma and JPG designs)

| Item | Desktop (1440 × 800) | Mobile (375 × 667) |
| --- | ---: | ---: |
| Both cards | 412 × 416 px | 327 × 360 px |
| Card corner radius | 30 px | 15 px |
| Rating content width | 351 px | 279 px |
| Rating buttons | 51 × 51 px | 42 × 42 px |
| Gap between rating buttons | 24 px | 16 px |
| Star background | 48 × 48 px | 40 × 40 px |
| Submit button height | 45 px | 45 px |
| Thank-you illustration | 162 × 108 px | 144 × 96 px |
| Heading | 28 px / 35 px | 24 px / 30 px |
| Paragraph | 15 px / 24 px | 14 px / 22 px |

- [ ] Both cards are centered and use the radial gradient in the Figma reference.
- [ ] Only one decorative star is present, including after selecting 5.
- [ ] The five choices remain circles, evenly spaced.
- [ ] Unselected, hover, selected and submit states match the provided design, except where accessibility requires an additional focus cue.
- [ ] At 320 px viewport width, there is no horizontal page scrolling or clipped control.
- [ ] At 200% browser zoom and a short viewport, all content is still reachable and the footer does not overlap the card.

## Keyboard (real browser)

- [ ] Reload; Tab reaches the rating control with a clearly visible focus indicator.
- [ ] Select any rating without using a mouse. Arrow keys change the selection and Space selects the focused radio.
- [ ] Tab and Shift+Tab navigate predictably; focus does not become trapped.
- [ ] Press Enter or Space on Submit without selecting a rating: no unintended rating is recorded and the validation behavior is understandable.
- [ ] Select 4 and activate Submit using the keyboard. The confirmation appears and keyboard focus is moved to it, or its appearance is announced appropriately.
- [ ] Hidden controls from the rating card cannot still receive focus after submission.
- [ ] Repeat with forced-colors/high-contrast mode, and ensure the focused and selected controls remain distinguishable.
- [ ] Test reduced-motion settings; no nonessential continuous animation should distract users.

## Screen reader (NVDA + Firefox/Chrome, VoiceOver + Safari, or Orca + Firefox)

- [ ] The question and supporting description are understandable in reading order.
- [ ] The rating choices have a group name, understandable labels, and an announced selected/not-selected state.
- [ ] Selecting another rating announces the new selection, with only one choice marked selected.
- [ ] Validation feedback is announced when submitting without selecting a rating.
- [ ] Submitting 4 announces the thank-you state and the correct rating, without requiring the user to search the page manually.
- [ ] Decorative artwork is skipped and the hidden rating card is not read after submission.
