// Works out the ground of a land away from the page (land/world.ts).
import { groundOf } from './world';
import '../places/lands';
self.onmessage = (e: MessageEvent<string>) => { const { h, pic } = groundOf(e.data); (self as unknown as Worker).postMessage({ h, pic }, [h.buffer, pic.buffer]); };
