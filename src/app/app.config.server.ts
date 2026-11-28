import {
  mergeApplicationConfig,
  ApplicationConfig,
  inject,
  provideAppInitializer,
} from '@angular/core';
import { provideServerRendering, withRoutes } from '@angular/ssr';
import { appConfig } from './app.config';
import { serverRoutes } from './app.routes.server';
import { SITE_URL, SeoService } from './core/seo.service';
import { buildEnv, resolveSiteUrl } from './core/site-url';

const serverConfig: ApplicationConfig = {
  providers: [
    provideServerRendering(withRoutes(serverRoutes)),
    // Metadados de SEO só no prerender, com o endereço que vem do ambiente do build (docs/adr/0004).
    { provide: SITE_URL, useFactory: () => resolveSiteUrl(buildEnv()) },
    provideAppInitializer(() => inject(SeoService).apply()),
  ],
};

export const config = mergeApplicationConfig(appConfig, serverConfig);
