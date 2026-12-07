# deploy-branch

A Claude Code skill that carries one ticket's commits to an environment branch, without merging the whole feature branch.

## Use

```
/deploy-branch <target> [ticket]
```

`target` is the environment branch, such as `qa`, `uat` or `staging`. If you leave out `ticket`, it is read from the current branch name (`feature/1234-bulk-export` gives `1234`).

## What it does

1. Stashes local-only files by name, and stops if anything else is modified.
2. Lists the ticket's commits that aren't on the target yet, and waits for your OK.
3. Creates `<ticket>-for-<target>` from `origin/<target>` and pushes it unchanged.
4. Cherry-picks with `-x`, keeping the target's code where they conflict. When subjects start with `#`, it sets `core.commentChar ";"` while it runs so they survive a conflict.
5. Builds the backend projects the commits touch: 0 errors, and warnings compared with the target.
6. Tries the frontend build; a dependency problem is reported but doesn't stop the run.
7. Shows a summary and pushes after your OK. It never pushes to the environment branch, never force-pushes and never opens the PR.
8. Drafts the PR title and description.

## Settings

Defaults are in the Settings table at the top of `skills/deploy-branch/SKILL.md`: environment branches, how tickets appear in commit subjects, local-only files, build commands and commands never to run. To set them per repository, add `.claude/deploy-branch.md` to that repository; the skill reads it first, and offers to create it the first time a default doesn't fit.
