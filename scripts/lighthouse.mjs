// Lighthouse no celular contra o build (SPEC §12: ≥ 95 em desempenho, acessibilidade, boas práticas e SEO).
// Perfil padrão do Lighthouse: tela de celular, 4G lenta e CPU 4x mais lenta, simuladas.
// Roda no Chromium do Playwright (o mesmo dos testes e2e) e serve o dist com o serve-dist, que aplica os
// cabeçalhos do vercel.json, numa porta própria para não esbarrar no servidor dos testes.
// A nota de desempenho varia de uma execução para outra; como no Lighthouse CI, vale a mediana de 3 execuções.
// Grava os relatórios em test-results/lighthouse/ e sai com 1 se a mediana de alguma das quatro categorias
// ficar abaixo de 95 (as outras que o Lighthouse tiver aparecem só como informação).
// Uso: npm run build && npm run lighthouse
//      (LIGHTHOUSE_RUNS=3, LIGHTHOUSE_PORT=4310 e LIGHTHOUSE_DEBUG_PORT=9333 por padrão)
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import lighthouse from 'lighthouse';

const MIN = 95;
const GATED = ['performance', 'accessibility', 'best-practices', 'seo'];
const OUT = 'test-results/lighthouse';
const runs = Number(process.env.LIGHTHOUSE_RUNS ?? 3);
const port = Number(process.env.LIGHTHOUSE_PORT ?? 4310);
const debugPort = Number(process.env.LIGHTHOUSE_DEBUG_PORT ?? 9333);
const url = `http://localhost:${port}/`;

/** Espera o servidor responder; falha se ele morrer antes (porta ocupada, dist ausente). */
async function waitForServer(server) {
  let exited = null;
  server.once('exit', (code) => (exited = code));
  for (let i = 0; i < 100; i++) {
    if (exited !== null)
      throw new Error(`lighthouse: o serve-dist saiu com ${exited} (a porta ${port} está livre?)`);
    try {
      if ((await fetch(url)).ok) return;
    } catch {
      // ainda subindo
    }
    await new Promise((done) => setTimeout(done, 100));
  }
  throw new Error(`lighthouse: ${url} não respondeu em 10 s`);
}

const server = spawn(process.execPath, ['scripts/serve-dist.mjs'], {
  env: { ...process.env, PORT: String(port) },
  stdio: 'ignore',
});
try {
  await waitForServer(server);
  // channel 'chromium': o Chromium completo no headless novo, o modo que o Lighthouse recomenda.
  const browser = await chromium.launch({
    channel: 'chromium',
    args: [`--remote-debugging-port=${debugPort}`],
  });
  try {
    await mkdir(OUT, { recursive: true });
    const score = (category) => (category.score === null ? 0 : Math.round(category.score * 100));
    const results = [];
    for (let i = 1; i <= runs; i++) {
      const { lhr, report } = await lighthouse(url, {
        port: debugPort,
        output: ['html', 'json'],
        logLevel: 'error',
      });
      await writeFile(join(OUT, `run-${i}.html`), report[0]);
      await writeFile(join(OUT, `run-${i}.json`), report[1]);
      results.push(lhr);
      console.log(
        `execução ${i}: ${Object.values(lhr.categories)
          .map((c) => `${c.title} ${score(c)}`)
          .join(' · ')}`,
      );
    }

    const median = (values) => values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)];
    for (const [id, category] of Object.entries(results[0].categories)) {
      const value = median(results.map((lhr) => score(lhr.categories[id])));
      const gated = GATED.includes(id);
      console.log(
        `${!gated ? 'info ' : value >= MIN ? 'ok   ' : 'BAIXO'} ${category.title}: ${value} (mediana)`,
      );
      if (gated && value < MIN) process.exitCode = 1;
    }

    // A execução mediana em desempenho: métricas e o que custou ponto (auditorias com peso e nota abaixo de 1).
    const byPerformance = results
      .map((lhr, i) => ({ lhr, i }))
      .toSorted(
        (a, b) => score(a.lhr.categories.performance) - score(b.lhr.categories.performance),
      );
    const { lhr, i } = byPerformance[Math.floor(runs / 2)];
    const metrics = [
      'first-contentful-paint',
      'largest-contentful-paint',
      'total-blocking-time',
      'cumulative-layout-shift',
      'speed-index',
    ];
    console.log(
      `execução mediana (${i + 1}): ${metrics.map((id) => `${lhr.audits[id].title}: ${lhr.audits[id].displayValue}`).join(' · ')}`,
    );
    for (const category of Object.values(lhr.categories)) {
      for (const ref of category.auditRefs) {
        const audit = lhr.audits[ref.id];
        if (ref.weight > 0 && audit.score !== null && audit.score < 1) {
          console.log(
            `  ${category.id} · ${audit.id}: ${audit.score}${audit.displayValue ? ` (${audit.displayValue})` : ''}`,
          );
        }
      }
    }
    console.log(
      `Lighthouse ${lhr.lighthouseVersion} · ${lhr.environment.hostUserAgent} · relatórios em ${OUT}/run-N.html`,
    );
  } finally {
    await browser.close();
  }
} finally {
  server.kill();
}
