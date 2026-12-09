# Design decisions
- Square 128×128 viewBox remains invariant. Artwork dimensions are independent of simulation footprints.
- Neutral base, independently tinted alpha mask and fixed category details are separate layers.
- Cyan pipe accents, amber conveyor arrows, teal walkable corridors, steel bulkheads. Rarity is independent of these category cues.
- Port data and 90-degree rotation enable proposed visual snapping. Closed gate state is not inferred from rarity or image color. No live resource transport or navigation service is implemented here.
- Related assets share visual design families; final individual production art can replace layers without changing type identifiers.
