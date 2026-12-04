/**
 * AI-assisted tools generated or optimized code for LogicMonitor TopologySource create and update request bodies; human developers reviewed, tested, and validated it for security and reproducibility.
 *
 * Request-body checks for create_topologysource / update_topologysource.
 *
 * A TopologySource keeps its script inside collectorAttribute (name "script"), not at the top level:
 * collectorAttribute.groovyScript holds Groovy and PowerShell text alike, collectorAttribute.scriptType is
 * "embed" (Groovy) or "powerShell", and a "property" collection method reads collectorAttribute.properties
 * (a JSON string) instead of a script. collectionMethod and collectInterval (seconds) are top-level.
 * The tool arguments are flat; this nests them. On update the existing collectorAttribute is merged in,
 * because sending a partial nested object would reset the fields left out.
 */

import { InvalidArgumentError } from '../core/error-handler.js';
import { POWERSHELL_TYPE, isPowerShellType } from './datasource-payload.js';

const ATTRIBUTE_ARGS = ['script', 'scriptType', 'properties', 'manualConnections'];

function hasText(value: unknown): boolean {
  return typeof value === 'string' && value !== '';
}

/** True when the arguments touch collectorAttribute, so an update must read the current one first. */
export function touchesCollectorAttribute(args: Record<string, any>): boolean {
  return ATTRIBUTE_ARGS.some(key => args[key] !== undefined);
}

/**
 * Build the body for POST/PATCH /setting/topologysources from the flat tool arguments.
 * existingAttribute is the current collectorAttribute (update only).
 */
export function buildTopologySourceBody(
  args: Record<string, any>,
  forCreate: boolean,
  existingAttribute?: Record<string, any>,
): Record<string, any> {
  const { script, scriptType, properties, manualConnections, ...body } = args;

  if (forCreate && body.collectionMethod === undefined) body.collectionMethod = 'script';
  const method = body.collectionMethod;

  if (forCreate) {
    if (method === 'script' && !hasText(script)) {
      throw new InvalidArgumentError('A script TopologySource needs its Groovy or PowerShell text in "script"');
    }
    if (method === 'property' && !hasText(properties)) {
      throw new InvalidArgumentError('A property TopologySource needs "properties" (a JSON array string of property-to-edge mappings)');
    }
  }

  if (touchesCollectorAttribute(args)) {
    const attribute: Record<string, any> = {
      name: 'script',
      linuxCmdline: '', linuxScript: '', windowsCmdline: '', windowsScript: '',
      groovyScript: '', properties: '', manualConnections: '',
      scriptType: 'embed',
      ...(existingAttribute ?? {}),
    };
    if (scriptType !== undefined) attribute.scriptType = isPowerShellType(scriptType) ? POWERSHELL_TYPE : scriptType;
    if (script !== undefined) attribute.groovyScript = script;
    if (properties !== undefined) attribute.properties = properties;
    if (manualConnections !== undefined) attribute.manualConnections = manualConnections;
    body.collectorAttribute = attribute;
  }
  return body;
}

/** Drop comments so a commented-out line (for example "//results['vertices'] = []") does not count as code. */
function stripComments(script: string): string {
  return script
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1')
    .replace(/^\s*#.*$/gm, '');
}

/**
 * Warnings (never refusals: a script may build its JSON dynamically) for a TopologySource script that
 * would store fine and then draw nothing. A map needs edges whose ends are ERIs; see
 * lm://knowledge/topology-sources.
 */
export function topologyScriptWarnings(script: string): string[] {
  const code = stripComments(script);
  const warnings: string[] = [];
  if (!/edges|registerEdge|generateTopology/i.test(code)) {
    warnings.push(
      'The script never mentions "edges" (or registerEdge / generateTopology). A TopologySource has to print its relationships as JSON {"edges":[{"from":..., "to":..., "type":...}]}; without them it draws nothing. If the script builds that key dynamically, ignore this. See MCP resource "lm://knowledge/topology-sources".'
    );
  }
  if (/vertices/i.test(code) && !/\bERI\b|externalResource/i.test(code)) {
    warnings.push(
      'The script prints "vertices" and never mentions an ERI (external resource ID). Vertices with ids of your own map nothing: every edge end must be an ERI that a resource or instance has registered (predef.externalResourceID). See MCP resource "lm://knowledge/topology-sources".'
    );
  }
  return warnings;
}
