import { describe, expect, it } from 'vitest';
import { contactRequestSchema, fieldErrors } from './contact.schema';

const valid = {
  name: 'Ana Souza',
  email: 'ana@example.com',
  message: 'Olá, Felipe! Vamos conversar sobre um projeto.',
  turnstileToken: 'token-de-teste',
};

/** Erros por campo de um corpo inválido; `{}` quando o corpo passa. */
function errorsFor(body: Record<string, unknown>) {
  const result = contactRequestSchema.safeParse(body);
  return result.success ? {} : fieldErrors(result.error.issues);
}

describe('contactRequestSchema', () => {
  it('aceita o mínimo e preenche empresa e honeypot com texto vazio', () => {
    const result = contactRequestSchema.parse(valid);
    expect(result.company).toBe('');
    expect(result.website).toBe('');
  });

  it('tira os espaços das pontas antes de medir o nome', () => {
    expect(contactRequestSchema.parse({ ...valid, name: '  Jo  ' }).name).toBe('Jo');
    expect(errorsFor({ ...valid, name: ' J ' })).toEqual({ name: 'too_short' });
  });

  it('nome vazio é obrigatório; mais de 80 caracteres é longo demais', () => {
    expect(errorsFor({ ...valid, name: '' })).toEqual({ name: 'required' });
    expect(errorsFor({ ...valid, name: 'a'.repeat(81) })).toEqual({ name: 'too_long' });
    expect(errorsFor({ ...valid, name: 'a'.repeat(80) })).toEqual({});
  });

  it('recusa quebra de linha e caracteres de controle no nome e na empresa (vão no assunto)', () => {
    for (const bad of ['Ana\r\nBcc: x@y.z', 'Ana\u0007', 'Ana\u2028Souza', 'Ana\tSouza']) {
      expect(errorsFor({ ...valid, name: bad }), JSON.stringify(bad)).toEqual({ name: 'invalid' });
      expect(errorsFor({ ...valid, company: bad }), JSON.stringify(bad)).toEqual({
        company: 'invalid',
      });
    }
  });

  it('empresa passa de 80 caracteres → longo demais', () => {
    expect(errorsFor({ ...valid, company: 'a'.repeat(81) })).toEqual({ company: 'too_long' });
  });

  it('a mensagem aceita quebras de linha e tab, mas não outros controles', () => {
    expect(errorsFor({ ...valid, message: 'linha 1\nlinha 2\r\nlinha 3\tcom tab' })).toEqual({});
    expect(errorsFor({ ...valid, message: 'mensagem com \u0000 nulo' })).toEqual({
      message: 'invalid',
    });
    expect(errorsFor({ ...valid, message: 'mensagem com \u001b[31m escape' })).toEqual({
      message: 'invalid',
    });
  });

  it('mensagem só com espaços é curta demais', () => {
    expect(errorsFor({ ...valid, message: ' '.repeat(20) })).toEqual({ message: 'required' });
    expect(errorsFor({ ...valid, message: 'curta' })).toEqual({ message: 'too_short' });
  });

  it('o limite de 2000 conta unidades UTF-16, como o contador e o maxlength do front', () => {
    expect(errorsFor({ ...valid, message: '😀'.repeat(1000) })).toEqual({});
    expect(errorsFor({ ...valid, message: '😀'.repeat(1000) + 'a' })).toEqual({
      message: 'too_long',
    });
    expect(errorsFor({ ...valid, name: '😀'.repeat(41) })).toEqual({ name: 'too_long' });
  });

  it('e-mail: vazio, inválido e longo demais', () => {
    expect(errorsFor({ ...valid, email: '' })).toEqual({ email: 'required' });
    expect(errorsFor({ ...valid, email: 'a@b' })).toEqual({ email: 'invalid' });
    expect(errorsFor({ ...valid, email: 'a'.repeat(249) + '@x.com' })).toEqual({
      email: 'too_long',
    });
  });

  it('o token do Turnstile é obrigatório e tem tamanho máximo', () => {
    expect(errorsFor({ ...valid, turnstileToken: undefined })).toEqual({
      turnstileToken: 'required',
    });
    expect(errorsFor({ ...valid, turnstileToken: 'a'.repeat(2049) })).toEqual({
      turnstileToken: 'too_long',
    });
  });

  it('honeypot preenchido passa na validação (a função confere depois)', () => {
    expect(contactRequestSchema.parse({ ...valid, website: 'http://spam' }).website).toBe(
      'http://spam',
    );
  });

  it('campo que não é do formulário sai do resultado', () => {
    expect(contactRequestSchema.parse({ ...valid, admin: true })).not.toHaveProperty('admin');
  });

  it('campo de tipo errado é inválido, não derruba a validação', () => {
    expect(errorsFor({ ...valid, name: 42 })).toEqual({ name: 'invalid' });
  });
});
