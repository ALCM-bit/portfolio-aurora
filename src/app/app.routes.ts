import { Routes } from '@angular/router';

/**
 * Páginas do prerender: `/` (português) e `/en` (inglês). Rotas sem componente: o `App` desenha a
 * página toda e o idioma sai do caminho (token LANG). O Router entra só no app.config.server.ts,
 * para o prerender achar a rota `en`; o navegador não carrega o Router.
 */
export const routes: Routes = [
  { path: '', children: [] },
  { path: 'en', children: [] },
];
