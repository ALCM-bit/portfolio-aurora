import { z } from 'zod';

/**
 * Schema único do formulário de contato (SPEC §6): o front valida os campos com `contactFieldsSchema`
 * (Signal Forms) e a função api/contact valida o corpo inteiro com `contactRequestSchema`.
 * Cada regra devolve como mensagem uma chave de `ContactFieldError`, que o front traduz pelo conteúdo.
 * Os máximos contam `string.length` (unidades UTF-16), como o contador e o `maxlength` do front.
 */

export const CONTACT_LIMITS = {
  name: { min: 2, max: 80 },
  email: { max: 254 },
  company: { max: 80 },
  message: { min: 10, max: 2000 },
  website: { max: 200 },
  turnstileToken: { max: 2048 },
} as const;

export type ContactFieldError = 'required' | 'too_short' | 'too_long' | 'invalid';

/** Nome e empresa vão no assunto do e-mail: nenhuma quebra de linha nem caractere de controle. */
const SINGLE_LINE_CONTROL = /[\p{Cc}\u2028\u2029]/u;
/** Na mensagem, \t, \n e \r são permitidos; os outros controles, não. */
// eslint-disable-next-line no-control-regex -- os controles são justamente o que a regra procura
const MESSAGE_CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u2028\u2029]/;

/** Texto: ausente → required; tipo errado → invalid; depois tira os espaços das pontas. */
const text = () =>
  z.string({ error: (issue) => (issue.input === undefined ? 'required' : 'invalid') }).trim();

/**
 * Máximo em unidades UTF-16 (`string.length`), como o `maxlength` do navegador. O `.max` do zod conta
 * code points: 2000 emojis passariam (8 KB) e estourariam o limite de 10 KB do corpo na função.
 */
const maxUnits = (max: number) =>
  [(value: string) => value.length <= max, { error: 'too_long' as const }] as const;

const requiredText = (min: number, max: number) =>
  text()
    .min(1, { error: 'required' })
    .min(min, { error: 'too_short' })
    .refine(...maxUnits(max));

export const contactFieldsSchema = z.object({
  name: requiredText(CONTACT_LIMITS.name.min, CONTACT_LIMITS.name.max).refine(
    (value) => !SINGLE_LINE_CONTROL.test(value),
    { error: 'invalid' },
  ),
  email: text()
    .min(1, { error: 'required' })
    .refine(...maxUnits(CONTACT_LIMITS.email.max))
    .pipe(z.email({ error: 'invalid' })),
  company: text()
    .refine(...maxUnits(CONTACT_LIMITS.company.max))
    .refine((value) => !SINGLE_LINE_CONTROL.test(value), { error: 'invalid' })
    .default(''),
  message: requiredText(CONTACT_LIMITS.message.min, CONTACT_LIMITS.message.max).refine(
    (value) => !MESSAGE_CONTROL.test(value),
    { error: 'invalid' },
  ),
});

export const contactRequestSchema = contactFieldsSchema.extend({
  /** Honeypot: só é conferido na função, depois da validação (SPEC §6). */
  website: z
    .string({ error: 'invalid' })
    .refine(...maxUnits(CONTACT_LIMITS.website.max))
    .default(''),
  turnstileToken: text()
    .min(1, { error: 'required' })
    .refine(...maxUnits(CONTACT_LIMITS.turnstileToken.max)),
});

/** O que a pessoa digita no formulário. */
export type ContactFields = z.input<typeof contactFieldsSchema>;
export type ContactField = keyof ContactFields;
/** O corpo validado que a função usa. */
export type ContactRequest = z.output<typeof contactRequestSchema>;

/** Uma chave de erro por campo: a da primeira issue de cada campo. */
export function fieldErrors(
  issues: readonly { readonly path: readonly PropertyKey[]; readonly message: string }[],
): Partial<Record<string, ContactFieldError>> {
  const errors: Partial<Record<string, ContactFieldError>> = {};
  for (const issue of issues) {
    const field = issue.path[0];
    if (typeof field !== 'string' || field in errors) continue;
    errors[field] = isFieldError(issue.message) ? issue.message : 'invalid';
  }
  return errors;
}

const FIELD_ERRORS: readonly string[] = ['required', 'too_short', 'too_long', 'invalid'];
const isFieldError = (message: string): message is ContactFieldError =>
  FIELD_ERRORS.includes(message);
