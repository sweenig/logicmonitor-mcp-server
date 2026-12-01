/**
 * Request-body defaults and checks for create_datasource / update_datasource.
 *
 * collectorAttribute and autoDiscoveryConfig.method are polymorphic in LogicMonitor, discriminated by
 * their "name" (script, batchscript, ... / ad_script). A script DataSource sent without that name is
 * answered with 400 "Invalid type", and an autoDiscoveryConfig whose instanceAutoGroupMethodParams is
 * null with 500 "Database operation failure". These fill in what a stock DataSource has so that a
 * minimal definition works. On update only the discriminators and null fixes apply, because adding
 * empty script fields to a partial update would blank scripts that are already saved.
 */

import { parseJsonObject } from './coerce.js';
import { InvalidArgumentError } from '../core/error-handler.js';

const SCRIPT_METHODS = new Set(['script', 'batchscript']);
const EMPTY_SCRIPT_FIELDS = ['linuxCmdline', 'linuxScript', 'windowsCmdline', 'windowsScript'];
const EMPTY_DISCOVERY_SCRIPT_FIELDS = ['winScript', 'winCmdline', 'linuxScript', 'linuxCmdline'];

/** LogicMonitor's spelling of the PowerShell script type (collectorAttribute.scriptType and autoDiscoveryConfig.method.type). */
export const POWERSHELL_TYPE = 'powerShell';

/** True when a scriptType / method type value names PowerShell, in any case. */
export function isPowerShellType(value: unknown): boolean {
  return typeof value === 'string' && value.toLowerCase() === 'powershell';
}

function hasText(value: unknown): boolean {
  return typeof value === 'string' && value !== '';
}

function asObject(value: unknown, field: string): Record<string, any> {
  const parsed = parseJsonObject(value);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new InvalidArgumentError(`${field} must be an object`);
  }
  return { ...(parsed as Record<string, any>) };
}

/**
 * collectorAttribute with "name" defaulted from collectMethod and, for script methods on create, the unused
 * script fields set to "". PowerShell: the portal keeps the script text in groovyScript with scriptType
 * "powerShell" (capital S) and leaves windowsScript empty, so scriptType is spelled that way and a script
 * given in windowsScript is moved to groovyScript (it would otherwise not run as PowerShell).
 */
export function normalizeCollectorAttribute(attribute: unknown, collectMethod: unknown, forCreate: boolean): unknown {
  if (attribute === undefined) return attribute;
  const result = asObject(attribute, 'collectorAttribute');
  if (isPowerShellType(result.scriptType)) {
    result.scriptType = POWERSHELL_TYPE;
    if (hasText(result.windowsScript)) {
      if (hasText(result.groovyScript)) {
        throw new InvalidArgumentError('collectorAttribute has a PowerShell script in both groovyScript and windowsScript; LogicMonitor stores PowerShell in groovyScript (scriptType "powerShell"), so send it there only');
      }
      result.groovyScript = result.windowsScript;
      result.windowsScript = '';
    }
  }
  if (result.name === undefined && typeof collectMethod === 'string' && collectMethod !== '') {
    result.name = collectMethod;
  }
  if (forCreate && SCRIPT_METHODS.has(String(collectMethod))) {
    for (const field of EMPTY_SCRIPT_FIELDS) {
      if (result[field] === undefined || result[field] === null) result[field] = '';
    }
  }
  return result;
}

/**
 * autoDiscoveryConfig with instanceAutoGroupMethodParams as a string (null becomes ""), and the
 * discovery method completed when it only carries a script: name "ad_script", type "embeded" (the
 * spelling LogicMonitor uses). On create, instanceAutoGroupMethodParams and filters are defaulted too.
 */
