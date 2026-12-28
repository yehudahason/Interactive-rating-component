# Interactive rating component

![Frontend Mentor Interactive rating component design preview](./preview.jpg)

A responsive, accessible rating component built with vanilla HTML, CSS, and JavaScript as a solution to the [Frontend Mentor Interactive rating component challenge](https://www.frontendmentor.io/challenges/interactive-rating-component-koxpeBUmI).

## Features

- Select a rating from 1 to 5 and submit it to display a personalized thank-you card.
- Prevent submission until a rating has been selected, with accessible validation feedback.
- Responsive layouts based on the supplied desktop and mobile Figma designs.
- Distinct default, hover, selected, and keyboard focus states.
- No frontend framework or runtime dependencies.

## Accessibility

The rating form uses native radio buttons grouped in a named fieldset, rather than custom controls that require JavaScript to reproduce keyboard behavior.

- Use **Tab** and **Shift + Tab** to navigate, **arrow keys** to change the rating, and **Space** to select an option.
- Activate the Submit button with **Enter** or **Space**.
- Screen readers receive the group name, individual rating labels, and selected state.
- Invalid submissions announce an error and return focus to the rating group.
- Successful submissions move focus to the named thank-you region and expose the submitted rating.
- Decorative images are excluded from screen-reader announcements.
- Visible focus indicators and a forced-colors stylesheet support keyboard and high-contrast users.

The selected rating has a text contrast ratio of 13.72:1, above the WCAG AA minimum of 4.5:1 for normal text.

## Built with

- Semantic HTML5
- CSS custom properties, Grid, Flexbox, and media queries
- Vanilla JavaScript
- [Overpass](https://fonts.google.com/specimen/Overpass) font
- Node.js test runner, JSDOM, and axe-core
- Optional Playwright browser tests

## Getting started

Clone the repository:

```bash
git clone https://github.com/yehudahason/Interactive-rating-component.git
cd Interactive-rating-component
```

Open `index.html` in your browser to use the component. No build step or server is required.

## Testing

Install the development dependencies with Node.js 24 or newer:

```bash
npm ci
npm test
```

The automated suite covers all five ratings, validation and error recovery, accessible form semantics, focus management, color contrast, and axe-core checks for the initial, invalid, and confirmation states.

### Browser tests (optional)

To run the additional Chromium tests for keyboard navigation, Figma layout dimensions, responsive behavior, forced colors, and rendered accessibility checks:

```bash
npm install --no-save playwright
npx playwright install chromium
npm run test:browser
```

See [the testing guide](./tests/README.md) for the full visual, keyboard, and manual screen-reader checklist. Automated accessibility checks do not by themselves establish full WCAG conformance.

## Project structure

```text
├── index.html          # Accessible rating and thank-you markup
├── css/
│   └── style.css       # Responsive layout and interactive states
├── js/
│   └── script.js       # Form validation and state transitions
├── images/            # Component assets
└── tests/             # Automated tests and manual verification guide
```

## Author

Developed by **Yehuda Hason**.

- [GitHub](https://github.com/yehudahason)
- [Frontend Mentor](https://www.frontendmentor.io/profile/yehudahason)

Design challenge provided by [Frontend Mentor](https://www.frontendmentor.io/). ChatGPT was used to assist with design alignment, accessibility improvements, and regression testing.
