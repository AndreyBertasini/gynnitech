import fs from 'node:fs/promises';
import path from 'node:path';
import matter from 'gray-matter';
import { EN_STATIC_PAGES, enBlogSlug, enLessonPath, isEnPublished, type EnBlogData } from '../../src/lib/i18n-rules';
import { EN_COURSE_MODULES } from '../../src/data/course-modules-en';

export type EnBlogRecord = { itSlug: string; data: EnBlogData };
export type RedirectRule = { from: string; to: string };

export const readEnBlog = async (contentDir: string): Promise<EnBlogRecord[]> => {
  const dir = path.join(contentDir, 'blog-en');
  const files = (await fs.readdir(dir)).filter((f) => /\.mdx?$/.test(f)).sort();
  return Promise.all(
    files.map(async (file) => ({
      itSlug: file.replace(/\.mdx?$/, ''),
      data: matter(await fs.readFile(path.join(dir, file), 'utf8')).data as EnBlogData,
    })),
  );
};

/** Lezioni italiane per modulo e lezioni inglesi pubblicate (stessa regola di src/lib/i18n-course.ts). */
export type CourseTree = {
  /** modulo → slug delle lezioni italiane (con file nel modulo) */
  itLessons: Map<string, Array<{ slug: string; indexable: boolean }>>;
  /** lezioni inglesi pubblicate */
  enLessons: Array<{ moduleId: string; itSlug: string; enSlug: string }>;
};

