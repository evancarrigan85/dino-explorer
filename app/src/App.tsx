// The new Before Us app (docs/REBUILD.md, Step 3): the globe home, the site scenes and the painted events. Addresses are kept in the hash
// (#/site/kemkem) so the app works from any static host; clean paths come with the hosting decision (Step 4).
import { useEffect, useState } from 'react';
import sites from './content/sites.json';
import type { Site } from './types';
import { SiteView } from './SiteView';
import { Guide } from './Guide';
import { EventsView } from './EventsView';
import { Home } from './Home';
import { Globe3D } from './Globe3D';

const ALL = sites as unknown as Site[];
const route = () => { const m = location.hash.match(/^#\/site\/([a-z0-9-]+)/); return m ? m[1] : null; };   // #/site/kemkem (…/from-globe: arrived by the globe's zoom)
const guideRoute = () => { const m = location.hash.match(/^#\/guide\/([a-z0-9-]+)/); return m ? m[1] : null; };

export function App() {
  const [id, setId] = useState(route());
  const [, setTick] = useState(0);
  useEffect(() => { const f = () => { setId(route()); setTick(t => t + 1); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  const site = ALL.find(s => s.id === id), guide = ALL.find(s => s.id === guideRoute());
  if (guide) return <Guide site={guide} />;
  if (location.hash.startsWith('#/globe3d')) return <Globe3D />;   // the living globe, a pilot (Globe3D.tsx)
  if (location.hash.startsWith('#/events')) return <EventsView onBack={() => { location.hash = ''; }} />;
  if (site) return <SiteView key={site.id + (/\/3d$/.test(location.hash) ? '/3d' : '')} site={site} onBack={() => { location.hash = ''; }} />;   // the unlisted 3D address opens afresh
  return <Home />;   // the globe: every moment the app can open, on the Earth of its time
}
