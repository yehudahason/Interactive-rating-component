const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { JSDOM } = require('jsdom');
const axe = require('axe-core');

const root = join(__dirname, '..');
const read = (path) => readFileSync(join(root, path), 'utf8');

// Load the actual project without making network requests for the web font.
function setup(t) {
  const html = read('index.html');
  const css = read('css/style.css').replace(/^\s*@import[^\n]*;\s*$/gm, '');
  const alerts = [];
  const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true });
  const { window } = dom;
  const { document } = window;
  const style = document.createElement('style');
  style.textContent = css;
  document.head.append(style);
  window.alert = (message) => alerts.push(message);
  window.eval(read('js/script.js'));
  t.after(() => window.close());
  return {
    window, document, alerts,
    ratings: [...document.querySelectorAll('.rating-button')],
    submit: document.querySelector('.submit-button'),
    ratingCard: document.querySelector('.rating-state'),
    thanks: document.querySelector('.thank-you-state'),
  };
}

function visible(window, element) {
  for (let node = element; node; node = node.parentElement) {
    const style = window.getComputedStyle(node);
    if (node.hidden || style.display === 'none' || style.visibility === 'hidden') return false;
  }
  return true;
}

function announcedSelection(element) {
  return element.matches('input[type="radio"]:checked') ||
    element.getAttribute('aria-checked') === 'true' ||
    element.getAttribute('aria-pressed') === 'true';
}

function ratingValue(element) {
  return element.value || element.textContent.trim();
}

test('initial screen contains exactly five rating choices and hides the thank-you card', (t) => {
  const { window, ratings, ratingCard, thanks } = setup(t);
  assert.deepEqual(ratings.map(ratingValue), ['1', '2', '3', '4', '5']);
  assert.ok(visible(window, ratingCard));
  assert.ok(!visible(window, thanks));
});

test('submitting with no selection does not record an unintended rating', (t) => {
  const { window, submit, ratingCard, thanks } = setup(t);
  submit.click();
  assert.ok(visible(window, ratingCard), 'The rating card should remain available');
  assert.ok(!visible(window, thanks), 'No thank-you state before a rating is selected');
});

test('invalid submission announces the error, focuses the first radio, and recovers after selection', (t) => {
  const { document, window, ratings, submit, thanks } = setup(t);
  submit.focus();
  submit.click();
  const error = document.getElementById('rating-error');
  assert.equal(error.getAttribute('role'), 'alert');
  assert.match(error.textContent, /select a rating/i);
  assert.equal(document.activeElement, ratings[0]);
  assert.ok(ratings.every(rating => rating.getAttribute('aria-invalid') === 'true'));
  assert.ok(ratings.every(rating => rating.getAttribute('aria-describedby') === error.id));
  ratings[2].click();
  assert.equal(error.textContent, '');
  assert.ok(ratings.every(rating => !rating.hasAttribute('aria-invalid')));
  assert.ok(ratings.every(rating => !rating.hasAttribute('aria-describedby')));
  submit.click();
  assert.ok(visible(window, thanks));
});

test('rating choices are native, mutually exclusive radios with accessible labels', (t) => {
  const { ratings } = setup(t);
  assert.ok(ratings.every((radio, index) => radio.matches('input[type=radio][name=rating][required]') && radio.getAttribute('aria-label') === `${index + 1} out of 5`));
  assert.ok(ratings.every(radio => radio.labels.length > 0));
  assert.ok(ratings.every(radio => !radio.disabled && radio.tabIndex >= 0));
});

for (let rating = 1; rating <= 5; rating++) {
  test(`can submit rating ${rating} and displays the correct confirmation`, (t) => {
    const { window, ratings, submit, ratingCard, thanks } = setup(t);
    ratings[rating - 1].click();
    submit.click();
    assert.ok(!visible(window, ratingCard));
    assert.ok(visible(window, thanks));
    assert.match(thanks.textContent, new RegExp(`You selected\\s+${rating}\\s+out of 5`));
  });
}

test('changing a rating submits the latest choice', (t) => {
  const { ratings, submit, thanks } = setup(t);
  ratings[4].click();
  ratings[1].click();
  submit.click();
  assert.match(thanks.textContent, /You selected\s+2\s+out of 5/);
});

test('the selected rating is exposed to assistive technology and only one is selected', (t) => {
  const { ratings } = setup(t);
  assert.equal(ratings.filter(announcedSelection).length, 0, 'Initially no rating should be selected');
  ratings[3].click();
  assert.deepEqual(ratings.filter(announcedSelection).map(ratingValue), ['4']);
  ratings[1].click();
  assert.deepEqual(ratings.filter(announcedSelection).map(ratingValue), ['2']);
});

