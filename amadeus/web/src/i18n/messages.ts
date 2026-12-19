// All user-facing interface text. The English table defines the keys;
// the pt-BR table must define the same keys (TypeScript enforces this).

const en = {
  'lang.label': 'Language',
  'lang.pt-BR': 'PT-BR',
  'lang.en': 'EN',

  'auth.subtitle': 'Cognitive Simulation System',
  'auth.label.email': 'Laboratory ID (e-mail)',
  'auth.label.password': 'Security Protocol',
  'auth.placeholder.email': 'E-MAIL...',
  'auth.placeholder.password': 'PASSWORD...',
  'auth.error.required': 'Enter your e-mail and password',
  'auth.error.generic': 'Something went wrong. Try again.',
  'auth.submit.login': 'Initialize',
  'auth.submit.register': 'Register Core',
  'auth.loading': 'Synchronizing...',
  'auth.switch.toRegister': 'Create New Neural Profile',
  'auth.switch.toLogin': 'Access Existing Cognitive Core',
} as const;

export type MessageKey = keyof typeof en;
export type Lang = 'pt-BR' | 'en';

const ptBR: Record<MessageKey, string> = {
  'lang.label': 'Idioma',
  'lang.pt-BR': 'PT-BR',
  'lang.en': 'EN',

  'auth.subtitle': 'Sistema de Simulação Cognitiva',
  'auth.label.email': 'ID do laboratório (e-mail)',
  'auth.label.password': 'Protocolo de segurança',
  'auth.placeholder.email': 'E-MAIL...',
  'auth.placeholder.password': 'SENHA...',
  'auth.error.required': 'Informe seu e-mail e sua senha',
  'auth.error.generic': 'Algo deu errado. Tente de novo.',
  'auth.submit.login': 'Iniciar',
  'auth.submit.register': 'Criar núcleo',
  'auth.loading': 'Sincronizando...',
  'auth.switch.toRegister': 'Criar novo perfil neural',
  'auth.switch.toLogin': 'Acessar núcleo cognitivo existente',
};

export const MESSAGES: Record<Lang, Record<MessageKey, string>> = {
  'pt-BR': ptBR,
  en,
};
