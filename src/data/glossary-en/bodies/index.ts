import type { TermBody } from '../../../lib/glossary';
import { bodiesEn01 } from './part-01';
import { bodiesEn02 } from './part-02';
import { bodiesEn03 } from './part-03';
import { bodiesEn04 } from './part-04';
import { bodiesEn05 } from './part-05';
import { bodiesEn06 } from './part-06';
import { bodiesEn07 } from './part-07';
import { bodiesEn08 } from './part-08';
import { bodiesEn09 } from './part-09';
import { bodiesEn10 } from './part-10';
import { bodiesEn11 } from './part-11';
import { bodiesEn12 } from './part-12';

/** One file per batch of terms; each English slug must appear once (checked by tests/glossary-en.test.ts). */
export const bodiesEn: Record<string, TermBody> = { ...bodiesEn01, ...bodiesEn02, ...bodiesEn03, ...bodiesEn04, ...bodiesEn05, ...bodiesEn06, ...bodiesEn07, ...bodiesEn08, ...bodiesEn09, ...bodiesEn10, ...bodiesEn11, ...bodiesEn12 };
