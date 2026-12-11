# Review brief template

Every review, sweep or check (an EGM stage, a code review, a doc pass) starts from this brief. Hand-picked reading lists are not allowed: they are how the master bible and the game folder's docs were missed before.

## Required reading, in this order
1. `docs/CORE_RULES.md`: the frozen rules. Never break them.
2. `docs/DECISIONS_REGISTER.md`: every owner decision, newest wins. Superseded decisions are marked.
3. `docs/INDEX.md`: every document in the repository with its status. Read every document the index marks **current** that touches the review's topic (the index's "Authority for" column says which). Source material and superseded docs only when the topic needs history.
4. The task's own target files.

## Required output
- **Docs read:** list every file you opened, in full or in part. The main session checks this against the index; a current, relevant doc that was not read is a finding against the review itself.
- **Findings:** ranked most severe first, each with file and section or line.
- **Rule and decision checks:** for each finding, the core rule number or decision id it relates to.
- **Unrecorded decisions:** anything that looks like an owner decision but is not in the register, with where you saw it.
- Write the report to a file in `docs/` as you go, so nothing is lost if the review stops partway.

## Standing limits
- Read only unless the brief says otherwise. Do not run tests, servers or scripts. Do not commit, push or delete.
- Model: Haiku for reading and listing, Sonnet for implementation, Opus for architecture and risky decisions (owner's standing orders).
