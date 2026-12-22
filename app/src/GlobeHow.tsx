// “How this globe is made”, broken out (Evan, 15 Dec 2026: “break out the how this globe is made. A question mark beside each thing it
// explains”): the whole account, as one card, is still here (the “How this globe is made” button), and each part of it opens on its own from
// a “?” beside the thing it explains — the timeline bar, the line under the period and its card, each layer, each line of a place's card, the town, life. The words
// are the same in both: a part is the paragraphs of the whole that explain it.
import type { ReactNode } from 'react';
import type { Paper } from './GlobeLife';

export type HowId = 'land' | 'coasts' | 'reach' | 'ice' | 'colours' | 'today' | 'painted' | 'waters' | 'empires' | 'beliefs' | 'climate' | 'plates' | 'rocks' | 'names' | 'life' | 'beside' | 'together' | 'place' | 'town' | 'light' | 'bar' | 'sure' | 'inside' | 'then' | 'you';
export const HOW_TITLE: Record<HowId, string> = {land: 'Where the land was, and how high', coasts: 'The coasts and the waterlines', reach: 'The sea at times', ice: 'The ice', colours: 'The colours of the land', today: 'Today, as satellites see it', painted: 'What is painted', waters: 'Rivers and lakes', empires: 'Empires and great cities', beliefs: 'Beliefs, trade routes and great works', climate: 'Warmth, sea level and the seas', plates: 'The plates, their motion and the fossil finds', rocks: 'Climate rocks', names: 'Names and places', life: 'Life', beside: 'You beside them', together: 'Animals together', place: 'Who lived here', town: 'Where was my town?', light: 'The light', bar: 'The timeline bar', sure: 'How sure are we?', inside: 'Beneath the ground', then: 'The Earth, then', you: 'Your ancestor, then'};
export interface HowCtx { exag: number; rangeKm: number; cite: (ps: Paper[]) => ReactNode; pangaea: Paper[]; land: Paper[]; lpia: Paper[]; devIce: Paper[]; seeds: Paper[]; sil: Paper[]; firstPlants: Paper[]; hirn: Paper[]; found: Paper[]; reach: Paper[]; pbdb: Paper[]; time: Paper[]; prem: Paper[]; crust: Paper[]; roots: Paper[]; drill: Paper[]; innerAge: Paper[];
  tomo: Paper[]; litho: Paper[]; llsvp: Paper[]; colour: Paper[]; slabs: Paper[]; temp: Paper[]; sea: Paper[]; seas: Paper[]; you: Paper[] }

