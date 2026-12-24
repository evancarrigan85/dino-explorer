// Every kind added since 24 Dec 2026, a file for each part of the family tree, so that several people can add at once.
import type { Sheet } from '../draw';
import { ICE } from './ice';
import { DAWN } from './dawn';
import { EARLY } from './early';
import { TRIASSIC } from './triassic';
import { JURA } from './jura';
import { CRETA } from './creta';
import { SEAS } from './seas';
import { AIR } from './air';
import { DOGS } from './dogs';
export const KIN: Sheet[] = [...ICE, ...DAWN, ...EARLY, ...TRIASSIC, ...JURA, ...CRETA, ...SEAS, ...AIR, ...DOGS];
