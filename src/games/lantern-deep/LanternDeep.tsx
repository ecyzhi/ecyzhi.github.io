import { useEffect, useMemo, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { HANDS, MODS, SUITS, enemyById, relicById, type Intent } from './data';
import {
  EVENTS,
  FLOORS,
  backToMap,
  buy,
  chooseEvent,
  discard,
  endTurn,
  enterNode,
  floorOf,
  fmtMult,
  handSize,
  intentOf,
  loadRun,
  loadStats,
  newRun,
  playHand,
  reachable,
  rest,
  restAmount,
  saveRun,
  saveStats,
  scoreHand,
  sharpen,
  shopHeal,
  shopRemove,
  takeRelic,
  takeRewardCard,
  type Card,
  type Fx,
  type Part,
  type Score,
  type Run,
  type Stats,
} from './engine';
import { Icon, iconPath } from './icons';
import { EnemySprite, PlayerSprite } from './sprites';
import '@fontsource-variable/cinzel';
import './game.css';

type Float = Fx & { key: number };
type Picker = { title: string; note: string; onPick: (id: number) => void } | null;

const suitName = (s: string) => SUITS.find((x) => x.id === s)!.name;
const reduceMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function LanternDeep() {
  const [run, setRun] = useState<Run | null>(() => loadRun());
  const [stats, setStats] = useState<Stats>(() => loadStats());
  const [playing, setPlaying] = useState(false);
  const [sel, setSel] = useState<number[]>([]);
  const [floats, setFloats] = useState<Float[]>([]);
  const [relicInfo, setRelicInfo] = useState<string | null>(null);
  const [showDeck, setShowDeck] = useState(false);
  const [picker, setPicker] = useState<Picker>(null);
  const [confirmQuit, setConfirmQuit] = useState(false);
  const [bySuit, setBySuit] = useState(false);
  const runRef = useRef(run);
  runRef.current = run;
  const floatKey = useRef(0);
  const topRef = useRef<HTMLDivElement>(null);

  useEffect(() => saveRun(run), [run]);

  /** Apply a rule from engine.ts to a copy of the run. */
  function act(fn: (r: Run) => Fx[] | void) {
    const prev = runRef.current;
    if (!prev) return;
    const next = structuredClone(prev);
    const fx = fn(next);
    runRef.current = next;
    setRun(next);
    if (next.screen !== prev.screen) {
      setSel([]);
      if (next.screen === 'over' || next.screen === 'won') {
        const s = { ...stats, bestFloor: Math.max(stats.bestFloor, next.best), wins: stats.wins + (next.screen === 'won' ? 1 : 0) };
        setStats(s);
        saveStats(s);
      }
      topRef.current?.scrollIntoView({ block: 'start', behavior: reduceMotion() ? 'auto' : 'smooth' });
    }
    if (fx && fx.length) {
      const add = fx.map((f) => ({ ...f, key: floatKey.current++ }));
      setFloats((fl) => [...fl, ...add]);
      setTimeout(() => setFloats((fl) => fl.filter((f) => !add.includes(f))), 1000);
    }
  }

  function startNew() {
    const r = newRun();
    const s = { ...stats, runs: stats.runs + 1 };
    setStats(s);
    saveStats(s);
    runRef.current = r;
    setRun(r);
    setSel([]);
    setPlaying(true);
  }

  // When the last hand of the turn is played, the enemy acts after a short pause.
  const outOfPlays = run?.screen === 'battle' && run.battle?.plays === 0;
  useEffect(() => {
    if (!outOfPlays) return;
    const t = setTimeout(() => act(endTurn), 700);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [outOfPlays, run?.battle?.turn]);

  if (!playing || !run) {
    return <Title run={run} stats={stats} onNew={startNew} onContinue={() => setPlaying(true)} />;
  }

  const relicShown = relicInfo ? relicById(relicInfo) : null;

  return (
    <div className="ld" ref={topRef}>
      <div className="ld-top">
        <div className="ld-stats">
          <span className="ld-stat" title="Health">
            <Icon name="heart" size={16} />
            <b>{run.hp}</b>/{run.max}
          </span>
          <span className="ld-stat" title="Gold">
            <Icon name="gold" size={16} />
            <b>{run.gold}</b>
          </span>
          <span className="ld-stat" title="Floor">
            Floor <b>{floorOf(run) || 0}</b>/{FLOORS}
          </span>
        </div>
        <div className="ld-top-actions">
          <button type="button" className="ld-btn ld-small" onClick={() => setShowDeck(true)}>
            <Icon name="deck" size={16} /> Deck {run.deck.length}
          </button>
          <button type="button" className="ld-btn ld-small ld-ghost" onClick={() => setConfirmQuit(true)}>
            Menu
          </button>
        </div>
      </div>

      <div className="ld-relics" aria-label="Relics">
        {run.relics.map((id) => {
          const r = relicById(id);
          return (
            <button
              type="button"
              key={id}
              className="ld-relic"
              aria-pressed={relicInfo === id}
              onClick={() => setRelicInfo(relicInfo === id ? null : id)}
              title={r.text}
            >
              <Icon name={r.icon} size={16} />
              {r.name}
            </button>
          );
        })}
      </div>
      <p className="ld-rdesc" aria-live="polite">
        {relicShown ? (
          <>
            <b>{relicShown.name}:</b> {relicShown.text}
          </>
        ) : (
          'Tap a relic to see what it does.'
        )}
      </p>

      {run.screen === 'map' && <MapView run={run} onEnter={(id) => act((r) => enterNode(r, id))} />}
      {run.screen === 'battle' && (
        <BattleView
          run={run}
          sel={sel}
          setSel={setSel}
          floats={floats}
          bySuit={bySuit}
          setBySuit={setBySuit}
          onPlay={() => {
            const ids = sel;
            setSel([]);
            act((r) => playHand(r, ids));
          }}
          onDiscard={() => {
            const ids = sel;
            setSel([]);
            act((r) => discard(r, ids));
          }}
          onEnd={() => {
            setSel([]);
            act(endTurn);
          }}
        />
      )}
      {run.screen === 'reward' && <RewardView run={run} act={act} />}
      {run.screen === 'shop' && (
        <ShopView
          run={run}
          act={act}
          onRemove={() =>
            setPicker({
              title: 'Remove a card',
              note: `Costs ${run.shop!.removePrice} gold. The card leaves your deck for the rest of the run.`,
              onPick: (id) => act((r) => shopRemove(r, id)),
            })
          }
        />
      )}
      {run.screen === 'camp' && (
        <CampView
          run={run}
          act={act}
          onSharpen={() =>
            setPicker({
              title: 'Sharpen a card',
              note: 'The card adds +4 to the score base whenever it scores, for the rest of the run.',
              onPick: (id) => act((r) => sharpen(r, id)),
            })
          }
        />
      )}
      {run.screen === 'event' && <EventView run={run} act={act} />}
      {run.screen === 'treasure' && <TreasureView run={run} act={act} />}
      {(run.screen === 'over' || run.screen === 'won') && <EndView run={run} onNew={startNew} onTitle={() => setPlaying(false)} />}

      {showDeck && (
        <Modal title={`Your deck · ${run.deck.length} cards`} onClose={() => setShowDeck(false)}>
          <DeckGrid cards={run.deck} />
        </Modal>
      )}
      {picker && (
        <Modal title={picker.title} onClose={() => setPicker(null)}>
          <p className="ld-muted">{picker.note}</p>
          <DeckGrid
            cards={run.deck}
            onPick={(id) => {
              picker.onPick(id);
              setPicker(null);
            }}
          />
        </Modal>
      )}
      {confirmQuit && (
        <Modal title="Menu" onClose={() => setConfirmQuit(false)}>
          <p className="ld-muted">Your run is saved on this device. You can leave and pick it up later.</p>
          <div className="ld-row">
            <button
              type="button"
              className="ld-btn"
              onClick={() => {
                setConfirmQuit(false);
                setPlaying(false);
              }}
            >
              Back to title
            </button>
            <button
              type="button"
              className="ld-btn ld-danger"
              onClick={() => {
                setConfirmQuit(false);
                act((r) => {
                  r.screen = 'over';
                });
              }}
            >
              Abandon run
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

/* ---------- title ---------- */

function Title({ run, stats, onNew, onContinue }: { run: Run | null; stats: Stats; onNew: () => void; onContinue: () => void }) {
  return (
    <div className="ld ld-title">
      <div className="ld-title-art">
        <div className="ld-glow" />
        <div className="ld-title-sprites">
          <div className="ld-sprite">
            <PlayerSprite />
          </div>
          <div className="ld-sprite ld-far">
            <EnemySprite id="hollow-king" name="The Hollow King" />
          </div>
        </div>
      </div>
      <div className="ld-title-body">
        <h2 className="ld-logo">Lantern Deep</h2>
        <p className="ld-muted">Twelve floors down, one lantern, forty cards. Play poker hands to fight what lives in the dark.</p>
        <div className="ld-row">
          {run && (
            <button type="button" className="ld-btn ld-pri" onClick={onContinue}>
              Continue · floor {floorOf(run) || 1}
            </button>
          )}
          <button type="button" className={run ? 'ld-btn' : 'ld-btn ld-pri'} onClick={onNew}>
            {run ? 'New run' : 'Start a run'}
          </button>
        </div>
        {run && <p className="ld-note">Starting a new run replaces the saved one.</p>}
        {stats.runs > 0 && (
          <p className="ld-note mono">
            runs {stats.runs} · wins {stats.wins} · deepest floor {stats.bestFloor}
          </p>
        )}
      </div>
    </div>
  );
}

/* ---------- map ---------- */

const NODE_NAMES: Record<string, string> = {
  fight: 'Fight',
  elite: 'Elite',
  event: 'Shrine',
  camp: 'Campfire',
  shop: 'Merchant',
  treasure: 'Treasure',
  boss: 'The Hollow King',
};

function MapView({ run, onEnter }: { run: Run; onEnter: (id: number) => void }) {
  const W = 400;
  const ROW = 66;
  const H = FLOORS * ROW + 20;
  const can = reachable(run);
  const pos = (id: number) => {
    const n = run.map[id];
    const jitter = n.type === 'boss' ? 0 : ((id * 37) % 23) - 11;
    return { x: 50 + n.col * 100 + jitter, y: (FLOORS - n.floor) * ROW + 44 };
  };
  const walked = new Set(run.path.slice(1).map((id, i) => `${run.path[i]}>${id}`));
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Centre the rooms you can enter now. Floor 1 is at the bottom.
    const box = wrap.current;
    const svg = box?.querySelector('svg');
    if (!box || !svg || !can.length) return;
    const y = Math.max(...can.map((id) => pos(id).y));
    box.scrollTop = (y / H) * svg.getBoundingClientRect().height - box.clientHeight / 2;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section className="ld-panel ld-map-panel">
      <div className="ld-map-head">
        <h3>Choose your path</h3>
        <p className="ld-muted">{run.path.length ? 'Pick one of the glowing rooms to go deeper.' : 'Pick a room on the first floor to begin.'}</p>
      </div>
      <div className="ld-map" ref={wrap}>
        <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label="Dungeon map">
          {run.map.flatMap((n) =>
            n.next.map((m) => {
              const a = pos(n.id);
              const b = pos(m);
              const done = walked.has(`${n.id}>${m}`);
              return <line key={`${n.id}-${m}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className={done ? 'ld-edge done' : 'ld-edge'} />;
            }),
          )}
          {run.map.map((n) => {
            const p = pos(n.id);
            const visited = run.path.includes(n.id);
            const open = can.includes(n.id);
            const r = n.type === 'boss' ? 26 : 19;
            const label = `${NODE_NAMES[n.type]}, floor ${n.floor}${visited ? ', visited' : open ? ', open' : ''}`;
            return (
              <g
                key={n.id}
                className={`ld-node t-${n.type}${visited ? ' visited' : ''}${open ? ' can' : ''}`}
                transform={`translate(${p.x} ${p.y})`}
                role={open ? 'button' : 'img'}
                tabIndex={open ? 0 : undefined}
                aria-label={label}
                onClick={open ? () => onEnter(n.id) : undefined}
                onKeyDown={open ? (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onEnter(n.id)) : undefined}
              >
                <title>{NODE_NAMES[n.type]}</title>
                {open && <circle r={r + 7} className="ld-halo" />}
                <circle r={r} className="ld-dot" />
                <g transform={`translate(${-r * 0.55} ${-r * 0.55}) scale(${(r * 1.1) / 24})`}>
                  <path d={iconPath(n.type)} className="ld-glyph" />
                </g>
              </g>
            );
          })}
        </svg>
      </div>
      <div className="ld-legend">
        {Object.entries(NODE_NAMES).map(([k, v]) => (
          <span key={k} className={`t-${k}`}>
            <Icon name={k} size={16} /> {k === 'boss' ? 'Boss' : v}
          </span>
        ))}
      </div>
    </section>
  );
}

/* ---------- battle ---------- */

function IntentView({ m, str }: { m: Intent; str: number }) {
  const parts: ReactElement[] = [];
  if (m.atk) {
    const per = m.atk + str;
    parts.push(
      <span key="a" className="hit">
        <Icon name="atk" size={15} />
        {per}
        {(m.hits ?? 1) > 1 ? `×${m.hits}` : ''}
      </span>,
    );
  }
  if (m.blk) parts.push(<span key="b" className="blk"><Icon name="blk" size={15} />{m.blk}</span>);
  if (m.str) parts.push(<span key="s" className="buf"><Icon name="str" size={15} />+{m.str}</span>);
  if (m.heal) parts.push(<span key="h" className="heal"><Icon name="heal" size={15} />{m.heal}</span>);
  if (m.weak) parts.push(<span key="w" className="deb"><Icon name="weak" size={15} />Weak</span>);
  if (m.dim) parts.push(<span key="d" className="deb"><Icon name="dim" size={15} />Dim</span>);
  return <>{parts}</>;
}

/** What a status does, for the info cards. */
const STATUS_TEXT: Record<string, string> = {
  block: 'Soaks up incoming damage. Yours lasts until your next turn; an enemy’s lasts until its next move.',
  strength: 'Adds this much damage to every hit, for the rest of the fight. It stacks.',
  bleed: 'Takes this much damage at the start of its turn, then bleed drops by 1.',
  weak: 'Your hands score ×0.75 for this many more turns.',
  dim: 'Your lantern is dim: you hold 1 fewer card next turn.',
};

function describeIntent(m: Intent, str: number) {
  const t = describeMove(m, str);
  return `Next: ${t.charAt(0).toLowerCase()}${t.slice(1)}.`;
}

function describeMove(m: Intent, str: number) {
  const out: string[] = [];
  if (m.atk) out.push(`attack for ${m.atk + str}${(m.hits ?? 1) > 1 ? ` ${m.hits} times` : ''}`);
  if (m.blk) out.push(`gain ${m.blk} block`);
  if (m.str) out.push(`gain ${m.str} strength`);
  if (m.heal) out.push(`heal ${m.heal}`);
  if (m.weak) out.push(`make you weak for ${m.weak} turns (score ×0.75)`);
  if (m.dim) out.push('dim your lantern (draw 1 fewer card)');
  const text = out.join(', ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function StatusList({ items }: { items: { key: string; label: string; value: string | number; cls: string; icon: string }[] }) {
  if (!items.length) return <p className="ld-muted">No effects right now.</p>;
  return (
    <ul className="ld-status-list">
      {items.map((it) => (
        <li key={it.key}>
          <span className={`ld-status-tag ${it.cls}`}>
            <Icon name={it.icon} size={15} />
            {it.label} {it.value}
          </span>
          <span className="ld-muted">{STATUS_TEXT[it.key]}</span>
        </li>
      ))}
    </ul>
  );
}

function EnemyInfo({ run }: { run: Run }) {
  const e = run.battle!.enemy;
  const def = enemyById(e.id);
  const next = e.step % def.moves.length;
  const effects = [
    e.blk > 0 && { key: 'block', label: 'Block', value: e.blk, cls: 'blk', icon: 'blk' },
    e.str > 0 && { key: 'strength', label: 'Strength', value: e.str, cls: 'buf', icon: 'str' },
    e.bleed > 0 && { key: 'bleed', label: 'Bleed', value: e.bleed, cls: 'hit', icon: 'bleed' },
  ].filter(Boolean) as Parameters<typeof StatusList>[0]['items'];
  return (
    <>
      <p className="ld-muted">{def.text.replace(/^(Elite|Boss)\. /, '')}</p>
      <h4 className="ld-info-h">Effects</h4>
      <StatusList items={effects} />
      <h4 className="ld-info-h">Moves, in order</h4>
      <ol className="ld-moves">
        {def.moves.map((m, i) => (
          <li key={i} className={i === next ? 'next' : ''}>
            <span className="ld-move-badge">
              <IntentView m={m} str={e.str} />
            </span>
            <span>
              {describeMove(m, e.str)}.{i === next && <b className="ld-next-tag"> Next</b>}
            </span>
          </li>
        ))}
      </ol>
      <p className="ld-note">After the last move it starts again from the top. Attack numbers include its current strength.</p>
    </>
  );
}

function PlayerInfo({ run }: { run: Run }) {
  const b = run.battle!;
  const effects = [
    b.blk > 0 && { key: 'block', label: 'Block', value: b.blk, cls: 'blk', icon: 'blk' },
    b.weak > 0 && { key: 'weak', label: 'Weak', value: b.weak, cls: 'deb', icon: 'weak' },
    b.dim > 0 && { key: 'dim', label: 'Dim', value: '', cls: 'deb', icon: 'dim' },
  ].filter(Boolean) as Parameters<typeof StatusList>[0]['items'];
  return (
    <>
      <p className="ld-muted">
        {run.hp} of {run.max} HP. You hold {handSize(run)} cards and get {b.plays} plays and {b.discs} discards left this turn.
      </p>
      <h4 className="ld-info-h">Effects</h4>
      <StatusList items={effects} />
    </>
  );
}

function Floats({ list, target }: { list: Float[]; target: Fx['target'] }) {
  return (
    <>
      {list
        .filter((f) => f.target === target)
        .map((f, i) => (
          <span key={f.key} className={`ld-float ${f.kind}`} style={{ marginTop: i * 26 }}>
            {f.text}
          </span>
        ))}
    </>
  );
}

function Bar({ hp, max }: { hp: number; max: number }) {
  return (
    <div className="ld-hp" role="meter" aria-valuenow={hp} aria-valuemin={0} aria-valuemax={max} aria-label="Health">
      <i style={{ width: `${(100 * hp) / max}%` }} />
    </div>
  );
}

function BattleView(props: {
  run: Run;
  sel: number[];
  setSel: (s: number[]) => void;
  floats: Float[];
  bySuit: boolean;
  setBySuit: (b: boolean) => void;
  onPlay: () => void;
  onDiscard: () => void;
  onEnd: () => void;
}) {
  const { run, sel, setSel, floats, bySuit, setBySuit, onPlay, onDiscard, onEnd } = props;
  const b = run.battle!;
  const e = b.enemy;
  const def = enemyById(e.id);
  const intent = intentOf(run);
  const chosen = b.hand.filter((c) => sel.includes(c.id));
  const score = useMemo(() => scoreHand(run, chosen), [run, sel]); // eslint-disable-line react-hooks/exhaustive-deps
  const scoring = new Set(score?.scoring ?? []);
  const hand = [...b.hand].sort((a, c) => (bySuit ? a.s.localeCompare(c.s) || a.r - c.r : a.r - c.r || a.s.localeCompare(c.s)));
  const busy = b.plays === 0;
  const prevHp = useRef({ p: run.hp, e: e.hp });
  const [shake, setShake] = useState<'p' | 'e' | null>(null);
  const [info, setInfo] = useState<'enemy' | 'player' | null>(null);
  useEffect(() => {
    if (e.hp < prevHp.current.e) setShake('e');
    else if (run.hp < prevHp.current.p) setShake('p');
    prevHp.current = { p: run.hp, e: e.hp };
    const t = setTimeout(() => setShake(null), 400);
    return () => clearTimeout(t);
  }, [run.hp, e.hp]);

  const toggle = (id: number) => {
    if (busy) return;
    if (sel.includes(id)) setSel(sel.filter((x) => x !== id));
    else if (sel.length < 5) setSel([...sel, id]);
  };

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      const t = ev.target as HTMLElement;
      if (t.closest('input, textarea, select, dialog')) return;
      if (ev.key === 'Enter' && sel.length && b.plays && !t.closest('button')) onPlay();
      else if (ev.key.toLowerCase() === 'd' && sel.length && b.discs) onDiscard();
      else if (ev.key.toLowerCase() === 'e' && !busy) onEnd();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <>
      <section className="ld-stage">
        <div className={`ld-ent${shake === 'p' ? ' shake' : ''}`}>
          <button type="button" className="ld-ent-btn" onClick={() => setInfo('player')} aria-label="The Lantern Bearer: show your effects">
            <span className="ld-sprite">
              <PlayerSprite />
            </span>
            <span className="ld-name">The Lantern Bearer</span>
          </button>
          <Bar hp={run.hp} max={run.max} />
          <button type="button" className="ld-ent-stats mono" onClick={() => setInfo('player')} aria-label="Show your effects">
            <span>
              {run.hp}/{run.max}
            </span>
            {b.blk > 0 && (
              <span className="blk">
                <Icon name="blk" size={14} />
                {b.blk}
              </span>
            )}
            {b.weak > 0 && (
              <span className="deb" title="Weak: your score is ×0.75">
                <Icon name="weak" size={14} />
                {b.weak}
              </span>
            )}
            {b.dim > 0 && (
              <span className="deb" title="Dim: draw 1 fewer card next turn">
                <Icon name="dim" size={14} />
              </span>
            )}
          </button>
          <Floats list={floats} target="player" />
        </div>
        <div className={`ld-ent${shake === 'e' ? ' shake' : ''}`}>
          <button type="button" className="ld-intent" onClick={() => setInfo('enemy')} title={describeIntent(intent, e.str)} aria-label={`${describeIntent(intent, e.str)} Show all its moves.`}>
            <IntentView m={intent} str={e.str} />
          </button>
          <button type="button" className="ld-ent-btn" onClick={() => setInfo('enemy')} aria-label={`${def.name}: show its moves and effects`}>
            <span className="ld-sprite">
              <EnemySprite id={e.id} name={def.name} />
            </span>
            <span className="ld-name">{def.name}</span>
          </button>
          <Bar hp={e.hp} max={e.max} />
          <button type="button" className="ld-ent-stats mono" onClick={() => setInfo('enemy')} aria-label="Show the enemy's effects">
            <span>
              {e.hp}/{e.max}
            </span>
            {e.blk > 0 && (
              <span className="blk">
                <Icon name="blk" size={14} />
                {e.blk}
              </span>
            )}
            {e.str > 0 && (
              <span className="buf" title="Strength: adds to each hit">
                <Icon name="str" size={14} />
                {e.str}
              </span>
            )}
            {e.bleed > 0 && (
              <span className="hit" title="Bleed: takes this much damage at the start of its turn">
                <Icon name="bleed" size={14} />
                {e.bleed}
              </span>
            )}
          </button>
          <Floats list={floats} target="enemy" />
        </div>
      </section>
      <p className="ld-intent-text">
        {describeIntent(intent, e.str)} <span className="ld-faint">Tap a fighter for details.</span>
      </p>
      {info && (
        <Modal title={info === 'enemy' ? def.name : 'The Lantern Bearer'} onClose={() => setInfo(null)}>
          {info === 'enemy' ? <EnemyInfo run={run} /> : <PlayerInfo run={run} />}
        </Modal>
      )}

      <section className="ld-score" aria-live="polite">
        <div>
          <div className="ld-hand-name">{score ? score.name : 'Select cards'}</div>
          <div className="ld-muted ld-split">
            {score
              ? [score.dmg && `${score.dmg} damage`, score.block && `${score.block} block`, score.heal && `+${score.heal} HP`, score.gold && `+${score.gold} gold`, score.bleed && `${score.bleed} bleed`]
                  .filter(Boolean)
                  .join(' · ')
              : `Tap up to 5 cards. You hold ${handSize(run)}.`}
          </div>
        </div>
        <div className="ld-calc mono">
          <span className="ld-chip">{score?.base ?? 0}</span>×<span className="ld-chip ld-mult">{score ? fmtMult(score) : 0}</span>
          <span className="ld-total">{score?.total ?? 0}</span>
        </div>
      </section>

      <div className="ld-hand" style={{ ['--n' as string]: Math.max(hand.length, 8) }}>
        {hand.map((c) => (
          <CardView key={c.id} card={c} selected={sel.includes(c.id)} scoring={scoring.has(c.id)} onClick={() => toggle(c.id)} />
        ))}
      </div>

      <div className="ld-actions">
        <button type="button" className="ld-btn ld-pri" disabled={!score || !b.plays} onClick={onPlay}>
          Play hand
        </button>
        <button type="button" className="ld-btn" disabled={!sel.length || !b.discs || busy} onClick={onDiscard}>
          Discard
        </button>
        <button type="button" className="ld-btn" disabled={busy} onClick={onEnd}>
          End turn
        </button>
        <button type="button" className="ld-btn ld-ghost" onClick={() => setBySuit(!bySuit)}>
          Sort by {bySuit ? 'rank' : 'suit'}
        </button>
        <span className="ld-count mono">
          Plays <b>{b.plays}</b> · Discards <b>{b.discs}</b> · Draw <b>{b.draw.length}</b>
        </span>
      </div>

      <div className="ld-lower">
        <details className="ld-panel" open>
          <summary>Hands</summary>
          <table className="ld-table">
            <thead>
              <tr>
                <th>Hand</th>
                <th>Base × Multiplier</th>
              </tr>
            </thead>
            <tbody>
              {HANDS.map(([n, hb, hm]) => (
                <tr key={n} className={score?.name === n ? 'hit' : ''}>
                  <td>{n}</td>
                  <td>
                    {hb} × {hm}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="ld-note">Base = the hand’s base + the ranks of the cards that make the hand. Multiplier = the hand’s multiplier + 1 for each Rune among them. Score = base × multiplier. Each scoring Shield turns its share of the score into block; the rest is damage.</p>
          {score ? <Breakdown s={score} /> : <p className="ld-note">Select cards to see how their score adds up.</p>}
        </details>
        <div className="ld-panel">
          <h3>Suits</h3>
          <div className="ld-suits">
            {SUITS.map((s) => (
              <div key={s.id} className={`s-${s.id}`}>
                <Icon name={s.id} size={20} />
                <span>
                  <b>{s.name}</b>
                  <br />
                  <span className="ld-muted">{s.text}</span>
                </span>
              </div>
            ))}
          </div>
          <h3 className="ld-gap">Log</h3>
          <ol className="ld-log">
            {run.log.slice(0, 8).map((l, i) => (
              <li key={i}>{l}</li>
            ))}
          </ol>
        </div>
      </div>
    </>
  );
}

function sumLine(parts: Part[]) {
  return parts.map((p, i) => `${i ? ' + ' : ''}${p.v}${p.label ? ` ${p.label}` : ''}`).join('');
}

/** Shows how the base, multiplier and total were built, e.g. "4 Pair + 8 + 8 = 20". */
function Breakdown({ s }: { s: Score }) {
  return (
    <dl className="ld-break">
      <div>
        <dt>Base</dt>
        <dd>
          {sumLine(s.baseParts)} = <b>{s.base}</b>
        </dd>
      </div>
      <div>
        <dt>Multiplier</dt>
        <dd>
          {sumLine(s.multParts)} = <b>{s.mult}</b>
        </dd>
      </div>
      {s.timesParts.length > 0 && (
        <div>
          <dt>Then</dt>
          <dd>{s.timesParts.map((p) => `×${p.v} ${p.label}`).join(', ')}</dd>
        </div>
      )}
      <div>
        <dt>Score</dt>
        <dd>
          {s.base} × {fmtMult(s)} = <b>{s.total}</b>
        </dd>
      </div>
      <div>
        <dt>Split</dt>
        <dd>
          {s.shields === 0 ? (
            <>
              no Shields, so all {s.total} is <b className="hit">damage</b>
            </>
          ) : s.shields === s.cards ? (
            <>
              all Shields, so all {s.total} is <b className="blk">block</b>
            </>
          ) : (
            <>
              {s.shields} of {s.cards} cards are Shields: {s.total} × {s.shields}/{s.cards} = <b className="blk">{s.block} block</b>, the other{' '}
              <b className="hit">{s.dmg} damage</b>
            </>
          )}
        </dd>
      </div>
      {s.heal > 0 && (
        <div>
          <dt>Heal</dt>
          <dd>
            {s.herbs} Herb{s.herbs > 1 ? 's' : ''} = <b className="heal">+{s.heal} HP</b>
          </dd>
        </div>
      )}
    </dl>
  );
}

/* ---------- cards ---------- */

function CardView({ card, selected, scoring, onClick, small }: { card: Card; selected?: boolean; scoring?: boolean; onClick?: () => void; small?: boolean }) {
  const label = `${card.r} of ${suitName(card.s)}${card.bonus ? `, +${card.bonus}` : ''}${card.mod ? `, ${MODS[card.mod].name}: ${MODS[card.mod].text}` : ''}`;
  const inner = (
    <>
      <span className="ld-cr mono">{card.r}</span>
      {card.mod && <span className={`ld-mod m-${card.mod}`}>{MODS[card.mod].name}</span>}
      <span className="ld-rank">{card.r}</span>
      <Icon name={card.s} size={small ? 20 : 26} />
      <span className="ld-sn mono">{suitName(card.s)}</span>
      {card.bonus > 0 && <span className="ld-bonus mono">+{card.bonus}</span>}
    </>
  );
  const cls = `ld-card s-${card.s}${scoring ? ' scoring' : ''}${small ? ' small' : ''}${card.mod ? ` has-mod m-${card.mod}` : ''}`;
  return onClick ? (
    <button type="button" className={cls} aria-pressed={selected} aria-label={label} title={label} onClick={onClick}>
      {inner}
    </button>
  ) : (
    <div className={cls} title={label} aria-label={label} role="img">
      {inner}
    </div>
  );
}

function DeckGrid({ cards, onPick }: { cards: Card[]; onPick?: (id: number) => void }) {
  const sorted = [...cards].sort((a, b) => a.s.localeCompare(b.s) || a.r - b.r);
  const mods = cards.filter((c) => c.mod);
  return (
    <>
      <div className="ld-deck">
        {sorted.map((c) => (
          <CardView key={c.id} card={c} small onClick={onPick ? () => onPick(c.id) : undefined} />
        ))}
      </div>
      {!onPick && mods.length > 0 && (
        <ul className="ld-modlist">
          {[...new Set(mods.map((c) => c.mod!))].map((m) => (
            <li key={m}>
              <b>{MODS[m].name}:</b> {MODS[m].text}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/* ---------- other rooms ---------- */

type Act = (fn: (r: Run) => Fx[] | void) => void;

function RelicCard({ id, children }: { id: string; children?: ReactNode }) {
  const r = relicById(id);
  return (
    <div className="ld-relic-card">
      <span className="ld-relic-icon">
        <Icon name={r.icon} size={26} />
      </span>
      <div>
        <b>{r.name}</b>
        <span className="ld-rarity mono">{r.rarity}</span>
        <p className="ld-muted">{r.text}</p>
      </div>
      {children}
    </div>
  );
}

function RewardView({ run, act }: { run: Run; act: Act }) {
  const rw = run.reward!;
  // The pick stays changeable until you confirm it with the button.
  const [picked, setPicked] = useState<number | null>(null);
  const pickedCard = picked === null ? null : rw.cards[picked];
  return (
    <section className="ld-panel ld-room">
      <h3 className="ld-room-title">Victory</h3>
      <p className="ld-muted">You found {rw.gold} gold.</p>
      {rw.relic && (
        <>
          <h4>Relic</h4>
          <RelicCard id={rw.relic}>
            <button type="button" className="ld-btn ld-pri" disabled={rw.relicTaken} onClick={() => act((r) => { takeRelic(r, rw.relic!); r.reward!.relicTaken = true; })}>
              {rw.relicTaken ? 'Taken' : 'Take'}
            </button>
          </RelicCard>
        </>
      )}
      <h4>{rw.cardTaken ? 'Card added to your deck' : 'Pick a card to add to your deck'}</h4>
      <div className="ld-picks">
        {rw.cards.map((c, i) => (
          <div key={c.id} className="ld-pick">
            <CardView card={c} selected={picked === i} onClick={rw.cardTaken ? undefined : () => setPicked(picked === i ? null : i)} />
            {c.mod && <p className="ld-note">{MODS[c.mod].text}</p>}
          </div>
        ))}
      </div>
      <div className="ld-row">
        {rw.cardTaken ? (
          <button type="button" className="ld-btn ld-pri" onClick={() => act(backToMap)}>
            Continue
          </button>
        ) : (
          <>
            <button
              type="button"
              className="ld-btn ld-pri"
              disabled={picked === null}
              onClick={() =>
                act((r) => {
                  takeRewardCard(r, picked!);
                  backToMap(r);
                })
              }
            >
              {picked === null ? 'Pick a card' : `Add the ${pickedCard!.r} of ${suitName(pickedCard!.s)} and continue`}
            </button>
            <button type="button" className="ld-btn" onClick={() => act(backToMap)}>
              Skip the card
            </button>
          </>
        )}
      </div>
    </section>
  );
}

function ShopView({ run, act, onRemove }: { run: Run; act: Act; onRemove: () => void }) {
  const s = run.shop!;
  return (
    <section className="ld-panel ld-room">
      <h3 className="ld-room-title">Wandering Merchant</h3>
      <p className="ld-muted">“Light’s scarce down here. Everything else is for sale.” You have {run.gold} gold.</p>
      <h4>Cards</h4>
      <div className="ld-picks">
        {s.items.map((it, i) =>
          it.card ? (
            <div key={i} className={`ld-pick${it.sold ? ' sold' : ''}`}>
              <CardView card={it.card} />
              {it.card.mod && <p className="ld-note">{MODS[it.card.mod].text}</p>}
              <button type="button" className="ld-btn ld-small" disabled={it.sold || run.gold < it.price} onClick={() => act((r) => buy(r, i))}>
                {it.sold ? 'Sold' : `Buy · ${it.price}`}
              </button>
            </div>
          ) : null,
        )}
      </div>
      <h4>Relics</h4>
      <div className="ld-relic-list">
        {s.items.map((it, i) =>
          it.relic ? (
            <RelicCard key={i} id={it.relic}>
              <button type="button" className="ld-btn ld-small" disabled={it.sold || run.gold < it.price} onClick={() => act((r) => buy(r, i))}>
                {it.sold ? 'Sold' : `Buy · ${it.price}`}
              </button>
            </RelicCard>
          ) : null,
        )}
      </div>
      <h4>Services</h4>
      <div className="ld-row">
        <button type="button" className="ld-btn" disabled={s.removeUsed || run.gold < s.removePrice} onClick={onRemove}>
          {s.removeUsed ? 'Card removed' : `Remove a card · ${s.removePrice}`}
        </button>
        <button type="button" className="ld-btn" disabled={s.healUsed || run.gold < s.healPrice || run.hp >= run.max} onClick={() => act(shopHeal)}>
          {s.healUsed ? 'Healed' : `Heal 20 HP · ${s.healPrice}`}
        </button>
      </div>
      <div className="ld-row ld-gap">
        <button type="button" className="ld-btn ld-pri" onClick={() => act(backToMap)}>
          Leave
        </button>
      </div>
    </section>
  );
}

function CampView({ run, act, onSharpen }: { run: Run; act: Act; onSharpen: () => void }) {
  const c = run.camp!;
  return (
    <section className="ld-panel ld-room">
      <h3 className="ld-room-title">Campfire</h3>
      <p className="ld-muted">The fire pushes back the dark for a while. Choose one.</p>
      {!c.done ? (
        <div className="ld-choices">
          <button type="button" className="ld-choice" onClick={() => act(rest)} disabled={run.hp >= run.max}>
            <Icon name="camp" size={24} />
            <b>Rest</b>
            <span className="ld-muted">Heal {Math.min(restAmount(run), run.max - run.hp)} HP.</span>
          </button>
          <button type="button" className="ld-choice" onClick={onSharpen}>
            <Icon name="blade" size={24} />
            <b>Sharpen</b>
            <span className="ld-muted">Pick a card. It adds +4 to the base whenever it scores.</span>
          </button>
        </div>
      ) : (
        <p>{c.done === 'rest' ? 'You rest and feel stronger.' : 'Your card is sharper now.'}</p>
      )}
      <div className="ld-row ld-gap">
        <button type="button" className={c.done ? 'ld-btn ld-pri' : 'ld-btn'} onClick={() => act(backToMap)}>
          {c.done ? 'Continue' : 'Leave the fire'}
        </button>
      </div>
    </section>
  );
}

function EventView({ run, act }: { run: Run; act: Act }) {
  const ev = run.event!;
  const def = EVENTS.find((e) => e.id === ev.id)!;
  return (
    <section className="ld-panel ld-room">
      <h3 className="ld-room-title">{def.name}</h3>
      <p className="ld-muted">{def.text}</p>
      {!ev.result ? (
        <div className="ld-choices">
          {def.options.map((o, i) => (
            <button type="button" key={i} className="ld-choice" disabled={o.can ? !o.can(run) : false} onClick={() => act((r) => chooseEvent(r, i))}>
              <b>{o.label}</b>
            </button>
          ))}
        </div>
      ) : (
        <>
          <p className="ld-result">{ev.result}</p>
          <div className="ld-row">
            <button type="button" className="ld-btn ld-pri" onClick={() => act(backToMap)}>
              Continue
            </button>
          </div>
        </>
      )}
    </section>
  );
}

function TreasureView({ run, act }: { run: Run; act: Act }) {
  const t = run.treasure!;
  return (
    <section className="ld-panel ld-room">
      <h3 className="ld-room-title">Treasure</h3>
      <p className="ld-muted">An old chest, its lock long rusted through.</p>
      {t.relic ? (
        <RelicCard id={t.relic}>
          <button type="button" className="ld-btn ld-pri" disabled={t.taken} onClick={() => act((r) => { takeRelic(r, t.relic!); r.treasure!.taken = true; })}>
            {t.taken ? 'Taken' : 'Take'}
          </button>
        </RelicCard>
      ) : (
        <p>It is empty.</p>
      )}
      <div className="ld-row ld-gap">
        <button type="button" className={t.taken ? 'ld-btn ld-pri' : 'ld-btn'} onClick={() => act(backToMap)}>
          Continue
        </button>
      </div>
    </section>
  );
}

function EndView({ run, onNew, onTitle }: { run: Run; onNew: () => void; onTitle: () => void }) {
  const won = run.screen === 'won';
  return (
    <section className="ld-panel ld-room ld-end">
      <h3 className="ld-room-title">{won ? 'The Hollow King falls' : 'Your lantern goes out'}</h3>
      <p className="ld-muted">
        {won
          ? 'The crown rolls into the dark and the deep goes quiet. You climb back up into the light.'
          : `The run ends on floor ${floorOf(run)}. The next run starts from the top with a fresh deck.`}
      </p>
      <dl className="ld-summary mono">
        <div>
          <dt>floor</dt>
          <dd>{floorOf(run)}</dd>
        </div>
        <div>
          <dt>fights won</dt>
          <dd>{run.fights}</dd>
        </div>
        <div>
          <dt>deck</dt>
          <dd>{run.deck.length}</dd>
        </div>
        <div>
          <dt>relics</dt>
          <dd>{run.relics.length}</dd>
        </div>
      </dl>
      <div className="ld-row">
        <button type="button" className="ld-btn ld-pri" onClick={onNew}>
          New run
        </button>
        <button type="button" className="ld-btn" onClick={onTitle}>
          Title screen
        </button>
      </div>
    </section>
  );
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  return (
    <dialog ref={ref} className="ld-modal" onClose={onClose} onClick={(e) => e.target === ref.current && onClose()} aria-label={title}>
      <div className="ld-modal-body">
        <div className="ld-modal-head">
          <h3>{title}</h3>
          <button type="button" className="ld-btn ld-small ld-ghost" onClick={onClose}>
            Close
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
