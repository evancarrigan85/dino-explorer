// A living scene: one fossil site at its own time, in 3D, to orbit, zoom and fly over — with everything on screen
// one tap from what it is and how we know.
import { useCallback, useEffect, useRef, useState } from 'react';
import { piece } from './pieces';
import type { AnimalStyle } from './scene/Animals';
import type { WorldApi } from './scene/World';
import { EarthIntro, WhereOnEarth } from './EarthIntro';
import { PaintingView } from './PaintingView';
import { FindsView } from './Finds';
import { Checked } from './Checked';
import type { Site } from './types';
import { sizeText, initialUnits, saveUnits, BASIS_WORDS, type Units } from './size';
import { authorList } from './cite';
import { seen } from './seen';

// No 3D models for now (Evan, 1 Dec 2026: "no 3d models for now just the high quality, emotive and evocative unified art
// scene of the dig sites"): the painting is how a site is seen, and no button leads to the 3D scene. Its code stays, at an
// unlisted address for work on it (#/site/<id>/3d), until it is wanted again.
const SHOW_3D = false;
const reduceMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const World = piece(() => import('./scene/World').then(m => m.World), null);

export function SiteView({ site, onBack }: { site: Site; onBack: () => void }) {
  const phone = typeof window !== 'undefined' && (window.innerWidth < 768 || (navigator.hardwareConcurrency || 8) <= 4);
  const world = useRef<WorldApi | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [labels, setLabels] = useState(true);
  const [units, setUnitsState] = useState<Units>(initialUnits);
  const [style, setStyle] = useState<AnimalStyle>('outline');
  // how the site is seen: its painting (with things to find), or the living 3D scene to explore at true scale
  const dev3d = /\/3d$/.test(location.hash);
  const [mode, setMode] = useState<'painting' | '3d'>(!dev3d && site.painting && site.spots?.length ? 'painting' : '3d');
  const [finds, setFinds] = useState<{ who: string | null } | null>(null), [ask, setAsk] = useState<{ name: string; n: number } | null>(null);
  const [look, setLook] = useState<'scene' | 'evidence'>('scene');      // the reader lands on the painting itself
  const [pending, setPending] = useState<string | null>(null);     // an animal to fly to once the 3D scene is up
  const STYLES: [AnimalStyle, string][] = [['outline', 'Outlines'], ['paint-outline', 'Painted in outline'], ['paint-free', 'Painted freely']];
  const anyPainted = site.cast.some(c => c.painted);
  const setUnits = (u: Units) => { setUnitsState(u); saveUnits(u); };
  const [panel, setPanel] = useState(false);
  // the opening: the Earth at that time, zooming in; the scene's own fly-in starts when it ends
  const opening = !!site.earth;   // (only a place whose Earth has been painted has this opening; the others begin with the place itself)
  const [intro, setIntro] = useState(opening && !reduceMotion() && !/\/(from-globe|from-globe3d|3d)$/.test(location.hash));   // from either globe, the globe has already zoomed in
  const endIntro = useCallback(() => { setIntro(false); if (!reduceMotion()) world.current?.overview(); }, []);
  const bar = useRef<HTMLElement>(null), [barH, setBarH] = useState(96);
  useEffect(() => { const el = bar.current; if (!el) return; const f = () => setBarH(el.offsetHeight); f(); const ro = new ResizeObserver(f); ro.observe(el); return () => ro.disconnect(); }, []);
  const sel = site.cast.find(c => c.name === selected);

  /** choose an animal: its words open, and the 3D scene, if it is up, flies to it */
  const focus = (name: string) => { setSelected(name); setPanel(true); world.current?.focus(name); };
  useEffect(() => { document.title = 'Life at ' + site.name.replace(/^The /, 'the ') + ' · Before Us'; }, [site]);
  useEffect(() => {                                                 // "See it to scale in 3D": wait for the scene, then fly there
    if (!pending || mode !== '3d') return; let id = 0;
    const go = () => { if (world.current) { focus(pending); setPending(null); } else id = requestAnimationFrame(go); };
    id = requestAnimationFrame(go); return () => cancelAnimationFrame(id);
  });

  // (metres or feet: beside a length. On a phone the painting's header has no room for the switch, and nothing there is measured, so it sits
  // by the lengths in the cards; the blind judges, 17 Dec 2026: “the header wraps into four ragged lines”, “the m/ft switch has nothing to measure”)
  const unitsEl = <span className="units" role="group" aria-label="Lengths in metres or feet">
    <button className={units === 'metric' ? 'on' : ''} aria-pressed={units === 'metric'} aria-label="Metres" onClick={() => setUnits('metric')}>m</button>
    <button className={units === 'imperial' ? 'on' : ''} aria-pressed={units === 'imperial'} aria-label="Feet" onClick={() => setUnits('imperial')}>ft</button>
  </span>;
  const unitsInHead = !(mode === 'painting' && typeof window !== 'undefined' && window.innerWidth < 768);   // (by width, as the styles are; `phone` also means a slow computer)
  return <div className="site" style={{ ['--barH' as string]: barH + 'px' }}>
    {mode === 'painting' && <PaintingView site={site} units={units} unitsCtl={unitsInHead ? null : unitsEl} look={look} ask={ask}
      onOpen3D={SHOW_3D ? name => { setMode('3d'); if (name) setPending(name); } : undefined}
      onFinds={site.finds ? name => setFinds({ who: name }) : undefined} />}
    {finds && site.finds && <FindsView site={site} focus={finds.who} onClose={() => setFinds(null)}
      onAnimal={name => { setFinds(null); setLook('evidence'); setAsk(a => ({ name, n: (a ? a.n : 0) + 1 })); }} />}
    {mode === '3d' && <World site={site} phone={phone} selected={selected} onSelect={n => { if (n) focus(n); else setSelected(null); }} labels={labels} units={units} style={style} api={world} />}

    <header className="bar" ref={bar}>
      <button className="back" onClick={onBack} aria-label="Back">←</button>
      <div><b>Life at {site.name.replace(/^The /, 'the ')}</b><span>{site.where} · {site.when}</span>{mode === 'painting' ? <em className="ai">{phone ? 'Painted by AI in the manner of Charles R. Knight · see About' : 'A painting by AI in the manner of Charles R. Knight, from this place’s 3D reconstruction · “About this place” says where it differs from the evidence'}</em> : <em>{site.blurb}</em>}</div>
      {unitsInHead && unitsEl}
    </header>
    <div className={'views' + (mode === 'painting' ? ' pv' : '')}>
      {mode === 'painting' ? <>
        {SHOW_3D && <button onClick={() => { setMode('3d'); world.current?.overview(); }}>Explore in 3D</button>}
        <button onClick={() => setLook('scene')} aria-pressed={look === 'scene'}>The Scene</button>
        <button onClick={() => setLook('evidence')} aria-pressed={look === 'evidence'}>The Evidence</button>
        {site.finds && <button onClick={() => setFinds({ who: null })}>Where they were found</button>}
        <button onClick={() => setPanel(v => !v)}>{panel ? 'Close' : 'About this place'}</button>
      </> : <>
      {site.painting && site.spots?.length ? <button onClick={() => { setMode('painting'); setSelected(null); }}>Painting</button> : null}
      <button onClick={() => { setSelected(null); world.current?.overview(); }}>Overview</button>
      {anyPainted && <button className="style" title="How the animals are drawn" onClick={() => setStyle(STYLES[(STYLES.findIndex(x => x[0] === style) + 1) % STYLES.length][0])}>{STYLES.find(x => x[0] === style)![1]}</button>}
      <button onClick={() => setLabels(v => !v)}>{labels ? 'Hide names' : 'Names'}</button>
      <button onClick={() => setPanel(v => !v)}>{panel ? 'Close' : 'About this place'}</button>
      </>}
    </div>
    {opening && <WhereOnEarth site={site} onOpen={() => { setPanel(false); setIntro(true); }} />}
    {intro && <EarthIntro site={site} onDone={endIntro} />}
    {mode === '3d' && <p className="note">A reconstruction from the site’s papers: the river, the plants and the light follow what they describe; the exact shape of the ground is illustrative. Every animal is drawn to scale.</p>}

    {panel && <aside className="panel">
      <button className="x" onClick={() => setPanel(false)} aria-label="Close">✕</button>
      {sel ? <section>
        <button className="link" onClick={() => setSelected(null)}>← The place</button>
        <h2>{sel.name}</h2>
        <p className="size">{sizeText(sel, units)} · drawn to scale{!unitsInHead && unitsEl}</p>
        {sel.look && style !== 'outline' && sel.painted && <p className="basis"><b>{style === 'paint-outline' ? 'Painted in its outline' : 'Painted freely'}:</b> as reconstructed today — {sel.look.text}. By AI in the manner of Charles R. Knight{style === 'paint-outline' && sel.painted.outline?.iou ? `; it fills the scientists’ outline (${Math.round(sel.painted.outline.iou * 100)}% match)` : style === 'paint-free' ? '; its shape is the painter’s, not a scientist’s outline' : ''}.</p>}
        {sel.basis && <p className="basis"><b>{BASIS_WORDS[sel.basis.k]}:</b> {sel.basis.text}{(() => {
          const paper = sel.basis.ref ? site.papers.find(p => p.key === sel.basis!.ref) : undefined;
          return paper ? <> — <a href={'https://doi.org/' + paper.doi} target="_blank" rel="noopener">{authorList(paper.authors)} {paper.year}</a></>
            : sel.basis.url ? <> — <a href={sel.basis.url} target="_blank" rel="noopener">source</a></> : null;
        })()}.</p>}
        <p>{sel.note}.</p>
        {site.dio && <p><a className="sv-link" href={'#/diorama/' + site.id + '/at/' + site.t + '?who=' + encodeURIComponent(sel.name)}>Find it {seen(site, sel.name)} →</a></p>}
        {sel.sil && site.sil[sel.sil] && <p className="credit">
          {site.sil[sel.sil].level !== 'own' && <>Outline of {site.sil[sel.sil].level === 'member' ? 'one member of the group' : 'a relative'}, <i>{site.sil[sel.sil].of}</i>. </>}
          Silhouette by <a href={'https://www.phylopic.org/images/' + site.sil[sel.sil].img} target="_blank" rel="noopener">{site.sil[sel.sil].by}</a> (<a href={site.sil[sel.sil].licUrl} target="_blank" rel="noopener">{site.sil[sel.sil].lic}</a>), PhyloPic.
        </p>}
      </section> : <section>
        {site.story && <p><a className="sv-link" href={'#/globe3d/' + site.t + '?open=place:' + site.id}>Its story, and how they lived together →</a></p>}
        <p className="blurb">{site.blurb}</p>
        <h3>The place</h3><p>{site.setting}</p>
        <h3>The rock</h3><p>{site.rock}</p>
        <h3>Plants</h3><p>{site.plants}</p>
        <h3>Who was found here{!unitsInHead && unitsEl}</h3>
        <ol className="cast">{site.cast.map(c => <li key={c.name}><button className="link" onClick={() => focus(c.name)}><b>{c.name}</b></button> — {c.note} <i>({sizeText(c, units)}{c.basis ? '; ' + BASIS_WORDS[c.basis.k].toLowerCase() : ''})</i></li>)}</ol>
        <h3>How do we know?</h3><p>{site.know}</p>
        <h3>Still debated</h3><p>{site.debate}</p>
        <h3>What is a guess</h3><p>The exact shape of the river, banks and sandbank; where each plant stands; the animals’ poses and where they stand. The kinds of land, water and plants come from the papers below. Every animal is drawn to scale: most sizes come from papers; where none gives one, the animal’s card says whose estimate it is, or that it is a guess from living relatives.</p>
        <h3>The pictures</h3>
        {site.painting && <p>The painting of this place is by AI ({site.painting.model === 'gemini-3-pro-image' ? 'Google’s Gemini 3 Pro Image' : site.painting.model}) in the manner of Charles R. Knight, made from this scene’s own 3D view from the sky, with the animals as they are reconstructed today, then corrected where it strayed. <span className="differs"><b>Where it still differs from the evidence:</b> {site.painting.differs}</span></p>}
        {site.painting?.check && <Checked c={site.painting.check} />}
        {site.painting && <details className="prompt"><summary>What the painter of the scene was asked</summary><div>{site.painting.prompt}</div></details>}
        <p>{site.earth && <>The Earth at the start is this atlas’s own map of that time — every coast and shallow sea as the science has it — given a painted look in the manner of Charles R. Knight (1874–1953). </>}
          {site.ground && <>The ground is painted by AI ({site.ground.model === 'gemini-3-pro-image' ? 'Google’s Gemini 3 Pro Image' : site.ground.model}){/Charles R\. Knight/.test(site.ground.prompt) ? ' in the manner of Charles R. Knight, drawn with today’s science,' : ''} from this scene’s own map, and checked by eye; the scene lays its texture over the land, so the river and banks keep their shape. No animal is painted: they are the scientists’ silhouettes.</>}</p>
        {site.ground && <details className="prompt"><summary>What the painter was asked</summary><div>{site.ground.prompt}</div></details>}
        {anyPainted && <p>Some animals can also be shown painted (the “Animals” button), two ways: <b>in outline</b> — painted inside the scientists’ own silhouette and cut to it, so the shape is theirs; or <b>freely</b> — painted from today’s description alone, so the shape is the painter’s guess. Both by AI in Knight’s manner; colours are not known for any of them.</p>}
        <h3>Sources</h3>
        <ul className="papers">{site.papers.map(p => <li key={p.key}>{authorList(p.authors)} ({p.year}). {p.title}. <i>{p.journal}</i>. <a href={'https://doi.org/' + p.doi} target="_blank" rel="noopener">doi:{p.doi}</a></li>)}</ul>
      </section>}
    </aside>}
  </div>;
}
