const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');

let chromium;
try {
  ({ chromium } = require('playwright'));
} catch (error) {
  if (error.code !== 'MODULE_NOT_FOUND') throw error;
  throw new Error('Browser tests need Playwright. Run: npm install --no-save playwright && npx playwright install chromium');
}

const url = pathToFileURL(resolve(__dirname, '../../index.html')).href;
const axeScript = require.resolve('axe-core/axe.min.js');
let browser;

before(async () => { browser = await chromium.launch(); });
after(async () => { await browser?.close(); });

async function open(t, viewport = { width: 1440, height: 800 }, media = {}) {
  const page = await browser.newPage({ viewport, ...media });
  t.after(() => page.close());
  await page.goto(url);
  await page.evaluate(() => document.fonts.ready);
  return page;
}

async function focused(page, locator) {
  assert.ok(await locator.evaluate(element => document.activeElement === element), 'Expected element to have keyboard focus');
}

async function focusOutlineVisible(locator) {
  assert.ok(await locator.evaluate(element => {
    const style = getComputedStyle(element);
    return style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) >= 2;
  }), 'Keyboard focus should have a visible outline');
}

function near(actual, expected, label, tolerance = 1) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: expected ${expected}, got ${actual}`);
}

for (const design of [
  { width: 1440, height: 800, cardWidth: 412, cardHeight: 416, circle: 51, corner: 30 },
  { width: 375, height: 667, cardWidth: 327, cardHeight: 360, circle: 42, corner: 15 },
]) {
  test(`Figma dimensions and centered layout at ${design.width}px: both card states`, async t => {
    const page = await open(t, { width: design.width, height: design.height });
    const form = page.getByRole('form', { name: 'How did we do?' });
    const radio = page.getByRole('radio', { name: '4 out of 5' });
    for (const card of [form, page.getByRole('region', { name: 'Thank you!' })]) {
      const rect = await card.boundingBox();
      assert.ok(rect, 'Card should be rendered');
      near(rect.width, design.cardWidth, 'Card width');
      near(rect.height, design.cardHeight, 'Card height');
      near(rect.x + rect.width / 2, design.width / 2, 'Horizontal center');
      near(rect.y + rect.height / 2, design.height / 2, 'Vertical center');
      near(await card.evaluate(el => parseFloat(getComputedStyle(el).borderTopLeftRadius)), design.corner, 'Corner radius');
      if (card === form) {
        for (const circle of await page.locator('.rating-number').all()) {
          const bounds = await circle.boundingBox();
          near(bounds.width, design.circle, 'Rating circle width');
          near(bounds.height, design.circle, 'Rating circle height');
        }
        await radio.check();
        await page.getByRole('button', { name: 'Submit' }).click();
      }
    }
  });
}

test('keyboard only: Tab, arrows, Space, Shift+Tab, Enter and confirmation focus', async t => {
  const page = await open(t);
  const first = page.getByRole('radio', { name: '1 out of 5' });
  const fourth = page.getByRole('radio', { name: '4 out of 5' });
  const submit = page.getByRole('button', { name: 'Submit' });
  const confirmation = page.getByRole('region', { name: 'Thank you!' });
  assert.equal(await page.getByRole('group', { name: 'Rate your experience, from 1 to 5' }).count(), 1);

  await page.keyboard.press('Tab');
  await focused(page, first);
  await focusOutlineVisible(page.locator('.rating-button:focus-visible + .rating-number'));
  await page.keyboard.press('Space');
  assert.ok(await first.isChecked());
  for (let n = 0; n < 3; n++) await page.keyboard.press('ArrowRight');
  await focused(page, fourth);
  assert.ok(await fourth.isChecked());
  assert.equal(await page.getByRole('radio', { checked: true }).count(), 1);

  await page.keyboard.press('Tab');
  await focused(page, submit);
  await focusOutlineVisible(submit);
  await page.keyboard.press('Shift+Tab');
  await focused(page, fourth);
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  assert.ok(await confirmation.isVisible());
  await focused(page, confirmation);
  assert.match(await confirmation.innerText(), /You selected 4 out of 5/);
  assert.equal(await page.getByRole('radio').count(), 0, 'Hidden radios must not remain accessible');
  await page.keyboard.press('Tab');
  await focused(page, page.getByRole('link', { name: /Yehuda Hason/ }));
});

test('keyboard validation: no default rating, error announcement and recovery', async t => {
  const page = await open(t);
  const submit = page.getByRole('button', { name: 'Submit' });
  const first = page.getByRole('radio', { name: '1 out of 5' });
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await focused(page, submit);
  await page.keyboard.press('Enter');
  await focused(page, first);
  assert.match(await page.getByRole('alert').innerText(), /Please select a rating/i);
  assert.equal(await page.getByRole('radio', { checked: true }).count(), 0);
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.getByRole('alert').textContent(), '');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Space');
  assert.ok(await page.getByRole('region', { name: 'Thank you!' }).isVisible());
});

test('320px and short viewport: controls fit, footer does not overlap either card', async t => {
  const page = await open(t, { width: 320, height: 360 });
  async function check(selector) {
    const result = await page.evaluate(selector => {
      const card = document.querySelector(selector).getBoundingClientRect();
      const footer = document.querySelector('footer').getBoundingClientRect();
      return { horizontalOverflow: document.documentElement.scrollWidth > innerWidth, overlap: footer.top < card.bottom };
    }, selector);
    assert.deepEqual(result, { horizontalOverflow: false, overlap: false });
  }
  await check('.rating-state');
  for (const circle of await page.locator('.rating-number').all()) {
    const bounds = await circle.boundingBox();
    assert.ok(bounds.width >= 24 && bounds.height >= 24, 'Each rating target is at least 24×24 CSS pixels');
    near(bounds.width, bounds.height, 'Rating stays circular');
  }
  await page.getByRole('radio', { name: '5 out of 5' }).check();
  await page.getByRole('button', { name: 'Submit' }).click();
  await check('.thank-you-state');
});

test('forced colors and reduced motion: selected and focused radio stay distinguishable', async t => {
  const page = await open(t, undefined, { forcedColors: 'active', reducedMotion: 'reduce' });
  await page.keyboard.press('Tab');
  await page.keyboard.press('Space');
  const visual = page.locator('.rating-button:checked + .rating-number');
  assert.equal(await visual.count(), 1);
  await focusOutlineVisible(visual);
  assert.ok(await visual.evaluate(element => {
    const selected = getComputedStyle(element);
    const neutral = getComputedStyle(document.querySelector('.rating-button:not(:checked) + .rating-number'));
    return selected.backgroundColor !== neutral.backgroundColor || selected.borderWidth !== neutral.borderWidth;
  }));
});

test('rendered axe-core audit, including text contrast, in all three states', async t => {
  const page = await open(t);
  await page.addScriptTag({ path: axeScript });
  async function audit(state) {
    const violations = await page.evaluate(async () => (await window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
    })).violations.map(({ id, nodes }) => ({ id, targets: nodes.map(node => node.target) })));
    assert.deepEqual(violations, [], `${state}: ${JSON.stringify(violations, null, 2)}`);
  }
  await audit('initial');
  const submit = page.getByRole('button', { name: 'Submit' });
  await submit.click();
  await audit('validation error');
  await page.getByRole('radio', { name: '3 out of 5' }).check();
  await audit('selected rating');
  await submit.click();
  await audit('confirmation');
});
