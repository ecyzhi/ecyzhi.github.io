// Static game content for the game: suits, hands, card mods, relics,
// enemies and shrine events. Rules that use these live in engine.ts.

export type Suit = 'blade' | 'shield' | 'herb' | 'rune';
export type Mod = 'ember' | 'glass' | 'echo' | 'gilded' | 'iron' | 'thorn' | 'moon' | 'wild';

export const SUITS: { id: Suit; name: string; text: string }[] = [
  { id: 'blade', name: 'Blade', text: 'Deals damage and adds +1 multiplier.' },
  { id: 'shield', name: 'Shield', text: 'Half of its share of the score becomes block.' },
  { id: 'herb', name: 'Herb', text: 'Deals damage and heals 2 HP.' },
  { id: 'rune', name: 'Rune', text: 'A spell: its share of the damage ignores enemy block.' },
];

export type HandName =
  | 'Straight flush'
  | 'Four of a kind'
  | 'Full house'
  | 'Flush'
  | 'Straight'
  | 'Three of a kind'
  | 'Two pair'
  | 'Pair'
  | 'High card';

/** Best first. [name, base, multiplier] */
export const HANDS: [HandName, number, number][] = [
  ['Straight flush', 24, 6],
  ['Four of a kind', 18, 5],
  ['Full house', 14, 4],
  ['Flush', 12, 3],
  ['Straight', 12, 3],
  ['Three of a kind', 9, 3],
  ['Two pair', 7, 2],
  ['Pair', 4, 2],
  ['High card', 2, 1],
];

export const MODS: Record<Mod, { name: string; text: string }> = {
  ember: { name: 'Ember', text: '+6 to the score base when it scores.' },
  glass: { name: 'Bubble', text: 'Doubles the multiplier when it scores. 1 in 4 chance to pop.' },
  echo: { name: 'Echo', text: 'Counts twice in the score: its rank and suit bonus are added twice.' },
  gilded: { name: 'Gilded', text: '+3 gold when it scores.' },
  iron: { name: 'Iron', text: '+5 block at the end of your turn if it is still in your hand.' },
  thorn: { name: 'Thorn', text: 'Gives the enemy 3 bleed when it scores.' },
  moon: { name: 'Moon', text: 'Draw 1 more card when it scores. You can hold at most 10 cards; extra draws are lost.' },
  wild: { name: 'Wild', text: 'Counts as every suit for a flush.' },
};

export type Rarity = 'common' | 'uncommon' | 'rare';
export interface RelicDef {
  id: string;
  name: string;
  text: string;
  rarity: Rarity;
  icon: string;
}

export const RELICS: RelicDef[] = [
  { id: 'whetstone', name: 'Scratching Post', text: '+2 multiplier on Pair, Two pair and Full house.', rarity: 'common', icon: 'stone' },
  { id: 'ember-charm', name: 'Sunny Sill', text: 'Blade cards add +3 to the base when they score.', rarity: 'common', icon: 'sun' },
  { id: 'hearth-stone', name: 'Warm Blanket', text: 'Heal 3 HP at the end of each turn.', rarity: 'common', icon: 'hearth' },
  { id: 'tower-plate', name: 'Pillow Fort', text: 'Start each fight with 12 block.', rarity: 'common', icon: 'shield' },
  { id: 'herb-pouch', name: 'Herb Pouch', text: 'Herb cards heal 2 more.', rarity: 'common', icon: 'leaf' },
  { id: 'lucky-coin', name: 'Lucky Bell', text: 'Gain 8 more gold after each fight.', rarity: 'common', icon: 'coin' },
  { id: 'straight-arrow', name: 'Shooting Star', text: '+12 to the base on a Straight.', rarity: 'common', icon: 'arrow' },
  { id: 'twin-fangs', name: 'Twin Mice', text: '+4 multiplier on Two pair.', rarity: 'common', icon: 'fang' },
  { id: 'triple-crown', name: 'Yarn Crown', text: '+3 multiplier on Three of a kind and Four of a kind.', rarity: 'uncommon', icon: 'crown' },
  { id: 'rune-lens', name: 'Sharp Claws', text: 'Blade cards add +2 multiplier instead of +1.', rarity: 'uncommon', icon: 'blade' },
  { id: 'old-map', name: 'Mouse Map', text: '+1 discard each turn.', rarity: 'uncommon', icon: 'map' },
  { id: 'colour-banner', name: 'Rainbow Ribbon', text: 'Flushes score ×1.5.', rarity: 'uncommon', icon: 'flag' },
  { id: 'glow-moss', name: 'Firefly Jar', text: 'High card scores ×3.', rarity: 'uncommon', icon: 'moss' },
  { id: 'bone-dice', name: 'Morning Stretch', text: 'The first hand you play each turn gets +3 multiplier.', rarity: 'uncommon', icon: 'dice' },
  { id: 'thorn-bracer', name: 'Spiky Collar', text: 'When an enemy hit gets through your block, it takes 4 damage.', rarity: 'uncommon', icon: 'thorn' },
  { id: 'iron-will', name: 'Hibernate', text: 'Keep half your block at the start of each turn.', rarity: 'uncommon', icon: 'anvil' },
  { id: 'merchant-seal', name: 'Peddler’s Coupon', text: 'Peddler prices are 25% lower.', rarity: 'uncommon', icon: 'seal' },
  { id: 'hunter-mark', name: 'Pounce', text: 'The first hand of each fight scores ×2.', rarity: 'rare', icon: 'target' },
  { id: 'lantern-oil', name: 'Big Paws', text: 'Hold 9 cards instead of 8.', rarity: 'rare', icon: 'drop' },
  { id: 'war-drum', name: 'Zoomies', text: '+1 hand to play each turn.', rarity: 'rare', icon: 'drum' },
];

