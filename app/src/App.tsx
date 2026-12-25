// The new Before Us app (docs/REBUILD.md, Step 3): the living globe (the standard view since 8 Dec 2026; the old atlas page is the classic view),
// the drawn globe (#/at/<Ma>), the site scenes and the painted events. Addresses are kept in the hash
// (#/site/kemkem) so the app works from any static host; clean paths come with the hosting decision (Step 4).
// Each screen is a piece of its own, fetched when its address is opened (pieces.tsx); what the next tap would need is fetched once the page has settled (ahead.ts). Nothing here may bring a screen in by itself.
import { useEffect, useState } from 'react';
import { ahead } from './ahead';
import { siteOf, SITES } from './atlas';
import { Coming, piece } from './pieces';
import { SceneWay } from './SceneWay';
import type { Site } from './types';

const PLAIN = <Coming like="plain" />, G3 = <Coming like="g3" />;
const Globe3D = piece(() => import('./Globe3D').then(m => m.Globe3D), G3), FamilyView = piece(() => import('./FamilyView').then(m => m.FamilyView), <Coming like="fam" />), EventsView = piece(() => import('./EventsView').then(m => m.EventsView), PLAIN);
const Home = piece(() => import('./Home').then(m => m.Home), PLAIN), SiteView = piece(() => import('./SiteView').then(m => m.SiteView), PLAIN), Guide = piece(() => import('./Guide').then(m => m.Guide), PLAIN);
const Tiles = piece(() => import('./creatures/Tiles').then(m => m.Tiles), PLAIN);   // (only for scripts/tiles.mjs)
const route = () => { const m = location.hash.match(/^#\/site\/([a-z0-9-]+)/); return m ? m[1] : null; };   // #/site/kemkem (…/from-globe, …/from-globe3d: arrived by a globe's zoom)
const guideRoute = () => { const m = location.hash.match(/^#\/guide\/([a-z0-9-]+)/); return m ? m[1] : null; };
/** a page about one place: its whole file first */
function Whole({ id, children }: { id: string; children: (s: Site) => React.ReactNode }) { const [site, set] = useState<Site | null>(null); useEffect(() => { let on = true; siteOf(id).then(s => { if (on) set(s); }); return () => { on = false; }; }, [id]); return site ? children(site) : PLAIN; }

export function App() {
  const [id, setId] = useState(route());
  const [, setTick] = useState(0);
  useEffect(() => { const f = () => { setId(route()); setTick(t => t + 1); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  const place = SITES.find(s => s.id === id), guide = SITES.find(s => s.id === guideRoute()), globe = location.hash.startsWith('#/globe3d') || /^#?\/?$/.test(location.hash), dio = location.hash.match(/^#\/diorama\/([a-z0-9-]+)(?:\/at\/([0-9.]+))?/), fam = location.hash.match(/^#\/family\/([a-z-]+)(?:\/([a-z0-9-]+))?/);
  // (a tap on a way into a painted place fetches its page and its painting while the globe still zooms in, so that no wait stands between the two)
  useEffect(() => { const f = (e: MouseEvent) => { const id = (e.target as Element).closest?.('a[href^="#/site/"]')?.getAttribute('href')?.split('/')[2]; if (id) { SiteView.want().catch(() => {}); siteOf(id).catch(() => {}); const P = SITES.find(s => s.id === id)?.painting; if (P) new Image().src = P.f; } }; addEventListener('click', f, true); return () => removeEventListener('click', f, true); }, []);
  // where a tap leads from here: from the globe into a scene or a family, from those to each other and back to the globe
  const here = globe ? 'globe' : dio ? 'scene' : fam ? 'family' : ''; useEffect(() => { if (here === 'globe') void ahead('scene', 'family'); else if (here === 'scene') void ahead('family', 'globe'); else if (here === 'family') void ahead('scene', 'globe'); }, [here]);
  const tiles = location.hash.match(/^#\/tiles\/([a-z0-9:,-]+)/); if (tiles) return <Tiles key={tiles[1]} of={tiles[1]} />;
  if (guide) return <Whole key={guide.id} id={guide.id}>{s => <Guide site={s} />}</Whole>;
  if (globe) return <Globe3D />;   // the living globe (Globe3D.tsx): the standard view, and what an empty address opens
  // a fossil site seen from the sky (SceneWay.tsx, Diorama.tsx): #/diorama/<id>; Back returns to the living globe at the site's time, where it was left
  if (dio) return <SceneWay key={dio[1]} id={dio[1]} onBack={() => { location.hash = '#/globe3d/' + (dio[2] || (SITES.find(s => s.id === dio[1])?.t ?? 0)); }} />;
  if (fam) return <FamilyView key={fam[1]} fam={fam[1]} who={fam[2]} />;   // a family of animals side by side (FamilyView.tsx)
  if (location.hash.startsWith('#/events')) return <EventsView onBack={() => { location.hash = ''; }} />;
  // back from a site: to the drawn globe if it came from there, else to the living globe, at the site's own time (the unlisted 3D address opens afresh)
  if (place) return <Whole key={place.id + (/\/3d$/.test(location.hash) ? '/3d' : '')} id={place.id}>{s => <SiteView site={s} onBack={() => { location.hash = (/\/from-globe$/.test(location.hash) ? '#/at/' : '#/globe3d/') + s.t; }} />}</Whole>;
  return <Home />;   // the drawn globe (#/at/<Ma>): every moment the app can open, on the atlas map's Earth of its time
}
