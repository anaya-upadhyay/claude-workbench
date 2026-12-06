---
name: session-log
description: Generate a daily work log of what was done in this session, bucketed by time of day (Before Lunch / After Lunch / At Home), written from the developer's perspective. Use when the user says "session log", "daily log", "log the updates", "what did we do today", "generate my work log", or invokes /session-log at the end of a working session.
---

# Session Log

Short, time-bucketed standup log of the session, written from the **developer's perspective** (what the developer running the session did), not Claude's. Not a changelog.

Every bullet passes two filters (rules are inline below, the caveman and humanizer skills are not required):
- **Caveman** for length: drop articles, filler, hedging. Fragments fine.
- **Humanizer** for readability: plain everyday words, reads like a dev talking at standup.

## Output format

Google Chat markdown. No `#` headers, no time ranges in bucket names.

```
**Date: YYYY-MM-DD**

*Before Lunch*
- #<ticket> <bullet>
- #<ticket> <bullet>

*After Lunch*
- #<ticket> <bullet>

*At Home*
- #<ticket> <bullet>
```

- Only include buckets the session covers.
- **Flat list. No nesting, no ticket headers, no sub-bullets.**
- Every bullet starts with its ticket number. No ticket: start with a short topic word.
- Keep bullets for the same ticket next to each other.
- Place work in buckets using commit timestamps from the session. Never invent times.
- Leave `<!-- fill: ... -->` for things Claude can't see: meetings, chats, work in other tools.

## Bullet rules

- **Single responsibility.** One bullet, one outcome, readable on its own without the bullets around it.
- **Outcome, not step.** An outcome is a finding, a deliverable, or a deploy. Steps leading to it (reviewing, designing, telling the team, small follow-ups) fold into that outcome's arrow or get dropped.
- One line. Aim for 6 to 12 words after the ticket number.
- **Never merge outcomes** into one long comma chain. Two outcomes means two bullets.
- **Arrows allowed** for readability: `action → result`. Max two arrows per bullet.
- No em dashes, no en dashes.
- Past tense.
- **Max 3 bullets per ticket per day, target 2.** Whole log target: 8 to 12 bullets. Over that, drop minor outcomes. Do not merge.
- Same action on several tickets (one deploy covering two tickets): one bullet, list both ticket numbers.
- No commit IDs or SHAs. Branch name only when it matters.
- Count all work on a ticket: investigation, design, fixes, deploys, abandoned attempts. A dead end gets one bullet.

Humanizer checks on every bullet:
- No shorthand like `w/`, `+`, `eval`, `w/o`. Write the word.
- No AI vocabulary: enhanced, leveraged, streamlined, robust, comprehensive, key, crucial.
- Specific over vague: name what broke, not "found some issues".
- Read it aloud. If it sounds like a status bot, rewrite.

Exclude entirely:
- Memory entries, generating this log, tool or session setup.
- Clarifying questions and review ping-pong (fold the outcome into the bullet it produced).
- File lists, warning counts, test tallies.

## Examples

Good:
- `#13169 Traced duplicate status writes → retry handler fires twice.`
- `#13169 Fixed save button state → build clean, pushed.`
- `#13388 Deployed to develop and qa → cherry-pick conflicts resolved.`
- `#13215 Tried validation in service layer → dropped, broke DPM contract.`
- `#13333 Wrote gap report in Docs wiki.`

Bad (nested):
- `User Story #13169: Status fix` with sub-bullets under it.

Bad (merged outcomes, too long):
- `Fixed the button, also updated the grid columns, reordered filters and pushed to qa after resolving conflicts.`

Bad (shorthand, robotic):
- `Reviewed w/ Claude → impl + tests done → pushed.`

## Procedure

1. Scan the conversation from session start. Collect outcomes: what shipped, what got decided, what got found, what got dropped.
2. Pull commit timestamps (app repo and memory repo) to place work in buckets. Timestamps only, never print SHAs.
3. Group by bucket. Inside a bucket, keep each ticket's bullets together.
4. Write bullets. Run caveman, then humanizer, then check every rule above.
5. Present in chat. Don't save to a file unless asked.
6. If the user pastes an earlier log as reference, match its formatting quirks over these defaults.

## Out of scope

- No commits or pushes.
- No memory entries.
- No summary or reflection paragraphs. Bullets only.
