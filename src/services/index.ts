import { DATA_MODE } from '../shared/constants';
import type { DataAdapter } from './types';
import { StaticAdapter } from './staticAdapter';
import { ServerAdapter } from './serverAdapter';

/**
 * Single switch point for the whole frontend. Pages never import a concrete
 * adapter; they use this shared interface.
 */
export const dataAdapter: DataAdapter = DATA_MODE === 'server' ? new ServerAdapter() : new StaticAdapter();

export { DATA_MODE };
export type { DataAdapter };
