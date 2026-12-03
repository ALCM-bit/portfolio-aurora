/**
 * Gera as imagens de public/ a partir do conteúdo, das cores e das fontes do próprio site (SPEC §8):
 * - og-image.png e og-image-en.png (1200×630): o nome como no hero, sobre a aurora do tema escuro,
 *   com a frase de baixo em português e em inglês;
 * - favicon.svg: o selo "FM" do menu, com as letras da Funnel Display convertidas em curvas
 *   (um SVG usado como ícone não carrega fontes);
 * - favicon.ico (32×32) e apple-touch-icon.png (180×180), desenhados a partir do mesmo selo.
 *
 * Uso: npm run images   (node scripts/generate-images.mts; o Node 22.18+ roda TypeScript direto)
 * Rode de novo quando mudar o nome, o título, as cores ou as fontes, e confira as imagens antes do commit.
 */
import { chromium, type Page } from '@playwright/test';
import { build } from 'esbuild';
import { openSync, type Font } from 'fontkit';
import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

type Site = typeof import('../src/app/content') &
  typeof import('../src/app/shared/aurora-canvas/aurora');

/**
 * Instante da aurora no cartão (ms): o quadro em que o verde-mar e o púrpura dividem o campo (SPEC §8).
 * O hero com reduced motion usa AURORA_T0, que é quase todo púrpura.
 */
const OG_AURORA_T = 90_000;

const root = process.cwd();
const read = (path: string) => readFile(join(root, path), 'utf8');
const publicFile = (name: string) => join(root, 'public', name);
const escapeHtml = (text: string) =>
  text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** Conteúdo e aurora do site num IIFE (global `site`), que roda aqui e dentro da página do Chromium. */
async function bundleSite(): Promise<{ code: string; site: Site }> {
  const result = await build({
    stdin: {
      contents:
        "export * from './src/app/content';\nexport * from './src/app/shared/aurora-canvas/aurora';",
      resolveDir: root,
      loader: 'ts',
    },
    bundle: true,
    write: false,
    format: 'iife',
    globalName: 'site',
    target: 'es2022',
    logLevel: 'error',
  });
  const code = result.outputFiles[0].text;
  return { code, site: new Function(`${code}\nreturn site;`)() as Site };
}

/** Onde está, em node_modules, cada arquivo que o angular.json copia para /fonts. */
async function fontFiles(): Promise<(name: string) => string> {
  const angular = JSON.parse(await read('angular.json'));
  const assets: unknown[] = angular.projects.portfolio.architect.build.options.assets;
  const dirs = assets
    .filter(
      (a): a is { input: string; output: string } =>
        typeof a === 'object' && (a as { output?: string }).output === 'fonts',
    )
    .map((a) => join(root, a.input));
  return (name) => {
    const dir = dirs.find((d) => existsSync(join(d, name)));
    if (!dir) throw new Error(`Fonte ${name} não encontrada nas pastas do angular.json`);
    return join(dir, name);
  };
}

/** tokens.css + fonts.css com as fontes embutidas em data: URIs (a página gerada não tem servidor). */
async function siteStyles(fontPath: (name: string) => string): Promise<string> {
  let fonts = await read('src/styles/fonts.css');
  for (const name of new Set([...fonts.matchAll(/url\(\/fonts\/([^)]+)\)/g)].map((m) => m[1]))) {
    const data = (await readFile(fontPath(name))).toString('base64');
    fonts = fonts.replaceAll(`url(/fonts/${name})`, `url(data:font/woff2;base64,${data})`);
  }
  return (await read('src/styles/tokens.css')) + fonts;
}

/** Valor hexadecimal de um token de cor de tokens.css (o primeiro, que vale nos dois temas ou no escuro). */
async function token(name: string): Promise<string> {
  const value = new RegExp(`--${name}:\\s*(#[0-9A-Fa-f]{3,8})`).exec(
    await read('src/styles/tokens.css'),
  )?.[1];
  if (!value) throw new Error(`Token --${name} não encontrado em tokens.css`);
  return value;
}