export const readCourseTree = async (contentDir: string): Promise<CourseTree> => {
  const itLessons: CourseTree['itLessons'] = new Map();
  const itDir = path.join(contentDir, 'corso');
  for (const entry of await fs.readdir(itDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const files = (await fs.readdir(path.join(itDir, entry.name))).filter((f) => /\.mdx?$/.test(f)).sort();
    itLessons.set(
      entry.name,
      await Promise.all(
        files.map(async (f) => {
          const data = matter(await fs.readFile(path.join(itDir, entry.name, f), 'utf8')).data as { draft?: boolean; noindex?: boolean };
          return { slug: f.replace(/\.mdx?$/, ''), indexable: data.draft !== true && data.noindex !== true };
        }),
      ),
    );
  }
  const enLessons: CourseTree['enLessons'] = [];
  const enDir = path.join(contentDir, 'corso-en');
  for (const entry of await fs.readdir(enDir, { withFileTypes: true }).catch(() => [])) {
    if (!entry.isDirectory() || !EN_COURSE_MODULES[entry.name]) continue;
    for (const f of (await fs.readdir(path.join(enDir, entry.name))).filter((f) => /\.mdx?$/.test(f))) {
      const data = matter(await fs.readFile(path.join(enDir, entry.name, f), 'utf8')).data as { enSlug?: string; translationReviewed?: boolean };
      const itSlug = f.replace(/\.mdx?$/, '');
      const it = itLessons.get(entry.name)?.find((l) => l.slug === itSlug);
      if (data.translationReviewed === true && data.enSlug && it?.indexable) enLessons.push({ moduleId: entry.name, itSlug, enSlug: data.enSlug });
    }
  }
  return { itLessons, enLessons };
};

/**
 * /en/course/…: le lezioni tradotte hanno una pagina; il resto va in 301 verso l'italiano.
 * Niente splat sui moduli con pagine inglesi: su Cloudflare Pages un redirect vince sul file statico.
 */
export const buildCourseRedirects = (tree: CourseTree): RedirectRule[] => {
  const rules: RedirectRule[] = [...both('/en/course', '/en/learning-path/')];
  const enModules = new Set(tree.enLessons.map((l) => l.moduleId));
  for (const [moduleId, lessons] of tree.itLessons) {
    if (!enModules.has(moduleId)) {
      rules.push(...both(`/en/course/${moduleId}`, `/course/${moduleId}/`));
      rules.push({ from: `/en/course/${moduleId}/*`, to: `/course/${moduleId}/:splat` });
      continue;
    }
    for (const lesson of lessons) {
      const en = tree.enLessons.find((l) => l.moduleId === moduleId && l.itSlug === lesson.slug);
      if (!en) rules.push(...both(`/en/course/${moduleId}/${lesson.slug}`, `/course/${moduleId}/${lesson.slug}/`));
      else if (en.enSlug !== lesson.slug) rules.push(...both(`/en/course/${moduleId}/${lesson.slug}`, enLessonPath(moduleId, en.enSlug)));
    }
  }
  return rules;
};

const both = (from: string, to: string): RedirectRule[] => {
  const bare = from.replace(/\/$/, '');
  return [{ from: bare, to }, { from: `${bare}/`, to }];
};

/**
 * 301 per tutto ciò che sotto /en/ non è una traduzione rivista:
 * - articoli blog-en non rivisti → originale italiano;
 * - articoli rivisti con slug inglese → nuovo slug (il vecchio slug italiano resta raggiungibile);
 * - corso, home e pagine statiche EN (traduzioni automatiche rimosse) → versione italiana.
 * `italianTopLevel` sono le pagine IT di primo livello (es. "about", "glossario").
 */
export const buildI18nRedirects = (posts: EnBlogRecord[], italianTopLevel: string[], itBlogSlugs: Set<string>) => {
  const rules: RedirectRule[] = [];
  const published = posts.filter((p) => isEnPublished(p.data) && itBlogSlugs.has(p.itSlug));

  for (const post of posts) {
    const enSlug = enBlogSlug(post.itSlug, post.data);
    const isPublished = published.includes(post);
    if (isPublished) {
      if (enSlug !== post.itSlug) rules.push(...both(`/en/blog/${post.itSlug}`, `/en/blog/${enSlug}/`));
      continue;
    }
    const target = itBlogSlugs.has(post.itSlug) ? `/blog/${post.itSlug}/` : '/blog/';
    rules.push(...both(`/en/blog/${post.itSlug}`, target));
    if (enSlug !== post.itSlug) rules.push(...both(`/en/blog/${enSlug}`, target));
  }
  if (published.length === 0) rules.push(...both('/en/blog', '/blog/'));

  if (!EN_STATIC_PAGES.some((p) => p.en === '/en/')) rules.push(...both('/en', '/'));
  for (const page of italianTopLevel) {
    if (page === 'blog' || page === 'course' || page === 'en') continue;
    if (EN_STATIC_PAGES.some((p) => p.en === `/en/${page}/`)) continue; // esiste la pagina inglese vera
    rules.push(...both(`/en/${page}`, `/${page}/`));
  }
  return rules;
};

/** Lezioni spostate di modulo (stesso slug): src/data/moved-urls.json, vecchio URL → URL attuale. */
export const movedUrlRules = (moved: Record<string, string>): RedirectRule[] =>
  Object.entries(moved).flatMap(([from, to]) => both(from, to));

export const formatRedirects = (rules: RedirectRule[]) =>
  rules.map((r) => `${r.from.padEnd(70)} ${r.to.padEnd(60)} 301`).join('\n');

const isDynamicSource = (source: string) => source.includes('*') || /:[A-Za-z]/.test(source);

/**
 * Cloudflare Pages vuole le redirect statiche prima di quelle dinamiche (splat/placeholder):
 * con le dinamiche in testa, in produzione le regole oltre la ~146ª venivano ignorate
 * (/en/about/ rispondeva 404). Partizione stabile: commenti e righe vuote restano con le statiche.
 */
export const orderStaticFirst = (text: string) => {
  const lines = text.split('\n');
  const isDynamic = (l: string) => l.trim() !== '' && !l.startsWith('#') && isDynamicSource(l.trim().split(/\s+/)[0]);
  return [...lines.filter((l) => !isDynamic(l)), ...lines.filter(isDynamic)].join('\n');
};
