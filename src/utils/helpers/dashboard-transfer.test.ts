// AI-assisted tools generated or optimized code for LogicMonitor dashboard export and import tests; human developers reviewed, tested, and validated it for security and reproducibility.

import { describe, it, expect } from '@jest/globals';
import { buildDashboardExport, buildWidgetsConfig, parseDashboardImport } from './dashboard-transfer.js';

const dashboard = {
  id: 5392, groupId: 562, name: 'Santa', fullName: 'WEE/Santa', description: 'd', sharable: true,
  widgetTokens: [
    { type: 'inherit', name: 'defaultResourceGroup', value: 'x', inheritList: [{ fullpath: 'WEE', value: 'x' }] },
    { type: 'owned', name: 'mine', value: 'v' },
  ],
  defaultDashboardFilters: { defaultDashboardFilterDetails: [] },
  widgetsConfig: { '2': { col: 5, sizex: 2, row: 1, sizey: 3 } },
};
const widget = {
  id: 2, name: 'Presents', type: 'bigNumber', dashboardId: 5392, lastUpdatedOn: 1, lastUpdatedBy: 'a', userPermission: 'write',
  bigNumberInfo: { dataPoints: [{ dataSourceId: 9, dataPointId: 8, dataSourceFullName: 'Santa Tracker (Santa_Tracker)', dataPointName: 'p' }] },
};

describe('buildDashboardExport', () => {
  it('writes the UI export shape with no ids and the position inside each widget', () => {
    const { file, warnings } = buildDashboardExport(dashboard, [widget]);
    expect(file.type).toBe('dashboard');
    expect(file.widgetsConfigVersion).toBe(2);
    expect(file).not.toHaveProperty('widgetsConfig');
    expect(file.widgets[0].position).toEqual({ col: 5, row: 1, sizex: 2, sizey: 3 });
    expect(file.widgets[0].config.version).toBe(2);
    expect(warnings).toEqual([]);
    const text = JSON.stringify(file);
    for (const key of ['"id"', 'dashboardId', 'dataSourceId', 'dataPointId', 'lastUpdated', 'userPermission']) expect(text).not.toContain(key);
    expect(text).toContain('Santa Tracker (Santa_Tracker)');
  });

  it('drops ids and derived fields the UI export leaves out, at any depth', () => {
    const rich = {
      id: 3, name: 'G', type: 'cgraph',
      graphInfo: { dataPoints: [{ customGraphId: 18631, dataPointName: 'p' }] },
      filters: { host: '*' }, parsedFilters: { host: '*' },
      mapPoints: [{ type: 'device', deviceDisplayName: 'x', hasLocation: true }],
    };
    const { config } = buildDashboardExport(dashboard, [rich]).file.widgets[0];
    expect(config.graphInfo.dataPoints[0]).toEqual({ dataPointName: 'p' });
    expect(config).not.toHaveProperty('parsedFilters');
    expect(config.filters).toEqual({ host: '*' });
    expect(config.mapPoints[0]).toEqual({ type: 'device', deviceDisplayName: 'x' });
  });

  it('keeps own tokens, drops inherited ones and their inheritList', () => {
    expect(buildDashboardExport(dashboard, []).file.widgetTokens).toEqual([{ type: 'owned', name: 'mine', value: 'v' }]);
  });

  it('sorts widgets by id and warns about a widget with no position and about a saved map id', () => {
    const map = { id: 1, name: 'Map', type: 'savedMap', savedMapId: 2, savedMapName: 'SANTA' };
    const { file, warnings } = buildDashboardExport(dashboard, [widget, map]);
    expect(file.widgets.map(w => w.config.name)).toEqual(['Map', 'Presents']);
    expect(warnings.some(w => /no position/.test(w))).toBe(true);
    expect(warnings.some(w => /savedMapId 2/.test(w))).toBe(true);
    expect(file.widgets[0].config.savedMapId).toBe(2);
  });
});

describe('parseDashboardImport', () => {
  const file = { type: 'dashboard', name: 'N', widgets: [{ position: { col: 1, row: 1, sizex: 2, sizey: 2 }, config: { name: 'W', type: 'html' } }] };

  it('accepts an object or JSON text, including a byte order mark', () => {
    expect(parseDashboardImport(file).widgets).toHaveLength(1);
    expect(parseDashboardImport('﻿' + JSON.stringify(file)).dashboard.name).toBe('N');
  });

  it('defaults the optional top-level fields', () => {
    const { dashboard: d } = parseDashboardImport(file);
    expect(d).toEqual({ name: 'N', description: '', widgetTokens: [], defaultDashboardFilters: { defaultDashboardFilterDetails: [] }, overwriteGroupFields: false });
  });

  it.each([
    ['not json', 'not valid JSON'],
    [[], 'JSON object'],
    [{ ...file, type: 'report' }, '"report" export'],
    [{ ...file, name: '' }, 'no name'],
    [{ ...file, widgets: undefined }, 'no widgets list'],
    [{ ...file, widgets: [{ position: file.widgets[0].position, config: { name: 'W' } }] }, 'Widget 1 has no config'],
    [{ ...file, widgets: [{ position: { col: 1 }, config: { name: 'W', type: 'html' } }] }, 'no position'],
  ])('rejects a bad file (%#)', (input, message) => {
    expect(() => parseDashboardImport(input)).toThrow(message as string);
  });
});

describe('buildWidgetsConfig', () => {
  it('keys positions by the new widget id', () => {
    expect(buildWidgetsConfig([{ id: 7, position: { col: 1, row: 2, sizex: 3, sizey: 4 } }])).toEqual({ '7': { col: 1, row: 2, sizex: 3, sizey: 4 } });
  });
});
