import { useEffect, useState } from 'react';

const CONSENT_GRANTED = 'analytics-granted';
const CONSENT_DENIED = 'analytics-denied';
const LEGACY_GRANTED = 'granted';
const CONSENT_VERSION = '2026-06-12';

const deniedConsent = {
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
  analytics_storage: 'denied',
} as const;

const analyticsConsent = {
  ...deniedConsent,
  analytics_storage: 'granted',
} as const;

type BannerLang = 'it' | 'en';

// Testi del banner: la lingua segue quella della pagina. I valori di consenso e gli eventi non cambiano.
const copy = {
  it: {
    label: 'Privacy e cookie:',
    intro: 'usiamo dati tecnici necessari per far funzionare il sito. Google Analytics viene caricato solo se dai consenso.',
    policyHref: '/cookie-policy/',
    policyLink: 'Leggi la Cookie Policy.',
    reject: 'Rifiuta analytics',
    manage: 'Gestisci',
    accept: 'Accetta analytics',
    techTitle: 'Cookie tecnici',
    techText: 'Necessari per tema, preferenze, progresso corso e sicurezza. Non richiedono consenso.',
    techBadge: 'Sempre attivi',
    analyticsTitle: 'Analytics aggregati',
    analyticsText: 'Aiutano a capire quali contenuti funzionano. Restano disattivati finché non li abiliti.',
    privacyHref: '/privacy/',
    privacyLink: 'Privacy Policy',
    rejectAll: 'Rifiuta tutto',
    save: 'Salva preferenze',
  },
  en: {
    label: 'Privacy and cookies:',
    intro: 'we use the technical data needed to make the site work. Google Analytics is loaded only if you give consent.',
    policyHref: '/en/cookie-policy/',
    policyLink: 'Read the Cookie Policy.',
    reject: 'Reject analytics',
    manage: 'Manage',
    accept: 'Accept analytics',
    techTitle: 'Technical cookies',
    techText: 'Needed for theme, preferences, course progress and security. They do not require consent.',
    techBadge: 'Always on',
    analyticsTitle: 'Aggregate analytics',
    analyticsText: 'They help us understand which content works. They stay off until you enable them.',
    privacyHref: '/en/privacy/',
    privacyLink: 'Privacy Policy',
    rejectAll: 'Reject all',
    save: 'Save preferences',
  },
} as const;

const isAnalyticsGranted = (value: string | null) => value === CONSENT_GRANTED || value === LEGACY_GRANTED;

const updateGoogleConsent = (analyticsEnabled: boolean) => {
  if (typeof window === 'undefined') return;
  window.gtag?.('consent', 'update', analyticsEnabled ? analyticsConsent : deniedConsent);
};

const readSavedConsent = () => {
  try {
    return localStorage.getItem('cookie-consent');
  } catch {
    return null;
  }
};

