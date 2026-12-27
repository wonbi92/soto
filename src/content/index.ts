import type { Content } from '../core';
import { CHARMS } from './charms';
import { PIECES } from './pieces';
import { SPIRITS } from './spirits';

export { CHARMS, PIECES, SPIRITS };
export { NIGHTS } from './nights';

/** All definitions in one object, ready to pass to `createGame` and `replay`. */
export const CONTENT: Content = { pieces: PIECES, spirits: SPIRITS, charms: CHARMS };
