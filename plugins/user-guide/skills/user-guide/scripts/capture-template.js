// Read-only screenshot capture for a feature user guide.
//
// Copy this file next to the folder the screenshots should go in, rename it capture.js,
// fill in CONFIG and STEPS, then:
//
//   node capture.js login            opens the app; the user signs in; the session is kept in .profile
//   node capture.js <step> [<step>]  captures the named steps
//   node capture.js all              every step in order
//
// The script never types credentials and never confirms, saves, submits or deletes anything.
// A step that needs to open a dialog clicks Cancel straight after the shot and reloads.

const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

// ---------------------------------------------------------------- config
const CONFIG = {
  baseUrl: 'https://your-app.example.com',
  profileDir: path.join(__dirname, '.profile'),
  shotsDir: path.join(__dirname, 'screenshots'),
  viewport: { width: 1440, height: 900 },
  // Optional: a selector that only exists once signed in (avatar, user menu). Use it when the app keeps
  // its session in cookies only; otherwise token keys in local/session storage are detected.
  signedInSelector: '',
  // Test data shown in the screenshots. Never real customers.
  testData: {
    user: 'test.user@example.com',
    record: 'Reviewer',
  },
  loginWaitMs: 110000,
};

fs.mkdirSync(CONFIG.shotsDir, { recursive: true });

// ---------------------------------------------------------------- helpers
async function isSignedIn(page) {
  if (CONFIG.signedInSelector) {
    return (await page.locator(CONFIG.signedInSelector).count()) > 0;
  }
  return page.evaluate(() => {
    const keys = [...Object.keys(localStorage), ...Object.keys(sessionStorage)].map((key) => key.toLowerCase());
    return keys.some((key) => key.includes('idtoken') || key.includes('accesstoken') || key.includes('access_token')
      || key.includes('auth0') || key.includes('okta-token'));
  });
}

async function settle(page) {
  await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(1200);
}

// List search boxes often react to key presses or Enter, not to a programmatic fill.
async function search(page, text, placeholder = 'Search') {
  const box = page.getByPlaceholder(placeholder).first();
  await box.click();
  await box.fill('');
  await box.pressSequentially(text, { delay: 40 });
  await box.press('Enter');
  await settle(page);
}

// A table row containing an element whose text is exactly `text`, so "Reviewer" never matches
// "Registry Reviewer". Covers plain tables and Angular Material tables.
function exactRow(page, text) {
  return page.locator('tr.mat-mdc-row, tr[mat-row], mat-row, tbody tr')
    .filter({ has: page.getByText(text, { exact: true }) })
    .first();
}

// A card (any repeated container) whose name element has exactly `text`.
function cardByExactName(scope, cardSelector, nameSelector, text) {
  return scope.locator(cardSelector)
    .filter({ has: scope.page().locator(nameSelector).getByText(text, { exact: true }) })
    .first();
}

async function hideFixedChrome(page) {
  return page.evaluate(() => {
    let count = 0;
    document.querySelectorAll('body *').forEach((element) => {
      const position = getComputedStyle(element).position;
      if ((position === 'fixed' || position === 'sticky') && element.offsetHeight < 200
          && !element.closest('mat-dialog-container, .cdk-overlay-container, [role="dialog"]')) {
        element.setAttribute('data-guide-hidden', element.style.visibility || '');
        element.style.visibility = 'hidden';
        count += 1;
      }
    });
    return count;
  });
}

async function restoreFixedChrome(page) {
  await page.evaluate(() => document.querySelectorAll('[data-guide-hidden]').forEach((element) => {
    element.style.visibility = element.getAttribute('data-guide-hidden');
    element.removeAttribute('data-guide-hidden');
  }));
}

// Full viewport shot, or an element shot with the fixed header and footer hidden for the moment of the
// shot (a visual change in this browser only).
async function shot(page, name, locator) {
  const file = path.join(CONFIG.shotsDir, `${name}.png`);
  if (locator) {
    await locator.scrollIntoViewIfNeeded();
    await hideFixedChrome(page);
    try {
      await locator.screenshot({ path: file });
    } finally {
      await restoreFixedChrome(page);
    }
  } else {
    await page.screenshot({ path: file });
  }
  console.log(`saved ${file}`);
}

