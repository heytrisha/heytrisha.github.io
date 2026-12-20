'use client';

import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { motion, MotionConfig } from 'motion/react';
import {
  decayForAway,
  defaultSave,
  growthStage,
  hoursSince,
  loadSave,
  persistSave,
  pickCycle,
  DIZZY_LINES,
  DROP_LINES,
  FEED_LINES,
  FIRST_MEET_LINES,
  HINT_BORED,
  HINT_HAPPY,
  HINT_HUNGRY,
  HINT_SLEEPY,
  IDLE_LINES,
  LIFE_LINES,
  PICKUP_LINES,
  PLAY_LINES,
  POKE_LINES,
  REST_LINES,
  SCROLL_LINES,
  SLEEP_LINES,
  WAKE_LINES,
  WELCOME_BACK_LINES,
  type GrowthStage,
  type PetSave,
} from '@/lib/pet';

// Kuchipatchi-inspired, but cuter: green bean body, big sparkly eyes,
// open smile with tongue, blush, and real stubby legs that step.
const BODY_MAP = [
  '....GGGGGG....',
  '..GGGGGGGGGG..',
  '.GGGGGGGGGGGG.',
  '.GGGGGGGGGGGG.',
  '.GGGGGGGGGGGG.',
  '.GGGGGGGGGGGG.',
  '.GGGGGGGGGGGG.',
  '.GPGGKKKKGGPG.',
  '.GGGGKTTKGGGG.',
  '.GGGGGGGGGGGG.',
  '.GGGGGGGGGGGG.',
  '..DDDDDDDDDD..',
] as const;

// Legs: shared upper row, then one side extends per step — a two-frame waddle.
const LEG_TOP = '....DD..DD....';
const LEG_LEFT_DOWN = '....DD........';
const LEG_RIGHT_DOWN = '........DD....';

const PIXEL_COLORS: Record<string, string> = {
  G: '#8fd14f',
  D: '#5da93c',
  K: '#22301f',
  W: '#f5f4f0',
  P: '#f9a8d4',
  T: '#f472b6',
};

// Eye cells as [x, y, w, h] in grid units.
const EYES_OPEN = [
  [3, 4, 2, 3],
  [9, 4, 2, 3],
] as const;
const EYE_SPARKLE = [
  [3, 4, 1, 1],
  [9, 4, 1, 1],
] as const;
const EYES_SHUT = [
  [3, 5, 2, 1],
  [9, 5, 2, 1],
] as const;
// Dizzy >_< : left '>', right '<'.
const EYES_DIZZY = [
  [3, 4, 1, 1],
  [4, 5, 1, 1],
  [3, 6, 1, 1],
  [10, 4, 1, 1],
  [9, 5, 1, 1],
  [10, 6, 1, 1],
] as const;

