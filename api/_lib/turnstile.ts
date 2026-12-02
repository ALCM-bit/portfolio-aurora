import { TIMEOUT_MS, UpstreamError } from './upstream-error';

const SITEVERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

export interface TurnstileResult {
  success: boolean;
  hostname?: string;
}

/** Confere o token no siteverify do Cloudflare. Rede, timeout ou resposta inesperada → UpstreamError. */
export async function verifyTurnstile(
  input: { token: string; ip?: string; secret: string },
  fetchFn: typeof fetch = fetch,
): Promise<TurnstileResult> {
  const body = new URLSearchParams({ secret: input.secret, response: input.token });
  if (input.ip) body.set('remoteip', input.ip);
  try {
    const response = await fetchFn(SITEVERIFY, {
      method: 'POST',
      body,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`siteverify respondeu ${response.status}`);
    const data = (await response.json()) as { success?: unknown; hostname?: unknown };
    return {
      success: data.success === true,
      hostname: typeof data.hostname === 'string' ? data.hostname : undefined,
    };
  } catch (error) {
    throw new UpstreamError('turnstile', error);
  }
}
