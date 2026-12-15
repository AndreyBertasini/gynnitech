/// <reference path="../.astro/types.d.ts" />
/// <reference types="astro/client" />

declare namespace App {
  interface Locals {
    // (3s support removed)
  }
}

declare module 'sql.js' {
  export type SqlValue = string | number | Uint8Array | null;

  export interface QueryExecResult {
    columns: string[];
    values: SqlValue[][];
  }

  export interface Database {
    run(sql: string): void;
    exec(sql: string): QueryExecResult[];
    close(): void;
  }

  export interface SqlJsStatic {
    Database: new () => Database;
  }

  export interface SqlJsConfig {
    locateFile?: (file: string) => string;
  }

  export default function initSqlJs(config?: SqlJsConfig): Promise<SqlJsStatic>;
}

type GoogleConsentValue = 'granted' | 'denied';

type GoogleConsentState = {
  ad_storage?: GoogleConsentValue;
  ad_user_data?: GoogleConsentValue;
  ad_personalization?: GoogleConsentValue;
  analytics_storage?: GoogleConsentValue;
};

type GinnyTechGtag = {
  (command: 'consent', action: 'default' | 'update', consent: GoogleConsentState): void;
  (command: 'js', date: Date): void;
  (command: 'config', measurementId: string): void;
  (command: 'event', name: string, params?: Record<string, string | number | boolean>): void;
};

interface Window {
  dataLayer?: unknown[];
  gtag?: GinnyTechGtag;
  __ginnytechGaLoaded?: boolean;
  /** Il consenso analytics è stato negato o revocato in questa pagina: trackEvent non invia e non accoda. */
  __ginnytechConsentRevoked?: boolean;
  /** Eventi GA4 raccolti dopo il consenso ma prima che GA parta (idle, fino a ~3 s). Massimo 20. */
  __ginnytechEventQueue?: Array<[string, Record<string, string | number | boolean>]>;
  /** Il listener dei click (src/scripts/track-clicks.ts) è già registrato: evita il doppio conteggio. */
  __ginnytechTrackClicks?: boolean;
  ginnytechOpenCookiePreferences?: () => void;
}

declare module 'sql.js/dist/sql-wasm.wasm?url' {
  const url: string;
  export default url;
}