/**
 * Selo do menu (.nav .logo): círculo --purple com as iniciais em branco, Funnel Display 800 e
 * letter-spacing -.02em. As letras ocupam 60% da largura (no menu, 46%) para continuarem legíveis em 16 px.
 * `shape` "circle" no favicon; "square" no ícone da Apple, que arredonda os cantos sozinho.
 */
function badgeSvg(
  font: Font,
  initials: string,
  purple: string,
  shape: 'circle' | 'square',
  size?: number,
): string {
  const box = 64;
  const bold = font.getVariation({ wght: 800 });
  const run = bold.layout(initials);
  const spacing = -0.02 * bold.unitsPerEm;
  let pen = 0;
  const glyphs = run.glyphs.map((glyph, i) => {
    const placed = { path: glyph.path, x: pen };
    pen += run.positions[i].xAdvance + spacing;
    return placed;
  });
  const minX = Math.min(...glyphs.map((g) => g.x + g.path.bbox.minX));
  const maxX = Math.max(...glyphs.map((g) => g.x + g.path.bbox.maxX));
  const scale = (0.6 * box) / (maxX - minX);
  const dx = (box / scale - (maxX - minX)) / 2 - minX;
  const baseline = (box + bold.capHeight * scale) / 2;
  const d = glyphs
    .map((g) =>
      g.path
        .translate(g.x + dx, 0)
        .scale(scale, -scale)
        .translate(0, baseline)
        .toSVG(),
    )
    .join('');
  const shapeEl =
    shape === 'circle'
      ? `<circle cx="32" cy="32" r="32" fill="${purple}"/>`
      : `<rect width="64" height="64" fill="${purple}"/>`;
  const dims = size ? ` width="${size}" height="${size}"` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"${dims}>${shapeEl}<path fill="#fff" d="${d}"/></svg>\n`;
}

/** Espera todas as fontes da página carregarem; falha se alguma não carregar. */
async function fontsReady(page: Page): Promise<void> {
  const failed = await page.evaluate(async () => {
    const faces = [...document.fonts];
    await Promise.allSettled(faces.map((face) => face.load()));
    await document.fonts.ready;
    return faces.filter((face) => face.status !== 'loaded').map((face) => face.family);
  });
  if (failed.length) throw new Error(`Fontes que não carregaram: ${failed.join(', ')}`);
}

/**
 * O cartão de compartilhamento: a aurora (o mesmo desenho do hero, num quadro fixo) e o nome.
 * Sem o grão do hero: o ruído quase não aparece na miniatura e triplicava o PNG (o WhatsApp
 * deixa de mostrar a imagem acima de uns 300 KB).
 */
function ogHtml(site: Site, styles: string, badge: string, lang: 'pt' | 'en'): string {
  const [first, ...rest] = site.profile.name.split(' ');
  return `<!doctype html><html lang="${lang === 'en' ? 'en' : 'pt-BR'}" data-theme="dark"><head><meta charset="utf-8"><style>${styles}
html,body{margin:0}
body{width:1200px;height:630px;overflow:hidden;background:var(--bg);color:var(--ink);font-family:var(--body);-webkit-font-smoothing:antialiased}
.og{position:relative;width:1200px;height:630px;isolation:isolate}
canvas{position:absolute;inset:0;width:100%;height:100%;z-index:-2;-webkit-mask-image:linear-gradient(#000 62%,transparent);mask-image:linear-gradient(#000 62%,transparent)}
/* como .hero h1 e .hero h1 em */
h1{position:absolute;left:80px;top:86px;margin:0;font-family:var(--display);font-weight:800;line-height:.88;letter-spacing:-.005em;font-size:178px}
h1 span{display:block}
h1 span+span{padding-left:112px}
em{display:inline-block;padding:.14em .08em .28em 0;margin:-.14em 0 -.28em;font-family:var(--serif);font-style:italic;font-weight:300;letter-spacing:-.005em;background:linear-gradient(100deg,var(--n1) 25%,var(--n2) 50%,var(--n1) 75%);background-size:260% 100%;background-position:46% 0;-webkit-background-clip:text;background-clip:text;color:transparent}
.foot{position:absolute;left:80px;right:80px;bottom:70px;display:flex;align-items:center;justify-content:space-between}
.foot p{margin:0;font-size:38px;font-weight:500;letter-spacing:-.005em}
.foot svg{width:76px;height:76px}
</style></head><body><div class="og">
<canvas width="${site.AURORA_WIDTH}" height="${site.AURORA_HEIGHT}"></canvas>
<h1><span>${escapeHtml(first)}</span><span><em>${escapeHtml(rest.join(' '))}</em></span></h1>
<div class="foot"><p>${escapeHtml(site.profile.headline[lang])}</p>${badge}</div>
</div></body></html>`;
}