/** the paragraphs of the account, in its own order, each with the part it belongs to */
export function howParas(c: HowCtx): [HowId, ReactNode][] {
  const { exag: EXAG, rangeKm: RANGE_KM, cite } = c, GLOBE = { climate: { papers: { pangaea: c.pangaea, land: c.land } } };
  return [
    ['land', <><p><b>Where the land was</b> comes from the plate model this atlas uses everywhere (Merdith et al. 2021). <b>How high it stood</b> comes
        from the elevation maps of Scotese &amp; Wright (2018), one every 5 million years. Mountains and sea floor are drawn {EXAG} times taller than
        they are, or they would not show at all. They are never drawn steeper than about 35°: raised that much, the front of a great range faced away
        from the sun as a black wall.</p><p>
        The plate model carries today’s ground on rigid blocks. Where a range has been squeezed shorter since, as Tibet has, its blocks part going
        back in time. The maps of the time have the range there. So a gap of up to about 600 km between high ground is filled from the heights on
        either side.</p></>],
    ['coasts', <><p><b>The coasts</b> are the same ones the classic view’s map draws, made by the same code. They are today’s coast carried on its plate, except
        where the maps of the time clearly disagree. Before 405 million years ago they are the maps’ own. They are inked as the map inks them, with a
        fine dark line.</p><p>
        The sea beside them has the map’s <b>waterlines</b>: a few fine lines following every coast out to sea, closer together near the shore.
        Waterlines are an old mapmakers’ way of drawing water, not soundings. They say where the coast is, not how deep the sea was.</p></>],
    ['reach', <><p><b>The sea at times.</b> The sea spread over the continents and drew back again many times. Some land the coast maps call dry was
        covered when the sea rose highest. That land has a watery wash and rows of little ripples, as old sea charts drew ground the tide covers and
        uncovers, and as this atlas’s classic map draws it. Those published coast maps ({cite(c.reach)}) push the shore out to every fossil of a sea creature of
        that age. They are drawn in squares of about 100 km, so the wash fades out over about that far at its edge, reaching a little past the
        squares themselves: where that sea ended is not known more closely than that.</p><p>
        Sometimes sea creatures’ own fossils show a sea that both maps leave dry: a sea urchin or sea lily, a lamp shell, an ammonite, a coral, a
        trilobite. These are the finds of the Paleobiology Database ({cite(c.pbdb)}). Round each square of about 100 km that holds such a dig lies a
        soft spot of the same ripples. It fades out at its edge, because a dig shows the sea was there, not how far it reached. Each map stands for
        5 million years. So the ripples say the sea reached this ground at some time in them, not that it was there at this moment.</p></>],
    ['ice', <><p>The Ice Age’s lower sea and ice sheets come from the same records as the map’s. The polar caps of other ages are the map’s approximate extents.{' '}
        <b>At the end of the Ordovician</b>, about 445 million years ago, a great ice sheet lay over North Africa ({cite(c.hirn)}). The stones the ice left
        lie across Gondwana, from the Sahara to Arabia and Brazil. So for that moment the ice on land reaches 40° from the equator, and the sea ice 44°.</p><p>
        <b>In the Silurian</b> the cold that began late in the Ordovician lasted on ({cite(c.sil)}). Ice came and went in what is now Brazil for the
        Silurian’s first ten million years, so the cap stays until about 431 million years ago.</p><p>
        <b>At the end of the Devonian</b>, about 362 to 358 million years ago, ice sheets grew in the south of Gondwana ({cite(c.devIce)}). The stones
        they left lie in Brazil and Niger, and in what was then sea floor in Bolivia. So the cap reaches them, with sea ice beyond.</p><p>
        <b>In the Carboniferous</b>, for twenty million years after that, the world was warm. Its rocks hold no stones left by ice near the pole, so
        there is no cap until the great ice age of Gondwana grows from about 334 million years ago.</p><p>
        <b>In the Permian</b> the cap follows the stones that ice left in the rocks of the time. They lie all over the south of Gondwana until about 290
        million years ago. After that, coal covers the ground the ice had left: the peat of Glossopteris forests. So the cap is gone by then. In eastern
        Australia glaciers still came and went until about 260 million years ago. That is too far from the pole for a cap to reach, so sea ice in the
        far south stands in for them until then ({cite(c.lpia)}).</p><p>
        Those records say where the ice lay, not how thick it was. So <b>the ice sheets’ height is painted</b>. Each is given the shape an ice sheet
        takes on its bed, rising with the square root of the distance from its edge (Nye 1951). That makes the North American ice about 4 km thick at
        its middle, close to what reconstructions find (Gowan et al. 2021).</p><p>
        Ice that thick flows over a valley or a lake’s basin without dipping into it. So its surface is drawn smooth over a few hundred kilometres,
        and only a range that stands higher rises through it. Where it lay on the sea floor, as across the Barents Sea, it rests on the floor wherever
        it was too thick to float. Nearer its edge, over deep water, it floats and is drawn flat. Today’s small ice caps, like Svalbard’s, lay buried
        under it.</p><p>
        Its edge is a line where the records put it. Between two of their maps, as one gives way to the next, it moves across in lobes. Its edges are a
        little bluer and greyer, where it melted each summer. The ice that is still there today keeps the maps’ own heights.</p></>],
    ['colours', <><p><b>The colours of the land</b> are a sketch. They are belts of forest, grassland and desert by latitude and distance from the sea,
        as on the atlas’s map, meeting in patches (painted: see below). They move with the world’s average warmth of the moment, the line under the
        period’s name. In the warm ages the forests spread towards the poles; in the cold ones tundra comes in around them.</p><p>
        <b>In the age of Pangaea</b>, about 270 to 190 million years ago, one land stretched almost from pole to pole, and its rains kept to its
        edges. A model of its climate finds it dry, all year or for part of it, everywhere but three places: its eastern coasts, its tropical western
        coast and beyond 40° of latitude ({cite(GLOBE.climate.papers.pangaea)}). The salt in its rocks agrees. So in that age the land far from the sea
        is drawn dry even near the equator, with forest along the coasts. Where the rocks of the time record their climate, the colours follow the
        rocks (see <b>Climate rocks</b>, below).</p><p>
        <b>The first land plants</b> were tiny and kept to wet ground. They are known from their spores from about 470 million years ago
        ({cite(c.firstPlants)}). From then they are drawn spreading over the wet coasts in patches for thirty million years, at a pace of our own.
        Before that the land is bare rock.</p><p>
        There are no forests before the oldest fossil forest, 385 million years ago. Until then the plants on land were small and kept near water. So
        the land is drawn with a low green where it was wet and low, and bare on the uplands and elsewhere. <b>The first forests grew on wet lowlands</b> too.
        Only the seed plants, at the very end of the Devonian, could leave the wet ground for drier uplands ({cite(c.seeds)}). So from 385 million years
        ago the forest is drawn climbing from the shore, a little higher each million years. It covers over half the land by 375 million years ago, and
        all it could cover by 359, the dry ground last. The order is the fossils’; the pace is ours, a sketch.</p><p>
        <b>Dry land with no plants</b>, in the dry belts and beside the salt of the time, is drawn as sand. So is dry ground the plants had not yet
        reached. Nearly all the salt on land lies on it.</p><p>
        <b>Trees stop with height.</b> They cannot grow where the growing season averages less than about 6–7 °C. Today that line is about 4,000 m up
        near the equator, and it falls to the sea at about 70° north and south. On a warmer Earth it is drawn higher, on a colder one lower: about
        160 m for each degree of the world’s average near the equator. It moves more towards the poles, because they warm and cool more than the average
        does; the globe takes two and a half times as much there. So in the warm ages, like the Jurassic, forests reach the poles at sea level, as
        fossil forests found near them show. Only high ground there is bare. In the cold ages the line comes down to the sea far from the poles. This
        is a rule of thumb, not a map ({cite(GLOBE.climate.papers.land)}). Above it the forest or grass gives way to alpine meadow, and higher still to
        bare rock.</p><p>
        For the last few thousand years the colours are today’s measured climates instead (Rubel et al. 2017), their borders softened. On the ground
        those borders are tens of kilometres wide, not lines.</p><p>
        Two moments have the evidence of their own time instead, as on the atlas’s map. From 11,500 to 5,500 years ago the Sahara and Arabia are green:
        grassland, savanna and wetlands, as pollen and old lake beds put them 6,000 years ago (Hoelzmann et al. 1998). How green is argued over: one
        review finds a paler, patchier green (Quade et al. 2018). And from 25,000 to 15,000 years ago the land has what grew at the peak of the last
        ice age. It comes from a world map its authors call preliminary and broad (Ray and Adams 2001): forest, steppe, the cold grassland the mammoths
        grazed, tundra and desert. In West Siberia that map has open water or ice where the ice records used here do not; there the land takes the
        plants around it.</p></>],
    ['today', <><p><b>Today the land has its own colours, as satellites saw it.</b> They come from NASA’s Blue Marble: Next Generation: pictures taken
        from space over a summer month of 2004, with the clouds taken out, about 7 km a point (NASA Earth Observatory, through the open basemap
        package). So its snow is one summer’s, and its fields and forests are this century’s.</p><p>
        The globe uses it only for the last two or three hundred years. Before that there were more forests and fewer fields than it shows, so the
        land’s colours come from its climate again. Where the picture and the globe’s coast differ by a few kilometres, the land keeps its climate’s
        colour.</p><p>
        The same picture shades <b>the shape of the ocean floor</b> into the sea, as ships’ soundings and satellites measured it: ridges, fracture
        zones, seamounts and trenches. It is used for the last 100,000 years; the floor has moved too little since to see at this size. A sea inside the
        land that the maps give no depth, like the Caspian, is a plain middle blue: nothing here says how deep it is.</p></>],
    ['land', <><p><b>The ridges and valleys</b> of the last two million years are today’s own. They come from the world shaded relief the atlas’s map uses
        (Natural Earth, through the open basemap package): 8,192 points round the world on a computer and 4,096 on a phone. They fade out further
        back, where the mountains were different. Over those years they take the place of most of the maps’ own one-degree slope. Drawn {EXAG} times
        taller, that slope laid a broad shadow along the foot of each great range.</p></>],
    ['painted', <><p><b>Everything smaller than the maps’ one degree (about 110 km) is painted, not a map.</b> The maps of the time give one height
        every degree. So the globe reads them smoothly and paints a grain of its own below that, finer the closer you come.</p><p>
        Its ridges and valleys are strongest where the maps put mountains or steep ground, and faint on their plains. The colours’ grain follows the
        sketch’s belts: forest in clumps, sand in drifts, bare rock on steep slopes. Where two belts meet, each point takes the nearer of the two. So
        forest reaches out into the scrub in clumps, and tongues of sand run into the forest; those shapes are painted too. The shallow sea floor has
        banks and channels.</p><p>
        Some coasts are drawn only by the maps of the time: before 405 million years ago, and where they clearly
        disagree with today’s coast. Their small bays, headlands and islets are painted too. They move the coast by some tens of kilometres at most,
        and less where the land rises gently from the sea. But today’s coasts, carried on their plates, are not touched.</p><p>
        The grain is worked out from the place itself, so it is the same at every visit, never chance. None of it is evidence: the heights, coasts and
        belts under it are.</p></>],
    ['waters', <><p><b>Rivers and lakes</b> are the same ones the classic view’s map draws. Today’s rivers (Natural Earth) are drawn back to 3 million years ago, when most of them
        already ran roughly where they run now. Not all: the Thames ran further north until the ice pushed it into its present valley about 450,000
        years ago (Gibbard 1977), and the globe does not show that. Each river rides the plate under it, like the land.</p><p>
        When the sea was low, the rivers run on across the dry sea floor. These are routes traced downhill over today’s sea floor, with the ice as a
        wall, not channels anyone has mapped. Today’s lakes appear after the last Ice Age, about 12,000 years ago. The great marshes and deltas (the
        Global Lakes and Wetlands Database, Lehner et al. 2025) and the salt flats are drawn only for recorded history, because many were different
        before.</p><p>
        The lakes of the past are traced from today’s heights, so their shores are approximate. They are Lake Mega-Chad in the Green Sahara (Armitage
        et al. 2015); Lakes Bonneville and Lahontan in the Ice Age American West (Oviatt 2015; Adams and Rhodes 2019); and the lake that filled the
        Chotts of Tunisia (Causse et al. 1989 and 2003). The biggest rivers are drawn more than 10 km wide so that they show; real rivers are far
        narrower.</p></>],
    ['empires', <><p><b>Empires and great cities</b> are the same ones the classic view’s map draws, for the last 5,000 years. Each empire or kingdom is a rough sketch of the land it
        held, shaded in its own colour. The biggest have a sketch at each of a few dates. The border jumps from one to the next, because nobody surveyed
        it and nothing here knows where it ran in between. Their sizes and dates follow the historians’ tables (Taagepera 1997; Turchin, Adams and Hall
        2006), and each card gives its own papers.</p><p>
        The great cities are the counts of the historians Tertius Chandler and George Modelski, 3700 BCE to 1975, as Reba, Reitsma and Seto (2016)
        mapped them, biggest first. Many counts are rough. The records hold far fewer cities in the Americas and Africa than in Europe and Asia, because
        fewer numbers were written down there.</p></>],
    ['beliefs', <><p><b>Beliefs, trade routes and great works</b> are the same ones the classic view’s map draws. Each belief is marked where it began. The oldest, the spirits
        and ancestors, began everywhere long before writing, so it has no place. Choose one and a dashed line runs to each place it had reached by the
        year shown; the years are roughly when it arrived. Every belief is described as its followers see it (“Christians hold that…”), never judged.</p><p>
        A trade route joins its main stops with straight hops; real caravans and ships wandered. A great work is a small square at its place. A wall or
        a road is drawn along its course through its main points, as historical atlases draw them. Some of these have no checked paper yet, and their
        cards say so.</p></>],
    ['then', <><p><b>The Earth, then</b> is the line under the period, and the card it opens. It says the moment in words: the shape of the land,
        how warm it was against today, the ice, and any great eruption or impact of the moment.</p><p>
        Nobody wrote these sentences one by one, and no AI did. Each is a fixed pattern filled in from numbers this atlas already holds, so the
        same moment always gives the same words. A part is left out when the atlas has nothing to fill it with: no temperature before 540
        million years ago, where the record stops, and no land before 1.8 billion years ago, where the oldest map of the continents begins.</p><p>
        The lands’ names are the ones lettered on the globe. The ice is said as the map draws it (“the map draws no ice caps”), because the polar
        caps here are the map’s approximate extents, not a record of every glacier. A cap is called great when it reaches at least 10° farther
        from its pole than today’s.</p><p>
        The warmth, the sea level and the ice have today’s beside them, as a yardstick. The share of the continents under the sea does not: today’s sea floor is measured and an older one is worked out, so the two maps do not count quite the same thing. <b>Already here, not yet and gone</b> come from the oldest known fossil of each kind of
        life, and the youngest of each that died out. A name opens its paper, and a date moves only with a new paper. The sentence above the
        curve is counted from the curve itself: how many of its million-year steps were colder than this moment.</p></>],
    ['climate', <><p><b>Earth’s average temperature</b> is known for every million years back to 540 million years ago ({cite(c.temp)}). It is
        worked out from the chemistry of fossil shells and from the rocks that only form in some climates. That record is too coarse to show
        the Ice Age’s swings, so for the last 2.6 million years the temperature is worked out from the sea level.</p><p>
        <b>The sea level</b> of the last 3.6 million years comes from the published records ({cite(c.sea)}).</p><p>
        <b>How much of the continents lay under the sea</b> comes from the same maps of land and sea as the globe ({cite(c.seas)}). The
        continents here include their drowned edges. Each number is the map of its own time’s; today’s map is of the measured sea floor, so its
        number is not set beside an older map’s.</p><p>
        Tap the line under the period for the figures, the curve and the papers.</p></>],
    ['you', <><p><b>Your ancestor, then</b> follows your own family line back through time. At every moment some animal was your ancestor, and
        this line says what kind it was.</p><p>
        The animal shown beside it is a stand-in: a close cousin from the fossil record, never the ancestor itself. The real ancestors have
        almost certainly never been found, and could not be told apart if they were. A stand-in may come from another time in the same
        stretch, so its row gives its own age, and its card offers the way to its own time.</p><p>
        For the oldest stretches there is no card to show, only the words. The line follows {cite(c.you)}.</p></>],
    ['plates', <><p><b>The plates</b> are the blocks of the plate model this atlas uses everywhere (Merdith et al. 2021), each in its own colour.
        <b> Their motion</b> is where the model takes each block over the next million years. <b>Fossil finds</b> are every find the Paleobiology Database
        dates to within 2.5 million years of the moment. Each is placed where its rock lay then. Tap any place to see what is known of it.</p></>],
    ['rocks', <><p><b>Climate rocks</b> are rocks that form in only one kind of climate. Coal forms where swampy forests grew, and salt and desert crusts
        where it was dry. Bauxite, laterite and kaolin clays form where it was hot and wet, and rubble is dropped by glaciers where there was ice.</p><p>
        Boucot, Chen and Scotese (2013) gathered them from thousands of sites. Each square of this layer is about 2° across. It is tied to its plate
        at the middle of its age and carried to where it lay.</p><p>
        They are evidence, and the colours of the land lean on them. Within about 400 km of one of the age, coal or the hot, wet clays make the land
        forest. Salt and desert crusts make it dry scrub, or desert where the belts were dry already. Rubble left by ice makes it tundra, unless coal
        lies nearer. Coal is the peat of a swamp: so in the coal-forest age, 360 to 300 million years ago, the low ground beside it is swamp, and in
        the cold it is forest, never tundra. Elsewhere the colours are a sketch by latitude. A tapped place lists the rocks within 600 km.</p></>],
    ['names', <><p><b>The names</b> are the ones the classic view’s map letters: the continents and oceans of each age, carried on their plates. <b>The places</b> are this
        atlas’s paintings, each a real place at its own moment. The great eruptions and impacts are places too, each with the papers that date it.</p></>],
    ['life', <><p><b>Life</b> is this atlas’s animal cards, the same as on its map. Each pin is a place where an animal alive at this moment was found.
        It is tied to its plate and carried to where that ground lay. The list puts the best known first: the most finds in the Paleobiology Database
        for the length of its life. Each card says how we know, what is still argued, and the papers.</p><p>
        A branch of the family shows every member on the cards against time. It is the atlas’s selection, not every animal that lived. The family
        trees are the classic view’s own, with the papers they follow listed under each. A branch’s time comes from the animals on it in this atlas, so the
        branch itself can be older than its oldest card.</p><p>
        <b>Where it is known from:</b> an open card shades, in gold, the places on its card and the dig sites the Paleobiology Database lists for its
        genus with rock of its time. Each is tied to its plate at its rock’s age and carried to this moment. About {RANGE_KM} km round each is
        shaded (this atlas’s choice), joined where digs lie close. It is where the animal has been found, not a map of where it lived. This atlas’s
        copy of the database keeps the first three kinds listed at each dig. So it misses some digs of an animal found with many others, and the
        card says how many.</p><p>
        The outlines are from PhyloPic, each credited on its card. Some are a relative’s, and the card says so.</p></>],
    ['beside', <><p><b>The drawing</b> puts the animal beside a child, both at the same scale. Until you give a height the child is a ten-year-old,
        about 140 cm tall.</p><p>
        Tap “use my height” and type yours in centimetres: the child becomes you, and the sentence is worked out again.
        <b> Your height stays on this device.</b> It is never sent anywhere. The atlas’s classic view reads the same number.</p><p>
        <b>The size is the card’s own.</b> Its “Size” line is read once, when the atlas is built, and one measure is kept: the animal’s length,
        its height, its height at the shoulder, its width or its wingspan, as the card says.</p><p>
        A number in brackets is left out. So is the size of a part, such as a skull, a tail or a tusk. Where the card gives a range, the
        drawing is at the largest and the sentence says “up to”. Where the card says “perhaps”, so does the sentence.</p><p>
        <b>The outline is laid to that size along the line of its body.</b> A long thin animal is measured along its own line, even when it is
        drawn on a slant or with its head up. A stocky one is measured by the longer side of its picture. A height at the shoulder is laid to
        the height of the outline’s back.</p><p>
        All this is worked out from the picture, so it is close, not exact. An animal drawn bent is longer than any straight line through
        it, so it comes out a little big. A relative’s outline has the relative’s shape, and the card says whose it is.</p><p>
        <b>What is not drawn.</b> A wingspan is a measured line: no free drawing shows the wings spread, and no outline is stretched to fit.
        One of the human family is a line of its height: no outline of theirs is used until it has been checked against the bones.</p><p>
        A coiled snake, or an animal seen from the front, cannot be laid to a length. It gets the line too, and its picture stays small
        beside its name. An animal under 30 cm is a small mark beside the child, and is drawn again, larger, and labelled so. A card with no
        length says so and draws nothing to scale.</p><p>
        <b>The sentence</b> is the animal’s size divided by your height, to the nearest half below three and the nearest whole after. Under
        12 cm it says the animal would sit in your hand, as the classic view does.</p></>],
    ['together', <><p><b>Found alongside</b> lists the atlas’s other animals that were dug up with this one. It is worked out two ways, and each
        row says which.</p><p>
        <b>“In 13 digs”</b> is found: the Paleobiology Database lists both animals at that many dig sites, in rock of an age both lived in. The
        number is “at least”. This atlas’s copy keeps the first three kinds listed at each dig, so it misses some. An animal that shares its
        scientific name with another card (the two mammoths, the hippos) is left out of this count: a dig that lists the name cannot say which
        card it was.</p><p>
        <b>“Same fossil site”</b> is worked out: the two cards name fossil sites within 50 km of each other, and their times overlap. A card
        that covers a whole group through more than 60 million years (the trilobites, the ammonites) is left out, since its sites can be of
        any age.</p><p>
        Neither says the two animals met. A dig can gather the bones of thousands of years, sometimes far more. What it shows is a shared place
        and a shared age of the Earth.</p><p>
        <b>What it ate, and what ate it</b> comes from the classic view’s food webs: one for each period, gathered from the place or places it
        names. Two animals are joined only if their cards’ times overlap. <b>Evidence found</b> means
        the meal left a trace: in a stomach, as bite marks, in droppings or in the chemistry of bones (for living animals, it is seen). The line
        says what the trace is. <b>Likely</b> means worked out from teeth, size and who lived beside it. A food web is never complete, and a
        few places cannot stand for every place of their time. Where no paper is tied to a food web yet, the web says so.</p><p>
        <b>Where a fossil site lay then</b> is the plate model’s answer (Merdith et al. 2021): each site is tied to its plate and carried back
        to the animal’s time. Where two of its sites were much closer together or farther apart than today, the card gives both distances.
        They are the model’s, rounded to the nearest hundred km (to the nearest fifty under a thousand).</p></>],
    ['place', <><p><b>Who lived here</b> gathers the atlas’s animals that were alive at this moment, by the dates on their cards, and places each
        where its nearest fossil site lay then. A site is tied to its plate and carried back, as its pin on the globe is, so the distances are
        the plate model’s (Merdith et al. 2021).</p><p>
        <b>How far it looks.</b> It starts within 500 km of the place. If that holds fewer than four animals it looks to 1,000 km, then 2,000,
        then 4,000, and the card says how far it went. Most ground keeps no fossils, so a place is often told by its nearest sites. The
        farther a site, the less sure it is that the same animals lived here: read a far site as the life of the wider region.
        <b>“Across the sea”</b> means the maps of the time (Scotese &amp; Wright 2018) have 300 km or more of water on the straight way there.</p><p>
        <b>The groups</b> come from the cards. A hunter is a card whose diet is meat or prey; a plant-eater, plants. <b>In and by the water</b>
        holds the animals whose card puts them in rivers, lakes, swamps or estuaries, or hunting at their edge. <b>In the air</b> holds the
        pterosaurs, and the animals whose card measures their wings. In each group the biggest comes first, by the size on its card.</p><p>
        <b>How they lived together</b> joins two of them where the food web of the time says one ate the other (evidence found, or likely), or
        where the same digs in the Paleobiology Database list both. Neither says the two met: a dig can gather the bones of thousands of years.</p><p>
        <b>The weather</b> is the world’s warmth then (Scotese et al. 2021) and what the climate rocks of the age within 600 km say (Boucot,
        Chen &amp; Scotese 2013). <b>The land</b> is what the globe draws the ground round the place as: the commonest kind in its sketch
        within about 150 km. The sketch is made from the climate of the time and those rocks. It is not a record of what grew there, and
        the card says so. <b>The fossils here</b> are the Paleobiology Database’s finds within about a degree, in rocks of this age.
        Where it lists none, the card says so: a gap in the rocks is not proof that nothing lived here.</p></>],
    ['town', <><p><b>Where was my town?</b> carries a place of today back on its plate, as the pin on the classic view’s map does. The plate model puts that ground
        somewhere every million years, measured against the deep Earth as the model sets it out. The distance the card gives adds up those steps, so
        it is the model’s.</p></>],
    ['light', <><p><b>Water, sand, forest, rock and ice</b> each take the light in their own way. Water mirrors the sun and the sky, sand has a soft
        sheen, and forest is dark.</p></>],
    ['light', <><p><b>The light</b> is set to show the shape of the land; it is not a time of day. It comes from just over your shoulder, so the whole
        face of the Earth you see is lit. The mountains are shaded from the upper left whichever way the globe is turned, as on a printed map. There
        are no clouds: nothing tells us where they were. The stars are a backdrop.</p>
        <p><b>North</b> starts at the top. Twist two fingers on the globe, and it turns like a dial. So does a drag round it from the space beside
        it (with a mouse: Shift, or the right button). The light stays where it is. The compass comes when north is turned or you have come closer.
        It shows where north is. A tap on it puts north back up, then brings the whole Earth back.</p></>],
    ['sure', <><p><b>How sure are we?</b> slides the globe from all of it to only what was found, as each painting in this atlas can be questioned.</p><p>
        First <b>what is painted</b> goes. That is everything smaller than the maps’ one degree, about 110 km: the bumps of the hills, the small bays
        and headlands, the patches where one kind of land meets another. The height of the Ice Age’s ice sheets goes too.</p><p>
        Then <b>what is worked out from clues</b> goes to pencil. Where the land lay comes from the plate model. It is built from the magnetism frozen
        into old rocks, the ages of the ocean floor, and coasts and mountain belts that match across the oceans (Merdith et al. 2021). How high the
        land stood, and where the sea covered it, come from the maps of the time, worked out from the rocks of each age (Scotese &amp; Wright 2018).
        Its colours are a sketch from the climate and its rocks. The polar caps are approximate, and the Ice Age’s ice sheets are drawn between the
        places where the ice left its marks.</p><p>
        <b>What was found</b> stays in colour: the fossil finds of the Paleobiology Database ({cite(c.found)}), the climate rocks (Boucot, Chen and
        Scotese 2013) and the places on the animals’ cards. Even these are drawn where the plate model puts their rocks. And they are only where
        people have looked. Far more digging has been done in Europe and North America than elsewhere. So an empty stretch of the globe often means
        nobody has searched it yet, not that nothing lived there.</p><p>
        Today almost all of it is measured, by satellites, surveys and soundings, so it stays in colour.</p></>],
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
        The mantle is coloured by how fast earthquake waves cross it, against the average for its depth. That comes from S40RTS ({cite(c.tomo)}),
        a model built from three kinds of record: Rayleigh waves, the travel times of waves through the Earth, and the ringing of the whole planet
        after great earthquakes. Its detail goes down to about 1,000 km across, so a small plume or a thin slab does not show.</p><p>
        Slower rock is usually warmer and faster rock colder, but not always. The two slow masses as big as continents at the mantle’s floor, under
        Africa and under the Pacific, may also be made of different rock ({cite(c.llsvp)}). The fast slabs that sink through the mantle are old
        ocean floor ({cite(c.slabs)}).</p><p>
        The colours are vik, one of Fabio Crameri’s maps. It was chosen because equal steps of speed look equal, and colour-blind readers see the
        same picture ({cite(c.colour)}). One scale serves the whole mantle, darkest at 1½% either way. Deep down most rock differs from the average
        by less than 1%. The top of the mantle differs by up to 5%, so it runs off the ends of the scale. The lines are every ½%, the whole per
        cents darker. Where they crowd closer than a few pixels the finer ones are left out.</p><p>
        The crust’s own layers (sediments, upper, middle and lower crust) and the depth of the plates at each place come from LITHO1.0
        ({cite(c.litho)}). The ruler along one edge counts true kilometres, wherever the stretch draws them.</p><p>
        Before 2 million years ago the mantle of the past cannot be measured this way. So the cut goes back to the average Earth and the sketched
        crust. The light and shade on the faces and the rock’s fine grain are painted, to read as a cut block of rock: they are not measured. Under
        “How sure are we?” the measured view goes to pencil with the rest, its lines kept in graphite. It is measured, but from the way waves
        travel, and nobody has seen this rock.</p></>],
    ['bar', <><p><b>The timeline bar is stretched.</b> At one scale, the first four billion years would fill almost all of it. The last few thousand
        years would be far thinner than a hair. So each great stretch of time has its own share of the bar: the time before the Cambrian, the
        Paleozoic, the Mesozoic, the Age of Mammals, the Ice Age and the last 11,700 years. Inside most of them the scale is even. The Age of
        Mammals and the Ice Age widen towards today, so the last 100,000 years can be found with a finger. The play button slows down in the same way. “True scale” shows the bar as time really is.</p><p>
        The coloured parts are the periods. Diamonds are paintings, ember dots eruptions, white dots impacts. Slide your finger up while you drag for
        finer steps. Let go near a painting, an eruption or an impact and the bar settles on it. “Earth’s history as one day” squeezes all 4,567
        million years into 24 hours.</p><p>
        <b>The names under the bar zoom it.</b> Tap “Mesozoic” and the bar is the Mesozoic, its names now its periods. Tap “Jurassic” and it is the
        Jurassic, its names its epochs. “‹” goes back up. The names and dates are the International Commission on Stratigraphy’s chart ({cite(c.time)}),
        as the classic timeline has them. The zooming dial is one tap away.</p></>],
  ];
}

