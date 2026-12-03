/**
 * Chave de site do Turnstile: a única variável pública do bundle. O `npm run build` a injeta com
 * `ng build --define` (scripts/ng-build.mjs). Sem o define (`ng serve`, `ng test`), vale a chave de
 * teste do Cloudflare, que sempre passa.
 */
declare const NG_APP_TURNSTILE_SITE_KEY: string | undefined;

export const TURNSTILE_TEST_SITE_KEY = '1x00000000000000000000AA';

export const TURNSTILE_SITE_KEY: string =
  typeof NG_APP_TURNSTILE_SITE_KEY === 'string'
    ? NG_APP_TURNSTILE_SITE_KEY
    : TURNSTILE_TEST_SITE_KEY;
