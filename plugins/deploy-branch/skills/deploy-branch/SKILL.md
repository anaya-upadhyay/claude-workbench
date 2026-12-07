---
name: deploy-branch
description: Prepare a deploy branch that carries one ticket's commits to an environment branch. Cuts TICKET-for-TARGET fresh off origin/TARGET, pushes it unchanged, cherry-picks only that ticket's commits, builds what they touch, pushes after OK, and drafts the PR title and description. Use when the developer runs /deploy-branch TARGET [TICKET] (for example /deploy-branch qa 1234), or says "deploy 1234 to qa/uat/staging", "prepare a deploy branch" or "cherry-pick this ticket onto staging".
---

# Deploy Branch

Run as `/deploy-branch <target> [ticket]`, for example `/deploy-branch qa 1234`.

- `target`: the environment branch to deploy to (see Settings).
- `ticket`: optional. If it's missing, read it from the current branch name (for example `feature/1234-bulk-export` gives `1234`). If no ticket can be found, ask.
- The deploy branch is always `<ticket>-for-<target>`.

Running this skill is the developer's go-ahead to create that one branch.

## Settings

Read these from `.claude/deploy-branch.md` in the repository if it exists; it overrides the defaults below. If it doesn't exist and a default doesn't fit the repo, ask once, then offer to save the answers to that file (the developer decides whether it gets committed).

| Setting | Default | Used in |
|---|---|---|
| Environment branches | `develop`, `qa`, `uat`, `staging`, `release` | Validating `target` |
| Ticket in commit subjects | `#<ticket>` at the start, as in `#1234: feat(orders): add bulk export` | Steps 2, 6, 10 |
| Local-only files to stash | none | Step 1 |
| Files never to stage | `.env*`, secrets, keys, local editor and agent folders | Hard rules |
| Backend build | one command per touched project, for example `dotnet build <project>.csproj`, `mvn -q -pl <module> compile`, `go build ./<pkg>/...` | Step 7 |
| Frontend build | none; for example `npx ng build --configuration <config>` or `npm run build --workspace <app>`, with a per-target config if the app has one | Step 8 |
| Commands never to run | none; list anything with side effects, such as a build script that uploads sourcemaps or a command that migrates a shared database | Steps 7, 8 |

## Why it works this way

Long-lived feature branches drift far from the environment branches, often thousands of commits apart in both directions. Merging a feature branch into an environment branch would release all of it, not one ticket. So the skill takes a fresh branch from the environment and cherry-picks only the ticket's commits onto it. Pushing that branch unchanged first leaves a remote record of the starting point, so the cherry-pick becomes one reviewable change on a known base.

## Steps

Keep a task list with one item per step below.

### 1. Check the working tree

- Note the current branch. That is the source branch.
- Run `git status --short`.
- Stash each modified local-only file (Settings) by name, with a label:
  `git stash push -m "local <file> before <ticket>-for-<target>" -- <path>`
- If any other tracked file is modified or staged, stop. List the files and ask what to do.
- Leave untracked files alone.

### 2. Find the commits

- `git fetch origin <target>`
- List the ticket's commits on the source branch that aren't on the target, oldest first:
  `git log --reverse --format="%h %s" origin/<target>..<source> --grep="<ticket reference>"`
- Drop any commit already on the target as a patch. Check with `git cherry origin/<target> <source>`: a line starting `-` is already there.
- Show the list (hash and subject) and wait for the developer's OK. If the list is empty, stop and say so.

### 3. Create the deploy branch

- If `<ticket>-for-<target>` already exists locally (`git branch --list`) or on the remote (`git ls-remote --heads origin <name>`), stop and ask: reuse it, or pick a new name.
- `git checkout -b <ticket>-for-<target> origin/<target>`

### 4. Push the branch unchanged

- `git push -u origin <ticket>-for-<target>`, before any cherry-pick.

### 5. Cherry-pick

- If commit subjects start with `#`, run `git config core.commentChar ";"` first. Otherwise a cherry-pick resumed with `--continue` after a conflict treats the subject line as a comment and strips it.
- `git cherry-pick -x <hash>` for each commit, oldest first.
- When it's done (or abandoned), undo the setting: `git config --unset core.commentChar`. Do this even if the run stops early.