/** ICO com uma única imagem PNG (formato aceito desde o Windows Vista e por todos os navegadores). */
function icoFromPng(png: Buffer, size: number): Buffer {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2); // tipo: ícone
  header.writeUInt16LE(1, 4); // uma imagem
  const entry = Buffer.alloc(16);
  entry[0] = size;
  entry[1] = size;
  entry.writeUInt16LE(1, 4); // planos
  entry.writeUInt16LE(32, 6); // bits por pixel
  entry.writeUInt32LE(png.length, 8);
  entry.writeUInt32LE(header.length + entry.length, 12);
  return Buffer.concat([header, entry, png]);
}

async function main(): Promise<void> {
  const { code, site } = await bundleSite();
  const fontPath = await fontFiles();
  const styles = await siteStyles(fontPath);
  const purple = await token('purple');
  const display = openSync(fontPath('funnel-display-latin-wght-normal.woff2')) as Font;

  const favicon = badgeSvg(display, site.profile.initials, purple, 'circle');
  await writeFile(publicFile('favicon.svg'), favicon);

  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 1200, height: 630 },
      deviceScaleFactor: 1,
    });
    // Um cartão por idioma: o nome é o mesmo; a frase de baixo vem do `headline` de cada idioma.
    for (const lang of ['pt', 'en'] as const) {
      await page.setContent(ogHtml(site, styles, favicon, lang));
      await page.addScriptTag({ content: code });
      await page.evaluate((t) => {
        const { drawAurora, AURORA_PALETTE, newAuroraPointer } = (
          window as unknown as { site: Site }
        ).site;
        drawAurora(
          document.querySelector('canvas')!.getContext('2d')!,
          t,
          AURORA_PALETTE.dark,
          newAuroraPointer(),
        );
      }, OG_AURORA_T);
      await fontsReady(page);
      await page.screenshot({ path: publicFile(site.shareImage.path[lang].slice(1)) });
    }

    const icon = async (svg: string, size: number, transparent: boolean): Promise<Buffer> => {
      await page.setViewportSize({ width: size, height: size });
      await page.setContent(`<!doctype html><html><body style="margin:0">${svg}</body></html>`);
      return page.screenshot({
        omitBackground: transparent,
        clip: { x: 0, y: 0, width: size, height: size },
      });
    };
    const ico = await icon(
      badgeSvg(display, site.profile.initials, purple, 'circle', 32),
      32,
      true,
    );
    await writeFile(publicFile('favicon.ico'), icoFromPng(ico, 32));
    await writeFile(
      publicFile('apple-touch-icon.png'),
      await icon(badgeSvg(display, site.profile.initials, purple, 'square', 180), 180, false),
    );
  } finally {
    await browser.close();
  }
  console.log(
    'public/: og-image.png, og-image-en.png, favicon.svg, favicon.ico, apple-touch-icon.png',
  );
}

await main();
