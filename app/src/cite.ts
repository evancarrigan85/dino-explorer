// a paper's authors as a citation names them: one name; two joined by “&” (Kutzbach & Gallimore); three or more, the first and “et al.”
// (a = the first author, n = how many, b = the second, given when there are two)
const family = (s: string) => s.split(',')[0].trim();
export const authors = (a: string, n: number, b?: string) => family(a) + (n === 2 && b ? ' & ' + family(b) : n > 1 ? ' et al.' : '');
export const authorList = (au: string[]) => authors(au[0] || '', au.length, au[1]);