export function normalizeAutoDiscoveryConfig(config: unknown, forCreate: boolean): unknown {
  if (config === undefined) return config;
  const result = asObject(config, 'autoDiscoveryConfig');

  const params = result.instanceAutoGroupMethodParams;
  if (params === null || (params === undefined && forCreate)) {
    result.instanceAutoGroupMethodParams = '';
  } else if (params !== undefined && typeof params !== 'string') {
    throw new InvalidArgumentError('autoDiscoveryConfig.instanceAutoGroupMethodParams must be a string (use "" for none)');
  }

  if (result.method !== undefined && result.method !== null) {
    const method = asObject(result.method, 'autoDiscoveryConfig.method');
    if (isPowerShellType(method.type)) method.type = POWERSHELL_TYPE;
    if (hasText(method.winScript)) {
      // PowerShell Active Discovery is stored in groovyScript with type "powerShell"; winScript is dropped by LogicMonitor
      if (hasText(method.groovyScript)) {
        throw new InvalidArgumentError('autoDiscoveryConfig.method has both groovyScript and winScript; LogicMonitor stores a PowerShell discovery script in groovyScript (type "powerShell"), so send it there only');
      }
      if (method.type !== undefined && method.type !== POWERSHELL_TYPE) {
        throw new InvalidArgumentError(`autoDiscoveryConfig.method.winScript cannot be stored with type "${String(method.type)}"; put a PowerShell script in groovyScript with type "powerShell"`);
      }
      method.groovyScript = method.winScript;
      method.winScript = '';
      method.type = POWERSHELL_TYPE;
    }
    for (const field of EMPTY_DISCOVERY_SCRIPT_FIELDS) {
      if (method[field] === null) method[field] = '';
    }
    const hasScript = hasText(method.groovyScript);
    if (method.name === undefined && hasScript) method.name = 'ad_script';
    if (method.name === 'ad_script' && method.type === undefined && hasScript) method.type = 'embeded';
    result.method = method;
  }

  if (result.filters === undefined && forCreate) result.filters = [];
  return result;
}

/**
 * LogicMonitor answers 400 "Invalid type" to a collectorAttribute that lacks its name, and the other
 * script fields are replaced too, so changing one field (the scriptType, say) used to mean resending the
 * whole object. Complete a partial collectorAttribute from the saved one: every field the caller leaves
 * out is copied from it, and what the caller sends wins. A different "name" is a different collection
 * method and is not merged.
 */
export function mergeCollectorAttribute(sent: Record<string, any>, saved: unknown): Record<string, any> {
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return sent;
  const current = saved as Record<string, any>;
  if (sent.name !== undefined && current.name !== undefined && sent.name !== current.name) return sent;
  return { ...current, ...sent };
}

/**
 * LogicMonitor replaces the whole autoDiscoveryConfig on update, and answers 400 when it lacks the
 * discovery method (the script) or the schedule settings, so changing one setting (adding a filter,
 * changing the interval) used to mean resending the entire script. Complete a partial config from the
 * saved one: every top-level field the caller leaves out is copied from the saved config, and the
 * discovery method is merged field by field (so a config with only filters keeps the saved script).
 * What the caller does send wins, including "filters" (the list is replaced, send [] to clear it). A
 * method with a different name than the saved one is a different discovery method and is not merged.
 */
export function mergeAutoDiscoveryConfig(sent: Record<string, any>, saved: unknown): Record<string, any> {
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return sent;
  const current = saved as Record<string, any>;
  const merged: Record<string, any> = { ...current, ...sent };
  const sentMethod = sent.method;
  const savedMethod = current.method;
  if (sentMethod && typeof sentMethod === 'object' && savedMethod && typeof savedMethod === 'object'
      && (sentMethod.name === undefined || sentMethod.name === savedMethod.name)) {
    merged.method = { ...savedMethod, ...sentMethod };
  }
  return merged;
}

/**
 * LogicMonitor replaces a datapoint with exactly what an update sends, so every field left out is
 * reset: an empty rawDataFieldName, for one, leaves a script datapoint with "uses an unknown raw
 * datapoint" and no data, and a missing originId breaks the datapoint's link to its graphs. Callers
 * copy datapoints from get_datasource, which does not show everything, or send little more than the
 * id. For each datapoint sent with an id, fill in every field it leaves out from the saved
 * datapoint with that id (this only completes the datapoints that are sent; see findDroppedDatapoints
 * for the ones that are not); what the caller does send wins (send "" to clear a field). Datapoints
 * without an id are new and are left alone. The saved datapoint's dataSourceId is not carried over,
 * an empty originId is not (that would blank the identity), and saved status display names are copied
 * without their ids.
 */