Conflicts:
- Resolve them so that what already exists on the target is kept and still works. The target is often ahead in ways the feature branch never saw.
- Keep the target's method order and signatures; add the ticket's new code alongside it.
- Never edit a database migration that has already been released. If migrations or a schema snapshot conflict, stop and show it.
- If the right resolution isn't clear, stop, show the conflicted hunks, and ask.
- After each conflict: `git add <files>`, then `git cherry-pick --continue --no-edit`.

### 6. Check the subjects

- `git log origin/<target>..HEAD --format="%h %s"`
- Every subject must keep its original text, ticket reference included. If one lost it, amend it back to the original subject before going on.

### 7. Build the backend (must pass)

- Find the projects the commits touch: `git diff --name-only origin/<target>..HEAD`, mapped to their project folders.
- Build only those projects with the backend build command (Settings). Not the whole solution, and not test projects.
- The build must have 0 errors. If it fails, fix only lines the cherry-pick or the conflict resolution brought in, then rebuild. If the fix needs more than that, stop and report.
- Warning delta: build the same projects on `origin/<target>` in a temporary worktree (`git worktree add <temp>/base-<target> origin/<target>`), compare the warning counts, then `git worktree remove` it. Don't restore files with `git checkout <commit> -- <path>`; the cherry-pick's new untracked files would break that baseline build.
- If no backend project is touched, write "no backend changes" and move on.

### 8. Try the frontend build (report, don't block)

Skip this step if Settings name no frontend build or the commits touch no frontend files.

- Run the frontend build command for the target. Never run a command listed under "Commands never to run".
- Never run `npm install` or `npm ci`, and never change the lockfile.
- It can take several minutes, so run it in the background and wait for the completion notice. Don't poll.
- Outcomes:
  - **Passes:** say so.
  - **Fails on a dependency** (missing package, version mismatch, `Cannot find module`, peer-dependency or builder errors, or no `node_modules`): acceptable. Tell the developer which module and the first error lines, then go on.
  - **Fails in project code**: check whether the error is in a file the cherry-pick changed. If it is, treat it like a backend failure: fix only lines the cherry-pick brought in, or stop and report. If it isn't, report it as already broken on the target.
- Delete nothing in the build output folder, and stage nothing from it.

### 9. Summary, then push

Show:
- the deploy branch and its base (`origin/<target>` short hash);
- the commits picked, as new hash → original hash plus subject;
- conflicts and how each was resolved;
- backend build: errors, and warnings compared with the target;
- frontend build: the outcome from step 8;
- stashes made in step 1.

Then ask for an OK to push. On OK: `git push origin <ticket>-for-<target>`.

### 10. PR title and description

Draft these for the PR from `<ticket>-for-<target>` into `<target>`. Plain words, no filler.

- **Title:**
  - one commit: its subject exactly, for example `#1234: feat(orders): add bulk export`;
  - several commits: `<ticket reference> <type>(<scope>): <one-line summary of all of them>`.
- **Description**, in markdown:
  ```
  ## What
  <2–4 sentences: what this brings to <target> and why>

  ## Commits
  - <new hash> <subject> (cherry-picked from <original hash>)

  ## Notes for <target>
  - Conflicts: <none | file → how resolved, keeping <target>'s behaviour>
  - Migrations: <none | name, and when it applies>
  - Config: <none | keys the environment needs>
  - Backend build: <project> 0 errors, warnings <base> → <after>
  - Frontend build: <passed | dependency issue: … | not run, no frontend changes>

  ## How to verify
  - <1–3 concrete checks on <target>>
  ```
- Print both in fenced blocks so they're easy to copy.

### 11. Wrap up

- Stay on the deploy branch. Tell the developer the stash names. Don't pop the stashes and don't switch branches.

## Hard rules

- Never push to the environment branch itself, never force-push, and never open the PR; the developer raises it.
- Never stage files listed under "Files never to stage" or "Local-only files to stash", or a lockfile the commits didn't change.
- Never run a database migration against a shared environment, and never remove a released migration.
- Stop and report after 3 failed tool calls in a row.
