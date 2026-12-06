# claude-workbench

Building everyday tools for Claude.

I created this repo to hold what I use daily with Claude: plugins and skills now, more to come. It is a Claude Code plugin marketplace: each plugin lives in its own folder under `plugins/`, and `.claude-plugin/marketplace.json` lists them all.

## Plugins

| Plugin | What it does |
|---|---|
| [prompt-master](plugins/prompt-master) | Adds a **✨ Prompt Master** button above the prompt box and a `/prompt-master` command. Both rewrite your rough prompt into a clearer, better-structured one, put it back in the box for you to review, and offer Undo. |
| [session-log](plugins/session-log) | A skill. Say "session log" or run `/session-log` at the end of a session to get a standup-style log of what you did, grouped into Before Lunch / After Lunch / At Home, one outcome per bullet. |

## Install

At the prompt of a Claude Code session, type:

```
/plugin install prompt-master --marketplace anaya-upadhyay/claude-workbench
/plugin install session-log --marketplace anaya-upadhyay/claude-workbench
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

## License

[MIT](LICENSE)
