/**
 * Paridade visual com o protótipo aprovado (reference/aurora.html).
 *
 * Com prefers-reduced-motion as duas páginas ficam estáticas, então dá para comparar pixel a pixel.
 * Para cada largura × tema, captura as duas páginas inteiras, recorta cada seção e grava em
 * test-results/parity/<largura>-<tema>-<seção>.png a imagem [protótipo | build | diff].
 * O resumo vai para o console e para test-results/parity/summary.json. Não falha por diferença:
 * é uma ferramenta de revisão. Filtros: PARITY_WIDTHS=390,1440 PARITY_THEMES=dark PARITY_SECTIONS=hero
 */
import { test, type Page } from '@playwright/test';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
interface Capture {
  png: PNG;
  boxes: Record<string, Box | null>;
}

const REFERENCE = pathToFileURL(resolve('reference/aurora.html')).href;
const OUT = resolve('test-results/parity');
const list = (value: string | undefined, fallback: string) => (value ?? fallback).split(',');
const WIDTHS = list(process.env['PARITY_WIDTHS'], '390,768,1280,1440').map(Number);
const THEMES = list(process.env['PARITY_THEMES'], 'dark,light') as ('dark' | 'light')[];
const ALL_SECTIONS: Record<string, string> = {
  nav: '.nav',
  hero: '.hero',
  bands: '.bands',
  sobre: '#sobre',
  experiencia: '#experiencia',
  projetos: '#projetos',
  stack: '#stack',
  // O formulário (fase 1.3) diverge do protótipo de propósito: compara o título e o rodapé do Contato.
  'contato-titulo': '#contato h2',
  'contato-rodape': '#contato .foot',
};
const wanted = process.env['PARITY_SECTIONS']?.split(',');
const SECTIONS = Object.fromEntries(
  Object.entries(ALL_SECTIONS).filter(([name]) => !wanted || wanted.includes(name)),
);

/** O protótipo baixa as fontes do Google Fonts; sem elas a comparação mede a fonte reserva. */
const FAMILIES = ['Funnel Display', 'Funnel Sans', 'Fraunces', 'Martian Mono'];

async function capture(page: Page, url: string): Promise<Capture> {
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  const missing = await page.evaluate((families) => {
    const loaded = new Set(
      [...document.fonts]
        .filter((face) => face.status === 'loaded')
        .map((face) => face.family.replace(/["']/g, '')),
    );
    return families.filter((family) => !loaded.has(family));
  }, FAMILIES);
  if (missing.length)
    throw new Error(`fontes sem carregar em ${url}: ${missing.join(', ')} (rede?)`);
  // O relógio muda com o tempo: fixa a mesma hora nas duas páginas. Troca só os textos da hora e
  // do minuto, para o <span> dos dois pontos manter o estilo do componente no build.
  await page.evaluate(() => {
    const clock = document.querySelector('.clock');
    const texts = clock
      ? [...clock.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE)
      : [];
    if (texts.length === 2) {
      texts[0].textContent = '12';
      texts[1].textContent = '00';
    }
  });
  const boxes = await page.evaluate((selectors) => {
    const result: Record<string, { x: number; y: number; w: number; h: number } | null> = {};
    for (const [name, selector] of Object.entries(selectors)) {
      const el = document.querySelector(selector);
      if (!el) {
        result[name] = null;
        continue;
      }
      const r = el.getBoundingClientRect();
      result[name] = { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height };
    }
    return result;
  }, SECTIONS);
  const png = PNG.sync.read(await page.screenshot({ fullPage: true, animations: 'disabled' }));
  return { png, boxes };
}

function crop(src: PNG, box: Box): PNG {
  const x = Math.max(0, Math.round(box.x));
  const y = Math.max(0, Math.round(box.y));
  const w = Math.max(1, Math.min(src.width - x, Math.round(box.w)));
  const h = Math.max(1, Math.min(src.height - y, Math.round(box.h)));
  const out = new PNG({ width: w, height: h });
  PNG.bitblt(src, out, x, y, w, h, 0, 0);
  return out;
}

function sideBySide(images: PNG[], gap = 12): PNG {
  const width = images.reduce((sum, img) => sum + img.width, 0) + gap * (images.length - 1);
  const height = Math.max(...images.map((img) => img.height));
  const out = new PNG({ width, height });
  out.data.fill(255);
  let x = 0;
  for (const img of images) {
    PNG.bitblt(img, out, 0, 0, img.width, img.height, x, 0);
    x += img.width + gap;
  }
  return out;
}

function compare(ref: PNG, ours: PNG) {
  const w = Math.min(ref.width, ours.width);
  const h = Math.min(ref.height, ours.height);
  const a = crop(ref, { x: 0, y: 0, w, h });
  const b = crop(ours, { x: 0, y: 0, w, h });
  const diff = new PNG({ width: w, height: h });
  const changed = pixelmatch(a.data, b.data, diff.data, w, h, { threshold: 0.1 });
  return { changed, ratio: changed / (w * h), diff };
}

mkdirSync(OUT, { recursive: true });

for (const theme of THEMES) {
  for (const width of WIDTHS) {
    test(`paridade ${width}px ${theme}`, async ({ browser, baseURL }) => {
      const context = await browser.newContext({
        viewport: { width, height: 900 },
        deviceScaleFactor: 1,
        reducedMotion: 'reduce',
        colorScheme: theme,
      });
      const page = await context.newPage();
      const ref = await capture(page, REFERENCE);
      const ours = await capture(page, `${baseURL}/`);
      await context.close();

      const rows: Record<string, string> = {};
      for (const name of Object.keys(SECTIONS)) {
        const refBox = ref.boxes[name];
        const ourBox = ours.boxes[name];
        if (!refBox || !ourBox) {
          rows[name] = ourBox ? 'falta no protótipo' : 'falta no build';
          continue;
        }
        const a = crop(ref.png, refBox);
        const b = crop(ours.png, ourBox);
        const { ratio, diff } = compare(a, b);
        const size =
          a.width === b.width && a.height === b.height
            ? ''
            : ` · tamanho ${a.width}×${a.height} vs ${b.width}×${b.height}`;
        rows[name] = `${(ratio * 100).toFixed(2)}%${size}`;
        writeFileSync(
          resolve(OUT, `${width}-${theme}-${name}.png`),
          PNG.sync.write(sideBySide([a, b, diff])),
        );
      }

      const summaryFile = resolve(OUT, 'summary.json');
      const summary = existsSync(summaryFile) ? JSON.parse(readFileSync(summaryFile, 'utf8')) : {};
      summary[`${width}-${theme}`] = rows;
      writeFileSync(summaryFile, JSON.stringify(summary, null, 2));
      console.log(`\n${width}px ${theme}`);
      console.table(rows);
    });
  }
}
