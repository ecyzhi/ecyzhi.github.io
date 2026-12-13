import type { ReactElement } from 'react';

// Hand-drawn SVG sprites in a cute, round style: big shiny eyes, blush and
// soft shapes. They are art drawn on top of the game's own stage, so they keep
// fixed colours in both site themes. Ids are the original enemy ids, kept so
// saved runs still load.

const Shadow = ({ w = 52 }: { w?: number }) => <ellipse cx="80" cy="162" rx={w} ry="7" fill="#000" opacity=".22" />;

/** A big shiny eye: dark ellipse with two white highlights. */
const Eye = ({ x, y, r = 7, c = '#1d1a24' }: { x: number; y: number; r?: number; c?: string }) => (
  <>
    <ellipse cx={x} cy={y} rx={r} ry={r * 1.15} fill={c} />
    <circle cx={x + r * 0.32} cy={y - r * 0.4} r={r * 0.36} fill="#fff" />
    <circle cx={x - r * 0.35} cy={y + r * 0.35} r={r * 0.16} fill="#fff" />
  </>
);
const Eyes = ({ y, dx, r, cx = 80, c }: { y: number; dx: number; r?: number; cx?: number; c?: string }) => (
  <>
    <Eye x={cx - dx} y={y} r={r} c={c} />
    <Eye x={cx + dx} y={y} r={r} c={c} />
  </>
);
const Blush = ({ y, dx, cx = 80, r = 6 }: { y: number; dx: number; cx?: number; r?: number }) => (
  <>
    <ellipse cx={cx - dx} cy={y} rx={r} ry={r * 0.6} fill="#ff8fa3" opacity=".55" />
    <ellipse cx={cx + dx} cy={y} rx={r} ry={r * 0.6} fill="#ff8fa3" opacity=".55" />
  </>
);
/** Grumpy brows slanting down to the middle. */
const Brows = ({ y, dx, cx = 80, c = '#1d1a24' }: { y: number; dx: number; cx?: number; c?: string }) => (
  <path d={`M${cx - dx - 8} ${y - 4} L${cx - dx + 6} ${y + 2} M${cx + dx + 8} ${y - 4} L${cx + dx - 6} ${y + 2}`} stroke={c} strokeWidth="3.2" strokeLinecap="round" />
);
const ink = '#2a2230';

