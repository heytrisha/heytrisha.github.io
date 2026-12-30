import { FundCard } from './FundCard';
import type { Fund } from './funds';

/**
 * Stack of selectable fund cards for the Equity (funds) and Debt (funds2)
 * screens. Both screens place the stack at x=16, y=334, 361 wide, with 16px
 * gaps (Equity's Figma frame has the stack at 322; we dropped it to 334 so
 * heading → card spacing matches the Debt screen). Heights come from the
 * cards themselves (215 with the Suggested chip, 172 without, 194 for the
 * two-line Debt title), matching 334/565/753 on both screens.
 */
export function FundList({
  funds,
  selected,
  onSelect,
  top,
  label,
}: {
  funds: Fund[];
  selected: number;
  onSelect: (index: number) => void;
  top: number;
  label: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      style={{
        position: 'absolute',
        left: 16,
        top,
        width: 361,
        zIndex: 6,
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
      }}
    >
      {funds.map((fund, i) => (
        <FundCard
          key={`${fund.company}-${i}`}
          {...fund}
          state={selected === i ? 'selected' : 'unselected'}
          onSelect={() => onSelect(i)}
        />
      ))}
    </div>
  );
}
