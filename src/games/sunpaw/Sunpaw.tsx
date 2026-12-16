import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactElement, type ReactNode } from 'react';
import { ENEMIES, HANDS, MODS, RELICS, SUITS, enemyById, relicById, type EnemyTier, type Intent, type Mod, type Rarity, type Suit } from './data';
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
  shopHpUp,
  HP_UP,
  depthOf,
  isEndless,
  totalFloor,
  shopRemove,
  takeRelic,
  takeRewardCard,
  type Card,
  type Gain,
  type Fx,
  type Part,
  type Score,
  type LogEntry,
  type Run,
  type Stats,
} from './engine';
import { Icon, iconPath } from './icons';
import { beruArt, EnemySprite, PeddlerSprite, PlayerSprite } from './sprites';
import { faqs, steps } from './help';
import '@fontsource-variable/fredoka';
import './game.css';

type Float = Fx & { key: number };
type Picker = { title: string; note: string; onPick: (id: number) => void } | null;

const suitName = (s: string) => SUITS.find((x) => x.id === s)!.name;
const reduceMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function Sunpaw() {
  const [run, setRun] = useState<Run | null>(() => loadRun());
  const [stats, setStats] = useState<Stats>(() => loadStats());
  const [playing, setPlaying] = useState(false);
  const [sel, setSel] = useState<number[]>([]);
  const [floats, setFloats] = useState<Float[]>([]);
  const [shatters, setShatters] = useState<Float[]>([]);
  const [deckTab, setDeckTab] = useState<'cards' | 'relics'>('cards');
  const [showDeck, setShowDeck] = useState(false);
  const [showGallery, setShowGallery] = useState(false);
  const [picker, setPicker] = useState<Picker>(null);
  const [confirmQuit, setConfirmQuit] = useState(false);
  const [bySuit, setBySuit] = useState(false);
  const [battleEnding, setBattleEnding] = useState(false);
  const runRef = useRef(run);
  runRef.current = run;
  const floatKey = useRef(0);
  const endTimer = useRef<number | null>(null);
  const topRef = useRef<HTMLDivElement>(null);

  useEffect(() => saveRun(run), [run]);
  useEffect(
    () => () => {
      if (endTimer.current) clearTimeout(endTimer.current);
    },
    [],
  );

  // During a run the game fills the screen: the page hides its breadcrumb,
  // How to play, questions and footer (see the page's styles).
  const inRun = playing && !!run;
  useEffect(() => {
    document.documentElement.classList.toggle('ld-playing', inRun);
    if (inRun) window.scrollTo({ top: 0 });
    return () => document.documentElement.classList.remove('ld-playing');
  }, [inRun]);

  // In portrait the fight and the map fit exactly, so the page doesn't scroll at all.
  const locked = inRun && (run?.screen === 'battle' || run?.screen === 'map' || battleEnding);
  useEffect(() => {
    document.documentElement.classList.toggle('ld-locked', locked);
    if (locked) window.scrollTo({ top: 0 });
    return () => document.documentElement.classList.remove('ld-locked');
  }, [locked]);

  // Full screen: hides the site header too, and asks the browser for real
  // full screen where it allows it (not on iPhone, where the CSS alone applies).
  const [focus, setFocus] = useState(() => typeof localStorage !== 'undefined' && localStorage.getItem('sunpaw:focus') === '1');
  useEffect(() => {
    document.documentElement.classList.toggle('ld-focus', inRun && focus);
    try {
      localStorage.setItem('sunpaw:focus', focus ? '1' : '0');
    } catch {}
    return () => document.documentElement.classList.remove('ld-focus');
  }, [inRun, focus]);
  useEffect(() => {
    // Leaving browser full screen with Esc or a gesture leaves focus mode too.
    const on = () => !document.fullscreenElement && setFocus((f) => (f && fsAsked.current ? false : f));
    document.addEventListener('fullscreenchange', on);
    return () => document.removeEventListener('fullscreenchange', on);
  }, []);
  const fsAsked = useRef(false);
  function toggleFocus() {
    const next = !focus;
    setFocus(next);
    const el = document.documentElement;
    if (next && el.requestFullscreen && !document.fullscreenElement) {
      fsAsked.current = true;
      el.requestFullscreen().catch(() => (fsAsked.current = false));
    } else if (!next && document.fullscreenElement) {
      fsAsked.current = false;
      document.exitFullscreen().catch(() => {});
    }
  }



  /** Apply a rule from engine.ts to a copy of the run. */
  function act(fn: (r: Run) => Fx[] | void) {
    const prev = runRef.current;
    if (!prev) return;
    const next = structuredClone(prev);
    const fx = fn(next);
    const enemyDied =
      prev.screen === 'battle' &&
      (next.screen === 'reward' || next.screen === 'won') &&
      next.battle != null &&
      next.battle.enemy.hp <= 0;
    runRef.current = next;
    setRun(next);
    if (enemyDied) {
      if (endTimer.current) clearTimeout(endTimer.current);
      setBattleEnding(true);
      endTimer.current = window.setTimeout(
        () => {
          endTimer.current = null;
          setBattleEnding(false);
        },
        reduceMotion() ? 0 : 650,
      );
    }
    if (next.screen !== prev.screen) {
      setSel([]);
      if (next.screen === 'over' || next.screen === 'won') {
        const s = isEndless(next)
          ? { ...stats, bestEndless: Math.max(stats.bestEndless ?? 0, next.best) }
          : { ...stats, bestFloor: Math.max(stats.bestFloor, next.best), wins: stats.wins + (next.screen === 'won' ? 1 : 0) };
        setStats(s);
        saveStats(s);
      }
      window.scrollTo({ top: 0, behavior: reduceMotion() ? 'auto' : 'smooth' });
    }
    if (fx && fx.length) {
      const add = fx.filter((f) => f.kind !== 'shatter').map((f) => ({ ...f, key: floatKey.current++ }));
      setFloats((fl) => [...fl, ...add]);
      setTimeout(() => setFloats((fl) => fl.filter((f) => !add.includes(f))), 1000);
      // A shattered glass card gets its own, longer effect over the screen.
      const broke = fx.filter((f) => f.kind === 'shatter' && f.card).map((f) => ({ ...f, key: floatKey.current++ }));
      if (broke.length) {
        setShatters((sh) => [...sh, ...broke]);
        setTimeout(() => setShatters((sh) => sh.filter((f) => !broke.includes(f))), 2200);
      }
    }
  }

  function startNew(mode: 'story' | 'endless' = run?.mode ?? 'story') {
    const r = newRun(Date.now(), mode);
    const s = { ...stats, runs: stats.runs + 1 };
    setStats(s);
    saveStats(s);
    runRef.current = r;
    setRun(r);
    setSel([]);
    if (endTimer.current) clearTimeout(endTimer.current);
    setBattleEnding(false);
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
    return (
      <Title run={run} stats={stats} onNew={() => startNew('story')} onEndless={() => startNew('endless')} onContinue={() => setPlaying(true)} onGallery={() => setShowGallery(true)}>
        {showGallery && <Gallery run={run} onClose={() => setShowGallery(false)} />}
      </Title>
    );
  }

  const inBattle = run.screen === 'battle' || battleEnding;

  // In a fight: how many cards are left to draw, and which deck cards are out of the draw pile.
  const pile =
    inBattle && run.battle
      ? (() => {
          const inDraw = new Set(run.battle.draw.map((c) => c.id));
          return { left: run.battle.draw.length, drawn: new Set(run.deck.filter((c) => !inDraw.has(c.id)).map((c) => c.id)) };
        })()
      : null;

  return (
    <div className={`ld ld-fit${inBattle || run.screen === 'map' ? ' ld-fill' : ''}`} ref={topRef}>
      <div className="ld-top">
        <div className="ld-stats">
          <span className="ld-stat" title="Health">
            <Icon name="heart" size={15} />
            <b>{run.hp}</b>
            <span className="ld-max">/{run.max}</span>
          </span>
          <span className="ld-stat" title="Gold">
            <Icon name="gold" size={15} />
            <b>{run.gold}</b>
          </span>
          {isEndless(run) && (
            <span className="ld-stat" title={`Endless: depth ${depthOf(run) + 1}`}>
              D<b>{depthOf(run) + 1}</b>
            </span>
          )}
          <span className="ld-stat" title={`Floor ${floorOf(run) || 0} of ${FLOORS}`}>
            F<b>{floorOf(run) || 0}</b>
            <span className="ld-max">/{FLOORS}</span>
          </span>
        </div>
        <div className="ld-top-actions">
          <button
            type="button"
            className="ld-icon-btn ld-deck-btn"
            onClick={() => {
              setDeckTab('cards');
              setShowDeck(true);
            }}
            aria-label={pile ? `Your deck: ${pile.left} of ${run.deck.length} cards left to draw` : `Your deck, ${run.deck.length} cards`}
          >
            <Icon name="deck" size={17} />
            <span className="mono">{pile ? `${pile.left}/${run.deck.length}` : run.deck.length}</span>
          </button>
          <button type="button" className="ld-icon-btn" onClick={() => setConfirmQuit(true)} aria-label="Menu">
            <Icon name="menu" size={18} />
          </button>
        </div>
      </div>

      {shatters.map((f, i) => (
        <div key={f.key} className="ld-shatter" role="status" style={{ marginTop: i * 40 }}>
          <div className="ld-shatter-card">
            <span className="ld-shard a">
              <CardView card={f.card!} />
            </span>
            <span className="ld-shard b" aria-hidden="true">
              <CardView card={f.card!} />
            </span>
          </div>
          <b>{f.text}</b>
        </div>
      ))}
      {run.screen === 'map' && <MapView run={run} onEnter={(id) => act((r) => enterNode(r, id))} />}
      {inBattle && (
        <BattleView
          run={run}
          sel={sel}
          setSel={setSel}
          floats={floats}
          bySuit={bySuit}
          setBySuit={setBySuit}
          dying={battleEnding}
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
      {run.screen === 'reward' && !battleEnding && <RewardView run={run} act={act} />}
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
      {(run.screen === 'over' || run.screen === 'won') && !battleEnding && (
        <EndView run={run} onNew={() => startNew(run.mode ?? 'story')} onTitle={() => setPlaying(false)} />
      )}

      {showDeck && (
        <Modal
          title={pile ? `Your deck · ${pile.left} of ${run.deck.length} left to draw` : `Your deck · ${run.deck.length} cards`}
          onClose={() => setShowDeck(false)}
          top={
            <>
              <div className="ld-tabs" role="tablist">
                <button type="button" role="tab" className="ld-tab" aria-selected={deckTab === 'cards'} onClick={() => setDeckTab('cards')}>
                  Cards {run.deck.length}
                </button>
                <button type="button" role="tab" className="ld-tab" aria-selected={deckTab === 'relics'} onClick={() => setDeckTab('relics')}>
                  Relics {run.relics.length}
                </button>
              </div>
              {deckTab === 'cards' && pile && <p className="ld-muted">Faded cards are in your hand or already used. When the draw pile runs out, they’re shuffled back in.</p>}
            </>
          }
        >
          {deckTab === 'cards' ? (
            <DeckGrid cards={run.deck} drawn={pile?.drawn} />
          ) : run.relics.length ? (
            <div className="ld-relic-list">
              {run.relics.map((id) => (
                <RelicCard key={id} id={id} />
              ))}
            </div>
          ) : (
            <p className="ld-muted">No relics yet. Elites, honey pots, the peddler and some curious spots give them.</p>
          )}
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
      {showGallery && <Gallery run={run} onClose={() => setShowGallery(false)} />}
      {confirmQuit && (
        <Modal title="Menu" onClose={() => setConfirmQuit(false)}>
          <p className="ld-muted">Your run is saved on this device. You can leave and pick it up later.</p>
          <button
            type="button"
            className="ld-menu-link"
            onClick={() => {
              setConfirmQuit(false);
              setShowGallery(true);
            }}
          >
            <Icon name="deck" size={17} />
            <span>
              <b>Gallery</b>
              <span className="ld-muted">Every card, enhancement, relic, enemy and hand</span>
            </span>
          </button>
          <details className="ld-help">
            <summary>How to play</summary>
            <ol className="ld-help-steps">
              {steps.map((st) => (
                <li key={st.title}>
                  <b>{st.title}.</b> {st.body}
                </li>
              ))}
            </ol>
            {faqs.map((f) => (
              <details key={f.q} className="ld-help-q">
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </details>
          <div className="ld-row">
            <button
              type="button"
              className="ld-btn"
              onClick={() => {
                setConfirmQuit(false);
                toggleFocus();
              }}
            >
              <Icon name={focus ? 'shrink' : 'expand'} size={16} />
              {focus ? 'Exit full screen' : 'Full screen'}
            </button>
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

function SunPawMark() {
  return (
    <svg className="ld-logo-mark" viewBox="0 0 32 32" aria-hidden="true">
      <g stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <path d="M16 2v3M16 27v3M2 16h3M27 16h3M6 6l2 2M24 24l2 2M26 6l-2 2M8 24l-2 2" />
      </g>
      <g fill="currentColor">
        <ellipse cx="16" cy="20" rx="6.2" ry="5" />
        <ellipse cx="10" cy="13.5" rx="2.4" ry="3" />
        <ellipse cx="15" cy="11.5" rx="2.4" ry="3.2" />
        <ellipse cx="20" cy="12" rx="2.4" ry="3.2" />
        <ellipse cx="23.2" cy="16" rx="2.2" ry="2.8" />
      </g>
    </svg>
  );
}

function Title({ run, stats, onNew, onEndless, onContinue, onGallery, children }: { run: Run | null; stats: Stats; onNew: () => void; onEndless: () => void; onContinue: () => void; onGallery: () => void; children?: ReactNode }) {
  return (
    <div className="ld ld-title">
      <div className="ld-title-art" role="img" aria-label="Beru the baby sun bear facing the Rat King across a golden-lit sewer." />
      <div className="ld-title-body">
        <h2 className="ld-logo">
          Sunpaw
          <SunPawMark />
        </h2>
        <p className="ld-muted">One baby sun bear, twelve floors of sewer, forty cards. Play poker hands to win back the town’s honey from the Rat King.</p>
        <div className="ld-row">
          {run && (
            <button type="button" className="ld-btn ld-pri" onClick={onContinue}>
              Continue · {isEndless(run) ? `endless, depth ${depthOf(run) + 1} floor ${floorOf(run) || 1}` : `floor ${floorOf(run) || 1}`}
            </button>
          )}
          <button type="button" className={run ? 'ld-btn' : 'ld-btn ld-pri'} onClick={onNew}>
            {run ? 'New run' : 'Start a run'}
          </button>
          <button type="button" className="ld-btn" onClick={onEndless}>
            Endless run
          </button>
          <button type="button" className="ld-btn" onClick={onGallery}>
            Gallery
          </button>
        </div>
        <p className="ld-note">Endless: after the Rat King a deeper, harder sewer begins. The peddler also sells max HP. How deep can you go?</p>
        {run && <p className="ld-note">Starting a new run replaces the saved one.</p>}
        {stats.runs > 0 && (
          <p className="ld-note mono">
            runs {stats.runs} · wins {stats.wins} · deepest floor {stats.bestFloor}
            {stats.bestEndless ? ` · endless best ${endlessLabel(stats.bestEndless)}` : ''}
          </p>
        )}
      </div>
      {children}
    </div>
  );
}

/** e.g. 27 floors -> "depth 3, floor 3". */
const endlessLabel = (total: number) => `depth ${Math.floor((total - 1) / FLOORS) + 1}, floor ${((total - 1) % FLOORS) + 1}`;

/* ---------- map ---------- */

const NODE_NAMES: Record<string, string> = {
  fight: 'Fight',
  elite: 'Elite',
  event: 'Curious spot',
  camp: 'Nap spot',
  shop: 'Peddler',
  treasure: 'Honey pot',
  boss: 'The Rat King',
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
  const here = run.path.length ? run.map[run.path[run.path.length - 1]] : null;
  const curFloor = here?.floor ?? 0;
  const nextFloor = can.length ? run.map[can[0]].floor : curFloor + 1;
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
        <p className="ld-muted">{run.path.length ? 'Pick one of the glowing spots to go deeper.' : 'Pick a spot on the first floor to begin.'}</p>
      </div>
      <div className="ld-map" ref={wrap}>
        <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label="Sewer map">
          {Array.from({ length: FLOORS }, (_, i) => i + 1).map((f) => {
            const y = (FLOORS - f) * ROW + 44;
            return (
              <g key={`floor-${f}`} className={`ld-floor-guide${f === curFloor ? ' here' : ''}`} aria-hidden="true">
                <line x1={26} y1={y} x2={374} y2={y} />
                <text x={396} y={y + 4} textAnchor="end">
                  F{String(f).padStart(2, '0')}
                </text>
              </g>
            );
          })}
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
            const isHere = here?.id === n.id;
            const far = !visited && !open && n.floor > nextFloor;
            const r = n.type === 'boss' ? 26 : 19;
            const label = `${NODE_NAMES[n.type]}, floor ${n.floor}${visited ? ', visited' : open ? ', open' : ''}`;
            return (
              <g
                key={n.id}
                className={`ld-node t-${n.type}${visited ? ' visited' : ''}${open ? ' can' : ''}${isHere ? ' ld-here' : ''}${far ? ' ld-far' : ''}`}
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
                {isHere && (
                  <g className="ld-where" aria-hidden="true">
                    <circle cx={r * 0.72} cy={-r * 0.72} r={12} className="ld-where-bg" />
                    <image href={beruArt} x={r * 0.72 - 10} y={-r * 0.72 - 10} width={20} height={20} preserveAspectRatio="xMidYMid meet" />
                  </g>
                )}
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

/** What the picked hand will do, drawn like an enemy intent. */
function ScoreIntent({ s }: { s: Score }) {
  const parts: ReactElement[] = [];
  const plain = s.dmg - s.pierce;
  if (plain > 0) parts.push(<span key="a" className="hit"><Icon name="atk" size={15} />{plain}</span>);
  if (s.pierce > 0) parts.push(<span key="p" className="pierce"><Icon name="pierce" size={15} />{s.pierce}</span>);
  if (s.block > 0) parts.push(<span key="b" className="blk"><Icon name="blk" size={15} />{s.block}</span>);
  if (s.heal > 0) parts.push(<span key="h" className="heal"><Icon name="heal" size={15} />{s.heal}</span>);
  if (s.bleed > 0) parts.push(<span key="l" className="hit"><Icon name="bleed" size={15} />{s.bleed}</span>);
  if (s.gold > 0) parts.push(<span key="g" className="buf"><Icon name="gold" size={15} />{s.gold}</span>);
  return <>{parts}</>;
}

function describeScore(s: Score) {
  const out: string[] = [];
  if (s.dmg - s.pierce > 0) out.push(`${s.dmg - s.pierce} damage`);
  if (s.pierce > 0) out.push(`${s.pierce} piercing damage that ignores block`);
  if (s.block > 0) out.push(`${s.block} block`);
  if (s.heal > 0) out.push(`heal ${s.heal}`);
  if (s.bleed > 0) out.push(`${s.bleed} bleed`);
  if (s.gold > 0) out.push(`${s.gold} gold`);
  return `This hand: ${out.join(', ') || 'nothing'}.`;
}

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
  if (m.pierce) parts.push(<span key="p" className="hit" title="Ignores your block"><Icon name="fang" size={15} />{m.pierce}</span>);
  if (m.shred) parts.push(<span key="x" className="deb" title="Removes your block first"><Icon name="shred" size={15} />Shred</span>);
  if (m.weak) parts.push(<span key="w" className="deb"><Icon name="weak" size={15} />Weak</span>);
  if (m.frail) parts.push(<span key="f" className="deb"><Icon name="frail" size={15} />Frail</span>);
  if (m.dim) parts.push(<span key="d" className="deb"><Icon name="dim" size={15} />Dim</span>);
  return <>{parts}</>;
}

/** What a status does, for the info cards. */
const STATUS_TEXT: Record<string, string> = {
  block: 'Soaks up incoming damage. Yours lasts until your next turn; an enemy’s lasts until its next move.',
  strength: 'Adds this much damage to every hit, for the rest of the fight. It stacks.',
  bleed: 'Takes this much damage at the start of its turn, then bleed drops by 1.',
  weak: 'Your hands score ×0.75 for this many more turns.',
  frail: 'Your Shields give 25% less block for this many more turns.',
  dim: 'Your eyes are dusty: you hold 1 fewer card next turn.',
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
  if (m.shred) out.push('shred all your block');
  if (m.pierce) out.push(`deal ${m.pierce} that ignores your block`);
  if (m.weak) out.push(`make you weak for ${m.weak} turns (score ×0.75)`);
  if (m.frail) out.push(`make you frail for ${m.frail} turns (25% less block)`);
  if (m.dim) out.push('dim your sight (draw 1 fewer card)');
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
    (b.frail ?? 0) > 0 && { key: 'frail', label: 'Frail', value: b.frail!, cls: 'deb', icon: 'frail' },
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
  const [lag, setLag] = useState(hp);
  useEffect(() => {
    if (hp >= lag) {
      setLag(hp);
      return;
    }
    const t = setTimeout(() => setLag(hp), 420);
    return () => clearTimeout(t);
  }, [hp, lag]);
  const low = hp / max <= 0.3;
  return (
    <div className={`ld-hp${low ? ' low' : ''}`} role="meter" aria-valuenow={hp} aria-valuemin={0} aria-valuemax={max} aria-label="Health">
      <i className="ld-hp-lag" style={{ width: `${(100 * lag) / max}%` }} />
      <i className="ld-hp-fill" style={{ width: `${(100 * hp) / max}%` }} />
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
  dying: boolean;
  onPlay: () => void;
  onDiscard: () => void;
  onEnd: () => void;
}) {
  const { run, sel, setSel, floats, bySuit, setBySuit, dying, onPlay, onDiscard, onEnd } = props;
  const b = run.battle!;
  const e = b.enemy;
  const def = enemyById(e.id);
  const intent = intentOf(run);
  const chosen = b.hand.filter((c) => sel.includes(c.id));
  const score = useMemo(() => scoreHand(run, chosen), [run, sel]); // eslint-disable-line react-hooks/exhaustive-deps
  const scoring = new Set(score?.scoring ?? []);
  const hand = [...b.hand].sort((a, c) => (bySuit ? a.s.localeCompare(c.s) || a.r - c.r : a.r - c.r || a.s.localeCompare(c.s)));
  const busy = b.plays === 0 || dying;
  const prevHp = useRef({ p: run.hp, e: e.hp });
  const [shake, setShake] = useState<'p' | 'e' | null>(null);
  const [lunge, setLunge] = useState<'p' | 'e' | null>(null);
  const [played, setPlayed] = useState<{ card: Card; key: number }[]>([]);
  const playedKey = useRef(0);
  const wide = useMedia('(min-width: 1000px)');
  const [tab, setTab] = useState<Tab>('score');
  const [sheet, setSheet] = useState(false);
  const openInfo = (t: Tab) => {
    setTab(t);
    if (!wide) setSheet(true);
  };
  useEffect(() => {
    let hit: 'p' | 'e' | null = null;
    if (e.hp < prevHp.current.e) hit = 'e';
    else if (run.hp < prevHp.current.p) {
      hit = 'p';
      setLunge('e');
    }
    prevHp.current = { p: run.hp, e: e.hp };
    if (!hit) return;
    setShake(hit);
    const t = setTimeout(() => {
      setShake(null);
      setLunge((w) => (w === 'e' ? null : w));
    }, 420);
    return () => clearTimeout(t);
  }, [run.hp, e.hp]);

  const toggle = (id: number) => {
    if (busy) return;
    if (sel.includes(id)) setSel(sel.filter((x) => x !== id));
    else if (sel.length < 5) setSel([...sel, id]);
  };

  const playNow = () => {
    if (!score || !b.plays || busy) return;
    const shown = chosen.map((c) => ({ card: c, key: playedKey.current++ }));
    setPlayed(shown);
    setLunge('p');
    window.setTimeout(() => setLunge((w) => (w === 'p' ? null : w)), 420);
    window.setTimeout(() => setPlayed((list) => list.filter((x) => !shown.includes(x))), 700);
    onPlay();
  };

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      const t = ev.target as HTMLElement;
      if (t.closest('input, textarea, select, dialog')) return;
      if (ev.key === 'Enter' && sel.length && b.plays && !t.closest('button')) playNow();
      else if (ev.key.toLowerCase() === 'd' && sel.length && b.discs) onDiscard();
      else if (ev.key.toLowerCase() === 'e' && !busy) onEnd();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const size = handSize(run);
  const empty = Math.max(0, size - hand.length);
  const dimSlots = Math.min(empty, b.dimmed ?? 0);

  return (
    <div className="ld-fight">
      <div className="ld-fight-main">
        <section className="ld-stage">
          <div className="ld-chips">
          {score ? (
            <button type="button" className="ld-intent ld-mine" onClick={() => openInfo('score')} aria-label={`${describeScore(score)} Show how the score adds up.`} title={describeScore(score)}>
              <ScoreIntent s={score} />
            </button>
          ) : (
            <span />
          )}
          <button type="button" className="ld-intent" onClick={() => openInfo('enemy')} title={describeIntent(intent, e.str)} aria-label={`${describeIntent(intent, e.str)} Show all its moves.`}>
            <IntentView m={intent} str={e.str} />
          </button>
          </div>
          <div className={`ld-ent ld-player${shake === 'p' ? ' shake' : ''}${lunge === 'p' ? ' ld-lunge' : ''}${b.blk > 0 ? ' has-block' : ''}`}>
            <button type="button" className="ld-ent-btn" onClick={() => openInfo('you')} aria-label="Beru the sun bear: show your effects">
              <span className="ld-sprite">
                <PlayerSprite />
              </span>
              <span className="ld-name">Beru</span>
            </button>
            <Bar hp={run.hp} max={run.max} />
            <button type="button" className="ld-ent-stats mono" onClick={() => openInfo('you')} aria-label="Show your effects">
              <span>
                {run.hp}/{run.max}
              </span>
              {b.blk > 0 && (
                <span className="blk">
                  <Icon name="blk" size={13} />
                  {b.blk}
                </span>
              )}
              {b.weak > 0 && (
                <span className="deb" title="Weak: your score is ×0.75">
                  <Icon name="weak" size={13} />
                  {b.weak}
                </span>
              )}
              {(b.frail ?? 0) > 0 && (
                <span className="deb" title="Frail: Shields give 25% less block">
                  <Icon name="frail" size={13} />
                  {b.frail}
                </span>
              )}
              {b.dim > 0 && (
                <span className="deb" title="Dim: draw 1 fewer card next turn">
                  <Icon name="dim" size={13} />
                </span>
              )}
            </button>
            <Floats list={floats} target="player" />
          </div>
          <div className={`ld-ent ld-enemy ld-${def.tier}${shake === 'e' ? ' shake' : ''}${lunge === 'e' ? ' ld-lunge' : ''}${e.blk > 0 ? ' has-block' : ''}${dying ? ' ld-dying' : ''}`}>
            <button type="button" className="ld-ent-btn" onClick={() => openInfo('enemy')} aria-label={`${def.name}: show its moves and effects`}>
              <span className="ld-sprite">
                <EnemySprite id={e.id} name={def.name} />
              </span>
              <span className="ld-name">{def.name}</span>
            </button>
            <Bar hp={e.hp} max={e.max} />
            <button type="button" className="ld-ent-stats mono" onClick={() => openInfo('enemy')} aria-label="Show the enemy's effects">
              <span>
                {e.hp}/{e.max}
              </span>
              {e.blk > 0 && (
                <span className="blk">
                  <Icon name="blk" size={13} />
                  {e.blk}
                </span>
              )}
              {e.str > 0 && (
                <span className="buf" title="Strength: adds to each hit">
                  <Icon name="str" size={13} />
                  {e.str}
                </span>
              )}
              {e.bleed > 0 && (
                <span className="hit" title="Bleed: takes this much damage at the start of its turn">
                  <Icon name="bleed" size={13} />
                  {e.bleed}
                </span>
              )}
            </button>
            <Floats list={floats} target="enemy" />
          </div>
        </section>

        <section className="ld-score" aria-live="polite">
          <div className="ld-score-text">
            <div className="ld-hand-name">{score ? score.name : 'Pick cards'}</div>
            {!score && <div className="ld-split">Up to 5 of your {size}</div>}
          </div>
          <div className="ld-calc mono">
            <span className="ld-chip">{score?.base ?? 0}</span>×<span className={`ld-chip ld-mult${score && fmtMult(score).length > 3 ? " ld-long" : ""}`}>{score ? fmtMult(score) : 0}</span>
          </div>
          <span className="ld-total" key={score?.total ?? 0}>
            {score?.total ?? 0}
          </span>
          <button type="button" className="ld-icon-btn ld-info-btn" onClick={() => openInfo('score')} aria-label="How the score adds up, hands and suits">
            <Icon name="info" size={19} />
          </button>
        </section>

        <div className="ld-hand" style={{ ['--n' as string]: Math.max(size, hand.length), ['--half' as string]: Math.ceil(Math.max(size, hand.length) / 2) }}>
          {hand.map((c, i) => (
            <CardView key={c.id} card={c} selected={sel.includes(c.id)} scoring={scoring.has(c.id)} index={i} onClick={() => toggle(c.id)} />
          ))}
          {Array.from({ length: empty }, (_, i) =>
            i < dimSlots ? (
              <span key={`e${i}`} className="ld-slot dim" title="Dimmed: one fewer card this turn" role="img" aria-label="Dimmed: one fewer card this turn">
                <Icon name="dim" size={16} />
                <span>dim</span>
              </span>
            ) : (
              <span key={`e${i}`} className="ld-slot" aria-hidden="true" />
            ),
          )}
        </div>

        <div className="ld-actions">
          <button type="button" className="ld-btn ld-sq" onClick={() => setBySuit(!bySuit)} aria-label={`Sort by ${bySuit ? 'rank' : 'suit'}`} title={`Sort by ${bySuit ? 'rank' : 'suit'}`}>
            <Icon name="sort" size={19} />
          </button>
          <button type="button" className="ld-btn" disabled={busy} onClick={onEnd}>
            End turn<small className="ld-hide-sm">enemy acts</small>
          </button>
          <button type="button" className="ld-btn ld-pri" disabled={!score || !b.plays || dying} onClick={playNow}>
            Play hand<small>{b.plays} left</small>
          </button>
          <button type="button" className="ld-btn" disabled={!sel.length || !b.discs || busy} onClick={onDiscard}>
            Discard<small>{b.discs} left</small>
          </button>
        </div>
      </div>

      {wide ? (
        <aside className="ld-side" aria-label="Details">
          <InfoTabs run={run} score={score} tab={tab} setTab={setTab} />
        </aside>
      ) : (
        sheet && (
          <Sheet title="Details" onClose={() => setSheet(false)}>
            <InfoTabs run={run} score={score} tab={tab} setTab={setTab} />
          </Sheet>
        )
      )}
      {played.length > 0 && (
        <div className="ld-played" style={{ ['--n' as string]: played.length }} aria-hidden="true">
          {played.map((p, i) => (
            <span key={p.key} className="ld-ghost" style={{ ['--i' as string]: i, ['--off' as string]: i - (played.length - 1) / 2 }}>
              <CardView card={p.card} small />
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

type Tab = 'score' | 'enemy' | 'you' | 'log';
const TABS: [Tab, string][] = [
  ['score', 'Score'],
  ['enemy', 'Enemy'],
  ['you', 'You'],
  ['log', 'Log'],
];

/** The details that used to sit under the fight: score breakdown, hands, suits, enemy moves, your effects and the log. */
function InfoTabs({ run, score, tab, setTab }: { run: Run; score: Score | null; tab: Tab; setTab: (t: Tab) => void }) {
  const def = enemyById(run.battle!.enemy.id);
  return (
    <>
      <div className="ld-tabs" role="tablist">
        {TABS.map(([id, label]) => (
          <button key={id} type="button" role="tab" className="ld-tab" aria-selected={tab === id} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>
      <div role="tabpanel" className="ld-tabpanel">
        {tab === 'score' && (
          <>
            {score ? <Breakdown s={score} /> : <p className="ld-note">Pick cards to see how their score adds up.</p>}
            <table className="ld-table">
              <thead>
                <tr>
                  <th>Hand</th>
                  <th>Base × Mult</th>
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
            <p className="ld-note">Base = the hand’s base + the ranks of the cards that make the hand. Multiplier = the hand’s multiplier + 1 for each Blade among them. Score = base × multiplier. Each scoring Shield takes its share of the score and turns half of it into block; the rest is damage, and Rune shares ignore the enemy’s block.</p>
            <div className="ld-suits ld-gap">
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
          </>
        )}
        {tab === 'enemy' && (
          <>
            <div className="ld-info-head">
              <span className="ld-info-avatar">
                <EnemySprite id={def.id} name={def.name} />
              </span>
              <h4 className="ld-info-title">{def.name}</h4>
            </div>
            <EnemyInfo run={run} />
          </>
        )}
        {tab === 'you' && (
          <>
            <div className="ld-info-head">
              <span className="ld-info-avatar">
                <PlayerSprite />
              </span>
              <h4 className="ld-info-title">Beru</h4>
            </div>
            <PlayerInfo run={run} />
          </>
        )}
        {tab === 'log' && <FightLog entries={run.log} />}
      </div>
    </>
  );
}

const LOG_ICON: Record<LogEntry['kind'], string> = { play: 'deck', enemy: 'elite', info: 'info', win: 'crown', lose: 'heart', pop: 'drop' };

/** The fight log, newest first, grouped by turn. Each line shows what happened and its numbers as chips. */
function FightLog({ entries }: { entries: (string | LogEntry)[] }) {
  const list = entries.map((e): LogEntry => (typeof e === 'string' ? { kind: 'info', text: e } : e));
  if (!list.length) return <p className="ld-muted">Nothing has happened yet.</p>;
  const groups: { turn?: number; items: LogEntry[] }[] = [];
  for (const e of list) {
    const last = groups[groups.length - 1];
    if (last && last.turn === e.turn) last.items.push(e);
    else groups.push({ turn: e.turn, items: [e] });
  }
  return (
    <div className="ld-log">
      {groups.map((g, gi) => (
        <section key={gi} className="ld-log-group">
          {g.turn ? <h5 className="ld-log-turn mono">Turn {g.turn}</h5> : gi > 0 && <hr className="ld-log-sep" />}
          <ul>
            {g.items.map((e, i) => (
              <li key={i} className={`ld-log-row k-${e.kind}`}>
                <span className="ld-log-ico">
                  <Icon name={LOG_ICON[e.kind]} size={15} />
                </span>
                <span className="ld-log-text">
                  <b>{e.text}</b>
                  {e.sub && <small className="mono">{e.sub}</small>}
                </span>
                <span className="ld-log-chips">
                  {e.dmg ? <span className="hit"><Icon name="atk" size={13} />{e.dmg}</span> : null}
                  {e.blk ? <span className="blk"><Icon name="blk" size={13} />{e.blk}</span> : null}
                  {e.heal ? <span className="heal"><Icon name="heal" size={13} />{e.heal}</span> : null}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function useMedia(q: string) {
  const [m, setM] = useState(() => typeof matchMedia !== 'undefined' && matchMedia(q).matches);
  useEffect(() => {
    const mq = matchMedia(q);
    const on = () => setM(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [q]);
  return m;
}

/** A bottom sheet for phones. Close it with the X, a tap outside, Escape, or by
 *  swiping down: on the handle at any time, or on the content once it is scrolled to the top. */
function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
    let y0: number | null = null;
    let dy = 0;
    let t0 = 0;
    let armed = false;
    const start = (y: number, fromGrab: boolean) => {
      y0 = y;
      dy = 0;
      t0 = Date.now();
      armed = fromGrab || d.scrollTop <= 0;
    };
    const move = (y: number, ev: Event) => {
      if (y0 == null) return;
      const dist = y - y0;
      if (!armed) {
        // Scrolled down: let it scroll, and start dragging once it reaches the top.
        if (d.scrollTop <= 0 && dist > 0) {
          armed = true;
          y0 = y;
        }
        return;
      }
      if (dist <= 0 && !dy) {
        armed = d.scrollTop <= 0;
        return;
      }
      dy = Math.max(0, dist);
      if (ev.cancelable) ev.preventDefault();
      d.classList.add('drag');
      d.style.transform = `translateY(${dy}px)`;
    };
    const end = () => {
      if (y0 == null) return;
      const v = dy / Math.max(1, Date.now() - t0);
      d.classList.remove('drag');
      d.style.transform = '';
      if (dy > 110 || (dy > 30 && v > 0.5)) close.current();
      y0 = null;
      dy = 0;
      armed = false;
    };
    const ts = (ev: TouchEvent) => start(ev.touches[0].clientY, !!(ev.target as HTMLElement).closest('.ld-grab'));
    const tm = (ev: TouchEvent) => move(ev.touches[0].clientY, ev);
    d.addEventListener('touchstart', ts, { passive: true });
    d.addEventListener('touchmove', tm, { passive: false });
    d.addEventListener('touchend', end);
    d.addEventListener('touchcancel', end);
    const g = d.querySelector<HTMLElement>('.ld-grab')!;
    const pd = (ev: PointerEvent) => {
      if (ev.pointerType === 'touch') return;
      g.setPointerCapture(ev.pointerId);
      start(ev.clientY, true);
    };
    const pm = (ev: PointerEvent) => ev.pointerType !== 'touch' && move(ev.clientY, ev);
    const pu = (ev: PointerEvent) => ev.pointerType !== 'touch' && end();
    g.addEventListener('pointerdown', pd);
    g.addEventListener('pointermove', pm);
    g.addEventListener('pointerup', pu);
    return () => {
      d.removeEventListener('touchstart', ts);
      d.removeEventListener('touchmove', tm);
      d.removeEventListener('touchend', end);
      d.removeEventListener('touchcancel', end);
      g.removeEventListener('pointerdown', pd);
      g.removeEventListener('pointermove', pm);
      g.removeEventListener('pointerup', pu);
    };
  }, []);
  return (
    <dialog ref={ref} className="ld-sheet" onClose={onClose} onClick={(e) => e.target === ref.current && onClose()} aria-label={title}>
      <div className="ld-sheet-body">
        <div className="ld-grab" aria-hidden="true" />
        <div className="ld-modal-head">
          <h3>{title}</h3>
          <button type="button" className="ld-icon-btn ld-x" onClick={onClose} aria-label="Close">
            <Icon name="close" size={18} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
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
              all Shields: half of {s.total} is <b className="blk">{s.block} block</b>
            </>
          ) : (
            <>
              {s.shields} of {s.cards} cards are Shields: half of {s.total} × {s.shields}/{s.cards} = <b className="blk">{s.block} block</b>, the other{' '}
              <b className="hit">{s.dmg} damage</b>
            </>
          )}
        </dd>
      </div>
      {s.pierce > 0 && (
        <div>
          <dt>Pierce</dt>
          <dd>
            {s.runes} of {s.cards} cards are Runes: {s.total} × {s.runes}/{s.cards} = <b className="hit">{s.pierce} damage</b> ignores the enemy’s block
          </dd>
        </div>
      )}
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

function CardView({ card, selected, scoring, onClick, small, faded, index }: { card: Card; selected?: boolean; scoring?: boolean; onClick?: () => void; small?: boolean; faded?: boolean; index?: number }) {
  const label = `${card.r} of ${suitName(card.s)}${card.bonus ? `, +${card.bonus}` : ''}${card.mod ? `, ${MODS[card.mod].name}: ${MODS[card.mod].text}` : ''}`;
  const style = index != null ? ({ ['--i' as string]: index } as CSSProperties) : undefined;
  const inner = (
    <>
      <span className="ld-cr mono" aria-hidden="true">
        {card.r}
        <Icon name={card.s} size={small ? 8 : 10} />
      </span>
      {card.mod && <span className={`ld-mod m-${card.mod}`}>{MODS[card.mod].name}</span>}
      <span className="ld-rank">{card.r}</span>
      <Icon name={card.s} size={small ? 20 : 26} />
      <span className="ld-sn mono">{suitName(card.s)}</span>
      {card.bonus > 0 && <span className="ld-bonus mono">+{card.bonus}</span>}
    </>
  );
  const cls = `ld-card s-${card.s}${scoring ? ' scoring' : ''}${small ? ' small' : ''}${faded ? ' faded' : ''}${card.mod ? ` has-mod m-${card.mod}` : ''}`;
  return onClick ? (
    <button type="button" className={cls} style={style} aria-pressed={selected} aria-label={label} title={label} onClick={onClick}>
      {inner}
    </button>
  ) : (
    <div className={cls} style={style} title={faded ? `${label} (drawn)` : label} aria-label={faded ? `${label}, drawn` : label} role="img">
      {inner}
    </div>
  );
}

function DeckGrid({ cards, onPick, drawn }: { cards: Card[]; onPick?: (id: number) => void; drawn?: Set<number> }) {
  const sorted = [...cards].sort((a, b) => a.s.localeCompare(b.s) || a.r - b.r);
  const mods = cards.filter((c) => c.mod);
  return (
    <>
      <div className="ld-deck">
        {sorted.map((c) => (
          <CardView key={c.id} card={c} small faded={drawn?.has(c.id)} onClick={onPick ? () => onPick(c.id) : undefined} />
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

/* ---------- gallery ---------- */

const HAND_HOW: Record<string, string> = {
  'Straight flush': '5 ranks in a row, all one suit.',
  'Four of a kind': '4 cards of the same rank.',
  'Full house': 'Three of a kind plus a pair.',
  Flush: '5 cards of one suit.',
  Straight: '5 ranks in a row.',
  'Three of a kind': '3 cards of the same rank.',
  'Two pair': 'Two pairs of different ranks.',
  Pair: '2 cards of the same rank.',
  'High card': 'Just your highest card.',
};
const RARITY_ORDER: Rarity[] = ['common', 'uncommon', 'rare'];
const TIER_ORDER: EnemyTier[] = ['easy', 'normal', 'elite', 'boss'];
const TIER_NAME: Record<EnemyTier, string> = { easy: 'Early', normal: 'Deeper', elite: 'Elite', boss: 'Boss' };

type GalTab = 'cards' | 'mods' | 'relics' | 'enemies' | 'hands';
const GAL_TABS: [GalTab, string][] = [
  ['cards', 'Cards'],
  ['mods', 'Enhancements'],
  ['relics', 'Relics'],
  ['enemies', 'Enemies'],
  ['hands', 'Hands'],
];

/** One row of filter chips. */
function Chips<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="ld-gal-chips" role="group" aria-label={label}>
      {options.map(([v, l]) => (
        <button key={v} type="button" className="ld-gal-chip" aria-pressed={value === v} onClick={() => onChange(v)}>
          {l}
        </button>
      ))}
    </div>
  );
}

function SortSelect<T extends string>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <label className="ld-gal-sort">
      <Icon name="sort" size={15} />
      <select aria-label="Sort by" value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Every card, enhancement, relic, enemy and hand in the game, with filters. */
function Gallery({ run, onClose }: { run: Run | null; onClose: () => void }) {
  const [tab, setTab] = useState<GalTab>('cards');
  const [q, setQ] = useState('');
  const [suit, setSuit] = useState<'all' | Suit>('all');
  const [cardSort, setCardSort] = useState<'suit' | 'rank-up' | 'rank-down'>('suit');
  const [modSort, setModSort] = useState<'game' | 'az'>('game');
  const [rarity, setRarity] = useState<'all' | 'owned' | Rarity>('all');
  const [relicSort, setRelicSort] = useState<'rarity' | 'az'>('rarity');
  const [tier, setTier] = useState<'all' | EnemyTier>('all');
  const [enemySort, setEnemySort] = useState<'depth' | 'hp' | 'az'>('depth');
  const [handSort, setHandSort] = useState<'best' | 'base' | 'mult'>('best');

  const needle = q.trim().toLowerCase();
  const match = (...parts: string[]) => !needle || parts.some((p) => p.toLowerCase().includes(needle));
  const owned = new Set(run?.relics ?? []);

  let body: ReactNode;
  let count = 0;
  if (tab === 'cards') {
    const cards: Card[] = [];
    let id = 0;
    for (const s of SUITS) for (let r = 1; r <= 10; r++) cards.push({ id: id++, s: s.id, r, bonus: 0 });
    const list = cards
      .filter((c) => (suit === 'all' || c.s === suit) && match(`${c.r}`, suitName(c.s), SUITS.find((x) => x.id === c.s)!.text))
      .sort((a, b) => (cardSort === 'suit' ? 0 : cardSort === 'rank-up' ? a.r - b.r : b.r - a.r) || a.s.localeCompare(b.s) || a.r - b.r);
    count = list.length;
    const suits = SUITS.filter((s) => suit === 'all' || s.id === suit);
    body = (
      <>
        <ul className="ld-gal-suits">
          {suits.map((s) => (
            <li key={s.id} className={`s-${s.id}`}>
              <Icon name={s.id} size={18} />
              <span>
                <b>{s.name}.</b> {s.text}
              </span>
            </li>
          ))}
        </ul>
        <div className="ld-deck">
          {list.map((c) => (
            <CardView key={c.id} card={c} small />
          ))}
        </div>
        <p className="ld-note">Every run starts with these 40 cards: ranks 1 to 10 in each suit. Enhancements and sharpening change them as you go.</p>
      </>
    );
  } else if (tab === 'mods') {
    const list = (Object.keys(MODS) as Mod[]).filter((m) => match(MODS[m].name, MODS[m].text));
    if (modSort === 'az') list.sort((a, b) => MODS[a].name.localeCompare(MODS[b].name));
    count = list.length;
    body = (
      <ul className="ld-gal-list">
        {list.map((m, i) => (
          <li key={m} className="ld-gal-item">
            <CardView card={{ id: i, s: SUITS[i % 4].id, r: 7, bonus: 0, mod: m }} small />
            <div>
              <b>{MODS[m].name}</b>
              <p className="ld-muted">{MODS[m].text}</p>
            </div>
          </li>
        ))}
      </ul>
    );
  } else if (tab === 'relics') {
    const list = RELICS.filter((r) => (rarity === 'all' ? true : rarity === 'owned' ? owned.has(r.id) : r.rarity === rarity) && match(r.name, r.text, r.rarity)).sort(
      (a, b) => (relicSort === 'rarity' ? RARITY_ORDER.indexOf(a.rarity) - RARITY_ORDER.indexOf(b.rarity) : 0) || a.name.localeCompare(b.name),
    );
    count = list.length;
    body = list.length ? (
      <div className="ld-relic-list">
        {list.map((r) => (
          <RelicCard key={r.id} id={r.id}>
            {owned.has(r.id) && <span className="ld-gal-owned mono">yours</span>}
          </RelicCard>
        ))}
      </div>
    ) : null;
  } else if (tab === 'enemies') {
    const list = ENEMIES.filter((e) => (tier === 'all' || e.tier === tier) && match(e.name, e.text, TIER_NAME[e.tier])).sort(
      (a, b) => (enemySort === 'depth' ? TIER_ORDER.indexOf(a.tier) - TIER_ORDER.indexOf(b.tier) : enemySort === 'hp' ? b.hp - a.hp : 0) || a.name.localeCompare(b.name),
    );
    count = list.length;
    body = (
      <ul className="ld-gal-list">
        {list.map((e) => (
          <li key={e.id} className="ld-gal-item ld-gal-enemy">
            <span className="ld-gal-sprite">
              <EnemySprite id={e.id} name={e.name} />
            </span>
            <div>
              <b>{e.name}</b> <span className="ld-rarity mono">{TIER_NAME[e.tier].toLowerCase()}</span>
              <span className="ld-gal-hp mono">
                <Icon name="heart" size={13} />
                {e.hp}
              </span>
              <p className="ld-muted">{e.text.replace(/^(Elite|Boss)\. /, '')}</p>
              <ol className="ld-gal-moves">
                {e.moves.map((m, i) => (
                  <li key={i} className="ld-move-badge" title={describeMove(m, 0)}>
                    <IntentView m={m} str={0} />
                  </li>
                ))}
              </ol>
            </div>
          </li>
        ))}
      </ul>
    );
  } else {
    const list = HANDS.filter(([n]) => match(n, HAND_HOW[n])).sort((a, b) => (handSort === 'base' ? b[1] - a[1] : handSort === 'mult' ? b[2] - a[2] : 0));
    count = list.length;
    body = (
      <table className="ld-table ld-gal-hands">
        <thead>
          <tr>
            <th>Hand</th>
            <th>Base × Mult</th>
          </tr>
        </thead>
        <tbody>
          {list.map(([n, hb, hm]) => (
            <tr key={n}>
              <td>
                <b>{n}</b>
                <span className="ld-muted">{HAND_HOW[n]}</span>
              </td>
              <td className="mono">
                {hb} × {hm}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  return (
    <Modal
      title="Gallery"
      onClose={onClose}
      top={
        <>
      <div className="ld-tabs ld-gal-tabs" role="tablist">
        {GAL_TABS.map(([id, label]) => (
          <button key={id} type="button" role="tab" className="ld-tab" aria-selected={tab === id} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>
      <div className="ld-gal-tools">
        <input type="search" className="ld-gal-search" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search the gallery" />
        {tab === 'cards' && (
          <SortSelect value={cardSort} onChange={setCardSort} options={[['suit', 'By suit'], ['rank-up', 'Rank, low first'], ['rank-down', 'Rank, high first']]} />
        )}
        {tab === 'mods' && <SortSelect value={modSort} onChange={setModSort} options={[['game', 'Default'], ['az', 'A to Z']]} />}
        {tab === 'relics' && <SortSelect value={relicSort} onChange={setRelicSort} options={[['rarity', 'By rarity'], ['az', 'A to Z']]} />}
        {tab === 'enemies' && <SortSelect value={enemySort} onChange={setEnemySort} options={[['depth', 'By toughness'], ['hp', 'Most HP'], ['az', 'A to Z']]} />}
        {tab === 'hands' && <SortSelect value={handSort} onChange={setHandSort} options={[['best', 'Best first'], ['base', 'Highest base'], ['mult', 'Highest mult']]} />}
      </div>
      {tab === 'cards' && <Chips label="Suit" value={suit} onChange={setSuit} options={[['all', 'All'], ...SUITS.map((s) => [s.id, s.name] as [Suit, string])]} />}
      {tab === 'relics' && (
        <Chips
          label="Rarity"
          value={rarity}
          onChange={setRarity}
          options={[['all', 'All'], ['common', 'Common'], ['uncommon', 'Uncommon'], ['rare', 'Rare'], ...(run ? ([['owned', `Yours ${owned.size}`]] as ['owned', string][]) : [])]}
        />
      )}
      {tab === 'enemies' && <Chips label="Type" value={tier} onChange={setTier} options={[['all', 'All'], ...TIER_ORDER.map((t) => [t, TIER_NAME[t]] as [EnemyTier, string])]} />}
      <p className="ld-gal-count mono" aria-live="polite">
        {count} shown
      </p>
        </>
      }
    >
      <div className="ld-gallery">
      {count ? body : <p className="ld-muted">Nothing matches.</p>}
      </div>
    </Modal>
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
      <h3 className="ld-room-title">{rw.nextDepth ? 'The Rat King runs off' : 'You win'}</h3>
      <p className="ld-muted">
        You found {rw.gold} gold.
        {rw.nextDepth && ` A pipe leads further down: depth ${depthOf(run) + 2} is harder. You nap a little (+30% HP) on the way.`}
      </p>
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
      <span className="ld-peddler ld-sprite">
        <PeddlerSprite />
      </span>
      <h3 className="ld-room-title">Raccoon Peddler</h3>
      <p className="ld-muted">“Shiny things, fresh from the drains. Everything’s for sale.” You have {run.gold} gold.</p>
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
        {s.hpUpPrice != null && (
          <button type="button" className="ld-btn" disabled={s.hpUpUsed || run.gold < s.hpUpPrice} onClick={() => act(shopHpUp)}>
            {s.hpUpUsed ? `Max HP +${HP_UP} bought` : `Max HP +${HP_UP} · ${s.hpUpPrice}`}
          </button>
        )}
      </div>
      <div className="ld-row ld-gap">
        <button type="button" className="ld-btn ld-pri" onClick={() => act(backToMap)}>
          Leave
        </button>
      </div>
    </section>
  );
}

/** What a room gave or cost: HP and gold chips, cards (with what their enhancement does) and a relic. */
function Outcome({ gains, cards, relic }: { gains?: Gain[]; cards?: Card[]; relic?: string }) {
  const mods = [...new Set((cards ?? []).filter((c) => c.mod).map((c) => c.mod!))];
  if (!gains?.length && !cards?.length && !relic) return null;
  return (
    <div className="ld-outcome">
      {gains && gains.length > 0 && (
        <div className="ld-gains mono">
          {gains.map((g, i) => (
            <span key={i} className={g.kind === 'gold' ? 'ld-gain gold' : g.v > 0 ? 'ld-gain heal' : 'ld-gain hit'}>
              <Icon name={g.kind === 'gold' ? 'gold' : 'heart'} size={16} />
              {g.v > 0 ? '+' : '−'}
              {Math.abs(g.v)}
              {g.kind === 'gold' ? ' gold' : g.kind === 'max' ? ' max HP' : ' HP'}
            </span>
          ))}
        </div>
      )}
      {cards && cards.length > 0 && (
        <div className="ld-outcome-cards">
          {cards.map((c) => (
            <CardView key={c.id} card={c} />
          ))}
        </div>
      )}
      {mods.length > 0 && (
        <ul className="ld-modlist">
          {mods.map((m) => (
            <li key={m}>
              <b>{MODS[m].name}:</b> {MODS[m].text}
            </li>
          ))}
        </ul>
      )}
      {relic && <RelicCard id={relic} />}
    </div>
  );
}

function CampView({ run, act, onSharpen }: { run: Run; act: Act; onSharpen: () => void }) {
  const c = run.camp!;
  return (
    <section className="ld-panel ld-room">
      <h3 className="ld-room-title">Nap spot</h3>
      <p className="ld-muted">A dry, warm corner by a boiler pipe. Choose one.</p>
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
        <>
          <p className="ld-result">{c.done === 'rest' ? 'You curl up for a cosy nap.' : 'Your card is sharper now (+4):'}</p>
          <Outcome gains={c.healed ? [{ kind: 'hp', v: c.healed }] : undefined} cards={c.card ? [c.card] : undefined} />
        </>
      )}
      <div className="ld-row ld-gap">
        <button type="button" className={c.done ? 'ld-btn ld-pri' : 'ld-btn'} onClick={() => act(backToMap)}>
          {c.done ? 'Continue' : 'Move on'}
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
          <Outcome gains={ev.gains} cards={ev.cards} relic={ev.relic} />
          <div className="ld-row ld-gap">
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
      <h3 className="ld-room-title">Honey pot</h3>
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
      <h3 className="ld-room-title">{won ? 'The Rat King runs off' : 'Time for a long nap'}</h3>
      <p className="ld-muted">
        {won
          ? 'The Rat King drops his crown and scurries off down a drain. You carry the town’s honey back up into the light, and you get the first spoonful.'
          : isEndless(run)
            ? `The endless run ends at ${endlessLabel(totalFloor(run))}: ${totalFloor(run)} floors down.`
            : `The run ends on floor ${floorOf(run)}. The next run starts from the top with a fresh deck.`}
      </p>
      <dl className="ld-summary mono">
        <div>
          <dt>{isEndless(run) ? 'floors down' : 'floor'}</dt>
          <dd>{isEndless(run) ? totalFloor(run) : floorOf(run)}</dd>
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

/** `top` stays pinned under the title while the rest scrolls (tabs, filters, notes). */
function Modal({ title, onClose, top, children }: { title: string; onClose: () => void; top?: ReactNode; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  return (
    <dialog ref={ref} className="ld-modal" onClose={onClose} onClick={(e) => e.target === ref.current && onClose()} aria-label={title}>
      <div className="ld-modal-top">
        <div className="ld-modal-head">
          <h3>{title}</h3>
          <button type="button" className="ld-icon-btn ld-x" onClick={onClose} aria-label="Close">
            <Icon name="close" size={18} />
          </button>
        </div>
        {top}
      </div>
      <div className="ld-modal-body">{children}</div>
    </dialog>
  );
}