/** the words a “?” sits beside, so the part it opens can say what it explains (a part hides the card its “?” was on; a blind judge on a phone,
 *  17 Dec 2026, could no longer see the line he had asked about): the line the “?” is on — a card's row with its label, a heading, a legend's
 *  line, a figure, a layer's switch — read without its “?”s and its other buttons, at most about 140 letters */
export function saidBy(b: Element): string {
  const host = b.closest('dt, dd, li, p, h2, h3, .th-fig, .g3-layer, .bs-you, .g3-sure-head');
  if (!host || /^H\d$/.test(host.tagName)) return '';   // (a heading names its whole card, and the part's own title already says that)
  // (read in the page's order, without the “?”s, the other buttons and the small print of a source; with `to`, only the words between the “?”
  //  before it and this one: a line that holds several, “its colours … · the coast · anything under about 110 km is painted”, gives each its own)
  const read = (root: Element, to?: Element): string => { let s = '', done = false;
    const walk = (e: Node, top: boolean) => { if (done) return; if (e === to) { done = true; return; }
      if (e.nodeType === 3) { s += e.textContent || ''; return; } if (e.nodeType !== 1) return; const el = e as Element;
      if (el.matches('.g3-q')) { if (to) s = ''; return; }
      if (!top && el.matches('.x, svg, small, [aria-hidden=true], button:not(.th-v), input')) return;
      s += ' '; for (const c of el.childNodes) walk(c, false); s += ' '; };
    walk(root, true); return s; };
  const q = (sel: string) => { const e = host.querySelector(sel); return e ? read(e) : ''; };
  let s = host.matches('.g3-layer') ? q('b') + ': ' + q('small')
    : host.matches('.th-fig') ? q('.th-lab') + ': ' + q('b').trim() + (/^[a-z]/.test(q('.th-line').trim()) ? ' ' : '. ') + q('.th-line')   // (“21% of the continents…” is one sentence)
    : host.tagName === 'DT' && host.nextElementSibling?.tagName === 'DD' ? read(host) + ': ' + read(host.nextElementSibling)
    : host.tagName === 'DD' && host.previousElementSibling?.tagName === 'DT' ? read(host.previousElementSibling) + ': ' + read(host, host.querySelectorAll('.g3-q').length > 1 ? b : undefined)
    : read(host, host.querySelectorAll('.g3-q').length > 1 ? b : undefined);
  s = s.replace(/\s+/g, ' ').replace(/ ([,.;:!?)’”])/g, '$1').replace(/([(“‘]) /g, '$1').replace(/: [\s·,;—–-]+/, ': ').replace(/\.\.$/, '.').trim();
  if (s.length > 140) s = s.slice(0, 140).replace(/\s+\S*$/, '') + '…';
  s = s.replace(/^[\s·,;:—–-]+/, '').replace(/[\s,;:·—–-]+(…?)$/, '$1');
  return s.length >= 3 ? s : '';
}

/** a small “?” beside a thing, opening the part of the account that explains it (and handing over the line it sits on, saidBy) */
export function Q({ id, onOpen, label }: { id: HowId; onOpen: (id: HowId, said?: string) => void; label?: string }) {
  return <button type="button" className="g3-q" onClick={e => { e.stopPropagation(); onOpen(id, saidBy(e.currentTarget)); }} aria-label={'How is this made? ' + (label || HOW_TITLE[id])} title={'How is this made? ' + (label || HOW_TITLE[id])}>?</button>;
}
