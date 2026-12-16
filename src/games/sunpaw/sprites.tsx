// Felt sprites, illustrated and keyed to WebP under ./art/sprites/.
// Each one is shown with <img>: the browser decodes the picture once and
// can then move or shake it cheaply on phones. Ids are the original enemy
// ids, kept so saved runs still load.

import beru from './art/sprites/beru.webp?url';
import toad from './art/sprites/bog-wight.webp?url';
import moth from './art/sprites/lantern-moth.webp?url';
import bats from './art/sprites/cave-bats.webp?url';
import pup from './art/sprites/ash-hound.webp?url';
import turtle from './art/sprites/mire-troll.webp?url';
import hedgehog from './art/sprites/rust-sentinel.webp?url';
import skunk from './art/sprites/spore-witch.webp?url';
import badger from './art/sprites/barrow-ogre.webp?url';
import magpie from './art/sprites/mirror-wraith.webp?url';
import ratKing from './art/sprites/hollow-king.webp?url';
import raccoon from './art/sprites/raccoon.webp?url';

const ART: Record<string, string> = {
  'bog-wight': toad,
  'lantern-moth': moth,
  'cave-bats': bats,
  'ash-hound': pup,
  'mire-troll': turtle,
  'rust-sentinel': hedgehog,
  'spore-witch': skunk,
  'barrow-ogre': badger,
  'mirror-wraith': magpie,
  'hollow-king': ratKing,
};

const Sprite = ({ src, label }: { src: string; label: string }) => (
  <img className="ld-felt" src={src} alt={label} width={384} height={384} draggable={false} decoding="async" />
);

/** Beru's art, also used as the "you are here" marker on the sewer map. */
export const beruArt = beru;

export function PlayerSprite() {
  return <Sprite src={beru} label="Beru the sun bear" />;
}

export function PeddlerSprite() {
  return <Sprite src={raccoon} label="The raccoon peddler" />;
}

export function EnemySprite({ id, name }: { id: string; name: string }) {
  const src = ART[id];
  return src ? <Sprite src={src} label={name} /> : null;
}
