import results from '../../benchmarks/clickhouse-orderby/risultati.json';
import type { ChLang } from './ch-lang';

export const { environment } = results;
const { layouts } = results;
export const tables = [layouts.tempo_poi_tenant, layouts.tenant_poi_tempo] as const;
const day = "ts >= '2026-03-10 00:00:00' AND ts < '2026-03-11 00:00:00'";
const tenant = "tenant = 'tenant_042'";

export function benchmarkFor(lang: ChLang) {
  const en = lang === 'en';
  const nf = new Intl.NumberFormat(en ? 'en-GB' : 'it-IT', { useGrouping: 'always' });
  const format = nf.format;
  const [dateFirst, tenantFirst] = tables.map(table => table.queries);
  const ms = (query: { median_ms: number }) => format(query.median_ms) + ' ms';
  const filters = [
    {
      key: 'tenant_e_intervallo', slug: 'tenant-day', label: en ? 'Tenant and day' : 'Cliente e giorno', sql: `${tenant} AND ${day}`,
      note: en
        ? `With the tenant first, median query time drops from ${ms(dateFirst.tenant_e_intervallo)} to ${ms(tenantFirst.tenant_e_intervallo)}. Try “Day only” to see the result flip.`
        : `Con il cliente al primo posto, il tempo mediano scende da ${ms(dateFirst.tenant_e_intervallo)} a ${ms(tenantFirst.tenant_e_intervallo)}. Scegli «Solo giorno» e il vantaggio si inverte.`,
    },
    {
      key: 'solo_tenant', slug: 'tenant', label: en ? 'Tenant only' : 'Solo cliente', sql: tenant,
      note: en
        ? `To find one tenant’s full history, ClickHouse scans the entire table if the date comes first. Sorting by tenant first cuts the median from ${ms(dateFirst.solo_tenant)} to ${ms(tenantFirst.solo_tenant)}.`
        : `Per cercare lo storico di un cliente, ClickHouse legge tutta la tabella se la data viene prima. Ordinando per cliente, la mediana scende da ${ms(dateFirst.solo_tenant)} a ${ms(tenantFirst.solo_tenant)}.`,
    },
    {
      key: 'solo_intervallo', slug: 'day', label: en ? 'Day only' : 'Solo giorno', sql: day,
      note: en
        ? `For a daily report across all tenants, sorting by date first reads fewer rows. Median query time is ${ms(dateFirst.solo_intervallo)} compared with ${ms(tenantFirst.solo_intervallo)}.`
        : `Se il report riguarda tutti i clienti di un giorno, conviene ordinare per data. La mediana è di ${ms(dateFirst.solo_intervallo)} contro ${ms(tenantFirst.solo_intervallo)}.`,
    },
  ] as const;
  return { format, filters };
}
