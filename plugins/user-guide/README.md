# user-guide

A Claude Code plugin that writes a screenshot-illustrated user guide (.docx) for one feature of a web
application. One document serves business stakeholders, administrators, QA engineers, support staff
and developers.

## What it does

1. **Agrees the scope** with you: the feature, its code, the environment to capture from, test data.
2. **Reads the code** to get the real workflow, every on-screen label, permissions, when changes take
   effect, and gaps worth flagging.
3. **Plans the screenshots** and shows you the list first.
4. **Captures them read-only** with Playwright. You sign in yourself in a visible browser; the script
   never types credentials and never saves, submits, confirms or deletes anything.
5. **Builds the guide** from a JSON spec with a bundled builder: title page, contents, numbered steps,
   figures with captions, notes, QA test cases and a support troubleshooting table.
6. **Checks the rendered pages** and hands over, with clean-up notes.

## Use it

Ask Claude for a guide in your own words, for example:

> Create a user guide with screenshots for the invoice approval screen. Code is in
> `src/app/modules/invoices`, capture from https://uat.example.com, test user is qa.approver@example.com.

## Requirements

| Tool | Used for |
|---|---|
| Node 18+ | capture script and document builder |
| Playwright + Chromium (`npm i -D playwright && npx playwright install chromium`) | screenshots |
| `docx` npm package (installed in a scratch folder) | building the .docx |
| Python 3 + `pymupdf` (`pip install pymupdf`) | contact sheets for the layout check |
| Microsoft Word (Windows) or LibreOffice | rendering to PDF for the layout check |

## Layout

```
user-guide/
├── .claude-plugin/plugin.json
├── README.md
└── skills/user-guide/
    ├── SKILL.md                      the workflow
    ├── references/
    │   ├── capture-playbook.md       safety rules and Playwright traps
    │   └── writing-guide.md          structure, voice, QA and support tables
    ├── scripts/
    │   ├── capture-template.js       read-only capture script to copy and fill in
    │   ├── build-guide.js            JSON spec → .docx
    │   └── render-check.py           .docx → PDF + contact sheets, optional contents refresh
    └── assets/
        └── guide-spec.example.json   spec format with every block type
```

## Privacy

Screenshots show whatever is on screen. Use test users and test records. The capture script keeps the
signed-in browser session in a local `.profile` folder next to it; delete that folder when you are done
and never commit it.
