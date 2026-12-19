import { useEffect, useState } from 'react';
import { countCompletedLessons, LESSON_COMPLETED_EVENT } from '../utils/progress';
import { PROGRESS_DASHBOARD_COPY, type ProgressLanguage } from '../utils/progress-copy';

interface ModuleInfo {
  id: string;
  title: string;
  icon: string;
  color: string;
  totalLessons: number;
  /** Pagina del modulo; senza, il modulo italiano. */
  href?: string;
}

interface Props {
  modules: ModuleInfo[];
  lang?: ProgressLanguage;
}

export function ProgressDashboard({ modules, lang = 'it' }: Props) {
  const copy = PROGRESS_DASHBOARD_COPY[lang];
  const [, setTick] = useState(0);

  const refresh = () => setTick((t) => t + 1);

  useEffect(() => {
    window.addEventListener(LESSON_COMPLETED_EVENT, refresh);
    return () => window.removeEventListener(LESSON_COMPLETED_EVENT, refresh);
  }, []);

  const moduleData = modules.map((mod) => ({
    ...mod,
    completed: countCompletedLessons(mod.id),
  }));

  const totalCompleted = moduleData.reduce((s, m) => s + m.completed, 0);
  const totalLessons = modules.reduce((s, m) => s + m.totalLessons, 0);
  const overallPct = totalLessons > 0 ? Math.round((totalCompleted / totalLessons) * 100) : 0;

  return (
    <div>
      {/* Overall progress */}
      <div
        style={{
          marginBottom: '2.5rem',
          padding: '1.5rem',
          borderRadius: '16px',
          border: '1px solid rgba(204,255,0,0.15)',
          background: 'rgba(204,255,0,0.03)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '0.75rem',
          }}
        >
          <span style={{ color: 'white', fontWeight: 700, fontSize: '1rem' }}>
            {copy.overall}
          </span>
          <span style={{ color: 'var(--color-accent)', fontWeight: 700, fontSize: '1.1rem' }}>
            {totalCompleted}/{totalLessons} ({overallPct}%)
          </span>
        </div>

        <div
          style={{
            width: '100%',
            height: '12px',
            background: 'rgba(255,255,255,0.05)',
            borderRadius: '999px',
            overflow: 'hidden',
            marginBottom: '0.75rem',
          }}
        >
          <div
            style={{
              height: '100%',
              width: `${overallPct}%`,
              background: 'linear-gradient(90deg, var(--color-accent), #a3e635, #84cc16)',
              borderRadius: '999px',
              boxShadow: '0 0 16px rgba(204,255,0,0.35)',
              transition: 'width 0.8s ease-out',
            }}
          />
        </div>

        <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#22c55e' }} />
            <span style={{ color: '#64748b', fontSize: '0.78rem' }}>
              {totalCompleted} {copy.completed}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <span style={{ width: 10, height: 10, borderRadius: '50%', background: 'rgba(255,255,255,0.15)' }} />
            <span style={{ color: '#64748b', fontSize: '0.78rem' }}>
              {totalLessons - totalCompleted} {copy.remaining}
            </span>
          </div>
        </div>
      </div>

      {/* Per-module breakdown */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {moduleData.map((mod) => (
          <a
            key={mod.id}
            href={mod.href ?? `/course/${mod.id}`}
            style={{
              textDecoration: 'none',
              color: 'inherit',
            }}
          >
            <div
              style={{
                padding: '1rem 1.25rem',
                borderRadius: '14px',
                border: '1px solid rgba(255,255,255,0.06)',
                background: 'rgba(255,255,255,0.02)',
                transition: 'all 0.25s',
                cursor: 'pointer',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = 'rgba(204,255,0,0.2)';
                e.currentTarget.style.background = 'rgba(204,255,0,0.03)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)';
                e.currentTarget.style.background = 'rgba(255,255,255,0.02)';
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '0.5rem',
                }}
              >
                <span
                  style={{
                    color: '#e2e8f0',
                    fontWeight: 600,
                    fontSize: '0.88rem',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    maxWidth: '70%',
                  }}
                >
                  {mod.completed === mod.totalLessons && '[OK] '}
                  {mod.title}
                </span>
                <span style={{ color: 'var(--color-accent)', fontWeight: 600, fontSize: '0.82rem', whiteSpace: 'nowrap' }}>
                  {mod.completed}/{mod.totalLessons}
                </span>
              </div>

              <div
                style={{
                  width: '100%',
                  height: '6px',
                  background: 'rgba(255,255,255,0.04)',
                  borderRadius: '999px',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    height: '100%',
                    width: `${mod.totalLessons > 0 ? Math.round((mod.completed / mod.totalLessons) * 100) : 0}%`,
                    background:
                      mod.completed === mod.totalLessons
                        ? '#22c55e'
                        : 'linear-gradient(90deg, var(--color-accent), #a3e635)',
                    borderRadius: '999px',
                    transition: 'width 0.6s ease-out',
                  }}
                />
              </div>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}
