/** Any /api path that does not exist. The middleware gives the hidden admin routes this same answer. */
import { notFound } from '../../src/server/http';

export const onRequest = (): Response => notFound();
