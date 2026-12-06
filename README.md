# claude-workbench

My workbench for Claude: plugins (mods) now, more tools to come. The repository is a Claude Code plugin marketplace: each plugin lives in its own folder under `plugins/`, and `.claude-plugin/marketplace.json` lists them all.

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

## Adding a plugin

1. Put the plugin in `plugins/<name>/`, with `.claude-plugin/plugin.json` whose `name` is `<name>`.
2. Add an entry to `.claude-plugin/marketplace.json`: `{ "name": "<name>", "source": "./plugins/<name>" }`.
3. Run `claude plugin validate plugins/<name>` and add a row to the table above.

## License

[MIT](LICENSE)
