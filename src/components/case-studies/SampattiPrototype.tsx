'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import screensData from './sampatti-screens.json';
import { DEBT_FUNDS, EQUITY_FUNDS } from './sampatti/funds';
import { FundList } from './sampatti/FundList';
import { BG, CARD, GOLD, IBM_PLEX, INK, MUTED, SANS, TEXT } from './sampatti/tokens';

/**
 * Sampatti — interactive concept prototype.
 *
 * Approach A: each screen is Figma's own 2x render (exported from the live
 * file), so the visuals are pixel-perfect by definition. Interactivity is a
 * thin transparent layer on top — tap zones, inputs, chips, the allocation
 * slider, fund selection — and wherever a number must respond to the
 * visitor's inputs (projections, allocation labels, success copy) a small
 * region is masked and redrawn in the matching type style. Live math:
 * monthly compounding, blended assumed return (equity ~12%, debt ~7%).
 */

type ScreenId =
  'home' | 'why' | 'name' | 'timeline' | 'sip' | 'funds' | 'funds2' | 'review' | 'success';
const ORDER: ScreenId[] = [
  'home',
  'why',
  'name',
  'timeline',
  'sip',
  'funds',
  'funds2',
  'review',
  'success',
];

const SCREENS = screensData as unknown as Record<string, { w: number; h: number }>;
const PHONE_W = 393;
const PHONE_H = SCREENS.home.h; // the home screen defines the viewport height

import frameHome from './sampatti-frames/home.webp';
import frameWhy from './sampatti-frames/why.webp';
import frameName from './sampatti-frames/name.webp';
import frameTimeline from './sampatti-frames/timeline.webp';
import frameSip from './sampatti-frames/sip.webp';
import frameFunds from './sampatti-frames/funds.webp';
import frameFunds2 from './sampatti-frames/funds2.webp';
import frameReview from './sampatti-frames/review.webp';
import frameReviewUn from './sampatti-frames/review-un.webp';
import frameSuccess from './sampatti-frames/success.webp';

// Static imports: SSR and client resolve identical URLs (new URL +
// import.meta.url resolved differently on each side and broke hydration).
// Astro hands webp imports back as ImageMetadata objects — the URL is .src.
const assetUrl = (m: unknown): string =>
  typeof m === 'string' ? m : ((m as { src?: string }).src ?? '');
const FRAME_SRC: Record<ScreenId | 'review-un', string> = {
  home: assetUrl(frameHome),
  why: assetUrl(frameWhy),
  name: assetUrl(frameName),
  timeline: assetUrl(frameTimeline),
  sip: assetUrl(frameSip),
  funds: assetUrl(frameFunds),
  funds2: assetUrl(frameFunds2),
  review: assetUrl(frameReview),
  'review-un': assetUrl(frameReviewUn),
  success: assetUrl(frameSuccess),
};

// Palette + font stacks live in ./sampatti/tokens (shared with FundCard).

