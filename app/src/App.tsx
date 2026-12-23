// The new Before Us app (docs/REBUILD.md, Step 3): the living globe (the standard view since 8 Dec 2026; the old atlas page is the classic view),
// the drawn globe (#/at/<Ma>), the site scenes and the painted events. Addresses are kept in the hash
// (#/site/kemkem) so the app works from any static host; clean paths come with the hosting decision (Step 4).
import { useEffect, useState } from 'react';
import sites from './content/sites.json';
import type { Site } from './types';
import { SiteView } from './SiteView';
import { Guide } from './Guide';
import { EventsView } from './EventsView';
import { Home } from './Home';
import { Globe3D } from './Globe3D';
import { Diorama } from './Diorama';
import { FamilyView } from './FamilyView';
import { WalkView } from './Walk';

const ALL = sites as unknown as Site[];
const route = () => { const m = location.hash.match(/^#\/site\/([a-z0-9-]+)/); return m ? m[1] : null; };   // #/site/kemkem (…/from-globe, …/from-globe3d: arrived by a globe's zoom)
const guideRoute = () => { const m = location.hash.match(/^#\/guide\/([a-z0-9-]+)/); return m ? m[1] : null; };

export function App() {
  const [id, setId] = useState(route());
  const [, setTick] = useState(0);
  useEffect(() => { const f = () => { setId(route()); setTick(t => t + 1); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  const site = ALL.find(s => s.id === id), guide = ALL.find(s => s.id === guideRoute());
  if (guide) return <Guide site={guide} />;
  if (location.hash.startsWith('#/globe3d') || /^#?\/?$/.test(location.hash)) return <Globe3D />;   // the living globe (Globe3D.tsx): the standard view, and what an empty address opens
  // a fossil site seen from the sky (Diorama.tsx): #/diorama/<id>; Back returns to the living globe at the site's time, where it was left
  const dio = location.hash.match(/^#\/diorama\/([a-z0-9-]+)(?:\/at\/([0-9.]+))?/);
  if (dio) return <Diorama key={dio[1]} id={dio[1]} onBack={() => { location.hash = '#/globe3d/' + (dio[2] || (ALL.find(s => s.id === dio[1])?.t ?? 0)); }} />;
  if (location.hash.startsWith('#/walk/')) return <WalkView onBack={() => { location.hash = '#/globe3d/3.66'; }} />;
  const fam = location.hash.match(/^#\/family\/([a-z-]+)(?:\/([a-z0-9-]+))?/); if (fam) return <FamilyView key={fam[1]} fam={fam[1]} who={fam[2]} />;   // a family of animals side by side (FamilyView.tsx)
  if (location.hash.startsWith('#/events')) return <EventsView onBack={() => { location.hash = ''; }} />;
  // back from a site: to the drawn globe if it came from there, else to the living globe, at the site's own time (the unlisted 3D address opens afresh)
  if (site) return <SiteView key={site.id + (/\/3d$/.test(location.hash) ? '/3d' : '')} site={site} onBack={() => { location.hash = (/\/from-globe$/.test(location.hash) ? '#/at/' : '#/globe3d/') + site.t; }} />;
  return <Home />;   // the drawn globe (#/at/<Ma>): every moment the app can open, on the atlas map's Earth of its time
}
