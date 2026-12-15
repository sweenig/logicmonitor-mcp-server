/**
 * Helpers that keep tool responses small: nested field selection (dot paths in `fields`, which the
 * LogicMonitor API turns into `{}`), a row cap for widget data, and a text cap for script output.
 */

/**
 * Split a `fields` list into what to ask the API for and what to keep afterwards. A dot path such as
 * "dataPoints.id,dataPoints.name" is requested as its top-level field ("dataPoints") and projected
 * locally. A list without dot paths (or "*") is passed through unchanged.
 */
export function planNestedFields(fields?: string): { apiFields?: string; paths?: string[] } {
  if (!fields || !fields.includes('.')) return { apiFields: fields };
  const paths = fields.split(',').map(f => f.trim()).filter(Boolean);
  const top = [...new Set(paths.map(p => p.split('.')[0]))];
  return { apiFields: top.join(','), paths };
}

function merge(src: any, segments: string[], dst: any): any {
  if (segments.length === 0) return src;
  if (Array.isArray(src)) {
    const existing: any[] = Array.isArray(dst) ? dst : [];
    return src.map((item, i) => merge(item, segments, existing[i]));
  }
  if (src === null || typeof src !== 'object') return src;
  const [head, ...rest] = segments;
  if (!(head in src)) return dst;
  return { ...(dst ?? {}), [head]: merge(src[head], rest, dst?.[head]) };
}

/** Keep only the given dot paths of one object; arrays along a path are projected item by item. */
export function projectPaths(obj: any, paths: string[]): any {
  if (obj === null || typeof obj !== 'object') return obj;
  let out: any = {};
  for (const path of paths) out = merge(obj, path.split('.'), out);
  return out;
}

/** Apply a nested-fields projection to a single object or to the items of a list response. */
export function projectResult(result: any, paths?: string[]): any {
  if (!paths || result === null || typeof result !== 'object') return result;
  if (Array.isArray(result.items)) return { ...result, items: result.items.map((item: any) => projectPaths(item, paths)) };
  return projectPaths(result, paths);
}

/** Deepest level of nesting looked at for long lists (graph lines sit at lines[].data, four levels down is plenty). */
const MAX_CAP_DEPTH = 6;

/** Longest array in a response, found at most MAX_CAP_DEPTH levels down, including arrays inside arrays. */
function longestArrayLength(value: any, depth = MAX_CAP_DEPTH): number {
  if (value === null || typeof value !== 'object' || depth === 0) return 0;
  if (Array.isArray(value)) {
    return Math.max(value.length, ...value.map(item => longestArrayLength(item, depth - 1)));
  }
  return Math.max(0, ...Object.values(value).map(child => longestArrayLength(child, depth - 1)));
}

export interface RowCap {
  value: any;
  /** Present when rows were left out: the list with the most entries before the cut. */
  truncated?: { path: string; total: number; returned: number };
  /** Every list that was cut, one entry per path (an array inside a list is reported once as "lines[].data"). */
  allTruncated?: Array<{ path: string; total: number; returned: number }>;
}

/**
 * Keep the first `maxRows` entries of every list in a widget's data (table rows, series points, graph
 * line data, gauge history), including lists inside lists, and report each list that was cut. Responses
 * whose arrays are all within the limit come back untouched.
 */
export function capRows(data: any, maxRows: number): RowCap {
  const cuts = new Map<string, { path: string; total: number; returned: number }>();
  const walk = (value: any, path: string, depth: number): any => {
    if (value === null || typeof value !== 'object' || depth === 0) return value;
    if (Array.isArray(value)) {
      const kept = value.length > maxRows ? value.slice(0, maxRows) : value;
      if (value.length > maxRows) {
        const shown = path || '(root)';
        const seen = cuts.get(shown);
        cuts.set(shown, { path: shown, total: Math.max(seen?.total ?? 0, value.length), returned: maxRows });
      }
      return kept.map(item => walk(item, `${path}[]`, depth - 1));
    }
    const out: any = {};
    for (const [key, child] of Object.entries(value)) out[key] = walk(child, path ? `${path}.${key}` : key, depth - 1);
    return out;
  };
  const value = walk(data, '', MAX_CAP_DEPTH);
  if (cuts.size === 0) return { value: data };
  const allTruncated = [...cuts.values()].sort((x, y) => y.total - x.total);
  return { value, truncated: allTruncated[0], allTruncated };
}

/**
 * Keep as many entries of each list in a widget's data as fit in maxChars (pretty-printed, as sent),
 * and at least one. For when the row count is not given and a row can be anywhere from 50 to 2,000 characters.
 */
export function capRowsToSize(data: any, maxChars: number): RowCap {
  const size = (value: unknown) => JSON.stringify(value, null, 2).length;
  if (size(data) <= maxChars) return { value: data };
  let lo = 1;
  let hi = longestArrayLength(data);
  if (hi <= 1) return { value: data };
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (size(capRows(data, mid).value) <= maxChars) lo = mid;
    else hi = mid - 1;
  }
  return capRows(data, lo);
}

/**
 * A graph line's data starts with the string "No Data" while its datapoint has no history. Leave those
 * leading samples out and report them as `leadingNoData`, so a row cap applies to real values. The shared
 * `timestamps` list loses the samples before the first real value on any line; a line that starts later than
 * that keeps `dataStartsAtTimestampIndex` (data[i] is at timestamps[i + that]). Trailing and interior "No Data"
 * stay. Data without lines, or without a real value anywhere, comes back untouched.
 */
export function trimLeadingNoData(data: any): any {
  if (!data || typeof data !== 'object' || !Array.isArray(data.lines)) return data;
  const leading = (line: any): number => {
    if (!line || !Array.isArray(line.data)) return 0;
    const i = line.data.findIndex((v: unknown) => v !== 'No Data');
    return i === -1 ? line.data.length : i;
  };
  const counts: number[] = data.lines.map(leading);
  const withValues = data.lines.filter((l: any) => Array.isArray(l?.data) && l.data.some((v: unknown) => v !== 'No Data'));
  if (counts.every(c => c === 0) || withValues.length === 0) return data;
  const common = Math.min(...withValues.map(leading));
  const lines = data.lines.map((line: any, i: number) => {
    if (counts[i] === 0) return line;
    const extra = withValues.includes(line) ? counts[i] - common : 0;
    return {
      ...line,
      leadingNoData: counts[i],
      ...(extra > 0 ? { dataStartsAtTimestampIndex: extra } : {}),
      data: line.data.slice(counts[i]),
    };
  });
  const out: any = { ...data, lines };
  if (common > 0 && Array.isArray(data.timestamps)) out.timestamps = data.timestamps.slice(common);
  return out;
}

/** Cut text to maxChars and say how much was left out. */
export function capText(text: string, maxChars: number): { text: string; omitted: number } {
  if (text.length <= maxChars) return { text, omitted: 0 };
  return { text: text.slice(0, maxChars), omitted: text.length - maxChars };
}

/** A user's roles as {id, name}: the full role objects carry every privilege and dwarf the rest of the user. */
export function compactRoles(roles: any): any {
  if (!Array.isArray(roles)) return roles;
  return roles.map(role => (role && typeof role === 'object' ? { id: role.id, name: role.name } : role));
}
