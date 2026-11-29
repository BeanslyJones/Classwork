# Elephant-Goldfish Model (EGM) — project install

Source: google/elephant-goldfish-model v0.1.1 (Apache-2.0), full plugin, unmodified skills/agents/resources/docs (docs/site, assets, designs trimmed).

- Skills: `skills/egm-review`, `skills/egm-review-loop` (invoke as `/egm-review`, `/egm-review-loop`; model auto-invocation is disabled by the skill).
- Goldfish agents: `agents/*.md` (egm-zoom-out, egm-comprehension, egm-design, egm-structural, egm-style, egm-codebase-details, egm-implementation-readiness, egm-inventive-catalyst, egm-synthesizer, egm-bootstrap-orchestrator).
- `${CLAUDE_PLUGIN_ROOT}` in the skills means this `.claude/` directory.


Skills: egm-bootstrap, egm-brainstorm, egm-draft, egm-drift-report, egm-lite, egm-resolve, egm-review, egm-review-loop.
Upstream Claude Code plugin install (needs network): `claude plugin marketplace add google/elephant-goldfish-model` then `claude plugin install egm@egm`.

Note: `agents/*.md` are thin Claude Code adapters; the canonical personas live in `egm-plugin/agents/` (adapters point there, relative to the repo root).
