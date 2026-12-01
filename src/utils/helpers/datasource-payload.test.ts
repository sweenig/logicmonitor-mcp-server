import { describe, it, expect } from '@jest/globals';
import { normalizeCollectorAttribute, normalizeAutoDiscoveryConfig, mergeAutoDiscoveryConfig, mergeCollectorAttribute, isPowerShellType, fillDatapointsFromSaved, findDroppedDatapoints, findDroppedConfigChecks } from './datasource-payload.js';

describe('normalizeCollectorAttribute', () => {
  it('defaults name from collectMethod and the unused script fields to "" on create', () => {
    expect(normalizeCollectorAttribute({ scriptType: 'embed', groovyScript: 'x' }, 'script', true)).toEqual({
      scriptType: 'embed', groovyScript: 'x', name: 'script',
      linuxCmdline: '', linuxScript: '', windowsCmdline: '', windowsScript: '',
    });
  });

  it('keeps given values, turns null into "" and does not touch other methods', () => {
    expect(normalizeCollectorAttribute({ name: 'batchscript', linuxScript: 'ls', windowsScript: null }, 'batchscript', true))
      .toEqual({ name: 'batchscript', linuxScript: 'ls', windowsScript: '', linuxCmdline: '', windowsCmdline: '' });
    expect(normalizeCollectorAttribute({ oid: '1.3' }, 'snmp', true)).toEqual({ oid: '1.3', name: 'snmp' });
  });

  it('on update only sets the name, so saved scripts are not blanked', () => {
    expect(normalizeCollectorAttribute({ groovyScript: 'y' }, 'script', false)).toEqual({ groovyScript: 'y', name: 'script' });
    expect(normalizeCollectorAttribute({ groovyScript: 'y' }, undefined, false)).toEqual({ groovyScript: 'y' });
  });

  it('accepts a JSON string, passes undefined through and rejects non-objects', () => {
    expect(normalizeCollectorAttribute('{"groovyScript":"y"}', 'script', false)).toEqual({ groovyScript: 'y', name: 'script' });
    expect(normalizeCollectorAttribute(undefined, 'script', true)).toBeUndefined();
    expect(() => normalizeCollectorAttribute([1], 'script', true)).toThrow('collectorAttribute must be an object');
  });
});

describe('normalizeAutoDiscoveryConfig', () => {
  it('turns null instanceAutoGroupMethodParams into "" and completes a script-only method', () => {
    expect(normalizeAutoDiscoveryConfig({ instanceAutoGroupMethodParams: null, method: { groovyScript: 'println 1' } }, true)).toEqual({
      instanceAutoGroupMethodParams: '',
      method: { groovyScript: 'println 1', name: 'ad_script', type: 'embeded' },
      filters: [],
    });
  });

  it('defaults a missing instanceAutoGroupMethodParams on create but not on update', () => {
    expect(normalizeAutoDiscoveryConfig({}, true)).toEqual({ instanceAutoGroupMethodParams: '', filters: [] });
    expect(normalizeAutoDiscoveryConfig({ scheduleInterval: 15 }, false)).toEqual({ scheduleInterval: 15 });
    expect(normalizeAutoDiscoveryConfig({ instanceAutoGroupMethodParams: null }, false)).toEqual({ instanceAutoGroupMethodParams: '' });
  });

  it('keeps explicit values', () => {
    const config = { instanceAutoGroupMethodParams: 'p', filters: [{ attribute: 'a' }], method: { name: 'ad_script', type: 'file', groovyScript: 'x' } };
    expect(normalizeAutoDiscoveryConfig(config, true)).toEqual(config);
  });

  it('validates the shape', () => {
    expect(() => normalizeAutoDiscoveryConfig('nope', true)).toThrow('autoDiscoveryConfig must be an object');
    expect(() => normalizeAutoDiscoveryConfig({ instanceAutoGroupMethodParams: 5 }, true)).toThrow('must be a string');
    expect(() => normalizeAutoDiscoveryConfig({ method: 'x' }, true)).toThrow('autoDiscoveryConfig.method must be an object');
  });
});

