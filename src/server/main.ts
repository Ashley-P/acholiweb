import { createApp } from './app';
const app = createApp();
try {
  await app.listen({ host: process.env.HOST ?? '127.0.0.1', port: Number(process.env.PORT ?? 3001) });
  console.log(`AcholiWeb 0.1.0 running at ${app.listeningOrigin}`);
} catch (error) { console.error(error); await app.close(); process.exitCode = 1; }
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, async () => { await app.close(); process.exit(0); });
