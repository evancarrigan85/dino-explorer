// “How this globe is made”, broken out (Evan, 15 Dec 2026: “break out the how this globe is made. A question mark beside each thing it
// explains”): the whole account, as one card, is still here (the “How this globe is made” button), and each part of it opens on its own from
// a “?” beside the thing it explains — the timeline bar, the climate line, each layer, each line of a place's card, the town, life. The words
// are the same in both: a part is the paragraphs of the whole that explain it.
import type { ReactNode } from 'react';
import type { Paper } from './GlobeLife';

export type HowId = 'land' | 'coasts' | 'reach' | 'ice' | 'colours' | 'today' | 'painted' | 'waters' | 'empires' | 'beliefs' | 'climate' | 'plates' | 'rocks' | 'names' | 'life' | 'town' | 'light' | 'bar' | 'sure' | 'inside';
export const HOW_TITLE: Record<HowId, string> = {land: 'Where the land was, and how high', coasts: 'The coasts and the waterlines', reach: 'The sea at times', ice: 'The ice', colours: 'The colours of the land', today: 'Today, as satellites see it', painted: 'What is painted', waters: 'Rivers and lakes', empires: 'Empires and great cities', beliefs: 'Beliefs, trade routes and great works', climate: 'The climate line', plates: 'The plates, their motion and the fossil finds', rocks: 'Climate rocks', names: 'Names and places', life: 'Life', town: 'Where was my town?', light: 'The light', bar: 'The timeline bar', sure: 'How sure are we?', inside: 'Beneath the ground'};
export interface HowCtx { exag: number; rangeKm: number; cite: (ps: Paper[]) => ReactNode; pangaea: Paper[]; land: Paper[]; lpia: Paper[]; devIce: Paper[]; seeds: Paper[]; sil: Paper[]; firstPlants: Paper[]; hirn: Paper[]; found: Paper[]; reach: Paper[]; pbdb: Paper[]; time: Paper[]; prem: Paper[]; crust: Paper[]; roots: Paper[]; drill: Paper[]; innerAge: Paper[];
  tomo: Paper[]; litho: Paper[]; llsvp: Paper[]; colour: Paper[]; slabs: Paper[] }

