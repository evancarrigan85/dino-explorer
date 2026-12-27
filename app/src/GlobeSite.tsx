// A famous place as one complete thought (Evan, 21 Dec 2026: “this cohesion is what we want” · “A complete thought” · “how they live together
// in the world and how the world moved”). Where a tap, or a pin, lands on a site that has a story (content/stories/<site>.json), its card opens
// with two or three sentences to read aloud: where, when, what it felt like, who ruled it and what joined them. Then up to five animals and what
// each did there; then everyone. Every measurement, doubt and paper is kept, behind one “How do we know?”.
//
// One list feeds it all: the site's own animals (tools/source/data_sites.js, sites.json `cast`), the same the painting, the view from above and
// the place's food web are made from. An animal with a card of its own opens it; the others open a short note here. Nothing is chance.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { sceneOf, siteOf, SITES as ALL, type Place } from './atlas';
import { bring, piece } from './pieces';
import type { Site, CastMember, Status, Story, StoryPaper } from './types';
import { Tile } from './creatures/Tile';
import { Badge, DecisionCard } from './Evidence';
import { sizeText, initialUnits, BASIS_WORDS } from './size';
import { authors } from './cite';
import { kmApart } from './GlobeTogether';
import type { Life } from './GlobeLife';
import { GROUND } from './places';
import { seen } from './seen';

const SITES = ALL.filter(s => s.story), PLAIN = <canvas aria-hidden="true" />, DioramaStrip = piece(() => import('./DioramaStrip').then(m => m.DioramaStrip), PLAIN, PLAIN);
// (an address that opens a place's card is about that picture: it comes with the globe, not after it)
{ const m = location.hash.match(/[?&]open=place:([a-z0-9-]+)/); if (m && ALL.some(s => s.id === m[1])) { DioramaStrip.want().catch(() => {}); siteOf(m[1]).catch(() => {}); sceneOf(m[1]).catch(() => {}); } }
/** a tap this near a site, on today's map, is a tap on it */
export const SITE_KM = 100;
export const siteById = (id: string) => SITES.find(s => s.id === id) || null;
/** the site whose story a place tells: near enough on today's ground, at a moment inside the site's own ages */
export function siteAt(today: [number, number] | null, t: number): Place | null {
  if (!today) return null;
  return SITES.filter(s => t <= s.story!.from && t >= s.story!.to).map(s => ({ s, km: kmApart(today, s.at) })).filter(x => x.km <= SITE_KM).sort((a, b) => a.km - b.km)[0]?.s || null;
}
const zones = (h: Story['heads'] = {}): [CastMember['zone'][], string][] => [[['bank', 'edge'], h.land || 'On the banks'], [['water', 'sand'], h.water || 'In the river and on its sandbanks'], [['air'], h.air || 'In the air']];
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const HOW: Record<Status, string> = { documented: 'Found in the rocks here.', inferred: 'Worked out, not seen.', imagined: 'Imagined.' };

function Shape({ s, c, size }: { s: Site; c: CastMember; size: number }) {
  // (an animal that is drawn in code stands here as it does in the scene; the rest keep their outlines)
  const d = SITES.find(q => q.id === s.id)?.cast.find(q => q.name === c.name)?.body; if (d) return <span className="lf-sil ss-drawn"><Tile id={d} label={c.name} now /></span>;
  const k = c.sil ? s.sil[c.sil] : null; if (!k) return <span className="lf-sil" style={{ width: size, height: size }} />;
  const sc = size / Math.max(k.w, k.h), u = `url(${import.meta.env.BASE_URL}${k.f})`;
  return <span className="lf-sil" role="img" aria-label={c.name} style={{ width: size, height: size }}><i style={{ width: k.w * sc, height: k.h * sc, WebkitMaskImage: u, maskImage: u }} /></span>;
}
const Papers = ({ of, keys }: { of: Story['papers']; keys: string[] }) => <>{keys.map((k, i) => { const r: StoryPaper | undefined = of[k];
  return r ? <span key={k}>{i ? '; ' : ''}<a href={'https://doi.org/' + r.d} target="_blank" rel="noopener" title={r.t}>{authors(r.a, r.n, r.b)} {r.y}</a></span> : null; })}</>;

interface Told { life: Life[] | null; onPick: (x: Life) => void; onWeb: (id: string) => void; onPainting?: () => boolean; onMeasure?: () => void; measured?: ReactNode; startHow?: boolean }
/** its head is there at once; its words are in a file of their own and follow a moment later (kept, once they have come) */
const KEPT = new Map<string, Site>();
export function SiteStory({ site, ...P }: Told & { site: Place }) { const [full, set] = useState<Site | null>(KEPT.get(site.id) || null);
  useEffect(() => { if (full) return; let on = true; bring(() => siteOf(site.id)).then(s => { if (s) KEPT.set(site.id, s); if (on) set(s); }, () => { /* (its name and its picture stay) */ }); return () => { on = false; }; }, [site.id, full]);
  return full ? <Whole {...P} site={full} /> : <div className="ss" data-site={site.id} aria-busy="true"><Head site={site} /></div>; }
