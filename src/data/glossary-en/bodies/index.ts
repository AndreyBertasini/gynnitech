import type { TermBody } from '../../../lib/glossary';
import { bodiesEn01 } from './part-01';

/** One file per batch of terms; each English slug must appear once (checked by tests/glossary-en.test.ts). */
export const bodiesEn: Record<string, TermBody> = { ...bodiesEn01 };
