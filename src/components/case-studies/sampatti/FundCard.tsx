import { useId } from 'react';
import type { ReactNode } from 'react';
import { CARD, GOLD, IBM_PLEX, MUTED, SANS, TEXT } from './tokens';

/**
 * Fund Card — mirrors the Figma component set "Fund Card" (136:3170) and its
 * two variant states: `Unselected` and `Selected`.
 *
 * Geometry (Figma): 361 wide, padding 16, vertical gap 10, radius 20. The
 * height hugs its content: 215 with the "Suggested" chip, 172 without, 194
 * when the scheme name wraps to two lines.
 *
 * State treatment (also from Figma):
 * - Selected   → 1px inside stroke #ddb765 + drop shadow #e0c07b @ 20%, blur 40.
 * - Unselected → flat #1d2e21, no stroke, no shadow.
 */

export type FundCardState = 'selected' | 'unselected';

export type FundCardProps = {
  state: FundCardState;
  name: string;
  company: string;
  /** 5Y returns p.a., e.g. "14.2%". */
  returns: string;
  /** Expense ratio, e.g. "0.18%". */
  expense: string;
  /** Filled risk dots out of 5; the rest are muted. */
  risk: number;
  /** Show the "Suggested" chip (only the suggested fund carries it). */
  suggested?: boolean;
  onSelect?: () => void;
};

const DOT_COUNT = 5;

/* Stat icons — vuesax outline glyphs exported verbatim from the Figma card
   (16×16, 1px stroke in #8e9991). */
const TRENDING_PATH =
  'M13.333 4.66663L9.43555 8.62496C9.36555 8.69605 9.33016 8.73167 9.29883 8.75972C8.79259 9.21283 8.02708 9.21284 7.52083 8.75972C7.48949 8.73167 7.45384 8.69608 7.3838 8.62495C7.31377 8.55383 7.27873 8.51824 7.2474 8.49019C6.74115 8.03708 5.97533 8.03708 5.46909 8.49019C5.43782 8.51818 5.4029 8.55365 5.3332 8.62443L2.66602 11.3333M9.33268 4.66663H13.333L13.3327 8.66663';
const WALLET_PATHS = [
  'M8.66602 5.99988H4.66602',
  'M14.6675 7.31333V8.68671C14.6675 9.05337 14.3741 9.35335 14.0008 9.36668H12.6941C11.9741 9.36668 11.3141 8.84002 11.2541 8.12002C11.2141 7.70002 11.3741 7.30668 11.6541 7.03335C11.9008 6.78001 12.2408 6.63336 12.6141 6.63336H14.0008C14.3741 6.6467 14.6675 6.94667 14.6675 7.31333Z',
  'M11.654 7.03324C11.374 7.30658 11.214 7.69991 11.254 8.11991C11.314 8.83991 11.974 9.36658 12.694 9.36658H14.0007V10.3333C14.0007 12.3333 12.6673 13.6666 10.6673 13.6666H4.66732C2.66732 13.6666 1.33398 12.3333 1.33398 10.3333V5.66659C1.33398 3.85325 2.42732 2.58658 4.12732 2.37325C4.30065 2.34658 4.48065 2.33325 4.66732 2.33325H10.6673C10.8407 2.33325 11.0073 2.33991 11.1673 2.36658C12.8873 2.56658 14.0007 3.83992 14.0007 5.66659V6.63326H12.614C12.2406 6.63326 11.9006 6.77991 11.654 7.03324Z',
];
const SHIELD_PATH =
  'M8.00055 15.1686C7.84055 15.1686 7.68056 15.1486 7.52722 15.1019C4.06722 14.1486 1.56055 10.9152 1.56055 7.40857V4.48189C1.56055 3.73522 2.10055 2.92859 2.79388 2.64192L6.50722 1.1219C7.47389 0.728571 8.53388 0.728571 9.49388 1.1219L13.2072 2.64192C13.9005 2.92859 14.4406 3.73522 14.4406 4.48189V7.40857C14.4406 10.9086 11.9272 14.1419 8.47388 15.1019C8.32054 15.1486 8.16055 15.1686 8.00055 15.1686ZM8.00055 1.83524C7.62055 1.83524 7.24721 1.90859 6.88721 2.05525L3.17389 3.57523C2.85389 3.70857 2.56055 4.1419 2.56055 4.48856V7.41524C2.56055 10.4752 4.76055 13.3019 7.79388 14.1419C7.92722 14.1819 8.07388 14.1819 8.20721 14.1419C11.2405 13.3019 13.4406 10.4752 13.4406 7.41524V4.48856C13.4406 4.1419 13.1472 3.70857 12.8272 3.57523L9.11389 2.05525C8.75389 1.90859 8.38055 1.83524 8.00055 1.83524Z';

function TrendingIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      style={{ flex: 'none' }}
    >
      <path d={TRENDING_PATH} stroke={MUTED} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function WalletIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      style={{ flex: 'none' }}
    >
      {WALLET_PATHS.map((d) => (
        <path key={d} d={d} stroke={MUTED} strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </svg>
  );
}

function ShieldIcon() {
  // The Figma export builds the shield with a <use> + mask; ids are suffixed
  // per instance so several cards on one page never collide.
  const raw = useId();
  const id = `sampatti-shield-${raw.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      style={{ flex: 'none' }}
    >
      <use href={`#${id}`} fill={MUTED} />
      <mask id={`${id}-mask`} fill="white">
        <use href={`#${id}`} />
      </mask>
      <path d={SHIELD_PATH} strokeWidth={4.00239} stroke={MUTED} mask={`url(#${id}-mask)`} />
      <defs>
        <path id={id} d={SHIELD_PATH} />
      </defs>
    </svg>
  );
}

function Stat({
  label,
  icon,
  labelHeight = 17,
  children,
}: {
  label: string;
  icon: ReactNode;
  labelHeight?: number;
  children: ReactNode;
}) {
  return (
    <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
      <span
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 2,
          height: labelHeight,
          fontSize: 12,
          lineHeight: '17px',
          fontWeight: 500,
          color: MUTED,
          whiteSpace: 'nowrap',
        }}
      >
        {icon}
        {label}
      </span>
      {children}
    </span>
  );
}

function Value({ children }: { children: ReactNode }) {
  return (
    <span
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        height: 22,
        fontFamily: IBM_PLEX,
        fontSize: 16,
        lineHeight: '22px',
        fontWeight: 500,
        color: TEXT,
      }}
    >
      {children}
    </span>
  );
}

export function FundCard({
  state,
  name,
  company,
  returns,
  expense,
  risk,
  suggested = false,
  onSelect,
}: FundCardProps) {
  const selected = state === 'selected';
  const ariaLabel = `${name} by ${company}${suggested ? ', suggested' : ''}. 5 year returns ${returns} per annum, expense ratio ${expense}, risk ${risk} of ${DOT_COUNT}.`;

  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={ariaLabel}
      onClick={onSelect}
      className="sampatti-fund-card block w-full cursor-pointer text-left"
      style={{
        position: 'relative',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        padding: 16,
        background: CARD,
        borderRadius: 20,
        border: 0,
        fontFamily: SANS,
        color: TEXT,
        boxShadow: selected ? `inset 0 0 0 1px ${GOLD}, 0 0 40px 0 rgba(224,192,123,0.2)` : 'none',
        transition: 'box-shadow 160ms ease',
      }}
    >
      {/* Scheme name + AMC / plan */}
      <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <span style={{ fontSize: 16, lineHeight: '22px', fontWeight: 500, color: TEXT }}>
          {name}
        </span>
        <span style={{ fontSize: 12, lineHeight: '17px', fontWeight: 500, color: TEXT }}>
          {company}
        </span>
      </span>

      {suggested ? (
        <span
          style={{
            alignSelf: 'flex-start',
            display: 'inline-flex',
            alignItems: 'center',
            padding: '8px 12px',
            borderRadius: 20,
            boxShadow: `inset 0 0 0 1px ${MUTED}`,
            fontSize: 12,
            lineHeight: '17px',
            fontWeight: 500,
            color: TEXT,
          }}
        >
          Suggested
        </span>
      ) : null}

      {/* 5Y Returns p.a. · Expense · Risk (three 110px columns) */}
      <span style={{ display: 'grid', gridTemplateColumns: '110px 110px 109px', height: 45 }}>
        <Stat label="5Y Returns p.a." icon={<TrendingIcon />}>
          <Value>{returns}</Value>
        </Stat>
        <Stat label="Expense" icon={<WalletIcon />}>
          <Value>{expense}</Value>
        </Stat>
        <Stat label="Risk" icon={<ShieldIcon />} labelHeight={20}>
          <span
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 2,
              height: 20,
            }}
          >
            {Array.from({ length: DOT_COUNT }, (_, i) => (
              <span
                key={i}
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: 999,
                  background: i < risk ? GOLD : MUTED,
                }}
              />
            ))}
          </span>
        </Stat>
      </span>

      {/* View Performance footer (decorative — no destination in the prototype) */}
      <span
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          height: 34,
          borderRadius: 8,
          boxShadow: `inset 0 0 0 1px ${MUTED}, inset -1px 0 4px 0 rgba(0,0,0,0.04), 0 1px 2px 0 rgba(0,0,0,0.04)`,
          fontSize: 12,
          lineHeight: '17px',
          fontWeight: 500,
          color: TEXT,
        }}
      >
        View Performance
      </span>
    </button>
  );
}
