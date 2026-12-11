export interface Game {
  slug: string;
  name: string;
  blurb: string;
  /** Short labels shown on the card, e.g. genre. */
  tags: string[];
  live: boolean;
}

// Newest first. Add src/pages/games/<slug>.astro and set `live` when a game ships.
export const games: Game[] = [
  {
    slug: 'lantern-deep',
    name: 'Lantern Deep',
    blurb: 'A roguelike deckbuilder. Play poker hands to fight your way down a dark dungeon.',
    tags: ['Roguelike', 'Cards'],
    live: true,
  },
];
