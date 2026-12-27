import type { Connect } from 'vite';

export function createSetupMiddleware(
  projectRootOrGetter: string | (() => string),
  options?: { electronMode?: boolean }
): Connect.NextHandleFunction;