// Goal icons — vuesax outline variants exported verbatim from the Figma
// file. The name-screen render bakes the Education book; other goals mask
// it and draw theirs. Colour = the design instance's #D7D7D7.
const ICON_COLOR = '#d7d7d7';
const ICON_PLANE = `<svg width="24" height="24" viewBox="0 0 33 33" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M11.4506 30.0875C11.1571 30.0875 10.8502 30.0341 10.57 29.914C9.94301 29.6472 9.46272 29.1269 9.24926 28.4732L8.66224 26.7121C8.39542 25.9117 8.63556 24.9111 9.22258 24.3107L12.2511 21.2689C12.2911 21.2289 12.3444 21.0821 12.3444 21.0154V17.7201L6.26081 20.3483C5.44699 20.6952 4.61983 20.6552 3.99279 20.2416C3.36574 19.828 2.99219 19.0809 2.99219 18.2137V16.4927C2.99219 15.1852 3.92608 13.7844 5.11345 13.3175L12.3311 10.1956V6.40667C12.3311 4.79237 13.4651 2.93793 14.906 2.19082C15.5997 1.84395 16.4002 1.84395 17.0806 2.19082C18.5348 2.93793 19.6688 4.77903 19.6688 6.39333V10.1823L26.9265 13.3041C28.1139 13.8111 29.0211 15.1719 29.0211 16.4927V18.2137C29.0211 19.0943 28.6609 19.828 28.0205 20.2416C27.3801 20.6552 26.5663 20.6952 25.7525 20.3617L19.6688 17.7334V21.0287C19.6688 21.0821 19.7222 21.2155 19.7622 21.2555L22.804 24.3107C23.391 24.8977 23.6312 25.925 23.3644 26.7121L22.7773 28.4732C22.5505 29.1269 22.0703 29.6472 21.4299 29.9007C20.8028 30.1542 20.1091 30.1275 19.5087 29.834C19.442 29.794 19.3753 29.754 19.3086 29.7006L16.2001 27.0857C16.0933 26.9923 15.8799 27.0056 15.7865 27.0857L12.678 29.7006C12.6246 29.754 12.5579 29.794 12.4912 29.8207C12.171 30.0074 11.8108 30.0875 11.4506 30.0875ZM12.758 15.5321C13.0649 15.5321 13.3584 15.6122 13.6119 15.7856C14.0788 16.0925 14.3456 16.6128 14.3456 17.2265V21.0287C14.3456 21.6024 14.0655 22.2828 13.6652 22.6831L10.6368 25.7249C10.5834 25.7916 10.53 25.9917 10.5567 26.0718L11.1437 27.8461C11.1837 27.9796 11.2771 28.0329 11.3305 28.0596C11.3705 28.073 11.4372 28.0996 11.5173 28.073L14.5057 25.5514C15.3462 24.831 16.667 24.831 17.5075 25.5514L20.4826 28.0596C20.576 28.073 20.6427 28.0596 20.6828 28.0463C20.7361 28.0196 20.8429 27.9662 20.8829 27.8328L21.4699 26.0718C21.4966 25.9784 21.4432 25.7782 21.3898 25.7249L18.3614 22.6831C17.9611 22.3095 17.6676 21.6158 17.6676 21.0287V17.2265C17.6676 16.6261 17.9211 16.1058 18.3747 15.799C18.8283 15.4921 19.4153 15.4521 19.9757 15.6922L26.5396 18.5206C26.7397 18.6006 26.8731 18.6006 26.9131 18.5739C26.9532 18.5473 27.0065 18.4272 27.0065 18.2137V16.4927C27.0065 15.9857 26.5796 15.332 26.126 15.1452L18.6816 11.93C18.0945 11.6765 17.681 11.0361 17.681 10.3957V6.39333C17.681 5.5128 16.9872 4.37879 16.1867 3.97855C16.08 3.92519 15.9466 3.92519 15.8265 3.97855C15.0527 4.37879 14.3456 5.53949 14.3456 6.40667V10.4091C14.3456 11.0361 13.9321 11.6898 13.345 11.9433L5.90059 15.1586C5.43365 15.3453 5.00672 15.9991 5.00672 16.4927V18.2137C5.00672 18.4272 5.06009 18.5473 5.10011 18.5739C5.14014 18.6006 5.27355 18.6006 5.47367 18.5206L12.0243 15.6922C12.2644 15.5855 12.5179 15.5321 12.758 15.5321Z" fill="${ICON_COLOR}"/></svg>`;
const ICON_BOOK = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"><use xlink:href="#stroke0_792_6336" fill="${ICON_COLOR}"/><mask id="stroke1_792_6336" fill="white"><use xlink:href="#stroke0_792_6336"/></mask><path d="M11.998 22.08C11.698 22.08 11.398 22.01 11.148 21.87C9.27805 20.85 5.98805 19.77 3.92805 19.5L3.63805 19.46C2.32805 19.3 1.24805 18.07 1.24805 16.74V4.66001C1.24805 3.87001 1.55805 3.15001 2.12805 2.63001C2.69805 2.11001 3.43805 1.86001 4.21805 1.93001C6.41805 2.10001 9.73805 3.20001 11.618 4.38001L11.858 4.52001C11.928 4.56001 12.078 4.56001 12.138 4.53001L12.298 4.43001C14.178 3.25001 17.498 2.13001 19.708 1.94001C19.728 1.94001 19.808 1.94001 19.828 1.94001C20.558 1.87001 21.308 2.13001 21.868 2.65001C22.438 3.17001 22.748 3.89001 22.748 4.68001V16.75C22.748 18.09 21.668 19.31 20.348 19.47L20.018 19.51C17.958 19.78 14.658 20.87 12.828 21.88C12.588 22.02 12.298 22.08 11.998 22.08ZM3.97805 3.42001C3.65805 3.42001 3.36805 3.53001 3.13805 3.74001C2.88805 3.97001 2.74805 4.30001 2.74805 4.66001V16.74C2.74805 17.33 3.25805 17.9 3.82805 17.98L4.12805 18.02C6.37805 18.32 9.82805 19.45 11.828 20.54C11.918 20.58 12.048 20.59 12.098 20.57C14.098 19.46 17.568 18.32 19.828 18.02L20.168 17.98C20.738 17.91 21.248 17.33 21.248 16.74V4.67001C21.248 4.30001 21.108 3.98001 20.858 3.74001C20.598 3.51001 20.268 3.40001 19.898 3.42001C19.878 3.42001 19.798 3.42001 19.778 3.42001C17.868 3.59001 14.788 4.62001 13.108 5.67001L12.948 5.78001C12.398 6.12001 11.618 6.12001 11.088 5.79001L10.848 5.65001C9.13805 4.60001 6.05805 3.58001 4.09805 3.42001C4.05805 3.42001 4.01805 3.42001 3.97805 3.42001Z" stroke-width="4.00239" stroke="${ICON_COLOR}" mask="url(#stroke1_792_6336)"/><use xlink:href="#stroke2_792_6336" fill="${ICON_COLOR}"/><mask id="stroke3_792_6336" fill="white"><use xlink:href="#stroke2_792_6336"/></mask><path d="M11.998 21.2407C11.588 21.2407 11.248 20.9007 11.248 20.4907V5.49072C11.248 5.08072 11.588 4.74072 11.998 4.74072C12.408 4.74072 12.748 5.08072 12.748 5.49072V20.4907C12.748 20.9107 12.408 21.2407 11.998 21.2407Z" stroke-width="4.00239" stroke="${ICON_COLOR}" mask="url(#stroke3_792_6336)"/><use xlink:href="#stroke4_792_6336" fill="${ICON_COLOR}"/><mask id="stroke5_792_6336" fill="white"><use xlink:href="#stroke4_792_6336"/></mask><path d="M7.74805 9.24072H5.49805C5.08805 9.24072 4.74805 8.90072 4.74805 8.49072C4.74805 8.08072 5.08805 7.74072 5.49805 7.74072H7.74805C8.15805 7.74072 8.49805 8.08072 8.49805 8.49072C8.49805 8.90072 8.15805 9.24072 7.74805 9.24072Z" stroke-width="4.00239" stroke="${ICON_COLOR}" mask="url(#stroke5_792_6336)"/><use xlink:href="#stroke6_792_6336" fill="${ICON_COLOR}"/><mask id="stroke7_792_6336" fill="white"><use xlink:href="#stroke6_792_6336"/></mask><path d="M8.49805 12.2407H5.49805C5.08805 12.2407 4.74805 11.9007 4.74805 11.4907C4.74805 11.0807 5.08805 10.7407 5.49805 10.7407H8.49805C8.90805 10.7407 9.24805 11.0807 9.24805 11.4907C9.24805 11.9007 8.90805 12.2407 8.49805 12.2407Z" stroke-width="4.00239" stroke="${ICON_COLOR}" mask="url(#stroke7_792_6336)"/><defs><path id="stroke0_792_6336" d="M11.998 22.08C11.698 22.08 11.398 22.01 11.148 21.87C9.27805 20.85 5.98805 19.77 3.92805 19.5L3.63805 19.46C2.32805 19.3 1.24805 18.07 1.24805 16.74V4.66001C1.24805 3.87001 1.55805 3.15001 2.12805 2.63001C2.69805 2.11001 3.43805 1.86001 4.21805 1.93001C6.41805 2.10001 9.73805 3.20001 11.618 4.38001L11.858 4.52001C11.928 4.56001 12.078 4.56001 12.138 4.53001L12.298 4.43001C14.178 3.25001 17.498 2.13001 19.708 1.94001C19.728 1.94001 19.808 1.94001 19.828 1.94001C20.558 1.87001 21.308 2.13001 21.868 2.65001C22.438 3.17001 22.748 3.89001 22.748 4.68001V16.75C22.748 18.09 21.668 19.31 20.348 19.47L20.018 19.51C17.958 19.78 14.658 20.87 12.828 21.88C12.588 22.02 12.298 22.08 11.998 22.08ZM3.97805 3.42001C3.65805 3.42001 3.36805 3.53001 3.13805 3.74001C2.88805 3.97001 2.74805 4.30001 2.74805 4.66001V16.74C2.74805 17.33 3.25805 17.9 3.82805 17.98L4.12805 18.02C6.37805 18.32 9.82805 19.45 11.828 20.54C11.918 20.58 12.048 20.59 12.098 20.57C14.098 19.46 17.568 18.32 19.828 18.02L20.168 17.98C20.738 17.91 21.248 17.33 21.248 16.74V4.67001C21.248 4.30001 21.108 3.98001 20.858 3.74001C20.598 3.51001 20.268 3.40001 19.898 3.42001C19.878 3.42001 19.798 3.42001 19.778 3.42001C17.868 3.59001 14.788 4.62001 13.108 5.67001L12.948 5.78001C12.398 6.12001 11.618 6.12001 11.088 5.79001L10.848 5.65001C9.13805 4.60001 6.05805 3.58001 4.09805 3.42001C4.05805 3.42001 4.01805 3.42001 3.97805 3.42001Z"/><path id="stroke2_792_6336" d="M11.998 21.2407C11.588 21.2407 11.248 20.9007 11.248 20.4907V5.49072C11.248 5.08072 11.588 4.74072 11.998 4.74072C12.408 4.74072 12.748 5.08072 12.748 5.49072V20.4907C12.748 20.9107 12.408 21.2407 11.998 21.2407Z"/><path id="stroke4_792_6336" d="M7.74805 9.24072H5.49805C5.08805 9.24072 4.74805 8.90072 4.74805 8.49072C4.74805 8.08072 5.08805 7.74072 5.49805 7.74072H7.74805C8.15805 7.74072 8.49805 8.08072 8.49805 8.49072C8.49805 8.90072 8.15805 9.24072 7.74805 9.24072Z"/><path id="stroke6_792_6336" d="M8.49805 12.2407H5.49805C5.08805 12.2407 4.74805 11.9007 4.74805 11.4907C4.74805 11.0807 5.08805 10.7407 5.49805 10.7407H8.49805C8.90805 10.7407 9.24805 11.0807 9.24805 11.4907C9.24805 11.9007 8.90805 12.2407 8.49805 12.2407Z"/></defs></svg>`;
const ICON_PEN = `<svg width="24" height="24" viewBox="0 0 33 33" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M6.67368 29.1774C5.68642 29.1774 4.71251 28.8038 3.9654 28.0567C3.24497 27.3363 2.84473 26.3757 2.84473 25.3484C2.84473 24.3211 3.24497 23.3606 3.9654 22.6401L21.3091 5.29645C22.8033 3.80222 25.2314 3.80222 26.7257 5.29645C27.4461 6.01688 27.8463 6.97745 27.8463 8.00474C27.8463 9.03202 27.4461 9.99259 26.7257 10.713L9.38197 28.0567C8.63485 28.8038 7.66094 29.1774 6.67368 29.1774ZM24.0174 6.17698C23.5504 6.17698 23.0835 6.35041 22.7233 6.71063L5.37957 24.0543C5.0327 24.4012 4.84592 24.8548 4.84592 25.3484C4.84592 25.8421 5.0327 26.2957 5.37957 26.6425C6.08666 27.3496 7.2607 27.3496 7.96779 26.6425L25.3115 9.29884C25.6584 8.95197 25.8451 8.49836 25.8451 8.00474C25.8451 7.51111 25.6584 7.0575 25.3115 6.71063C24.9513 6.35041 24.4843 6.17698 24.0174 6.17698Z" fill="${ICON_COLOR}"/><path d="M24.0285 12.9934C23.775 12.9934 23.5215 12.9 23.3214 12.6999L19.319 8.69752C18.9321 8.31062 18.9321 7.67024 19.319 7.28334C19.7059 6.89644 20.3463 6.89644 20.7332 7.28334L24.7356 11.2857C25.1225 11.6726 25.1225 12.313 24.7356 12.6999C24.5354 12.9 24.2819 12.9934 24.0285 12.9934Z" fill="${ICON_COLOR}"/><path d="M13.3421 7.33529C13.2753 7.33529 13.222 7.32195 13.1553 7.3086L11.3409 6.77495L9.52644 7.3086C9.28629 7.37531 9.03281 7.3086 8.87271 7.13517C8.69928 6.96173 8.63257 6.72159 8.69928 6.48144L9.23293 4.66703L8.69928 2.85261C8.63257 2.61247 8.69928 2.35898 8.87271 2.19889C9.04615 2.02545 9.29963 1.95874 9.52644 2.02545L11.3409 2.5591L13.1553 2.02545C13.3954 1.95874 13.6356 2.02545 13.809 2.19889C13.9824 2.37232 14.0491 2.62581 13.9824 2.85261L13.4488 4.66703L13.9824 6.48144C14.0491 6.72159 13.9824 6.97507 13.809 7.13517C13.6889 7.26858 13.5155 7.33529 13.3421 7.33529ZM11.3409 5.41414C11.4076 5.41414 11.4609 5.42748 11.5276 5.44082L12.3548 5.68097L12.1147 4.85381C12.0746 4.73373 12.0746 4.60032 12.1147 4.48025L12.3548 3.65309L11.5276 3.89323C11.4076 3.93325 11.2741 3.93325 11.1541 3.89323L10.3269 3.65309L10.5671 4.48025C10.6071 4.60032 10.6071 4.73373 10.5671 4.85381L10.3269 5.68097L11.1541 5.44082C11.2208 5.42748 11.2741 5.41414 11.3409 5.41414Z" fill="${ICON_COLOR}"/><path d="M8.00562 15.3402C7.93892 15.3402 7.88555 15.3268 7.81885 15.3135L6.00443 14.7798L4.19001 15.3135C3.94987 15.3802 3.70972 15.3135 3.53629 15.1401C3.36285 14.9666 3.29614 14.7131 3.36285 14.4863L3.8965 12.6719L3.36285 10.8575C3.29614 10.6173 3.36285 10.3639 3.53629 10.2038C3.70972 10.0437 3.96321 9.96362 4.19001 10.0303L6.00443 10.564L7.81885 10.0303C8.04565 9.96362 8.29913 10.0303 8.47257 10.2038C8.64601 10.3772 8.71271 10.6307 8.64601 10.8575L8.11235 12.6719L8.64601 14.4863C8.71271 14.7265 8.64601 14.98 8.47257 15.1401C8.3525 15.2735 8.17906 15.3402 8.00562 15.3402ZM6.00443 13.419C6.07114 13.419 6.1245 13.4324 6.19121 13.4457L7.01837 13.6858L6.77822 12.8587C6.7382 12.7386 6.7382 12.6052 6.77822 12.4851L7.01837 11.658L6.19121 11.8981C6.07114 11.9381 5.93772 11.9381 5.81765 11.8981L4.99049 11.658L5.23063 12.4851C5.27066 12.6052 5.27066 12.7386 5.23063 12.8587L4.99049 13.6858L5.81765 13.4457C5.88436 13.4324 5.93772 13.419 6.00443 13.419Z" fill="${ICON_COLOR}"/><path d="M28.0173 22.0111C27.9506 22.0111 27.8973 21.9977 27.8306 21.9844L26.0161 21.4507L24.2017 21.9844C23.9616 22.0511 23.7214 21.9844 23.548 21.8109C23.3746 21.6375 23.3079 21.384 23.3746 21.1572L23.9082 19.3428L23.3746 17.5284C23.3079 17.2882 23.3746 17.0348 23.548 16.8747C23.7214 16.7146 23.9749 16.6345 24.2017 16.7012L26.0161 17.2349L27.8306 16.7012C28.0574 16.6345 28.3109 16.7012 28.4843 16.8747C28.6577 17.0481 28.7244 17.3016 28.6577 17.5284L28.1241 19.3428L28.6577 21.1572C28.7244 21.3974 28.6577 21.6509 28.4843 21.8109C28.3642 21.9444 28.1908 22.0111 28.0173 22.0111ZM26.0161 20.0899C26.0829 20.0899 26.1362 20.1033 26.2029 20.1166L27.0301 20.3567L26.7899 19.5296C26.7499 19.4095 26.7499 19.2761 26.7899 19.156L27.0301 18.3289L26.2029 18.569C26.0829 18.609 25.9494 18.609 25.8294 18.569L25.0022 18.3289L25.2424 19.156C25.2824 19.2761 25.2824 19.4095 25.2824 19.5296L25.0022 20.3567L25.8294 20.1166C25.8961 20.1033 25.9494 20.0899 26.0161 20.0899Z" fill="${ICON_COLOR}"/></svg>`;

