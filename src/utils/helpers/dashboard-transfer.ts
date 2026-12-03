// AI-assisted tools generated or optimized code for LogicMonitor dashboard export and import; human developers reviewed, tested, and validated it for security and reproducibility.

/**
 * Converts a dashboard and its widgets between the REST API shape and the file format the
 * LogicMonitor UI writes on "Export" (checked against a UI export of a real dashboard):
 *
 *   { santabaRelease, defaultDashboardFilters, widgetTokens, name, description, overwriteGroupFields,
 *     widgetsConfigVersion: 2, type: "dashboard", version: 2, tenantIdentifier,
 *     effectiveTenantIdentifier, widgets: [{ position: {col,row,sizex,sizey}, config: {...} }] }
 *
 * The file has no ids and no top-level widgetsConfig: layout is each widget's `position`, and data
 * is referred to by name (dataSourceFullName, deviceDisplayName, ...), so it is portable.
 */

/** The santabaRelease the UI wrote in the export this format was checked against. */
export const EXPORT_SANTABA_RELEASE = 248;

/**
 * Keys that only mean something on the portal that issued them, or that LogicMonitor derives
 * on read (parsedFilters is filters, parsed; hasLocation is looked up); the UI export leaves
 * them all out. Removed at any depth.
 */
const PORTAL_KEYS = new Set([
  'id', 'dashboardId', 'dataSourceId', 'dataPointId', 'deviceId', 'deviceGroupId', 'instanceId', 'customGraphId',
  'lastUpdatedOn', 'lastUpdatedBy', 'userPermission',
  'parsedFilters', 'hasLocation',
]);

/** Widget-config keys that are ids of other portal objects but that the UI export keeps. */
const KEPT_PORTAL_REFERENCES: Record<string, string> = {
  savedMapId: 'savedMapName',
};

export interface WidgetPosition {
  col: number;
  row: number;
  sizex: number;
  sizey: number;
}

export interface ExportedWidget {
  position: WidgetPosition;
  config: Record<string, any>;
}

export interface DashboardExport {
  santabaRelease: number;
  defaultDashboardFilters: { defaultDashboardFilterDetails: any[] };
  widgetTokens: any[];
  name: string;
  description: string;
  overwriteGroupFields: boolean;
  widgetsConfigVersion: number;
  type: 'dashboard';
  version: number;
  tenantIdentifier: string;
  effectiveTenantIdentifier: string;
  widgets: ExportedWidget[];
}

function stripPortalKeys(value: any): any {
  if (Array.isArray(value)) return value.map(stripPortalKeys);
  if (value && typeof value === 'object') {
    const out: Record<string, any> = {};
    for (const [key, inner] of Object.entries(value)) {
      if (PORTAL_KEYS.has(key)) continue;
      out[key] = stripPortalKeys(inner);
    }
    return out;
  }
  return value;
}

function positionOf(widgetsConfig: any, widgetId: number): WidgetPosition | undefined {
  const entry = widgetsConfig?.[String(widgetId)];
  if (!entry || typeof entry !== 'object') return undefined;
  const { col, row, sizex, sizey } = entry;
  if ([col, row, sizex, sizey].some(n => typeof n !== 'number')) return undefined;
  return { col, row, sizex, sizey };
}

/**
 * Builds the export file from a dashboard (as get_dashboard returns it) and its full widgets
 * (as get_widget returns them). `warnings` lists what the file cannot carry across portals.
 */