export const relicById = (id: string) => RELICS.find((r) => r.id === id)!;

/** One enemy move. Every field is optional; a move can do several things. */
export interface Intent {
  atk?: number;
  hits?: number;
  blk?: number;
  str?: number;
  weak?: number;
  dim?: number;
  heal?: number;
  /** Extra damage that ignores your block. */
  pierce?: number;
  /** Removes all your block before it attacks. */
  shred?: number;
  /** Your Shields give 25% less block for this many turns. */
  frail?: number;
}

export type EnemyTier = 'easy' | 'normal' | 'elite' | 'boss';
export interface EnemyDef {
  id: string;
  name: string;
  hp: number;
  tier: EnemyTier;
  text: string;
  moves: Intent[];
}

export const ENEMIES: EnemyDef[] = [
  { id: 'bog-wight', name: 'Grumpy Toad', hp: 350, tier: 'easy', text: 'Puffs up big and hard to hurt.', moves: [{ atk: 26 }, { blk: 45, atk: 16 }, { atk: 39 }] },
  { id: 'lantern-moth', name: 'Dusty Moth', hp: 260, tier: 'easy', text: 'Flutters dust in your eyes. Dims your next hand.', moves: [{ dim: 1, atk: 13 }, { atk: 23 }, { atk: 23 }] },
  { id: 'cave-bats', name: 'Bat Trio', hp: 220, tier: 'easy', text: 'Three tiny bats, many tiny nibbles.', moves: [{ atk: 8, hits: 3 }, { weak: 2 }, { atk: 8, hits: 4 }] },
  { id: 'ash-hound', name: 'Yappy Pup', hp: 300, tier: 'easy', text: 'Gets more excited the longer it barks.', moves: [{ atk: 10, hits: 2 }, { str: 2, atk: 13 }, { shred: 1, atk: 20 }] },
  { id: 'mire-troll', name: 'Snapping Turtle', hp: 540, tier: 'normal', text: 'Slow, heavy, and hides in its shell.', moves: [{ atk: 36 }, { blk: 60, heal: 30 }, { atk: 30, pierce: 10 }] },
  { id: 'rust-sentinel', name: 'Hedgehog Guard', hp: 460, tier: 'normal', text: 'Curls into a spiky ball and will not let you pass.', moves: [{ blk: 66 }, { atk: 31, str: 1 }, { atk: 12, hits: 2, pierce: 8 }] },
  { id: 'spore-witch', name: 'Sneezy Skunk', hp: 380, tier: 'normal', text: 'One whiff and your paws feel weak.', moves: [{ weak: 2, atk: 16 }, { frail: 2, atk: 24 }, { heal: 42, blk: 30 }] },
  { id: 'barrow-ogre', name: 'Big Badger', hp: 830, tier: 'elite', text: 'Elite. Hits hard and gets grumpier.', moves: [{ atk: 36 }, { blk: 72, str: 2 }, { shred: 1, atk: 15, hits: 2 }] },
  { id: 'mirror-wraith', name: 'Magpie Thief', hp: 700, tier: 'elite', text: 'Elite. Dazzles you, then pecks many times.', moves: [{ weak: 2, atk: 23 }, { atk: 10, hits: 3, pierce: 10 }, { blk: 60, dim: 1 }] },
  { id: 'hollow-king', name: 'The Rat King', hp: 1660, tier: 'boss', text: 'Boss. He stole the town’s honey and hid it at the bottom of the sewers.', moves: [{ atk: 36, blk: 42 }, { atk: 16, hits: 3, frail: 1 }, { str: 1, blk: 90 }, { shred: 1, atk: 32 }, { weak: 2, dim: 1, atk: 14, pierce: 10 }] },
];

export const enemyById = (id: string) => ENEMIES.find((e) => e.id === id)!;
