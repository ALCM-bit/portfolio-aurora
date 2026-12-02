/** Só para os testes: o erro com que a promise rejeita; falha se ela resolver. */
export async function rejectionOf(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error('a promise resolveu, mas devia rejeitar');
}