export function buildDashboardExport(dashboard: any, widgets: any[]): { file: DashboardExport; warnings: string[] } {
  const warnings: string[] = [];
  const sorted = [...widgets].sort((a, b) => (a.id ?? 0) - (b.id ?? 0));

  const exported: ExportedWidget[] = [];
  for (const widget of sorted) {
    const position = positionOf(dashboard.widgetsConfig, widget.id);
    if (!position) {
      warnings.push(`Widget "${widget.name}" (${widget.id}) has no position in the dashboard layout; it is exported at the top left (col 1, row 1, 3 x 3).`);
    }
    const config: Record<string, any> = stripPortalKeys(widget);
    config.version = 2;
    for (const [idKey, nameKey] of Object.entries(KEPT_PORTAL_REFERENCES)) {
      if (config[idKey] !== undefined) {
        warnings.push(`Widget "${widget.name}" refers to ${idKey} ${config[idKey]} (${config[nameKey] ?? 'unnamed'}); that id belongs to this portal and may not exist on the target portal, so check the widget after import.`);
      }
    }
    exported.push({ position: position ?? { col: 1, row: 1, sizex: 3, sizey: 3 }, config });
  }

  // The UI export keeps tokens you defined and drops the ones a dashboard group hands down ("inherit")
  const widgetTokens = (dashboard.widgetTokens ?? [])
    .filter((token: any) => token?.type !== 'inherit')
    .map(({ inheritList: _inheritList, ...token }: any) => token);

  const file: DashboardExport = {
    santabaRelease: EXPORT_SANTABA_RELEASE,
    defaultDashboardFilters: dashboard.defaultDashboardFilters ?? { defaultDashboardFilterDetails: [] },
    widgetTokens,
    name: dashboard.name,
    description: dashboard.description ?? '',
    overwriteGroupFields: dashboard.overwriteGroupFields ?? false,
    widgetsConfigVersion: 2,
    type: 'dashboard',
    version: 2,
    tenantIdentifier: dashboard.tenantIdentifier ?? '',
    effectiveTenantIdentifier: dashboard.effectiveTenantIdentifier ?? '',
    widgets: exported,
  };
  return { file, warnings };
}

export interface ParsedDashboardImport {
  dashboard: {
    name: string;
    description: string;
    widgetTokens: any[];
    defaultDashboardFilters: { defaultDashboardFilterDetails: any[] };
    overwriteGroupFields: boolean;
  };
  widgets: ExportedWidget[];
}

/** Reads and validates an export file (an object, or its JSON text). Throws a plain Error naming the problem. */
export function parseDashboardImport(input: unknown): ParsedDashboardImport {
  let file: any = input;
  if (typeof input === 'string') {
    try {
      // The UI writes a byte order mark on some platforms
      file = JSON.parse(input.replace(/^﻿/, ''));
    } catch (error) {
      throw new Error(`The dashboard file is not valid JSON: ${(error as Error).message}`);
    }
  }
  if (!file || typeof file !== 'object' || Array.isArray(file)) {
    throw new Error('The dashboard file must be a JSON object exported from LogicMonitor.');
  }
  if (file.type !== undefined && file.type !== 'dashboard') {
    throw new Error(`The file is a "${file.type}" export, not a dashboard export.`);
  }
  if (typeof file.name !== 'string' || !file.name.trim()) {
    throw new Error('The dashboard file has no name.');
  }
  if (!Array.isArray(file.widgets)) {
    throw new Error('The dashboard file has no widgets list.');
  }
  file.widgets.forEach((widget: any, index: number) => {
    const config = widget?.config;
    if (!config || typeof config !== 'object' || typeof config.type !== 'string' || typeof config.name !== 'string') {
      throw new Error(`Widget ${index + 1} has no config with a name and a type.`);
    }
    const position = widget.position;
    if (!position || [position.col, position.row, position.sizex, position.sizey].some((n: unknown) => typeof n !== 'number')) {
      throw new Error(`Widget ${index + 1} ("${config.name}") has no position with numeric col, row, sizex and sizey.`);
    }
  });

  return {
    dashboard: {
      name: file.name,
      description: file.description ?? '',
      widgetTokens: Array.isArray(file.widgetTokens) ? file.widgetTokens : [],
      defaultDashboardFilters: file.defaultDashboardFilters ?? { defaultDashboardFilterDetails: [] },
      overwriteGroupFields: file.overwriteGroupFields === true,
    },
    widgets: file.widgets.map((widget: any) => ({
      position: {
        col: widget.position.col,
        row: widget.position.row,
        sizex: widget.position.sizex,
        sizey: widget.position.sizey,
      },
      config: widget.config,
    })),
  };
}

/** The widgetsConfig to PUT once the widgets exist: new widget id -> position. */
export function buildWidgetsConfig(created: Array<{ id: number; position: WidgetPosition }>): Record<string, WidgetPosition> {
  const config: Record<string, WidgetPosition> = {};
  for (const { id, position } of created) config[String(id)] = position;
  return config;
}