export function PlayerSprite() {
  return (
    <svg viewBox="0 0 160 170" role="img" aria-label="Whiskers the cat">
      <Shadow w={46} />
      {/* tail */}
      <path d="M100 142 Q132 140 130 110 Q128 92 116 96" stroke="#e8893c" strokeWidth="11" fill="none" strokeLinecap="round" />
      <path d="M126 120 l-9 -3 M129 106 l-9 1" stroke="#c96a22" strokeWidth="3.5" strokeLinecap="round" />
      {/* body */}
      <ellipse cx="72" cy="130" rx="33" ry="29" fill="#f4a259" />
      <ellipse cx="72" cy="138" rx="18" ry="19" fill="#fff1de" />
      <ellipse cx="54" cy="157" rx="11" ry="6" fill="#f4a259" />
      <ellipse cx="90" cy="157" rx="11" ry="6" fill="#f4a259" />
      <path d="M50 157 v-3 M54 158 v-3 M86 158 v-3 M90 157 v-3" stroke="#c96a22" strokeWidth="1.6" strokeLinecap="round" />
      {/* lantern arm and lantern */}
      <path d="M94 118 Q108 112 112 104" stroke="#f4a259" strokeWidth="11" fill="none" strokeLinecap="round" />
      <circle cx="112" cy="104" r="6.5" fill="#fff1de" />
      <path d="M118 96 v10" stroke="#7d5c00" strokeWidth="2" />
      <circle cx="124" cy="124" r="20" fill="#ffe14d" opacity=".18" />
      <rect x="114" y="108" width="20" height="26" rx="6" fill="#ffe14d" />
      <rect x="114" y="108" width="20" height="26" rx="6" fill="none" stroke="#7d5c00" strokeWidth="2.2" />
      <path d="M124 115 q-4 6 0 12 q4 -6 0 -12z" fill="#fff6c4" />
      <path d="M112 107 h24 M112 135 h24" stroke="#7d5c00" strokeWidth="3" strokeLinecap="round" />
      <path d="M118 107 Q124 98 130 107" stroke="#7d5c00" strokeWidth="2" fill="none" />
      {/* head */}
      <path d="M40 64 L44 26 L66 48Z" fill="#f4a259" />
      <path d="M104 64 L100 26 L78 48Z" fill="#f4a259" />
      <path d="M46 56 L48 36 L60 49Z M98 56 L96 36 L84 49Z" fill="#ffb3c1" />
      <ellipse cx="72" cy="80" rx="38" ry="33" fill="#f4a259" />
      <path d="M62 50 l3 10 M72 48 v11 M82 50 l-3 10" stroke="#c96a22" strokeWidth="3.5" strokeLinecap="round" />
      <ellipse cx="72" cy="96" rx="17" ry="11" fill="#fff1de" />
      <Eyes cx={72} y={82} dx={15} r={7.5} />
      <Blush cx={72} y={95} dx={25} />
      <path d="M69 90 h6 l-3 3z" fill="#ff7a93" />
      <path d="M66 96 q3 4 6 0 q3 4 6 0" stroke={ink} strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M38 88 l-16 -3 M38 94 l-15 3 M106 88 l16 -3 M106 94 l15 3" stroke="#fff1de" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

const ART: Record<string, () => ReactElement> = {
  // Grumpy Toad
  'bog-wight': () => (
    <>
      <Shadow w={56} />
      <ellipse cx="80" cy="128" rx="54" ry="34" fill="#7cc576" />
      <ellipse cx="80" cy="138" rx="34" ry="20" fill="#d9f2c4" />
      <circle cx="54" cy="92" r="18" fill="#7cc576" />
      <circle cx="106" cy="92" r="18" fill="#7cc576" />
      <circle cx="54" cy="92" r="12" fill="#fff" />
      <circle cx="106" cy="92" r="12" fill="#fff" />
      <Eyes y={94} dx={26} r={6} />
      <path d="M38 80 L64 86 M122 80 L96 86" stroke="#3e7a3a" strokeWidth="4" strokeLinecap="round" />
      <Blush y={118} dx={30} />
      <path d="M66 122 Q80 114 94 122" stroke={ink} strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="44" cy="134" r="4" fill="#5fa85a" />
      <circle cx="118" cy="128" r="3" fill="#5fa85a" />
      <ellipse cx="36" cy="158" rx="14" ry="6" fill="#6ab364" />
      <ellipse cx="124" cy="158" rx="14" ry="6" fill="#6ab364" />
    </>
  ),
  // Lamp Moth
  'lantern-moth': () => (
    <>
      <Shadow w={34} />
      <path d="M78 94 Q44 40 18 62 Q6 92 70 106Z" fill="#c9b6f2" />
      <path d="M82 94 Q116 40 142 62 Q154 92 90 106Z" fill="#c9b6f2" />
      <path d="M76 106 Q42 112 40 138 Q62 144 78 114Z M84 106 Q118 112 120 138 Q98 144 82 114Z" fill="#a993e0" />
      <circle cx="40" cy="72" r="9" fill="#ffe14d" opacity=".85" />
      <circle cx="120" cy="72" r="9" fill="#ffe14d" opacity=".85" />
      <ellipse cx="80" cy="112" rx="17" ry="26" fill="#f2e9d8" />
      <path d="M66 112 h28 M68 122 h24 M71 131 h18" stroke="#d8cbb3" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="80" cy="82" r="18" fill="#f2e9d8" />
      <path d="M72 66 Q64 46 54 44 M88 66 Q96 46 106 44" stroke="#8a7a9e" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <circle cx="54" cy="44" r="4" fill="#8a7a9e" />
      <circle cx="106" cy="44" r="4" fill="#8a7a9e" />
      <Eyes y={82} dx={8} r={5.5} />
      <Blush y={92} dx={12} r={4} />
      <path d="M77 93 q3 3 6 0" stroke={ink} strokeWidth="2" fill="none" strokeLinecap="round" />
    </>
  ),
  // Bat Trio
  'cave-bats': () => (
    <>
      <Shadow w={44} />
      {[
        [80, 66, 1],
        [40, 112, 0.78],
        [120, 114, 0.82],
      ].map(([x, y, s], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
          <path d="M-14 0 Q-34 -22 -48 -6 Q-40 -4 -38 6 Q-30 0 -24 8 Q-18 2 -14 8Z M14 0 Q34 -22 48 -6 Q40 -4 38 6 Q30 0 24 8 Q18 2 14 8Z" fill="#6b5a8e" />
          <circle cx="0" cy="2" r="18" fill="#8a76b0" />
          <path d="M-12 -12 l-4 -12 l12 6z M12 -12 l4 -12 l-12 6z" fill="#8a76b0" />
          <path d="M-11 -15 l-2 -6 l6 3z M11 -15 l2 -6 l-6 3z" fill="#ffb3c1" />
          <Eye x={-6} y={0} r={4} />
          <Eye x={6} y={0} r={4} />
          <ellipse cx="-11" cy="8" rx="3.5" ry="2" fill="#ff8fa3" opacity=".6" />
          <ellipse cx="11" cy="8" rx="3.5" ry="2" fill="#ff8fa3" opacity=".6" />
          <path d="M-3 9 q3 3 6 0" stroke={ink} strokeWidth="1.6" fill="none" strokeLinecap="round" />
          <path d="M1 10 l1 3 l1 -3z" fill="#fff" />
        </g>
      ))}
    </>
  ),
  // Yappy Pup
  'ash-hound': () => (
    <>
      <Shadow w={54} />
      <path d="M118 120 Q140 110 136 92" stroke="#e8c08a" strokeWidth="10" fill="none" strokeLinecap="round" />
      <ellipse cx="88" cy="130" rx="38" ry="26" fill="#e8c08a" />
      <ellipse cx="62" cy="156" rx="10" ry="6" fill="#d9a865" />
      <ellipse cx="108" cy="156" rx="10" ry="6" fill="#d9a865" />
      <ellipse cx="82" cy="146" rx="9" ry="10" fill="#e8c08a" />
      <circle cx="58" cy="90" r="32" fill="#e8c08a" />
      <path d="M32 74 Q14 82 22 116 Q34 112 38 92Z M84 74 Q102 82 94 116 Q82 112 78 92Z" fill="#a8743f" />
      <ellipse cx="58" cy="104" rx="16" ry="12" fill="#fff1de" />
      <ellipse cx="58" cy="98" rx="6" ry="4.5" fill={ink} />
      <Eyes cx={58} y={84} dx={12} r={6} />
      <Blush cx={58} y={96} dx={21} r={5} />
      <path d="M50 106 q8 8 16 0" stroke={ink} strokeWidth="2.4" fill="#ff7a93" strokeLinecap="round" />
      <path d="M56 109 q2 8 6 0" fill="#ff7a93" />
      <path d="M30 128 h12 M114 70 l8 -8 M124 78 l10 -2" stroke="#f6c48a" strokeWidth="3" strokeLinecap="round" />
      <rect x="40" y="117" width="36" height="7" rx="3.5" fill="#ff6b5b" />
      <circle cx="58" cy="128" r="4" fill="#ffe14d" />
    </>
  ),
  // Snapping Turtle
  'mire-troll': () => (
    <g transform="translate(-14 0)">
      <Shadow w={64} />
      <ellipse cx="34" cy="152" rx="12" ry="8" fill="#9fcf7f" />
      <ellipse cx="114" cy="152" rx="12" ry="8" fill="#9fcf7f" />
      <path d="M128 138 l14 4 l-12 4z" fill="#9fcf7f" />
      <path d="M18 142 Q20 76 76 72 Q132 76 134 142Z" fill="#4f9a5b" />
      <path d="M18 142 h116" stroke="#3a7a45" strokeWidth="7" strokeLinecap="round" />
      <path d="M76 84 l16 10 v18 l-16 10 l-16 -10 v-18z" fill="#6cb874" />
      <path d="M44 100 l12 8 v14 l-12 8 l-12 -8 v-14z M108 100 l12 8 v14 l-12 8 l-12 -8 v-14z" fill="#6cb874" />
      <circle cx="140" cy="116" r="22" fill="#9fcf7f" />
      <Eyes cx={140} y={110} dx={8} r={5} />
      <Brows cx={140} y={101} dx={8} c="#4f7a3a" />
      <Blush cx={140} y={122} dx={13} r={4} />
      <path d="M130 126 l5 4 l5 -4 l5 4 l5 -4" stroke={ink} strokeWidth="2" fill="none" strokeLinejoin="round" strokeLinecap="round" />
    </g>
  ),
  // Hedgehog Guard
  'rust-sentinel': () => (
    <>
      <Shadow w={58} />
      <path d="M24 140 L18 116 L34 112 L26 88 L44 90 L42 66 L60 74 L66 50 L80 66 L94 50 L100 74 L118 66 L116 90 L134 88 L126 112 L142 116 L136 140Z" fill="#8a6a4f" />
      <path d="M40 136 L38 118 L50 114 L48 96 L62 96 L66 80 L80 90 L94 80 L98 96 L112 96 L110 114 L122 118 L120 136Z" fill="#a8835f" />
      <ellipse cx="80" cy="128" rx="40" ry="30" fill="#f2d6b3" />
      <ellipse cx="56" cy="158" rx="11" ry="6" fill="#d9b48a" />
      <ellipse cx="104" cy="158" rx="11" ry="6" fill="#d9b48a" />
      <Eyes y={118} dx={14} r={6} />
      <Blush y={132} dx={24} r={5} />
      <circle cx="80" cy="130" r="4.5" fill={ink} />
      <path d="M74 140 q6 4 12 0" stroke={ink} strokeWidth="2" fill="none" strokeLinecap="round" />
      {/* little guard helmet */}
      <path d="M52 100 Q80 72 108 100Z" fill="#9aa4b5" />
      <path d="M50 100 h60" stroke="#6b7486" strokeWidth="4" strokeLinecap="round" />
      <path d="M80 80 v-12" stroke="#ff6b5b" strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  // Sneezy Skunk
  'spore-witch': () => (
    <>
      <Shadow w={56} />
      <path d="M100 150 Q150 150 146 96 Q142 56 112 60 Q130 82 118 104 Q110 122 100 130Z" fill="#3a3445" />
      <path d="M128 66 Q140 90 132 116 Q126 132 112 140" stroke="#f4f1f8" strokeWidth="8" fill="none" strokeLinecap="round" />
      <ellipse cx="72" cy="132" rx="32" ry="26" fill="#3a3445" />
      <ellipse cx="56" cy="157" rx="9" ry="5" fill="#2a2433" />
      <ellipse cx="88" cy="157" rx="9" ry="5" fill="#2a2433" />
      <circle cx="68" cy="88" r="30" fill="#3a3445" />
      <path d="M46 66 L44 46 L60 58Z M90 66 L92 46 L76 58Z" fill="#3a3445" />
      <path d="M68 58 Q74 74 68 92" stroke="#f4f1f8" strokeWidth="7" fill="none" strokeLinecap="round" />
      <ellipse cx="68" cy="102" rx="14" ry="10" fill="#f4f1f8" />
      <Eyes cx={68} y={86} dx={13} r={6} c="#120e18" />
      <circle cx="55" cy="86" r="7.5" fill="none" stroke="#f4f1f8" strokeWidth="1.5" opacity=".5" />
      <circle cx="81" cy="86" r="7.5" fill="none" stroke="#f4f1f8" strokeWidth="1.5" opacity=".5" />
      <Blush cx={68} y={98} dx={22} r={5} />
      <ellipse cx="68" cy="99" rx="4" ry="3" fill="#ff7a93" />
      <path d="M64 106 q4 3 8 0" stroke={ink} strokeWidth="2" fill="none" strokeLinecap="round" />
      {/* the whiff */}
      <g fill="#b6e07a" opacity=".75">
        <circle cx="118" cy="40" r="9" />
        <circle cx="130" cy="34" r="11" />
        <circle cx="142" cy="42" r="8" />
        <circle cx="26" cy="64" r="6" />
        <circle cx="18" cy="72" r="4" />
      </g>
    </>
  ),
  // Big Badger (elite)
  'barrow-ogre': () => (
    <>
      <Shadow w={64} />
      <ellipse cx="80" cy="128" rx="58" ry="34" fill="#7c7f8c" />
      <ellipse cx="80" cy="138" rx="34" ry="20" fill="#a7aab6" />
      <ellipse cx="38" cy="156" rx="14" ry="7" fill="#4a4c57" />
      <ellipse cx="122" cy="156" rx="14" ry="7" fill="#4a4c57" />
      <path d="M30 152 v-4 M36 154 v-5 M42 154 v-4 M118 154 v-4 M124 154 v-5 M130 152 v-4" stroke="#f4f1f8" strokeWidth="2" strokeLinecap="round" />
      <circle cx="80" cy="80" r="38" fill="#f4f1f8" />
      <path d="M48 58 Q56 76 62 104 Q50 100 44 84Z M112 58 Q104 76 98 104 Q110 100 116 84Z" fill="#2a2433" />
      <path d="M70 44 Q80 70 76 108 L84 108 Q80 70 90 44 Q80 40 70 44Z" fill="#2a2433" />
      <circle cx="48" cy="52" r="10" fill="#7c7f8c" />
      <circle cx="112" cy="52" r="10" fill="#7c7f8c" />
      <Eyes y={82} dx={22} r={6} c="#120e18" />
      <Brows y={70} dx={22} c="#120e18" />
      <Blush y={98} dx={28} r={6} />
      <ellipse cx="80" cy="104" rx="7" ry="5" fill={ink} />
      <path d="M72 112 q8 -5 16 0" stroke={ink} strokeWidth="2.4" fill="none" strokeLinecap="round" />
    </>
  ),
  // Magpie Thief (elite)
  'mirror-wraith': () => (
    <>
      <Shadow w={46} />
      <path d="M96 128 L150 150 L144 138 L152 132Z" fill="#2a3a66" />
      <ellipse cx="80" cy="118" rx="32" ry="36" fill="#1d1a24" />
      <ellipse cx="76" cy="126" rx="20" ry="24" fill="#f4f1f8" />
      <path d="M104 104 Q128 112 122 140 Q106 136 98 120Z" fill="#3d63b8" />
      <path d="M108 118 l10 4 M106 126 l10 4" stroke="#7fa3ff" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="76" cy="72" r="28" fill="#1d1a24" />
      <path d="M50 66 Q76 56 102 66 L100 78 Q76 70 52 78Z" fill="#3d63b8" />
      <Eyes cx={76} y={72} dx={11} r={5.5} c="#fff" />
      <circle cx="65" cy="72" r="3.4" fill="#120e18" />
      <circle cx="87" cy="72" r="3.4" fill="#120e18" />
      <circle cx="66.4" cy="70.6" r="1.3" fill="#fff" />
      <circle cx="88.4" cy="70.6" r="1.3" fill="#fff" />
      <path d="M44 84 L66 80 L64 90Z" fill="#ffb347" />
      <Blush cx={76} y={86} dx={18} r={4} />
      <path d="M64 156 v-8 M88 156 v-8 M60 158 h8 M84 158 h8" stroke="#ffb347" strokeWidth="3" strokeLinecap="round" />
      {/* the shiny thing it stole */}
      <circle cx="40" cy="104" r="11" fill="#ffe14d" stroke="#c99a00" strokeWidth="2.5" />
      <path d="M36 99 l3 -3 M44 110 l2 -2" stroke="#fff6c4" strokeWidth="2" strokeLinecap="round" />
      <path d="M16 92 l4 -4 M20 92 l-4 -4 M60 98 l3 -3 M63 98 l-3 -3" stroke="#fff6c4" strokeWidth="1.8" strokeLinecap="round" />
    </>
  ),
  // The Rat King (boss)
  'hollow-king': () => (
    <>
      <Shadow w={62} />
      <path d="M118 148 Q150 150 152 124 Q154 104 140 100" stroke="#e8a0b0" strokeWidth="6" fill="none" strokeLinecap="round" />
      <path d="M32 160 Q30 104 80 96 Q130 104 128 160Z" fill="#c2364a" />
      <path d="M32 160 Q32 150 40 148 Q48 154 56 148 Q64 154 72 148 Q80 154 88 148 Q96 154 104 148 Q112 154 120 148 Q128 150 128 160Z" fill="#f4f1f8" />
      <circle cx="56" cy="150" r="2" fill="#2a2433" />
      <circle cx="80" cy="152" r="2" fill="#2a2433" />
      <circle cx="104" cy="150" r="2" fill="#2a2433" />
      <ellipse cx="80" cy="126" rx="26" ry="24" fill="#a9a6b8" />
      <ellipse cx="80" cy="132" rx="14" ry="14" fill="#d6d3e0" />
      <circle cx="46" cy="58" r="17" fill="#a9a6b8" />
      <circle cx="114" cy="58" r="17" fill="#a9a6b8" />
      <circle cx="46" cy="58" r="10" fill="#ffb3c1" />
      <circle cx="114" cy="58" r="10" fill="#ffb3c1" />
      <path d="M50 82 Q50 52 80 52 Q110 52 110 82 Q108 104 80 112 Q52 104 50 82Z" fill="#a9a6b8" />
      <Eyes y={80} dx={14} r={6.5} />
      <Brows y={68} dx={14} />
      <Blush y={94} dx={22} r={5} />
      <ellipse cx="80" cy="100" rx="5" ry="4" fill="#ff7a93" />
      <path d="M74 106 h12" stroke={ink} strokeWidth="2.2" strokeLinecap="round" />
      <path d="M76 106 v4 h3 v-4 M81 106 v4 h3 v-4" fill="#fff" stroke={ink} strokeWidth="1" />
      <path d="M54 96 l-18 -2 M54 100 l-17 4 M106 96 l18 -2 M106 100 l17 4" stroke="#6b6880" strokeWidth="1.5" strokeLinecap="round" />
      {/* crown */}
      <path d="M58 54 L56 28 L68 40 L80 20 L92 40 L104 28 L102 54Z" fill="#ffd24a" stroke="#c99a00" strokeWidth="2.5" strokeLinejoin="round" />
      <circle cx="80" cy="42" r="4.5" fill="#ff6b8a" />
      <circle cx="66" cy="46" r="3" fill="#7fd0ff" />
      <circle cx="94" cy="46" r="3" fill="#7fd0ff" />
      {/* a fish on a stick for a sceptre */}
      <path d="M30 150 L24 92" stroke="#8a6a4f" strokeWidth="4" strokeLinecap="round" />
      <path d="M24 92 Q10 80 22 70 Q36 74 30 90Z" fill="#7fb8ff" />
      <path d="M22 70 l-6 -8 l12 2z" fill="#7fb8ff" />
      <circle cx="24" cy="80" r="1.8" fill={ink} />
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
