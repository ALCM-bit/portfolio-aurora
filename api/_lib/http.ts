/** Tamanho máximo do corpo (SPEC §6). */
export const MAX_BODY_BYTES = 10_240;

/** Resposta JSON sem cache. */
export function json(
  status: number,
  body: unknown,
  headers: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers },
  });
}

/** `application/json`, com ou sem parâmetros (`; charset=utf-8`). */
export function isJson(request: Request): boolean {
  const type = request.headers.get('content-type') ?? '';
  return type.split(';')[0]!.trim().toLowerCase() === 'application/json';
}

/**
 * Lê e interpreta o corpo, contando os bytes de fato recebidos (o Content-Length pode faltar ou mentir).
 * Mais que `max` → 413; vazio ou JSON malformado → 400.
 */
export async function readJsonBody(
  request: Request,
  max = MAX_BODY_BYTES,
): Promise<{ ok: true; value: unknown } | { ok: false; status: 400 | 413 }> {
  if (Number(request.headers.get('content-length') ?? 0) > max) return { ok: false, status: 413 };
  if (!request.body) return { ok: false, status: 400 };

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel();
      return { ok: false, status: 413 };
    }
    chunks.push(value);
  }

  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try {
    return { ok: true, value: JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)) };
  } catch {
    return { ok: false, status: 400 };
  }
}
