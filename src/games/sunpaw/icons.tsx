// Small line icons for suits, map rooms, relics and enemy moves. They use
// currentColor so they follow the theme.

const P: Record<string, string> = {
  blade: 'M14.5 17.5L3 6V3h3l11.5 11.5zM13 19l6-6M16 16l4 4M19 21l2-2',
  shield: 'M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z',
  herb: 'M5 21c0-9 5-15 15-16-1 10-7 15-15 16zM5 21L14 11',
  rune: 'M12 22a7 7 0 0 0 7-7c0-4.5-3.5-7-4.5-12-1.5 2.5-2 4.5-2 6.5C11 8 10 6.5 10 5c-2.5 2.5-5 5.5-5 10a7 7 0 0 0 7 7zM12 22a3 3 0 0 0 3-3c0-2-1.5-3-2-5-1 1.5-4 3-4 5a3 3 0 0 0 3 3z',
  fight: 'M14.5 17.5L3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2M14.5 6.5L18 3h3v3l-3.5 3.5M5 14l4 4M7 17l-3 3M3 19l2 2',
  elite: 'M12 3a8 8 0 0 0-8 8c0 3 1.5 4.5 3 5.5V20h10v-3.5c1.5-1 3-2.5 3-5.5a8 8 0 0 0-8-8zM9 11h.01M15 11h.01M10 20v-2M14 20v-2',
  event: 'M9 9a3 3 0 1 1 4 2.8c-.7.3-1 1-1 1.7V14M12 18h.01',
  camp: 'M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 3-6 0 2 1 3 2 3 0-3-1-5 0-7zM4 21l16-4M4 17l16 4',
  shop: 'M4 8h16l-1 12H5zM8 8a4 4 0 0 1 8 0',
  treasure: 'M3 10h18v10H3zM3 10a9 6 0 0 1 18 0M12 13v3',
  boss: 'M3 18h18L19 7l-4 5-3-7-3 7-4-5z',
  stone: 'M3 15l6-9h9l3 6-6 7H6zM9 6l3 6h9',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2',
  hearth: 'M4 20V9l8-6 8 6v11zM12 18c-2 0-3-1.5-3-3 0-2 3-4 3-4s3 2 3 4c0 1.5-1 3-3 3z',
  leaf: 'M5 21c0-9 5-15 15-16-1 10-7 15-15 16zM5 21L14 11',
  coin: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8v8M9.5 10h4a1.5 1.5 0 0 1 0 3h-3a1.5 1.5 0 0 0 0 3h4',
  arrow: 'M4 20L20 4M20 4h-7M20 4v7M4 20l3-1M4 20l1-3',
  fang: 'M5 4h14l-3 9-2-5-2 12-2-12-2 5z',
  crown: 'M3 18h18L19 7l-4 5-3-7-3 7-4-5z',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  map: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14',
  flag: 'M5 21V4M5 4h12l-3 4 3 4H5',
  moss: 'M4 18c2-6 5-6 6-2 1-5 4-5 5 0 1-3 4-3 5 2zM8 10h.01M14 7h.01M18 11h.01',
  dice: 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM8 8h.01M16 16h.01M12 12h.01',
  thorn: 'M4 20C8 16 12 12 20 4M9 15l-3-1M13 11l1-3M15 9l3 1M11 13l-1 3',
  anvil: 'M3 7h13a5 5 0 0 1-5 5H9v4h5v3H6v-3h1v-4H3z',
  seal: 'M12 3a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM9 14l-2 7 5-3 5 3-2-7',
  target: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 11a1 1 0 1 0 0 2 1 1 0 0 0 0-2z',
  drop: 'M12 3s7 7 7 12a7 7 0 0 1-14 0c0-5 7-12 7-12z',
  drum: 'M4 8c0-2 4-3 8-3s8 1 8 3v8c0 2-4 3-8 3s-8-1-8-3zM4 8c0 2 4 3 8 3s8-1 8-3M8 3l3 6M16 3l-3 6',
  atk: 'M14.5 17.5L3 6V3h3l11.5 11.5zM13 19l6-6M16 16l4 4M19 21l2-2',
  blk: 'M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z',
  str: 'M12 20V4M6 10l6-6 6 6',
  weak: 'M12 4v16M6 14l6 6 6-6',
  dim: 'M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a7 7 0 0 0 11 11z',
  heal: 'M12 5v14M5 12h14',
  shred: 'M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5zM13 5l-3 6h4l-3 7',
  frail: 'M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5zM12 8v7M9 12l3 3 3-3',
  bleed: 'M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z',
  deck: 'M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM9 8h6',
  heart: 'M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z',
  gold: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8v8',
  info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v6M12 7.5v.01',
  menu: 'M4 7h16M4 12h16M4 17h16',
  pierce: 'M12 22a7 7 0 0 0 7-7c0-4.5-3.5-7-4.5-12-1.5 2.5-2 4.5-2 6.5C11 8 10 6.5 10 5c-2.5 2.5-5 5.5-5 10a7 7 0 0 0 7 7zM12 22a3 3 0 0 0 3-3c0-2-1.5-3-2-5-1 1.5-4 3-4 5a3 3 0 0 0 3 3z',
  sort: 'M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4',
  close: 'M6 6l12 12M18 6L6 18',
  expand: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  shrink: 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5',
};

const FILLED = new Set(['blade', 'shield', 'herb', 'rune']);

export function Icon({ name, size = 18, title }: { name: string; size?: number; title?: string }) {
  const d = P[name] ?? P.rune;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={title ? undefined : true}
      role={title ? 'img' : undefined}
    >
      {title && <title>{title}</title>}
      {FILLED.has(name) && <path d={d.split('M').slice(0, 2).join('M')} fill="currentColor" fillOpacity=".2" stroke="none" />}
      <path d={d} />
    </svg>
  );
}

/** The raw path for an icon, for drawing inside another SVG. */
export const iconPath = (name: string) => P[name] ?? P.rune;
