// An animal on a small tile (the rows under the globe and under a scene, the animals a reader can be): a picture kept as a file (public/doors/beasts/, painted from this app's own solid bodies by scripts/tiles.mjs), so it is there the
// moment the row is seen. The living one is sent for only when a pointer, a finger or the keyboard is on its tile, and takes the picture's place once it is painted. If the picture should ever be missing, the living one comes by itself.
import { memo, useEffect, useRef, useState } from 'react';
import { Creature } from './Lazy';
/** where an animal's picture is; with a `land`, the picture of it standing in that country (a family's tile) */
export const tileOf = (id: string, land?: string) => import.meta.env.BASE_URL + 'doors/beasts/' + (land ? land + '-' : '') + id + '.webp';
export const Tile = memo(function Tile({ id, land, fps = 12, label, now = false }: { id: string; land?: string; fps?: number; label?: string; /** in sight as soon as it is on the page: fetched before what can wait */ now?: boolean }) {
  const at = useRef<HTMLSpanElement>(null), [live, setLive] = useState(false), [lost, setLost] = useState(false);
  useEffect(() => { const e = at.current?.closest('a, button'); if (!e) return; const on = () => setLive(true), off = () => setLive(false), L = [['pointerenter', on], ['focus', on], ['pointerleave', off], ['pointercancel', off], ['blur', off]] as const;
    for (const [k, f] of L) e.addEventListener(k, f); return () => { for (const [k, f] of L) e.removeEventListener(k, f); }; }, []);
  return <span ref={at} className={'creature tile' + (land ? ' in-land' : '')} data-id={id} {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}>
    {!lost && <img src={tileOf(id, land)} alt="" decoding="async" fetchPriority={now ? 'auto' : 'low'} onError={() => setLost(true)} />}{(live || lost) && <Creature quiet={!live} id={id} scene={land} fps={fps} bust />}</span>; });
