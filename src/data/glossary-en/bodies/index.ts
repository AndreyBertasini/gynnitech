import type { TermBody } from '../../../lib/glossary';
import { bodiesEn01 } from './part-01';
import { bodiesEn02 } from './part-02';
import { bodiesEn03 } from './part-03';
import { bodiesEn04 } from './part-04';

/** One file per batch of terms; each English slug must appear once (checked by tests/glossary-en.test.ts). */
export const bodiesEn: Record<string, TermBody> = { ...bodiesEn01, ...bodiesEn02, ...bodiesEn03, ...bodiesEn04 };
