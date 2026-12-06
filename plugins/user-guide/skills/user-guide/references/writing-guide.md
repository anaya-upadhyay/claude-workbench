# Writing guide

## Who reads it

One document serves several readers. Write every section so the reader it is meant for can act on
it without reading the others.

| Reader | What they need |
|---|---|
| Business stakeholder | What the feature is for, the key ideas in plain words, when a change takes effect |
| Administrator | Exact steps to set things up, with the labels they will click |
| QA engineer | Test cases with IDs, preconditions, steps, expected results and priority |
| Support staff | What a user will report and what to check |
| Developer / technical stakeholder | Data formats, the APIs behind each screen, the permissions they need |

## Structure

Use this outline, dropping sections that do not apply and adding feature-specific ones where needed.

1. **Title page**: product, feature name, one paragraph on what the guide covers, where and when the
   screenshots were taken and with which test data, related work items.
2. **Contents** (generated).
3. **Who this guide is for**: a two-column table, reader → sections to read.
4. **The key ideas, in plain words**: one short heading per concept, two or three sentences each.
   Define every term the rest of the guide relies on.
5. **Before you start**: permissions or access needed, as a table.
6. **One section per task**, in the order a person would do them. Each has a short lead-in sentence,
   numbered steps, and figures placed right after the steps they illustrate.
7. **Checking the result and when changes take effect.**
8. **Older or alternative screens**, if any still do the same job.
9. **For technical readers**: formats, endpoints with their required permissions, how checks work.
10. **For QA: test cases** (table: ID, Preconditions, Steps, Expected result, Priority).
11. **For support: common questions** (table: What the person reports, What to check).
12. **Things to be aware of**: limitations and gaps found in Phase 2.

## Voice

- Plain, direct, second person: "Click **Save**", not "The user should click the Save button".
- Short numbered steps, one action each. Put the result of the action in the same step: "Click
  **Save**. You will see "Role Created Successfully"."
- Use the exact on-screen labels, in bold, spelled and capitalised as rendered. Quote toast and
  dialog messages in quotation marks.
- No summary boxes, "TL;DR" panels or "In this section you will learn" introductions in front of
  steps or pages. A one-sentence lead-in that says what the section is for is enough.
- Explain why when a reader could otherwise get it wrong: "Leave it empty for a permanent role".
- Avoid filler and inflated words (seamless, robust, leverage, crucial, key as an adjective,
  "it is important to note"). No em dashes; use commas or full stops.
- Notes (the indented, ruled paragraphs) are for things that change what the reader does: a trap, a
  delay, a limitation. Keep them rare so they get read.

## Figures

- One figure per screen state the reader must recognise. Put it right after the step that produces it.
- Caption every figure: "Figure N. " plus one sentence saying what to notice, not just what it is:
  "Selected only shows that the Reviewer role reaches one application, Project Review, with 16 of
  its 46 permissions."
- Refer to test data by what it is ("the test user Aisha"), so readers do not think it is a real
  customer.

## QA test cases

- IDs grouped by area with a short prefix (RP-01, UA-01, TC-01).
- Preconditions name the data or role needed.
- Expected results are observable: a message, a counter, a row appearing, access granted or refused.
- Priority: High for the main path and anything about access; Medium for filters and secondary paths;
  Low for cosmetic or edge behaviour.
- Include negative cases: the wrong role, the wrong scope, cancelling instead of confirming.
- Tell QA which test data to use and to restore it afterwards.

## Support table

Write the left column in the user's words ("I was given a role but nothing changed."). Write the right
column as a short sequence of checks, most likely cause first, pointing to the guide section that
fixes it.

## Facts only

Every step, label, message, permission and timing in the guide must come from the code or from what
the screenshots show. When the code does not say (for example what a checkbox is for), say so in
"Things to be aware of" rather than inventing an explanation.