/** Icon shown beside the goal name, matching the Figma goal cards. */
const goalIconMarkup = (goalName: string) =>
  goalName === 'Wanderlust Fund' ? ICON_PLANE : goalName === 'Education' ? ICON_BOOK : ICON_PEN;

const EQUITY_RATE = 0.12;
const DEBT_RATE = 0.07;

const fmt = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
const rupees = (n: number) => fmt.format(Math.round(n));
const shortINR = (n: number) =>
  n >= 1e7
    ? `₹${(n / 1e7).toFixed(n % 1e7 === 0 ? 0 : 1)}Cr`
    : n >= 1e5
      ? `₹${(n / 1e5).toFixed(n % 1e5 === 0 ? 0 : 1)}L`
      : `₹${rupees(n)}`;

function project(lumpsum: number, sip: number, years: number, equityPct: number) {
  const annual = (equityPct / 100) * EQUITY_RATE + (1 - equityPct / 100) * DEBT_RATE;
  const r = annual / 12;
  const n = Math.max(1, Math.round(years * 12));
  const growth = Math.pow(1 + r, n);
  const fv = lumpsum * growth + sip * ((growth - 1) / r);
  const factor = (growth - 1) / r;
  const sipForTarget = (target: number) =>
    factor > 0 ? Math.max(0, (target - lumpsum * growth) / factor) : 0;
  return { fv, lumpsumFv: lumpsum * growth, annual, sipForTarget };
}