describe('mergeAutoDiscoveryConfig', () => {
  const saved = {
    scheduleInterval: 60, deleteInactiveInstance: true, instanceAutoGroupMethodParams: '', filters: [{ attribute: 'old' }],
    method: { name: 'ad_script', type: 'embeded', groovyScript: 'println 1', winScript: null },
  };

  it('keeps the saved script and settings when only filters are sent', () => {
    const filters = [{ attribute: '##WILDALIAS##', operation: 'NotEqual', value: 'x' }];
    expect(mergeAutoDiscoveryConfig({ filters }, saved)).toEqual({ ...saved, filters });
  });

  it('merges the method field by field and lets what is sent win', () => {
    expect(mergeAutoDiscoveryConfig({ scheduleInterval: 15, method: { groovyScript: 'println 2' } }, saved)).toEqual({
      ...saved, scheduleInterval: 15, method: { ...saved.method, groovyScript: 'println 2' },
    });
  });

  it('replaces filters, so [] clears them', () => {
    expect(mergeAutoDiscoveryConfig({ filters: [] }, saved).filters).toEqual([]);
  });

  it('does not merge a method of a different name', () => {
    const method = { name: 'wmi', foo: 1 };
    expect(mergeAutoDiscoveryConfig({ method }, saved).method).toEqual(method);
  });

  it('returns what was sent when nothing is saved', () => {
    expect(mergeAutoDiscoveryConfig({ filters: [] }, null)).toEqual({ filters: [] });
  });
});

describe('fillDatapointsFromSaved', () => {
  const saved = [
    {
      id: 1, dataSourceId: 9, name: 'a', rawDataFieldName: 'output', alertExpr: '> 0', alertBody: 'saved body', originId: 'origin-a',
      statusDisplayNames: [{ id: 7, datapointId: 1, statusDisplayName: 'OK', operator: 'EQ', metricValue: '0' }],
    },
    { id: 2, name: 'b', rawDataFieldName: 'output', originId: '' },
  ];

  it('fills in every field a datapoint with an id leaves out, without dataSourceId or status display name ids', () => {
    expect(fillDatapointsFromSaved([{ id: 1, name: 'a' }], saved)).toEqual([{
      id: 1, name: 'a', rawDataFieldName: 'output', alertExpr: '> 0', alertBody: 'saved body', originId: 'origin-a',
      statusDisplayNames: [{ statusDisplayName: 'OK', operator: 'EQ', metricValue: '0' }],
    }]);
  });

  it('lets what is sent win, including "" and an empty list to clear a field', () => {
    expect(fillDatapointsFromSaved([{ id: 1, name: 'a', alertExpr: '', statusDisplayNames: [], originId: 'mine' }], saved)).toEqual([{
      id: 1, name: 'a', alertExpr: '', statusDisplayNames: [], originId: 'mine', rawDataFieldName: 'output', alertBody: 'saved body',
    }]);
  });

  it('does not copy an empty originId, and leaves new and unknown datapoints and non-objects alone', () => {
    expect(fillDatapointsFromSaved([{ id: 2, name: 'b' }], saved)).toEqual([{ id: 2, name: 'b', rawDataFieldName: 'output' }]);
    const untouched = [{ name: 'new' }, { id: 99, name: 'gone' }, 'x', null];
    expect(fillDatapointsFromSaved(untouched, saved)).toEqual(untouched);
  });
});

describe('findDroppedDatapoints', () => {
  const saved = [{ id: 1, name: 'a' }, { id: 2, name: 'b' }, { id: 3, name: 'c' }];

  it('lists the saved datapoints whose id is not in the sent list', () => {
    expect(findDroppedDatapoints([{ id: 2 }], saved)).toEqual([{ id: 1, name: 'a' }, { id: 3, name: 'c' }]);
    expect(findDroppedDatapoints([], saved)).toHaveLength(3);
  });

  it('matches ids as strings and ignores new datapoints, so a new one with a saved name does not keep it', () => {
    expect(findDroppedDatapoints([{ id: '1' }, { id: 2 }, { id: 3 }, { name: 'new' }], saved)).toEqual([]);
    expect(findDroppedDatapoints([{ id: 1 }, { id: 2 }, { name: 'c' }], saved)).toEqual([{ id: 3, name: 'c' }]);
  });

  it('is empty when nothing is saved', () => {
    expect(findDroppedDatapoints([{ name: 'new' }], [])).toEqual([]);
  });
});

