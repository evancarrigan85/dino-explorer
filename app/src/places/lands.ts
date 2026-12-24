// The lands that belong to one place (app/src/places/<id>/land.ts), added to the families' own (land/world.ts). The worker that lays the ground reads this too, so nothing here may touch the page.
import { COUNTRIES } from '../land/world';
import { land as hellcreek } from './hellcreek/land';
Object.assign(COUNTRIES, { 'p-hellcreek': hellcreek });
import { land as tendaguru } from './tendaguru/land';
Object.assign(COUNTRIES, { 'p-tendaguru': tendaguru });
