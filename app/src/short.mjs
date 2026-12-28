// The short list comes with every page (atlas.ts), and most of it is animals: so they are written small, as one string for each place and family, and unpacked here. scripts/export-content.mjs packs them, and stops if what comes out is not what went in.
const slug = n => n.toLowerCase().replace(/ /g, '-'), named = i => i[0].toUpperCase() + i.slice(1).replace(/-/g, ' ');
/** “Alanqa,Spinosaurus:*!”: `*` a body that has its name, `+` the same with c- before it; `!` one of the first sheets */
export const castOut = s => s ? s.split(',').map(q => { const own = q.endsWith('!'), [name, b] = (own ? q.slice(0, -1) : q).split(':'); return { name, ...(b ? { body: b === '*' ? slug(name) : b === '+' ? 'c-' + slug(name) : b } : {}), ...(own ? { own } : {}) }; }) : [];
export const castIn = L => L.map(c => c.name + (c.body ? ':' + (c.body === slug(c.name) ? '*' : c.body === 'c-' + slug(c.name) ? '+' : c.body) : '') + (c.own ? '!' : '')).join();
/** “tarbosaurus::71:68”: its id, its name where that is not the id in letters, when it lived, and its land if it has one of its own */
export const kinOut = s => s.split(',').map(q => { const [id, name, a, b, land] = q.split(':'); return { id, name: name || named(id), t: [+a, +b], ...(land ? { land } : {}) }; });
export const kinIn = L => L.map(m => [m.id, m.name === named(m.id) ? '' : m.name, ...m.t, ...(m.land ? [m.land] : [])].join(':')).join();
