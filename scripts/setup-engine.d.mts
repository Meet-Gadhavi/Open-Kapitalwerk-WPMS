import type { Connect } from 'vite';

export function createSetupMiddleware(projectRoot: string): Connect.NextHandleFunction;
