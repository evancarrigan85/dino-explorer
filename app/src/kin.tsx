// The families, as any other page needs them: which one an animal belongs to, the way to it, and the way from an animal to its scene. The family's own page (FamilyView.tsx) has the rest.
import { KIN } from './atlas';
import type { Home } from './GlobeLife';

/** the family an animal is drawn in, if it is */
export const familyOf = (id: string | null | undefined) => id ? KIN.find(f => f.members.some(m => m.id === id)) : undefined;
export const familyHref = (id: string) => { const f = familyOf(id); return f ? '#/family/' + f.id + '/' + id : ''; };

/** one tap from an animal's card to the scene it lives in (Evan, 23 Dec 2026: “with one more button press from that card view of the animal, go to the scene that it lives in”) */
export const homeHref = (h: Home) => '#/diorama/' + h.id + '/at/' + h.t + '?who=' + encodeURIComponent(h.who);
export const GoHome = ({ h, kin, folk }: { h: Home; kin?: string; folk?: boolean }) => <a className={'fam-home' + (kin ? ' kin' : '')} data-home={h.id} href={homeHref(h)}>{kin ? <span><small>No scene of {folk ? 'their' : 'its'} own yet.</small>Visit <span className="fam-rel">{folk ? 'their relatives, ' : 'its relative '}</span>{folk && !/’s /.test(kin) && 'the '}{kin} <i aria-hidden="true">→</i></span> : <span><small>{h.name}</small>Go to {folk ? 'their' : 'its'} scene <i aria-hidden="true">→</i></span>}</a>;
