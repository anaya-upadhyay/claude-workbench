# Capture playbook

Lessons from real capture runs. Read before writing `capture.js`.

## Safety rules

- **The user signs in.** `node capture.js login` opens a visible browser and waits; the user types
  their own credentials. The script never fills a password, one-time code or token field, and you
  never ask for one.
- **Read-only by default.** Navigate, open tabs, expand panels, toggle filters, type into search boxes.
  Do not click Save, Submit, Confirm, Delete, Approve or anything that sends data, unless the user
  agreed to that specific click and a Cancel follows it.
- **Confirmation dialogs**: open the dialog, take the shot, click **Cancel**, wait for the dialog to
  close, then reload the page. Never click the dialog's confirm button.
- **Verify afterwards.** Add a step that reloads the page and reads back the state you touched (a
  counter, a checkbox) and prints it. Tell the user the result.
- **Hiding page chrome is visual only.** The template hides fixed headers and footers during an
  element shot and restores them straight after. It changes nothing on the server.
- **Session data**: the persistent profile folder (`.profile`) holds the signed-in session. Keep it
  out of any repository and tell the user to delete it when done.

## Sign-in detection

The template's `isSignedIn()` looks for token-like keys in `localStorage` and `sessionStorage`
(MSAL, Auth0, Okta and most SPA auth libraries store tokens there), or for `SIGNED_IN_SELECTOR` if
you set it. If the app keeps its session only in cookies, set `SIGNED_IN_SELECTOR` to something that
only appears once signed in, such as the avatar button.

A session kept in `sessionStorage` does not survive a new browser launch even with a persistent
profile, so the user must sign in again for each run. Check where the app stores it (search the
frontend for `cacheLocation` or the auth library's config) and warn the user before starting.

Apps with an idle timeout will expire the session between runs. If a run prints "Session expired",
run `login` again.

## Locator traps

- **Search boxes that ignore `fill()`.** Many list pages filter on key events or Enter. Use the
  template's `search()` helper, which clicks, clears, types key by key and presses Enter.
- **Partial text matches.** "Reviewer" also matches "Registry Reviewer" and "Peer Reviewer". Match a
  row or card by an element whose text is exactly the name (`getByText(name, { exact: true })`), as
  `exactRow()` and `cardByExactName()` do.
- **Material tables** render rows as `tr.mat-mdc-row` or `mat-row`, not just `tr`. `exactRow()` covers
  both.
- **Icon-only action buttons** often have no accessible name (tooltips are not rendered until hover).
  Prefer the link's `href` (`a[href*="/edit/"]`), or the last cell's first link or button.
- **Filters inside `has:`** must be relative locators (`page.locator(...)`), not chains that start from
  another element.
- **Wait for navigation**, not just the click: `await page.waitForURL(/\/role\/[0-9a-f-]+/)`.

## Screenshot traps

- **Fixed header and footer on element shots.** A tall element screenshot is stitched while scrolling,
  so a fixed header lands in the middle of it. The template's `shot()` hides fixed and sticky elements
  shorter than 200px during element shots.
- **Very tall panels** (hundreds of rows) make unreadable figures. Use `shotTop(page, name, locator,
  height)` to crop the top of the element.
- **Tooltips** appear in a shot if the mouse is still over the last clicked element. Harmless, but if
  it matters, `await page.mouse.move(0, 0)` before the shot.
- **Timing.** `settle()` waits for network idle (capped) plus a short pause. Angular and React apps
  often render after the network goes quiet; increase the pause rather than the network wait.

## Running

- Keep each run under about two minutes: three to six steps per run. Long runs time out in agent
  shells and hide which step is slow.
- Look at every screenshot after each run (open the PNG). Do not batch fifteen shots and review at the
  end; a wrong locator usually affects several steps.
- A failed step leaves `<step>.FAILED.png` showing where the page was. Read it first.
- Delete stale `*.FAILED.png` files before rerunning so they do not end up in the guide folder.
