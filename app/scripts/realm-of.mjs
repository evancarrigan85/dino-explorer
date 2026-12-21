// Where an animal lived, read once from its card (content/animals `habitat` and its group), as size-of.mjs reads its size, so that the app
// never parses free text. “A place, told whole” (app/src/GlobePlace.tsx) groups the animals of a place by it.
//
//   realmOf(card)  →  'l' on land · 'f' in or by fresh water (rivers, lakes, swamps, estuaries) · 's' in the sea · 'a' in the air
//
// 'a' is given only where the card itself measures wings (a wingspan) or the animal is a pterosaur: a bird whose card gives its length is
// listed on land, since most cards do not say how well it flew. 'f' holds the animals whose card puts them in the water of the land or
// hunting at its edge (a spinosaur, a crocodile, a beaver), which is why its heading on the page is “In and by the water”.
//
// The rule reads the card's own habitat words; PIN holds the cards where those words mislead it (an island in a shallow sea is land), each
// checked by eye on 21 Dec 2026. The export stops on a fish or a sea reptile the rule would put on land.
const SEA = /\b(sea|seas|ocean|oceans|reef|reefs|lagoon|lagoons|seafloor|sea floor|seabed|marine|open water|tidal|estuar\w*|shallows|coastal waters|kelp|bay)\b/i;
const FRESH = /\b(river|rivers|lake|lakes|swamp|swamps|pond|ponds|stream|streams|freshwater|wetland|wetlands|marsh|delta|deltas|pool|pools)\b/i;
// beside the water, not in it: “River plains”, “Lake shores”, “Forests around lakes”
const EDGE = /\b(plain|plains|shore|shores|side|sides|bank|banks|forest|forests|woodland|around|beside|near|floodplain|floodplains|valley|valleys|ground|grassland|lowlands|margins?)\b/i;

export const PIN = {
  // the sea is in the card's words, the animal lived on land beside it
  archaeopteryx: 'l', europasaurus: 'l', eustreptospondylus: 'l', muttaburrasaurus: 'l', minmi: 'l', saadanius: 'l', 'humans-today': 'l',
  // fresh or brackish water, or hunting at its edge, where the words say estuary, lagoon or coast
  spinosaurus: 'f', baryonyx: 'f', irritator: 'f', deinosuchus: 'f', jaekelopterus: 'f', spinoaequalis: 'f', megarachne: 'f',
  // swimmers whose card names the shore or the forest round the water
  castorocauda: 'f', titanoboa: 'f',
  // land animals whose card names only the water they lived beside
  pneumodesmus: 'l', palaeocharinus: 'l', guanlong: 'l', ceratosaurus: 'l', rhoetosaurus: 'l', ouranosaurus: 'l', carcharodontosaurus: 'l',
  concavenator: 'l', europelta: 'l', garhi: 'l', vasuki: 'l', proganochelys: 'l',
  // of the sea, in words the rule does not know
  pikaia: 's', saccorhytus: 's', 'horseshoe-crab': 's', bangiomorpha: 's', 'great-auk': 's',
  // a wingspan on the card, but an ant: only its queens and males flew, once
  titanomyrma: 'l',
};

export function realmOf(x) {   // x: { id, g (group), hab (habitat words), lk ('w' when its size is a wingspan) }
  if (PIN[x.id]) return PIN[x.id];
  if (x.g === 'ptero' || x.lk === 'w') return 'a';
  if (x.g === 'marine') return 's';
  const h = x.hab || '';
  if (x.g === 'plant') return SEA.test(h) && !EDGE.test(h) ? 's' : 'l';
  if (SEA.test(h)) return 's';
  if (FRESH.test(h) && (!EDGE.test(h) || x.g === 'fish')) return 'f';
  return 'l';
}
/** what cannot be: a fish or a sea reptile on land or in the air (the export stops on these) */
export const realmFault = (x, w) => (x.g === 'fish' || x.g === 'marine') && (w === 'l' || w === 'a') ? x.n + ': a ' + (x.g === 'fish' ? 'fish' : 'sea reptile') + ' whose card’s habitat reads as land (“' + (x.hab || '') + '”); pin it in app/scripts/realm-of.mjs' : null;
