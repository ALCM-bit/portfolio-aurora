import {
  mergeApplicationConfig,
  ApplicationConfig,
  inject,
  provideAppInitializer,
} from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideServerRendering, withRoutes } from '@angular/ssr';
import { appConfig } from './app.config';
import { routes } from './app.routes';
import { serverRoutes } from './app.routes.server';
import { SITE_URL, SeoService } from './core/seo.service';
import { buildEnv, resolveSiteUrl } from './core/site-url';

const serverConfig: ApplicationConfig = {
  providers: [
    provideServerRendering(withRoutes(serverRoutes)),
    // Router só no servidor: o prerender extrai as páginas `/` e `/en` destas rotas (app.routes.ts).
    provideRouter(routes),
    // Metadados de SEO só no prerender, com o endereço que vem do ambiente do build (docs/adr/0004).
    { provide: SITE_URL, useFactory: () => resolveSiteUrl(buildEnv()) },
    provideAppInitializer(() => inject(SeoService).apply()),
  ],
};

export const config = mergeApplicationConfig(appConfig, serverConfig);
