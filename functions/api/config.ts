/** GET /api/config: the few settings a visitor's browser needs. Never includes limits or secrets. */
import { publicConfig } from '../../src/shared/control';
import type { PagesContext } from '../../src/server/control/db';
import { getSettings } from '../../src/server/control/settings';
import { jsonResponse } from '../../src/server/http';

export const onRequestGet = async ({ env }: PagesContext): Promise<Response> =>
  jsonResponse(publicConfig(await getSettings(env)), 200, 'public, max-age=60');