/** the paragraphs of the account, in its own order, each with the part it belongs to */
export function howParas(c: HowCtx): [HowId, ReactNode][] {
  const { exag: EXAG, rangeKm: RANGE_KM, cite } = c, GLOBE = { climate: { papers: { pangaea: c.pangaea, land: c.land } } };
  return [
    ['land', <><p><b>Where the land was</b> comes from the plate model this atlas uses everywhere (Merdith et al. 2021), and <b>how high it stood</b> from
        the elevation maps of Scotese &amp; Wright (2018), one every 5 million years. Mountains and sea floor are drawn {EXAG} times taller than they are,
        or they would not show at all, though never steeper than about 35°: raised that much, the front of a great range faced away from the sun as a black wall. The plate model carries today’s ground on rigid blocks, so where a range has been squeezed shorter since,
        as Tibet has, its blocks part going back in time. The maps of the time have the range there, so a gap of up to about 600 km between high
        ground is filled from the heights on either side.</p></>],
    ['coasts', <><p><b>The coasts</b> are the atlas map’s own, drawn by the same code as its map: today’s coast carried on its plate, except where the maps
        of the time clearly disagree. Before 405 million years ago they are the maps’ own. They are inked as the map inks them, a fine dark line,
        and the sea beside them has the map’s <b>waterlines</b>: a few fine lines following every coast out to sea, closer together near the
        shore. Waterlines are an old mapmakers’ way of drawing water, not soundings: they say where the coast is, not how deep the sea was.</p></>],
    ['reach', <><p><b>The sea at times.</b> The sea spread over the continents and drew back again many times. Land that the coast maps call dry, but
        that the sea covered when it rose highest, has a watery wash and rows of little ripples, as old sea charts drew ground the tide covers and
        uncovers, and as the atlas map draws it: published coast maps ({cite(c.reach)}) push the shore out to every fossil of a sea creature of
        that age. Where sea creatures’ own fossils show a sea that both maps leave dry (a sea urchin or sea lily, a lamp shell, an ammonite, a
        coral, a trilobite: the finds of the Paleobiology Database, {cite(c.pbdb)}), a soft spot of the same ripples lies round each square of
        about 100 km that holds such a dig, fading out at its edge, because a dig shows the sea was there, not how far it reached. Each map stands for
        5 million years, so the ripples say the sea reached this ground at some time in them, not that it was there at this moment.</p></>],
    ['ice', <><p>The Ice Age’s lower sea and ice sheets come from the same records as the map’s, and the polar caps of other ages are the map’s approximate extents.{' '}
        <b>At the end of the Ordovician</b>, about 445 million years ago, a great ice sheet lay over North Africa ({cite(c.hirn)}), and the stones the
        ice left lie across Gondwana, from the Sahara to Arabia and Brazil: so for that moment the ice on land reaches 40° from the equator, and
        the sea ice 44°.{' '}
        <b>In the Silurian</b> the cold that began late in the Ordovician lasted on ({cite(c.sil)}): ice came and went in what is now Brazil for the
        Silurian’s first ten million years, so the cap stays until about 431 million years ago.{' '}
        <b>At the end of the Devonian</b>, about 362 to 358 million years ago, ice sheets grew in the south of Gondwana ({cite(c.devIce)}): the
        stones they left lie in Brazil and Niger, and in what was then sea floor in Bolivia, so the cap reaches them, with sea ice beyond.{' '}
        <b>In the Carboniferous</b>, for twenty million years after that, the world was warm and the rocks hold no stones left by ice near the pole, so there is no cap until the great ice age of Gondwana grows from
        about 334 million years ago. <b>In the Permian</b> the cap follows the stones that ice left in the rocks of the time: they lie all over the south of Gondwana until about
        290 million years ago, and after that coal, the peat of Glossopteris forests, covers the ground the ice had left. So the cap is gone by then;
        in eastern Australia glaciers still came and went until about 260 million years ago, too far from the pole for a cap to place, and the sea
        ice drawn in the far south until then stands in for them ({cite(c.lpia)}).</p><p>
        Those records say where the ice lay, not how thick it was, so <b>the ice sheets’ height is painted</b>: each is given the shape an ice sheet takes on
        its bed, rising with the square root of the distance from its edge (Nye 1951). That makes the North American ice about 4 km thick at its
        middle, close to what reconstructions find (Gowan et al. 2021). Ice that thick flows over a valley or a lake’s basin without dipping into
        it, so the surface is drawn smooth over a few hundred kilometres; only a range that stands higher rises through it. Where it lay on the
        sea floor, as across the Barents Sea, it rests on the floor wherever it was too thick to float; nearer its edge, over deep water, it floats
        and is drawn flat. Today’s small ice caps, like Svalbard’s, lay buried under it. Its edge is a line where the records put it: between two of
        their maps, as one gives way to the next, it moves across in lobes. Its edges are a little bluer and greyer, where it melted each summer. The ice
        that is still there today keeps the maps’ own heights.</p></>],
    ['colours', <><p><b>The colours of the land</b> are a sketch: belts of forest, grassland and desert by latitude and distance from the sea, as on the
        atlas’s map, meeting in patches (painted: see below). They move with the world’s average warmth of the moment (the line under the
        period’s name): in the warm ages the forests spread towards the poles, in the cold ones tundra comes in around them. <b>In the age of
        Pangaea</b>, about 270 to 190 million years ago, one land stretched almost from pole to pole, and its rains kept to its edges: a model of
        its climate finds it dry, all year or for part of it, everywhere but its eastern coasts, its tropical western coast and beyond 40° of
        latitude ({cite(GLOBE.climate.papers.pangaea)}), and the salt in its rocks agrees. So in that age the land far from the sea is drawn dry
        even near the equator, with forest along the coasts. Where the rocks
        of the time record their climate, the colours follow the rocks (see <b>Climate rocks</b>, below). There are no forests before the oldest
        fossil forest, 385 million years ago: before then the first plants on land were small and kept near water, so the land is drawn with a low
        green where it was wet and low, and bare on the uplands and elsewhere. <b>The first forests</b> grew on wet lowlands too: only the seed
        plants, at the very end of the Devonian, could leave the wet ground for drier uplands ({cite(c.seeds)}). So from 385 million years ago
        the forest is drawn climbing from the shore, a little higher each million years, over half the land by 375 million years ago and all
        of it it could cover by 359, the dry ground last. The order is the fossils’; the pace is ours, a sketch. <b>The first land plants</b>, tiny and
        kept to wet ground, are known from their spores from about 470 million years ago ({cite(c.firstPlants)}): from then they are drawn spreading
        over the wet coasts in patches for thirty million years, again at a pace of our own. Before that the land is bare rock. <b>Dry land with no plants</b>, in the dry belts and beside
        the salt of the time, is drawn as sand, and so is dry ground the plants had not yet reached; nearly all the salt on land lies on it. <b>Trees stop with height</b>: they cannot grow where the growing season averages
        less than about 6–7 °C. Today that line is about 4,000 m up near the equator and falls to the sea at about 70°
        north and south. On a warmer Earth it is drawn higher, on a colder one lower: about 160 m for each degree of the world’s average near
        the equator, and more towards the poles, because they warm and cool more than the average does (the globe takes two and a half times
        as much at the poles). So in the warm ages, like the Jurassic, forests reach the poles at sea level, as fossil forests found near them
        show, and only high ground there is bare; in the cold ages the line comes down to the sea far from the poles. A rule of thumb, not a
        map ({cite(GLOBE.climate.papers.land)}). Above it the forest or grass gives way to alpine meadow, and higher still to bare rock. For the last few thousand years they are today’s measured climates instead (Rubel et al. 2017), their borders softened:
        on the ground they are tens of kilometres wide, not lines. Two moments have the evidence of their own time instead, as on the atlas’s
        map. From 11,500 to 5,500 years ago the Sahara and Arabia are green: grassland, savanna and wetlands, as pollen and old lake beds put
        them 6,000 years ago (Hoelzmann et al. 1998). How green is argued over: one review finds a paler, patchier green (Quade et al. 2018).
        And from 25,000 to 15,000 years ago the land has what grew at the peak of the last ice age, from a world map its authors call
        preliminary and broad (Ray and Adams 2001): forest, steppe, the cold grassland the mammoths grazed, tundra and desert. Where it has open
        water or ice in West Siberia that the ice records used here do not, the land takes the plants around it.</p></>],
    ['today', <><p><b>Today the land has its own colours, as satellites saw it</b>: NASA’s Blue Marble: Next Generation, pictures taken from space over a
        summer month of 2004 with the clouds taken out, about 7 km a point (NASA Earth Observatory, through the open basemap package). So its
        snow is one summer’s, and its fields and forests are this century’s. The globe uses it only for the last two or three hundred years;
        before that there were more forests and fewer fields than it shows, so the land’s colours come from its climate again. Where the picture
        and the globe’s coast differ by a few kilometres, the land keeps its climate’s colour. The same picture shades <b>the shape of the ocean
        floor</b> into the sea, as ships’ soundings and satellites measured it: ridges, fracture zones, seamounts and trenches, for the last
        100,000 years (the floor has moved too little since to see at this size). A sea inside the land that the maps give no depth, like the
        Caspian, is a plain middle blue: nothing here says how deep it is.</p></>],
    ['land', <><p><b>The ridges and valleys</b> of the last two million years are today’s own, from the world shaded relief the atlas’s map uses
        (Natural Earth, through the open basemap package), 8,192 points round the world on a computer and 4,096 on a phone, fading out
        further back, where the mountains were different. Over those years they take the place of most of the maps’ own one-degree slope, which,
        drawn {EXAG} times taller, laid a broad shadow along the foot of each great range.</p></>],
    ['painted', <><p><b>Everything smaller than the maps’ one degree (about 110 km) is painted, not a map.</b> The maps of the time give one height
        every degree, so the globe reads them smoothly and paints a grain of its own below that, finer the closer you come. Its ridges
        and valleys are strongest where the maps put mountains or steep ground and faint on their plains. The colours’ grain follows the
        sketch’s belts: forest in clumps, sand in drifts, bare rock on steep slopes; where two belts meet, each point takes the nearer of the two,
        so forest reaches out into the scrub in clumps and tongues of sand run into the forest, and those shapes are painted too. The shallow sea
        floor has banks and channels. Where only the maps of the time draw the coast (before 405 million years ago, and where they clearly
        disagree with today’s coast), its small bays, headlands and islets are painted too, moving it by some tens of kilometres at most
        and less where the land rises gently from the sea; today’s coasts, carried on their plates, are not touched. The grain is worked out from the place itself, so it is the same at every visit, never chance. None of it is evidence: the
        heights, coasts and belts under it are.</p></>],
    ['waters', <><p><b>Rivers and lakes</b> are the atlas map’s. Today’s rivers (Natural Earth) are drawn back to 3 million years ago, when most of them
        already ran roughly where they run now. Not all: the Thames ran further north until the ice pushed it into its present valley about
        450,000 years ago (Gibbard 1977), and the globe does not show that. Each river rides the plate under it, like the land. When the sea
        was low they run on across the dry sea floor: routes traced downhill over today’s sea floor, with the ice as a wall, not channels anyone
        has mapped. Today’s lakes appear after the last Ice Age, about 12,000 years ago. The great marshes and deltas (the Global Lakes and
        Wetlands Database, Lehner et al. 2025) and the salt flats are drawn only for recorded history, because many were different before. The
        lakes of the past are traced from today’s heights, so their shores are approximate: Lake Mega-Chad in the Green Sahara (Armitage et
        al. 2015), Lakes Bonneville and Lahontan in the Ice Age American West (Oviatt 2015; Adams and Rhodes 2019), and the lake that filled the
        Chotts of Tunisia (Causse et al. 1989 and 2003). The biggest rivers are drawn more than 10 km wide so that they show; real rivers are
        far narrower.</p></>],
    ['empires', <><p><b>Empires and great cities</b> are the atlas map’s, for the last 5,000 years. Each empire or kingdom is a rough sketch of the land it held,
        shaded in its own colour; for the biggest there is a sketch at each of a few dates, and the border jumps from one to the next, because nobody
        surveyed it and nothing here knows where it ran in between. Their sizes and dates follow the historians’ tables (Taagepera 1997; Turchin,
        Adams and Hall 2006), and each card gives its own papers. The great cities are the counts of the historians Tertius Chandler and George
        Modelski, 3700 BCE to 1975, as Reba, Reitsma and Seto (2016) mapped them, biggest first. Many counts are rough, and the records hold far
        fewer cities in the Americas and Africa than in Europe and Asia, because fewer numbers were written down there.</p></>],
    ['beliefs', <><p><b>Beliefs, trade routes and great works</b> are the atlas map’s too. Each belief is marked where it began (the oldest, the spirits and ancestors,
        began everywhere long before writing, so it has no place); choose one and a dashed line runs to each place it had reached by the year shown, the
        years being when it arrived, roughly. Every belief is described as its followers see it (“Christians hold that…”), never judged. A trade route joins its main stops with straight
        hops; real caravans and ships wandered. A great work is a small square at its place, and a wall or a road is drawn along its course through its
        main points, as historical atlases draw them. Some of these have no checked paper yet, and their cards say so.</p></>],
    ['climate', <><p><b>The climate line</b> under the period is the atlas map’s: Earth’s average temperature for every million years back to 540 million years
        ago (Scotese et al. 2021), which is too coarse to show the Ice Age’s swings, so for the last 2.6 million years it is worked out from the sea level;
        the sea level of the last 3.6 million years from the published records; and how much of the continents lay under the sea, from the same maps of
        land and sea as the globe. Tap it for a chart and the papers.</p></>],
    ['plates', <><p><b>The plates</b> are the blocks of the plate model this atlas uses everywhere (Merdith et al. 2021), each in its own colour, and <b>their motion</b> is where the model takes each block over the
        next million years. <b>Fossil finds</b> are every find the Paleobiology Database dates to within 2.5 million years of the moment, placed
        where its rock lay then. Tap any place to see what is known of it.</p></>],
    ['rocks', <><p><b>Climate rocks</b> are rocks that form in only one kind of climate: coal where swampy forests grew, salt and desert crusts where it
        was dry, bauxite, laterite and kaolin clays where it was hot and wet, and rubble dropped by glaciers where there was ice. Boucot, Chen and
        Scotese (2013) gathered them from thousands of sites; each square of this layer is about 2° across, tied to its plate at the middle of its age
        and carried to where it lay. They are evidence, and the colours of the land lean on them: within about 400 km of one of the age,
        coal or the hot, wet clays make the land forest, salt and desert crusts make it dry scrub (or desert, where the belts were dry already),
        and rubble left by ice makes it tundra, unless coal lies nearer. Coal is the peat of a swamp, so in the coal-forest age, 360 to 300
        million years ago, the low ground beside it is swamp, and in the cold it is forest, never tundra. Elsewhere the colours are a sketch by latitude. A tapped place lists the rocks within 600 km.</p></>],
    ['names', <><p><b>The names</b> are the atlas map’s: the continents and oceans of each age, carried on their plates. <b>The places</b> are this
        atlas’s paintings, each a real place at its own moment, and the great eruptions and impacts, each with the papers that date it.</p></>],
    ['life', <><p><b>Life</b> is this atlas’s animal cards, the same as on its map: each pin is a place where an animal alive at this moment was found,
        tied to its plate and carried to where that ground lay. The list puts the best known first (the most finds in the Paleobiology
        Database for the length of its life), and each card says how we know, what is still argued, and the papers. A branch of the family
        shows every member on the cards against time; it is the atlas’s selection, not every animal that lived. The family trees are the
        atlas map’s, with the papers they follow listed under each; a branch’s time comes from the animals on it in this atlas, so the
        branch itself can be older than its oldest card. <b>Where it is known from:</b> an open card shades, in gold, the places on its card and the dig
        sites the Paleobiology Database lists for its genus with rock of its time, each tied to its plate at its rock’s age and carried to this moment,
        with about {RANGE_KM} km round each (this atlas’s choice), joined where digs lie close. It is where the animal has been found, not a
        map of where it lived; this atlas’s copy of the database keeps the first three kinds listed at each dig, so it misses some of the
        digs of an animal found with many others, and the card says how many. The outlines are from
        PhyloPic, each credited on its card; some are a relative’s, and the card says so.</p></>],
    ['town', <><p><b>Where was my town?</b> carries a place of today back on its plate, as the atlas map’s pin does. The plate model puts that ground
        somewhere every million years, measured against the deep Earth as the model sets it out; the distance the card gives adds up those
        steps, so it is the model’s.</p></>],
    ['light', <><p><b>Water, sand, forest, rock and ice</b> each take the light in their own way: water mirrors the sun and the sky, sand has a soft sheen,
        forest is dark.</p></>],
    ['light', <><p><b>The light</b> is set to show the shape of the land; it is not a time of day. It comes from just over your shoulder, so the whole
        face of the Earth you see is lit, and the mountains are shaded from the upper left whichever way the globe is turned, as on a printed
        map. There are no clouds: nothing tells us where they were. The stars are a backdrop.</p></>],
    ['sure', <><p><b>How sure are we?</b> slides the globe from all of it to only what was found, as each painting in this atlas can be questioned.
        First <b>what is painted</b> goes: everything smaller than the maps’ one degree, about 110 km (the bumps of the hills, the small bays and
        headlands, the patches where one kind of land meets another), and the height of the Ice Age’s ice sheets. Then <b>what is worked out from
        clues</b> goes to pencil. Where the land lay comes from the plate model, built from the magnetism frozen into old rocks, the ages of the
        ocean floor, and coasts and mountain belts that match across the oceans (Merdith et al. 2021); how high it stood, and where the sea covered
        it, from the maps of the time, worked out from the rocks of each age (Scotese &amp; Wright 2018); its colours are a sketch from the climate
        and its rocks; the polar caps are approximate, and the Ice Age’s ice sheets are drawn between the places where the ice left its marks.
        <b>What was found</b> stays in colour: the fossil finds of the Paleobiology Database ({cite(c.found)}), the climate rocks (Boucot, Chen and
        Scotese 2013) and the places on the animals’ cards. Even these are drawn where the plate model puts their rocks, and they are only where
        people have looked: far more digging has been done in Europe and North America than elsewhere, so an empty stretch of the globe often means
        nobody has searched it yet, not that nothing lived there. Today almost all of it is measured, by satellites, surveys and soundings, so it
        stays in colour.</p></>],
    ['inside', <><p><b>Beneath the ground</b> cuts a corner out of the Earth, always the corner facing you, so three faces show its layers. Their depths
        are PREM’s ({cite(c.prem)}), a model of the whole Earth worked out from how fast earthquake waves cross it at every depth, and from its
        weight and spin: an average Earth, the same under every place. Nobody has seen any of it. The deepest hole ever drilled reached about 12 km
        ({cite(c.drill)}). The crust at the rim is a sketch from the heights of the moment: about 7 km of rock under the deep sea floor, about 35 km
        under land at sea level, and deeper under high ground, about five times as deep as the land is high, because mountains have roots
        ({cite(c.roots)}; CRUST 5.1 measured it, {cite(c.crust)}), at most 75 km. Mountains at the rim are drawn as tall as the rest of the
        globe draws them, {EXAG} times taller than they are. At <b>true scale</b> every depth is drawn as it is, so the crust is a line a pixel or
        two thick. <b>Stretched to see</b> draws the crust and the plates several times thicker and the mantle a little thinner, so every layer shows;
        the core keeps its true size, and the card says how many times each is stretched. The colours are a key, as atlases colour a cut Earth.
        The layers are drawn as they are today at every moment, except the solid inner core, whose age is still argued ({cite(c.innerAge)}):
        drawn dashed where the two studies disagree, and not at all before both put its birth. With the Plates layer on, the plates’ shell is drawn
        cracked where two of the plate model’s blocks meet at the rim; under the open ocean this globe has no plates’ edges to draw.</p>
        <p><b>Today, as measured.</b> For the last 2 million years (fading out by 10 million) the cut shows the insides as they have been measured.
        The mantle is coloured by how much faster or slower than average for its depth earthquake waves cross it, from S40RTS ({cite(c.tomo)}),
        a model built from Rayleigh waves, the travel times of waves through the Earth and the ringing of the whole planet after great earthquakes:
        detail down to about 1,000 km across, so a small plume or a thin slab does not show. Slower rock is usually warmer, faster rock colder, but
        not always: the two slow masses as big as continents at the mantle’s floor, under Africa and under the Pacific, may also be made of different
        rock ({cite(c.llsvp)}), and the fast slabs that sink through the mantle are old ocean floor ({cite(c.slabs)}). The colours are vik, one of
        Fabio Crameri’s maps, chosen because equal steps of speed look equal and colour-blind readers see the same picture ({cite(c.colour)}). One
        scale serves the whole mantle, darkest at 1½% either way: deep down most rock differs from the average by less than 1%, so the top of the
        mantle, where it differs by up to 5%, runs off the ends of the scale. The lines are every ½%, the whole per cents darker, and where they
        crowd closer than a few pixels the finer ones are left out. The crust’s own layers (sediments, upper, middle and lower crust) and the depth of the plates at each place come from
        LITHO1.0 ({cite(c.litho)}). The ruler along one edge counts true kilometres, wherever the stretch draws them. Before 2 million years ago the
        mantle of the past cannot be measured this way, so the cut goes back to the average Earth and the sketched crust. The light and shade on the
        faces and the rock’s fine grain are painted, to read as a cut block of rock: they are not measured. Under “How sure are we?” the measured
        view goes to pencil with the rest, its lines kept in graphite: it is measured, but from the way waves travel, and nobody has seen this rock.</p></>],
    ['bar', <><p><b>The timeline bar is stretched.</b> At one scale, the first four billion years would fill almost all of it and the last few thousand
        would be far thinner than a hair, so each great stretch of time has its own share of the bar: the time before the Cambrian, the Paleozoic,
        the Mesozoic, the Age of Mammals, the Ice Age and the last 11,700 years. Inside each the scale is even, except the Ice Age, which widens
        towards today, so the last 100,000 years can be found with a finger. “True scale” shows it as it really is. The coloured parts are the
        periods; diamonds are paintings, ember dots eruptions, white dots impacts. Slide your finger up while you drag for finer steps; let go
        near a painting, an eruption or an impact and the bar settles on it. “Earth’s history as one day” squeezes all 4,567 million years into
        24 hours. <b>The names under the bar zoom it</b>: tap “Mesozoic” and the bar is the Mesozoic, its names now its periods; tap “Jurassic”
        and it is the Jurassic, its names its epochs; “‹” goes back up. The names and dates are the International Commission on Stratigraphy’s chart
        ({cite(c.time)}), as the classic timeline has them. The zooming dial is one tap away.</p></>],
  ];
}

/** a small “?” beside a thing, opening the part of the account that explains it */
export function Q({ id, onOpen, label }: { id: HowId; onOpen: (id: HowId) => void; label?: string }) {
  return <button type="button" className="g3-q" onClick={e => { e.stopPropagation(); onOpen(id); }} aria-label={'How is this made? ' + (label || HOW_TITLE[id])} title={'How is this made? ' + (label || HOW_TITLE[id])}>?</button>;
}