const Head = ({ site }: { site: Place | Site }) => { const label = site.name + ', seen ' + seen(site) + ', drawn in code'; return <div className={'ss-head' + (site.dio ? ' ss-pic' : '')}>
  {site.dio && <a href={'#/diorama/' + site.id + '/at/' + site.t} aria-label={'See ' + site.name.replace(/^The /, 'the ') + ' ' + seen(site)}>{site.stand || GROUND[site.id]
    ? <img className="dio-stood" src={import.meta.env.BASE_URL + 'doors/' + site.id + (site.stand ? '-card.webp' : '-ground.webp')} alt={label} data-drawn="true" width={930} height={334} decoding="async" />   /* (a scene you stand in is drawn by a card of its own: its picture here is the one kept by app/scripts/doors.cjs) */
    : <DioramaStrip id={site.id} label={label} />}</a>}
  <p className="ss-eye">{cap(site.where)}</p>
  <h2>{site.name}</h2>
</div>; };
function Whole({ site, life, onPick, onWeb, onPainting, onMeasure, measured, startHow }: Told & { site: Site }) {
  const S = site.story!, B = site.brief!, decs = Object.values(B.layers).flat(), cardOf = (n: string) => (life || []).find(x => x.n === n);
  const [open, setOpen] = useState<string | null>(null), [every, setEvery] = useState(false), [how, setHow] = useState(!!startHow), units = initialUnits();
  const meas = useRef<HTMLDivElement>(null);
  useEffect(() => { if (startHow) meas.current?.scrollIntoView({ block: 'start' }); }, [startHow]);
  const lead = S.lead.map(l => ({ l, c: site.cast.find(c => c.name === l.name)! })), rest = site.cast.filter(c => !S.lead.some(l => l.name === c.name));
  // (a note on an animal: what is known of it here, its size and where that comes from; it opens under its row)
  const note = (c: CastMember) => { const l = S.lead.find(q => q.name === c.name), x = cardOf(c.name), k = c.sil ? site.sil[c.sil] : null;
    return <div className="ss-note">
      <p>{l ? l.why : cap(c.note) + '.'} {l && <span className="ss-refs"><Badge s={l.status} /> <Papers of={S.papers} keys={l.refs} /></span>}</p>
      <p>Its fossils are found in these rocks. {cap(sizeText(c, units))}{c.basis ? <small> · {BASIS_WORDS[c.basis.k]}: {c.basis.text}</small> : null}</p>
      <p className="ss-go">{x && <button className="link" onClick={() => onPick(x)}>Open its card →</button>}{site.dio && <a href={'#/diorama/' + site.id + '/at/' + site.t + '?who=' + encodeURIComponent(c.name)}>Find it {seen(site, c.name)} →</a>}</p>
      {k && <p className="ss-credit">Outline{k.level !== 'own' ? (k.level === 'member' ? ' of one of the group' : ' of a relative') : ''} by {k.by} ({k.lic}), PhyloPic</p>}
    </div>; };
  const row = (c: CastMember, did: string) => <li key={c.name} data-name={c.name} className={open === c.name ? 'on' : ''}>
    <button aria-expanded={open === c.name} onClick={() => setOpen(o => o === c.name ? null : c.name)}><Shape s={site} c={c} size={38} /><b>{cap(c.name)}</b><span>{did}</span></button>
    {open === c.name && note(c)}</li>;
  return <div className="ss" data-site={site.id}>
    <Head site={site} />
    <p className="ss-say">{S.say}</p>
    <ul className="ss-cast ss-lead">{lead.map(({ l, c }) => row(c, l.did))}</ul>
    {!every ? <button className="ss-all" onClick={() => setEvery(true)}>Meet all {site.cast.length} →</button>
      : zones(S.heads).map(([z, title]) => { const cs = rest.filter(c => z.includes(c.zone)); return cs.length ? <section key={title}><h3 className="pl-h">{title}</h3><ul className="ss-cast">{cs.map(c => row(c, cap(c.note)))}</ul></section> : null; })}
    <div className="ss-ways">
      {site.dio && <a className="go g3-dio" href={'#/diorama/' + site.id + '/at/' + site.t}>See it {seen(site)} →</a>}
    </div>
    {site.painting && <p className="ss-p"><a className="ss-paint" href={'#/site/' + site.id} onClick={e => { if (onPainting && onPainting()) e.preventDefault(); }}>Lookbook: step into the painting →</a></p>}
    <h3 className="pl-h">How they lived together</h3>
    <p className="ss-p">{S.tie.say} <span className="ss-quiet">{S.tie.how}</span></p>
    <p className="ss-p"><button className="link" onClick={() => onWeb(site.id)}>Who ate whom here: all {site.cast.length} →</button></p>
    <h3 className="pl-h">How this ground moved</h3>
    <p className="ss-p">{S.ground.say}</p>
    <button className="ss-how" aria-expanded={how} onClick={() => setHow(h => !h)}>How do we know? <i aria-hidden="true">{how ? '−' : '+'}</i></button>
    {how && <div className="ss-known">
      <h3 className="pl-h">What the opening rests on</h3>
      <ul className="ss-decs">{[...S.rests, S.ground.from].map(k => { const d = decs.find(q => q.id === k); return d ? <DecisionCard key={k} d={d} brief={B} /> : null; })}</ul>
      <h3 className="pl-h">What each of them did</h3>
      <ul className="ss-decs">{S.lead.map(l => <li key={l.name} className="decision"><Badge s={l.status} /> <span className="says"><b>{l.name}.</b> {HOW[l.status]}</span><p className="why">{l.why}</p><p className="refs"><Papers of={S.papers} keys={l.refs} /></p></li>)}
        <li className="decision"><Badge s={S.tie.status} /> <span className="says"><b>Who ate whom.</b> {S.tie.how}</span><p className="refs"><Papers of={S.papers} keys={S.tie.refs} /></p></li></ul>
      <h3 className="pl-h">The bones</h3><p className="ss-p">These rocks are {site.when} old. {site.know}</p>
      <h3 className="pl-h">Still argued over</h3><p className="ss-p">{site.debate}</p>
      {measured && <div ref={meas}>{measured}</div>}
      {!measured && onMeasure && <p className="ss-p"><button className="link" onClick={onMeasure}>This ground, measured: height, plate, climate rocks and finds →</button></p>}
    </div>}
  </div>;
}