describe('findDroppedConfigChecks', () => {
  it('lists the saved config checks whose id is not in the sent array, like datapoints', () => {
    const saved = [{ id: 1, name: 'cantRetrieve' }, { id: 2, name: 'anyChange' }];
    expect(findDroppedConfigChecks([{ id: 2 }, { name: 'new' }], saved)).toEqual([{ id: 1, name: 'cantRetrieve' }]);
    expect(findDroppedConfigChecks([{ id: 1 }, { id: 2 }], saved)).toEqual([]);
  });
});

describe('PowerShell script DataSources', () => {
  it('writes the scriptType as powerShell whatever the case', () => {
    for (const type of ['powershell', 'powerShell', 'POWERSHELL']) {
      expect(normalizeCollectorAttribute({ scriptType: type, groovyScript: 'Write-Output 1' }, 'script', false))
        .toMatchObject({ scriptType: 'powerShell', groovyScript: 'Write-Output 1' });
    }
    expect(isPowerShellType('PowerShell')).toBe(true);
    expect(isPowerShellType('embed')).toBe(false);
    expect(isPowerShellType(undefined)).toBe(false);
  });

  it('moves a collection script sent in windowsScript to groovyScript', () => {
    expect(normalizeCollectorAttribute({ scriptType: 'powershell', windowsScript: 'Write-Output 1' }, 'script', true))
      .toMatchObject({ scriptType: 'powerShell', groovyScript: 'Write-Output 1', windowsScript: '' });
  });

  it('rejects a PowerShell collection script sent in both fields instead of dropping one', () => {
    expect(() => normalizeCollectorAttribute({ scriptType: 'powerShell', groovyScript: 'a', windowsScript: 'b' }, 'script', false))
      .toThrow(/both groovyScript and windowsScript/);
  });

  it('leaves windowsScript alone for other script types', () => {
    expect(normalizeCollectorAttribute({ scriptType: 'file', windowsScript: 'x.ps1' }, 'script', false))
      .toMatchObject({ scriptType: 'file', windowsScript: 'x.ps1' });
  });

  it('moves a discovery script sent in winScript to groovyScript with type powerShell', () => {
    const config: any = normalizeAutoDiscoveryConfig({ method: { winScript: 'Write-Output 1', winCmdline: '' } }, true);
    expect(config.method).toEqual({
      groovyScript: 'Write-Output 1', winScript: '', winCmdline: '', name: 'ad_script', type: 'powerShell',
    });
  });

  it('respells a discovery method type of powershell, and keeps a script already in groovyScript', () => {
    const config: any = normalizeAutoDiscoveryConfig({ method: { name: 'ad_script', type: 'powershell', groovyScript: 'x' } }, false);
    expect(config.method).toEqual({ name: 'ad_script', type: 'powerShell', groovyScript: 'x' });
  });

  it('rejects a discovery winScript that cannot be stored', () => {
    expect(() => normalizeAutoDiscoveryConfig({ method: { winScript: 'a', groovyScript: 'b' } }, false)).toThrow(/both groovyScript and winScript/);
    expect(() => normalizeAutoDiscoveryConfig({ method: { winScript: 'a', type: 'embeded' } }, false)).toThrow(/cannot be stored with type "embeded"/);
  });

  it('turns null discovery script fields into empty strings (null makes LogicMonitor answer 500)', () => {
    const config: any = normalizeAutoDiscoveryConfig(
      { method: { groovyScript: 'x', winScript: null, winCmdline: null, linuxScript: null, linuxCmdline: null } }, true,
    );
    expect(config.method).toMatchObject({ winScript: '', winCmdline: '', linuxScript: '', linuxCmdline: '' });
  });
});

describe('mergeCollectorAttribute', () => {
  const saved = { name: 'script', groovyScript: 'old', scriptType: 'embed', windowsScript: '', linuxScript: '', linuxCmdline: '', windowsCmdline: '', properties: null, manualConnections: null };

  it('fills what a partial attribute leaves out from the saved one, and what is sent wins', () => {
    expect(mergeCollectorAttribute({ scriptType: 'powerShell', groovyScript: 'new' }, saved))
      .toEqual({ ...saved, scriptType: 'powerShell', groovyScript: 'new' });
  });

  it('does not merge a different collection method', () => {
    expect(mergeCollectorAttribute({ name: 'batchscript', groovyScript: 'x' }, saved)).toEqual({ name: 'batchscript', groovyScript: 'x' });
  });

  it('returns what was sent when nothing usable is saved', () => {
    expect(mergeCollectorAttribute({ groovyScript: 'x' }, null)).toEqual({ groovyScript: 'x' });
  });
});
