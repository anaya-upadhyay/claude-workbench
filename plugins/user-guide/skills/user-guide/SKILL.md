---
name: user-guide
description: >-
  Write a polished, screenshot-illustrated user guide (.docx) for one feature of a web application,
  for business stakeholders, administrators, QA and support staff and developers at once. Reads the
  feature's code to get the real workflow and exact on-screen labels, captures screenshots from a
  running environment with a read-only Playwright script (the user signs in themselves), then builds a
  Word document with a contents list, step-by-step sections, QA test cases and a support troubleshooting
  table. Use this whenever someone asks for a user guide, user manual, how-to guide, walkthrough,
  feature documentation, training material or a QA/support handbook for a screen, module or feature,
  or wants "documentation with screenshots" of something that runs in a browser, even if they do not
  say "user guide" or ".docx".
---

# User Guide

Produce a user guide for one feature that a business reader, an administrator, a QA engineer, support
staff and a developer can all use. The guide is built from two sources of truth: the **code** (what
the feature actually does and every label on screen) and a **running environment** (what it actually
looks like). Never write a step you have not seen in one of them.

The work runs in six phases. Finish each phase before starting the next, and stop where the user's
input is needed rather than guessing.

1. Agree the scope with the user
2. Map the workflow from the code
3. Plan the screenshots
4. Capture the screenshots (read-only)
5. Write and build the guide
6. Check the rendered document and hand it over

## Phase 1: Agree the scope

Ask for, in one message, whatever the conversation has not already given you:

| Need | Why |
|---|---|
| The feature, and where its code lives (folders, repo, branch) | Phase 2 reads it |
| The environment URL to capture from (UAT, staging, a local dev server) | Screenshots must show what users will see. Prefer a deployed test environment that already has the feature over a local build pointed at remote APIs, which tends to fail on CORS or sign-in redirects |
| A test user, and test records or roles to show | Screenshots capture whatever is on screen, so real customers' names and emails must not appear |
| Where to save the guide and the screenshots | Keep generated files out of the application repository unless the user says otherwise |
| The audiences, if different from the default five | Shapes which sections to include |

Confirm the feature is actually deployed to that environment (for example by checking that the
feature's files exist on the branch that environment is built from) before planning screenshots.

Tell the user up front that capture is **read-only**: the script never types credentials, never
confirms, saves, submits or deletes anything. Where a screen only appears after pressing a button
(a confirmation dialog, for instance), say which button you need to press, that you will press
Cancel afterwards, and get an explicit OK. A user who says "don't change anything" has not agreed
to these clicks.

## Phase 2: Map the workflow from the code

Delegate the reading to a read-only subagent when one is available, so the main conversation keeps
only the conclusions. Ask it for facts with file:line citations, and to say plainly when something
is not in the code. Ask for:

- **Navigation**: routes, menu entries, page titles, route guards.
- **Every screen in the flow**: headings, tab labels, field labels, required markers, placeholders,
  button text, column headers, empty-state text, toasts and confirmation dialog text, exactly as
  rendered. These become the bold labels in the guide.
- **What each action does on save**: which API it calls, what is sent, validation, what the user sees
  afterwards.
- **Permissions**: which permission or policy each screen and endpoint needs.
- **When changes take effect**: caches, background jobs, sign-in tokens, anything that delays a change.
- **Coexisting or legacy screens** that do something similar.
- **Gaps and surprises**: things the brief or the UI suggests but the code does not do. These feed the
  "Things to be aware of" section and are often the most valuable part of the guide.

Tell the subagent not to run builds, tests or linters; this phase only reads.

## Phase 3: Plan the screenshots

Turn the workflow into a numbered shot list and show it to the user before capturing:

| # | Page / URL | Action before the shot | What it shows | Changes data? |
|---|---|---|---|---|
| 01 | Roles list | none | list with search and Add New | no |
| 07 | User page, Roles card | tick role, press Save | confirmation dialog | opens a dialog; Cancel afterwards |

Aim for one shot per step a reader has to recognise, usually 10 to 20. Prefer an element shot of the
card or dialog that matters over a full page. For lists that run to hundreds of rows, plan a cropped
shot of the top of the element.

## Phase 4: Capture the screenshots

Read `references/capture-playbook.md` before writing the script; it lists the traps that cost the
most time. Then:

1. Copy `scripts/capture-template.js` into the screenshots folder's parent as `capture.js` and fill
   in the config block and one `STEPS` entry per planned shot. Install Playwright there if needed
   (`npm i -D playwright` then `npx playwright install chromium`).
2. Run `node capture.js login`. A visible browser opens; **the user signs in themselves**. Never type,
   paste or ask for a password, one-time code or token. The session is kept in a local profile folder
   so later runs skip sign-in until it expires.
3. Run the steps in small batches (`node capture.js 01-roles-list 02-add-new`) so each run stays well
   under two minutes, and look at every screenshot before moving on. When a step fails, the template
   saves a `<step>.FAILED.png` of where it got stuck; read it, fix the locator, rerun only that step.
4. After any step that opened a dialog or ticked something, run a verification step that reloads the
   page and confirms nothing was kept (for example, an "assigned" counter is unchanged). Report the
   result to the user.

## Phase 5: Write and build the guide

Read `references/writing-guide.md` for structure and voice. In short: plain language, short numbered
steps, the exact on-screen labels in bold, one figure per thing the reader must recognise, and no
summary boxes in front of steps or pages.

Write the content as a JSON spec (format in `assets/guide-spec.example.json`), then build the .docx
with the bundled builder rather than writing a new one:

```bash
# once, in a scratch build folder outside the repository
npm init -y && npm install docx
# build (NODE_PATH lets the bundled script find docx in the build folder)
NODE_PATH=<build-folder>/node_modules node <skill-dir>/scripts/build-guide.js guide-spec.json "<output>.docx"
```

On Windows PowerShell set `$env:NODE_PATH` first instead of the inline variable.

The builder handles the title page, contents list, numbered steps that restart per list, figures
scaled to the page, captions, notes, tables with header rows, and a page-number footer.

## Phase 6: Check and hand over

Render the document and look at the pages before telling the user it is done:

```bash
python <skill-dir>/scripts/render-check.py "<output>.docx" --update-toc
```

It converts the guide to PDF (Microsoft Word on Windows, LibreOffice elsewhere), optionally fills in
the contents list through Word so the file opens without an "update fields" prompt, and writes
contact sheets (six pages per image) next to the PDF. Read the contact sheets and fix what you see:
a list or table wrapping badly, a figure whose caption landed on the next page, a contents list that
lists itself.

When handing over, tell the user:

- where the guide and the screenshots are, and the page and figure counts;
- that nothing was changed in the environment, and how you checked;
- what the "Things to be aware of" section raises, since those are findings, not just documentation;
- that the browser profile folder holds their signed-in session, so they should delete it when done;
- how to refresh the screenshots later (rerun `capture.js`), and how to rebuild the document after
  editing the spec.

## Dependencies

Node 18+, Playwright with Chromium, the `docx` npm package, Python 3 with `pymupdf` (contact sheets),
and either Microsoft Word (Windows) or LibreOffice (`soffice`) for rendering.
