import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import DropZone from '../shared/DropZone';
import { baseName, canShareFiles, canvasToBlob, downloadBlob, loadImageFile, type LoadedImage } from '../shared/image';
import {
  clampCrop,
  detect,
  exportScale,
  layout,
  levelWidths,
  maxOverlap,
  pyramid,
  render,
  visH,
  visW,
  type Crop,
  type Layout,
  type Pyramid,
  type ShotGeom,
} from './stitch';
import '../shared/tool.css';
import './stitch.css';

type Status = 'pending' | 'aligning' | 'found' | 'none' | 'manual';
type Edge = 't' | 'b' | 'l' | 'r';
type View = 'overlap' | 'result';
type Blend = 'ghost' | 'diff';

interface Shot {
  id: string;
  img: LoadedImage;
  crop: Crop;
  /** Rows of this image's top that lie over the image above, in this image's px. */
  overlap: number;
  /** The image above when the overlap was last set. A different one means align again. */
  above: string | null;
  status: Status;
}

type Sel = { kind: 'shot' | 'joint'; id: string } | null;

interface Drag {
  kind: 'joint' | 'trim';
  index: number;
  edge?: Edge;
  x: number;
  y: number;
  snap: Shot[];
  k: number;
}

const NO_CROP: Crop = { t: 0, b: 0, l: 0, r: 0 };
const COL_MAX = 440; // fit-view column width, about a phone's
const MIN_ZOOM = 0.4;
const MAX_ZOOM = 4;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

const geom = (s: Shot): ShotGeom => ({ w: s.img.width, h: s.img.height, crop: s.crop, overlap: s.overlap });
const layoutOf = (list: Shot[]) => layout(list.map(geom));

/** Overlap actually used by the layout (stored values can be over the limit), in the image's px. */
const effOverlap = (lay: Layout, i: number) => (i > 0 && lay.placed[i] ? lay.placed[i].ov / lay.placed[i].s : 0);

/** Set one crop edge, keeping overlapping content lined up while there is overlap left. */
function trimTo(list: Shot[], i: number, edge: Edge, value: number, linked: boolean): Shot[] {
  const lay = layoutOf(list);
  const sh = list[i];
  const crop = clampCrop({ ...sh.crop, [edge]: value }, sh.img.width, sh.img.height);
  const next = list.map((s) => ({ ...s }));
  next[i].crop = crop;
  if (edge === 't' && i > 0) {
    next[i].overlap = Math.max(0, effOverlap(lay, i) - (crop.t - sh.crop.t));
  }
  if (edge === 'b' && i < list.length - 1) {
    const ratio = lay.placed[i].s / lay.placed[i + 1].s;
    next[i + 1].overlap = Math.max(0, effOverlap(lay, i + 1) - (crop.b - sh.crop.b) * ratio);
  }
  if ((edge === 'l' || edge === 'r') && linked) {
    next.forEach((s, j) => {
      if (j === i) return;
      const v = Math.round((crop[edge] * s.img.width) / sh.img.width);
      s.crop = clampCrop({ ...s.crop, [edge]: v }, s.img.width, s.img.height);
    });
  }
  return next;
}

function overlapTo(list: Shot[], i: number, value: number): Shot[] {
  if (i <= 0) return list;
  const lay = layoutOf(list);
  const max = maxOverlap(geom(list[i - 1]), geom(list[i]), lay.placed[i - 1].s, lay.placed[i].s);
  const v = Math.round(clamp(value, 0, max));
  return list.map((s, j) => (j === i ? { ...s, overlap: v, status: 'manual' as Status } : s));
}

const STATUS_TEXT: Record<Status, string> = {
  pending: 'waiting',
  aligning: 'lining up…',
  found: 'matched',
  none: 'no match found',
  manual: 'set by hand',
};

const EDGE_NAME: Record<Edge, string> = { t: 'Top', b: 'Bottom', l: 'Left', r: 'Right' };

const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName));

