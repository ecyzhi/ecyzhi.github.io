import type { ReactElement } from 'react';

// Hand-drawn SVG sprites. These are art drawn on top of the game's own dark
// stage, so they keep fixed colours in both site themes.

const Shadow = ({ w = 52 }: { w?: number }) => <ellipse cx="80" cy="162" rx={w} ry="7" fill="#000" opacity=".25" />;

export function PlayerSprite() {
  return (
    <svg viewBox="0 0 160 170" role="img" aria-label="The lantern bearer">
      <Shadow />
      <path d="M50 160 L58 78 Q80 40 102 78 L110 160 Z" fill="#3b3f4a" />
      <path d="M58 78 Q80 30 102 78 Q96 62 80 60 Q64 62 58 78Z" fill="#2a2d35" />
      <ellipse cx="80" cy="78" rx="15" ry="17" fill="#15171c" />
      <circle cx="74" cy="78" r="2.4" fill="#ffe14d" />
      <circle cx="86" cy="78" r="2.4" fill="#ffe14d" />
      <path d="M58 110 Q70 120 82 112 L84 160 L76 160Z" fill="#4a4f5c" />
      <path d="M104 100 Q120 104 126 112" stroke="#6b717c" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M126 106 v8" stroke="#8a909a" strokeWidth="2" />
      <rect x="117" y="114" width="18" height="24" rx="4" fill="#ffe14d" />
      <rect x="117" y="114" width="18" height="24" rx="4" fill="none" stroke="#7d5c00" strokeWidth="2" />
      <path d="M126 120 q-4 6 0 12 q4 -6 0 -12z" fill="#fff6c4" />
      <path d="M115 112 h22 M115 140 h22" stroke="#7d5c00" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

const eyes = (y: number, dx: number, color: string, r = 5) => (
  <>
    <ellipse cx={80 - dx} cy={y} rx={r + 2} ry={r} fill={color} />
    <ellipse cx={80 + dx} cy={y} rx={r + 2} ry={r} fill={color} />
    <circle cx={80 - dx} cy={y} r={r / 2.5} fill="#111" />
    <circle cx={80 + dx} cy={y} r={r / 2.5} fill="#111" />
  </>
);

const ART: Record<string, () => ReactElement> = {
  'bog-wight': () => (
    <>
      <Shadow w={56} />
      <path d="M30 160 Q22 120 40 90 Q44 40 80 34 Q118 40 122 90 Q140 122 130 160 Q118 148 108 160 Q96 146 84 160 Q72 146 60 160 Q46 146 30 160Z" fill="#4f6b4a" />
      <path d="M40 92 Q30 112 34 132 M122 92 Q132 112 126 130" stroke="#3a5236" strokeWidth="6" fill="none" strokeLinecap="round" />
      <path d="M52 70 Q80 54 108 70 Q100 90 80 92 Q60 90 52 70Z" fill="#2c3b29" />
      {eyes(74, 12, '#c9ff8a')}
      <path d="M66 104 q14 8 28 0" stroke="#1a2418" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M50 120 q10 -6 18 2 M92 126 q10 -8 20 0" stroke="#6f8f66" strokeWidth="3" fill="none" strokeLinecap="round" />
    </>
  ),
  'lantern-moth': () => (
    <>
      <Shadow w={36} />
      <path d="M80 92 Q40 40 18 70 Q14 100 72 104Z" fill="#8a7a9e" />
      <path d="M80 92 Q120 40 142 70 Q146 100 88 104Z" fill="#8a7a9e" />
      <path d="M76 104 Q44 110 40 136 Q60 140 78 112Z M84 104 Q116 110 120 136 Q100 140 82 112Z" fill="#6c5f80" />
      <circle cx="40" cy="74" r="7" fill="#ffe14d" opacity=".8" />
      <circle cx="120" cy="74" r="7" fill="#ffe14d" opacity=".8" />
      <ellipse cx="80" cy="104" rx="9" ry="28" fill="#3d3448" />
      <circle cx="80" cy="76" r="10" fill="#3d3448" />
      <path d="M74 68 Q66 50 58 48 M86 68 Q94 50 102 48" stroke="#3d3448" strokeWidth="2.5" fill="none" />
      <circle cx="76" cy="76" r="2.4" fill="#e0d4ff" />
      <circle cx="84" cy="76" r="2.4" fill="#e0d4ff" />
    </>
  ),
  'cave-bats': () => (
    <>
      <Shadow w={44} />
      {[
        [80, 70, 1],
        [42, 110, 0.75],
        [118, 112, 0.8],
      ].map(([x, y, s], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
          <path d="M0 0 Q-20 -22 -46 -10 Q-34 -6 -32 6 Q-22 0 -16 10 Q-8 2 0 8 Q8 2 16 10 Q22 0 32 6 Q34 -6 46 -10 Q20 -22 0 0Z" fill="#3b3346" />
          <ellipse cx="0" cy="2" rx="10" ry="12" fill="#2a2433" />
          <path d="M-7 -8 l-3 -9 l7 5z M7 -8 l3 -9 l-7 5z" fill="#2a2433" />
          <circle cx="-4" cy="0" r="2" fill="#ff7a7a" />
          <circle cx="4" cy="0" r="2" fill="#ff7a7a" />
        </g>
      ))}
    </>
  ),
  'ash-hound': () => (
    <>
      <Shadow w={58} />
      <path d="M30 150 L36 112 Q40 92 66 92 L104 94 Q118 80 128 84 L142 74 L140 96 Q146 110 130 116 L122 118 L120 150 L110 150 L108 122 L60 124 L56 150 L46 150 L44 126 Q32 128 30 150Z" fill="#59514d" />
      <path d="M36 112 Q22 100 16 82 Q30 94 40 100" fill="#59514d" />
      <path d="M48 96 l6 -10 l6 8 l6 -12 l6 12 l6 -10 l6 12" stroke="#ff9a5b" strokeWidth="3" fill="none" strokeLinejoin="round" />
      <circle cx="128" cy="94" r="3" fill="#ffb347" />
      <path d="M134 108 l10 2" stroke="#2c2725" strokeWidth="2" />
      <circle cx="60" cy="140" r="2" fill="#ff9a5b" opacity=".7" />
      <circle cx="96" cy="132" r="1.6" fill="#ff9a5b" opacity=".7" />
    </>
  ),
  'mire-troll': () => (
    <>
      <Shadow w={62} />
      <path d="M36 160 Q24 110 40 78 Q60 44 92 50 Q130 58 128 100 Q136 130 124 160Z" fill="#5d6b4f" />
      <path d="M40 92 Q16 110 20 146 L34 146 Q32 120 46 108Z M124 96 Q148 112 142 146 L128 146 Q130 122 116 110Z" fill="#4c583f" />
      {eyes(84, 14, '#ffd36b', 4)}
      <path d="M64 108 Q80 98 96 108 L92 116 L86 110 L80 118 L74 110 L68 116Z" fill="#2c3324" />
      <path d="M70 108 l2 -8 l3 8 M86 108 l3 -8 l2 8" fill="#e8e2c8" />
      <path d="M54 130 q8 -4 14 2 M96 136 q8 -6 16 0" stroke="#7a8b68" strokeWidth="3" fill="none" />
    </>
  ),
  'rust-sentinel': () => (
    <>
      <Shadow w={46} />
      <rect x="58" y="96" width="44" height="56" rx="6" fill="#7a5a43" />
      <path d="M50 100 L58 96 L58 140 L46 136Z M110 100 L102 96 L102 140 L114 136Z" fill="#6a4c38" />
      <rect x="62" y="150" width="14" height="12" fill="#5d4232" />
      <rect x="84" y="150" width="14" height="12" fill="#5d4232" />
      <path d="M60 60 Q80 40 100 60 L100 92 L60 92Z" fill="#8c6a50" />
      <rect x="64" y="70" width="32" height="6" rx="3" fill="#1a1410" />
      <rect x="70" y="71" width="20" height="4" rx="2" fill="#ff6b5b" />
      <path d="M80 40 v-8 M74 34 h12" stroke="#8c6a50" strokeWidth="4" strokeLinecap="round" />
      <path d="M118 60 L124 150" stroke="#9aa0a8" strokeWidth="4" />
      <path d="M112 64 L124 46 L130 66Z" fill="#9aa0a8" />
      <circle cx="70" cy="112" r="3" fill="#a07a5c" />
      <circle cx="92" cy="126" r="4" fill="#a07a5c" />
    </>
  ),
  'spore-witch': () => (
    <>
      <Shadow w={44} />
      <path d="M48 160 L64 92 L96 92 L112 160Z" fill="#4a3b52" />
      <path d="M34 92 Q80 72 126 92 Q80 100 34 92Z" fill="#7a4e6e" />
      <path d="M60 90 Q66 40 90 24 Q86 50 100 90Z" fill="#7a4e6e" />
      <circle cx="70" cy="56" r="5" fill="#e7b6d6" />
      <circle cx="88" cy="44" r="4" fill="#e7b6d6" />
      <circle cx="84" cy="70" r="5" fill="#e7b6d6" />
      <ellipse cx="80" cy="104" rx="12" ry="10" fill="#22192a" />
      <circle cx="76" cy="104" r="2.2" fill="#b8ff9c" />
      <circle cx="84" cy="104" r="2.2" fill="#b8ff9c" />
      <path d="M112 120 Q124 112 126 98" stroke="#5b4a3a" strokeWidth="4" fill="none" />
      {[
        [126, 88, 5],
        [138, 76, 3],
        [116, 70, 3.5],
        [32, 120, 3],
        [24, 100, 2.5],
      ].map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} fill="#b8ff9c" opacity=".6" />
      ))}
    </>
  ),
  'barrow-ogre': () => (
    <>
      <Shadow w={66} />
      <path d="M30 160 Q18 100 44 70 Q80 40 116 70 Q142 100 130 160Z" fill="#6e5b4a" />
      <path d="M44 88 Q14 104 14 150 L32 150 Q32 116 52 104Z" fill="#5c4a3c" />
      <path d="M116 88 Q146 104 146 128" stroke="#5c4a3c" strokeWidth="16" fill="none" strokeLinecap="round" />
      <path d="M140 124 L156 60" stroke="#4a3a2c" strokeWidth="8" strokeLinecap="round" />
      <ellipse cx="156" cy="56" rx="10" ry="14" fill="#4a3a2c" />
      <path d="M60 60 Q80 30 100 60 Z" fill="#6e5b4a" />
      {eyes(76, 13, '#ff6b5b', 4)}
      <path d="M62 98 Q80 88 98 98" stroke="#2a201a" strokeWidth="4" fill="none" />
      <path d="M66 96 l3 -10 l4 9 M88 95 l4 -9 l3 10" fill="#e8e2c8" />
      <path d="M48 124 h64" stroke="#3a2e24" strokeWidth="6" />
      <circle cx="80" cy="124" r="6" fill="#c9a24a" />
    </>
  ),
  'mirror-wraith': () => (
    <>
      <Shadow w={42} />
      <path d="M44 160 Q40 120 50 90 Q56 40 80 30 Q104 40 110 90 Q120 120 116 160 Q106 146 98 160 Q90 140 80 160 Q70 140 62 160 Q54 146 44 160Z" fill="#a9c1d6" opacity=".85" />
      <path d="M58 90 Q80 30 102 90" fill="#cfe0ef" opacity=".7" />
      <ellipse cx="80" cy="72" rx="16" ry="20" fill="#203040" />
      {eyes(70, 7, '#e9f6ff', 3)}
      <path d="M40 110 L20 96 M120 110 L140 96" stroke="#a9c1d6" strokeWidth="5" strokeLinecap="round" />
      <path d="M14 86 l12 6 l-8 10z M146 86 l-12 6 l8 10z" fill="#e9f6ff" />
      <path d="M66 118 L94 118 L86 140 L74 140Z" fill="#e9f6ff" opacity=".5" />
    </>
  ),
  'hollow-king': () => (
    <>
      <Shadow w={66} />
      <path d="M26 160 Q30 110 48 92 L112 92 Q130 110 134 160Z" fill="#2c2a3a" />
      <path d="M48 92 L36 160 M112 92 L124 160" stroke="#3d3a52" strokeWidth="6" />
      <path d="M58 94 L80 160 L102 94" fill="#46405e" />
      <path d="M54 60 Q80 40 106 60 L104 96 L56 96Z" fill="#d9d4c4" />
      <ellipse cx="68" cy="74" rx="7" ry="8" fill="#141218" />
      <ellipse cx="92" cy="74" rx="7" ry="8" fill="#141218" />
      <circle cx="68" cy="75" r="2.6" fill="#ffe14d" />
      <circle cx="92" cy="75" r="2.6" fill="#ffe14d" />
      <path d="M70 90 h20 M74 86 v8 M80 86 v8 M86 86 v8" stroke="#141218" strokeWidth="2" />
      <path d="M52 60 L54 34 L66 48 L80 26 L94 48 L106 34 L108 60Z" fill="#c9a24a" />
      <circle cx="80" cy="40" r="4" fill="#ff6b5b" />
      <path d="M132 160 L138 70" stroke="#8a909a" strokeWidth="4" />
      <path d="M130 70 L138 50 L146 70Z" fill="#c9a24a" />
    </>
  ),
};

export function EnemySprite({ id, name }: { id: string; name: string }) {
  const Art = ART[id];
  return (
    <svg viewBox="0 0 160 170" role="img" aria-label={name}>
      {Art ? <Art /> : null}
    </svg>
  );
}
