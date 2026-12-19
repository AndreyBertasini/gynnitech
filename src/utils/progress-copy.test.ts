import { describe, expect, test } from 'vitest';
import { PROGRESS_DASHBOARD_COPY } from './progress-copy';

describe('PROGRESS_DASHBOARD_COPY', () => {
  test('l\'italiano resta quello storico della dashboard', () => {
    expect(PROGRESS_DASHBOARD_COPY.it).toEqual({
      overall: 'Progresso totale',
      completed: 'completate',
      remaining: 'rimanenti',
    });
  });

  test('l\'inglese ha le stesse voci e nessuna parola italiana', () => {
    expect(Object.keys(PROGRESS_DASHBOARD_COPY.en)).toEqual(Object.keys(PROGRESS_DASHBOARD_COPY.it));
    for (const text of Object.values(PROGRESS_DASHBOARD_COPY.en)) {
      expect(text).not.toMatch(/progress[oi]|complet(ate|ata)|rimanent/i);
      expect(text.trim()).not.toBe('');
    }
  });
});
