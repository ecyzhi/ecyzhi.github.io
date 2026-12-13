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
    slug: 'sunpaw',
    name: 'Sunpaw',
    blurb: 'A cute roguelike deckbuilder. Help a baby sun bear play poker hands down through the sewers to win back the honey.',
    tags: ['Roguelike', 'Cards'],
    live: true,
  },
];
