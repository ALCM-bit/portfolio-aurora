import { InjectionToken } from '@angular/core';
import type {
  ContactField,
  ContactFieldError,
  ContactFields,
} from '../../../shared/contact.schema';

/** O que o formulário mostra depois de um envio (SPEC §6, estados do front). */
export type SendResult =
  | { kind: 'sent' }
  | { kind: 'invalid'; errors: Partial<Record<ContactField, ContactFieldError>> }
  | { kind: 'rate_limited' }
  | { kind: 'failed' };

export type ContactBody = Required<ContactFields> & { website: string; turnstileToken: string };

/** Tempo máximo de espera pela função (ela tem até 4 chamadas externas de 5 s). */
const REQUEST_TIMEOUT_MS = 25_000;

const FIELDS: readonly ContactField[] = ['name', 'email', 'company', 'message'];
const ERRORS: readonly ContactFieldError[] = ['required', 'too_short', 'too_long', 'invalid'];

/**
 * POST /api/contact. Qualquer resposta fora do contrato (504 em HTML, rede, timeout, 403, 502)
 * vira `failed`, e o formulário mantém o texto digitado.
 */
export async function sendContact(
  body: ContactBody,
  fetchFn: typeof fetch = fetch,
): Promise<SendResult> {
  try {
    const response = await fetchFn('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    const data = (await response.json()) as { ok?: unknown; errors?: unknown };
    if (response.status === 202 && data.ok === true) return { kind: 'sent' };
    if (response.status === 429) return { kind: 'rate_limited' };
    if (response.status === 400) {
      const errors = formErrors(data.errors);
      if (errors) return { kind: 'invalid', errors };
    }
  } catch {
    // rede, timeout ou corpo que não é JSON: cai no failed abaixo
  }
  return { kind: 'failed' };
}

/** Só os erros que a pessoa consegue corrigir; nenhum → undefined. */
function formErrors(raw: unknown): Partial<Record<ContactField, ContactFieldError>> | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const errors: Partial<Record<ContactField, ContactFieldError>> = {};
  for (const field of FIELDS) {
    const key = (raw as Record<string, unknown>)[field];
    if (key === undefined) continue;
    if (!ERRORS.includes(key as ContactFieldError)) return undefined;
    errors[field] = key as ContactFieldError;
  }
  return Object.keys(errors).length ? errors : undefined;
}

/** O envio que o formulário usa; os testes trocam por um falso. */
export const CONTACT_SEND = new InjectionToken<(body: ContactBody) => Promise<SendResult>>(
  'CONTACT_SEND',
  { providedIn: 'root', factory: () => (body: ContactBody) => sendContact(body) },
);
