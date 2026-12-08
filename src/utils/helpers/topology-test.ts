/**
 * AI-assisted tools generated or optimized code for checking the output of a TopologySource script in test_topologysource; human developers reviewed, tested, and validated it for security and reproducibility.
 *
 * Parsing and checks for test_topologysource: finds the JSON a TopologySource script printed, checks every
 * edge has from, to and type, reports vertices (ends of your own invention map nothing), and compares edge
 * ends with the ERIs (external resource IDs) that resources have registered. See lm://knowledge/topology-sources.
 */

import { stripReturnHeader } from './datasource-test.js';

export interface TopologyOutput {
  /** The parsed JSON object the script printed, when one was found. */
  json?: Record<string, any>;
  /** Why no JSON object was found. */
  problem?: string;
}

function asObject(text: string): Record<string, any> | undefined {
  try {
    const value = JSON.parse(text);
    return value !== null && typeof value === 'object' && !Array.isArray(value) ? value : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Find the JSON object in a script's console output: the whole output, or the span from the first "{" to the
 * last "}", or a single line that is an object (a script that also prints log lines). An object with an
 * "edges" or "vertices" key wins over any other object.
 */
export function parseTopologyOutput(output: string): TopologyOutput {
  const text = stripReturnHeader(String(output ?? '')).trim();
  if (text === '') return { problem: 'The script printed nothing, so there are no edges to check.' };

  const candidates: Array<Record<string, any>> = [];
  const whole = asObject(text);
  if (whole) candidates.push(whole);
  const first = text.indexOf('{');
  const last = text.lastIndexOf('}');
  if (!whole && first >= 0 && last > first) {
    const span = asObject(text.slice(first, last + 1));
    if (span) candidates.push(span);
  }
  if (candidates.length === 0) {
    for (const line of text.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('{')) continue;
      const parsed = asObject(trimmed);
      if (parsed) candidates.push(parsed);
    }
  }
  const json = candidates.find(c => 'edges' in c || 'vertices' in c) ?? candidates[0];
  return json ? { json } : { problem: 'The output contains no JSON object. A TopologySource script has to print {"edges":[{"from":..., "to":..., "type":...}]}.' };
}

function present(value: unknown): boolean {
  return value !== undefined && value !== null && String(value).trim() !== '';
}

export interface EdgeCheck {
  edges: any[];
  warnings: string[];
}

/** The edges the script printed and the problems found in the JSON: no edges array, an edge without from/to/type, vertices. */
export function checkTopologyJson(json: Record<string, any>, scriptMentionsEri: boolean): EdgeCheck {
  const warnings: string[] = [];
  const raw = json.edges;
  const edges: any[] = Array.isArray(raw) ? raw : [];
  if (!Array.isArray(raw)) {
    warnings.push('The output JSON has no "edges" array. A TopologySource has to print {"edges":[{"from":..., "to":..., "type":...}]}; without edges it draws nothing.');
  } else if (edges.length === 0) {
    warnings.push('The "edges" array is empty, so nothing would be drawn. Check that the resource has the properties the script reads, and that the script found related resources.');
  }

  const incomplete: string[] = [];
  edges.forEach((edge, index) => {
    const missing = ['from', 'to', 'type'].filter(key => !present(edge?.[key]));
    if (missing.length > 0) incomplete.push(`edge ${index} lacks ${missing.join(', ')}`);
  });
  if (incomplete.length > 0) {
    const shown = incomplete.slice(0, 5).join('; ');
    warnings.push(`${incomplete.length} edge(s) lack from, to or type (${shown}${incomplete.length > 5 ? '; ...' : ''}). LogicMonitor ignores an edge without both ends and a type.`);
  }

  if (json.vertices !== undefined && !scriptMentionsEri) {
    const count = Array.isArray(json.vertices) ? json.vertices.length : undefined;
    warnings.push(`The script prints "vertices"${count !== undefined ? ` (${count})` : ''} and never mentions an ERI (external resource ID). Vertices with ids of your own map nothing: every edge end must be an ERI that a resource or instance has registered (predef.externalResourceID). See MCP resource "lm://knowledge/topology-sources".`);
  }
  return { edges, warnings };
}

/** True when script text (comments ignored by the caller) mentions an ERI. */
export function mentionsEri(script: string): boolean {
  return /\bERI\b|externalResource/i.test(script);
}

/** Every distinct edge end (from and to) as a string. */
export function edgeEnds(edges: any[]): string[] {
  const ends = new Set<string>();
  for (const edge of edges) {
    for (const key of ['from', 'to']) {
      if (present(edge?.[key])) ends.add(String(edge[key]));
    }
  }
  return [...ends];
}

/** The ERIs found in a resource's property lists: values of predef.externalResourceID (any case of the name). */
export function eriValuesFromProperties(...lists: unknown[]): string[] {
  const values: string[] = [];
  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    for (const property of list) {
      if (String(property?.name ?? '').toLowerCase() === 'predef.externalresourceid' && present(property?.value)) {
        values.push(String(property.value));
      }
    }
  }
  return values;
}
