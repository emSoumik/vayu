/** PUT /api/admin/settings: a partial body, merged over the current settings through the shared parser, so no number leaves its limits. */
import { parseSettings } from '../../../src/shared/control';
import {
  buildState,
  describeChanges,
  writeLog,
} from '../../../src/server/control/adminState';
import type { PagesContext } from '../../../src/server/control/db';
import {
  readSettingsRow,
  saveSettings,
} from '../../../src/server/control/settings';
import { jsonResponse, readJsonBody } from '../../../src/server/http';

export const onRequestPut = async ({
  request,
  env,
}: PagesContext): Promise<Response> => {
  let body: unknown;
  try {
    body = await readJsonBody(request, 4 * 1024);
  } catch {
    return jsonResponse({ error: 'The settings were not valid JSON.' }, 400);
  }
  try {
    const { settings: before } = await readSettingsRow(env.DB!);
    const after = parseSettings(body, before);
    await saveSettings(env, after);
    await writeLog(env.DB!, describeChanges(before, after)).catch(() => {});
    return jsonResponse(await buildState(env));
  } catch {
    return jsonResponse({ error: 'The database did not answer.' }, 503);
  }
};