// The top `height` pixels of an element, for panels that run to hundreds of rows.
async function shotTop(page, name, locator, height) {
  await locator.scrollIntoViewIfNeeded();
  await hideFixedChrome(page);
  try {
    const box = await locator.boundingBox();
    const scrollY = await page.evaluate(() => window.scrollY);
    const file = path.join(CONFIG.shotsDir, `${name}.png`);
    await page.screenshot({
      path: file,
      fullPage: true,
      clip: { x: box.x, y: box.y + scrollY, width: box.width, height: Math.min(height, box.height) },
    });
    console.log(`saved ${file}`);
  } finally {
    await restoreFixedChrome(page);
  }
}

// Opens a dialog with `openDialog`, shoots it, cancels it and reloads, so nothing is kept.
// Only use it for a click the user agreed to.
async function shotDialogThenCancel(page, name, openDialog, cancelName = /^Cancel$/i) {
  await openDialog();
  const dialog = page.locator('mat-dialog-container, [role="dialog"]').first();
  await dialog.waitFor({ state: 'visible', timeout: 10000 });
  await page.waitForTimeout(800);
  await shot(page, name, dialog);
  await dialog.getByRole('button', { name: cancelName }).click();
  await dialog.waitFor({ state: 'hidden', timeout: 10000 });
  await page.reload();
  await settle(page);
}

// ---------------------------------------------------------------- steps
// One entry per planned screenshot. Name them in shot-list order: 01-..., 02-...
const STEPS = {
  async '01-example-list'(page) {
    await page.goto(`${CONFIG.baseUrl}/some/list`);
    await settle(page);
    await shot(page, '01-example-list');
  },

  async '02-example-record'(page) {
    await page.goto(`${CONFIG.baseUrl}/some/list`);
    await settle(page);
    await search(page, CONFIG.testData.record);
    await exactRow(page, CONFIG.testData.record).locator('a[href]').first().click();
    await settle(page);
    await shot(page, '02-example-record');
  },

  // Example verification step: reload and read back the state a dialog step touched.
  async 'verify-nothing-saved'(page) {
    await page.goto(`${CONFIG.baseUrl}/some/record`);
    await settle(page);
    const counter = await page.getByText(/of \d+ assigned/).first().innerText().catch(() => '(not found)');
    console.log(`after capture: "${counter}"`);
  },
};

// ---------------------------------------------------------------- runner
(async () => {
  const args = process.argv.slice(2);
  if (!args.length) {
    console.log(`usage: node capture.js login | all | ${Object.keys(STEPS).join(' | ')}`);
    return;
  }

  const context = await chromium.launchPersistentContext(CONFIG.profileDir, {
    headless: false,
    viewport: CONFIG.viewport,
  });
  const page = context.pages()[0] || (await context.newPage());

  try {
    await page.goto(CONFIG.baseUrl);

    if (args[0] === 'login') {
      console.log(`Sign in in the browser window. Waiting up to ${Math.round(CONFIG.loginWaitMs / 1000)} seconds...`);
      const deadline = Date.now() + CONFIG.loginWaitMs;
      while (Date.now() < deadline) {
        if (page.url().startsWith(CONFIG.baseUrl) && (await isSignedIn(page).catch(() => false))) {
          console.log('Signed in. Session saved.');
          return;
        }
        await page.waitForTimeout(2000);
      }
      console.log('Not signed in yet. Run "node capture.js login" again.');
      return;
    }

    await settle(page);
    if (!(await isSignedIn(page).catch(() => false))) {
      console.log('Session expired. Run "node capture.js login" first.');
      return;
    }

    const names = args[0] === 'all' ? Object.keys(STEPS) : args;
    for (const name of names) {
      if (!STEPS[name]) {
        console.log(`unknown step ${name}`);
        continue;
      }
      try {
        await STEPS[name](page);
      } catch (error) {
        console.log(`FAILED ${name}: ${error.message.split('\n')[0]}`);
        await page.screenshot({ path: path.join(CONFIG.shotsDir, `${name}.FAILED.png`) }).catch(() => {});
      }
    }
  } finally {
    await context.close();
  }
})();
