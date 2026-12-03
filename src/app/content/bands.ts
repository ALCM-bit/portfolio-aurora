import { LocalizedText, same, t } from './types';

/** As duas faixas de tecnologias que correm entre o hero e a seção Sobre. */
export const bands: {
  readonly primary: readonly LocalizedText[];
  readonly secondary: readonly LocalizedText[];
} = {
  primary: [
    same('C#'),
    same('.NET 8'),
    same('DDD'),
    t('Microsserviços', 'Microservices'),
    same('AWS'),
    same('Clean Architecture'),
    same('Docker'),
    t('Mensageria', 'Messaging'),
  ],
  secondary: [
    same('Angular'),
    same('TypeScript'),
    same('SQL'),
    same('Oracle'),
    same('MongoDB'),
    same('Terraform'),
    same('Kubernetes'),
    same('SpecFlow'),
  ],
};
