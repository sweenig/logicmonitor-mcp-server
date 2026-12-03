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
