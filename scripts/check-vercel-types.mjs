/**
 * Checa os tipos da função como a Vercel (@vercel/node) checa: com o tsconfig.json mais próximo de
 * api/contact.ts. O `npm run typecheck:api` usa o tsconfig.api.json; este garante que a Vercel ache
 * as mesmas opções (sem elas, o TypeScript 6 não carrega os tipos do Node e o log do deploy enche de erros).
 */
import { dirname, relative, resolve } from 'node:path';
import ts from 'typescript';

const entry = resolve('api/contact.ts');
const configPath = ts.findConfigFile(dirname(entry), ts.sys.fileExists);
const { config } = ts.readConfigFile(configPath, ts.sys.readFile);
// O @vercel/node (fixConfig) mexe no JSON cru, antes de resolver o `extends`: sem `module` no próprio
// arquivo, ele põe NodeNext e `strict: false`, que vence o `strict: true` herdado.
config.compilerOptions ??= {};
config.compilerOptions.esModuleInterop ??= true;
if (config.compilerOptions.module === undefined) {
  config.compilerOptions.module = 'NodeNext';
  config.compilerOptions.moduleResolution = 'NodeNext';
  config.compilerOptions.strict = false;
}
const parsed = ts.parseJsonConfigFileContent(config, ts.sys, dirname(configPath));
const program = ts.createProgram([entry], { ...parsed.options, noEmit: true });
const diagnostics = ts.getPreEmitDiagnostics(program);

for (const d of diagnostics) {
  const where = d.file ? relative(process.cwd(), d.file.fileName) : '';
  console.error(`${where}: ${ts.flattenDiagnosticMessageText(d.messageText, '\n').split('\n')[0]}`);
}
const config_ = relative(process.cwd(), configPath);
if (diagnostics.length > 0) {
  console.error(`check-vercel-types: ${diagnostics.length} erro(s) com ${config_}`);
  process.exit(1);
}
console.log(`check-vercel-types: api/contact.ts sem erros de tipo com ${config_}`);
