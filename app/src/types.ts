export interface Size { k: 'about' | 'upto' | 'ormore' | 'past' | 'range'; a: number; b?: number; m?: 'wingspan' | 'shell' }
export interface SizeBasis { k: 'paper' | 'museum' | 'popular' | 'relatives'; ref?: string; url?: string; text: string }
export interface CastMember {
  name: string; sil?: string; emoji: string; zone: 'air' | 'bank' | 'edge' | 'sand' | 'water';
  len: number; sz: Size; size: string; basis?: SizeBasis; note: string;
  look?: { text: string; refs?: string[] };
  painted?: { outline: PaintedAnimal | null; free: PaintedAnimal | null };
}
import type { Check } from './Checked';
export interface PaintedAnimal { f: string; w: number; h: number; approach: 'outline' | 'free'; model: string; prompt: string; iou?: number; check?: Check }
export interface Silhouette { f: string; w: number; h: number; by: string; lic: string; licUrl: string; of: string; level: 'own' | 'member' | 'relative'; img: string }
export interface Paper { key: string; doi: string; title: string; journal: string; year: number; authors: string[] }
export interface Spot { id: string; x: number; y: number; r: number; cast?: string[]; title?: string; from?: 'setting' | 'rock' | 'plants' | 'know'; text?: string }
export type Status = 'documented' | 'inferred' | 'imagined';
export interface Decision { id: string; says: string; status: Status; why?: string; refs?: string[]; alternatives?: string; spots?: string[]; cast?: string; together?: string }
export interface Brief { id: string; title: string; current_as_of: string; summary: string;
  layers: Record<'place' | 'landscape' | 'life' | 'moment' | 'discovery', Decision[]>; refs: Record<string, { a: string; y: number; t: string; j: string; d: string }> }
/** a part of the painting (content/regions/<site>.json, built by tools/build_regions.py): what it shows, through the spots and
 *  decisions it names; how sure it is comes from those decisions */
export interface Region { id: string; title?: string; kind?: string; spots?: string[]; decisions?: string[] }
export interface Regions { f: string; pencil: string; w: number; h: number; list: Region[] }
/** a real dig site of the animals in a painting (content/sitefinds/, tools/build_site_finds.py; the Paleobiology Database) */
export interface Dig { id: number; name: string; lat: number; lng: number; prec: string; formation: string; member: string; group: string; by: string; when: string;
  ref: string; n: number; cast: string[]; others: string[]; more: number }
export interface SiteFinds { site: string; source: string; fetched: string; group: string; notes: Record<string, string>; digs: Dig[]; cast: Record<string, number[]> }
export interface StoryPaper { key: string; a: string; b?: string; n: number; y: number; t: string; j: string; d: string }
/** a place as one complete thought (content/stories/<site>.json; GlobeSite.tsx) */
export interface Story { heads?: { land?: string; water?: string; air?: string };   // (what its card calls its ground, water and air, where it is not a river and its banks)
  from: number; to: number; say: string; short?: string; rests: string[]; papers: Record<string, StoryPaper>;
  lead: { name: string; did: string; status: Status; refs: string[]; why: string }[]; tie: { say: string; how: string; status: Status; refs: string[] }; ground: { from: string; say: string } }
export interface Site {
  story: Story | null;
  id: string; name: string; where: string; at: [number, number]; t: number; when: string; blurb: string; setting: string; rock: string; plants: string;
  stand?: boolean;   // that diorama is one you stand in, at eye height
  side?: boolean;   // that diorama is a sea cut away and seen from the side
  dio?: boolean;   // it has a diorama (content/dioramas/<id>.json): the site seen from the sky, drawn in code
  cast: CastMember[]; paint: { land: string; water: string; plants: string; light: string; not: string };
  know: string; debate: string; sil: Record<string, Silhouette>; papers: Paper[];
  ground: { f: string; model: string; made: string; prompt: string; strips: string[]; check?: Check } | null;
  earth: { method: string; check?: Check } | null;
  painting: { f: string; w: number; h: number; model: string; prompt: string; differs: string; check?: Check } | null;
  spots?: Spot[];
  regions: Regions | null;
  finds: SiteFinds | null;
  findsMap: { f: string; w: number; h: number; area: [number, number, number, number] } | null;
  brief: Brief | null;
  paintingHi: { dir: string; n: number } | null;
  plantSprites: { f: string; cells: { w: number; h: number }[] } | null;
}
