// Felt sprites, drawn in code by scripts/sunpaw-felt.py into ./art/.
// Each one is an SVG file shown with <img>: the browser paints its felt
// filters once and then treats it as a picture, so moving or shaking a
// sprite stays cheap on phones. Ids are the original enemy ids, kept so
// saved runs still load.

import beru from './art/beru.svg?url';
import toad from './art/bog-wight.svg?url';
import moth from './art/lantern-moth.svg?url';
import bats from './art/cave-bats.svg?url';
import pup from './art/ash-hound.svg?url';
import turtle from './art/mire-troll.svg?url';
import hedgehog from './art/rust-sentinel.svg?url';
import skunk from './art/spore-witch.svg?url';
import badger from './art/barrow-ogre.svg?url';
import magpie from './art/mirror-wraith.svg?url';
import ratKing from './art/hollow-king.svg?url';
import raccoon from './art/raccoon.svg?url';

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
  <img className="ld-felt" src={src} alt={label} width={200} height={205} draggable={false} decoding="async" />
);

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