export function fillDatapointsFromSaved(sent: unknown[], saved: unknown[]): unknown[] {
  const savedById = new Map<string, Record<string, any>>();
  for (const dp of saved) {
    if (dp && typeof dp === 'object' && (dp as any).id !== undefined) savedById.set(String((dp as any).id), dp as Record<string, any>);
  }
  return sent.map(dp => {
    if (!dp || typeof dp !== 'object' || (dp as any).id === undefined) return dp;
    const current = savedById.get(String((dp as any).id));
    if (!current) return dp;
    const filled: Record<string, any> = { ...(dp as Record<string, any>) };
    for (const [key, value] of Object.entries(current)) {
      if (key === 'dataSourceId' || filled[key] !== undefined || value === undefined || value === null) continue;
      if (key === 'originId' && value === '') continue;
      filled[key] = key === 'statusDisplayNames' && Array.isArray(value)
        ? value.map((s: any) => ({ statusDisplayName: s.statusDisplayName, operator: s.operator, metricValue: s.metricValue }))
        : value;
    }
    return filled;
  });
}

/**
 * Patch mode for an update's datapoint list: the sent datapoints are changes, not the whole list. Each
 * one is matched to a saved datapoint by id, else by name, and its id is set so it is merged onto that
 * datapoint (see fillDatapointsFromSaved). Saved datapoints that are not mentioned are kept as they are
 * (sent as just their id). A sent datapoint that matches nothing is created as a new one. The result is
 * the complete list LogicMonitor expects, so nothing is dropped.
 */
export function mergeDatapointPatch(patch: unknown[], saved: unknown[]): unknown[] {
  const savedList = saved.filter(dp => dp && typeof dp === 'object' && (dp as any).id !== undefined) as Array<Record<string, any>>;
  const idOf = (dp: Record<string, any>) => String(dp.id);
  const byId = new Map(savedList.map(dp => [idOf(dp), dp]));
  const byName = new Map(savedList.filter(dp => typeof dp.name === 'string').map(dp => [dp.name as string, dp]));
  const changes = new Map<string, Record<string, any>>();
  const created: unknown[] = [];
  for (const dp of patch) {
    if (!dp || typeof dp !== 'object') { created.push(dp); continue; }
    const entry = dp as Record<string, any>;
    const match = entry.id !== undefined && entry.id !== null
      ? byId.get(String(entry.id))
      : typeof entry.name === 'string' ? byName.get(entry.name) : undefined;
    if (!match) { created.push(dp); continue; }
    changes.set(idOf(match), { ...(changes.get(idOf(match)) ?? {}), ...entry, id: match.id });
  }
  return [...savedList.map(dp => changes.get(idOf(dp)) ?? { id: dp.id }), ...created];
}

/**
 * The saved items (datapoints, config checks) that an update's list would delete. LogicMonitor replaces
 * the whole list, so a saved item whose id is not in the list is deleted. For datapoints that also
 * removes the collected history, permanently. An item sent without an id is created as a new one, so it
 * does not keep a saved item of the same name either.
 */
export function findDroppedById(sent: unknown[], saved: unknown[]): Array<{ id: unknown; name: unknown }> {
  const kept = new Set<string>();
  for (const item of sent) {
    if (item && typeof item === 'object' && (item as any).id !== undefined && (item as any).id !== null) kept.add(String((item as any).id));
  }
  const dropped: Array<{ id: unknown; name: unknown }> = [];
  for (const item of saved) {
    if (item && typeof item === 'object' && (item as any).id !== undefined && !kept.has(String((item as any).id))) {
      dropped.push({ id: (item as any).id, name: (item as any).name });
    }
  }
  return dropped;
}

/** The saved datapoints that an update's datapoint list would delete (see findDroppedById). */
export const findDroppedDatapoints = findDroppedById;

/** The saved config checks that an update's configChecks array would delete (see findDroppedById). */
export const findDroppedConfigChecks = findDroppedById;
