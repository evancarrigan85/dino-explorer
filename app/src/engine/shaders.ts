// Shaders, asked for early and looked at late (docs/SMOOTH.md, rule 5). To ask how one came out while the graphics chip is still at work on it makes the whole page stand and wait, for seconds on a phone. So all of them are
// begun at once, and each frame asks only whether they are done, which costs nothing. No names are looked up, and no questions put, before the answer is yes.
import { packsFor } from '../textures/packs';
export interface Prog { p: WebGLProgram; /** is it done? (`now`: wait for it, for whoever must have the picture at this moment) */ ready(now?: boolean): boolean; /** where a number of its own goes */ u(name: string): WebGLUniformLocation | null }
/** how many programs have been taken up for the very first time. The first picture any of them paints is dear, whatever its size: only then is the program made ready for the chip, all of it. Whoever paints a page looks at
 *  this number before and after, and keeps such a picture to itself until the chip has done it (engine/stage.ts, `draw`) */
export const DEBUTS = { n: 0 };
const PAR = new WeakMap<WebGL2RenderingContext, { COMPLETION_STATUS_KHR: number } | null>();
export function program(gl: WebGL2RenderingContext, v: string, f: string, first?: (p: WebGLProgram) => void): Prog {
  if (!PAR.has(gl)) PAR.set(gl, gl.getExtension('KHR_parallel_shader_compile') as { COMPLETION_STATUS_KHR: number } | null); const par = PAR.get(gl)!, p = gl.createProgram()!, S = ([[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const).map(([t, s]) => { const q = gl.createShader(t)!; gl.shaderSource(q, s); gl.compileShader(q); gl.attachShader(p, q); return q; }); gl.linkProgram(p); let done = false, asked = 0, old = false; const U = new Map<string, WebGLUniformLocation | null>();
  return { get p() { if (done && !old) { old = true; DEBUTS.n++; } return p; }, u: n => { let l = U.get(n); if (l === undefined) U.set(n, l = gl.getUniformLocation(p, n)); return l; },
    ready: now => { if (gl.isContextLost()) return false; if (done) return true; if (!now && (par ? !gl.getProgramParameter(p, par.COMPLETION_STATUS_KHR) : ++asked < 12)) return false;   /* (where it cannot be asked for nothing, it is given a few frames) */
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { if (gl.isContextLost()) return false; throw Error(S.map(q => gl.getShaderInfoLog(q)).join('') + (gl.getProgramInfoLog(p) || 'link')); } for (const q of S) gl.deleteShader(q); packsFor(gl, p); first?.(p); return done = true; } }; }
