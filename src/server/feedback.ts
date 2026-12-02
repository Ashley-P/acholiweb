import type { FastifyInstance } from 'fastify';
import { keys, object, text } from './validation';

export const feedbackPath = '/api/feedback';

export type FeedbackEmail = { from: string; to: string; subject: string; message: string };
export type FeedbackSettings = {
  to: string;
  origin?: string;
  send: (email: FeedbackEmail) => Promise<void>;
};

export function registerFeedback(app: FastifyInstance, settings?: FeedbackSettings) {
  const attemptsByIp = new Map<string, number>();
  let attempts = 0;
  let resetAt = 0;

  app.post(feedbackPath, async (request, reply) => {
    if (!settings) return reply.code(503).send({ error: 'Feedback is currently unavailable.' });
    const body = object(request.body);
    keys(body, ['message']);
    const message = text(body.message, 'Feedback', 3000, true);

    const now = Date.now();
    if (now >= resetAt) {
      resetAt = now + 60_000;
      attempts = 0;
      attemptsByIp.clear();
    }

    const clientAttempts = attemptsByIp.get(request.ip) ?? 0;
    if (attempts >= 20 || clientAttempts >= 3) {
      return reply.header('Retry-After', Math.ceil((resetAt - now) / 1000))
        .code(429).send({ error: 'Too many feedback submissions. Please try again in a minute.' });
    }
    attempts++;
    attemptsByIp.set(request.ip, clientAttempts + 1);

    try {
      await settings.send({
        from: 'feedback@goacholi256.com',
        to: settings.to,
        subject: 'GoAcholi256 demo feedback',
        message,
      });
    } catch {
      return reply.code(503).send({ error: 'Feedback could not be sent. Please try again.' });
    }
    return reply.code(202).send({ ok: true });
  });
}
