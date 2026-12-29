// What stands on the buttons: plain shapes, cut out as with scissors, that a child reads at arm's length without a word.
import type { ReactNode } from 'react';
import type { Icon } from './acts';
const S = ({ children }: { children: ReactNode }) => <svg viewBox="0 0 48 48" fill="currentColor" stroke="none" aria-hidden="true">{children}</svg>, line = { fill: 'none', stroke: 'currentColor', strokeWidth: 5.4, strokeLinecap: 'round', strokeLinejoin: 'round' } as const, thin = { ...line, strokeWidth: 3 };
/** an open hand held out, palm up, seen from the side */
const Hand = <path d="M3 31.5c4.6-1 7.5-4 11.3-4h8.2c3 0 3.6 3.9.8 4.5l-5.3.9 9.5.2 11.3-5.7c3.6-1.7 5.7 2.1 2.9 4.2L29.5 40.3c-1.4 1-2.9 1.4-4.6 1.4H14.2L3 44z" />;
/** a fern, from its curled tip to its stalk */
const Fern = <path d="M24 30C23 20 25 10 33 3M24.300 25l-9-2.500M24.300 25l8.500 1M24.500 19.500l-8.500-4M24.700 19.500l9-.5M26 14l-7.500-5.500M26.300 14l8.500-2.500M29 8.500l-5-4.500M29 8.500l7-1.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />;
export const FACES: Record<Icon, ReactNode> = {
  hand: <S>{Hand}<path d="M10 17c5-8.5 13-11.5 24-10.5 5 .4 9 2.2 11 5.2-4 .3-5.5 2.3-9 4.3-6 3.4-12 .6-17 2.5-3 1.2-6 .8-9-1.5z" opacity=".5" /></S>,
  dog: <S>{Hand}<path d="M24 20.5c.4-4 2.3-6 5.5-6.6L31 8.5l4.2 4.3c2 .5 3.2 1.6 4 3.2l5 1.4c1.3.5 1.3 3.3-.2 3.9l-5.6 1.5c-2.7 2.2-9.5 2.3-14.4-2.3z" /></S>,
  let: <S><circle cx="24" cy="9" r="6" /><path d="M24 19v13M24 21l-6.5 11M24 21l6.5 11M24 31l-4 12M24 31l4 12" {...line} /></S>,
  low: <S><circle cx="21" cy="12.5" r="6.8" /><path d="M20 23c-5.5 2.5-8 7.5-7 13.5" {...line} strokeWidth={8} /><path d="M14 38.5l13.5-8.5-1.5 12h6" {...line} /><path d="M21 25l12.5 4" {...line} strokeWidth={4.5} /></S>,
  /* the two of you, nose to nose: you, bent low from the hips; and it, down in front with its tail in the air */
  bow: <S><circle cx="19.6" cy="22.5" r="5.7" /><path d="M11.500 14.500C6.500 14 4.800 18 4.800 23v18.500h4" {...line} strokeWidth={6} /><path d="M9 14.500l3.800 2.400" {...line} strokeWidth={6.5} /><path d="M12.500 19.500l2.300 12" {...line} strokeWidth={3.8} /><path d="M20.300 34.200c.2-1.700 2.600-2 4.600-3.400 2.300-1.700 5-1.300 6.800.3 2.200-.4 3.200-2.700 4.700-5.400C39 21 39.500 13 44.500 5c1.600 8 1.300 15.500-.6 21.500-1 3.200-1.300 5.500-.9 8.500l1.800 7.500h-6.300l-1.500-7.500c-2.700.8-4.300 1.500-5.300 3l3.300 4.500h-6.500l-1.300-6.500c-1.700.6-4.500.4-6.200-.4-.6-.4-.8-.9-.7-1.400z" /></S>,
  stand: <S><circle cx="19" cy="9" r="6" /><path d="M19 19v12M19 31l-3.5 12M19 31l4 12M19 21l-5.5 9M19 21l5.5 9" {...line} /><path d="M38 30V13M32.5 18.5L38 12.5l5.5 6" {...thin} /></S>,
  up: <S><circle cx="21" cy="6.5" r="5" /><path d="M21 14.5v8M21 22.5l-3.5 7.5M21 22.5l3.8 7.5M10.5 15.5L21 16l10.5-.5" {...line} strokeWidth={4.4} /><rect x="3" y="33" width="37" height="10.5" rx="5.2" /><path d="M42.5 27V12M38 16.5l4.5-5 4.5 5" {...thin} /><circle cx="35" cy="38.2" r="2.6" fill="#1c1712" /></S>,
  down: <S><rect x="2" y="29" width="25" height="10.5" rx="5.2" /><circle cx="21.7" cy="34.2" r="2.6" fill="#1c1712" /><circle cx="30" cy="7.5" r="5" /><path d="M29.5 15l-2 8M27.5 23l5 3.5-1.5 6M29 16.5l8-3" {...line} strokeWidth={4.4} /><path d="M41 22v17M36 34.5l5 5.5 5-5.5" {...thin} /></S>,
  give: <S>{Hand}{Fern}</S>,
  drop: <S><g transform="translate(0 6)">{Fern}</g><path d="M9 8v17M3.5 20L9 26l5.5-6" {...thin} /><path d="M4 45h40" {...line} strokeWidth={4} /></S>,
  pick: <S><g transform="translate(-6 7) scale(1.04)">{Fern}</g><path d="M4 44.5h32" {...line} strokeWidth={4} /><path d="M41 32V14M35.5 19.5l5.500-6 5.500 6" {...thin} /></S>,
  /* a hand coming down to something small that shines */
  take: <S><path d="M24 45c-4.200 0-7.500-3-7.500-6.500s3-6.500 7.500-6.500 7.500 3 7.500 6.500-3.300 6.500-7.500 6.500z" /><path d="M9 41l-5 2M39 41l5 2" {...thin} /><path d="M12.500 3.500h15c5.500 0 8.500 3 8.500 8.500v6.500M12.500 14v7.500M19.500 14.500v10M27 14.500v9.500" {...line} strokeWidth={5} /><path d="M12.500 3.500v11h15" {...line} strokeWidth={7} /></S>,
  /* a pencil, and the line it has just drawn */
  draw: <S><path d="M35.500 3.500l9 9-5 5-9-9zM28.500 10.500l9 9L19 38l-9-9z" /><path d="M8 31.500l8.500 8.500L5 43z" /><path d="M22 43.500c5-5 8 3 12-.5s5-2 9-1" {...thin} /></S>,
  knock: <S><rect x="2" y="32" width="44" height="12" rx="6" /><circle cx="39.5" cy="38" r="2.800" fill="#1c1712" /><path d="M11 6.500l9 9" {...line} strokeWidth={8} /><rect x="16.5" y="12" width="13.5" height="13.5" rx="4.5" transform="rotate(8 23 18.500)" /><path d="M35 25.500l4.500-4M36.500 17.500l5.500-1M31 9.500l2.500-5" {...thin} /></S>,
  leap: <S><circle cx="30" cy="8" r="5.400" /><path d="M27.500 16.500l-5 9M22.500 25.500l8.500 3-1 7M22.500 25.500l-10 3.500M27 17.500l9.500 3.500M26.500 17.500l-9-2" {...line} strokeWidth={4.8} /><path d="M6 44q18-9 36 0" {...thin} strokeDasharray="5 5" /></S> };
/** two hands round a mouth, and the sound going out */
export const CALL = <S><circle cx="16" cy="17" r="9.5" /><path d="M8 40c.5-7 3.5-10.5 8-10.5 3.3 0 5.8 1.6 7.2 5M27 26.5l-4-4.5" {...line} strokeWidth={5} /><path d="M32 13.5a8 8 0 0 1 0 9M38 9a16 16 0 0 1 0 18" {...thin} strokeWidth={3.4} /></S>;
