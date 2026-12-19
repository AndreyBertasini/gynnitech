import { describe, expect, test } from 'vitest';
import { italianSignals } from '../../scripts/lib/italian-detector';
import { GITHUB_PROFILE_URL, LINKEDIN_URL, SITE_DESCRIPTION, SITE_DESCRIPTION_EN } from '../consts';
import { COURSE_MODULES } from '../data/course-modules';
import {
  ORGANIZATION_ID,
  PERSON_ID,
  PERSON_SAME_AS,
  PERSON_TOPICS,
  PERSON_URL,
  organizationNode,
  organizationRef,
  personNode,
  personRef,
} from './entity';

describe('entity ids', () => {
  test('Person and Organization ids are the canonical ones', () => {
    expect(PERSON_ID).toBe('https://ginnytech.it/about#andrii-dyshkantiuk');
    expect(ORGANIZATION_ID).toBe('https://ginnytech.it/#ginnytech');
    expect(PERSON_URL).toBe('https://ginnytech.it/about');
  });
});

describe('personRef', () => {
  test('has exactly @type, @id, name, url', () => {
    const ref = personRef();
    expect(Object.keys(ref).sort()).toEqual(['@id', '@type', 'name', 'url']);
    expect(ref['@type']).toBe('Person');
    expect(ref['@id']).toBe(PERSON_ID);
    expect(ref.name).toBe('Andrii Dyshkantiuk');
    expect(ref.url).toBe('https://ginnytech.it/about');
  });
});

describe('personNode', () => {
  test('knowsAbout is derived from PERSON_TOPICS', () => {
    expect(personNode().knowsAbout).toEqual(PERSON_TOPICS.map((t) => t.name));
  });

  test('carries the fixed description, job title, credentials and organization link', () => {
    const node = personNode();
    expect(node['@id']).toBe(PERSON_ID);
    expect(node.jobTitle).toBe('Analytics Engineer, ClickHouse Certified Developer & MarTech Expert');
    expect(node.description).toBe(
      'Andrii Dyshkantiuk è un Analytics Engineer, ClickHouse Certified Developer ed esperto di MarTech in Italia con oltre 15 anni di esperienza tra marketing analytics, data engineering (ClickHouse, dbt, Kafka, SQL) e formazione pratica. È il fondatore di GinnyTech.',
    );
    expect(node.worksFor).toEqual({ '@id': ORGANIZATION_ID });
    expect(node.image).toBe('https://ginnytech.it/andrii.webp');
    expect(node.hasCredential).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          '@type': 'EducationalOccupationalCredential',
          name: 'ClickHouse Certified Developer',
        }),
      ]),
    );
  });
});

describe('PERSON_TOPICS', () => {
  test('every topic links to an existing course module', () => {
    const moduleIds = new Set(COURSE_MODULES.map((m) => m.id));
    for (const topic of PERSON_TOPICS) {
      expect(topic.href).toMatch(/^\/course\/[a-z0-9-]+\/$/);
      expect(moduleIds.has(topic.href.split('/')[2])).toBe(true);
    }
  });
});

describe('PERSON_SAME_AS', () => {
  test('contains LinkedIn and GitHub profiles', () => {
    expect(PERSON_SAME_AS).toContain(LINKEDIN_URL);
    expect(PERSON_SAME_AS).toContain(GITHUB_PROFILE_URL);
  });
});

describe('organizationRef', () => {
  test('is a compact Organization with the canonical id and an ImageObject logo', () => {
    expect(organizationRef()).toEqual({
      '@type': 'Organization',
      '@id': 'https://ginnytech.it/#ginnytech',
      name: 'GinnyTech',
      url: 'https://ginnytech.it',
      logo: { '@type': 'ImageObject', url: 'https://ginnytech.it/ginni.webp' },
    });
  });
});

describe('organizationNode', () => {
  test('founder points at the Person id', () => {
    const org = organizationNode();
    expect(org['@id']).toBe(ORGANIZATION_ID);
    expect((org.founder as { '@id': string })['@id']).toBe(PERSON_ID);
    expect(org.sameAs).toEqual(PERSON_SAME_AS);
  });

  test('type can be switched to EducationalOrganization', () => {
    expect(organizationNode('EducationalOrganization')['@type']).toBe('EducationalOrganization');
    expect(organizationNode()['@type']).toBe('Organization');
  });
});

// Le pagine /en/ portano questi nodi nel JSON-LD: una sola stringa italiana lì è testo italiano
// che Google legge in una pagina inglese.
const stringsOf = (value: unknown, key = ''): string[] => {
  if (typeof value === 'string') return key === '@id' || key === '@type' || /^(https?:|\d{4}-)/.test(value) ? [] : [value];
  if (Array.isArray(value)) return value.flatMap((v) => stringsOf(v, key));
  if (value && typeof value === 'object') return Object.entries(value).flatMap(([k, v]) => stringsOf(v, k));
  return [];
};

describe('lingua EN dei nodi JSON-LD', () => {
  test('personNode("en") è tutto in inglese e non espone descriptionEn', () => {
    const node = personNode('en');
    expect(node.description).toMatch(/^Andrii Dyshkantiuk is an Analytics Engineer/);
    expect(node.knowsAbout).toContain('Agentic AI for data analysis');
    expect(node.knowsAbout).not.toContain("Agentic AI per l'analisi dati");
    expect(JSON.stringify(node)).not.toContain('descriptionEn');
    for (const text of stringsOf(node)) expect(italianSignals(text).strong, text).toEqual([]);
  });

  test('organizationNode(…, "en") usa la descrizione inglese', () => {
    for (const type of ['Organization', 'EducationalOrganization'] as const) {
      const org = organizationNode(type, 'en');
      expect(org.description).toBe(SITE_DESCRIPTION_EN);
      for (const text of stringsOf(org)) expect(italianSignals(text).strong, text).toEqual([]);
    }
  });

  test('senza lingua restano italiani, senza descriptionEn né apostrofi al posto delle accentate', () => {
    expect(personNode('it')).toEqual(personNode());
    expect(organizationNode().description).toBe(SITE_DESCRIPTION);
    expect(SITE_DESCRIPTION).toContain('GinnyTech è la piattaforma');
    expect(JSON.stringify(personNode())).not.toContain('descriptionEn');
    expect((personNode().hasCredential as { description: string }[])[0].description).toMatch(/^Certificazione tecnica ufficiale/);
  });

  test('ogni credenziale ha la descrizione inglese', () => {
    const credentials = personNode('en').hasCredential as { description: string }[];
    expect(credentials).toHaveLength(3);
    for (const cred of credentials) expect(cred.description).not.toMatch(/Certificazione|Accreditamento/);
  });
});
