// AI-assisted tools generated or optimized code for a LogicMonitor alert filter checker; human developers reviewed, tested, and validated it for security and reproducibility.

/**
 * Checks and rewrites the filter sent to list_alerts so that a filter that cannot match
 * is fixed or refused instead of silently returning an empty list.
 */

import { InvalidArgumentError } from '../core/error-handler.js';

const SEVERITY_WORDS: Record<string, string> = {
  critical: '4',
  error: '3',
  warn: '2',
  warning: '2',
};

const SPLIT_CLAUSES = /( {0,10}(?:,|\|\|) {0,10})/;
const CLAUSE = /^ *([A-Za-z_][\w.]*) *(!?[:~]|[<>]:?|!~) *(.*?) *$/;

function isSeparator(part: string): boolean {
  return /^ *(?:,|\|\|) *$/.test(part);
}

function unquote(value: string): string {
  const v = value.trim();
  return v.length >= 2 && v.startsWith('"') && v.endsWith('"') ? v.slice(1, -1) : v;
}

function clauses(filter: string): { property: string; operator: string; value: string; raw: string }[] {
  const out: { property: string; operator: string; value: string; raw: string }[] = [];
  for (const part of filter.split(SPLIT_CLAUSES)) {
    if (isSeparator(part)) continue;
    const m = part.match(CLAUSE);
    if (m) out.push({ property: m[1], operator: m[2], value: m[3], raw: part });
  }
  return out;
}

/**
 * Rewrites severity words to their numbers (critical = 4, error = 3, warn/warning = 2) and
 * throws for a severity value that is neither, or for a resourceId / monitorObjectId filter
 * (the alert endpoint never matches either).
 */
export function normalizeAlertFilter(filter: string | undefined): string | undefined {
  if (!filter) return filter;

  return filter
    .split(SPLIT_CLAUSES)
    .map((part) => {
      if (isSeparator(part)) return part;
      const m = part.match(CLAUSE);
      if (!m) return part;
      const [, property, operator, value] = m;

      if (property === 'resourceId' || property === 'monitorObjectId') {
        throw new InvalidArgumentError(
          `list_alerts cannot filter on ${property}: the LogicMonitor alert endpoint matches nothing for it, ` +
          'so the result would be empty whatever the alerts are. ' +
          'Filter on monitorObjectName (the device name, for example monitorObjectName:"web01" or monitorObjectName~"*web*") ' +
          'or on monitorObjectGroups to scope to a device group.',
        );
      }

      if (property === 'severity') {
        const values = value.split('|').map((v) => {
          const bare = unquote(v);
          if (/^\d+$/.test(bare)) return v.trim();
          const mapped = SEVERITY_WORDS[bare.toLowerCase()];
          if (!mapped) {
            throw new InvalidArgumentError(
              `list_alerts cannot filter on severity "${bare}": severity is a number, 2 = warning, 3 = error, 4 = critical ` +
              '(the words critical, error and warn are also accepted). Example: severity:4.',
            );
          }
          return v.trim().startsWith('"') ? `"${mapped}"` : mapped;
        });
        return `${property}${operator}${values.join('|')}`;
      }

      return part;
    })
    .join('');
}

/** The resourceTemplateName values a filter uses (without quotes, ORed values split), or [] when it has none. */
export function resourceTemplateNameValues(filter: string | undefined): string[] {
  if (!filter) return [];
  const out: string[] = [];
  for (const c of clauses(filter)) {
    if (c.property !== 'resourceTemplateName') continue;
    for (const v of c.value.split('|')) out.push(unquote(v));
  }
  return out;
}

/**
 * The hint for an empty result whose filter uses resourceTemplateName. `displayName` is the
 * DataSource display name looked up from the internal name, when it was found and differs.
 */
export function resourceTemplateNameHint(values: string[], displayName?: string): string {
  const base =
    'No alerts matched, and the filter uses resourceTemplateName. An alert carries the DataSource DISPLAY name in ' +
    'resourceTemplateName (for example "LogicMonitor Portal Group Standard"), not its internal name ' +
    '(for example "LogicMonitor_Portal_Group_Standard"), so an internal name matches nothing. ';
  if (displayName) {
    return `${base}Found the DataSource display name "${displayName}": use resourceTemplateName:"${displayName}", ` +
      `or resourceTemplateName~"*${displayName}*".`;
  }
  const sample = values.find((v) => v) ?? 'part of the name';
  const part = sample.replace(/\*/g, '').replace(/_/g, ' ');
  return `${base}Try resourceTemplateName~"*${part || 'part of the name'}*", using a part of the display name.`;
}

/** A negative total (a known LogicMonitor quirk, seen as -2 on a one-item page) is replaced by the item count and a note. */
export function withoutNegativeTotal<T extends { total?: number; items?: unknown[] }>(result: T): T & { count?: number; totalNote?: string } {
  if (typeof result?.total !== 'number' || result.total >= 0) return result;
  const { total: _total, ...rest } = result;
  return {
    ...(rest as T),
    count: Array.isArray(result.items) ? result.items.length : 0,
    totalNote:
      'LogicMonitor returned a negative total for this page, which is a known upstream quirk and not an error; ' +
      '"count" is the number of items in this page. Page with offset/size, or use autoPaginate, to get every alert.',
  };
}
