// The paintings at the size they are shown (tools/build_thumbs.py): the whole one only where it fills the screen (Plate.tsx, PaintingView.tsx).
const name = (f: string) => f.split('/').pop()!;
/** 160 px tall: for the timeline and its small round pictures */
export const thumbOf = (f?: string) => f ? 'painted/thumbs/' + name(f) : '';
/** 880 px wide: for a card or a tile */
export const cardOf = (f: string) => 'painted/cards/' + name(f).replace(/\.jpg$/, '.webp');