function PixelSprite({
  stage,
  dizzy,
  sleeping,
  legFrame,
}: {
  stage: GrowthStage;
  dizzy: boolean;
  sleeping: boolean;
  legFrame: 0 | 1;
}) {
  const unit = 4;
  const width = 14 * unit;
  const height = 14 * unit;
  const scale = stage === 'chonk' ? 1.25 : stage === 'friend' ? 1.12 : 1;
  const eyes = dizzy ? EYES_DIZZY : sleeping ? EYES_SHUT : EYES_OPEN;

  return (
    <svg
      width={width * scale}
      height={height * scale}
      viewBox={`0 0 ${width} ${height}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
      style={{ imageRendering: 'pixelated' }}
    >
      {/* 1px body bob synced to the stride */}
      <g transform={`translate(0 ${legFrame ? 0 : -1})`}>
        {BODY_MAP.flatMap((row, y) =>
          row.split('').flatMap((cell, x) => {
            if (cell === '.') return [];
            return (
              <rect
                key={`${x}-${y}`}
                x={x * unit}
                y={y * unit}
                width={unit}
                height={unit}
                fill={PIXEL_COLORS[cell]}
              />
            );
          }),
        )}
        {eyes.map(([x, y, w, h]) => (
          <rect
            key={`eye-${x}-${y}`}
            x={x * unit}
            y={y * unit}
            width={w * unit}
            height={h * unit}
            fill={PIXEL_COLORS.K}
          />
        ))}
        {!dizzy &&
          !sleeping &&
          EYE_SPARKLE.map(([x, y, w, h]) => (
            <rect
              key={`spark-${x}-${y}`}
              x={x * unit}
              y={y * unit}
              width={w * unit}
              height={h * unit}
              fill={PIXEL_COLORS.W}
            />
          ))}
        {/* Legs: upper row always, one side extends per step */}
        {LEG_TOP.split('').map((cell, x) =>
          cell === '.' ? null : (
            <rect
              key={`leg-${x}`}
              x={x * unit}
              y={12 * unit}
              width={unit}
              height={unit}
              fill={PIXEL_COLORS.D}
            />
          ),
        )}
        {(legFrame === 0 ? LEG_LEFT_DOWN : LEG_RIGHT_DOWN)
          .split('')
          .map((cell, x) =>
            cell === '.' ? null : (
              <rect
                key={`foot-${x}`}
                x={x * unit}
                y={13 * unit}
                width={unit}
                height={unit}
                fill={PIXEL_COLORS.D}
              />
            ),
          )}
        {stage !== 'baby' ? (
          <g>
            <rect x={10 * unit} y={2} width={2 * unit} height={unit} fill="#f9a8d4" />
            <rect x={9 * unit} y={2} width={unit} height={unit} fill="#f472b6" />
            <rect x={12 * unit} y={2} width={unit} height={unit} fill="#f472b6" />
          </g>
        ) : null}
        {stage === 'chonk' ? (
          <g fill="#fbbf24">
            <rect x={6 * unit} y={4} width={2 * unit} height={unit} />
            <rect x={6 * unit} y={1} width={2 * unit} height={unit} />
          </g>
        ) : null}
      </g>
    </svg>
  );
}

const MemoPixelSprite = memo(PixelSprite);

interface Bubble {
  id: number;
  text: string;
}

const BUBBLE_MS = 3200;
const TICK_MS = 70;
// Brisk amble: ~143px/s. Slower than the old 200px/s sprint, fast enough
// to read as walking. Leg cadence is timer-driven (STRIDE_MS), not
// position-driven, so speed changes don't thrash the legs.
const STROLL_STEP = 10;
const STRIDE_MS = 280;
const JUMP_MS = 480;
const ARC_H = 56;

function clampX(value: number): number {
  if (typeof window === 'undefined') return value;
  return Math.min(Math.max(12, value), Math.max(12, window.innerWidth - 76));
}

function clampY(value: number): number {
  if (typeof window === 'undefined') return value;
  // Stay below the fixed header, above the bottom edge — everywhere else is fair game.
  return Math.min(Math.max(96, value), Math.max(96, window.innerHeight - 120));
}

// Sprite is 56px tall at baby stage, scaled up as he grows.
function petHeightFor(stage: GrowthStage): number {
  return 56 * (stage === 'chonk' ? 1.25 : stage === 'friend' ? 1.12 : 1);
}

// Viewport-relative rects only change on scroll/resize — cache per scroll position
// so the 90ms tick and scroll frames don't force redundant layouts.
const rectCache = new WeakMap<Element, { y: number; rect: DOMRect }>();
function cachedRect(el: Element): DOMRect {
  const y = window.scrollY;
  const cached = rectCache.get(el);
  if (cached && cached.y === y) return cached.rect;
  const rect = el.getBoundingClientRect();
  rectCache.set(el, { y, rect });
  return rect;
}

type StageId = 'hero' | 'work' | 'toolkit' | 'life' | 'connect' | 'bottom';

interface Tour {
  /** Section tops in document coords, sorted — for stage detection. */
  secs: { id: Exclude<StageId, 'bottom'>; top: number }[];
  hero: Element | null;
  workTitle: Element | null;
  cards: Element[];
  toolkit: Element | null;
  imgs: Element[];
  lifeTitle: Element | null;
  connect: Element | null;
}

function docTop(el: Element): number {
  return el.getBoundingClientRect().top + window.scrollY;
}

/** The scripted tour: the ONLY places the pet may live. */
function buildTour(): Tour {
  const empty: Tour = {
    secs: [],
    hero: null,
    workTitle: null,
    cards: [],
    toolkit: null,
    imgs: [],
    lifeTitle: null,
    connect: null,
  };
  if (typeof window === 'undefined') return empty;
  const main = document.querySelector('main');
  if (!main) return empty;
  const hero = main.querySelector('h1');
  const work = document.querySelector('#work');
  const skills = document.querySelector('#skills');
  const life = document.querySelector('#life');
  const connect = document.querySelector('#connect');
  const workTitle = work?.querySelector('h2') ?? null;
  const cards = work ? [...work.querySelectorAll('a[href*="/projects/"]')] : [];
  const toolkit = skills?.querySelector('h2') ?? null;
  const imgs = life ? [...life.querySelectorAll('[data-item-index]')] : [];
  const lifeTitle = life?.querySelector('h2') ?? null;
  const connectTitle = connect?.querySelector('h2') ?? null;
  const secs: Tour['secs'] = [];
  const heroSec = hero?.closest('section');
  if (heroSec) secs.push({ id: 'hero', top: docTop(heroSec) });
  if (work) secs.push({ id: 'work', top: docTop(work) });
  if (skills) secs.push({ id: 'toolkit', top: docTop(skills) });
  if (life) secs.push({ id: 'life', top: docTop(life) });
  if (connect) secs.push({ id: 'connect', top: docTop(connect) });
  secs.sort((a, b) => a.top - b.top);
  return { secs, hero, workTitle, cards, toolkit, imgs, lifeTitle, connect: connectTitle };
}

/** Which scripted stop owns this scroll position. */
function computeStage(tour: Tour): StageId {
  if (typeof window === 'undefined') return 'hero';
  const docH = document.body.scrollHeight;
  if (window.scrollY + window.innerHeight >= docH - 80) return 'bottom';
  const mid = window.scrollY + window.innerHeight * 0.4;
  let active: StageId = tour.secs.length > 0 ? tour.secs[0].id : 'hero';
  for (const s of tour.secs) {
    if (s.top <= mid + 120) active = s.id;
  }
  return active;
}

/** Does this perch belong to the current stage? Stale perches (e.g. from a
    layout shift mid-jump) get dropped instead of glued to. */
function stageOwnsPerch(tour: Tour, stage: StageId, perch: Element | null): boolean {
  if (!perch) return false;
  switch (stage) {
    case 'hero':
      return perch === tour.hero;
    case 'work':
      return perch === tour.workTitle || tour.cards.includes(perch);
    case 'toolkit':
      return perch === tour.toolkit;
    case 'life':
      return perch === tour.lifeTitle;
    case 'connect':
      return perch === tour.connect;
    case 'bottom':
      // The floor (null perch) and the connect title are both his at
      // page end — otherwise every hop up got instantly evicted.
      return perch === tour.connect;
  }
}

/** Every tour surface, for drop-snapping. */
function tourSurfaces(tour: Tour): Element[] {
  return [
    tour.hero,
    tour.workTitle,
    ...tour.cards,
    tour.toolkit,
    tour.lifeTitle,
    tour.connect,
  ].filter((el): el is Element => el !== null);
}

/** Tight glyph box of an element's text — so titles are walked on their
    words, not the invisible full width of the block. */
function textBox(el: Element): DOMRect | null {
  try {
    const range = document.createRange();
    range.selectNodeContents(el);
    const rects = range.getClientRects();
    let l = Infinity;
    let r = -Infinity;
    let t = Infinity;
    let b = -Infinity;
    for (const rc of rects) {
      if (rc.width < 2 || rc.height < 2) continue;
      l = Math.min(l, rc.left);
      r = Math.max(r, rc.right);
      t = Math.min(t, rc.top);
      b = Math.max(b, rc.bottom);
    }
    if (!isFinite(l)) return null;
    return new DOMRect(l, t, r - l, b - t);
  } catch {
    return null;
  }
}

/** Horizontal span the pet may walk: the words for titles, the full top edge for shells. */
function spanOf(el: Element, tight: boolean): { minX: number; maxX: number; top: number } | null {
  const rect = cachedRect(el);
  if (rect.width < 48 || rect.height < 12) return null;
  const box = tight ? (textBox(el) ?? rect) : rect;
  const minX = box.left + 4;
  const maxX = Math.max(minX, box.right - 64);
  return { minX, maxX, top: box.top };
}

/** A surface counts as standable only if its seat is actually on screen —
    no clamping to viewport edges, no floating at the y=96 floor. */
function landingValid(el: Element, h: number): boolean {
  if (typeof window === 'undefined') return false;
  const rect = cachedRect(el);
  if (rect.width < 48 || rect.height < 12) return false;
  const top = rect.top - h + 8;
  if (top < 96 || top > window.innerHeight - 120) return false;
  if (rect.right < 100 || rect.left > window.innerWidth - 100) return false;
  return true;
}

/** Closest standable surface to a point — the strict-path rule. */
function nearestLanding(
  from: { x: number; y: number },
  cands: Element[],
  tight: (el: Element) => boolean,
  h: number,
): { anchor: { x: number; y: number }; el: Element } | null {
  let best: { anchor: { x: number; y: number }; el: Element; d: number } | null = null;
  for (const el of cands) {
    if (!landingValid(el, h)) continue;
    const anchor = anchorOf(el, from.x, tight(el), h);
    if (!anchor) continue;
    const d = Math.abs(anchor.x - from.x) + Math.abs(anchor.y - from.y);
    if (!best || d < best.d) best = { anchor, el, d };
  }
  return best;
}

/** Where the pet sits on an element: planted on its top edge. */
function anchorOf(
  el: Element,
  preferredX: number | undefined,
  tight: boolean,
  h: number,
  glued = false,
): { x: number; y: number } | null {
  const span = spanOf(el, tight);
  if (!span) return null;
  const { minX, maxX, top } = span;
  const x =
    preferredX === undefined
      ? minX + Math.random() * Math.max(0, maxX - minX)
      : Math.min(Math.max(preferredX, minX), maxX);
  // Titles (tight glyph boxes): feet rest right on the text's top edge —
  // a deeper sink covered the letters. Shells (cards, frames): sink 8px
  // so he reads as standing ON the surface. `glued` skips the viewport
  // clamp so he can ride his perch under the header or off-screen.
  const seat = top - h + (tight ? 1 : 8);
  return { x: clampX(x), y: glued ? seat : clampY(seat) };
}

export function PetCompanion() {
  // Render immediately with a default pet (SSR-friendly) so the buddy is visible
  // even before hydration finishes; the stored save replaces it on mount.
  const [save, setSave] = useState<PetSave>(() => defaultSave(Date.now()));
  const [bubble, setBubble] = useState<Bubble | null>(null);
  const [grabbed, setGrabbed] = useState(false);
  const [dizzy, setDizzy] = useState(false);
  const [sleeping, setSleeping] = useState(false);
  const [hopping, setHopping] = useState(false);
  const [walking, setWalking] = useState(false);
  const [direction, setDirection] = useState<1 | -1>(1);
  // Place him on the greeting during the first client render so there's no
  // teleport flash between SSR paint and the mount effect.
  const [pos, setPos] = useState(() => {
    if (typeof window === 'undefined') return { x: 64, y: 300 };
    const hero = document.querySelector('main h1');
    if (!hero) return { x: 64, y: 300 };
    return anchorOf(hero, undefined, true, 56) ?? { x: 64, y: 300 };
  });
  const [reducedMotion] = useState(
    () =>
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  // Hidden until the mount effect seats him on his opening perch — the SSR
  // placeholder can't measure the title, so painting it early flashed him
  // in the top-left corner before hydration moved him.
  const [placed, setPlaced] = useState(false);

  const bubbleTimer = useRef<number>(0);
  const persistTimer = useRef<number>(0);
  const idleTimer = useRef<number>(0);
  const holdTimer = useRef<number>(0);
  const wakeTimer = useRef<number>(0);
  const hopTimer = useRef<number>(0);
  const dizzyCooldown = useRef<number>(0);
  const lastScrollLine = useRef<number>(0);
  const loaded = useRef(false);
  const walkTarget = useRef({ x: 64, y: 300 });
  const walkPerch = useRef<Element | null>(null);
  const tourRef = useRef<Tour>(buildTour());
  const stageRef = useRef<StageId>('hero');
  const lastRestKey = useRef('');
  const stageVisits = useRef<Record<StageId, number>>({
    hero: 0,
    work: 0,
    toolkit: 0,
    life: 0,
    connect: 0,
    bottom: 0,
  });
  const lastScrollAt = useRef(0);
  const lastCardHop = useRef(0);
  const dockedRef = useRef(false);
  const lastHint = useRef<{ text: string; at: number }>({ text: '', at: 0 });
  // Movement mode: sit (pause on a perch), stroll (walk its width), jump (arc to the next surface).
  const modeRef = useRef<'sit' | 'stroll' | 'jump'>('sit');
  const sitUntil = useRef(0);
  const hitEdge = useRef(false);
  const acquiredAt = useRef(0);
  const jumpFrom = useRef({ x: 64, y: 300 });
  const jumpT = useRef(0);
  // A stage change (or card hop) requested mid-jump waits for landing —
  // jumps always commit, never restart mid-air.
  const pendingStageRef = useRef<StageId | null>(null);
  // Scroll position at the last stage re-check. Stage changes trigger on
  // cumulative distance, not per-event velocity — slow wheel scrolling
  // never crosses the velocity gate but still moves whole pages.
  const lastStageY = useRef(0);
  const dragState = useRef({
    holding: false,
    startX: 0,
    startY: 0,
    baseX: 0,
    baseY: 0,
    lastX: 0,
    lastY: 0,
    lastT: 0,
    shakes: 0,
    moved: false,
  });
  const bubbleId = useRef(0);
  const saveRef = useRef<PetSave>(save);
  const posRef = useRef(pos);
  const liveRef = useRef({ sleeping: false, grabbed: false, dizzy: false });

  const say = useCallback((text: string, ms = BUBBLE_MS) => {
    bubbleId.current += 1;
    const id = bubbleId.current;
    // Queue on the next tick so callers can invoke `say` from effects.
    window.setTimeout(() => {
      setBubble({ id, text });
      window.clearTimeout(bubbleTimer.current);
      bubbleTimer.current = window.setTimeout(() => setBubble(null), ms);
    }, 0);
  }, []);

  useEffect(() => {
    saveRef.current = save;
  }, [save]);

  useEffect(() => {
    posRef.current = pos;
  }, [pos]);

  useEffect(() => {
    liveRef.current = { sleeping, grabbed, dizzy };
  }, [sleeping, grabbed, dizzy]);

  const trailRef = useRef<string[]>([]);
  const trail = useCallback((event: string) => {
    if (!import.meta.env.DEV) return;
    trailRef.current = [
      ...trailRef.current.slice(-11),
      `${Math.round(performance.now())}:${event}`,
    ];
  }, []);

  // Live diagnostics in dev only — lets us ask the pet where it thinks it is.
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    (window as unknown as { __petDebug?: () => unknown }).__petDebug = () => ({
      stage: stageRef.current,
      mode: modeRef.current,
      docked: dockedRef.current,
      perch: walkPerch.current
        ? `${walkPerch.current.tagName}.${String(walkPerch.current.className).slice(0, 60)}`
        : null,
      pos: { ...posRef.current },
      target: { ...walkTarget.current },
      sleeping: liveRef.current.sleeping,
      grabbed: liveRef.current.grabbed,
      dizzy: liveRef.current.dizzy,
      sitInMs: Math.round(sitUntil.current - Date.now()),
      trail: trailRef.current,
    });
  }, []);

  // Titles are walked on their words; shells (cards, images) on their full edge.
  const tightFor = useCallback((el: Element | null): boolean => {
    if (!el) return false;
    const tour = tourRef.current;
    return (
      el === tour.hero ||
      el === tour.workTitle ||
      el === tour.toolkit ||
      el === tour.lifeTitle ||
      el === tour.connect
    );
  }, []);

  // Current sprite height in px — grows with him; read live, never stale.
  const liveHeight = useCallback((): number => petHeightFor(growthStage(saveRef.current.xp)), []);

  // First visit / welcome back — home page only, localStorage only.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      // Learn the scripted tour. Fresh loads start on the greeting; a
      // reload mid-page starts on whatever stage owns the scroll position.
      tourRef.current = buildTour();
      const tour = tourRef.current;
      const initialStage = computeStage(tour);
      stageRef.current = initialStage;
      stageVisits.current[initialStage] += 1;
      lastScrollAt.current = Date.now();
      lastStageY.current = window.scrollY;
      const primary =
        initialStage === 'hero'
          ? tour.hero
          : initialStage === 'work'
            ? (tour.workTitle ?? tour.cards[0] ?? null)
            : initialStage === 'toolkit'
              ? tour.toolkit
              : initialStage === 'life'
                ? tour.lifeTitle
                : initialStage === 'connect'
                  ? tour.connect
                  : null;
      if (initialStage === 'bottom' || !primary) {
        dockedRef.current = true;
        walkPerch.current = null;
        const start = { x: clampX(window.innerWidth * 0.25), y: clampY(window.innerHeight - 100) };
        walkTarget.current = start;
        setPos(start);
      } else {
        // Seat him mid-title, deterministically — the fade-in reveal then
        // shows him simply sitting on the intro, never arriving from a side.
        // (Instant sit transitions make any placement change invisible.)
        const anchor = anchorOf(primary, window.innerWidth / 2, tightFor(primary), liveHeight());
        const start = anchor ?? { x: clampX(window.innerWidth * 0.25), y: clampY(240) };
        walkPerch.current = anchor ? primary : null;
        dockedRef.current = false;
        walkTarget.current = start;
        setPos(start);
      }
      // Seated — reveal him where he stands.
      setPlaced(true);
      modeRef.current = 'sit';
      acquiredAt.current = Date.now();
      sitUntil.current = Date.now() + 2000;
      const existing = loadSave();
      const now = Date.now();
      if (!existing) {
        const fresh = { ...defaultSave(now), visitCount: 1 };
        loaded.current = true;
        setSave(fresh);
        persistSave(fresh);
        say(pickCycle(FIRST_MEET_LINES, 0), 4200);
        return;
      }
      const hours = hoursSince(existing.lastVisit, now);
      const next: PetSave = {
        stats: decayForAway(existing.stats, hours),
        // Visits weigh more than clicks — coming back is what grows him.
        xp: existing.xp + 6,
        visitCount: existing.visitCount + 1,
        lastVisit: now,
      };
      loaded.current = true;
      setSave(next);
      persistSave(next);
      if (hours > 1) {
        say(pickCycle(WELCOME_BACK_LINES, existing.visitCount), 4200);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [say, tightFor, liveHeight]);

  // Re-learn the tour once images and fonts settle (layout shifts),
  // then drop a surface that no longer exists.
  useEffect(() => {
    const rescan = () => {
      tourRef.current = buildTour();
      const perch = walkPerch.current;
      if (perch && !tourSurfaces(tourRef.current).includes(perch)) {
        walkPerch.current = null;
        dockedRef.current = false;
        modeRef.current = 'sit';
        setWalking(false);
      }
    };
    const delayed = window.setTimeout(rescan, 2500);
    window.addEventListener('load', rescan);
    return () => {
      window.clearTimeout(delayed);
      window.removeEventListener('load', rescan);
    };
  }, []);

  // Persist on change (debounced, skipped until the stored save has loaded).
  useEffect(() => {
    if (!loaded.current) return;
    window.clearTimeout(persistTimer.current);
    persistTimer.current = window.setTimeout(() => {
      const current = saveRef.current;
      if (current) persistSave(current);
    }, 400);
  }, [save]);

  const hop = useCallback(() => {
    if (reducedMotion) return;
    setHopping(true);
    window.clearTimeout(hopTimer.current);
    hopTimer.current = window.setTimeout(() => setHopping(false), 550);
  }, [reducedMotion]);

  // Sit on the current perch for a bit.
  const sit = useCallback((ms: number) => {
    modeRef.current = 'sit';
    setWalking(false);
    sitUntil.current = Date.now() + ms;
  }, []);

  // Arc-jump to an anchor. The ONLY time the pet leaves solid ground —
  // everything else is horizontal walking along a surface.
  const jumpTo = useCallback((anchor: { x: number; y: number }, perch: Element | null) => {
    jumpFrom.current = { ...posRef.current };
    jumpT.current = 0;
    walkTarget.current = anchor;
    walkPerch.current = perch;
    acquiredAt.current = Date.now();
    hitEdge.current = false;
    setDirection(anchor.x >= posRef.current.x ? 1 : -1);
    modeRef.current = 'jump';
    setWalking(true);
  }, []);

  // Arc-jump onto a tour surface at a random spot. Validity-gated: without
  // this check the decide loop kept launching him at titles whose seat had
  // left the standable band — land, get evicted by the strict path, launch
  // again, forever. Now he simply sits and waits for a real seat.
  const jumpToSurface = useCallback(
    (el: Element) => {
      if (!landingValid(el, liveHeight())) return false;
      const anchor = anchorOf(el, undefined, tightFor(el), liveHeight());
      if (!anchor) return false;
      dockedRef.current = false;
      jumpTo(anchor, el);
      return true;
    },
    [jumpTo, tightFor, liveHeight],
  );

  // Stroll the full width of a surface, usually heading for the far edge.
  // Titles are strolled on their words; shells on their full top edge.
  const strollOn = useCallback(
    (el: Element) => {
      const span = spanOf(el, tightFor(el));
      if (!span) return false;
      const { minX, maxX } = span;
      const farEdge =
        Math.abs(posRef.current.x - minX) > Math.abs(posRef.current.x - maxX) ? minX : maxX;
      const targetX =
        Math.random() < 0.7 ? farEdge : minX + Math.random() * Math.max(0, maxX - minX);
      const anchor = anchorOf(el, targetX, tightFor(el), liveHeight());
      if (!anchor) return false;
      walkTarget.current = anchor;
      setDirection(anchor.x >= posRef.current.x ? 1 : -1);
      modeRef.current = 'stroll';
      setWalking(true);
      return true;
    },
    [tightFor, liveHeight],
  );

  /** Primary surface for a stage (bottom dock handled separately). */
  function primarySurface(tour: Tour, stage: StageId): Element | null {
    switch (stage) {
      case 'hero':
        return tour.hero;
      case 'work':
        return tour.workTitle ?? tour.cards[0] ?? null;
      case 'toolkit':
        return tour.toolkit;
      case 'life':
        return tour.lifeTitle;
      case 'connect':
        return tour.connect;
      case 'bottom':
        return null;
    }
  }

  /** Every surface a stage owns — for fallback landings. */
  function stageSurfaces(tour: Tour, stage: StageId): Element[] {
    switch (stage) {
      case 'hero':
        return [tour.hero].filter((el): el is Element => el !== null);
      case 'work':
        return [tour.workTitle, ...tour.cards].filter((el): el is Element => el !== null);
      case 'toolkit':
        return [tour.toolkit].filter((el): el is Element => el !== null);
      case 'life':
        return [tour.lifeTitle].filter((el): el is Element => el !== null);
      case 'connect':
        return [tour.connect].filter((el): el is Element => el !== null);
      case 'bottom':
        return [];
    }
  }

  function mostInView(els: Element[]): Element | null {
    let best: Element | null = null;
    let bestScore = 40;
    for (const el of els) {
      const r = cachedRect(el);
      const vis = Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0);
      if (vis > bestScore) {
        bestScore = vis;
        best = el;
      }
    }
    return best;
  }

  // Travel to a stage's primary surface — the scripted jump on scroll.
  // Mid-jump requests wait in line: every arc commits to its landing.
  const goToStage = useCallback(
    (stage: StageId) => {
      trail(`go:${stage}<-${stageRef.current}/${modeRef.current}`);
      if (modeRef.current === 'jump') {
        pendingStageRef.current = stage;
        return;
      }
      pendingStageRef.current = null;
      // Refresh landmarks on every stage entry — Life and Work hydrate
      // lazily (client:visible), so the tour may have been built blind.
      tourRef.current = buildTour();
      const tour = tourRef.current;
      stageRef.current = stage;
      stageVisits.current[stage] += 1;
      if (stage === 'bottom') {
        dockedRef.current = true;
        jumpTo({ x: clampX(posRef.current.x), y: clampY(window.innerHeight - 100) }, null);
        return;
      }
      dockedRef.current = false;
      if (liveRef.current.sleeping) {
        // Teleport the napper — no arc jumps in your sleep.
        const el = primarySurface(tour, stage);
        const anchor = el ? anchorOf(el, undefined, tightFor(el), liveHeight()) : null;
        if (el && anchor) {
          walkPerch.current = el;
          walkTarget.current = anchor;
          setPos(anchor);
        }
        modeRef.current = 'sit';
        setWalking(false);
        sitUntil.current = Date.now() + 2500;
        return;
      }
      const el = primarySurface(tour, stage);
      if (el && jumpToSurface(el)) {
        return;
      }
      // Primary seat not standable (e.g. work title still too high) — try
      // ANY standable surface this stage owns before giving up, so he
      // doesn't ride the old stage's perch off-screen waiting for decide.
      const hop = nearestLanding(
        posRef.current,
        stageSurfaces(tour, stage),
        tightFor,
        liveHeight(),
      );
      if (hop) {
        dockedRef.current = false;
        jumpTo(hop.anchor, hop.el);
        return;
      }
      // Nothing standable — sit and wait for one.
      modeRef.current = 'sit';
      setWalking(false);
      sitUntil.current = Date.now() + 2000;
    },
    [jumpTo, jumpToSurface, tightFor, trail, liveHeight],
  );

  // Wander: the pet lives on solid stuff. It sits, strolls the width of
  // whatever it's on, and arc-jumps to the next surface. Never glides
  // diagonally through empty air.
  useEffect(() => {
    if (reducedMotion) return;
    const step = window.setInterval(() => {
      if (document.hidden) return;
      const live = liveRef.current;
      if (live.grabbed || live.dizzy) return;
      // Don't fidget while the visitor is selecting text — be considerate.
      const selection = typeof window.getSelection === 'function' ? window.getSelection() : null;
      if (selection && !selection.isCollapsed && modeRef.current !== 'jump') return;
      const previous = posRef.current;
      const perch = walkPerch.current;
      const mode = modeRef.current;

      // Sitting or napping: GLUED to the perch — y follows its true
      // position (no viewport clamp), so he rides it under the header or
      // off-screen rather than hopping around hunting for a landing.
      if (live.sleeping || mode === 'sit') {
        if (perch && !stageOwnsPerch(tourRef.current, stageRef.current, perch)) {
          walkPerch.current = null;
        } else if (perch) {
          const anchor = anchorOf(perch, previous.x, tightFor(perch), liveHeight(), true);
          if (!anchor) {
            walkPerch.current = null;
          } else if (Math.abs(anchor.y - previous.y) > 1) {
            setPos({ x: previous.x, y: anchor.y });
          }
          return;
        }
        return;
      }

      // Jump: parabolic arc from takeoff to landing. The target homes in on
      // the live perch position, so scrolling mid-jump curves the landing.
      if (mode === 'jump') {
        jumpT.current += TICK_MS / JUMP_MS;
        const jumpPerch = walkPerch.current;
        if (jumpPerch) {
          const liveAnchor = anchorOf(
            jumpPerch,
            walkTarget.current.x,
            tightFor(jumpPerch),
            liveHeight(),
          );
          if (liveAnchor) walkTarget.current = liveAnchor;
        }
        const target = walkTarget.current;
        if (jumpT.current >= 1) {
          // Land on a freshly measured seat, not the mid-arc target: the
          // page may have scrolled during the jump, and the stale target
          // planted him on the letters before the y-glue climbed him off.
          let landing = target;
          if (jumpPerch) {
            const fresh = anchorOf(jumpPerch, target.x, tightFor(jumpPerch), liveHeight());
            if (fresh) landing = fresh;
          }
          setPos(landing);
          acquiredAt.current = Date.now();
          trail(`land@${stageRef.current}`);
          // A stage change queued mid-jump takes off immediately — snappy chains.
          const pending = pendingStageRef.current;
          pendingStageRef.current = null;
          if (pending && pending !== stageRef.current) {
            modeRef.current = 'sit';
            goToStage(pending);
            return;
          }
          // Life stage stays bouncy — barely lands before hopping on.
          sit(stageRef.current === 'life' ? 500 + Math.random() * 800 : 500 + Math.random() * 700);
          return;
        }
        // Game-like lunge: shoot out fast (ease-out), arc over, stick it.
        const t = jumpT.current;
        const xe = 1 - Math.pow(1 - t, 3);
        setPos({
          x: jumpFrom.current.x + (target.x - jumpFrom.current.x) * xe,
          y:
            jumpFrom.current.y +
            (target.y - jumpFrom.current.y) * t -
            Math.sin(Math.PI * t) * ARC_H,
        });
        return;
      }

      // Stroll: horizontal steps along the current surface's top edge.
      // y never moves on its own — no climbing on air.
      const docked = dockedRef.current && !perch;
      if (perch || docked) {
        let y: number;
        let lo: number;
        let hi: number;
        if (perch) {
          if (!landingValid(perch, liveHeight())) {
            // Surface left the standable band mid-stroll: stop walking and
            // ride it out — the sit-branch glue keeps him attached to his
            // perch's true position. No eviction hops, no fake floor.
            modeRef.current = 'sit';
            setWalking(false);
            sitUntil.current = Date.now() + 600;
            return;
          }
          const tight = tightFor(perch);
          const anchor = anchorOf(perch, walkTarget.current.x, tight, liveHeight());
          if (!anchor) {
            // Surface vanished mid-stroll — head back to the stage script.
            walkPerch.current = null;
            modeRef.current = 'sit';
            setWalking(false);
            sitUntil.current = Date.now();
            return;
          }
          y = anchor.y;
          const span = spanOf(perch, tight);
          if (!span) {
            walkPerch.current = null;
            modeRef.current = 'sit';
            setWalking(false);
            return;
          }
          lo = span.minX;
          hi = span.maxX;
        } else {
          y = clampY(window.innerHeight - 100);
          lo = 12;
          hi = Math.max(lo, window.innerWidth - 76);
        }
        const dx = walkTarget.current.x - previous.x;
        if (Math.abs(dx) < 6) {
          // Reached the end of this stretch — brief pause; likely jumping next.
          hitEdge.current = previous.x <= lo + 6 || previous.x >= hi - 6;
          sit(400 + Math.random() * 600);
          return;
        }
        setDirection(dx > 0 ? 1 : -1);
        setPos({
          x: clampX(previous.x + Math.sign(dx) * Math.min(STROLL_STEP, Math.abs(dx))),
          y,
        });
        return;
      }

      // Surfaceless (rare) — the decide loop will put him back on script.
      modeRef.current = 'sit';
      setWalking(false);
    }, TICK_MS);
    const decide = window.setInterval(() => {
      const live = liveRef.current;
      if (document.hidden || live.grabbed || live.dizzy || live.sleeping) return;
      if (modeRef.current !== 'sit' || Date.now() < sitUntil.current) return;
      const tour = tourRef.current;
      const stage = stageRef.current;
      const perch = walkPerch.current;
      const H = liveHeight();

      // HERO: lives on the greeting and nowhere else. Only strolls its width.
      if (stage === 'hero') {
        if (!tour.hero) return;
        if (perch !== tour.hero) {
          jumpToSurface(tour.hero);
          return;
        }
        strollOn(tour.hero);
        return;
      }

      // TOOLKIT: sits on the title. If the visitor idles here (not scrolling),
      // he sighs about the break — once per visit.
      if (stage === 'toolkit') {
        if (!tour.toolkit) return;
        if (perch !== tour.toolkit) {
          jumpToSurface(tour.toolkit);
          return;
        }
        const visits = stageVisits.current.toolkit;
        if (
          Date.now() - lastScrollAt.current > 4000 &&
          lastRestKey.current !== `toolkit-${visits}`
        ) {
          lastRestKey.current = `toolkit-${visits}`;
          say(pickCycle(REST_LINES, visits), 4200);
          sit(2600);
          return;
        }
        if (Math.random() < 0.4) strollOn(tour.toolkit);
        else sit(2000);
        return;
      }

      // LIFE: rests fixed on the title and watches the reel. The photos
      // spin on their own — he stays planted, no pacing, no hopping.
      // One "watching the reel" line per visit, like the toolkit rest sigh.
      if (stage === 'life') {
        if (!tour.lifeTitle) {
          sit(1500);
          return;
        }
        if (perch !== tour.lifeTitle) {
          jumpToSurface(tour.lifeTitle);
          return;
        }
        const visits = stageVisits.current.life;
        if (lastRestKey.current !== `life-${visits}`) {
          lastRestKey.current = `life-${visits}`;
          say(pickCycle(LIFE_LINES, visits), 4200);
        }
        sit(4000);
        return;
      }

      // CONNECT: strolls the title width.
      if (stage === 'connect') {
        if (!tour.connect) return;
        if (perch !== tour.connect) {
          jumpToSurface(tour.connect);
          return;
        }
        strollOn(tour.connect);
        return;
      }

      // BOTTOM DOCK: at page end he alternates — strolls the "Let's
      // connect" title when its seat is genuinely on screen, and paces
      // the floor. No ping-pong: the stage owns both perches, and each
      // hop up is followed by a real stay, then a deliberate drop down.
      if (stage === 'bottom') {
        if (tour.connect && perch === tour.connect) {
          // On the title: stroll it a while, then head back to the floor.
          if (hitEdge.current || Date.now() - acquiredAt.current > 9000) {
            hitEdge.current = false;
            dockedRef.current = true;
            walkPerch.current = null;
            jumpTo({ x: clampX(posRef.current.x), y: clampY(window.innerHeight - 100) }, null);
            return;
          }
          if (Math.random() < 0.7) strollOn(tour.connect);
          else sit(2000);
          return;
        }
        if (!dockedRef.current) {
          dockedRef.current = true;
          walkPerch.current = null;
          jumpTo({ x: clampX(posRef.current.x), y: clampY(window.innerHeight - 100) }, null);
          return;
        }
        // Hop up only when the title's seat is actually standable —
        // rectInViewport alone sent him leaping at seats off-screen.
        if (tour.connect && landingValid(tour.connect, H) && Math.random() < 0.3) {
          if (jumpToSurface(tour.connect)) return;
        }
        const w = window.innerWidth;
        const targetX =
          Math.random() < 0.7
            ? posRef.current.x < w / 2
              ? w - 76
              : 12
            : 12 + Math.random() * Math.max(0, w - 88);
        walkTarget.current = { x: clampX(targetX), y: clampY(window.innerHeight - 100) };
        setDirection(walkTarget.current.x >= posRef.current.x ? 1 : -1);
        modeRef.current = 'stroll';
        setWalking(true);
        return;
      }

      // WORK: title + the three case-study shells, never inside the content.
      // Stopped on a card? Stroll its top edge. At the edge, jump on.
      // Cards hydrate lazily — refresh the tour if they were missing.
      if (tour.cards.length === 0) {
        tourRef.current = buildTour();
      }
      const fresh = tourRef.current;
      const workTitle = fresh.workTitle;
      const cards = fresh.cards;
      const workSurfaces = workTitle ? [workTitle, ...cards] : [...cards];
      const onTourSurface =
        perch && (perch === workTitle || cards.includes(perch)) && landingValid(perch, H);
      if (!onTourSurface) {
        // Fresh arrival or stopped between cards: closest standable surface.
        const hop = nearestLanding(posRef.current, workSurfaces, tightFor, H);
        if (hop) {
          jumpTo(hop.anchor, hop.el);
          return;
        }
        sit(1500);
        return;
      }
      if (perch === workTitle) {
        const visCards = cards.filter((el) => landingValid(el, H));
        if (visCards.length > 0 && Math.random() < 0.65) {
          const hop = nearestLanding(posRef.current, visCards, tightFor, H);
          if (hop) {
            jumpTo(hop.anchor, hop.el);
            return;
          }
        }
        if (workTitle) strollOn(workTitle);
        return;
      }
      // On a card: keep strolling it, or hop to the next card in DOM order.
      // If the current card has mostly scrolled away but a sibling owns the
      // screen, jump straight there instead of finishing the stroll.
      const visH = (el: Element): number => {
        const r = cachedRect(el);
        return Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0);
      };
      if (perch && perch !== workTitle) {
        const best = mostInView(cards.filter((el) => el !== perch && landingValid(el, H)));
        if (best && visH(best) > Math.max(260, visH(perch) + 150)) {
          const hop = nearestLanding(posRef.current, [best], tightFor, H);
          if (hop) {
            jumpTo(hop.anchor, hop.el);
            return;
          }
        }
      }
      const overstayed = Date.now() - acquiredAt.current > 14000;
      if (hitEdge.current || overstayed) {
        hitEdge.current = false;
        const idx = perch ? cards.indexOf(perch) : -1;
        const next = idx >= 0 ? cards[(idx + 1) % cards.length] : null;
        if (next && landingValid(next, H)) {
          jumpToSurface(next);
          return;
        }
        if (next) {
          // Next card isn't standable yet — grab the closest work surface that is.
          const hop = nearestLanding(
            posRef.current,
            workTitle ? [workTitle, ...cards] : [...cards],
            tightFor,
            H,
          );
          if (hop) {
            jumpTo(hop.anchor, hop.el);
            return;
          }
        }
      }
      if (perch) strollOn(perch);
    }, 2000);
    return () => {
      window.clearInterval(step);
      window.clearInterval(decide);
    };
  }, [
    reducedMotion,
    sit,
    strollOn,
    jumpToSurface,
    jumpTo,
    say,
    tightFor,
    goToStage,
    trail,
    liveHeight,
  ]);

  // Scroll: the pet jumps along with the page while you scroll, and
  // chatters about it every so often. Idle: a drowsy line after 30s.
  const lastScrollHop = useRef<number>(0);
  useEffect(() => {
    let lastY = window.scrollY;
    let frame = 0;

    const pokeIdle = () => {
      window.clearTimeout(idleTimer.current);
      idleTimer.current = window.setTimeout(() => {
        if (document.hidden) return;
        // No sleep-talking.
        const live = liveRef.current;
        if (live.sleeping || live.dizzy) return;
        say(pickCycle(IDLE_LINES, Date.now() % 1000));
      }, 30_000);
    };
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        const y = window.scrollY;
        const velocity = Math.abs(y - lastY);
        lastY = y;
        lastScrollAt.current = Date.now();
        const live = liveRef.current;
        const canMove = !reducedMotion && !live.grabbed && !live.dizzy;
        // Ride the current surface on EVERY scroll frame, even while
        // smooth-scroll coasts under the velocity threshold — freezing
        // there detached him from the perch and the next tick snapped
        // him back, which read as constant glitching.
        if (
          canMove &&
          walkPerch.current &&
          modeRef.current !== 'jump' &&
          landingValid(walkPerch.current, liveHeight())
        ) {
          const anchor = anchorOf(
            walkPerch.current,
            posRef.current.x,
            tightFor(walkPerch.current),
            liveHeight(),
          );
          if (anchor && Math.abs(anchor.y - posRef.current.y) > 1) {
            setPos({ x: posRef.current.x, y: anchor.y });
          }
        }
        // Stage ownership follows CUMULATIVE distance, not per-event
        // velocity: a slow wheel scroll never crosses the velocity gate
        // but still moves whole pages — he used to stay glued to his
        // first perch and ride it off-screen.
        if (canMove && Math.abs(y - lastStageY.current) > 60) {
          lastStageY.current = y;
          const stage = computeStage(tourRef.current);
          if (stage !== stageRef.current) {
            goToStage(stage);
          }
        }
        if (canMove && velocity > 12) {
          if (
            stageRef.current === 'work' &&
            !live.sleeping &&
            modeRef.current !== 'jump' &&
            Date.now() - lastCardHop.current > 900
          ) {
            // Scrolling through work: sampatti → gurukool → evently, in order —
            // but only onto cards with a real seat on screen.
            lastCardHop.current = Date.now();
            const scrollH = liveHeight();
            const cards = tourRef.current.cards.filter((el) => landingValid(el, scrollH));
            if (cards.length > 0) {
              const current = walkPerch.current;
              const idx = current ? cards.indexOf(current) : -1;
              const next = idx >= 0 ? cards[(idx + 1) % cards.length] : cards[0];
              jumpToSurface(next);
            }
          }
          // Bounce along with the scroll — only on deliberate flicks, so
          // gentle scrolling doesn't twitch him every 650ms.
          if (
            velocity > 60 &&
            modeRef.current !== 'jump' &&
            !live.sleeping &&
            Date.now() - lastScrollHop.current > 650
          ) {
            lastScrollHop.current = Date.now();
            hop();
          }
          if (Date.now() - lastScrollLine.current > 9000) {
            lastScrollLine.current = Date.now();
            say(pickCycle(SCROLL_LINES, Math.floor(y / 400)));
          }
        }
        pokeIdle();
        frame = 0;
      });
    };

    const onActivity = () => pokeIdle();
    const onResize = () => {
      tourRef.current = buildTour();
      setPos((previous) => ({ x: clampX(previous.x), y: clampY(previous.y) }));
    };
    pokeIdle();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pointermove', onActivity, { passive: true });
    window.addEventListener('keydown', onActivity);
    window.addEventListener('resize', onResize);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.clearTimeout(idleTimer.current);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pointermove', onActivity);
      window.removeEventListener('keydown', onActivity);
      window.removeEventListener('resize', onResize);
    };
  }, [reducedMotion, say, hop, goToStage, jumpToSurface, tightFor, liveHeight]);

  useEffect(
    () => () => {
      window.clearTimeout(bubbleTimer.current);
      window.clearTimeout(persistTimer.current);
      window.clearTimeout(idleTimer.current);
      window.clearTimeout(holdTimer.current);
      window.clearTimeout(wakeTimer.current);
      window.clearTimeout(hopTimer.current);
    },
    [],
  );

  const updateStats = useCallback(
    (patch: Partial<PetSave['stats']>, xpGain = 5) => {
      const previous = saveRef.current;
      const next: PetSave = {
        ...previous,
        stats: {
          fullness: Math.min(100, Math.max(0, previous.stats.fullness + (patch.fullness ?? 0))),
          happiness: Math.min(100, Math.max(0, previous.stats.happiness + (patch.happiness ?? 0))),
          energy: Math.min(100, Math.max(0, previous.stats.energy + (patch.energy ?? 0))),
        },
        xp: previous.xp + xpGain,
        lastVisit: Date.now(),
      };
      saveRef.current = next;
      setSave(next);
      if (growthStage(previous.xp) !== growthStage(next.xp)) {
        window.setTimeout(() => say('look... i grew!!', 4000), 1200);
      }
    },
    [say],
  );

  const lowestNeed = useCallback((): 'hungry' | 'sleepy' | 'bored' | 'happy' => {
    const current = saveRef.current;
    if (!current) return 'happy';
    if (current.stats.energy < 35) return 'sleepy';
    if (current.stats.fullness < 45) return 'hungry';
    if (current.stats.happiness < 45) return 'bored';
    return 'happy';
  }, []);

  const hintForNeed = (need: ReturnType<typeof lowestNeed>): string => {
    switch (need) {
      case 'hungry':
        return HINT_HUNGRY;
      case 'sleepy':
        return HINT_SLEEPY;
      case 'bored':
        return HINT_BORED;
      case 'happy':
        return HINT_HAPPY;
    }
  };

  /** Hover (mouse only): whisper what it needs. Throttled so strolling under
      a parked cursor doesn't make him repeat himself. */
  const onHover = (event: React.PointerEvent) => {
    if (event.pointerType !== 'mouse' || sleeping || dizzy || grabbed) return;
    const hint = hintForNeed(lowestNeed());
    const last = lastHint.current;
    if (last.text === hint && Date.now() - last.at < 6000) return;
    lastHint.current = { text: hint, at: Date.now() };
    say(hint);
  };

  /** Click/tap: do whatever it needs most right now. */
  const care = useCallback(() => {
    if (sleeping) {
      // Tapping a napping pet wakes it gently.
      window.clearTimeout(wakeTimer.current);
      setSleeping(false);
      say(pickCycle(WAKE_LINES, Date.now() % 1000));
      return;
    }
    if (dizzy || grabbed) return;
    const need = lowestNeed();
    if (need === 'sleepy') {
      setSleeping(true);
      modeRef.current = 'sit';
      pendingStageRef.current = null;
      setWalking(false);
      updateStats({ energy: 26, fullness: -3 }, 4);
      say(pickCycle(SLEEP_LINES, saveRef.current.xp + 2), 4500);
      window.clearTimeout(wakeTimer.current);
      wakeTimer.current = window.setTimeout(() => {
        setSleeping(false);
        // Linger a beat before wandering off again.
        sitUntil.current = Date.now() + 1500;
        say(pickCycle(WAKE_LINES, Date.now() % 1000));
      }, 6000);
      return;
    }
    if (need === 'hungry') {
      updateStats({ fullness: 16, happiness: 4, energy: -2 });
      say(pickCycle(FEED_LINES, saveRef.current.xp));
      hop();
      return;
    }
    if (need === 'bored') {
      updateStats({ happiness: 16, fullness: -4, energy: -6 });
      say(pickCycle(PLAY_LINES, saveRef.current.xp + 1));
      hop();
      return;
    }
    updateStats({ happiness: 4 }, 2);
    say(pickCycle(POKE_LINES, saveRef.current.xp + saveRef.current.visitCount));
    hop();
  }, [dizzy, grabbed, hop, lowestNeed, sleeping, say, updateStats]);

  const triggerDizzy = useCallback(() => {
    if (Date.now() < dizzyCooldown.current) return;
    dizzyCooldown.current = Date.now() + 4000;
    setDizzy(true);
    // If shaken mid-jump, land first — no hanging frozen in mid-air.
    if (modeRef.current === 'jump') {
      setPos({ ...walkTarget.current });
      acquiredAt.current = Date.now();
    }
    modeRef.current = 'sit';
    pendingStageRef.current = null;
    setWalking(false);
    setSave((previous) => ({
      ...previous,
      stats: { ...previous.stats, energy: Math.max(0, previous.stats.energy - 5) },
    }));
    say(pickCycle(DIZZY_LINES, Date.now() % 1000), 3600);
    window.setTimeout(() => setDizzy(false), 2500);
  }, [say]);

  const onSpritePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const dragStateCurrent = dragState.current;
    dragStateCurrent.holding = true;
    dragStateCurrent.moved = false;
    dragStateCurrent.shakes = 0;
    dragStateCurrent.startX = event.clientX;
    dragStateCurrent.startY = event.clientY;
    dragStateCurrent.baseX = posRef.current.x;
    dragStateCurrent.baseY = posRef.current.y;
    dragStateCurrent.lastX = event.clientX;
    dragStateCurrent.lastY = event.clientY;
    dragStateCurrent.lastT = Date.now();
    event.currentTarget.setPointerCapture(event.pointerId);
    window.clearTimeout(holdTimer.current);
    // Reduced motion: no pick-up. Napping: the tap itself is the wake-up
    // (see care()) — but the press is still tracked so endGrab can tell
    // a tap from a drag and answer every click.
    if (reducedMotion || sleeping) return;
    holdTimer.current = window.setTimeout(() => {
      if (dragState.current.holding) {
        modeRef.current = 'sit';
        pendingStageRef.current = null;
        setWalking(false);
        setGrabbed(true);
        say(pickCycle(PICKUP_LINES, saveRef.current.visitCount + saveRef.current.xp));
      }
    }, 140);
  };

  const onSpritePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const dragStateCurrent = dragState.current;
    if (!dragStateCurrent.holding) return;
    const dx = event.clientX - dragStateCurrent.startX;
    const dy = event.clientY - dragStateCurrent.startY;
    if (Math.abs(dx) + Math.abs(dy) > 6) dragStateCurrent.moved = true;
    if (!grabbed) return;

    const now = Date.now();
    const dt = Math.max(1, now - dragStateCurrent.lastT);
    const speed =
      (Math.abs(event.clientX - dragStateCurrent.lastX) +
        Math.abs(event.clientY - dragStateCurrent.lastY)) /
      dt;
    if (speed > 1.4) dragStateCurrent.shakes += 1;
    else dragStateCurrent.shakes = Math.max(0, dragStateCurrent.shakes - 1);
    dragStateCurrent.lastX = event.clientX;
    dragStateCurrent.lastY = event.clientY;
    dragStateCurrent.lastT = now;
    // It follows your cursor while held — drop it wherever, it stays there.
    setPos({
      x: clampX(dragStateCurrent.baseX + dx),
      y: clampY(dragStateCurrent.baseY + dy),
    });
    if (dragStateCurrent.shakes >= 7) {
      dragStateCurrent.shakes = 0;
      triggerDizzy();
    }
  };

  const endGrab = () => {
    const dragStateCurrent = dragState.current;
    window.clearTimeout(holdTimer.current);
    if (!dragStateCurrent.holding) return;
    dragStateCurrent.holding = false;
    if (grabbed) {
      setGrabbed(false);
      // Land on the nearest scripted surface; otherwise rejoin the current stage.
      const dropPos = posRef.current;
      let best: { el: Element; anchor: { x: number; y: number }; d: number } | null = null;
      for (const el of tourSurfaces(tourRef.current)) {
        if (!landingValid(el, liveHeight())) continue;
        const anchor = anchorOf(el, dropPos.x, tightFor(el), liveHeight());
        if (!anchor) continue;
        const d = Math.abs(anchor.x - dropPos.x) + Math.abs(anchor.y - dropPos.y);
        if (d < 240 && (!best || d < best.d)) best = { el, anchor, d };
      }
      dockedRef.current = false;
      pendingStageRef.current = null;
      if (best) {
        jumpTo(best.anchor, best.el);
      } else {
        goToStage(stageRef.current);
      }
      if (!dizzy) {
        say(pickCycle(DROP_LINES, Date.now() % 1000));
        hop();
      }
    } else if (!dragStateCurrent.moved) {
      care();
    }
  };

  const stage = growthStage(save.xp);
  // Timer-driven stride (~340ms/step): legs step at a calm amble even
  // though horizontal speed is now slower. Standing still, napping, held,
  // or dizzy holds the rest pose.
  const [stride, setStride] = useState<0 | 1>(0);
  useEffect(() => {
    if (reducedMotion || !walking || sleeping || grabbed || dizzy) return;
    const id = window.setInterval(() => {
      setStride((s) => ((s + 1) % 2) as 0 | 1);
    }, STRIDE_MS);
    return () => window.clearInterval(id);
  }, [reducedMotion, walking, sleeping, grabbed, dizzy]);
  const legFrame = stride;
  // Near the top of the viewport the bubble flips below so it stays on screen.
  const bubbleBelow = pos.y < 190;

  return (
    <MotionConfig reducedMotion="user">
      <div
        className="pointer-events-none fixed inset-0 z-[60] transition-opacity duration-300"
        aria-label="Tiny portfolio pet"
        style={{ opacity: placed ? 1 : 0, visibility: placed ? 'visible' : 'hidden' }}
      >
        {/* The character itself — no box, no chrome. Just a little guy. */}
        {/* Position layer: x/y only, one short uniform tween. Instant snaps
            while sitting made every scroll-time reseat visibly jump; the
            entrance is safe because he's hidden until seated. */}
        <motion.div
          animate={{ x: pos.x, y: pos.y }}
          transition={{ duration: 0.12 }}
          className="pointer-events-auto relative flex w-fit flex-col"
        >
          {/* Character layer: bob, bounce, pick-me-up scale — never position. */}
          <motion.div
            animate={
              reducedMotion || walking || sleeping
                ? { y: 0, scale: 1 }
                : grabbed
                  ? { y: 0, scale: 1.15 }
                  : hopping
                    ? { y: -22, scale: 1.08 }
                    : { y: [0, -3, 0], scale: 1 }
            }
            transition={
              grabbed || hopping
                ? { duration: 0.5 }
                : { duration: 2.6, repeat: Infinity, ease: 'easeInOut' }
            }
            className="relative flex w-fit flex-col"
          >
            {/* Bubbles float ABOVE/BELOW the sprite, never in flow — an
                in-flow bubble pushed the sprite ~54px down into the title
                letters whenever he spoke, then popped him back up when it
                cleared. That was the "standing on the letters" bug. */}
            {!bubbleBelow ? (
              <div className="pointer-events-none absolute bottom-full left-0 mb-2 w-[172px]">
                {bubble ? (
                  <motion.div
                    key={bubble.id}
                    role="status"
                    aria-live="polite"
                    initial={{ opacity: 0, y: 6, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    className="border-border bg-card/95 pointer-events-none max-w-[172px] rounded-xl rounded-bl-sm border px-2.5 py-1.5 text-xs leading-snug shadow-lg backdrop-blur"
                  >
                    {bubble.text}
                  </motion.div>
                ) : null}
              </div>
            ) : null}
            <div
              role="button"
              tabIndex={0}
              aria-label="Tiny pet. Hover to see what it needs, click to care for it."
              onPointerDown={onSpritePointerDown}
              onPointerMove={onSpritePointerMove}
              onPointerUp={endGrab}
              onPointerCancel={endGrab}
              onPointerEnter={onHover}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  care();
                }
              }}
              className="focus-visible:ring-ring w-fit cursor-pointer touch-none rounded-lg select-none focus-visible:ring-2 focus-visible:outline-none"
              style={{
                filter: 'drop-shadow(0 4px 10px rgb(0 0 0 / 0.45))',
                transform: `scaleX(${direction})`,
              }}
            >
              <MemoPixelSprite
                stage={stage}
                dizzy={dizzy}
                sleeping={sleeping}
                legFrame={legFrame}
              />
            </div>
            {bubbleBelow ? (
              <div className="pointer-events-none absolute top-full left-0 mt-2 w-[172px]">
                {bubble ? (
                  <motion.div
                    key={bubble.id}
                    role="status"
                    aria-live="polite"
                    initial={{ opacity: 0, y: -6, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    className="border-border bg-card/95 pointer-events-none max-w-[172px] rounded-xl rounded-tl-sm border px-2.5 py-1.5 text-xs leading-snug shadow-lg backdrop-blur"
                  >
                    {bubble.text}
                  </motion.div>
                ) : null}
              </div>
            ) : null}

            {dizzy ? (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-3 left-1/2 flex -translate-x-1/2 gap-0.5 text-[10px]"
              >
                <motion.span
                  animate={{ y: [0, -3, 0], rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity }}
                >
                  ★
                </motion.span>
                <motion.span
                  animate={{ y: [0, -4, 0], rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, delay: 0.15 }}
                >
                  ★
                </motion.span>
                <motion.span
                  animate={{ y: [0, -3, 0], rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, delay: 0.3 }}
                >
                  ★
                </motion.span>
              </div>
            ) : null}
            {sleeping ? (
              <motion.div
                aria-hidden="true"
                className="text-muted-foreground pointer-events-none absolute -top-4 right-1 text-sm font-bold"
                animate={{ y: [0, -6], opacity: [1, 0.4] }}
                transition={{ duration: 1.4, repeat: Infinity }}
              >
                z
              </motion.div>
            ) : null}
          </motion.div>
        </motion.div>
      </div>
    </MotionConfig>
  );
}
