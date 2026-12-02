import { createApp } from './app';
import { createSesFeedback } from './feedback-ses';
import { APP_VERSION } from '../shared/contracts';
const app = createApp({ publicDemo: process.env.ACHOLIWEB_MODE !== 'operator', feedback: createSesFeedback() });
try {
  await app.listen({ host: process.env.HOST ?? '127.0.0.1', port: Number(process.env.PORT ?? 3001) });
  console.log(`AcholiWeb ${APP_VERSION} running at ${app.listeningOrigin}`);
} catch (error) { console.error(error); await app.close(); process.exitCode = 1; }
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, async () => { await app.close(); process.exit(0); });
