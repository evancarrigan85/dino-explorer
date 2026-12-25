// The hats a child can wear (hair.ts makes them): their names alone, so that a page can say who is coming, and how tall, before anything that sculpts or paints has come (docs/SMOOTH.md).
export const HATNAMES = ['none', 'bobble', 'sunhat', 'dino'] as const; export type HatName = typeof HATNAMES[number];