export function SampattiPrototype() {
  const [screen, setScreen] = useState<ScreenId>('home');
  const [goalName, setGoalName] = useState('');
  // Where the name screen was entered from, so Back returns to the origin.
  const [nameFrom, setNameFrom] = useState<'home' | 'why'>('home');
  const [target, setTarget] = useState(0);
  const [years, setYears] = useState(10);
  const [lumpsum, setLumpsum] = useState(0);
  const [sip, setSip] = useState(0);
  const [equity, setEquity] = useState(80);
  const [equityFund, setEquityFund] = useState(0);
  const [debtFund, setDebtFund] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  // Load IBM Plex Mono (the "N years" hero value) client-side only. A
  // <link> rendered in the body gets hoisted to <head> by the HTML parser,
  // which breaks hydration — so inject it from an effect instead.
  useEffect(() => {
    const id = 'sampatti-plex-font';
    if (document.getElementById(id)) return;
    const link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@500&display=swap';
    document.head.appendChild(link);
  }, []);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    // Fit the WHOLE phone in one screen: capped by column width and viewport height.
    const compute = () => {
      const fitW = el.clientWidth / PHONE_W;
      const fitH = (window.innerHeight - 140) / PHONE_H;
      setScale(Math.min(1, fitW, fitH));
    };
    const ro = new ResizeObserver(compute);
    ro.observe(el);
    window.addEventListener('resize', compute);
    compute();
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', compute);
    };
  }, []);

  const { fv, lumpsumFv, annual, sipForTarget } = useMemo(
    () => project(lumpsum, sip, years, equity),
    [lumpsum, sip, years, equity],
  );
  const finalName = goalName.trim() || 'You Name It';
  const endYear = new Date().getFullYear() + years;
  const suggested = Math.ceil(sipForTarget(target) / 100) * 100;
  const back = useCallback(() => {
    const i = ORDER.indexOf(screen);
    if (i > 0) setScreen(ORDER[i - 1]);
  }, [screen]);

  // ---- tiny primitives for the transparent interaction layer ----
  const px = (
    x: number,
    y: number,
    w: number,
    h: number,
    style?: CSSProperties,
    extra?: ReactNode,
    key?: string,
  ) => (
    <div
      key={key ?? `p${x}-${y}-${w}`}
      className="absolute"
      style={{ left: x, top: y, width: w, height: h, ...style }}
    >
      {extra}
    </div>
  );
  /** Mask a region of the render (bg-coloured) and redraw text in it. */
  const dtext = (
    x: number,
    y: number,
    w: number,
    h: number,
    text: string,
    o: {
      s: number;
      c: string;
      b?: boolean;
      w?: number;
      align?: 'left' | 'right' | 'center';
      lh?: number;
      ls?: number;
      font?: string;
      bg?: string;
    },
  ) =>
    px(
      x,
      y,
      w,
      h,
      { background: o.bg ?? BG, zIndex: 5 },
      <span
        style={{
          fontSize: o.s,
          lineHeight: `${o.lh ?? h}px`,
          color: o.c,
          fontWeight: o.w ?? (o.b ? 600 : 400),
          textAlign: o.align ?? 'left',
          display: 'block',
          fontFamily: o.font ?? SANS,
          letterSpacing: o.ls ?? ((o.s ?? 14) >= 26 ? '-0.3px' : 0),
        }}
      >
        {text}
      </span>,
    );

  const tap = (
    x: number,
    y: number,
    w: number,
    h: number,
    label: string,
    onClick: () => void,
    style?: CSSProperties,
  ) => (
    <button
      key={`tap${x}-${y}-${label}`}
      type="button"
      onClick={onClick}
      aria-label={label}
      className="absolute cursor-pointer rounded-xl transition-transform duration-150 active:scale-[0.99]"
      style={{ left: x, top: y, width: w, height: h, zIndex: 8, ...style }}
    />
  );
  const chip = (
    x: number,
    y: number,
    w: number,
    label: string,
    active: boolean,
    onClick: () => void,
    dark = false,
    mono = false,
  ) => (
    <button
      key={`chip${x}-${y}-${label}`}
      type="button"
      onClick={onClick}
      aria-label={label}
      className="absolute flex cursor-pointer items-center justify-center text-[12px] font-medium"
      style={{
        left: x,
        top: y,
        width: w,
        height: 33,
        zIndex: 8,
        borderRadius: 20,
        background: active ? GOLD : CARD,
        color: active ? INK : dark ? MUTED : TEXT,
        fontFamily: mono ? IBM_PLEX : undefined,
      }}
    >
      {label}
    </button>
  );
  const input = (
    x: number,
    y: number,
    w: number,
    value: string,
    onChange: (v: string) => void,
    aria: string,
    showRupee = true,
    mono = true,
  ) => (
    <div
      key={`in${x}-${y}`}
      className="absolute flex items-center"
      style={{
        left: x,
        top: y,
        width: w,
        height: 30,
        zIndex: 7,
        background: BG,
        borderBottom: '1px solid #8e9991',
      }}
    >
      {showRupee ? (
        <span
          className="text-[16px]"
          style={{ color: MUTED, fontFamily: IBM_PLEX, fontWeight: 500 }}
        >
          ₹
        </span>
      ) : null}
      <input
        type="text"
        inputMode={showRupee ? 'numeric' : 'text'}
        value={value}
        onChange={(e) =>
          onChange(
            showRupee ? e.target.value.replace(/\D/g, '').slice(0, 9) : e.target.value.slice(0, 24),
          )
        }
        aria-label={aria}
        className="h-full w-full bg-transparent px-2 text-[16px] tabular-nums outline-none"
        style={{
          color: TEXT,
          fontFamily: mono ? IBM_PLEX : undefined,
          fontWeight: mono ? 500 : 400,
        }}
      />
    </div>
  );

  // Timeline quick-add amounts: no zero — starting is a blank field.
  const lumpsumBumps = () => [
    [5000, 16],
    [25000, 108],
    [50000, 201],
    [100000, 293],
  ];
  // Name (target) quick-add amounts — matching the Figma render.
  const targetBumps = () => [
    [50000, 15],
    [100000, 108],
    [200000, 200],
    [500000, 293],
  ];
  const inrShort = (b: number) => (b >= 1e5 ? `${b / 1e5}L` : `${b / 1e3}K`);
  const overlays: ReactNode[] = [];

  // Short Figma frames (Goal, SIP) are 852 tall while the phone viewport is
  // 914, so their baked CTA row (y 756..804 in the frame) floats 62px above
  // the phone's bottom edge. Erase that baked band and redraw the same band
  // shifted down so the CTA sits above the pinned home indicator, with the
  // same spacing as the taller frames. Returns the vertical shift for taps.
  const pinShortCta = (frame: 'name' | 'sip') => {
    const bandTop = 752;
    const bandH = 63;
    const shift = PHONE_H - SCREENS[frame].h;
    overlays.push(px(0, bandTop, PHONE_W, bandH, { background: BG, zIndex: 4 }));
    overlays.push(
      px(0, bandTop + shift, PHONE_W, bandH, {
        backgroundImage: `url(${FRAME_SRC[frame]})`,
        backgroundSize: `${PHONE_W}px ${SCREENS[frame].h}px`,
        backgroundPosition: `0px -${bandTop}px`,
        backgroundRepeat: 'no-repeat',
        zIndex: 6,
      }),
    );
    return shift;
  };

  // Stepper: mask the full strip and redraw the visible steps. Steps the
  // user skipped (100% equity → no Debt step, 100% debt → no Equity step)
  // are excluded, and the remaining bars WIDEN to fill the freed space:
  // 5 steps keep Figma's exact rhythm (66px bars, 8px gaps), 4 steps grow
  // to ~84px bars with the same 8px gaps so the strip stays full.
  // The review screen has no stepper in Figma — its frames show "YOUR PLAN"
  // at (16, 154) instead, already baked into the render.
  if (['name', 'timeline', 'sip', 'funds', 'funds2'].includes(screen)) {
    const stepIdx = ORDER.indexOf(screen);
    const showEquity = equity > 0;
    const showDebt = equity < 100;
    const steps: { label: string; done: boolean }[] = [
      { label: 'Goal', done: true },
      { label: 'Timeline', done: stepIdx >= ORDER.indexOf('timeline') },
      { label: 'SIP', done: stepIdx >= ORDER.indexOf('sip') },
    ];
    if (showEquity) steps.push({ label: 'Equity', done: stepIdx >= ORDER.indexOf('funds') });
    if (showDebt) steps.push({ label: 'Debt', done: stepIdx >= ORDER.indexOf('funds2') });

    // Mask the entire stepper strip (bars + labels from the render)
    overlays.push(px(14, 142, 365, 32, { background: BG, zIndex: 6 }));

    // Redraw widened: bars grow so 4 steps fill the same 361px strip.
    // n=5 → 66px bars (Figma's exact positions), n=4 → 84px bars, ~8px gaps.
    const n = steps.length;
    const GAP = 8;
    const totalW = 361;
    const barW = n > 1 ? Math.round((totalW - GAP * (n - 1)) / n) : totalW;
    const step = (totalW - barW) / (n - 1);
    steps.forEach((s, i) => {
      const bx = Math.round(16 + i * step);
      overlays.push(
        px(bx, 146, barW, 4, { background: s.done ? GOLD : MUTED, borderRadius: 999, zIndex: 7 }),
      );
      overlays.push(
        px(
          bx,
          153,
          barW,
          16,
          { zIndex: 7, background: 'transparent' },
          <span className="block text-center text-[12px]" style={{ color: MUTED }}>
            {s.label}
          </span>,
        ),
      );
    });
  }

  if (screen === 'home') {
    overlays.push(
      tap(16, 196, 361, 140, 'Set a goal', () => {
        setNameFrom('home');
        setGoalName('');
        setTarget(0);
        setScreen('name');
      }),
    );
    overlays.push(
      tap(16, 360, 361, 79, 'Not sure yet', () => {
        setTarget(0);
        setScreen('why');
      }),
    );
    overlays.push(tap(32, 296, 200, 26, 'Why set a goal', () => setScreen('why')));
  } else if (screen === 'why') {
    overlays.push(tap(16, 70, 44, 44, 'Back', () => setScreen('home')));
    (
      [
        ['Wanderlust Fund', 505],
        ['Education', 600],
        ['You Name It', 695],
      ] as const
    ).forEach(([name, y]) => {
      overlays.push(
        tap(16, y, 361, 90, name, () => {
          setNameFrom('why');
          setGoalName(name === 'You Name It' ? '' : name);
          setTarget(0);
          setScreen('name');
        }),
      );
    });
    overlays.push(
      tap(16, 799, 361, 48, 'Set your first goal', () => {
        setNameFrom('why');
        setGoalName('');
        setTarget(0);
        setScreen('name');
      }),
    );
  } else if (screen === 'name') {
    // Start at x43 so the icon (x15-39) in the render stays visible.
    overlays.push(input(43, 212, 333, goalName, setGoalName, 'Goal name', false, false));
    // Mask the baked Education icon and redraw the goal's own icon.
    overlays.push(px(15, 214, 24, 24, { background: BG, zIndex: 4 }));
    overlays.push(
      px(
        15,
        214,
        24,
        24,
        { zIndex: 6 },
        <span aria-hidden="true" dangerouslySetInnerHTML={{ __html: goalIconMarkup(goalName) }} />,
        `goal-icon-${goalName}`,
      ),
    );
    overlays.push(
      input(15, 286, 362, fmt.format(target), (v) => setTarget(Number(v || 0)), 'Amount in rupees'),
    );
    targetBumps().forEach(([b, x]) =>
      overlays.push(
        chip(x, 328, 85, `+ ₹${inrShort(b)}`, false, () => setTarget((t) => t + b), true),
      ),
    );
    const ctaShift = pinShortCta('name');
    overlays.push(
      tap(16, 756 + ctaShift, 361, 48, 'Continue', () => setScreen('timeline'), {
        background: 'transparent',
      }),
    );
    overlays.push(
      tap(16, 90, 44, 44, 'Back', () => setScreen(nameFrom === 'home' ? 'home' : 'why')),
    );
  } else if (screen === 'timeline') {
    // "When do you need it?" — the design has a slider with the selected
    // years shown directly beneath it (32px gold, no chips). The render
    // ships the 10-year state statically, so mask the baked slider and
    // "10 years" and redraw a live 1–30 year range input.
    overlays.push(px(14, 210, 365, 20, { background: BG, zIndex: 4 }));
    overlays.push(px(16, 218, 361, 5, { background: MUTED, borderRadius: 10, zIndex: 4 }));
    overlays.push(
      px(16, 218, Math.max(8, Math.round((361 * (years - 1)) / 29)), 5, {
        background: GOLD,
        borderRadius: 10,
        zIndex: 5,
      }),
    );
    overlays.push(
      <input
        key="year-slider"
        type="range"
        min={1}
        max={30}
        step={1}
        value={years}
        onChange={(e) => setYears(Number(e.target.value))}
        aria-label="Years to goal"
        className="proto-range proto-range--years absolute"
        style={{ left: 16, top: 209, width: 361, height: 24, zIndex: 9 }}
      />,
    );
    // Mask the static "10 years" and redraw the live value underneath the
    // slider in the Figma type (32px IBM Plex Mono Medium, gold).
    overlays.push(px(14, 228, 365, 58, { background: BG, zIndex: 4 }));
    overlays.push(
      dtext(16, 240, 361, 45, `${years} years`, {
        s: 32,
        c: GOLD,
        w: 500,
        ls: 0,
        font: IBM_PLEX,
        bg: 'transparent',
      }),
    );
    overlays.push(
      dtext(16, 297, 361, 17, `Long term • Equity friendly • Around ${endYear}`, {
        s: 12,
        c: TEXT,
        w: 500,
        bg: BG,
      }),
    );
    overlays.push(
      input(
        16,
        398,
        362,
        lumpsum === 0 ? '' : fmt.format(lumpsum),
        (v) => setLumpsum(Number(v || 0)),
        'Lumpsum amount',
      ),
    );
    // The render's baked bump chips include a gold-stroked +₹50k — mask the
    // whole row and redraw plain chips (Figma radius 20) so nothing peeks.
    overlays.push(px(14, 438, 365, 37, { background: BG, zIndex: 4 }));
    lumpsumBumps().forEach(([b, x]) =>
      overlays.push(
        chip(
          x,
          440,
          84,
          `+ ₹${b >= 1e5 ? `${b / 1e5}L` : rupees(b)}`,
          lumpsum === b,
          () => setLumpsum((l) => l + b),
          true,
          true,
        ),
      ),
    );
    // Live projection: mask the chart interior + static value line, redraw.
    overlays.push(px(32, 549, 329, 148, { background: CARD, zIndex: 4 }));
    overlays.push(
      dtext(36, 555, 100, 17, `Goal : ${shortINR(target)}`, { s: 12, c: MUTED, bg: 'transparent' }),
    );
    overlays.push(
      dtext(265, 513, 96, 22, `₹ ${rupees(lumpsumFv)}`, {
        s: 16,
        c: GOLD,
        bg: CARD,
        font: IBM_PLEX,
        w: 500,
      }),
    );
    // Lumpsum-only: the SIP is chosen on the NEXT screen, so this chart
    // matches Figma's ₹1,43,906 timeline projection (sip = 0 here). The
    // axis is anchored to the GOAL, so moving the allocation slider visibly
    // raises/lowers the curve against the target instead of re-scaling.
    overlays.push(spark(32, 551, 329, 124, lumpsum, 0, years, equity, target));
    overlays.push(
      px(
        32,
        679,
        329,
        17,
        { zIndex: 5, background: 'transparent' },
        <div className="flex justify-between px-1 text-[12px]" style={{ color: MUTED }}>
          <span>Y0</span>
          <span>Y{Math.round(years / 2)}</span>
          <span>Y{years}</span>
        </div>,
      ),
    );
    // Allocation card: mask only the LABEL text boxes (the row icons stay),
    // redraw bar + labels. Bar styled like the years slider: muted track +
    // gold fill, h5, radius 10, thumb centered on it.
    overlays.push(px(64, 876, 160, 48, { background: CARD, zIndex: 4 }));
    overlays.push(px(258, 876, 103, 48, { background: CARD, zIndex: 4 }));
    overlays.push(px(32, 854, 329, 12, { background: CARD, zIndex: 4 }));
    overlays.push(px(32, 857.5, 329, 5, { background: MUTED, borderRadius: 10, zIndex: 4 }));
    overlays.push(
      px(32, 857.5, Math.max(8, Math.round(329 * (equity / 100))), 5, {
        background: GOLD,
        borderRadius: 10,
        zIndex: 5,
      }),
    );
    overlays.push(
      dtext(64, 880, 105, 22, `Equity ${equity}%`, { s: 16, c: TEXT, bg: 'transparent' }),
    );
    overlays.push(
      dtext(64, 904, 105, 17, 'Growth ~12% p.a.', { s: 12, c: MUTED, bg: 'transparent' }),
    );
    overlays.push(
      dtext(258, 880, 103, 22, `Debt ${100 - equity}%`, { s: 16, c: TEXT, bg: 'transparent' }),
    );
    overlays.push(
      dtext(258, 904, 103, 17, 'Stability ~7% p.a.', { s: 12, c: MUTED, bg: 'transparent' }),
    );
    // Redraw only the assumed-return value — "Assumed return", "Risk" and
    // "Moderate" (with its dots) stay from the render.
    overlays.push(
      dtext(32, 976, 134, 22, `~${(annual * 100).toFixed(1).replace(/\.0$/, '')}% p.a.`, {
        s: 16,
        c: TEXT,
        bg: CARD,
      }),
    );
    overlays.push(
      dtext(
        32,
        1014,
        329,
        34,
        `For a ${years}-year goal, we lean towards equity for better long-term growth.`,
        {
          s: 12,
          c: MUTED,
          bg: CARD,
          lh: 17,
        },
      ),
    );
    overlays.push(
      <input
        key="alloc-slider"
        type="range"
        min={0}
        max={100}
        step={5}
        value={equity}
        onChange={(e) => setEquity(Number(e.target.value))}
        aria-label="Equity allocation percentage"
        className="proto-range proto-range--alloc absolute"
        style={{ left: 32, top: 848, width: 329, height: 24, zIndex: 9 }}
      />,
    );
    overlays.push(
      tap(16, 1141, 361, 48, 'Continue', () => {
        // The SIP field defaults to the suggested amount for the goal; when
        // the goal is already covered, the suggestion (and the field) is 0.
        setSip(suggested);
        setScreen('sip');
      }),
    );
    overlays.push(tap(16, 90, 44, 44, 'Back', back));
  } else if (screen === 'sip') {
    // Width stops before the render's "/mo" suffix (x348) so it stays visible.
    overlays.push(
      input(16, 250, 325, fmt.format(sip), (v) => setSip(Number(v || 0)), 'Monthly SIP amount'),
    );
    overlays.push(
      px(14, 290, 365, 37, { background: BG, zIndex: 4 }),
      chip(16, 292, 111, 'Use suggested', false, () => setSip(Math.max(suggested, 500)), false),
      chip(135, 292, 75, '+ ₹1k', false, () => setSip((s) => s + 1000), true, true),
      chip(218, 292, 75, '+ ₹2k', false, () => setSip((s) => s + 2000), true, true),
      chip(302, 292, 75, '+ ₹5k', false, () => setSip((s) => s + 5000), true, true),
    );
    // (value is redrawn inside the full-card mask below)
    overlays.push(
      dtext(36, 416, 100, 17, `Goal : ${shortINR(target)}`, { s: 12, c: MUTED, bg: CARD }),
    );
    // Nuclear mask: cover the ENTIRE projection card interior so no trace
    // of the old chart design can bleed through, then redraw every element.
    // Radius 20 matches the card's rounded corners so the mask never shows
    // square corners against the card edge.
    overlays.push(px(16, 350, 361, 250, { background: CARD, borderRadius: 20, zIndex: 4 }));
    // Redraw the card contents that the mask now covers:
    overlays.push(dtext(32, 370, 70, 12, 'Projection', { s: 12, c: TEXT, bg: 'transparent' }));
    overlays.push(
      dtext(284, 365, 77, 22, `₹ ${shortINR(fv).replace('₹', '')}`, {
        s: 16,
        c: GOLD,
        bg: 'transparent',
        font: IBM_PLEX,
        w: 500,
      }),
    );
    overlays.push(spark(32, 456, 329, 80, lumpsum, sip, years, equity, target));
    // Y-axis labels and disclaimer (were static in the render, now covered)
    overlays.push(
      px(
        32,
        540,
        329,
        17,
        { zIndex: 5, background: 'transparent' },
        <div className="flex justify-between text-[12px]" style={{ color: MUTED }}>
          <span>Y0</span>
          <span>Y{Math.round(years / 2)}</span>
          <span>Y{years}</span>
        </div>,
      ),
    );
    overlays.push(
      dtext(
        32,
        565,
        329,
        34,
        'Illustrative growth assuming moderate returns. Markets can go up or down, this is not a prediction.',
        { s: 12, c: MUTED, lh: 17, bg: 'transparent' },
      ),
    );
    const ctaShift = pinShortCta('sip');
    overlays.push(
      tap(16, 756 + ctaShift, 175, 48, 'Skip for now', () => {
        setSip(0);
        setScreen(equity === 0 ? 'funds2' : 'funds');
      }),
    );
    // 100% debt → skip the equity screen; otherwise go to equity first
    overlays.push(
      tap(203, 756 + ctaShift, 175, 48, 'Continue', () =>
        setScreen(equity === 0 ? 'funds2' : 'funds'),
      ),
    );
    overlays.push(tap(16, 90, 44, 44, 'Back', back));
  } else if (screen === 'funds' || screen === 'funds2') {
    overlays.push(
      dtext(
        16,
        266,
        339,
        22,
        screen === 'funds' ? `Equity Funds • ${equity}%` : `Debt Funds • ${100 - equity}%`,
        {
          s: 16,
          b: true,
          c: TEXT,
        },
      ),
    );
    overlays.push(
      dtext(
        16,
        208,
        361,
        34,
        `We picked funds based on your ${equity}/${100 - equity} split. Swap if you have a preference.`,
        {
          s: 12,
          c: MUTED,
          lh: 17,
          bg: BG,
        },
      ),
    );
    const isEquity = screen === 'funds';
    const funds = isEquity ? EQUITY_FUNDS : DEBT_FUNDS;
    const sel = isEquity ? equityFund : debtFund;
    const setSel = isEquity ? setEquityFund : setDebtFund;
    // Figma geometry: the card stack sits at x=16 and is 361 wide with 16px
    // gaps. Heights come from the FundCard content itself (215 / 172 / 172 →
    // 591 on Equity; 215 / 172 / 194 → 613 on Debt). Both stacks start at
    // y=334 so heading → card spacing matches Debt (its two-line subtitle);
    // Figma's Equity frame puts the cards at 322, 12px tighter.
    const cardsTop = 334;
    const cardsH = isEquity ? 591 : 613;
    // Erase the baked cards and the suggested card's gold glow from the render
    // so the live FundCard stack below is the only source of cards. The baked
    // glow starts 40px above the render's card 1 (322 Equity / 334 Debt) and
    // swallows the static fund subtitle, so the mask starts at that original
    // glow top and runs past the live stack; the subtitle is redrawn on top of
    // the mask and beneath the cards (in Figma the glow washes over it).
    const maskTop = (isEquity ? 322 : 334) - 40;
    overlays.push(
      px(0, maskTop, PHONE_W, cardsTop + cardsH - maskTop, { background: BG, zIndex: 4 }),
    );
    overlays.push(
      dtext(
        16,
        294,
        339,
        isEquity ? 12 : 24,
        isEquity
          ? 'Large cap index funds - Stable, long-term growth'
          : 'Short duration funds - Stability with better returns',
        { s: 12, b: true, c: MUTED, lh: 12, ls: 1 },
      ),
    );
    overlays.push(
      <FundList
        key="fund-list"
        funds={funds}
        selected={sel}
        onSelect={setSel}
        top={cardsTop}
        label={isEquity ? 'Equity funds' : 'Debt funds'}
      />,
    );
    overlays.push(tap(16, 977, 175, 48, 'Explore funds', () => undefined));
    // 100% equity → skip the debt screen, go straight to review
    overlays.push(
      tap(203, 977, 175, 48, screen === 'funds' ? 'Continue' : 'Review goal', () => {
        if (screen === 'funds') {
          setScreen(equity >= 100 ? 'review' : 'funds2');
        } else {
          setScreen('review');
        }
      }),
    );
    // Back: funds2 reached from sip (0% equity) or funds; review is the next step
    overlays.push(
      tap(16, 90, 44, 44, 'Back', () => {
        if (screen === 'funds') setScreen('sip');
        else setScreen(equity === 0 ? 'sip' : 'funds');
      }),
    );
  } else if (screen === 'review') {
    // Two review variants from Figma: Achievable (meets the target) and
    // Unachievable (short — shows the Short-by card with step-up options).
    const meetable = fv >= target;
    // YOUR PLAN card — every figure redrawn live over the render.
    overlays.push(
      dtext(72, 190, 200, 22, `${finalName} • ${years} Years`, {
        s: 16,
        c: TEXT,
        bg: CARD,
      }),
    );
    overlays.push(
      dtext(48, 270, 129, 22, `₹ ${rupees(lumpsum)}`, {
        s: 16,
        c: TEXT,
        bg: CARD,
        font: IBM_PLEX,
        w: 500,
      }),
    );
    overlays.push(
      dtext(217, 270, 129, 22, sip > 0 ? `₹ ${rupees(sip)}` : '₹ 0', {
        s: 16,
        c: TEXT,
        bg: CARD,
        font: IBM_PLEX,
        w: 500,
      }),
    );
    overlays.push(
      dtext(48, 352, 129, 22, `₹ ${rupees(target)}`, {
        s: 16,
        c: TEXT,
        bg: CARD,
        font: IBM_PLEX,
        w: 500,
      }),
    );
    overlays.push(
      dtext(217, 352, 129, 22, `₹ ${rupees(fv)}`, {
        s: 16,
        c: meetable ? GOLD : TEXT,
        bg: CARD,
        font: IBM_PLEX,
        w: 500,
      }),
    );
    // Chart, goal label and Y labels: mask the whole chart zone from the
    // render (curve vectors live inside it) and redraw — this kills the
    // leftover render curve that used to show around the live one.
    if (meetable) {
      overlays.push(px(32, 415, 329, 152, { background: CARD, zIndex: 4 }));
      overlays.push(
        dtext(36, 426, 100, 17, `Goal : ${shortINR(target)}`, {
          s: 12,
          c: MUTED,
          bg: 'transparent',
        }),
      );
      overlays.push(spark(32, 415, 329, 131, lumpsum, sip, years, equity, target));
      overlays.push(
        px(
          32,
          550,
          329,
          17,
          { zIndex: 5, background: 'transparent' },
          <div className="flex justify-between text-[12px]" style={{ color: MUTED }}>
            <span>Y0</span>
            <span>Y{Math.round(years / 2)}</span>
            <span>Y{years}</span>
          </div>,
        ),
      );
    } else {
      // Mask starts at 398: the render's baked dashed goal line sits at
      // exactly y402 (its top half peeked out above the old 402 mask).
      overlays.push(px(32, 398, 329, 149, { background: CARD, zIndex: 4 }));
      overlays.push(
        dtext(36, 406, 100, 17, `Goal : ${shortINR(target)}`, {
          s: 12,
          c: MUTED,
          bg: 'transparent',
        }),
      );
      overlays.push(spark(32, 402, 329, 124, lumpsum, sip, years, equity, target));
      overlays.push(
        px(
          32,
          530,
          329,
          17,
          { zIndex: 5, background: 'transparent' },
          <div className="flex justify-between text-[12px]" style={{ color: MUTED }}>
            <span>Y0</span>
            <span>Y{Math.round(years / 2)}</span>
            <span>Y{years}</span>
          </div>,
        ),
      );
    }
    // Allocation bar + labels follow the slider. Figma's bar is a full-width
    // muted track (#8e9991, radius 6) with a gold equity segment laid over it;
    // the track must not be CARD-coloured or the debt share of the bar
    // disappears into the card and the bar reads as cut off at the gold part.
    // (Distinct keys: px() derives keys from x/y/w, so the stacked layers
    // would collide and leave a stray node behind when the screen changes.)
    const barY = meetable ? 627 : 587;
    const labelY = meetable ? 643 : 603;
    overlays.push(
      px(32, barY, 329, 8, { background: CARD, zIndex: 4 }, undefined, 'alloc-bar-mask'),
    );
    overlays.push(
      px(
        32,
        barY,
        329,
        8,
        { background: MUTED, borderRadius: 6, zIndex: 4 },
        undefined,
        'alloc-bar-track',
      ),
    );
    overlays.push(
      px(
        32,
        barY,
        Math.max(8, Math.round(329 * (equity / 100))),
        8,
        {
          background: GOLD,
          borderRadius: 6,
          zIndex: 5,
        },
        undefined,
        'alloc-bar-fill',
      ),
    );
    overlays.push(dtext(64, labelY, 105, 22, `Equity ${equity}%`, { s: 16, c: TEXT, bg: CARD }));
    overlays.push(
      dtext(64, labelY + 24, 105, 17, 'Growth ~12% p.a.', { s: 12, c: MUTED, bg: CARD }),
    );
    overlays.push(
      dtext(258, labelY, 103, 22, `Debt ${100 - equity}%`, { s: 16, c: TEXT, bg: CARD }),
    );
    overlays.push(
      dtext(258, labelY + 24, 103, 17, 'Stability ~7% p.a.', { s: 12, c: MUTED, bg: CARD }),
    );
    if (meetable) {
      // "Projected" label + "to reach ..." line — the visitor's own numbers.
      overlays.push(dtext(68, 783, 75, 22, 'Projected', { s: 16, c: TEXT, bg: CARD }));
      overlays.push(
        dtext(
          34,
          818,
          325,
          22,
          `to reach ₹ ${shortINR(target).replace('₹', '')} by ${endYear} at ~${(annual * 100).toFixed(1).replace(/\.0$/, '')}% a year.`,
          { s: 16, c: MUTED, bg: CARD },
        ),
      );
    } else {
      // Short-by card: live shortfall, gap %, and the bulleted step-up list.
      overlays.push(
        dtext(68, 743, 151, 22, `Short by ₹${rupees(target - fv)}`, {
          s: 16,
          c: TEXT,
          bg: CARD,
        }),
      );
      overlays.push(
        px(
          34,
          778,
          325,
          44,
          { background: CARD, zIndex: 4 },
          <p className="text-[16px] leading-[22px]" style={{ color: MUTED }}>
            Your current plan reaches ₹ {shortINR(fv).replace('₹', '')}, that's{' '}
            {Math.max(1, Math.round((1 - fv / target) * 100))}% away from your target.
          </p>,
        ),
      );
      overlays.push(px(32, 867, 329, 74, { background: CARD, zIndex: 4 }));
      (
        [
          [`Raise SIP to ₹ ${rupees(suggested)}/mo`, 871],
          ['Extend timeline by a few years', 896],
          ['Lower the target amount', 921],
        ] as const
      ).forEach(([line, y]) => {
        overlays.push(
          px(36, y + 6, 5, 5, {
            background: 'rgba(142,153,145,0.8)',
            borderRadius: 999,
            zIndex: 5,
          }),
        );
        overlays.push(dtext(46, y, 311, 17, line, { s: 12, c: MUTED, bg: 'transparent' }));
      });
    }
    const btnY = meetable ? 990 : 1037;
    overlays.push(tap(16, btnY, 361, 48, 'Start with this plan', () => setScreen('success')));
    // Back goes to the last fund screen the user actually visited
    overlays.push(tap(16, 90, 44, 44, 'Back', () => setScreen(equity >= 100 ? 'funds' : 'funds2')));
  } else if (screen === 'success') {
    // Wipe the baked success art — the scatter of dots, the check circle and
    // its glow, the title and copy — so the animated version below is the only
    // thing on screen. Only the CTA button (y 690..738) stays baked.
    overlays.push(px(0, 70, PHONE_W, 620, { background: BG, zIndex: 4 }));

    // (The baked confetti dots are wiped by the mask above and not redrawn.)

    // Check circle — same 120×120 gold disc and 40px glow as Figma (136.5, 280),
    // pops in; the tick is the frame's rounded checkmark drawn as a stroke so
    // it can write itself on; two soft rings ripple out once behind it.
    [0, 0.16].forEach((delay, i) => {
      overlays.push(
        <span
          key={`ripple${i}`}
          className="succ-ripple absolute"
          style={{
            left: 136.5,
            top: 280,
            width: 120,
            height: 120,
            zIndex: 6,
            animationDelay: `${(0.2 + delay).toFixed(2)}s`,
          }}
        />,
      );
    });
    overlays.push(
      px(
        136.5,
        280,
        120,
        120,
        { zIndex: 7 },
        <div
          className="proto-pop relative flex h-full w-full items-center justify-center rounded-full"
          style={{
            background: '#e0c07b',
            boxShadow: '0 0 40px 0 rgba(224,192,123,0.4)',
          }}
        >
          <svg
            width="120"
            height="120"
            viewBox="0 0 120 120"
            className="absolute inset-0"
            aria-hidden="true"
          >
            <path
              className="succ-check"
              d="M40.5 61 L54.5 77 L77 41"
              fill="none"
              stroke={INK}
              strokeWidth="8.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>,
        'success-circle',
      ),
    );

    // Title, goal name and copy rise in after the circle has landed.
    overlays.push(
      px(
        16,
        428.5,
        361,
        38,
        { zIndex: 5 },
        <p
          className="proto-rise proto-rise-0 text-center"
          style={{
            color: TEXT,
            fontSize: 32,
            lineHeight: '38px',
            fontWeight: 600,
            fontFamily: SANS,
          }}
        >
          Your goal is live
        </p>,
      ),
    );
    overlays.push(
      px(
        16,
        478,
        361,
        26,
        { zIndex: 5 },
        <p
          className="proto-rise proto-rise-1 text-center text-[15px] font-semibold"
          style={{ color: GOLD, fontFamily: SANS }}
        >
          {finalName}
        </p>,
      ),
    );
    overlays.push(
      px(
        22,
        510,
        349,
        48,
        { zIndex: 5 },
        <p
          className="proto-rise proto-rise-2 text-center text-[16px]"
          style={{ color: MUTED, lineHeight: '24px', fontFamily: SANS }}
        >
          {sip > 0
            ? `₹${rupees(sip)} a month towards ${shortINR(target)} by ${endYear}. The start of something real.`
            : `₹${rupees(lumpsum)} invested today towards ${shortINR(target)} by ${endYear}. The start of something real.`}
        </p>,
      ),
    );
    overlays.push(
      tap(16, 690, 361, 48, 'View your dashboard', () => {
        setTarget(0);
        setScreen('home');
      }),
    );
  }

  // The short Figma frames (Goal, SIP, Success — 852 tall) bake the home
  // indicator at their own bottom edge, so it floats ~62px above the bottom of
  // the 914-tall phone. Erase that baked bar and pin a live indicator to the
  // phone's bottom edge instead, matching Home and the taller frames.
  const unmeetable = screen === 'review' && fv < target;
  const frameKey: ScreenId | 'review-un' = unmeetable ? 'review-un' : screen;
  const frameH = SCREENS[frameKey].h;
  const shortFrame = frameH < PHONE_H;
  if (shortFrame) {
    // zIndex 4: clears the baked indicator in the frame image only, below the
    // shifted CTA band (z6) and the live pinned indicator (z30).
    overlays.push(px(120, frameH - 18, 153, 18, { background: BG, zIndex: 4 }));
  }

  return (
    <div ref={wrapRef} className="mx-auto w-full" style={{ maxWidth: 393, scrollMarginTop: 84 }}>
      <div
        className="proto-phone relative mx-auto overflow-hidden rounded-[2.2rem] border shadow-2xl"
        style={{
          borderColor: 'rgba(255,255,255,0.12)',
          background: BG,
          width: PHONE_W * scale,
          height: PHONE_H * scale,
        }}
      >
        <div
          className="proto-scroll absolute top-0 left-0 origin-top-left overflow-x-hidden overflow-y-auto"
          style={{ width: PHONE_W, height: PHONE_H, transform: `scale(${scale})` }}
        >
          <div className="relative" style={{ width: PHONE_W, height: frameH }}>
            {/* Figma's own render — pixel-perfect base */}
            <img
              src={FRAME_SRC[frameKey]}
              alt=""
              width={PHONE_W}
              height={frameH}
              className="block"
              draggable={false}
            />
            {overlays}
            {shortFrame ? (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute"
                style={{
                  left: 124.5,
                  top: PHONE_H - 13,
                  width: 144,
                  height: 5,
                  borderRadius: 100,
                  background: '#fff',
                  zIndex: 30,
                }}
              />
            ) : null}
          </div>
        </div>
      </div>

      <style>{`
        .proto-range { -webkit-appearance: none; appearance: none; background: transparent; cursor: pointer; }
        .proto-range::-webkit-slider-runnable-track { height: 8px; border-radius: 999px; background: rgba(142,153,145,0.35); }
        .proto-range::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; margin-top: -7px; width: 22px; height: 22px; border-radius: 999px; background: #e2e2e2; border: 3px solid #0f1f13; box-shadow: 0 1px 4px rgba(0,0,0,0.4); }
        .proto-range::-moz-range-track { height: 8px; border-radius: 999px; background: rgba(142,153,145,0.35); }
        .proto-range::-moz-range-thumb { width: 22px; height: 22px; border-radius: 999px; background: #e2e2e2; border: 3px solid #0f1f13; }
        /* Slider thumb (years + allocation): Figma's 14px #1d2e21 ellipse
           with a 1px gold stroke, on a transparent native track — the
           visible track is drawn underneath as divs. */
        .proto-range--years::-webkit-slider-runnable-track,
        .proto-range--alloc::-webkit-slider-runnable-track { height: 5px; background: transparent; }
        .proto-range--years::-webkit-slider-thumb,
        .proto-range--alloc::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; margin-top: -4.5px; width: 14px; height: 14px; border-radius: 999px; background: #1d2e21; border: 1px solid #ddb765; box-shadow: none; }
        .proto-range--years::-moz-range-track,
        .proto-range--alloc::-moz-range-track { height: 5px; background: transparent; }
        .proto-range--years::-moz-range-thumb,
        .proto-range--alloc::-moz-range-thumb { width: 14px; height: 14px; border-radius: 999px; background: #1d2e21; border: 1px solid #ddb765; }
        /* The phone frame scrolls internally when a screen is taller than the
           viewport — keep that, but hide the scrollbar strip on its right edge. */
        .proto-scroll { scrollbar-width: none; -ms-overflow-style: none; }
        .proto-scroll::-webkit-scrollbar { display: none; width: 0; height: 0; }
        .sampatti-fund-card:focus-visible { outline: 2px solid #ddb765; outline-offset: 2px; }
        /* Success screen: check circle pop, checkmark write-on, ripple rings,
           confetti spring-out + drift. */
        @keyframes proto-pop { 0% { transform: scale(0.35); opacity: 0 } 62% { transform: scale(1.06); opacity: 1 } 100% { transform: scale(1) } }
        .proto-pop { animation: proto-pop 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) both; }
        @keyframes succ-check-k { from { stroke-dashoffset: 64 } to { stroke-dashoffset: 0 } }
        .succ-check { stroke-dasharray: 64; stroke-dashoffset: 64; animation: succ-check-k 0.34s cubic-bezier(0.3, 0.6, 0.4, 1) 0.34s forwards; }
        @keyframes succ-ripple-k { 0% { transform: scale(0.86); opacity: 0 } 12% { opacity: 0.5 } 100% { transform: scale(1.85); opacity: 0 } }
        .succ-ripple { border-radius: 999px; border: 1.5px solid rgba(224,192,123,0.6); pointer-events: none; animation: succ-ripple-k 1.2s cubic-bezier(0.22, 0.7, 0.3, 1) both; }
        @keyframes proto-rise-k { from { opacity: 0; transform: translateY(10px) } to { opacity: 1; transform: translateY(0) } }
        .proto-rise { animation: proto-rise-k 0.5s ease-out both; }
        .proto-rise-0 { animation-delay: 0.16s; }
        .proto-rise-1 { animation-delay: 0.42s; }
        .proto-rise-2 { animation-delay: 0.58s; }
        @media (prefers-reduced-motion: reduce) {
          .proto-pop, .proto-rise, .succ-ripple { animation: none !important; }
          .succ-check { animation: none !important; stroke-dashoffset: 0 !important; }
        }
      `}</style>
    </div>
  );
}

