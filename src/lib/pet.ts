export const PET_STORAGE_KEY = 'tama-pet-v1';

export interface PetStats {
  fullness: number;
  happiness: number;
  energy: number;
}

export type GrowthStage = 'baby' | 'friend' | 'chonk';

export interface PetSave {
  stats: PetStats;
  xp: number;
  visitCount: number;
  lastVisit: number;
}

export function defaultSave(now = Date.now()): PetSave {
  return {
    stats: { fullness: 70, happiness: 70, energy: 80 },
    xp: 0,
    visitCount: 0,
    lastVisit: now,
  };
}

function clampStat(value: number): number {
  if (Number.isNaN(value)) return 50;
  return Math.min(100, Math.max(0, Math.round(value)));
}

export function clampStats(stats: PetStats): PetStats {
  return {
    fullness: clampStat(stats.fullness),
    happiness: clampStat(stats.happiness),
    energy: clampStat(stats.energy),
  };
}

export function isValidSave(value: unknown): value is PetSave {
  if (typeof value !== 'object' || value === null) return false;
  const save = value as Record<string, unknown>;
  if (typeof save.xp !== 'number' || typeof save.visitCount !== 'number') return false;
  if (typeof save.lastVisit !== 'number' || typeof save.stats !== 'object' || save.stats === null) {
    return false;
  }
  const stats = save.stats as Record<string, unknown>;
  return (
    typeof stats.fullness === 'number' &&
    typeof stats.happiness === 'number' &&
    typeof stats.energy === 'number'
  );
}

export function loadSave(): PetSave | null {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PET_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isValidSave(parsed)) return null;
    return { ...parsed, stats: clampStats(parsed.stats) };
  } catch {
    return null;
  }
}

export function persistSave(save: PetSave): void {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') return;
  try {
    window.localStorage.setItem(PET_STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Private mode / quota — pet simply forgets, which is fine.
  }
}

/** Light decay while away. Floors at 20 so the pet never feels punished. */
export function decayForAway(stats: PetStats, hoursAway: number): PetStats {
  const safeHours = Math.min(72, Math.max(0, hoursAway));
  const loss = safeHours * 1.5;
  return clampStats({
    fullness: Math.max(20, stats.fullness - loss),
    happiness: Math.max(20, stats.happiness - loss * 0.8),
    energy: Math.min(100, stats.energy + safeHours * 2),
  });
}

export function growthStage(xp: number): GrowthStage {
  if (xp >= 80) return 'chonk';
  if (xp >= 30) return 'friend';
  return 'baby';
}

export function hoursSince(timestamp: number, now = Date.now()): number {
  return Math.max(0, (now - timestamp) / 3_600_000);
}

export function pickCycle(lines: readonly string[], seed: number): string {
  if (lines.length === 0) return '';
  const index = Math.abs(seed) % lines.length;
  return lines[index];
}

export const WELCOME_BACK_LINES = [
  'hey... you came back!',
  'missed youuu...',
  'you remembered me... yay!',
  'i saved you a crumb...',
  'hi hi! i waited nicely...',
] as const;

export const FIRST_MEET_LINES = [
  'h-hi... i live here now...',
  'oh! a visitor... be gentle pls...',
  'i was napping on the title... hi!',
] as const;

export const FEED_LINES = [
  'nom nom... thank you...',
  'yumyum... my tummy is happy...',
  '*happy wiggle* more pls... maybe...',
  'crumb acquired... bliss...',
] as const;

export const PLAY_LINES = [
  'wheee! again again!',
  'hehe that tickles...',
  'i win! ...did i win?',
  'zoomies!! ...tiny zoomies...',
] as const;

export const SLEEP_LINES = [
  'shhh... napping...',
  'zzz... dream of snacks...',
  '*yawn* just five more minutes...',
] as const;

export const WAKE_LINES = [
  "...i'm up! did i miss anything?",
  'good nap... i feel sparkly...',
] as const;

export const PICKUP_LINES = [
  'wheee! put me down gently pls...',
  'whoa... so high up...',
  'hehe... hold still-ish...',
] as const;

export const DROP_LINES = [
  'oof... bouncy landing!',
  'whee... that was fun...',
  'ground! my favorite...',
] as const;

export const DIZZY_LINES = [
  'ouchie... dizzy...',
  'too spinny... stars...',
  'my pixels are wobbly...',
] as const;

export const IDLE_LINES = [
  '...are you still there?',
  "i'm practicing being cute...",
  'psst... i like it here...',
] as const;

export const SCROLL_LINES = [
  "wheee! we're moving!",
  'hold on tight... to me...',
  "ooh what's down here...",
] as const;

export const POKE_LINES = [
  'boop acknowledged...',
  'hehe... hi...',
  'gentle... i bruise like a peach...',
] as const;

export const REST_LINES = [
  'feels nice to take a break...',
  'stretchy stretch... ahhh...',
  'quiet screens... good screens...',
] as const;

export const LIFE_LINES = [
  'so many memories spinning...',
  'the reel goes round and round...',
  'i could watch these all day...',
  'every photo tells a little story...',
  'round and round... like my thoughts...',
] as const;

export const HINT_HUNGRY = "i'm hungry... click me to feed me!";
export const HINT_SLEEPY = 'so sleepy... click me to tuck me in...';
export const HINT_BORED = "i'm bored... click me to play!";
export const HINT_HAPPY = 'hehe... click me to say hi!';
