import { t } from './types';

/**
 * Endereço público do site (canonical, Open Graph, sitemap e JSON-LD).
 * Provisório até o domínio ser escolhido: não inventar um domínio.
 */
export const siteUrl = 'https://DOMINIO';

/** Título e descrição da página (docs/SPEC.md §8). A descrição usa só fatos do conteúdo. */
export const seo = {
  title: t(
    'Felipe Magalhães · Back-end e Arquitetura de Software',
    'Felipe Magalhães · Back-End and Software Architecture',
  ),
  description: t(
    'Felipe Magalhães, desenvolvedor fullstack com foco em back-end e arquitetura de software: APIs em C# e .NET, DDD, microsserviços e AWS. São Paulo.',
    'Felipe Magalhães, full-stack developer focused on back-end and software architecture: C# and .NET APIs, DDD, microservices, and AWS. São Paulo.',
  ),
};

/** Imagem dos links compartilhados (Open Graph e Twitter Card), gerada por scripts/generate-images.mts. */
export const shareImage = {
  path: t('/og-image.png', '/og-image-en.png'),
  width: 1200,
  height: 630,
  alt: t(
    'Felipe Magalhães, back-end e arquitetura de software, em letras grandes sobre a aurora púrpura e verde-mar do site.',
    "Felipe Magalhães, back-end and software architecture, in large letters over the site's purple and sea-green aurora.",
  ),
};
