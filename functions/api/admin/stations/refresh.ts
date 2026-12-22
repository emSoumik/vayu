/** POST /api/admin/stations/refresh: fetch the station readings now instead of waiting for the next visitor. */
import { writeLog } from '../../../../src/server/control/adminState';
import type { PagesContext } from '../../../../src/server/control/db';
import { jsonResponse } from '../../../../src/server/http';
import { refreshStations } from '../../../../src/server/stations';

/** Whatever the refresh reports, with the key taken out in case it slipped in. */
const redact = (text: string, secret: string | undefined): string =>
  secret ? text.split(secret).join('[key]') : text;

export const onRequestPost = async ({
  env,
}: PagesContext): Promise<Response> => {
  const result = await refreshStations(env);
  await writeLog(env.DB!, [
    result.ok
      ? 'Station readings refreshed by hand'
      : 'Station refresh by hand failed',
  ]).catch(() => {});
  return jsonResponse({
    ok: result.ok,
    ...(result.error
      ? { error: redact(result.error, env.DATA_GOV_IN_API_KEY) }
      : {}),
  });
};