test('the rating control group has an accessible label', (t) => {
  const { ratings, document } = setup(t);
  const group = ratings[0].closest('fieldset, [role="radiogroup"], [role="group"]');
  assert.ok(group, 'Rating choices should belong to a named group');
  assert.ok(ratings.every(rating => group.contains(rating)), 'All five choices belong to the same group');
  const labelIds = (group.getAttribute('aria-labelledby') || '').split(/\s+/).filter(Boolean);
  assert.ok(
    group.getAttribute('aria-label')?.trim() ||
    group.querySelector('legend')?.textContent.trim() ||
    labelIds.some(id => document.getElementById(id)?.textContent.trim()),
    'The group should have a nonempty accessible name',
  );
});

test('submission focuses the named confirmation region and exposes the selected rating', (t) => {
  const { document, ratings, submit, ratingCard, thanks } = setup(t);
  ratings[2].click();
  submit.focus();
  submit.click();
  assert.ok(ratingCard.hidden, 'The old form must be removed from navigation and the accessibility tree');
  assert.ok(!thanks.hidden);
  assert.equal(document.activeElement, thanks);
  assert.equal(thanks.tabIndex, -1, 'Confirmation is programmatically focused, not an extra tab stop');
  const name = document.getElementById(thanks.getAttribute('aria-labelledby'));
  assert.match(name.textContent, /Thank you!/);
  const description = thanks.getAttribute('aria-describedby').split(/\s+/).map(id => document.getElementById(id).textContent).join(' ');
  assert.match(description, /You selected\s+3\s+out of 5/);
});

// Check the selected rating's foreground/background pair using WCAG luminance.
// A browser audit is still needed for every hover, focus and responsive state.
function colorRgb(window, value) {
  const variable = value.trim().match(/^var\((--[\w-]+)\)$/);
  if (variable) return colorRgb(window, window.getComputedStyle(window.document.documentElement).getPropertyValue(variable[1]));
  const hex = value.trim().match(/^#([\da-f]{6}|[\da-f]{3})$/i);
  if (hex) {
    const digits = hex[1].length === 3 ? [...hex[1]].map(x => x + x).join('') : hex[1];
    return [0, 2, 4].map(offset => parseInt(digits.slice(offset, offset + 2), 16));
  }
  const rgb = value.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*1)?\)$/);
  assert.ok(rgb, `Unable to parse opaque color: ${value}`);
  return rgb.slice(1).map(Number);
}

function luminance([r, g, b]) {
  const channels = [r, g, b].map(channel => {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

test('selected rating text has at least 4.5:1 contrast', (t) => {
  const { window, ratings } = setup(t);
  ratings[3].click();
  const visibleRating = ratings[3].nextElementSibling;
  assert.ok(visibleRating?.classList.contains('rating-number'));
  const style = window.getComputedStyle(visibleRating);
  const values = [luminance(colorRgb(window, style.color)), luminance(colorRgb(window, style.backgroundColor))].sort((a, b) => b - a);
  const ratio = (values[0] + 0.05) / (values[1] + 0.05);
  assert.ok(ratio >= 4.5, `Selected rating contrast is ${ratio.toFixed(2)}:1; expected at least 4.5:1`);
});

test('decorative star and thank-you artwork do not add redundant screen-reader announcements', (t) => {
  const { document } = setup(t);
  const images = [...document.querySelectorAll('img[src*="icon-star"], img[src*="illustration-thank-you"]')];
  for (const image of images) {
    assert.ok(image.getAttribute('alt') === '' || image.closest('[aria-hidden="true"]'), `Decorative image should not be announced: ${image.getAttribute('src')}`);
  }
});

for (const state of ['rating', 'validation error', 'thank-you']) {
  test(`automated accessibility audit: ${state} state`, async (t) => {
    const { window, document, ratings, submit } = setup(t);
    if (state === 'validation error') submit.click();
    if (state === 'thank-you') {
      ratings[3].click();
      submit.click();
    }
    window.eval(axe.source);
    const { violations } = await window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
      // JSDOM does not render pixels; contrast must be checked in a real browser.
      rules: { 'color-contrast': { enabled: false } },
    });
    assert.equal(violations.length, 0, JSON.stringify(violations.map(({ id, nodes }) => ({ id, targets: nodes.map(node => node.target) })), null, 2));
  });
}
