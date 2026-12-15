> **OLDER / BACKGROUND DOCUMENT (marked 2026-12-11).** Do not take plans or ideas from this file on its own. Start at `docs/HANDOFF_2026-12-11.md`. Where this file disagrees with `docs/DECISIONS_REGISTER.md` or the current plan docs, they win. Status of this file: see `docs/INDEX.md`.

# Design decisions
- Square 128×128 viewBox remains invariant. Artwork dimensions are independent of simulation footprints.
- Neutral base, independently tinted alpha mask and fixed category details are separate layers.
- Cyan pipe accents, amber conveyor arrows, teal walkable corridors, steel bulkheads. Rarity is independent of these category cues.
- Port data and 90-degree rotation enable proposed visual snapping. Closed gate state is not inferred from rarity or image color. No live resource transport or navigation service is implemented here.
- Related assets share visual design families; final individual production art can replace layers without changing type identifiers.
