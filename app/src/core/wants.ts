// Which scenes are drawn the new way (docs/CORE.md). Kept apart from the core itself, so that a page that does not need it does not fetch it.
import type { Scene } from '../diorama/scene';
/** with `?core=1`, until a scene has all its files (docs/CORE.md, “How a scene moves over”) */
export const wantsCore = (s: Scene) => !!s.solid && !s.side && !s.stand && /[?&]core=1/.test(location.hash) && typeof Worker !== 'undefined' && typeof WebGL2RenderingContext !== 'undefined';
