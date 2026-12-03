import { ipAddress } from '@vercel/functions';
import { readEnv } from './_lib/env';
import { createContactHandler } from './_lib/handler';
import { logContact } from './_lib/log';
import { createLimiter, upstashBackend, type Limiter } from './_lib/rate-limit';
import { sendContactEmail } from './_lib/send-email';
import { verifyTurnstile } from './_lib/turnstile';

/** POST /api/contact (SPEC §6). A lógica fica em _lib/handler.ts; aqui só se ligam os serviços reais. */
const env = readEnv();
let limiter: Limiter | undefined;

export default {
  fetch: createContactHandler({
    env,
    clientIp: (request) => ipAddress(request),
    verifyTurnstile: (input) => verifyTurnstile(input),
    limiter: () =>
      (limiter ??= createLimiter(
        { prefix: `contact:${env.deployment}` },
        upstashBackend({
          url: env.upstashUrl!,
          token: env.upstashToken!,
          prefix: `contact:${env.deployment}`,
        }),
      )),
    sendEmail: (input, cfg) => sendContactEmail(input, cfg),
    log: logContact,
  }),
};
