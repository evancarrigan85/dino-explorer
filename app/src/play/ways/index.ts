import type { Who } from '../../creatures/party';
import { big } from './big'; import { declan } from './declan'; import { little } from './little'; import { middle } from './middle'; import { stuart } from './stuart';
import { ALL, type Rule } from './way';
/** each one's nature: what everybody does, and then its own */
export const WAYS: Record<Who, Rule[]> = { big: [...ALL, ...big], middle: [...ALL, ...middle], little: [...ALL, ...little], stuart: [...ALL, ...stuart], declan: [...ALL, ...declan] };
export type { Deed, Rule, Sees } from './way';
