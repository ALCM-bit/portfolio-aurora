import { networkInterfaces } from 'node:os';
import { test as base } from '@playwright/test';
import { expect } from './fixtures';

/**
 * O scripts/serve-dist.mjs só serve os testes e o Lighthouse, mas roda em máquinas de verdade, às vezes
 * numa rede compartilhada: atende só a própria máquina e não cai com um pedido malformado (OWASP A02 e A10).
 * Sem página aberta, então sem a fixture do console.
 */

/** Primeiro IPv4 da máquina fora do loopback (o da rede local), se houver. */
function lanAddress(): string | undefined {
  return Object.values(networkInterfaces())
    .flat()
    .find((info) => info?.family === 'IPv4' && !info.internal)?.address;
}

base('uma URL com % malformado recebe 400 e o servidor continua de pé', async ({ request }) => {
  expect((await request.get('/%E0%A4%A')).status()).toBe(400);
  expect((await request.get('/')).status()).toBe(200);
});

base(
  'o servidor atende pelo loopback e não pelo IP da rede local',
  async ({ request, baseURL }) => {
    const lan = lanAddress();
    base.skip(!lan, 'a máquina não tem IPv4 fora do loopback');
    expect((await request.get('/')).status()).toBe(200);

    const port = new URL(baseURL!).port;
    const reached = await fetch(`http://${lan}:${port}/`, {
      signal: AbortSignal.timeout(2_000),
    }).then(
      () => true,
      () => false,
    );
    expect(reached, 'o IP da rede local não deveria responder').toBe(false);
  },
);
