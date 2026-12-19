export function getArticleCoverPath(slug: string, customImage?: string): string {
  return customImage || `/article-covers/${slug}.svg`;
}

export function getArticleCoverAlt(title: string, lang: 'it' | 'en' = 'it'): string {
  return `${lang === 'en' ? 'Article cover' : 'Copertina articolo'}: ${title}`;
}