export default function Stitch() {
  const [shots, setShots] = useState<Shot[]>([]);
  const [sel, setSel] = useState<Sel>(null);
  const [view, setView] = useState<View>('overlap');
  const [blend, setBlend] = useState<Blend>('ghost');
  const [linked, setLinked] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [stageW, setStageW] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(0);
  const [busy, setBusy] = useState(false);
  const [shareable, setShareable] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const addRef = useRef<HTMLInputElement>(null);
  const nextId = useRef(1);
  const pyramids = useRef(new Map<string, Pyramid>());
  const aligning = useRef(false);
  const drag = useRef<Drag | null>(null);
  const live = useRef({ shots, linked });
  live.current = { shots, linked };

  useEffect(() => setShareable(canShareFiles()), []);

  // Free the object URLs when the tool goes away.
  useEffect(
    () => () => {
      live.current.shots.forEach((s) => URL.revokeObjectURL(s.img.url));
    },
    []
  );

  const lay = useMemo(() => layoutOf(shots), [shots]);
  const colW = Math.max(120, Math.min(stageW - 24, COL_MAX)) * zoom;
  const k = lay.width ? colW / lay.width : 1;
  const multi = shots.length > 1;
  const showView: View = multi ? view : 'result';

  // ----- adding and removing images -----

  const addFiles = useCallback(async (files: File[]) => {
    setError(null);
    setLoading((n) => n + files.length);
    const added: Shot[] = [];
    let failed = 0;
    for (const f of files) {
      try {
        const img = await loadImageFile(f, f.name || 'image');
        added.push({ id: `s${nextId.current++}`, img, crop: NO_CROP, overlap: 0, above: null, status: 'pending' });
      } catch {
        failed++;
      }
    }
    setLoading((n) => n - files.length);
    if (failed) setError(failed === 1 ? "Couldn't open one of the files. Try JPG, PNG or WebP images." : `Couldn't open ${failed} of the files. Try JPG, PNG or WebP images.`);
    if (!added.length) return;
    if (!live.current.shots.length && added.length === 1) setSel({ kind: 'shot', id: added[0].id });
    setShots((prev) => {
      // New images take the same left and right trim as the first one.
      const first = prev[0];
      if (!first || !live.current.linked || (!first.crop.l && !first.crop.r)) return [...prev, ...added];
      const sized = added.map((s) => {
        const f = s.img.width / first.img.width;
        const crop = clampCrop({ ...s.crop, l: first.crop.l * f, r: first.crop.r * f }, s.img.width, s.img.height);
        return { ...s, crop };
      });
      return [...prev, ...sized];
    });
  }, []);

  const onFile = useCallback((f: File) => addFiles([f]), [addFiles]);

  const remove = (id: string) => {
    const s = shots.find((x) => x.id === id);
    if (s) URL.revokeObjectURL(s.img.url);
    for (const key of pyramids.current.keys()) if (key.startsWith(`${id}@`)) pyramids.current.delete(key);
    setShots((prev) => prev.filter((x) => x.id !== id));
  };

  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= shots.length) return;
    setShots((prev) => {
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  };

  const startOver = () => {
    shots.forEach((s) => URL.revokeObjectURL(s.img.url));
    pyramids.current.clear();
    setShots([]);
    setSel(null);
    setError(null);
    setZoom(1);
    setView('overlap');
  };

  const realignAll = () => setShots((prev) => prev.map((s) => ({ ...s, above: null, status: 'pending' as Status })));
  const realign = (id: string) =>
    setShots((prev) => prev.map((s) => (s.id === id ? { ...s, above: null, status: 'pending' as Status } : s)));

  // Drop the selection when its image goes.
  useEffect(() => {
    if (sel && !shots.some((s, i) => s.id === sel.id && (sel.kind === 'shot' || i > 0))) setSel(null);
  }, [shots, sel]);

  // Paste or drop more images once the editor is open (the drop zone handles the empty state).
  useEffect(() => {
    if (!shots.length) return;
    const onPaste = (e: ClipboardEvent) => {
      if (isTyping(e.target)) return;
      const files = Array.from(e.clipboardData?.files ?? []).filter((f) => f.type.startsWith('image/'));
      if (files.length) addFiles(files);
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [shots.length > 0, addFiles]);

  // ----- automatic overlap, one pair at a time -----

  const pyr = (s: Shot, widths: number[]) => {
    const key = `${s.id}@${widths[0]}`;
    let p = pyramids.current.get(key);
    if (!p) {
      p = pyramid(s.img.el, s.img.width, s.img.height, widths);
      pyramids.current.set(key, p);
    }
    return p;
  };

  useEffect(() => {
    if (aligning.current) return;
    const i = shots.findIndex((s, n) => n > 0 && s.above !== shots[n - 1].id);
    if (i < 0) return;
    aligning.current = true;
    const upperId = shots[i - 1].id;
    const lowerId = shots[i].id;
    setShots((prev) => prev.map((s) => (s.id === lowerId ? { ...s, status: 'aligning' } : s)));
    // Let the "lining up" state paint before the work blocks the page.
    window.setTimeout(() => {
      const cur = live.current.shots;
      const iu = cur.findIndex((s) => s.id === upperId);
      const il = cur.findIndex((s) => s.id === lowerId);
      let match = null;
      if (iu >= 0 && il === iu + 1) {
        try {
          const widths = levelWidths(cur[iu].img.width);
          match = detect(pyr(cur[iu], widths), pyr(cur[il], widths), cur[iu].img.width, cur[il].img.width);
        } catch {
          match = { found: false, footer: 0, header: 0, overlap: 0 };
        }
      }
      aligning.current = false;
      setShots((prev) => {
        const a = prev.findIndex((s) => s.id === upperId);
        const b = prev.findIndex((s) => s.id === lowerId);
        if (!match || a < 0 || b !== a + 1) {
          // The order changed meanwhile; look again.
          return prev.map((s) => (s.id === lowerId && s.status === 'aligning' ? { ...s, above: null, status: 'pending' } : s));
        }
        const next = prev.map((s) => ({ ...s }));
        if (!match.found) {
          next[b] = { ...next[b], overlap: 0, above: upperId, status: 'none' };
          return next;
        }
        const up = next[a];
        const lo = next[b];
        up.crop = clampCrop({ ...up.crop, b: match.footer }, up.img.width, up.img.height);
        lo.crop = clampCrop({ ...lo.crop, t: match.header }, lo.img.width, lo.img.height);
        lo.overlap = Math.round((match.overlap * visW(geom(lo))) / visW(geom(up)));
        lo.above = upperId;
        lo.status = 'found';
        return next;
      });
    }, 30);
  }, [shots]);

  // ----- stage size -----

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setStageW(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, [shots.length > 0]);

  const scrollToY = (y: number) => {
    const el = stageRef.current;
    if (!el) return;
    el.scrollTo({ top: Math.max(0, y * k - el.clientHeight / 3), behavior: 'smooth' });
  };

  const select = (next: Sel, scroll = false) => {
    setSel(next);
    if (!next || !scroll) return;
    const i = shots.findIndex((s) => s.id === next.id);
    const p = lay.placed[i];
    if (p) scrollToY(p.y);
  };

  // ----- dragging handles -----

  const onHandleDown = (e: React.PointerEvent, kind: Drag['kind'], index: number, edge?: Edge) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    drag.current = { kind, index, edge, x: e.clientX, y: e.clientY, snap: shots, k };
    setSel({ kind: kind === 'joint' ? 'joint' : 'shot', id: shots[index].id });
  };

  const onHandleMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    const snapLay = layoutOf(d.snap);
    const s = snapLay.placed[d.index].s * d.k; // screen px per source px
    if (d.kind === 'joint') {
      setShots(overlapTo(d.snap, d.index, effOverlap(snapLay, d.index) - dy / s));
      return;
    }
    const c = d.snap[d.index].crop;
    const edge = d.edge!;
    const v = edge === 't' ? c.t + dy / s : edge === 'b' ? c.b - dy / s : edge === 'l' ? c.l + dx / s : c.r - dx / s;
    setShots(trimTo(d.snap, d.index, edge, v, linked));
  };

  const onHandleUp = () => {
    drag.current = null;
  };

  const onGripKey = (e: React.KeyboardEvent, i: number) => {
    const step = e.shiftKey ? 10 : 1;
    const cur = effOverlap(lay, i);
    if (e.key === 'ArrowUp') setShots(overlapTo(shots, i, cur + step));
    else if (e.key === 'ArrowDown') setShots(overlapTo(shots, i, cur - step));
    else return;
    e.preventDefault();
  };

  const onTrimKey = (e: React.KeyboardEvent, i: number, edge: Edge) => {
    const step = e.shiftKey ? 10 : 1;
    const more: Record<Edge, string> = { t: 'ArrowDown', b: 'ArrowUp', l: 'ArrowRight', r: 'ArrowLeft' };
    const less: Record<Edge, string> = { t: 'ArrowUp', b: 'ArrowDown', l: 'ArrowLeft', r: 'ArrowRight' };
    const c = shots[i].crop[edge];
    if (e.key === more[edge]) setShots(trimTo(shots, i, edge, c + step, linked));
    else if (e.key === less[edge]) setShots(trimTo(shots, i, edge, c - step, linked));
    else return;
    e.preventDefault();
  };

  // ----- export -----

  const scale = lay.width ? exportScale(lay.width, lay.height) : 1;
  const outW = Math.round(lay.width * scale);
  const outH = Math.round(lay.height * scale);
  const fileName = shots.length ? `${baseName(shots[0].img.name)}-${multi ? 'stitched' : 'cropped'}.png` : 'stitched.png';

  const exportBlob = () => canvasToBlob(render(shots.map((s) => s.img.el), lay, scale));

  const onDownload = async () => {
    setBusy(true);
    try {
      downloadBlob(await exportBlob(), fileName);
    } catch {
      setError('Export failed. Try fewer or smaller images.');
    } finally {
      setBusy(false);
    }
  };

  const onShare = async () => {
    setBusy(true);
    try {
      const blob = await exportBlob();
      await navigator.share({ files: [new File([blob], fileName, { type: 'image/png' })] });
    } catch (err) {
      if ((err as DOMException)?.name !== 'AbortError') setError('Sharing failed. Use Download instead.');
    } finally {
      setBusy(false);
    }
  };

  // ----- rendering -----

  const selIndex = sel ? shots.findIndex((s) => s.id === sel.id) : -1;
  const pieces = showView === 'overlap' ? lay.overlap : lay.result;
  const anyAligning = shots.some((s, i) => i > 0 && (s.status === 'aligning' || s.status === 'pending'));

  const stage = (
    <div className={`st-canvas${blend === 'diff' ? ' is-diff' : ''}`} style={{ width: lay.width * k, height: lay.height * k }}>
      {pieces.map((p) => {
        const sh = shots[p.index];
        const s = lay.placed[p.index].s * k;
        const top = Math.round(p.dy * k);
        const height = Math.max(0, Math.round((p.dy + p.dh) * k) - top);
        const target: Sel = p.ghost ? { kind: 'joint', id: sh.id } : { kind: 'shot', id: sh.id };
        return (
          <div
            key={`${sh.id}${p.ghost ? 'g' : ''}`}
            className={`st-piece${p.ghost ? (blend === 'diff' ? ' is-diff' : ' is-ghost') : ''}`}
            style={{ top, height, width: lay.width * k }}
            onClick={() => select(target)}
          >
            <img
              src={sh.img.url}
              alt=""
              draggable={false}
              style={{ width: sh.img.width * s, height: sh.img.height * s, left: -p.sx * s, top: p.dy * k - top - p.sy * s }}
            />
          </div>
        );
      })}

      {showView === 'overlap' &&
        lay.placed.map((p, i) => {
          if (i === 0) return null;
          const sh = shots[i];
          const on = sel?.kind === 'joint' && sel.id === sh.id;
          const ov = Math.round(p.ov / p.s);
          return (
            <div key={`band${sh.id}`} className={`st-band${on ? ' is-sel' : ''}${ov ? '' : ' is-zero'}`} style={{ top: p.y * k, height: p.ov * k }}>
              <button
                type="button"
                className="st-grip"
                aria-label={`Overlap between image ${i} and ${i + 1}: ${ov} px. Drag, or use the up and down arrow keys, to line them up.`}
                title="Drag to line up"
                onPointerDown={(e) => onHandleDown(e, 'joint', i)}
                onPointerMove={onHandleMove}
                onPointerUp={onHandleUp}
                onPointerCancel={onHandleUp}
                onKeyDown={(e) => onGripKey(e, i)}
                onClick={() => setSel({ kind: 'joint', id: sh.id })}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4" /></svg>
                <span className="mono">{ov ? `${ov} px` : 'no overlap'}</span>
              </button>
            </div>
          );
        })}

      {sel?.kind === 'shot' && selIndex >= 0 && lay.placed[selIndex] && (() => {
        const p = lay.placed[selIndex];
        const edges: Edge[] = ['t', 'b', 'l', 'r'];
        return (
          <div className="st-box" style={{ top: p.y * k, height: p.vh * k, width: lay.width * k }}>
            {edges.map((edge) => (
              <button
                key={edge}
                type="button"
                className={`st-handle st-h-${edge}`}
                aria-label={`Trim ${EDGE_NAME[edge].toLowerCase()} of image ${selIndex + 1}: ${shots[selIndex].crop[edge]} px. Drag, or use the arrow keys.`}
                onPointerDown={(e) => onHandleDown(e, 'trim', selIndex, edge)}
                onPointerMove={onHandleMove}
                onPointerUp={onHandleUp}
                onPointerCancel={onHandleUp}
                onKeyDown={(e) => onTrimKey(e, selIndex, edge)}
              >
                <span />
              </button>
            ))}
          </div>
        );
      })()}
    </div>
  );

  const selShot = sel?.kind === 'shot' && selIndex >= 0 ? shots[selIndex] : null;
  const selJoint = sel?.kind === 'joint' && selIndex > 0 ? shots[selIndex] : null;

  const numberField = (label: string, value: number, onChange: (v: number) => void, max?: number) => (
    <label className="st-num">
      <span className="mono">{label}</span>
      <input
        type="number"
        inputMode="numeric"
        min={0}
        max={max}
        value={value}
        onChange={(e) => {
          const v = Number(e.target.value);
          if (Number.isFinite(v)) onChange(v);
        }}
      />
    </label>
  );

  const editor = selJoint ? (
    (() => {
      const i = selIndex;
      const ov = Math.round(effOverlap(lay, i));
      const max = maxOverlap(geom(shots[i - 1]), geom(shots[i]), lay.placed[i - 1].s, lay.placed[i].s);
      const nudge = (d: number) => setShots(overlapTo(shots, i, ov + d));
      return (
        <div className="st-edit" role="group" aria-label={`Overlap between image ${i} and ${i + 1}`}>
          <div className="st-edit-head">
            <span className="st-edit-title">
              Overlap · image {i} and {i + 1}
            </span>
            <span className={`st-status mono is-${selJoint.status}`}>{STATUS_TEXT[selJoint.status]}</span>
          </div>
          <div className="st-nudge">
            <button type="button" className="st-chip" onClick={() => nudge(-10)} aria-label="Less overlap by 10 px">−10</button>
            <button type="button" className="st-chip" onClick={() => nudge(-1)} aria-label="Less overlap by 1 px">−1</button>
            {numberField('px', ov, (v) => setShots(overlapTo(shots, i, v)), max)}
            <button type="button" className="st-chip" onClick={() => nudge(1)} aria-label="More overlap by 1 px">+1</button>
            <button type="button" className="st-chip" onClick={() => nudge(10)} aria-label="More overlap by 10 px">+10</button>
          </div>
          <input
            type="range"
            className="st-range"
            min={0}
            max={max}
            step={1}
            value={ov}
            aria-label="Overlap"
            aria-valuetext={`${ov} pixels`}
            onChange={(e) => setShots(overlapTo(shots, i, Number(e.target.value)))}
          />
          <div className="st-edit-row">
            <div className="st-seg st-seg-sm" role="group" aria-label="Overlap look">
              <button type="button" aria-pressed={blend === 'ghost'} onClick={() => setBlend('ghost')}>
                See-through
              </button>
              <button type="button" aria-pressed={blend === 'diff'} onClick={() => setBlend('diff')}>
                Difference
              </button>
            </div>
            <button type="button" className="st-chip" disabled={selJoint.status === 'aligning'} onClick={() => realign(selJoint.id)}>
              Auto-align
            </button>
            <button type="button" className="st-chip" disabled={!ov} onClick={() => setShots(overlapTo(shots, i, 0))}>
              No overlap
            </button>
          </div>
          <p className="st-help">
            {blend === 'diff'
              ? 'Where the two images line up, the overlap turns black. Bright edges mean it is off.'
              : 'The lower image shows see-through over the one above. When it lines up the overlap looks sharp; doubled text means it is off.'}{' '}
            Only one copy of the overlap goes in the PNG.
          </p>
        </div>
      );
    })()
  ) : selShot ? (
    <div className="st-edit" role="group" aria-label={`Trim image ${selIndex + 1}`}>
      <div className="st-edit-head">
        <span className="st-edit-title">
          Trim · image {selIndex + 1}
        </span>
        <span className="st-status mono">
          {visW(geom(selShot))} × {visH(geom(selShot))}
        </span>
      </div>
      <div className="st-trim">
        {(['t', 'b', 'l', 'r'] as Edge[]).map((edge) =>
          numberField(EDGE_NAME[edge].toLowerCase(), selShot.crop[edge], (v) => setShots(trimTo(shots, selIndex, edge, v, linked)))
        )}
      </div>
      <div className="st-edit-row">
        {multi && (
          <label className="st-check">
            <input type="checkbox" checked={linked} onChange={(e) => setLinked(e.target.checked)} />
            Same left and right on every image
          </label>
        )}
        <button
          type="button"
          className="st-chip"
          disabled={!selShot.crop.t && !selShot.crop.b && !selShot.crop.l && !selShot.crop.r}
          onClick={() => {
            let next = shots;
            for (const edge of ['t', 'b', 'l', 'r'] as Edge[]) next = trimTo(next, selIndex, edge, 0, linked);
            setShots(next);
          }}
        >
          Reset trim
        </button>
      </div>
      <p className="st-help">Drag the yellow handles on the image, or type the pixels to cut from each side.</p>
    </div>
  ) : (
    <div className="st-edit">
      <p className="st-help st-help-top">
        {multi ? 'Tap an image to trim it, or an overlap to line it up.' : 'Tap the image to trim it.'}
      </p>
    </div>
  );

  const hint =
    showView === 'result' ? (multi ? 'the PNG you will download' : 'drag the handles to trim') : 'tap to select · drag a ⇕ label to line up';

  return (
    <div
      className="st"
      onDragOver={(e) => {
        if (shots.length) e.preventDefault();
      }}
      onDrop={(e) => {
        if (!shots.length) return;
        e.preventDefault();
        const files = Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith('image/'));
        if (files.length) addFiles(files);
      }}
    >
      <div className="st-stage-card">
        {shots.length ? (
          <>
            <div className="st-toolbar">
              {multi ? (
                <div className="st-seg st-seg-sm" role="group" aria-label="Preview">
                  <button type="button" aria-pressed={view === 'overlap'} onClick={() => setView('overlap')}>
                    Overlap
                  </button>
                  <button type="button" aria-pressed={view === 'result'} onClick={() => setView('result')}>
                    Result
                  </button>
                </div>
              ) : (
                <span className="st-toolbar-note mono">add more images to stitch them</span>
              )}
              {anyAligning && <span className="st-busy mono">lining up…</span>}
            </div>

            <div className="st-viewer-wrap">
              <div ref={stageRef} className="st-stage checker" tabIndex={-1}>
                {stage}
              </div>
              <div className="st-zoom">
                <button type="button" aria-label="Zoom out" onClick={() => setZoom((z) => clamp(z / 1.25, MIN_ZOOM, MAX_ZOOM))}>
                  −
                </button>
                <button type="button" className="mono" aria-label="Fit width" title="Fit width" onClick={() => setZoom(1)}>
                  {Math.round(k * 100)}%
                </button>
                <button type="button" aria-label="Zoom in" onClick={() => setZoom((z) => clamp(z * 1.25, MIN_ZOOM, MAX_ZOOM))}>
                  +
                </button>
              </div>
            </div>

            {editor}

            <div className="st-meta mono">
              <span>
                {shots.length} image{multi ? 's' : ''} · {outW} × {outH}
              </span>
              <span className="st-hint">{hint}</span>
            </div>
          </>
        ) : (
          <div className="st-empty">
            <DropZone
              onFile={onFile}
              onFiles={addFiles}
              error={error}
              title="Drop screenshots here"
              button="Choose images"
              hint="Pick several at once · JPG, PNG or WebP"
            />
          </div>
        )}
      </div>

      <aside className="st-panel" aria-label="Images and export">
        <div className="st-field">
          <div className="st-label mono st-row">
            <span>images{shots.length ? ` · ${shots.length}` : ''}</span>
            {loading > 0 && <span>opening…</span>}
          </div>
          {shots.length > 0 && (
            <ol className="st-list">
              {shots.map((s, i) => (
                <li key={s.id}>
                  {i > 0 && (
                    <button
                      type="button"
                      className={`st-joint${sel?.kind === 'joint' && sel.id === s.id ? ' is-sel' : ''}`}
                      onClick={() => select({ kind: 'joint', id: s.id }, true)}
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4" /></svg>
                      <span>overlap {Math.round(effOverlap(lay, i))} px</span>
                      <span className={`st-status is-${s.status}`}>{STATUS_TEXT[s.status]}</span>
                    </button>
                  )}
                  <div className={`st-item${sel?.kind === 'shot' && sel.id === s.id ? ' is-sel' : ''}`}>
                    <button type="button" className="st-item-main" onClick={() => select({ kind: 'shot', id: s.id }, true)}>
                      <img src={s.img.url} alt="" />
                      <span className="st-item-text">
                        <span className="st-item-name" title={s.img.name}>
                          {i + 1}. {s.img.name}
                        </span>
                        <span className="st-item-size mono">
                          {s.img.width} × {s.img.height}
                        </span>
                      </span>
                    </button>
                    <div className="st-item-btns">
                      <button type="button" className="st-icon-btn" aria-label={`Move image ${i + 1} up`} disabled={i === 0} onClick={() => move(i, -1)}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 15l6-6 6 6" /></svg>
                      </button>
                      <button type="button" className="st-icon-btn" aria-label={`Move image ${i + 1} down`} disabled={i === shots.length - 1} onClick={() => move(i, 1)}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
                      </button>
                      <button type="button" className="st-icon-btn" aria-label={`Remove image ${i + 1}`} onClick={() => remove(s.id)}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          )}
          <button type="button" className="btn btn-ghost st-add" onClick={() => addRef.current?.click()}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
            {shots.length ? 'Add more images' : 'Add images'}
          </button>
          <input
            ref={addRef}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              if (files.length) addFiles(files);
              e.target.value = '';
            }}
          />
          {multi && (
            <p className="st-help">Top to bottom, in this order. Overlaps are found automatically when you add or move images.</p>
          )}
        </div>

        <div className="st-result">
          <div className="st-result-name">{shots.length ? fileName : 'No images yet'}</div>
          <div className="st-result-text">
            {shots.length
              ? `${outW} × ${outH} px · PNG${scale < 1 ? ' · scaled down to fit what this browser can save' : ''}`
              : 'Add screenshots to stitch, or one image to crop.'}
          </div>
        </div>

        {shots.length > 0 && error && (
          <p className="st-error" role="alert">
            {error}
          </p>
        )}

        <div className="st-actions">
          <button type="button" className="btn btn-primary" disabled={!shots.length || busy || anyAligning} onClick={onDownload}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14" /></svg>
            {busy ? 'Preparing…' : 'Download PNG'}
          </button>
          {shareable && (
            <button type="button" className="btn btn-ghost" disabled={!shots.length || busy || anyAligning} onClick={onShare}>
              Share or save to photos
            </button>
          )}
          <div className="st-secondary">
            <button type="button" className="btn btn-ghost" disabled={!multi || anyAligning} onClick={realignAll}>
              Auto-align all
            </button>
            <button type="button" className="btn btn-ghost" disabled={!shots.length} onClick={startOver}>
              Start over
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
