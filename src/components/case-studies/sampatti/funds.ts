// Fund data for the Equity (funds) and Debt (funds2) screens, copied verbatim
// from the Figma frames (792:6513 equity, 792:6541 debt). Only the suggested
// fund carries the "Suggested" chip — that is what makes card 1 taller.

export type Fund = {
  /** Scheme name — 16px, wraps to two lines for the longest Debt fund. */
  name: string;
  /** AMC / plan line under the name. */
  company: string;
  /** 5-year returns p.a. shown in the first stat column (e.g. "14.2%"). */
  returns: string;
  /** Expense ratio shown in the second stat column (e.g. "0.18%"). */
  expense: string;
  /** Filled risk dots out of 5; the remaining dots render muted. */
  risk: number;
  /** Shows the "Suggested" chip (only the first, recommended fund). */
  suggested?: boolean;
};

export const EQUITY_FUNDS: Fund[] = [
  {
    name: 'Nifty 50 Index Fund - Direct Plan',
    company: 'UTI Mutual Fund',
    returns: '14.2%',
    expense: '0.18%',
    risk: 4,
    suggested: true,
  },
  {
    name: 'Nifty 50 Index Fund - Direct Plan',
    company: 'HDFC Mutual Fund',
    returns: '13.9%',
    expense: '0.20%',
    risk: 4,
  },
  {
    name: 'Nifty 50 Index Fund - Direct Plan',
    company: 'Axis Mutual Fund',
    returns: '13.5%',
    expense: '0.22%',
    risk: 4,
  },
];

export const DEBT_FUNDS: Fund[] = [
  {
    name: 'HDFC Short Term Debt fund - Direct Plan',
    company: 'Growth • HDFC AMC',
    returns: '7.1%',
    expense: '0.25%',
    risk: 2,
    suggested: true,
  },
  {
    name: 'Kotak Bond Short Term fund - Direct Plan',
    company: 'Growth • Kotak Mahindra AMC',
    returns: '6.9%',
    expense: '0.28%',
    risk: 2,
  },
  {
    name: 'Aditya Birla Sun Life Corporate Bond fund - Direct Plan',
    company: 'Growth • Aditya Birla Sun Life AMC',
    returns: '7.3%',
    expense: '0.32%',
    risk: 2,
  },
];
