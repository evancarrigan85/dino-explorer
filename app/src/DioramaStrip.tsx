// The view from above as the picture at the head of a famous place's card (Evan, 21 Dec 2026: “use some of the artwork for inspiration
// and lookbook but we need to lean into code visualizations”). It is the Diorama's own drawing of the scene, framed by the scene file's `card` (its middle in metres and the metres across),
// painted once by app/scripts/doors.cjs and kept as a file. It used to be a second living scene, laid out and painted over a turning globe: seconds of work on a phone, for a picture as big as a
// thumb. The living one is a tap away.
import { useEffect, useRef } from 'react';
import leads from './cards.json';

export function DioramaStrip(P: { id: string; label: string; stand?: boolean }) { return P.stand ? <Stood id={P.id} label={P.label} /> : <Strip {...P} />; }
const file = (id: string) => import.meta.env.BASE_URL + 'doors/' + id + '-card.webp';
// (a scene you stand in is drawn by a card of its own)
const Stood = ({ id, label }: { id: string; label: string }) => <img className="dio-stood" src={file(id)} alt={label} data-drawn="true" />;
function Strip({ id, label }: { id: string; label: string }) {
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => { const c = cv.current; if (!c) return; let on = true; const i = new Image(); i.src = file(id);
    i.decode().then(() => { if (!on) return; c.width = i.naturalWidth; c.height = i.naturalHeight; c.getContext('2d')!.drawImage(i, 0, 0); const lead = (leads as Record<string, string>)[id]; if (lead) c.dataset.lead = lead; c.dataset.drawn = 'true'; }, () => { /* (without its picture the head is plain) */ });
    return () => { on = false; }; }, [id]);
  return <canvas ref={cv} style={{ objectFit: 'cover' }} {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })} />;
}
