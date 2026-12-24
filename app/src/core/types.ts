// The agreement between the parts of the core (docs/CORE.md). One canvas, one graphics context, one depth buffer; whoever draws something into a scene is a Layer, and is handed one Frame, the same for everybody.
// Change nothing here without telling whoever builds the other half: the land and the bodies are made by different hands and meet only in this file, in glsl.ts and in kit.ts.
import type { Prog } from '../engine/shaders';
import type { Cast, Lay, Pose, Scene } from '../diorama/scene';

// THE BOARD. Every place in the core is on one board, in metres: X to the right along the page, Y down the page along the ground (what is nearer to us has the larger Y), Z up from the water when no flood is on.
// A scene that is turned (`turn_deg`) is turned once, when it is baked or put on the board; nothing is turned in a shader. camera.ts goes from the scene's own plan to the board and back.
export type P3 = [x: number, y: number, z: number];

/** where we look from. The picture is a plan with heights going up the page: a point of the board is seen at (X, Y − UP·Z), and of two points seen at one place the one with the larger Y is the nearer */
export interface Eye {
  /** the page in its own points, and the canvas in pixels */ w: number; h: number; W: number; H: number;
  /** points of the page to a metre; pixels of the canvas to a metre */ ppm: number; px: number;
  /** what lies in the middle of the page, at height 0 */ x: number; y: number;
  /** the edges of the page, in metres as things are seen (X, Y − UP·Z): left, top, right, bottom */ box: [number, number, number, number];
  /** the furthest row that counts, and how many metres of rows there are to the nearest one */ deep: [number, number];
  /** has it moved since the last frame? */ moved: boolean }

/** the light and the weather of the moment (hour.ts): all of it from the scene's own acts and the clock. Colours are light, not paint: how much of each colour falls on a thing */
export interface Hour { /** toward the sun, one metre long */ sun: P3; /** how far a shadow is thrown for each metre of height, along the board */ cast: [number, number]; sunC: P3; skyC: P3; airC: P3;
  /** how much of the air lies over what is far */ air: number; wind: number; cloud: number; rain: number; mist: number; dust: number; snow: number; /** the water's height now, in metres */ level: number }

/** what the governor allows (governor.ts): how many pixels to a point, and how much that is not needed. 2: everything; 1: no second coat of fur, no far small plants; 0: only what must be there. An animal is never left out */
export interface Quality { scale: number; extras: 0 | 1 | 2; fps: 60 | 30 }

/** one animal of the scene: its place in the whole list, which of its kind it is, and its page in the cast */
export interface Who { i: number; k: number; c: Cast; /** which kind: its place in the scene’s cast. All of a kind have one body, each its own length (`c.len_m`) */ kind: number }
/** an animal in the picture, or near enough for its shadow to be. The same object from frame to frame: read it, do not keep it */
export interface Near { who: Who;
  /** where it stands, and how high the ground is there (one in the air: `p.alt` metres above that) */ X: number; Y: number; Z: number;
  /** which way it faces along the board: 0 to the right, a quarter turn down the page */ h: number;
  /** what it is doing, read between two steps */ p: Pose; /** metres of water it stands in */ wade: number;
  /** its length on the canvas in pixels */ px: number;
  /** how it stood `u` seconds into the scene, for a mover that has to walk its last moments again. Null: not remembered */ was(u: number): Pose | null; /** where that was on the board */ put(p: Pose): [number, number]; }

/** who is where, at any moment (crowd.ts). What the animals decide is worked out ten times a second, beside the page and a little ahead of it; a frame is read between two steps */
export interface Crowd { readonly who: Who[]; /** keep ahead of this moment */ want(t: number, rate: number): void; /** is it known? */ has(t: number): boolean;
  pose(i: number, t: number): Pose; ground(i: number, t: number): number; wade(i: number, t: number): number; was(i: number, u: number): Pose | null; close(): void }

/** what does not change about a scene while it is open */
export interface Facts { scene: Scene; L: Lay; /** radians north is turned from straight up the page */ rot: number; /** from the scene's plan to the board, and back */ on(x: number, y: number): [number, number]; off(X: number, Y: number): [number, number];
  /** the part of the board a reader can come to: left, top, right, bottom */ reach: [number, number, number, number]; /** how far a shadow is thrown for each metre of height */ cast: [number, number] }

/** one moment. Made once, handed to every layer, and the same object every time */
export interface Frame { /** the scene's clock in seconds */ t: number; /** seconds since the last frame, at most a tenth; 0 when the clock jumped */ dt: number;
  /** asked for at this very moment (a still picture, a check, a door): everything whole and at its finest, and nothing left over from the frame before */ exact: boolean;
  eye: Eye; hour: Hour; q: Quality; /** nearest first */ near: Near[]; n: number }

/** something that draws. The show (show.ts) calls these in a fixed order and leaves the chip as it says here; whoever changes a setting puts it back */
export interface Layer { name: string;
  /** bring the files and make the programs, everything the first picture needs. Nothing of it may take the page more than 8 ms at a time (`kit.soon`, `breathe`, workers) */
  open(k: Kit, a: Facts): Promise<void>;
  /** is everything there that this picture shows? Asked only for a picture that stays (`exact`), before `step`: it is not made until every layer says yes, and `more` is called when something has come */
  whole?(f: Frame, more: () => void): boolean;
  /** before anything is drawn: work out what will be, and send it over once. No drawing here */
  step?(f: Frame): void;
  /** into the sun's map: only what moves (the shade of what stands still is baked) */
  dark?(f: Frame): void;
  /** what is solid. Depth is read and written, nothing is blended. The layer that covers most is drawn last */
  solid?(f: Frame): void;
  /** what is cut out (leaves, fringes of hair): as solid, with `discard`, after everything solid */
  cut?(f: Frame): void;
  /** what one sees through (the sheen of water, rain, blown sand): depth is read and not written, blended as colour already multiplied by its share */
  clear?(f: Frame): void;
  /** let go of all of it */
  close(): void }

/** what a picture cost, counted at the chip itself and so the same on every machine (kit.ts). `made`: bytes held there; `reads`: pixels fetched back, which must stay 0 while anything moves */
export interface Cost { draws: number; tris: number; /** how many times a target was begun */ passes: number; /** pixels of all those targets */ pixels: number; /** bytes sent over */ sent: number; /** pictures sent over from a canvas */ copies: number; reads: number; /** programs made */ programs: number }

/** the graphics chip, shared by every layer (kit.ts) */
export interface Kit { readonly gl: WebGL2RenderingContext; readonly now: Cost;
  /** a small program. The head (glsl.ts: the frame, `onPage`, `painted`, `airy` …) is put before both parts. Ask for it in `open`; it is ready before the first frame */
  program(name: string, vertex: string, fragment: string): Prog;
  /** a picture file, unpacked beside the page and sent over in its turn, with its smaller copies */
  picture(url: string, o?: { repeat?: boolean; mips?: boolean; aniso?: number }): Promise<WebGLTexture>;
  /** a file of numbers (pack.ts) */
  file(url: string): Promise<import('./pack').Pack>;
  /** a piece of work for the chip that can wait its turn, under 8 ms */
  soon<T>(f: () => T): Promise<T>;
  /** the map of the whole land that everyone may ask (glsl.ts `tPlan`): given by the land, once. left, top, wide, high on the board */
  plan(tex: WebGLTexture, at: [number, number, number, number]): void;
  /** so many bytes more (or less) are held on the chip */
  hold(bytes: number): void }
