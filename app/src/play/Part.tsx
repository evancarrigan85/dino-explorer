// What there is to find out about an animal, as a child sees it who cannot read (docs/VISIT.md, “The thread”): a round window onto one part of it, a shadow until it has been found out, and on its rim what one does there: a hand, something to eat, or feet that walk along.
import { useEffect, useRef } from 'react';
import { castSheet } from '../creatures/who';
import { thingOf } from './thing';
import { partOf } from '../creatures/parts';
import type { Find } from './answers';
/** an open hand */
const PALM = <path d="M7.300 12.600V6.100a1.250 1.250 0 012.500 0v4.600-6.300a1.250 1.250 0 012.500 0v6.300-5.300a1.250 1.250 0 012.500 0v6.400l.900-1.700c.700-1.300 2.700-.500 2.200.9-1.100 3-2.100 8.600-6.300 8.600-3.300 0-4.300-2.400-4.300-7z" />;
const MARK: Record<Find['by'], React.ReactNode> = { side: PALM, tail: PALM, nose: PALM, 'nose again': PALM,
  ferns: <path d="M12 21.500V8M12 11.500C8.200 11.500 6.200 9.700 5.700 7c3.200-.2 5.700 1.300 6.300 4.500zM12 16.500c-3.800 0-5.800-1.800-6.300-4.500 3.200-.2 5.700 1.300 6.300 4.500zM12 11.500c3.800 0 5.800-1.800 6.300-4.500-3.200-.2-5.700 1.300-6.300 4.500zM12 16.500c3.800 0 5.800-1.800 6.300-4.500-3.200-.2-5.700 1.300-6.300 4.500zM12 7.500c-1.600-1.700-1.600-3.600 0-5.300 1.600 1.700 1.600 3.600 0 5.300z" stroke="currentColor" strokeWidth=".6" />,
  beside: <><circle cx="12.500" cy="4.500" r="2.700" /><path d="M12.300 9v5.500M12.300 14.500L8.300 21M12.300 14.500l3.200 2.500.6 4.200M12.300 9.800L8.500 13M12.300 9.800l4 2.700" fill="none" stroke="currentColor" strokeWidth="2.500" strokeLinecap="round" strokeLinejoin="round" /></> };
export function Part({ id, by, got, px, thing }: { id: string; by: Find['by']; got: boolean; px: number; /** not an animal, but something that lies about */ thing?: string }) { const cv = useRef<HTMLCanvasElement>(null); useEffect(() => { const c = cv.current; if (!c) return; if (thing) { thingOf(c, thing, px); return; } const s = castSheet(id); return s ? partOf(c, s, by) : undefined; }, [id, by, thing]);
  return <span className="vis-part" data-by={by} data-got={got} aria-hidden="true" style={{ width: px, height: px }}><canvas ref={cv} style={{ width: px, height: px }} /><svg viewBox="0 0 24 24" fill="currentColor">{MARK[by]}</svg></span>; }
