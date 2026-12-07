# claude-workbench

Building everyday tools for Claude.

I created this repo to hold what I use daily with Claude: plugins and skills now, more to come. It is a Claude Code plugin marketplace: each plugin lives in its own folder under `plugins/`, and `.claude-plugin/marketplace.json` lists them all.

## Plugins

| Plugin | What it does |
|---|---|
| [prompt-master](plugins/prompt-master) | Adds a **✨ Prompt Master** button above the prompt box and a `/prompt-master` command. Both rewrite your rough prompt into a clearer, better-structured one, put it back in the box for you to review, and offer Undo. |
| [session-log](plugins/session-log) | A skill. Say "session log" or run `/session-log` at the end of a session to get a standup-style log of what you did, grouped into Before Lunch / After Lunch / At Home, one outcome per bullet. |
| [user-guide](plugins/user-guide) | A skill. Ask for a user guide, manual or walkthrough of a web-app feature and get a Word document with screenshots, step-by-step sections, QA test cases and a support troubleshooting table. |
| [deploy-branch](plugins/deploy-branch) | A skill. Run `/deploy-branch <target> [ticket]` to carry one ticket's commits to an environment branch: a fresh `<ticket>-for-<target>` branch, cherry-picks, builds, a push after your OK, and a drafted PR. |

## Install

At the prompt of a Claude Code session, type:

```
/plugin install prompt-master --marketplace anaya-upadhyay/claude-workbench
/plugin install session-log --marketplace anaya-upadhyay/claude-workbench
/plugin install user-guide --marketplace anaya-upadhyay/claude-workbench
/plugin install deploy-branch --marketplace anaya-upadhyay/claude-workbench
```

Answer `y` to add the marketplace, then pick a scope.

## Using prompt-master

- **Button:** type a rough prompt, click **✨ Prompt Master**. The rewritten prompt replaces your draft. Click **Undo** to get the original back; it disappears once you send.
- **Command:** `/prompt-master <rough prompt>` rewrites the text after the command and puts the result in your box.
- If the app does not let the plugin write into the box, the rewrite is copied to your clipboard and a toast tells you to paste it.
- Each rewrite is one Sonnet call at low effort and counts toward your session cost. Change the model or the rewrite rules at the top of `plugins/prompt-master/hooks/register.tsx` (`MODEL`, `SYSTEM`).

## Using session-log

- **Run it:** at the end of a working session, say "session log", "daily log" or "what did we do today", or type `/session-log`.
- **What you get:** a standup log in Google Chat markdown. The date first, then *Before Lunch*, *After Lunch* and *At Home*, showing only the parts of the day the session covered.
- **Bullets:** a flat list, one outcome per bullet, past tense, each starting with its ticket number (or a short topic word when there is no ticket). At most 3 bullets per ticket, 8 to 12 in all.
- **Times:** work is placed by commit timestamps, never guessed. Things Claude cannot see, such as meetings or chats, get a `<!-- fill: ... -->` placeholder for you to complete.
- **Stays in chat:** nothing is saved, committed or pushed. Paste an earlier log first and it matches that log's formatting.

```
**Date: 2026-12-06**

*Before Lunch*
- #13169 Traced duplicate status writes → retry handler fires twice.
- #13169 Fixed save button state → build clean, pushed.

*After Lunch*
- #13388 Deployed to develop and qa → cherry-pick conflicts resolved.
```

## Using user-guide

- **Run it:** ask in your own words, naming the feature, where its code lives, the environment to capture from and a test user. For example: *"Create a user guide with screenshots for the invoice approval screen. Code is in `src/app/modules/invoices`, capture from https://uat.example.com, test user is qa.approver@example.com."*
- **How it works:** it agrees the scope with you, reads the feature's code for the real workflow and exact on-screen labels, shows you the planned screenshots, captures them, builds the .docx and checks the rendered pages before handing over.
- **What you get:** one Word guide for business stakeholders, administrators, QA, support and developers: title page, contents, numbered steps with captioned figures, QA test cases, a support troubleshooting table and a "Things to be aware of" section for gaps found in the code.
- **Read-only capture:** a visible browser opens and you sign in yourself. The script never types credentials and never saves, submits, confirms or deletes anything; a dialog it opens is cancelled straight after the shot.
- **Needs:** Node 18+, Playwright with Chromium, the `docx` npm package, Python 3 with `pymupdf`, and Microsoft Word (Windows) or LibreOffice. Details in [plugins/user-guide/README.md](plugins/user-guide/README.md).
- **Privacy:** screenshots show whatever is on screen, so use test users and test records. Delete the `.profile` folder next to the capture script when done; it holds your signed-in session.

## Using deploy-branch

- **Run it:** `/deploy-branch <target> [ticket]`, for example `/deploy-branch qa 1234`, or say "deploy 1234 to qa". Without a ticket, it reads the number from your current branch name.
- **Why:** long-lived feature branches drift far from the environment branches, so merging one would release everything on it. This takes a fresh branch from the environment and cherry-picks only the ticket's commits.
- **What it does:** stashes local-only files, lists the ticket's commits for your OK, creates `<ticket>-for-<target>` from `origin/<target>` and pushes it unchanged, then cherry-picks with `-x`, keeping the target's code where they conflict.
- **Builds:** the backend projects the commits touch must build with 0 errors, and warnings are compared with the target. The frontend build is tried too; a dependency problem is reported but doesn't stop the run.
- **Ends with:** a summary, a push after your OK, and a PR title and description ready to copy. It never pushes to the environment branch, never force-pushes and never opens the PR.
- **Settings:** environment branches, how tickets appear in commit subjects, local-only files and build commands have defaults in the skill. Override them per repository in `.claude/deploy-branch.md`.

## License

[MIT](LICENSE)
