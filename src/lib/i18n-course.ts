import { getCollection, type CollectionEntry } from 'astro:content';
import { EN_COURSE_MODULES } from '../data/course-modules-en';
import { isLessonIndexable } from './indexability';
import { enCourseModulePath, enLessonPath, itLessonPath, stripExtension, type Alternates } from './i18n-rules';

export type PublishedEnLesson = {
  entry: CollectionEntry<'corsoEn'>;
  /** "modulo/slug-italiano" */
  key: string;
  moduleId: string;
  itSlug: string;
  enSlug: string;
  itPath: string;
  enPath: string;
};

let cache: Promise<PublishedEnLesson[]> | undefined;

/** Lezioni inglesi pubblicabili: tradotte, con modulo registrato e lezione italiana indicizzabile. */
export const getPublishedEnLessons = (): Promise<PublishedEnLesson[]> => {
  cache ??= (async () => {
    const itLessons = new Map(
      (await getCollection('corso')).filter((e) => e.id.includes('/')).map((e) => [stripExtension(e.id), e]),
    );
    return (await getCollection('corsoEn'))
      .filter((entry) => entry.id.includes('/') && entry.data.translationReviewed === true)
      .map((entry) => {
        const key = stripExtension(entry.id);
        const [moduleId, itSlug] = key.split('/');
        return { entry, key, moduleId, itSlug, enSlug: entry.data.enSlug, itPath: itLessonPath(key), enPath: enLessonPath(moduleId, entry.data.enSlug) };
      })
      .filter((l) => EN_COURSE_MODULES[l.moduleId] && itLessons.has(l.key) && isLessonIndexable(itLessons.get(l.key)!))
      .sort((a, b) => (a.entry.data.order ?? 99) - (b.entry.data.order ?? 99));
  })();
  return cache;
};

export const lessonAlternates = async (lessonId: string): Promise<Alternates | undefined> => {
  const key = stripExtension(lessonId);
  const match = (await getPublishedEnLessons()).find((l) => l.key === key);
  return match ? { it: match.itPath, en: match.enPath } : undefined;
};

export const moduleAlternates = async (moduleId: string): Promise<Alternates | undefined> =>
  (await getPublishedEnLessons()).some((l) => l.moduleId === moduleId)
    ? { it: `/course/${moduleId}/`, en: enCourseModulePath(moduleId) }
    : undefined;
