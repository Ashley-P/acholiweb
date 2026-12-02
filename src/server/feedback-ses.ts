import { SESClient, SendEmailCommand } from '@aws-sdk/client-ses';
import type { FeedbackSettings } from './feedback';

export function createSesFeedback(env: NodeJS.ProcessEnv = process.env): FeedbackSettings | undefined {
  const to = env.DEMO_FEEDBACK_TO?.trim();
  if (!to) return undefined;

  const region = env.AWS_REGION?.trim();
  const origin = env.DEMO_FEEDBACK_ORIGIN?.trim();
  if (!/^[a-z0-9._+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(to) || !region || !origin) {
    throw new Error('Feedback requires a recipient address, AWS_REGION and DEMO_FEEDBACK_ORIGIN.');
  }
  const site = new URL(origin);
  if (site.protocol !== 'https:' || site.origin !== origin) {
    throw new Error('DEMO_FEEDBACK_ORIGIN must be an HTTPS origin without a path.');
  }

  const client = new SESClient({ region, maxAttempts: 1 });
  return {
    to,
    origin,
    async send({ from, to, subject, message }) {
      await client.send(new SendEmailCommand({
        Source: from,
        Destination: { ToAddresses: [to] },
        Message: {
          Subject: { Data: subject, Charset: 'UTF-8' },
          Body: { Text: { Data: message, Charset: 'UTF-8' } },
        },
      }), { abortSignal: AbortSignal.timeout(10_000) });
    },
  };
}
