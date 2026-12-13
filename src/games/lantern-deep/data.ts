// Static game content for Lantern Deep: suits, hands, card mods, relics,
// enemies and shrine events. Rules that use these live in engine.ts.

export type Suit = 'blade' | 'shield' | 'herb' | 'rune';
export type Mod = 'ember' | 'glass' | 'echo' | 'gilded' | 'iron' | 'thorn' | 'moon' | 'wild';

export const SUITS: { id: Suit; name: string; text: string }[] = [
  { id: 'blade', name: 'Blade', text: 'Deals damage and adds +1 multiplier.' },
  { id: 'shield', name: 'Shield', text: 'Its share of the score becomes block.' },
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
  glass: { name: 'Glass', text: 'Doubles the multiplier when it scores. 1 in 4 chance to shatter.' },
  echo: { name: 'Echo', text: 'Counts twice in the score: its rank and suit bonus are added twice.' },
  gilded: { name: 'Gilded', text: '+3 gold when it scores.' },
  iron: { name: 'Iron', text: '+5 block at the end of your turn if it is still in your hand.' },
  thorn: { name: 'Thorn', text: 'Gives the enemy 3 bleed when it scores.' },
  moon: { name: 'Moon', text: 'Draw 1 more card when it scores.' },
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
  { id: 'whetstone', name: 'Whetstone', text: '+2 multiplier on Pair, Two pair and Full house.', rarity: 'common', icon: 'stone' },
  { id: 'ember-charm', name: 'Ember Charm', text: 'Blade cards add +3 to the base when they score.', rarity: 'common', icon: 'sun' },
  { id: 'hearth-stone', name: 'Hearth Stone', text: 'Heal 3 HP at the end of each turn.', rarity: 'common', icon: 'hearth' },
  { id: 'tower-plate', name: 'Tower Plate', text: 'Start each fight with 12 block.', rarity: 'common', icon: 'shield' },
  { id: 'herb-pouch', name: 'Herb Pouch', text: 'Herb cards heal 2 more.', rarity: 'common', icon: 'leaf' },
  { id: 'lucky-coin', name: 'Lucky Coin', text: 'Gain 8 more gold after each fight.', rarity: 'common', icon: 'coin' },
  { id: 'straight-arrow', name: 'Straight Arrow', text: '+12 to the base on a Straight.', rarity: 'common', icon: 'arrow' },
  { id: 'twin-fangs', name: 'Twin Fangs', text: '+4 multiplier on Two pair.', rarity: 'common', icon: 'fang' },
  { id: 'triple-crown', name: 'Triple Crown', text: '+3 multiplier on Three of a kind and Four of a kind.', rarity: 'uncommon', icon: 'crown' },
  { id: 'rune-lens', name: 'Keen Edge', text: 'Blade cards add +2 multiplier instead of +1.', rarity: 'uncommon', icon: 'blade' },
  { id: 'old-map', name: 'Old Map', text: '+1 discard each turn.', rarity: 'uncommon', icon: 'map' },
  { id: 'colour-banner', name: 'Colour Banner', text: 'Flushes score ×1.5.', rarity: 'uncommon', icon: 'flag' },
  { id: 'glow-moss', name: 'Glow Moss', text: 'High card scores ×3.', rarity: 'uncommon', icon: 'moss' },
  { id: 'bone-dice', name: 'Bone Dice', text: 'The first hand you play each turn gets +3 multiplier.', rarity: 'uncommon', icon: 'dice' },
  { id: 'thorn-bracer', name: 'Thorn Bracer', text: 'When an enemy hit gets through your block, it takes 4 damage.', rarity: 'uncommon', icon: 'thorn' },
  { id: 'iron-will', name: 'Iron Will', text: 'Keep half your block at the start of each turn.', rarity: 'uncommon', icon: 'anvil' },
  { id: 'merchant-seal', name: 'Merchant’s Seal', text: 'Merchant prices are 25% lower.', rarity: 'uncommon', icon: 'seal' },
  { id: 'hunter-mark', name: 'Hunter’s Mark', text: 'The first hand of each fight scores ×2.', rarity: 'rare', icon: 'target' },
  { id: 'lantern-oil', name: 'Lantern Oil', text: 'Hold 9 cards instead of 8.', rarity: 'rare', icon: 'drop' },
  { id: 'war-drum', name: 'War Drum', text: '+1 hand to play each turn.', rarity: 'rare', icon: 'drum' },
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
  { id: 'bog-wight', name: 'Bog Wight', hp: 350, tier: 'easy', text: 'A drowned thing that hardens like peat.', moves: [{ atk: 26 }, { blk: 45, atk: 16 }, { atk: 39 }] },
  { id: 'lantern-moth', name: 'Lantern Moth', hp: 260, tier: 'easy', text: 'Drinks light. Dims your next hand.', moves: [{ dim: 1, atk: 13 }, { atk: 23 }, { atk: 23 }] },
  { id: 'cave-bats', name: 'Cave Bats', hp: 220, tier: 'easy', text: 'Many small bites.', moves: [{ atk: 8, hits: 3 }, { weak: 2 }, { atk: 8, hits: 4 }] },
  { id: 'ash-hound', name: 'Ash Hound', hp: 300, tier: 'easy', text: 'Grows fiercer the longer it hunts.', moves: [{ atk: 10, hits: 2 }, { str: 2, atk: 13 }, { atk: 26 }] },
  { id: 'mire-troll', name: 'Mire Troll', hp: 540, tier: 'normal', text: 'Slow, heavy, and hard to wear down.', moves: [{ atk: 36 }, { blk: 60, heal: 30 }, { atk: 52 }] },
  { id: 'rust-sentinel', name: 'Rust Sentinel', hp: 460, tier: 'normal', text: 'An old guard that still remembers its orders.', moves: [{ blk: 66 }, { atk: 31, str: 1 }, { atk: 16, hits: 2 }] },
  { id: 'spore-witch', name: 'Spore Witch', hp: 380, tier: 'normal', text: 'Her spores sap your strength.', moves: [{ weak: 2, atk: 16 }, { atk: 29 }, { heal: 42, blk: 30 }] },
  { id: 'barrow-ogre', name: 'Barrow Ogre', hp: 830, tier: 'elite', text: 'Elite. Hits hard and gets angrier.', moves: [{ atk: 40 }, { blk: 72, str: 3 }, { atk: 21, hits: 2 }] },
  { id: 'mirror-wraith', name: 'Mirror Wraith', hp: 700, tier: 'elite', text: 'Elite. Weakens, then strikes many times.', moves: [{ weak: 2, atk: 23 }, { atk: 13, hits: 3 }, { blk: 60, dim: 1 }] },
  { id: 'hollow-king', name: 'The Hollow King', hp: 1660, tier: 'boss', text: 'Boss. The crown at the bottom of the deep.', moves: [{ atk: 36, blk: 42 }, { atk: 16, hits: 3 }, { str: 3, blk: 90 }, { atk: 73 }, { weak: 2, dim: 1, atk: 21 }] },
];

export const enemyById = (id: string) => ENEMIES.find((e) => e.id === id)!;
