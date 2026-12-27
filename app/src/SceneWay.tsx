// The way into a scene (#/diorama/<place>): its file, and the piece that draws the kind of scene it is: one looked at from above or from the side (Diorama.tsx), one walked through (Walk.tsx), or one stood in, among them
// (Living.tsx). Only the one that is needed comes, and the two come together.
import { useEffect, useState } from 'react';
import { sceneOf, SITES } from './atlas';
import type { Scene } from './diorama/scene';
import { inUnits } from './diorama/units';
import { solidScene } from './diorama/wantssolid';
import { bring, Coming, piece } from './pieces';
import { grounded, PLACES } from './places';
const WAIT = <Coming like="dio" />, Diorama = piece(() => import('./Diorama').then(m => m.Diorama), WAIT), WalkView = piece(() => import('./Walk').then(m => m.WalkView), WAIT), Living = piece(() => import('./Living').then(m => m.Living), WAIT);
/** which of the three an address opens (a place one stands in, among them, if it is one, unless the view from above is asked for) */
const kind = (id: string) => { const p = SITES.find(s => s.id === id); return p?.stand ? WalkView : PLACES[id] && (p?.land === 'country' || /\/stand\b/.test(location.hash) || grounded(id, new URLSearchParams(location.hash.split('?')[1] || '').get('who'), location.hash)) ? Living : Diorama; };
export function SceneWay({ id, onBack }: { id: string; onBack: () => void }) { const [scene, set] = useState<Scene | null | undefined>(undefined), View = kind(id);
  useEffect(() => { let on = true; const V = kind(id); if (SITES.some(s => s.id === id)) V.want().catch(() => { /* (it says so itself) */ }); bring(() => sceneOf(id)).then(s => { if (on) set(s && solidScene(inUnits(s))); }, () => { if (on) set(null); }); return () => { on = false; }; }, [id]);
  if (scene === null) return <main className="dio"><p className="dio-wait">This place has no scene yet. <button className="link" onClick={onBack}>Back to the globe</button></p></main>;
  return scene ? <View scene={scene} onBack={onBack} /> : WAIT; }