export const CookieBanner = ({ lang = 'it' }: { lang?: BannerLang }) => {
  const t = copy[lang];
  const [showBanner, setShowBanner] = useState(false);
  const [showPreferences, setShowPreferences] = useState(false);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(false);

  useEffect(() => {
    const openPreferences = () => {
      const savedConsent = readSavedConsent();
      setAnalyticsEnabled(isAnalyticsGranted(savedConsent));
      setShowPreferences(true);
      setShowBanner(true);
    };

    window.ginnytechOpenCookiePreferences = openPreferences;
    window.addEventListener('ginnytech:open-cookie-preferences', openPreferences);

    const savedConsent = readSavedConsent();
    setAnalyticsEnabled(isAnalyticsGranted(savedConsent));

    if (!savedConsent) {
      const timeoutId = window.setTimeout(() => setShowBanner(true), 1200);
      return () => {
        window.clearTimeout(timeoutId);
        window.removeEventListener('ginnytech:open-cookie-preferences', openPreferences);
        delete window.ginnytechOpenCookiePreferences;
      };
    }

    return () => {
      window.removeEventListener('ginnytech:open-cookie-preferences', openPreferences);
      delete window.ginnytechOpenCookiePreferences;
    };
  }, []);

  const saveConsent = (analyticsAllowed: boolean) => {
    updateGoogleConsent(analyticsAllowed);

    try {
      localStorage.setItem('cookie-consent', analyticsAllowed ? CONSENT_GRANTED : CONSENT_DENIED);
      localStorage.setItem('cookie-consent-version', CONSENT_VERSION);
      localStorage.setItem('cookie-consent-updated-at', new Date().toISOString());
    } catch {
      // Consent remains applied for the current page even if browser storage is unavailable.
    }

    window.dispatchEvent(
      new CustomEvent(analyticsAllowed ? 'ginnytech:analytics-consent-granted' : 'ginnytech:analytics-consent-denied'),
    );
    setAnalyticsEnabled(analyticsAllowed);
    setShowBanner(false);
    setShowPreferences(false);
  };

  if (!showBanner) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-[100] border-t border-white/10 bg-[var(--sl-color-bg)]/95 px-4 py-4 shadow-[0_-10px_40px_rgba(0,0,0,0.5)] backdrop-blur-md animate-in slide-in-from-bottom-10 fade-in duration-500 sm:px-5 md:px-6">
      <div className="mx-auto flex max-w-5xl flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-3xl flex-1 text-sm leading-relaxed text-slate-300">
            <p>
              <strong className="font-semibold text-white">{t.label}</strong> {t.intro}
              <a href={t.policyHref} className="ml-1 text-[#ccff00] underline transition-colors hover:text-[#e6ff66]">
                {t.policyLink}
              </a>
            </p>
          </div>

          {!showPreferences && (
            <div className="grid w-full grid-cols-1 gap-2 sm:w-auto sm:grid-cols-3">
              <button
                onClick={() => saveConsent(false)}
                className="min-h-10 rounded-md border border-white/10 px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-white/5 sm:min-w-32"
              >
                {t.reject}
              </button>
              <button
                onClick={() => setShowPreferences(true)}
                className="min-h-10 rounded-md border border-white/10 px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-white/5 sm:min-w-32"
              >
                {t.manage}
              </button>
              <button
                onClick={() => saveConsent(true)}
                className="min-h-10 rounded-md bg-[#ccff00] px-4 py-2 text-sm font-bold text-[#08090d] shadow-[0_0_15px_rgba(204,255,0,0.25)] transition hover:bg-[#b3e600] hover:shadow-[0_0_20px_rgba(204,255,0,0.4)] sm:min-w-36"
              >
                {t.accept}
              </button>
            </div>
          )}
        </div>

        {showPreferences && (
          <div className="rounded-lg border border-white/10 bg-white/[0.03] p-4">
            <div className="grid gap-3 md:grid-cols-2">
              <div className="rounded-md border border-white/10 bg-black/10 p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-sm font-bold text-white">{t.techTitle}</h2>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">
                      {t.techText}
                    </p>
                  </div>
                  <span className="rounded-full border border-[#ccff00]/30 px-3 py-1 text-xs font-semibold text-[#ccff00]">
                    {t.techBadge}
                  </span>
                </div>
              </div>

              <label className="cursor-pointer rounded-md border border-white/10 bg-black/10 p-4 transition-colors hover:border-[#ccff00]/30">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <span className="text-sm font-bold text-white">{t.analyticsTitle}</span>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">
                      {t.analyticsText}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={analyticsEnabled}
                    onChange={(event) => setAnalyticsEnabled(event.currentTarget.checked)}
                    className="mt-1 h-5 w-5 accent-[#ccff00]"
                  />
                </div>
              </label>
            </div>

            <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
              <a href={t.privacyHref} className="text-xs text-slate-400 underline underline-offset-4 hover:text-white sm:mr-auto">
                {t.privacyLink}
              </a>
              <button
                onClick={() => saveConsent(false)}
                className="min-h-10 rounded-md border border-white/10 px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-white/5"
              >
                {t.rejectAll}
              </button>
              <button
                onClick={() => saveConsent(analyticsEnabled)}
                className="min-h-10 rounded-md bg-[#ccff00] px-5 py-2 text-sm font-bold text-[#08090d] transition hover:bg-[#b3e600]"
              >
                {t.save}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
