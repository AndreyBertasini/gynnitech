import type { ChLang } from './ch-lang';

export const chCopy = (lang: ChLang) => (it: string, en: string) => lang === 'en' ? en : it;

export const browserCopy = () => {
  const lang = document.documentElement.lang.startsWith('en') ? 'en' : 'it';
  return { lang, t: chCopy(lang), locale: lang === 'en' ? 'en-GB' : 'it-IT' } as const;
};
