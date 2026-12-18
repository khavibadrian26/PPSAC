import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApp } from '../server.ts';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  const app = await createApp();
  return app(req as never, res as never);
}
