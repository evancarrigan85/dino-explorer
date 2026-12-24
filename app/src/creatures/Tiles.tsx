// The page scripts/tiles.mjs paints the small pictures of the animals from (#/tiles/<id>,<land>-<id>,…): each one still, drawn by the same code as everywhere. Nothing in the app leads here.
import { useEffect, useState } from 'react';
import { loadPacks } from '../textures/packs';
import { Creature } from './Creature';
export function Tiles({ of }: { of: string }) { const [on, set] = useState(false); useEffect(() => { void loadPacks().then(() => set(true)); }, []);
  return <main style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>{on && of.split(',').map(k => { const [land, id] = k.includes(':') ? k.split(':') : ['', k]; return <div key={k} data-tile={k} style={land ? { width: 200, height: 84 } : { width: 400, height: 212 }}><Creature id={id} scene={land || undefined} bust /></div>; })}</main>; }
