export type ProgressLanguage = 'it' | 'en';

export interface ProgressDashboardCopy {
  overall: string;
  completed: string;
  remaining: string;
}

/** Testi della dashboard dei progressi: l'italiano è il valore storico, l'inglese ne è la traduzione. */
export const PROGRESS_DASHBOARD_COPY: Record<ProgressLanguage, ProgressDashboardCopy> = {
  it: { overall: 'Progresso totale', completed: 'completate', remaining: 'rimanenti' },
  en: { overall: 'Overall progress', completed: 'completed', remaining: 'remaining' },
};