/**
 * Stacked goal projection chart:
 * - Grey area (bottom) = the DEBT portion growing at 7% p.a.
 * - Gold band stacked on top = the EQUITY portion growing at 12% p.a.
 * - Gold line (top edge) = TOTAL (debt + equity). Only the total is
 *   compared with the dashed goal line.
 * - Red gap fills between the total and the goal line when unreachable.
 * - Scale: max(goal, finalTotal) × 1.04 — linear y.
 * Money is split by the equity %; each part compounds at its own rate.
 */
function spark(
  x: number,
  y: number,
  w: number,
  h: number,
  lumpsum: number,
  sip: number,
  years: number,
  equity: number,
  target = 0,
) {
  const N = 60;
  const e = equity / 100;
  const d = 1 - e;
  const months = Math.max(1, Math.round(years * 12));
  const debt: number[] = [];
  const total: number[] = [];
  const fvPart = (lump: number, monthly: number, annual: number, n: number) => {
    const r = annual / 12;
    const g = Math.pow(1 + r, n);
    return lump * g + (r ? (monthly * (g - 1)) / r : monthly * n);
  };
  for (let k = 0; k <= N; k++) {
    const n = (months * k) / N;
    const dv = fvPart(lumpsum * d, sip * d, DEBT_RATE, n);
    const ev = fvPart(lumpsum * e, sip * e, EQUITY_RATE, n);
    debt.push(dv);
    total.push(dv + ev);
  }
  const fvEnd = total[N];
  if (fvEnd <= 0 && target <= 0) return null;
  // No headroom multiplier: the goal line sits at the very top of the chart
  // frame (matching the render, where it lives just above the "Goal" label
  // instead of crossing through the text row).
  const yMax = Math.max(target, fvEnd);
  const top = 2;
  const X = (k: number) => 4 + (k / N) * (w - 8);
  const Y = (v: number) => h - 2 - (v / yMax) * (h - 2 - top);

  const pts = (arr: number[]) =>
    arr.map((v, k) => `${X(k).toFixed(1)},${Y(v).toFixed(1)}`).join(' L');
  const line = (arr: number[]) => 'M' + pts(arr);
  const back = (arr: number[]) =>
    arr
      .map((v, k) => [k, v] as const)
      .reverse()
      .map(([k, v]) => `L${X(k).toFixed(1)},${Y(v).toFixed(1)}`)
      .join('');

  const yGoal = Y(target);
  const short = fvEnd < target;
  const gapEdge = short ? total.map((v) => Math.max(Y(v), yGoal)) : [];
  const gapPath = short
    ? `M4,${yGoal.toFixed(1)} L${(w - 4).toFixed(1)},${yGoal.toFixed(1)} ` +
      gapEdge
        .map((yy, k) => [k, yy] as const)
        .reverse()
        .map(([k, yy]) => `L${X(k).toFixed(1)},${yy.toFixed(1)}`)
        .join('') +
      ' Z'
    : '';

  const id = `s${x}${y}`;
  return (
    <svg
      key={`spark${x}-${y}`}
      className="absolute"
      style={{ left: x, top: y, width: w, height: h, zIndex: 4 }}
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`gf${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={GOLD} stopOpacity="0.30" />
          <stop offset="100%" stopColor={GOLD} stopOpacity="0.03" />
        </linearGradient>
        <linearGradient id={`df${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={MUTED} stopOpacity="0.20" />
          <stop offset="100%" stopColor={MUTED} stopOpacity="0.03" />
        </linearGradient>
        <linearGradient id={`rf${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8f3a22" stopOpacity="0.60" />
          <stop offset="100%" stopColor="#8f3a22" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* debt area (bottom layer, from debt curve to the baseline) */}
      <path
        d={line(debt) + ` L${(w - 4).toFixed(1)},${h - 2} L4,${h - 2} Z`}
        fill={`url(#df${id})`}
      />
      {/* equity band (between total curve and debt curve) */}
      <path d={line(total) + ' ' + back(debt) + ' Z'} fill={`url(#gf${id})`} />
      {/* red shortfall (between goal line and total curve) */}
      {short ? <path d={gapPath} fill={`url(#rf${id})`} /> : null}
      {/* debt line (top edge of the grey area) */}
      <path
        d={line(debt)}
        fill="none"
        stroke={MUTED}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* total line (gold, top edge — what meets the goal) */}
      <path
        d={line(total)}
        fill="none"
        stroke={GOLD}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* dashed goal line — always visible */}
      <line
        x1="4"
        y1={yGoal}
        x2={w - 4}
        y2={yGoal}
        stroke="rgba(226,226,216,0.55)"
        strokeWidth="1.4"
        strokeDasharray="6 6"
      />
    </svg>
  );
}

export default SampattiPrototype;
