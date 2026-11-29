# Elephant-Goldfish Model (EGM) — project install

Source: `docs/egm-notes/current-review/protocol/` from the 2026-11-29 handoff (Apache-2.0 skills/agents, unmodified).

- Skills: `skills/egm-review`, `skills/egm-review-loop` (invoke as `/egm-review`, `/egm-review-loop`; model auto-invocation is disabled by the skill).
- Goldfish agents: `agents/*.md` (egm-zoom-out, egm-comprehension, egm-design, egm-structural, egm-style, egm-codebase-details, egm-implementation-readiness, egm-inventive-catalyst, egm-synthesizer, egm-bootstrap-orchestrator).
- `${CLAUDE_PLUGIN_ROOT}` in the skills means this `.claude/` directory.

Not in the supplied package (referenced but absent): `docs/claude.md`, `docs/harnesses.md`, `skills/egm-resolve`.
Without them the skills fall back to their inline rules; the Elephant must still delegate to real subagents —
a review in the same context is not a Goldfish review.
