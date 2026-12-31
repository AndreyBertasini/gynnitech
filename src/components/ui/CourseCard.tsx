import { ArrowRight, BookOpen, Activity, Database, GitMerge, Zap, BrainCircuit, Server, FlaskConical, BarChart, HardDrive, Radio, LayoutDashboard, Map as MapIcon } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface CourseCardProps {
  id: string;
  title: string;
  description: string;
  icon: string;
  color: string;
  lessonCount: number;
  index: number;
  imageSrc?: string;
  imageWidth?: number;
  imageHeight?: number;
  imageAlt?: string;
  /** h2 quando la griglia sta subito sotto l'h1, h3 (predefinito) sotto un h2. */
  headingLevel?: 2 | 3;
  lang?: 'it' | 'en';
}

const IconMap: Record<string, LucideIcon> = {
  Activity, Database, GitMerge, Zap, BrainCircuit, Server, FlaskConical, BarChart, HardDrive, Radio, LayoutDashboard, Map: MapIcon
};

export const CourseCard = ({
  id,
  title,
  description,
  icon: iconName,
  lessonCount,
  index,
  imageSrc,
  imageWidth,
  imageHeight,
  imageAlt,
  headingLevel = 3,
  lang = 'it',
}: CourseCardProps) => {
  const Icon = IconMap[iconName] || BookOpen;
  const Heading = headingLevel === 2 ? 'h2' : 'h3';
  const moduleImageSrcSet = imageSrc?.startsWith('/course-module-images/')
    ? [450, 720, 900]
        .map((width) => {
          const responsiveSrc = imageSrc.replace('/course-module-images/', `/course-module-images/responsive/${width}/`);
          return `${responsiveSrc} ${width}w`;
        })
        .join(', ')
    : undefined;

  return (
    <a
      href={lang === 'en' ? `/en/course/${id}/` : `/course/${id}/`}
      className="group relative block h-full rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-brand-dark border border-glass-border bg-brand-surface hover:border-accent hover:-translate-y-0.5 transition duration-200 overflow-hidden"
    >
      {imageSrc && (
        <div className="relative overflow-hidden">
          <img
            src={imageSrc}
            srcSet={moduleImageSrcSet}
            sizes="(min-width: 1024px) 31vw, (min-width: 768px) 45vw, calc(100vw - 3rem)"
            alt={imageAlt || title}
            width={imageWidth || 900}
            height={imageHeight || 382}
            className="h-44 w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] sm:h-48"
            loading="lazy"
            decoding="async"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-brand-surface/95 to-transparent" />
        </div>
      )}

      <div className={`relative flex flex-col ${imageSrc ? '-mt-10 px-5 pb-5 pt-6' : 'p-5 pb-5 pt-6'}`}>
        <div className="flex items-center gap-3 mb-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-elevated border border-glass-border group-hover:border-accent/40 transition-colors">
            <Icon className="h-5 w-5 text-accent" />
          </div>
          <span className="text-[10px] font-bold tracking-[0.15em] text-text-muted uppercase font-ui">
            {lang === 'en' ? 'MODULE' : 'MODULO'} {index + 1}
          </span>
        </div>

        <Heading className="text-lg font-bold text-text-primary leading-tight mb-2 font-heading group-hover:text-accent transition-colors">
          {title}
        </Heading>

        <p className="text-sm leading-relaxed text-text-secondary mb-4 line-clamp-3">
          {description}
        </p>

        <div className="mt-auto pt-3 border-t border-glass-border flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-xs font-medium text-text-muted font-ui">
            <BookOpen className="h-3.5 w-3.5" />
            {lessonCount} {lang === 'en' ? 'LESSONS' : 'LEZIONI'}
          </span>
          <span className="flex items-center gap-1.5 text-xs font-semibold text-accent font-ui">
            {lang === 'en' ? 'Explore' : 'Esplora'} <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </div>
      </div>
    </a>
  );
};
