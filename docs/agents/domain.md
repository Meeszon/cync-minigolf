# Domain Docs

How the engineering skills should consume this repo's domain documentation when exploring the codebase. Single-context: one glossary, one decision log.

## Before exploring, read these

- **`GLOSSARY.md`** at the repo root: the domain words (round, hole, ball, turn, fix, coupon).
- **`docs/DECISIONS.md`**: what was decided and why, by topic, with dated entries. Read the sections that touch the area you're about to work in.
- **`docs/OPEN.md`**: open questions. Code resting on one is marked `// OPEN: <entry name>`.

This repo has no `docs/adr/`. A new or changed decision is a dated `### <title> (<date>)` entry in the right section of `docs/DECISIONS.md`, not an ADR file; `grep -n "^##" docs/DECISIONS.md` gives the outline. A new or sharpened term goes into `GLOSSARY.md`.

## Use the glossary's vocabulary

When your output names a domain concept (in an issue title, a refactor proposal, a hypothesis, a test name), use the term as defined in `GLOSSARY.md`. Don't drift to synonyms the glossary explicitly avoids.

If the concept you need isn't in the glossary yet, that's a signal: either you're inventing language the project doesn't use (reconsider) or there's a real gap (note it for `/domain-modeling`).

## Flag decision conflicts

If your output contradicts an entry in `docs/DECISIONS.md`, surface it explicitly rather than silently overriding:

> _Contradicts DECISIONS › White label (the stroke cap is a venue rule), but worth reopening because…_
